import { ProjectStatus, FileType } from "@/generated/prisma/enums";
import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsDate,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

class ProponentResponseDto {
  @IsString()
  id!: string;

  @IsString()
  name!: string;

  @IsString()
  email!: string;

  @IsString()
  address!: string;

  @IsString()
  contact_number!: string;
}

class SectionInfoDto {
  @IsString()
  id!: string;

  @IsString()
  name!: string;

  @IsString()
  description!: string;
}

class ProjectSectionResponseDto {
  @IsString()
  id!: string;

  @IsString()
  section_id!: string;

  @ValidateNested()
  @Type(() => SectionInfoDto)
  section!: SectionInfoDto;
}

class ProjectFileResponseDto {
  @IsString()
  id!: string;

  @IsString()
  filename!: string;

  @IsEnum(FileType)
  file_type!: FileType;

  @IsIn(["PROJECT_PROPOSAL", "TNA"])
  document_type!: "PROJECT_PROPOSAL" | "TNA";

  @Type(() => Date)
  @IsDate()
  uploaded_at!: Date;
}

export class ProjectProposalResponseDto {
  @ApiProperty({
    description: "Unique identifier for the project",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsString()
  id!: string;

  @ApiProperty({
    description: "UUID of the proponent organization",
    example: "770e8400-e29b-41d4-a716-446655440002",
  })
  @IsString()
  proponent_id!: string;

  @ApiProperty({
    description: "Title of the project proposal",
    example: "Community-Based Aquaculture Development Project",
  })
  @IsString()
  project_title!: string;

  @ApiProperty({
    description: "Current status of the project",
    enum: ProjectStatus,
    example: "INPROGRESS",
  })
  @IsEnum(ProjectStatus)
  status!: ProjectStatus;

  @ApiProperty({
    description: "Timestamp when project was created",
    example: "2026-01-15T10:30:00.000Z",
  })
  @Type(() => Date)
  @IsDate()
  created_at!: Date;

  @ApiProperty({
    description: "Total project budget in PHP",
    example: "850000",
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  budget?: string | null;

  @ApiProperty({
    description: "Industry sector classification",
    example: "Agriculture",
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  sector?: string | null;

  @ApiProperty({
    description: "Repayment rate outcome score (0-100) for terminal statuses",
    example: 82.5,
    nullable: true,
    required: false,
  })
  repayment_rate?: number | null;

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
  @IsOptional()
  @ValidateNested()
  @Type(() => ProponentResponseDto)
  proponent?: ProponentResponseDto;

  @ApiProperty({
    description: "Project evaluation sections",
    required: false,
    type: "array",
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProjectSectionResponseDto)
  project_sections?: ProjectSectionResponseDto[];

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
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProjectFileResponseDto)
  project_files?: ProjectFileResponseDto[];
}
