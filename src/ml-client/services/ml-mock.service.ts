import { Injectable } from "@nestjs/common";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  SectionEvaluationDto,
} from "@/ml-client/dto/ml-response.dto";
import { SectionClassification } from "@/generated/prisma/enums";

/**
 * Service for generating mock ML responses.
 * Used in development when ML Service is unavailable.
 */
@Injectable()
export class MLMockService {
  private readonly mockClassifications: SectionClassification[] = [
    SectionClassification.Low,
    SectionClassification.Medium,
    SectionClassification.High,
  ];

  /**
   * Generate mock response for development/testing
   */
  generateMockResponse(_request: MLRequestDto): MLResponseDto {
    // Use actual section UUIDs from the database seed
    const mockSections = [
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        name: "Technical Readiness",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440002",
        name: "Financial Capacity",
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440003",
        name: "Organizational Readiness",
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
          | "Technical Readiness"
          | "Financial Capacity"
          | "Organizational Readiness"
          | "Management Capability"
          | "Socio-Economic Impact"
          | "Environmental and Health Impact & Gender Sensitivity",
        classification:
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
    };
  }
}
