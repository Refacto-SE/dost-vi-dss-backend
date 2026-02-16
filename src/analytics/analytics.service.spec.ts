import { Test, TestingModule } from "@nestjs/testing";
import { AnalyticsService } from "@/analytics/analytics.service";
import { PrismaService } from "@/prisma/prisma.service";
import { DashboardService, ReportsService } from "@/analytics/services";

describe("AnalyticsService", () => {
  let service: AnalyticsService;

  beforeEach(async () => {
    const mockPrismaService = {
      user: { count: jest.fn() },
      project: { count: jest.fn(), findMany: jest.fn() },
      evaluation: { count: jest.fn(), findMany: jest.fn(), groupBy: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: DashboardService,
          useValue: { getDashboardStats: jest.fn() },
        },
        {
          provide: ReportsService,
          useValue: { getReportsAnalytics: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
