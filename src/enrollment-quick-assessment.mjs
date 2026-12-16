import { freshBankPrompts, requireAvailable, reservedQuestions } from './assessment-exclusions.mjs';
import { countQuestion, reviewedBankQuestion, contentReview } from './reviewed-curriculum.mjs';
import { accuracyLight } from './accuracy-light.mjs';
import { ENGLISH_WRITTEN_QUESTION_SQL } from './english-written-scope.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { prepareAssessmentFunnelTouch } from './enrollment-funnel.mjs';
import { ART_FOUNDATION_QUESTION_SQL, gradeQbankAnswer } from '../qbank-practice.mjs';
import { SMART_PASS_HINT } from '../public/shared/grade-answer-smart.mjs';

const QUESTION_COUNT = 5;
const EXPIRES_AFTER = 30 * 60;
const BOOKING_AGE = 7 * 24 * 60 * 60;
const COLORS = ['green', 'yellow', 'red', 'gray'];
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const LISTENING = /听力|听说(?:考试|测试)|听录音|听下面|听对话|听短文|听材料|\blistening\b|\baudio\s+(?:clip|recording)\b|(?:^|[_:.-])listen(?:ing)?(?:[_:.-]|$)/iu;
const BLOCKED_COPY = /\u517c\u804c|\u8bb8\u8001\u5e08/u;
const BASIC = "'easy','basic','foundation','simple','基础','简单','容易','较易','入门','基础题'";
const MID = "'medium','moderate','intermediate','normal','standard','中等','中档','适中','中等题','中档题'";
const DIFFICULTY = "lower(trim(coalesce(q.difficulty,'')))";
const RANK = 'CASE WHEN ' + DIFFICULTY + ' IN (' + BASIC + ') THEN 0 ELSE 1 END';
const COLUMNS = 'q.q_id, q.manual_node_id, n.title, q.subject_key, q.question_type, q.stem_text, q.options_json, q.answer_text, CASE WHEN length(q.diagram_svg) <= 30000 THEN q.diagram_svg END AS diagram_svg, q.image_url, ' + RANK + ' AS difficulty_rank';
const SOURCE = ' FROM question_bank q JOIN manual_nodes n ON n.node_id=q.manual_node_id AND n.stage=q.stage AND n.subject_key=q.subject_key' +
  ' WHERE q.stage=?1 AND q.subject_key=?2 AND ' + QBANK_USABLE_SQL + ' AND ' + ENGLISH_WRITTEN_QUESTION_SQL + ' AND ' + DIFFICULTY + ' IN (' + BASIC + ',' + MID + ')' +
  " AND (?3 <> 'art' OR (" + ART_FOUNDATION_QUESTION_SQL + '))' +
  " AND length(q.stem_text) <= 1800 AND n.node_level = 3" +
  " AND (q.subject_key <> 'en' OR (n.title NOT LIKE '%听力%' AND n.title NOT LIKE '%听说考试%' AND lower(n.title) NOT LIKE '%listening%'))";

function failure(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}
function value(text) { return typeof text === 'string' ? text.trim() : ''; }
function json(text, fallback) {
  try { return JSON.parse(text); } catch { return fallback; }
}
function hex(buffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
}
function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}
function decodeBase64url(text) {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}
const nowSeconds = () => Math.floor(Date.now() / 1000);
async function seal(key, purpose, payload) {
  const data = base64url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode('quick-enrollment:' + purpose + ':' + data));
  return data + '.' + base64url(new Uint8Array(signature));
}
async function unseal(token, key, purpose, host) {
  if (token.length <= 2500 && /^[\w-]+\.[\w-]{43}$/u.test(token)) {
    const [data, signature] = token.split('.');
    const valid = await crypto.subtle.verify('HMAC', key, decodeBase64url(signature),
      encoder.encode('quick-enrollment:' + purpose + ':' + data));
    if (valid) {
      const payload = json(decoder.decode(decodeBase64url(data)), null);
      if (payload?.host === host && payload.expires > nowSeconds()) return payload;
    }
  }
  failure(400, 'invalid_quick_proof', '本次摸底凭证已失效，请重新开始。');
}

