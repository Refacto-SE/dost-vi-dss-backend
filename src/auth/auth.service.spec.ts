import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "@/auth/auth.service";
import { UsersService } from "@/users/users.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { SystemConfigService } from "@/system-config/system-config.service";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { PrismaService } from "@/prisma/prisma.service";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";
import { AuthTokenService } from "@/auth/services/auth-token.service";
import { AuthSessionService } from "@/auth/services/auth-session.service";
import { UserSessionRepository } from "@/auth/repositories/user-session.repository";

describe("AuthService", () => {
  let service: AuthService;
  let jwtService: { signAsync: jest.Mock };
  let systemConfigService: { getSystemConfig: jest.Mock };
  let usersService: {
    findOneByEmail: jest.Mock;
    findOneById: jest.Mock;
    createUser: jest.Mock;
    update: jest.Mock;
  };
  let prismaService: {
    userSession: {
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      findFirst: jest.Mock;
    };
  };

  beforeEach(async () => {
    jwtService = {
      signAsync: jest.fn(),
    };

    usersService = {
      findOneByEmail: jest.fn(),
      findOneById: jest.fn(),
      createUser: jest.fn(),
      update: jest.fn(),
    };

    systemConfigService = {
      getSystemConfig: jest
        .fn()
        .mockResolvedValue({ id: 1, sessionTimeoutMinutes: 60 }),
    };

    prismaService = {
      userSession: {
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        findFirst: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        AuthTokenService,
        AuthSessionService,
        UserSessionRepository,
        {
          provide: UsersService,
          useValue: usersService,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === "JWT_ACCESS_SECRET") return "test-access-secret";
              if (key === "JWT_REFRESH_SECRET") return "test-refresh-secret";
              return null;
            }),
            getOrThrow: jest.fn((key: string) => {
              if (key === "JWT_ACCESS_SECRET") return "test-access-secret";
              if (key === "JWT_REFRESH_SECRET") return "test-refresh-secret";
              throw new Error(`Missing key: ${key}`);
            }),
          },
        },
        {
          provide: SystemConfigService,
          useValue: systemConfigService,
        },
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("uses fixed access token expiry constant", async () => {
    jwtService.signAsync.mockResolvedValue("mock-access-token");

    const user = {
      id: "user-1",
      name: "Jane Doe",
      email: "jane@example.com",
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      is_first_login: false,
      office: "HQ",
      position: "Manager",
      created_at: new Date(),
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    };

    const result = await service.issueAccessTokenOnly(user);

    expect(result).toEqual({
      access_token: "mock-access-token",
      password_change_required: false,
    });
    expect(systemConfigService.getSystemConfig).not.toHaveBeenCalled();
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: "user-1",
        email: "jane@example.com",
      }),
      expect.objectContaining({
        expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
      }),
    );
  });

  it("uses fixed refresh token expiry constant", async () => {
    jwtService.signAsync
      .mockResolvedValueOnce("mock-access-token")
      .mockResolvedValueOnce("mock-refresh-token");

    const user = {
      id: "user-2",
      name: "John Doe",
      email: "john@example.com",
      role: Role.EVALUATOR,
      status: UserStatus.ACTIVE,
      is_first_login: false,
      office: "Field",
      position: "Evaluator",
      created_at: new Date(),
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    };

    await service.login(user);

    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      1,
      expect.any(Object),
      expect.objectContaining({
        expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_EXPIRY,
      }),
    );
    expect(jwtService.signAsync).toHaveBeenNthCalledWith(
      2,
      expect.any(Object),
      expect.objectContaining({
        expiresIn: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY,
      }),
    );
    expect(usersService.update).not.toHaveBeenCalled();
    expect(prismaService.userSession.create).toHaveBeenCalled();
  });

  it("rejects refresh when session is idle beyond configured timeout", async () => {
    usersService.findOneById.mockResolvedValue({
      id: "user-3",
      name: "Idle User",
      email: "idle@example.com",
      role: Role.EVALUATOR,
      status: UserStatus.ACTIVE,
      is_first_login: false,
      office: "Field",
      position: "Evaluator",
      created_at: new Date(),
      password_must_change: false,
      password_change_deadline_at: null,
      temporary_password_issued_at: null,
    });

    systemConfigService.getSystemConfig.mockResolvedValue({
      id: 1,
      sessionTimeoutMinutes: 30,
    });

    prismaService.userSession.findFirst.mockResolvedValue({
      id: "session-1",
      user_id: "user-3",
      refresh_token_hash: "hashed-token",
      last_activity_at: new Date(Date.now() - 31 * 60 * 1000),
      expires_at: new Date(Date.now() + 60 * 60 * 1000),
      revoked_at: null,
    });

    await expect(
      service.refreshTokens("user-3", "raw-token", "session-1"),
    ).rejects.toThrow("Session expired due to inactivity");

    expect(prismaService.userSession.updateMany).toHaveBeenCalledWith({
      where: { id: "session-1", revoked_at: null },
      data: { revoked_at: expect.any(Date) },
    });
  });
});
