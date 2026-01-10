export class RecommendationDataDto {
  section_name!: string;
  summary!: {
    title: string;
    body: string;
  };
  action_items!: string[];
  severity?: string;

  constructor(partial: Partial<RecommendationDataDto>) {
    Object.assign(this, partial);
  }
}

export class ProjectRecommendationsDto {
  project_id!: string;
  project_title!: string;
  proponent!: string;
  evaluation_date!: Date;
  predicted_success_rate!: number;
  recommendations!: RecommendationDataDto[];

  constructor(partial: Partial<ProjectRecommendationsDto>) {
    Object.assign(this, partial);
  }
}
