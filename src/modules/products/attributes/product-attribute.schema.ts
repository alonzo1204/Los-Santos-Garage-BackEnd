
import { z } from 'zod';

import type {
    JsonValue,
} from '../../../database/models/product-attribute.model';

import {
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const jsonValueSchema: z.ZodType<JsonValue> =
    z.lazy(() =>
        z.union([
            z.string().max(5000),
            z.number().finite(),
            z.boolean(),
            z.null(),
            z.array(jsonValueSchema).max(100),
            z.record(z.string(), jsonValueSchema),
        ])
    );

const attributeValueSchema = z.union([
    z.string().max(5000),
    z.number().finite(),
    z.boolean(),
    z.array(jsonValueSchema).max(100),
    z.record(z.string(), jsonValueSchema),
]);

const attributeFields = z.object({
    attributeKey: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .regex(
            /^[a-z][a-z0-9_]*$/,
            'Use lowercase snake_case'
        ),

    label: z.string().trim().min(1).max(150),

    value: attributeValueSchema,

    unit: nullableTextSchema(30).optional(),

    sortOrder: sortOrderSchema.optional(),

    isPublic: z.boolean().optional(),
}).strict();

export const createProductAttributeSchema =
    attributeFields;

export const updateProductAttributeSchema =
    attributeFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export type CreateProductAttributeInput =
    z.infer<typeof createProductAttributeSchema>;

export type UpdateProductAttributeInput =
    z.infer<typeof updateProductAttributeSchema>;
