import {taskMode} from '../cockpit-live/task-note.mjs';
import {matchesScoringItems,variantMode} from '../cockpit-live/math-catalog.mjs';
import {mathRule} from '../cockpit-live/math-slot-map.mjs';
import {mathLayout} from '../cockpit-live/map.mjs';
import {check,text,uuid} from './base.mjs';

const normalize=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
// Both first grades and correction closure use the stored task and the
// current catalog, never the requested matchMode or a submitted question list.
async function scoreSlot(c,t,closure=false){
  if(!c.live||!t.slot_id)return null;
  const slot=await c.one(`SELECT paper,topic,skill,points,section,question_no,part,tier FROM cockpit_slot
    WHERE slot_id=? AND subject=?`,t.slot_id,t.subject);
  if(t.subject!=='math'){
    check(slot,409,'INVALID_SLOT');
    return slot;
  }
  const rule=mathRule(t.slot_id),expected=mathLayout.find(w=>w.slot_id===t.slot_id);
  if(!slot||!rule||rule.blocked||!expected||taskMode(t)!=='same'||
    (t.material_id&&t.track==='system')||!['paper','topic','skill','points','section','question_no','part','tier'].every(k=>slot[k]===expected[k]))return null;
  const keys=JSON.parse(t.item_keys);
  if(keys.length!==t.qty||!await matchesScoringItems(c,t,keys))return null;
  if(closure){
    const variants=await c.all(`SELECT DISTINCT v.question_key k FROM cockpit_variant v
      JOIN cockpit_correction x USING(case_id) WHERE x.task_id=?`,t.task_id);
    if(!await matchesScoringItems(c,t,variants.map(v=>v.k),'assignment'))return null;
  }
  return slot;
}
async function scoreEvent(c,t,receipt,light,ratio=0) {
  const s=await scoreSlot(c,t);
  if(!s)return;
  const standard=light==='green'?s.points:light==='red'?0:s.section==='written'?Math.floor(s.points/2):
    s.section==='multi'&&ratio>=0.85?3:Math.min(2,s.points);
  c.change(`INSERT INTO cockpit_score_event(student_id,slot_id,action,evidence_key,basis_version,light,
    standard,expected,actor_id,occurred_at,recorded_at,event_key)
    SELECT ?,?,'evidence',?,coalesce(max(basis_version),0)+1,?,?,?,?,?,?,?
    FROM cockpit_score_event WHERE student_id=? AND slot_id=?`,t.student_id,t.slot_id,receipt,light,
    standard,standard,c.id,c.now,c.now,'task:'+receipt,t.student_id,t.slot_id);
}
function passes(q,answer) {
  const actual=normalize(answer);
  if (!actual) return false;
  return actual===normalize(q.answer) || (q.points?.length>0 &&
    q.points.every(p=>normalize(p) && actual.includes(normalize(p))));
}
async function original(c,t,key) {
  if (t.material_id && t.track==='system') {
    const {rules_json}=await c.one('SELECT rules_json FROM cockpit_material_meta WHERE material_id=?',t.material_id);
    const item=JSON.parse(rules_json).find(x=>x.key===key);
    check(item,422,'CARD_RULE_REQUIRED');
    return item;
  }
  return c.live?c.live.question(c,t,key):c.question(key,t.subject);
}
function recordErrors(c,id,keys) {
  if (!keys.length) return;
  c.queue(`INSERT INTO cockpit_correction(case_id,task_id,wrong_key,red_at)
    SELECT lower(hex(randomblob(16))),?,value,? FROM json_each(?) WHERE 1
    ON CONFLICT(task_id,wrong_key) DO NOTHING`,id,c.now,JSON.stringify(keys));
}
function corrected(c,id,keys,receipt) {
  c.queue(`UPDATE cockpit_correction SET corrected_at=?,correction_ref=?
    WHERE task_id=? AND wrong_key IN (SELECT value FROM json_each(?)) AND corrected_at IS NULL`,
    c.now,receipt,id,JSON.stringify(keys));
}

