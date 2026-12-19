import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { catalogQuery } from '../src/modules/products/public/public-product.service';
import type { CatalogQuery } from '../src/modules/products/public/public-product.schema';

// Exercise the actual relational filters over read-only literal rows. PostgreSQL JSON projection,
// column types and query plans remain the responsibility of the persistent suite.
const fixture = {
  products: { id: 1, name: 'Technical', slug: 'chain', sku: 'ABC', product_type: 'PART',
    condition: 'NEW', unit_of_measure: 'UNIT', category_id: 1, brand_id: 1, compatibility_type: 'SPECIFIC', is_active: 1 },
  categories: { id: 1, name: 'Parts', slug: 'parts', is_active: 1 },
  product_brands: { id: 1, name: 'Factory', slug: 'factory', is_active: 1 },
  product_listings: { product_id: 1, title: 'Retail', short_description: '', description: '', seo_title: '',
    seo_description: '', regular_price: 20, sale_price: 10, price_on_request: 0, currency: 'PEN', availability: 'PREORDER',
    sort_order: 0, is_featured: 1, published_at: 1, status: 'PUBLISHED' },
  product_identifiers: { product_id: 1, identifier_type: 'OEM', normalized_value: 'AX12' },
  motorcycle_brands: { id: 1, name: 'Brand', is_active: 1 },
  motorcycle_segments: { id: 1, is_active: 1 },
  motorcycle_models: { id: 1, name: 'Model', is_active: 1, brand_id: 1, segment_id: 1 },
  motorcycle_generations: { id: 1, name: 'Gen', is_active: 1, model_id: 1, year_from: 2015, year_to: 2025 },
  motorcycle_variants: { id: 1, name: 'Variant', is_active: 1, generation_id: 1, year_from: 2016, year_to: 2024 },
  product_compatibilities: { id: 1, product_id: 1, variant_id: 1, is_active: 1, verified_at: 1, verification_status: 'VERIFIED',
    fitment_type: 'DIRECT', year_from: 2017, year_to: null },
};

function count(query: Partial<CatalogQuery>, changes: Partial<Record<keyof typeof fixture, object>> = {}) {
  const db = new DatabaseSync(':memory:');
  try {
    db.function('greatest', { varargs: true }, (...args) => Math.max(...args.filter(v => v != null).map(Number)));
    db.function('least', { varargs: true }, (...args) => Math.min(...args.filter(v => v != null).map(Number)));
    db.function('strpos', (a,b) => String(a).indexOf(String(b)) + 1);
    const { sql, bind } = catalogQuery('catalog', { page: 1, limit: 5, ...query });
    const params: Record<string, number | string | null> = {};
    const rows = Object.entries(fixture).map(([table, row]) => {
      const values = { ...row, ...changes[table as keyof typeof fixture] };
      const fields = Object.entries(values).map(([name, value]) => {
        const key = table + '_' + name;
        params[key] = value;
        return '$' + key + ' AS ' + name;
      });
      const select = 'SELECT ' + fields.join(',');
      return table + ' AS (' + select + (table === 'product_compatibilities' ? ' UNION ALL ' + select : '') + ')';
    });
    const plan = sql.slice(0, sql.indexOf('SELECT true AS found')).replace('WITH ', 'WITH ' + rows.join(',') + ',')
      .replaceAll('public.', '').replaceAll('::int', '');
    const statement = db.prepare(plan + ' SELECT count(*) AS n FROM page_rows');
    for (const [key,value] of Object.entries(bind)) params[key] = typeof value === 'boolean' ? Number(value) : value;
    return statement.get(params)?.n;
  } finally {
    db.close();
  }
}

it.each(['products','categories','product_brands'] as const)('hides inactive %s', table => {
  expect(count({}, { [table]: { is_active: 0 } })).toBe(0);
});
it.each(['ARCHIVED','DRAFT'])('hides %s', status => {
  expect(count({}, { product_listings: { status } })).toBe(0);
});
it.each(['motorcycle_variants','motorcycle_generations','motorcycle_models','motorcycle_brands',
  'motorcycle_segments','product_compatibilities'] as const)('rechecks active %s', table => {
  expect(count({ year: 2020 }, { [table]: { is_active: 0 } })).toBe(0);
});
it('clips open ranges after motorcycle edits and deduplicates matches', () => {
  expect(count({ year: 2024 })).toBe(1);
  expect(count({ year: 2025 })).toBe(0);
  expect(count({ year: 2024 }, { motorcycle_generations: { year_to: 2022 } })).toBe(0);
  expect(count({ year: 2020 }, { motorcycle_variants: { year_from: 2021 } })).toBe(0);
  expect(count({ year: 2020 }, { motorcycle_models: { segment_id: null } })).toBe(1);
});
it('does not return universals for a missing, inactive or out-of-range variant', () => {
  const scope = { products: { compatibility_type: 'UNIVERSAL' } };
  const query = { variantId: '1', includeUniversal: true };
  const variants = { ...scope, motorcycle_variants: { id: '1' } };
  expect(count(query, variants)).toBe(1);
  expect(count({ ...query, variantId: 'missing' }, variants)).toBe(0);
  expect(count(query, { ...variants, motorcycle_brands: { is_active: 0 } })).toBe(0);
  expect(count({ ...query, year: 2025 }, variants)).toBe(0);
});

it('separates universal and unverified results', () => {
  const universal = { products: { compatibility_type: 'UNIVERSAL' } };
  expect(count({ year: 2020 }, universal)).toBe(0);
  expect(count({ year: 2020, includeUniversal: true }, universal)).toBe(1);
  expect(count({ year: 2020, includeUniversal: true }, { products: { compatibility_type: 'UNVERIFIED' } })).toBe(0);
  for (const verification_status of ['PENDING','REJECTED']) {
    expect(count({ year: 2020 }, { product_compatibilities: { verification_status } })).toBe(0);
  }
});
it('searches by commercial and technical names, SKU, OEM and MPN only', () => {
  for (const search of ['retail','technical','abc','ax-12']) expect(count({ search })).toBe(1);
  expect(count({ search: 'ax-12' }, { product_identifiers: { identifier_type: 'MPN' } })).toBe(1);
  expect(count({ search: 'ax-12' }, { product_identifiers: { identifier_type: 'ALTERNATIVE' } })).toBe(0);
  expect(count({ search: '%_' })).toBe(0);
});
