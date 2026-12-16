/** Reconcile a delayed Drive API result without rewriting historical receipts. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { base, runDir, batchRe, read, write, log, check, match, digest, iso, clean, dbs } from './core.mjs';
import { filesFor } from './r2.mjs';
import { attestDrive } from './drive.mjs';

export async function reconcile(id) {
  const dir=runDir(id);
  const r=read(path.join(dir,'receipt.json'));
  check(r?.id===id && r.finishedAt && !r.complete && r.driveMounted && r.errors?.length>0
    && r.errors.every(e=>e.where==='Drive' && e.detail==='Drive desktop synchronized, cloud API SHA-256 attestation pending'),
    'Only a completed round with pending cloud metadata may be reconciled');
  const {m,index,objects}=await filesFor(r.archiveId);
  const q=read(path.join(dir,'drive-check.json'));
  check(q?.id===id && q.archiveId===m.id && q.manifestSha256===index.sha256 && q.files.length===m.parts.length+1,
    'Mismatched desktop readback receipt');
  check(r.targets.GitHub?.status==='verified' && r.targets.GitHub.remoteVerified && r.targets.GitHub.remoteManifestVerified
    && r.targets.GitHub.scanFindings===0,'Missing original public source verification');
  const original=read(path.join(runDir(m.id),'receipt.json'));
  check(dbs.every(db=>{
    const d=r.databases?.find(x=>x.database===db);
    const archived=original.databases?.find(x=>x.database===db);
    return d?.quickCheck==='ok' && d.tableCount>0 && d.sqlSha256===archived?.sqlSha256 && d.sqlBytes===archived?.sqlBytes;
  }),'Original SQL receipt differs from the round');
  check(original.restored?.documents===original.documents?.files && original.restored?.files>0,
    'Missing authenticated original recovery test');
  for(const name of ['R2','VPS']) {
    const t=r.targets[name];
    check(t?.status==='verified' && t.parts===m.parts.length && t.manifestSha256===index.sha256,'Unverified prior transfer');
    match(m,t);
  }
  match(m,r.archive);
  match(m,q);
  const provider=attestDrive(id,{...q,status:'mounted',parts:m.parts.length,verifiedAt:q.requestedAt});
  check(provider?.status==='verified','Still awaiting Drive API verification');
  const files=[...objects,index];
  for(const [i,part] of provider.files.entries()) {
    const expected=files[i];
    check(part.name===expected.name && part.cloudId && part.group===(i<objects.length?'objects':'snapshots'),
      'Google Drive file sequence differs from the signed manifest');
    match(expected,part);
  }
  const dest=path.join(runDir(m.id),'delivered.json');
  const prior=read(dest);
  if(prior) {
    check(prior.verified && prior.manifestSha256===index.sha256 && prior.id===m.id,'Unexpected archive receipt');
    match(m,prior);
  } else {
    const whole=createHash('sha256');
    let total=0;
    for(const file of objects) {
      const got=await digest(file.path,whole);
      match(file,got);
      total+=got.bytes;
    }
    match(m,{bytes:total,sha256:whole.digest('hex')});
    write(dest,{id:m.id,verified:true,verifiedAt:iso(),receipt:id,manifestSha256:index.sha256,bytes:m.bytes,
      sha256:m.sha256,parts:m.parts.length,files:provider.files,reconciled:true});
  }
  const supplement=path.join(dir,'reconciled.json');
  const receipt={id,archiveId:m.id,verified:true,originalFinishedAt:r.finishedAt,verifiedAt:iso(),
    originalReceiptSha256:(await digest(path.join(dir,'receipt.json'))).sha256,
    cloudVerifiedAt:provider.cloudVerifiedAt,files:provider.files.length,bytes:m.bytes,sha256:m.sha256,
    manifestSha256:index.sha256,method:'Original Git, D1, R2 and VPS records, signed archive and subsequent Google files.get checks'};
  if(!fs.existsSync(supplement)){
    write(supplement,receipt);
    log(id,'Delayed Google Drive metadata reconciled. Original receipt retained. Archive '+m.id+' SHA256='+m.sha256);
  }
  return receipt;
}

async function main(ids) {
  const ok=[],failed=[];
  for(const id of ids) {
    check(batchRe.test(id),'Invalid round identifier');
    try { ok.push(await reconcile(id)); }
    catch(err) {failed.push({id,error:clean(err)});}
  }
  console.log(JSON.stringify({rounds:ok.length,archives:new Set(ok.map(r=>r.archiveId)).size,failed}));
  if(failed.length)process.exitCode=1;
}

if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)
  main(process.argv.slice(2)).catch(err=>{console.error(clean(err));process.exitCode=1;});
