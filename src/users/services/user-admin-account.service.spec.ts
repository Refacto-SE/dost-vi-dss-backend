import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";
import { UsersRepository } from "@/users/repositories";
import { MailService } from "@/users/mail/mail.service";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";

describe("UserAdminAccountService", () => {
  let service: UserAdminAccountService;
  let usersRepositoryMock: jest.Mocked<UsersRepository>;
  let mailServiceMock: jest.Mocked<MailService>;
  let passwordHelperMock: jest.Mocked<UserPasswordHelperService>;

  const fixedNow = new Date("2026-04-13T08:00:00.000Z");

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixedNow);

    usersRepositoryMock = {
      findOneByEmail: jest.fn(),
      createUser: jest.fn(),
      deleteUserById: jest.fn(),
      findStatusViewById: jest.fn(),
      executeDeactivationWithSessionRevoke: jest.fn(),
      updateStatusViewById: jest.fn(),
      findOneById: jest.fn(),
      deleteUserWithStatusViewById: jest.fn(),
      updateUserById: jest.fn(),
      revokeActiveSessionsByUserId: jest.fn(),
    } as any;

    mailServiceMock = {
      sendTemporaryPasswordEmail: jest.fn(),
    } as any;

    passwordHelperMock = {
      hashPassword: jest.fn(),
      generateTemporaryPassword: jest.fn(),
    } as any;

    service = new UserAdminAccountService(
      usersRepositoryMock,
      mailServiceMock,
      passwordHelperMock,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("createUser", () => {
    it("should create a user after hashing the password", async () => {
      usersRepositoryMock.findOneByEmail.mockResolvedValueOnce(null as never);
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "hashed-pass" as never,
      );
      usersRepositoryMock.createUser.mockResolvedValueOnce({
        id: "user-1",
        name: "New User",
        email: "new@test.com",
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "Office",
        position: "Position",
      } as never);

      const result = await service.createUser(
        "New User",
        "new@test.com",
        "plain-pass",
        Role.EVALUATOR,
        "Office",
        "Position",
      );

      expect(passwordHelperMock.hashPassword).toHaveBeenCalledWith(
        "plain-pass",
      );
      expect(usersRepositoryMock.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "New User",
          email: "new@test.com",
          password_hash: "hashed-pass",
          role: Role.EVALUATOR,
          status: UserStatus.ACTIVE,
        }),
      );
      expect(result).toEqual({
        id: "user-1",
        name: "New User",
        email: "new@test.com",
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "Office",
        position: "Position",
      });
    });

    it("should reject createUser when the email already exists", async () => {
      usersRepositoryMock.findOneByEmail.mockResolvedValueOnce({
        id: "user-1",
      } as never);

      await expect(
        service.createUser(
          "New User",
          "new@test.com",
          "plain-pass",
          Role.ADMIN,
          "Office",
          "Position",
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe("adminAddUser", () => {
    it("should create an admin-added user and send the temporary password email", async () => {
      usersRepositoryMock.findOneByEmail.mockResolvedValueOnce(null as never);
      passwordHelperMock.generateTemporaryPassword.mockReturnValueOnce(
        "Temp123!",
      );
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "temp-hash" as never,
      );
      usersRepositoryMock.createUser.mockResolvedValueOnce({
        id: "user-2",
        name: "New Admin",
        email: "admin2@test.com",
        role: Role.ADMIN,
        status: UserStatus.PENDING,
        office: "Office",
        position: "Position",
      } as never);
      mailServiceMock.sendTemporaryPasswordEmail.mockResolvedValueOnce({
        messageId: "msg-1",
      } as never);

      const result = await service.adminAddUser(
        "New Admin",
        "admin2@test.com",
        Role.ADMIN,
        "Office",
        "Position",
      );

      expect(passwordHelperMock.generateTemporaryPassword).toHaveBeenCalled();
      expect(usersRepositoryMock.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          password_hash: "temp-hash",
          password_must_change: true,
          status: UserStatus.PENDING,
        }),
      );
      expect(mailServiceMock.sendTemporaryPasswordEmail).toHaveBeenCalledWith(
        "admin2@test.com",
        "Temp123!",
        expect.any(Date),
        false,
      );
      expect(result).toEqual({
        id: "user-2",
        name: "New Admin",
        email: "admin2@test.com",
        role: Role.ADMIN,
        status: UserStatus.PENDING,
        office: "Office",
        position: "Position",
      });
    });

    it("should roll back admin-added users when email delivery fails", async () => {
      usersRepositoryMock.findOneByEmail.mockResolvedValueOnce(null as never);
      passwordHelperMock.generateTemporaryPassword.mockReturnValueOnce(
        "Temp123!",
      );
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "temp-hash" as never,
      );
      usersRepositoryMock.createUser.mockResolvedValueOnce({
        id: "user-3",
        name: "New Admin",
        email: "admin3@test.com",
        role: Role.ADMIN,
        status: UserStatus.PENDING,
        office: "Office",
        position: "Position",
      } as never);
      mailServiceMock.sendTemporaryPasswordEmail.mockRejectedValueOnce(
        new Error("SMTP failed"),
      );

      await expect(
        service.adminAddUser(
          "New Admin",
          "admin3@test.com",
          Role.ADMIN,
          "Office",
          "Position",
        ),
      ).rejects.toThrow(InternalServerErrorException);

      expect(usersRepositoryMock.deleteUserById).toHaveBeenCalledWith("user-3");
    });
  });

  describe("updateUserStatus", () => {
    it("should return the current status view when no status change is needed", async () => {
      usersRepositoryMock.findStatusViewById.mockResolvedValueOnce({
        id: "user-1",
        name: "John Admin",
        email: "admin@test.com",
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
      } as never);

      await expect(
        service.updateUserStatus("user-1", UserStatus.ACTIVE),
      ).resolves.toEqual({
        id: "user-1",
        name: "John Admin",
        email: "admin@test.com",
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
      });
    });

    it("should deactivate users through the session-revoke path", async () => {
      usersRepositoryMock.findStatusViewById.mockResolvedValueOnce({
        id: "user-1",
        name: "John Admin",
        email: "admin@test.com",
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
      } as never);
      usersRepositoryMock.executeDeactivationWithSessionRevoke.mockResolvedValueOnce(
        { id: "user-1", status: UserStatus.DEACTIVATED } as never,
      );

      await expect(
        service.updateUserStatus("user-1", UserStatus.DEACTIVATED),
      ).resolves.toEqual({ id: "user-1", status: UserStatus.DEACTIVATED });

      expect(
        usersRepositoryMock.executeDeactivationWithSessionRevoke,
      ).toHaveBeenCalledWith("user-1");
    });
  });

  describe("removeUser", () => {
    it("should delete existing users and throw when missing", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(null as never);
      await expect(service.removeUser("missing")).rejects.toThrow(
        NotFoundException,
      );

      usersRepositoryMock.findOneById.mockResolvedValueOnce({
        id: "user-1",
      } as never);
      usersRepositoryMock.deleteUserWithStatusViewById.mockResolvedValueOnce({
        id: "user-1",
        status: UserStatus.ACTIVE,
      } as never);

      await expect(service.removeUser("user-1")).resolves.toBeUndefined();
      expect(
        usersRepositoryMock.deleteUserWithStatusViewById,
      ).toHaveBeenCalledWith("user-1");
    });
  });

  describe("resendTempPassword", () => {
    it("should resend temporary passwords only for expired users", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce({
        id: "user-1",
        email: "expired@test.com",
        status: UserStatus.PENDING,
        password_must_change: true,
        password_change_deadline_at: new Date("2026-04-12T08:00:00.000Z"),
        password_hash: "old-hash",
        temporary_password_issued_at: new Date("2026-04-11T08:00:00.000Z"),
      } as never);
      usersRepositoryMock.updateUserById.mockResolvedValueOnce({
        id: "user-1",
        email: "expired@test.com",
        status: UserStatus.EXPIRED,
        password_must_change: true,
        password_change_deadline_at: new Date("2026-04-12T08:00:00.000Z"),
        password_hash: "old-hash",
        temporary_password_issued_at: new Date("2026-04-11T08:00:00.000Z"),
      } as never);
      passwordHelperMock.generateTemporaryPassword.mockReturnValueOnce(
        "Temp456!",
      );
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "new-hash" as never,
      );
      mailServiceMock.sendTemporaryPasswordEmail.mockResolvedValueOnce({
        messageId: "msg-2",
      } as never);

      await expect(
        service.resendTempPassword("user-1"),
      ).resolves.toBeUndefined();

      expect(
        usersRepositoryMock.revokeActiveSessionsByUserId,
      ).toHaveBeenCalledWith("user-1");
      expect(mailServiceMock.sendTemporaryPasswordEmail).toHaveBeenCalledWith(
        "expired@test.com",
        "Temp456!",
        expect.any(Date),
        true,
      );
    });

    it("should reject resendTempPassword when the user is not eligible", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce({
        id: "user-1",
        email: "active@test.com",
        status: UserStatus.ACTIVE,
        password_must_change: false,
        password_change_deadline_at: null,
        password_hash: "hash",
        temporary_password_issued_at: null,
      } as never);

      await expect(service.resendTempPassword("user-1")).rejects.toThrow(
        BadRequestException,
      );
    });

    it("should roll back to previous state when resend email delivery fails", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce({
        id: "user-9",
        email: "expired9@test.com",
        status: UserStatus.EXPIRED,
        password_must_change: true,
        password_change_deadline_at: new Date("2026-04-12T08:00:00.000Z"),
        password_hash: "old-hash-9",
        temporary_password_issued_at: new Date("2026-04-11T08:00:00.000Z"),
      } as never);

      passwordHelperMock.generateTemporaryPassword.mockReturnValueOnce(
        "Temp789!",
      );
      passwordHelperMock.hashPassword.mockResolvedValueOnce(
        "new-hash-9" as never,
      );

      usersRepositoryMock.updateUserById
        .mockResolvedValueOnce({
          id: "user-9",
          email: "expired9@test.com",
          status: UserStatus.PENDING,
          password_must_change: true,
          password_change_deadline_at: new Date("2026-04-16T08:00:00.000Z"),
          password_hash: "new-hash-9",
          temporary_password_issued_at: new Date("2026-04-13T08:00:00.000Z"),
        } as never)
        .mockResolvedValueOnce({
          id: "user-9",
          email: "expired9@test.com",
          status: UserStatus.EXPIRED,
          password_must_change: true,
          password_change_deadline_at: new Date("2026-04-12T08:00:00.000Z"),
          password_hash: "old-hash-9",
          temporary_password_issued_at: new Date("2026-04-11T08:00:00.000Z"),
        } as never);

      mailServiceMock.sendTemporaryPasswordEmail.mockRejectedValueOnce(
        new Error("SMTP unavailable"),
      );

      await expect(service.resendTempPassword("user-9")).rejects.toThrow(
        InternalServerErrorException,
      );

      expect(
        usersRepositoryMock.revokeActiveSessionsByUserId,
      ).toHaveBeenCalledWith("user-9");
      expect(usersRepositoryMock.updateUserById).toHaveBeenNthCalledWith(
        2,
        "user-9",
        expect.objectContaining({
          password_hash: "old-hash-9",
          status: UserStatus.EXPIRED,
        }),
      );
    });
  });
});
