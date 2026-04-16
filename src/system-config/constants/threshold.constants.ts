export const DEFAULT_THRESHOLD_SETTINGS = {
  likelySuccessfulMin: 75,
  moderateRiskMin: 60,
  atRiskMin: 45,
} as const;

export const THRESHOLD_BOUNDS = {
  min: 0,
  max: 100,
} as const;
