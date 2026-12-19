
import { z } from 'zod';

import {
    nullableTextSchema,
    sortOrderSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

const imageUrl = z.string().trim().max(2048)
    .regex(/^https:\/\/[^/\\\s?#@]+(?:\/[^\s\\?#]*)?(?:\?alt=media)?$/i)
    .url()
    .refine(value => {
        if (!URL.canParse(value)) return false;
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password && !value.includes('\0');
    }, 'Use a public HTTPS URL without credentials');

// Relative object name only. Never interpret this as permission to delete an object.
const storagePath = z.string().trim().min(1).max(1024)
    .refine(value => !value.toLowerCase().startsWith('lsg-managed/'))
    .regex(/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*(?:\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)*$/);

const imageFields = z.object({
    url: imageUrl,
    storagePath: storagePath.nullable().optional(),

    altText: nullableTextSchema(250).refine(value => !value?.includes('\0')).optional(),

    sortOrder: sortOrderSchema.optional(),
}).strict();

export const createProductImageSchema =
    imageFields.extend({
        isPrimary: z.boolean().default(false),
        isActive: z.boolean().default(true),
    }).refine(data => !data.isPrimary || data.isActive, 'A primary image must be active');

export const primaryImageSchema = z.object({ isPrimary: z.boolean() }).strict();

export const updateProductImageSchema =
    imageFields
        .partial()
        .refine(nonEmptyUpdate, 'No fields to update');

export type CreateProductImageInput =
    z.infer<typeof createProductImageSchema>;

export type UpdateProductImageInput =
    z.infer<typeof updateProductImageSchema>;