function optionText(option) {
  if (typeof option === 'string') return option.trim();
  return value(option?.text ?? option?.content ?? option?.value ?? option?.label);
}

function questionKind(row) {
  const raw = json(row.options_json, []);
  const options = Array.isArray(raw) && raw.length >= 2 && raw.length <= 8
    ? raw.map(option => optionText(option).replace(/^[A-HＡ-Ｈ]\s*[.．、:：)）]\s*/u, '').trim()) : [];
  if (!options.length || options.some(text => !text || text.length > 300)) {
    if (!/填空|判断|默写|blank|true.false/iu.test(row.question_type) || value(row.answer_text).length > 110) return null;
    return { mode: 'text', options: [] };
  }
  const answer = value(row.answer_text).normalize('NFKC').toUpperCase()
    .replace(/^(?:参考)?答案\s*[:：]\s*/u, '').replace(/[.．、，,;；及\s]/gu, '');
  const valid = /^[A-H]+$/u.test(answer) && new Set(answer).size === answer.length &&
    [...answer].every(letter => letter.charCodeAt(0) - 65 < options.length);
  if (valid) return { mode: answer.length > 1 ? 'multiple' : 'single', options };
  const option = options.findIndex(text => text.normalize('NFKC') === value(row.answer_text).normalize('NFKC'));
  return option >= 0 ? { mode: 'single', options, expectedChoice: String.fromCharCode(65 + option) } : null;
}

