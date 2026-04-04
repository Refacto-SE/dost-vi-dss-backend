/**
 * Section Constants
 * Centralized section name definitions for evaluation factors
 */

export const SECTION_NAME = {
  TECHNICAL_VIABILITY: "Technical Viability",
  FINANCIAL_VIABILITY: "Financial Viability",
  MARKET_POTENTIAL: "Market Potential",
  MANAGEMENT_CAPABILITY: "Management Capability",
  SOCIO_ECONOMIC_IMPACT: "Socio-Economic Impact",
  ENVIRONMENTAL_HEALTH_GENDER:
    "Environmental and Health Impact & Gender Sensitivity",
} as const;

export type SectionNameType = (typeof SECTION_NAME)[keyof typeof SECTION_NAME];

export const ALL_SECTION_NAMES = Object.values(SECTION_NAME);

/**
 * Section factor names (alternative naming)
 */
export const FACTOR_NAME = SECTION_NAME;

export type FactorNameType = SectionNameType;
