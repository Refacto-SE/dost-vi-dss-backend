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
      CommonDocs.standardResponse(
        EvaluationResponseDto,
        201,
        "Evaluation completed successfully",
        "/api/v1/projects/:projectId/evaluate",
        "Returns detailed scores, explanations, and recommendations for each section",
      ),
      CommonDocs.badRequestResponse(
        "Missing required files (PROJECT_PROPOSAL or TNA) or ML service error",
        "/api/v1/projects/:projectId/evaluate",
      ),
      CommonDocs.notFoundResponse(
        "Project or evaluator",
        "/api/v1/projects/:projectId/evaluate",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:projectId/evaluate"),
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
      CommonDocs.standardResponse(
        EvaluationResponseDto,
        200,
        "Latest evaluation retrieved successfully",
        "/api/v1/projects/:projectId/evaluation",
        "Most recent evaluation result for the project",
      ),
      CommonDocs.notFoundResponse(
        "Evaluation",
        "/api/v1/projects/:projectId/evaluation",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/projects/:projectId/evaluation"),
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
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: "Evaluation history endpoint" },
            timestamp: { type: "string", format: "date-time" },
            path: {
              type: "string",
              example: "/api/v1/projects/:projectId/evaluations",
            },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  example: "Evaluation history endpoint",
                },
              },
            },
          },
        },
      }),
      CommonDocs.unauthorizedResponse(
        "/api/v1/projects/:projectId/evaluations",
      ),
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
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Feedback recorded successfully",
            },
            timestamp: { type: "string", format: "date-time" },
            path: {
              type: "string",
              example: "/api/v1/projects/:projectId/evaluation/feedback",
            },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  example: "Feedback recorded successfully",
                },
              },
            },
          },
        },
      }),
      CommonDocs.unauthorizedResponse(
        "/api/v1/projects/:projectId/evaluation/feedback",
      ),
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
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: "ML service is healthy" },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/health/ml-service" },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                status: { type: "string", example: "ok" },
                url: { type: "string", example: "http://localhost:8000" },
              },
            },
          },
        },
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
      ApiResponse({
        status: 200,
        description: "System is healthy",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: "System is healthy" },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/health" },
            correlationId: { type: "string", format: "uuid" },
            data: {
              type: "object",
              properties: {
                database: { type: "string", example: "connected" },
                status: { type: "string", example: "ok" },
              },
            },
          },
        },
      }),
      ApiResponse({
        status: 500,
        description: "Database connection failed",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            statusCode: { type: "number", example: 500 },
            message: { type: "string", example: "Database connection failed" },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/health" },
            correlationId: { type: "string", format: "uuid" },
          },
        },
      }),
    );
  }
}
