import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';

import worker from '../paper-worker.mjs';
import { addDaysIso, defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { getYesterdayFullVerifyHub } from '../art-sprint-loops.mjs';

const origin = 'https://mrxu.uk';
const endpoint = '/api/verify-handwriting';
const accessCode = 'stu-pass';
const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jBrsAAAAASUVORK5CYII=';
const pngDataUrl = 'data:image/png;base64,' + pngBase64;
const jpegBase64 = [
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIx',
  'wcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy',
  'MjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAw',
  'QFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkK',
  'FhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmq',
  'KjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEB',
  'AQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRob',
  'HBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOE',
  'hYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+P',
  'n6/9oADAMBAAIRAxEAPwD5/ooooA//2Q=='
].join('');
const today = defaultTodayShanghaiIso();
const yesterday = addDaysIso(today, -1);

function sqliteD1(sqlite) {
  function prepare(sql, values = []) {
    return {
      bind: (...args) => prepare(sql, args),
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } })
    };
  }
  return {
    prepare,
    async batch(statements) {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      return results;
    }
  };
}

function memoryBucket(objects) {
  return {
    async put(key, value, options = {}) {
      const bytes = new Uint8Array(await new Response(value).arrayBuffer());
      const object = {
        key,
        bytes,
        size: bytes.length,
        body: bytes,
        httpMetadata: options.httpMetadata || {},
        customMetadata: options.customMetadata || {},
        writeHttpMetadata(headers) {
          if (this.httpMetadata.contentType) headers.set('Content-Type', this.httpMetadata.contentType);
        }
      };
      objects.set(key, object);
      return object;
    },
    async get(key) {
      return objects.get(key) || null;
    },
    async list({ prefix = '', limit = 1000 } = {}) {
      const matches = [...objects.values()].filter(({ key }) => key.startsWith(prefix));
      return { objects: matches.slice(0, limit), truncated: matches.length > limit };
    },
    async delete(key) {
      objects.delete(key);
    }
  };
}

async function fixture(t, modelResponse) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const aiCalls = [];
  const objects = new Map();
  const env = {
    DB: sqliteD1(sqlite),
    DOWNLOADS_BUCKET: memoryBucket(objects),
    STUDENT_ACCESS_CODE: accessCode,
    PAPER_AI_ENABLED: 'true',
    CF_AI_PLAN_TYPE: 'free',
    CF_AI_DAILY_FREE_NEURONS: '10000',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    AI: {
      async run(model, payload) {
        aiCalls.push({ model, payload });
        const result = await modelResponse({ model, payload, objects });
        return typeof result === 'string' ? { response: result } : result;
      }
    },
    ASSETS: { fetch: async () => new Response('asset fallback', { status: 404 }) },
    __AI_SLEEP__: async () => {}
  };
  const initialized = await worker.fetch(new Request(origin + '/api/v1/art-sprint/profile?guestId=handwriting-test'), env);
  assert.equal(initialized.status, 200);
  return { env, sqlite, aiCalls, objects };
}

function addProfile(sqlite, profileId = 'profile_handwriting') {
  sqlite.prepare(
    'INSERT INTO art_student_profiles (profile_id, student_id, display_name, start_date, end_date) VALUES (?, ?, ?, ?, ?)'
  ).run(profileId, 'student_' + profileId, '手写核验测试', yesterday, addDaysIso(today, 20));
  return profileId;
}

function addTask(sqlite, { taskId, profileId, questionIds, dayIndex = 1 }) {
  sqlite.prepare(
    'INSERT INTO art_daily_tasks (task_id, profile_id, day_index, task_date, question_ids_json, status) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(taskId, profileId, dayIndex, addDaysIso(yesterday, dayIndex - 1), JSON.stringify(questionIds), dayIndex === 1 ? 'graded' : 'pending');
}

function addMathQuestion(sqlite, { qId, expectedAnswer, questionType = '填空' }) {
  sqlite.prepare(`
    INSERT INTO question_bank (
      q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text,
      answer_text, analysis_text, text_hash, semantic_sig, review_status
    ) VALUES (?, 'senior', 'math', 'senior_math_c1_i1', '基础', ?, ?, ?, ?, ?, ?, 'approved')
  `).run(qId, questionType, '写出答案：' + qId, expectedAnswer, '逐步计算。', 'hash_' + qId, 'sig_' + qId);
}

function addRecitation(sqlite, { logId, itemId, profileId, expectedAnswer, subject = 'en' }) {
  sqlite.prepare(`
    INSERT OR IGNORE INTO art_recitation_bank (item_id, subject_key, category, title, content_text, content_hash)
    VALUES (?, ?, '默写', '手写练习', ?, ?)
  `).run(itemId, subject, expectedAnswer, 'hash_' + itemId);
  sqlite.prepare(`
    INSERT INTO art_recitation_logs (
      log_id, profile_id, subject_key, item_id, title, content_text, assigned_date, verify_due_date
    ) VALUES (?, ?, ?, ?, '手写练习', ?, ?, ?)
  `).run(logId, profileId, subject, itemId, expectedAnswer, yesterday, today);
}

async function post(env, payload, code = accessCode) {
  const response = await worker.fetch(new Request(origin + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': code },
    body: JSON.stringify(payload)
  }), env);
  return { status: response.status, body: await response.json() };
}

