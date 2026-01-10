/**
 * Response from ML Service after evaluation
 * ML Service extracts ALL data from PDFs (proponent + metadata + evaluation)
 */

export interface ExtractedProponent {
  name: string;
  email: string;
  contact_number: string;
  address: string;
}

export interface ExtractedMetadata {
  project_title: string;
  budget: number | null;
  duration_months: number | null;
  sector: string | null;
}

export interface SectionEvaluation {
  section_id: string;
  section_name: string;
  success_score: number;

  explanation: {
    summary: string;
    reasoning: string;
    factors: string[];
  };

  recommendation: {
    summary: string;
    action_items: string[];
    severity?: "CRITICAL" | "MODERATE" | "MINOR";
  };
}

export interface ProcessedData {
  project_proposal_text: string;
  tna_text: string;
}

export interface MLResponseDto {
  // Extracted proponent info from PDFs
  extracted_proponent: ExtractedProponent;

  // Extracted project metadata from PDFs
  extracted_metadata: ExtractedMetadata;

  // Evaluation results
  overall_success_score: number;
  prediction_summary: string;
  section_evaluations: SectionEvaluation[];
  processed_data: ProcessedData;
}
