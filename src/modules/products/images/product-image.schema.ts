
import { z } from 'zod';

import {
    httpUrlSchema,
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const imageFields = z.object({
    url: httpUrlSchema,

    altText: nullableTextSchema(250).optional(),

    isPrimary: z.boolean().optional(),

    sortOrder: sortOrderSchema.optional(),

    isActive: z.boolean().optional(),
}).strict();

export const createProductImageSchema =
    imageFields;

export const updateProductImageSchema =
    imageFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export type CreateProductImageInput =
    z.infer<typeof createProductImageSchema>;

export type UpdateProductImageInput =
    z.infer<typeof updateProductImageSchema>;
