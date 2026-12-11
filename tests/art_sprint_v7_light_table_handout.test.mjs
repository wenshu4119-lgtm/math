import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  buildClozeForRecitationItem,
  sanitizeBrokenLatexText,
  hasBrokenLatexOrOddDollar,
  safeSlicePreservingMath,
  splitFirstColonOutsideMath
} from '../art-recitation-pack.mjs';
import { formatMathToDocxText } from '../docx-builder.mjs';
import { buildNodeStudyHandoutDocx } from '../art-docx-exports.mjs';
import { inspectBrokenMathStem, isArtSprintQuestionUsable } from '../question-quality-gate.mjs';
import { getLessonNodeTagsForTask } from '../art-light-table.mjs';
import {
  computeDynamicDifficultyMix,
  computeProjectedScoreRange,
  estimateDefaultSubjectBaselines,
  classifySubjectStrength,
  buildSubjectScoreStrategyTable,
  getSeniorCatalogTree,
  GAOKAO_QUESTION_GRAPH,
  getQuickTargetPresetByTotal,
  computeLayer1QuestionTargets,
  classifyQuestionSlotLamp,
  computeTwoLayerDiagnosis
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

function makeTestEnv(sqliteDb, bucket) {
  return {
    DB: createSqliteD1Adapter(sqliteDb),
    DOWNLOADS_BUCKET: bucket,
    STUDENT_ACCESS_CODE: 'stu-pass',
    ADMIN_ACCESS_CODE: 'adm-pass',
    PAPER_AI_ENABLED: 'false',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

function parseZipStoreEntries(zipBytes) {
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4B);
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map();
  let pos = 0;
  while (pos + 30 <= zipBytes.byteLength) {
    const sig = view.getUint32(pos, true);
    if (sig !== 0x04034B50) break;
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const name = decoder.decode(zipBytes.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    entries.set(name, decoder.decode(zipBytes.subarray(dataStart, dataStart + compSize)));
    pos = dataStart + compSize;
  }
  return entries;
}

async function seedV7Db(env) {
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_v7'), env);
  assert.equal(preRes.status, 200);

  const sampleMathStudy = JSON.stringify({
    version: '2.0-9dim',
    dim1_prerequisites: {
      textbookRef: '人教A版必修一',
      formulas: [{ name: '对数恒等式', formula: '$a^{\\log_a N}=N$', whenToUse: '指数与对数互化求值时使用' }]
    },
    dim3_motherModel: { modelName: '集合交并补与二次不等式求解模型', mnemonic: '先因式分解定零点，再画数轴取交集' },
    dim5_standardSolution: {
      steps: [{ partLabel: '第(1)步', stepTitle: '化简分式并求定义域', content: '令分母 $x-1\\neq 0$，计算 $f(x)=\\frac{x^2+1}{x-1}$ 的值域。' }]
    },
    dim6_trapsAndChecks: {
      traps: [{ trapTitle: '忽略分母不为零', wrongReason: '未排除 $x=1$ 端点', selfCheckAction: '写完范围先回代端点检验' }],
      examChecklistMnemonic: '先看定义域，再解不等式'
    },
    dim9_masterNote: {
      noteTitle: '分式函数求值避坑微笔记',
      coreModel: '分离常数法求解分式范围',
      goldenFormulas: '$f(x)=\\frac{x^2+1}{x-1}$',
      pitfallMnemonic: '分母为零必舍去'
    }
  });

  const stmts = [];
  for (const sk of ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 36; i++) {
      const nodeNum = ((i - 1) % 4) + 1;
      const nodeId = `senior_${sk}_c1_i${nodeNum}`;
      const diff = i <= 18 ? '基础' : (i <= 30 ? '中等' : '压轴');
      let stem = `${sk} 高频突破 #${i}（${nodeId}）：请根据题意完成解析与计算。`;
      let answer = 'B';
      let analysis = `${sk} #${i} 标准解题步骤与关键踩分点总结。`;
      if (sk === 'math') {
        stem = `已知函数 $f(x)=\\frac{x^2+1}{x-1}$，若 $x > 1$ 且满足不等式 $x^2 \\le 9$，求第 ${i} 问最小值。`;
        answer = 'B ($2\\sqrt{2}+2$)';
        analysis = '使用分离常数法可得 $f(x)=(x-1)+\\frac{2}{x-1}+2 \\ge 2\\sqrt{2}+2$。';
      } else if (sk === 'en') {
        stem = `Reading Comprehension #${i}: Many art students balance intensive studio training with cultural courses by focusing on high-frequency vocabulary and contextual reading strategies.`;
        answer = 'C';
        analysis = 'Locate the topic sentence in paragraph 1 ("focusing on high-frequency vocabulary").';
      }

      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, math_study_json,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`
        ).bind(
          `qb_v7_${sk}_${i}`,
          sk,
          nodeId,
          diff,
          sk === 'en' ? '阅读理解' : '单选',
          stem,
          '["A. Option 1","B. Option 2","C. Option 3","D. Option 4"]',
          answer,
          analysis,
          sk === 'math' ? sampleMathStudy : '',
          `hv7_${sk}_${i}`,
          `sv7_${sk}_${i}`
        )
      );
    }
  }

  // 故意插入 1 道“半成品/残缺”题目（题干含占位提示或无答案），断言不能进入靶向讲义
  stmts.push(
    env.DB.prepare(
      `INSERT INTO question_bank (
        q_id, stage, subject_key, manual_node_id, difficulty, question_type,
        stem_text, options_json, answer_text, analysis_text, math_study_json,
        text_hash, semantic_sig, review_status
      ) VALUES ('qb_stub_incomplete', 'senior', 'math', 'senior_math_c1_i3', '基础', '单选',
        '题干待补充（占位草稿）', '[]', '', '略', '', 'hv7_stub', 'sv7_stub', 'approved')`
    )
  );

  // 为每科节点插入多条完整必背内容
  for (const sk of ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 6; i++) {
      const nodeNum = ((i - 1) % 4) + 1;
      stmts.push(
        env.DB.prepare(
          `INSERT INTO art_recitation_bank (
            item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
            memory_tip, difficulty_tier, priority_weight, content_hash
          ) VALUES (?, ?, '高频核心必背', ?, ?, '请完整默写关键采分句：', ?, '注意核心概念与关键限定词', '基础', ?, ?)`
        ).bind(
          `rec_v7_${sk}_${i}`,
          sk,
          `senior_${sk}_c1_i${nodeNum}`,
          `${sk} 必背核心条款 #${i}`,
          `${sk} 考点精要第 ${i} 条：「高频核心」概念与「得分结论」的规范表述应当做到字斟句酌。`,
          96 - i,
          `rh_v7_${sk}_${i}`
        )
      );
    }
  }

  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40));
  }
}

async function callApi(env, urlPath, { method = 'GET', body = null, headers: extraHeaders = {} } = {}) {
  const headers = { Origin: 'https://mrxu.uk', ...extraHeaders };
  if (urlPath.startsWith('/api/v1/downloads/') && !headers['X-Paper-Access-Code']) {
    headers['X-Paper-Access-Code'] = 'stu-pass';
  }
  if (body) headers['Content-Type'] = 'application/json';
  const res = await worker.fetch(new Request(`https://mrxu.uk${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  }), env);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, text, json };
}

test('全科考点目录消灯表 + 零AI靶向讲义 + 双向实时消灯 + 进度档案 Word 完整全链路验收', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const userId = 'stu_v7_light_01';

  // 1. 起步测评创建方案 -> 自动初始化持久化《全科考点目录消灯表》
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      guestId: userId,
      displayName: '林艺考',
      examTrack: '美术生',
      studyMode: 'full_time',
      baselineTotalScore: 320,
      targetTotalScore: 410,
      subjectCombo: '政史地',
      startDate: '2026-12-01',
      examDate: '2027-01-15',
      totalDays: 14,
      offlineLessonTotal: 12,
      nodeMastery: {
        chapters: {},
        nodes: {
          senior_math_c1_i1: 'A',
          senior_math_c1_i2: 'B',
          senior_math_c1_i3: 'C',
          senior_math_c1_i4: 'D',
          senior_en_c1_i1: 'C'
        }
      }
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  assert.equal(createRes.json.ok, true);
  const profileId = createRes.json.profile.profileId;
  const lightSummary = createRes.json.lightSummary;
  assert.ok(lightSummary, 'plan/create must return lightSummary');
  assert.deepEqual(
    lightSummary.subjects.map(s => s.subjectKey),
    ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
    'subjects order must match 语文、数学、英语、政治、历史、地理'
  );
  assert.ok(lightSummary.totals.totalNodes >= 2000, `expected full catalog nodes, got ${lightSummary.totals.totalNodes}`);

  // 确认 D1 art_node_light_table 已持久化 A/B/C/D 映射与战略放弃排期文案
  const dbNodes = sqliteDb.prepare(
    `SELECT node_id, initial_grade, current_light, strategy_tag, planned_date, planned_slot_label
     FROM art_node_light_table WHERE profile_id = ? AND node_id IN ('senior_math_c1_i1','senior_math_c1_i2','senior_math_c1_i3','senior_math_c1_i4')`
  ).all(profileId);
  const byNode = Object.fromEntries(dbNodes.map(r => [r.node_id, r]));
  assert.equal(byNode.senior_math_c1_i1.current_light, 'green');
  assert.equal(byNode.senior_math_c1_i1.strategy_tag, '巩固保分');
  assert.equal(byNode.senior_math_c1_i2.current_light, 'yellow');
  assert.equal(byNode.senior_math_c1_i2.strategy_tag, '强化抢分');
  assert.equal(byNode.senior_math_c1_i3.current_light, 'red');
  assert.equal(byNode.senior_math_c1_i3.strategy_tag, '重点攻克');
  assert.ok(byNode.senior_math_c1_i3.planned_date, 'red node must bind to a scheduled date');
  assert.equal(byNode.senior_math_c1_i4.current_light, 'gray');
  assert.equal(byNode.senior_math_c1_i4.strategy_tag, '战略放弃');
  assert.equal(byNode.senior_math_c1_i4.planned_slot_label, '—（战略舍弃，不占冲刺时间）');

  // 2. 消灯总表筛选（红灯/黄灯/绿灯/灰灯/本周即将攻克/分页/搜索）与节点精讲直达
  const redQuery = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&filter=red&page=1&pageSize=10`);
  assert.equal(redQuery.status, 200);
  assert.ok(redQuery.json.nodes.length <= 10);
  assert.ok(redQuery.json.nodes.some(n => n.nodeId === 'senior_math_c1_i3'));
  assert.ok(redQuery.json.nodes.every(n => n.currentLight === 'red' && n.strategyTag === '重点攻克'));

  const grayQuery = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&filter=gray&page=1&pageSize=20`);
  assert.equal(grayQuery.status, 200);
  assert.ok(grayQuery.json.nodes.some(n => n.nodeId === 'senior_math_c1_i4' && n.plannedSlotLabel === '—（战略舍弃，不占冲刺时间）'));

  const upcomingQuery = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&filter=upcoming&page=1&pageSize=20`);
  assert.equal(upcomingQuery.status, 200);
  assert.ok(upcomingQuery.json.nodes.length >= 1, 'upcoming filter should return scheduled red/yellow nodes');

  const nodeStudyRes = await callApi(env, `/api/v1/art-sprint/node-study?nodeId=senior_math_c1_i3`);
  assert.equal(nodeStudyRes.status, 200);
  assert.equal(nodeStudyRes.json.node.nodeId, 'senior_math_c1_i3');
  assert.ok(nodeStudyRes.json.conceptCard?.blocks?.length >= 1);
  assert.ok(nodeStudyRes.json.questions.length >= 1);
  assert.ok(nodeStudyRes.json.questions.every(q => q.qId !== 'qb_stub_incomplete'), 'incomplete stub question must be filtered');

  // 3. 查询第一学习日任务详情与线下课节点标签 + 零 AI 靶向讲义生成（批量多考点 + 课程卡单节触发）
  const firstStudyTask = createRes.json.tasks.find(t => t.taskKind === 'study');
  assert.ok(firstStudyTask);
  const detailRes = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(firstStudyTask.taskId)}`);
  assert.equal(detailRes.status, 200);
  assert.ok(detailRes.json.lessonNodeTags && typeof detailRes.json.lessonNodeTags === 'object');

  const batchHandoutRes = await callApi(env, '/api/v1/art-sprint/targeted-handout/generate', {
    method: 'POST',
    body: {
      profileId,
      nodeIds: ['senior_math_c1_i3', 'senior_en_c1_i1']
    }
  });
  assert.equal(batchHandoutRes.status, 200, batchHandoutRes.text);
  const handout = batchHandoutRes.json.handout;
  assert.equal(handout.nodes.length, 2);
  for (const unit of handout.nodes) {
    assert.ok(unit.conceptCard?.blocks?.length >= 1, `${unit.nodeId} missing conceptCard`);
    assert.ok(unit.lectureExamples.length >= 1 && unit.lectureExamples.length <= 2, `${unit.nodeId} lectureExamples=${unit.lectureExamples.length}`);
    assert.ok(unit.variantDrills.length >= 3 && unit.variantDrills.length <= 4, `${unit.nodeId} variantDrills=${unit.variantDrills.length}`);
    assert.ok(unit.recitationItems.length >= 3 && unit.recitationItems.length <= 5, `${unit.nodeId} recitationItems=${unit.recitationItems.length}`);
    assert.ok(unit.recitationItems.every(r => typeof r.clozeText === 'string' && r.clozeText.includes('______')));

    const lecIds = new Set(unit.lectureExamples.map(q => q.qId));
    const varIds = unit.variantDrills.map(q => q.qId);
    assert.equal(varIds.filter(id => lecIds.has(id)).length, 0, 'variant drills must not duplicate lecture examples');
    assert.ok(!lecIds.has('qb_stub_incomplete') && !varIds.includes('qb_stub_incomplete'), 'stub question must be filtered out');
  }

  // 4. 红灯顺延调偏同步更新消灯表预计攻克日期
  const firstWrongQIds = (detailRes.json.questions || []).slice(0, 6).map(q => q.qId);
  assert.ok(firstWrongQIds.length >= 4);
  const gradeRes = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: firstStudyTask.taskId, wrongQIds: firstWrongQIds }
  });
  assert.equal(gradeRes.status, 200);
  assert.equal(gradeRes.json.redLightTriggered, true);

  const extendRes = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
    method: 'POST',
    body: { taskId: firstStudyTask.taskId, choice: 'extend_days' }
  });
  assert.equal(extendRes.status, 200, extendRes.text);
  assert.ok(extendRes.json.lightSummary, 'red-light decision must return updated lightSummary');

  // 4b. 动态增减课次 /lessons/adjust -> 同步更新 profile.offlineLessonTotal 与消灯总表排期
  const beforeTotalLessons = extendRes.json.profile.offlineLessonTotal;
  const ltBeforeAdjust = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&page=1&pageSize=30`);
  assert.equal(ltBeforeAdjust.status, 200);
  const adjustRes = await callApi(env, '/api/v1/art-sprint/lessons/adjust', {
    method: 'POST',
    body: { profileId, subjectDeltas: { math: 2, en: 1 } }
  });
  assert.equal(adjustRes.status, 200, adjustRes.text);
  assert.equal(adjustRes.json.ok, true);
  assert.ok(adjustRes.json.lightSummary, 'lessons/adjust must return updated lightSummary');
  assert.ok(adjustRes.json.profile.offlineLessonTotal >= beforeTotalLessons + 1, 'offlineLessonTotal should increase after adding lessons');
  const ltAfterAdjust = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&page=1&pageSize=30`);
  assert.equal(ltAfterAdjust.status, 200);
  const taskDateById = new Map((adjustRes.json.tasks || []).map(t => [t.taskId, t.taskDate]));
  const scheduledMathNodes = (ltAfterAdjust.json.nodes || []).filter(n => n.plannedTaskId && (n.currentLight === 'red' || n.currentLight === 'yellow'));
  assert.ok(scheduledMathNodes.length > 0, 'math red/yellow nodes must have planned tasks after lessons/adjust');
  for (const n of scheduledMathNodes) {
    assert.equal(n.plannedDate, taskDateById.get(n.plannedTaskId), `light-table plannedDate for ${n.nodeId} must match rescheduled task date`);
    assert.ok(n.plannedSlotLabel && !n.plannedSlotLabel.includes('待排入'), `light-table plannedSlotLabel should reflect rescheduled slot: ${n.plannedSlotLabel}`);
  }
  const hasMathOfflineSlot = scheduledMathNodes.some(n => /面授正课/.test(n.plannedSlotLabel || ''));
  assert.ok(hasMathOfflineSlot, 'added math offline lessons must reflect in light-table plannedSlotLabel');

  // 5. 双向实时消灯（教师勾选验收后提交 -> 绿灯/巩固保分 + 实际消灯日期 + 预期分单调上升 + 幂等）
  const beforeScore = adjustRes.json.lightSummary.currentExpectedScore;
  const beforeCleared = adjustRes.json.lightSummary.totals.clearedFromActiveCount;
  const clearRes = await callApi(env, '/api/v1/art-sprint/light-table/clear-nodes', {
    method: 'POST',
    body: {
      profileId,
      nodeIds: ['senior_math_c1_i3', 'senior_math_c1_i2', 'senior_en_c1_i1'],
      variantPassed: true,
      recitationPassed: true
    }
  });
  assert.equal(clearRes.status, 200, clearRes.text);
  assert.equal(clearRes.json.clearedCount, 3);
  assert.ok(clearRes.json.summary.currentExpectedScore > beforeScore, `score should increase from ${beforeScore}, got ${clearRes.json.summary.currentExpectedScore}`);
  assert.equal(clearRes.json.summary.totals.clearedFromActiveCount, beforeCleared + 3);

  const clearedRow = sqliteDb.prepare(
    `SELECT current_light, strategy_tag, cleared_at, variant_passed, recitation_passed FROM art_node_light_table WHERE profile_id = ? AND node_id = 'senior_math_c1_i3'`
  ).get(profileId);
  assert.equal(clearedRow.current_light, 'green');
  assert.equal(clearedRow.strategy_tag, '巩固保分');
  assert.ok(clearedRow.cleared_at.length >= 8);
  assert.equal(clearedRow.variant_passed, 1);
  assert.equal(clearedRow.recitation_passed, 1);

  const repeatClear = await callApi(env, '/api/v1/art-sprint/light-table/clear-nodes', {
    method: 'POST',
    body: { profileId, nodeIds: ['senior_math_c1_i3'], variantPassed: true, recitationPassed: true }
  });
  assert.equal(repeatClear.status, 200);
  assert.equal(repeatClear.json.clearedCount, 0, 're-clearing green node must be idempotent');

  // 5b. 跨六科按分类（红灯重点攻克）查询，确认跨学科汇总与 subjectLabel 返回完整
  const allRedQuery = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&filter=red&page=1&pageSize=200`);
  assert.equal(allRedQuery.status, 200);
  const redSubjs = new Set(allRedQuery.json.nodes.map(n => n.subjectKey));
  assert.ok(redSubjs.size >= 2, `expected multiple subjects in cross-subject red query, got ${[...redSubjs]}`);
  assert.ok(allRedQuery.json.nodes.every(n => n.currentLight === 'red' && n.subjectLabel));

  // 6. 4 类新 Word (.docx) 导出与 OOXML 实体校验（学生空白版、教师全解版含验收核对表、消灯进步档案报告、分类考点清单）
  const docSpecs = [
    { docType: 'targeted_handout_student', extra: { handout } },
    { docType: 'targeted_handout_teacher', extra: { handout } },
    { docType: 'light_progress_report', extra: {} },
    { docType: 'light_category_list', extra: { filter: 'red', subjectKey: '' } }
  ];

  const xmlMap = {};
  for (const spec of docSpecs) {
    const genRes = await callApi(env, '/api/v1/downloads/generate', {
      method: 'POST',
      body: { userId, profileId, docType: spec.docType, ...spec.extra }
    });
    assert.equal(genRes.status, 200, `docx generate failed for ${spec.docType}: ${genRes.text}`);
    assert.equal(genRes.json.ok, true);
    const fileRec = genRes.json.file;
    assert.ok(fileRec.fileId.startsWith('dl_'));
    assert.ok(bucket._store.has(fileRec.r2Key), `R2 missing ${fileRec.r2Key}`);

    const dlRes = await worker.fetch(new Request(`https://mrxu.uk${fileRec.downloadUrl}`, { headers: { 'X-Paper-Access-Code': 'stu-pass' } }), env);
    assert.equal(dlRes.status, 200);
    const entries = parseZipStoreEntries(new Uint8Array(await dlRes.arrayBuffer()));
    assert.ok(entries.has('word/document.xml'));
    const xml = entries.get('word/document.xml');
    assert.ok(xml.includes('考点消灯'), `${spec.docType} missing new brand header`);
    assert.ok(!xml.includes('许老师工作室'), `${spec.docType} leaked old studio watermark`);
    xmlMap[spec.docType] = xml;
  }

  // 验证学生空白版 vs 教师解析版差异及数学/英语清洗完整性
  const stuXml = xmlMap.targeted_handout_student;
  const tchXml = xmlMap.targeted_handout_teacher;
  assert.ok(!stuXml.includes('\\frac'), 'student docx should format LaTeX math cleanly');
  assert.ok(stuXml.includes('x²') || stuXml.includes('√2'), 'student docx should contain clean Unicode math symbols');
  assert.ok(stuXml.includes('Reading Comprehension'), 'student docx must keep complete English stem');
  assert.ok(!stuXml.includes('【参考答案】'), 'student blank edition must hide teacher answers');

  assert.ok(tchXml.includes('消灯过关验收核对表'), 'teacher docx must include clear-check table');
  assert.ok(tchXml.includes('【参考答案】') || tchXml.includes('【解题通法】'), 'teacher docx must include full analysis');

  // 验证消灯进步档案 Word 四大部分及签字栏结构完整
  const progXml = xmlMap.light_progress_report;
  for (const requiredMarker of ['林艺考', '整体消灯战报', '已攻克绿灯考点', '重点攻克与强化抢分任务预告', '战略放弃考点说明', '签字']) {
    assert.ok(progXml.includes(requiredMarker), `light_progress_report missing section/text: ${requiredMarker}`);
  }

  // 验证全科分类考点清单 Word 结构完整
  const catXml = xmlMap.light_category_list;
  for (const requiredMarker of ['林艺考', '重点攻克（红灯）', '各科', '考点明细与核验表']) {
    assert.ok(catXml.includes(requiredMarker), `light_category_list missing section/text: ${requiredMarker}`);
  }
});

