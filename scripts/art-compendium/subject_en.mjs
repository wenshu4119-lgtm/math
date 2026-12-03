// 高中英语必背模块（220 条：复用全量英语词库精华 + 写作/续写万能句块，严格排除听力）
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXPANDED_THEMATIC_ATLAS } from '../en-expansion-data/thematic-atlas-expanded.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

function padCode(n) {
  return `英语-${String(n).padStart(3, '0')}`;
}

function loadBanks() {
  const f1 = JSON.parse(readFileSync(join(ROOT, 'output', 'exam-json', 'senior_english_full_bank.json'), 'utf8'));
  const f2 = JSON.parse(readFileSync(join(ROOT, 'output', 'exam-json', 'senior_english_expansion_bank.json'), 'utf8'));
  return [...f1, ...f2].filter(r => !String(r.manual_node_id || '').startsWith('senior_en_c26'));
}

// 模块 C · 50 条：应用文 10 大万能功能金句 + 读后续写 20 组情绪动作高分短语 + 20 条高频写作话题词块
const MODULE_C_WRITING_CORE = [
  // 应用文 10 大万能功能金句
  { title: '应用文·求助/咨询开头点题句', richText: 'I am writing to **inquire about the detailed arrangements** of the upcoming English speech contest and **seek your practical guidance**.', ref: '人教版必修一 Welcome Unit', tip: '咨询信首段直接交代写信目的，礼貌且避免中式直译。' },
  { title: '应用文·建议信委婉引出措施句', richText: 'When it comes to **enhancing campus environmental awareness**, I **strongly recommend launching** a plastic-free week.', ref: '人教版选修三 Unit 3', tip: 'recommend 后接动名词或 that sb. (should) do 虚拟语气。' },
  { title: '应用文·推荐信核心优势阐述句', richText: 'Between the two options, I **personally favor** the interactive reading corner, **which can spark students’ curiosity**.', ref: '人教版必修二 Unit 3', tip: '非限制性定语从句 which 指代前面整件事作主语。' },
  { title: '应用文·邀请信诚挚邀约句', richText: 'We would feel **truly honored if you could spare time** from your tight schedule to **deliver an inspiring lecture**.', ref: '人教版必修三 Unit 1', tip: 'deliver a lecture 为“作讲座”地道动宾搭配。' },
  { title: '应用文·活动报道过程亮点句', richText: 'With participants **actively engaged in every hands-on workshop**, the cultural festival **turned out to be a resounding success**.', ref: '人教版选修一 Unit 4', tip: 'with + 名词 + 过去分词短语作伴随状态，极佳过渡句。' },
  { title: '应用文·致谢信感恩陪伴句', richText: 'Words fail me when I try to **express my heartfelt gratitude** for your **patient guidance and selfless encouragement**.', ref: '人教版必修三 Unit 2', tip: 'words fail me 表达“千言万语难以尽述”之感动。' },
  { title: '应用文·道歉信诚恳补救句', richText: 'Please accept my **sincere apology for the unexpected inconvenience**; I am ready to **make every effort to make up for it**.', ref: '人教版选修二 Unit 3', tip: 'apology for + 过失；make up for 表示“弥补”。' },
  { title: '应用文·倡议书号召行动句', richText: 'Only when we **take concrete measures in daily life** can we **build a greener and more harmonious community**.', ref: '人教版必修二 Unit 2', tip: 'Only 引导状语从句置句首引发主句部分倒装，稳定提分句型。' },
  { title: '应用文·投稿信点明栏目立意句', richText: 'This weekly column **aims to broaden students’ cultural horizons** while **strengthening cross-cultural understanding**.', ref: '人教版必修一 Unit 5', tip: 'aim to do 交代宗旨，while doing 节省词数且紧凑。' },
  { title: '应用文·结尾期盼回复万能句', richText: 'I would **appreciate it if you could take my suggestions into account** at your earliest convenience. **Looking forward to your reply**.', ref: '人教版必修一 Unit 1', tip: 'appreciate 后必须接形式宾语 it 再接 if 从句。' },

  // 读后续写 20 组情绪动作高分短语
  { title: '续写情绪·激动得说不出话', richText: 'Tears of excitement **welled up in her eyes**, and she felt **a surge of warmth flooding her heart**.', ref: '读后续写·喜悦感动模板', tip: 'avoid simply writing “she was very happy”。' },
  { title: '续写情绪·如释重负松了口气', richText: 'Hearing the good news, he **let out a long sigh of relief**, his tense shoulders **finally relaxing**.', ref: '读后续写·释然模板', tip: '“let out a sigh of relief + 独立主格”画面感极强。' },
  { title: '续写情绪·愧疚懊悔低头认错', richText: 'Overwhelmed by guilt, Leo **hung his head silently**, his cheeks **burning with remorseful shame**.', ref: '读后续写·愧疚和解模板', tip: 'Overwhelmed by... 过去分词作原因状语，极地道。' },
  { title: '续写情绪·紧张忐忑心跳加速', richText: 'As his name was called, his heart **pounded wildly against his ribs** and his palms **grew damp with sweat**.', ref: '读后续写·紧张焦虑模板', tip: '生理反应细节描写最受高考评卷青睐。' },
  { title: '续写情绪·突然僵住不知所措', richText: 'Frozen on the spot like a statue, Maya **stared blankly at the broken vase**, her mind **going completely blank**.', ref: '读后续写·震惊呆住模板', tip: 'Frozen on the spot 为高考续写高分高频起手式。' },
  { title: '续写情绪·眼神坚定重拾勇气', richText: 'Taking a deep, steady breath, she **lifted her chin with renewed determination**, refusing to **back down from the challenge**.', ref: '读后续写·振作突破模板', tip: '动作“深呼吸+抬头”自然推演勇气恢复过程。' },
  { title: '续写动作·犹豫片刻伸出援手', richText: 'Without a second’s hesitation, he **knelt down beside the shivering child** and **wrapped his warm coat around her**.', ref: '读后续写·善举施援模板', tip: '两个动词连续推进，呈现暖心善意弧线。' },
  { title: '续写动作·三连动词跑动冲刺', richText: 'She **gripped the baton tightly, leaned forward into the wind, and sprinted** toward the final stretch with all her strength.', ref: '读后续写·赛场动作链模板', tip: '“A, B, and C” 三连动作链是最省力的句式升级法。' },
  { title: '续写动作·温柔轻拍安慰同伴', richText: 'Stepping quietly behind the tearful boy, our teacher **placed a gentle hand on his shoulder** and **spoke in a soothing voice**.', ref: '读后续写·师长关怀模板', tip: '注意校园师长称呼统一用 teacher，严禁不规范称号。' },
  { title: '续写动作·放下骄傲主动和解', richText: 'Swallowing months of stubborn pride, Daniel **pushed open the wooden door** and **offered a hesitant yet sincere apology**.', ref: '读后续写·亲情和解模板', tip: 'Swallowing one’s pride（放下骄傲）极具文学感染力。' },
  { title: '续写动作·屏息凝神仔细端详', richText: 'Holding her breath, Clara **slipped open the dusty envelope** and **traced every faded handwritten word** with trembling fingers.', ref: '读后续写·怀旧发现模板', tip: 'trace 体现手指沿着字迹轻触的细腻手感。' },
  { title: '续写动作·欢呼雀跃彼此拥抱', richText: 'The moment the final whistle blew, the entire squad **burst into joyful cheers** and **embraced one another tightly**.', ref: '读后续写·团队胜利模板', tip: 'The moment... 引导时间状语从句替代简单的 when。' },
  { title: '续写动作·雨中赶路互撑雨伞', richText: 'Despite the howling autumn wind, Mia **tilted the umbrella toward her wet classmate**, leaving **her own shoulder soaked in rain**.', ref: '读后续写·细节暖心模板', tip: 'tilted... leaving... 动作兼结果，衬托人物善良。' },
  { title: '续写动作·迷雾散尽见到微光', richText: 'Just as despair crept over them, a beam of golden flashlight **pierced the thick mountain fog**, sparking **fresh hope in their eyes**.', ref: '读后续写·脱困转折模板', tip: '以自然光线变化隐喻希望回归。' },
  { title: '续写动作·小动物试探亲近信任', richText: 'Blinking its bright amber eyes, the fledgling bird **hopped cautiously onto the rim**, spread its wings, and **soared into the twilight sky**.', ref: '读后续写·动物救助放归模板', tip: '三连动词写出野生动物从警惕到自由飞翔过程。' },
  { title: '续写氛围·宁静暮色田园治愈', richText: 'Bathed in the soft violet dusk, the quiet courtyard **seemed to hum with gentle warmth**, melting away **every trace of exhaustion**.', ref: '读后续写·环境烘托心理模板', tip: 'Bathed in... 沐浴在柔光中，营造温馨结局。' },
  { title: '续写氛围·掌声雷动打破寂静', richText: 'After two seconds of heavy silence, **thunderous applause swept across the hall**, lifting a **weight off his anxious chest**.', ref: '读后续写·舞台逆袭模板', tip: '先抑后扬（沉默→掌声雷动）制造舞台感染力。' },
  { title: '续写升华·善意如涟漪传递下去', richText: 'That afternoon, I realized a small act of kindness **works like a quiet ripple**, spreading **unexpected warmth from heart to heart**.', ref: '读后续写·主题升华句 1', tip: '“善举如涟漪”适用几乎全部助人与社区题材。' },
  { title: '续写升华·真正的胜利不在奖牌', richText: 'Standing beside my teammate, I understood **true triumph is measured not in medals won**, but in **loyalty never shaken**.', ref: '读后续写·主题升华句 2', tip: 'not in A, but in B 排比对照极适合结尾点题。' },
  { title: '续写升华·学会放手才是守护自然', richText: 'Watching the healed creature disappear into the canopy, we learned **living in harmony with nature** begins with **knowing when to let go**.', ref: '读后续写·生态结尾句 3', tip: '首尾照应“野生动物最好的痊愈是回归天际”。' }
];

