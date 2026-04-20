import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "@/users/users.controller";
import { UsersService } from "@/users/users.service";
import { AuthService } from "@/auth/auth.service";
import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { Request, Response } from "express";
import { Role, User, UserStatus } from "@/generated/prisma/client";
import { stat } from "fs";

describe("UsersController", () => {
  let controller: UsersController;
  let usersServiceMock: jest.Mocked<UsersService>;
  let authServiceMock: jest.Mocked<AuthService>;

  const mockFullUser: User = {
    id: "user-1",
    name: "John Admin",
    email: "John@mail.com",
    password_hash: "hashedpassword",
    role: "ADMIN",
    status: "ACTIVE",
    is_first_login: false,
    office: "Main Office",
    position: "Administrator",
    created_at: new Date(),
    password_must_change: false,
    password_change_deadline_at: null,
    temporary_password_issued_at: null,
  };

  const mockUser = {
    id: "user-1",
    name: "John Admin",
    email: "admin@test.com",
    role: "ADMIN",
    status: "ACTIVE",
    office: "Main Office",
    position: "Administrator",
    password_must_change: false,
  };

  const mockEvaluator = {
    id: "user-2",
    name: "Jane Evaluator",
    email: "evaluator@test.com",
    role: "EVALUATOR",
    status: "ACTIVE",
    office: "Evaluation Dept",
    position: "Evaluator",
    password_must_change: false,
  };

  const mockProfileInfo = {
    name: mockUser.name,
    email: mockUser.email,
    office: mockUser.office,
    position: mockUser.position,
    is_first_login: mockFullUser.is_first_login,
  };

  const mockSummary = {
    total_users: 10,
    total_administrators: 3,
    total_evaluators: 7,
    total_evaluations: 15,
  };

  const mockUsers = [mockUser, mockEvaluator];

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

  beforeEach(async () => {
    usersServiceMock = {
      getProfileInfo: jest.fn().mockResolvedValue(mockProfileInfo),
      changeProfileInfo: jest.fn().mockResolvedValue(mockUser),
      completeTour: jest.fn().mockResolvedValue(undefined),
      changePassword: jest.fn().mockResolvedValue(undefined),
      getUsersSummary: jest.fn().mockResolvedValue(mockSummary),
      getAllUsers: jest.fn().mockResolvedValue(mockPaginatedUsers),
      adminAddUser: jest.fn().mockResolvedValue(mockUser),
      updateUserStatus: jest.fn().mockResolvedValue(mockUser),
      removeUser: jest.fn().mockResolvedValue({ message: "User deleted" }),
      resendTempPassword: jest
        .fn()
        .mockResolvedValue({ message: "Password resent" }),
      findOneById: jest.fn().mockResolvedValue(mockUser),
      createUser: jest.fn(),
      expireOverduePendingUsers: jest.fn(),
    } as any;

    authServiceMock = {
      login: jest.fn(),
      issueAccessTokenOnly: jest.fn().mockResolvedValue({
        access_token: "new-access-token",
        password_change_required: false,
      }),
      setRefreshTokenCookie: jest.fn(),
      clearRefreshTokenCookie: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersServiceMock },
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // getProfileInfo endpoint tests
  describe("getProfileInfo", () => {
    it("should retrieve profile info for authenticated user", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      const result = await controller.getProfileInfo(req);

      expect(usersServiceMock.getProfileInfo).toHaveBeenCalledWith("user-1");
      expect(result).toEqual(mockProfileInfo);
    });

    it("should extract user id from req.user and not use hardcoded id", async () => {
      const req = { user: { id: "different-user-99" } } as unknown as Request;

      await controller.getProfileInfo(req);

      expect(usersServiceMock.getProfileInfo).toHaveBeenCalledWith(
        "different-user-99",
      );
      expect(usersServiceMock.getProfileInfo).not.toHaveBeenCalledWith(
        "user-1",
      );
    });

    it("should call getProfileInfo exactly once per request", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      await controller.getProfileInfo(req);

      expect(usersServiceMock.getProfileInfo).toHaveBeenCalledTimes(1);
    });

    it("should propagate getProfileInfo errors", async () => {
      usersServiceMock.getProfileInfo.mockRejectedValueOnce(
        new Error("Profile not found"),
      );
      const req = { user: { id: "user-1" } } as unknown as Request;

      await expect(controller.getProfileInfo(req)).rejects.toThrow(
        "Profile not found",
      );
    });
  });

  // changeProfileInfo endpoint tests
  describe("changeProfileInfo", () => {
    it("should change profile info for authenticated user", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      const dto = {
        new_name: "Updated Name",
        new_office: "New Office",
        new_position: "New Position",
      };

      usersServiceMock.changeProfileInfo.mockResolvedValue(undefined); // ✅ crucial

      const result = await controller.changeProfileInfo(req, dto);

      expect(usersServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-1",
        "Updated Name",
        "New Office",
        "New Position",
      );

      expect(result).toBeUndefined();
    });

    it("should change only name when other fields are undefined", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;
      const dto = {
        new_name: "Updated Name",
        new_office: undefined,
        new_position: undefined,
      };

      await controller.changeProfileInfo(req, dto);

      expect(usersServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-1",
        "Updated Name",
        undefined,
        undefined,
      );
    });

    it("should update office only when name and position are undefined", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;
      const dto = {
        new_name: undefined,
        new_office: "Region IX",
        new_position: undefined,
      };

      await controller.changeProfileInfo(req, dto);

      expect(usersServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-1",
        undefined,
        "Region IX",
        undefined,
      );
    });

    it("should update position only when name and office are undefined", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;
      const dto = {
        new_name: undefined,
        new_office: undefined,
        new_position: "Senior Evaluator",
      };

      await controller.changeProfileInfo(req, dto);

      expect(usersServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-1",
        undefined,
        undefined,
        "Senior Evaluator",
      );
    });

    it("should use the authenticated user id, not dto fields", async () => {
      const req = { user: { id: "user-42" } } as unknown as Request;
      const dto = {
        new_name: "Hacker",
        new_office: undefined,
        new_position: undefined,
      };

      await controller.changeProfileInfo(req, dto);

      expect(usersServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-42",
        "Hacker",
        undefined,
        undefined,
      );
    });

    it("should propagate changeProfileInfo errors", async () => {
      usersServiceMock.changeProfileInfo.mockRejectedValueOnce(
        new Error("Update failed"),
      );
      const req = { user: { id: "user-1" } } as unknown as Request;
      const dto = {
        new_name: "Name",
        new_office: "Office",
        new_position: "Position",
      };

      await expect(controller.changeProfileInfo(req, dto)).rejects.toThrow(
        "Update failed",
      );
    });
  });

  // completeTour endpoint tests
  describe("completeTour", () => {
    it("should mark tour as completed for authenticated user", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      await controller.completeTour(req);

      expect(usersServiceMock.completeTour).toHaveBeenCalledWith("user-1");
    });

    it("should use the authenticated user id from req.user", async () => {
      const req = { user: { id: "user-99" } } as unknown as Request;

      await controller.completeTour(req);

      expect(usersServiceMock.completeTour).toHaveBeenCalledWith("user-99");
      expect(usersServiceMock.completeTour).toHaveBeenCalledTimes(1);
    });

    it("should propagate completeTour errors", async () => {
      usersServiceMock.completeTour.mockRejectedValueOnce(
        new Error("Tour completion failed"),
      );
      const req = { user: { id: "user-1" } } as unknown as Request;

      await expect(controller.completeTour(req)).rejects.toThrow(
        "Tour completion failed",
      );
    });
  });

  // changePassword endpoint tests
  describe("changePassword", () => {
    it("should not rotate refresh token on settings password change (full_access scope)", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({
          ...mockFullUser,
        })
        .mockResolvedValueOnce({
          ...mockFullUser,
        });

      const req = {
        user: {
          id: "user-1",
          token_scope: "full_access",
        },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.changePassword(
        req,
        {
          current_password: "oldPass123",
          new_password: "newPass123",
        },
        res,
      );

      expect(usersServiceMock.changePassword).toHaveBeenCalledWith(
        "user-1",
        "oldPass123",
        "newPass123",
      );
      expect(authServiceMock.issueAccessTokenOnly).toHaveBeenCalled();
      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(authServiceMock.setRefreshTokenCookie).not.toHaveBeenCalled();
      expect(result).toEqual({
        access_token: "new-access-token",
        password_change_required: false,
      });
    });

    it("should issue full session on initial forced password change", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: true,
        })
        .mockResolvedValueOnce({
          ...mockFullUser,
        });

      authServiceMock.login.mockResolvedValueOnce({
        access_token: "forced-access-token",
        refresh_token: "forced-refresh-token",
        password_change_required: false,
      });

      const req = {
        user: {
          id: "user-1",
          token_scope: "password_change_only",
        },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.changePassword(
        req,
        {
          current_password: "tempPass123",
          new_password: "newSecurePass123",
        },
        res,
      );

      expect(usersServiceMock.changePassword).toHaveBeenCalledWith(
        "user-1",
        "tempPass123",
        "newSecurePass123",
      );
      expect(authServiceMock.login).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "user-1",
          email: mockFullUser.email,
          password_must_change: false,
        }),
      );
      expect(authServiceMock.setRefreshTokenCookie).toHaveBeenCalledWith(
        res,
        "forced-refresh-token",
      );
      expect(result).toEqual({
        access_token: "forced-access-token",
        password_change_required: false,
      });
    });

    it("should not rotate refresh token with stale password_change_only when DB says password already changed", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({
          ...mockFullUser,
        })
        .mockResolvedValueOnce({
          ...mockFullUser,
        });

      const req = {
        user: {
          id: "user-1",
          token_scope: "password_change_only",
        },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        {
          current_password: "oldPass123",
          new_password: "newPass123",
        },
        res,
      );

      expect(authServiceMock.issueAccessTokenOnly).toHaveBeenCalled();
      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(authServiceMock.setRefreshTokenCookie).not.toHaveBeenCalled();
    });

    it("should throw NotFoundException when initial findOneById returns null", async () => {
      usersServiceMock.findOneById.mockResolvedValueOnce(null);

      const req = {
        user: { id: "user-1" },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await expect(
        controller.changePassword(
          req,
          {
            current_password: "oldPass123",
            new_password: "newPass123",
          },
          res,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw NotFoundException when updated findOneById returns null", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({
          ...mockFullUser,
        })
        .mockResolvedValueOnce(null);

      const req = {
        user: { id: "user-1" },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await expect(
        controller.changePassword(
          req,
          {
            current_password: "oldPass123",
            new_password: "newPass123",
          },
          res,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it("should propagate changePassword service errors", async () => {
      usersServiceMock.findOneById.mockResolvedValueOnce({
        ...mockFullUser,
      });

      usersServiceMock.changePassword.mockRejectedValueOnce(
        new Error("Incorrect password"),
      );

      const req = {
        user: { id: "user-1" },
      } as unknown as Request;

      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await expect(
        controller.changePassword(
          req,
          {
            current_password: "wrongPass",
            new_password: "newPass123",
          },
          res,
        ),
      ).rejects.toThrow("Incorrect password");
    });

    it("should call findOneById twice — before and after password change", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser })
        .mockResolvedValueOnce({ ...mockFullUser });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        { current_password: "old", new_password: "new" },
        res,
      );

      expect(usersServiceMock.findOneById).toHaveBeenCalledTimes(2);
      expect(usersServiceMock.findOneById).toHaveBeenNthCalledWith(1, "user-1");
      expect(usersServiceMock.findOneById).toHaveBeenNthCalledWith(2, "user-1");
    });

    it("should not call changePassword when initial findOneById returns null", async () => {
      usersServiceMock.findOneById.mockResolvedValueOnce(null);

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await expect(
        controller.changePassword(
          req,
          { current_password: "old", new_password: "new" },
          res,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(usersServiceMock.changePassword).not.toHaveBeenCalled();
    });

    it("should not call authService when changePassword service throws", async () => {
      usersServiceMock.findOneById.mockResolvedValueOnce({ ...mockFullUser });
      usersServiceMock.changePassword.mockRejectedValueOnce(
        new Error("Wrong password"),
      );

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await expect(
        controller.changePassword(
          req,
          { current_password: "wrong", new_password: "new" },
          res,
        ),
      ).rejects.toThrow("Wrong password");

      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(authServiceMock.issueAccessTokenOnly).not.toHaveBeenCalled();
      expect(authServiceMock.setRefreshTokenCookie).not.toHaveBeenCalled();
    });

    it("should strip password_hash before passing user to authService on forced change", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser, password_must_change: true })
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: false,
        });

      authServiceMock.login.mockResolvedValueOnce({
        access_token: "token",
        refresh_token: "refresh",
        password_change_required: false,
      });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        { current_password: "temp", new_password: "secure" },
        res,
      );

      const loginCallArg = authServiceMock.login.mock.calls[0][0];
      expect(loginCallArg).not.toHaveProperty("password_hash");
    });

    it("should strip password_hash before passing user to issueAccessTokenOnly on non-forced change", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser, password_must_change: false })
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: false,
        });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        { current_password: "old", new_password: "new" },
        res,
      );

      const issueCallArg =
        authServiceMock.issueAccessTokenOnly.mock.calls[0][0];
      expect(issueCallArg).not.toHaveProperty("password_hash");
    });

    it("should clear refresh token cookie when login returns no refresh_token", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser, password_must_change: true })
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: false,
        });

      authServiceMock.login.mockResolvedValueOnce({
        access_token: "token",
        refresh_token: undefined,
        password_change_required: false,
      });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        { current_password: "temp", new_password: "secure" },
        res,
      );

      expect(authServiceMock.clearRefreshTokenCookie).toHaveBeenCalledWith(res);
      expect(authServiceMock.setRefreshTokenCookie).not.toHaveBeenCalled();
    });

    it("should return only access_token and password_change_required on forced change (not refresh_token)", async () => {
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser, password_must_change: true })
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: false,
        });

      authServiceMock.login.mockResolvedValueOnce({
        access_token: "final-token",
        refresh_token: "hidden-refresh",
        password_change_required: false,
      });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      const result = await controller.changePassword(
        req,
        { current_password: "temp", new_password: "secure" },
        res,
      );

      expect(result).toEqual({
        access_token: "final-token",
        password_change_required: false,
      });
      expect(result).not.toHaveProperty("refresh_token");
    });

    it("should read password_must_change from pre-change user, not post-change user", async () => {
      // Pre-change: must change; Post-change: already changed
      usersServiceMock.findOneById
        .mockResolvedValueOnce({ ...mockFullUser, password_must_change: true })
        .mockResolvedValueOnce({
          ...mockFullUser,
          password_must_change: false,
        });

      authServiceMock.login.mockResolvedValueOnce({
        access_token: "tok",
        refresh_token: "ref",
        password_change_required: false,
      });

      const req = { user: { id: "user-1" } } as unknown as Request;
      const res = {
        cookie: jest.fn(),
        clearCookie: jest.fn(),
      } as unknown as Response;

      await controller.changePassword(
        req,
        { current_password: "t", new_password: "n" },
        res,
      );

      // login should be called because first fetch had password_must_change: true
      expect(authServiceMock.login).toHaveBeenCalled();
      expect(authServiceMock.issueAccessTokenOnly).not.toHaveBeenCalled();
    });
  });

  // getUsersSummary endpoint tests
  describe("getUsersSummary", () => {
    it("should retrieve users summary", async () => {
      const result = await controller.getUsersSummary();

      expect(usersServiceMock.getUsersSummary).toHaveBeenCalled();
      expect(result).toEqual(mockSummary);
    });

    it("should propagate getUsersSummary errors", async () => {
      usersServiceMock.getUsersSummary.mockRejectedValueOnce(
        new Error("Unable to generate summary"),
      );

      await expect(controller.getUsersSummary()).rejects.toThrow(
        "Unable to generate summary",
      );
    });
  });

  // getAllUsers endpoint tests
  describe("getAllUsers", () => {
    it("should retrieve all users with pagination and search", async () => {
      const result = await controller.getAllUsers({
        page: 1,
        limit: 10,
        search: "admin",
      });

      expect(usersServiceMock.getAllUsers).toHaveBeenCalledWith(
        { page: 1, limit: 10 },
        "admin",
      );
      expect(result).toEqual(mockPaginatedUsers);
    });

    it("should retrieve all users without search parameter", async () => {
      const result = await controller.getAllUsers({
        page: 2,
        limit: 20,
        search: undefined,
      });

      expect(usersServiceMock.getAllUsers).toHaveBeenCalledWith(
        { page: 2, limit: 20 },
        undefined,
      );
      expect(result).toEqual(mockPaginatedUsers);
    });

    it("should only pass page and limit to pagination params, not search", async () => {
      await controller.getAllUsers({ page: 3, limit: 5, search: "test" });

      const paginationArg = usersServiceMock.getAllUsers.mock.calls[0][0];
      expect(paginationArg).toEqual({ page: 3, limit: 5 });
      expect(paginationArg).not.toHaveProperty("search");
    });

    it("should pass search as the second argument separately from pagination", async () => {
      await controller.getAllUsers({ page: 1, limit: 10, search: "john" });

      expect(usersServiceMock.getAllUsers).toHaveBeenCalledWith(
        { page: 1, limit: 10 },
        "john",
      );
    });

    it("should propagate getAllUsers errors", async () => {
      usersServiceMock.getAllUsers.mockRejectedValueOnce(
        new Error("Database query failed"),
      );

      await expect(
        controller.getAllUsers({
          page: 1,
          limit: 10,
          search: "test",
        }),
      ).rejects.toThrow("Database query failed");
    });
  });

  // addNewUser endpoint tests
  describe("addNewUser", () => {
    it("should create a new user with required fields", async () => {
      const dto = {
        name: "New Admin",
        email: "newadmin@test.com",
        role: Role.ADMIN,
        office: "Main Office",
        position: "Administrator",
      };

      const mockAddedUser = {
        id: "user-3",
        name: dto.name,
        email: dto.email,
        role: dto.role,
        status: UserStatus.PENDING,
        office: dto.office,
        position: dto.position,
      };

      usersServiceMock.adminAddUser.mockResolvedValue(mockAddedUser);

      const result = await controller.addNewUser(dto);

      expect(usersServiceMock.adminAddUser).toHaveBeenCalledWith(
        "New Admin",
        "newadmin@test.com",
        "ADMIN",
        "Main Office",
        "Administrator",
      );

      expect(result).toEqual(mockAddedUser);
    });

    it("should create a new evaluator user", async () => {
      const dto = {
        name: "New Evaluator",
        email: "newevaluator@test.com",
        role: "EVALUATOR" as const,
        office: "Evaluation Dept",
        position: "Evaluator",
      };

      await controller.addNewUser(dto);

      expect(usersServiceMock.adminAddUser).toHaveBeenCalledWith(
        "New Evaluator",
        "newevaluator@test.com",
        "EVALUATOR",
        "Evaluation Dept",
        "Evaluator",
      );
    });

    it("should pass dto fields in correct positional order", async () => {
      const dto = {
        name: "Order Test",
        email: "order@test.com",
        role: "EVALUATOR" as const,
        office: "Region V",
        position: "Specialist",
      };

      await controller.addNewUser(dto);

      const args = usersServiceMock.adminAddUser.mock.calls[0];
      expect(args[0]).toBe("Order Test");
      expect(args[1]).toBe("order@test.com");
      expect(args[2]).toBe("EVALUATOR");
      expect(args[3]).toBe("Region V");
      expect(args[4]).toBe("Specialist");
    });

    it("should call adminAddUser exactly once", async () => {
      const dto = {
        name: "Once",
        email: "once@test.com",
        role: "ADMIN" as const,
        office: "HQ",
        position: "Director",
      };

      await controller.addNewUser(dto);

      expect(usersServiceMock.adminAddUser).toHaveBeenCalledTimes(1);
    });

    it("should propagate addNewUser errors", async () => {
      usersServiceMock.adminAddUser.mockRejectedValueOnce(
        new Error("Email already exists"),
      );

      const dto = {
        name: "Duplicate User",
        email: "duplicate@test.com",
        role: "EVALUATOR" as const,
        office: "Office",
        position: "Position",
      };

      await expect(controller.addNewUser(dto)).rejects.toThrow(
        "Email already exists",
      );
    });
  });

  // updateUserStatus endpoint tests
  describe("updateUserStatus", () => {
    it("should update user status to DEACTIVATED", async () => {
      const mockStatusView = {
        id: "user-2",
        name: "Test User",
        email: "testuser@test.com",
        role: Role.EVALUATOR,
        status: UserStatus.DEACTIVATED,
      };

      usersServiceMock.updateUserStatus.mockResolvedValue(mockStatusView); // ✅ crucial

      const result = await controller.updateUserStatus("user-2", {
        status: "DEACTIVATED",
      });

      expect(usersServiceMock.updateUserStatus).toHaveBeenCalledWith(
        "user-2",
        "DEACTIVATED",
      );

      expect(result).toEqual(mockStatusView);
    });

    it("should update user status to ACTIVE", async () => {
      await controller.updateUserStatus("user-2", {
        status: "ACTIVE",
      });

      expect(usersServiceMock.updateUserStatus).toHaveBeenCalledWith(
        "user-2",
        "ACTIVE",
      );
    });

    it("should pass userId param and not mix it with req.user", async () => {
      await controller.updateUserStatus("target-user-77", { status: "ACTIVE" });

      expect(usersServiceMock.updateUserStatus).toHaveBeenCalledWith(
        "target-user-77",
        "ACTIVE",
      );
    });

    it("should call updateUserStatus exactly once", async () => {
      await controller.updateUserStatus("user-2", { status: "DEACTIVATED" });

      expect(usersServiceMock.updateUserStatus).toHaveBeenCalledTimes(1);
    });

    it("should propagate updateUserStatus errors", async () => {
      usersServiceMock.updateUserStatus.mockRejectedValueOnce(
        new Error("User not found"),
      );

      await expect(
        controller.updateUserStatus("nonexistent", {
          status: "ACTIVE",
        }),
      ).rejects.toThrow("User not found");
    });
  });

  // removeUser endpoint tests
  describe("removeUser", () => {
    it("should delete a different user", async () => {
      const req = {
        user: { id: "user-1" },
      } as unknown as Request;

      const result = await controller.removeUser("user-2", req);

      expect(usersServiceMock.removeUser).toHaveBeenCalledWith("user-2");
      expect(result).toEqual({ message: "User deleted" });
    });

    it("should propagate removeUser errors for valid delete attempt", async () => {
      usersServiceMock.removeUser.mockRejectedValueOnce(
        new Error("Cannot delete: user has active evaluations"),
      );

      const req = {
        user: { id: "user-1" },
      } as unknown as Request;

      await expect(controller.removeUser("user-3", req)).rejects.toThrow(
        "Cannot delete: user has active evaluations",
      );
    });

    it("should check the current user id against the target userId, not other fields", async () => {
      // Same name, different id — should NOT throw
      const req = {
        user: { id: "admin-id", name: "user-to-delete" },
      } as unknown as Request;

      await controller.removeUser("user-to-delete", req);

      expect(usersServiceMock.removeUser).toHaveBeenCalledWith(
        "user-to-delete",
      );
    });

    it("should throw ForbiddenException with descriptive message on self-delete", () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      expect(() => controller.removeUser("user-1", req)).toThrow(
        ForbiddenException,
      );
      expect(() => controller.removeUser("user-1", req)).toThrow(
        "You cannot delete your own account",
      );
      expect(usersServiceMock.removeUser).not.toHaveBeenCalled();
    });

    it("should not throw when userId differs from current user id by one character", async () => {
      const req = { user: { id: "user-1" } } as unknown as Request;

      await controller.removeUser("user-10", req);

      expect(usersServiceMock.removeUser).toHaveBeenCalledWith("user-10");
    });
  });

  // resendTempPassword endpoint tests
  describe("resendTempPassword", () => {
    it("should resend temporary password to user", async () => {
      usersServiceMock.resendTempPassword.mockResolvedValueOnce(undefined);
      const result = await controller.resendTempPassword("user-2");
      expect(usersServiceMock.resendTempPassword).toHaveBeenCalledWith(
        "user-2",
      );
      expect(result).toBeUndefined();
    });

    it("should pass the userId param directly without modification", async () => {
      await controller.resendTempPassword("some-uuid-here");

      expect(usersServiceMock.resendTempPassword).toHaveBeenCalledWith(
        "some-uuid-here",
      );
    });

    it("should call resendTempPassword exactly once", async () => {
      await controller.resendTempPassword("user-5");

      expect(usersServiceMock.resendTempPassword).toHaveBeenCalledTimes(1);
    });

    it("should propagate resendTempPassword errors", async () => {
      usersServiceMock.resendTempPassword.mockRejectedValueOnce(
        new Error("Email sending failed"),
      );

      await expect(controller.resendTempPassword("user-2")).rejects.toThrow(
        "Email sending failed",
      );
    });
  });
});