export async function submit(c,id,b) {
  c.allow('student');
  const t=await c.task(id,true);
  check(t.state==='released' && t.day<=c.config.today,409,'TASK_NOT_OPEN');
  const round=b.round??1,receipt=uuid();
  check(Number.isInteger(round)&&round>=1,422,'INVALID_ROUND');
  check(['light','grade','autoLight','submittedAt','correctQty','corrected'].every(k=>!(k in b)),422,'SERVER_VERDICT_ONLY');
  if (t.track==='teacher') {
    check(text(b.answer) && b.answer.length<=12000,422,'ANSWER_REQUIRED');
    c.change(`INSERT INTO cockpit_submission(task_id,round_no,receipt,submitted_at,answer_json)
      VALUES(?,?,?,?,?)`,id,round,receipt,c.now,JSON.stringify({answer:b.answer}));
    return {receipt,round,state:'pending_grade',light:null,onTime:c.now<=t.due_at};
  }
  const items=await c.all('SELECT * FROM cockpit_evidence WHERE task_id=? AND round_no=1',id);
  check(items.length===t.qty,422,'EVIDENCE_INCOMPLETE');
  if(c.live && !t.material_id) {
    const proofs=await c.live.verify(c,t,items,b);
    const used=await c.one(`SELECT 1 FROM cockpit_evidence e JOIN json_each(?) j
      ON e.result_key=j.value->>'$.ref' AND e.item_key=j.value->>'$.key'
      WHERE e.provider=? LIMIT 1`,JSON.stringify(proofs),items[0].provider);
    check(!used,409,'EVIDENCE_ALREADY_USED');
    const finished=Math.max(...proofs.map(p=>p.finished));
    const previous=await c.one('SELECT max(submitted_at) last FROM cockpit_submission WHERE task_id=?',id);
    check(round===1 || (previous.last!=null && proofs.every(p=>p.finished>=previous.last)),409,'STALE_EVIDENCE');
    if(round>1) {
      c.queue(`INSERT INTO cockpit_evidence(task_id,provider,item_key,round_no,slot_id)
        SELECT task_id,provider,item_key,?,slot_id FROM cockpit_evidence WHERE task_id=? AND round_no=1`,round,id);
      c.assertSQL('changes()=?',t.qty);
    }
    c.queue(`UPDATE cockpit_evidence SET result_key=j.value->>'$.ref',mode=j.value->>'$.mode',
      finished_at=j.value->>'$.finished',outcome=j.value->>'$.outcome',source_version=j.value->>'$.version'
      FROM json_each(?) j WHERE task_id=? AND round_no=? AND outcome IS NULL AND item_key=j.value->>'$.key'`,
      JSON.stringify(proofs),id,round);
    c.assertSQL('changes()=?',t.qty);
    const right=proofs.filter(p=>p.outcome==='passed').map(p=>p.key);
    const correct=right.length;
    const light=correct*10>=9*t.qty?'green':correct*10>=8*t.qty?'yellow':'red';
    if(round>1)corrected(c,id,right,receipt);
    recordErrors(c,id,proofs.filter(p=>p.outcome!=='passed').map(p=>p.key));
    c.change(`INSERT INTO cockpit_submission(task_id,round_no,receipt,submitted_at,auto_light,correct_qty,total_qty)
      VALUES(?,?,?,?,?,?,?)`,id,round,receipt,finished,light,correct,t.qty);
    if(round===1)await scoreEvent(c,t,receipt,light,correct/t.qty);
    return {receipt,round,state:'completed',light,correct,total:t.qty,onTime:finished<=t.due_at};
  }
  check(b.answers && typeof b.answers==='object',422,'EVIDENCE_INCOMPLETE');
  const cards=t.material_id?new Map(JSON.parse((await c.one(
    'SELECT rules_json FROM cockpit_material_meta WHERE material_id=?',t.material_id)).rules_json).map(q=>[q.key,q])):null;
  const right=[],wrong=[];
  for(const {item_key:key} of items) {
    check(Object.hasOwn(b.answers,key)&&typeof b.answers[key]==='string',422,'EVIDENCE_INCOMPLETE');
    const q=cards?cards.get(key):c.question(key,t.subject);
    check(q,422,'CARD_RULE_REQUIRED');
    (passes(q,b.answers[key])?right:wrong).push(key);
  }
  const correct=right.length;
  if(round>1) {
    c.queue(`INSERT INTO cockpit_evidence(task_id,provider,item_key,round_no,slot_id)
      SELECT task_id,provider,item_key,?,slot_id FROM cockpit_evidence WHERE task_id=? AND round_no=1`,round,id);
    c.assertSQL('changes()=?',t.qty);
    corrected(c,id,right,receipt);
  }
  c.queue(`UPDATE cockpit_evidence SET result_key=?,mode='rule',finished_at=?,
    outcome=CASE WHEN item_key IN (SELECT value FROM json_each(?)) THEN 'passed' ELSE 'failed' END
    WHERE task_id=? AND round_no=? AND outcome IS NULL`,receipt,c.now,JSON.stringify(right),id,round);
  c.assertSQL('changes()=?',t.qty);
  recordErrors(c,id,wrong);
  const light=correct*10>=9*t.qty?'green':correct*10>=8*t.qty?'yellow':'red';
  c.change(`INSERT INTO cockpit_submission(task_id,round_no,receipt,submitted_at,auto_light,correct_qty,total_qty)
    VALUES(?,?,?,?,?,?,?)`,id,round,receipt,c.now,light,correct,t.qty);
  if(round===1)await scoreEvent(c,t,receipt,light,correct/t.qty);
  return {receipt,round,state:'completed',light,correct,total:t.qty,onTime:c.now<=t.due_at};
}

