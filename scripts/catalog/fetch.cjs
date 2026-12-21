'use strict';
const fs=require('node:fs');
const path=require('node:path');
const cache='.catalog-cache';
fs.mkdirSync(cache,{recursive:true});
async function get(key,url){
  const dest=path.join(cache,key+'.json');
  if(fs.existsSync(dest)){
    const old=JSON.parse(fs.readFileSync(dest));
    if(old.url!==url)throw Error('Cache mismatch '+key);
    return old.rows;
  }
  for(let attempt=0;attempt<3;attempt++){
    await new Promise(r=>setTimeout(r,1400*3**attempt));
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(100000),redirect:'error'});
      if(!response.ok){
        console.warn(key,response.status);
        if(response.status<500)break;
        continue;
      }
      const result=await response.json();
      const rows=result.Results??result;
      if(!Array.isArray(rows))throw Error('Invalid response');
      fs.writeFileSync(dest,JSON.stringify({url,date:new Date().toISOString(),rows}),{flag:'wx'});
      console.log(key,rows.length);
      return rows;
    }catch(e){console.warn(key,e.name)}
  }
  throw Error('Unavailable '+key);
}
async function rdw(id,key,fields,where,group){
  for(let offset=0;;offset+=40000){
    const url='https://opendata.rdw.nl/resource/'+id+'.json?'+new URLSearchParams({
      $select:fields,$where:where,...(group?{$group:group}:{}),$order:group||fields,$limit:40000,$offset:offset});
    if((await get(key+offset,url)).length<40000)return;
  }
}
async function run(){
  const group='merk,handelsbenaming,type,variant,uitvoering,typegoedkeuringsnummer';
  const cert="(typegoedkeuringsnummer like '%*168/2013*%' OR typegoedkeuringsnummer like '%*2002/24*%')";
  const tasks=[
    ()=>rdw('byxc-wwua','category','typegoedkeuringsnummer,codevarianttgk,codeuitvoeringtgk,voertuigcategorie',"voertuigcategorie like 'L%' AND "+cert),
    ()=>rdw('7rjk-eycs','gear','typegoedkeuringsnummer,codevarianttgk,codeuitvoeringtgk,codetypeversnellingsbak,aantalversnellingenondergrens,aantalversnellingenbovengrens',cert),
    ()=>rdw('4by9-ammk','motor','typegoedkeuringsnummer,codevarianttgk,codeuitvoeringtgk,motorcode,cilinderinhoud,aantalcilinders',cert),
    ()=>rdw('m9d7-ebf2','history','merk,handelsbenaming,count(*) as n',
      "voertuigsoort='Motorfiets' AND datum_eerste_toelating=datum_eerste_tenaamstelling_in_nederland AND datum_eerste_toelating>='19900101' AND datum_eerste_toelating<'20170101'","merk,handelsbenaming"),
    ()=>rdw('x5v3-sewk','factory','typegoedkeuringsnummer,codevariantgk,codeuitvoeringtgk,typeaanduidingfabrikant,handelsbenamingfabrikant',cert),
    ()=>rdw('m9d7-ebf2','l1',group+',min(datum_eerste_toelating) as lo,max(datum_eerste_toelating) as hi,count(*) as n',
      "voertuigsoort='Bromfiets' AND europese_voertuigcategorie='L1' AND datum_eerste_toelating=datum_eerste_tenaamstelling_in_nederland AND "+cert,group),
    ()=>rdw('m9d7-ebf2','nl',group+',min(datum_eerste_toelating) as lo,max(datum_eerste_toelating) as hi,count(*) as n',
      "voertuigsoort='Motorfiets' AND datum_eerste_toelating=datum_eerste_tenaamstelling_in_nederland AND "+cert,group),
    ()=>rdw('gr7t-qfnb','fuel','typegoedkeuringsnummer,codevarianttgk,codeuitvoeringtgk,codeenergiebron',cert),
    ()=>get('us','https://vpic.nhtsa.dot.gov/api/vehicles/getmodelsformakeyear/make/Kawasaki/modelyear/2024/vehicletype/motorcycle?format=json')
  ];
  for(const task of tasks)await task().catch(e=>{console.warn(e.message);process.exitCode=1});
}
run();
