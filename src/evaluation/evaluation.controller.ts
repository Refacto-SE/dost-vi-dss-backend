import { Controller, Post, Get, Body, Param, Patch, Req } from "@nestjs/common";
import { Request } from "express";
import { EvaluationService } from "@/evaluation/evaluation.service";
import { PrismaService } from "@/prisma/prisma.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { Public } from "@/auth/decorator/public.decorator";
import { EvaluationDocs } from "@/evaluation/docs/evaluation.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { CreateEvaluationDto } from "@/evaluation/dto/create-evaluation.dto";
import { UpdateRecommendationDto } from "@/evaluation/dto/update-recommendation.dto";
import { UpdateRecommendationActionItemsDto } from "@/evaluation/dto/update-recommendation-action-items.dto";
import { SubmitEvaluationFeedbackDto } from "@/evaluation/dto/submit-evaluation-feedback.dto";

@ApiTags("evaluation")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "", version: "1" })
@Roles("EVALUATOR", "ADMIN")
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  /**
   * POST /evaluate
   * Start evaluation for a project (triggered after file uploads).
   * Returns simple status message indicating evaluation completion.
   */
  @Post("evaluate")
  @EvaluationDocs.evaluate()
  @ResponseMessage("Project evaluation completed successfully")
  async evaluateProject(@Body() dto: CreateEvaluationDto) {
    return await this.evaluationService.evaluateProject(dto);
  }

  /**
   * GET /evaluation/:projectId
   * Get complete evaluation results for a project.
   * Retrieves all stored evaluation data from database.
   */
  @Get("evaluation/:projectId")
  @EvaluationDocs.getLatest()
  @ResponseMessage("Evaluation results retrieved successfully")
  async getEvaluation(
    @Param("projectId") projectId: string,
    @Req() req: Request,
  ) {
    const user = req.user as { id?: string } | undefined;
    return this.evaluationService.getEvaluatedProject(projectId, user?.id);
  }

  /**
   * POST /evaluation/:projectId/feedback
   * Submit evaluation feedback with aspect labels.
   * Stores feedback rows used for mode-based retraining labels.
   */
  @Post("evaluation/:projectId/feedback")
  @EvaluationDocs.submitEvaluationFeedback()
  @ResponseMessage("Evaluation feedback submitted successfully")
  async submitEvaluationFeedback(
    @Param("projectId") projectId: string,
    @Body() dto: SubmitEvaluationFeedbackDto,
    @Req() req: Request,
  ) {
    const user = req.user as { id?: string } | undefined;
    return this.evaluationService.submitEvaluationFeedback(
      projectId,
      dto,
      user?.id,
    );
  }

  /**
   * PATCH /recommendations/:id
   * Update editable fields of a recommendation.
   */
  @Patch("recommendations/:id")
  @EvaluationDocs.updateRecommendation()
  @ResponseMessage("Recommendation updated successfully")
  async updateRecommendation(
    @Param("id") id: string,
    @Body() dto: UpdateRecommendationDto,
  ) {
    return this.evaluationService.updateRecommendation(id, dto);
  }

  /**
   * PATCH /recommendations/:id/action-items
   * Replace all action items for a recommendation.
   */
  @Patch("recommendations/:id/action-items")
  @EvaluationDocs.updateRecommendationActionItems()
  @ResponseMessage("Recommendation action items updated successfully")
  async replaceRecommendationActionItems(
    @Param("id") id: string,
    @Body() dto: UpdateRecommendationActionItemsDto,
  ) {
    return this.evaluationService.replaceRecommendationActionItems(id, dto);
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

  /**
   * GET /health/sections
   * Dev endpoint: List all sections in the database
   */
  @Get("sections")
  @Public()
  @ResponseMessage("Sections retrieved successfully")
  async getSections() {
    const sections = await this.prisma.section.findMany({
      select: {
        id: true,
        name: true,
        display_order: true,
        description: true,
      },
      orderBy: {
        display_order: "asc",
      },
    });
    return sections;
  }
}
