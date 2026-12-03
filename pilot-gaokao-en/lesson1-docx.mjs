import { DocxDocument, sanitizeDocxFileName } from '../docx-builder.mjs';
import { GRAMMAR_CLOZE_PASSAGE } from './grammar-cloze.mjs';
import { READING_B_PASSAGE } from './reading-b.mjs';
import { PILOT_GAOKAO_EN_SET } from './index.mjs';
import { THEMATIC_RADIATION_ATLAS } from '../gaokao-english-themes.mjs';

export function buildGrammarDecisionTreeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 260" width="680" height="260" role="img">
    <rect width="680" height="260" fill="#ffffff" rx="8"/>
    <rect x="200" y="12" width="280" height="34" rx="8" fill="#1e3a8a"/>
    <text x="340" y="34" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="14" font-weight="bold">高考语法填空 3秒双轨决策图（10空=15分）</text>

    <line x1="270" y1="46" x2="170" y2="74" stroke="#2563eb" stroke-width="2.2"/>
    <line x1="410" y1="46" x2="510" y2="74" stroke="#e11d48" stroke-width="2.2"/>

    <rect x="30" y="74" width="280" height="32" rx="6" fill="#eff6ff" stroke="#2563eb" stroke-width="1.8"/>
    <text x="170" y="95" text-anchor="middle" fill="#1d4ed8" font-family="Arial,sans-serif" font-size="13" font-weight="bold">左轨：有提示词（通常 6~7 空）</text>

    <rect x="370" y="74" width="280" height="32" rx="6" fill="#fff1f2" stroke="#e11d48" stroke-width="1.8"/>
    <text x="510" y="95" text-anchor="middle" fill="#be123c" font-family="Arial,sans-serif" font-size="13" font-weight="bold">右轨：无提示词纯空格（通常 3~4 空）</text>

    <rect x="30" y="118" width="280" height="126" rx="6" fill="#f8fafc" stroke="#bfdbfe" stroke-width="1.4"/>
    <text x="44" y="140" fill="#0f172a" font-family="Arial,sans-serif" font-size="12" font-weight="bold">1. 提示是动词：先查句子缺不缺谓语</text>
    <text x="56" y="158" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 缺谓语 → 时态 + 被动 + 主谓一致 (are revealed)</text>
    <text x="56" y="176" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 不缺谓语 → 非谓语 to do / doing / done</text>
    <text x="44" y="200" fill="#0f172a" font-family="Arial,sans-serif" font-size="12" font-weight="bold">2. 词性转换（名/形/副）与级的变化</text>
    <text x="56" y="218" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 动→名(guidance) | 名→形(strategic) | 形→副(digitally)</text>
    <text x="56" y="236" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 形容词/副词有时考比较级或最高级</text>

    <rect x="370" y="118" width="280" height="126" rx="6" fill="#fffafb" stroke="#fecdd3" stroke-width="1.4"/>
    <text x="384" y="140" fill="#0f172a" font-family="Arial,sans-serif" font-size="12" font-weight="bold">1. 名词前缺限定 → 冠词 a/an/the 或代词</text>
    <text x="396" y="158" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 最高级前必加 the（one of the earliest）</text>
    <text x="384" y="182" fill="#0f172a" font-family="Arial,sans-serif" font-size="12" font-weight="bold">2. 名词前有搭配/无动词 → 介词 (by/with/for)</text>
    <text x="384" y="206" fill="#0f172a" font-family="Arial,sans-serif" font-size="12" font-weight="bold">3. 有两个独立谓语动词 → 连词/从句词</text>
    <text x="396" y="224" fill="#334155" font-family="Arial,sans-serif" font-size="11.5">• 并列(and/but) | 逗号非限定从句(which)</text>
  </svg>`;
}

export function buildLesson1PreviewModel(pilotSet = PILOT_GAOKAO_EN_SET) {
  const rb = pilotSet.passages.find(p => p.id === 'en25_reading_b') || READING_B_PASSAGE;
  const gc = pilotSet.passages.find(p => p.id === 'en25_grammar_cloze') || GRAMMAR_CLOZE_PASSAGE;

  const quizWords15 = [
    ...gc.vocabNetwork.slice(0, 8),
    ...rb.vocabNetwork.slice(0, 7)
  ].map((item, idx) => ({
    no: idx + 1,
    word: item.word,
    textbookRef: item.textbookRef,
    drillPrompt: idx % 2 === 0
      ? `写出派生词 / 词性转换：${item.word} → __________`
      : `区分辨析：${item.confusable.pairs}`,
    keyAnswer: idx % 2 === 0 ? item.wordFamily : item.confusable.mnemonic
  }));

  const quizSentences3 = [
    {
      no: 1,
      en: gc.syntaxDissections[0].sentence,
      task: '用括号（）标出修饰成分并翻译主干：',
      answer: `${gc.syntaxDissections[0].trunkSummary} | ${gc.syntaxDissections[0].zh}`
    },
    {
      no: 2,
      en: rb.syntaxDissections[0].sentence,
      task: '圈出 3 个 who 定语从句并说出 demand 后为何填 earn：',
      answer: `${rb.syntaxDissections[0].trunkSummary} | ${rb.syntaxDissections[0].gaokaoGrammarPoint}`
    },
    {
      no: 3,
      en: gc.syntaxDissections[1].sentence,
      task: '找出从句的三个并列主语与真正谓语动词：',
      answer: `${gc.syntaxDissections[1].trunkSummary} | ${gc.syntaxDissections[1].zh}`
    }
  ];

  const variantGrammarText = [
    'A special showcase at the Suzhou Museum is featuring silk embroidery inspired by classical gardens, ____1____ dates back more than 2,000 years.',
    'Suzhou embroidery is one of ____2____ finest traditional handicrafts in China. Artists hope ____3____ (combine) ancient stitches with modern light design.',
    '“Every thread requires steady focus and clear ____4____ (guide) from master craftsmen,” says curator Lin.',
    '“Subtle colors ____5____ (choose) carefully before work begins, and a skilled artist always ____6____ (keep) each detail balanced ____7____ extreme patience.”',
    'The ____8____ (harmony) mix of light and shadow, the patience in fine needlework, ____9____ the poetic themes behind every pattern make each piece ____10____ (deep) moving.'
  ].join('\n');

  const variantAnswers = [
    ['1', '无提示词 · 非限制性定语从句', 'which', '逗号后指代物 silk embroidery 且缺主语'],
    ['2', '无提示词 · 最高级定冠词', 'the', 'one of the + 最高级 finest'],
    ['3', '有提示词 · 不定式宾语', 'to combine', 'hope to do sth. 固定搭配'],
    ['4', '有提示词 · 动转名', 'guidance', '形容词 clear 修饰抽象名词'],
    ['5', '有提示词 · 时态语态主谓一致', 'are chosen', '复数 colors + 一般现在时被动'],
    ['6', '有提示词 · 谓语三单', 'keeps', '单数主语 a skilled artist + always'],
    ['7', '无提示词 · 方式介词', 'with', 'with extreme patience 以极大耐心'],
    ['8', '有提示词 · 名转形', 'harmonious', '修饰名词 mix'],
    ['9', '无提示词 · 三元并列连词', 'and', 'A, B, and C 并列主语'],
    ['10', '有提示词 · 形转副', 'deeply', '副词修饰形容词 moving']
  ];

  return {
    title: '第 1 课：句子骨架与语法填空抢分',
    subtitle: '基础一般学生（75–90分起点）· 2 小时面授攻坚讲义（含词句抽测 + 真题母题 + 变灯验收）',
    targetOutcome: '2 小时首课打通“剥离长难句主干 → 语法填空 10 空保 8 争 9（12~13.5分）”与“阅读主干定位”核心抢分链条。',
    timeline: [
      ['00–20 分钟（20分钟）', '第一阶段：课前词句抽测', '15 个高频派生/形似词快测 + 3 句长难句主干剥离与英译汉'],
      ['20–90 分钟（70分钟）', '第二阶段：核心技法与真题母题精讲', '三步去修饰找主干法 + 语法填空双轨秒杀图 + 2025全国Ⅰ卷《围棋展》精讲'],
      ['90–120 分钟（30分钟）', '第三阶段：当堂限时得分训练与验收', '10空同源变式语法填空(15分) + 阅读B篇5题限时练(12.5分) + ≥80%变灯签核']
    ],
    stage1: {
      quizWords15,
      quizSentences3
    },
    stage2: {
      threeStepSkeleton: [
        '第一步【砍介词短语】：先用括号括掉 in/at/on/with/for/by 等介词短语（如 at the Jiushi Art Museum in Shanghai）。',
        '第二步【剥从句与非谓语】：标出逗号后的非限制性定语从句（which...）及过去/现在分词后置定语（inspired by... / following each move）。',
        '第三步【锁死主谓宾】：剩下的唯一核心动作即句子骨架（如 An exhibition is featuring artwork），由此一眼看清“空处到底缺不缺谓语动词”！'
      ],
      syntaxTable: [
        ...gc.syntaxDissections,
        ...rb.syntaxDissections.slice(0, 2)
      ],
      decisionSvg: buildGrammarDecisionTreeSvg(),
      motherPassage: gc
    },
    stage3: {
      variantGrammarText,
      variantAnswers,
      readingPractice: rb
    }
  };
}

export function buildLesson1HandoutDocx(pilotSet = PILOT_GAOKAO_EN_SET) {
  const model = buildLesson1PreviewModel(pilotSet);
  const doc = new DocxDocument();

  doc.addCoverBanner({
    kicker: '考点消灯｜湖北新高考英语全闭环提分系统（mrxu.uk）· 线下 2 小时面授样板讲义',
    title: `《${model.title}》`,
    metaLine: '适用对象：基础一般学员（75–90分） ｜ 课时：120 分钟 ｜ 授课老师：________ ｜ 学员姓名：________'
  });

  doc.addCallout('本节面授交付目标（零 AI 算力 · 真题闭环）', [
    `• ${model.targetOutcome}`,
    '• 授课老师课堂节奏严控：前 20 分钟抽测直查前置漏洞，中间 70 分钟讲透“句子骨架+双轨图谱”，最后 30 分钟真枪实弹限时验收（≥80% 正确率即转绿过关）。'
  ], { fill: 'EFF6FF', borderColor: '1D4ED8', titleColor: '1E3A8A' });

  doc.addHeading(1, '120 分钟课堂精准时间轴');
  doc.addTable({
    headers: ['时段与时长', '教学模块', '授课老师核心动作与交付标准'],
    rows: model.timeline,
    colWidthsPct: [22, 26, 52],
    headerFill: '1B365D'
  });

  // 第一阶段
  doc.addHeading(1, '第一阶段（0–20 分钟）：课前词句抽测过关单');
  doc.addParagraph('请学员先独立完成以下 15 个高频核心词转换与 3 句主干剥离，授课老师当场红笔圈出卡壳点（目标：≥12/15 词、≥2/3 句通过）。', { spaceAfter: 60 });
  doc.addTable({
    headers: ['序号', '核心词', '人教版定位', '课堂抽测题（请学员手写）', '得分(✓/✗)'],
    rows: model.stage1.quizWords15.map(w => [String(w.no), w.word, w.textbookRef, w.drillPrompt, '____']),
    colWidthsPct: [7, 14, 21, 48, 10],
    headerFill: '0F766E'
  });

  doc.addHeading(2, '句式骨架手写抽测（3 句 · 标主干并翻译）');
  model.stage1.quizSentences3.forEach(s => {
    doc.addRichParagraph([
      { text: `第 ${s.no} 句：`, bold: true, color: '1E3A8A', sizeHalfPt: 20 },
      { text: s.en, color: '0F172A', sizeHalfPt: 20 }
    ], { spaceBefore: 40, spaceAfter: 20, keepNext: true });
    doc.addParagraph(`任务：${s.task}`, { color: '475569', sizeHalfPt: 18, spaceAfter: 20, keepNext: true });
    doc.addAnswerSpace(2, '学员作答：');
  });

  // 第二阶段
  doc.addPageBreak();
  doc.addHeading(1, '第二阶段（20–90 分钟，共 70 分钟）：核心技法与真题母题精讲');
  doc.addHeading(2, '技法一（25 分钟）：三步剥离句子骨架法');
  model.stage2.threeStepSkeleton.forEach(line => {
    doc.addParagraph(`• ${line}`, { indentLeft: 140, spaceAfter: 40, line: 300 });
  });

  doc.addTable({
    headers: ['真题例句', '【句子主干】与【修饰成分】拆解', '映射高考语法填空高频考点'],
    rows: model.stage2.syntaxTable.map(item => [
      item.sentence,
      `【主干】${item.trunkSummary}\n【修饰】${item.modifierSummary}`,
      `${item.gaokaoGrammarPoint}\n微练：${item.miniDrill.prompt}`
    ]),
    colWidthsPct: [34, 34, 32],
    headerFill: '1B365D'
  });

  doc.addHeading(2, '技法二（25 分钟）：语法填空双轨秒杀图谱');
  doc.addParagraph('做任何语法填空前先用 3 秒分轨：右看有没有括号提示词，左看句子主干缺不缺谓语动词。', { spaceAfter: 50, keepNext: true });
  doc.addQuestionImage({ svg: model.stage2.decisionSvg, description: '高考语法填空双轨秒杀决策图' });

  doc.addHeading(2, '技法三（20 分钟）：2025 新课标Ⅰ卷真题母题《围棋艺术展》逐空精讲');
  doc.addCallout('【完整语篇原文（不拆散 · 56–65 空）】', [
    ...model.stage2.motherPassage.sentences.map(s => s.en)
  ], { fill: 'F8FAFC', borderColor: '334155', titleColor: '0F172A' });

  doc.addTable({
    headers: ['题号', '考点轨与标签', '语境锁定（关键词）', '答案', '高频失分红线与避坑提示'],
    rows: model.stage2.motherPassage.questions.map(q => [
      String(q.qNo),
      q.typeTag,
      q.paraphraseMap,
      q.answer,
      q.distractorBreakdown.trap
    ]),
    colWidthsPct: [7, 22, 26, 13, 32],
    headerFill: '9F1239'
  });

  const rad = THEMATIC_RADIATION_ATLAS.culture_art;
  const radRows = [
    ...rad.verbs.map(x => ['话题核心动词', `${x.word} ${x.phonetic}`, x.meaning, x.collocation]),
    ...rad.nouns.map(x => ['话题核心名词', `${x.word} ${x.phonetic}`, x.meaning, x.collocation]),
    ...rad.attitudes.map(x => ['态度情感形副', `${x.word} ${x.phonetic}`, x.meaning, x.collocation]),
    ...rad.writingPhrases.map(x => ['高分写作短语', x.phrase, x.meaning, x.usage])
  ];
  doc.addHeading(2, `技法四（拓展标配）：【主题辐射词汇学习】（话题：${rad.topicLabel} · 共 ${radRows.length} 项）`);
  doc.addTable({
    headers: ['四维分类', '核心词 / 高分短语', '精准释义', '高频搭配 / 写作场景'],
    rows: radRows,
    colWidthsPct: [16, 26, 26, 32],
    headerFill: '0F766E'
  });

  // 第三阶段
  doc.addPageBreak();
  doc.addHeading(1, '第三阶段（90–120 分钟，共 30 分钟）：当堂限时得分训练与变灯验收');
  doc.addHeading(2, '验收 A（12 分钟 · 15 分）：同源变式语法填空《苏州刺绣艺术展》');
  doc.addParagraph(model.stage3.variantGrammarText, { line: 320, spaceAfter: 80 });
  doc.addTable({
    headers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    rows: [Array(10).fill('________')],
    colWidthsPct: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
    headerFill: '1D4ED8'
  });

  doc.addHeading(2, '验收 B（15 分钟 · 12.5 分）：2025 真题阅读 B 篇主干定位限时练');
  model.stage3.readingPractice.sentences.forEach(s => {
    doc.addParagraph(s.en, { line: 300, spaceAfter: 35 });
  });
  model.stage3.readingPractice.questions.forEach(q => {
    doc.addParagraph(`${q.stem}\n${q.options.join('   ')}`, { spaceBefore: 35, spaceAfter: 35, keepNext: false });
  });

  doc.addSignatureRow([
    { title: '当堂词句过关', line: '____ / 18 项' },
    { title: '验收得分（总 27.5 分）', line: '____ 分（≥22分=80%即转绿）' },
    { title: '授课老师签核', line: '____________' }
  ]);

  // 附录：授课老师参考答案
  doc.addPageBreak();
  doc.addHeading(1, '附录：授课老师核对答案与课堂讲评要点');
  doc.addHeading(2, '1. 课前 15 词 + 3 句参考答案');
  doc.addTable({
    headers: ['题号', '核心词', '答案 / 辨析口诀'],
    rows: model.stage1.quizWords15.map(w => [String(w.no), w.word, w.keyAnswer]),
    colWidthsPct: [10, 20, 70],
    headerFill: '334155'
  });
  model.stage1.quizSentences3.forEach(s => {
    doc.addParagraph(`第 ${s.no} 句参考：${s.answer}`, { spaceAfter: 40 });
  });

  doc.addHeading(2, '2. 验收 A（苏州刺绣变式语法填空）逐空答案');
  doc.addTable({
    headers: ['空号', '考查类型', '标准答案', '授课老师点评关键点'],
    rows: model.stage3.variantAnswers,
    colWidthsPct: [10, 25, 20, 45],
    headerFill: '0F766E'
  });

  doc.addHeading(2, '3. 验收 B（阅读 B 篇）逐题解析与错因');
  model.stage3.readingPractice.questions.forEach(q => {
    doc.addRichParagraph([
      { text: `${q.qNo}. 答案 ${q.answer}（${q.typeTag}） `, bold: true, color: '15803D', sizeHalfPt: 19 },
      { text: `\n定位：${q.evidenceQuote}\n转换：${q.paraphraseMap}`, color: '1E293B', sizeHalfPt: 19 }
    ], { spaceBefore: 35, spaceAfter: 45, shadingFill: 'F8FAFC' });
  });

  return {
    bytes: doc.toUint8Array(),
    fileName: sanitizeDocxFileName('第1课_句子骨架与语法填空抢分_2小时面授攻坚讲义.docx')
  };
}
