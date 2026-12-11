import { gradeScienceAnswer, normalizeScienceAnswer } from './smart-grade-science.mjs';
import { matchesJuniorMathAnswer } from '../../frontend/services/junior-math-answer.js';

export const SMART_PASS_HINT = '关键步骤与核心内容正确，已判定过关';

const scienceSubjects = /^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/i;
const englishSubjects = /^(?:en|eng|english|英语)$/i;
const punctuationType = /标点(?:符号)?(?:专项|辨析|运用|使用|用法|改错|填空|练习|题)|punctuation/i;
const punctuationTask = /(?:只(?:填写|写出|补充|填入)|填写|填入|补全|补上|加上|补写|添加|改正|订正|正确使用|运用)(?:恰当的|适当的|正确的|合适的|下列|相应的|应有的|缺少的|所缺的|所需的|所省略的|\s)*标点(?:符号)?|标点(?:符号)?(?:专项|辨析|用法)/;
const leadConnector = /^(?:(?:参考答案|答案|答)(?:\s*[:：、]|\s*$|(?=首先|其次|因此|所以|由此可知|综上所述))|(?:原因|影响|措施|意义|结果|表现|作用|目的|特点|结论)\s*[:：]|(?:主要表现为|主要体现为|主要包括|主要有|包括|表现为|具体如下|例如|比如|具体来说|首先|其次|再次|然后|随后|最后|总之|因而|因此|由此可知|从而|所以|可见|综上所述|此外|同时|由此可见|这说明了?|这表明了?|这意味着)(?!是以))[\s:：]*/u;
const inlineConnector = /主要表现为|主要体现为|主要包括|具体如下|由此可知|由此可见|综上所述|(?:首先|其次|再次|然后|随后|因此|此外)(?=\p{Script=Han})|(?<!之)所以(?=\p{Script=Han})/gu;
const negation = /(?:并非|不是|不再|不能|不会|不可|并未|没有|未能|无需|不得|否认|难以|拒绝|反对|未|非|无|不)(?:真正|实际|有效|全面|显著|及时|继续|再次|地)*$/u;
const orderedBlanks = /(?:依次|按(?:照)?顺序|分别填|各空)/u;
const workingRequired = /(?:写出|给出|列出)(?:[必要完整详细主要的\s]|关键)*(?:步骤|(?:解答|计算|推导|求解|证明|解题)?过程)|说明理由|证明[：:\s]/u;

const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const stripLabel = value => value.replace(/^\s*(?:参考答案|答案|答)\s*[:：]\s*/u, '');
const width = value => stripLabel(text(value)).normalize('NFKC');
const visiblePunctuation = /(?<=\d)\.(?=\d)|[-−](?=\d)|[\s\p{P}\u200b\u2060\ufeff]/gu;
const compact = value => value.toLowerCase().replace(visiblePunctuation, (part, offset, input) => {
  if (part === '.' && /\d/u.test(input[offset - 1] ?? '') && /\d/u.test(input[offset + 1] ?? '')) return part;
  return /[-−]/u.test(part) && /\d/u.test(input[offset + 1] ?? '') ? '-' : '';
});

function result(correct, method, missing = [], message = '') {
  return {
    correct,
    method,
    missing,
    feedback: message || (correct
      ? (method === 'exact' || method === 'choice' ? '回答正确，已过关' : SMART_PASS_HINT)
      : missing.length ? '请补全或订正：' + missing.join('；') : '请核对核心内容后再试')
  };
}

function choiceLabels(value, maxChoice) {
  const labels = width(value).toUpperCase().trim().replace(/[\s\p{P}或及和]+/gu, '');
  if (!/^[A-Z]+$/.test(labels) || [...labels].some(label => label > maxChoice)) return '';
  return new Set(labels).size === labels.length ? [...labels].sort().join('') : '';
}

