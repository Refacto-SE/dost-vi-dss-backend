import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import {
  EvaluationController,
  HealthController,
} from "@/evaluation/evaluation.controller";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { PrismaService } from "@/prisma/prisma.service";
import { CreateEvaluationDto } from "@/evaluation/dto/create-evaluation.dto";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";
import { SuccessLabel } from "@/generated/prisma/enums";
import { MLHealthResponse } from "@/ml-client/dto";

const PROJECT_ID = "project-123";
const REC_ID = "rec-123";

const mockEvaluationService = {
  evaluateProject: jest.fn(),
  getEvaluatedProject: jest.fn(),
  submitEvaluationFeedback: jest.fn(),
  getMLServiceHealth: jest.fn(),
  updateRecommendation: jest.fn(),
  replaceRecommendationActionItems: jest.fn(),
};

const mockPrismaService = {
  $queryRaw: jest.fn(),
  section: { findMany: jest.fn() },
};

describe("EvaluationController", () => {
  let controller: EvaluationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EvaluationController],
      providers: [
        { provide: EvaluationService, useValue: mockEvaluationService },
      ],
    }).compile();

    controller = module.get<EvaluationController>(EvaluationController);
  });

  afterEach(() => jest.clearAllMocks());

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("evaluateProject", () => {
    const dto: CreateEvaluationDto = {
      evaluator_id: "evaluator-123",
      proposal_file_token: "proposal-token",
      tna_file_token: "tna-token",
    };

    it("should call service.evaluateProject with dto and return result", async () => {
      const expected = {
        message: "Evaluation completed",
        projectId: PROJECT_ID,
      };
      mockEvaluationService.evaluateProject.mockResolvedValue(expected);

      const result = await controller.evaluateProject(dto);

      expect(mockEvaluationService.evaluateProject).toHaveBeenCalledTimes(1);
      expect(mockEvaluationService.evaluateProject).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });

    it("should pass dto as-is without mutation", async () => {
      // Guards against the controller extracting fields and reconstructing
      // the dto object before forwarding e.g. { evaluator_id, ...rest }
      mockEvaluationService.evaluateProject.mockResolvedValue({});

      await controller.evaluateProject(dto);

      expect(mockEvaluationService.evaluateProject).toHaveBeenCalledWith({
        evaluator_id: "evaluator-123",
        proposal_file_token: "proposal-token",
        tna_file_token: "tna-token",
      });
    });

    it("should propagate NotFoundException when evaluator does not exist", async () => {
      mockEvaluationService.evaluateProject.mockRejectedValue(
        new NotFoundException("Evaluator not found"),
      );

      await expect(controller.evaluateProject(dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should propagate generic service errors", async () => {
      mockEvaluationService.evaluateProject.mockRejectedValue(
        new Error("ML service unavailable"),
      );

      await expect(controller.evaluateProject(dto)).rejects.toThrow(
        "ML service unavailable",
      );
    });
  });

  describe("getEvaluation", () => {
    it("should call service.getEvaluatedProject with projectId and return result", async () => {
      const expected = { project_id: PROJECT_ID, feasibility_score: 87 };
      mockEvaluationService.getEvaluatedProject.mockResolvedValue(expected);
      const req = { user: { id: "user-123" } } as any;

      const result = await controller.getEvaluation(PROJECT_ID, req);

      expect(mockEvaluationService.getEvaluatedProject).toHaveBeenCalledTimes(
        1,
      );
      expect(mockEvaluationService.getEvaluatedProject).toHaveBeenCalledWith(
        PROJECT_ID,
        "user-123",
      );
      expect(result).toEqual(expected);
    });

    it("should pass projectId as-is without mutation", async () => {
      mockEvaluationService.getEvaluatedProject.mockResolvedValue({});
      const req = { user: { id: "user-123" } } as any;

      await controller.getEvaluation(PROJECT_ID, req);

      expect(mockEvaluationService.getEvaluatedProject).toHaveBeenCalledWith(
        "project-123",
        "user-123",
      );
    });

    it("should propagate NotFoundException when project does not exist", async () => {
      mockEvaluationService.getEvaluatedProject.mockRejectedValue(
        new NotFoundException("Project not found"),
      );
      const req = { user: { id: "user-123" } } as any;

      await expect(
        controller.getEvaluation("nonexistent", req),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate generic service errors", async () => {
      mockEvaluationService.getEvaluatedProject.mockRejectedValue(
        new Error("DB connection failed"),
      );
      const req = { user: { id: "user-123" } } as any;

      await expect(controller.getEvaluation(PROJECT_ID, req)).rejects.toThrow(
        "DB connection failed",
      );
    });
  });

  describe("updateRecommendation", () => {
    const dto: UpdateRecommendationDto = {
      title: "Updated title",
      description: "Updated description",
      impact_level: "High Impact",
    };

    it("should call service.updateRecommendation with id and dto and return result", async () => {
      const expected = {
        id: REC_ID,
        evaluation_id: "eval-1",
        category: "Technical",
        display_order: 1,
        ...dto,
      };
      mockEvaluationService.updateRecommendation.mockResolvedValue(expected);

      const result = await controller.updateRecommendation(REC_ID, dto);

      expect(mockEvaluationService.updateRecommendation).toHaveBeenCalledTimes(
        1,
      );
      expect(mockEvaluationService.updateRecommendation).toHaveBeenCalledWith(
        REC_ID,
        dto,
      );
      expect(result).toEqual(expected);
    });

    it("should pass id and dto as-is without mutation", async () => {
      // Guards against the controller merging id into the dto body
      // before forwarding e.g. { ...dto, id }
      mockEvaluationService.updateRecommendation.mockResolvedValue({});

      await controller.updateRecommendation(REC_ID, dto);

      expect(mockEvaluationService.updateRecommendation).toHaveBeenCalledWith(
        "rec-123",
        {
          title: "Updated title",
          description: "Updated description",
          impact_level: "High Impact",
        },
      );
    });

    it("should propagate NotFoundException when recommendation does not exist", async () => {
      mockEvaluationService.updateRecommendation.mockRejectedValue(
        new NotFoundException("Recommendation not found"),
      );

      await expect(
        controller.updateRecommendation("nonexistent", dto),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate generic service errors", async () => {
      mockEvaluationService.updateRecommendation.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.updateRecommendation(REC_ID, dto),
      ).rejects.toThrow("DB connection failed");
    });
  });

  describe("submitEvaluationFeedback", () => {
    it("should call service.submitEvaluationFeedback with project id and dto", async () => {
      const projectId = "project-123";
      const dto: SubmitEvaluationFeedbackDto = {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.High,
        environmental_label: SuccessLabel.Medium,
      };

      const response = {
        message: "Evaluation feedback submitted successfully",
        project_id: projectId,
      };

      mockEvaluationService.submitEvaluationFeedback.mockResolvedValueOnce(
        response,
      );

      const req = { user: { id: "user-123" } } as any;
      const result = await controller.submitEvaluationFeedback(
        projectId,
        dto,
        req,
      );

      expect(
        mockEvaluationService.submitEvaluationFeedback,
      ).toHaveBeenCalledWith(projectId, dto, "user-123");
      expect(result).toEqual(response);
    });
  });

  describe("getEvaluation", () => {
    it("should call service.getEvaluatedProject with project id and user id", async () => {
      const projectId = "project-123";
      const response = {
        project_id: projectId,
        training_data: null,
        feedback_state: {
          submitted: false,
          submitted_at: null,
        },
      };

      mockEvaluationService.getEvaluatedProject.mockResolvedValueOnce(response);

      const req = { user: { id: "user-123" } } as any;
      const result = await controller.getEvaluation(projectId, req);

      expect(mockEvaluationService.getEvaluatedProject).toHaveBeenCalledWith(
        projectId,
        "user-123",
      );
      expect(result).toEqual(response);
    });
  });

  describe("replaceRecommendationActionItems", () => {
    const dto: UpdateRecommendationActionItemsDto = {
      action_items: [
        { description: "Review monthly KPIs", display_order: 1 },
        { description: "Update operations SOP", display_order: 2 },
      ],
    };

    it("should call service.replaceRecommendationActionItems with id and full dto and return result", async () => {
      const expected = [
        {
          id: "ai-1",
          description: "Review monthly KPIs",
          display_order: 1,
          recommendation_id: REC_ID,
        },
        {
          id: "ai-2",
          description: "Update operations SOP",
          display_order: 2,
          recommendation_id: REC_ID,
        },
      ];
      mockEvaluationService.replaceRecommendationActionItems.mockResolvedValue(
        expected,
      );

      const result = await controller.replaceRecommendationActionItems(
        REC_ID,
        dto,
      );

      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).toHaveBeenCalledWith(REC_ID, dto);
      expect(result).toEqual(expected);
    });

    it("should pass the whole dto object without unwrapping action_items", async () => {
      // The controller must forward the entire dto — unwrapping dto.action_items
      // is the service's responsibility, not the controller's
      mockEvaluationService.replaceRecommendationActionItems.mockResolvedValue(
        [],
      );

      await controller.replaceRecommendationActionItems(REC_ID, dto);

      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).toHaveBeenCalledWith(REC_ID, dto);
      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).not.toHaveBeenCalledWith(REC_ID, dto.action_items);
    });

    it("should handle empty action_items array", async () => {
      const emptyDto: UpdateRecommendationActionItemsDto = { action_items: [] };
      mockEvaluationService.replaceRecommendationActionItems.mockResolvedValue(
        [],
      );

      const result = await controller.replaceRecommendationActionItems(
        REC_ID,
        emptyDto,
      );

      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).toHaveBeenCalledWith(REC_ID, emptyDto);
      expect(result).toEqual([]);
    });

    it("should propagate NotFoundException when recommendation does not exist", async () => {
      mockEvaluationService.replaceRecommendationActionItems.mockRejectedValue(
        new NotFoundException("Recommendation not found"),
      );

      await expect(
        controller.replaceRecommendationActionItems("nonexistent", dto),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate generic service errors", async () => {
      mockEvaluationService.replaceRecommendationActionItems.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(
        controller.replaceRecommendationActionItems(REC_ID, dto),
      ).rejects.toThrow("DB connection failed");
    });
  });
});

