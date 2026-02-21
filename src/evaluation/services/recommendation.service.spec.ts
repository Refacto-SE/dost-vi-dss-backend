import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { RecommendationService } from "@/evaluation/services/recommendation.service";
import { RecommendationRepository } from "@/evaluation/repositories/recommendation.repository";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";

describe("RecommendationService", () => {
  let service: RecommendationService;

  const mockRecommendationRepository = {
    findById: jest.fn(),
    update: jest.fn(),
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
  });
});