const FIGURE_REFERENCE = /如图|图中|下图|[Ff]igure below|[Dd]iagram below/u;
function promptImage(row, sanitizeSvg) {
  const image = value(row.image_url);
  if (/^https:\/\/pub-10f909c71d3246ce98cefdd7b72bd2b9\.r2\.dev\//u.test(image) || /^\/q_images\/[^\s\\]+$/u.test(image)) return image;
  if (FIGURE_REFERENCE.test(row.stem_text)) {
    const svg = sanitizeSvg(row.diagram_svg);
    if (svg && svg.length <= 30_000) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  return '';
}

function eligibleQuestion(row, scope, sanitizeSvg) {
  row=reviewedBankQuestion(row);
  const { q_id, manual_node_id, title, question_type, stem_text } = row;
  if (BLOCKED_COPY.test([title, stem_text, row.options_json].join(' '))) return null;
  if (scope.subjectKey === 'en' && LISTENING.test([q_id, manual_node_id, title, question_type, stem_text].join(' '))) return null;
  const kind = questionKind(row);
  if (!kind) return null;
  const imageUrl = promptImage(row, sanitizeSvg);
  if (FIGURE_REFERENCE.test(stem_text) && !imageUrl) return null;
  return { row, kind, imageUrl };
}

function chooseQuestions(candidates) {
  const chosen = [];
  const nodes = new Set();
  const ids = new Set();
  const stems = new Set();
  function add(list, maximum, uniqueNode) {
    for (const question of list) {
      if (chosen.length === maximum) break;
      const { q_id, manual_node_id, stem_text } = question.row;
      const normalizedStem = stem_text.normalize('NFKC').replace(/\s+/gu, '');
      if (ids.has(q_id) || stems.has(normalizedStem) || (uniqueNode && nodes.has(manual_node_id))) continue;
      chosen.push(question);
      ids.add(q_id);
      stems.add(normalizedStem);
      nodes.add(manual_node_id);
    }
  }
  add(candidates.filter(question => question.row.difficulty_rank === 0), 3, true);
  add(candidates.filter(question => question.row.difficulty_rank === 1), QUESTION_COUNT, true);
  add(candidates, QUESTION_COUNT, true);
  add(candidates, QUESTION_COUNT, false);
  return chosen.sort((a, b) => a.row.difficulty_rank - b.row.difficulty_rank);
}

const scopeFor = (services, track, subject) => services.scope(new URL('https://mrxu.uk/'), track, subject, true);

async function start(env, url, body, services) {
  const subjectKey = value(body.subjectKey);
  if (!subjectKey) failure(400, 'invalid_subject', '请选择学科。');
  const scope = scopeFor(services, body.track, subjectKey);
  const id = crypto.randomUUID();
  await services.authorizeStart?.(scope.subdomain, subjectKey, id);
  const key = await services.key(env);
  const { results } = await env.DB.prepare('WITH ranked AS (SELECT ' + COLUMNS +
    ', ROW_NUMBER() OVER (PARTITION BY ' + RANK + ',q.manual_node_id ORDER BY length(q.stem_text)>750, json_array_length(CASE WHEN json_valid(q.options_json) THEN q.options_json ELSE \'[]\' END)<2, random()) AS sample_rank' +
    SOURCE + ') SELECT * FROM ranked WHERE sample_rank <= 5 ORDER BY sample_rank, length(stem_text)>750, random() LIMIT 220')
    .bind(scope.stage, subjectKey, scope.subdomain).all();
  const reserved=await reservedQuestions(env.DB,getStudent(services),results.map(q=>q.q_id));
  const selected = chooseQuestions(results.filter(row => row.q_id !== countQuestion && !reserved.has(row.q_id)).map(row => eligibleQuestion(row, scope, services.sanitizeSvg)).filter(Boolean));
  if (selected.length !== QUESTION_COUNT) failure(503, 'quick_questions_unavailable', '本学科暂未凑齐 5 道可在线判分的题，请使用完整拍卷诊断。');
  const questions = selected.map(({ row, kind, imageUrl }) => ({
    id: row.q_id, stem: row.stem_text, difficulty: row.difficulty_rank === 0 ? '基础' : '中档',
    mode: kind.mode, options: kind.options, ...(imageUrl ? { imageUrl } : {})
  }));
  const proof = await seal(key, 'questions', {
    id, host: url.hostname, track: scope.subdomain, subjectKey,
    ids: questions.map(question => question.id), expires: nowSeconds() + EXPIRES_AFTER
  });
  return { ok: true, proof, questions };
}

function parseAnswers(input, ids) {
  if (!Array.isArray(input) || input.length !== QUESTION_COUNT || input.some((entry, i) =>
    entry?.id !== ids[i] || typeof entry.answer !== 'string' || entry.answer.length > 140 || typeof entry.unsure !== 'boolean')) {
    failure(400, 'invalid_quick_answers', '请检查这 5 道题的作答后再提交。');
  }
  return input.map(item => ({ answer: item.answer.trim(), unsure: item.unsure }));
}

function reportFor(scope, questions, answers) {
  const topics = new Map();
  const feedback = [];
  const evidence = [];
  let correctCount = 0;
  questions.forEach(({ row, kind }, index) => {
    const topic = topics.get(row.manual_node_id) || { title: row.title, observed: 0, correct: 0, unsure: false };
    if (answers[index].answer) {
      const given = answers[index].answer;
      const grade = gradeQbankAnswer({ ...row, options: kind.options,
        answer_text: kind.expectedChoice ?? row.answer_text }, given);
      if (!grade.pendingReview && !answers[index].unsure) {
        topic.observed += 1;
        topic.correct += Number(grade.correct);
      }
      evidence.push({ questionId:row.q_id,nodeId:row.manual_node_id,topic:row.title,
        given,unsure:answers[index].unsure, correct:grade.pendingReview ? null : grade.correct,gradeSource:'自动核验',type:'初筛' });
      topic.unsure ||= answers[index].unsure;
      correctCount += Number(grade.correct);
      if (!grade.correct || grade.feedback === SMART_PASS_HINT) {
        feedback.push({ number: index + 1, correct: grade.correct, message: grade.feedback });
      }
    }
    if (!answers[index].answer) evidence.push({questionId:row.q_id,nodeId:row.manual_node_id,topic:row.title,correct:null,skipped:true,type:'初筛'});
    topics.set(row.manual_node_id, topic);
  });
  const groups = Object.fromEntries(COLORS.map(color => [color, []]));
  for (const topic of topics.values()) {
    const light = accuracyLight(topic.correct, topic.observed);
    groups[light].push(topic.title);
  }
  const counts = Object.fromEntries(COLORS.map(color => [color, groups[color].length]));
  return { subjectLabel: scope.subjects[0].label, track: scope.subdomain,
    recommended:evidence.find(q=>q.correct===false) || evidence.find(q=>q.unsure || q.correct==null) || evidence[0],
    topics:[...topics.keys()],evidence,assessmentVersion:contentReview.version, questionIds:questions.map(q=>q.row.q_id),correctCount, questionCount: QUESTION_COUNT,
    groups, counts, estimatedLessons: Math.ceil(counts.red / 2 + counts.yellow / 3),
    ...(feedback.length ? { feedback } : {}) };
}

async function submit(env, url, body, services, request) {
  const key = await services.key(env);
  const attempt = await unseal(value(body.proof), key, 'questions', url.hostname);
  const answers = parseAnswers(body.answers, attempt.ids);
  await requireAvailable(env.DB,getStudent(services),attempt.ids);
  if (attempt.ids.includes(countQuestion)) failure(409,'quick_item_paused','题目已暂停，请重新开始摸底。');
  const answerHash = hex(await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify(answers))));
  const find = () => env.DB.prepare('SELECT answer_hash, report_json, submitted_at FROM enrollment_quick_assessments WHERE assessment_id=?')
    .bind(attempt.id).first();
  let saved = await find();
  if (!saved) {
    const scope = scopeFor(services, attempt.track, attempt.subjectKey);
    const { results } = await env.DB.prepare('SELECT ' + COLUMNS + SOURCE + ' AND q.q_id IN (SELECT value FROM json_each(?4))')
      .bind(scope.stage, scope.subjectKey, scope.subdomain, JSON.stringify(attempt.ids)).all();
    const byId = new Map(results.map(row => [row.q_id, eligibleQuestion(row, scope, services.sanitizeSvg)]));
    const ordered = attempt.ids.map(id => byId.get(id));
    if (ordered.some(item => !item)) failure(409, 'quick_questions_changed', '题库已更新，请重新开始摸底。');
    await services.authorizeReport?.(attempt.track, attempt.subjectKey, attempt.id);
    const report = reportFor(scope, ordered, answers);
    const save = env.DB.prepare('INSERT INTO enrollment_quick_assessments (assessment_id, track, subject_key, origin_host, answer_hash, report_json) VALUES (?,?,?,?,?,?) ON CONFLICT(assessment_id) DO NOTHING')
      .bind(attempt.id, attempt.track, attempt.subjectKey, url.hostname, answerHash, JSON.stringify(report));
    const attribution = await prepareAssessmentFunnelTouch(env, request, url, attempt.id, answerHash);
    if (attribution) await env.DB.batch([save, attribution]);
    else await save.run();
    saved = await find();
  } else {
    await services.authorizeReport?.(attempt.track, attempt.subjectKey, attempt.id);
  }
  if (saved?.answer_hash !== answerHash) failure(409, 'quick_already_submitted', '本轮作答已提交，可重新开始下一轮摸底。');
  const submittedAt = Date.parse(saved.submitted_at.replace(' ', 'T') + 'Z');
  const bookingProof = await seal(key, 'booking', { id: attempt.id, host: url.hostname, expires: Math.floor(submittedAt / 1000) + BOOKING_AGE });
  return { ok: true, report: json(saved.report_json, null), bookingProof };
}

