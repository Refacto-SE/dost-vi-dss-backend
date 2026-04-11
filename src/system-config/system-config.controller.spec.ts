import { Test, TestingModule } from "@nestjs/testing";
import { SystemConfigController } from "./system-config.controller";
import { SystemConfigService } from "./system-config.service";

describe("SystemConfigController", () => {
  let controller: SystemConfigController;
  let systemConfigService: {
    getSystemConfig: jest.Mock;
    updateSessionTimeout: jest.Mock;
  };

  beforeEach(async () => {
    systemConfigService = {
      getSystemConfig: jest.fn(),
      updateSessionTimeout: jest.fn(),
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
    const config = { id: 1, sessionTimeoutMinutes: 15 };
    systemConfigService.getSystemConfig.mockResolvedValue(config);

    await expect(controller.getConfig()).resolves.toEqual(config);
    expect(systemConfigService.getSystemConfig).toHaveBeenCalledTimes(1);
  });

  it("updates session timeout", async () => {
    const updated = { id: 1, sessionTimeoutMinutes: 60 };
    systemConfigService.updateSessionTimeout.mockResolvedValue(updated);

    await expect(
      controller.updateConfig({ sessionTimeoutMinutes: 60 }),
    ).resolves.toEqual(updated);
    expect(systemConfigService.updateSessionTimeout).toHaveBeenCalledWith(60);
  });
});
