import { Injectable, NotFoundException } from "@nestjs/common";
import { Recommendation } from "@/generated/prisma/client";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { RecommendationRepository } from "@/evaluation/repositories/recommendation.repository";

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
}
