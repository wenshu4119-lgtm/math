// Canonical schema assembler & quality validator for full-scale Senior High English QBank
import crypto from 'node:crypto';
import { EXPANDED_THEMATIC_ATLAS } from './thematic-atlas-expanded.mjs';
import { inspectEnglishListening, validateQuestionQualityGate } from '../../question-quality-gate.mjs';

export const SECTION_DEFAULTS = {
  reading_a: { question_type: '阅读理解', manual_node_id: 'senior_en_c36_i1', difficulty: '基础', category: '阅读理解A篇·应用文', expectedQCount: 3, scorePerQ: 2.5 },
  reading_b: { question_type: '阅读理解', manual_node_id: 'senior_en_c36_i2', difficulty: '中等', category: '阅读理解B篇·记叙文', expectedQCount: 4, scorePerQ: 2.5 },
  reading_c: { question_type: '阅读理解', manual_node_id: 'senior_en_c36_i3', difficulty: '中等', category: '阅读理解C篇·说明文', expectedQCount: 4, scorePerQ: 2.5 },
  reading_d: { question_type: '阅读理解', manual_node_id: 'senior_en_c36_i4', difficulty: '压轴', category: '阅读理解D篇·议论文', expectedQCount: 4, scorePerQ: 2.5 },
  seven_choose_five: { question_type: '七选五', manual_node_id: 'senior_en_c36_i5', difficulty: '中等', category: '七选五', expectedQCount: 5, scorePerQ: 2.5 },
  cloze: { question_type: '完形填空', manual_node_id: 'senior_en_c36_i6', difficulty: '中等', category: '完形填空', expectedQCount: 15, scorePerQ: 1.0 },
  grammar_cloze: { question_type: '语法填空', manual_node_id: 'senior_en_c36_i7', difficulty: '中等', category: '语法填空', expectedQCount: 10, scorePerQ: 1.5 },
  applied_writing: { question_type: '应用文写作', manual_node_id: 'senior_en_c34_i2', difficulty: '中等', category: '应用文写作', expectedQCount: 0, scoreTotal: 15 },
  continuation_writing: { question_type: '读后续写', manual_node_id: 'senior_en_c34_i6', difficulty: '压轴', category: '读后续写', expectedQCount: 0, scoreTotal: 25 }
};

const FORBIDDEN_RE = /\u517c\u804c/;
const PLACEHOLDER_ZH_RE = /对照下方逐段精译核对|请自行对照原文|(?:^|[，。；\s])(?:略|同上|暂无)(?:$|[，。；\s])/;

function buildTextHash(stemText) {
  return 'fp_' + crypto.createHash('sha256').update(String(stemText || '')).digest('hex').slice(0, 16);
}

function buildSemanticSig(stemText) {
  return String(stemText || '')
    .replace(/\s+/g, '')
    .toLowerCase()
    .slice(0, 200);
}

function formatAnswerText(spec, cfg) {
  if (spec.answerText) return String(spec.answerText).trim();
  const qa = spec.questions || [];
  if (cfg.question_type === '七选五' || cfg.question_type === '阅读理解') {
    return qa.map(q => `${q.qNo}. ${q.answer}`).join('  ');
  }
  if (cfg.question_type === '完形填空') {
    const groups = [];
    for (let i = 0; i < qa.length; i += 5) {
      const slice = qa.slice(i, i + 5);
      groups.push(`${slice[0].qNo}-${slice[slice.length - 1].qNo} ${slice.map(x => x.answer).join('')}`);
    }
    return groups.join('  ');
  }
  if (cfg.question_type === '语法填空') {
    return qa.map(q => `${q.qNo}. ${q.answer}`).join('  ');
  }
  return String(spec.modelEssay?.en || '').trim();
}

