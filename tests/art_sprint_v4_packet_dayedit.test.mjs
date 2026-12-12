import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  computeDailyTimeSummary,
  computeDailyVolumeTargets,
  validateAndNormalizeCustomLessons,
  buildCustomFullTimeScheduleRows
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

async function seedHighVolumeDb(env) {
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_v4'), env);
  assert.equal(preRes.status, 200);

  const sampleMathStudy = JSON.stringify({
    dim1_prerequisites: {
      formulas: [{ name: '椭圆通径公式', formula: '$L=\\frac{2b^2}{a}$', whenToUse: '焦点垂线弦长问题' }]
    },
    dim2_decoding: { goalTranslation: '求离心率关键在建立 a,b,c 齐次关系' },
    dim3_motherModel: { modelName: '焦点三角形通径秒杀模型', mnemonic: '见垂直先算通径' },
    dim5_standardSolution: {
      steps: [{ title: 'Step 1', score: '4分', detail: '代入椭圆方程得半通径' }]
    },
    dim6_trapsAndChecks: { traps: [{ trap: '漏掉双解', avoid: '检查左右焦点对称' }] },
    dim9_masterNote: { goldenFormulas: '$c^2=a^2-b^2$', pitfallMnemonic: '分母大者定焦点轴' }
  });

  const stmts = [];
  const subjs = ['math', 'en', 'cn', 'politics', 'hist', 'geo'];
  for (const sk of subjs) {
    // 每科插入 40 道完整题目，确保 30~40 刷题卷 + 8~12 巩固卷 + 讲义全部不重题足额抽满
    for (let i = 1; i <= 40; i++) {
      const diff = i <= 24 ? '基础' : (i <= 36 ? '中等' : '压轴');
      const nodeId = `senior_${sk}_c1_i${(i % 4) + 1}`;
      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, math_study_json,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, ?, '选择', ?, '["A. 1","B. 2","C. 3","D. 4"]', 'A', ?, ?, ?, ?, 'approved')`
        ).bind(
          `qb_v4_${sk}_${i}`,
          sk,
          nodeId,
          diff,
          `${sk} 实测高容量题目 #${i}（${nodeId}）：已知条件求结论。`,
          `${sk} #${i} 解析：由基础定理逐步推导。`,
          sk === 'math' ? sampleMathStudy : '',
          `hv4_${sk}_${i}`,
          `sv4_${sk}_${i}`
        )
      );
    }
  }

  // 每科插入 16 条必背卡（五科共 80 条），支撑 45~60 条全文展开
  for (const sk of ['cn', 'en', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 16; i++) {
      stmts.push(
        env.DB.prepare(
          `INSERT INTO art_recitation_bank (
            item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
            memory_tip, difficulty_tier, priority_weight, content_hash
          ) VALUES (?, ?, '高频核心必背', ?, ?, '请默写：', ?, '注意关键采分点', '基础', ?, ?)`
        ).bind(
          `rec_v4_${sk}_${i}`,
          sk,
          `senior_${sk}_c1_i1`,
          `${sk} 必背条目 #${i}`,
          `${sk} 第 ${i} 条完整必背原文：核心考点展开记忆文本示例。`,
          95 - i,
          `rh_v4_${sk}_${i}`
        )
      );
    }
  }

  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40));
  }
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

test('1. 单日高充实题量测算 & 自定义起止时间切割逻辑精确（避开午休/晚休且严格合计 10.5h）', () => {
  const t4h = computeDailyVolumeTargets({ practiceMinutes: 240, recitationMinutes: 90, reclearMinutes: 60 }, 'full_time');
  assert.ok(t4h.practiceTargetQ >= 30 && t4h.practiceTargetQ <= 40, `4h day practice target=${t4h.practiceTargetQ}`);
  assert.ok(t4h.recitationTargetCount >= 45 && t4h.recitationTargetCount <= 60, `4h day recit target=${t4h.recitationTargetCount}`);
  assert.ok(t4h.consolidationTargetQ >= 8 && t4h.consolidationTargetQ <= 12, `4h day consolidation target=${t4h.consolidationTargetQ}`);

  // 跨午休 (11:30 - 13:30) 与重叠冲突必须被拒绝
  assert.throws(() => validateAndNormalizeCustomLessons([{ subjectKey: 'math', startTime: '11:30', endTime: '13:30' }]));
  assert.throws(() => validateAndNormalizeCustomLessons([
    { subjectKey: 'math', startTime: '08:30', endTime: '10:30' },
    { subjectKey: 'en', startTime: '10:00', endTime: '12:00' }
  ]));

  // 合法自定义排课：10:00 - 12:00 数学 + 19:00 - 21:00 英语 -> 切割出 08:30-10:00、13:30-17:30、18:30-19:00、21:00-21:30，并保留 12:00-13:30 & 17:30-18:30
  const { lessons } = validateAndNormalizeCustomLessons([
    { subjectKey: 'math', startTime: '10:00', endTime: '12:00' },
    { subjectKey: 'en', startTime: '19:00', endTime: '21:00' }
  ]);
  const sched = buildCustomFullTimeScheduleRows({ offlineLessons: lessons, subjectKeys: ['math', 'en', 'politics'] });
  const sum = computeDailyTimeSummary(sched);
  assert.equal(sum.offlineHours, 4);
  assert.equal(sum.totalNetHours, 10.5);
  assert.equal(sum.totalNetMinutes, 630);
  assert.ok(sched.some(r => r.time === '12:00 - 13:30' && r.type === 'break'));
  assert.ok(sched.some(r => r.time === '17:30 - 18:30' && r.type === 'break'));
  assert.ok(sched.some(r => r.time === '10:00 - 12:00' && r.category === 'offline'));
  assert.ok(sched.some(r => r.time === '19:00 - 21:00' && r.category === 'offline'));
});

