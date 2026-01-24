import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import { EvaluatedProjectSummaryDto } from "@/evaluation/dto/evaluated-project-summary.dto";

/**
 * Service for querying evaluated projects.
 * Handles complex queries and transformations for evaluation results.
 */
@Injectable()
export class EvaluatedProjectQueryService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all evaluated projects with summary information
   */
  async getAllEvaluatedProjects(): Promise<EvaluatedProjectSummaryDto[]> {
    const projects = await this.prisma.project.findMany({
      where: {
        prediction_summary: { not: null },
      },
      include: {
        proponent: {
          select: {
            id: true,
            name: true,
          },
        },
        project_sections: {
          include: {
            evaluations: {
              orderBy: { evaluated_at: "desc" },
              take: 1,
              select: {
                evaluated_at: true,
                success_score: true,
              },
            },
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    });

    return projects.map((project) => {
      const latestEvaluation = project.project_sections[0]?.evaluations[0];

      const dto: EvaluatedProjectSummaryDto = {
        project_id: project.id,
        project_title: project.project_title,
        proponent: project.proponent.name,
        evaluation_date: latestEvaluation?.evaluated_at || project.created_at,
        budget: null,
        duration_months: null,
        predicted_success_rate: latestEvaluation?.success_score || 0,
        sector: null,
        last_updated: project.created_at,
        status: project.status,
        prediction_summary: project.prediction_summary!,
      } as EvaluatedProjectSummaryDto;

      return dto;
    });
  }

  /**
   * Get detailed evaluation results for a single project
   */
  async getEvaluatedProject(projectId: string): Promise<EvaluationResponseDto> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        proponent: true,
        project_sections: {
          include: {
            section: true,
            evaluations: {
              orderBy: { evaluated_at: "desc" },
              take: 1,
              include: {
                evaluator: true,
                explanations: true,
                recommendations: true,
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    if (!project.prediction_summary) {
      throw new BadRequestException(
        `Project ${projectId} has not been evaluated yet`,
      );
    }

    const sectionResults = this.buildSectionResults(project.project_sections);
    const latestEval = project.project_sections[0]?.evaluations[0];

    const dto: EvaluationResponseDto = {
      project_id: project.id,
      project_title: project.project_title,
      overall_success_score: latestEval?.success_score || 0,
      prediction_summary: project.prediction_summary,
      evaluated_at: latestEval?.evaluated_at || new Date(),
      evaluator: {
        id: latestEval?.evaluator.id || "",
        name: latestEval?.evaluator.name || "",
        email: latestEval?.evaluator.email || "",
      },
      proponent: {
        id: project.proponent.id,
        name: project.proponent.name,
        email: project.proponent.email,
        contact_number: project.proponent.contact_number,
      },
      section_results: sectionResults,
    } as EvaluationResponseDto;

    return dto;
  }

  /**
   * Build section results from project sections with evaluations
   */
  private buildSectionResults(
    projectSections: Array<{
      section: { name: string };
      evaluations: Array<{
        id: string;
        success_score: number;
        evaluated_at: Date;
        evaluator: { id: string; name: string; email: string };
        explanations: Array<{
          id: string;
          summary: string;
          reasoning: string;
          factors: string;
        }>;
        recommendations: Array<{
          id: string;
          summary: string;
          action_items: string;
        }>;
      }>;
    }>,
  ) {
    return projectSections
      .filter((ps) => ps.evaluations.length > 0)
      .map((ps) => {
        const eval_data = ps.evaluations[0];
        const explanation = eval_data.explanations[0];
        const recommendation = eval_data.recommendations[0];

        return {
          evaluation_id: eval_data.id,
          section_name: ps.section.name,
          success_score: eval_data.success_score,
          explanation: {
            id: explanation.id,
            summary: explanation.summary,
            reasoning: explanation.reasoning,
            factors: JSON.parse(explanation.factors) as string[],
          },
          recommendation: {
            id: recommendation.id,
            summary: recommendation.summary,
            action_items: JSON.parse(recommendation.action_items) as string[],
          },
        };
      });
  }
}
