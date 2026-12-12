/** Input is an array of after-images, never executable SQL. */
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
import {inspectMain,inspectHandout} from './scan.mjs';
import {gradeAnswerSmart,gradeSmartFields} from '../../public/shared/grade-answer-smart.mjs';
import {gradeQbankAnswer} from '../../qbank-practice.mjs';
import {computeTextHash,computeSemanticSignature,computeSimilarityScore,normalizeFullTextForHash} from '../../question-ingestor.mjs';
import {state,json,check,flatten,version,katexDigest} from './math-check.mjs';
import {isArtSprintQuestionUsable} from '../../question-quality-gate.mjs';
import {createHash} from 'node:crypto';
const {kind,rows,added=[],extra=false}=JSON.parse(readFileSync(0,'utf8'));
const issues=[],warnings=[],checks=[],hashes={},diff=[],bySubject={};
const handle=kind==='handouts',newIds=new Set(added);
const db=new DatabaseSync(path.join(state,kind+'.sqlite'),{readOnly:true});
const assets=handle?new Set(db.prepare('SELECT id FROM senior_math_handout_assets').all().map(r=>r.id)):null;
const stats={inline:0,display:0,runs:0,inferred:0};
const fatal=new Set('missingStem missingAnswer shortAnalysis missingAnalysis shortChoice emptyOption invalidOptionsJSON KaTeX inferredKaTeX unbalancedDollar wideOperator garbled incompletePanels missingAsset answerOutsideOptions choiceGradeMismatch fieldsGradeMismatch rationalGradeMismatch'.split(' '));
function test(id,condition,label){if(!condition)issues.push([id,label]);else checks.push(label)}
const opts={choice:true,maxChoice:'D',subject:'math'};
test('gradeAnswerSmart',gradeAnswerSmart('C、A','AC',opts).correct,'unordered');
test('gradeAnswerSmart',!gradeAnswerSmart('A','AC',opts).correct,'missing choice');
test('gradeAnswerSmart',!gradeAnswerSmart('ABC','AC',opts).correct,'extra choice');
test('gradeAnswerSmart',gradeAnswerSmart('0.5','1/2',{subject:'math'}).correct,'decimal');
test('gradeAnswerSmart',gradeAnswerSmart('1/2','0.5',{subject:'math'}).correct,'fraction');
test('gradeAnswerSmart',!gradeAnswerSmart('0.51','1/2',{subject:'math'}).correct,'nearby');
test('gradeSmartFields',gradeSmartFields(['2','0.5'],['2','1/2'],{subject:'math'}).correct,'ordered');
test('gradeSmartFields',!gradeSmartFields(['0.5','2'],['2','1/2'],{subject:'math'}).correct,'reversed fields');
test('gradeSmartFields',!gradeSmartFields(['2'],['2','1/2'],{subject:'math'}).correct,'missing field');
const mainId=q=>q.q_id;
let pool=[];
if(newIds.size)pool=db.prepare('SELECT q_id,stage,subject_key,stem_text,text_hash FROM question_bank').all().map(r=>({...r,norm:normalizeFullTextForHash(r.stem_text)}));
for(const q of rows){
  const id=q.q_id||q.id;
  if(extra){
    const result=check(q.fields);
    if(q.fields.detail_analysis_json){
      const {validateArt120dDetail}=await import('../../src/art-120d-explanations.mjs');
      test(id,validateArt120dDetail(q.fields.detail_analysis_json).ok,'four-part art explanation');
    }
    for(const [k,v] of Object.entries(result.stats))stats[k]+=v;
    if(result.failures.length||result.warns.length)issues.push([id,result.failures,result.warns]);
    continue;
  }
  const s=handle?inspectHandout(q,assets):inspectMain(q);
  for(const [k,v] of Object.entries(s.stats))stats[k]+=v;
  for(const flag of s.issues[0]?.flags||[]){
    if(fatal.has(flag))issues.push([id,flag,s.formulas[0]?.failures?.[0]||s.formulas[0]?.warns?.[0]||'']);
    else warnings.push([id,flag]);
  }
  bySubject[q.subject_key??'math']=(bySubject[q.subject_key??'math']??0)+1;
  if(handle){
    const panels=JSON.parse(q.explanation_json);
    const titles=['关联公式与核心知识点','破题思维引导','零基础分步推导','易错点与避坑提醒'];
    test(id,panels.length===4&&panels.every((p,i)=>p.title.includes(titles[i])&&flatten(p.runs).replace(/\s+/g,'').length>=[15,18,35,15][i]),'four panels');
    const ref=JSON.parse(q.answer_json),meta=JSON.parse(q.grading_json);
    if(q.type.endsWith('_choice')){
      const keys=meta.mode==='alternatives'?ref:[Array.isArray(ref)?ref.join(''):ref];
      const opt={...opts,maxChoice:JSON.parse(q.options_json).at(-1).label};
      for(const key of keys){
        test(id,/^[A-H]+$/.test(key)&&gradeAnswerSmart([...key].reverse().join(''),key,opt).correct,'choice');
        test(id,!keys.some(k=>gradeAnswerSmart('Z',k,opt).correct),'reject wrong');
      }
    }else if(Array.isArray(ref)&&meta.mode==='ordered'){
      test(id,gradeSmartFields(ref,ref,{subject:'math'}).correct,'ordered reference');
    }
    continue;
  }
  hashes[id]={text_hash:computeTextHash(q.stem_text),semantic_sig:computeSemanticSignature(q.stem_text)};
  const choice=/^(多选|单选|选择题?|多选题)$/.test(q.question_type);
  if(choice){
    const labels=JSON.parse(q.options_json);
    const key=q.answer_text.trim();
    test(id,/^[A-H]+$/.test(key)&&new Set(key).size===key.length,'choice answer');
    test(id,labels.length>=4&&labels.every((v,i)=>typeof v==='string'&&v.trim().length&&(!/^[A-H][.．、]/.test(v)||v.trim()[0]===String.fromCharCode(65+i))),'choice order');
    test(id,new Set(labels.map(v=>String(v).replace(/^\s*[A-H][.．、\s]+/,'').trim())).size===labels.length,'distinct choices');
    test(id,gradeQbankAnswer(q,[...key].reverse().join('')).correct,'qbank positive');
    test(id,!gradeQbankAnswer(q,key.length>1?key.slice(1):key==='A'?'B':'A').correct,'qbank negative');
    if(key.length>1)test(id,/多选|多项/.test(q.question_type),'multiple control');
  }
  if(q.question_type==='完形填空'){
    const prompts=json(q.en_study_json)?.questionAnalyses;
    test(id,prompts?.length>0&&prompts.every(x=>x.options?.length===4&&/^[A-D]$/.test(x.answer)&&x.options.every(v=>typeof v==='string'&&v.trim().length>2)),'cloze groups');
    test(id,prompts.map(x=>x.answer).join('')===q.answer_text.replace(/[^A-D]/g,''),'cloze key');
  }
  if(newIds.has(id)){
    const key=hashes[id].text_hash;
    const norm=normalizeFullTextForHash(q.stem_text);
    let score=0,hit='';
    for(const old of pool){
      if(old.q_id===id)continue;
      const ratio=Math.min(norm.length,old.norm.length)/Math.max(norm.length,old.norm.length);
      if(ratio<0.45&&old.text_hash!==key)continue;
      // Exact hash includes all subjects. Full-text similarity uses the project's original definition.
      const val=old.text_hash===key?1:computeSimilarityScore(old.stem_text,q.stem_text);
      if(val>score){score=val;hit=old.q_id}
      if(score>=0.85)break;
    }
    diff.push({id,hit,score});
    test(id,score<0.85,'near duplicate '+hit+' '+score);
    if(q.stage==='senior'&&['cn','math','en','hist','geo','politics'].includes(q.subject_key))test(id,isArtSprintQuestionUsable(q),'art suitability');
    pool.push({...q,text_hash:key,norm});
  }
}
db.close();
const graders=Object.fromEntries(['public/shared/grade-answer-smart.mjs','public/shared/smart-grade-science.mjs','frontend/services/junior-math-answer.js'].map(n=>[n,createHash('sha256').update(readFileSync(n)).digest('hex')]));
console.log(JSON.stringify({ok:issues.length===0,version,katexDigest,graders,rows:rows.length,subjects:bySubject,stats,gradeTests:checks.length,issues,warnings,hashes,diff}));
