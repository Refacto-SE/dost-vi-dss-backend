import { Test, TestingModule } from "@nestjs/testing";
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { PrismaService } from "@/prisma/prisma.service";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("FeedbackService", () => {
  let service: FeedbackService;
  let prismaService: {
    $transaction: jest.Mock;
    $executeRaw: jest.Mock;
    evaluation: { findFirst: jest.Mock };
    evaluationFeedback: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      $transaction: jest.fn(async (callback: any) => callback(prismaService)),
      $executeRaw: jest.fn(),
      evaluation: {
        findFirst: jest.fn(),
      },
      evaluationFeedback: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<FeedbackService>(FeedbackService);
  });

  it("stores evaluator feedback when evaluation belongs to project", async () => {
    prismaService.evaluation.findFirst.mockResolvedValue({
      id: "eval-1",
      project_section: {
        project_id: "project-123",
      },
    });
    prismaService.evaluationFeedback.findFirst.mockResolvedValue(null);
    prismaService.evaluationFeedback.create.mockResolvedValue({
      id: "fb-1",
      created_at: new Date("2026-04-19T00:00:00.000Z"),
    });

    const result = await service.submitEvaluationFeedback(
      "project-123",
      {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
      },
      "user-1",
    );

    expect(prismaService.evaluationFeedback.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        evaluation_id: "eval-1",
        submitted_by: "user-1",
        marketing_label: SuccessLabel.High,
      }),
    });
    expect(result).toEqual({
      message: "Evaluation feedback submitted successfully",
      project_id: "project-123",
      feedback_state: {
        submitted: true,
        submitted_at: new Date("2026-04-19T00:00:00.000Z"),
      },
    });
  });

  it("returns feedback status for the current user when already submitted", async () => {
    prismaService.evaluationFeedback.findFirst.mockResolvedValue({
      created_at: new Date("2026-04-19T00:00:00.000Z"),
    });

    await expect(
      service.getUserFeedbackStatus("project-123", "user-1"),
    ).resolves.toEqual({
      submitted: true,
      submitted_at: new Date("2026-04-19T00:00:00.000Z"),
    });
  });

  it("returns a submit-able feedback status when the user has not submitted", async () => {
    prismaService.evaluationFeedback.findFirst.mockResolvedValue(null);

    await expect(
      service.getUserFeedbackStatus("project-123", "user-1"),
    ).resolves.toEqual({
      submitted: false,
      submitted_at: null,
    });
  });

  it("throws when authenticated user id is missing", async () => {
    await expect(
      service.submitEvaluationFeedback("project-123", {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("throws when project has no evaluation", async () => {
    prismaService.evaluation.findFirst.mockResolvedValue(null);

    await expect(
      service.submitEvaluationFeedback(
        "project-123",
        {
          marketing_label: SuccessLabel.High,
          technological_label: SuccessLabel.Medium,
          financial_label: SuccessLabel.High,
          management_label: SuccessLabel.High,
          socio_economic_label: SuccessLabel.Medium,
          environmental_label: SuccessLabel.High,
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("throws when user already submitted feedback for the project", async () => {
    prismaService.evaluation.findFirst.mockResolvedValue({
      id: "eval-1",
      project_section: {
        project_id: "project-123",
      },
    });
    prismaService.evaluationFeedback.findFirst.mockResolvedValue({
      id: "fb-1",
    });

    await expect(
      service.submitEvaluationFeedback(
        "project-123",
        {
          marketing_label: SuccessLabel.High,
          technological_label: SuccessLabel.Medium,
          financial_label: SuccessLabel.High,
          management_label: SuccessLabel.High,
          socio_economic_label: SuccessLabel.Medium,
          environmental_label: SuccessLabel.High,
        },
        "user-1",
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("computes mode labels per project from feedback rows", async () => {
    prismaService.evaluationFeedback.findMany.mockResolvedValue([
      {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
        evaluation: { project_section: { project_id: "project-1" } },
      },
      {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
        evaluation: { project_section: { project_id: "project-1" } },
      },
    ]);

    const modeMap = await service.getModeLabelsForProjects(["project-1"]);

    expect(modeMap.get("project-1")).toEqual({
      marketing_label: SuccessLabel.High,
      technological_label: SuccessLabel.Medium,
      financial_label: SuccessLabel.High,
      management_label: SuccessLabel.High,
      socio_economic_label: SuccessLabel.Medium,
      environmental_label: SuccessLabel.High,
    });
  });

  it("resolves ties deterministically using label priority", async () => {
    prismaService.evaluationFeedback.findMany.mockResolvedValue([
      {
        marketing_label: SuccessLabel.Low,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.Low,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
        evaluation: { project_section: { project_id: "project-1" } },
      },
      {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.High,
        evaluation: { project_section: { project_id: "project-1" } },
      },
    ]);

    const modeMap = await service.getModeLabelsForProjects(["project-1"]);

    expect(modeMap.get("project-1")?.marketing_label).toBe(SuccessLabel.High);
  });
});
