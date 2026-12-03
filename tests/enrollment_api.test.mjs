import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { claimEnrollmentFromRequest, getEnrollmentClaimProof, handleEnrollmentRequest } from '../src/enrollment-api.mjs';

const MAIN = 'https://mrxu.uk';
const JUNIOR = 'https://junior.mrxu.uk';
const API = '/api/public/enrollment';
const ARCHIVE = '/api/v1/enrollment/diagnoses';
const CLAIM = '/api/v1/enrollment/claim-diagnosis';
const DEVICE = 'test-enrollment-device';
const IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ZkAAAAASUVORK5CYII=';
const STEM = '已知圆 O 的半径为 3，过点 A 作圆 O 的切线 AB，证明 AB 垂直于 OB。';
const NODE = 'junior_math_enrollment_test';
const WRONG = { questionNumber: '8', stemText: STEM, studentAnswer: '学生原始作答', maxScore: 6, earnedScore: 0,
  scoreSource: 'teacher', gradingStatus: 'incorrect', needsReview: false, confidence: 0.99, lossReasons: ['没用切线定理。'] };
const PHOTO = { items: [WRONG], isExam: true, detectedStage: 'junior', detectedSubjectKey: 'math', scopeConfidence: 0.95 };
const OWN = { role: 'student', accountId: 'acct_a', studentId: 'student_a' };
const OTHER = { role: 'student', accountId: 'acct_b', studentId: 'student_b' };
const ANALYSIS = '【① 题眼】超过 1 步。\n【② 拆解】理清关系。\n【③ 作答】按定义列式。\n【④ 核对】回代复核。\n复盘 1｜换数字再做。\n复盘 2｜比较两种方法。';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const file of ['schema.sql', 'migrations/20261214_exam_photo_diagnoses.sql']) {
    sqlite.exec(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
  }
  const db = {
    prepare(sql) {
      const bind = (...args) => {
        const execute = () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } });
        return { first: async () => sqlite.prepare(sql).get(...args),
          all: async () => ({ results: sqlite.prepare(sql).all(...args) }), run: async () => execute(), execute };
      };
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const insertNode = sqlite.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES (?, 'junior', 'math', '数学', 3, ?)`);
  const insertQuestion = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,review_status,paper_region,paper_year)
    VALUES (?, 'junior', 'math', ?, 'hard', '解答', ?, '参考答案', ?, ?, ?, '样题母题', 'approved', '湖北省', '2026')`);
  insertNode.run(NODE, '圆的切线性质');
  for (const [id, stem] of [['original', STEM], ['practice_a', STEM.replace('3', '4')], ['practice_b', STEM.replace('3', '5')]]) {
    insertQuestion.run(id, NODE, stem, ANALYSIS, id, id);
  }
  for (const [i, title] of ['相似三角形', '圆周角定理'].entries()) {
    const node = `another_node_${i}`;
    const id = `zk_final_test_${i}`;
    insertNode.run(node, title);
    insertQuestion.run(id, node, `请运用${title}解答下列题目。`, ANALYSIS, id, id);
  }
  sqlite.prepare(`INSERT INTO knowledge_base(kb_id,subject_key,node_id,category,title,plain_definition,
    textbook_ref,formula_or_template,trap_comparison)
    VALUES ('card_a', 'math', ?, '核心概念', '切线和半径', '切线垂直于经过切点的半径。',
      '人教版 九年级上册 第98页', '找切点并作半径', '[{"correct":"经过切点作半径","trap":"作任意半径"}]')`).run(NODE);
  const responses = [];
  const stats = { calls: 0 };
  const objects = new Map();
  const env = {
    DB: db, PAPER_AI_ENABLED: 'true', AI_ROUTING_MODE: 'cloudflare_only', ENROLLMENT_RATE_LIMIT_SECRET: 'fixture-only',
    VISION_PHOTO_SECRET: 'enrollment-fixture-photo-secret', DOWNLOADS_BUCKET: {
      async put(key, data) { objects.set(key, data); }, async delete(keys) { keys.forEach(key => objects.delete(key)); }
    },
    AI: { async run() {
      stats.calls++;
      return { response: responses.shift() ?? PHOTO, usage: { prompt_tokens: 85, completion_tokens: 100 } };
    } }
  };
  return { sqlite, env, responses, stats, objects };
}

