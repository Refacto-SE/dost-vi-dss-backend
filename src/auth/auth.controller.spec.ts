import { Test, TestingModule } from "@nestjs/testing";
import { UnauthorizedException } from "@nestjs/common";
import { AuthController } from "@/auth/auth.controller";
import { AuthService } from "@/auth/auth.service";
import { Role, UserStatus } from "@/generated/prisma/client";
import { Request, Response } from "express";

describe("AuthController", () => {
  interface AuthRequest extends Request {
    user: any;
  }

  let controller: AuthController;
  let authService: {
    login: jest.Mock;
    signup: jest.Mock;
    refreshTokens: jest.Mock;
    logout: jest.Mock;
    setRefreshTokenCookie: jest.Mock;
    clearRefreshTokenCookie: jest.Mock;
    getSessionTimeoutConfig: jest.Mock;
  };
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  const mockUser = {
    id: "user-123",
    name: "Test Admin",
    email: "test@example.com",
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    is_first_login: false,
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

  const mockSessionConfig = {
    id: 1,
    sessionTimeoutMinutes: 30,
  };

  beforeEach(async () => {
    authService = {
      login: jest.fn().mockResolvedValue(mockTokens),
      signup: jest.fn().mockResolvedValue(mockTokens),
      refreshTokens: jest.fn().mockResolvedValue(mockTokens),
      logout: jest.fn().mockResolvedValue(undefined),
      setRefreshTokenCookie: jest.fn(),
      clearRefreshTokenCookie: jest.fn(),
      getSessionTimeoutConfig: jest.fn().mockResolvedValue(mockSessionConfig),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);

    mockRequest = {
      user: mockUser,
    } as Partial<AuthRequest>;

    mockResponse = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as Partial<Response>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    it("returns access token and sets refresh cookie on successful login", async () => {
      const result = await controller.login(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.login).toHaveBeenCalledWith(mockUser);
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledTimes(1);
      expect(authService.clearRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
    });

    it("clears the refresh cookie when no refresh token is returned", async () => {
      authService.login.mockResolvedValueOnce({
        access_token: "token",
        refresh_token: undefined,
        password_change_required: true,
      });

      const result = await controller.login(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
      expect(authService.setRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: "token",
        password_change_required: true,
      });
    });

    it("propagates login errors", async () => {
      authService.login.mockRejectedValueOnce(new Error("Invalid credentials"));

      await expect(
        controller.login(mockRequest as Request, mockResponse as Response),
      ).rejects.toThrow("Invalid credentials");

      expect(authService.setRefreshTokenCookie).not.toHaveBeenCalled();
      expect(authService.clearRefreshTokenCookie).not.toHaveBeenCalled();
    });
  });

  describe("signup", () => {
    it("returns access token and sets refresh cookie on successful signup", async () => {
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

      expect(authService.signup).toHaveBeenCalledWith(
        signupPayload.name,
        signupPayload.email,
        signupPayload.password,
        signupPayload.role,
        signupPayload.office,
        signupPayload.position,
      );
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledTimes(1);
      expect(authService.clearRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
    });

    it("clears the refresh cookie when signup returns no refresh token", async () => {
      authService.signup.mockResolvedValueOnce(mockTokensWithPasswordChange);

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

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
      expect(authService.setRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: mockTokensWithPasswordChange.access_token,
        password_change_required: true,
      });
    });
  });

  describe("refresh", () => {
    it("refreshes tokens and sets a new refresh cookie", async () => {
      const refreshPayload = {
        sub: "user-123",
        refreshToken: "old_refresh_token",
        sid: "session-1",
      };

      mockRequest.user = refreshPayload;

      const result = await controller.refresh(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.refreshTokens).toHaveBeenCalledWith(
        refreshPayload.sub,
        refreshPayload.refreshToken,
        refreshPayload.sid,
      );
      expect(authService.setRefreshTokenCookie).toHaveBeenCalledTimes(1);
      expect(authService.clearRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: mockTokens.access_token,
        password_change_required: false,
      });
    });

    it("clears the refresh cookie when refresh returns no refresh token", async () => {
      authService.refreshTokens.mockResolvedValueOnce(
        mockTokensWithPasswordChange,
      );

      const refreshPayload = {
        sub: "user-123",
        refreshToken: "old_refresh_token",
      };

      mockRequest.user = refreshPayload;

      const result = await controller.refresh(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
      expect(authService.setRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: mockTokensWithPasswordChange.access_token,
        password_change_required: true,
      });
    });

    it("throws Access Denied when req.user has no refresh token", async () => {
      mockRequest.user = {
        sub: "user-123",
      };

      await expect(
        controller.refresh(mockRequest as Request, mockResponse as Response),
      ).rejects.toThrow(new UnauthorizedException("Access Denied"));

      expect(authService.refreshTokens).not.toHaveBeenCalled();
    });

    it("propagates refresh errors", async () => {
      const refreshPayload = {
        sub: "user-123",
        refreshToken: "invalid_token",
      };

      mockRequest.user = refreshPayload;

      authService.refreshTokens.mockRejectedValueOnce(
        new Error("Invalid refresh token"),
      );

      await expect(
        controller.refresh(mockRequest as Request, mockResponse as Response),
      ).rejects.toThrow("Invalid refresh token");
    });
  });

  describe("logout", () => {
    it("logs out the user, clears the cookie, and returns the success message", async () => {
      const result = await controller.logout(
        mockRequest as Request,
        mockResponse as Response,
      );

      expect(authService.logout).toHaveBeenCalledWith(mockUser.id, undefined);
      expect(authService.logout).toHaveBeenCalledTimes(1);
      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
      expect(result).toEqual({ message: "Logged out successfully" });
    });

    it("passes the session id to logout when available", async () => {
      mockRequest.user = { ...mockUser, sid: "session-1" };

      await controller.logout(mockRequest as Request, mockResponse as Response);

      expect(authService.logout).toHaveBeenCalledWith(mockUser.id, "session-1");
      expect(authService.clearRefreshTokenCookie).toHaveBeenCalledWith(
        mockResponse,
      );
    });

    it("throws when req.user is undefined", async () => {
      mockRequest.user = undefined;

      await expect(
        controller.logout(mockRequest as Request, mockResponse as Response),
      ).rejects.toThrow();

      expect(authService.logout).not.toHaveBeenCalled();
      expect(authService.clearRefreshTokenCookie).not.toHaveBeenCalled();
    });
  });

  describe("getProfile", () => {
    it("returns the profile with session timeout minutes", async () => {
      mockRequest.user = mockUser;

      const result = await controller.getProfile(mockRequest as Request);

      expect(authService.getSessionTimeoutConfig).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        ...mockUser,
        sessionTimeoutMinutes: mockSessionConfig.sessionTimeoutMinutes,
      });
    });

    it("returns the current user fields from the request", async () => {
      const detailedUser = {
        id: "user-456",
        name: "John Doe",
        email: "john@example.com",
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        is_first_login: true,
        password_must_change: false,
      };

      mockRequest.user = detailedUser;

      const result = await controller.getProfile(mockRequest as Request);

      expect(result).toEqual({
        ...detailedUser,
        sessionTimeoutMinutes: mockSessionConfig.sessionTimeoutMinutes,
      });
      expect(result.id).toBe(detailedUser.id);
      expect(result.email).toBe(detailedUser.email);
      expect(result.role).toBe(Role.EVALUATOR);
    });
  });
});
