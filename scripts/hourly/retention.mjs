import fs from 'node:fs';
import path from 'node:path';
import { loadBackupKey } from '../backup-crypto.mjs';
import { base, here, runDir, batchRe, manifestName, read, write, scope, validate, digest,
  match, check, py, retry, iso, log, localTime } from './core.mjs';
import { r2Remove } from './r2.mjs';
import { driveRemove } from './drive.mjs';

export function keepPolicy(rows, limit=72) {
  // Keep the latest successful snapshot for each Beijing date indefinitely.
  const completed=rows.filter(x=>x.verified).sort((a,b)=>b.id.localeCompare(a.id));
  const keep=new Set(completed.slice(0,limit).map(x=>x.id));
  const days=new Set();
  for(const r of completed) {
    if(!days.has(r.day)) keep.add(r.id);
    days.add(r.day);
  }
  // Failed or still in-flight copies may refer to the same deduplicated volume.
  for(const r of rows) if(!r.verified) keep.add(r.id);
  const held=new Set(rows.filter(x=>keep.has(x.id)).flatMap(e=>e.parts.map(x=>x.name)));
  const expired=rows.filter(x=>!keep.has(x.id));
  const objects=new Map();
  for(const r of expired) for(const p of r.parts) if(!held.has(p.name)) objects.set(p.name,p);
  return {keep,expired,objects:[...objects.values()],days:days.size,hourlies:Math.min(limit,completed.length)};
}

function localDay(id) {
  const stamp=id.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/,'$1-$2-$3T$4:$5:$6.$7Z');
  return localTime(Date.parse(stamp)).slice(0,10);
}

export async function catalog() {
  const key=await loadBackupKey();
  const series=scope();
  const items=[];
  const folders=fs.readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory() && batchRe.test(e.name));
  for(const {name:id} of folders) {
    const dir=runDir(id), file=path.join(dir,manifestName(id));
    if(!fs.existsSync(file) || fs.existsSync(path.join(dir,'expired.json'))) continue;
    const m=validate(read(file),key,id);
    if(m.series!==series) continue;
    const delivered=read(path.join(dir,'delivered.json'));
    const receipt=read(path.join(dir,'receipt.json'));
    const index={id,name:manifestName(id),...await digest(file)};
    const verified=Boolean(delivered?.verified);
    if(verified) {
      check(delivered.id===id && delivered.manifestSha256===index.sha256 && delivered.parts===m.parts.length,'Retention catalog mismatch');
      match(m,delivered);
      check(delivered.files?.length===m.parts.length+1,'Missing cloud file inventory');
    }
    const ids=new Map((delivered?.files||[]).map(f=>[f.name,f.cloudId]));
    items.push({id,day:localDay(id),verified,series,receipt,delivered,manifest:m,
      index:{...index,cloudId:ids.get(index.name)},parts:m.parts.map(p=>({...p,cloudId:ids.get(p.name)}))});
  }
  return items.sort((a,b)=>a.id.localeCompare(b.id));
}

export async function prune(id) {
  const all=await catalog();
  const plan=keepPolicy(all);
  const report={hourly:plan.hourlies,dailyDates:plan.days,retained:plan.keep.size,
    deleted:plan.expired.length,deletedObjects:plan.objects.length};
  if(!plan.expired.length) return report;
  check(plan.hourlies===72 && plan.expired.every(e=>e.verified && !plan.keep.has(e.id)), 'Unsafe retention selection');
  // Freeze the verified, owned entries before removing anything. Never list or
  // delete other archives, the old backups/ prefix, or files by age alone.
  const manifests=plan.expired.map(e=>e.index);
  const series=scope();
  const journal=path.join(runDir(id),'retention-plan.json');
  write(journal,{series,manifests,objects:plan.objects,createdAt:iso()});
  for (const entries of [manifests,plan.objects]) {
    if(!entries.length) continue;
    for(const entry of entries) {
      await r2Remove(id,series,entry);
      await retry(id,'Drive retention',()=>driveRemove(id,series,entry));
    }
    write(path.join(runDir(id),'vps-prune.json'),entries);
    await retry(id,'Hostodo retention',()=>py([path.join(here,'vps.py'),'prune',id],{label:'Hostodo retention'}));
  }
  for(const r of plan.expired) write(path.join(runDir(r.id),'expired.json'),{at:iso(),by:id});
  log(id,'Kept '+plan.keep.size+' unique snapshots; expired '+report.deleted+' snapshots and '+report.deletedObjects+' unreferenced volumes');
  return report;
}

// Local ciphertext is a cache. Keep the latest two successful snapshots plus
// all pending snapshots. Retain all receipts and the authenticated inventories.
export async function trimLocal(id) {
  const entries=await catalog();
  const left=new Set(entries.filter(e=>e.verified).slice(-2).map(e=>e.id));
  for(const row of entries) if(!row.verified) left.add(row.id);
  const preserve=new Set(entries.filter(e=>left.has(e.id)).flatMap(e=>e.parts.map(o=>o.name)));
  const touched=new Map(entries.filter(e=>e.verified).flatMap(e=>e.parts.map(p=>[p.name,p])));
  let count=0;
  for(const entry of touched.values()) {
    if(preserve.has(entry.name)) continue;
    const file=path.join(base,'objects',entry.name);
    if(!fs.existsSync(file)) continue;
    match(entry,await digest(file));
    fs.unlinkSync(file);
    ++count;
  }
  if(count) log(id,'Retired '+count+' previously verified local ciphertext cache files');
  return count;
}
