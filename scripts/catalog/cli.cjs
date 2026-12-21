'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Client } = require('pg');
const { validate, products, listing } = require('./dataset.cjs');
const { files } = require('../../src/config/test-schema.cjs');
const digest = x => crypto.createHash('sha256').update(x).digest('hex');
const tables = ['motorcycle_brands','motorcycle_segments','motorcycle_models','motorcycle_generations',
  'motorcycle_variants','product_brands','categories','products','product_identifiers','product_listings',
  'product_images','product_attributes','product_compatibilities'];
const check = (ok, reason) => { if (!ok) throw Error(reason); };
function target(e, env) {
  check(e.NODE_ENV === 'development' && (!env.NODE_ENV || env.NODE_ENV === 'development') &&
    e.DB_NAME === 'lsg_development' && ['localhost','127.0.0.1'].includes(e.DB_HOST) &&
    e.DB_PORT === '5432' && !e.DATABASE_URL && e.DB_PASSWORD && e.DB_USER==='lsg_app' &&
    !Object.keys(env).some(k => /^(PG|DATABASE_URL|DB_|RAILWAY_|LSG_IT_|LSG_ALLOW_TEST_DB)/i.test(k)), 'Unsafe target');
  return { user: e.DB_USER, password: e.DB_PASSWORD, host:'127.0.0.1', port:5432,
    database:'lsg_development', ssl:false, connectionTimeoutMillis:5000 };
}
function resolve(rows, key) {
  const found = rows.filter(r => Object.entries(key).every(([k,v]) => r[k] === v));
  check(found.length < 2, 'Ambiguous key');
  return found[0];
}
function plan(data, current, scope) {
  const creates = [], counts = {}, conflicts = [];
  const all = Object.fromEntries(tables.map(t => [t, [...current[t]]]));
  const {key:normalize,slug}=require('./global.cjs');
  const indexes=new Map();
  function lookup(table,fields,values){
    const index=table+':'+fields.join(',');
    if(!indexes.has(index))indexes.set(index,{size:0,map:new Map()});
    const state=indexes.get(index);
    while(state.size<all[table].length){
      const row=all[table][state.size++];
      const code=JSON.stringify(fields.map(k=>k==='normalized'?normalize(row.name):row[k]));
      state.map.set(code,state.map.has(code)?null:row);
    }
    return state.map.get(JSON.stringify(values));
  }
  const visited=new Set();
  function ensure(table, key, values, reference=false) {
    const count = counts[table] ??= { new:0, existing:0, conflicts:0 };
    const old = lookup(table,Object.keys(key),Object.values(key));
    check(old!==null,'Ambiguous key');
    const tag = table + ':' + JSON.stringify(key);
    const h = digest('LSG-demo-v1:' + tag);
    const id = [h.slice(0,8),h.slice(8,12),'8'+h.slice(13,16),'a'+h.slice(17,20),h.slice(20,32)].join('-');
    const row = { id, ...key, ...values };
    const other=r=>r!==undefined && r!==old;
    const clash=other(lookup(table,['id'],[id])) ||
      (table==='products' && all.products.some(p=>p!==old && (p.slug===row.slug||p.sku.toUpperCase()===row.sku))) ||
      (table==='motorcycle_models' && (other(lookup(table,['brand_id','normalized'],[row.brand_id,normalize(row.name)])) ||
        (old && normalize(old.name)!==normalize(row.name))));
    if (clash || (old && (old.is_active === false || (!reference && old.id !== id)))) {
      count.conflicts++; conflicts.push(tag);
    } else if (old) {if(!visited.has(tag))count.existing++;}
    else {
      count.new++; creates.push({table,row}); all[table].push(row);
    }
    visited.add(tag);
    return old?.id ?? id;
  }
  const ref = (t,s) => {
    const r = resolve(all[t],{slug:s});
    check(r && r.is_active !== false,'Missing reference: '+s);
    return r.id;
  };
  for (const [t,rows] of Object.entries(data.refs)) {
    if (scope==='products' && t.startsWith('motorcycle') || scope==='motorcycles' && !t.startsWith('motorcycle')) continue;
    for (const r of rows) {
      if (t==='categories') ref(t,r.slug);
      ensure(t,{slug:r.slug},{name:r.name},true);
    }
  }
  if (scope !== 'motorcycles') {
    for (const [slug,name] of [['remus','Remus'],['spark','Spark'],['twin-air','Twin Air'],['sw-motech','SW-Motech'],['givi','Givi']])
      ensure('product_brands',{slug},{name},true);
  }
  if (scope !== 'products') {
    for (const [slug,name] of [['peugeot-motocycles','Peugeot Motocycles'],['haojue','Haojue'],['um','UM'],['can-am','Can-Am']])
      ensure('motorcycle_brands',{slug},{name},true);
    ensure('motorcycle_segments',{slug:'electric'},{name:'Electric'},true);
    for (const b of data.bikes) {
      const values = {name:b.name};
      if (b.brand==='kawasaki' && b.slug==='ninja-500') values.segment_id=ref('motorcycle_segments','sport');
      ensure('motorcycle_models',{brand_id:ref('motorcycle_brands',b.brand),slug:b.slug},values,true);
    }
  }
  if(scope!=='products')for(const b of data.global){
    const brand_id=ensure('motorcycle_brands',{slug:b.brand},{name:b.label},true);
    for(const m of b.models){
      const model_id=ensure('motorcycle_models',{brand_id,slug:m.slug},{name:m.name},true);
      for(const g of m.generations){
        const generation_id=ensure('motorcycle_generations',{model_id,slug:'nl-'+slug(g.type)},{
          name:'NL · '+g.type,manufacturer_code:g.type,year_from:g.from,year_to:g.to,
          description:'RDW · Tipo homologado. Intervalo de primeras matriculaciones observado en Países Bajos.'});
        for(const v of g.variants){
          const code=v.variant+' / '+v.version;
          ensure('motorcycle_variants',{generation_id,market:'NL',slug:'nl-'+slug(code)+'-'+digest(JSON.stringify([v.variant,v.version])).slice(0,10)},
            {name:'RDW · '+code,year_from:v.from,year_to:v.to,fuel_type:v.fuel});
        }
      }
    }
  }
  const model = resolve(all.motorcycle_models,{brand_id:ref('motorcycle_brands','kawasaki'),slug:'ninja-500'});
  check(model?.is_active!==false && model,'Import motorcycles first');
  const gkey = {model_id:model.id,slug:'ninja-500-us-2024'};
  const trims = [['standard','Standard',false],['abs','ABS',true],['se-abs','SE ABS',true]];
  if (scope!=='products') {
    const gen = ensure('motorcycle_generations',gkey,{name:'Ninja 500 · US MY2024',year_from:2024,year_to:2026});
    for (const [slug,name,has_abs] of trims) ensure('motorcycle_variants',
      {generation_id:gen,slug,market:'US'},{name,has_abs,year_from:2024,year_to:2026});
  }
  if (scope!=='motorcycles') products(data.groups).forEach((item,i)=>{
    const pid=ensure('products',{sku:item.sku},{name:'[DEMO] '+item.name,slug:item.sku.toLowerCase(),
      category_id:ref('categories',item.category),brand_id:item.brand ? ref('product_brands',item.brand) : null,
      product_type:item.part ? 'ACCESSORY' : item.category.startsWith('herramientas') ? 'TOOL' :
        item.category.startsWith('lubricantes') ? 'CONSUMABLE' : 'PART',
      compatibility_type:item.part ? 'SPECIFIC' : 'UNVERIFIED'});
    const product_id=pid;
    ensure('product_listings',{product_id},listing(item,i));
    for(const is_primary of [true,false]) ensure('product_images',
      {product_id,url:'/api/v1/public/demo-images/'+item.sku.toLowerCase()+(is_primary?'-1':'-2')+'.webp'},
      {is_primary,sort_order:is_primary?0:1,alt_text:'DEMO · Ilustración provisional · '+item.name});
    const label = item.part ? 'Acabado' : item.category.endsWith('-cadenas') ? 'Paso de cadena' :
      item.category.includes('aceites-') ? 'Viscosidad' : /pinones|catalinas/.test(item.category) ? 'Dentado' : 'Configuración';
    ensure('product_attributes',{product_id,attribute_key:'demo_option'},
      {label:label+' · DEMO',value:JSON.stringify(item.option),is_public:true});
    ensure('product_attributes',{product_id,attribute_key:'demo_source'},
      {label:'Origen interno',value:JSON.stringify(item.part ? item.source??data.manifest.accessory : 'Simulado'),is_public:false});
    if(item.part) {
      const gen=resolve(all.motorcycle_generations,gkey);
      check(gen?.is_active!==false && gen?.year_from===2024 && gen.year_to===2026,'Review motorcycle generation');
      ensure('product_identifiers',{product_id,identifier_type:'MPN',normalized_value:item.part.replaceAll('-','')},
        {value:item.part,is_primary:true,manufacturer:'Kawasaki'});
      for(const [slug,,abs] of trims){
        const v=resolve(all.motorcycle_variants,{generation_id:gen.id,slug,market:'US'});
        check(v?.is_active!==false && v?.has_abs===abs && v.year_from===2024 && v.year_to===2026,'Review motorcycle variant');
        const [year_from,year_to]=item.ranges?item.ranges[slug]:[2024,2026];
        ensure('product_compatibilities',{product_id,variant_id:v.id,year_from,year_to},
          {source_reference:item.source??data.manifest.accessory,verification_status:'VERIFIED',verified_at:'2026-12-19T00:00:00Z',fitment_type:'DIRECT'});
      }
    }
  });
  return {creates,counts,conflicts};
}
function privateDir(){
  const root=path.join(process.env.LOCALAPPDATA,'LSG-Catalog-Private');
  check(fs.lstatSync(root).isDirectory(),'Missing private directory');
  require('child_process').execFileSync('powershell.exe',['-NoProfile','-Command',
    "$a=Get-Acl (Join-Path $env:LOCALAPPDATA 'LSG-Catalog-Private');if(!$a.AreAccessRulesProtected -or $a.Access.Count -ne 1 -or $a.Access[0].IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value){exit 1}"],{stdio:'ignore'});
  return root;
}
function backup(dir){
  const file=fs.readdirSync(dir).filter(n=>/^dev-\d+\.dump$/.test(n)).sort().pop();
  check(file && Date.now()-fs.statSync(path.join(dir,file)).mtimeMs<86400000 &&
    digest(fs.readFileSync(path.join(dir,file)))===fs.readFileSync(path.join(dir,file+'.sha256'),'utf8'),'Missing verified recent backup');
  return file;
}
function makeBackup(config,dir){
  const name='dev-'+Date.now()+'.dump';
  const file=path.join(dir,name);
  check(!fs.existsSync(file),'Duplicate backup');
  function run(exe,args){
    const binary=path.join(process.env.ProgramFiles,'PostgreSQL','18','bin',exe+'.exe');
    const result=require('node:child_process').spawnSync(binary,args,{
      env:{...process.env,PGPASSWORD:config.password},encoding:'utf8',stdio:['ignore','pipe','pipe'],
    });
    check(result.status===0,'Backup verification failed');
    return result.stdout;
  }
  run('pg_dump',['-h',config.host,'-p',String(config.port),'-U',config.user,'-d',config.database,'-w','-Fc','-f',file]);
  const list=run('pg_restore',['--list',file]);
  check(list.includes('TABLE DATA public products') && list.includes('TABLE DATA public sequelize_meta'),'Incomplete backup');
  run('pg_restore',['--file=NUL',file]);
  fs.writeFileSync(file+'.sha256',digest(fs.readFileSync(file)),{flag:'wx',flush:true});
  return {name,bytes:fs.statSync(file).size,readable:true};
}
async function grant(q){
  const roles=await q("SELECT id FROM public.roles WHERE is_active AND code IN ('ADMIN','SUPER_ADMIN') FOR UPDATE");
  check(roles.length===2,'Roles changed');
  let added=0,links=0;
  for(const action of ['create','update','publish','archive']){
    const code='listings.'+action;
    added+=(await q("INSERT INTO public.permissions(id,code,name,module,created_at,updated_at) VALUES ($1,$2,$3,'listings',now(),now()) ON CONFLICT(code) DO NOTHING RETURNING id",[crypto.randomUUID(),code,'listings - '+action])).length;
    const [permission]=await q("SELECT id FROM public.permissions WHERE code=$1 AND module='listings'",[code]);
    check(permission,'Permission conflict');
    for(const r of roles) links+=(await q('INSERT INTO public.role_permissions(role_id,permission_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING role_id',[r.id,permission.id])).length;
  }
  return {added,links};
}
async function rollback(q,dir,run){
  check(/^[a-f0-9-]{36}$/.test(run),'Invalid run');
  const doc=JSON.parse(fs.readFileSync(path.join(dir,run+'.json'),'utf8'));
  check(doc.run===run && doc.database==='lsg_development','Wrong run');
  for(const {table,id,xmin} of doc.created.reverse()){
    check(tables.includes(table) && id[14]==='8','Invalid relation');
    const deps=await q(`SELECT format('SELECT 1 FROM %I.%I WHERE %I=$1 LIMIT 1',n.nspname,c.relname,a.attname) AS sql
      FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
      JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.conkey[1]
      WHERE k.contype='f' AND k.confrelid=$1::regclass`,['public.'+table]);
    for(const d of deps) check(!(await q(d.sql,[id])).length,'Dependent records');
    check((await q('DELETE FROM public.'+table+' WHERE id=$1 AND xmin::text=$2 RETURNING id',[id,xmin])).length===1,'Modified or missing record');
  }
  return {removed:doc.created.length};
}
async function main(){
  const [cmd,scope='all',approval]=process.argv.slice(2);
  check(['enrich-plan','enrich','validate','coverage','report','plan','import','rollback','permissions','backup'].includes(cmd),'Unknown command');
  const data=validate();
  if(cmd==='validate')return {baseModels:data.bikes.length,global:require("../../data/catalog/global/manifest.json").counts,products:products(data.groups).length};
  const expected=path.join(require('node:os').homedir(),'Desktop','Los Santos Garage','Los-Santos-Garage-BackEnd');
  check(fs.realpathSync('.')===expected && fs.realpathSync(path.resolve(__dirname,'../..'))===expected,'Wrong checkout');
  const config=target(require('dotenv').parse(fs.readFileSync('.env')),process.env);
  const client=new Client(config);
  const q=async(sql,params)=>(await client.query(sql,params)).rows;
  await client.connect();
  try{
    const write=['enrich','import','rollback','permissions'].includes(cmd);
    await q('BEGIN ISOLATION LEVEL SERIALIZABLE '+(write?'READ WRITE':'READ ONLY'));
    await q("SET LOCAL lock_timeout='4s'");
    const [identity]=await q("SELECT current_user='lsg_app' AND session_user=current_user AS app,current_database() db, host(inet_server_addr()) host,inet_server_port() port,current_schema() schema,current_setting('server_version_num') v, pg_get_userbyid(datdba)=current_user AS owner FROM pg_database WHERE datname=current_database()");
    check(identity.app && identity.db===config.database && identity.host===config.host && identity.port===config.port && identity.schema==='public' && identity.owner && identity.v==='180004','Identity mismatch');
    check(JSON.stringify((await q('SELECT name FROM public.sequelize_meta ORDER BY name')).map(x=>x.name))===JSON.stringify(files),'Migration mismatch');
    if(cmd==='backup')return makeBackup(config,privateDir());
    const dir=write?privateDir():null;
    if(write)check(!fs.readdirSync(dir).some(f=>f.endsWith('.pending')),'Unresolved pending manifest');
    const dump=write?backup(dir):null;
    if(cmd==='permissions'){
      check(scope==='ADMIN+SUPER_ADMIN','Approval required');
      const result=await grant(q);
      await q('COMMIT');return result;
    }
    if(write)await q('LOCK TABLE '+tables.map(t=>'public.'+t).join(',')+' IN SHARE ROW EXCLUSIVE MODE');
    if(cmd==='rollback'){
      check(approval==='CONFIRM-ROLLBACK','Confirmation required');
      const result=await rollback(q,dir,scope);await q('COMMIT');return result;
    }
    check(['all','products','motorcycles'].includes(scope),'Unknown scope');
    const current={};
    for(const table of tables)current[table]=await q('SELECT *, xmin::text AS revision FROM public.'+table+' ORDER BY id');
    if(cmd==='enrich'||cmd==='enrich-plan'){
      check(scope==='all','Unexpected correction scope');
      return await require('./enrich.cjs').enrich({current,global:data.global,q,dir,dump,approval});
    }
    const totals=Object.fromEntries(tables.map(t=>[t,current[t].length]));
    if(cmd==='report'){
      const [demo]=await q(`SELECT count(*)::int total,count(distinct upper(sku))::int skus,count(distinct p.slug)::int slugs,
        count(*) FILTER(WHERE l.id IS NULL OR
          (NOT price_on_request AND (regular_price IS NULL OR regular_price<=0 OR sale_price>=regular_price)) OR
          (price_on_request AND (regular_price IS NOT NULL OR sale_price IS NOT NULL)) OR
          (status='PUBLISHED' AND (NOT p.is_active OR NOT c.is_active OR (p.brand_id IS NOT NULL AND NOT b.is_active)
          OR published_at IS NULL OR trim(title)='')))::int invalid,
        count(*) FILTER(WHERE (SELECT count(*) FROM public.product_images i
          WHERE i.product_id=p.id AND i.is_active AND i.is_primary)<>1)::int bad_primary
        FROM public.products p JOIN public.categories c ON c.id=p.category_id
        LEFT JOIN public.product_brands b ON b.id=p.brand_id
        LEFT JOIN public.product_listings l ON l.product_id=p.id WHERE p.sku LIKE 'LSG-DEMO-%'`);
      const [integrity]=await q(`SELECT (SELECT count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace
        AND NOT convalidated)::int unvalidated,count(*) FILTER(WHERE pc.verification_status='VERIFIED'
        AND pc.verified_at IS NOT NULL AND pc.year_from>=greatest(v.year_from,g.year_from)
        AND pc.year_to<=least(v.year_to,g.year_to))::int verified_ranges
        FROM public.product_compatibilities pc JOIN public.motorcycle_variants v ON v.id=pc.variant_id
        JOIN public.motorcycle_generations g ON g.id=v.generation_id`);
      const assignments=await q(`SELECT r.code,count(*)::int AS permissions FROM public.roles r
        JOIN public.role_permissions rp ON rp.role_id=r.id JOIN public.permissions p ON p.id=rp.permission_id
        WHERE p.code IN ('listings.create','listings.update','listings.publish','listings.archive') GROUP BY r.code`);
      return {totals,demo,integrity,assignments,states:await q('SELECT status,currency,count(*) FROM public.product_listings GROUP BY status,currency')};
    }
    const {creates,counts,conflicts}=plan(data,current,scope);
    if(cmd==='coverage'){
      check(!conflicts.length && scope==='all','Invalid projection');
      return require('./coverage.cjs').coverage(current,creates,data.global);
    }
    const token=digest(JSON.stringify({scope,current,creates})).slice(0,24);
    const summary={counts,new:creates.length,skipped:Object.values(counts).reduce((n,x)=>n+x.existing,0),conflicts,token};
    if(!write)return summary;
    check(!conflicts.length && token===approval,'Conflict or stale plan');
    if(!creates.length)return summary;
    const run=crypto.randomUUID(),created=[];
    for(const table of tables){
      const groups=new Map();
      for(const entry of creates.filter(c=>c.table===table)){
        const cols=Object.keys(entry.row).join(',');
        if(!groups.has(cols))groups.set(cols,[]);
        groups.get(cols).push(entry.row);
      }
      for(const [cols,rows] of groups)for(let i=0;i<rows.length;i+=300){
        const args=[];
        const tuples=rows.slice(i,i+300).map(row=>'('+Object.values(row).map(value=>'$'+args.push(value)).join(',')+')');
        const saved=await q('INSERT INTO public.'+table+' ('+cols+') VALUES '+tuples.join(',')+' RETURNING id,xmin::text AS version',args);
        check(saved.length===tuples.length,'Incomplete batch');
        for(const r of saved)created.push({table,id:r.id,xmin:r.version});
      }
    }
    const next={};
    for(const table of tables){
      next[table]=await q('SELECT *, xmin::text AS revision FROM public.'+table+' ORDER BY id');
      check(next[table].length===current[table].length+(counts[table]?.new||0) &&
        current[table].every(r=>next[table].some(n=>n.id===r.id && n.revision===r.revision)),'Preservation failed');
    }
    const replay=plan(data,next,scope);
    check(!replay.conflicts.length && !replay.creates.length,'Replay failed');
    const pending=path.join(dir,run+'.pending');
    fs.writeFileSync(pending,JSON.stringify({run,database:identity.db,dump,token,created}),{flag:'wx',flush:true});
    await q('COMMIT');
    fs.renameSync(pending,path.join(dir,run+'.json'));
    return {run,created:created.length,counts};
  }finally{await client.query('ROLLBACK').catch(()=>{});await client.end()}
}
module.exports={target,resolve,plan,rollback};
if(require.main===module)main().then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{
  console.error('Catalog stopped:',e.code|| (e.constructor===Error && !e.message.includes('\n') ? e.message : 'validation failed'));process.exitCode=1;
});
