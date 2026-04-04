/**
 * Project Status Constants
 * Centralized project status definitions matching Prisma ProjectStatus enum
 */

export const PROJECT_STATUS = {
  INPROGRESS: "INPROGRESS",
  TERMINATED: "TERMINATED",
  GRADUATED: "GRADUATED",
  WITHDRAWN: "WITHDRAWN",
} as const;

export type ProjectStatusType =
  (typeof PROJECT_STATUS)[keyof typeof PROJECT_STATUS];

/**
 * Project status arrays for common use cases
 */
export const ALL_PROJECT_STATUSES = Object.values(PROJECT_STATUS);

/**
 * Helper to determine repayment success based on project status
 * @param status - The project status
 * @returns 1 for GRADUATED, 0 for other statuses
 */
export function getRepaymentSuccess(status: ProjectStatusType): number {
  return status === PROJECT_STATUS.GRADUATED ? 1 : 0;
}
