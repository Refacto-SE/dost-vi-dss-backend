import { Test, TestingModule } from "@nestjs/testing";
import { MLMockService } from "@/ml-client/services/ml-mock.service";
import { MLRequestDto, MLResponseDto } from "@/ml-client/dto";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("MLMockService", () => {
  let service: MLMockService;

  const createMockMLRequest = (): MLRequestDto => ({
    proposal_content: "QmFzZTY0IGVuY29kZWQgUERGIGNvbnRlbnQ=",
    tna_content: "QmFzZTY0IGVuY29kZWQgVE5BIGRvY3VtZW50",
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MLMockService],
    }).compile();

    service = module.get<MLMockService>(MLMockService);
  });

  describe("Service instantiation", () => {
    it("should be defined", () => {
      expect(service).toBeDefined();
    });

    it("should have generateMockResponse method", () => {
      expect(service.generateMockResponse).toBeDefined();
      expect(typeof service.generateMockResponse).toBe("function");
    });
  });

  describe("generateMockResponse", () => {
    it("should generate valid mock response", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response).toBeDefined();
      expect(typeof response).toBe("object");
    });

    it("should return response with proponent information", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response.proponent).toBeDefined();
      expect(response.proponent.name).toBe("Mock Company Inc.");
      expect(response.proponent.email).toBe("contact@mockcompany.com");
      expect(response.proponent.contact_number).toBe("+63-917-123-4567");
      expect(response.proponent.address).toBe(
        "123 Innovation St., Makati City, Metro Manila",
      );
    });

    it("should return response with project information", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response.project).toBeDefined();
      expect(response.project.project_title).toBe("MOCK PROJECT TITLE");
      expect(response.project.budget).toBeDefined();
      expect(typeof response.project.budget).toBe("string");
      expect(parseFloat(response.project.budget)).toBeGreaterThanOrEqual(
        500000,
      );
      expect(parseFloat(response.project.budget)).toBeLessThanOrEqual(1000000);
    });

    it("should return response with valid sector", () => {
      const mockRequest = createMockMLRequest();
      const validSectors = [
        "Manufacturing",
        "Agriculture",
        "Technology",
        "Services",
      ];

      const response = service.generateMockResponse(mockRequest);

      expect(validSectors).toContain(response.project.sector);
    });

    it("should return response with six section evaluations", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response.sections).toBeDefined();
      expect(Array.isArray(response.sections)).toBe(true);
      expect(response.sections).toHaveLength(6);
    });

    it("should have correct section IDs in mock response", () => {
      const mockRequest = createMockMLRequest();
      const expectedIds = [
        "550e8400-e29b-41d4-a716-446655440001",
        "550e8400-e29b-41d4-a716-446655440002",
        "550e8400-e29b-41d4-a716-446655440003",
        "550e8400-e29b-41d4-a716-446655440004",
        "550e8400-e29b-41d4-a716-446655440005",
        "550e8400-e29b-41d4-a716-446655440006",
      ];

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section, index) => {
        expect(section.section_id).toBe(expectedIds[index]);
      });
    });

    it("should have valid section names", () => {
      const mockRequest = createMockMLRequest();
      const validSectionNames = [
        "Technical Readiness",
        "Financial Capacity",
        "Organizational Readiness",
        "Management Capability",
        "Socio-Economic Impact",
        "Environmental and Health Impact & Gender Sensitivity",
      ];

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(validSectionNames).toContain(section.section_name);
      });
    });

    it("should assign valid success labels to sections", () => {
      const mockRequest = createMockMLRequest();
      const validLabels = [
        SuccessLabel.Low,
        SuccessLabel.Medium,
        SuccessLabel.High,
      ];

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(validLabels).toContain(section.success_label);
      });
    });

    it("should have confidence score between 0 and 100", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(section.confidence_score).toBeGreaterThanOrEqual(0);
        expect(section.confidence_score).toBeLessThanOrEqual(100);
      });
    });

    it("should have explanation in each section", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(section.explanation).toBeDefined();
        expect(section.explanation.reasoning).toBeDefined();
        expect(section.explanation.key_insights).toBeDefined();
        expect(typeof section.explanation.reasoning).toBe("string");
        expect(typeof section.explanation.key_insights).toBe("string");
      });
    });

    it("should have recommendations in each section", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(section.recommendations).toBeDefined();
        expect(Array.isArray(section.recommendations)).toBe(true);
        expect(section.recommendations.length).toBeGreaterThan(0);
      });
    });

    it("should have valid recommendation structure", () => {
      const mockRequest = createMockMLRequest();
      const validCategories = [
        "Financial",
        "Technical",
        "Team",
        "Market",
        "Operations",
      ];
      const validImpactLevels = [
        "Critical Impact",
        "High Impact",
        "Medium Impact",
        "Low Impact",
      ];

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        section.recommendations.forEach((rec) => {
          expect(validCategories).toContain(rec.category);
          expect(validImpactLevels).toContain(rec.impact_level);
          expect(rec.title).toBeDefined();
          expect(rec.description).toBeDefined();
          expect(rec.display_order).toBeGreaterThan(0);
          expect(Array.isArray(rec.action_items)).toBe(true);
        });
      });
    });

    it("should have action items in recommendations", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        section.recommendations.forEach((rec) => {
          expect(rec.action_items.length).toBeGreaterThan(0);
          rec.action_items.forEach((item) => {
            expect(item.description).toBeDefined();
            expect(item.display_order).toBeGreaterThan(0);
            expect(typeof item.description).toBe("string");
            expect(typeof item.display_order).toBe("number");
          });
        });
      });
    });

    it("should have model version in each section", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        expect(section.model_version).toBeDefined();
        expect(section.model_version.model_name).toBe("mock-model");
        expect(section.model_version.version_tag).toBe("v1.0.0-dev");
        expect(section.model_version.storage_path).toBe("/models/mock/v1.0.0");
      });
    });

    it("should have meta evaluation", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response.meta_evaluation).toBeDefined();
      expect(response.meta_evaluation.overall_success_rate).toBe(75.5);
      expect(response.meta_evaluation.overall_confidence).toBe(80.0);
      expect(response.meta_evaluation.status_label).toBe("Likely Successful");
      expect(response.meta_evaluation.recommendationSummary).toBeDefined();
    });

    it("should have analysis summary", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response.analysis_summary).toBeDefined();
      expect(response.analysis_summary.strengths).toBeDefined();
      expect(response.analysis_summary.areas_for_attention).toBeDefined();
      expect(response.analysis_summary.market_assessment).toBeDefined();
      expect(typeof response.analysis_summary.strengths).toBe("string");
      expect(typeof response.analysis_summary.areas_for_attention).toBe(
        "string",
      );
      expect(typeof response.analysis_summary.market_assessment).toBe("string");
    });

    it("should ignore input request and generate same mock structure", () => {
      const request1 = createMockMLRequest();
      const request2: MLRequestDto = {
        proposal_content: "RGlmZmVyZW50IENvbnRlbnQ=",
        tna_content: "RGlmZmVyZW50IFROQSBDb250ZW50",
      };

      const response1 = service.generateMockResponse(request1);
      const response2 = service.generateMockResponse(request2);

      expect(response1.proponent).toEqual(response2.proponent);
      expect(response1.project.project_title).toEqual(
        response2.project.project_title,
      );
      expect(response1.sections).toHaveLength(response2.sections.length);
    });
  });

  describe("Randomization in mock responses", () => {
    it("should generate different success labels across multiple calls", () => {
      const mockRequest = createMockMLRequest();
      const labels = new Set<SuccessLabel>();

      for (let i = 0; i < 20; i++) {
        const response = service.generateMockResponse(mockRequest);
        response.sections.forEach((section) => {
          labels.add(section.success_label);
        });
      }

      expect(labels.size).toBeGreaterThan(1);
    });

    it("should generate different confidence scores", () => {
      const mockRequest = createMockMLRequest();
      const scores = new Set<number>();

      for (let i = 0; i < 10; i++) {
        const response = service.generateMockResponse(mockRequest);
        response.sections.forEach((section) => {
          scores.add(section.confidence_score);
        });
      }

      // Confidence scores should vary (highly unlikely all are identical with random generation)
      expect(scores.size).toBeGreaterThan(1);
    });

    it("should generate different budget amounts", () => {
      const mockRequest = createMockMLRequest();
      const budgets = new Set<string>();

      for (let i = 0; i < 10; i++) {
        const response = service.generateMockResponse(mockRequest);
        budgets.add(response.project.budget);
      }

      expect(budgets.size).toBeGreaterThan(1);
    });

    it("should generate different sectors randomly", () => {
      const mockRequest = createMockMLRequest();
      const sectors = new Set<string>();

      for (let i = 0; i < 20; i++) {
        const response = service.generateMockResponse(mockRequest);
        sectors.add(response.project.sector);
      }

      expect(sectors.size).toBeGreaterThan(1);
    });
  });

  describe("Response structure validation", () => {
    it("should return MLResponseDto compliant structure", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(response).toHaveProperty("proponent");
      expect(response).toHaveProperty("project");
      expect(response).toHaveProperty("sections");
      expect(response).toHaveProperty("meta_evaluation");
      expect(response).toHaveProperty("analysis_summary");
    });

    it("should have proper typing for all fields", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      expect(typeof response.proponent.name).toBe("string");
      expect(typeof response.proponent.email).toBe("string");
      expect(typeof response.project.project_title).toBe("string");
      expect(typeof response.project.budget).toBe("string");
      expect(typeof response.meta_evaluation.overall_success_rate).toBe(
        "number",
      );
      expect(typeof response.meta_evaluation.overall_confidence).toBe("number");
    });

    it("should have consistent structure across multiple calls", () => {
      const mockRequest = createMockMLRequest();

      const response1 = service.generateMockResponse(mockRequest);
      const response2 = service.generateMockResponse(mockRequest);

      expect(Object.keys(response1)).toEqual(Object.keys(response2));
      expect(response1.sections.length).toBe(response2.sections.length);
      expect(
        response1.sections[0].recommendations.length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Section evaluation details", () => {
    it("should have display order in action items", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        section.recommendations.forEach((rec) => {
          rec.action_items.forEach((item, index) => {
            expect(item.display_order).toBe(index + 1);
          });
        });
      });
    });

    it("should always have Technical recommendations", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        const technicalRec = section.recommendations.find(
          (r) => r.category === "Technical",
        );
        expect(technicalRec).toBeDefined();
      });
    });

    it("should include section name in recommendation titles", () => {
      const mockRequest = createMockMLRequest();

      const response = service.generateMockResponse(mockRequest);

      response.sections.forEach((section) => {
        section.recommendations.forEach((rec) => {
          expect(rec.title).toContain(section.section_name);
        });
      });
    });
  });
});
