import { env } from '../../../config/env';
import { publicDto } from './public-product.dto';
import { QueryTypes } from 'sequelize';
import { sequelize } from '../../../config/database';
import { ProductServiceError } from '../shared/product-service.error';
import { buildPaginationMeta, getPagination } from '../shared/product-service.utils';
import { normalizeIdentifier } from '../shared/product.utils';
import type { CatalogQuery } from './public-product.schema';

export type View = 'catalog' | 'featured' | 'brands' | 'categories' | 'detail' | 'compatibilities' | 'related';

// Only fixed SQL fragments are composed. All request values go through PostgreSQL binds.
export function visible(detail: boolean) {
  // Avoid materializing long descriptions for every row when counting a catalog page.
  return `SELECT p.id, p.slug, p.sku, p.name AS technical, p.product_type, p.compatibility_type,
  p.category_id, c.name AS category, c.slug AS category_slug,
  p.brand_id, b.name AS brand, b.slug AS brand_slug,
  ${detail ? 'p.condition, p.unit_of_measure, l.description, l.seo_title, l.seo_description,' : ''}
  l.title, l.short_description, l.currency,
  l.regular_price, l.sale_price, COALESCE(l.sale_price,l.regular_price) AS price,
  l.price_on_request, l.availability, l.is_featured, l.sort_order, l.published_at
  FROM public.products p JOIN public.product_listings l ON l.product_id=p.id
  JOIN public.categories c ON c.id=p.category_id AND c.is_active
  LEFT JOIN public.product_brands b ON b.id=p.brand_id
  WHERE p.is_active AND (p.brand_id IS NULL OR b.is_active)
    ${env.NODE_ENV === 'development' ? '' : "AND upper(p.sku) NOT LIKE 'LSG-DEMO-%'"}
    AND l.status='PUBLISHED' AND l.published_at IS NOT NULL AND length(trim(l.title))>0
    AND l.currency IN ('PEN','USD') AND l.availability IN ('IN_STOCK','LOW_STOCK','OUT_OF_STOCK','ON_REQUEST','PREORDER')
    AND ((l.price_on_request AND l.regular_price IS NULL AND l.sale_price IS NULL)
      OR (NOT l.price_on_request AND l.regular_price>0
        AND (l.sale_price IS NULL OR (l.sale_price>0 AND l.sale_price<l.regular_price))))`;
}

const orders = {
  commercial: 'sort_order, published_at DESC', newest: 'published_at DESC',
  name: 'lower(title)', price_asc: 'price ASC NULLS LAST', price_desc: 'price DESC NULLS LAST',
  relevance: 'rank_score, sort_order',
};

const fitDto = `jsonb_build_object('variantId',f.variant_id,'variant',f.variant,
  'generationId',f.generation_id,'generation',f.generation,'motorcycleModelId',f.model_id,
  'motorcycleModel',f.model,'motorcycleBrandId',f.brand_id,'motorcycleBrand',f.brand,
  'yearFrom',f.starts,'yearTo',NULLIF(f.ends,9999),'fitmentType',f.fitment_type,'verificationStatus','VERIFIED')`;
const fitOrder = 'f.variant_id,f.starts,f.ends,f.id';
const image = `jsonb_build_object('url',i.url,'altText',i.alt_text)`;
const images = `FROM public.product_images i WHERE i.product_id=r.id AND i.is_active
  AND (i.url ~* '^https://[^/@?#[:space:]]+(/[^?#[:space:]]*)?([?]alt=media)?$'
    OR i.url ~ '^/api/v1/public/media/[a-f0-9-]{36}[.]webp$'
    ${env.NODE_ENV === 'development' ? "OR i.url ~ '^/api/v1/public/demo-images/lsg-demo-[a-z0-9-]+[.]webp$'" : ''})
  AND position(chr(92) in i.url)=0 ORDER BY i.is_primary DESC,i.sort_order,i.created_at,i.id`;

