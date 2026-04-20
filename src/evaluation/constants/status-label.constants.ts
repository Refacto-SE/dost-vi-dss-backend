export const STATUS_LABELS = {
  LIKELY_SUCCESSFUL: "Likely Successful",
  MODERATE_RISK: "Moderate Risk",
  AT_RISK: "At Risk",
  NEEDS_REVISION: "Needs Revision",
} as const;

export type StatusLabel = (typeof STATUS_LABELS)[keyof typeof STATUS_LABELS];
