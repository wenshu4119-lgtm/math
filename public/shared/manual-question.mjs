import { gradeAnswerSmart, gradeSmartFields } from './grade-answer-smart.mjs';

export function splitManualMath(input) {
  const source = String(input ?? '');
  const parts = [];
  let delimiter = '', start = 0;
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\\') { i++; continue; }
    if (source[i] !== '$') continue;
    if (!delimiter) {
      if (i > start) parts.push({ text: source.slice(start, i), math: false, display: false });
      delimiter = source[i + 1] === '$' ? '$$' : '$';
      start = i + delimiter.length;
      i = start - 1;
    } else if (source.startsWith(delimiter, i)) {
      const text = source.slice(start, i);
      parts.push({ text, math: true, display: delimiter === '$$',
        ...(!text.trim() ? { error: '公式不能为空' } : {}) });
      start = i + delimiter.length;
      i = start - 1;
      delimiter = '';
    }
  }
  if (delimiter) parts.push({ text: source.slice(start), math: true, display: delimiter === '$$', error: '缺少结束符 ' + delimiter });
  else if (start < source.length) parts.push({ text: source.slice(start), math: false, display: false });
  return parts;
}

export const manualMathOptions = Object.freeze({ throwOnError: true, trust: false, maxExpand: 500, maxSize: 20, strict: 'ignore' });

export function validateManualQuestion(draft, katex) {
  const issues = [];
  const issue = (field, message) => issues.push({ field, message });
  let mathCount = 0;
  function check(field, value, label, required = true, max = 10000) {
    if (typeof value !== 'string' || !value.trim()) {
      if (required) issue(field, '请填写' + label);
      return;
    }
    if (value.length > max) return issue(field, label + '不能超过 ' + max + ' 字');
    for (const part of splitManualMath(value)) {
      if (!part.math) continue;
      if (part.error) return issue(field, label + '中' + part.error);
      if (++mathCount > 160 || part.text.length > 2000) return issue(field, label + '中的公式过多或过长');
      if (!katex?.renderToString) return issue(field, '请等待公式组件加载完成');
      try {
        katex.renderToString(part.text, { ...manualMathOptions, displayMode: part.display });
      } catch (e) {
        return issue(field, label + '公式有误，' + e.message.slice(0, 170));
      }
    }
  }
  const { type, answers, options } = draft;
  if (!['single', 'multiple', 'solution', 'blank'].includes(type)) issue('type', '请选择题型');
  check('stem', draft.stem, '题干正文');
  if (!Array.isArray(answers) || !answers.length || answers.length > 20) issue('answers', '请填写 1 至 20 项标准答案');
  else if (type === 'single' || type === 'multiple') {
    if (!Array.isArray(options) || options.length < 4 || options.length > 6) issue('options', '请填写 A 至 D，最多可添加到 F');
    else {
      options.forEach((option, i) => check('options.' + i, option, '选项 ' + 'ABCDEF'[i], true, 2000));
      if (new Set(answers).size !== answers.length || answers.some(a => typeof a !== 'string' || a.length !== 1 ||
          !'ABCDEF'.slice(0, options.length).includes(a))) issue('answers', '答案必须与当前选项对应');
    }
    if (type === 'single' && answers.length !== 1) issue('answers', '请选择一个正确选项');
    if (type === 'multiple' && answers.length < 2) issue('answers', '多选题请至少选择两个正确选项');
  } else {
    if (type === 'solution' && answers.length !== 1) issue('answers', '解答题请填写一份完整答案');
    if (type === 'blank' && !['ordered', 'alternatives'].includes(draft.answerMode)) issue('answerMode', '请选择填空匹配方式');
    answers.forEach((a, i) => check('answers.' + i, a, '标准答案' + (answers.length > 1 ? i + 1 : '')));
  }
  check('analysis', draft.analysis, draft.target === 'handout' ? '零基础分步推导' : '核心解析', true, 20000);
  check('pitfall', draft.pitfall, '易错点与避坑提醒', draft.target === 'handout');
  if (draft.target === 'handout') {
    check('knowledge', draft.knowledge, '关联公式与核心知识点');
    check('guide', draft.guide, '破题思维引导');
  }
  return issues;
}

export function gradeManualAnswer(draft, submitted) {
  const { type, answers = [], subjectKey = 'math', stem } = draft;
  const options = { subject: subjectKey || 'math', prompt: stem, questionType: type,
    requireSteps: draft.requireSteps === true, stepByStep: draft.stepByStep,
    choice: type === 'single' || type === 'multiple', maxChoice: 'ABCDEF'[(draft.options?.length || 6) - 1] };
  const scalar = Array.isArray(submitted) ? submitted.join(options.choice ? '' : '；') : String(submitted ?? '');
  if (options.choice) return gradeAnswerSmart(scalar, answers.join(''), options);
  if (type === 'blank' && answers.length > 1) {
    if (draft.answerMode === 'alternatives') {
      const grades = answers.map(expected => gradeAnswerSmart(scalar, expected, options));
      return grades.find(grade => grade.correct) || grades.find(grade => grade.pendingReview) || grades[0];
    }
    return gradeSmartFields(Array.isArray(submitted) ? submitted : scalar.split(/[;；\n]/).map(s => s.trim()), answers, options);
  }
  return gradeAnswerSmart(scalar, answers[0], options);
}