function post(url, body, cookie = '') {
  return new Request(url, { method: 'POST', headers: {
    'Content-Type': 'application/json', 'Origin': new URL(url).origin, 'CF-Connecting-IP': '203.0.113.9', ...(cookie ? { Cookie: cookie } : {})
  }, body: JSON.stringify(body) });
}

function diagnosis(env, options = {}, origin = JUNIOR) {
  const body = { deviceFingerprint: DEVICE, subjectKey: 'math', images: [IMG], ...options };
  return handleEnrollmentRequest(post(`${origin}${API}/diagnose`, body), env);
}

test('模糊图和学段不符不扣额度，多图合并、明确题号和科目纠正只占一次', async t => {
  const { sqlite, env, responses, objects } = fixture(t);
  responses.push(PHOTO, { isExam: false, items: [] }, { ...PHOTO, detectedStage: 'senior' });
  const blurry = await diagnosis(env, { images: [IMG, IMG] });
  assert.equal(blurry.status, 422);
  assert.equal((await blurry.json()).remainingToday, 5);
  const wrongStage = await diagnosis(env);
  assert.equal(wrongStage.status, 422);
  assert.equal((await wrongStage.json()).error, 'exam_scope_mismatch');
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM enrollment_photo_attempts').get().count, 0);
  assert.equal(objects.size, 0);

  const valid = await diagnosis(env, { images: [IMG, IMG], focusQuestions: '第８题', subjectKey: 'phys' });
  assert.equal(valid.status, 200);
  const report = await valid.json();
  assert.equal(report.subjectKey, 'math');
  assert.equal(report.correctedSubject, true);
  assert.equal(report.items.length, 1);
  assert.equal(report.remainingToday, 4);
  assert.equal(report.fourColorSummary.counts.red, 1);
  assert.equal(report.fourColorSummary.estimatedRecoverableTotal, 6);
  assert.match(report.fourColorSummary.red[0].textbookReferences[0], /第98页/);
  assert.equal(report.trialHandout.topics[0].questions.length, 2);
  assert.equal(report.trialHandout.topics[0].questions[0].explanation.format, 'four_plus_two');
  assert.equal(report.trialHandout.topics[0].knowledgeCards[0].traps[0].trap, '作任意半径');
  assert.equal(new URL(report.registrationUrl).searchParams.get('diagId'), report.diagId);
  assert.doesNotMatch(JSON.stringify(report), /学生原始作答|claimToken/);
  assert.match(valid.headers.get('Set-Cookie'), /Path=\/api;.*HttpOnly;.*Secure; Domain=\.mrxu\.uk/);
  assert.equal(sqlite.prepare('SELECT image_keys_json FROM exam_photo_diagnoses').get().image_keys_json, '[]');
});

test('每设备跨站共用五次额度，同步提交只剩一次时仅允许一个请求', async t => {
  const { env, stats } = fixture(t);
  for (let index = 0; index < 4; index++) assert.equal((await diagnosis(env)).status, 200);
  const responses = await Promise.all([diagnosis(env), diagnosis(env, { subdomain: 'junior' }, MAIN)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 429]);
  const rejected = responses.find(response => response.status === 429);
  assert.equal((await rejected.json()).remainingToday, 0);
  assert.equal(stats.calls, 5);
});

test('短时 IP 限流在识图前拦截，保留当天试用余额', async t => {
  const { env, sqlite, stats } = fixture(t);
  const keys = [];
  env.ENROLLMENT_RATE_LIMITER = { async limit({ key }) { keys.push(key); return { success: false }; } };
  const response = await diagnosis(env);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '60');
  const body = await response.json();
  assert.equal(body.error, 'enrollment_busy');
  assert.equal(Object.hasOwn(body, 'remainingToday'), false);
  assert.match(keys[0], /^enrollment:ip:[a-f0-9]{64}$/u);
  assert.equal(stats.calls, 0);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM enrollment_photo_attempts').get().count, 0);
});

