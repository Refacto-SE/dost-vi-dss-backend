/**
 * Data sent to ML Service for evaluation
 * ML Service extracts EVERYTHING from PDFs (proponent + metadata + evaluation)
 */
export interface MLRequestDto {
  project_id: string;

  // Only send file content - ML extracts proponent + metadata + evaluation
  project_proposal_content: string; // Base64 PDF/DOCX
  tna_content: string; // Base64 PDF/DOCX

  // File metadata (for ML to know file types)
  project_proposal_filename: string;
  tna_filename: string;
  project_proposal_filetype: string; // PDF or DOCX
  tna_filetype: string; // PDF or DOCX
}
