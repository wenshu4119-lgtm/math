import { guardLessonAnswers } from './lesson-answer-guard.mjs';
import { ensureVariants, practiceCycles } from './variant-store.mjs';
import { ensureEvidence,evidenceWrite } from './mastery-evidence.mjs';
import { reviewedBankQuestion } from './reviewed-curriculum.mjs';
import { accuracyLight, practiceLight } from './accuracy-light.mjs';
import { findManualNodeById } from '../manual-catalog.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { ENGLISH_WRITTEN_QUESTION_SQL } from './english-written-scope.mjs';

// Share one eligibility rule across assembly, top-up and submission. Use only the original D1 id.
export const TRAINING_QUESTION_SQL = `${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL}
  AND q.review_status NOT IN ('disabled','deleted','archived')
  AND (q.stage <> 'senior' OR q.subject_key <> 'politics' OR q.review_status='approved')
  AND trim(q.answer_text) NOT IN ('略','暂无答案','无答案','答案略')
  AND q.q_id NOT GLOB 'fb_*' AND q.q_id NOT GLOB 'demo_*'
  AND q.q_id NOT GLOB 'gen_*' AND q.q_id NOT GLOB 'seed_*'`;

const types = new Set(['daily', 'targeted', 'weekend_burst', 'daily_review']);
const fields = new Set(['studentId', 'type', 'attemptId', 'revision', 'stage', 'subjectKey', 'mode', 'checked', 'answers']);
const answerFields = new Set(['qId', 'nodeId', 'choice', 'selfMark']);
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const deny = (code, message, status = 400) => { throw Object.assign(new Error(message), { code, status }); };
const conflict = () => deny('attempt_conflict', '这份试卷已提交或已在其他设备修订，请刷新后核对报告。', 409);

function validate(actor, body) {
  if (actor?.role !== 'student' || actor.shared || actor.trial || !actor.studentId || body?.studentId !== actor.studentId) {
    deny('student_not_owned', '仅限正式学员提交本人试卷。', 403);
  }
  if (!plain(body) || Object.keys(body).some(k => !fields.has(k)) ||
    typeof body.attemptId !== 'string' || !/^[\w-]{8,96}$/.test(body.attemptId) ||
    !Number.isSafeInteger(body.revision) || body.revision < 1 || !types.has(body.type) ||
    !['junior','senior','art_culture'].includes(body.stage) || typeof body.subjectKey !== 'string' ||
    !/^[a-z]{2,16}$/.test(body.subjectKey) || !['print','handwriting'].includes(body.mode) ||
    (body.mode === 'print' && body.checked !== true) ||
    !Array.isArray(body.answers) || !body.answers.length || body.answers.length > 60) {
    deny('invalid_attempt', '请提交已核对的本次作答。');
  }
  const ids = new Set();
  for (const answer of body.answers) {
    if (!plain(answer) || Object.keys(answer).some(k => !answerFields.has(k)) ||
      typeof answer.qId !== 'string' || !answer.qId || answer.qId.length > 200 || ids.has(answer.qId) ||
      /^(?:fb_|demo_|gen_|seed_)/.test(answer.qId) || typeof answer.nodeId !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(answer.nodeId) ||
      (Object.hasOwn(answer, 'choice') ? (body.mode === 'print' || Object.hasOwn(answer, 'selfMark') ||
        typeof answer.choice !== 'string' || !/^[A-Z]{0,26}$/.test(answer.choice)) : !['right','wrong'].includes(answer.selfMark))) {
      deny('invalid_answer', '题目来源或作答信息无效。');
    }
    ids.add(answer.qId);
  }
  if (body.type === 'daily' && body.answers.some(q => q.nodeId !== body.answers[0].nodeId)) {
    deny('invalid_task', '同一份日练只能提交对应考点的题目。');
  }
}

