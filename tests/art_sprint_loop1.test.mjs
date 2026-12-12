import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  ART_TIER_CONFIG,
  classifyArtBaselineTier,
  buildArtSprintCalendar,
  assignQuestionsToCalendar,
  evaluateDailyGrading
} from '../art-sprint-engine.mjs';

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

function makeTestEnv(sqliteDb) {
  return {
    DB: createSqliteD1Adapter(sqliteDb),
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'false',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

async function seedMockDatabase(env) {
  // 通过 /profile 请求触发 ensureD1Tables 建全量表
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed'), env);
  assert.equal(preRes.status, 200);

  // 确保表已创建后直接插入模拟题库与背诵卡
  const subjects = [
    { key: 'math', nodeId: 'senior_math_c1_i1', hasSvg: true },
    { key: 'en', nodeId: 'senior_en_c34_i2', hasSvg: false },
    { key: 'politics', nodeId: 'senior_politics_c10_i17', hasSvg: false },
    { key: 'hist', nodeId: 'senior_hist_c10_i1', hasSvg: false },
    { key: 'geo', nodeId: 'senior_geo_c10_i2', hasSvg: false }
  ];
  const stmts = [];
  for (const s of subjects) {
    for (let i = 1; i <= 12; i++) {
      const diff = i <= 8 ? '基础' : (i <= 11 ? '中等' : '压轴');
      const mathJson = s.hasSvg
        ? JSON.stringify({
          primaryNode: { nodeId: s.nodeId },
          dim5_standardSolution: {
            diagramSvg: '<svg viewBox="0 0 120 80" width="120" height="80"><circle cx="60" cy="40" r="24" fill="none" stroke="#1B365D"/></svg>'
          }
        })
        : '';
      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, math_study_json,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, ?, '选择', ?, '["A. 1","B. 2"]', 'A', '解析示例', ?, ?, ?, 'approved')`
        ).bind(
          `qb_test_${s.key}_${i}`,
          s.key,
          s.nodeId,
          diff,
          `${s.key} 测试题目 #${i}：已知 $x^2 + 1 = 2$，求值。`,
          mathJson,
          `hash_${s.key}_${i}`,
          `sig_${s.key}_${i}`
        )
      );
    }
  }

  for (let i = 1; i <= 15; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'cn', '必背古诗文易错句', ?, '请默写关键句：', ?, '注意易错字', '基础', 95, ?)`
      ).bind(`cn_card_${i}`, `《劝学》名句${i}`, `积土成山，风雨兴焉（卡${i}）。`, `ch_cn_${i}`)
    );
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'en', '高频词汇与派生词', ?, '请写出词义：', ?, '注意拼写', '基础', 90, ?)`
      ).bind(`en_card_${i}`, `word_${i}`, `n. 高频词义 ${i}`, `ch_en_${i}`)
    );
  }
  await env.DB.batch(stmts);
}

