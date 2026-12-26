// Authenticated student-only English cockpit read model and radiation-pool writer.
// Strictly binds every query to actor.studentId. Zero AI grading, zero fake scores.
import { buildEnglishPracticalDigest } from '../../gaokao-english-engine.mjs';
import { shanghaiDay } from '../cockpit-phase1/config.mjs';
import { canArchiveForStudent } from '../student-file-archive.mjs';

const fail = (status = 403, msg = 'SCOPE_DENIED') => {
  throw Object.assign(new Error(msg), { status });
};

const parseJson = (s, fallback = null) => {
  try {
    const v = JSON.parse(s);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

export const EN_SLOTS_DEF = [
  { key: 'reading', name: '阅读 A–D', full: 37.5, countText: '15×2.5 分', cap: 80, wide: true, hasSubLights: false },
  { key: 'listening', name: '听力', full: 30, countText: '20 题', cap: 85, wide: false, hasSubLights: false },
  { key: 'continuation', name: '读后续写', full: 25, countText: '1 篇', cap: 72, wide: false, hasSubLights: false },
  { key: 'sevenFive', name: '七选五', full: 12.5, countText: '5×2.5 分', cap: 80, wide: false, hasSubLights: false },
  { key: 'cloze', name: '完形填空', full: 15, countText: '15×1 分', cap: 75, wide: false, hasSubLights: false },
  { key: 'grammar', name: '语法填空', full: 15, countText: '10×1.5 分', cap: 90, wide: false, hasSubLights: true },
  { key: 'applied', name: '应用文', full: 15, countText: '1 篇', cap: 85, wide: false, hasSubLights: false }
];

export const GRAMMAR_SUBLIGHTS_DEF = {
  unhinted: [
    { key: 'article', label: '冠词（a / an / the）' },
    { key: 'prep', label: '介词（固定搭配）' },
    { key: 'pronoun', label: '代词（人称 / 反身 / it）' },
    { key: 'conj', label: '连词（三大从句 / 并列）' }
  ],
  hinted: [
    { key: 'predicate', label: '谓语时态语态主谓一致' },
    { key: 'nonfinite', label: '非谓语（doing / done / to do）' },
    { key: 'wordform', label: '词性转换（构词法）' },
    { key: 'comparative', label: '比较级 / 最高级' },
    { key: 'plural', label: '名词复数与所有格' }
  ]
};

export const LISTENING_2026_TIMELINE = [
  { sec: '第一节（1–5 题）', phase: '短对话 5 段 · 每段播 2 遍', detail: '每段播放 2 遍，结束后留 10 秒作答并浏览下一小题', durationSec: 360 },
  { sec: '第二节 · 第 6 段（6–7 题）', phase: '预读 10 秒（5 秒/题）→ 播 2 遍 → 作答 10 秒', detail: '2 小题 × 5 秒预读 + 长对话 2 遍 + 2 小题 × 5 秒作答', durationSec: 150 },
  { sec: '第二节 · 第 7 段（8–9 题）', phase: '预读 10 秒 → 播 2 遍 → 作答 10 秒', detail: '2 小题 × 5 秒预读 + 长对话 2 遍 + 2 小题 × 5 秒作答', durationSec: 150 },
  { sec: '第二节 · 第 8 段（10–12 题）', phase: '预读 15 秒 → 播 2 遍 → 作答 15 秒', detail: '3 小题 × 5 秒预读 + 长对话 2 遍 + 3 小题 × 5 秒作答', durationSec: 180 },
  { sec: '第二节 · 第 9 段（13–16 题）', phase: '预读 20 秒 → 播 2 遍 → 作答 20 秒', detail: '4 小题 × 5 秒预读 + 长对话 2 遍 + 4 小题 × 5 秒作答', durationSec: 180 },
  { sec: '第二节 · 第 10 段（17–20 题）', phase: '预读 20 秒 → 播 2 遍 → 作答 20 秒', detail: '4 小题 × 5 秒预读 + 独白 2 遍 + 4 小题 × 5 秒作答', durationSec: 180 }
];

function slotKeyOfQuestionType(qt = '') {
  const s = String(qt || '');
  if (/七选五/.test(s)) return 'sevenFive';
  if (/完形/.test(s)) return 'cloze';
  if (/语法填空/.test(s)) return 'grammar';
  if (/读后续写/.test(s)) return 'continuation';
  if (/应用文|作文|写作/.test(s)) return 'applied';
  if (/阅读/.test(s)) return 'reading';
  return null;
}

const one = (db, sql, ...args) => (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)).first();
const all = async (db, sql, ...args) => ((await (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)).all()).results || []);
const tableExists = async (db, name) => Boolean(await one(db, "SELECT 1 ok FROM sqlite_schema WHERE type='table' AND name=?", name));

