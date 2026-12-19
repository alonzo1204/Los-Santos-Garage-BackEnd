import { z } from 'zod';
import { uuidSchema, moneySchema, yearSchema } from '../shared/product-common.schema';
import { COMPATIBILITY_TYPES, PRODUCT_AVAILABILITIES, PRODUCT_CURRENCIES, PRODUCT_TYPES } from '../shared/product.constants';

const positive = (max: number) => z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).pipe(z.number().max(max));
const flag = z.enum(['true', 'false']).transform(v => v === 'true').optional();
export const pageSchema = z.object({
  page: positive(10000).default(1), limit: positive(50).default(20),
}).strict();
export const relatedSchema = pageSchema.extend({ limit: positive(12).default(6) });
export const slugSchema = z.string().min(1).max(250).regex(/^[a-z0-9-]+$/);
export const motorcycleSchema = pageSchema.extend({
  motorcycleBrandId: uuidSchema.optional(), motorcycleModelId: uuidSchema.optional(),
  generationId: uuidSchema.optional(), variantId: uuidSchema.optional(),
  year: z.string().regex(/^\d{4}$/).transform(Number).pipe(yearSchema).optional(),
});
export const catalogSchema = motorcycleSchema.extend({
  search: z.string().trim().min(2).max(100).refine(v => !v.includes('\0')).optional(),
  brandId: uuidSchema.optional(), categoryId: uuidSchema.optional(),
  currency: z.enum(PRODUCT_CURRENCIES).optional(), availability: z.enum(PRODUCT_AVAILABILITIES).optional(),
  productType: z.enum(PRODUCT_TYPES).optional(), compatibilityType: z.enum(COMPATIBILITY_TYPES).optional(),
  minPrice: moneySchema.optional(), maxPrice: moneySchema.optional(),
  isFeatured: flag, onSale: flag, includeUniversal: flag,
  sortBy: z.enum(['commercial', 'newest', 'name', 'price_asc', 'price_desc', 'relevance']).optional(),
}).refine(q => q.currency || !(q.minPrice || q.maxPrice || q.sortBy?.startsWith('price_')), 'Specify currency')
  .refine(q => !q.minPrice || !q.maxPrice || Number(q.minPrice) <= Number(q.maxPrice), 'Invalid price range')
  .refine(q => q.sortBy !== 'relevance' || q.search, 'Relevance requires search');

export type CatalogQuery = z.infer<typeof catalogSchema>;
