import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";

/**
 * Service for HTTP communication with ML Service.
 * Handles requests, responses, and error handling.
 */
@Injectable()
export class MLHttpService {
  private readonly logger = new Logger(MLHttpService.name);
  private readonly mlServiceUrl: string;

  constructor(private configService: ConfigService) {
    this.mlServiceUrl =
      this.configService.get<string>("ML_SERVICE_URL") ||
      "http://localhost:8000";
  }

  /**
   * Send POST request to ML Service
   */
  async postEvaluationRequest(request: MLRequestDto): Promise<MLResponseDto> {
    this.logger.log(
      `Sending evaluation request to ML Service for project ${request.project_id}`,
    );

    const response = await fetch(`${this.mlServiceUrl}/api/evaluate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`ML Service error: ${response.status} - ${errorText}`);
      throw new BadRequestException(`ML Service error: ${errorText}`);
    }

    const result = (await response.json()) as MLResponseDto;

    this.logger.log(
      `Received evaluation response for project ${request.project_id}`,
    );
    return result;
  }

  /**
   * Check ML Service health
   */
  async checkHealth(): Promise<{ status: string; url: string }> {
    try {
      const response = await fetch(`${this.mlServiceUrl}/health`, {
        method: "GET",
      });

      if (response.ok) {
        return { status: "healthy", url: this.mlServiceUrl };
      }

      return { status: "unhealthy", url: this.mlServiceUrl };
    } catch {
      return { status: "unavailable", url: this.mlServiceUrl };
    }
  }

  getServiceUrl(): string {
    return this.mlServiceUrl;
  }
}