async function grade(db, body, scope) {
  const ids = body.answers.map(q => q.qId);
  const { results } = await db.prepare(`SELECT q_id, manual_node_id, question_type, stem_text, options_json,
    answer_text, analysis_text FROM question_bank q WHERE q_id IN (SELECT value FROM json_each(?))
    AND stage=? AND subject_key=? AND ${TRAINING_QUESTION_SQL}`)
    .bind(JSON.stringify(ids), scope.bankStage, scope.subjectKey).all();
  const rows = new Map(results.map(row => [row.q_id, reviewedBankQuestion(row)]));
  return body.answers.map(input => {
    const row = rows.get(input.qId);
    const node = findManualNodeById(input.nodeId);
    if (!row || !node || node.subjectKey !== body.subjectKey || node.stage !== scope.bankStage ||
        row.manual_node_id !== input.nodeId || !row.stem_text?.trim()) {
      deny('invalid_question_source', '题目与指定的学科或考点不匹配，请重新组卷。', 422);
    }
    let options = [];
    try { options = JSON.parse(row.options_json); } catch {}
    if (!Array.isArray(options)) options = [];
    const choice = Object.hasOwn(input, 'choice');
    if (choice && !options.length || body.type === 'targeted' && body.mode === 'handwriting' && options.length && !choice) {
      deny('invalid_answer', '选择题请提交实际选项。');
    }
    const isCorrect = choice
      ? gradeAnswerSmart(input.choice, row.answer_text, { choice: true }).correct
      : input.selfMark === 'wrong' ? false : null;
    return { qId: input.qId, nodeId: input.nodeId, nodeTitle: node.title, isCorrect, questionType: row.question_type,
      gradeSource:choice?'自动核验':'学生自评',...(!choice && { selfMark:input.selfMark,pending:true }),
      ...(choice && { picked: [...new Set(input.choice)].sort().join('') }),
      stage: body.stage, subjectKey: body.subjectKey, stem: row.stem_text, options, answer: row.answer_text, analysis: row.analysis_text };
  });
}

const light = practiceLight;

