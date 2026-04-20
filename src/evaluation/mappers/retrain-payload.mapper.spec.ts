import { RetrainPayloadMapper } from "@/evaluation/mappers/retrain-payload.mapper";
import {
  ProjectStatus,
  SuccessLabel,
  Training_Data,
} from "@/generated/prisma/client";

describe("RetrainPayloadMapper", () => {
  it("maps stored training rows to the ml-service retrain payload", () => {
    const record = {
      id: "td-1",
      project_id: "project-1",
      profit_status: "profit",
      organization_type: "corporation",
      enterprise_type: "medium",
      years_operated: 5,
      total_workers: 12,
      ifund: 500000,
      total_project_cost: 1200000,
      proponent_equity: 200000,
      marketing_aspect: "Marketing text",
      technological_aspect: "Technology text",
      financial_aspect: "Financial text",
      management_aspect: "Management text",
      socio_economic_aspect: "Socio text",
      environmental_aspect: "Environmental text",
      project_status_snapshot: ProjectStatus.GRADUATED,
      repayment_rate_snapshot: 91.5,
      included_in_training: false,
      included_in_training_at: null,
      last_retrain_attempt_at: null,
      last_retrain_error: null,
      created_at: new Date("2026-04-18T00:00:00.000Z"),
      updated_at: new Date("2026-04-18T00:00:00.000Z"),
    } satisfies Training_Data;

    const modeLabelsByProjectId = new Map([
      [
        "project-1",
        {
          marketing_label: SuccessLabel.High,
          technological_label: SuccessLabel.Medium,
          financial_label: SuccessLabel.High,
          management_label: SuccessLabel.High,
          socio_economic_label: SuccessLabel.High,
          environmental_label: SuccessLabel.Medium,
        },
      ],
    ]);

    expect(
      RetrainPayloadMapper.toRequest([record], modeLabelsByProjectId),
    ).toEqual({
      records: [
        {
          features: {
            profit_status: "profit",
            organization_type: "corporation",
            enterprise_type: "medium",
            years_operated: 5,
            total_workers: 12,
            ifund: 500000,
            total_project_cost: 1200000,
            proponent_equity: 200000,
            marketing_aspect: "Marketing text",
            technological_aspect: "Technology text",
            financial_aspect: "Financial text",
            management_aspect: "Management text",
            socio_economic_aspect: "Socio text",
            environmental_aspect: "Environmental text",
          },
          labels: {
            marketing_aspect: "high",
            technological_aspect: "medium",
            financial_aspect: "high",
            management_aspect: "high",
            socio_economic_aspect: "high",
            environmental_aspect: "medium",
            repayment_rate: 91.5,
          },
        },
      ],
    });
  });

  it("maps nullable aspect labels when no mode labels are available", () => {
    const record = {
      id: "td-2",
      project_id: "project-2",
      profit_status: "profit",
      organization_type: "corporation",
      enterprise_type: "medium",
      years_operated: 5,
      total_workers: 12,
      ifund: 500000,
      total_project_cost: 1200000,
      proponent_equity: 200000,
      marketing_aspect: "Marketing text",
      technological_aspect: "Technology text",
      financial_aspect: "Financial text",
      management_aspect: "Management text",
      socio_economic_aspect: "Socio text",
      environmental_aspect: "Environmental text",
      project_status_snapshot: ProjectStatus.GRADUATED,
      repayment_rate_snapshot: 80,
      included_in_training: false,
      included_in_training_at: null,
      last_retrain_attempt_at: null,
      last_retrain_error: null,
      created_at: new Date("2026-04-18T00:00:00.000Z"),
      updated_at: new Date("2026-04-18T00:00:00.000Z"),
    } satisfies Training_Data;

    const payload = RetrainPayloadMapper.toRequest([record], new Map());

    expect(payload.records[0].labels).toEqual({
      marketing_aspect: null,
      technological_aspect: null,
      financial_aspect: null,
      management_aspect: null,
      socio_economic_aspect: null,
      environmental_aspect: null,
      repayment_rate: 80,
    });
  });

  it("throws when retrain feature aspect text is blank", () => {
    const record = {
      id: "td-3",
      project_id: "project-3",
      profit_status: "profit",
      organization_type: "corporation",
      enterprise_type: "medium",
      years_operated: 5,
      total_workers: 12,
      ifund: 500000,
      total_project_cost: 1200000,
      proponent_equity: 200000,
      marketing_aspect: "Marketing text",
      technological_aspect: "",
      financial_aspect: "   ",
      management_aspect: "Management text",
      socio_economic_aspect: "",
      environmental_aspect: "Environmental text",
      project_status_snapshot: ProjectStatus.GRADUATED,
      repayment_rate_snapshot: 80,
      included_in_training: false,
      included_in_training_at: null,
      last_retrain_attempt_at: null,
      last_retrain_error: null,
      created_at: new Date("2026-04-18T00:00:00.000Z"),
      updated_at: new Date("2026-04-18T00:00:00.000Z"),
    } satisfies Training_Data;

    expect(() =>
      RetrainPayloadMapper.toRequest(
        [record],
        new Map([
          [
            "project-3",
            {
              marketing_label: SuccessLabel.High,
              technological_label: SuccessLabel.Medium,
              financial_label: SuccessLabel.High,
              management_label: SuccessLabel.High,
              socio_economic_label: SuccessLabel.High,
              environmental_label: SuccessLabel.Medium,
            },
          ],
        ]),
      ),
    ).toThrow(
      "Cannot build retrain payload for project project-3: missing technological_aspect",
    );
  });
});