function getTaskVerification(sqlite, taskId) {
  const row = sqlite.prepare('SELECT wrong_q_ids_json, task_packet_json FROM art_daily_tasks WHERE task_id = ?').get(taskId);
  return {
    wrongIds: JSON.parse(row.wrong_q_ids_json),
    statuses: JSON.parse(row.task_packet_json).verifiedQuestions || {}
  };
}

test('手写模型仅认出正确结论，不能代替要求的推导或写入过关记录', async t => {
  const { env, sqlite, objects } = await fixture(t, () => JSON.stringify({ passed: true, recognizedText: '4', feedback: '正确' }));
  const profileId = addProfile(sqlite);
  addMathQuestion(sqlite, { qId: 'require_steps', expectedAnswer: '4', questionType: '解答' });
  sqlite.prepare("UPDATE question_bank SET stem_text='请写出计算过程' WHERE q_id='require_steps'").run();
  addTask(sqlite, { taskId: 'task_steps', profileId, questionIds: ['require_steps'] });
  const result = await post(env, { taskType: 'math_subjective', itemId: 'require_steps',
    expectedAnswer: '4', imageBase64: 'data:image/jpeg;base64,' + jpegBase64 });
  assert.equal(result.body.pendingReview, true);
  assert.equal(result.body.passed, null);
  assert.match(result.body.feedback, /结论正确、过程待评/);
  assert.deepEqual(getTaskVerification(sqlite, 'task_steps'), { wrongIds: [], statuses: {} });
  assert.equal(objects.size, 0);
});

test('背诵核验统一英文大小写与全半角标点，保持现有背诵的红灯顺延', async t => {
  let recognized = '  Stereotyping，the group  ';
  const { env, sqlite, aiCalls, objects } = await fixture(t, () => recognized);
  let openAICalls = 0;
  Object.assign(env, {
    AI_ROUTING_MODE: 'openai_first',
    OPENAI_API_KEY: 'test-key',
    OPENAI_GRANT_NOMINAL_USD: '200',
    OPENAI_GRANT_VERIFIED_REMAINING_USD: '200',
    OPENAI_SITE_BUDGET_USD: '50',
    OPENAI_GRANT_EXPIRES_AT: addDaysIso(today, 365) + 'T00:00:00Z',
    __AI_FETCH__: async () => {
      openAICalls++;
      throw new Error('Unexpected OpenAI call for handwriting OCR');
    }
  });
  const profileId = addProfile(sqlite);
  addRecitation(sqlite, { logId: 'recit_en_log', itemId: 'recit_en_item', profileId, expectedAnswer: 'stereotyping,the group' });
  addRecitation(sqlite, { logId: 'recit_cn_log', itemId: 'recit_cn_item', profileId, expectedAnswer: '着我扁舟一叶', subject: 'cn' });

  const pass = await post(env, {
    taskType: 'recitation',
    itemId: 'recit_en_log',
    expectedAnswer: 'stereotyping,the group',
    imageBase64: pngBase64,
    strokesData: { recognizedText: 'untrusted client text' }
  });
  assert.equal(pass.status, 200, JSON.stringify(pass.body));
  assert.equal(pass.body.success, true);
  assert.equal(pass.body.passed, true);
  assert.equal(pass.body.recognizedText.trim(), recognized.trim());
  assert.equal(typeof pass.body.feedback, 'string');
  assert.equal(pass.body.imageUrl, null);
  assert.equal(sqlite.prepare("SELECT verify_status FROM art_recitation_logs WHERE log_id = 'recit_en_log'").get().verify_status, 'passed');

  recognized = '着我扁舟两叶';
  const fail = await post(env, {
    taskType: 'recitation',
    itemId: 'recit_cn_item',
    expectedAnswer: '着我扁舟一叶',
    imageBase64: pngDataUrl
  });
  assert.equal(fail.status, 200, JSON.stringify(fail.body));
  assert.equal(fail.body.success, true);
  assert.equal(fail.body.passed, false);
  assert.equal(fail.body.imageUrl, null);
  const failed = sqlite.prepare("SELECT verify_status, is_red_light FROM art_recitation_logs WHERE log_id = 'recit_cn_log'").get();
  assert.equal(failed.verify_status, 'failed');
  assert.equal(failed.is_red_light, 1);
  const rollover = sqlite.prepare("SELECT verify_status, is_red_light, track_type FROM art_recitation_logs WHERE parent_log_id = 'recit_cn_log'").get();
  assert.equal(rollover.verify_status, 'pending');
  assert.equal(rollover.is_red_light, 1);
  assert.equal(rollover.track_type, 'rollover_red');
  assert.equal(objects.size, 0);
  assert.equal(openAICalls, 0);
  assert.equal(aiCalls.length, 2);
  for (const { model, payload } of aiCalls) {
    assert.equal(model, '@cf/mistralai/mistral-small-3.1-24b-instruct');
    assert.ok(payload.max_tokens > 0 && payload.max_tokens <= 50);
    assert.ok(JSON.stringify(payload).includes(pngBase64));
    assert.ok(!JSON.stringify(payload).includes('stereotyping,the group'));
    assert.ok(!JSON.stringify(payload).includes('着我扁舟一叶'));
  }
});

