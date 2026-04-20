import { Training_Data, SuccessLabel } from "@/generated/prisma/client";
import { RetrainRequestDto } from "@/ml-client/dto";
import { ModeLabels } from "@/evaluation/types/mode-labels.type";

export class RetrainPayloadMapper {
  static toRequest(
    records: Training_Data[],
    modeLabelsByProjectId: Map<string, ModeLabels>,
  ): RetrainRequestDto {
    return {
      records: records.map((record) => {
        const labels = modeLabelsByProjectId.get(record.project_id);

        return {
          features: {
            profit_status: record.profit_status,
            organization_type: record.organization_type,
            enterprise_type: record.enterprise_type,
            years_operated: record.years_operated,
            total_workers: record.total_workers,
            ifund: record.ifund,
            total_project_cost: record.total_project_cost,
            proponent_equity: record.proponent_equity,
            marketing_aspect: this.toRequiredText(
              record.marketing_aspect,
              record.project_id,
              "marketing_aspect",
            ),
            technological_aspect: this.toRequiredText(
              record.technological_aspect,
              record.project_id,
              "technological_aspect",
            ),
            financial_aspect: this.toRequiredText(
              record.financial_aspect,
              record.project_id,
              "financial_aspect",
            ),
            management_aspect: this.toRequiredText(
              record.management_aspect,
              record.project_id,
              "management_aspect",
            ),
            socio_economic_aspect: this.toRequiredText(
              record.socio_economic_aspect,
              record.project_id,
              "socio_economic_aspect",
            ),
            environmental_aspect: this.toRequiredText(
              record.environmental_aspect,
              record.project_id,
              "environmental_aspect",
            ),
          },
          labels: {
            marketing_aspect: this.toLabel(labels?.marketing_label),
            technological_aspect: this.toLabel(labels?.technological_label),
            financial_aspect: this.toLabel(labels?.financial_label),
            management_aspect: this.toLabel(labels?.management_label),
            socio_economic_aspect: this.toLabel(labels?.socio_economic_label),
            environmental_aspect: this.toLabel(labels?.environmental_label),
            repayment_rate: record.repayment_rate_snapshot,
          },
        };
      }),
    };
  }

  private static toLabel(label?: SuccessLabel): string | null {
    return label ? label.toLowerCase() : null;
  }

  private static toRequiredText(
    value: string | null | undefined,
    projectId: string,
    fieldName: string,
  ): string {
    const normalized = value?.trim();
    if (!normalized) {
      throw new Error(
        `Cannot build retrain payload for project ${projectId}: missing ${fieldName}`,
      );
    }

    return normalized;
  }
}
