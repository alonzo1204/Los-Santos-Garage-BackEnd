'use strict';
const fs=require('node:fs');
const {read,hash}=require('./global.cjs');
const key=v=>hash(JSON.stringify([v.approvals,v.variant,v.version,v.fuel]));
function consensus(rows){
  const fields={};
  if(!rows.length||rows.some(r=>!r))return fields;
  for(const [column,source,max] of [['displacement_cc','cilinderinhoud',20000],['cylinder_count','aantalcilinders',16]]){
    const n=Number(rows[0][source]);
    if(Number.isInteger(n)&&n>0&&n<=max&&rows.every(r=>Number(r[source])===n))fields[column]=n;
  }
  const code=rows[0].motorcode?.trim();
  if(code&&/^[A-Za-z0-9][A-Za-z0-9 ._+-]{0,99}$/.test(code)&&! /^(0+|NA|NVT|NONE|UNKNOWN|GEEN|N\.V\.T\.?)$/i.test(code)&&
    rows.every(r=>r.motorcode?.trim()===code))fields.engine_code=code;
  return fields;
}
function build(){
  const index=new Map(),sources=[],specs=new Map();
  for(let offset=0;;offset+=40000){
    const {url,date,rows}=JSON.parse(fs.readFileSync('.catalog-cache/motor'+offset+'.json'));
    if(!url.startsWith('https://opendata.rdw.nl/resource/4by9-ammk.json?'))throw Error('Unexpected RDW dataset');
    sources.push({url,date,sha256:hash(JSON.stringify(rows))});
    for(const r of rows){
      const k=JSON.stringify([r.typegoedkeuringsnummer,r.codevarianttgk,r.codeuitvoeringtgk]);
      if(!index.has(k))index.set(k,[]);
      index.get(k).push(r);
    }
    if(rows.length<40000)break;
  }
  for(const b of read())for(const m of b.models)for(const g of m.generations)for(const v of g.variants){
    if(v.fuel==='ELECTRIC')continue;
    const result=consensus(v.approvals.flatMap(a=>index.get(JSON.stringify([a,v.variant,v.version]))||[null]));
    if(Object.keys(result).length)specs.set(key(v),result);
  }
  const lines=[...specs].map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v));
  fs.writeFileSync('data/catalog/engines.json','{\n"sources":'+JSON.stringify(sources)+',\n"specs":{\n'+lines.join(',\n')+'\n}}\n');
  console.log('Unique technical configurations',specs.size);
}
if(require.main===module)build();
module.exports={key,consensus};
