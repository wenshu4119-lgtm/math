import { normalizeKnowledgeLesson } from '../../knowledge-lesson-guides.mjs';
import { safeKnowledgeSvg } from '../../knowledge-study-guide.mjs';
import { containsEnglishAudio } from '../../src/english-written-scope.mjs';

const identifier = /^[A-Za-z0-9_:-]{1,128}$/u;
const locatorKeys = ['edition', 'bookTitle', 'chapterTitle', 'sectionTitle', 'sourceUrl'];
const allowed = {
  envelope: ['sectionId', 'locator', 'lessonGuide'],
  lessonGuide: ['overview', 'topics', 'models'],
  topic: ['id', 'title', 'svgDiagram', 'studyGuide'],
  studyGuide: ['foundation', 'methods', 'example', 'pitfalls', 'pitfallAnalysis', 'pitfallMnemonic'],
  foundation: ['principle', 'rules', 'referenceNote', 'keywords'],
  methods: ['explanation', 'diagramAlt', 'formula', 'conditions', 'mnemonic', 'answerTemplate', 'variables', 'applicationSteps'],
  example: ['origin', 'stem', 'options', 'steps', 'answer', 'scoring'],
  model: ['id', 'title', 'triggers', 'method', 'conclusion', 'svgDiagram', 'diagramAlt', 'authoredPractice'],
  authoredPractice: ['id', 'title', 'origin', 'stem', 'answer', 'steps', 'scoring'],
  titled: ['title', 'body'],
  workedStep: ['title', 'body', 'comment'],
  pitfall: ['trap', 'correct'],
  variable: ['label', 'description']
};
const forbiddenCopy = /天星教育|曲一线|五年高考三年模拟|(?:教材帮|教辅)\s*(?:原文|原题|官方解析)|(?:教材|教辅|试卷)\s*(?:原题|原版例题|原文摘录)/u;
const prohibitedWording = /兼\s*职|许\s*老\s*师/u;
const falseProvenance = /真题原题|(?:高考|中考|统考|联考|期末)\s*(?:真题|原题)|(?:选自|引自|摘自|取自)\s*[^。\n]{0,45}(?:真题|试卷|教材|教辅|名校卷)|(?:源自|同步于)\s*[^。\n]{0,25}(?:真题|原题)/iu;
const unverifiedPage = /(?:教材|课本|本册|书中|印刷)\s*(?:P|PDF)\s*#?\d+|第\s*[0-9零〇一二两三四五六七八九十百]+\s*(?:[-—–～至到]\s*[0-9零〇一二两三四五六七八九十百]+\s*)?页|(?:书|印刷|纸质|教材|原书)页码\s*[：:]?\s*\d+|\bpp?\.?\s*\d+(?=\s*[-—–～]|\s*[页章])|\bpp?\.\s*\d+\b/iu;
const additionalAudio = /听说(?:课|任务|活动|能力|部分|练习)|\blistening\s*(?:and|&)\s*speaking\b|\b(?:audio|recorded)\s+(?:clip|exercise|task|material)\b|\bplay\s+(?:the|an?)\s+recording\b/iu;

function invalid(field, reason) {
  throw new TypeError(field + ' ' + reason);
}

function exactObject(value, shape, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(field, 'must be an object');
  const unexpected = Object.keys(value).find(key => !shape.includes(key));
  if (unexpected) invalid(field + '.' + unexpected, 'is not an authorable field');
  return value;
}

function assertExactLocator(input, expected) {
  if (input.sectionId !== expected.sectionId || !identifier.test(expected.sectionId || '')) {
    invalid('sectionId', 'must match the reviewed section identifier');
  }
  const locator = exactObject(input.locator, locatorKeys, 'locator');
  for (const key of locatorKeys) {
    const canonical = expected[key];
    if (typeof canonical !== 'string' || !canonical.trim() || locator[key] !== canonical) {
      invalid('locator.' + key, 'must exactly match the reviewed textbook reference');
    }
  }
  let url;
  try {
    url = new URL(expected.sourceUrl);
  } catch {
    invalid('locator.sourceUrl', 'must be a valid HTTPS URL');
  }
  if (url.protocol !== 'https:' || url.username || url.password) invalid('locator.sourceUrl', 'must be a valid HTTPS URL');
}

