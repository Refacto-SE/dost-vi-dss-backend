import { Test, TestingModule } from "@nestjs/testing";
import { AnalyticsController } from "@/analytics/analytics.controller";
import { AnalyticsService } from "@/analytics/analytics.service";

describe("AnalyticsController", () => {
  let controller: AnalyticsController;

  beforeEach(async () => {
    const mockAnalyticsService = {
      getSystemStats: jest.fn(),
      getEvaluationMetrics: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: AnalyticsService,
          useValue: mockAnalyticsService,
        },
      ],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
