import { StatusLabelClassifierService } from "@/evaluation/services/status-label-classifier.service";
import { STATUS_LABELS } from "@/evaluation/constants/status-label.constants";

describe("StatusLabelClassifierService", () => {
  const service = new StatusLabelClassifierService();
  const thresholds = {
    likelySuccessfulMin: 75,
    moderateRiskMin: 60,
    atRiskMin: 45,
  };

  it("returns Likely Successful at or above likelySuccessfulMin", () => {
    expect(service.classify(75, thresholds)).toBe(
      STATUS_LABELS.LIKELY_SUCCESSFUL,
    );
    expect(service.classify(100, thresholds)).toBe(
      STATUS_LABELS.LIKELY_SUCCESSFUL,
    );
  });

  it("returns Moderate Risk at or above moderateRiskMin and below likelySuccessfulMin", () => {
    expect(service.classify(60, thresholds)).toBe(STATUS_LABELS.MODERATE_RISK);
    expect(service.classify(74.99, thresholds)).toBe(
      STATUS_LABELS.MODERATE_RISK,
    );
  });

  it("returns At Risk at or above atRiskMin and below moderateRiskMin", () => {
    expect(service.classify(45, thresholds)).toBe(STATUS_LABELS.AT_RISK);
    expect(service.classify(59.99, thresholds)).toBe(STATUS_LABELS.AT_RISK);
  });

  it("returns Needs Revision below atRiskMin", () => {
    expect(service.classify(44.99, thresholds)).toBe(
      STATUS_LABELS.NEEDS_REVISION,
    );
    expect(service.classify(0, thresholds)).toBe(STATUS_LABELS.NEEDS_REVISION);
  });
});
