export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}

export class PaginatedResponseDto<T> {
  data!: T[];
  pagination!: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}
