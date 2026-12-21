import { expect, it } from 'vitest';
import { consensus } from '../scripts/catalog/engines.cjs';
import { diff, changes } from '../scripts/catalog/enrich.cjs';
import { plan } from '../scripts/catalog/cli.cjs';
import { validate } from '../scripts/catalog/dataset.cjs';
import { randomUUID } from 'node:crypto';
import { explicitAbs, segment, unanimous } from '../scripts/catalog/classify.cjs';

it('uses every approval and does not assume ABS or moped status',()=>{
  const v={variant:'A',version:'11',approvals:['a','b']};
  const index=new Map([['["a","A","11"]',new Set(['M'])]]);
  expect(unanimous(v,index)).toBeNull();
  index.set('["b","A","11"]',new Set(['M']));
  expect(unanimous(v,index)).toBe('M');
  index.get('["b","A","11"]')!.add('A');
  expect(unanimous(v,index)).toBeNull();
  expect(explicitAbs('650 ABS')).toBe(true);
  for(const label of ['650','650 Non-ABS','ABS optional','ABSOLUTE'])expect(explicitAbs(label)).toBe(false);
  const model={name:'City',sources:['l10']};
  expect(segment('sample',model,['L1e-B'])).toBe('moped');
  expect(segment('sample',model,['L1e-A'])).toBeUndefined();
  expect(segment('sample',{...model,sources:['l10','nl0']},[])).toBeUndefined();
});

const motor = { motorcode:'ABC', aantalcilinders:'2', cilinderinhoud:'450.00' };
it('accepts only consistent evidence across all approvals',()=>{
  expect(consensus([motor,motor])).toEqual({engine_code:'ABC',cylinder_count:2,displacement_cc:450});
  expect(consensus([motor,null])).toEqual({});
  expect(consensus([motor,{...motor,cilinderinhoud:'449'}])).toEqual({engine_code:'ABC',cylinder_count:2});
  expect(consensus([{ motorcode:'N/A',aantalcilinders:'0',cilinderinhoud:'123.5' }])).toEqual({});
});
it('protects existing data and scopes the historical country correction',()=>{
  expect(()=>diff({slug:'other',country_code:'IN'},{country_code:'GB'})).toThrow();
  expect(diff({slug:'royal-enfield',country_code:'IN'},{country_code:'GB'}).before).toEqual({country_code:'IN'});
  expect(()=>diff({engine_code:'ABC'},{engine_code:'DEF'})).toThrow();
});
it('matches the imported hierarchy and leaves electric displacements unknown on replay',()=>{
  const data=validate();
  type Row = Record<string,unknown>;
  const current:Record<string,Row[]>={
    ...Object.fromEntries(Object.entries(data.refs).map(([k,rows])=>[k,(rows as Row[]).map(r=>({
      ...r,id:randomUUID(),is_active:true,country_code:null,
    }))])),
    motorcycle_models:[],motorcycle_generations:[],motorcycle_variants:[],products:[],
    product_listings:[],product_identifiers:[],product_images:[],product_attributes:[],product_compatibilities:[],
  };
  for(const {table,row} of plan(data,current,'all').creates)current[table].push({
    country_code:null,segment_id:null,engine_code:null,cylinder_count:null,displacement_cc:null,has_abs:null,transmission_type:null,is_active:true,...row,
  });
  const rows=new Map(Object.values(current).flat().map(r=>[r.id,r]));
  const first=changes(current,data.global);
  expect(first.insert?.slug).toBe('moped');
  current.motorcycle_segments.push({...first.insert,is_active:true});
  expect(first.counts).toMatchObject({'motorcycle_variants.has_abs':122});
  expect((first.counts as Record<string, number>)['motorcycle_variants.displacement_cc']).toBeGreaterThan(5000);
  for(const edit of first.edits)Object.assign(rows.get(edit.id)!,edit.after);
  expect(changes(current,data.global).edits).toHaveLength(0);
  expect(current.motorcycle_variants.filter(v=>v.fuel_type==='ELECTRIC').every(v=>v.displacement_cc===null)).toBe(true);
  expect(current.motorcycle_brands.find(b=>b.slug==='ronco')?.country_code).toBe('PE');
});
