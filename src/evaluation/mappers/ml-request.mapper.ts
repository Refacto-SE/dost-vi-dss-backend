import { MLRequestDto } from "../../ml-client/dto/ml-request.dto";
import { FileResponseDto } from "../../file-handling/dto/file-response.dto";

/**
 * Pure transformation from file buffers to ML request.
 * No side effects, no dependencies.
 */
export class MLRequestMapper {
  static fromFiles(
    projectId: string,
    proposalFile: FileResponseDto,
    proposalContent: Buffer,
    tnaFile: FileResponseDto,
    tnaContent: Buffer,
  ): MLRequestDto {
    return {
      project_id: projectId,
      project_proposal_content: proposalContent.toString("base64"),
      tna_content: tnaContent.toString("base64"),
      project_proposal_filename: proposalFile.filename,
      tna_filename: tnaFile.filename,
      project_proposal_filetype: proposalFile.file_type,
      tna_filetype: tnaFile.file_type,
    };
  }
}
