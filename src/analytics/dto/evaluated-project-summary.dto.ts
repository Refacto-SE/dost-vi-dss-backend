import { ProjectStatus } from "../../generated/prisma/enums";

export class EvaluatedProjectSummaryDto {
  project_id!: string;
  project_title!: string;
  proponent!: string;
  evaluation_date!: Date;
  budget!: number | null;
  duration_months!: number | null;
  predicted_success_rate!: number;
  sector!: string | null;
  status!: ProjectStatus;
  prediction_summary!: string | null;
  last_updated!: Date;

  constructor(partial: Partial<EvaluatedProjectSummaryDto>) {
    Object.assign(this, partial);
  }
}
