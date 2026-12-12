import { requireRoleStudent } from '../rbac-account-store.mjs';
import { enforceSceneScope } from '../scene-routing.mjs';
import { findManualNodeById } from '../manual-catalog.mjs';
import { addDaysIso } from '../art-sprint-engine.mjs';
import { gradeQbankAnswer, isQbankObjective, isArtFoundationQuestion } from '../qbank-practice.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { ensureEvidence, evidenceWrite, shanghaiDay, classifyEvidence } from './mastery-evidence.mjs';
import { ensureVariants, variantSummary, startCycle, optionalRows } from './variant-store.mjs';
import { guardLessonAnswers } from './lesson-answer-guard.mjs';
import { reviewedBankQuestion, countQuestion } from './reviewed-curriculum.mjs';

const fail=(status,message)=>{throw Object.assign(new Error(message),{status,code:'review_variant_invalid'});};
const parse=(s,fallback=[])=>{try{return JSON.parse(s||'null')??fallback;}catch{return fallback;}};
const normalized=q=>q.stem_text.normalize('NFKC').toLowerCase().replace(/[\s，。；、？！,.;?!]/gu,'');
const variant=(db,studentId,nodeId)=>db.prepare('SELECT * FROM student_variant_reviews WHERE student_id=? AND node_id=?').bind(studentId,nodeId).first();
const prompt=q=>({
  questionId:q.q_id,stem:q.stem_text,type:q.question_type,
  options:parse(q.options_json).map((opt,i)=>({
    key:String(opt?.key||String.fromCharCode(65+i)),label:String(typeof opt==='string'?opt:opt?.text||opt?.label||opt?.value||'')
  })),imageUrl:q.image_url||'',diagramSvg:q.diagram_svg||''
});

async function assigned(db,actor,studentId,node) {
  if (!node || actor?.role!=='teacher') fail(403,'请从所授学科的学员清单进入。');
  const account=await requireRoleStudent(db,actor,studentId,'teacher');
  const stage=account.lockedStage||account.stage||'senior';
  const scope=account.assignedSubjectKeys||enforceSceneScope(account,stage).allowedSubjects;
  if (node.stage!==(stage==='art_culture'?'senior':stage)||(scope&&!scope.includes(node.subjectKey))) fail(403,'不在当前授课范围内。');
  return account;
}

