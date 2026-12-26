import {mathChoices,validateMath,variantMode} from './math-catalog.mjs';
import {check,text,timeAt} from '../cockpit-phase2/base.mjs';
import {TRAINING} from '../art-training-calendar.mjs';

const subjectCode=s=>({phys:'physics',chem:'chemistry',bio:'biology'})[s]??s;
const courseOf={recite:'100d',foundation:'120d',review:'mistake'};
const prefix={recite:'card:',foundation:'base:',review:'mistake:',assignment:'bank:'};

// Only original question identities are returned to the client. Quiz stems,
// solutions, and drafts remain behind the existing execution-page guards.
export async function choices(c,{sid,subject,source,dayIndex,q='',caseId,taskId,slotId,matchMode='same',offset=0}) {
  c.allow('teacher');
  await c.scope(sid,subject);
  if(subject==='math'&&slotId&&!caseId){
    check(await c.one("SELECT 1 FROM cockpit_slot WHERE slot_id=? AND subject='math' AND paper='math-v1'",slotId),422,'INVALID_SLOT');
    return mathChoices(c,{sid,slotId,source,matchMode,q,offset});
  }
  if(caseId)check(source==='assignment',422,'INVALID_SOURCE');
  const day=Number(dayIndex??1);
  check(Number.isInteger(day)&&day>=1&&day<=120,422,'INVALID_DAY');
  let rows;
  if(source==='recite') {
    rows=day<=100 ? await c.all(`SELECT item_id id,chapter label FROM art_100d_items
      WHERE subject_key=? AND day_index=? ORDER BY sequence LIMIT 100`,subject,day):
      await c.all(`SELECT i.item_id id,i.chapter label FROM art_100d_review_items r JOIN art_100d_items i USING(item_id)
        WHERE r.student_id=? AND r.subject_key=? AND r.day_index=? ORDER BY r.sequence LIMIT 100`,sid,subject,day);
  } else if(source==='foundation') {
    rows=await c.all(`SELECT question_id id,module label FROM ${TRAINING}
      WHERE subject_key=? AND training_day=? ORDER BY sequence LIMIT 100`,subjectCode(subject),day);
  } else if(source==='review') {
    rows=await c.all(`SELECT id,source label FROM art_mistakes
      WHERE student_id=? AND subject=? AND streak<2 AND pending_answer IS NULL
      AND max(last_on,coalesce(checked_on,''))<? ORDER BY last_on,id LIMIT 100`,sid,subject,c.config.today);
  } else {
    check(source==='assignment',422,'INVALID_SOURCE');
    let node=null,exclude=null;
    if(caseId){
      const t=await c.task(taskId,true);
      check(t.student_id===sid && t.subject===subject,403,'SCOPE_DENIED');
      const row=await c.one('SELECT wrong_key k FROM cockpit_correction WHERE task_id=? AND case_id=?',taskId,caseId);
      check(row,404,'CORRECTION_NOT_FOUND');
      const original=t.material_id&&t.track==='system'?
        JSON.parse((await c.one('SELECT rules_json FROM cockpit_material_meta WHERE material_id=?',t.material_id)).rules_json)
          .find(r=>r.key===row.k):await liveCatalog.question(c,t,row.k);
      check(original?.topic,422,'INVALID_VARIANT');
      node=original.topic;
      exclude=original.originalKey??row.k;
      if(subject==='math'&&t.slot_id){
        check(!slotId||slotId===t.slot_id,422,'INVALID_SLOT');
        const mode=await variantMode(c,t);
        if(!mode)return [];
        return mathChoices(c,{sid,slotId:t.slot_id,source,matchMode:mode,q,node,exclude,caseId,offset});
      }
    }
    rows=await c.all(`SELECT q_id id,substr(stem_text,1,120) label FROM question_bank
      WHERE stage='senior' AND subject_key=? AND review_status IN ('approved','verified')
      AND (? IS NULL OR (manual_node_id=? AND 'bank:'||q_id<>?
        AND NOT EXISTS(SELECT 1 FROM cockpit_variant WHERE case_id=? AND question_key='bank:'||q_id)))
      AND length(trim(stem_text))>0 AND instr(stem_text,?)>0 ORDER BY q_id LIMIT 80`,
      subject,node,node,exclude,caseId??null,q.slice(0,60));
  }
  return rows.map((r,i)=>({key:prefix[source]+r.id,label:(i+1)+' · '+(r.label||r.id)}));
}

