'use strict';
const { z } = require('zod');
const taxonomy = require('../../data/catalog/taxonomy.json');
const models = require('../../data/catalog/models.json');
const families = require('../../data/catalog/families.json');
const manifest = require('../../data/catalog/manifest.json');
const slug = z.string().min(1).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const text = z.string().trim().min(1).max(120).refine(s => !s.includes('\0'));
function unique(items, key) {
  if (new Set(items.map(key)).size !== items.length) throw Error('Duplicate natural key');
}
function validate(input = { taxonomy, models, families }) {
  const refs = {};
  for (const key of ['categories','motorcycle_brands','product_brands','motorcycle_segments']) {
    const rows = z.array(z.object({ slug, name: text }).strict()).min(1).parse(input.taxonomy[key]);
    unique(rows, r => r.slug);
    refs[key] = new Set(rows.map(r => r.slug));
  }
  const bikes = z.array(z.object({ brand: slug, name: text, slug, vpic: z.number().int().positive() }).strict())
    .min(1).parse(input.models);
  unique(bikes, m => m.brand + '/' + m.slug);
  for (const m of bikes) {
    if (!refs.motorcycle_brands.has(m.brand) || !manifest.sources[m.brand]?.startsWith('https://vpic.nhtsa.dot.gov/')) throw Error('Invalid motorcycle source');
  }
  const groups = z.array(z.object({ code: z.string().regex(/^F\d{2}$/), name: text, category: slug,
    options: z.array(text).length(3) }).strict()).min(1).parse(input.families);
  unique(groups, r => r.code);
  for (const group of groups) {
    unique(group.options, x => x.toLowerCase());
    if (!refs.categories.has(group.category)) throw Error('Invalid category');
  }
  return { global:require("./global.cjs").read(), bikes, groups, refs: input.taxonomy, manifest };
}
function products(groups) {
  const rows = [{ sku: 'LSG-DEMO-KAW-001', name: 'Parabrisas alto transparente Ninja 500',
    option: 'Transparente', category: 'carroceria-y-accesorios-carenados', brand: 'kawasaki', part: '99994-2008' }];
  for (const g of groups) g.options.forEach((option,i) => rows.push({
    sku: 'LSG-DEMO-' + g.code + '-' + (i+1), name: g.name + ' · ' + option, category: g.category, option,
  }));
  rows.push({sku:'LSG-DEMO-KAW-002',name:'Colín Ninja 500',option:'Passion Red',
    category:'carroceria-y-accesorios-carenados',brand:'kawasaki',part:'99994-2003-234',
    source:manifest.seat,ranges:{standard:[2025,2025],abs:[2024,2025],'se-abs':[2025,2025]}});
  return rows;
}
function listing(item, index) {
  const quote = index % 9 === 8;
  const active = index % 13 !== 12;
  const price = 50 + (index * 53) % 920;
  const title = '[DEMO] ' + item.name;
  const short = 'Demostración LSG. Precio y disponibilidad simulados.';
  return { title, short_description: short,
    description: title + '. ' + short + ' Confirma la referencia, versión y año con el taller antes de comprar.',
    currency: index % 4 ? 'PEN' : 'USD', regular_price: quote ? null : price.toFixed(2),
    sale_price: !quote && index % 3 === 0 ? (price * 0.85).toFixed(2) : null, price_on_request: quote,
    availability: quote ? 'ON_REQUEST' : ['IN_STOCK','ON_REQUEST','LOW_STOCK','OUT_OF_STOCK','PREORDER'][index%5],
    is_featured: active && index%5 === 0, sort_order: index, status: active ? 'PUBLISHED' : 'DRAFT',
    published_at: active ? '2026-12-19T00:00:00Z' : null, seo_title: title, seo_description: short };
}
module.exports = { validate, products, listing };
