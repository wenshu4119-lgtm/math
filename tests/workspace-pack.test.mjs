import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {combineWorkspace} from '../scripts/pack-workspace.mjs';
import {deferSignedOutModules} from '../src/guest-workspace.mjs';
import {guardWorkspace} from '../src/unified-account-api.mjs';
import {staticAssetCache} from '../src/site-shell.mjs';
import worker from '../paper-worker.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=f=>readFileSync(join(root,f),'utf8');
const hash=v=>createHash('sha256').update(v).digest('hex').slice(0,20);
const original=read('index.html');
const source=combineWorkspace(original,read);
test('按原顺序合并相邻资源，模块、相对路径加载和独立界面保护保持可用',()=>{
 assert.ok(source.saved>65);
 assert.ok(source.html.includes('data-workspace-packs="1"'));
 assert.ok(!source.html.includes('.env'));
 const groups=new Map(source.groups.map(g=>[g.name,g.files]));
 const fingerprints=html=>[...html.matchAll(/(?:src|href)="\/([A-Za-z0-9_./-]+\.(?:m?js|css))\?v=sha256-([a-f\d]{20})"/g)].flatMap(([,name,rev])=>{
   if(!name.startsWith('frontend/workspace-packs/'))return [name];
   const key=name.split('/').at(-1);
   assert.equal(hash(source.packed.get(key)),rev);
   assert.ok(groups.has(key));
   return groups.get(key);
 });
 assert.deepEqual(fingerprints(source.html),fingerprints(original));
 for(const f of ['site-design.css','module-member.js','module-knowledge.js','module1-lights.js','module2-planner.js','module3-daily.js','module4-exam.js','site-icons.js','student-handouts.js','main.js','trial-access.js']){
   assert.ok(source.html.includes('/'+f+'?v='),f);
 }
 for(const [name,code] of source.packed){
   if(name.endsWith('.css'))assert.doesNotMatch(code,/@import|@charset|\burl\s*\(/i);
   else assert.doesNotMatch(code,/document\.currentScript|import\.meta|import\s*\(\s*['"]\./);
 }
 assert.deepEqual(combineWorkspace(original,read),source);
});
test('未版本化页面无法混入合并包，版本冲突立即中止构建',()=>{
 const changed=original.replace(/(href="\/frontend\/styles\/app-v2\.css\?v=sha256-)[a-f0-9]{20}/,'$1'+'0'.repeat(20));
 assert.throws(()=>combineWorkspace(changed,read),/asset versioning/);
 const tag='<script src="/frontend/../../private.js?v=sha256-00000000000000000000" defer></script>';
 assert.throws(()=>combineWorkspace(tag,read),/Unsafe/);
});
test('访客首屏只延迟业务模块，脚本次序、指纹和覆盖范围不变，异常文档保留原加载方式',()=>{
 const signedOut=deferSignedOutModules(source.html);
 const template=signedOut.match(/<template id="workspace-after-auth">([\s\S]+?)<\/template>/);
 assert.ok(template);
 assert.ok(template[1].includes('/frontend/modules/module-knowledge.js?'));
 assert.ok(!template[1].includes('/frontend/main.js?'));
 assert.ok(!template[1].includes('/frontend/components/site-icons.js?'));
 assert.equal(signedOut.replace(template[0]+'\n  ',template[1]),source.html);
 assert.equal(deferSignedOutModules(signedOut),signedOut);
 assert.ok(!signedOut.includes('data-no-session'));
 assert.ok(deferSignedOutModules(source.html,{noCookie:true}).includes('data-no-session'));
 assert.equal(deferSignedOutModules(original),original);
 const broken=source.html.replace('<script src="/frontend/main.js','<span>extra</span><script src="/frontend/main.js');
 assert.equal(deferSignedOutModules(broken),broken);
});
test('静态合并包与角色权限分离，只有文件名和请求指纹相符时才允许长期缓存',async()=>{
 const hits=[];
 const get=async(path,mode)=>{
  const url=new URL(path,'https://mrxu.uk');
  const env={ASSETS:{fetch:async request=>{
   const u=new URL(request.url);
   hits.push(u.pathname);
   const pack=u.pathname==='/frontend/workspace-packs/';
   if(pack&&mode==='throw')throw Error('source checkout');
   if(pack&&mode==='absent')return new Response(null,{status:404});
   return new Response(pack?source.html:original,{headers:{'Content-Type':'text/html;charset=UTF-8','ETag':'untrusted'}});
  }}};
  return guardWorkspace(new Request(url),env,url);
 };
 assert.equal((await get('/student')).status,302);
 assert.deepEqual(hits,[]);
 for(const mode of ['ok','absent','throw']){
   const response=await get('/login',mode);
   assert.equal(response.status,200);
   assert.match(response.headers.get('cache-control'),/no-store/);
   assert.equal(await response.text(),mode==='ok'?deferSignedOutModules(source.html,{noCookie:true}):original);
   assert.equal(response.headers.get('ETag'),null);
 }
 for(const [name,code] of source.packed) {
   for(const same of [true,false]){
     const url=new URL('/frontend/workspace-packs/'+name+'?v=sha256-'+(same?hash(code):'0'.repeat(20)),'https://mrxu.uk');
     const result=staticAssetCache(new Request(url),new Response(code,{headers:{'Content-Type':name.endsWith('.js')?'text/javascript':'text/css'}}),url);
     assert.equal((result.headers.get('cache-control')||'').includes('immutable'),same);
   }
 }
});
test('初次探测未登录状态无个人资料，身份查询及练习接口仍然拒绝未登录访问',async()=>{
 const headers={'X-Mrxu-Session-Probe':'1'};
 const read=async(path,h)=>worker.fetch(new Request('https://mrxu.uk'+path,{headers:h}),{DB:{},RBAC_STRICT_ACCOUNTS:'true'});
 assert.equal((await read('/api/auth/session')).status,401);
 const anon=await read('/api/auth/session',headers);
 assert.equal(anon.status,200);
 assert.deepEqual(await anon.json(),{ok:true,authenticated:false});
 assert.match(anon.headers.get('cache-control'),/no-store/);
 const family=await read('/api/parent/art-report',headers);
 assert.deepEqual(await family.json(),{ok:true,mode:'guest',student:null,students:[]});
 assert.equal((await read('/api/parent/art-report')).status,401);
 assert.equal((await read('/api/parent/art-report?studentId=unknown',headers)).status,401);
 assert.equal((await read('/api/student/senior-math-jingjiang/access',headers)).status,401);
});

test('灰度切换后仅精确的已发布路径与哈希能取回旧版资源，损坏时拒绝缓存',async()=>{
  const {retainedAssets}=await import('../src/retained-assets.mjs');
  const {priorSiteAsset}=await import('../src/site-shell.mjs');
  const {verifyRetainedAssets}=await import('../scripts/retain-site-assets.mjs');
  assert.ok(verifyRetainedAssets(retainedAssets)>0);
  const rows=Object.entries(retainedAssets);
  assert.ok(rows.some(([key])=>key.includes('/workspace-packs/')));
  for(const [handle,expected] of rows){
    const url=new URL(handle,'https://mrxu.uk');
    assert.ok(!source.html.includes(handle),'历史版本不可进入新入口');
    const ext=url.pathname.endsWith('.css')?'css':'js';
    const env={ASSETS:{fetch:async req=>{
      const p=new URL(req.url).pathname;
      assert.equal(p,'/public/prior-ui/'+expected+'.'+ext);
      assert.equal(req.headers.has('Cookie'),false);
      return new Response(read(p.slice(1)));
    }}};
    const response=await worker.fetch(new Request(url,{headers:{Cookie:'unrelated=one'}}),env);
    assert.equal(response.status,200);
    assert.equal(createHash('sha256').update(await response.text()).digest('hex'),expected);
    assert.match(response.headers.get('Cache-Control'),/immutable/);
    assert.equal(response.headers.get('Set-Cookie'),null);
    const head=await worker.fetch(new Request(url,{method:'HEAD'}),env);
    assert.equal(head.status,200);
    assert.equal(await head.text(),'');
    assert.equal(await priorSiteAsset(new Request(url,{method:'POST'}),env,url),null);
    const wrong=new URL(url);wrong.search='?v=sha256-'+'a'.repeat(20);
    assert.equal(await priorSiteAsset(new Request(wrong),env,wrong),null);
    const bad=await priorSiteAsset(new Request(url),{ASSETS:{fetch:async()=>new Response('stale')}},url);
    assert.equal(bad.status,503);
    assert.equal(bad.headers.get('Cache-Control'),'no-store');
  }
});
