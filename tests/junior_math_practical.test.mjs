import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildDeepStudyDigest } from '../art-sprint-engine.mjs';
import { buildTeacherDispatchHandoutDocx } from '../art-docx-exports.mjs';
import { buildJuniorMathPractical } from '../junior-math-practical.mjs';
import { buildPaperDocument } from '../qbank-library.mjs';
import { JUNIOR_MATH_PEP_NODES, JUNIOR_RELATED_KNOWLEDGE_LABEL } from '../junior-math-catalog.mjs';

const uiSource = readFileSync(new URL('../frontend/components/nine-dimensions.js', import.meta.url), 'utf8');
const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sandboxWindow = { MingshiV2Api: { escapeHtml } };
vm.runInNewContext(uiSource, { window: sandboxWindow });
const { render } = sandboxWindow.MingshiV2NineDimensions;

const CIRCLE_QUESTION = {
  q_id: 'qb_jmpep_24_1_m_v2',
  stage: 'junior',
  subject_key: 'math',
  manual_node_id: 'junior_math_pep_c24_s1',
  manual_node_title: '24.1 圆的有关性质',
  question_type: '解答题',
  difficulty: '中等',
  stem_text: '圆 $O$ 的半径为 $13$，圆心到弦 $AB$ 的距离 $OM=5$，垂足为 $M$。求弦长 $AB$。',
  answer_text: '$24$',
  diagram_svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 172" width="320" height="172" role="img"><rect width="320" height="172" fill="white"/><g stroke="#1e3a5f" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="150" cy="84" r="61"/><circle cx="150" cy="84" r="3" fill="#1e3a5f"/><text x="154" y="99" fill="#102640" stroke="none" font-family="Arial,sans-serif" font-size="15">O</text><path d="M97 54L203 54M150 84V54M150 60h6v-6" stroke-dasharray="5 2"/><text x="82" y="53" fill="#102640" stroke="none" font-family="Arial,sans-serif" font-size="15">A</text><text x="208" y="53" fill="#102640" stroke="none" font-family="Arial,sans-serif" font-size="15">B</text><text x="145" y="47" fill="#102640" stroke="none" font-family="Arial,sans-serif" font-size="15">M</text></g></svg>',
  math_study_json: JSON.stringify({
    version: '2.0-9dim',
    subject: 'junior_math',
    primaryNode: { nodeId: 'junior_math_pep_c24_s1', chapterTitle: '第 24 章 圆', nodeTitle: '24.1 圆的有关性质' },
    dim1_prerequisites: {
      textbookRef: '人教版《义务教育教科书·数学》九年级上册，第 24 章 圆，§24.1 圆的有关性质（第 79 页）。',
      formulas: [
        { name: '垂径定理', formula: '$OM\\perp AB\\Rightarrow AM=BM$', meaning: '垂足平分弦，半径与半弦组成直角三角形。', whenToUse: '先读清题目条件，再判断是否允许使用垂径定理。' }
      ]
    },
    dim2_decoding: {
      items: [
        { cue: '识别题中给出的数量或位置条件', translation: '由 $OM\\perp AB$，得 $M$ 是弦的中点。连接半径 $OA$。', reflex: '列出已知关系后再计算。' }
      ]
    },
    dim3_motherModel: { modelName: '垂径定理与弦心距模型', recognitionFeatures: ['垂径定理', '半径与弦心距'], mnemonic: '连半径构造直角三角形，垂径平分弦。' },
    dim4_multiSolution: {
      standardMethod: { coreIdea: '由 $OM\\perp AB$，得 $M$ 是弦的中点。' },
      shortcutMethod: { fastPath: '从所求出发，倒查题目给出的条件。$AB=2AM=24$。', boundaryWarning: '把整弦当作直角边会漏掉一半。' }
    },
    dim5_standardSolution: {
      steps: [
        { stepTitle: '读出已知并列关系', content: '由 $OM\\perp AB$，得 $M$ 是弦的中点。连接半径 $OA$。', scoreTag: '3分' },
        { stepTitle: '按关系计算或推理', content: '在直角三角形 $OMA$ 中，$AM=\\sqrt{13^2-5^2}=12$。', scoreTag: '3分' },
        { stepTitle: '得出结论并复核', content: '$AB=2AM=24$。', scoreTag: '2分' }
      ]
    },
    dim6_trapsAndChecks: {
      traps: [{ trapTitle: '本题容易漏掉的条件', wrongReason: '不要把半弦长 $12$ 直接当作整条弦长。', selfCheckAction: '$AB=2AM=24$。' }]
    },
    dim7_literacyAndTrend: { coreLiteracies: [{ name: '推理能力', manifest: '$AB=2AM=24$。' }] },
    dim8_graphAndVariants: {
      relatedNodes: [
        { nodeId: JUNIOR_MATH_PEP_NODES.get('junior_math_pep_c24_s1').seniorBridgeNodeIds[0], relationType: '高中衔接', chapterTitle: '解析几何', nodeTitle: '圆的方程', reason: '圆心到弦距离与垂径定理' },
        { nodeId: JUNIOR_MATH_PEP_NODES.get('junior_math_pep_c24_s1').seniorBridgeNodeIds[0], relationType: '高中衔接', chapterTitle: '解析几何', nodeTitle: '圆的方程', reason: '重复关联测试' }
      ],
      variantQuestion: { stem: '若弦 $AB=16$，半径为 $10$，求弦心距 $OM$。', hint: '先求半弦 $AM=8$。', answer: '$OM=\\sqrt{10^2-8^2}=6$。' }
    },
    dim9_masterNote: { pitfallMnemonic: '连半径，用勾股，半弦乘二得整弦。', noteMarkdown: '连半径，用勾股，半弦乘二得整弦。' }
  })
};

