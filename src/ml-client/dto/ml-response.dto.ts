import {
  IsString,
  IsNumber,
  IsArray,
  ValidateNested,
  IsEmail,
  Min,
  Max,
  IsIn,
  IsEnum,
} from "class-validator";
import { Type } from "class-transformer";
import { SectionClassification } from "@/generated/prisma/enums";

export class ProponentDto {
  @IsString()
  name!: string;

  @IsString()
  address!: string;

  @IsEmail()
  email!: string;

  @IsString()
  contact_number!: string;
}

export class ProjectDto {
  @IsString()
  project_title!: string;

  @IsString()
  budget!: string;

  @IsString()
  sector!: string;
}

export class ActionItemDto {
  @IsString()
  description!: string;

  @IsNumber()
  @Min(1)
  display_order!: number;
}

export class RecommendationDto {
  @IsString()
  @IsIn(["Financial", "Technical", "Team", "Market", "Operations"])
  category!: string;

  @IsString()
  @IsIn(["Critical Impact", "High Impact", "Medium Impact", "Low Impact"])
  impact_level!: string;

  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsNumber()
  @Min(1)
  display_order!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ActionItemDto)
  action_items!: ActionItemDto[];
}

export class ModelMetadataDto {
  @IsString()
  model_name!: string;

  @IsString()
  version_tag!: string;

  @IsString()
  storage_path!: string;
}

export class EvaluationExplanationDto {
  @IsString()
  reasoning!: string;

  @IsString()
  key_insights!: string;
}

export class SectionEvaluationDto {
  @IsString()
  @IsIn([
    "Technical Viability",
    "Financial Viability",
    "Market Potential",
    "Management Capability",
    "Socio-Economic Impact",
    "Environmental and Health Impact & Gender Sensitivity",
  ])
  section_name!: string;

  @IsString()
  section_id!: string;

  @IsEnum(SectionClassification)
  classification!: SectionClassification;

  @IsNumber()
  @Min(0)
  @Max(100)
  confidence_score!: number;

  @ValidateNested()
  @Type(() => EvaluationExplanationDto)
  explanation!: EvaluationExplanationDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RecommendationDto)
  recommendations!: RecommendationDto[];

  @ValidateNested()
  @Type(() => ModelMetadataDto)
  model_version!: ModelMetadataDto;
}

export class MetaEvaluationDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  overall_success_rate!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  overall_confidence!: number;

  @IsString()
  status_label!: string;

  @IsString()
  recommendationSummary!: string;
}

export class AnalysisSummaryDto {
  @IsString()
  strengths!: string;

  @IsString()
  areas_for_attention!: string;

  @IsString()
  market_assessment!: string;
}

export class MLResponseDto {
  @ValidateNested()
  @Type(() => ProponentDto)
  proponent!: ProponentDto;

  @ValidateNested()
  @Type(() => ProjectDto)
  project!: ProjectDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionEvaluationDto)
  sections!: SectionEvaluationDto[];

  @ValidateNested()
  @Type(() => MetaEvaluationDto)
  meta_evaluation!: MetaEvaluationDto;

  @ValidateNested()
  @Type(() => AnalysisSummaryDto)
  analysis_summary!: AnalysisSummaryDto;
}

export class MLHealthResponse {
  @IsString()
  status!: string;

  @IsString()
  timestamp!: string;

  @IsNumber()
  uptime!: number;

  @IsString()
  version!: string;
}

export class MLErrorResponse {
  @IsString()
  detail!: string;
}
