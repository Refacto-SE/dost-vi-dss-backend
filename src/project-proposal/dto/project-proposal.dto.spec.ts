import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { ProjectStatus, SuccessLabel } from "@/generated/prisma/enums";

import { CreateProjectProposalDto } from "./create-project-proposal.dto";
import {
  ActionItemDto,
  AnalysisSummaryDto,
  ExportAllProjectDto,
  ExportOneProjectDto,
  ExportQueryDto,
  ExportRange,
  RecommendationDto,
  SectionFactorDto,
} from "./export.dto";
import { ProjectListDto } from "./project-list.dto";
import { ProjectMinimalDto } from "./project-minimal.dto";
import { ProjectProposalResponseDto } from "./project-proposal-response.dto";
import { ProponentDto } from "./proponent.dto";
import { GetProjectsQueryDto, ProjectDto } from "./project.dto";
import { StatusCountsDto } from "./status-counts.dto";
import { UpdateProjectProposalDto } from "./update-project-proposal.dto";
import { UpdateProjectSummaryDto } from "./update-project-summary.dto";

describe("Project proposal DTO validation", () => {
  describe("CreateProjectProposalDto", () => {
    it("accepts empty input because all fields are optional", async () => {
      const dto = plainToInstance(CreateProjectProposalDto, {});

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects non-string values", async () => {
      const dto = plainToInstance(CreateProjectProposalDto, {
        project_title: 123,
        sector: 456,
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["project_title", "sector"]),
      );
    });
  });

  describe("UpdateProjectProposalDto", () => {
    it("accepts valid fields", async () => {
      const dto = plainToInstance(UpdateProjectProposalDto, {
        project_title: "Updated title",
        budget: "1000000",
        sector: "Agriculture",
        status: ProjectStatus.INPROGRESS,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid enum status", async () => {
      const dto = plainToInstance(UpdateProjectProposalDto, {
        status: "INVALID_STATUS",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe("status");
    });
  });

  describe("UpdateProjectSummaryDto", () => {
    it("accepts valid partial updates", async () => {
      const dto = plainToInstance(UpdateProjectSummaryDto, {
        project_title: "Updated title",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects empty string values", async () => {
      const dto = plainToInstance(UpdateProjectSummaryDto, {
        project_title: "",
        proponent_name: "",
        sector: "",
        budget: "",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(4);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "project_title",
          "proponent_name",
          "sector",
          "budget",
        ]),
      );
    });
  });

  describe("ProjectDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(ProjectDto, {
        proponent_id: "770e8400-e29b-41d4-a716-446655440002",
        project_title: "Aquaculture Project",
        status: ProjectStatus.INPROGRESS,
        budget: "850000",
        sector: "Agriculture",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid proponent id and status", async () => {
      const dto = plainToInstance(ProjectDto, {
        proponent_id: "not-a-uuid",
        project_title: "Aquaculture Project",
        status: "INVALID",
        budget: "850000",
        sector: "Agriculture",
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["proponent_id", "status"]),
      );
    });
  });

  describe("GetProjectsQueryDto", () => {
    it("accepts defaults", async () => {
      const dto = plainToInstance(GetProjectsQueryDto, {});

      await expect(validate(dto)).resolves.toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(5);
    });

    it("converts and accepts numeric query values", async () => {
      const dto = plainToInstance(GetProjectsQueryDto, {
        page: "2",
        limit: "3",
        status: ProjectStatus.INPROGRESS,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(3);
    });

    it("rejects invalid pagination and status", async () => {
      const dto = plainToInstance(GetProjectsQueryDto, {
        page: 0,
        limit: 6,
        status: "INVALID",
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["page", "limit", "status"]),
      );
    });
  });

  describe("ProponentDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(ProponentDto, {
        name: "Organization",
        email: "org@example.com",
        contact_number: "+63-917-000-0000",
        address: "Dumaguete City",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects non-string fields", async () => {
      const dto = plainToInstance(ProponentDto, {
        name: 1,
        email: 2,
        contact_number: 3,
        address: 4,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(4);
    });
  });

  describe("StatusCountsDto", () => {
    it("accepts numeric values", async () => {
      const dto = plainToInstance(StatusCountsDto, {
        INPROGRESS: 1,
        GRADUATED: 2,
        TERMINATED: 3,
        WITHDRAWN: 4,
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects non-number values", async () => {
      const dto = plainToInstance(StatusCountsDto, {
        INPROGRESS: "1",
        GRADUATED: "2",
        TERMINATED: "3",
        WITHDRAWN: "4",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(4);
    });
  });

  describe("ProjectListDto", () => {
    it("accepts valid list response fields", async () => {
      const dto = plainToInstance(ProjectListDto, {
        id: "550e8400-e29b-41d4-a716-446655440000",
        project_title: "Community-Based Aquaculture Development Project",
        proponent_name: "Rural Development Cooperative",
        sector: "Agriculture",
        budget: "850000",
        overall_success_rate: 85.5,
        status_label: "Likely Successful",
        last_updated: new Date("2026-01-20T14:30:00.000Z"),
        status: ProjectStatus.INPROGRESS,
      });

      expect(dto.project_title).toBe(
        "Community-Based Aquaculture Development Project",
      );
      expect(dto.proponent_name).toBe("Rural Development Cooperative");
      expect(dto.status).toBe(ProjectStatus.INPROGRESS);

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid list response fields", async () => {
      const dto = plainToInstance(ProjectListDto, {
        id: 123,
        project_title: 123,
        proponent_name: 456,
        sector: 789,
        budget: 100,
        overall_success_rate: "85.5",
        status_label: 123,
        last_updated: "not-a-date",
        status: "INVALID_STATUS",
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "id",
          "project_title",
          "proponent_name",
          "sector",
          "budget",
          "overall_success_rate",
          "status_label",
          "last_updated",
          "status",
        ]),
      );
    });
  });

  describe("ProjectMinimalDto", () => {
    it("accepts valid minimal response fields", async () => {
      const dto = plainToInstance(ProjectMinimalDto, {
        id: "550e8400-e29b-41d4-a716-446655440000",
        project_title: "Community-Based Aquaculture Development Project",
        proponent_name: "Rural Development Cooperative",
        created_at: new Date("2026-01-15T10:30:00.000Z"),
        overall_success_rate: 85.5,
        overall_confidence: 92,
        sector: "Agriculture",
      });

      expect(dto.project_title).toBe(
        "Community-Based Aquaculture Development Project",
      );
      expect(dto.overall_success_rate).toBe(85.5);
      expect(dto.overall_confidence).toBe(92);

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid minimal response fields", async () => {
      const dto = plainToInstance(ProjectMinimalDto, {
        id: 123,
        project_title: 123,
        proponent_name: 456,
        created_at: "not-a-date",
        overall_success_rate: "85.5",
        overall_confidence: "92",
        sector: 789,
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "id",
          "project_title",
          "proponent_name",
          "created_at",
          "overall_success_rate",
          "overall_confidence",
          "sector",
        ]),
      );
    });
  });

  describe("ProjectProposalResponseDto", () => {
    it("accepts valid response fields", async () => {
      const dto = plainToInstance(ProjectProposalResponseDto, {
        id: "550e8400-e29b-41d4-a716-446655440000",
        proponent_id: "770e8400-e29b-41d4-a716-446655440002",
        project_title: "Community-Based Aquaculture Development Project",
        status: ProjectStatus.INPROGRESS,
        created_at: new Date("2026-01-15T10:30:00.000Z"),
        budget: "850000",
        sector: "Agriculture",
        proponent: {
          id: "770e8400-e29b-41d4-a716-446655440002",
          name: "Barangay Farmers Association",
          email: "contact@bfa.org.ph",
          address: "Brgy. San Isidro, Dumaguete City",
          contact_number: "+63-917-123-4567",
        },
        project_sections: [
          {
            id: "ps-1",
            section_id: "section-1",
            section: {
              id: "section-1",
              name: "Technical",
              description: "Technical viability section",
            },
          },
        ],
        project_files: [
          {
            id: "file-1",
            filename: "project_proposal_2026.pdf",
            file_type: "PDF",
            document_type: "PROJECT_PROPOSAL",
            uploaded_at: new Date("2026-01-16T14:20:00.000Z"),
          },
        ],
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid scalar and nested response fields", async () => {
      const dto = plainToInstance(ProjectProposalResponseDto, {
        id: 1,
        proponent_id: 2,
        project_title: 3,
        status: "INVALID_STATUS",
        created_at: "not-a-date",
        budget: 4,
        sector: 5,
        proponent: {
          id: 6,
          name: 7,
          email: 8,
          address: 9,
          contact_number: 10,
        },
        project_sections: [
          {
            id: 11,
            section_id: 12,
            section: {
              id: 13,
              name: 14,
              description: 15,
            },
          },
        ],
        project_files: [
          {
            id: 16,
            filename: 17,
            file_type: "INVALID_FILE_TYPE",
            document_type: "INVALID_DOC",
            uploaded_at: "not-a-date",
          },
        ],
      });

      const errors = await validate(dto);

      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "id",
          "proponent_id",
          "project_title",
          "status",
          "created_at",
          "budget",
          "sector",
          "proponent",
          "project_sections",
          "project_files",
        ]),
      );
    });
  });

  describe("Export DTOs", () => {
    it("ActionItemDto validates description", async () => {
      const valid = plainToInstance(ActionItemDto, {
        description: "Strengthen monitoring",
      });
      const invalid = plainToInstance(ActionItemDto, { description: 1 });

      await expect(validate(valid)).resolves.toHaveLength(0);
      await expect(validate(invalid)).resolves.toHaveLength(1);
    });

    it("SectionFactorDto validates enum", async () => {
      const valid = plainToInstance(SectionFactorDto, {
        factor_name: "Technical Viability",
        success_label: SuccessLabel.High,
      });
      const invalid = plainToInstance(SectionFactorDto, {
        factor_name: "Technical Viability",
        success_label: "INVALID",
      });

      await expect(validate(valid)).resolves.toHaveLength(0);
      await expect(validate(invalid)).resolves.toHaveLength(1);
    });

    it("RecommendationDto validates nested action items", async () => {
      const valid = plainToInstance(RecommendationDto, {
        category: "Technical",
        description: "Detailed recommendation",
        impact_level: "High Impact",
        title: "Strengthen implementation",
        action_items: [{ description: "Assign owner" }],
      });

      const invalid = plainToInstance(RecommendationDto, {
        category: "Technical",
        description: "Detailed recommendation",
        impact_level: "High Impact",
        title: "Strengthen implementation",
        action_items: [{ description: 123 }],
      });

      await expect(validate(valid)).resolves.toHaveLength(0);

      const errors = await validate(invalid);
      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe("action_items");
    });

    it("AnalysisSummaryDto validates string fields", async () => {
      const valid = plainToInstance(AnalysisSummaryDto, {
        strengths: "Good technical team",
        areas_for_attention: "Procurement timeline",
        market_assessment: "Growing demand",
      });
      const invalid = plainToInstance(AnalysisSummaryDto, {
        strengths: 1,
        areas_for_attention: 2,
        market_assessment: 3,
      });

      await expect(validate(valid)).resolves.toHaveLength(0);
      await expect(validate(invalid)).resolves.toHaveLength(3);
    });

    it("ExportOneProjectDto validates nested structures and enums", async () => {
      const valid = plainToInstance(ExportOneProjectDto, {
        project_title: "Solar Project",
        company_name: "Green Energy Solutions",
        sector: "Renewable Energy",
        budget: "1200000",
        project_status: ProjectStatus.INPROGRESS,
        success_score: 78.5,
        confidence_score: 85,
        status_label: "Recommended for Approval",
        evaluated_at: "2026-03-04T04:20:45.441Z",
        analysis_summary: {
          strengths: "Strong team",
          areas_for_attention: "Procurement",
          market_assessment: "Positive",
        },
        section_factors: [
          {
            factor_name: "Technical Viability",
            success_label: SuccessLabel.High,
          },
        ],
        recommendations: [
          {
            category: "Technical",
            description: "Improve timeline",
            impact_level: "High Impact",
            title: "Strengthen implementation",
            action_items: [{ description: "Assign owner" }],
          },
        ],
      });

      const invalid = plainToInstance(ExportOneProjectDto, {
        project_title: "Solar Project",
        company_name: "Green Energy Solutions",
        sector: "Renewable Energy",
        budget: "1200000",
        project_status: "INVALID_STATUS",
        success_score: "78.5",
        confidence_score: "85",
        status_label: 1,
        evaluated_at: "not-a-date",
        analysis_summary: {
          strengths: 1,
          areas_for_attention: 2,
          market_assessment: 3,
        },
        section_factors: [{ factor_name: "Tech", success_label: "BAD" }],
        recommendations: [
          {
            category: "Technical",
            description: "Improve timeline",
            impact_level: "High Impact",
            title: "Strengthen implementation",
            action_items: [{ description: 999 }],
          },
        ],
      });

      await expect(validate(valid)).resolves.toHaveLength(0);

      const errors = await validate(invalid);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "project_status",
          "success_score",
          "confidence_score",
          "status_label",
          "evaluated_at",
          "analysis_summary",
          "section_factors",
          "recommendations",
        ]),
      );
    });

    it("ExportQueryDto validates enum and date strings", async () => {
      const valid = plainToInstance(ExportQueryDto, {
        range: ExportRange.QUARTERLY,
        startDate: "2026-01-01",
        endDate: "2026-03-01",
      });
      const invalid = plainToInstance(ExportQueryDto, {
        range: "weekly",
        startDate: "bad-date",
        endDate: "also-bad",
      });

      await expect(validate(valid)).resolves.toHaveLength(0);

      const errors = await validate(invalid);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["range", "startDate", "endDate"]),
      );
    });

    it("ExportAllProjectDto validates required fields", async () => {
      const valid = plainToInstance(ExportAllProjectDto, {
        project_title: "Inventory System",
        company_name: "Tech Innovations",
        sector: "Information Technology",
        budget: "500000",
        success_score: 78.5,
        status_label: "Successful",
        evaluated_at: "2026-02-04T07:52:46.902Z",
        project_status: ProjectStatus.INPROGRESS,
      });
      const invalid = plainToInstance(ExportAllProjectDto, {
        project_title: 1,
        company_name: 2,
        sector: 3,
        budget: 4,
        success_score: "78.5",
        status_label: 5,
        evaluated_at: "bad-date",
        project_status: "INVALID",
      });

      await expect(validate(valid)).resolves.toHaveLength(0);

      const errors = await validate(invalid);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "project_title",
          "company_name",
          "sector",
          "budget",
          "success_score",
          "status_label",
          "evaluated_at",
          "project_status",
        ]),
      );
    });
  });
});
