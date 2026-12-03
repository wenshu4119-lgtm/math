import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  buildArtSprintCalendar,
  scheduleOfflineLessons,
  assignQuestionsToCalendar,
  computeDailyTimeSummary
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

async function seedCatalogAlignedDb(env) {
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_v3'), env);
  assert.equal(preRes.status, 200);

  // 取真实目录前若干章节的 nodeId 插入题目，精确测试 A/B/C/D 节点过滤与进度条计数
  const treeRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/catalog-tree?subjects=math,en,cn,politics,hist,geo'), env);
  const tree = await treeRes.json();

  const stmts = [];
  for (const [sk, subj] of Object.entries(tree.subjects || {})) {
    const firstChaps = (subj.chapters || []).slice(0, 4);
    for (const ch of firstChaps) {
      for (const node of (ch.items || []).slice(0, 3)) {
        for (let v = 1; v <= 3; v++) {
          const diff = v === 1 ? '基础' : (v === 2 ? '中等' : '压轴');
          stmts.push(
            env.DB.prepare(
              `INSERT INTO question_bank (
                q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                stem_text, options_json, answer_text, analysis_text, math_study_json,
                text_hash, semantic_sig, review_status
              ) VALUES (?, 'senior', ?, ?, ?, '选择', ?, '["A","B"]', 'A', '解析示例', '', ?, ?, 'approved')`
            ).bind(
              `qb_v3_${sk}_${node.nodeId}_${v}`,
              sk,
              node.nodeId,
              diff,
              `${sk} [${node.nodeId}] 测试题 #${v}`,
              `hv3_${sk}_${node.nodeId}_${v}`,
              `sv3_${sk}_${node.nodeId}_${v}`
            )
          );
        }
      }
    }
  }

  for (let i = 1; i <= 16; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'cn', '必背古诗文易错句', 'senior_cn_c1_i1', ?, '默写：', ?, '注意字形', '基础', 95, ?)`
      ).bind(`v3_cn_${i}`, `名句${i}`, `内容${i}`, `v3h_cn_${i}`)
    );
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'en', '高频词汇与派生词', 'senior_en_c1_i1', ?, '释义：', ?, '记忆词根', '基础', 92, ?)`
      ).bind(`v3_en_${i}`, `vword_${i}`, `meaning_${i}`, `v3h_en_${i}`)
    );
  }

  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40));
  }
  return tree.subjects;
}

