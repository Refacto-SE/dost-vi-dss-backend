import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { EvaluatedProjectQueryService } from "@/evaluation/services/evaluated-project-query.service";
import {
  ProjectSectionRepository,
  MetaEvaluationRepository,
} from "@/evaluation/repositories";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("EvaluatedProjectQueryService", () => {
  let service: EvaluatedProjectQueryService;
  let projectRepo: { findById: jest.Mock };
  let projectSectionRepo: { findByProjectId: jest.Mock };
  let metaEvaluationRepo: { findByProjectId: jest.Mock };
  let feedbackService: {
    getModeLabelsForProject: jest.Mock;
    getUserFeedbackStatus: jest.Mock;
  };

  beforeEach(async () => {
    projectRepo = {
      findById: jest.fn(),
    };

    projectSectionRepo = {
      findByProjectId: jest.fn(),
    };

    metaEvaluationRepo = {
      findByProjectId: jest.fn(),
    };

    feedbackService = {
      getModeLabelsForProject: jest.fn(),
      getUserFeedbackStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluatedProjectQueryService,
        {
          provide: ProjectRepository,
          useValue: projectRepo,
        },
        {
          provide: ProjectSectionRepository,
          useValue: projectSectionRepo,
        },
        {
          provide: MetaEvaluationRepository,
          useValue: metaEvaluationRepo,
        },
        {
          provide: FeedbackService,
          useValue: feedbackService,
        },
      ],
    }).compile();

    service = module.get<EvaluatedProjectQueryService>(
      EvaluatedProjectQueryService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("getEvaluatedProject", () => {
    it("throws NotFoundException when project lookup fails", async () => {
      projectRepo.findById.mockRejectedValue(new Error("db error"));

      await expect(service.getEvaluatedProject("project-1")).rejects.toThrow(
        new NotFoundException("Project project-1 not found"),
      );
    });

    it("throws NotFoundException when project is missing", async () => {
      projectRepo.findById.mockResolvedValue(null);

      await expect(service.getEvaluatedProject("project-1")).rejects.toThrow(
        new NotFoundException("Project project-1 not found"),
      );
    });

    it("throws BadRequestException when project has no meta evaluation", async () => {
      projectRepo.findById.mockResolvedValue({ id: "project-1" });
      metaEvaluationRepo.findByProjectId.mockResolvedValue(null);

      await expect(service.getEvaluatedProject("project-1")).rejects.toThrow(
        new BadRequestException("Project project-1 has not been evaluated yet"),
      );
    });

    it("throws BadRequestException when project has no section evaluations", async () => {
      projectRepo.findById.mockResolvedValue({ id: "project-1" });
      metaEvaluationRepo.findByProjectId.mockResolvedValue({
        evaluated_at: new Date(),
      });
      projectSectionRepo.findByProjectId.mockResolvedValue([]);

      await expect(service.getEvaluatedProject("project-1")).rejects.toThrow(
        new BadRequestException("Project project-1 has no section evaluations"),
      );
    });

    it("maps complete evaluated project details into response DTO", async () => {
      const evaluatedAt = new Date("2026-04-14T12:00:00.000Z");
      const includedInTrainingAt = new Date("2026-04-20T08:00:00.000Z");
      const project = {
        id: "project-1",
        project_title: "Project A",
        budget: "1000000",
        sector: "Agriculture",
        proponent: {
          id: "prop-1",
          name: "Proponent A",
          email: "prop@example.com",
          contact_number: "09171234567",
        },
        training_data: {
          profit_status: "For Profit",
          organization_type: "Cooperative",
          enterprise_type: "Micro",
          years_operated: 5,
          total_workers: 12,
          ifund: 250000,
          total_project_cost: 1000000,
          proponent_equity: 300000,
          marketing_aspect: "Strong local channels",
          technological_aspect: "Mature tooling",
          financial_aspect: "Healthy cash flow",
          management_aspect: "Experienced team",
          socio_economic_aspect: "High community impact",
          environmental_aspect: "Low waste operations",
          project_status_snapshot: "INPROGRESS",
          repayment_rate_snapshot: 96,
          included_in_training: true,
          included_in_training_at: includedInTrainingAt,
        },
      };
      const metaEvaluation = {
        overall_success_rate: 82,
        overall_confidence: 88,
        status_label: "LIKELY_SUCCESS",
        evaluated_at: evaluatedAt,
        analysis_summary: {
          strengths: "Strong technical viability",
          areas_for_attention: "Improve go-to-market plan",
          market_assessment: "Promising demand",
        },
        ai_summary: {
          content: "This project has a good chance of success.",
          generated_at: evaluatedAt,
        },
      };
      const sections = [
        {
          section: { name: "Technical Viability" },
          evaluations: [
            {
              id: "eval-1",
              success_label: SuccessLabel.High,
              confidence_score: 90,
              explanation: {
                id: "exp-1",
                reasoning: "Strong architecture",
                key_insights: "Prototype already built",
              },
              recommendations: {
                id: "rec-1",
                category: "Technical",
                impact_level: "High Impact",
                title: "Strengthen QA",
                description: "Add regression checks",
                display_order: 1,
                action_items: [
                  { description: "Add unit tests", display_order: 1 },
                ],
              },
              model_version: {
                model_name: "model-a",
                version_tag: "v1.2.0",
                storage_path: "models/model-a-v1.2.0.bin",
              },
              evaluator: {
                id: "eval-user-1",
                name: "Evaluator One",
                email: "eval1@example.com",
              },
              evaluated_at: evaluatedAt,
            },
          ],
        },
      ];

      projectRepo.findById.mockResolvedValue(project);
      metaEvaluationRepo.findByProjectId.mockResolvedValue(metaEvaluation);
      projectSectionRepo.findByProjectId.mockResolvedValue(sections);
      feedbackService.getModeLabelsForProject.mockResolvedValue({
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.High,
        environmental_label: SuccessLabel.Medium,
      });
      feedbackService.getUserFeedbackStatus.mockResolvedValue({
        submitted: true,
        submitted_at: evaluatedAt,
      });

      const result = await service.getEvaluatedProject("project-1", "user-1");

      expect(result.project_id).toBe("project-1");
      expect(result.project_title).toBe("Project A");
      expect(result.budget).toBe(1000000);
      expect(result.evaluator).toEqual({
        id: "eval-user-1",
        name: "Evaluator One",
        email: "eval1@example.com",
      });
      expect(result.meta_evaluation).toEqual({
        overall_success_rate: 82,
        overall_confidence: 88,
        status_label: "LIKELY_SUCCESS",
      });
      expect(result.section_results).toHaveLength(1);
      expect(result.section_results[0].section_name).toBe(
        "Technical Viability",
      );
      expect(result.section_results[0].recommendation.action_items).toEqual([
        { description: "Add unit tests", display_order: 1 },
      ]);
      expect(result.ai_summary.content).toBe(
        "This project has a good chance of success.",
      );
      expect(result.feedback_state).toEqual({
        submitted: true,
        submitted_at: evaluatedAt,
      });
      expect(result.training_data).toEqual({
        features: {
          profit_status: "For Profit",
          organization_type: "Cooperative",
          enterprise_type: "Micro",
          years_operated: 5,
          total_workers: 12,
          ifund: 250000,
          total_project_cost: 1000000,
          proponent_equity: 300000,
          marketing_aspect: "Strong local channels",
          technological_aspect: "Mature tooling",
          financial_aspect: "Healthy cash flow",
          management_aspect: "Experienced team",
          socio_economic_aspect: "High community impact",
          environmental_aspect: "Low waste operations",
        },
        labels: {
          marketing_label: SuccessLabel.High,
          technological_label: SuccessLabel.Medium,
          financial_label: SuccessLabel.High,
          management_label: SuccessLabel.High,
          socio_economic_label: SuccessLabel.High,
          environmental_label: SuccessLabel.Medium,
        },
        outcome: {
          project_status_snapshot: "INPROGRESS",
          repayment_rate_snapshot: 96,
        },
        included_in_training: true,
        included_in_training_at: includedInTrainingAt,
      });
      expect(feedbackService.getModeLabelsForProject).toHaveBeenCalledWith(
        "project-1",
      );
      expect(feedbackService.getUserFeedbackStatus).toHaveBeenCalledWith(
        "project-1",
        "user-1",
      );
    });

    it("uses fallback values when explanation, recommendation, analysis and ai summaries are missing", async () => {
      const evaluatedAt = new Date("2026-04-14T12:00:00.000Z");

      projectRepo.findById.mockResolvedValue({
        id: "project-1",
        project_title: "Project A",
        budget: "500000",
        sector: "Tech",
        proponent: {
          id: "prop-1",
          name: "Proponent A",
          email: "prop@example.com",
          contact_number: "09171234567",
        },
      });

      metaEvaluationRepo.findByProjectId.mockResolvedValue({
        overall_success_rate: 70,
        overall_confidence: 75,
        status_label: "REVIEW",
        evaluated_at: evaluatedAt,
        analysis_summary: null,
        ai_summary: null,
      });

      projectSectionRepo.findByProjectId.mockResolvedValue([
        {
          section: { name: "Market Potential" },
          evaluations: [
            {
              id: "eval-2",
              success_label: SuccessLabel.Medium,
              confidence_score: 70,
              explanation: null,
              recommendations: null,
              model_version: {
                model_name: "model-b",
                version_tag: "v1.0.0",
                storage_path: "models/model-b.bin",
              },
              evaluator: null,
              evaluated_at: evaluatedAt,
            },
          ],
        },
      ]);
      feedbackService.getModeLabelsForProject.mockResolvedValue(null);
      feedbackService.getUserFeedbackStatus.mockResolvedValue({
        submitted: false,
        submitted_at: null,
      });

      const result = await service.getEvaluatedProject("project-1");

      expect(result.analysis_summary).toEqual({
        strengths: "",
        areas_for_attention: "",
        market_assessment: "",
      });
      expect(result.ai_summary.content).toBe("");
      expect(result.evaluator).toBeNull();
      expect(result.section_results[0].explanation).toEqual({
        id: "",
        reasoning: "No reasoning provided",
        key_insights: "No key insights available",
      });
      expect(result.section_results[0].recommendation).toEqual({
        id: "",
        category: "General",
        impact_level: "Low Impact",
        title: "No recommendation",
        description: "No recommendations available",
        display_order: 0,
        action_items: [],
      });
      expect(result.training_data).toBeNull();
      expect(result.feedback_state).toEqual({
        submitted: false,
        submitted_at: null,
      });
    });

    it("filters out sections with no evaluations", async () => {
      const evaluatedAt = new Date("2026-04-14T12:00:00.000Z");

      projectRepo.findById.mockResolvedValue({
        id: "project-1",
        project_title: "Project A",
        budget: "100",
        sector: "Agriculture",
        proponent: {
          id: "prop-1",
          name: "Proponent A",
          email: "prop@example.com",
          contact_number: "09171234567",
        },
      });
      metaEvaluationRepo.findByProjectId.mockResolvedValue({
        overall_success_rate: 10,
        overall_confidence: 20,
        status_label: "LOW",
        evaluated_at: evaluatedAt,
      });
      projectSectionRepo.findByProjectId.mockResolvedValue([
        {
          section: { name: "Technical" },
          evaluations: [
            {
              id: "eval-3",
              success_label: SuccessLabel.Low,
              confidence_score: 50,
              explanation: null,
              recommendations: null,
              model_version: {
                model_name: "m",
                version_tag: "v",
                storage_path: "p",
              },
              evaluator: null,
              evaluated_at: evaluatedAt,
            },
          ],
        },
        {
          section: { name: "Financial" },
          evaluations: [],
        },
      ]);
      feedbackService.getModeLabelsForProject.mockResolvedValue(null);
      feedbackService.getUserFeedbackStatus.mockResolvedValue({
        submitted: false,
        submitted_at: null,
      });

      const result = await service.getEvaluatedProject("project-1");

      expect(result.section_results).toHaveLength(1);
      expect(result.section_results[0].section_name).toBe("Technical");
    });
  });
});
