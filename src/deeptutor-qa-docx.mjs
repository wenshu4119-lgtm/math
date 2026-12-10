import { DocxDocument, formatMathToDocxText, sanitizeDocxFileName } from '../docx-builder.mjs';

const STAGES = { senior: '高中全脱产', junior: '初中关联知识补充' };
const SUBJECTS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };

function addNotes(document, text) {
  const paragraphs = formatMathToDocxText(text).split(/\r?\n/);
  for (const paragraph of paragraphs) {
    const line = paragraph.trim();
    if (!line || /^(```|~~~)/.test(line)) continue;
    document.addParagraph(line
      .replace(/^#{1,6}\s+/, '')
      .replace(/^>\s?/, '')
      .replace(/^[-*+]\s+/, '• ')
      .replace(/\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`/g, (_, strong, emphasis, code) => strong || emphasis || code));
  }
}

export function buildDeepTutorDocx(session) {
  const document = new DocxDocument();
  document.addParagraph('深度答疑笔记', { bold: true, color: '242424', sizeHalfPt: 34, spaceAfter: 140 });
  const scope = [STAGES[session.stage], SUBJECTS[session.subjectKey], session.nodeTitle].filter(Boolean);
  if (scope.length) document.addParagraph(scope.join(' · '));
  if (session.title) document.addParagraph(session.title);

  for (const [index, turn] of (session.messages || []).entries()) {
    document.addHeading(1, index === 0 ? '原始问题' : `追问 ${index}`);
    addNotes(document, turn.questionText);
    for (const part of turn.sections || []) {
      document.addHeading(2, part.title);
      addNotes(document, part.markdown);
    }
    const { practice, practiceResult } = turn;
    if (practice) {
      document.addHeading(3, '随堂自测题');
      addNotes(document, practice.stemText);
      const diagram = practice.diagramSvg && document.addQuestionImage({ svg: practice.diagramSvg, description: '自测题配图' });
      if (!diagram && practice.imageUrl) document.addParagraph('自测题配图见答疑工作台。');
      for (const [optionIndex, choice] of (practice.options || []).entries()) {
        const label = typeof choice === 'object' ? choice.label || String.fromCharCode(65 + optionIndex) : String.fromCharCode(65 + optionIndex);
        const text = typeof choice === 'object' ? choice.text : String(choice);
        addNotes(document, new RegExp(`^${label}[.．、)）]`, 'i').test(text) ? text : `${label}. ${text}`);
      }
    }
    if (practiceResult) {
      document.addParagraph(practiceResult.correct ? '作答正确' : '本次作答有误', { bold: true });
      if (practiceResult.correctAnswer) document.addParagraph(`参考答案 ${practiceResult.correctAnswer}`);
      addNotes(document, practiceResult.analysisText);
    }
  }

  const fileName = sanitizeDocxFileName(`${String(session.title || '本次').slice(0, 45)}-深度答疑笔记.docx`);
  return { bytes: document.toUint8Array(), fileName };
}
