import { Injectable, Logger } from "@nestjs/common";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { CreateEvaluationDto } from "@/evaluation/dto/create-evaluation.dto";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";
import { EvaluationPrerequisitesValidator } from "@/evaluation/validators";
import {
  EvaluationStorageService,
  EvaluatedProjectQueryService,
  FeedbackService,
  ProjectStatusService,
  RecommendationService,
} from "@/evaluation/services";
import { MLRequestMapper } from "@/evaluation/mappers";
import { MLHealthResponse } from "@/ml-client/dto";
import { ActionItem, Recommendation } from "@/generated/prisma/client";
import { UpdateProjectStatusDto } from "@/project-proposal/dto";

/**
 * Orchestrator for evaluation workflow.
 * Main responsibilities:
 * 1. Validate prerequisites (evaluator exists)
 * 2. Retrieve file contents from storage
 * 3. Call ML service with file contents
 * 4. Store complete ML response in database
 * 5. Return simple status message
 */
@Injectable()
export class EvaluationService {
  private readonly logger = new Logger(EvaluationService.name);

  constructor(
    private fileService: FileHandlingService,
    private mlClient: MLClientService,
    private validator: EvaluationPrerequisitesValidator,
    private evaluationStorage: EvaluationStorageService,
    private evaluatedProjectQuery: EvaluatedProjectQueryService,
    private feedbackService: FeedbackService,
    private projectStatusService: ProjectStatusService,
    private recommendationService: RecommendationService,
  ) {}

  /**
   * Main evaluation orchestrator.
   * Flow: validation → file retrieval → ML call → database storage → return status.
   */
  async evaluateProject(
    createDto: CreateEvaluationDto,
  ): Promise<{ message: string; projectId: string }> {
    const { evaluator_id, proposal_file_token, tna_file_token } = createDto;

    this.logger.log(`Starting evaluation by evaluator: ${evaluator_id}`);

    // Step 1: Validate evaluator exists
    await this.validator.validateEvaluatorExists(evaluator_id);

    // Step 2: Retrieve file contents using secure tokens
    this.logger.log(`Retrieving file contents from storage`);
    const proposalContent =
      await this.fileService.getFileContent(proposal_file_token);
    const tnaContent = await this.fileService.getFileContent(tna_file_token);

    // Step 3: Create ML request and call service
    this.logger.log(`Sending request to ML service`);
    const mlRequest = MLRequestMapper.fromFiles(proposalContent, tnaContent);

    const mlResponse = await this.mlClient.evaluateProject(mlRequest);
    this.logger.log(`Received ML response`);

    // Step 4: Store complete ML response in database
    this.logger.log(`Storing evaluation results in database`);
    const result = await this.evaluationStorage.storeEvaluationResults(
      evaluator_id,
      mlResponse,
    );

    this.logger.log(
      `Evaluation completed successfully for project: ${result.projectId}`,
    );

    // Step 5: Clean up temporary files after successful evaluation
    try {
      this.logger.log(`Cleaning up temporary files`);
      await this.fileService.deleteFile(proposal_file_token);
      await this.fileService.deleteFile(tna_file_token);
      this.logger.log(`Temporary files cleaned up successfully`);
    } catch (error) {
      // Log cleanup failure but don't fail the whole operation
      this.logger.warn(
        `Failed to clean up temporary files: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return {
      message: result.message,
      projectId: result.projectId,
    };
  }

  /**
   * Get single evaluated project details.
   * Retrieves full evaluation data from database by project ID.
   */
  async getEvaluatedProject(
    projectId: string,
    submittedBy?: string,
  ): Promise<EvaluationResponseDto> {
    return this.evaluatedProjectQuery.getEvaluatedProject(
      projectId,
      submittedBy,
    );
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
    updateStatusDto: UpdateProjectStatusDto,
  ): Promise<{ message: string }> {
    return this.projectStatusService.updateStatus(projectId, updateStatusDto);
  }

  /**
   * Submit evaluation feedback with aspect labels.
   * Stores feedback rows used later for mode-based retraining labels.
   */
  async submitEvaluationFeedback(
    projectId: string,
    dto: SubmitEvaluationFeedbackDto,
    submittedBy?: string,
  ): Promise<{ message: string; project_id: string }> {
    return this.feedbackService.submitEvaluationFeedback(
      projectId,
      dto,
      submittedBy,
    );
  }

  async updateRecommendation(
    recommendationId: string,
    dto: UpdateRecommendationDto,
  ): Promise<Recommendation> {
    return this.recommendationService.updateRecommendation(
      recommendationId,
      dto,
    );
  }

  async replaceRecommendationActionItems(
    recommendationId: string,
    dto: UpdateRecommendationActionItemsDto,
  ): Promise<ActionItem[]> {
    return this.recommendationService.replaceActionItems(
      recommendationId,
      dto.action_items,
    );
  }

  /**
   * Get ML Service health
   */
  async getMLServiceHealth(): Promise<MLHealthResponse> {
    return this.mlClient.healthCheck();
  }
}
