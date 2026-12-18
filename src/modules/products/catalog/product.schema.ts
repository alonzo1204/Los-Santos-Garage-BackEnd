
import { z } from 'zod';

import {
    PRODUCT_TYPES,
    COMPATIBILITY_TYPES,
    PRODUCT_CONDITIONS,
    UNITS_OF_MEASURE,
} from '../shared/product.constants';

import {
    uuidSchema,
    nullableTextSchema,
    dimensionSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

import {
    normalizeSku,
} from '../shared/product.utils';

import {
    catalogListQuerySchema,
} from '../shared/product-service.utils';

// ========================================
// PRODUCT FIELDS
// ========================================

const productFields = z.object({
    brandId: uuidSchema.nullable().optional(),

    categoryId: uuidSchema,

    sku: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .transform(normalizeSku)
        .pipe(z.string().max(100)),

    name: z.string().trim().min(1).max(200),

    productType: z.enum(PRODUCT_TYPES).optional(),

    compatibilityType: z
        .enum(COMPATIBILITY_TYPES)
        .optional(),

    condition: z
        .enum(PRODUCT_CONDITIONS)
        .optional(),

    unitOfMeasure: z
        .enum(UNITS_OF_MEASURE)
        .optional(),

    description: nullableTextSchema(20000).optional(),

    internalNotes: nullableTextSchema(10000).optional(),

    weightGrams: dimensionSchema.nullable().optional(),

    lengthMm: dimensionSchema.nullable().optional(),

    widthMm: dimensionSchema.nullable().optional(),

    heightMm: dimensionSchema.nullable().optional(),

    isActive: z.boolean().optional(),

}).strict();

// ========================================
// CREATE
// ========================================

export const createProductSchema =
    productFields;

// ========================================
// UPDATE
// ========================================

export const updateProductSchema =
    productFields
        .omit({ isActive: true })
        .partial()
        .refine(
            nonEmptyUpdate,
            'No fields to update'
        );

// ========================================
// LIST QUERY
// ========================================

export const productCatalogQuerySchema =
    catalogListQuerySchema.extend({

        brandId: uuidSchema.optional(),

        categoryId: uuidSchema.optional(),

        productType: z
            .enum(PRODUCT_TYPES)
            .optional(),

        compatibilityType: z
            .enum(COMPATIBILITY_TYPES)
            .optional(),

        condition: z
            .enum(PRODUCT_CONDITIONS)
            .optional(),

        unitOfMeasure: z
            .enum(UNITS_OF_MEASURE)
            .optional(),

        sortBy: z.enum([
            'name_asc',
            'name_desc',
            'sku_asc',
            'sku_desc',
            'newest',
            'oldest',
            'updated',
        ]).default('newest'),

    }).strict();

// ========================================
// TYPES
// ========================================

export type CreateProductInput =
    z.infer<typeof createProductSchema>;

export type UpdateProductInput =
    z.infer<typeof updateProductSchema>;

export type ProductCatalogQuery =
    z.infer<typeof productCatalogQuerySchema>;
