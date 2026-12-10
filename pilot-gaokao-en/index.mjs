import { READING_B_PASSAGE } from './reading-b.mjs';
import { READING_C_PASSAGE } from './reading-c.mjs';
import { SEVEN_CHOOSE_FIVE_PASSAGE } from './seven-choose-five.mjs';
import { CLOZE_PASSAGE } from './cloze.mjs';
import { GRAMMAR_CLOZE_PASSAGE } from './grammar-cloze.mjs';
import { APPLIED_WRITING_PASSAGE } from './applied-writing.mjs';

const HOLLOW_RE = /(?:结合上下文体会该词的语境引申义|重点把握长难句主干与从句\/非谓语修饰层级关系|见原文对应段落语境线索|核对多余选项与空后逻辑是否冲突|仔细阅读题目和选项.*分析句子结构|紧扣空所在完整句子主干与提示词结构|\u517c\u804c)/;

export const PILOT_PASSAGES = [
  READING_B_PASSAGE,
  READING_C_PASSAGE,
  SEVEN_CHOOSE_FIVE_PASSAGE,
  CLOZE_PASSAGE,
  GRAMMAR_CLOZE_PASSAGE,
  APPLIED_WRITING_PASSAGE
];

function allVocabItems() {
  return PILOT_PASSAGES.flatMap(passage =>
    passage.vocabNetwork.map(item => ({
      ...item,
      passageId: passage.id,
      passageTitle: passage.sectionLabel
    }))
  );
}

function buildVocabCore25(allVocab) {
  const picked = allVocab.slice(0, 25);
  return picked.map((item, idx) => {
    const meaningShort = item.polysemyAndPos
      .replace(/【[^】]+】/g, '')
      .split(/[；。]/)[0]
      .trim();
    const distractorPool = allVocab
      .filter(other => other.word !== item.word)
      .slice((idx * 3) % Math.max(1, allVocab.length - 4), ((idx * 3) % Math.max(1, allVocab.length - 4)) + 3)
      .map(other => other.polysemyAndPos.replace(/【[^】]+】/g, '').split(/[；。]/)[0].trim());
    const choices = [meaningShort, ...distractorPool.slice(0, 3)];
    // Rotate deterministic answer index
    const shift = idx % choices.length;
    const rotated = [...choices.slice(shift), ...choices.slice(0, shift)];
    return {
      index: idx + 1,
      word: item.word,
      phonetic: item.phonetic,
      textbookRef: item.textbookRef,
      passageTitle: item.passageTitle,
      meaningShort,
      wordFamily: item.wordFamily,
      collocations: item.collocations,
      choices: rotated,
      correctChoice: meaningShort
    };
  });
}

function buildConfusableDerived10(allVocab) {
  const candidates = allVocab.filter(v => v.confusable?.pairs && v.confusable?.mnemonic);
  const picked = candidates.slice(0, 10);
  return picked.map((item, idx) => {
    // Parse pairs like "reject（坚决拒绝） vs. refuse（普通拒绝）"
    const rawPairs = item.confusable.pairs.split(/\s+vs\.?\s+/i);
    const options = rawPairs.map(seg => seg.replace(/（[^）]*）/g, '').trim()).filter(Boolean);
    return {
      index: idx + 1,
      targetWord: item.word,
      prompt: `辨析组 ${idx + 1}：${item.confusable.pairs}`,
      drillSentence: `请在下列易混/同源词中选出与【${item.polysemyAndPos.replace(/【[^】]+】/g, '').split(/[；。]/)[0].trim()}】及搭配（${item.collocations.split('/')[0].trim()}）匹配的核心词：`,
      options: options.length >= 2 ? options : [item.word, item.synonyms.split(',')[0].trim()],
      answer: item.word,
      wordFamily: item.wordFamily,
      mnemonic: item.confusable.mnemonic
    };
  });
}

