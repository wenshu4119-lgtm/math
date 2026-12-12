// 考点消灯｜湖北新高考英语全闭环提分引擎（主题辐射词汇 + 六维词网 + 长难句解剖 + 每日四项过关 + 四阶面授讲义）
import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { PILOT_PASSAGES, scoreTranslationAnswer } from './pilot-gaokao-en/index.mjs';
import { buildGrammarDecisionTreeSvg, buildLesson1HandoutDocx } from './pilot-gaokao-en/lesson1-docx.mjs';
import {
  THEMATIC_RADIATION_ATLAS,
  buildVisualSyntaxDissections,
  classifyPassageTopic,
  cleanHollowText,
  extractBilingualSentences,
  normalizeVocabNetwork
} from './gaokao-english-themes.mjs';

export { THEMATIC_RADIATION_ATLAS, classifyPassageTopic, scoreTranslationAnswer };

const PILOT_BY_QID = new Map(PILOT_PASSAGES.map(p => [p.sourceQId, p]));

export const ENGLISH_LESSON_LADDER = [
  {
    stage: 1,
    title: '第 1 课：句子骨架与语法填空抢分',
    targetScore: '语法填空稳拿 10.5~13.5/15 分 + 阅读定位主干',
    focusNode: 'senior_en_c36_i7',
    focusType: '语法填空',
    threeSteps: [
      '第一步【砍介词短语】：括号标出 in/at/on/with/for/by 等介短。',
      '第二步【剥从句与非谓语】：剥离定状从句与分词后置定语。',
      '第三步【锁死主谓宾】：一眼判断空处是否缺谓语，触发双轨决策。'
    ]
  },
  {
    stage: 2,
    title: '第 2 课：阅读细节定位与同义替换',
    targetScore: '阅读理解 A/B/C/D 稳拿 30~37.5/50 分',
    focusNode: 'senior_en_c36_i2',
    focusType: '阅读理解',
    threeSteps: [
      '第一步【圈题干定位词】：锁定人名、年份、大写与因果转折词。',
      '第二步【回文核对整句】：定位句 + 紧邻下句同义替换对照。',
      '第三步【四类排雷斩干扰】：张冠李戴 / 无中生有 / 与文相反 / 以偏概全。'
    ]
  },
  {
    stage: 3,
    title: '第 3 课：七选五逻辑链与完形上下文复现',
    targetScore: '七选五 ≥10/12.5 分 + 完形 ≥11/15 分',
    focusNode: 'senior_en_c36_i5',
    focusType: '七选五 / 完形填空',
    threeSteps: [
      '第一步【盯复指与代词】：盯紧空后 I do so / it / they / such。',
      '第二步【查并列递进钩】：Not only... also / and more / however 转折。',
      '第三步【完形三线复现法】：同词复现 / 反义对照 / 情感态度一致性。'
    ]
  },
  {
    stage: 4,
    title: '第 4 课：应用文三段高分模板与续写微场景',
    targetScore: '应用文稳拿 12~14/15 分 + 辐射主题写作句块迁移',
    focusNode: 'senior_en_c34_i2',
    focusType: '写作与辐射词群迁移',
    threeSteps: [
      '第一步【审清交际三要素】：写信身份 + 核心任务 + 两大展开要点。',
      '第二步【套用三段结构框】：首段点题立场 + 中段双理由/建议 + 末段展望。',
      '第三步【嵌主题辐射短语】：代入非限制性定语 which + 结果分词 thereby doing。'
    ]
  }
];