async function callApi(env, urlPath, { method = 'GET', body = null, origin = 'https://mrxu.uk' } = {}) {
  const headers = { Origin: origin };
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

test('1. 优先按每天4h(2节×2h不同科)基准排课 & 0/1/2/3节时间统计均精确合计10.5小时', () => {
  const cal = buildArtSprintCalendar({
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    mondayRestEnabled: true,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo']
  });

  // 预设 60 节线下课（< 学习日×2），优先以每日 2 节 (4h) 配对排课，Day 1 即按 4h 基准排入 2 节不同科
  const schedStats = scheduleOfflineLessons(cal.days, {
    offlineLessonTotal: 60,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
    baselineTier: '300'
  });
  assert.equal(schedStats.scheduledTotal, 60);
  const studyDays = cal.days.filter(d => d.taskKind === 'study');
  assert.equal(studyDays[0].offlineLessons.length, 2, 'First study day should receive 4h (2-lesson) baseline');
  assert.notEqual(studyDays[0].offlineLessons[0].subjectKey, studyDays[0].offlineLessons[1].subjectKey);

  // 构造涵盖 0 / 1 / 2 / 3 节面授的四天样本，校验每一种作息均精确合计 630 分钟 = 10.5 小时且起止时间连续
  const mockPool = { math: [{ qId: 'm1', difficulty: '基础', questionType: '选择', manualNodeId: 'n1' }], en: [{ qId: 'e1', difficulty: '基础', questionType: '阅读', manualNodeId: 'n2' }], cn: [{ qId: 'c1', difficulty: '基础', questionType: '选择', manualNodeId: 'n3' }], politics: [], hist: [], geo: [], cn_micro: [], en_micro: [] };
  const sampleDays = [
    { dayIndex: 1, taskDate: '2026-12-01', taskKind: 'study', subjectKeys: ['math', 'en', 'cn'], offlineLessons: [] },
    { dayIndex: 2, taskDate: '2026-12-02', taskKind: 'study', subjectKeys: ['math', 'en', 'cn'], offlineLessons: [{ subjectKey: 'math', subjectLabel: '数学', slotId: 'morning', time: '08:30 - 10:30' }] },
    { dayIndex: 3, taskDate: '2026-12-03', taskKind: 'study', subjectKeys: ['math', 'en', 'cn'], offlineLessons: [{ subjectKey: 'math', subjectLabel: '数学', slotId: 'morning', time: '08:30 - 10:30' }, { subjectKey: 'en', subjectLabel: '英语', slotId: 'afternoon', time: '13:30 - 15:30' }] },
    { dayIndex: 4, taskDate: '2026-12-04', taskKind: 'study', subjectKeys: ['math', 'en', 'cn'], offlineLessons: [{ subjectKey: 'math', subjectLabel: '数学', slotId: 'morning', time: '08:30 - 10:30' }, { subjectKey: 'en', subjectLabel: '英语', slotId: 'afternoon', time: '13:30 - 15:30' }, { subjectKey: 'cn', subjectLabel: '语文', slotId: 'evening', time: '18:30 - 20:30' }] }
  ];
  const assigned = assignQuestionsToCalendar(sampleDays, mockPool, { studyMode: 'full_time' });
  const expectedOfflineHours = [0, 2, 4, 6];
  assigned.forEach((d, idx) => {
    const sum = computeDailyTimeSummary(d.dailySchedule);
    assert.equal(sum.totalNetMinutes, 630, `Day with ${idx} lessons must sum to 630m`);
    assert.equal(sum.totalNetHours, 10.5);
    assert.equal(sum.offlineHours, expectedOfflineHours[idx]);
    assert.ok(sum.practiceHours > 0 && sum.recitationHours > 0 && sum.reclearHours > 0);
    for (const r of d.dailySchedule) {
      assert.match(r.time, /^\d{2}:\d{2}\s-\s\d{2}:\d{2}$/, `Exact HH:MM - HH:MM required: ${r.time}`);
    }
  });
});

test('2. 考点目录掌握度定级(A/B/C/D)、D级严格过滤、三类题型战略清单与进度条实时联动', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  const catalog = await seedCatalogAlignedDb(env);

  const authCheck = await callApi(env, '/api/v1/bootstrap');
  assert.equal(authCheck.status, 401);

  // 确保英语听力章节已隐藏
  const enChapTitles = (catalog.en?.chapters || []).map(c => c.title);
  assert.ok(!enChapTitles.some(t => /听力/.test(t)), 'English listening chapters must remain hidden');

  // 将数学第 2 章设为 D(战略放弃)，第 1 章第 1 节点设为 A(已掌握)，第 3 章设为 B(重点主攻)，第 4 章设为 C_AUTO
  const mChap1 = catalog.math.chapters[0];
  const mChap2 = catalog.math.chapters[1];
  const mChap3 = catalog.math.chapters[2];
  const mChap4 = catalog.math.chapters[3];
  const dropNodeIds = new Set((mChap2.items || []).map(it => it.nodeId));

  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '三类战略定级学员',
      baselineTotalScore: 320,
      targetTotalScore: 410,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      offlineLessonTotal: 16,
      mondayRestEnabled: true,
      subjectCombo: '政史地',
      nodeMastery: {
        chapters: {
          [mChap2.chapterId]: 'D',
          [mChap3.chapterId]: 'B',
          [mChap4.chapterId]: 'C_AUTO'
        },
        nodes: {
          [mChap1.items[0].nodeId]: 'A'
        }
      },
      guestId: 'guest_v3_mastery'
    }
  });
  assert.equal(createRes.status, 200);
  const profile = createRes.json.profile;
  const tasks = createRes.json.tasks;

  // 校验所有学习日任务绝不抽入已标 D 级的第 2 章节点题
  for (const t of tasks) {
    for (const qid of (t.questionIds || [])) {
      for (const dNid of dropNodeIds) {
        assert.ok(!qid.includes(dNid), `Question ${qid} must NOT belong to strategic-drop D node ${dNid}`);
      }
    }
  }

  // 校验计划书专用三类题型战略清单结构完整
  const mathStrategy = profile.examStrategy?.bySubject?.find(s => s.subjectKey === 'math');
  assert.ok(mathStrategy, 'Math strategy bucket must exist');
  assert.ok(mathStrategy.mustScoreCount > 0 && mathStrategy.strategicDropCount >= dropNodeIds.size);
  assert.ok(mathStrategy.strategicDropItems.some(g => g.chapterId === mChap2.chapterId));

  // 校验实时过关进度条并验证批改任务后已过关节点数真实增长
  const mathProgBefore = createRes.json.catalogProgress?.subjects?.find(s => s.subjectKey === 'math');
  assert.ok(mathProgBefore && mathProgBefore.droppedCount >= dropNodeIds.size);

  const studyTaskWithMath = tasks.find(t => t.taskKind === 'study' && (t.plannedNodes || []).some(n => n.startsWith('senior_math_')));
  assert.ok(studyTaskWithMath);
  const gradeRes = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: studyTaskWithMath.taskId, wrongQIds: [] }
  });
  assert.equal(gradeRes.status, 200);
  const mathProgAfterGrade = gradeRes.json.catalogProgress?.subjects?.find(s => s.subjectKey === 'math');
  assert.ok(mathProgAfterGrade.passedCount > mathProgBefore.passedCount, 'Grading must advance passedCount on live catalog progress bar');

  // 通过 /mastery/save 把第 1 章整章升为 A 级，校验后续未执行日节点同步更新
  const saveMasteryRes = await callApi(env, '/api/v1/art-sprint/mastery/save', {
    method: 'POST',
    body: {
      profileId: profile.profileId,
      nodeMastery: {
        chapters: {
          [mChap1.chapterId]: 'A',
          [mChap2.chapterId]: 'D',
          [mChap3.chapterId]: 'B'
        },
        nodes: {}
      },
      reallocateFutureTasks: true,
      cutoffDate: '2026-11-30'
    }
  });
  assert.equal(saveMasteryRes.status, 200);
  const mathProgFinal = saveMasteryRes.json.catalogProgress?.subjects?.find(s => s.subjectKey === 'math');
  assert.ok(mathProgFinal.passedCount > mathProgAfterGrade.passedCount);
});

