'use strict';
const fs=require('node:fs');
const crypto=require('node:crypto');
const {z}=require('zod');
const root='data/catalog/global/';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const slug=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const key=s=>slug(s).replaceAll('-','');
const aliases={bmw:'bmw-motorrad',peugeot:'peugeot-motocycles',fanticmotor:'fantic',mutt:'mutt-motorcycles',
  nortonmotorcycles:'norton',hyosungmotors:'hyosung',hyosungmotorsmachinery:'hyosung',tmmoto:'tm-racing',
  motoguzzidipiaggioc:'moto-guzzi',motoguzziofpiaggioc:'moto-guzzi',victorypolarisindinc:'victory',
  victorymotorcyclesdivis:'victory',ultravioletteautpvtltd:'ultraviolette',sachsfahrzumotortech:'sachs'};
const code=z.string().min(1).max(60).regex(/^[A-Za-z0-9 ._+&()/,'*-]+$/);
const id=z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120);
const year=z.number().int().min(1990).max(2026);
const range={from:year,to:year};
const variant=z.object({...range,variant:code,version:code,fuel:z.enum(['GASOLINE','ELECTRIC','DIESEL']),
  approvals:z.array(code).nonempty()}).strict();
const generation=z.object({...range,type:code,variants:z.array(variant)}).strict();
const schema=z.object({brand:id,label:code,models:z.array(z.object({name:code,slug:id,
  sources:z.array(z.string().regex(/^(nl|l1|history|us|region)\d+$/)).nonempty(),generations:z.array(generation)}).strict()).nonempty()}).strict();
function validateBrand(input){
  const row=schema.parse(input);
  const seen=new Set();
  function unique(...ids){
    const k=JSON.stringify(ids);
    if(seen.has(k))throw Error('Duplicate global key');
    seen.add(k);
  }
  for(const m of row.models){
    unique('name',key(m.name));unique('slug',m.slug);
    for(const g of m.generations){
      unique(m.slug,slug(g.type),'type');
      if(g.from>g.to||!slug(g.type))throw Error('Invalid generation');
      for(const v of g.variants){
        unique(m.slug,slug(g.type),v.variant,v.version);
        if(v.from<g.from||v.to>g.to||v.from>v.to)throw Error('Invalid variant');
      }
    }
  }
  return row;
}
function read(){
  const manifest=JSON.parse(fs.readFileSync(root+'manifest.json'));
  const brands=[];
  for(const [brand,digest] of Object.entries(manifest.files)){
    id.parse(brand);
    const bytes=fs.readFileSync(root+brand+'.json','utf8').replaceAll('\r','');
    if(hash(bytes)!==digest)throw Error('Checksum '+brand);
    const row=validateBrand(JSON.parse(bytes));
    if(row.brand!==brand)throw Error('Brand mismatch');
    for(const m of row.models)if(m.sources.some(s=>!Object.hasOwn(manifest.sources,s)))throw Error('Invalid model');
    brands.push(row);
  }
  return brands;
}
function build(){
  fs.mkdirSync(root,{recursive:true});
  const sources={},files={},excluded={},brands=new Map(),review=[];
  function* pages(prefix){
    for(let i=0;;i+=40000){
      const name=prefix+i;
      const {url,date,rows}=JSON.parse(fs.readFileSync('.catalog-cache/'+name+'.json'));
      sources[name]={url,date,count:rows.length};
      yield* rows;
      if(rows.length<40000)return;
    }
  }
  const registrations=[...pages('nl')];
  const match=(a,b,c)=>JSON.stringify([a,b,c]);
  const makes=new Set([...registrations.map(r=>key(r.merk)),...'askoll berini doohan generic jiajue killerbee riya senzo tomos unu ugbest'.split(' ')]);
  for(const r of pages('l1'))if(makes.has(key(r.merk)))registrations.push({...r,l1:true});else reject('L1 scope',r);
  const index=new Map(registrations.map(r=>[match(r.typegoedkeuringsnummer,r.variant,r.uitvoering),{fuel:new Set(),types:new Set()}]));
  for(const r of pages('fuel'))index.get(match(r.typegoedkeuringsnummer,r.codevarianttgk,r.codeuitvoeringtgk))?.fuel.add(r.codeenergiebron);
  for(const r of pages('factory'))index.get(match(r.typegoedkeuringsnummer,r.codevariantgk,r.codeuitvoeringtgk))?.types.add(r.typeaanduidingfabrikant);
  const names=new Map(require('../../data/catalog/taxonomy.json').motorcycle_brands.map(b=>[key(b.slug),b.slug]));
  const old=new Map(require('../../data/catalog/models.json').map(m=>[m.brand+'/'+key(m.name),m]));
  function reject(reason,row){
    excluded[reason]=(excluded[reason]||0)+1;
    review.push([reason,row.merk,row.handelsbenaming,row.typegoedkeuringsnummer]);
  }
  function model(r,source){
    const name=r.handelsbenaming?.trim().replace(/\s+/g,' ').replace(/ G\/S$/,' G-S');
    const label=r.merk;
    if(!name||/^(NA|XXX|GEEN|NVT|NIET VAN TOEPASSING|ZONDER|NONE|NULL|X+)$/i.test(name)||key(name)===key(label)||!code.safeParse(label).success||!code.safeParse(name).success||!key(label)||!key(name)||
      /^(MOTO|MOTORBIKE|SUPER|BRP|MOTO S.P.A.)$/i.test(label)||/^(N\/A|UNKNOWN|ONBEKEND|NIJA |MOTORFIETS|.*MINJA)|[;/]|[0-9] ?KW\b/i.test(name))return reject('label',r);
    const brand=Object.hasOwn(aliases,key(label))?aliases[key(label)]:names.get(key(label))||slug(label);
    names.set(key(label),brand);
    if(!brands.has(brand))brands.set(brand,{brand,label,models:new Map()});
    const models=brands.get(brand).models;
    const existing=old.get(brand+'/'+key(name));
    if(!models.has(key(name)))models.set(key(name),{name:existing?.name||name,slug:existing?.slug||slug(name),sources:[],generations:[]});
    const m=models.get(key(name));
    if(!m.sources.includes(source))m.sources.push(source);
    return m;
  }
  const valid=s=>code.safeParse(s).success&&key(s)&&!/^(-+|N\/?A|GEEN|XXX|NVT|ONBEKEND|UNKNOWN|N\.V\.T\.)$/i.test(s);
  for(const r of registrations){
    const m=model(r,r.l1?'l10':'nl0');
    if(!m)continue;
    const a=r.typegoedkeuringsnummer;
    const {fuel,types}=index.get(match(a,r.variant,r.uitvoering));
    const type=r.type||([...types].length===1?[...types][0]:null);
    if(!valid(type)||types.size&& !types.has(type)||!/^e\d+\*(168\/2013|2002\/24)\*\d+\*\d+$/i.test(a)) {reject('type',r);continue}
    const from=Number(r.lo.slice(0,4)),to=Number(r.hi.slice(0,4));
    if(!year.safeParse(from).success||!year.safeParse(to).success||from>to){reject('date',r);continue}
    let g=m.generations.find(x=>key(x.type)===key(type));
    if(!g){g={type,from,to,variants:[]};m.generations.push(g)}
    g.from=Math.min(g.from,from);g.to=Math.max(g.to,to);
    const energy=new Map([['B','GASOLINE'],['E','ELECTRIC'],['D','DIESEL']]).get([...fuel][0]);
    if(!valid(r.variant)||!valid(r.uitvoering)||fuel.size!==1||!energy){reject('version/fuel',r);continue}
    let v=g.variants.find(x=>x.variant===r.variant&&x.version===r.uitvoering);
    if(!v){v={variant:r.variant,version:r.uitvoering,fuel:energy,from,to,approvals:[]};g.variants.push(v)}
    if(v.fuel!==energy){v.fuel=null;reject('mixed',r);continue}
    v.from=Math.min(v.from,from);v.to=Math.max(v.to,to);v.approvals.push(a);
  }
  for(const r of pages('history'))if(+r.n>=3)model(r,'history0');else reject('historical singleton or pair',r);
  const us=JSON.parse(fs.readFileSync('.catalog-cache/us.json'));
  for(const r of us.rows)if(r.Make_ID===510&&r.VehicleTypeId===1&&r.Model_Name!=='KLX'&&/^(Ninja|KX|KLX|KLR|Vulcan|Versys|Z\d|W\d)/.test(r.Model_Name)){
    sources['us'+r.Model_ID]={url:us.url,date:us.date,model:r.Model_Name};
    model({merk:'KAWASAKI',handelsbenaming:r.Model_Name},'us'+r.Model_ID);
  }
  require('../../data/catalog/regions.json').forEach(([market,url,merk,labels],i)=>{
    sources['region'+i]={market,url,date:'2026-12-19',merk,labels};
    for(const handelsbenaming of labels)model({merk,handelsbenaming},'region'+i);
  });
  let models=0,generations=0,variants=0;
  for(const [brand,b] of brands){
    b.models=[...b.models.values()];
    models+=b.models.length;
    for(const m of b.models)for(const g of m.generations){
      generations++;g.variants=g.variants.filter(x=>x.fuel);variants+=g.variants.length;
    }
    const content=JSON.stringify(schema.parse(b),null,2)+'\n';
    files[brand]=hash(content);
    fs.writeFileSync(root+brand+'.json',content);
  }
  const counts={brands:brands.size,models,generations,variants,excluded};
  fs.writeFileSync('.catalog-cache/review.json',JSON.stringify(review));
  fs.writeFileSync(root+'manifest.json',JSON.stringify({version:1,dependsOn:['../models.json','../taxonomy.json','../regions.json'],counts,sources,files},null,2)+'\n');
  read();console.log(counts);
}
module.exports={validateBrand,read,key,slug,hash};
if(require.main===module)build();
