import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { Role } from "@/generated/prisma/enums";

import { AuthPayloadDto } from "./auth.dto";
import { SignupPayloadDto } from "./signup.dto";

describe("Auth DTO validation", () => {
  describe("AuthPayloadDto", () => {
    it("accepts valid input", async () => {
      const dto = plainToInstance(AuthPayloadDto, {
        email: "admin@example.com",
        password: "admin123",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid email and short password", async () => {
      const dto = plainToInstance(AuthPayloadDto, {
        email: "not-an-email",
        password: "short",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(2);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining(["email", "password"]),
      );
    });
  });

  describe("SignupPayloadDto", () => {
    it("accepts valid input", async () => {
      const dto = plainToInstance(SignupPayloadDto, {
        name: "Juan Dela Cruz",
        email: "juan.delacruz@dost.gov.ph",
        password: "SecureP@ss123",
        role: Role.EVALUATOR,
        office: "DOST Regional Office VI",
        position: "Worker",
      });

      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects invalid fields", async () => {
      const dto = plainToInstance(SignupPayloadDto, {
        name: "",
        email: "not-an-email",
        password: "short",
        role: "INVALID_ROLE",
        office: "",
        position: "",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(6);
      expect(errors.map((error) => error.property)).toEqual(
        expect.arrayContaining([
          "name",
          "email",
          "password",
          "role",
          "office",
          "position",
        ]),
      );
    });
  });
});