async function load(c,sid,subject,keys,source) {
  const kind=courseOf[source]??'bank';
  const mark=prefix[source]??prefix.assignment;
  check(keys.every(k=>text(k)&&k.startsWith(mark)&&k.length>mark.length),422,'INVALID_QUESTION');
  const ids=JSON.stringify(keys.map(k=>k.slice(mark.length)));
  let rows;
  if(kind==='100d') rows=await c.all(`SELECT item_id id,chapter topic FROM art_100d_items
    WHERE subject_key=? AND item_id IN (SELECT value FROM json_each(?))`,subject,ids);
  if(kind==='120d') rows=await c.all(`SELECT question_id id,module topic FROM art_120d_questions
    WHERE subject_key=? AND question_id IN (SELECT value FROM json_each(?))`,subjectCode(subject),ids);
  if(kind==='mistake') rows=await c.all(`SELECT cast(id AS TEXT) id,kind topic,version,item,streak,pending_answer IS NOT NULL pending
    FROM art_mistakes WHERE student_id=? AND subject=? AND id IN (SELECT value FROM json_each(?))`,sid,subject,ids);
  if(kind==='bank') rows=await c.all(`SELECT q_id id,manual_node_id topic,stem_text prompt,options_json options
    FROM question_bank WHERE stage='senior' AND subject_key=? AND review_status IN ('approved','verified')
      AND q_id IN (SELECT value FROM json_each(?))`,subject,ids);
  check(rows?.length===keys.length,422,'INVALID_QUESTION');
  return rows.map(row=>({...row,subject,key:mark+row.id,topic:row.topic||mark+row.id}));
}

export const liveCatalog={
  validateMath,
  async validate(c,sid,subject,keys,source) {
    const list=await load(c,sid,subject,keys,source);
    if(source==='review')check(list.every(x=>x.streak<2&&!x.pending),422,'REVIEW_UNAVAILABLE');
    return list;
  },
  async question(c,t,key) {
    const source=key.startsWith('bank:')?'assignment':t.source;
    const [row]=await load(c,t.student_id,t.subject,[key],source);
    if (source==='review' && row.topic==='qbank') {
      const [original]=await load(c,t.student_id,t.subject,['bank:'+row.item],'assignment');
      return {...original,key,originalKey:original.key};
    }
    if(['review','foundation','recite'].includes(source)) {
      const type=source==='review'?row.topic:courseOf[source];
      const tag=await c.one(`SELECT json_extract(node_ids_json,'$[0]') node FROM art_subject_question_tags
        WHERE approved=1 AND subject_key=? AND source_type=? AND item_id=?`,t.subject,type,row.item??row.id);
      row.topic=tag?.node??row.topic;
    }
    return row;
  },
  async prompts(c,t) {
    if(t.track!=='teacher') return [];
    const keys=JSON.parse(t.item_keys);
    const rows=await load(c,t.student_id,t.subject,keys,'assignment');
    return keys.map(k=>{const r=rows.find(x=>x.key===k);return {key:k,prompt:r.prompt,options:JSON.parse(r.options||'[]')};});
  },
  verify:verifyEvidence
};

