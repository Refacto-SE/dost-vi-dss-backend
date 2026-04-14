import { Test, TestingModule } from "@nestjs/testing";
import { UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { AuthSessionService } from "@/auth/services/auth-session.service";
import { UserSessionRepository } from "@/auth/repositories/user-session.repository";
import { SystemConfigService } from "@/system-config/system-config.service";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";

jest.mock("bcrypt", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe("AuthSessionService", () => {
  let service: AuthSessionService;
  let userSessionRepository: {
    create: jest.Mock;
    updateRotation: jest.Mock;
    revokeOne: jest.Mock;
    revokeAllByUser: jest.Mock;
    findBySessionAndUser: jest.Mock;
    findActive: jest.Mock;
  };
  let systemConfigService: { getSystemConfig: jest.Mock };

  beforeEach(async () => {
    userSessionRepository = {
      create: jest.fn(),
      updateRotation: jest.fn(),
      revokeOne: jest.fn(),
      revokeAllByUser: jest.fn(),
      findBySessionAndUser: jest.fn(),
      findActive: jest.fn(),
    };

    systemConfigService = {
      getSystemConfig: jest
        .fn()
        .mockResolvedValue({ id: 1, sessionTimeoutMinutes: 30 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthSessionService,
        {
          provide: UserSessionRepository,
          useValue: userSessionRepository,
        },
        {
          provide: SystemConfigService,
          useValue: systemConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthSessionService>(AuthSessionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("service setup", () => {
    it("should be defined", () => {
      expect(service).toBeDefined();
    });
  });

  describe("createSession", () => {
    it("hashes refresh token and persists session", async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-refresh");

      await service.createSession("user-1", "session-1", "refresh-token");

      expect(bcrypt.hash).toHaveBeenCalledWith("refresh-token", 10);
      expect(userSessionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "session-1",
          userId: "user-1",
          refreshTokenHash: "hashed-refresh",
          expiresAt: expect.any(Date),
        }),
      );
    });

    it("uses refresh token expiry constant for session expiration window", async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-refresh");

      const beforeCall = Date.now();
      await service.createSession("user-1", "session-1", "refresh-token");

      const createArg = userSessionRepository.create.mock.calls[0][0];
      const expiresAtMs = createArg.expiresAt.getTime();
      const elapsed = expiresAtMs - beforeCall;

      expect(elapsed).toBeGreaterThanOrEqual(
        AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS - 2000,
      );
      expect(elapsed).toBeLessThanOrEqual(
        AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS + 2000,
      );
    });
  });

  describe("rotateSession", () => {
    it("hashes refresh token and updates rotation metadata", async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue("new-hash");

      await service.rotateSession("session-1", "new-refresh-token");

      expect(bcrypt.hash).toHaveBeenCalledWith("new-refresh-token", 10);
      expect(userSessionRepository.updateRotation).toHaveBeenCalledWith(
        "session-1",
        "new-hash",
        expect.any(Date),
      );
    });
  });

  describe("revokeSession", () => {
    it("delegates to repository", async () => {
      await service.revokeSession("session-1");

      expect(userSessionRepository.revokeOne).toHaveBeenCalledWith("session-1");
    });
  });

  describe("revokeAllUserSessions", () => {
    it("delegates to repository", async () => {
      await service.revokeAllUserSessions("user-1");

      expect(userSessionRepository.revokeAllByUser).toHaveBeenCalledWith(
        "user-1",
      );
    });
  });

  describe("validateRefreshSession", () => {
    it("throws Access Denied when session is missing", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue(null);

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("throws Access Denied when session is revoked", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue({
        revoked_at: new Date(),
      });

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("revokes and throws when session is expired", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue({
        revoked_at: null,
        expires_at: new Date(Date.now() - 1000),
        last_activity_at: new Date(),
        refresh_token_hash: "hash",
      });

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));

      expect(userSessionRepository.revokeOne).toHaveBeenCalledWith("session-1");
    });

    it("revokes and throws when idle timeout is exceeded", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue({
        revoked_at: null,
        expires_at: new Date(Date.now() + 60_000),
        last_activity_at: new Date(Date.now() - 31 * 60 * 1000),
        refresh_token_hash: "hash",
      });
      systemConfigService.getSystemConfig.mockResolvedValue({
        id: 1,
        sessionTimeoutMinutes: 30,
      });

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).rejects.toThrow(
        new UnauthorizedException("Session expired due to inactivity"),
      );

      expect(userSessionRepository.revokeOne).toHaveBeenCalledWith("session-1");
    });

    it("revokes and throws when refresh token hash does not match", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue({
        revoked_at: null,
        expires_at: new Date(Date.now() + 60_000),
        last_activity_at: new Date(Date.now() - 5 * 60 * 1000),
        refresh_token_hash: "hash",
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));

      expect(userSessionRepository.revokeOne).toHaveBeenCalledWith("session-1");
    });

    it("passes when session is valid", async () => {
      userSessionRepository.findBySessionAndUser.mockResolvedValue({
        revoked_at: null,
        expires_at: new Date(Date.now() + 60_000),
        last_activity_at: new Date(Date.now() - 5 * 60 * 1000),
        refresh_token_hash: "hash",
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(
        service.validateRefreshSession("user-1", "session-1", "refresh-token"),
      ).resolves.toBeUndefined();

      expect(systemConfigService.getSystemConfig).toHaveBeenCalledTimes(1);
      expect(bcrypt.compare).toHaveBeenCalledWith("refresh-token", "hash");
      expect(userSessionRepository.revokeOne).not.toHaveBeenCalled();
    });
  });

  describe("findActiveSession", () => {
    it("delegates to repository", async () => {
      const activeSession = { id: "session-1" };
      userSessionRepository.findActive.mockResolvedValue(activeSession);

      const result = await service.findActiveSession("session-1", "user-1");

      expect(userSessionRepository.findActive).toHaveBeenCalledWith(
        "session-1",
        "user-1",
      );
      expect(result).toEqual(activeSession);
    });
  });
});
