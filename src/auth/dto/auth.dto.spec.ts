import "reflect-metadata";

import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { AuthPayloadDto } from "./auth.dto";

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
});