test('前端艺考工作台总课次输入框与排课提示条实时联动 + lessons/adjust 后同步刷新提示条与消灯总表', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c); else set.add(c);
        } else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }

  function makeEl(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  const ids = [
    ['artOfflineLessonsInput', { value: '60' }],
    ['artFill4hLessonsBtn', {}],
    ['artLessonHintText', {}],
    ['artStartDateInput', { value: '' }],
    ['artEndDateInput', { value: '' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artBaselineScoreInput', { value: '320' }],
    ['artTargetScoreInput', { value: '400' }],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artPlanBuilderCard', {}],
    ['artToggleBuilderBtn', {}],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['artAuthGate', {}],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', {}],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artExportProposalBtn', {}],
    ['artOpenMasteryBtn', {}],
    ['artOpenLessonAdjustBtn', {}],
    ['artRecentProfileSelect', {}],
    ['artCatalogProgressCard', {}],
    ['artCalendarList', {}],
    ['artCalCountBadge', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['artLessonAdjustModalBackdrop', { classes: ['hidden'] }],
    ['artLessonAdjustSubmitBtn', {}],
    ['artLtTableContainer', {}],
    ['artLtSelCount', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ];
  for (const [id, extra] of ids) elements.set(id, makeEl(id, extra));

  const docListeners = {};
  const documentMock = {
    readyState: 'complete',
    body: { classList: makeClassList() },
    getElementById: id => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); }
  };

  let lightTableCalls = [];
  const sampleProfile = {
    profileId: 'prof_ui_1',
    displayName: '测试艺考生',
    baselineTotalScore: 360,
    baselineTier: '350',
    targetTotalScore: 420,
    currentTargetScore: 420,
    projectedScoreLow: 380,
    projectedScoreHigh: 420,
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-04-30',
    totalPlannedDays: 151,
    offlineLessonTotal: 80,
    mondayRestEnabled: true,
    progressPct: 0,
    workloadBudget: { avgSaturationPct: 92.5 }
  };
  const sampleTask = {
    taskId: 'task_ui_1',
    dayIndex: 1,
    taskDate: '2026-12-01',
    taskKind: 'study',
    subjectKeys: ['math', 'en'],
    offlineLessons: [],
    dailySchedule: [{ slotId: 's1', time: '08:30 - 10:30', category: 'practice', title: '数学刷题', minutes: 120 }],
    totalQuestions: 10
  };
  const baseLightSummary = {
    baselineScore: 360,
    currentExpectedScore: 360,
    scoreGain: 0,
    clearPct: 0,
    totals: { totalNodes: 10, greenCount: 2, yellowCount: 4, redCount: 3, grayCount: 1 },
    subjects: [{ subjectKey: 'math', subjectLabel: '数学', totalNodes: 10, greenCount: 2, yellowCount: 4, redCount: 3, grayCount: 1 }]
  };

  const fetchMock = async (url) => {
    const u = String(url);
    let payload = { ok: true };
    if (u.startsWith('/api/v1/art-sprint/presets')) {
      payload = { ok: true };
    } else if (u.startsWith('/api/v1/art-sprint/profile')) {
      payload = { ok: true, profile: sampleProfile, tasks: [sampleTask], lightSummary: baseLightSummary };
    } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
      payload = { ok: true, profile: sampleProfile, task: sampleTask, questions: [], viewedStudyQIds: [] };
    } else if (u.startsWith('/api/v1/art-sprint/lessons/adjust')) {
      const updatedProfile = { ...sampleProfile, offlineLessonTotal: 120 };
      const updatedSummary = { ...baseLightSummary, currentExpectedScore: 372, scoreGain: 12 };
      payload = {
        ok: true,
        profile: updatedProfile,
        tasks: [{ ...sampleTask, offlineLessons: [{ time: '08:30-10:30', subjectKey: 'math', subjectLabel: '数学' }] }],
        lightSummary: updatedSummary,
        adjustmentSummary: { rescheduledDayCount: 5, beforeRemaining: 80, afterRemaining: 120, beforeAvgQuestions: 20, afterAvgQuestions: 16 }
      };
    } else if (u.startsWith('/api/v1/art-sprint/light-table')) {
      lightTableCalls.push(u);
      payload = {
        ok: true,
        summary: baseLightSummary,
        nodes: [{ nodeId: 'n1', nodeTitle: '函数单调性', currentLight: 'red', strategyTag: '重点攻克', plannedDate: '2026-12-03', plannedSlotLabel: '12月3日 · 上午数学' }],
        page: 1,
        totalPages: 1,
        totalFiltered: 1
      };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };

  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1400,
      getSelection: () => null
    },
    document: documentMock,
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: fetchMock,
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = documentMock;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 20));

  const hintEl = elements.get('artLessonHintText');
  const inpEl = elements.get('artOfflineLessonsInput');
  const fillBtn = elements.get('artFill4hLessonsBtn');

  // 验证初始化时从 profile 同步了 endDate / totalPlannedDays / offlineLessonTotal (80节) 与对应分档参考 (360分 -> 60节)
  assert.equal(elements.get('artEndDateInput').value, '2027-04-30');
  assert.equal(elements.get('artTotalDaysInput').value, '151');
  assert.equal(inpEl.value, '80');
  assert.match(hintEl.textContent, /^当前已设：80 节（共 160h） \| 折合日均 .*h 线下课 \+ .*h 自主任务排程（本分档参考：60 节）$/);

  // 1. 实时输入 120 节 (<160)：立即按 D 重新计算日均线下课与自主任务时长
  inpEl.value = '120';
  await inpEl.dispatch('input');
  assert.match(hintEl.textContent, /^当前已设：120 节（共 240h） \| 折合日均 2\.0h 线下课 \+ 8\.5h 自主任务排程（本分档参考：60 节）$/);

  // 2. 实时输入 160 节 (>=160)：切换到每天4h基准文案
  inpEl.value = '160';
  await inpEl.dispatch('input');
  assert.equal(hintEl.textContent, '当前已设：160 节（共 320h） | 优先按每天 4 小时线下课（2节×2h，绝不同科） + 6.5 小时自主任务排程（本分档参考：60 节）');

  // 3. 点击【⚡ 按4h/天基准填充】按钮：按有效学习日 (119天) × 2 填充并同步提示条
  await fillBtn.dispatch('click');
  assert.equal(inpEl.value, '238');
  assert.equal(hintEl.textContent, '当前已设：238 节（共 476h） | 优先按每天 4 小时线下课（2节×2h，绝不同科） + 6.5 小时自主任务排程（本分档参考：60 节）');

  // 3b. 清空输入框应折算为 0 节而非回退 60 节
  inpEl.value = '';
  await inpEl.dispatch('input');
  assert.equal(hintEl.textContent, '当前已设：0 节（共 0h） | 折合日均 0.0h 线下课 + 10.5h 自主任务排程（本分档参考：60 节）');

  // 4. 展开消灯总表某学科后，触发提交课次调整，校验提示条更新为后端最新课次且消灯总表同步刷新
  const cardBtn = { dataset: { artLtSubj: 'math' }, closest: sel => (sel === '[data-art-lt-subj]' ? cardBtn : null) };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: cardBtn, preventDefault() {}, stopPropagation() {} });
  }
  lightTableCalls = [];
  await elements.get('artLessonAdjustSubmitBtn').dispatch('click');
  assert.equal(inpEl.value, '120');
  assert.match(hintEl.textContent, /^当前已设：120 节（共 240h） \| 折合日均 2\.0h 线下课 \+ 8\.5h 自主任务排程/);
  assert.ok(lightTableCalls.some(u => u.includes('subjectKey=math')), 'submitting lessons/adjust must refresh expanded light-table rows');
});

test('消灯总表顶部 5 个统计按钮交互、全科分类明细弹窗、按科二级切换、跨科勾选讲义与清单 Word 导出', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c); else set.add(c);
        } else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }

  function makeEl(id, extra = {}) {
    const listeners = {};
    return {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        const el = elements.get(id);
        for (const fn of (listeners[type] || [])) {
          await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
  }

  const elements = new Map();
  const ids = [
    ['artOfflineLessonsInput', { value: '60' }],
    ['artFill4hLessonsBtn', {}],
    ['artLessonHintText', {}],
    ['artStartDateInput', { value: '' }],
    ['artEndDateInput', { value: '' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artBaselineScoreInput', { value: '320' }],
    ['artTargetScoreInput', { value: '400' }],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artPlanBuilderCard', {}],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', {}],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artCatalogProgressCard', {}],
    ['artCalendarList', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['artLightCategoryModalBackdrop', { classes: ['hidden'] }],
    ['artLightCatModalTitle', {}],
    ['artLightCatModalBreakdown', {}],
    ['artLightCatFilterTabs', {}],
    ['artLightCatSubjTabs', {}],
    ['artLightCatSearchInput', {}],
    ['artLightCatClearSelBtn', { classes: ['hidden'] }],
    ['artLightCatBatchHandoutBtn', {}],
    ['artLightCatSelCount', {}],
    ['artLightCatExportDocxBtn', {}],
    ['artLightCatCloseBtn', {}],
    ['artLightCatTableContainer', {}],
    ['artTargetedHandoutModalBackdrop', { classes: ['hidden'] }],
    ['artTargetedHandoutBody', {}],
    ['artTargetedHandoutTitle', {}],
    ['artTargetedHandoutSub', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ];
  for (const [id, extra] of ids) elements.set(id, makeEl(id, extra));

  const docListeners = {};
  const documentMock = {
    readyState: 'complete',
    body: { classList: makeClassList() },
    getElementById: id => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); }
  };

  const summaryData = {
    baselineScore: 320,
    currentExpectedScore: 345,
    scoreGain: 25,
    clearPct: 12.5,
    totals: { totalNodes: 2467, greenCount: 150, yellowCount: 2004, redCount: 263, grayCount: 50 },
    subjects: [
      { subjectKey: 'cn', subjectLabel: '语文', totalNodes: 300, greenCount: 30, yellowCount: 250, redCount: 15, grayCount: 5 },
      { subjectKey: 'math', subjectLabel: '数学', totalNodes: 450, greenCount: 20, yellowCount: 332, redCount: 88, grayCount: 10 },
      { subjectKey: 'en', subjectLabel: '英语', totalNodes: 420, greenCount: 25, yellowCount: 333, redCount: 52, grayCount: 10 },
      { subjectKey: 'politics', subjectLabel: '政治', totalNodes: 430, greenCount: 25, yellowCount: 350, redCount: 45, grayCount: 10 },
      { subjectKey: 'hist', subjectLabel: '历史', totalNodes: 440, greenCount: 25, yellowCount: 367, redCount: 38, grayCount: 10 },
      { subjectKey: 'geo', subjectLabel: '地理', totalNodes: 427, greenCount: 25, yellowCount: 372, redCount: 25, grayCount: 5 }
    ]
  };
  const sampleProfile = {
    profileId: 'prof_cat_modal',
    displayName: '分类明细测试员',
    baselineTotalScore: 320,
    baselineTier: '300',
    targetTotalScore: 410,
    currentTargetScore: 410,
    projectedScoreLow: 340,
    projectedScoreHigh: 410,
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    totalPlannedDays: 182,
    offlineLessonTotal: 60,
    mondayRestEnabled: true,
    progressPct: 0,
    workloadBudget: { avgSaturationPct: 92.5 }
  };
  const sampleTask = { taskId: 't_cat_1', dayIndex: 1, taskDate: '2026-12-01', taskKind: 'study', subjectKeys: ['math'], offlineLessons: [], dailySchedule: [], totalQuestions: 5 };

  const lightQueries = [];
  const handoutPayloads = [];
  const docxPayloads = [];

  const fetchMock = async (url, opts = {}) => {
    const u = String(url);
    let payload = { ok: true };
    if (u.startsWith('/api/v1/art-sprint/profile')) {
      payload = { ok: true, profile: sampleProfile, tasks: [sampleTask], lightSummary: summaryData };
    } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
      payload = { ok: true, profile: sampleProfile, task: sampleTask, questions: [], viewedStudyQIds: [] };
    } else if (u.startsWith('/api/v1/art-sprint/light-table')) {
      lightQueries.push(u);
      const isMathOnly = u.includes('subjectKey=math');
      const nodes = isMathOnly
        ? [{ nodeId: 'senior_math_c1_i3', subjectKey: 'math', subjectLabel: '数学', chapterTitle: '第一章 集合', nodeTitle: '一元二次不等式', currentLight: 'red', strategyTag: '重点攻克', plannedDate: '2026-12-02', plannedSlotLabel: '12月2日 · 上午数学' }]
        : [
            { nodeId: 'senior_math_c1_i3', subjectKey: 'math', subjectLabel: '数学', chapterTitle: '第一章 集合', nodeTitle: '一元二次不等式', currentLight: 'red', strategyTag: '重点攻克', plannedDate: '2026-12-02', plannedSlotLabel: '12月2日 · 上午数学' },
            { nodeId: 'senior_en_c1_i1', subjectKey: 'en', subjectLabel: '英语', chapterTitle: 'Unit 1', nodeTitle: '高频词汇辨析', currentLight: 'red', strategyTag: '重点攻克', plannedDate: '2026-12-03', plannedSlotLabel: '12月3日 · 下午英语' }
          ];
      payload = { ok: true, summary: summaryData, nodes, page: 1, totalPages: 1, totalFiltered: isMathOnly ? 88 : 263 };
    } else if (u.startsWith('/api/v1/art-sprint/targeted-handout/generate')) {
      handoutPayloads.push(JSON.parse(opts.body || '{}'));
      payload = { ok: true, handout: { title: '靶向讲义', nodeIds: ['senior_math_c1_i3', 'senior_en_c1_i1'], nodes: [] } };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };

  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null,
      MingshiDownloads: {
        exportDocx: async (p) => { docxPayloads.push(p); return { ok: true }; }
      }
    },
    document: documentMock,
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: fetchMock,
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = documentMock;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 20));

  // 1. 验证总览条渲染了 5 个带 data-art-lt-cat-open 与 ▸ 的可点击 <button>
  const cardHtml = elements.get('artCatalogProgressCard').innerHTML;
  for (const [k, label] of [['green', '🟢 巩固保分 150'], ['yellow', '🟡 强化抢分 2004'], ['red', '🔴 重点攻克 263'], ['gray', '⚪ 战略放弃 50'], ['all', '共 2467 考点']]) {
    assert.ok(cardHtml.includes(`data-art-lt-cat-open="${k}"`), `missing clickable button for ${k}`);
    assert.ok(cardHtml.includes(label), `missing count label ${label}`);
  }
  assert.ok(cardHtml.includes('art-lt-pill-arrow'), 'missing expand arrow indicator');

  // 2. 点击【🔴 重点攻克 263】按钮 -> 打开全科分类明细弹窗并按各科展示数量分布
  const redBtn = { dataset: { artLtCatOpen: 'red' }, closest: sel => (sel === '[data-art-lt-cat-open]' ? redBtn : null) };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: redBtn, preventDefault() {}, stopPropagation() {} });
  }
  await new Promise(r => setTimeout(r, 15));
  assert.equal(elements.get('artLightCategoryModalBackdrop').classList.contains('hidden'), false);
  assert.ok(elements.get('artLightCatModalTitle').textContent.includes('重点攻克'));
  assert.ok(elements.get('artLightCatModalBreakdown').textContent.includes('数学 88'));
  assert.ok(elements.get('artLightCatModalBreakdown').textContent.includes('英语 52'));
  assert.ok(elements.get('artLightCatSubjTabs').innerHTML.includes('全部六科 (263)'));
  assert.ok(elements.get('artLightCatSubjTabs').innerHTML.includes('数学 (88)'));
  assert.ok(elements.get('artLightCatTableContainer').innerHTML.includes('一元二次不等式'));
  assert.ok(elements.get('artLightCatTableContainer').innerHTML.includes('高频词汇辨析'));

  // 3. 切换学科二级标签【数学 (88)】-> 携带 subjectKey=math&filter=red 请求后端
  const mathTab = { dataset: { artLtcatSubj: 'math' }, closest: sel => (sel === '[data-art-ltcat-subj]' ? mathTab : null) };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: mathTab, preventDefault() {}, stopPropagation() {} });
  }
  await new Promise(r => setTimeout(r, 15));
  assert.ok(lightQueries.some(u => u.includes('subjectKey=math') && u.includes('filter=red')));

  // 4. 勾选跨科 2 个考点并触发【⚡ 生成本批靶向讲义与过关卷】与【📄 导出本分类清单 Word】
  for (const nid of ['senior_math_c1_i3', 'senior_en_c1_i1']) {
    const chk = { checked: true, dataset: { artLtcatCheck: nid } };
    for (const fn of (docListeners.change || [])) {
      await fn({ target: chk });
    }
  }
  assert.equal(elements.get('artLightCatSelCount').textContent, '2');
  assert.equal(elements.get('artLightCatClearSelBtn').classList.contains('hidden'), false);

  await elements.get('artLightCatBatchHandoutBtn').dispatch('click');
  assert.equal(handoutPayloads.length, 1);
  assert.deepEqual(handoutPayloads[0].nodeIds, ['senior_math_c1_i3', 'senior_en_c1_i1']);

  await elements.get('artLightCatExportDocxBtn').dispatch('click');
  assert.equal(docxPayloads.length, 1);
  assert.equal(docxPayloads[0].docType, 'light_category_list');
  assert.equal(docxPayloads[0].filter, 'red');
  assert.equal(docxPayloads[0].subjectKey, 'math');
});

