import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { base, check, batchRe, read, write, log, logFile, clean, localTime, iso, make, newId } from './core.mjs';
import { runRound, interval, latestPath, receiptPath, statusPath, status } from './round.mjs';

const ownerFile=path.join(base,'owner.json');
const stopFile=path.join(base,'stop.json');
const args=process.argv.slice(2);
const uuid=randomUUID();
let stopping=false;
function live(pid) {
  if(!Number.isSafeInteger(pid) || pid<1) return false;
  try { process.kill(pid,0); return true; } catch(e) { return e.code!=='ESRCH'; }
}
function acquire() {
  for(let i=0;i<2;i++) {
    try {
      fs.writeFileSync(ownerFile,JSON.stringify({pid:process.pid,uuid,since:iso()}),{mode:0o600,flag:'wx'});
      return;
    } catch(e) {
      if(e.code!=='EEXIST') throw e;
      const owner=read(ownerFile);
      check(owner && !live(owner.pid),'The hourly backup loop already has a live owner');
      fs.renameSync(ownerFile,path.join(base,'owner-ended-'+newId()+'.json'));
    }
  }
  throw new Error('Cannot acquire hourly backup loop ownership');
}
function askedToStop() {
  return stopping || read(stopFile)?.uuid===uuid;
}
async function sleepUntil(time) {
  while(!askedToStop() && Date.now()<time) await wait(Math.max(1,Math.min(5000,time-Date.now())));
}

async function main() {
  make(base);
  if(args[0]==='--status') {
    const owner=read(ownerFile);
    const state=read(statusPath);
    console.log(JSON.stringify({running:live(owner?.pid),state,last:read(latestPath)?.summary}));
    return;
  }
  if(args[0]==='--stop') {
    const owner=read(ownerFile);
    if(!live(owner?.pid)) { console.log('No hourly loop is running.'); return; }
    write(stopFile,{uuid:owner.uuid,at:iso()});
    console.log('Stop requested. A running backup will finish before shutdown.');
    return;
  }
  check(['--once','--loop'].includes(args[0]) && (args.length===1 ||
    (args.length===3 && args[1]==='--adopt' && batchRe.test(args[2])) ||
    (args.length===2 && args[1]==='--continue')), 'Use --loop, --once, --status or --stop');
  acquire();
  process.on('SIGINT',()=>{stopping=true;});
  process.on('SIGTERM',()=>{stopping=true;});
  try {
    let adopt=args[1]==='--adopt'?args[2]:null;
    if(adopt && !read(receiptPath(adopt))?.targets?.R2) {
      const original=read(path.join(base,'initial-transfer.json'));
      check(original && original.id===adopt,'Missing initial transfer handoff');
      status(adopt,'R2',{archiveId:adopt});
      while(!askedToStop() && !read(receiptPath(adopt))?.targets?.R2 && live(original.pid)) await wait(3000);
    }
    if(args[1]==='--continue') {
      const previous=read(latestPath);
      if(previous?.nextAt && Date.parse(previous.nextAt)>Date.now()) {
        status(previous.id,'waiting',{nextAt:previous.nextAt,summary:previous.summary});
        await sleepUntil(Date.parse(previous.nextAt));
      }
    }
    while(!askedToStop()) {
      let report;
      try { report=await runRound(adopt); }
      catch(err) {
        const id=adopt||newId();
        const finishedAt=iso();
        report={id,complete:false,finishedAt,nextAt:new Date(Date.parse(finishedAt)+interval).toISOString(),
          summary:'['+localTime().slice(0,16)+'] Git: 未确认 | D1: 未确认 | R2/GDrive/VPS: 本轮异常',
          errors:[{where:'loop',detail:clean(err)}]};
        console.log(report.summary);
        try { log(id,'Loop caught '+clean(err)); log(id,report.summary); write(latestPath,report); }
        catch { console.error('Local backup log unavailable'); }
      }
      adopt=null;
      if(args[0]==='--once') { process.exitCode=report.complete?0:1; return; }
      if(askedToStop()) break;
      try { status(report.id,'waiting',{summary:report.summary,nextAt:report.nextAt}); }
      catch { console.error('Unable to update heartbeat'); }
      await sleepUntil(Date.parse(report.nextAt));
    }
  } finally {
    if(read(ownerFile)?.uuid===uuid) {
      try { status(read(latestPath)?.id||'none','stopped'); }
      finally { fs.unlinkSync(ownerFile); }
    }
  }
}

main().catch(error=>{ console.error(clean(error)); process.exitCode=1; });
