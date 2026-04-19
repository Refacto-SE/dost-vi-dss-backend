import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";
import { ModeLabels } from "@/evaluation/types/mode-labels.type";
import { calculateMode } from "@/common/utils/mode.util";
import { SuccessLabel } from "@/generated/prisma/enums";

const SUCCESS_LABEL_PRIORITY: Record<SuccessLabel, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

/**
 * Service for handling evaluation feedback.
 * Stores feedback with aspect labels and provides mode computation helpers.
 */
@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Submit evaluation feedback with aspect labels.
   * Stores feedback entry for later mode derivation.
   */
  async submitEvaluationFeedback(
    projectId: string,
    dto: SubmitEvaluationFeedbackDto,
    submittedBy?: string,
  ): Promise<{
    message: string;
    project_id: string;
    feedback_state: {
      submitted: boolean;
      submitted_at: Date | null;
    };
  }> {
    this.logger.log(`Submitting evaluation feedback for project ${projectId}`);

    if (!submittedBy) {
      throw new BadRequestException(
        "Authenticated user is required to submit feedback",
      );
    }

    const createdFeedback = await this.prisma.$transaction(async (tx) => {
      const lockKey = `evaluation_feedback:${projectId}:${submittedBy}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      // Resolve a stable evaluation anchor directly from the project route param.
      const evaluation = await tx.evaluation.findFirst({
        where: {
          project_section: {
            project_id: projectId,
          },
        },
        orderBy: [{ evaluated_at: "desc" }, { id: "desc" }],
        select: { id: true },
      });

      if (!evaluation) {
        throw new NotFoundException(
          `No evaluation found for project ${projectId}`,
        );
      }

      const existingFeedback = await tx.evaluationFeedback.findFirst({
        where: {
          submitted_by: submittedBy,
          evaluation: {
            project_section: {
              project_id: projectId,
            },
          },
        },
        select: { id: true },
      });

      if (existingFeedback) {
        throw new ConflictException(
          `User has already submitted feedback for project ${projectId}`,
        );
      }

      // Store feedback entry with aspect labels
      const createdFeedback = await tx.evaluationFeedback.create({
        data: {
          evaluation_id: evaluation.id,
          submitted_by: submittedBy,
          marketing_label: dto.marketing_label,
          technological_label: dto.technological_label,
          financial_label: dto.financial_label,
          management_label: dto.management_label,
          socio_economic_label: dto.socio_economic_label,
          environmental_label: dto.environmental_label,
        },
      });

      return createdFeedback;
    });

    return {
      message: "Evaluation feedback submitted successfully",
      project_id: projectId,
      feedback_state: {
        submitted: true,
        submitted_at: createdFeedback.created_at ?? new Date(),
      },
    };
  }

  async getUserFeedbackStatus(
    projectId: string,
    submittedBy?: string,
  ): Promise<{
    submitted: boolean;
    submitted_at: Date | null;
  }> {
    if (!submittedBy) {
      return {
        submitted: false,
        submitted_at: null,
      };
    }

    const existingFeedback = await this.prisma.evaluationFeedback.findFirst({
      where: {
        submitted_by: submittedBy,
        evaluation: {
          project_section: {
            project_id: projectId,
          },
        },
      },
      select: {
        created_at: true,
      },
    });

    if (!existingFeedback) {
      return {
        submitted: false,
        submitted_at: null,
      };
    }

    return {
      submitted: true,
      submitted_at: existingFeedback.created_at,
    };
  }

  /**
   * Compute mode (majority) labels across all feedbacks for a single project.
   * Returns null if any aspect does not have a complete mode yet.
   */
  async getModeLabelsForProject(projectId: string): Promise<ModeLabels | null> {
    const modeMap = await this.getModeLabelsForProjects([projectId]);
    return modeMap.get(projectId) ?? null;
  }

  /**
   * Compute mode labels for multiple projects in one pass.
   * Ties are resolved deterministically by the mode utility so labels stay populated.
   */
  async getModeLabelsForProjects(
    projectIds: string[],
  ): Promise<Map<string, ModeLabels>> {
    if (projectIds.length === 0) {
      return new Map();
    }

    const feedbacks = await this.prisma.evaluationFeedback.findMany({
      where: {
        evaluation: { project_section: { project_id: { in: projectIds } } },
      },
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
      select: {
        marketing_label: true,
        technological_label: true,
        financial_label: true,
        management_label: true,
        socio_economic_label: true,
        environmental_label: true,
        evaluation: {
          select: {
            project_section: {
              select: {
                project_id: true,
              },
            },
          },
        },
      },
    });

    const grouped = new Map<string, typeof feedbacks>();
    for (const feedback of feedbacks) {
      const feedbackProjectId = feedback.evaluation.project_section.project_id;
      if (!grouped.has(feedbackProjectId)) {
        grouped.set(feedbackProjectId, []);
      }

      grouped.get(feedbackProjectId)!.push(feedback);
    }

    const result = new Map<string, ModeLabels>();

    for (const projectId of projectIds) {
      const projectFeedbacks = grouped.get(projectId) ?? [];
      if (projectFeedbacks.length === 0) {
        continue;
      }

      const marketingMode = calculateMode(
        projectFeedbacks.map((f) => f.marketing_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );
      const technologicalMode = calculateMode(
        projectFeedbacks.map((f) => f.technological_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );
      const financialMode = calculateMode(
        projectFeedbacks.map((f) => f.financial_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );
      const managementMode = calculateMode(
        projectFeedbacks.map((f) => f.management_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );
      const socioeconomicMode = calculateMode(
        projectFeedbacks.map((f) => f.socio_economic_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );
      const environmentalMode = calculateMode(
        projectFeedbacks.map((f) => f.environmental_label),
        (a, b) => SUCCESS_LABEL_PRIORITY[a] - SUCCESS_LABEL_PRIORITY[b],
      );

      if (
        !marketingMode ||
        !technologicalMode ||
        !financialMode ||
        !managementMode ||
        !socioeconomicMode ||
        !environmentalMode
      ) {
        this.logger.warn(
          `Skipping mode labels for project ${projectId}: incomplete feedback aspect labels present`,
        );
        continue;
      }

      result.set(projectId, {
        marketing_label: marketingMode,
        technological_label: technologicalMode,
        financial_label: financialMode,
        management_label: managementMode,
        socio_economic_label: socioeconomicMode,
        environmental_label: environmentalMode,
      });
    }

    return result;
  }

  /**
   * Record prediction accuracy feedback
   * @deprecated Use submitEvaluationFeedback instead
   */
  recordPredictionFeedback(
    projectId: string,
    _feedback: unknown,
  ): { message: string } {
    this.logger.log(`Adding prediction feedback for project ${projectId}`);

    // TODO: Store feedback in a feedback table (not in current schema)
    // For now, just log it

    return { message: "Feedback recorded successfully" };
  }

  /**
   * Record recommendation helpfulness feedback
   * @deprecated Use submitEvaluationFeedback instead
   */
  recordRecommendationFeedback(
    projectId: string,
    _feedback: { is_helpful: boolean; comment?: string },
  ): { message: string } {
    this.logger.log(`Adding recommendation feedback for project ${projectId}`);

    // TODO: Store feedback in a feedback table

    return { message: "Feedback recorded successfully" };
  }
}