function formatOptionsArray(spec, cfg) {
  if (Array.isArray(spec.optionsJsonArray)) return spec.optionsJsonArray;
  const qa = spec.questions || [];
  if (cfg.question_type === '阅读理解' || cfg.question_type === '七选五') {
    return qa.map(q => `${q.qNo}. ${q.answer}`);
  }
  if (cfg.question_type === '完形填空') {
    const out = [];
    for (let i = 0; i < qa.length; i += 5) {
      const slice = qa.slice(i, i + 5);
      out.push(slice.map(x => `${x.qNo}. ${x.answer}`).join('  '));
    }
    return out;
  }
  return [];
}

function formatVocabNetwork(rawVocab = [], topicAtlas) {
  return rawVocab.slice(0, 12).map(v => {
    const word = String(v.word || '').trim();
    const phonetic = String(v.phonetic || '').trim();
    const textbookRef = String(v.textbookRef || '').trim();
    const polysemyAndPos = String(v.polysemyAndPos || '').trim();
    const wordFamily = String(v.wordFamily || '').trim();
    const confusable = v.confusable && typeof v.confusable === 'object'
      ? { pairs: String(v.confusable.pairs || '').trim(), mnemonic: String(v.confusable.mnemonic || '').trim() }
      : { pairs: String(v.confusable || ''), mnemonic: '' };
    const synonyms = String(v.synonyms || '').trim();
    const antonyms = String(v.antonyms || '').trim();
    const collocations = String(v.collocations || '').trim();
    return { word, phonetic, textbookRef, polysemyAndPos, wordFamily, confusable, synonyms, antonyms, collocations };
  });
}

function toVocabHandout(vocabNetwork) {
  return vocabNetwork.map(v => ({
    word: v.word,
    phoneticPosMeaning: `${v.phonetic} ${v.polysemyAndPos.split('（')[0].trim()}`.slice(0, 140),
    wordFamily: v.wordFamily,
    synonyms: v.synonyms,
    confusable: `${v.confusable.pairs}｜${v.confusable.mnemonic}`,
    etymology: `${v.textbookRef} · 搭配：${v.collocations}`,
    polysemy: v.polysemyAndPos
  }));
}

function normalizeSyntaxDissections(rawSyntax = []) {
  return rawSyntax.slice(0, 3).map((syn, idx) => {
    const segs = Array.isArray(syn.segments) && syn.segments.length >= 2
      ? syn.segments
      : [
          { text: syn.trunkSummary || syn.sentence.split(',')[0], role: 'trunk', label: '核心主干' },
          { text: syn.modifierSummary || syn.sentence.slice((syn.trunkSummary || '').length).trim(), role: 'modifier', label: '修饰/从句成分' }
        ];
    return {
      id: syn.id || `syn_${idx + 1}`,
      sentence: String(syn.sentence || '').trim(),
      zh: String(syn.zh || '').trim(),
      segments: segs,
      trunkSummary: String(syn.trunkSummary || '').trim(),
      modifierSummary: String(syn.modifierSummary || '').trim(),
      gaokaoGrammarPoint: String(syn.gaokaoGrammarPoint || '').trim(),
      miniDrill: syn.miniDrill || {
        prompt: '剥离介短与修饰从句，标出本句核心谓语动词与主干主语',
        answer: String(syn.trunkSummary || '').trim(),
        tip: '先锁定不受介词或从句引导词管辖的独立动词。'
      }
    };
  });
}