const STATS_QUESTION = {
  q_id: 'qb_jmpep_10_1_m_v1',
  stage: 'junior',
  subject_key: 'math',
  manual_node_id: 'junior_math_pep_c10_s1',
  manual_node_title: '10.1 统计调查',
  question_type: '解答题',
  difficulty: '基础',
  stem_text: '调查校内是否有课外阅读习惯。第一批抽120人，其中30人每天阅读，第二批抽80人，其中40人每天阅读。两批样本合并后的每天阅读比例是多少？',
  answer_text: '$35\\%$',
  diagram_svg: '',
  math_study_json: JSON.stringify({
    version: '2.0-9dim',
    subject: 'junior_math',
    primaryNode: { nodeId: 'junior_math_pep_c10_s1', chapterTitle: '第 10 章 数据的收集、整理与描述', nodeTitle: '10.1 统计调查' },
    dim1_prerequisites: {
      textbookRef: '人教版《义务教育教科书·数学》七年级下册，第 10 章 数据的收集、整理与描述，§10.1 统计调查（第 135 页）。',
      formulas: [
        { name: '样本比例', formula: '$p=k/n$', meaning: '样本目标人数除以样本总人数。', whenToUse: '先读清题目条件，再判断是否允许使用样本比例。' },
        { name: '样本比例', formula: '$p=k/n$', meaning: '重复测试公式去重。', whenToUse: '先读清题目条件，再判断是否允许使用样本比例。' }
      ]
    },
    dim2_decoding: {
      items: [
        { cue: '识别题中给出的数量或位置条件', translation: '先确认问题问合并样本比例，两批样本总量为 $120+80=200$。', reflex: '列出已知关系后再计算。' }
      ]
    },
    dim3_motherModel: { modelName: '代表性样本的比例估计', recognitionFeatures: ['合并样本总量', '样本比例'], mnemonic: '不同样本量先合总人数，再算总比例。' },
    dim4_multiSolution: { shortcutMethod: { fastPath: '从所求出发，倒查题目给出的条件。比例为 $70/200=35\\%$。', boundaryWarning: '不同样本量的百分比不能直接平均，必须先合并总人数。' } },
    dim5_standardSolution: {
      steps: [
        { stepTitle: '读出已知并列关系', content: '先确认问题问合并样本比例，两批样本总量为 $120+80=200$。', scoreTag: '3分' },
        { stepTitle: '按关系计算或推理', content: '每天阅读人数为 $30+40=70$。', scoreTag: '3分' },
        { stepTitle: '得出结论并复核', content: '比例为 $70/200=0.35=35\\%$。', scoreTag: '2分' }
      ]
    },
    dim6_trapsAndChecks: {
      traps: [{ trapTitle: '本题容易漏掉的条件', wrongReason: '不同样本量的百分比不能直接平均，必须先合并总人数。', selfCheckAction: '比例为 $70/200=0.35=35\\%$。' }]
    },
    dim8_graphAndVariants: {
      relatedNodes: [{ nodeId: 'senior_math_c83_i1', relationType: '高中衔接', chapterTitle: '统计', nodeTitle: '抽样与统计图' }],
      variantQuestion: { stem: '四个年级共抽160人，每级人数相等，每级抽几人？', hint: '等比例分配。', answer: '$40$ 人。' }
    },
    dim9_masterNote: { pitfallMnemonic: '合并算总量，切忌直接平均百分比。' }
  })
};

