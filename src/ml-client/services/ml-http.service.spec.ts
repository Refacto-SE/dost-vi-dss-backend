import { ConfigService } from "@nestjs/config";
import { BadRequestException } from "@nestjs/common";
import { MLHttpService } from "@/ml-client/services/ml-http.service";

describe("MLHttpService", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("returns dry-run response and skips fetch when ML_RETRAIN_DRY_RUN is enabled", async () => {
    const configService = {
      get: jest.fn((key: string) => {
        if (key === "ML_SERVICE_URL") {
          return "http://localhost:8000";
        }

        if (key === "ML_SERVICE_AUTH_KEY") {
          return "secret";
        }

        if (key === "ML_RETRAIN_DRY_RUN") {
          return "true";
        }

        return undefined;
      }),
    } as unknown as ConfigService;

    const service = new MLHttpService(configService);

    global.fetch = jest.fn();

    const response = await service.postRetrainRequest({
      records: [],
    });

    expect(response).toEqual({
      message: "Retrain dry-run mode: request logged but not sent.",
      retrain_executed: false,
      dry_run: true,
      records_count: 0,
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("returns mocked response when retrain endpoint is unreachable and mock fallback is enabled", async () => {
    const configService = {
      get: jest.fn((key: string) => {
        if (key === "ML_RETRAIN_MOCK_ON_FAILURE") {
          return "true";
        }

        return undefined;
      }),
    } as unknown as ConfigService;

    const service = new MLHttpService(configService);

    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error("connect ECONNREFUSED"));

    const response = await service.postRetrainRequest({
      records: [
        {
          features: {
            profit_status: "profit",
            organization_type: "corporation",
            enterprise_type: "medium",
            years_operated: 5,
            total_workers: 12,
            ifund: 500000,
            total_project_cost: 1200000,
            proponent_equity: 200000,
            marketing_aspect: "Marketing",
            technological_aspect: "Technology",
            financial_aspect: "Financial",
            management_aspect: "Management",
            socio_economic_aspect: "Socio",
            environmental_aspect: "Environmental",
          },
          labels: {
            marketing_aspect: null,
            technological_aspect: null,
            financial_aspect: null,
            management_aspect: null,
            socio_economic_aspect: null,
            environmental_aspect: null,
            repayment_rate: 90,
          },
        },
      ],
    });

    expect(response).toEqual({
      message: "Retrain mock-on-failure mode: ML service unavailable.",
      retrain_executed: false,
      mocked: true,
      records_count: 1,
    });
  });

  it("throws BadRequestException when endpoint returns non-ok and fallback is disabled", async () => {
    const configService = {
      get: jest.fn(),
    } as unknown as ConfigService;

    const service = new MLHttpService(configService);

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: jest.fn().mockResolvedValue({ detail: "invalid payload" }),
    });

    await expect(
      service.postRetrainRequest({
        records: [],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("preserves retrain_executed from successful endpoint response when provided", async () => {
    const configService = {
      get: jest.fn(),
    } as unknown as ConfigService;

    const service = new MLHttpService(configService);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest
        .fn()
        .mockResolvedValue({ message: "accepted", retrain_executed: false }),
    });

    await expect(
      service.postRetrainRequest({
        records: [],
      }),
    ).resolves.toEqual({ message: "accepted", retrain_executed: false });
  });

  it("throws BadRequestException with status fallback when non-OK response has no json body", async () => {
    const configService = {
      get: jest.fn(),
    } as unknown as ConfigService;

    const service = new MLHttpService(configService);

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: jest.fn().mockRejectedValue(new Error("invalid json")),
      text: jest.fn().mockResolvedValue("bad gateway"),
    });

    await expect(
      service.postRetrainRequest({
        records: [],
      }),
    ).rejects.toThrow("bad gateway");
  });
});