test('2. 完整实体任务包（30~40刷题 + 45~60全文背诵 + 8~12巩固 + 9维讲义）、搜题换题、在线保存与单日改排闭环', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedHighVolumeDb(env);

  const authCheck = await callApi(env, '/api/v1/bootstrap');
  assert.equal(authCheck.status, 401);

  // 创建全脱产计划（60 节线下课 -> Day 1 按 4h=2 节基准排课）
  const createRes = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      displayName: 'v4足量任务包体验学员',
      baselineTotalScore: 320,
      targetTotalScore: 410,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      offlineLessonTotal: 38,
      mondayRestEnabled: true,
      subjectCombo: '政史地',
      guestId: 'guest_v4_packet'
    }
  });
  assert.equal(createRes.status, 200);
  const studyTasks = createRes.json.tasks.filter(t => t.taskKind === 'study');
  const day1 = studyTasks[0];
  const day2 = studyTasks.find((t, idx) => idx > 0 && t.offlineLessons.length === 2) || studyTasks[1];
  assert.equal(day1.offlineLessons.length, 2);
  assert.equal(day2.offlineLessons.length, 2);
  assert.ok(day1.totalQuestions >= 30 && day1.totalQuestions <= 40, `Day 1 must assign 30~40 Qs, got ${day1.totalQuestions}`);

  // 制造 Day 1 错题以验证 Day 2 教师讲义会自动抓取昨日错题卡点
  await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: { taskId: day1.taskId, wrongQIds: [day1.questionIds[0]] }
  });

  // 2.1 读取 Day 2 完整任务包
  const pktRes = await callApi(env, `/api/v1/art-sprint/task-packet?taskId=${day2.taskId}`);
  assert.equal(pktRes.status, 200);
  const pkt = pktRes.json;
  assert.ok(pkt.practiceQuestions.length >= 30 && pkt.practiceQuestions.length <= 40, `practice Qs=${pkt.practiceQuestions.length}`);
  assert.ok(pkt.consolidationQuestions.length >= 8 && pkt.consolidationQuestions.length <= 12, `consolidation Qs=${pkt.consolidationQuestions.length}`);
  assert.ok(pkt.recitationItems.length >= 45 && pkt.recitationItems.length <= 60, `recitation items=${pkt.recitationItems.length}`);
  assert.ok(pkt.recitationItems.every(it => Boolean(it.contentText)), 'Every recitation item must include full text');
  assert.ok(pkt.lectureHandout.length >= 1);
  const allLectQs = pkt.lectureHandout.flatMap(g => g.questions || []);
  assert.ok(allLectQs.some(q => q.subjectKey === 'math' && q.deepStudy?.badge === '9维数学深度讲义'), 'Math lecture handout must hydrate 9-dim deepStudy');

  // 2.2 搜题检索并编辑任务包（替换一题 + 加自定义题 + 修改背诵全文 + 加老师授课批注），保存并复查持久化
  const searchRes = await callApi(env, `/api/v1/art-sprint/question-search?subjectKey=math&q=椭圆&limit=5`);
  assert.equal(searchRes.status, 200);
  const searchPoolRes = await callApi(env, `/api/v1/art-sprint/question-search?subjectKey=math&limit=5`);
  assert.equal(searchPoolRes.status, 200);
  assert.ok(searchPoolRes.json.items.length >= 1);

  const editedIds = pkt.practiceQuestions.slice(1).map(q => q.qId).filter(id => !id.startsWith('custom_'));
  editedIds.unshift(searchPoolRes.json.items[0].qId);
  const editedRecit = pkt.recitationItems.slice(0, 50);
  editedRecit[0] = { ...editedRecit[0], title: '教师微调标题', contentText: '修改后的精准背诵正文内容' };

  const savePktRes = await callApi(env, '/api/v1/art-sprint/task-packet/save', {
    method: 'POST',
    body: {
      taskId: day2.taskId,
      questionIds: editedIds,
      customQuestions: [{
        subjectKey: 'math',
        stem: '【教师手写加练题】已知焦点在 x 轴，离心率为 1/2，求通径比。',
        answer: '3/4',
        analysis: '直接使用通径比例代入。'
      }],
      consolidationQuestionIds: pkt.consolidationQuestions.map(q => q.qId),
      recitationItems: editedRecit,
      lectureGroups: pkt.lectureHandout.map((g, gi) => ({
        slotId: g.slotId,
        time: g.time,
        subjectKey: g.subjectKey,
        subjectLabel: g.subjectLabel,
        teacherNote: gi === 0 ? '今天重点抓通径几何转换' : '',
        questionIds: (g.questions || []).map(q => q.qId)
      }))
    }
  });
  assert.equal(savePktRes.status, 200);
  assert.ok(savePktRes.json.practiceQuestions.some(q => q.stem.includes('教师手写加练题')));
  assert.equal(savePktRes.json.recitationItems[0].title, '教师微调标题');
  assert.equal(savePktRes.json.lectureHandout[0].teacherNote, '今天重点抓通径几何转换');

  // 验证 task-detail 同步带出自定义题
  const detailRes = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${day2.taskId}`);
  assert.equal(detailRes.status, 200);
  assert.ok(detailRes.json.questions.some(q => q.stem.includes('教师手写加练题')));

  // 2.3 单日即时调整课表与时间段：改 Day 2 为 10:00-12:00(数学) + 19:00-21:00(英语)，并测试 0 节扩容
  const badRes = await callApi(env, '/api/v1/art-sprint/task/update-day-schedule', {
    method: 'POST',
    body: {
      taskId: day2.taskId,
      confirmedPreviousLessons: day2.offlineLessons,
      offlineLessons: [{ subjectKey: 'math', startTime: '11:30', endTime: '13:30' }]
    }
  });
  assert.equal(badRes.status, 400);

  const customSchedRes = await callApi(env, '/api/v1/art-sprint/task/update-day-schedule', {
    method: 'POST',
    body: {
      taskId: day2.taskId,
      confirmedPreviousLessons: day2.offlineLessons,
      offlineLessons: [
        { subjectKey: 'math', startTime: '10:00', endTime: '12:00' },
        { subjectKey: 'en', startTime: '19:00', endTime: '21:00' }
      ],
      refreshQuestions: true
    }
  });
  assert.equal(customSchedRes.status, 200);
  assert.equal(customSchedRes.json.timeSummary.offlineHours, 4);
  assert.equal(customSchedRes.json.timeSummary.totalNetHours, 10.5);
  assert.ok(customSchedRes.json.task.dailySchedule.some(r => r.time === '10:00 - 12:00' && r.category === 'offline'));
  assert.ok(customSchedRes.json.task.dailySchedule.some(r => r.time === '19:00 - 21:00' && r.category === 'offline'));

  // 改为 0 节全自习：题量扩张到 46+，背诵扩到 60，全天仍精确 10.5h
  for (const [fields, status] of [[{}, 400], [{ offlineLessons: [] }, 409], [{ offlineLessons: [], confirmedPreviousLessons: [] }, 409]]) {
    const rejected = await callApi(env, '/api/v1/art-sprint/task/update-day-schedule', {
      method: 'POST', body: { taskId: day2.taskId, ...fields }
    });
    assert.equal(rejected.status, status);
  }
  const zeroRes = await callApi(env, '/api/v1/art-sprint/task/update-day-schedule', {
    method: 'POST',
    body: {
      taskId: day2.taskId,
      offlineLessons: [],
      confirmedPreviousLessons: customSchedRes.json.task.offlineLessons,
      refreshQuestions: true
    }
  });
  assert.equal(zeroRes.status, 200);
  assert.equal(zeroRes.json.timeSummary.offlineHours, 0);
  assert.equal(zeroRes.json.timeSummary.totalNetHours, 10.5);
  assert.ok(zeroRes.json.task.totalQuestions >= 42, `0-lesson day should assign >=42 Qs, got ${zeroRes.json.task.totalQuestions}`);
});
