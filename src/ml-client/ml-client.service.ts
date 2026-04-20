import { Injectable } from "@nestjs/common";
import {
  MLRequestDto,
  MLResponseDto,
  MLHealthResponse,
  RetrainRequestDto,
  RetrainResponseDto,
  MLAccuracyResponseDto,
} from "@/ml-client/dto";
import { MLHttpService } from "@/ml-client/services";

/**
 * Service for ML Service communication.
 */
@Injectable()
export class MLClientService {
  constructor(private httpService: MLHttpService) {}

  /**
   * Send evaluation request to ML Service
   */
  async evaluateProject(request: MLRequestDto): Promise<MLResponseDto> {
    return this.httpService.postEvaluationRequest(request);
  }

  async retrainModel(request: RetrainRequestDto): Promise<RetrainResponseDto> {
    return this.httpService.postRetrainRequest(request);
  }

  /**
   * Health check for ML Service
   */
  async healthCheck(): Promise<MLHealthResponse> {
    return this.httpService.checkHealth();
  }

  /**
   * Get model accuracy from ML Service
   */
  async getModelAccuracy(): Promise<MLAccuracyResponseDto> {
    return this.httpService.getModelAccuracy();
  }
}
