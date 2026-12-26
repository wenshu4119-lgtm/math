import { addDaysIso } from '../art-sprint-engine.mjs';
import { hasStandardAnswer, isOpenEndedRubric } from './art-120d-core.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';
import { readArt120dDetails } from './art-120d-explanations.mjs';
import { autoGrade, needsSelfScore, wrongQuestionForReview } from './art-mock-data.mjs';
import { gaokaoWeeklyWrongQuestion } from './art-gaokao-weekly-review.mjs';
import { foundationQuestion, publicQuestion, recitationQuestion } from './art-weekly-exams.mjs';
import { recomputeQbankNodeProgress } from '../qbank-practice.mjs';

export const MISTAKE_SOURCES = ['recitation', 'practice', 'weekly', 'handout'];
export const MISTAKE_SOURCE_LABELS = {
  recitation: '背诵错卡',
  practice: '基础训练错题',
  weekly: '周考错题',
  handout: '讲义/手写/回填错题'
};
export const MISTAKE_KIND_LABELS = {
  '100d': '背诵卡',
  classic: '古诗文过关',
  '120d': '基础训练',
  variant: '同考点加练',
  weekly: '每周周考',
  gaokao: '全科周考',
  handout: '数学精品讲义',
  mock: '真题/手写模考',
  backfill: '回填/靶向错题',
  qbank: '考点过关'
};

const ALIAS = { physics: 'phys', chemistry: 'chem', biology: 'bio' };
const alias = k => ALIAS[k] || k;
const fail = (message, status = 409) => { throw Object.assign(new Error(message), { status }); };
const all = async s => (await s.all()).results || [];
const parse = (raw, fallback) => {
  if (raw && typeof raw === 'object') return raw;
  try { return JSON.parse(raw) ?? fallback; } catch { return fallback; }
};
const missingTable = error => /no such table|no such column/i.test(String(error?.message || ''));

function shanghaiDay(value, fallback) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return fallback;
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
}

