import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "@/auth/auth.service";
import { UsersService } from "@/users/users.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UnauthorizedException } from "@nestjs/common";
import { User } from "@/generated/prisma/client";
import { mock, MockProxy } from "jest-mock-extended";
import { ROLES, USER_STATUS } from "@/common/constants";

// Mock bcrypt module
jest.mock("bcrypt");
import * as bcrypt from "bcrypt";

describe("AuthService", () => {
  let service: AuthService;
  let usersService: MockProxy<UsersService>;
  let jwtService: MockProxy<JwtService>;
  let configService: MockProxy<ConfigService>;

  const mockUser: User = {
    id: "user-123",
    name: "John Doe",
    email: "john@example.com",
    password_hash: "$2b$10$hashedPassword",
    role: ROLES.ADMIN,
    office: "Main Office",
    position: "Manager",
    status: USER_STATUS.ACTIVE,
    password_must_change: false,
    password_change_deadline_at: null,
    temporary_password_issued_at: null,
    refresh_token: null,
    created_at: new Date("2024-01-01"),
  };

  const mockTokens = {
    access_token: "mock.access.token",
    refresh_token: "mock.refresh.token",
  };

  beforeEach(async () => {
    // Create mocks
    usersService = mock<UsersService>();
    jwtService = mock<JwtService>();
    configService = mock<ConfigService>();

    // Setup default ConfigService behavior
    configService.getOrThrow.mockImplementation((key: string) => {
      if (key === "jwt.accessSecret") return "test-access-secret";
      if (key === "jwt.refreshSecret") return "test-refresh-secret";
      throw new Error(`Missing key: ${key}`);
    });

    configService.get.mockImplementation((key: string) => {
      if (key === "nodeEnv") return "development";
      return null;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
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
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("signup", () => {
    it("should create a new user and return tokens", async () => {
      // Arrange
      const name = "Jane Doe";
      const email = "jane@example.com";
      const password = "password123";
      const role = ROLES.EVALUATOR;
      const office = "Branch Office";
      const position = "Evaluator";

      usersService.createUser.mockResolvedValue(mockUser);
      jwtService.signAsync
        .mockResolvedValueOnce(mockTokens.access_token)
        .mockResolvedValueOnce(mockTokens.refresh_token);

      // Mock bcrypt.hash for updateRefreshToken
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-refresh-token");

      // Act
      const result = await service.signup(
        name,
        email,
        password,
        role,
        office,
        position,
      );

      // Assert
      expect(usersService.createUser).toHaveBeenCalledWith(
        name,
        email,
        password,
        role,
        office,
        position,
      );
      expect(result).toEqual(mockTokens);
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: "hashed-refresh-token",
      });
    });

    it("should propagate errors from createUser", async () => {
      // Arrange
      usersService.createUser.mockRejectedValue(
        new Error("Email already exists"),
      );

      // Act & Assert
      await expect(
        service.signup(
          "Jane Doe",
          "jane@example.com",
          "password123",
          ROLES.EVALUATOR,
          "Office",
          "Position",
        ),
      ).rejects.toThrow("Email already exists");
    });
  });

  describe("login", () => {
    it("should generate tokens and update refresh token", async () => {
      // Arrange
      const { password_hash: _password_hash, ...userWithoutPassword } =
        mockUser;
      jwtService.signAsync
        .mockResolvedValueOnce(mockTokens.access_token)
        .mockResolvedValueOnce(mockTokens.refresh_token);

      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-refresh-token");

      // Act
      const result = await service.login(userWithoutPassword);

      // Assert
      expect(jwtService.signAsync).toHaveBeenCalledTimes(2);
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          role: mockUser.role,
        },
        {
          secret: "test-access-secret",
          expiresIn: "15m",
        },
      );
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: mockUser.id,
          email: mockUser.email,
          name: mockUser.name,
          role: mockUser.role,
        },
        {
          secret: "test-refresh-secret",
          expiresIn: "7d",
        },
      );
      expect(result).toEqual(mockTokens);
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: "hashed-refresh-token",
      });
    });
  });

  describe("validateUser", () => {
    it("should validate user with correct credentials", async () => {
      // Arrange
      const authPayload = {
        email: "john@example.com",
        password: "password123",
      };
      usersService.findOneByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act
      const result = await service.validateUser(authPayload);

      // Assert
      expect(usersService.findOneByEmail).toHaveBeenCalledWith(
        authPayload.email,
      );
      expect(bcrypt.compare).toHaveBeenCalledWith(
        authPayload.password,
        mockUser.password_hash,
      );
      expect(result).toEqual({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        role: mockUser.role,
        office: mockUser.office,
        position: mockUser.position,
        status: mockUser.status,
        password_must_change: mockUser.password_must_change,
        password_change_deadline_at: mockUser.password_change_deadline_at,
        temporary_password_issued_at: mockUser.temporary_password_issued_at,
        refresh_token: mockUser.refresh_token,
        created_at: mockUser.created_at,
      });
    });

    it("should throw UnauthorizedException if user not found", async () => {
      // Arrange
      const authPayload = {
        email: "nonexistent@example.com",
        password: "password123",
      };
      usersService.findOneByEmail.mockResolvedValue(null);

      // Act & Assert
      await expect(service.validateUser(authPayload)).rejects.toThrow(
        new UnauthorizedException("Invalid credentials"),
      );
    });

    it("should throw UnauthorizedException if password is incorrect", async () => {
      // Arrange
      const authPayload = {
        email: "john@example.com",
        password: "wrongpassword",
      };
      usersService.findOneByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act & Assert
      await expect(service.validateUser(authPayload)).rejects.toThrow(
        new UnauthorizedException("Invalid credentials"),
      );
    });

    it("should throw UnauthorizedException if user status is EXPIRED", async () => {
      // Arrange
      const expiredUser = { ...mockUser, status: USER_STATUS.EXPIRED };
      const authPayload = {
        email: "john@example.com",
        password: "password123",
      };
      usersService.findOneByEmail.mockResolvedValue(expiredUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act & Assert
      await expect(service.validateUser(authPayload)).rejects.toThrow(
        new UnauthorizedException(
          "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
        ),
      );
    });

    it("should expire user if password change deadline has passed", async () => {
      // Arrange
      const pastDate = new Date("2024-01-01");
      const userWithExpiredDeadline = {
        ...mockUser,
        password_must_change: true,
        password_change_deadline_at: pastDate,
      };
      const authPayload = {
        email: "john@example.com",
        password: "password123",
      };

      // Mock current date to be after the deadline
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2024-01-15"));

      usersService.findOneByEmail.mockResolvedValue(userWithExpiredDeadline);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act & Assert
      await expect(service.validateUser(authPayload)).rejects.toThrow(
        new UnauthorizedException(
          "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
        ),
      );

      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        mockUser.id,
        USER_STATUS.EXPIRED,
      );
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: null,
      });

      jest.useRealTimers();
    });
  });

  describe("refreshTokens", () => {
    const refreshToken = "valid.refresh.token";
    const hashedRefreshToken = "$2b$10$hashedRefreshToken";

    it("should refresh tokens successfully with valid refresh token", async () => {
      // Arrange
      const userWithRefreshToken = {
        ...mockUser,
        refresh_token: hashedRefreshToken,
      };
      usersService.findOneById.mockResolvedValue(userWithRefreshToken);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue("new-hashed-refresh-token");
      jwtService.signAsync
        .mockResolvedValueOnce(mockTokens.access_token)
        .mockResolvedValueOnce(mockTokens.refresh_token);

      // Act
      const result = await service.refreshTokens(mockUser.id, refreshToken);

      // Assert
      expect(usersService.findOneById).toHaveBeenCalledWith(mockUser.id);
      expect(bcrypt.compare).toHaveBeenCalledWith(
        refreshToken,
        hashedRefreshToken,
      );
      expect(result).toEqual(mockTokens);
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: "new-hashed-refresh-token",
      });
    });

    it("should throw UnauthorizedException if user not found", async () => {
      // Arrange
      usersService.findOneById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("should throw UnauthorizedException if user has no refresh token", async () => {
      // Arrange
      const userWithoutRefreshToken = { ...mockUser, refresh_token: null };
      usersService.findOneById.mockResolvedValue(userWithoutRefreshToken);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("should throw UnauthorizedException if user status is EXPIRED", async () => {
      // Arrange
      const expiredUser = {
        ...mockUser,
        status: USER_STATUS.EXPIRED,
        refresh_token: hashedRefreshToken,
      };
      usersService.findOneById.mockResolvedValue(expiredUser);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(
        new UnauthorizedException(
          "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
        ),
      );

      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: null,
      });
    });

    it("should throw UnauthorizedException if user status is DEACTIVATED", async () => {
      // Arrange
      const deactivatedUser = {
        ...mockUser,
        status: USER_STATUS.DEACTIVATED,
        refresh_token: hashedRefreshToken,
      };
      usersService.findOneById.mockResolvedValue(deactivatedUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(
        new UnauthorizedException(
          "Your account has been deactivated. Please contact admin.",
        ),
      );
    });

    it("should throw UnauthorizedException if refresh token does not match", async () => {
      // Arrange
      const userWithRefreshToken = {
        ...mockUser,
        refresh_token: hashedRefreshToken,
      };
      usersService.findOneById.mockResolvedValue(userWithRefreshToken);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));
    });

    it("should expire user if password change deadline has passed", async () => {
      // Arrange
      const pastDate = new Date("2024-01-01");
      const userWithExpiredDeadline = {
        ...mockUser,
        password_must_change: true,
        password_change_deadline_at: pastDate,
        refresh_token: hashedRefreshToken,
      };

      // Mock current date to be after the deadline
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2024-01-15"));

      usersService.findOneById.mockResolvedValue(userWithExpiredDeadline);

      // Act & Assert
      await expect(
        service.refreshTokens(mockUser.id, refreshToken),
      ).rejects.toThrow(
        new UnauthorizedException(
          "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
        ),
      );

      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        mockUser.id,
        USER_STATUS.EXPIRED,
      );
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: null,
      });

      jest.useRealTimers();
    });
  });

  describe("logout", () => {
    it("should clear refresh token from user", async () => {
      // Act
      await service.logout(mockUser.id);

      // Assert
      expect(usersService.update).toHaveBeenCalledWith(mockUser.id, {
        refresh_token: null,
      });
    });
  });

  describe("updateUserStatus", () => {
    it("should update user status", async () => {
      // Act
      await service.updateUserStatus(mockUser.id, USER_STATUS.DEACTIVATED);

      // Assert
      expect(usersService.updateUserStatus).toHaveBeenCalledWith(
        mockUser.id,
        USER_STATUS.DEACTIVATED,
      );
    });
  });

  describe("setRefreshTokenCookie", () => {
    it("should set refresh token as HttpOnly cookie in development", () => {
      // Arrange
      const res = {
        cookie: jest.fn(),
      } as any;
      const refreshToken = "test.refresh.token";

      configService.get.mockReturnValue("development");

      // Act
      service.setRefreshTokenCookie(res, refreshToken);

      // Assert
      expect(res.cookie).toHaveBeenCalledWith("refresh_token", refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/v1/auth",
      });
    });

    it("should set refresh token as HttpOnly cookie in production with secure flag", () => {
      // Arrange
      const res = {
        cookie: jest.fn(),
      } as any;
      const refreshToken = "test.refresh.token";

      configService.get.mockReturnValue("production");

      // Act
      service.setRefreshTokenCookie(res, refreshToken);

      // Assert
      expect(res.cookie).toHaveBeenCalledWith("refresh_token", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/v1/auth",
      });
    });
  });

  describe("clearRefreshTokenCookie", () => {
    it("should clear refresh token cookie", () => {
      // Arrange
      const res = {
        clearCookie: jest.fn(),
      } as any;

      configService.get.mockReturnValue("development");

      // Act
      service.clearRefreshTokenCookie(res);

      // Assert
      expect(res.clearCookie).toHaveBeenCalledWith("refresh_token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        path: "/api/v1/auth",
      });
    });
  });
});
