/** Read-only diagnostic of what's actually delivered after the site's text cleanup. */
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import {hydrateBankQuestionFull} from '../../art-light-table.mjs';
import {gradeQbankAnswer} from '../../qbank-practice.mjs';
import {state,check,json,version,katexDigest} from './math-check.mjs';
import {hidden} from './scan.mjs';
const db=new DatabaseSync(path.join(state,'main.sqlite'),{readOnly:true});
const report={ran:new Date().toISOString(),version,katexDigest,count:0,formulas:0,altered:0,found:[],totals:{},live:{},controls:{},release:!!process.env.QA_CLIENT_DIGESTS};
const incr=(a,k)=>{a[k]=(a[k]??0)+1};
for (const q of db.prepare('SELECT * FROM question_bank ORDER BY q_id').iterate()){
 const row=hydrateBankQuestionFull(q),id=q.q_id, s=q.stem_text, key=q.answer_text, t=q.question_type;
 const flags=new Set(), f=check({stem:row.stem,options:row.options,answer:row.answer,analysis:row.analysis});
 const issue=k=>flags.add(k);
 const visible=!hidden.has(q.review_status);
 report.count++;report.formulas+=Object.values(f.stats).reduce((x,y)=>x+y,0);
 if(row.stem!==s||row.answer!==key||row.analysis!==q.analysis_text)report.altered++;
 if(f.failures.length)issue('displayKaTeX');
 if(f.warns.length)issue('displayWarning');
 if(/(?:材料略|已按 D1 单题|详见原卷参考解析（超长部分)/u.test(s+key+q.analysis_text))issue('omission');
 if(/[校级][:：]_+.{0,30}姓名[：:]/.test(s))issue('coverSheet');
 for(const [k,v] of [['clippedStem',s],['clippedKey',key],['clippedProof',q.analysis_text]])if(/[^\s…]…\s*$/.test(v))issue(k);
 const top=row.options;
 if(top.some(v=>/^\s*\d{1,2}[.．]\s*[A-G](?=\s|$)/u.test(String(v))))issue('answerInControl');
 if(!row.diagramSvg&&!row.imageUrl&&!/<svg|<img\b/.test(s)&&/(?:[左右下上]图|(?:图示|图中|图像中)|(?:图|表)\s*(?:[a-h甲乙丙丁ⅠⅡⅢ①②③1-9])(?=[\s，。；、（(）)的中所展示反表为]|$)|如图|右侧图|示意图如下)/u.test(s))issue('extendedFigureCue');
 if(visible){
   const accepted=a=>gradeQbankAnswer(q,a).correct===true;
   if(top.length&&/^[A-H]+$/u.test(key)){
     const lettered=[...key].reverse().join('、');
     const bad=key.length>1?key.slice(1):key==='A'?'B':'A';
     if(!accepted(lettered)||accepted(bad))issue('choiceReplay');
     else incr(report.controls,key.length>1?'multiple':'choice');
     if(key.length>1&&!/多选|多项|不定项/.test(t))issue('multiAsSingle');
   }else if(top.length&&/^\s*(?:\d{1,2}\.\s*[A-H]\s*){2,}/u.test(key))issue('bundleControl');
   if(/填空|判断|七选五|选择/u.test(t)&&!top.length&&/[；;\n]/.test(key)){
    const sep=/\n/.test(key)?'\n':'；',parts=key.split(sep==='\n'?/\n+/u:/[;；]/u).map(x=>x.trim());
    if(parts.length>=2&&parts.length<=30&&parts.every(z=>z&&z.length<66)){
     const idx=parts.findIndex(x=>x!==parts[0]),wrong=[...parts];
     if(idx>0)[wrong[0],wrong[idx]]=[wrong[idx],wrong[0]];
     if(!accepted(parts.join(sep))||accepted(parts.slice(1).join(sep))||accepted(parts.concat(parts[0]).join(sep))||(idx>0&&accepted(wrong.join(sep))))issue('fieldsReplay');
     else incr(report.controls,'ordered');
    }
   }
 }
 if(flags.size){
  const item={id,exposed:visible,subject:q.subject_key,type:t,status:q.review_status,flags:[...flags]};
  if(f.failures.length||f.warns.length)item.render=f;
  for(const k of flags){incr(report.totals,k);if(visible)incr(report.live,k)}
  report.found.push(item);
 }
}
db.close();
const dest=path.join(state,report.release?'surface-release.json':'surface.json');
fs.writeFileSync(dest+'.tmp',JSON.stringify(report));
fs.renameSync(dest+'.tmp',dest);
console.log(report.count,report.formulas,report.totals,report.live,report.controls);
