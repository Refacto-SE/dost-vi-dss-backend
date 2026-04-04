import { Test, TestingModule } from "@nestjs/testing";
import { UserPasswordService } from "@/users/user-password.service";
import { PrismaService } from "@/prisma/prisma.service";
import { MailService } from "@/users/mail/mail.service";
import {
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";

// Mock bcrypt
jest.mock("bcrypt", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe("UserPasswordService", () => {
  let service: UserPasswordService;

  const prismaMock = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mailServiceMock = {
    sendTemporaryPasswordEmail: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserPasswordService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: MailService, useValue: mailServiceMock },
      ],
    }).compile();

    service = module.get<UserPasswordService>(UserPasswordService);
  });

  describe("generateTemporaryPassword", () => {
    it("should generate a password of the specified length", () => {
      const password = service.generateTemporaryPassword(12);
      expect(password.length).toBe(12);
    });

    it("should include at least one uppercase letter", () => {
      const password = service.generateTemporaryPassword();
      expect(/[A-Z]/.test(password)).toBe(true);
    });

    it("should include at least one lowercase letter", () => {
      const password = service.generateTemporaryPassword();
      expect(/[a-z]/.test(password)).toBe(true);
    });

    it("should include at least one number", () => {
      const password = service.generateTemporaryPassword();
      expect(/[0-9]/.test(password)).toBe(true);
    });

    it("should include at least one symbol", () => {
      const password = service.generateTemporaryPassword();
      expect(/[!@#$%^&*]/.test(password)).toBe(true);
    });
  });

  describe("hashPassword", () => {
    it("should hash the password using bcrypt", async () => {
      const mockHash = "hashedPassword123";
      (bcrypt.hash as jest.Mock).mockResolvedValue(mockHash);

      const result = await service.hashPassword("plainPassword");

      expect(bcrypt.hash).toHaveBeenCalledWith("plainPassword", 10);
      expect(result).toBe(mockHash);
    });
  });

  describe("comparePassword", () => {
    it("should return true for matching passwords", async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.comparePassword("plain", "hashed");

      expect(bcrypt.compare).toHaveBeenCalledWith("plain", "hashed");
      expect(result).toBe(true);
    });

    it("should return false for non-matching passwords", async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await service.comparePassword("wrong", "hashed");

      expect(result).toBe(false);
    });
  });

  describe("changePassword", () => {
    it("should throw NotFoundException if user does not exist", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changePassword("userId", "current", "newPass"),
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw BadRequestException if new password is same as current", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "userId",
        password_hash: "hashedCurrent",
      });

      await expect(
        service.changePassword("userId", "samePassword", "samePassword"),
      ).rejects.toThrow(BadRequestException);
    });

    it("should throw UnauthorizedException if current password is incorrect", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "userId",
        password_hash: "hashedCurrent",
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.changePassword("userId", "wrongCurrent", "newPass"),
      ).rejects.toThrow(UnauthorizedException);
    });

    it("should update password and clear temp password flags", async () => {
      const user = {
        id: "userId",
        password_hash: "hashedCurrent",
        status: "ACTIVE",
      };
      prismaMock.user.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashedNew");

      await service.changePassword("userId", "currentPass", "newPass");

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "userId" },
        data: expect.objectContaining({
          password_hash: "hashedNew",
          password_must_change: false,
          password_change_deadline_at: null,
          temporary_password_issued_at: null,
        }),
      });
    });

    it("should activate PENDING user upon password change", async () => {
      const user = {
        id: "userId",
        password_hash: "hashedCurrent",
        status: "PENDING",
      };
      prismaMock.user.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashedNew");

      await service.changePassword("userId", "currentPass", "newPass");

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "userId" },
        data: expect.objectContaining({
          status: "ACTIVE",
        }),
      });
    });
  });

  describe("createTemporaryPasswordData", () => {
    it("should return temporary password data with all required fields", async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashedTemp");

      const result = await service.createTemporaryPasswordData();

      expect(result).toHaveProperty("temporaryPassword");
      expect(result).toHaveProperty("passwordHash", "hashedTemp");
      expect(result).toHaveProperty("passwordChangeDeadlineAt");
      expect(result).toHaveProperty("issuedAt");
      expect(result.passwordChangeDeadlineAt instanceof Date).toBe(true);
      expect(result.issuedAt instanceof Date).toBe(true);
    });
  });
});
