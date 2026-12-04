import { containsEnglishAudio } from './src/english-written-scope.mjs';

const CONTENT_ID = /^[A-Za-z0-9_:-]{1,128}$/u;
const MAX_SVG_LENGTH = 40000;
const SAFE_SVG_TAGS = new Set([
  'svg', 'title', 'desc', 'g', 'defs', 'marker', 'clipPath', 'path', 'line', 'polyline',
  'polygon', 'rect', 'circle', 'ellipse', 'text', 'tspan'
]);
const verifiedQuestionHeadings = {
  foundation: '教材知识全解（基础帮）',
  methods: '原理图解与二级结论（方法帮）',
  example: '左讲右例·典型母题精析（例题帮）',
  pitfalls: '易错易混警示（易错帮）'
};

const authoredHeadings = {
  foundation: '大白话秒懂（基础帮）',
  methods: '原理图解与方法口诀（方法帮）',
  example: '左讲右例·教材经典例题精析（例题帮）',
  pitfalls: '常见挖坑对比（易错帮）'
};

function invalid(field) {
  throw new TypeError('Invalid study guide field: ' + field);
}

function object(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(field);
  return value;
}

function text(value, field, max = 1200, optional = false) {
  if (value == null && optional) return '';
  if (typeof value !== 'string') invalid(field);
  const result = value.trim();
  if ((!optional && !result) || result.length > max || /[\x00-\x08\x0B\x0C\x0E-\x1F]/u.test(result)) invalid(field);
  return result;
}

function fields(input, path, schema) {
  const source = object(input, path);
  return Object.fromEntries(Object.entries(schema).map(([name, limit]) => [
    name, text(source[name], path + '.' + name, Math.abs(limit), limit < 0)
  ]));
}

function items(value, path, schema, min, max) {
  if ((value == null) && min === 0) return [];
  if (!Array.isArray(value) || value.length < min || value.length > max) invalid(path);
  return value.map((item, index) => fields(item, path + '[' + index + ']', schema));
}

