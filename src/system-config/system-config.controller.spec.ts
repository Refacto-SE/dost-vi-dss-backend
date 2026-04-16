import { Test, TestingModule } from "@nestjs/testing";
import { SystemConfigController } from "./system-config.controller";
import { SystemConfigService } from "./system-config.service";

describe("SystemConfigController", () => {
  let controller: SystemConfigController;
  let systemConfigService: {
    getSystemConfig: jest.Mock;
    updateSessionTimeout: jest.Mock;
    updateThresholdSettings: jest.Mock;
  };

  beforeEach(async () => {
    systemConfigService = {
      getSystemConfig: jest.fn(),
      updateSessionTimeout: jest.fn(),
      updateThresholdSettings: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemConfigController],
      providers: [
        {
          provide: SystemConfigService,
          useValue: systemConfigService,
        },
      ],
    }).compile();

    controller = module.get<SystemConfigController>(SystemConfigController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  it("gets system config", async () => {
    const config = {
      id: 1,
      sessionTimeoutMinutes: 15,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    systemConfigService.getSystemConfig.mockResolvedValue(config);

    await expect(controller.getConfig()).resolves.toEqual(config);
    expect(systemConfigService.getSystemConfig).toHaveBeenCalledTimes(1);
  });

  it("updates session timeout", async () => {
    const updated = {
      id: 1,
      sessionTimeoutMinutes: 60,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    systemConfigService.updateSessionTimeout.mockResolvedValue(updated);
    systemConfigService.getSystemConfig.mockResolvedValue(updated);

    await expect(
      controller.updateConfig({ sessionTimeoutMinutes: 60 }),
    ).resolves.toEqual(updated);
    expect(systemConfigService.updateSessionTimeout).toHaveBeenCalledWith(60);
  });

  it("updates threshold settings", async () => {
    const updated = {
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 80,
      moderateRiskMin: 65,
      atRiskMin: 50,
    };
    systemConfigService.updateThresholdSettings.mockResolvedValue(updated);
    systemConfigService.getSystemConfig.mockResolvedValue(updated);

    await expect(
      controller.updateConfig({
        thresholdSettings: {
          likelySuccessfulMin: 80,
          moderateRiskMin: 65,
          atRiskMin: 50,
        },
      }),
    ).resolves.toEqual(updated);

    expect(systemConfigService.updateThresholdSettings).toHaveBeenCalledWith({
      likelySuccessfulMin: 80,
      moderateRiskMin: 65,
      atRiskMin: 50,
    });
  });
});
