import assert from 'node:assert/strict';
import { conceptSource } from './chemistry-concepts.mjs';
import { equations, validateChemistryEquations } from './chemistry-equations.mjs';
import { calculationSource, exerciseSource } from './chemistry-exercises.mjs';
import { chemistrySvg } from './chemistry-svg.mjs';

export { validateChemistryEquations as validateEquations };

const upperTextbook = 'https://www.jiaocaixiazai.com/read/8c419b19-b3a9-4dbf-a8b4-546b7d337528';
const lowerTextbook = 'https://www.jiaocaixiazai.com/read/1998204c-f017-4f49-9000-0ba0b93d2a4d';
export const chemistrySources = {
  curriculum: 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020230605524875861384.pdf',
  hubei: 'https://jyt.hubei.gov.cn/zfxxgk/zc_GK2020/gfxwj_GK2020/202306/t20230629_4727322.shtml',
  wuhan: 'https://jyj.wuhan.gov.cn/zwdt/tsgg/202302/t20230214_2152012.shtml',
  upper: 'https://c1.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.pkg/%E4%B9%89%E5%8A%A1%E6%95%99%E8%82%B2%E6%95%99%E7%A7%91%E4%B9%A6%20%E5%8C%96%E5%AD%A6%20%E4%B9%9D%E5%B9%B4%E7%BA%A7%20%E4%B8%8A%E5%86%8C_1725097557432.pdf#page=4',
  lower: 'https://www.yeyulingfeng.com/wendang/91241241.html',
};

// Printed pages from the revised textbook's contents, not the PDF page index.
// Range upper bound is the page preceding the next listed section.
const referenceRows = {
  experimental: ['上', 14, 29, '化学实验与科学探究'],
  air: ['上', 30, 37, '我们周围的空气'],
  oxygen: ['上', 38, 42, '氧气'],
  oxygenPrep: ['上', 43, 51, '制取氧气'],
  oxygenPractice: ['上', 52, 53, '实验活动1 氧气的实验室制取与性质'],
  particles: ['上', 56, 64, '分子和原子'],
  atom: ['上', 65, 71, '原子结构'],
  water: ['上', 82, 90, '水资源及其利用'],
  waterComposition: ['上', 91, 95, '水的组成'],
  chemicalSymbol: ['上', 96, 106, '物质组成的表示'],
  conservation: ['上', 110, 116, '质量守恒定律'],
  equation: ['上', 117, 125, '化学方程式'],
  carbon: ['上', 128, 135, '碳单质的多样性'],
  carbonOxide: ['上', 136, 144, '碳的氧化物'],
  carbonPrep: ['上', 145, 153, '二氧化碳的实验室制取'],
  carbonCycle: ['上', 156, 157, '跨学科实践活动5 低碳行动方案'],
  combustion: ['上', 158, 168, '燃料的燃烧'],
  metal: ['下', 2, 9, '金属材料'],
  metalReaction: ['下', 10, 15, '金属的化学性质'],
  metalOre: ['下', 16, 26, '金属资源的利用和保护'],
  solution: ['下', 30, 36, '溶液及其应用'],
  solubility: ['下', 37, 45, '溶解度'],
  concentration: ['下', 46, 54, '溶质的质量分数'],
  solutionPractice: ['下', 55, 55, '实验活动6 配制氯化钠溶液'],
  crudeSalt: ['下', 56, 57, '实验活动7 粗盐中难溶性杂质的去除'],
  seaSalt: ['下', 58, 58, '跨学科实践活动8 海洋资源的综合利用与制盐'],
  ph: ['下', 60, 65, '溶液的酸碱性'],
  acidBase: ['下', 66, 77, '常见的酸和碱'],
  salts: ['下', 78, 89, '常见的盐'],
  health: ['下', 94, 102, '化学与人体健康'],
  solubilityTable: ['下', 116, 116, '附录Ⅰ 部分酸、碱和盐的溶解性表（室温）'],
};

function textbook(ref) {
  const [volume, first, last, chapter] = referenceRows[ref];
  const pageRange = first === last ? '第' + first + '页' : '第' + first + '页至第' + last + '页';
  return {
    textbookRef: '人教版《化学》九年级' + volume + '册（依据2022年版课标修订）' + pageRange + '·' + chapter,
    sourceUrl: ref === 'solubilityTable' ? chemistrySources.lower + '#page=121'
      : (volume === '上' ? upperTextbook : lowerTextbook) + '/' + (first + (volume === '上' ? 7 : 5)) + '.html',
  };
}

const categories = [
  '物质的变化与性质', '质量守恒定律', '化学方程式与计算', '空气与氧气', '碳和碳的氧化物',
  '水和溶液', '金属与金属材料', '酸与碱', '常见盐与提纯', '微观粒子与元素', '化学用语',
  '燃料与能源', '化学与生活', '科学实验与探究', '气体制备与净化', '物质检验与除杂',
];

