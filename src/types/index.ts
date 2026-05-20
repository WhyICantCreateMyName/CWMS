export * from './user';

export interface QueryParams {
    page?: number;
    limit?: number;
    keyword?: string;
    status?: string;
}

export interface PaginationResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}
