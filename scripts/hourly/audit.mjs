/** Read-only audit of the signed inventories and provider receipts. No keys or cloud IDs on stdout. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { base,batchRe,runDir,read,check,match,digest,dbs,localTime,clean } from './core.mjs';
import { filesFor } from './r2.mjs';
import { attestDrive } from './drive.mjs';

export async function auditRound(id) {
  const dir=runDir(id);
  const file=path.join(dir,'receipt.json');
  const r=read(file);
  if(!r || !r.finishedAt) return null;
  const supplement=read(path.join(dir,'reconciled.json'));
  const summary={
    id,archiveId:r.archiveId,day:r.day,reason:r.reason,startedAt:r.startedAt,finishedAt:r.finishedAt,
    started:localTime(Date.parse(r.startedAt)),finished:localTime(Date.parse(r.finishedAt)),
    nextAt:r.nextAt,nextLocal:r.nextAt?localTime(Date.parse(r.nextAt)):null,summary:r.summary,
    git:r.targets?.GitHub?.commit,pushed:r.targets?.GitHub?.pushed,scan:r.targets?.GitHub?.paths,
    docs:r.documents,source:r.sourceCount,db:r.databases?.map(d=>({name:d.database,bytes:d.sqlBytes,sha:d.sqlSha256,tables:d.tableCount})),
    parts:r.archive?.parts,reused:r.archive?.reused,bytes:r.archive?.bytes,sha256:r.archive?.sha256,retention:r.retention,
    errors:(r.errors||[]).map(e=>e.where),initiallyComplete:r.complete,verified:false
  };
  if(!r.complete && !supplement?.verified)return summary;
  check(r.id===id && Date.parse(r.nextAt)-Date.parse(r.finishedAt)===3600000,'Invalid timer '+id);
  const {m,index}=await filesFor(r.archiveId);
  const git=r.targets.GitHub;
  check(git.branch==='public-backup' && git.remoteVerified && git.remoteManifestVerified &&
    git.scanFindings===0 && git.status==='verified' && /^[a-f0-9]{40}$/.test(git.commit),'Missing verified source receipt '+id);
  const src=read(path.join(runDir(m.id),'receipt.json'));
  const ack=read(path.join(runDir(m.id),'delivered.json'));
  check(ack?.verified && ack.manifestSha256===index.sha256 && ack.id===m.id && ack.parts===m.parts.length,'Missing delivery record '+id);
  match(m,ack);match(m,r.archive);
  check(dbs.every(db=>{
    const d=r.databases.find(t=>t.database===db);
    const expected=src.restored?.sql?.[db];
    return d?.quickCheck==='ok' && d.tableCount>0 && d.sqlBytes>0 &&
      d.sqlBytes===expected?.[0] && d.sqlSha256===expected?.[1];
  }),'Restored SQL does not match both database exports '+id);
  check(src.restored?.documents===src.documents?.files && src.documents.files>0 &&
    src.restored?.documentSha256===src.documents.sha256,'Incomplete handout coverage '+id);
  const q=read(path.join(dir,'drive-check.json'));
  check(q?.id===id && q.archiveId===m.id && q.files?.length===m.parts.length+1 && q.manifestSha256===index.sha256,'Invalid Drive receipt '+id);
  const drive=attestDrive(id,{...q,parts:m.parts.length});
  check(drive?.status==='verified','No independent Drive receipt '+id);
  const expected=[...m.parts,index];
  expected.forEach((f,i)=>{
    check(f.name===drive.files[i]?.name && f.name===ack.files[i]?.name,'File sequence mismatch '+id);
    match(f,drive.files[i]);match(f,ack.files[i]);
  });
  for(const item of [r.targets.R2,drive,r.targets.VPS]) {
    check(item.status==='verified' && item.parts===m.parts.length && item.manifestSha256===index.sha256,
      'Provider receipt mismatch '+id);
    match(m,item);
  }
  if(supplement){
    check(!r.complete && r.driveMounted && supplement.originalReceiptSha256===(await digest(file)).sha256 &&
      supplement.id===id && supplement.archiveId===m.id && supplement.manifestSha256===index.sha256 &&
      supplement.cloudVerifiedAt===drive.cloudVerifiedAt,'Invalid delayed verification '+id);
    match(m,supplement);
    summary.reconciledAt=localTime(Date.parse(supplement.verifiedAt));
  }
  summary.files=drive.files.length;
  summary.driveChecked=localTime(Date.parse(drive.cloudVerifiedAt));
  summary.verified=true;
  summary.archiveDocs=src.restored.documents;
  summary.vpsNew=r.targets.VPS.newBytes;
  summary.vpsFree=r.targets.VPS.freeBefore;
  if(summary.vpsNew===0 && m.id===id) {
    const aux=read(path.join(dir,'overnight-vps-verified.json'));
    if(aux?.manifestSha256===index.sha256 && aux.parts===m.parts.length && aux.newBytes>0 && aux.newBytes<=m.bytes+index.bytes){
      match(m,aux);summary.associatedVpsBytes=aux.newBytes;
    }
  }
  return summary;
}

async function main() {
  const ids=process.argv.slice(2);
  const all=ids.length?ids:fs.readdirSync(base).filter(id=>batchRe.test(id)).sort();
  const receipts=[];
  for(const id of all){
    const report=await auditRound(id);
    if(report)receipts.push(report);
  }
  const state=read(path.join(base,'state.json')),owner=read(path.join(base,'owner.json'));
  let live=false;
  try {if(owner?.pid) {process.kill(owner.pid,0);live=true;}} catch {}
  const disk=fs.statfsSync(base);
  console.log(JSON.stringify({live,state,freeMB:Math.round(disk.bavail*disk.bsize/1e6),
    rounds:receipts.length,verified:receipts.filter(r=>r.verified).length,
    archives:new Set(receipts.filter(r=>r.verified).map(r=>r.archiveId)).size,
    recovered:receipts.filter(r=>r.reconciledAt).length,receipts}));
}
if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)
  main().catch(e=>{console.error(clean(e));process.exitCode=1});
