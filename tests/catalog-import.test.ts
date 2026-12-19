import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validate, listing, products } from '../scripts/catalog/dataset.cjs';
import { target, plan, resolve, rollback } from '../scripts/catalog/cli.cjs';

import { key, validateBrand } from '../scripts/catalog/global.cjs';

it('normalizes spelling while preserving model suffixes', () => {
  expect(key('Ténéré-700')).toBe(key('TENERE 700'));
  expect(key('ZX-10RR')).not.toBe(key('ZX-10R'));
});
it('rejects duplicate versions, missing fuel and unsupported dates', () => {
  const v = { variant:'A', version:'1', fuel:'ELECTRIC', approvals:['abc'], from:2020, to:2022 };
  const build = (variants: unknown[]) => validateBrand({ brand:'example', label:'Example',
    models:[{ name:'Model', slug:'model', sources:['nl0'], generations:[{
      type:'AB', from:2020, to:2022, variants,
    }] }] });
  expect(() => build([v])).not.toThrow();
  expect(() => build([v,v])).toThrow();
  expect(() => build([{ ...v, fuel:null }])).toThrow();
  expect(() => build([{ ...v, from:2019 }])).toThrow();
});
const data = validate();
type Row = Record<string, unknown>;
function initial(): Record<string, Row[]> {
  return {
    ...Object.fromEntries(Object.entries(data.refs).map(([t,rows]) =>
      [t,(rows as Row[]).map(r => ({ ...r, id: randomUUID(), is_active: true }))])),
    products: [], product_attributes: [], product_images: [], product_listings: [],
    product_identifiers: [], product_compatibilities: [], motorcycle_models: [],
    motorcycle_generations: [], motorcycle_variants: [],
  };
}
const local = { DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'lsg_development', NODE_ENV: 'development',
  DB_USER: 'lsg_app', DB_PASSWORD: randomUUID() };
it.each([{ DB_USER:'other' }, { DB_HOST: 'other' }, { DB_NAME: 'lsg-test' }, { DB_NAME: 'lsg_integration_test' },
  { DB_PORT: '55432' }, { NODE_ENV: 'production' }, { DATABASE_URL: 'other' }])('refuses a different destination', change => {
  expect(() => target({ ...local, ...change }, {})).toThrow('Unsafe target');
});
it('rejects production overrides even when the file says development', () => {
  expect(target(local,{}).host).toBe('127.0.0.1');
  for (const env of [{ NODE_ENV:'production' }, { RAILWAY_ENVIRONMENT:'production' }, { PGDATABASE:'other' }]) {
    expect(() => target(local, env)).toThrow();
  }
});
it('checks references and normalized keys before connecting', () => {
  const input = { taxonomy: data.refs, models: data.bikes, families: data.groups };
  expect(() => validate({ ...input, models: [...data.bikes, data.bikes[0]] })).toThrow();
  expect(() => validate({ ...input, families: [{ ...data.groups[0], category:'not-found' }] })).toThrow();
  expect(() => resolve([{ slug:'a' }, { slug:'a' }], { slug:'a' })).toThrow();
});
it('resolves natural keys and allows resumption without rewriting edited rows', () => {
  const rows = initial();
  const seed = (scope:string) => {
    const result = plan(data,rows,scope);
    expect(result.conflicts).toEqual([]);
    for (const {table,row} of result.creates) rows[table].push(row);
  };
  seed('motorcycles');
  seed('products');
  expect(rows.products).toHaveLength(212);
  expect(rows.product_images.filter(r=>r.is_primary)).toHaveLength(212);
  expect(rows.product_compatibilities).toHaveLength(6);
  expect(rows.product_identifiers).toHaveLength(2);
  expect(rows.motorcycle_models.length).toBeGreaterThan(3000);
  const nl=rows.motorcycle_variants.filter(v=>v.market==='NL');
  expect(nl.length).toBeGreaterThan(4000);
  expect(nl.some(v=>v.fuel_type==='ELECTRIC')).toBe(true);
  expect(rows.product_compatibilities.filter(x=>x.year_to===2025)).toHaveLength(3);
  rows.products[0].name = 'Operator edit';
  expect(plan(data,rows,'all').creates).toHaveLength(0);
  expect(rows.products[0].name).toBe('Operator edit');
});
it('reports an occupied SKU instead of overwriting the owner', () => {
  const rows = initial();
  rows.products.push({ sku:'LSG-DEMO-KAW-001', slug:'other', id:randomUUID() });
  expect(plan(data,rows,'all').conflicts.length).toBeGreaterThan(0);
  expect(rows.products[0].slug).toBe('other');
});
it('keeps the quote, publication and discount states consistent', () => {
  products(data.groups).forEach((item: Row, i: number) => {
    const row = listing(item,i);
    expect(row.title).toContain('[DEMO]');
    expect(row.price_on_request).toBe(row.regular_price === null);
    expect(row.status === 'DRAFT').toBe(row.published_at === null);
    if (row.sale_price) expect(Number(row.sale_price)).toBeLessThan(Number(row.regular_price));
  });
});
it.each(['owned','modified','dependency'])('guards selective rollback for %s rows', async mode => {
  const dir=mkdtempSync(join(tmpdir(),'lsg-manifest-'));
  const run=randomUUID();
  const file=join(dir,run+'.json');
  const id=plan(data,initial(),'all').creates[0].row.id;
  writeFileSync(file,JSON.stringify({run,database:'lsg_development',created:[{table:'motorcycle_brands',id,xmin:'21'}]}));
  const deletes: unknown[]=[];
  const query=async (sql:string,params:unknown[])=>{
    if(sql.includes('pg_constraint'))return [{sql:'check-deps'}];
    if(sql==='check-deps')return mode==='dependency'?[{}]:[];
    expect(sql).toContain('WHERE id=$1 AND xmin::text=$2');
    deletes.push(params);
    return mode==='modified'?[]:[{id}];
  };
  try {
    if(mode==='owned')expect(await rollback(query,dir,run)).toEqual({removed:1});
    else await expect(rollback(query,dir,run)).rejects.toThrow();
    expect(deletes).toEqual(mode==='dependency'?[]:[[id,'21']]);
  } finally {
    unlinkSync(file);
    rmdirSync(dir);
  }
});