const INEQUALITY_QUESTION = {
  q_id: 'qb_jmpep_9_3_m',
  stage: 'junior',
  subject_key: 'math',
  manual_node_id: 'junior_math_pep_c9_s3',
  stem_text: '求同时满足 $x-2>1$ 和 $2x+1\\leq 11$ 的 $x$ 的取值范围。',
  answer_text: '$3<x\\leq5$',
  math_study_json: JSON.stringify({
    subject: 'junior_math',
    primaryNode: { nodeId: 'junior_math_pep_c9_s3', chapterTitle: '第 9 章 不等式与不等式组', nodeTitle: '9.3 一元一次不等式组' },
    dim1_prerequisites: { textbookRef: '人教版《义务教育教科书·数学》七年级下册，第 9 章 不等式与不等式组，§9.3（第 127 页）。', formulas: [] },
    dim2_decoding: { items: [] },
    dim3_motherModel: { modelName: '逐个求解再取交集', mnemonic: '各自求解，数轴取交集，端点查实空。' },
    dim5_standardSolution: {
      steps: [
        { content: '由 $x-2>1$ 得 $x>3$。', scoreTag: '3分' },
        { content: '由 $2x+1\\leq 11$ 得 $x\\leq 5$。', scoreTag: '3分' },
        { content: '取公共部分得 $3<x\\leq 5$。', scoreTag: '2分' }
      ]
    },
    dim6_trapsAndChecks: { traps: [{ wrongReason: '3为空心圈不包含，5为实心点包含。' }] },
    dim8_graphAndVariants: { relatedNodes: [] },
    dim9_masterNote: { pitfallMnemonic: '公共部分看数轴，实心包含空心除。' }
  })
};

test('几何题自动注入红色虚线辅助线、阴影三角、去重采分步骤与隐藏变式答案', () => {
  const deepStudy = buildDeepStudyDigest(CIRCLE_QUESTION);
  const html = render({ ...CIRCLE_QUESTION, deepStudy });

  assert.equal(deepStudy.practical.module1.textbookCoord, '人教版九上 第24章 §24.1 P79');
  assert.doesNotMatch(html, /先读清题目条件|识别题中给出的数量或位置条件|列出已知关系后再计算/);
  assert.match(html, /stroke="#e11d48"/);
  assert.match(html, /stroke-dasharray="5,4"/);
  assert.match(html, /连半径 r/);
  assert.match(html, /【3分】/);
  assert.match(html, /【2分】/);
  // Step content must not repeat in Module 2 or 4
  assert.equal(html.split('AM=\\sqrt{13^2-5^2}=12').length - 1, 1);
  // Drawer A answer hidden by default, Drawer B deduplicated + normalized label
  assert.match(html, /<details class="jm-drawer jm-drawer-variant" data-practical-drawer="variant">/);
  assert.match(html, /<details class="jm-variant-reveal">/);
  assert.match(html, new RegExp(JUNIOR_RELATED_KNOWLEDGE_LABEL));
  assert.doesNotMatch(html, /高中衔接|重复关联测试|兼职/);
  const bridgeId = JUNIOR_MATH_PEP_NODES.get('junior_math_pep_c24_s1').seniorBridgeNodeIds[0];
  assert.equal((html.match(new RegExp(`data-practical-jump-node="${bridgeId}"`, 'g')) || []).length, 1);
});

