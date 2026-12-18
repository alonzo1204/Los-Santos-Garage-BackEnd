
import { z } from 'zod';

import {
    PRODUCT_TYPES,
    PRODUCT_CURRENCIES,
    PRODUCT_AVAILABILITIES,
    LISTING_STATUSES,
} from './product.constants';

import {
    uuidSchema,
    moneySchema,
    compareMoney,
} from './product-common.schema';

const queryBooleanSchema = z
    .enum(['true', 'false'])
    .transform((value) => value === 'true');

const commonQueryFields = z.object({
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

    brandId: uuidSchema.optional(),

    categoryId: uuidSchema.optional(),

    productType: z.enum(PRODUCT_TYPES).optional(),

    sortBy: z.enum([
        'newest',
        'oldest',
        'name_asc',
        'name_desc',
        'price_asc',
        'price_desc',
    ]).default('newest'),
});

const commercialQueryFields = commonQueryFields.extend({
    currency: z.enum(PRODUCT_CURRENCIES).optional(),

    minPrice: moneySchema.optional(),

    maxPrice: moneySchema.optional(),

    availability: z
        .enum(PRODUCT_AVAILABILITIES)
        .optional(),

    variantId: uuidSchema.optional(),

    year: z.coerce
        .number()
        .int()
        .min(1885)
        .max(2100)
        .optional(),

    featured: queryBooleanSchema.optional(),
});

type CommercialQuery =
    z.infer<typeof commercialQueryFields>;

const validateCommercialQuery = (
    data: CommercialQuery,
    ctx: z.RefinementCtx
): void => {

    if (
        data.minPrice !== undefined &&
        data.maxPrice !== undefined &&
        compareMoney(data.minPrice, data.maxPrice) > 0
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['maxPrice'],
            message: 'Maximum price must be greater than or equal to minimum price',
        });
    }

    const usesPrice =
        data.minPrice !== undefined ||
        data.maxPrice !== undefined ||
        data.sortBy === 'price_asc' ||
        data.sortBy === 'price_desc';

    if (usesPrice && !data.currency) {
        ctx.addIssue({
            code: 'custom',
            path: ['currency'],
            message: 'Currency is required for price filters and sorting',
        });
    }

    if (
        data.year !== undefined &&
        data.variantId === undefined
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['variantId'],
            message: 'Variant is required when filtering by year',
        });
    }
};

export const publicProductQuerySchema =
    commercialQueryFields
        .strict()
        .superRefine(validateCommercialQuery);

export const adminProductQuerySchema =
    commercialQueryFields
        .extend({
            isActive: queryBooleanSchema.optional(),

            listingStatus: z
                .enum(LISTING_STATUSES)
                .optional(),
        })
        .strict()
        .superRefine(validateCommercialQuery);

export type PublicProductQuery =
    z.infer<typeof publicProductQuerySchema>;

export type AdminProductQuery =
    z.infer<typeof adminProductQuerySchema>;