// Restricts stored diagrams to local, static SVG elements.
export function safeKnowledgeSvg(value, maxLength = 100000) {
  const svg = typeof value === 'string' ? value.trim() : '';
  if (svg.length > maxLength || !/^<svg\b[\s\S]*<\/svg>$/u.test(svg)) return '';
  const sanitized = svg.replace(/\bmarker-(?:start|mid|end)\s*=\s*(["'])url\(#[A-Za-z_][\w.-]*\)\1/g, '');
  if (/<[!?]|\b(?:on[\w:-]+|(?:xlink:)?href|style)\s*=|url\s*\(|(?:javascript|data):|&(?!amp;|lt;|gt;|quot;|apos;)/i.test(sanitized)) return '';
  if ([...svg.matchAll(/<\/?([^\s/>]+)/g)].some(([, name]) => !SAFE_SVG_TAGS.has(name))) return '';
  return svg;
}

export function normalizeKnowledgeStudyGuide(input) {
  const guide = object(input, 'studyGuide');
  const foundation = object(guide.foundation, 'foundation');
  const methods = object(guide.methods, 'methods');
  const example = object(guide.example, 'example');
  const origin = text(example.origin, 'example.origin', 30, true);
  if (origin && !['authored', 'past_exam'].includes(origin)) invalid('example.origin');
  const options = example.options ?? [];
  if (!Array.isArray(options) || options.length > 12) invalid('example.options');
  const titled = { title: 160, body: 1800 };
  const rules = items(foundation.rules, 'foundation.rules', titled, 2, 16);
  const definition = fields(foundation, 'foundation', { principle: 1800, referenceNote: -650 });
  const highlight = foundation.keywords ?? [];
  if (!Array.isArray(highlight) || highlight.length > 20) invalid('foundation.keywords');
  const keywords = [...new Set(highlight.map((value, index) => text(value, 'foundation.keywords[' + index + ']', 80)))];
  const visible = [definition.principle, ...rules.flatMap(rule => [rule.title, rule.body])];
  if (keywords.some(keyword => !visible.some(part => part.includes(keyword)))) invalid('foundation.keywords');
  return {
    foundation: { ...definition, rules, ...(keywords.length ? { keywords } : {}) },
    methods: {
      ...fields(methods, 'methods', { explanation: 2400, diagramAlt: 350, formula: -1000, conditions: -900, mnemonic: -350, answerTemplate: -2200 }),
      variables: items(methods.variables, 'methods.variables', { label: 120, description: 500 }, 0, 16),
      applicationSteps: items(methods.applicationSteps, 'methods.applicationSteps', titled, 0, 3)
    },
    example: {
      ...fields(example, 'example', { stem: 18000, answer: 3600, scoring: 2200 }),
      steps: items(example.steps, 'example.steps', { ...titled, comment: 1200 }, 2, 16),
      ...(origin ? { origin } : {}),
      ...(options.length ? { options: options.map((option, index) => text(option, 'example.options[' + index + ']', 2500)) } : {})
    },
    pitfalls: items(guide.pitfalls, 'pitfalls', { trap: 800, correct: 1200 }, 2, 16),
    pitfallAnalysis: items(guide.pitfallAnalysis, 'pitfallAnalysis', titled, 2, 16),
    pitfallMnemonic: text(guide.pitfallMnemonic, 'pitfallMnemonic', 350)
  };
}

function sourceLink(value, field) {
  const address = text(value, field, 2048);
  let url;
  try { url = new URL(address); } catch { invalid(field); }
  if (url.protocol !== 'https:' || url.username || url.password) invalid(field);
  return address;
}

const normalizeQuestionText = value => String(value ?? '').replace(/\s+/gu, ' ').trim();

export function matchesKnowledgeQuestionStem(reviewed, canonical) {
  const reviewedStem = normalizeQuestionText(reviewed);
  return Boolean(reviewedStem && reviewedStem === normalizeQuestionText(canonical));
}

export async function fingerprintKnowledgeMother(row) {
  const options = Array.isArray(row.options_json) ? row.options_json : JSON.parse(row.options_json || '[]');
  if (!Array.isArray(options)) invalid('mother question options');
  const sourceParts = [
    row.q_id, row.stage, row.subject_key, row.manual_node_id, row.question_type, row.stem_text,
    row.answer_text, row.source_file_name, row.paper_year, row.paper_region
  ].map(normalizeQuestionText);
  const stable = JSON.stringify([sourceParts, options, String(row.diagram_svg || '').trim(), String(row.image_url || '').trim()]);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stable)));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function normalizeKnowledgeSupplement(input, { subjectKey } = {}) {
  const supplement = object(input, 'supplement');
  const { kbId, textbookRef } = fields(supplement, 'supplement', { kbId: 128, textbookRef: 500 });
  if (!CONTENT_ID.test(kbId)) invalid('kbId');
  const svgDiagram = safeKnowledgeSvg(supplement.svgDiagram, MAX_SVG_LENGTH);
  if (!/<(?:path|line|polyline|polygon|rect|circle|ellipse|text)\b/u.test(svgDiagram)) invalid('svgDiagram');
  const studyGuide = normalizeKnowledgeStudyGuide(supplement.studyGuide);
  const authored = studyGuide.example.origin === 'authored';
  const source = text(supplement.sourceUrl, 'sourceUrl', 2048, authored);
  const sourceUrl = source ? sourceLink(source, 'sourceUrl') : '';
  let mother = {};
  if (authored) {
    if (!studyGuide.methods.mnemonic) invalid('methods.mnemonic');
    if (['motherQuestionId','motherSourceRef','motherSourceUrl','motherFingerprint'].some(name => supplement[name])) {
      invalid('authored example cannot claim a D1 source');
    }
  } else {
    const { motherQuestionId, motherSourceRef } = fields(supplement, 'supplement', { motherQuestionId: 128, motherSourceRef: 500 });
    if (!CONTENT_ID.test(motherQuestionId)) invalid('motherQuestionId');
    const motherSourceUrl = sourceLink(supplement.motherSourceUrl, 'motherSourceUrl');
    const motherFingerprint = text(supplement.motherFingerprint, 'motherFingerprint', 64, true);
    if (motherFingerprint && !/^[a-f0-9]{64}$/u.test(motherFingerprint)) invalid('motherFingerprint');
    mother = { motherQuestionId, motherSourceRef, motherSourceUrl, ...(motherFingerprint ? { motherFingerprint } : {}) };
  }
  if (subjectKey === 'en' && containsEnglishAudio([
    textbookRef, mother.motherSourceRef, JSON.stringify(studyGuide), svgDiagram
  ].join(' '))) invalid('written English scope');
  return { kbId, textbookRef, sourceUrl, svgDiagram, studyGuide, ...mother };
}

function appendHighlighted(manual, value, keywords, { keepNext = false } = {}) {
  if (!keywords.length) {
    manual.addParagraph(value, { keepNext });
    return;
  }
  const pattern = keywords.slice().sort((a, b) => b.length - a.length)
    .map(keyword => keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const segments = value.split(new RegExp('(' + pattern + ')', 'gu')).filter(Boolean);
  manual.addRichParagraph(segments.map(text => ({ text, bold: keywords.includes(text) })), { keepNext });
}

const guideParts = {
  foundation(manual, {studyGuide: guide,textbookRef,sourceUrl,motherSourceRef}, includeTextbookSource) {
    const authored = guide.example.origin === 'authored';
    const keywords = guide.foundation.keywords || (authored ? [] : ['同种均匀']);
    appendHighlighted(manual, guide.foundation.principle, keywords);
    if (includeTextbookSource) {
      manual.addParagraph(guide.foundation.referenceNote ? textbookRef + '。' + guide.foundation.referenceNote : textbookRef);
      if ((authored || motherSourceRef) && sourceUrl) manual.addParagraph(sourceUrl, { literalText: true });
    } else if (guide.foundation.referenceNote) {
      manual.addParagraph(guide.foundation.referenceNote);
    }
    for (const rule of guide.foundation.rules) {
      manual.addParagraph(rule.title, { bold: true, keepNext: true });
      appendHighlighted(manual, rule.body, keywords);
    }
  },
  methods(manual, {studyGuide: guide,svgDiagram}, includeTextbookSource) {
    if (svgDiagram) manual.addQuestionImage({ svg: svgDiagram, description: guide.methods.diagramAlt, keepNext: true });
    manual.addParagraph(guide.methods.explanation || guide.methods.similarity);
    if (guide.methods.formula) manual.addParagraph(guide.methods.formula, { bold: true });
    for (const field of guide.methods.variables || []) manual.addParagraph(field.label + '为' + field.description + '。');
    if (guide.methods.conditions) manual.addParagraph(guide.methods.conditions);
    if (guide.methods.applicationSteps?.length) {
      manual.addParagraph('三步解题通法', { bold: true, keepNext: true });
      for (const step of guide.methods.applicationSteps) manual.addParagraph(step.title + '。' + step.body);
    }
    if (guide.methods.answerTemplate) {
      manual.addParagraph('答题模板', { bold: true, keepNext: true });
      manual.addParagraph(guide.methods.answerTemplate);
    }
    if (guide.methods.mnemonic) manual.addParagraph(guide.methods.mnemonic, { bold: true });
  },
  example(manual, {studyGuide: guide,motherSourceRef,motherSourceUrl}, includeTextbookSource) {
    const authored = guide.example.origin === 'authored';
    if (authored) manual.addParagraph('原创教材例题', { bold: true, keepNext: true });
    if (motherSourceRef) manual.addParagraph(motherSourceRef, { bold: true, keepNext: true });
    if (motherSourceUrl) manual.addParagraph(motherSourceUrl, { literalText: true, keepNext: true });
    manual.addParagraph(motherSourceRef ? guide.example.stem : guide.example.stem + '。', { keepNext: true });
    for (const option of guide.example.options || []) manual.addParagraph(option, { keepNext: true });
    manual.addTable({
      headers: ['规范作答', '边批与采分'],
      rows: guide.example.steps.map(step => [step.title + '。' + step.body, step.comment]),
      colWidthsPct: [63, 37], cellSizeHalfPt: 24
    });
    manual.addParagraph(guide.example.answer, { bold: true, keepNext: true });
    manual.addParagraph(guide.example.scoring);
  },
  pitfalls(manual, {studyGuide: guide}, includeTextbookSource) {
    manual.addTable({
      headers: ['易错说法', '正确理解'],
      rows: guide.pitfalls.map(item => [item.trap, item.correct]), cellSizeHalfPt: 24
    });
    manual.addParagraph('错因深度剖析', { bold: true, keepNext: true });
    for (const analysis of guide.pitfallAnalysis) {
      manual.addParagraph(analysis.title, { bold: true, keepNext: true });
      manual.addParagraph(analysis.body);
    }
    manual.addParagraph('一句话避坑口诀', { bold: true, keepNext: true });
    manual.addParagraph(guide.pitfallMnemonic, { bold: true });
  }
};

export function appendKnowledgeStudyGuidePart(manual, details, part, { includeTextbookSource = true } = {}) {
  guideParts[part](manual, details, includeTextbookSource);
}

export function appendKnowledgeStudyGuide(manual, details) {
  const headings = details.studyGuide.example.origin === 'authored' ? authoredHeadings : verifiedQuestionHeadings;
  for (const [part,title] of Object.entries(headings)) {
    manual.addParagraph(title, {
      bold: true, sizeHalfPt: 30, color: '1B365D', spaceBefore: 180, spaceAfter: 70, keepNext: true
    });
    appendKnowledgeStudyGuidePart(manual, details, part);
  }
}