async function ensurePapersTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS art_mistake_papers (
    paper_id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    mode TEXT NOT NULL CHECK(mode IN ('selected','filtered','single','retry')),
    filters_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(filters_json)),
    items_json TEXT NOT NULL CHECK(json_valid(items_json)),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','submitted')),
    created_on TEXT NOT NULL,
    submitted_on TEXT,
    submitted_at TEXT,
    score INTEGER,
    total INTEGER NOT NULL DEFAULT 0,
    result_json TEXT CHECK(result_json IS NULL OR json_valid(result_json)),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`).run();
}

export async function syncFourthSourceMistakes(db, env, studentId, allowedSubjects, today) {
  const allowed = new Set((allowedSubjects || []).map(alias));
  const inserted = [];
  const priorCounts = [];

  if (env?.SENIOR_MATH_HANDOUT_DB && allowed.has('math')) {
    try {
      const hdb = env.SENIOR_MATH_HANDOUT_DB;
      const run = await hdb.prepare(`SELECT id FROM senior_math_handout_runs
        WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT 1`).first();
      if (run?.id) {
        const rows = await all(hdb.prepare(`SELECT p.question_id, p.last_attempt_at, d.ordinal AS doc_ordinal, q.ordinal
          FROM senior_math_handout_student_progress p
          JOIN senior_math_handout_questions q ON q.run_id=p.run_id AND q.id=p.question_id
          LEFT JOIN senior_math_handout_documents d ON d.run_id=q.run_id AND d.id=q.document_id
          WHERE p.run_id=? AND p.student_id=? AND p.last_correct=0`).bind(run.id, studentId));
        for (const r of rows) {
          inserted.push(['handout', 'math', r.question_id, `${run.id}:${r.last_attempt_at}`,
            shanghaiDay(r.last_attempt_at, today), Number(r.doc_ordinal || r.ordinal || 0)]);
        }
      }
    } catch (error) {
      if (!missingTable(error)) throw error;
    }
  }

  try {
    const mocks = await all(db.prepare(`SELECT student_id, subject_key, wrong_key, attempt_id, graded_at, score,
        CAST(json_extract(question_json,'$.points') AS REAL) AS pts
      FROM art_mock_wrong_questions WHERE student_id=?`).bind(studentId));
    for (const r of mocks) {
      const subject = alias(r.subject_key);
      if (!allowed.has(subject)) continue;
      if (r.pts != null && !(Number(r.score) < Number(r.pts))) continue;
      inserted.push(['mock', subject, r.wrong_key, r.attempt_id, shanghaiDay(r.graded_at, today), 0]);
    }
  } catch (error) {
    if (!missingTable(error)) throw error;
  }

  try {
    const backfills = await all(db.prepare(`SELECT w.wrong_id, w.q_id, w.subject_key, w.wrong_count, w.last_wrong_date, w.source_task_id
      FROM art_wrong_book w
      JOIN art_student_profiles p ON p.profile_id=w.profile_id
      WHERE p.student_id=? AND p.is_demo=0 AND w.status<>'cleared'
        AND w.q_id NOT LIKE 'jkj:%' AND w.q_id NOT LIKE 'gwk:%'`).bind(studentId));
    for (const r of backfills) {
      const subject = alias(r.subject_key);
      if (!allowed.has(subject)) continue;
      if (r.wrong_count > 1) priorCounts.push([subject,r.q_id,r.wrong_count]);
      inserted.push(['backfill', subject, r.q_id,
        `${r.source_task_id || r.wrong_id}:${r.wrong_count || 1}`,
        shanghaiDay(r.last_wrong_date, today), 0]);
    }
  } catch (error) {
    if (!missingTable(error)) throw error;
  }

  try {
    const qbankWrongs = await all(db.prepare(`WITH ranked AS (
        SELECT id, question_id, subject, submission_id, created_at, is_correct,
          ROW_NUMBER() OVER (PARTITION BY question_id ORDER BY created_at DESC, rowid DESC) rn
        FROM user_question_logs WHERE user_id=?
      )
      SELECT id, question_id, subject, submission_id, created_at
      FROM ranked WHERE rn=1 AND is_correct=0`).bind(studentId));
    for (const r of qbankWrongs) {
      const subject = alias(r.subject);
      if (!allowed.has(subject)) continue;
      inserted.push(['qbank', subject, r.question_id, r.submission_id || r.id, shanghaiDay(r.created_at, today), 0]);
    }
  } catch (error) {
    if (!missingTable(error)) throw error;
  }

  if (inserted.length) {
    await db.batch(inserted.map(([kind, subject, item, attempt, day, slot]) =>
      db.prepare('INSERT INTO art_mistake_events VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING')
        .bind(studentId, kind, subject, item, attempt, day, slot)
    ));
  }
  // One imported record may already represent several errors. Refreshes must not add them again.
  if (priorCounts.length) await db.batch(priorCounts.map(([subject,item,count]) =>
    db.prepare(`UPDATE art_mistakes SET occurrences=? WHERE student_id=? AND kind='backfill'
      AND subject=? AND item=? AND occurrences<?`).bind(count,studentId,subject,item,count)));
  await db.prepare(`UPDATE art_mistakes SET source='handout'
    WHERE student_id=? AND kind IN ('handout','mock','backfill','qbank') AND source<>'handout'`)
    .bind(studentId).run().catch(error => { if (!missingTable(error)) throw error; });
}

function renderHandoutRuns(runs, runId, questionId, view = 'student') {
  const images = [];
  const parts = [];
  const walk = list => {
    if (!Array.isArray(list)) return;
    for (const run of list) {
      if (!run) continue;
      if (run.type === 'text' && typeof run.text === 'string') parts.push(run.text);
      else if (run.type === 'latex' && typeof run.latex === 'string') {
        parts.push(run.display ? `$$${run.latex}$$` : `$${run.latex}$`);
      } else if (run.type === 'break') parts.push('\n');
      else if ((run.type === 'table' || run.kind === 'table') && Array.isArray(run.rows)) {
        for (const row of run.rows) {
          if (!Array.isArray(row)) continue;
          const cells = row.map(cell => {
            const sub = renderHandoutRuns(cell?.runs ?? cell?.content, runId, questionId, view);
            images.push(...sub.images);
            return sub.text.trim();
          });
          parts.push('\n' + cells.join(' | '));
        }
        parts.push('\n');
      } else if (run.type === 'image' && run.assetId) {
        const qs = new URLSearchParams({ runId, questionId });
        if (view === 'teacher') qs.set('view', 'teacher');
        images.push(`/api/student/senior-math-jingjiang/assets/${encodeURIComponent(run.assetId)}?${qs}`);
        parts.push('（见附图）');
      }
    }
  };
  walk(runs);
  return { text: parts.join('').replace(/\n{3,}/g, '\n\n').trim(), images };
}

function handoutAnswerText(raw) {
  const value = parse(raw, raw);
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) {
    return value.map(part => {
      if (typeof part === 'string') return part.trim();
      if (part?.type === 'latex' && part.latex) return part.latex.trim();
      if (part?.type === 'text' && part.text) return part.text.trim();
      if (part?.answer != null) return String(part.answer).trim();
      return '';
    }).filter(Boolean);
  }
  if (value && typeof value === 'object' && value.answer != null) return String(value.answer).trim();
  return '';
}

function extractCorePoints({ detail, bankRow, teacherContent, analysis, nodeTitle }) {
  const points = [];
  if (detail?.hook_line) points.push(detail.hook_line);
  if (detail?.formula_or_model) points.push(detail.formula_or_model);
  if (Array.isArray(detail?.prerequisite_basics)) {
    for (const p of detail.prerequisite_basics) if (p) points.push(`前置基础：${p}`);
  }
  if (bankRow) {
    for (const col of ['math_study_json', 'politics_study_json', 'hist_study_json', 'cn_study_json', 'en_study_json']) {
      const obj = parse(bankRow[col], null);
      if (!obj || typeof obj !== 'object') continue;
      for (const k of ['hook_line', 'core_method', 'model_name', 'key_formula', 'formula_or_model', 'one_line_summary', 'core_points']) {
        const val = obj[k];
        if (typeof val === 'string' && val.trim()) points.push(val.trim());
        else if (Array.isArray(val)) for (const v of val) if (typeof v === 'string' && v.trim()) points.push(v.trim());
      }
    }
  }
  if (!points.length && teacherContent && teacherContent.length <= 220) points.push(teacherContent);
  if (!points.length && nodeTitle) points.push(`核心考点：${nodeTitle}`);
  if (!points.length && analysis) points.push(analysis.slice(0, 140));
  return [...new Set(points.filter(Boolean))].slice(0, 6);
}

async function resolveNodeTitle(db, nodeId, fallbackTitle = '') {
  if (fallbackTitle) return fallbackTitle;
  if (!nodeId) return '';
  try {
    const node = await db.prepare('SELECT title FROM manual_nodes WHERE node_id=?').bind(nodeId).first();
    return node?.title || '';
  } catch (error) {
    if (missingTable(error)) return '';
    throw error;
  }
}

export async function loadMistakeQuestion(db, env, r, { staff = false } = {}) {
  let q = null;
  let nodeId = '';
  let nodeTitle = '';
  let detailAnalysis = null;
  let detailLinks = null;
  let explanationPanels = [];
  let solutionImages = [];
  let teacherNote = '';
  let bankRow = null;

  if (r.kind === 'classic') {
    const row = await db.prepare(`SELECT a.level, u.title, u.manual_node_id, u.payload_json
      FROM art_classic_assignments a
      JOIN art_classic_units u USING(unit_id, revision)
      WHERE a.student_id=? AND a.assignment_id=? AND a.unit_id=?`)
      .bind(r.student_id, r.attempt, r.item).first();
    if (!row) fail('无法读取古诗文单元。', 404);
    const u = parse(row.payload_json, {});
    const advanced = row.level === 'advanced' && Array.isArray(u.advanced);
    const expected = advanced ? [...(u.answers || []), String.fromCharCode(65 + Number(u.advanced[2]))] : (u.answers || []);
    nodeId = row.manual_node_id || '';
    nodeTitle = row.title || '古诗文过关';
    q = {
      stem: (u.prompt || '') + (advanced ? '\n最后一空请填写选项字母。' + u.advanced[0] : ''),
      options: advanced ? (u.advanced[1] || []).map((v, i) => String.fromCharCode(65 + i) + '. ' + v) : [],
      expected,
      analysis: u.explanation || u.note || '',
      gradingMode: 'cloze',
      blankCount: expected.length
    };
  } else if (r.kind === 'variant') {
    const row = await db.prepare(`SELECT j.value question FROM art_daily_variants a, json_each(a.snapshot_json,'$.items') j
      WHERE a.student_id=? AND a.attempt_id=? AND j.value->>'$.id'=?`).bind(r.student_id, r.attempt, r.item).first();
    if (!row) fail('无法读取加练题。', 404);
    q = parse(row.question, {});
    nodeId = q.nodeId || q.manualNodeId || '';
    nodeTitle = q.nodeTitle || q.module || '同考点加练';
  } else if (r.kind === 'weekly') {
    const row = await db.prepare(`SELECT j.value question FROM art_weekly_exams w, json_each(w.question_snapshot_json) j
      WHERE w.student_id=? AND w.exam_id=? AND j.value->>'$.id'=?`).bind(r.student_id, r.attempt, r.item).first();
    if (!row) fail('未能读取原卷，请联系老师。', 404);
    q = parse(row.question, {});
    nodeId = q.nodeId || '';
    nodeTitle = q.module || '';
    q.images = Array.isArray(q.images) ? publicQuestion({ exam_id: r.attempt }, q, staff).images : [];
    if (Array.isArray(q.solutionImages)) {
      solutionImages = q.solutionImages.map((_, index) => '/api/v1/art-weekly/images?' + new URLSearchParams({
        attemptId: r.attempt, itemId: q.id, index: String(index), role: 'solution'
      }));
    }
    if (q.sourceType === '120d') {
      const details = await readArt120dDetails(db, [r.item]).catch(() => null);
      const cached = details?.get(r.item);
      if (cached?.detail) detailAnalysis = cached.detail;
      if (cached?.links) detailLinks = cached.links;
    }
  } else if (r.kind === 'gaokao') {
    let row = await db.prepare(`SELECT a.student_id, a.attempt_id, a.subject_key, j.value AS question_json
      FROM art_gaokao_weekly_attempts a, json_each(a.paper_json,'$.questions') j
      WHERE a.status='graded' AND a.student_id=? AND a.attempt_id=? AND j.value->>'$.id'=?`)
      .bind(r.student_id, r.attempt, r.item).first();
    if (!row) {
      row = await db.prepare(`SELECT student_id, attempt_id, subject_key, question_json
        FROM art_gaokao_weekly_wrongs WHERE student_id=? AND attempt_id=? AND question_id=?`)
        .bind(r.student_id, r.attempt, r.item).first().catch(() => null);
    }
    if (!row) fail('请先完成全科周考并核分。', 409);
    const item = gaokaoWeeklyWrongQuestion(row, { staff });
    nodeId = item.nodeIds?.[0] || '';
    nodeTitle = item.section || '全科周考';
    solutionImages = item.solutionImages || [];
    q = {
      original: item,
      stem: item.stem,
      options: Array.isArray(item.choices) ? item.choices : Object.entries(item.choices || {}).map(([key, text]) => ({ key, text })),
      images: item.images || [],
      expected: item.answer,
      analysis: item.explanation || '',
      gradingMode: needsSelfScore(item) ? 'rubric' : item.kind === 'fill' ? 'fill' : 'choice',
      multipleChoice: item.kind === 'multiple'
    };
  } else if (r.kind === 'mock') {
    const row = await db.prepare(`SELECT * FROM art_mock_wrong_questions
      WHERE student_id=? AND wrong_key=? ORDER BY graded_at DESC, attempt_id DESC LIMIT 1`)
      .bind(r.student_id, r.item).first().catch(() => null);
    if (!row) fail('未找到对应模考错题。', 404);
    const item = wrongQuestionForReview(row);
    nodeId = item.nodeIds?.[0] || '';
    nodeTitle = item.section || `第 ${item.number || ''} 题`;
    solutionImages = item.solutionImages || [];
    q = {
      original: item,
      stem: item.stem,
      options: Array.isArray(item.choices) ? item.choices : [],
      images: item.images || [],
      expected: item.answer,
      analysis: item.explanation || '',
      gradingMode: needsSelfScore(item) ? 'rubric' : item.kind === 'fill' ? 'fill' : 'choice',
      multipleChoice: item.kind === 'multiple'
    };
  } else if (r.kind === 'handout') {
    if (!env?.SENIOR_MATH_HANDOUT_DB) fail('讲义题库暂不可用。', 503);
    const row = await env.SENIOR_MATH_HANDOUT_DB.prepare(`SELECT q.*, d.title AS doc_title, d.chapter
      FROM senior_math_handout_student_questions q
      LEFT JOIN senior_math_handout_documents d ON d.run_id=q.run_id AND d.id=q.document_id
      WHERE q.id=? ORDER BY q.run_id DESC LIMIT 1`).bind(r.item).first();
    if (!row) fail('未找到对应讲义题目。', 404);
    const stemRes = renderHandoutRuns(parse(row.stem_json, []), row.run_id, row.id, 'student');
    const rawOpts = parse(row.options_json, []);
    const optImgs = [];
    const options = rawOpts.map(opt => {
      const rendered = renderHandoutRuns(opt.runs, row.run_id, row.id, 'student');
      optImgs.push(...rendered.images);
      return `${opt.label || ''}. ${rendered.text}`.trim();
    });
    const rawExp = parse(row.explanation_json, []);
    explanationPanels = rawExp.map(panel => {
      const rendered = renderHandoutRuns(panel.runs, row.run_id, row.id, 'teacher');
      solutionImages.push(...rendered.images);
      return { title: String(panel.title || '参考解析'), text: rendered.text };
    }).filter(p => p.text || solutionImages.length);
    const expText = explanationPanels.map(p => (p.title ? `【${p.title}】\n` : '') + p.text).join('\n\n');
    const ans = handoutAnswerText(row.answer_json);
    const type = String(row.type || '');
    const isMulti = /multi|多选|多项/i.test(type);
    const isChoice = options.length > 0 && !/solution|proof|subjective|解答|证明/i.test(type);
    const isFill = !isChoice && /fill|blank|填空/i.test(type);
    nodeTitle = row.chapter || row.doc_title || '高中数学精品讲义';
    q = {
      stem: stemRes.text || row.doc_title || '见题图',
      images: [...stemRes.images, ...optImgs],
      options,
      expected: Array.isArray(ans) && ans.length > 1 && isFill ? ans : Array.isArray(ans) ? ans.join(isChoice ? '' : '；') : ans,
      analysis: expText,
      gradingMode: isChoice ? 'choice' : isFill ? (Array.isArray(ans) && ans.length > 1 ? 'cloze' : 'fill') : 'rubric',
      blankCount: Array.isArray(ans) && ans.length > 1 && isFill ? ans.length : 0,
      multipleChoice: isMulti
    };
  } else if (r.kind === 'backfill' || r.kind === 'qbank') {
    bankRow = await db.prepare('SELECT * FROM question_bank WHERE q_id=?').bind(r.item).first().catch(() => null);
    const wbRow = r.kind === 'backfill'
      ? await db.prepare(`SELECT w.* FROM art_wrong_book w
        JOIN art_student_profiles p ON p.profile_id=w.profile_id
        WHERE p.student_id=? AND w.q_id=? ORDER BY w.updated_at DESC LIMIT 1`).bind(r.student_id, r.item).first().catch(() => null)
      : null;
    if (r.kind === 'qbank' && !bankRow) fail('未找到对应考点过关错题。', 404);
    if (!bankRow && !wbRow) fail('未找到对应回填错题。', 404);
    nodeId = bankRow?.manual_node_id || wbRow?.manual_node_id || '';
    nodeTitle = wbRow?.node_title || '';
    teacherNote = wbRow?.teacher_note || '';
    if (bankRow) {
      const options = parse(bankRow.options_json, []).map((o, i) => typeof o === 'string' ? o : `${o?.key || String.fromCharCode(65 + i)}. ${o?.text || ''}`);
      const qType = String(bankRow.question_type || '');
      const isChoice = options.length > 0 || /选择/.test(qType);
      const isFill = !isChoice && /填空/.test(qType);
      q = {
        stage: bankRow.stage || '',
        stem: bankRow.stem_text || nodeTitle || (r.kind === 'qbank' ? '考点过关错题' : '回填错题'),
        options,
        images: bankRow.image_url ? [bankRow.image_url] : [],
        expected: bankRow.answer_text || '',
        analysis: bankRow.analysis_text || '',
        gradingMode: isChoice ? 'choice' : isFill ? 'fill' : 'rubric'
      };
    } else {
      q = {
        stem: `【考点回填】${nodeTitle || r.item}${teacherNote ? '\n教师备注：' + teacherNote : ''}`,
        options: [],
        images: [],
        expected: '',
        analysis: teacherNote ? `教师备注：${teacherNote}` : '请结合考点要点写出关键思路或结论。',
        gradingMode: 'rubric'
      };
    }
  } else {
    const card = r.kind === '100d';
    const row = await db.prepare(card ? 'SELECT * FROM art_100d_items WHERE item_id=?' : 'SELECT * FROM art_120d_questions WHERE question_id=?')
      .bind(r.item).first();
    if (!row || alias(row.subject_key) !== r.subject) fail('缺少原题，请联系教务。', 404);
    q = (card ? recitationQuestion : foundationQuestion)(row, r.slot, r.last_on, () => null);
    const src = card ? {} : parse(row.source, {});
    nodeId = row.manual_node_id || row.node_id || src.manualNodeId || src.manual_node_id || src.nodeId || '';
    nodeTitle = q.module || '';
    const mapPics = pics => (pics || []).map(pic => {
      const name = String(pic?.key || pic?.url || pic).match(/([a-f0-9]{64}\.webp)$/)?.[1];
      return name ? '/api/v1/art-' + r.kind + '/images/' + name : '';
    }).filter(Boolean);
    q.images = mapPics(q.images);
    solutionImages = mapPics(q.solutionImages);
    if (!card) {
      const details = await readArt120dDetails(db, [r.item]).catch(() => null);
      const cached = details?.get(r.item);
      if (cached?.detail) detailAnalysis = cached.detail;
      if (cached?.links) detailLinks = cached.links;
    }
  }

  nodeTitle = await resolveNodeTitle(db, nodeId, nodeTitle);
  const expectedText = Array.isArray(q.expected)
    ? q.expected.join('、') || q.teacherContent || ''
    : String(q.expected ?? q.teacherContent ?? '');
  const options = Array.isArray(q.options) ? q.options : [];
  let inputType = 'fill';
  if (q.gradingMode === 'cloze' || q.blankCount > 0) inputType = 'cloze';
  else if ((q.gradingMode === 'choice' || options.length > 0) && q.gradingMode !== 'rubric') {
    const norm = expectedText.normalize('NFKC').toUpperCase().replace(/[^A-Z]/g, '');
    inputType = q.multipleChoice || norm.length > 1 ? 'multiple' : 'single';
  } else if (q.gradingMode === 'rubric') {
    inputType = 'subjective';
  }

  const corePoints = extractCorePoints({
    detail: detailAnalysis,
    bankRow,
    teacherContent: q.teacherContent,
    analysis: q.analysis,
    nodeTitle
  });

  return {
    ...q,
    inputType,
    options,
    images: (q.images || []).filter(Boolean),
    blanks: inputType === 'cloze' ? (q.blankCount || (Array.isArray(q.expected) ? q.expected.length : 1)) : 0,
    expectedText,
    stage: q.stage || '',
    nodeId,
    nodeTitle,
    detailAnalysis,
    studyAid: {
      sourceLabel: MISTAKE_SOURCE_LABELS[r.source] || '错题复盘',
      kindLabel: MISTAKE_KIND_LABELS[r.kind] || r.kind,
      nodeTitle,
      corePoints,
      detailAnalysis,
      detailLinks,
      analysis: q.analysis || '',
      explanationPanels,
      solutionImages,
      teacherNote
    }
  };
}

export function promptFromLoaded(q, { includeAid = true } = {}) {
  return {
    inputType: q.inputType,
    stem: q.stem,
    images: q.images || [],
    options: q.options || [],
    blanks: q.blanks || 0,
    rubric: q.inputType === 'subjective',
    nodeId: q.nodeId || '',
    nodeTitle: q.nodeTitle || '',
    ...(includeAid ? { studyAid: q.studyAid } : {})
  };
}

function choiceCode(value) {
  return String(value || '').normalize('NFKC').toUpperCase().replace(/[^A-Z]/g, '').split('').sort().join('');
}

export function gradeMistakePaperItem(q, rawAnswer, subject) {
  const inputType = q.inputType;
  const pending = {
    correct: null, pendingReview: true,
    submittedDisplay: (Array.isArray(rawAnswer) ? rawAnswer.join(' / ') : String(rawAnswer ?? '')).trim() || '（未作答）',
    feedback: '待老师复核'
  };
  if (isOpenEndedRubric({answer: q.expectedText, module: q.module, grading_mode:q.gradingMode, source:q.source}) ||
      (Array.isArray(q.expected) && (!q.expected.length || !q.expected.every(hasStandardAnswer)))) return pending;
  if (inputType === 'cloze') {
    const values = Array.isArray(rawAnswer) ? rawAnswer.map(v => String(v ?? '').trim()) : [String(rawAnswer ?? '').trim()];
    const expectedList = Array.isArray(q.expected) ? q.expected : [q.expected];
    if (!expectedList.every(hasStandardAnswer) || (q.blanks && q.blanks !== expectedList.length)) return pending;
    if (values.every(v => !v)) return { correct: false, submittedDisplay: '（未作答）', feedback: '未作答' };
    if (values.length !== expectedList.length || values.some(v => !v)) {
      return { correct: false, submittedDisplay: values.map(v => v || '空').join(' / '), feedback: '请补全全部填空' };
    }
    const grades = expectedList.map((key, idx) => gradeAnswerSmart(values[idx], key, {
      subject, prompt: q.stem, questionType: 'cloze', strictField: true, detailAnalysis: q.detailAnalysis
    }));
    if (grades.some(g => g.pendingReview)) return pending;
    const correct = grades.every(g => g.correct === true);
    const feedbacks = grades.flatMap((g, idx) => g.correct ? [] : [`第 ${idx + 1} 空：${g.feedback || '请核对答案'}`]);
    return {
      correct,
      submittedDisplay: values.join(' / '),
      feedback: correct ? '全部填空回答正确，已过关' : feedbacks.join('；') || '请核对参考答案'
    };
  }

  const submitted = Array.isArray(rawAnswer) ? rawAnswer.join('') : String(rawAnswer ?? '').trim();
  if (!submitted) return { correct: false, submittedDisplay: '（未作答）', feedback: '未作答' };

  if (inputType === 'single' || inputType === 'multiple') {
    const expectedChoice = choiceCode(q.expectedText);
    if (!expectedChoice) return pending;
    const normalizedChoice = submitted.normalize('NFKC').trim().toUpperCase();
    if (q.original && (q.original.kind === 'single' || q.original.kind === 'multiple')) {
      const earned = autoGrade(q.original, normalizedChoice || submitted, subject);
      const correct = earned === q.original.points;
      return {
        correct,
        submittedDisplay: normalizedChoice || submitted,
        feedback: correct ? '选项正确，已过关' : `正确答案：${q.expectedText}`
      };
    }
    const grade = gradeAnswerSmart(normalizedChoice, expectedChoice, { choice: true, maxChoice: 'Z', subject, prompt: q.stem });
    return {
      correct: grade.correct === true,
      submittedDisplay: normalizedChoice || submitted,
      feedback: grade.correct ? '选项正确，已过关' : (grade.feedback || `正确答案：${q.expectedText}`)
    };
  }

  const expectedStr = q.expectedText.trim();
  if (inputType === 'fill' && q.original && q.original.kind === 'fill' && !needsSelfScore(q.original)) {
    const earned = autoGrade(q.original, submitted, subject);
    if (earned != null) {
      const correct = earned === q.original.points;
      return {
        correct,
        submittedDisplay: submitted,
        feedback: correct ? '回答正确，已过关' : '请核对答案精度或格式'
      };
    }
  }

  const smart = gradeAnswerSmart(submitted, expectedStr, {
    subject,
    prompt: q.stem,
    questionType: inputType === 'subjective' ? 'subjective' : 'fill',
    detailAnalysis: q.detailAnalysis
  });

  if (smart.correct) {
    return { correct: true, submittedDisplay: submitted, feedback: smart.feedback || '关键内容正确，已过关' };
  }
  if (smart.pendingReview) return pending;
  return {
    correct: false,
    submittedDisplay: submitted,
    feedback: smart.feedback || '请核对参考答案与关键要点'
  };
}

export async function createMistakePaper(db, env, scope, studentId, body, today) {
  await ensurePapersTable(db);
  const mode = ['selected', 'filtered', 'single', 'retry'].includes(body?.mode) ? body.mode : 'filtered';
  const limit = Math.max(1, Math.min(30, Math.trunc(Number(body?.limit) || 10)));
  let rows = [];

  if (mode === 'selected' || mode === 'single' || mode === 'retry') {
    const ids = [...new Set((Array.isArray(body?.ids) ? body.ids : []).map(n => Math.trunc(Number(n))).filter(n => Number.isInteger(n) && n > 0))];
    if (!ids.length || ids.length > 30) fail('请选择 1 至 30 道错题组卷。', 400);
    const loaded = await all(db.prepare(`SELECT * FROM art_mistakes WHERE ${scope.sql} AND id IN (SELECT value FROM json_each(?))`)
      .bind(...scope.params, JSON.stringify(ids)));
    const byId = new Map(loaded.map(r => [r.id, r]));
    rows = ids.map(id => byId.get(id)).filter(Boolean);
    if (!rows.length) fail('未找到可组卷的错题，请刷新后重试。', 404);
  } else {
    const source = typeof body?.source === 'string' ? body.source : '';
    const subject = typeof body?.subject === 'string' ? body.subject : '';
    const state = typeof body?.state === 'string' && body.state ? body.state : 'pending';
    if (source && !MISTAKE_SOURCES.includes(source)) fail('筛选来源无效。', 400);
    const stateSql = {
      pending: 'streak<2',
      due: 'streak<2 AND pending_answer IS NULL AND max(last_on,coalesce(checked_on,\'\'))<?',
      observing: 'streak=1',
      cleared: 'streak=2',
      all: '1'
    };
    if (!Object.hasOwn(stateSql, state)) fail('筛选状态无效。', 400);
    const params = [...scope.params];
    if (state === 'due') params.push(today);
    let where = `${scope.sql} AND ${stateSql[state]}`;
    if (source) { where += ' AND source=?'; params.push(source); }
    if (subject) { where += ' AND subject=?'; params.push(subject); }
    // Priority: 1. Due cross-day observing (streak=1), 2. Due pending (streak=0),
    // 3. Same-day pending (streak=0), 4. Same-day observing (streak=1), 5. Cleared;
    // within each tier prioritize high occurrences and latest mistakes.
    rows = await all(db.prepare(`SELECT * FROM art_mistakes WHERE ${where}
      ORDER BY
        CASE
          WHEN streak=1 AND max(last_on,coalesce(checked_on,''))<? THEN 0
          WHEN streak=0 AND max(last_on,coalesce(checked_on,''))<? THEN 1
          WHEN streak=0 THEN 2
          WHEN streak=1 THEN 3
          ELSE 4
        END,
        occurrences DESC,
        last_on DESC,
        id DESC
      LIMIT ?`).bind(...params, today, today, limit));
    if (!rows.length) fail('当前筛选条件下没有可组卷的错题。', 404);
  }

  const hydrated = [];
  for (const row of rows) {
    try {
      const q = await loadMistakeQuestion(db, env, row, { staff: false });
      const lastDay = [row.last_on, row.checked_on || ''].filter(Boolean).sort().at(-1);
      const next = addDaysIso(lastDay, 1);
      hydrated.push({
        mistakeId: row.id,
        version: row.version,
        source: row.source,
        sourceLabel: MISTAKE_SOURCE_LABELS[row.source] || row.source,
        kind: row.kind,
        kindLabel: MISTAKE_KIND_LABELS[row.kind] || row.kind,
        subject: row.subject,
        slot: row.slot,
        streak: row.streak,
        occurrences: row.occurrences,
        lastOn: row.last_on,
        checkedOn: row.checked_on || null,
        next,
        crossDayDue: row.streak < 2 && today >= next,
        sameDayPassed: row.streak === 1 && row.checked_on === today,
        question: promptFromLoaded(q, { includeAid: true })
      });
    } catch (error) {
      if (mode !== 'filtered' || rows.length === 1) throw error;
    }
  }
  if (!hydrated.length) fail('所选错题原题暂无法读取，请联系老师。', 404);

  const paperId = 'mp_' + crypto.randomUUID().replaceAll('-', '').slice(0, 20);
  const filters = {
    source: body?.source || '',
    subject: body?.subject || '',
    state: body?.state || 'pending',
    limit
  };
  await db.prepare(`INSERT INTO art_mistake_papers(paper_id,student_id,mode,filters_json,items_json,status,created_on,total)
    VALUES (?,?,?,?,?,'active',?,?)`)
    .bind(paperId, studentId, mode, JSON.stringify(filters), JSON.stringify(hydrated.map(x => ({
      mistakeId: x.mistakeId, version: x.version, source: x.source, kind: x.kind, subject: x.subject, streak: x.streak
    }))), today, hydrated.length).run();

  return {
    paper: {
      paperId,
      mode,
      createdOn: today,
      total: hydrated.length,
      items: hydrated
    }
  };
}

async function syncNodeLightsAfterPaper(db, studentId, items, today, paperId = '') {
  const updates = [];
  let profileId = null;
  try {
    const profile = await db.prepare(`SELECT profile_id FROM art_student_profiles
      WHERE student_id=? AND is_demo=0 AND study_mode='full_time'
      ORDER BY updated_at DESC, created_at DESC, profile_id DESC LIMIT 1`).bind(studentId).first();
    profileId = profile?.profile_id || null;
  } catch (error) {
    if (!missingTable(error)) throw error;
  }

  for (const item of items) {
    if (item.effect === 'wrong_reset') {
      if (profileId) {
        await db.prepare(`UPDATE art_wrong_book
          SET pass_streak=0, status='stubborn', wrong_count=wrong_count+1,
              last_wrong_date=?, round1_orig_passed=0, round1_variant_passed=0, updated_at=datetime('now')
          WHERE profile_id=? AND q_id=?`).bind(today, profileId, item.itemKey).run()
          .catch(error => { if (!missingTable(error)) throw error; });
      }
      if (item.nodeId) {
        if (profileId) {
          await db.prepare(`UPDATE art_node_light_table
            SET current_light='red', need_teacher=1, cleared_at='', variant_passed=0,
                red_since_at=COALESCE(NULLIF(red_since_at,''),?),
                review_queue_status='second_review', updated_at=datetime('now')
            WHERE profile_id=? AND node_id=? AND locked_gray=0`)
            .bind(today, profileId, item.nodeId).run()
            .catch(error => { if (!missingTable(error)) throw error; });
        }
        await db.prepare(`UPDATE student_manual_progress
          SET light_status='red', is_passed=0, need_teacher=1, consecutive_wrong=consecutive_wrong+1, updated_at=datetime('now')
          WHERE student_id=? AND node_id=?`).bind(studentId, item.nodeId).run()
          .catch(error => { if (!missingTable(error)) throw error; });
        updates.push({ nodeId: item.nodeId, nodeTitle: item.nodeTitle, light: 'red' });
      }
    } else if (item.effect === 'cleared') {
      if (profileId) {
        await db.prepare(`UPDATE art_wrong_book
          SET pass_streak=2, status='cleared', updated_at=datetime('now')
          WHERE profile_id=? AND q_id=?`).bind(profileId, item.itemKey).run()
          .catch(error => { if (!missingTable(error)) throw error; });
      }
      if (item.nodeId) {
        let stillBlocked = false;
        if (profileId) {
          const stubborn = await db.prepare(`SELECT 1 FROM art_wrong_book
            WHERE profile_id=? AND manual_node_id=? AND status<>'cleared' LIMIT 1`)
            .bind(profileId, item.nodeId).first().catch(error => { if (missingTable(error)) return null; throw error; });
          stillBlocked = Boolean(stubborn);
        }
        if (!stillBlocked && !items.some(other => other.nodeId === item.nodeId && other.effect === 'wrong_reset')) {
          if (profileId) {
            await db.prepare(`UPDATE art_node_light_table
              SET current_light='green', cleared_at=?, variant_passed=1, recitation_passed=1, need_teacher=0,
                  red_since_at='', review_queue_status='cleared', strategy_tag='错题复盘消灯', updated_at=datetime('now')
              WHERE profile_id=? AND node_id=? AND locked_gray=0`)
              .bind(today, profileId, item.nodeId).run()
              .catch(error => { if (!missingTable(error)) throw error; });
          }
          await db.prepare(`UPDATE student_manual_progress
            SET light_status='green', is_passed=1, need_teacher=0, consecutive_wrong=0, updated_at=datetime('now')
            WHERE student_id=? AND node_id=?`).bind(studentId, item.nodeId).run()
            .catch(error => { if (!missingTable(error)) throw error; });
          updates.push({ nodeId: item.nodeId, nodeTitle: item.nodeTitle, light: 'green' });
        }
      }
      if (item.kind === 'qbank') {
        try {
          const qRow = await db.prepare('SELECT stage, subject_key, manual_node_id FROM question_bank WHERE q_id=?')
            .bind(item.itemKey).first().catch(() => null);
          const qStage = qRow?.stage || item.stage || 'senior';
          const qSubject = qRow?.subject_key || item.subject;
          const qNodeId = qRow?.manual_node_id || item.nodeId || '';
          const subId = paperId ? `mp:${paperId}` : `mp:${today}:${item.mistakeId}`;
          await db.prepare(`INSERT INTO user_question_logs
            (id, user_id, question_id, node_id, stage, subject, practice_mode, is_correct, created_at, submission_id, grading_method)
            SELECT ?, ?, ?, ?, ?, ?, 'online', 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?, 'mistake_paper'
            WHERE NOT EXISTS (SELECT 1 FROM user_question_logs WHERE user_id=? AND submission_id=? AND question_id=?)`)
            .bind(crypto.randomUUID(), studentId, item.itemKey, qNodeId, qStage, qSubject, subId, studentId, subId, item.itemKey).run();
          if (qNodeId) {
            const progressRows = await recomputeQbankNodeProgress(db, studentId, [qNodeId]);
            const realLight = progressRows[0]?.light;
            if (realLight) {
              const existingIdx = updates.findIndex(u => u.nodeId === qNodeId);
              const entry = { nodeId: qNodeId, nodeTitle: item.nodeTitle, light: realLight };
              if (existingIdx >= 0) updates[existingIdx] = entry;
              else updates.push(entry);
            }
          }
        } catch (error) {
          if (!missingTable(error)) throw error;
        }
      }
    }
  }
  return updates;
}

export async function submitMistakePaper(db, env, scope, studentId, body, today, summaryFn) {
  await ensurePapersTable(db);
  const paperId = typeof body?.paperId === 'string' ? body.paperId : '';
  if (!paperId) fail('请指定错题卷编号。', 400);
  const paper = await db.prepare('SELECT * FROM art_mistake_papers WHERE paper_id=? AND student_id=?')
    .bind(paperId, studentId).first();
  if (!paper) fail('找不到该错题卷。', 404);
  if (paper.status === 'submitted' && paper.result_json) {
    return { ...parse(paper.result_json, {}), replayed: true, summary: await summaryFn() };
  }

  const answers = body?.answers && typeof body.answers === 'object' && !Array.isArray(body.answers) ? body.answers : {};
  const specs = parse(paper.items_json, []);
  const results = [];
  const stats = { cleared: 0, firstPass: 0, sameDayRepeat: 0, wrongReset: 0, alreadyCleared: 0 };

  for (const spec of specs) {
    const row = await db.prepare(`SELECT * FROM art_mistakes WHERE ${scope.sql} AND id=?`)
      .bind(...scope.params, spec.mistakeId).first();
    if (!row) continue;
    const q = await loadMistakeQuestion(db, env, row, { staff: false });
    const raw = Object.hasOwn(answers, String(row.id)) ? answers[String(row.id)] : answers[row.id];
    const graded = gradeMistakePaperItem(q, raw, row.subject);
    const prevStreak = row.streak;
    const lastEffective = [row.last_on || '', row.checked_on || ''].filter(Boolean).sort().at(-1);
    const nextDue = lastEffective ? addDaysIso(lastEffective, 1) : today;

    let newStreak = prevStreak;
    let next = nextDue;
    let effect = 'already_cleared';
    let ruleMessage = '';

    if (graded.pendingReview || row.pending_answer) {
      graded.correct = null;
      graded.feedback = '待老师复核';
      effect = 'pending';
      ruleMessage = '暂不计分，保留原有过关记录。';
      if (!row.pending_answer) {
        await db.prepare(`UPDATE art_mistakes SET pending_answer=?,version=version+1
          WHERE id=? AND student_id=? AND version=? AND pending_answer IS NULL`)
          .bind(graded.submittedDisplay,row.id,studentId,row.version).run();
      } else {
        ruleMessage = '已有作答待老师复核，本次练习不覆盖原答，也不改变过关记录。';
      }
    } else if (!graded.correct) {
      const chk = await db.prepare(`INSERT INTO art_mistake_checks(student_id,mistake_id,version,day,correct,grader)
        VALUES (?,?,?,?,0,'paper') ON CONFLICT DO NOTHING`)
        .bind(studentId, row.id, row.version, today).run();
      if (chk.meta?.changes) {
        await db.prepare(`UPDATE art_mistakes SET occurrences=occurrences+1, last_on=max(last_on,?)
          WHERE id=? AND student_id=?`).bind(today, row.id, studentId).run();
      }
      newStreak = 0;
      next = addDaysIso(today, 1);
      effect = 'wrong_reset';
      stats.wrongReset++;
      ruleMessage = `本题答错：连续过关计数已归零（0/2），保留在待消列表，明天（${next}）起可跨天复测。`;
    } else if (prevStreak === 0) {
      const chk = await db.prepare(`INSERT INTO art_mistake_checks(student_id,mistake_id,version,day,correct,grader)
        SELECT student_id,id,version,?,1,'paper' FROM art_mistakes
        WHERE id=? AND student_id=? AND version=? AND streak=0 ON CONFLICT DO NOTHING`)
        .bind(today, row.id, studentId, row.version).run();
      newStreak = chk.meta?.changes ? 1 : prevStreak;
      next = addDaysIso(today, 1);
      effect = 'first_pass';
      stats.firstPass++;
      ruleMessage = `今日首次答对：已计入 1 次有效过关（1/2），进入巩固观察；需到可复测日期（${next}）再答对 1 次完成消灯。`;
    } else if (prevStreak === 1 && today >= nextDue) {
      const chk = await db.prepare(`INSERT INTO art_mistake_checks(student_id,mistake_id,version,day,correct,grader)
        SELECT student_id,id,version,?,1,'paper' FROM art_mistakes
        WHERE id=? AND student_id=? AND version=? AND streak=1 AND coalesce(checked_on,last_on)<? ON CONFLICT DO NOTHING`)
        .bind(today, row.id, studentId, row.version, today).run();
      if (chk.meta?.changes) {
        newStreak = 2;
        effect = 'cleared';
        stats.cleared++;
        ruleMessage = '跨日再次答对（2/2）：已完成消灯，已从待消主列表移除（保留历史记录）。';
      } else {
        newStreak = 1;
        effect = 'same_day_repeat';
        stats.sameDayRepeat++;
        ruleMessage = `今日已计入 1 次有效过关，需到可复测日期（${nextDue}）再答对 1 次完成消灯。`;
      }
    } else if (prevStreak === 1) {
      newStreak = 1;
      effect = 'same_day_repeat';
      stats.sameDayRepeat++;
      ruleMessage = `今日已计入 1 次有效过关，需到可复测日期（${nextDue}）再答对 1 次完成消灯。`;
    } else {
      newStreak = 2;
      effect = 'already_cleared';
      stats.alreadyCleared++;
      ruleMessage = '本题已完成消灯（2/2），本次巩固练习答对。';
    }

    const updatedRow = await db.prepare('SELECT occurrences, streak, last_on, checked_on FROM art_mistakes WHERE id=? AND student_id=?')
      .bind(row.id, studentId).first();

    results.push({
      mistakeId: row.id,
      itemKey: row.item,
      source: row.source,
      sourceLabel: MISTAKE_SOURCE_LABELS[row.source] || row.source,
      kind: row.kind,
      kindLabel: MISTAKE_KIND_LABELS[row.kind] || row.kind,
      subject: row.subject,
      stage: q.stage || '',
      nodeId: q.nodeId || '',
      nodeTitle: q.nodeTitle || '',
      stem: q.stem,
      images: q.images,
      options: q.options,
      inputType: q.inputType,
      submitted: graded.submittedDisplay,
      expected: hasStandardAnswer(q.expectedText) ? q.expectedText : '暂无标准答案',
      correct: graded.correct, graded: graded.correct !== null,
      score: graded.correct === null ? null : Number(graded.correct), maxScore: 1,
      feedback: graded.feedback,
      prevStreak,
      newStreak: updatedRow?.streak ?? newStreak,
      occurrences: updatedRow?.occurrences ?? row.occurrences,
      lastOn: updatedRow?.last_on ?? row.last_on,
      next,
      effect,
      ruleMessage,
      studyAid: q.studyAid
    });
  }

  const score = results.filter(x => x.correct).length;
  const total = results.length;
  const gradedCount = results.filter(item => item.graded).length;
  const accuracy = gradedCount ? Math.round((1000 * score) / gradedCount) / 10 : null;
  const nodeUpdates = await syncNodeLightsAfterPaper(db, studentId, results, today, paperId);

  const payload = {
    paperId,
    mode: paper.mode,
    submittedOn: today,
    score, total, gradedCount, pendingCount: total - gradedCount,
    accuracy,
    stats,
    nodeUpdates,
    items: results
  };

  await db.prepare(`UPDATE art_mistake_papers
    SET status='submitted', submitted_on=?, submitted_at=datetime('now'), score=?, total=?, result_json=?
    WHERE paper_id=? AND student_id=? AND status='active'`)
    .bind(today, score, total, JSON.stringify(payload), paperId, studentId).run();

  return { ...payload, summary: await summaryFn() };
}

export async function mistakePaperHistory(db, studentId, paperId) {
  await ensurePapersTable(db);
  if (paperId) {
    const row = await db.prepare('SELECT * FROM art_mistake_papers WHERE paper_id=? AND student_id=?')
      .bind(paperId, studentId).first();
    if (!row || row.status !== 'submitted' || !row.result_json) fail('未找到该错题卷结果。', 404);
    return { paper: parse(row.result_json, {}) };
  }
  const rows = await all(db.prepare(`SELECT paper_id, mode, created_on, submitted_on, submitted_at, score, total, result_json
    FROM art_mistake_papers WHERE student_id=? AND status='submitted'
    ORDER BY submitted_at DESC, rowid DESC LIMIT 15`).bind(studentId));
  return {
    records: rows.map(r => {
      const res = parse(r.result_json, {});
      return {
        paperId: r.paper_id,
        mode: r.mode,
        createdOn: r.created_on,
        submittedOn: r.submitted_on,
        score: r.score,
        total: r.total,
        gradedCount: res.gradedCount ?? r.total, pendingCount: res.pendingCount ?? 0,
        accuracy: res.gradedCount === 0 ? null : res.accuracy ?? (r.total ? Math.round((1000 * r.score) / r.total) / 10 : 0),
        stats: res.stats || {}
      };
    })
  };
}
