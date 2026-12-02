
import { z } from 'zod';

import {
    IDENTIFIER_TYPES,
} from '../shared/product.constants';

import {
    normalizeIdentifier,
} from '../shared/product.utils';

import {
    uuidSchema,
    nullableTextSchema,
    nonEmptyUpdate,
} from '../shared/product-common.schema';

import {
    catalogListQuerySchema,
} from '../shared/product-service.utils';

// ========================================
// IDENTIFIER FIELDS
// ========================================

const identifierFields = z.object({

    identifierType: z.enum(IDENTIFIER_TYPES),

    value: z
        .string()
        .trim()
        .min(1)
        .max(150)
        .refine(
            (value) => {
                const normalized =
                    normalizeIdentifier(value);

                return normalized.length > 0 &&
                    normalized.length <= 150;
            },
            'Invalid identifier'
        ),

    manufacturer:
        nullableTextSchema(150).optional(),

    isPrimary: z.boolean().optional(),

}).strict();

// ========================================
// CREATE
// ========================================

export const createProductIdentifierSchema =
    identifierFields;

// ========================================
// UPDATE
// ========================================

export const updateProductIdentifierSchema =
    identifierFields
        .partial()
        .refine(
            nonEmptyUpdate,
            'No fields to update'
        );

// ========================================
// ROUTE PARAMETERS
// ========================================

export const productIdentifierProductParamsSchema =
    z.object({
        productId: uuidSchema,
    }).strict();

export const productIdentifierParamsSchema =
    z.object({
        productId: uuidSchema,
        identifierId: uuidSchema,
    }).strict();

// ========================================
// LIST QUERY
// ========================================

export const productIdentifierQuerySchema =
    catalogListQuerySchema
        .omit({
            isActive: true,
            sortBy: true,
        })
        .extend({

            identifierType:
                z.enum(IDENTIFIER_TYPES).optional(),

            isPrimary: z
                .enum(['true', 'false'])
                .transform(
                    (value) => value === 'true'
                )
                .optional(),

            sortBy: z.enum([
                'newest',
                'oldest',
                'value_asc',
                'value_desc',
                'type_asc',
            ]).default('newest'),

        }).strict();

// ========================================
// TYPES
// ========================================

export type CreateProductIdentifierInput =
    z.infer<typeof createProductIdentifierSchema>;

export type UpdateProductIdentifierInput =
    z.infer<typeof updateProductIdentifierSchema>;

export type ProductIdentifierQuery =
    z.infer<typeof productIdentifierQuerySchema>;
