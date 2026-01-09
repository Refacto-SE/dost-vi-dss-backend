import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Explanation } from "src/generated/prisma/client";

/**
 * Thin Prisma wrapper for Explanation entity.
 */
@Injectable()
export class ExplanationRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    evaluation_id: string;
    summary: string;
    reasoning: string;
    factors: string; // JSON stringified
  }): Promise<Explanation> {
    return this.prisma.explanation.create({ data });
  }

  async findByEvaluationId(evaluationId: string): Promise<Explanation | null> {
    return this.prisma.explanation.findFirst({
      where: { evaluation_id: evaluationId },
    });
  }
}