function assertShapeList(list, shape, field, { optional = false } = {}) {
  if (list === undefined && optional) return;
  if (!Array.isArray(list)) invalid(field, 'must be an array');
  list.forEach((entry, index) => exactObject(entry, shape, field + '[' + index + ']'));
}

function inspectLessonShape(lesson) {
  exactObject(lesson, allowed.lessonGuide, 'lessonGuide');
  assertShapeList(lesson.topics, allowed.topic, 'lessonGuide.topics');
  assertShapeList(lesson.models, allowed.model, 'lessonGuide.models');
  if (lesson.models.length < 2 || lesson.models.length > 4) invalid('lessonGuide.models', 'requires two to four application models');
  lesson.topics.forEach((topic, index) => {
    const field = 'lessonGuide.topics[' + index + ']';
    const guide = exactObject(topic.studyGuide, allowed.studyGuide, field + '.studyGuide');
    exactObject(guide.foundation, allowed.foundation, field + '.foundation');
    exactObject(guide.methods, allowed.methods, field + '.methods');
    exactObject(guide.example, allowed.example, field + '.example');
    if (guide.example.origin !== 'authored') invalid(field + '.example.origin', 'must explicitly be authored');
    assertShapeList(guide.foundation.rules, allowed.titled, field + '.foundation.rules');
    assertShapeList(guide.methods.applicationSteps, allowed.titled, field + '.methods.applicationSteps', { optional: true });
    assertShapeList(guide.methods.variables, allowed.variable, field + '.methods.variables', { optional: true });
    assertShapeList(guide.example.steps, allowed.workedStep, field + '.example.steps');
    assertShapeList(guide.pitfalls, allowed.pitfall, field + '.pitfalls');
    assertShapeList(guide.pitfallAnalysis, allowed.titled, field + '.pitfallAnalysis');
  });
  const authoredIds = new Set();
  lesson.models.forEach((model, index) => {
    const field = 'lessonGuide.models[' + index + ']';
    assertShapeList(model.method, allowed.titled, field + '.method');
    if (model.authoredPractice === undefined) return;
    assertShapeList(model.authoredPractice, allowed.authoredPractice, field + '.authoredPractice');
    if (model.authoredPractice.length < 1 || model.authoredPractice.length > 6) {
      invalid(field + '.authoredPractice', 'requires one to six authored exercises when present');
    }
    model.authoredPractice.forEach((item, exerciseIndex) => {
      const exercise = field + '.authoredPractice[' + exerciseIndex + ']';
      if (item.origin !== 'authored') invalid(exercise + '.origin', 'must explicitly be authored');
      if (!identifier.test(item.id || '') || authoredIds.has(item.id)) invalid(exercise + '.id', 'must be unique in the lesson');
      authoredIds.add(item.id);
      assertShapeList(item.steps, allowed.workedStep, exercise + '.steps');
    });
  });
}

function visitText(value, field, inspect) {
  if (typeof value === 'string') {
    inspect(value.normalize('NFKC'), field);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const childField = Array.isArray(value) ? field + '[' + key + ']' : field + '.' + key;
      visitText(child, childField, inspect);
    }
  }
}

function assertSafeLanguage(lesson, subjectKey) {
  visitText(lesson, 'lessonGuide', (value, field) => {
    if (prohibitedWording.test(value)) invalid(field, 'contains prohibited public wording');
    if (forbiddenCopy.test(value) || falseProvenance.test(value)) invalid(field, 'claims unverified or copied provenance');
    if (unverifiedPage.test(value)) invalid(field, 'contains an author-supplied printed page claim');
    if (subjectKey === 'en' && (containsEnglishAudio(value) || additionalAudio.test(value))) {
      invalid(field, 'contains an English audio component');
    }
  });
}