function card(detail: boolean, selected: boolean) {
  const match = selected ? `CASE WHEN r.compatibility_type='UNIVERSAL' THEN jsonb_build_object('kind','UNIVERSAL')
    ELSE jsonb_build_object('kind','VERIFIED','fitmentTypes',
      (SELECT jsonb_agg(DISTINCT f.fitment_type ORDER BY f.fitment_type) FROM fits f WHERE f.product_id=r.id)) END` : 'NULL';
  const extra = detail ? `,'description',r.description,'condition',r.condition,'unitOfMeasure',r.unit_of_measure,
    'seoTitle',r.seo_title,'seoDescription',r.seo_description,
    'images',ARRAY(SELECT ${image} ${images}),
    'attributes',ARRAY(SELECT jsonb_build_object('key',a.attribute_key,'label',a.label,'value',a.value,'unit',a.unit)
      FROM public.product_attributes a WHERE a.product_id=r.id AND a.is_public ORDER BY a.sort_order,a.id),
    'compatibilities',ARRAY(SELECT ${fitDto} FROM fits f WHERE f.product_id=r.id
      AND r.compatibility_type='SPECIFIC' ORDER BY ${fitOrder} LIMIT 20)` : '';
  return `jsonb_build_object('id',r.id,'slug',r.slug,'sku',r.sku,'title',r.title,
    'productType',r.product_type,'shortDescription',r.short_description,
    'category',jsonb_build_object('id',r.category_id,'name',r.category,'slug',r.category_slug),
    'brand',CASE WHEN r.brand_id IS NOT NULL THEN jsonb_build_object('id',r.brand_id,'name',r.brand,'slug',r.brand_slug) END,
    'image',(SELECT ${image} ${images} LIMIT 1),'currency',r.currency,
    'regularPrice',r.regular_price::text,'salePrice',r.sale_price::text,
    'priceOnRequest',r.price_on_request,'availability',r.availability,'isFeatured',r.is_featured,
    'compatibilityType',r.compatibility_type,'match',${match}${extra})`;
}

