import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export const root=fileURLToPath(new URL('../../',import.meta.url));
export const state=path.join(root,'.backup','content-quality');
export const data=path.join(root,'parsed_output','content-quality');
const require=createRequire(import.meta.url);
const vendor=path.join(root,'public/vendor/katex-0.19.1/katex.min.js');
const katex=require(vendor);
export const version=katex.version;
if(version!=='0.19.1') throw Error('Unexpected KaTeX version');
export const katexDigest=createHash('sha256').update(fs.readFileSync(vendor)).digest('hex');
export function json(v,fallback=null){try{return JSON.parse(v)}catch{return fallback}}
export function flatten(x){
  if(x==null)return '';
  if(Array.isArray(x))return x.map(flatten).join('');
  if(typeof x==='object'){
    if(x.type==='image')return '【图】';
    if(x.type==='break')return '\n';
    return flatten(x.runs??x.latex??x.text??x.rows??x.content??x.value??x.answer??'');
  }
  return String(x);
}
export const imageIds=x=>!x||typeof x!=='object'?[]:[...(x.assetId?[x.assetId]:[]),...Object.values(x).flatMap(imageIds)];
export const figPattern=/如图|见图|如[下右左上]图|[上下左右]图(?:所示|中|为|是|表示|展示|给出|反映)|如下所示|图[①-⑳甲乙丙丁一二三四五六\d]+(?:中|所示|是|为)|图中|图示[的为]|读图|观察下列各?图|根据下列各?图|下面的?图(?:形|像|象|案|片|示)|电路图如|示意图如下/u;
export const garbled=/[\uFFFD\uE000-\uF8FF\u0000-\u0008\u000b\u000c\u000e-\u001f]|锟斤拷|Ã[±·]|â[ˆ‰]|ï¿½|å›|Â±|â€|鈭[’－]|Î[±²³]/u;
const badFormula=/[＋－＝＜＞＊／｛｝＄％＾＿＼]|\\(?:frac|sqrt|left|right)�/u;
const cache=new Map();
export function render(tex,display=false) {
  const k=(display?'D':'I')+tex;
  if(cache.has(k))return cache.get(k);
  let err=null;
  try{
    if(!tex.trim())throw Error('Empty formula');
    const html=katex.renderToString(tex,{displayMode:!!display,throwOnError:true,trust:false,strict:'ignore',maxExpand:500,maxSize:40});
    if(!html.includes('class="katex"')||html.includes('class="katex-error"')) throw Error('Missing KaTeX output');
  }catch(e){err=e.message.replace(/\u0332/g,'').replace(/\s+/gu,' ').slice(0,180)}
  if(cache.size>55000)cache.clear();
  cache.set(k,err);
  return err;
}
export function check(fields,{raw=false,stem=null}={}) {
  const failures=[],warns=[],stats={inline:0,display:0,runs:0,inferred:0};
  function problem(kind,at,where,reason=''){
    const o={kind,at,part:where.slice(0,180)};
    if(reason)o.reason=reason;
    return o;
  }
  function math(tex,display,at,mode){
    stats[mode]++;
    const err=render(tex,display);
    if(err)failures.push(problem(mode==='inferred'?'inferredKaTeX':'KaTeX',at,tex,err));
    if(badFormula.test(tex))warns.push(problem('wideOperator',at,tex));
    if(garbled.test(tex))warns.push(problem('garbled',at,tex));
  }
  function scan(v,at){
    if(v==null)return;
    if(Array.isArray(v)){v.forEach((x,i)=>scan(x,at+'['+i+']'));return}
    if(typeof v==='object'){
      if(typeof v.latex==='string'){
        const src=v.latex.trim();
        math(src.replace(/^(?:\$\$|\\\[|\$|\\\()([\s\S]*?)(?:\$\$|\\\]|\$|\\\))$/u,'$1'),v.display||/^(\$\$|\\\[)/u.test(src),at+'.latex','runs');
        return;
      }
      for(const [k,x] of Object.entries(v)){
        if(!['assetId','url','image_url','id','type','alt','kind','label','key','source_url','title'].includes(k))scan(x,at+'.'+k);
      }
      return;
    }
    if(typeof v!=='string')return;
    if(garbled.test(v)){const i=v.search(garbled);warns.push(problem('garbled',at,v.slice(Math.max(0,i-35),i+65)))}
    // Match the student renderer, including escaped dollars and single-line inline math.
    const blocks=v.split(/((?<!\\)\$\$[\s\S]+?(?<!\\)\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|(?<!\\)\$[^$\n]+?(?<!\\)\$)/u);
    for(let i=0;i<blocks.length;i++){
      const a=blocks[i];
      if(i%2){
        const d=a.startsWith('$$')||a.startsWith('\\[');
        const n=d||a.startsWith('\\(')?2:1;
        math(a.slice(n,-n),d,at+'#'+i,d?'display':'inline');
      }else{
        if(/(?<!\\)\$/u.test(a)&&!/(?:USD|US)?\$\s*[\d.,]+/u.test(a))warns.push(problem('unbalancedDollar',at,a));
        if(raw&&/[\\^_=]/u.test(a)){
          for(const piece of a.split(/((?:(?!或|且)[\p{Script=Han}，。、．：；！？…（）「」“”\n])+)/u)){
            // Word exports the printed response line as a separate text run.
            // A run of underscores with no symbols is not a formula. Never
            // apply this classification to math runs or delimited formulas.
            if(/^\s*_{3,}\s*$/u.test(piece))continue;
            if(/[\\^_=]/u.test(piece))math(piece.trim(),false,at+'#'+i,'inferred');
          }
        }
      }
    }
  }
  for(const [k,v] of Object.entries(fields))scan(v,k);
  return {stats,failures,warns};
}
export function mainFields(q){
  const fields={stem:q.stem_text,options:json(q.options_json,q.options_json),answer:q.answer_text,analysis:q.analysis_text};
  for(const k of ['math_study_json','junior_study_json','cn_study_json','en_study_json','hist_study_json','politics_study_json','listening_script']){
    if(q[k])fields[k]=json(q[k],q[k]);
  }
  return fields;
}
export function hFields(q){
  return {stem:json(q.stem_json),options:json(q.options_json),answer:json(q.answer_json),analysis:json(q.explanation_json)};
}