function cleanQuestionBreakdowns(rawQa = [], fallbackPairs = []) {
  if (!Array.isArray(rawQa) || !rawQa.length) return [];
  return rawQa.map((q, idx) => {
    const rawAnalysis = cleanHollowText(q.analysis, '结合上下文主干与选项同义替换核对。');
    const rawLocate = cleanHollowText(q.locate, '');
    const evidenceQuote = rawLocate && rawLocate.length >= 8
      ? rawLocate
      : (fallbackPairs[idx % Math.max(1, fallbackPairs.length)]?.en || '紧扣对应段落主干句定位');
    const paraphraseMap = cleanHollowText(q.paraphraseMap || rawAnalysis.slice(0, 110), '定位原句表达与答案项等价转换');
    const distractors = cleanHollowText(q.distractors, '逐项排查与原文时间、主体或情感态度冲突的选项。');
    return {
      qNo: String(q.no || q.qNo || idx + 1),
      score: Number(q.score || 0) || (Number(q.no) >= 56 ? 1.5 : Number(q.no) >= 41 ? 1 : 2.5),
      typeTag: cleanHollowText(q.typeTag || q.category, Number(q.no) >= 56 ? '语境语法填空' : '语篇推理与替换'),
      stem: String(q.stem || '').trim(),
      answer: String(q.answer || '').trim(),
      evidenceQuote,
      paraphraseMap,
      distractors,
      analysis: rawAnalysis
    };
  });
}

function toLegacyVocabHandout(vocabNetwork) {
  return vocabNetwork.slice(0, 12).map(v => ({
    word: v.word,
    phoneticPosMeaning: `${v.phonetic} ${v.polysemyAndPos.split('（')[0].trim()}`.slice(0, 120),
    wordFamily: v.wordFamily,
    synonyms: v.synonyms,
    confusable: `${v.confusable.pairs}｜${v.confusable.mnemonic}`,
    etymology: `${v.textbookRef} · 搭配：${v.collocations}`,
    polysemy: v.polysemyAndPos
  }));
}

function toLegacyLongSentences(syntaxDissections, fallbackRaw = []) {
  const fromSyntax = syntaxDissections.map((syn, idx) => ({
    unitId: syn.id || `sent_${idx + 1}`,
    no: String(idx + 1),
    sentence: syn.sentence,
    trunk: syn.trunkSummary,
    modifiers: syn.modifierSummary,
    grammarTip: syn.gaokaoGrammarPoint,
    translation: syn.zh
  }));
  const cleanOld = (Array.isArray(fallbackRaw) ? fallbackRaw : [])
    .filter(x => x && x.sentence && !/^\s*-\s*主干|提取句子主谓宾/.test(`${x.sentence} ${x.trunk}`))
    .filter(x => !fromSyntax.some(s => s.sentence === x.sentence))
    .map((x, idx) => ({
      ...x,
      unitId: x.unitId || `sent_legacy_${idx + 1}`,
      grammarTip: cleanHollowText(x.grammarTip, '先找句子核心谓语，再逐层翻译从句与非谓语修饰。')
    }));
  const merged = [...fromSyntax, ...cleanOld];
  while (merged.length < 4 && fromSyntax.length > 0) {
    merged.push({ ...fromSyntax[merged.length % fromSyntax.length], unitId: `sent_ext_${merged.length + 1}` });
  }
  return merged.slice(0, 8);
}

