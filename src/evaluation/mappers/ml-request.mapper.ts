import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";

/**
 * Pure transformation from file buffers to ML request.
 * No side effects, no dependencies.
 */
export class MLRequestMapper {
  static fromFiles(proposalContent: Buffer, tnaContent: Buffer): MLRequestDto {
    return {
      proposal_content: proposalContent.toString("base64"),
      tna_content: tnaContent.toString("base64"),
    };
  }
}