test('统计与不等式组题自动生成数形结合图解 SVG 且消除重复套话', () => {
  const statsPractical = buildJuniorMathPractical(STATS_QUESTION);
  assert.equal(statsPractical.module1.textbookCoord, '人教版七下 第10章 §10.1 P135');
  assert.equal(statsPractical.module1.formulas.length, 1);
  assert.equal(statsPractical.module2.processDiagram.kind, 'statistics_bars');
  assert.match(statsPractical.module2.processDiagram.svg, /35%/);
  assert.match(statsPractical.module2.processDiagram.svg, /70\/200/);
  assert.equal(statsPractical.module3.shortcut, null);

  const ineqPractical = buildJuniorMathPractical(INEQUALITY_QUESTION);
  assert.equal(ineqPractical.module2.processDiagram.kind, 'inequality_numberline');
  assert.match(ineqPractical.module2.processDiagram.svg, /公共解集/);
  assert.match(ineqPractical.module2.processDiagram.svg, /stroke="#e11d48"/);

  // Check rational-number fraction doesn't trigger fraction-equation label and no duplicate 看到
  const rationalHtml = render({
    ...STATS_QUESTION,
    manual_node_id: 'junior_math_pep_c1_s2',
    stem_text: '求 $-\\frac{7}{2}$ 的绝对值和相反数。',
    math_study_json: JSON.stringify({
      subject: 'junior_math',
      primaryNode: { nodeId: 'junior_math_pep_c1_s2', chapterTitle: '第 1 章 有理数', nodeTitle: '1.2 有理数' },
      dim1_prerequisites: { textbookRef: '人教版七上 第 1 章 §1.2（第 8 页）。', formulas: [] },
      dim2_decoding: { items: [] },
      dim3_motherModel: { modelName: '相反数与绝对值', recognitionFeatures: ['相反数', '绝对值'], mnemonic: '负数绝对值为相反数。' },
      dim5_standardSolution: { steps: [{ stepTitle: '求相反数', content: '变符号得 $\\frac{7}{2}$。', scoreTag: '3分' }, { stepTitle: '求绝对值', content: '取正数得 $\\frac{7}{2}$。', scoreTag: '3分' }] },
      dim6_trapsAndChecks: { traps: [] },
      dim8_graphAndVariants: { relatedNodes: [] },
      dim9_masterNote: { pitfallMnemonic: '看清符号再取值。' }
    }),
    deepStudy: buildDeepStudyDigest({
      stage: 'junior',
      subject_key: 'math',
      manual_node_id: 'junior_math_pep_c1_s2',
      stem_text: '求 $-\\frac{7}{2}$ 的绝对值和相反数。',
      math_study_json: JSON.stringify({
        subject: 'junior_math',
        primaryNode: { nodeId: 'junior_math_pep_c1_s2', chapterTitle: '第 1 章 有理数', nodeTitle: '1.2 有理数' },
        dim1_prerequisites: { textbookRef: '人教版七上 第 1 章 §1.2（第 8 页）。', formulas: [] },
        dim2_decoding: { items: [] },
        dim3_motherModel: { modelName: '相反数与绝对值', recognitionFeatures: ['相反数', '绝对值'], mnemonic: '负数绝对值为相反数。' },
        dim5_standardSolution: { steps: [{ stepTitle: '求相反数', content: '变符号得 $\\frac{7}{2}$。', scoreTag: '3分' }, { stepTitle: '求绝对值', content: '取正数得 $\\frac{7}{2}$。', scoreTag: '3分' }] },
        dim6_trapsAndChecks: { traps: [] },
        dim8_graphAndVariants: { relatedNodes: [] },
        dim9_masterNote: { pitfallMnemonic: '看清符号再取值。' }
      })
    })
  });
  assert.doesNotMatch(rationalHtml, /看到「看到/);
  assert.doesNotMatch(rationalHtml, /找公分母/);
  assert.match(rationalHtml, /看到「相反数 \/ 绝对值」/);
});

