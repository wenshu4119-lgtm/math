/** Run an already gated batch through the authenticated project CLI identity.
 * No provider responses or URLs with credentials are printed on failure. */
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolveWranglerBin} from '../lib/wrangler-bin.mjs';
import {root} from './math-check.mjs';
import path from 'node:path';
const fail=(msg)=>{throw new Error(msg)};
function cli(args) {
  let c;
  for(let attempt=0;attempt<3;attempt++){
   c=spawnSync(process.execPath,[resolveWranglerBin(root),...args,'--json'],{cwd:root,encoding:'utf8',timeout:90000,windowsHide:true,env:{...process.env,CI:'true',WRANGLER_SEND_METRICS:'false',NO_COLOR:'1'}});
   if(c.status===0)break;
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,2500*(attempt+1));
  }
  if(c.status!==0)fail('Wrangler identity unavailable');
  try{return JSON.parse(c.stdout)}catch{fail('Wrangler authentication format unsupported')}
}
const names={main:'mingshi-planning-db',handouts:'mingshi-senior-math-handouts-db'};
const tables={main:['question_bank','knowledge_textbook_lesson_guides','art_120d_questions','art_120d_explanations'],handouts:['senior_math_handout_questions']};
const ids={main:'4efffa98-afe9-43bd-b6ba-96613f57a81b',handouts:'fa3b88e4-c18d-4b10-8227-36159fe73345'};
async function main(){
 const probe=process.argv[2]==='--probe';
 const {kind,requests}=probe?{kind:process.argv[3],requests:[]}:JSON.parse(fs.readFileSync(0,'utf8'));
 if(!Object.hasOwn(ids,kind))fail('Unknown database');
 const config=fs.readFileSync(path.join(root,'wrangler.jsonc'),'utf8');
 if(!config.includes(ids[kind])||!config.includes(names[kind]))fail('Database binding drift');
 const who=cli(['whoami']);
 if(!who.loggedIn||who.accounts?.length!==1)fail('Choose project CLI identity');
 const account=who.accounts[0].id;
 const auth=cli(['auth','token']);
 if(!auth.token||!/^[0-9a-f]{32}$/.test(account))fail('Authentication missing');
 const base='https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+ids[kind];
 async function send(body){
  const res=await fetch(base+(body?'/query':''),{method:body?'POST':'GET',redirect:'error',headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(120000)});
  let o;
  try{o=await res.json()}catch{fail('Invalid D1 response HTTP '+res.status)}
  if(!o.success||!res.ok){
    const err=o.errors?.[0];
    const code=String(err?.code||'unknown').replace(/[^0-9]/g,'');
    const reason=String(err?.message||'').match(/too many SQL variables|too many terms|too (?:big|long|large)|unauthorized|not authorized|no such column|no such function|syntax error|datatype mismatch|malformed JSON|unique constraint|check constraint|database is locked|overloaded|invalid query|statement too long|near "[A-Za-z]+"/i)?.[0]||'provider rejected operation';
    fail('D1 '+res.status+' '+code+' '+reason);
  }
  return o.result;
 }
 const meta=await send(null);
 if(meta.name!==names[kind]||meta.uuid!==ids[kind])fail('Incorrect D1 identity');
 if(probe){
   const t=tables[kind][0];
   const r=await send({batch:[{sql:'SELECT count(*) AS n FROM '+t},{sql:'SELECT COUNT(*) AS n FROM sqlite_schema WHERE type=? AND tbl_name=?',params:['trigger',t]}]});
   console.log(JSON.stringify({database:meta.name,rows:r[0].results[0].n,triggers:r[1].results[0].n}));
   return;
 }
 const out=[];
 for(const request of requests){
   if(!Array.isArray(request.batch)||!request.batch.length)fail('Invalid batch');
   for(const {sql,params} of request.batch){
     if(typeof sql!=='string'||/;|--|\/\*|\b(?:DROP|PRAGMA|ATTACH|DETACH|ALTER|DELETE|REPLACE|CREATE|TRIGGER|VACUUM)\b/i.test(sql))fail('Invalid SQL type');
     const wants=[...sql.matchAll(/\b(?:UPDATE|INSERT INTO)\s+([a-z_][a-z_0-9]*)\b/ig)];
     if(wants.length){
       if(!process.argv.includes('--publish')||wants.length!==1||!tables[kind].includes(wants[0][1])||!/^(?:WITH |UPDATE |INSERT INTO )/.test(sql))fail('Outside content scope');
     }else if(!/^SELECT /.test(sql))fail('Expected read-only query');
     if(!Array.isArray(params)||params.length>95||Buffer.byteLength(sql)>96000)fail('Invalid parameters');
   }
   let result;
   for(let i=0;;i++){
     try {result=await send(request);break}
     catch(err){
       if(process.argv.includes('--publish')||i>=4||!/(?:429|7429|overloaded|500|502|503|504|fetch failed|timeout)/i.test(err.message))throw err;
       await new Promise(r=>setTimeout(r,3500*2**i));
     }
   }
   if(!Array.isArray(result)||result.length!==request.batch.length||result.some(r=>r.success===false))fail('Unconfirmed D1 result');
   out.push(result.map(x=>({rows:x.results,changes:x.meta?.changes,read:x.meta?.rows_read,written:x.meta?.rows_written})));
 }
 process.stdout.write(JSON.stringify(out));
}
main().catch(e=>{const msg=/^(Wrangler |Unknown |D1 |Invalid |Expected |Unconfirmed |Database |Choose |Authentication |Incorrect |Outside |fetch failed|The operation )/.test(e.message)?e.message.slice(0,150):'Transport could not confirm operation';console.error(msg);process.exitCode=1});