const practiceSchema = `CREATE TABLE IF NOT EXISTS student_first_practice(
  assessment_id TEXT PRIMARY KEY,student_id TEXT,track TEXT NOT NULL,subject_key TEXT NOT NULL,node_id TEXT NOT NULL,
  topic TEXT NOT NULL,answers_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(answers_json)),
  revision INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`;
const practiceCookie = 'mrxu_first_practice';
const teachingDay = now => new Date(now+8*3600000).toISOString().slice(0,10);
const nextDate = (date,days) => new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
const getStudent = services => services.identity?.role==='student' && services.identity.sessionAccount &&
  !services.identity.shared && !services.identity.trial ? services.identity.studentId : null;
const practiceState = row => {
  const answers=json(row.answers_json,[]);
  const offset=answers.length===0 ? 0 : answers.length===1 ? 1 : 7;
  return { topic:row.topic, subjectKey:row.subject_key, track:row.track, steps:answers.length,
    saved:!!row.student_id, lastCorrect:answers.at(-1)?.correct ?? null, completed:answers.length>=3,
    nextOn:answers.length>=3 ? null : answers.length ? nextDate(answers[0].date,offset) : teachingDay(Date.now()),
    label:['薄弱点首练','隔日陌生变式','第七天混合复测'][answers.length] || '本轮复测已完成' };
};

