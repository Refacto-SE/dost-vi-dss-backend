import { IsUUID, IsEnum, IsNotEmpty } from "class-validator";
import { FileType } from "src/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

export class UploadFileDto {
  @ApiProperty({
    description: "UUID of the project this file belongs to",
    example: "550e8400-e29b-41d4-a716-446655440000",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  project_id!: string;

  @ApiProperty({
    description: "UUID of the user uploading this file",
    example: "660e8400-e29b-41d4-a716-446655440001",
    format: "uuid",
  })
  @IsUUID()
  @IsNotEmpty()
  uploaded_by_id!: string;

  @ApiProperty({
    description: "File format type",
    enum: FileType,
    example: "PDF",
  })
  @IsEnum(FileType)
  @IsNotEmpty()
  file_type!: FileType;

  @ApiProperty({
    description: "Type of document being uploaded",
    enum: ["PROJECT_PROPOSAL", "TNA"],
    example: "PROJECT_PROPOSAL",
  })
  @IsEnum(["PROJECT_PROPOSAL", "TNA"])
  @IsNotEmpty()
  document_type!: "PROJECT_PROPOSAL" | "TNA";

  @ApiProperty({
    description: "The file to upload (PDF or DOCX, max 10MB)",
    type: "string",
    format: "binary",
  })
  file!: Express.Multer.File;
}
