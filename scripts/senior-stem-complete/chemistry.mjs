import { concepts } from './chemistry.concepts.mjs';
import { chemistryEquations, verifyEquationRegistry } from './chemistry.equations.mjs';
import { shortPractice, intermediateA, intermediateB, advanced } from './chemistry.problems.mjs';

const bookTitles = [
  '必修 第一册',
  '必修 第二册',
  '选择性必修1 化学反应原理',
  '选择性必修2 物质结构与性质',
  '选择性必修3 有机化学基础'
];
const pdfOffsets = [5, 5, 5, 3, 5];
const pageRoot = 'https://raw.githubusercontent.com/TapXWorld/ChinaTextbook/master/';
const sourceFolders = ['高中', '化学', '人教版-人民教育出版社'];
const preparedEquations = new Map();

function textbook(book, page) {
  const index = Number(book);
  if (!bookTitles[index] || !/^\d{1,3}$/.test(page)) throw new Error(`化学教材索引错误 ${book}/${page}`);
  const parts = [...sourceFolders, `普通高中教科书·化学${bookTitles[index]}.pdf`];
  return {
    textbookRef: `人教版《普通高中教科书·化学》${bookTitles[index]} P${page}`,
    sourceUrl: pageRoot + parts.map(part => encodeURIComponent(part)).join('/') + `#page=${Number(page) + pdfOffsets[index]}`
  };
}

const nodeId = shortNode => `senior_chem_${shortNode}`;
const escapeXml = input => input.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const figures = {
  分散系观察角度: '<path d="M85 147h256" stroke="#216c94" stroke-width="3"/><path d="M222 146l-39-40m52 40 28-46m-15 46 61-26" stroke="#449f8d" stroke-width="2"/><ellipse cx="239" cy="146" rx="56" ry="22" fill="none" stroke="#449f8d"/><circle cx="222" cy="146" r="4" fill="#20725d"/><circle cx="235" cy="146" r="4" fill="#20725d"/><circle cx="249" cy="146" r="4" fill="#20725d"/><text x="86" y="136">入射</text><text x="322" y="120">侧向散射</text>',
  反应热符号由体系读出: '<path d="M93 170v-62m0 62h343M112 125h72q38-37 76 6t42 23h78" stroke="#297979" fill="none" stroke-width="2"/><path d="M419 125v29m-6-6 6 6 6-6" stroke="#934d4b" fill="none"/><text x="105" y="117">反应物</text><text x="312" y="147">生成物</text><text x="428" y="144">ΔH＜0</text>',
  曲线平台与观测条件: '<path d="M73 168v-65m0 65h387M85 155q130-37 175-40h172M85 119q130 40 175 37h172" stroke="#1b766a" fill="none" stroke-width="2"/><path d="M260 108v60" stroke="#79969a" stroke-dasharray="4 4"/><text x="265" y="169">平衡阶段</text><text x="390" y="110">生成物浓度</text><text x="390" y="150">反应物浓度</text>',
  孤电子对与分子空间构型: '<path d="M277 138l-64 22m64-22 61 22m-61-22 8 32" stroke="#50808c" stroke-width="3"/><circle cx="277" cy="137" r="13" fill="#ddf3f0"/><circle cx="272" cy="114" r="3" fill="#704675"/><circle cx="282" cy="114" r="3" fill="#704675"/><text x="272" y="142">N</text><text x="283" y="107">孤电子对</text><text x="199" y="165">H</text><text x="343" y="165">H</text><text x="285" y="176">H</text>',
  立方晶胞角面体的归属: '<path d="M208 122h82v48h-82zm0 0 31-18h82v48l-31 18m0-48 31-18M239 104v48h82m-82 0-31 18" stroke="#28786f" fill="none" stroke-width="2"/><circle cx="208" cy="122" r="5" fill="#8f5943"/><circle cx="250" cy="146" r="5" fill="#266a9a"/><path d="M205 120l-37-12m87 39 91 8" stroke="#546e7b"/><text x="106" y="111">顶点 1/8</text><text x="353" y="160">面心 1/2</text>',
  容量瓶定容的视线位置: '<path d="M249 111v26l-33 25q-9 11 11 11h91q20 0 11-11l-33-25v-26M249 123q23 13 47 0" stroke="#277b76" fill="none" stroke-width="2"/><path d="M181 131h162" stroke="#476b8e" stroke-dasharray="5 3"/><text x="348" y="134">刻线与视线</text><text x="140" y="134">视线</text>',
  质谱分子离子峰与碎片峰: '<path d="M77 170v-63m0 63h418M169 169v-32m97 32v-52m163 52v-24" stroke="#287676" fill="none" stroke-width="2"/><text x="239" y="113">最强碎片峰</text><text x="402" y="140">分子离子峰</text><text x="486" y="166">m/z</text>',
  水解与消去按溶剂选择: '<path d="M180 142h46l52-20h109m-161 20 52 21h109" stroke="#267b72" fill="none" stroke-width="2"/><text x="106" y="147">CH₃CH₂Br</text><text x="294" y="117">水溶液</text><text x="294" y="156">醇溶液</text><text x="396" y="127">CH₃CH₂OH</text><text x="396" y="168">CH₂=CH₂</text>'
};

