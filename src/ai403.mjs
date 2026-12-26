import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { isQbankObjective, gradeQbankAnswer } from '../qbank-practice.mjs';

const sprint = '/api/v1/art-sprint/';
const tutor = '/api/v1/deeptutor';
export const restricted = new Set([
  '/api/verify-handwriting', '/api/paper/analyze', '/api/v1/papers/analyze',
  sprint+'recitation/verify-item', sprint+'light-table/clear-nodes', '/api/v1/ai/stream',
  ...['english','history','politics'].flatMap(s => ['/api/','/api/v1/'].map(p => p+s+'/enrich-question')),
  '/api/v1/exams/assemble-ai', '/api/v1/vision/ocr', tutor+'/ocr', tutor+'/ask'
]);
// A14 has a separate guard immediately after the static lookup.
export const cutoff = '/api/v1/ai/cutoff-lookup';
export const submissions = new Map(['tasks/grade','mocks/grade','mocks/external-record','yesterday-hub/verify-question']
  .map((path,i) => [sprint+path, 'B0'+(i+1)]));

export async function checkAction(request, env, url, services) {
  const path = url.pathname;
  if (request.method !== 'POST' || !(restricted.has(path) || submissions.has(path) || path === cutoff)) return;
  const { cookieSession, resolveAccessIdentity, reply, sameOrigin } = services;
  // Do not bootstrap learning tables or consume trial quota for a denial.
  const session = cookieSession(request, env.DB, { readOnly:true });
  const actor = await (session === undefined ? resolveAccessIdentity(request,env,url) : session);
  if (!actor?.role) return reply({error:'login_required'},401);
  if (!sameOrigin(request,url)) return reply({error:'origin_not_allowed'},403);
  if (actor.role === 'admin' && !actor.shared && !actor.trial) return;
  if (path === cutoff) return;
  if (submissions.has(path) && actor.role === 'student' && actor.studentId && !actor.shared && !actor.trial) return;
  // No subject/service entitlement ledger before migration 107. Membership alone never qualifies.
  return reply({error:'role_not_allowed',message:'当前账号没有此操作权限。可保留原作答，改用键入或提交待核。'},403);
}

const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))), x=>x.toString(16).padStart(2,'0')).join('');
const list = text => { const a=JSON.parse(text || '[]'); return Array.isArray(a) ? a : []; };
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const verdict = row => row && ['approved','passed','verified','officialScore','finalScore','gradeStatus',
  'autoLight','clearNodes','self_report_approve','approvedBy','action','totalScore','official','verifiedAt','gradedAt'].some(k=>Object.hasOwn(row,k));
const text = value => typeof value === 'string' ? value.trim() : '';
const mark = value => ['right','wrong'].includes(value) ? value : null;

// Recheck objective answers for review only. Neither the suggestion nor a self-mark is a grade.
function attempt(q, answer, selfMark) {
  let suggested = null;
  if (answer && q && (q.answer_text || q.answer) && isQbankObjective(q)) {
    const result = gradeQbankAnswer(q,answer);
    if (!result.pendingReview && typeof result.correct === 'boolean') suggested = result.correct;
  }
  return {answer,selfMark,suggested};
}

