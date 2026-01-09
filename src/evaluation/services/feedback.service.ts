import { Injectable, Logger } from "@nestjs/common";

/**
 * Service for handling evaluation feedback.
 * Prepares for future feedback persistence.
 */
@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  /**
   * Record prediction accuracy feedback
   */
  recordPredictionFeedback(
    projectId: string,
    _feedback: { is_accurate: boolean; comment?: string },
  ): { message: string } {
    this.logger.log(`Adding prediction feedback for project ${projectId}`);

    // TODO: Store feedback in a feedback table (not in current schema)
    // For now, just log it

    return { message: "Feedback recorded successfully" };
  }

  /**
   * Record recommendation helpfulness feedback
   */
  recordRecommendationFeedback(
    projectId: string,
    _feedback: { is_helpful: boolean; comment?: string },
  ): { message: string } {
    this.logger.log(`Adding recommendation feedback for project ${projectId}`);

    // TODO: Store feedback in a feedback table

    return { message: "Feedback recorded successfully" };
  }
}
