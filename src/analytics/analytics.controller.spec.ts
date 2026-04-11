import { Test, TestingModule } from "@nestjs/testing";
import { AnalyticsController } from "@/analytics/analytics.controller";
import { AnalyticsService } from "@/analytics/analytics.service";

describe("AnalyticsController", () => {
  let controller: AnalyticsController;
  let analyticsService: {
    getDashboard: jest.Mock;
  };

  beforeEach(async () => {
    analyticsService = {
      getDashboard: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: AnalyticsService,
          useValue: analyticsService,
        },
      ],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  it("should return dashboard data from the analytics service", async () => {
    const mockDashboard = [
      {
        project_id: "project-1",
        project_title: "AI Inventory System",
        proponent_name: "Tech Innovations Inc.",
        sector: "Information Technology",
        success_score: 82.5,
        confidence_score: 90,
        status_label: "APPROVED",
        evaluated_at: new Date("2026-03-04T14:30:00.000Z"),
        section_factors: [
          {
            factor_name: "Technical Viability",
            success_label: "High",
          },
        ],
      },
    ];

    analyticsService.getDashboard.mockResolvedValue(mockDashboard);

    const result = await controller.getDashboard();

    expect(analyticsService.getDashboard).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockDashboard);
  });

  it("should propagate errors from the analytics service", async () => {
    const error = new Error("Dashboard unavailable");
    analyticsService.getDashboard.mockRejectedValue(error);

    await expect(controller.getDashboard()).rejects.toThrow(error);

    expect(analyticsService.getDashboard).toHaveBeenCalledTimes(1);
  });
});
