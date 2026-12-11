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
  const selected = chooseQuestions(results.map(row => eligibleQuestion(row, scope, services.sanitizeSvg)).filter(Boolean));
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
  let correctCount = 0;
  questions.forEach(({ row, kind }, index) => {
    const topic = topics.get(row.manual_node_id) || { title: row.title, observed: 0, correct: 0, unsure: false };
    if (answers[index].answer) {
      const given = answers[index].answer;
      const grade = gradeQbankAnswer({ ...row, options: kind.options,
        answer_text: kind.expectedChoice ?? row.answer_text }, given);
      topic.observed += 1;
      topic.correct += Number(grade.correct);
      topic.unsure ||= answers[index].unsure;
      correctCount += Number(grade.correct);
      if (!grade.correct || grade.feedback === SMART_PASS_HINT) {
        feedback.push({ number: index + 1, correct: grade.correct, message: grade.feedback });
      }
    }
    topics.set(row.manual_node_id, topic);
  });
  const groups = Object.fromEntries(COLORS.map(color => [color, []]));
  for (const topic of topics.values()) {
    const light = topic.observed === 0 ? 'gray' : topic.correct === 0 ? 'red' :
      topic.correct < topic.observed || topic.unsure ? 'yellow' : 'green';
    groups[light].push(topic.title);
  }
  const counts = Object.fromEntries(COLORS.map(color => [color, groups[color].length]));
  return { subjectLabel: scope.subjects[0].label, track: scope.subdomain, correctCount, questionCount: QUESTION_COUNT,
    groups, counts, estimatedLessons: Math.ceil(counts.red / 2 + counts.yellow / 3),
    ...(feedback.length ? { feedback } : {}) };
}

async function submit(env, url, body, services, request) {
  const key = await services.key(env);
  const attempt = await unseal(value(body.proof), key, 'questions', url.hostname);
  const answers = parseAnswers(body.answers, attempt.ids);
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
  'quick-lead': book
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
