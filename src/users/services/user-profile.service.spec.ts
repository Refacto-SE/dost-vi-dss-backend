import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { UserStatus } from "@/generated/prisma/enums";
import { UserProfileService } from "@/users/services/user-profile.service";
import { UsersRepository } from "@/users/repositories";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";

describe("UserProfileService", () => {
  let service: UserProfileService;
  let usersRepositoryMock: jest.Mocked<UsersRepository>;
  let passwordHelperMock: jest.Mocked<UserPasswordHelperService>;

  const mockUser = {
    id: "user-1",
    name: "John Admin",
    office: "Main Office",
    position: "Administrator",
    password_hash: "current-hash",
    status: UserStatus.ACTIVE,
    is_first_login: true,
  };

  beforeEach(() => {
    usersRepositoryMock = {
      findOneById: jest.fn(),
      findUserTourInfoById: jest.fn(),
      updateUserById: jest.fn(),
    } as any;

    passwordHelperMock = {
      comparePassword: jest.fn(),
      hashPassword: jest.fn(),
    } as any;

    service = new UserProfileService(usersRepositoryMock, passwordHelperMock);
    jest.clearAllMocks();
  });

  describe("update", () => {
    it("should update an existing user", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);
      usersRepositoryMock.updateUserById.mockResolvedValueOnce(
        mockUser as never,
      );

      await expect(service.update("user-1", { name: "Updated" })).resolves.toBe(
        mockUser,
      );

      expect(usersRepositoryMock.updateUserById).toHaveBeenCalledWith(
        "user-1",
        {
          name: "Updated",
        },
      );
    });

    it("should throw when update target is missing", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(null as never);

      await expect(
        service.update("missing", { name: "Updated" }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("completeTour", () => {
    it("should complete the tour only for first-login users", async () => {
      usersRepositoryMock.findUserTourInfoById.mockResolvedValueOnce({
        id: "user-1",
        is_first_login: true,
      } as never);

      await expect(service.completeTour("user-1")).resolves.toBeUndefined();
      expect(usersRepositoryMock.updateUserById).toHaveBeenCalledWith(
        "user-1",
        { is_first_login: false },
      );

      usersRepositoryMock.findUserTourInfoById.mockResolvedValueOnce({
        id: "user-1",
        is_first_login: false,
      } as never);

      await expect(service.completeTour("user-1")).resolves.toBeUndefined();
      expect(usersRepositoryMock.updateUserById).toHaveBeenCalledTimes(1);
    });
  });

  describe("changeProfileInfo", () => {
    it("should throw when no profile fields change", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);

      await expect(
        service.changeProfileInfo(
          "user-1",
          mockUser.name,
          mockUser.office,
          mockUser.position,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it("should change only the fields that differ", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);

      await expect(
        service.changeProfileInfo("user-1", "Updated Name", undefined, "Lead"),
      ).resolves.toBeUndefined();

      expect(usersRepositoryMock.updateUserById).toHaveBeenCalledWith(
        "user-1",
        {
          name: "Updated Name",
          position: "Lead",
        },
      );
    });
  });

  describe("changePassword", () => {
    it("should validate current password before changing it", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);
      passwordHelperMock.comparePassword.mockResolvedValueOnce(false as never);

      await expect(
        service.changePassword("user-1", "wrong", "new-password"),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("should hash and store a new password, activating pending users", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce({
        ...mockUser,
        status: UserStatus.PENDING,
      } as never);
      passwordHelperMock.comparePassword.mockResolvedValueOnce(true as never);
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "new-hash" as never,
      );

      await expect(
        service.changePassword("user-1", "current", "new-password"),
      ).resolves.toBeUndefined();

      expect(passwordHelperMock.hashPassword).toHaveBeenCalledWith(
        "new-password",
      );
      expect(usersRepositoryMock.updateUserById).toHaveBeenCalledWith(
        "user-1",
        expect.objectContaining({
          password_hash: "new-hash",
          password_must_change: false,
          password_change_deadline_at: null,
          temporary_password_issued_at: null,
          status: UserStatus.ACTIVE,
        }),
      );
    });

    it("should reject reuse of the current password", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);

      await expect(
        service.changePassword("user-1", "same", "same"),
      ).rejects.toThrow(BadRequestException);
    });

    it("should throw when the user is missing for password changes", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(null as never);

      await expect(
        service.changePassword("missing", "current", "new-password"),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
