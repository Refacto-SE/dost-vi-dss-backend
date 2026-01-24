import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { MLClientService } from "@/ml-client/ml-client.service";
import { MLHttpService, MLMockService } from "@/ml-client/services";

describe("MLClientService", () => {
  let service: MLClientService;

  beforeEach(async () => {
    const mockConfigService = {
      get: jest.fn((key: string) => {
        if (key === "ML_SERVICE_URL") return "http://localhost:5000";
        return null;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MLClientService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: MLHttpService,
          useValue: {
            postEvaluationRequest: jest.fn(),
            healthCheck: jest.fn(),
          },
        },
        {
          provide: MLMockService,
          useValue: { generateMockResponse: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<MLClientService>(MLClientService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});
