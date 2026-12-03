import { cellTopics } from './biology.cell.mjs';
import { geneticsTopics } from './biology.genetics.mjs';
import { regulationTopics } from './biology.regulation.mjs';
import { ecologyTopics } from './biology.ecology.mjs';
import { engineeringTopics } from './biology.engineering.mjs';
import { challenges } from './biology.challenges.mjs';

const volumes = [
  ['必修1《分子与细胞》', '必修1 分子与细胞'],
  ['必修2《遗传与进化》', '必修2 遗传与进化'],
  ['选择性必修1《稳态与调节》', '选择性必修1 稳态与调节'],
  ['选择性必修2《生物与环境》', '选择性必修2 生物与环境'],
  ['选择性必修3《生物技术与工程》', '选择性必修3 生物技术与工程']
];
const pdfRoot = 'https://raw.githubusercontent.com/TapXWorld/ChinaTextbook/master/';
const xml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function diagram(title, labels, chapter, leaf) {
  const label = (value, x, y) => `<text x="${x}" y="${y}" text-anchor="middle" fill="#162950" font-size="16" font-family="sans-serif">${xml(value)}</text>`;
  const box = (x, y, heading, fill) => `<rect x="${x - 75}" y="${y - 18}" width="150" height="36" rx="9" fill="${fill}" stroke="#5f79a8"/>${label(heading, x, y + 5)}`;
  const right = (x, y) => `<path d="M${x} ${y}h33m-7-5 7 5-7 5" fill="none" stroke="#315f9a" stroke-width="2"/>`;
  const header = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 592 147" role="img" aria-label="${xml(title)}"><title>${xml(title)}</title><rect x="1" y="1" width="590" height="145" rx="11" fill="#fcfdff" stroke="#c3d1e5"/>${label(title, 296, 28)}`;
  if (chapter === '8' && leaf === '20') {
    return `${header}<g fill="none" stroke="#315f9a" stroke-width="2"><rect x="205" y="44" width="22" height="22" fill="#fff"/><circle cx="376" cy="55" r="11" fill="#fff"/><path d="M227 55H365M296 55V82M237 82H355M237 82V98M355 82V98"/><circle cx="237" cy="109" r="11" fill="#315f9a"/><rect x="344" y="98" width="22" height="22" fill="#fff"/></g>${label('正常父亲', 147, 60)}${label('正常母亲', 447, 60)}${label('患病女儿', 171, 116)}${label('正常儿子', 424, 116)}</svg>`;
  }
  if (chapter === '8' && leaf === '17') {
    return `${header}<g fill="none" stroke="#315f9a" stroke-width="2"><rect x="218" y="44" width="20" height="20" fill="#fff"/><circle cx="357" cy="54" r="10" fill="#fff"/><path d="M357 44a10 10 0 0 0 0 20Z" fill="#315f9a"/><path d="M238 54H347M296 54V78M157 78H436M157 78V96M248 78V96M344 78V96M436 78V96"/><circle cx="157" cy="106" r="10" fill="#fff"/><circle cx="248" cy="106" r="10" fill="#fff"/><path d="M248 96a10 10 0 0 0 0 20Z" fill="#315f9a"/><rect x="334" y="96" width="20" height="20" fill="#fff"/><rect x="426" y="96" width="20" height="20" fill="#315f9a"/></g>${label('正常父亲', 161, 60)}${label('携带母亲', 417, 60)}${label('非携带女儿', 157, 136)}${label('携带女儿', 248, 136)}${label('正常儿子', 344, 136)}${label('患病儿子', 436, 136)}</svg>`;
  }
  if (chapter === '18' && leaf === '7') {
    return `${header}<g fill="none" stroke-width="2"><path d="M85 44V121H515" stroke="#5f79a8"/><path d="M85 53H492M85 84H310" stroke="#91a9c7" stroke-dasharray="5 4"/><path d="M88 117C169 117 227 115 267 104S309 83 331 68S380 53 497 53" stroke="#287d68" stroke-width="3"/></g><circle cx="305" cy="84" r="4" fill="#287d68"/>${label('种群数量', 47, 74)}${label('K', 71, 58)}${label('K/2', 66, 89)}${label('斜率最大', 363, 101)}${label('时间', 542, 126)}</svg>`;
  }
  if (labels.length === 4) {
    return `${header}${box(130, 91, labels[0], '#e3eefb')}<path d="M205 91h79l45-28m-14 1 14-1-5 11m-40 17 45 28m-14-1 14 1-5-11" fill="none" stroke="#315f9a" stroke-width="2"/>${label(labels[1], 267, 79)}${box(411, 62, labels[2], '#e4f4ec')}${box(411, 120, labels[3], '#f7efe1')}</svg>`;
  }
  return `${header}${box(93, 86, labels[0], '#e3eefb')}${right(173, 86)}${box(296, 86, labels[1], '#e4f4ec')}${right(376, 86)}${box(499, 86, labels[2], '#f7efe1')}</svg>`;
}

