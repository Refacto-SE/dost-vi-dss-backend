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
  project_id!: string;
  project_title!: string;
  overall_success_score!: number;
  prediction_summary!: string;
  evaluated_at!: Date;

  // Additional fields for frontend
  budget?: number;
  duration_months?: number;
  sector?: string;

  evaluator!: EvaluatorInfo;
  proponent!: ProponentInfo;
  section_results!: SectionResult[];

  constructor(partial: Partial<EvaluationResponseDto>) {
    Object.assign(this, partial);
  }
}
