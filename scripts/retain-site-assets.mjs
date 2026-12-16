// Keep immutable copies of changed public CSS/JS for pages opened just before
// a switch. Use one or two previous, trusted release builds as inputs. Do not
// read Git history or execute any code from a previous release.
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {siteAssetVersions} from '../src/site-asset-versions.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const directory='public/prior-ui';
const docs=['index.html','frontend/workspace-packs/index.html','public/art-guest-trial.html','public/enrollment/index.html',
  'public/site-home.html','public/parent-learning.html','public/art-admissions.html','brochure/index.html','public/offline-recitation.html'];
const chunk=/^\/frontend\/workspace-packs\/(js|css)-([0-9a-f]{20})\.\1$/;
const check=(ok,label)=>{if(!ok)throw Error(label);};
function file(base,name){
  const abs=resolve(base,name);
  check(relative(base,abs).split(sep).every(k=>k&&k!=='..'&&!k.startsWith('.')),'Unexpected resource path');
  let cursor=base;
  for(const k of relative(base,abs).split(sep)){
    cursor=join(cursor,k);
    check(!lstatSync(cursor).isSymbolicLink(),'Refuse linked resource');
  }
  check(lstatSync(abs).isFile(),'Expected regular resource');
  return readFileSync(abs);
}
export function collectChangedAssets(previous) {
  const archive=new Map();
  for(const input of previous){
    const base=resolve(input);
    check(base!==root&&lstatSync(base).isDirectory()&&!lstatSync(base).isSymbolicLink(),'Expected a separate release directory');
    for(const doc of docs){
      const text=file(base,doc).toString('utf8');
      for(const [,path,ext,hash] of text.matchAll(/\b(?:src|href)="(\/(?:(?:public|frontend)\/[\w./-]+|handwriting-pad)\.(css|js))\?v=sha256-([0-9a-f]{20})"/gu)){
        const pack=chunk.exec(path);
        if(pack){
          check(pack[2]===hash,'Versioned pack mismatch');
          if(existsSync(join(root,path.slice(1)))&&sha(file(root,path.slice(1))).startsWith(hash))continue;
        } else {
          if (!Object.hasOwn(siteAssetVersions,path)||siteAssetVersions[path]==='sha256-'+hash)continue;
        }
        const key=path+'?v=sha256-'+hash;
        if(archive.has(key))continue;
        const bytes=file(base,path.slice(1)),digest=sha(bytes);
        check(bytes.length>0&&digest.startsWith(hash),'Old resource hash mismatch '+path);
        check(bytes.length<=1024*1024,'Review unusually large file before retaining');
        check(!bytes.includes(0)&&bytes.equals(Buffer.from(bytes.toString('utf8'))),'Only published UTF-8 text is allowed');
        if(pack)check(/^\/\* (?:frontend|public)\//.test(bytes.toString('utf8')),'Expected a workspace pack');
        archive.set(key,{bytes,digest,name:digest+'.'+ext});
      }
    }
  }
  return archive;
}
export function verifyRetainedAssets(manifest){
  const expected=new Set();
  for(const [key,digest] of Object.entries(manifest)){
    const match=/^(\/(?:(?:frontend|public)\/[\w./-]+|handwriting-pad)\.(js|css))\?v=sha256-([0-9a-f]{20})$/.exec(key);
    check(match&&!key.includes('..')&&/^[a-f0-9]{64}$/.test(digest)&&digest.startsWith(match[3]),'Invalid prior UI manifest');
    check(Object.hasOwn(siteAssetVersions,match[1])||chunk.test(match[1]),'Unrecognized legacy resource');
    const name=digest+'.'+match[2];
    check(sha(file(root,directory+'/'+name))===digest,'Retained file changed');
    expected.add(name);
  }
  const extras=readdirSync(join(root,directory)).filter(n=>!expected.has(n));
  check(!extras.length,'Review unreferenced files before shipping: '+extras.join(', '));
  return expected.size;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const inputs=process.argv.slice(2);
  if(inputs.length===1&&inputs[0]==='--check'){
    const {retainedAssets}=await import('../src/retained-assets.mjs');
    console.log('Verified prior public resources:',verifyRetainedAssets(retainedAssets));
  } else {
    check(inputs.length>0&&inputs.length<=2,'Pass one or two verified release folders');
    const archive=collectChangedAssets(inputs);
    const target=join(root,directory);
    if(!existsSync(target))mkdirSync(target);
    check(!lstatSync(target).isSymbolicLink(),'Resource folder must not be linked');
    const records={};
    for(const [key,{bytes,digest,name}] of [...archive].sort(([a],[b])=>a.localeCompare(b,'en'))){
      if(!existsSync(join(target,name)))writeFileSync(join(target,name),bytes,{flag:'wx'});
      records[key]=digest;
    }
    // Leave unexpected files intact for inspection instead of deleting them.
    verifyRetainedAssets(records);
    const out=join(root,'src/retained-assets.mjs');
    check(!existsSync(out)||!lstatSync(out).isSymbolicLink(),'Manifest must not be linked');
    writeFileSync(out,'// Previously published static resources only. Generated by scripts/retain-site-assets.mjs.\nexport const retainedAssets = Object.freeze('+JSON.stringify(records,null,2)+');\n');
    console.log('Prior public resources:',archive.size);
  }
}
