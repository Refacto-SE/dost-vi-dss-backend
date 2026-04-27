import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { CreateEvaluationDto } from "./create-evaluation.dto";
import { EvaluationResponseDto } from "./evaluation-response.dto";
import { RecommendationRecordDto } from "./recommendation-record.dto";
import {
  ActionItemInputDto,
  UpdateRecommendationActionItemsDto,
} from "./update-recommendation-action-items.dto";
import {
  IMPACT_LEVEL_VALUES,
  UpdateRecommendationDto,
} from "./update-recommendation.dto";

describe("Evaluation DTO validation", () => {
  describe("CreateEvaluationDto", () => {
    it("accepts valid input", async () => {
      const dto = plainToInstance(CreateEvaluationDto, {
        evaluator_id: "550e8400-e29b-41d4-a716-446655440000",
        proposal_file_token: "proposal-token",
        tna_file_token: "tna-token",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid identifiers and empty tokens", async () => {
      const dto = plainToInstance(CreateEvaluationDto, {
        evaluator_id: "not-a-uuid",
        proposal_file_token: "",
        tna_file_token: "",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(3);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "evaluator_id",
          "proposal_file_token",
          "tna_file_token",
        ]),
      );
    });
  });

  describe("RecommendationRecordDto", () => {
    it("accepts valid input", async () => {
      const dto = plainToInstance(RecommendationRecordDto, {
        id: "550e8400-e29b-41d4-a716-446655440001",
        evaluation_id: "550e8400-e29b-41d4-a716-446655440002",
        category: "Financial",
        impact_level: "High Impact",
        title: "Strengthen financial controls",
        description: "Track expenses monthly.",
        display_order: 1,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid UUIDs and non-integer display order", async () => {
      const dto = plainToInstance(RecommendationRecordDto, {
        id: "bad-id",
        evaluation_id: "bad-evaluation-id",
        category: "Financial",
        impact_level: "High Impact",
        title: "Strengthen financial controls",
        description: "Track expenses monthly.",
        display_order: 1.5,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(3);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["id", "evaluation_id", "display_order"]),
      );
    });
  });

  describe("ActionItemInputDto", () => {
    it("accepts valid input", async () => {
      const dto = plainToInstance(ActionItemInputDto, {
        description: "Review monthly KPIs",
        display_order: 1,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects empty description and non-positive order", async () => {
      const dto = plainToInstance(ActionItemInputDto, {
        description: "",
        display_order: 0,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(2);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["description", "display_order"]),
      );
    });
  });

  describe("UpdateRecommendationActionItemsDto", () => {
    it("accepts a valid replacement list", async () => {
      const dto = plainToInstance(UpdateRecommendationActionItemsDto, {
        action_items: [
          {
            description: "Review monthly KPIs",
            display_order: 1,
          },
          {
            description: "Update operations SOP",
            display_order: 2,
          },
        ],
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects non-array values and invalid nested items", async () => {
      const dto = plainToInstance(UpdateRecommendationActionItemsDto, {
        action_items: [
          {
            description: "",
            display_order: 0,
          },
        ],
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe("action_items");
      expect(errors[0].children?.[0]?.children).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: "description" }),
          expect.objectContaining({ property: "display_order" }),
        ]),
      );
    });

    it("rejects non-array input", async () => {
      const dto = plainToInstance(UpdateRecommendationActionItemsDto, {
        action_items: "not-an-array",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe("action_items");
    });
  });

  describe("UpdateRecommendationDto", () => {
    it("accepts omitted fields", async () => {
      const dto = plainToInstance(UpdateRecommendationDto, {});

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("accepts valid fields", async () => {
      const dto = plainToInstance(UpdateRecommendationDto, {
        title: "Strengthen financial controls",
        description: "Track expenses monthly.",
        impact_level: "High Impact",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects empty strings and invalid impact levels", async () => {
      const dto = plainToInstance(UpdateRecommendationDto, {
        title: "",
        description: "",
        impact_level: "Not an impact level",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(3);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["title", "description", "impact_level"]),
      );
    });

    it("exposes the allowed impact levels", () => {
      expect(IMPACT_LEVEL_VALUES).toEqual([
        "Critical Impact",
        "High Impact",
        "Medium Impact",
        "Low Impact",
      ]);
    });
  });

  describe("EvaluationResponseDto", () => {
    it("accepts valid project fields", async () => {
      const dto = plainToInstance(EvaluationResponseDto, {
        project_id: "550e8400-e29b-41d4-a716-446655440010",
        project_title: "Community-Based Aquaculture Development",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid project metadata", async () => {
      const dto = plainToInstance(EvaluationResponseDto, {
        project_id: "not-a-uuid",
        project_title: 123,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(2);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["project_id", "project_title"]),
      );
    });
  });
});
