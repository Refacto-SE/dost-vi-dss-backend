import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationController } from "@/evaluation/evaluation.controller";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("EvaluationController", () => {
  let controller: EvaluationController;
  const mockEvaluationService = {
    evaluateProject: jest.fn(),
    getEvaluatedProject: jest.fn(),
    submitEvaluationFeedback: jest.fn(),
    updateRecommendation: jest.fn(),
    replaceRecommendationActionItems: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EvaluationController],
      providers: [
        {
          provide: EvaluationService,
          useValue: mockEvaluationService,
        },
      ],
    }).compile();

    controller = module.get<EvaluationController>(EvaluationController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("updateRecommendation", () => {
    it("should call service.updateRecommendation with id and dto", async () => {
      const id = "rec-123";
      const dto: UpdateRecommendationDto = {
        title: "Updated title",
        description: "Updated description",
        impact_level: "High Impact",
      };
      const updated = {
        id,
        evaluation_id: "eval-1",
        category: "Financial",
        display_order: 1,
        ...dto,
      };

      mockEvaluationService.updateRecommendation.mockResolvedValueOnce(updated);

      const result = await controller.updateRecommendation(id, dto);

      expect(mockEvaluationService.updateRecommendation).toHaveBeenCalledWith(
        id,
        dto,
      );
      expect(result).toEqual(updated);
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
    it("should call service.replaceRecommendationActionItems with id and dto", async () => {
      const id = "rec-123";
      const dto: UpdateRecommendationActionItemsDto = {
        action_items: [
          { description: "Review monthly KPIs", display_order: 1 },
          { description: "Update operations SOP", display_order: 2 },
        ],
      };
      const updated = [
        {
          id: "ai-1",
          recommendation_id: id,
          description: "Review monthly KPIs",
          display_order: 1,
        },
        {
          id: "ai-2",
          recommendation_id: id,
          description: "Update operations SOP",
          display_order: 2,
        },
      ];

      mockEvaluationService.replaceRecommendationActionItems.mockResolvedValueOnce(
        updated,
      );

      const result = await controller.replaceRecommendationActionItems(id, dto);

      expect(
        mockEvaluationService.replaceRecommendationActionItems,
      ).toHaveBeenCalledWith(id, dto);
      expect(result).toEqual(updated);
    });
  });
});
