const numeral = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 七: 7, 八: 8, 九: 9 };
const upperTerms = { 上: 'a', 中: 'b', 下: 'c' };
const orderOfTerm = { 上: 1, 中: 2, 下: 3 };
const grade8PhysicsChapters = [
  '第一章 机械运动', '第二章 声现象', '第三章 物态变化',
  '第四章 光现象', '第五章 透镜及其应用', '第六章 质量与密度'
];

export function knowledgeTitle(value) {
  return value.replace(/(?:\s*【\s*[0-9０-９零〇一二三四五六七八九十百千万两]+\s*大\s*题型\s*】)+\s*$/u, '').trimEnd();
}

export function knowledgeChapterGroup(bookId, sectionTitle) {
  if (bookId !== 'junior_phys_grade8a') return '';
  const number = /^([1-6])[.．]\d+(?=\s|[~～]|$)/u.exec(sectionTitle)?.[1];
  return number ? grade8PhysicsChapters[Number(number) - 1] : '';
}

function parseBook(stage, subjectKey, text) {
  if (stage === 'junior') {
    const grade = /([七八九789])年级\s*[（(]?\s*([上下]|全(?:一)?册)/.exec(text);
    if (!grade) return null;
    const [, gradeText, term] = grade;
    const value = numeral[gradeText] || Number(gradeText);
    const display = '七八九'[value - 7];
    const full = term.startsWith('全');
    return {
      key: `grade${value}${full ? 'full' : term === '上' ? 'a' : 'b'}`,
      title: `${display}年级${full ? '全一册' : term + '册'}`,
      order: value * 3 + (full ? 2 : term === '下' ? 1 : 0)
    };
  }
  const history = subjectKey === 'hist' && /中外历史纲要\s*[（(]\s*([上下])/.exec(text);
  if (history) {
    const term = history[1];
    return { key: `required_${upperTerms[term]}`, title: `必修《中外历史纲要（${term}）》`, order: orderOfTerm[term] };
  }
  const volumes = [...text.matchAll(/(选择性\s*必修|选必|必修)\s*(?:第\s*)?([一二三四五12345上中下])/g)];
  const unique = new Map(volumes.map(([, type, n]) => {
    const optional = type !== '必修';
    const value = numeral[n] || Number(n);
    const key = `${optional ? 'elective' : 'required'}_${value || upperTerms[n]}`;
    const order = (optional ? 10 : 0) + (value || orderOfTerm[n]);
    return [key, { key, order, title: `${optional ? '选择性必修' : '必修'}${value ? `第${'一二三四五'[value - 1]}册` : `${n}册`}` }];
  }));
  return unique.size === 1 ? unique.values().next().value : null;
}

export function resolveKnowledgeBook(chapter, textbookRef = '') {
  const { stage, subjectKey, group = '' } = chapter;
  const canonical = parseBook(stage, subjectKey, group);
  let book = canonical || parseBook(stage, subjectKey, textbookRef);
  if (canonical && stage === 'senior' && subjectKey !== 'hist') {
    book = { ...canonical, title: group };
  } else if (canonical && stage === 'senior' && subjectKey === 'hist' && canonical.key.startsWith('elective_')) {
    book = { ...canonical, title: group };
  }
  if (!book) book = { key: 'review', title: '跨册专题', order: 99 };
  return { id: `${stage}_${subjectKey}_${book.key}`, title: book.title, order: book.order };
}