function section(volumeIdx, text) {
  const [book, filename] = volumes[volumeIdx];
  const pdfUrl = pdfRoot + encodeURI(`高中/生物学/人教版-人民教育出版社/普通高中教科书·生物学${filename}.pdf`);
  return text.trim().split(/\r?\n\s*\r?\n/).map(entry => {
    const [head, first, second] = entry.split(/\r?\n/);
    const [chapter, leaf, pages, category, title, definition, formula, correct, wrong, labels, cloze] = head.split('|');
    const index = Number(pages.split('–')[0]);
    const [before, after] = cloze.split('【');
    const [clozeAnswer, end] = after.split('】');
    const textbookRef = `人教版高中生物学 ${book} 第${pages}页（正文印刷页码）`;
    return {
      chapter: Number(chapter),
      leaf: Number(leaf),
      card: {
        nodeId: `senior_bio_c${chapter}_i${leaf}`, category, title, definition, textbookRef, formula,
        traps: [{ correct, wrong }], svg: diagram(title, labels.split('/'), chapter, leaf),
        sourceUrl: `${pdfUrl}#page=${index + 9}`
      },
      questionNode: `senior_bio_c${chapter}_i${leaf}`,
      starter: first.split('|'),
      applied: second.split('|'),
      recitation: { full: before + clozeAnswer + end, blank: before + '____' + end, answers: [clozeAnswer] }
    };
  });
}

const modules = [cellTopics, geneticsTopics, regulationTopics, ecologyTopics, engineeringTopics];
const topics = modules.flatMap((module, index) => section(index, module));
const questions = [];
const cards = topics.map(topic => topic.card);
const recitations = [];

function makeQuestion(topic, difficulty, exercise) {
  const [type, stem, answer, analysis] = exercise;
  return {
    nodeId: topic.questionNode,
    type,
    difficulty,
    stem,
    answer,
    analysis,
    textbookRef: topic.card.textbookRef
  };
}

for (const topic of topics) {
  const questionIndex = questions.length;
  const { questionNode, card, recitation } = topic;
  questions.push(makeQuestion(topic, '基础', topic.starter), makeQuestion(topic, '中等', topic.applied));
  recitations.push({ questionIndex, nodeId: questionNode, title: `${card.title} · 挖空`, prompt: '补全判分术语或关键条件。', ...recitation, textbookRef: card.textbookRef, tip: card.formula });
}

for (const [chapter, leaf, difficulty, ...exercise] of challenges) {
  const topic = topics.find(item => item.chapter === chapter && item.leaf === leaf);
  if (!topic) throw new Error(`Missing biology topic for ${chapter}/${leaf}`);
  questions.push(makeQuestion(topic, difficulty, exercise));
}

export const biology = { questions, cards, recitations };
