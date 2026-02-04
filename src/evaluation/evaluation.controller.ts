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
  async evaluateProject(
    @Body("evaluator_id") evaluator_id: string,
    @Body("proposal_file_token") proposal_file_token: string,
    @Body("tna_file_token") tna_file_token: string,
  ) {
    return await this.evaluationService.evaluateProject({
      evaluator_id,
      proposal_file_token,
      tna_file_token,
    });
  }

  /**
   * GET /evaluation/:projectId
   * Get complete evaluation results for a project.
   * Retrieves all stored evaluation data from database.
   */
  @Get("evaluation/:projectId")
  @EvaluationDocs.getLatest()
  @ResponseMessage("Evaluation results retrieved successfully")
  async getEvaluation(@Param("projectId") projectId: string) {
    return this.evaluationService.getEvaluatedProject(projectId);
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