test('有效卷需用原浏览器认领，认领后仅本人可提取报告与 Word', async t => {
  const { env } = fixture(t);
  const reply = await diagnosis(env);
  const report = await reply.json();
  const cookie = reply.headers.get('Set-Cookie').split(';')[0];
  const url = `${MAIN}${ARCHIVE}?diagId=${report.diagId}`;
  const noCookie = await handleEnrollmentRequest(post(`${MAIN}${CLAIM}`, { diagId: report.diagId }), env, { identity: OWN });
  assert.equal(noCookie.status, 404);
  const docx = await handleEnrollmentRequest(new Request(new URL(report.docxUrl, JUNIOR), { headers: { Cookie: cookie } }), env);
  assert.equal(docx.status, 200);
  assert.match(docx.headers.get('Content-Type'), /wordprocessingml/);
  assert.match(Buffer.from(await docx.arrayBuffer()).toString(), /word\/document\.xml/);

  const signup = post(`${MAIN}/api/v1/auth/register`, {}, cookie);
  assert.equal((await getEnrollmentClaimProof(signup, { diagId: report.diagId })).diagId, report.diagId);
  const claim = await claimEnrollmentFromRequest(env.DB, signup, OWN.studentId, report.diagId);
  assert.equal(claim.diagId, report.diagId);
  assert.equal(await claimEnrollmentFromRequest(env.DB, signup, OTHER.studentId), null);
  assert.equal((await handleEnrollmentRequest(new Request(url), env, { identity: OTHER })).status, 404);
  const archive = await handleEnrollmentRequest(new Request(`${MAIN}${ARCHIVE}`), env, { identity: OWN });
  assert.equal((await archive.json()).diagnoses[0].counts.red, 1);
  const ownWord = await handleEnrollmentRequest(new Request(`${url}&format=docx`), env, { identity: OWN });
  assert.equal(ownWord.status, 200);
  const again = await handleEnrollmentRequest(post(`${MAIN}${CLAIM}`, { diagId: report.diagId }), env, { identity: OWN });
  assert.equal((await again.json()).diagnosis.diagId, report.diagId);
});

test('真实全绿报告推荐两道拔高考点，样卷和 Word 试用无账号写入', async t => {
  const { env, sqlite, responses } = fixture(t);
  const sampleResponse = await handleEnrollmentRequest(new Request(`${JUNIOR}${API}/sample?subjectKey=math`), env);
  assert.equal(sampleResponse.status, 200);
  const sample = await sampleResponse.json();
  assert.equal(sample.sample, true);
  assert.equal(sampleResponse.headers.get('Set-Cookie'), null);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM exam_photo_diagnoses').get().count, 0);
  const word = await handleEnrollmentRequest(new Request(new URL(sample.docxUrl, JUNIOR)), env);
  assert.equal(word.status, 200);
  const catalog = await handleEnrollmentRequest(new Request(`${JUNIOR}${API}/catalog`), env);
  assert.deepEqual((await catalog.json()).subjects.map(subject => subject.subjectKey), ['cn', 'math', 'en', 'phys', 'chem', 'politics', 'hist']);
  const artCatalog = await handleEnrollmentRequest(new Request(`https://art.mrxu.uk${API}/catalog`), env);
  assert.equal(artCatalog.status, 200);
  assert.deepEqual((await artCatalog.json()).subjects.map(subject => subject.subjectKey).sort(), ['cn','en','geo','hist','math','politics']);

  responses.push({ ...PHOTO, items: [{ ...WRONG, gradingStatus: 'correct', earnedScore: 6 }] });
  const valid = await diagnosis(env);
  assert.equal(valid.status, 200);
  assert.deepEqual((await valid.json()).recommendations.map(item => item.questionId), ['zk_final_test_0', 'zk_final_test_1']);
});

test('无手工批改的高可信错题可生成 AI 初判红灯，存储故障释放额度', async t => {
  const { env, sqlite, responses } = fixture(t);
  env.VISION_ARCHIVE_PHOTOS = 'true';
  const store = env.DOWNLOADS_BUCKET.put;
  env.DOWNLOADS_BUCKET.put = async () => { throw new Error('fixture R2 unavailable'); };
  assert.equal((await diagnosis(env)).status, 503);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM enrollment_photo_attempts').get().count, 0);
  env.DOWNLOADS_BUCKET.put = store;
  responses.push({ ...PHOTO, items: [{ ...WRONG, maxScore: null, earnedScore: null, scoreSource: 'ai', needsReview: true }] });
  const reply = await diagnosis(env);
  assert.equal(reply.status, 200);
  const report = await reply.json();
  assert.equal(report.fourColorSummary.counts.red, 1);
  assert.equal(report.fourColorSummary.red[0].provisional, true);
  assert.equal(report.fourColorSummary.red[0].aiGradedItemCount, 1);
  assert.equal(report.remainingToday, 4);
});
