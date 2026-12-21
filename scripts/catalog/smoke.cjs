'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { target } = require('./cli.cjs');
const cfg=target(require('dotenv').parse(fs.readFileSync('.env')), process.env);
Object.assign(process.env,{DB_HOST:cfg.host,LOG_LEVEL:'silent',NODE_ENV:'development'});
const app=require('../../dist/app').default;
const {sequelize}=require('../../dist/config/database');
require('../../dist/database/models').initializeModels(sequelize);
const request=require('supertest')(app);
const api='/api/v1';
async function check(){
  const admin=process.argv[2]==='login';
  sequelize.addHook('afterConnect',async c=>{
    const {rows:[r]}=await c.query('SELECT current_database() db,host(inet_server_addr()) host,inet_server_port() port');
    assert.equal(r.db,cfg.database);assert.equal(r.host,cfg.host);assert.equal(r.port,cfg.port);
    if(!admin)await c.query('SET default_transaction_read_only = on');
  });
  if(admin){
    const login=JSON.parse(fs.readFileSync(0,'utf8'));
    const agent=require('supertest').agent(app);
    const result=await agent.post(api+'/auth/login').set('X-LSG-Client','admin').send(login).expect(200);
    try {
      const me=await agent.get(api+'/auth/me').set('Authorization','Bearer '+result.body.data.accessToken).expect(200);
      assert(Array.isArray(me.body.data.permissions));
    } finally {
      await agent.post(api+'/auth/logout').set('X-LSG-Client','admin').expect(200);
    }
    console.log('PASS login/me/logout');return;
  }
  const read=async (route,query={})=>{
    const r=await request.get(api+'/public/'+route).query(query);
    console.log(route,r.status);
    assert.equal(r.status,200);
    assert(!/storagePath|internalNotes|sourceReference/.test(r.text));
    return r.body;
  };
  const moto=async(k,q)=>(await read('motorcycles/'+k,q)).data;
  const brand=(await moto('brands',{search:'Kawasaki'})).find(b=>b.slug==='kawasaki');
  assert((await moto('segments',{})).length);
  const model=(await moto('models',{brandId:brand.id,search:'Ninja 500'})).find(m=>m.slug==='ninja-500');
  const gens=await moto('generations',{modelId:model.id});
  const g=gens.find(x=>x.slug==='ninja-500-us-2024');
  const variants=await moto('variants',{generationId:g.id,year:2025});
  assert.equal(variants.length,3);
  const first=await moto('models',{limit:10,brandId:brand.id});
  const second=await moto('models',{limit:10,brandId:brand.id,page:2});
  assert.equal(first.length,10);assert.equal(second.length,10);
  assert(!first.some(x=>second.some(y=>y.id===x.id)));
  if(process.argv[2]==='classified'){
    const rtm=(await moto('brands',{search:'RTM'})).find(b=>b.slug==='rtm');
    assert.equal(rtm.countryCode,'PE');
    const moped=(await moto('segments',{search:'Moped'})).find(s=>s.slug==='moped');
    const scooters=await moto('models',{segmentId:moped.id,limit:10});
    assert.equal(scooters.length,10);
    assert(scooters.every(m=>m.segmentId===moped.id));
    const sport=(await moto('models',{brandId:brand.id,search:'Ninja 650'})).find(m=>m.slug==='ninja-650-abs');
    const types=await moto('generations',{modelId:sport.id});
    const trims=await moto('variants',{market:'NL',generationId:types.find(t=>t.slug==='nl-ex650k').id});
    assert(trims.length&&trims.every(t=>t.hasAbs===true&&t.transmissionType==='MANUAL'));
  }
  if(['global','enriched','classified'].includes(process.argv[2])){
    if(process.argv[2]!=='global'){
      const ronco=(await moto('brands',{search:'Ronco'})).find(b=>b.slug==='ronco');
      assert.equal(ronco.countryCode,'PE');
      assert.equal(brand.countryCode,'JP');
    }
    const nl=gens.find(x=>x.slug==='nl-ex500g');
    const versions=await moto('variants',{generationId:nl.id,market:'NL',year:2025});
    assert(versions.length && versions.every(x=>x.market==='NL'));
    if(process.argv[2]!=='global'){
      assert(versions.every(v=>v.displacementCc>0 && v.cylinderCount>0));
      const filtered=await moto('variants',{generationId:nl.id,minCc:versions[0].displacementCc+1});
      assert(!filtered.some(v=>v.id===versions[0].id));
    }
    const seat=(await read('products',{search:'99994-2003-234'})).data.find(x=>x.sku==='LSG-DEMO-KAW-002');
    assert.equal((await read('products/'+seat.slug+'/compatibilities')).data.length,3);
    assert(!(await read('products',{variantId:versions[0].id,year:2025})).data.some(x=>x.id===seat.id));
  }
  const list=await read('products',{limit:5});
  assert.equal(list.data.length,5);
  assert(list.pagination.total>=101);
  const page=await read('products',{limit:5,page:2});
  assert(!page.data.some(x=>list.data.some(y=>y.id===x.id)));
  for(const path of ['featured','categories','brands'])assert((await read('products/'+path)).data.length);
  const query={motorcycleBrandId:brand.id,motorcycleModelId:model.id,generationId:g.id,variantId:variants[0].id,year:2025};
  const item=(await read('products',query)).data.find(x=>x.sku==='LSG-DEMO-KAW-001');
  assert.equal(item.match.kind,'VERIFIED');
  for(const search of ['Parabrisas',item.sku,'99994-2008'])assert((await read('products',{search})).data.some(x=>x.id===item.id));
  assert(!(await read('products',{...query,year:2023})).data.some(x=>x.id===item.id));
  const detail=(await read('products/'+item.slug)).data;
  assert.equal(detail.images.length,2);assert.equal(detail.attributes.length,1);
  assert.equal(detail.effectivePrice,'42.50');assert.equal(detail.currency,'USD');
  assert.equal((await read('products/'+item.slug+'/compatibilities')).data.length,3);
  await read('products/'+item.slug+'/related');
  for (const image of detail.images)await request.get(image.url).expect('Content-Type',/webp/).expect(200);
  assert((await read('products',{currency:'PEN',sortBy:'price_asc',onSale:true})).data.length);
  await request.get(api+'/admin/products').expect(401);
  console.log('PASS public demo and unauthenticated admin guard');
}
check().catch(e=>{console.error('Smoke failed',e.name,e.status||'',e.stack?.split('\n').find(s=>s.includes('smoke.cjs:'))?.match(/smoke.cjs:\d+/)?.[0]);process.exitCode=1}).finally(()=>sequelize.close());
