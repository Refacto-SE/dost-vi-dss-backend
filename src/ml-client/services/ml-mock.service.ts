import { Injectable } from "@nestjs/common";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  SectionEvaluationDto,
} from "@/ml-client/dto/ml-response.dto";
import { SuccessLabel } from "@/generated/prisma/enums";

/**
 * Service for generating mock ML responses.
 * Used in development when ML Service is unavailable.
 */
@Injectable()
export class MLMockService {
  private readonly mockClassifications: SuccessLabel[] = [
    SuccessLabel.Low,
    SuccessLabel.Medium,
    SuccessLabel.High,
  ];

  /**
   * Generate mock response for development/testing
   */
  generateMockResponse(_request: MLRequestDto): MLResponseDto {
    // Use actual section UUIDs from the database seed
    const mockSections = [
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        name: "Technical Viability",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440002",
        name: "Financial Viability",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440003",
        name: "Market Potential",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440004",
        name: "Management Capability",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440005",
        name: "Socio-Economic Impact",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440006",
        name: "Environmental and Health Impact & Gender Sensitivity",
      },
    ];

    const sectionEvaluations: SectionEvaluationDto[] = mockSections.map(
      (section) => ({
        section_id: section.id,
        section_name: section.name as
          | "Technical Viability"
          | "Financial Viability"
          | "Market Potential"
          | "Management Capability"
          | "Socio-Economic Impact"
          | "Environmental and Health Impact & Gender Sensitivity",
        success_label:
          this.mockClassifications[
            Math.floor(Math.random() * this.mockClassifications.length)
          ],
        confidence_score: Math.random() * 100,
        explanation: {
          reasoning:
            "This is a mock reasoning based on historical data patterns. The analysis considers multiple factors including financial capacity, technical readiness, and organizational strength.",
          key_insights:
            "Strong technical capability demonstrated. Good financial standing with adequate budget allocation. Experienced team with relevant expertise.",
        },
        recommendations: [
          {
            category: "Technical",
            impact_level: "Critical Impact",
            title: `Improve ${section.name}`,
            description: `Recommendations for improving ${section.name} section`,
            display_order: 1,
            action_items: [
              {
                description:
                  "Review and strengthen the budget allocation for equipment",
                display_order: 1,
              },
              {
                description:
                  "Enhance the project timeline with more detailed milestones",
                display_order: 2,
              },
              {
                description: "Add more specific risk mitigation strategies",
                display_order: 3,
              },
            ],
          },
        ],
        model_version: {
          model_name: "mock-model",
          version_tag: "v1.0.0-dev",
          storage_path: "/models/mock/v1.0.0",
        },
      }),
    );

    return {
      proponent: {
        name: "Mock Company Inc.",
        email: "contact@mockcompany.com",
        contact_number: "+63-917-123-4567",
        address: "123 Innovation St., Makati City, Metro Manila",
      },
      project: {
        project_title: "MOCK PROJECT TITLE",
        budget: String(500000 + Math.random() * 500000),
        sector: ["Manufacturing", "Agriculture", "Technology", "Services"][
          Math.floor(Math.random() * 4)
        ],
      },
      sections: sectionEvaluations,
      meta_evaluation: {
        overall_success_rate: 75.5,
        overall_confidence: 80.0,
        status_label: "Likely Successful",
        recommendationSummary:
          "The project shows strong potential with good technical and financial foundations. Some improvements recommended for risk management.",
      },
      analysis_summary: {
        strengths:
          "Strong technical team, solid financial backing, clear market opportunity",
        areas_for_attention:
          "Risk mitigation strategies need strengthening, timeline could be more detailed",
        market_assessment:
          "Good market potential with clear demand validation and competitive positioning",
      },
      record: {
        profit_status: "profit",
        organization_type: "corporation",
        enterprise_type: "medium",
        years_operated: 5,
        total_workers: 12,
        ifund: 500000,
        total_project_cost: 1200000,
        proponent_equity: 200000,
        marketing_aspect:
          "The project targets rural farming communities with an established distribution strategy.",
        technological_aspect:
          "The production process uses semi-automated equipment with local technical support.",
        financial_aspect:
          "Projected ROI is positive and the proponent has access to initial funding.",
        management_aspect:
          "The management team has relevant domain experience and defined responsibilities.",
        socio_economic_aspect:
          "The project is expected to create local employment and support nearby suppliers.",
        environmental_aspect:
          "The operation follows basic waste-management practices and low-impact production methods.",
      },
    };
  }
}
