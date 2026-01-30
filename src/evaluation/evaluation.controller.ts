import { Controller, Post, Get, Body, Param } from "@nestjs/common";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { PrismaService } from "@/prisma/prisma.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { Public } from "@/auth/decorator/public.decorator";
import { EvaluationDocs } from "@/evaluation/docs/evaluation.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";

@ApiTags("evaluation")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "projects/:projectId", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  /**
   * POST /projects/:projectId/evaluate
   * Start evaluation for a project (triggered after file uploads)
   */
  @Post("evaluate")
  @EvaluationDocs.evaluate()
  @ResponseMessage("Project evaluation completed successfully")
  evaluateProject(
    @Param("projectId") projectId: string,
    @Body("evaluator_id") evaluator_id: string,
  ) {
    return this.evaluationService.evaluateProject({
      project_id: projectId,
      evaluator_id,
    });
  }

  /**
   * GET /projects/:projectId/evaluation
   * Get latest evaluation for a project
   */
  @Get("evaluation")
  @EvaluationDocs.getLatest()
  @ResponseMessage("Evaluation results retrieved successfully")
  getEvaluation(@Param("projectId") projectId: string) {
    return this.evaluationService.getEvaluatedProject(projectId);
  }

  /**
   * GET /projects/:projectId/evaluations
   * Get all evaluations for a project (history)
   */
  @Get("evaluations")
  @EvaluationDocs.getHistory()
  @ResponseMessage("Evaluation history retrieved successfully")
  getEvaluationHistory(@Param("projectId") _projectId: string) {
    // TODO: Implement evaluation history
    return { message: "Evaluation history endpoint" };
  }

  /**
   * POST /projects/:projectId/evaluation/feedback
   * Submit feedback on evaluation (prediction + recommendation)
   */
  @Post("evaluation/feedback")
  @EvaluationDocs.submitFeedback()
  @ResponseMessage("Feedback submitted successfully")
  addEvaluationFeedback(
    @Param("projectId") projectId: string,
    @Body()
    feedback: {
      feedback_type: "prediction" | "recommendation";
      is_accurate?: boolean;
      is_helpful?: boolean;
      comment?: string;
    },
  ) {
    if (feedback.feedback_type === "prediction") {
      return this.evaluationService.addPredictionFeedback(projectId, {
        is_accurate: feedback.is_accurate || false,
        comment: feedback.comment,
      });
    } else {
      return this.evaluationService.addRecommendationFeedback(projectId, {
        is_helpful: feedback.is_helpful || false,
        comment: feedback.comment,
      });
    }
  }
}

// Separate controller for health endpoints
@ApiTags("health")
@Controller({ path: "health", version: "1" })
export class HealthController {
  constructor(
    private readonly evaluationService: EvaluationService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * GET /health/ml-service
   * Check ML Service health status
   */
  @Get("ml-service")
  @Public()
  @EvaluationDocs.mlServiceHealth()
  checkMLServiceHealth() {
    return this.evaluationService.getMLServiceHealth();
  }

  /**
   * GET /health
   * Check API and database health status
   */
  @Get()
  @Public()
  @EvaluationDocs.healthCheck()
  async healthCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        status: "error",
        database: "disconnected",
        error: message,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
