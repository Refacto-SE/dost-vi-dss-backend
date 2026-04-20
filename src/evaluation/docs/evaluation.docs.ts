import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiParam, ApiBody } from "@nestjs/swagger";
import { CommonDocs } from "@/common/docs/common.docs";
import { EvaluationResponseDto } from "@/evaluation/dto/evaluation-response.dto";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { RecommendationRecordDto } from "@/evaluation/dto/recommendation-record.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";

/**
 * Swagger documentation for Evaluation endpoints
 */
export class EvaluationDocs {
  /**
   * Documentation for POST /evaluate
   * Trigger ML evaluation
   */
  static evaluate() {
    return applyDecorators(
      ApiOperation({
        summary: "Trigger ML evaluation",
        description:
          "Start ML-powered evaluation workflow. Requires file tokens for PROJECT_PROPOSAL and TNA files from previous upload. ML service extracts proponent/project data, analyzes content, and generates success scores, explanations, and recommendations for each section. Creates complete evaluation record in database. File tokens are validated server-side to prevent path traversal.",
      }),
      ApiBody({
        schema: {
          type: "object",
          required: ["evaluator_id", "proposal_file_token", "tna_file_token"],
          properties: {
            evaluator_id: {
              type: "string",
              format: "uuid",
              description: "UUID of the user performing the evaluation",
              example: "660e8400-e29b-41d4-a716-446655440001",
            },
            proposal_file_token: {
              type: "string",
              description:
                "Opaque file token of the uploaded project proposal (from /files/upload)",
              example: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
            },
            tna_file_token: {
              type: "string",
              description:
                "Opaque file token of the uploaded TNA file (from /files/upload)",
              example: "TNA_1738512000000_tna.pdf",
            },
          },
        },
        examples: {
          complete: {
            summary: "Complete evaluation request",
            value: {
              evaluator_id: "660e8400-e29b-41d4-a716-446655440001",
              proposal_file_token:
                "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
              tna_file_token: "TNA_1738512000000_tna.pdf",
            },
          },
        },
      }),
      ApiResponse({
        status: 200,
        description: "Evaluation completed successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Project evaluation completed successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-02-03T10:00:00.000Z",
            },
            path: { type: "string", example: "/api/v1/evaluate" },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  example: "Evaluation completed successfully",
                },
                projectId: {
                  type: "string",
                  format: "uuid",
                  example: "550e8400-e29b-41d4-a716-446655440000",
                },
              },
            },
          },
        },
      }),
      CommonDocs.badRequestResponse(
        "Missing files or ML service error",
        "/api/v1/evaluate",
      ),
      CommonDocs.notFoundResponse("Evaluator or file", "/api/v1/evaluate"),
      CommonDocs.unauthorizedResponse("/api/v1/evaluate"),
      ApiResponse({
        status: 503,
        description: "ML service unavailable",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            statusCode: { type: "number", example: 503 },
            message: { type: "string", example: "ML service is unavailable" },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/evaluate" },
            correlationId: { type: "string", format: "uuid" },
          },
        },
      }),
    );
  }

  /**
   * Documentation for GET /evaluation/:projectId
   * Get complete evaluation results
   */
  static getLatest() {
    return applyDecorators(
      ApiOperation({
        summary: "Get evaluation results",
        description:
          "Retrieve complete evaluation results for a project including meta-evaluation (overall scores, status label, analysis summary, AI summary), proponent details, project information, all section-level evaluations with explanations, recommendations, and action items, plus the current authenticated user's feedback submission state for that project.",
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
        "Evaluation results retrieved successfully",
        "/api/v1/evaluation/:projectId",
        "Complete evaluation results for the project",
      ),
      CommonDocs.notFoundResponse(
        "Project or evaluation",
        "/api/v1/evaluation/:projectId",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/evaluation/:projectId"),
    );
  }

  /**
   * Documentation for POST /evaluation/:projectId/feedback
   * Submit evaluation feedback with aspect labels.
   */
  static submitEvaluationFeedback() {
    return applyDecorators(
      ApiOperation({
        summary: "Submit evaluation feedback",
        description:
          "Submit evaluator feedback with aspect labels for a project evaluation. Feedback rows become the source of truth; mode (majority) labels are derived from these rows when retraining runs.",
      }),
      ApiParam({
        name: "projectId",
        type: String,
        description: "UUID of the project",
        example: "550e8400-e29b-41d4-a716-446655440000",
      }),
      ApiBody({
        type: SubmitEvaluationFeedbackDto,
        examples: {
          complete: {
            summary: "Project feedback with all labels",
            value: {
              marketing_label: "High",
              technological_label: "Medium",
              financial_label: "High",
              management_label: "High",
              socio_economic_label: "High",
              environmental_label: "Medium",
            },
          },
        },
      }),
      ApiResponse({
        status: 201,
        description: "Evaluation feedback submitted successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 201 },
            message: {
              type: "string",
              example: "Evaluation feedback submitted successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-04-18T10:00:00.000Z",
            },
            path: {
              type: "string",
              example: "/api/v1/evaluation/:projectId/feedback",
            },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              type: "object",
              properties: {
                message: {
                  type: "string",
                  example: "Evaluation feedback submitted successfully",
                },
                project_id: {
                  type: "string",
                  format: "uuid",
                },
                feedback_state: {
                  type: "object",
                  properties: {
                    submitted: { type: "boolean", example: true },
                    submitted_at: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      CommonDocs.badRequestResponse(
        "Validation failed or evaluation not found",
        "/api/v1/evaluation/:projectId/feedback",
      ),
      CommonDocs.notFoundResponse(
        "Project or evaluation",
        "/api/v1/evaluation/:projectId/feedback",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/evaluation/:projectId/feedback"),
    );
  }

  /**
   * Documentation for PATCH /recommendations/:id
   * Update editable recommendation fields.
   */
  static updateRecommendation() {
    return applyDecorators(
      ApiOperation({
        summary: "Update recommendation",
        description:
          "Partially update recommendation title, description, and impact level. Read-only fields (evaluation_id, category, display_order) cannot be updated through this endpoint.",
      }),
      ApiParam({
        name: "id",
        type: String,
        description: "UUID of the recommendation",
        example: "550e8400-e29b-41d4-a716-446655440111",
      }),
      ApiBody({
        type: UpdateRecommendationDto,
        examples: {
          updateTitleAndImpact: {
            summary: "Update title and impact level",
            value: {
              title: "Refine operations workflow",
              impact_level: "Medium Impact",
            },
          },
          fullUpdate: {
            summary: "Update all editable fields",
            value: {
              title: "Strengthen financial controls",
              description:
                "Establish monthly cashflow tracking with variance analysis.",
              impact_level: "High Impact",
            },
          },
        },
      }),
      CommonDocs.standardResponse(
        RecommendationRecordDto,
        200,
        "Recommendation updated successfully",
        "/api/v1/recommendations/:id",
        "Recommendation updated successfully",
      ),
      CommonDocs.badRequestResponse(
        "Validation failed",
        "/api/v1/recommendations/:id",
      ),
      CommonDocs.notFoundResponse(
        "Recommendation",
        "/api/v1/recommendations/:id",
      ),
      CommonDocs.unauthorizedResponse("/api/v1/recommendations/:id"),
    );
  }

  /**
   * Documentation for PATCH /recommendations/:id/action-items
   * Replace all action items for a recommendation.
   */
  static updateRecommendationActionItems() {
    return applyDecorators(
      ApiOperation({
        summary: "Replace recommendation action items",
        description:
          "Bulk replace all action items for a recommendation. Existing action items are deleted, then the provided list is inserted in a single transaction.",
      }),
      ApiParam({
        name: "id",
        type: String,
        description: "UUID of the recommendation",
        example: "550e8400-e29b-41d4-a716-446655440111",
      }),
      ApiBody({
        type: UpdateRecommendationActionItemsDto,
        examples: {
          replaceWithItems: {
            summary: "Replace with new action items",
            value: {
              action_items: [
                {
                  description: "Review monthly KPIs",
                  display_order: 1,
                },
                {
                  description: "Update operations SOP",
                  display_order: 2,
                },
              ],
            },
          },
          clearAllItems: {
            summary: "Delete all action items",
            value: {
              action_items: [],
            },
          },
        },
      }),
      ApiResponse({
        status: 200,
        description: "Recommendation action items updated successfully",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: {
              type: "string",
              example: "Recommendation action items updated successfully",
            },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-02-03T10:00:00.000Z",
            },
            path: {
              type: "string",
              example: "/api/v1/recommendations/:id/action-items",
            },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
            data: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  recommendation_id: { type: "string", format: "uuid" },
                  description: { type: "string" },
                  display_order: { type: "number" },
                },
              },
            },
          },
        },
      }),
      CommonDocs.badRequestResponse(
        "Validation failed",
        "/api/v1/recommendations/:id/action-items",
      ),
      CommonDocs.notFoundResponse(
        "Recommendation",
        "/api/v1/recommendations/:id/action-items",
      ),
      CommonDocs.unauthorizedResponse(
        "/api/v1/recommendations/:id/action-items",
      ),
    );
  }

  /**
   * Documentation for GET /health/ml-service
   * Check ML service health
   */
  static mlServiceHealth() {
    return applyDecorators(
      ApiOperation({
        summary: "Check ML service health",
        description: "Verify ML service is reachable and operational",
      }),
      ApiResponse({
        status: 200,
        description: "ML service health returned",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            statusCode: { type: "number", example: 200 },
            message: { type: "string", example: "ML service is healthy" },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-02-03T10:00:00.000Z",
            },
            path: { type: "string", example: "/api/v1/health/ml-service" },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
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
      ApiResponse({
        status: 503,
        description: "ML service unavailable",
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            statusCode: { type: "number", example: 503 },
            message: { type: "string", example: "ML service is unavailable" },
            timestamp: { type: "string", format: "date-time" },
            path: { type: "string", example: "/api/v1/health/ml-service" },
            correlationId: { type: "string", format: "uuid" },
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
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-02-03T10:00:00.000Z",
            },
            path: { type: "string", example: "/api/v1/health" },
            correlationId: {
              type: "string",
              format: "uuid",
              example: "550e8400-e29b-41d4-a716-446655440000",
            },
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
