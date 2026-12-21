'use strict';
const fs=require('node:fs');
const {hash,read,key}=require('./global.cjs');
const {key:variantKey}=require('./engines.cjs');
const {rules}=require('../../data/catalog/classification.json');
const previous=require('../../data/catalog/enrichment.json');
const transmissions=new Map(Object.entries({M:'MANUAL',A:'AUTOMATIC',C:'CVT',D:'DUAL_CLUTCH',
  F:'FIXED_RATIO',G:'AUTOMATED',H:'HYDROSTATIC',S:'SEMI_AUTOMATIC',W:'WHEEL_HUB'}));
const triple=(a,b,c)=>JSON.stringify([a,b,c]);
function indexPages(prefix,id,column,sources){
  const index=new Map();
  for(let offset=0;;offset+=40000){
    const {url,date,rows}=JSON.parse(fs.readFileSync('.catalog-cache/'+prefix+offset+'.json'));
    if(!url.startsWith('https://opendata.rdw.nl/resource/'+id+'.json?'))throw Error('Unexpected source');
    sources.push({url,date,count:rows.length,sha256:hash(JSON.stringify(rows))});
    for(const row of rows){
      const k=triple(row.typegoedkeuringsnummer,row.codevarianttgk,row.codeuitvoeringtgk);
      if(!index.has(k))index.set(k,new Set());
      index.get(k).add(row[column]);
    }
    if(rows.length<40000)return index;
  }
}
function unanimous(v,index){
  const codes=new Set(v.approvals.flatMap(a=>[...(index.get(triple(a,v.variant,v.version))||[null])]));
  return codes.size===1?[...codes][0]:null;
}
function segment(brand,m,categories){
  const label=m.name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  if(['na','nvt','unknown','geen','xxx'].includes(key(label)))return;
  if(m.sources.includes('l10')){
    if(m.sources.length===1&&categories.every(c=>!c||c==='L1e'||c==='L1e-B'))return 'moped';
    return;
  }
  if(label.includes('SUPERMOTO'))return 'supermoto';
  if(brand==='kawasaki'&&/^NINJA .*SX/.test(label))return 'sport-touring';
  if(categories.length&&categories.every(c=>/^L3e-A[123]E$/.test(c)))return 'enduro';
  if(categories.length&&categories.every(c=>/^L3e-A[123]T$/.test(c)))return 'trial';
  const candidates=Object.entries(rules[brand]||{}).filter(([,pattern])=>new RegExp(pattern).test(label));
  if(candidates.length===1)return candidates[0][0];
}
function explicitAbs(label){
  return /\bABS\b/i.test(label)&&!/\b(NO|NON|WITHOUT|ZONDER|OHNE|SIN|SANS|OPTIONAL)\b/i.test(label);
}
function build(){
  const sources=[],gear=indexPages('gear','7rjk-eycs','codetypeversnellingsbak',sources);
  const classes=indexPages('category','byxc-wwua','voertuigcategorie',sources);
  const existing=new Set(previous.segments.flatMap(([b,,,models])=>models.map(m=>b+'/'+m)));
  existing.add('kawasaki/ninja-500');
  existing.add('kawasaki/ninja-zx-6r');
  const segments={},boxes={},abs=[];
  for(const b of read())for(const m of b.models){
    const id=b.brand+'/'+m.slug;
    const categories=[];
    for(const g of m.generations)for(const v of g.variants){
      categories.push(unanimous(v,classes));
      const box=transmissions.get(unanimous(v,gear));
      if(box)boxes[variantKey(v)]=box;
    }
    if(m.sources.includes('nl0')&&explicitAbs(m.name))abs.push(id);
    if(existing.has(id))continue;
    const style=segment(b.brand,m,categories);
    if(style)(segments[style]??=[]).push(id);
  }
  const file=JSON.stringify({sources,segments,abs,boxes},null,2);
  fs.writeFileSync('data/catalog/technical.json',file+'\n');
  console.log(Object.fromEntries(Object.entries(segments).map(([k,v])=>[k,v.length])));
  console.log('ABS labels',abs.length,'Gearbox configurations',Object.keys(boxes).length);
}
module.exports={unanimous,explicitAbs,segment,transmissions};
if(require.main===module)build();
