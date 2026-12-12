import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import { getPublicCatalogPayload } from '../manual-catalog.mjs';
import { generateMemberCodes, isNodeStrategicLockedGray } from '../combat-upgrade-engine.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqliteDb.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqliteDb.prepare(sql).all(...bound) }),
        run: async () => {
          const info = sqliteDb.prepare(sql).run(...bound);
          return { meta: { changes: Number(info.changes || 0) } };
        }
      };
    };
    return {
      bind: (...args) => execWithBinds(args),
      first: async () => execWithBinds([]).first(),
      all: async () => execWithBinds([]).all(),
      run: async () => execWithBinds([]).run()
    };
  }
  return {
    prepare: (sql) => makePrepared(sql),
    batch: async (preparedList) => {
      const results = [];
      for (const p of preparedList) results.push(await p.run());
      return results;
    }
  };
}

function createMockR2Bucket() {
  const store = new Map();
  return {
    _store: store,
    put: async (key, value, opts = {}) => {
      const bytes = value instanceof Uint8Array
        ? value
        : new Uint8Array(await new Response(value).arrayBuffer());
      store.set(key, { bytes, httpMetadata: opts.httpMetadata || {}, customMetadata: opts.customMetadata || {} });
      return { key, size: bytes.byteLength };
    },
    get: async (key) => {
      const item = store.get(key);
      if (!item) return null;
      return {
        key,
        size: item.bytes.byteLength,
        body: item.bytes,
        httpMetadata: item.httpMetadata,
        customMetadata: item.customMetadata,
        arrayBuffer: async () => item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength)
      };
    },
    delete: async (key) => { store.delete(key); }
  };
}

