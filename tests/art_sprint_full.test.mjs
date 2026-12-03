import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  addDaysIso,
  getIsoWeekday,
  buildArtSprintCalendar,
  scheduleOfflineLessons,
  computeHardWorkloadBudget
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

async function seedRichDatabase(env) {
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed'), env);
  assert.equal(preRes.status, 200);

  const subjects = [
    { key: 'math', nodePrefix: 'senior_math', hasSvg: true },
    { key: 'en', nodePrefix: 'senior_en', hasSvg: false },
    { key: 'politics', nodePrefix: 'senior_politics', hasSvg: false },
    { key: 'hist', nodePrefix: 'senior_hist', hasSvg: false },
    { key: 'geo', nodePrefix: 'senior_geo', hasSvg: false },
    { key: 'cn', nodePrefix: 'senior_cn', hasSvg: false }
  ];

  const stmts = [];
  for (const s of subjects) {
    // 18 个不同节点、每个节点 3 题（基础/中等/压轴）共 54 题/科，用于精确验证阶段模考不越界与讲后变式抽题
    for (let nodeIdx = 1; nodeIdx <= 18; nodeIdx++) {
      const nodeId = `${s.nodePrefix}_c${nodeIdx}_i1`;
      for (let v = 1; v <= 3; v++) {
        const diff = v === 1 ? '基础' : (v === 2 ? '中等' : '压轴');
        const mathJson = s.hasSvg
          ? JSON.stringify({
            primaryNode: { nodeId },
            dim5_standardSolution: {
              diagramSvg: '<svg viewBox="0 0 120 80" width="120" height="80"><rect x="10" y="10" width="80" height="50" fill="none" stroke="#1B365D"/></svg>'
            }
          })
          : '';
        stmts.push(
          env.DB.prepare(
            `INSERT INTO question_bank (
              q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text, math_study_json,
              text_hash, semantic_sig, review_status
            ) VALUES (?, 'senior', ?, ?, ?, '选择', ?, '["A. 1","B. 2"]', 'A', ?, ?, ?, ?, 'approved')`
          ).bind(
            `qb_full_${s.key}_n${nodeIdx}_v${v}`,
            s.key,
            nodeId,
            diff,
            `${s.key} 节点 ${nodeId} 测试题 #${v}：请计算 $a^2+b^2=c^2$。`,
            `【解析】依据 ${nodeId} 核心公式逐步推导得出 A。`,
            mathJson,
            `h_${s.key}_${nodeIdx}_${v}`,
            `sig_${s.key}_${nodeIdx}_${v}`
          )
        );
      }
    }
  }

  for (let i = 1; i <= 20; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'cn', '必背古诗文易错句', ?, ?, '请默写关键句：', ?, '注意易错字', '基础', 96, ?)`
      ).bind(`cn_recit_${i}`, `senior_cn_c${(i % 6) + 1}_i1`, `《赤壁赋》核心句${i}`, `寄蜉蝣于天地，渺沧海之一粟（${i}）。`, `rcn_${i}`)
    );
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'en', '高频词汇与派生词', ?, ?, '请写出词义：', ?, '注意词性转换', '基础', 92, ?)`
      ).bind(`en_recit_${i}`, `senior_en_c${(i % 6) + 1}_i1`, `vital_${i}`, `adj. 至关重要的；充满生机的（${i}）`, `ren_${i}`)
    );
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'politics', '政治核心术语', ?, ?, '请背诵答法：', ?, '必考大题采分点', '基础', 88, ?)`
      ).bind(`pol_recit_${i}`, `senior_politics_c${(i % 6) + 1}_i1`, `人民民主专政(${i})`, `坚持党的领导、人民当家作主、依法治国有机统一。`, `rpol_${i}`)
    );
  }

  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40));
  }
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

test('1. 封闭集训默认 12/1~5/31 全周期、周一固定休整与每10天阶段模考日历精确', () => {
  const cal = buildArtSprintCalendar({
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    mondayRestEnabled: true,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo']
  });

  assert.equal(cal.totalPlannedDays, 182);
  assert.equal(cal.startDate, '2026-12-01');
  assert.equal(cal.endDate, '2027-05-31');

  let effectiveStudyStreak = 0;
  for (const d of cal.days) {
    const wd = getIsoWeekday(d.taskDate);
    if (wd === 1) {
      assert.equal(d.taskKind, 'rest_day', `Monday ${d.taskDate} must be rest_day`);
    } else if (d.taskKind === 'mock_day') {
      assert.equal(effectiveStudyStreak, 10, `mock_day must occur strictly after 10 effective study days on ${d.taskDate}`);
      effectiveStudyStreak = 0;
    } else {
      assert.equal(d.taskKind, 'study');
      effectiveStudyStreak += 1;
    }
  }
  assert.ok(cal.mockDayCount >= 12, '182-day closed camp must include >= 12 mock days');
});

test('2. 线下 1对1 支持 0~200 节排课且每日<=3节、同日绝不重复同科', () => {
  for (const requested of [0, 60, 150]) {
    const cal = buildArtSprintCalendar({
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2027-05-31',
      mondayRestEnabled: true
    });
    const res = scheduleOfflineLessons(cal.days, {
      offlineLessonTotal: requested,
      comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
      baselineTier: '300'
    });
    assert.equal(res.scheduledTotal, requested, `Should schedule exact ${requested} lessons`);
    let countSeen = 0;
    for (const d of cal.days) {
      if (d.taskKind !== 'study') {
        assert.equal(d.offlineLessons.length, 0);
        continue;
      }
      assert.ok(d.offlineLessons.length <= 3, 'Max 3 lessons per study day');
      const subjs = d.offlineLessons.map(l => l.subjectKey);
      assert.equal(new Set(subjs).size, subjs.length, `Duplicate subject on ${d.taskDate}: ${subjs.join(',')}`);
      countSeen += d.offlineLessons.length;
    }
    assert.equal(countSeen, requested);
  }

  const calForBudget = buildArtSprintCalendar({
    studyMode: 'full_time',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    mondayRestEnabled: true
  });
  const schedForBudget = scheduleOfflineLessons(calForBudget.days, {
    offlineLessonTotal: 60,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
    baselineTier: '300'
  });
  const budget = computeHardWorkloadBudget({
    baselineTotalScore: 320,
    targetTotalScore: 410,
    calendarDays: calForBudget.days,
    offlineLessonTotal: 60,
    lessonsBySubject: schedForBudget.lessonsBySubject,
    comboSubjects: ['cn', 'math', 'en', 'politics', 'hist', 'geo']
  });
  assert.equal(budget.totalNetHours, Number((calForBudget.studyDayCount * 10.5).toFixed(1)));
  assert.equal(budget.offlineHours, 120);
  assert.ok(budget.monthlyRoadmap.length >= 3);
});

test('3. 全链路 API 集成验收：招生口令/鉴权隔离/高饱和排期/三步消灯/划词逐项核验/进度模考', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedRichDatabase(env);

  // 3.1 既定管理与引导鉴权边界未被破坏
  const unauthBootstrap = await callApi(env, '/api/v1/bootstrap');
  assert.equal(unauthBootstrap.status, 401);

  // 3.2 presets 返回家长版【三步双清 · 靶向消灯】文案与闭营默认样板
  const presetsRes = await callApi(env, '/api/v1/art-sprint/presets');
  assert.equal(presetsRes.status, 200);
  assert.ok(presetsRes.json.parentPromoCopy.headline.includes('三步双清'));
  assert.equal(presetsRes.json.demos.demo_320_full.offlineLessonTotal, 60);
  assert.equal(presetsRes.json.demos.demo_320_full.startDate, '2026-12-01');
  assert.equal(presetsRes.json.demos.demo_320_full.endDate, '2027-05-31');

  // 3.3 创建 182 天封闭全脱产档案 + 对比 0 节与 120 节饱和自习填充差异
  const fullCampRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: { presetKey: 'demo_320_full', guestId: 'guest_closed_camp' }
  });
  assert.equal(fullCampRes.status, 200);
  const campProfile = fullCampRes.json.profile;
  const campTasks = fullCampRes.json.tasks;
  assert.equal(campProfile.totalPlannedDays, 182);
  assert.equal(campProfile.offlineLessonTotal, 60);
  assert.equal(campProfile.mondayRestEnabled, true);
  assert.equal(campTasks.length, 182);

  const studyTasks = campTasks.filter(t => t.taskKind === 'study');
  assert.ok(studyTasks.every(t => t.saturationPct >= 90 && t.saturationPct <= 95), 'Every study day self-study saturation must be in 90%~95%');
  assert.ok(studyTasks[0].dailySchedule.some(s => s.time.includes('08:30') || s.time.includes('10:30')));
  const netStudyMin = studyTasks[0].dailySchedule
    .filter(s => s.type === 'offline_lesson' || s.type === 'self_study')
    .reduce((sum, s) => sum + Number(s.minutes || 0), 0);
  assert.equal(netStudyMin, 630, 'Net study minutes (offline + self) must sum strictly to 630m (10.5h)');

  const zeroLessRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '0节对比测试',
      baselineTotalScore: 320,
      targetTotalScore: 410,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      offlineLessonTotal: 0,
      mondayRestEnabled: true,
      subjectCombo: '政史地',
      guestId: 'guest_cmp_0'
    }
  });
  const heavyLessRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: '满课对比测试',
      baselineTotalScore: 320,
      targetTotalScore: 410,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      offlineLessonTotal: 54, // 平均每天 ~3 节线下课，压缩自主自习至 4.5h
      mondayRestEnabled: true,
      subjectCombo: '政史地',
      guestId: 'guest_cmp_54'
    }
  });
  const avgQ0 = zeroLessRes.json.tasks.filter(t => t.taskKind === 'study').reduce((s, t) => s + t.totalQuestions, 0)
    / zeroLessRes.json.tasks.filter(t => t.taskKind === 'study').length;
  const avgQHeavy = heavyLessRes.json.tasks.filter(t => t.taskKind === 'study').reduce((s, t) => s + t.totalQuestions, 0)
    / heavyLessRes.json.tasks.filter(t => t.taskKind === 'study').length;
  assert.ok(avgQ0 > avgQHeavy, `Zero-lesson profile (${avgQ0}) must fill more daily questions than heavy-lesson profile (${avgQHeavy})`);

  // 3.4 第一闭环 + 面授备课 + 讲后二次靶向消灯
  const firstStudyTask = studyTasks[0];
  const wrongSubset = firstStudyTask.questionIds.slice(0, 3);
  const gradeRes = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: firstStudyTask.taskId, wrongQIds: wrongSubset }
  });
  assert.equal(gradeRes.status, 200);
  assert.equal(gradeRes.json.task.teacherPrepStatus, 'pending_lecture');

  const prepRes = await callApi(env, `/api/v1/art-sprint/teacher-prep?profileId=${campProfile.profileId}`);
  assert.equal(prepRes.status, 200);
  assert.equal(prepRes.json.items.length, 1);
  assert.equal(prepRes.json.items[0].missedQuestions.length, 3);

  const lectureRes = await callApi(env, '/api/v1/art-sprint/teacher-prep/mark-lectured', {
    method: 'POST',
    body: { taskId: firstStudyTask.taskId }
  });
  assert.equal(lectureRes.status, 200);
  assert.equal(lectureRes.json.task.teacherPrepStatus, 'lectured');
  assert.ok(lectureRes.json.reclearQuestions.length >= 1 && lectureRes.json.reclearQuestions.length <= 2);
  for (const rq of lectureRes.json.reclearQuestions) {
    assert.ok(!wrongSubset.includes(rq.qId), 'Reclear variant must NOT repeat missed question');
  }

  // 二次消灯：先错1题（未过关，红灯不灭），再全对（100%过关，彻底消灯）
  const failReclear = await callApi(env, '/api/v1/art-sprint/teacher-prep/grade-reclear', {
    method: 'POST',
    body: {
      taskId: firstStudyTask.taskId,
      wrongQIds: [lectureRes.json.reclearQuestions[0].qId]
    }
  });
  assert.equal(failReclear.status, 200);
  assert.equal(failReclear.json.passed, false);
  assert.equal(failReclear.json.task.reclearPassed, false);

  const passReclear = await callApi(env, '/api/v1/art-sprint/teacher-prep/grade-reclear', {
    method: 'POST',
    body: { taskId: firstStudyTask.taskId, wrongQIds: [] }
  });
  assert.equal(passReclear.status, 200);
  assert.equal(passReclear.json.passed, true);
  assert.equal(passReclear.json.task.reclearPassed, true);
  assert.equal(passReclear.json.task.teacherPrepStatus, 'reclear_passed');

  // 红灯决策 A 方案仍可按规范独立执行
  if (gradeRes.json.redLightTriggered) {
    const decisionRes = await callApi(env, '/api/v1/art-sprint/tasks/red-light-decision', {
      method: 'POST',
      body: { taskId: firstStudyTask.taskId, choice: 'extend_days' }
    });
    assert.equal(decisionRes.status, 200);
    assert.ok(decisionRes.json.profile.totalPlannedDays > 182);
  }

  // 3.5 第二闭环：双轨背诵 + 划词加入明日背诵 + 严禁全选 + 未过关红灯滚入次日
  const day1Recit = await callApi(env, `/api/v1/art-sprint/recitation/today?profileId=${campProfile.profileId}&date=2026-12-01`);
  assert.equal(day1Recit.status, 200);
  assert.ok(day1Recit.json.todayQueue.length >= 2);
  const hlRes = await callApi(env, '/api/v1/art-sprint/recitation/highlight-add', {
    method: 'POST',
    body: {
      profileId: campProfile.profileId,
      subjectKey: 'en',
      selectedText: 'accumulate experience systematically 系统积累经验',
      sourceQId: 'qb_full_en_n1_v1',
      todayDate: '2026-12-01'
    }
  });
  assert.equal(hlRes.status, 200);
  assert.equal(hlRes.json.item.track_type, 'user_highlight');
  assert.equal(hlRes.json.item.assigned_date, '2026-12-02');

  // 访问次日 2026-12-02 视图，此时 12-01 的种子条目因 verify_due_date=12-02 出现在 pendingVerifications
  const day2Recit = await callApi(
    env,
    `/api/v1/art-sprint/recitation/today?profileId=${campProfile.profileId}&date=2026-12-02`
  );
  assert.equal(day2Recit.status, 200);
  assert.ok(day2Recit.json.todayQueue.some(it => it.log_id === hlRes.json.item.log_id), 'Highlighted item must show in tomorrow queue');
  assert.ok(day2Recit.json.pendingVerifications.length >= 2);

  // 拒绝一键全选
  const bulkReject = await callApi(env, '/api/v1/art-sprint/recitation/verify-item', {
    method: 'POST',
    body: { selectAll: true, logIds: ['a', 'b'], status: 'passed' }
  });
  assert.equal(bulkReject.status, 400);
  assert.equal(bulkReject.json.error, 'bulk_verify_forbidden');

  const firstPending = day2Recit.json.pendingVerifications[0];
  const secondPending = day2Recit.json.pendingVerifications[1];
  const vPass = await callApi(env, '/api/v1/art-sprint/recitation/verify-item', {
    method: 'POST',
    body: { logId: firstPending.log_id, status: 'passed', todayDate: '2026-12-02' }
  });
  assert.equal(vPass.status, 200);
  assert.equal(vPass.json.status, 'passed');

  const vFail = await callApi(env, '/api/v1/art-sprint/recitation/verify-item', {
    method: 'POST',
    body: { logId: secondPending.log_id, status: 'failed', todayDate: '2026-12-02' }
  });
  assert.equal(vFail.status, 200);
  assert.equal(vFail.json.status, 'failed');
  assert.equal(vFail.json.rolledOverItem.track_type, 'rollover_red');
  assert.equal(vFail.json.rolledOverItem.assigned_date, '2026-12-02');
  assert.equal(vFail.json.rolledOverItem.is_red_light, 1);

  // 3.6 第三闭环：进度匹配阶段模考（只考已完成节点）+ 预期分报告 + 市面模拟卷模式
  const firstMockTask = campTasks.find(t => t.taskKind === 'mock_day');
  assert.ok(firstMockTask, 'Mock task must exist');
  const completedBeforeMock = new Set();
  const futureOnlyNodes = new Set();
  for (const t of campTasks) {
    if (t.dayIndex < firstMockTask.dayIndex) {
      for (const n of (t.plannedNodes || [])) completedBeforeMock.add(n);
    } else if (t.dayIndex > firstMockTask.dayIndex) {
      for (const n of (t.plannedNodes || [])) {
        if (!completedBeforeMock.has(n)) futureOnlyNodes.add(n);
      }
    }
  }

  const genMockRes = await callApi(env, '/api/v1/art-sprint/mocks/generate', {
    method: 'POST',
    body: { profileId: campProfile.profileId, taskId: firstMockTask.taskId, subjectScope: 'all' }
  });
  assert.equal(genMockRes.status, 200);
  const mockExam = genMockRes.json.mockExam;
  assert.ok(mockExam.questions.length >= 6);
  for (const q of mockExam.questions) {
    if (q.manualNodeId) {
      assert.ok(!futureOnlyNodes.has(q.manualNodeId), `Mock leaked future unstudied node: ${q.manualNodeId}`);
    }
  }

  const gradeMockRes = await callApi(env, '/api/v1/art-sprint/mocks/grade', {
    method: 'POST',
    body: {
      mockId: mockExam.mockId,
      grading: mockExam.questions.map((q, idx) => ({ qId: q.qId, correct: idx > 1 }))
    }
  });
  assert.equal(gradeMockRes.status, 200);
  assert.equal(gradeMockRes.json.mockExam.status, 'graded');
  assert.ok(gradeMockRes.json.mockExam.diagnosticReport.predictedScoreLow >= 300);
  assert.ok(gradeMockRes.json.mockExam.diagnosticReport.conclusion.includes('预期总分区间'));

  const extRes = await callApi(env, '/api/v1/art-sprint/mocks/external-record', {
    method: 'POST',
    body: {
      profileId: campProfile.profileId,
      examTitle: '省一模全真联考卷',
      examDate: addDaysIso('2026-12-01', 30),
      subjectScores: { cn: 96, math: 68, en: 92, politics: 74, hist: 72, geo: 70 },
      notes: '基础题稳住，大题按模板作答'
    }
  });
  assert.equal(extRes.status, 200);
  assert.equal(extRes.json.mockExam.examMode, 'external_paper');
  assert.equal(extRes.json.profile.phaseMode, 'external_mock');
  assert.ok(extRes.json.profile.projectedScoreLow >= 450);
});