test('数学客观题识别保留负号和小数点，错误沿原有路径进入错题本', async t => {
  let recognized = '１５';
  const { env, sqlite, aiCalls, objects } = await fixture(t, () => recognized);
  const profileId = addProfile(sqlite);
  const taskId = 'task_objective';
  addMathQuestion(sqlite, { qId: 'negative_value', expectedAnswer: '-15' });
  addMathQuestion(sqlite, { qId: 'decimal_value', expectedAnswer: '1.5' });
  addTask(sqlite, { taskId, profileId, questionIds: ['negative_value', 'decimal_value'] });
  addTask(sqlite, { taskId: 'task_follow_up', profileId, questionIds: [], dayIndex: 2 });

  const wrong = await post(env, {
    taskType: 'math_objective',
    itemId: 'negative_value',
    expectedAnswer: '-15',
    imageBase64: pngBase64
  });
  assert.equal(wrong.status, 200, JSON.stringify(wrong.body));
  assert.equal(wrong.body.passed, false);
  assert.equal(wrong.body.imageUrl, null);
  const entry = sqlite.prepare('SELECT status, source_task_id FROM art_wrong_book WHERE profile_id = ? AND q_id = ?').get(profileId, 'negative_value');
  assert.equal(entry.status, 'stubborn');
  assert.equal(entry.source_task_id, taskId);

  recognized = '１．５';
  const right = await post(env, {
    taskType: 'math_objective',
    itemId: 'decimal_value',
    expectedAnswer: '1.5',
    imageBase64: pngBase64
  });
  assert.equal(right.status, 200, JSON.stringify(right.body));
  assert.equal(right.body.passed, true);
  assert.equal(aiCalls.length, 2);
  assert.equal(objects.size, 0);
  assert.deepEqual(getTaskVerification(sqlite, taskId), {
    wrongIds: ['negative_value'],
    statuses: { negative_value: 'wrong', decimal_value: 'right' }
  });
});

