
import { z } from 'zod';

import type {
    JsonValue,
} from '../../../database/models/product-attribute.model';

import {
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const jsonKey = z.string().min(1).max(100).refine(key =>
    !['__proto__', 'prototype', 'constructor'].includes(key));
const scalar = z.union([z.string().max(5000), z.number().finite(), z.boolean()]);
function nestedValue(depth: number): z.ZodType<JsonValue> {
    if (!depth) return scalar.nullable();
    const child = nestedValue(depth - 1);
    return z.union([scalar, z.null(), z.array(child).max(100), z.record(jsonKey, child)]);
}
const child = nestedValue(3);
const attributeValueSchema = z.union([
    z.string().trim().min(1).max(5000), z.number().finite(), z.boolean(),
    z.array(child).min(1).max(100),
    z.record(jsonKey, child).refine(value => Object.keys(value).length > 0),
]).refine(value => !JSON.stringify(value).includes('\\u0000'), 'Invalid JSONB character');

const attributeFields = z.object({
    attributeKey: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .transform(value => value.toLowerCase().replace(/[\s_-]+/g, '_'))
        .pipe(z.string().regex(
            /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/,
            'Use lowercase snake_case'
        )),

    label: z.string().trim().min(1).max(150).refine(value => !value.includes('\0')),

    value: attributeValueSchema,

    unit: nullableTextSchema(30).refine(value => !value?.includes('\0')).optional(),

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
