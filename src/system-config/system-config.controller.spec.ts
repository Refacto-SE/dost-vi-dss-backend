import { Test, TestingModule } from "@nestjs/testing";
import {
  SystemConfigController,
  UpdateSystemConfigDto,
  UpdateThresholdSettingsDto,
} from "./system-config.controller";
import { SystemConfigService } from "./system-config.service";
import { validateSync } from "class-validator";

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

    await expect(
      controller.updateThresholds({
        likelySuccessfulMin: 80,
        moderateRiskMin: 65,
        atRiskMin: 50,
      }),
    ).resolves.toEqual(updated);

    expect(systemConfigService.updateThresholdSettings).toHaveBeenCalledWith({
      likelySuccessfulMin: 80,
      moderateRiskMin: 65,
      atRiskMin: 50,
    });
  });

  it("forwards minimum allowed session timeout", async () => {
    const updated = {
      id: 1,
      sessionTimeoutMinutes: 1,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    systemConfigService.updateSessionTimeout.mockResolvedValue(updated);

    await expect(
      controller.updateConfig({ sessionTimeoutMinutes: 1 }),
    ).resolves.toEqual(updated);

    expect(systemConfigService.updateSessionTimeout).toHaveBeenCalledWith(1);
  });

  it("forwards threshold boundary values", async () => {
    const updated = {
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 100,
      moderateRiskMin: 50,
      atRiskMin: 0,
    };
    systemConfigService.updateThresholdSettings.mockResolvedValue(updated);

    const payload = {
      likelySuccessfulMin: 100,
      moderateRiskMin: 50,
      atRiskMin: 0,
    };

    await expect(controller.updateThresholds(payload)).resolves.toEqual(
      updated,
    );

    expect(systemConfigService.updateThresholdSettings).toHaveBeenCalledWith(
      payload,
    );
  });

  it("propagates errors from getConfig", async () => {
    systemConfigService.getSystemConfig.mockRejectedValue(
      new Error("fetch failed"),
    );

    await expect(controller.getConfig()).rejects.toThrow("fetch failed");
  });

  it("propagates errors from updateConfig", async () => {
    systemConfigService.updateSessionTimeout.mockRejectedValue(
      new Error("update failed"),
    );

    await expect(
      controller.updateConfig({ sessionTimeoutMinutes: 60 }),
    ).rejects.toThrow("update failed");
  });

  it("propagates errors from updateThresholds", async () => {
    systemConfigService.updateThresholdSettings.mockRejectedValue(
      new Error("invalid threshold order"),
    );

    await expect(
      controller.updateThresholds({
        likelySuccessfulMin: 60,
        moderateRiskMin: 60,
        atRiskMin: 45,
      }),
    ).rejects.toThrow("invalid threshold order");
  });

  describe("DTO validation", () => {
    it("rejects negative session timeout", () => {
      const dto = new UpdateSystemConfigDto();
      dto.sessionTimeoutMinutes = -30;

      const errors = validateSync(dto);

      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]?.property).toBe("sessionTimeoutMinutes");
    });

    it("rejects negative threshold values", () => {
      const dto = new UpdateThresholdSettingsDto();
      dto.likelySuccessfulMin = -1;
      dto.moderateRiskMin = -5;
      dto.atRiskMin = -10;

      const errors = validateSync(dto);
      const errorProps = errors.map((error) => error.property);

      expect(errors.length).toBeGreaterThan(0);
      expect(errorProps).toEqual(
        expect.arrayContaining([
          "likelySuccessfulMin",
          "moderateRiskMin",
          "atRiskMin",
        ]),
      );
    });

    it("rejects threshold values above max bound", () => {
      const dto = new UpdateThresholdSettingsDto();
      dto.likelySuccessfulMin = 101;
      dto.moderateRiskMin = 120;
      dto.atRiskMin = 999;

      const errors = validateSync(dto);

      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
