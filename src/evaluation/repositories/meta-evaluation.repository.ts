import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import {
  MetaEvaluation,
  AnalysisSummary,
  AISummary,
} from "@/generated/prisma/client";

/**
 * Repository for MetaEvaluation entity.
 * Used for querying evaluation results.
 */
@Injectable()
export class MetaEvaluationRepository {
  constructor(private prisma: PrismaService) {}

  async findByProjectId(projectId: string): Promise<
    | (MetaEvaluation & {
        analysis_summary: AnalysisSummary | null;
        ai_summary: AISummary | null;
      })
    | null
  > {
    return this.prisma.metaEvaluation.findUnique({
      where: { project_id: projectId },
      include: {
        analysis_summary: true,
        ai_summary: true,
      },
    });
  }
}
