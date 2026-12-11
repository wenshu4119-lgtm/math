import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import { validateAndNormalizeCustomLessons, buildCustomFullTimeScheduleRows } from '../art-sprint-engine.mjs';
import { computeScheduleSlotSlices } from '../art-sprint-loops.mjs';

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqliteDb.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqliteDb.prepare(sql).all(...bound) }),
        run: async () => {
          const statement = sqliteDb.prepare(sql);
          if (statement.columns().length) return { results: statement.all(...bound) };
          const info = statement.run(...bound);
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
    TRIAL_QUOTA_SECRET: 'art-deep-study-fixture-with-enough-length',
    PAPER_AI_ENABLED: 'false',
    PAPER_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

async function seedV5Db(env, sqliteDb) {
  sqliteDb.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_v5'), env);
  assert.equal(preRes.status, 200);

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS student_study_notes (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT 'en',
      source_question_id TEXT DEFAULT '',
      note_type TEXT NOT NULL DEFAULT 'vocab_handout',
      title TEXT NOT NULL,
      content_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const sampleMathStudy = JSON.stringify({
    version: '2.0-9dim',
    dim1_prerequisites: {
      textbookRef: '人教A版选必一第3章',
      formulas: [{ name: '椭圆通径公式', formula: '$L=\\frac{2b^2}{a}$', meaning: '焦点垂直长轴的弦长', whenToUse: '焦点垂线弦长问题' }]
    },
    dim2_decoding: {
      items: [{ cue: '过焦点且垂直长轴', translation: '直接对应通径', reflex: '先算2b^2/a' }],
      goalTranslation: '求离心率关键在建立 a,b,c 齐次关系'
    },
    dim3_motherModel: { modelName: '焦点三角形通径秒杀模型', mnemonic: '见垂直先算通径' },
    dim5_standardSolution: {
      steps: [{ partLabel: '第(1)问', stepTitle: '求通径长度', scoreTag: '4分', content: '代入椭圆方程得半通径为 $b^2/a$' }]
    },
    dim6_trapsAndChecks: {
      traps: [
        { trapTitle: '漏掉左右焦点双解', wrongReason: '未考虑焦点在负半轴情形', selfCheckAction: '检查正负两种几何构型' },
        { trapTitle: '仅给出标题的空子项陷阱', wrongReason: '', selfCheckAction: '' },
        {}
      ],
      examChecklistMnemonic: '先判焦轴，再验对称'
    },
    dim8_graphAndVariants: {
      relatedNodes: [{ nodeId: 'senior_math_c1_i2', relationType: '同级升维', chapterTitle: '解析几何', nodeTitle: '离心率取值范围' }],
      variantQuestion: { stem: '若焦点弦过右焦点且倾角60度，求弦长。', hint: '联立倾斜角弦长公式', answer: '$\\frac{2ab^2}{a^2-c^2\\cos^2\\theta}$' }
    },
    dim9_masterNote: {
      noteTitle: '焦点通径与离心率微笔记',
      coreModel: '焦点垂线直击通径公式',
      goldenFormulas: '$c^2=a^2-b^2$',
      pitfallMnemonic: '分母大者定焦点轴',
      noteMarkdown: '**核心模型**：焦点垂线先写通径公式。'
    }
  });

  const stmts = [];
  for (const sk of ['math', 'en', 'cn', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 40; i++) {
      const diff = i <= 24 ? '基础' : (i <= 36 ? '中等' : '压轴');
      const nodeId = `senior_${sk}_c1_i${(i % 4) + 1}`;
      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, math_study_json,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, ?, '解答', ?, '["A. 1","B. 2","C. 3","D. 4"]', 'A', ?, ?, ?, ?, 'approved')`
        ).bind(
          `qb_v5_${sk}_${i}`,
          sk,
          nodeId,
          diff,
          `${sk} V5 实测题目 #${i}（${nodeId}）：已知条件求离心率与解析结论。`,
          `${sk} #${i} 解析：由基础定理逐步推导。`,
          sk === 'math' ? sampleMathStudy : '',
          `hv5_${sk}_${i}`,
          `sv5_${sk}_${i}`
        )
      );
    }
  }

  for (const sk of ['cn', 'en', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 16; i++) {
      stmts.push(
        env.DB.prepare(
          `INSERT INTO art_recitation_bank (
            item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
            memory_tip, difficulty_tier, priority_weight, content_hash
          ) VALUES (?, ?, '高频核心必背', ?, ?, '请默写：', ?, '注意关键采分点', '基础', ?, ?)`
        ).bind(
          `rec_v5_${sk}_${i}`,
          sk,
          `senior_${sk}_c1_i1`,
          `${sk} 必背条目 #${i}`,
          `${sk} 第 ${i} 条完整必背原文：核心考点展开记忆文本示例。`,
          95 - i,
          `rh_v5_${sk}_${i}`
        )
      );
    }
  }

  for (let i = 0; i < stmts.length; i += 40) {
    await env.DB.batch(stmts.slice(i, i + 40));
  }
}