async function savedPractice(env,url,body,services,request,{create=false,claim=false}={}) {
  const db=env.DB;
  const student=getStudent(services);
  const signed=request.headers.get('Cookie')?.match(/(?:^|;\s*)mrxu_first_practice=([^;]+)/)?.[1];
  const key=await services.key(env);
  let ref;
  if (body.bookingProof) ref=await unseal(value(body.bookingProof),key,'booking',url.hostname);
  else if (signed) {
    try { ref=await unseal(signed,key,'first-practice','mrxu.uk'); } catch { /* a signed-in user can still resume */ }
  }
  if (!ref && !student) return null;
  if (create && ref) {
    const quiz = await db.prepare('SELECT report_json,subject_key,track FROM enrollment_quick_assessments WHERE assessment_id=?').bind(ref.id).first();
    const report=json(quiz?.report_json,{});
    if (!report?.recommended?.nodeId) failure(404,'quick_missing','本报告没有可续练的题目，请重新摸底。');
    const now=new Date().toISOString();
    await db.prepare(practiceSchema).run();
    await db.prepare(`INSERT INTO student_first_practice(assessment_id,student_id,track,subject_key,node_id,topic,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(assessment_id) DO NOTHING`)
      .bind(ref.id,student,quiz.track,quiz.subject_key,report.recommended.nodeId,report.recommended.topic,now,now).run();
  }
  let record;
  try {
    if (ref) record=await db.prepare('SELECT * FROM student_first_practice WHERE assessment_id=?').bind(ref.id).first();
    if ((!record || record.student_id && record.student_id!==student) && student && !body.bookingProof && !claim)
      record=await db.prepare('SELECT * FROM student_first_practice WHERE student_id=? ORDER BY updated_at DESC LIMIT 1').bind(student).first();
  } catch(error) {
    if (!create && /no such table: (?:main\.)?student_first_practice/.test(error.message)) return null;
    throw error;
  }
  if (record?.student_id && record.student_id!==student) failure(403,'quick_owner','请使用保存此进度的学生账号登录。');
  if (claim) {
    if (!student || !ref || !record) failure(403,'quick_claim','请先在做题的设备上登录学生账号并确认保存。');
    record=await db.prepare(`UPDATE student_first_practice SET student_id=?,updated_at=?
      WHERE assessment_id=? AND (student_id IS NULL OR student_id=?) RETURNING *`)
      .bind(student,new Date().toISOString(),ref.id,student).first();
    if (!record) failure(409,'quick_claimed','此进度已绑定其他学员。');
    services.setPracticeCookie?.(`${practiceCookie}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure; Domain=mrxu.uk`);
  }
  if (record && create && !record.student_id) {
    const receipt=await seal(key,'first-practice',{id:record.assessment_id,host:'mrxu.uk',expires:nowSeconds()+BOOKING_AGE});
    const domain=/(^|\.)mrxu\.uk$/.test(url.hostname)?'; Domain=mrxu.uk; Secure':'';
    services.setPracticeCookie?.(`${practiceCookie}=${receipt}; Path=/; Max-Age=${BOOKING_AGE}; HttpOnly; SameSite=Lax${domain}`);
  }
  return record;
}

async function progress(env,url,body,services,request) {
  const row=await savedPractice(env,url,body,services,request,{claim:body.claim===true});
  return {ok:true,practice:row ? practiceState(row) : null};
}