async function verifyStudentEnglishAccess(db, actor) {
  const sid = actor?.studentId;
  if (!sid || actor.role !== 'student' || !actor.sessionAccount || !actor.accountId) fail(403);
  const ok = await one(db, `
    SELECT 1 ok FROM users u
    JOIN cp_rollout r ON r.student_id = u.student_id AND r.desk = 1
    JOIN cp_subject s ON s.student_id = u.student_id AND s.subject = 'en'
    WHERE u.student_id = ?1 AND u.id = ?2 AND u.role = 'student' AND u.status = 'active'
  `, sid, actor.accountId);
  if (!ok) fail(403);
  return sid;
}

function parseInflectionCards(rows) {
  const drills = [];
  for (const r of rows) {
    const back = String(r.back || '');
    const lines = back.split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\d+\.\s*([a-zA-Z][a-zA-Z\s'-]{1,28})\s+(adj\.|n\.|v\.|vt\.|vi\.|adv\.)\s*([^→]+?)→\s*([a-zA-Z][a-zA-Z'-]{1,28})\s+(adj\.|n\.|v\.|vt\.|vi\.|adv\.)\s*(.*)$/);
      if (m && m[1].trim().toLowerCase() !== m[4].trim().toLowerCase()) {
        const base = m[1].trim();
        const basePos = m[2].trim();
        const baseMean = m[3].trim().slice(0, 30);
        const derived = m[4].trim();
        const dPos = m[5].trim();
        const dMean = m[6].split('→')[0].trim().slice(0, 30);
        drills.push({
          id: `${r.item_id}_${drills.length}`,
          prompt: `将 ${base}（${basePos} ${baseMean}）变为 ${dPos}（${dMean || '对应词性'}）`,
          answer: derived,
          rule: `${r.volume || '高频词汇'} · 词性转换`,
          sourceCardSeq: r.sequence
        });
        if (drills.length >= 6) return drills;
      }
    }
  }
  return drills;
}