function locate(node) {
  const [chapter, item] = node.split('.');
  assert.ok(categories[Number(chapter) - 1] && /^\d+$/u.test(item), '初中化学节点无效 ' + node);
  return { nodeId: 'junior_chem_c' + chapter + '_i' + item, category: categories[Number(chapter) - 1] };
}

function equationNotes(keys) {
  return keys.map(key => {
    const eq = equations[key];
    assert.ok(eq, '未登记的方程式 ' + key);
    return eq.text + '\n原子守恒：等式两侧均含 ' + eq.atomCounts + '。';
  }).join('\n');
}

const inferenceCues = {
  '木炭的还原性': '红色固体与石灰水变浑浊分别提供固体和气体的线索。',
  '碳酸钙、氧化钙和氢氧化钙的转化': '石灰石主要成分锁定入口。最后一步的白色沉淀可与起点互相印证。',
  '活动性顺序的盐溶液比较': '铁片上红色沉积指向铜，铜片上银白色固体指向银。',
  '置换后滤渣滤液的判断': '红色固体指向铜。题目给出硫酸铜过量，需要把未反应的盐留在滤液清单里。',
  '酸除锈的终点': '红棕色锈层消失和裸铁继续放气是两个阶段的证据。',
  '常见酸的反应规律': '气泡和溶液变蓝绿色分别对应不同固体与酸作用的结果。',
  '碱与盐形成有色沉淀': '红褐色氢氧化物沉淀指向铁盐，蓝色沉淀才对应题给铜盐。',
  '氢氧化钠变质的证据': '酚酞显红有多种解释。气泡且石灰水浑浊才帮助锁定碳酸盐。',
  '中和终点和指示剂褪色': '无色只能用于指示范围，pH为3是识别酸过量的关键。',
  '复分解反应的驱动条件': 'B组白色沉淀可由钡离子、硫酸根两条线索锁定。',
  '同色白色沉淀的鉴别': '两个样品同为白色，酸后是否冒泡和溶解才能区分。',
  '碳酸盐与酸的现象话术': '有气泡后，用澄清石灰水变浑浊锁定二氧化碳。',
  '由生成物判断组成元素': '本题证据是两种生成物中的元素。氧元素还可能由氧气供给。',
  '硫与镁的现象区分': '明亮蓝紫色火焰指向硫，耀眼白光和白色固体与镁相符。',
  '矿石中碳酸盐的气体证据': '在独立容器中观察到原本澄清的石灰水变浑浊，可排除石料颗粒直接混入的假象。',
  '铜氧化与再还原的证据': '红变黑、黑变红记录的是两步现象。结合反应条件分析相应的物质变化。',
  '蓝色沉淀的溶解复核': '蓝色沉淀优先考虑Cu(OH)₂，溶于稀盐酸是进一步的反应证据。',
  '硫酸根检验排除碳酸根': '第一阶段稀盐酸引起放气，第二阶段在酸化后的溶液中形成白色沉淀。',
  '确定氢氧化钠是否部分变质': '先把也能使酚酞显色的碳酸根沉淀掉，再对清液看颜色。',
  '元素守恒排除不可能产物': '候选水的独有元素为氢，先问已知反应物能否提供该元素。',
};

const formats = {
  推断: ['特征颜色／沉淀突破口及其他证据', '物质推断链', '规范话术'],
  探究: ['实验原理', '控制变量细节与分析步骤', '结论规范话术'],
  流程: ['流程中的分离目标', '试剂顺序与操作步骤', '工艺规范话术'],
  量化: ['化学模型与计量关系', '列式与计算', '答案和单位'],
  应用: ['情境和关键性质', '证据到结论', '规范作答'],
  基础: ['辨析判据', '理由和步骤', '规范作答'],
};

function parsedConcept(source) {
  const [topic, node, ref, definition, method, wrong, right, stem, answer, eq, type] = source.split('|');
  assert.ok(formats[type] && definition && stem && answer, '概念题字段缺失 ' + topic);
  return { topic, node, ref, definition, method, wrong, right, stem, answer, equations: eq ? eq.split(',') : [], type };
}

function parsedExercise(source) {
  const [topic, node, ref, method, wrong, right, stem, answer, eq, type] = source.split('|');
  assert.ok(formats[type] && method && stem && answer, '专项题字段缺失 ' + topic);
  return { topic, node, ref, definition: method, method, wrong, right, stem, answer, equations: eq ? eq.split(',') : [], type };
}

function workedConclusion(item) {
  const [first, second, third] = formats[item.type];
  const clue = item.type === '推断' ? inferenceCues[item.topic] : item.definition;
  assert.ok(clue, '推断题需要专属突破线索 ' + item.topic);
  const sections = [
    { heading: first, body: clue },
    { heading: second, body: item.method + '。' },
    { heading: third, body: item.answer },
    { heading: '易错对照', body: '易错：' + item.wrong + '。改正：' + item.right + '。' },
  ];
  if (item.equations.length) sections.push({ heading: '化学方程式与原子守恒', body: equationNotes(item.equations) });
  return sections;
}

