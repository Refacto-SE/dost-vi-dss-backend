import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import {
  ProjectSectionRepository,
  MetaEvaluationRepository,
} from "@/evaluation/repositories";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { SuccessLabel } from "@/generated/prisma/enums";

/**
 * Type definitions for evaluation query results
 */
interface EvaluationData {
  id: string;
  success_label: SuccessLabel;
  confidence_score: number;
  explanation: {
    id: string;
    reasoning: string;
    key_insights: string;
  } | null;
  recommendations: {
    id: string;
    category: string;
    impact_level: string;
    title: string;
    description: string;
    display_order: number;
    action_items: Array<{
      description: string;
      display_order: number;
    }>;
  } | null;
  model_version: {
    model_name: string;
    version_tag: string;
    storage_path: string;
  };
  evaluator: {
    id: string;
    name: string;
    email: string;
  } | null;
  evaluated_at: Date;
}

interface ProjectSectionWithEvaluation {
  evaluations: EvaluationData[];
  section: {
    name: string;
  };
}

/**
 * Service for querying evaluated projects.
 * Uses repositories to retrieve evaluation data instead of direct Prisma calls.
 */
@Injectable()
export class EvaluatedProjectQueryService {
  constructor(
    private projectRepo: ProjectRepository,
    private projectSectionRepo: ProjectSectionRepository,
    private metaEvaluationRepo: MetaEvaluationRepository,
    private feedbackService: FeedbackService,
  ) {}

  /**
   * Get detailed evaluation results for a single project.
   * Retrieves project, meta evaluation, and all section evaluations with details.
   */
  async getEvaluatedProject(
    projectId: string,
    currentUserId?: string,
  ): Promise<EvaluationResponseDto> {
    // Fetch project with proponent using repository
    const project = await this.projectRepo.findById(projectId).catch(() => {
      throw new NotFoundException(`Project ${projectId} not found`);
    });

    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    // Fetch meta evaluation
    const metaEvaluation =
      await this.metaEvaluationRepo.findByProjectId(projectId);

    if (!metaEvaluation) {
      throw new BadRequestException(
        `Project ${projectId} has not been evaluated yet`,
      );
    }

    // Fetch all project sections with evaluations
    const projectSections =
      await this.projectSectionRepo.findByProjectId(projectId);

    if (projectSections.length === 0) {
      throw new BadRequestException(
        `Project ${projectId} has no section evaluations`,
      );
    }

    // Build section results
    const sectionResults = this.buildSectionResults(projectSections);
    const modeLabels =
      await this.feedbackService.getModeLabelsForProject(projectId);
    const feedbackState = await this.feedbackService.getUserFeedbackStatus(
      projectId,
      currentUserId,
    );

    // Get evaluator info from any section (all sections have the same evaluator for a project)
    const evaluation = projectSections[0]?.evaluations[0];

    const dto: EvaluationResponseDto = {
      project_id: project.id,
      project_title: project.project_title,
      budget: parseInt(project.budget),
      sector: project.sector,
      evaluated_at: metaEvaluation.evaluated_at,
      evaluator: evaluation.evaluator
        ? {
            id: evaluation.evaluator.id,
            name: evaluation.evaluator.name,
            email: evaluation.evaluator.email,
          }
        : null,

      proponent: {
        id: project.proponent.id,
        name: project.proponent.name,
        email: project.proponent.email,
        contact_number: project.proponent.contact_number,
      },
      meta_evaluation: {
        overall_success_rate: metaEvaluation.overall_success_rate,
        overall_confidence: metaEvaluation.overall_confidence,
        status_label: metaEvaluation.status_label,
      },
      analysis_summary: {
        strengths: metaEvaluation.analysis_summary?.strengths || "",
        areas_for_attention:
          metaEvaluation.analysis_summary?.areas_for_attention || "",
        market_assessment:
          metaEvaluation.analysis_summary?.market_assessment || "",
      },
      ai_summary: {
        content: metaEvaluation.ai_summary?.content || "",
        generated_at: metaEvaluation.ai_summary?.generated_at || new Date(),
      },
      section_results: sectionResults,
      feedback_state: feedbackState,
      training_data: project.training_data
        ? {
            features: {
              profit_status: project.training_data.profit_status,
              organization_type: project.training_data.organization_type,
              enterprise_type: project.training_data.enterprise_type,
              years_operated: project.training_data.years_operated,
              total_workers: project.training_data.total_workers,
              ifund: project.training_data.ifund,
              total_project_cost: project.training_data.total_project_cost,
              proponent_equity: project.training_data.proponent_equity,
              marketing_aspect: project.training_data.marketing_aspect,
              technological_aspect: project.training_data.technological_aspect,
              financial_aspect: project.training_data.financial_aspect,
              management_aspect: project.training_data.management_aspect,
              socio_economic_aspect:
                project.training_data.socio_economic_aspect,
              environmental_aspect: project.training_data.environmental_aspect,
            },
            labels: {
              marketing_label: modeLabels?.marketing_label ?? null,
              technological_label: modeLabels?.technological_label ?? null,
              financial_label: modeLabels?.financial_label ?? null,
              management_label: modeLabels?.management_label ?? null,
              socio_economic_label: modeLabels?.socio_economic_label ?? null,
              environmental_label: modeLabels?.environmental_label ?? null,
            },
            outcome: {
              project_status_snapshot:
                project.training_data.project_status_snapshot,
              repayment_rate_snapshot:
                project.training_data.repayment_rate_snapshot,
            },
            included_in_training: project.training_data.included_in_training,
            included_in_training_at:
              project.training_data.included_in_training_at,
          }
        : null,
    };

    return dto;
  }

  /**
   * Build section results from project sections with evaluations.
   * Maps database structure to response DTO format with full details.
   * Note: Each project section has exactly one evaluation (no re-evaluations).
   */
  private buildSectionResults(projectSections: ProjectSectionWithEvaluation[]) {
    return projectSections
      .filter((ps) => ps.evaluations.length > 0)
      .map((ps) => {
        const evalData = ps.evaluations[0]; // Single evaluation per section
        const explanation = evalData.explanation;
        const recommendation = evalData.recommendations;
        const modelVersion = evalData.model_version;

        return {
          evaluation_id: evalData.id,
          section_name: ps.section.name,
          success_label: evalData.success_label,
          confidence_score: evalData.confidence_score,
          explanation: explanation
            ? {
                id: explanation.id,
                reasoning: explanation.reasoning,
                key_insights: explanation.key_insights,
              }
            : {
                id: "",
                reasoning: "No reasoning provided",
                key_insights: "No key insights available",
              },
          recommendation: recommendation
            ? {
                id: recommendation.id,
                category: recommendation.category,
                impact_level: recommendation.impact_level,
                title: recommendation.title,
                description: recommendation.description,
                display_order: recommendation.display_order,
                action_items: recommendation.action_items.map((ai) => ({
                  description: ai.description,
                  display_order: ai.display_order,
                })),
              }
            : {
                id: "",
                category: "General",
                impact_level: "Low Impact",
                title: "No recommendation",
                description: "No recommendations available",
                display_order: 0,
                action_items: [],
              },
          model_version: {
            model_name: modelVersion.model_name,
            version_tag: modelVersion.version_tag,
            storage_path: modelVersion.storage_path,
          },
        };
      });
  }
}
