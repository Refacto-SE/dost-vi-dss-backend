import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { ProponentRepository } from "@/project-proposal/repositories/proponent.repository";
import { EvaluationAggregateRepository } from "@/evaluation/repositories/evaluation-aggregate.repository";
import { SystemConfigService } from "@/system-config/system-config.service";
import { StatusLabelClassifierService } from "@/evaluation/services/status-label-classifier.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";

/**
 * Handles storage of complete evaluation results from ML service.
 * Uses Aggregate Repository pattern for evaluation domain entities.
 */
@Injectable()
export class EvaluationStorageService {
  private readonly logger = new Logger(EvaluationStorageService.name);

  constructor(
    private prisma: PrismaService,
    private projectRepo: ProjectRepository,
    private proponentRepo: ProponentRepository,
    private evaluationAggregateRepo: EvaluationAggregateRepository,
    private systemConfigService: SystemConfigService,
    private statusLabelClassifier: StatusLabelClassifierService,
    private trainingDataService: TrainingDataService,
  ) {}

  /**
   * Store complete ML evaluation response in database.
   * Creates all related entities in a single transaction.
   */
  async storeEvaluationResults(
    evaluatorId: string,
    mlResponse: MLResponseDto,
  ): Promise<{ projectId: string; message: string }> {
    if (!mlResponse.record) {
      throw new BadRequestException(
        "ML response is missing the retraining record payload",
      );
    }

    const thresholdSettings =
      await this.systemConfigService.getThresholdSettings();
    const computedStatusLabel = this.statusLabelClassifier.classify(
      mlResponse.meta_evaluation.overall_success_rate,
      {
        likelySuccessfulMin: thresholdSettings.likelySuccessfulMin,
        moderateRiskMin: thresholdSettings.moderateRiskMin,
        atRiskMin: thresholdSettings.atRiskMin,
      },
    );

    return await this.prisma.$transaction(
      async (tx) => {
        // Step 1: Create isolated Proponent instance per upload
        const proponent = await this.proponentRepo.create(
          {
            name: mlResponse.proponent.name,
            email: mlResponse.proponent.email,
            address: mlResponse.proponent.address,
            contact_number: mlResponse.proponent.contact_number,
          },
          tx,
        );
        this.logger.log(`Created proponent instance: ${proponent.id}`);

        // Step 2: Create Project
        const project = await this.projectRepo.create(
          {
            proponent_id: proponent.id,
            project_title: mlResponse.project.project_title,
            budget: mlResponse.project.budget,
            sector: mlResponse.project.sector,
            status: "INPROGRESS",
          },
          tx,
        );
        this.logger.log(`Created project: ${project.id}`);

        // Step 3: Create complete evaluation aggregate (meta, analysis, AI summary, sections, etc.)
        await this.evaluationAggregateRepo.createEvaluationAggregate(
          {
            projectId: project.id,
            evaluatorId,
            metaEvaluation: {
              overall_success_rate:
                mlResponse.meta_evaluation.overall_success_rate,
              overall_confidence: mlResponse.meta_evaluation.overall_confidence,
              status_label: computedStatusLabel,
            },
            analysisSummary: {
              strengths: mlResponse.analysis_summary.strengths,
              areas_for_attention:
                mlResponse.analysis_summary.areas_for_attention,
              market_assessment: mlResponse.analysis_summary.market_assessment,
            },
            aiSummary: {
              content: mlResponse.meta_evaluation.recommendationSummary,
            },
            sections: mlResponse.sections,
          },
          tx,
        );

        const emptyAspects = [
          "marketing_aspect",
          "technological_aspect",
          "financial_aspect",
          "management_aspect",
          "socio_economic_aspect",
          "environmental_aspect",
        ].filter((aspect) => {
          const val =
            mlResponse.record[aspect as keyof typeof mlResponse.record];
          return (
            !val ||
            String(val).trim() === "" ||
            String(val).trim().toUpperCase() === "EMPTY"
          );
        });

        if (emptyAspects.length > 0) {
          this.logger.warn(
            `ML Service returned empty text for the following aspects (Project ID: ${project.id}): ${emptyAspects.join(", ")}`,
          );
        }

        await this.trainingDataService.createFromEvaluation(
          {
            projectId: project.id,
            record: mlResponse.record,
            projectStatusSnapshot: project.status,
          },
          tx,
        );

        this.logger.log(
          `Stored complete evaluation for project: ${project.id}`,
        );

        return {
          projectId: project.id,
          message: "Evaluation completed successfully",
        };
      },
      {
        maxWait: 15000, // Maximum wait time before timeout (15 seconds)
        timeout: 15000, // Maximum time for transaction to complete (15 seconds)
      },
    );
  }
}
