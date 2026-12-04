import { QBANK_REAL_SQL, QBANK_USABLE_SQL } from '../../qbank-library.mjs';
import { containsEnglishAudio, ENGLISH_WRITTEN_QUESTION_SQL } from '../../src/english-written-scope.mjs';

const scopeStages = new Set(['junior', 'senior', 'art_culture']);
const scopeSubjects = new Set(['cn', 'math', 'en', 'phys', 'chem', 'bio', 'hist', 'geo', 'politics']);
const reviewed = new Set(['approved', 'verified']);
const allowedId = /^[A-Za-z0-9_:-]{1,128}$/u;
const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
const han = /\p{Script=Han}/u;
const hanTerm = /^[\p{Script=Han}]{2,12}$/u;
const latinTerm = /^[a-z][a-z0-9]*(?: [a-z][a-z0-9]*){0,2}$/u;
const weak = new Set([
  '的', '了', '与', '和', '在', '把', '从', '求', '先', '看', '有', '无', '或', '为', '对', '再', '哪', '是',
  '本题', '题干', '例题', '练习', '模型', '方法', '答题', '解题', '条件', '常见', '类型', '特点', '结论',
  '过程', '现象', '关系', '结果', '变化', '情况', '步骤', '方向', '大小', '表示', '已知', '给定', '数据',
  '单位', '作图', '题目', '相关', '简单', '正确', '错误', '选项', '提出', '判断', '解释', '说明',
  '计算', '讨论', '分析', '比较', '选择', '确定', '观察', '根据', '使用', '如下', '以下', '下列', '描述',
  '光线', '光路', '光束', '光', '传播', '入射', '反射', '出射', '折射', '固定', '材料', '对象', '结构', '原理',
  'the', 'of', 'in', 'and', 'or', 'for', 'a', 'an', 'to', 'with', 'by', 'is', 'are', 'given', 'problem',
  'question', 'questions', 'answer', 'answers', 'example', 'examples', 'test', 'practice', 'method',
  'model', 'models', 'steps', 'choose', 'calculate', 'compare', 'explain', 'following', 'determine',
  'find', 'what', 'where', 'which', 'when', 'why', 'result', 'results', 'not', 'only', 'below', 'above',
  'use', 'using', 'look', 'read', 'write', 'value', 'values', 'solve', 'research', 'calculate'
]);
const chineseConnectors = new Set(['的', '了', '与', '和', '在', '把', '从', '到', '或', '以', '为', '再', '由', '按']);
const batchSize = 200;
const audioHeading = /\blistening\s*(?:and|&)\s*(?:speaking|talking)\b|\b(?:listen to|play)\s+(?:the|an?)\s+(?:clip|podcast)\b/iu;
const otherPaper = /\b(?:mock|practice|simulation|sample)\b|训练卷|校内练习/iu;

function normalizeText(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/gu, '').replace(/\s+/gu, ' ').trim();
}

function phrases(value) {
  const result = new Set();
  for (const clause of normalizeText(value).split(/[\p{P}\p{S}]+/u)) {
    const words = [...segmenter.segment(clause)].filter(part => part.isWordLike).map(part => part.segment);
    for (let start = 0; start < words.length; start++) {
      for (let end = start + 1; end <= Math.min(start + 3, words.length); end++) {
        const parts = words.slice(start, end);
        if (parts.every(part => weak.has(part))) continue;
        const chinese = parts.some(part => han.test(part));
        if (chinese && parts.some(part => chineseConnectors.has(part))) continue;
        if (!chinese && parts.length === 1 && words.length > 1 && parts[0].length < 8) continue;
        const term = parts.join(chinese ? '' : ' ');
        if (hanTerm.test(term) || (latinTerm.test(term) && term.replaceAll(' ', '').length >= 5)) result.add(term);
      }
    }
  }
  return [...result];
}

function strength(term) {
  return han.test(term) ? term.length * 2 : Math.min(16, term.replaceAll(' ', '').length);
}

function substantive(term) {
  return han.test(term) ? term.length >= 3 : term.includes(' ') || term.length >= 8;
}

function matchingPlan(model, scope) {
  const { stage, subjectKey, nodeIds, limit = 10 } = scope || {};
  if (!scopeStages.has(stage) || !scopeSubjects.has(subjectKey)) throw new TypeError('A question-bank stage and subject are required');
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 25) throw new TypeError('Candidate limit must be between 1 and 25');
  if (nodeIds !== undefined && (!Array.isArray(nodeIds) || nodeIds.some(id => typeof id !== 'string' || !allowedId.test(id)))) {
    throw new TypeError('Node scope must contain exact question-bank identifiers');
  }
  if (typeof model?.title !== 'string' || !Array.isArray(model.triggers) || model.triggers.some(trigger => typeof trigger !== 'string')) {
    throw new TypeError('A model title and trigger phrases are required');
  }
  const title = phrases(model.title);
  const titleText = normalizeText(model.title);
  const triggers = model.triggers.flatMap((trigger, triggerIndex) => phrases(trigger)
    .filter(term => !hits(titleText, term).length).map(term => ({ term, triggerIndex })));
  return { stage, subjectKey, nodeIds: nodeIds === undefined ? null : new Set(nodeIds), limit, title, triggers };
}

function hits(text, term) {
  const locations = [];
  let from = 0;
  while (locations.length < 4) {
    const start = text.indexOf(term, from);
    if (start === -1) break;
    const end = start + term.length;
    from = end;
    if (!han.test(term) && (/[a-z0-9]/u.test(text[start - 1] || '') || /[a-z0-9]/u.test(text[end] || ''))) continue;
    locations.push({ start, end });
  }
  return locations;
}

