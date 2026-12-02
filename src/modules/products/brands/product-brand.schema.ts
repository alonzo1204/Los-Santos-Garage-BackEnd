
import { z } from 'zod';

import {
    httpUrlSchema,
    nullableTextSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const productBrandFields = z.object({
    name: z.string().trim().min(1).max(150),

    countryCode: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z]{2}$/)
        .nullable()
        .optional(),

    logoUrl: httpUrlSchema.nullable().optional(),

    websiteUrl: httpUrlSchema.nullable().optional(),

    description: nullableTextSchema(5000).optional(),

    isActive: z.boolean().optional(),
}).strict();

export const createProductBrandSchema =
    productBrandFields;

export const updateProductBrandSchema =
    productBrandFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export type CreateProductBrandInput =
    z.infer<typeof createProductBrandSchema>;

export type UpdateProductBrandInput =
    z.infer<typeof updateProductBrandSchema>;