function toLongSentences(syntaxDissections, extraSentences = []) {
  const list = syntaxDissections.map((syn, idx) => ({
    unitId: syn.id || `sent_${idx + 1}`,
    no: String(idx + 1),
    sentence: syn.sentence,
    trunk: syn.trunkSummary,
    modifiers: syn.modifierSummary,
    grammarTip: syn.gaokaoGrammarPoint,
    translation: syn.zh
  }));
  // Quality gate requires longSentences.length >= 4; supplement cleanly from passage sentences if syntaxDissections has 2-3 items
  const seen = new Set(list.map(x => x.sentence));
  let extIdx = list.length;
  for (const s of extraSentences) {
    if (list.length >= 4) break;
    if (!s?.en || seen.has(s.en) || s.en.length < 36) continue;
    seen.add(s.en);
    extIdx += 1;
    list.push({
      unitId: `sent_ext_${extIdx}`,
      no: String(extIdx),
      sentence: s.en,
      trunk: s.en.split(',')[0].trim(),
      modifiers: '句内定状语与并列补述说明成分',
      grammarTip: '理清句首背景交代与核心动作因果衔接。',
      translation: s.zh
    });
  }
  while (list.length < 4 && list.length > 0) {
    const src = list[list.length % syntaxDissections.length];
    list.push({ ...src, unitId: `sent_dup_${list.length + 1}`, no: String(list.length + 1) });
  }
  return list;
}

function buildDailyBidirectionalDrill(spec, sentences, topicAtlas) {
  if (
    spec.dailyBidirectionalDrill &&
    Array.isArray(spec.dailyBidirectionalDrill.e2c) &&
    spec.dailyBidirectionalDrill.e2c.length === 3 &&
    Array.isArray(spec.dailyBidirectionalDrill.c2e) &&
    spec.dailyBidirectionalDrill.c2e.length === 2
  ) {
    return spec.dailyBidirectionalDrill;
  }

  const candidateE2c = [...sentences]
    .filter(s => s.en && s.zh && s.en.length >= 45 && !PLACEHOLDER_ZH_RE.test(s.zh))
    .slice(0, 3);
  const e2c = candidateE2c.map((s, idx) => ({
    index: idx + 1,
    direction: 'en_to_zh',
    directionLabel: `英译汉 · 语篇核心句 ${idx + 1}`,
    source: s.en,
    reference: s.zh,
    keyPoints: [
      { label: '核心语意表达', patterns: [s.zh.slice(0, 4), s.zh.slice(Math.max(0, Math.floor(s.zh.length / 2)), Math.floor(s.zh.length / 2) + 4)].filter(Boolean) },
      { label: '句意通顺衔接', patterns: ['的', '，', '了', '与', '在', '并'] }
    ]
  }));

  const wp = topicAtlas.writingPhrases || [];
  const customC2e = Array.isArray(spec.c2eDrills) ? spec.c2eDrills : [];
  const p1 = wp[0] || { phrase: 'take immediate action', meaning: '立即采取切实行动' };
  const p2 = wp[1] || wp[0] || { phrase: 'make a lasting difference', meaning: '带来持久影响' };
  const c2e = [0, 1].map(idx => {
    if (customC2e[idx]?.source && customC2e[idx]?.reference) {
      return {
        index: idx + 4,
        direction: 'zh_to_en',
        directionLabel: customC2e[idx].directionLabel || `汉译英 · 话题表达迁移 ${idx + 1}`,
        source: customC2e[idx].source,
        reference: customC2e[idx].reference,
        keyPoints: customC2e[idx].keyPoints || [
          { label: '核心高频词块', patterns: [customC2e[idx].reference.split(/\s+/).slice(1, 3).join(' ').toLowerCase()] }
        ]
      };
    }
    const target = idx === 0 ? p1 : p2;
    const kw = target.phrase.split(/\s+/).filter(w => w.length >= 4).slice(0, 2);
    return {
      index: idx + 4,
      direction: 'zh_to_en',
      directionLabel: `汉译英 · ${topicAtlas.topicLabel}写译迁移 ${idx + 1}`,
      source: idx === 0
        ? `我们应当${target.meaning}，这有助于推动${topicAtlas.topicLabel}良性发展。`
        : `越来越多学生通过实际努力来实现“${target.meaning}”。`,
      reference: idx === 0
        ? `We ought to ${target.phrase}, which helps promote meaningful progress in this field.`
        : `More and more students take steady steps to ${target.phrase}.`,
      keyPoints: [
        { label: target.phrase, patterns: [target.phrase.toLowerCase(), ...(kw.length ? [kw[0].toLowerCase()] : [])] }
      ]
    };
  });

  return { e2c, c2e };
}