function bestEvidence(plan, text) {
  const titleHits = plan.title.flatMap(term => hits(text, term).map(hit => ({ term, ...hit })));
  const triggerHits = plan.triggers.flatMap(trigger => hits(text, trigger.term).map(hit => ({ ...trigger, ...hit })));
  let best;
  for (const title of titleHits) {
    for (const trigger of triggerHits) {
      if (title.term.includes(trigger.term) || trigger.term.includes(title.term)) continue;
      if (title.start < trigger.end && trigger.start < title.end) continue;
      if (!substantive(title.term) && !substantive(trigger.term)) continue;
      const score = strength(title.term) * 3 + strength(trigger.term) * 2;
      if (!best || score > best.score) {
        best = { score, matched: [
          { field: 'title', term: title.term },
          { field: 'trigger', term: trigger.term, triggerIndex: trigger.triggerIndex }
        ] };
      }
    }
  }
  return best;
}

function modelCandidate(plan, row, pastExamEvidence) {
  if (!row || typeof row !== 'object') return null;
  const stage = row.stage;
  const subject = row.subjectKey ?? row.subject_key;
  const review = row.reviewStatus ?? row.review_status;
  const questionId = row.questionId ?? row.qId ?? row.q_id;
  const rawNode = row.nodeId ?? row.manualNodeId ?? row.manual_node_id;
  const nodeId = typeof rawNode === 'string' && allowedId.test(rawNode) ? rawNode : '';
  const stem = normalizeText(row.stemText ?? row.stem_text ?? row.stem);
  if (stage !== plan.stage || subject !== plan.subjectKey || !reviewed.has(review) ||
      typeof questionId !== 'string' || !allowedId.test(questionId) || !stem ||
      (plan.nodeIds && !plan.nodeIds.has(nodeId))) return null;
  const type = row.questionType ?? row.question_type;
  if (/听力|听说考试/u.test(type || '')) return null;
  if (subject === 'en' && (row.listeningAudioUrl || row.listening_audio_url || row.listeningScript || row.listening_script ||
      /^senior_en_c26(?:_|$)/u.test(nodeId) ||
      [stem, type, row.nodeTitle].some(text => containsEnglishAudio(text) || audioHeading.test(text || '')))) return null;
  const evidence = bestEvidence(plan, stem);
  return evidence ? { questionId, nodeId, ...evidence, pastExamEvidence } : null;
}

function ordered(candidates, limit) {
  return candidates.sort((a, b) => Number(Boolean(b.pastExamEvidence)) - Number(Boolean(a.pastExamEvidence)) ||
    b.score - a.score || (a.questionId < b.questionId ? -1 : Number(a.questionId !== b.questionId))).slice(0, limit);
}

/**
 * Ranks pre-reviewed local rows. Untrusted per-row real/exam flags cannot assert
 * paper provenance. Returns inspection candidates without bank question text.
 */
export function matchReviewedModelCandidates(model, rows, scope) {
  const plan = matchingPlan(model, scope);
  const candidates = new Map();
  for (const row of rows) {
    const candidate = modelCandidate(plan, row, null);
    if (candidate && !candidates.has(candidate.questionId)) candidates.set(candidate.questionId, candidate);
  }
  return ordered([...candidates.values()], plan.limit);
}

/**
 * Reads an exact stage/subject from a SQLite-backed D1 interface. Paper priority
 * is driven only by the existing QBANK_REAL_SQL evidence in this read query.
 * These scores are not a content review or an approval to link a question.
 */
export async function findModelPracticeCandidates(db, model, scope) {
  const plan = matchingPlan(model, scope);
  if (!plan.title.length || !plan.triggers.length || plan.nodeIds?.size === 0) return [];
  const nodeFilter = plan.nodeIds ? 'AND q.manual_node_id IN (SELECT value FROM json_each(?))' : '';
  const statement = db.prepare(
    'SELECT q.q_id,q.stage,q.subject_key,q.manual_node_id,q.question_type,q.review_status,q.stem_text,q.source_file_name,q.paper_region,' +
    ' (' + QBANK_REAL_SQL + ') AS real_exam' +
    ' FROM question_bank q WHERE q.stage=? AND q.subject_key=? AND q.q_id>?' +
    " AND q.review_status IN ('approved','verified') AND " + QBANK_USABLE_SQL +
    ' AND ' + ENGLISH_WRITTEN_QUESTION_SQL + ' ' + nodeFilter + ' ORDER BY q.q_id LIMIT ?'
  );
  let after = '';
  let top = [];
  for (;;) {
    const bind = [plan.stage, plan.subjectKey, after];
    if (plan.nodeIds) bind.push(JSON.stringify([...plan.nodeIds]));
    const { results = [] } = await statement.bind(...bind, batchSize).all();
    const candidates = results.map(row => {
      const paperEvidence = (row.real_exam === 1 || row.real_exam === true) &&
        !otherPaper.test(normalizeText([row.source_file_name, row.paper_region].filter(Boolean).join(' ')));
      return modelCandidate(plan, row, paperEvidence ? 'qbank_real_sql' : null);
    }).filter(Boolean);
    top = ordered([...top, ...candidates], plan.limit);
    if (results.length < batchSize) return top;
    after = results.at(-1).q_id;
  }
}
