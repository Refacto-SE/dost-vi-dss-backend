import { Controller, Post, Get, Body, Param } from "@nestjs/common";
import { EvaluationService } from "./evaluation.service";
import { Roles } from "../auth/decorator/roles.decorator";
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // Uncomment when auth is ready

@Controller({ path: "projects/:projectId", version: "1" })
// @UseGuards(JwtAuthGuard) // Uncomment when auth is ready
@Roles("EVALUATOR", "ADMIN")
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  /**
   * POST /projects/:projectId/evaluate
   * Start evaluation for a project (triggered after file uploads)
   */
  @Post("evaluate")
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
  getEvaluation(@Param("projectId") projectId: string) {
    return this.evaluationService.getEvaluatedProject(projectId);
  }

  /**
   * GET /projects/:projectId/evaluations
   * Get all evaluations for a project (history)
   */
  @Get("evaluations")
  getEvaluationHistory(@Param("projectId") _projectId: string) {
    // TODO: Implement evaluation history
    return { message: "Evaluation history endpoint" };
  }

  /**
   * POST /projects/:projectId/evaluation/feedback
   * Submit feedback on evaluation (prediction + recommendation)
   */
  @Post("evaluation/feedback")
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
@Controller("health")
export class HealthController {
  constructor(private readonly evaluationService: EvaluationService) {}

  /**
   * GET /health/ml-service
   * Check ML Service health status
   */
  @Get("ml-service")
  checkMLServiceHealth() {
    return this.evaluationService.getMLServiceHealth();
  }
}
