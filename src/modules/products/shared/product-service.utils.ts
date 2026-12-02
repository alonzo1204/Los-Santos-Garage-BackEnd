
import { z } from 'zod';

import { ProductServiceError } from './product-service.error';

// ========================================
// PAGINATION
// ========================================

export interface PaginationQuery {
    page: number;
    limit: number;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export const getPagination = (
    query: PaginationQuery
) => ({
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
});

export const buildPaginationMeta = (
    total: number,
    query: PaginationQuery
): PaginationMeta => {
    const totalPages = Math.ceil(total / query.limit);

    return {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPreviousPage: query.page > 1,
    };
};

// ========================================
// SLUG
// ========================================

export const generateProductSlug = (
    value: string
): string => {
    const slug = value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    if (!slug) {
        throw new ProductServiceError(
            400,
            'INVALID_SLUG',
            'Unable to generate a valid slug'
        );
    }

    return slug;
};

// ========================================
// SEARCH
// ========================================

export const escapeLikePattern = (
    value: string
): string =>
    value.replace(/[\\%_]/g, '\\$&');

// ========================================
// COMMON QUERY SCHEMA
// ========================================

export const catalogListQuerySchema = z.object({
    page: z.coerce
        .number()
        .int()
        .min(1)
        .max(10000)
        .default(1),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20),

    search: z
        .string()
        .trim()
        .min(1)
        .max(150)
        .optional(),

    isActive: z
        .enum(['true', 'false'])
        .transform((value) => value === 'true')
        .optional(),

    sortBy: z.enum([
        'name_asc',
        'name_desc',
        'newest',
        'oldest',
    ]).default('name_asc'),
}).strict();

export type CatalogListQuery =
    z.infer<typeof catalogListQuerySchema>;

export const idParamsSchema = z.object({
    id: z.string().uuid(),
}).strict();

export const changeActiveStatusSchema = z.object({
    isActive: z.boolean(),
}).strict();
