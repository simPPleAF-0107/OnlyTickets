/** Standard API response envelope shared across backend and client layers. */

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  message: string;
  code?: string;
  errors?: ApiFieldError[];
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface ApiMeta {
  request_id?: string;
  page?: number;
  page_size?: number;
  pagination?: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiErrorBody;
  meta?: ApiMeta;
}
