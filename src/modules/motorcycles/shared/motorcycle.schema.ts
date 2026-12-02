
import { z } from 'zod';

import { generateSlug } from '../../../shared/utils/slug.util';

export const uuidSchema = z.string().uuid();

const nameSchema = (max: number) =>
  z.string()
    .trim()
    .min(1)
    .max(max)
    .refine(
      (value) => generateSlug(value).length > 0,
      'Invalid name'
    );

const nullableText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const urlSchema = z
  .string()
  .url()
  .max(2048)
  .refine(
    (value) => /^https?:\/\//i.test(value),
    'Only HTTP and HTTPS URLs are allowed'
  )
  .nullable()
  .optional();

const yearSchema = z
  .number()
  .int()
  .min(1885)
  .max(2100);

// ========================================
// BRANDS
// ========================================

export const brandSchema = z.object({
  name: nameSchema(100),

  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/)
    .nullable()
    .optional(),

  logoUrl: urlSchema,
  websiteUrl: urlSchema,
  description: nullableText(5000),

  isFeatured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
}).strict();

// ========================================
// SEGMENTS
// ========================================

export const segmentSchema = z.object({
  name: nameSchema(100),
  description: nullableText(5000),
  isActive: z.boolean().optional(),
}).strict();

// ========================================
// MODELS
// ========================================

export const modelSchema = z.object({
  brandId: uuidSchema,
  segmentId: uuidSchema.nullable().optional(),

  name: nameSchema(150),

  description: nullableText(5000),
  imageUrl: urlSchema,
  isActive: z.boolean().optional(),
}).strict();

// ========================================
// GENERATIONS
// ========================================

export const generationSchema = z.object({
  modelId: uuidSchema,
  name: nameSchema(150),

  manufacturerCode: nullableText(100),

  yearFrom: yearSchema,
  yearTo: yearSchema.nullable().optional(),

  description: nullableText(5000),
  imageUrl: urlSchema,
  isActive: z.boolean().optional(),
}).strict();

// ========================================
// VARIANTS
// ========================================

export const variantSchema = z.object({
  generationId: uuidSchema,

  name: nameSchema(150),

  manufacturerCode: nullableText(100),
  engineCode: nullableText(100),

  displacementCc: z
    .number()
    .int()
    .positive()
    .max(20000)
    .nullable()
    .optional(),

  cylinderCount: z
    .number()
    .int()
    .min(1)
    .max(16)
    .nullable()
    .optional(),

  fuelType: z.enum([
    'GASOLINE',
    'ELECTRIC',
    'HYBRID',
    'DIESEL',
    'OTHER',
  ]).optional(),

  transmissionType: nullableText(30),

  hasAbs: z.boolean().nullable().optional(),

  market: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/)
    .optional(),

  yearFrom: yearSchema,
  yearTo: yearSchema.nullable().optional(),

  specifications: z
    .record(z.string(), z.unknown())
    .optional(),

  description: nullableText(5000),
  imageUrl: urlSchema,
  isActive: z.boolean().optional(),
}).strict();

// ========================================
// QUERY PARAMETERS
// ========================================

export const catalogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().max(100).optional(),

  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),

  brandId: uuidSchema.optional(),
  segmentId: uuidSchema.optional(),
  modelId: uuidSchema.optional(),
  generationId: uuidSchema.optional(),

  year: z.coerce
    .number()
    .int()
    .min(1885)
    .max(2100)
    .optional(),

  minCc: z.coerce.number().int().min(0).optional(),
  maxCc: z.coerce.number().int().min(0).optional(),

  market: z.string().trim().toUpperCase().max(30).optional(),

  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
}).strict().refine(
  (data) =>
    data.minCc === undefined ||
    data.maxCc === undefined ||
    data.minCc <= data.maxCc,
  {
    message: 'Invalid displacement range',
    path: ['maxCc'],
  }
);

export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
