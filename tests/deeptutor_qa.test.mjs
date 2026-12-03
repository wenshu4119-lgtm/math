import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { handleDeepTutorQa } from '../src/deeptutor-qa-api.mjs';
import worker from '../paper-worker.mjs';
import { resolveRbacAccount, writeRbacAccount } from '../rbac-account-store.mjs';

const URL_ROOT = 'https://mrxu.uk';
const API = '/api/v1/deeptutor';
const NODE = 'senior_math_c1_i1';
const OTHER_NODE = 'senior_math_c1_i2';
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ZkAAAAASUVORK5CYII=';
const ADMIN_CODE = 'test-deeptutor-admin';
const ANSWER = [
  '## ① 题眼诊断与教材溯源', '先判断两集合的交集，见人教 A 版必修第一册 P12。',
  '## ② 分步深度拆解', '逐一核对两个集合的公共元素。',
  '## ③ 考场秒杀口诀 / 万能答题模板', '交集找共同。',
  '## ④ 举一反三随堂检验', '用同样的方法处理下面的题。'
].join('\n');
const ASK = { stage: 'senior', subjectKey: 'math', nodeId: NODE, questionText: '求两个集合的交集。' };

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const path of ['schema.sql', 'migrations/20261204_four_role_accounts.sql',
    'migrations/20261213_deeptutor_sessions.sql', 'migrations/20261213_deeptutor_sessions.sql']) {
    sqlite.exec(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
  }

  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(source).get(...args) ?? null,
        all: async () => ({ results: sqlite.prepare(source).all(...args) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(source).run(...args).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const insertNode = sqlite.prepare(`INSERT OR IGNORE INTO manual_nodes
    (node_id, parent_id, stage, subject_key, subject_label, node_level, title)
    VALUES (?, ?, 'senior', 'math', '数学', ?, ?)`);
  insertNode.run('senior_math_c1', null, 1, '集合');
  insertNode.run(NODE, 'senior_math_c1', 2, '集合的交集');
  insertNode.run(OTHER_NODE, 'senior_math_c1', 2, '集合的并集');
  sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref, formula_or_template, trap_comparison)
    VALUES ('qa_card', 'math', ?, '答题模板', '集合的交集', '两个集合都出现的元素。', '人教 A 版必修第一册 P12',
      '逐一核对公共元素。', '[{"correct":"交集","trap":"并集"}]')`).run(NODE);
  const insert = sqlite.prepare(`INSERT INTO question_bank
    (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json,
      answer_text, analysis_text, text_hash, semantic_sig, source_file_name, review_status)
    VALUES (?, 'senior', 'math', ?, '基础', '选择', ?, '["共有 1 个","共有 2 个","共有 3 个"]',
      'B', '列出两个集合均包含的元素。', ?, ?, '集合基础母题', ?)`);
  insert.run('qa_mother_1', NODE, '两个集合有几个公共元素？', 'qhash1', 'qsig1', 'approved');
  insert.run('qa_mother_2', OTHER_NODE, '两个集合一共有几个不同元素？', 'qhash2', 'qsig2', 'approved');
  insert.run('qa_discarded', NODE, '作废练习。', 'qhash3', 'qsig3', 'discarded');

  const calls = [];
  const env = {
    DB, ADMIN_ACCESS_CODE: ADMIN_CODE, RBAC_STRICT_ACCOUNTS: 'true', PAPER_AI_ENABLED: 'true',
    AI: { async run(model, input) {
      calls.push({ model, input });
      if (!input.stream) return { response: ANSWER };
      const output = 'data: ' + JSON.stringify({ response: ANSWER }) + '\n\ndata: [DONE]\n\n';
      return new Response(output).body;
    } }
  };
  const administrator = { role: 'admin', studentId: 'admin' };
  async function create(role, loginName, fields) {
    return writeRbacAccount(DB, administrator, { role, loginName, displayName: loginName, ...fields });
  }
  const deps = {
    resolveAccessIdentity(request) {
      const code = request.headers.get('X-Paper-Access-Code');
      if (code === 'qa-trial') return { role: 'student', studentId: 'stu_trial_qa', trial: true };
      return code === ADMIN_CODE ? administrator : resolveRbacAccount(DB, code);
    },
    sameOrigin: request => request.headers.get('Origin') === URL_ROOT,
    readJsonBody: request => request.json(),
    reply: (data, status = 200) => Response.json(data, { status }),
    replyDocx: ({ bytes }) => new Response(bytes, {
      headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
    })
  };
  function call(path, { actor, body, stream, origin = URL_ROOT, mounted = false } = {}) {
    const url = new URL(API + path, URL_ROOT);
    const request = new Request(url, {
      method: body ? 'POST' : 'GET',
      headers: { ...(actor ? { 'X-Paper-Access-Code': actor.accessCode ?? actor } : {}),
        ...(body ? { 'Content-Type': 'application/json', Origin: origin } : {}),
        ...(stream ? { Accept: 'text/event-stream' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    return mounted ? worker.fetch(request, env) : handleDeepTutorQa(request, env, url, deps);
  }
  async function json(path, opts) {
    const response = await call(path, opts);
    return { status: response.status, body: await response.json() };
  }
  return { sqlite, calls, create, json, call, env };
}

test('英语流式答疑即时呈现笔试段落并拦截跨分片的听力题指令', { timeout: 5000 }, async t => {
  const { sqlite, create, call, env } = fixture(t);
  const student = await create('student', 'qa_english_stream', { userScene: 'senior_full' });
  const englishAsk = { stage: 'senior', subjectKey: 'en', questionText: '动词 listen 后面的介词怎么选？' };
  const encoder = new TextEncoder();
  const chunk = response => encoder.encode('data: ' + JSON.stringify({ response }) + '\n\n');
  let finish;
  env.AI.run = async () => new ReadableStream({
    start(controller) {
      controller.enqueue(chunk('## ① 题眼诊断与教材溯源\n辨析动词搭配。\n'));
      finish = () => {
        controller.enqueue(chunk('## ② 分步深度拆解\nListen to the fol'));
        controller.enqueue(chunk('lowing audio and answer the questions.\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      };
    }
  });
  const response = await call('/ask', { actor: student, body: englishAsk, stream: true });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const first = decoder.decode((await reader.read()).value);
  assert.match(first, /event: delta/);
  assert.match(first, /辨析动词搭配/);
  finish();
  let rest = '';
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) rest += decoder.decode(chunk.value);
  assert.match(rest, /ai_out_of_scope/);
  assert.doesNotMatch(rest, /following audio|Listen to the fol|event: done/);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM deeptutor_sessions').get().n, 0);

  env.AI.run = async () => new Response([
    chunk(ANSWER.replace('逐一核对两个集合的公共元素。', '例句 We listen carefully. 补全 I listen to music.')),
    encoder.encode('data: [DONE]\n\n')
  ].map(bytes => decoder.decode(bytes)).join('')).body;
  const allowed = await (await call('/ask', { actor: student, body: englishAsk, stream: true })).text();
  assert.match(allowed, /event: done/);
  assert.match(allowed, /I listen to music/);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM deeptutor_sessions').get().n, 1);
});

test('答疑引用 D1 教材卡、隐藏随堂题答案，并只记录一次消灯进度', async t => {
  const { sqlite, calls, create, json, call } = fixture(t);
  const actor = await create('student', 'qa_study', { userScene: 'senior_full' });
  const result = await json('/ask', { actor, body: ASK });
  assert.equal(result.status, 200, JSON.stringify(result.body));
  const { session } = result.body;
  const turn = session.messages[0];
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, MODEL);
  assert.match(JSON.stringify(calls[0].input.messages), /人教 A 版必修第一册 P12/);
  assert.match(JSON.stringify(calls[0].input.messages), /逐一核对公共元素/);
  assert.equal(turn.aiModel, MODEL);
  assert.equal(turn.sections.length, 4);
  assert.equal(turn.sources[0].kbId, 'qa_card');
  assert.equal(turn.practice.questionId, 'qa_mother_1');
  assert.equal(turn.practiceResult, null);
  assert.doesNotMatch(JSON.stringify(turn.practice), /answer|analysis/i);

  const reply = { sessionId: session.sessionId, turnId: turn.turnId, answer: 'B' };
  const graded = await json('/practice', { actor, body: reply });
  assert.equal(graded.status, 200, JSON.stringify(graded.body));
  const report = (await json('/session/' + session.sessionId, { actor })).body.session;
  assert.equal(report.messages[0].practiceResult.correct, true);
  assert.equal(report.messages[0].practiceResult.progressUpdated, true);
  assert.equal((await json('/practice', { actor, body: reply })).status, 200);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM user_qbank_submissions').get().count, 1);
  assert.equal(sqlite.prepare('SELECT node_id FROM user_qbank_node_progress').get().node_id, NODE);

  const docx = await call('/session/' + session.sessionId + '/export', { actor });
  assert.equal(docx.status, 200);
  assert.match(docx.headers.get('content-type'), /wordprocessingml/);
  const bytes = Buffer.from(await docx.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.ok(bytes.includes(Buffer.from('word/document.xml')));
});

test('DeepTutor 已登录学员可先转写图片或直接用照片进入四段式提问', async t => {
  const { create, env, calls, json, sqlite } = fixture(t);
  const actor = await create('student', 'qa_photo', { userScene: 'senior_full' });
  const teacher = await create('teacher', 'qa_photo_teacher', {});
  const rateKeys = [];
  let allow = true;
  env.PAPER_RATE_LIMITER = { async limit({ key }) { rateKeys.push(key); return { success: allow }; } };
  const teachingAi = env.AI.run;
  env.AI.run = async (model, input) => {
    if (model === MODEL) return teachingAi(model, input);
    calls.push({ model, input });
    assert.ok(input.messages.some(message => Array.isArray(message.content) &&
      message.content.some(part => part.type === 'image_url' && part.image_url.url === PHOTO)));
    return { response: {
      stem: '求图中两个集合的交集。', formulas: ['A \\cap B'],
      diagramFeatures: [{ type: 'geometry', description: '两个椭圆存在交叠区域。' }], needsReview: false
    } };
  };
  const scan = (identity, origin = URL_ROOT) => worker.fetch(new Request(URL_ROOT + '/api/v1/vision/ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin,
      ...(identity ? { 'X-Paper-Access-Code': identity.accessCode } : {}) },
    body: JSON.stringify({ stage: 'senior', subjectKey: 'math', imageDataUrl: PHOTO })
  }), env);
  assert.equal((await scan()).status, 401);
  assert.equal((await scan(teacher)).status, 403);
  assert.equal((await scan(actor, 'https://other.example')).status, 403);
  allow = false;
  assert.equal((await scan(actor)).status, 429);
  assert.equal(calls.length, 0);
  allow = true;
  const ocr = await scan(actor);
  assert.equal(ocr.status, 200);
  const transcription = await ocr.json();
  assert.equal(transcription.ok, true);
  assert.match(transcription.questionText, /求图中两个集合的交集/);
  assert.deepEqual(transcription.formulas, ['A \\cap B']);
  assert.match(rateKeys[0], /^deeptutor:photo:/);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM deeptutor_sessions').get().n, 0);
  const fromTranscript = await json('/ask', { actor, mounted: true, body: {
    stage: 'senior', subjectKey: 'math', questionText: transcription.questionText
  } });
  assert.equal(fromTranscript.status, 200, JSON.stringify(fromTranscript.body));
  const [transcribedTurn] = fromTranscript.body.session.messages;
  assert.equal(transcribedTurn.sections.length, 4);
  assert.equal(transcribedTurn.practice.questionId, 'qa_mother_1');

  const form = new FormData();
  form.set('stage', 'senior');
  form.set('subjectKey', 'math');
  form.set('questionText', '交叠部分表示什么？');
  form.set('image', new Blob([Buffer.from(PHOTO.split(',')[1], 'base64')], { type: 'image/png' }), 'math.png');
  const answer = await worker.fetch(new Request(URL_ROOT + API + '/ask', {
    method: 'POST', headers: { Origin: URL_ROOT, 'X-Paper-Access-Code': actor.accessCode }, body: form
  }), env);
  assert.equal(answer.status, 200);
  const { session } = await answer.json();
  const turn = session.messages[0];
  assert.equal(turn.sections.length, 4);
  assert.match(turn.questionText, /交叠部分表示什么/);
  assert.deepEqual(turn.photoRecognition, {
    stem: transcription.stem, formulas: transcription.formulas,
    diagramFeatures: transcription.diagramFeatures, needsReview: false
  });
  assert.match(rateKeys.at(-1), /^deeptutor:student:/);
  assert.equal(calls.filter(call => call.model === MODEL).length, 2);
});

test('同考点第二次追问产生卡壳记录，读取和写入保持四角色权限隔离', async t => {
  const { create, json } = fixture(t);
  const teacher = await create('teacher', 'qa_teacher');
  const outsider = await create('teacher', 'qa_outsider');
  const parent = await create('parent', 'qa_parent');
  const actor = await create('student', 'qa_followup', {
    userScene: 'senior_full', teacherAccountId: teacher.account.accountId, guardianAccountId: parent.account.accountId
  });
  const otherStudent = await create('student', 'qa_other', { userScene: 'senior_full' });
  const studentId = actor.account.studentId;
  const first = await json('/ask', { actor, body: ASK });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  const { sessionId } = first.body.session;
  const detail = '/session/' + sessionId;
  const list = '/sessions?studentId=' + encodeURIComponent(studentId);
  assert.deepEqual((await json(list, { actor: teacher })).body.sessions, []);
  assert.equal((await json(detail, { actor: otherStudent })).status, 403);
  assert.equal((await json(detail, { actor: parent })).status, 403);
  assert.equal((await json(list, { actor: outsider })).status, 403);
  assert.equal((await json('/ask', { actor: teacher, body: ASK })).status, 403);
  assert.equal((await json('/ask', { actor: ADMIN_CODE, body: ASK })).status, 403);
  assert.equal((await json('/ask', { actor, body: ASK, origin: 'https://unrelated.example' })).status, 403);

  const follow = { ...ASK, sessionId, questionText: '为什么只找两个集合共有的元素？' };
  const second = await json('/ask', { actor, body: follow });
  assert.equal(second.status, 200, JSON.stringify(second.body));
  assert.equal(second.body.session.followupCount, 1);
  assert.equal(second.body.session.isStuckHotspot, false);
  const third = await json('/ask', { actor, body: { ...follow, questionText: '可以再把集合交集的步骤拆开吗？' } });
  assert.equal(third.status, 200, JSON.stringify(third.body));
  assert.equal(third.body.session.followupCount, 2);
  assert.equal(third.body.session.isStuckHotspot, true);
  assert.equal((await json(list, { actor: teacher })).body.sessions[0].sessionId, sessionId);
  assert.equal((await json(detail, { actor: ADMIN_CODE })).body.session.sessionId, sessionId);
});

test('原有 Workers AI 流式解答会写入会话，原题不会被当作同源自测题', async t => {
  const { create, call, calls, json, sqlite } = fixture(t);
  sqlite.prepare("UPDATE question_bank SET source_file_name = '教材配套练习' WHERE q_id = 'qa_mother_2'").run();
  const actor = await create('student', 'qa_stream', { userScene: 'senior_full' });
  const response = await call('/ask', { actor, body: { ...ASK, sourceQuestionId: 'qa_mother_1' }, stream: true });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  const events = await response.text();
  assert.match(events, /event: delta\b/);
  assert.match(events, /event: done\b/);
  assert.equal(calls[0].input.stream, true);
  const history = await json('/sessions', { actor });
  assert.equal(history.body.sessions.length, 1);
  const { session } = (await json('/session/' + history.body.sessions[0].sessionId, { actor })).body;
  assert.equal(session.messages[0].practice.questionId, 'qa_mother_2');
  assert.equal(session.messages[0].practice.nodeId, OTHER_NODE);
});

test('关键词可定位教材卡，答错不推进消灯，访客与英语听力不会触发 AI', async t => {
  const { create, calls, json, sqlite } = fixture(t);
  const actor = await create('student', 'qa_keywords', { userScene: 'senior_full' });
  assert.equal((await json('/ask', { body: ASK })).status, 401);
  assert.equal((await json('/ask', { actor: 'qa-trial', body: ASK })).status, 403);
  assert.equal((await json('/ask', { actor, body: {
    stage: 'senior', subjectKey: 'en', questionText: '请讲解英语听力试题。'
  } })).status, 403);
  assert.equal(calls.length, 0);

  const response = await json('/ask', { actor, body: { stage: 'senior', subjectKey: 'math', questionText: '集合的交集怎么计算？' } });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const { session } = response.body;
  assert.equal(session.nodeId, NODE);
  const [{ turnId }] = session.messages;
  const graded = await json('/practice', { actor, body: { sessionId: session.sessionId, turnId, answer: 'A' } });
  assert.equal(graded.status, 200, JSON.stringify(graded.body));
  assert.equal(graded.body.practiceResult.correct, false);
  assert.equal(graded.body.practiceResult.progressUpdated, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM user_qbank_node_progress').get().count, 0);
});

test('Worker 入口只向授课老师开放所辖卡壳记录的 GET 请求', async t => {
  const { create, json, sqlite } = fixture(t);
  const teacher = await create('teacher', 'qa_worker_teacher');
  const parent = await create('parent', 'qa_worker_parent');
  const outsider = await create('teacher', 'qa_worker_outsider');
  const actor = await create('student', 'qa_worker_student', { userScene: 'senior_full',
    teacherAccountId: teacher.account.accountId, guardianAccountId: parent.account.accountId });
  const request = (path, opts) => json(path, { ...opts, mounted: true });
  const response = await request('/ask', { actor, body: ASK });
  assert.equal(response.status, 200, JSON.stringify(response.body));
  const { sessionId } = response.body.session;
  const list = '/sessions?studentId=' + actor.account.studentId;
  const detail = '/session/' + sessionId;
  assert.equal((await request('/sessions')).status, 401);
  assert.equal((await request(detail, { actor: teacher })).status, 403);
  sqlite.prepare('UPDATE deeptutor_sessions SET is_stuck_hotspot = 1, followup_count = 2 WHERE session_id = ?').run(sessionId);
  assert.equal((await request(list, { actor: teacher })).body.sessions[0].sessionId, sessionId);
  assert.equal((await request(detail, { actor: teacher })).status, 200);
  assert.equal((await request(detail, { actor: parent })).status, 403);
  assert.equal((await request(detail, { actor: outsider })).status, 403);
  assert.equal((await request(detail + '/export', { actor: teacher })).status, 403);
  assert.equal((await request('/ask', { actor: teacher, body: ASK })).status, 403);
  assert.equal((await request('/practice', { actor: teacher, body: {} })).status, 403);
});

