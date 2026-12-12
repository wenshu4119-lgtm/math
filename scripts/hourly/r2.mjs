import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ensureR2Bucket, wranglerTransport } from '../backup-r2.mjs';
import { loadBackupKey } from '../backup-crypto.mjs';
import { base, runDir, make, clearStage, digest, log, check, match, manifestName, scope,
  read, write, validate, wrangler, retry, iso, objectRe, batchRe } from './core.mjs';

const bucket='mrxu-backups';
export const prefix = series => {
  check(/^[a-f0-9]{24}$/.test(series) && series===scope(),'Unexpected backup series');
  return 'hourly-v1/'+series+'/';
};
export async function filesFor(id) {
  const directory=runDir(id);
  const name=manifestName(id);
  const file=path.join(directory,name);
  const m=validate(read(file),await loadBackupKey(),id);
  const objects=m.parts.map(p=>({...p,path:path.join(base,'objects',p.name), key:'objects/'+p.name}));
  const index={...await digest(file),name,path:file,key:'snapshots/'+name};
  const root=prefix(m.series);
  return {m,objects,index,root,directory};
}

export async function r2Sync(id, input, service) {
  const {m,objects,index,root,directory}=input;
  const stage=make(path.join(directory,'r2-readback'));
  const transfer=service||wranglerTransport(wrangler,bucket);
  const journalFile=path.join(base,'r2-journal.json');
  const known=read(journalFile,{});
  let sent=0;
  const whole=createHash('sha256');
  let total=0, done=0;
  try {
    if (!service) await retry(id,'R2 privacy',()=>ensureR2Bucket(wrangler,bucket,{readOnly:true,prefix:root}));
    async function one(f,slot) {
      const key=root+f.key, cache=path.join(stage,'get-'+slot);
      let mustPut=known[key]!==f.sha256;
      await retry(id,'R2 '+f.name.slice(0,16),async()=>{
        if(fs.existsSync(cache)) fs.unlinkSync(cache);
        if(mustPut) {
          match(f,await digest(f.path));
          await transfer.put(key,f.path);
          sent++;
          mustPut=false;
        }
        try {
          await transfer.get(key,cache);
          match(f,await digest(cache));
        } catch(err) { mustPut=true; throw err; }
      });
      known[key]=f.sha256;
      write(journalFile,known);
      return cache;
    }
    for(let start=0;start<objects.length;start+=3) {
      const chunk=objects.slice(start,start+3);
      const results=await Promise.allSettled(chunk.map(one));
      for(const [k,r] of results.entries()) {
        if(r.status!=='fulfilled') throw r.reason;
        const got=await digest(r.value,whole);
        match(chunk[k],got);
        total+=got.bytes;
        ++done;
        fs.unlinkSync(r.value);
      }
      log(id,'R2 readback '+done+'/'+objects.length+' parts; '+total+' bytes verified');
    }
    const found={bytes:total,sha256:whole.digest('hex')};
    match(m,found);
    const remoteIndex=await one(index,'index');
    validate(read(remoteIndex),await loadBackupKey(),m.id);
    return {...found,status:'verified',verifiedAt:iso(),bucket,prefix:root,privateBucket:true,
      parts:objects.length,uploaded:sent,manifestSha256:index.sha256,method:'R2 GET, ordered SHA-256 and HMAC'};
  } finally { clearStage(stage,directory,/^r2-readback$/); }
}

export async function r2Remove(id,series,entry) {
  const root=prefix(series);
  const object=objectRe.test(entry.name);
  check((object && entry.name===entry.sha256+'.tar.gz.enc') ||
    (batchRe.test(entry.id) && entry.name===manifestName(entry.id)), 'Invalid R2 retention name');
  const key=root+(object?'objects/':'snapshots/')+entry.name;
  const journalFile=path.join(base,'r2-journal.json');
  const known=read(journalFile,{});
  if(!Object.hasOwn(known,key)) return;
  check(known[key]===entry.sha256, 'R2 deletion outside verified inventory');
  await retry(id,'R2 retention',()=>wrangler(['r2','object','delete',bucket+'/'+key,'--remote'],{label:'Remove expired R2 object'}));
  delete known[key]; write(journalFile,known);
}