export async function grade(c,id,b) {
  c.allow('teacher');
  const t=await c.task(id,true);
  check(t.track==='teacher',409,'TRACK_MISMATCH');
  const {round,receipt,light,wrongKeys=[]}=b;
  check(Number.isInteger(round)&&text(receipt)&&['green','yellow','red'].includes(light),422,'INVALID_GRADE');
  check(await c.one('SELECT 1 FROM cockpit_submission WHERE task_id=? AND round_no=? AND receipt=?',id,round,receipt),
    409,'STALE_VERSION');
  const keys=JSON.parse(t.item_keys);
  const red=round===1 && light==='red';
  check(Array.isArray(wrongKeys)&&wrongKeys.every(k=>keys.includes(k)) &&
    new Set(wrongKeys).size===wrongKeys.length && (red?wrongKeys.length>0:!wrongKeys.length),422,'INVALID_WRONG_KEYS');
  c.change(`INSERT INTO cockpit_grade(task_id,round_no,grader_id,light,feedback,graded_at,red_count)
    VALUES(?,?,?,?,?,?,?)`,id,round,c.id,light,b.feedback??null,c.now,wrongKeys.length);
  if (red) recordErrors(c,id,wrongKeys);
  if(round===1)await scoreEvent(c,t,receipt,light);
  if (round>1 && light==='green') corrected(c,id,keys,receipt);
  return {state:'graded',light,round};
}

export async function corrections(c,id) {
  await c.task(id);
  const cases=await c.all(`SELECT v.*,c.corrected_at FROM cockpit_v_correction v JOIN cockpit_correction c USING(case_id)
    WHERE v.task_id=? ORDER BY v.wrong_key`,id);
  const variants=await c.all(`SELECT v.case_id,v.question_key questionKey,v.source,v.light,v.result_ref resultRef,
    v.submitted_at submittedAt,v.completed_at completedAt,v.answer_text answer
    FROM cockpit_variant v JOIN cockpit_correction x USING(case_id) WHERE x.task_id=? ORDER BY v.question_key`,id);
  if(c.live)for(const v of variants){
    const task=await c.task(id);
    const q=await c.live.question(c,task,v.questionKey);
    v.prompt=q.prompt;
    v.options=JSON.parse(q.options||'[]');
  }
  return cases.map(r=>({
    caseId:r.case_id,wrongKey:r.wrong_key,correctedAt:r.corrected_at,expectedQty:r.expected_qty,
    greens:r.greens,closed:Boolean(r.closed),
    variants:variants.filter(v=>v.case_id===r.case_id).map(({case_id,...v})=>v)
  }));
}

async function lookup(c,id,caseId) {
  const t=await c.task(id,true);
  const error=await c.one('SELECT * FROM cockpit_correction WHERE task_id=? AND case_id=?',id,caseId);
  check(error,404,'CORRECTION_NOT_FOUND');
  check(error.corrected_at!=null,409,'CORRECTION_INCOMPLETE');
  return {t,error};
}

