/**
 * User Roles Constants
 * Centralized role definitions matching Prisma Role enum
 */

export const ROLES = {
  ADMIN: "ADMIN",
  EVALUATOR: "EVALUATOR",
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];

/**
 * Role arrays for common use cases
 */
export const ALL_ROLES = Object.values(ROLES);
export const ADMIN_ONLY = [ROLES.ADMIN] as const;
export const EVALUATOR_AND_ADMIN = [ROLES.EVALUATOR, ROLES.ADMIN] as const;
