import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';
import { validateArt120dDetail } from './art-120d-explanations.mjs';
import { authoredGuestQuestions, authoredGuestRecitation } from './art-guest-trial-lessons.mjs';

const CORE = ['cn', 'math', 'en'];
const ELECTIVES = ['hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
const ALIASES = { phys: 'physics', chem: 'chemistry', bio: 'biology' };
const MEDIA_PREFIX = '/api/art/guest-trial/media/';
const MAX_ANSWER_LENGTH = 3000;

function choices(raw) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 8) return [];
  return raw.map((option, index) => {
    const key = String.fromCharCode(65 + index);
    if (typeof option === 'string') {
      const match = /^([A-H])[.．、:：\s]+(.*)$/su.exec(option.trim());
      return { key, text: match?.[1] === key ? match[2].trim() : option.trim() };
    }
    return { key, text: option?.key === key && typeof option.text === 'string' ? option.text.trim() : '' };
  });
}

function mediaKeys(raw) {
  return JSON.parse(raw).map(value => {
    const candidate = typeof value === 'string' ? value : value?.key || value?.url;
    const filename = candidate?.replace(/^(?:\/api\/v1\/art-120d\/images\/|art-120d\/)/u, '');
    return /^[a-f0-9]{64}\.webp$/u.test(filename || '') ? 'art-120d/' + filename : null;
  });
}

function refsFit(text, keys) {
  return [...text.matchAll(/\{\{image:(\d+)\}\}/gu)].every(match => Boolean(keys[Number(match[1]) - 1]));
}

function courseExplanation(detail) {
  return {
    hook: detail.hook_line,
    model: detail.formula_or_model,
    steps: detail.step_by_step.map(step => ({
      title: step.step_title, action: step.action, pitfall: step.pitfall
    })),
    basics: detail.prerequisite_basics
  };
}

function linkTitles(raw) {
  return JSON.parse(raw ?? '[]').filter(link => typeof link?.title === 'string').slice(0, 2)
    .map(link => link.title);
}

function sourceQuestion(row, subject) {
  const parsed = validateArt120dDetail(row.detail_analysis_json);
  if (!parsed.ok) return null;
  const options = choices(JSON.parse(row.options));
  const answer = row.answer.normalize('NFKC').toUpperCase().replace(/[\s、，,及和]+/gu, '');
  if (!options.length || !/^[A-H]+$/u.test(answer) || new Set(answer).size !== answer.length ||
      [...answer].some(letter => !options.some(option => option.key === letter))) return null;

  const promptMedia = mediaKeys(row.images);
  const solutionMedia = mediaKeys(row.solution_images);
  if (promptMedia.some(key => !key || solutionMedia.includes(key)) ||
      !refsFit([row.stem, ...options.map(option => option.text)].join('\n'), promptMedia)) return null;
  const optionImageOnly = options.every(option => option.text === '见原题选项' || !option.text);
  if (optionImageOnly && !promptMedia.length) return null;
  if (!optionImageOnly && options.some(option => !option.text)) return null;
  const prompt = promptMedia.length
    ? row.stem.split('\n').filter(line => /^\s*(?:原题第\s*\d+\s*题|原题练习|\{\{image:\d+\}\})\s*$/u.test(line)).join('\n')
    : row.stem;
  const title = row.module || '高考基础训练';
  const explanation = courseExplanation(parsed.value);
  const knowledge = [...linkTitles(row.linked_cards_json), ...linkTitles(row.linked_guides_json)]
    .map(label => ({ title: label, summary: '' }));
  return {
    id: row.question_id,
    pointId: row.question_id,
    day: row.day_index,
    subject,
    kind: 'foundation',
    title,
    prompt: prompt || row.stem,
    options: optionImageOnly ? options.map(({ key }) => ({ key, text: '' })) : options,
    responseType: answer.length > 1 ? 'multiple' : 'single',
    answer,
    explanation,
    knowledge: knowledge.length ? knowledge : [{ title, summary: explanation.model }],
    media: { prompt: promptMedia, solution: solutionMedia }
  };
}