test('Word 讲义导出（题库组卷 + 教师面授讲义）包含精简4模块与内置过程图 SVG', async () => {
  const circleHydrated = {
    qId: CIRCLE_QUESTION.q_id,
    stage: 'junior',
    subjectKey: 'math',
    questionType: '解答题',
    difficulty: '中等',
    stem: CIRCLE_QUESTION.stem_text,
    options: [],
    answer: CIRCLE_QUESTION.answer_text,
    diagramSvg: CIRCLE_QUESTION.diagram_svg,
    mathStudy: JSON.parse(CIRCLE_QUESTION.math_study_json),
    deepStudy: buildDeepStudyDigest(CIRCLE_QUESTION)
  };
  const statsHydrated = {
    qId: STATS_QUESTION.q_id,
    stage: 'junior',
    subjectKey: 'math',
    questionType: '解答题',
    difficulty: '基础',
    stem: STATS_QUESTION.stem_text,
    options: [],
    answer: STATS_QUESTION.answer_text,
    diagramSvg: '',
    mathStudy: JSON.parse(STATS_QUESTION.math_study_json),
    deepStudy: buildDeepStudyDigest(STATS_QUESTION)
  };

  const { bytes } = await buildPaperDocument({}, {
    questions: [circleHydrated, statsHydrated],
    stage: 'junior',
    subjectLabel: '数学',
    paperId: 'qb-test-practical'
  });
  assert.equal(Buffer.from(bytes.subarray(0, 4)).toString('hex'), '504b0304');
  const qbankArchive = Buffer.from(bytes).toString('utf8');
  assert.match(qbankArchive, /【教材溯源与核心公式】/);
  assert.match(qbankArchive, /人教版九上 第24章 §24\.1 P79/);
  assert.match(qbankArchive, /人教版七下 第10章 §10\.1 P135/);
  assert.match(qbankArchive, /【破题抓手与过程图解】/);
  assert.match(qbankArchive, /【满分规范步骤（含中考采分点）】/);
  assert.match(qbankArchive, /【易错红线与老师微笔记】/);
  assert.match(qbankArchive, /figure-\d+\.svg/);
  assert.match(qbankArchive, /stroke="#e11d48"/);
  assert.doesNotMatch(qbankArchive, /兼职|先读清题目条件/);

  const handout = buildTeacherDispatchHandoutDocx({
    dispatch: {
      subjectLabel: '初中数学',
      units: [{
        nodeId: 'junior_math_pep_c24_s1',
        nodeTitle: '24.1 圆的有关性质',
        stuckStudents: [{ studentName: '李明', wrongQIds: ['qb_jmpep_24_1_m_v2'], reasonTags: ['概念不清'] }],
        motherQuestions: [circleHydrated],
        acceptanceVariants: [statsHydrated]
      }]
    }
  });
  const handoutArchive = Buffer.from(handout.bytes).toString('utf8');
  assert.equal(Buffer.from(handout.bytes.subarray(0, 4)).toString('hex'), '504b0304');
  assert.match(handoutArchive, /【教材溯源与核心公式】/);
  assert.match(handoutArchive, /figure-\d+\.svg/);
});
