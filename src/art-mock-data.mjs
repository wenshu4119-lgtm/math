import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';

export const MOCK_SUBJECTS = ['cn', 'math', 'en', 'hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
export const MOCK_DEFAULT_SUBJECTS = MOCK_SUBJECTS.slice(0, 6);
export const MOCK_IMAGE_PREFIX = '/api/v1/art-mock/images/';
export const MOCK_ASSET_KEY = /^jinkaojuan\/[a-f0-9]{64}\.webp$/;
export const MOCK_ID = /^[a-zA-Z0-9_.:-]{1,120}$/;
export const MOCK_KINDS = ['group', 'single', 'multiple', 'fill', 'subjective'];
export const MAX_PAPER_BYTES = 650_000;

export function fail(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

export function subjectKey(value) {
  return ({ physics: 'phys', chemistry: 'chem', biology: 'bio' })[value] || value;
}

export function parsed(value, fallback) {
  try {
    const result = JSON.parse(value);
    return result ?? fallback;
  } catch {
    return fallback;
  }
}

export function assetKey(value) {
  const candidate = typeof value === 'string' ? value : value?.key;
  const key = candidate?.startsWith(MOCK_IMAGE_PREFIX)
    ? candidate.slice(MOCK_IMAGE_PREFIX.length).split('?')[0] : candidate;
  return MOCK_ASSET_KEY.test(key || '') ? key : '';
}

export function assetKeys(values) {
  return Array.isArray(values) ? [...new Set(values.map(assetKey).filter(Boolean))] : [];
}

export function paperFromRow(row) {
  return {
    id: row.paper_id, year: row.year, region: row.region, subject: row.subject_key, title: row.title,
    totalPoints: row.total_points, durationMinutes: row.duration_minutes, published: Boolean(row.published),
    revision: row.revision, questionCount: row.question_count,
    source: parsed(row.source_json, {}), studentPages: assetKeys(parsed(row.student_pages_json, [])),
    answerPages: assetKeys(parsed(row.answer_pages_json, []))
  };
}

function questionFromRow(row) {
  return {
    id: row.question_id, number: row.question_number, parentNumber: row.parent_number, section: row.section,
    kind: row.kind, points: row.points, stem: row.stem, choices: parsed(row.choices_json, []),
    answer: parsed(row.answer_json, null), explanation: row.explanation,
    nodeIds: parsed(row.node_ids_json, []), images: assetKeys(parsed(row.images_json, [])),
    solutionImages: assetKeys(parsed(row.solution_images_json, [])), grading: parsed(row.grading_json, {})
  };
}

export function publicPaper(paper, { solutions = false, content = false, staff = false, attemptId, assignmentId } = {}) {
  const {
    source, questions, studentPages, answerPages, ...metadata
  } = paper;
  const params = new URLSearchParams({ paperId: paper.id });
  if (attemptId) params.set('attemptId', attemptId);
  if (assignmentId) params.set('assignmentId', assignmentId);
  const imageUrl = key => MOCK_IMAGE_PREFIX + key + '?' + params;
  if (!content) return metadata;
  return {
    ...metadata,
    ...(staff ? { source } : {}),
    studentPages: studentPages.map(imageUrl),
    ...(solutions ? { answerPages: answerPages.map(imageUrl) } : {}),
    questions: questions.map(({ answer, explanation, nodeIds, solutionImages, grading, images, ...question }) => ({
      ...question,
      requiresSelfScore: needsSelfScore({ ...question,grading }),
      images: images.map(imageUrl),
      ...(solutions ? { answer, explanation, nodeIds, solutionImages: solutionImages.map(imageUrl) } : {}),
      ...(staff ? { grading } : {})
    }))
  };
}

export function canSeeAsset(paper, asset, solutions) {
  return paper.studentPages.includes(asset) ||
    (solutions && paper.answerPages.includes(asset)) ||
    paper.questions.some(q => q.images.includes(asset) || (solutions && q.solutionImages.includes(asset)));
}

export async function loadMockPaper(db, id, { staff = false } = {}) {
  if (!MOCK_ID.test(id ?? '')) fail('paper_not_found', '找不到这套试卷。', 404);
  const [paperRows, questionRows] = await db.batch([
    db.prepare('SELECT * FROM art_mock_papers WHERE paper_id=? AND (?=1 OR published=1)').bind(id, Number(staff)),
    db.prepare('SELECT * FROM art_mock_paper_questions WHERE paper_id=? ORDER BY position').bind(id)
  ]);
  const row = paperRows.results?.[0];
  if (!row) fail('paper_not_found', '找不到这套已开放的试卷。', 404);
  const questions = (questionRows.results || []).map(questionFromRow);
  return { ...paperFromRow(row), questions, questionCount: questions.filter(q => q.kind !== 'group').length };
}

export function snapshotPaper(paper) {
  const { source, ...snapshot } = paper;
  const data = JSON.stringify(snapshot);
  if (new TextEncoder().encode(data).length > MAX_PAPER_BYTES) fail('paper_too_large', '卷面体积超过考场容量。', 422);
  return data;
}

function letters(value) {
  if (!Array.isArray(value) && typeof value !== 'string') return '';
  const normal = (Array.isArray(value) ? value.join(' ') : value).normalize('NFKC').toUpperCase().replace(/[\s,;、]+/g, '');
  return /^[A-Z]+$/.test(normal) && new Set(normal).size === normal.length ? [...normal].sort().join('') : '';
}

function blankParts(value, single = false) {
  const values = Array.isArray(value) ? value : typeof value === 'string' ? single ? [value] : value.split(/[;；]/) : [];
  return values.map(item => String(item).trim());
}

export function needsSelfScore(question) {
  return question.kind === 'subjective' || (question.kind === 'fill' && question.grading?.manual === true);
}

function gradeFill(question, given, subject) {
  const explicitSingle = (question.stem?.match(/\{\{blank\}\}/g) || []).length === 1;
  const expected = blankParts(question.answer, explicitSingle);
  const alternatives = Array.isArray(question.grading?.acceptedAnswers)
    ? question.grading.acceptedAnswers.map(value => blankParts(value, explicitSingle)) : [];
  const match = [expected, ...alternatives].filter(parts => parts.length).map(parts => {
    // A semicolon can be punctuation in a single-blank response. For multiple blanks it separates fields.
    const supplied = parts.length === 1 && typeof given === 'string' ? [given] : blankParts(given);
    const grades = parts.map((reference, index) => gradeAnswerSmart(supplied[index], reference, {
      subject, questionType: 'fill', prompt: question.stem,
      detailAnalysis: parts.length === 1 ? question.detailAnalysis : undefined
    }));
    const matches = grades.filter(grade => grade.correct).length;
    return { grades, matches, correct: grades.length === matches && supplied.length === parts.length,
      extra: supplied.length > parts.length };
  }).sort((a, b) => Number(b.correct) - Number(a.correct) || b.matches - a.matches)[0];
  if (!match) return { score: 0, feedback: [] };
  const feedback = match.correct ? [...new Set(match.grades.map(grade => grade.feedback).filter(Boolean))]
    : [...match.grades.flatMap((grade, index) => !grade.correct && grade.feedback
      ? [match.grades.length > 1 ? `第 ${index + 1} 空 · ${grade.feedback}` : grade.feedback] : []),
      ...(match.extra ? ['请核对填空数量。'] : [])];
  return { score: match.correct ? question.points : 0, feedback };
}

export function autoGrade(question, given, subject = question.subject) {
  if (question.kind === 'group' || needsSelfScore(question)) return null;
  if (question.kind === 'single' || question.kind === 'multiple') {
    const expected = letters(question.answer);
    const answer = letters(given);
    if (!answer || !expected) return 0;
    const { maxSelections, pointsPerCorrectSelection } = question.grading || {};
    if (question.kind === 'multiple' && Number.isInteger(maxSelections) && pointsPerCorrectSelection > 0) {
      return answer.length > maxSelections ? 0 : Math.min(question.points,
        [...answer].filter(code => expected.includes(code)).length * pointsPerCorrectSelection);
    }
    if (gradeAnswerSmart(answer, expected, { choice: true, maxChoice: 'Z' }).correct) return question.points;
    const subsetPoints = question.grading?.subsetPointsByCount?.[answer.length] ?? question.grading?.subsetPoints;
    return question.kind === 'multiple' && Number.isFinite(subsetPoints) &&
      subsetPoints >= 0 && subsetPoints < question.points && [...answer].every(code => expected.includes(code))
      ? subsetPoints : 0;
  }
  return gradeFill(question, given, subject).score;
}

export function gradedFillFeedback(paper, answers, scores, subject = paper.subject) {
  return Object.fromEntries(paper.questions.flatMap(question => {
    if (question.kind !== 'fill' || needsSelfScore(question) || !Object.hasOwn(scores, question.id)) return [];
    const { score, feedback } = gradeFill(question, answers[question.id], subject);
    return score === scores[question.id] && feedback.length ? [[question.id, feedback]] : [];
  }));
}

function choiceKeys(choices) {
  return choices.map((choice, index) => String(choice?.key ||
    (typeof choice === 'string' && choice.match(/^\s*([A-Z])[.．、:：\s]/)?.[1]) ||
    String.fromCharCode(65 + index)));
}

export function validateReadyPaper(paper) {
  const questions = paper.questions.filter(q => q.kind !== 'group');
  const score = questions.reduce((sum, q) => sum + q.points, 0);
  if (!paper.title || !paper.region || !paper.durationMinutes || !questions.length || !(paper.totalPoints > 0) ||
      Math.abs(score - paper.totalPoints) > 0.0001 ||
      paper.questions.some(q => q.kind === 'group' && (q.points !== 0 || (!q.stem.trim() && !q.images.length)))) {
    fail('paper_incomplete', '发布前须核对卷区、时长及每题分值，全部题目分值应与试卷总分一致。', 422);
  }
  for (const q of questions) {
    const choice = ['single', 'multiple'].includes(q.kind);
    const options = choice ? choiceKeys(q.choices) : [];
    const key = choice ? letters(q.answer) : '';
    const hasContent = q.stem.trim() || q.images.length;
    const hasAnswer = typeof q.answer === 'string' ? q.answer.trim() : Array.isArray(q.answer) && q.answer.length;
    const hasSolution = q.explanation.trim() || q.solutionImages.length || (needsSelfScore(q) && hasAnswer);
    if (!q.number || !hasContent || !(q.points > 0) || (!hasAnswer && !hasSolution) ||
        (!choice && !needsSelfScore(q) && !blankParts(q.answer).some(Boolean)) ||
        (choice && (options.length < 2 || new Set(options).size !== options.length ||
          (q.kind === 'single' ? key.length !== 1 : key.length < 2) || ![...key].every(letter => options.includes(letter))))) {
      fail('question_incomplete', `第 ${q.number || '未编号'} 题的题干、分值、选项或标准答案需要核对。`, 422);
    }
  }
  return snapshotPaper(paper);
}

function keyOf(paperId, questionId) {
  return `jkj:${paperId}:${questionId}`;
}

export function gradeResult(paper, scores, lightForRate) {
  let score = 0;
  const nodes = new Map();
  const wrong = [];
  for (const question of paper.questions) {
    if (question.kind === 'group') continue;
    const earned = scores[question.id];
    if (!Number.isFinite(earned) || earned < 0 || earned > question.points) {
      fail('score_invalid', `请核对第 ${question.number} 题分值。`, 422);
    }
    score += earned;
    if (earned < question.points) wrong.push({ key: keyOf(paper.id, question.id), question, score: earned });
    for (const id of new Set(question.nodeIds)) {
      const node = nodes.get(id) || { nodeId: id, earned: 0, max: 0 };
      node.earned += earned;
      node.max += question.points;
      nodes.set(id, node);
    }
  }
  return {
    score: Number(score.toFixed(4)), scores, wrong,
    nodes: [...nodes.values()].map(node => {
      const rate = node.earned / node.max * 100;
      return { ...node, accuracy: Number(rate.toFixed(2)), nextLight: lightForRate(rate) };
    })
  };
}

export function wrongQuestionForReview(row) {
  const q = parsed(row.question_json, {});
  const params = new URLSearchParams({ paperId: row.paper_id, attemptId: row.attempt_id });
  const urls = list => assetKeys(list).map(key => MOCK_IMAGE_PREFIX + key + '?' + params);
  return {
    ...q, qId: row.wrong_key, paperId: row.paper_id, attemptId: row.attempt_id, subject: row.subject_key,
    score: row.score, gradedAt: row.graded_at, images: urls(q.images), solutionImages: urls(q.solutionImages)
  };
}

