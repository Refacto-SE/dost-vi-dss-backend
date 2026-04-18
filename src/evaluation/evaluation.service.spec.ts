import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";
import { EvaluationStorageService } from "@/evaluation/services/evaluation-storage.service";
import { EvaluatedProjectQueryService } from "@/evaluation/services/evaluated-project-query.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { ProjectStatusService } from "@/evaluation/services/project-status.service";
import { RecommendationService } from "@/evaluation/services/recommendation.service";
import { MLRequestMapper } from "@/evaluation/mappers";
import { CreateEvaluationDto } from "@/evaluation/dto/create-evaluation.dto";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { NotFoundException } from "@nestjs/common";
import { EvaluationResponseDto } from "./dto/evaluation-response.dto";
import { ProjectStatus, SuccessLabel } from "@/generated/prisma/enums";

const EVALUATOR_ID = "550e8400-e29b-41d4-a716-446655440000";
const PROJECT_ID = "project-123";

const mockDto: CreateEvaluationDto = {
  evaluator_id: EVALUATOR_ID,
  proposal_file_token: "proposal-token",
  tna_file_token: "tna-token",
};

const proposalContent = Buffer.from("proposal file contents");
const tnaContent = Buffer.from("tna file contents");

const mockMlResponse = { score: 91, result: "high potential" };
const mockStoredResult = {
  message: "Evaluation completed successfully",
  projectId: PROJECT_ID,
};

const mockFileService = {
  getFileContent: jest.fn(),
  deleteFile: jest.fn(),
};

const mockMlClientService = {
  evaluateProject: jest.fn(),
  healthCheck: jest.fn(),
};

const mockValidator = {
  validateEvaluatorExists: jest.fn(),
};

const mockEvaluationStorage = {
  storeEvaluationResults: jest.fn(),
};

const mockEvaluatedProjectQuery = {
  getEvaluatedProject: jest.fn(),
};

const mockFeedbackService = {
  recordPredictionFeedback: jest.fn(),
  recordRecommendationFeedback: jest.fn(),
};

const mockProjectStatusService = {
  updateStatus: jest.fn(),
};

const mockRecommendationService = {
  updateRecommendation: jest.fn(),
  replaceActionItems: jest.fn(),
};