function assertSvg(diagram, field) {
  if (!safeKnowledgeSvg(diagram, 40_000)) invalid(field, 'must be a safe standalone SVG');
  if (/\b(?:display\s*=\s*["']none["']|visibility\s*=\s*["'](?:hidden|collapse)["']|(?:opacity|font-size)\s*=\s*["']0(?:\.0+)?(?:px)?["'])/iu.test(diagram)) {
    invalid(field, 'must not hide diagram labels');
  }
  const viewBox = /<svg\b[^>]*\bviewBox\s*=\s*(["'])([^"']+)\1/u.exec(diagram)?.[2];
  const bounds = viewBox?.trim().split(/[\s,]+/u).map(Number);
  if (bounds?.length !== 4 || !bounds.every(Number.isFinite) || bounds[2] <= 0 || bounds[3] <= 0) {
    invalid(field, 'needs a positive SVG viewBox');
  }
  const tags = /<(\/)?([A-Za-z][A-Za-z0-9_.:-]*)(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*(\/)?>/gu;
  const stack = [];
  let end = 0;
  let seenRoot = false;
  for (const match of diagram.matchAll(tags)) {
    const between = diagram.slice(end, match.index);
    if (between.includes('<') || (!stack.length && between.trim())) invalid(field, 'has malformed SVG markup');
    const [, closing, name, selfClosed] = match;
    if (closing) {
      if (stack.pop() !== name || match[0].slice(2, -1).trim() !== name) invalid(field, 'has mismatched SVG markup');
    } else if (!stack.length) {
      if (seenRoot || name !== 'svg' || selfClosed) invalid(field, 'must contain one SVG root');
      seenRoot = true;
      stack.push(name);
    } else if (!selfClosed) {
      stack.push(name);
    }
    end = match.index + match[0].length;
  }
  if (!seenRoot || stack.length || diagram.slice(end).trim()) invalid(field, 'has incomplete SVG markup');
  const labels = [...diagram.matchAll(/<text(?:\s[^>]*)?>([\s\S]*?)<\/text\s*>/gu)]
    .map(match => match[1].replace(/<[^>]*>/gu, ''));
  if (!labels.some(label => /\p{Script=Han}/u.test(label))) invalid(field, 'must contain visible Chinese text labels');
  if (!/<(?:path|line|polyline|polygon|rect|circle|ellipse)\b/u.test(diagram)) {
    invalid(field, 'must contain diagram geometry as well as labels');
  }
}

function assertDistinct(entries, key, field) {
  const values = new Set();
  for (const entry of entries) {
    const value = entry[key].normalize('NFKC').replace(/\s+/gu, '');
    if (values.has(value)) invalid(field + '.' + key, 'must distinguish the entries');
    values.add(value);
  }
}

export function validateGeneratedLesson(raw, expected) {
  const input = exactObject(raw, allowed.envelope, 'proposal');
  if (!expected || !['junior', 'senior'].includes(expected.stage) ||
      !['cn', 'math', 'en', 'phys', 'chem', ...(expected.stage === 'senior' ? ['bio', 'hist', 'geo', 'politics'] : [])].includes(expected.subjectKey)) {
    invalid('expected', 'must describe a reviewed textbook scope');
  }
  assertExactLocator(input, expected);
  const authored = input.lessonGuide;
  inspectLessonShape(authored);
  assertSafeLanguage(authored, expected.subjectKey);
  const textbookRef = [expected.edition, expected.bookTitle, expected.chapterTitle, expected.sectionTitle,
    Number.isSafeInteger(expected.verifiedPage) && expected.verifiedPage > 0 ? '印刷第' + expected.verifiedPage + '页' : ''].filter(Boolean).join(' · ');
  const lessonGuide = normalizeKnowledgeLesson(authored, { subjectKey: expected.subjectKey, textbookRef, sourceUrl: expected.sourceUrl });
  assertDistinct(lessonGuide.topics, 'title', 'lessonGuide.topics');
  assertDistinct(lessonGuide.models, 'title', 'lessonGuide.models');
  lessonGuide.topics.forEach((topic, index) => {
    const field = 'lessonGuide.topics[' + index + ']';
    if (!topic.studyGuide.methods.answerTemplate) invalid(field + '.methods.answerTemplate', 'must contain a usable answer template');
    assertSvg(topic.svgDiagram, field + '.svgDiagram');
  });
  lessonGuide.models.forEach((model, index) => {
    const field = 'lessonGuide.models[' + index + ']';
    assertSvg(model.svgDiagram, field + '.svgDiagram');
    if ((authored.models[index].authoredPractice?.length || 0) !== (model.authoredPractice?.length || 0)) {
      invalid(field + '.authoredPractice', 'was not preserved by the runtime normalizer');
    }
  });
  return { sectionId: expected.sectionId, textbookRef, sourceUrl: expected.sourceUrl, lessonGuide };
}