function englishWords(value) {
  return value.toLowerCase().replace(/['’‘ʼ]/gu, '')
    .match(/[+\-]?\d+(?:\.\d+)?|[\p{Script=Latin}\p{M}]+|\p{L}|[=<>+×÷√*/^±%]+/gu) || [];
}

function missingEnglish(given, expected) {
  let offset = 0;
  return expected.filter(word => {
    const index = given.indexOf(word, offset);
    if (index < 0) return true;
    offset = index + 1;
    return false;
  });
}

function cleanConnectors(value) {
  let cleaned = value.trim();
  while (leadConnector.test(cleaned)) cleaned = cleaned.replace(leadConnector, '');
  return cleaned.trim();
}

function textPoints(value, strongBreaks = false) {
  return value.split(strongBreaks ? /[\n\r;!?。；！？]+|(?<!\d)\.|\.(?!\d)/u :
    /[\n\r,;!?、。；！？]+|(?<!\d)\.|\.(?!\d)/u)
    .map(clause => cleanConnectors(clause.replace(/^\s*(?:\([0-9一二三四五六七八九十]+\)|[①-⑳]|[0-9]+[、.)])\s*/u, '')))
    .filter(clause => compact(clause));
}

function numberBreaks(value) {
  const beginsWithNumberedList = /^\s*[①-⑳]\s*\p{Script=Han}/u.test(value);
  const marked = beginsWithNumberedList ? value.replace(/[①-⑳]\s*(?=\p{Script=Han})/gu, '\n') : value;
  return marked.replace(/(?:^|[\n\r；;，,])\s*(?:[①-⑳]|[0-9一二三四五六七八九十]+[、.)．]|[（(][0-9一二三四五六七八九十]+[）)])\s*(?=\p{Script=Han})/gu, '\n');
}

function pointKey(value, literal) {
  const key = compact(value.replace(inlineConnector, ''));
  if (literal) return key;
  return key
    .replace(/(奠定|建立|形成|导致|引起|产生|推动|促进|提高|提升|扩大|增加|减少|改善|完善|加强|实现|提供|完成|开辟|开启)了/gu, '$1')
    .replace(/的(?=基础|条件|格局|局面|作用|能力|水平|进程)/gu, '')
    .replace(/提升/gu, '提高');
}

function pointHits(given, expected) {
  let present = false;
  let contradicted = false;
  let start = given.indexOf(expected);
  while (start !== -1) {
    const preceding = given.slice(Math.max(0, start - 14), start);
    const following = given.slice(start + expected.length);
    if (negation.test(preceding) || /^(?:是错误|不正确|不成立)/u.test(following)) contradicted = true;
    else present = true;
    start = given.indexOf(expected, start + expected.length);
  }
  return { present, contradicted };
}

function isPunctuationAnswer(options, expected) {
  return options.punctuationSensitive === true || punctuationType.test(text(options.questionType))
    || punctuationTask.test(text(options.prompt))
    || (!compact(expected) && /\p{P}/u.test(expected));
}

function scienceSteps(options) {
  let analysis = options.detailAnalysis ?? options.detail_analysis_json;
  if (typeof analysis === 'string') {
    try { analysis = JSON.parse(analysis); } catch { analysis = null; }
  }
  return options.stepByStep ?? analysis?.step_by_step;
}

function distinctPoints(reference, literal) {
  const display = new Map();
  // Explicit list/paragraph boundaries keep dependent phrases separated by a comma on the same point.
  const source = width(numberBreaks(reference));
  const coarse = textPoints(source, true);
  for (const point of coarse.length > 1 ? coarse : textPoints(source)) {
    const key = pointKey(point, literal);
    if (key && !display.has(key)) display.set(key, point);
  }
  return [...display];
}