describe("EvaluationService", () => {
  let service: EvaluationService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationService,
        { provide: FileHandlingService, useValue: mockFileService },
        { provide: MLClientService, useValue: mockMlClientService },
        { provide: EvaluationPrerequisitesValidator, useValue: mockValidator },
        { provide: EvaluationStorageService, useValue: mockEvaluationStorage },
        {
          provide: EvaluatedProjectQueryService,
          useValue: mockEvaluatedProjectQuery,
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

  describe("evaluateProject", () => {
    beforeEach(() => {
      mockValidator.validateEvaluatorExists.mockResolvedValue(undefined);
      mockFileService.getFileContent
        .mockResolvedValueOnce(proposalContent)
        .mockResolvedValueOnce(tnaContent);
      mockMlClientService.evaluateProject.mockResolvedValue(mockMlResponse);
      mockEvaluationStorage.storeEvaluationResults.mockResolvedValue(
        mockStoredResult,
      );
      mockFileService.deleteFile.mockResolvedValue(undefined);
    });

    it("should execute the full orchestration flow in correct order", async () => {
      const callOrder: string[] = [];

      mockValidator.validateEvaluatorExists.mockImplementation(async () => {
        callOrder.push("validate");
      });
      mockFileService.getFileContent.mockReset();
      mockFileService.getFileContent.mockImplementation(async () => {
        callOrder.push("getFileContent");
        return Buffer.from("content");
      });
      mockMlClientService.evaluateProject.mockImplementation(async () => {
        callOrder.push("mlEvaluate");
        return mockMlResponse;
      });
      mockEvaluationStorage.storeEvaluationResults.mockImplementation(
        async () => {
          callOrder.push("store");
          return mockStoredResult;
        },
      );
      mockFileService.deleteFile.mockImplementation(async () => {
        callOrder.push("delete");
      });

      await service.evaluateProject(mockDto);

      expect(callOrder).toEqual([
        "validate",
        "getFileContent", // proposal
        "getFileContent", // tna
        "mlEvaluate",
        "store",
        "delete", // proposal cleanup
        "delete", // tna cleanup
      ]);
    });

    it("should pass file contents as base64 to ML service via MLRequestMapper", async () => {
      const mapperSpy = jest.spyOn(MLRequestMapper, "fromFiles");

      await service.evaluateProject(mockDto);

      expect(mapperSpy).toHaveBeenCalledWith(proposalContent, tnaContent);
      expect(mockMlClientService.evaluateProject).toHaveBeenCalledWith(
        MLRequestMapper.fromFiles(proposalContent, tnaContent),
      );
    });

    it("should retrieve proposal file before tna file", async () => {
      await service.evaluateProject(mockDto);

      expect(mockFileService.getFileContent).toHaveBeenNthCalledWith(
        1,
        mockDto.proposal_file_token,
      );
      expect(mockFileService.getFileContent).toHaveBeenNthCalledWith(
        2,
        mockDto.tna_file_token,
      );
    });

    it("should delete both files after successful evaluation", async () => {
      await service.evaluateProject(mockDto);

      expect(mockFileService.deleteFile).toHaveBeenCalledTimes(2);
      expect(mockFileService.deleteFile).toHaveBeenCalledWith(
        mockDto.proposal_file_token,
      );
      expect(mockFileService.deleteFile).toHaveBeenCalledWith(
        mockDto.tna_file_token,
      );
    });

    it("should return message and projectId from stored result", async () => {
      const result = await service.evaluateProject(mockDto);

      expect(result).toEqual({
        message: mockStoredResult.message,
        projectId: mockStoredResult.projectId,
      });
    });

    it("should still return stored result when proposal file cleanup fails", async () => {
      mockFileService.deleteFile
        .mockRejectedValueOnce(new Error("cleanup failed"))
        .mockResolvedValueOnce(undefined);

      const result = await service.evaluateProject(mockDto);

      expect(result).toEqual({
        message: mockStoredResult.message,
        projectId: mockStoredResult.projectId,
      });
    });

    it("should still return stored result when tna file cleanup fails", async () => {
      mockFileService.deleteFile
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error("cleanup failed"));

      const result = await service.evaluateProject(mockDto);

      expect(result).toEqual({
        message: mockStoredResult.message,
        projectId: mockStoredResult.projectId,
      });
    });

    it("should still return stored result when both file cleanups fail", async () => {
      mockFileService.deleteFile.mockRejectedValue(new Error("cleanup failed"));

      const result = await service.evaluateProject(mockDto);

      expect(result).toEqual({
        message: mockStoredResult.message,
        projectId: mockStoredResult.projectId,
      });
    });

    it("should throw and not retrieve files when evaluator does not exist", async () => {
      mockValidator.validateEvaluatorExists.mockRejectedValue(
        new NotFoundException("Evaluator not found"),
      );

      await expect(service.evaluateProject(mockDto)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockFileService.getFileContent).not.toHaveBeenCalled();
      expect(mockMlClientService.evaluateProject).not.toHaveBeenCalled();
      expect(
        mockEvaluationStorage.storeEvaluationResults,
      ).not.toHaveBeenCalled();
    });

    it("should throw and not call ML service when file retrieval fails", async () => {
      mockFileService.getFileContent.mockReset();
      mockFileService.getFileContent.mockRejectedValue(
        new Error("Storage unavailable"),
      );

      await expect(service.evaluateProject(mockDto)).rejects.toThrow(
        "Storage unavailable",
      );

      expect(mockMlClientService.evaluateProject).not.toHaveBeenCalled();
      expect(
        mockEvaluationStorage.storeEvaluationResults,
      ).not.toHaveBeenCalled();
    });

    it("should throw and not store results when ML service fails", async () => {
      mockMlClientService.evaluateProject.mockRejectedValue(
        new Error("ML service unavailable"),
      );

      await expect(service.evaluateProject(mockDto)).rejects.toThrow(
        "ML service unavailable",
      );

      expect(
        mockEvaluationStorage.storeEvaluationResults,
      ).not.toHaveBeenCalled();
    });

    it("should throw when storage fails", async () => {
      mockEvaluationStorage.storeEvaluationResults.mockRejectedValue(
        new Error("DB write failed"),
      );

      await expect(service.evaluateProject(mockDto)).rejects.toThrow(
        "DB write failed",
      );
    });

    it("should not attempt file cleanup when evaluation fails before storage", async () => {
      mockMlClientService.evaluateProject.mockRejectedValue(
        new Error("ML service unavailable"),
      );

      await expect(service.evaluateProject(mockDto)).rejects.toThrow();

      // Cleanup runs in a try block after storage — if we never reach storage
      // the catch block is never entered and deleteFile must not be called
      expect(mockFileService.deleteFile).not.toHaveBeenCalled();
    });
  });

  describe("getEvaluatedProject", () => {
    const expected: EvaluationResponseDto = {
      project_id: PROJECT_ID,
      project_title: "AgriBoost",
      budget: 850000,
      sector: "Agriculture",
      evaluated_at: new Date("2026-02-03T10:00:00.000Z"),
      evaluator: {
        id: "evaluator-123",
        name: "John Doe",
        email: "test.john@mail.com",
      },
      proponent: {
        id: "proponent-123",
        name: "AgriBoost Cooperative",
        email: "proponent@mail.com",
        contact_number: "09171234567",
      },
      meta_evaluation: {
        overall_success_rate: 0.87,
        overall_confidence: 0.91,
        status_label: "High Potential",
      },
      analysis_summary: {
        strengths: "Strong community support",
        areas_for_attention: "Limited access to capital",
        market_assessment: "Growing demand for sustainable agriculture",
      },
      ai_summary: {
        content: "This project shows strong potential for success.",
        generated_at: new Date("2026-02-03T10:00:00.000Z"),
      },
      section_results: [
        {
          evaluation_id: "eval-123",
          section_name: "Technical Viability",
          success_label: SuccessLabel.High,
          confidence_score: 0.91,
          explanation: {
            id: "exp-123",
            reasoning: "The project has a well-defined technical plan.",
            key_insights: "Leverages proven aquaculture techniques.",
          },
          recommendation: {
            id: "rec-123",
            category: "Technical",
            impact_level: "High Impact",
            title: "Strengthen financial controls",
            description:
              "Establish monthly cashflow tracking with variance analysis.",
            display_order: 1,
            action_items: [
              {
                description: "Review monthly KPIs",
                display_order: 1,
              },
              {
                description: "Update operations SOP",
                display_order: 2,
              },
            ],
          },
          model_version: {
            model_name: "EvaluationModel",
            version_tag: "v1.2.3",
            storage_path: "s3://models/evaluation/v1.2.3/model.bin",
          },
        },
      ],
    };

    it("should delegate to evaluated project query service and return full response", async () => {
      mockEvaluatedProjectQuery.getEvaluatedProject.mockResolvedValue(expected);

      const result = await service.getEvaluatedProject(PROJECT_ID);

      expect(
        mockEvaluatedProjectQuery.getEvaluatedProject,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockEvaluatedProjectQuery.getEvaluatedProject,
      ).toHaveBeenCalledWith(PROJECT_ID);
      expect(result).toEqual(expected);
    });

    it("should propagate NotFoundException when project does not exist", async () => {
      mockEvaluatedProjectQuery.getEvaluatedProject.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(service.getEvaluatedProject("nonexistent")).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("addPredictionFeedback", () => {
    it("should delegate to feedback service with projectId and feedback", () => {
      const feedback = { is_accurate: true, comment: "Matches our review" };
      const expected = { message: "Prediction feedback recorded" };
      mockFeedbackService.recordPredictionFeedback.mockReturnValue(expected);

      const result = service.addPredictionFeedback(PROJECT_ID, feedback);

      expect(mockFeedbackService.recordPredictionFeedback).toHaveBeenCalledWith(
        PROJECT_ID,
        feedback,
      );
      expect(
        mockFeedbackService.recordPredictionFeedback,
      ).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expected);
    });

    it("should delegate without optional comment when omitted", () => {
      const feedback = { is_accurate: false };
      mockFeedbackService.recordPredictionFeedback.mockReturnValue({
        message: "Prediction feedback recorded",
      });

      service.addPredictionFeedback(PROJECT_ID, feedback);

      expect(mockFeedbackService.recordPredictionFeedback).toHaveBeenCalledWith(
        PROJECT_ID,
        { is_accurate: false },
      );
    });
  });

  describe("addRecommendationFeedback", () => {
    it("should delegate to feedback service with projectId and feedback", () => {
      const feedback = {
        is_helpful: true,
        comment: "Useful recommendation set",
      };
      const expected = { message: "Recommendation feedback recorded" };
      mockFeedbackService.recordRecommendationFeedback.mockReturnValue(
        expected,
      );

      const result = service.addRecommendationFeedback(PROJECT_ID, feedback);

      expect(
        mockFeedbackService.recordRecommendationFeedback,
      ).toHaveBeenCalledWith(PROJECT_ID, feedback);
      expect(
        mockFeedbackService.recordRecommendationFeedback,
      ).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expected);
    });

    it("should delegate without optional comment when omitted", () => {
      const feedback = { is_helpful: false };
      mockFeedbackService.recordRecommendationFeedback.mockReturnValue({
        message: "Recommendation feedback recorded",
      });

      service.addRecommendationFeedback(PROJECT_ID, feedback);

      expect(
        mockFeedbackService.recordRecommendationFeedback,
      ).toHaveBeenCalledWith(PROJECT_ID, { is_helpful: false });
    });
  });

  describe("updateProjectStatus", () => {
    it.each([
      [ProjectStatus.GRADUATED, true],
      [ProjectStatus.TERMINATED, false],
      [ProjectStatus.WITHDRAWN, false],
      [ProjectStatus.INPROGRESS, false],
    ] as const)(
      "should delegate %s status to project status service",
      async (status, retraining_triggered) => {
        const expected = {
          message: "Project status updated",
          retraining_triggered,
        };
        mockProjectStatusService.updateStatus.mockResolvedValue(expected);

        const result = await service.updateProjectStatus(PROJECT_ID, {
          status,
        });

        expect(mockProjectStatusService.updateStatus).toHaveBeenCalledWith(
          PROJECT_ID,
          { status },
        );
        expect(result).toEqual(expected);
      },
    );

    it("should propagate service errors", async () => {
      mockProjectStatusService.updateStatus.mockRejectedValue(
        new NotFoundException("Project not found"),
      );

      await expect(
        service.updateProjectStatus("nonexistent", {
          status: ProjectStatus.GRADUATED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("updateRecommendation", () => {
    it("should delegate to recommendation service with id and dto", async () => {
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
      mockRecommendationService.updateRecommendation.mockResolvedValue(
        expected,
      );

      const result = await service.updateRecommendation(recommendationId, dto);

      expect(
        mockRecommendationService.updateRecommendation,
      ).toHaveBeenCalledWith(recommendationId, dto);
      expect(
        mockRecommendationService.updateRecommendation,
      ).toHaveBeenCalledTimes(1);
      expect(result).toEqual(expected);
    });

    it("should propagate NotFoundException when recommendation does not exist", async () => {
      mockRecommendationService.updateRecommendation.mockRejectedValue(
        new NotFoundException("Recommendation not found"),
      );

      await expect(
        service.updateRecommendation("nonexistent", {
          title: "X",
        } as UpdateRecommendationDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("replaceRecommendationActionItems", () => {
    it("should unwrap action_items from dto before delegating to recommendation service", async () => {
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
      mockRecommendationService.replaceActionItems.mockResolvedValue(expected);

      const result = await service.replaceRecommendationActionItems(
        recommendationId,
        dto,
      );

      // Critical: service must unwrap dto.action_items, not pass the whole dto
      expect(mockRecommendationService.replaceActionItems).toHaveBeenCalledWith(
        recommendationId,
        dto.action_items,
      );
      expect(
        mockRecommendationService.replaceActionItems,
      ).not.toHaveBeenCalledWith(recommendationId, dto);
      expect(result).toEqual(expected);
    });

    it("should handle empty action_items array", async () => {
      const dto: UpdateRecommendationActionItemsDto = { action_items: [] };
      mockRecommendationService.replaceActionItems.mockResolvedValue([]);

      const result = await service.replaceRecommendationActionItems(
        "rec-123",
        dto,
      );

      expect(mockRecommendationService.replaceActionItems).toHaveBeenCalledWith(
        "rec-123",
        [],
      );
      expect(result).toEqual([]);
    });

    it("should propagate NotFoundException when recommendation does not exist", async () => {
      mockRecommendationService.replaceActionItems.mockRejectedValue(
        new NotFoundException("Recommendation not found"),
      );

      await expect(
        service.replaceRecommendationActionItems("nonexistent", {
          action_items: [],
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("getMLServiceHealth", () => {
    it("should delegate to ML client healthCheck with no arguments", async () => {
      const expected = { status: "healthy" };
      mockMlClientService.healthCheck.mockResolvedValue(expected);

      const result = await service.getMLServiceHealth();

      expect(mockMlClientService.healthCheck).toHaveBeenCalledTimes(1);
      expect(mockMlClientService.healthCheck).toHaveBeenCalledWith();
      expect(result).toEqual(expected);
    });

    it("should propagate errors when ML service is unreachable", async () => {
      mockMlClientService.healthCheck.mockRejectedValue(
        new Error("ML service unreachable"),
      );

      await expect(service.getMLServiceHealth()).rejects.toThrow(
        "ML service unreachable",
      );
    });
  });
});
