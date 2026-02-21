import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { RecommendationService } from "@/evaluation/services/recommendation.service";
import { RecommendationRepository } from "@/evaluation/repositories/recommendation.repository";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { ActionItemInputDto } from "@/evaluation/dto/update-recommendation-action-items.dto";

describe("RecommendationService", () => {
  let service: RecommendationService;

  const mockRecommendationRepository = {
    findById: jest.fn(),
    update: jest.fn(),
    replaceActionItems: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecommendationService,
        {
          provide: RecommendationRepository,
          useValue: mockRecommendationRepository,
        },
      ],
    }).compile();

    service = module.get<RecommendationService>(RecommendationService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("updateRecommendation", () => {
    it("should update editable recommendation fields", async () => {
      const id = "rec-123";
      const dto: UpdateRecommendationDto = {
        title: "Updated title",
        description: "Updated description",
        impact_level: "Low Impact",
      };
      const existing = {
        id,
        evaluation_id: "eval-1",
        category: "Financial",
        impact_level: "High Impact",
        title: "Old title",
        description: "Old description",
        display_order: 1,
      };
      const updated = {
        ...existing,
        ...dto,
      };

      mockRecommendationRepository.findById.mockResolvedValueOnce(existing);
      mockRecommendationRepository.update.mockResolvedValueOnce(updated);

      const result = await service.updateRecommendation(id, dto);

      expect(mockRecommendationRepository.findById).toHaveBeenCalledWith(id);
      expect(mockRecommendationRepository.update).toHaveBeenCalledWith(id, dto);
      expect(result).toEqual(updated);
    });

    it("should throw NotFoundException when recommendation does not exist", async () => {
      const id = "missing-recommendation-id";

      mockRecommendationRepository.findById.mockResolvedValueOnce(null);

      const promise = service.updateRecommendation(id, {});

      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow(
        `Recommendation with ID ${id} not found`,
      );
      expect(mockRecommendationRepository.update).not.toHaveBeenCalled();
    });

    it("should allow Critical Impact as valid impact_level", async () => {
      const id = "rec-123";
      const dto: UpdateRecommendationDto = {
        impact_level: "Critical Impact",
      };
      const existing = {
        id,
        evaluation_id: "eval-1",
        category: "Financial",
        impact_level: "High Impact",
        title: "Old title",
        description: "Old description",
        display_order: 1,
      };
      const updated = {
        ...existing,
        ...dto,
      };

      mockRecommendationRepository.findById.mockResolvedValueOnce(existing);
      mockRecommendationRepository.update.mockResolvedValueOnce(updated);

      const result = await service.updateRecommendation(id, dto);

      expect(mockRecommendationRepository.update).toHaveBeenCalledWith(id, dto);
      expect(result.impact_level).toBe("Critical Impact");
    });
  });

  describe("replaceActionItems", () => {
    it("should replace all action items for an existing recommendation", async () => {
      const recommendationId = "rec-123";
      const actionItems: ActionItemInputDto[] = [
        { description: "Review monthly KPIs", display_order: 1 },
        { description: "Update operations SOP", display_order: 2 },
      ];
      const existing = {
        id: recommendationId,
        evaluation_id: "eval-1",
        category: "Financial",
        impact_level: "High Impact",
        title: "Old title",
        description: "Old description",
        display_order: 1,
      };
      const replaced = [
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

      mockRecommendationRepository.findById.mockResolvedValueOnce(existing);
      mockRecommendationRepository.replaceActionItems.mockResolvedValueOnce(
        replaced,
      );

      const result = await service.replaceActionItems(
        recommendationId,
        actionItems,
      );

      expect(mockRecommendationRepository.findById).toHaveBeenCalledWith(
        recommendationId,
      );
      expect(
        mockRecommendationRepository.replaceActionItems,
      ).toHaveBeenCalledWith(recommendationId, actionItems);
      expect(result).toEqual(replaced);
    });

    it("should allow empty action_items array and return empty list", async () => {
      const recommendationId = "rec-123";
      const existing = {
        id: recommendationId,
        evaluation_id: "eval-1",
        category: "Financial",
        impact_level: "High Impact",
        title: "Old title",
        description: "Old description",
        display_order: 1,
      };

      mockRecommendationRepository.findById.mockResolvedValueOnce(existing);
      mockRecommendationRepository.replaceActionItems.mockResolvedValueOnce([]);

      const result = await service.replaceActionItems(recommendationId, []);

      expect(
        mockRecommendationRepository.replaceActionItems,
      ).toHaveBeenCalledWith(recommendationId, []);
      expect(result).toEqual([]);
    });

    it("should throw NotFoundException when recommendation does not exist", async () => {
      const recommendationId = "missing-recommendation-id";

      mockRecommendationRepository.findById.mockResolvedValueOnce(null);

      const promise = service.replaceActionItems(recommendationId, []);

      await expect(promise).rejects.toThrow(NotFoundException);
      await expect(promise).rejects.toThrow(
        `Recommendation with ID ${recommendationId} not found`,
      );
      expect(
        mockRecommendationRepository.replaceActionItems,
      ).not.toHaveBeenCalled();
    });
  });
});