export function buildUpgradedEnglishStudy(row = {}, existingStudy = null) {
  const base = existingStudy && typeof existingStudy === 'object' ? { ...existingStudy } : {};
  const topicAtlas = classifyPassageTopic(row);
  const pilot = PILOT_BY_QID.get(row.q_id);

  let sentences;
  let vocabNetwork;
  let syntaxDissections;
  let questionAnalyses;
  let modelEssay = null;
  let templateFramework = null;
  let optionsPool = null;

  if (pilot) {
    sentences = pilot.sentences;
    vocabNetwork = pilot.vocabNetwork;
    syntaxDissections = pilot.syntaxDissections;
    optionsPool = pilot.optionsPool || null;
    modelEssay = pilot.modelEssay || null;
    templateFramework = pilot.templateFramework || null;
    questionAnalyses = pilot.questions.map(q => ({
      qNo: String(q.qNo),
      score: q.score,
      typeTag: q.typeTag,
      stem: q.stem,
      options: q.options,
      answer: q.answer,
      evidenceQuote: q.evidenceQuote,
      paraphraseMap: q.paraphraseMap,
      distractorBreakdown: q.distractorBreakdown,
      distractors: Object.entries(q.distractorBreakdown || {}).map(([k, v]) => `${k === 'trap' ? '避坑' : k === 'other' ? '排除' : k + '项'}: ${v}`).join('；'),
      analysis: `${q.evidenceQuote}（${q.paraphraseMap}）`,
      supplementLabel: q.supplementLabel || ''
    }));
  } else {
    sentences = extractBilingualSentences(row.stem_text, base.paragraphPairs);
    vocabNetwork = normalizeVocabNetwork(base.vocabHandout, sentences, topicAtlas);
    syntaxDissections = buildVisualSyntaxDissections(base.longSentences, sentences);
    questionAnalyses = cleanQuestionBreakdowns(base.questionAnalyses, sentences);
  }

  const thematicRadiation = {
    topicKey: topicAtlas.topicKey,
    topicLabel: topicAtlas.topicLabel,
    summary: topicAtlas.summary,
    verbs: topicAtlas.verbs,
    nouns: topicAtlas.nouns,
    attitudes: topicAtlas.attitudes,
    writingPhrases: topicAtlas.writingPhrases,
    totalCount: topicAtlas.verbs.length + topicAtlas.nouns.length + topicAtlas.attitudes.length + topicAtlas.writingPhrases.length
  };

  const paragraphPairs = sentences.map(s => ({ en: s.en, zh: s.zh, highlightWords: s.highlightWords }));
  const fullTranslation = sentences.map(s => `${s.en}\n${s.zh}`).join('\n') || String(base.fullTranslation || base.translation || '').trim();
  const translation = modelEssay ? modelEssay.zh : (sentences.map(s => s.zh).join(' ') || String(base.translation || '').trim());

  const vocabHandout = toLegacyVocabHandout(vocabNetwork);
  const longSentences = toLegacyLongSentences(syntaxDissections, base.longSentences);
  const deepAnalysis = cleanHollowText(
    pilot
      ? `${pilot.title}｜话题场景：${topicAtlas.topicLabel}。完整语篇共 ${sentences.length} 句对照、${vocabNetwork.length} 个六维核心词、${thematicRadiation.totalCount} 个主题辐射词与 ${syntaxDissections.length} 句骨架剖析。`
      : base.deepAnalysis,
    `${topicAtlas.topicLabel}主题完整语篇精讲（含主题辐射词汇与长难句主干拆解）。`
  );

  return {
    ...base,
    version: 'gaokao-en-v3-radiation',
    meta: {
      ...(base.meta || {}),
      year: row.paper_year || base.meta?.year || '2025',
      paperType: row.paper_region || base.meta?.paperType || '新高考卷',
      category: base.meta?.category || row.question_type || '英语真题语篇',
      topicKey: topicAtlas.topicKey,
      topicLabel: topicAtlas.topicLabel
    },
    topicKey: topicAtlas.topicKey,
    topicLabel: topicAtlas.topicLabel,
    translation,
    fullTranslation,
    deepAnalysis,
    paragraphPairs,
    sentences,
    vocabHandout,
    vocabNetwork,
    thematicRadiation,
    longSentences,
    syntaxDissections,
    questionAnalyses,
    ...(optionsPool ? { optionsPool } : {}),
    ...(modelEssay ? { modelEssay } : {}),
    ...(templateFramework ? { templateFramework } : {})
  };
}

export function buildEnglishPracticalDigest(enStudy, row = {}) {
  if (!enStudy || typeof enStudy !== 'object') return null;
  const upgraded = enStudy.version === 'gaokao-en-v3-radiation' && enStudy.thematicRadiation
    ? enStudy
    : buildUpgradedEnglishStudy(row, enStudy);

  return {
    version: upgraded.version,
    qId: row.q_id || row.qId || '',
    title: cleanHollowText(PILOT_BY_QID.get(row.q_id || row.qId)?.title || `${upgraded.meta?.year || ''} ${upgraded.meta?.paperType || ''} · ${upgraded.meta?.category || ''}`.trim()),
    topicKey: upgraded.topicKey,
    topicLabel: upgraded.topicLabel,
    topicSummary: upgraded.thematicRadiation.summary,
    sentences: upgraded.sentences || [],
    vocabNetwork: upgraded.vocabNetwork || [],
    thematicRadiation: upgraded.thematicRadiation,
    syntaxDissections: upgraded.syntaxDissections || [],
    questionAnalyses: upgraded.questionAnalyses || [],
    optionsPool: upgraded.optionsPool || null,
    modelEssay: upgraded.modelEssay || null,
    templateFramework: upgraded.templateFramework || null
  };
}

