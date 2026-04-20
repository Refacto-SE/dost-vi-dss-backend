import { DocumentType, FileType } from "@/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsDate, IsEnum, IsString } from "class-validator";

export class FileResponseDto {
  @ApiProperty({
    description: "Type of document",
    enum: DocumentType,
    example: "PROJECT_PROPOSAL",
  })
  @IsEnum(DocumentType)
  document_type!: DocumentType;

  @ApiProperty({
    description: "Original filename",
    example: "proposal.pdf",
  })
  @IsString()
  filename!: string;

  @ApiProperty({
    description: "Opaque file token for subsequent operations",
    example: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
  })
  @IsString()
  file_token!: string;

  @ApiProperty({
    description: "Timestamp when file was uploaded",
    example: "2026-02-02T10:00:00.000Z",
  })
  @Type(() => Date)
  @IsDate()
  uploaded_at!: Date;

  @ApiProperty({
    description: "File format type",
    enum: FileType,
    example: "PDF",
  })
  @IsEnum(FileType)
  file_type!: FileType;
}
