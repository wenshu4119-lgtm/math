/** Input is an array of after-images, never executable SQL. */
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
import {inspectMain,inspectHandout} from './scan.mjs';
import {gradeAnswerSmart,gradeSmartFields} from '../../public/shared/grade-answer-smart.mjs';
import {gradeQbankAnswer} from '../../qbank-practice.mjs';
import {hydrateBankQuestionFull} from '../../art-light-table.mjs';
import {computeTextHash,computeSemanticSignature,computeSimilarityScore,normalizeFullTextForHash} from '../../question-ingestor.mjs';
import {state,json,check,flatten,version,katexDigest} from './math-check.mjs';
import {isArtSprintQuestionUsable} from '../../question-quality-gate.mjs';
import {createHash} from 'node:crypto';
const {kind,rows,added=[],extra=false}=JSON.parse(readFileSync(0,'utf8'));
const issues=[],warnings=[],checks=[],hashes={},diff=[],bySubject={};
const handle=kind==='handouts',newIds=new Set(added);
const handoutService=handle?await(await import('./service-grade.mjs')).handoutScorer():null;
const db=new DatabaseSync(path.join(state,kind+'.sqlite'),{readOnly:true});
const assets=handle?new Set(db.prepare('SELECT id FROM senior_math_handout_assets').all().map(r=>r.id)):null;
const stats={inline:0,display:0,runs:0,inferred:0};
const displayed={rows:0,formulas:0,changed:0};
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
    // A Word symbol in an immutable source must stay byte-identical. Require
    // separate, rendered notation in the explanation for the reviewed cases.
    if(handle&&flag==='garbled'&&(/^jj-doc-(?:002|050)-q-(?:003|007|010|012|013|016|017|018|027|037|049|051|072)$/.test(id)||/^jj-doc-(004|052)-q-001$/.test(id)||/^jj-doc-(007|055)-q-006$/.test(id))){
      const original=db.prepare('SELECT stem_json,options_json FROM senior_math_handout_questions WHERE id=? AND run_id=?').get(id,q.run_id);
      const symbols=[...(q.stem_json+q.options_json).matchAll(/[\uF0DC\uF0DE]/gu)];
      const src={stem:json(q.stem_json),options:json(q.options_json)};
      const copy=check(JSON.parse(JSON.stringify(src).replace(/[\uF0DC\uF0DE]/gu,'⊊')));
      const authored=check({analysis:json(q.explanation_json),answer:json(q.answer_json)},{raw:true});
      const visible=flatten(json(q.explanation_json));
      if(original?.stem_json===q.stem_json&&original?.options_json===q.options_json&&symbols.length&&
         !copy.warns.length&&!copy.failures.length&&!authored.warns.length&&!authored.failures.length&&
         /\\subsetneq(?![a-zA-Z])/.test(visible)&&!s.formulas.some(f=>f.failures?.length)){
        warnings.push([id,'protectedWordSymbol',symbols.map(m=>'U+'+m[0].codePointAt(0).toString(16))]);
        checks.push('immutable original and explicit proper subset in explanation');
        continue;
      }
    }
    if(handle&&((flag==='wideOperator'&&/^jj-doc-(006|054)-q-012$/.test(id))||
        (flag==='inferredKaTeX'&&/^jj-doc-(007|055)-q-020$/.test(id)))){
      const orig=db.prepare('SELECT stem_json,options_json FROM senior_math_handout_questions WHERE id=? AND run_id=?').get(id,q.run_id);
      const all=s.formulas.flatMap(v=>[...v.warns,...v.failures]);
      const immutable=orig?.stem_json===q.stem_json&&orig?.options_json===q.options_json;
      const panel=flatten(json(q.explanation_json)).replace(/\s+/gu,'');
      const full=check({stem:json(q.stem_json),options:json(q.options_json)});
      const scores=check({answer:json(q.answer_json),analysis:json(q.explanation_json)},{raw:true});
      const reviewed=flag==='wideOperator'?
        all.length>0&&all.every(v=>v.at.startsWith('stem[')&&v.kind===flag&&v.part.includes('＜'))&&panel.includes('T(m-3)<M')&&panel.includes('x<2'):
        all.length===2&&all.every(v=>v.kind===flag&&/^stem\[(0|2)\]\.text#/.test(v.at))&&!full.warns.length&&
        panel.includes('(x-1)a^2+7ax+x^2+3x-4=0');
      if(immutable&&reviewed&&!full.failures.length&&!scores.failures.length&&!scores.warns.length){
        warnings.push([id,'protectedSourceNotation',flag]);
        checks.push('displayable protected original with corrected reading in solution');
        continue;
      }
    }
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
        test(id,handoutService.grade(q,[...key].reverse().join('')).correct,'service choice');
      }
      const allowed=keys.map(x=>[...x].sort().join(''));
      const wrong=JSON.parse(q.options_json).map(v=>v.label).find(k=>!allowed.includes(k));
      if(wrong)test(id,!handoutService.grade(q,wrong).correct,'reject different option');
      if(meta.mode==='alternatives'&&q.type==='single_choice'&&keys.length>1)test(id,!handoutService.grade(q,keys.join('')).correct,'one alternative only');
    }else if(Array.isArray(ref)&&meta.mode==='ordered'){
      test(id,gradeSmartFields(ref,ref,{subject:'math'}).correct,'ordered reference');
      test(id,!gradeSmartFields(ref.slice(1),ref,{subject:'math'}).correct,'blank omitted');
      test(id,handoutService.grade(q,ref.join('；')).correct&&!handoutService.grade(q,ref.slice(1)).correct,'service blank control');
      if(/^jj-doc-(002|050)-q-075$/.test(id)){
        for(const answer of ['0.25','1/4','\\frac{1}{4}'])
          test(id,gradeSmartFields(['a<0或a=1',answer],ref,{subject:'math'}).correct,'ordered equivalent');
        for(const wrong of [['a=1','0.25'],['a<0','1/4'],['1/4',ref[0]]])
          test(id,!gradeSmartFields(wrong,ref,{subject:'math'}).correct,'incomplete or reversed');
      }
    }
    continue;
  }
  hashes[id]={text_hash:computeTextHash(q.stem_text),semantic_sig:computeSemanticSignature(q.stem_text)};
  const shown=hydrateBankQuestionFull(q);
  if(q.diagram_svg?.trim()){
    // Check the actual display sanitizer. Anonymous previews deliberately omit diagramSvg.
    test(id,shown.diagramSvg===q.diagram_svg.trim(),'bank diagram passes unchanged');
    test(id,shown.diagramSvg.length<140000,'classroom and blind practice diagram limits');
    displayed.diagrams=(displayed.diagrams||0)+1;
  }
  const visible=check({stem:shown.stem,options:shown.options,answer:shown.answer,analysis:shown.analysis});
  displayed.rows++;displayed.formulas+=Object.values(visible.stats).reduce((a,b)=>a+b,0);
  if(shown.stem!==q.stem_text||shown.answer!==q.answer_text||shown.analysis!==q.analysis_text)displayed.changed++;
  test(id,!visible.failures.length&&!visible.warns.length,'display-render');
  if(visible.failures.length||visible.warns.length)issues.push([id,'after frontend cleanup',visible.failures[0]||visible.warns[0]]);
  if(q.subject_key==='en'){
    const top=JSON.parse(q.options_json);
    test(id,!top.some(v=>/^\s*\d{1,2}[.．]\s*[A-G](?=\s|$)/u.test(String(v))),'no answer list among public options');
    if(q.stem_text.includes('【多空作答】')){
      const fields=q.answer_text.split('；'),accept=v=>gradeQbankAnswer(q,v).correct;
      test(id,fields.length>1&&fields.every(s=>s.length&&!s.includes('/'))&&top.length===0,'one reference per prompted field');
      test(id,accept(fields.join(';'))&&accept(fields.join('；')),'English blanks');
      test(id,!accept(fields.slice(1).join('；'))&&!accept([...fields].reverse().join('；')),'English field order');
    }
    if(q.stem_text.includes('【整篇作答】')){
      const e=json(q.en_study_json),key=q.answer_text.split(/[;；]/u);
      const prompts=e?.questionAnalyses?.filter(z=>/^\d+$/.test(z.qNo));
      test(id,top.length===0&&/选择|填空/.test(q.question_type),'ordered text control');
      test(id,prompts?.length===key.length&&prompts.every((z,i)=>z.answer===key[i]&&Number(z.qNo)===Number(prompts[0].qNo)+i),'subquestion mapping');
      if(/七选五/u.test(q.question_type)){
        test(id,key.length===5&&new Set(key).size===5&&key.every(c=>/^[A-G]$/.test(c))&&e.optionsPool?.length===7&&new Set(e.optionsPool).size===7&&e.optionsPool.every(v=>typeof v==='string'&&v.trim().length>=3),'five of seven pool');
      }else{
        test(id,key.length>1&&key.every(c=>/^[A-D]$/.test(c))&&prompts?.every(z=>z.options?.length===4&&new Set(z.options).size===4&&z.options.every(v=>typeof v==='string'&&v.trim().length>=2)),'passage options');
      }
      const ok=v=>gradeQbankAnswer(q,v).correct;
      test(id,ok(key.join('；'))&&ok(key.join(';')),'ordered passage response');
      test(id,!ok(key.slice(1).join('；'))&&!ok(key.concat(key[0]).join('；')),'reject missing and extra items');
      const p=key.findIndex(c=>c!==key[0]);if(p>0){
        const alt=[...key];[alt[0],alt[p]]=[alt[p],alt[0]];
        test(id,!ok(alt.join('；')),'reject reordered passage');
      }
    }
  }
  if(q.subject_key==='hist'&&q.hist_study_json){
    const card=json(q.hist_study_json);
    if(card&&card.textbookTrace?.approxPage==='按主题检索'){
      const key=q.answer_text.trim();
      const checkText=card.thinkingSteps?.step3Options||'';
      test(id,checkText.includes(q.analysis_text.trim()),'history text synchronization');
      if(/^[A-H]+$/.test(key))test(id,checkText.startsWith('应选 '+key+'。'),'history answer synchronization');
      test(id,card.timeline?.length&&card.timeline.every(v=>v.year&&v.event&&v.significance),'history dated evidence');
      test(id,!card.textbookTrace.quote&&!!card.textbookTrace.lesson,'no attributed quote without a source');
    }
  }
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
  if(q.question_type==='填空'&&['math','phys','bio','chem'].includes(q.subject_key)&&/[;；]/.test(q.answer_text)){
    const fields=q.answer_text.split(/[;；]/).map(x=>x.trim());
    if(fields.length>1&&fields.every(f=>f&&f.length<=60)){
      test(id,gradeQbankAnswer(q,fields.join(';')).correct,'ordered semicolon');
      test(id,gradeQbankAnswer(q,fields.join('；')).correct,'ordered Chinese semicolon');
      test(id,!gradeQbankAnswer(q,fields.slice(1).join('；')).correct,'reject fewer blanks');
      test(id,!gradeQbankAnswer(q,fields.concat(fields[0]).join('；')).correct,'reject extra blank');
      if(subjectIsIon(q)){
        const ascii=fields.join(';').replace(/[₀-₉]/gu,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c))
          .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])/gu,(_,n,s)=>'^'+[...n].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')+(s==='⁺'?'+':'-'));
        test(id,gradeQbankAnswer(q,ascii).correct,'ionic keyboard notation');
        test(id,!gradeQbankAnswer(q,ascii.replace(/\^(\d*)([+-])/u,(_,n,s)=>'^'+n+(s==='+'?'-':'+'))).correct,'opposite charge');
      }
      if(fields.length===new Set(fields).size)test(id,!gradeQbankAnswer(q,fields.reverse().join('；')).correct,'reject reversed blanks');
    }
  }
  if(q.question_type==='填空'&&q.subject_key==='math'&&!/[;；]/.test(q.answer_text)&&q.answer_text.length<=90){
    const value=q.answer_text.trim().replace(/\$/gu,'').trim();
    test(id,gradeQbankAnswer(q,value).correct,'typed single math field');
    test(id,!gradeQbankAnswer(q,'').correct,'reject empty single math field');
    const asRatio=value.match(/^\\frac\s*\{([+-]?\d+)\}\s*\{([+-]?\d+)\}$/u);
    if(asRatio&&Number(asRatio[2])!==0){
      test(id,gradeQbankAnswer(q,asRatio[1]+'/'+asRatio[2]).correct,'written fraction');
      test(id,!gradeQbankAnswer(q,(Number(asRatio[1])+1)+'/'+asRatio[2]).correct,'wrong numerator');
    }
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
function subjectIsIon(q){return q.subject_key==='chem'&&q.stem_text.includes('离子电荷前输入')&&/[⁺⁻]/u.test(q.answer_text)}
const graders=Object.fromEntries(['public/shared/grade-answer-smart.mjs','public/shared/smart-grade-science.mjs','frontend/services/junior-math-answer.js'].map(n=>[n,createHash('sha256').update(readFileSync(n)).digest('hex')]));
if(handoutService)displayed.handoutEvaluatorSha256=handoutService.digest;
const replay=globalThis[Symbol.for('qa.release')]?.();
console.log(JSON.stringify({ok:issues.length===0,version,katexDigest,graders:replay?.digests??graders,graderSource:replay?.origins,rows:rows.length,subjects:bySubject,stats,displayed,gradeTests:checks.length,issues,warnings,hashes,diff}));
