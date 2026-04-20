import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  MLHealthResponse,
  MLErrorResponse,
  RetrainRequestDto,
  RetrainResponseDto,
  MLAccuracyResponseDto,
} from "@/ml-client/dto/ml-response.dto";

/**
 * Service for HTTP communication with ML Service.
 * Handles requests, responses, and error handling.
 */
@Injectable()
export class MLHttpService {
  private readonly logger = new Logger(MLHttpService.name);
  private readonly mlServiceUrl: string;
  private readonly mlServiceAuthKey: string;
  private readonly retrainDryRun: boolean;
  private readonly retrainMockOnFailure: boolean;
  private readonly retrainLogPayload: boolean;

  constructor(private configService: ConfigService) {
    this.mlServiceUrl =
      this.configService.get<string>("ML_SERVICE_URL") ||
      "http://localhost:8000";
    this.mlServiceAuthKey =
      this.configService.get<string>("ML_SERVICE_AUTH_KEY") || "";
    this.retrainDryRun = this.parseBoolean(
      this.configService.get<string>("ML_RETRAIN_DRY_RUN"),
    );
    this.retrainMockOnFailure = this.parseBoolean(
      this.configService.get<string>("ML_RETRAIN_MOCK_ON_FAILURE"),
    );
    this.retrainLogPayload = this.parseBoolean(
      this.configService.get<string>("ML_RETRAIN_LOG_PAYLOAD"),
    );
  }

  /**
   * Send POST request to ML Service
   */
  async postEvaluationRequest(request: MLRequestDto): Promise<MLResponseDto> {
    this.logger.log(`Sending evaluation request to ML Service`);

    try {
      const response = await fetch(`${this.mlServiceUrl}/api/v1/evaluate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.mlServiceAuthKey}`,
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = (await response.json()) as MLErrorResponse;
        this.logger.error(
          `ML Service error: ${response.status} - ${JSON.stringify(error.detail)}`,
        );
        throw new BadRequestException(`${error.detail}`);
      }

      return (await response.json()) as MLResponseDto;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : "Unknown error";
      this.logger.error(`Failed to connect to ML Service: ${message}`);
      throw new Error(`Failed to connect to ML Service: ${message}`);
    }
  }

  async postRetrainRequest(
    request: RetrainRequestDto,
  ): Promise<RetrainResponseDto> {
    if (this.retrainLogPayload) {
      this.logger.log(
        `Retrain payload prepared (${request.records.length} records): ${JSON.stringify(request)}`,
      );
    }

    if (this.retrainDryRun) {
      this.logger.log(
        `Retrain dry-run payload summary: records=${request.records.length}`,
      );
      this.logger.warn(
        "ML retrain dry-run mode enabled. Skipping remote retrain call.",
      );

      return {
        message: "Retrain dry-run mode: request logged but not sent.",
        retrain_executed: false,
        dry_run: true,
        records_count: request.records.length,
      };
    }

    this.logger.log(`Sending retrain request to ML Service`);

    try {
      const response = await fetch(`${this.mlServiceUrl}/api/v1/retrain`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.mlServiceAuthKey}`,
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        let detail = "Unknown retrain error";
        try {
          const error = (await response.json()) as MLErrorResponse;
          detail = error?.detail || detail;
        } catch {
          try {
            detail = await response.text();
          } catch {
            detail = `HTTP ${response.status}`;
          }
        }

        this.logger.error(
          `ML Service retrain error: ${response.status} - ${JSON.stringify(detail)}`,
        );

        if (this.retrainMockOnFailure) {
          this.logger.warn(
            "ML retrain mock-on-failure enabled. Returning mocked retrain response after non-OK response.",
          );
          return {
            message:
              "Retrain mock-on-failure mode: retrain endpoint returned non-OK.",
            retrain_executed: false,
            mocked: true,
            records_count: request.records.length,
          };
        }

        throw new BadRequestException(`${detail}`);
      }

      const responseBody = (await response.json()) as RetrainResponseDto;
      return {
        ...responseBody,
        retrain_executed: responseBody.retrain_executed ?? true,
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      const message = error instanceof Error ? error.message : "Unknown error";
      this.logger.error(`Failed to connect to ML Service: ${message}`);

      if (this.retrainMockOnFailure) {
        this.logger.warn(
          "ML retrain mock-on-failure enabled. Returning mocked retrain response after connection failure.",
        );
        return {
          message: "Retrain mock-on-failure mode: ML service unavailable.",
          retrain_executed: false,
          mocked: true,
          records_count: request.records.length,
        };
      }

      throw new Error(`Failed to connect to ML Service: ${message}`);
    }
  }

  /**
   * Check ML Service health
   */
  async checkHealth(): Promise<MLHealthResponse> {
    const response = await fetch(`${this.mlServiceUrl}/health`, {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error(`ML Service health check failed: ${response.status}`);
    }

    return (await response.json()) as MLHealthResponse;
  }

  getServiceUrl(): string {
    return this.mlServiceUrl;
  }

  private parseBoolean(value: string | undefined): boolean {
    if (!value) {
      return false;
    }

    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1";
  }

  /**
   * Get Model Accuracy from ML Service
   */
  async getModelAccuracy(): Promise<MLAccuracyResponseDto> {
    try {
      const response = await fetch(`${this.mlServiceUrl}/api/v1/accuracy`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.mlServiceAuthKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`ML accuracy endpoint failed: ${response.status}`);
      }

      return (await response.json()) as MLAccuracyResponseDto;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      this.logger.error(
        `Failed to get model accuracy from ML Service: ${message}`,
      );
      throw new Error(`Failed to get model accuracy: ${message}`);
    }
  }
}