// Review uses only a signed-in learner's own submitted items. It is independent
// of the diagnostic allowance, D+1/D+7 clocks, and mastery evidence.
async function repeatPractice(env,url,services,row,kind) {
  if (!row.student_id || row.student_id!==getStudent(services))failure(403,'practice_owner','请先将首练保存到当前学生账号。');
  const state=practiceState(row);
  const history=json(row.answers_json,[]);
  if(!history.length)failure(409,'practice_required','请先做完第一道针对练习。');
  const screen=kind==='screen';
  const quiz=screen && await env.DB.prepare('SELECT report_json FROM enrollment_quick_assessments WHERE assessment_id=?')
    .bind(row.assessment_id).first();
  const source=screen?json(quiz?.report_json,{}).questionIds:history[0].items?.map(q=>q.id);
  const ids=[...new Set((source||[]).filter(id=>id&&id!==countQuestion))].slice(0,screen?5:1);
  const scope=scopeFor(services,row.track,row.subject_key);
  const [reserved,{results}]=await Promise.all([reservedQuestions(env.DB,row.student_id,ids),
    env.DB.prepare('SELECT '+COLUMNS+SOURCE+' AND q.q_id IN (SELECT value FROM json_each(?4))')
      .bind(scope.stage,row.subject_key,row.track,JSON.stringify(ids)).all()]);
  const picks=ids.filter(id=>!reserved.has(id)).map(id=>{
    const q=results.find(q=>q.q_id===id);
    return q&&eligibleQuestion(q,scope,services.sanitizeSvg);
  }).filter(Boolean);
  if(!picks.length)return {ok:true,practice:state,repeat:true,waitingForTeacher:true};
  return issuePractice(env,url,services,row,picks,{...state,label:screen?'回看摸底原卷':'重做首练'},true);
}

async function firstPractice(env,url,body,services,request) {
  const row=await savedPractice(env,url,body,services,request,{create:!!body.bookingProof});
  if (!row) failure(404,'quick_missing','尚未开始首练，请先做五题摸底。');
  const state=practiceState(row);
  if(['first','screen'].includes(body.repeat))return repeatPractice(env,url,services,row,body.repeat);
  if (state.completed || state.nextOn>teachingDay(Date.now())) return {ok:true,practice:state};
  const quiz=await env.DB.prepare('SELECT report_json FROM enrollment_quick_assessments WHERE assessment_id=?').bind(row.assessment_id).first();
  const report=json(quiz?.report_json,{});
  const answers=json(row.answers_json,[]);
  const scope=scopeFor(services,row.track,row.subject_key);
  const avoid=[...(report.questionIds || []),...answers.flatMap(a=>a.items.map(i=>i.id)),countQuestion];
  const topics=state.steps===2 ? (report.topics||[row.node_id]) : [row.node_id];
  const pool=await env.DB.prepare('SELECT '+COLUMNS+SOURCE+` AND q.manual_node_id IN (SELECT value FROM json_each(?4))
    AND q.q_id NOT IN (SELECT value FROM json_each(?5))
    ORDER BY CASE WHEN q.manual_node_id=?6 THEN 0 ELSE 1 END, q.is_variant DESC, q.q_id LIMIT 120`)
    .bind(scope.stage,row.subject_key,row.track,JSON.stringify(topics),
      JSON.stringify(avoid),row.node_id).all();
  const select = rows=>rows.map(r=>eligibleQuestion(r,scope,services.sanitizeSvg)).filter(Boolean);
  const [reserved,fresh]=await Promise.all([
    reservedQuestions(env.DB,row.student_id,[...pool.results.map(q=>q.q_id),report.recommended?.questionId]),
    freshBankPrompts(env.DB,row,topics,avoid)
  ]);
  let options=select(pool.results).filter(({row:q})=>!reserved.has(q.q_id)&&fresh(q));
  if (!options.length && !state.steps && report.recommended?.questionId && report.recommended.questionId!==countQuestion &&
      !reserved.has(report.recommended.questionId)) {
    // A sparse chapter can still offer a correction exercise. Never reuse one as delayed mastery evidence.
    const retry=await env.DB.prepare('SELECT '+COLUMNS+SOURCE+' AND q.q_id=?4')
      .bind(scope.stage,row.subject_key,row.track,report.recommended.questionId).all();
    options=select(retry.results);
  }
  if (!options.length) return {ok:true,practice:state,waitingForTeacher:true};
  const picks=[options[0]];
  if (state.steps===1) {
    const another=options.find(item=>item.row.q_id!==picks[0].row.q_id && item.row.stem_text!==picks[0].row.stem_text);
    if (another) picks.push(another);
  }
  if (state.steps===2) {
    const other=options.find(item=>item.row.manual_node_id!==picks[0].row.manual_node_id);
    if (other) picks.push(other);
  }
  return issuePractice(env,url,services,row,picks,state,false,avoid.includes(picks[0].row.q_id));
}