async function quizResults(c,t,items,refs) {
  const course=t.source==='recite'?'100d':'120d';
  const keys=items.map(i=>i.item_key.slice(prefix[t.source].length));
  const query=table=>`SELECT a.attempt_id ref,a.course,a.progress_version version,
    CAST(strftime('%s',a.submitted_at) AS INTEGER) finished,i.value->>'$.id' item,
    i.value->>'$.correct' ok,i.value->>'$.cardStatus' status,i.value->>'$.statusSource' mode,
    i.value->>'$.selfChecked' checked,i.value->>'$.needsSelfCheck' pending,
    i.value->>'$.graded' graded,i.value->>'$.carriedForward' carried,
    a.result_json->>'$.checkRevision' revision,a.result_json->>'$.attemptId' recordedId,
    a.result_json->>'$.queueOnly' queueOnly
    FROM ${table} a JOIN json_each(a.result_json,'$.items') i ON 1=1
    WHERE a.student_id=? AND a.subject_key=? AND a.course=? AND a.state='submitted'
      AND CAST(strftime('%s',a.submitted_at) AS INTEGER) BETWEEN ? AND ?
      AND i.value->>'$.id' IN (SELECT value FROM json_each(?))
      AND EXISTS(SELECT 1 FROM json_each(a.item_ids_json) k WHERE k.value=i.value->>'$.id')
      AND (? IS NULL OR a.attempt_id IN (SELECT value FROM json_each(?)))
    ORDER BY finished DESC,a.progress_version DESC`;
  const since=Math.max(timeAt(t.day),t.updated_at);
  const read=(table,which)=>c.all(query(table),t.student_id,subjectCode(t.subject),which,since,c.now,
    JSON.stringify(keys),refs,refs);
  const rows=await read('art_quiz_attempts',course);
  if(course==='100d')rows.push(...await read('art_100d_review_attempts','100d-review'));
  return keys.map((id,i)=>{
    const r=rows.filter(a=>a.item===id&&!a.carried&&!a.queueOnly).sort((a,b)=>b.finished-a.finished)[0];
    check(r && (!r.recordedId||r.recordedId===r.ref) && !r.pending && r.graded!==0 &&
      [0,1].includes(r.ok) && (r.mode!=='self'||r.checked===1),422,'EVIDENCE_INCOMPLETE');
    const outcome=r.ok===1&&(!r.status||r.status==='passed')?'passed':r.status==='partial'?'partial':'failed';
    return {key:items[i].item_key,ref:r.course+':'+r.ref,version:String(r.version)+':'+(r.revision??0),
      finished:r.finished,outcome,mode:r.mode==='self'?'self':'rule'};
  });
}

async function verifyEvidence(c,t,items,b) {
  check(!('answers' in b || 'answer' in b || 'result' in b),422,'SERVER_VERDICT_ONLY');
  const refs=b.attemptRefs;
  check(refs==null || (Array.isArray(refs)&&refs.every(text)&&refs.length<=100),422,'INVALID_REFERENCES');
  if(t.source!=='review') return quizResults(c,t,items,refs?JSON.stringify(refs):null);
  const checks=await c.all(`SELECT k.mistake_id,k.version,k.day,k.correct FROM art_mistake_checks k
    JOIN art_mistakes m ON m.id=k.mistake_id AND m.student_id=k.student_id
    WHERE k.student_id=? AND m.subject=? AND k.day BETWEEN ? AND ? AND k.version+1=m.version
      AND m.pending_answer IS NULL AND m.checked_on=k.day
      AND k.mistake_id IN (SELECT value FROM json_each(?))`,t.student_id,t.subject,t.day,c.config.today,
    JSON.stringify(items.map(i=>i.item_key.slice(8))));
  return items.map(i=>{
    const k=checks.find(r=>'mistake:'+r.mistake_id===i.item_key);
    check(k && i.source_version!=null && k.version>=Number(i.source_version),422,'EVIDENCE_INCOMPLETE');
    // The original ledger stores only a day. Use server sync time conservatively.
    return {key:i.item_key,ref:'check:'+t.student_id+':'+k.mistake_id+':'+k.version,
      version:String(k.version),finished:c.now,outcome:k.correct?'passed':'failed',mode:'closed'};
  });
}