test('数学解答题在视觉判分前存入 R2，返回受保护的可访问图片及至多 100 字反馈', async t => {
  const feedback = '第二步移项符号错误。' + '𠀀'.repeat(120);
  const { env, sqlite, objects } = await fixture(t, ({ payload, objects: saved }) => {
    assert.equal(saved.size, 1);
    assert.ok(JSON.stringify(payload).includes('先移项再求值'));
    assert.ok(JSON.stringify(payload).includes(jpegBase64));
    return JSON.stringify({ passed: false, recognizedText: 'x+3=5，所以 x=8', feedback });
  });
  const profileId = addProfile(sqlite);
  addMathQuestion(sqlite, { qId: 'equation_solution', expectedAnswer: '先移项再求值，x=2', questionType: '解答' });
  addTask(sqlite, { taskId: 'task_subjective', profileId, questionIds: ['equation_solution'] });
  const tableSchemas = sqlite.prepare("SELECT name, sql FROM sqlite_schema WHERE type = 'table' ORDER BY name");
  const originalTables = tableSchemas.all();

  const result = await post(env, {
    taskType: 'math_subjective',
    itemId: 'equation_solution',
    expectedAnswer: '先移项再求值，x=2',
    imageBase64: 'data:image/jpeg;base64,' + jpegBase64
  });
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.success, true);
  assert.equal(result.body.passed, false);
  assert.equal(result.body.recognizedText, 'x+3=5，所以 x=8');
  assert.ok(result.body.feedback.startsWith('第二步移项符号错误。'));
  assert.equal([...result.body.feedback].length, 100);
  assert.equal(objects.size, 1);

  const [key, stored] = [...objects.entries()][0];
  assert.match(key, /^handwriting\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.jpg$/);
  const [, date, reference, privateName] = key.split('/');
  assert.equal(stored.httpMetadata.contentType, 'image/jpeg');
  const imageUrl = new URL(result.body.imageUrl, origin);
  assert.equal(imageUrl.origin, origin);
  assert.ok(imageUrl.pathname.endsWith('/' + date + '/' + reference));
  assert.ok(!imageUrl.href.includes(privateName));
  const denied = await worker.fetch(new Request(imageUrl), env);
  assert.equal(denied.status, 401);
  const retrieved = await worker.fetch(new Request(imageUrl, { headers: { 'X-Paper-Access-Code': accessCode } }), env);
  assert.equal(retrieved.status, 200);
  assert.equal(retrieved.headers.get('Content-Type'), 'image/jpeg');
  assert.ok(retrieved.headers.get('Cache-Control').includes('no-store'));
  assert.equal(Buffer.from(await retrieved.arrayBuffer()).toString('base64'), jpegBase64);
  assert.deepEqual(getTaskVerification(sqlite, 'task_subjective'), {
    wrongIds: ['equation_solution'],
    statuses: { equation_solution: 'wrong' }
  });
  assert.deepEqual(tableSchemas.all(), originalTables);
});

test('缺失或有歧义的任务在 AI 调用前返回错误，显式任务归属仅更新对应档案', async t => {
  const { env, sqlite, aiCalls } = await fixture(t, () => '15');
  const profileId = addProfile(sqlite);
  const otherProfileId = addProfile(sqlite, 'profile_other');
  addMathQuestion(sqlite, { qId: 'shared_question', expectedAnswer: '15' });
  addTask(sqlite, { taskId: 'task_mine', profileId, questionIds: ['shared_question'] });
  addTask(sqlite, { taskId: 'task_other', profileId: otherProfileId, questionIds: ['shared_question'] });
  const payload = { taskType: 'math_objective', itemId: 'shared_question', expectedAnswer: '15', imageBase64: pngBase64 };

  const badImage = await post(env, { ...payload, imageBase64: 'not an image' });
  assert.equal(badImage.status, 400);
  const unauthorized = await post(env, payload, '');
  assert.equal(unauthorized.status, 401);
  const missing = await post(env, { ...payload, itemId: 'missing_question' });
  assert.equal(missing.status, 404, JSON.stringify(missing.body));
  const ambiguous = await post(env, payload);
  assert.equal(ambiguous.status, 409, JSON.stringify(ambiguous.body));
  const mismatch = await post(env, { ...payload, profileId, sourceTaskId: 'task_other' });
  assert.equal(mismatch.status, 404, JSON.stringify(mismatch.body));
  assert.equal(aiCalls.length, 0);

  const correct = await post(env, { ...payload, profileId, sourceTaskId: 'task_mine' });
  assert.equal(correct.status, 200, JSON.stringify(correct.body));
  assert.equal(correct.body.passed, true);
  assert.equal(aiCalls.length, 1);
  assert.deepEqual(getTaskVerification(sqlite, 'task_mine'), { wrongIds: [], statuses: { shared_question: 'right' } });
  assert.deepEqual(getTaskVerification(sqlite, 'task_other'), { wrongIds: [], statuses: {} });
});