function makeEnv(sqliteDb, bucket) {
  let aiCallCount = 0;
  return {
    _getAiCalls: () => aiCallCount,
    DB: createSqliteD1Adapter(sqliteDb),
    DOWNLOADS_BUCKET: bucket,
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'true',
    AI: {
      run: async () => {
        aiCallCount += 1;
        throw new Error('AI should NEVER be called in zero-AI combat upgrade!');
      }
    },
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

function seedQuestionsAndRecitations(sqliteDb) {
  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS question_bank (
      q_id TEXT PRIMARY KEY, stage TEXT NOT NULL, subject_key TEXT NOT NULL, manual_node_id TEXT,
      difficulty TEXT NOT NULL, question_type TEXT NOT NULL, stem_text TEXT NOT NULL,
      options_json TEXT DEFAULT '[]', answer_text TEXT NOT NULL, analysis_text TEXT NOT NULL,
      diagram_svg TEXT DEFAULT '', image_url TEXT DEFAULT '', listening_audio_url TEXT DEFAULT '',
      listening_script TEXT DEFAULT '', paper_year TEXT DEFAULT '', paper_region TEXT DEFAULT '',
      en_study_json TEXT DEFAULT '', hist_study_json TEXT DEFAULT '', politics_study_json TEXT DEFAULT '',
      math_study_json TEXT DEFAULT '', text_hash TEXT NOT NULL, semantic_sig TEXT NOT NULL,
      is_variant INTEGER NOT NULL DEFAULT 0, variant_of_id TEXT, source_file_name TEXT DEFAULT '',
      review_status TEXT NOT NULL DEFAULT 'approved', created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS art_recitation_bank (
      item_id TEXT PRIMARY KEY, subject_key TEXT NOT NULL, category TEXT NOT NULL, title TEXT NOT NULL,
      prompt_text TEXT NOT NULL DEFAULT '', content_text TEXT NOT NULL, memory_tip TEXT NOT NULL DEFAULT '',
      difficulty_tier TEXT NOT NULL DEFAULT '基础', priority_weight INTEGER NOT NULL DEFAULT 50,
      manual_node_id TEXT DEFAULT '', source_q_id TEXT DEFAULT '', source_type TEXT NOT NULL DEFAULT 'extracted_d1',
      content_hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const mathStudy = JSON.stringify({
    dim1_prerequisites: {
      textbookRef: '人教A版必修第一册 第1章',
      formulas: [{ name: '集合交并补', formula: 'A∩B={x|x∈A且x∈B}', whenToUse: '求公共元素时使用' }]
    },
    dim3_motherModel: {
      modelName: '数轴区间交并模型',
      mnemonic: '交集取公共，并集全合并',
      recognitionFeatures: ['不等式解集']
    },
    dim5_standardSolution: {
      steps: [{ stepTitle: '画数轴', content: '标出端点空心实心' }]
    },
    dim6_trapsAndChecks: {
      traps: [{ trapTitle: '端点等号遗漏', selfCheckAction: '单独验证端点是否取等' }]
    },
    dim8_graphAndVariants: {
      variantQuestion: {
        stem: '已知集合 A={x|x>1}，B={x|x<4}，则 A∩B=（ ）',
        options: ['A. {x|1<x<4}', 'B. {x|x>1}', 'C. {x|x<4}', 'D. R'],
        answer: 'A',
        hint: '取公共部分即可'
      }
    },
    dim9_masterNote: { goldenFormulas: '数形结合画数轴永不丢端点' }
  });

  for (let i = 1; i <= 6; i++) {
    sqliteDb.prepare(`
      INSERT INTO question_bank (
        q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text,
        options_json, answer_text, analysis_text, math_study_json, text_hash, semantic_sig, review_status
      ) VALUES (?, 'senior', 'math', ?, '基础', '选择', ?, ?, 'A', '按集合或函数基本定义直接求解即可。', ?, ?, ?, 'approved')
    `).run(
      `qb_math_${i}`,
      `senior_math_c1_i${i}`,
      `测试数学第${i}题：已知集合 A={1,2,3}，B={2,3,4}，则第${i}问 A∩B 的元素个数为（ ）`,
      JSON.stringify(['A. 2', 'B. 3', 'C. 4', 'D. 1']),
      mathStudy,
      `h_${i}`,
      `s_${i}`
    );
  }

  sqliteDb.prepare(`
    INSERT INTO art_recitation_bank (
      item_id, subject_key, category, title, prompt_text, content_text, memory_tip, priority_weight, manual_node_id, content_hash
    ) VALUES ('rec_en_1', 'en', '核心词汇', 'perseverance', '默写词义', 'perseverance n. 坚持不懈；毅力（搭配 with perseverance）', '坚持就是胜利', 95, 'senior_en_c1_i1', 'hash_rec_en_1')
  `).run();
  sqliteDb.prepare(`
    INSERT INTO art_recitation_bank (
      item_id, subject_key, category, title, prompt_text, content_text, memory_tip, priority_weight, manual_node_id, content_hash
    ) VALUES ('rec_pol_1', 'politics', '高频术语', '高质量发展', '默写采分点', '坚持新发展理念，推动经济实现质的有效提升和量的合理增长。', '记质与量', 92, 'senior_politics_c1_i1', 'hash_rec_pol_1')
  `).run();
}

async function callApi(env, path, { method = 'GET', body = null, code = '' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (code) headers['X-Paper-Access-Code'] = code;
  const req = new Request(`https://mrxu.uk${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  return await worker.fetch(req, env);
}

test('正式账号与派单联表时，状态、学科及学员类别筛选按派单数据生效', async t => {
  const sqliteDb = new DatabaseSync(':memory:');
  t.after(() => sqliteDb.close());
  sqliteDb.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const addStudent = sqliteDb.prepare('INSERT INTO users(student_id,user_scene,status) VALUES (?,?,?)');
  addStudent.run('dispatch-art', 'art_full', 'active');
  addStudent.run('dispatch-senior', 'senior_full', 'active');
  const addRequest = sqliteDb.prepare(`INSERT INTO teacher_help_requests
    (request_id,student_id,subject_key,node_id,need_teacher,status,updated_at) VALUES (?,?,?,?,?,?,?)`);
  addRequest.run('math-pending', 'dispatch-art', 'math', 'senior_math_c1_i1', 1, 'pending', '2026-12-03T04:00:00Z');
  addRequest.run('math-review', 'dispatch-art', 'math', 'senior_math_c1_i2', 0, 'second_review', '2026-12-03T05:00:00Z');
  addRequest.run('math-senior', 'dispatch-senior', 'math', 'senior_math_c1_i1', 1, 'pending', '2026-12-03T06:00:00Z');
  addRequest.run('en-pending', 'dispatch-art', 'en', 'senior_en_c1_i1', 1, 'pending', '2026-12-03T07:00:00Z');
  const addDispatch = sqliteDb.prepare(`INSERT INTO teacher_dispatch_handouts
    (dispatch_id,subject_key,title,student_ids_json,created_at) VALUES (?,?,'课堂派单',?,?)`);
  addDispatch.run('math-art-old', 'math', '["dispatch-art"]', '2026-12-02T04:00:00Z');
  addDispatch.run('math-art-new', 'math', '["dispatch-art"]', '2026-12-03T04:00:00Z');
  addDispatch.run('math-senior', 'math', '["dispatch-senior"]', '2026-12-03T05:00:00Z');
  addDispatch.run('en-art', 'en', '["dispatch-art"]', '2026-12-03T06:00:00Z');

  const env = makeEnv(sqliteDb, createMockR2Bucket());
  const route = '/api/v1/combat/admin/dispatch-board?subjectKey=math&category=art_full';
  assert.equal((await callApi(env, route, { code: 'stu-pass' })).status, 403);
  const all = await callApi(env, route, { code: 'adm-pass' });
  assert.equal(all.status, 200, await all.clone().text());
  const board = await all.json();
  assert.deepEqual(board.aggregatedNodes.flatMap(node => node.students.map(student => student.requestId)),
    ['math-review', 'math-pending']);
  assert.deepEqual(board.dispatches.map(dispatch => dispatch.dispatchId), ['math-art-new', 'math-art-old']);

  const filtered = await callApi(env, route + '&status=pending', { code: 'adm-pass' });
  assert.equal(filtered.status, 200, await filtered.clone().text());
  const pending = await filtered.json();
  assert.deepEqual(pending.aggregatedNodes.flatMap(node => node.students.map(student => student.requestId)), ['math-pending']);
  assert.deepEqual(pending.secondReviewQueue, []);
});

test('学员类别迁移保留师生数据与激活码预分配，重复执行结果一致', () => {
  const sqliteDb = new DatabaseSync(':memory:');
  sqliteDb.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE users (student_id TEXT PRIMARY KEY,user_scene TEXT NOT NULL,subject_keys_json TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE TABLE member_activation_codes (code TEXT PRIMARY KEY);`);
  const legacy = [['weekend_burst', 'senior_burst'], ['full_time', 'art_full'], ['gaokao_full', 'senior_full'],
    ['online_member', 'online_member'], ['qbank_practice', 'qbank_practice'], ['junior_burst', 'junior_burst'],
    ['zhongkao_full', 'zhongkao_full']];
  const insert = sqliteDb.prepare('INSERT INTO users VALUES (?,?,?,?)');
  for (const [index, [previous]] of legacy.entries()) insert.run(String(index), previous, '["math"]', '2026-11-10');
  const migrate = readFileSync(new URL('../migrations/20261204_student_categories.sql', import.meta.url), 'utf8');
  sqliteDb.exec(migrate);
  sqliteDb.exec(`INSERT INTO member_activation_codes(code) VALUES ('test-code');
    INSERT INTO member_activation_scene_presets VALUES ('test-code','junior_burst','["math"]');`);
  sqliteDb.exec(migrate);
  assert.deepEqual(sqliteDb.prepare('SELECT user_scene,subject_keys_json,updated_at FROM users ORDER BY student_id').all().map(Object.values),
    legacy.map(([, current]) => [current, '["math"]', '2026-11-10']));
  assert.equal(sqliteDb.prepare('SELECT user_scene FROM member_activation_scene_presets WHERE code=?').get('test-code').user_scene, 'junior_burst');
  assert.throws(() => sqliteDb.prepare('INSERT INTO users VALUES (?,?,?,?)').run('last', 'weekend_burst', '[]', '2026-11-10'), /CHECK constraint failed/);
});

test('五类学员预分配激活、学段锁和单科权限互相隔离', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  sqliteDb.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const env = makeEnv(sqliteDb, createMockR2Bucket());
  const juniorMath = getPublicCatalogPayload().junior.math.chapters.flatMap(chapter => chapter.items);
  const linkedNodeIds = new Set(juniorMath.filter(node => node.foundationBridge && node.bridge?.nodeIds?.length).map(node => node.nodeId));
  const linkedNode = [...linkedNodeIds][0];
  const unlinkedNode = juniorMath.find(node => !linkedNodeIds.has(node.nodeId)).nodeId;
  const categories = [
    ['junior_burst', 'junior', '初中单科爆破', 'weekend_burst'],
    ['senior_burst', 'senior', '高中单科爆破', 'weekend_burst'],
    ['senior_full', 'senior', '高中全脱产', 'full_time'],
    ['art_full', 'art_culture', '艺考生全脱产', 'full_time'],
    ['zhongkao_full', 'junior', '中考冲刺全脱产', 'full_time']
  ];
  for (const action of ['generate', 'revoke']) {
    const retired = await callApi(env, '/api/v1/combat/admin/codes/' + action, {
      method: 'POST', code: 'adm-pass', body: { count: 1 }
    });
    assert.equal(retired.status, 410);
  }
  const historical = (await generateMemberCodes(env.DB, { count: 1 })).codes[0].code;
  const history = await (await callApi(env, '/api/v1/combat/admin/codes/list', { code: 'adm-pass' })).json();
  assert.equal(history.codes[0].readOnly, true);
  assert.equal(history.codes[0].code, undefined);
  assert.equal(history.codes[0].suffix, historical.slice(-4));
  assert.equal((await callApi(env, '/api/v1/auth/verify', {
    method: 'POST', body: { accessCode: historical, role: 'student' }
  })).status, 200);
  for (const [category, stage, label, mode] of categories) {
    const subjects = category === 'senior_burst' ? ['en'] : mode === 'weekend_burst' ? ['math'] : [];
    const issued = await callApi(env, '/api/v1/membership/admin/codes', {
      method: 'POST', code: 'adm-pass', body: { kind: 'access', count: 1, planLevel: 'member', userScene: category, subjectKeys: subjects }
    });
    assert.equal(issued.status, 201);
    const activation = { code: (await issued.json()).codes[0] };
    assert.equal(sqliteDb.prepare('SELECT user_scene FROM member_activation_scene_presets WHERE code=?').get(activation.code).user_scene, category);
    const verified = await callApi(env, '/api/v1/auth/verify', {
      method: 'POST', body: { accessCode: activation.code, role: 'student' }
    });
    assert.equal(verified.status, 200);
    const account = await verified.json();
    assert.equal(account.user_scene, category);
    assert.equal(account.lockedStage, stage);
    assert.equal(account.sceneMode, mode);
    assert.equal(account.categoryLabel, label);
    assert.deepEqual(account.subjectKeys, subjects);
    const disallowedStage = stage === 'junior' ? 'senior' : 'junior';
    const unboundCatalog = await callApi(env, `/api/qbank/catalog?stage=${disallowedStage}&subjectKey=${stage === 'junior' ? 'math' : 'cn'}`, { code: activation.code });
    assert.equal(unboundCatalog.status, 403, `${category} must reject the other bank stage`);
    if (category === 'junior_burst') {
      const unboundSubject = await callApi(env, `/api/qbank/catalog?stage=${stage}&subjectKey=cn`, { code: activation.code });
      assert.equal(unboundSubject.status, 403);
      assert.deepEqual(account.allowedSubjectKeys, ['math']);
    }
    if (stage !== 'junior') {
      const related = await callApi(env, '/api/qbank/catalog?stage=junior&subjectKey=math', { code: activation.code });
      assert.equal(related.status, 200);
      const catalog = await related.json();
      assert.equal(catalog.stage, 'junior');
      assert.deepEqual(new Set(catalog.volumes.flatMap(volume => volume.chapters.flatMap(chapter => chapter.nodes.map(node => node.id)))), linkedNodeIds);
      const nodeQuestions = `/api/v1/manual/node-questions?nodeId=`;
      assert.equal((await callApi(env,nodeQuestions+linkedNode,{code:activation.code})).status,200);
      const rejected = await callApi(env,nodeQuestions+unlinkedNode,{code:activation.code});
      assert.equal(rejected.status,403);
      assert.equal((await rejected.json()).error,'related_node_not_allowed');
      const plan = await callApi(env,'/api/plan/generate',{ method:'POST',code:activation.code,
        body:{stage:'junior',subject:'math',startScore:40,targetScore:50} });
      assert.equal(plan.status,403);
      if (category === 'senior_burst') {
        const nine = ['cn','math','en','phys','chem','bio','politics','hist','geo'];
        assert.deepEqual(new Set(account.allowedSubjectKeys), new Set(nine));
        for (const subjectKey of nine) {
          const response = await callApi(env, `/api/qbank/catalog?stage=senior&subjectKey=${subjectKey}`, { code: activation.code });
          assert.equal(response.status, 200, subjectKey);
          assert.equal((await response.json()).subjectKey, subjectKey);
        }
        const alternatePlan = await callApi(env,'/api/plan/generate',{ method:'POST',code:activation.code,
          body:{stage:'senior',subject:'phys',startScore:28,targetScore:45} });
        assert.equal(alternatePlan.status, 200);
      }
    }
  }
  assert.equal(env._getAiCalls(), 0);
});

test('实战四大场景增量闭环全链路验收（零AI损耗 + 合规文案 + 变灯验收 + 战略弃考 + 反刍 + 战报 + 会员激活码）', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  seedQuestionsAndRecitations(sqliteDb);
  const bucket = createMockR2Bucket();
  const env = makeEnv(sqliteDb, bucket);

  const campCodes = await (await callApi(env, '/api/v1/membership/admin/codes', {
    method: 'POST', code: 'adm-pass', body: { kind: 'access', count: 2, planLevel: 'camp_member', userScene: 'art_full', subjectKeys: [] }
  })).json();
  const [campA, campB] = await Promise.all(campCodes.codes.map((item, index) => (
    callApi(env, '/api/v1/combat/member/redeem', {
      method: 'POST', body: { code: item, studentAlias: index === 0 ? '张艺考' : '李美术' }
    }).then(response => response.json())
  )));
  assert.equal(campA.user_scene, 'art_full');
  assert.equal(campB.user_scene, 'art_full');

  // ==================== 模块一：呼叫老师 -> 后台按科聚合派单 -> .docx生成 -> 课后变灯验收 ====================
  const h1 = await callApi(env, '/api/v1/combat/help-request', {
    method: 'POST',
    code: campA.accessToken,
    body: {
      studentId: campA.studentId,
      studentName: '张艺考',
      subjectKey: 'math',
      nodeId: 'senior_math_c1_i1',
      nodeTitle: '集合的含义与基本运算',
      wrongQIds: ['qb_math_1'],
      reasonTags: ['看解析仍不懂', '计算步骤卡壳']
    }
  });
  assert.equal(h1.status, 200);
  const h1Json = await h1.json();
  assert.equal(h1Json.needTeacher, 1);
  const progressSql = 'SELECT light_status, need_teacher, teacher_note FROM student_manual_progress WHERE student_id = ? AND node_id = ?';
  const blockedProgress = sqliteDb.prepare(progressSql).get(campA.studentId, 'senior_math_c1_i1');
  assert.equal(blockedProgress.need_teacher, 1);
  assert.match(blockedProgress.teacher_note, /计算步骤卡壳/);

  const h2 = await callApi(env, '/api/v1/combat/help-request', {
    method: 'POST',
    code: campB.accessToken,
    body: {
      studentId: campB.studentId,
      studentName: '李美术',
      subjectKey: 'math',
      nodeId: 'senior_math_c1_i1',
      nodeTitle: '集合的含义与基本运算',
      wrongQIds: ['qb_math_2'],
      reasonTags: ['概念不清']
    }
  });
  assert.equal(h2.status, 200);

  // 非管理员访问后台派单台必须被 403 拦截
  const unauthBoard = await callApi(env, '/api/v1/combat/admin/dispatch-board?subjectKey=math', { code: 'stu-pass' });
  assert.equal(unauthBoard.status, 403);

  // 管理员查看按科聚合红灯派单台（应按卡壳人数从高到低排序，明确列出学生与错题编号）
  const boardRes = await callApi(env, '/api/v1/combat/admin/dispatch-board?subjectKey=math', { code: 'adm-pass' });
  assert.equal(boardRes.status, 200);
  const board = await boardRes.json();
  assert.equal(board.aggregatedNodes.length, 1);
  assert.equal(board.aggregatedNodes[0].stuckCount, 2);
  assert.ok(board.aggregatedNodes[0].students.every(student => student.categoryLabel === '艺考生全脱产'));
  assert.ok(board.aggregatedNodes[0].students.some(s => s.studentName === '张艺考' && s.wrongQIds.includes('qb_math_1')));

  // 管理员一键生成《面授攻坚讲义》并校验 .docx ZIP 头
  const dispRes = await callApi(env, '/api/v1/combat/admin/dispatch-handout', {
    method: 'POST',
    code: 'adm-pass',
    body: {
      subjectKey: 'math',
      category: 'art_full',
      nodeIds: ['senior_math_c1_i1'],
      teacherName: '许老师'
    }
  });
  assert.equal(dispRes.status, 200, await dispRes.clone().text());
  const dispJson = await dispRes.json();
  assert.ok(dispJson.dispatch.dispatchId.startsWith('disp_'));
  assert.equal(dispJson.dispatch.units[0].acceptanceQuestions.length, 2, '每考点必须包含 2 道同源变式验收题');

  const docxRes = await callApi(env, dispJson.docxDownloadUrl, { code: 'adm-pass' });
  assert.equal(docxRes.status, 200);
  const docxBytes = new Uint8Array(await docxRes.arrayBuffer());
  assert.ok(Buffer.from(docxBytes).includes(Buffer.from('艺考生全脱产')));
  assert.equal(docxBytes[0], 0x50);
  assert.equal(docxBytes[1], 0x4B);
  assert.equal(docxBytes[2], 0x03);
  assert.equal(docxBytes[3], 0x04);

  // 课后验收 ≥ 80%：清除 need_teacher 并转绿/黄，记录有效交付
  const accQs = dispJson.dispatch.units[0].acceptanceQuestions;
  const pendingReview = await callApi(env, '/api/v1/combat/dispatch-acceptance/submit', {
    method: 'POST', code: campA.accessToken, body: { dispatchId: dispJson.dispatch.dispatchId }
  });
  assert.equal(pendingReview.status, 409);
  const confirmedLesson = await callApi(env, '/api/v1/combat/admin/dispatch-mark-lectured', {
    method: 'POST', code: 'adm-pass', body: { dispatchId: dispJson.dispatch.dispatchId }
  });
  assert.equal(confirmedLesson.status, 200);
  const passRes = await callApi(env, '/api/v1/combat/dispatch-acceptance/submit', {
    method: 'POST',
    code: campA.accessToken,
    body: {
      dispatchId: dispJson.dispatch.dispatchId,
      studentId: campA.studentId,
      studentName: '张艺考',
      mode: 'handwriting',
      answers: accQs.map(q => ({ qId: q.qId, isCorrect: true }))
    }
  });
  assert.equal(passRes.status, 200);
  const passJson = await passRes.json();
  assert.equal(passJson.overallAccuracy, 100);
  assert.equal(passJson.deliveryStatus, 'effective_delivery');
  assert.equal(passJson.nodeOutcomes[0].nextLight, 'green');
  const replayAcceptance = (extra = {}) => callApi(env, '/api/v1/combat/dispatch-acceptance/submit', {
    method: 'POST', code: campA.accessToken,
    body: { dispatchId: dispJson.dispatch.dispatchId, studentId: campA.studentId, roundId: 'initial',
      submissionId: 'final', answers: accQs.map(q => ({ qId: q.qId, isCorrect: true })), ...extra }
  });
  const replayBody = await (await replayAcceptance()).json();
  assert.equal(replayBody.replayed, true);
  assert.equal(replayBody.acceptanceId, passJson.acceptanceId);
  assert.equal((await replayAcceptance({ studentId: campB.studentId })).status, 403);
  assert.equal((await replayAcceptance({ answers: [{ qId: accQs[0].qId, isCorrect: 'false' }] })).status, 400);
  assert.equal((await replayAcceptance({ answers: [{ qId: 'not-assigned', isCorrect: true }] })).status, 400);
  assert.equal((await replayAcceptance({ answers: accQs.map(q => ({ qId: q.qId, isCorrect: false })) })).status, 409);
  assert.equal(sqliteDb.prepare('SELECT effective_delivery_count FROM teacher_dispatch_handouts WHERE dispatch_id=?')
    .get(dispJson.dispatch.dispatchId).effective_delivery_count, 1);

  const rowA = sqliteDb.prepare(`SELECT need_teacher, status FROM teacher_help_requests WHERE student_id = ?`).get(campA.studentId);
  assert.equal(rowA.need_teacher, 0);
  assert.equal(rowA.status, 'passed');
  const passedProgress = sqliteDb.prepare(progressSql).get(campA.studentId, 'senior_math_c1_i1');
  assert.equal(passedProgress.need_teacher, 0);
  assert.equal(passedProgress.light_status, 'green');

  // 课后验收 < 80%：保留红灯与 need_teacher=1，并自动归入“待二次复盘”
  const failRes = await callApi(env, '/api/v1/combat/dispatch-acceptance/submit', {
    method: 'POST',
    code: campB.accessToken,
    body: {
      dispatchId: dispJson.dispatch.dispatchId,
      studentId: campB.studentId,
      studentName: '李美术',
      mode: 'print',
      answers: accQs.map((q, i) => ({ qId: q.qId, isCorrect: i === 0 })) // 50% < 80%
    }
  });
  assert.equal(failRes.status, 200);
  const failJson = await failRes.json();
  assert.equal(failJson.overallAccuracy, 50);
  assert.equal(failJson.deliveryStatus, 'second_review');

  const boardAfter = await (await callApi(env, '/api/v1/combat/admin/dispatch-board?subjectKey=math', { code: 'adm-pass' })).json();
  assert.ok(boardAfter.secondReviewQueue.some(item => item.studentId === campB.studentId));

  // ==================== 模块二：战略弃考(locked_gray) & 次日早读15分钟强制反刍 ====================
  const tier350 = await (await callApi(env, '/api/v1/combat/target-tier', {
    method: 'POST',
    code: campA.accessToken,
    body: { studentId: campA.studentId, targetScoreTier: 350 }
  })).json();
  const tier450 = await (await callApi(env, '/api/v1/combat/target-tier', {
    method: 'POST',
    code: campA.accessToken,
    body: { studentId: campA.studentId, targetScoreTier: 450 }
  })).json();
  assert.ok(tier350.lockedCount > tier450.lockedCount, '350分档应比450分档屏蔽更多超纲压轴考点');
  assert.ok(tier350.effectiveTotal < tier350.rawTotal, '战略弃考考点应从有效总灯数分母中剔除');

  const rumBefore = await (await callApi(env, '/api/v1/combat/rumination/status', { code: campA.accessToken })).json();
  assert.equal(rumBefore.required, true);
  assert.equal(rumBefore.unlocked, false);
  assert.ok(rumBefore.wrongQuestions.length >= 1);
  assert.ok(rumBefore.recitationClozeItems.length >= 1);

  const rumDone = await (await callApi(env, '/api/v1/combat/rumination/complete', {
    method: 'POST',
    code: campA.accessToken,
    body: {
      payload: {
        date: rumBefore.ruminationDate,
        wrongAnswers: rumBefore.wrongQuestions.map(q => ({ id: q.qId, answer: q.answer, confirmed: true })),
        recitationAnswers: rumBefore.recitationClozeItems.map(item => ({
          id: item.itemId,
          answers: (item.clozeAnswers || []).map(a => typeof a === 'string' ? a : a.answer),
          confirmed: true
        }))
      }
    }
  })).json();
  assert.equal(rumDone.unlocked, true);

  const rumAfter = await (await callApi(env, '/api/v1/combat/rumination/status', { code: campA.accessToken })).json();
  assert.equal(rumAfter.unlocked, true);

  // ==================== 模块三：单次学习/消灯效果战报 ====================
  const brRes = await (await callApi(env, '/api/v1/combat/battle-report/generate', {
    method: 'POST',
    code: campA.accessToken,
    body: {
      studentId: campA.studentId,
      studentAlias: '张艺考',
      subjectKey: 'math',
      subjectLabel: '高中数学',
      period: 'daily',
      beforeCounts: { red: 8, yellow: 4, green: 10, gray: 20 },
      afterCounts: { red: 2, yellow: 5, green: 15, gray: 20 },
      masteredNodes: [{ title: '集合运算', subjectLabel: '数学', lightLabel: '🟢 转绿过关' }],
      estimatedGainMin: 15,
      estimatedGainMax: 22
    }
  })).json();
  assert.equal(brRes.ok, true);
  assert.equal(brRes.report.brandFooter, '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）');

  assert.equal(brRes.report.title, '艺考生全脱产每日学习效果战报');
  assert.equal(brRes.report.beforeCounts.red, 1, '战报从 D1 读取，避免采用客户端提交的灯数');
  assert.equal(brRes.report.turnedGreenCount, 1);
  const ownReport = `/api/v1/combat/battle-report/${brRes.report.reportId}`;
  assert.equal((await callApi(env, ownReport, { code: campA.accessToken })).status, 200);
  assert.equal((await callApi(env, ownReport, { code: campB.accessToken })).status, 404);
  assert.equal((await callApi(env, dispJson.docxDownloadUrl)).status, 401);

  // ==================== 模块四：访客极速测 + 示例九维讲义导出 + 会员激活码 + 7天滞留引导 ====================
  const qtRes = await (await callApi(env, '/api/v1/combat/guest/quick-test?subjectKey=math&count=6')).json();
  assert.equal(qtRes.ok, true);
  assert.ok(qtRes.questions.length >= 5 && qtRes.questions.length <= 6);
  assert.ok(qtRes.protectedCount > 0);

  const sampleDocxRes = await callApi(env, '/api/v1/combat/guest/sample-handout-docx', {
    method: 'POST',
    body: { subjectKey: 'math' }
  });
  assert.equal(sampleDocxRes.status, 200);
  const sampleBytes = new Uint8Array(await sampleDocxRes.arrayBuffer());
  assert.equal(sampleBytes[0], 0x50);
  assert.equal(sampleBytes[1], 0x4B);

  const guestBind = await callApi(env, '/api/v1/combat/guest/bind', {
    method: 'POST',
    body: {
      phone: '13800000000', stage: 'senior', subjectKey: 'math', targetScore: 400,
      answers: qtRes.questions.map(q => ({ questionId: q.qId, answer: q.answer }))
    }
  });
  assert.equal(guestBind.status, 201);
  const trial = await guestBind.json();
  assert.equal(trial.user_scene, 'online_member');
  assert.ok(trial.accessToken);
  const sceneHandoutPath = '/api/v1/combat/scene-handout/docx';
  const firstTrialHandout = await callApi(env, sceneHandoutPath, {
    method: 'POST', code: trial.accessToken,
    body: { stage: 'senior', subjectKey: 'math', nodeIds: ['senior_math_c1_i1'] }
  });
  assert.equal(firstTrialHandout.status, 200);
  assert.match(firstTrialHandout.headers.get('Content-Type'), /openxmlformats/);
  const secondTrialHandout = await callApi(env, sceneHandoutPath, {
    method: 'POST', code: trial.accessToken,
    body: { stage: 'senior', subjectKey: 'math', nodeIds: ['senior_math_c1_i1'] }
  });
  assert.equal(secondTrialHandout.status, 403);
  const updateSceneBody = { studentId: trial.studentId, userScene: 'weekend_burst', subjectKeys: ['math', 'en'], targetScore: 430 };
  const scenePatch = await callApi(env, '/api/v1/combat/admin/users/update', {
    method: 'POST', code: 'adm-pass', body: updateSceneBody
  });
  assert.equal(scenePatch.status, 200);
  const status = await (await callApi(env, '/api/v1/auth/status', { code: trial.accessToken })).json();
  assert.equal(status.user_scene, 'senior_burst');
  assert.equal(status.lockedStage, 'senior');
  assert.deepEqual(status.subjectKeys, ['math', 'en']);
  const userPage = await (await callApi(env, `/api/v1/combat/admin/users?q=${trial.studentId}`, { code: 'adm-pass' })).json();
  assert.equal(userPage.users[0].userScene, 'senior_burst');
  assert.equal(userPage.users[0].targetScore, 430);
  assert.equal(userPage.users[0].targetScoreTier, 450);
  const helpWeekend = await callApi(env, '/api/v1/combat/help-request', {
    method: 'POST', code: trial.accessToken,
    body: { subjectKey: 'math', nodeId: 'senior_math_c1_i1', wrongQIds: ['qb_math_1'], reasonTags: ['概念不清'] }
  });
  assert.equal(helpWeekend.status, 200);
  const helpOtherSubject = await callApi(env, '/api/v1/combat/help-request', {
    method: 'POST', code: trial.accessToken,
    body: { subjectKey: 'hist', nodeId: 'senior_hist_c1_i1' }
  });
  assert.equal(helpOtherSubject.status, 200);
  const historyDispatch = await callApi(env, '/api/v1/combat/admin/dispatch-board?subjectKey=hist&category=senior_burst', { code: 'adm-pass' });
  assert.equal(historyDispatch.status, 200);
  assert.ok((await historyDispatch.json()).aggregatedNodes.some(row => row.nodeId === 'senior_hist_c1_i1'));
  sqliteDb.prepare("UPDATE question_bank SET variant_of_id = 'qb_math_1' WHERE q_id = 'qb_math_2'").run();
  const orderedVariants = await callApi(env, '/api/v1/combat/wrong-book/variants', {
    method: 'POST', code: trial.accessToken,
    body: { stage: 'senior', subjectKey: 'math', questionIds: ['qb_math_1'] }
  });
  assert.equal(orderedVariants.status, 200);
  assert.equal((await orderedVariants.json()).questions[0].qId, 'qb_math_2');
  sqliteDb.prepare(`INSERT INTO question_bank
    (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json,
     answer_text, analysis_text, text_hash, semantic_sig, review_status)
    VALUES ('qb_hist_1', 'senior', 'hist', 'senior_hist_c1_i1', '基础', '选择', '下列何者可作为文献史料？',
      '["A. 地方志", "B. 当代想象图"]', 'A', '地方志有文字记录。', 'burst_hist_hash', 'burst_hist_sig', 'approved')`).run();
  const otherSubject = await callApi(env, '/api/v1/combat/scene-handout/preview', {
    method: 'POST', code: trial.accessToken,
    body: { stage: 'senior', subjectKey: 'hist', nodeIds: ['senior_hist_c1_i1'] }
  });
  assert.equal(otherSubject.status, 200);

  // 管理员生成激活码
  const codeGenRes = await (await callApi(env, '/api/v1/membership/admin/codes', {
    method: 'POST',
    code: 'adm-pass',
    body: { kind: 'access', userScene: 'online_member', subjectKeys: [], count: 2, durationDays: 90, planLevel: 'member', batchNote: '线上会员测试' }
  })).json();
  assert.equal(codeGenRes.codes.length, 2);
  const activeCode = codeGenRes.codes[0];

  // 学员兑换激活码
  const redeemRes = await (await callApi(env, '/api/v1/combat/member/redeem', {
    method: 'POST',
    body: { code: activeCode, studentId: 'stu_member_01', studentAlias: '自学会员小王' }
  })).json();
  assert.equal(redeemRes.verified, true);
  assert.equal(redeemRes.memberLevel, 'member');

  // 凭会员激活码可直接访问需要鉴权的 /api/v1/bootstrap（或 /api/v1/auth/verify）
  const verifyMember = await callApi(env, '/api/v1/auth/verify', {
    method: 'POST',
    body: { accessCode: activeCode, role: 'student' }
  });
  assert.equal(verifyMember.status, 200);

  // 单科累计红灯 > 15 且连续 >= 7 天未消灯触发线下温和提示
  const oldDate = new Date(Date.now() - 10 * 86400 * 1000).toISOString();
  const fakeNodeStats = {};
  const activeNodes = getPublicCatalogPayload().senior.math.chapters.flatMap(chapter => chapter.items)
    .filter(node => !isNodeStrategicLockedGray(node, 400));
  for (const node of activeNodes.slice(0, 17)) {
    fakeNodeStats[node.nodeId] = {
      attempts: 4,
      correct: 1,
      wrong: 3,
      redSinceAt: oldDate,
      lastUpdatedAt: oldDate
    };
  }
  sqliteDb.prepare(`UPDATE student_profiles SET workspace_state_json = ? WHERE student_id = ?`).run(
    JSON.stringify({ v2State: { nodeStats: fakeNodeStats } }), redeemRes.studentId
  );

  const memStatus = await (await callApi(env, '/api/v1/combat/member/status?studentId=stu_member_01', { code: activeCode })).json();
  assert.equal(memStatus.isMember, true);
  assert.ok(memStatus.stuckRedAlerts.length >= 1);
  assert.match(memStatus.stuckRedAlerts[0].message, /联系授课老师\s+\d{11}/);

  const dateAt = offset => new Date(Date.now() + (offset * 24 + 8) * 3600000).toISOString().slice(0, 10);
  const pacePlan = await (await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST', code: campA.accessToken, body: {
      studentId: campA.studentId, baselineTotalScore: 320, targetTotalScore: 450, studyMode: 'full_time',
      startDate: dateAt(-65), endDate: dateAt(14), mondayRestEnabled: true, offlineLessonTotal: 0
    }
  })).json();
  const paceStatus = await (await callApi(env, `/api/v1/art-sprint/overall-progress?profileId=${pacePlan.profile.profileId}`, {
    code: campA.accessToken
  })).json();
  assert.ok(paceStatus.progress.warningSummary.hasWarning);
  const paceTask = pacePlan.tasks.filter(item => item.taskKind === 'study' && item.taskDate <= dateAt(0)).at(-1);
  assert.equal(paceTask.status, 'pending');
  const unapproved = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method:'POST',code:campA.accessToken,body:{taskId:paceTask.taskId,trigger:'progress',choice:'lower_target'}
  });
  assert.equal(unapproved.status,403);
  const paceDecision = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST', code: env.ADMIN_ACCESS_CODE, body: { taskId: paceTask.taskId, trigger: 'progress', choice: 'lower_target' }
  });
  const paceResult = await paceDecision.json();
  assert.equal(paceDecision.status, 200, JSON.stringify(paceResult));
  assert.ok(paceResult.profile.currentTargetScore < pacePlan.profile.currentTargetScore);
  assert.equal(paceResult.task.status, 'pending');
  const savedPace = await (await callApi(env, '/api/v1/combat/member/status', { code: campA.accessToken })).json();
  assert.equal(savedPace.goalPlanning.targetScore, paceResult.profile.currentTargetScore);
  const extendTask = paceResult.tasks.filter(item => item.taskKind === 'study' && item.taskDate <= dateAt(0)
    && item.taskId !== paceTask.taskId).at(-1);
  const extension = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST', code: campA.accessToken, body: { taskId: extendTask.taskId, trigger: 'progress', choice: 'extend_days' }
  });
  const shifted = await extension.json();
  assert.equal(extension.status, 200, JSON.stringify(shifted));
  assert.equal(shifted.decision.deltaDays, 7);
  assert.equal(shifted.task.status, 'pending');
  assert.ok(shifted.tasks.filter(item => item.taskKind === 'rest_day')
    .every(item => new Date(`${item.taskDate}T00:00:00Z`).getUTCDay() === 1));
  assert.ok(shifted.tasks.some(item => item.taskKind === 'remedy'
    && item.dailySchedule.filter(slot => slot.type !== 'break').reduce((sum, slot) => sum + slot.minutes, 0) === 630));

  // 严格零 AI 算力损耗断言
  assert.equal(env._getAiCalls(), 0);
});

