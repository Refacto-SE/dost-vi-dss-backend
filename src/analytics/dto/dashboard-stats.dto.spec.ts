import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { SuccessLabel } from "@/generated/prisma/enums";

import { DashboardDto, SectionFactorDto } from "./dashboard-stats.dto";

describe("Dashboard stats DTO validation", () => {
  describe("SectionFactorDto", () => {
    it("accepts valid values", async () => {
      const dto = plainToInstance(SectionFactorDto, {
        factor_name: "Financial Viability",
        success_label: SuccessLabel.High,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid factor and success label", async () => {
      const dto = plainToInstance(SectionFactorDto, {
        factor_name: 123,
        success_label: "INVALID_LABEL",
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["factor_name", "success_label"]),
      );
    });
  });

  describe("DashboardDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(DashboardDto, {
        project_id: "a3f1c8e2-8b1c-4b5f-9d4a-123456789abc",
        project_title: "Sustainable Agriculture Initiative",
        proponent_name: "Juan Bakery",
        sector: "Agriculture",
        success_score: 82.5,
        confidence_score: 90,
        status_label: "APPROVED",
        evaluated_at: "2026-03-04T14:30:00.000Z",
        section_factors: [
          {
            factor_name: "Financial Viability",
            success_label: SuccessLabel.High,
          },
        ],
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid scalar fields", async () => {
      const dto = plainToInstance(DashboardDto, {
        project_id: 1,
        project_title: 2,
        proponent_name: 3,
        sector: 4,
        success_score: -1,
        confidence_score: -5,
        status_label: 6,
        evaluated_at: 7,
        section_factors: [],
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "project_id",
          "project_title",
          "proponent_name",
          "sector",
          "success_score",
          "confidence_score",
          "status_label",
          "evaluated_at",
        ]),
      );
    });

    it("rejects invalid nested section factors", async () => {
      const dto = plainToInstance(DashboardDto, {
        project_id: "a3f1c8e2-8b1c-4b5f-9d4a-123456789abc",
        project_title: "Sustainable Agriculture Initiative",
        proponent_name: "Juan Bakery",
        sector: "Agriculture",
        success_score: 82.5,
        confidence_score: 90,
        status_label: "APPROVED",
        evaluated_at: "2026-03-04T14:30:00.000Z",
        section_factors: [
          {
            factor_name: 123,
            success_label: "INVALID_LABEL",
          },
        ],
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe("section_factors");
      expect(errors[0].children?.[0]?.children).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: "factor_name" }),
          expect.objectContaining({ property: "success_label" }),
        ]),
      );
    });
  });
});
