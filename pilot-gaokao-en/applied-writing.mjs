export const APPLIED_WRITING_PASSAGE = {
  id: 'en25_applied_writing',
  sourceQId: 'qb_en25_08_fp_823ce',
  sectionKey: 'applied_writing',
  sectionLabel: '应用文写作 · 英文报栏目推荐邮件（15分）',
  title: '英文报新增栏目选择与理由推荐信（2025新课标Ⅰ卷 应用文）',
  scoreTotal: 15,
  promptText: '66. 假定你是李华，你班的英语报要增设一个栏目。外教 Jenny 提出 “Fun at my school” 和 “Guess who I am” 两个选项供大家选择。请给 Jenny 写一封邮件，内容包括：(1) 你的选择；(2) 说明理由。注意：写作词数应为 80 个左右。',
  modelEssay: {
    tierLabel: '湖北新高考 14–15 分实战标杆范文（地道自然 · 非堆砌生僻词）',
    en: 'Dear Jenny,\nI really like the idea of adding a new column to our English newspaper. Between the two options, I strongly favor “Guess who I am” for the following reasons.\nFirst, this interactive column invites students to describe a classmate’s personality, hobbies, or daily habits without naming them, which makes reading genuinely engaging. More importantly, guessing who the person is sparks curiosity and helps us discover hidden talents in one another, thereby strengthening class bonding and inspiring greater participation in English writing.\nI’m convinced that this column will bring warmth and laughter to our class. Looking forward to your reply.\nYours,\nLi Hua',
    zh: '亲爱的珍妮：\n我非常喜欢在我们的英文报中增设一个新栏目的想法。在两个选项中，基于以下原因，我强烈倾向于选择“猜猜我是谁”。\n首先，这个互动栏目邀请同学们在不点名的情况下描述一位同学的性格、爱好或日常习惯，这让阅读变得真正引人入胜。更重要的是，猜测人物身份会激发好奇心，并帮助我们发现彼此身上隐藏的闪光点，从而增进班级凝聚力，激发大家参与英语写作的更大热情。\n我坚信这个栏目会为我们班带来温暖与欢笑。期待您的回复。\n谨上，\n李华'
  },
  sentences: [
    {
      id: 'aw_s0',
      en: 'I really like the idea of adding a new column to our English newspaper.',
      zh: '我非常喜欢在我们的英文报中增设一个新栏目的想法。',
      highlightWords: ['column']
    },
    {
      id: 'aw_s1',
      en: 'Between the two options, I strongly favor “Guess who I am” for the following reasons.',
      zh: '在两个选项中，基于以下原因，我强烈倾向于选择“猜猜我是谁”。',
      highlightWords: ['option', 'favor']
    },
    {
      id: 'aw_s2',
      en: 'First, this interactive column invites students to describe a classmate’s personality, hobbies, or daily habits without naming them, which makes reading genuinely engaging.',
      zh: '首先，这个互动栏目邀请同学们在不点名的情况下描述一位同学的性格、爱好或日常习惯，这让阅读变得真正引人入胜。',
      highlightWords: ['interactive', 'engaging']
    },
    {
      id: 'aw_s3',
      en: 'More importantly, guessing who the person is sparks curiosity and helps us discover hidden talents in one another, thereby strengthening class bonding and inspiring greater participation in English writing.',
      zh: '更重要的是，猜测人物身份会激发好奇心，并帮助我们发现彼此身上隐藏的闪光点，从而增进班级凝聚力，激发大家参与英语写作的更大热情。',
      highlightWords: ['curiosity', 'bonding', 'participation', 'inspire']
    },
    {
      id: 'aw_s4',
      en: 'I’m convinced that this column will bring warmth and laughter to our class.',
      zh: '我坚信这个栏目会为我们班带来温暖与欢笑。',
      highlightWords: ['convinced']
    },
    {
      id: 'aw_s5',
      en: 'Looking forward to seeing this new column in print soon.',
      zh: '期待很快在报纸上看到这个新栏目。',
      highlightWords: ['forward']
    }
  ],
  templateFramework: [
    {
      stage: '第一段 · 礼貌回应 + 明确二选一立场（20词左右）',
      formula: 'Between the two options, I strongly favor “_____” for the following reasons.',
      tip: '首句紧扣题目已给开头，切忌绕弯或用生僻词（避免生硬堆砌 predilection 等超纲词）。'
    },
    {
      stage: '第二段 · 核心理由（“互动趣味 + 群体连接”双支撑，50词左右）',
      formula: 'First, this column invites students to _____, which makes reading genuinely engaging. More importantly, _____ sparks curiosity and helps us _____, thereby strengthening _____ and inspiring _____.',
      tip: '一条理由讲“栏目怎么玩/为何有趣”，一条理由讲“带来什么社交与学习收益”，用 which 非限制性定语从句 + thereby doing 现在分词结果状语拿满语法档分！'
    },
    {
      stage: '第三段 · 积极展望 + 收尾期待（15词左右）',
      formula: 'I’m convinced that this column will bring _____ to our class. Looking forward to your reply.',
      tip: '简洁有力收尾，总词数精准控制在 85–100 词区间。'
    }
  ],
  vocabNetwork: [
    {
      word: 'option',
      phonetic: '/ˈɒpʃn/',
      textbookRef: '人教版必修一 Unit 1 P14',
      polysemyAndPos: 'n. 选项，选择权（have no option but to do 别无选择只能…）。',
      wordFamily: 'opt (v. 选择 opt for) → option (n.) → optional (adj. 可选的)',
      confusable: { pairs: 'option（可挑选的选项） vs. opinion（观点看法）', mnemonic: 'opt=选择(optional选修课)；opin=认为(opinion看法)。' },
      synonyms: 'choice, alternative, selection',
      antonyms: 'necessity, obligation',
      collocations: 'between the two options / have no option but to do'
    },
    {
      word: 'favor',
      phonetic: '/ˈfeɪvə(r)/',
      textbookRef: '人教版选修一 Unit 4 P39',
      polysemyAndPos: 'v. 更喜欢，支持（strongly favor）；n. 帮助，恩惠（do sb. a favor）；支持（in favor of）。',
      wordFamily: 'favor (v./n.) → favorable (adj. 有利的；赞成的) → favorite (adj./n.)',
      confusable: { pairs: 'favor（赞成/支持） vs. flavor（风味/味道）', mnemonic: '多一个 l 像舌头舔味道(flavor)，没 l 就是心意支持(favor)。' },
      synonyms: 'prefer, support, back, advocate',
      antonyms: 'oppose, reject, object to',
      collocations: 'strongly favor / in favor of / do sb. a favor'
    },
    {
      word: 'interactive',
      phonetic: '/ˌɪntərˈæktɪv/',
      textbookRef: '人教版必修二 Unit 3 P30',
      polysemyAndPos: 'adj. 互动的，交互式的（an interactive column）。',
      wordFamily: 'interact (v. 互动 interact with) → interaction (n. 互动) → interactive (adj.)',
      confusable: { pairs: 'interactive（互动的） vs. attractive（吸引人的） vs. active（活跃的）', mnemonic: 'inter-(相互)+active(行动)=双向互动的(interactive)。' },
      synonyms: 'participatory, engaging, two-way',
      antonyms: 'passive, one-way',
      collocations: 'interactive column / interact with classmates'
    },
    {
      word: 'engaging',
      phonetic: '/ɪnˈɡeɪdʒɪŋ/',
      textbookRef: '人教版选修二 Unit 1 P6',
      polysemyAndPos: 'adj. 引人入胜的，有魅力的（比 interesting 高一个档次的写作替换词！）。',
      wordFamily: 'engage (v. 吸引/参与 engage in) → engaged (adj. 投入的) → engagement (n.) → engaging (adj.)',
      confusable: { pairs: 'engaging（迷人有趣的） vs. encouraging（令人鼓舞的）', mnemonic: 'be engaged in 投入其中→东西让人“投入”进去就是 engaging（引人入胜）。' },
      synonyms: 'fascinating, appealing, captivating, inviting',
      antonyms: 'boring, dull, dry',
      collocations: 'genuinely engaging / engage in discussion'
    },
    {
      word: 'curiosity',
      phonetic: '/ˌkjʊəriˈɒsəti/',
      textbookRef: '人教版必修三 Unit 2 P16',
      polysemyAndPos: 'n. 好奇心（spark curiosity 激发好奇心；out of curiosity 出于好奇）。',
      wordFamily: 'curious (adj. 好奇的 be curious about) → curiously (adv.) → curiosity (n.)',
      confusable: { pairs: 'curiosity（好奇心） vs. creativity（创造力） vs. generosity（慷慨）', mnemonic: 'curious 去 ous 加 i + ty → curiosity。' },
      synonyms: 'inquisitiveness, interest, wonder',
      antonyms: 'indifference, apathy',
      collocations: 'spark curiosity / satisfy one’s curiosity / out of curiosity'
    },
    {
      word: 'bonding',
      phonetic: '/ˈbɒndɪŋ/',
      textbookRef: '人教版选修三 Unit 2 P18',
      polysemyAndPos: 'n. 情感纽带建立，凝聚力增强（class bonding 班级凝聚力）。',
      wordFamily: 'bond (n. 纽带/关系 v. 建立亲密关系) → bonding (n./adj.)',
      confusable: { pairs: 'bond（纽带） vs. band（乐队/波段） vs. bend（弯曲）', mnemonic: 'o 像绳圈把两人系在一起=情感纽带(bond)。' },
      synonyms: 'connection, unity, closeness, ties',
      antonyms: 'alienation, division, separation',
      collocations: 'class bonding / strengthen bonds between'
    },
    {
      word: 'participation',
      phonetic: '/pɑːˌtɪsɪˈpeɪʃn/',
      textbookRef: '人教版必修二 Unit 1 P8',
      polysemyAndPos: 'n. 参与，参加（greater participation in English writing）。',
      wordFamily: 'participate (v. 参加 participate in) → participant (n. 参与者) → participation (n.)',
      confusable: { pairs: 'participation（参与动作/程度） vs. participant（参与者“人”）', mnemonic: '-ant 指人(participant 参与者)；-tion 指抽象名词(participation 参与度)。' },
      synonyms: 'involvement, engagement, contribution',
      antonyms: 'absence, withdrawal',
      collocations: 'active participation / participate in activities'
    },
    {
      word: 'convinced',
      phonetic: '/kənˈvɪnst/',
      textbookRef: '人教版选修一 Unit 5 P50',
      polysemyAndPos: 'adj. 确信的，深信的（I’m firmly convinced that... 高分模板高频表达）。',
      wordFamily: 'convince (v. 使信服 convince sb. of sth.) → convincing (adj. 令人信服的) → convinced (adj.)',
      confusable: { pairs: 'convinced（人感到确信的） vs. convincing（事物令人信服的）', mnemonic: '人做主语用 -ed：I am convinced that...；物做主语用 -ing：a convincing reason。' },
      synonyms: 'confident, certain, assured, persuaded',
      antonyms: 'doubtful, uncertain, skeptical',
      collocations: 'I’m firmly convinced that... / convince sb. to do'
    }
  ],
  syntaxDissections: [
    {
      id: 'aw_syn1',
      sentence: 'First, this interactive column invites students to describe a classmate’s personality, hobbies, or daily habits without naming them, which makes reading genuinely engaging.',
      zh: '首先，这个互动栏目邀请同学们在不点名的情况下描述一位同学的性格、爱好或日常习惯，这让阅读变得真正引人入胜。',
      segments: [
        { text: 'First,', role: 'modifier', label: '序数过渡副词' },
        { text: 'this interactive column invites students to describe a classmate’s personality, hobbies, or daily habits', role: 'trunk', label: '主干：主语+谓语+宾语+宾补(invite sb. to do)' },
        { text: 'without naming them,', role: 'modifier', label: '方式介词短语(without+动名词)' },
        { text: 'which makes reading genuinely engaging.', role: 'modifier', label: '非限制性定语从句(which 指代前面整句话)' }
      ],
      trunkSummary: 'this interactive column invites students to describe a classmate.',
      modifierSummary: '用 which 指代前面整件事，加上 make + 宾语 + 形容词宾补，是应用文二选一推荐信最稳的高分句型。',
      gaokaoGrammarPoint: '【写作+语法填空双提分】1) without + V-ing；2) 逗号 + which 评价前面整件事，谓语动词必须用单数 makes！',
      miniDrill: {
        prompt: '句型仿写微练：This activity encourages shy students to speak up, ____ (make) the class livelier.',
        answer: 'making (或 which makes)',
        tip: '逗号后用现在分词 making 作结果状语，或用 which makes 非限制性定语从句皆为满分写法。'
      }
    },
    {
      id: 'aw_syn2',
      sentence: 'More importantly, guessing who the person is sparks curiosity and helps us discover hidden talents in one another, thereby strengthening class bonding and inspiring greater participation in English writing.',
      zh: '更重要的是，猜测人物身份会激发好奇心，并帮助我们发现彼此身上隐藏的闪光点，从而增进班级凝聚力，激发大家参与英语写作的更大热情。',
      segments: [
        { text: 'More importantly,', role: 'modifier', label: '递进副词修饰全句' },
        { text: 'guessing who the person is', role: 'trunk', label: '主干：动名词短语(含宾语从句)作主语' },
        { text: 'sparks curiosity and helps us discover hidden talents in one another,', role: 'trunk', label: '主干：并列单数谓语(sparks... and helps...)' },
        { text: 'thereby strengthening class bonding and inspiring greater participation in English writing.', role: 'modifier', label: 'thereby+并列现在分词作结果状语' }
      ],
      trunkSummary: 'guessing who the person is sparks curiosity and helps us discover talents.',
      modifierSummary: '动名词短语作主语谓语用单数 sparks；句末用 thereby + V-ing 流畅导出双重积极结果。',
      gaokaoGrammarPoint: '【语法填空+高分模板】动名词作主语看作第三人称单数；宾语从句用陈述语序（who the person is 而非 who is the person）。',
      miniDrill: {
        prompt: '易错诊断微练：Sharing good stories ____ (help) classmates understand each other better.',
        answer: 'helps',
        tip: '单个动名词短语 Sharing good stories 作主语时，谓语动词用第三人称单数 helps。'
      }
    }
  ],
  questions: []
};