test('动态难度配比与预测分数区间公式 + 顶部表单与四宫格看板实时双向联动', async () => {
  // 1. 校验后端动态难度配比与排期产能预测区间公式
  const mixBase = computeDynamicDifficultyMix(320, 400);
  assert.deepEqual(mixBase, { '基础': 0.85, '中等': 0.15, '压轴': 0 });

  const mixHigh = computeDynamicDifficultyMix(320, 500);
  assert.ok(mixHigh['中等'] + mixHigh['压轴'] > mixBase['中等'] + mixBase['压轴'], 'higher target should shift share to medium/hard');
  assert.equal(Number((mixHigh['基础'] + mixHigh['中等'] + mixHigh['压轴']).toFixed(2)), 1);

  const partProj = computeProjectedScoreRange({
    baselineTotalScore: 320,
    currentTargetScore: 500,
    progressPct: 0,
    studyMode: 'part_time',
    effectiveStudyDays: 32,
    offlineLessonTotal: 0
  });
  assert.ok(partProj.projectedHigh < 500, `32-day part-time should cap below 500, got ${partProj.projectedHigh}`);
  assert.ok(partProj.capacityWarning.includes('走读课时不足'), `expected part-time warning, got ${partProj.capacityWarning}`);

  const fullProj = computeProjectedScoreRange({
    baselineTotalScore: 320,
    currentTargetScore: 500,
    progressPct: 0,
    studyMode: 'full_time',
    effectiveStudyDays: 142,
    offlineLessonTotal: 120
  });
  assert.ok(fullProj.projectedHigh > partProj.projectedHigh, 'full-time 142d + 120 lessons must project higher than 32d part-time');
  assert.equal(fullProj.capacityWarning, '');

  // 2. 前端 VM 验证：加载走读档案 -> 改摸底/目标/切全脱产/调课次 -> 四宫格实时双向联动
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c); else set.add(c);
        } else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }

  function makeEl(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  const ids = [
    ['artDisplayNameInput', { value: '' }],
    ['artBaselineScoreInput', { value: '380' }],
    ['artTargetScoreInput', { value: '430' }],
    ['artComboSelect', { value: '政史地' }],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artModeFullCard', {}],
    ['artModePartCard', { classes: ['selected'] }],
    ['artFullTimeOpts', { classes: ['hidden'] }],
    ['artPartTimeOpts', {}],
    ['artStartDateInput', { value: '' }],
    ['artEndDateInput', { value: '' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artOfflineLessonsInput', { value: '60' }],
    ['artLessonHintText', {}],
    ['artPartStartDateInput', { value: '' }],
    ['artPartSpanInput', { value: '60' }],
    ['artWeekdayChips', {}],
    ['artSubjectCheckChips', {}],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', { classes: ['hidden'] }],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artCatalogProgressCard', {}],
    ['artCalendarList', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ];
  for (const [id, extra] of ids) elements.set(id, makeEl(id, extra));

  const partTasks = Array.from({ length: 32 }, (_, idx) => ({
    taskId: `pt_${idx + 1}`,
    dayIndex: idx + 1,
    taskDate: '2026-12-01',
    taskKind: 'study',
    subjectKeys: ['math'],
    offlineLessons: [],
    dailySchedule: [],
    totalQuestions: 6,
    status: idx < 2 ? 'graded' : 'pending'
  }));

  const partProfile = {
    profileId: 'prof_part_sync',
    displayName: '走读联动测试生',
    subjectCombo: '政史地',
    baselineTotalScore: 380,
    baselineTier: '400',
    targetTotalScore: 430,
    currentTargetScore: 430,
    projectedScoreLow: 398,
    projectedScoreHigh: 416,
    studyMode: 'part_time',
    startDate: '2026-11-26',
    endDate: '2027-01-24',
    totalPlannedDays: 34,
    offlineLessonTotal: 0,
    mondayRestEnabled: false,
    progressPct: 6.25,
    workloadBudget: { avgSaturationPct: 90 }
  };

  const lightSummary = {
    baselineScore: 380,
    currentExpectedScore: 394,
    scoreGain: 14,
    clearPct: 24.5,
    totals: { totalNodes: 100, initialActiveCount: 80, clearedFromActiveCount: 20, greenCount: 40, yellowCount: 40, redCount: 15, grayCount: 5 },
    subjects: [{ subjectKey: 'math', subjectLabel: '数学', totalNodes: 100, greenCount: 40, yellowCount: 40, redCount: 15, grayCount: 5 }]
  };

  const docListeners = {};
  const documentMock = {
    readyState: 'complete',
    body: { classList: makeClassList() },
    getElementById: id => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); }
  };

  const fetchMock = async (url) => {
    const u = String(url);
    let payload = { ok: true };
    if (u.startsWith('/api/v1/art-sprint/profile')) {
      payload = { ok: true, profile: partProfile, tasks: partTasks, lightSummary };
    } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
      payload = { ok: true, profile: partProfile, task: partTasks[0], questions: [], viewedStudyQIds: [] };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };

  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null
    },
    document: documentMock,
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: fetchMock,
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = documentMock;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 25));

  const kpiEl = elements.get('artKpiStrip');
  const bannerEl = elements.get('artTierMixBanner');

  // 初始回显：非全脱产 32 个学习日，卡片4与消灯总表 24.5% 同步
  assert.ok(kpiEl.innerHTML.includes('非全脱产走读排期'));
  assert.ok(kpiEl.innerHTML.includes('32 个学习日 · 0 节 1 对 1'));
  assert.ok(kpiEl.innerHTML.includes('24.5%'));
  assert.ok(kpiEl.innerHTML.includes('已消灯 20/80 点'));

  // 修改摸底 320 + 目标 500（仍在走读模式下）：卡片1与横幅一致，卡片2显示 500 分 + 走读课时不足警告
  elements.get('artBaselineScoreInput').value = '320';
  await elements.get('artBaselineScoreInput').dispatch('input');
  elements.get('artTargetScoreInput').value = '500';
  await elements.get('artTargetScoreInput').dispatch('input');

  assert.ok(bannerEl.innerHTML.includes('300分档'));
  assert.ok(bannerEl.innerHTML.includes('基础 65% / 中档 30% / 拔高 5%'));
  assert.ok(kpiEl.innerHTML.includes('300 分档'));
  assert.ok(kpiEl.innerHTML.includes('基础 65% / 中档 30% / 拔高 5%'));
  assert.ok(kpiEl.innerHTML.includes('500 分'));
  assert.ok(kpiEl.innerHTML.includes('走读课时不足，建议切换全脱产或增加面授课次以冲刺 500 分'));

  // 切换到全脱产模式 + 输入 120 节 1 对 1：卡片3立即刷新为全脱产 142 天 · 120 节（绝不残留 32 天 · 0 节），且卡片2警告消失
  const fullModeCard = { dataset: { artMode: 'full_time' }, closest: sel => (sel === '[data-art-mode]' ? fullModeCard : null) };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: fullModeCard, preventDefault() {}, stopPropagation() {} });
  }
  elements.get('artOfflineLessonsInput').value = '120';
  await elements.get('artOfflineLessonsInput').dispatch('input');

  assert.ok(kpiEl.innerHTML.includes('全脱产冲刺排期'));
  assert.ok(kpiEl.innerHTML.includes('142 个学习日 · 120 节 1 对 1'));
  assert.ok(!kpiEl.innerHTML.includes('32 个学习日 · 0 节 1 对 1'));
  assert.ok(!kpiEl.innerHTML.includes('走读课时不足'));
});

test('考点深度解析弹窗：历史概念卡完整内容、隐藏内部qId、打印学生/教师版切换与node_study_handout Word导出', async () => {
  // 1. 后端验证：hist_study_json 完整生成【统编历史教材定位】【核心历史时间轴】【核心观点与史实主线】及 node_study_handout .docx
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const histStudyJson = JSON.stringify({
    textbookTrace: { book: '中外历史纲要(上)', unit: '第一单元', lesson: '第1课', subheading: '早期国家', approxPage: 'P4', quote: '宗法制与分封制互为表里。' },
    timeline: [
      { year: '约公元前1046年', event: '武王伐纣建周', significance: '实行分封制与宗法制' }
    ],
    coreOverview: {
      background: '商周之际部落联盟向早期国家转型',
      measures: '以血缘宗法维系政治等级与分封诸侯',
      impact: '确立了“家国同构”的早期政治秩序'
    }
  });
  await env.DB.prepare(
    `INSERT INTO question_bank (
      q_id, stage, subject_key, manual_node_id, difficulty, question_type,
      stem_text, options_json, answer_text, analysis_text, hist_study_json,
      text_hash, semantic_sig, review_status
    ) VALUES ('qb_gpt_mwng1drv_0_2z0h', 'senior', 'hist', 'senior_hist_c1_i1', '基础', '单选',
      '西周分封制与宗法制互为表里的主要历史作用是什么？', '["A. 加强中央集权","B. 巩固统治秩序","C. 消除地方割据","D. 瓦解贵族政治"]',
      'B', '宗法制解决权力继承问题，分封制稳定统治疆域。', ?, 'h_hist_ns_1', 's_hist_ns_1', 'approved')`
  ).bind(histStudyJson).run();

  const nsRes = await callApi(env, '/api/v1/art-sprint/node-study?nodeId=senior_hist_c1_i1');
  assert.equal(nsRes.status, 200);
  const blkMap = Object.fromEntries((nsRes.json.conceptCard?.blocks || []).map(b => [b.label, b]));
  assert.ok(blkMap['统编历史教材定位']?.text.includes('中外历史纲要(上)'), 'missing hist textbook trace text');
  assert.ok(blkMap['核心历史时间轴']?.text.includes('武王伐纣建周'), 'missing hist timeline text');
  assert.ok(blkMap['核心观点与史实主线']?.text.includes('家国同构'), 'missing hist coreOverview text');

  const dlGenRes = await callApi(env, '/api/v1/downloads/generate', {
    method: 'POST',
    body: { userId: 'stu_node_study_1', nodeId: 'senior_hist_c1_i1', docType: 'node_study_handout', edition: 'teacher' }
  });
  assert.equal(dlGenRes.status, 200, dlGenRes.text);
  assert.equal(dlGenRes.json.file.fileType, 'node_study_handout');
  const dlFileRes = await worker.fetch(new Request(`https://mrxu.uk${dlGenRes.json.file.downloadUrl}`, { headers: { 'X-Paper-Access-Code': 'stu-pass' } }), env);
  assert.equal(dlFileRes.status, 200);
  const entries = parseZipStoreEntries(new Uint8Array(await dlFileRes.arrayBuffer()));
  const xml = entries.get('word/document.xml');
  assert.ok(xml.includes('中外历史纲要(上)'));
  assert.ok(xml.includes('武王伐纣建周'));
  assert.ok(xml.includes('家国同构'));
  assert.ok(!xml.includes('qb_gpt_mwng1drv_0_2z0h'), 'internal DB question ID must NOT leak into Word handout');

  // 2. 前端 VM 验证：打开节点深度解析弹窗 -> 渲染概念卡实际文本、隐藏内部 qId、打印版本切换、导出 Word
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); }
        else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }

  function makeEl(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  for (const [id, extra] of [
    ['artDeepStudyModalBackdrop', { classes: ['hidden'] }],
    ['artDeepStudyTitle', {}],
    ['artDeepStudyBody', {}],
    ['artDeepPrintBtn', {}],
    ['artDeepExportDocxBtn', {}],
    ['artDeepSaveNoteBtn', {}],
    ['artDeepCloseBtn', {}],
    ['artDeepPrintPickerBar', { classes: ['hidden'] }],
    ['artDeepPrintPickerCancelBtn', {}],
    ['artDeepStudyPrintRoot', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ]) elements.set(id, makeEl(id, extra));

  const docListeners = {};
  const documentMock = {
    readyState: 'complete',
    body: { classList: makeClassList() },
    getElementById: id => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); }
  };

  let printCount = 0;
  const docxCalls = [];
  const ctx = {
    window: {
      location: { hash: '', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      print: () => { printCount += 1; },
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null,
      MingshiDownloads: {
        exportDocx: async (p) => { docxCalls.push(p); return { ok: true }; }
      }
    },
    document: documentMock,
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url) => {
      const u = String(url);
      if (u.startsWith('/api/v1/art-sprint/node-study')) {
        return { ok: true, status: 200, text: async () => JSON.stringify(nsRes.json) };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: (fn) => { if (typeof fn === 'function') fn(); return 1; },
    clearTimeout: () => {},
    console
  };
  ctx.window.document = documentMock;
  vm.runInNewContext(uiCode, ctx);

  const studyTrigger = {
    dataset: { artNodeStudy: 'senior_hist_c1_i1' },
    closest: sel => (sel === '[data-art-node-study]' ? studyTrigger : null)
  };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: studyTrigger, preventDefault() {}, stopPropagation() {} });
  }
  await new Promise(r => setTimeout(r, 15));

  const bodyHtml = elements.get('artDeepStudyBody').innerHTML;
  assert.ok(bodyHtml.includes('统编历史教材定位') && bodyHtml.includes('中外历史纲要(上)'));
  assert.ok(bodyHtml.includes('核心历史时间轴') && bodyHtml.includes('武王伐纣建周'));
  assert.ok(bodyHtml.includes('核心观点与史实主线') && bodyHtml.includes('家国同构'));
  assert.ok(bodyHtml.includes('经典母题 · 基础必拿分'), 'friendly badge must be shown');
  assert.ok(!bodyHtml.includes('qb_gpt_mwng1drv_0_2z0h'), 'internal qId must be hidden from modal body');
  assert.ok(bodyHtml.includes('data-art-deep-print') && bodyHtml.includes('data-art-deep-docx'));

  // 点击顶部【🖨️ 打印本考点讲义】显示版本选择条，再选择学生版触发 window.print()
  await elements.get('artDeepPrintBtn').dispatch('click');
  assert.equal(elements.get('artDeepPrintPickerBar').classList.contains('hidden'), false);
  const stuPrintRun = {
    dataset: { artDeepPrintRun: 'student' },
    closest: sel => (sel === '[data-art-deep-print-run]' ? stuPrintRun : null)
  };
  for (const fn of (docListeners.click || [])) {
    await fn({ target: stuPrintRun, preventDefault() {}, stopPropagation() {} });
  }
  const printHtml = elements.get('artDeepStudyPrintRoot').innerHTML;
  assert.equal(printCount, 1);
  assert.ok(printHtml.includes('学生空白默写与刷题版'));
  assert.ok(printHtml.includes('中外历史纲要(上)'));
  assert.ok(!printHtml.includes('qb_gpt_mwng1drv_0_2z0h'), 'internal qId must not appear in print root');

  // 点击顶部【📄 导出 Word (.docx)】
  await elements.get('artDeepExportDocxBtn').dispatch('click');
  assert.equal(docxCalls.length, 1);
  assert.equal(docxCalls[0].docType, 'node_study_handout');
  assert.equal(docxCalls[0].nodeId, 'senior_hist_c1_i1');
});