export async function submitPending(db, owner, kind, body, reply, checkSubject) {
  const bad = () => reply({error:'invalid_submission',message:'请核对题目和原始作答。'},400);
  const missing = () => reply({error:'submission_not_found'},404);
  const conflict = () => reply({error:'submission_conflict',message:'已提交或题单已更新，请刷新后核对。'},409);
  const denied = () => reply({error:'approval_forbidden'},403);
  if (!owner) return denied();
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad();
  if (verdict(body) || (body.updateLightTable === true && kind !== 'B02')) return denied();
  if (['studentId','student_id','guestId','userId'].some(k=>body[k] != null && body[k] !== owner)) return missing();
  const get = (sql,...args) => db.prepare(sql).bind(...args).first();
  const today = defaultTodayShanghaiIso();
  let profileId = text(body.profileId);
  let ref, snapshot, payload;
  let guard='1', params=[];
  if (kind === 'B01' || kind === 'B02') {
    const task = kind === 'B01';
    const id = text(task ? body.taskId : body.mockId);
    if (!id) return bad();
    const table = task ? 'art_daily_tasks' : 'art_mock_exams';
    const key = task ? 'task_id' : 'mock_id';
    const field = task ? 'question_ids_json' : 'questions_json';
    const row = await get('SELECT t.* FROM '+table+' t JOIN art_student_profiles p USING(profile_id) WHERE t.'+key+'=? AND p.student_id=?',id,owner);
    if (!row || (profileId && profileId !== row.profile_id)) return missing();
    profileId=row.profile_id;
    const questions=list(row[field]);
    const ids=task ? questions : questions.map(q=>q.qId);
    if (row.graded_at || ['graded','cancelled','void'].includes(row.status) || !ids.length || ids.some(x=>!text(x)) || new Set(ids).size!==ids.length ||
        (task && !['study','remedy'].includes(row.task_kind)) ||
        (task && row.task_date > today) || (!task && (row.exam_mode !== 'stage_internal' || row.scheduled_date>today)) ||
        (body.questionIds !== undefined && !same(body.questionIds,ids)) ||
        (task && !body.questionIds) || (body.updatedAt && body.updatedAt !== row.updated_at)) return conflict();
    ref=id;
    snapshot=await hash([id,row[field],task ? row.task_packet_json : null]);
    guard='EXISTS(SELECT 1 FROM '+table+' WHERE '+key+'=? AND profile_id=p.profile_id AND '+field+'=? AND graded_at IS NULL AND updated_at=?)';
    params=[id,row[field],row.updated_at];
    if (task && body.mode==='online' && !Array.isArray(body.answers)) return bad();
    const printed=task && (body.mode==='print' || body.answers===undefined);
    const raw=task ? body.answers : body.grading;
    const wrong=body.wrongQIds ?? [];
    if (!Array.isArray(wrong) || wrong.some(q=>!ids.includes(q))) return bad();
    if (printed && !Array.isArray(body.wrongQIds)) return bad();
    if (!printed && (!Array.isArray(raw) || raw.some(x=>!x || !ids.includes(x.qId)) ||
        new Set(raw.map(x=>x.qId)).size!==ids.length || raw.length!==ids.length)) return conflict();
    const packet=task ? JSON.parse(row.task_packet_json || '{}') : null;
    // One bank lookup for the entire task. A paper snapshot always takes precedence.
    const bank=new Map();
    if (task && (!printed || checkSubject)) {
      const rows=await db.prepare(`SELECT q_id,subject_key,question_type,stem_text,answer_text,options_json,
        manual_node_id,math_study_json FROM question_bank WHERE review_status='approved'
        AND q_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all();
      for (const q of rows.results) bank.set(q.q_id,q);
    }
    const answers=[];
    for (const [i,qId] of ids.entries()) {
      const item=printed ? {} : raw.find(x=>x.qId===qId);
      if (verdict(item)) return denied();
      const value=item.answer ?? item.picked ?? '';
      if (typeof value!=='string' || value.length>4000) return bad();
      const self=printed ? (wrong.includes(qId)?'wrong':null) : mark(item.selfMark) ??
        (typeof item.correct==='boolean' ? (item.correct?'right':'wrong') : null);
      if (!printed && !value.trim() && !self) return bad();
      const q=task ? packet?.customQuestions?.find(x=>x.qId===qId) || bank.get(qId) : questions[i];
      if (checkSubject) checkSubject(q?.subjectKey || q?.subject_key || '');
      answers.push({qId,...attempt(q,value,self)});
    }
    payload={mode:printed?'print':'online',answers};
  } else if (kind==='B03') {
    const title=text(body.examTitle), date=text(body.examDate);
    const scores=Object.entries(body.subjectScores || {}).sort(([a],[b])=>a.localeCompare(b));
    if (scores.some(([,v])=>verdict(v))) return denied();
    if (!profileId || !title || title.length>160 || !/^\d{4}-\d\d-\d\d$/.test(date) || date>today ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date ||
        !scores.length || scores.some(([s,v])=>!/^[a-z_]{1,24}$/.test(s) || !Number.isFinite(v?.score) ||
          !Number.isFinite(v?.maxScore) || v.score<0 || v.score>v.maxScore || v.maxScore<=0 || v.maxScore>750)) return bad();
    if (checkSubject) for (const [subject] of scores) checkSubject(subject);
    ref=[date,title,scores.map(([s])=>s)];
    payload={title,date,reported:scores.map(([subject,{score,maxScore}])=>({subject,score,maxScore})),notes:text(body.notes).slice(0,2000)};
  } else if (kind==='B04') {
    const src=text(body.sourceTaskId), now=text(body.todayTaskId), qId=text(body.qId);
    if (!profileId || !src || !now || !qId || body.selectAll || body.qIds || !mark(body.status)) return bad();
    if (body.todayDate && body.todayDate!==today) return conflict();
    const pair = `FROM art_daily_tasks s JOIN art_daily_tasks t USING(profile_id)
      WHERE s.profile_id=p.profile_id AND s.task_id=? AND t.task_id=? AND t.task_date=?
      AND s.task_date<t.task_date AND s.task_kind IN ('study','remedy') AND t.task_kind IN ('study','remedy')
      AND s.day_index=(SELECT max(day_index) FROM art_daily_tasks WHERE profile_id=p.profile_id
        AND day_index<t.day_index AND task_kind IN ('study','remedy'))
      AND EXISTS (SELECT 1 FROM json_each(s.question_ids_json) WHERE value=?)`;
    params=[src,now,today,qId];
    guard='EXISTS (SELECT 1 '+pair+')';
    const source=await get('SELECT d.task_packet_json FROM art_student_profiles p JOIN art_daily_tasks d USING(profile_id) WHERE p.profile_id=? AND p.student_id=? AND d.task_id=? AND '+guard,profileId,owner,src,...params);
    if (!source) return missing();
    if (checkSubject) {
      const custom=JSON.parse(source.task_packet_json || '{}')?.customQuestions?.find(q=>q.qId===qId);
      const q=custom || await get("SELECT subject_key FROM question_bank WHERE q_id=? AND review_status='approved'",qId);
      checkSubject(q?.subjectKey || q?.subject_key || '');
    }
    ref=[src,now,today,qId];
    if (body.answer != null && (typeof body.answer!=='string' || body.answer.length>4000)) return bad();
    payload={selfMark:body.status,answer:body.answer ?? ''};
  } else return bad();

  // Pending-only namespace in the existing notes store, isolated from generic CRUD and scoring.
  const id='sprint_pending_'+await hash([owner,profileId,kind,ref,snapshot]);
  const content=JSON.stringify({kind,profileId,ref,snapshot,state:'pending',payload});
  const result=await db.prepare(`INSERT INTO student_study_notes
    (id,student_id,subject,source_question_id,note_type,title,content_json)
    SELECT ?,p.student_id,'sprint_pending',?,'sprint_pending','冲刺提交待核',?
    FROM art_student_profiles p WHERE p.profile_id=? AND p.student_id=? AND p.is_demo=0 AND ${guard}
    ON CONFLICT(id) DO NOTHING`).bind(id,kind,content,profileId,owner,...params).run();
  const duplicate=!result.meta?.changes;
  if (duplicate) {
    const prior=await get(`SELECT content_json FROM student_study_notes WHERE id=? AND student_id=? AND note_type='sprint_pending'`,id,owner);
    if (!prior) return missing();
    if (prior.content_json!==content) return conflict();
  }
  return reply({ok:true,pendingReview:true,receipt:id,duplicate,message:'本人提交已保存，等待人工复核，未计分、未改灯。'},202);
}

