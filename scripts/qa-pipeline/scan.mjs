/** Offline, read-only scan of the content-only D1 snapshots. */
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {check,flatten,version,katexDigest,state,json,mainFields,hFields,imageIds,figPattern} from './math-check.mjs';
import {gradeAnswerSmart,gradeSmartFields} from '../../public/shared/grade-answer-smart.mjs';
export const golden=['jj-doc-001-q-001','jj-doc-017-q-003','jj-doc-108-q-004','jj-doc-210-q-002','jj-doc-293-q-002','jj-doc-335-q-003'];
export const hidden=new Set(['invalid_listening','invalid_incomplete','discarded','rejected']);
function dbOpen(kind){return new DatabaseSync(path.join(state,kind+'.sqlite'),{readOnly:true})}
const obj=()=>({rows:0,stats:{inline:0,display:0,runs:0,inferred:0},totals:{},issues:[],formulas:[],grading:{},review:{}});
const compact=x=>String(x??'').replace(/\s+/gu,'');
const blank=x=>!compact(flatten(x))||['空','无','null','undefined','[]','{}','暂无答案','暂无解析','待补充','待完善'].includes(compact(flatten(x)));
function tag(o,k,v=1){o[k]=(o[k]??0)+v}
function math(o,id,fields,flags,raw=false){
  const {stats,failures,warns}=check(fields,{raw,stem:fields.stem});
  for(const [k,v] of Object.entries(stats))tag(o.stats,k,v);
  if(failures.length||warns.length){
    o.formulas.push({id,failures,warns});
    for(const x of [...failures,...warns])flags.add(x.kind);
  }
}
function save(o,id,flags,extra={}){
  o.rows++;
  if(!flags.size)return;
  for(const f of flags)tag(o.totals,f);
  o.issues.push({id,...extra,flags:[...flags]});
}
const rawAnswers=/【(?:答案|解答|分析|考点|详解|试题|解析)】|第\d+页（共\d+页）/u;
export function common(fields,choice,noImage){
  const {stem,options,answer,analysis}=fields;
  const flags=new Set();
  if(blank(stem))flags.add('missingStem');
  if(blank(answer))flags.add('missingAnswer');
  const key=compact(flatten(answer));
  if(/^(?:(?:答案|证明|解答|过程)?(?:见|参见|详见)(?:详解|解析|解答|分析|下文|下图)|(?:答案)?略|略见解析|见上)[。.]?$/u.test(key))flags.add('referenceOnly');
  if(rawAnswers.test(key))flags.add('answerContainsSolution');
  if(choice){
    if(!Array.isArray(options)||options.length<4)flags.add('shortChoice');
    if(Array.isArray(options)&&options.some(x=>blank(x)||/^[A-H][.．、:]?$/u.test(compact(flatten(x)))))flags.add('emptyOption');
  }
  if(blank(analysis)) flags.add('missingAnalysis');
  else if([...compact(flatten(analysis))].length<20)flags.add('shortAnalysis');
  if(noImage&&figPattern.test(flatten(stem)))flags.add('figureCue');
  return flags;
}
function grade(o,fields,flags,type,subject,meta={}){
  const {answer,options,stem}=fields;
  const letters=Array.isArray(answer)?answer.map(flatten).join(''):String(answer??'');
  const clean=letters.normalize('NFKC').trim().toUpperCase().replace(/[\s、,，;；/]/gu,'');
  const choice=/^(?:单选|选择题?|多选题?|single_choice|multiple_choice)$/.test(type);
  if(choice&&Array.isArray(options)){
    if(Array.isArray(answer)&&meta.mode==='alternatives'){
      const opts={choice:true,subject,questionType:type,maxChoice:options.at(-1)?.label??'Z'};
      tag(o.grading,'alternativeChoice');
      for(const a of answer){
        const key=a?.answer??a;
        const flipped=[...key].reverse().join('、');
        if(!answer.some(v=>gradeAnswerSmart(flipped,v?.answer??v,opts).correct))flags.add('choiceGradeMismatch');
      }
      return;
    }
    if(/^[A-H]+$/.test(clean)){
      if([...clean].some(v=>v.charCodeAt(0)-65>=options.length))flags.add('answerOutsideOptions');
      if(clean.length>1){
        tag(o.grading,'multi');
        const opts={choice:true,subject,questionType:type,maxChoice:String.fromCharCode(64+options.length)};
        const key=Array.isArray(answer)?letters:answer;
        if(!gradeAnswerSmart([...clean].reverse().join('、'),key,opts).correct||gradeAnswerSmart(clean.slice(1),key,opts).correct)flags.add('choiceGradeMismatch');
        if(!/多选|multiple/.test(type))flags.add('multiAsSingle');
      }
    }else flags.add('choiceNonLetter');
  }
  if(/填空|blank/i.test(type)){
    if((flatten(stem).match(/_{2,}|＿{2,}|（\s*）|[(]\s+[)]/gu)||[]).length>1){
      tag(o.grading,'multipleBlanks');
      if(!Array.isArray(answer)&&!meta.mode)flags.add('multipleBlanksScalar');
    }
    if(Array.isArray(answer)&&meta.mode!=='alternatives'){
      tag(o.grading,'fields');
      if(!gradeSmartFields(answer.map(x=>x?.answer??x),answer,{subject,questionType:type}).correct)flags.add('fieldsGradeMismatch');
    }
    if(subject==='math'&&/^[+-]?\d+\/[1-9]\d*$/.test(letters)){
      const [a,b]=letters.split('/').map(Number);
      if(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&Number.isInteger(a/b*1e5)){
        tag(o.grading,'rational');
        if(!gradeAnswerSmart(String(a/b),answer,{subject,questionType:type}).correct)flags.add('rationalGradeMismatch');
      }
    }
  }
}
export function inspectMain(q,o=obj()){
  const fields=mainFields(q),id=q.q_id;
  const flags=common(fields,/^(?:单选|选择题?|多选题?)$/.test(q.question_type),!compact(q.image_url)&&!/<svg(?:\s|>)/iu.test([q.diagram_svg,q.stem_text,q.options_json].join(''))&&!/<img\b|!\[.*?\]\(/u.test(q.stem_text));
  if(flags.has('figureCue')&&/<svg\b/i.test(fields.math_study_json?.dim5_standardSolution?.diagramSvg||''))flags.delete('figureCue');
  if(!Array.isArray(fields.options))flags.add('invalidOptionsJSON');
  if(q.question_type==='七选五'&&fields.options?.length<7)flags.add('shortSeven');
  if(compact(q.diagram_svg)&&!/<svg\b/i.test(q.diagram_svg))flags.add('nonSvgDiagram');
  math(o,id,fields,flags);
  grade(o,fields,flags,q.question_type,q.subject_key);
  tag(o.review,q.review_status);
  save(o,id,flags,{stage:q.stage,subject:q.subject_key,type:q.question_type,status:q.review_status});
  return o;
}
export function inspectHandout(q,assets,o=obj()){
  const fields=hFields(q),id=q.id;
  for(const [k,v] of Object.entries(fields))if(v==null&&k!=='answer')throw Error('Invalid JSON '+id+' '+k);
  const refs=imageIds(fields);
  const flags=common(fields,q.type.endsWith('_choice'),!imageIds([fields.stem,fields.options]).length);
  if(refs.some(v=>!assets.has(v)))flags.add('missingAsset');
  if(!Array.isArray(fields.analysis)||fields.analysis.length!==4||fields.analysis.some(p=>blank(p.runs)))flags.add('incompletePanels');
  math(o,id,fields,flags,true);
  grade(o,fields,flags,q.type,'math',json(q.grading_json,{}));
  save(o,id,flags,{type:q.type});
  return o;
}
function main(){
  const db=dbOpen('main'),o=obj();
  for(const q of db.prepare('SELECT * FROM question_bank ORDER BY q_id').iterate())inspectMain(q,o);
  const aux={};
  for(const [name,idField,cols] of [
    ['knowledge_base','kb_id','title plain_definition textbook_ref formula_or_template trap_comparison'],
    ['knowledge_textbook_lesson_guides','section_id','lesson_json'],
    ['art_120d_questions','question_id','stem options answer analysis detail_analysis_json'],
    ['art_120d_explanations','question_id','detail_analysis_json'],
    ['art_100d_items','item_id','teacher_recite_content student_test_content answers'],
    ['art_mock_paper_questions','question_id','stem choices_json answer_json explanation']
  ]){
    const s=aux[name]=obj();
    for(const row of db.prepare('SELECT * FROM '+name).iterate()){
      const fields=Object.fromEntries(cols.split(' ').map(k=>[k,json(row[k],row[k])]));
      const id=(row.paper_id?row.paper_id+'/':'')+row[idField];
      let flags=new Set();
      if(name==='art_120d_questions'||name==='art_mock_paper_questions'){
        const options=fields.options??fields.choices_json;
        const images=json(row.images??row.images_json,[]);
        flags=common({stem:fields.stem,options,answer:fields.answer??fields.answer_json,analysis:fields.analysis??fields.explanation},!!options?.length,!images?.length);
      }
      math(s,id,fields,flags);
      save(s,id,flags);
    }
    console.log(name, s.rows,s.totals);
  }
  db.close();
  return {...o,aux};
}
function handouts(){
  const db=dbOpen('handouts'),o=obj();
  const active=db.prepare("SELECT * FROM senior_math_handout_runs WHERE status='published' ORDER BY published_at DESC,id DESC LIMIT 1").get();
  const docs=db.prepare("SELECT * FROM senior_math_handout_documents WHERE run_id=? ORDER BY ordinal").all(active.id);
  const assets=db.prepare("SELECT * FROM senior_math_handout_assets WHERE run_id=? ORDER BY id").all(active.id);
  const aset=new Set(assets.map(a=>a.id));
  const links=new Set(),protectedDigest=createHash('sha256'),pairIssues=[],lectures=[];
  protectedDigest.update(JSON.stringify([docs,assets]));
  let count=0,perSource=0,used=0;
  const role=(doc,k)=>doc.title.includes(k);
  const ask=db.prepare('SELECT * FROM senior_math_handout_questions WHERE run_id=? AND document_id=? ORDER BY ordinal,id');
  for(const td of docs.filter(q=>role(q,'教师版'))){
    const pair=docs.filter(q=>role(q,'学生版')&&td.teacher_source===q.teacher_source&&td.student_source===q.student_source);
    if(pair.length!==1)throw Error('Ambiguous pair '+td.id);
    const sd=pair[0],teacher=ask.all(active.id,td.id),student=ask.all(active.id,sd.id);
    if(teacher.length!==student.length)throw Error('Pair size mismatch '+td.id);
    const entry={book:td.chapter.match(/（(.+?)）/)?.[1]??td.chapter,order:td.ordinal,title:td.title.split('（教师版）')[0],teacher:td.id,student:sd.id,questions:[]};
    for(const [i,t] of teacher.entries()){
      const s=student[i];
      if(s.ordinal!==t.ordinal||i&&teacher[i-1].ordinal===t.ordinal)throw Error('Unmatched ordinal '+t.id);
      const differences=['type','stem_json','options_json','answer_json','explanation_json','grading_json'].filter(f=>t[f]!==s[f]);
      if(differences.length)pairIssues.push({id:t.id,peer:s.id,differences});
      for(const q of [t,s]){
        const ids=imageIds(hFields(q));
        if(q===t){perSource+=ids.length;if(ids.length)used++}
        count+=ids.length;
        for(const id of ids)links.add(id);
        protectedDigest.update(JSON.stringify([q.run_id,q.id,q.document_id,q.ordinal,q.stem_json,q.options_json,ids]));
        inspectHandout(q,aset,o);
      }
      entry.questions.push({id:t.id,peer:s.id,ordinal:t.ordinal,golden:golden.includes(t.id)});
    }
    lectures.push(entry);
  }
  db.close();
  if(lectures.length*2!==docs.length||o.rows!==active.expected_questions||golden.some(id=>!lectures.some(l=>l.questions.some(q=>q.id===id))))throw Error('Unexpected published inventory');
  return {...o,run:active.id,assets:{mappings:aset.size,uniqueUsed:links.size,perSource,recordReferences:count,sourcesWithImages:used,missing:[...links].filter(id=>!aset.has(id)),protectedDigest:protectedDigest.digest('hex')},pairIssues,lectures};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  for(const kind of process.argv.slice(2)){
    if(!['main','handouts'].includes(kind))throw Error('Unknown DB');
    const result=(kind==='main'?main:handouts)();
    const file=path.join(state,kind+'-scan.json');
    fs.writeFileSync(file+'.tmp',JSON.stringify({version,katexDigest,scanned:new Date().toISOString(),...result}));
    fs.renameSync(file+'.tmp',file);
    console.log(kind,result.rows,result.stats,result.totals,result.assets,result.pairIssues?.length);
  }
}
