import { FileType } from "src/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

export class FileResponseDto {
  @ApiProperty({
    description: "File format",
    enum: FileType,
    example: "PDF",
  })
  file_type!: FileType;

  @ApiProperty({
    description: "Type of document",
    enum: ["PROJECT_PROPOSAL", "TNA"],
    example: "PROJECT_PROPOSAL",
  })
  document_type!: "PROJECT_PROPOSAL" | "TNA";

  @ApiProperty({
    description: "Original filename",
    example: "project_proposal_2026.pdf",
  })
  filename!: string;

  @ApiProperty({
    description: "Internal storage path (server-side only)",
    example: "/uploads/1706000000_project_proposal_2026.pdf",
  })
  storage_path!: string;

  @ApiProperty({
    description: "Timestamp when file was uploaded",
    example: "2026-01-16T14:20:00.000Z",
  })
  uploaded_at!: Date;
}