function buildTranslation5() {
  return [
    {
      index: 1,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 真题长难句 1（阅读 B 篇）',
      source: 'I walked away with a yearbook full of messages about writing’s most powerful significance — the ability to connect people, to put us in another’s skin.',
      reference: '我带着一本写满寄语的年鉴离开，那些话道出了写作最强大的意义——连接人与人、让我们设身处地体会他人。',
      keyPoints: [
        { label: '写满寄语的年鉴', patterns: ['年鉴', '留言', '寄语'] },
        { label: '最强大的意义', patterns: ['意义', '重要性'] },
        { label: '连接人与人', patterns: ['连接'] },
        { label: '设身处地体会他人', patterns: ['设身处地', '换位', '别人', '他人'] }
      ]
    },
    {
      index: 2,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 真题长难句 2（阅读 C 篇）',
      source: 'While safety improvements might have been made to our streets in recent years, transport studies also show declines in pedestrian mobility.',
      reference: '尽管近年来我们的街道在安全性上有所改善，但交通研究同时显示，行人的出行活动能力有所下降。',
      keyPoints: [
        { label: '让步关系：尽管', patterns: ['尽管', '虽然', '即使'] },
        { label: '街道安全改善', patterns: ['安全', '改善', '提升'] },
        { label: '行人活动/出行下降', patterns: ['行人', '步行', '出行', '下降', '减少'] }
      ]
    },
    {
      index: 3,
      direction: 'en_to_zh',
      directionLabel: '英译汉 · 真题长难句 3（语法填空母题）',
      source: 'The movements of the black and white pieces reflect the basic ideas of Eastern philosophy.',
      reference: '黑白棋子的走位体现了东方哲学的基本思想。',
      keyPoints: [
        { label: '黑白棋子走位/移动', patterns: ['黑白', '棋子', '移动', '走位'] },
        { label: '体现/反映', patterns: ['体现', '反映'] },
        { label: '东方哲学基本思想', patterns: ['东方哲学', '哲学', '基本思想', '理念'] }
      ]
    },
    {
      index: 4,
      direction: 'zh_to_en',
      directionLabel: '汉译英 · 应用文高分句型 1',
      source: '这个互动栏目邀请学生描述一位同学的性格，这使得阅读真正引人入胜。',
      reference: 'This interactive column invites students to describe a classmate’s personality, which makes reading genuinely engaging.',
      keyPoints: [
        { label: 'interactive column', patterns: ['interactive column'] },
        { label: 'invites students to describe', patterns: ['invite', 'describe'] },
        { label: 'which makes reading...', patterns: ['which makes', 'making'] },
        { label: 'engaging / interesting', patterns: ['engaging', 'interesting', 'appealing'] }
      ]
    },
    {
      index: 5,
      direction: 'zh_to_en',
      directionLabel: '汉译英 · 语法核心结构 2（倒装句/定语从句）',
      source: '这家咖啡馆不仅供应饮品，还送上微笑，而这让每位学生振奋起来。',
      reference: 'Not only does this cafe serve up drinks, it also serves up smiles, which cheers every student up.',
      keyPoints: [
        { label: 'Not only 部分倒装', patterns: ['not only does', 'not only'] },
        { label: 'serve up drinks / smiles', patterns: ['serve'] },
        { label: 'which 定语从句', patterns: ['which'] },
        { label: 'cheer ... up / cheerful', patterns: ['cheer'] }
      ]
    }
  ];
}

export function scoreTranslationAnswer(item, userAnswer = '') {
  const clean = String(userAnswer || '').trim().toLowerCase();
  if (!clean) return { score: 0, max: item.keyPoints.length, matched: [], missed: item.keyPoints.map(k => k.label) };
  const matched = [];
  const missed = [];
  for (const kp of item.keyPoints) {
    const hit = kp.patterns.some(pat => clean.includes(pat.toLowerCase()));
    if (hit) matched.push(kp.label);
    else missed.push(kp.label);
  }
  return { score: matched.length, max: item.keyPoints.length, matched, missed };
}

export function buildDailyPassPack() {
  const allVocab = allVocabItems();
  const dailyUnits = [
    READING_B_PASSAGE,
    SEVEN_CHOOSE_FIVE_PASSAGE,
    GRAMMAR_CLOZE_PASSAGE
  ];
  const dailyScoreTotal = dailyUnits.reduce((sum, p) => sum + p.scoreTotal, 0);
  return {
    title: '今日英语四项强制过关包（2025 湖北样板卷 · 零 AI 判分）',
    vocabCore25: buildVocabCore25(allVocab),
    confusableDerived10: buildConfusableDerived10(allVocab),
    translation5: buildTranslation5(),
    dailyScorePack40: {
      totalScore: dailyScoreTotal,
      passages: dailyUnits
    }
  };
}

export function auditPilotQuality(set = PILOT_GAOKAO_EN_SET) {
  const hollowHits = [];
  const missingTextbookRefs = [];
  for (const passage of set.passages) {
    if (HOLLOW_RE.test(JSON.stringify(passage))) hollowHits.push(passage.id);
    for (const v of passage.vocabNetwork) {
      if (!/人教版/.test(v.textbookRef) || !/P\d+/.test(v.textbookRef)) {
        missingTextbookRefs.push(`${passage.id}:${v.word}`);
      }
    }
  }
  return {
    writtenPassages: set.passages.length,
    readingCount: 2,
    readingQuestionCount: READING_B_PASSAGE.questions.length + READING_C_PASSAGE.questions.length,
    readingScore: READING_B_PASSAGE.scoreTotal + READING_C_PASSAGE.scoreTotal,
    sevenChooseFiveCount: SEVEN_CHOOSE_FIVE_PASSAGE.questions.length,
    sevenChooseFiveScore: SEVEN_CHOOSE_FIVE_PASSAGE.scoreTotal,
    clozeCount: CLOZE_PASSAGE.questions.length,
    clozeScore: CLOZE_PASSAGE.scoreTotal,
    grammarClozeCount: GRAMMAR_CLOZE_PASSAGE.questions.length,
    grammarClozeScore: GRAMMAR_CLOZE_PASSAGE.scoreTotal,
    writingScore: APPLIED_WRITING_PASSAGE.scoreTotal,
    totalWrittenScore: set.passages.reduce((s, p) => s + p.scoreTotal, 0),
    vocabTotal: set.passages.reduce((s, p) => s + p.vocabNetwork.length, 0),
    syntaxTotal: set.passages.reduce((s, p) => s + p.syntaxDissections.length, 0),
    hollowHits,
    missingTextbookRefs
  };
}

export const PILOT_GAOKAO_EN_SET = {
  pilotId: 'pilot_2025_hubei_national_1',
  title: '2025 年新课标Ⅰ卷（湖北适用）· 全闭环提分样板试卷包',
  subtitle: '阅读 2 篇(25分) + 七选五 1 篇(12.5分) + 完形 1 篇(15分) + 语法填空 1 篇(15分) + 应用文 1 题(15分) · 不含听力 · 暂未写库',
  passages: PILOT_PASSAGES,
  dailyPassPack: buildDailyPassPack()
};
