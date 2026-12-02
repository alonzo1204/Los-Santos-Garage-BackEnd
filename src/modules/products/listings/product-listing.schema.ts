
import { z } from 'zod';

import {
    PRODUCT_CURRENCIES,
    PRODUCT_AVAILABILITIES,
} from '../shared/product.constants';

import {
    moneySchema,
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

export const createProductListingSchema =
    listingFields;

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
            Number(data.salePrice) >= Number(data.regularPrice)
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['salePrice'],
                message: 'Sale price must be lower than regular price',
            });
        }
    }
});

export type CreateProductListingInput =
    z.infer<typeof createProductListingSchema>;

export type UpdateProductListingInput =
    z.infer<typeof updateProductListingSchema>;
