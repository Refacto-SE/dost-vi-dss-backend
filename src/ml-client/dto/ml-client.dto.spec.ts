import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { SuccessLabel } from "@/generated/prisma/enums";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  MLHealthResponse,
  MLErrorResponse,
  ProponentDto,
  RecommendationDto,
  SectionEvaluationDto,
  MetaEvaluationDto,
} from "@/ml-client/dto/ml-response.dto";

const hasError = (
  errors: Awaited<ReturnType<typeof validate>>,
  property: string,
  constraint?: string,
) =>
  errors.some(
    (e) =>
      e.property === property &&
      (!constraint || Boolean(e.constraints?.[constraint])),
  );

describe("ML Client DTO validation", () => {
  describe("MLRequestDto", () => {
    it("accepts valid base64 payload", async () => {
      const dto = plainToInstance(MLRequestDto, {
        proposal_content: "QmFzZTY0IGNvbnRlbnQ=",
        tna_content: "VGVzdCBUTkEgY29udGVudA==",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects non-base64 payload", async () => {
      const dto = plainToInstance(MLRequestDto, {
        proposal_content: "not-base64",
        tna_content: "still-not-base64",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "proposal_content", "isBase64")).toBe(true);
      expect(hasError(errors, "tna_content", "isBase64")).toBe(true);
    });
  });

  describe("ProponentDto", () => {
    it("accepts valid proponent data", async () => {
      const dto = plainToInstance(ProponentDto, {
        name: "Juan Dela Cruz",
        address: "Manila",
        email: "juan@example.com",
        contact_number: "09171234567",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid email", async () => {
      const dto = plainToInstance(ProponentDto, {
        name: "Juan Dela Cruz",
        address: "Manila",
        email: "invalid-email",
        contact_number: "09171234567",
      });

      const errors = await validate(dto);
      expect(hasError(errors, "email", "isEmail")).toBe(true);
    });
  });

  describe("RecommendationDto", () => {
    it("accepts valid recommendation", async () => {
      const dto = plainToInstance(RecommendationDto, {
        category: "Technical",
        impact_level: "High Impact",
        title: "Improve architecture",
        description: "Refactor module boundaries",
        display_order: 1,
        action_items: [{ description: "Add tests", display_order: 1 }],
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid category, impact level, and action item order", async () => {
      const dto = plainToInstance(RecommendationDto, {
        category: "Unknown",
        impact_level: "Extreme",
        title: "Invalid",
        description: "Invalid",
        display_order: 0,
        action_items: [{ description: "Bad order", display_order: 0 }],
      });

      const errors = await validate(dto);

      expect(hasError(errors, "category", "isIn")).toBe(true);
      expect(hasError(errors, "impact_level", "isIn")).toBe(true);
      expect(hasError(errors, "display_order", "min")).toBe(true);
      expect(errors.some((e) => e.property === "action_items")).toBe(true);
    });
  });

  describe("SectionEvaluationDto", () => {
    it("accepts valid section evaluation", async () => {
      const dto = plainToInstance(SectionEvaluationDto, {
        section_name: "Technical Viability",
        section_id: "section-1",
        success_label: SuccessLabel.High,
        confidence_score: 88,
        explanation: {
          reasoning: "Strong technical basis",
          key_insights: "Good implementation maturity",
        },
        recommendations: [
          {
            category: "Technical",
            impact_level: "High Impact",
            title: "Improve resilience",
            description: "Add backup strategy",
            display_order: 1,
            action_items: [
              { description: "Define failover", display_order: 1 },
            ],
          },
        ],
        model_version: {
          model_name: "ml-model",
          version_tag: "v1.0.0",
          storage_path: "/models/ml-model",
        },
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid section name and out-of-range confidence", async () => {
      const dto = plainToInstance(SectionEvaluationDto, {
        section_name: "Invalid Section",
        section_id: "section-1",
        success_label: "INVALID_LABEL",
        confidence_score: 101,
        explanation: {
          reasoning: "x",
          key_insights: "y",
        },
        recommendations: [],
        model_version: {
          model_name: "ml-model",
          version_tag: "v1.0.0",
          storage_path: "/models/ml-model",
        },
      });

      const errors = await validate(dto);

      expect(hasError(errors, "section_name", "isIn")).toBe(true);
      expect(hasError(errors, "success_label", "isEnum")).toBe(true);
      expect(hasError(errors, "confidence_score", "max")).toBe(true);
    });
  });

  describe("MetaEvaluationDto", () => {
    it("accepts valid score ranges", async () => {
      const dto = plainToInstance(MetaEvaluationDto, {
        overall_success_rate: 75,
        overall_confidence: 82,
        status_label: "Likely Success",
        recommendationSummary: "Proceed with revisions",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects out-of-range score values", async () => {
      const dto = plainToInstance(MetaEvaluationDto, {
        overall_success_rate: -1,
        overall_confidence: 150,
        status_label: "Invalid",
        recommendationSummary: "Invalid",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "overall_success_rate", "min")).toBe(true);
      expect(hasError(errors, "overall_confidence", "max")).toBe(true);
    });
  });

  describe("MLResponseDto", () => {
    it("accepts fully valid nested response payload", async () => {
      const dto = plainToInstance(MLResponseDto, {
        proponent: {
          name: "Juan Dela Cruz",
          address: "Manila",
          email: "juan@example.com",
          contact_number: "09171234567",
        },
        project: {
          project_title: "AgriBoost",
          budget: "1000000",
          sector: "Agriculture",
        },
        sections: [
          {
            section_name: "Technical Viability",
            section_id: "sec-1",
            success_label: SuccessLabel.Medium,
            confidence_score: 70,
            explanation: {
              reasoning: "Solid approach",
              key_insights: "Potential in implementation",
            },
            recommendations: [
              {
                category: "Technical",
                impact_level: "Medium Impact",
                title: "Improve tests",
                description: "Increase automated checks",
                display_order: 1,
                action_items: [
                  {
                    description: "Add integration test",
                    display_order: 1,
                  },
                ],
              },
            ],
            model_version: {
              model_name: "model-x",
              version_tag: "v2.1.0",
              storage_path: "/models/model-x",
            },
          },
        ],
        meta_evaluation: {
          overall_success_rate: 70,
          overall_confidence: 75,
          status_label: "Moderate",
          recommendationSummary: "Proceed with caution",
        },
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Budget planning",
          market_assessment: "Growing demand",
        },
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid nested values", async () => {
      const dto = plainToInstance(MLResponseDto, {
        proponent: {
          name: "Juan Dela Cruz",
          address: "Manila",
          email: "invalid-email",
          contact_number: "09171234567",
        },
        project: {
          project_title: "AgriBoost",
          budget: "1000000",
          sector: "Agriculture",
        },
        sections: [],
        meta_evaluation: {
          overall_success_rate: 70,
          overall_confidence: 75,
          status_label: "Moderate",
          recommendationSummary: "Proceed with caution",
        },
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Budget planning",
          market_assessment: "Growing demand",
        },
      });

      const errors = await validate(dto);
      expect(errors.some((e) => e.property === "proponent")).toBe(true);
    });
  });

  describe("MLHealthResponse", () => {
    it("accepts valid health payload", async () => {
      const dto = plainToInstance(MLHealthResponse, {
        status: "healthy",
        timestamp: "2026-04-14T12:00:00.000Z",
        uptime: 123.45,
        version: "1.0.0",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid types", async () => {
      const dto = plainToInstance(MLHealthResponse, {
        status: 1,
        timestamp: 123,
        uptime: "not-number",
        version: false,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "status", "isString")).toBe(true);
      expect(hasError(errors, "timestamp", "isString")).toBe(true);
      expect(hasError(errors, "uptime", "isNumber")).toBe(true);
      expect(hasError(errors, "version", "isString")).toBe(true);
    });
  });

  describe("MLErrorResponse", () => {
    it("accepts valid error payload", async () => {
      const dto = plainToInstance(MLErrorResponse, {
        detail: "An error occurred",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects non-string detail", async () => {
      const dto = plainToInstance(MLErrorResponse, {
        detail: 500,
      });

      const errors = await validate(dto);
      expect(hasError(errors, "detail", "isString")).toBe(true);
    });
  });
});
