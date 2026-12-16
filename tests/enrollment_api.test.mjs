const accountTestSecret = 'A9' + crypto.randomUUID();
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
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
  for (const file of ['schema.sql', 'migrations/20261214_exam_photo_diagnoses.sql', 'migrations/20261220_student_file_archives.sql']) {
    sqlite.exec(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
  }
  const db = {
    prepare(sql) {
      const bind = (...args) => {
        const execute = () => {
          const query = sqlite.prepare(sql);
          return query.columns().length ? { results: query.all(...args) } : { meta: { changes: Number(query.run(...args).changes) } };
        };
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
    TRIAL_QUOTA_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    VISION_PHOTO_SECRET: 'enrollment-fixture-photo-secret', DOWNLOADS_BUCKET: {
      async put(key, data) { objects.set(key, data); },
      async delete(keys) { [keys].flat().forEach(key => objects.delete(key)); },
      async get(key) { return objects.has(key) ? { arrayBuffer: () => new Response(objects.get(key)).arrayBuffer() } : null; }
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

test('已登录学员与绑定家长的完整拍卷原图和 Word 加密归档，存储失败可重试', async t => {
  const { sqlite, env, stats, objects } = fixture(t);
  env.RBAC_STRICT_ACCOUNTS = 'true';
  const archivePath = '/api/v1/student-file-archives';
  const register = async (username, role) => {
    const response = await worker.fetch(post(MAIN + '/api/auth/register', { username, role,
      gradeBand: 'junior', password: accountTestSecret }), env);
    assert.ok(response.ok, await response.clone().text());
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const owner = await register('photo-student', 'student');
  const stranger = await register('photo-stranger', 'student');
  const parent = await register('photo-parent', 'parent');
  const account = sqlite.prepare("SELECT id,student_id,bind_code FROM users WHERE username='photo-student'").get();
  const parentId = sqlite.prepare("SELECT id FROM users WHERE username='photo-parent'").get().id;
  sqlite.prepare("UPDATE users SET membership_status='active',membership_expires_at='2099-01-01T00:00:00.000Z' WHERE id=?").run(account.id);
  sqlite.prepare(`INSERT INTO parent_student_links(id,parent_id,student_id,bind_code,created_at)
    VALUES('linked-fixture-parent',?,?,?,?)`).run(parentId, account.id, account.bind_code, new Date().toISOString());
  const read = (path, cookie) => worker.fetch(new Request(MAIN + path, { headers: { Cookie: cookie } }), env);
  const upload = (path, cookie, requestId) => worker.fetch(post(MAIN + path,
    { deviceFingerprint: DEVICE, images: [IMG], subjectKey: 'math', subdomain: 'junior', requestId }, cookie), env);

  const uploadPath = API + '/diagnose';
  const requestId = crypto.randomUUID();
  const originalPut = env.DOWNLOADS_BUCKET.put;
  let documentWrites = 0;
  env.DOWNLOADS_BUCKET.put = async (key, bytes) => {
    if (key.startsWith('student-file-archives/') && ++documentWrites === 2) throw new Error('simulated object write failure');
    return originalPut(key, bytes);
  };
  const failed = await upload(uploadPath, owner, requestId);
  assert.equal(failed.status, 503, await failed.clone().text());
  assert.equal((await failed.json()).quotaCharged, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM student_file_archives').get().n, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM exam_photo_diagnoses').get().n, 0);
  assert.equal(objects.size, 0);

  env.DOWNLOADS_BUCKET.put = originalPut;
  const response = await upload(uploadPath, owner, requestId);
  assert.equal(response.status, 200, await response.clone().text());
  const diagnosis = await response.json();
  assert.equal(typeof diagnosis.claimedAt, 'string');
  assert.equal(diagnosis.fourColorSummary.counts.red, 1);
  assert.equal(diagnosis.remainingToday, 4);
  assert.equal(response.headers.get('X-Mrxu-Trial'), null);
  assert.equal(diagnosis.docxUrl.startsWith(ARCHIVE + '?'), true);
  assert.equal(response.headers.get('Set-Cookie'), null);
  assert.equal(objects.size, 3);
  assert.equal(sqlite.prepare('SELECT claimed_user_id FROM exam_photo_diagnoses').get().claimed_user_id, account.student_id);
  const retry = await upload(uploadPath, owner, requestId);
  assert.equal(retry.status, 200, await retry.clone().text());
  const replayed = await retry.json();
  assert.equal(replayed.diagId, diagnosis.diagId);
  assert.equal(replayed.remainingToday, 4);
  assert.equal(stats.calls, 2);
  for (const encrypted of objects.values()) assert.equal(encrypted[0], 1);

  const responseList = await read(archivePath + '?subject=math', owner);
  assert.equal(responseList.status, 200, await responseList.clone().text());
  const files = (await responseList.json()).files;
  assert.deepEqual(files.map(item => item.category).sort(), ['photo_diagnosis', 'photo_diagnosis', 'practice_paper']);
  assert.ok(files.every(file => file.createdByRole === 'student' && file.source === '拍卷自动生成'));
  const parentList = await read(archivePath + '?studentId=' + account.student_id, parent);
  assert.equal(parentList.status, 200, await parentList.clone().text());
  assert.deepEqual((await parentList.json()).files.map(item => item.id), files.map(item => item.id));
  assert.deepEqual((await (await read(archivePath, stranger)).json()).files, []);
  for (const file of files) {
    const allowed = await read(file.downloadUrl, parent);
    assert.equal(allowed.status, 200, await allowed.clone().text().catch(() => ''));
    const bytes = Buffer.from(await allowed.arrayBuffer());
    if (file.fileExt === 'png') assert.deepEqual(bytes, Buffer.from(IMG.split(',')[1], 'base64'));
    else assert.equal(bytes.subarray(0, 2).toString(), 'PK');
    assert.equal((await read(file.downloadUrl, stranger)).status, 403);
  }

  const parentUpload = await upload('/api/parent/diagnoses/upload?studentId=' + account.student_id, parent, crypto.randomUUID());
  assert.equal(parentUpload.status, 200, await parentUpload.clone().text());
  assert.equal((await parentUpload.json()).docxUrl.startsWith('/api/parent/diagnoses?'), true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM student_file_archives WHERE created_by_role='parent'").get().n, 3);
  sqlite.prepare('DELETE FROM parent_student_links WHERE parent_id=? AND student_id=?').run(parentId, account.id);
  assert.equal((await read(files[0].downloadUrl, parent)).status, 403);
});

test('线上拍卷入口对访客放行并允许重看第一份诊断，同科第二份在 OCR 之前返回体验用尽', async t => {
  const { env, stats } = fixture(t);
  const requestId = crypto.randomUUID();
  const upload = (id, cookie = '') => worker.fetch(post(JUNIOR + API + '/diagnose',
    { deviceFingerprint: DEVICE, images: [IMG], subjectKey: 'math', requestId: id }, cookie), env);
  const first = await upload(requestId);
  assert.equal(first.status, 200, await first.clone().text());
  assert.equal(first.headers.get('X-Mrxu-Trial'), '1');
  const firstReport = await first.json();
  assert.equal(firstReport.fourColorSummary.counts.red, 1);
  const cookie = first.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  assert.match(cookie, /mrxu_trial_quota=/);
  const replay = await upload(requestId, cookie);
  assert.equal(replay.status, 200, await replay.clone().text());
  assert.equal((await replay.json()).diagId, firstReport.diagId);
  const exhausted = await upload(crypto.randomUUID(), cookie);
  assert.equal(exhausted.status, 403);
  assert.deepEqual(await exhausted.json(), { code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'exam_diagnose' });
  assert.equal(stats.calls, 1);
});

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
  assert.equal(Object.hasOwn(report, 'trialHandout'), false);
  const getHandout = cookie => handleEnrollmentRequest(post(`${JUNIOR}${API}/trial-handout`, { diagId: report.diagId }, cookie), env);
  assert.equal(sqlite.prepare('SELECT trial_handout_json FROM exam_photo_diagnoses').get().trial_handout_json, '{}');
  assert.equal((await getHandout()).status, 404);
  const cookie = valid.headers.get('Set-Cookie').split(';')[0];
  const handoutResponse = await getHandout(cookie);
  assert.equal(handoutResponse.status, 200);
  const { trialHandout } = await handoutResponse.json();
  assert.equal(trialHandout.topics[0].questions.length, 2);
  assert.equal(trialHandout.topics[0].questions[0].explanation.format, 'four_plus_two');
  assert.equal(trialHandout.topics[0].knowledgeCards[0].traps[0].trap, '作任意半径');
  assert.deepEqual((await (await getHandout(cookie)).json()).trialHandout, trialHandout);
  assert.equal(new URL(report.registrationUrl).searchParams.get('diagId'), report.diagId);
  assert.equal(report.items[0].studentAnswer, '学生原始作答');
  assert.doesNotMatch(JSON.stringify(report), /claimToken/);
  assert.match(valid.headers.get('Set-Cookie'), /Path=\/api;.*HttpOnly;.*Secure; Domain=\.mrxu\.uk/);
  assert.equal(sqlite.prepare('SELECT image_keys_json FROM exam_photo_diagnoses').get().image_keys_json, '[]');
});

test('每设备跨站共用五次额度，同步提交只剩一次时仅允许一个请求', async t => {
  const { env, stats } = fixture(t);
  for (let index = 0; index < 4; index++) assert.equal((await diagnosis(env)).status, 200);
  const responses = await Promise.all([diagnosis(env), diagnosis(env, { subdomain: 'junior' }, MAIN)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 429]);
  const rejected = responses.find(response => response.status === 429);
  const rejection = await rejected.json();
  assert.ok(['daily_limit_reached', 'enrollment_busy'].includes(rejection.error));
  assert.equal(rejection.quotaCharged, false);
  assert.equal(stats.calls, 5);
});

test('同一上传标识重试复用诊断与领取凭据，不重复识图或扣次', async t => {
  const { env, sqlite, stats } = fixture(t);
  const options = { requestId: crypto.randomUUID() };
  const first = await diagnosis(env, options);
  const second = await diagnosis(env, options);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(second.headers.get('Set-Cookie'), first.headers.get('Set-Cookie'));
  const a = await first.json();
  const b = await second.json();
  assert.equal(b.diagId, a.diagId);
  assert.deepEqual(b.items, a.items);
  assert.equal(b.remainingToday, 4);
  assert.equal(stats.calls, 1);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM enrollment_photo_attempts WHERE reserved_until IS NULL').get().count, 1);
});

test('识图超时和服务繁忙返回友好中文且释放额度，同一上传可以重试', async t => {
  const { env, sqlite } = fixture(t);
  const opts = { requestId: crypto.randomUUID() };
  const run = env.AI.run;
  env.__AI_SLEEP__ = async () => {};
  env.AI.run = async () => { throw Object.assign(new Error('fixture provider timeout'), { httpStatus: 504 }); };
  const response = await diagnosis(env, opts);
  assert.equal(response.status, 504);
  const body = await response.json();
  assert.equal(body.error, 'recognition_timeout');
  assert.match(body.message, /网络波动或识图超时/u);
  assert.doesNotMatch(body.message, /fixture|504|timeout/i);
  assert.equal(body.quotaCharged, false);
  assert.equal(body.remainingToday, 5);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM enrollment_photo_attempts').get().count, 0);
  env.AI.run = async () => { throw Object.assign(new Error('capacity temporarily exceeded'), { httpStatus: 429 }); };
  const busy = await diagnosis(env, opts);
  assert.equal(busy.status, 503);
  const busyBody = await busy.json();
  assert.equal(busyBody.error, 'enrollment_busy');
  assert.match(busyBody.message, /当前识别人数较多/u);
  assert.equal(busyBody.quotaCharged, false);
  assert.equal(busyBody.remainingToday, 5);
  env.AI.run = run;
  const retry = await diagnosis(env, opts);
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).remainingToday, 4);
});

test('多小问保留全部题干、公式、手写作答及批改，仅一小问有红叉也按主考点判红', async t => {
  const { env, responses, sqlite } = fixture(t);
  const tail = '完整题干尾部保留公式 $x^2-3x≥0$';
  const longStem = `${STEM}\n${'这里保留一整段原始材料。'.repeat(350)}${tail}`;
  const parts = [
    { questionNumber: '（1）', stemText: '证明 AB 垂直于 OB。', gradingStatus: 'correct', scoreSource: 'teacher', confidence: 0.93 },
    { questionNumber: '（2）', stemText: '求证 AB 的长度。', gradingStatus: 'unclear', scoreSource: 'unknown', confidence: 0.65,
      gradingMarks: ['red_cross'], gradingAnnotations: ['教师在第二小问写红叉。'], studentAnswer: '令 x² = 3。' },
    { questionNumber: '（3）', stemText: '证明圆内接角大小。', gradingStatus: 'unclear', scoreSource: 'unknown', confidence: 0.61,
      formulas: ['\\angle AOB=90^\\circ'], gradingMarks: ['blank'] }
  ];
  responses.push({ ...PHOTO, visibleQuestionNumbers: ['8', '21'], complete: true, items: [
    { ...WRONG, questionNumber: '8', stemText: '试卷开头的课堂小题，请填写结果。', scoreSource: 'unknown' },
    { questionNumber: '21', questionType: '解答题', stemText: longStem, topicHints: ['圆的切线性质'],
      studentAnswer: '证明如下。'.repeat(650), gradingStatus: 'unclear', scoreSource: 'unknown', confidence: 0.72, subquestions: parts }
  ] });
  const response = await diagnosis(env, { focusQuestions: '第21题（2）' });
  assert.equal(response.status, 200);
  const report = await response.json();
  assert.equal(report.items.length, 2);
  assert.deepEqual(report.focusItemIds, [report.items[1].itemId]);
  const item = report.items[1];
  assert.equal(item.stemText, longStem);
  assert.equal(item.studentAnswer, '证明如下。'.repeat(650));
  assert.deepEqual(item.subquestions.map(part => part.stemText), parts.map(part => part.stemText));
  assert.equal(item.subquestions[1].gradingAnnotations[0], '教师在第二小问写红叉。');
  assert.equal(item.subquestions[1].studentAnswer, '令 x² = 3。');
  assert.equal(item.subquestions[2].formulas[0], '\\angle AOB=90^\\circ');
  const red = report.fourColorSummary.red.find(topic => topic.nodeId === NODE);
  assert.ok(red);
  assert.match(red.lossReasons.join(' '), /红叉.*空白/u);

  const cookie = response.headers.get('Set-Cookie').split(';')[0];
  sqlite.exec(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('circle_section','junior','math','数学',2,'圆的性质');
    UPDATE manual_nodes SET parent_id='circle_section' WHERE node_id='${NODE}' OR node_id='another_node_0';
    UPDATE manual_nodes SET title='圆内接四边形性质' WHERE node_id='another_node_0';
    DELETE FROM question_bank WHERE q_id IN ('practice_b','original');`);
  const handout = await handleEnrollmentRequest(post(`${JUNIOR}${API}/trial-handout`, { diagId: report.diagId }, cookie), env);
  assert.equal(handout.status, 200);
  const target = (await handout.json()).trialHandout.topics.find(topic => topic.nodeId === NODE);
  assert.deepEqual(target.questions.map(question => question.matchBasis), ['exact_topic', 'shared_section']);
  assert.equal(target.questions[1].matchedNodeTitle, '圆内接四边形性质');
  assert.equal(target.missingQuestionCount, 0);
});

test('相邻照片的小问并入同号大题，部分失分亮红灯并返回两道同源题', async t => {
  const { env, responses } = fixture(t);
  const common = `${STEM} 本题考查圆的切线性质。`;
  const first = { questionNumber: '(1)', stemText: '指出直线 AB 与半径 OB 的位置关系。',
    studentAnswer: '垂直。', gradingStatus: 'correct', scoreSource: 'teacher', confidence: 0.95,
    maxScore: 3, earnedScore: 3 };
  const second = { questionNumber: '第 21 题（2）', stemText: '证明 ∠ABO 为直角并说明判断依据。',
    questionType: '解答题', studentAnswer: '图形显示为直角。', formulas: ['\\angle ABO=90^\\circ'],
    gradingStatus: 'partial', scoreSource: 'teacher', confidence: 0.95, maxScore: 4, earnedScore: 3,
    lossReasons: ['没有写明切线与半径的关系。'] };
  responses.push({ ...PHOTO, items: [{ questionNumber: '21', questionType: '解答题', stemText: common,
    topicHints: ['圆的切线性质'], confidence: 0.95, subquestions: [first] }] }, { ...PHOTO, items: [second] });

  const response = await diagnosis(env, { images: [IMG, IMG], focusQuestions: '第21题（2）' });
  assert.equal(response.status, 200);
  const report = await response.json();
  assert.equal(report.items.length, 1);
  const [item] = report.items;
  assert.equal(item.stemText, common);
  assert.deepEqual(item.imageIndexes, [0, 1]);
  assert.deepEqual(item.subquestions.map(part => part.stemText), [first.stemText, second.stemText]);
  assert.deepEqual(item.subquestions[1].formulas, second.formulas);
  assert.equal(item.subquestions[1].gradingStatus, 'partial');
  assert.deepEqual(report.focusItemIds, [item.itemId]);
  const [red] = report.fourColorSummary.red;
  assert.equal(red.nodeId, NODE);
  assert.equal(red.estimatedRecoverableScore, 1);

  const cookie = response.headers.get('Set-Cookie').split(';')[0];
  const handout = await handleEnrollmentRequest(post(`${JUNIOR}${API}/trial-handout`, { diagId: report.diagId }, cookie), env);
  assert.equal(handout.status, 200);
  const [topic] = (await handout.json()).trialHandout.topics;
  assert.equal(topic.questions.length, 2);
  assert.ok(topic.questions.every(question => question.matchBasis === 'exact_topic'));
  assert.equal(topic.missingQuestionCount, 0);
});

test('英语招生样卷及拍卷报告只保留笔试，纯音频页不扣诊断次数', async t => {
  const { env, responses, sqlite } = fixture(t);
  sqlite.exec(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('english_written_node','junior','en','英语',3,'阅读材料');`);
  const insert = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,review_status)
    VALUES (?,'junior','en','english_written_node','基础','选择',?,'A','在阅读材料中寻找关键词。',?,?, '测试母题','approved')`);
  const reading = 'Read the written school notice and find the date.';
  insert.run('a_legacy_english_audio', '根据录音内容，回答下一道试题。', 'fixture_english_audio', 'fixture_english_audio');
  insert.run('b_written_english', reading, 'fixture_english_written', 'fixture_english_written');
  const sample = await handleEnrollmentRequest(new Request(`${JUNIOR}${API}/sample?subjectKey=en`), env);
  assert.equal(sample.status, 200);
  assert.deepEqual((await sample.json()).items.map(item => item.questionId), ['b_written_english']);

  const base = { ...PHOTO, detectedSubjectKey: 'en' };
  responses.push({ ...base, items: [], listeningOnly: true });
  const audio = await diagnosis(env, { subjectKey: 'en' });
  assert.equal(audio.status, 422);
  const rejected = await audio.json();
  assert.equal(rejected.error, 'english_written_only');
  assert.equal(rejected.quotaCharged, false);
  assert.equal(rejected.remainingToday, 5);

  responses.push({ ...base, items: [{ ...WRONG, stemText: 'Where are they meeting?', questionNumber: '1', section: 'listening' },
    { ...WRONG, stemText: reading, questionNumber: '3' }] }, { ...base, items: [], listeningOnly: true });
  const mixed = await diagnosis(env, { subjectKey: 'en', images: [IMG, IMG] });
  assert.equal(mixed.status, 200);
  const report = await mixed.json();
  assert.deepEqual(report.items.map(item => item.stemText), [reading]);
  assert.equal(report.remainingToday, 4);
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

test('课堂派发后，试读样卷、已有诊断缓存和两种 Word 均移除封存答案，开放后可读',async t=>{
  const {sqlite,env}=fixture(t);
  const {materialSchema}=await import('../src/lesson-materials.mjs');
  const marker='课堂限定解析识别标记';
  sqlite.prepare("UPDATE question_bank SET answer_text=? WHERE q_id IN ('practice_a','practice_b')").run(marker);
  const valid=await diagnosis(env);
  const report=await valid.json(),cookie=valid.headers.get('Set-Cookie').split(';')[0];
  const old=()=>handleEnrollmentRequest(post(JUNIOR+API+'/trial-handout',{diagId:report.diagId},cookie),env).then(r=>r.json());
  const sample=()=>handleEnrollmentRequest(new Request(JUNIOR+API+'/sample?subjectKey=math'),env);
  const word=async query=>{
    const response=await handleEnrollmentRequest(new Request(JUNIOR+API+'/handout?'+query,{headers:{cookie}}),env);
    assert.equal(response.status,200);
    return Buffer.from(await response.arrayBuffer()).toString();
  };
  assert.ok(JSON.stringify(await old()).includes(marker));
  assert.ok(JSON.stringify(await (await sample()).json()).includes(marker));
  const cached=()=>sqlite.prepare('SELECT trial_handout_json stored FROM exam_photo_diagnoses').get().stored;
  const saved=cached();
  sqlite.exec(materialSchema);
  sqlite.prepare(`INSERT INTO lesson_material_deliveries(delivery_id,student_id,teacher_id,lesson_id,subject,question_ids,worksheet_id,sent_at)
    VALUES ('sent','pupil','teacher','class','math','["practice_a","practice_b"]','w',datetime('now'))`).run();
  const active=await sample();
  assert.equal(active.headers.get('cache-control'),'private, no-store');
  assert.ok(!JSON.stringify(await active.json()).includes(marker));
  const withheld=await old();
  assert.equal(withheld.trialHandout.topics[0].questions.length,0);
  assert.equal(withheld.trialHandout.topics[0].missingQuestionCount,2);
  assert.ok(!(await word('sample=1&subjectKey=math')).includes(marker));
  assert.ok(!(await word('diagId='+report.diagId)).includes(marker));
  assert.equal(saved,cached());
  sqlite.exec("UPDATE lesson_material_deliveries SET answer_id='unlock',release_at=datetime('now','-1 minute')");
  assert.ok(JSON.stringify(await old()).includes(marker));
  assert.ok((await word('diagId='+report.diagId)).includes(marker));
});
