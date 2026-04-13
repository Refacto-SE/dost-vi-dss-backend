import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "@/users/users.service";
import {
  UserMaintenanceService,
  UserReadService,
  UserWriteService,
} from "@/users/services";
import { Role, UserStatus } from "@/generated/prisma/enums";

describe("UsersService", () => {
  let service: UsersService;

  const userReadServiceMock = {
    findOneByEmail: jest.fn(),
    findOneById: jest.fn(),
    getProfileInfo: jest.fn(),
    getUsersSummary: jest.fn(),
    getAllUsers: jest.fn(),
  };

  const userWriteServiceMock = {
    createUser: jest.fn(),
    adminAddUser: jest.fn(),
    update: jest.fn(),
    completeTour: jest.fn(),
    changeProfileInfo: jest.fn(),
    changePassword: jest.fn(),
    updateUserStatus: jest.fn(),
    removeUser: jest.fn(),
    resendTempPassword: jest.fn(),
  };

  const userMaintenanceServiceMock = {
    expireOverduePendingUsers: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UserReadService,
          useValue: userReadServiceMock,
        },
        {
          provide: UserWriteService,
          useValue: userWriteServiceMock,
        },
        {
          provide: UserMaintenanceService,
          useValue: userMaintenanceServiceMock,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("expireOverduePendingUsers", () => {
    it("should delegate expireOverduePendingUsers to maintenance service", async () => {
      userMaintenanceServiceMock.expireOverduePendingUsers.mockResolvedValue({
        expired: 2,
      });

      const result = await service.expireOverduePendingUsers();

      expect(
        userMaintenanceServiceMock.expireOverduePendingUsers,
      ).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ expired: 2 });
    });

    it("should return zero when no users are expired", async () => {
      userMaintenanceServiceMock.expireOverduePendingUsers.mockResolvedValue({
        expired: 0,
      });

      const result = await service.expireOverduePendingUsers();

      expect(result).toEqual({ expired: 0 });
    });

    it("should propagate maintenance service errors", async () => {
      userMaintenanceServiceMock.expireOverduePendingUsers.mockRejectedValue(
        new Error("Maintenance failed"),
      );

      await expect(service.expireOverduePendingUsers()).rejects.toThrow(
        "Maintenance failed",
      );
    });
  });

  describe("createUser", () => {
    it("should delegate createUser to write service", async () => {
      userWriteServiceMock.createUser.mockResolvedValue({ id: "user-1" });

      const result = await service.createUser(
        "Jane Doe",
        "jane@example.com",
        "plain-password",
        Role.EVALUATOR,
        "DOST Region I",
        "Evaluator",
      );

      expect(userWriteServiceMock.createUser).toHaveBeenCalledWith(
        "Jane Doe",
        "jane@example.com",
        "plain-password",
        Role.EVALUATOR,
        "DOST Region I",
        "Evaluator",
      );
      expect(result).toEqual({ id: "user-1" });
    });

    it("should pass all arguments in the correct order", async () => {
      userWriteServiceMock.createUser.mockResolvedValue({ id: "user-1" });

      await service.createUser(
        "Jane Doe",
        "jane@example.com",
        "plain-password",
        Role.ADMIN,
        "Central Office",
        "Director",
      );

      const callArgs = userWriteServiceMock.createUser.mock.calls[0];
      expect(callArgs[0]).toBe("Jane Doe");
      expect(callArgs[1]).toBe("jane@example.com");
      expect(callArgs[2]).toBe("plain-password");
      expect(callArgs[3]).toBe(Role.ADMIN);
      expect(callArgs[4]).toBe("Central Office");
      expect(callArgs[5]).toBe("Director");
    });

    it("should not call read or maintenance services when creating user", async () => {
      userWriteServiceMock.createUser.mockResolvedValue({ id: "user-1" });

      await service.createUser(
        "Jane Doe",
        "jane@example.com",
        "plain-password",
        Role.EVALUATOR,
        "Region I",
        "Evaluator",
      );

      expect(userReadServiceMock.findOneByEmail).not.toHaveBeenCalled();
      expect(
        userMaintenanceServiceMock.expireOverduePendingUsers,
      ).not.toHaveBeenCalled();
    });

    it("should propagate createUser errors", async () => {
      userWriteServiceMock.createUser.mockRejectedValue(
        new Error("Email already exists"),
      );

      await expect(
        service.createUser(
          "Jane Doe",
          "jane@example.com",
          "plain-password",
          Role.EVALUATOR,
          "DOST Region I",
          "Evaluator",
        ),
      ).rejects.toThrow("Email already exists");
    });
  });

  describe("adminAddUser", () => {
    it("should delegate adminAddUser to write service", async () => {
      userWriteServiceMock.adminAddUser.mockResolvedValue({ id: "user-2" });

      const result = await service.adminAddUser(
        "Admin User",
        "admin@example.com",
        Role.ADMIN,
        "Central Office",
        "Administrator",
      );

      expect(userWriteServiceMock.adminAddUser).toHaveBeenCalledWith(
        "Admin User",
        "admin@example.com",
        Role.ADMIN,
        "Central Office",
        "Administrator",
      );
      expect(result).toEqual({ id: "user-2" });
    });

    it("should pass all arguments in correct order", async () => {
      userWriteServiceMock.adminAddUser.mockResolvedValue({ id: "user-2" });

      await service.adminAddUser(
        "Admin User",
        "admin@example.com",
        Role.ADMIN,
        "Central Office",
        "Administrator",
      );

      const callArgs = userWriteServiceMock.adminAddUser.mock.calls[0];
      expect(callArgs[0]).toBe("Admin User");
      expect(callArgs[1]).toBe("admin@example.com");
      expect(callArgs[2]).toBe(Role.ADMIN);
      expect(callArgs[3]).toBe("Central Office");
      expect(callArgs[4]).toBe("Administrator");
    });

    it("should not call read or maintenance services when admin adds user", async () => {
      userWriteServiceMock.adminAddUser.mockResolvedValue({ id: "user-2" });

      await service.adminAddUser(
        "Admin User",
        "admin@example.com",
        Role.ADMIN,
        "Central Office",
        "Administrator",
      );

      expect(userReadServiceMock.findOneByEmail).not.toHaveBeenCalled();
      expect(
        userMaintenanceServiceMock.expireOverduePendingUsers,
      ).not.toHaveBeenCalled();
    });

    it("should propagate adminAddUser errors", async () => {
      userWriteServiceMock.adminAddUser.mockRejectedValue(
        new Error("Unable to add user"),
      );

      await expect(
        service.adminAddUser(
          "Admin User",
          "admin@example.com",
          Role.ADMIN,
          "Central Office",
          "Administrator",
        ),
      ).rejects.toThrow("Unable to add user");
    });
  });

  describe("findOneByEmail", () => {
    it("should delegate findOneByEmail to read service", async () => {
      userReadServiceMock.findOneByEmail.mockResolvedValue({
        id: "user-3",
        email: "eval@example.com",
      });

      const result = await service.findOneByEmail("eval@example.com");

      expect(userReadServiceMock.findOneByEmail).toHaveBeenCalledWith(
        "eval@example.com",
      );
      expect(result).toEqual({ id: "user-3", email: "eval@example.com" });
    });

    it("should return null when user is not found", async () => {
      userReadServiceMock.findOneByEmail.mockResolvedValue(null);

      const result = await service.findOneByEmail("missing@example.com");

      expect(userReadServiceMock.findOneByEmail).toHaveBeenCalledWith(
        "missing@example.com",
      );
      expect(result).toBeNull();
    });

    it("should call findOneByEmail exactly once", async () => {
      userReadServiceMock.findOneByEmail.mockResolvedValue(null);

      await service.findOneByEmail("test@example.com");

      expect(userReadServiceMock.findOneByEmail).toHaveBeenCalledTimes(1);
    });

    it("should propagate findOneByEmail service errors", async () => {
      userReadServiceMock.findOneByEmail.mockRejectedValue(
        new Error("Database connection error"),
      );

      await expect(service.findOneByEmail("eval@example.com")).rejects.toThrow(
        "Database connection error",
      );
    });
  });

  describe("findOneById", () => {
    it("should delegate findOneById to read service", async () => {
      userReadServiceMock.findOneById.mockResolvedValue({ id: "user-4" });

      const result = await service.findOneById("user-4");

      expect(userReadServiceMock.findOneById).toHaveBeenCalledWith("user-4");
      expect(result).toEqual({ id: "user-4" });
    });

    it("should return null when id is not found", async () => {
      userReadServiceMock.findOneById.mockResolvedValue(null);

      const result = await service.findOneById("missing-id");

      expect(userReadServiceMock.findOneById).toHaveBeenCalledWith(
        "missing-id",
      );
      expect(result).toBeNull();
    });

    it("should call findOneById exactly once", async () => {
      userReadServiceMock.findOneById.mockResolvedValue(null);

      await service.findOneById("some-id");

      expect(userReadServiceMock.findOneById).toHaveBeenCalledTimes(1);
    });

    it("should propagate findOneById service errors", async () => {
      userReadServiceMock.findOneById.mockRejectedValue(
        new Error("Database connection error"),
      );

      await expect(service.findOneById("user-4")).rejects.toThrow(
        "Database connection error",
      );
    });
  });

  describe("update", () => {
    it("should delegate update to write service", async () => {
      const updatePayload = {
        password_must_change: false,
        is_first_login: false,
      };
      userWriteServiceMock.update.mockResolvedValue({
        id: "user-5",
        ...updatePayload,
      });

      const result = await service.update("user-5", updatePayload);

      expect(userWriteServiceMock.update).toHaveBeenCalledWith(
        "user-5",
        updatePayload,
      );
      expect(result).toEqual({ id: "user-5", ...updatePayload });
    });

    it("should handle empty update payload", async () => {
      userWriteServiceMock.update.mockResolvedValue({ id: "user-5" });

      const result = await service.update("user-5", {});

      expect(userWriteServiceMock.update).toHaveBeenCalledWith("user-5", {});
      expect(result).toEqual({ id: "user-5" });
    });

    it("should handle update with a null date field", async () => {
      const payload = {
        password_change_deadline_at: null,
        temporary_password_issued_at: null,
      };
      userWriteServiceMock.update.mockResolvedValue({
        id: "user-5",
        ...payload,
      });

      const result = await service.update("user-5", payload);

      expect(userWriteServiceMock.update).toHaveBeenCalledWith(
        "user-5",
        payload,
      );
      expect(result).toEqual({ id: "user-5", ...payload });
    });

    it("should handle update with all allowed fields at once", async () => {
      const now = new Date();
      const payload = {
        name: "New Name",
        password_hash: "hashed-pw",
        password_must_change: true,
        is_first_login: false,
        password_change_deadline_at: now,
        temporary_password_issued_at: now,
      };
      userWriteServiceMock.update.mockResolvedValue({
        id: "user-5",
        ...payload,
      });

      const result = await service.update("user-5", payload);

      expect(userWriteServiceMock.update).toHaveBeenCalledWith(
        "user-5",
        payload,
      );
      expect(result).toEqual({ id: "user-5", ...payload });
    });

    it("should propagate update errors", async () => {
      const updatePayload = { password_must_change: true };
      userWriteServiceMock.update.mockRejectedValue(new Error("Update failed"));

      await expect(service.update("user-5", updatePayload)).rejects.toThrow(
        "Update failed",
      );
    });
  });

  describe("getProfileInfo", () => {
    it("should delegate getProfileInfo to read service", async () => {
      userReadServiceMock.getProfileInfo.mockResolvedValue({
        name: "User",
        email: "user@example.com",
        office: "Region V",
        position: "Evaluator",
        is_first_login: true,
      });

      const result = await service.getProfileInfo("user-6");

      expect(userReadServiceMock.getProfileInfo).toHaveBeenCalledWith("user-6");
      expect(result).toEqual({
        name: "User",
        email: "user@example.com",
        office: "Region V",
        position: "Evaluator",
        is_first_login: true,
      });
    });

    it("should call getProfileInfo exactly once with correct userId", async () => {
      userReadServiceMock.getProfileInfo.mockResolvedValue(null);

      await service.getProfileInfo("user-6");

      expect(userReadServiceMock.getProfileInfo).toHaveBeenCalledTimes(1);
      expect(userReadServiceMock.getProfileInfo).toHaveBeenCalledWith("user-6");
    });

    it("should propagate getProfileInfo errors", async () => {
      userReadServiceMock.getProfileInfo.mockRejectedValue(
        new Error("Profile not found"),
      );

      await expect(service.getProfileInfo("user-6")).rejects.toThrow(
        "Profile not found",
      );
    });
  });

  describe("completeTour", () => {
    it("should delegate completeTour to write service", async () => {
      userWriteServiceMock.completeTour.mockResolvedValue({
        id: "user-7",
        is_first_login: false,
      });

      const result = await service.completeTour("user-7");

      expect(userWriteServiceMock.completeTour).toHaveBeenCalledWith("user-7");
      expect(result).toEqual({ id: "user-7", is_first_login: false });
    });

    it("should call completeTour exactly once", async () => {
      userWriteServiceMock.completeTour.mockResolvedValue({
        id: "user-7",
        is_first_login: false,
      });

      await service.completeTour("user-7");

      expect(userWriteServiceMock.completeTour).toHaveBeenCalledTimes(1);
    });

    it("should propagate completeTour errors", async () => {
      userWriteServiceMock.completeTour.mockRejectedValue(
        new Error("Unable to complete tour"),
      );

      await expect(service.completeTour("user-7")).rejects.toThrow(
        "Unable to complete tour",
      );
    });
  });

  describe("changeProfileInfo", () => {
    it("should delegate changeProfileInfo to write service", async () => {
      userWriteServiceMock.changeProfileInfo.mockResolvedValue({
        id: "user-8",
        name: "Updated Name",
      });

      const result = await service.changeProfileInfo(
        "user-8",
        "Updated Name",
        "Region X",
        "Senior Evaluator",
      );

      expect(userWriteServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-8",
        "Updated Name",
        "Region X",
        "Senior Evaluator",
      );
      expect(result).toEqual({ id: "user-8", name: "Updated Name" });
    });

    it("should support partial updates with optional fields", async () => {
      userWriteServiceMock.changeProfileInfo.mockResolvedValue({
        id: "user-8",
        name: "Updated Name",
      });

      await service.changeProfileInfo("user-8", "Updated Name");

      expect(userWriteServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-8",
        "Updated Name",
        undefined,
        undefined,
      );
    });

    it("should support updating office only", async () => {
      userWriteServiceMock.changeProfileInfo.mockResolvedValue({
        id: "user-8",
        office: "Region II",
      });

      await service.changeProfileInfo("user-8", undefined, "Region II");

      expect(userWriteServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-8",
        undefined,
        "Region II",
        undefined,
      );
    });

    it("should support updating position only", async () => {
      userWriteServiceMock.changeProfileInfo.mockResolvedValue({
        id: "user-8",
        position: "Director",
      });

      await service.changeProfileInfo(
        "user-8",
        undefined,
        undefined,
        "Director",
      );

      expect(userWriteServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-8",
        undefined,
        undefined,
        "Director",
      );
    });

    it("should call changeProfileInfo exactly once", async () => {
      userWriteServiceMock.changeProfileInfo.mockResolvedValue({
        id: "user-8",
      });

      await service.changeProfileInfo("user-8", "Name");

      expect(userWriteServiceMock.changeProfileInfo).toHaveBeenCalledTimes(1);
    });

    it("should propagate changeProfileInfo errors", async () => {
      userWriteServiceMock.changeProfileInfo.mockRejectedValue(
        new Error("Profile update failed"),
      );

      await expect(
        service.changeProfileInfo("user-8", "Updated Name"),
      ).rejects.toThrow("Profile update failed");
    });
  });

  describe("changePassword", () => {
    it("should delegate changePassword to write service", async () => {
      userWriteServiceMock.changePassword.mockResolvedValue({
        message: "Password changed successfully",
      });

      const result = await service.changePassword(
        "user-9",
        "old-password",
        "new-password",
      );

      expect(userWriteServiceMock.changePassword).toHaveBeenCalledWith(
        "user-9",
        "old-password",
        "new-password",
      );
      expect(result).toEqual({ message: "Password changed successfully" });
    });

    it("should pass arguments in correct order", async () => {
      userWriteServiceMock.changePassword.mockResolvedValue({
        message: "Password changed successfully",
      });

      await service.changePassword("user-9", "old-password", "new-password");

      const callArgs = userWriteServiceMock.changePassword.mock.calls[0];
      expect(callArgs[0]).toBe("user-9");
      expect(callArgs[1]).toBe("old-password");
      expect(callArgs[2]).toBe("new-password");
    });

    it("should not call read services when changing password", async () => {
      userWriteServiceMock.changePassword.mockResolvedValue({
        message: "Password changed successfully",
      });

      await service.changePassword("user-9", "old-password", "new-password");

      expect(userReadServiceMock.findOneById).not.toHaveBeenCalled();
      expect(userReadServiceMock.findOneByEmail).not.toHaveBeenCalled();
    });

    it("should propagate changePassword errors", async () => {
      userWriteServiceMock.changePassword.mockRejectedValue(
        new Error("Current password is incorrect"),
      );

      await expect(
        service.changePassword("user-9", "old-password", "new-password"),
      ).rejects.toThrow("Current password is incorrect");
    });
  });

  describe("getUsersSummary", () => {
    it("should delegate getUsersSummary to read service", async () => {
      userReadServiceMock.getUsersSummary.mockResolvedValue({
        total_users: 10,
        total_administrators: 3,
        total_evaluators: 7,
        total_evaluations: 15,
      });

      const result = await service.getUsersSummary();

      expect(userReadServiceMock.getUsersSummary).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        total_users: 10,
        total_administrators: 3,
        total_evaluators: 7,
        total_evaluations: 15,
      });
    });

    it("should return zeroed summary when no users exist", async () => {
      userReadServiceMock.getUsersSummary.mockResolvedValue({
        total_users: 0,
        total_administrators: 0,
        total_evaluators: 0,
        total_evaluations: 0,
      });

      const result = await service.getUsersSummary();

      expect(result).toEqual({
        total_users: 0,
        total_administrators: 0,
        total_evaluators: 0,
        total_evaluations: 0,
      });
    });

    it("should propagate getUsersSummary errors", async () => {
      userReadServiceMock.getUsersSummary.mockRejectedValue(
        new Error("Summary unavailable"),
      );

      await expect(service.getUsersSummary()).rejects.toThrow(
        "Summary unavailable",
      );
    });
  });

  describe("getAllUsers", () => {
    it("should delegate getAllUsers to read service", async () => {
      const pagination = {
        page: 1,
        limit: 10,
        sort: "created_at",
        order: "desc" as const,
      };
      const expected = {
        data: [
          {
            id: "user-10",
            name: "A User",
            email: "a@user.com",
            role: Role.EVALUATOR,
            status: UserStatus.ACTIVE,
            office: "Region III",
            position: "Evaluator",
            evaluation_count: 2,
            created_at: "2026-04-01T00:00:00.000Z",
          },
        ],
        meta: {
          page: 1,
          limit: 10,
          itemCount: 1,
          pageCount: 1,
          totalCount: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };
      userReadServiceMock.getAllUsers.mockResolvedValue(expected);

      const result = await service.getAllUsers(pagination, "user");

      expect(userReadServiceMock.getAllUsers).toHaveBeenCalledWith(
        pagination,
        "user",
      );
      expect(result).toEqual(expected);
    });

    it("should delegate getAllUsers without search text", async () => {
      const pagination = { page: 2, limit: 5 };
      const expected = {
        data: [],
        meta: {
          page: 2,
          limit: 5,
          itemCount: 0,
          pageCount: 0,
          totalCount: 0,
          hasPreviousPage: true,
          hasNextPage: false,
        },
      };
      userReadServiceMock.getAllUsers.mockResolvedValue(expected);

      const result = await service.getAllUsers(pagination);

      expect(userReadServiceMock.getAllUsers).toHaveBeenCalledWith(
        pagination,
        undefined,
      );
      expect(result).toEqual(expected);
    });

    it("should pass empty string search to read service", async () => {
      const pagination = { page: 1, limit: 10 };
      userReadServiceMock.getAllUsers.mockResolvedValue({
        data: [],
        meta: {
          page: 1,
          limit: 10,
          itemCount: 0,
          pageCount: 0,
          totalCount: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      });

      await service.getAllUsers(pagination, "");

      expect(userReadServiceMock.getAllUsers).toHaveBeenCalledWith(
        pagination,
        "",
      );
    });

    it("should call getAllUsers exactly once per invocation", async () => {
      const pagination = { page: 1, limit: 10 };
      userReadServiceMock.getAllUsers.mockResolvedValue({ data: [], meta: {} });

      await service.getAllUsers(pagination);

      expect(userReadServiceMock.getAllUsers).toHaveBeenCalledTimes(1);
    });

    it("should propagate getAllUsers errors", async () => {
      const pagination = { page: 1, limit: 10 };
      userReadServiceMock.getAllUsers.mockRejectedValue(
        new Error("Unable to fetch users"),
      );

      await expect(service.getAllUsers(pagination, "user")).rejects.toThrow(
        "Unable to fetch users",
      );
    });
  });

  describe("updateUserStatus", () => {
    it("should delegate updateUserStatus to write service", async () => {
      userWriteServiceMock.updateUserStatus.mockResolvedValue({
        id: "user-11",
        status: UserStatus.DEACTIVATED,
      });

      const result = await service.updateUserStatus(
        "user-11",
        UserStatus.DEACTIVATED,
      );

      expect(userWriteServiceMock.updateUserStatus).toHaveBeenCalledWith(
        "user-11",
        UserStatus.DEACTIVATED,
      );
      expect(result).toEqual({ id: "user-11", status: UserStatus.DEACTIVATED });
    });

    it("should handle all UserStatus values", async () => {
      const statuses = Object.values(UserStatus);

      for (const status of statuses) {
        jest.clearAllMocks();
        userWriteServiceMock.updateUserStatus.mockResolvedValue({
          id: "user-11",
          status,
        });

        const result = await service.updateUserStatus("user-11", status);

        expect(userWriteServiceMock.updateUserStatus).toHaveBeenCalledWith(
          "user-11",
          status,
        );
        expect(result).toEqual({ id: "user-11", status });
      }
    });

    it("should not call read services when updating user status", async () => {
      userWriteServiceMock.updateUserStatus.mockResolvedValue({
        id: "user-11",
        status: UserStatus.ACTIVE,
      });

      await service.updateUserStatus("user-11", UserStatus.ACTIVE);

      expect(userReadServiceMock.findOneById).not.toHaveBeenCalled();
    });

    it("should propagate updateUserStatus errors", async () => {
      userWriteServiceMock.updateUserStatus.mockRejectedValue(
        new Error("Status update failed"),
      );

      await expect(
        service.updateUserStatus("user-11", UserStatus.DEACTIVATED),
      ).rejects.toThrow("Status update failed");
    });
  });

  describe("removeUser", () => {
    it("should delegate removeUser to write service", async () => {
      userWriteServiceMock.removeUser.mockResolvedValue({
        message: "User deleted successfully",
      });

      const result = await service.removeUser("user-12");

      expect(userWriteServiceMock.removeUser).toHaveBeenCalledWith("user-12");
      expect(result).toEqual({ message: "User deleted successfully" });
    });

    it("should call removeUser exactly once", async () => {
      userWriteServiceMock.removeUser.mockResolvedValue({
        message: "User deleted successfully",
      });

      await service.removeUser("user-12");

      expect(userWriteServiceMock.removeUser).toHaveBeenCalledTimes(1);
    });

    it("should not call read services when removing a user", async () => {
      userWriteServiceMock.removeUser.mockResolvedValue({
        message: "User deleted successfully",
      });

      await service.removeUser("user-12");

      expect(userReadServiceMock.findOneById).not.toHaveBeenCalled();
      expect(userReadServiceMock.findOneByEmail).not.toHaveBeenCalled();
    });

    it("should propagate removeUser errors", async () => {
      userWriteServiceMock.removeUser.mockRejectedValue(
        new Error("Cannot delete user with active dependencies"),
      );

      await expect(service.removeUser("user-12")).rejects.toThrow(
        "Cannot delete user with active dependencies",
      );
    });
  });

  describe("resendTempPassword", () => {
    it("should delegate resendTempPassword to write service", async () => {
      userWriteServiceMock.resendTempPassword.mockResolvedValue({
        message: "Temporary password resent",
      });

      const result = await service.resendTempPassword("user-13");

      expect(userWriteServiceMock.resendTempPassword).toHaveBeenCalledWith(
        "user-13",
      );
      expect(result).toEqual({ message: "Temporary password resent" });
    });

    it("should call resendTempPassword exactly once", async () => {
      userWriteServiceMock.resendTempPassword.mockResolvedValue({
        message: "Temporary password resent",
      });

      await service.resendTempPassword("user-13");

      expect(userWriteServiceMock.resendTempPassword).toHaveBeenCalledTimes(1);
    });

    it("should not call read services when resending temp password", async () => {
      userWriteServiceMock.resendTempPassword.mockResolvedValue({
        message: "Temporary password resent",
      });

      await service.resendTempPassword("user-13");

      expect(userReadServiceMock.findOneById).not.toHaveBeenCalled();
      expect(userReadServiceMock.findOneByEmail).not.toHaveBeenCalled();
    });

    it("should propagate resendTempPassword errors", async () => {
      userWriteServiceMock.resendTempPassword.mockRejectedValue(
        new Error("Failed to send temporary password email"),
      );

      await expect(service.resendTempPassword("user-13")).rejects.toThrow(
        "Failed to send temporary password email",
      );
    });
  });
});
