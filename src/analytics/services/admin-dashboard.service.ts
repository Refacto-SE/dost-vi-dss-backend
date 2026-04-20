import { Injectable, Logger } from "@nestjs/common";
import { MLClientService } from "@/ml-client/ml-client.service";
import { AnalyticsRepository } from "@/analytics/repositories";
import {
  AdminDashboardDto,
  MlServiceHealthDto,
} from "@/analytics/dto/admin-dashboard.dto";
import { TrainingDataService } from "@/evaluation/services/training-data.service";

/**
 * Service for assembling admin dashboard statistics.
 * Aggregates ML service metrics and backend DB data into a single response.
 */
@Injectable()
export class AdminDashboardService {
  private readonly logger = new Logger(AdminDashboardService.name);

  constructor(
    private readonly mlClientService: MLClientService,
    private readonly analyticsRepository: AnalyticsRepository,
    private readonly trainingDataService: TrainingDataService,
  ) {}

  async getAdminDashboard(): Promise<AdminDashboardDto> {
    const [accuracyResult, healthResult, pendingCount, lastRetrainedAt] =
      await Promise.allSettled([
        this.mlClientService.getModelAccuracy(),
        this.mlClientService.healthCheck(),
        this.trainingDataService.getEligibleTrainingDataCount(),
        this.analyticsRepository.getLastRetrainedAt(),
      ]);

    // --- Model Accuracy ---
    let modelAccuracy: number | null = null;
    let accuracyAvailable = false;

    if (accuracyResult.status === "fulfilled") {
      modelAccuracy = accuracyResult.value.accuracy;
      accuracyAvailable = true;
    } else {
      this.logger.warn(
        `Failed to fetch model accuracy from ML service: ${accuracyResult.reason instanceof Error ? accuracyResult.reason.message : String(accuracyResult.reason)}`,
      );
    }

    // --- ML Service Health ---
    let mlServiceHealth: MlServiceHealthDto;

    if (healthResult.status === "fulfilled") {
      const health = healthResult.value;
      mlServiceHealth = {
        status: health.status === "ok" ? "healthy" : "degraded",
        version: health.version ?? null,
        uptime: health.uptime ?? null,
      };
    } else {
      this.logger.warn(
        `ML service health check failed: ${healthResult.reason instanceof Error ? healthResult.reason.message : String(healthResult.reason)}`,
      );
      mlServiceHealth = {
        status: "unreachable",
        version: null,
        uptime: null,
      };
    }

    // --- Pending Retrain Count ---
    const pendingRetrainCount =
      pendingCount.status === "fulfilled" ? pendingCount.value : 0;

    // --- Last Retrained At ---
    const lastRetrainedAtValue =
      lastRetrainedAt.status === "fulfilled" && lastRetrainedAt.value !== null
        ? lastRetrainedAt.value.toISOString()
        : null;

    return {
      model_accuracy: modelAccuracy,
      accuracy_available: accuracyAvailable,
      ml_service_health: mlServiceHealth,
      pending_retrain_count: pendingRetrainCount,
      last_retrained_at: lastRetrainedAtValue,
    };
  }
}
