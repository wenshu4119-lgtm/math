// Hubei New Gaokao Senior High English QBank Expansion - Batch 05 (Sets 09 & 10, 18 Passages)

const SET_09_META = {
  paper_year: '2024',
  paper_region: '湖北名校联考模拟卷（一）',
  source_file_name: '2024年湖北名校联考模拟卷（一）英语精编卷.docx'
};

const SET_09_PASSAGES = [
  // =========================================================================
  // Set 09 - 01: Reading A (wildlife_biodiversity)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_01',
    sectionKey: 'reading_a',
    topicKey: 'wildlife_biodiversity',
    title: '湿地观鸟指南与光学器材贴士（2024湖北名校联考一 阅读A篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

A

Wetland Birdwatching Guides & Optics Tips

Each autumn, thousands of migratory waterbirds pause at the Donghu Lake Wetland Reserve to rest and feed before continuing south. To help first-time visitors enjoy the season without disturbing sensitive wildlife, reserve rangers have compiled this practical trail and equipment guide.

Where to Watch
• East Reed Marsh Trail (1.8 km, flat boardwalk): Ideal for spotting little egrets and purple herons hunting along shallow edges. Early morning mist clears around 7:30 a.m., giving clear views without harsh glare.
• South Mudflat Wooden Hide: Equipped with narrow viewing windows that keep visitors hidden from shy sandpipers. Peak feeding activity occurs two hours before sunset.
• North Observation Tower (3 stories): Offers wide views across open water where ducks and cormorants gather in rafts. Strong winds are common on the top deck, so dress in layers.
• Wetland Discovery Pavilion: Indoor exhibits explain migration routes along the Yangtze corridor. Rangers lend out waterproof bird checklists free of charge with a student ID.

Choosing Your Optics
For beginners, 8×42 binoculars strike the best balance between brightness and stability. The first number (8) means objects appear eight times closer; the second (42) measures the front lens width in millimeters, which gathers light at dawn and dusk. Higher magnification like 10×50 brings distant ducks slightly nearer, yet every tiny hand shake is amplified, and the heavier body tires your arms quickly.

Field Etiquette
Wear muted earth tones—olive, brown, or grey—rather than bright red or neon yellow, which can startle resting flocks. Keep at least 30 meters from nesting reeds, switch phone shutters to silent mode, and never toss bread into the water, as processed food harms birds’ digestion and pollutes shallow pools.

21. Where should a visitor go to observe shy birds through concealed windows?
A. East Reed Marsh Trail.
B. South Mudflat Wooden Hide.
C. North Observation Tower.
D. Wetland Discovery Pavilion.

22. Why are 8×42 binoculars recommended over 10×50 models for beginners?
A. They offer higher magnification.
B. They cost much less to rent onsite.
C. They are steadier and lighter to hold.
D. They work better in windy weather.

23. What are visitors advised to do while watching birds in the reserve?
A. Feed ducks only at the indoor pavilion.
B. Wear bright colors so rangers can spot them.
C. Turn off camera shutter sounds near the reeds.
D. Arrive at the boardwalk before the morning mist.`,
    sentences: [
      {
        id: 's09_01_s1',
        en: 'Each autumn, thousands of migratory waterbirds pause at the Donghu Lake Wetland Reserve to rest and feed before continuing south.',
        zh: '每年秋天，数以千计的候水鸟会在东湖湿地保护区停歇觅食，然后再继续向南迁徙。',
        highlightWords: ['migratory', 'reserve']
      },
      {
        id: 's09_01_s2',
        en: 'To help first-time visitors enjoy the season without disturbing sensitive wildlife, reserve rangers have compiled this practical trail and equipment guide.',
        zh: '为了帮助初次前来的游客在不惊扰敏感野生动物的前提下欣赏候鸟季，保护区巡护员编写了这份实用的步道与装备指南。',
        highlightWords: ['disturb', 'compile']
      },
      {
        id: 's09_01_s3',
        en: 'South Mudflat Wooden Hide is equipped with narrow viewing windows that keep visitors hidden from shy sandpipers.',
        zh: '南泥滩木质观鸟屋设有窄条形观景窗，能让游客隐蔽起来，避免惊动胆小的鹬类水鸟。',
        highlightWords: ['concealed', 'equip']
      },
      {
        id: 's09_01_s4',
        en: 'For beginners, 8×42 binoculars strike the best balance between brightness and stability.',
        zh: '对于初学者而言，8×42规格的双筒望远镜在画面亮度与持握稳定性之间取得了最佳平衡。',
        highlightWords: ['stability', 'balance']
      },
      {
        id: 's09_01_s5',
        en: 'Higher magnification like 10×50 brings distant ducks slightly nearer, yet every tiny hand shake is amplified, and the heavier body tires your arms quickly.',
        zh: '像10×50这样更高倍率的望远镜虽然能把远处的野鸭拉得更近一些，但哪怕极细微的手部抖动都会被放大，且更沉的镜身会很快让手臂感到酸累。',
        highlightWords: ['magnification', 'amplify']
      },
      {
        id: 's09_01_s6',
        en: 'Wear muted earth tones—olive, brown, or grey—rather than bright red or neon yellow, which can startle resting flocks.',
        zh: '请穿着低调的大地色系衣物——如橄榄绿、棕色或灰色——而不要穿亮红或荧光黄，以免惊吓到正在休憩的鸟群。',
        highlightWords: ['muted', 'startle']
      },
      {
        id: 's09_01_s7',
        en: 'Keep at least 30 meters from nesting reeds, switch phone shutters to silent mode, and never toss bread into the water, as processed food harms birds’ digestion and pollutes shallow pools.',
        zh: '请与筑巢的芦苇丛保持至少30米距离，将手机快门调至静音模式，并且切勿向水中投喂面包，因为加工食品会损害鸟类消化系统并污染浅水塘。',
        highlightWords: ['digestion', 'pollute']
      }
    ],
    vocabNetwork: [
      {
        word: 'migratory',
        phonetic: '/ˈmaɪɡrətri/',
        textbookRef: '人教版必修二 Unit 2 P16',
        polysemyAndPos: 'adj. 迁徙的，随季节移居的（migratory birds 候鸟）。',
        wordFamily: 'migrate (v. 迁徙/移居) → migration (n. 迁徙) → migrant (n. 候鸟；移民)',
        confusable: { pairs: 'migratory（迁徙的） vs. native（本土留居的）', mnemonic: 'migr- 词根意为“移动”，动物随季节移动即为 migratory。' },
        synonyms: 'wandering, seasonal-moving',
        antonyms: 'resident, settled, native',
        collocations: 'migratory waterbirds / migratory routes'
      },
      {
        word: 'reserve',
        phonetic: '/rɪˈzɜːv/',
        textbookRef: '人教版必修二 Unit 2 P15',
        polysemyAndPos: 'n. 自然保护区（wildlife reserve）；储备量；v. 预订，保留。',
        wordFamily: 'reserve (v./n.) → reservation (n. 预订；保护区) → reserved (adj. 矜持的)',
        confusable: { pairs: 'reserve（保护区/保留） vs. preserve（保护/保存食物或遗迹）', mnemonic: 're-再 + serve保留 = 专门划出来保留给动物的保护区。' },
        synonyms: 'sanctuary, refuge, protected area',
        antonyms: 'development zone, wasteland',
        collocations: 'wetland reserve / reserve rangers'
      },
      {
        word: 'disturb',
        phonetic: '/dɪˈstɜːb/',
        textbookRef: '人教版必修二 Unit 2 P18',
        polysemyAndPos: 'v. 打扰，惊扰（动物）；使心神不安。',
        wordFamily: 'disturb (v.) → disturbance (n. 干扰) → disturbing (adj. 令人不安的)',
        confusable: { pairs: 'disturb（打扰/惊动） vs. distribute（分发/分布）', mnemonic: 'dis-分开 + turb搅动 = 搅乱安宁即“打扰”。' },
        synonyms: 'bother, disrupt, startle',
        antonyms: 'calm, soothe, comfort',
        collocations: 'disturb sensitive wildlife / Do Not Disturb'
      },
      {
        word: 'compile',
        phonetic: '/kəmˈpaɪl/',
        textbookRef: '人教版选择性必修二 Unit 1 P4',
        polysemyAndPos: 'v. 编写，汇编（指南/清单/资料）。',
        wordFamily: 'compile (v.) → compilation (n. 汇编本) → compiler (n. 编纂者)',
        confusable: { pairs: 'compile（汇编资料） vs. comply（遵守规则）', mnemonic: 'pile 是一堆，com- 聚到一堆 = 把资料搜集编写在一起。' },
        synonyms: 'assemble, collect, edit',
        antonyms: 'scatter, disperse',
        collocations: 'compile a practical guide / compile data'
      },
      {
        word: 'stability',
        phonetic: '/stəˈbɪləti/',
        textbookRef: '人教版选择性必修一 Unit 2 P16',
        polysemyAndPos: 'n. 稳定性，稳固（握持稳定性/生态稳定）。',
        wordFamily: 'stable (adj. 稳定的) → stably (adv.) → stability (n.) → stabilize (v.)',
        confusable: { pairs: 'stability（稳定性） vs. ability（能力）', mnemonic: 'st- 站得稳（stand/stable）+ -ability 性质 = 稳定性。' },
        synonyms: 'steadiness, firmness, balance',
        antonyms: 'instability, shakiness',
        collocations: 'balance between brightness and stability'
      },
      {
        word: 'amplify',
        phonetic: '/ˈæmplɪfaɪ/',
        textbookRef: '人教版选择性必修三 Unit 3 P28',
        polysemyAndPos: 'v. 放大（声音/抖动/信号）；详述。',
        wordFamily: 'ample (adj. 充足的) → amplify (v. 放大) → amplifier (n. 放大器)',
        confusable: { pairs: 'amplify（放大） vs. simplify（简化）', mnemonic: 'ampl- 宽大 + -ify 使…… = 使变大、放大。' },
        synonyms: 'magnify, enlarge, boost',
        antonyms: 'reduce, weaken, minimize',
        collocations: 'amplify hand shake / amplify a sound'
      },
      {
        word: 'startle',
        phonetic: '/ˈstɑːtl/',
        textbookRef: '人教版必修二 Unit 2 P17',
        polysemyAndPos: 'v. 使惊吓，使猛然一惊（startle resting flocks）。',
        wordFamily: 'startle (v.) → startled (adj. 受惊的) → startling (adj. 惊人的)',
        confusable: { pairs: 'startle（使吓一跳） vs. stare（凝视）', mnemonic: 'start 猛然动起来 + -le = 吓得突然蹿起。' },
        synonyms: 'frighten, alarm, scare',
        antonyms: 'reassure, soothe',
        collocations: 'startle resting flocks / be startled by noise'
      },
      {
        word: 'digestion',
        phonetic: '/daɪˈdʒestʃən/',
        textbookRef: '人教版选择性必修一 Unit 5 P52',
        polysemyAndPos: 'n. 消化，消化功能；领会吸收。',
        wordFamily: 'digest (v. 消化；领会 / n. 文摘) → digestion (n.) → digestive (adj. 消化的)',
        confusable: { pairs: 'digestion（消化） vs. suggestion（建议）', mnemonic: 'di-分开 + gest运送 = 把食物分解运送吸收即“消化”。' },
        synonyms: 'absorption, breakdown',
        antonyms: 'indigestion',
        collocations: 'harm birds’ digestion / aid digestion'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_01_syn1',
        sentence: 'To help first-time visitors enjoy the season without disturbing sensitive wildlife, reserve rangers have compiled this practical trail and equipment guide.',
        zh: '为了帮助初次前来的游客在不惊扰敏感野生动物的前提下欣赏候鸟季，保护区巡护员编写了这份实用的步道与装备指南。',
        segments: [
          { text: 'To help first-time visitors enjoy the season', role: 'modifier', label: '不定式目的状语' },
          { text: 'without disturbing sensitive wildlife,', role: 'modifier', label: '介词短语作方式/条件状语' },
          { text: 'reserve rangers have compiled this practical trail and equipment guide.', role: 'trunk', label: '核心主干（主谓宾）' }
        ],
        trunkSummary: 'reserve rangers have compiled this guide',
        modifierSummary: '句首 To help... 不定式表目的，内嵌 without doing 介短作伴随限制条件',
        gaokaoGrammarPoint: '不定式作目的状语及 without + v.-ing 介词短语结构',
        miniDrill: {
          prompt: '找出句首动作的目的实施者以及核心谓语动词。',
          answer: '主语 reserve rangers，核心谓语 have compiled；不定式 To help... 表示编写指南的目的。',
          tip: '逗号前的不定式通常为目的状语，逻辑主语即主句主语 reserve rangers。'
        }
      },
      {
        id: 's09_01_syn2',
        sentence: 'Higher magnification like 10×50 brings distant ducks slightly nearer, yet every tiny hand shake is amplified, and the heavier body tires your arms quickly.',
        zh: '像10×50这样更高倍率的望远镜虽然能把远处的野鸭拉得更近一些，但哪怕极细微的手部抖动都会被放大，且更沉的镜身会很快让手臂感到酸累。',
        segments: [
          { text: 'Higher magnification like 10×50 brings distant ducks slightly nearer,', role: 'trunk', label: '第一分句（让步前事实）' },
          { text: 'yet every tiny hand shake is amplified,', role: 'trunk', label: 'yet转折并列分句（被动语态）' },
          { text: 'and the heavier body tires your arms quickly.', role: 'trunk', label: 'and递进并列分句' }
        ],
        trunkSummary: 'magnification brings ducks nearer, yet shake is amplified, and heavier body tires arms',
        modifierSummary: 'like 10×50 介短作后置定语；yet 与 and 连接三重并列句对比利弊',
        gaokaoGrammarPoint: '并列连词 yet 表转折对比与被动语态 is amplified',
        miniDrill: {
          prompt: '判断 yet 在此处连接的是从句还是并列分句。',
          answer: 'yet 在此处作并列连词（相当于 but），连接前面让步事实与后面两个负面后果。',
          tip: '阅读科技实用文时，yet/however 之后往往是题目考查因果或推荐理由的题眼。'
        }
      }
    ],
    questions: [
      {
        qNo: '21',
        score: 2.5,
        typeTag: '细节定位题',
        stem: 'Where should a visitor go to observe shy birds through concealed windows?',
        options: [
          'A. East Reed Marsh Trail.',
          'B. South Mudflat Wooden Hide.',
          'C. North Observation Tower.',
          'D. Wetland Discovery Pavilion.'
        ],
        answer: 'B',
        evidenceQuote: 'South Mudflat Wooden Hide: Equipped with narrow viewing windows that keep visitors hidden from shy sandpipers.',
        paraphraseMap: 'concealed windows 同义替换 narrow viewing windows that keep visitors hidden；shy birds 对应 shy sandpipers。',
        distractors: 'A项为开放木栈道观察白鹭；C项为三层高塔俯瞰开阔水面；D项为室内展馆领取清单，均无隐蔽观景窗。',
        analysis: '根据 Where to Watch 第二条可知，South Mudflat Wooden Hide 配有窄条形观景窗，能让游客隐蔽起来以免惊动胆小的水鸟，其中 keep visitors hidden 与题干 concealed windows 精准同义替换，故选B。'
      },
      {
        qNo: '22',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'Why are 8×42 binoculars recommended over 10×50 models for beginners?',
        options: [
          'A. They offer higher magnification.',
          'B. They cost much less to rent onsite.',
          'C. They are steadier and lighter to hold.',
          'D. They work better in windy weather.'
        ],
        answer: 'C',
        evidenceQuote: 'For beginners, 8×42 binoculars strike the best balance between brightness and stability... Higher magnification like 10×50... every tiny hand shake is amplified, and the heavier body tires your arms quickly.',
        paraphraseMap: 'steadier and lighter 对应 stability 以及对比 10×50 时指出的“手抖被放大、更沉的镜身”。',
        distractors: 'A项与原文相反，10×50 倍率更高；B项文中未提及现场租赁价格；D项“大风天气”出自 North Observation Tower 描述，与望远镜规格无关。',
        analysis: '原文 Choosing Your Optics 指出 8×42 在亮度与稳定性之间平衡最好，而 10×50 会放大手部抖动且机身更重导致手臂疲劳，反推可知 8×42 更稳、更轻便，故选C。'
      },
      {
        qNo: '23',
        score: 2.5,
        typeTag: '细节理解题',
        stem: 'What are visitors advised to do while watching birds in the reserve?',
        options: [
          'A. Feed ducks only at the indoor pavilion.',
          'B. Wear bright colors so rangers can spot them.',
          'C. Turn off camera shutter sounds near the reeds.',
          'D. Arrive at the boardwalk before the morning mist.'
        ],
        answer: 'C',
        evidenceQuote: 'Keep at least 30 meters from nesting reeds, switch phone shutters to silent mode, and never toss bread into the water...',
        paraphraseMap: 'Turn off camera shutter sounds 同义替换 switch phone shutters to silent mode。',
        distractors: 'A项原文明确禁止投喂面包；B项原文建议穿低调大地色而非亮色；D项原文只说7:30晨雾散去后视野清晰，未建议晨雾前赶到栈道。',
        analysis: '由 Field Etiquette 段可知，游客应与筑巢芦苇丛保持30米距离，并将手机快门调为静音模式，C项与之完全吻合，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 生态观鸟倡议迁移 1',
        source: '为了让候鸟不受惊扰地栖息，我们应当在观鸟时保持安静并穿上低调颜色的衣服。',
        reference: 'To allow migratory birds to rest undisturbed, we ought to keep quiet and wear muted colors while birdwatching.',
        keyPoints: [
          { label: '不定式表目的 + 候鸟', patterns: ['to allow', 'migratory birds'] },
          { label: '低调颜色衣物', patterns: ['muted colors', 'quiet'] }
        ]
      },
      {
        directionLabel: '汉译英 · 生态观鸟倡议迁移 2',
        source: '与野生动物保持安全距离有助于保护脆弱的湿地生态系统。',
        reference: 'Keeping a safe distance from wildlife helps protect the fragile wetland ecosystem.',
        keyPoints: [
          { label: '动名词主语 + 保持距离', patterns: ['keeping a safe distance', 'wildlife'] },
          { label: '脆弱生态系统', patterns: ['fragile', 'ecosystem'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 02: Reading B (campus_growth)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_02',
    sectionKey: 'reading_b',
    topicKey: 'campus_growth',
    title: '沉默转学生领衔校园壁画项目（2024湖北名校联考一 阅读B篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

B

When Zhou Lin transferred to No. 3 High School halfway through senior year one, his classmates mainly knew him as the boy who sat by the back window and kept a sketchbook tucked under his math workbook. In Chinese and English discussions, whenever teachers called his name, his shoulders stiffened and his answers shrank to three-word phrases.

That quiet routine lasted until October, when the student union launched a project to repaint the dull grey wall facing the school courtyard. Five volunteers from the art club submitted wildly different drafts—a leaping basketball player, a row of ancient ginkgo trees, a stack of open books, and an abstract river wave. By Friday afternoon, the group had argued for two hours without agreeing on a single layout, and chalk marks crisscrossed the bricks in hopeless confusion.

Zhou Lin had been sitting on the steps nearby, silently measuring the wall with his eyes and sketching in his notebook. Before anyone packed up to leave, he walked forward, placed his open pad on the paint bench, and tapped the page. Instead of choosing one student’s idea over another’s, he had divided the long wall into a continuous timeline grid: the left section began with open books, whose flowing pages gradually turned into the curve of the Yangtze River, shaded beneath autumn ginkgoes, before rising into students reaching toward a morning sun.

For a moment, nobody spoke. Then Mei Fang, the club president, pointed at the curved river line. “That’s my wave—and it actually connects to Chen Hao’s trees!” she said, looking at Zhou Lin with sudden surprise. “How did you make all five pieces fit?”

Zhou Lin cleared his throat softly. “The wall is twelve meters wide,” he replied, pointing to tiny numbers along the margin. “If each panel keeps the same eye-level horizon, the eye reads them as one story instead of five competing posters.”

Over the next three weekends, Zhou Lin rarely gave loud orders, yet he naturally became the project’s anchor. He mixed base colors accurately, taped crisp grid lines before anyone else arrived, and taught hesitant teammates how to feather brushstrokes where one scene faded into the next. When the mural was unveiled at the autumn arts festival, Zhou Lin stood quietly to the side while his classmates cheered—no longer the invisible new boy, because his calm craft had spoken louder than a microphone.

24. What difficulty did Zhou Lin face when he first arrived at No. 3 High School?
A. He struggled to catch up in math classes.
B. He felt nervous speaking up in class discussions.
C. He could not find an art club to join.
D. He disliked the dull appearance of the courtyard.

25. Why did the courtyard mural volunteers reach a deadlock on Friday afternoon?
A. They ran out of chalk and base paint.
B. The school rejected their courtyard proposal.
C. Their individual designs clashed without a unified plan.
D. Nobody wanted to climb ladders to measure the wall.

26. Which word best describes Zhou Lin’s approach to solving the design conflict?
A. Inclusive.
B. Competitive.
C. Impulsive.
D. Hesitant.

27. What can we learn from Zhou Lin’s experience?
A. Public speaking is the key to winning respect.
B. Leadership can shine through thoughtful action rather than volume.
C. Abstract paintings are more popular than realistic murals.
D. Transfer students should join clubs immediately upon arrival.`,
    sentences: [
      {
        id: 's09_02_s1',
        en: 'When Zhou Lin transferred to No. 3 High School halfway through senior year one, his classmates mainly knew him as the boy who sat by the back window and kept a sketchbook tucked under his math workbook.',
        zh: '当周林在高一下学期转入第三中学时，同学们对他主要的印象就是那个坐在后窗边、把素描本夹在数学练习册底下的男生。',
        highlightWords: ['transfer', 'tuck']
      },
      {
        id: 's09_02_s2',
        en: 'In Chinese and English discussions, whenever teachers called his name, his shoulders stiffened and his answers shrank to three-word phrases.',
        zh: '在语文和英语课堂讨论中，每当老师点到他的名字，他的双肩就会紧绷起来，回答也缩水成短短几个词。',
        highlightWords: ['stiffen', 'shrink']
      },
      {
        id: 's09_02_s3',
        en: 'By Friday afternoon, the group had argued for two hours without agreeing on a single layout, and chalk marks crisscrossed the bricks in hopeless confusion.',
        zh: '到了周五下午，小组成员争论了两个小时仍未能就任何一版构图达成一致，墙砖上的粉笔线纵横交错，一片混乱。',
        highlightWords: ['layout', 'confusion']
      },
      {
        id: 's09_02_s4',
        en: 'Instead of choosing one student’s idea over another’s, he had divided the long wall into a continuous timeline grid.',
        zh: '他没有舍弃谁的创意去迎合另一个人，而是把长墙划分成了一组连贯的时间轴网格。',
        highlightWords: ['continuous', 'grid']
      },
      {
        id: 's09_02_s5',
        en: 'If each panel keeps the same eye-level horizon, the eye reads them as one story instead of five competing posters.',
        zh: '如果每一块画面都保持在同一条平视地平线上，人的视线就会把它们读成一个完整故事，而不是五张彼此抢戏的海报。',
        highlightWords: ['horizon', 'competing']
      },
      {
        id: 's09_02_s6',
        en: 'Over the next three weekends, Zhou Lin rarely gave loud orders, yet he naturally became the project’s anchor.',
        zh: '在接下来的三个周末里，周林很少大声发号施令，却自然而然地成了整个项目的主心骨。',
        highlightWords: ['anchor', 'rarely']
      },
      {
        id: 's09_02_s7',
        en: 'When the mural was unveiled at the autumn arts festival, Zhou Lin stood quietly to the side while his classmates cheered—no longer the invisible new boy, because his calm craft had spoken louder than a microphone.',
        zh: '当这幅壁画在秋季艺术节揭幕时，周林静静地站在一旁听着同学们欢呼——他不再是那个毫无存在感的插班生，因为他沉稳的匠心比麦克风更有力量。',
        highlightWords: ['unveil', 'invisible']
      }
    ],
    vocabNetwork: [
      {
        word: 'transfer',
        phonetic: '/trænsˈfɜː(r)/',
        textbookRef: '人教版必修一 Unit 1 P16',
        polysemyAndPos: 'v. 转学，转移，换乘；n. 调动，转账（transferred / transferring）。',
        wordFamily: 'transfer (v./n.) → transferable (adj. 可迁移的) → transferral (n.)',
        confusable: { pairs: 'transfer（转学/转移） vs. transform（彻底改变形态）', mnemonic: 'trans-跨越 + fer带 = 从一处带到另一处（转学）；form=形状（改造变形）。' },
        synonyms: 'relocate, move, shift',
        antonyms: 'remain, stay',
        collocations: 'transfer to a new school / transfer skills'
      },
      {
        word: 'stiffen',
        phonetic: '/ˈstɪfn/',
        textbookRef: '人教版选择性必修一 Unit 4 P40',
        polysemyAndPos: 'v. （身体因紧张而）变僵硬，变紧绷。',
        wordFamily: 'stiff (adj. 僵硬的/生硬的) → stiffly (adv.) → stiffen (v.)',
        confusable: { pairs: 'stiffen（变僵硬） vs. soften（变柔和）', mnemonic: 'stiff 僵直 + -en 使动后缀 = 紧张得身体僵硬。' },
        synonyms: 'tense up, freeze, harden',
        antonyms: 'relax, loosen, soften',
        collocations: 'shoulders stiffen / stiffen with nervousness'
      },
      {
        word: 'submit',
        phonetic: '/səbˈmɪt/',
        textbookRef: '人教版选择性必修二 Unit 3 P28',
        polysemyAndPos: 'v. 提交（草案/申请）；屈服（submit to）。',
        wordFamily: 'submit (v.) → submission (n. 提交物/顺从) → submissive (adj.)',
        confusable: { pairs: 'submit（提交/顺从） vs. admit（承认/准许进入）', mnemonic: 'sub-往下 + mit送 = 向下往上递交方案。' },
        synonyms: 'hand in, present, offer',
        antonyms: 'withdraw, withhold',
        collocations: 'submit drafts / submit an application'
      },
      {
        word: 'layout',
        phonetic: '/ˈleɪaʊt/',
        textbookRef: '人教版选择性必修三 Unit 1 P8',
        polysemyAndPos: 'n. 布局，版面设计，构图安排。',
        wordFamily: 'lay out (动词短语：铺开/规划) → layout (n. 布局)',
        confusable: { pairs: 'layout（布局构图） vs. outcome（结果）', mnemonic: '把画稿 lay（摆）out（出来）= 构图布局。' },
        synonyms: 'design, arrangement, composition',
        antonyms: 'disorder, mess',
        collocations: 'agree on a layout / page layout'
      },
      {
        word: 'continuous',
        phonetic: '/kənˈtɪnjuəs/',
        textbookRef: '人教版必修三 Unit 4 P41',
        polysemyAndPos: 'adj. 连续不断的，连贯的（空间或时间上不间断）。',
        wordFamily: 'continue (v.) → continuous (adj. 连贯的) → continuity (n. 连贯性)',
        confusable: { pairs: 'continuous（无间断连续） vs. continual（频繁反复出现）', mnemonic: 'continu-ous 一条线连到底；continu-al 断断续续老发生。' },
        synonyms: 'unbroken, seamless, connected',
        antonyms: 'fragmented, interrupted',
        collocations: 'a continuous timeline / continuous effort'
      },
      {
        word: 'anchor',
        phonetic: '/ˈæŋkə(r)/',
        textbookRef: '人教版选择性必修四 Unit 3 P27',
        polysemyAndPos: 'n. 锚；精神支柱，主心骨；v. 抛锚固定，扎根。',
        wordFamily: 'anchor (n./v.) → anchorage (n. 停泊处)',
        confusable: { pairs: 'anchor（铁锚/主心骨） vs. author（作者）', mnemonic: '轮船靠 anchor 稳住船身，团队靠主心骨稳住局面。' },
        synonyms: 'pillar, backbone, stabilizer',
        antonyms: 'weak link',
        collocations: 'become the project’s anchor / drop anchor'
      },
      {
        word: 'unveil',
        phonetic: '/ˌʌnˈveɪl/',
        textbookRef: '人教版选择性必修三 Unit 1 P2',
        polysemyAndPos: 'v. 揭幕，首次公开展示（雕塑/壁画/计划）。',
        wordFamily: 'veil (n. 面纱 v. 遮蔽) → unveil (v. 揭开面纱)',
        confusable: { pairs: 'unveil（揭幕公开） vs. reveal（揭示真相）', mnemonic: 'un-揭开 + veil面纱 = 举行揭幕仪式。' },
        synonyms: 'reveal, showcase, present',
        antonyms: 'conceal, cover, hide',
        collocations: 'unveil a mural / unveil a new policy'
      },
      {
        word: 'invisible',
        phonetic: '/ɪnˈvɪzəbl/',
        textbookRef: '人教版必修三 Unit 5 P53',
        polysemyAndPos: 'adj. 看不见的，被忽视无存在感的。',
        wordFamily: 'visible (adj. 可见的) → invisible (adj.) → visibility (n.)',
        confusable: { pairs: 'invisible（看不见的） vs. indivisible（不可分割的）', mnemonic: 'in-不 + vis看 + -ible能 = 看不见的。' },
        synonyms: 'unseen, unnoticed, overlooked',
        antonyms: 'visible, noticeable, prominent',
        collocations: 'feel invisible / invisible barrier'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_02_syn1',
        sentence: 'Instead of choosing one student’s idea over another’s, he had divided the long wall into a continuous timeline grid: the left section began with open books, whose flowing pages gradually turned into the curve of the Yangtze River.',
        zh: '他没有舍弃谁的创意去迎合另一个人，而是把长墙划分成了一组连贯的时间轴网格：左侧从敞开的书本起笔，舒展的书页渐渐化作长江的弧线。',
        segments: [
          { text: 'Instead of choosing one student’s idea over another’s,', role: 'modifier', label: '介词短语作方式对比状语' },
          { text: 'he had divided the long wall into a continuous timeline grid:', role: 'trunk', label: '主句核心主干（过去完成时）' },
          { text: 'the left section began with open books,', role: 'trunk', label: '冒号后同位解说分句' },
          { text: 'whose flowing pages gradually turned into the curve of the Yangtze River.', role: 'clause', label: 'whose引导非限制性定语从句' }
        ],
        trunkSummary: 'he had divided the wall into a grid; the left section began with books',
        modifierSummary: 'Instead of 对比状语引出全局视野；whose 定语从句修饰 open books 衔接画面过渡',
        gaokaoGrammarPoint: 'whose 引导非限制性定语从句与过去完成时动作先后',
        miniDrill: {
          prompt: '指出定语从句引导词 whose 所指代的先行词及在从句中充当的成分。',
          answer: '先行词为 open books，whose 在从句中作定语修饰 flowing pages（即 the flowing pages of the open books）。',
          tip: '当看到“名词 + 逗号 + whose + 名词”时，译为“它的/它们的……”，用于流畅承接事物细节。'
        }
      },
      {
        id: 's09_02_syn2',
        sentence: 'When the mural was unveiled at the autumn arts festival, Zhou Lin stood quietly to the side while his classmates cheered—no longer the invisible new boy, because his calm craft had spoken louder than a microphone.',
        zh: '当这幅壁画在秋季艺术节揭幕时，周林静静地站在一旁听着同学们欢呼——他不再是那个毫无存在感的插班生，因为他沉稳的匠心比麦克风更有力量。',
        segments: [
          { text: 'When the mural was unveiled at the autumn arts festival,', role: 'clause', label: '时间状语从句' },
          { text: 'Zhou Lin stood quietly to the side', role: 'trunk', label: '主句核心主干' },
          { text: 'while his classmates cheered—no longer the invisible new boy,', role: 'clause', label: 'while对比伴随状语+破折号主语补语' },
          { text: 'because his calm craft had spoken louder than a microphone.', role: 'clause', label: 'because原因状语从句点题' }
        ],
        trunkSummary: 'Zhou Lin stood quietly to the side',
        modifierSummary: 'When 时间状语 + while 对比伴随 + 破折号身份蜕变注脚 + because 主旨点睛',
        gaokaoGrammarPoint: 'while 对比伴随与破折号后名词短语作主语状态补语',
        miniDrill: {
          prompt: '分析破折号后 no longer the invisible new boy 在句中的语义角色。',
          answer: '作为主语 Zhou Lin 的补充说明语（同位/补语成分），呼应第一段转学初期的孤立状态，形成首尾闭环。',
          tip: '阅读B篇末尾的破折号结构往往集中承载人物成长蜕变与主题升华。'
        }
      }
    ],
    questions: [
      {
        qNo: '24',
        score: 2.5,
        typeTag: '细节理解题',
        stem: 'What difficulty did Zhou Lin face when he first arrived at No. 3 High School?',
        options: [
          'A. He struggled to catch up in math classes.',
          'B. He felt nervous speaking up in class discussions.',
          'C. He could not find an art club to join.',
          'D. He disliked the dull appearance of the courtyard.'
        ],
        answer: 'B',
        evidenceQuote: 'In Chinese and English discussions, whenever teachers called his name, his shoulders stiffened and his answers shrank to three-word phrases.',
        paraphraseMap: 'felt nervous speaking up 对应 shoulders stiffened 及 answers shrank to three-word phrases。',
        distractors: 'A项曲解 math workbook（只是夹素描本的书）；C项周林本人在一旁旁观，并非找不到社团；D项嫌弃灰墙的是学生会发起的翻新项目，非转学初困扰。',
        analysis: '第一段指出，在语文和英语课堂讨论中被点名时，周林双肩紧绷、回答简短，说明他起初在课堂发言时十分紧张局促，故选B。'
      },
      {
        qNo: '25',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'Why did the courtyard mural volunteers reach a deadlock on Friday afternoon?',
        options: [
          'A. They ran out of chalk and base paint.',
          'B. The school rejected their courtyard proposal.',
          'C. Their individual designs clashed without a unified plan.',
          'D. Nobody wanted to climb ladders to measure the wall.'
        ],
        answer: 'C',
        evidenceQuote: 'Five volunteers from the art club submitted wildly different drafts... the group had argued for two hours without agreeing on a single layout, and chalk marks crisscrossed the bricks in hopeless confusion.',
        paraphraseMap: 'individual designs clashed without a unified plan 同义替换 wildly different drafts 与 without agreeing on a single layout。',
        distractors: 'A项未提及颜料耗尽；B项学生会主动发起项目，并非被校方拒绝；D项文中未提及无人愿爬梯子。',
        analysis: '第二段描述五名美术社成员提交了风格迥异的草图，争论两小时仍未就构图达成一致，可见僵局源自各自设计互不相容、缺乏统一方案，故选C。'
      },
      {
        qNo: '26',
        score: 2.5,
        typeTag: '人物性格推理题',
        stem: 'Which word best describes Zhou Lin’s approach to solving the design conflict?',
        options: [
          'A. Inclusive.',
          'B. Competitive.',
          'C. Impulsive.',
          'D. Hesitant.'
        ],
        answer: 'A',
        evidenceQuote: 'Instead of choosing one student’s idea over another’s, he had divided the long wall into a continuous timeline grid... “How did you make all five pieces fit?”',
        paraphraseMap: 'Inclusive（包容整合的）精准概括“不偏废任何一人的创意、把五个方案融入一条连贯时间线”。',
        distractors: 'B项“好胜竞争的”与他避免相互抢戏（instead of five competing posters）相反；C项“冲动的”与周密测量尺寸矛盾；D项“犹豫不决的”不符合他果断给出网格方案的表现。',
        analysis: '周林没有二选一淘汰他人创意，而是用同一平视地平线把五人的画作衔接为完整故事，体现了极具包容与统筹思维的解决方式（Inclusive），故选A。'
      },
      {
        qNo: '27',
        score: 2.5,
        typeTag: '主旨大意题',
        stem: 'What can we learn from Zhou Lin’s experience?',
        options: [
          'A. Public speaking is the key to winning respect.',
          'B. Leadership can shine through thoughtful action rather than volume.',
          'C. Abstract paintings are more popular than realistic murals.',
          'D. Transfer students should join clubs immediately upon arrival.'
        ],
        answer: 'B',
        evidenceQuote: 'Zhou Lin rarely gave loud orders, yet he naturally became the project’s anchor... because his calm craft had spoken louder than a microphone.',
        paraphraseMap: 'Leadership can shine through thoughtful action rather than volume 呼应 rarely gave loud orders 和 calm craft had spoken louder than a microphone。',
        distractors: 'A项“公开演讲是赢得尊重的关键”与主角靠沉稳手艺赢得认可相反；C项仅讨论单一画风，偏离主旨；D项“转学生应立刻入社”属于过度引申。',
        analysis: '全文讲述不善言辞的转学生周林凭借细致观察、统合构思与扎实行动成为壁画团队主心骨，尾句点明“沉稳的匠心胜过麦克风”，揭示真正的领导力可以源自深思熟虑的行动而非嗓门大小，故选B。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 校园成长感悟迁移 1',
        source: '他没有急于在众人面前辩解，而是用踏实的行动慢慢消除了最初的自我怀疑。',
        reference: 'Instead of rushing to defend himself in public, he gradually overcame his initial self-doubt through steady action.',
        keyPoints: [
          { label: 'instead of 结构', patterns: ['instead of', 'defend'] },
          { label: '克服自我怀疑', patterns: ['overcame', 'self-doubt'] }
        ]
      },
      {
        directionLabel: '汉译英 · 校园成长感悟迁移 2',
        source: '这次合作不仅把五个分散的点子融为一体，也帮助这位新生真正融入了集体。',
        reference: 'This collaboration not only blended five separate ideas into one whole, but also helped the new student truly fit into the class.',
        keyPoints: [
          { label: 'not only... but also', patterns: ['not only', 'but also'] },
          { label: '融为一体', patterns: ['blended', 'into'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 03: Reading C (climate_ocean)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_03',
    sectionKey: 'reading_c',
    topicKey: 'climate_ocean',
    title: '城市海绵公园如何拦截骤雨内涝（2024湖北名校联考一 阅读C篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

C

When intense summer cloudbursts strike modern cities, water often races off asphalt streets and concrete rooftops faster than underground pipes can swallow it. Within twenty minutes, low-lying intersections turn into muddy rivers. To break this cycle, coastal and riverfront planners are increasingly replacing flat lawns with “sponge parks”—multi-layered green spaces engineered to capture, clean, and slowly release storm runoff.

Unlike decorative city parks raised slightly above street level, a sponge park is shaped like a shallow bowl. Curb cuts along adjacent roads direct rainwater off the pavement into stepped gravel channels and sunken plant beds known as bioswales. There, porous soils mixed with coarse sand act as temporary reservoirs, holding tens of thousands of liters of water during peak downpours instead of dumping it straight into overtaxed drains.

What happens next is equally valuable. As rainwater filters downward through root zones, hardy native reeds and sedges slow its flow while soil microbes break down oil residues, tire dust, and heavy metals washed off city lanes. In a two-year monitoring study across twelve coastal neighborhoods in East China, sponge-equipped parks cut peak flood volume by nearly 42 percent and reduced nitrogen runoff entering nearby estuaries by a third—protecting shellfish beds from oxygen-starving algae blooms.

Still, urban hydrologists warn that sponge parks are not maintenance-free miracles. Over several storm seasons, fine silt carried from construction sites can clog the tiny air pockets in permeable bricks and sandy soil, turning an absorbent basin back into a hard surface. To keep the “sponge” breathing, parks require scheduled sweeping, seasonal replacement of top gravel layers, and strict rules preventing builders from washing mud into street drains. Paired with upgraded underground tanks, however, these living basins turn destructive floodwater from a seasonal threat into a quiet underground reserve.

28. Why do conventional concrete cities suffer easily from sudden flash floods?
A. Their underground pipes are built too close to estuaries.
B. Hard surfaces rush storm water into drains too quickly.
C. Flat decorative lawns absorb too much summer heat.
D. Heavy rain damages asphalt faster than gravel roads.

29. What do the native reeds and soil microbes in sponge parks mainly do?
A. Speed up rainwater flow into nearby drains.
B. Trap construction mud before storms arrive.
C. Purify polluted runoff before it reaches waterways.
D. Prevent algae from growing inside park pools.

30. What does the underlined word “clog” in Paragraph 4 most probably mean?
A. Block up.
B. Dry out.
C. Wash away.
D. Break down.

31. What is the author’s overall view of sponge parks?
A. They will soon replace all underground drainage pipes.
B. They work best when backed by regular upkeep and drainage systems.
C. Their cooling effect matters more than flood prevention.
D. Their high maintenance cost makes them unsuitable for coastal cities.`,
    sentences: [
      {
        id: 's09_03_s1',
        en: 'When intense summer cloudbursts strike modern cities, water often races off asphalt streets and concrete rooftops faster than underground pipes can swallow it.',
        zh: '当夏季强暴雨袭击现代城市时，雨水从沥青街道和混凝土屋顶倾泻而下的速度，往往超过了地下排水管网的吞吐能力。',
        highlightWords: ['cloudburst', 'asphalt']
      },
      {
        id: 's09_03_s2',
        en: 'Unlike decorative city parks raised slightly above street level, a sponge park is shaped like a shallow bowl.',
        zh: '与略高于街面的观赏型城市公园不同，海绵公园在地形上被塑造成一只浅碗的形状。',
        highlightWords: ['decorative', 'shallow']
      },
      {
        id: 's09_03_s3',
        en: 'Porous soils mixed with coarse sand act as temporary reservoirs, holding tens of thousands of liters of water during peak downpours instead of dumping it straight into overtaxed drains.',
        zh: '掺有粗砂的多孔土壤充当临时蓄水库，在暴雨高峰期吸纳数万升雨水，而不让雨水直接涌入不堪重负的排水管。',
        highlightWords: ['porous', 'reservoir', 'overtaxed']
      },
      {
        id: 's09_03_s4',
        en: 'As rainwater filters downward through root zones, hardy native reeds and sedges slow its flow while soil microbes break down oil residues, tire dust, and heavy metals washed off city lanes.',
        zh: '当雨水向下渗透穿过植物根系区时，生命力顽强的本土芦苇和莎草会减缓水流速度，同时土壤微生物会分解从城市车道冲刷下来的油污残留、轮胎粉尘和重金属。',
        highlightWords: ['filter', 'residue']
      },
      {
        id: 's09_03_s5',
        en: 'Over several storm seasons, fine silt carried from construction sites can clog the tiny air pockets in permeable bricks and sandy soil, turning an absorbent basin back into a hard surface.',
        zh: '经过几个暴雨季后，建筑工地冲刷来的细泥沙可能会堵塞透水砖和砂质土壤中的微小孔隙，使原本吸水的洼地重新变成硬质不透水表面。',
        highlightWords: ['silt', 'clog', 'permeable']
      },
      {
        id: 's09_03_s6',
        en: 'Paired with upgraded underground tanks, however, these living basins turn destructive floodwater from a seasonal threat into a quiet underground reserve.',
        zh: '然而，当与升级后的地下蓄水池配合使用时，这些有生命的绿地洼地能把具有破坏性的洪水从季节性威胁转化为静谧的地下水资源储备。',
        highlightWords: ['basin', 'destructive']
      }
    ],
    vocabNetwork: [
      {
        word: 'runoff',
        phonetic: '/ˈrʌnɒf/',
        textbookRef: '人教版选择性必修三 Unit 3 P32',
        polysemyAndPos: 'n. 地表径流，溢流雨水（storm runoff 暴雨径流）。',
        wordFamily: 'run off (流走) → runoff (n. 径流；决胜局)',
        confusable: { pairs: 'runoff（地表径流） vs. drought（干旱缺水）', mnemonic: '雨水下到路面跑掉（run off）即形成地表径流。' },
        synonyms: 'drainage, overflow, surface flow',
        antonyms: 'absorption, retention',
        collocations: 'cut storm runoff / reduce nitrogen runoff'
      },
      {
        word: 'porous',
        phonetic: '/ˈpɔːrəs/',
        textbookRef: '人教版选择性必修三 Unit 3 P29',
        polysemyAndPos: 'adj. 多孔透水的，有透气孔隙的。',
        wordFamily: 'pore (n. 毛孔/细孔) → porous (adj.) → porosity (n. 孔隙率)',
        confusable: { pairs: 'porous（多孔透水的） vs. precious（珍贵的）', mnemonic: 'pore 是小孔，porous 就是“布满细孔能渗水的”。' },
        synonyms: 'permeable, absorbent, sponge-like',
        antonyms: 'waterproof, solid, sealed',
        collocations: 'porous soils / porous pavement'
      },
      {
        word: 'reservoir',
        phonetic: '/ˈrezəvwɑː(r)/',
        textbookRef: '人教版选择性必修二 Unit 5 P56',
        polysemyAndPos: 'n. 水库，蓄水层，储备库。',
        wordFamily: 'reserve (v. 储备) → reservoir (n. 蓄水设施)',
        confusable: { pairs: 'reservoir（蓄水库） vs. reserve（自然保护区）', mnemonic: '同源词根 reserv-，末尾 -oir 常表场所器皿（蓄水库）。' },
        synonyms: 'basin, storage tank, reserve',
        antonyms: 'drain, outlet',
        collocations: 'temporary reservoirs / underground water reservoir'
      },
      {
        word: 'filter',
        phonetic: '/ˈfɪltə(r)/',
        textbookRef: '人教版选择性必修三 Unit 3 P31',
        polysemyAndPos: 'v. 过滤，向下渗透；n. 过滤器，滤镜。',
        wordFamily: 'filter (v./n.) → filtration (n. 过滤作用) → unfiltered (adj.)',
        confusable: { pairs: 'filter（过滤/渗透） vs. litter（垃圾/乱扔）', mnemonic: '滤网把杂质挡住只留净水，即 filter。' },
        synonyms: 'purify, strain, seep through',
        antonyms: 'pollute, contaminate',
        collocations: 'filter downward / filter out pollutants'
      },
      {
        word: 'estuary',
        phonetic: '/ˈestʃuəri/',
        textbookRef: '人教版选择性必修四 Unit 3 P26',
        polysemyAndPos: 'n. 河口，江海交汇处（复数 estuaries）。',
        wordFamily: 'estuary (n.) → estuarine (adj. 河口的)',
        confusable: { pairs: 'estuary（河口湾） vs. century（世纪）', mnemonic: '江水进入大海前的宽阔河口（tide 潮汐交汇处）。' },
        synonyms: 'river mouth, delta, inlet',
        antonyms: 'headwaters, source',
        collocations: 'nearby estuaries / estuarine ecology'
      },
      {
        word: 'clog',
        phonetic: '/klɒɡ/',
        textbookRef: '人教版选择性必修三 Unit 3 P33',
        polysemyAndPos: 'v. 堵塞，阻塞（管道/孔隙）；n. 障碍物；木屐。',
        wordFamily: 'clog (v./n.) → clogged (adj. 堵塞的) → unclog (v. 疏通)',
        confusable: { pairs: 'clog（堵塞管道） vs. log（圆木/记录日志）', mnemonic: '多一个 c 卡在圆木（log）前面 = 把口子堵死（clog）。' },
        synonyms: 'block up, choke, jam',
        antonyms: 'clear, unclog, open up',
        collocations: 'clog air pockets / clogged drains'
      },
      {
        word: 'permeable',
        phonetic: '/ˈpɜːmiəbl/',
        textbookRef: '人教版选择性必修二 Unit 3 P30',
        polysemyAndPos: 'adj. 可渗透的，能透水的（permeable bricks 透水砖）。',
        wordFamily: 'permeate (v. 渗透/弥漫) → permeable (adj.) → impermeable (adj. 不透水的)',
        confusable: { pairs: 'permeable（可渗透的） vs. permanent（永久的）', mnemonic: 'per-穿过 + me走 + -able = 水可以穿过去的（透水的）。' },
        synonyms: 'porous, penetrable, pervious',
        antonyms: 'impermeable, watertight',
        collocations: 'permeable bricks / permeable surface'
      },
      {
        word: 'maintenance',
        phonetic: '/ˈmeɪntənəns/',
        textbookRef: '人教版必修三 Unit 2 P18',
        polysemyAndPos: 'n. 维护，保养，维持运转。',
        wordFamily: 'maintain (v. 维持/保养) → maintenance (n.)',
        confusable: { pairs: 'maintenance（维护保养） vs. mountain（高山）', mnemonic: '注意拼写不是 maintainance，词中是 ten（maintain → maintenance）。' },
        synonyms: 'upkeep, servicing, care',
        antonyms: 'neglect, abandonment',
        collocations: 'maintenance-free / regular maintenance'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_03_syn1',
        sentence: 'As rainwater filters downward through root zones, hardy native reeds and sedges slow its flow while soil microbes break down oil residues, tire dust, and heavy metals washed off city lanes.',
        zh: '当雨水向下渗透穿过植物根系区时，生命力顽强的本土芦苇和莎草会减缓水流速度，同时土壤微生物会分解从城市车道冲刷下来的油污残留、轮胎粉尘和重金属。',
        segments: [
          { text: 'As rainwater filters downward through root zones,', role: 'clause', label: 'As引导时间状语从句' },
          { text: 'hardy native reeds and sedges slow its flow', role: 'trunk', label: '主句第一动作（物理减速）' },
          { text: 'while soil microbes break down oil residues, tire dust, and heavy metals', role: 'clause', label: 'while引导并列同步动作（生物降解）' },
          { text: 'washed off city lanes.', role: 'modifier', label: '过去分词短语作后置定语' }
        ],
        trunkSummary: 'reeds and sedges slow its flow while microbes break down residues, dust, and metals',
        modifierSummary: 'As 从句交代渗流过程；while 体现“地上减速+地下分解”双线协同；washed off 修饰三类污染物',
        gaokaoGrammarPoint: '过去分词短语 washed off 作后置定语与 while 表同步对比',
        miniDrill: {
          prompt: '找出句尾 washed off city lanes 所修饰的逻辑中心词。',
          answer: '修饰前面并列的三种污染物 oil residues, tire dust, and heavy metals，两者之间为被动关系（被从车道冲刷下来）。',
          tip: '句尾孤立的过去分词短语通常回头修饰紧邻的名词并列群。'
        }
      },
      {
        id: 's09_03_syn2',
        sentence: 'Over several storm seasons, fine silt carried from construction sites can clog the tiny air pockets in permeable bricks and sandy soil, turning an absorbent basin back into a hard surface.',
        zh: '经过几个暴雨季后，建筑工地冲刷来的细泥沙可能会堵塞透水砖和砂质土壤中的微小孔隙，使原本吸水的洼地重新变成硬质不透水表面。',
        segments: [
          { text: 'Over several storm seasons,', role: 'modifier', label: '时间跨度介短状语' },
          { text: 'fine silt carried from construction sites can clog the tiny air pockets in permeable bricks and sandy soil,', role: 'trunk', label: '核心主干（含carried过去分词定语）' },
          { text: 'turning an absorbent basin back into a hard surface.', role: 'modifier', label: '现在分词短语作结果状语' }
        ],
        trunkSummary: 'fine silt can clog the tiny air pockets',
        modifierSummary: 'carried from... 修饰 silt 来源；逗号后 turning... 自然顺承堵塞导致的恶果',
        gaokaoGrammarPoint: '现在分词短语 turning... 作自然结果状语',
        miniDrill: {
          prompt: '说明逗号后 turning... back into... 的语法功能及逻辑主语。',
          answer: '作结果状语，表示“堵塞孔隙”这一行为自然导致的后果——使吸水洼地退化回硬质地面。',
          tip: '高考C/D篇说明文中“主句 + , doing...”常用来揭示技术局限或生态连锁反应。'
        }
      }
    ],
    questions: [
      {
        qNo: '28',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'Why do conventional concrete cities suffer easily from sudden flash floods?',
        options: [
          'A. Their underground pipes are built too close to estuaries.',
          'B. Hard surfaces rush storm water into drains too quickly.',
          'C. Flat decorative lawns absorb too much summer heat.',
          'D. Heavy rain damages asphalt faster than gravel roads.'
        ],
        answer: 'B',
        evidenceQuote: 'water often races off asphalt streets and concrete rooftops faster than underground pipes can swallow it.',
        paraphraseMap: 'Hard surfaces 对应 asphalt streets and concrete rooftops；rush storm water into drains too quickly 对应 races off faster than underground pipes can swallow it。',
        distractors: 'A项混淆了第三段的河口位置；C项文中未提草坪吸热；D项比较沥青与碎石路的损毁速度属无中生有。',
        analysis: '第一段首句明确指出，沥青路面与混凝土屋顶使雨水径流速度过快，远超地下排水管道的吞吐能力，因而引发短时内涝，故选B。'
      },
      {
        qNo: '29',
        score: 2.5,
        typeTag: '功能细节题',
        stem: 'What do the native reeds and soil microbes in sponge parks mainly do?',
        options: [
          'A. Speed up rainwater flow into nearby drains.',
          'B. Trap construction mud before storms arrive.',
          'C. Purify polluted runoff before it reaches waterways.',
          'D. Prevent algae from growing inside park pools.'
        ],
        answer: 'C',
        evidenceQuote: 'hardy native reeds and sedges slow its flow while soil microbes break down oil residues, tire dust, and heavy metals... reduced nitrogen runoff entering nearby estuaries by a third.',
        paraphraseMap: 'Purify polluted runoff 对应分解油污、轮胎粉尘与重金属并降低进入河口的氮排放。',
        distractors: 'A项与 slow its flow 相反；B项建筑泥沙反而会堵塞孔隙（第四段）；D项藻华是保护河口贝类而非公园水池内。',
        analysis: '第三段说明本土芦苇减缓流速、微生物分解路面积聚的各类污染物，从而减少富营养化径流进入河口水系，即在进入水体前净化雨水，故选C。'
      },
      {
        qNo: '30',
        score: 2.5,
        typeTag: '词义猜测题',
        stem: 'What does the underlined word “clog” in Paragraph 4 most probably mean?',
        options: [
          'A. Block up.',
          'B. Dry out.',
          'C. Wash away.',
          'D. Break down.'
        ],
        answer: 'A',
        evidenceQuote: 'fine silt carried from construction sites can clog the tiny air pockets in permeable bricks and sandy soil, turning an absorbent basin back into a hard surface.',
        paraphraseMap: '由 fine silt（细泥沙）与 tiny air pockets（微小孔隙）以及后果“吸水洼地变成硬表面”可推知，clog 意为“堵塞（Block up）”。',
        distractors: 'B项“干涸”、C项“冲走”、D项“分解”均无法解释原本多孔透水的地面为何变成不透水硬表面。',
        analysis: '后文结果状语 turning an absorbent basin back into a hard surface 提供了决定性线索：细泥沙堵住了透水砖与沙土的微小气孔，使之丧失渗水能力，故 clog 意为“堵塞（Block up）”，选A。'
      },
      {
        qNo: '31',
        score: 2.5,
        typeTag: '作者态度/主旨题',
        stem: 'What is the author’s overall view of sponge parks?',
        options: [
          'A. They will soon replace all underground drainage pipes.',
          'B. They work best when backed by regular upkeep and drainage systems.',
          'C. Their cooling effect matters more than flood prevention.',
          'D. Their high maintenance cost makes them unsuitable for coastal cities.'
        ],
        answer: 'B',
        evidenceQuote: 'To keep the “sponge” breathing, parks require scheduled sweeping, seasonal replacement of top gravel layers... Paired with upgraded underground tanks, however, these living basins turn destructive floodwater... into a quiet underground reserve.',
        paraphraseMap: 'regular upkeep 对应 scheduled sweeping 与定期更换表层砾石；drainage systems 对应 upgraded underground tanks。',
        distractors: 'A项“取代所有地下管道”过于绝对，与 paired with upgraded underground tanks 冲突；C项文中未重点讨论降温效应；D项作者并未否定海绵公园在沿海城市的适用性。',
        analysis: '最后一段既肯定海绵公园在防洪蓄水上的作用，又客观指出其并非一劳永逸，需要定期清扫换砂并与升级后的地下蓄水系统配合，方能发挥最佳效果，故选B。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 气候海绵城市迁移 1',
        source: '海绵公园通过吸收并过滤暴雨径流，在防洪与生态保护之间取得了平衡。',
        reference: 'By absorbing and filtering storm runoff, sponge parks strike a balance between flood control and ecological protection.',
        keyPoints: [
          { label: '吸收过滤径流', patterns: ['absorbing', 'filtering', 'runoff'] },
          { label: '取得平衡', patterns: ['strike a balance'] }
        ]
      },
      {
        directionLabel: '汉译英 · 气候海绵城市迁移 2',
        source: '只有加强日常维护，透水设施才能持续把科学防灾转化为现实效果。',
        reference: 'Only through regular maintenance can permeable facilities keep turning scientific warnings into concrete results.',
        keyPoints: [
          { label: 'only 倒装 + 日常维护', patterns: ['only', 'maintenance', 'can'] },
          { label: '透水设施', patterns: ['permeable'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 04: Reading D (career_lifelong_learning)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_04',
    sectionKey: 'reading_d',
    topicKey: 'career_lifelong_learning',
    title: '为何“T型通才”能与专才并肩胜出（2024湖北名校联考一 阅读D篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

D

For decades, career advisers often urged ambitious students to pick a narrow lane early and dig as deep as possible. Today, however, many universities and research labs are championing a different model: the “T-shaped” learner. Imagine the capital letter T. Its vertical stem represents deep mastery in one core discipline—say, materials chemistry or public health—while its horizontal crossbar stands for the broad ability to understand, question, and collaborate across neighboring fields.

Why has this shape become so valuable? Modern challenges rarely stay neatly inside one department’s borders. Designing a cleaner battery requires electrochemists who can also read supply-chain economics and explain safety trade-offs to city regulators. When every team member is an isolated “I-shaped” specialist, crucial insights get lost in translation: engineers optimize lab metrics that factory managers cannot afford, or policy writers draft rules divorced from technical reality. T-shaped contributors serve as vital bridges, spotting shared patterns and translating jargon without sacrificing technical rigor.

Some critics worry that encouraging breadth risks producing shallow “dash-shaped” dabblers who know a buzzword in ten subjects yet master none. That warning deserves respect. A T-shaped profile never abandons the vertical stem; without at least one anchored area of genuine skill, cross-field curiosity collapses into surface-level chatter. What changes is the mindset toward the rest of the map—viewing statistics, clear writing, or cultural literacy not as distractions from a major, but as multipliers that make one’s primary craft far more useful.

For high school and college students mapping their futures, the takeaway is reassuring. You do not have to choose blindly between being an obsessive specialist and a scattered generalist. Build one sturdy pillar through patient practice, then deliberately stretch a curious arm across the aisle—take an ethics seminar, learn basic data reading, or work alongside peers from an unfamiliar track. In a rapidly shifting workplace, depth earns you a seat at the table, while breadth helps you shape what happens around it.

32. What does the horizontal bar of the letter “T” symbolize in a T-shaped learner?
A. Early specialization in a single high-paying major.
B. Broad competence to communicate and work across fields.
C. The ability to manage factory finances independently.
D. Strictly academic training without practical experience.

33. Why do teams made up solely of “I-shaped” specialists often run into trouble?
A. They lack interest in deep technical research.
B. They compete fiercely over lab equipment.
C. They struggle to connect knowledge across different domains.
D. They spend too much time rewriting policy documents.

34. What caution does the author raise in Paragraph 3?
A. Broad learning cannot make up for lacking one solid core skill.
B. Statistics and writing courses take too much time away from majors.
C. Modern labs no longer value specialists in traditional chemistry.
D. Young learners should avoid reading buzzwords in unfamiliar subjects.

35. Which of the following is the best title for the passage?
A. Why Narrow Majors Are Disappearing Fast
B. How to Replace Specialists With Generalists
C. The Quiet Strength of T-Shaped Learners
D. Choosing Between Ethics and Data Science`,
    sentences: [
      {
        id: 's09_04_s1',
        en: 'Its vertical stem represents deep mastery in one core discipline—say, materials chemistry or public health—while its horizontal crossbar stands for the broad ability to understand, question, and collaborate across neighboring fields.',
        zh: '字母“T”的竖线代表在某一核心学科上的深厚造诣——比如材料化学或公共卫生——而横杠则代表在相邻领域之间理解、发问与协作的广泛能力。',
        highlightWords: ['vertical', 'horizontal', 'collaborate']
      },
      {
        id: 's09_04_s2',
        en: 'When every team member is an isolated “I-shaped” specialist, crucial insights get lost in translation: engineers optimize lab metrics that factory managers cannot afford, or policy writers draft rules divorced from technical reality.',
        zh: '当团队里的每个成员都是各自孤立的“I型”专才时，关键洞见就会在沟通转译中流失：工程师优化出工厂主管无力负担的实验室指标，或者政策起草者拟定出脱离技术现实的条文。',
        highlightWords: ['isolated', 'optimize', 'divorced']
      },
      {
        id: 's09_04_s3',
        en: 'T-shaped contributors serve as vital bridges, spotting shared patterns and translating jargon without sacrificing technical rigor.',
        zh: 'T型人才充当着至关重要的桥梁，他们能敏锐识别共通规律、转译专业术语，同时又不失技术严谨性。',
        highlightWords: ['jargon', 'rigor']
      },
      {
        id: 's09_04_s4',
        en: 'A T-shaped profile never abandons the vertical stem; without at least one anchored area of genuine skill, cross-field curiosity collapses into surface-level chatter.',
        zh: 'T型能力结构从不放弃那根竖线；如果缺乏至少一个扎实过硬的专业支点，跨领域的好奇心就会沦为浮于表面的空谈。',
        highlightWords: ['abandon', 'collapse']
      },
      {
        id: 's09_04_s5',
        en: 'What changes is the mindset toward the rest of the map—viewing statistics, clear writing, or cultural literacy not as distractions from a major, but as multipliers that make one’s primary craft far more useful.',
        zh: '真正改变的是看待知识版图其余部分的心态——不再把统计学、清晰写作或文化素养视作主修专业的分心之物，而是视为能成倍放大核心本领价值的助推器。',
        highlightWords: ['literacy', 'multiplier']
      },
      {
        id: 's09_04_s6',
        en: 'In a rapidly shifting workplace, depth earns you a seat at the table, while breadth helps you shape what happens around it.',
        zh: '在瞬息万变的职场中，专业深度为你赢得入席的资格，而认知广度则帮助你推动并塑造席间的全局成果。',
        highlightWords: ['pillar', 'shift']
      }
    ],
    vocabNetwork: [
      {
        word: 'vertical',
        phonetic: '/ˈvɜːtɪkl/',
        textbookRef: '人教版选择性必修四 Unit 1 P6',
        polysemyAndPos: 'adj. 垂直的，纵向深耕的（反义 horizontal 水平的）。',
        wordFamily: 'vertical (adj./n.) → vertically (adv. 垂直地)',
        confusable: { pairs: 'vertical（垂直纵向） vs. horizontal（水平横向）', mnemonic: 'horizon 是地平线（横向），剩下 vertical 就是竖直纵向。' },
        synonyms: 'upright, perpendicular, deep-focused',
        antonyms: 'horizontal, flat, sideways',
        collocations: 'vertical stem / vertical expertise'
      },
      {
        word: 'mastery',
        phonetic: '/ˈmɑːstəri/',
        textbookRef: '人教版选择性必修四 Unit 5 P50',
        polysemyAndPos: 'n. 精通，熟练掌握，驾驭力（deep mastery in...）。',
        wordFamily: 'master (n./v. 掌握) → mastery (n. 精通)',
        confusable: { pairs: 'mastery（精通掌握） vs. mystery（谜团）', mnemonic: 'master 是大师，达到大师水平即为 mastery（精通）。' },
        synonyms: 'command, proficiency, expertise',
        antonyms: 'ignorance, incompetence',
        collocations: 'deep mastery in a discipline / gain mastery of'
      },
      {
        word: 'isolated',
        phonetic: '/ˈaɪsəleɪtɪd/',
        textbookRef: '人教版选择性必修二 Unit 1 P5',
        polysemyAndPos: 'adj. 孤立的，与外界隔绝的（isolated specialist）。',
        wordFamily: 'isolate (v. 隔离) → isolation (n. 孤立) → isolated (adj.)',
        confusable: { pairs: 'isolated（孤立的） vs. insulated（绝缘隔热的）', mnemonic: 'isle 意为小岛，像小岛一样孤悬在外 = isolated。' },
        synonyms: 'detached, solitary, separated',
        antonyms: 'connected, integrated, collaborative',
        collocations: 'isolated specialist / feel isolated'
      },
      {
        word: 'optimize',
        phonetic: '/ˈɒptɪmaɪz/',
        textbookRef: '人教版选择性必修二 Unit 2 P19',
        polysemyAndPos: 'v. 优化，使最有效/最理想（optimize lab metrics）。',
        wordFamily: 'optimum (adj./n. 最佳) → optimal (adj.) → optimize (v.)',
        confusable: { pairs: 'optimize（优化性能） vs. emphasize（强调）', mnemonic: 'opt- 最优 + -ize 使 = 使达到最优状态。' },
        synonyms: 'refine, enhance, maximize',
        antonyms: 'worsen, undermine',
        collocations: 'optimize efficiency / optimize performance'
      },
      {
        word: 'rigor',
        phonetic: '/ˈrɪɡə(r)/',
        textbookRef: '人教版选择性必修二 Unit 1 P8',
        polysemyAndPos: 'n. 严谨，严密性，严苛标准（technical rigor）。',
        wordFamily: 'rigor (n.) → rigorous (adj. 严谨缜密的) → rigorously (adv.)',
        confusable: { pairs: 'rigor（严谨性） vs. vigor（精力活力）', mnemonic: 'r 像标尺体现科学严谨（rigor），v 像胜利代表活力（vigor）。' },
        synonyms: 'precision, strictness, thoroughness',
        antonyms: 'carelessness, looseness',
        collocations: 'academic rigor / without sacrificing rigor'
      },
      {
        word: 'shallow',
        phonetic: '/ˈʃæləʊ/',
        textbookRef: '人教版选择性必修四 Unit 3 P31',
        polysemyAndPos: 'adj. 浅薄的，肤浅的；水浅的（shallow bowl / shallow chatter）。',
        wordFamily: 'shallow (adj.) → shallowly (adv.) → shallowness (n.)',
        confusable: { pairs: 'shallow（浅薄的） vs. narrow（狭窄的）', mnemonic: '水浅叫 shallow，巷子窄叫 narrow。' },
        synonyms: 'superficial, surface-level',
        antonyms: 'profound, deep, thorough',
        collocations: 'shallow understanding / shallow waters'
      },
      {
        word: 'collapse',
        phonetic: '/kəˈlæps/',
        textbookRef: '人教版必修三 Unit 4 P44',
        polysemyAndPos: 'v./n. 坍塌，崩溃，沦为（collapse into 空谈）。',
        wordFamily: 'collapse (v./n.) → collapsible (adj. 可折叠的)',
        confusable: { pairs: 'collapse（坍塌崩塌） vs. collide（碰撞冲突）', mnemonic: 'col-一起 + lapse滑落 = 一起滑塌（collapse）。' },
        synonyms: 'crumble, break down, fall apart',
        antonyms: 'endure, hold up, strengthen',
        collocations: 'collapse into chatter / economic collapse'
      },
      {
        word: 'deliberately',
        phonetic: '/dɪˈlɪbərətli/',
        textbookRef: '人教版选择性必修四 Unit 2 P16',
        polysemyAndPos: 'adv. 有意识地，刻意主动地；不慌不忙地。',
        wordFamily: 'deliberate (adj. 故意的；慎重的 / v. 商议) → deliberately (adv.)',
        confusable: { pairs: 'deliberately（有意识地/故意地） vs. desperately（拼命绝望地）', mnemonic: '经过深思（deliberate）后再行动 = 有意为之。' },
        synonyms: 'intentionally, purposefully, consciously',
        antonyms: 'accidentally, blindly',
        collocations: 'deliberately stretch / act deliberately'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_04_syn1',
        sentence: 'When every team member is an isolated “I-shaped” specialist, crucial insights get lost in translation: engineers optimize lab metrics that factory managers cannot afford, or policy writers draft rules divorced from technical reality.',
        zh: '当团队里的每个成员都是各自孤立的“I型”专才时，关键洞见就会在沟通转译中流失：工程师优化出工厂主管无力负担的实验室指标，或者政策起草者拟定出脱离技术现实的条文。',
        segments: [
          { text: 'When every team member is an isolated “I-shaped” specialist,', role: 'clause', label: 'When条件时间状语从句' },
          { text: 'crucial insights get lost in translation:', role: 'trunk', label: '主句核心主干（get+过去分词表状态变化）' },
          { text: 'engineers optimize lab metrics that factory managers cannot afford,', role: 'clause', label: '冒号例证1（含that定语从句）' },
          { text: 'or policy writers draft rules divorced from technical reality.', role: 'modifier', label: '冒号例证2（含divorced过去分词定语）' }
        ],
        trunkSummary: 'crucial insights get lost in translation',
        modifierSummary: '冒号后给出两个平行反例，分别嵌套定语从句 that... 与过去分词短语 divorced from...',
        gaokaoGrammarPoint: 'get + 过去分词系表结构与过去分词后置定语 divorced from',
        miniDrill: {
          prompt: '判断 divorced from technical reality 在分句中修饰哪一个名词。',
          answer: '修饰前面的 rules（脱离技术现实的条文），相当于定语从句 which are divorced from technical reality。',
          tip: 'be divorced from 在议论文中常表示“脱离……、与……脱节”。'
        }
      },
      {
        id: 's09_04_syn2',
        sentence: 'What changes is the mindset toward the rest of the map—viewing statistics, clear writing, or cultural literacy not as distractions from a major, but as multipliers that make one’s primary craft far more useful.',
        zh: '真正改变的是看待知识版图其余部分的心态——不再把统计学、清晰写作或文化素养视作主修专业的分心之物，而是视为能成倍放大核心本领价值的助推器。',
        segments: [
          { text: 'What changes', role: 'clause', label: 'What引导主语从句' },
          { text: 'is the mindset toward the rest of the map—', role: 'trunk', label: '核心系表主干' },
          { text: 'viewing statistics, clear writing, or cultural literacy not as distractions from a major, but as multipliers', role: 'modifier', label: '动名词短语作mindset同位解释（含not...but...）' },
          { text: 'that make one’s primary craft far more useful.', role: 'clause', label: 'that引导定语从句修饰multipliers' }
        ],
        trunkSummary: 'What changes is the mindset',
        modifierSummary: '主语从句 + 破折号动名词同位语 + not as... but as... 对比框架 + 定语从句',
        gaokaoGrammarPoint: 'What 主语从句与 not... but... 并列结构在议论文点题中的应用',
        miniDrill: {
          prompt: '提炼作者通过 not as... but as... 表达的核心态度转变。',
          answer: '把跨学科通用素养（统计、写作、人文素养）从“主业的干扰项”重新定义为“主业价值的倍增器”。',
          tip: '阅读D篇中“not A, but B”句型几乎必考态度判定或作者核心观点题。'
        }
      }
    ],
    questions: [
      {
        qNo: '32',
        score: 2.5,
        typeTag: '细节概念题',
        stem: 'What does the horizontal bar of the letter “T” symbolize in a T-shaped learner?',
        options: [
          'A. Early specialization in a single high-paying major.',
          'B. Broad competence to communicate and work across fields.',
          'C. The ability to manage factory finances independently.',
          'D. Strictly academic training without practical experience.'
        ],
        answer: 'B',
        evidenceQuote: 'while its horizontal crossbar stands for the broad ability to understand, question, and collaborate across neighboring fields.',
        paraphraseMap: 'horizontal bar 对应 horizontal crossbar；Broad competence to communicate and work across fields 对应 broad ability to understand, question, and collaborate across neighboring fields。',
        distractors: 'A项描述的是“竖线”而非“横杠”；C项将第二段“工厂主管无力负担”的例子歪曲成财务管理能力；D项“纯学术无实践”与全文倡导的协作实践相反。',
        analysis: '第一段末句明确解释，字母T的“横杠”代表跨相邻领域的理解、质疑与协作能力，故选B。'
      },
      {
        qNo: '33',
        score: 2.5,
        typeTag: '因果推理题',
        stem: 'Why do teams made up solely of “I-shaped” specialists often run into trouble?',
        options: [
          'A. They lack interest in deep technical research.',
          'B. They compete fiercely over lab equipment.',
          'C. They struggle to connect knowledge across different domains.',
          'D. They spend too much time rewriting policy documents.'
        ],
        answer: 'C',
        evidenceQuote: 'When every team member is an isolated “I-shaped” specialist, crucial insights get lost in translation... T-shaped contributors serve as vital bridges...',
        paraphraseMap: 'struggle to connect knowledge across different domains 对应 isolated 与 crucial insights get lost in translation。',
        distractors: 'A项专才并不缺深耕研究兴趣，恰恰相反；B项“争抢实验设备”未提及；D项歪曲了 policy writers draft rules 的原意。',
        analysis: '第二段指出，当团队成员全都是彼此孤立的“I型”专才时，关键洞见会在转译中流失，无法打通工程、成本与政策之间的壁垒，即难以跨领域衔接知识，故选C。'
      },
      {
        qNo: '34',
        score: 2.5,
        typeTag: '段落细节题',
        stem: 'What caution does the author raise in Paragraph 3?',
        options: [
          'A. Broad learning cannot make up for lacking one solid core skill.',
          'B. Statistics and writing courses take too much time away from majors.',
          'C. Modern labs no longer value specialists in traditional chemistry.',
          'D. Young learners should avoid reading buzzwords in unfamiliar subjects.'
        ],
        answer: 'A',
        evidenceQuote: 'A T-shaped profile never abandons the vertical stem; without at least one anchored area of genuine skill, cross-field curiosity collapses into surface-level chatter.',
        paraphraseMap: 'Broad learning cannot make up for lacking one solid core skill 对应 without at least one anchored area of genuine skill, cross-field curiosity collapses into surface-level chatter。',
        distractors: 'B项正好与作者把统计、写作视作 multipliers（倍增器）的观点相反；C项文中未否定传统化学专才；D项批评的是只学时髦词不深耕，而非禁止了解陌生领域。',
        analysis: '第三段作者回应批评者时提醒：T型人才绝不能抛弃那根竖线，如果没有至少一项扎实过硬的核心技能，泛泛的好奇只会沦为肤浅空谈，故选A。'
      },
      {
        qNo: '35',
        score: 2.5,
        typeTag: '主旨标题题',
        stem: 'Which of the following is the best title for the passage?',
        options: [
          'A. Why Narrow Majors Are Disappearing Fast',
          'B. How to Replace Specialists With Generalists',
          'C. The Quiet Strength of T-Shaped Learners',
          'D. Choosing Between Ethics and Data Science'
        ],
        answer: 'C',
        evidenceQuote: 'Today, however, many universities and research labs are championing a different model: the “T-shaped” learner... depth earns you a seat at the table, while breadth helps you shape what happens around it.',
        paraphraseMap: '全文围绕 T-shaped learners 的内涵、桥梁价值、核心前提与学生成长路径展开，C项全面贴合。',
        distractors: 'A项“窄专业正在快速消失”夸大事实，文章仍强调竖线深度；B项“用通才取代专才”违背“并肩协作与扎根专长”本意；D项将末段两个并列建议歪曲成二选一。',
        analysis: '本文系统阐述了“T型学习者”兼顾单科深度与跨界广度的优势，以及对青年学业规划的启示，C项精准概括全文主旨，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 终身学习思辨迁移 1',
        source: '在迅速变化的世界里，把专业深度与跨学科视野结合起来能让我们更具适应力。',
        reference: 'In a fast-changing world, combining deep expertise with cross-field horizons makes us more adaptable.',
        keyPoints: [
          { label: '把……结合起来', patterns: ['combining', 'with'] },
          { label: '视野与适应力', patterns: ['horizons', 'adaptable'] }
        ]
      },
      {
        directionLabel: '汉译英 · 终身学习思辨迁移 2',
        source: '通才素养并非取代专长，而是将理论与不同领域实践连接起来的桥梁。',
        reference: 'Broad literacy does not replace specialization; instead, it serves as a bridge connecting theory with diverse practice.',
        keyPoints: [
          { label: '并非……而是……', patterns: ['does not replace', 'instead'] },
          { label: '桥梁与连接', patterns: ['bridge', 'connecting'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 05: Seven-Choose-Five (family_emotion)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_05',
    sectionKey: 'seven_choose_five',
    topicKey: 'family_emotion',
    title: '让家庭晚餐温暖且远离屏幕的四个习惯（2024湖北名校联考一 七选五）',
    stem_text: `根据短文内容，从短文后的选项中选出能填入空白处的最佳选项。选项中有两项为多余选项。

Four Habits That Keep Family Dinners Warm and Device-Free

With busy evening schedules, sports practices, and endless phone alerts, sitting down together for a calm family dinner can feel harder than ever. Yet researchers consistently find that shared meals remain one of the simplest ways to protect teenagers’ emotional well-being. ___36___ Here are four gentle habits that turn rushed dinners into genuine daily check-ins.

• Set up a welcoming “charging basket” by the dining room door.
Asking everyone to silence notifications only works when phones are out of sight. Place a small wooden basket on a hallway shelf and let every family member—parents included—drop their device inside before washing up. ___37___ When adults follow the rule first, teenagers see respect rather than a one-sided punishment.

• Trade vague questions for specific sparks.
“How was school today?” almost always earns a flat “Fine.” Instead, try concrete prompts that invite real stories without feeling like an inspection. ___38___ Sharing a minor mistake you made at work or a funny moment on the bus also lowers everyone’s guard and invites honest replies.

• Rotate low-pressure roles in the kitchen.
Dinner feels warmer when everyone helps create it rather than waiting to be served. Even ten minutes of tossing a salad, setting bowls, or pouring tea builds quiet teamwork. ___39___ Working side by side at the counter often sparks relaxed side-conversations that rarely happen across a formal table.

• Keep lecture topics for another hour.
___40___ When mealtime turns into a courtroom about test scores or messy bedrooms, family members naturally rush through their plates to escape. Save sensitive corrections for a calm walk later, and let the dinner table remain a safe harbor where listening comes first.

A. Ask what surprised someone today or what small thing made them laugh.
B. Cooking elaborate three-course meals every night is unnecessary for busy households.
C. The key lies not in fancy menus, but in small routines that remove distractions.
D. Teens are more likely to try unfamiliar vegetables if they helped wash them.
E. Most importantly, parents cannot expect teens to unplug while checking work messages themselves.
F. Nobody enjoys swallowing warm soup while being reminded of an overdue assignment.
G. Plus, shared chores prevent one family member from feeling tired and resentful afterward.`,
    optionsPool: [
      'A. Ask what surprised someone today or what small thing made them laugh.',
      'B. Cooking elaborate three-course meals every night is unnecessary for busy households.',
      'C. The key lies not in fancy menus, but in small routines that remove distractions.',
      'D. Teens are more likely to try unfamiliar vegetables if they helped wash them.',
      'E. Most importantly, parents cannot expect teens to unplug while checking work messages themselves.',
      'F. Nobody enjoys swallowing warm soup while being reminded of an overdue assignment.',
      'G. Plus, shared chores prevent one family member from feeling tired and resentful afterward.'
    ],
    sentences: [
      {
        id: 's09_05_s1',
        en: 'Yet researchers consistently find that shared meals remain one of the simplest ways to protect teenagers’ emotional well-being.',
        zh: '然而研究者一致发现，一家人共进晚餐依然是守护青少年心理健康最简单的方式之一。',
        highlightWords: ['consistently', 'well-being']
      },
      {
        id: 's09_05_s2',
        en: 'Place a small wooden basket on a hallway shelf and let every family member—parents included—drop their device inside before washing up.',
        zh: '在走廊架子上放一个小木篮，让每位家庭成员——包括父母在内——在洗手吃饭前把手机放进去。',
        highlightWords: ['device', 'shelf']
      },
      {
        id: 's09_05_s3',
        en: 'When adults follow the rule first, teenagers see respect rather than a one-sided punishment.',
        zh: '当大人们率先遵守这项规则时，青少年感受到的是平等尊重，而不是单方面的惩罚。',
        highlightWords: ['one-sided', 'punishment']
      },
      {
        id: 's09_05_s4',
        en: 'Sharing a minor mistake you made at work or a funny moment on the bus also lowers everyone’s guard and invites honest replies.',
        zh: '分享你在工作中出的一点小差错或公交车上遇到的趣事，也能让大家卸下防备、敞开心扉交流。',
        highlightWords: ['lower one’s guard', 'minor']
      },
      {
        id: 's09_05_s5',
        en: 'Working side by side at the counter often sparks relaxed side-conversations that rarely happen across a formal table.',
        zh: '在厨台边并肩忙碌往往能引出轻松惬意的闲聊，这种交流在严肃正式的餐桌对面很难发生。',
        highlightWords: ['spark', 'formal']
      },
      {
        id: 's09_05_s6',
        en: 'Save sensitive corrections for a calm walk later, and let the dinner table remain a safe harbor where listening comes first.',
        zh: '把敏感的管教话题留到饭后散步时心平气和地谈，让餐桌始终成为一座倾听优先的安全港湾。',
        highlightWords: ['sensitive', 'harbor']
      }
    ],
    vocabNetwork: [
      {
        word: 'distraction',
        phonetic: '/dɪˈstrækʃn/',
        textbookRef: '人教版选择性必修二 Unit 2 P17',
        polysemyAndPos: 'n. 分心之物，使人走神的干扰（remove distractions 消除干扰）。',
        wordFamily: 'distract (v. 分散注意力) → distracted (adj. 分心的) → distraction (n.)',
        confusable: { pairs: 'distraction（使分心的事物） vs. attraction（吸引力/景点）', mnemonic: 'dis-把注意力拉散（distract），at-往一处拉（attract）。' },
        synonyms: 'interruption, disturbance',
        antonyms: 'focus, concentration',
        collocations: 'remove distractions / without digital distractions'
      },
      {
        word: 'vague',
        phonetic: '/veɪɡ/',
        textbookRef: '人教版选择性必修四 Unit 4 P41',
        polysemyAndPos: 'adj. 含糊的，笼统不具体的（vague questions 宽泛提问）。',
        wordFamily: 'vague (adj.) → vaguely (adv. 隐约地) → vagueness (n.)',
        confusable: { pairs: 'vague（含糊笼统的） vs. value（价值）', mnemonic: '答案说得摸棱两可（vague），不如具体问题（concrete）明确。' },
        synonyms: 'unclear, broad, general',
        antonyms: 'specific, concrete, precise',
        collocations: 'vague questions / a vague memory'
      },
      {
        word: 'inspection',
        phonetic: '/ɪnˈspekʃn/',
        textbookRef: '人教版选择性必修三 Unit 3 P30',
        polysemyAndPos: 'n. 盘问，审视，检查（feeling like an inspection 像被盘查）。',
        wordFamily: 'inspect (v. 检查/视察) → inspection (n.) → inspector (n.)',
        confusable: { pairs: 'inspection（检查盘问） vs. expectation（期待）', mnemonic: 'in-向内 + spect看 = 往里仔细查看（检查）。' },
        synonyms: 'interrogation, check, examination',
        antonyms: 'casual chat',
        collocations: 'feel like an inspection / safety inspection'
      },
      {
        word: 'unplug',
        phonetic: '/ˌʌnˈplʌɡ/',
        textbookRef: '人教版必修二 Unit 3 P29',
        polysemyAndPos: 'v. 拔掉插头；暂时远离电子屏幕离线休息。',
        wordFamily: 'plug (n. 插头 v. 插上) → unplug (v. 拔下/离线)',
        confusable: { pairs: 'unplug（拔掉电源/离线） vs. upload（上传）', mnemonic: 'un-去掉 + plug插头 = 断开电子设备连接。' },
        synonyms: 'disconnect, log off, step away from screens',
        antonyms: 'plug in, stay glued to screens',
        collocations: 'unplug for an hour / unplug from work'
      },
      {
        word: 'rotate',
        phonetic: '/rəʊˈteɪt/',
        textbookRef: '人教版选择性必修一 Unit 5 P54',
        polysemyAndPos: 'v. 轮流担任，轮换（rotate roles）；旋转，轮作。',
        wordFamily: 'rotate (v.) → rotation (n. 轮流；自转) → rotating (adj.)',
        confusable: { pairs: 'rotate（轮流/旋转） vs. relate（关联）', mnemonic: '车轮一圈圈转叫 rotate，家务轮流干也用 rotate。' },
        synonyms: 'take turns, alternate, switch',
        antonyms: 'monopolize, fix',
        collocations: 'rotate kitchen roles / crop rotation'
      },
      {
        word: 'resentful',
        phonetic: '/rɪˈzentfl/',
        textbookRef: '人教版选择性必修一 Unit 4 P42',
        polysemyAndPos: 'adj. 感到委屈怨恨的，心怀不满的。',
        wordFamily: 'resent (v. 怨恨不满) → resentful (adj.) → resentment (n.)',
        confusable: { pairs: 'resentful（心怀怨气的） vs. respectful（恭敬的）', mnemonic: 're-反复 + sent感觉 = 反复憋闷不平即为“怨恨”。' },
        synonyms: 'bitter, annoyed, dissatisfied',
        antonyms: 'grateful, cheerful, willing',
        collocations: 'feel resentful / resentful silence'
      },
      {
        word: 'overdue',
        phonetic: '/ˌəʊvəˈdjuː/',
        textbookRef: '人教版必修三 Unit 5 P55',
        polysemyAndPos: 'adj. 逾期的，早该完成的（overdue assignment 逾期作业）。',
        wordFamily: 'over (超过) + due (到期的) → overdue (adj.)',
        confusable: { pairs: 'overdue（逾期未交的） vs. overlook（忽视/俯瞰）', mnemonic: '超过了（over）规定到期日（due）= 逾期未交。' },
        synonyms: 'late, delayed, behind schedule',
        antonyms: 'punctual, on time',
        collocations: 'an overdue assignment / long overdue'
      },
      {
        word: 'harbor',
        phonetic: '/ˈhɑːbə(r)/',
        textbookRef: '人教版必修三 Unit 3 P28',
        polysemyAndPos: 'n. 港湾，避风港（a safe harbor）；v. 心怀（怨恨/希望）。',
        wordFamily: 'harbor (n./v.)',
        confusable: { pairs: 'harbor（港湾/心怀） vs. labor（劳动）', mnemonic: '船进 harbor（海港）避风，家人回餐桌避开压力。' },
        synonyms: 'haven, shelter, refuge',
        antonyms: 'battlefield, courtroom',
        collocations: 'remain a safe harbor / harbor warm memories'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_05_syn1',
        sentence: 'Working side by side at the counter often sparks relaxed side-conversations that rarely happen across a formal table.',
        zh: '在厨台边并肩忙碌往往能引出轻松惬意的闲聊，这种交流在严肃正式的餐桌对面很难发生。',
        segments: [
          { text: 'Working side by side at the counter', role: 'modifier', label: '动名词短语作主语' },
          { text: 'often sparks relaxed side-conversations', role: 'trunk', label: '核心谓语与宾语' },
          { text: 'that rarely happen across a formal table.', role: 'clause', label: 'that引导定语从句修饰side-conversations' }
        ],
        trunkSummary: 'Working side by side sparks side-conversations',
        modifierSummary: '动名词作主语概括“共同备餐”行为；that 定语从句对比“厨台旁”与“正餐桌”气氛差异',
        gaokaoGrammarPoint: '动名词短语作主语及定语从句中的单复数一致',
        miniDrill: {
          prompt: '解释谓语 sparks 为何用第三人称单数，而定语从句中 happen 用复数原形。',
          answer: 'sparks 的主语是动名词短语 Working side by side（视为单数）；happen 的先行词是复数名词 side-conversations。',
          tip: '主语看核心动名词（单数），定语从句看紧邻的先行词（复数）。'
        }
      },
      {
        id: 's09_05_syn2',
        sentence: 'Save sensitive corrections for a calm walk later, and let the dinner table remain a safe harbor where listening comes first.',
        zh: '把敏感的管教话题留到饭后散步时心平气和地谈，让餐桌始终成为一座倾听优先的安全港湾。',
        segments: [
          { text: 'Save sensitive corrections for a calm walk later,', role: 'trunk', label: '祈使句1（建议延后严肃沟通）' },
          { text: 'and let the dinner table remain a safe harbor', role: 'trunk', label: '祈使句2（并列建议）' },
          { text: 'where listening comes first.', role: 'clause', label: 'where引导地点抽象定语从句' }
        ],
        trunkSummary: 'Save corrections for later, and let the table remain a safe harbor',
        modifierSummary: '两个祈使句用 and 并列给出正面做法；where 修饰抽象地点名词 safe harbor',
        gaokaoGrammarPoint: 'where 引导抽象地点（harbor）定语从句',
        miniDrill: {
          prompt: '能否把 where 替换为 which？为什么？',
          answer: '不能直接换为 which，因为从句 listening comes first 主谓结构完整，缺的是地点状语“在港湾里”，故必须用关系副词 where（或 in which）。',
          tip: '遇到 harbor, atmosphere, stage, situation 等抽象地点词，先查从句是否完整，完整则用 where。'
        }
      }
    ],
    questions: [
      {
        qNo: '36',
        score: 2.5,
        typeTag: '段尾承接句',
        stem: '第36空逻辑定位',
        answer: 'C',
        evidenceQuote: 'Yet researchers consistently find that shared meals remain one of the simplest ways to protect teenagers’ emotional well-being. [36] Here are four gentle habits...',
        paraphraseMap: 'C项 The key lies not in fancy menus, but in small routines that remove distractions 承接“重要价值”，用 small routines 引出下句 four gentle habits。',
        distractors: 'B项虽提到三道菜大餐，但未能点明下文“排除手机干扰、沟通习惯”的总领核心。',
        analysis: '空前指出共进晚餐对青少年情绪健康意义重大，空后引出“四个温和的小习惯”。C项“关键不在于精致菜谱，而在于消除分心干扰的小习惯”既承接上句，又以 small routines 精准开启下文四条习惯，故选C。'
      },
      {
        qNo: '37',
        score: 2.5,
        typeTag: '段中照应句',
        stem: '第37空逻辑定位',
        answer: 'E',
        evidenceQuote: 'let every family member—parents included—drop their device inside... [37] When adults follow the rule first, teenagers see respect rather than a one-sided punishment.',
        paraphraseMap: 'E项 parents cannot expect teens to unplug while checking work messages themselves 与前文 parents included 和后文 When adults follow the rule first 形成严密复现链。',
        distractors: 'G项讨论分担家务，属于第三条习惯，与手机收纳篮无关。',
        analysis: '空前提到“包括父母在内都要把设备放进篮子”，空后紧接着说“当大人先守规矩时，孩子看到的是尊重”。E项强调“父母不能自己刷工作消息却指望孩子离线”，完美衔接父母以身作则的逻辑，故选E。'
      },
      {
        qNo: '38',
        score: 2.5,
        typeTag: '例证细节句',
        stem: '第38空逻辑定位',
        answer: 'A',
        evidenceQuote: 'Instead, try concrete prompts that invite real stories without feeling like an inspection. [38] Sharing a minor mistake you made at work... also lowers everyone’s guard...',
        paraphraseMap: 'A项 Ask what surprised someone today or what small thing made them laugh 是对 concrete prompts 的具体举例，且与后句 also 构成并列建议。',
        distractors: 'F项涉及批评逾期作业，应放在第四条习惯（避开说教）中。',
        analysis: '空前建议用具体而不像盘问的话题打开话匣子，空后用 also 引出另一招“分享工作小糗事”。A项给出具体可问的小问题举例（今天什么让你惊讶或发笑），正好承接 concrete prompts 并呼应 also，故选A。'
      },
      {
        qNo: '39',
        score: 2.5,
        typeTag: '递进因果句',
        stem: '第39空逻辑定位',
        answer: 'G',
        evidenceQuote: 'Even ten minutes of tossing a salad, setting bowls, or pouring tea builds quiet teamwork. [39] Working side by side at the counter often sparks relaxed side-conversations...',
        paraphraseMap: 'G项 Plus, shared chores prevent one family member from feeling tired and resentful afterward 用 Plus 递进补充共同备餐（shared chores）的另一好处。',
        distractors: 'D项“孩子帮着洗菜会更愿意尝陌生蔬菜”偏离“温暖对话与家庭氛围”主线。',
        analysis: '本段围绕“轮流承担轻松厨房分工”展开，空前讲十分钟摆碗倒茶能培养团队默契，G项以 Plus 递进说明分担家务还能避免某位家人事后劳累埋怨，逻辑连贯自然，故选G。'
      },
      {
        qNo: '40',
        score: 2.5,
        typeTag: '段首总起句',
        stem: '第40空逻辑定位',
        answer: 'F',
        evidenceQuote: 'Keep lecture topics for another hour. [40] When mealtime turns into a courtroom about test scores or messy bedrooms, family members naturally rush through their plates to escape.',
        paraphraseMap: 'F项 Nobody enjoys swallowing warm soup while being reminded of an overdue assignment 形象衔接小标题 lecture topics 与下句 courtroom 场景。',
        distractors: 'B项“每晚做丰盛三道菜没必要”与“避免餐桌说教”段落主题毫无关联。',
        analysis: '本段小标题建议“把说教话题留到别的时间”，空后描写如果餐桌变成追问分数或房间杂乱的法庭，家人就会草草扒饭逃离。F项“没人喜欢一边喝热汤一边被提醒有作业没交”承上启下，生动贴切，故选F。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 家庭沟通迁移 1',
        source: '放下手机并认真倾听家人的日常小事，能够逐渐拉近彼此的心灵距离。',
        reference: 'Putting down our phones and listening attentively to family members’ daily stories can gradually bring hearts closer.',
        keyPoints: [
          { label: '动名词并列作主语', patterns: ['putting down', 'listening'] },
          { label: '拉近距离', patterns: ['bring', 'closer'] }
        ]
      },
      {
        directionLabel: '汉译英 · 家庭沟通迁移 2',
        source: '与其把晚餐时间变成盘问成绩的场合，不如让餐桌成为温暖安全的港湾。',
        reference: 'Rather than turning dinnertime into an inspection of grades, we should let the table serve as a warm and safe harbor.',
        keyPoints: [
          { label: 'rather than 结构', patterns: ['rather than', 'turning'] },
          { label: '安全港湾', patterns: ['safe harbor'] }
        ]
      }
    ]
  }
];

// Append Set 09 passages 06..09
SET_09_PASSAGES.push(
  // =========================================================================
  // Set 09 - 06: Cloze (tech_innovation)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_06',
    sectionKey: 'cloze',
    topicKey: 'tech_innovation',
    title: '高中生用3D打印打造轻量化义肢手掌（2024湖北名校联考一 完形填空）',
    stem_text: `阅读下面短文，从每题所给的A、B、C、D四个选项中选出可以填入空白处的最佳选项。

When seven-year-old Duoduo visited our high school robotics lab with his mother, he kept his right sleeve pulled tightly over his wrist. Born without fingers on that hand, he loved painting but ___41___ to steady a water cup while switching brushes. Commercial electric prosthetics cost tens of thousands of yuan and quickly grew too ___42___ for a fast-growing child.

“Could our 3D printers help?” asked club captain Xu Ming after they left. We spent that evening studying open-source mechanical ___43___ online. Unlike battery-powered models, a body-powered hand uses nylon fishing cords attached to a wrist cuff: bending the wrist gently ___44___ the fingers closed.

Our first printed prototype looked ___45___ in bright blue plastic, yet failed within minutes. The finger joints snapped under pressure, and the palm weighed too much for Duoduo’s slim forearm. Instead of feeling ___46___, we measured every gram on a kitchen scale and ___47___ the solid wrist shell into a honeycomb lattice that cut weight by half.

Two weeks later came the second trial. When Duoduo slipped his arm into the padded cuff and flexed his wrist, the plastic fingers ___48___ smoothly around a plastic cup—only for the cup to slide straight ___49___ the slick fingertips. Watching him bite his lip in quiet disappointment made us realize engineering is never just about ___50___ numbers on a screen.

Back at the workbench, teammate Lin Yue noticed bicycle inner-tube patches sitting beside a toolbox. We glued thin textured rubber strips onto each fingertip to create real ___51___. During the third fitting, Duoduo picked up a juice box without crushing it, then carefully ___52___ a thick watercolor brush.

His eyes lit up as he painted a bright green frog across a blank sheet—___53___ the paper firmly with his new blue-and-black fingers while his left hand guided the strokes. His mother turned away to wipe a tear, and our lab burst into ___54___. That afternoon taught us that true ___55___ is measured not by how complex a machine looks, but by whose daily life it quietly lifts.

41. A. pretended   B. struggled   C. agreed      D. refused
42. A. small       B. noisy       C. bright      D. sharp
43. A. repairs     B. schedules   C. designs     D. permits
44. A. pushes      B. pulls       C. drops       D. shakes
45. A. impressive  B. fragile     C. ordinary    D. outdated
46. A. amused      B. defeated    C. relieved    D. puzzled
47. A. hid         B. folded      C. redesigned  D. packed
48. A. curled      B. pointed     C. stretched   D. waved
49. A. beyond      B. onto        C. through     D. behind
50. A. copying     B. hiding      C. chasing     D. deleting
51. A. balance     B. friction    C. warmth      D. speed
52. A. dropped     B. broke       C. borrowed    D. grasped
53. A. steadying   B. tearing     C. folding     D. covering
54. A. laughter    B. argument    C. cheers      D. silence
55. A. wealth      B. innovation  C. patience    D. courage`,
    sentences: [
      {
        id: 's09_06_s1',
        en: 'Born without fingers on that hand, he loved painting but struggled to steady a water cup while switching brushes.',
        zh: '由于天生那只手没有手指，他虽然喜爱画画，却很难在换笔时稳住水杯。',
        highlightWords: ['steady', 'struggle']
      },
      {
        id: 's09_06_s2',
        en: 'Unlike battery-powered models, a body-powered hand uses nylon fishing cords attached to a wrist cuff: bending the wrist gently pulls the fingers closed.',
        zh: '与依赖电池驱动的款式不同，体动式义肢借助系在腕托上的尼龙鱼线：轻轻弯曲手腕就能拉动手指合拢。',
        highlightWords: ['attach', 'bend']
      },
      {
        id: 's09_06_s3',
        en: 'Instead of feeling defeated, we measured every gram on a kitchen scale and redesigned the solid wrist shell into a honeycomb lattice that cut weight by half.',
        zh: '我们没有感到灰心挫败，而是用厨房秤精准称量每一克重量，并将实心腕壳重新设计成蜂窝格栅结构，使重量减轻了一半。',
        highlightWords: ['defeated', 'redesign']
      },
      {
        id: 's09_06_s4',
        en: 'Watching him bite his lip in quiet disappointment made us realize engineering is never just about chasing numbers on a screen.',
        zh: '看着他失望地默默咬住嘴唇，我们意识到工程设计绝不仅仅是追逐屏幕上的参数指标。',
        highlightWords: ['disappointment', 'chase']
      },
      {
        id: 's09_06_s5',
        en: 'We glued thin textured rubber strips onto each fingertip to create real friction.',
        zh: '我们在每根指尖上粘上带纹理的薄橡胶条，以产生实实在在的摩擦力。',
        highlightWords: ['textured', 'friction']
      },
      {
        id: 's09_06_s6',
        en: 'His eyes lit up as he painted a bright green frog across a blank sheet—steadying the paper firmly with his new blue-and-black fingers while his left hand guided the strokes.',
        zh: '他在白纸上画出一只鲜绿色青蛙时双眼瞬间亮了起来——他用蓝黑相间的新手指牢牢按稳画纸，左手稳稳运笔勾勒。',
        highlightWords: ['firmly', 'stroke']
      },
      {
        id: 's09_06_s7',
        en: 'That afternoon taught us that true innovation is measured not by how complex a machine looks, but by whose daily life it quietly lifts.',
        zh: '那天下午让我们明白，真正的创新衡量的不是机器外观有多复杂，而是它悄然托起了谁的日常生活。',
        highlightWords: ['innovation', 'complex']
      }
    ],
    vocabNetwork: [
      {
        word: 'prosthetic',
        phonetic: '/prɒsˈθetɪk/',
        textbookRef: '人教版选择性必修一 Unit 2 P18',
        polysemyAndPos: 'adj. 假体的，义肢的；n. 义肢（prosthetic hand 义肢手掌）。',
        wordFamily: 'prosthesis (n. 义肢) → prosthetic (adj./n.)',
        confusable: { pairs: 'prosthetic（人工义肢的） vs. protective（保护性的）', mnemonic: '记住义肢科技常考词 prosthetic，搭配 limb/hand。' },
        synonyms: 'artificial, bionic',
        antonyms: 'natural, biological',
        collocations: 'electric prosthetics / 3D-printed prosthetic hand'
      },
      {
        word: 'prototype',
        phonetic: '/ˈprəʊtətaɪp/',
        textbookRef: '人教版选择性必修二 Unit 1 P7',
        polysemyAndPos: 'n. 原型，样品，初版模型（first printed prototype）。',
        wordFamily: 'proto- (最初) + type (类型) → prototype (n.)',
        confusable: { pairs: 'prototype（初始原型） vs. stereotype（刻板印象）', mnemonic: 'proto- 表“第一/原始”，第一台样机就是 prototype。' },
        synonyms: 'model, sample, trial version',
        antonyms: 'final product, mass-produced item',
        collocations: 'build a prototype / test a new prototype'
      },
      {
        word: 'snap',
        phonetic: '/snæp/',
        textbookRef: '人教版必修三 Unit 5 P56',
        polysemyAndPos: 'v. 啪地折断；厉声说；快速抓拍（finger joints snapped）。',
        wordFamily: 'snap (v./n.) → snappy (adj. 干脆利落的)',
        confusable: { pairs: 'snap（折断/卡扣声） vs. slap（拍打）', mnemonic: '树枝或塑料关节“啪”地崩断就是 snap。' },
        synonyms: 'break, crack, fracture',
        antonyms: 'mend, hold firm',
        collocations: 'snap under pressure / snap a photo'
      },
      {
        word: 'lattice',
        phonetic: '/ˈlætɪs/',
        textbookRef: '人教版选择性必修三 Unit 1 P6',
        polysemyAndPos: 'n. 网格结构，格栅（honeycomb lattice 蜂窝格栅）。',
        wordFamily: 'lattice (n.) → latticed (adj. 格子状的)',
        confusable: { pairs: 'lattice（格栅网格） vs. lettuce（生菜）', mnemonic: '结构工程轻量化用 lattice，沙拉蔬菜是 lettuce。' },
        synonyms: 'grid, mesh, framework',
        antonyms: 'solid block',
        collocations: 'honeycomb lattice / cut weight by half'
      },
      {
        word: 'flex',
        phonetic: '/fleks/',
        textbookRef: '人教版选择性必修一 Unit 4 P39',
        polysemyAndPos: 'v. 弯曲（关节/肌肉），屈伸（flexed his wrist）。',
        wordFamily: 'flex (v.) → flexible (adj. 灵活柔韧的) → flexibility (n.)',
        confusable: { pairs: 'flex（弯曲关节） vs. fix（修理固定）', mnemonic: 'flexible（柔韧）的动词词根就是 flex（弯曲）。' },
        synonyms: 'bend, curl, stretch',
        antonyms: 'stiffen, lock',
        collocations: 'flex one’s wrist / flex muscles'
      },
      {
        word: 'friction',
        phonetic: '/ˈfrɪkʃn/',
        textbookRef: '人教版选择性必修二 Unit 1 P9',
        polysemyAndPos: 'n. 摩擦力；意见分歧摩擦（create real friction）。',
        wordFamily: 'friction (n.) → frictional (adj. 摩擦的) → frictionless (adj.)',
        confusable: { pairs: 'friction（摩擦力/矛盾） vs. fiction（小说虚构）', mnemonic: '比 fiction 多一个 r，像粗糙表面产生摩擦（friction）。' },
        synonyms: 'traction, grip, resistance',
        antonyms: 'smoothness, slipperiness',
        collocations: 'create friction / reduce friction'
      },
      {
        word: 'grasp',
        phonetic: '/ɡrɑːsp/',
        textbookRef: '人教版必修一 Unit 2 P26',
        polysemyAndPos: 'v. 抓牢，握住；彻底领会（grasped a brush）。',
        wordFamily: 'grasp (v./n.) → within one’s grasp (力所能及)',
        confusable: { pairs: 'grasp（紧握/领悟） vs. gasp（倒吸气/喘气）', mnemonic: '多一个 r 伸手紧紧抓牢（grasp），少 r 喘一口气（gasp）。' },
        synonyms: 'grip, hold, clutch',
        antonyms: 'release, drop, let go',
        collocations: 'grasp a brush / grasp the key point'
      },
      {
        word: 'crush',
        phonetic: '/krʌʃ/',
        textbookRef: '人教版必修一 Unit 4 P50',
        polysemyAndPos: 'v. 压扁，捏碎，摧毁（without crushing it）。',
        wordFamily: 'crush (v./n.) → crushing (adj. 毁灭性的)',
        confusable: { pairs: 'crush（压碎捏扁） vs. crash（撞车坠毁）', mnemonic: 'u 像杯子被用力捏扁（crush），a 像车撞毁（crash）。' },
        synonyms: 'squash, squeeze, smash',
        antonyms: 'protect, preserve',
        collocations: 'without crushing it / crush hopes'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_06_syn1',
        sentence: 'Instead of feeling defeated, we measured every gram on a kitchen scale and redesigned the solid wrist shell into a honeycomb lattice that cut weight by half.',
        zh: '我们没有感到灰心挫败，而是用厨房秤精准称量每一克重量，并将实心腕壳重新设计成蜂窝格栅结构，使重量减轻了一半。',
        segments: [
          { text: 'Instead of feeling defeated,', role: 'modifier', label: '介词短语作对比状语' },
          { text: 'we measured every gram on a kitchen scale and redesigned the solid wrist shell into a honeycomb lattice', role: 'trunk', label: '并列谓语核心主干' },
          { text: 'that cut weight by half.', role: 'clause', label: 'that引导定语从句修饰lattice' }
        ],
        trunkSummary: 'we measured every gram and redesigned the wrist shell into a lattice',
        modifierSummary: 'Instead of 引出积极态度转折；that 定语从句量化减重成效',
        gaokaoGrammarPoint: '过去分词作表语形容词 defeated 与介词 by 表幅度（by half）',
        miniDrill: {
          prompt: '解释 feeling defeated 中 defeated 的词性及 cut weight by half 中 by 的含义。',
          answer: 'defeated 为 -ed 形容词表“受挫的、灰心的”；by half 中介词 by 表示增减的净幅度“一半（50%）”。',
          tip: '注意区别 reduce by half（减少了50%）与 reduce to half（减少到50%）。'
        }
      },
      {
        id: 's09_06_syn2',
        sentence: 'That afternoon taught us that true innovation is measured not by how complex a machine looks, but by whose daily life it quietly lifts.',
        zh: '那天下午让我们明白，真正的创新衡量的不是机器外观有多复杂，而是它悄然托起了谁的日常生活。',
        segments: [
          { text: 'That afternoon taught us', role: 'trunk', label: '主句谓语与间接宾语' },
          { text: 'that true innovation is measured', role: 'clause', label: 'that引导直接宾语从句' },
          { text: 'not by how complex a machine looks,', role: 'clause', label: 'not by+how宾语从句（对比前项）' },
          { text: 'but by whose daily life it quietly lifts.', role: 'clause', label: 'but by+whose宾语从句（核心主旨）' }
        ],
        trunkSummary: 'That afternoon taught us that innovation is measured not by A, but by B',
        modifierSummary: '宾语从句内部嵌套由 not by... but by... 连接的两个介词宾语从句',
        gaokaoGrammarPoint: 'not by + 感叹语序从句 ... but by + 从句构成的哲学升华句型',
        miniDrill: {
          prompt: '判断 how complex a machine looks 的语序特征及 it 的指代对象。',
          answer: 'how + 形容词 + 主语 + 系动词为标准陈述语序（不可写成 how complex does...）；it 指代前文的 innovation / machine。',
          tip: '写应用文/记叙文升华段时，可模仿 not by how... but by whose/how... 打造高分金句。'
        }
      }
    ],
    questions: [
      { qNo: '41', score: 1, typeTag: '动词语境', stem: '第41空', options: ['A. pretended', 'B. struggled', 'C. agreed', 'D. refused'], answer: 'B', evidenceQuote: 'Born without fingers on that hand, he loved painting but ___41___ to steady a water cup', paraphraseMap: 'struggled to do 费力做某事', distractors: 'A假装、C同意、D拒绝均不符残缺手掌的困难。', analysis: '天生没有手指使朵朵在换画笔时“费力地（struggled）”去稳住水杯，but 构成转折，故选B。' },
      { qNo: '42', score: 1, typeTag: '形容词复现', stem: '第42空', options: ['A. small', 'B. noisy', 'C. bright', 'D. sharp'], answer: 'A', evidenceQuote: 'quickly grew too ___42___ for a fast-growing child', paraphraseMap: 'grow too small 很快变小不合身，与 fast-growing child 呼应', distractors: 'B吵闹、C明亮、D锋利均与儿童生长导致不合尺寸无关。', analysis: '孩子发育很快，高价商用电动义肢很快就会变得“太小（small）”而不再合身，故选A。' },
      { qNo: '43', score: 1, typeTag: '名词搭配', stem: '第43空', options: ['A. repairs', 'B. schedules', 'C. designs', 'D. permits'], answer: 'C', evidenceQuote: 'studying open-source mechanical ___43___ online', paraphraseMap: 'open-source mechanical designs 开源机械设计图纸', distractors: 'A维修、B日程、D许可证不与 open-source mechanical 搭配。', analysis: '社团成员当晚在网上查阅开源机械“设计（designs）”方案，故选C。' },
      { qNo: '44', score: 1, typeTag: '动词逻辑', stem: '第44空', options: ['A. pushes', 'B. pulls', 'C. drops', 'D. shakes'], answer: 'B', evidenceQuote: 'uses nylon fishing cords attached to a wrist cuff: bending the wrist gently ___44___ the fingers closed', paraphraseMap: '鱼线受腕部弯曲牵引而“拉（pulls）”合手指', distractors: 'A推、C掉落、D摇晃不符合鱼线牵引机械原理。', analysis: '尼龙鱼线只能靠拉力传递动作，弯腕时轻轻“拉动（pulls）”手指合拢，故选B。' },
      { qNo: '45', score: 1, typeTag: '形容词对比', stem: '第45空', options: ['A. impressive', 'B. fragile', 'C. ordinary', 'D. outdated'], answer: 'A', evidenceQuote: 'looked ___45___ in bright blue plastic, yet failed within minutes', paraphraseMap: 'yet 转折对比：外观“亮眼出众（impressive）”，实则几分钟就坏掉', distractors: 'B脆弱、C普通、D过时与 yet 后的失败无法构成让步反差。', analysis: '由 yet failed within minutes 可知前半句应肯定外观效果，bright blue plastic 让初版原型看起来“很酷/令人印象深刻（impressive）”，故选A。' },
      { qNo: '46', score: 1, typeTag: '情感形容词', stem: '第46空', options: ['A. amused', 'B. defeated', 'C. relieved', 'D. puzzled'], answer: 'B', evidenceQuote: 'Instead of feeling ___46___, we measured every gram... and redesigned', paraphraseMap: 'Instead of feeling defeated 没有感到挫败泄气', distractors: 'A被逗乐、C如释重负、D困惑均不符合失败后的负面情绪排除。', analysis: '首版原型关节断裂失败，但大家没有感到“受挫败（defeated）”，而是称重并改版，故选B。' },
      { qNo: '47', score: 1, typeTag: '动词构词复现', stem: '第47空', options: ['A. hid', 'B. folded', 'C. redesigned', 'D. packed'], answer: 'C', evidenceQuote: '___47___ the solid wrist shell into a honeycomb lattice', paraphraseMap: 'redesign A into B 把实心壳重新设计为蜂窝结构', distractors: 'A隐藏、B折叠、D打包无法把实心塑料改成蜂窝结构。', analysis: '为了减重，团队把实心腕壳“重新设计（redesigned）”成减重一半的蜂窝格栅，故选C。' },
      { qNo: '48', score: 1, typeTag: '动作细节动词', stem: '第48空', options: ['A. curled', 'B. pointed', 'C. stretched', 'D. waved'], answer: 'A', evidenceQuote: 'the plastic fingers ___48___ smoothly around a plastic cup', paraphraseMap: 'curled around a cup 顺滑弯曲环绕住水杯', distractors: 'B指向、C伸展、D挥动均不能包住杯身。', analysis: '弯腕拉动鱼线后，塑料手指顺滑地“弯曲合拢（curled）”包住水杯，故选A。' },
      { qNo: '49', score: 1, typeTag: '介词空间搭配', stem: '第49空', options: ['A. beyond', 'B. onto', 'C. through', 'D. behind'], answer: 'C', evidenceQuote: 'only for the cup to slide straight ___49___ the slick fingertips', paraphraseMap: 'slide straight through 从光滑指尖之间直接滑脱', distractors: 'A越过、B到……上面、D在……后面均不表示水杯从合握的手指间滑漏。', analysis: '指尖太滑导致水杯直接“穿过/滑脱（through）”合拢的手指掉下去，故选C。' },
      { qNo: '50', score: 1, typeTag: '动词动宾搭配', stem: '第50空', options: ['A. copying', 'B. hiding', 'C. chasing', 'D. deleting'], answer: 'C', evidenceQuote: 'engineering is never just about ___50___ numbers on a screen', paraphraseMap: 'chasing numbers 盲目追逐屏幕参数指标', distractors: 'A复制、B隐藏、D删除不符合工程设计反思语境。', analysis: '看到孩子失落让成员们反思：工程设计绝不仅是“追逐（chasing）”屏幕上的数字，故选C。' },
      { qNo: '51', score: 1, typeTag: '物理常识名词', stem: '第51空', options: ['A. balance', 'B. friction', 'C. warmth', 'D. speed'], answer: 'B', evidenceQuote: 'glued thin textured rubber strips onto each fingertip to create real ___51___', paraphraseMap: '带纹路橡胶条增加表面“摩擦力（friction）”以防滑落', distractors: 'A平衡、C温暖、D速度均非胶条防滑的物理作用。', analysis: '前文因指尖光滑导致水杯滑落，因此贴上带纹理橡胶条是为了产生“摩擦力（friction）”，故选B。' },
      { qNo: '52', score: 1, typeTag: '动作动词', stem: '第52空', options: ['A. dropped', 'B. broke', 'C. borrowed', 'D. grasped'], answer: 'D', evidenceQuote: 'picked up a juice box without crushing it, then carefully ___52___ a thick watercolor brush', paraphraseMap: 'grasped a brush 稳稳握住粗水彩笔', distractors: 'A掉落、B折断、C借来与成功测试抓握相反。', analysis: '先稳稳拿起果汁盒不捏扁，接着又小心“握住（grasped）”一根粗水彩笔，故选D。' },
      { qNo: '53', score: 1, typeTag: '首尾呼应动词', stem: '第53空', options: ['A. steadying', 'B. tearing', 'C. folding', 'D. covering'], answer: 'A', evidenceQuote: '___53___ the paper firmly with his new blue-and-black fingers', paraphraseMap: '呼应首段第41空前 struggled to steady a water cup，此处用 steadying the paper 完美闭环', distractors: 'B撕破、C折叠、D遮盖会破坏画画动作。', analysis: '与第一段“难以稳住物品”呼应，如今他用新义肢“稳稳按住（steadying）”画纸，右手压纸左手挥毫，故选A。' },
      { qNo: '54', score: 1, typeTag: '名词情景反应', stem: '第54空', options: ['A. laughter', 'B. argument', 'C. cheers', 'D. silence'], answer: 'C', evidenceQuote: 'His mother turned away to wipe a tear, and our lab burst into ___54___', paraphraseMap: 'burst into cheers 实验室爆发出一阵欢呼声', distractors: 'B争论、D沉默不符成功时刻；C“欢呼（cheers）”比 A“大笑”更契合实验攻关成功的感动氛围。', analysis: '母亲感动抹泪，实验室全体成员因攻关成功而“爆发出欢呼（cheers）”，故选C。' },
      { qNo: '55', score: 1, typeTag: '主题升华名词', stem: '第55空', options: ['A. wealth', 'B. innovation', 'C. patience', 'D. courage'], answer: 'B', evidenceQuote: 'true ___55___ is measured not by how complex a machine looks, but by whose daily life it quietly lifts', paraphraseMap: '扣题科技改造实践，点明真正的“创新（innovation）”服务于人', distractors: 'A财富、C耐心、D勇气偏离“机器复杂度与服务人类”的科技主题。', analysis: '末句升华全篇主旨：真正的“创新（innovation）”不在于机器多复杂，而在于它悄悄改善了谁的日常生活，故选B。' }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 科技创新温度迁移 1',
        source: '面对首次试用的失败，社团成员没有气馁，而是不断优化设计以减轻重量。',
        reference: 'Faced with the failure of the first trial, the club members did not feel defeated; instead, they kept optimizing the design to cut weight.',
        keyPoints: [
          { label: '过去分词面对失败', patterns: ['faced with', 'failure'] },
          { label: '优化减轻重量', patterns: ['optimizing', 'weight'] }
        ]
      },
      {
        directionLabel: '汉译英 · 科技创新温度迁移 2',
        source: '真正的科技创新应当带着善意服务人类，温暖普通人的日常。',
        reference: 'True technological innovation ought to serve humanity with kindness and brighten ordinary people’s daily lives.',
        keyPoints: [
          { label: '服务人类', patterns: ['serve humanity', 'innovation'] },
          { label: '日常点亮', patterns: ['ordinary', 'daily lives'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 07: Grammar Cloze (history_archaeology)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_07',
    sectionKey: 'grammar_cloze',
    topicKey: 'history_archaeology',
    title: '长江沿岸古代青瓷窑址的重现（2024湖北名校联考一 语法填空）',
    stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

Walking into the newly opened riverbank gallery in eastern Hubei, visitors are immediately drawn to a row of lotus-shaped bowls bathed in soft jade-green light. These delicate pieces, ___56___ (date) back to the Tang and Song dynasties, were recently recovered from an ancient kiln complex buried beneath silt along the Yangtze River.

For centuries, local farmers occasionally spotted broken glaze fragments after heavy rains, yet the full scale of the site remained ___57___ (know) until hydrologists mapped the shoreline three winters ago. Subsequent ___58___ (excavate) revealed twelve dragon-shaped climbing kilns built neatly into a gentle hillside. Because dragon kilns ran uphill like long tunnels, rising heat circulated efficiently, ___59___ allowed potters to fire hundreds of thin-walled vessels in a single burn.

What excites historians most is not merely the beauty of the celadon, ___60___ the trade story written inside the clay. Chemical testing shows that wood-ash glazes found here match fragments previously unearthed at coastal ports far ___61___ the east. Barges loaded with straw-wrapped bowls once drifted down the Yangtze, connecting inland workshops ___62___ maritime Silk Road markets.

Today, preservation specialists use 3D laser scanning ___63___ (document) every crack in the exposed kiln walls before protective shelters are installed. Meanwhile, younger ceramicists in the town ___64___ (experiment) with historic glaze recipes over the past two years, hoping to revive the quiet green luster. By linking careful science with living craft, this riverbank dig proves that history is not locked in glass cases—it ___65___ (true) breathes when communities care for what lies beneath their feet.`,
    sentences: [
      {
        id: 's09_07_s1',
        en: 'These delicate pieces, dating back to the Tang and Song dynasties, were recently recovered from an ancient kiln complex buried beneath silt along the Yangtze River.',
        zh: '这些精美的器物可追溯至唐宋时期，近期出土于长江沿岸一处深埋在淤泥下的古窑址群。',
        highlightWords: ['delicate', 'recover']
      },
      {
        id: 's09_07_s2',
        en: 'For centuries, local farmers occasionally spotted broken glaze fragments after heavy rains, yet the full scale of the site remained unknown until hydrologists mapped the shoreline three winters ago.',
        zh: '几个世纪以来，当地农户在暴雨后偶尔会捡到碎釉片，但直到三年前的冬天水文专家测绘岸线时，这处遗址的完整规模才得以揭晓。',
        highlightWords: ['fragment', 'shoreline']
      },
      {
        id: 's09_07_s3',
        en: 'Because dragon kilns ran uphill like long tunnels, rising heat circulated efficiently, which allowed potters to fire hundreds of thin-walled vessels in a single burn.',
        zh: '由于龙窑如长隧道般依山坡而建，上升的热气得以高效循环，这使得窑工在单次烧制中就能烧成数百件薄胎器皿。',
        highlightWords: ['circulate', 'vessel']
      },
      {
        id: 's09_07_s4',
        en: 'Barges loaded with straw-wrapped bowls once drifted down the Yangtze, connecting inland workshops with maritime Silk Road markets.',
        zh: '满载草绳捆扎瓷碗的驳船曾顺长江而下，把内陆作坊与海上丝绸之路市场紧密相连。',
        highlightWords: ['barge', 'maritime']
      },
      {
        id: 's09_07_s5',
        en: 'Meanwhile, younger ceramicists in the town have been experimenting with historic glaze recipes over the past two years, hoping to revive the quiet green luster.',
        zh: '与此同时，过去两年里镇上的年轻陶艺师一直在尝试复原古代釉料配方，希望能重现那抹温润沉静的青翠光泽。',
        highlightWords: ['revive', 'luster']
      },
      {
        id: 's09_07_s6',
        en: 'By linking careful science with living craft, this riverbank dig proves that history is not locked in glass cases—it truly breathes when communities care for what lies beneath their feet.',
        zh: '通过将严谨科学与鲜活手艺相结合，这处江岸考古发掘证明历史并非被锁在玻璃展柜里——当人们用心守护脚下遗存时，历史便真正焕发生机。',
        highlightWords: ['preserve', 'beneath']
      }
    ],
    vocabNetwork: [
      {
        word: 'delicate',
        phonetic: '/ˈdelɪkət/',
        textbookRef: '人教版选择性必修三 Unit 1 P3',
        polysemyAndPos: 'adj. 精美的，精致脆弱的；微妙的（delicate pieces）。',
        wordFamily: 'delicate (adj.) → delicately (adv. 精细地) → delicacy (n. 精致；佳肴)',
        confusable: { pairs: 'delicate（精美脆弱的） vs. dedicate（献身致力于）', mnemonic: '中间是 l（精致曲线 delicate），中间是 d（奉献 dedicate）。' },
        synonyms: 'exquisite, fragile, fine',
        antonyms: 'coarse, clumsy, sturdy',
        collocations: 'delicate porcelain / delicate balance'
      },
      {
        word: 'fragment',
        phonetic: '/ˈfræɡmənt/',
        textbookRef: '人教版选择性必修三 Unit 1 P7',
        polysemyAndPos: 'n. 碎片，残片（glaze fragments）；v. 分裂碎裂。',
        wordFamily: 'fragment (n./v.) → fragmentary (adj. 零碎的) → fragmented (adj.)',
        confusable: { pairs: 'fragment（瓷片/碎片） vs. fragrant（芳香的）', mnemonic: 'frag- 词根意为“断裂”（同 fragile），断裂下来的块就是 fragment。' },
        synonyms: 'piece, shard, remnant',
        antonyms: 'whole, intact vessel',
        collocations: 'broken glaze fragments / piece together fragments'
      },
      {
        word: 'subsequent',
        phonetic: '/ˈsʌbsɪkwənt/',
        textbookRef: '人教版选择性必修三 Unit 1 P5',
        polysemyAndPos: 'adj. 随后的，继……之后的（subsequent excavation）。',
        wordFamily: 'subsequent (adj.) → subsequently (adv. 随后，后来)',
        confusable: { pairs: 'subsequent（随后的） vs. frequent（频繁的）', mnemonic: 'sub-在后 + sequ跟随 = 紧随其后发生的。' },
        synonyms: 'following, later, ensuing',
        antonyms: 'previous, prior, preceding',
        collocations: 'subsequent excavations / subsequent decades'
      },
      {
        word: 'circulate',
        phonetic: '/ˈsɜːkjəleɪt/',
        textbookRef: '人教版选择性必修二 Unit 3 P31',
        polysemyAndPos: 'v. （空气/热量/血液）循环流动；流传传播。',
        wordFamily: 'circle (n.) → circulate (v.) → circulation (n. 循环；发行量)',
        confusable: { pairs: 'circulate（循环流通） vs. calculate（计算）', mnemonic: 'circ- 是圆圈（circle），像圈一样转着流动即 circulate。' },
        synonyms: 'flow, move around, spread',
        antonyms: 'stagnate, stop',
        collocations: 'heat circulates efficiently / circulate news'
      },
      {
        word: 'unearth',
        phonetic: '/ʌnˈɜːθ/',
        textbookRef: '人教版必修二 Unit 1 P6',
        polysemyAndPos: 'v. 挖掘出土，发掘发现（fragments unearthed at ports）。',
        wordFamily: 'un- (挖出) + earth (泥土) → unearth (v.)',
        confusable: { pairs: 'unearth（从土中挖出） vs. bury（埋葬掩埋）', mnemonic: '把 earth（泥土）掀开（un-）= 考古出土。' },
        synonyms: 'uncover, excavate, dig up',
        antonyms: 'bury, conceal',
        collocations: 'unearth ancient relics / newly unearthed tombs'
      },
      {
        word: 'maritime',
        phonetic: '/ˈmærɪtaɪm/',
        textbookRef: '人教版选择性必修四 Unit 3 P26',
        polysemyAndPos: 'adj. 海上的，海运的，海洋的（maritime Silk Road）。',
        wordFamily: 'marine (adj. 海洋的) · maritime (adj. 航海/海运的)',
        confusable: { pairs: 'maritime（海运/海上贸易的） vs. marine（海洋生物/海水的）', mnemonic: 'mar- 词根表海，maritime 专指海上贸易航线等。' },
        synonyms: 'naval, seafaring, oceanic',
        antonyms: 'inland, overland',
        collocations: 'maritime Silk Road / maritime trade'
      },
      {
        word: 'document',
        phonetic: '/ˈdɒkjument/',
        textbookRef: '人教版必修二 Unit 1 P4',
        polysemyAndPos: 'v. 详实记录，用文献/扫描存档；n. 文件档案。',
        wordFamily: 'document (v./n.) → documentary (n. 纪录片 adj. 纪实的) → documentation (n.)',
        confusable: { pairs: 'document（详实记录/文件） vs. monument（纪念碑）', mnemonic: '读音注意：动词重音也可读 /ˈdɒkjument/，意为把证据记入档案。' },
        synonyms: 'record, log, archive',
        antonyms: 'erase, ignore',
        collocations: 'document every crack / historical documents'
      },
      {
        word: 'revive',
        phonetic: '/rɪˈvaɪv/',
        textbookRef: '人教版必修一 Unit 4 P52',
        polysemyAndPos: 'v. 复兴，使重焕生机，恢复苏醒（revive the luster）。',
        wordFamily: 're- (再) + viv (生命) → revive (v.) → revival (n. 复兴)',
        confusable: { pairs: 'revive（复兴/苏醒） vs. survive（幸存存活）', mnemonic: 're-重新 + viv活 = 让古工艺重新活过来（复兴）。' },
        synonyms: 'restore, renew, bring back to life',
        antonyms: 'abandon, extinguish',
        collocations: 'revive traditional crafts / cultural revival'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_07_syn1',
        sentence: 'Because dragon kilns ran uphill like long tunnels, rising heat circulated efficiently, which allowed potters to fire hundreds of thin-walled vessels in a single burn.',
        zh: '由于龙窑如长隧道般依山坡而建，上升的热气得以高效循环，这使得窑工在单次烧制中就能烧成数百件薄胎器皿。',
        segments: [
          { text: 'Because dragon kilns ran uphill like long tunnels,', role: 'clause', label: 'Because引导原因状语从句' },
          { text: 'rising heat circulated efficiently,', role: 'trunk', label: '主句核心主干' },
          { text: 'which allowed potters to fire hundreds of thin-walled vessels in a single burn.', role: 'clause', label: 'which引导非限制性定语从句' }
        ],
        trunkSummary: 'rising heat circulated efficiently',
        modifierSummary: 'Because 交代物理坡度原因；which 指代前整句“热气高效循环”带来高产量结果',
        gaokaoGrammarPoint: 'which 引导非限制性定语从句指代前面整个主句事实',
        miniDrill: {
          prompt: '为什么第59空不能填 that 或 it？',
          answer: '逗号后面无并列连词 and，因此需要关系代词 which 引导非限制性定语从句指代前句事实；that 不能用于非限制性定语从句，it 会导致逗号拼接两个独立分句的语法错误。',
          tip: '语法填空遇到“完整主句 + 逗号 + ___ + 动词”，十有八九填 which。'
        }
      },
      {
        id: 's09_07_syn2',
        sentence: 'By linking careful science with living craft, this riverbank dig proves that history is not locked in glass cases—it truly breathes when communities care for what lies beneath their feet.',
        zh: '通过将严谨科学与鲜活手艺相结合，这处江岸考古发掘证明历史并非被锁在玻璃展柜里——当人们用心守护脚下遗存时，历史便真正焕发生机。',
        segments: [
          { text: 'By linking careful science with living craft,', role: 'modifier', label: 'By+动名词作方式状语' },
          { text: 'this riverbank dig proves', role: 'trunk', label: '主句主谓' },
          { text: 'that history is not locked in glass cases—it truly breathes', role: 'clause', label: 'that引导宾语从句' },
          { text: 'when communities care for what lies beneath their feet.', role: 'clause', label: 'when时间从句内嵌what宾语从句' }
        ],
        trunkSummary: 'this riverbank dig proves that history is not locked—it truly breathes',
        modifierSummary: 'By 介短点明方式；宾语从句内嵌 when 时间从句和 care for 的宾语从句 what lies...',
        gaokaoGrammarPoint: 'what 引导介词 for 后的宾语从句（相当于 the relics that）',
        miniDrill: {
          prompt: '分析 what lies beneath their feet 在句中的结构与译法。',
          answer: '在介词短语 care for 后作宾语从句，what 在从句中作主语，意为“埋藏在他们脚下的东西（历史遗存）”。',
          tip: '介词 + what 从句是高考长难句与语法填空高频结构。'
        }
      }
    ],
    questions: [
      { qNo: '56', score: 1.5, typeTag: '非谓语动词', stem: '第56空 (date)', answer: 'dating', evidenceQuote: 'These delicate pieces, ___56___ (date) back to the Tang and Song dynasties, were recently recovered...', paraphraseMap: 'date back to 无被动语态，作后置定语用现在分词 dating', distractors: '不可误用过去分词 dated，因 date back to 为不及物固定短语。', analysis: '句中已有谓语动词 were recovered，此处 date back to 作非谓语后置定语修饰 pieces，且 date back to 表示“追溯到”只能用主动形式，故填 dating。' },
      { qNo: '57', score: 1.5, typeTag: '词形转换(反义形容词)', stem: '第57空 (know)', answer: 'unknown', evidenceQuote: 'yet the full scale of the site remained ___57___ (know) until hydrologists mapped the shoreline', paraphraseMap: 'remained unknown 一直不为人知', distractors: '若填 known 与后文 until 才被测绘的转折语境矛盾。', analysis: '系动词 remained 后接形容词作表语；结合转折连词 yet 和 until，遗址全貌此前“不为人知”，故填 unknown。' },
      { qNo: '58', score: 1.5, typeTag: '词形转换(名词复数)', stem: '第58空 (excavate)', answer: 'excavations', evidenceQuote: 'Subsequent ___58___ (excavate) revealed twelve dragon-shaped climbing kilns', paraphraseMap: '形容词 Subsequent 修饰名词主语 excavations（考古发掘工作）', distractors: '用复数 excavations 表多轮考古发掘更为地道，也可用单数但复数更贴合语篇。', analysis: '空前为形容词 Subsequent，空后为谓语 revealed，此处需填名词作主语，excavate 的名词形式表多次发掘活动常用复数 excavations。' },
      { qNo: '59', score: 1.5, typeTag: '非限制性定语从句', stem: '第59空', answer: 'which', evidenceQuote: 'rising heat circulated efficiently, ___59___ allowed potters to fire hundreds of thin-walled vessels', paraphraseMap: 'which 指代前面整个主句所述事实并作定语从句主语', distractors: '不可用 that（非限制性定语从句禁用）或 what。', analysis: '逗号前为完整主句，逗号后缺主语且无并列连词，故用关系代词 which 引导非限制性定语从句指代前句“热气高效循环”，故填 which。' },
      { qNo: '60', score: 1.5, typeTag: '固定并列连词', stem: '第60空', answer: 'but', evidenceQuote: 'not merely the beauty of the celadon, ___60___ the trade story written inside the clay', paraphraseMap: 'not merely... but (also)... 不仅……而且……', distractors: '避免误填 and 或 or。', analysis: '句中出现固定搭配 not merely A, but (also) B，连接两个并列成分，故填 but。' },
      { qNo: '61', score: 1.5, typeTag: '介词方向搭配', stem: '第61空', answer: 'to', evidenceQuote: 'unearthed at coastal ports far ___61___ the east', paraphraseMap: 'to the east 在东边（区域范围之外的东方沿海港口）', distractors: '湖北位于内陆，东部沿海港口在湖北范围之外，方位介词用 to 而非 in。', analysis: '表示某地在另一地区范围之外的东方，使用固定方位介词搭配 to the east，故填 to。' },
      { qNo: '62', score: 1.5, typeTag: '介词固定搭配', stem: '第62空', answer: 'with', evidenceQuote: 'connecting inland workshops ___62___ maritime Silk Road markets', paraphraseMap: 'connect A with B 将内陆作坊与海丝市场相连', distractors: '也常考 connect... to...，此处对称互连用 with 最地道。', analysis: '考查动词搭配 connect A with B（把A与B连接起来），故填 with。' },
      { qNo: '63', score: 1.5, typeTag: '非谓语动词(目的)', stem: '第63空 (document)', answer: 'to document', evidenceQuote: 'preservation specialists use 3D laser scanning ___63___ (document) every crack', paraphraseMap: 'use sth. to do sth. 使用……来做……（不定式表目的）', distractors: '不可误填 documenting。', analysis: '句中已有谓语动词 use，此处不定式表示使用三维激光扫描的目的，即“为了记录每一道裂缝”，故填 to document。' },
      { qNo: '64', score: 1.5, typeTag: '谓语动词时态(现在完成进行)', stem: '第64空 (experiment)', answer: 'have been experimenting', evidenceQuote: 'younger ceramicists in the town ___64___ (experiment) with historic glaze recipes over the past two years', paraphraseMap: 'over the past two years 提示用现在完成时或现在完成进行时，强调两年来持续不断尝试', distractors: '主语 ceramicists 为复数，助动词用 have；have experimented 亦可，但 have been experimenting 更贴合延续性动作。', analysis: '时间状语 over the past two years 常与现在完成进行时（或现在完成时）连用，强调年轻陶艺师两年来一直在反复试验古釉配方，主语为复数，故填 have been experimenting。' },
      { qNo: '65', score: 1.5, typeTag: '词形转换(副词)', stem: '第65空 (true)', answer: 'truly', evidenceQuote: 'it ___65___ (true) breathes when communities care for what lies beneath their feet', paraphraseMap: '副词 truly 修饰动词 breathes（注意去 e 加 -ly）', distractors: '谨防拼写错误 truely。', analysis: '空后为实义动词 breathes，需用副词修饰，true 变副词须去掉词尾不发音的 e 再加 -ly，故填 truly。' }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 历史文物保护迁移 1',
        source: '最新出土的古窑址群见证了长江流域数百年来繁荣的瓷器贸易。',
        reference: 'The newly unearthed ancient kiln complex bears witness to centuries of prosperous porcelain trade along the Yangtze River.',
        keyPoints: [
          { label: '最新出土', patterns: ['newly unearthed', 'kiln'] },
          { label: '见证数百年交流', patterns: ['bears witness to', 'centuries'] }
        ]
      },
      {
        directionLabel: '汉译英 · 历史文物保护迁移 2',
        source: '年轻手艺人正借助数字扫描技术，把历经沧桑的传统技艺传承给后人。',
        reference: 'Young artisans are using digital scanning technology to pass on time-honored traditional crafts to future generations.',
        keyPoints: [
          { label: '借助技术做某事', patterns: ['using', 'to pass on'] },
          { label: '传承后代', patterns: ['traditional crafts', 'future generations'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 08: Applied Writing (wildlife_biodiversity, senior_en_c34_i2)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_08',
    sectionKey: 'applied_writing',
    manual_node_id: 'senior_en_c34_i2',
    topicKey: 'wildlife_biodiversity',
    title: '倡议在校园玻璃幕墙张贴防鸟撞贴纸的英文建议信（2024湖北名校联考一 应用文）',
    stem_text: `写作（共两节，满分40分）
第一节（满分15分）
假定你是李华，你发现学校图书馆和教学楼走廊的大面积透明玻璃常导致校内飞鸟误撞受伤。请你给校长 Mr. Zhang 写一封英文建议信，内容包括：
1. 说明问题及危害；
2. 提出具体解决建议（如张贴防鸟撞点阵贴纸、拉上部分窗帘等）。

注意：
1. 写作词数应为80个左右；
2. 请按如下格式在答题卡的相应位置作答。

Dear Mr. Zhang,
____________________________________________________________________________________________
____________________________________________________________________________________________
Yours sincerely,
Li Hua`,
    modelEssay: {
      en: `Dear Mr. Zhang,\nI am writing to call attention to a pressing issue on campus: wild birds frequently strike the large transparent glass walls of our library and teaching corridors, often resulting in fatal injuries. Because clear glass reflects trees and the sky, birds mistake it for an open flight path.\nTo solve this problem effectively, I propose two practical measures. First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows, making the glass visible to flying birds without blocking indoor light. Second, drawing sheer curtains partially closed during migration seasons and turning off unnecessary corridor lights at night will further reduce collisions.\nI sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.\nYours sincerely,\nLi Hua`,
      zh: `尊敬的张校长：\n我写信是想提请您关注校园里的一个紧迫问题：野生鸟类频繁撞击图书馆和教学楼走廊的大面积透明玻璃幕墙，往往造成致命伤害。由于透明玻璃会反射树木和天空，鸟类会误以为那是畅通的飞行通道。\n为有效解决这一问题，我提出两项切实可行的建议。首先，我们可以在高风险窗户的外表面张贴防鸟撞点阵贴纸，这样既不会遮挡室内采光，又能让飞鸟看清玻璃。其次，在候鸟迁徙季拉上一部分薄纱窗帘，并在夜间关闭不必要的走廊灯光，将进一步减少撞击事故。\n衷心希望我的建议能得到您的考虑，让我们共同建设一个人类与野生动物和谐共处的鸟类友好型校园。\n您真诚的，\n李华`
    },
    writingAnalysis: {
      promptBreakdown: `1. 交际身份与对象：高三学生李华致信校长 Mr. Zhang，语气须礼貌恳切、条理清晰（属建议信高频考向）。
2. 核心要点拆解：
   - 要点① 问题与危害：透明玻璃反射天空树影，导致校园飞鸟误撞受伤甚至死亡。
   - 要点② 具体建议（至少2条可落地举措）：外墙张贴点阵防鸟撞贴纸（兼顾采光与警示）+ 迁徙季半拉窗帘/夜间关走廊灯。
   - 要点③ 结尾展望：呼吁打造人与自然和谐共处的鸟类友好型校园。
3. 篇幅控制：约 115 词（考场 80–115 词黄金区间），三段结构分明。`,
      modelEssay: `Dear Mr. Zhang,\nI am writing to call attention to a pressing issue on campus: wild birds frequently strike the large transparent glass walls of our library and teaching corridors, often resulting in fatal injuries. Because clear glass reflects trees and the sky, birds mistake it for an open flight path.\nTo solve this problem effectively, I propose two practical measures. First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows, making the glass visible to flying birds without blocking indoor light. Second, drawing sheer curtains partially closed during migration seasons and turning off unnecessary corridor lights at night will further reduce collisions.\nI sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.\nYours sincerely,\nLi Hua`,
      modelTranslation: `尊敬的张校长：我写信是想提请您关注校园里的一个紧迫问题：野生鸟类频繁撞击图书馆和教学楼走廊的大面积透明玻璃幕墙，往往造成致命伤害。由于透明玻璃会反射树木和天空，鸟类会误以为那是畅通的飞行通道。为有效解决这一问题，我提出两项切实可行的建议。首先，我们可以在高风险窗户的外表面张贴防鸟撞点阵贴纸，这样既不会遮挡室内采光，又能让飞鸟看清玻璃。其次，在候鸟迁徙季拉上一部分薄纱窗帘，并在夜间关闭不必要的走廊灯光，将进一步减少撞击事故。衷心希望我的建议能得到您的考虑，让我们共同建设一个人类与野生动物和谐共处的鸟类友好型校园。您真诚的，李华`,
      highlights: [
        {
          unitId: 's09_08_hl1',
          title: '现在分词作自然结果状语（点出危害）',
          sentence: 'Wild birds frequently strike the large transparent glass walls of our library and teaching corridors, often resulting in fatal injuries.',
          translation: '野生鸟类频繁撞击图书馆和教学楼走廊的大面积透明玻璃幕墙，往往造成致命伤害。',
          analysis: '用 result in 替代简单的 cause/make，并用逗号 + resulting in 现在分词作结果状语，紧凑自然。'
        },
        {
          unitId: 's09_08_hl2',
          title: '贴纸举措 + making 补语结构（兼顾可行性）',
          sentence: 'First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows, making the glass visible to flying birds without blocking indoor light.',
          translation: '首先，我们可以在高风险窗户的外表面张贴防鸟撞点阵贴纸，这样既不会遮挡室内采光，又能让飞鸟看清玻璃。',
          analysis: 'apply A to B 精准表达“将贴纸贴在表面”，making... visible without blocking... 同时回应校方对采光的顾虑，逻辑极强。'
        },
        {
          unitId: 's09_08_hl3',
          title: 'where 定语从句结尾升华（人与自然共生）',
          sentence: 'I sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.',
          translation: '衷心希望我的建议能得到您的考虑，让我们共同建设一个人类与野生动物和谐共处的鸟类友好型校园。',
          analysis: '嵌入主题辐射词 coexist harmoniously 及 where 引导的地点定语从句，完美契合生物多样性主题。'
        }
      ]
    },
    templateFramework: [
      {
        stage: '第一段 · 写信目的 + 点明校园鸟撞痛点与物理成因（35词左右）',
        formula: 'I am writing to call attention to a pressing issue on campus: _____, often resulting in _____. Because _____, birds mistake it for _____.',
        tip: '用一句话精准交代“现象 + 危害 + 玻璃反光诱因”，为第二段提建议做好逻辑铺垫。'
      },
      {
        stage: '第二段 · 双轨建议举措（点阵贴纸 + 窗帘/控光，50词左右）',
        formula: 'To solve this problem effectively, I propose two practical measures. First, we can apply _____ to _____, making _____ without blocking _____. Second, _____ will further reduce collisions.',
        tip: '建议信拿高分秘诀：不仅说“做什么（贴贴纸）”，更用分词短语点明“为什么既有效又不影响教学采光”。'
      },
      {
        stage: '第三段 · 礼貌恳请 + 共建鸟类友好校园展望（25词左右）',
        formula: 'I sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.',
        tip: '自然融入主题词块 coexist harmoniously，收尾端庄大气。'
      }
    ],
    sentences: [
      {
        id: 's09_08_s1',
        en: 'I am writing to call attention to a pressing issue on campus: wild birds frequently strike the large transparent glass walls of our library and teaching corridors, often resulting in fatal injuries.',
        zh: '我写信是想提请您关注校园里的一个紧迫问题：野生鸟类频繁撞击图书馆和教学楼走廊的大面积透明玻璃幕墙，往往造成致命伤害。',
        highlightWords: ['pressing', 'transparent']
      },
      {
        id: 's09_08_s2',
        en: 'Because clear glass reflects trees and the sky, birds mistake it for an open flight path.',
        zh: '由于透明玻璃会反射树木和天空，鸟类会误以为那是畅通的飞行通道。',
        highlightWords: ['reflect', 'mistake']
      },
      {
        id: 's09_08_s3',
        en: 'First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows, making the glass visible to flying birds without blocking indoor light.',
        zh: '首先，我们可以在高风险窗户的外表面张贴防鸟撞点阵贴纸，这样既不会遮挡室内采光，又能让飞鸟看清玻璃。',
        highlightWords: ['apply', 'visible']
      },
      {
        id: 's09_08_s4',
        en: 'Second, drawing sheer curtains partially closed during migration seasons and turning off unnecessary corridor lights at night will further reduce collisions.',
        zh: '其次，在候鸟迁徙季拉上一部分薄纱窗帘，并在夜间关闭不必要的走廊灯光，将进一步减少撞击事故。',
        highlightWords: ['partially', 'collision']
      },
      {
        id: 's09_08_s5',
        en: 'I sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.',
        zh: '衷心希望我的建议能得到您的考虑，让我们共同建设一个人类与野生动物和谐共处的鸟类友好型校园。',
        highlightWords: ['coexist', 'harmoniously']
      }
    ],
    vocabNetwork: [
      {
        word: 'transparent',
        phonetic: '/trænsˈpærənt/',
        textbookRef: '人教版选择性必修三 Unit 3 P27',
        polysemyAndPos: 'adj. 透明的；公开透明易懂的（transparent glass walls）。',
        wordFamily: 'transparent (adj.) → transparently (adv.) → transparency (n. 透明度)',
        confusable: { pairs: 'transparent（透明的） vs. apparent（显而易见的）', mnemonic: 'trans-穿过 + par看见 = 光线能穿过去看清对面（透明）。' },
        synonyms: 'clear, see-through',
        antonyms: 'opaque, frosted, cloudy',
        collocations: 'transparent glass / transparent policy'
      },
      {
        word: 'fatal',
        phonetic: '/ˈfeɪtl/',
        textbookRef: '人教版选择性必修二 Unit 5 P51',
        polysemyAndPos: 'adj. 致命的，毁灭性的（fatal injuries 致命伤）。',
        wordFamily: 'fate (n. 命运) → fatal (adj.) → fatally (adv. 致命地)',
        confusable: { pairs: 'fatal（致命的） vs. vital（至关重要的）', mnemonic: 'fate 命运终结叫 fatal（致命），vit 生命活力叫 vital（关键）。' },
        synonyms: 'deadly, lethal, mortal',
        antonyms: 'minor, harmless',
        collocations: 'fatal injuries / a fatal mistake'
      },
      {
        word: 'reflect',
        phonetic: '/rɪˈflekt/',
        textbookRef: '人教版必修三 Unit 1 P6',
        polysemyAndPos: 'v. 反射（光线/倒影）；深思反省（reflect on）。',
        wordFamily: 'reflect (v.) → reflection (n. 倒影；反思) → reflective (adj.)',
        confusable: { pairs: 'reflect（反射/反思） vs. reject（拒绝）', mnemonic: 're-返回 + flect弯曲 = 光线打到玻璃又折返回来（反射）。' },
        synonyms: 'mirror, bounce back, echo',
        antonyms: 'absorb',
        collocations: 'reflect trees and sky / reflect on one’s choice'
      },
      {
        word: 'apply',
        phonetic: '/əˈplaɪ/',
        textbookRef: '人教版必修一 Unit 2 P26',
        polysemyAndPos: 'v. 涂抹/张贴（apply A to B）；申请（apply for）；应用。',
        wordFamily: 'apply (v.) → application (n. 申请/应用) → applicant (n. 申请人)',
        confusable: { pairs: 'apply（贴/涂/申请） vs. supply（供应）', mnemonic: '把贴纸（sticker）贴到（apply... to...）外表面上。' },
        synonyms: 'attach, stick, affix',
        antonyms: 'peel off, remove',
        collocations: 'apply stickers to windows / apply theory to practice'
      },
      {
        word: 'partially',
        phonetic: '/ˈpɑːʃəli/',
        textbookRef: '人教版选择性必修二 Unit 4 P40',
        polysemyAndPos: 'adv. 部分地，不完全地（draw curtains partially closed）。',
        wordFamily: 'part (n.) → partial (adj. 部分的；偏袒的) → partially (adv.)',
        confusable: { pairs: 'partially（部分地） vs. particularly（尤其）', mnemonic: '词根 part（部分）+ -ial + -ly = 仅拉上“一部分”。' },
        synonyms: 'partly, half, to some extent',
        antonyms: 'completely, totally, fully',
        collocations: 'partially closed / partially responsible'
      },
      {
        word: 'collision',
        phonetic: '/kəˈlɪʒn/',
        textbookRef: '人教版选择性必修一 Unit 2 P17',
        polysemyAndPos: 'n. 碰撞，撞击事故（reduce bird collisions）。',
        wordFamily: 'collide (v. 碰撞 collide with) → collision (n. 碰撞)',
        confusable: { pairs: 'collision（碰撞撞击） vs. conclusion（结论）', mnemonic: '记住动词 collide → 名词 collision（d 变 s+ion）。' },
        synonyms: 'crash, strike, impact',
        antonyms: 'avoidance, miss',
        collocations: 'reduce collisions / mid-air collision'
      },
      {
        word: 'coexist',
        phonetic: '/ˌkəʊɪɡˈzɪst/',
        textbookRef: '人教版必修二 Unit 2 P20',
        polysemyAndPos: 'v. 共存，和平共处（coexist harmoniously with wildlife）。',
        wordFamily: 'co- (共同) + exist (存在) → coexist (v.) → coexistence (n.)',
        confusable: { pairs: 'coexist（共同存在） vs. consist（由……组成）', mnemonic: 'co-一起 + exist存在 = 共存共生。' },
        synonyms: 'live together, share habitat',
        antonyms: 'clash, wipe out',
        collocations: 'coexist harmoniously / peaceful coexistence'
      },
      {
        word: 'consideration',
        phonetic: '/kənˌsɪdəˈreɪʃn/',
        textbookRef: '人教版必修三 Unit 2 P19',
        polysemyAndPos: 'n. 考虑，斟酌；体谅（take... into consideration）。',
        wordFamily: 'consider (v.) → considerate (adj. 体贴的) → considerable (adj. 相当大的) → consideration (n.)',
        confusable: { pairs: 'considerate（体贴周到的） vs. considerable（数量可观的）', mnemonic: '建议信万能结尾：be taken into consideration（被纳入考虑）。' },
        synonyms: 'thought, attention, review',
        antonyms: 'disregard, neglect',
        collocations: 'take suggestions into consideration / under consideration'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_08_syn1',
        sentence: 'First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows, making the glass visible to flying birds without blocking indoor light.',
        zh: '首先，我们可以在高风险窗户的外表面张贴防鸟撞点阵贴纸，这样既不会遮挡室内采光，又能让飞鸟看清玻璃。',
        segments: [
          { text: 'First, we can apply bird-safe dot-pattern stickers to the outer surface of high-risk windows,', role: 'trunk', label: '主句核心建议（apply A to B）' },
          { text: 'making the glass visible to flying birds', role: 'modifier', label: '现在分词作结果状语（含make+宾+宾补）' },
          { text: 'without blocking indoor light.', role: 'modifier', label: 'without介短说明无副作用' }
        ],
        trunkSummary: 'we can apply bird-safe stickers to the outer surface',
        modifierSummary: 'making + 宾语 + 形容词宾补说明张贴效果；without 介短补充保留采光优点',
        gaokaoGrammarPoint: '现在分词结果状语与 make + O + adj. 复合结构在建议信中的应用',
        miniDrill: {
          prompt: '指出 making the glass visible 中 visible 的句法成分。',
          answer: '形容词作宾语补足语（make + the glass + visible），说明贴上贴纸后玻璃呈现出的状态。',
          tip: '应用文提建议时，主句讲举措，逗号后加 making + 名词 + 形容词 说明积极效果，极易冲击14–15分档。'
        }
      },
      {
        id: 's09_08_syn2',
        sentence: 'I sincerely hope my suggestions will be taken into consideration so that we can build a bird-friendly campus where humans and wildlife coexist harmoniously.',
        zh: '衷心希望我的建议能得到您的考虑，让我们共同建设一个人类与野生动物和谐共处的鸟类友好型校园。',
        segments: [
          { text: 'I sincerely hope my suggestions will be taken into consideration', role: 'trunk', label: '主句+省略that宾语从句' },
          { text: 'so that we can build a bird-friendly campus', role: 'clause', label: 'so that引导目的状语从句' },
          { text: 'where humans and wildlife coexist harmoniously.', role: 'clause', label: 'where引导地点定语从句' }
        ],
        trunkSummary: 'I hope my suggestions will be taken into consideration',
        modifierSummary: '被动短语礼貌收束建议；so that + where 定语从句升华生态愿景',
        gaokaoGrammarPoint: 'take... into consideration 被动语态与 so that 目的状语从句',
        miniDrill: {
          prompt: '分析 where 在句尾从句中的作用及能否换成 that。',
          answer: 'where 引导定语从句修饰 campus，在从句中作地点状语（on the campus），不能直接换成 that。',
          tip: '把高级结尾背熟并在模拟考中按主题替换 campus / wildlife 即可稳稳提分。'
        }
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 生态建议信迁移 1',
        source: '在透明玻璃上张贴点阵贴纸既能提醒飞鸟，又不会阻挡教室里的自然光线。',
        reference: 'Applying dot-pattern stickers to clear glass alerts flying birds without blocking natural light inside classrooms.',
        keyPoints: [
          { label: '动名词作主语 + apply... to', patterns: ['applying', 'stickers', 'to'] },
          { label: 'without blocking', patterns: ['without blocking'] }
        ]
      },
      {
        directionLabel: '汉译英 · 生态建议信迁移 2',
        source: '希望通过我们的共同努力，人与自然能够在校园里和谐共生。',
        reference: 'It is hoped that through our joint efforts, humans and nature can live in harmony on campus.',
        keyPoints: [
          { label: 'It is hoped that 句型', patterns: ['it is hoped that'] },
          { label: '和谐共生', patterns: ['live in harmony', 'coexist harmoniously'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 09 - 09: Continuation Writing (sports_teamwork)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s09_09',
    sectionKey: 'continuation_writing',
    topicKey: 'sports_teamwork',
    title: '带伤守约：扭伤手腕仍踏上羽毛球双打赛场（2024湖北名校联考一 读后续写）',
    stem_text: `第二节（满分25分）
阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

For six freezing winter months, Zhou Yang and I had arrived at the school gym at 6:15 a.m. every Tuesday and Thursday before the lights were even switched on. We were preparing for the municipal high school badminton doubles championship—our final chance as seniors to play together as partners.

I held the racket in my right hand and covered the backcourt smashes, while Zhou Yang guarded the net with quick wrist flicks. Whenever my footwork grew sloppy after long exams, Zhou Yang never complained. Instead, he tossed me an extra water bottle and grinned, “I’ve got the front half, Lin Hao. Just swing cleanly and trust me.” Slowly, our rotations became seamless—one step back, one step across, as if we shared a single rhythm.

Disaster struck two days before Saturday’s semifinal. Carrying a heavy crate of shuttlecock tubes down the damp gym steps after practice, my sneaker slipped on a wet tile. Instinctively, I threw out my left hand to break the fall. A sharp sting shot up my left wrist.

At the clinic, the doctor gently rotated my wrist and breathed a small sigh of relief. “Mild sprain—no fracture,” she said, wrapping it in a firm elastic brace. “Since it’s your non-racket hand, light movement won’t worsen it if you stay braced and avoid diving onto the floor. Still, you’ll feel sore when balancing.”

That evening, Zhou Yang came to my desk with two steamed buns and a worried frown. “Let’s pull out of the semifinal, Hao,” he said quietly. “Health comes first. There’ll be other matches after graduation.”

I stared at my bandaged left wrist, then at the worn calluses on Zhou Yang’s right palm from half a year of winter drills. Pulling out meant letting six months of shared dawn mornings end in an empty forfeit. Besides, the doctor had cleared light play as long as I protected my left arm. Still, my wrist throbbed slightly whenever I lifted my backpack. Could I really keep my balance against the defending champions?

注意：
1. 续写词数应为150个左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
On the morning of the semifinal, I wrapped the elastic bandage tightly around my left wrist and walked toward the court.
____________________________________________________________________________________________
____________________________________________________________________________________________

Paragraph 2:
When the final shuttle landed just inside our opponents’ sideline, the noisy gymnasium seemed to fall silent for a heartbeat.
____________________________________________________________________________________________
____________________________________________________________________________________________`,
    modelEssay: {
      en: `On the morning of the semifinal, I wrapped the elastic bandage tightly around my left wrist and walked toward the court. Seeing me step onto the wooden floor, Zhou Yang hurried over, eyes wide with concern. “I promised we’d finish what we started at dawn,” I told him calmly, tapping my healthy right shoulder. Understanding flashed across his face, and he nodded firmly. As the match began, our opponents immediately aimed steep drops toward my left side, testing my balance. Rather than forcing awkward backhand reaches, Zhou Yang subtly shifted half a step closer to cover the net corner, freeing me to pivot cleanly on my right foot. Every time I landed from a jump smash, I tucked my bandaged arm close to my chest just as the doctor advised, trusting Zhou Yang to intercept fast returns.\n\nWhen the final shuttle landed just inside our opponents’ sideline, the noisy gymnasium seemed to fall silent for a heartbeat. Then our teammates on the bleachers erupted into cheers. Breathing hard, I lowered my racket and turned to find Zhou Yang grinning from ear to ear, sweat dripping down his chin. Avoiding my taped wrist, he gently bumped his right fist against mine. Neither of us cared that the trophy ceremony was still another match away; what mattered was that we had stood side by side without leaving a single regret on the court. Walking off together, I realized true sportsmanship shines brightest not when everything goes smoothly, but when partners adapt and keep their promise through pain.`,
      zh: `半决赛那天清晨，我把弹性绷带紧紧缠绕在左手腕上，迈步朝球场走去。看到我踏上木地板，周洋赶忙跑过来，眼里满是关切。“我答应过要一起打完清晨开始的那场仗，”我平静地说着，拍了拍自己完好的右肩。他瞬间明白了我的心意，坚定地点了点头。比赛开始后，对手立刻频频朝我左侧吊出大角度网前球，试探我的重心平衡。我没有勉强用别扭的反手去够球，周洋则默契地向网前斜移半步帮我补防角球，让我能腾出空间用右脚干净利落地转身起跳。每次扣杀落地时，我都照医嘱把缠着绷带的左臂紧收在胸前，放心把快速的反击交给周洋拦截。\n\n当最后一记羽毛球稳稳落在对手边线内侧时，喧闹的体育馆仿佛凝固静止了一瞬。紧接着，看台上的队友们爆发出一阵欢呼。我大口喘着气放下球拍，转过身看见周洋正笑得合不拢嘴，汗水顺着他的下巴滑落。他小心避开我包着绷带的手腕，用右拳轻轻碰了碰我的右拳。我们谁也不在乎颁奖仪式还要等到下一场决赛；真正重要的是我们并肩站在赛场上，没有留下一丝遗憾。并肩走下球场时，我领悟到真正的体育精神最闪耀的时刻，不是一切顺风顺水之时，而是搭档彼此补位、忍痛守约的时刻。`
    },
    writingAnalysis: {
      promptBreakdown: `1. 人物与核心矛盾：林浩（右撇子，主攻后场）赛前两天不慎轻度扭伤非持拍手（左手腕），搭档周洋出于关心提出退赛，林浩在“保护伤腕”与“兑现冬训半年的双打约定”之间做出抉择。
2. 关键伏笔回收（不可遗漏）：
   - 非持拍手轻度扭伤（可轻微活动、护具固定、不能扑地撑地、影响平衡）；
   - “我攻后场，周洋守网前”的双打分工；
   - 半年冬训早起的“约定”。
3. 衔接规划：
   - 第一段：写林浩缠好护腕登场的坚定抉择 + 周洋从担忧到默契配合（如主动往左网前补防半步），化解左手平衡弱点，展现“调整战术+彼此信任”。
   - 第二段：由“球落边线内侧”自然引出获胜欢呼 + 两人避开伤手的碰拳细节 + 升华“真正的体育精神在于同伴补位与坚守约定”。`,
      continuationLogic: {
        para1Lead: 'On the morning of the semifinal, I wrapped the elastic bandage tightly around my left wrist and walked toward the court.',
        para1Flow: '衔接策略：先写周洋见我登场后的关切反应与“我兑现承诺”的简短对话；再切入赛场实战，描写对手刻意调动我左侧弱点，周洋通过微调站位守住网前角球，我收紧伤臂完成起跳扣杀，形成高度协同的团队战术闭环。',
        para2Lead: 'When the final shuttle landed just inside our opponents’ sideline, the noisy gymnasium seemed to fall silent for a heartbeat.',
        para2Flow: '衔接策略：以“瞬间的静默”过渡到“看台欢呼爆发”的视听对比；重点刻画周洋“避开缠绷带的左手、轻碰右拳”的细节动作，最后升华主题：团队信任与守约精神比奖杯更动人。'
      },
      modelEssay: `On the morning of the semifinal, I wrapped the elastic bandage tightly around my left wrist and walked toward the court. Seeing me step onto the wooden floor, Zhou Yang hurried over, eyes wide with concern. “I promised we’d finish what we started at dawn,” I told him calmly, tapping my healthy right shoulder. Understanding flashed across his face, and he nodded firmly. As the match began, our opponents immediately aimed steep drops toward my left side, testing my balance. Rather than forcing awkward backhand reaches, Zhou Yang subtly shifted half a step closer to cover the net corner, freeing me to pivot cleanly on my right foot. Every time I landed from a jump smash, I tucked my bandaged arm close to my chest just as the doctor advised, trusting Zhou Yang to intercept fast returns.\n\nWhen the final shuttle landed just inside our opponents’ sideline, the noisy gymnasium seemed to fall silent for a heartbeat. Then our teammates on the bleachers erupted into cheers. Breathing hard, I lowered my racket and turned to find Zhou Yang grinning from ear to ear, sweat dripping down his chin. Avoiding my taped wrist, he gently bumped his right fist against mine. Neither of us cared that the trophy ceremony was still another match away; what mattered was that we had stood side by side without leaving a single regret on the court. Walking off together, I realized true sportsmanship shines brightest not when everything goes smoothly, but when partners adapt and keep their promise through pain.`,
      modelTranslation: `半决赛那天清晨，我把弹性绷带紧紧缠绕在左手腕上，迈步朝球场走去。看到我踏上木地板，周洋赶忙跑过来，眼里满是关切。“我答应过要一起打完清晨开始的那场仗，”我平静地说着，拍了拍自己完好的右肩。他瞬间明白了我的心意，坚定地点了点头。比赛开始后，对手立刻频频朝我左侧吊出大角度网前球，试探我的重心平衡。我没有勉强用别扭的反手去够球，周洋则默契地向网前斜移半步帮我补防角球，让我能腾出空间用右脚干净利落地转身起跳。每次扣杀落地时，我都照医嘱把缠着绷带的左臂紧收在胸前，放心把快速的反击交给周洋拦截。当最后一记羽毛球稳稳落在对手边线内侧时，喧闹的体育馆仿佛凝固静止了一瞬。紧接着，看台上的队友们爆发出一阵欢呼。我大口喘着气放下球拍，转过身看见周洋正笑得合不拢嘴，汗水顺着他的下巴滑落。他小心避开我包着绷带的手腕，用右拳轻轻碰了碰我的右拳。我们谁也不在乎颁奖仪式还要等到下一场决赛；真正重要的是我们并肩站在赛场上，没有留下一丝遗憾。并肩走下球场时，我领悟到真正的体育精神最闪耀的时刻，不是一切顺风顺水之时，而是搭档彼此补位、忍痛守约的时刻。`,
      highlights: [
        {
          unitId: 's09_09_hl1',
          title: '动作细化 + 现在分词表补位协作',
          sentence: 'Rather than forcing awkward backhand reaches, Zhou Yang subtly shifted half a step closer to cover the net corner, freeing me to pivot cleanly on my right foot.',
          translation: '我没有勉强用别扭的反手去够球，周洋则默契地向网前斜移半步帮我补防角球，让我能腾出空间用右脚干净利落地转身起跳。',
          analysis: 'Rather than + 动名词避免硬拼伤势，shifted half a step 细节真实，freeing me to... 分词结构把双打协同画面写活。'
        },
        {
          unitId: 's09_09_hl2',
          title: '微动作传情（避开伤手的碰拳）',
          sentence: 'Avoiding my taped wrist, he gently bumped his right fist against mine.',
          translation: '他小心避开我包着绷带的手腕，用右拳轻轻碰了碰我的右拳。',
          analysis: '不直接喊口号，而是通过 Avoiding my taped wrist 这一温柔动作展现战友间的细致关怀，极易赢得读后续写高分。'
        },
        {
          unitId: 's09_09_hl3',
          title: 'not when... but when... 对仗主题升华',
          sentence: 'Walking off together, I realized true sportsmanship shines brightest not when everything goes smoothly, but when partners adapt and keep their promise through pain.',
          translation: '并肩走下球场时，我领悟到真正的体育精神最闪耀的时刻，不是一切顺风顺水之时，而是搭档彼此补位、忍痛守约的时刻。',
          analysis: '用“walking off together”伴随动作自然收束全文，not when... but when... 结构紧扣体育精神主题。'
        }
      ]
    },
    templateFramework: [
      {
        stage: '第一段 · 破局回应 + 战术微调协作（75词左右）',
        formula: 'Seeing me _____, [Partner] hurried over with _____. “I promised _____,” I replied, _____. As the match began, rather than _____, [Partner] subtly shifted _____ to _____, freeing me to _____.',
        tip: '一定要紧扣前文“非持拍手轻伤、不可扑救”的医学前提，绝不能写“带重伤奇迹满场飞扑”，真实合逻辑才拿高分。'
      },
      {
        stage: '第二段 · 胜负爆发 + 细节动作 + 体育精神升华（75词左右）',
        formula: 'Then _____ erupted into cheers. Avoiding my _____, [Partner] gently _____. Walking off together, I realized true sportsmanship shines brightest not when _____, but when _____.',
        tip: '用声响反差（静默→欢呼）+ 避伤碰拳细节 + not when... but when... 升华句形成完整高分结尾。'
      }
    ],
    sentences: [
      {
        id: 's09_09_s1',
        en: 'Seeing me step onto the wooden floor, Zhou Yang hurried over, eyes wide with concern.',
        zh: '看到我踏上木地板，周洋赶忙跑过来，眼里满是关切。',
        highlightWords: ['concern', 'hurry']
      },
      {
        id: 's09_09_s2',
        en: 'Rather than forcing awkward backhand reaches, Zhou Yang subtly shifted half a step closer to cover the net corner, freeing me to pivot cleanly on my right foot.',
        zh: '我没有勉强用别扭的反手去够球，周洋则默契地向网前斜移半步帮我补防角球，让我能腾出空间用右脚干净利落地转身起跳。',
        highlightWords: ['subtly', 'pivot']
      },
      {
        id: 's09_09_s3',
        en: 'Every time I landed from a jump smash, I tucked my bandaged arm close to my chest just as the doctor advised, trusting Zhou Yang to intercept fast returns.',
        zh: '每次扣杀落地时，我都照医嘱把缠着绷带的左臂紧收在胸前，放心把快速的反击交给周洋拦截。',
        highlightWords: ['tuck', 'intercept']
      },
      {
        id: 's09_09_s4',
        en: 'Avoiding my taped wrist, he gently bumped his right fist against mine.',
        zh: '他小心避开我包着绷带的手腕，用右拳轻轻碰了碰我的右拳。',
        highlightWords: ['avoid', 'bump']
      },
      {
        id: 's09_09_s5',
        en: 'Walking off together, I realized true sportsmanship shines brightest not when everything goes smoothly, but when partners adapt and keep their promise through pain.',
        zh: '并肩走下球场时，我领悟到真正的体育精神最闪耀的时刻，不是一切顺风顺水之时，而是搭档彼此补位、忍痛守约的时刻。',
        highlightWords: ['sportsmanship', 'adapt']
      }
    ],
    vocabNetwork: [
      {
        word: 'sloppy',
        phonetic: '/ˈslɒpi/',
        textbookRef: '人教版选择性必修一 Unit 3 P29',
        polysemyAndPos: 'adj. 马虎凌乱的，步法松懈的（footwork grew sloppy）。',
        wordFamily: 'slop (v. 泼出) → sloppy (adj.) → sloppily (adv.)',
        confusable: { pairs: 'sloppy（松懈马虎的） vs. sleepy（困倦的）', mnemonic: '跑动脚步拖泥带水（slop）= 动作不严谨（sloppy）。' },
        synonyms: 'careless, loose, messy',
        antonyms: 'crisp, disciplined, precise',
        collocations: 'sloppy footwork / sloppy work'
      },
      {
        word: 'seamless',
        phonetic: '/ˈsiːmləs/',
        textbookRef: '人教版选择性必修四 Unit 2 P18',
        polysemyAndPos: 'adj. 无缝衔接的，天衣无缝的（seamless rotations 轮转流畅）。',
        wordFamily: 'seam (n. 接缝) + -less (无) → seamless (adj.) → seamlessly (adv.)',
        confusable: { pairs: 'seamless（无缝衔接的） vs. endless（无尽的）', mnemonic: '没有（-less）接缝（seam）的配合 = 天衣无缝。' },
        synonyms: 'smooth, coordinated, fluid',
        antonyms: 'clumsy, awkward, disjointed',
        collocations: 'seamless rotations / seamless teamwork'
      },
      {
        word: 'forfeit',
        phonetic: '/ˈfɔːfɪt/',
        textbookRef: '人教版选择性必修三 Unit 4 P41',
        polysemyAndPos: 'n./v. 弃权，因犯规或退赛而丧失资格（end in a forfeit）。',
        wordFamily: 'forfeit (n./v.) → forfeiture (n. 丧失/弃权)',
        confusable: { pairs: 'forfeit（弃权认输） vs. profit（利润收益）', mnemonic: '体育比赛自动退出拱手相让即 forfeit。' },
        synonyms: 'withdrawal, surrender, default',
        antonyms: 'victory, contest, finish',
        collocations: 'end in a forfeit / forfeit a match'
      },
      {
        word: 'throb',
        phonetic: '/θrɒb/',
        textbookRef: '人教版选择性必修二 Unit 5 P53',
        polysemyAndPos: 'v. 一跳一跳地疼痛，剧烈跳动（wrist throbbed）。',
        wordFamily: 'throb (v./n.) → throbbing (adj. 抽痛的)',
        confusable: { pairs: 'throb（抽痛/脉动） vs. throw（投掷）', mnemonic: '读后续写伤痛描写高级替换词：my wrist throbbed slightly。' },
        synonyms: 'ache, pulse, pound',
        antonyms: 'soothe, ease',
        collocations: 'throb with pain / throbbing headache'
      },
      {
        word: 'subtly',
        phonetic: '/ˈsʌtli/',
        textbookRef: '人教版选择性必修一 Unit 4 P43',
        polysemyAndPos: 'adv. 巧妙细微地，不动声色地（subtly shifted）。',
        wordFamily: 'subtle (adj. 微妙的；注意 b 不发音) → subtly (adv.) → subtlety (n.)',
        confusable: { pairs: 'subtle（细微精妙的） vs. suitable（合适的）', mnemonic: '读音 /ˈsʌtl/ 中 b 静音，双打搭档不动声色补位最传神。' },
        synonyms: 'slightly, smoothly, tactfully',
        antonyms: 'obviously, clumsily',
        collocations: 'subtly shift / subtle hint'
      },
      {
        word: 'pivot',
        phonetic: '/ˈpɪvət/',
        textbookRef: '人教版选择性必修三 Unit 4 P42',
        polysemyAndPos: 'v. 以脚为轴迅速转身，转向；n. 支点，核心。',
        wordFamily: 'pivot (v./n.) → pivotal (adj. 关键枢纽的)',
        confusable: { pairs: 'pivot（转身/关键支点） vs. pilot（飞行员）', mnemonic: '球场上单脚蹬地转身用 pivot，开飞机是 pilot。' },
        synonyms: 'turn, spin, rotate',
        antonyms: 'freeze, stay rooted',
        collocations: 'pivot on one’s right foot / a pivotal moment'
      },
      {
        word: 'intercept',
        phonetic: '/ˌɪntəˈsept/',
        textbookRef: '人教版选择性必修一 Unit 2 P19',
        polysemyAndPos: 'v. 拦截，中途截击（intercept fast returns 截击快速回球）。',
        wordFamily: 'inter- (中间) + cept (拿/抓) → intercept (v.) → interception (n.)',
        confusable: { pairs: 'intercept（中途拦截） vs. interrupt（打断说话）', mnemonic: 'cept=抓，在半空中把球抓截下来就是 intercept。' },
        synonyms: 'block, cut off, catch',
        antonyms: 'miss, let pass',
        collocations: 'intercept returns / intercept a pass'
      },
      {
        word: 'erupt',
        phonetic: '/ɪˈrʌpt/',
        textbookRef: '人教版必修一 Unit 4 P54',
        polysemyAndPos: 'v. （欢呼/掌声/火山）突然爆发（erupt into cheers）。',
        wordFamily: 'e- (向外) + rupt (破) → erupt (v.) → eruption (n. 爆发)',
        confusable: { pairs: 'erupt（爆发） vs. disrupt（扰乱）', mnemonic: '读后续写高潮欢呼黄金搭配：bleachers erupted into cheers。' },
        synonyms: 'burst out, explode, break out',
        antonyms: 'hush, subside',
        collocations: 'erupt into cheers / erupt into applause'
      }
    ],
    syntaxDissections: [
      {
        id: 's09_09_syn1',
        sentence: 'Rather than forcing awkward backhand reaches, Zhou Yang subtly shifted half a step closer to cover the net corner, freeing me to pivot cleanly on my right foot.',
        zh: '我没有勉强用别扭的反手去够球，周洋则默契地向网前斜移半步帮我补防角球，让我能腾出空间用右脚干净利落地转身起跳。',
        segments: [
          { text: 'Rather than forcing awkward backhand reaches,', role: 'modifier', label: 'Rather than+动名词对比状语' },
          { text: 'Zhou Yang subtly shifted half a step closer to cover the net corner,', role: 'trunk', label: '主句核心动作（含不定式目的）' },
          { text: 'freeing me to pivot cleanly on my right foot.', role: 'modifier', label: '现在分词作自然结果状语' }
        ],
        trunkSummary: 'Zhou Yang shifted closer to cover the net corner',
        modifierSummary: 'Rather than 规避风险动作；freeing me to... 分词结果状语体现双打联动',
        gaokaoGrammarPoint: 'rather than 后接动名词及现在分词 freeing... 作结果状语',
        miniDrill: {
          prompt: '判断 freeing me to pivot 的逻辑主语。',
          answer: '逻辑主语是前面“周洋向网前斜移半步”这一调整站位的举动（或周洋的补位行为），解放了“我”的转身空间。',
          tip: '续写中常用“动作1, freeing/allowing sb. to 动作2”把两人的配合丝滑拧成一句话。'
        }
      },
      {
        id: 's09_09_syn2',
        sentence: 'Walking off together, I realized true sportsmanship shines brightest not when everything goes smoothly, but when partners adapt and keep their promise through pain.',
        zh: '并肩走下球场时，我领悟到真正的体育精神最闪耀的时刻，不是一切顺风顺水之时，而是搭档彼此补位、忍痛守约的时刻。',
        segments: [
          { text: 'Walking off together,', role: 'modifier', label: '现在分词短语作伴随时间状语' },
          { text: 'I realized', role: 'trunk', label: '主句主谓' },
          { text: 'true sportsmanship shines brightest not when everything goes smoothly,', role: 'clause', label: '宾语从句+not when时间对比' },
          { text: 'but when partners adapt and keep their promise through pain.', role: 'clause', label: 'but when递进升华主旨' }
        ],
        trunkSummary: 'I realized true sportsmanship shines brightest',
        modifierSummary: 'Walking off 伴随动作引出心理顿悟；not when... but when... 对称结构收束全篇主题',
        gaokaoGrammarPoint: '现在分词作时间伴随状语与 not when... but when... 主旨升华句式',
        miniDrill: {
          prompt: '分析 Walking off together 与主句主语 I 之间的主被动关系。',
          answer: '为主动伴随关系（I walked off together），故用现在分词 Walking。',
          tip: '续写结尾避免只用干瘪的一句“I learned a lesson”，加个离场动作 Walking off together 立刻更有画面感。'
        }
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 体育精神续写迁移 1',
        source: '看到搭档左腕缠着绷带登场，他默默调整站位守住了网前空档。',
        reference: 'Seeing his partner step onto the court with a bandaged left wrist, he quietly adjusted his position to cover the net gap.',
        keyPoints: [
          { label: '现在分词Seeing + 伴随with', patterns: ['seeing', 'bandaged'] },
          { label: '调整站位补防', patterns: ['adjusted', 'cover'] }
        ]
      },
      {
        directionLabel: '汉译英 · 体育精神续写迁移 2',
        source: '他小心避开我受伤的手腕，轻轻与我碰拳庆祝来之不易的胜利。',
        reference: 'Avoiding my injured wrist, he gently bumped fists with me to celebrate the hard-won victory.',
        keyPoints: [
          { label: '现在分词避开', patterns: ['avoiding', 'wrist'] },
          { label: '来之不易的胜利', patterns: ['hard-won victory', 'celebrate'] }
        ]
      }
    ]
  }
);

const SET_09 = {
  ...SET_09_META,
  passages: SET_09_PASSAGES
};

const SET_10_META = {
  paper_year: '2024',
  paper_region: '湖北名校联考模拟卷（二）',
  source_file_name: '2024年湖北名校联考模拟卷（二）英语精编卷.docx'
};

const SET_10_PASSAGES = [
  // =========================================================================
  // Set 10 - 01: Reading A (ecology_transport)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_01',
    sectionKey: 'reading_a',
    topicKey: 'ecology_transport',
    title: '湖区骑铁联乘绿色通勤卡指南（2024湖北名校联考二 阅读A篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

A

LakeLink Bike-Train Commuter Passes

To reduce car congestion around our city’s interconnected lake parks and suburban campuses, LakeLink Transit now offers integrated passes that combine light-rail rides with public bicycle rentals. Below is a quick guide for students and daily commuters.

Pass Options
• Day-Tripper Pass (18 yuan): Unlimited light-rail transfers across Zones 1–2 for 24 hours, plus three free 45-minute shared-bike rides. Ideal for weekend visitors exploring East Lake Greenway and nearby wetlands.
• Student Weekday Flex (65 yuan/month): Covers 40 light-rail trips from Monday to Friday and unlocks unlimited 30-minute bike hops between stations and school gates. Requires a valid student ID at registration.
• All-Week Green Pass (110 yuan/month): Unlimited rail rides seven days a week, 60-minute single bike sessions, and priority access to covered e-charging racks at major transfer hubs.

Bringing Your Own Folding Bike
Folded bicycles smaller than 130 cm × 70 cm × 40 cm travel free on all trains during off-peak hours (9:30 a.m.–4:30 p.m. and after 7:30 p.m.). Standard full-size bikes are not allowed inside rail carriages; instead, riders may lock them at staffed bike garages outside six hub stations for 2 yuan per day.

Smart Hub Services
Each major interchange station features solar-powered tire pumps, basic wrench stands, and dry lockers for helmets or raincoats. By linking rail speed with emission-free two-wheel miles, LakeLink saves an average commuter nearly 1.4 tons of carbon emissions annually.

21. How much does a student pay monthly for weekday rail trips and short bike hops?
A. 18 yuan.
B. 40 yuan.
C. 65 yuan.
D. 110 yuan.

22. Under what condition can a commuter carry a personal folding bike onto the train free of charge?
A. It is locked inside a station garage first.
B. It meets size limits and boards during off-peak hours.
C. It is registered with an All-Week Green Pass.
D. Its owner wears a helmet stored in a dry locker.

23. What convenience is available at every major LakeLink interchange station?
A. Free full-size bike rentals for 60 minutes.
B. Overnight repair workshops staffed by mechanics.
C. Solar air pumps and helmet storage lockers.
D. Indoor carriages reserved for standard bicycles.`,
    sentences: [
      {
        id: 's10_01_s1',
        en: 'To reduce car congestion around our city’s interconnected lake parks and suburban campuses, LakeLink Transit now offers integrated passes that combine light-rail rides with public bicycle rentals.',
        zh: '为缓解城市各互联湖泊公园及近郊校园周边的汽车拥堵，湖联交通现推出将轻轨乘车与公共单车租借合二为一的联乘通票。',
        highlightWords: ['congestion', 'integrated']
      },
      {
        id: 's10_01_s2',
        en: 'Student Weekday Flex covers 40 light-rail trips from Monday to Friday and unlocks unlimited 30-minute bike hops between stations and school gates.',
        zh: '学生工作日弹性卡包含周一至周五40次轻轨行程，并可不限次数在地铁站与校门之间进行30分钟以内的短途骑行接驳。',
        highlightWords: ['unlimited', 'register']
      },
      {
        id: 's10_01_s3',
        en: 'Folded bicycles smaller than 130 cm × 70 cm × 40 cm travel free on all trains during off-peak hours.',
        zh: '尺寸小于130厘米×70厘米×40厘米的折叠自行车，在非高峰时段可免费带上所有列车。',
        highlightWords: ['off-peak', 'carriage']
      },
      {
        id: 's10_01_s4',
        en: 'Standard full-size bikes are not allowed inside rail carriages; instead, riders may lock them at staffed bike garages outside six hub stations for 2 yuan per day.',
        zh: '标准全尺寸自行车禁止带入列车车厢；骑行者可改为将其停放在六个枢纽站外有专人值守的自行车库，每天仅需2元。',
        highlightWords: ['standard', 'hub']
      },
      {
        id: 's10_01_s5',
        en: 'Each major interchange station features solar-powered tire pumps, basic wrench stands, and dry lockers for helmets or raincoats.',
        zh: '每个主要换乘站均配有太阳能充气泵、基础扳手维修架以及用于存放头盔或雨衣的干燥储物柜。',
        highlightWords: ['interchange', 'solar-powered']
      },
      {
        id: 's10_01_s6',
        en: 'By linking rail speed with emission-free two-wheel miles, LakeLink saves an average commuter nearly 1.4 tons of carbon emissions annually.',
        zh: '通过将轻轨的高速度与零排放的两轮骑行里程相衔接，湖联通勤方案平均每年可为每位通勤者减少近1.4吨碳排放。',
        highlightWords: ['emission-free', 'annually']
      }
    ],
    vocabNetwork: [
      {
        word: 'congestion',
        phonetic: '/kənˈdʒestʃən/',
        textbookRef: '人教版选择性必修三 Unit 3 P30',
        polysemyAndPos: 'n. 交通拥堵，塞车；鼻塞（reduce car congestion）。',
        wordFamily: 'congest (v. 使拥挤) → congested (adj. 拥堵的) → congestion (n.)',
        confusable: { pairs: 'congestion（交通拥堵） vs. digestion（肠胃消化）', mnemonic: 'con-聚到一起 + gest运载 = 车流挤成一团（拥堵）。' },
        synonyms: 'traffic jam, gridlock, crowding',
        antonyms: 'smooth flow, clear road',
        collocations: 'curb traffic congestion / peak-hour congestion'
      },
      {
        word: 'integrated',
        phonetic: '/ˈɪntɪɡreɪtɪd/',
        textbookRef: '人教版选择性必修一 Unit 2 P14',
        polysemyAndPos: 'adj. 整合一体的，综合配套的（integrated passes）。',
        wordFamily: 'integrate (v. 整合融入) → integration (n.) → integrated (adj.)',
        confusable: { pairs: 'integrated（一体化的） vs. isolated（孤立分散的）', mnemonic: 'integr- 完整（integer整数），把两项出行合成一个整体。' },
        synonyms: 'combined, unified, all-in-one',
        antonyms: 'separate, fragmented',
        collocations: 'integrated passes / integrated transport'
      },
      {
        word: 'transfer',
        phonetic: '/ˈtrænsfɜː(r)/',
        textbookRef: '人教版必修一 Unit 2 P28',
        polysemyAndPos: 'n./v. 换乘，转乘（light-rail transfers）；转移。',
        wordFamily: 'transfer (v./n.) → transfer hub (换乘枢纽)',
        confusable: { pairs: 'transfer（换乘/转学） vs. transport（运输）', mnemonic: 'trans-跨越 + fer带 = 从一条线换乘到另一条线。' },
        synonyms: 'interchange, switch, connection',
        antonyms: 'direct route',
        collocations: 'unlimited transfers / transfer hub'
      },
      {
        word: 'off-peak',
        phonetic: '/ˌɒf ˈpiːk/',
        textbookRef: '人教版选择性必修一 Unit 2 P16',
        polysemyAndPos: 'adj. 非高峰时段的，错峰的（反义 peak hours 高峰时段）。',
        wordFamily: 'peak (n. 顶峰/高峰) → off-peak (adj. 避开高峰的)',
        confusable: { pairs: 'off-peak（非高峰的） vs. peak（高峰期的）', mnemonic: 'off 离开 + peak 尖峰 = 错开早晚高峰时段。' },
        synonyms: 'non-rush-hour, quiet-period',
        antonyms: 'peak, rush-hour',
        collocations: 'off-peak hours / off-peak fare'
      },
      {
        word: 'carriage',
        phonetic: '/ˈkærɪdʒ/',
        textbookRef: '人教版必修三 Unit 3 P31',
        polysemyAndPos: 'n. （火车/轻轨）车厢；四轮马车（rail carriages）。',
        wordFamily: 'carry (v. 运载) → carriage (n. 车厢；举止)',
        confusable: { pairs: 'carriage（列车车厢） vs. luggage（行李）', mnemonic: 'carry 载人走的厢体就是 carriage（注意 y 变 i 加 age）。' },
        synonyms: 'coach, railcar, compartment',
        antonyms: 'platform',
        collocations: 'inside rail carriages / quiet carriage'
      },
      {
        word: 'hub',
        phonetic: '/hʌb/',
        textbookRef: '人教版选择性必修四 Unit 3 P28',
        polysemyAndPos: 'n. 交通枢纽，中心地带（major transfer hubs）。',
        wordFamily: 'hub (n.) · hub station (枢纽站)',
        confusable: { pairs: 'hub（枢纽中心） vs. hut（简陋小屋）', mnemonic: '车轮中心轮毂叫 hub，四通八达的换乘中心也叫 hub。' },
        synonyms: 'center, interchange, node',
        antonyms: 'outskirts, dead end',
        collocations: 'transfer hub / transport hub'
      },
      {
        word: 'emission',
        phonetic: '/ɪˈmɪʃn/',
        textbookRef: '人教版选择性必修三 Unit 3 P26',
        polysemyAndPos: 'n. 排放，排放物（carbon emissions / emission-free 零排放）。',
        wordFamily: 'emit (v. 排放/发出) → emission (n.)',
        confusable: { pairs: 'emission（排放物） vs. omission（遗漏省略）', mnemonic: 'e-往外 + miss送 = 排出去的尾气即 emission。' },
        synonyms: 'discharge, exhaust, release',
        antonyms: 'absorption, capture',
        collocations: 'cut carbon emissions / zero-emission travel'
      },
      {
        word: 'annually',
        phonetic: '/ˈænjuəli/',
        textbookRef: '人教版必修二 Unit 2 P19',
        polysemyAndPos: 'adv. 每年地，一年一度地（1.4 tons annually）。',
        wordFamily: 'annual (adj. 每年的 / n. 年刊) → annually (adv.)',
        confusable: { pairs: 'annually（每年） vs. manually（手工地）', mnemonic: 'ann- 词根表“年”（anniversary周年），annually 即“每年”。' },
        synonyms: 'yearly, per year, every year',
        antonyms: 'daily, monthly',
        collocations: 'save annually / held annually'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_01_syn1',
        sentence: 'To reduce car congestion around our city’s interconnected lake parks and suburban campuses, LakeLink Transit now offers integrated passes that combine light-rail rides with public bicycle rentals.',
        zh: '为缓解城市各互联湖泊公园及近郊校园周边的汽车拥堵，湖联交通现推出将轻轨乘车与公共单车租借合二为一的联乘通票。',
        segments: [
          { text: 'To reduce car congestion around our city’s interconnected lake parks and suburban campuses,', role: 'modifier', label: '不定式目的状语' },
          { text: 'LakeLink Transit now offers integrated passes', role: 'trunk', label: '核心主干（主谓宾）' },
          { text: 'that combine light-rail rides with public bicycle rentals.', role: 'clause', label: 'that引导定语从句修饰passes' }
        ],
        trunkSummary: 'LakeLink Transit offers integrated passes',
        modifierSummary: '句首不定式点出环保降堵目的；that 定语从句解释 integrated 的具体含义',
        gaokaoGrammarPoint: '不定式目的状语 + that 限制性定语从句与 combine A with B 搭配',
        miniDrill: {
          prompt: '找出定语从句中的谓语动词 combine 为何使用原形（复数形式）。',
          answer: '关系代词 that 指代先行词复数名词 integrated passes，故从句谓语用复数原形 combine。',
          tip: '阅读应用文首段通常用“To + 目的, 机构 + offers + 产品 that...”直接给出核心背景。'
        }
      },
      {
        id: 's10_01_syn2',
        sentence: 'Standard full-size bikes are not allowed inside rail carriages; instead, riders may lock them at staffed bike garages outside six hub stations for 2 yuan per day.',
        zh: '标准全尺寸自行车禁止带入列车车厢；骑行者可改为将其停放在六个枢纽站外有专人值守的自行车库，每天仅需2元。',
        segments: [
          { text: 'Standard full-size bikes are not allowed inside rail carriages;', role: 'trunk', label: '分号前否定规则分句' },
          { text: 'instead, riders may lock them at staffed bike garages outside six hub stations', role: 'trunk', label: 'instead引出替代方案分句' },
          { text: 'for 2 yuan per day.', role: 'modifier', label: '费用介词短语' }
        ],
        trunkSummary: 'full-size bikes are not allowed; instead, riders may lock them at garages',
        modifierSummary: '分号+instead 连接“禁带入内”与“站外寄存”两种规则；staffed 过去分词作前置定语',
        gaokaoGrammarPoint: '分号连接转折替代副词 instead 与过去分词作前置定语 staffed',
        miniDrill: {
          prompt: '说明 staffed bike garages 中 staffed 的含义及词性来源。',
          answer: 'staffed 由动词 staff（配备人员）的过去分词转化作形容词，意为“有专人值守管理的”。',
          tip: '注意区分名词 staff（全体职员）与动词用法（be staffed by）。'
        }
      }
    ],
    questions: [
      {
        qNo: '21',
        score: 2.5,
        typeTag: '细节查寻题',
        stem: 'How much does a student pay monthly for weekday rail trips and short bike hops?',
        options: [
          'A. 18 yuan.',
          'B. 40 yuan.',
          'C. 65 yuan.',
          'D. 110 yuan.'
        ],
        answer: 'C',
        evidenceQuote: 'Student Weekday Flex (65 yuan/month): Covers 40 light-rail trips from Monday to Friday and unlocks unlimited 30-minute bike hops...',
        paraphraseMap: 'monthly for weekday rail trips and short bike hops 直接对应 Student Weekday Flex (65 yuan/month)。',
        distractors: 'A项18元为单日通票；B项40是包含的轻轨乘车次数而非价格；D项110元为全周通用绿卡。',
        analysis: '由 Pass Options 第二条明确可知，学生工作日弹性卡为每月 65 元，涵盖周一至周五 40 次轻轨与无限次 30 分钟内单车短途接驳，故选C。'
      },
      {
        qNo: '22',
        score: 2.5,
        typeTag: '条件细节题',
        stem: 'Under what condition can a commuter carry a personal folding bike onto the train free of charge?',
        options: [
          'A. It is locked inside a station garage first.',
          'B. It meets size limits and boards during off-peak hours.',
          'C. It is registered with an All-Week Green Pass.',
          'D. Its owner wears a helmet stored in a dry locker.'
        ],
        answer: 'B',
        evidenceQuote: 'Folded bicycles smaller than 130 cm × 70 cm × 40 cm travel free on all trains during off-peak hours (9:30 a.m.–4:30 p.m. and after 7:30 p.m.).',
        paraphraseMap: 'meets size limits 对应 smaller than 130 cm × 70 cm × 40 cm；boards during off-peak hours 同义复现原文。',
        distractors: 'A项车库用于停放不得进车厢的标准全尺寸自行车；C项未要求必须办110元全周卡；D项头盔储物柜属于站内配套服务而非携车条件。',
        analysis: '根据 Bringing Your Own Folding Bike 部分，尺寸小于规定规格的折叠自行车在非高峰时段可免费乘车，即须同时满足尺寸限制与错峰时段两个条件，故选B。'
      },
      {
        qNo: '23',
        score: 2.5,
        typeTag: '细节归纳题',
        stem: 'What convenience is available at every major LakeLink interchange station?',
        options: [
          'A. Free full-size bike rentals for 60 minutes.',
          'B. Overnight repair workshops staffed by mechanics.',
          'C. Solar air pumps and helmet storage lockers.',
          'D. Indoor carriages reserved for standard bicycles.'
        ],
        answer: 'C',
        evidenceQuote: 'Each major interchange station features solar-powered tire pumps, basic wrench stands, and dry lockers for helmets or raincoats.',
        paraphraseMap: 'Solar air pumps 对应 solar-powered tire pumps；helmet storage lockers 对应 dry lockers for helmets。',
        distractors: 'A项60分钟免费骑行是110元全周卡的共享单车权益，非全尺寸自行车；B项“夜间技师驻店维修”过度编造，原文仅是自助基础扳手架；D项与禁止全尺寸车进车厢矛盾。',
        analysis: '由 Smart Hub Services 部分可知，各主要换乘站均配有太阳能充气泵、基础扳手架及头盔雨衣干燥储物柜，与C项吻合，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 绿色出行迁移 1',
        source: '将轻轨出行与共享单车相结合，能够有效减少城市道路拥堵和碳排放。',
        reference: 'Combining light-rail rides with shared bikes can effectively curb urban traffic congestion and carbon emissions.',
        keyPoints: [
          { label: '动名词结合结构', patterns: ['combining', 'with'] },
          { label: '遏制拥堵与排放', patterns: ['congestion', 'emissions'] }
        ]
      },
      {
        directionLabel: '汉译英 · 绿色出行迁移 2',
        source: '在便利出行与保护湖区生态环境之间取得平衡，对城市可持续发展至关重要。',
        reference: 'Striking a balance between travel convenience and lake ecology is vital for sustainable urban development.',
        keyPoints: [
          { label: '取得平衡', patterns: ['striking a balance', 'between'] },
          { label: '可持续发展', patterns: ['vital', 'sustainable'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 02: Reading B (charity_community)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_02',
    sectionKey: 'reading_b',
    topicKey: 'charity_community',
    title: '退休面包师免费向青年务工者传授烘焙技艺（2024湖北名校联考二 阅读B篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

B

At 8:30 every Tuesday and Thursday night, when most shops along Silver Pine Lane pull down their shutters, the warm smell of roasted wheat still drifts from Uncle Chen’s tiny corner bakery. Inside, a dozen young couriers, restaurant dishwashers, and convenience-store assistants stand around a flour-dusted pine table, sleeves rolled up, learning how to coax yeast and water into soft loaves.

Chen Guoqiang, sixty-seven, officially handed his daytime pastry counter over to his daughter two years ago after four decades of waking up at three in the morning. Retirement, however, left his hands restless. One rainy evening, he noticed two young delivery riders huddled under his doorway awning, eating cold steamed buns while waiting out a downpour. Both had moved from distant mountain counties and lived in cramped dorms without kitchens.

“Why not come inside and learn to make something warm?” Chen asked them the following week. What began as an informal evening with two shy teenagers soon turned into “Night Oven Class,” completely free of charge. Chen supplies the flour, butter, and electric ovens out of his own pension; his only rule is that students must clean every baking tray before leaving.

Unlike rushed online tutorials, Chen teaches slowly, guiding each apprentice’s palms to feel when dough turns silky and elastic. He also walks them through food-safety basics and bakery cost sheets so anyone wishing to switch careers can sit for a local pastry technician certificate. Over eighteen months, nine former learners have passed the exam and stepped into stable bakery positions—though Chen waves away praise whenever newspapers call.

“I’m not running a charity school,” Chen insists, brushing flour from his apron. “When I arrived in this city at nineteen, an old tailor lent me a dry corner and taught me how to mend a torn coat. A warm loaf in someone’s hands does more than fill a stomach—it tells a newcomer they belong here.” Before midnight, each young learner packs two fresh sesame buns into paper bags to share with roommates, carrying a pocketful of warmth down the quiet street.

24. What led Uncle Chen to start the evening bread-making classes?
A. His daughter needed trained assistants for the daytime shop.
B. He saw young migrant workers eating cold food outside in the rain.
C. He wanted to promote his new sesame bun recipe locally.
D. His retired neighbors asked for a quiet place to gather.

25. What are learners required to do in return for the free lessons?
A. Pay a small monthly fee for flour and butter.
B. Help deliver pastries on rainy evenings.
C. Wash and tidy every baking tray after class.
D. Take the local pastry certificate exam within a year.

26. Why does Chen share the memory of the old tailor in the last paragraph?
A. To complain about how hard city life used to be.
B. To show he is simply passing on kindness he once received.
C. To explain why he first learned tailoring before baking.
D. To encourage young riders to save money for their own shops.

27. Which of the following best describes Uncle Chen?
A. Strict and ambitious.
B. Quiet and lonely.
C. Generous and thoughtful.
D. Cautious and traditional.`,
    sentences: [
      {
        id: 's10_02_s1',
        en: 'Inside, a dozen young couriers, restaurant dishwashers, and convenience-store assistants stand around a flour-dusted pine table, sleeves rolled up, learning how to coax yeast and water into soft loaves.',
        zh: '屋里，十来位年轻的快递员、餐馆洗碗工和便利店店员挽起袖子，围在一张撒满面粉的松木桌旁，学习如何把酵母与清水揉醒成松软的面包。',
        highlightWords: ['courier', 'coax']
      },
      {
        id: 's10_02_s2',
        en: 'One rainy evening, he noticed two young delivery riders huddled under his doorway awning, eating cold steamed buns while waiting out a downpour.',
        zh: '一个雨夜，他注意到两名年轻的外卖骑手蜷缩在自家店门口的雨棚下，一边啃着凉馒头一边躲避倾盆大雨。',
        highlightWords: ['huddle', 'downpour']
      },
      {
        id: 's10_02_s3',
        en: 'Chen supplies the flour, butter, and electric ovens out of his own pension; his only rule is that students must clean every baking tray before leaving.',
        zh: '陈师傅自掏退休金提供面粉、黄油和电烤箱；他定下的唯一规矩是学员离开前必须把每个烤盘擦洗干净。',
        highlightWords: ['pension', 'tray']
      },
      {
        id: 's10_02_s4',
        en: 'Unlike rushed online tutorials, Chen teaches slowly, guiding each apprentice’s palms to feel when dough turns silky and elastic.',
        zh: '不同于节奏仓促的线上视频教程，陈师傅教得不紧不慢，手把手带着学徒用掌心感受面团何时变得光滑而富有弹性。',
        highlightWords: ['apprentice', 'elastic']
      },
      {
        id: 's10_02_s5',
        en: 'When I arrived in this city at nineteen, an old tailor lent me a dry corner and taught me how to mend a torn coat.',
        zh: '我十九岁刚来到这座城市时，一位老裁缝借给我一个干燥的角落安身，还教我怎么缝补破旧的外套。',
        highlightWords: ['tailor', 'mend']
      },
      {
        id: 's10_02_s6',
        en: 'A warm loaf in someone’s hands does more than fill a stomach—it tells a newcomer they belong here.',
        zh: '捧在手里的一块热面包不仅能填饱肚子——它还在告诉初来乍到的人，这里有属于你的一席之地。',
        highlightWords: ['belong', 'newcomer']
      }
    ],
    vocabNetwork: [
      {
        word: 'huddle',
        phonetic: '/ˈhʌdl/',
        textbookRef: '人教版必修三 Unit 4 P42',
        polysemyAndPos: 'v. 蜷缩成一团，挤在一起（huddled under an awning）。',
        wordFamily: 'huddle (v./n.) → huddled (adj. 挤成一团的)',
        confusable: { pairs: 'huddle（蜷缩挤在一起） vs. hurdle（跨栏障碍）', mnemonic: '天冷躲雨往一块儿挤（huddle），赛场跨过去的栏杆叫 hurdle。' },
        synonyms: 'crowd together, curl up, crouch',
        antonyms: 'scatter, spread out',
        collocations: 'huddle under an awning / huddle together for warmth'
      },
      {
        word: 'cramped',
        phonetic: '/kræmpt/',
        textbookRef: '人教版选择性必修四 Unit 2 P16',
        polysemyAndPos: 'adj. 狭窄拥挤的（cramped dorms 狭小的宿舍）。',
        wordFamily: 'cramp (n. 抽筋；约束 / v. 挤窄) → cramped (adj.)',
        confusable: { pairs: 'cramped（狭小拥挤的） vs. damp（潮湿的）', mnemonic: '房间小得让人抽筋（cramp）即 cramped。' },
        synonyms: 'tight, crowded, narrow',
        antonyms: 'spacious, roomy, airy',
        collocations: 'cramped dorms / cramped space'
      },
      {
        word: 'informal',
        phonetic: '/ɪnˈfɔːml/',
        textbookRef: '人教版必修一 Unit 1 P15',
        polysemyAndPos: 'adj. 非正式的，随和自在的（an informal evening）。',
        wordFamily: 'formal (adj. 正式的) → informal (adj.) → informally (adv.)',
        confusable: { pairs: 'informal（非正式的） vs. informative（信息丰富的）', mnemonic: 'in-不 + formal正式 = 轻松随和的非正式聚会。' },
        synonyms: 'casual, relaxed, friendly',
        antonyms: 'formal, official, stiff',
        collocations: 'an informal class / informal gathering'
      },
      {
        word: 'pension',
        phonetic: '/ˈpenʃn/',
        textbookRef: '人教版必修三 Unit 2 P17',
        polysemyAndPos: 'n. 养老金，退休金（out of his own pension）。',
        wordFamily: 'pension (n.) → pensioner (n. 领退休金者)',
        confusable: { pairs: 'pension（退休金） vs. passion（热情）', mnemonic: '退休后按月领取的生活费叫 pension，心头热爱叫 passion。' },
        synonyms: 'retirement pay, allowance',
        antonyms: 'salary, wage',
        collocations: 'out of one’s pension / state pension'
      },
      {
        word: 'apprentice',
        phonetic: '/əˈprentɪs/',
        textbookRef: '人教版选择性必修三 Unit 1 P4',
        polysemyAndPos: 'n. 学徒，徒弟；v. 使当学徒（each apprentice’s palms）。',
        wordFamily: 'apprentice (n./v.) → apprenticeship (n. 学徒期)',
        confusable: { pairs: 'apprentice（学徒） vs. appreciate（欣赏感激）', mnemonic: '跟师傅学手艺的新人叫 apprentice。' },
        synonyms: 'trainee, learner, beginner',
        antonyms: 'master, veteran, mentor',
        collocations: 'guide each apprentice / serve as an apprentice'
      },
      {
        word: 'elastic',
        phonetic: '/ɪˈlæstɪk/',
        textbookRef: '人教版选择性必修二 Unit 5 P54',
        polysemyAndPos: 'adj. 有弹性的，灵活的；n. 橡皮筋（dough turns elastic）。',
        wordFamily: 'elastic (adj./n.) → elasticity (n. 弹性)',
        confusable: { pairs: 'elastic（有弹性的） vs. plastic（塑料的）', mnemonic: '前面写过 elastic bandage（弹性绷带），面团揉到位也是 elastic！' },
        synonyms: 'springy, stretchy, flexible',
        antonyms: 'rigid, stiff, brittle',
        collocations: 'silky and elastic / elastic band'
      },
      {
        word: 'certificate',
        phonetic: '/səˈtɪfɪkət/',
        textbookRef: '人教版选择性必修四 Unit 5 P52',
        polysemyAndPos: 'n. 证书，资格执照（pastry technician certificate）。',
        wordFamily: 'certify (v. 证明发证) → certificate (n.) → certified (adj. 持证的)',
        confusable: { pairs: 'certificate（资格证书） vs. degree（学位）', mnemonic: '技工资格证常用 certificate，大学文凭常用 diploma/degree。' },
        synonyms: 'diploma, license, qualification',
        antonyms: 'disqualification',
        collocations: 'sit for a certificate / earn a certificate'
      },
      {
        word: 'belong',
        phonetic: '/bɪˈlɒŋ/',
        textbookRef: '人教版必修二 Unit 4 P41',
        polysemyAndPos: 'v. 属于，归属感（they belong here，无被动/进行时）。',
        wordFamily: 'belong (v.) → belonging (n. 归属感 a sense of belonging) → belongings (n. 随身财物)',
        confusable: { pairs: 'belong（属于） vs. long（渴望 long for）', mnemonic: '特别提醒高考常错：belong to 绝不可用被动语态或进行时！' },
        synonyms: 'fit in, have a place, feel at home',
        antonyms: 'feel alienated, be excluded',
        collocations: 'belong here / a sense of belonging'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_02_syn1',
        sentence: 'Inside, a dozen young couriers, restaurant dishwashers, and convenience-store assistants stand around a flour-dusted pine table, sleeves rolled up, learning how to coax yeast and water into soft loaves.',
        zh: '屋里，十来位年轻的快递员、餐馆洗碗工和便利店店员挽起袖子，围在一张撒满面粉的松木桌旁，学习如何把酵母与清水揉醒成松软的面包。',
        segments: [
          { text: 'Inside, a dozen young couriers, restaurant dishwashers, and convenience-store assistants stand around a flour-dusted pine table,', role: 'trunk', label: '主句核心主干（地点副词前置）' },
          { text: 'sleeves rolled up,', role: 'modifier', label: '独立主格结构（表伴随状态）' },
          { text: 'learning how to coax yeast and water into soft loaves.', role: 'modifier', label: '现在分词伴随状语+疑问词不定式' }
        ],
        trunkSummary: 'a dozen young workers stand around a pine table',
        modifierSummary: 'sleeves rolled up 独立主格细腻勾勒挽袖干活画面；learning... 表伴随动作',
        gaokaoGrammarPoint: '名词 + 过去分词构成的独立主格结构 sleeves rolled up',
        miniDrill: {
          prompt: '为什么 sleeves rolled up 中用 rolled 而不用 rolling？',
          answer: '独立主格逻辑主语 sleeves（袖子）与 roll up（卷起）为被动关系（袖子被卷起来），故用过去分词 rolled。',
          tip: '如果带了 with，也可写成 with their sleeves rolled up，是续写与人物描写高频句式。'
        }
      },
      {
        id: 's10_02_syn2',
        sentence: 'He also walks them through food-safety basics and bakery cost sheets so anyone wishing to switch careers can sit for a local pastry technician certificate.',
        zh: '他还逐一讲解食品安全常识和饼房成本核算表，让任何希望转行发展的年轻人都能去报考当地的西点师技能证书。',
        segments: [
          { text: 'He also walks them through food-safety basics and bakery cost sheets', role: 'trunk', label: '主句核心主干（walk sb. through手把手讲解）' },
          { text: 'so anyone wishing to switch careers can sit for a local pastry technician certificate.', role: 'clause', label: 'so目的状语从句（含wishing后置定语）' }
        ],
        trunkSummary: 'He walks them through basics and cost sheets',
        modifierSummary: 'walk sb. through 表耐心带教；so 引导目的结果从句，内嵌现在分词短语 wishing to...',
        gaokaoGrammarPoint: '现在分词短语 wishing to... 作后置定语修饰不定代词 anyone',
        miniDrill: {
          prompt: '解释 walk sb. through 在语境中的生动含义。',
          answer: '并非字面“带人走过”，而是固定表达“一步步耐心带领熟悉/讲解”。',
          tip: '遇到熟词新搭配，结合后面的宾语 basics and cost sheets 即可精准推知“手把手讲解”。'
        }
      }
    ],
    questions: [
      {
        qNo: '24',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'What led Uncle Chen to start the evening bread-making classes?',
        options: [
          'A. His daughter needed trained assistants for the daytime shop.',
          'B. He saw young migrant workers eating cold food outside in the rain.',
          'C. He wanted to promote his new sesame bun recipe locally.',
          'D. His retired neighbors asked for a quiet place to gather.'
        ],
        answer: 'B',
        evidenceQuote: 'One rainy evening, he noticed two young delivery riders huddled under his doorway awning, eating cold steamed buns while waiting out a downpour... “Why not come inside and learn to make something warm?”',
        paraphraseMap: 'young migrant workers eating cold food outside in the rain 对应 two young delivery riders huddled under his doorway awning, eating cold steamed buns while waiting out a downpour。',
        distractors: 'A项女儿接手了白天门店，文中未提缺帮手；C项推广芝麻包配方、D项退休邻居请求均无中生有。',
        analysis: '第二、三段交代起因：陈师傅雨夜看到两位外来打工青年躲在门口雨棚下啃冷馒头，便邀请他们进屋学做热乎面点，由此发展为夜间烘焙课，故选B。'
      },
      {
        qNo: '25',
        score: 2.5,
        typeTag: '细节理解题',
        stem: 'What are learners required to do in return for the free lessons?',
        options: [
          'A. Pay a small monthly fee for flour and butter.',
          'B. Help deliver pastries on rainy evenings.',
          'C. Wash and tidy every baking tray after class.',
          'D. Take the local pastry certificate exam within a year.'
        ],
        answer: 'C',
        evidenceQuote: 'Chen supplies the flour, butter, and electric ovens out of his own pension; his only rule is that students must clean every baking tray before leaving.',
        paraphraseMap: 'Wash and tidy every baking tray after class 同义替换 clean every baking tray before leaving。',
        distractors: 'A项面粉黄油全由陈师傅自掏退休金提供；B项帮忙送餐未提及；D项考证只是有转行意愿者的自愿选择，并非硬性要求。',
        analysis: '第三段明确说明，陈师傅定下的唯一规矩就是学员离开前必须把每个烤盘清理干净，故选C。'
      },
      {
        qNo: '26',
        score: 2.5,
        typeTag: '推理意图题',
        stem: 'Why does Chen share the memory of the old tailor in the last paragraph?',
        options: [
          'A. To complain about how hard city life used to be.',
          'B. To show he is simply passing on kindness he once received.',
          'C. To explain why he first learned tailoring before baking.',
          'D. To encourage young riders to save money for their own shops.'
        ],
        answer: 'B',
        evidenceQuote: '“I’m not running a charity school,” Chen insists... “When I arrived in this city at nineteen, an old tailor lent me a dry corner and taught me how to mend a torn coat...”',
        paraphraseMap: '他婉拒赞誉并回忆自己十九岁受老裁缝收留教手艺的往事，说明自己只是在传递当年收到的善意。',
        distractors: 'A项“抱怨往昔艰难”曲解情感；C项并非真为了解释职业经历；D项鼓励存钱开店文中未提。',
        analysis: '末段陈师傅谦逊表示自己不是办慈善学校，而是回想起当年初进城时老裁缝给过他遮风角落与修补手艺，体现了他将曾经获得的温暖接力传递给他人的初心，故选B。'
      },
      {
        qNo: '27',
        score: 2.5,
        typeTag: '人物性格题',
        stem: 'Which of the following best describes Uncle Chen?',
        options: [
          'A. Strict and ambitious.',
          'B. Quiet and lonely.',
          'C. Generous and thoughtful.',
          'D. Cautious and traditional.'
        ],
        answer: 'C',
        evidenceQuote: 'Chen supplies the flour, butter, and electric ovens out of his own pension... teaches slowly... walks them through food-safety basics and bakery cost sheets... tells a newcomer they belong here.',
        paraphraseMap: '自掏退休金免费授课体现 Generous（慷慨）；兼顾食安、成本核算与归属感，让学员带点心分给室友体现 thoughtful（体贴周到）。',
        distractors: 'A项“严苛有野心”不符合他温和不图回报的形象；B项他虽退休手痒却热心助人，非“孤僻”；D项教成本表与考证说明他并不守旧。',
        analysis: '陈师傅不仅慷慨自费提供原料，而且体贴照顾外来青年的自尊与长远生计，并用热面包赋予归属感，充分展现了“慷慨且周到体贴（Generous and thoughtful）”的品质，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 社区温情迁移 1',
        source: '通过点滴日常善举传递温暖，他让初到城市的陌生人感受到了家的归属感。',
        reference: 'Passing on warmth through everyday acts of kindness, he gave newcomers to the city a true sense of belonging.',
        keyPoints: [
          { label: '传递温暖', patterns: ['passing on warmth', 'kindness'] },
          { label: '归属感', patterns: ['sense of belonging'] }
        ]
      },
      {
        directionLabel: '汉译英 · 社区温情迁移 2',
        source: '他耐心手把手指导学徒，让他们掌握一门能够自立谋生的扎实技艺。',
        reference: 'He patiently guided the apprentices step by step so that they could master a solid skill to support themselves.',
        keyPoints: [
          { label: '耐心指导学徒', patterns: ['guided', 'apprentices'] },
          { label: '掌握扎实技艺', patterns: ['master', 'skill'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 03: Reading C (social_media_literacy)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_03',
    sectionKey: 'reading_c',
    topicKey: 'social_media_literacy',
    title: '短视频快节奏如何干扰大脑记忆巩固（2024湖北名校联考二 阅读C篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

C

After thirty minutes of swiping through 15-second clips—a street cook flipping noodles, a science trick with dry ice, a golden retriever skating—many viewers put down their phones feeling oddly tired, yet struggle to name even three videos they just watched. Cognitive neuroscientists increasingly point to a simple cause: the hyper-fast jump between unrelated clips interrupts how the brain stabilizes new memories.

Forming a lasting memory takes more than seeing an image; it requires “consolidation,” a quiet biological process led by the hippocampus. When you finish reading a chapter or watching a single lecture, your brain briefly replays the sequence of ideas during the seconds of stillness that follow. That silent replay links fresh impressions to existing knowledge, much like mortar setting bricks into a wall.

Rapid-swipe feeds leave no room for that replay. Every swipe delivers an abrupt shift in tone, setting, and sound—known in memory labs as a sharp “event boundary.” In a 2023 experiment at a cognitive research center, volunteers watched educational facts either in five-minute connected talks or split into twenty rapid unrelated clips. An hour later, both groups claimed they had felt equally engaged, yet the rapid-swipe group recalled 38 percent fewer key details and frequently mixed up which fact belonged to which topic.

Researchers stress that short videos themselves are not the villain; the trouble lies in back-to-back automatic switching without pause. Fortunately, small digital habits can protect deep recall. Pausing the feed for two minutes after an informative clip—looking out a window or jotting a single line in a notebook—gives the hippocampus space to lock the idea in place. In an economy built to keep thumbs moving, choosing a deliberate pause may be the sharpest study tool students have.

28. Why do viewers often forget most of the short clips they just scrolled through?
A. Their eyes become too tired to read onscreen captions.
B. Constant topic jumps cut off the brain’s memory-setting pause.
C. Funny animal clips erase serious scientific facts intentionally.
D. Most 15-second videos lack clear sound or visual quality.

29. Why does the author mention “mortar setting bricks into a wall” in Paragraph 2?
A. To explain how silent brain replay secures new memories.
B. To show why studying in a quiet brick library improves focus.
C. To compare long textbooks with short lecture slides.
D. To describe how long-term memories gradually fade away.

30. What did the 2023 experiment reveal about the rapid-swipe group?
A. They noticed right away that their memory was dropping.
B. They spent less time watching the educational facts.
C. They felt just as attentive but remembered noticeably less.
D. They preferred short clips to five-minute talks afterward.

31. What practical advice do researchers offer in the last paragraph?
A. Delete all short-video apps during school terms.
B. Watch clips at double speed to save study time.
C. Take a brief screen-free pause after useful clips.
D. Avoid taking notes until watching twenty clips in a row.`,
    sentences: [
      {
        id: 's10_03_s1',
        en: 'Cognitive neuroscientists increasingly point to a simple cause: the hyper-fast jump between unrelated clips interrupts how the brain stabilizes new memories.',
        zh: '认知神经科学家越来越多地指出一个简单原因：毫无关联的视频片段之间超高速切换，打断了大脑固化新记忆的过程。',
        highlightWords: ['cognitive', 'stabilize']
      },
      {
        id: 's10_03_s2',
        en: 'When you finish reading a chapter or watching a single lecture, your brain briefly replays the sequence of ideas during the seconds of stillness that follow.',
        zh: '当你读完一章书或看完一节完整的讲座时，大脑会在随后的几秒静默中短暂回放刚才的思路序列。',
        highlightWords: ['sequence', 'stillness']
      },
      {
        id: 's10_03_s3',
        en: 'That silent replay links fresh impressions to existing knowledge, much like mortar setting bricks into a wall.',
        zh: '这种无声回放把新鲜印象与已有知识粘合在一起，恰似砂浆把一块块砖砌牢成墙。',
        highlightWords: ['impression', 'mortar']
      },
      {
        id: 's10_03_s4',
        en: 'An hour later, both groups claimed they had felt equally engaged, yet the rapid-swipe group recalled 38 percent fewer key details and frequently mixed up which fact belonged to which topic.',
        zh: '一小时后，两组受试者都自称刚才同样专注投入，但快速滑屏组回忆出的关键细节少了38%，而且频繁把不同主题的知识点张冠李戴。',
        highlightWords: ['engaged', 'recall']
      },
      {
        id: 's10_03_s5',
        en: 'Pausing the feed for two minutes after an informative clip—looking out a window or jotting a single line in a notebook—gives the hippocampus space to lock the idea in place.',
        zh: '看完一条有收获的短片后暂停推送两分钟——望望窗外或在笔记本上记下一句话——能给海马体留出空间，把新概念稳稳锁进记忆里。',
        highlightWords: ['informative', 'jot']
      },
      {
        id: 's10_03_s6',
        en: 'In an economy built to keep thumbs moving, choosing a deliberate pause may be the sharpest study tool students have.',
        zh: '在一个旨在让拇指不停滑动的注意力经济时代，主动选择有意识的停顿，或许正是学生手中最高效的学习利器。',
        highlightWords: ['deliberate', 'pause']
      }
    ],
    vocabNetwork: [
      {
        word: 'interrupt',
        phonetic: '/ˌɪntəˈrʌpt/',
        textbookRef: '人教版选择性必修二 Unit 2 P16',
        polysemyAndPos: 'v. 打断，中断（大脑记忆巩固过程/发言）。',
        wordFamily: 'inter- (中间) + rupt (断) → interrupt (v.) → interruption (n. 打断)',
        confusable: { pairs: 'interrupt（打断/中断） vs. interpret（口译/诠释）', mnemonic: 'rupt 是“断裂”（同 erupt 爆发），从中间切碎打断即 interrupt。' },
        synonyms: 'disrupt, break off, disturb',
        antonyms: 'continue, maintain, sustain',
        collocations: 'interrupt consolidation / without interruption'
      },
      {
        word: 'stabilize',
        phonetic: '/ˈsteɪbəlaɪz/',
        textbookRef: '人教版选择性必修三 Unit 3 P31',
        polysemyAndPos: 'v. 使稳固，稳定（stabilize new memories 固化记忆）。',
        wordFamily: 'stable (adj. 稳定的) → stability (n.) → stabilize (v.)',
        confusable: { pairs: 'stabilize（使稳固） vs. specialize（专攻）', mnemonic: 'stable 稳定的 + -ize 使 = 使记忆稳定下来。' },
        synonyms: 'anchor, solidify, lock in',
        antonyms: 'destabilize, weaken',
        collocations: 'stabilize memories / stabilize mood'
      },
      {
        word: 'consolidation',
        phonetic: '/kənˌsɒlɪˈdeɪʃn/',
        textbookRef: '人教版选择性必修二 Unit 1 P6',
        polysemyAndPos: 'n. 巩固，合并强化（memory consolidation 记忆巩固）。',
        wordFamily: 'solid (adj. 固体的/坚实的) → consolidate (v. 巩固) → consolidation (n.)',
        confusable: { pairs: 'consolidation（巩固强化） vs. consideration（考虑）', mnemonic: '词中藏着 solid（坚固的），把松散印象变坚固即 consolidation。' },
        synonyms: 'strengthening, reinforcement, cementing',
        antonyms: 'decay, fading, fragmentation',
        collocations: 'memory consolidation / consolidate knowledge'
      },
      {
        word: 'sequence',
        phonetic: '/ˈsiːkwəns/',
        textbookRef: '人教版选择性必修二 Unit 4 P43',
        polysemyAndPos: 'n. 序列，先后顺序（the sequence of ideas）。',
        wordFamily: 'sequ- (跟随) → sequence (n.) → sequential (adj. 按次序的)',
        confusable: { pairs: 'sequence（顺序序列） vs. consequence（后果）', mnemonic: '一步接一步排列叫 sequence，做完事后跟着来的叫 consequence（后果）。' },
        synonyms: 'order, chain, series',
        antonyms: 'disorder, randomness',
        collocations: 'sequence of ideas / in chronological sequence'
      },
      {
        word: 'abrupt',
        phonetic: '/əˈbrʌpt/',
        textbookRef: '人教版选择性必修一 Unit 4 P40',
        polysemyAndPos: 'adj. 突然的，生硬突兀的（an abrupt shift）。',
        wordFamily: 'ab- (离) + rupt (断) → abrupt (adj.) → abruptly (adv. 突然地)',
        confusable: { pairs: 'abrupt（突然生硬的） vs. corrupt（腐败损坏的）', mnemonic: '还是 rupt“断”，突然一下子断掉转向 = abrupt。' },
        synonyms: 'sudden, sharp, unexpected',
        antonyms: 'gradual, smooth, gentle',
        collocations: 'an abrupt shift / come to an abrupt end'
      },
      {
        word: 'recall',
        phonetic: '/rɪˈkɔːl/',
        textbookRef: '人教版选择性必修二 Unit 2 P14',
        polysemyAndPos: 'v./n. 回忆起，记起；召回（recalled 38% fewer details）。',
        wordFamily: 're- (回) + call (唤) → recall (v./n.)',
        confusable: { pairs: 'recall（回忆/召回） vs. remind（提醒别人想起）', mnemonic: '自己主动把记忆“唤回来”是 recall；别人或某物提醒你用 remind。' },
        synonyms: 'remember, retrieve, recollect',
        antonyms: 'forget, overlook',
        collocations: 'recall details / deep recall'
      },
      {
        word: 'informative',
        phonetic: '/ɪnˈfɔːmətɪv/',
        textbookRef: '人教版必修二 Unit 3 P32',
        polysemyAndPos: 'adj. 信息丰富的，增长见闻的（an informative clip）。',
        wordFamily: 'inform (v. 通知) → information (n.) → informative (adj.)',
        confusable: { pairs: 'informative（富含知识的） vs. informal（非正式的）', mnemonic: '有大量 information（知识信息）的短片即 informative。' },
        synonyms: 'educational, enlightening, instructive',
        antonyms: 'empty, meaningless',
        collocations: 'an informative talk / highly informative'
      },
      {
        word: 'deliberate',
        phonetic: '/dɪˈlɪbərət/',
        textbookRef: '人教版选择性必修四 Unit 2 P16',
        polysemyAndPos: 'adj. 有意识的，刻意安排的；从容不迫的（a deliberate pause）。',
        wordFamily: 'deliberate (adj./v. 慎重考虑) → deliberately (adv.)',
        confusable: { pairs: 'deliberate（刻意的/慎重的） vs. desperate（绝望拼命的）', mnemonic: '主动按下暂停键不是偶然，是有意为之（deliberate）。' },
        synonyms: 'intentional, conscious, purposeful',
        antonyms: 'accidental, mindless, automatic',
        collocations: 'choose a deliberate pause / deliberate effort'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_03_syn1',
        sentence: 'An hour later, both groups claimed they had felt equally engaged, yet the rapid-swipe group recalled 38 percent fewer key details and frequently mixed up which fact belonged to which topic.',
        zh: '一小时后，两组受试者都自称刚才同样专注投入，但快速滑屏组回忆出的关键细节少了38%，而且频繁把不同主题的知识点张冠李戴。',
        segments: [
          { text: 'An hour later, both groups claimed they had felt equally engaged,', role: 'trunk', label: '第一并列分句（主观感受）' },
          { text: 'yet the rapid-swipe group recalled 38 percent fewer key details', role: 'trunk', label: 'yet转折分句1（客观记忆下滑）' },
          { text: 'and frequently mixed up which fact belonged to which topic.', role: 'clause', label: 'and并列分句2（含which宾语从句）' }
        ],
        trunkSummary: 'both groups claimed they felt engaged, yet the rapid-swipe group recalled fewer details and mixed up facts',
        modifierSummary: 'yet 凸显“主观感觉专注”与“客观记忆大幅流失”的反差；which 引导宾语从句',
        gaokaoGrammarPoint: 'yet 对比转折与双疑问词 which... which... 引导的宾语从句',
        miniDrill: {
          prompt: '指出这句话中实验设计揭示的核心矛盾是什么。',
          answer: '主观沉浸感相同（equally engaged），但客观记忆留存与条理清晰度却大幅恶化（fewer details, mixed up）。',
          tip: '阅读C篇实验题最爱考“受试者以为自己专注了，但实验数据打脸了什么”。'
        }
      },
      {
        id: 's10_03_syn2',
        sentence: 'Pausing the feed for two minutes after an informative clip—looking out a window or jotting a single line in a notebook—gives the hippocampus space to lock the idea in place.',
        zh: '看完一条有收获的短片后暂停推送两分钟——望望窗外或在笔记本上记下一句话——能给海马体留出空间，把新概念稳稳锁进记忆里。',
        segments: [
          { text: 'Pausing the feed for two minutes after an informative clip', role: 'modifier', label: '动名词短语作主语' },
          { text: '—looking out a window or jotting a single line in a notebook—', role: 'modifier', label: '双破折号插入语举例说明' },
          { text: 'gives the hippocampus space to lock the idea in place.', role: 'trunk', label: '核心谓语与双宾语+不定式定语' }
        ],
        trunkSummary: 'Pausing the feed gives the hippocampus space to lock the idea in place',
        modifierSummary: '阅读时可先跳过双破折号内部举例，直抓动名词主语 Pausing 与单数谓语 gives 的对应',
        gaokaoGrammarPoint: '动名词短语作主语谓语用单数 gives 及双破折号插入语跳读技巧',
        miniDrill: {
          prompt: '双破折号之间的内容在语法上是否影响主句谓语 gives 的单复数？',
          answer: '不影响。双破折号内容只是补充列举“暂停期间可以做什么”，主语仍是单个动名词短语 Pausing the feed，因此谓语用单数 gives。',
          tip: '碰到“主语 —……— 谓语”结构时，先跨过破折号把主谓拼在一起读，长难句秒变短句。'
        }
      }
    ],
    questions: [
      {
        qNo: '28',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'Why do viewers often forget most of the short clips they just scrolled through?',
        options: [
          'A. Their eyes become too tired to read onscreen captions.',
          'B. Constant topic jumps cut off the brain’s memory-setting pause.',
          'C. Funny animal clips erase serious scientific facts intentionally.',
          'D. Most 15-second videos lack clear sound or visual quality.'
        ],
        answer: 'B',
        evidenceQuote: 'the hyper-fast jump between unrelated clips interrupts how the brain stabilizes new memories... Rapid-swipe feeds leave no room for that replay.',
        paraphraseMap: 'Constant topic jumps 对应 hyper-fast jump between unrelated clips；cut off the brain’s memory-setting pause 对应 interrupts how the brain stabilizes new memories 与 leave no room for that replay。',
        distractors: 'A项“眼睛累到看不清字幕”未提及；C项动物视频并非故意擦除科学知识，只是切换导致记忆边界干扰；D项画质音质差无中生有。',
        analysis: '第一、二段指出，不相关视频的高速切换打断了大脑需要的静默回放巩固窗口，使印象无法稳定保留，故选B。'
      },
      {
        qNo: '29',
        score: 2.5,
        typeTag: '类比理解题',
        stem: 'Why does the author mention “mortar setting bricks into a wall” in Paragraph 2?',
        options: [
          'A. To explain how silent brain replay secures new memories.',
          'B. To show why studying in a quiet brick library improves focus.',
          'C. To compare long textbooks with short lecture slides.',
          'D. To describe how long-term memories gradually fade away.'
        ],
        answer: 'A',
        evidenceQuote: 'That silent replay links fresh impressions to existing knowledge, much like mortar setting bricks into a wall.',
        paraphraseMap: 'mortar setting bricks into a wall 比喻 silent replay 将新印象与旧知识粘合固化。',
        distractors: 'B项“砖墙图书馆”属望文生义；C项、D项均偏离 consolidation 粘合新旧知识的作用。',
        analysis: '作者用“砂浆把砖块砌牢成墙”形象比喻大脑的静默回放过程如何将零散新印象稳固接入原有知识体系，故选A。'
      },
      {
        qNo: '30',
        score: 2.5,
        typeTag: '实验结论题',
        stem: 'What did the 2023 experiment reveal about the rapid-swipe group?',
        options: [
          'A. They noticed right away that their memory was dropping.',
          'B. They spent less time watching the educational facts.',
          'C. They felt just as attentive but remembered noticeably less.',
          'D. They preferred short clips to five-minute talks afterward.'
        ],
        answer: 'C',
        evidenceQuote: 'An hour later, both groups claimed they had felt equally engaged, yet the rapid-swipe group recalled 38 percent fewer key details and frequently mixed up which fact belonged to which topic.',
        paraphraseMap: 'felt just as attentive 对应 claimed they had felt equally engaged；remembered noticeably less 对应 recalled 38 percent fewer key details。',
        distractors: 'A项与他们自认为 equally engaged 相反；B项未说观看时长更短；D项文中未调查实验后的偏好。',
        analysis: '第三段实验结果显示，快速滑屏组主观认为自己同样专心，但一小时后回忆出的关键细节少了38%，即专注错觉下的记忆显著流失，故选C。'
      },
      {
        qNo: '31',
        score: 2.5,
        typeTag: '细节建议题',
        stem: 'What practical advice do researchers offer in the last paragraph?',
        options: [
          'A. Delete all short-video apps during school terms.',
          'B. Watch clips at double speed to save study time.',
          'C. Take a brief screen-free pause after useful clips.',
          'D. Avoid taking notes until watching twenty clips in a row.'
        ],
        answer: 'C',
        evidenceQuote: 'Pausing the feed for two minutes after an informative clip—looking out a window or jotting a single line in a notebook—gives the hippocampus space to lock the idea in place.',
        paraphraseMap: 'Take a brief screen-free pause after useful clips 对应 Pausing the feed for two minutes after an informative clip—looking out a window or jotting a single line in a notebook。',
        distractors: 'A项“卸载所有应用”与文中 short videos themselves are not the villain 矛盾；B项倍速播放未提及；D项恰恰反对连刷二十条不暂停。',
        analysis: '末段作者给出明确可行的建议：看完有价值的短片后暂停两分钟，看窗外或顺手记笔记，给海马体留出巩固空间，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 媒介素养迁移 1',
        source: '在充满屏幕干扰的时代，学习后留出几分钟静默思考有助于重拾深度专注力。',
        reference: 'In an age of screen distractions, leaving a few quiet minutes after learning helps reclaim deep focus.',
        keyPoints: [
          { label: '动名词主语', patterns: ['leaving', 'quiet minutes'] },
          { label: '重拾专注力', patterns: ['reclaim deep focus'] }
        ]
      },
      {
        directionLabel: '汉译英 · 媒介素养迁移 2',
        source: '连续不断切换无关短视频会削弱大脑记住关键细节的能力。',
        reference: 'Switching nonstop between unrelated short clips weakens the brain’s ability to retain key details.',
        keyPoints: [
          { label: '不断切换', patterns: ['switching', 'unrelated'] },
          { label: '削弱记忆能力', patterns: ['weakens', 'retain'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 04: Reading D (space_science)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_04',
    sectionKey: 'reading_d',
    topicKey: 'space_science',
    title: '模拟火星红蓝LED光下培育可食用绿叶菜（2024湖北名校联考二 阅读D篇）',
    stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

D

If future astronauts spend months aboard a Mars transit ship or a lunar base, packaged freeze-dried meals alone will fall short. Vitamins slowly degrade during long storage, and fresh food requires far too much rocket fuel to ship from Earth. To bridge that gap, space agriculturalists are refining compact growth chambers that cultivate crisp lettuce, bok choy, and dwarf tomatoes under intense red and blue LEDs—giving orbital greenhouses their signature violet glow.

Why choose eerie purple light instead of ordinary white lamps? Green leaves reflect most green wavelengths—which is precisely why they appear green to human eyes—while chlorophyll absorbs red and blue light most greedily to drive photosynthesis. Inside a power-tight spacecraft where every watt comes from solar arrays and every extra degree of waste heat must be pumped outside, cutting out unused green wavelengths trims electricity demand by nearly a third. Red photons drive stem elongation and leaf expansion, while a measured share of blue light keeps plants compact and boosts protective antioxidants.

Still, growing greens under artificial Mars-simulated conditions brings subtle complications. Because hot air does not rise naturally in microgravity, stale moisture clings around leaf pores unless quiet fans circulate air constantly. Even more surprising, crews working under pure red-blue lighting often struggle to spot early yellow leaf spots—signs of nutrient trouble—because leaves look nearly black without green light. Modern chambers therefore mix in a modest band of white LEDs solely for human inspection.

Beyond nutrition, space biologists have found an unexpected harvest: mental relief. Astronauts orbiting Earth routinely report lingering by the glowing plant tray just to smell damp soil substitutes and watch fresh leaves unfold. As one veteran flight engineer noted after tasting her first space-grown radish, biting into something alive and crunchy reminds crew members that Earth’s rhythms can travel with them into the dark.

32. Why do space growth chambers rely mainly on red and blue LEDs rather than white lamps?
A. White lamps damage plant roots in zero gravity.
B. Red and blue wavelengths match what leaves absorb while saving power.
C. Astronauts sleep better under dim violet cabin lighting.
D. White LEDs fail to produce heat inside cold orbital modules.

33. What problem occurs when plants are inspected under pure red-blue light?
A. Fans blow stale moisture onto camera lenses.
B. Leaves absorb too many antioxidants and stop growing.
C. Crew members find it hard to detect early yellowing disease signs.
D. Dwarf tomatoes ripen much slower than leafy lettuce.

34. What extra benefit of space gardening does Paragraph 4 highlight?
A. Replacing solar arrays as a clean cabin power source.
B. Offering astronauts emotional comfort during long missions.
C. Recycling freeze-dried food packaging automatically.
D. Training flight engineers to build larger lunar greenhouses.

35. What is the author’s main purpose in writing the passage?
A. To warn against relying on freeze-dried meals on Earth.
B. To argue that Martian soil is ideal for growing leafy vegetables.
C. To explain the science and human value behind space-grown greens.
D. To compare the nutrition of space lettuce with Earth-grown radishes.`,
    sentences: [
      {
        id: 's10_04_s1',
        en: 'To bridge that gap, space agriculturalists are refining compact growth chambers that cultivate crisp lettuce, bok choy, and dwarf tomatoes under intense red and blue LEDs—giving orbital greenhouses their signature violet glow.',
        zh: '为弥补这一缺口，太空农业专家正在改进紧凑型植物培养舱，在强红蓝LED灯下培育爽脆生菜、小白菜和矮生番茄——这也让轨道温室呈现出标志性的紫红色光晕。',
        highlightWords: ['compact', 'signature']
      },
      {
        id: 's10_04_s2',
        en: 'Green leaves reflect most green wavelengths—which is precisely why they appear green to human eyes—while chlorophyll absorbs red and blue light most greedily to drive photosynthesis.',
        zh: '绿叶会反射掉大部分绿光波长——这正是人眼看到树叶呈绿色的原因——而叶绿素则最贪婪地吸收红光和蓝光来驱动光合作用。',
        highlightWords: ['wavelength', 'chlorophyll']
      },
      {
        id: 's10_04_s3',
        en: 'Inside a power-tight spacecraft where every watt comes from solar arrays and every extra degree of waste heat must be pumped outside, cutting out unused green wavelengths trims electricity demand by nearly a third.',
        zh: '在电力紧缺的航天器内部，每一瓦电能都来自太阳能电池板，每一度多余的废热都必须被泵排到舱外，剔除不被利用的绿光波段可将电力需求削减近三分之一。',
        highlightWords: ['trim', 'solar array']
      },
      {
        id: 's10_04_s4',
        en: 'Because hot air does not rise naturally in microgravity, stale moisture clings around leaf pores unless quiet fans circulate air constantly.',
        zh: '由于微重力环境下热空气不会自然上升，如果不靠静音风扇持续促使空气循环，滞留的湿气就会附着在叶片气孔周围。',
        highlightWords: ['microgravity', 'cling']
      },
      {
        id: 's10_04_s5',
        en: 'Even more surprising, crews working under pure red-blue lighting often struggle to spot early yellow leaf spots—signs of nutrient trouble—because leaves look nearly black without green light.',
        zh: '更令人意外的是，在纯红蓝光下照料作物的宇航员往往很难及时发现早期发黄的叶斑——那是营养失调的信号——因为缺少绿光照射时叶片看上去几乎呈黑色。',
        highlightWords: ['nutrient', 'spot']
      },
      {
        id: 's10_04_s6',
        en: 'As one veteran flight engineer noted after tasting her first space-grown radish, biting into something alive and crunchy reminds crew members that Earth’s rhythms can travel with them into the dark.',
        zh: '正如一位资深飞行工程师在品尝了她种出的第一颗太空萝卜后感叹的那样，咬下一口鲜活清脆的蔬菜，会提醒航天员地球的生命节律也能随他们一同奔赴深空幽暗之处。',
        highlightWords: ['veteran', 'crunchy']
      }
    ],
    vocabNetwork: [
      {
        word: 'degrade',
        phonetic: '/dɪˈɡreɪd/',
        textbookRef: '人教版选择性必修三 Unit 3 P28',
        polysemyAndPos: 'v. （营养/画质/环境）降解，退化，流失（vitamins slowly degrade）。',
        wordFamily: 'degrade (v.) → degradation (n. 退化/降解) → biodegradable (adj. 可生物降解的)',
        confusable: { pairs: 'degrade（退化/降解） vs. upgrade（升级）', mnemonic: 'de-向下 + grade等级 = 品质下降退化；up-向上是升级。' },
        synonyms: 'break down, deteriorate, decline',
        antonyms: 'preserve, strengthen, enrich',
        collocations: 'vitamins degrade / environmental degradation'
      },
      {
        word: 'compact',
        phonetic: '/kəmˈpækt/',
        textbookRef: '人教版选择性必修一 Unit 2 P18',
        polysemyAndPos: 'adj. 紧凑小巧的，占地小的；植株矮壮紧实的（compact chambers）。',
        wordFamily: 'compact (adj./v. 压紧) → compactness (n. 紧凑性)',
        confusable: { pairs: 'compact（紧凑小巧的） vs. impact（冲击影响）', mnemonic: 'com-一起 + pact压紧 = 压得紧实小巧（太空舱最爱 compact）。' },
        synonyms: 'space-saving, dense, neat',
        antonyms: 'bulky, sprawling, huge',
        collocations: 'compact growth chambers / keep plants compact'
      },
      {
        word: 'cultivate',
        phonetic: '/ˈkʌltɪveɪt/',
        textbookRef: '人教版选择性必修一 Unit 5 P50',
        polysemyAndPos: 'v. 培育种植（作物）；培养（习惯/思维）（cultivate crisp lettuce）。',
        wordFamily: 'cultivate (v.) → cultivation (n. 耕作/培养) → cultivated (adj.)',
        confusable: { pairs: 'cultivate（耕种/培养） vs. calculate（计算）', mnemonic: 'cult- 词根意为“耕作/培养”（同 agriculture），后引申为培养兴趣。' },
        synonyms: 'grow, raise, foster',
        antonyms: 'neglect, abandon',
        collocations: 'cultivate greens / cultivate curiosity'
      },
      {
        word: 'trim',
        phonetic: '/trɪm/',
        textbookRef: '人教版必修三 Unit 5 P56',
        polysemyAndPos: 'v. 削减（成本/需求），修剪；adj. 整洁利落的（trims electricity demand）。',
        wordFamily: 'trim (v./adj./n.)',
        confusable: { pairs: 'trim（修剪/削减开支） vs. slim（苗条的/微薄的）', mnemonic: '剪掉多余枝叶或剔除多余绿光波长都叫 trim（削减）。' },
        synonyms: 'cut, reduce, pare down',
        antonyms: 'expand, inflate, boost',
        collocations: 'trim electricity demand / trim budget'
      },
      {
        word: 'cling',
        phonetic: '/klɪŋ/',
        textbookRef: '人教版选择性必修四 Unit 3 P30',
        polysemyAndPos: 'v. 附着紧贴，紧紧抓住（cling-clung-clung；moisture clings）。',
        wordFamily: 'cling (v.) → clinging (adj. 紧贴的)',
        confusable: { pairs: 'cling（紧贴不散） vs. climb（攀爬）', mnemonic: '湿气（moisture）在无重力下粘在叶片气孔不肯离开即 cling to/around。' },
        synonyms: 'stick, adhere, hang on',
        antonyms: 'detach, disperse, drift away',
        collocations: 'cling around pores / cling to hope'
      },
      {
        word: 'nutrient',
        phonetic: '/ˈnjuːtriənt/',
        textbookRef: '人教版选择性必修一 Unit 5 P53',
        polysemyAndPos: 'n. 营养物质，养分；adj. 营养的（nutrient trouble）。',
        wordFamily: 'nutrition (n. 营养) → nutritious (adj. 有营养的) → nutrient (n.)',
        confusable: { pairs: 'nutrient（具体营养素） vs. nutrition（营养学/总营养）', mnemonic: '维生素、矿物质等具体成分用可数名词 nutrients。' },
        synonyms: 'nourishment, mineral, vitamin',
        antonyms: 'toxin, waste',
        collocations: 'nutrient trouble / absorb nutrients'
      },
      {
        word: 'modest',
        phonetic: '/ˈmɒdɪst/',
        textbookRef: '人教版选择性必修二 Unit 4 P41',
        polysemyAndPos: 'adj. 适度的，少量的（a modest band）；谦虚的。',
        wordFamily: 'modest (adj.) → modestly (adv.) → modesty (n. 谦逊)',
        confusable: { pairs: 'modest（适度的/谦虚的） vs. modern（现代的）', mnemonic: '一词多义高频考法：在科技文中 modest 常译为“适度少量的”，而非“谦虚”。' },
        synonyms: 'moderate, limited, small',
        antonyms: 'excessive, huge, boastful',
        collocations: 'a modest band of LEDs / modest improvement'
      },
      {
        word: 'veteran',
        phonetic: '/ˈvetərən/',
        textbookRef: '人教版必修三 Unit 4 P44',
        polysemyAndPos: 'adj. 经验丰富的，资深的；n. 老兵，老手（veteran engineer）。',
        wordFamily: 'veteran (n./adj.)',
        confusable: { pairs: 'veteran（资深老练的） vs. vegetarian（素食者）', mnemonic: '航天飞过多次的资深工程师叫 veteran，吃素的人叫 vegetarian。' },
        synonyms: 'experienced, seasoned, senior',
        antonyms: 'rookie, novice, newcomer',
        collocations: 'veteran flight engineer / veteran astronaut'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_04_syn1',
        sentence: 'Inside a power-tight spacecraft where every watt comes from solar arrays and every extra degree of waste heat must be pumped outside, cutting out unused green wavelengths trims electricity demand by nearly a third.',
        zh: '在电力紧缺的航天器内部，每一瓦电能都来自太阳能电池板，每一度多余的废热都必须被泵排到舱外，剔除不被利用的绿光波段可将电力需求削减近三分之一。',
        segments: [
          { text: 'Inside a power-tight spacecraft', role: 'modifier', label: '地点状语' },
          { text: 'where every watt comes from solar arrays and every extra degree of waste heat must be pumped outside,', role: 'clause', label: 'where引导双并列定语从句修饰spacecraft' },
          { text: 'cutting out unused green wavelengths', role: 'modifier', label: '动名词短语作主语' },
          { text: 'trims electricity demand by nearly a third.', role: 'trunk', label: '核心谓语与宾语' }
        ],
        trunkSummary: 'cutting out unused green wavelengths trims electricity demand by nearly a third',
        modifierSummary: '句首超长介词短语+双并列 where 定语从句铺垫严苛航天工程约束；主语为动名词短语',
        gaokaoGrammarPoint: 'where 引导复合地点定语从句与动名词主语单数谓语 trims',
        miniDrill: {
          prompt: '找出全句真正的主句主语和核心谓语动词。',
          answer: '主句主语是动名词短语 cutting out unused green wavelengths，核心谓语是 trims（削减）。',
          tip: '阅读超长科普句时，先用括号括出句首 Inside... 到逗号的整个环境状语（含其内部从句），主干立刻水落石出。'
        }
      },
      {
        id: 's10_04_syn2',
        sentence: 'As one veteran flight engineer noted after tasting her first space-grown radish, biting into something alive and crunchy reminds crew members that Earth’s rhythms can travel with them into the dark.',
        zh: '正如一位资深飞行工程师在品尝了她种出的第一颗太空萝卜后感叹的那样，咬下一口鲜活清脆的蔬菜，会提醒航天员地球的生命节律也能随他们一同奔赴深空幽暗之处。',
        segments: [
          { text: 'As one veteran flight engineer noted after tasting her first space-grown radish,', role: 'clause', label: 'As引导非限制性定语/方式从句' },
          { text: 'biting into something alive and crunchy', role: 'modifier', label: '动名词短语作主语（含后置定语）' },
          { text: 'reminds crew members', role: 'trunk', label: '核心谓语与宾语' },
          { text: 'that Earth’s rhythms can travel with them into the dark.', role: 'clause', label: 'that引导宾语从句（reminds sb. that）' }
        ],
        trunkSummary: 'biting into something alive and crunchy reminds crew members that Earth’s rhythms can travel with them',
        modifierSummary: 'As 引述权威亲历者；something alive and crunchy 复合不定代词形容词后置；the dark 形容词名词化指深空',
        gaokaoGrammarPoint: '复合不定代词后置定语 something alive and crunchy 与 remind sb. that 结构',
        miniDrill: {
          prompt: '说明 alive and crunchy 为何放在 something 后面。',
          answer: '形容词修饰复合不定代词（something/anything/nothing）时必须后置。',
          tip: '写作中想替换 fresh food，可用 something fresh and alive 提升地道感。'
        }
      }
    ],
    questions: [
      {
        qNo: '32',
        score: 2.5,
        typeTag: '因果细节题',
        stem: 'Why do space growth chambers rely mainly on red and blue LEDs rather than white lamps?',
        options: [
          'A. White lamps damage plant roots in zero gravity.',
          'B. Red and blue wavelengths match what leaves absorb while saving power.',
          'C. Astronauts sleep better under dim violet cabin lighting.',
          'D. White LEDs fail to produce heat inside cold orbital modules.'
        ],
        answer: 'B',
        evidenceQuote: 'chlorophyll absorbs red and blue light most greedily to drive photosynthesis... cutting out unused green wavelengths trims electricity demand by nearly a third.',
        paraphraseMap: 'match what leaves absorb 对应 chlorophyll absorbs red and blue light；saving power 对应 trims electricity demand by nearly a third。',
        distractors: 'A项白灯伤根部无中生有；C项紫光并非为助眠，反而第3段说只看紫光不方便检查；D项航天器发愁的是排走废热（waste heat）而非产热不足。',
        analysis: '第二段详细解释，绿叶反射绿光而高效吸收红光和蓝光用于光合作用，省去无用绿光波段可节约近三分之一电力并减少废热负荷，故选B。'
      },
      {
        qNo: '33',
        score: 2.5,
        typeTag: '细节推理题',
        stem: 'What problem occurs when plants are inspected under pure red-blue light?',
        options: [
          'A. Fans blow stale moisture onto camera lenses.',
          'B. Leaves absorb too many antioxidants and stop growing.',
          'C. Crew members find it hard to detect early yellowing disease signs.',
          'D. Dwarf tomatoes ripen much slower than leafy lettuce.'
        ],
        answer: 'C',
        evidenceQuote: 'crews working under pure red-blue lighting often struggle to spot early yellow leaf spots—signs of nutrient trouble—because leaves look nearly black without green light.',
        paraphraseMap: 'find it hard to detect early yellowing disease signs 对应 struggle to spot early yellow leaf spots—signs of nutrient trouble。',
        distractors: 'A项风扇吹散叶片滞留湿气是好事，未提吹雾镜头；B项抗氧化物是有益效果；D项未比较番茄与生菜的成熟速度。',
        analysis: '第三段指出，在纯红蓝光下没有绿光反射，叶片呈现近黑色，宇航员难以察觉早期发黄斑点等营养异常信号，因此需要掺入少量白光以便巡检，故选C。'
      },
      {
        qNo: '34',
        score: 2.5,
        typeTag: '段落主旨题',
        stem: 'What extra benefit of space gardening does Paragraph 4 highlight?',
        options: [
          'A. Replacing solar arrays as a clean cabin power source.',
          'B. Offering astronauts emotional comfort during long missions.',
          'C. Recycling freeze-dried food packaging automatically.',
          'D. Training flight engineers to build larger lunar greenhouses.'
        ],
        answer: 'B',
        evidenceQuote: 'Beyond nutrition, space biologists have found an unexpected harvest: mental relief. Astronauts orbiting Earth routinely report lingering by the glowing plant tray...',
        paraphraseMap: 'emotional comfort 对应 mental relief 及结尾感受到地球生命节律的慰藉。',
        distractors: 'A项植物不替代太阳能发电；C项回收包装、D项培训造更大温室均未提及。',
        analysis: '第四段首句即点题“除了营养外，还收获了意想不到的心理舒缓（mental relief）”，宇航员常在植物架旁驻足感受生机与地球节律，故选B。'
      },
      {
        qNo: '35',
        score: 2.5,
        typeTag: '写作目的题',
        stem: 'What is the author’s main purpose in writing the passage?',
        options: [
          'A. To warn against relying on freeze-dried meals on Earth.',
          'B. To argue that Martian soil is ideal for growing leafy vegetables.',
          'C. To explain the science and human value behind space-grown greens.',
          'D. To compare the nutrition of space lettuce with Earth-grown radishes.'
        ],
        answer: 'C',
        evidenceQuote: 'space agriculturalists are refining compact growth chambers... Why choose eerie purple light... Still, growing greens under artificial Mars-simulated conditions brings subtle complications... Beyond nutrition... mental relief.',
        paraphraseMap: '全文依次说明太空种菜的必要性、红蓝光节能原理、微重力与白光校准问题，以及对宇航员的心理价值，全面对应 science and human value。',
        distractors: 'A项警告地球饮食偏离太空背景；B项文中用“代土基质”而非吹捧火星土壤肥沃；D项并未对比生菜与萝卜营养。',
        analysis: '本文从光学节能原理、微重力工程挑战到宇航员心理慰藉，全面解读太空种植绿叶蔬菜背后的科学逻辑与人文价值，故选C。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 航天科研迁移 1',
        source: '通过在红蓝光下培育蔬菜，科学家们不仅节约了太空电力，也守护了航天员的身心健康。',
        reference: 'By cultivating vegetables under red and blue light, scientists not only save spacecraft electricity but also protect astronauts’ well-being.',
        keyPoints: [
          { label: '培育 + 光照条件', patterns: ['cultivating', 'red and blue'] },
          { label: 'not only... but also', patterns: ['not only', 'but also'] }
        ]
      },
      {
        directionLabel: '汉译英 · 航天科研迁移 2',
        source: '这些开拓性的实验为人类在深空长期驻留奠定了坚实基础。',
        reference: 'These pioneering experiments lay a solid foundation for long-term human presence in deep space.',
        keyPoints: [
          { label: '开拓性实验', patterns: ['pioneering', 'experiments'] },
          { label: '奠定坚实基础', patterns: ['lay a solid foundation'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 05: Seven-Choose-Five (health_wellbeing)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_05',
    sectionKey: 'seven_choose_five',
    topicKey: 'health_wellbeing',
    title: '45分钟学习块之间的护脊与护眼微休息（2024湖北名校联考二 七选五）',
    stem_text: `根据短文内容，从短文后的选项中选出能填入空白处的最佳选项。选项中有两项为多余选项。

Posture & Eye-Care Micro-Breaks Between 45-Minute Study Blocks

For high school students preparing for major exams, long hours bent over desks often lead to stiff necks, dry eyes, and fading afternoon focus. Yet taking a forty-minute nap after every single assignment is rarely realistic. ___36___ Spending just three to five minutes intentionally resetting your body between 45-minute study blocks can keep both your vision and posture fresh until evening.

• Rest your focusing muscles with distant light.
Staring at fine print or a glowing screen locks tiny eye muscles in constant tension. Every 45 minutes, stand near a window and look at an object at least twenty feet away—a rooftop, a distant tree, or passing clouds—for twenty full seconds. ___37___ Blinking slowly four or five times also spreads a fresh tear film across dry corneas.

• Undo “text-neck” against a flat wall.
Leaning forward toward math worksheets rounds the shoulders and strains the upper spine. Stand with your heels, shoulder blades, and the back of your head touching a classroom wall for thirty seconds while gently tucking your chin. ___38___ Once your chest opens up, deeper breaths reach your lungs naturally, clearing afternoon brain fog.

• Wake up stiff legs with a short water walk.
Sitting motionless slows blood circulation in your lower legs, which explains why feet feel heavy by third period. ___39___ Walking down the hallway to refill your bottle contracts calf muscles, boosts blood return, and gives your mind a clear boundary between subjects.

• Keep your break truly screen-free.
___40___ Scrolling through short news feeds or group chats during a five-minute pause forces your eyes to keep focusing at close range while overloading working memory. Save messages for scheduled meal hours, and let brief breaks stay quiet, physical, and restorative.

A. Keep a full bottle on the desk so you never have to leave your seat.
B. This brief distant gaze lets your eye lenses relax back into their natural shape.
C. The smartest fix is not quitting early, but adding brief, structured micro-breaks.
D. Checking your phone right after closing a workbook defeats the whole purpose.
E. Roll your shoulders back in five slow circles afterward to release lingering tightness.
F. Taking thirty-minute outdoor runs between every class is ideal for most teenagers.
G. Use the end of each block as a cue to stand up and take fifty slow steps.`,
    optionsPool: [
      'A. Keep a full bottle on the desk so you never have to leave your seat.',
      'B. This brief distant gaze lets your eye lenses relax back into their natural shape.',
      'C. The smartest fix is not quitting early, but adding brief, structured micro-breaks.',
      'D. Checking your phone right after closing a workbook defeats the whole purpose.',
      'E. Roll your shoulders back in five slow circles afterward to release lingering tightness.',
      'F. Taking thirty-minute outdoor runs between every class is ideal for most teenagers.',
      'G. Use the end of each block as a cue to stand up and take fifty slow steps.'
    ],
    sentences: [
      {
        id: 's10_05_s1',
        en: 'For high school students preparing for major exams, long hours bent over desks often lead to stiff necks, dry eyes, and fading afternoon focus.',
        zh: '对于备考大考的高中生而言，长时间伏案学习往往会导致颈部僵硬、眼睛干涩以及午后专注力下降。',
        highlightWords: ['fading', 'posture']
      },
      {
        id: 's10_05_s2',
        en: 'Spending just three to five minutes intentionally resetting your body between 45-minute study blocks can keep both your vision and posture fresh until evening.',
        zh: '在每45分钟学习时段之间花上三到五分钟有意识地让身体复位，就能让你的视力和体态一直保持清醒舒展到傍晚。',
        highlightWords: ['intentionally', 'reset']
      },
      {
        id: 's10_05_s3',
        en: 'Every 45 minutes, stand near a window and look at an object at least twenty feet away—a rooftop, a distant tree, or passing clouds—for twenty full seconds.',
        zh: '每隔45分钟，站到窗边眺望至少六米（二十英尺）以外的物体——比如屋顶、远树或飘过的云朵——坚持足足二十秒。',
        highlightWords: ['distant', 'blink']
      },
      {
        id: 's10_05_s4',
        en: 'Leaning forward toward math worksheets rounds the shoulders and strains the upper spine.',
        zh: '身体前倾凑近数学练习卷会让双肩内扣，并使上段脊柱承受过大压力。',
        highlightWords: ['strain', 'spine']
      },
      {
        id: 's10_05_s5',
        en: 'Walking down the hallway to refill your bottle contracts calf muscles, boosts blood return, and gives your mind a clear boundary between subjects.',
        zh: '走到走廊去接满水杯能促使小腿肌肉收缩、加快血液回流，同时在大脑中为不同学科切换划出清晰界限。',
        highlightWords: ['contract', 'boundary']
      },
      {
        id: 's10_05_s6',
        en: 'Save messages for scheduled meal hours, and let brief breaks stay quiet, physical, and restorative.',
        zh: '把回消息留到固定的吃饭时段，让短暂的课间休息始终保持安静、舒展身心且真正恢复精力。',
        highlightWords: ['restorative', 'schedule']
      }
    ],
    vocabNetwork: [
      {
        word: 'posture',
        phonetic: '/ˈpɒstʃə(r)/',
        textbookRef: '人教版选择性必修一 Unit 4 P38',
        polysemyAndPos: 'n. 坐姿，体态，姿势（keep posture fresh）。',
        wordFamily: 'posture (n./v. 摆姿势) → postural (adj. 姿势的)',
        confusable: { pairs: 'posture（体态坐姿） vs. gesture（手势动作）', mnemonic: 'pos- 放（position 位置），身体摆放的姿势是 posture；手做的动作是 gesture。' },
        synonyms: 'stance, bearing, alignment',
        antonyms: 'slouch, hunch',
        collocations: 'good sitting posture / reset one’s posture'
      },
      {
        word: 'strain',
        phonetic: '/streɪn/',
        textbookRef: '人教版选择性必修二 Unit 5 P52',
        polysemyAndPos: 'v. 过度劳损，拉伤；n. 压力，负担（strains the upper spine）。',
        wordFamily: 'strain (v./n.) → strained (adj. 紧张劳损的)',
        confusable: { pairs: 'strain（劳损/拉伤） vs. sprain（关节扭伤）', mnemonic: '肌肉脊柱长期拉扯劳损用 strain；脚踝手腕突然崴伤用 sprain。' },
        synonyms: 'overwork, stress, injure',
        antonyms: 'relieve, relax, ease',
        collocations: 'strain the spine / eye strain'
      },
      {
        word: 'tuck',
        phonetic: '/tʌk/',
        textbookRef: '人教版选择性必修一 Unit 4 P40',
        polysemyAndPos: 'v. 轻微内收（tucking your chin 收下巴）；把……塞进夹好。',
        wordFamily: 'tuck (v./n.)',
        confusable: { pairs: 'tuck（收拢/塞入） vs. duck（弯腰躲闪/鸭子）', mnemonic: '贴墙站立时收紧下巴即 tuck your chin。' },
        synonyms: 'pull in, draw back, fold',
        antonyms: 'poke out, thrust forward',
        collocations: 'tuck one’s chin / tuck a notebook under arm'
      },
      {
        word: 'circulation',
        phonetic: '/ˌsɜːkjəˈleɪʃn/',
        textbookRef: '人教版选择性必修二 Unit 3 P31',
        polysemyAndPos: 'n. 血液循环；空气流通；报刊发行量（slows blood circulation）。',
        wordFamily: 'circulate (v. 循环) → circulation (n.)',
        confusable: { pairs: 'circulation（血液循环） vs. calculation（计算）', mnemonic: 'circle 圆圈 → 血液在体内周而复始流动即 blood circulation。' },
        synonyms: 'flow, movement',
        antonyms: 'stagnation, blockage',
        collocations: 'boost blood circulation / poor circulation'
      },
      {
        word: 'contract',
        phonetic: '/kənˈtrækt/',
        textbookRef: '人教版选择性必修一 Unit 2 P17',
        polysemyAndPos: 'v. （肌肉）收缩，缩紧（/kənˈtrækt/）；n. 合同（/ˈkɒntrækt/）。',
        wordFamily: 'contract (v./n.) → contraction (n. 收缩)',
        confusable: { pairs: 'contract（收缩/合同） vs. contrast（对比反差）', mnemonic: 'con-往一起 + tract拉 = 肌肉往一块儿拉紧（收缩）。' },
        synonyms: 'tighten, flex, squeeze',
        antonyms: 'relax, expand, stretch',
        collocations: 'contract calf muscles / sign a contract'
      },
      {
        word: 'cue',
        phonetic: '/kjuː/',
        textbookRef: '人教版选择性必修二 Unit 2 P18',
        polysemyAndPos: 'n. 提示信号，触发线索（as a cue to stand up）。',
        wordFamily: 'cue (n./v. 给提示)',
        confusable: { pairs: 'cue（提示信号） vs. clue（破案线索）', mnemonic: '养成习惯需要一个“行动触发点（cue）”，比如45分钟铃响起身。' },
        synonyms: 'signal, prompt, trigger',
        antonyms: 'distraction',
        collocations: 'act as a cue / take one’s cue from'
      },
      {
        word: 'overload',
        phonetic: '/ˌəʊvəˈləʊd/',
        textbookRef: '人教版选择性必修二 Unit 1 P8',
        polysemyAndPos: 'v./n. 使超载，使信息过载（overloading working memory）。',
        wordFamily: 'over- (过度) + load (负荷) → overload (v./n.)',
        confusable: { pairs: 'overload（超负荷） vs. overlook（忽视/俯瞰）', mnemonic: '背负超过了（over）正常载重量（load）= 过载。' },
        synonyms: 'overwhelm, swamp, burden',
        antonyms: 'relieve, lighten, clear',
        collocations: 'overload working memory / information overload'
      },
      {
        word: 'restorative',
        phonetic: '/rɪˈstɔːrətɪv/',
        textbookRef: '人教版必修三 Unit 2 P20',
        polysemyAndPos: 'adj. 恢复精力的，滋养复原的（quiet and restorative）。',
        wordFamily: 'restore (v. 恢复) → restoration (n.) → restorative (adj.)',
        confusable: { pairs: 'restorative（恢复精力的） vs. repetitive（重复枯燥的）', mnemonic: '词根 restore（恢复精力），休息完让人满血复活的就是 restorative。' },
        synonyms: 'refreshing, healing, revitalizing',
        antonyms: 'exhausting, draining',
        collocations: 'restorative break / restorative sleep'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_05_syn1',
        sentence: 'Spending just three to five minutes intentionally resetting your body between 45-minute study blocks can keep both your vision and posture fresh until evening.',
        zh: '在每45分钟学习时段之间花上三到五分钟有意识地让身体复位，就能让你的视力和体态一直保持清醒舒展到傍晚。',
        segments: [
          { text: 'Spending just three to five minutes intentionally resetting your body between 45-minute study blocks', role: 'modifier', label: '动名词短语作主语（含spend+时间+doing）' },
          { text: 'can keep both your vision and posture fresh', role: 'trunk', label: '核心谓语+复合宾语（keep+O+adj.）' },
          { text: 'until evening.', role: 'modifier', label: '时间状语' }
        ],
        trunkSummary: 'Spending three to five minutes resetting your body can keep vision and posture fresh',
        modifierSummary: '动名词作主语内嵌 spend time (in) doing；keep + O + adj. 充当核心评价结构',
        gaokaoGrammarPoint: '动名词短语作主语与 keep + 宾语 + 形容词宾补结构',
        miniDrill: {
          prompt: '找出 resetting 的搭配来源以及 fresh 在句末的句法成分。',
          answer: 'resetting 为 spend + 时间 + (in) doing 中的动名词；fresh 为形容词作宾语补足语（keep both your vision and posture fresh）。',
          tip: '注意不能用副词 freshly，因为 keep + 宾语后需要形容词描述状态。'
        }
      },
      {
        id: 's10_05_syn2',
        sentence: 'Scrolling through short news feeds or group chats during a five-minute pause forces your eyes to keep focusing at close range while overloading working memory.',
        zh: '在五分钟课间休息时刷短新闻或群聊，会迫使眼睛继续近距离对焦，同时让工作记忆过载。',
        segments: [
          { text: 'Scrolling through short news feeds or group chats during a five-minute pause', role: 'modifier', label: '动名词短语作主语' },
          { text: 'forces your eyes to keep focusing at close range', role: 'trunk', label: '核心谓语+force sb./sth. to do' },
          { text: 'while overloading working memory.', role: 'modifier', label: 'while+现在分词作伴随状语' }
        ],
        trunkSummary: 'Scrolling through feeds forces your eyes to keep focusing',
        modifierSummary: '动名词作主语；while + doing 省略主语与 be 动词，与主句逻辑主语一致',
        gaokaoGrammarPoint: '连词 while + 现在分词短语作状语的省略结构',
        miniDrill: {
          prompt: '把 while overloading working memory 补全为完整状语从句。',
          answer: 'while it overloads working memory（其中 it 指代前文动名词主语 Scrolling through...）。',
          tip: '当从句主语与主句主语一致时，while/when/though 后常直接保留现在分词或过去分词。'
        }
      }
    ],
    questions: [
      {
        qNo: '36',
        score: 2.5,
        typeTag: '段中承接句',
        stem: '第36空逻辑定位',
        answer: 'C',
        evidenceQuote: 'Yet taking a forty-minute nap after every single assignment is rarely realistic. [36] Spending just three to five minutes intentionally resetting your body between 45-minute study blocks...',
        paraphraseMap: 'C项 The smartest fix is not quitting early, but adding brief, structured micro-breaks 承接“长睡不现实”，用 brief, structured micro-breaks 引出下句“3到5分钟微调整”。',
        distractors: 'F项建议“每节课间户外跑30分钟”同样不现实，与前句语境矛盾。',
        analysis: '空前先否定“每做完一项作业就睡40分钟”的不现实性，空后提出“在45分钟学习块之间花3–5分钟复位身体”。C项以“not... but adding brief, structured micro-breaks”精准承上启下，故选C。'
      },
      {
        qNo: '37',
        score: 2.5,
        typeTag: '因果阐释句',
        stem: '第37空逻辑定位',
        answer: 'B',
        evidenceQuote: 'stand near a window and look at an object at least twenty feet away... for twenty full seconds. [37] Blinking slowly four or five times also spreads a fresh tear film...',
        paraphraseMap: 'B项 This brief distant gaze lets your eye lenses relax back into their natural shape 中的 This brief distant gaze 精准复指前句“远眺20秒”，且与后句 also 形成护眼双步骤。',
        distractors: 'E项讲的是转肩膀缓解肩颈紧张，属于第二条护脊微休息，不可放在护眼段。',
        analysis: '空前给出远眺20英尺外20秒的操作指令，B项用 This brief distant gaze 复指前句并解释其科学原理（让晶状体恢复自然松弛状态），随后顺接 also 眨眼润眸，逻辑严谨，故选B。'
      },
      {
        qNo: '38',
        score: 2.5,
        typeTag: '动作顺承句',
        stem: '第38空逻辑定位',
        answer: 'E',
        evidenceQuote: 'Stand with your heels, shoulder blades, and the back of your head touching a classroom wall for thirty seconds while gently tucking your chin. [38] Once your chest opens up, deeper breaths reach your lungs naturally...',
        paraphraseMap: 'E项 Roll your shoulders back in five slow circles afterward to release lingering tightness 承接贴墙站立收下巴动作（afterward），随后打开胸腔（chest opens up）。',
        distractors: 'G项“起身慢走50步”属于第三条激活双腿血液循环的建议。',
        analysis: '本段聚焦纠正“低头驼背”，空前写贴墙站立30秒，E项用 afterward 衔接“随后向后绕肩五圈以释放残留紧绷感”，紧接着自然过渡到下句“一旦胸腔舒展开……”，衔接天衣无缝，故选E。'
      },
      {
        qNo: '39',
        score: 2.5,
        typeTag: '承上启下句',
        stem: '第39空逻辑定位',
        answer: 'G',
        evidenceQuote: 'Sitting motionless slows blood circulation in your lower legs... [39] Walking down the hallway to refill your bottle contracts calf muscles...',
        paraphraseMap: 'G项 Use the end of each block as a cue to stand up and take fifty slow steps 承接久坐循环变慢，并引出下句“沿着走廊去接水”。',
        distractors: 'A项“桌上放满水壶好不用离开座位”与本段主旨及下句 Walking down the hallway 完全相反！',
        analysis: '空前指出久坐使下肢血流变慢，空后直接描绘沿走廊步行去接水的益处。G项号召以每个学习段结束作为起身慢走50步的信号，完美衔接起身步行动作，故选G。'
      },
      {
        qNo: '40',
        score: 2.5,
        typeTag: '段落衔接句',
        stem: '第40空逻辑定位',
        answer: 'D',
        evidenceQuote: 'Keep your break truly screen-free. [40] Scrolling through short news feeds or group chats during a five-minute pause forces your eyes to keep focusing at close range...',
        paraphraseMap: 'D项 Checking your phone right after closing a workbook defeats the whole purpose 呼应小标题 screen-free，并引出下句“刷信息让眼睛继续近距离聚焦”的弊端。',
        distractors: 'F项建议每节课间户外跑30分钟，与“远离屏幕的五分钟微休息”无关。',
        analysis: '本段主题是保持休息时段真正远离屏幕，D项点明“一合上练习册就看手机会彻底破坏休息初衷”，随后具体解释刷动态对眼睛和工作记忆的双重负担，故选D。'
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 健康生活迁移 1',
        source: '在学习间隙养成定时起身远眺和拉伸的好习惯，能有效缓解眼部与颈部疲劳。',
        reference: 'Developing the habit of gazing into the distance and stretching during study breaks can effectively relieve eye and neck fatigue.',
        keyPoints: [
          { label: '养成习惯', patterns: ['habit', 'gazing'] },
          { label: '缓解疲劳', patterns: ['relieve', 'fatigue'] }
        ]
      },
      {
        directionLabel: '汉译英 · 健康生活迁移 2',
        source: '离开电子屏幕片刻，能让身心在紧张备考中真正恢复活力。',
        reference: 'Stepping away from digital screens briefly allows both body and mind to restore vitality during intense exam preparation.',
        keyPoints: [
          { label: '身心恢复活力', patterns: ['body and mind', 'vitality'] },
          { label: '短暂远离屏幕', patterns: ['screens', 'briefly'] }
        ]
      }
    ]
  }
];

// Append Set 10 passages 06..09 and export EXAM_SETS
SET_10_PASSAGES.push(
  // =========================================================================
  // Set 10 - 06: Cloze (culture_art)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_06',
    sectionKey: 'cloze',
    topicKey: 'culture_art',
    title: '随82岁非遗大师学习大漆推光技艺（2024湖北名校联考二 完形填空）',
    stem_text: `阅读下面短文，从每题所给的A、B、C、D四个选项中选出可以填入空白处的最佳选项。

When our cultural heritage club visited Master Tang’s riverside studio in Jingzhou, I expected to spend the afternoon sketching golden phoenix patterns with fine brushes. Instead, the eighty-two-year-old lacquerware artisan handed me a bucket of cool water and a block of black charcoal.

“Before a tray can glow like black jade, it must first learn ___41___,” Master Tang chuckled, pointing to a row of dark wooden plates coated in dried tree sap. Each plate had already received twelve thin coats of raw lacquer, cured slowly inside a damp cellar.

Our task that afternoon was polishing—the quietest, most ___42___ stage of Chu lacquer art. Dipping the charcoal into water, I began rubbing small circles across my test board. Within ten minutes, my shoulder ached, and the surface still looked dull and ___43___. Worse still, pressing too hard at one corner ___44___ the top red layer right down to the pale wood underneath.

Embarrassed, I offered to set the ruined board ___45___. Master Tang shook his head and sat beside me. “Haste leaves scratches; patience leaves ___46___,” he said gently, taking my wrist to slow my pace. “You don’t fight the lacquer with force—you ___47___ to what your fingertips hear.”

Following his rhythm, I eased my grip and dipped my hand more ___48___ into the water bucket. Gradually, the gritty noise beneath the charcoal softened into a silky whisper. After forty minutes of steady circles, the cloudy haze lifted, ___49___ a deep crimson warmth hidden beneath the black coat.

Next came the final magic: bare-palm polishing. Master Tang dabbed a single drop of clear vegetable oil onto his palm and rubbed the plate with ___50___ heat from his own skin. Under his weathered hand, the surface transformed into a ___51___ mirror that reflected the courtyard bamboo clearly.

When it was my turn, my palm felt warm and slightly tired, yet watching the soft gleam emerge under my fingers filled me with quiet ___52___. Master Tang wrapped my small plate in soft cloth, telling me that true craftsmanship rarely ___53___ in a hurry. Riding home along the river, I realized why this centuries-old art still ___54___ young hearts today: in a world obsessed with instant filters, real luster only comes to those willing to ___55___ down and polish layer by layer.

41. A. silence     B. speed       C. fame        D. victory
42. A. dangerous   B. demanding   C. humorous    D. expensive
43. A. foggy       B. colorful    C. tidy        D. bright
44. A. glued       B. painted     C. rubbed      D. folded
45. A. up          B. aside       C. off         D. forward
46. A. dust        B. noise       C. light       D. doubt
47. A. listen      B. shout       C. object      D. point
48. A. rarely      B. loosely     C. proudly     D. frequently
49. A. hiding      B. revealing   C. blocking    D. washing
50. A. gentle      B. sudden      C. freezing    D. harsh
51. A. cracked     B. curved      C. dark        D. rough
52. A. regret      B. pride       C. panic       D. envy
53. A. arrives     B. argues      C. waits       D. slips
54. A. warns       B. moves       C. bores       D. frightens
55. A. break       B. turn        C. slow        D. jump`,
    sentences: [
      {
        id: 's10_06_s1',
        en: 'When our cultural heritage club visited Master Tang’s riverside studio in Jingzhou, I expected to spend the afternoon sketching golden phoenix patterns with fine brushes.',
        zh: '当我们文化遗产社团探访唐大师在荆州的江畔工作室时，我原以为整个下午都会用细画笔描摹金色凤凰纹样。',
        highlightWords: ['heritage', 'sketch']
      },
      {
        id: 's10_06_s2',
        en: 'Each plate had already received twelve thin coats of raw lacquer, cured slowly inside a damp cellar.',
        zh: '每一只木盘都已在潮湿阴凉的窖室里慢干固化，先后髹涂了十二层生漆。',
        highlightWords: ['coat', 'cure']
      },
      {
        id: 's10_06_s3',
        en: 'Worse still, pressing too hard at one corner rubbed the top red layer right down to the pale wood underneath.',
        zh: '更糟的是，我在一角用力过猛，把表层朱漆一直磨穿到了底下浅色的木胎。',
        highlightWords: ['underneath', 'layer']
      },
      {
        id: 's10_06_s4',
        en: 'After forty minutes of steady circles, the cloudy haze lifted, revealing a deep crimson warmth hidden beneath the black coat.',
        zh: '均匀画圈打磨四十分钟后，表面的灰雾感渐渐散去，显露出藏在黑漆底下深沉温润的朱红光泽。',
        highlightWords: ['haze', 'reveal']
      },
      {
        id: 's10_06_s5',
        en: 'Master Tang dabbed a single drop of clear vegetable oil onto his palm and rubbed the plate with gentle heat from his own skin.',
        zh: '唐大师在掌心点上一滴清亮菜油，用自己皮肤传递的柔和体温轻揉盘面。',
        highlightWords: ['dab', 'gentle']
      },
      {
        id: 's10_06_s6',
        en: 'Riding home along the river, I realized why this centuries-old art still moves young hearts today: in a world obsessed with instant filters, real luster only comes to those willing to slow down and polish layer by layer.',
        zh: '沿着江岸骑车回家时，我明白为何这门传承数百年之久的技艺至今仍能打动年轻人的心：在一个沉迷一键滤镜的时代，真正温润的光华只属于愿意放慢脚步、逐层打磨的人。',
        highlightWords: ['obsessed', 'luster']
      }
    ],
    vocabNetwork: [
      {
        word: 'artisan',
        phonetic: '/ˌɑːtɪˈzæn/',
        textbookRef: '人教版选择性必修三 Unit 1 P4',
        polysemyAndPos: 'n. 手艺人，工匠，匠人（lacquerware artisan 漆器匠人）。',
        wordFamily: 'art (n.) → artisan (n. 工匠) → craftsmanship (n. 匠心手艺)',
        confusable: { pairs: 'artisan（手艺工匠） vs. artist（纯美术家）', mnemonic: '偏重传统手作漆器、陶瓷的师傅称为 artisan。' },
        synonyms: 'craftsman, master maker, skilled worker',
        antonyms: 'amateur, beginner',
        collocations: 'master artisan / wisdom of ancient artisans'
      },
      {
        word: 'demanding',
        phonetic: '/dɪˈmɑːndɪŋ/',
        textbookRef: '人教版选择性必修一 Unit 1 P6',
        polysemyAndPos: 'adj. 要求极高的，费时费力的，磨炼耐心的（demanding stage）。',
        wordFamily: 'demand (v./n. 要求) → demanding (adj. 严苛耗力的)',
        confusable: { pairs: 'demanding（要求高的/费力的） vs. commanding（居高临下/威严的）', mnemonic: '一个工艺对你“要求很多体力与耐心”即 demanding。' },
        synonyms: 'challenging, tough, exacting',
        antonyms: 'effortless, easy, undemanding',
        collocations: 'a demanding task / physically demanding'
      },
      {
        word: 'foggy',
        phonetic: '/ˈfɒɡi/',
        textbookRef: '人教版必修一 Unit 4 P51',
        polysemyAndPos: 'adj. 模糊发雾的，无光泽的（surface looked dull and foggy）。',
        wordFamily: 'fog (n. 雾) → foggy (adj. 有雾的/蒙翳不清的)',
        confusable: { pairs: 'foggy（雾蒙蒙的/模糊的） vs. glossy（光滑发亮的）', mnemonic: '未打磨好之前表面发乌像罩了一层雾（foggy）。' },
        synonyms: 'cloudy, hazy, misty',
        antonyms: 'clear, glossy, crystal-bright',
        collocations: 'dull and foggy / foggy morning'
      },
      {
        word: 'gritty',
        phonetic: '/ˈɡrɪti/',
        textbookRef: '人教版选择性必修三 Unit 4 P42',
        polysemyAndPos: 'adj. 有沙砾摩擦感的，粗糙的（gritty noise）；坚毅的。',
        wordFamily: 'grit (n. 细沙粒；毅力) → gritty (adj.)',
        confusable: { pairs: 'gritty（有砂砾感的/坚毅的） vs. pretty（漂亮的）', mnemonic: '木炭刚沾水磨漆面时发出沙沙粒响，正是 gritty。' },
        synonyms: 'sandy, rough, coarse',
        antonyms: 'silky, smooth',
        collocations: 'gritty noise / gritty determination'
      },
      {
        word: 'reveal',
        phonetic: '/rɪˈviːl/',
        textbookRef: '人教版选择性必修二 Unit 1 P4',
        polysemyAndPos: 'v. 显露出来，揭示呈现（revealing a deep crimson warmth）。',
        wordFamily: 'reveal (v.) → revelation (n. 揭示/启示)',
        confusable: { pairs: 'reveal（揭示显露） vs. relieve（缓解压力）', mnemonic: 're-反 + veal揭开面纱（同 veil）= 把隐藏之美显露出来。' },
        synonyms: 'uncover, expose, bring out',
        antonyms: 'conceal, hide, cover',
        collocations: 'reveal hidden beauty / reveal the truth'
      },
      {
        word: 'weathered',
        phonetic: '/ˈweðəd/',
        textbookRef: '人教版选择性必修三 Unit 1 P7',
        polysemyAndPos: 'adj. 饱经风霜的，长满岁月痕迹的（weathered hand）。',
        wordFamily: 'weather (n. 天气 v. 经受住风霜) → weathered (adj.)',
        confusable: { pairs: 'weathered（饱经沧桑的） vs. withered（枯萎干瘪的）', mnemonic: '经历数十年岁月洗礼的手掌用 weathered，花草枯萎用 withered。' },
        synonyms: 'aged, seasoned, worn',
        antonyms: 'youthful, smooth',
        collocations: 'weathered hands / weathered stone'
      },
      {
        word: 'emerge',
        phonetic: '/ɪˈmɜːdʒ/',
        textbookRef: '人教版选择性必修三 Unit 1 P2',
        polysemyAndPos: 'v. 浮现，显现，显露出来（soft gleam emerge）。',
        wordFamily: 'emerge (v.) → emergence (n. 出现/兴起) → emerging (adj. 新兴的)',
        confusable: { pairs: 'emerge（浮现显现） vs. merge（合并融合）', mnemonic: 'e-向外 + merge浸入 = 从深色漆面中浮现出来。' },
        synonyms: 'appear, surface, shine through',
        antonyms: 'vanish, fade, sink',
        collocations: 'emerge under fingers / emerge from darkness'
      },
      {
        word: 'obsessed',
        phonetic: '/əbˈsest/',
        textbookRef: '人教版选择性必修二 Unit 2 P19',
        polysemyAndPos: 'adj. 着迷的，痴迷执着的（obsessed with instant filters）。',
        wordFamily: 'obsess (v. 使着迷) → obsessed (adj.) → obsession (n. 痴迷)',
        confusable: { pairs: 'be obsessed with（沉迷于） vs. be possessed of（拥有）', mnemonic: '牢记固定介词搭配：be obsessed with...（对……着迷）。' },
        synonyms: 'fixated on, absorbed in, crazy about',
        antonyms: 'indifferent to, detached from',
        collocations: 'be obsessed with filters / obsessed with speed'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_06_syn1',
        sentence: 'After forty minutes of steady circles, the cloudy haze lifted, revealing a deep crimson warmth hidden beneath the black coat.',
        zh: '均匀画圈打磨四十分钟后，表面的灰雾感渐渐散去，显露出藏在黑漆底下深沉温润的朱红光泽。',
        segments: [
          { text: 'After forty minutes of steady circles,', role: 'modifier', label: '时间介词短语' },
          { text: 'the cloudy haze lifted,', role: 'trunk', label: '核心主干（主谓）' },
          { text: 'revealing a deep crimson warmth hidden beneath the black coat.', role: 'modifier', label: '现在分词作结果状语（含hidden过去分词定语）' }
        ],
        trunkSummary: 'the cloudy haze lifted',
        modifierSummary: 'revealing... 现在分词承接水磨散雾的视觉结果；hidden beneath... 修饰 warmth',
        gaokaoGrammarPoint: '现在分词 revealing 作结果状语与过去分词 hidden 作后置定语',
        miniDrill: {
          prompt: '判断 revealing 和 hidden 在句中各自与修饰词的主被动关系。',
          answer: 'revealing 表示“灰雾散去从而显露出……”，为主动结果关系；hidden 修饰 warmth，指“被藏在黑漆之下的温暖光泽”，为被动关系。',
          tip: '一个句子同时呈现 -ing 结果状语和 -ed 后置定语，是阅读B篇/完形/续写高雅描写的典范。'
        }
      },
      {
        id: 's10_06_syn2',
        sentence: 'Riding home along the river, I realized why this centuries-old art still moves young hearts today: in a world obsessed with instant filters, real luster only comes to those willing to slow down and polish layer by layer.',
        zh: '沿着江岸骑车回家时，我明白为何这门传承数百年之久的技艺至今仍能打动年轻人的心：在一个沉迷一键滤镜的时代，真正温润的光华只属于愿意放慢脚步、逐层打磨的人。',
        segments: [
          { text: 'Riding home along the river,', role: 'modifier', label: '现在分词作时间伴随状语' },
          { text: 'I realized', role: 'trunk', label: '主句主谓' },
          { text: 'why this centuries-old art still moves young hearts today:', role: 'clause', label: 'why引导宾语从句' },
          { text: 'in a world obsessed with instant filters, real luster only comes to those willing to slow down and polish layer by layer.', role: 'clause', label: '冒号解说从句（含obsessed/willing两处后置定语）' }
        ],
        trunkSummary: 'I realized why this art still moves young hearts',
        modifierSummary: 'Riding home 伴随动作；冒号后用 obsessed with 与 willing to 两处形容词短语作后置定语',
        gaokaoGrammarPoint: '形容词短语 obsessed with... 与 willing to... 作后置定语',
        miniDrill: {
          prompt: '指出 those willing to slow down 中的 those 指代什么，为何省略 who are。',
          answer: 'those 指代“那些人（people）”，willing to... 为形容词短语作后置定语，相当于定语从句 who are willing to... 的精简形式。',
          tip: '“those + 形容词短语/分词短语”在议论结尾与升华句中极为简洁有力。'
        }
      }
    ],
    questions: [
      { qNo: '41', score: 1, typeTag: '主题哲理名词', stem: '第41空', options: ['A. silence', 'B. speed', 'C. fame', 'D. victory'], answer: 'A', evidenceQuote: 'Before a tray can glow like black jade, it must first learn ___41___... Our task that afternoon was polishing—the quietest', paraphraseMap: '与下句 the quietest stage 呼应，漆盘发光前先要学会“静默沉淀（silence）”。', distractors: 'B速度与后文慢固化慢打磨相反；C名声、D胜利脱离手艺语境。', analysis: '下文紧接着说打磨是最安静的工序，唐大师比喻木盘先要学会“静气/沉静（silence）”，故选A。' },
      { qNo: '42', score: 1, typeTag: '形容词语境', stem: '第42空', options: ['A. dangerous', 'B. demanding', 'C. humorous', 'D. expensive'], answer: 'B', evidenceQuote: 'quietest, most ___42___ stage... my shoulder ached... pressing too hard ruined', paraphraseMap: '后文肩膀酸痛、极易磨穿木胎说明此工序极为“费力磨人/要求高（demanding）”。', distractors: 'A危险、C幽默、D昂贵均不能解释画圈磨到手酸的体验。', analysis: '仅仅打磨十分钟就肩膀酸痛且极易出错，可见推光打磨是楚式漆艺中最“磨人费神（demanding）”的步骤，故选B。' },
      { qNo: '43', score: 1, typeTag: '形容词搭配', stem: '第43空', options: ['A. foggy', 'B. colorful', 'C. tidy', 'D. bright'], answer: 'A', evidenceQuote: 'still looked dull and ___43___... Later: the cloudy haze lifted', paraphraseMap: '与下段 cloudy haze（灰雾感）同义复现，表面依然暗淡且“发雾蒙翳（foggy）”。', distractors: 'B色彩斑斓、C整洁、D明亮均与 dull 并列矛盾。', analysis: '由 dull（暗淡）及第五段 the cloudy haze（朦胧雾气）可知，起初表面显得暗淡而“发乌模糊（foggy）”，故选A。' },
      { qNo: '44', score: 1, typeTag: '动词细节', stem: '第44空', options: ['A. glued', 'B. painted', 'C. rubbed', 'D. folded'], answer: 'C', evidenceQuote: 'pressing too hard at one corner ___44___ the top red layer right down to the pale wood', paraphraseMap: 'rubbed... down to 用力过猛把表层漆“磨”穿露出了底木', distractors: 'A粘住、B涂漆、D折叠均不符水砂木炭打磨动作。', analysis: '前文说用木炭蘸水画圈“摩擦（rubbing）”，此处因一角用力太重把面层红漆直接“磨（rubbed）”破见木，故选C。' },
      { qNo: '45', score: 1, typeTag: '动词短语', stem: '第45空', options: ['A. up', 'B. aside', 'C. off', 'D. forward'], answer: 'B', evidenceQuote: 'Embarrassed, I offered to set the ruined board ___45___.', paraphraseMap: 'set... aside 把弄坏的木板放到一旁弃置', distractors: 'set up 建立、set off 出发、set forward 提出均不合“尴尬想放弃重来”动作。', analysis: '磨坏一块漆板后作者感到窘迫，主动提出把这块板“放到一边（aside）”，唐大师却摇头留下来指导，故选B。' },
      { qNo: '46', score: 1, typeTag: '对比名词', stem: '第46空', options: ['A. dust', 'B. noise', 'C. light', 'D. doubt'], answer: 'C', evidenceQuote: 'Haste leaves scratches; patience leaves ___46___', paraphraseMap: '与前文 glow / luster 呼应：急躁留下划痕，耐心留下“光华（light）”。', distractors: 'A灰尘、B噪音、D怀疑均为负面或非大漆推光追求的光泽效果。', analysis: '唐大师用工整对仗点明推光哲理：“急躁留下划痕；耐心留下光亮（light）”，故选C。' },
      { qNo: '47', score: 1, typeTag: '动介搭配', stem: '第47空', options: ['A. listen', 'B. shout', 'C. object', 'D. point'], answer: 'A', evidenceQuote: 'you ___47___ to what your fingertips hear', paraphraseMap: '与宾语从句中的 hear 形成精准复现：用心“倾听（listen）”指尖传来的声音', distractors: 'B喊叫、C反对、D指点均无法与 what your fingertips hear 搭配。', analysis: '由后文 what your fingertips hear 以及第五段 gritty noise softened into a silky whisper 可知，此处意为“倾听（listen to）”指尖的感觉，故选A。' },
      { qNo: '48', score: 1, typeTag: '副词逻辑', stem: '第48空', options: ['A. rarely', 'B. loosely', 'C. proudly', 'D. frequently'], answer: 'D', evidenceQuote: 'eased my grip and dipped my hand more ___48___ into the water bucket', paraphraseMap: '水磨时需更“频繁（frequently）”蘸水保持润滑以消去沙砾噪感', distractors: 'A很少、B松散地（不修饰蘸水频率）、C自豪地均不符工艺改进动作。', analysis: '放轻握力并更“频繁地（frequently）”把手伸进水桶蘸水润滑，木炭下的粗糙声响才渐渐变柔和，故选D。' },
      { qNo: '49', score: 1, typeTag: '动词对比', stem: '第49空', options: ['A. hiding', 'B. revealing', 'C. blocking', 'D. washing'], answer: 'B', evidenceQuote: 'the cloudy haze lifted, ___49___ a deep crimson warmth hidden beneath', paraphraseMap: '灰雾散去，“显露出（revealing）”隐藏在底下的深邃朱红', distractors: 'A隐藏、C阻挡、D清洗均与 haze lifted 反义冲突。', analysis: '表层雾气退去后，自然“显露出（revealing）”黑漆底下掩藏的朱红暖意，与 hidden 构成反义呼应，故选B。' },
      { qNo: '50', score: 1, typeTag: '形容词搭配', stem: '第50空', options: ['A. gentle', 'B. sudden', 'C. freezing', 'D. harsh'], answer: 'A', evidenceQuote: 'rubbed the plate with ___50___ heat from his own skin', paraphraseMap: '掌心体温是“温和柔润的（gentle）”热量', distractors: 'B突然、C冰冷（与heat矛盾）、D刺眼严酷均不符人手体温。', analysis: '大师用掌心皮肤自身的“柔和（gentle）”温度轻推漆面，故选A。' },
      { qNo: '51', score: 1, typeTag: '形容词特征', stem: '第51空', options: ['A. cracked', 'B. curved', 'C. dark', 'D. rough'], answer: 'C', evidenceQuote: 'glow like black jade... transformed into a ___51___ mirror that reflected the courtyard bamboo', paraphraseMap: '前文明确是黑漆盘（black jade / black coat），推光后化作一面“深黑乌亮的（dark）”镜子', distractors: 'A裂纹的、B弯曲的、D粗糙的均不能清晰照出竹影。', analysis: '黑漆经过掌心推光后变成了一面照得见院中翠竹的“乌黑（dark）”镜面，故选C。' },
      { qNo: '52', score: 1, typeTag: '情感名词', stem: '第52空', options: ['A. regret', 'B. pride', 'C. panic', 'D. envy'], answer: 'B', evidenceQuote: 'watching the soft gleam emerge under my fingers filled me with quiet ___52___', paraphraseMap: '亲手磨出温润光泽，心中油然而生平静的“自豪感（pride）”', distractors: 'A遗憾、C恐慌、D嫉妒均不符合成功见证微光的正面成就感。', analysis: '看着柔光在自己指下慢慢浮现，作者心中涌起一份沉静的“自豪（pride）”，故选B。' },
      { qNo: '53', score: 1, typeTag: '动词语境', stem: '第53空', options: ['A. arrives', 'B. argues', 'C. waits', 'D. slips'], answer: 'A', evidenceQuote: 'true craftsmanship rarely ___53___ in a hurry', paraphraseMap: '真正的好手艺很少会急匆匆地“降临/到来（arrives）”', distractors: 'B争论、C等待、D滑落均不能搭配 true craftsmanship... in a hurry。', analysis: '唐大师告诫说，真正的匠艺极少会在仓促之间“到来（arrives）”，需要时间沉淀，故选A。' },
      { qNo: '54', score: 1, typeTag: '动词感情', stem: '第54空', options: ['A. warns', 'B. moves', 'C. bores', 'D. frightens'], answer: 'B', evidenceQuote: 'why this centuries-old art still ___54___ young hearts today', paraphraseMap: '百年非遗至今仍能“打动（moves）”年轻人的心', distractors: 'A警告、C使厌烦、D吓唬均与年轻社团成员喜爱并被感动背离。', analysis: '这门数百年古艺今天依然能“触动/打动（moves）”年轻人的心灵，故选B。' },
      { qNo: '55', score: 1, typeTag: '动词短语升华', stem: '第55空', options: ['A. break', 'B. turn', 'C. slow', 'D. jump'], answer: 'C', evidenceQuote: 'only comes to those willing to ___55___ down and polish layer by layer', paraphraseMap: 'slow down 放慢脚步，呼应前文 slow my pace 与“逐层打磨”匠心主旨', distractors: 'A故障、B调低、D跳下均不能与 layer by layer 的沉静耐心呼应。', analysis: '在沉迷即时滤镜的世界里，真正光泽只属于愿意“放慢（slow）”脚步、逐层打磨的人，故选C。' }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 非遗匠心迁移 1',
        source: '跟随老手艺人学习大漆推光让我明白，真正的传统工艺绝不能急于求成。',
        reference: 'Learning lacquerware polishing from the veteran artisan taught me that true traditional craftsmanship can never be rushed.',
        keyPoints: [
          { label: '动名词主语', patterns: ['learning', 'artisan'] },
          { label: '绝不急于求成', patterns: ['craftsmanship', 'rushed'] }
        ]
      },
      {
        directionLabel: '汉译英 · 非遗匠心迁移 2',
        source: '正是这份耐心，为古老的艺术注入了新的生机并打动了年轻一代。',
        reference: 'It is this patience that breathes new life into ancient art and moves the younger generation.',
        keyPoints: [
          { label: '强调句型', patterns: ['it is', 'that'] },
          { label: '注入新生机', patterns: ['breathes new life into', 'ancient art'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 07: Grammar Cloze (rural_revitalization)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_07',
    sectionKey: 'grammar_cloze',
    topicKey: 'rural_revitalization',
    title: '冷链专列把江汉新鲜莲藕送往全国餐桌（2024湖北名校联考二 语法填空）',
    stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

At dawn across the lotus ponds of Honghu in central Hubei, farmers in chest-high rubber boots wade through cool autumn water, feeling carefully beneath the mud for crisp white lotus roots. Not long ago, ___56___ (transport) these water-rich vegetables to distant northern cities without bruising or browning was nearly impossible.

That bottleneck began to disappear three years ago when a regional cold-chain rail line opened just twenty kilometers from the wetlands. Freshly washed roots ___57___ (pack) into ventilated bamboo-lined crates within two hours of harvest and pre-cooled to four degrees Celsius. By dusk, chilled freight wagons pull out of the county station, heading smoothly toward Beijing, Xi’an, and coastal supermarkets.

According to local cooperative records, fast rail shipping has cut post-harvest loss from nearly thirty percent down to less ___58___ five percent. Even better, stable freshness has allowed farmers to replace bulk low-price sales with graded gift boxes, ___59___ (double) average household income in several lake villages.

“People used to think farm goods only sold well if we kept prices low,” says Zhou Mei, a thirty-year-old graduate ___60___ returned home to manage the village’s smart sorting center. Today, sensors inside each rail wagon track humidity ___61___ real time while online buyers scan QR codes on every box to see the exact pond where their lotus roots grew.

Beyond raising profits, the reliable rail link has encouraged younger villagers ___62___ (stay) and build food-processing workshops—turning crisp slices into freeze-dried snacks and lotus-root powder. Looking out over ponds ___63___ (mirror) the morning sky, Zhou smiles with quiet ___64___ (confident): modern logistics has finally turned hometown waters into lasting ___65___ (prosperous) for generations to come.`,
    sentences: [
      {
        id: 's10_07_s1',
        en: 'At dawn across the lotus ponds of Honghu in central Hubei, farmers in chest-high rubber boots wade through cool autumn water, feeling carefully beneath the mud for crisp white lotus roots.',
        zh: '清晨在鄂中洪湖的荷塘间，身穿及胸胶靴的农户涉过微凉的秋水，在淤泥下细心摸索爽脆雪白的莲藕。',
        highlightWords: ['wade', 'crisp']
      },
      {
        id: 's10_07_s2',
        en: 'Not long ago, transporting these water-rich vegetables to distant northern cities without bruising or browning was nearly impossible.',
        zh: '不久前，要在不磕碰、不变黑的情况下把这种水分饱满的时蔬运往遥远的北方城市几乎是不可能的。',
        highlightWords: ['bruise', 'distant']
      },
      {
        id: 's10_07_s3',
        en: 'Freshly washed roots are packed into ventilated bamboo-lined crates within two hours of harvest and pre-cooled to four degrees Celsius.',
        zh: '刚洗净的莲藕会在采收两小时内装入铺有竹垫的透气周转箱，并预冷至四摄氏度。',
        highlightWords: ['ventilated', 'harvest']
      },
      {
        id: 's10_07_s4',
        en: 'Even better, stable freshness has allowed farmers to replace bulk low-price sales with graded gift boxes, doubling average household income in several lake villages.',
        zh: '更令人欣喜的是，稳定的保鲜度让农户得以用分级礼盒替代低价大宗走货，使好几个湖区村落的家庭平均收入翻了一番。',
        highlightWords: ['bulk', 'household']
      },
      {
        id: 's10_07_s5',
        en: 'Today, sensors inside each rail wagon track humidity in real time while online buyers scan QR codes on every box to see the exact pond where their lotus roots grew.',
        zh: '如今，每节铁路车厢里的传感器都能实时监测湿度，而线上消费者扫一扫包装盒上的二维码，就能看到手中莲藕究竟长自哪一口荷塘。',
        highlightWords: ['sensor', 'humidity']
      },
      {
        id: 's10_07_s6',
        en: 'Modern logistics has finally turned hometown waters into lasting prosperity for generations to come.',
        zh: '现代物流终于将家乡的碧水化作了惠及子孙后代的持久富足。',
        highlightWords: ['logistics', 'prosperity']
      }
    ],
    vocabNetwork: [
      {
        word: 'crisp',
        phonetic: '/krɪsp/',
        textbookRef: '人教版选择性必修一 Unit 5 P51',
        polysemyAndPos: 'adj. 脆嫩爽口的；清凉干爽的（crisp white lotus roots）。',
        wordFamily: 'crisp (adj.) → crisply (adv.) → crispness (n. 脆度)',
        confusable: { pairs: 'crisp（清脆爽口的） vs. grasp（紧握）', mnemonic: '生脆莲藕、清冽秋风以及整洁画线（crisp lines）都用 crisp！' },
        synonyms: 'crunchy, fresh, tender',
        antonyms: 'soggy, stale, limp',
        collocations: 'crisp lotus roots / crisp autumn morning'
      },
      {
        word: 'bottleneck',
        phonetic: '/ˈbɒtlnek/',
        textbookRef: '人教版选择性必修二 Unit 3 P28',
        polysemyAndPos: 'n. 瓶颈，制约发展的卡点（break the bottleneck）。',
        wordFamily: 'bottle (瓶子) + neck (脖子) → bottleneck (n.)',
        confusable: { pairs: 'bottleneck（制约瓶颈） vs. backbone（脊梁骨干）', mnemonic: '瓶口最窄的脖子处最易卡住水流 = 发展卡点“瓶颈”。' },
        synonyms: 'obstacle, barrier, chokepoint',
        antonyms: 'breakthrough, open channel',
        collocations: 'transport bottleneck / overcome a bottleneck'
      },
      {
        word: 'crate',
        phonetic: '/kreɪt/',
        textbookRef: '人教版必修三 Unit 5 P53',
        polysemyAndPos: 'n. 板条周转箱，运输箱（bamboo-lined crates）。',
        wordFamily: 'crate (n./v. 装箱)',
        confusable: { pairs: 'crate（木条包装箱） vs. create（创造）', mnemonic: '比 create 少个 e，专门装水果莲藕或羽毛球筒的箱子叫 crate。' },
        synonyms: 'box, container, case',
        antonyms: 'loose pile',
        collocations: 'pack into crates / wooden crate'
      },
      {
        word: 'cooperative',
        phonetic: '/kəʊˈɒpərətɪv/',
        textbookRef: '人教版选择性必修一 Unit 5 P55',
        polysemyAndPos: 'n. 农业合作社（local cooperative）；adj. 合作的，协作配合的。',
        wordFamily: 'cooperate (v. 合作) → cooperation (n.) → cooperative (adj./n.)',
        confusable: { pairs: 'cooperative（合作社/合作的） vs. competitive（有竞争力的）', mnemonic: 'co-共同 + operate运转 = 农户共同运转的“合作社”。' },
        synonyms: 'farmers’ union, association, collaborative',
        antonyms: 'individual, uncooperative',
        collocations: 'local cooperative / cooperative records'
      },
      {
        word: 'bulk',
        phonetic: '/bʌlk/',
        textbookRef: '人教版选择性必修四 Unit 3 P29',
        polysemyAndPos: 'n./adj. 大批量，散装大宗（bulk low-price sales 散装低价走量）。',
        wordFamily: 'bulk (n./adj.) → bulky (adj. 笨重庞大的)',
        confusable: { pairs: 'bulk（大宗散装） vs. pack（小包装）', mnemonic: '超市散装大堆买叫 in bulk，精品小盒叫 graded boxes。' },
        synonyms: 'mass, wholesale, unpackaged',
        antonyms: 'retail, packaged, graded',
        collocations: 'bulk sales / buy in bulk'
      },
      {
        word: 'humidity',
        phonetic: '/hjuːˈmɪdəti/',
        textbookRef: '人教版选择性必修三 Unit 3 P29',
        polysemyAndPos: 'n. 湿度，潮湿程度（track humidity in real time）。',
        wordFamily: 'humid (adj. 潮湿的) → humidity (n. 湿度)',
        confusable: { pairs: 'humidity（空气湿度） vs. humanity（人性/人类）', mnemonic: '中间是 mid（wet middle 潮湿），不是 man（人类 humanity）。' },
        synonyms: 'moisture, dampness',
        antonyms: 'dryness, aridity',
        collocations: 'track humidity / high humidity'
      },
      {
        word: 'logistics',
        phonetic: '/ləˈdʒɪstɪks/',
        textbookRef: '人教版选择性必修二 Unit 4 P42',
        polysemyAndPos: 'n. 物流，供应链调度（常作单数看；modern logistics）。',
        wordFamily: 'logistic (adj. 后勤物流的) → logistics (n. 物流业)',
        confusable: { pairs: 'logistics（物流调度） vs. statistics（统计学）', mnemonic: '把货物从农田一路算好路线送到餐桌叫 logistics。' },
        synonyms: 'supply chain, transport network, distribution',
        antonyms: 'immobility',
        collocations: 'cold-chain logistics / modern logistics'
      },
      {
        word: 'prosperity',
        phonetic: '/prɒˈsperəti/',
        textbookRef: '人教版选择性必修一 Unit 5 P56',
        polysemyAndPos: 'n. 繁荣，富裕兴旺（lasting prosperity 持久富足）。',
        wordFamily: 'prosper (v. 繁荣) → prosperous (adj. 繁荣的) → prosperity (n.)',
        confusable: { pairs: 'prosperity（繁荣富足） vs. property（财产/性质）', mnemonic: '第65空词性考点：形容词 lasting 后需名词 prosperity！' },
        synonyms: 'wealth, well-being, boom',
        antonyms: 'poverty, hardship, decline',
        collocations: 'lasting prosperity / shared prosperity'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_07_syn1',
        sentence: 'Even better, stable freshness has allowed farmers to replace bulk low-price sales with graded gift boxes, doubling average household income in several lake villages.',
        zh: '更令人欣喜的是，稳定的保鲜度让农户得以用分级礼盒替代低价大宗走货，使好几个湖区村落的家庭平均收入翻了一番。',
        segments: [
          { text: 'Even better, stable freshness has allowed farmers to replace bulk low-price sales with graded gift boxes,', role: 'trunk', label: '主句核心（allow sb. to do + replace A with B）' },
          { text: 'doubling average household income in several lake villages.', role: 'modifier', label: '现在分词短语作自然结果状语' }
        ],
        trunkSummary: 'stable freshness has allowed farmers to replace bulk sales with graded boxes',
        modifierSummary: 'Even better 语篇评价副词前置；逗号后 doubling... 承接销售升级带来的增收成果',
        gaokaoGrammarPoint: 'replace A with B 搭配与现在分词 doubling 作结果状语',
        miniDrill: {
          prompt: '说明第59空为什么填 doubling 而不是 doubled。',
          answer: '“分级礼盒替代散装低价销售”这一前面整个做法主动促成了“收入翻倍”的自然结果，主动结果状语须用现在分词 doubling。',
          tip: '注意 double 作及物动词时意为“使翻倍”，因此后面直接接宾语 income。'
        }
      },
      {
        id: 's10_07_syn2',
        sentence: 'Today, sensors inside each rail wagon track humidity in real time while online buyers scan QR codes on every box to see the exact pond where their lotus roots grew.',
        zh: '如今，每节铁路车厢里的传感器都能实时监测湿度，而线上消费者扫一扫包装盒上的二维码，就能看到手中莲藕究竟长自哪一口荷塘。',
        segments: [
          { text: 'Today, sensors inside each rail wagon track humidity in real time', role: 'trunk', label: '分句1（车厢内物联监测）' },
          { text: 'while online buyers scan QR codes on every box to see the exact pond', role: 'clause', label: 'while并列对比分句（消费者扫码溯源）' },
          { text: 'where their lotus roots grew.', role: 'clause', label: 'where引导定语从句修饰pond' }
        ],
        trunkSummary: 'sensors track humidity while online buyers scan QR codes',
        modifierSummary: 'while 连接供给端与消费端双线智慧化；where 定语从句精准落位溯源荷塘',
        gaokaoGrammarPoint: 'while 对比并列句与 where 地点定语从句',
        miniDrill: {
          prompt: '分析 the exact pond where their lotus roots grew 中为何用 where 而非 which。',
          answer: '从句中动词 grew 在此处为不及物动词“生长”，主谓完整，缺少地点状语“在这口塘里”，故用关系副词 where。',
          tip: '判断 grow 是及物（种）还是不及物（生长），看后面有无宾语即可快速秒定关系词。'
        }
      }
    ],
    questions: [
      { qNo: '56', score: 1.5, typeTag: '非谓语动词(动名词主语)', stem: '第56空 (transport)', answer: 'transporting', evidenceQuote: 'Not long ago, ___56___ (transport) these water-rich vegetables to distant northern cities without bruising or browning was nearly impossible.', paraphraseMap: '动名词短语作主语，与单数系动词 was 一致', distractors: '若误用动词原形或过去分词均无法充当句首主语；句首无逗号且无“为了”语境，动名词作抽象主语最地道。', analysis: '本句缺少主语，系动词为 was，此处表示抽象泛指行为“把这种多汁蔬菜运往北方城市”，应用动名词短语作主语，故填 transporting。' },
      { qNo: '57', score: 1.5, typeTag: '谓语动词时态与语态', stem: '第57空 (pack)', answer: 'are packed', evidenceQuote: 'Freshly washed roots ___57___ (pack) into ventilated bamboo-lined crates within two hours of harvest', paraphraseMap: '主语 roots（复数）与 pack 为被动关系，且描述当前常态化冷链流程用一般现在时', distractors: '注意紧邻后面的 and pre-cooled 也是被动并列（are packed... and pre-cooled）。', analysis: '该句描述冷链开通后的常规标准化作业流程，应用一般现在时；主语 roots 为复数且与 pack 之间为被动关系，故填 are packed。' },
      { qNo: '58', score: 1.5, typeTag: '固定比较介词', stem: '第58空', answer: 'than', evidenceQuote: 'cut post-harvest loss from nearly thirty percent down to less ___58___ five percent', paraphraseMap: 'less than 少于，固定搭配', distractors: '不可误填 to 或 of。', analysis: '由空前比较级 less 可知此处为固定搭配 less than（少于、不到），故填 than。' },
      { qNo: '59', score: 1.5, typeTag: '非谓语动词(结果状语)', stem: '第59空 (double)', answer: 'doubling', evidenceQuote: 'allowed farmers to replace bulk low-price sales with graded gift boxes, ___59___ (double) average household income', paraphraseMap: '前面整件事自然促成收入翻倍的结果，用现在分词作结果状语', distractors: '不可误填 doubled 或 to double。', analysis: '句中已有谓语 has allowed，逗号后无连词，且“升级销售方式”与“使平均收入翻倍”为主动因果关系，故用现在分词作自然结果状语，填 doubling。' },
      { qNo: '60', score: 1.5, typeTag: '限制性定语从句', stem: '第60空', answer: 'who', evidenceQuote: 'says Zhou Mei, a thirty-year-old graduate ___60___ returned home to manage the village’s smart sorting center', paraphraseMap: '先行词 graduate 指人，关系代词在从句中作主语，填 who（或 that）', distractors: '优先用最规范指人的 who。', analysis: '先行词 a thirty-year-old graduate 指人，定语从句缺主语，应用关系代词 who（或 that）引导，故填 who。' },
      { qNo: '61', score: 1.5, typeTag: '介词固定搭配', stem: '第61空', answer: 'in', evidenceQuote: 'sensors inside each rail wagon track humidity ___61___ real time', paraphraseMap: 'in real time 实时地（固定介词短语）', distractors: '不可误用 on 或 at。', analysis: '考查高频固定搭配 in real time（实时地），故填 in。' },
      { qNo: '62', score: 1.5, typeTag: '非谓语动词(不定式)', stem: '第62空 (stay)', answer: 'to stay', evidenceQuote: 'has encouraged younger villagers ___62___ (stay) and build food-processing workshops', paraphraseMap: 'encourage sb. to do sth. 鼓励某人做某事', distractors: '紧邻后面的 and build 为不定式并列省略 to。', analysis: '考查固定结构 encourage sb. to do sth.（鼓励某人做某事），不定式作宾语补足语，故填 to stay。' },
      { qNo: '63', score: 1.5, typeTag: '非谓语动词(后置定语)', stem: '第63空 (mirror)', answer: 'mirroring', evidenceQuote: 'Looking out over ponds ___63___ (mirror) the morning sky', paraphraseMap: 'ponds 与 mirror（倒映）之间为主动关系，用现在分词作后置定语', distractors: 'mirror 作动词意为“映照出”，后接宾语 sky，不可用过去分词 mirrored。', analysis: '句中已有谓语 smiles，此处修饰复数名词 ponds；荷塘与“映照晨空”之间为主动关系，应用现在分词作后置定语，故填 mirroring。' },
      { qNo: '64', score: 1.5, typeTag: '词形转换(名词)', stem: '第64空 (confident)', answer: 'confidence', evidenceQuote: 'Zhou smiles with quiet ___64___ (confident)', paraphraseMap: '介词 with + 形容词 quiet 后需接名词作宾语', distractors: '注意 -t 变为 -ce（confidence）。', analysis: '空前为介词 with 与形容词 quiet，此处需填不可数名词作介词宾语，confident 的名词形式为 confidence。' },
      { qNo: '65', score: 1.5, typeTag: '词形转换(名词)', stem: '第65空 (prosperous)', answer: 'prosperity', evidenceQuote: 'turned hometown waters into lasting ___65___ (prosperous) for generations to come', paraphraseMap: 'lasting（持久的）修饰名词，prosperous 转换为名词 prosperity（繁荣富足）', distractors: '谨防拼写错为 prosperation。', analysis: '形容词 lasting 后缺少名词作介词 into 的宾语，prosperous 对应的名词为 prosperity（兴旺、繁荣），故填 prosperity。' }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 乡村振兴迁移 1',
        source: '将智慧冷链物流与本地特色农产品相结合，为古村落注入了崭新活力。',
        reference: 'Combining smart cold-chain logistics with local farm specialties has injected fresh vitality into ancient villages.',
        keyPoints: [
          { label: '智慧物流与特产', patterns: ['logistics', 'specialties'] },
          { label: '注入新活力', patterns: ['injected fresh vitality into'] }
        ]
      },
      {
        directionLabel: '汉译英 · 乡村振兴迁移 2',
        source: '越来越多返乡青年正携手把家乡的绿水青山转化为持久财富。',
        reference: 'More and more returning young people are working together to turn hometown green waters into lasting wealth.',
        keyPoints: [
          { label: '返乡青年', patterns: ['returning', 'young'] },
          { label: '转化为持久财富', patterns: ['turn', 'lasting wealth'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 08: Applied Writing (campus_growth, senior_en_c34_i4)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_08',
    sectionKey: 'applied_writing',
    manual_node_id: 'senior_en_c34_i4',
    topicKey: 'campus_growth',
    title: '校园“双语阅读周”英文通知暨开幕欢迎词（2024湖北名校联考二 应用文）',
    stem_text: `写作（共两节，满分40分）
第一节（满分15分）
假定你是李华，校英文读书社（English Reading Club）社长。下周学校将举办“双语阅读周”（Bilingual Reading Week），请你撰写一则英文活动通知，张贴在校园公告栏并向全校同学致简短欢迎辞，内容包括：
1. 活动目的、时间与地点；
2. 主要活动安排（双语图书交换、名著朗读角、读书分享等）；
3. 欢迎大家踊跃参与。

注意：
1. 写作词数应为80个左右；
2. 请按如下格式在答题卡的相应位置作答。

Notice & Welcome: Bilingual Reading Week
____________________________________________________________________________________________
____________________________________________________________________________________________
English Reading Club`,
    modelEssay: {
      en: `Notice & Welcome: Bilingual Reading Week\nAiming to spark students’ passion for reading and broaden cross-cultural horizons, our school’s Bilingual Reading Week will take place in the School Library Hall from next Monday to Friday.\nA series of engaging activities awaits you. On Monday afternoon, the Bilingual Book Swap invites you to exchange favorite Chinese and English titles with peers. Throughout the week, a Classic Reading Corner will be open daily during lunch breaks, where participants can read aloud timeless passages and receive constructive feedback. Finally, on Friday, guest teachers and student finalists will share practical reading strategies.\nWelcome to join us and discover the joy of reading in two languages—let’s cultivate a lifelong reading habit together!\nEnglish Reading Club`,
      zh: `通知暨欢迎辞：双语阅读周\n旨在激发同学们的阅读热情并拓宽跨文化视野，我校“双语阅读周”将于下周一至周五在学校图书馆报告厅举行。\n一系列精彩纷呈的活动正等待着大家。周一下午，双语图书交换活动将邀请大家与同伴互换心仪的中英文书籍。整个活动周期间，名著朗读角每天午休时段开放，参与者可以大声朗读经典篇章并获得富有建设性的点评反馈。最后，在周五，授课老师及优秀学生代表将共同分享实用的阅读策略。\n欢迎大家踊跃加入，共同发掘双语阅读的乐趣——让我们一起培养终身阅读的好习惯！\n英文读书社`
    },
    writingAnalysis: {
      promptBreakdown: `1. 文体与语域：校园英文通知（Notice）融合开幕简短欢迎辞，兼顾客观时间地点要素（5W）与热情号召力。
2. 核心要点核对：
   - 要点① 活动目的（激发阅读兴趣+拓宽跨文化视野）+ 时间地点（下周一至周五，图书馆报告厅）。
   - 要点② 丰富活动安排（双语换书 + 午间名著朗读角 + 周五教师与学生代表分享阅读策略；注意严禁出现敏感禁用词）。
   - 要点③ 结尾热情欢迎，号召培养终身阅读习惯。
3. 篇幅控制：正文约 110 词，段落紧凑清晰，高分句法密度饱满。`,
      modelEssay: `Notice & Welcome: Bilingual Reading Week\nAiming to spark students’ passion for reading and broaden cross-cultural horizons, our school’s Bilingual Reading Week will take place in the School Library Hall from next Monday to Friday.\nA series of engaging activities awaits you. On Monday afternoon, the Bilingual Book Swap invites you to exchange favorite Chinese and English titles with peers. Throughout the week, a Classic Reading Corner will be open daily during lunch breaks, where participants can read aloud timeless passages and receive constructive feedback. Finally, on Friday, guest teachers and student finalists will share practical reading strategies.\nWelcome to join us and discover the joy of reading in two languages—let’s cultivate a lifelong reading habit together!\nEnglish Reading Club`,
      modelTranslation: `通知暨欢迎辞：双语阅读周。旨在激发同学们的阅读热情并拓宽跨文化视野，我校“双语阅读周”将于下周一至周五在学校图书馆报告厅举行。一系列精彩纷呈的活动正等待着大家。周一下午，双语图书交换活动将邀请大家与同伴互换心仪的中英文书籍。整个活动周期间，名著朗读角每天午休时段开放，参与者可以大声朗读经典篇章并获得富有建设性的点评反馈。最后，在周五，授课老师及优秀学生代表将共同分享实用的阅读策略。欢迎大家踊跃加入，共同发掘双语阅读的乐趣——让我们一起培养终身阅读的好习惯！英文读书社`,
      highlights: [
        {
          unitId: 's10_08_hl1',
          title: '现在分词短语作目的状语开篇（一句涵三要素）',
          sentence: 'Aiming to spark students’ passion for reading and broaden cross-cultural horizons, our school’s Bilingual Reading Week will take place in the School Library Hall from next Monday to Friday.',
          translation: '旨在激发同学们的阅读热情并拓宽跨文化视野，我校“双语阅读周”将于下周一至周五在学校图书馆报告厅举行。',
          analysis: '通知类应用文万能高分第一句：Aiming to do..., 活动名称 + will take place + 地点 + 时间，简洁干练。'
        },
        {
          unitId: 's10_08_hl2',
          title: 'where 非限制性定语从句展开活动细节',
          sentence: 'Throughout the week, a Classic Reading Corner will be open daily during lunch breaks, where participants can read aloud timeless passages and receive constructive feedback.',
          translation: '整个活动周期间，名著朗读角每天午休时段开放，参与者可以大声朗读经典篇章并获得富有建设性的点评反馈。',
          analysis: '用时间轴（On Monday... Throughout the week... Finally, on Friday...）让活动安排井井有条，并用 where 定语从句补全参与者收获。'
        },
        {
          unitId: 's10_08_hl3',
          title: '祈使句与破折号号召升华收尾',
          sentence: 'Welcome to join us and discover the joy of reading in two languages—let’s cultivate a lifelong reading habit together!',
          translation: '欢迎大家踊跃加入，共同发掘双语阅读的乐趣——让我们一起培养终身阅读的好习惯！',
          analysis: '既体现了通知的邀约号召，又保留了社长欢迎辞的亲和温度，嵌入主题词块 cultivate a lifelong reading habit。'
        }
      ]
    },
    templateFramework: [
      {
        stage: '第一段 · 活动宗旨 + 时间地点总宣（30词左右）',
        formula: 'Aiming to spark students’ passion for _____ and broaden _____, our school’s _____ will take place in _____ from _____ to _____.',
        tip: '通知第一段务必做到“目的 + 时间 + 地点”一气呵成，避免废话铺垫。'
      },
      {
        stage: '第二段 · 按时间序展开两到三项核心环节（55词左右）',
        formula: 'A series of engaging activities awaits you. On [Day], _____ invites you to _____. Throughout the week, _____ will be open, where participants can _____. Finally, on [Day], _____ will share _____.',
        tip: '使用 On Monday / Throughout the week / Finally 时间钩子词串联，考场阅卷一眼看清要点齐全。'
      },
      {
        stage: '第三段 · 热烈欢迎与共同愿景收尾（20词左右）',
        formula: 'Welcome to join us and discover the joy of _____—let’s cultivate _____ together!',
        tip: '语气热情简明，末尾落款严格按题干要求居中或居右对齐。'
      }
    ],
    sentences: [
      {
        id: 's10_08_s1',
        en: 'Aiming to spark students’ passion for reading and broaden cross-cultural horizons, our school’s Bilingual Reading Week will take place in the School Library Hall from next Monday to Friday.',
        zh: '旨在激发同学们的阅读热情并拓宽跨文化视野，我校“双语阅读周”将于下周一至周五在学校图书馆报告厅举行。',
        highlightWords: ['bilingual', 'horizon']
      },
      {
        id: 's10_08_s2',
        en: 'On Monday afternoon, the Bilingual Book Swap invites you to exchange favorite Chinese and English titles with peers.',
        zh: '周一下午，双语图书交换活动将邀请大家与同伴互换心仪的中英文书籍。',
        highlightWords: ['swap', 'peer']
      },
      {
        id: 's10_08_s3',
        en: 'Throughout the week, a Classic Reading Corner will be open daily during lunch breaks, where participants can read aloud timeless passages and receive constructive feedback.',
        zh: '整个活动周期间，名著朗读角每天午休时段开放，参与者可以大声朗读经典篇章并获得富有建设性的点评反馈。',
        highlightWords: ['constructive', 'feedback']
      },
      {
        id: 's10_08_s4',
        en: 'Finally, on Friday, guest teachers and student finalists will share practical reading strategies.',
        zh: '最后，在周五，特邀授课老师及优秀学生代表将共同分享实用的阅读策略。',
        highlightWords: ['strategy', 'finalist']
      },
      {
        id: 's10_08_s5',
        en: 'Welcome to join us and discover the joy of reading in two languages—let’s cultivate a lifelong reading habit together!',
        zh: '欢迎大家踊跃加入，共同发掘双语阅读的乐趣——让我们一起培养终身阅读的好习惯！',
        highlightWords: ['cultivate', 'lifelong']
      }
    ],
    vocabNetwork: [
      {
        word: 'bilingual',
        phonetic: '/ˌbaɪˈlɪŋɡwəl/',
        textbookRef: '人教版必修一 Welcome Unit P6',
        polysemyAndPos: 'adj. 双语的，会讲两种语言的（Bilingual Reading Week）。',
        wordFamily: 'bi- (双) + lingu (语言) → bilingual (adj./n.) → multilingual (adj. 多语的)',
        confusable: { pairs: 'bilingual（双语的） vs. monolingual（单语的）', mnemonic: 'bi- 是二（bicycle两轮），lingu 是语言（linguistics语言学）。' },
        synonyms: 'dual-language, two-language',
        antonyms: 'monolingual',
        collocations: 'Bilingual Reading Week / bilingual edition'
      },
      {
        word: 'horizon',
        phonetic: '/həˈraɪzn/',
        textbookRef: '人教版必修三 Unit 4 P40',
        polysemyAndPos: 'n. 眼界，认知视野；地平线（broaden cross-cultural horizons）。',
        wordFamily: 'horizon (n.) → horizontal (adj. 水平的)',
        confusable: { pairs: 'horizon（视野/地平线） vs. vertical（垂直的）', mnemonic: '应用文活动目的万能高分短语：broaden one’s horizons（拓宽视野）。' },
        synonyms: 'vision, outlook, perspective',
        antonyms: 'narrow-mindedness',
        collocations: 'broaden horizons / on the horizon'
      },
      {
        word: 'engaging',
        phonetic: '/ɪnˈɡeɪdʒɪŋ/',
        textbookRef: '人教版必修一 Unit 1 P16',
        polysemyAndPos: 'adj. 引人入胜的，有趣的，吸引人的（engaging activities）。',
        wordFamily: 'engage (v. 吸引/参与) → engaged (adj. 投入的) → engaging (adj.)',
        confusable: { pairs: 'engaging（令人着迷有趣的） vs. exhausted（精疲力竭的）', mnemonic: '使人想全神贯注参与其中的活动即 engaging。' },
        synonyms: 'appealing, captivating, lively',
        antonyms: 'dull, boring, dry',
        collocations: 'engaging activities / an engaging speech'
      },
      {
        word: 'swap',
        phonetic: '/swɒp/',
        textbookRef: '人教版必修一 Unit 1 P18',
        polysemyAndPos: 'v./n. 交换，互换（Bilingual Book Swap 双语换书）。',
        wordFamily: 'swap (v./n.；过去式/分词 swapped)',
        confusable: { pairs: 'swap（轻松互换物品/想法） vs. sweep（清扫）', mnemonic: '换书、换座位口语与活动通知最地道短词 swap。' },
        synonyms: 'exchange, trade, switch',
        antonyms: 'keep, hoard',
        collocations: 'book swap / swap ideas with peers'
      },
      {
        word: 'participant',
        phonetic: '/pɑːˈtɪsɪpənt/',
        textbookRef: '人教版选择性必修二 Unit 2 P16',
        polysemyAndPos: 'n. 参与者，参加者（participants can read aloud）。',
        wordFamily: 'participate (v. 参与 participate in) → participation (n.) → participant (n.)',
        confusable: { pairs: 'participant（参与者） vs. applicant（申请人）', mnemonic: '-ant 表人：participate（参加）的人就是 participant。' },
        synonyms: 'attendee, member, contributor',
        antonyms: 'bystander, spectator',
        collocations: 'active participants / invite participants'
      },
      {
        word: 'constructive',
        phonetic: '/kənˈstrʌktɪv/',
        textbookRef: '人教版选择性必修一 Unit 1 P8',
        polysemyAndPos: 'adj. 有建设性的，富有启发的（constructive feedback）。',
        wordFamily: 'construct (v. 建设) → construction (n.) → constructive (adj.)',
        confusable: { pairs: 'constructive（建设性的） vs. destructive（破坏性的）', mnemonic: 'con-向上建设（积极），de-向下毁坏（消极）。' },
        synonyms: 'helpful, positive, productive',
        antonyms: 'destructive, harsh, useless',
        collocations: 'constructive feedback / constructive criticism'
      },
      {
        word: 'strategy',
        phonetic: '/ˈstrætədʒi/',
        textbookRef: '人教版必修一 Welcome Unit P8',
        polysemyAndPos: 'n. 策略，学习方法，规划（reading strategies）。',
        wordFamily: 'strategy (n.) → strategic (adj. 战略性的) → strategically (adv.)',
        confusable: { pairs: 'strategy（策略方法） vs. tragedy（悲剧）', mnemonic: '多一个 s 的 strategy 是学习方法策略，没 s 的 tragedy 是悲剧。' },
        synonyms: 'approach, technique, method',
        antonyms: 'guesswork',
        collocations: 'reading strategies / effective strategy'
      },
      {
        word: 'cultivate',
        phonetic: '/ˈkʌltɪveɪt/',
        textbookRef: '人教版选择性必修一 Unit 5 P50',
        polysemyAndPos: 'v. 培养（习惯/品格）；耕作（cultivate a reading habit）。',
        wordFamily: 'cultivate (v.) → cultivation (n.)',
        confusable: { pairs: 'cultivate（培养习惯） vs. motivate（激励别人）', mnemonic: '像种庄稼一样长期灌溉培养阅读习惯用 cultivate。' },
        synonyms: 'develop, foster, build',
        antonyms: 'neglect, abandon',
        collocations: 'cultivate a lifelong reading habit / cultivate interest'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_08_syn1',
        sentence: 'Aiming to spark students’ passion for reading and broaden cross-cultural horizons, our school’s Bilingual Reading Week will take place in the School Library Hall from next Monday to Friday.',
        zh: '旨在激发同学们的阅读热情并拓宽跨文化视野，我校“双语阅读周”将于下周一至周五在学校图书馆报告厅举行。',
        segments: [
          { text: 'Aiming to spark students’ passion for reading and broaden cross-cultural horizons,', role: 'modifier', label: '现在分词短语作目的状语' },
          { text: 'our school’s Bilingual Reading Week will take place', role: 'trunk', label: '核心主干（主语+take place）' },
          { text: 'in the School Library Hall from next Monday to Friday.', role: 'modifier', label: '地点状语+时间状语' }
        ],
        trunkSummary: 'our school’s Bilingual Reading Week will take place',
        modifierSummary: 'Aiming to... 简练交代活动目的；take place 无被动，直接衔接地点与时间区间',
        gaokaoGrammarPoint: '现在分词 Aiming to... 作目的状语及 take place 无被动语态规则',
        miniDrill: {
          prompt: '为什么这里写 will take place 而不能写成 will be taken place？',
          answer: 'take place 表示“发生、举行”是不及物动词短语，绝无被动语态（若用被动须改用 will be held）。',
          tip: '通知写时间地点时，will take place 与 will be held 二选一，千万别把两者混成 be taken place！'
        }
      },
      {
        id: 's10_08_syn2',
        sentence: 'Throughout the week, a Classic Reading Corner will be open daily during lunch breaks, where participants can read aloud timeless passages and receive constructive feedback.',
        zh: '整个活动周期间，名著朗读角每天午休时段开放，参与者可以大声朗读经典篇章并获得富有建设性的点评反馈。',
        segments: [
          { text: 'Throughout the week,', role: 'modifier', label: '时间范围状语' },
          { text: 'a Classic Reading Corner will be open daily during lunch breaks,', role: 'trunk', label: '主句核心主干' },
          { text: 'where participants can read aloud timeless passages and receive constructive feedback.', role: 'clause', label: 'where引导非限制性定语从句' }
        ],
        trunkSummary: 'a Classic Reading Corner will be open daily',
        modifierSummary: 'where 引导地点定语从句修饰 Classic Reading Corner，避免干巴巴堆砌简单句',
        gaokaoGrammarPoint: 'where 引导非限制性定语从句修饰活动场所 Corner',
        miniDrill: {
          prompt: '说明 where 在该非限制性定语从句中的作用。',
          answer: '指代先行词 a Classic Reading Corner，在从句中作地点状语（at the corner），使活动名称与具体内容丝滑衔接。',
          tip: '写应用文活动介绍时，“设立……角/摊位, where participants can...”是百试百灵的加分句型。'
        }
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 校园活动通知迁移 1',
        source: '旨在丰富校园文化生活，我校英语朗读节将于下周五在礼堂举行。',
        reference: 'Aiming to enrich campus cultural life, our school’s English Reading Festival will take place in the auditorium next Friday.',
        keyPoints: [
          { label: 'Aiming to 开头', patterns: ['aiming to', 'enrich'] },
          { label: 'will take place', patterns: ['will take place'] }
        ]
      },
      {
        directionLabel: '汉译英 · 校园活动通知迁移 2',
        source: '活动不仅能激发阅读兴趣，还能帮助我们养成终身学习的良好习惯。',
        reference: 'The event not only sparks interest in reading, but also helps us cultivate a good habit of lifelong learning.',
        keyPoints: [
          { label: '激发兴趣', patterns: ['sparks interest', 'reading'] },
          { label: '培养终身学习习惯', patterns: ['cultivate', 'lifelong'] }
        ]
      }
    ]
  },

  // =========================================================================
  // Set 10 - 09: Continuation Writing (family_emotion)
  // =========================================================================
  {
    q_id: 'qb_en_hb_s10_09',
    sectionKey: 'continuation_writing',
    topicKey: 'family_emotion',
    title: '归还那只承载童年记忆的裂纹瓷碗（2024湖北名校联考二 读后续写）',
    stem_text: `第二节（满分25分）
阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

While clearing out the bottom shelf of my bedroom desk before college move-in, my fingers brushed against something wrapped in faded blue cotton. Inside sat a small white porcelain noodle bowl with two tiny swallows painted near the rim—and a thin golden line running from the edge halfway to its base.

For a long second, the summer rain outside seemed to sound just like the downpour eight years ago.

That evening, I had come home from fourth-grade choir practice soaking wet, starving, and desperate for the crispy fried chicken my classmates had been bragging about. Grandma, who had just moved into our city apartment to care for me while my parents worked late shifts, set a steaming bowl of plain egg noodles on the table, topped with green onions and a drop of sesame oil.

“Where’s the fried chicken?” I snapped, irritated by my damp socks and childish envy. Grandma wiped her hands on her apron and gently said it was raining too hard to go out again. Without thinking, I shoved the bowl across the tablecloth. It struck the wooden edge of a chair and stopped with a sharp clink. A hairline crack appeared down one side, though the porcelain stayed in one piece.

I ran to my room and slammed the door. When I crept out an hour later, the kitchen was quiet, and Grandma had taken the chipped bowl to an old street craftsman the next morning to have it stapled and sealed with gold lacquer. She never mentioned my outburst, and two years later, when my younger cousin started school back in our hometown village, Grandma packed her bags and returned south. Before leaving, she tucked that mended bowl inside my cupboard, saying only, “Keep something sturdy for late-night study.”

I kept it all through middle and high school—yet somehow I had never spoken the simple “I’m sorry” stuck in my throat since age ten. This Sunday was Grandma’s seventy-fifth birthday, and my parents were driving out early. Holding the cool porcelain in both hands, I decided to take the early train down a day ahead with the bowl wrapped carefully in clean linen.

注意：
1. 续写词数应为150个左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
When I knocked on Grandma’s wooden courtyard door, the warm scent of sesame oil and simmering broth drifted out to greet me.
____________________________________________________________________________________________
____________________________________________________________________________________________

Paragraph 2:
As Grandma unwrapped the linen cloth and traced her thumb gently along the thin golden seam, her eyes softened.
____________________________________________________________________________________________
____________________________________________________________________________________________`,
    modelEssay: {
      en: `When I knocked on Grandma’s wooden courtyard door, the warm scent of sesame oil and simmering broth drifted out to greet me. Grandma opened the door, blinking in pleasant surprise before pulling me out of the misty morning air into the cozy kitchen. “You’re a whole day early, Mei!” she laughed, bustling toward the stove to fetch a fresh spoon. Seeing her slightly bent shoulders beside the steaming pot, I felt the familiar lump rise in my throat again. Before she could reach for a clean bowl from the cabinet, I stepped forward, swallowed my hesitation, and placed the linen-wrapped parcel gently beside the chopsticks. “Grandma, before we eat, there’s something I’ve owed you for eight years,” I whispered, my voice trembling slightly as I nudged the bundle toward her.\n\nAs Grandma unwrapped the linen cloth and traced her thumb gently along the thin golden seam, her eyes softened. For a quiet moment, neither of us spoke while steam curled between us. “I was so rude that rainy night,” I murmured, lowering my gaze to the painted swallows. “I’m sorry I hurt you, Grandma.” Reaching out, she patted the back of my hand with warm, wrinkled fingers and smiled tenderly. “Silly child, I never mended this bowl to remind you of a mistake,” she said softly. “I fixed it so you’d know love holds together even after sharp edges bump.” Setting the golden-lined bowl on the table, she ladled hot egg noodles straight into it—warming my hands, and finally healing the quiet crack I had carried for years.`,
      zh: `当我敲响外婆家木制院门时，一阵芝麻油与慢炖清汤的暖香飘出来迎面扑来。外婆打开门，先是惊喜地眨了眨眼，随即把我从带着水汽的晨风里拉进暖烘烘的厨房。“小梅，你怎么整整提前一天回来了！”她笑着忙不迭朝灶台走去拿新勺子。看着她在冒着热气的锅边微微佝偻的背影，熟悉的那股酸涩又一次涌上我的喉头。赶在她去橱柜拿新碗之前，我上前一步，咽下多年来的犹豫，把用亚麻布裹好的小包裹轻轻放到筷子旁。“外婆，先别急着吃，有一样东西我欠了您整整八年，”我轻声说道，一边把包裹推向她，声音微微发颤。\n\n当外婆解开亚麻布、用拇指沿着那道细细的金线轻轻摩挲时，她的眼神瞬间柔和下来。屋里安静了一瞬，我们谁也没有说话，热气在两人之间缓缓升腾。“那天雨夜我太不懂事了，”我垂下眼眸盯着碗沿那两只燕子轻声说，“对不起，外婆，让您难过了。”她伸出温暖而布满皱纹的手轻轻拍了拍我的手背，温柔地笑了起来。“傻孩子，我把碗补好可不是为了让你一直记着错处，”她柔声说道，“我修补它，是想让你知道，哪怕磕碰出棱角，爱也依然能把彼此稳稳拢在一起。”说着，她把那只嵌着金线的瓷碗摆上桌面，盛了一碗热气腾腾的鸡蛋面放进里面——暖透了我的双手，也终于抚平了我心里藏了多年的那道裂痕。`
    },
    writingAnalysis: {
      promptBreakdown: `1. 核心情感线索：十岁雨夜任性推开外婆做的鸡蛋面导致瓷碗磕出细裂纹；外婆用金漆锔补瓷碗并留给小梅伴读，始终未责怪；十八岁大学临行前夕，小梅携带裹在亚麻布中的裂纹金线瓷碗提前返乡，完成迟到八年的道歉与亲情和解。
2. 必收伏笔（呼应原文细节）：
   - 芝麻油香 + 清汤鸡蛋面（首尾意象一致）；
   - 细细的金漆修补线（golden seam）与两只燕子；
   - 咽在喉头八年的“对不起”。
3. 衔接规划：
   - 第一段：进门见外婆在灶台忙活，触发内心愧疚涌动；赶在她拿新碗前，主动递出亚麻布包裹并引出迟到八年的托付。
   - 第二段：外婆抚摸金线的温柔神态 + 我低头说出“对不起” + 外婆点睛话语（修补不是为了记住错处，而是见证爱能缝合磕碰） + 用这只碗盛上热面收束和解。`,
      continuationLogic: {
        para1Lead: 'When I knocked on Grandma’s wooden courtyard door, the warm scent of sesame oil and simmering broth drifted out to greet me.',
        para1Flow: '衔接策略：先用“热汤麻油香”拉近温暖氛围，再刻画外婆惊喜拉我进屋、转身拿勺的日常细节；紧接着趁她还未去橱柜取碗，抢先放下亚麻布包裹，点出“有件事我欠了您八年”，自然引出第二段揭晓与摊牌。',
        para2Lead: 'As Grandma unwrapped the linen cloth and traced her thumb gently along the thin golden seam, her eyes softened.',
        para2Flow: '衔接策略：承接“眼神柔和”的静默瞬间，写出我终于吐出藏在心底八年的道歉；外婆拍手背温柔回应并点破金线修补的深意（爱能弥合碰撞），最后用这只金线碗盛上热鸡蛋面，既呼应八年前的雨夜，又完成心灵治愈闭环。'
      },
      modelEssay: `When I knocked on Grandma’s wooden courtyard door, the warm scent of sesame oil and simmering broth drifted out to greet me. Grandma opened the door, blinking in pleasant surprise before pulling me out of the misty morning air into the cozy kitchen. “You’re a whole day early, Mei!” she laughed, bustling toward the stove to fetch a fresh spoon. Seeing her slightly bent shoulders beside the steaming pot, I felt the familiar lump rise in my throat again. Before she could reach for a clean bowl from the cabinet, I stepped forward, swallowed my hesitation, and placed the linen-wrapped parcel gently beside the chopsticks. “Grandma, before we eat, there’s something I’ve owed you for eight years,” I whispered, my voice trembling slightly as I nudged the bundle toward her.\n\nAs Grandma unwrapped the linen cloth and traced her thumb gently along the thin golden seam, her eyes softened. For a quiet moment, neither of us spoke while steam curled between us. “I was so rude that rainy night,” I murmured, lowering my gaze to the painted swallows. “I’m sorry I hurt you, Grandma.” Reaching out, she patted the back of my hand with warm, wrinkled fingers and smiled tenderly. “Silly child, I never mended this bowl to remind you of a mistake,” she said softly. “I fixed it so you’d know love holds together even after sharp edges bump.” Setting the golden-lined bowl on the table, she ladled hot egg noodles straight into it—warming my hands, and finally healing the quiet crack I had carried for years.`,
      modelTranslation: `当我敲响外婆家木制院门时，一阵芝麻油与慢炖清汤的暖香飘出来迎面扑来。外婆打开门，先是惊喜地眨了眨眼，随即把我从带着水汽的晨风里拉进暖烘烘的厨房。“小梅，你怎么整整提前一天回来了！”她笑着忙不迭朝灶台走去拿新勺子。看着她在冒着热气的锅边微微佝偻的背影，熟悉的那股酸涩又一次涌上我的喉头。赶在她去橱柜拿新碗之前，我上前一步，咽下多年来的犹豫，把用亚麻布裹好的小包裹轻轻放到筷子旁。“外婆，先别急着吃，有一样东西我欠了您整整八年，”我轻声说道，一边把包裹推向她，声音微微发颤。当外婆解开亚麻布、用拇指沿着那道细细的金线轻轻摩挲时，她的眼神瞬间柔和下来。屋里安静了一瞬，我们谁也没有说话，热气在两人之间缓缓升腾。“那天雨夜我太不懂事了，”我垂下眼眸盯着碗沿那两只燕子轻声说，“对不起，外婆，让您难过了。”她伸出温暖而布满皱纹的手轻轻拍了拍我的手背，温柔地笑了起来。“傻孩子，我把碗补好可不是为了让你一直记着错处，”她柔声说道，“我修补它，是想让你知道，哪怕磕碰出棱角，爱也依然能把彼此稳稳拢在一起。”说着，她把那只嵌着金线的瓷碗摆上桌面，盛了一碗热气腾腾的鸡蛋面放进里面——暖透了我的双手，也终于抚平了我心里藏了多年的那道裂痕。`,
      highlights: [
        {
          unitId: 's10_09_hl1',
          title: '动作描写传达内疚情绪（不直白说“我很内疚”）',
          sentence: 'Seeing her slightly bent shoulders beside the steaming pot, I felt the familiar lump rise in my throat again.',
          translation: '看着她在冒着热气的锅边微微佝偻的背影，熟悉的那股酸涩又一次涌上我的喉头。',
          analysis: '用“微微佝偻的背影 + 喉头涌起酸涩（a lump rise in my throat）”替代平淡的 I felt guilty，极具感染力。'
        },
        {
          unitId: 's10_09_hl2',
          title: '金句点题（借金缮瓷碗比喻亲情修复）',
          sentence: 'I fixed it so you’d know love holds together even after sharp edges bump.',
          translation: '我修补它，是想让你知道，哪怕磕碰出棱角，爱也依然能把彼此稳稳拢在一起。',
          analysis: '紧扣金线修补这一核心意象升华，质朴温暖，完全符合一位朴素外婆的口吻。'
        },
        {
          unitId: 's10_09_hl3',
          title: '意象闭环收尾（热面暖手 + 治愈心结）',
          sentence: 'Setting the golden-lined bowl on the table, she ladled hot egg noodles straight into it—warming my hands, and finally healing the quiet crack I had carried for years.',
          translation: '说着，她把那只嵌着金线的瓷碗摆上桌面，盛了一碗热气腾腾的鸡蛋面放进里面——暖透了我的双手，也终于抚平了我心里藏了多年的那道裂痕。',
          analysis: '用一碗相同的热鸡蛋面首尾呼应，破折号后双现在分词结构兼具物理温度与心灵隐喻。'
        }
      ]
    },
    templateFramework: [
      {
        stage: '第一段 · 重逢温情触发 + 主动递出和解信物（75词左右）',
        formula: 'Grandma opened the door, blinking in _____ before pulling me into _____. Seeing _____, I felt a lump rise in my throat. Before she could _____, I swallowed my hesitation and placed _____ gently beside _____.',
        tip: '亲情和解类续写切忌立刻长篇说教，先用环境气味（麻油热汤）和身体细节（佝偻背影）铺满情绪，再放下包裹。'
      },
      {
        stage: '第二段 · 坦诚致歉 + 长辈温柔点化 + 意象闭环（80词左右）',
        formula: 'For a quiet moment, _____. “I’m sorry _____,” I murmured, lowering my gaze to _____. Reaching out, she patted _____ and smiled tenderly: “_____.” Setting _____ on the table, she _____, finally healing _____.',
        tip: '让外婆的台词简短温和，再用“盛面 + 抚平心头裂痕”完成物象与情感双重闭环。'
      }
    ],
    sentences: [
      {
        id: 's10_09_s1',
        en: 'Seeing her slightly bent shoulders beside the steaming pot, I felt the familiar lump rise in my throat again.',
        zh: '看着她在冒着热气的锅边微微佝偻的背影，熟悉的那股酸涩又一次涌上我的喉头。',
        highlightWords: ['steaming', 'lump']
      },
      {
        id: 's10_09_s2',
        en: 'Before she could reach for a clean bowl from the cabinet, I stepped forward, swallowed my hesitation, and placed the linen-wrapped parcel gently beside the chopsticks.',
        zh: '赶在她去橱柜拿新碗之前，我上前一步，咽下多年来的犹豫，把用亚麻布裹好的小包裹轻轻放到筷子旁。',
        highlightWords: ['hesitation', 'parcel']
      },
      {
        id: 's10_09_s3',
        en: 'Reaching out, she patted the back of my hand with warm, wrinkled fingers and smiled tenderly.',
        zh: '她伸出温暖而布满皱纹的手轻轻拍了拍我的手背，温柔地笑了起来。',
        highlightWords: ['wrinkled', 'tenderly']
      },
      {
        id: 's10_09_s4',
        en: 'I fixed it so you’d know love holds together even after sharp edges bump.',
        zh: '我修补它，是想让你知道，哪怕磕碰出棱角，爱也依然能把彼此稳稳拢在一起。',
        highlightWords: ['mend', 'bump']
      },
      {
        id: 's10_09_s5',
        en: 'Setting the golden-lined bowl on the table, she ladled hot egg noodles straight into it—warming my hands, and finally healing the quiet crack I had carried for years.',
        zh: '说着，她把那只嵌着金线的瓷碗摆上桌面，盛了一碗热气腾腾的鸡蛋面放进里面——暖透了我的双手，也终于抚平了我心里藏了多年的那道裂痕。',
        highlightWords: ['ladle', 'heal']
      }
    ],
    vocabNetwork: [
      {
        word: 'snap',
        phonetic: '/snæp/',
        textbookRef: '人教版必修三 Unit 5 P56',
        polysemyAndPos: 'v. 没好气地顶嘴说，厉声道；啪地折断（I snapped）。',
        wordFamily: 'snap (v./n.) → snappy (adj. 暴躁干脆的)',
        confusable: { pairs: 'snap（冲动顶撞/折断） vs. whisper（轻声低语）', mnemonic: '情绪上头脱口顶撞长辈用 snapped，和解忏悔时低声说用 whispered/murmured。' },
        synonyms: 'bark, blurt out, retort',
        antonyms: 'whisper, murmur, soothe',
        collocations: 'snap back angrily / snap at someone'
      },
      {
        word: 'shove',
        phonetic: '/ʃʌv/',
        textbookRef: '人教版选择性必修一 Unit 4 P41',
        polysemyAndPos: 'v. 粗鲁地推，猛推（shoved the bowl across）。',
        wordFamily: 'shove (v./n.)',
        confusable: { pairs: 'shove（猛力推开） vs. nudge（轻轻推碰）', mnemonic: '八年前赌气推碗是粗鲁的 shoved，八年后递包裹是轻推 nudged！' },
        synonyms: 'push roughly, thrust',
        antonyms: 'nudge, pull gently',
        collocations: 'shove aside / push and shove'
      },
      {
        word: 'chipped',
        phonetic: '/tʃɪpt/',
        textbookRef: '人教版选择性必修三 Unit 1 P5',
        polysemyAndPos: 'adj. 边缘磕掉一块的，有缺口的（the chipped bowl）。',
        wordFamily: 'chip (n. 缺口/碎片 v. 磕破) → chipped (adj.)',
        confusable: { pairs: 'chipped（磕出小缺口的） vs. shattered（彻底摔得粉碎的）', mnemonic: '只崩了一道小口子还没碎成渣叫 chipped。' },
        synonyms: 'cracked, nicked, damaged',
        antonyms: 'intact, flawless, whole',
        collocations: 'a chipped bowl / chipped rim'
      },
      {
        word: 'sturdy',
        phonetic: '/ˈstɜːdi/',
        textbookRef: '人教版选择性必修二 Unit 3 P29',
        polysemyAndPos: 'adj. 结实耐用的，坚固的（keep something sturdy）。',
        wordFamily: 'sturdy (adj.) → sturdily (adv.) → sturdiness (n.)',
        confusable: { pairs: 'sturdy（结实耐用的） vs. fragile（易碎的）', mnemonic: '修补好的瓷碗重新变得结实（sturdy）陪我熬夜苦读。' },
        synonyms: 'solid, durable, tough',
        antonyms: 'fragile, delicate, weak',
        collocations: 'sturdy bowl / sturdy shoes'
      },
      {
        word: 'hesitation',
        phonetic: '/ˌhezɪˈteɪʃn/',
        textbookRef: '人教版必修三 Unit 2 P16',
        polysemyAndPos: 'n. 犹豫，迟疑（swallowed my hesitation）。',
        wordFamily: 'hesitate (v. 犹豫 hesitate to do) → hesitant (adj.) → hesitation (n.)',
        confusable: { pairs: 'hesitation（犹豫迟疑） vs. determination（决心）', mnemonic: '读后续写动作经典搭配：swallow one’s hesitation（咽下犹豫）。' },
        synonyms: 'doubt, reluctance, pause',
        antonyms: 'readiness, certainty',
        collocations: 'swallow one’s hesitation / without hesitation'
      },
      {
        word: 'murmur',
        phonetic: '/ˈmɜːmə(r)/',
        textbookRef: '人教版选择性必修一 Unit 4 P42',
        polysemyAndPos: 'v./n. 轻声呢喃，低声说（I murmured）。',
        wordFamily: 'murmur (v./n.)',
        confusable: { pairs: 'murmur（轻声低语） vs. mutter（不满地嘟囔）', mnemonic: '读音就像轻柔低语“磨磨”声，低头认错道歉最常用 murmured。' },
        synonyms: 'whisper, speak softly',
        antonyms: 'shout, yell, snap',
        collocations: 'murmur an apology / soft murmur'
      },
      {
        word: 'tenderly',
        phonetic: '/ˈtendəli/',
        textbookRef: '人教版必修二 Unit 5 P55',
        polysemyAndPos: 'adv. 温柔体贴地，慈爱地（smiled tenderly）。',
        wordFamily: 'tender (adj. 温柔的；嫩的) → tenderly (adv.) → tenderness (n.)',
        confusable: { pairs: 'tenderly（温柔地） vs. fiercely（凶猛地）', mnemonic: '外婆包容小辈时目光和微笑必用 tenderly。' },
        synonyms: 'gently, affectionately, warmly',
        antonyms: 'coldly, harshly, sternly',
        collocations: 'smile tenderly / touch tenderly'
      },
      {
        word: 'heal',
        phonetic: '/hiːl/',
        textbookRef: '人教版选择性必修二 Unit 5 P50',
        polysemyAndPos: 'v. 治愈，抚平（伤口/心结）（healing the quiet crack）。',
        wordFamily: 'heal (v.) → healing (adj./n. 治愈的) → healer (n.)',
        confusable: { pairs: 'heal（伤口或心结愈合） vs. cure（治愈具体疾病）', mnemonic: '时间或爱抚平心底裂痕用 heal，医生治好肺炎等病用 cure。' },
        synonyms: 'mend, soothe, restore',
        antonyms: 'wound, hurt, deepen',
        collocations: 'heal a rift / heal emotional cracks'
      }
    ],
    syntaxDissections: [
      {
        id: 's10_09_syn1',
        sentence: 'Before she could reach for a clean bowl from the cabinet, I stepped forward, swallowed my hesitation, and placed the linen-wrapped parcel gently beside the chopsticks.',
        zh: '赶在她去橱柜拿新碗之前，我上前一步，咽下多年来的犹豫，把用亚麻布裹好的小包裹轻轻放到筷子旁。',
        segments: [
          { text: 'Before she could reach for a clean bowl from the cabinet,', role: 'clause', label: 'Before引导时间状语从句（抢先动作）' },
          { text: 'I stepped forward, swallowed my hesitation, and placed the linen-wrapped parcel gently beside the chopsticks.', role: 'trunk', label: 'A, B, and C 三连动作链核心主干' }
        ],
        trunkSummary: 'I stepped forward, swallowed my hesitation, and placed the parcel beside the chopsticks',
        modifierSummary: 'Before 抢出紧迫感；“上前—咽下犹豫—轻放包裹”三连动作链让画面极具电影节奏感',
        gaokaoGrammarPoint: '三连动词链 A, B, and C 刻画连续心理与肢体动作',
        miniDrill: {
          prompt: '为什么把 three actions（stepped, swallowed, placed）放在同一句里而不是分三句写？',
          answer: '三连动词链能展现下定决心后一气呵成的连贯动作感，避免读后续写句式碎片化。',
          tip: '续写高分“动作三连法则”：起立/上前（大动作）+ 咽气/攥手（微心理）+ 递出/放下（核心交互）。'
        }
      },
      {
        id: 's10_09_syn2',
        sentence: 'Setting the golden-lined bowl on the table, she ladled hot egg noodles straight into it—warming my hands, and finally healing the quiet crack I had carried for years.',
        zh: '说着，她把那只嵌着金线的瓷碗摆上桌面，盛了一碗热气腾腾的鸡蛋面放进里面——暖透了我的双手，也终于抚平了我心里藏了多年的那道裂痕。',
        segments: [
          { text: 'Setting the golden-lined bowl on the table,', role: 'modifier', label: '现在分词作时间先导状语' },
          { text: 'she ladled hot egg noodles straight into it', role: 'trunk', label: '核心主干（主谓宾+介短）' },
          { text: '—warming my hands, and finally healing the quiet crack', role: 'modifier', label: '破折号双现在分词作结果状语（物理+心理双关）' },
          { text: 'I had carried for years.', role: 'clause', label: '省略that/which的定语从句（过去完成时）' }
        ],
        trunkSummary: 'she ladled hot egg noodles straight into it',
        modifierSummary: '句首 Setting... 引出前置动作；破折号后 warming + healing 实现由外而内的情感升华',
        gaokaoGrammarPoint: '前后分词呼应与破折号后双现在分词结果状语升华技巧',
        miniDrill: {
          prompt: '指出 the quiet crack I had carried for years 中从句为何用过去完成时 had carried。',
          answer: '“心里一直背负裂痕”始于十岁那年一直延续到外婆盛面和解这一刻（过去的过去），故用过去完成时 had carried 精准交代时间纵深。',
          tip: '注意定语从句先行词 crack 在从句中作 carried 的宾语，因此关系代词 that/which 可自然省略。'
        }
      }
    ],
    c2eDrills: [
      {
        directionLabel: '汉译英 · 家庭和解续写迁移 1',
        source: '咽下积攒已久的愧疚，我鼓起勇气把那只旧碗轻轻推到外婆面前。',
        reference: 'Swallowing my long-held guilt, I gathered my courage and gently nudged the old bowl toward Grandma.',
        keyPoints: [
          { label: '现在分词咽下情绪', patterns: ['swallowing', 'guilt'] },
          { label: '轻推瓷碗', patterns: ['nudged', 'toward'] }
        ]
      },
      {
        directionLabel: '汉译英 · 家庭和解续写迁移 2',
        source: '外婆温柔的宽容瞬间消融了我们之间维持数年的无声隔阂。',
        reference: 'Grandma’s tender forgiveness instantly melted away years of silent tension between us.',
        keyPoints: [
          { label: '温柔宽容', patterns: ['tender', 'forgiveness'] },
          { label: '消融沉默隔阂', patterns: ['melted away', 'silent tension'] }
        ]
      }
    ]
  }
);

const SET_10 = {
  ...SET_10_META,
  passages: SET_10_PASSAGES
};

export const EXAM_SETS = [SET_09, SET_10];
