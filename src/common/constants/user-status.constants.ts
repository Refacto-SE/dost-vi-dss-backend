/**
 * User Status Constants
 * Centralized user status definitions matching Prisma UserStatus enum
 */

export const USER_STATUS = {
  ACTIVE: "ACTIVE",
  DEACTIVATED: "DEACTIVATED",
  PENDING: "PENDING",
  EXPIRED: "EXPIRED",
} as const;

export type UserStatusType = (typeof USER_STATUS)[keyof typeof USER_STATUS];

/**
 * User status arrays for common use cases
 */
export const ALL_USER_STATUSES = Object.values(USER_STATUS);
