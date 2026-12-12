import path from 'node:path';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { copyBackupFile, defaultDriveRoot, findDriveDatabase, syncedDescendants } from '../backup-drive.mjs';
import { base, log, read, write, digest, match, check, iso, make, plain, retry, scope, runDir,
  manifestName, objectRe, batchRe, clean } from './core.mjs';

const mount=process.env.BACKUP_DRIVE_MOUNT||defaultDriveRoot;
const folders=(series,group)=>['hourly-v1',series,group];
function directory(series,group) {
  check(series===scope() && ['objects','snapshots'].includes(group),'Invalid Drive directory');
  let dir=plain(mount);
  for(const name of folders(series,group)) dir=make(path.join(dir,name));
  return dir;
}
async function waitForCloud(drive,series,group,items,id) {
  const deadline=Date.now()+1_200_000;
  let diagnostic='waiting for cloud IDs and sizes';
  do {
    try {
      const result=syncedDescendants(drive,folders(series,group),items);
      if(result) return result;
    } catch(error) { diagnostic=clean(error); }
    await delay(5000);
  } while(Date.now()<deadline);
  throw new Error('Google Drive sync timeout '+id+' '+diagnostic);
}

export async function driveSync(id,{m,objects,index}) {
  const drive=await findDriveDatabase(plain(mount));
  const all=[];
  const hash=createHash('sha256');
  let bytes=0, sent=0;
  for(const [group,files] of [['objects',objects],['snapshots',[index]]]) {
    const dest=directory(m.series,group);
    const mounted=[];
    for(const f of files) {
      const exists=fs.existsSync(path.join(dest,f.name));
      const entry=await copyBackupFile(f,dest);
      if(!exists) sent++;
      mounted.push(entry);
    }
    log(id,'Drive '+group+' mounted and checked '+mounted.length+' files; awaiting cloud IDs');
    const cloud=await waitForCloud(drive,m.series,group,mounted,id);
    for(const f of cloud) {
      const got=await digest(path.join(dest,f.name),group==='objects'?hash:null);
      match(f,got);
      if(group==='objects') bytes+=got.bytes;
      all.push({...f,group});
    }
  }
  const found={bytes,sha256:hash.digest('hex')};
  match(m,found);
  const request={id,archiveId:m.id,requestedAt:iso(),manifestSha256:index.sha256,...found,files:all};
  write(path.join(runDir(id),'drive-check.json'),request);
  log(id,'Drive desktop cloud IDs + mounted readback valid. Ready for Google files.get SHA-256 for '+all.length+' files');
  return {...found,status:'mounted',verifiedAt:iso(),parts:m.parts.length,uploaded:sent,
    manifestSha256:index.sha256,files:all,method:'Drive desktop confirmed cloud IDs and lengths, SHA-256 from ordered mounted readback'};
}
export function attestDrive(id,mounted) {
  const req=read(path.join(runDir(id),'drive-check.json'));
  const receipt=read(path.join(runDir(id),'drive-verified.json'));
  if(!receipt || !req || receipt.requestedAt!==req.requestedAt) return null;
  check(receipt.id===id && receipt.archiveId===req.archiveId && receipt.verified===true &&
    receipt.manifestSha256===req.manifestSha256 && receipt.checks?.length===mounted.files.length,
    'Invalid Google Drive API confirmation');
  for(const [i,item] of mounted.files.entries()) {
    const found=receipt.checks[i];
    check(item.cloudId===found.cloudId && item.name===found.name && found.shared===false,'Unexpected Google Drive cloud item');
    match(item,found);
  }
  return {...mounted,status:'verified',cloudVerifiedAt:receipt.verifiedAt,method:'Google Drive files.get SHA-256 and lengths for every volume and manifest, ordered mounted readback'};
}
export async function awaitAttestation(id,mounted,maxMs=240000) {
  const end=Date.now()+maxMs;
  do {
    const confirmed=attestDrive(id,mounted);
    if(confirmed) return confirmed;
    if(Date.now()>=end) break;
    await delay(2000);
  } while(true);
  throw new Error('Drive desktop synchronized, cloud API SHA-256 attestation pending');
}

export async function driveRemove(id,series,entry) {
  const isObject=objectRe.test(entry.name);
  check((isObject && entry.name===entry.sha256+'.tar.gz.enc') ||
    (batchRe.test(entry.id) && entry.name===manifestName(entry.id)), 'Invalid Drive retention name');
  const group=isObject?'objects':'snapshots';
  const file=path.join(directory(series,group),entry.name);
  if(!fs.existsSync(file)) return;
  const drive=await findDriveDatabase(mount);
  const remote=syncedDescendants(drive,folders(series,group),[entry]);
  check(remote?.length===1 && remote[0].cloudId===entry.cloudId && /^[\w-]{12,}$/.test(entry.cloudId), 'Drive entry not in owned inventory');
  match(entry,await digest(file));
  fs.unlinkSync(file);
  check(!fs.existsSync(file),'Drive retention failed');
  log(id,'Expired Drive archive component moved to Trash '+entry.name.slice(0,16));
}
