import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify, parseEnv } from 'node:util';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { resolveWranglerBin } from '../lib/wrangler-bin.mjs';
import { encryptArchive, decryptArchive, loadBackupKey } from '../backup-crypto.mjs';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '../..');
export const base = path.join(root, '.backup', 'hourly');
export const logFile = path.join(root, 'logs', 'hourly_backup.log');
export const code = path.join(root, 'scripts');
export const batchRe = /^\d{8}T\d{9}Z$/;
export const shaRe = /^[a-f0-9]{64}$/;
export const objectRe = /^[a-f0-9]{64}\.tar\.gz\.enc$/;
export const dbs = ['mingshi-planning-db', 'mingshi-senior-math-handouts-db'];
export const localTime = (d = Date.now()) => new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Shanghai',
  year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit',
  hourCycle:'h23'}).format(d);
export const iso = () => new Date().toISOString();
export const newId = () => iso().replace(/[-:.]/g, '');
export function check(cond, text) { if (!cond) throw new Error(text); }
export function plain(dir) {
  const entry = fs.lstatSync(dir);
  check(entry.isDirectory() && !entry.isSymbolicLink() &&
    fs.realpathSync(dir).toLowerCase() === path.resolve(dir).toLowerCase(), 'Unexpected backup location');
  return dir;
}
export function make(dir) {
  fs.mkdirSync(dir, {recursive:true, mode:0o700});
  return plain(dir);
}
export function runDir(id) {
  check(batchRe.test(id), 'Invalid backup ID');
  return path.join(base,id);
}
export function read(file, fallback = null) {
  if (!fs.existsSync(file)) return fallback;
  check(fs.lstatSync(file).isFile(), 'Unexpected settings or receipt type');
  return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/, ''));
}
export function write(file, data) {
  const temp = file + '.' + randomBytes(6).toString('hex') + '.new';
  fs.writeFileSync(temp, JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx'});
  fs.renameSync(temp, file);
}
export function settings() {
  const opts = {...process.env};
  for (const n of ['.env','.backup.env','.dev.vars']) {
    const f = path.join(root,n);
    if (fs.lstatSync(f,{throwIfNoEntry:false})?.isFile()) Object.assign(opts,parseEnv(fs.readFileSync(f,'utf8')));
  }
  return opts;
}
export function clean(err) {
  let s = String(err?.message ?? err).slice(-4000);
  for (const [k,v] of Object.entries(settings())) {
    if (/secret|token|passw|api.?key|access.?code|authorization|hostodo|webhook|backup_encryption|ssec|admin_code|private.key|canary_code/i.test(k) && v?.length>=4) {
      s = s.replaceAll(v, '[redacted]');
    }
  }
  return s.replace(/(?:https?|ssh):\/\/\S+/ig, '[URL]').replace(/\b(?:Bearer|Basic)\s+\S+/ig, '[auth]')
    .replace(/[\w+./=_-]{48,}/g, '[redacted]').replace(/\s+/g,' ').slice(0,1000);
}
export function log(id,msg) {
  const line = '[' + localTime() + '] [' + id + '] ' + msg;
  fs.appendFileSync(logFile, line+'\n',{encoding:'utf8',mode:0o600});
}
const execute = promisify(execFile);
export async function cmd(program, args, {timeout = 900_000, label = path.basename(program), env = {}} = {}) {
  const vars = {...process.env, CI:'true',WRANGLER_SEND_METRICS:'false',GIT_TERMINAL_PROMPT:'0',
    GCM_INTERACTIVE:'never',MATH_BACKUP_RUNNING:'1', PYTHONUTF8:'1', ...env};
  for (const k of ['BACKUP_ENCRYPTION_KEY','MRXU_RELEASE_COMMIT','GIT_INDEX_FILE','GIT_DIR','GIT_WORK_TREE',
    'GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE']) delete vars[k];
  try {
    const r=await execute(program,args,{cwd:root,windowsHide:true,timeout,maxBuffer:4*1024**2,env:vars});
    return r.stdout.trim();
  } catch(err) {
    const combined = String(err.stderr||'') + '\n' + String(err.stdout||'');
    const relevant = combined.split(/\r?\n/).filter(l => /error|failed|timed out|blocked|could not|unavailable|invalid|not found|quota|exit|mismatch|denied|fatal:|connection|retry|finding|[Ee]xception/i.test(l)).slice(-5).join(' ');
    throw new Error(label+' exit='+String(err.code ?? err.signal)+' '+clean(relevant||'no safe diagnostic returned'));
  }
}
export const py = (args,options) => cmd('python',['-B',...args],options);
export const volume = async (...args) => JSON.parse(await py([path.join(here,'volumes.py'),...args.map(String)], {label:'Backup contents '+args[0]}));
export const wrangler = (args,options) => cmd(process.execPath,[resolveWranglerBin(root),...args],options);
export async function retry(id,label,fn,{sleep = delay, report = log} = {}) {
  for(let attempt = 0; ; ++attempt) {
    try { return await fn(attempt); } catch(error) {
      report(id,label+' attempt '+(attempt+1)+'/4 failed '+clean(error));
      if(attempt>=3) throw error;
      await sleep(10_000);
    }
  }
}
export async function digest(file, whole) {
  check(fs.lstatSync(file).isFile(), 'Not a regular backup object');
  const hash = createHash('sha256');
  let bytes = 0;
  for await(const buf of fs.createReadStream(file,{highWaterMark:1024*1024})) {
    bytes += buf.length;
    hash.update(buf);
    whole?.update(buf);
  }
  return {bytes,sha256:hash.digest('hex')};
}
export function match(a,b) {
  check(a.bytes===b.bytes && a.sha256===b.sha256 && a.bytes>0 && shaRe.test(a.sha256), 'Backup byte count or SHA-256 mismatch');
}
export const mac = (key,context,obj) => createHmac('sha256',key).update(context+'\0').update(JSON.stringify(obj)).digest('hex');
export const sign = (m,key) => ({...m,hmac:mac(key,'math-hourly-v1',m)});
export function validate(m,key,id) {
  const {hmac,...body} = m;
  check(shaRe.test(hmac) && timingSafeEqual(Buffer.from(hmac,'hex'),Buffer.from(mac(key,'math-hourly-v1',body),'hex')),
    'Manifest authentication failed');
  check(m.format==='math-hourly-v1' && batchRe.test(m.id) && m.id===id && /^[a-f0-9]{24}$/.test(m.series)
    && shaRe.test(m.sha256) && Array.isArray(m.parts) && m.parts.length>=4, 'Malformed archive index');
  let length=0;
  for (const p of m.parts) {
    check(shaRe.test(p.sha256) && p.name===p.sha256+'.tar.gz.enc' && Number.isSafeInteger(p.bytes) && p.bytes>52 && p.bytes<=90*1024**2, 'Invalid volume entry');
    length+=p.bytes;
  }
  check(m.bytes===length,'Archive length mismatch');
  return m;
}
export const manifestName = id => id+'.manifest.json';
export function scope() {
  const file = path.join(base, 'series.json');
  if(!fs.existsSync(file)) write(file,{series:randomBytes(12).toString('hex')});
  const series=read(file).series;
  check(/^[a-f0-9]{24}$/.test(series),'Invalid backup series');
  return series;
}
export async function preflight() {
  plain(root);
  plain(path.join(root,'.backup'));
  for (const f of ['.env','.backup/hourly/','logs/hourly_backup.log']) {
    await cmd('git',['check-ignore','--no-index','--quiet','--',f],{label:'Ignore check '+f});
  }
  check(!(await cmd('git',['ls-files','--','.env','.backup/','logs/hourly_backup.log'])), 'Private backup paths are tracked');
  make(base);
  make(path.dirname(logFile));
  if(fs.existsSync(logFile)) check(fs.lstatSync(logFile).isFile(),'Unsafe log path');
  check(fs.lstatSync(path.join(root,'.env')).isFile(),'Missing private key file');
  await loadBackupKey();
  make(path.join(base,'objects'));
}
export async function seal(id,pack,scan,databases) {
  const dir=runDir(id), stage=plain(path.join(dir,'stage')), dest=plain(path.join(base,'objects'));
  const key=await loadBackupKey();
  const cacheFile=path.join(base,'cache.json');
  const cache=read(cacheFile,{});
  const parts=[];
  const whole=createHash('sha256');
  let bytes=0,reused=0;
  for(const [i,part] of pack.parts.entries()) {
    check(part.file==='vol-'+String(i).padStart(4,'0')+'.tar.gz','Unexpected volume path');
    const source=path.join(stage,part.file);
    const plainHash=await digest(source);
    const index=mac(key,'volume-key-v1',plainHash);
    let obj=cache[index];
    if(obj && objectRe.test(obj.name) && obj.name===obj.sha256+'.tar.gz.enc' && fs.existsSync(path.join(dest,obj.name))) {
      try { match(obj,await digest(path.join(dest,obj.name))); reused++; }
      catch { obj=null; }
    } else obj=null;
    if(!obj) {
      const temp=path.join(dir,'seal-'+randomBytes(6).toString('hex')+'.enc');
      await encryptArchive(source,temp,key);
      const result=await digest(temp);
      obj={...result,name:result.sha256+'.tar.gz.enc'};
      fs.renameSync(temp,path.join(dest,obj.name));
      cache[index]=obj;
      write(cacheFile,cache);
    }
    match(obj,await digest(path.join(dest,obj.name),whole));
    parts.push(obj);
    bytes+=obj.bytes;
  }
  const archive=sign({format:'math-hourly-v1',id,series:scope(),bytes,sha256:whole.digest('hex'),parts},key);
  validate(archive,key,id);
  const recovered=await recover(archive,dest,dir);
  check(recovered.documents===scan.files && recovered.documentSha256===scan.sha256,'Recovered handout count or hash differs');
  for(const db of databases) {
    const found=recovered.sql[db.database];
    check(found[0]===db.sqlBytes && found[1]===db.sqlSha256, 'Recovered SQL does not match original export');
  }
  write(path.join(dir,manifestName(id)),archive);
  log(id,'Verified recovery files='+recovered.files+' docs='+recovered.documents+' parts='+parts.length+' reused='+reused+' bytes='+bytes+' SHA256='+archive.sha256);
  return {archive,recovered,reused};
}
export async function recover(archive,objects,work,output) {
  const key=await loadBackupKey();
  validate(archive,key,archive.id);
  const tmp=fs.mkdtempSync(path.join(plain(work),'check-'));
  const whole=createHash('sha256');
  let bytes=0;
  try {
    for(const [i,obj] of archive.parts.entries()) {
      const input=path.join(objects,obj.name);
      const got=await digest(input,whole);
      match(obj,got);
      bytes+=got.bytes;
      await decryptArchive(input,path.join(tmp,'vol-'+String(i).padStart(4,'0')+'.tar.gz'),key);
    }
    match(archive,{bytes,sha256:whole.digest('hex')});
    return await volume(output?'restore':'verify',tmp,archive.parts.length,...(output?[output]:[]));
  } finally { clearStage(tmp,work,/^check-[\w-]{6}$/); }
}
export function clearStage(location,parent,pattern=/^stage$/) {
  if(!fs.existsSync(location)) return;
  check(path.dirname(plain(location))===plain(parent) && pattern.test(path.basename(location)), 'Invalid staging cleanup target');
  fs.rmSync(location,{recursive:true,force:true,maxRetries:3,retryDelay:500});
}
