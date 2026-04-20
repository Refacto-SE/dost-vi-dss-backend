import { Test, TestingModule } from "@nestjs/testing";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { AuthTokenService } from "@/auth/services/auth-token.service";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { User } from "@/generated/prisma/client";

describe("AuthTokenService", () => {
  let service: AuthTokenService;
  let jwtService: { signAsync: jest.Mock };
  let configService: { getOrThrow: jest.Mock };

  const createUser = (
    overrides: Partial<Omit<User, "password_hash">> = {},
  ) => ({
    id: "user-1",
    name: "Test User",
    email: "test@example.com",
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
    jwtService = {
      signAsync: jest.fn(),
    };

    configService = {
      getOrThrow: jest.fn((key: string) => {
        if (key === "JWT_ACCESS_SECRET") return "access-secret";
        if (key === "JWT_REFRESH_SECRET") return "refresh-secret";
        throw new Error(`Missing key: ${key}`);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthTokenService,
        {
          provide: JwtService,
          useValue: jwtService,
        },
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<AuthTokenService>(AuthTokenService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("issues access and refresh token by default", async () => {
    const user = createUser();
    jwtService.signAsync
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    const result = await service.issueTokens(user as any);

    expect(result).toEqual({
      access_token: "access-token",
      refresh_token: "refresh-token",
      password_change_required: false,
    });
    expect(jwtService.signAsync).toHaveBeenCalledTimes(2);
  });

  it("uses configured secrets and expiry constants", async () => {
    const user = createUser();
    jwtService.signAsync
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    await service.issueTokens(user as any);

    expect(configService.getOrThrow).toHaveBeenCalledWith("JWT_ACCESS_SECRET");
    expect(configService.getOrThrow).toHaveBeenCalledWith("JWT_REFRESH_SECRET");

    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      1,
      expect.any(Object),
      expect.objectContaining({
        secret: "access-secret",
        expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
      }),
    );

    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      2,
      expect.any(Object),
      expect.objectContaining({
        secret: "refresh-secret",
        expiresIn: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY,
      }),
    );
  });

  it("does not issue refresh token when includeRefreshToken is false", async () => {
    const user = createUser();
    jwtService.signAsync.mockResolvedValueOnce("access-only-token");

    const result = await service.issueTokens(user as any, {
      includeRefreshToken: false,
    });

    expect(result).toEqual({
      access_token: "access-only-token",
      refresh_token: undefined,
      password_change_required: false,
    });
    expect(jwtService.signAsync).toHaveBeenCalledTimes(1);
  });

  it("sets full_access scope for regular users", async () => {
    const user = createUser({ password_must_change: false });
    jwtService.signAsync
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    await service.issueTokens(user as any, { sessionId: "session-1" });

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        token_scope: "full_access",
        sid: "session-1",
      }),
      expect.any(Object),
    );
  });

  it("sets password_change_only scope and password_change_required for temp-password users", async () => {
    const user = createUser({ password_must_change: true });
    jwtService.signAsync
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    const result = await service.issueTokens(user as any);

    expect(result.password_change_required).toBe(true);
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        token_scope: "password_change_only",
      }),
      expect.any(Object),
    );
  });

  it("does not include sid claim when sessionId is not provided", async () => {
    const user = createUser();
    jwtService.signAsync
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    await service.issueTokens(user as any);

    const payload = jwtService.signAsync.mock.calls[0][0];
    expect(payload.sid).toBeUndefined();
  });
});
