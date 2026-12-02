
import { z } from 'zod';

import {
    FITMENT_TYPES,
} from '../shared/product.constants';

import {
    uuidSchema,
    yearSchema,
    nullableTextSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const compatibilityFields = z.object({
    variantId: uuidSchema,

    yearFrom: yearSchema,

    yearTo: yearSchema.nullable().optional(),

    fitmentType: z.enum(FITMENT_TYPES).optional(),

    sourceReference: nullableTextSchema(2000).optional(),

    notes: nullableTextSchema(5000).optional(),

    isActive: z.boolean().optional(),
}).strict();

export const createProductCompatibilitySchema =
    compatibilityFields.superRefine((data, ctx) => {

        if (
            data.yearTo != null &&
            data.yearTo < data.yearFrom
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['yearTo'],
                message: 'End year cannot be lower than start year',
            });
        }
    });

export const updateProductCompatibilitySchema =
    compatibilityFields
        .omit({ variantId: true })
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export const compatibilityYearStateSchema =
    z.object({
        yearFrom: yearSchema,
        yearTo: yearSchema.nullable(),
    }).refine(
        (data) =>
            data.yearTo === null ||
            data.yearTo >= data.yearFrom,
        {
            path: ['yearTo'],
            message: 'Invalid compatibility year range',
        }
    );

export const verifyProductCompatibilitySchema =
    z.object({
        verificationStatus: z.enum([
            'VERIFIED',
            'REJECTED',
            'PENDING',
        ]),

        sourceReference:
            nullableTextSchema(2000).optional(),
    }).strict();

export type CreateProductCompatibilityInput =
    z.infer<typeof createProductCompatibilitySchema>;

export type UpdateProductCompatibilityInput =
    z.infer<typeof updateProductCompatibilitySchema>;

export type VerifyProductCompatibilityInput =
    z.infer<typeof verifyProductCompatibilitySchema>;
