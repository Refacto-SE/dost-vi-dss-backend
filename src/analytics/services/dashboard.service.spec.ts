import { Test, TestingModule } from "@nestjs/testing";
import { DashboardService } from "@/analytics/services/dashboard.service";
import { AnalyticsRepository } from "@/analytics/repositories";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("DashboardService", () => {
  let service: DashboardService;
  let repo: { getDashboard: jest.Mock };

  beforeEach(async () => {
    repo = {
      getDashboard: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: AnalyticsRepository,
          useValue: repo,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("getDashboard", () => {
    it("should return empty array when repository returns no projects", async () => {
      repo.getDashboard.mockResolvedValue([]);

      const result = await service.getDashboard();

      expect(repo.getDashboard).toHaveBeenCalledTimes(1);
      expect(result).toEqual([]);
    });

    it("should map repository results into dashboard DTO shape", async () => {
      const evaluatedAt = new Date("2026-04-14T10:00:00.000Z");
      repo.getDashboard.mockResolvedValue([
        {
          project_title: "Sustainable Farming Program",
          sector: "Agriculture",
          proponent: {
            name: "Green Valley Cooperative",
          },
          meta_evaluation: {
            project_id: "a3f1c8e2-8b1c-4b5f-9d4a-123456789abc",
            overall_success_rate: 82.5,
            overall_confidence: 90,
            status_label: "APPROVED",
            evaluated_at: evaluatedAt,
          },
          project_sections: [
            {
              section: { name: "Financial Viability" },
              evaluations: [{ success_label: SuccessLabel.High }],
            },
            {
              section: { name: "Technical Viability" },
              evaluations: [{ success_label: SuccessLabel.Medium }],
            },
          ],
        },
      ]);

      const result = await service.getDashboard();

      expect(result).toEqual([
        {
          project_id: "a3f1c8e2-8b1c-4b5f-9d4a-123456789abc",
          project_title: "Sustainable Farming Program",
          proponent_name: "Green Valley Cooperative",
          sector: "Agriculture",
          success_score: 82.5,
          confidence_score: 90,
          status_label: "APPROVED",
          evaluated_at: "2026-04-14T10:00:00.000Z",
          section_factors: [
            {
              factor_name: "Financial Viability",
              success_label: SuccessLabel.High,
            },
            {
              factor_name: "Technical Viability",
              success_label: SuccessLabel.Medium,
            },
          ],
        },
      ]);
    });

    it("should flatten multiple evaluations per section", async () => {
      repo.getDashboard.mockResolvedValue([
        {
          project_title: "Project X",
          sector: "Technology",
          proponent: { name: "Tech Hub" },
          meta_evaluation: {
            project_id: "project-x-id",
            overall_success_rate: 75,
            overall_confidence: 80,
            status_label: "REVIEW",
            evaluated_at: new Date("2026-04-13T08:00:00.000Z"),
          },
          project_sections: [
            {
              section: { name: "Management Capability" },
              evaluations: [
                { success_label: SuccessLabel.Low },
                { success_label: SuccessLabel.High },
              ],
            },
          ],
        },
      ]);

      const result = await service.getDashboard();

      expect(result[0].section_factors).toEqual([
        {
          factor_name: "Management Capability",
          success_label: SuccessLabel.Low,
        },
        {
          factor_name: "Management Capability",
          success_label: SuccessLabel.High,
        },
      ]);
    });

    it("should propagate repository errors", async () => {
      repo.getDashboard.mockRejectedValue(new Error("Database unavailable"));

      await expect(service.getDashboard()).rejects.toThrow(
        "Database unavailable",
      );
      expect(repo.getDashboard).toHaveBeenCalledTimes(1);
    });
  });
});
