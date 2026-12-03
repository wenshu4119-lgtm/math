import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { mechanics } from './physics.mechanics.mjs';
import { electricity } from './physics.electricity.mjs';
import { waves } from './physics.waves.mjs';
import { magnetism } from './physics.magnetism.mjs';
import { thermal } from './physics.thermal.mjs';
import { objectiveProblems, challengeProblems } from './physics.problems.mjs';
import { physicsFigure } from './physics.figures.mjs';

// References use printed pages. The publisher's books are linked through reachable PDF mirrors.
const textbooks = [
  { through: 4, volume: '必修 第一册' },
  { through: 8, volume: '必修 第二册' },
  { through: 13, volume: '必修 第三册' },
  { through: 16, volume: '选择性必修 第一册' },
  { through: 19, volume: '选择性必修 第二册' },
  { through: 24, volume: '选择性必修 第三册' },
];
const pdfRoot = 'https://raw.githubusercontent.com/TapXWorld/ChinaTextbook/master/';
const pdfDirectory = ['高中', '物理', '人教版-人民教育出版社'];

const chapterCatalog = FULL_MANUAL_CATALOG.senior.phys.chapters;
const experimentNodes = new Set([
  'c1_i12', 'c2_i5', 'c4_i4', 'c5_i15', 'c8_i18', 'c11_i6', 'c11_i15',
  'c12_i15', 'c13_i13', 'c14_i9', 'c15_i5', 'c16_i2', 'c16_i13', 'c18_i12', 'c19_i12', 'c20_i4',
]);

const headings = ['考点定位', '破题过程', '规范步骤', '易错预警', '同源变式', '微笔记'];
const contentRows = source => source.trim().split(/\r?\n/).filter(Boolean);

function fields(row, separator, count, label) {
  const values = row.split(separator);
  if (values.length !== count) {
    throw new Error(`${label} has ${values.length} fields. Expected ${count}. ${row.slice(0, 100)}`);
  }
  return values.map(value => value.trim());
}

function questionParts(row, label) {
  const [stem, answer, derivation] = fields(row, '¦', 3, label);
  if (!stem || !answer || !derivation) throw new Error(`${label} has an empty question field`);
  return { stem, answer, derivation };
}

function referenceFor(nodeKey, pageRange) {
  const chapterNumber = Number(/^c(\d+)_i\d+$/.exec(nodeKey)?.[1]);
  const nodeId = `senior_phys_${nodeKey}`;
  const chapter = chapterCatalog[chapterNumber - 1];
  const node = chapter?.items.find(item => item.nodeId === nodeId);
  if (!node || !/^\d+[–]\d+(，\d+[–]\d+)?$/.test(pageRange)) {
    throw new Error(`Invalid physics reference ${nodeKey} P${pageRange}`);
  }
  const book = textbooks.find(row => chapterNumber <= row.through);
  return {
    nodeId,
    nodeLabel: node.title,
    chapter: chapter.title,
    textbookRef: `人教版高中物理${book.volume.replace(' ', '')} P${pageRange}（教材印刷页）`,
    sourceUrl: pdfRoot + [...pdfDirectory, `普通高中教科书·物理${book.volume}.pdf`].map(encodeURIComponent).join('/'),
  };
}

function parseConcept(row) {
  const [key, pageRange, diagram, title, definition, formula, correct, wrong, experiment, error, basic, middle] = fields(row, '|', 12, 'Physics concept');
  const reference = referenceFor(key, pageRange);
  if (![diagram, title, definition, formula, correct, wrong, experiment, error].every(Boolean) || [...definition].length > 150) {
    throw new Error(`Physics concept ${key} has incomplete fields or an overlong definition`);
  }
  return {
    key, diagram, title, definition, formula, correct, wrong, experiment, error, ...reference,
    basic: questionParts(basic, `${key} basic`),
    middle: middle ? questionParts(middle, `${key} middle`) : null,
  };
}