async function callApi(env, urlPath, { method = 'GET', body = null, code = '', origin = 'https://mrxu.uk' } = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (code) headers['X-Paper-Access-Code'] = code;
  if (body) headers['Content-Type'] = 'application/json';
  const req = new Request(`https://mrxu.uk${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await worker.fetch(req, env);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, text, json };
}

test('1. 四档起点划分边界与难度配比准确无误', () => {
  assert.equal(classifyArtBaselineTier(310).tier, '300');
  assert.equal(classifyArtBaselineTier(324).tier, '300');
  assert.equal(classifyArtBaselineTier(325).tier, '350');
  assert.equal(classifyArtBaselineTier(374).tier, '350');
  assert.equal(classifyArtBaselineTier(375).tier, '400');
  assert.equal(classifyArtBaselineTier(424).tier, '400');
  assert.equal(classifyArtBaselineTier(425).tier, '450');
  assert.equal(classifyArtBaselineTier(480).tier, '450');

  assert.deepEqual(ART_TIER_CONFIG['300'].mix, { '基础': 0.85, '中等': 0.15, '压轴': 0 });
  assert.deepEqual(ART_TIER_CONFIG['450'].mix, { '基础': 0.30, '中等': 0.55, '压轴': 0.15 });
});

test('2. 全脱产每10学习日留白1天模考、非全脱产每12次单科插入阶段测', () => {
  const fullCal = buildArtSprintCalendar({
    studyMode: 'full_time',
    startDate: '2026-12-01',
    totalPlannedDays: 25,
    mondayRestEnabled: false
  });
  assert.equal(fullCal.days.length, 25);
  assert.equal(fullCal.days[10].dayIndex, 11);
  assert.equal(fullCal.days[10].taskKind, 'mock_day');
  assert.equal(fullCal.days[21].dayIndex, 22);
  assert.equal(fullCal.days[21].taskKind, 'mock_day');
  assert.equal(fullCal.mockDayCount, 2);

  const partCal = buildArtSprintCalendar({
    studyMode: 'part_time',
    startDate: '2026-12-01',
    totalPlannedDays: 45,
    selectedSubjects: ['math', 'en', 'hist'],
    weekdays: [1, 2, 3, 4, 5, 6, 7]
  });
  // 第1..12次为单科学习，第13次为阶段测，第14..25次为单科学习，第26次为阶段测
  assert.equal(partCal.days[12].taskKind, 'mock_day');
  assert.equal(partCal.days[25].taskKind, 'mock_day');
  assert.equal(partCal.days[0].subjectKeys.length, 1);

  // 验证 300 档 10题配比中基础题约占 85%
  const mockPools = {
    math: Array.from({ length: 20 }, (_, i) => ({
      qId: `m${i}`, manualNodeId: 'n1', difficulty: i < 14 ? '基础' : '中等'
    })),
    en: [{ qId: 'e1', manualNodeId: 'n2', difficulty: '基础' }],
    politics: Array.from({ length: 10 }, (_, i) => ({
      qId: `p${i}`, manualNodeId: 'n3', difficulty: i < 8 ? '基础' : '中等'
    })),
    cn_micro: Array.from({ length: 10 }, (_, i) => ({
      qId: `recit:c${i}`, manualNodeId: '', difficulty: '基础'
    })),
    en_micro: Array.from({ length: 10 }, (_, i) => ({
      qId: `recit:e${i}`, manualNodeId: '', difficulty: '基础'
    }))
  };
  const assigned = assignQuestionsToCalendar(fullCal.days, mockPools, {
    tierConfig: ART_TIER_CONFIG['300'],
    studyMode: 'full_time'
  });
  assert.equal(assigned[10].totalQuestions, 0);
  assert.ok(assigned[0].totalQuestions >= 8);
  assert.ok(assigned[0].coreMotherQIds.length >= 1);

  const evalRes = evaluateDailyGrading({
    questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
    coreMotherQIds: ['q1'],
    wrongQIds: ['q1'],
    currentTargetScore: 400,
    baselineTotalScore: 320
  });
  assert.equal(evalRes.redLightTriggered, true, '核心母题错误仍会触发补救流程');
  assert.equal(evalRes.remediationRequired, true);
  assert.equal(evalRes.light, 'yellow');
  assert.equal(evaluateDailyGrading().light, 'gray');
  assert.equal(evaluateDailyGrading().accuracyRate, null);
  const ids = Array.from({ length: 200 }, (_, i) => 'q' + i);
  for (const [correct, color] of [[159, 'red'], [160, 'yellow'], [179, 'yellow'], [180, 'green']]) {
    assert.equal(evaluateDailyGrading({ questionIds: ids, wrongQIds: ids.slice(correct) }).light, color);
  }
});

test('3 & 4. 游客全链路闭环（建档排期 → 水合SVG与微练卡 → 打印 → 红灯选项A顺延 → 红灯选项B降目标）与权限隔离', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedMockDatabase(env);

  // 既有版权受保护接口依然严格返回 401
  const lockCheck1 = await callApi(env, '/api/v1/bootstrap');
  assert.equal(lockCheck1.status, 401);
  const lockCheck2 = await callApi(env, '/api/v1/admin/overview');
  assert.equal(lockCheck2.status, 401);

  // 跨站 POST 必须被拒绝
  const csrfCheck = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    origin: 'https://evil.example',
    body: { presetKey: 'demo_320_full' }
  });
  assert.equal(csrfCheck.status, 403);

  // 1) 游客获取 presets（无需 accessCode）
  const pre = await callApi(env, '/api/v1/art-sprint/presets');
  assert.equal(pre.status, 200);
  assert.equal(pre.json.authenticated, false);
  assert.ok(pre.json.tiers['300']);
  assert.ok(pre.json.demos.demo_320_full);

  // 2) 创建 25 天全脱产方案（320分档，目标400分）
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '艺考游客体验A',
      baselineTotalScore: 320,
      targetTotalScore: 400,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      totalPlannedDays: 25,
      mondayRestEnabled: false,
      subjectCombo: '政史地',
      guestId: 'guest_e2e_1'
    }
  });
  assert.equal(createRes.status, 200);
  assert.equal(createRes.json.profile.baselineTier, '300');
  assert.equal(createRes.json.tasks.length, 25);
  assert.equal(createRes.json.tasks[10].taskKind, 'mock_day');
  const day1 = createRes.json.tasks[0];
  const day2 = createRes.json.tasks[1];
  const lastDayBefore = createRes.json.tasks[24];

  // 3) 水合 Day 1 任务单，验证含 SVG 与语文/英语微练卡
  const detailRes = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(day1.taskId)}`);
  assert.equal(detailRes.status, 200);
  assert.ok(detailRes.json.questions.length >= 6);
  const mathQ = detailRes.json.questions.find(q => q.subjectKey === 'math');
  assert.ok(mathQ?.diagramSvg?.includes('<svg'), '数学题应提取出干净 SVG 图形');

  // 4) 标记打印
  const printRes = await callApi(env, '/api/v1/art-sprint/tasks/mark-printed', {
    method: 'POST',
    body: { taskId: day1.taskId }
  });
  assert.equal(printRes.status, 200);
  assert.equal(printRes.json.task.status, 'printed');
  assert.ok(printRes.json.task.printedAt);

  // 5) 批改 Day 1：传入一半错题触发 <70% 红灯
  const wrongIdsDay1 = day1.questionIds.slice(0, Math.ceil(day1.questionIds.length * 0.5));
  const gradeRes1 = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: day1.taskId, wrongQIds: wrongIdsDay1 }
  });
  assert.equal(gradeRes1.status, 200);
  assert.equal(gradeRes1.json.redLightTriggered, true);
  assert.ok(gradeRes1.json.remedyPack.remedyQuestionIds.length > 0);
  assert.equal(gradeRes1.json.task.status, 'red_light_pending');
  assert.equal((await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST', body: { taskId: day1.taskId, wrongQIds: [...wrongIdsDay1].reverse() }
  })).status, 200);
  assert.equal((await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST', body: { taskId: day1.taskId, wrongQIds: [] }
  })).status, 409);

  // 6) 执行【选项 A：拉长周期保目标】
  const decARes = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST',
    body: { taskId: day1.taskId, choice: 'extend_days' }
  });
  assert.equal(decARes.status, 200);
  const addedDays = decARes.json.decision.deltaDays;
  assert.ok(addedDays >= 1);
  assert.equal(decARes.json.profile.currentTargetScore, 400);
  assert.equal(decARes.json.profile.extendedDays, addedDays);
  assert.equal(decARes.json.profile.totalPlannedDays, 25 + addedDays);
  assert.equal(decARes.json.tasks.length, 25 + addedDays);
  assert.equal(decARes.json.tasks[1].taskKind, 'remedy');
  const shiftedLast = decARes.json.tasks[decARes.json.tasks.length - 1];
  assert.equal(shiftedLast.taskId, lastDayBefore.taskId);
  assert.equal(shiftedLast.dayIndex, 25 + addedDays);

  // 同一红灯任务重复提交必须报 409 防重保护
  const dupDec = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST',
    body: { taskId: day1.taskId, choice: 'lower_target' }
  });
  assert.equal(dupDec.status, 409);

  // 7) 批改 Day 2（此时为补救日，顺延后的原 Day 2 处于 dayIndex = 2 + addedDays），触发红灯后选【选项 B：保天数降目标】
  const shiftedDay2 = decARes.json.tasks.find(t => t.taskId === day2.taskId);
  assert.ok(shiftedDay2);
  const gradeRes2 = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: shiftedDay2.taskId, wrongQIds: shiftedDay2.questionIds.slice(0, 4) }
  });
  assert.equal(gradeRes2.status, 200);
  assert.equal(gradeRes2.json.redLightTriggered, true);

  const endBeforeOptB = decARes.json.profile.endDate;
  const decBRes = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST',
    body: { taskId: shiftedDay2.taskId, choice: 'lower_target' }
  });
  assert.equal(decBRes.status, 200);
  assert.equal(decBRes.json.profile.endDate, endBeforeOptB);
  assert.ok(decBRes.json.profile.currentTargetScore < 400, '选项B必须动态下调预计达成目标分');
  assert.ok(decBRes.json.profile.skippedNodes.length > 0, '选项B必须将薄弱分支记入 skipped_nodes');
});
