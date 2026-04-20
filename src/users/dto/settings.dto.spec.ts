import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import {
  ChangePasswordDto,
  ChangeProfileInfoDto,
} from "@/users/dto/settings.dto";

const hasError = (
  errors: Awaited<ReturnType<typeof validate>>,
  property: string,
  constraint?: string,
) =>
  errors.some(
    (e) =>
      e.property === property &&
      (!constraint || Boolean(e.constraints?.[constraint])),
  );

describe("settings.dto validation", () => {
  describe("ChangePasswordDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(ChangePasswordDto, {
        current_password: "oldPassword123",
        new_password: "newPassword123",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects empty and short passwords", async () => {
      const dto = plainToInstance(ChangePasswordDto, {
        current_password: "",
        new_password: "short",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "current_password", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "current_password", "minLength")).toBe(true);
      expect(hasError(errors, "new_password", "minLength")).toBe(true);
    });

    it("rejects non-string passwords", async () => {
      const dto = plainToInstance(ChangePasswordDto, {
        current_password: 12345678,
        new_password: 12345678,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "current_password", "isString")).toBe(true);
      expect(hasError(errors, "new_password", "isString")).toBe(true);
    });
  });

  describe("ChangeProfileInfoDto", () => {
    it("accepts valid partial payloads", async () => {
      const dto = plainToInstance(ChangeProfileInfoDto, {
        new_name: "Updated Name",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("accepts empty payload because all fields are optional", async () => {
      const dto = plainToInstance(ChangeProfileInfoDto, {});

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects empty-string optional fields", async () => {
      const dto = plainToInstance(ChangeProfileInfoDto, {
        new_name: "",
        new_office: "",
        new_position: "",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "new_name", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "new_office", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "new_position", "isNotEmpty")).toBe(true);
    });

    it("rejects non-string optional fields when provided", async () => {
      const dto = plainToInstance(ChangeProfileInfoDto, {
        new_name: 1,
        new_office: 2,
        new_position: 3,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "new_name", "isString")).toBe(true);
      expect(hasError(errors, "new_office", "isString")).toBe(true);
      expect(hasError(errors, "new_position", "isString")).toBe(true);
    });
  });
});