// 将 16 个主题的高分写作短语拆出补充至模块 C 满 50 条
const THEME_WRITING_EXTRAS = Object.values(EXPANDED_THEMATIC_ATLAS)
  .flatMap(theme => (theme.writingPhrases || []).map(wp => ({ themeLabel: theme.topicLabel, domain: theme.contextDomain, ...wp })))
  .slice(0, 20)
  .map((wp, idx) => ({
    title: `写作高分词块·${wp.themeLabel}`,
    richText: `话题语境（${wp.domain}·${wp.themeLabel}）：建议在写译中主动嵌入高分短语 **${wp.phrase}**（释义：${wp.meaning}），适用位置：**${wp.usage}**。`,
    ref: `高考主题辐射·${wp.themeLabel}`,
    tip: `将「${wp.meaning}」升级为动词短语或 which 非限制定语从句，显著提高作文档次。`
  }));

function buildEnglishItems() {
  const rows = loadBanks();
  const seen = new Set();
  const allVocab = [];
  for (const r of rows) {
    const vn = r.en_study?.vocabNetwork || [];
    for (const v of vn) {
      const w = String(v.word || '').trim();
      const key = w.toLowerCase();
      if (!w || !v.wordFamily || !v.textbookRef || !v.confusable?.pairs || !v.confusable?.mnemonic || seen.has(key)) continue;
      seen.add(key);
      allVocab.push(v);
    }
  }

  // 模块 A (120 条)：核心高频词与熟词生义 + 派生转换
  const modA = [];
  // Prioritize entries with explicit 派生 arrow / multiple forms first, plus high-quality core words
  const sortedVocab = [...allVocab].sort((a, b) => {
    const score = x => (x.wordFamily.includes('→') ? 3 : 0) + (/熟词生义/.test(x.polysemyAndPos) ? 2 : 0) + (/人教版.*P\d+/.test(x.textbookRef) ? 1 : 0);
    return score(b) - score(a);
  });

  for (const v of sortedVocab.slice(0, 120)) {
    const num = modA.length + 1;
    const cleanMeaning = String(v.polysemyAndPos || '').replace(/\s+/g, ' ').trim();
    const cleanFamily = String(v.wordFamily || '').replace(/\s+/g, ' ').trim();
    modA.push({
      code: padCode(num),
      subjectKey: 'en',
      subjectLabel: '高中英语',
      moduleKey: 'en_A',
      moduleTitle: '模块 A · 艺考生救命核心高频词与熟词生义（含词性派生转换）',
      title: `${v.word} ${v.phonetic || ''}`.trim(),
      prompt: `写出 ${v.word} 的核心释义、语法填空常见派生词形及高频搭配：`,
      richText: `**${v.word}** ${v.phonetic || ''}｜核心与熟词生义：${cleanMeaning}｜高频派生家族：**${cleanFamily}**｜常考搭配：${v.collocations}`,
      textbookRef: v.textbookRef,
      memoryTip: `${v.confusable.pairs}；口诀：${v.confusable.mnemonic}`
    });
  }

  // 模块 B (50 条)：完形/阅读高频形似词与近义替换词群（从剩余核心词中选择拥有明确 synonyms + confusable 的条目）
  const modB = [];
  for (const v of sortedVocab.slice(120)) {
    if (modB.length >= 50) break;
    if (!v.synonyms || !v.confusable?.pairs || v.synonyms === 'context-equivalent') continue;
    const num = 120 + modB.length + 1;
    modB.push({
      code: padCode(num),
      subjectKey: 'en',
      subjectLabel: '高中英语',
      moduleKey: 'en_B',
      moduleTitle: '模块 B · 完形/阅读高频形似词与近义替换词群',
      title: `辨析替换：${v.word}（${v.confusable.pairs.split('vs.')[0].trim()}）`,
      prompt: `写出与 ${v.word} 易混的形似词对、一句区分口诀及阅读同义替换词：`,
      richText: `目标词 **${v.word}**（${v.phonetic || ''}）｜易混辨析：**${v.confusable.pairs}**｜阅读同义替换：**${v.synonyms}**｜反义对照：${v.antonyms || '结合语境正负态度判别'}。`,
      textbookRef: v.textbookRef,
      memoryTip: `区分口诀：${v.confusable.mnemonic}`
    });
  }

  // 模块 C (50 条)：20 主题写作词块 + 10 应用文金句 + 20 续写高分短语
  const modCSource = [...MODULE_C_WRITING_CORE, ...THEME_WRITING_EXTRAS].slice(0, 50);
  const modC = modCSource.map((item, idx) => ({
    code: padCode(170 + idx + 1),
    subjectKey: 'en',
    subjectLabel: '高中英语',
    moduleKey: 'en_C',
    moduleTitle: '模块 C · 应用文万能金句与读后续写高分表达',
    title: item.title,
    prompt: `默写「${item.title}」对应的地道表达核心词块：`,
    richText: item.richText,
    textbookRef: item.ref,
    memoryTip: item.tip
  }));

  return [...modA, ...modB, ...modC];
}

export const SUBJECT_EN_ITEMS = buildEnglishItems();