test('卡片4实时预览 + 目标总分与建议课次双向联动 + 消灯总表未保存预览横幅 + 卡片不溢出CSS', async () => {
  // 1. 后端公式校验：365 -> 525（60节）缺口与推荐课次计算，以及增配后覆盖目标的绿色提示
  const lowLessonProj = computeProjectedScoreRange({
    baselineTotalScore: 365,
    currentTargetScore: 525,
    progressPct: 0,
    studyMode: 'full_time',
    effectiveStudyDays: 142,
    offlineLessonTotal: 60
  });
  assert.equal(lowLessonProj.projectedLow, 452);
  assert.equal(lowLessonProj.projectedHigh, 494);
  assert.equal(lowLessonProj.isTargetCovered, false);
  assert.equal(lowLessonProj.scoreGapToTarget, 31);
  assert.ok(lowLessonProj.recommendedLessons > 60, `expected recommendedLessons > 60, got ${lowLessonProj.recommendedLessons}`);
  assert.ok(lowLessonProj.targetGuidance.includes('当前 60 节课次预计达 452~494 分，距 525 分目标还差约 31 分，建议增配至'));
  assert.ok(lowLessonProj.targetGuidance.includes(`${lowLessonProj.recommendedLessons} 节 1 对 1`));

  const coveredProj = computeProjectedScoreRange({
    baselineTotalScore: 365,
    currentTargetScore: 525,
    progressPct: 0,
    studyMode: 'full_time',
    effectiveStudyDays: 142,
    offlineLessonTotal: lowLessonProj.recommendedLessons
  });
  assert.ok(coveredProj.projectedHigh >= 525, `expected projectedHigh >= 525 with ${lowLessonProj.recommendedLessons} lessons, got ${coveredProj.projectedHigh}`);
  assert.equal(coveredProj.isTargetCovered, true);
  assert.equal(coveredProj.targetGuidance, '当前排期与课次配置已覆盖 525 分冲刺目标');

  // 2. CSS 布局防溢出校验：四宫格使用 repeat(4, minmax(0, 1fr)) 与 overflow-wrap: anywhere
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const cssText = fs.readFileSync(path.resolve(process.cwd(), 'style.css'), 'utf8');
  assert.ok(cssText.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), 'KPI grid must enforce 4 minmax(0, 1fr) columns on desktop');
  assert.ok(cssText.includes('overflow-wrap: anywhere'), 'KPI cards must wrap long lines to prevent horizontal clipping');
  assert.ok(cssText.includes('.art-kpi-ok') && cssText.includes('.art-lt-dirty-banner'));

  // 3. 前端 VM 验证：改摸底 365 -> 目标 525（60节）-> 卡片4实时预览 + 卡片2建议课次 + 消灯总表预览横幅 -> 增配课次转绿 -> 保存清除横幅
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); }
        else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }

  function makeElClean(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  for (const [id, extra] of [
    ['artDisplayNameInput', { value: '365冲525测试生' }],
    ['artBaselineScoreInput', { value: '380' }],
    ['artTargetScoreInput', { value: '430' }],
    ['artComboSelect', { value: '政史地' }],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artModeFullCard', { classes: ['selected'] }],
    ['artModePartCard', {}],
    ['artFullTimeOpts', {}],
    ['artPartTimeOpts', { classes: ['hidden'] }],
    ['artStartDateInput', { value: '2026-12-01' }],
    ['artEndDateInput', { value: '2027-05-31' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artOfflineLessonsInput', { value: '60' }],
    ['artLessonHintText', {}],
    ['artPartStartDateInput', { value: '' }],
    ['artPartSpanInput', { value: '60' }],
    ['artWeekdayChips', {}],
    ['artSubjectCheckChips', {}],
    ['artGeneratePlanBtn', { textContent: '生成/更新冲刺方案' }],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', { classes: ['hidden'] }],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artCatalogProgressCard', {}],
    ['artCalendarList', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ]) elements.set(id, makeElClean(id, extra));

  const savedTasks = Array.from({ length: 142 }, (_, idx) => ({
    taskId: `ft_${idx + 1}`,
    dayIndex: idx + 1,
    taskDate: '2026-12-01',
    taskKind: 'study',
    subjectKeys: ['math'],
    offlineLessons: [],
    dailySchedule: [],
    totalQuestions: 6,
    status: 'pending'
  }));

  const initialProfile = {
    profileId: 'prof_linkage_v8',
    displayName: '365冲525测试生',
    subjectCombo: '政史地',
    baselineTotalScore: 380,
    baselineTier: '400',
    targetTotalScore: 430,
    currentTargetScore: 430,
    projectedScoreLow: 405,
    projectedScoreHigh: 422,
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    totalPlannedDays: 182,
    offlineLessonTotal: 60,
    mondayRestEnabled: true,
    progressPct: 0,
    workloadBudget: { avgSaturationPct: 92.5 }
  };

  const initialSummary = {
    baselineScore: 380,
    currentExpectedScore: 410,
    scoreGain: 30,
    clearPct: 24.5,
    totals: { totalNodes: 2467, initialActiveCount: 2100, clearedFromActiveCount: 515, greenCount: 800, yellowCount: 1100, redCount: 400, grayCount: 167 },
    subjects: [{ subjectKey: 'math', subjectLabel: '数学', totalNodes: 400, greenCount: 120, yellowCount: 180, redCount: 80, grayCount: 20 }]
  };

  const updatedProfile = {
    ...initialProfile,
    baselineTotalScore: 365,
    baselineTier: '350',
    targetTotalScore: 525,
    currentTargetScore: 525,
    projectedScoreLow: coveredProj.projectedLow,
    projectedScoreHigh: coveredProj.projectedHigh,
    offlineLessonTotal: lowLessonProj.recommendedLessons,
    progressPct: 12.0
  };
  const updatedSummary = {
    baselineScore: 365,
    currentExpectedScore: coveredProj.projectedHigh,
    scoreGain: coveredProj.projectedHigh - 365,
    clearPct: 12.0,
    totals: { totalNodes: 2467, initialActiveCount: 2240, clearedFromActiveCount: 269, greenCount: 510, yellowCount: 1150, redCount: 770, grayCount: 37 },
    subjects: [{ subjectKey: 'math', subjectLabel: '数学', totalNodes: 400, greenCount: 70, yellowCount: 180, redCount: 140, grayCount: 10 }]
  };

  const docListeners = {};
  const documentMock = {
    readyState: 'complete',
    body: { classList: makeClassList() },
    getElementById: id => elements.get(id) || null,
    querySelectorAll: () => [],
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); }
  };

  let planCreateCalled = 0;
  const fetchMock = async (url, opts = {}) => {
    const u = String(url);
    let payload = { ok: true };
    if (u.startsWith('/api/v1/art-sprint/plan/create')) {
      planCreateCalled += 1;
      payload = { ok: true, profile: updatedProfile, tasks: savedTasks, firstDayTask: savedTasks[0], firstDayQuestions: [], lightSummary: updatedSummary };
    } else if (u.startsWith('/api/v1/art-sprint/profile')) {
      payload = { ok: true, profile: initialProfile, tasks: savedTasks, lightSummary: initialSummary };
    } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
      payload = { ok: true, profile: initialProfile, task: savedTasks[0], questions: [], viewedStudyQIds: [] };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };

  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null
    },
    document: documentMock,
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: fetchMock,
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = documentMock;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 25));

  const kpiEl = elements.get('artKpiStrip');
  const catalogEl = elements.get('artCatalogProgressCard');

  // 初始状态无未保存提示条，卡片4显示 24.5%
  assert.ok(!catalogEl.innerHTML.includes('定档参数已调整'));
  assert.ok(kpiEl.innerHTML.includes('24.5%'));

  // 修改摸底 365、目标 525（60 节课）
  elements.get('artBaselineScoreInput').value = '365';
  await elements.get('artBaselineScoreInput').dispatch('input');
  elements.get('artTargetScoreInput').value = '525';
  await elements.get('artTargetScoreInput').dispatch('input');

  // 断言1：卡片4显示实时预览 + 绿/红/黄/灰预计点数（不再死板显示 24.5% 或 0.0%）
  assert.ok(kpiEl.innerHTML.includes('实时预览'));
  assert.ok(kpiEl.innerHTML.includes('预计需攻克约'));
  assert.ok(kpiEl.innerHTML.includes('365→525 分档'));
  assert.ok(kpiEl.innerHTML.includes('预计起步绿灯') && kpiEl.innerHTML.includes('重点攻克红灯') && kpiEl.innerHTML.includes('战略放弃'));
  assert.ok(!kpiEl.innerHTML.includes('24.5%'));

  // 断言2：卡片2显示 452~494 分及差约 31 分、建议增配至 recommendedLessons 节 1 对 1
  assert.ok(kpiEl.innerHTML.includes(`当前 60 节课次预计达 452~494 分，距 525 分目标还差约 31 分，建议增配至 ${lowLessonProj.recommendedLessons} 节 1 对 1`));

  // 断言3：消灯总表显示实时未保存预览提示横幅（365 → 525 分，2,467 个考点）
  assert.ok(catalogEl.innerHTML.includes('⚠️ 定档参数已调整（365 → 525 分），点击“生成/更新冲刺方案”后将自动重算全部 2,467 个考点灯色与排期'));

  // 断言4：把课次调高到推荐节数后，卡片2转为绿色覆盖提示
  elements.get('artOfflineLessonsInput').value = String(lowLessonProj.recommendedLessons);
  await elements.get('artOfflineLessonsInput').dispatch('input');
  assert.ok(kpiEl.innerHTML.includes('当前排期与课次配置已覆盖 525 分冲刺目标'));
  assert.ok(kpiEl.innerHTML.includes('art-kpi-ok'));

  // 断言5：点击生成/更新冲刺方案保存后，横幅清除且卡片4/总表同步为新灯色数据
  await elements.get('artGeneratePlanBtn').dispatch('click');
  assert.equal(planCreateCalled, 1);
  assert.ok(!catalogEl.innerHTML.includes('定档参数已调整'), 'dirty banner must clear after saving plan');
  assert.ok(catalogEl.innerHTML.includes('🟢 510') || catalogEl.innerHTML.includes('770'));
  assert.ok(kpiEl.innerHTML.includes('12.0%'));
});

test('六科摸底精细录入双向求和 + 目标分数逆向拆解与高考试卷拿分汇总表 + 策略驱动动态日历与Word计划书', async () => {
  // 1. 分科摸底求和、强弱梯度与逆向估算守恒验证
  const customBase = { cn: 88, math: 32, en: 45, politics: 62, hist: 60, geo: 58 };
  assert.equal(Object.values(customBase).reduce((s, v) => s + v, 0), 345);
  assert.equal(classifySubjectStrength('math', 32).level, 'critical');
  assert.equal(classifySubjectStrength('politics', 62).level, 'main');

  const reverseEst = estimateDefaultSubjectBaselines(345, ['cn', 'math', 'en', 'politics', 'hist', 'geo']);
  assert.equal(Object.values(reverseEst).reduce((s, v) => s + v, 0), 345, 'reverse-estimated baselines must sum strictly to 345');

  // 2. 目标分数逆向拆解（345 -> 500，+155，60节1对1，142学习日）：严禁均摊，且试卷分值/学时/课次/节点严格守恒
  const catalogTree = getSeniorCatalogTree(['cn', 'math', 'en', 'politics', 'hist', 'geo']);
  const strat = buildSubjectScoreStrategyTable({
    baselineTotalScore: 345,
    targetTotalScore: 500,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
    studyMode: 'full_time',
    effectiveStudyDays: 142,
    offlineLessonTotal: 60,
    subjectBaselines: customBase,
    catalogTree
  });

  assert.equal(strat.totals.baselineTotal, 345);
  assert.equal(strat.totals.targetTotal, 500);
  assert.equal(strat.totals.gainTotal, 155);
  assert.equal(strat.totals.offlineLessons, 60);
  assert.ok(Math.abs(strat.totals.allocatedHoursTotal - 142 * 10.5) <= 0.2, `expected hours ~${142 * 10.5}, got ${strat.totals.allocatedHoursTotal}`);

  const mathRow = strat.rows.find(r => r.subjectKey === 'math');
  const cnRow = strat.rows.find(r => r.subjectKey === 'cn');
  const enRow = strat.rows.find(r => r.subjectKey === 'en');
  assert.ok(mathRow && cnRow && enRow);
  assert.ok(mathRow.gainScore > cnRow.gainScore, 'non-uniform gain must assign higher gain to weak Math than steady Chinese');
  assert.ok(mathRow.targetScore < 105, `32-base math toward 500 must cap below 105 (got ${mathRow.targetScore}) and drop final壓軸`);
  assert.ok(mathRow.strategicDropText.includes('圆锥曲线第2问') || mathRow.strategicDropText.includes('导数'));
  for (const r of strat.rows) {
    const paperSum = r.paperBreakdown.items.reduce((s, it) => s + Number(it.targetFloor || 0), 0);
    assert.equal(Math.round(paperSum), r.targetScore, `${r.subjectLabel} Gaokao paper floor sum ${paperSum} must match target ${r.targetScore}`);
    assert.ok(r.coreNodeCount > 0, `${r.subjectLabel} must lock >0 D1 catalog nodes`);
  }

  // 3. 后端 API 全链路：strategy/preview -> plan/create（验证汇总表严格驱动日历+非重复饱和度/题量+Word导出）
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const prevRes = await callApi(env, '/api/v1/art-sprint/strategy/preview', {
    method: 'POST',
    body: {
      baselineTotalScore: 345,
      targetTotalScore: 500,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      effectiveStudyDays: 142,
      offlineLessonTotal: 60,
      subjectBaselines: customBase
    }
  });
  assert.equal(prevRes.status, 200);
  assert.equal(prevRes.json.strategyTable.totals.baselineTotal, 345);
  assert.equal(prevRes.json.strategyTable.totals.targetTotal, 500);

  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '战略驱动测试生',
      baselineTotalScore: 345,
      targetTotalScore: 500,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 60,
      mondayRestEnabled: true,
      subjectBaselines: customBase,
      guestId: 'guest_strat_v9'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const createdProf = createRes.json.profile;
  const createdTasks = createRes.json.tasks || [];
  assert.equal(createdProf.baselineTotalScore, 345);
  assert.equal(createdProf.currentTargetScore, 500);
  assert.deepEqual(createdProf.subjectBaselines, customBase);

  const wbStrat = createdProf.workloadBudget?.strategyTable;
  assert.ok(wbStrat?.rows?.length === 6);
  const studyTasks = createdTasks.filter(t => t.taskKind === 'study');
  assert.ok(studyTasks.length > 100);
  assert.ok(studyTasks.every(t => t.dayFocus?.focusTitle && t.dayFocus.focusTitle.includes('·')), 'every study day must carry concrete Gaokao focusTitle');
  assert.ok(studyTasks.every(t => t.saturationPct >= 90 && t.saturationPct <= 95), 'full-time saturation must stay strictly in 90%~95%');
  const distinctSatValues = new Set(studyTasks.slice(0, 15).map(t => `${t.totalQuestions}_${t.saturationPct}`));
  assert.ok(distinctSatValues.size > 3, `calendar days must not repeat a single static question/saturation value (got ${[...distinctSatValues]})`);

  // 验证日历分配出的 1 对 1 各科节数与汇总表第 6 列严格一致
  const actualScheduledLessonsBySubj = {};
  for (const t of studyTasks) {
    for (const l of (t.offlineLessons || [])) {
      actualScheduledLessonsBySubj[l.subjectKey] = (actualScheduledLessonsBySubj[l.subjectKey] || 0) + 1;
    }
  }
  for (const r of wbStrat.rows) {
    assert.equal(actualScheduledLessonsBySubj[r.subjectKey] || 0, r.offlineLessons, `scheduled offline lessons for ${r.subjectKey} must equal strategy table column 6`);
  }

  // 验证《全脱产个性化冲刺计划书》Word 导出写入了 7 列战略汇总表
  const propGenRes = await callApi(env, '/api/v1/downloads/generate', {
    method: 'POST',
    body: { userId: 'guest_strat_v9', profileId: createdProf.profileId, docType: 'proposal' }
  });
  assert.equal(propGenRes.status, 200, propGenRes.text);
  const propFileRes = await worker.fetch(new Request(`https://mrxu.uk${propGenRes.json.file.downloadUrl}`, { headers: { 'X-Paper-Access-Code': 'stu-pass' } }), env);
  assert.equal(propFileRes.status, 200);
  const propXml = parseZipStoreEntries(new Uint8Array(await propFileRes.arrayBuffer())).get('word/document.xml');
  assert.ok(propXml.includes('目标分数逆向拆解与高考试卷拿分策略汇总表'));
  assert.ok(propXml.includes('高考试卷必拿题型与得分底线'));
  assert.ok(propXml.includes('六科总计'));

  // 4. 前端 VM 验证：展开六科录入并求和 -> 汇总表微调守恒 -> 确认生成后日历呈现具体考点与题型聚焦
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const plannerCode = fs.readFileSync(path.resolve(process.cwd(), 'frontend/modules/module-dynamic-plan.js'), 'utf8');
  assert.match(indexHtml, /src="\/frontend\/modules\/module-dynamic-plan\.js\?v=[\w.-]+"/);
  assert.match(plannerCode, /data-dynamic-form/);
  assert.match(plannerCode, /subject\.questionSlots/);
  assert.match(plannerCode, /data-dynamic-confirm/);

  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');
  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); }
        else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }
  function makeEl(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      attrs: {},
      setAttribute: (k, v) => { el.attrs[k] = v; },
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: evExtra.target || el, currentTarget: el, type, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  for (const [id, extra] of [
    ['artDisplayNameInput', { value: '345分艺术生' }],
    ['artBaselineScoreInput', { value: '320' }],
    ['artTargetScoreInput', { value: '500' }],
    ['artComboSelect', { value: '政史地' }],
    ['artToggleSubjectScoresBtn', {}],
    ['artSubjectBaselinesPanel', { classes: ['hidden'] }],
    ['artSubjectGradientSummary', {}],
    ['artResetSubjectScoresBtn', {}],
    ['artSubjectBaselinesGrid', {}],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artModeFullCard', { classes: ['selected'] }],
    ['artModePartCard', {}],
    ['artFullTimeOpts', {}],
    ['artPartTimeOpts', { classes: ['hidden'] }],
    ['artStartDateInput', { value: '2026-12-01' }],
    ['artEndDateInput', { value: '2027-05-31' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artOfflineLessonsInput', { value: '60' }],
    ['artLessonHintText', {}],
    ['artPartStartDateInput', { value: '' }],
    ['artPartSpanInput', { value: '60' }],
    ['artWeekdayChips', {}],
    ['artSubjectCheckChips', {}],
    ['artGeneratePlanBtn', { textContent: '生成方案' }],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', { classes: ['hidden'] }],
    ['artCatalogProgressCard', { classes: ['hidden'] }],
    ['artStrategySummaryCard', { classes: ['hidden'] }],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artCalendarList', {}],
    ['artCalCountBadge', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ]) elements.set(id, makeEl(id, extra));

  let lastPostedBody = null;
  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null
    },
    document: {
      readyState: 'complete',
      body: { classList: makeClassList() },
      getElementById: id => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url, opts = {}) => {
      const u = String(url);
      let payload = { ok: true };
      if (u.startsWith('/api/v1/art-sprint/plan/create')) {
        lastPostedBody = JSON.parse(opts.body || '{}');
        payload = createRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/strategy/preview')) {
        payload = prevRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/profile')) {
        payload = { ok: true, profile: null, tasks: [] };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = ctx.document;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 25));

  // 展开六科录入面板并依次填入 88/32/45/62/60/58 -> 自动汇总成 345
  await elements.get('artToggleSubjectScoresBtn').dispatch('click');
  assert.equal(elements.get('artSubjectBaselinesPanel').classList.contains('hidden'), false);
  for (const [k, v] of Object.entries(customBase)) {
    const fakeInp = { value: String(v), dataset: { artSubjBase: k }, closest: sel => (sel === '[data-art-subj-base]' ? fakeInp : null) };
    await elements.get('artSubjectBaselinesGrid').dispatch('change', { target: fakeInp });
  }
  assert.equal(elements.get('artBaselineScoreInput').value, '345', '6 subject baseline inputs must sum strictly to 345');

  const stratCard = elements.get('artStrategySummaryCard');
  assert.equal(stratCard.classList.contains('hidden'), false);
  assert.ok(stratCard.innerHTML.includes('345 分') && stratCard.innerHTML.includes('500 分'));
  assert.ok(stratCard.innerHTML.includes('急需救火') && stratCard.innerHTML.includes('60 节'));

  // 在汇总表中把政治目标上调为 86 分，总目标输入框应守恒实时同步
  const fakePolTargetInp = { value: '86', dataset: { artStratTarget: 'politics' } };
  await stratCard.dispatch('change', { target: fakePolTargetInp });
  const newTargetSum = Number(elements.get('artTargetScoreInput').value);
  assert.ok(newTargetSum >= 480 && stratCard.innerHTML.includes(`目标 <strong>${newTargetSum} 分`), 'inline target edit must conserve total target');

  // 点击【✅ 确认策略并生成日历排程】，POST 请求必须携带 subjectBaselines + customSubjectTargets，且日历呈现 🎯 具体考点聚焦
  await stratCard.dispatch('click', { target: { id: 'artStrategyApplyBtn', closest: () => null } });
  await new Promise(r => setTimeout(r, 25));
  assert.ok(lastPostedBody?.subjectBaselines?.math === 32);
  assert.ok(lastPostedBody?.customSubjectTargets?.politics === 86);
  const calHtml = elements.get('artCalendarList').innerHTML;
  assert.ok(calHtml.includes('🎯') && calHtml.includes('art-cal-focus'), 'calendar items must render concrete Gaokao focus tags driven by strategy table');
});

test('消灯总表按目录章节正序单调排期 + 严格锁定冲刺日期区间 + 红灯优先面授正课与单行不裁切布局', async () => {
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '排期序校验证学生',
      baselineTotalScore: 345,
      targetTotalScore: 500,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 60,
      mondayRestEnabled: true,
      guestId: 'guest_lt_order'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const profileId = createRes.json.profile.profileId;

  // 1. 拉取数学全量考点明细：校验严格在 [2026-12-01, 2027-05-31] 内且日期按章节正序单调递增
  const mathRes = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&page=1&pageSize=200`);
  assert.equal(mathRes.status, 200);
  const mathNodes = mathRes.json.nodes || [];
  const mathActive = mathNodes.filter(n => n.currentLight === 'red' || n.currentLight === 'yellow');
  assert.ok(mathActive.length > 0);

  let prevDate = '';
  let prevChapterChap1Date = '';
  let offlineCount = 0;
  let focusedCount = 0;
  let selfCount = 0;

  for (const n of mathActive) {
    assert.ok(n.plannedDate >= '2026-12-01' && n.plannedDate <= '2027-05-31', `out-of-range plannedDate=${n.plannedDate} for ${n.nodeId}`);
    assert.ok(!String(n.plannedSlotLabel || '').includes('（'), `redundant subject parentheses in slot label: ${n.plannedSlotLabel}`);
    if (prevDate) {
      assert.ok(n.plannedDate >= prevDate, `non-monotonic light-table date: ${n.nodeId} (${n.plannedDate}) came after (${prevDate})`);
    }
    prevDate = n.plannedDate;
    if (n.chapterId === 'senior_math_c1') {
      if (prevChapterChap1Date) {
        assert.ok(n.plannedDate >= prevChapterChap1Date, `Chapter 1 nodes must increase monotonically: ${n.nodeId}`);
      }
      prevChapterChap1Date = n.plannedDate;
    }
    if (n.currentLight === 'red') {
      if (/^\d{2}月\d{2}日 · 面授正课$/.test(n.plannedSlotLabel || '')) offlineCount += 1;
      else if (/^\d{2}月\d{2}日 · 专项攻坚$/.test(n.plannedSlotLabel || '')) focusedCount += 1;
      else assert.fail(`unexpected red-light slot label: ${n.plannedSlotLabel}`);
    } else if (n.currentLight === 'yellow') {
      assert.match(n.plannedSlotLabel || '', /^\d{2}月\d{2}日 · 自主刷题$/);
      selfCount += 1;
    }
  }
  assert.ok(offlineCount >= 1, `expected red nodes bound to 面授正课, got ${offlineCount}`);

  // 2. 自动修复旧历史脏数据（含 11月27日 等周期外日期或旧括号格式）：重新查询即刻修复为周期内单行正序
  await env.DB.prepare(
    `UPDATE art_node_light_table
     SET planned_date = '2026-11-27', planned_slot_label = '11月27日 · 自主刷题（数学）'
     WHERE profile_id = ? AND subject_key = 'math' AND current_light IN ('red', 'yellow')`
  ).bind(profileId).run();

  const healedRes = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&page=1&pageSize=200`);
  assert.equal(healedRes.status, 200);
  const healedActive = (healedRes.json.nodes || []).filter(n => n.currentLight === 'red' || n.currentLight === 'yellow');
  assert.ok(healedActive.length > 0 && healedActive.every(n => n.plannedDate >= '2026-12-01' && n.plannedDate <= '2027-05-31'));
  assert.ok(healedActive.every(n => !String(n.plannedSlotLabel || '').includes('（')));

  // 3. CSS 验证单行日期不折行与操作列防裁切规则存在
  const fs = await import('node:fs');
  const path = await import('node:path');
  const css = fs.readFileSync(path.resolve(process.cwd(), 'style.css'), 'utf8');
  assert.ok(css.includes('.art-lt-time-cell') && css.includes('.art-lt-act-cell'));
});

