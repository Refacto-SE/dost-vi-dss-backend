import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { TempPasswordRestrictionGuard } from "@/auth/guards/temp-password-restriction.guard";

describe("TempPasswordRestrictionGuard", () => {
  const createContext = (user?: Record<string, unknown>) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn(() => ({
        getRequest: jest.fn(() => ({ user })),
      })),
    }) as any;

  it("blocks password_change_only tokens even after the DB flag is cleared", () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === "allowTempPasswordToken") return false;
        return false;
      }),
    } as unknown as Reflector;

    const guard = new TempPasswordRestrictionGuard(reflector);

    expect(() =>
      guard.canActivate(
        createContext({
          password_must_change: false,
          token_scope: "password_change_only",
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it("allows full-access tokens", () => {
    const reflector = {
      getAllAndOverride: jest.fn(() => false),
    } as unknown as Reflector;

    const guard = new TempPasswordRestrictionGuard(reflector);

    expect(
      guard.canActivate(
        createContext({
          password_must_change: false,
          token_scope: "full_access",
        }),
      ),
    ).toBe(true);
  });

  it("allows routes marked with AllowTempPasswordToken", () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) => {
        if (key === "allowTempPasswordToken") return true;
        return false;
      }),
    } as unknown as Reflector;

    const guard = new TempPasswordRestrictionGuard(reflector);

    expect(
      guard.canActivate(
        createContext({
          password_must_change: true,
          token_scope: "password_change_only",
        }),
      ),
    ).toBe(true);
  });
});
