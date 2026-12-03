export const PINHOLE_CARD_ID = 'art_hubei_jun_v1_stem_complete_v1_phys_k_13';
const PINHOLE_NODE_ID = 'junior_phys_c13_i6';

const headings = {
  foundation: '教材知识全解（基础帮）',
  methods: '原理图解与二级结论（方法帮）',
  example: '左讲右例·典型母题精析（例题帮）',
  pitfalls: '易错易混警示（易错帮）'
};

const studyGuide = {
  foundation: {
    principle: '光在同种均匀介质中沿直线传播。小孔足够小时，物体各点发出的光沿直线穿过小孔，分别到达光屏的对应位置，形成倒立的实像。',
    referenceNote: '第88页为本节起始页，小孔成像实验见同节第90页。',
    rules: [
      { title: '像的正倒、虚实与形状', body: '物体上端的光穿孔后落在屏的下方，下端的光落在屏的上方。实际光线到达光屏，所以形成倒立的实像。圆孔、三角形孔和正方形孔只要足够小，都能得到与物体轮廓一致的倒立像。' },
      { title: '像的大小', body: '物高和屏到孔的距离固定时，物体靠近小孔，像变大。物高和物到孔的距离固定时，光屏远离小孔，像也变大。像距大于、等于或小于物距时，像分别放大、等大或缩小。' },
      { title: '亮度与清晰度', body: '其他条件相同时，适当扩大孔径会让更多光到达光屏，像变亮。孔过大时，各束光在屏上重叠，轮廓变模糊。开口足够大时，屏上可能只见近似孔形的光斑。' }
    ]
  },
  methods: {
    similarity: '画出 A–O–A′ 和 B–O–B′。因为 AB ∥ A′B′，所以∠ABO = ∠A′B′O，∠BAO = ∠B′A′O，两组对应角相等，△ABO ∽ △A′B′O。从 O 向两条平行底边 AB 和 A′B′ 作垂线，两条对应的高分别是物距 u 和像距 v。因此，像与物的底边长度之比等于对应的高之比 v/u。',
    formula: '像高 / 物高 = 像距 / 物距，即 h像/h物 = A′B′/AB = v/u。',
    variables: [
      { label: 'u（物距）', description: '物体 AB 到小孔 O 的垂直距离' },
      { label: 'v（像距）', description: '小孔 O 到接收像的光屏的垂直距离' }
    ],
    conditions: '同种均匀介质、孔足够小，且物体与光屏平行。比较大小时固定物高，并让另一个距离保持不变。',
    mnemonic: '孔小成倒实，形状随物体；物近像远像变大，孔大变亮成光斑',
    diagramAlt: '物体 AB 位于小孔 O 左侧，光屏位于右侧。光线 AO 到屏下方 A′，光线 BO 到屏上方 B′。物距为 u，像距为 v。'
  },
  example: {
    stem: '高 6 cm 的发光箭头距小孔 18 cm，屏在另一侧距孔 27 cm，求屏上像的高度、正倒及虚实',
    steps: [
      { title: '审题建模', body: '物高 h物 = 6 cm，物距 u = 18 cm，像距 v = 27 cm。三个量的单位都是 cm。', comment: '① 审题先看单位是否统一' },
      { title: '由相似列式', body: '由 △ABO ∽ △A′B′O，得 h像/6 cm = 27 cm/18 cm。', comment: '② 找准分子分母对应关系（像高对像距、物高对物距）' },
      { title: '计算并判像', body: 'h像 = 6 cm × 27/18 = 9 cm。物体上端的光落在屏下方，像倒立。光屏承接的是实际光线，形成实像。', comment: '③ 问答题必须答全‘大小 + 正倒 + 虚实’三要素，漏一项扣 1 分' }
    ],
    answer: '像高 9 cm，倒立，实像。',
    scoring: '采分示例共 3 分，像的大小、正倒、虚实各 1 分。'
  },
  pitfalls: [
    { trap: '小孔的形状决定像的形状。', correct: '孔足够小时，像的形状随物体。例如月牙形的太阳经过近似圆形的小孔，可以在地面形成月牙形的像。' },
    { trap: '小孔成像一定缩小。', correct: '先比较 v 和 u。像距 v 大于物距 u 时，像比物体大。' },
    { trap: '把孔开大，像就会更大、更清楚。', correct: '像高按物高、像距和物距计算。孔变大主要增加进光量，孔过大时亮斑重叠会使像模糊。' },
    { trap: '把屏上的暗影当成倒立实像。', correct: '影子来自光被遮挡，像由来自物体各点的光按光路在屏上形成。' }
  ],
  pitfallAnalysis: [
    { title: '为什么学生容易把“小孔形状”和“像的形状”混淆', body: '生活中常见的影子和遮光片的透光轮廓，很容易让人把孔当作“印章”。小孔成像时，小孔主要限制光线方向。物体的不同点各有一条代表性光线经孔射到屏上，逐点对应后的轮廓随物体。' },
    { title: '小孔变大后为何不再成像而变成光斑', body: '孔变大后，同一物点可通过孔内的不同位置射向光屏，原本的一个像点被摊成一片亮斑。不同物点的位置不同，各自的亮斑会错开并相互叠加，于是细节和轮廓逐渐模糊。开口大到孔的轮廓占主导时，屏上主要看到近似孔形的光斑。' }
  ],
  pitfallMnemonic: '孔小看物形，像高看距离，孔过大容易只见光斑。'
};

const diagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 664 270" role="img" aria-label="小孔成像光路图">
<title>小孔成像光路图</title>
<desc>物体 AB 与像 A′B′ 平行，光路 A–O–A′ 与 B–O–B′ 在小孔 O 交叉。物距 u，像距 v。</desc>
<rect x="1" y="1" width="662" height="268" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
<g font-family="Arial, Microsoft YaHei, sans-serif" font-size="21" fill="#152742">
<text x="136" y="39" text-anchor="middle">物体 AB</text>
<text x="288" y="39" text-anchor="middle">遮光板</text>
<text x="516" y="39" text-anchor="middle">光屏</text>
<line x1="70" y1="125" x2="582" y2="125" stroke="#8495a9" stroke-width="1.4" stroke-dasharray="6 5"/>
<path d="M136 85 L288 125 L136 165 Z" fill="#fff4eb"/>
<path d="M288 125 L516 65 L516 185 Z" fill="#e8f5f8"/>
<path d="M136 85 L516 185" fill="none" stroke="#a83e2c" stroke-width="2.8"/>
<path d="M136 165 L516 65" fill="none" stroke="#116277" stroke-width="2.8"/>
<path d="M193 94 L206 103 L190 104 Z M193 156 L206 147 L190 146 Z" fill="#334155"/>
<path d="M406 150 L420 160 L403 161 Z M406 100 L420 90 L403 89 Z" fill="#334155"/>
<path d="M288 52 V115 M288 135 V203" stroke="#334155" stroke-width="4"/>
<path d="M516 52 V203" stroke="#334155" stroke-width="3.5"/>
<path d="M136 163 V87 M129 97 L136 85 L143 97 M516 67 V183 M509 173 L516 185 L523 173" fill="none" stroke="#183957" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="288" cy="125" r="4" fill="#152742"/>
<text x="115" y="90" text-anchor="end">A</text>
<text x="115" y="171" text-anchor="end">B</text>
<path d="M312 104 L293 120" fill="none" stroke="#475569" stroke-width="1.5"/>
<text x="314" y="100" font-size="18" font-weight="bold">小孔 O</text>
<text x="536" y="72">B′</text>
<text x="536" y="191">A′</text>
<text x="572" y="151" font-size="18">像 A′B′</text>
<path d="M136 206 V226 M288 206 V226 M516 206 V226 M138 220 H286 M290 220 H514" fill="none" stroke="#475569" stroke-width="1.7"/>
<path d="M144 215 L136 220 L144 225 M280 215 L288 220 L280 225 M296 215 L288 220 L296 225 M508 215 L516 220 L508 225" fill="none" stroke="#475569" stroke-width="1.7"/>
<text x="212" y="250" text-anchor="middle">u（物距）</text>
<text x="402" y="250" text-anchor="middle">v（像距）</text>
</g></svg>`;

export function pinholeCardDetails(row) {
  if (row.kb_id !== PINHOLE_CARD_ID || row.node_id !== PINHOLE_NODE_ID || row.subject_key !== 'phys') return null;
  return {
    textbookRef: '人教版《物理》八年级上册（2024年修订版）第88页',
    plainDefinition: studyGuide.foundation.principle,
    formulaOrTemplate: studyGuide.methods.formula,
    trapComparison: studyGuide.pitfalls,
    svgDiagram: diagram,
    studyGuide
  };
}

export function appendPinholeStudyGuide(manual, { studyGuide: guide, textbookRef, svgDiagram }) {
  const moduleHeading = title => manual.addParagraph(title, {
    bold: true, sizeHalfPt: 30, color: '1B365D', spaceBefore: 180, spaceAfter: 70, keepNext: true
  });
  moduleHeading(headings.foundation);
  const condition = '同种均匀';
  const [before, after] = guide.foundation.principle.split(condition);
  manual.addRichParagraph([{ text: before }, { text: condition, bold: true }, { text: after }]);
  manual.addParagraph(textbookRef + '。' + guide.foundation.referenceNote);
  for (const rule of guide.foundation.rules) {
    manual.addParagraph(rule.title, { bold: true, keepNext: true });
    manual.addParagraph(rule.body);
  }

  moduleHeading(headings.methods);
  manual.addQuestionImage({ svg: svgDiagram, description: guide.methods.diagramAlt, keepNext: true });
  manual.addParagraph(guide.methods.similarity);
  manual.addParagraph(guide.methods.formula, { bold: true });
  for (const field of guide.methods.variables) manual.addParagraph(field.label + '为' + field.description + '。');
  manual.addParagraph(guide.methods.conditions);
  manual.addParagraph(guide.methods.mnemonic, { bold: true });

  moduleHeading(headings.example);
  manual.addParagraph(guide.example.stem + '。', { keepNext: true });
  manual.addTable({
    headers: ['规范作答', '边批与采分'],
    rows: guide.example.steps.map(step => [step.title + '。' + step.body, step.comment]),
    colWidthsPct: [63, 37], cellSizeHalfPt: 24
  });
  manual.addParagraph(guide.example.answer, { bold: true, keepNext: true });
  manual.addParagraph(guide.example.scoring);

  moduleHeading(headings.pitfalls);
  manual.addTable({
    headers: ['易错说法', '正确理解'],
    rows: guide.pitfalls.map(item => [item.trap, item.correct]), cellSizeHalfPt: 24
  });
  manual.addParagraph('错因深度剖析', { bold: true, keepNext: true });
  for (const analysis of guide.pitfallAnalysis) {
    manual.addParagraph(analysis.title, { bold: true, keepNext: true });
    manual.addParagraph(analysis.body);
  }
  manual.addParagraph('一句话避坑口诀', { bold: true, keepNext: true });
  manual.addParagraph(guide.pitfallMnemonic, { bold: true });
}