export function catalogQuery(view: View, q: CatalogQuery, slug?: string) {
  const bind: Record<string, string | number | boolean> = { ...getPagination(q) };
  const tree: string[] = [];
  const where: string[] = [];
  function filter(key: keyof CatalogQuery, column: string, destination = where, op = '=') {
    const value = q[key];
    if (value === undefined) return;
    bind[key] = value;
    destination.push(column + ' ' + op + ' $' + key);
  }
  filter('motorcycleBrandId', 'mb.id', tree);
  filter('motorcycleModelId', 'm.id', tree);
  filter('generationId', 'g.id', tree);
  filter('variantId', 'v.id', tree);
  const selected = tree.length > 0 || q.year !== undefined;
  if (q.year) bind.year = q.year;
  const ctes = `WITH visible AS NOT MATERIALIZED (${visible(view === 'detail')}),
    bikes AS NOT MATERIALIZED (
      SELECT v.id AS variant_id,v.name AS variant,g.id AS generation_id,g.name AS generation,
        m.id AS model_id,m.name AS model,mb.id AS brand_id,mb.name AS brand,
        greatest(v.year_from,g.year_from) AS starts,least(v.year_to,g.year_to,9999) AS ends
      FROM public.motorcycle_variants v JOIN public.motorcycle_generations g ON g.id=v.generation_id
      JOIN public.motorcycle_models m ON m.id=g.model_id JOIN public.motorcycle_brands mb ON mb.id=m.brand_id
      LEFT JOIN public.motorcycle_segments s ON s.id=m.segment_id
      WHERE v.is_active AND g.is_active AND m.is_active AND mb.is_active AND (m.segment_id IS NULL OR s.is_active)
        ${tree.length ? 'AND ' + tree.join(' AND ') : ''}),
    fits AS NOT MATERIALIZED (
      SELECT pc.id,pc.product_id,pc.fitment_type,t.variant_id,t.variant,t.generation_id,t.generation,
        t.model_id,t.model,t.brand_id,t.brand,greatest(pc.year_from,t.starts) AS starts,least(pc.year_to,t.ends) AS ends
      FROM public.product_compatibilities pc JOIN bikes t ON t.variant_id=pc.variant_id
      WHERE pc.is_active AND pc.verification_status='VERIFIED' AND pc.verified_at IS NOT NULL
        AND greatest(pc.year_from,t.starts)<=least(pc.year_to,t.ends)
        ${q.year ? 'AND $year::int BETWEEN greatest(pc.year_from,t.starts) AND least(pc.year_to,t.ends)' : ''}),
    target AS (SELECT id,brand_id,category_id,compatibility_type FROM visible WHERE ${slug ? 'slug=$slug' : 'false'})`;
  if (slug) bind.slug = slug;
  if (view === 'detail') where.push('x.slug=$slug');
  if (view === 'related') where.push(`EXISTS (SELECT 1 FROM target t WHERE x.id<>t.id
    AND (x.category_id=t.category_id OR x.brand_id=t.brand_id))`);
  if (view === 'featured') where.push('x.is_featured');
  filter('categoryId','x.category_id');
  filter('brandId','x.brand_id');
  filter('productType','x.product_type');
  filter('compatibilityType','x.compatibility_type');
  filter('currency','x.currency');
  filter('availability','x.availability');
  filter('minPrice','x.price',where,'>=');
  filter('maxPrice','x.price',where,'<=');
  filter('isFeatured','x.is_featured');
  filter('onSale','(x.sale_price IS NOT NULL)');
  if (selected && view !== 'compatibilities') {
    // A universal part must not turn an invalid vehicle selection into a match.
    const available = tree.length
      ? ` AND EXISTS (SELECT 1 FROM bikes WHERE starts<=ends${q.year ? ' AND $year::int BETWEEN starts AND ends' : ''})`
      : '';
    where.push(`((x.compatibility_type='SPECIFIC' AND EXISTS (SELECT 1 FROM fits f WHERE f.product_id=x.id))
      ${q.includeUniversal ? "OR x.compatibility_type='UNIVERSAL'" + available : ''})`);
  }
  let rank = '0';
  if (q.search) {
    bind.search = q.search;
    bind.normalized = normalizeIdentifier(q.search);
    const exact = `(upper(x.sku)=upper($search) OR EXISTS (SELECT 1 FROM public.product_identifiers pi
      WHERE pi.product_id=x.id AND pi.identifier_type IN ('OEM','MPN') AND pi.normalized_value=$normalized))`;
    where.push(`(${exact} OR strpos(lower(x.title),lower($search))>0 OR strpos(lower(x.technical),lower($search))>0
      OR strpos(lower(x.sku),lower($search))>0)`);
    rank = `CASE WHEN ${exact} THEN 0 WHEN lower(x.title)=lower($search) THEN 1 ELSE 2 END`;
  }
  let source = `SELECT x.*, ${rank} AS rank_score FROM visible x ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`;
  let order = orders[q.sortBy ?? (q.search ? 'relevance' : 'commercial')] + ', id';
  let dto = card(view === 'detail', selected);
  if (view === 'brands' || view === 'categories') {
    const key = view === 'brands' ? 'brand' : 'category';
    source = `SELECT DISTINCT ${key}_id AS id,${key} AS name,${key}_slug AS slug FROM visible WHERE ${key}_id IS NOT NULL`;
    order = 'lower(name), id';
    dto = "jsonb_build_object('id',r.id,'name',r.name,'slug',r.slug)";
  }
  if (view === 'compatibilities') {
    source = `SELECT f.* FROM fits f JOIN target t ON t.id=f.product_id WHERE t.compatibility_type='SPECIFIC'`;
    order = 'variant_id,starts,ends,id';
    dto = fitDto.replaceAll('f.', 'r.');
  }
  // One snapshot for visibility, count and page, including requests beyond the last page.
  const sql = `${ctes}, candidates AS (${source}),
    page_rows AS (SELECT *,row_number() OVER (ORDER BY ${order}) AS position_in_page FROM candidates
      ORDER BY ${order} LIMIT $limit OFFSET $offset)
    SELECT ${slug ? 'EXISTS (SELECT 1 FROM target)' : 'true'} AS found,
      ${tree.length > 1 ? 'EXISTS (SELECT 1 FROM bikes)' : 'true'} AS coherent,
      (SELECT count(*)::int FROM candidates) AS total,
      to_jsonb(ARRAY(SELECT ${dto} FROM page_rows r ORDER BY r.position_in_page)) AS items`;
  return { sql, bind };
}

export async function publicCatalog(view: View, query: CatalogQuery, slug?: string) {
  const { sql, bind } = catalogQuery(view, query, slug);
  const [result] = await sequelize.query<{ found: boolean; coherent: boolean; total: number; items: Record<string, unknown>[] }>(
    sql, { bind, type: QueryTypes.SELECT },
  );
  if (!result.found) throw new ProductServiceError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  if (!result.coherent) throw new ProductServiceError(400, 'INVALID_MOTORCYCLE_FILTER', 'Inconsistent motorcycle hierarchy');
  const data = result.items.map(row => publicDto(view, row));
  if (view === 'detail') return { data: data[0] };
  return { data, pagination: buildPaginationMeta(result.total, query) };
}
