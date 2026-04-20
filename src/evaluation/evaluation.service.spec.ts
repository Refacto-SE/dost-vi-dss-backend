import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";
import { EvaluationStorageService } from "@/evaluation/services/evaluation-storage.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { ModelVersionRepository } from "@/evaluation/repositories";
import { EvaluatedProjectQueryService } from "@/evaluation/services/evaluated-project-query.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { ProjectStatusService } from "@/evaluation/services/project-status.service";
import { RecommendationService } from "@/evaluation/services/recommendation.service";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";

describe("EvaluationService", () => {
  let service: EvaluationService;
  const mockRecommendationService = {
    updateRecommendation: jest.fn(),
    replaceActionItems: jest.fn(),
  };
  const mockEvaluatedProjectQueryService = {
    getAllEvaluatedProjects: jest.fn(),
    getEvaluatedProject: jest.fn(),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      evaluation: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const mockProjectProposalService = {
      findOne: jest.fn(),
    };

    const mockFileHandlingService = {
      getFile: jest.fn(),
    };

    const mockMLClientService = {
      evaluateProject: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ProjectProposalService,
          useValue: mockProjectProposalService,
        },
        {
          provide: FileHandlingService,
          useValue: mockFileHandlingService,
        },
        {
          provide: MLClientService,
          useValue: mockMLClientService,
        },
        {
          provide: EvaluationPrerequisitesValidator,
          useValue: {
            validateEvaluatorExists: jest.fn(),
            validateProjectAndFiles: jest.fn(),
            validateProjectSectionsExist: jest.fn(),
          },
        },
        {
          provide: EvaluationStorageService,
          useValue: { storeEvaluationResults: jest.fn() },
        },
        {
          provide: TrainingDataService,
          useValue: { syncProjectOutcomeSnapshot: jest.fn() },
        },
        {
          provide: ModelVersionRepository,
          useValue: { findActiveBySections: jest.fn() },
        },
        {
          provide: EvaluatedProjectQueryService,
          useValue: mockEvaluatedProjectQueryService,
        },
        {
          provide: FeedbackService,
          useValue: {
            recordPredictionFeedback: jest.fn(),
            recordRecommendationFeedback: jest.fn(),
            submitEvaluationFeedback: jest.fn(),
          },
        },
        {
          provide: ProjectStatusService,
          useValue: { updateStatus: jest.fn() },
        },
        {
          provide: RecommendationService,
          useValue: mockRecommendationService,
        },
      ],
    }).compile();

    service = module.get<EvaluationService>(EvaluationService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("getEvaluatedProject", () => {
    it("should delegate project id and user id to query service", async () => {
      const projectId = "project-123";
      const userId = "user-123";
      const expected = {
        project_id: projectId,
        training_data: null,
        feedback_state: {
          submitted: false,
          submitted_at: null,
        },
      };

      mockEvaluatedProjectQueryService.getEvaluatedProject.mockResolvedValueOnce(
        expected,
      );

      const result = await service.getEvaluatedProject(projectId, userId);

      expect(
        mockEvaluatedProjectQueryService.getEvaluatedProject,
      ).toHaveBeenCalledWith(projectId, userId);
      expect(result).toEqual(expected);
    });
  });

  describe("updateRecommendation", () => {
    it("should delegate update to recommendation service", async () => {
      const recommendationId = "rec-123";
      const dto: UpdateRecommendationDto = {
        title: "Updated title",
        description: "Updated description",
        impact_level: "Medium Impact",
      };
      const expected = {
        id: recommendationId,
        evaluation_id: "eval-1",
        category: "Technical",
        display_order: 2,
        ...dto,
      };

      mockRecommendationService.updateRecommendation.mockResolvedValueOnce(
        expected,
      );

      const result = await service.updateRecommendation(recommendationId, dto);

      expect(
        mockRecommendationService.updateRecommendation,
      ).toHaveBeenCalledWith(recommendationId, dto);
      expect(result).toEqual(expected);
    });
  });

  describe("replaceRecommendationActionItems", () => {
    it("should delegate action-item replacement to recommendation service", async () => {
      const recommendationId = "rec-123";
      const dto: UpdateRecommendationActionItemsDto = {
        action_items: [
          { description: "Review monthly KPIs", display_order: 1 },
          { description: "Update operations SOP", display_order: 2 },
        ],
      };
      const expected = [
        {
          id: "ai-1",
          recommendation_id: recommendationId,
          description: "Review monthly KPIs",
          display_order: 1,
        },
        {
          id: "ai-2",
          recommendation_id: recommendationId,
          description: "Update operations SOP",
          display_order: 2,
        },
      ];

      mockRecommendationService.replaceActionItems.mockResolvedValueOnce(
        expected,
      );

      const result = await service.replaceRecommendationActionItems(
        recommendationId,
        dto,
      );

      expect(mockRecommendationService.replaceActionItems).toHaveBeenCalledWith(
        recommendationId,
        dto.action_items,
      );
      expect(result).toEqual(expected);
    });
  });
});
