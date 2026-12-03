import { classicalGroups } from './knowledge-classical.mjs';
import { poetryCards, readingCards, bookCards } from './knowledge-cn.mjs';
import { tenseCards, passiveCards, clauseCards } from './knowledge-en-grammar.mjs';
import { verbCards, writingThemes, writingSkills } from './knowledge-en-practice.mjs';

const CN_STANDARD = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582344386456.pdf';
const EN_STANDARD = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf';
const VOLUMES = ['七年级上册', '七年级下册', '八年级上册', '八年级下册', '九年级上册', '九年级下册'];

function card(subject, topic, index, node, type, title, summary, textbookRef, content, traps, svgDiagram = '') {
  const code = subject === '语文' ? 'cn' : 'en';
  return {
    key: `${code}-${topic}-${String(index + 1).padStart(2, '0')}`,
    subject,
    topic,
    nodeId: `junior_${code}_${node}`,
    type,
    title,
    summary,
    textbookRef,
    content: content.join('\n'),
    traps,
    svgDiagram,
    sourceUrl: code === 'cn' ? CN_STANDARD : EN_STANDARD,
  };
}

function xml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function storyMap(labels, title) {
  const boxes = labels.map((label, index) => {
    const top = 4 + index * 55;
    const line = index < labels.length - 1
      ? `<path d="M180 ${top + 39}v13m-4-5 4 5 4-5" fill="none" stroke="#365278" stroke-width="2"/>`
      : '';
    return `<rect x="28" y="${top}" width="304" height="39" rx="9" fill="#e9f1fb" stroke="#7b9db9"/><text x="180" y="${top + 24}" text-anchor="middle" fill="#173557" font-size="15">${xml(label)}</text>${line}`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 212" role="img"><title>${xml(title)}</title><desc>${xml(labels.join('，随后'))}</desc>${boxes.join('')}</svg>`;
}

function chinese() {
  const poems = poetryCards.map(([volume, name, line, characters, rule, exercise, key], index) => (
    card('语文', 'poetry', index, `c11_i${volume}`, '易错雷区',
      `《${name}》易错字｜${characters}`, rule, `统编版初中语文·${VOLUMES[volume - 1]}《${name}》`,
      [`原句｜${line}`, `记忆依据｜${rule}`, `遮字默写｜${exercise}`, `答案｜${key}`],
      [{ trap: '凭读音写同音字，忽略字义和词语搭配。', correct: `${line} ${rule}` }])
  ));
  const words = classicalGroups.map(([topic, ...group], index) => {
    const explanations = group.flatMap(([word, meanings, first, second]) => [
      `【${word}】${meanings}`,
      `例一｜${first}`,
      `例二｜${second}`,
    ]);
    const review = group.map(([word, , first, second]) => (
      `比较“${first.split('｜')[0]}”和“${second.split('｜')[0]}”中的“${word}”`
    ));
    const meaningPairs = group.map(([word, meanings]) => `${word}：${meanings}`).join('；');
    return card('语文', 'classical', index, 'c6_i7', '核心概念',
      `文言实词｜${group.map(([word]) => word).join('、')}（${topic}）`,
      `${meaningPairs}。利用词性、受事对象或上下文辨义。`,
      '统编版初中语文·文言实词专题（课内外对读，篇名随例句标注）',
      [...explanations, `自测｜先遮住释义，${review.join('；')}。`, `答案｜${meaningPairs}。`],
      group.map(([word, , first, second]) => ({
        trap: `两个语境中的“${word}”沿用同一个释义。`,
        correct: `${first.split('｜')[2]}；${second.split('｜')[2]}。`,
      })));
  });
  const reading = readingCards.map(([chapter, item, title, summary, exercise, trap, correct], index) => (
    card('语文', 'reading', index, `c${chapter}_i${item}`, '答题模板',
      title, summary, '统编版初中语文·现代文阅读与鉴赏（原创微文本迁移）',
      [`题型提示｜${title}`, `答题要点｜${summary}`, `材料与示范｜${exercise}`, `检查答案｜${correct}`], [{ trap, correct }])
  ));
  const books = bookCards.map(([book, focus, ref, map, summary, trap, correct], index) => (
    card('语文', 'book', index, `c5_i${index + 1}`, '图解模型',
      `《${book}》人物与情节｜${focus}`, summary,
      `统编版初中语文·整本书阅读《${book}》｜${ref}`,
      [`情节链｜${map.join(' → ')}`, `人物或主题｜${summary}`, '自测｜从图中选两个相邻节点，说明前一节点如何推动后一个节点或改变人物处境。', `核对要点｜${correct}`],
      [{ trap, correct }], storyMap(map, focus))
  ));
  return [...poems, ...words, ...reading, ...books];
}

function english() {
  const lesson = (topic, type) => ([node, title, ref, summary, rule, example, exercise, key, trap], index) => (
    card('英语', topic, index, node, type,
      title, summary, ref.startsWith('人教版') ? ref : `人教版初中英语（新目标）·${ref}`,
      [`判定与结构｜${rule}`, `中英对照｜${example}`, `练习｜${exercise}`, `答案｜${key}`],
      [{ trap, correct: key }])
  );
  const irregular = verbCards.map(([title, forms, example, exercise, key, trap], index) => (
    card('英语', 'irregular', index, 'c9_i1', '核心概念',
      `不规则动词｜${title}`, '按“原形→过去式→过去分词”分组记忆，在句中分别检查时态与句法功能。',
      '人教版初中英语（新目标）·七年级下册 Unit 11；八年级下册 Unit 8；不规则动词表',
      [`变形表｜${forms}`, `中英对照｜${example}`, `练习｜${exercise}`, `答案｜${key}`], [{ trap, correct: key }])
  ));
  const themes = writingThemes.map(([title, ref, summary, opening, detail, closing, exercise, trap, correct], index) => (
    card('英语', 'writing-theme', index, 'c20_i16', '答题模板',
      `书面表达主题金句｜${title}`, summary, `人教版初中英语（新目标）·${ref}`,
      [`第一段·引出情境｜${opening}`, `第二段·给出行动或细节｜${detail}`, `第三段·总结、回应或发出倡议｜${closing}`, `迁移练习｜${exercise}`],
      [{ trap, correct }])
  ));
  return [
    ...tenseCards.map(lesson('tense', '核心概念')),
    ...passiveCards.map(lesson('passive', '核心概念')),
    ...clauseCards.map(lesson('clause', '核心概念')),
    ...irregular,
    ...themes,
    ...writingSkills.map(lesson('writing-skill', '答题模板')),
  ];
}

export function buildKnowledge() {
  const cn = chinese();
  const en = english();
  const cards = [...cn, ...en];
  const classicalWords = classicalGroups.flatMap(([, ...entries]) => entries.map(([word]) => word));
  if (cn.length !== 80 || en.length !== 80 || new Set(classicalWords).size !== 70
    || classicalWords.length !== 70 || new Set(cards.map(({ key }) => key)).size !== cards.length) {
    throw new Error('初中知识卡数量、标识或实词覆盖校验失败。');
  }
  return cards;
}
