'use strict';
const {key}=require('./global.cjs');
const fs=require('node:fs');
const baseline=[84,26,374,2,5,119,87,110,5,109,218,218,3];
function coverage(current,creates,global){
  const lines=['# Cobertura del catálogo · '+new Date().toLocaleDateString('es-PE',{timeZone:'America/Lima',dateStyle:'long'}),'',
    'La columna SQL refleja la última lectura en desarrollo. Proyección suma únicamente altas sin conflicto. Base corresponde a la lectura previa del Prompt 18.','',
    '| Relación | Base | SQL | Proyección |','|---|---:|---:|---:|'];
  const t={};
  Object.entries(current).forEach(([table,rows],i)=>{
    t[table]=rows.concat(creates.filter(x=>x.table===table).map(x=>x.row));
    lines.push('| '+[table,baseline[i],rows.length,t[table].length].join(' | ')+' |');
  });
  const {motorcycle_brands:b,motorcycle_models:m,motorcycle_generations:g,motorcycle_variants:v}=t;
  const ids=rows=>new Map(rows.map(r=>[r.id,r]));
  const brands=ids(b),models=ids(m),generations=ids(g),segments=ids(t.motorcycle_segments);
  const counts=new Map(b.map(r=>[r.id,[r.slug,0,0,0]]));
  const seen=new Set();
  function unique(...parts){
    const k=JSON.stringify(parts);
    if(seen.has(k)||parts.some(x=>!x))throw Error('Duplicate or empty key');
    seen.add(k);
  }
  for(const row of b)unique('brand',row.slug);
  for(const row of m){
    if(!brands.has(row.brand_id)||row.segment_id&&!segments.has(row.segment_id))throw Error('Model parent');
    unique('model',row.brand_id,row.slug);unique('name',row.brand_id,key(row.name));
    counts.get(row.brand_id)[1]++;
  }
  for(const row of g){
    unique('generation',row.model_id,row.slug);
    if(row.year_to&&row.year_from>row.year_to)throw Error('Generation years');
    counts.get(models.get(row.model_id).brand_id)[2]++;
  }
  const years=new Map(),markets=new Map();
  for(const row of v){
    unique('variant',row.generation_id,row.slug,row.market);
    const parent=generations.get(row.generation_id);
    if(row.year_from<parent.year_from||row.year_to&&row.year_from>row.year_to||
      parent.year_to&&(!row.year_to||row.year_to>parent.year_to))throw Error('Variant years');
    counts.get(models.get(parent.model_id).brand_id)[3]++;
    markets.set(row.market,1+(markets.get(row.market)||0));
    years.set(row.year_from,1+(years.get(row.year_from)||0));
  }
  const sources=require('../../data/catalog/global/manifest.json').sources;
  const regions=new Map();
  for(const brand of global)for(const model of brand.models)for(const source of model.sources){
    const region=sources[source].market||(source.startsWith('us')?'US':'NL');
    if(!regions.has(region))regions.set(region,new Set());
    regions.get(region).add(brand.brand+'/'+model.slug);
  }
  lines.push('','## '+(creates.length?'Proyección pendiente de importación':'Catálogo observado en SQL'),'',
    'Modelos con generación '+new Set(g.map(x=>x.model_id)).size+'. Generaciones con variante '+new Set(v.map(x=>x.generation_id)).size+
    '. Modelos sin segmento '+m.filter(x=>!x.segment_id).length+'. Variantes sin cilindrada '+v.filter(x=>!x.displacement_cc).length+'.',
    '', 'Compatibilidades verificadas '+t.product_compatibilities.filter(x=>x.verification_status==='VERIFIED').length+
    '. Pendientes '+t.product_compatibilities.filter(x=>x.verification_status==='PENDING').length+'.',
    '', '## Mercados y años','',
    'Denominaciones por mercado del suplemento, con posibles solapamientos. El catálogo base contiene además 374 etiquetas US MY2025. El mercado no identifica origen ni fábrica.','',
    [...regions].sort().map(([k,s])=>k+' '+s.size).join(' · '),'',
    'Variantes por mercado en la jerarquía. '+[...markets].map(x=>x.join(' ')).join(' · '),'',
    'Variantes por primer año del intervalo. En NL refleja primeras matriculaciones observadas. No acredita continuidad ni vigencia.','',
    [...years].sort().map(x=>x.join(' ')).join(' · '),'','## Fabricantes y marcas registradas','',
    '| Marca | Modelos | Tipos o generaciones | Variantes |','|---|---:|---:|---:|');
  for(const row of [...counts.values()].sort())lines.push('| '+row.join(' | ')+' |');
  lines.push('','## Calidad de los campos en SQL','');
  for(const table of ['motorcycle_brands','product_brands']){
    const missing=current[table].filter(r=>!r.country_code).map(r=>r.slug).sort();
    lines.push('### '+table+' · '+missing.length+' sin país de '+current[table].length,'',missing.join(', ')||'Sin pendientes.','');
  }
  const engines=current.motorcycle_variants.filter(r=>r.fuel_type!=='ELECTRIC');
  const actual=current.motorcycle_variants;
  lines.push('## Segmentos y equipamiento en SQL','',
    '| Segmento | Modelos |','|---|---:|');
  for(const s of current.motorcycle_segments.slice().sort((a,b)=>a.slug.localeCompare(b.slug))){
    lines.push('| '+s.slug+' | '+current.motorcycle_models.filter(m=>m.segment_id===s.id).length+' |');
  }
  lines.push('', 'ABS afirmativo en '+actual.filter(v=>v.has_abs===true).length+
    ' variantes, negativo en '+actual.filter(v=>v.has_abs===false).length+
    ' y desconocido en '+actual.filter(v=>v.has_abs===null).length+'.','',
    '| Transmisión | Variantes |','|---|---:|');
  for(const [kind,rows] of Object.entries(Object.groupBy(actual,v=>v.transmission_type||'Desconocida')).sort(([a],[b])=>a.localeCompare(b))){
    lines.push('| '+kind+' | '+rows.length+' |');
  }
  lines.push('');
  lines.push('Variantes eléctricas excluidas del control de cilindrada y cilindros '+(current.motorcycle_variants.length-engines.length)+
    '. De '+engines.length+' variantes restantes, '+engines.filter(r=>!r.displacement_cc).length+' carecen de cilindrada y '+
    engines.filter(r=>!r.cylinder_count).length+' de número de cilindros.','',
    'Los campos sin evidencia permanecen vacíos. Ver [fuentes y criterios](GLOBAL_MOTORCYCLE_CATALOG.md).');
  fs.writeFileSync('docs/CATALOG_COVERAGE_REPORT.md',lines.join('\n')+'\n');
  return {projected:creates.length,heapMiB:Math.round(process.memoryUsage().heapUsed/1048576)};
}
module.exports={coverage};
