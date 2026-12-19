import { randomUUID } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { env } from '../src/config/env';
import { logger } from '../src/config/logger';
import { sequelize } from '../src/config/database';
import { catalogQuery, type View } from '../src/modules/products/public/public-product.service';
import { publicDto } from '../src/modules/products/public/public-product.dto';
import { catalogSchema } from '../src/modules/products/public/public-product.schema';

const root = env.API_PREFIX + '/public/products';
const get = (suffix = '') => request(app).get(root + suffix);
const ref = { id: randomUUID(), name: 'Parts', slug: 'parts', internalNotes: 'private' };
const photo = { url: 'https://example.invalid/a.jpg', storagePath: 'private' };
const row = {
  ...ref, brand: ref, category: ref, currency: 'PEN', regularPrice: '120.00', salePrice: '90.50',
  availability: 'PREORDER', compatibilityType: 'SPECIFIC', images: [photo], image: photo,
  attributes: [{ key: 'pitch', value: 525, userId: 'private' }],
  compatibilities: [{ verificationStatus: 'VERIFIED', notes: 'private' }, { verificationStatus: 'PENDING' },
    { verificationStatus: 'REJECTED' }], match: { kind: 'VERIFIED', fitmentTypes: ['DIRECT'] },
};
function mock(overrides = {}) {
  return vi.spyOn(sequelize, 'query').mockImplementation(async () =>
    [{ found: true, coherent: true, total: 1, items: [row], ...overrides }] as never);
}
afterEach(() => { vi.restoreAllMocks(); });

it('keeps driver details out of HTTP errors and application logs', async () => {
  const log = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
  vi.spyOn(sequelize, 'query').mockRejectedValue(Object.assign(new Error('private-marker'), {
    parent: { parameters: ['private-marker'] }, sql: 'private-marker',
  }));
  const result = await get().expect(500);
  expect(log).toHaveBeenCalledOnce();
  expect(JSON.stringify([log.mock.calls, result.body])).not.toContain('private-marker');
});

it.each(['related', 'compatibilities'])('routes the by-slug product to its %s collection', async child => {
  const sql = mock({ items: [], total: 0 });
  const { body } = await get('/by-slug/' + child).query({ limit: 2 }).expect(200);
  expect(body.data).toEqual([]);
  expect(body.pagination.limit).toBe(2);
  expect(sql.mock.calls[0][1]).toMatchObject({ bind: { slug: 'by-slug' } });
  expect(String(sql.mock.calls[0][0])).toContain(child === 'related' ? 'x.id<>t.id' : 'JOIN target t');
});

it.each(['featured', 'categories', 'brands'])('loads a detail for reserved slug %s', async slug => {
  const sql = mock();
  const { body } = await get('/by-slug/' + slug).expect(200);
  expect(body.pagination).toBeUndefined();
  expect(sql.mock.calls[0][1]).toMatchObject({ bind: { slug } });
  expect(String(sql.mock.calls[0][0])).toContain('l.seo_description');
});

it('keeps detail-only descriptions out of the catalog page and count', () => {
  const { sql } = catalogQuery('catalog', { page: 1, limit: 20 });
  expect(sql).not.toMatch(/l\.description|l\.seo_description|l\.seo_title/);
  expect(sql).toContain('to_jsonb(ARRAY(');
});