// Only fields computed from verified bank rows can reach the existing cloud profile.
// Retain one grade per question per attempt. A revision changes its contribution in place.
function apply(state, body, rows, prior) {
  const { attemptId, type, revision, stage, subjectKey, mode } = body;
  const daily = type === 'daily';
  const review = type === 'daily_review';
  const version = state.trainingVersion = (Number(state.trainingVersion) || 0) + 1;
  const sequence = prior?.sequence || version;
  const now = prior?.createdAt || new Date().toISOString();
  state.stage ||= stage;
  state.nodeStats ||= {};
  state.dailyTasks ||= [];
  state.examReports ||= [];
  state.wrongBank ||= [];
  const byNode = new Map();
  for (const [index, q] of rows.entries()) {
    if (!byNode.has(q.nodeId)) byNode.set(q.nodeId, { nodeId:q.nodeId, nodeTitle:q.nodeTitle, total:0, wrong:0, pending:0, hits:0 });
    const item = byNode.get(q.nodeId);
    item.total++;
    if (q.isCorrect===false) item.wrong++;
    if (q.pending) item.pending++;
    if (q.isCorrect===true&&!q.pending) item.hits++;
    const previous = prior?.grades[index];
    const existing = state.wrongBank.find(w => w.qId === q.qId);
    const change = Number(q.isCorrect===false) - Number(previous?.isCorrect === false);
    if (existing && q.isCorrect===null && !previous) continue;
    if (existing) {
      existing.wrongCount = Math.max(0, Number(existing.wrongCount ?? 1) + change);
      if (!existing.wrongCount) {
        state.wrongBank.splice(state.wrongBank.indexOf(existing), 1);
        continue;
      }
      if ((existing.trainingSequence || 0) > sequence) continue;
      Object.assign(existing, { resolved: q.isCorrect===true, updatedAt: now, trainingSequence: sequence });
    } else if (q.isCorrect===false) {
      // An older corrected paper can introduce a miss that has already been fixed by a later practice.
      const newer = prior && [...state.examReports, ...state.dailyTasks]
        .filter(row => row.sequence > sequence && row.grades?.some(grade => grade.qId === q.qId))
        .sort((a,b) => b.sequence - a.sequence)[0];
      state.wrongBank.unshift({ ...q, id: 'wb_' + crypto.randomUUID(), source: review ? '错题复盘' : daily ? '每日任务' : '阶段靶向检测',
        priority: daily || review ? 'high' : 'critical', wrongCount: 1, resolved: !!newer?.grades.find(g => g.qId === q.qId)?.isCorrect,
        addedAt: now, trainingSequence: newer?.sequence || sequence });
    }
  }
  const nodeChanges = [...byNode.values()];
  for (const item of nodeChanges) {
    const rec = state.nodeStats[item.nodeId] ||= { attempts:0, correct:0, wrong:0 };
    const history = rec.history ||= [];
    const old = history.find(event => event.attemptId === attemptId);
    if (prior && !old) conflict();
    item.beforeLight = old?.beforeLight || light(rec);
    const delta = item.wrong - (old?.wrong || 0);
    rec.attempts = (rec.attempts || 0) + (old ? 0 : item.total);
    rec.correct = Math.max(0,(rec.correct || 0) + item.hits - (old?.hits ?? (old?old.total-old.wrong:0)));
    rec.pending = Math.max(0,(rec.pending||0)+item.pending-(old?.pending||0));
    rec.wrong = (rec.wrong || 0) + delta;
    const event = old || { attemptId, at:now, type:review ? 'review_' + mode : daily ? 'daily_' + mode : 'exam_' + type, total:item.total,
      beforeLight:item.beforeLight, priorBlind:rec.studentBlindRequired || '' };
    item.checkedTotal=item.total-item.pending;
    item.examAccuracy=item.checkedTotal?100*item.hits/item.checkedTotal:null;
    Object.assign(event, { wrong:item.wrong, hits:item.hits,pending:item.pending,accuracy:item.examAccuracy });
    if (!old) history.push(event);
    const latestOfKind = history.findLast(row => row.type?.startsWith(review ? 'review_' : daily ? 'daily_' : 'exam_'));
    if (history.at(-1) === event && item.checkedTotal) {
      rec.lastUpdatedAt = now;
      rec.source = event.type;
    }
    if (latestOfKind === event) {
      if (review) {
        rec.lastReviewAt = now;
      } else if (daily) {
        rec.lastDailyAt = now;
        rec.lastDailyAccuracy = item.examAccuracy;
      } else {
        rec.lastExamAt = now;
        if (item.checkedTotal) rec.examOverride = accuracyLight(item.hits,item.checkedTotal);
        rec.examVeto = false;
        rec.studentBlindRequired = item.wrong ? now : event.priorBlind || (item.beforeLight === 'red' ? now : '');
      }
      rec.redSinceAt = light(rec) === 'red' ? rec.redSinceAt || now : '';
    }
    item.afterLight = light(rec);
    item.ruleTag = item.pending?'学生自评待教师复核':item.wrong ? '有错题，请复习' : item.afterLight === 'red' ? '继续完成变式盲测' : '考评通过';
  }
  const grades = rows.map(({ qId, nodeId, isCorrect, picked,pending,selfMark,gradeSource }) => ({
    qId, nodeId, isCorrect, gradeSource,...(pending?{pending:true,selfMark}:{}), ...(picked != null && { picked })
  }));
  const pending=rows.filter(q=>q.pending);
  const verified=rows.length-pending.length;
  const correctCount=rows.filter(q=>q.isCorrect===true&&!q.pending).length;
  const gradeSource=[...new Set(grades.map(g=>g.gradeSource))].join('、');
  const base = { attemptId, revision, sequence, stage, subjectKey, type, createdAt:now, mode, grades,
    pendingCount:pending.length, verifiedCount:verified,correctCount,gradeSource,
    ...(body.reviewer?{reviewedBy:body.reviewer,reviewedAt:new Date().toISOString()}:{} ) };
  const wrong = rows.filter(q => q.isCorrect===false);
  const scoreRate=verified?100*correctCount/verified:null;
  const weakNodeIds = nodeChanges.filter(n => n.wrong).map(n => n.nodeId);
  const subjectLabel = findManualNodeById(rows[0].nodeId)?.subjectLabel || subjectKey;
  if (daily) {
    const { nodeId, nodeTitle, beforeLight, afterLight } = nodeChanges[0];
    const completed = { ...base, taskId:attemptId, nodeId, nodeTitle, subjectLabel, status:'completed', completedAt:now,
      result:{ total:rows.length, accuracy:scoreRate, correctCount,pendingCount:pending.length,gradeSource, wrongCount:wrong.length,
        wrongQIds:wrong.map(q => q.qId), prevLight:beforeLight, nextLight:afterLight }, questions:rows };
    const index = state.dailyTasks.findIndex(t => t.taskId === attemptId);
    if (index === -1) state.dailyTasks.unshift(completed);
    else state.dailyTasks[index] = completed;
  } else {
    const title = { targeted:'靶向检测卷', daily_review:'昨日原题核验', weekend_burst:'单科爆破变式闯关' }[type];
    const report = { ...base, reportId:'rep_' + attemptId, subjectLabel, title:subjectLabel + title,
      totalQuestions:rows.length, wrongQuestions:wrong.length, scoreRate, testedNodeCount:nodeChanges.length,
      vetoDowngradedCount:nodeChanges.filter(n => n.afterLight === 'red' && n.beforeLight === 'green').length,
      directGreenCount:nodeChanges.filter(n => n.afterLight === 'green' && n.beforeLight === 'gray').length,
      weakNodeIds, nodeChanges, suggestions:pending.length?['学生自评已保存，待教师核对。未核验的题目暂不计分。']:weakNodeIds.length ? ['先订正错题，再做同一考点的变式练习。'] : ['本次全部答对，请按计划继续练习。'] };
    if (prior) state.examReports[state.examReports.indexOf(prior)] = report;
    else state.examReports.unshift(report);
  }
}

