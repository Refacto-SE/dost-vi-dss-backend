/**
 * Standard API Response Interface
 * Ensures consistent response structure across all endpoints
 */
export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message: string;
  timestamp: string;
  path: string;
  correlationId: string;
  data?: T;
  meta?: PaginationMeta;
  errors?: Record<string, string[]> | string[];
}

/**
 * Pagination metadata for list responses
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  itemCount: number;
  pageCount: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
