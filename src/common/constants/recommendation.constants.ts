/**
 * Recommendation Constants
 * Centralized recommendation category and impact level definitions
 */

/**
 * Recommendation Categories
 * Maps to different evaluation sections
 */
export const RECOMMENDATION_CATEGORY = {
  FINANCIAL: "Financial",
  TECHNICAL: "Technical",
  TEAM: "Team",
  MARKET: "Market",
  OPERATIONS: "Operations",
} as const;

export type RecommendationCategoryType =
  (typeof RECOMMENDATION_CATEGORY)[keyof typeof RECOMMENDATION_CATEGORY];

export const ALL_RECOMMENDATION_CATEGORIES = Object.values(
  RECOMMENDATION_CATEGORY,
);

/**
 * Impact Levels
 * Indicates the priority/severity of a recommendation
 */
export const IMPACT_LEVEL = {
  CRITICAL: "Critical Impact",
  HIGH: "High Impact",
  MEDIUM: "Medium Impact",
  LOW: "Low Impact",
} as const;

export type ImpactLevelType = (typeof IMPACT_LEVEL)[keyof typeof IMPACT_LEVEL];

export const ALL_IMPACT_LEVELS = Object.values(IMPACT_LEVEL);

/**
 * Legacy export for backward compatibility
 * @deprecated Use ALL_IMPACT_LEVELS instead
 */
export const IMPACT_LEVEL_VALUES = ALL_IMPACT_LEVELS;
