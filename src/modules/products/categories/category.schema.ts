
import { z } from 'zod';

import {
    uuidSchema,
    httpUrlSchema,
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const categoryFields = z.object({
    parentId: uuidSchema.nullable().optional(),

    name: z.string().trim().min(1).max(150),

    description: nullableTextSchema(5000).optional(),

    imageUrl: httpUrlSchema.nullable().optional(),

    sortOrder: sortOrderSchema.optional(),

    isActive: z.boolean().optional(),
}).strict();

export const createCategorySchema =
    categoryFields;

export const updateCategorySchema =
    categoryFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export type CreateCategoryInput =
    z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput =
    z.infer<typeof updateCategorySchema>;



import {
    catalogListQuerySchema,
} from '../shared/product-service.utils';

export const categoryListQuerySchema =
    catalogListQuerySchema.extend({
        parentId: z
            .union([
                z.string().uuid(),
                z.literal('root'),
            ])
            .optional(),
    });

export type CategoryListQuery =
    z.infer<typeof categoryListQuerySchema>;
