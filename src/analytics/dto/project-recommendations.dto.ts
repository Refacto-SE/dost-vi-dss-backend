export class RecommendationDataDto {
  section_name!: string;
  summary!: {
    title: string;
    body: string;
  };
  action_items!: string[];
  severity?: string;
}

export class ProjectRecommendationsDto {
  project_id!: string;
  project_title!: string;
  proponent!: string;
  evaluation_date!: Date;
  predicted_success_rate!: number;
  recommendations!: {
    CRITICAL: { count: number; items: RecommendationDataDto[] };
    MODERATE: { count: number; items: RecommendationDataDto[] };
    MINOR: { count: number; items: RecommendationDataDto[] };
  };
}