// The source and the learner's own written answer are joined by both node and
// submission. Older logs have no original text; never substitute a model answer.
export async function teacherVariant(db,actor,{studentId,nodeId,questionId},send=false,time=new Date().toISOString()) {
  const node=findManualNodeById(nodeId);
  await assigned(db,actor,studentId,node);
  const read=(sql,...args)=>optionalRows(()=>db.prepare(sql).bind(...args));
  const [logs,evidence,help,hotspots,cycles,legacy]=await Promise.all([
    read(`SELECT l.question_id,l.submission_id,l.created_at,l.is_correct,
      SUM(CASE WHEN l.is_correct=0 THEN 1 ELSE 0 END) OVER (PARTITION BY l.question_id) failures
      FROM user_question_logs l WHERE l.user_id=? AND l.node_id=? AND l.stage=? AND l.subject=?
      ORDER BY l.created_at DESC,l.rowid DESC LIMIT 100`,studentId,nodeId,node.stage,node.subjectKey),
    read(`SELECT source_id,items_json,recorded_at,kind FROM mastery_evidence WHERE student_id=? AND node_id=? AND subject_key=?
      ORDER BY recorded_at DESC LIMIT 80`,studentId,nodeId,node.subjectKey),
    read(`SELECT wrong_q_ids_json,reason_tags_json,note_text FROM teacher_help_requests
      WHERE student_id=? AND node_id=? AND subject_key=?`,studentId,nodeId,node.subjectKey),
    read(`SELECT session_id,title,followup_count,messages_json,updated_at FROM deeptutor_sessions
      WHERE user_id=? AND node_id=? AND subject_key=? AND stage=? AND is_stuck_hotspot=1
      ORDER BY followup_count DESC,updated_at DESC LIMIT 5`,studentId,nodeId,node.subjectKey,node.stage),
    read('SELECT * FROM student_variant_reviews WHERE student_id=? AND node_id=?',studentId,nodeId),
    read(`SELECT j.value raw FROM student_profiles p,json_each(p.workspace_state_json,'$.v2State.wrongBank') j
      WHERE p.student_id=? AND j.value->>'$.nodeId'=? LIMIT 40`,studentId,nodeId)
  ]);
  const cases=new Map();
  for (const row of logs) {
    if (!row.failures||row.is_correct!==0||cases.has(row.question_id)) continue;
    const submission=evidence.find(e=>e.source_id.startsWith('qb:'+row.submission_id+':'));
    const item=parse(submission?.items_json).find(q=>q.id===row.question_id);
    cases.set(row.question_id,{id:row.question_id,times:row.failures,given:item?.given,
      latest:row.created_at,proof:row.submission_id});
  }
  const revisions=new Map();
  for (const row of evidence) {
    const match=/^train:(.+):(\d+):([a-z]+)$/.exec(row.source_id);
    if(match) revisions.set(match[1],Math.max(revisions.get(match[1])||0,Number(match[2])));
  }
  for (const row of evidence) for (const item of parse(row.items_json)) {
    const match=/^train:(.+):(\d+):([a-z]+)$/.exec(row.source_id);
    if(match&&match[3]==='self'&&Number(match[2])<revisions.get(match[1]))continue;
    if (!item.id||!(item.correct===false||item.unsure||Number(item.score)<80)) continue;
    const old=cases.get(item.id);
    if (old && row.source_id.startsWith('qb:')) continue;
    const newer=!old || row.recorded_at>old.latest;
    const current=newer?{id:item.id,given:item.given,prompt:item.prompt,latest:row.recorded_at,proof:row.source_id}:old;
    cases.set(item.id,{...current,times:(old?.times||0)+1});
  }
  for (const record of legacy) {
    const q=parse(record.raw,{});
    if(!q.qId||cases.has(q.qId)||q.subjectKey&&node.subjectKey!==q.subjectKey) continue;
    cases.set(q.qId,{id:q.qId,given:q.picked||q.submitted||q.userAnswer||'',times:Number(q.wrongCount)||1,
      latest:q.updatedAt||q.addedAt,prompt:q.stem,proof:'old:'+q.qId});
  }
  for (const id of parse(help[0]?.wrong_q_ids_json)) if (typeof id==='string'&&!cases.has(id)) cases.set(id,{id,times:1});
  const ids=[...cases.keys()].slice(0,40);
  const rows=ids.length?await read(`SELECT q_id,stem_text,options_json,diagram_svg,image_url,question_type,answer_text,analysis_text
    FROM question_bank WHERE manual_node_id=? AND stage=? AND subject_key=? AND q_id IN (SELECT value FROM json_each(?))`,
    nodeId,node.stage,node.subjectKey,JSON.stringify(ids)):[];
  const byId=new Map(rows.map(q=>[q.q_id,reviewedBankQuestion(q)]));
  const items=ids.map(id=>{
    const q=byId.get(id),record=cases.get(id);
    return {questionId:id,given:record.given||'这次记录没有保留原答，需当面核对',times:record.times,
      latest:record.latest,available:!!q,...(q?{...prompt(q),answer:q.answer_text,analysis:q.analysis_text}:
        {stem:record.prompt||'旧版题面暂不可用'})};
  }).sort((a,b)=>b.times-a.times||String(b.latest).localeCompare(String(a.latest)));
  const frequent=hotspots.map(h=>({sessionId:h.session_id,title:h.title,count:h.followup_count,
    questions:parse(h.messages_json).filter(m=>!m.nodeId||m.nodeId===nodeId).slice(-3)
      .map(m=>String(m.studentPrompt||m.questionText||'').slice(0,200)).filter(Boolean)}));
  await assigned(db,actor,studentId,node);
  let current=cycles[0];
  if (send) {
    if(!actor.sessionAccount) fail(403,'请使用正式教师账号布置复测。');
    const record=cases.get(questionId);
    if (!record || !byId.get(questionId)) fail(409,'请选择本学员该考点的原错题。');
    await ensureVariants(db);
    await startCycle(db,{studentId,nodeId,stage:node.stage,subjectKey:node.subjectKey,sourceId:questionId,
      sourceEvent:current?.step===8&&current.needs_teacher?'repeat:'+current.cycle_id:record.proof||'help:'+questionId,
      teacher:actor.accountId,time,
      guard:{sql:'EXISTS(SELECT 1 FROM lesson_active_assignments WHERE student_id=? AND teacher_id=? AND subject=?)',
        args:[studentId,actor.accountId,node.subjectKey]}}).run();
    await assigned(db,actor,studentId,node);
    current=await variant(db,studentId,nodeId);
    if (!current) fail(409,'分配关系已更新，请重新选择学员。');
  }
  return {ok:true,topic:node.title,nodeId,items,frequent,reasons:parse(help[0]?.reason_tags_json),
    note:help[0]?.note_text||'',cycle:current?variantSummary(current,time):null,
    history:evidence.filter(r=>r.source_id.startsWith('cycle:')).slice(0,6).map(r=>({
      at:r.recorded_at,items:parse(r.items_json).map(i=>({questionId:i.id,given:i.given,correct:i.correct,unsure:i.unsure}))}))};
}

