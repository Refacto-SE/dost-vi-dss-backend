import {
  Controller,
  Post,
  Body,
  UseInterceptors,
  BadRequestException,
  UploadedFiles,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { FileHandlingService } from "@/file-handling/file-handling.service";
import { Roles } from "@/auth/decorator/roles.decorator";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { FileHandlingDocs } from "@/file-handling/docs/file-handling.docs";
import { ResponseMessage } from "@/common/decorators/response-message.decorator";
import { EVALUATOR_AND_ADMIN } from "@/common/constants";

@ApiTags("files")
@ApiBearerAuth("JWT-auth")
@Controller({ path: "files", version: "1" })
@Roles(...EVALUATOR_AND_ADMIN)
export class FileHandlingController {
  constructor(private readonly fileHandlingService: FileHandlingService) {}

  /**
   * POST /files/upload
   * Upload a file (TNA and Project Proposal)
   */
  @Post("upload")
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: "project_proposal", maxCount: 1 },
      { name: "tna", maxCount: 1 },
    ]),
  )
  @FileHandlingDocs.upload()
  @ResponseMessage("Files uploaded successfully")
  async uploadFile(
    @UploadedFiles()
    files: {
      project_proposal: Express.Multer.File[];
      tna: Express.Multer.File[];
    },
  ) {
    const proposal = files.project_proposal?.[0];
    const tna = files.tna?.[0];

    if (!proposal || !tna) {
      throw new BadRequestException("Both TNA and Proposal files are required");
    }

    return this.fileHandlingService.uploadFile({
      project_proposal: proposal,
      tna: tna,
    });
  }
}