export async function submitTrainingResult(db, actor, body, accessScope) {
  validate(actor, body);
  const scope = await accessScope(body.stage, body.subjectKey, {
    oneSubject:true, bridge:body.type === 'daily', nodeIds:body.answers.map(q => q.nodeId)
  });
  await guardLessonAnswers(db,actor.studentId,body.answers.map(a=>a.qId));
  const rows = await grade(db, body, scope);
  for (let retry = 0; retry < 5; retry++) {
    const profile = await db.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?').bind(actor.studentId).first();
    if (!profile) deny('profile_not_found', '请刷新学员信息后重试。', 404);
    const workspace = JSON.parse(profile.workspace_state_json || '{}');
    const state = workspace.v2State ||= {};
    const prior = state.examReports?.find(r => r.attemptId === body.attemptId)
      || state.dailyTasks?.find(t => t.taskId === body.attemptId && t.status === 'completed');
    const response = replayed => ({ saved:true, replayed, studentId:actor.studentId, attemptId:body.attemptId,
      trainingVersion:state.trainingVersion, nodeStats:state.nodeStats, wrongBank:state.wrongBank,
      dailyTasks:state.dailyTasks, examReports:state.examReports });
    if (prior) {
      if (prior.type !== body.type || prior.mode !== body.mode || prior.stage !== body.stage ||
        prior.subjectKey !== body.subjectKey || prior.grades?.length !== rows.length ||
        rows.some((q, i) => q.qId !== prior.grades[i].qId || q.nodeId !== prior.grades[i].nodeId)) conflict();
      // Equal scores alone cannot distinguish replaying A from changing a wrong answer to D.
      // Older reports did not retain choices, so keep their existing replay semantics.
      if (prior.revision === body.revision && rows.every((q,i) => q.isCorrect === prior.grades[i].isCorrect &&
        (prior.grades[i].picked == null || q.picked === prior.grades[i].picked))) return response(true);
      if (prior.reviewedBy || body.mode !== 'print' || body.revision !== prior.revision + 1) conflict();
    } else if (body.revision !== 1) conflict();
    apply(state, body, rows, prior);
    // Atomic compare-and-swap guards both concurrent replays and unrelated profile edits.
    const saved=await persistAttempt(db,actor.studentId,body,rows,profile,workspace);
    if (saved.meta.changes === 1) return response(false);
  }
  deny('training_busy', '学习记录正在更新，请重试。', 503);
}

