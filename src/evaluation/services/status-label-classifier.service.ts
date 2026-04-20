import { Injectable } from "@nestjs/common";
import {
  STATUS_LABELS,
  StatusLabel,
} from "@/evaluation/constants/status-label.constants";

export interface ClassificationThresholds {
  likelySuccessfulMin: number;
  moderateRiskMin: number;
  atRiskMin: number;
}

@Injectable()
export class StatusLabelClassifierService {
  classify(
    overallSuccessRate: number,
    thresholds: ClassificationThresholds,
  ): StatusLabel {
    if (overallSuccessRate >= thresholds.likelySuccessfulMin) {
      return STATUS_LABELS.LIKELY_SUCCESSFUL;
    }

    if (overallSuccessRate >= thresholds.moderateRiskMin) {
      return STATUS_LABELS.MODERATE_RISK;
    }

    if (overallSuccessRate >= thresholds.atRiskMin) {
      return STATUS_LABELS.AT_RISK;
    }

    return STATUS_LABELS.NEEDS_REVISION;
  }
}
