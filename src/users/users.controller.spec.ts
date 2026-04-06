import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "@/users/users.controller";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";
import { Request } from "express";

describe("UsersController", () => {
  let controller: UsersController;
  let service: UsersService;

  const mockSummary = {
    total_users: 10,
    total_administrators: 3,
    total_evaluators: 7,
    total_evaluations: 15,
  };

  const mockUsers = [
    {
      id: "1",
      name: "Admin",
      email: "admin@test.com",
      role: "ADMIN",
      status: "ACTIVE",
      evaluation_count: 0,
    },
    {
      id: "2",
      name: "Evaluator",
      email: "eval@test.com",
      role: "EVALUATOR",
      status: "ACTIVE",
      evaluation_count: 5,
    },
  ];

  const mockPaginatedUsers = {
    data: mockUsers,
    meta: {
      page: 1,
      limit: 10,
      itemCount: 2,
      totalCount: 2,
      pageCount: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    },
  };

  const mockUsersService = {
    getUsersSummary: jest.fn().mockResolvedValue(mockSummary),
    getAllUsers: jest.fn().mockResolvedValue(mockPaginatedUsers),
    changePassword: jest.fn().mockResolvedValue(undefined),
    findOneById: jest.fn().mockResolvedValue({
      id: "1",
      name: "Admin",
      email: "admin@test.com",
      role: "ADMIN",
      status: "ACTIVE",
      password_must_change: false,
    }),
    completeTour: jest.fn().mockResolvedValue(undefined),
  };

  const mockAuthService = {
    login: jest.fn(),
    issueAccessTokenOnly: jest.fn().mockResolvedValue({
      access_token: "new-access-token",
      password_change_required: false,
    }),
    setRefreshTokenCookie: jest.fn(),
    clearRefreshTokenCookie: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: mockUsersService },
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return users summary", async () => {
    const result = await controller.getUsersSummary();

    expect(service.getUsersSummary).toHaveBeenCalled();

    expect(result).toEqual(mockSummary);
  });

  it("should return all users with evaluation_count", async () => {
    const result = await controller.getAllUsers({
      page: 1,
      limit: 10,
      search: "admin",
    });

    expect(service.getAllUsers).toHaveBeenCalledWith(
      { page: 1, limit: 10 },
      "admin",
    );

    expect(result).toEqual(mockPaginatedUsers);
  });

  it("should not rotate refresh token on settings password change", async () => {
    mockUsersService.findOneById
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
        password_must_change: false,
      })
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
        password_must_change: false,
      });

    const req = {
      user: {
        id: "1",
        token_scope: "full_access",
      },
    } as unknown as Request;

    const result = await controller.changePassword(
      req,
      {
        current_password: "oldPass123",
        new_password: "newPass123",
      },
      {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as any,
    );

    expect(mockUsersService.changePassword).toHaveBeenCalledWith(
      "1",
      "oldPass123",
      "newPass123",
    );
    expect(mockAuthService.issueAccessTokenOnly).toHaveBeenCalled();
    expect(mockAuthService.login).not.toHaveBeenCalled();
    expect(mockAuthService.setRefreshTokenCookie).not.toHaveBeenCalled();
    expect(mockAuthService.clearRefreshTokenCookie).not.toHaveBeenCalled();
    expect(result).toEqual({
      access_token: "new-access-token",
      password_change_required: false,
    });
  });

  it("should issue full session via login on initial forced password change", async () => {
    mockUsersService.findOneById
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "PENDING",
        password_must_change: true,
      })
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
        password_must_change: false,
      });

    mockAuthService.login.mockResolvedValueOnce({
      access_token: "forced-change-access-token",
      refresh_token: "forced-change-refresh-token",
      password_change_required: false,
    });

    const req = {
      user: {
        id: "1",
        token_scope: "password_change_only",
      },
    } as unknown as Request;

    const res = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as any;

    const result = await controller.changePassword(
      req,
      {
        current_password: "tempPass123",
        new_password: "newSecurePass123",
      },
      res,
    );

    expect(mockUsersService.changePassword).toHaveBeenCalledWith(
      "1",
      "tempPass123",
      "newSecurePass123",
    );
    expect(mockAuthService.login).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "1",
        email: "admin@test.com",
        password_must_change: false,
      }),
    );
    expect(mockAuthService.issueAccessTokenOnly).not.toHaveBeenCalled();
    expect(mockAuthService.setRefreshTokenCookie).toHaveBeenCalledWith(
      res,
      "forced-change-refresh-token",
    );
    expect(mockAuthService.clearRefreshTokenCookie).not.toHaveBeenCalled();
    expect(result).toEqual({
      access_token: "forced-change-access-token",
      password_change_required: false,
    });
  });

  it("should not rotate refresh token with stale password_change_only token when DB says password already changed", async () => {
    mockUsersService.findOneById
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
        password_must_change: false,
      })
      .mockResolvedValueOnce({
        id: "1",
        name: "Admin",
        email: "admin@test.com",
        role: "ADMIN",
        status: "ACTIVE",
        password_must_change: false,
      });

    const req = {
      user: {
        id: "1",
        token_scope: "password_change_only",
      },
    } as unknown as Request;

    await controller.changePassword(
      req,
      {
        current_password: "oldPass123",
        new_password: "newPass123",
      },
      {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as any,
    );

    expect(mockAuthService.issueAccessTokenOnly).toHaveBeenCalled();
    expect(mockAuthService.login).not.toHaveBeenCalled();
    expect(mockAuthService.setRefreshTokenCookie).not.toHaveBeenCalled();
    expect(mockAuthService.clearRefreshTokenCookie).not.toHaveBeenCalled();
  });

  it("should complete tour for authenticated user", async () => {
    const req = {
      user: {
        id: "1",
      },
    } as unknown as Request;

    await controller.completeTour(req);

    expect(mockUsersService.completeTour).toHaveBeenCalledWith("1");
  });
});
