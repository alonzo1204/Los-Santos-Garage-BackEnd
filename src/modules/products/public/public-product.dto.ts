import { env } from '../../../config/env';
import { createProductImageSchema } from '../images/product-image.schema';
import type { View } from './public-product.service';

type Row = Record<string, unknown>;
function pick(row: Row, keys: string[]) {
  return Object.fromEntries(keys.map(key => [key, row[key]]));
}

function taxonomy(row: Row) {
  return pick(row, ['id', 'name', 'slug']);
}
function image(row: Row | null) {
  if (!row || typeof row.url !== 'string') return null;
  const local = /^\/api\/v1\/public\/media\/[a-f0-9-]{36}\.webp$/.test(row.url) ||
    (env.NODE_ENV === 'development' && /^\/api\/v1\/public\/demo-images\/lsg-demo-[a-z0-9-]+\.webp$/.test(row.url));
  if (!local && !createProductImageSchema.safeParse({ url: row.url }).success) return null;
  return pick(row, ['url', 'altText']);
}
function fitment(row: Row) {
  return pick(row, ['variantId', 'variant', 'generationId', 'generation', 'motorcycleModelId',
    'motorcycleModel', 'motorcycleBrandId', 'motorcycleBrand', 'yearFrom', 'yearTo', 'fitmentType', 'verificationStatus']);
}

// Keep the wire contract independent of additional columns in future queries.
export function publicDto(view: View, row: Row) {
  if (view === 'brands' || view === 'categories') return taxonomy(row);
  if (view === 'compatibilities') return fitment(row);
  const match = row.match as Row | null;
  const specific = row.compatibilityType === 'SPECIFIC';
  const gallery = view === 'detail' ? (row.images as Row[]).map(image).filter(Boolean) : [];
  const data = {
    ...pick(row, ['id', 'slug', 'sku', 'title', 'productType', 'shortDescription', 'currency',
      'priceOnRequest', 'availability', 'isFeatured', 'compatibilityType']),
    regularPrice: row.priceOnRequest ? null : row.regularPrice,
    salePrice: row.priceOnRequest ? null : row.salePrice,
    effectivePrice: row.priceOnRequest ? null : row.salePrice ?? row.regularPrice,
    category: taxonomy(row.category as Row),
    brand: row.brand ? taxonomy(row.brand as Row) : null,
    image: gallery[0] ?? image(row.image as Row | null),
    match: specific && match?.kind === 'VERIFIED' ? pick(match, ['kind', 'fitmentTypes'])
      : row.compatibilityType === 'UNIVERSAL' && match ? { kind: 'UNIVERSAL' } : null,
  };
  if (view !== 'detail') return data;
  return {
    ...data, ...pick(row, ['description', 'condition', 'unitOfMeasure', 'seoTitle', 'seoDescription']),
    images: gallery,
    attributes: (row.attributes as Row[]).map(a => pick(a, ['key', 'label', 'value', 'unit'])),
    compatibilities: specific ? (row.compatibilities as Row[]).filter(f => f.verificationStatus === 'VERIFIED').map(fitment) : [],
  };
}
