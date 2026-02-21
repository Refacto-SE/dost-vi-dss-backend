import { Injectable, NotFoundException } from "@nestjs/common";
import { ActionItem, Recommendation } from "@/generated/prisma/client";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { RecommendationRepository } from "@/evaluation/repositories/recommendation.repository";
import { ActionItemInputDto } from "@/evaluation/dto/update-recommendation-action-items.dto";

@Injectable()
export class RecommendationService {
  constructor(private recommendationRepo: RecommendationRepository) {}

  async updateRecommendation(
    recommendationId: string,
    dto: UpdateRecommendationDto,
  ): Promise<Recommendation> {
    const recommendation =
      await this.recommendationRepo.findById(recommendationId);

    if (!recommendation) {
      throw new NotFoundException(
        `Recommendation with ID ${recommendationId} not found`,
      );
    }

    return this.recommendationRepo.update(recommendationId, dto);
  }

  async replaceActionItems(
    recommendationId: string,
    actionItems: ActionItemInputDto[],
  ): Promise<ActionItem[]> {
    const recommendation =
      await this.recommendationRepo.findById(recommendationId);

    if (!recommendation) {
      throw new NotFoundException(
        `Recommendation with ID ${recommendationId} not found`,
      );
    }

    return this.recommendationRepo.replaceActionItems(
      recommendationId,
      actionItems,
    );
  }
}