const concepts = conceptSource.map(parsedConcept);
const exercises = [...exerciseSource, ...calculationSource].map(parsedExercise);
const pad = index => String(index + 1).padStart(3, '0');

function question(item, key) {
  const output = {
    key, nodeId: locate(item.node).nodeId, stem: item.stem, answer: item.answer,
    sections: workedConclusion(item), ...textbook(item.ref), topic: item.topic,
    difficulty: item.type === '基础' ? '基础' : '中等',
    type: item.type === '探究' ? '实验' : '解答',
  };
  // Dedicated apparatus and process illustrations are used where the graphic represents the problem.
  if (['air', 'oxygen', 'oxygenPrep', 'oxygenPractice', 'waterComposition', 'crudeSalt',
    'carbonPrep', 'metalReaction', 'ph', 'salts', 'acidBase'].includes(item.ref) && item.type !== '量化') {
    output.svg = chemistrySvg({ ...item, illustration: item.topic + '·解题示意' });
  }
  return output;
}

export const questions = [
  ...concepts.map((item, index) => question(item, 'application-' + pad(index))),
  ...exercises.map((item, index) => question(item, 'practice-' + pad(index))),
];

export const cards = concepts.map((item, index) => ({
  key: 'concept-' + pad(index), ...locate(item.node), title: item.topic,
  definition: item.definition,
  template: item.method + (item.equations.length ? '\n' + equationNotes(item.equations) : ''),
  traps: [{ wrong: item.wrong, right: item.right }],
  svg: chemistrySvg({ ...item, illustration: item.topic + '·知识图解' }),
  ...textbook(item.ref),
}));

const relationMap = new Map();
for (const item of [...concepts, ...exercises]) {
  for (const key of item.equations) if (!relationMap.has(key)) relationMap.set(key, item);
}
// Textbook parallel examples that have a separate cloze even when they are not needed in a worked answer.
for (const [key, node, ref, topic] of [
  ['carbonMonoxide', '5.9', 'carbonOxide', '一氧化碳的燃烧'],
  ['carbonateLime', '9.5', 'salts', '碳酸钠与石灰水反应'],
]) {
  if (!relationMap.has(key)) relationMap.set(key, { node, ref, topic });
}

export const recitations = [...relationMap].map(([key, item]) => {
  const reaction = equations[key];
  const base = locate(item.node);
  const blank = reaction.lhs + ' ' + reaction.arrow + ' ____。\n现象：____。';
  const answers = [reaction.rhs, reaction.phenomenon];
  let next = 0;
  return {
    key: key.toLowerCase(), nodeId: base.nodeId, moduleTitle: base.category,
    title: item.topic + '·' + reaction.lhs,
    prompt: '补写生成物、气体或沉淀符号，再补反应现象。',
    blank, answers, full: blank.replace(/____/gu, () => answers[next++]),
    textbookRef: textbook(item.ref).textbookRef,
    memoryTip: '先认反应条件和物质，再配平，最后回到宏观现象。两侧原子数均为 ' + reaction.atomCounts + '。',
  };
});

const moleculeTerm = '(?:[1-9][0-9]*)?[A-Z][A-Za-z₀-₉0-9()]*[↑↓]?';
const fullMolecularEquation = new RegExp(moleculeTerm + '(?: \\+ ' + moleculeTerm
  + ')* (?:─（[^\\n→]+）)?→ ' + moleculeTerm + '(?: \\+ ' + moleculeTerm + ')*', 'gu');

export function verifyDisplayedEquations() {
  const registered = new Set(Object.values(equations).map(equation => equation.text));
  const fields = [
    ...questions.flatMap(item => [item.stem, item.answer, ...item.sections.map(section => section.body)]),
    ...cards.flatMap(item => [item.title, item.definition, item.template, ...item.traps.flatMap(trap => [trap.wrong, trap.right])]),
    ...recitations.flatMap(item => [item.title, item.prompt, item.full, item.blank, item.memoryTip, ...item.answers]),
  ];
  let presentations = 0;
  const found = new Set();
  for (const field of fields) {
    for (const match of field.matchAll(fullMolecularEquation)) {
      assert.ok(registered.has(match[0]), '发现未校验的展示方程式 ' + match[0]);
      found.add(match[0]);
      presentations++;
    }
  }
  for (const item of recitations) {
    let index = 0;
    assert.equal(item.blank.replace(/____/gu, () => item.answers[index++]), item.full);
    assert.equal(index, item.answers.length);
    assert.equal([...item.full.matchAll(fullMolecularEquation)].length, 1);
  }
  assert.equal(found.size, registered.size, '存在未进入题库、卡片或背诵条的登记方程式');
  assert.equal(presentations,
    [...concepts, ...exercises].reduce((sum, item) => sum + item.equations.length, 0)
      + concepts.reduce((sum, item) => sum + item.equations.length, 0) + recitations.length,
    '展示方程式次数与登记引用数不一致');
  return { equations: found.size, presentations };
}
