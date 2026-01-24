import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { CreateEvaluationDto } from "@/evaluation/dto/create-evaluation.dto";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import { EvaluatedProjectSummaryDto } from "@/evaluation/dto/evaluated-project-summary.dto";
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";
import {
  MLRequestMapper,
  EvaluationResponseMapper,
} from "@/evaluation/mappers";
import {
  EvaluationStorageService,
  TrainingDataService,
  EvaluatedProjectQueryService,
  FeedbackService,
  ProjectStatusService,
} from "@/evaluation/services";
import { ModelVersionRepository } from "@/evaluation/repositories";

/**
 * Orchestrator for evaluation workflow.
 * Coordinates file retrieval, ML service calls, data persistence, and response formatting.
 * Delegates to validators, mappers, repositories, and sub-services.
 */
@Injectable()
export class EvaluationService {
  private readonly logger = new Logger(EvaluationService.name);

  constructor(
    private prisma: PrismaService,
    private projectService: ProjectProposalService,
    private fileService: FileHandlingService,
    private mlClient: MLClientService,
    private validator: EvaluationPrerequisitesValidator,
    private evaluationStorage: EvaluationStorageService,
    private trainingData: TrainingDataService,
    private modelVersionRepo: ModelVersionRepository,
    private evaluatedProjectQuery: EvaluatedProjectQueryService,
    private feedbackService: FeedbackService,
    private projectStatusService: ProjectStatusService,
  ) {}

  /**
   * Main evaluation orchestrator.
   * Coordinates: validation → file retrieval → ML call → data persistence → response mapping.
   */
  async evaluateProject(
    createDto: CreateEvaluationDto,
  ): Promise<EvaluationResponseDto> {
    const { project_id, evaluator_id } = createDto;

    this.logger.log(`Starting evaluation for project ${project_id}`);

    // Step 1: Validate prerequisites
    await this.validator.validateEvaluatorExists(evaluator_id);
    await this.validator.validateProjectAndFiles(project_id);

    // Step 2: Retrieve files
    const proposalFile = await this.fileService.getFileByDocumentType(
      project_id,
      "PROJECT_PROPOSAL",
    );
    const tnaFile = await this.fileService.getFileByDocumentType(
      project_id,
      "TNA",
    );
    const proposalContent = await this.fileService.getFileContent(
      proposalFile.id,
    );
    const tnaContent = await this.fileService.getFileContent(tnaFile.id);

    // Step 3: Create ML request and call service
    const mlRequest = MLRequestMapper.fromFiles(
      project_id,
      proposalFile,
      proposalContent,
      tnaFile,
      tnaContent,
    );
    const mlResponse = await this.mlClient.evaluateProject(mlRequest);

    // Step 4: Update project with extracted data
    await this.projectService.updateWithExtractedData(
      project_id,
      mlResponse.extracted_proponent,
      {
        project_title: mlResponse.extracted_metadata.project_title,
        budget: mlResponse.extracted_metadata.budget,
        duration_months: mlResponse.extracted_metadata.duration_months,
        sector: mlResponse.extracted_metadata.sector,
        overall_success_score: mlResponse.overall_success_score,
        prediction_summary: mlResponse.prediction_summary,
      },
    );

    // Step 5: Validate and map project sections
    const sectionIds = mlResponse.section_evaluations.map(
      (se) => se.section_id,
    );
    const projectSectionMap = await this.validator.validateProjectSectionsExist(
      project_id,
      sectionIds,
    );

    // Step 6: Fetch active model versions
    const modelVersionMap =
      await this.modelVersionRepo.findActiveBySections(sectionIds);

    // Step 7: Store evaluation results
    const evaluationResults =
      await this.evaluationStorage.storeEvaluationResults(
        project_id,
        evaluator_id,
        mlResponse,
        projectSectionMap,
        this.mapModelVersions(modelVersionMap),
      );

    // Step 8: Fetch updated project and evaluator
    const [updatedProject, evaluator] = await Promise.all([
      this.prisma.project.findUnique({
        where: { id: project_id },
        include: { proponent: true },
      }),
      this.prisma.user.findUnique({ where: { id: evaluator_id } }),
    ]);

    // Step 9: Return formatted response
    return EvaluationResponseMapper.toResponseDto(
      updatedProject!,
      evaluator!,
      mlResponse,
      evaluationResults,
    );
  }

  /**
   * Helper: Convert Model_Version map to section_id → model_version_id map.
   */
  private mapModelVersions(
    versionMap: Map<string, { id: string }>,
  ): Map<string, string> {
    const result = new Map<string, string>();
    versionMap.forEach((v, sectionId) => result.set(sectionId, v.id));
    return result;
  }

  /**
   * Get all evaluated projects (for dropdown lists)
   */
  async getAllEvaluatedProjects(): Promise<EvaluatedProjectSummaryDto[]> {
    return this.evaluatedProjectQuery.getAllEvaluatedProjects();
  }

  /**
   * Get single evaluated project details
   */
  async getEvaluatedProject(projectId: string): Promise<EvaluationResponseDto> {
    return this.evaluatedProjectQuery.getEvaluatedProject(projectId);
  }

  /**
   * Add feedback for predictions
   */
  addPredictionFeedback(
    projectId: string,
    feedback: { is_accurate: boolean; comment?: string },
  ): { message: string } {
    return this.feedbackService.recordPredictionFeedback(projectId, feedback);
  }

  /**
   * Add feedback for recommendations
   */
  addRecommendationFeedback(
    projectId: string,
    feedback: { is_helpful: boolean; comment?: string },
  ): { message: string } {
    return this.feedbackService.recordRecommendationFeedback(
      projectId,
      feedback,
    );
  }

  /**
   * Update project status and trigger retraining if threshold met
   */
  async updateProjectStatus(
    projectId: string,
    status: "GRADUATED" | "TERMINATED" | "WITHDRAWN" | "INPROGRESS",
  ): Promise<{ message: string; retraining_triggered?: boolean }> {
    return this.projectStatusService.updateStatus(projectId, status);
  }

  /**
   * Get ML Service health
   */
  async getMLServiceHealth() {
    return this.mlClient.healthCheck();
  }
}
