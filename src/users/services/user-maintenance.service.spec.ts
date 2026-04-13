import { Logger } from "@nestjs/common";
import { UserMaintenanceService } from "@/users/services/user-maintenance.service";
import { UsersRepository } from "@/users/repositories";
import { UserStatus } from "@/generated/prisma/enums";

describe("UserMaintenanceService", () => {
  let service: UserMaintenanceService;
  let usersRepositoryMock: jest.Mocked<UsersRepository>;
  let loggerSpy: jest.SpyInstance;

  beforeEach(() => {
    usersRepositoryMock = {
      findOverduePendingUserIds: jest.fn(),
      updateUsersStatusByIds: jest.fn(),
      revokeActiveSessionsByUserIds: jest.fn(),
    } as any;

    service = new UserMaintenanceService(usersRepositoryMock);
    loggerSpy = jest.spyOn(Logger.prototype, "log").mockImplementation();
  });

  afterEach(() => {
    loggerSpy.mockRestore();
  });

  describe("expireOverduePendingUsers", () => {
    it("should do nothing when no overdue users exist", async () => {
      usersRepositoryMock.findOverduePendingUserIds.mockResolvedValueOnce(
        [] as never,
      );

      await expect(
        service.expireOverduePendingUsers(),
      ).resolves.toBeUndefined();

      expect(usersRepositoryMock.updateUsersStatusByIds).not.toHaveBeenCalled();
      expect(
        usersRepositoryMock.revokeActiveSessionsByUserIds,
      ).not.toHaveBeenCalled();
    });

    it("should expire overdue users and revoke their sessions", async () => {
      usersRepositoryMock.findOverduePendingUserIds.mockResolvedValueOnce([
        { id: "user-1" },
        { id: "user-2" },
      ] as never);
      usersRepositoryMock.updateUsersStatusByIds.mockResolvedValueOnce({
        count: 2,
      } as never);
      usersRepositoryMock.revokeActiveSessionsByUserIds.mockResolvedValueOnce(
        undefined as never,
      );

      await expect(
        service.expireOverduePendingUsers(),
      ).resolves.toBeUndefined();

      expect(usersRepositoryMock.updateUsersStatusByIds).toHaveBeenCalledWith(
        ["user-1", "user-2"],
        UserStatus.EXPIRED,
      );
      expect(
        usersRepositoryMock.revokeActiveSessionsByUserIds,
      ).toHaveBeenCalledWith(["user-1", "user-2"]);
      expect(loggerSpy).toHaveBeenCalledTimes(1);
    });

    it("should still revoke sessions even when the update count is zero", async () => {
      usersRepositoryMock.findOverduePendingUserIds.mockResolvedValueOnce([
        { id: "user-1" },
      ] as never);
      usersRepositoryMock.updateUsersStatusByIds.mockResolvedValueOnce({
        count: 0,
      } as never);
      usersRepositoryMock.revokeActiveSessionsByUserIds.mockResolvedValueOnce(
        undefined as never,
      );

      await expect(
        service.expireOverduePendingUsers(),
      ).resolves.toBeUndefined();

      expect(loggerSpy).not.toHaveBeenCalled();
    });
  });
});
