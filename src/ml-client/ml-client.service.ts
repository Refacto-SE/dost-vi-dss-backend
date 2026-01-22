import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";
import { MLHttpService, MLMockService } from "@/ml-client/services";

/**
 * Orchestrator for ML Service communication.
 * Delegates to HTTP service and mock service for development fallback.
 */
@Injectable()
export class MLClientService {
  private readonly logger = new Logger(MLClientService.name);

  constructor(
    private configService: ConfigService,
    private httpService: MLHttpService,
    private mockService: MLMockService,
  ) {}

  /**
   * Send evaluation request to ML Service
   */
  async evaluateProject(request: MLRequestDto): Promise<MLResponseDto> {
    try {
      return await this.httpService.postEvaluationRequest(request);
    } catch (_error) {
      const errorMessage =
        _error instanceof Error ? _error.message : "Unknown error";
      this.logger.error(
        `Failed to communicate with ML Service: ${errorMessage}`,
      );

      // For development: return mock response if ML service is not available
      if (this.configService.get<string>("NODE_ENV") === "development") {
        this.logger.warn("ML Service unavailable, returning mock response");
        return this.mockService.generateMockResponse(request);
      }

      throw new BadRequestException(
        "Failed to evaluate project. ML Service is unavailable.",
      );
    }
  }

  /**
   * Health check for ML Service
   */
  async healthCheck(): Promise<{ status: string; url: string }> {
    return this.httpService.checkHealth();
  }
}
