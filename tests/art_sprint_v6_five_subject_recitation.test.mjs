import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import worker from '../paper-worker.mjs';
import {
  validateAndNormalizeCustomLessons,
  buildCustomFullTimeScheduleRows,
  computeDailyTimeSummary
} from '../art-sprint-engine.mjs';
import { RECITATION_SECTION_ORDER } from '../art-recitation-pack.mjs';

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

async function seedRichRecitationDb(env) {
  const preRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/art-sprint/profile?guestId=seed_v6'), env);
  assert.equal(preRes.status, 200);

  const stmts = [];
  for (const sk of ['math', 'en', 'cn', 'politics', 'hist', 'geo']) {
    for (let i = 1; i <= 40; i++) {
      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text,
            text_hash, semantic_sig, review_status
          ) VALUES (?, 'senior', ?, ?, '基础', '选择', ?, '["A","B","C","D"]', 'A', '基础解析', ?, ?, 'approved')`
        ).bind(`qb_v6_${sk}_${i}`, sk, `senior_${sk}_c1_i1`, `${sk} 题 #${i}`, `h6_${sk}_${i}`, `s6_${sk}_${i}`)
      );
    }
  }

  // 英语词群 28 + 短语 6
  for (let i = 1; i <= 28; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'en', '高频词汇与派生词', 'senior_en_c1_i1', ?, '写出词义:', ?, '搭配:make progress in', '基础', ?, ?)`
      ).bind(`r_en_v_${i}`, `concept${i}`, `/ˈkɒnsept/ n. 概念${i}|词族派生:conception, conceptual|同近义词:idea, notion`, 100 - i, `rh6_env_${i}`)
    );
  }
  for (let i = 1; i <= 6; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text,
          memory_tip, difficulty_tier, priority_weight, content_hash
        ) VALUES (?, 'en', '核心重点短语', 'senior_en_c2_i1', ?, '默写短语:', ?, '高频作文短语', '基础', ?, ?)`
      ).bind(`r_en_p_${i}`, `focus on ${i}`, `focus on ${i}: 专注于第${i}类考点`, 90 - i, `rh6_enp_${i}`)
    );
  }

  // 语文成语病句 8 + 作文金句 2
  for (let i = 1; i <= 8; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'cn', '高频成语病句', ?, '辨析:', ?, '语境切忌望文生义', ?, ?)`
      ).bind(`r_cn_i_${i}`, `易混成语口诀#${i}`, `第${i}组成语与语病秒杀：先看主谓搭配，再辨褒贬色彩。`, 90 - i, `rh6_cni_${i}`)
    );
  }

  // 历史史实因果 7
  const histYears = [1840, 1895, 1901, 1911, 1919, 1927, 1949];
  histYears.forEach((yr, i) => {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'hist', '历史史实概要', 'senior_hist_c5_i1', ?, '梳理因果:', ?, '《中外历史纲要(上)》 近代探索', ?, ?)`
      ).bind(
        `r_hist_${i}`,
        `${yr}年 · 历史关键节点${i + 1}`,
        `背景:${yr}年前社会矛盾激化。内容/措施:实施关键转折举措第${i + 1}项。影响:推动中国社会向新阶段深远演变。`,
        95 - i,
        `rh6_hist_${i}`
      )
    );
  });

  // 政治核心 6 + 易混 3
  for (let i = 1; i <= 6; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'politics', '政治必背核心要点', 'senior_politics_c14_i1', ?, '默写:', ?, '必修4 · 辩证唯物论框题', ?, ?)`
      ).bind(`r_pol_c_${i}`, `政治术语${i}`, `物质决定意识，意识对物质具有能动反作用，要求一切从实际出发第${i}条。`, 95 - i, `rh6_polc_${i}`)
    );
  }
  for (let i = 1; i <= 3; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'politics', '政治易混概念辨析', 'senior_politics_c14_i2', ?, '辨析:', ?, '选择性必修1 · 易混排雷', ?, ?)`
      ).bind(`r_pol_d_${i}`, `政治概念辨析${i}`, `切勿混淆主权国家基本权利与外交政策基本立场第${i}点。`, 90 - i, `rh6_pold_${i}`)
    );
  }

  // 地理模板 2 + 因果链 6
  for (let i = 1; i <= 2; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'geo', '地理核心答题模板', 'senior_geo_c2_i1', ?, '默写:', ?, '必修第一册 气候成因模块', ?, ?)`
      ).bind(`r_geo_t_${i}`, `地理答题模板${i}`, `(1)地理位置与地形抬升决定降水分布；(2)人类过度取水加剧下游绿洲萎缩第${i}类。`, 95 - i, `rh6_geot_${i}`)
    );
  }
  for (let i = 1; i <= 6; i++) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO art_recitation_bank (
          item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip, priority_weight, content_hash
        ) VALUES (?, 'geo', '地理核心规律与因果链', 'senior_geo_c2_i2', ?, '推导:', ?, '选必1 河流水文演变', ?, ?)`
      ).bind(`r_geo_c_${i}`, `地理因果链${i}`, `上游植被破坏导致含沙量升高。泥沙在下游河道淤积抬升河床。最终形成地上悬河洪涝加剧第${i}组。`, 90 - i, `rh6_geoc_${i}`)
    );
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

test('1. 0/1/2/3 节标准排课与自定义排课均精确配置 早间45m+晚间45m=90m 背诵且总净学 630m(10.5h)', () => {
  const lessonSets = [
    [],
    [{ subjectKey: 'math', startTime: '08:30', endTime: '10:30' }],
    [
      { subjectKey: 'math', startTime: '08:30', endTime: '10:30' },
      { subjectKey: 'en', startTime: '13:30', endTime: '15:30' }
    ],
    [
      { subjectKey: 'math', startTime: '08:30', endTime: '10:30' },
      { subjectKey: 'en', startTime: '13:30', endTime: '15:30' },
      { subjectKey: 'cn', startTime: '18:30', endTime: '20:30' }
    ],
    [
      { subjectKey: 'politics', startTime: '10:00', endTime: '12:00' },
      { subjectKey: 'hist', startTime: '19:00', endTime: '21:00' }
    ]
  ];

  for (const rawLessons of lessonSets) {
    const { lessons } = validateAndNormalizeCustomLessons(rawLessons);
    const sched = buildCustomFullTimeScheduleRows({
      offlineLessons: lessons,
      subjectKeys: ['math', 'en', 'cn', 'politics', 'hist', 'geo']
    });
    const sum = computeDailyTimeSummary(sched);
    assert.equal(sum.totalNetMinutes, 630, `net=${sum.totalNetMinutes}`);
    assert.equal(sum.recitationMinutes, 90, `recitMins=${sum.recitationMinutes}`);
    const recitRows = sched.filter(r => r.category === 'recitation');
    assert.equal(recitRows.length, 2);
    assert.equal(recitRows[0].minutes, 45);
    assert.equal(recitRows[1].minutes, 45);
    assert.equal(recitRows[0].recitScope, 'morning_en_cn');
    assert.equal(recitRows[1].recitScope, 'evening_wen_review');
  }
});

test('2 & 3 & 4 & 5. 五科严格分栏高密度背诵组块、双向挖空默写卷、早晚切片及编辑保存透传', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const env = makeTestEnv(sqlite);
  await seedRichRecitationDb(env);

  // 5) /api/v1/bootstrap 未登录必须维持 401
  const boot = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot.status, 401);

  const guestId = 'guest_v6_recit_5subj';
  const gen = await callApi(env, '/api/v1/art-sprint/plan/create', {
    method: 'POST',
    body: {
      guestId,
      displayName: '五科背诵体系验收学员',
      baselineTotalScore: 310,
      targetTotalScore: 425,
      studyMode: 'full_time',
      startDate: '2026-12-01',
      endDate: '2026-12-15',
      offlineLessonTotal: 20,
      mondayRestEnabled: true,
      subjectCombo: '政史地'
    }
  });
  assert.equal(gen.status, 200, gen.text);
  const task = gen.json.tasks.find(t => t.taskKind === 'study');
  assert.ok(task);

  const reviewLogId = 'v6-dated-review-fixture';
  sqlite.prepare(`INSERT INTO art_recitation_logs
    (log_id, profile_id, subject_key, track_type, title, content_text, assigned_date, verify_due_date, is_red_light)
    VALUES (?, ?, 'en', 'rollover_red', ?, ?, ?, ?, 1)`)
    .run(reviewLogId, gen.json.profile.profileId, 'revision',
      '音标：/rɪˈvɪʒn/ ｜ 核心考义：n. 复习\n词族派生：revise (v.)\n高频真题搭配：make a revision plan',
      task.taskDate, task.taskDate);

  const pktRes = await callApi(env, `/api/v1/art-sprint/task-packet?taskId=${encodeURIComponent(task.taskId)}`);
  assert.equal(pktRes.status, 200, pktRes.text);
  const pkt = pktRes.json;

  // 2) 五大独立学科板块存在且严格顺序为 en -> cn -> hist -> politics -> geo，绝无混编
  assert.ok(Array.isArray(pkt.recitationSections) && pkt.recitationSections.length === 5);
  assert.deepEqual(pkt.recitationSections.map(s => s.subjectKey), RECITATION_SECTION_ORDER);

  const byKey = Object.fromEntries(pkt.recitationSections.map(s => [s.subjectKey, s]));
  const fresh = Object.fromEntries(pkt.recitationSections.map(s => [s.subjectKey, s.items.filter(item => !item.isEveningReview)]));
  const reviewItems = pkt.recitationItems.filter(item => item.isEveningReview);
  assert.ok(reviewItems.length > 0 && reviewItems.length <= 5);
  assert.ok(reviewItems.some(item => item.id === reviewLogId));
  const persistedReview = sqlite.prepare('SELECT log_id, item_id, subject_key, content_text FROM art_recitation_logs WHERE profile_id=? AND assigned_date=?')
    .all(gen.json.profile.profileId, task.taskDate);
  for (const item of reviewItems) {
    assert.ok(persistedReview.some(row => (row.item_id || row.log_id) === item.id && row.subject_key === item.subjectKey
      && row.content_text.trim() === item.contentText), `复盘条目 ${item.id} 应来自当天数据库记录`);
  }
  for (const subject of RECITATION_SECTION_ORDER) {
    assert.equal(byKey[subject].totalItems, fresh[subject].length + reviewItems.filter(item => item.subjectKey === subject).length);
  }

  // 英语当日新任务保留 25 词群和 5 短语／句型，另外单独核对当天同步的复盘记录。
  assert.equal(fresh.en.length, 30);
  const enVocab = fresh.en.filter(x => x.blockType === 'en_vocab_cluster');
  const enPatterns = fresh.en.filter(x => x.blockType === 'en_phrase_sentence');
  assert.equal(enVocab.length, 25);
  assert.equal(enPatterns.length, 5);
  assert.ok(enVocab[0].meta?.phonetic && enVocab[0].meta?.derivatives && enVocab[0].meta?.collocation);
  assert.ok(enPatterns.some(p => ['引出观点', '转折对比', '结尾升华', '举例论证', '递进深化'].includes(p.meta?.funcTag)));

  // 语文: 1 古诗文上下文群(3~5联 + 易错字 + 题眼提示) + 5 成语病句 + 1 人物素材(主题 + ~120字 + 2金句)
  assert.equal(fresh.cn.length, 7);
  const cnPoem = fresh.cn.find(x => x.blockType === 'cn_poem_context');
  const cnIdioms = fresh.cn.filter(x => x.blockType === 'cn_idiom_grammar');
  const cnEssay = fresh.cn.find(x => x.blockType === 'cn_essay_material');
  assert.ok(cnPoem && Array.isArray(cnPoem.meta?.lines) && cnPoem.meta.lines.length >= 3);
  assert.ok(Array.isArray(cnPoem.meta?.confusableChars) && cnPoem.meta.confusableChars.length >= 3);
  assert.ok(Array.isArray(cnPoem.meta?.examHints) && cnPoem.meta.examHints.length >= 2);
  assert.equal(cnIdioms.length, 5);
  assert.ok(cnEssay && cnEssay.meta?.deed.length >= 90 && cnEssay.meta?.quotes?.length === 2);

  // 历史: 5~6 条因果链按时间排序
  assert.ok(fresh.hist.length >= 5 && fresh.hist.length <= 6);
  const histYearsSorted = fresh.hist.map(x => x.meta?.yearNum ?? 0);
  for (let i = 1; i < histYearsSorted.length; i++) {
    assert.ok(histYearsSorted[i] >= histYearsSorted[i - 1], '历史时间轴因果链必须按时间顺序递增排列');
  }
  assert.ok(fresh.hist[0].contentText.includes('【精确时间】') && fresh.hist[0].contentText.includes('【历史影响】'));

  // 政治: 5 核心框题 + 2 易混辨析
  assert.equal(fresh.politics.length, 7);
  assert.equal(fresh.politics.filter(x => x.blockType === 'pol_core_terms').length, 5);
  assert.equal(fresh.politics.filter(x => x.blockType === 'pol_concept_diff').length, 2);

  // 地理: 1 答题模板 + 4 因果链
  assert.equal(fresh.geo.length, 5);
  assert.equal(fresh.geo.filter(x => x.blockType === 'geo_answer_template').length, 1);
  assert.equal(fresh.geo.filter(x => x.blockType === 'geo_causal_chain').length, 4);
  assert.ok(fresh.geo.find(x => x.blockType === 'geo_causal_chain').contentText.includes('→'));

  // 检查扁平数组顺序绝未混排，且早/晚背诵时段精确对应 [0..morningCount) 与 [morningCount..end)
  const expectedFlatOrder = RECITATION_SECTION_ORDER.flatMap(sk => pkt.recitationItems.filter(it => it.sectionKey === sk).map(it => it.sectionKey));
  assert.deepEqual(pkt.recitationItems.map(it => it.sectionKey), expectedFlatOrder);
  const rSlots = Object.values(pkt.slotSlices).filter(s => s.category === 'recitation');
  assert.equal(rSlots.length, 2);
  assert.equal(rSlots[0].count, byKey.en.totalItems + byKey.cn.totalItems);
  assert.equal(rSlots[1].count, byKey.hist.totalItems + byKey.politics.totalItems + byKey.geo.totalItems);

  // 3) 每条均自带后端生成的 clozeText + 答案数组
  for (const it of pkt.recitationItems) {
    assert.ok(it.cloze?.clozeText && it.cloze.clozeText.includes('____'), `Item ${it.title} missing cloze blanks`);
    assert.ok(Array.isArray(it.cloze.answers) && it.cloze.answers.length >= 1, `Item ${it.title} missing cloze answers`);
  }

  // 4) 编辑保存背诵条目（含删除/改文本）后，结构化分组与新挖空立即重算同步返回
  const editedRecit = pkt.recitationItems.slice(0, pkt.recitationItems.length - 1);
  editedRecit[0] = {
    ...editedRecit[0],
    title: 'strategy',
    contentText: '音标：/ˈstrætədʒi/ ｜ 核心考义：n. 策略，战略\n词族派生：strategic (adj.)、strategically (adv.)\n高频真题搭配：adopt a clear study strategy',
    meta: { ...editedRecit[0].meta, word: 'strategy', meaning: 'n. 策略，战略' }
  };
  const saveRes = await callApi(env, '/api/v1/art-sprint/task-packet/save', {
    method: 'POST',
    body: {
      taskId: task.taskId,
      questionIds: pkt.practiceQuestions.filter(q => !q.isCustom).map(q => q.qId),
      recitationItems: editedRecit
    }
  });
  assert.equal(saveRes.status, 200, saveRes.text);
  assert.equal(saveRes.json.recitationItems[0].title, 'strategy');
  assert.equal(saveRes.json.recitationSections[0].items[0].cloze.answers[0].answer, 'n. 策略，战略');
});
