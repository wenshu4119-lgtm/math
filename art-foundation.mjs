import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import { FULL_MANUAL_CATALOG, findManualNodeById } from './manual-catalog.mjs';

export const ART_FOUNDATION_SUBJECTS = Object.freeze(['cn', 'math', 'en', 'hist', 'politics', 'geo']);
export const FOUNDATION_WINDOW_DAYS = 21;
const FOUNDATION_GAP = 100;
const DAY_MS = 86_400_000;
const SUBJECT_MAXIMA = { cn: 150, math: 150, en: 150, hist: 100, politics: 100, geo: 100 };

export async function loadArtFoundationProcessFigures(db, questionIds) {
  const ids = questionIds.filter(id => /^art_foundation_pack_v1_(?:math|geo)_/.test(id));
  if (!ids.length) return new Map();
  try {
    const { results } = await db.prepare(`SELECT q_id, topic, process_svg FROM art_foundation_pack_items
      WHERE q_id IN (SELECT value FROM json_each(?)) AND length(trim(process_svg)) > 0`)
      .bind(JSON.stringify(ids)).all();
    return new Map((results || []).map(row => [row.q_id, { svg: row.process_svg, alt: `${row.topic}过程示意图` }]));
  } catch (error) {
    if (!/no such table:\s*art_foundation_pack_items\b/i.test(error?.message || '')) throw error;
    return new Map();
  }
}

export function shanghaiDate(value = Date.now()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
}