test('两层题号级目标与起步诊断引擎：六科图谱满分守恒 + 第一层分配 + 第二层微调与四色判灯直通消灯总表与日历', async () => {
  // 1. 六科题号图谱结构与满分/子问守恒验证
  const catalogTree = getSeniorCatalogTree();
  const sixSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const expectedMax = { cn: 150, math: 150, en: 120, politics: 100, hist: 100, geo: 100 };
  for (const sk of sixSubjects) {
    const qs = GAOKAO_QUESTION_GRAPH[sk];
    assert.ok(Array.isArray(qs) && qs.length > 0, `question graph exists for ${sk}`);
    const qSum = qs.reduce((s, q) => s + Number(q.fullScore || 0), 0);
    assert.equal(qSum, expectedMax[sk], `${sk} questions fullScore sum must equal ${expectedMax[sk]}`);
    for (const q of qs) {
      assert.ok(String(q.gaokaoKnowledgeTags || '').trim().length > 0, `${q.qKey} must have gaokaoKnowledgeTags`);
      assert.ok(Array.isArray(q.catalogChapterIds) && q.catalogChapterIds.length > 0, `${q.qKey} must bind D1 catalogChapterIds`);
      if (Array.isArray(q.subQuestions) && q.subQuestions.length > 0) {
        const subSum = q.subQuestions.reduce((s, sq) => s + Number(sq.fullScore || 0), 0);
        assert.equal(subSum, q.fullScore, `${q.qKey} subQuestions sum must equal ${q.fullScore}`);
      }
    }
  }

  // 2. 第一层系统标准分拆解：500 分档preset与自定义六科目标均严格守恒
  const preset500 = getQuickTargetPresetByTotal(500, sixSubjects);
  assert.equal(Object.values(preset500).reduce((s, v) => s + v, 0), 500);
  const targetSample = { cn: 102, math: 78, en: 90, politics: 80, hist: 76, geo: 74 };
  assert.equal(Object.values(targetSample).reduce((s, v) => s + v, 0), 500);
  for (const sk of sixSubjects) {
    const l1 = computeLayer1QuestionTargets(sk, targetSample[sk], catalogTree);
    const slotSum = l1.slots.reduce((s, sl) => s + Number(sl.layer1Target || 0), 0);
    assert.ok(Math.abs(slotSum - targetSample[sk]) < 0.01, `${sk} layer1 slots sum (${slotSum}) must equal ${targetSample[sk]}`);
  }
  const mathL1 = computeLayer1QuestionTargets('math', 78, catalogTree);
  const mathQ19 = mathL1.questions.find(q => q.qKey === 'math_q19');
  assert.ok(mathQ19 && mathQ19.slots.find(sl => sl.slotId === 'math_q19__q3')?.layer1Target === 0, 'math_q19第(3)问应默认战略放弃(0分)');
  assert.ok(mathL1.droppedQuestionText.length > 0 && mathL1.mustPassFormulaText.length > 0);

  // 3. 第二层个性化诊断：默认继承第一层、手动微调联动与四色判灯
  assert.equal(classifyQuestionSlotLamp(0, 0, 5).light, 'gray');
  assert.equal(classifyQuestionSlotLamp(5, 5, 5).light, 'green');
  assert.equal(classifyQuestionSlotLamp(3, 5, 5).light, 'yellow');
  assert.equal(classifyQuestionSlotLamp(0, 5, 5).light, 'red');
  assert.equal(classifyQuestionSlotLamp(2, 13, 13).light, 'red');

  const diagBase = computeTwoLayerDiagnosis({
    subjects: sixSubjects,
    subjectTargets: targetSample,
    subjectBaselines: { cn: 88, math: 45, en: 62, politics: 60, hist: 58, geo: 55 },
    studentQuestionStarts: {},
    studentQuestionTargetOverrides: {},
    catalogTree
  });
  assert.equal(Math.round(diagBase.totals.layer1TargetTotal), 500);
  assert.equal(Math.round(diagBase.totals.personalTargetTotal), 500);

  const mathQ13L1 = diagBase.bySubject.math.slots.find(sl => sl.slotId === 'math_q13')?.layer1Target || 0;
  const diagOverride = computeTwoLayerDiagnosis({
    subjects: sixSubjects,
    subjectTargets: targetSample,
    subjectBaselines: { cn: 88, math: 45, en: 62, politics: 60, hist: 58, geo: 55 },
    studentQuestionStarts: { math: { math_q1: 5, math_q15__q1: 0, math_q15__q2: 0 } },
    studentQuestionTargetOverrides: { math: { math_q13: mathQ13L1 === 0 ? 5 : mathQ13L1 + 5 } },
    catalogTree
  });
  const deltaQ13 = (mathQ13L1 === 0 ? 5 : mathQ13L1 + 5) - mathQ13L1;
  assert.equal(diagOverride.bySubject.math.personalTargetTotal, 78 + deltaQ13);
  assert.equal(Math.round(diagOverride.totals.personalTargetTotal), 500 + deltaQ13);
  assert.equal(diagOverride.hasDetailedStart, true);
  assert.equal(diagOverride.hasPersonalTargetOverrides, true);

  // 4. 后端 E2E：question-graph + plan/create 写入 questionDiagnosis 并精确驱动 D1 消灯总表
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const graphRes = await callApi(env, '/api/v1/art-sprint/question-graph?subjects=cn,math,en,politics,hist,geo');
  assert.equal(graphRes.status, 200, graphRes.text);
  assert.ok(graphRes.json.ok && Array.isArray(graphRes.json.graph?.math) && graphRes.json.graph.math.some(q => q.qKey === 'math_q1'));

  const planRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '题号两层诊断学生',
      baselineTotalScore: 345,
      targetTotalScore: 500,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 60,
      mondayRestEnabled: true,
      customSubjectTargets: targetSample,
      studentQuestionStarts: {
        math: { math_q1: 5, math_q15__q1: 0, math_q15__q2: 0 }
      },
      studentQuestionTargetOverrides: {
        math: { math_q15__q1: 6, math_q15__q2: 7, math_q19__q1: 0, math_q19__q2: 0, math_q19__q3: 0 }
      },
      guestId: 'guest_qdiag_e2e'
    }
  });
  assert.equal(planRes.status, 200, planRes.text);
  assert.ok(planRes.json.profile?.questionDiagnosis?.bySubject?.math);

  const profileId = planRes.json.profile.profileId;
  const allMathNodes = [];
  let ltPage = 1;
  let ltTotalPages = 1;
  do {
    const ltRes = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(profileId)}&subjectKey=math&page=${ltPage}&pageSize=200`);
    assert.equal(ltRes.status, 200);
    allMathNodes.push(...(ltRes.json.nodes || []));
    ltTotalPages = Number(ltRes.json.totalPages || 1);
    ltPage += 1;
  } while (ltPage <= ltTotalPages);

  const nodesById = new Map(allMathNodes.map(n => [n.nodeId, n]));
  assert.equal(nodesById.get('senior_math_c1_i1')?.currentLight, 'green', 'math_q1 start=5 >= target=5 -> 集合模块亮绿灯');
  const q15Node = nodesById.get('senior_math_c32_i1');
  assert.equal(q15Node?.currentLight, 'red', 'math_q15 start=0 < target=13 -> 解三角形亮红灯');
  assert.ok(q15Node.plannedDate >= '2026-12-01' && q15Node.plannedDate <= '2027-05-31', '红灯排期必须在冲刺区间内');
  assert.ok(allMathNodes.some(n => n.currentLight === 'red' && String(n.plannedSlotLabel || '').includes('面授正课')), '数学红灯考点应优先绑定面授正课时段');
  assert.equal(nodesById.get('senior_math_c21_i1')?.currentLight, 'gray', 'math_q19 target=0 -> 压轴导数战略放弃亮灰灯');

  // 5. 前端 VM E2E：总分快选档 -> 分科目标反推与修改守恒 -> 打开题号级诊断弹窗 -> 填写起步与目标 -> 保存下发日历与汇总表
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const plannerCode = fs.readFileSync(path.resolve(process.cwd(), 'frontend/modules/module-dynamic-plan.js'), 'utf8');
  assert.match(indexHtml, /src="\/frontend\/modules\/module-scene-foundation\.js\?v=[\w.-]+"/);
  assert.match(plannerCode, /data-dynamic-score/);
  assert.match(plannerCode, /data-dynamic-confirm/);
  assert.match(plannerCode, /subject\.questionSlots/);

  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');
  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); }
        else if (force) set.add(c);
        else set.delete(c);
      },
      contains: c => set.has(c)
    };
  }
  function makeEl(id, extra = {}) {
    const listeners = {};
    const el = {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      attrs: {},
      setAttribute: (k, v) => { el.attrs[k] = v; },
      classList: makeClassList(extra.classes || []),
      addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
      dispatch: async (type, evExtra = {}) => {
        for (const fn of (listeners[type] || [])) {
          await fn({ target: evExtra.target || el, currentTarget: el, type, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
    return el;
  }

  const elements = new Map();
  for (const [id, extra] of [
    ['artDisplayNameInput', { value: '题号两层VM测试生' }],
    ['artBaselineScoreInput', { value: '345' }],
    ['artTargetScoreInput', { value: '450' }],
    ['artComboSelect', { value: '政史地' }],
    ['artToggleSubjectScoresBtn', {}],
    ['artSubjectBaselinesPanel', { classes: ['hidden'] }],
    ['artSubjectGradientSummary', {}],
    ['artResetSubjectScoresBtn', {}],
    ['artSubjectBaselinesGrid', {}],
    ['artTargetTierQuickBtns', {}],
    ['artSubjectTargetsBar', {}],
    ['artSubjectTargetsGrid', {}],
    ['artResetTargetSubjsBtn', {}],
    ['artOpenQDiagFromTargetsBtn', {}],
    ['artOpenQuestionDiagBtn', {}],
    ['artQuestionDiagModalBackdrop', { classes: ['hidden'] }],
    ['artQDiagGlobalSummary', {}],
    ['artQDiagSubjectTabs', {}],
    ['artQDiagToolbar', {}],
    ['artQDiagBody', {}],
    ['artQDiagFooterSummary', {}],
    ['artQDiagApplyBtn', {}],
    ['artQDiagCloseBtn', {}],
    ['artQDiagCancelBtn', {}],
    ['artLiveTierBadge', {}],
    ['artTierMixBanner', {}],
    ['artModeFullCard', { classes: ['selected'] }],
    ['artModePartCard', {}],
    ['artFullTimeOpts', {}],
    ['artPartTimeOpts', { classes: ['hidden'] }],
    ['artStartDateInput', { value: '2026-12-01' }],
    ['artEndDateInput', { value: '2027-05-31' }],
    ['artTotalDaysInput', { value: '182' }],
    ['artMondayRestCheck', { checked: true }],
    ['artOfflineLessonsInput', { value: '60' }],
    ['artLessonHintText', {}],
    ['artPartStartDateInput', { value: '' }],
    ['artPartSpanInput', { value: '60' }],
    ['artWeekdayChips', {}],
    ['artSubjectCheckChips', {}],
    ['artGeneratePlanBtn', { textContent: '生成方案' }],
    ['artSprintWorkbench', { classes: ['hidden'] }],
    ['authGate', {}],
    ['mainApp', { classes: ['hidden'] }],
    ['artKpiStrip', { classes: ['hidden'] }],
    ['artCatalogProgressCard', { classes: ['hidden'] }],
    ['artStrategySummaryCard', { classes: ['hidden'] }],
    ['artWorkbenchTabs', {}],
    ['artMainGrid', {}],
    ['artCalendarList', {}],
    ['artCalCountBadge', {}],
    ['artActiveDayTitle', {}],
    ['artActiveDayMeta', {}],
    ['artPrintTaskBtn', {}],
    ['artToggleGradeBtn', {}],
    ['artDailyScheduleCard', {}],
    ['artPrintSheet', {}],
    ['artGradeChipGrid', {}],
    ['artGradeLiveSummary', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ]) elements.set(id, makeEl(id, extra));

  let lastPostedBody = null;
  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null
    },
    document: {
      readyState: 'complete',
      body: { classList: makeClassList() },
      getElementById: id => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url, opts = {}) => {
      const u = String(url);
      let payload = { ok: true };
      if (u.startsWith('/api/v1/art-sprint/question-graph')) {
        payload = graphRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/plan/create')) {
        lastPostedBody = JSON.parse(opts.body || '{}');
        payload = planRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/profile')) {
        payload = { ok: true, profile: null, tasks: [] };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = ctx.document;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 30));

  // A. 点击【🎯 500分】总分快速定档，自动反推六科目标分并更新总目标为 500
  const presetBtn500 = { dataset: { artTargetPreset: '500' }, closest: sel => (sel === '[data-art-target-preset]' ? presetBtn500 : null) };
  await elements.get('artTargetTierQuickBtns').dispatch('click', { target: presetBtn500 });
  assert.equal(elements.get('artTargetScoreInput').value, '500');
  assert.ok(elements.get('artSubjectTargetsGrid').innerHTML.includes('data-art-subj-target="math"'));

  // B. 手动修改数学第一层单科目标分为 86 -> 总目标实时联动增加
  const mathSubjInp = { value: '86', dataset: { artSubjTarget: 'math' }, closest: sel => (sel === '[data-art-subj-target]' ? mathSubjInp : null) };
  await elements.get('artSubjectTargetsGrid').dispatch('change', { target: mathSubjInp });
  assert.ok(Number(elements.get('artTargetScoreInput').value) > 500);

  // C. 打开【🎯 第二层：按高考题号拆解起点与目标】，验证渲染历年考点 + D1 章节标签 + 切换到数学 tab 填写起步/个人目标
  await elements.get('artOpenQuestionDiagBtn').dispatch('click');
  assert.equal(elements.get('artQuestionDiagModalBackdrop').classList.contains('hidden'), false);
  const mathTabBtn = { dataset: { artQdiagTab: 'math' }, closest: sel => (sel === '[data-art-qdiag-tab]' ? mathTabBtn : null) };
  await elements.get('artQuestionDiagModalBackdrop').dispatch('click', { target: mathTabBtn });
  const diagHtml = elements.get('artQDiagBody').innerHTML;
  assert.ok(diagHtml.includes('data-art-qdiag-chapter=') && diagHtml.includes('data-art-qdiag-start="math_q1"'));

  const q1StartInp = { value: '5', dataset: { artQdiagStart: 'math_q1', artQdiagMax: '5' } };
  await elements.get('artQuestionDiagModalBackdrop').dispatch('change', { target: q1StartInp });
  const q15StartInp = { value: '0', dataset: { artQdiagStart: 'math_q15__q1', artQdiagMax: '6' } };
  await elements.get('artQuestionDiagModalBackdrop').dispatch('change', { target: q15StartInp });
  const q15TargetInp = { value: '6', dataset: { artQdiagTarget: 'math_q15__q1', artQdiagMax: '6' } };
  await elements.get('artQuestionDiagModalBackdrop').dispatch('change', { target: q15TargetInp });

  // D. 点击【✅ 保存诊断并同步全科方案】-> POST 携带 studentQuestionStarts / studentQuestionTargetOverrides，并刷新汇总表/消灯表/日历
  await elements.get('artQDiagApplyBtn').dispatch('click');
  await new Promise(r => setTimeout(r, 30));
  assert.equal(elements.get('artQuestionDiagModalBackdrop').classList.contains('hidden'), true);
  assert.equal(lastPostedBody?.studentQuestionStarts?.math?.math_q1, 5);
  assert.equal(lastPostedBody?.studentQuestionTargetOverrides?.math?.math_q15__q1, 6);
  assert.ok(elements.get('artStrategySummaryCard').innerHTML.includes('高考试卷必拿题型与得分底线'));
  assert.ok(elements.get('artCalendarList').innerHTML.length > 0);
});

test('LaTeX 公式原子保护与全站自愈：挖空严禁切碎 $...$、Word 符号映射与前端弹窗 KaTeX 联动', async () => {
  // 1. 复现并彻底消灭截图 Bug：《3. 列举法》
  const enumItem = {
    subjectKey: 'math',
    blockType: 'math_formula_card',
    title: '3. 列举法',
    contentText: '3. 列举法：$A = \\{p, q\\} \\iff p \\in A, q \\in A, p \\neq q$（当元素个数有限且较少时使用）'
  };
  const enumCloze = buildClozeForRecitationItem(enumItem);
  assert.equal(enumCloze.clozeText.includes(', q\\}'), false, '绝不允许残余半截 , q\\}');
  assert.equal(enumCloze.clozeText.includes('\\iff'), false, '整块公式应整体转为下划线空白');
  assert.ok(enumCloze.clozeText.includes('（1）') && enumCloze.clozeText.includes('（当元素个数有限且较少时使用）'));
  assert.equal(hasBrokenLatexOrOddDollar(enumCloze.clozeText), false);
  assert.equal(enumCloze.answers[0]?.answer, '$A = \\{p, q\\} \\iff p \\in A, q \\in A, p \\neq q$');

  // 2. 分式、根号、集合补集、双公式与冒号不误切测试
  const multiMathItem = {
    subjectKey: 'math',
    blockType: 'math_formula_card',
    title: '均值与集合条件',
    contentText: '重要性质：已知 $S = \\{x : x > 0\\}$，则 $\\frac{a+b}{2} \\ge \\sqrt{ab}$ 且 $\\complement_U A=\\{x\\mid x\\in U\\text{ 且 }x\\notin A\\}$'
  };
  const multiCloze = buildClozeForRecitationItem(multiMathItem);
  assert.equal(hasBrokenLatexOrOddDollar(multiCloze.clozeText), false, '多公式挖空其一后，其余公式必须保持成对 $...$ 完整');
  assert.ok(multiCloze.clozeText.includes('$S = \\{x : x > 0\\}$'));
  assert.ok(multiCloze.clozeText.includes('$\\frac{a+b}{2} \\ge \\sqrt{ab}$'));

  const parenDisplayCloze = buildClozeForRecitationItem({
    subjectKey: 'math',
    title: '复合公式',
    contentText: '求解推导：当 $$x > 0$$ 时满足 \\(f(x) = \\sqrt{x^2 + 1}, g(x) = \\frac{1}{x}\\)'
  });
  assert.equal(hasBrokenLatexOrOddDollar(parenDisplayCloze.clozeText), false);

  const colonSplit = splitFirstColonOutsideMath('$\\{x : x > 0\\}$：表示正实数集');
  assert.equal(colonSplit.head, '$\\{x : x > 0\\}$');
  assert.equal(colonSplit.body, '表示正实数集');
  const slicedMath = safeSlicePreservingMath('结论：$A = \\{p, q\\} \\iff p \\in A, q \\in A$', 20, '…');
  assert.equal(hasBrokenLatexOrOddDollar(slicedMath), false);

  // 3. 残缺/奇数 $ 与公式外裸露 LaTeX 自愈函数测试
  const legacyBrokenCloze = '3. 列举法：（1）____________, q\\} \\iff p \\in A, q \\in A$（当元素较少时使用）';
  const healedCloze = sanitizeBrokenLatexText(legacyBrokenCloze, { mode: 'cloze' });
  assert.equal(hasBrokenLatexOrOddDollar(healedCloze), false);
  assert.equal(healedCloze.includes(', q\\}'), false);
  assert.ok(healedCloze.includes('（1）____________'));

  const brokenTailStub = sanitizeBrokenLatexText('x^{2}＋2x＋2－4$\\s', { mode: 'display' });
  assert.equal(hasBrokenLatexOrOddDollar(brokenTailStub), false);
  assert.equal(brokenTailStub.includes('$\\s'), false);

  const exposedCmd = sanitizeBrokenLatexText('集合关系 \\complement_U A \\subseteq U 且 x \\le 3', { mode: 'display' });
  assert.equal(hasBrokenLatexOrOddDollar(exposedCmd), false);
  assert.ok(exposedCmd.includes('$\\complement_U A \\subseteq U$') && exposedCmd.includes('$x \\le 3$'));

  const benignCurrency = 'International fee is $5 per book and $12.50 total.';
  assert.equal(hasBrokenLatexOrOddDollar(benignCurrency), false);
  assert.equal(sanitizeBrokenLatexText(benignCurrency, { mode: 'display' }), benignCurrency);

  // 4. docx Unicode 清洗 & 节点讲义 Word 导出检验
  const docxConverted = formatMathToDocxText('$A = \\{p, q\\} \\iff p \\in A \\land q \\in A, \\complement_U A \\nsubseteq B \\cdots$');
  assert.ok(docxConverted.includes('⇔') && docxConverted.includes('∧') && docxConverted.includes('∁') && docxConverted.includes('⊈') && docxConverted.includes('…'));
  assert.equal(docxConverted.includes('\\iff'), false);

  const docxRes = buildNodeStudyHandoutDocx({
    studentName: '集合公式测试生',
    edition: 'student',
    node: { subjectKey: 'math', subjectLabel: '数学', chapterTitle: '第1讲 集合', title: '1 题型一：集合的表示：列举法、描述法' },
    recitations: [{
      ...enumItem,
      clozeText: legacyBrokenCloze,
      clozeAnswers: enumCloze.answers
    }]
  });
  const docXml = parseZipStoreEntries(docxRes.bytes).get('word/document.xml');
  assert.equal(docXml.includes(', q}'), false, 'Word 导出同样需自愈并剔除半截公式残留');

  // 5. 前端 VM 验证：buildClientClozeFallback + renderHandoutRecitationHtml 自愈 + 弹窗 renderMath 调用
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      toggle: (c, force) => { if (force === undefined) { if (set.has(c)) set.delete(c); else set.add(c); } else if (force) set.add(c); else set.delete(c); },
      contains: c => set.has(c)
    };
  }
  function makeEl(id, extra = {}) {
    const listeners = {};
    return {
      id,
      value: '',
      checked: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      style: {},
      dataset: {},
      attrs: {},
      setAttribute: (k, v) => { },
      classList: makeClassList(extra.classes || []),
      addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); },
      dispatch: async (t, evExtra = {}) => {
        for (const fn of (listeners[t] || [])) {
          await fn({ target: evExtra.target || { id }, currentTarget: { id }, type: t, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      focus: () => {},
      scrollIntoView: () => {},
      ...extra
    };
  }

  const elements = new Map();
  for (const [id, extra] of [
    ['artDeepStudyModalBackdrop', { classes: ['hidden'] }],
    ['artDeepStudyTitle', {}],
    ['artDeepStudyBody', {}],
    ['artDeepPrintPickerBar', { classes: ['hidden'] }],
    ['artTargetedHandoutModalBackdrop', { classes: ['hidden'] }],
    ['artTargetedHandoutTitle', {}],
    ['artTargetedHandoutSub', {}],
    ['artTargetedHandoutBody', {}],
    ['artRecitPendingList', {}],
    ['artRecitTodayList', {}],
    ['artRecitTomorrowList', {}],
    ['enToastNotice', { classes: ['hidden'] }]
  ]) elements.set(id, makeEl(id, extra));

  const mathRenderedEls = [];
  const docListeners = {};
  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      renderMathInElement: el => { mathRenderedEls.push(el?.id || 'unknown'); },
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null
    },
    document: {
      readyState: 'complete',
      body: { classList: makeClassList() },
      getElementById: id => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: (t, fn) => { (docListeners[t] ||= []).push(fn); },
      dispatch: async (t, evExtra = {}) => {
        for (const fn of (docListeners[t] || [])) {
          await fn({ target: evExtra.target || { id: 'doc' }, currentTarget: { id: 'doc' }, type: t, preventDefault() {}, stopPropagation() {}, ...evExtra });
        }
      }
    },
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url) => {
      const u = String(url);
      let payload = { ok: true };
      if (u.startsWith('/api/v1/art-sprint/node-study')) {
        payload = {
          ok: true,
          node: { nodeId: 'senior_math_c1_i1', subjectKey: 'math', subjectLabel: '数学', chapterTitle: '第1讲 集合', title: '1 题型一：列举法' },
          conceptCard: { title: '概念卡', blocks: [{ label: '集合定义', lines: ['3. 列举法：$A = \\{p, q\\} \\iff p \\in A, q \\in A$'] }] },
          recitations: [{
            itemId: 'math_rec_c1_1',
            subjectKey: 'math',
            title: '3. 列举法',
            contentText: enumItem.contentText,
            clozeText: legacyBrokenCloze,
            clozeAnswers: enumCloze.answers
          }],
          questions: []
        };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = ctx.document;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 25));

  // 通过点击 [data-art-node-study] 触发 openNodeDeepStudyModal：验证自愈剔除残余半截公式，并在弹窗插入 DOM 后调用 renderMathInElement
  const nodeBtn = { dataset: { artNodeStudy: 'senior_math_c1_i1' }, closest: sel => (sel === '[data-art-node-study]' ? nodeBtn : null) };
  await ctx.document.dispatch('click', { target: nodeBtn });
  await new Promise(r => setTimeout(r, 30));

  const deepHtml = elements.get('artDeepStudyBody').innerHTML;
  const clozePreviewPart = deepHtml.split('[学生挖空版预览]')[1] || '';
  assert.ok(clozePreviewPart.length > 0, '教师深度解析弹窗应展示学生挖空版预览');
  assert.equal(clozePreviewPart.includes(', q\\}'), false, '学生挖空版预览不可残留半截 LaTeX');
  assert.ok(clozePreviewPart.includes('（1）____________'), '受损挖空文本应在渲染阶段自动重算为完整下划线');
  assert.ok(deepHtml.includes('$A = \\{p, q\\} \\iff p \\in A, q \\in A'), '原文公式与定界符须完整保留');
  assert.ok(mathRenderedEls.includes('artDeepStudyBody'), '深度解析弹窗渲染后必须调用 renderMathInElement');
});

test('靶向考点严格联动出题 + 单节考点严格去重 + 残缺空白等号题干100%拦截 + 消灯与Word实时刷新', async () => {
  // 1. 残缺题干门禁单元测试
  assert.equal(inspectBrokenMathStem('（5分）在△ABC中，∠A= ，a= c，则 = ．', 'math').isBroken, true);
  assert.equal(inspectBrokenMathStem('（2011•大同校级模拟）分解因式： = ．', 'math').isBroken, true);
  assert.equal(inspectBrokenMathStem('（2018•模拟）设x1、x2是方程的两根，且 + = ，求k的值．', 'math').isBroken, true);
  assert.equal(inspectBrokenMathStem('若x1= 是二次方程x2+ax+1=0的一个根', 'math').isBroken, true);
  assert.equal(
    inspectBrokenMathStem('（6 分）（2016•浙江）设函数f（x）=x3+3x2+1，已知a≠0，且f（x）﹣f（a）=（x﹣b） （x﹣a）2，x∈R，则实数a= ，b= ．', 'math').isBroken,
    false,
    '正规填空题（则实数a= , b= .）不可误伤'
  );
  assert.equal(
    isArtSprintQuestionUsable({
      subject_key: 'math',
      stem_text: '（5分）在△ABC中，∠A= ，a= c，则 = ．',
      answer_text: '60°',
      analysis_text: '由正弦定理求解'
    }),
    false
  );
  assert.equal(
    isArtSprintQuestionUsable({
      subject_key: 'math',
      stem_text: '已知集合 $A=\\{1,2,3\\}, B=\\{2,3,4\\}$，求 $A \\cap B$。',
      answer_text: '$\\{2,3\\}$',
      analysis_text: '取两集合公共元素可得交集。'
    }),
    true
  );

  // 2. 构造 D1 测试库：第1讲 c1_i1~c1_i4 放充分完整题 + 混入1道 ∠A= , a= c 残缺题；另外在 c32_i1 放解三角形题
  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const extraStmts = [];
  // 故意往 c1_i1 插入截图同款残缺空白等号题，必须被 100% 过滤
  extraStmts.push(
    env.DB.prepare(
      `INSERT INTO question_bank (
        q_id, stage, subject_key, manual_node_id, difficulty, question_type,
        stem_text, options_json, answer_text, analysis_text, math_study_json,
        text_hash, semantic_sig, review_status
      ) VALUES ('qb_broken_ocr_math', 'senior', 'math', 'senior_math_c1_i1', '基础', '填空',
        '（5分）在△ABC中，∠A= ，a= c，则 = ．', '[]', '1', '由正弦定理即可求解', '', 'h_broken_ocr', 's_broken_ocr', 'approved')`
    )
  );
  // 给 c32_i1 与 c2_i1 插入充足合法题目用于验证消灯切换后的题目联动刷新
  for (let i = 1; i <= 12; i++) {
    extraStmts.push(
      env.DB.prepare(
        `INSERT INTO question_bank (
          q_id, stage, subject_key, manual_node_id, difficulty, question_type,
          stem_text, options_json, answer_text, analysis_text, math_study_json,
          text_hash, semantic_sig, review_status
        ) VALUES (?, 'senior', 'math', ?, '基础', '单选',
          ?, '["A. 1","B. 2","C. 3","D. 4"]', 'B', '标准详尽解析内容。', '', ?, ?, 'approved')`
      ).bind(
        `qb_trig_extra_${i}`,
        i <= 6 ? 'senior_math_c2_i1' : 'senior_math_c32_i1',
        i <= 6 ? `常用逻辑用语充分必要条件精选题 #${i}：已知 $p: x>1, q: x^2>1$。` : `解三角形正余弦定理专练 #${i}：在$\\triangle ABC$中，$a=3, b=4, C=60^\\circ$。`,
        `h_trig_${i}`,
        `s_trig_${i}`
      )
    );
  }
  await env.DB.batch(extraStmts);

  // 3. 创建方案 -> 读取 Day 1 task-detail
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '靶向联动测试生',
      baselineTotalScore: 345,
      targetTotalScore: 500,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 60,
      mondayRestEnabled: true,
      guestId: 'guest_target_link'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const profileId = createRes.json.profile.profileId;
  const firstStudy = createRes.json.firstDayTask;
  assert.ok(firstStudy?.taskId);

  const detail1 = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(firstStudy.taskId)}`);
  assert.equal(detail1.status, 200, detail1.text);
  const mathTags1 = detail1.json.lessonNodeTags?.bySubject?.math || [];
  assert.ok(mathTags1.length > 0, 'Day 1 应挂载数学靶向考点');
  assert.equal(new Set(mathTags1.map(n => n.nodeId)).size, mathTags1.length, '单节数学靶向考点不可出现重复 nodeId');
  assert.equal(new Set(mathTags1.map(n => n.nodeTitle)).size, mathTags1.length, '单节数学靶向考点不可出现重复标题');

  const mathTagSet1 = new Set(mathTags1.map(n => n.nodeId));
  const mathQs1 = (detail1.json.questions || []).filter(q => q.subjectKey === 'math');
  assert.ok(mathQs1.length > 0, '过关训练应包含数学题');
  assert.equal(mathQs1.some(q => q.qId === 'qb_broken_ocr_math' || String(q.stem || '').includes('∠A= ')), false, '残缺空白等号题必须被100%拦截');
  assert.ok(
    mathQs1.every(q => mathTagSet1.has(q.manualNodeId)),
    `过关训练数学题必须100%命中当日挂载靶向考点(${[...mathTagSet1].join(',')})，实际为 ${mathQs1.map(q => q.manualNodeId).join(',')}`
  );

  // 4. 人为写入重复同名节点 senior_math_c1_i6 与 senior_math_c2_i6 为红灯，验证 getLessonNodeTagsForTask 严格按标题+ID去重
  await env.DB.prepare(
    `UPDATE art_node_light_table
     SET current_light = 'red', planned_task_id = ?, planned_date = ?
     WHERE profile_id = ? AND node_id IN ('senior_math_c1_i6', 'senior_math_c2_i6')`
  ).bind(firstStudy.taskId, firstStudy.taskDate, profileId).run();
  const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
  const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(firstStudy.taskId).first();
  const dedupTags = await getLessonNodeTagsForTask(env.DB, { profileRow: profRow, taskRow });
  const comboNodes = (dedupTags.bySubject.math || []).filter(n => n.nodeTitle.includes('集合与排列组合的密切结合'));
  assert.ok(comboNodes.length <= 1, `同标题考点在同一节课绝不允许重复出现2次，当前=${comboNodes.length}`);

  // 5. 消灯推进靶向考点后 -> 重新拉取 task-detail 与 Word task_packet，验证试卷与导出包自动同步切换到新靶向考点
  const clearNodes = [...new Set([...mathTagSet1, 'senior_math_c1_i5', 'senior_math_c1_i6', 'senior_math_c1_i7', 'senior_math_c2_i6'])];
  const clearRes = await callApi(env, '/api/v1/art-sprint/light-table/clear-nodes', {
    method: 'POST',
    body: { profileId, nodeIds: clearNodes, variantPassed: true, recitationPassed: true }
  });
  assert.equal(clearRes.status, 200);

  const detail2 = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(firstStudy.taskId)}`);
  assert.equal(detail2.status, 200);
  const mathTags2 = detail2.json.lessonNodeTags?.bySubject?.math || [];
  const mathTagSet2 = new Set(mathTags2.map(n => n.nodeId));
  assert.ok(mathTagSet2.size > 0 && ![...mathTagSet2].every(id => mathTagSet1.has(id)), '消灯后当日靶向考点应推进到下一批未过关考点');
  const mathQs2 = (detail2.json.questions || []).filter(q => q.subjectKey === 'math');
  assert.ok(mathQs2.some(q => q.manualNodeId === 'senior_math_c2_i1' || mathTagSet2.has(q.manualNodeId)), '过关训练题目应同步刷新为新靶向考点下的题目');

  const pktDocxRes = await callApi(env, '/api/v1/downloads/generate', {
    method: 'POST',
    body: { userId: 'guest_target_link', profileId, taskId: firstStudy.taskId, docType: 'task_packet' }
  });
  assert.equal(pktDocxRes.status, 200, pktDocxRes.text);
  const pktFileRes = await worker.fetch(new Request(`https://mrxu.uk${pktDocxRes.json.file.downloadUrl}`, { headers: { 'X-Paper-Access-Code': 'stu-pass' } }), env);
  assert.equal(pktFileRes.status, 200);
  const pktXml = parseZipStoreEntries(new Uint8Array(await pktFileRes.arrayBuffer())).get('word/document.xml');
  assert.equal(pktXml.includes('∠A= ，a= c'), false, 'Word 导出同样严禁出现残缺空白等号题');
  assert.ok(pktXml.includes('常用逻辑用语充分必要条件精选题') || mathTags2.some(n => pktXml.includes(n.nodeTitle)), 'Word 导出任务单须同步刷新为最新靶向考点题目');
});