export function appendEnglishStudyToDocx(doc, enPractical) {
  if (!doc || !enPractical) return false;
  const rad = enPractical.thematicRadiation || {};

  doc.addCallout(`【话题场景定标】${enPractical.topicLabel || '高考高频话题'}`, [
    enPractical.topicSummary || '围绕本语篇高频场景构建词伙与迁移替换网络。'
  ], { fill: 'EFF6FF', borderColor: '1D4ED8', titleColor: '1E3A8A' });

  // 六维核心词汇网络表
  if (Array.isArray(enPractical.vocabNetwork) && enPractical.vocabNetwork.length) {
    doc.addHeading(3, `一、原文六维核心词汇网络（共 ${enPractical.vocabNetwork.length} 词 · 人教版页码溯源）`);
    doc.addTable({
      headers: ['核心词与教材定位', '词性多义与派生家族', '形似词辨析口诀', '近反义与搭配'],
      rows: enPractical.vocabNetwork.slice(0, 10).map(v => [
        `${v.word} ${v.phonetic}\n${v.textbookRef}`,
        `${v.polysemyAndPos}\n派生：${v.wordFamily}`,
        `${v.confusable?.pairs || ''}\n口诀：${v.confusable?.mnemonic || ''}`,
        `近：${v.synonyms}\n反：${v.antonyms}\n搭：${v.collocations}`
      ]),
      colWidthsPct: [20, 30, 27, 23],
      headerFill: '1B365D'
    });
  }

  // 新增硬性标配：主题辐射词汇学习（四维）
  const radRows = [
    ...(rad.verbs || []).map(x => ['话题核心动词', `${x.word} ${x.phonetic || ''}`, x.meaning, x.collocation]),
    ...(rad.nouns || []).map(x => ['话题核心名词', `${x.word} ${x.phonetic || ''}`, x.meaning, x.collocation]),
    ...(rad.attitudes || []).map(x => ['态度情感形副', `${x.word} ${x.phonetic || ''}`, x.meaning, x.collocation]),
    ...(rad.writingPhrases || []).map(x => ['高分写作短语', x.phrase, x.meaning, x.usage])
  ];
  if (radRows.length) {
    doc.addHeading(3, `二、【主题辐射词汇学习】四维同话题词群（共 ${radRows.length} 项 · ${rad.topicLabel || ''}）`);
    doc.addTable({
      headers: ['维度分类', '核心词 / 高分短语', '精准释义', '高频搭配 / 写作套用场景'],
      rows: radRows,
      colWidthsPct: [16, 26, 26, 32],
      headerFill: '0F766E'
    });
  }

  // 长难句主干解剖
  if (Array.isArray(enPractical.syntaxDissections) && enPractical.syntaxDissections.length) {
    doc.addHeading(3, '三、长难句句子主干与修饰可视化解剖');
    doc.addTable({
      headers: ['长难句与译文', '【主干】与【修饰】拆解', '映射高考语法填空考点'],
      rows: enPractical.syntaxDissections.slice(0, 3).map(syn => [
        `${syn.sentence}\n译：${syn.zh}`,
        `【主干】${syn.trunkSummary}\n【修饰】${syn.modifierSummary}`,
        syn.gaokaoGrammarPoint
      ]),
      colWidthsPct: [36, 34, 30],
      headerFill: '334155'
    });
  }

  // 小题得分拆解
  if (Array.isArray(enPractical.questionAnalyses) && enPractical.questionAnalyses.length) {
    doc.addHeading(3, '四、小题题型得分拆解与避坑指南');
    doc.addTable({
      headers: ['题号', '题型与答案', '原文定位与同义替换', '干扰项错因 / 避坑点'],
      rows: enPractical.questionAnalyses.map(q => [
        String(q.qNo),
        `${q.typeTag || ''}\n答案：${q.answer}`,
        `定位：${q.evidenceQuote || ''}\n替换：${q.paraphraseMap || ''}`,
        q.distractors || '对照上下文逻辑排雷'
      ]),
      colWidthsPct: [8, 22, 36, 34],
      headerFill: '9F1239'
    });
  }
  return true;
}

