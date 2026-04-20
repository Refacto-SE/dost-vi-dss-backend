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
import { SuccessLabel } from "@/generated/prisma/enums";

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

  @IsEnum(SuccessLabel)
  success_label!: SuccessLabel;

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

export class EvaluationRecordDto {
  @IsString()
  profit_status!: string;

  @IsString()
  organization_type!: string;

  @IsString()
  enterprise_type!: string;

  @IsNumber()
  years_operated!: number;

  @IsNumber()
  total_workers!: number;

  @IsNumber()
  ifund!: number;

  @IsNumber()
  total_project_cost!: number;

  @IsNumber()
  proponent_equity!: number;

  @IsString()
  marketing_aspect!: string;

  @IsString()
  technological_aspect!: string;

  @IsString()
  financial_aspect!: string;

  @IsString()
  management_aspect!: string;

  @IsString()
  socio_economic_aspect!: string;

  @IsString()
  environmental_aspect!: string;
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

  @ValidateNested()
  @Type(() => EvaluationRecordDto)
  record!: EvaluationRecordDto;
}

export interface RetrainPayloadLabels {
  marketing_aspect: string | null;
  technological_aspect: string | null;
  financial_aspect: string | null;
  management_aspect: string | null;
  socio_economic_aspect: string | null;
  environmental_aspect: string | null;
  repayment_rate: number | null;
}

export interface RetrainPayloadRecord {
  features: EvaluationRecordDto;
  labels: RetrainPayloadLabels;
}

export interface RetrainRequestDto {
  records: RetrainPayloadRecord[];
}

export interface RetrainResponseDto {
  message?: string;
  retrain_executed?: boolean;
  [key: string]: unknown;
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

export class MLAccuracyResponseDto {
  @IsNumber()
  accuracy!: number;
}
