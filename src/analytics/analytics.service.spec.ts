import { Test, TestingModule } from "@nestjs/testing";
import { AnalyticsService } from "@/analytics/analytics.service";
import { PrismaService } from "@/prisma/prisma.service";
import { DashboardService, AdminDashboardService } from "@/analytics/services";

describe("AnalyticsService", () => {
  let service: AnalyticsService;
  let dashboardService: {
    getDashboard: jest.Mock;
  };

  let adminDashboardService: {
    getAdminDashboard: jest.Mock;
  };

  beforeEach(async () => {
    const mockPrismaService = {
      user: { count: jest.fn() },
      project: { count: jest.fn(), findMany: jest.fn() },
      evaluation: { count: jest.fn(), findMany: jest.fn(), groupBy: jest.fn() },
    };

    dashboardService = {
      getDashboard: jest.fn(),
    };

    adminDashboardService = {
      getAdminDashboard: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: DashboardService,
          useValue: dashboardService,
        },
        {
          provide: AdminDashboardService,
          useValue: adminDashboardService,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("should return dashboard data from the dashboard service", async () => {
    const mockDashboard = [
      {
        project_id: "project-1",
        project_title: "AI Inventory System",
        proponent_name: "Tech Innovations Inc.",
        sector: "Information Technology",
        success_score: 82.5,
        confidence_score: 90,
        status_label: "APPROVED",
        evaluated_at: "2026-03-04T14:30:00.000Z",
        section_factors: [
          {
            factor_name: "Technical Viability",
            success_label: "HIGH",
          },
        ],
      },
    ];

    dashboardService.getDashboard.mockResolvedValue(mockDashboard);

    const result = await service.getDashboard();

    expect(dashboardService.getDashboard).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockDashboard);
  });

  it("should propagate errors from the dashboard service", async () => {
    const error = new Error("Dashboard lookup failed");
    dashboardService.getDashboard.mockRejectedValue(error);

    await expect(service.getDashboard()).rejects.toThrow(error);

    expect(dashboardService.getDashboard).toHaveBeenCalledTimes(1);
  });
});
