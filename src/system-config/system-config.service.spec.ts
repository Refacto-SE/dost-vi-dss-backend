import { Test, TestingModule } from "@nestjs/testing";
import { SystemConfigService } from "./system-config.service";
import { PrismaService } from "@/prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";

describe("SystemConfigService", () => {
  let service: SystemConfigService;
  let prismaService: {
    systemConfig: {
      upsert: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      systemConfig: {
        upsert: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SystemConfigService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<SystemConfigService>(SystemConfigService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("returns existing config when present", async () => {
    const existing = { id: 1, sessionTimeoutMinutes: 30 };
    prismaService.systemConfig.upsert.mockResolvedValue(existing);

    await expect(service.getSystemConfig()).resolves.toEqual(existing);
    expect(prismaService.systemConfig.upsert).toHaveBeenCalledWith({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      },
    });
  });

  it("creates default config when missing", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
    };
    prismaService.systemConfig.upsert.mockResolvedValue(created);

    await expect(service.getSystemConfig()).resolves.toEqual(created);
    expect(prismaService.systemConfig.upsert).toHaveBeenCalledWith({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      },
    });
  });

  it("updates session timeout using current config id", async () => {
    prismaService.systemConfig.upsert.mockResolvedValue({
      id: 1,
      sessionTimeoutMinutes: 15,
    });
    const updated = { id: 1, sessionTimeoutMinutes: 60 };
    prismaService.systemConfig.update.mockResolvedValue(updated);

    await expect(service.updateSessionTimeout(60)).resolves.toEqual(updated);
    expect(prismaService.systemConfig.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { sessionTimeoutMinutes: 60 },
    });
  });
});
