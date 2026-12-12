import fs from 'node:fs';
import path from 'node:path';
import { createHmac } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { base, here, code, root, runDir, make, preflight, digest, log, clean, check, match,
  batchRe, dbs, settings, read, write, cmd, py, volume, wrangler, retry, seal, clearStage,
  newId, localTime, iso, manifestName } from './core.mjs';
import { filesFor, r2Sync } from './r2.mjs';
import { driveSync, awaitAttestation } from './drive.mjs';
import { catalog, prune, trimLocal } from './retention.mjs';

export const interval=3600_000;
export const statusPath=path.join(base,'state.json');
export const latestPath=path.join(base,'latest.json');
export function status(id,phase,extra={}) {
  write(statusPath,{id,phase,pid:process.pid,updatedAt:iso(),...extra});
}
export const receiptPath=id=>path.join(runDir(id),'receipt.json');
export function save(report) {
  write(receiptPath(report.id),report);
}

export function archiveReason(previous,db,now=Date.now()) {
  if(!previous) return 'initial';
  const prev=previous.databases;
  if(!Array.isArray(prev) || db.length!==dbs.length || !dbs.every(name=>{
    const curr=db.find(d=>d.database===name);
    const last=prev.find(d=>d.database===name);
    return curr?.sqlSha256 && curr.sqlSha256===last?.sqlSha256 && curr.sqlBytes===last.sqlBytes;
  })) return 'database-changed';
  const then=Date.parse(previous.sealedAt||previous.startedAt);
  if(!Number.isFinite(then) || now-then>=6*interval || now<then) return 'six-hours';
  return 'unchanged';
}

async function syncGit(id) {
  const result=await retry(id,'GitHub',async()=>{
    const message=await cmd(process.execPath,[path.join(code,'backup_git.mjs'),'Hourly',root,path.join(root,'.backup')],
      {label:'GitHub audited push and ref readback',timeout:1_200_000});
    const data=JSON.parse(message);
    check(data.branch==='public-backup' && data.remoteVerified && data.remoteManifestVerified
      && data.scanFindings===0 && data.paths>0 && /^[a-f0-9]{40}$/.test(data.commit), 'GitHub receipt validation failed');
    return data;
  });
  log(id,'GitHub '+(result.pushed?'pushed ':'unchanged ')+result.commit+' audited paths='+result.paths+' findings=0');
  return {...result,status:'verified',verifiedAt:iso()};
}

async function exportDatabases(id,stage) {
  const out=make(path.join(stage,'d1'));
  const data=[];
  const legacy=path.join(root,'.backup','encrypted');
  const waitUntil=Date.now()+240000;
  while(fs.existsSync(path.join(legacy,'run.lock')) && Date.now()<waitUntil) {
    const active=read(path.join(legacy,'latest.json'),{});
    if(active.complete || active.artifacts || active.archiveError) break;
    await delay(5000);
  }
  for(const [i,db] of dbs.entries()) {
    const sql=path.join(out,db+'.sql');
    log(id,'Exporting remote D1 '+db);
    const result=await retry(id,'D1 '+db,async()=>{
      if(fs.existsSync(sql)) fs.unlinkSync(sql);
      await wrangler(['d1','export',db,'--remote','--skip-confirmation','--output',sql],
        {label:'Remote D1 export '+db,timeout:900000});
      const f=await digest(sql);
      check(f.bytes>0, 'Empty D1 export');
      const stats=JSON.parse(await py([path.join(code,'backup-d1.py'),sql,':memory:',i?'handouts':'main'],
        {label:'D1 SQLite recovery '+db}));
      check(stats.tableCount>0 && Object.keys(stats.snapshotRows||{}).length>0,'D1 recovery verification incomplete');
      return {database:db,sqlBytes:f.bytes,sqlSha256:f.sha256,tableCount:stats.tableCount,quickCheck:'ok',verifiedAt:iso()};
    });
    data.push(result);
    log(id,'D1 '+db+' verified tables='+result.tableCount+' bytes='+result.sqlBytes+' SHA256='+result.sqlSha256);
  }
  return data;
}

