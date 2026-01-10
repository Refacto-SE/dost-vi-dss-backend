import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Recommendation } from "src/generated/prisma/client";

/**
 * Thin Prisma wrapper for Recommendation entity.
 */
@Injectable()
export class RecommendationRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    evaluation_id: string;
    summary: string;
    action_items: string; // JSON stringified
  }): Promise<Recommendation> {
    return this.prisma.recommendation.create({ data });
  }

  async findByEvaluationId(
    evaluationId: string,
  ): Promise<Recommendation | null> {
    return this.prisma.recommendation.findFirst({
      where: { evaluation_id: evaluationId },
    });
  }
}
