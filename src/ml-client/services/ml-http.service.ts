import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  MLHealthResponse,
  MLErrorResponse,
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

  constructor(private configService: ConfigService) {
    this.mlServiceUrl =
      this.configService.get<string>("ML_SERVICE_URL") ||
      "http://localhost:8000";
    this.mlServiceAuthKey =
      this.configService.get<string>("ML_SERVICE_AUTH_KEY") || "";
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
}