async function issuePractice(env,url,services,row,picks,state,repeat=false,correction=false) {
  const questions=picks.map(({row:q,kind,imageUrl})=>({id:q.q_id,stem:q.stem_text,options:kind.options,mode:kind.mode,
    difficulty:q.difficulty_rank===0?'基础':'中档',...(imageUrl?{imageUrl}:{})}));
  const revisionHash=await promptRevision(picks);
  const proof=await seal(await services.key(env),'practice',{host:url.hostname,assessment:row.assessment_id,ids:questions.map(q=>q.id),
    repeat,revisionHash,revision:row.revision,expires:nowSeconds()+EXPIRES_AFTER});
  return {ok:true,practice:state,questions,proof,correction,...(repeat?{repeat:true}:{})};
}

async function promptRevision(picks){
  // Sign the presentation, excluding all answers and grading data.
  const prompts=picks.map(({row:q,kind,imageUrl})=>[q.q_id,q.manual_node_id,q.stem_text,kind.mode,kind.options,imageUrl||'']);
  return hex(await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(prompts))));
}

async function verifyPractice(env,url,body,services,request) {
  const key=await services.key(env);
  const token=await unseal(value(body.proof),key,'practice',url.hostname);
  const row=await savedPractice(env,url,body,services,request);
  if (!row || token.assessment!==row.assessment_id) failure(403,'practice_missing','请在原账号或原设备打开。');
  await requireAvailable(env.DB,row.student_id,token.ids);
  if(token.ids.includes(countQuestion))failure(409,'quick_changed','该题已暂停，请重新打开。');
  const history=json(row.answers_json,[]);
  if (!Array.isArray(body.answers) || body.answers.length!==token.ids.length || body.answers.some((a,i)=>
    a.id!==token.ids[i] || !value(a.answer) || value(a.answer).length>300)) failure(422,'invalid_practice','请逐题完成首练。');
  const today=teachingDay(Date.now());
  const state=practiceState(row);
  const scope=scopeFor(services,row.track,row.subject_key);
  const {results}=await env.DB.prepare('SELECT '+COLUMNS+', q.analysis_text'+SOURCE+' AND q.q_id IN (SELECT value FROM json_each(?4))')
    .bind(scope.stage,row.subject_key,row.track,JSON.stringify(token.ids)).all();
  const ordered=token.ids.map(id=>{
    const q=results.find(q=>q.q_id===id);
    return q&&eligibleQuestion(q,scope,services.sanitizeSvg);
  });
  if(ordered.some(item=>!item)||token.revisionHash!==await promptRevision(ordered))failure(409,'quick_changed','练习题已更新，请重新打开。');
  const entries=body.answers.map((input,index)=>{
    const selected=ordered[index],data=selected.row;
    const grade=gradeQbankAnswer({...data,options:selected.kind.options,answer_text:selected.kind.expectedChoice??data.answer_text},input.answer);
    return {id:input.id,nodeId:data.manual_node_id,given:input.answer,unsure:input.unsure===true,
      correct:grade.pendingReview ? null : grade.correct,feedback:grade.feedback,analysis:data.analysis_text,answer:data.answer_text};
  });
  if (token.repeat===true) {
    if(!row.student_id||row.student_id!==getStudent(services))failure(403,'practice_owner','请使用原学生账号核对本次重练。');
    return {ok:true,repeat:true,practice:state,entries,gradeSource:'自动核验'};
  }
  const digest=hex(await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(body.answers))));
  const replyFor = saved => ({ok:true,practice:practiceState(saved),entries,gradeSource:'自动核验'});
  if (token.revision<row.revision && history[token.revision]?.digest===digest) return replyFor(row);
  if (token.revision!==row.revision || state.completed || state.nextOn>today) failure(409,'practice_changed','进度已更新，请刷新查看。');
  if (state.steps) {
    const screen=await env.DB.prepare('SELECT report_json FROM enrollment_quick_assessments WHERE assessment_id=?').bind(row.assessment_id).first();
    const avoid=[...(json(screen?.report_json,{}).questionIds||[]),...history.flatMap(a=>a.items.map(i=>i.id))];
    const fresh=await freshBankPrompts(env.DB,row,[...new Set(entries.map(i=>i.nodeId))],avoid);
    if (!ordered.every(({row:q})=>fresh(q)))failure(409,'quick_repeat','这些题已有作答记录，请重新打开练习获取新题。');
  }
  history.push({id:entries[0].id,date:today,at:new Date().toISOString(),digest,correct:entries.every(item=>item.correct&&!item.unsure),
    items:entries.map(({id,nodeId,given,correct,unsure})=>({id,nodeId,given,correct,unsure}))});
  const saved=await env.DB.prepare(`UPDATE student_first_practice SET answers_json=?,revision=revision+1,updated_at=?
    WHERE assessment_id=? AND revision=? AND student_id IS ? RETURNING *`)
    .bind(JSON.stringify(history),new Date().toISOString(),row.assessment_id,row.revision,row.student_id ?? null).first();
  if (!saved) failure(409,'practice_changed','进度已更新，请刷新查看。');
  return replyFor(saved);
}

