import { Role, UserStatus } from "@/generated/prisma/enums";
import { UserWriteService } from "@/users/services/user-write.service";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";
import { UserProfileService } from "@/users/services/user-profile.service";

describe("UserWriteService", () => {
  let service: UserWriteService;
  let userAdminAccountServiceMock: jest.Mocked<UserAdminAccountService>;
  let userProfileServiceMock: jest.Mocked<UserProfileService>;

  beforeEach(() => {
    userAdminAccountServiceMock = {
      createUser: jest.fn(),
      adminAddUser: jest.fn(),
      updateUserStatus: jest.fn(),
      removeUser: jest.fn(),
      resendTempPassword: jest.fn(),
    } as any;

    userProfileServiceMock = {
      update: jest.fn(),
      completeTour: jest.fn(),
      changeProfileInfo: jest.fn(),
      changePassword: jest.fn(),
    } as any;

    service = new UserWriteService(
      userAdminAccountServiceMock,
      userProfileServiceMock,
    );
  });

  describe("createUser", () => {
    it("should delegate createUser", async () => {
      userAdminAccountServiceMock.createUser.mockResolvedValueOnce({
        id: "user-1",
      } as never);

      await expect(
        service.createUser(
          "Name",
          "email@test.com",
          "password",
          Role.ADMIN,
          "Office",
          "Position",
        ),
      ).resolves.toEqual({ id: "user-1" });

      expect(userAdminAccountServiceMock.createUser).toHaveBeenCalledWith(
        "Name",
        "email@test.com",
        "password",
        Role.ADMIN,
        "Office",
        "Position",
      );
    });
  });

  describe("adminAddUser", () => {
    it("should delegate adminAddUser", async () => {
      userAdminAccountServiceMock.adminAddUser.mockResolvedValueOnce({
        id: "user-2",
      } as never);

      await expect(
        service.adminAddUser(
          "Name",
          "email@test.com",
          Role.EVALUATOR,
          "Office",
          "Position",
        ),
      ).resolves.toEqual({ id: "user-2" });

      expect(userAdminAccountServiceMock.adminAddUser).toHaveBeenCalledWith(
        "Name",
        "email@test.com",
        Role.EVALUATOR,
        "Office",
        "Position",
      );
    });
  });

  describe("update", () => {
    it("should delegate profile updates", async () => {
      userProfileServiceMock.update.mockResolvedValueOnce({
        id: "user-1",
      } as never);

      await expect(
        service.update("user-1", { name: "Updated" }),
      ).resolves.toEqual({ id: "user-1" });
      expect(userProfileServiceMock.update).toHaveBeenCalledWith("user-1", {
        name: "Updated",
      });
    });
  });

  describe("completeTour", () => {
    it("should delegate completeTour", async () => {
      userProfileServiceMock.completeTour.mockResolvedValueOnce(undefined);

      await expect(service.completeTour("user-1")).resolves.toBeUndefined();
      expect(userProfileServiceMock.completeTour).toHaveBeenCalledWith(
        "user-1",
      );
    });
  });

  describe("changeProfileInfo", () => {
    it("should delegate changeProfileInfo", async () => {
      userProfileServiceMock.changeProfileInfo.mockResolvedValueOnce(undefined);

      await expect(
        service.changeProfileInfo(
          "user-1",
          "New Name",
          "New Office",
          "New Position",
        ),
      ).resolves.toBeUndefined();

      expect(userProfileServiceMock.changeProfileInfo).toHaveBeenCalledWith(
        "user-1",
        "New Name",
        "New Office",
        "New Position",
      );
    });
  });

  describe("changePassword", () => {
    it("should delegate changePassword", async () => {
      userProfileServiceMock.changePassword.mockResolvedValueOnce(undefined);

      await expect(
        service.changePassword("user-1", "old", "new"),
      ).resolves.toBeUndefined();

      expect(userProfileServiceMock.changePassword).toHaveBeenCalledWith(
        "user-1",
        "old",
        "new",
      );
    });
  });

  describe("updateUserStatus", () => {
    it("should delegate status updates", async () => {
      userAdminAccountServiceMock.updateUserStatus.mockResolvedValueOnce({
        id: "user-1",
      } as never);

      await expect(
        service.updateUserStatus("user-1", UserStatus.DEACTIVATED),
      ).resolves.toEqual({ id: "user-1" });

      expect(userAdminAccountServiceMock.updateUserStatus).toHaveBeenCalledWith(
        "user-1",
        UserStatus.DEACTIVATED,
      );
    });
  });

  describe("removeUser", () => {
    it("should delegate removeUser", async () => {
      userAdminAccountServiceMock.removeUser.mockResolvedValueOnce(
        undefined as never,
      );

      await expect(service.removeUser("user-1")).resolves.toBeUndefined();
      expect(userAdminAccountServiceMock.removeUser).toHaveBeenCalledWith(
        "user-1",
      );
    });
  });

  describe("resendTempPassword", () => {
    it("should delegate resendTempPassword", async () => {
      userAdminAccountServiceMock.resendTempPassword.mockResolvedValueOnce(
        undefined as never,
      );

      await expect(
        service.resendTempPassword("user-1"),
      ).resolves.toBeUndefined();

      expect(
        userAdminAccountServiceMock.resendTempPassword,
      ).toHaveBeenCalledWith("user-1");
    });
  });
});
