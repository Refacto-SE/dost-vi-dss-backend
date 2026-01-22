import { FileType } from "src/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

export class FileResponseDto {
  @ApiProperty({
    description: "Unique identifier for the uploaded file",
    example: "880e8400-e29b-41d4-a716-446655440003",
  })
  id!: string;

  @ApiProperty({
    description: "UUID of the project this file belongs to",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  project_id!: string;

  @ApiProperty({
    description: "UUID of the user who uploaded the file",
    example: "660e8400-e29b-41d4-a716-446655440001",
  })
  uploaded_by_id!: string;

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

  @ApiProperty({
    description: "Information about the user who uploaded the file",
    required: false,
    example: {
      id: "660e8400-e29b-41d4-a716-446655440001",
      name: "Dr. Maria Santos",
      email: "maria.santos@dost.gov.ph",
    },
  })
  uploaded_by?: {
    id: string;
    name: string;
    email: string;
  };
}