export async function teacherVariantTodos(db,actor,students) {
  if (!students.length||!actor.sessionAccount) return [];
  const rows=await optionalRows(()=>db.prepare(`SELECT v.* FROM student_variant_reviews v WHERE v.needs_teacher=1
    AND v.student_id IN (SELECT value FROM json_each(?)) AND EXISTS (
    SELECT 1 FROM lesson_active_assignments a WHERE a.student_id=v.student_id AND a.teacher_id=? AND a.subject=v.subject_key)
    ORDER BY v.updated_at DESC LIMIT 80`).bind(JSON.stringify(students.map(s=>s.studentId)),actor.accountId));
  return rows.map(row=>({...variantSummary(row),studentId:row.student_id,studentAlias:students.find(s=>s.studentId===row.student_id)?.studentAlias}));
}

const cols=`q.q_id,q.subject_key,q.stage,q.difficulty,q.manual_node_id,q.stem_text,q.question_type,q.options_json,
  q.answer_text,q.analysis_text,q.is_variant,q.variant_of_id,q.diagram_svg,q.image_url,
  CASE WHEN q.q_id GLOB 'manual_*' THEN q.math_study_json END math_study_json`;
async function selectBank(db,studentId,node,only) {
  const read=(sql,...args)=>optionalRows(()=>db.prepare(sql).bind(...args));
  const bind=[studentId,node.nodeId];
  const [bank,logs,blind,events,reserved,opened]=await Promise.all([
    db.prepare(`SELECT ${cols} FROM question_bank q WHERE q.manual_node_id=? AND q.stage=? AND q.subject_key=?
      AND ${QBANK_USABLE_SQL} AND q.review_status IN ('approved','verified') ORDER BY q.is_variant DESC,q.q_id LIMIT 250`)
      .bind(node.nodeId,node.stage,node.subjectKey).all(),
    read('SELECT DISTINCT question_id id FROM user_question_logs WHERE user_id=? AND node_id=?',...bind),
    read('SELECT DISTINCT j.value id FROM student_blind_attempts a,json_each(a.question_ids_json) j WHERE a.student_id=? AND a.node_id=?',...bind),
    read(`SELECT DISTINCT j.value->>'$.id' id FROM mastery_evidence a,json_each(a.items_json) j WHERE a.student_id=? AND a.node_id=?`,...bind),
    read(`SELECT DISTINCT j.value id FROM lesson_material_deliveries d,json_each(d.question_ids) j WHERE d.student_id=?`,studentId),
    read(`SELECT j.value id FROM student_blind_mastery b,json_each(b.question_ids_json) j WHERE b.student_id=? AND b.node_id=?
       UNION SELECT source_question_id id FROM student_blind_mastery WHERE student_id=? AND node_id=?`,...bind,...bind)
  ]);
  const seen=new Set([...logs,...blind,...events,...opened,...reserved].map(q=>q.id));
  const available=bank.results.filter(q=>q.q_id!==countQuestion&&(!only||isArtFoundationQuestion(q)));
  return {available,seen,blocked:new Set([...opened,...reserved].map(r=>r.id))};
}
function choose(bank,row) {
  const {available,seen,blocked}=bank;
  const source=available.find(q=>q.q_id===row.source_id);
  const family=source?.variant_of_id||row.source_id;
  const tested=new Set(available.filter(q=>seen.has(q.q_id)||q.q_id===row.source_id).map(normalized));
  const pool=available.filter(q=>q.q_id!==row.source_id&&!seen.has(q.q_id)&&isQbankObjective(q)&&
    !/听力|听材料|听说考试|listening/i.test(q.stem_text.slice(0,130)));
  const rank=q=>Number(q.variant_of_id===family)*8+Number(q.difficulty===source?.difficulty)*2+Number(q.question_type===source?.question_type);
  const list=[];
  for (const q of pool.sort((a,b)=>rank(b)-rank(a))) {
    const stem=normalized(q);
    if (!stem||tested.has(stem)) continue;
    tested.add(stem);
    list.push(q);
  }
  const selected=list.slice(0,2);
  if (selected.length<2) return null;
  if (row.step===7) {
    const extra=list.slice(2).sort((a,b)=>Number(a.question_type===selected[0].question_type)-Number(b.question_type===selected[0].question_type))[0]||
      (source&&!blocked.has(source.q_id)&&isQbankObjective(source)?source:null);
    if (!extra) return null;
    selected.splice(1,0,extra);
  }
  return selected.map(q=>q.q_id);
}
function validateEntries(ids,answers) {
  if (!Array.isArray(answers)||answers.length!==ids.length) fail(400,'请完成本次每一道题。');
  const map=new Map(answers.map(a=>[a?.questionId,a]));
  if (ids.some(id=>!map.has(id)||typeof map.get(id).answer!=='string'||!map.get(id).answer.trim()||map.get(id).answer.length>1500))
    fail(400,'有未完成或错位的作答，请逐题核对。');
  return ids.map(id=>({questionId:id,answer:map.get(id).answer.trim(),unsure:map.get(id).unsure===true}));
}
export async function variantSession(db,{studentId,node,body,artFoundationOnly=false,now=new Date().toISOString()}) {
  await ensureVariants(db);
  const {nodeId,stage,subjectKey}=node;
  const row=await variant(db,studentId,nodeId);
  if (!row||row.stage!==stage||row.subject_key!==subjectKey||row.cycle_id!==body.cycleId) fail(404,'找不到当前账号的这轮复测。');
  const today=shanghaiDay(now);
  const saved=parse(row.review_json,null);
  if (body.action==='variant-submit'&&saved?.id===body.packetId) {
    const again=validateEntries(saved.items.map(q=>q.id),body.answers);
    if (JSON.stringify(again)!==JSON.stringify(saved.answers)) fail(409,'本轮已交卷，不可更改首次提交的答案。');
    return {ok:true,review:saved,cycle:variantSummary(row,now)};
  }
  if (row.step===8||row.due_on>today) fail(409,'这轮复测尚未开放或已经完成。请按课表日期进入。');
  const bank=await selectBank(db,studentId,node,artFoundationOnly);
  let packet=parse(row.packet_json,null);
  if (!packet) {
    if (body.action!=='variant-open') fail(409,'请先打开复测。');
    const ids=choose(bank,row);
    if (!ids) {
      await db.prepare(`UPDATE student_variant_reviews SET needs_teacher=1,review_json=?,updated_at=?
        WHERE student_id=? AND node_id=? AND version=? AND packet_json IS NULL`)
        .bind(JSON.stringify({status:'新题不足，请老师补题',at:now}),now,studentId,nodeId,row.version).run();
      fail(409,'可用陌生题不足，已列入教师待办。不会用重做原题代替独立复测。');
    }
    await guardLessonAnswers(db,studentId,ids);
    packet={id:crypto.randomUUID(),ids,step:row.step};
    const write=await db.prepare(`UPDATE student_variant_reviews SET packet_json=?,version=version+1,updated_at=?
       WHERE student_id=? AND node_id=? AND version=? AND cycle_id=? AND step=? AND packet_json IS NULL`)
      .bind(JSON.stringify(packet),now,studentId,nodeId,row.version,row.cycle_id,row.step).run();
    if (!write.meta.changes) return variantSession(db,{studentId,node,body,artFoundationOnly,now});
  }
  const questions=packet.ids.map(id=>bank.available.find(q=>q.q_id===id));
  if (questions.some(q=>!q)) fail(409,'题目状态有变，请联系老师重新核查。');
  if (body.action==='variant-open') {
    return {ok:true,packetId:packet.id,step:packet.step,questions:questions.map(prompt)};
  }
  if (body.action!=='variant-submit'||body.packetId!==packet.id) fail(409,'试卷已更新，请回到复测清单。');
  const answers=validateEntries(packet.ids,body.answers);
  const items=questions.map((q,i)=>{
    const a=answers[i],grade=gradeQbankAnswer(q,a.answer);
    return {id:q.q_id,prompt:q.stem_text.slice(0,900),given:a.answer,unsure:a.unsure,correct:grade.pendingReview?null:grade.correct,
      novel:!bank.seen.has(q.q_id)&&q.q_id!==row.source_id};
  });
  const fresh=items.filter(i=>i.novel);
  const event={nodeId,stage,subjectKey,sourceId:'cycle:'+packet.id,kind:'independent',recordedAt:now,
    verifiedBy:'系统',sampleSize:fresh.length,numerator:fresh.filter(i=>i.correct===true).length,denominator:fresh.length,
    retestStatus:'delayed',source:'自动核验',items:fresh};
  const score=classifyEvidence(event);
  const passed=score.stable&&items.every(i=>i.correct===true&&!i.unsure);
  if (!passed&&score.stable) {
    event.items=items;
    event.sampleSize=event.denominator=items.length;
    event.numerator=items.filter(i=>i.correct).length;
  }
  const final=classifyEvidence(event);
  const review={id:packet.id,step:row.step,answers,items:items.map((item,i)=>({...item,answer:questions[i].answer_text,analysis:questions[i].analysis_text})),
    at:now,correct:items.filter(i=>i.correct).length,total:items.length,
    status:passed?'独立复测通过':'需要复讲，已进入教师待办',passed};
  const due=row.mix_on>today?row.mix_on:addDaysIso(today,1);
  await ensureEvidence(db);
  const commit=crypto.randomUUID();
  review.commit=commit;
  const statements=[
    db.prepare(`UPDATE student_variant_reviews SET step=?,due_on=?,packet_json=NULL,review_json=?,needs_teacher=?,version=version+1,updated_at=?
      WHERE student_id=? AND node_id=? AND cycle_id=? AND step=? AND json_extract(packet_json,'$.id')=?`)
      .bind(row.step===1?7:8,due,JSON.stringify(review),Number(!passed),now,studentId,nodeId,row.cycle_id,row.step,packet.id),
    evidenceWrite(db,studentId,[event],{sql:`EXISTS(SELECT 1 FROM student_variant_reviews WHERE student_id=? AND node_id=? AND review_json->>'$.commit'=?)`,
      args:[studentId,nodeId,commit]})
  ];
  if (passed||final.light==='red'||final.light==='yellow') statements.push(db.prepare(`INSERT INTO student_manual_progress
    (progress_id,student_id,node_id,light_status,is_passed,last_diagnosed_at,updated_at)
    SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM student_variant_reviews WHERE student_id=? AND node_id=? AND review_json->>'$.commit'=?)
    ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,is_passed=excluded.is_passed,
       last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at
    WHERE julianday(student_manual_progress.updated_at)<=julianday(excluded.updated_at)`)
    .bind(crypto.randomUUID(),studentId,nodeId,final.light,Number(passed),now,now,studentId,nodeId,commit));
  const [write]=await db.batch(statements);
  if (!write.meta.changes) {
    const replay=await variant(db,studentId,nodeId);
    if (parse(replay?.review_json,null)?.id===packet.id) return variantSession(db,{studentId,node,body,artFoundationOnly,now});
    fail(409,'复测状态已变化，请重新打开。');
  }
  return {ok:true,review,cycle:variantSummary({...row,due_on:due,packet_json:null,step:row.step===1?7:8,
    review_json:JSON.stringify(review),needs_teacher:Number(!passed)},now)};
}