test('昨日全任务逐题逐条核验中枢 + 错题本 + 特别死磕专区2轮解锁 + 课表衔接 + 错题本Word导出与前端VM', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');

  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  // 为多个数学/历史节点准备充足母题 + 同型变式题，以及 5 科背诵卡
  const seedStmts = [];
  for (let i = 1; i <= 8; i++) {
    const nid = i <= 4 ? 'senior_math_c1_i1' : 'senior_math_c1_i2';
    seedStmts.push(
      env.DB.prepare(
        `INSERT INTO question_bank (
          q_id, stage, subject_key, manual_node_id, difficulty, question_type,
          stem_text, options_json, answer_text, analysis_text, math_study_json,
          text_hash, semantic_sig, review_status
        ) VALUES (?, 'senior', 'math', ?, '基础', '单选',
          ?, '["A. 1","B. 2","C. 3","D. 4"]', 'B', '同考点阶梯解析。', '', ?, ?, 'approved')`
      ).bind(
        `qb_yhub_m_${i}`,
        nid,
        `集合与不等式核验测试题 #${i}：已知集合 $A=\\{x|x>${i}\\}, B=\\{1,2,3,4,5\\}$，求 $A\\cap B$。`,
        `hyh_m_${i}`,
        `syh_m_${i}`
      )
    );
  }
  await env.DB.batch(seedStmts);

  // 1. 建立 40 节面授 + 自习混排方案（含无面授与有面授的学习日）
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '昨日闭环死磕测试生',
      baselineTotalScore: 345,
      targetTotalScore: 495,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-01-15',
      offlineLessonTotal: 40,
      mondayRestEnabled: true,
      guestId: 'guest_yhub_e2e'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const profileId = createRes.json.profile.profileId;
  const tasks = createRes.json.tasks || [];
  const studyTasks = tasks.filter(t => t.taskKind === 'study');
  assert.ok(studyTasks.length >= 4);

  const day1Task = studyTasks[0];
  const dayWithOffline = studyTasks.find((t, idx) => idx >= 1 && (t.offlineLessons || []).length > 0) || studyTasks[1];
  const daySelfStudy = studyTasks.find((t, idx) => idx >= 1 && !(t.offlineLessons || []).length) || studyTasks[studyTasks.length - 1];

  // 2. Day 1 预览模式自动载入前一日样例（绝不可显示 0 条空置）
  const day1HubRes = await callApi(env, `/api/v1/art-sprint/yesterday-hub?profileId=${encodeURIComponent(profileId)}&activeTaskId=${encodeURIComponent(day1Task.taskId)}&loadSample=1`);
  assert.equal(day1HubRes.status, 200, day1HubRes.text);
  assert.equal(day1HubRes.json.isDay1Preview, true);
  assert.ok((day1HubRes.json.yesterdayQuestions || []).length > 0, 'Day 1 预览模式须可载入前一日做题样例');
  assert.ok((day1HubRes.json.yesterdayRecitations || []).length > 0, 'Day 1 预览模式须可载入前一日背诵样例');

  // 3. Day 2+ 自动拉取前一天（Day N-1）全部刷题与背诵任务
  const day2HubRes = await callApi(env, `/api/v1/art-sprint/yesterday-hub?profileId=${encodeURIComponent(profileId)}&activeTaskId=${encodeURIComponent(dayWithOffline.taskId)}`);
  assert.equal(day2HubRes.status, 200, day2HubRes.text);
  const yQs = day2HubRes.json.yesterdayQuestions || [];
  assert.ok(yQs.length >= 2, '昨日刷题任务必须自动拉取完整题目清单');

  // 4. 严禁一键全选
  const bulkReject = await callApi(env, '/api/v1/art-sprint/yesterday-hub/verify-question', {
    method: 'POST',
    body: { profileId, sourceTaskId: day2HubRes.json.sourceTask.taskId, selectAll: true, status: 'right' }
  });
  assert.equal(bulkReject.status, 400);
  assert.equal(bulkReject.json.error, 'bulk_verify_forbidden');

  // 5. 逐题标错 -> 自动入错题本（配1~2道同型变式）、消灯表锁定红灯
  const targetWrongQ = yQs.find(q => q.manualNodeId) || yQs[0];
  const vWrongRes = await callApi(env, '/api/v1/art-sprint/yesterday-hub/verify-question', {
    method: 'POST',
    body: {
      profileId,
      sourceTaskId: day2HubRes.json.sourceTask.taskId,
      qId: targetWrongQ.qId,
      status: 'wrong',
      todayTaskId: dayWithOffline.taskId
    }
  });
  assert.equal(vWrongRes.status, 200, vWrongRes.text);
  assert.equal(vWrongRes.json.status, 'wrong');
  const wrongId = vWrongRes.json.wrongEntry.wrong_id;
  assert.ok(wrongId);
  assert.equal(vWrongRes.json.wrongEntry.status, 'stubborn');
  assert.equal(Number(vWrongRes.json.wrongEntry.pass_streak), 0);

  const lockedNodeId = targetWrongQ.manualNodeId;
  if (lockedNodeId) {
    // 死磕未通关前禁止手动点绿
    const clearBlocked = await callApi(env, '/api/v1/art-sprint/light-table/clear-nodes', {
      method: 'POST',
      body: { profileId, nodeIds: [lockedNodeId], variantPassed: true, recitationPassed: true }
    });
    assert.equal(clearBlocked.status, 400, '死磕红灯锁定节点禁止手动消为绿灯');
    assert.equal(clearBlocked.json.error, 'stubborn_locked');
  }

  // 6. 提交核验并衔接今日环节 -> 分别验证【有面授日】与【纯自习日】两种形态
  if ((dayWithOffline.offlineLessons || []).length > 0 && lockedNodeId) {
    const offHandoff = await callApi(env, '/api/v1/art-sprint/yesterday-hub/commit-handoff', {
      method: 'POST',
      body: { profileId, sourceTaskId: day2HubRes.json.sourceTask.taskId, todayTaskId: dayWithOffline.taskId }
    });
    assert.equal(offHandoff.status, 200, offHandoff.text);
    assert.equal(offHandoff.json.handoff.mode, 'offline_lecture');
    const allTagged = Object.values(offHandoff.json.lessonNodeTags?.bySubject || {}).flat();
    assert.ok(allTagged.some(n => n.nodeId === lockedNodeId && n.isPriorityWrongPoint === true), '面授正课日须将昨日错题考点置顶并标为优先讲评');
  }

  // 验证自主学习日置顶生成【🔴 昨日错题重做 + 同型变式突破专项包】
  if (!(daySelfStudy.offlineLessons || []).length) {
    const selfHandoff = await callApi(env, '/api/v1/art-sprint/yesterday-hub/commit-handoff', {
      method: 'POST',
      body: { profileId, sourceTaskId: day2HubRes.json.sourceTask.taskId, todayTaskId: daySelfStudy.taskId }
    });
    assert.equal(selfHandoff.status, 200, selfHandoff.text);
    assert.equal(selfHandoff.json.handoff.mode, 'self_study_pack');
    assert.equal(selfHandoff.json.todayTask.dailySchedule[0].slotId, 'stubborn_breakthrough');
    assert.ok(String(selfHandoff.json.todayTask.dailySchedule[0].title || '').includes('昨日错题重做'));
  }

  // 7. 特别死磕专区 2 轮过关循环：第 1 轮仍锁定红灯；第 2 轮次日复测通关 -> 移出并自动解锁绿灯
  const r1Res = await callApi(env, '/api/v1/art-sprint/wrong-book/attempt', {
    method: 'POST',
    body: { profileId, wrongId, origPassed: true, variantPassed: true, isNextDayRetest: false }
  });
  assert.equal(r1Res.status, 200, r1Res.text);
  assert.equal(r1Res.json.roundCompleted, 'round1');
  assert.equal(r1Res.json.updatedEntry.status, 'stubborn');
  assert.equal(r1Res.json.updatedEntry.passStreak, 1);

  if (lockedNodeId) {
    const stillBlocked = await callApi(env, '/api/v1/art-sprint/light-table/clear-nodes', {
      method: 'POST',
      body: { profileId, nodeIds: [lockedNodeId], variantPassed: true, recitationPassed: true }
    });
    assert.equal(stillBlocked.status, 400, '第1轮过关后未完成次日复测仍不可手动解锁');
  }

  const r2Res = await callApi(env, '/api/v1/art-sprint/wrong-book/attempt', {
    method: 'POST',
    body: { profileId, wrongId, origPassed: true, variantPassed: true, isNextDayRetest: true }
  });
  assert.equal(r2Res.status, 200, r2Res.text);
  assert.equal(r2Res.json.roundCompleted, 'round2_cleared');
  assert.equal(r2Res.json.updatedEntry.status, 'cleared');
  assert.equal(r2Res.json.updatedEntry.passStreak, 2);
  assert.ok(r2Res.json.updatedEntry.trajectoryText.includes('首错入库'));
  assert.ok(r2Res.json.updatedEntry.trajectoryText.includes('复测通关'));
  if (lockedNodeId) {
    assert.equal(r2Res.json.autoUnlockedGreenNode, true, '第2轮复测通关后自动解锁绿灯');
    const lightRow = await env.DB.prepare(
      `SELECT current_light FROM art_node_light_table WHERE profile_id = ? AND node_id = ?`
    ).bind(profileId, lockedNodeId).first();
    assert.equal(lightRow?.current_light, 'green');
  }

  // 8. 老师讲评微笔记保存 + 专属错题本双版 Word (.docx) 导出
  const noteRes = await callApi(env, '/api/v1/art-sprint/wrong-book/note', {
    method: 'POST',
    body: { profileId, wrongId, teacherNote: '老师点拨：先画数轴标出端点空实心再取交集' }
  });
  assert.equal(noteRes.status, 200, noteRes.text);

  for (const docType of ['wrong_book_blank', 'wrong_book_full']) {
    const docGen = await callApi(env, '/api/v1/downloads/generate', {
      method: 'POST',
      body: { userId: 'guest_yhub_e2e', profileId, docType }
    });
    assert.equal(docGen.status, 200, `${docType} failed: ${docGen.text}`);
    const fileRes = await worker.fetch(new Request(`https://mrxu.uk${docGen.json.file.downloadUrl}`, { headers: { 'X-Paper-Access-Code': 'stu-pass' } }), env);
    assert.equal(fileRes.status, 200);
    const xml = parseZipStoreEntries(new Uint8Array(await fileRes.arrayBuffer())).get('word/document.xml');
    assert.ok(xml.includes('专属错题本'), `${docType} missing title`);
    assert.ok(xml.includes('复测通关'), `${docType} missing trajectory`);
    if (docType === 'wrong_book_full') {
      assert.ok(xml.includes('先画数轴标出端点空实心再取交集'), 'full edition must include teacherNote');
    }
  }

  // 9. 前端 VM 冒烟验证：#artYesterdayQuestionsList、#artStubbornZoneList、#artWrongBookArchiveList 独立按钮（绝无全选）与 KaTeX 钩子
  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');
  let katexCalls = 0;
  const elements = new Map();
  const makeClassList = (initial = []) => {
    const set = new Set(initial);
    return {
      add: (...c) => c.forEach(x => set.add(x)),
      remove: (...c) => c.forEach(x => set.delete(x)),
      toggle: (c, f) => { if (f === undefined) { if (set.has(c)) set.delete(c); else set.add(c); } else if (f) set.add(c); else set.delete(c); },
      contains: c => set.has(c)
    };
  };
  const makeEl = (id, extra = {}) => {
    const ls = {};
    return {
      id, value: '', checked: false, disabled: false, textContent: '', innerHTML: '', style: {}, dataset: {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (t, fn) => { (ls[t] ||= []).push(fn); },
      dispatch: async (t) => { const el = elements.get(id); for (const fn of (ls[t] || [])) await fn({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} }); },
      querySelectorAll: () => [], querySelector: () => null, closest: () => null, focus() {}, scrollIntoView() {}, ...extra
    };
  };
  for (const id of [
    'artSprintWorkbench', 'authGate', 'mainApp', 'artPlanBuilderCard', 'artKpiStrip', 'artWorkbenchTabs', 'artMainGrid',
    'artCatalogProgressCard', 'artCalendarList', 'artActiveDayTitle', 'artActiveDayMeta', 'artDailyScheduleCard',
    'artYesterdayHubCard', 'artYesterdaySourceBadge', 'artYesterdayQBadge', 'artRecitPendingBadge',
    'artPullYesterdayBtn', 'artLoadYesterdaySampleBtn', 'artCommitVerifyHandoffBtn', 'artYesterdayHandoffBanner',
    'artYesterdayQuestionsList', 'artRecitPendingList', 'artStubbornZoneCard', 'artStubbornCountBadge',
    'artStubbornZoneList', 'artWrongBookArchiveCard', 'artWrongBookSubjTabs', 'artWrongBookStatusTabs',
    'artWrongBookArchiveList', 'artExportWrongBookBlankBtn', 'artExportWrongBookFullBtn', 'enToastNotice'
  ]) {
    elements.set(id, makeEl(id));
  }
  const hubJson = (await callApi(env, `/api/v1/art-sprint/yesterday-hub?profileId=${encodeURIComponent(profileId)}&activeTaskId=${encodeURIComponent(day2HubRes.json.activeTask.taskId)}`)).json;
  const wbJson = (await callApi(env, `/api/v1/art-sprint/wrong-book?profileId=${encodeURIComponent(profileId)}`)).json;
  const ctx = {
    window: {
      location: { hash: '#art-sprint', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null,
      renderMathInElement: () => { katexCalls += 1; }
    },
    document: {
      readyState: 'complete',
      body: { classList: makeClassList() },
      getElementById: id => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener() {}
    },
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url) => {
      const u = String(url);
      let payload = { ok: true };
      if (u.startsWith('/api/v1/art-sprint/profile')) {
        payload = { ok: true, profile: createRes.json.profile, tasks, lightSummary: createRes.json.lightSummary };
      } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
        payload = { ok: true, profile: createRes.json.profile, task: day2HubRes.json.activeTask, questions: [], viewedStudyQIds: [] };
      } else if (u.startsWith('/api/v1/art-sprint/recitation/today')) {
        payload = { ok: true, pendingVerifications: hubJson.yesterdayRecitations || [], todayQueue: [], tomorrowQueue: [] };
      } else if (u.startsWith('/api/v1/art-sprint/yesterday-hub')) {
        payload = { ok: true, ...hubJson, wrongBook: wbJson };
      } else if (u.startsWith('/api/v1/art-sprint/wrong-book')) {
        payload = wbJson;
      } else if (u.startsWith('/api/v1/art-sprint/overall-progress')) {
        payload = { ok: true, progress: (await callApi(env, `/api/v1/art-sprint/overall-progress?profileId=${encodeURIComponent(profileId)}`)).json.progress };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: (fn) => { if (typeof fn === 'function') fn(); return 1; },
    clearTimeout: () => {},
    console
  };
  ctx.window.document = ctx.document;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 25));
  await elements.get('artPullYesterdayBtn').dispatch('click');
  await new Promise(r => setTimeout(r, 20));

  const yqHtml = elements.get('artYesterdayQuestionsList').innerHTML;
  const wbHtml = elements.get('artWrongBookArchiveList').innerHTML;
  assert.ok(yqHtml.includes('data-art-yq-verify'), '昨日做题核验必须渲染每题独立勾选按钮');
  assert.equal(yqHtml.includes('一键全选') || yqHtml.includes('selectAll'), false, '严禁出现一键全选做对按钮');
  assert.ok(wbHtml.includes('老师点拨'), '错题档案须显示老师讲评微笔记');
  assert.ok(katexCalls >= 1, '动态插入后须触发 KaTeX renderMathInElement');
});

