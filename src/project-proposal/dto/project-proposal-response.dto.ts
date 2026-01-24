import { ProjectStatus, FileType } from "src/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";

export class ProjectProposalResponseDto {
  @ApiProperty({
    description: "Unique identifier for the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  id!: string;

  @ApiProperty({
    description: "UUID of the proponent organization",
    example: "770e8400-e29b-41d4-a716-446655440002",
  })
  proponent_id!: string;

  @ApiProperty({
    description: "Title of the project proposal",
    example: "Community-Based Aquaculture Development Project",
  })
  project_title!: string;

  @ApiProperty({
    description: "Current status of the project",
    enum: ProjectStatus,
    example: "INPROGRESS",
  })
  status!: ProjectStatus;

  @ApiProperty({
    description: "Timestamp when project was created",
    example: "2026-01-15T10:30:00.000Z",
  })
  created_at!: Date;

  @ApiProperty({
    description: "ML-generated summary of success prediction",
    example: "High success probability with strong fundamentals",
    nullable: true,
    required: false,
  })
  prediction_summary?: string | null;

  @ApiProperty({
    description: "Overall success score from ML evaluation (0-100)",
    example: 78.5,
    minimum: 0,
    maximum: 100,
    nullable: true,
    required: false,
  })
  overall_success_score?: number | null;

  @ApiProperty({
    description: "Total project budget in PHP",
    example: 850000,
    nullable: true,
    required: false,
  })
  budget?: number | null;

  @ApiProperty({
    description: "Project duration in months",
    example: 24,
    nullable: true,
    required: false,
  })
  duration_months?: number | null;

  @ApiProperty({
    description: "Industry sector classification",
    example: "Agriculture",
    nullable: true,
    required: false,
  })
  sector?: string | null;

  @ApiProperty({
    description: "Proponent organization details",
    required: false,
    example: {
      id: "770e8400-e29b-41d4-a716-446655440002",
      name: "Barangay Farmers Association",
      email: "contact@bfa.org.ph",
      address: "Brgy. San Isidro, Dumaguete City",
      contact_number: "+63-917-123-4567",
    },
  })
  proponent?: {
    id: string;
    name: string;
    email: string;
    address: string;
    contact_number: string;
  };

  @ApiProperty({
    description: "Project evaluation sections",
    required: false,
    type: "array",
  })
  project_sections?: Array<{
    id: string;
    section_id: string;
    section: {
      id: string;
      name: string;
      description: string;
    };
  }>;

  @ApiProperty({
    description: "Uploaded project files",
    required: false,
    type: "array",
    example: [
      {
        id: "880e8400-e29b-41d4-a716-446655440003",
        filename: "project_proposal_2026.pdf",
        file_type: "PDF",
        document_type: "PROJECT_PROPOSAL",
        uploaded_at: "2026-01-16T14:20:00.000Z",
      },
    ],
  })
  project_files?: Array<{
    id: string;
    filename: string;
    file_type: FileType;
    document_type: "PROJECT_PROPOSAL" | "TNA";
    uploaded_at: Date;
  }>;
}
