import { ApiProperty } from "@nestjs/swagger";

/**
 * Response returned to frontend after evaluation
 */

export interface EvaluatorInfo {
  id: string;
  name: string;
  email: string;
}

export interface ProponentInfo {
  id: string;
  name: string;
  email: string;
  contact_number: string;
}

export interface ExplanationInfo {
  id: string;
  summary: string;
  reasoning: string;
  factors: string[];
}

export interface RecommendationInfo {
  id: string;
  summary: string;
  action_items: string[];
  severity?: string;
}

export interface SectionResult {
  evaluation_id: string;
  section_name: string;
  success_score: number;
  explanation: ExplanationInfo;
  recommendation: RecommendationInfo;
}

export class EvaluationResponseDto {
  @ApiProperty({
    description: "UUID of the evaluated project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  project_id!: string;

  @ApiProperty({
    description: "Title of the project",
    example: "Community-Based Aquaculture Development Project",
  })
  project_title!: string;

  @ApiProperty({
    description: "Overall success probability score (0-100)",
    example: 78.5,
    minimum: 0,
    maximum: 100,
  })
  overall_success_score!: number;

  @ApiProperty({
    description: "Summary of the ML prediction and analysis",
    example:
      "Strong fundamentals with manageable risks. Project shows high potential for success based on financial capacity, technical readiness, and organizational strength.",
  })
  prediction_summary!: string;

  @ApiProperty({
    description: "Timestamp when evaluation was completed",
    example: "2026-01-22T13:45:30.000Z",
  })
  evaluated_at!: Date;

  @ApiProperty({
    description: "Total project budget in PHP",
    example: 850000,
    required: false,
  })
  budget?: number;

  @ApiProperty({
    description: "Project duration in months",
    example: 24,
    required: false,
  })
  duration_months?: number;

  @ApiProperty({
    description: "Industry sector of the project",
    example: "Agriculture",
    required: false,
  })
  sector?: string;

  @ApiProperty({
    description: "Information about the evaluator who performed the evaluation",
    example: {
      id: "660e8400-e29b-41d4-a716-446655440001",
      name: "Dr. Maria Santos",
      email: "maria.santos@dost.gov.ph",
    },
  })
  evaluator!: EvaluatorInfo;

  @ApiProperty({
    description: "Information about the project proponent/organization",
    example: {
      id: "770e8400-e29b-41d4-a716-446655440002",
      name: "Barangay Farmers Association",
      email: "contact@bfa.org.ph",
      contact_number: "+63-917-123-4567",
    },
  })
  proponent!: ProponentInfo;

  @ApiProperty({
    description: "Detailed evaluation results for each assessed section",
    type: "array",
    example: [
      {
        evaluation_id: "880e8400-e29b-41d4-a716-446655440003",
        section_name: "Financial Viability",
        success_score: 82.0,
        explanation: {
          id: "990e8400-e29b-41d4-a716-446655440004",
          summary: "Strong financial position",
          reasoning: "Good cash flow projections and debt management",
          factors: [
            "Low debt ratio",
            "Positive revenue growth",
            "Adequate reserves",
          ],
        },
        recommendation: {
          id: "aa0e8400-e29b-41d4-a716-446655440005",
          summary: "Approve with quarterly monitoring",
          action_items: [
            "Monitor cash flow monthly",
            "Review financial statements quarterly",
          ],
          severity: "LOW",
        },
      },
    ],
  })
  section_results!: SectionResult[];
}
