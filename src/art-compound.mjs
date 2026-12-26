import { isGiveUpAnswer, classifyRecitationStatus } from '../public/shared/recitation-key-points.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';

function numbered(text) {
  const raw = String(text ?? '');
  const markers = [...raw.matchAll(/(?<![a-z_])[（(]\s*([1-9]\d?|[Il])\s*[）)]/gu)];
  const parts = [];
  for (const marker of markers) {
    const n = Number(marker[1]) || 1;
    if (n !== parts.length + 1) continue;
    parts.push(marker);
  }
  return parts.map((m,i) => raw.slice(m.index + m[0].length, parts[i+1]?.index).trim());
}

// A range in an OCR stem may be the only surviving indication of the
// number of questions. Send only the count to an open quiz.
export function compoundCount(row) {
  if (row.grading_mode === 'choice') return 0;
  const stem = String(row.stem ?? '').normalize('NFKC');
  const range = stem.match(/\(\s*1\s*\)\s*(?:[-~—–至到…]+|、(?=\s*\(\d+\)\s*[题问]))\s*\(\s*(\d{1,2})\s*\)/u);
  const n = Math.max(Number(range?.[1]) || 0, numbered(stem).length, numbered(row.answer).length);
  return n >= 2 && n <= 20 ? n : 0;
}

export function scoreCompound(row, question, answer, ink, gaveUp) {
  const n = question.subquestionCount;
  const refs = numbered(row.answer);
  const typed = Array.isArray(answer) ? answer : numbered(answer);
  if (!typed.length && answer) typed.push(answer);
  const values = Array.from({ length:n }, (_,i) => ink ? '手写作答' : typed[i]?.trim() || '');
  const canCompare = refs.length === n && refs.every(Boolean) || question.solutionImages.some(Boolean);
  const attempted = !gaveUp && (Boolean(ink) || values.some(v => !isGiveUpAnswer(v)));
  const shortKeys = refs.every(ref => /^(?:[A-H]{1,4}|[-+]?\d+(?:\.\d+)?%?)$/u.test(ref));
  const objective = !ink && (row.grading_mode !== 'rubric' || shortKeys) && refs.length === n && refs.every(Boolean);
  const needsSelfCheck = attempted && !objective && canCompare;
  const parts = values.map((value,i) => {
    const expected = refs[i] || (canCompare ? '请核对原书答案图中对应小问' : '标答不完整，请反馈');
    const correct = Boolean(attempted && objective && !isGiveUpAnswer(value) &&
      gradeAnswerSmart(value, expected, { subject:row.subject_key, questionType:'填空' }).correct);
    return { submitted:value || null, expected, correct,
      feedback: needsSelfCheck ? '请逐问核对' : correct ? '命中 1/1 个采分点' : '命中 0/1 个采分点' };
  });
  const keyPoints = parts.map((p,index) => ({ id:'p'+index, index, blankIndex:index,
    text:'第 ('+(index+1)+') 问', hit:p.correct }));
  const missed = keyPoints.filter(pt => !pt.hit);
  const hitCount = n - missed.length;
  const status = classifyRecitationStatus({ hitCount, totalCount:n, gaveUp });
  const correct = status.cardStatus === 'passed';
  return { ...question, content:question.stem, teacherContent:row.answer, ...status, correct, graded:true,
    score:Number(correct), maxScore:1, statusSource:needsSelfCheck ? 'self' : 'rule',
    gradeSource:needsSelfCheck ? '待逐问自查' : '规则采分点', needsSelfCheck, canSelfCheck:needsSelfCheck,
    selfChecked:false, keyPoints, parts, hitCount, totalCount:n,
    missedPoints:missed.map(pt => pt.text), missedPointIndexes:missed.map(pt => pt.index+1),
    studentAnswer:ink ? { type:'handwriting' } : values, ...(ink && { reviewInk:ink }), unanswered:!attempted };
}
