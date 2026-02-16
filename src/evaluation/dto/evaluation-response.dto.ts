/**
 * Response returned to frontend after evaluation
 * Matches the structure from ML service response stored in database
 */

import { IsString, IsUUID } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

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

export interface ActionItemInfo {
  description: string;
  display_order: number;
}

export interface RecommendationInfo {
  id: string;
  category: string;
  impact_level: string;
  title: string;
  description: string;
  display_order: number;
  action_items: ActionItemInfo[];
}

export interface ExplanationInfo {
  id: string;
  reasoning: string;
  key_insights: string;
}

export interface ModelVersionInfo {
  model_name: string;
  version_tag: string;
  storage_path: string;
}

export interface SectionResult {
  evaluation_id: string;
  section_name: string;
  success_score: number;
  confidence_score: number;
  explanation: ExplanationInfo;
  recommendation: RecommendationInfo;
  model_version: ModelVersionInfo;
}

export interface AnalysisSummaryInfo {
  strengths: string;
  areas_for_attention: string;
  market_assessment: string;
}

export interface MetaEvaluationInfo {
  overall_success_rate: number;
  overall_confidence: number;
  status_label: string;
}

export interface AISummaryInfo {
  content: string;
  generated_at: Date;
}

export class EvaluationResponseDto {
  @ApiProperty({
    description: "Unique identifier for the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  project_id!: string;

  @ApiProperty({
    description: "Title of the project",
    example: "Community-Based Aquaculture Development",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    description: "Project budget in PHP",
    example: 850000,
  })
  budget?: number;

  @ApiProperty({
    description: "Project duration in months",
    example: 24,
  })
  duration_months?: number;

  @ApiProperty({
    description: "Industry sector",
    example: "Agriculture",
  })
  sector?: string;

  @ApiProperty({
    description: "Timestamp when evaluation was completed",
    example: "2026-02-03T10:00:00.000Z",
  })
  evaluated_at!: Date;

  @ApiProperty({
    description: "User who performed the evaluation",
    nullable: true,
  })
  evaluator!: EvaluatorInfo | null;

  @ApiProperty({
    description: "Proponent organization details",
  })
  proponent!: ProponentInfo;

  @ApiProperty({
    description: "Meta-level evaluation with overall scores and status",
  })
  meta_evaluation!: MetaEvaluationInfo;

  @ApiProperty({
    description: "Analysis summary with strengths and areas for attention",
  })
  analysis_summary!: AnalysisSummaryInfo;

  @ApiProperty({
    description: "AI-generated recommendation summary",
  })
  ai_summary!: AISummaryInfo;

  @ApiProperty({
    description: "Evaluation results per section",
    type: "array",
  })
  section_results!: SectionResult[];
}
