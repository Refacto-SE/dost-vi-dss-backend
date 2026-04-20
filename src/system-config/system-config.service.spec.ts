import { Test, TestingModule } from "@nestjs/testing";
import { SystemConfigService } from "./system-config.service";
import { PrismaService } from "@/prisma/prisma.service";
import { DEFAULT_SESSION_TIMEOUT_MINUTES } from "./constants/session-timeout.constants";

describe("SystemConfigService", () => {
  let service: SystemConfigService;
  let prismaService: {
    systemConfig: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      systemConfig: {
        findUnique: jest.fn(),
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

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("returns existing config when present", async () => {
    const existing = {
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    prismaService.systemConfig.findUnique.mockResolvedValue(existing);

    await expect(service.getSystemConfig()).resolves.toEqual(existing);
    expect(prismaService.systemConfig.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
    });
    expect(prismaService.systemConfig.create).not.toHaveBeenCalled();
  });

  it("creates default config when missing", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    prismaService.systemConfig.findUnique.mockResolvedValue(null);
    prismaService.systemConfig.create.mockResolvedValue(created);

    await expect(service.getSystemConfig()).resolves.toEqual(created);
    expect(prismaService.systemConfig.create).toHaveBeenCalledWith({
      data: {
        id: 1,
        sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
        likelySuccessfulMin: 75,
        moderateRiskMin: 60,
        atRiskMin: 45,
      },
    });
  });

  it("returns config after create conflict during initialization", async () => {
    const existingAfterConflict = {
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };

    prismaService.systemConfig.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existingAfterConflict);
    prismaService.systemConfig.create.mockRejectedValue(
      new Error("Unique constraint failed"),
    );

    await expect(service.getSystemConfig()).resolves.toEqual(
      existingAfterConflict,
    );

    expect(prismaService.systemConfig.create).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.findUnique).toHaveBeenCalledTimes(2);
  });

  it("throws when initialization fails and config still does not exist", async () => {
    prismaService.systemConfig.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    prismaService.systemConfig.create.mockRejectedValue(
      new Error("DB unavailable"),
    );

    await expect(service.getSystemConfig()).rejects.toThrow(
      "Failed to initialize system configuration.",
    );

    expect(prismaService.systemConfig.create).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.findUnique).toHaveBeenCalledTimes(2);
  });

  it("updates session timeout using current config id", async () => {
    prismaService.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      sessionTimeoutMinutes: 15,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });
    const updated = { id: 1, sessionTimeoutMinutes: 60 };
    prismaService.systemConfig.update.mockResolvedValue(updated);

    await expect(service.updateSessionTimeout(60)).resolves.toEqual(updated);
    expect(prismaService.systemConfig.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { sessionTimeoutMinutes: 60 },
    });
  });

  it("initializes config before updating session timeout when missing", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    const updated = { id: 1, sessionTimeoutMinutes: 45 };

    prismaService.systemConfig.findUnique.mockResolvedValueOnce(null);
    prismaService.systemConfig.create.mockResolvedValue(created);
    prismaService.systemConfig.update.mockResolvedValue(updated);

    await expect(service.updateSessionTimeout(45)).resolves.toEqual(updated);

    expect(prismaService.systemConfig.create).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { sessionTimeoutMinutes: 45 },
    });
  });

  it("updates threshold settings", async () => {
    prismaService.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });
    const updated = {
      id: 1,
      likelySuccessfulMin: 80,
      moderateRiskMin: 65,
      atRiskMin: 50,
    };
    prismaService.systemConfig.update.mockResolvedValue(updated);

    await expect(
      service.updateThresholdSettings({
        likelySuccessfulMin: 80,
        moderateRiskMin: 65,
        atRiskMin: 50,
      }),
    ).resolves.toEqual(updated);

    expect(prismaService.systemConfig.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        likelySuccessfulMin: 80,
        moderateRiskMin: 65,
        atRiskMin: 50,
      },
    });
  });

  it("initializes config before updating threshold settings when missing", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };
    const updated = {
      id: 1,
      likelySuccessfulMin: 82,
      moderateRiskMin: 64,
      atRiskMin: 48,
    };

    prismaService.systemConfig.findUnique.mockResolvedValueOnce(null);
    prismaService.systemConfig.create.mockResolvedValue(created);
    prismaService.systemConfig.update.mockResolvedValue(updated);

    await expect(
      service.updateThresholdSettings({
        likelySuccessfulMin: 82,
        moderateRiskMin: 64,
        atRiskMin: 48,
      }),
    ).resolves.toEqual(updated);

    expect(prismaService.systemConfig.create).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        likelySuccessfulMin: 82,
        moderateRiskMin: 64,
        atRiskMin: 48,
      },
    });
  });

  it("rejects invalid threshold order", async () => {
    await expect(
      service.updateThresholdSettings({
        likelySuccessfulMin: 60,
        moderateRiskMin: 60,
        atRiskMin: 45,
      }),
    ).rejects.toThrow(
      "Invalid threshold order: likelySuccessfulMin must be greater than moderateRiskMin, and moderateRiskMin must be greater than atRiskMin.",
    );
  });

  it("returns threshold settings", async () => {
    prismaService.systemConfig.findUnique.mockResolvedValue({
      id: 1,
      sessionTimeoutMinutes: 30,
      likelySuccessfulMin: 78,
      moderateRiskMin: 62,
      atRiskMin: 47,
    });

    await expect(service.getThresholdSettings()).resolves.toEqual({
      likelySuccessfulMin: 78,
      moderateRiskMin: 62,
      atRiskMin: 47,
    });
  });

  it("initializes config when getting threshold settings and none exists", async () => {
    const created = {
      id: 1,
      sessionTimeoutMinutes: DEFAULT_SESSION_TIMEOUT_MINUTES,
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    };

    prismaService.systemConfig.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    prismaService.systemConfig.create.mockResolvedValue(created);

    await expect(service.getThresholdSettings()).resolves.toEqual({
      likelySuccessfulMin: 75,
      moderateRiskMin: 60,
      atRiskMin: 45,
    });

    expect(prismaService.systemConfig.create).toHaveBeenCalledTimes(1);
    expect(prismaService.systemConfig.findUnique).toHaveBeenCalledTimes(2);
  });
});
