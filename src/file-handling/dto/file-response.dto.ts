import { DocumentType, FileType } from "src/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

export class FileResponseDto {
  @ApiProperty({
    description: "Type of document",
    enum: DocumentType,
    example: "PROJECT_PROPOSAL",
  })
  document_type!: DocumentType;

  @ApiProperty({
    description: "Original filename",
    example: "proposal.pdf",
  })
  filename!: string;

  @ApiProperty({
    description: "Internal storage path",
    example: "/uploads/1738512000000_proposal.pdf",
  })
  storage_path!: string;

  @ApiProperty({
    description: "Timestamp when file was uploaded",
    example: "2026-02-02T10:00:00.000Z",
  })
  uploaded_at!: Date;

  @ApiProperty({
    description: "File format type",
    enum: FileType,
    example: "PDF",
  })
  file_type!: FileType;
}
