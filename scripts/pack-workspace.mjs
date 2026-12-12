// Combine only consecutive classic deferred scripts or stylesheet links.
// The original index and individual resources stay valid for other entry points.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync,writeFileSync,readdirSync,lstatSync,unlinkSync} from 'node:fs';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
const entry=fileURLToPath(import.meta.url);
const root=dirname(dirname(entry));
const target='frontend/workspace-packs';
const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,20);
const preserve=new Set([
  'site-design.css','site-icons.js','wyj-home.js','module1-lights.js','module2-planner.js','module3-daily.js',
  'module4-exam.js','module-knowledge.js','module-member.js','main.js','student-handouts.js','admin-student-profile.js',
  'request-deadline.js','site-math.js','offline-recitation.js','trial-access.js'
]);
function part(tag,read){
 const css=/^<link rel="stylesheet" href="(\/[\w./-]+\.css)\?v=sha256-([a-f0-9]{20})">$/.exec(tag);
 const js=/^<script src="(\/[\w./-]+\.js)\?v=sha256-([a-f0-9]{20})" defer><\/script>$/.exec(tag);
 if(!css&&!js)return null;
 const [,path,hash]=css||js;
 const name=path.slice(1);
 if(!/^(?:frontend|public)\//.test(name) || preserve.has(name.split('/').at(-1)))return null;
 if(name.split('/').some(word=>!word || word.startsWith('.'))||name.startsWith(target+'/'))throw Error('Unsafe workspace asset name');
 const code=read(name);
 if(digest(code)!==hash)throw Error('Run asset versioning before combining '+name);
 // Moving relative URLs or a module can break resolution. Keep these files separate.
 if(css && /@charset|@import|\burl\s*\(/i.test(code))return null;
 if(js && /(?:document\.currentScript|import\.meta|(?:^|\n)\s*(?:export\s|import\s[\w*{])|(?:import|require)\s*\(\s*['"`]\.|^\s*['"]use strict['"])/m.test(code.replace(/\n\s+['"]use strict['"];?/g,'')))return null;
 if(js && /^\s*['"]use strict['"]/.test(code))return null;
 return {code,name,kind:css?'css':'js',tag};
}
export function combineWorkspace(original,read){
 const packed=new Map(),groups=[];
 const pattern=/<(?:link\b[^>]*>|script\b[^>]*>\s*<\/script>)/gi;
 const matches=[...original.matchAll(pattern)];
 let batch=[],lastEnd=0,sourceAt=0,html='',bytes=0;
 function flush(){
   if(batch.length>1){
     const ext=batch[0].kind;
     const content=batch.map(({name,code})=>'/* '+name+' */\n'+code+'\n').join(ext==='js'?';\n':'\n');
     const hash=digest(content);
     const name=ext+'-'+hash+'.'+ext;
     const url='/'+target+'/'+name+'?v=sha256-'+hash;
     if(ext==='js')new Script(content,{filename:name});
     const replacement=ext==='js'?'<script src="'+url+'" defer></script>':'<link rel="stylesheet" href="'+url+'">';
     html+=original.slice(sourceAt,batch[0].start)+replacement;
     sourceAt=batch.at(-1).end;
     packed.set(name,content);
     groups.push({name,kind:ext,files:batch.map(b=>b.name),bytes:Buffer.byteLength(content)});
   }
   bytes=0;
   batch=[];
 }
 for(const item of matches){
   const tag=item[0];
   const current=part(tag,read);
   if(!current){flush();continue;}
   const size=Buffer.byteLength(current.code);
   if(batch.length && (current.kind!==batch[0].kind || /\S/.test(original.slice(lastEnd,item.index)) ||
      bytes+size>(current.kind==='css'?260000:300000)))flush();
   lastEnd=item.index+tag.length;
   batch.push({...current,start:item.index,end:lastEnd});
   bytes+=size;
 }
 flush();
 html+=original.slice(sourceAt);
 const saved=groups.reduce((n,g)=>n+g.files.length-1,0);
 if(groups.length)html=html.replace(/<html\b/,'<html data-workspace-packs="1"');
 return {packed,groups,html,saved};
}
export function buildWorkspace(dir=root,verify=false) {
 const read=name=>readFileSync(resolve(dir,name),'utf8');
 const data=combineWorkspace(read('index.html'),read);
 if(data.saved<25)throw Error('No usable workspace pack groups. Inspect entry markup.');
 const out=resolve(dir,target);
 if(relative(dir,out).replaceAll('\\','/')!==target)throw Error('Unexpected output directory');
 if(!verify)mkdirSync(out,{recursive:true});
 if(lstatSync(out).isSymbolicLink())throw Error('Workspace pack path must be local');
 const expected=new Map([...data.packed,['index.html',data.html]]);
 for(const [name,content] of expected){
   const file=resolve(out,name);
   if(existsSync(file) && (!lstatSync(file).isFile() || lstatSync(file).isSymbolicLink()))throw Error('Unexpected workspace pack entry');
   if(verify){
     if(readFileSync(file,'utf8')!==content)throw Error('Stale or incomplete workspace pack '+name);
   }else if(!existsSync(file)||readFileSync(file,'utf8')!==content)writeFileSync(file,content,'utf8');
 }
 for(const file of readdirSync(out)){
   if(expected.has(file))continue;
   const match=/^(css|js)-([a-f0-9]{20})\.\1$/.exec(file);
   if(!match || !lstatSync(resolve(out,file)).isFile() || digest(readFileSync(resolve(out,file)))!==match[2])
      throw Error('Unexpected file in workspace build directory');
   const filePath=resolve(out,file);
   if (!readFileSync(filePath,'utf8').match(/^\/\* (?:public|frontend)\/[\w./-]+\.(?:css|js) \*\//))throw Error('Not generated by this build');
   if(verify)throw Error('Old output in workspace packs. Run the build once before verifying.');
   // Only expire a previous generated chunk with a verified content digest in this directory.
   unlinkSync(filePath);
 }
 return data;
}
if(process.argv[1] && resolve(process.argv[1])===entry){
 const {saved,groups}=buildWorkspace(root,process.argv.includes('--check'));
 console.log('Workspace assets:',groups.length,'groups,',saved,'fewer initial requests');
}
