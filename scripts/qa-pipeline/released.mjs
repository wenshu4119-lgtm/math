/** Offline grader replay for an already-observed release.
 * Resolve strictly local, digest-matched sources; never execute a response from a URL.
 * A hook affects only this gate process, and records the modules actually imported.
 */
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const requested=JSON.parse(process.env.QA_CLIENT_DIGESTS||'{}');
const tracked=['public/shared/grade-answer-smart.mjs','public/shared/smart-grade-science.mjs','frontend/services/junior-math-answer.js'];
const hash=x=>createHash('sha256').update(x).digest('hex');
const sealed=new Map();
const git=(args)=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','ignore'],windowsHide:true,timeout:25000});
const fetched={},provenance={};
for(const file of tracked){
  const wanted=requested[file];
  if(!/^[0-9a-f]{64}$/.test(wanted))throw Error('Invalid local module identity');
  const here=path.join(root,file);
  let data=readFileSync(here),source='working-copy';
  if(hash(data)!==wanted){
    const cache=path.join(root,'.backup','content-quality','grader-'+wanted);
    try{data=readFileSync(cache);source='previously-verified';}catch{}
    if(hash(data)!==wanted){
      const commits=git(['log','-15','--format=%H','--',file]).toString().trim().split('\n');
      for(const ref of commits){
        if(!/^[a-f0-9]{40}$/.test(ref))continue;
        try{data=git(['cat-file','blob',ref+':'+file]);source=ref;}catch{continue;}
        if(hash(data)===wanted)break;
      }
    }
    if(hash(data)!==wanted)throw Error('No local match for observed release '+file);
  }
  sealed.set(pathToFileURL(here).href,{file,data,source});
}
registerHooks({load(url,ctx,next){
 const r=sealed.get(url);
 if(!r)return next(url,ctx);
 fetched[r.file]=hash(r.data);provenance[r.file]=r.source;
 return {shortCircuit:true,format:'module',source:r.data};
}});
globalThis[Symbol.for('qa.release')]=function(){
 if(tracked.some(k=>fetched[k]!==requested[k]))throw Error('Missing or changed test module');
 return {digests:fetched,origins:provenance};
};