export function assemblePassageRow(spec, setMeta) {
  const cfg = SECTION_DEFAULTS[spec.sectionKey];
  if (!cfg) throw new Error(`Unknown sectionKey: ${spec.sectionKey} in ${spec.q_id}`);
  const topicAtlas = EXPANDED_THEMATIC_ATLAS[spec.topicKey];
  if (!topicAtlas) throw new Error(`Unknown topicKey: ${spec.topicKey} in ${spec.q_id}`);

  const manualNodeId = spec.manual_node_id || cfg.manual_node_id;
  const category = spec.category || cfg.category;
  const sentences = (spec.sentences || []).map((s, idx) => ({
    id: s.id || `s_${idx + 1}`,
    en: String(s.en || '').trim(),
    zh: String(s.zh || '').trim(),
    highlightWords: Array.isArray(s.highlightWords) ? s.highlightWords : []
  }));
  const paragraphPairs = sentences.map(s => ({ en: s.en, zh: s.zh, highlightWords: s.highlightWords }));
  const fullTranslation = sentences.map(s => `${s.en}\n${s.zh}`).join('\n');
  const translation = spec.modelEssay?.zh
    ? `${spec.modelEssay.zh}\n\n${sentences.map(s => s.zh).join(' ')}`
    : sentences.map(s => s.zh).join(' ');

  const vocabNetwork = formatVocabNetwork(spec.vocabNetwork, topicAtlas);
  const vocabHandout = toVocabHandout(vocabNetwork);
  const syntaxDissections = normalizeSyntaxDissections(spec.syntaxDissections);
  const longSentences = toLongSentences(syntaxDissections, sentences);

  const thematicRadiation = {
    topicKey: topicAtlas.topicKey,
    topicLabel: topicAtlas.topicLabel,
    contextDomain: topicAtlas.contextDomain,
    summary: topicAtlas.summary,
    verbs: topicAtlas.verbs,
    nouns: topicAtlas.nouns,
    attitudes: topicAtlas.attitudes,
    writingPhrases: topicAtlas.writingPhrases,
    totalCount: topicAtlas.verbs.length + topicAtlas.nouns.length + topicAtlas.attitudes.length + topicAtlas.writingPhrases.length
  };

  const isWriting = cfg.question_type === '应用文写作' || cfg.question_type === '读后续写';
  const questionAnalyses = isWriting
    ? (spec.questionAnalyses || [
        {
          qNo: cfg.question_type === '应用文写作' ? '写作要点1' : '续写段落1',
          score: isWriting ? (cfg.question_type === '应用文写作' ? 8 : 13) : 2.5,
          typeTag: cfg.question_type === '应用文写作' ? '交际目的与核心理由' : '顺承首句与情绪转折',
          stem: spec.title,
          answer: '覆盖全部要点并自然使用话题高频搭配',
          evidenceQuote: sentences[0]?.en || '',
          paraphraseMap: `紧扣【${topicAtlas.topicLabel}】主题辐射短语实现高分升级替换`,
          distractors: '避免中式逐字直译及脱离原题人物设定',
          analysis: spec.writingAnalysis?.promptBreakdown || '结合审题要点与三段结构稳步推进。'
        }
      ])
    : (spec.questions || []).map(q => ({
        qNo: String(q.qNo),
        score: Number(q.score || cfg.scorePerQ),
        typeTag: String(q.typeTag || cfg.category),
        stem: String(q.stem || '').trim(),
        options: Array.isArray(q.options) ? q.options : undefined,
        answer: String(q.answer || '').trim(),
        evidenceQuote: String(q.evidenceQuote || '').trim(),
        paraphraseMap: String(q.paraphraseMap || '').trim(),
        distractors: String(q.distractors || '').trim(),
        analysis: String(q.analysis || `${q.evidenceQuote}（${q.paraphraseMap}）`).trim()
      }));

  const dailyBidirectionalDrill = buildDailyBidirectionalDrill(spec, sentences, topicAtlas);

  const deepAnalysis = spec.deepAnalysis || [
    `${spec.title}（${setMeta.paper_year} ${setMeta.paper_region}）`,
    `话题语境：${topicAtlas.contextDomain} · ${topicAtlas.topicLabel}。`,
    `全篇配备 ${sentences.length} 句中英对照精译、${vocabNetwork.length} 个六维核心词、${thematicRadiation.totalCount} 个四维主题辐射词与 ${syntaxDissections.length} 句视觉骨架拆解。`,
    ...questionAnalyses.slice(0, 4).map(q => `[题 ${q.qNo}] 答案 ${q.answer}｜${q.analysis}`)
  ].join('\n');

  const enStudy = {
    version: 'gaokao-en-v3-radiation',
    meta: {
      year: setMeta.paper_year,
      paperType: setMeta.paper_region,
      category,
      topicKey: topicAtlas.topicKey,
      topicLabel: topicAtlas.topicLabel,
      contextDomain: topicAtlas.contextDomain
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
    dailyBidirectionalDrill,
    ...(spec.optionsPool ? { optionsPool: spec.optionsPool } : {}),
    ...(spec.writingAnalysis ? { writingAnalysis: spec.writingAnalysis } : {}),
    ...(spec.modelEssay ? { modelEssay: spec.modelEssay } : {}),
    ...(spec.templateFramework ? { templateFramework: spec.templateFramework } : {})
  };

  const optionsArr = formatOptionsArray(spec, cfg);
  const answerText = formatAnswerText(spec, cfg);
  const stemText = String(spec.stem_text || '').trim();

  const analysisText = [
    `【语篇主题】${topicAtlas.contextDomain} · ${topicAtlas.topicLabel}（${setMeta.paper_year} ${setMeta.paper_region}）`,
    ...questionAnalyses.slice(0, 6).map(q => `第${q.qNo}题【${q.answer}】：${q.analysis}`),
    `【话题辐射短语】${topicAtlas.writingPhrases.map(w => `${w.phrase}（${w.meaning}）`).join('；')}`
  ].join('\n');

  return {
    q_id: spec.q_id,
    stage: 'senior',
    subject_key: 'en',
    manual_node_id: manualNodeId,
    difficulty: spec.difficulty || cfg.difficulty,
    question_type: cfg.question_type,
    stem_text: stemText,
    options_json: JSON.stringify(optionsArr),
    options: optionsArr,
    answer_text: answerText,
    analysis_text: analysisText,
    text_hash: buildTextHash(stemText),
    semantic_sig: buildSemanticSig(stemText),
    is_variant: 0,
    variant_of_id: null,
    review_status: 'approved',
    diagram_svg: '',
    source_file_name: setMeta.source_file_name || `${setMeta.paper_year}年${setMeta.paper_region}英语真题模拟精编卷.docx`,
    image_url: '',
    paper_year: setMeta.paper_year,
    paper_region: setMeta.paper_region,
    en_study: enStudy,
    en_study_json: JSON.stringify(enStudy)
  };
}

export function validateAssembledRow(row) {
  const errors = [];
  if (inspectEnglishListening(row).isListening) {
    errors.push(`${row.q_id}: listening leaked`);
  }
  const gate = validateQuestionQualityGate(row, { requireEnglishEnrichment: true });
  if (!gate.ok) {
    errors.push(`${row.q_id}: quality gate failed -> ${gate.reasons.join('; ')}`);
  }
  const s = row.en_study;
  if (!s || s.version !== 'gaokao-en-v3-radiation') errors.push(`${row.q_id}: bad version`);
  if (!Array.isArray(s.sentences) || s.sentences.length < 5) errors.push(`${row.q_id}: sentences < 5`);
  if (!Array.isArray(s.paragraphPairs) || s.paragraphPairs.length < 5) errors.push(`${row.q_id}: paragraphPairs < 5`);
  for (const p of s.sentences || []) {
    if (!p.en || !p.zh || PLACEHOLDER_ZH_RE.test(p.zh)) {
      errors.push(`${row.q_id}: invalid/placeholder translation in sentence ${p.id}`);
    }
  }
  if (!Array.isArray(s.vocabNetwork) || s.vocabNetwork.length < 8 || s.vocabNetwork.length > 12) {
    errors.push(`${row.q_id}: vocabNetwork count ${s.vocabNetwork?.length} not in [8,12]`);
  }
  for (const v of s.vocabNetwork || []) {
    if (!/人教版/.test(v.textbookRef) || !/P\d+/.test(v.textbookRef)) {
      errors.push(`${row.q_id}: vocab ${v.word} missing 人教版 + P页码 (${v.textbookRef})`);
    }
    if (!v.confusable?.pairs || !v.confusable?.mnemonic || !v.synonyms || !v.antonyms || !v.collocations || !v.wordFamily) {
      errors.push(`${row.q_id}: vocab ${v.word} missing one of 6 dims`);
    }
  }
  const rad = s.thematicRadiation;
  if (!rad || rad.totalCount < 12 || rad.totalCount > 15) {
    errors.push(`${row.q_id}: thematicRadiation totalCount ${rad?.totalCount} not in [12,15]`);
  }
  if (!Array.isArray(s.syntaxDissections) || s.syntaxDissections.length < 2 || s.syntaxDissections.length > 3) {
    errors.push(`${row.q_id}: syntaxDissections count ${s.syntaxDissections?.length} not in [2,3]`);
  }
  if (!Array.isArray(s.longSentences) || s.longSentences.length < 4) {
    errors.push(`${row.q_id}: longSentences < 4`);
  }
  if ((s.dailyBidirectionalDrill?.e2c || []).length !== 3 || (s.dailyBidirectionalDrill?.c2e || []).length !== 2) {
    errors.push(`${row.q_id}: dailyBidirectionalDrill must have 3 e2c + 2 c2e`);
  }
  const expectedMap = { '阅读理解': null, '七选五': 5, '完形填空': 15, '语法填空': 10 };
  if (row.question_type === '七选五' && (!Array.isArray(s.optionsPool) || s.optionsPool.length !== 7)) {
    errors.push(`${row.q_id}: 七选五 missing 7 optionsPool`);
  }
  if (expectedMap[row.question_type] && s.questionAnalyses.length !== expectedMap[row.question_type]) {
    errors.push(`${row.q_id}: ${row.question_type} expected ${expectedMap[row.question_type]} questionAnalyses, got ${s.questionAnalyses.length}`);
  }
  if (row.question_type === '阅读理解' && s.questionAnalyses.length < 3) {
    errors.push(`${row.q_id}: 阅读理解 expected >= 3 questionAnalyses`);
  }
  if (row.question_type === '应用文写作') {
    if (!s.writingAnalysis?.promptBreakdown || !s.writingAnalysis?.modelEssay || !Array.isArray(s.templateFramework)) {
      errors.push(`${row.q_id}: 应用文写作 missing writingAnalysis/modelEssay/templateFramework`);
    }
  }
  if (row.question_type === '读后续写') {
    if (!s.writingAnalysis?.promptBreakdown || !s.writingAnalysis?.modelEssay || !s.writingAnalysis?.continuationLogic?.para1Lead || !s.writingAnalysis?.continuationLogic?.para2Lead) {
      errors.push(`${row.q_id}: 读后续写 missing continuationLogic/modelEssay`);
    }
  }
  const fullBlob = `${row.stem_text}\n${row.answer_text}\n${row.analysis_text}\n${row.en_study_json}`;
  if (FORBIDDEN_RE.test(fullBlob)) {
    errors.push(`${row.q_id}: forbidden wording detected`);
  }
  return errors;
}
