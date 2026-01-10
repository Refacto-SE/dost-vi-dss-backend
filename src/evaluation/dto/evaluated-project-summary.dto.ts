import { ProjectStatus } from "../../generated/prisma/enums";

/**
 * DTO for evaluated project summary (used in listing)
 */
export class EvaluatedProjectSummaryDto {
  project_id: string;
  project_title: string;
  proponent: string;
  evaluation_date: Date;
  budget: number | null;
  predicted_success_rate: number;
  sector: string | null;
  last_updated: Date;
  status: ProjectStatus;
  prediction_summary: string;

  constructor(data: {
    project_id: string;
    project_title: string;
    proponent: string;
    evaluation_date: Date;
    budget: number | null;
    predicted_success_rate: number;
    sector: string | null;
    last_updated: Date;
    status: ProjectStatus;
    prediction_summary: string;
  }) {
    this.project_id = data.project_id;
    this.project_title = data.project_title;
    this.proponent = data.proponent;
    this.evaluation_date = data.evaluation_date;
    this.budget = data.budget;
    this.predicted_success_rate = data.predicted_success_rate;
    this.sector = data.sector;
    this.last_updated = data.last_updated;
    this.status = data.status;
    this.prediction_summary = data.prediction_summary;
  }
}