export function buildEnglishDailyPassData(rows = [], { dayType = 'A', radiationWords = [] } = {}) {
  const mode = String(dayType).toUpperCase() === 'B' ? 'B' : 'A';
  const normalizedRows = (Array.isArray(rows) ? rows : []).map(r => {
    const rawStudy = typeof r.en_study_json === 'string' && r.en_study_json.trim()
      ? JSON.parse(r.en_study_json)
      : (r.en_study || r.enStudy || {});
    const practical = buildEnglishPracticalDigest(rawStudy, r);
    return { row: r, study: rawStudy, practical };
  }).filter(item => item.practical);

  // Gather vocab from student's saved radiation pool + all passage vocabNetwork + thematicRadiation
  const corePool = [];
  const seenWords = new Set();

  for (const saved of (radiationWords || [])) {
    const w = String(saved?.word || '').trim();
    if (!w || seenWords.has(w.toLowerCase())) continue;
    seenWords.add(w.toLowerCase());
    corePool.push({
      word: w,
      phonetic: '',
      textbookRef: `辐射反刍池 · ${saved.topicLabel || saved.topic_label || '主题词汇'}`,
      meaningShort: String(saved.meaning || '').trim() || '话题高频词',
      collocations: String(saved.collocation || '').trim(),
      isFromRadiationPool: true
    });
  }

  for (const { practical } of normalizedRows) {
    for (const v of practical.vocabNetwork || []) {
      const key = String(v.word || '').toLowerCase();
      if (!key || seenWords.has(key)) continue;
      seenWords.add(key);
      corePool.push({
        word: v.word,
        phonetic: v.phonetic,
        textbookRef: v.textbookRef,
        meaningShort: String(v.polysemyAndPos || '').replace(/【[^】]+】/g, '').split(/[；。]/)[0].trim(),
        collocations: v.collocations,
        wordFamily: v.wordFamily,
        confusable: v.confusable,
        synonyms: v.synonyms,
        isFromRadiationPool: false
      });
    }
    const rad = practical.thematicRadiation || {};
    for (const rItem of [...(rad.verbs || []), ...(rad.nouns || []), ...(rad.attitudes || [])]) {
      const key = String(rItem.word || '').toLowerCase();
      if (!key || seenWords.has(key)) continue;
      seenWords.add(key);
      corePool.push({
        word: rItem.word,
        phonetic: rItem.phonetic || '',
        textbookRef: `主题辐射 · ${rad.topicLabel || ''}`,
        meaningShort: String(rItem.meaning || '').trim(),
        collocations: rItem.collocation || '',
        isFromRadiationPool: true
      });
    }
  }

  const vocabCore25 = corePool.slice(0, 25).map((item, idx) => {
    const distractors = corePool
      .filter(other => other.word !== item.word)
      .slice((idx * 3) % Math.max(1, corePool.length - 4), ((idx * 3) % Math.max(1, corePool.length - 4)) + 3)
      .map(other => other.meaningShort);
    const choices = [item.meaningShort, ...distractors].slice(0, 4);
    const shift = idx % Math.max(1, choices.length);
    return {
      index: idx + 1,
      ...item,
      choices: [...choices.slice(shift), ...choices.slice(0, shift)],
      correctChoice: item.meaningShort
    };
  });

  const confusableDerived10 = corePool
    .filter(x => x.confusable?.pairs && x.confusable?.mnemonic)
    .slice(0, 10)
    .map((item, idx) => {
      const opts = String(item.confusable.pairs)
        .split(/\s+vs\.?\s+/i)
        .map(s => s.replace(/（[^）]*）/g, '').trim())
        .filter(Boolean);
      return {
        index: idx + 1,
        targetWord: item.word,
        prompt: `辨析组 ${idx + 1}：${item.confusable.pairs}`,
        drillSentence: `选出与【${item.meaningShort}】匹配的核心词：`,
        options: opts.length >= 2 ? opts : [item.word, (item.synonyms || '').split(',')[0].trim() || 'alternative'],
        answer: item.word,
        mnemonic: item.confusable.mnemonic
      };
    });

  // 3 E->C + 2 C->E drawn dynamically from pilot & bank dissections
  const pilotDefaultTrans = PILOT_PASSAGES.length ? buildFallbackTranslations(normalizedRows) : [];

  // Daily Score Pack rotation:
  // Day A (40.0 分) = Reading B (12.5) + Seven-Choose-Five (12.5) + Grammar Cloze (15.0)
  // Day B (42.5 分) = Reading C (12.5) + Cloze (15.0) + Applied Writing (15.0)
  const dailyPassages = mode === 'A'
    ? [PILOT_PASSAGES[0], PILOT_PASSAGES[2], PILOT_PASSAGES[4]]
    : [PILOT_PASSAGES[1], PILOT_PASSAGES[3], PILOT_PASSAGES[5]];
  const totalScore = dailyPassages.reduce((sum, p) => sum + p.scoreTotal, 0);

  return {
    dayType: mode,
    title: mode === 'A'
      ? '今日英语四项强制过关包（A 日轮换 · 40 分得分包）'
      : '今日英语四项强制过关包（B 日轮换 · 42.5 分完形+写作强化）',
    radiationPoolCount: (radiationWords || []).length,
    vocabCore25,
    confusableDerived10,
    translation5: pilotDefaultTrans,
    dailyScorePack: {
      dayType: mode,
      totalScore,
      passages: dailyPassages
    },
    lessonLadder: ENGLISH_LESSON_LADDER
  };
}

