
import { z } from 'zod';

import {
    PRODUCT_CURRENCIES,
    PRODUCT_AVAILABILITIES,
    LISTING_STATUSES,
} from '../shared/product.constants';

import {
    moneySchema,
    compareMoney,
    uuidSchema,
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const listingFields = z.object({
    title: z.string().trim().min(1).max(250),

    shortDescription: nullableTextSchema(1000).optional(),

    description: nullableTextSchema(20000).optional(),

    currency: z.enum(PRODUCT_CURRENCIES).optional(),

    regularPrice: moneySchema.nullable().optional(),

    salePrice: moneySchema.nullable().optional(),

    priceOnRequest: z.boolean().optional(),

    availability: z
        .enum(PRODUCT_AVAILABILITIES)
        .optional(),

    isFeatured: z.boolean().optional(),

    sortOrder: sortOrderSchema.optional(),

    seoTitle: nullableTextSchema(200).optional(),

    seoDescription: nullableTextSchema(320).optional(),
}).strict();

export const updateProductListingSchema =
    listingFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

// Validates the final commercial state.
export const listingPriceStateSchema = z.object({
    regularPrice: moneySchema.nullable(),

    salePrice: moneySchema.nullable(),

    priceOnRequest: z.boolean(),
}).superRefine((data, ctx) => {

    if (
        data.priceOnRequest &&
        (
            data.regularPrice !== null ||
            data.salePrice !== null
        )
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['priceOnRequest'],
            message: 'Prices must be null when price is on request',
        });
    }

    if (data.salePrice !== null) {
        if (
            data.regularPrice === null ||
            compareMoney(data.salePrice, data.regularPrice) >= 0
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['salePrice'],
                message: 'Sale price must be lower than regular price',
            });
        }
    }
});

export const createProductListingSchema = listingFields.extend({
    productId: uuidSchema,
    regularPrice: listingFields.shape.regularPrice.default(null),
    salePrice: listingFields.shape.salePrice.default(null),
    priceOnRequest: z.boolean().default(false),
}).superRefine((value, ctx) => {
    const result = listingPriceStateSchema.safeParse(value);
    if (!result.success) {
        for (const issue of result.error.issues) {
            ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
        }
    }
});

export const publishableSchema = listingFields.pick({
    title: true, currency: true, availability: true,
}).required();

export const listingStatusSchema = z.object({
    action: z.enum(['PUBLISH', 'UNPUBLISH', 'ARCHIVE', 'RESTORE']),
}).strict();

const positiveInteger = (max: number) =>
    z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(max));

export const listingQuerySchema = z.object({
    page: positiveInteger(10000).default(1),
    limit: positiveInteger(100).default(20),
    search: z.string().trim().min(1).max(150).optional(),
    productId: uuidSchema.optional(),
    currency: listingFields.shape.currency,
    availability: listingFields.shape.availability,
    status: z.enum(LISTING_STATUSES).optional(),
    isFeatured: z.enum(['true', 'false']).transform(value => value === 'true').optional(),
    sortBy: z.enum(['newest', 'oldest', 'updated', 'title_asc', 'title_desc', 'sort_order']).default('newest'),
}).strict();

export type ListingQuery = z.infer<typeof listingQuerySchema>;
export type ListingAction = z.infer<typeof listingStatusSchema>['action'];

export type CreateProductListingInput =
    z.infer<typeof createProductListingSchema>;

export type UpdateProductListingInput =
    z.infer<typeof updateProductListingSchema>;