const concepts = [...[mechanics, electricity, waves, magnetism, thermal].flatMap(contentRows)].map(parseConcept);
const byKey = new Map(concepts.map(concept => [concept.key, concept]));
if (byKey.size !== concepts.length) throw new Error('Duplicate physics concept keys');

function materializeQuestion(concept, question, difficulty, partner, options) {
  const { key, nodeId, title, diagram, textbookRef, sourceUrl, chapter, formula, correct, wrong, experiment, error } = concept;
  const type = options ? '选择' : experimentNodes.has(key) ? '实验' : '解答';
  const variant = partner
    ? `${partner.stem}\n核对结果 ${partner.answer}`
    : `回到同一物理模型，选一个题设条件作改变，再检查以下判断是否依然成立。${correct}`;
  const bodies = [
    `${chapter}。考查${title}。${textbookRef}。`,
    `${correct}\n列式依据 ${formula}`,
    `${question.derivation}\n答 ${question.answer}`,
    `${wrong}\n判断依据 ${correct}`,
    variant,
    `实验原理采分点\n${experiment}\n误差分析采分点\n${error}`,
  ];
  const sections = headings.map((heading, index) => ({ heading, body: bodies[index] }));
  const svg = physicsFigure(diagram, title, `${difficulty} · ${type} · 模型示意`);
  return {
    nodeId, difficulty, type, stem: question.stem, answer: question.answer,
    analysis: sections.map(({ heading, body }) => `【${heading}】\n${body}`).join('\n\n'),
    textbookRef, sourceUrl, svg,
    study: { version: 1, subject: 'phys', sections, diagramSvg: svg, textbookRef },
    ...(options ? { options } : {}),
  };
}

function makeCard(concept) {
  return {
    nodeId: concept.nodeId,
    category: experimentNodes.has(concept.key) ? '实验与误差分析' : '模型与核心结论',
    title: concept.title,
    definition: concept.definition,
    textbookRef: concept.textbookRef,
    formula: `${concept.formula}\n实验答题模板\n原理与操作\n${concept.experiment}\n误差及控制\n${concept.error}`,
    traps: [{ correct: concept.correct, wrong: concept.wrong }],
    svg: physicsFigure(concept.diagram, concept.title, '知识卡 · 模型示意'),
    sourceUrl: concept.sourceUrl,
  };
}

const objectivePositions = [1, 3, 0, 2, 0, 2, 3, 1, 3, 2];
const objective = contentRows(objectiveProblems).map((row, index) => {
  const [key, content] = fields(row, '|', 2, 'Physics objective');
  const [stem, correct, wrongA, wrongB, wrongC, derivation] = fields(content, '¦', 6, `${key} objective`);
  const concept = byKey.get(key);
  const choices = [wrongA, wrongB, wrongC];
  const position = objectivePositions[index];
  choices.splice(position, 0, correct);
  const options = choices.map((option, position) => `${'ABCD'[position]}. ${option}`);
  return materializeQuestion(concept, { stem, answer: 'ABCD'[position], derivation }, '基础', concept.basic, options);
});

const challenges = contentRows(challengeProblems).map(row => {
  const [key, content] = fields(row, '|', 2, 'Physics challenge');
  const concept = byKey.get(key);
  return materializeQuestion(concept, questionParts(content, `${key} challenge`), '压轴', concept.middle ?? concept.basic);
});

const basic = concepts.map(concept => materializeQuestion(concept, concept.basic, '基础', concept.middle));
const middle = concepts.filter(concept => concept.middle)
  .map(concept => materializeQuestion(concept, concept.middle, '中等', concept.basic));

if (basic.length !== 80 || objective.length !== 10 || middle.length !== 72 || challenges.length !== 18) {
  throw new Error(`Unexpected physics quotas: basic ${basic.length}, objective ${objective.length}, middle ${middle.length}, challenge ${challenges.length}`);
}

export const physics = {
  questions: [...basic, ...objective, ...middle, ...challenges],
  cards: concepts.map(makeCard),
  recitations: [],
};