it.each(['', '/featured', '/brands', '/categories', '/parts', '/by-slug/featured', '/parts/related',
  '/parts/compatibilities'])('reads %s anonymously with one statement and explicit fields', async suffix => {
  const sql = mock();
  const { body } = await get(suffix).expect(200);
  expect(body.success).toBe(true);
  expect(JSON.stringify(body)).not.toMatch(/private|internalNotes|storagePath|sourceReference|userId/);
  expect(sql).toHaveBeenCalledTimes(1);
  const query = String(sql.mock.calls[0][0]);
  for (const rule of ['p.is_active', 'c.is_active', 'p.brand_id IS NULL OR b.is_active', "l.status='PUBLISHED'",
    'l.published_at IS NOT NULL', 'l.regular_price>0']) expect(query).toContain(rule);
  if (suffix === '/featured') expect(query).toContain('WHERE x.is_featured');
  if (suffix === '/parts/related') expect(query).toContain('x.id<>t.id');
  if (suffix === '/parts') {
    expect(body.data.compatibilities).toHaveLength(1);
    expect(body.data.attributes[0].value).toBe(525);
    expect(query).toContain('a.is_public');
    expect(query).toContain('i.is_active');
    expect(query).toContain('i.is_primary DESC');
  }
});
it.each(['/part', '/part/related', '/part/compatibilities'])('conceals invisible anchors %s', async suffix => {
  mock({ found: false, items: [] });
  expect((await get(suffix).expect(404)).body.code).toBe('PRODUCT_NOT_FOUND');
});
it.each([{ page: 0 }, { page: 10001 }, { limit: 51 }, { minPrice: '1' }, { sortBy: 'price_desc' },
  { currency: 'USD', minPrice: 5, maxPrice: 1 }, { year: 2101 }, { brandId: 'bad' }, { search: 'x' },
  { search: 'a'.repeat(101) }, { sortBy: 'relevance' }, { status: 'DRAFT' }, { includeUniversal: 'yes' },
  { availability: 'new' }, { search: ['a1','b2'] }])('rejects %j before SQL', async query => {
  const sql = mock();
  await get().query(query).expect(400);
  expect(sql).not.toHaveBeenCalled();
});
it('reserves static routes and restricts recommendation size', async () => {
  mock();
  await get('/featured').query({ isFeatured: false }).expect(400);
  await get('/part/related').query({ limit: 13 }).expect(400);
  await get('/brands').query({ search: 'part' }).expect(400);
  await get('/Bad!').expect(400);
});
it('returns a stable page including empty pages', async () => {
  mock({ total: 5, items: [] });
  const { body } = await get().query({ page: 4, limit: 2 }).expect(200);
  expect(body.pagination).toEqual({ page: 4, limit: 2, total: 5, totalPages: 3, hasPreviousPage: true, hasNextPage: false });
  expect(body.data).toEqual([]);
});
it('binds literal search, exact identifiers and SKU without expanding products', () => {
  const search = "ab-%_ 'c";
  const { sql, bind } = catalogQuery('catalog', catalogSchema.parse({ search }));
  expect(bind.normalized).toBe("AB%_'C");
  expect(sql).not.toContain(search);
  for (const part of ["IN ('OEM','MPN')", 'upper(x.sku)', 'strpos(lower(x.technical)', 'strpos(lower(x.title)',
    'rank_score, sort_order, id', 'EXISTS (SELECT 1 FROM public.product_identifiers']) expect(sql).toContain(part);
});
it.each(['price_asc','price_desc'])('sorts effective prices in one currency with quotes last %s', sortBy => {
  const { sql, bind } = catalogQuery('catalog', catalogSchema.parse({ currency: 'USD', sortBy, minPrice: '2',
    maxPrice: '100', onSale: 'true', availability: 'LOW_STOCK', isFeatured: 'false', productType: 'PART' }));
  expect(sql).toContain('NULLS LAST, id');
  expect(bind).toMatchObject({ currency: 'USD', minPrice: '2.00', maxPrice: '100.00', onSale: true, isFeatured: false });
});
it('keeps exact decimal text and suppresses prices for quotes', () => {
  expect(publicDto('catalog', row)).toMatchObject({ effectivePrice: '90.50' });
  expect(publicDto('catalog', { ...row, salePrice: null })).toMatchObject({ effectivePrice: '120.00' });
  expect(publicDto('catalog', { ...row, priceOnRequest: true })).toMatchObject({ regularPrice: null, effectivePrice: null, salePrice: null });
});
it('uses a safe fallback or null for invalid images', () => {
  const invalid = { url: photo.url + '?token=private' };
  expect(publicDto('detail', { ...row, images: [invalid, photo] })).toMatchObject({ image: { url: photo.url } });
  expect(publicDto('catalog', { ...row, image: invalid })).toMatchObject({ image: null });
});
it.each(['UNIVERSAL','UNVERIFIED'])('never assigns a verified variant to %s', compatibilityType => {
  expect(publicDto('detail', { ...row, compatibilityType })).toMatchObject({
    match: compatibilityType === 'UNIVERSAL' ? { kind: 'UNIVERSAL' } : null, compatibilities: [],
  });
});
it('checks active ancestors and current intersections before counting products', () => {
  const filter = { brandId: randomUUID(), motorcycleBrandId: randomUUID(), variantId: randomUUID(), year: '2020' };
  const { sql, bind } = catalogQuery('catalog', catalogSchema.parse(filter));
  expect(bind.brandId).not.toBe(bind.motorcycleBrandId);
  for (const clause of ['v.is_active', 'g.is_active', 'm.is_active', 'mb.is_active', 's.is_active',
    'pc.is_active', "pc.verification_status='VERIFIED'", 'pc.verified_at IS NOT NULL',
    'greatest(v.year_from,g.year_from)', 'least(v.year_to,g.year_to,9999)',
    '$year::int BETWEEN greatest(pc.year_from,t.starts) AND least(pc.year_to,t.ends)',
    'EXISTS (SELECT 1 FROM fits', "x.compatibility_type='SPECIFIC'"]) expect(sql).toContain(clause);
  expect(sql).not.toContain("OR x.compatibility_type='UNIVERSAL'");
  expect(catalogQuery('catalog', catalogSchema.parse({ ...filter, includeUniversal: 'true' })).sql)
    .toContain("OR x.compatibility_type='UNIVERSAL'");
});
it('rejects conflicting model and variant IDs', async () => {
  mock({ coherent: false });
  await get().query({ motorcycleModelId: randomUUID(), variantId: randomUUID() }).expect(400);
});
it('does not project private database columns', () => {
  for (const view of ['catalog','detail','compatibilities','related'] as View[]) {
    expect(catalogQuery(view, { page: 1, limit: 10 }, 'part').sql).not.toMatch(/internal_notes|storage_path|source_reference|\.notes\b|audit_logs/);
  }
});
