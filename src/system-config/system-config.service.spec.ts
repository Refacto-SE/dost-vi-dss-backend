import { Test, TestingModule } from "@nestjs/testing";
import { SystemConfigService } from "./system-config.service";
import { PrismaService } from "@/prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";

describe("SystemConfigService", () => {
  let service: SystemConfigService;
  let prismaService: {
    systemConfig: {
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      systemConfig: {
        findFirst: jest.fn(),
        create: jest.fn(),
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
    prismaService.systemConfig.findFirst.mockResolvedValue(existing);

    await expect(service.getSystemConfig()).resolves.toEqual(existing);
    expect(prismaService.systemConfig.findFirst).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.create).not.toHaveBeenCalled();
  });

  it("creates default config when missing", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
    };
    prismaService.systemConfig.findFirst.mockResolvedValue(null);
    prismaService.systemConfig.create.mockResolvedValue(created);

    await expect(service.getSystemConfig()).resolves.toEqual(created);
    expect(prismaService.systemConfig.create).toHaveBeenCalledWith({
      data: { id: 1, sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES },
    });
  });

  it("updates session timeout using current config id", async () => {
    prismaService.systemConfig.findFirst.mockResolvedValue({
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
