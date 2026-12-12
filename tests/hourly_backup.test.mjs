import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { archiveReason, interval, summary } from '../scripts/hourly/round.mjs';
import { keepPolicy } from '../scripts/hourly/retention.mjs';
import { canPublish } from '../scripts/lib/backup-public-policy.mjs';
import { localTime, dbs, sign, validate, retry, match, clean } from '../scripts/hourly/core.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const id='20261212T084828421Z';
const stamp=Date.parse('2026-12-12T08:48:28.421Z');
const db=dbs.map((database,i)=>({database,sqlSha256:hash(database),sqlBytes:i+2}));
const previous={sealedAt:new Date(stamp).toISOString(),databases:db};

test('no empty D1 snapshots; changes to either database or six full hours force one',()=>{
  assert.equal(interval,3600*1000);
  assert.equal(archiveReason(null,db,stamp),'initial');
  assert.equal(archiveReason(previous,db,stamp+6*interval-1),'unchanged');
  assert.equal(archiveReason(previous,db,stamp+6*interval),'six-hours');
  assert.equal(archiveReason(previous,[...db].reverse(),stamp+1),'unchanged');
  for(let i=0;i<2;i++){
    const changed=structuredClone(db);
    changed[i].sqlSha256=hash('different');
    assert.equal(archiveReason(previous,changed,stamp+1),'database-changed');
  }
  assert.notEqual(archiveReason(previous,db.slice(0,1),stamp+1),'unchanged');
  assert.equal(localTime(stamp),'2026-12-12 16:48:28');
});

test('one initial attempt and at most three ten-second retries, without real waiting',async()=>{
  const waits=[],errors=[],options={sleep:async ms=>waits.push(ms),report:(id,m)=>errors.push(m)};
  let n=0;
  await assert.rejects(()=>retry(id,'offline',async()=>{n++;throw new Error('service timeout');},options),/timeout/);
  assert.equal(n,4);assert.equal(errors.length,4);
  assert.deepEqual(waits,[10_000,10_000,10_000]);
  assert.equal(await retry(id,'new-round',async n=>{if(!n)throw new Error('temporary');return true;},options),true);
  assert.equal(waits.length,4);
});

test('secrets, Office locks, ignored temp files and private data never qualify as public code',()=>{
  const prev=new Set();
  for(const name of ['.env','scripts/demo/.env','src/~$open.js','~$demo.mjs','frontend/temp.tmp.js~',
    'src/.~lock.teacher.js','data/senior-math-jingjiang/同步/a.docx','public/secret.js',
    'public/x.log','src/sample.sql','scripts/ssh.key','.backup/hourly/objects/a.tar.gz.enc',
    'scripts/../bad.mjs','src/credentials.mjs','logs/hourly_backup.log']){
    assert.equal(canPublish(name,prev),false,name);
  }
  assert.equal(canPublish('frontend/main.js',prev),true);
  assert.equal(canPublish('scripts/hourly/run.mjs',prev),true);
  assert(!clean(new Error('https://example.invalid/?s=demo-private-value')).includes('demo-private-value'));
});

test('HMAC protects manifest content, order, size and series; no path traversal',()=>{
  const parts=Array.from({length:5},(_,i)=>({sha256:hash('x'+i),name:hash('x'+i)+'.tar.gz.enc',bytes:1024}));
  const data={id,series:'a'.repeat(24),format:'math-hourly-v1',bytes:5120,sha256:hash('x'),parts};
  const signed=sign(data,'test-material');
  assert.deepEqual(validate(signed,'test-material',id),signed);
  assert.throws(()=>validate(signed,'other',id),/authentication/);
  assert.throws(()=>validate({...signed,bytes:2},'test-material',id),/authentication/);
  const swapped=structuredClone(signed);
  swapped.parts.reverse();
  assert.throws(()=>validate(swapped,'test-material',id),/authentication/);
  const unsafe=structuredClone(data);unsafe.parts[0].name='../file';
  assert.throws(()=>validate(sign(unsafe,'test-material'),'test-material',id),/volume/);
  assert.throws(()=>match(data,{...data,bytes:5121}),/mismatch/);
  assert.throws(()=>match(data,{...data,sha256:hash('y')}),/mismatch/);
});

test('retention keeps latest 72 verified snapshots plus last of each local day, pending data and live volume references',()=>{
  const rows=Array.from({length:144},(_,i)=>({id:String(i).padStart(4,'0'),verified:true,
    day:String(Math.floor(i/24)),parts:[{name:'shared'},{name:'obj'+i}]}));
  rows.push({id:'0999',verified:false,day:'99',parts:[{name:'obj5'}]});
  const result=keepPolicy(rows);
  assert.equal(result.hourlies,72);assert.equal(result.days,6);
  assert.equal(result.keep.size,76);
  assert(result.keep.has('0999'));
  for(const i of [23,47,71,72,143])assert(result.keep.has(String(i).padStart(4,'0')));
  assert.equal(result.expired.length,69);
  assert.equal(result.objects.length,68);
  assert(!result.objects.some(x=>['shared','obj5','obj23','obj72'].includes(x.name)));
  assert.equal(keepPolicy(rows.slice(0,72)).expired.length,0);
});

test('heartbeat summary distinguishes unchanged and partial failures',()=>{
  const r={finishedAt:new Date(stamp).toISOString(),cloudVerified:true,reason:'unchanged',
    targets:{GitHub:{status:'verified',pushed:false}}};
  assert.equal(summary(r),'[2026-12-12 16:48] Git: 无变更 | D1: 无变更 | R2/GDrive/VPS: 校验通过');
  r.reason='initial';r.targets.GitHub.pushed=true;
  assert.match(summary(r),/Git: 已推送 \| D1: 已归档/);
  r.cloudVerified=false;r.targets.Drive={status:'failed'};
  assert.match(summary(r),/GDrive 失败/);
  assert.doesNotMatch(summary(r),/校验通过/);
});