function buildFallbackTranslations(normalizedRows) {
  const e2c = [
    {
      index: 1,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 语篇主干 1',
      source: 'I walked away with a yearbook full of messages about writing’s most powerful significance — the ability to connect people, to put us in another’s skin.',
      reference: '我带着一本写满寄语的年鉴离开，那些话道出了写作最强大的意义——连接人与人、让我们设身处地体会他人。',
      keyPoints: [
        { label: '写满寄语的年鉴', patterns: ['年鉴', '留言', '寄语'] },
        { label: '最强大的意义', patterns: ['意义', '重要性'] },
        { label: '连接人与人', patterns: ['连接'] },
        { label: '设身处地体会他人', patterns: ['设身处地', '换位', '他人', '别人'] }
      ]
    },
    {
      index: 2,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 语篇主干 2',
      source: 'While safety improvements might have been made to our streets in recent years, transport studies also show declines in pedestrian mobility.',
      reference: '尽管近年来我们的街道在安全性上有所改善，但交通研究同时显示，行人的出行活动能力有所下降。',
      keyPoints: [
        { label: '让步关系：尽管', patterns: ['尽管', '虽然', '即使'] },
        { label: '街道安全改善', patterns: ['安全', '改善'] },
        { label: '行人出行下降', patterns: ['行人', '步行', '出行', '下降'] }
      ]
    },
    {
      index: 3,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 语篇主干 3',
      source: 'The movements of the black and white pieces reflect the basic ideas of Eastern philosophy.',
      reference: '黑白棋子的走位体现了东方哲学的基本思想。',
      keyPoints: [
        { label: '黑白棋子走位', patterns: ['黑白', '棋子', '走位', '移动'] },
        { label: '体现/反映', patterns: ['体现', '反映'] },
        { label: '东方哲学基本思想', patterns: ['东方哲学', '哲学', '基本思想'] }
      ]
    }
  ];
  // Pull one extra E->C from D1 if available and non-trivial
  const extraSyn = normalizedRows.flatMap(x => x.practical?.syntaxDissections || []).find(s => s.sentence.length < 130 && !e2c.some(e => e.source === s.sentence));
  if (extraSyn && extraSyn.zh.length >= 10) {
    e2c[2] = {
      index: 3,
      direction: 'en_to_zh',
      directionLabel: `英译汉 · 真题抽选`,
      source: extraSyn.sentence,
      reference: extraSyn.zh,
      keyPoints: [
        { label: '核心主干动作', patterns: [extraSyn.zh.slice(0, 4), extraSyn.zh.slice(Math.floor(extraSyn.zh.length / 2), Math.floor(extraSyn.zh.length / 2) + 3)] },
        { label: '修饰逻辑衔接', patterns: ['，', '的', '了', '中'] }
      ]
    };
  }
  return [
    ...e2c,
    {
      index: 4,
      direction: 'zh_to_en',
      directionLabel: '汉译英 · 应用文高分句型 1',
      source: '这个互动栏目邀请学生描述一位同学的性格，这使得阅读真正引人入胜。',
      reference: 'This interactive column invites students to describe a classmate’s personality, which makes reading genuinely engaging.',
      keyPoints: [
        { label: 'interactive column', patterns: ['interactive column'] },
        { label: 'invite students to describe', patterns: ['invite', 'describe'] },
        { label: 'which makes / making', patterns: ['which makes', 'making'] },
        { label: 'engaging / appealing', patterns: ['engaging', 'interesting', 'appealing'] }
      ]
    },
    {
      index: 5,
      direction: 'zh_to_en',
      directionLabel: '汉译英 · 倒装句与非限定从句 2',
      source: '这家咖啡馆不仅供应饮品，还送上微笑，而这让每位学生振奋起来。',
      reference: 'Not only does this cafe serve up drinks, it also serves up smiles, which cheers every student up.',
      keyPoints: [
        { label: 'Not only 部分倒装', patterns: ['not only does', 'not only'] },
        { label: 'serve up drinks / smiles', patterns: ['serve'] },
        { label: 'which 定语从句', patterns: ['which'] },
        { label: 'cheer up', patterns: ['cheer'] }
      ]
    }
  ];
}