function safeDiagram(title, diagramLabels) {
  const labels = diagramLabels.split('／');
  if (labels.length !== 3 || labels.some(label => !label.trim())) {
    throw new Error(`化学知识卡图解应有三个有效标注 ${title}`);
  }
  const boxes = labels.map((label, index) => {
    const x = 11 + 194 * index;
    const color = ['#1e6379', '#23735d', '#69437b'][index];
    return `<rect x="${x}" y="37" width="161" height="49" rx="7" fill="#f6fbfa" stroke="${color}"/><text x="${x + 80}" y="66" font-size="14" text-anchor="middle" fill="${color}">${escapeXml(label)}</text>`;
  });
  const figure = figures[title];
  const height = figure ? 181 : 99;
  const drawing = figure ? `<g fill="#164f5c" font-size="13">${figure}</g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 572 ${height}" role="img"><title>${escapeXml(title)}</title><desc>${labels.map(escapeXml).join('，')}</desc><text x="11" y="23" font-size="15" fill="#143c48">${escapeXml(title)}</text><path d="M175 61h24m-7-6 7 6-7 6M369 61h24m-7-6 7 6-7 6" fill="none" stroke="#2b5b65" stroke-width="2"/>${boxes.join('')}${drawing}</svg>`;
}

function records(data, size) {
  return data ? data.split('\n').map((line, index) => {
    const columns = line.split('|');
    if (!size.includes(columns.length) || !/^c\d+_i\d+$/.test(columns[0])) {
      throw new Error(`化学内容第 ${index + 1} 行字段有误 ${columns[0]} (${columns.length})`);
    }
    return columns;
  }) : [];
}

function equationSet(keys) {
  return keys ? keys.split('，').map(key => {
    const equation = chemistryEquations[key];
    if (!equation) throw new Error(`使用了未通过校验的化学方程式 ${key}`);
    return [key, equation];
  }) : [];
}

const questions = [];
const cards = [];
const recitations = [];
function cardCategory(title) {
  if (figures[title] || /电子对|轨道图|等效键|加聚链节/u.test(title)) return '图解模型';
  if (/对照|洗涤|洗液|制备|重结晶|回收|探究|技|废液|滴定|收集/u.test(title)) return '答题模板';
  if (/空白|伪阳性|反常|半径比较|再归因|误差/u.test(title)) return '易错雷区';
  if (/计数|密度|常数|换算|按电荷|比例|用量|判据|速率/u.test(title)) return '二级结论';
  return '核心概念';
}

function appendQuestion({ shortNode, book, page, type, keys, stem, answer, inference, difficulty }) {
  const ref = textbook(book, page);
  const node = nodeId(shortNode);
  const equations = equationSet(keys);
  const equationTexts = equations.map(([, entry]) => entry.text).join('\n');
  const questionIndex = questions.length;
  for (const [key, entry] of equations) {
    if (preparedEquations.has(key)) continue;
    const sum = Object.entries(entry.atoms).map(([element, count]) => `${element}${count}`).join('、');
    recitations.push({
      questionIndex, nodeId: node, title: entry.title, prompt: '补出反应条件及各生成物，写齐系数和适用符号',
      full: entry.text, blank: entry.blank, answers: entry.answers, textbookRef: ref.textbookRef,
      tip: `两侧均含 ${sum}，总电荷同为 ${entry.charge}。同时对照箭头、反应条件及相态。`
    });
    preparedEquations.set(key, questionIndex);
  }
  const explicitEquation = /(?:写|给)[^。？]{0,22}(?:离子式|方程式|半反应|离子反应|有关平衡)/u.test(stem);
  const analysis = [
    '【突破口与特征推断链】' + inference,
    ...(equations.length ? ['【配平方程式与条件】\n' + equationTexts,
      '【配套挖空】' + equations.map(([, entry]) => entry.title).join('、')] : []),
    '【教材坐标】' + ref.textbookRef
  ].join('\n');
  questions.push({
    nodeId: node, difficulty, type, stem,
    answer: explicitEquation && equationTexts ? answer + '\n' + equationTexts : answer,
    analysis, textbookRef: ref.textbookRef,
    study: { inference, equations: equations.map(([, entry]) => ({ title: entry.title, text: entry.text, atoms: entry.atoms, charge: entry.charge })) }
  });
}

for (const [shortNode, book, page, title, definition, formula, wrong, diagram, stem, answer, inference, keys] of records(concepts, [11, 12])) {
  const category = cardCategory(title);
  const type = /^c(28|30|31)_/u.test(shortNode) ? '实验' : '填空';
  appendQuestion({ shortNode, book, page, type, keys, stem, answer, inference, difficulty: '基础' });
  // These two core questions are included; related card titles already exist in the live catalog.
  if (['分子偶极合成要看方向', '锌铜原电池的电子路线'].includes(title)) continue;
  const equations = equationSet(keys);
  cards.push({
    nodeId: nodeId(shortNode), category, title, definition, ...textbook(book, page),
    formula: [formula, ...equations.map(([, entry]) => entry.text)].join('\n'),
    traps: [{ correct: formula, wrong }], svg: safeDiagram(title, diagram)
  });
}

for (const [data, difficulty] of [[shortPractice, '基础'], [intermediateA, '中等'], [intermediateB, '中等'], [advanced, '压轴']]) {
  for (const [shortNode, book, page, type, keys, stem, answer, inference] of records(data, [8])) {
    appendQuestion({ shortNode, book, page, type, keys, stem, answer, inference, difficulty });
  }
}

export const chemistry = { questions, cards, recitations };
export { verifyEquationRegistry };