async function persistAttempt(db,studentId,body,rows,profile,workspace) {
  const commit=crypto.randomUUID();
  const time=new Date().toISOString();
  const state=workspace.v2State;
  state.trainingCommit=commit;
  const grouped=new Map();
  for (const q of rows) {
    const kind=q.pending?'self':q.gradeSource==='教师复核'?'classroom':'practice';
    if (body.reviewer&&kind==='practice') continue;
    const key=kind+':'+q.nodeId;
    if (!grouped.has(key)) grouped.set(key,{nodeId:q.nodeId,subjectKey:q.subjectKey,
      stage:body.stage==='art_culture'?'senior':body.stage,kind,recordedAt:time,source:q.gradeSource,
      sourceId:'train:'+body.attemptId+':'+body.revision+':'+kind,
      verifiedBy:q.pending?'本人':body.reviewer||'系统',retestStatus:q.pending?'pending':'waiting',
      sampleSize:0,numerator:0,denominator:0,items:[]});
    const g=grouped.get(key);
    g.sampleSize++;
    if (!q.pending) {g.denominator++;if(q.isCorrect)g.numerator++;}
    g.items.push({id:q.qId,given:q.picked??(q.selfMark==='wrong'?'自评有误':'自评做对，需核对原卷'),
      prompt:q.stem.slice(0,900),correct:q.isCorrect,novel:false});
  }
  const events=[...grouped.values()];
  const guard={sql:`EXISTS(SELECT 1 FROM student_profiles WHERE student_id=?
    AND json_extract(workspace_state_json,'$.v2State.trainingCommit')=?)`,args:[studentId,commit]};
  await ensureEvidence(db);
  const statements=[db.prepare(`UPDATE student_profiles SET workspace_state_json=?, updated_at=datetime('now')
    WHERE student_id=? AND workspace_state_json=?`).bind(JSON.stringify(workspace),studentId,profile.workspace_state_json),
    evidenceWrite(db,studentId,events,guard)];
  const cycle=practiceCycles(db,studentId,events.map(e=>e.kind==='classroom'?{...e,kind:'practice'}:e),guard);
  if(cycle){await ensureVariants(db);statements.push(cycle);}
  const [saved]=await db.batch(statements);
  return saved;
}

function pendingPapers(state) {
  return [...(state.examReports||[]),...(state.dailyTasks||[])].filter(r=>r.pendingCount>0&&r.attemptId&&!r.reviewedBy);
}
export async function pendingTraining(db,studentId,allowed) {
  const profile=await db.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?').bind(studentId).first();
  const state=JSON.parse(profile?.workspace_state_json||'{}')?.v2State||{};
  const papers=pendingPapers(state).filter(p=>allowed(p.subjectKey)).slice(0,25);
  if(!papers.length)return [];
  const ids=papers.flatMap(p=>p.grades.filter(q=>q.pending).map(q=>q.qId));
  const {results}=await db.prepare(`SELECT q_id,stage,subject_key,manual_node_id,stem_text,answer_text FROM question_bank
    WHERE q_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all();
  const byId=new Map(results.map(q=>[q.q_id,reviewedBankQuestion(q)]));
  return papers.flatMap(p=>{
    const items=p.grades.filter(q=>q.pending).map(q=>{
      const row=byId.get(q.qId);
      if (!row||row.subject_key!==p.subjectKey||row.manual_node_id!==q.nodeId) return null;
      return {id:q.qId,prompt:row.stem_text,reference:row.answer_text,max:1,
        submitted:(q.selfMark==='right'?'学生自评做对':'学生自评有误')+'，请当面核对原卷或笔迹'};
    });
    if(!items.length||items.some(q=>!q)) return [];
    return [{id:p.attemptId+'@'+p.revision,source:'training',subject:p.subjectKey,label:(p.title||p.nodeTitle||'普通训练')+' · 第 '+p.revision+' 版',
      submittedAt:p.createdAt,items}];
  });
}
export async function verifyTraining(db,studentId,record,reviewer,scores) {
  const profile=await db.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?').bind(studentId).first();
  const workspace=JSON.parse(profile?.workspace_state_json||'{}');
  const state=workspace.v2State;
  const paper=pendingPapers(state||{}).find(p=>p.attemptId+'@'+p.revision===record.id&&p.subjectKey===record.subject);
  if(!paper) conflict();
  const body={...paper,reviewer,revision:paper.revision+1,
    answers:paper.grades.map(q=>({qId:q.qId,nodeId:q.nodeId,...(q.pending?{selfMark:q.selfMark}:{choice:q.picked})}))};
  const rows=await grade(db,body,{bankStage:paper.stage==='art_culture'?'senior':paper.stage,subjectKey:paper.subjectKey});
  for (const [i,q] of rows.entries()) {
    if(!paper.grades[i].pending) {
      q.isCorrect=paper.grades[i].isCorrect;continue;
    }
    if(![0,1].includes(scores[q.qId])) conflict();
    Object.assign(q,{isCorrect:scores[q.qId]===1,pending:false,gradeSource:'教师复核'});
  }
  apply(state,body,rows,paper);
  const write=await persistAttempt(db,studentId,body,rows,profile,workspace);
  if(!write.meta.changes) conflict();
}