async function prepare(report) {
  const {id}=report;
  const dir=runDir(id);
  const stage=make(path.join(dir,'stage'));
  try {
    status(id,'sources');
    try {
      report.documents=await volume('scan',stage);
      const doc=report.documents;
      check(doc.files>0,'Empty handout inventory');
      const last=read(latestPath);
      report.documents.changed=last?.documents?.sha256!==doc.sha256;
      log(id,'Documents count='+doc.files+' filtered='+doc.excluded+' changed='+doc.changed+' SHA256='+doc.sha256);
    } catch(e) { recordError(report,'Documents',e); }
    status(id,'GitHub');
    try { report.targets.GitHub=await syncGit(id); }
    catch(e) { recordError(report,'GitHub',e); }
    save(report);
    status(id,'D1');
    report.databases=await exportDatabases(id,stage);
    const entries=await catalog();
    const last=entries.at(-1);
    const previous=last?.receipt;
    const prevRound=read(latestPath);
    report.comparedWith=last?.id||null;
    report.changedSincePreviousRound=archiveReason(prevRound,report.databases)==='database-changed';
    report.reason=archiveReason(previous,report.databases);
    if(report.reason==='unchanged' && last) {
      if(!last.verified) report.reason='resume';
      report.archiveId=last.id;
      report.archive=previous.archive;
      log(id,'D1 unchanged; '+(last.verified?'verifying previous archive ':'resuming ')+last.id);
      return;
    }
    check(report.documents,'Cannot seal backup without handout source');
    status(id,'encrypting');
    const pack=await volume('pack',stage);
    report.sourceCount=pack.sourceCount;
    report.sourceSha256=pack.sourceSha256;
    const {archive,recovered,reused}=await seal(id,pack,report.documents,report.databases);
    report.archiveId=id;
    report.sealedAt=iso();
    report.archive={bytes:archive.bytes,sha256:archive.sha256,parts:archive.parts.length,reused};
    report.restored=recovered;
    save(report);
  } finally { clearStage(stage,dir); }
}

export function recordError(report,where,err) {
  const detail=clean(err);
  report.errors??=[];
  report.errors.push({at:iso(),where,detail});
  if(['GitHub','R2','Drive','VPS'].includes(where)) report.targets[where]={status:'failed',error:detail};
  log(report.id,where+' failed '+detail);
}

async function attempt(report,where,fn) {
  const {id}=report;
  status(id,where,{archiveId:report.archiveId});
  log(id,where+' started');
  try {
    const result=await fn();
    report.targets[where]=result;
    log(id,where+' '+result.status+' bytes='+result.bytes+' SHA256='+result.sha256);
  } catch(e) { recordError(report,where,e); }
  save(report);
}

async function deliver(report,adopt) {
  const {id,archiveId,targets}=report;
  const input=await filesFor(archiveId);
  match(input.m,report.archive);
  if(!adopt || !targets.R2) {
    await attempt(report,'R2',()=>r2Sync(id,input));
  } else if(targets.R2.status!=='verified') {
    recordError(report,'R2',targets.R2.error||'Initial remote check incomplete');
  }
  if(!adopt || !['mounted','verified'].includes(targets.Drive?.status)) {
    await attempt(report,'Drive',()=>retry(id,'Drive backup',()=>driveSync(id,input)));
  }
  if(!adopt || targets.VPS?.status!=='verified') {
    await attempt(report,'VPS',()=>retry(id,'Hostodo SFTP and SSH readback',async()=>{
      const result=JSON.parse(await py([path.join(here,'vps.py'),'sync',archiveId],
        {label:'Hostodo SFTP',timeout:1800_000}));
      match(input.m,result);
      check(result.manifestSha256===input.index.sha256 && result.parts===input.m.parts.length,'Hostodo index verification error');
      return {...result,status:'verified',verifiedAt:iso()};
    }));
  }
  if(targets.Drive?.status==='mounted') {
    status(id,'Drive-API',{archiveId});
    const mounted=targets.Drive;
    try {
      targets.Drive=await awaitAttestation(id,mounted,300_000);
      log(id,'Drive API verified SHA-256 and sizes of '+mounted.files.length+' cloud files');
    } catch(e) { recordError(report,'Drive',e); report.driveMounted=true; }
    save(report);
  }
  if(!['R2','Drive','VPS'].every(name=>targets[name]?.status==='verified')) return;
  for(const name of ['R2','Drive','VPS']) {
    const found=targets[name];
    match(input.m,found);
    check(found.parts===input.m.parts.length && found.manifestSha256===input.index.sha256,'Remote manifest differs from the sealed index');
  }
  report.cloudVerified=true;
  const destination=path.join(runDir(archiveId),'delivered.json');
  if(!fs.existsSync(destination)) {
    write(destination,{id:archiveId,verified:true,verifiedAt:iso(),receipt:id,manifestSha256:input.index.sha256,
      bytes:input.m.bytes,sha256:input.m.sha256,parts:input.m.parts.length,files:targets.Drive.files});
  }
  status(id,'retention');
  try {
    report.retention=await prune(id);
    report.retention.localCacheRetired=await trimLocal(id);
  } catch(e) { recordError(report,'retention',e); }
}

