import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "@/auth/auth.service";
import { UsersService } from "@/users/users.service";
import { ConfigService } from "@nestjs/config";
import { SystemConfigService } from "@/system-config/system-config.service";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";
import { AuthTokenService } from "@/auth/services/auth-token.service";
import { AuthSessionService } from "@/auth/services/auth-session.service";
import { UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";

jest.mock("bcrypt", () => ({
  compare: jest.fn(),
}));

describe("AuthService", () => {
  let service: AuthService;
  let usersService: {
    findOneByEmail: jest.Mock;
    findOneById: jest.Mock;
    createUser: jest.Mock;
    updateUserStatus: jest.Mock;
  };
  let configService: {
    get: jest.Mock;
  };
  let systemConfigService: {
    getSystemConfig: jest.Mock;
  };
  let authTokenService: {
    issueTokens: jest.Mock;
  };
  let authSessionService: {
    createSession: jest.Mock;
    rotateSession: jest.Mock;
    revokeSession: jest.Mock;
    revokeAllUserSessions: jest.Mock;
    validateRefreshSession: jest.Mock;
  };

  const expiredMessage =
    "Your temporary password has expired. Please contact your administrator to request a new temporary password.";

  const createUserEntity = (overrides: Partial<any> = {}) => ({
    id: "user-1",
    name: "Jane Doe",
    email: "jane@example.com",
    password_hash: "$2b$10$hash",
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    is_first_login: false,
    office: "HQ",
    position: "Manager",
    created_at: new Date("2026-01-01T00:00:00.000Z"),
    password_must_change: false,
    password_change_deadline_at: null,
    temporary_password_issued_at: null,
    ...overrides,
  });

  beforeEach(async () => {
    usersService = {
      findOneByEmail: jest.fn(),
      findOneById: jest.fn(),
      createUser: jest.fn(),
      updateUserStatus: jest.fn(),
    };

    configService = {
      get: jest.fn((key: string) => {
        if (key === "NODE_ENV") return "development";
        return null;
      }),
    };

    systemConfigService = {
      getSystemConfig: jest
        .fn()
        .mockResolvedValue({ id: 1, sessionTimeoutMinutes: 60 }),
    };

    authTokenService = {
      issueTokens: jest.fn(),
    };

    authSessionService = {
      createSession: jest.fn(),
      rotateSession: jest.fn(),
      revokeSession: jest.fn(),
      revokeAllUserSessions: jest.fn(),
      validateRefreshSession: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersService,
        },
        {
          provide: ConfigService,
          useValue: configService,
        },
        {
          provide: SystemConfigService,
          useValue: systemConfigService,
        },
        {
          provide: AuthTokenService,
          useValue: authTokenService,
        },
        {
          provide: AuthSessionService,
          useValue: authSessionService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("updateUserStatus", () => {
    it("delegates status update to UsersService", async () => {
      await service.updateUserStatus("user-1", UserStatus.EXPIRED);

      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        "user-1",
        UserStatus.EXPIRED,
      );
    });

    it("should delegate without returning a value", async () => {
      usersService.updateUserStatus.mockResolvedValue(undefined);

      const result = await service.updateUserStatus(
        "user-1",
        UserStatus.EXPIRED,
      );

      expect(result).toBeUndefined();
    });

    it("should propagate usersService errors", async () => {
      usersService.updateUserStatus.mockRejectedValueOnce(
        new Error("User not found"),
      );

      await expect(
        service.updateUserStatus("user-1", UserStatus.EXPIRED),
      ).rejects.toThrow("User not found");
    });

    it("should pass all UserStatus values through correctly", async () => {
      for (const status of Object.values(UserStatus)) {
        jest.clearAllMocks();
        usersService.updateUserStatus.mockResolvedValue(undefined);

        await service.updateUserStatus("user-1", status);

        expect(usersService.updateUserStatus).toHaveBeenCalledWith(
          "user-1",
          status,
        );
      }
    });
  });

  describe("validateUser", () => {
    it("throws UnauthorizedException when user does not exist", async () => {
      usersService.findOneByEmail.mockResolvedValue(null);

      await expect(
        service.validateUser({ email: "none@example.com", password: "pass" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid credentials"));
    });

    it("throws UnauthorizedException when password does not match", async () => {
      const user = createUserEntity();
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.validateUser({ email: user.email, password: "bad-password" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid credentials"));
    });

    it("throws expired message when user is already expired", async () => {
      const user = createUserEntity({ status: UserStatus.EXPIRED });
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(
        service.validateUser({ email: user.email, password: "password" }),
      ).rejects.toThrow(new UnauthorizedException(expiredMessage));
    });

    it("expires user and logs out when temp password deadline has passed", async () => {
      const user = createUserEntity({
        password_must_change: true,
        password_change_deadline_at: new Date(Date.now() - 60_000),
      });
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(
        service.validateUser({ email: user.email, password: "password" }),
      ).rejects.toThrow(new UnauthorizedException(expiredMessage));

      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        user.id,
        UserStatus.EXPIRED,
      );
      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        user.id,
      );
    });

    it("returns user without sensitive fields on successful validation", async () => {
      const user = createUserEntity();
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser({
        email: user.email,
        password: "password",
      });

      expect(result).toMatchObject({
        id: user.id,
        email: user.email,
        name: user.name,
      });
      expect((result as any).password_hash).toBeUndefined();
      expect((result as any).password_change_deadline_at).toBeUndefined();
      expect((result as any).temporary_password_issued_at).toBeUndefined();
    });

    it("should not call bcrypt when user is not found", async () => {
      usersService.findOneByEmail.mockResolvedValue(null);

      await expect(
        service.validateUser({ email: "none@example.com", password: "pass" }),
      ).rejects.toThrow(UnauthorizedException);

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it("should not expose which field is wrong - same error for missing user and wrong password", async () => {
      usersService.findOneByEmail.mockResolvedValue(null);
      const noUserError = await service
        .validateUser({ email: "x@x.com", password: "pass" })
        .catch((e) => e);

      const user = createUserEntity();
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      const wrongPassError = await service
        .validateUser({ email: user.email, password: "wrong" })
        .catch((e) => e);

      expect(noUserError.message).toBe(wrongPassError.message);
    });
    it("should not throw expired error when deadline has not yet passed", async () => {
      const user = createUserEntity({
        password_must_change: true,
        password_change_deadline_at: new Date(Date.now() + 60_000), // future
      });
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser({
        email: user.email,
        password: "password",
      });

      expect(usersService.updateUserStatus).not.toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it("should strip all three sensitive fields on success", async () => {
      const user = createUserEntity({
        temporary_password_issued_at: new Date(),
        password_change_deadline_at: new Date(),
      });
      usersService.findOneByEmail.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser({
        email: user.email,
        password: "password",
      });

      expect(result).not.toHaveProperty("password_hash");
      expect(result).not.toHaveProperty("password_change_deadline_at");
      expect(result).not.toHaveProperty("temporary_password_issued_at");
    });
  });

  describe("getSessionTimeoutConfig", () => {
    it("returns system config", async () => {
      const config = { id: 1, sessionTimeoutMinutes: 45 };
      systemConfigService.getSystemConfig.mockResolvedValue(config);

      const result = await service.getSessionTimeoutConfig();

      expect(result).toEqual(config);
      expect(systemConfigService.getSystemConfig).toHaveBeenCalled();
    });

    it("should propagate systemConfigService errors", async () => {
      systemConfigService.getSystemConfig.mockRejectedValueOnce(
        new Error("Config unavailable"),
      );

      await expect(service.getSessionTimeoutConfig()).rejects.toThrow(
        "Config unavailable",
      );
    });

    it("should return result without transformation", async () => {
      const raw = { id: 1, sessionTimeoutMinutes: 30, futureField: "x" };
      systemConfigService.getSystemConfig.mockResolvedValue(raw);

      const result = await service.getSessionTimeoutConfig();

      expect(result).toBe(raw);
    });
  });

  describe("login", () => {
    it("issues access and refresh token for regular users and creates a session", async () => {
      const user = createUserEntity({ password_hash: undefined });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access-token",
        refresh_token: "refresh-token",
        password_change_required: false,
      });

      const result = await service.login(user);

      expect(authTokenService.issueTokens).toHaveBeenCalledWith(
        user,
        expect.objectContaining({
          includeRefreshToken: true,
          sessionId: expect.any(String),
        }),
      );
      expect(authSessionService.createSession).toHaveBeenCalledWith(
        user.id,
        expect.any(String),
        "refresh-token",
      );
      expect(result).toEqual({
        access_token: "access-token",
        refresh_token: "refresh-token",
        password_change_required: false,
      });
    });

    it("issues access token only and revokes sessions when password change is required", async () => {
      const user = createUserEntity({
        password_hash: undefined,
        password_must_change: true,
      });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access-token",
        password_change_required: true,
      });

      const result = await service.login(user);

      expect(authTokenService.issueTokens).toHaveBeenCalledWith(
        user,
        expect.objectContaining({ includeRefreshToken: false }),
      );
      expect(authSessionService.createSession).not.toHaveBeenCalled();
      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        user.id,
      );
      expect(result).toEqual({
        access_token: "access-token",
        password_change_required: true,
      });
    });

    it("should not include sessionId when password change is required", async () => {
      const user = createUserEntity({ password_must_change: true });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access",
        password_change_required: true,
      });

      await service.login(user);

      const issueCall = authTokenService.issueTokens.mock.calls[0][1];
      expect(issueCall.sessionId).toBeUndefined();
    });

    it("should generate a unique sessionId per login call", async () => {
      const user = createUserEntity({ password_must_change: false });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access",
        refresh_token: "refresh",
        password_change_required: false,
      });

      await service.login(user);
      await service.login(user);

      const firstSessionId =
        authTokenService.issueTokens.mock.calls[0][1].sessionId;
      const secondSessionId =
        authTokenService.issueTokens.mock.calls[1][1].sessionId;

      expect(firstSessionId).not.toBe(secondSessionId);
    });

    it("should use the same sessionId for both issueTokens and createSession", async () => {
      const user = createUserEntity({ password_must_change: false });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access",
        refresh_token: "refresh",
        password_change_required: false,
      });

      await service.login(user);

      const tokenSessionId =
        authTokenService.issueTokens.mock.calls[0][1].sessionId;
      const createSessionId = authSessionService.createSession.mock.calls[0][1];

      expect(tokenSessionId).toBe(createSessionId);
    });

    it("should propagate authTokenService errors", async () => {
      const user = createUserEntity({ password_must_change: false });
      authTokenService.issueTokens.mockRejectedValueOnce(
        new Error("Token generation failed"),
      );

      await expect(service.login(user)).rejects.toThrow(
        "Token generation failed",
      );
    });
  });

  describe("issueAccessTokenOnly", () => {
    it("requests only access token and returns expected fields", async () => {
      const user = createUserEntity({ password_hash: undefined });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access-only",
        password_change_required: false,
      });

      const result = await service.issueAccessTokenOnly(user);

      expect(authTokenService.issueTokens).toHaveBeenCalledWith(user, {
        includeRefreshToken: false,
      });
      expect(result).toEqual({
        access_token: "access-only",
        password_change_required: false,
      });
    });

    it("should never include refresh_token in the returned object", async () => {
      const user = createUserEntity({ password_hash: undefined });
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access",
        refresh_token: "should-not-appear",
        password_change_required: false,
      });

      const result = await service.issueAccessTokenOnly(user);

      expect(result).not.toHaveProperty("refresh_token");
    });

    it("should propagate authTokenService errors", async () => {
      const user = createUserEntity({ password_hash: undefined });
      authTokenService.issueTokens.mockRejectedValueOnce(
        new Error("Token failed"),
      );

      await expect(service.issueAccessTokenOnly(user)).rejects.toThrow(
        "Token failed",
      );
    });
  });

  describe("signup", () => {
    it("creates user then logs in without password hash", async () => {
      const createdUser = createUserEntity();
      usersService.createUser.mockResolvedValue(createdUser);
      const loginSpy = jest.spyOn(service, "login").mockResolvedValue({
        access_token: "access-token",
        refresh_token: "refresh-token",
        password_change_required: false,
      });

      await service.signup(
        "Jane Doe",
        "jane@example.com",
        "secret",
        Role.ADMIN,
        "HQ",
        "Manager",
      );

      expect(usersService.createUser).toHaveBeenCalledWith(
        "Jane Doe",
        "jane@example.com",
        "secret",
        Role.ADMIN,
        "HQ",
        "Manager",
      );
      expect(loginSpy).toHaveBeenCalledWith(
        expect.not.objectContaining({ password_hash: expect.anything() }),
      );
    });

    it("should propagate createUser errors without calling login", async () => {
      usersService.createUser.mockRejectedValueOnce(
        new Error("Email already exists"),
      );
      const loginSpy = jest.spyOn(service, "login");

      await expect(
        service.signup(
          "Jane",
          "jane@example.com",
          "pass",
          Role.ADMIN,
          "HQ",
          "Manager",
        ),
      ).rejects.toThrow("Email already exists");

      expect(loginSpy).not.toHaveBeenCalled();
    });

    it("should pass all six arguments to createUser in correct order", async () => {
      const created = createUserEntity();
      usersService.createUser.mockResolvedValue(created);
      jest.spyOn(service, "login").mockResolvedValue({
        access_token: "token",
        refresh_token: "refresh",
        password_change_required: false,
      });

      await service.signup(
        "Jane",
        "jane@example.com",
        "pass",
        Role.EVALUATOR,
        "Region I",
        "Evaluator",
      );

      const args = usersService.createUser.mock.calls[0];
      expect(args[0]).toBe("Jane");
      expect(args[1]).toBe("jane@example.com");
      expect(args[2]).toBe("pass");
      expect(args[3]).toBe(Role.EVALUATOR);
      expect(args[4]).toBe("Region I");
      expect(args[5]).toBe("Evaluator");
    });
  });

  describe("refreshTokens", () => {
    it("throws Access Denied when user or session/token inputs are missing", async () => {
      usersService.findOneById.mockResolvedValue(null);

      await expect(service.refreshTokens("u1", "token", "sid")).rejects.toThrow(
        new UnauthorizedException("Access Denied"),
      );
      await expect(service.refreshTokens("u1", "", "sid")).rejects.toThrow(
        new UnauthorizedException("Access Denied"),
      );
      await expect(service.refreshTokens("u1", "token")).rejects.toThrow(
        new UnauthorizedException("Access Denied"),
      );
    });

    it("logs out and throws when user is expired", async () => {
      const user = createUserEntity({ status: UserStatus.EXPIRED });
      usersService.findOneById.mockResolvedValue(user);

      await expect(
        service.refreshTokens(user.id, "refresh-token", "session-id"),
      ).rejects.toThrow(new UnauthorizedException(expiredMessage));

      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        user.id,
      );
    });

    it("expires user, logs out, and throws when password deadline has passed", async () => {
      const user = createUserEntity({
        password_must_change: true,
        password_change_deadline_at: new Date(Date.now() - 60_000),
      });
      usersService.findOneById.mockResolvedValue(user);

      await expect(
        service.refreshTokens(user.id, "refresh-token", "session-id"),
      ).rejects.toThrow(new UnauthorizedException(expiredMessage));

      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        user.id,
        UserStatus.EXPIRED,
      );
      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        user.id,
      );
    });

    it("throws when user is deactivated", async () => {
      const user = createUserEntity({ status: UserStatus.DEACTIVATED });
      usersService.findOneById.mockResolvedValue(user);

      await expect(
        service.refreshTokens(user.id, "refresh-token", "session-id"),
      ).rejects.toThrow(
        new UnauthorizedException(
          "Your account has been deactivated. Please contact admin.",
        ),
      );
    });

    it("validates session, rotates refresh token, and returns tokens on success", async () => {
      const user = createUserEntity({ password_must_change: false });
      usersService.findOneById.mockResolvedValue(user);
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "new-access",
        refresh_token: "new-refresh",
        password_change_required: false,
      });

      const result = await service.refreshTokens(
        user.id,
        "old-refresh",
        "session-id",
      );

      expect(authSessionService.validateRefreshSession).toHaveBeenCalledWith(
        user.id,
        "session-id",
        "old-refresh",
      );
      expect(authTokenService.issueTokens).toHaveBeenCalledWith(
        expect.not.objectContaining({ password_hash: expect.anything() }),
        {
          includeRefreshToken: true,
          sessionId: "session-id",
        },
      );
      expect(authSessionService.rotateSession).toHaveBeenCalledWith(
        "session-id",
        "new-refresh",
      );
      expect(result).toEqual({
        access_token: "new-access",
        refresh_token: "new-refresh",
        password_change_required: false,
      });
    });

    it("revokes session and logs out when refresh token is not issued", async () => {
      const user = createUserEntity({ password_must_change: true });
      usersService.findOneById.mockResolvedValue(user);
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "new-access",
        password_change_required: true,
      });

      const result = await service.refreshTokens(
        user.id,
        "old-refresh",
        "session-id",
      );

      expect(authSessionService.revokeSession).toHaveBeenCalledWith(
        "session-id",
      );
      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        user.id,
      );
      expect(result).toEqual({
        access_token: "new-access",
        password_change_required: true,
      });
    });
    it("should throw Access Denied when refreshToken is missing even if user exists", async () => {
      const user = createUserEntity();
      usersService.findOneById.mockResolvedValue(user);

      await expect(
        service.refreshTokens(user.id, "", "session-id"),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("should not validate session or issue tokens when user is deactivated", async () => {
      const user = createUserEntity({ status: UserStatus.DEACTIVATED });
      usersService.findOneById.mockResolvedValue(user);

      await expect(
        service.refreshTokens(user.id, "refresh", "session-id"),
      ).rejects.toThrow(UnauthorizedException);

      expect(authSessionService.validateRefreshSession).not.toHaveBeenCalled();
      expect(authTokenService.issueTokens).not.toHaveBeenCalled();
    });

    it("should strip password_hash before passing user to issueTokens", async () => {
      const user = createUserEntity({ password_must_change: false });
      usersService.findOneById.mockResolvedValue(user);
      authTokenService.issueTokens.mockResolvedValue({
        access_token: "access",
        refresh_token: "refresh",
        password_change_required: false,
      });

      await service.refreshTokens(user.id, "refresh", "session-id");

      const issueArg = authTokenService.issueTokens.mock.calls[0][0];
      expect(issueArg).not.toHaveProperty("password_hash");
    });

    it("should propagate validateRefreshSession errors", async () => {
      const user = createUserEntity({ password_must_change: false });
      usersService.findOneById.mockResolvedValue(user);
      authSessionService.validateRefreshSession.mockRejectedValueOnce(
        new UnauthorizedException("Session invalid or expired"),
      );

      await expect(
        service.refreshTokens(user.id, "old-refresh", "session-id"),
      ).rejects.toThrow("Session invalid or expired");

      expect(authTokenService.issueTokens).not.toHaveBeenCalled();
    });
  });

  describe("logout", () => {
    it("revoke specific session when sessionId is provided", async () => {
      await service.logout("user-1", "session-1");

      expect(authSessionService.revokeSession).toHaveBeenCalledWith(
        "session-1",
      );
      expect(authSessionService.revokeAllUserSessions).not.toHaveBeenCalled();
    });

    it("revoke all sessions when sessionId is not provided", async () => {
      await service.logout("user-1");

      expect(authSessionService.revokeAllUserSessions).toHaveBeenCalledWith(
        "user-1",
      );
      expect(authSessionService.revokeSession).not.toHaveBeenCalled();
    });

    it("should propagate revokeSession errors", async () => {
      authSessionService.revokeSession.mockRejectedValueOnce(
        new Error("Revoke failed"),
      );

      await expect(service.logout("user-1", "session-1")).rejects.toThrow(
        "Revoke failed",
      );
    });

    it("should propagate revokeAllUserSessions errors", async () => {
      authSessionService.revokeAllUserSessions.mockRejectedValueOnce(
        new Error("Bulk revoke failed"),
      );

      await expect(service.logout("user-1")).rejects.toThrow(
        "Bulk revoke failed",
      );
    });

    it("should call revokeSession with sessionId, not userId", async () => {
      await service.logout("user-1", "session-abc");

      expect(authSessionService.revokeSession).toHaveBeenCalledWith(
        "session-abc",
      );
      expect(authSessionService.revokeSession).not.toHaveBeenCalledWith(
        "user-1",
      );
    });
  });

  describe("cookie helpers", () => {
    it("setRefreshTokenCookie sets cookie with expected options", () => {
      const res = { cookie: jest.fn() } as any;

      service.setRefreshTokenCookie(res, "refresh-token");

      expect(res.cookie).toHaveBeenCalledWith(
        AUTH_CONSTANTS.COOKIE_NAME,
        "refresh-token",
        expect.objectContaining({
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: AUTH_CONSTANTS.COOKIE_PATH,
        }),
      );
    });

    it("clearRefreshTokenCookie clears cookie with matching options", () => {
      const res = { clearCookie: jest.fn() } as any;

      service.clearRefreshTokenCookie(res);

      expect(res.clearCookie).toHaveBeenCalledWith(
        AUTH_CONSTANTS.COOKIE_NAME,
        expect.objectContaining({
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: AUTH_CONSTANTS.COOKIE_PATH,
        }),
      );
    });

    it("uses secure cookies in production", () => {
      configService.get.mockImplementation((key: string) => {
        if (key === "NODE_ENV") return "production";
        return null;
      });
      const res = { cookie: jest.fn() } as any;

      service.setRefreshTokenCookie(res, "refresh-token");

      expect(res.cookie).toHaveBeenCalledWith(
        AUTH_CONSTANTS.COOKIE_NAME,
        "refresh-token",
        expect.objectContaining({ secure: true }),
      );
    });

    it("keeps access token expiry constant unchanged", () => {
      expect(AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY).toBe("15m");
    });

    it("keeps refresh token expiry constant unchanged", () => {
      expect(AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY).toBe("7d");
    });

    it("keeps refresh token cookie max age constant unchanged", () => {
      expect(AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS).toBe(
        7 * 24 * 60 * 60 * 1000,
      );
    });

    it("keeps refresh token cookie path constant unchanged", () => {
      expect(AUTH_CONSTANTS.COOKIE_PATH).toBe("/api/v1/auth");
    });

    it("keeps refresh token cookie name constant unchanged", () => {
      expect(AUTH_CONSTANTS.COOKIE_NAME).toBe("refresh_token");
    });
  });
});
