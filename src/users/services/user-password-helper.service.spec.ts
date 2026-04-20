import * as bcrypt from "bcrypt";
import { randomInt } from "crypto";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";

jest.mock("bcrypt", () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock("crypto", () => ({
  randomInt: jest.fn(),
}));

describe("UserPasswordHelperService", () => {
  let service: UserPasswordHelperService;
  type RandomIntSync = (max: number) => number;

  const bcryptMock = bcrypt as jest.Mocked<typeof bcrypt>;
  const randomIntMock =
    randomInt as unknown as jest.MockedFunction<RandomIntSync>;

  beforeEach(() => {
    service = new UserPasswordHelperService();
    jest.clearAllMocks();
    randomIntMock.mockReturnValue(2);
  });

  describe("hashPassword", () => {
    it("should hash passwords through bcrypt", async () => {
      bcryptMock.hash.mockResolvedValueOnce("hashed-password" as never);

      await expect(service.hashPassword("secret")).resolves.toBe(
        "hashed-password",
      );

      expect(bcryptMock.hash).toHaveBeenCalledWith("secret", 10);
    });
  });

  describe("comparePassword", () => {
    it("should compare passwords through bcrypt", async () => {
      bcryptMock.compare.mockResolvedValueOnce(true as never);

      await expect(service.comparePassword("plain", "hash")).resolves.toBe(
        true,
      );

      expect(bcryptMock.compare).toHaveBeenCalledWith("plain", "hash");
    });
  });

  describe("generateTemporaryPassword", () => {
    it("should generate a 12-character temporary password with all required character classes", () => {
      const password = service.generateTemporaryPassword();

      expect(password).toHaveLength(12);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[23456789]/);
      expect(password).toMatch(/[!@#$%^&*]/);
    });

    it("should respect a custom length", () => {
      const password = service.generateTemporaryPassword(16);

      expect(password).toHaveLength(16);
    });
  });
});