function parseJson(value, fallback = null) {
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

function publicCard(row) {
  return {
    id: row.kb_id, nodeId: row.node_id, subjectKey: row.subject_key, category: row.category, title: row.title,
    definition: row.plain_definition, textbookRef: row.textbook_ref,
    textbookUrl: /^https:\/\//i.test(row.source_url || '') ? row.source_url : '', template: row.formula_or_template,
    comparison: parseJson(row.trap_comparison, row.trap_comparison ? [row.trap_comparison] : []),
    diagramSvg: row.svg_diagram || '', updatedAt: row.updated_at
  };
}

export function resolveKnowledgeNode(nodeId) {
  if (!/^[A-Za-z0-9_:-]{1,128}$/.test(nodeId)) return null;
  const node = findManualNodeById(nodeId);
  if (node && (nodeId === node.nodeId || nodeId === node.chapterId || nodeId.startsWith(`${node.chapterId}_`))) {
    return node;
  }
  // Imported nodes can be more specific than the textbook directory.
  const match = /^(junior|senior)_([a-z]+)_/.exec(nodeId);
  if (!match) return null;
  const [, stage, subjectKey] = match;
  return Object.hasOwn(FULL_MANUAL_CATALOG[stage], subjectKey) ? { stage, subjectKey } : null;
}

export async function findKnowledgeCards(db, { nodeId = '', stage = 'senior', subjectKey, query = '', allowedNodeIds } = {}) {
  const allowed = Array.isArray(allowedNodeIds) ? JSON.stringify(allowedNodeIds) : null;
  const allowedScope = '(? IS NULL OR node_id IN (SELECT value FROM json_each(?)))';
  // Some existing databases contain only the required fields, with no source_url column.
  if (nodeId) {
    const node = resolveKnowledgeNode(nodeId);
    if (!node) return { cards: [], match: 'none' };
    const exact = await db.prepare(`SELECT * FROM knowledge_base
      WHERE subject_key=? AND node_id=? AND ${allowedScope} ORDER BY kb_id LIMIT 12`)
      .bind(node.subjectKey, nodeId, allowed, allowed).all();
    if (exact.results?.length) return { cards: exact.results.map(publicCard), match: 'exact' };
    const chapters = node.chapterIds || (node.chapterId ? [node.chapterId] : []);
    if (!chapters.length) return { cards: [], match: 'none' };
    const related = await db.prepare(`SELECT * FROM knowledge_base
      WHERE subject_key=? AND ${allowedScope} AND EXISTS (
        SELECT 1 FROM json_each(?) AS chapter
        WHERE node_id=chapter.value OR instr(node_id, chapter.value || '_')=1
      ) ORDER BY CASE WHEN node_id=? THEN 0 WHEN node_id=? THEN 1 ELSE 2 END, kb_id LIMIT 8`)
      .bind(node.subjectKey, allowed, allowed, JSON.stringify(chapters), node.nodeId, node.chapterId).all();
    return { cards: (related.results || []).map(publicCard), match: related.results?.length ? 'chapter' : 'none' };
  }

  const term = String(query).trim().slice(0, 80).toLowerCase();
  const results = await db.prepare(`SELECT * FROM knowledge_base
    WHERE subject_key=? AND (instr(node_id,?)=1 OR node_id=?) AND ${allowedScope}
      AND (?='' OR instr(lower(COALESCE(title,'') || ' ' || COALESCE(category,'') || ' ' ||
        COALESCE(plain_definition,'') || ' ' || COALESCE(textbook_ref,'') || ' ' ||
        COALESCE(formula_or_template,'') || ' ' || COALESCE(trap_comparison,'')),?)>0)
    ORDER BY CASE WHEN instr(lower(title),?)>0 THEN 0 ELSE 1 END,category,kb_id LIMIT 30`)
    .bind(subjectKey, `${stage}_${subjectKey}_`, `all_${stage}_${subjectKey}`, allowed, allowed, term, term, term).all();
  return { cards: (results.results || []).map(publicCard), match: 'search' };
}

export function chooseFoundationWindow({ category, rows, subjectKey, now = Date.now() }) {
  if (!['art_full', 'senior_burst'].includes(category)) return null;
  const available = rows.filter(row => ART_FOUNDATION_SUBJECTS.includes(row.subject));
  if (!available.length) return null;
  let selected, basis, gap;
  if (category === 'art_full') {
    const groups = new Map();
    for (const row of available) {
      const meta = parseJson(row.plan_json, {});
      if (meta.planScope !== 'total' || !meta.groupId) continue;
      const group = groups.get(meta.groupId) || [];
      group.push(row);
      groups.set(meta.groupId, group);
    }
    const group = [...groups.values()].find(items => items.length === ART_FOUNDATION_SUBJECTS.length);
    if (!group) return null;
    selected = subjectKey ? group.filter(row => row.subject === subjectKey) : group;
    basis = 'actual_total';
    gap = group.reduce((sum, row) => sum + Number(row.target_score) - Number(row.start_score), 0);
  } else {
    selected = available.filter(row => row.subject === subjectKey).slice(0, 1);
    if (!selected.length) return null;
    const [row] = selected;
    basis = 'scaled_subject';
    gap = (Number(row.target_score) - Number(row.start_score)) * 750 / SUBJECT_MAXIMA[row.subject];
  }
  if (gap < FOUNDATION_GAP || !selected.length) return null;
  const dates = selected.map(row => shanghaiDate(row.started_at));
  const startDate = dates.includes('') ? '' : dates.sort()[0];
  const today = shanghaiDate(now);
  const elapsed = (Date.parse(today) - Date.parse(startDate)) / DAY_MS;
  if (!Number.isInteger(elapsed) || elapsed < 0 || elapsed >= FOUNDATION_WINDOW_DAYS) return null;
  selected = selected.filter(row => today <= row.exam_date);
  if (!selected.length) return null;
  const rest = category === 'art_full' && new Date(today).getUTCDay() === 1;
  return { day: elapsed + 1, startDate, today, rest, gap: Math.round(gap), basis,
    subjects: selected.map(row => row.subject) };
}

export async function listStudentFoundation(db, account, { subjectKey, now } = {}) {
  const category = account.learnerCategory;
  if (!['art_full', 'senior_burst'].includes(category)) return { active: false };
  const studentId = account.studentId;
  const plans = await db.prepare(`SELECT subject,start_score,target_score,exam_date,started_at,plan_json
    FROM user_subject_plans WHERE user_id=? AND stage IN ('senior','art_culture') ORDER BY started_at DESC,subject`)
    .bind(studentId).all();
  const window = chooseFoundationWindow({ category, rows: plans.results || [], subjectKey, now });
  if (!window) return { active: false };
  if (window.rest) return { active: true, ...window, assignments: [] };

  const packTable = category === 'art_full' && await db.prepare(
    `SELECT 1 FROM sqlite_master WHERE type='table' AND name='art_foundation_pack_items'`
  ).first();
  const extraPool = packTable ? `UNION ALL
    SELECT q.subject_key,p.q_id,p.node_id,p.topic,0 AS sequence,p.week,1 AS supplemental
    FROM art_foundation_pack_items p JOIN question_bank q ON q.q_id=p.q_id
    WHERE q.stage='senior' AND q.review_status IN ('approved','verified')` : '';
  const rows = await db.prepare(`WITH pool AS (
      SELECT f.subject_key,f.q_id,f.node_id,f.topic,f.sequence,1 AS week,0 AS supplemental
      FROM art_foundation_items f JOIN question_bank q ON q.q_id=f.q_id AND q.subject_key=f.subject_key AND q.stage=f.stage
      WHERE f.track='senior_foundation' AND q.review_status IN ('approved','verified')
      ${extraPool}
    ), solved AS (
      SELECT question_id,MAX(CASE WHEN date(created_at,'+8 hours')=? THEN 1 ELSE 0 END) solved_today
      FROM user_question_logs WHERE user_id=? AND stage='senior' AND is_correct=1 GROUP BY question_id
    ), evidence AS (
      SELECT node_id,light,last_attempt_at marked_at,0 classroom FROM user_qbank_node_progress
        WHERE user_id=? AND stage IN ('senior','art_culture')
      UNION ALL
      SELECT node_id,light_status,COALESCE(last_diagnosed_at,updated_at),1 FROM student_manual_progress
        WHERE student_id=? AND light_status IN ('red','yellow','green')
    ), status AS (
      SELECT node_id,CASE light WHEN 'green' THEN 3 WHEN 'yellow' THEN 2 WHEN 'red' THEN 1 ELSE 0 END light_rank,
        ROW_NUMBER() OVER (PARTITION BY node_id ORDER BY julianday(marked_at) DESC,classroom DESC) rank FROM evidence
    ) SELECT f.*,COALESCE(status.light_rank,0) light_rank,
       CASE WHEN solved.question_id IS NULL THEN 0 ELSE 1 END solved, COALESCE(solved.solved_today,0) solved_today
      FROM pool f
      LEFT JOIN solved ON solved.question_id=f.q_id LEFT JOIN status ON status.node_id=f.node_id AND status.rank=1
      WHERE f.subject_key IN (SELECT value FROM json_each(?))
      ORDER BY f.subject_key,f.supplemental,f.sequence,f.q_id`)
    .bind(window.today, studentId, studentId, studentId, JSON.stringify(window.subjects)).all();

  const week = Math.ceil(window.day / 7);
  const assignments = window.subjects.map(key => {
    const slate = [...new Map((rows.results || []).filter(row => row.subject_key === key)
      .map(row => [row.q_id, row])).values()];
    const remaining = slate.filter(row => row.week <= week && !row.solved && row.light_rank < 3);
    // Prefer current weak points while leaving the quantity small enough to finish alongside the plan.
    remaining.sort((a, b) => (a.light_rank || 3) - (b.light_rank || 3) ||
      b.supplemental - a.supplemental || b.week - a.week || a.sequence - b.sequence || a.q_id.localeCompare(b.q_id));
    const solvedToday = slate.filter(row => row.solved_today).length;
    return { subjectKey: key, total: slate.length, solved: slate.filter(row => row.solved).length,
      assigned: remaining.slice(0, Math.max(0, 4 - solvedToday)).map(row => ({ questionId: row.q_id, nodeId: row.node_id, topic: row.topic })) };
  });
  return { active: true, ...window, assignments };
}

export async function loadLessonPrerequisiteQuestions(db, subjectKey, lessonNumber) {
  if (!['en', 'geo'].includes(subjectKey) || !Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > 6) return [];
  const match = await db.prepare(`SELECT f.topic,q.q_id,q.stem_text,q.options_json,q.answer_text,q.analysis_text
    FROM art_foundation_items f JOIN question_bank q ON q.q_id=f.q_id AND q.subject_key=f.subject_key AND q.stage=f.stage
    WHERE f.track='junior_prerequisite' AND f.subject_key=? AND q.review_status IN ('approved','verified')
    ORDER BY f.sequence LIMIT 20`).bind(subjectKey).all();
  const pool = match.results || [];
  // Q1–Q20 are all covered by the first five sessions. Session six retrieves separated items for recall.
  const rows = lessonNumber === 6 ? [0, 5, 10, 15].map(index => pool[index]).filter(Boolean)
    : pool.slice((lessonNumber - 1) * 4, lessonNumber * 4);
  return rows.map(reviewedBankQuestion).map(row => ({ qId: row.q_id, title: row.topic, stem: row.stem_text, options: parseJson(row.options_json, null),
    answer: row.answer_text, analysis: row.analysis_text }));
}
