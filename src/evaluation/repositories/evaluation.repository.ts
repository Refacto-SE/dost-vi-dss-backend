import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Evaluation } from "src/generated/prisma/client";

/**
 * Thin Prisma wrapper for Evaluation entity.
 * Pure data access—no business logic.
 */
@Injectable()
export class EvaluationRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    project_section_id: string;
    model_version_id: string;
    evaluator_id: string;
    success_score: number;
  }): Promise<Evaluation> {
    return this.prisma.evaluation.create({ data });
  }

  async findByProjectSectionAndVersion(
    projectSectionId: string,
    modelVersionId: string,
  ): Promise<Evaluation | null> {
    return this.prisma.evaluation.findFirst({
      where: {
        project_section_id: projectSectionId,
        model_version_id: modelVersionId,
      },
    });
  }
}