export function gradeAnswerSmart(student, expected, options = {}) {
  const original = stripLabel(text(student)).trim();
  const reference = stripLabel(text(expected)).trim();
  if (!reference || !original) return result(false, 'empty', [], original ? '暂无可自动核验的参考答案' : '请先填写答案');

  if (options.choice) {
    const choice = choiceLabels(reference, options.maxChoice || 'Z');
    if (choice) return choiceLabels(original, options.maxChoice || 'Z') === choice
      ? result(true, 'choice') : result(false, 'choice', [choice]);
  }

  if (isPunctuationAnswer(options, reference)) {
    const keepPunctuation = value => value.normalize('NFC').replace(/\s+/gu, '');
    return keepPunctuation(original) === keepPunctuation(reference)
      ? result(true, 'exact') : result(false, 'punctuation', [reference], '请核对标点符号：' + reference);
  }

  const requireSteps = options.requireSteps === true || workingRequired.test(text(options.prompt));
  if (original === reference && !requireSteps) return result(true, 'exact');
  const key = width(reference);
  const given = width(original);
  const subject = text(options.subject).trim();
  const looksNumeric = /^[-+]?\d+(?:\.\d+)?(?:\s*[%°])?[。.!]?$/u.test(key);
  const scienceSubject = scienceSubjects.test(subject) ? subject : looksNumeric && !englishSubjects.test(subject) ? 'math' : '';
  if (scienceSubject) {
    const scienceKey = normalizeScienceAnswer(reference, { subject: scienceSubject });
    if (!requireSteps && scienceKey && scienceKey === normalizeScienceAnswer(original, { subject: scienceSubject })) {
      return result(true, 'normalized');
    }
    const grade = gradeScienceAnswer(original, reference,
      { subject: scienceSubject, stepByStep: scienceSteps(options), allowUnitless: options.juniorMath === true, requireSteps });
    if (grade?.correct) return result(true, 'science');
    if (grade) return result(false, 'science', grade.missingPoints || grade.missing, grade.feedback);
    const hasIndices = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉_^]/u;
    const symbolOnly = !/\p{Script=Han}/u.test(reference);
    if (symbolOnly && (hasIndices.test(reference) || hasIndices.test(original))) {
      return result(false, 'science', [reference]);
    }
    if (options.juniorMath && matchesJuniorMathAnswer(original, reference)) return result(true, 'science');
    if (symbolOnly && /[A-Za-z]/u.test(reference)) return result(false, 'science', [reference]);
  }

  const english = englishSubjects.test(subject) || (/[A-Za-z]/u.test(key) && !/\p{Script=Han}/u.test(key)
    && !/[\d=<>+×÷√*/^±]/u.test(key));
  if (english) {
    const correctWords = englishWords(key);
    const submittedWords = englishWords(given);
    const correct = Boolean(correctWords.length && correctWords.join(' ') === submittedWords.join(' '));
    if (correct) return result(true, 'normalized');
    const missing = [...new Set(missingEnglish(submittedWords, correctWords))].slice(0, 8);
    return result(false, 'english', missing, missing.length ? '' : '请核对单词的顺序和固定搭配');
  }

  const normalizedKey = compact(key);
  const normalizedGiven = compact(given);
  if (normalizedKey && normalizedGiven === normalizedKey) return result(true, 'normalized');

  const literal = /(?:填空|cloze|blank|默写)/i.test(text(options.questionType));
  const displayPoints = distinctPoints(reference, literal);
  const candidate = pointKey(textPoints(width(numberBreaks(original))).join(''), literal);
  if (displayPoints.length === 1) {
    const [[only, display]] = displayPoints;
    return candidate === only ? result(true, 'key_points') : result(false, 'key_points', [display]);
  }
  if (!displayPoints.length) return result(false, 'unavailable');

  const checks = displayPoints.map(([point]) => pointHits(candidate, point));
  const missing = displayPoints.filter((_, index) => !checks[index].present || checks[index].contradicted);
  const contradicts = checks.some(check => check.contradicted);
  const requiresAll = normalizedKey.length <= 18 || /逐字|按(?:照)?原文|一字不差/u.test(text(options.prompt));
  const keepsOrder = options.ordered === true || orderedBlanks.test(text(options.prompt));
  const ordered = displayPoints.map(([point]) => point).join('');
  const correct = keepsOrder ? candidate === ordered : !contradicts &&
    (displayPoints.length - missing.length) / displayPoints.length >= (requiresAll ? 1 : 0.8);
  if (correct) return result(true, 'key_points');
  return result(false, 'key_points', missing.map(([, point]) => point).slice(0, 8),
    keepsOrder && !missing.length ? '请按题目要求的顺序作答' : '');
}

export function gradeSmartFields(students, expected, options = {}) {
  if (!Array.isArray(students) || !Array.isArray(expected) || !expected.length || students.length !== expected.length) {
    return result(false, 'empty', [], '请按顺序填写全部空格');
  }
  const grades = expected.map((field, index) => gradeAnswerSmart(students[index], field?.answer ?? field, options));
  const missing = grades.flatMap((grade, index) => grade.correct ? [] : ['第 ' + (index + 1) + ' 空 · ' + grade.feedback]);
  if (missing.length) return result(false, 'fields', missing, missing.join('；'));
  return grades.some(grade => grade.feedback === SMART_PASS_HINT) ? result(true, 'normalized') : result(true, 'exact');
}

if (typeof window !== 'undefined') {
  window.gradeAnswerSmart = gradeAnswerSmart;
  window.gradeSmartFields = gradeSmartFields;
}

