import { Controller, Post, Get, Body, Param } from "@nestjs/common";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { PrismaService } from "@/prisma/prisma.service";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import { Roles } from "@/auth/decorator/roles.decorator";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from "@nestjs/swagger";
import { Public } from "@/auth/decorator/public.decorator";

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
  @ApiOperation({
    summary: "Trigger ML evaluation",
    description:
      "Start ML-powered evaluation for a project. Requires PROJECT_PROPOSAL and TNA files to be uploaded first. ML service extracts data and generates success scores for each section.",
  })
  @ApiParam({
    name: "projectId",
    type: String,
    description: "UUID of the project to evaluate",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @ApiBody({
    schema: {
      type: "object",
      required: ["evaluator_id"],
      properties: {
        evaluator_id: {
          type: "string",
          format: "uuid",
          description: "UUID of the user performing the evaluation",
          example: "660e8400-e29b-41d4-a716-446655440001",
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description:
      "Evaluation completed successfully. Returns detailed scores, explanations, and recommendations for each section.",
    type: EvaluationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      "Missing required files (PROJECT_PROPOSAL or TNA) or ML service error",
    schema: {
      example: {
        statusCode: 400,
        message:
          "Project must have both PROJECT_PROPOSAL and TNA files uploaded",
        error: "Bad Request",
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: "Project or evaluator not found",
    schema: {
      example: {
        statusCode: 404,
        message:
          "Project with ID 550e8400-e29b-41d4-a716-446655440000 not found",
        error: "Not Found",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  @ApiOperation({
    summary: "Get latest evaluation",
    description:
      "Get the most recent evaluation result for a project including all section scores, explanations, and recommendations",
  })
  @ApiParam({
    name: "projectId",
    type: String,
    description: "UUID of the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @ApiResponse({
    status: 200,
    description: "Evaluation retrieved successfully",
    type: EvaluationResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: "Evaluation not found for this project",
    schema: {
      example: {
        statusCode: 404,
        message:
          "No evaluation found for project 550e8400-e29b-41d4-a716-446655440000",
        error: "Not Found",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  getEvaluation(@Param("projectId") projectId: string) {
    return this.evaluationService.getEvaluatedProject(projectId);
  }

  /**
   * GET /projects/:projectId/evaluations
   * Get all evaluations for a project (history)
   */
  @Get("evaluations")
  @ApiOperation({
    summary: "Get evaluation history",
    description:
      "Returns placeholder response. History storage not yet implemented.",
  })
  @ApiResponse({
    status: 200,
    description: "Placeholder response",
    schema: { example: { message: "Evaluation history endpoint" } },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
  getEvaluationHistory(@Param("projectId") _projectId: string) {
    // TODO: Implement evaluation history
    return { message: "Evaluation history endpoint" };
  }

  /**
   * POST /projects/:projectId/evaluation/feedback
   * Submit feedback on evaluation (prediction + recommendation)
   */
  @Post("evaluation/feedback")
  @ApiOperation({
    summary: "Submit evaluation feedback",
    description:
      "Submit feedback on prediction accuracy or recommendation helpfulness. Persists feedback for future model improvements.",
  })
  @ApiBody({
    schema: {
      type: "object",
      required: ["feedback_type"],
      properties: {
        feedback_type: {
          type: "string",
          enum: ["prediction", "recommendation"],
        },
        is_accurate: {
          type: "boolean",
          description: "For prediction feedback",
        },
        is_helpful: {
          type: "boolean",
          description: "For recommendation feedback",
        },
        comment: {
          type: "string",
          description: "Optional freeform comment",
        },
      },
      examples: {
        prediction: {
          summary: "Prediction feedback",
          value: {
            feedback_type: "prediction",
            is_accurate: true,
            comment: "Scores aligned with domain review",
          },
        },
        recommendation: {
          summary: "Recommendation feedback",
          value: {
            feedback_type: "recommendation",
            is_helpful: false,
            comment: "Action items need more specificity",
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: "Feedback recorded",
    schema: { example: { message: "Feedback recorded successfully" } },
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - missing or invalid JWT token",
  })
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
  @ApiResponse({
    status: 200,
    description: "ML service health returned",
    schema: { example: { status: "ok", url: "http://localhost:8000" } },
  })
  checkMLServiceHealth() {
    return this.evaluationService.getMLServiceHealth();
  }

  /**
   * GET /health
   * Check API and database health status
   */
  @Get()
  @Public()
  @ApiOperation({
    summary: "Health check",
    description: "Check API and database health status",
  })
  @ApiResponse({ status: 200, description: "System is healthy" })
  @ApiResponse({ status: 500, description: "Database connection failed" })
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
