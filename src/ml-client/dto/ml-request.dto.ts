import { IsBase64 } from "class-validator";

/**
 * Data sent to ML Service for evaluation
 * ML Service extracts EVERYTHING from PDFs (proponent + metadata + evaluation)
 */
export class MLRequestDto {
  @IsBase64()
  proposal_content!: string; // Base64 PDF/DOCX

  @IsBase64()
  tna_content!: string; // Base64 PDF/DOCX
}