export function summary(r) {
  const git=r.targets.GitHub?.status==='verified'?(r.targets.GitHub.pushed?'已推送':'无变更'):'失败';
  const d1=r.cloudVerified?(r.reason==='unchanged'?'无变更':'已归档'):
    r.reason==='unchanged'?'无变更':r.archive?'已加密，待补齐':r.databases?.length===dbs.length?'归档失败':'导出失败';
  const label={R2:'R2',Drive:'GDrive',VPS:'VPS'};
  const cloud=r.cloudVerified?'校验通过':Object.keys(label).map(k=>label[k]+' '+(
    r.targets[k]?.status==='verified'?'通过':r.targets[k]?.status==='failed'?'失败':'未完成')).join('，');
  const other=(r.errors||[]).filter(e=>['retention','Documents'].includes(e.where)).map(e=>e.where==='retention'?'清理待重试':'讲义检查失败');
  return '['+localTime(Date.parse(r.finishedAt)).slice(0,16)+'] Git: '+git+' | D1: '+d1+' | R2/GDrive/VPS: '+cloud+
    (other.length?' | '+other.join('，'):'');
}

async function ding(report) {
  const cfg=settings();
  const hook=Object.entries(cfg).find(([k,v])=>/^(?:BACKUP_)?DING(?:_?TALK|DING)?(?:_ROBOT|_BOT)?_WEBHOOK(?:_URL)?$/i.test(k) && v)?.[1];
  if(!hook) return 'not-configured';
  const url=new URL(hook);
  check(url.protocol==='https:' && url.hostname==='oapi.dingtalk.com' && url.pathname==='/robot/send'
    && !url.username && !url.password && !url.port && url.searchParams.has('access_token'),'Invalid configured DingTalk webhook');
  const secret=cfg.DINGTALK_SECRET||cfg.DINGTALK_SIGN_SECRET||cfg.BACKUP_DINGTALK_SECRET;
  if(secret) {
    const ts=String(Date.now());
    url.searchParams.set('timestamp',ts);
    url.searchParams.set('sign',createHmac('sha256',secret).update(ts+'\n'+secret).digest('base64'));
  }
  const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},body:JSON.stringify({msgtype:'text',text:{
      content:'网站备份告警 '+report.summary+'，批次 '+report.id+'，请查看本机 logs/hourly_backup.log。'}})});
  check(response.ok && (await response.json()).errcode===0,'DingTalk delivery failed');
  return 'sent';
}

export async function runRound(adoptId=null) {
  await preflight();
  const id=adoptId||newId();
  const dir=make(runDir(id));
  const report=adoptId?read(receiptPath(id)):{id,day:localTime().slice(0,10),startedAt:iso(),targets:{},errors:[],complete:false};
  check(report?.id===id && !report.complete,'Unexpected or already completed backup');
  report.errors??=[];
  log(id,adoptId?'Continuing current full backup':'Starting hourly check');
  try {
    if(!adoptId) await prepare(report);
    else {
      check(batchRe.test(adoptId) && report.archive && report.restored && report.databases?.length===2,
        'Initial local archive has not been verified');
      report.archiveId??=id;
      report.sealedAt??=fs.statSync(path.join(dir,manifestName(id))).mtime.toISOString();
    }
    save(report);
    await deliver(report,!!adoptId);
  } catch(e) { recordError(report,'round',e); }
  report.complete=!!report.cloudVerified && report.targets.GitHub?.status==='verified' && !report.errors.length;
  report.finishedAt=iso();
  report.summary=summary(report);
  if(!report.complete) {
    try { report.dingTalk=await ding(report); }
    catch(e) { report.dingTalk='failed'; log(id,'DingTalk '+clean(e)); }
  }
  report.finishedAt=iso();
  report.summary=summary(report);
  report.nextAt=new Date(Date.parse(report.finishedAt)+interval).toISOString();
  save(report);
  write(latestPath,report);
  log(id,report.summary);
  console.log(report.summary);
  return report;
}