test('无效的视觉判分不会将手写解答记为做错', async t => {
  const { env, sqlite, aiCalls, objects } = await fixture(t, () => JSON.stringify({
    passed: 'false', recognizedText: 'x=2', feedback: '无效判分结果'
  }));
  const profileId = addProfile(sqlite);
  addMathQuestion(sqlite, { qId: 'invalid_grade', expectedAnswer: 'x=2', questionType: '解答' });
  addTask(sqlite, { taskId: 'task_invalid_grade', profileId, questionIds: ['invalid_grade'] });

  const response = await post(env, {
    taskType: 'math_subjective',
    itemId: 'invalid_grade',
    expectedAnswer: 'x=2',
    imageBase64: pngBase64
  });
  assert.ok(response.status >= 500, JSON.stringify(response.body));
  assert.ok(aiCalls.length >= 1);
  assert.deepEqual(getTaskVerification(sqlite, 'task_invalid_grade'), { wrongIds: [], statuses: {} });
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM art_wrong_book').get().count, 0);
  assert.equal(objects.size, 0);
});

test('OCR 无法识别或达到输出上限时保留待核验状态', async t => {
  let modelResponse = '[[UNREADABLE]]';
  const { env, sqlite, aiCalls } = await fixture(t, () => modelResponse);
  const profileId = addProfile(sqlite);
  addRecitation(sqlite, { logId: 'unreadable_log', itemId: 'unreadable_item', profileId, expectedAnswer: 'stereotyping' });
  const payload = { taskType: 'recitation', itemId: 'unreadable_log', expectedAnswer: 'stereotyping', imageBase64: pngBase64 };

  const unreadable = await post(env, payload);
  assert.equal(unreadable.status, 422, JSON.stringify(unreadable.body));
  modelResponse = { response: 'stereotyping', finish_reason: 'length', usage: { completion_tokens: 50 } };
  const truncated = await post(env, payload);
  assert.ok(truncated.status >= 400, JSON.stringify(truncated.body));
  assert.equal(aiCalls.length, 2);
  const result = sqlite.prepare("SELECT verify_status, is_red_light FROM art_recitation_logs WHERE log_id = 'unreadable_log'").get();
  assert.equal(result.verify_status, 'pending');
  assert.equal(result.is_red_light, 0);
});

