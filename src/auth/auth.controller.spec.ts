import { Test, TestingModule } from "@nestjs/testing";
import { AuthController } from "@/auth/auth.controller";
import { AuthService } from "@/auth/auth.service";
import { Role, UserStatus } from "@/generated/prisma/client";
import { Request, Response } from "express";

describe("AuthController", () => {
  let controller: AuthController;
  let authService: AuthService;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  const mockUser = {
    id: "user-123",
    name: "Test Admin",
    email: "test@example.com",
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    password_must_change: false,
  };

  const mockTokens = {
    access_token: "access_token_jwt",
    refresh_token: "refresh_token_jwt",
    password_change_required: false,
  };

  const mockTokensWithPasswordChange = {
    access_token: "access_token_jwt_temp",
    refresh_token: undefined,
    password_change_required: true,
  };

  beforeEach(async () => {
    // Mock AuthService
    const authServiceMock = {
      login: jest.fn().mockResolvedValue(mockTokens),
      signup: jest.fn().mockResolvedValue(mockTokens),
      refreshTokens: jest.fn().mockResolvedValue(mockTokens),
      logout: jest.fn().mockResolvedValue(undefined),
      setRefreshTokenCookie: jest.fn(),
      clearRefreshTokenCookie: jest.fn(),
      validateUser: jest.fn(),
      updateUserStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);

    // Mock request and response
    mockRequest = {
      user: mockUser,
    } as Partial<Request>;

    mockResponse = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as Partial<Response>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    it("should return access token and password_change_required: false when login is successful without password change requirement", async () => {
      const result = await controller.login(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
      expect(authService.login).toHaveBeenCalledWith(mockUser);
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
        mockTokens.refresh_token,
      );
    });

    it("should return access token and password_change_required: true when login requires password change", async () => {
      (authService.login as jest.Mock).mockResolvedValueOnce(
        mockTokensWithPasswordChange,
      );

      const result = await controller.login(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(result).toEqual({
        access_token: mockTokensWithPasswordChange.access_token,
        password_change_required: true,
      });
      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
    });

    it("should clear refresh token cookie when no refresh token is provided", async () => {
      (authService.login as jest.Mock).mockResolvedValueOnce({
        access_token: "token",
        refresh_token: null,
        password_change_required: false,
      });

      await controller.login(mockRequest as Request, mockResponse as Response);

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
    });
  });

  describe("signup", () => {
    it("should return tokens and set refresh cookie on successful signup", async () => {
      const signupPayload = {
        name: "New User",
        email: "new@example.com",
        password: "Password123",
        role: Role.ADMIN,
        office: "IT Office",
        position: "Manager",
      };

      const result = await controller.signup(
        signupPayload,
        mockResponse as Response,
      );

      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
      expect(authService.signup).toHaveBeenCalledWith(
        signupPayload.name,
        signupPayload.email,
        signupPayload.password,
        signupPayload.role,
        signupPayload.office,
        signupPayload.position,
      );
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
        mockTokens.refresh_token,
      );
    });

    it("should clear refresh cookie when signup requires password change", async () => {
      (authService.signup as jest.Mock).mockResolvedValueOnce(
        mockTokensWithPasswordChange,
      );

      const signupPayload = {
        name: "New User",
        email: "new@example.com",
        password: "Password123",
        role: Role.ADMIN,
        office: "IT Office",
        position: "Manager",
      };

      await controller.signup(signupPayload, mockResponse as Response);

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
    });
  });

  describe("refresh", () => {
    it("should refresh tokens successfully and set new refresh cookie", async () => {
      const refreshPayload = {
        sub: "user-123",
        refreshToken: "old_refresh_token",
      };

      mockRequest.user = refreshPayload;

      const result = await controller.refresh(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
      expect(authService.refreshTokens).toHaveBeenCalledWith(
        refreshPayload.sub,
        refreshPayload.refreshToken,
      );
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
        mockTokens.refresh_token,
      );
    });

    it("should clear refresh cookie when refresh requires password change", async () => {
      (authService.refreshTokens as jest.Mock).mockResolvedValueOnce(
        mockTokensWithPasswordChange,
      );

      const refreshPayload = {
        sub: "user-123",
        refreshToken: "old_refresh_token",
      };

      mockRequest.user = refreshPayload;

      await controller.refresh(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
    });
  });

  describe("logout", () => {
    it("should logout user and clear refresh cookie", async () => {
      const result = await controller.logout(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.logout).toHaveBeenCalledWith(mockUser.id);
      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
      expect(result).toEqual({ message: "Logged out successfully" });
    });
  });

  describe("getProfile", () => {
    it("should return user profile from request", () => {
      mockRequest.user = mockUser;

      const result = controller.getProfile(mockRequest as Request);

      expect(result).toEqual(mockUser);
    });

    it("should return profile with all user fields", () => {
      const detailedUser = {
        id: "user-456",
        name: "John Doe",
        email: "john@example.com",
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        password_must_change: false,
        office: "R&D Office",
        position: "Senior Scientist",
      };

      mockRequest.user = detailedUser;

      const result = controller.getProfile(mockRequest as Request);

      expect(result).toEqual(detailedUser);
      expect(result.id).toBe(detailedUser.id);
      expect(result.email).toBe(detailedUser.email);
      expect(result.role).toBe(Role.EVALUATOR);
    });
  });

  describe("edge cases", () => {
    it("should handle null refresh token during login", async () => {
      (authService.login as jest.Mock).mockResolvedValueOnce({
        access_token: "token",
        refresh_token: null,
        password_change_required: false,
      });

      await controller.login(mockRequest as Request, mockResponse as Response);

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalled();
      expect(authService.setRefreshTokenCookie).not.toHaveBeenCalled();
    });

    it("should handle undefined refresh token during signup", async () => {
      (authService.signup as jest.Mock).mockResolvedValueOnce({
        access_token: "token",
        refresh_token: undefined,
        password_change_required: false,
      });

      const signupPayload = {
        name: "User",
        email: "user@example.com",
        password: "Pass123",
        role: Role.ADMIN,
        office: "Office",
        position: "Position",
      };

      await controller.signup(signupPayload, mockResponse as Response);

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalled();
    });
  });
});
