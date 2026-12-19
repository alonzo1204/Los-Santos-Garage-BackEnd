
import { z } from 'zod';
import { childQuery, productParams } from '../shared/product-child';

import {
    FITMENT_TYPES,
    VERIFICATION_STATUSES,
} from '../shared/product.constants';

import {
    uuidSchema,
    yearSchema,
    nullableTextSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const source = nullableTextSchema(2000).refine(text => !text?.includes('\0')).optional();
const compatibilityFields = z.object({
    variantId: uuidSchema,

    yearFrom: yearSchema,

    yearTo: yearSchema.nullable().optional(),

    fitmentType: z.enum(FITMENT_TYPES).optional(),

    sourceReference: source,

    notes: nullableTextSchema(5000).refine(text => !text?.includes('\0')).optional(),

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
        .omit({ variantId: true, isActive: true })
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
        verificationStatus: z.enum(VERIFICATION_STATUSES),
        sourceReference: source,
    }).strict();

export const compatibilityParams = productParams.extend({ compatibilityId: uuidSchema });
export const compatibilityQuerySchema = childQuery.extend({
    variantId: uuidSchema.optional(),
    fitmentType: z.enum(FITMENT_TYPES).optional(),
    verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
    isActive: z.enum(['true', 'false']).transform(value => value === 'true').optional(),
}).strict();
export type CompatibilityQuery = z.infer<typeof compatibilityQuerySchema>;

export type CreateProductCompatibilityInput =
    z.infer<typeof createProductCompatibilitySchema>;

export type UpdateProductCompatibilityInput =
    z.infer<typeof updateProductCompatibilitySchema>;

export type VerifyProductCompatibilityInput =
    z.infer<typeof verifyProductCompatibilitySchema>;
