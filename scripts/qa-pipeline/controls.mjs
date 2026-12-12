/** Read-only acceptance against the project's real answer entry point. No attempts, no secrets. */
import {readFileSync} from 'node:fs';
import {gradeQbankAnswer} from '../../qbank-practice.mjs';
import {gradeAnswerSmart, gradeSmartFields} from '../../public/shared/grade-answer-smart.mjs';
import {json} from './math-check.mjs';
import {createHash} from 'node:crypto';
const data=JSON.parse(readFileSync(0,'utf8'));
const list=[];
for(const item of data){
  const {q,parts,sep='；',examples=[],negative=[]}=item;
  const id=q.q_id, checks=[], failures=[], subject=q.subject_key;
  const check=(pass,key)=>{if(pass)checks.push(key);else failures.push(key)};
  const accept=(v)=>gradeQbankAnswer(q,v)?.correct===true;
  const ordered=parts?.length>1;
  if(ordered){
    check(accept(parts.join(sep)),'canonical');
    if(sep==='；')check(accept(parts.join(';')),'ascii');
    check(!accept(parts.slice(1).join(sep)),'missing');
    check(!accept(parts.concat(parts[0]).join(sep)),'extra');
    const turn=parts.slice(),i=parts.findIndex(s=>s!==parts[0]);
    if(i>0){
      [turn[i],turn[0]]=[turn[0],turn[i]];
      check(!accept(turn.join(sep)),'swapped');
    }
    check(gradeSmartFields(parts,parts,{subject}).correct,'fields');
    check(!gradeSmartFields(parts.slice(1),parts,{subject}).correct,'less-fields');
  }
  if(item.letters){
    const a=item.letters, options=json(q.options_json);
    const publicControl=/多选|多项|不定项/.test(q.question_type);
    check(publicControl||a.length===1,'multi-control');
    check(a.split('').every(k=>k.charCodeAt(0)>=65&&k.charCodeAt(0)<65+options.length),'range');
    check(accept(a),'choice');
    check(accept([...a].reverse().join('、')),'unordered');
    check(!accept(a.length>1?a.slice(1):a==='A'?'B':'A'),'other');
  }
  for(const [i,v] of examples.entries())check(accept(v),'valid-'+i);
  for(const [i,v] of negative.entries())check(!accept(v),'invalid-'+i);
  list.push({id,n:parts?.length||1,checks,failures,sha:createHash('sha256').update(JSON.stringify(q)).digest('hex')});
}
console.log(JSON.stringify({rows:list.length,tests:list.reduce((x,y)=>x+y.checks.length+y.failures.length,0),errors:list.filter(x=>x.failures.length).length,details:list,
  replay:globalThis[Symbol.for('qa.release')]?.()?.digests??null}));