function parseVocabRecognize(cards, vocabFromPassages) {
  const items = [];
  const seen = new Set();
  for (const v of vocabFromPassages) {
    const w = String(v.word || '').trim();
    const mean = String(v.polysemyAndPos || v.meaning || '').replace(/（[^）]*）/g, '').trim().slice(0, 28);
    if (!w || !mean || seen.has(w.toLowerCase()) || !/^[a-zA-Z][a-zA-Z\s'-]{1,26}$/.test(w)) continue;
    seen.add(w.toLowerCase());
    items.push({
      word: w,
      correct: mean,
      note: v.textbookRef || '真题高频词',
      grace: w.length >= 10 || /；|一词多义/.test(mean),
      sourceQId: v.sourceQId || ''
    });
    if (items.length >= 16) break;
  }
  if (items.length < 8) {
    for (const r of cards) {
      for (const line of String(r.back || '').split(/\r?\n/)) {
        const m = line.match(/^\d+\.\s*([a-zA-Z][a-zA-Z'-]{1,24})\s+(?:adj|n|v|vt|vi|adv|prep|conj)\.\s*(?:&\s*(?:vi|vt|n)\.\s*)?([^\n→]{2,26})/);
        if (!m) continue;
        const w = m[1].trim();
        const mean = m[2].trim().slice(0, 24);
        if (seen.has(w.toLowerCase())) continue;
        seen.add(w.toLowerCase());
        items.push({
          word: w,
          correct: mean,
          note: r.volume || '必修核心词',
          grace: w.length >= 10,
          sourceQId: ''
        });
        if (items.length >= 16) break;
      }
      if (items.length >= 16) break;
    }
  }
  return items;
}

export async function readEnglishCockpit(db, actor, now = Date.now()) {
  const sid = await verifyStudentEnglishAccess(db, actor);
  const day = shanghaiDay(now);

  const [
    planCfg,
    subjectPlans,
    hasRadPool,
    hasSchoolScores,
    hasMockAttempts,
    hasWrongBook,
    bankRows,
    cardCountRow,
    learnedCountRow,
    vocabCards,
    inflectCards,
    weeklyExams,
    gaokaoAttempts,
    mistakesRows,
    tasksRows,
    planItemsRows,
    logStats
  ] = await Promise.all([
    one(db, 'SELECT goal_total goalTotal, budget, rest_iso restIso FROM cockpit_plan WHERE student_id=?', sid),
    all(db, 'SELECT subject, target_score targetScore FROM user_subject_plans WHERE user_id=?', sid),
    tableExists(db, 'user_en_radiation_pool'),
    tableExists(db, 'school_exam_scores'),
    tableExists(db, 'art_mock_attempts'),
    tableExists(db, 'art_wrong_book'),
    all(db, `
      SELECT q_id, manual_node_id, question_type, paper_year, paper_region, stem_text, en_study_json
      FROM question_bank
      WHERE stage='senior' AND subject_key='en'
        AND review_status IN ('approved','verified')
        AND COALESCE(manual_node_id,'') NOT LIKE 'senior_en_c26%'
        AND question_type NOT LIKE '%听力%'
      ORDER BY paper_year DESC, q_id
    `),
    one(db, "SELECT count(*) cnt FROM art_100d_items WHERE subject_key='en'"),
    one(db, "SELECT count(*) cnt FROM art_study_marks WHERE student_id=? AND course='100d' AND subject_key='en'", sid),
    all(db, `
      SELECT item_id, sequence, day_index, volume, teacher_recite_content back
      FROM art_100d_items
      WHERE subject_key='en' AND teacher_recite_content LIKE '%I、写作词汇%'
      ORDER BY sequence LIMIT 10
    `),
    all(db, `
      SELECT item_id, sequence, day_index, volume, teacher_recite_content back
      FROM art_100d_items
      WHERE subject_key='en' AND teacher_recite_content LIKE '%II、语法词汇知其变%'
      ORDER BY sequence LIMIT 10
    `),
    all(db, `
      SELECT exam_id id, week_index week, opens_on day, status, practice,
        CASE WHEN status='graded' THEN json_extract(result_json,'$.points') END score,
        CASE WHEN status='graded' THEN json_extract(result_json,'$.total') END maximum
      FROM art_weekly_exams
      WHERE student_id=? AND subject_key='en' AND status IN ('graded','awaiting_review','active','submitted')
      ORDER BY opens_on DESC LIMIT 12
    `, sid),
    all(db, `
      SELECT attempt_id id, week_index week, opens_on day, status, title,
        CASE WHEN status='graded' THEN score END score, total_points maximum
      FROM art_gaokao_weekly_attempts
      WHERE student_id=? AND subject_key='en' AND status<>'abandoned'
      ORDER BY opens_on DESC LIMIT 12
    `, sid),
    all(db, `
      SELECT id, kind, source, slot place, last_on day, streak, occurrences, pending_answer IS NOT NULL checking
      FROM art_mistakes
      WHERE student_id=? AND subject='en'
      ORDER BY last_on DESC, id LIMIT 40
    `, sid),
    all(db, `
      SELECT t.task_id id, t.title, t.slot_id slot, t.track, t.qty, t.minutes, t.day, t.due_at due,
        u.role author, v.first_at submitted, v.latest_grade grade
      FROM cockpit_task t
      JOIN cockpit_v_daily v ON v.task_id=t.task_id AND v.student_id=t.student_id
      LEFT JOIN users u ON u.id=t.created_by
      WHERE t.student_id=? AND t.subject='en' AND t.state='released' AND t.day<=?
      ORDER BY v.first_at IS NOT NULL, t.day DESC LIMIT 30
    `, sid, day),
    all(db, `
      SELECT day, step, suggested, segments, refs
      FROM cp_plan_item
      WHERE student_id=? AND subject='en' AND day=? AND paused=0
      ORDER BY step
    `, sid, day),
    all(db, `
      SELECT count(*) total, sum(case when is_correct=1 then 1 else 0 end) correct
      FROM user_question_logs
      WHERE user_id=? AND subject='en' AND practice_mode='online' AND is_correct IS NOT NULL
    `, sid)
  ]);

  const [schoolScores, mockAttempts, radPool, wrongBookRows] = await Promise.all([
    hasSchoolScores ? all(db, `
      SELECT score_id id, exam_name title, exam_date day, score_obtained score, max_score maximum
      FROM school_exam_scores WHERE student_id=? AND subject_key='en' ORDER BY exam_date DESC LIMIT 10
    `, sid) : Promise.resolve([]),
    hasMockAttempts ? all(db, `
      SELECT attempt_id id, substr(coalesce(graded_at,submitted_at,started_at),1,10) day, status,
        json_extract(paper_json,'$.title') title,
        CASE WHEN status='graded' THEN score END score, total_points maximum
      FROM art_mock_attempts WHERE student_id=? AND json_extract(paper_json,'$.subject')='en'
        AND status IN ('active','submitted','graded','awaiting_review')
      ORDER BY day DESC LIMIT 10
    `, sid) : Promise.resolve([]),
    hasRadPool ? all(db, `
      SELECT word, topic_label topicLabel, meaning, collocation, source_qid sourceQId, created_at createdAt
      FROM user_en_radiation_pool WHERE student_id=? ORDER BY created_at DESC LIMIT 80
    `, sid) : Promise.resolve([]),
    hasWrongBook ? all(db, `
      SELECT wrong_id id, last_wrong_date day, wrong_count occurrences, pass_streak streak
      FROM art_wrong_book w
      WHERE w.subject_key='en' AND w.profile_id IN (SELECT profile_id FROM art_student_profiles WHERE student_id=? AND is_demo=0)
      ORDER BY last_wrong_date DESC LIMIT 30
    `, sid) : Promise.resolve([])
  ]);

  // Map approved passages to 6 written/reading slots with full 5-dim/6-dim analysis preserved.
  const slotCounts = Object.fromEntries(EN_SLOTS_DEF.map(s => [s.key, 0]));
  const slotSamples = Object.fromEntries(EN_SLOTS_DEF.map(s => [s.key, []]));
  const vocabFromPassages = [];
  const paperSet = new Set();
  let unlabeledRowCount = 0;

  for (const r of bankRows) {
    if (r.paper_year && r.paper_region) paperSet.add(`${r.paper_year}-${r.paper_region}`);
    else unlabeledRowCount += 1;
    const key = slotKeyOfQuestionType(r.question_type);
    if (!key) continue;
    slotCounts[key] += 1;
    if (slotSamples[key].length < 2 && r.en_study_json && r.en_study_json.length > 30) {
      const parsed = parseJson(r.en_study_json, null);
      if (parsed) {
        const digest = buildEnglishPracticalDigest(parsed, r);
        if (digest) {
          slotSamples[key].push({
            qId: r.q_id,
            title: digest.title || `${r.paper_year || ''} ${r.paper_region || ''} · ${r.question_type}`.trim(),
            year: r.paper_year || '',
            region: r.paper_region || '',
            questionType: r.question_type || '',
            topicLabel: digest.topicLabel || '',
            topicSummary: digest.topicSummary || '',
            sentences: (digest.sentences || []).slice(0, 6),
            vocabNetwork: (digest.vocabNetwork || []).slice(0, 8),
            thematicRadiation: digest.thematicRadiation || null,
            syntaxDissections: (digest.syntaxDissections || []).slice(0, 3),
            questionAnalyses: (digest.questionAnalyses || []).slice(0, 6),
            modelEssay: digest.modelEssay || null
          });
          for (const v of (digest.vocabNetwork || []).slice(0, 4)) {
            vocabFromPassages.push({ ...v, sourceQId: r.q_id });
          }
        }
      }
    }
  }

  // Real graded exam history (never invent fake scores).
  const exams = [
    ...weeklyExams.map(x => ({ ...x, type: 'weekly', title: `第 ${x.week} 周 · ${x.practice ? '随练' : '正式周测'}` })),
    ...gaokaoAttempts.map(x => ({ ...x, type: 'gaokao', title: x.title || `第 ${x.week} 周高考周测` })),
    ...mockAttempts.map(x => ({ ...x, type: 'mock', title: x.title || '英语摸底/模考' })),
    ...schoolScores.map(x => ({ ...x, type: 'school', status: 'graded', title: x.title || '校内考试' }))
  ].sort((a, b) => String(b.day || '').localeCompare(String(a.day || '')));

  const gradedExams = exams.filter(e => e.status === 'graded' && Number.isFinite(e.score) && e.maximum > 0);
  const latestGraded = gradedExams[0] || null;
  const scaledLatest = latestGraded ? Math.round((latestGraded.score / latestGraded.maximum) * 1500) / 10 : null;

  // Goals & honest target reconciliation.
  const enGoal = subjectPlans.find(s => s.subject === 'en')?.targetScore ?? null;
  const allGoalTotal = planCfg?.goalTotal ?? null;
  const enrolledTargetSum = subjectPlans.length ? Math.round(subjectPlans.reduce((n, s) => n + (Number(s.targetScore) || 0), 0) * 10) / 10 : null;

  const totalCards = cardCountRow?.cnt || 0;
  const learnedCards = learnedCountRow?.cnt || 0;
  const vocabRecognize = parseVocabRecognize(vocabCards, vocabFromPassages);
  const grammarInflections = parseInflectionCards(inflectCards);

  const onlineTotal = logStats[0]?.total || 0;
  const onlineCorrect = logStats[0]?.correct || 0;

  return {
    day,
    subject: 'en',
    placed: latestGraded !== null,
    measured: scaledLatest,
    latestExam: latestGraded ? { title: latestGraded.title, day: latestGraded.day, score: latestGraded.score, maximum: latestGraded.maximum } : null,
    stable: latestGraded ? null : null,
    onlineAccuracy: onlineTotal > 0 ? Math.round((onlineCorrect / onlineTotal) * 100) : null,
    onlineTotal,
    goals: {
      all: allGoalTotal,
      en: enGoal,
      combinedSum: enrolledTargetSum,
      mismatch: Number.isFinite(allGoalTotal) && Number.isFinite(enrolledTargetSum) && allGoalTotal !== enrolledTargetSum
    },
    slots: EN_SLOTS_DEF.map(s => ({
      ...s,
      stockCount: s.key === 'listening' ? 0 : slotCounts[s.key],
      audioAvailable: s.key === 'listening' ? false : null,
      samples: slotSamples[s.key] || [],
      rate: null,
      stablePts: null
    })),
    grammarSubLights: GRAMMAR_SUBLIGHTS_DEF,
    paperCount: paperSet.size,
    namedPaperCount: paperSet.size,
    unlabeledRowCount,
    totalBankRows: bankRows.length,
    vocab: {
      totalCards,
      learnedCards,
      recognizeItems: vocabRecognize,
      inflectionDrills: grammarInflections,
      stockNote: grammarInflections.length ? '' : '当前题库暂无可解析的词性变形卡，已留空并保留背诵卡入口。'
    },
    fuelWeightsDefault: { a1: 65, a2: 0, b1: 15, b2: 20 },
    wordbook: radPool,
    wordbookCloudMode: hasRadPool ? 'radiation_pool' : 'local_only',
    tasks: {
      teacher: tasksRows.filter(t => t.track === 'teacher' && t.author === 'teacher'),
      custom: tasksRows.filter(t => !(t.track === 'teacher' && t.author === 'teacher')),
      planToday: planItemsRows
    },
    mistakes: [
      ...mistakesRows.map(m => ({ ...m, origin: 'art_mistakes' })),
      ...wrongBookRows.map(w => ({ ...w, origin: 'art_wrong_book' }))
    ],
    exams,
    listening: {
      audioAvailable: false,
      note: '听力真题音频暂未上线，当前提供 2026 新规 20 分钟时间轴参考与精听步骤。',
      timeline: LISTENING_2026_TIMELINE
    },
    capabilities: {
      photoArchive: canArchiveForStudent(actor),
      photoUrl: '/exam-photo-diagnosis?track=art#diagnosis',
      selfReportTableReady: false,
      aiGradingEnabled: false,
      wordbookSyncReady: hasRadPool
    }
  };
}

export async function saveEnglishWord(db, actor, body) {
  const sid = await verifyStudentEnglishAccess(db, actor);
  const word = String(body?.word || '').trim().slice(0, 80);
  if (!word) fail(422, 'MISSING_WORD');
  if (!await tableExists(db, 'user_en_radiation_pool')) {
    return { saved: false, localOnly: true, word, reason: 'TABLE_MISSING' };
  }
  const meaning = String(body?.meaning || '').trim().slice(0, 240);
  const collocation = String(body?.collocation || '').trim().slice(0, 240);
  const topicLabel = String(body?.topicLabel || body?.slotName || '').trim().slice(0, 80);
  const sourceQId = String(body?.sourceQId || '').trim().slice(0, 80);
  await db.prepare(`
    INSERT INTO user_en_radiation_pool (student_id, word, topic_label, meaning, collocation, source_qid)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_id, word) DO UPDATE SET
      topic_label = excluded.topic_label,
      meaning = excluded.meaning,
      collocation = excluded.collocation,
      source_qid = excluded.source_qid
  `).bind(sid, word, topicLabel, meaning, collocation, sourceQId).run();
  return { saved: true, cloud: true, word };
}
