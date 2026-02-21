import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ActionItem, Recommendation } from "@/generated/prisma/client";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { ActionItemInputDto } from "@/evaluation/dto/update-recommendation-action-items.dto";

@Injectable()
export class RecommendationRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Recommendation | null> {
    return this.prisma.recommendation.findUnique({
      where: { id },
    });
  }

  async update(
    id: string,
    data: UpdateRecommendationDto,
  ): Promise<Recommendation> {
    return this.prisma.recommendation.update({
      where: { id },
      data,
    });
  }

  async replaceActionItems(
    recommendationId: string,
    actionItems: ActionItemInputDto[],
  ): Promise<ActionItem[]> {
    return this.prisma.$transaction(async (tx) => {
      await tx.actionItem.deleteMany({
        where: { recommendation_id: recommendationId },
      });

      if (actionItems.length > 0) {
        await tx.actionItem.createMany({
          data: actionItems.map((item) => ({
            recommendation_id: recommendationId,
            description: item.description,
            display_order: item.display_order,
          })),
        });
      }

      return tx.actionItem.findMany({
        where: { recommendation_id: recommendationId },
        orderBy: { display_order: "asc" },
      });
    });
  }
}
