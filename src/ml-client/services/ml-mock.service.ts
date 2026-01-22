import { Injectable } from "@nestjs/common";
import { MLRequestDto } from "@/ml-client/dto/ml-request.dto";
import {
  MLResponseDto,
  SectionEvaluation,
} from "@/ml-client/dto/ml-response.dto";

/**
 * Service for generating mock ML responses.
 * Used in development when ML Service is unavailable.
 */
@Injectable()
export class MLMockService {
  /**
   * Generate mock response for development/testing
   */
  generateMockResponse(_request: MLRequestDto): MLResponseDto {
    const extractedProponent = {
      name: "Mock Company Inc.",
      email: "contact@mockcompany.com",
      contact_number: "+63-917-123-4567",
      address: "123 Innovation St., Makati City, Metro Manila",
    };

    const extractedMetadata = {
      project_title: "AI-Powered Inventory Management System",
      budget: 500000 + Math.random() * 500000, // Random between 500k-1M
      duration_months: Math.floor(Math.random() * 24) + 6, // Random 6-30 months
      sector: ["Manufacturing", "Agriculture", "Technology", "Services"][
        Math.floor(Math.random() * 4)
      ],
    };

    const mockSections = [
      { id: "1", name: "Technical Readiness" },
      { id: "2", name: "Financial Capacity" },
      { id: "3", name: "Organizational Readiness" },
    ];

    const sectionEvaluations: SectionEvaluation[] = mockSections.map(
      (section) => ({
        section_id: section.id,
        section_name: section.name,
        success_score: Math.random() * 100,
        explanation: {
          summary: `Mock explanation for ${section.name}`,
          reasoning:
            "This is a mock reasoning based on historical data patterns. The analysis considers multiple factors including financial capacity, technical readiness, and organizational strength.",
          factors: [
            "Strong technical capability demonstrated in proposal",
            "Good financial standing with adequate budget allocation",
            "Experienced team with relevant expertise",
            "Clear project timeline and milestones",
            "Strong market analysis and demand validation",
          ],
        },
        recommendation: {
          summary: `Recommendation for improving ${section.name} section`,
          action_items: [
            "Review and strengthen the budget allocation for equipment",
            "Enhance the project timeline with more detailed milestones",
            "Add more specific risk mitigation strategies",
            "Include contingency plans for potential delays",
            "Strengthen the monitoring and evaluation framework",
          ],
          severity: "MODERATE",
        },
      }),
    );

    return {
      extracted_proponent: extractedProponent,
      extracted_metadata: extractedMetadata,
      overall_success_score: 75.5,
      prediction_summary: "Likely Successful",
      section_evaluations: sectionEvaluations,
      processed_data: {
        project_proposal_text:
          "Mock processed project proposal text extracted from uploaded document",
        tna_text: "Mock processed TNA text extracted from uploaded document",
      },
    };
  }
}