describe("HealthController", () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: EvaluationService, useValue: mockEvaluationService },
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  afterEach(() => jest.clearAllMocks());

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("checkMLServiceHealth", () => {
    it("should call service.getMLServiceHealth with no arguments and return result", () => {
      const expected: MLHealthResponse = {
        status: "healthy",
        timestamp: "2026-01-01T00:00:00.000Z",
        uptime: 3600,
        version: "1.0.0",
      };
      mockEvaluationService.getMLServiceHealth.mockReturnValue(expected);

      const result = controller.checkMLServiceHealth();

      expect(mockEvaluationService.getMLServiceHealth).toHaveBeenCalledTimes(1);
      expect(mockEvaluationService.getMLServiceHealth).toHaveBeenCalledWith();
      expect(result).toEqual(expected);
    });

    it("should propagate service errors", async () => {
      mockEvaluationService.getMLServiceHealth.mockRejectedValue(
        new Error("ML service unreachable"),
      );

      await expect(controller.checkMLServiceHealth()).rejects.toThrow(
        "ML service unreachable",
      );
    });
  });

  describe("healthCheck", () => {
    it("should return ok status with connected database when query succeeds", async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([1]);

      const result = await controller.healthCheck();

      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(1);
      expect(result.status).toBe("ok");
      expect(result.database).toBe("connected");
      expect(typeof result.timestamp).toBe("string");
      // Timestamp must be a valid ISO string
      expect(() => new Date(result.timestamp).toISOString()).not.toThrow();
    });

    it("should return error status with disconnected database when query fails", async () => {
      mockPrismaService.$queryRaw.mockRejectedValue(
        new Error("connection refused"),
      );

      const result = await controller.healthCheck();

      expect(result.status).toBe("error");
      expect(result.database).toBe("disconnected");
      expect(result.error).toBe("connection refused");
      expect(typeof result.timestamp).toBe("string");
    });

    it("should never throw even when database is unavailable", async () => {
      // The controller catches db errors and returns a structured response —
      // it must never propagate the error up to the caller
      mockPrismaService.$queryRaw.mockRejectedValue(new Error("ECONNREFUSED"));

      await expect(controller.healthCheck()).resolves.not.toThrow();
    });

    it("should handle non-Error objects thrown by prisma", async () => {
      // The controller uses String(error) as fallback for non-Error throws
      mockPrismaService.$queryRaw.mockRejectedValue("raw string error");

      const result = await controller.healthCheck();

      expect(result.status).toBe("error");
      expect(result.error).toBe("raw string error");
    });

    it("should include a timestamp in both success and error responses", async () => {
      mockPrismaService.$queryRaw.mockResolvedValue([1]);
      const successResult = await controller.healthCheck();
      expect(typeof successResult.timestamp).toBe("string");

      mockPrismaService.$queryRaw.mockRejectedValue(new Error("fail"));
      const errorResult = await controller.healthCheck();
      expect(typeof errorResult.timestamp).toBe("string");
    });
  });

  describe("getSections", () => {
    it("should call prisma with correct select and orderBy and return sections", async () => {
      const sections = [
        {
          id: "sec-1",
          name: "Technical",
          display_order: 1,
          description: "Technical feasibility",
        },
        {
          id: "sec-2",
          name: "Financial",
          display_order: 2,
          description: "Financial viability",
        },
      ];
      mockPrismaService.section.findMany.mockResolvedValue(sections);

      const result = await controller.getSections();

      expect(mockPrismaService.section.findMany).toHaveBeenCalledTimes(1);
      expect(mockPrismaService.section.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          display_order: true,
          description: true,
        },
        orderBy: { display_order: "asc" },
      });
      expect(result).toEqual(sections);
    });

    it("should return empty array when no sections exist", async () => {
      mockPrismaService.section.findMany.mockResolvedValue([]);

      const result = await controller.getSections();

      expect(result).toEqual([]);
    });

    it("should propagate prisma errors", async () => {
      mockPrismaService.section.findMany.mockRejectedValue(
        new Error("DB connection failed"),
      );

      await expect(controller.getSections()).rejects.toThrow(
        "DB connection failed",
      );
    });
  });
});