async function callApi(env, urlPath, { method = 'GET', body = null, origin = 'https://mrxu.uk', accessCode } = {}) {
  const headers = { Origin: origin };
  if (body) headers['Content-Type'] = 'application/json';
  if (accessCode) headers['X-Paper-Access-Code'] = accessCode;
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

test('1. computeScheduleSlotSlices 按 4h 基准(早晚各45m背诵)切分(7+18+10 / 25+25 / 10 / 2面授)并严格锁定 slotAssignments 覆盖', () => {
  const { lessons } = validateAndNormalizeCustomLessons([
    { subjectKey: 'math', startTime: '08:30', endTime: '10:30' },
    { subjectKey: 'en', startTime: '13:30', endTime: '15:30' }
  ]);
  const sched4h = buildCustomFullTimeScheduleRows({
    subjectKeys: ['math', 'en', 'politics'],
    offlineLessons: lessons
  });

  const slices = computeScheduleSlotSlices(sched4h, {
    practiceCount: 35,
    recitationCount: 50,
    consolidationCount: 10
  });

  const practiceSlots = Object.entries(slices).filter(([, v]) => v.category === 'practice');
  const recitSlots = Object.entries(slices).filter(([, v]) => v.category === 'recitation');
  const reclearSlots = Object.entries(slices).filter(([, v]) => v.category === 'reclear');
  const offlineSlots = Object.entries(slices).filter(([, v]) => v.category === 'offline');

  assert.equal(practiceSlots.length, 3);
  assert.deepEqual(practiceSlots.map(([, v]) => v.count), [7, 18, 10]);
  assert.equal(practiceSlots[0][1].start, 0);
  assert.equal(practiceSlots[0][1].end, 7);
  assert.equal(practiceSlots[1][1].start, 7);
  assert.equal(practiceSlots[1][1].end, 25);
  assert.equal(practiceSlots[2][1].start, 25);
  assert.equal(practiceSlots[2][1].end, 35);

  assert.equal(recitSlots.length, 2);
  assert.deepEqual(recitSlots.map(([, v]) => v.count), [25, 25]);

  assert.equal(reclearSlots.length, 1);
  assert.equal(reclearSlots[0][1].count, 10);

  assert.equal(offlineSlots.length, 2);
  assert.equal(offlineSlots[0][1].offlineIndex, 0);
  assert.equal(offlineSlots[1][1].offlineIndex, 1);

  // 编辑第一时段删 1 题、最后时段加 1 题（总题数仍为 35）-> slotAssignments 锁定 [8, 18, 9]
  const locked = computeScheduleSlotSlices(sched4h, {
    practiceCount: 35,
    recitationCount: 50,
    consolidationCount: 10,
    slotAssignments: { practiceCounts: [8, 18, 9] }
  });
  const lockedPractice = Object.values(locked).filter(v => v.category === 'practice');
  assert.deepEqual(lockedPractice.map(v => v.count), [8, 18, 9]);
  assert.equal(lockedPractice[1].start, 8);
  assert.equal(lockedPractice[1].end, 26);
});

test('2 & 3 & 4 & 5. 分时段 task-packet/save、零AI读取 question-study 与查看追踪、一键收藏微笔记去重、/api/v1/bootstrap 401', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedV5Db(env, sqlite);

  // 5) 未登录 /api/v1/bootstrap 必须保持 401
  const boot = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot.status, 401);

  const guestId = 'guest_v5_slot_deepstudy';
  const gen = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      guestId,
      displayName: '艺考时段精学验收生',
      baselineTotalScore: 315,
      targetTotalScore: 430,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      offlineLessonTotal: 38,
      mondayRestEnabled: true,
      subjectCombo: '政史地'
    }
  });
  assert.equal(gen.status, 200, gen.text);
  assert.equal(gen.json.ok, true);

  const firstStudyTask = gen.json.tasks.find(t => t.taskKind === 'study');
  assert.ok(firstStudyTask, '应生成首个学习日任务');
  const taskId = firstStudyTask.taskId;
  const profileId = gen.json.profile.profileId;

  // 2a) GET task-packet 返回完整 slotSlices，且讲义第6维/第8维/第9维微笔记绝无孤立 ": ； :" 标点
  const pktRes = await callApi(env, `/api/v1/art-sprint/task-packet?taskId=${encodeURIComponent(taskId)}`);
  assert.equal(pktRes.status, 200, pktRes.text);
  assert.ok(pktRes.json.slotSlices && typeof pktRes.json.slotSlices === 'object');
  const mathLectureQ = (pktRes.json.lectureHandout || []).flatMap(g => g.questions || []).find(q => q.subjectKey === 'math');
  if (mathLectureQ?.deepStudy?.sections) {
    const dim6Sec = mathLectureQ.deepStudy.sections.find(s => s.heading.includes('第6维'));
    const dim8Sec = mathLectureQ.deepStudy.sections.find(s => s.heading.includes('第8维'));
    const dim9Sec = mathLectureQ.deepStudy.sections.find(s => s.heading.includes('第9维'));
    assert.ok(dim6Sec && dim6Sec.body.includes('漏掉左右焦点双解') && dim6Sec.body.includes('检查正负两种几何构型'), '第6维必须完整渲染 trapTitle/wrongReason/selfCheckAction');
    assert.ok(!/[:：]\s*[；;]\s*[:：]/.test(dim6Sec.body), `第6维严禁出现孤立标点: ${dim6Sec.body}`);
    assert.ok(dim8Sec && dim8Sec.body.includes('同源变式题'), '第8维关联节点与变式题必须保留');
    assert.ok(dim9Sec && dim9Sec.isMasterNote === true && dim9Sec.body.includes('焦点垂线直击通径公式'), '第9维必须独立成卡且标记 isMasterNote:true');
  }
  const practiceSlotEntries = Object.entries(pktRes.json.slotSlices).filter(([, s]) => s.category === 'practice');
  assert.equal(practiceSlotEntries.length, 3);
  const sumPractice = practiceSlotEntries.reduce((s, [, v]) => s + v.count, 0);
  assert.equal(sumPractice, pktRes.json.practiceQuestions.length);

  // 选取 1 道数学题作为零 AI 深度解析与查解析追踪对象
  const mathQ = pktRes.json.practiceQuestions.find(q => q.subjectKey === 'math');
  assert.ok(mathQ, '今日刷题卷应包含数学题');

  // 3a) GET /api/v1/art-sprint/question-study（零 AI 额度，PAPER_AI_ENABLED=false）返回完整 9 维 JSON 并写入 viewedStudyLog
  const studyPath = `/api/v1/art-sprint/question-study?qId=${encodeURIComponent(mathQ.qId)}&taskId=${encodeURIComponent(taskId)}&profileId=${encodeURIComponent(profileId)}`;
  const guestStudy = await callApi(env, studyPath);
  assert.equal(guestStudy.status, 200, guestStudy.text);
  assert.equal(guestStudy.json.question.qId, mathQ.qId);
  assert.deepEqual(guestStudy.json.viewedStudyQIds, [], '试用访问不能修改私人任务的查看记录');
  const studyRes = await callApi(env, studyPath, { accessCode: env.ADMIN_ACCESS_CODE });
  assert.equal(studyRes.status, 200, studyRes.text);
  assert.equal(studyRes.json.ok, true);
  assert.equal(studyRes.json.question.qId, mathQ.qId);
  assert.ok(studyRes.json.question.mathStudy?.dim1_prerequisites, '应完整返回 mathStudy dim1_prerequisites');
  assert.ok(studyRes.json.question.mathStudy?.dim9_masterNote, '应完整返回 mathStudy dim9_masterNote');
  assert.ok(Array.isArray(studyRes.json.viewedStudyQIds) && studyRes.json.viewedStudyQIds.includes(mathQ.qId));
  assert.equal(studyRes.json.viewedStudyLog[mathQ.qId].count, 1);

  // 2b) POST /api/v1/art-sprint/task-packet/save 写入自定义 slotAssignments 并验证 viewedStudyLog 不丢失
  const delIdx = pktRes.json.practiceQuestions.findIndex(q => q.qId !== mathQ.qId);
  const editedPractice = pktRes.json.practiceQuestions.filter((_, i) => i !== (delIdx >= 0 ? delIdx : 0));
  const pCounts = practiceSlotEntries.map(([, v]) => v.count);
  const ownerBucket = pCounts.findIndex((_, bi) => {
    const start = pCounts.slice(0, bi).reduce((a, b) => a + b, 0);
    return (delIdx >= 0 ? delIdx : 0) < start + pCounts[bi];
  });
  if (ownerBucket >= 0) pCounts[ownerBucket] = Math.max(0, pCounts[ownerBucket] - 1);
  const saveRes = await callApi(env, '/api/v1/art-sprint/task-packet/save', {
    method: 'POST',
    body: {
      taskId,
      questionIds: editedPractice.filter(q => !q.isCustom).map(q => q.qId),
      customQuestions: editedPractice.filter(q => q.isCustom),
      consolidationQuestionIds: pktRes.json.consolidationQuestions.map(q => q.qId),
      recitationItems: pktRes.json.recitationItems,
      lectureGroups: (pktRes.json.lectureHandout || []).map(g => ({
        slotId: g.slotId,
        time: g.time,
        subjectKey: g.subjectKey,
        subjectLabel: g.subjectLabel,
        teacherNote: g.teacherNote || '',
        questionIds: (g.questions || []).filter(q => !q.isCustom).map(q => q.qId),
        customItems: (g.questions || []).filter(q => q.isCustom)
      })),
      teacherNotes: pktRes.json.teacherNotes || {},
      slotAssignments: { practiceCounts: pCounts }
    }
  });
  assert.equal(saveRes.status, 200, saveRes.text);
  assert.deepEqual(saveRes.json.slotAssignments.practiceCounts, pCounts);
  assert.ok(saveRes.json.viewedStudyQIds.includes(mathQ.qId), '保存任务包后 viewedStudyQIds 不可丢失');

  // 3b) GET task-detail 与批改红灯后 GET teacher-prep 均透传 viewedStudyQIds
  const detailRes = await callApi(env, `/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(taskId)}`);
  assert.equal(detailRes.status, 200);
  assert.ok(detailRes.json.viewedStudyQIds.includes(mathQ.qId), 'task-detail 必须透传 viewedStudyQIds');

  const wrongBatch = [...new Set([mathQ.qId, ...editedPractice.slice(0, 14).map(q => q.qId)])];
  const gradeRes = await callApi(env, '/api/v1/art-sprint/tasks/grade', {
    method: 'POST',
    body: {
      taskId,
      wrongQIds: wrongBatch
    }
  });
  assert.equal(gradeRes.status, 200, gradeRes.text);

  const prepRes = await callApi(env, `/api/v1/art-sprint/teacher-prep?profileId=${encodeURIComponent(profileId)}`);
  assert.equal(prepRes.status, 200, prepRes.text);
  const prepItem = prepRes.json.items.find(it => it.task.taskId === taskId);
  assert.ok(prepItem, '备课台应包含该错题任务');
  assert.ok(Array.isArray(prepItem.viewedStudyQIds) && prepItem.viewedStudyQIds.includes(mathQ.qId), 'teacher-prep 必须返回 viewedStudyQIds');

  // 4) POST /api/v1/art-sprint/question-study/save-note 保存微笔记 + 重复点击去重
  const notePayload = {
    guestId,
    subjectKey: 'math',
    sourceQuestionId: mathQ.qId,
    title: '数学 · 椭圆通径焦点三角形微笔记',
    contentMarkdown: '先用通径公式 $L=\\frac{2b^2}{a}$，再联立离心率求齐次方程。',
    contentJson: { qId: mathQ.qId }
  };
  const note1 = await callApi(env, '/api/v1/art-sprint/question-study/save-note', {
    method: 'POST',
    body: notePayload
  });
  assert.equal(note1.status, 200, note1.text);
  assert.equal(note1.json.saved, true);
  assert.equal(note1.json.duplicate, false);
  assert.ok(note1.json.noteId.startsWith('note_art_'));

  const note2 = await callApi(env, '/api/v1/art-sprint/question-study/save-note', {
    method: 'POST',
    body: notePayload
  });
  assert.equal(note2.status, 200, note2.text);
  assert.equal(note2.json.saved, true);
  assert.equal(note2.json.duplicate, true);
  assert.equal(note2.json.noteId, note1.json.noteId);
});