function publishedMockQuestion(row) {
  const options = choices(JSON.parse(row.choices_json));
  const rawAnswer = JSON.parse(row.answer_json);
  const answer = (Array.isArray(rawAnswer) ? rawAnswer.join('') : String(rawAnswer || ''))
    .normalize('NFKC').toUpperCase().replace(/[\s、，,及和]+/gu, '');
  if (!options.length || options.some(option => !option.text) || !/^[A-H]+$/u.test(answer) ||
      new Set(answer).size !== answer.length || [...answer].some(letter => !options.some(option => option.key === letter)) ||
      /\{\{image:|见图|如图/u.test(row.stem + options.map(option => option.text).join(''))) return null;
  const title = row.section || row.paper_title;
  const model = row.explanation.trim();
  const solution = options.filter(option => answer.includes(option.key))
    .map(option => option.key + '．' + option.text).join(' / ');
  return {
    id: row.question_id,
    pointId: row.question_id,
    subject: row.subject_key,
    kind: 'foundation',
    title,
    prompt: row.stem,
    options,
    responseType: answer.length > 1 ? 'multiple' : 'single',
    answer,
    knowledge: [{ title, summary: model }],
    explanation: {
      hook: '从题干提取能区分选项的条件，再用材料或概念逐项判断。',
      model,
      steps: [
        { title: '根据原卷讲评分析', action: model },
        { title: '对应选项', action: solution }
      ],
      basics: [row.paper_title]
    }
  };
}

function sourceRecitation(row) {
  const answer = JSON.parse(row.answers);
  const blankCount = (row.student_test_content.match(/\{\{blank\}\}/gu) || []).length;
  if (blankCount !== answer.length || blankCount < 1 || blankCount > 8 ||
      answer.some(value => typeof value !== 'string' || !value.trim() || /\{\{(?:blank|image:)/u.test(value)) ||
      /\{\{image:/u.test(row.student_test_content) || /\{\{(?:blank|image:)/u.test(row.teacher_recite_content)) return null;
  const title = row.chapter || row.volume || '今日知识卡';
  return {
    id: row.item_id,
    pointId: row.item_id,
    day: row.day_index,
    subject: row.subject_key,
    kind: 'recitation',
    title,
    prompt: row.student_test_content,
    options: [],
    responseType: 'cloze',
    blankCount,
    answer,
    back: row.teacher_recite_content,
    knowledge: [{ title, summary: row.volume || title }]
  };
}

function authoredForDay(subject, day, count) {
  const questions = authoredGuestQuestions(subject);
  const offset = (day - 1) * (CORE.includes(subject) ? 2 : 1);
  return questions.slice(offset, offset + count);
}

export async function loadArtGuestTrialPacket(db, { selectedSubjects, day = 1 }) {
  const electives = [...new Set(selectedSubjects)].filter(subject => ELECTIVES.includes(subject));
  const subjects = [...CORE, ...electives];
  const dayIndex = Math.max(1, Math.min(3, Number(day) || 1));
  const [reciteRows, foundationRows] = await db.batch([
    db.prepare(`WITH cards AS (
      SELECT item_id, subject_key, day_index, volume, chapter, student_test_content, teacher_recite_content,
        answers, row_number() OVER (PARTITION BY subject_key, day_index ORDER BY sequence) AS slot
      FROM art_100d_items WHERE subject_key IN (SELECT value FROM json_each(?))
        AND day_index BETWEEN 1 AND 12 AND answer_mode='auto' AND teacher_images='[]' AND student_images='[]'
        AND length(student_test_content) <= 1350 AND length(teacher_recite_content) <= 1800
        AND json_array_length(answers) BETWEEN 1 AND 8
        AND instr(student_test_content, '{{image:')=0
    ) SELECT * FROM cards WHERE slot<=5 ORDER BY day_index, slot`).bind(JSON.stringify(subjects)),
    db.prepare(`WITH ordered AS (
      SELECT q.question_id, row_number() OVER (PARTITION BY q.subject_key, q.day_index ORDER BY q.sequence) AS slot
      FROM art_120d_questions q JOIN art_120d_explanations e ON e.question_id=q.question_id
      WHERE q.subject_key IN (SELECT value FROM json_each(?)) AND q.day_index BETWEEN 1 AND 10
        AND q.grading_mode='choice' AND e.detail_analysis_json IS NOT NULL
    ) SELECT q.question_id, q.subject_key, q.day_index, q.module, q.stem, q.options, q.images,
      q.answer, q.solution_images, e.detail_analysis_json, e.linked_cards_json, e.linked_guides_json
      FROM ordered JOIN art_120d_questions q ON q.question_id=ordered.question_id
      JOIN art_120d_explanations e ON e.question_id=q.question_id
      WHERE ordered.slot<=4 ORDER BY q.day_index, q.sequence`)
      .bind(JSON.stringify(subjects.map(subject => ALIASES[subject] || subject)))
  ]);
  const cards = reciteRows.results.map(sourceRecitation).filter(Boolean);
  const sourceSubjects = new Map(subjects.map(subject => [ALIASES[subject] || subject, subject]));
  const questions = foundationRows.results
    .map(row => sourceQuestion(row, sourceSubjects.get(row.subject_key))).filter(Boolean);

  const recitation = subjects.map(subject => {
    return cards.find(card => card.subject === subject && card.day === dayIndex) || authoredGuestRecitation(subject, dayIndex);
  });
  const foundation = subjects.flatMap((subject, subjectIndex) => {
    const count = subjectIndex < CORE.length ? 2 : 1;
    const fromCourse = questions.filter(question => question.subject === subject && question.day === dayIndex).slice(0, count);
    return [...fromCourse, ...authoredForDay(subject, dayIndex, count - fromCourse.length)];
  });
  const weekly = subjects.flatMap(subject => {
    const candidates = questions.filter(question => question.subject === subject);
    const topicReview = cards.find(card => card.subject === subject && card.day > 3) || authoredGuestRecitation(subject, 4);
    return [topicReview, candidates.find(question => question.day === 4) ||
      candidates.find(question => question.day > 4) || authoredGuestQuestions(subject).at(-2)];
  });
  const weeklyIds = new Set(weekly.map(question => question.id));
  const readyMock = await publishedMockQuestions(db, subjects);
  const mock = subjects.map(subject => readyMock.find(question => question.subject === subject) ||
    questions.find(question => question.subject === subject && question.day >= 7 && !weeklyIds.has(question.id)) ||
    authoredGuestQuestions(subject).at(-1));

  const handout = foundation.map(({ subject, title, explanation }) => ({
    subject, title, summary: explanation.model
  }));
  return { recitation, foundation, weekly, mock, handout };
}

async function publishedMockQuestions(db, subjects) {
  try {
    const { results } = await db.prepare(`WITH ranked AS (
      SELECT p.subject_key, p.title AS paper_title, q.question_id, q.section, q.stem, q.choices_json,
        q.answer_json, q.explanation, row_number() OVER (
          PARTITION BY p.subject_key ORDER BY p.year DESC, p.paper_id, q.position
        ) AS slot
      FROM art_mock_papers p JOIN art_mock_paper_questions q ON q.paper_id=p.paper_id
      WHERE p.published=1 AND p.subject_key IN (SELECT value FROM json_each(?))
        AND q.kind IN ('single','multiple') AND coalesce(q.parent_number,'')='' AND q.images_json='[]'
        AND json_array_length(q.choices_json) BETWEEN 2 AND 8 AND q.answer_json<>'null'
        AND length(q.stem) BETWEEN 15 AND 1100 AND length(q.explanation) BETWEEN 12 AND 1000
    ) SELECT * FROM ranked WHERE slot<=5 ORDER BY slot`).bind(JSON.stringify(subjects)).all();
    return results.map(publishedMockQuestion).filter(Boolean);
  } catch (error) {
    // Older local datasets may omit the optional bank of formal papers.
    if (/no such table: art_mock_paper/u.test(String(error))) return [];
    throw error;
  }
}

function mediaUrls(item, side) {
  return (item.media?.[side] || []).map((key, index) => key
    ? MEDIA_PREFIX + encodeURIComponent(item.id) + '/' + side + '/' + (index + 1)
    : '');
}

export function guestTrialMedia(item, side, index) {
  if (!['prompt', 'solution'].includes(side) || !Number.isSafeInteger(index) || index < 1) return null;
  const key = item?.media?.[side]?.[index - 1];
  if (!/^art-120d\/[a-f0-9]{64}\.webp$/u.test(key || '')) return null;
  return { key, bucket: side === 'prompt' ? 'DOWNLOADS_BUCKET' : 'ART_QUIZ_ANSWERS' };
}

export function guestClosedItems(items) {
  return items.map(item => ({
    id: item.id,
    subject: item.subject,
    prompt: item.prompt,
    options: item.options.map(({ key, text }) => ({ key, text })),
    responseType: item.responseType,
    ...(item.responseType === 'cloze' ? { blankCount: item.blankCount } : {}),
    images: mediaUrls(item, 'prompt')
  }));
}

export function guestStudyItems(items) {
  return guestClosedItems(items).map((prompt, index) => {
    const item = items[index];
    return {
      ...prompt,
      pointId: item.pointId,
      kind: item.kind,
      title: item.title,
      answer: item.answer,
      back: item.back || '',
      explanation: item.explanation ?? null,
      knowledge: item.knowledge || [],
      solutionImages: mediaUrls(item, 'solution')
    };
  });
}

function invalidAnswers() {
  throw Object.assign(new Error('请提交本次试卷的有效答案。'), { status: 400, code: 'invalid_answers' });
}

function sanitizeAnswer(item, raw) {
  if (raw == null || raw === '') return item.responseType === 'cloze' ? [] : '';
  if (item.responseType === 'cloze' || item.responseType === 'multiple') {
    const list = Array.isArray(raw) ? raw :
      typeof raw !== 'string' ? null :
      item.responseType === 'cloze' && item.blankCount > 1 ? raw.split(/[；;\n]/u) : [raw];
    const limit = item.responseType === 'cloze' ? item.blankCount : item.options.length;
    if (!list || list.length > limit || list.some(value => typeof value !== 'string' || value.length > MAX_ANSWER_LENGTH)) {
      invalidAnswers();
    }
    const values = list.map(value => value.trim());
    return item.responseType === 'multiple' ? values.join('') : values;
  }
  if (typeof raw !== 'string' || raw.length > MAX_ANSWER_LENGTH) invalidAnswers();
  return raw.trim();
}

function gradeGuestAnswer(item, submitted) {
  const cloze = item.responseType === 'cloze';
  const choice = ['single', 'multiple'].includes(item.responseType);
  const options = {
    subject: item.subject,
    questionType: cloze ? '填空' : item.questionType ?? item.responseType,
    prompt: item.prompt,
    detailAnalysis: item.detail_analysis_json ?? { step_by_step: item.explanation?.steps },
    choice,
    maxChoice: String.fromCharCode(64 + item.options.length)
  };
  const expected = cloze ? item.answer : [item.answer];
  const received = cloze ? submitted : [submitted];
  return expected.map((answer, index) => gradeAnswerSmart(received[index], answer, options));
}

export function gradeGuestItems(items, answers) {
  const given = answers ?? {};
  const ids = new Set(items.map(item => item.id));
  if (typeof given !== 'object' || Array.isArray(given) ||
      Object.keys(given).some(id => !ids.has(id))) invalidAnswers();
  const graded = guestStudyItems(items).map((publicItem, index) => {
    const item = items[index];
    const submitted = sanitizeAnswer(item, Object.hasOwn(given, item.id) ? given[item.id] : undefined);
    const parts = gradeGuestAnswer(item, submitted);
    return { ...publicItem, submitted, correct: parts.every(part => part.correct), parts };
  });
  return { items: graded, correct: graded.filter(item => item.correct).length, total: items.length };
}

export function guestReviewItems(packet, wrongIds) {
  const wanted = new Set(wrongIds);
  return guestStudyItems([...new Map(
    ['recitation', 'foundation', 'weekly', 'mock'].flatMap(kind => packet[kind])
      .filter(item => wanted.has(item.id)).map(item => [item.id, item])
  ).values()]);
}