test('3. 执行中课次动态增减窗口：锁定已执行日、加课压缩刷题、减课自动增补刷题且保持10.5h满载', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedCatalogAlignedDb(env);

  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '动态调课验收学员',
      baselineTotalScore: 340,
      targetTotalScore: 420,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-30',
      offlineLessonTotal: 16,
      mondayRestEnabled: true,
      subjectCombo: '政史地',
      guestId: 'guest_v3_adjust'
    }
  });
  assert.equal(createRes.status, 200);
  const profile = createRes.json.profile;
  const firstStudy = createRes.json.tasks.find(t => t.taskKind === 'study');
  assert.ok(firstStudy);
  const firstDayOrigLessons = firstStudy.offlineLessons.length;

  // 先核验 Day 1，锁定 Day 1 为已完成（cutoffDate = '2026-12-01'）
  await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: firstStudy.taskId, wrongQIds: [] }
  });

  const inv1 = await callApi(env, `/api/v1/art-sprint/lessons/inventory?profileId=${profile.profileId}&cutoffDate=2026-12-01`);
  assert.equal(inv1.status, 200);
  assert.equal(inv1.json.inventory.totalCompletedLessons, firstDayOrigLessons);
  const remBefore = inv1.json.inventory.totalRemainingLessons;

  // 人工增加 +10 节（数学 +5 节、英语 +5 节），仅重排 2026-12-02 及之后学习日
  const incRes = await callApi(env, '/api/v1/art-sprint/lessons/adjust', {
    method: 'POST',
    body: {
      profileId: profile.profileId,
      subjectDeltas: { math: 5, en: 5 },
      cutoffDate: '2026-12-01'
    }
  });
  assert.equal(incRes.status, 200);
  assert.equal(incRes.json.adjustmentSummary.afterRemaining, remBefore + 10);
  const day1AfterInc = incRes.json.tasks.find(t => t.taskId === firstStudy.taskId);
  assert.equal(day1AfterInc.offlineLessons.length, firstDayOrigLessons, 'Locked Day 1 lessons must NEVER be changed');
  for (const t of incRes.json.tasks.filter(x => x.taskKind === 'study')) {
    assert.ok(t.offlineLessons.length <= 3, 'Max 3 lessons per day');
    const subjs = t.offlineLessons.map(l => l.subjectKey);
    assert.equal(new Set(subjs).size, subjs.length, 'Zero duplicate subjects on same day');
    assert.equal(t.timeSummary.totalNetHours, 10.5);
  }
  assert.ok(
    incRes.json.adjustmentSummary.afterAvgQuestions < incRes.json.adjustmentSummary.beforeAvgQuestions,
    `Adding offline lessons must compress avg self-study questions (${incRes.json.adjustmentSummary.beforeAvgQuestions} -> ${incRes.json.adjustmentSummary.afterAvgQuestions})`
  );

  // 再人工减少 -12 节（math -6、en -6，确保至少 1 科有足够剩余或用 totalDelta: -10）：验证释放的 2h 自动增补自主题量！
  const decRes = await callApi(env, '/api/v1/art-sprint/lessons/adjust', {
    method: 'POST',
    body: {
      profileId: profile.profileId,
      totalDelta: -10,
      cutoffDate: '2026-12-01'
    }
  });
  assert.equal(decRes.status, 200);
  assert.equal(decRes.json.adjustmentSummary.afterRemaining, remBefore);
  assert.ok(
    decRes.json.adjustmentSummary.afterAvgQuestions > decRes.json.adjustmentSummary.beforeAvgQuestions,
    `Reducing offline lessons must replenish autonomous practice questions (${decRes.json.adjustmentSummary.beforeAvgQuestions} -> ${decRes.json.adjustmentSummary.afterAvgQuestions})`
  );
  for (const t of decRes.json.tasks.filter(x => x.taskKind === 'study')) {
    assert.ok(t.saturationPct >= 90 && t.saturationPct <= 95);
    assert.equal(t.timeSummary.totalNetHours, 10.5);
  }
});
