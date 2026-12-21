'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {z}=require('zod');
const {hash,slug}=require('./global.cjs');
const {key}=require('./engines.cjs');
const {transmissions,explicitAbs}=require('./classify.cjs');
const technical=require('../../data/catalog/technical.json');
const supplement=require('../../data/catalog/classification.json');
const moped={id:'1a209965-0be5-4ab3-8448-03290b36dfa5',slug:'moped',name:'Moped'};
const allowed={
  motorcycle_brands:['country_code'],
  product_brands:['country_code'],
  motorcycle_models:['segment_id'],
  motorcycle_variants:['engine_code','displacement_cc','cylinder_count','transmission_type','has_abs']
};
const engine=z.object({
  engine_code:z.string().max(100).regex(/^[A-Za-z0-9][A-Za-z0-9 ._+-]*$/).optional(),
  displacement_cc:z.number().int().positive().max(20000).optional(),
  cylinder_count:z.number().int().min(1).max(16).optional()
}).strict();
function diff(row,values){
  const before={},after={};
  for(const [field,value] of Object.entries(values)){
    if(row[field]===value)continue;
    if(row[field]!==null && !(field==='country_code'&&row.slug==='royal-enfield'&&row[field]==='IN'&&value==='GB'))
      throw Error('Review existing '+field+' for '+row.slug);
    before[field]=row[field];after[field]=value;
  }
  return {before,after};
}
function changes(current,global){
  const {origins,segments}=require('../../data/catalog/enrichment.json');
  const {specs}=require('../../data/catalog/engines.json');
  const edits=[],counts={};
  function add(table,row,values){
    const {before,after}=diff(row,values);
    if(!Object.keys(after).length)return;
    if(row.is_active!==true)throw Error('Inactive '+row.slug);
    edits.push({table,id:row.id,revision:row.revision,before,after});
    for(const field in after){
      const k=table+'.'+field;
      counts[k]=(counts[k]||0)+1;
    }
  }
  for(const [name,[country,url]] of [...Object.entries(origins),...Object.entries(supplement.origins)]){
    if(!/^[A-Z]{2}$/.test(country)||!url.startsWith('https://'))throw Error('Invalid origin '+name);
    let matched=false;
    for(const table of ['motorcycle_brands','product_brands']){
      const row=current[table].find(r=>r.slug===name);
      if(row){matched=true;add(table,row,{country_code:country});}
    }
    if(!matched)throw Error('Unknown brand '+name);
  }
  const map=(rows,fn)=>new Map(rows.map(r=>[fn(r),r]));
  const brands=map(current.motorcycle_brands,r=>r.slug);
  const models=map(current.motorcycle_models,r=>r.brand_id+'/'+r.slug);
  const gens=map(current.motorcycle_generations,r=>r.model_id+'/'+r.slug);
  const variants=map(current.motorcycle_variants.filter(v=>v.market==='NL'),r=>r.generation_id+'/'+r.slug);
  const matching=current.motorcycle_segments.filter(s=>s.id===moped.id||s.slug===moped.slug||s.name.toLowerCase()==='moped');
  if(matching.length>1||matching.some(s=>s.slug!==moped.slug||s.name!==moped.name||!s.is_active))throw Error('Review moped segment');
  const insert=matching.length?null:moped;
  const extra=Object.entries(technical.segments).flatMap(([segment,items])=>items.map(item=>{
    const [brand,name]=item.split('/');
    return [brand,supplement.sources[brand]||supplement.category,segment,[name]];
  }));
  for(const [brand,url,segment,names] of [...segments,...extra]){
    const parent=segment==='moped'&&insert?insert:current.motorcycle_segments.find(r=>r.is_active&&r.slug===segment);
    if(!parent||!url.startsWith('https://'))throw Error('Segment mismatch '+segment);
    for(const name of names){
      const model=models.get(brands.get(brand)?.id+'/'+name);
      if(!model)throw Error('Missing model '+name);
      add('motorcycle_models',model,{segment_id:parent.id});
    }
  }
  const abs=new Set(technical.abs);
  const validBoxes=new Set(transmissions.values());
  for(const b of global)for(const m of b.models)for(const g of m.generations){
    const model=models.get(brands.get(b.brand)?.id+'/'+m.slug);
    const gen=gens.get(model?.id+'/nl-'+slug(g.type));
    if(!gen||gen.manufacturer_code!==g.type)throw Error('Type mismatch '+m.slug);
    for(const v of g.variants){
      const values=engine.parse(specs[key(v)]||{});
      if(v.fuel==='ELECTRIC'&&Object.keys(values).length)throw Error('Electric engine mismatch');
      const box=technical.boxes[key(v)];
      if(box!==undefined){
        if(!validBoxes.has(box))throw Error('Unknown transmission');
        values.transmission_type=box;
      }
      if(abs.has(b.brand+'/'+m.slug)){
        if(!explicitAbs(m.name)||!m.sources.includes('nl0'))throw Error('ABS evidence mismatch');
        values.has_abs=true;
      }
      if(!Object.keys(values).length)continue;
      const code=v.variant+' / '+v.version;
      const id='nl-'+slug(code)+'-'+hash(JSON.stringify([v.variant,v.version])).slice(0,10);
      const row=variants.get(gen.id+'/'+id);
      if(!row||row.name!=='RDW · '+code||row.fuel_type!==v.fuel)throw Error('Variant mismatch');
      add('motorcycle_variants',row,values);
    }
  }
  if(new Set(edits.map(e=>e.table+e.id)).size!==edits.length)throw Error('Repeated edit');
  return {edits,counts,insert};
}
async function enrich({current,global,q,dir,dump,approval}){
  const {edits,counts,insert}=changes(current,global);
  const digest=hash(JSON.stringify({insert,edits}));
  const summary={rows:edits.length,counts,newSegments:insert?1:0,digest};
  if(!dir||!edits.length)return summary;
  if(approval!==digest)throw Error('Unapproved or stale correction');
  const run=crypto.randomUUID();
  const pending=path.join(dir,run+'.pending');
  const next={...current};
  if(insert){
    const added=await q('INSERT INTO public.motorcycle_segments (id,slug,name) VALUES ($1,$2,$3) RETURNING *,xmin::text AS revision',[insert.id,insert.slug,insert.name]);
    if(added.length!==1||!added[0].is_active)throw Error('Segment creation failed');
    next.motorcycle_segments=[...current.motorcycle_segments,...added];
  }
  for(const [table,columns] of Object.entries(allowed)){
    const batch=edits.filter(e=>e.table===table);
    if(!batch.length)continue;
    const set=columns.map(k=>k+'=coalesce(src.'+k+',t.'+k+')').join(',');
    const rows=await q('UPDATE public.'+table+' t SET '+set+',updated_at=now() FROM jsonb_populate_recordset(NULL::public.'+table+',$1::jsonb) src WHERE t.id=src.id RETURNING t.id',
      [JSON.stringify(batch.map(e=>({id:e.id,...e.after})))]);
    if(rows.length!==batch.length)throw Error('Incomplete update');
    next[table]=await q('SELECT *, xmin::text AS revision FROM public.'+table+' ORDER BY id');
    const byId=new Map(batch.map(e=>[e.id,e]));
    if(next[table].length!==current[table].length)throw Error('Count changed');
    current[table].forEach((old,i)=>{
      const row=next[table][i],edit=byId.get(old.id);
      for(const k of Object.keys(old)){
        if(edit&&['updated_at','revision'].includes(k))continue;
        if(JSON.stringify(row[k])!==JSON.stringify(edit?.after[k]??old[k]))throw Error('Unexpected change '+k);
      }
    });
  }
  if(changes(next,global).edits.length)throw Error('Replay mismatch');
  fs.writeFileSync(pending,JSON.stringify({database:'lsg_development',run,dump,insert,edits}),{flag:'wx',flush:true});
  await q('COMMIT');
  fs.renameSync(pending,path.join(dir,run+'.correction.json'));
  return summary;
}
module.exports={diff,changes,enrich};
