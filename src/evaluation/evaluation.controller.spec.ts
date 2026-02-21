import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationController } from "@/evaluation/evaluation.controller";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";

describe("EvaluationController", () => {
  let controller: EvaluationController;
  const mockEvaluationService = {
    evaluateProject: jest.fn(),
    getEvaluatedProject: jest.fn(),
    updateRecommendation: jest.fn(),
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
});
