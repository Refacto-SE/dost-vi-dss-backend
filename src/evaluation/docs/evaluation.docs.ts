import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiParam, ApiBody } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";

/**
 * Swagger documentation for Evaluation endpoints
 */
export class EvaluationDocs {
  /**
   * Documentation for POST /projects/:projectId/evaluate
   * Trigger ML evaluation
   */
  static evaluate() {
    return applyDecorators(
      ApiOperation({
        summary: "Trigger ML evaluation",
        description:
          "Start ML-powered evaluation for a project. Requires PROJECT_PROPOSAL and TNA files to be uploaded first. ML service extracts data and generates success scores for each section.",
      }),
      ApiParam({
        name: "projectId",
        type: String,
        description: "UUID of the project to evaluate",
        example: "550e8400-e29b-41d4-a716-446655440000",
      }),
      ApiBody({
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
      }),
      ApiResponse({
        status: 201,
        description:
          "Evaluation completed successfully. Returns detailed scores, explanations, and recommendations for each section.",
        type: EvaluationResponseDto,
      }),
      ApiResponse({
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
      }),
      CommonDocs.notFoundResponse("Project or evaluator"),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /projects/:projectId/evaluation
   * Get latest evaluation
   */
  static getLatest() {
    return applyDecorators(
      ApiOperation({
        summary: "Get latest evaluation",
        description:
          "Get the most recent evaluation result for a project including all section scores, explanations, and recommendations",
      }),
      ApiParam({
        name: "projectId",
        type: String,
        description: "UUID of the project",
        example: "550e8400-e29b-41d4-a716-446655440000",
      }),
      ApiResponse({
        status: 200,
        description: "Evaluation retrieved successfully",
        type: EvaluationResponseDto,
      }),
      CommonDocs.notFoundResponse("Evaluation"),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /projects/:projectId/evaluations
   * Get evaluation history
   */
  static getHistory() {
    return applyDecorators(
      ApiOperation({
        summary: "Get evaluation history",
        description:
          "Returns placeholder response. History storage not yet implemented.",
      }),
      ApiResponse({
        status: 200,
        description: "Placeholder response",
        schema: { example: { message: "Evaluation history endpoint" } },
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for POST /projects/:projectId/evaluation/feedback
   * Submit evaluation feedback
   */
  static submitFeedback() {
    return applyDecorators(
      ApiOperation({
        summary: "Submit evaluation feedback",
        description:
          "Submit feedback on prediction accuracy or recommendation helpfulness. Persists feedback for future model improvements.",
      }),
      ApiBody({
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
      }),
      ApiResponse({
        status: 200,
        description: "Feedback recorded",
        schema: { example: { message: "Feedback recorded successfully" } },
      }),
      CommonDocs.unauthorizedResponse(),
    );
  }

  /**
   * Documentation for GET /health/ml-service
   * Check ML service health
   */
  static mlServiceHealth() {
    return applyDecorators(
      ApiResponse({
        status: 200,
        description: "ML service health returned",
        schema: { example: { status: "ok", url: "http://localhost:8000" } },
      }),
    );
  }

  /**
   * Documentation for GET /health
   * Health check
   */
  static healthCheck() {
    return applyDecorators(
      ApiOperation({
        summary: "Health check",
        description: "Check API and database health status",
      }),
      ApiResponse({ status: 200, description: "System is healthy" }),
      ApiResponse({ status: 500, description: "Database connection failed" }),
    );
  }
}