test('顶栏四步工作台 + 后端待攻红黄灯筛选与15条分页 + 六科九维母题分页API', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  // 1. 校验后端 /api/v1/art-sprint/overall-progress 标杆数据与实时聚合守恒
  const demoRes = await callApi(env, '/api/v1/art-sprint/overall-progress');
  assert.equal(demoRes.status, 200, demoRes.text);
  const demoProg = demoRes.json.progress;
  assert.equal(demoProg.isBenchmarkDemo, true);
  assert.equal(demoProg.totals.mustAttackTotal, 2006);
  assert.equal(demoProg.subjects.length, 6);

  // 2. 校验后端 /api/v1/art-sprint/light-table?filter=pending&pageSize=15 只返回红/黄灯且每页最多 15 条
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '四卡重构实测学员',
      baselineTotalScore: 325,
      targetTotalScore: 450,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 135,
      mondayRestEnabled: true,
      guestId: 'guest_4cards_e2e'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const pid = createRes.json.profile.profileId;

  const ltPending = await callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(pid)}&filter=pending&page=1&pageSize=15`);
  assert.equal(ltPending.status, 200, ltPending.text);
  assert.ok(ltPending.json.nodes.length <= 15, '消灯总表强制每页最多 15 条');
  assert.equal(ltPending.json.pageSize, 15);
  assert.ok(ltPending.json.nodes.every(n => n.currentLight === 'red' || n.currentLight === 'yellow'), 'pending 筛选必须仅返回红灯或黄灯');

  // 3. 校验新增接口 GET /api/v1/art-sprint/mother-bank 全六科均可正常分页读取
  for (const subj of ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
    const mbRes = await callApi(env, `/api/v1/art-sprint/mother-bank?subjectKey=${subj}&page=1&pageSize=10`);
    assert.equal(mbRes.status, 200, `${subj} mother-bank error: ${mbRes.text}`);
    assert.equal(mbRes.json.ok, true);
    assert.equal(mbRes.json.subjectKey, subj);
    assert.ok(Array.isArray(mbRes.json.items));
    assert.ok(Array.isArray(mbRes.json.chapters));
  }
  const mathMb = await callApi(env, '/api/v1/art-sprint/mother-bank?subjectKey=math&page=1&pageSize=10');
  assert.ok(mathMb.json.total >= 1 && mathMb.json.items.length >= 1, '数学母题库须返回真实题目');

  // 4. 正式入口加载新版导航、页面容器与移动端布局。
  const htmlText = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.match(htmlText, /href="\/frontend\/styles\/workspace-shell\.css\?v=[\w.-]+"/);
  assert.match(htmlText, /src="\/frontend\/components\/top-nav\.js\?v=[\w.-]+"/);
  assert.match(htmlText, /<div id="v2TopNavRoot"><\/div>/);
  assert.match(htmlText, /<main id="v2ModuleRoot"[^>]*tabindex="-1"/);
  const navigation = fs.readFileSync(path.resolve(process.cwd(), 'frontend/components/top-nav.js'), 'utf8');
  assert.match(navigation, /class="shell-global-header/);
  for (const key of ['planner', 'lights', 'daily', 'exam']) assert.ok(navigation.includes(`key: '${key}'`));
  assert.match(navigation, /id="v2BrandHome"/);
  const statusBar = fs.readFileSync(path.resolve(process.cwd(), 'frontend/components/status-bar.js'), 'utf8');
  assert.match(statusBar, /<nav class="shell-step-nav"[^>]*data-workspace-steps/);
  assert.match(statusBar, /\bdata-v2-nav="qbank"/);
  const cssText = fs.readFileSync(path.resolve(process.cwd(), 'frontend/styles/workspace-shell.css'), 'utf8');
  assert.match(cssText, /\.shell-chrome\s*\{\s*position:\s*sticky/);
  assert.match(cssText, /@media[\s\S]+\.shell-step-nav/);
});

test('前端 VM 全流程：首页四卡直达独立页 + 返回首页 + 四页内部分页/Tab切换与六科母题解析库', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const path = await import('node:path');

  const sqliteDb = new DatabaseSync(':memory:');
  const bucket = createMockR2Bucket();
  const env = makeTestEnv(sqliteDb, bucket);
  await seedV7Db(env);

  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '四卡VM验收生',
      baselineTotalScore: 325,
      targetTotalScore: 450,
      subjectCombo: '政史地',
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      offlineLessonTotal: 135,
      mondayRestEnabled: true,
      guestId: 'guest_vm_4cards'
    }
  });
  assert.equal(createRes.status, 200, createRes.text);
  const pid = createRes.json.profile.profileId;

  const [progRes, ltPendingRes, mathMbRes, cnMbRes] = await Promise.all([
    callApi(env, `/api/v1/art-sprint/overall-progress?profileId=${encodeURIComponent(pid)}&guestId=guest_vm_4cards`),
    callApi(env, `/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(pid)}&filter=pending&page=1&pageSize=15`),
    callApi(env, '/api/v1/art-sprint/mother-bank?subjectKey=math&page=1&pageSize=10'),
    callApi(env, '/api/v1/art-sprint/mother-bank?subjectKey=cn&page=1&pageSize=10')
  ]);

  const uiCode = fs.readFileSync(path.resolve(process.cwd(), 'art-sprint-ui.js'), 'utf8');
  const elements = new Map();
  const makeClassList = (initial = []) => {
    const set = new Set(initial);
    return {
      add: (...c) => c.forEach(x => set.add(x)),
      remove: (...c) => c.forEach(x => set.delete(x)),
      toggle: (c, f) => { if (f === undefined) { if (set.has(c)) set.delete(c); else set.add(c); } else if (f) set.add(c); else set.delete(c); },
      contains: c => set.has(c)
    };
  };
  const makeEl = (id, extra = {}) => {
    const ls = {};
    return {
      id, value: '', checked: false, disabled: false, textContent: '', innerHTML: '', style: {}, dataset: {},
      setAttribute() {},
      classList: makeClassList(extra.classes || []),
      addEventListener: (t, fn) => { (ls[t] ||= []).push(fn); },
      dispatch: async (t, evExtra = {}) => {
        const el = elements.get(id);
        for (const fn of (ls[t] || [])) await fn({ target: evExtra.target || el, currentTarget: el, preventDefault() {}, stopPropagation() {}, ...evExtra });
      },
      querySelectorAll: () => [], querySelector: () => null, closest: () => null, focus() {}, scrollIntoView() {}, ...extra
    };
  };

  for (const id of [
    'homeCockpitOuterWrap', 'homeOverallCockpitSection', 'homeCockpitCardsGrid',
    'homeCmdCardNowBody', 'homeCockpitWarningBox', 'homeCmdCardTargetBody', 'homeCmdTargetStrategyPill',
    'homeCmdCardLightsBody', 'homeCmdLightsProgressLine', 'homeCmdCardMotherBody',
    'authGate', 'mainApp', 'artSprintWorkbench', 'artPageTopBar', 'artBackHomeBtn',
    'artMotherBackOverviewBtn', 'artPageHeaderTitle', 'artRecentProfileSelect', 'artSessionRoleBadge',
    'artPageDiagnose', 'artDiagPaneQuestions', 'artDiagPaneYesterday', 'artYesterdaySubjTabs',
    'artQDiagGlobalSummary', 'artQDiagSubjectTabs', 'artQDiagToolbar', 'artQDiagBody', 'artQDiagFooterSummary',
    'artSubjectBaselinesPanel', 'artSubjectBaselinesGrid', 'artSubjectGradientSummary',
    'artPageTarget', 'artTargetPaneStrategy', 'artTargetPaneSchedule', 'artTargetScoreInput', 'artComboSelect',
    'artSubjectTargetsBar', 'artSubjectTargetsGrid', 'artStrategySummaryCard', 'artPlanBuilderCard', 'artWeeklyScheduleCard',
    'artPageLights', 'artLightsPaneToday', 'artLightsPaneTable', 'artDayNavBar', 'artKpiStrip', 'artWorkbenchTabs',
    'artTabSchedule', 'artTabRecitation', 'artTabTeacherPrep', 'artTabMocks', 'artMainGrid', 'artCalendarList',
    'artActiveDayTitle', 'artActiveDayMeta', 'artPrintTaskBtn', 'artToggleGradeBtn', 'artDailyScheduleCard', 'artPrintSheet',
    'artCatalogProgressCard', 'artLtTableContainer',
    'artPageMotherBank', 'artMotherOverviewView', 'artMotherSubjectBankView', 'artMotherQuickSubjTabs',
    'artMotherChapterSelect', 'artMotherDiffSelect', 'artMotherTypeSelect', 'artMotherSearchInput',
    'artMotherToggleAllAnsBtn', 'artMotherBankStatusBar', 'artMotherQuestionsList', 'artMotherPaginationBar',
    'artDeepStudyModalBackdrop', 'artDeepStudyBody', 'artDeepStudyTitle', 'artDeepCloseBtn',
    'artYesterdayQuestionsList', 'artRecitPendingList', 'artStubbornZoneList', 'artWrongBookArchiveList', 'enToastNotice'
  ]) {
    const initHidden = [
      'authGate', 'mainApp', 'artSprintWorkbench', 'artMotherBackOverviewBtn',
      'artPageDiagnose', 'artDiagPaneYesterday', 'artPageTarget', 'artTargetPaneSchedule',
      'artPageLights', 'artLightsPaneTable', 'artPageMotherBank', 'artMotherSubjectBankView'
    ].includes(id);
    elements.set(id, makeEl(id, { classes: initHidden ? ['hidden'] : [] }));
  }

  const lightQueries = [];
  const motherQueries = [];
  const studyQueries = [];
  const exhaustedTrials = [];
  const docListeners = {};
  const ctx = {
    window: {
      location: { hash: '', pathname: '/', search: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {},
      innerHeight: 900,
      innerWidth: 1280,
      getSelection: () => null,
      MrxuTrialAccess: {
        badge: trial => trial ? '<p data-trial-access-badge>免费体验名额</p>' : '',
        openForError(error) {
          if (error.status !== 403 || error.code !== 'TRIAL_EXHAUSTED') return false;
          exhaustedTrials.push(error.data.subject);
          return true;
        }
      }
    },
    document: {
      readyState: 'complete',
      body: { classList: makeClassList() },
      getElementById: id => elements.get(id) || null,
      querySelectorAll: () => [],
      addEventListener: (t, fn) => { (docListeners[t] ||= []).push(fn); }
    },
    localStorage: { getItem: () => '', setItem() {} },
    sessionStorage: { getItem: (k) => (k === 'mxu_session_access_code' ? 'stu-pass' : ''), setItem() {} },
    fetch: async (url) => {
      const u = String(url);
      let payload = { ok: true };
      if (u.startsWith('/api/v1/art-sprint/overall-progress')) {
        payload = progRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/profile')) {
        payload = { ok: true, profile: createRes.json.profile, tasks: createRes.json.tasks || [], lightSummary: createRes.json.lightSummary };
      } else if (u.startsWith('/api/v1/art-sprint/task-detail')) {
        payload = { ok: true, profile: createRes.json.profile, task: createRes.json.firstDayTask, questions: [], viewedStudyQIds: [] };
      } else if (u.startsWith('/api/v1/art-sprint/light-table')) {
        lightQueries.push(u);
        payload = ltPendingRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/mother-bank')) {
        motherQueries.push(u);
        payload = u.includes('subjectKey=cn') ? cnMbRes.json : mathMbRes.json;
      } else if (u.startsWith('/api/v1/art-sprint/question-study?')) {
        studyQueries.push(u);
        const first = mathMbRes.json.items[0];
        const requestedId = new URLSearchParams(u.split('?')[1]).get('qId');
        if (requestedId !== first.qId) return {
          ok: false, status: 403,
          text: async () => JSON.stringify({ code: 'TRIAL_EXHAUSTED', subject: '数学', module: 'question_analysis' })
        };
        return {
          ok: true, status: 200, headers: new Headers({ 'X-Mrxu-Trial': '1' }),
          text: async () => JSON.stringify({ ok: true, question: { ...first, answer: 'A', analysis: '完整解析内容' } })
        };
      } else if (u.startsWith('/api/v1/art-sprint/question-graph')) {
        payload = { ok: true, graph: {} };
      } else if (u.startsWith('/api/v1/art-sprint/recitation/today')) {
        payload = { ok: true, pendingVerifications: [], todayQueue: [], tomorrowQueue: [] };
      } else if (u.startsWith('/api/v1/art-sprint/yesterday-hub')) {
        payload = { ok: true, isDay1Preview: true, sourceTask: createRes.json.firstDayTask, activeTask: createRes.json.firstDayTask, yesterdayQuestions: [], yesterdayRecitations: [], counts: { qTotal: 0, qRight: 0, qWrong: 0, qPending: 0, rPending: 0 }, handoffInfo: {}, wrongBook: { items: [], stubbornItems: [], clearedItems: [], redRecitations: [], stats: {} } };
      } else if (u.startsWith('/api/v1/art-sprint/wrong-book')) {
        payload = { ok: true, items: [], stubbornItems: [], clearedItems: [], redRecitations: [], stats: {} };
      } else if (u.startsWith('/api/v1/art-sprint/catalog-stats')) {
        payload = { ok: true, totalNodes: 2467, totalQuestions: 100, subjects: [] };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
    CSS: { escape: s => s },
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  ctx.window.document = ctx.document;
  vm.runInNewContext(uiCode, ctx);
  await new Promise(r => setTimeout(r, 30));

  // 1. 首页渲染了 4 张极简核心卡片（大数字 + 状态胶囊）
  assert.ok(elements.get('homeCmdCardNowBody').innerHTML.includes('325'), '卡片一须展示摸底总分 325');
  assert.ok(elements.get('homeCmdCardTargetBody').innerHTML.includes('450'), '卡片二须展示冲刺目标 450');
  assert.ok(elements.get('homeCmdCardTargetBody').innerHTML.includes('+125'), '卡片二须展示还需提分 +125');
  assert.ok(elements.get('homeCmdCardLightsBody').innerHTML.includes('🟢 绿灯'), '卡片三须展示三色灯大字块');
  assert.equal(elements.get('homeCmdCardLightsBody').innerHTML.includes('截止'), false, '卡片三严禁保留截止日期小字');

  const clickTarget = (attrs, matchSel) => {
    const fake = {
      dataset: attrs,
      closest: s => (s === matchSel ? fake : null),
      hasAttribute: name => name === 'data-art-deep-library' && attrs.artDeepLibrary !== undefined
    };
    return Promise.all((docListeners.click || []).map(fn => fn({ target: fake, preventDefault() {}, stopPropagation() {} })));
  };

  // 2. 点击卡片一 -> 隐藏首页，整页进入独立页一（逐题号摸底，横向单科渲染）
  await clickTarget({ homePage: 'diagnose' }, '[data-home-page]');
  assert.equal(elements.get('homeCockpitOuterWrap').classList.contains('hidden'), true);
  assert.equal(elements.get('artPageDiagnose').classList.contains('hidden'), false);
  assert.equal(elements.get('artPageTarget').classList.contains('hidden'), true);
  assert.equal(elements.get('artPageHeaderTitle').textContent, '摸底与昨日核验');
  assert.ok(elements.get('artQDiagSubjectTabs').innerHTML.includes('data-art-qdiag-tab='), '独立页一须渲染横向学科 Tab');

  // 3. 点击卡片二 -> 整页进入独立页二，切到排期表（周次分页，每次最多 7 天）
  await elements.get('artBackHomeBtn').dispatch('click');
  assert.equal(elements.get('homeCockpitOuterWrap').classList.contains('hidden'), false, '点击返回首页须恢复首页');
  await clickTarget({ homePage: 'target' }, '[data-home-page]');
  assert.equal(elements.get('artPageTarget').classList.contains('hidden'), false);
  await clickTarget({ page2Tab: 'schedule' }, '[data-page2-tab]');
  const wkHtml = elements.get('artWeeklyScheduleCard').innerHTML;
  assert.ok(wkHtml.includes('每页 1 周 7 天') && (wkHtml.match(/data-week-jump-day=/g) || []).length <= 7, '排期表每页严格最多显示 7 天');

  // 4. 点击卡片三 -> 整页进入独立页三，切到全科消灯总表（默认 pending + pageSize=15）
  await clickTarget({ homePage: 'lights' }, '[data-home-page]');
  await clickTarget({ page3Tab: 'light_table' }, '[data-page3-tab]');
  assert.ok(lightQueries.some(u => u.includes('filter=pending') && u.includes('pageSize=15')), '消灯总表默认按 pending 且每页 15 条分页加载');

  // 5. 点击卡片四 -> 整页进入独立页四（九维学母题），点击数学卡片直达数学母题解析库
  await clickTarget({ homePage: 'mother_bank' }, '[data-home-page]');
  assert.equal(elements.get('artPageMotherBank').classList.contains('hidden'), false);
  assert.equal(elements.get('artMotherOverviewView').classList.contains('hidden'), false);
  await clickTarget({ motherSubj: 'math' }, '[data-mother-subj]');
  assert.equal(elements.get('artMotherOverviewView').classList.contains('hidden'), true);
  assert.equal(elements.get('artMotherSubjectBankView').classList.contains('hidden'), false);
  assert.equal(elements.get('artMotherBackOverviewBtn').classList.contains('hidden'), false);
  assert.ok(motherQueries.some(u => u.includes('subjectKey=math')), '点击数学入口须请求数学母题解析库');
  const rows = elements.get('artMotherQuestionsList').innerHTML;
  const [first, second] = mathMbRes.json.items;
  assert.ok(rows.includes('data-art-deep-qid="' + first.qId + '"'));
  assert.ok(rows.includes('data-art-deep-qid="' + second.qId + '"'));
  assert.doesNotMatch(rows, /data-mother-save-note|mother-lock-overlay/);
  assert.equal(studyQueries.length, 0);
  assert.equal(elements.get('artMotherToggleAllAnsBtn').classList.contains('hidden'), true);
  await clickTarget({ artDeepQid: first.qId, artDeepLibrary: '' }, '[data-art-deep-qid]');
  assert.match(elements.get('artDeepStudyBody').innerHTML, /data-trial-access-badge/);
  assert.match(elements.get('artDeepStudyBody').innerHTML, /完整解析内容/);
  assert.equal(studyQueries.length, 1);
  assert.doesNotMatch(studyQueries[0], /taskId|profileId/);
  assert.deepEqual(exhaustedTrials, []);
  await elements.get('artDeepCloseBtn').dispatch('click');
  await clickTarget({ artDeepQid: second.qId, artDeepLibrary: '' }, '[data-art-deep-qid]');
  assert.equal(studyQueries.length, 2);
  assert.deepEqual(exhaustedTrials, ['数学']);
  assert.equal(elements.get('artDeepStudyModalBackdrop').classList.contains('hidden'), true);
});