test('平板防误触手写板组件（仅pen/mouse忽略touch） + yesterdayHub答案透出 + 人工覆盖背诵结果', async t => {
  // 1. 测试 handwriting-pad.js 防误触与撤销/清空/白底导出
  const padCode = fs.readFileSync(path.join(process.cwd(), 'handwriting-pad.js'), 'utf8');
  const listeners = new Map();
  const wrapAttrs = new Map();
  const wrapEl = { setAttribute: (k, v) => wrapAttrs.set(k, v) };
  const fakeCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineCap: '',
    lineJoin: '',
    lineWidth: 0,
    save: () => {},
    restore: () => {},
    setTransform: () => {},
    scale: () => {},
    fillRect: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke: () => {}
  };
  const canvasEl = {
    clientWidth: 420,
    clientHeight: 100,
    width: 420,
    height: 100,
    dataset: { hwWidth: '3' },
    closest: () => wrapEl,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 420, height: 100 }),
    getContext: () => fakeCtx,
    setPointerCapture: () => {},
    releasePointerCapture: () => {},
    addEventListener: (ev, fn) => listeners.set(ev, fn),
    removeEventListener: (ev) => listeners.delete(ev),
    toDataURL: (mime) => `data:${mime};base64,FAKE_PAD_DATA`
  };
  const sandbox = {
    window: { devicePixelRatio: 1 },
    document: {
      createElement: () => ({
        width: 420,
        height: 100,
        getContext: () => fakeCtx,
        toDataURL: (mime) => `data:${mime || 'image/png'};base64,WHITE_BG_EXPORT`
      })
    },
    globalThis: null
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(padCode, sandbox);
  const pad = sandbox.MingshiHandwritingPad.mount(canvasEl);
  assert.equal(pad.isEmpty(), true);
  assert.equal(wrapAttrs.get('data-hw-empty'), '1');

  // Touch / 手掌触摸必须被忽略且绝不调用 preventDefault（保证手指可上下滑动）
  let touchPreventCalled = false;
  listeners.get('pointerdown')({ pointerType: 'touch', pointerId: 1, clientX: 50, clientY: 50, preventDefault: () => { touchPreventCalled = true; } });
  listeners.get('pointermove')({ pointerType: 'touch', pointerId: 1, clientX: 80, clientY: 60, preventDefault: () => { touchPreventCalled = true; } });
  listeners.get('pointerup')({ pointerType: 'touch', pointerId: 1 });
  assert.equal(touchPreventCalled, false, 'touch must NOT call preventDefault');
  assert.equal(pad.isEmpty(), true, 'touch must NOT draw strokes');
  assert.equal(pad.getInputMode(),'pen');
  pad.setInputMode('touch');
  listeners.get('pointerdown')({pointerType:'touch',pointerId:3,clientX:14,clientY:18});
  listeners.get('pointerdown')({pointerType:'touch',pointerId:4,isPrimary:false,clientX:50,clientY:58});
  listeners.get('pointermove')({pointerType:'touch',pointerId:3,clientX:40,clientY:18});
  listeners.get('pointerup')({pointerType:'touch',pointerId:3});
  assert.equal(pad.getStrokeCount(),1);
  assert.equal(pad.getStrokes()[0].points.length,2);
  pad.setInputMode('pen');
  assert.equal(pad.getStrokeCount(),1);
  assert.equal(pad.undo(),true);


  // Pen 与 Mouse 必须响应并记录笔迹
  let penPreventCalled = false;
  listeners.get('pointerdown')({ pointerType: 'pen', pointerId: 2, pressure: 0.6, clientX: 30, clientY: 40, preventDefault: () => { penPreventCalled = true; } });
  listeners.get('pointermove')({ pointerType: 'pen', pointerId: 2, pressure: 0.6, clientX: 90, clientY: 55, preventDefault: () => {} });
  listeners.get('pointerup')({ pointerType: 'pen', pointerId: 2 });
  assert.equal(penPreventCalled, true);
  assert.equal(pad.getStrokeCount(), 1);
  assert.equal(wrapAttrs.get('data-hw-empty'), '0');

  listeners.get('pointerdown')({ pointerType: 'mouse', button: 0, pointerId: 3, clientX: 110, clientY: 45, preventDefault: () => {} });
  listeners.get('pointermove')({ pointerType: 'mouse', pointerId: 3, clientX: 160, clientY: 65, preventDefault: () => {} });
  listeners.get('pointerup')({ pointerType: 'mouse', pointerId: 3 });
  assert.equal(pad.getStrokeCount(), 2);
  assert.ok(pad.toDataURL({ mimeType: 'image/jpeg' }).startsWith('data:image/jpeg;base64,'));

  assert.equal(pad.undo(), true);
  assert.equal(pad.getStrokeCount(), 1);
  pad.clear();
  assert.equal(pad.isEmpty(), true);
  assert.equal(wrapAttrs.get('data-hw-empty'), '1');

  // 2. yesterdayHub 必须透出 answer 供前端作为 expectedAnswer，且 allowOverride 可人工翻盘背诵状态
  const { env, sqlite } = await fixture(t, () => 'stereotyping');
  const profileId = addProfile(sqlite);
  addMathQuestion(sqlite, { qId: 'hub_math_obj', expectedAnswer: '-15', questionType: '填空' });
  addTask(sqlite, { taskId: 'hub_day1', profileId, questionIds: ['hub_math_obj'], dayIndex: 1 });
  addTask(sqlite, { taskId: 'hub_day2', profileId, questionIds: [], dayIndex: 2 });
  addRecitation(sqlite, { logId: 'override_recit_log', itemId: 'override_item', profileId, expectedAnswer: 'stereotyping' });

  const profRow = sqlite.prepare('SELECT * FROM art_student_profiles WHERE profile_id = ?').get(profileId);
  const hub = await getYesterdayFullVerifyHub(env.DB, { profileRow: profRow, activeTaskId: 'hub_day2' });
  assert.equal(hub.yesterdayQuestions[0].answer, '-15');

  // 先标记未过关（生成顺延红灯项）
  const rFail = await worker.fetch(new Request(origin + '/api/v1/art-sprint/recitation/verify-item', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': accessCode },
    body: JSON.stringify({ logId: 'override_recit_log', status: 'failed' })
  }), env);
  assert.equal(rFail.status, 200);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS cnt FROM art_recitation_logs WHERE parent_log_id = 'override_recit_log'").get().cnt, 1);

  // 带 allowOverride: true 人工改为已过关，应清理顺延待背项并更新状态
  const rOverride = await worker.fetch(new Request(origin + '/api/v1/art-sprint/recitation/verify-item', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Paper-Access-Code': accessCode },
    body: JSON.stringify({ logId: 'override_recit_log', status: 'passed', allowOverride: true })
  }), env);
  assert.equal(rOverride.status, 200);
  assert.equal(sqlite.prepare("SELECT verify_status, is_red_light FROM art_recitation_logs WHERE log_id = 'override_recit_log'").get().verify_status, 'passed');
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS cnt FROM art_recitation_logs WHERE parent_log_id = 'override_recit_log'").get().cnt, 0);
});
