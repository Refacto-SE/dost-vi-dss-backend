import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { Role, UserStatus } from "@/generated/prisma/enums";
import {
  AllUsersDto,
  CreateUserDto,
  GetUsersQueryDto,
  UpdateUserStatusDto,
  UsersSummaryDto,
} from "@/users/dto/users-management.dto";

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

describe("users-management.dto validation", () => {
  describe("UsersSummaryDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(UsersSummaryDto, {
        total_users: 10,
        total_administrators: 2,
        total_evaluators: 8,
        total_evaluations: 100,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects negative and non-integer counts", async () => {
      const dto = plainToInstance(UsersSummaryDto, {
        total_users: -1,
        total_administrators: 1.2,
        total_evaluators: -5,
        total_evaluations: 2.3,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "total_users", "min")).toBe(true);
      expect(hasError(errors, "total_administrators", "isInt")).toBe(true);
      expect(hasError(errors, "total_evaluators", "min")).toBe(true);
      expect(hasError(errors, "total_evaluations", "isInt")).toBe(true);
    });
  });

  describe("AllUsersDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(AllUsersDto, {
        id: "u-1",
        name: "John Doe",
        email: "john@example.com",
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        created_at: "2026-04-01T10:30:00.000Z",
        office: "Central Office",
        position: "Manager",
        evaluation_count: 5,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid email, enums, date, and count", async () => {
      const dto = plainToInstance(AllUsersDto, {
        id: "",
        name: "",
        email: "bad-email",
        role: "BAD_ROLE",
        status: "BAD_STATUS",
        created_at: "not-a-date",
        office: "",
        position: "",
        evaluation_count: -1,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "id", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "name", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "email", "isEmail")).toBe(true);
      expect(hasError(errors, "role", "isEnum")).toBe(true);
      expect(hasError(errors, "status", "isEnum")).toBe(true);
      expect(hasError(errors, "created_at", "isDateString")).toBe(true);
      expect(hasError(errors, "office", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "position", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "evaluation_count", "min")).toBe(true);
    });
  });

  describe("CreateUserDto", () => {
    it("accepts valid payload", async () => {
      const dto = plainToInstance(CreateUserDto, {
        name: "Jane Smith",
        email: "jane@example.com",
        role: Role.EVALUATOR,
        office: "DOST Region VI",
        position: "Evaluator",
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid field values", async () => {
      const dto = plainToInstance(CreateUserDto, {
        name: "",
        email: "not-an-email",
        role: "INVALID",
        office: "",
        position: "",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "name", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "email", "isEmail")).toBe(true);
      expect(hasError(errors, "role", "isEnum")).toBe(true);
      expect(hasError(errors, "office", "isNotEmpty")).toBe(true);
      expect(hasError(errors, "position", "isNotEmpty")).toBe(true);
    });
  });

  describe("UpdateUserStatusDto", () => {
    it("accepts valid UserStatus value", async () => {
      const dto = plainToInstance(UpdateUserStatusDto, {
        status: UserStatus.DEACTIVATED,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects invalid status with custom message", async () => {
      const dto = plainToInstance(UpdateUserStatusDto, {
        status: "INVALID_STATUS",
      });

      const errors = await validate(dto);

      expect(hasError(errors, "status", "isEnum")).toBe(true);
      const statusError = errors.find((e) => e.property === "status");
      expect(statusError?.constraints?.isEnum).toBe(
        "Invalid user status value",
      );
    });
  });

  describe("GetUsersQueryDto", () => {
    it("accepts defaults when payload is empty", async () => {
      const dto = plainToInstance(GetUsersQueryDto, {});

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(5);
    });

    it("transforms page and limit to numbers", async () => {
      const dto = plainToInstance(GetUsersQueryDto, {
        page: "2",
        limit: "3",
        search: "john",
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(3);
    });

    it("rejects invalid pagination and search types", async () => {
      const dto = plainToInstance(GetUsersQueryDto, {
        page: 0,
        limit: 6,
        search: 123,
      });

      const errors = await validate(dto);

      expect(hasError(errors, "page", "min")).toBe(true);
      expect(hasError(errors, "limit", "max")).toBe(true);
      expect(hasError(errors, "search", "isString")).toBe(true);
    });
  });
});