// Site allocations are an internal operation, never selected by the caller's JSON.
export async function assignVariants(c,id,caseId,b,site=false) {
  c.allow(site?'site':'teacher');
  check(!('source' in b),422,'SERVER_VERDICT_ONLY');
  const {t,error}=await lookup(c,id,caseId),keys=b.questionRefs;
  const orig=await original(c,t,error.wrong_key);
  check(Array.isArray(keys)&&keys.length>0 && new Set(keys).size===keys.length,422,'INVALID_VARIANT');
  if(c.live&&t.subject==='math'&&t.slot_id){
    check(keys.every(k=>text(k)&&k.startsWith('bank:')),422,'INVALID_VARIANT');
    const mode=await variantMode(c,t);
    check(mode,422,'INVALID_VARIANT');
    await c.live.validateMath(c,t.student_id,t.slot_id,'assignment',keys,mode);
  }
  for (const key of keys) {
    const q=c.live?await c.live.question(c,t,key):c.question(key,t.subject);
    check((!c.live||key.startsWith('bank:')) && q.topic===orig.topic && key!==orig.key && key!==orig.originalKey && (!site || text(q.answer)),422,'INVALID_VARIANT');
  }
  c.queue(`INSERT INTO cockpit_variant(case_id,question_key,source,assigned_at)
    SELECT ?,value,?,? FROM json_each(?)`,caseId,site?'site':'teacher',c.now,JSON.stringify(keys));
  c.assertSQL('changes()=?',keys.length);
  c.change('UPDATE cockpit_correction SET expected_qty=expected_qty+? WHERE case_id=?',keys.length,caseId);
  return {assigned:keys.length};
}

export async function variantResult(c,id,caseId,b,grading) {
  c.allow(grading?'teacher':'student');
  const {t,error}=await lookup(c,id,caseId);
  check(text(b.questionKey),422,'INVALID_QUESTION');
  const q=c.live?await c.live.question(c,t,b.questionKey):c.question(b.questionKey,t.subject);
  const v=await c.one('SELECT * FROM cockpit_variant WHERE case_id=? AND question_key=?',caseId,q.key);
  check(v,404,'VARIANT_NOT_ASSIGNED');
  check(c.now>error.corrected_at && c.now>=v.assigned_at,409,'STALE_EVIDENCE');
  let light,answer,receipt,submitted;
  if (grading) {
    check(v.source==='teacher',409,'TRACK_MISMATCH');
    check(v.result_ref && v.result_ref===b.receipt && v.light===null,409,'STALE_VERSION');
    check(['green','yellow','red'].includes(b.light),422,'INVALID_GRADE');
    ({answer_text:answer,result_ref:receipt,submitted_at:submitted}=v);
    light=b.light;
  } else {
    check(text(b.answer) && b.answer.length<=12000 && !('light' in b) && !('completedAt' in b),422,'INVALID_ANSWER');
    check(!v.result_ref || ['yellow','red'].includes(v.light),409,'TASK_LOCKED');
    answer=b.answer;
    submitted=c.now;
    receipt=uuid();
    light=v.source==='site'?(passes(q,answer)?'green':'red'):null;
  }
  const history=JSON.parse(v.history_json);
  history.push({receipt,light,at:c.now,actor:c.id});
  c.change(`UPDATE cockpit_variant SET light=?,answer_text=?,submitted_at=?,result_ref=?,completed_at=?,history_json=?
    WHERE case_id=? AND question_key=?`,light,answer,submitted,receipt,submitted,JSON.stringify(history),caseId,q.key);
  if(light==='green'&&await scoreSlot(c,t,true)) {
    c.queue(`INSERT INTO cockpit_score_event(student_id,slot_id,action,evidence_key,basis_version,light,
      standard,expected,actor_id,occurred_at,recorded_at,event_key)
      SELECT ?,s.slot_id,'evidence',?,(SELECT coalesce(max(basis_version),0)+1 FROM cockpit_score_event
        WHERE student_id=? AND slot_id=s.slot_id),'green',s.points,s.points,?,?,?,?
      FROM cockpit_slot s WHERE s.slot_id=? AND NOT EXISTS
        (SELECT 1 FROM cockpit_v_correction WHERE task_id=? AND closed=0)`,t.student_id,receipt,t.student_id,
      c.id,c.now,c.now,'correction:'+receipt,t.slot_id,id);
  }
  return {receipt,light};
}