export function buildEnglishLessonHandoutDocx(stageNo = 1, rows = []) {
  const num = Math.max(1, Math.min(4, Number(stageNo) || 1));
  if (num === 1) {
    return buildLesson1HandoutDocx();
  }

  const ladder = ENGLISH_LESSON_LADDER.find(x => x.stage === num) || ENGLISH_LESSON_LADDER[1];
  const targetRow = (Array.isArray(rows) ? rows : []).find(r =>
    String(r.manual_node_id || '') === ladder.focusNode || String(r.question_type || '').includes(ladder.focusType.split('/')[0].trim())
  ) || rows[0] || {};
  const studyObj = typeof targetRow.en_study_json === 'string' && targetRow.en_study_json
    ? JSON.parse(targetRow.en_study_json)
    : (targetRow.en_study || {});
  const practical = buildEnglishPracticalDigest(studyObj, targetRow);

  const doc = new DocxDocument();
  doc.addCoverBanner({
    kicker: `考点消灯｜湖北新高考英语全闭环提分系统（mrxu.uk）· 第 ${ladder.stage} 阶面授讲义`,
    title: `《${ladder.title}》`,
    metaLine: `达标目标：${ladder.targetScore} ｜ 课时：120 分钟 ｜ 授课老师：________`
  });
  doc.addTable({
    headers: ['时段与时长', '教学模块', '授课老师核心动作'],
    rows: [
      ['00–20 分钟', '词句反刍抽测', '抽测上一阶辐射词汇与主干翻译，核验错词消灯'],
      ['20–90 分钟', `${ladder.focusType}核心技法`, '三步实战路径 + 真题母题精讲 + 四维主题辐射词网扩展'],
      ['90–120 分钟', '当堂限时验收', '真题语篇全真计时 + 授课老师红笔点拨（≥90%转绿）']
    ],
    colWidthsPct: [22, 28, 50],
    headerFill: '1B365D'
  });
  doc.addHeading(1, '第二阶段核心三步法');
  ladder.threeSteps.forEach(line => doc.addParagraph(`• ${line}`, { indentLeft: 140, spaceAfter: 40 }));
  if (practical) {
    doc.addHeading(2, `母题语篇精讲：${practical.title}`);
    (practical.sentences || []).slice(0, 8).forEach(s => doc.addParagraph(`${s.en}\n${s.zh}`, { spaceAfter: 35 }));
    appendEnglishStudyToDocx(doc, practical);
  }
  doc.addSignatureRow([
    { title: '验收题得分', line: '____ / ____ 分' },
    { title: '灯色判定', line: '□绿灯(≥90%)  □黄灯(80%至不足90%)  □红灯(<80%)  □灰灯(未作答)' },
    { title: '授课老师签核', line: '____________' }
  ]);
  return {
    bytes: doc.toUint8Array(),
    fileName: sanitizeDocxFileName(`${ladder.title}_2小时面授攻坚讲义.docx`)
  };
}