async function book(env, url, body, services) {
  const name = value(body.name);
  const phone = value(body.phone).replace(/[\s-]/gu, '');
  if (!name || name.length > 30 || /[\p{C}]/u.test(name) || !/^(?:\+?86)?1[3-9]\d{9}$/u.test(phone) || body.consent !== true) {
    failure(400, 'invalid_quick_contact', '请填写有效的称呼和手机号码，并同意老师为本次诊断与你联系。');
  }
  const token = await unseal(value(body.proof), await services.key(env), 'booking', url.hostname);
  const booked = await env.DB.prepare("UPDATE enrollment_quick_assessments SET contact_name=?1,contact_phone=?2,booked_at=datetime('now') WHERE assessment_id=?3 AND origin_host=?4 AND booked_at IS NULL RETURNING assessment_id")
    .bind(name, phone.slice(-11), token.id, url.hostname).first();
  if (!booked) {
    const existing = await env.DB.prepare('SELECT booked_at FROM enrollment_quick_assessments WHERE assessment_id=? AND origin_host=?')
      .bind(token.id, url.hostname).first();
    if (!existing?.booked_at) failure(404, 'quick_assessment_missing', '找不到本次摸底，请重新作答。');
  }
  return { ok: true, booked: true };
}

export const QUICK_ENROLLMENT_ACTIONS = {
  'quick-start': start,
  'quick-submit': submit,
  'quick-lead': book,
  'quick-practice': firstPractice,
  'quick-verify': verifyPractice,
  'quick-progress': progress
};

export async function handleQuickEnrollment(action, request, env, url, services) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip && env.ENROLLMENT_RATE_LIMITER?.limit) {
    const { success } = await env.ENROLLMENT_RATE_LIMITER.limit({ key: 'quick-enrollment:' + action + ':' + ip });
    if (!success) failure(429, 'enrollment_busy', '操作过于频繁，请稍等一分钟后再试。');
  }
  const body = await services.readBody(request, 12_288);
  return QUICK_ENROLLMENT_ACTIONS[action](env, url, body, services, request);
}

export async function listQuickEnrollmentBookings(db) {
  const { results } = await db.prepare('SELECT assessment_id, track, subject_key, contact_name, contact_phone, booked_at, report_json FROM enrollment_quick_assessments WHERE booked_at IS NOT NULL ORDER BY booked_at DESC, assessment_id DESC LIMIT 50').all();
  return results.map(row => {
    const report = json(row.report_json, {});
    return { id: row.assessment_id, stage: row.track, subject: report.subjectLabel || row.subject_key, name: row.contact_name,
      phone: row.contact_phone, bookedAt: row.booked_at, estimatedLessons: report.estimatedLessons };
  });
}
