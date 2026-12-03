// 湖北新高考英语模拟卷（三）（四）｜全卷 18 篇语篇精编数据集（batch_02.mjs）
// 严格遵循 schema-builder.mjs + thematic-atlas-expanded.mjs + question-quality-gate.mjs 规范

const SET_03 = {
  paper_year: '2025',
  paper_region: '湖北新高考模拟卷（三）',
  source_file_name: '2025年湖北新高考英语模拟卷（三）.docx',
  passages: [
    // =========================================================================
    // 03-01 阅读理解 A 篇 · 应用文 (culture_art)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_01',
      sectionKey: 'reading_a',
      topicKey: 'culture_art',
      title: '长江博物馆夜游特展指南（2025湖北新高考模拟卷（三） 阅读A篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Museum After Dark: Four Night Galleries Along the Yangtze

To celebrate Cultural Heritage Month, the Yangtze River Museum is extending its opening hours every Friday and Saturday evening from 18:30 to 21:30 throughout October. Below are four themed night galleries open to visitors with a valid evening pass.

1. Echoes of Ancient Bronze (Hall 2F)
Step into a softly lit hall displaying over 60 Chu-style bronze bells and ritual vessels dating back more than 2,400 years. Every hour on the hour, acoustic specialists play recorded chimes from original bells, allowing guests to hear authentic court music. Visitors may borrow free bone-conduction audio guides at the hall entrance.

2. Lacquerware Under Warm Light (Hall 3F)
Traditional Chu lacquerware is famous for its bold red-and-black patterns. Because harsh daylight can fade natural plant lacquer, this gallery uses low-heat fiber lighting at night to reveal fine brushstrokes on wooden bowls, screens, and musical stands. A conservator gives a 15-minute live talk at 19:30 on how ancient artisans prevented wood from cracking.

3. Steam and Steel: River Port Memories (Hall 1F)
Featuring historic maps, old ferry tickets, and restored brass ship lanterns, this exhibition traces how river trade shaped modern riverside cities over the past century. Interactive touch tables let visitors compare 1920s docks with today’s green riverbanks.

4. Paper-Cut Lantern Workshop (Atrium Garden)
Designed for families and high school art clubs, this hands-on corner invites guests to cut traditional river-flower patterns and fold eco-friendly paper lanterns. All paper and scissors are provided at no extra cost, though spaces are limited to 25 participants per 40-minute session.

Evening Admission & Notes:
• Adult pass: ¥40; High school & college students (with student ID): ¥20; Children under 12: Free.
• Passes must be reserved online at least 24 hours in advance; no on-site ticket sales after 18:00.
• Flash photography and tripods are prohibited in all exhibition halls to protect light-sensitive artifacts.

21. Which hall offers visitors a chance to listen to sounds from ancient instruments?
A. Hall 1F.
B. Hall 2F.
C. Hall 3F.
D. Atrium Garden.

22. Why does the lacquerware gallery operate with low-heat fiber lighting at night?
A. To save electricity during extended opening hours.
B. To highlight historic maps on interactive tables.
C. To prevent delicate natural coatings from fading.
D. To create dramatic shadows for flash photography.

23. What must a high school student do to attend the night exhibition?
A. Pay ¥40 at the museum ticket window at 18:30.
B. Bring personal scissors for the lantern workshop.
C. Book an evening pass online one day ahead of time.
D. Reserve a tripod permit before entering the halls.`,
      sentences: [
        {
          id: 's03_01_s1',
          en: 'To celebrate Cultural Heritage Month, the Yangtze River Museum is extending its opening hours every Friday and Saturday evening from 18:30 to 21:30 throughout October.',
          zh: '为庆祝文化遗产月，长江博物馆将在整个十月期间把每周五、周六晚间的开放时间延长至18:30至21:30。',
          highlightWords: ['extend', 'heritage']
        },
        {
          id: 's03_01_s2',
          en: 'Step into a softly lit hall displaying over 60 Chu-style bronze bells and ritual vessels dating back more than 2,400 years.',
          zh: '步入灯光柔和的展厅，这里陈列着60余件距今逾2400年的楚式青铜编钟与礼器。',
          highlightWords: ['display', 'date back']
        },
        {
          id: 's03_01_s3',
          en: 'Every hour on the hour, acoustic specialists play recorded chimes from original bells, allowing guests to hear authentic court music.',
          zh: '每逢整点，声学专家都会播放原件青铜编钟的实录钟声，让观众聆听原汁原味的宫廷雅乐。',
          highlightWords: ['acoustic', 'authentic']
        },
        {
          id: 's03_01_s4',
          en: 'Because harsh daylight can fade natural plant lacquer, this gallery uses low-heat fiber lighting at night to reveal fine brushstrokes on wooden bowls, screens, and musical stands.',
          zh: '由于强烈的日光会使天然生漆褪色，该展馆在夜间采用低温光纤照明，以展现木碗、屏风与乐器架上细腻的笔触。',
          highlightWords: ['fade', 'reveal']
        },
        {
          id: 's03_01_s5',
          en: 'A conservator gives a 15-minute live talk at 19:30 on how ancient artisans prevented wood from cracking.',
          zh: '一位文物修复师将在19:30带来15分钟的现场讲解，揭秘古代匠人如何防止木胎开裂。',
          highlightWords: ['conservator', 'artisan']
        },
        {
          id: 's03_01_s6',
          en: 'Featuring historic maps, old ferry tickets, and restored brass ship lanterns, this exhibition traces how river trade shaped modern riverside cities over the past century.',
          zh: '该展区以历史地图、老轮渡船票与修复后的黄铜船灯为特色，追溯了过去一个世纪里江河贸易如何塑造现代滨江城市。',
          highlightWords: ['feature', 'restore']
        },
        {
          id: 's03_01_s7',
          en: 'All paper and scissors are provided at no extra cost, though spaces are limited to 25 participants per 40-minute session.',
          zh: '所有纸张与剪刀均免费提供，不过每场40分钟的体验课名额仅限25人。',
          highlightWords: ['participant']
        },
        {
          id: 's03_01_s8',
          en: 'Passes must be reserved online at least 24 hours in advance; no on-site ticket sales after 18:00.',
          zh: '夜场通行证须至少提前24小时在线预约；18:00之后不设现场售票。',
          highlightWords: ['reserve', 'in advance']
        }
      ],
      vocabNetwork: [
        {
          word: 'extend',
          phonetic: '/ɪkˈstend/',
          textbookRef: '人教版选择性必修四 Unit 3 P26',
          polysemyAndPos: 'v. 延长（时间 extending opening hours）；延伸（距离）；伸出援手（extend a helping hand）。',
          wordFamily: 'extend (v.) → extension (n. 延长；扩建) → extensive (adj. 广泛的)',
          confusable: { pairs: 'extend（延长/延伸） vs. expand（扩大体积/规模）', mnemonic: 'tend=伸拉(延长)；pand=铺开(面积扩大)。' },
          synonyms: 'prolong, lengthen, stretch, broaden',
          antonyms: 'shorten, curtail, shrink',
          collocations: 'extend opening hours / extend a warm welcome'
        },
        {
          word: 'authentic',
          phonetic: '/ɔːˈθentɪk/',
          textbookRef: '人教版选择性必修三 Unit 1 P2',
          polysemyAndPos: 'adj. 真实的，原汁原味的，正宗的（authentic court music）。',
          wordFamily: 'authentic (adj.) → authentically (adv.) → authenticity (n. 真实性)',
          confusable: { pairs: 'authentic（真品/原味的） vs. artificial（人造的/虚假的）', mnemonic: 'auth-(权威作者亲作) → 货真价实正宗的。' },
          synonyms: 'genuine, real, original, true',
          antonyms: 'fake, counterfeit, artificial',
          collocations: 'authentic flavor / authentic historical records'
        },
        {
          word: 'fade',
          phonetic: '/feɪd/',
          textbookRef: '人教版必修三 Unit 1 P6',
          polysemyAndPos: 'v. 褪色，变淡（fade natural lacquer）；逐渐消逝（memories fade away）。',
          wordFamily: 'fade (v.) → faded (adj. 褪色的) → fading (adj. 渐弱的)',
          confusable: { pairs: 'fade（褪色/渐弱） vs. shade（阴凉/遮蔽）', mnemonic: 'f(风吹)+ade → 风吹日晒易褪色(fade)。' },
          synonyms: 'dim, pale, vanish, weaken',
          antonyms: 'brighten, intensify, deepen',
          collocations: 'fade in sunlight / fade away gradually'
        },
        {
          word: 'reveal',
          phonetic: '/rɪˈviːl/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'v. 揭示，展现，显露（reveal fine brushstrokes；reveal the truth）。',
          wordFamily: 'reveal (v.) → revelation (n. 揭示，令人惊讶的发现)',
          confusable: { pairs: 'reveal（揭示隐藏之物） vs. review（复习/回顾）', mnemonic: 're-(去掉)+veal(面纱 veil) → 掀开面纱=揭示。' },
          synonyms: 'uncover, expose, disclose, display',
          antonyms: 'conceal, hide, cover up',
          collocations: 'reveal details / reveal a secret'
        },
        {
          word: 'restore',
          phonetic: '/rɪˈstɔː(r)/',
          textbookRef: '人教版必修二 Unit 1 P4',
          polysemyAndPos: 'v. 修复（文物/古迹 restored brass lanterns）；恢复（信心/生态 restore balance）。',
          wordFamily: 'restore (v.) → restoration (n. 修复，恢复) → restorative (adj.)',
          confusable: { pairs: 'restore（修复恢复原貌） vs. store（储存）', mnemonic: 're-(重新)+store(存放回原位) → 修复复原。' },
          synonyms: 'repair, renovate, revive, recover',
          antonyms: 'damage, ruin, neglect',
          collocations: 'restore ancient relics / restore public confidence'
        },
        {
          word: 'feature',
          phonetic: '/ˈfiːtʃə(r)/',
          textbookRef: '人教版必修二 Unit 4 P40',
          polysemyAndPos: 'v. 以…为特色（featuring historic maps）；n. 特征，专题专栏。',
          wordFamily: 'feature (v./n.) → featured (adj. 主打的，重点展出的)',
          confusable: { pairs: 'feature（特色） vs. figure（数字/人物）', mnemonic: 'feat(亮点成就)+ure → 突出特色。' },
          synonyms: 'highlight, showcase, spotlight',
          antonyms: 'omit, overlook, downplay',
          collocations: 'feature traditional crafts / key features'
        },
        {
          word: 'reserve',
          phonetic: '/rɪˈzɜːv/',
          textbookRef: '人教版必修二 Unit 2 P16',
          polysemyAndPos: 'v. 预订，预约（reserve passes online）；保留；n. 自然保护区（wildlife reserve）。',
          wordFamily: 'reserve (v./n.) → reservation (n. 预订；保留意见) → reserved (adj. 矜持的；预留的)',
          confusable: { pairs: 'reserve（预订/保护区） vs. preserve（保存/保护文物）', mnemonic: 're-提前订座(reserve)；pre-提前护好防坏(preserve)。' },
          synonyms: 'book, secure, hold, set aside',
          antonyms: 'cancel, release, forfeit',
          collocations: 'reserve in advance / nature reserve'
        },
        {
          word: 'prohibit',
          phonetic: '/prəˈhɪbɪt/',
          textbookRef: '人教版选择性必修一 Unit 3 P26',
          polysemyAndPos: 'v. （明文规定）禁止（prohibit flash photography；prohibit sb. from doing）。',
          wordFamily: 'prohibit (v.) → prohibition (n. 禁止，禁令) → prohibitive (adj. 高得令人望而却步的)',
          confusable: { pairs: 'prohibit（正式禁止） vs. protect（保护）', mnemonic: 'pro-(向前)+hibit(阻挡) → 拦在前面禁止进入。' },
          synonyms: 'ban, forbid, bar, outlaw',
          antonyms: 'permit, allow, authorize',
          collocations: 'strictly prohibited / prohibit visitors from touching'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_01_syn1',
          sentence: 'Every hour on the hour, acoustic specialists play recorded chimes from original bells, allowing guests to hear authentic court music.',
          zh: '每逢整点，声学专家都会播放原件青铜编钟的实录钟声，让观众聆听原汁原味的宫廷雅乐。',
          segments: [
            { text: 'Every hour on the hour,', role: 'modifier', label: '时间状语（整点时刻）' },
            { text: 'acoustic specialists play recorded chimes from original bells,', role: 'trunk', label: '核心主干：主语+谓语+宾语' },
            { text: 'allowing guests to hear authentic court music.', role: 'modifier', label: '现在分词短语作结果状语（自然产生的结果）' }
          ],
          trunkSummary: 'Acoustic specialists play recorded chimes.',
          modifierSummary: '句首时间短语交代频率，句尾 allowing... 为现在分词作结果状语，表示前句动作自然引出的结果。',
          gaokaoGrammarPoint: '【语法填空高频】allow sb. to do sth. 搭配不定式；逗号后用现在分词 allowing 表主动顺承结果。',
          miniDrill: {
            prompt: '真题微练：The museum offers free audio guides, ____ (enable) visitors to explore at their own pace.',
            answer: 'enabling',
            tip: '逗号前句子完整，空格用现在分词 enabling 作结果状语，表示主句自然带来的便利。'
          }
        },
        {
          id: 's03_01_syn2',
          sentence: 'Featuring historic maps, old ferry tickets, and restored brass ship lanterns, this exhibition traces how river trade shaped modern riverside cities over the past century.',
          zh: '该展区以历史地图、老轮渡船票与修复后的黄铜船灯为特色，追溯了过去一个世纪里江河贸易如何塑造现代滨江城市。',
          segments: [
            { text: 'Featuring historic maps, old ferry tickets, and restored brass ship lanterns,', role: 'modifier', label: '句首现在分词短语作伴随/背景状语' },
            { text: 'this exhibition traces', role: 'trunk', label: '主干：主语+谓语' },
            { text: 'how river trade shaped modern riverside cities over the past century.', role: 'trunk', label: 'how 引导的宾语从句（作 traces 的宾语）' }
          ],
          trunkSummary: 'This exhibition traces how river trade shaped modern cities.',
          modifierSummary: '句首 Featuring... 与主语 this exhibition 为主动关系，展示展品亮点，是文化宣传文体典型句式。',
          gaokaoGrammarPoint: '【读写双核】1) feature 作动词“以…为特色”，与主语为主动关系用 V-ing；2) restored 为过去分词作前置定语表“被修复的”。',
          miniDrill: {
            prompt: '真题微练：____ (feature) over 60 bronze bells, Hall 2F attracts hundreds of visitors every night.',
            answer: 'Featuring',
            tip: 'Hall 2F 与 feature 为逻辑主动关系（展厅以…为特色），句首填现在分词 Featuring。'
          }
        }
      ],
      questions: [
        {
          qNo: 21,
          score: 2.5,
          typeTag: '细节理解 · 展区功能定位',
          stem: 'Which hall offers visitors a chance to listen to sounds from ancient instruments?',
          options: ['A. Hall 1F.', 'B. Hall 2F.', 'C. Hall 3F.', 'D. Atrium Garden.'],
          answer: 'B',
          evidenceQuote: '1. Echoes of Ancient Bronze (Hall 2F) ... acoustic specialists play recorded chimes from original bells, allowing guests to hear authentic court music.',
          paraphraseMap: 'listen to sounds from ancient instruments ⇄ hear authentic court music / recorded chimes from original bells',
          distractors: 'A 对应港口历史图物；C 对应漆器照明与讲座；D 对应纸灯笼手工体验，均无古乐器聆听。',
          analysis: '细节定位题。由第一部分小标题“Echoes of Ancient Bronze (Hall 2F)”及句中“play recorded chimes from original bells, allowing guests to hear authentic court music”可知，二楼展厅可聆听古代编钟钟声，故 B 项正确。'
        },
        {
          qNo: 22,
          score: 2.5,
          typeTag: '因果细节 · 文物保护原因',
          stem: 'Why does the lacquerware gallery operate with low-heat fiber lighting at night?',
          options: [
            'A. To save electricity during extended opening hours.',
            'B. To highlight historic maps on interactive tables.',
            'C. To prevent delicate natural coatings from fading.',
            'D. To create dramatic shadows for flash photography.'
          ],
          answer: 'C',
          evidenceQuote: 'Because harsh daylight can fade natural plant lacquer, this gallery uses low-heat fiber lighting at night to reveal fine brushstrokes...',
          paraphraseMap: 'prevent delicate natural coatings from fading ⇄ Because harsh daylight can fade natural plant lacquer',
          distractors: 'A 原文未提省电；B 混淆至 Hall 1F；D 与文末禁止闪光灯（Flash photography... prohibited）相悖。',
          analysis: '因果推理题。定位第2展区“Because harsh daylight can fade natural plant lacquer”，可知采用低温光纤照明是为了避免强烈日光导致天然植物生漆褪色，“natural coatings”同义替换“natural plant lacquer”，故选 C。'
        },
        {
          qNo: 23,
          score: 2.5,
          typeTag: '信息匹配 · 参展须知核验',
          stem: 'What must a high school student do to attend the night exhibition?',
          options: [
            'A. Pay ¥40 at the museum ticket window at 18:30.',
            'B. Bring personal scissors for the lantern workshop.',
            'C. Book an evening pass online one day ahead of time.',
            'D. Reserve a tripod permit before entering the halls.'
          ],
          answer: 'C',
          evidenceQuote: 'Passes must be reserved online at least 24 hours in advance; no on-site ticket sales after 18:00.',
          paraphraseMap: 'book an evening pass online one day ahead of time ⇄ Passes must be reserved online at least 24 hours in advance',
          distractors: 'A 错在价格（高中生 ¥20）且 18:00 后无现场售票；B 错在所有纸张剪刀免费提供；D 错在三脚架一律禁止入内。',
          analysis: '细节理解题。根据购票须知第二条“Passes must be reserved online at least 24 hours in advance”可知，须至少提前一天在线预约夜场通行证，故选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 文化遗产与工艺传承迁移 1',
          source: '博物馆采用温和照明保护脆弱文物，为传统漆艺注入了新的生机。',
          reference: 'The museum uses gentle lighting to preserve fragile relics, which breathes new life into traditional lacquer art.',
          keyPoints: [
            { label: 'preserve fragile relics', patterns: ['preserve', 'fragile'] },
            { label: 'breathe new life into', patterns: ['breathe new life into'] }
          ]
        },
        {
          directionLabel: '汉译英 · 文化遗产与工艺传承迁移 2',
          source: '这些修复后的展品不仅展现了古代匠人的智慧，也促进了跨文化理解。',
          reference: 'These restored exhibits not only reflect the wisdom of ancient artisans, but also promote cross-cultural understanding.',
          keyPoints: [
            { label: 'reflect the wisdom of ancient artisans', patterns: ['wisdom', 'artisans'] },
            { label: 'promote cross-cultural understanding', patterns: ['cross-cultural'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-02 阅读理解 B 篇 · 记叙文 (sports_teamwork)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_02',
      sectionKey: 'reading_b',
      topicKey: 'sports_teamwork',
      title: '无声泳池里的节奏破壁者（2025湖北新高考模拟卷（三） 阅读B篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

When sixteen-year-old Lin Hao climbed onto the starting block at the provincial youth swimming trials, the crowded pool hall went quiet—yet for Lin, the world had always been silent. Born with severe hearing loss, he could not hear the starting horn or the whistle of his coach, Zhou Yan.

For two years, Lin had trained twice as hard as his teammates, copying their kick rhythm by watching water splashes out of the corner of his eye. Still, relay exchanges remained his biggest hurdle. In a 4×100-meter medley relay, a swimmer who dives a fraction of a second late loses precious momentum; one who leaps too early disqualifies the whole squad. Unable to hear the incoming swimmer’s final shout or the crowd’s roar, Lin often hesitated on the block, watching his teammates lose hard-earned leads.

“Why don’t we build a language the water itself can carry?” Coach Zhou asked one rainy Tuesday after practice. Together with the team’s three other relay members, she experimented with a two-part cue system. First, the school physics club helped wire a waterproof amber LED strip along the bottom edge of the starting platform, triggered directly by the referee’s horn. Second, and more remarkably, Lin’s teammates learned to finish their final ten meters with an unmistakable double slap on the lane rope—sending a sharp, rhythmic pulse right through the block beneath Lin’s toes.

For weeks, the four boys stayed after evening sessions to drill the handoff. Lin stood barefoot on the block, eyes fixed on the lane floor, training his soles to distinguish the gentle ripple of ordinary waves from the crisp double tap of an arriving partner. His teammates practiced adjusting their stroke count so their touch and rope-tap always landed on beat.

On the morning of the provincial finals, Lin took the anchor leg. As his third teammate powered toward the wall, Lin felt two sharp pulses climb through the fiberglass platform. Without a blink of doubt, he launched cleanly into the water, slicing past the rival lane by half a body length to secure silver. Climbing out of the pool, Lin did not check the scoreboard first; he raised his hand to tap the lane rope twice—his team’s silent thank-you that needed no words.

24. What was Lin Hao’s main difficulty in relay races before the new system was introduced?
A. He could not match his teammates’ kicking speed.
B. He struggled to judge the exact moment to dive in.
C. He frequently misread the referee’s hand signals.
D. He was easily distracted by the noisy crowd.

25. What does the underlined phrase “on beat” in Paragraph 4 most probably mean?
A. With maximum force.
B. At the precise right timing.
C. Without touching the lane rope.
D. Under bright underwater lights.

26. How did Coach Zhou and the teammates solve Lin’s problem?
A. By asking officials to use louder starting horns.
B. By moving Lin to the first leg of every relay race.
C. By combining an LED light signal with tactile rope pulses.
D. By hiring a sign-language interpreter to stand poolside.

27. Which of the following best describes Lin Hao’s team?
A. Ambitious and fiercely competitive.
B. Cautious and hesitant under pressure.
C. Inventive and deeply supportive.
D. Strict and dependent on technology.`,
      sentences: [
        {
          id: 's03_02_s1',
          en: 'When sixteen-year-old Lin Hao climbed onto the starting block at the provincial youth swimming trials, the crowded pool hall went quiet—yet for Lin, the world had always been silent.',
          zh: '当十六岁的林浩站上省青少年游泳选拔赛的出发台时，熙攘的游泳馆安静了下来——然而对林浩而言，这个世界向来是无声的。',
          highlightWords: ['starting block', 'trial']
        },
        {
          id: 's03_02_s2',
          en: 'For two years, Lin had trained twice as hard as his teammates, copying their kick rhythm by watching water splashes out of the corner of his eye.',
          zh: '两年来，林浩付出了比队友多一倍的训练努力，靠余光观察水花来模仿大家的打腿节奏。',
          highlightWords: ['rhythm', 'splash']
        },
        {
          id: 's03_02_s3',
          en: 'In a 4×100-meter medley relay, a swimmer who dives a fraction of a second late loses precious momentum; one who leaps too early disqualifies the whole squad.',
          zh: '在4×100米混合泳接力中，晚入水零点几秒就会损失宝贵的冲刺势能；而起跳太早则会使整支队伍失去比赛资格。',
          highlightWords: ['momentum', 'disqualify']
        },
        {
          id: 's03_02_s4',
          en: 'Unable to hear the incoming swimmer’s final shout or the crowd’s roar, Lin often hesitated on the block, watching his teammates lose hard-earned leads.',
          zh: '由于听不见游近队友的最后呼喊或观众的呐喊，林浩常常在出发台上犹豫，眼睁睁看着队友们辛苦建立的领先优势流失。',
          highlightWords: ['hesitate', 'hard-earned']
        },
        {
          id: 's03_02_s5',
          en: 'First, the school physics club helped wire a waterproof amber LED strip along the bottom edge of the starting platform, triggered directly by the referee’s horn.',
          zh: '首先，学校物理社帮忙沿出发台底边安装了一条防水琥珀色LED灯带，由裁判发令哨直接触发亮起。',
          highlightWords: ['waterproof', 'trigger']
        },
        {
          id: 's03_02_s6',
          en: 'Second, and more remarkably, Lin’s teammates learned to finish their final ten meters with an unmistakable double slap on the lane rope—sending a sharp, rhythmic pulse right through the block beneath Lin’s toes.',
          zh: '其次，更令人赞叹的是，林浩的队友们学会了在最后十米用清晰有力的两下拍击泳道线，将鲜明而有节奏的震动脉冲一路传到林浩脚趾下的出发台上。',
          highlightWords: ['unmistakable', 'pulse']
        },
        {
          id: 's03_02_s7',
          en: 'Lin stood barefoot on the block, eyes fixed on the lane floor, training his soles to distinguish the gentle ripple of ordinary waves from the crisp double tap of an arriving partner.',
          zh: '林浩光脚站在出发台上，双眼紧盯泳道池底，训练自己的脚底分辨普通水波的轻柔涟漪与抵达队友清脆的两次叩击。',
          highlightWords: ['distinguish', 'crisp']
        },
        {
          id: 's03_02_s8',
          en: 'Without a blink of doubt, he launched cleanly into the water, slicing past the rival lane by half a body length to secure silver.',
          zh: '他毫不犹豫地干净利落跃入水中，以半个身位的优势超越邻道对手，锁定一枚银牌。',
          highlightWords: ['launch', 'secure']
        },
        {
          id: 's03_02_s9',
          en: 'Climbing out of the pool, Lin did not check the scoreboard first; he raised his hand to tap the lane rope twice—his team’s silent thank-you that needed no words.',
          zh: '爬出泳池后，林浩没有先看记分牌，而是抬手轻拍了两下泳道线——这是他们团队之间无需言语的默契谢意。',
          highlightWords: ['scoreboard']
        }
      ],
      vocabNetwork: [
        {
          word: 'hurdle',
          phonetic: '/ˈhɜːdl/',
          textbookRef: '人教版必修一 Unit 3 P38',
          polysemyAndPos: 'n. 跨栏（体育）；【隐喻高频】难关，障碍（his biggest hurdle 最大的障碍）。',
          wordFamily: 'hurdle (n./v. 跨栏；克服障碍) → hurdler (n. 跨栏运动员)',
          confusable: { pairs: 'hurdle（跨栏/难关） vs. huddle（挤成一团/围聚商议）', mnemonic: 'r 像跨栏杆(hurdle)；dd 像两个人靠在一起低头商量(huddle)。' },
          synonyms: 'obstacle, barrier, difficulty, challenge',
          antonyms: 'advantage, stepping stone, aid',
          collocations: 'overcome a hurdle / mental hurdle'
        },
        {
          word: 'momentum',
          phonetic: '/məˈmentəm/',
          textbookRef: '人教版选择性必修二 Unit 4 P39',
          polysemyAndPos: 'n. 冲力，势头，发展动力（lose precious momentum 失去势头；gain momentum）。',
          wordFamily: 'moment (n. 瞬间) → momentary (adj. 短暂的) → momentum (n. 冲量/势头)',
          confusable: { pairs: 'momentum（前进势头） vs. monument（纪念碑）', mnemonic: 'mo-ment-um 推动这一刻(moment)持续往前冲的“势头”。' },
          synonyms: 'impetus, drive, force, thrust',
          antonyms: 'stagnation, hesitation, drag',
          collocations: 'build momentum / lose precious momentum'
        },
        {
          word: 'hesitate',
          phonetic: '/ˈhezɪteɪt/',
          textbookRef: '人教版必修三 Unit 5 P53',
          polysemyAndPos: 'v. 犹豫，踌躇（hesitate on the block；don’t hesitate to ask 尽管问）。',
          wordFamily: 'hesitate (v.) → hesitation (n. 犹豫) → hesitant (adj. 犹豫的)',
          confusable: { pairs: 'hesitate（犹豫） vs. heritage（遗产）', mnemonic: 'he-sit-ate 他坐着犹豫该不该吃(hesitate)。' },
          synonyms: 'pause, waver, falter, hang back',
          antonyms: 'act decisively, plunge in, commit',
          collocations: 'hesitate to dive / without hesitation'
        },
        {
          word: 'trigger',
          phonetic: '/ˈtrɪɡə(r)/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'v. 触发，引发（triggered by the referee’s horn）；n. 扳机；诱因。',
          wordFamily: 'trigger (v./n.) → triggered (adj.)',
          confusable: { pairs: 'trigger（触发/引发） vs. target（目标）', mnemonic: '扣动扳机(trigger)瞬间引爆/触发连锁反应。' },
          synonyms: 'activate, spark, set off, prompt',
          antonyms: 'halt, suppress, prevent',
          collocations: 'trigger a reaction / trigger an alarm'
        },
        {
          word: 'pulse',
          phonetic: '/pʌls/',
          textbookRef: '人教版选择性必修二 Unit 5 P51',
          polysemyAndPos: 'n. 脉冲，节拍震动（a sharp, rhythmic pulse）；脉搏；v. 跳动。',
          wordFamily: 'pulse (n./v.) → pulsation (n. 搏动，脉动)',
          confusable: { pairs: 'pulse（脉搏/脉冲） vs. pause（暂停）', mnemonic: 'l 像跳动的线条(pulse脉搏)；au 像歇一口气(pause暂停)。' },
          synonyms: 'vibration, beat, throb, rhythm',
          antonyms: 'stillness, calm, silence',
          collocations: 'take one’s pulse / rhythmic pulse'
        },
        {
          word: 'distinguish',
          phonetic: '/dɪˈstɪŋɡwɪʃ/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'v. 区分，辨别（distinguish A from B）；使出众（distinguished 杰出的）。',
          wordFamily: 'distinguish (v.) → distinguished (adj. 卓越的) → distinction (n. 区别；荣誉)',
          confusable: { pairs: 'distinguish（区分） vs. extinguish（扑灭）', mnemonic: 'dis-分开看清(区分)；ex-把火弄出去(扑灭)。' },
          synonyms: 'tell apart, differentiate, recognize',
          antonyms: 'confuse, mix up, blur',
          collocations: 'distinguish A from B / distinguish oneself'
        },
        {
          word: 'launch',
          phonetic: '/lɔːntʃ/',
          textbookRef: '人教版必修三 Unit 4 P40',
          polysemyAndPos: 'v. 猛然跃入，冲出（launched cleanly into the water）；发射；发起活动。',
          wordFamily: 'launch (v./n.) → launcher (n. 发射装置)',
          confusable: { pairs: 'launch（发起/发射/跃入） vs. lunch（午餐）', mnemonic: '多一个 a 像火箭箭头向上发射(launch)。' },
          synonyms: 'spring, dive, propel, initiate',
          antonyms: 'withdraw, hold back, halt',
          collocations: 'launch into the pool / launch a campaign'
        },
        {
          word: 'secure',
          phonetic: '/sɪˈkjʊə(r)/',
          textbookRef: '人教版选择性必修一 Unit 2 P14',
          polysemyAndPos: 'v. 【熟词生义】成功获得，锁定胜局（secure silver 锁定银牌）；adj. 安全的，稳固的。',
          wordFamily: 'secure (v./adj.) → securely (adv.) → security (n. 安全)',
          confusable: { pairs: 'secure（安全/锁定获得） vs. rescue（营救）', mnemonic: 'se(分开)+cure(照料妥当) → 安稳拿下(secure)。' },
          synonyms: 'win, obtain, lock in, guarantee',
          antonyms: 'lose, forfeit, endanger',
          collocations: 'secure a medal / feel secure'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_02_syn1',
          sentence: 'Unable to hear the incoming swimmer’s final shout or the crowd’s roar, Lin often hesitated on the block, watching his teammates lose hard-earned leads.',
          zh: '由于听不见游近队友的最后呼喊或观众的呐喊，林浩常常在出发台上犹豫，眼睁睁看着队友们辛苦建立的领先优势流失。',
          segments: [
            { text: 'Unable to hear the incoming swimmer’s final shout or the crowd’s roar,', role: 'modifier', label: '形容词短语置句首作原因状语' },
            { text: 'Lin often hesitated on the block,', role: 'trunk', label: '主干：主语+谓语+地点状语' },
            { text: 'watching his teammates lose hard-earned leads.', role: 'modifier', label: '现在分词短语作伴随状语（含 watch sb. do 复合宾语）' }
          ],
          trunkSummary: 'Lin often hesitated on the block.',
          modifierSummary: '前有形容词短语交代失聪原因，后有 watching... 描绘眼看优势丧失的无奈画面，前后夹击主干极具画面感。',
          gaokaoGrammarPoint: '【读后续写+语法填空双高分】1) 形容词短语（Unable to...）置句首作状语；2) watch sb. do sth. 强调看到动作全过程（不带 to）。',
          miniDrill: {
            prompt: '读后续写仿写微练：____ (determine) not to let his teammates down, Lin trained his feet to read the water.',
            answer: 'Determined',
            tip: 'be determined to do 省略 be 动词，直接以过去分词/形容词 Determined 放句首作状语。'
          }
        },
        {
          id: 's03_02_syn2',
          sentence: 'Lin stood barefoot on the block, eyes fixed on the lane floor, training his soles to distinguish the gentle ripple of ordinary waves from the crisp double tap of an arriving partner.',
          zh: '林浩光脚站在出发台上，双眼紧盯泳道池底，训练自己的脚底分辨普通水波的轻柔涟漪与抵达队友清脆的两次叩击。',
          segments: [
            { text: 'Lin stood barefoot on the block,', role: 'trunk', label: '主干：主语+谓语+主语补足语+状语' },
            { text: 'eyes fixed on the lane floor,', role: 'modifier', label: '独立主格结构（名词+过去分词）刻画专注神态' },
            { text: 'training his soles to distinguish the gentle ripple of ordinary waves from the crisp double tap of an arriving partner.', role: 'modifier', label: '现在分词短语作伴随状语（distinguish A from B）' }
          ],
          trunkSummary: 'Lin stood barefoot on the block.',
          modifierSummary: 'eyes fixed on... 是典型独立主格神态描写，紧接 training... 呈现动作细节，可直接在续写中迁移使用。',
          gaokaoGrammarPoint: '【读后续写王牌结构】独立主格 eyes fixed on...（eyes 与 fix 为被动关系，fix one’s eyes on → eyes fixed on）。',
          miniDrill: {
            prompt: '语法填空微练：He stood on the platform, his eyes ____ (fix) on the water below.',
            answer: 'fixed',
            tip: 'his eyes 与 fix 之间是被动关系，构成独立主格结构，填过去分词 fixed。'
          }
        }
      ],
      questions: [
        {
          qNo: 24,
          score: 2.5,
          typeTag: '细节理解 · 困境缘由',
          stem: 'What was Lin Hao’s main difficulty in relay races before the new system was introduced?',
          options: [
            'A. He could not match his teammates’ kicking speed.',
            'B. He struggled to judge the exact moment to dive in.',
            'C. He frequently misread the referee’s hand signals.',
            'D. He was easily distracted by the noisy crowd.'
          ],
          answer: 'B',
          evidenceQuote: 'Unable to hear the incoming swimmer’s final shout or the crowd’s roar, Lin often hesitated on the block, watching his teammates lose hard-earned leads.',
          paraphraseMap: 'struggled to judge the exact moment to dive in ⇄ dives a fraction of a second late / leaps too early / hesitated on the block',
          distractors: 'A 原文说他能靠观察水花模仿打腿节奏；C 原文未提裁判手势；D 他听不见嘈杂人群声，并非被噪音干扰。',
          analysis: '细节理解题。第二段指出接力交接时晚跳零点几秒或抢跳都会失利甚至犯规，而林浩听不见队友呼喊经常在出发台犹豫，难以把握入水时机，故选 B。'
        },
        {
          qNo: 25,
          score: 2.5,
          typeTag: '词义猜测 · 语境推断',
          stem: 'What does the underlined phrase “on beat” in Paragraph 4 most probably mean?',
          options: [
            'A. With maximum force.',
            'B. At the precise right timing.',
            'C. Without touching the lane rope.',
            'D. Under bright underwater lights.'
          ],
          answer: 'B',
          evidenceQuote: 'His teammates practiced adjusting their stroke count so their touch and rope-tap always landed on beat.',
          paraphraseMap: 'on beat ⇄ adjusting their stroke count so their touch and rope-tap landed precisely in rhythm / at the right timing',
          distractors: 'A 侧重力量而非节奏时机；C 与“double slap on the lane rope”相反；D 曲解 LED 灯带作用。',
          analysis: '词义猜测题。第四段讲述队友反复调整划水次数，使触壁和拍击泳道线的动作恰好踩在节拍与精准时机上（on beat），配合第三段“rhythmic pulse”可知意为“在精准恰当的时机”，故选 B。'
        },
        {
          qNo: 26,
          score: 2.5,
          typeTag: '细节理解 · 问题解决策略',
          stem: 'How did Coach Zhou and the teammates solve Lin’s problem?',
          options: [
            'A. By asking officials to use louder starting horns.',
            'B. By moving Lin to the first leg of every relay race.',
            'C. By combining an LED light signal with tactile rope pulses.',
            'D. By hiring a sign-language interpreter to stand poolside.'
          ],
          answer: 'C',
          evidenceQuote: 'First, the school physics club helped wire a waterproof amber LED strip... Second, and more remarkably, Lin’s teammates learned to finish their final ten meters with an unmistakable double slap on the lane rope...',
          paraphraseMap: 'combining an LED light signal with tactile rope pulses ⇄ a two-part cue system (LED strip + double slap sending a rhythmic pulse)',
          distractors: 'A、D 在原文中均无依据；B 末段明确林浩游的是最后一棒（anchor leg），而非第一棒。',
          analysis: '细节理解题。第三段详细说明教练与队友设计的双信号系统：水下琥珀色 LED 灯带发令提示 + 队友双拍泳道线传递触觉震动脉冲，故 C 项准确概括。'
        },
        {
          qNo: 27,
          score: 2.5,
          typeTag: '人物评价 · 团队品质概括',
          stem: 'Which of the following best describes Lin Hao’s team?',
          options: [
            'A. Ambitious and fiercely competitive.',
            'B. Cautious and hesitant under pressure.',
            'C. Inventive and deeply supportive.',
            'D. Strict and dependent on technology.'
          ],
          answer: 'C',
          evidenceQuote: '“Why don’t we build a language the water itself can carry?” ... For weeks, the four boys stayed after evening sessions to drill the handoff.',
          paraphraseMap: 'inventive（富有创意）⇄ build a language the water itself can carry; deeply supportive（互相支持）⇄ stayed after sessions to drill + silent thank-you',
          distractors: 'A“野心勃勃、好胜心极强”未体现互助温度；B 与决赛果断冲刺夺银相悖；D 忽略了团队默契拍绳的人文核心，仅靠技术无法完成接力。',
          analysis: '推理判断题。教练与队员集思广益创造“水波语言”，放学后留下来陪林浩打磨配合，赛后用无声拍绳致谢，充分体现了团队富有创造力（inventive）且温暖互助（supportive），故选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 体育精神与协作迁移 1',
          source: '经过数周的顽强训练，林浩终于在决赛中超越了自己的最好成绩。',
          reference: 'After weeks of intense training, Lin Hao finally surpassed his personal best in the finals.',
          keyPoints: [
            { label: 'intense training', patterns: ['intense'] },
            { label: 'surpass his personal best', patterns: ['surpass', 'personal best'] }
          ]
        },
        {
          directionLabel: '汉译英 · 体育精神与协作迁移 2',
          source: '这枚银牌让队员们领悟到，团队协作比个人荣誉更加闪耀。',
          reference: 'This silver medal helped the teammates learn that teamwork outshines individual glory.',
          keyPoints: [
            { label: 'learn that teamwork outshines individual glory', patterns: ['teamwork', 'outshine'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-03 阅读理解 C 篇 · 说明文 (climate_ocean)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_03',
      sectionKey: 'reading_c',
      topicKey: 'climate_ocean',
      title: '深海海藻森林的“蓝碳”封存机制（2025湖北新高考模拟卷（三） 阅读C篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Walking along a rocky coastline at low tide, most beachgoers view tangled piles of brown kelp as slippery litter. Yet beneath cold coastal waves, giant kelp forests form some of the fastest-growing ecosystems on Earth—and marine scientists now recognize them as quiet giants in the global carbon cycle.

Unlike land trees that lock carbon inside long-lived trunks, kelp grows rapidly—sometimes stretching half a meter in a single day—by absorbing dissolved carbon dioxide directly from seawater. At first glance, that speed posed a puzzle: if kelp blades decay within months, how could they store carbon over the long run?

A recent international study led by marine ecologist Dr. Hannah Okafor tracked kelp fragments along continental shelves using acoustic sensors and deep-sea cameras. The team found that storm currents regularly tear loose old kelp blades and sweep them down steep underwater canyons. Once the plant debris sinks below 1,000 meters—a cold, low-oxygen zone where decomposition slows dramatically—its carbon can remain isolated from the atmosphere for centuries. Across temperate coastlines, these sunken kelp trails export an estimated 50 million tons of carbon into deep ocean basins every year, roughly comparable to the annual emissions of millions of passenger cars.

However, the future of this “blue carbon conveyor” is far from guaranteed. As marine heatwaves grow more frequent, warmer surface waters carry fewer nutrients and weaken kelp attachment points, causing once-dense underwater canopies to shrink. In some regions, exploding populations of sea urchins—previously kept in check by sea otters—have chewed thriving kelp beds down into bare rock.

Encouragingly, conservation projects in Norway, Tasmania, and northern China are testing practical solutions. By restoring predator balances, seeding heat-tolerant kelp strains on coastal ropes, and protecting deep-canyon outflow zones from bottom trawling, researchers aim to keep this natural carbon pipeline functioning. As Dr. Okafor puts it, “Protecting underwater forests is not about planting something exotic; it is about letting an ancient ocean engine do the work it evolved to do.”

28. What puzzled scientists about giant kelp as a carbon sink at first?
A. Its growth rate was much slower than that of land trees.
B. Its tissues broke down too quickly to hold carbon long-term.
C. It released carbon dioxide back into cold seawater.
D. It could only survive in deep, dark ocean trenches.

29. How does kelp carbon get stored for centuries according to Dr. Okafor’s study?
A. Roots anchor carbon firmly inside coastal rocks.
B. Marine animals consume kelp and bury it in shallow sand.
C. Currents carry broken kelp into deep, slow-decay ocean zones.
D. Surface sunlight hardens kelp blades into mineral layers.

30. What is Paragraph 4 mainly about?
A. The rising economic cost of mapping underwater canyons.
B. Threats that are weakening global kelp forest coverage.
C. New commercial uses for sea urchins in coastal cities.
D. How warm waters speed up kelp growth during storms.

31. What can be inferred from Dr. Okafor’s remark in the last paragraph?
A. Restoring kelp forests relies mainly on natural ecological processes.
B. Coastal nations should replace land forests with marine kelp farms.
C. Exotic seaweed species are required to survive ocean warming.
D. Bottom trawling helps kelp spores spread to deeper waters.`,
      sentences: [
        {
          id: 's03_03_s1',
          en: 'Yet beneath cold coastal waves, giant kelp forests form some of the fastest-growing ecosystems on Earth—and marine scientists now recognize them as quiet giants in the global carbon cycle.',
          zh: '然而在冰冷的近岸海浪之下，巨型海藻森林构成了地球上生长最快的生态系统之一——海洋科学家如今将其视为全球碳循环中沉默的巨人。',
          highlightWords: ['ecosystem', 'carbon cycle']
        },
        {
          id: 's03_03_s2',
          en: 'Unlike land trees that lock carbon inside long-lived trunks, kelp grows rapidly—sometimes stretching half a meter in a single day—by absorbing dissolved carbon dioxide directly from seawater.',
          zh: '与将碳封存在长寿树干内的陆地树木不同，巨藻直接从海水中吸收溶解的二氧化碳而飞速生长，有时单日就能伸长半米。',
          highlightWords: ['absorb', 'dissolved']
        },
        {
          id: 's03_03_s3',
          en: 'At first glance, that speed posed a puzzle: if kelp blades decay within months, how could they store carbon over the long run?',
          zh: '乍看之下，这种生长速度曾引发一个谜题：既然海藻叶片在几个月内就会腐烂分解，它们又如何实现长期储碳呢？',
          highlightWords: ['decay', 'in the long run']
        },
        {
          id: 's03_03_s4',
          en: 'The team found that storm currents regularly tear loose old kelp blades and sweep them down steep underwater canyons.',
          zh: '研究团队发现，风暴洋流会定期撕扯下老化的海藻叶片，并将其卷入陡峭的海底峡谷深处。',
          highlightWords: ['current', 'canyon']
        },
        {
          id: 's03_03_s5',
          en: 'Once the plant debris sinks below 1,000 meters—a cold, low-oxygen zone where decomposition slows dramatically—its carbon can remain isolated from the atmosphere for centuries.',
          zh: '一旦这些植物碎屑沉降至1000米以下——那是一片寒冷、低氧且分解作用急剧放缓的水域——其中的碳便能与大气隔绝数个世纪。',
          highlightWords: ['debris', 'isolated']
        },
        {
          id: 's03_03_s6',
          en: 'Across temperate coastlines, these sunken kelp trails export an estimated 50 million tons of carbon into deep ocean basins every year, roughly comparable to the annual emissions of millions of passenger cars.',
          zh: '在温带海岸线沿线，这些下沉的海藻碎屑带每年估计向深海盆地输送约5000万吨碳，大体相当于数百万辆乘用车的年排放量。',
          highlightWords: ['export', 'comparable']
        },
        {
          id: 's03_03_s7',
          en: 'As marine heatwaves grow more frequent, warmer surface waters carry fewer nutrients and weaken kelp attachment points, causing once-dense underwater canopies to shrink.',
          zh: '随着海洋热浪日益频繁，变暖的表层海水携带的营养物质减少，并削弱了海藻的附着点，致使曾经茂密的水下藻冠不断萎缩。',
          highlightWords: ['heatwave', 'shrink']
        },
        {
          id: 's03_03_s8',
          en: 'In some regions, exploding populations of sea urchins—previously kept in check by sea otters—have chewed thriving kelp beds down into bare rock.',
          zh: '在一些海域，此前受海獭捕食控制而维持平衡的海胆种群数量暴增，将繁茂的海藻床啃食成了光秃秃的岩石。',
          highlightWords: ['keep in check', 'thriving']
        },
        {
          id: 's03_03_s9',
          en: 'As Dr. Okafor puts it, “Protecting underwater forests is not about planting something exotic; it is about letting an ancient ocean engine do the work it evolved to do.”',
          zh: '正如奥卡福博士所言：“保护水下森林并非要引进什么外来物种，而是要让这座古老的海洋引擎发挥它演化而来的本职功能。”',
          highlightWords: ['exotic', 'evolve']
        }
      ],
      vocabNetwork: [
        {
          word: 'absorb',
          phonetic: '/əbˈzɔːb/',
          textbookRef: '人教版选择性必修二 Unit 1 P2',
          polysemyAndPos: 'v. 吸收（热量/碳/液体 absorbing dissolved CO2）；【熟词生义】全神贯注（be absorbed in）。',
          wordFamily: 'absorb (v.) → absorbed (adj. 专注的) → absorption (n. 吸收)',
          confusable: { pairs: 'absorb（吸收/吸引） vs. observe（观察/遵守）', mnemonic: 'ab-(吸进来)+sorb(吞咽) → 吸收；ob-(朝前看) → 观察。' },
          synonyms: 'take in, soak up, assimilate',
          antonyms: 'release, emit, discharge',
          collocations: 'absorb carbon dioxide / be absorbed in reading'
        },
        {
          word: 'decay',
          phonetic: '/dɪˈkeɪ/',
          textbookRef: '人教版选择性必修四 Unit 2 P15',
          polysemyAndPos: 'v./n. 腐烂，分解（kelp blades decay within months）；衰落，蛀牙（tooth decay）。',
          wordFamily: 'decay (v./n.) → decayed (adj. 腐朽的)',
          confusable: { pairs: 'decay（腐烂/衰败） vs. delay（推迟）', mnemonic: 'de-向下+cay(落下) → 腐烂衰败(decay)。' },
          synonyms: 'decompose, rot, break down, decline',
          antonyms: 'flourish, thrive, preserve',
          collocations: 'decay rapidly / tooth decay'
        },
        {
          word: 'current',
          phonetic: '/ˈkʌrənt/',
          textbookRef: '人教版选择性必修三 Unit 3 P28',
          polysemyAndPos: 'n. 洋流，水流（storm currents）；电流；adj. 当前的，现行的（current trend）。',
          wordFamily: 'current (n./adj.) → currently (adv. 目前，当前)',
          confusable: { pairs: 'current（水流/当前的） vs. currency（货币/流通）', mnemonic: 'cur=跑/流：水流(current)在跑，钱在流通(currency)。' },
          synonyms: 'stream, flow, tide; present, ongoing',
          antonyms: 'stagnation; past, outdated',
          collocations: 'ocean currents / current situation'
        },
        {
          word: 'isolate',
          phonetic: '/ˈaɪsəleɪt/',
          textbookRef: '人教版选择性必修一 Unit 1 P5',
          polysemyAndPos: 'v. 使隔离，使孤立（remain isolated from the atmosphere）。',
          wordFamily: 'isolate (v.) → isolated (adj. 孤立的/偏远的) → isolation (n. 隔离)',
          confusable: { pairs: 'isolate（隔离/孤立） vs. insulate（隔热/绝缘）', mnemonic: 'i-sol(单独/太阳) → 单独隔开(isolate)。' },
          synonyms: 'separate, seal off, cut off, sequester',
          antonyms: 'integrate, connect, expose',
          collocations: 'isolated from the outside world / in isolation'
        },
        {
          word: 'comparable',
          phonetic: '/ˈkɒmpərəbl/',
          textbookRef: '人教版选择性必修二 Unit 3 P29',
          polysemyAndPos: 'adj. 可比的，大致相当的（roughly comparable to... 与…相当）。',
          wordFamily: 'compare (v. 比较) → comparison (n.) → comparable (adj.)',
          confusable: { pairs: 'comparable（水平相当可比的） vs. comparative（比较级的/相对的）', mnemonic: 'comparable to A（与A旗鼓相当）；comparative study（比较研究）。' },
          synonyms: 'equivalent, similar, parallel, matching',
          antonyms: 'incomparable, vastly different',
          collocations: 'comparable to / beyond compare'
        },
        {
          word: 'shrink',
          phonetic: '/ʃrɪŋk/',
          textbookRef: '人教版选择性必修三 Unit 4 P39',
          polysemyAndPos: 'v. 缩小，萎缩（causing canopies to shrink；shrink-shrank-shrunk）。',
          wordFamily: 'shrink (v.) → shrinkage (n. 收缩，萎缩)',
          confusable: { pairs: 'shrink（缩水/萎缩） vs. sink（下沉）', mnemonic: 'shr-像揉皱变小(shrink)；sink 掉进水底(下沉)。' },
          synonyms: 'contract, dwindle, decline, diminish',
          antonyms: 'expand, grow, swell',
          collocations: 'shrink rapidly / shrink from responsibility'
        },
        {
          word: 'tolerant',
          phonetic: '/ˈtɒlərənt/',
          textbookRef: '人教版选择性必修四 Unit 4 P40',
          polysemyAndPos: 'adj. 耐受的（heat-tolerant 耐热的）；宽容的（be tolerant of differences）。',
          wordFamily: 'tolerate (v. 容忍/耐受) → tolerant (adj.) → tolerance (n. 耐受力；宽容)',
          confusable: { pairs: 'tolerant（宽容的/耐受的） vs. tolerable（尚可忍受的）', mnemonic: '人/物种主动抗衡宽容用 -ant(heat-tolerant)；条件凑合忍受用 -able。' },
          synonyms: 'resistant, resilient, enduring, broad-minded',
          antonyms: 'intolerant, sensitive, fragile',
          collocations: 'heat-tolerant strains / be tolerant of'
        },
        {
          word: 'exotic',
          phonetic: '/ɪɡˈzɒtɪk/',
          textbookRef: '人教版必修一 Unit 2 P26',
          polysemyAndPos: 'adj. 外来的，异国风情的（planting something exotic 引入外来物种）；奇特的。',
          wordFamily: 'exotic (adj.) → exotically (adv.) → exoticism (n.)',
          confusable: { pairs: 'exotic（外来的/异域的） vs. toxic（有毒的）', mnemonic: 'exo-(外部的) → 来自外部异域的(exotic)；tox-(毒) → 有毒(toxic)。' },
          synonyms: 'foreign, non-native, unfamiliar',
          antonyms: 'native, local, indigenous',
          collocations: 'exotic species / exotic plants'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_03_syn1',
          sentence: 'Unlike land trees that lock carbon inside long-lived trunks, kelp grows rapidly—sometimes stretching half a meter in a single day—by absorbing dissolved carbon dioxide directly from seawater.',
          zh: '与将碳封存在长寿树干内的陆地树木不同，巨藻直接从海水中吸收溶解的二氧化碳而飞速生长，有时单日就能伸长半米。',
          segments: [
            { text: 'Unlike land trees', role: 'modifier', label: '对比介词短语' },
            { text: 'that lock carbon inside long-lived trunks,', role: 'modifier', label: '定语从句修饰 land trees' },
            { text: 'kelp grows rapidly', role: 'trunk', label: '主干：主语+谓语+状语' },
            { text: '—sometimes stretching half a meter in a single day—', role: 'modifier', label: '破折号插入语（现在分词作补充说明）' },
            { text: 'by absorbing dissolved carbon dioxide directly from seawater.', role: 'modifier', label: 'by+动名词作方式状语' }
          ],
          trunkSummary: 'Kelp grows rapidly.',
          modifierSummary: '开头用 Unlike 对比陆地树木，中间破折号补充惊人日生长量，句尾 by absorbing 解释生长机理，结构严密。',
          gaokaoGrammarPoint: '【语法填空高频】1) by 作介词表方式，后接动名词 absorbing；2) dissolved 为过去分词作前置定语表“已溶解的”。',
          miniDrill: {
            prompt: '真题微练：Kelp exports carbon to deep oceans by ____ (sink) down steep underwater canyons.',
            answer: 'sinking',
            tip: '介词 by 后必须接动名词形式 sinking。'
          }
        },
        {
          id: 's03_03_syn2',
          sentence: 'Once the plant debris sinks below 1,000 meters—a cold, low-oxygen zone where decomposition slows dramatically—its carbon can remain isolated from the atmosphere for centuries.',
          zh: '一旦这些植物碎屑沉降至1000米以下——那是一片寒冷、低氧且分解作用急剧放缓的水域——其中的碳便能与大气隔绝数个世纪。',
          segments: [
            { text: 'Once the plant debris sinks below 1,000 meters', role: 'modifier', label: 'Once 引导的条件/时间状语从句' },
            { text: '—a cold, low-oxygen zone where decomposition slows dramatically—', role: 'modifier', label: '同位语解释 1,000 meters 以下水域（含 where 定语从句）' },
            { text: 'its carbon can remain isolated from the atmosphere for centuries.', role: 'trunk', label: '主干：主语+情态系表结构+时间状语' }
          ],
          trunkSummary: 'Its carbon can remain isolated from the atmosphere.',
          modifierSummary: '双破折号内嵌套了同位语及 where 引导的定语从句，阅读时可先跳过破折号直连主干再回看限定条件。',
          gaokaoGrammarPoint: '【阅读长难句+语法填空】1) where 引导定语从句修饰地点名词 zone，在从句中作地点状语；2) remain + 过去分词/形容词 isolated 表状态持续。',
          miniDrill: {
            prompt: '真题微练：Below 1,000 meters lies a cold zone ____ microbes break down plant matter very slowly.',
            answer: 'where',
            tip: '先行词为地点名词 zone，从句主谓宾完整，缺少地点状语，填关系副词 where。'
          }
        },
        {
          id: 's03_03_syn3',
          sentence: 'In some regions, exploding populations of sea urchins—previously kept in check by sea otters—have chewed thriving kelp beds down into bare rock.',
          zh: '在一些海域，此前受海獭捕食控制而维持平衡的海胆种群数量暴增，将繁茂的海藻床啃食成了光秃秃的岩石。',
          segments: [
            { text: 'In some regions,', role: 'modifier', label: '地点状语' },
            { text: 'exploding populations of sea urchins', role: 'trunk', label: '主干：主语（现在分词作定语）' },
            { text: '—previously kept in check by sea otters—', role: 'modifier', label: '过去分词短语作插入语/后置定语（受海獭控制）' },
            { text: 'have chewed thriving kelp beds down into bare rock.', role: 'trunk', label: '主干：现在完成时谓语+宾语+结果补足语' }
          ],
          trunkSummary: 'Exploding populations of sea urchins have chewed kelp beds down into bare rock.',
          modifierSummary: '注意主语中心词是复数 populations，谓语用复数 have chewed；中间插入的 kept in check 揭示生态链失衡原因。',
          gaokaoGrammarPoint: '【语法填空主谓一致】populations of... 中心词为复数 populations，谓语动词用复数；kept in check 表示“被控制住”。',
          miniDrill: {
            prompt: '真题微练：Populations of kelp-eating urchins, previously ____ (keep) in check by predators, have risen sharply.',
            answer: 'kept',
            tip: 'urchins 与 keep in check 为被动关系，填过去分词 kept 作后置定语。'
          }
        }
      ],
      questions: [
        {
          qNo: 28,
          score: 2.5,
          typeTag: '细节理解 · 科学疑问',
          stem: 'What puzzled scientists about giant kelp as a carbon sink at first?',
          options: [
            'A. Its growth rate was much slower than that of land trees.',
            'B. Its tissues broke down too quickly to hold carbon long-term.',
            'C. It released carbon dioxide back into cold seawater.',
            'D. It could only survive in deep, dark ocean trenches.'
          ],
          answer: 'B',
          evidenceQuote: 'At first glance, that speed posed a puzzle: if kelp blades decay within months, how could they store carbon over the long run?',
          paraphraseMap: 'tissues broke down too quickly to hold carbon long-term ⇄ kelp blades decay within months, how could they store carbon over the long run',
          distractors: 'A 与原文“fastest-growing”相反；C 原文说其吸收水中溶解二氧化碳；D 海藻生长在沿岸水域，并非只活在深海沟。',
          analysis: '细节理解题。第二段结尾明确提出早期的困惑：“if kelp blades decay within months, how could they store carbon over the long run?”即几个月就腐烂，难以长期封存碳，broke down 对应 decay，故选 B。'
        },
        {
          qNo: 29,
          score: 2.5,
          typeTag: '科学机理 · 细节追踪',
          stem: 'How does kelp carbon get stored for centuries according to Dr. Okafor’s study?',
          options: [
            'A. Roots anchor carbon firmly inside coastal rocks.',
            'B. Marine animals consume kelp and bury it in shallow sand.',
            'C. Currents carry broken kelp into deep, slow-decay ocean zones.',
            'D. Surface sunlight hardens kelp blades into mineral layers.'
          ],
          answer: 'C',
          evidenceQuote: 'storm currents regularly tear loose old kelp blades and sweep them down steep underwater canyons. Once the plant debris sinks below 1,000 meters—a cold, low-oxygen zone where decomposition slows dramatically—its carbon can remain isolated from the atmosphere for centuries.',
          paraphraseMap: 'currents carry broken kelp into deep, slow-decay ocean zones ⇄ storm currents sweep loose blades down canyons below 1,000 meters where decomposition slows dramatically',
          distractors: 'A、B、D 均系无中生有，不符合洋流搬运至深海低氧区减缓分解的机理。',
          analysis: '细节理解题。第三段阐明了封存机制：风暴洋流将脱落的海藻叶片冲入海底峡谷并沉降至1000米以下的寒冷低氧深海区，分解急剧变慢，从而实现数世纪的碳隔离，故选 C。'
        },
        {
          qNo: 30,
          score: 2.5,
          typeTag: '段落主旨 · 概括归纳',
          stem: 'What is Paragraph 4 mainly about?',
          options: [
            'A. The rising economic cost of mapping underwater canyons.',
            'B. Threats that are weakening global kelp forest coverage.',
            'C. New commercial uses for sea urchins in coastal cities.',
            'D. How warm waters speed up kelp growth during storms.'
          ],
          answer: 'B',
          evidenceQuote: 'However, the future of this “blue carbon conveyor” is far from guaranteed. As marine heatwaves grow more frequent... exploding populations of sea urchins... have chewed thriving kelp beds down into bare rock.',
          paraphraseMap: 'threats that are weakening global kelp forest coverage ⇄ marine heatwaves (causing canopies to shrink) + sea urchins (chewed kelp beds down)',
          distractors: 'A、C 未提及；D 与“warmer surface waters... causing once-dense underwater canopies to shrink”相反。',
          analysis: '段落主旨题。第四段首句转折指出“蓝碳传送带”的前景并不稳固，随后列举海洋热浪和海胆暴增两大威胁如何导致海藻森林缩减，故 B 项准确概括。'
        },
        {
          qNo: 31,
          score: 2.5,
          typeTag: '推理判断 · 专家观点',
          stem: 'What can be inferred from Dr. Okafor’s remark in the last paragraph?',
          options: [
            'A. Restoring kelp forests relies mainly on natural ecological processes.',
            'B. Coastal nations should replace land forests with marine kelp farms.',
            'C. Exotic seaweed species are required to survive ocean warming.',
            'D. Bottom trawling helps kelp spores spread to deeper waters.'
          ],
          answer: 'A',
          evidenceQuote: '“Protecting underwater forests is not about planting something exotic; it is about letting an ancient ocean engine do the work it evolved to do.”',
          paraphraseMap: 'relies mainly on natural ecological processes ⇄ letting an ancient ocean engine do the work it evolved to do',
          distractors: 'B 过度绝对；C 与“not about planting something exotic”正相反；D 原文说要防止底拖网捕捞破坏（protecting... from bottom trawling）。',
          analysis: '推理判断题。奥卡福博士指出保护海底森林不是去种植外来物种，而是让古老的海洋生态引擎按其自然演化的规律运转，说明核心在于顺应和修复自然生态过程，故选 A。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 气候变化与海洋生态迁移 1',
          source: '海洋生态系统能够吸收大量碳，在减缓全球变暖步伐方面发挥着至关重要的作用。',
          reference: 'Ocean ecosystems can absorb huge amounts of carbon and play a vital role in slowing down the pace of global warming.',
          keyPoints: [
            { label: 'absorb', patterns: ['absorb'] },
            { label: 'slow down the pace of global warming', patterns: ['slow down', 'global warming'] }
          ]
        },
        {
          directionLabel: '汉译英 · 气候变化与海洋生态迁移 2',
          source: '科学家呼吁各国把科学预警转化为保护海洋森林的切实行动。',
          reference: 'Scientists call on nations to turn scientific warnings into concrete action to protect marine forests.',
          keyPoints: [
            { label: 'turn scientific warnings into concrete action', patterns: ['scientific warnings', 'concrete action'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-04 阅读理解 D 篇 · 议论文 (tech_innovation)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_04',
      sectionKey: 'reading_d',
      topicKey: 'tech_innovation',
      title: 'AI辅助新闻是否应当强制贴标（2025湖北新高考模拟卷（三） 阅读D篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

When a local newspaper published a series of brisk, accurate reports on regional high-school baseball standings last spring, few readers paused to ask who—or what—had written them. Only after a footnote revealed that an automated software system had turned raw scorecards into readable paragraphs did the comment section erupt. Half the readers felt misled; the other half wondered why a computer summary of public box scores needed a warning label at all.

This small dispute captures a major dilemma facing modern newsrooms: should media outlets attach an “AI-assisted” badge to every article touched by language algorithms?

Advocates of strict labeling argue that transparency is the bedrock of journalism. When automated tools draft headlines, summarize city-council transcripts, or translate foreign press releases, hidden machine involvement can quietly blur accountability. If an AI system invents a quote or misinterprets an economic chart, readers deserve to know where human judgment ended and statistical prediction began. Surveys consistently show that audiences trust news organizations more when editorial methods are openly explained.

Yet a growing number of editors warn against blanket labels that treat every algorithmic tool as equally suspect. After all, reporters already rely on spellcheckers, transcription apps, and spreadsheet calculators without printing disclaimers on every page. Slapping the same bright “AI” sticker on a weather bulletin drafted from meteorological data and on a synthetic opinion piece could backfire: audiences might dismiss solid, human-verified reporting simply because an algorithm helped organize the numbers. Worse still, vague labels create “disclosure fatigue,” causing readers to tune out warnings altogether.

Instead of an all-or-nothing rule, newsroom researchers propose a tiered disclosure model. Routine data digests—such as stock tables, traffic updates, and sports scores—can carry a brief production note in the footer. By contrast, whenever algorithms draft narrative prose, reshape interviews, or generate illustrations, prominent upfront labels and human-review statements should be mandatory. In an era of rapid technological change, trust will not come from fearing tools, nor from hiding them, but from explaining clearly how human editors remain in the driver’s seat.

32. Why does the author mention the baseball reports in Paragraph 1?
A. To praise the accuracy of automated sports writing.
B. To introduce the debate over labeling AI-involved news.
C. To show readers prefer human-written sports stories.
D. To criticize local newspapers for cutting editorial staff.

33. What is the main argument of those who favor strict AI labeling?
A. It reduces the workload of human fact-checkers.
B. It prevents language models from copying copyrighted books.
C. It safeguards accountability and strengthens audience trust.
D. It encourages readers to pay for investigative subscriptions.

34. Why do some editors oppose putting an “AI” badge on every assisted article?
A. Readers may unfairly distrust verified factual reporting.
B. Automated spellcheckers are too expensive for small papers.
C. Weather bulletins contain too many statistical errors.
D. Journalists lack the technical skills to maintain labels.

35. Which statement best reflects the author’s conclusion?
A. Newsrooms should ban language algorithms from narrative reporting.
B. Transparent, level-based labeling keeps human editors accountable.
C. Short footer notes are sufficient for all AI-generated illustrations.
D. Readers will eventually stop caring about how articles are produced.`,
      sentences: [
        {
          id: 's03_04_s1',
          en: 'Only after a footnote revealed that an automated software system had turned raw scorecards into readable paragraphs did the comment section erupt.',
          zh: '直到一条脚注披露一套自动化软件系统将原始记分卡转换成了通顺的段落，评论区才瞬间沸腾起来。',
          highlightWords: ['footnote', 'erupt']
        },
        {
          id: 's03_04_s2',
          en: 'This small dispute captures a major dilemma facing modern newsrooms: should media outlets attach an “AI-assisted” badge to every article touched by language algorithms?',
          zh: '这场小小的争论折射出当代新闻编辑室面临的一大两难困境：媒体机构是否应当为每一篇用到语言算法的文章贴上“AI辅助”标签？',
          highlightWords: ['dilemma', 'algorithm']
        },
        {
          id: 's03_04_s3',
          en: 'When automated tools draft headlines, summarize city-council transcripts, or translate foreign press releases, hidden machine involvement can quietly blur accountability.',
          zh: '当自动化工具拟定标题、概括市政会议记录或翻译外媒新闻稿时，隐藏的机器介入可能会悄然模糊责任归属。',
          highlightWords: ['transcript', 'accountability']
        },
        {
          id: 's03_04_s4',
          en: 'Surveys consistently show that audiences trust news organizations more when editorial methods are openly explained.',
          zh: '调查一再表明，当采编方法得到公开透明的说明时，受众对新闻机构的信任度会更高。',
          highlightWords: ['consistently', 'editorial']
        },
        {
          id: 's03_04_s5',
          en: 'Yet a growing number of editors warn against blanket labels that treat every algorithmic tool as equally suspect.',
          zh: '然而，越来越多的编辑对“一刀切”的标签发出警告，认为这会把每一种算法工具都视为同等可疑。',
          highlightWords: ['blanket', 'suspect']
        },
        {
          id: 's03_04_s6',
          en: 'Slapping the same bright “AI” sticker on a weather bulletin drafted from meteorological data and on a synthetic opinion piece could backfire: audiences might dismiss solid, human-verified reporting simply because an algorithm helped organize the numbers.',
          zh: '把同样醒目的“AI”贴纸贴在依据气象数据起草的天气简报和机器合成的评论文章上可能会适得其反：受众或许仅仅因为算法帮忙整理了数据，就全盘否定扎实且经人工核实的新闻报道。',
          highlightWords: ['backfire', 'dismiss']
        },
        {
          id: 's03_04_s7',
          en: 'Worse still, vague labels create “disclosure fatigue,” causing readers to tune out warnings altogether.',
          zh: '更糟糕的是，含糊不清的标签会制造“披露疲劳”，导致读者干脆对所有提示视而不见。',
          highlightWords: ['fatigue', 'tune out']
        },
        {
          id: 's03_04_s8',
          en: 'By contrast, whenever algorithms draft narrative prose, reshape interviews, or generate illustrations, prominent upfront labels and human-review statements should be mandatory.',
          zh: '相比之下，每当算法起草叙事文本、改写采访内容或生成配图时，醒目的前置标签与人工审校声明就必须成为硬性要求。',
          highlightWords: ['narrative', 'mandatory']
        },
        {
          id: 's03_04_s9',
          en: 'In an era of rapid technological change, trust will not come from fearing tools, nor from hiding them, but from explaining clearly how human editors remain in the driver’s seat.',
          zh: '在技术飞速变革的时代，信任既不会来自对工具的恐惧，也不会来自对其的隐瞒，而来自清晰地阐明人类编辑如何始终稳坐驾驶席主导全局。',
          highlightWords: ['in the driver’s seat']
        }
      ],
      vocabNetwork: [
        {
          word: 'dilemma',
          phonetic: '/dɪˈlemə/',
          textbookRef: '人教版必修三 Unit 2 P16',
          polysemyAndPos: 'n. 进退两难的窘境，道德困境（face a major dilemma）。',
          wordFamily: 'dilemma (n. 复数 dilemmas)',
          confusable: { pairs: 'dilemma（两难困境） vs. drama（戏剧）', mnemonic: 'di-(二/双)+lemma(前提) → 两个选项都难选=两难困境。' },
          synonyms: 'predicament, quandary, puzzle, conflict',
          antonyms: 'solution, breakthrough, certainty',
          collocations: 'face a moral dilemma / resolve a dilemma'
        },
        {
          word: 'accountability',
          phonetic: '/əˌkaʊntəˈbɪləti/',
          textbookRef: '人教版选择性必修三 Unit 5 P52',
          polysemyAndPos: 'n. 问责制，责任归属（blur accountability 模糊责任）。',
          wordFamily: 'account (v./n.) → accountable (adj. 负有责任的 be accountable for) → accountability (n.)',
          confusable: { pairs: 'accountability（问责责任） vs. capability（能力）', mnemonic: 'be accountable for 对…作出交代并承担责任。' },
          synonyms: 'responsibility, liability, answerability',
          antonyms: 'irresponsibility, immunity',
          collocations: 'editorial accountability / hold sb. accountable'
        },
        {
          word: 'suspect',
          phonetic: '/ˈsʌspekt/',
          textbookRef: '人教版选择性必修二 Unit 1 P2',
          polysemyAndPos: 'adj. 可疑的，靠不住的（treat every tool as suspect）；v. /səˈspekt/ 怀疑；n. 嫌疑人。',
          wordFamily: 'suspect (v./n./adj.) → suspicion (n. 怀疑) → suspicious (adj. 怀疑的)',
          confusable: { pairs: 'suspect（怀疑其有/可疑的） vs. inspect（检查视察）', mnemonic: 'sus-(在下面)+spect(看) → 暗中偷看起疑心(suspect)；in-往里看(检查)。' },
          synonyms: 'questionable, doubtful, untrustworthy',
          antonyms: 'reliable, trustworthy, credible',
          collocations: 'suspect sb. of / remain suspect'
        },
        {
          word: 'backfire',
          phonetic: '/ˌbækˈfaɪə(r)/',
          textbookRef: '人教版选择性必修四 Unit 2 P18',
          polysemyAndPos: 'v. 产生事与愿违的结果，适得其反（blanket labels could backfire）。',
          wordFamily: 'back (向后) + fire (开火) → backfire (v. 走火/反噬)',
          confusable: { pairs: 'backfire（适得其反） vs. background（背景）', mnemonic: '枪往后喷火打到自己=事与愿违、适得其反。' },
          synonyms: 'rebound, boomerang, misfire, fail',
          antonyms: 'succeed, pay off, work wonders',
          collocations: 'plans backfire badly / policy backfires'
        },
        {
          word: 'dismiss',
          phonetic: '/dɪsˈmɪs/',
          textbookRef: '人教版选择性必修四 Unit 1 P5',
          polysemyAndPos: 'v. 【本文重点】不予考虑，轻易否定（dismiss solid reporting）；解雇，解散。',
          wordFamily: 'dismiss (v.) → dismissal (n. 驳回；解雇) → dismissive (adj. 轻蔑的)',
          confusable: { pairs: 'dismiss（驳回/解雇） vs. miss（错过/想念）', mnemonic: 'dis-(推开)+miss(送走) → 把它推走不理会=否定/解雇。' },
          synonyms: 'reject, brush aside, disregard, write off',
          antonyms: 'accept, embrace, value',
          collocations: 'dismiss a claim / be dismissed from school'
        },
        {
          word: 'fatigue',
          phonetic: '/fəˈtiːɡ/',
          textbookRef: '人教版选择性必修二 Unit 5 P55',
          polysemyAndPos: 'n. 疲劳，厌倦（disclosure fatigue 披露疲劳；muscle fatigue）。',
          wordFamily: 'fatigue (n./v.) → fatigued (adj. 极度疲惫的)',
          confusable: { pairs: 'fatigue（身心疲劳） vs. figure（数字/人物）', mnemonic: 'fat(胖了累了)+igue → 疲惫不堪。' },
          synonyms: 'exhaustion, weariness, burnout',
          antonyms: 'vitality, energy, freshness',
          collocations: 'compassion fatigue / overcome fatigue'
        },
        {
          word: 'prominent',
          phonetic: '/ˈprɒmɪnənt/',
          textbookRef: '人教版选择性必修三 Unit 1 P8',
          polysemyAndPos: 'adj. 显眼的，突出的（prominent upfront labels）；著名的，杰出的。',
          wordFamily: 'prominent (adj.) → prominently (adv.) → prominence (n. 显要地位)',
          confusable: { pairs: 'prominent（显眼的/杰出的） vs. permanent（永久的）', mnemonic: 'pro-(向前凸出) → 显眼杰出(prominent)；per-(贯穿始终) → 永久(permanent)。' },
          synonyms: 'conspicuous, noticeable, visible, leading',
          antonyms: 'obscure, hidden, inconspicuous',
          collocations: 'play a prominent role / in a prominent spot'
        },
        {
          word: 'mandatory',
          phonetic: '/ˈmændətəri/',
          textbookRef: '人教版选择性必修二 Unit 2 P16',
          polysemyAndPos: 'adj. 强制的，法定的，必须履行的（mandatory upfront labels）。',
          wordFamily: 'mandate (n. 授权/指令 v.) → mandatory (adj.)',
          confusable: { pairs: 'mandatory（强制必做的） vs. voluntary（自愿的）', mnemonic: 'mand-(命令) → 下命令必须执行的=强制的(mandatory)。' },
          synonyms: 'compulsory, required, obligatory, binding',
          antonyms: 'optional, voluntary, discretionary',
          collocations: 'mandatory disclosure / make safety checks mandatory'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_04_syn1',
          sentence: 'Only after a footnote revealed that an automated software system had turned raw scorecards into readable paragraphs did the comment section erupt.',
          zh: '直到一条脚注披露一套自动化软件系统将原始记分卡转换成了通顺的段落，评论区才瞬间沸腾起来。',
          segments: [
            { text: 'Only after a footnote revealed that an automated software system had turned raw scorecards into readable paragraphs', role: 'modifier', label: 'Only+时间状语从句置句首（触发主句部分倒装）' },
            { text: 'did the comment section erupt.', role: 'trunk', label: '倒装主干：助动词 did + 主语 + 动词原形' }
          ],
          trunkSummary: 'The comment section did erupt.',
          modifierSummary: '“Only + 状语从句”放句首时，主句必须部分倒装（did 提前至 the comment section 之前），而从句内部保持正常语序。',
          gaokaoGrammarPoint: '【语法填空+书面表达必考倒装】记住口诀：“主倒从不倒”，且过去时实义动词前移助动词 did，后面动词 erupt 用原形。',
          miniDrill: {
            prompt: '真题微练：Only when editors explain their methods clearly ____ (will) readers build lasting trust.',
            answer: 'will',
            tip: 'Only + 时间状语从句放句首，主句助动词/情态动词 will 提前至主语 readers 之前。'
          }
        },
        {
          id: 's03_04_syn2',
          sentence: 'Slapping the same bright “AI” sticker on a weather bulletin drafted from meteorological data and on a synthetic opinion piece could backfire: audiences might dismiss solid, human-verified reporting simply because an algorithm helped organize the numbers.',
          zh: '把同样醒目的“AI”贴纸贴在依据气象数据起草的天气简报和机器合成的评论文章上可能会适得其反：受众或许仅仅因为算法帮忙整理了数据，就全盘否定扎实且经人工核实的新闻报道。',
          segments: [
            { text: 'Slapping the same bright “AI” sticker on a weather bulletin drafted from meteorological data and on a synthetic opinion piece', role: 'trunk', label: '动名词短语作主语（含过去分词短语 drafted... 作后置定语）' },
            { text: 'could backfire:', role: 'trunk', label: '主干：情态谓语动词' },
            { text: 'audiences might dismiss solid, human-verified reporting simply because an algorithm helped organize the numbers.', role: 'modifier', label: '冒号后解说句（含 because 原因状语从句）' }
          ],
          trunkSummary: 'Slapping the same sticker on both pieces could backfire.',
          modifierSummary: '主语虽长，但核心就是动名词 Slapping...；冒号后面具体解释为何一刀切会引发误伤，逻辑严密。',
          gaokaoGrammarPoint: '【语法填空高频】1) 动名词短语作句首主语；2) drafted from... 过去分词作后置定语修饰 weather bulletin（被动关系）。',
          miniDrill: {
            prompt: '真题微练：____ (attach) identical warning labels to every news brief may confuse ordinary readers.',
            answer: 'Attaching',
            tip: '动词短语作主语且谓语是 may confuse，须用动名词 Attaching。'
          }
        },
        {
          id: 's03_04_syn3',
          sentence: 'In an era of rapid technological change, trust will not come from fearing tools, nor from hiding them, but from explaining clearly how human editors remain in the driver’s seat.',
          zh: '在技术飞速变革的时代，信任既不会来自对工具的恐惧，也不会来自对其的隐瞒，而来自清晰地阐明人类编辑如何始终稳坐驾驶席主导全局。',
          segments: [
            { text: 'In an era of rapid technological change,', role: 'modifier', label: '时间背景介词短语' },
            { text: 'trust will not come from fearing tools, nor from hiding them, but from explaining clearly', role: 'trunk', label: '主干：not from..., nor from..., but from... 排比递进结构' },
            { text: 'how human editors remain in the driver’s seat.', role: 'trunk', label: 'how 引导的宾语从句（作 explaining 的宾语）' }
          ],
          trunkSummary: 'Trust will come from explaining how human editors remain in charge.',
          modifierSummary: '“not from A, nor from B, but from C”形成鲜明排比对比，有力点出科技与人协同的核心主旨，是极佳的议论文结尾范式。',
          gaokaoGrammarPoint: '【读后续写/议论文金句结构】not..., nor..., but... 并列结构要求前后介词短语（from + V-ing）形式严格对称。',
          miniDrill: {
            prompt: '句型仿写微练：True progress comes not from rejecting new tools, but from ____ (use) them responsibly.',
            answer: 'using',
            tip: 'not from + V-ing 对称衔接 but from + V-ing，填动名词 using。'
          }
        }
      ],
      questions: [
        {
          qNo: 32,
          score: 2.5,
          typeTag: '写作手法 · 首段功能',
          stem: 'Why does the author mention the baseball reports in Paragraph 1?',
          options: [
            'A. To praise the accuracy of automated sports writing.',
            'B. To introduce the debate over labeling AI-involved news.',
            'C. To show readers prefer human-written sports stories.',
            'D. To criticize local newspapers for cutting editorial staff.'
          ],
          answer: 'B',
          evidenceQuote: 'Half the readers felt misled; the other half wondered why a computer summary of public box scores needed a warning label at all. This small dispute captures a major dilemma facing modern newsrooms...',
          paraphraseMap: 'introduce the debate over labeling AI-involved news ⇄ This small dispute captures a major dilemma: should media outlets attach an “AI-assisted” badge...',
          distractors: 'A 仅是案例表面信息；C、D 原文并未比较读者偏好或批评裁员。',
          analysis: '段落功能题。第一段讲述棒球赛果自动生成引发读者对“是否需要贴标签”的截然相反反应，第二段紧接着点出“This small dispute captures a major dilemma...”，可见首段旨在引出全文核心争议，故选 B。'
        },
        {
          qNo: 33,
          score: 2.5,
          typeTag: '观点细节 · 支持方论据',
          stem: 'What is the main argument of those who favor strict AI labeling?',
          options: [
            'A. It reduces the workload of human fact-checkers.',
            'B. It prevents language models from copying copyrighted books.',
            'C. It safeguards accountability and strengthens audience trust.',
            'D. It encourages readers to pay for investigative subscriptions.'
          ],
          answer: 'C',
          evidenceQuote: 'Advocates of strict labeling argue that transparency is the bedrock of journalism... hidden machine involvement can quietly blur accountability... audiences trust news organizations more when editorial methods are openly explained.',
          paraphraseMap: 'safeguards accountability and strengthens audience trust ⇄ hidden involvement can blur accountability + audiences trust news organizations more',
          distractors: 'A、B、D 均未在第三段支持方论点中出现。',
          analysis: '细节理解题。第三段明确说明支持严格贴标的人认为透明性避免机器介入模糊责任（accountability），且公开编辑流程能提高受众信任度（trust），故选 C。'
        },
        {
          qNo: 34,
          score: 2.5,
          typeTag: '细节推理 · 反方担忧',
          stem: 'Why do some editors oppose putting an “AI” badge on every assisted article?',
          options: [
            'A. Readers may unfairly distrust verified factual reporting.',
            'B. Automated spellcheckers are too expensive for small papers.',
            'C. Weather bulletins contain too many statistical errors.',
            'D. Journalists lack the technical skills to maintain labels.'
          ],
          answer: 'A',
          evidenceQuote: 'audiences might dismiss solid, human-verified reporting simply because an algorithm helped organize the numbers.',
          paraphraseMap: 'unfairly distrust verified factual reporting ⇄ dismiss solid, human-verified reporting simply because an algorithm helped',
          distractors: 'B 与原文“already rely on spellcheckers”不符；C 曲解“weather bulletin drafted from meteorological data”；D 原文未提记者缺乏技术能力。',
          analysis: '因果细节题。第四段指出若天气简报等全部贴同一张“AI”贴纸，读者可能仅仅因为算法参与整理数据就草率否定经人工核实的扎实报道，故 A 项正确。'
        },
        {
          qNo: 35,
          score: 2.5,
          typeTag: '主旨观点 · 作者结论',
          stem: 'Which statement best reflects the author’s conclusion?',
          options: [
            'A. Newsrooms should ban language algorithms from narrative reporting.',
            'B. Transparent, level-based labeling keeps human editors accountable.',
            'C. Short footer notes are sufficient for all AI-generated illustrations.',
            'D. Readers will eventually stop caring about how articles are produced.'
          ],
          answer: 'B',
          evidenceQuote: 'Instead of an all-or-nothing rule, newsroom researchers propose a tiered disclosure model... trust will not come from fearing tools, nor from hiding them, but from explaining clearly how human editors remain in the driver’s seat.',
          paraphraseMap: 'transparent, level-based labeling keeps human editors accountable ⇄ tiered disclosure model + explaining clearly how human editors remain in the driver’s seat',
          distractors: 'A 原文主张分层披露而非全面禁止；C 与“generate illustrations, prominent upfront labels... should be mandatory”矛盾；D 曲解“disclosure fatigue”。',
          analysis: '观点态度题。末段提出折中且理性的分级披露模式（tiered disclosure model），并总结信任源于清晰说明人类编辑如何把握主导权，故 B 项最符合作者结论。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 科技创新与数字伦理迁移 1',
          source: '面对快速变化的技术，我们应当让科技负责任地服务人类。',
          reference: 'Facing fast-changing technologies, we ought to make technology serve humanity responsibly.',
          keyPoints: [
            { label: 'make technology serve humanity responsibly', patterns: ['technology', 'humanity', 'responsibly'] }
          ]
        },
        {
          directionLabel: '汉译英 · 科技创新与数字伦理迁移 2',
          source: '专家对完全依赖算法保持谨慎，呼吁人工编辑承担清晰责任。',
          reference: 'Experts remain cautious about relying entirely on algorithms and call on human editors to take clear responsibility.',
          keyPoints: [
            { label: 'remain cautious about', patterns: ['cautious'] },
            { label: 'algorithms', patterns: ['algorithm'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-05 七选五 · 心理学 (psychology_mindset)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_05',
      sectionKey: 'seven_choose_five',
      topicKey: 'psychology_mindset',
      title: '考前克服完美主义焦虑的五步策略（2025湖北新高考模拟卷（三） 七选五）',
      stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Letting Go of “All-or-Nothing” Before Big Exams

With major exams approaching, many conscientious students fall into a surprising trap: perfectionism. Rather than making you sharper, demanding a flawless score on every practice test often drains energy and fuels procrastination. ___36___ Here are practical ways to trade paralyzing perfectionism for steady progress.

• Separate your self-worth from one test score.
Perfectionists frequently treat a single practice paper as a final verdict on their intelligence. ___37___ Remind yourself that an exam measures what you have mastered up to Tuesday afternoon, not your value or potential as a learner.

• ___38___
Waiting until you feel “100 percent ready” before starting a timed essay or past paper usually means staring at a blank desk for an hour. Give yourself permission to write an imperfect first draft or complete a half-hour drill with rough notes. Once momentum starts, anxiety drops quickly.

• Turn your mistake notebook into neutral data.
When checking wrong answers, avoid harsh labels such as “I’m terrible at reading.” ___39___ Treat every error like a weather sensor—note whether you misread a keyword, ran short of time, or misunderstood a grammar rule, then adjust your next step accordingly.

• Schedule guilt-free recovery windows.
Studying relentlessly without pause tricks the brain into associating revision with endless threat. Even twenty minutes of brisk walking, stretching, or chatting with a friend resets your nervous system. ___40___ You return to your desk clearer, calmer, and far better equipped to think flexibly.

A. Start messy with a timed “rough sprint.”
B. Memorize every possible essay template word for word.
C. Actually, perfectionism is more about fear of failure than high standards.
D. Instead, examine each error with the calm curiosity of a scientist.
E. Rest is not a prize reserved only for those who finish everything perfectly.
F. However, high school teachers rarely grade practice quizzes strictly.
G. That heavy belief turns every small mistake into an emotional crisis.`,
      optionsPool: [
        'A. Start messy with a timed “rough sprint.”',
        'B. Memorize every possible essay template word for word.',
        'C. Actually, perfectionism is more about fear of failure than high standards.',
        'D. Instead, examine each error with the calm curiosity of a scientist.',
        'E. Rest is not a prize reserved only for those who finish everything perfectly.',
        'F. However, high school teachers rarely grade practice quizzes strictly.',
        'G. That heavy belief turns every small mistake into an emotional crisis.'
      ],
      sentences: [
        {
          id: 's03_05_s1',
          en: 'Rather than making you sharper, demanding a flawless score on every practice test often drains energy and fuels procrastination. [36]',
          zh: '要求每次模拟测验都拿满分非但不能让你更敏锐，反而常常耗尽精力并助长拖延。[36]',
          highlightWords: ['flawless', 'procrastination']
        },
        {
          id: 's03_05_s2',
          en: 'Here are practical ways to trade paralyzing perfectionism for steady progress.',
          zh: '以下提供几种实用方法，帮你将令人僵住的完美主义转化为稳步前进的动力。',
          highlightWords: ['paralyzing', 'steady']
        },
        {
          id: 's03_05_s3',
          en: 'Perfectionists frequently treat a single practice paper as a final verdict on their intelligence. [37]',
          zh: '完美主义者常常把一张普通练习卷当成对自己智力的最终裁决。[37]',
          highlightWords: ['verdict']
        },
        {
          id: 's03_05_s4',
          en: 'Remind yourself that an exam measures what you have mastered up to Tuesday afternoon, not your value or potential as a learner.',
          zh: '提醒自己，考试衡量的只是截至周二下午你已经掌握的内容，而非你作为学习者的价值或潜能。',
          highlightWords: ['measure', 'potential']
        },
        {
          id: 's03_05_s5',
          en: '[38] Waiting until you feel “100 percent ready” before starting a timed essay or past paper usually means staring at a blank desk for an hour.',
          zh: '[38] 非要等到感觉“百分之百准备好”才开始写限时作文或做真题，往往意味着对着空书桌发呆一小时。',
          highlightWords: ['blank']
        },
        {
          id: 's03_05_s6',
          en: 'Give yourself permission to write an imperfect first draft or complete a half-hour drill with rough notes. Once momentum starts, anxiety drops quickly.',
          zh: '允许自己先写出不完美的初稿，或仅凭粗略笔记完成半小时训练。一旦进入推进势头，焦虑感便会迅速回落。',
          highlightWords: ['permission', 'rough']
        },
        {
          id: 's03_05_s7',
          en: 'When checking wrong answers, avoid harsh labels such as “I’m terrible at reading.” [39] Treat every error like a weather sensor—note whether you misread a keyword, ran short of time, or misunderstood a grammar rule, then adjust your next step accordingly.',
          zh: '核对错题时，避免给自己贴上“我阅读差透了”这类苛刻标签。[39] 把每一道错题当作气象传感器——记下你是看漏了关键词、时间不够还是误解了语法规则，然后据此调整下一步策略。',
          highlightWords: ['harsh', 'accordingly']
        },
        {
          id: 's03_05_s8',
          en: 'Even twenty minutes of brisk walking, stretching, or chatting with a friend resets your nervous system. [40] You return to your desk clearer, calmer, and far better equipped to think flexibly.',
          zh: '哪怕只是二十分钟的快走、拉伸或与朋友聊几句，也能重置你的神经系统。[40] 回到书桌前时，你会头脑更清晰、心态更平和，也更能灵活思考。',
          highlightWords: ['brisk', 'reset']
        }
      ],
      vocabNetwork: [
        {
          word: 'flawless',
          phonetic: '/ˈflɔːləs/',
          textbookRef: '人教版选择性必修四 Unit 1 P8',
          polysemyAndPos: 'adj. 毫无瑕疵的，完美无缺的（a flawless score）。',
          wordFamily: 'flaw (n. 瑕疵/缺点) → flawless (adj.) → flawlessly (adv.)',
          confusable: { pairs: 'flawless（无瑕的） vs. flow（流动）', mnemonic: 'flaw(瑕疵)+less(没有) = 完美无瑕。' },
          synonyms: 'perfect, spotless, faultless, impeccable',
          antonyms: 'flawed, imperfect, defective',
          collocations: 'a flawless performance / without a flaw'
        },
        {
          word: 'procrastination',
          phonetic: '/prəˌkræstɪˈneɪʃn/',
          textbookRef: '人教版选择性必修三 Unit 2 P18',
          polysemyAndPos: 'n. 拖延，延宕（fuel procrastination 助长拖延）。',
          wordFamily: 'procrastinate (v. 拖延) → procrastination (n.) → procrastinator (n.)',
          confusable: { pairs: 'procrastination（拖延） vs. determination（决心）', mnemonic: 'pro(向后推)+crastin(明天) → 推到明天再做=拖延。' },
          synonyms: 'delay, postponement, stalling',
          antonyms: 'promptness, efficiency, action',
          collocations: 'overcome procrastination / break the habit of procrastinating'
        },
        {
          word: 'verdict',
          phonetic: '/ˈvɜːdɪkt/',
          textbookRef: '人教版选择性必修四 Unit 5 P52',
          polysemyAndPos: 'n. 裁决，定论，评判结果（a final verdict on intelligence）。',
          wordFamily: 'verdict (n. 复数 verdicts)',
          confusable: { pairs: 'verdict（裁决/定论） vs. predict（预测）', mnemonic: 'ver(真实)+dict(说) → 说出最终裁定结论。' },
          synonyms: 'judgment, ruling, conclusion, assessment',
          antonyms: 'guess, speculation',
          collocations: 'deliver a verdict / treat scores as a verdict'
        },
        {
          word: 'harsh',
          phonetic: '/hɑːʃ/',
          textbookRef: '人教版选择性必修二 Unit 3 P28',
          polysemyAndPos: 'adj. 苛刻的，严厉的（harsh labels）；恶劣刺耳的（harsh winter / harsh light）。',
          wordFamily: 'harsh (adj.) → harshly (adv.) → harshness (n.)',
          confusable: { pairs: 'harsh（严厉苛刻的） vs. rush（冲/仓促）', mnemonic: 'h-arsh 像冷风刺骨般严酷苛刻。' },
          synonyms: 'severe, cruel, critical, unkind',
          antonyms: 'gentle, mild, forgiving, kind',
          collocations: 'harsh criticism / harsh winter conditions'
        },
        {
          word: 'neutral',
          phonetic: '/ˈnjuːtrəl/',
          textbookRef: '人教版选择性必修一 Unit 4 P42',
          polysemyAndPos: 'adj. 中立的，客观不带情绪色彩的（neutral data 客观数据）。',
          wordFamily: 'neutral (adj.) → neutrally (adv.) → neutrality (n. 中立性)',
          confusable: { pairs: 'neutral（中立客观的） vs. natural（自然的）', mnemonic: 'neuter(两者都不偏) → 不偏不倚的中立态度。' },
          synonyms: 'objective, unbiased, impartial, detached',
          antonyms: 'biased, emotional, judgmental',
          collocations: 'remain neutral / neutral feedback'
        },
        {
          word: 'accordingly',
          phonetic: '/əˈkɔːdɪŋli/',
          textbookRef: '人教版选择性必修二 Unit 1 P7',
          polysemyAndPos: 'adv. 相应地，照着那样（adjust your next step accordingly）。',
          wordFamily: 'accord (v./n. 一致) → according to (prep.) → accordingly (adv.)',
          confusable: { pairs: 'accordingly（相应地） vs. consequently（结果是）', mnemonic: 'according to 前面的情况 → 照此相应调整(accordingly)。' },
          synonyms: 'correspondingly, appropriately, suitably',
          antonyms: 'arbitrarily, randomly',
          collocations: 'act accordingly / adjust plans accordingly'
        },
        {
          word: 'relentlessly',
          phonetic: '/rɪˈlentləsli/',
          textbookRef: '人教版选择性必修三 Unit 4 P42',
          polysemyAndPos: 'adv. 不停歇地，不留余地地（studying relentlessly without pause）。',
          wordFamily: 'relent (v. 缓和) → relentless (adj. 不懈的；严酷的) → relentlessly (adv.)',
          confusable: { pairs: 'relentlessly（毫不松懈地） vs. carelessly（粗心地）', mnemonic: 're+lent(松懈)+less(没有) → 丝毫不松懈地。' },
          synonyms: 'nonstop, tirelessly, persistently',
          antonyms: 'casually, intermittently, gently',
          collocations: 'work relentlessly / rain falls relentlessly'
        },
        {
          word: 'flexibly',
          phonetic: '/ˈfleksəbli/',
          textbookRef: '人教版必修三 Unit 2 P20',
          polysemyAndPos: 'adv. 灵活地，变通地（think flexibly 灵活思考）。',
          wordFamily: 'flex (v. 弯曲) → flexible (adj. 灵活的) → flexibly (adv.) → flexibility (n.)',
          confusable: { pairs: 'flexible（灵活变通的） vs. fragile（脆弱易碎的）', mnemonic: 'flex(弯曲不断)=灵活；frag(摔碎)=脆弱。' },
          synonyms: 'adaptably, creatively, smoothly',
          antonyms: 'rigidly, stubbornly, mechanically',
          collocations: 'think flexibly / flexible schedule'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_05_syn1',
          sentence: 'Rather than making you sharper, demanding a flawless score on every practice test often drains energy and fuels procrastination.',
          zh: '要求每次模拟测验都拿满分非但不能让你更敏锐，反而常常耗尽精力并助长拖延。',
          segments: [
            { text: 'Rather than making you sharper,', role: 'modifier', label: '介词短语作对比状语（非但没有…）' },
            { text: 'demanding a flawless score on every practice test', role: 'trunk', label: '动名词短语作主语（视作单数）' },
            { text: 'often drains energy and fuels procrastination.', role: 'trunk', label: '主干：并列第三人称单数谓语（drains... and fuels...）' }
          ],
          trunkSummary: 'Demanding a flawless score drains energy and fuels procrastination.',
          modifierSummary: '注意句首 Rather than 后接动名词 making 与主语 demanding 平行；谓语动词 drains 与 fuels 均用单数。',
          gaokaoGrammarPoint: '【语法填空高频】动名词短语作主语时谓语用单数；rather than 后动词形式取决于对比对象（此处对应动名词 making）。',
          miniDrill: {
            prompt: '真题微练：Comparing yourself constantly with top scorers often ____ (drain) confidence.',
            answer: 'drains',
            tip: '单个动名词短语作主语，谓语用第三人称单数形式 drains。'
          }
        },
        {
          id: 's03_05_syn2',
          sentence: 'Remind yourself that an exam measures what you have mastered up to Tuesday afternoon, not your value or potential as a learner.',
          zh: '提醒自己，考试衡量的只是截至周二下午你已经掌握的内容，而非你作为学习者的价值或潜能。',
          segments: [
            { text: 'Remind yourself', role: 'trunk', label: '祈使句主干（动词+宾语）' },
            { text: 'that an exam measures', role: 'trunk', label: 'that 引导宾语从句' },
            { text: 'what you have mastered up to Tuesday afternoon,', role: 'trunk', label: 'what 引导宾语从句（作 measures 的宾语）' },
            { text: 'not your value or potential as a learner.', role: 'modifier', label: '并列对比宾语（否定强调）' }
          ],
          trunkSummary: 'Remind yourself that an exam measures what you have mastered.',
          modifierSummary: '宾语从句中嵌套了由 what 引导的宾语从句，“what you have mastered”指代“你所掌握的知识”，与后面价值形成反差。',
          gaokaoGrammarPoint: '【语法填空必考】remind sb. that...；宾语从句中缺少宾语（master 的宾语），用连接代词 what。',
          miniDrill: {
            prompt: '真题微练：One test reflects only ____ you knew on that particular day.',
            answer: 'what',
            tip: 'knew 后面缺少宾语，表示“……的东西/内容”，填 what。'
          }
        }
      ],
      questions: [
        {
          qNo: 36,
          score: 2.5,
          typeTag: '段中衔接 · 揭示本质',
          stem: '36. 空格位于首段中间：...drains energy and fuels procrastination. ___36___ Here are practical ways...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'C',
          evidenceQuote: 'Rather than making you sharper, demanding a flawless score on every practice test often drains energy and fuels procrastination.',
          paraphraseMap: 'perfectionism drains energy and fuels procrastination ⇄ C. Actually, perfectionism is more about fear of failure than high standards.',
          distractors: 'F 谈老师评分松紧，与完美主义学生自我内耗无关。',
          analysis: '段中衔接题。前句指出完美主义反而助长拖延、消耗精力，C 项以“Actually...”承接揭示深层心理实质——完美主义与其说是高标准，不如说是对失败的恐惧，随后自然引出下句的应对方法，故选 C。'
        },
        {
          qNo: 37,
          score: 2.5,
          typeTag: '因果指代 · 信念延伸',
          stem: '37. 空格前后有关键复指：...treat a single practice paper as a final verdict on their intelligence. ___37___ Remind yourself...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'G',
          evidenceQuote: 'Perfectionists frequently treat a single practice paper as a final verdict on their intelligence.',
          paraphraseMap: 'treat a single practice paper as a final verdict ⇄ G. That heavy belief turns every small mistake into an emotional crisis.',
          distractors: 'G 中“That heavy belief”精准回指前句把一次小测当成智力终审的沉重信念，且后句“Remind yourself...”给出纠偏方法。',
          analysis: '指代衔接题。前句提到“将一张练习卷视为对自己智力的最终裁决”，G 项中的“That heavy belief”完美指代这种错误认知并说明其危害（让小错演变为情绪危机），故选 G。'
        },
        {
          qNo: 38,
          score: 2.5,
          typeTag: '小标题匹配 · 祈使句概括',
          stem: '38. 空格为第三段小标题：• ___38___ Waiting until you feel “100 percent ready”...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'A',
          evidenceQuote: 'Give yourself permission to write an imperfect first draft or complete a half-hour drill with rough notes.',
          paraphraseMap: 'imperfect first draft / half-hour drill with rough notes ⇄ A. Start messy with a timed “rough sprint.”',
          distractors: 'B（逐字背诵作文模板）与本段鼓励“先写出不完美初稿”完全相反。',
          analysis: '小标题题。其余各段小标题均为动词原形开头的祈使句（Separate... / Turn... / Schedule...），选项 A“Start messy with a timed ‘rough sprint.’”句式一致，且“messy / rough”精准呼应段内“imperfect first draft / rough notes”，故选 A。'
        },
        {
          qNo: 39,
          score: 2.5,
          typeTag: '转折衔接 · 避免vs替代',
          stem: '39. 空格位于第四段中部：...avoid harsh labels such as “I’m terrible at reading.” ___39___ Treat every error like a weather sensor...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'D',
          evidenceQuote: 'avoid harsh labels such as “I’m terrible at reading.” ... Treat every error like a weather sensor...',
          paraphraseMap: 'avoid harsh labels → D. Instead, examine each error with the calm curiosity of a scientist → Treat every error like a weather sensor',
          distractors: '此处需要从“避免自我贬低”转到“理性剖析错题”，“Instead...”完美过渡并引出后句的“weather sensor”比喻。',
          analysis: '转折衔接题。前句说核对错题时要避免贴苛刻标签，D 项用“Instead”提出替代做法——以科学家的冷静好奇心审视每道错题，与下句“把错题当作气象传感器”及小标题“neutral data”高度一致，故选 D。'
        },
        {
          qNo: 40,
          score: 2.5,
          typeTag: '段中升华 · 主题呼应',
          stem: '40. 空格位于末段中部：...resets your nervous system. ___40___ You return to your desk clearer, calmer...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'E',
          evidenceQuote: 'Schedule guilt-free recovery windows... Even twenty minutes of brisk walking, stretching, or chatting with a friend resets your nervous system.',
          paraphraseMap: 'guilt-free recovery windows ⇄ E. Rest is not a prize reserved only for those who finish everything perfectly.',
          distractors: '本段主题是“安排毫无愧疚感的恢复时间”，E 项破除“必须做到完美才配休息”的执念，紧扣主旨。',
          analysis: '主题照应题。末段主旨是安排无负罪感的休息窗口，E 项指出“休息不是只留给完美完成所有任务者的奖赏”，直接呼应“guilt-free”和全文破除完美主义的主线，故选 E。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 情绪调节与成长心态迁移 1',
          source: '学会把失误当作通往进步的垫脚石，能有效缓解考前焦虑。',
          reference: 'Learning to turn setbacks into stepping stones for progress can effectively ease pre-exam anxiety.',
          keyPoints: [
            { label: 'turn setbacks into stepping stones', patterns: ['setbacks', 'stepping stones'] },
            { label: 'ease pre-exam anxiety', patterns: ['anxiety'] }
          ]
        },
        {
          directionLabel: '汉译英 · 情绪调节与成长心态迁移 2',
          source: '面对挑战时，我们应当停顿、深呼吸并重拾内心的清醒。',
          reference: 'When facing challenges, we should pause, breathe, and regain inner clarity.',
          keyPoints: [
            { label: 'pause, breathe, and regain inner clarity', patterns: ['pause', 'clarity'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-06 完形填空 · 校园成长 (campus_growth)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_06',
      sectionKey: 'cloze',
      topicKey: 'campus_growth',
      title: '开演前五分钟的话筒抢修（2025湖北新高考模拟卷（三） 完形填空）',
      stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。

Five minutes before the curtain rose on our school’s annual autumn drama festival, the backstage air smelled of hairspray and quiet panic. Mei, a freshman who had joined the sound crew just three weeks earlier, stood behind the control desk, ___41___ the glowing green indicators with practiced focus.

Suddenly, the lead actress hurried over from the wings, holding out her wireless microphone. “It’s completely ___42___,” she whispered, her voice tight. A quick glance at the receiver confirmed the ___43___: the battery icon was flashing red, and the sound bar remained flat. Outside, nearly four hundred students and parents were settling into their seats, ___44___ the opening monologue.

Mei’s heart ___45___ against her ribs. Her first instinct was to run down the corridor to find Chen Hao, the senior sound director, who was still checking the hall speakers. Yet the countdown clock on the wall already read 4:10. There was no time to ___46___ someone else to rescue the moment.

Taking a steady breath, Mei reminded herself of Chen’s first rule: panic ___47___ ears, while calm hands solve problems. She picked up the backup microphone, opened its battery case, and inserted two fresh cells. Still, the receiver showed no ___48___. Her fingers trembled slightly as she ___49___ the row of patch cables along the back of the mixer. There it was—one audio plug had slipped half an inch loose when props were carried past the desk.

With a crisp click, Mei pushed the plug firmly into place. Immediately, the signal bar jumped to full green. She tapped the mic head ___50___ and whispered, “Testing, one, two.” Through the stage monitor came a clear, warm echo. Relief washed over her like cool rain.

When the lead actress stepped onto the lit stage and delivered her opening lines without a single glitch, nobody in the audience ___51___ the invisible race against time that had just unfolded behind the velvet curtain. Back at the desk, Chen arrived out of breath, glanced at the steady green display, and gave Mei an approving ___52___.

That evening taught Mei something no textbook had ___53___ her: stepping into responsibility rarely waits until you feel completely ready. Even from the darkest corner backstage, steady preparation and courage can let every voice on stage ___54___ brightly. Looking at the glowing console, Mei smiled, no longer feeling like the nervous ___55___ she had been an hour before.

41. A. ignoring     B. monitoring    C. hiding       D. painting
42. A. silent       B. heavy         C. bright       D. dusty
43. A. prize        B. promise       C. trouble      D. excuse
44. A. awaiting     B. avoiding      C. forgetting   D. doubting
45. A. rested       B. hammered      C. froze        D. floated
46. A. forbid       B. persuade      C. wait for     D. laugh at
47. A. sharpens     B. blinds        C. cures        D. warms
48. A. signal       B. shadow        C. color        D. weight
49. A. folded       B. painted       C. traced       D. locked
50. A. roughly      B. angrily       C. gently       D. loudly
51. A. missed       B. noticed       C. repeated     D. created
52. A. warning      B. sigh          C. nod          D. excuse
53. A. hidden       B. lent          C. taught       D. refused
54. A. shine        B. drop          C. fade         D. shake
55. A. audience     B. beginner      C. actress      D. director`,
      sentences: [
        {
          id: 's03_06_s1',
          en: 'Five minutes before the curtain rose on our school’s annual autumn drama festival, the backstage air smelled of hairspray and quiet panic.',
          zh: '在学校一年一度秋季戏剧节大幕拉开前五分钟，后台空气里弥漫着发胶味与隐约的慌张。',
          highlightWords: ['curtain', 'panic']
        },
        {
          id: 's03_06_s2',
          en: 'Mei, a freshman who had joined the sound crew just three weeks earlier, stood behind the control desk, [41] the glowing green indicators with practiced focus.',
          zh: '三周前才加入音效组的高一新生小梅站在控制台后，带着练就的专注[41:密切监视]着闪烁的绿色指示灯。',
          highlightWords: ['indicator', 'focus']
        },
        {
          id: 's03_06_s3',
          en: 'A quick glance at the receiver confirmed the [43]: the battery icon was flashing red, and the sound bar remained flat.',
          zh: '朝接收器瞥了一眼便证实了[43:故障/麻烦]：电池图标正闪烁红光，音量电平条也纹丝不动。',
          highlightWords: ['receiver', 'confirm']
        },
        {
          id: 's03_06_s4',
          en: 'Her first instinct was to run down the corridor to find Chen Hao, the senior sound director, who was still checking the hall speakers.',
          zh: '她的第一反应是沿走廊跑去找高年级音效主管陈浩，他此时还在礼堂检查扬声器。',
          highlightWords: ['instinct', 'corridor']
        },
        {
          id: 's03_06_s5',
          en: 'Taking a steady breath, Mei reminded herself of Chen’s first rule: panic [47] ears, while calm hands solve problems.',
          zh: '深吸一口稳住气息，小梅想起陈浩的第一条准则：惊慌会[47:蒙蔽]双耳，沉稳的双手才能解决问题。',
          highlightWords: ['steady']
        },
        {
          id: 's03_06_s6',
          en: 'There it was—one audio plug had slipped half an inch loose when props were carried past the desk.',
          zh: '问题就在那儿——刚才搬运道具经过控制台时，有一根音频插头松脱了半英寸。',
          highlightWords: ['slip', 'props']
        },
        {
          id: 's03_06_s7',
          en: 'When the lead actress stepped onto the lit stage and delivered her opening lines without a single glitch, nobody in the audience [51] the invisible race against time that had just unfolded behind the velvet curtain.',
          zh: '当女主角踏上灯火通明的舞台、毫无瑕疵地念出开场白时，台下观众无一人[51:察觉]天鹅绒幕布后方才上演的无形时间赛跑。',
          highlightWords: ['glitch', 'unfold']
        },
        {
          id: 's03_06_s8',
          en: 'That evening taught Mei something no textbook had [53] her: stepping into responsibility rarely waits until you feel completely ready.',
          zh: '那个夜晚教会了小梅一件课本从未[53:教过]她的事：肩负责任往往不会等到你自认万事俱备才降临。',
          highlightWords: ['responsibility']
        },
        {
          id: 's03_06_s9',
          en: 'Looking at the glowing console, Mei smiled, no longer feeling like the nervous [55] she had been an hour before.',
          zh: '望着亮起灯光的控制台，小梅会心一笑，再也不觉得自己是那个一小时前还紧张不安的[55:新手]了。',
          highlightWords: ['console']
        }
      ],
      vocabNetwork: [
        {
          word: 'monitor',
          phonetic: '/ˈmɒnɪtə(r)/',
          textbookRef: '人教版必修三 Unit 4 P44',
          polysemyAndPos: 'v. 监控，密切关注（monitoring indicators）；n. 监听音箱，显示屏，班长。',
          wordFamily: 'monitor (v./n.) → monitoring (n. 监测)',
          confusable: { pairs: 'monitor（监测/班长） vs. mentor（导师）', mnemonic: 'mon(提醒警示)+itor → 时刻提醒看护的监测仪/班长。' },
          synonyms: 'watch, track, supervise, check',
          antonyms: 'ignore, neglect, overlook',
          collocations: 'monitor signal levels / stage monitor'
        },
        {
          word: 'confirm',
          phonetic: '/kənˈfɜːm/',
          textbookRef: '人教版必修二 Unit 3 P28',
          polysemyAndPos: 'v. 证实，确认（confirmed the trouble；confirm a booking）。',
          wordFamily: 'confirm (v.) → confirmation (n. 确认) → confirmed (adj. 确定的)',
          confusable: { pairs: 'confirm（证实确认） vs. conform（遵守符合）', mnemonic: 'firm=坚固 → 让事实变坚固确定(confirm)。' },
          synonyms: 'verify, prove, validate, establish',
          antonyms: 'deny, disprove, contradict',
          collocations: 'confirm the suspicion / confirm an appointment'
        },
        {
          word: 'instinct',
          phonetic: '/ˈɪnstɪŋkt/',
          textbookRef: '人教版选择性必修一 Unit 3 P31',
          polysemyAndPos: 'n. 本能，直觉反应（her first instinct was to...）。',
          wordFamily: 'instinct (n.) → instinctive (adj. 本能的) → instinctively (adv.)',
          confusable: { pairs: 'instinct（直觉本能） vs. distinct（截然不同的）', mnemonic: 'in(内心)+stinct(刺动) → 内心自然刺出的第一直觉。' },
          synonyms: 'impulse, intuition, reflex, urge',
          antonyms: 'deliberation, calculation',
          collocations: 'first instinct / trust one’s instincts'
        },
        {
          word: 'insert',
          phonetic: '/ɪnˈsɜːt/',
          textbookRef: '人教版选择性必修二 Unit 5 P53',
          polysemyAndPos: 'v. 插入，放入（inserted two fresh cells）。',
          wordFamily: 'insert (v.) → insertion (n. 插入，嵌入物)',
          confusable: { pairs: 'insert（插入） vs. desert（抛弃/沙漠）', mnemonic: 'in-(往里)+sert(连接) → 放进接上(insert)。' },
          synonyms: 'place, put in, slot in, plug in',
          antonyms: 'remove, pull out, extract',
          collocations: 'insert batteries / insert a key'
        },
        {
          word: 'trace',
          phonetic: '/treɪs/',
          textbookRef: '人教版选择性必修四 Unit 3 P28',
          polysemyAndPos: 'v. 循线追踪，排查（traced the row of patch cables）；追溯历史；n. 痕迹。',
          wordFamily: 'trace (v./n.) → traceable (adj. 可追踪的) → trace back to',
          confusable: { pairs: 'trace（追踪/痕迹） vs. track（轨道/跟踪）', mnemonic: '顺着线条一寸寸摸索排查(trace)。' },
          synonyms: 'follow, track, inspect, locate',
          antonyms: 'abandon, miss, skip',
          collocations: 'trace a cable / trace back to ancient times'
        },
        {
          word: 'deliver',
          phonetic: '/dɪˈlɪvə(r)/',
          textbookRef: '人教版必修三 Unit 5 P56',
          polysemyAndPos: 'v. 【熟词生义】发表，念出（delivered her opening lines 念出开场台词）；递送；兑现。',
          wordFamily: 'deliver (v.) → delivery (n. 递送；演讲风格)',
          confusable: { pairs: 'deliver（发表/递送） vs. recover（恢复）', mnemonic: 'deliver a speech / deliver lines 传递台词或演讲给观众。' },
          synonyms: 'present, utter, perform, voice',
          antonyms: 'withhold, swallow, mumble',
          collocations: 'deliver a speech / deliver opening lines'
        },
        {
          word: 'unfold',
          phonetic: '/ʌnˈfəʊld/',
          textbookRef: '人教版选择性必修一 Unit 1 P8',
          polysemyAndPos: 'v. 展开，发生，呈现（that had just unfolded behind the curtain）；打开折叠物。',
          wordFamily: 'fold (v. 折叠) → unfold (v. 展开；逐渐呈现)',
          confusable: { pairs: 'unfold（展开/发生） vs. uphold（维护支持）', mnemonic: 'un-(解开)+fold(折叠) → 把故事幕布一页页展开。' },
          synonyms: 'happen, take place, develop, emerge',
          antonyms: 'fold, conceal, halt',
          collocations: 'events unfold / unfold a map'
        },
        {
          word: 'approving',
          phonetic: '/əˈpruːvɪŋ/',
          textbookRef: '人教版选择性必修一 Unit 4 P38',
          polysemyAndPos: 'adj. 赞许的，认可的（an approving nod 赞许地点头）。',
          wordFamily: 'approve (v. 赞成/批准) → approval (n. 认可) → approving (adj.)',
          confusable: { pairs: 'approving（赞许的） vs. improving（改善中的）', mnemonic: 'approve(赞许)+ing → 投来赞许目光的。' },
          synonyms: 'encouraging, appreciative, supportive',
          antonyms: 'disapproving, critical, frowning',
          collocations: 'give an approving nod / win approval'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_06_syn1',
          sentence: 'When the lead actress stepped onto the lit stage and delivered her opening lines without a single glitch, nobody in the audience noticed the invisible race against time that had just unfolded behind the velvet curtain.',
          zh: '当女主角踏上灯火通明的舞台、毫无瑕疵地念出开场白时，台下观众无一人察觉天鹅绒幕布后方才上演的无形时间赛跑。',
          segments: [
            { text: 'When the lead actress stepped onto the lit stage and delivered her opening lines without a single glitch,', role: 'modifier', label: 'When 引导的时间状语从句（含并列谓语）' },
            { text: 'nobody in the audience noticed the invisible race against time', role: 'trunk', label: '主干：主语+谓语+宾语' },
            { text: 'that had just unfolded behind the velvet curtain.', role: 'modifier', label: 'that 引导的定语从句修饰 race（过去完成时表“在此之前刚发生”）' }
          ],
          trunkSummary: 'Nobody in the audience noticed the invisible race against time.',
          modifierSummary: '定语从句中使用过去完成时 had just unfolded，清晰区分“幕后抢修在前”与“舞台开演在后”的时间先后。',
          gaokaoGrammarPoint: '【语法填空高频】“过去的过去”用过去完成时 had + 过去分词；that 在定语从句中作主语不可省略。',
          miniDrill: {
            prompt: '真题微练：Few viewers realized the tense rescue that ____ (happen) backstage moments earlier.',
            answer: 'had happened',
            tip: '动作发生在过去的 realized 之前（moments earlier），用过去完成时 had happened。'
          }
        },
        {
          id: 's03_06_syn2',
          sentence: 'Looking at the glowing console, Mei smiled, no longer feeling like the nervous beginner she had been an hour before.',
          zh: '望着亮起灯光的控制台，小梅会心一笑，再也不觉得自己是那个一小时前还紧张不安的新手了。',
          segments: [
            { text: 'Looking at the glowing console,', role: 'modifier', label: '句首现在分词短语作时间/伴随状语' },
            { text: 'Mei smiled,', role: 'trunk', label: '主干：主语+谓语' },
            { text: 'no longer feeling like the nervous beginner', role: 'modifier', label: '现在分词短语作伴随状态描写' },
            { text: 'she had been an hour before.', role: 'modifier', label: '省略关系代词 that/who 的定语从句' }
          ],
          trunkSummary: 'Mei smiled.',
          modifierSummary: '前后两个现在分词短语夹住极简主干 Mei smiled，既有外部视线动作（Looking），又有内心蜕变感受（feeling）。',
          gaokaoGrammarPoint: '【读后续写收尾绝招】主干动作 + V-ing 心理收束，精准点亮成长弧光。',
          miniDrill: {
            prompt: '句型仿写微练：____ (stand) behind the curtain, Mei watched the performance with quiet pride.',
            answer: 'Standing',
            tip: 'Mei 与 stand 为逻辑主动关系，句首用现在分词 Standing 作伴随状语。'
          }
        }
      ],
      questions: [
        { qNo: 41, score: 1.0, typeTag: '动词辨析 · 岗位职责', stem: '41. ___41___ the glowing green indicators with practiced focus', options: ['A. ignoring', 'B. monitoring', 'C. hiding', 'D. painting'], answer: 'B', evidenceQuote: 'Mei, a freshman who had joined the sound crew... with practiced focus', paraphraseMap: '音效组员全神贯注盯着指示灯=monitoring（监测）', distractors: 'A 忽视、C 隐藏、D 涂画均与音效员职责不符。', analysis: '小梅是音效组成员，在开演前五分钟正专注地“监测（monitoring）”控制台绿灯，故选 B。' },
        { qNo: 42, score: 1.0, typeTag: '形容词辨析 · 语境线索', stem: '42. “It’s completely ___42___,” she whispered, her voice tight.', options: ['A. silent', 'B. heavy', 'C. bright', 'D. dusty'], answer: 'A', evidenceQuote: 'holding out her wireless microphone... the sound bar remained flat', paraphraseMap: '音量条平直毫无动静 → 话筒完全没声音（silent）', distractors: 'B 沉重、C 明亮、D 积灰均非无线麦故障特征。', analysis: '后句说明音量电平条毫无波动，可知无线麦克风完全“无声（silent）”，故选 A。' },
        { qNo: 43, score: 1.0, typeTag: '名词辨析 · 上下文照应', stem: '43. A quick glance at the receiver confirmed the ___43___', options: ['A. prize', 'B. promise', 'C. trouble', 'D. excuse'], answer: 'C', evidenceQuote: 'the battery icon was flashing red, and the sound bar remained flat', paraphraseMap: '红灯闪烁、电平无反应证实确实出了问题（trouble）', distractors: 'A 奖品、B 承诺、D 借口均不符合故障检测语境。', analysis: '一眼看去红灯闪烁且无声音信号，证实了的确出了“故障（trouble）”，故选 C。' },
        { qNo: 44, score: 1.0, typeTag: '动词辨析 · 现场氛围', stem: '44. settling into their seats, ___44___ the opening monologue', options: ['A. awaiting', 'B. avoiding', 'C. forgetting', 'D. doubting'], answer: 'A', evidenceQuote: 'nearly four hundred students and parents were settling into their seats', paraphraseMap: '观众入座“等待（awaiting）”开场独白', distractors: 'B 躲避、C 忘记、D 怀疑均违背观演常理。', analysis: '台下近四百名师生家长正落座，“等待（awaiting）”开幕独白开始，故选 A。' },
        { qNo: 45, score: 1.0, typeTag: '动词辨析 · 情绪神态', stem: '45. Mei’s heart ___45___ against her ribs.', options: ['A. rested', 'B. hammered', 'C. froze', 'D. floated'], answer: 'B', evidenceQuote: 'panic... 4:10 countdown', paraphraseMap: '心跳剧烈撞击肋骨=hammered（砰砰狂跳）', distractors: 'A 休息、C 冻结、D 漂浮无法与 against her ribs 搭配表现紧张心跳。', analysis: '面临突发故障与倒计时，小梅的心在胸腔里狂跳撞击肋骨，hammer against one’s ribs 为地道动作描写，故选 B。' },
        { qNo: 46, score: 1.0, typeTag: '动词短语 · 紧迫时间', stem: '46. There was no time to ___46___ someone else to rescue the moment.', options: ['A. forbid', 'B. persuade', 'C. wait for', 'D. laugh at'], answer: 'C', evidenceQuote: 'the countdown clock on the wall already read 4:10', paraphraseMap: '只剩四分钟，来不及“等待（wait for）”他人前来救场', distractors: 'A 禁止、B 说服、D 嘲笑均不符合寻找高年级主管的上下文。', analysis: '前句想去找陈浩帮忙，但时间紧迫，根本来不及“等待（wait for）”别人来救场，故选 C。' },
        { qNo: 47, score: 1.0, typeTag: '动词辨析 · 格言对比', stem: '47. panic ___47___ ears, while calm hands solve problems.', options: ['A. sharpens', 'B. blinds', 'C. cures', 'D. warms'], answer: 'B', evidenceQuote: 'while calm hands solve problems', paraphraseMap: 'while 表对比：冷静能解决问题，惊慌则会让人判断失灵、“蒙蔽（blinds）”感官', distractors: 'A 使敏锐、C 治愈、D 温暖均与 panic 负面作用相反。', analysis: '与后面“冷静双手解决问题”形成对比，惊慌只会使人耳目失聪失明（blinds），故选 B。' },
        { qNo: 48, score: 1.0, typeTag: '名词辨析 · 硬件复现', stem: '48. Still, the receiver showed no ___48___.', options: ['A. signal', 'B. shadow', 'C. color', 'D. weight'], answer: 'A', evidenceQuote: 'Immediately, the signal bar jumped to full green.', paraphraseMap: '与下文 the signal bar 原词复现，换了电池仍无“信号（signal）”', distractors: 'B 影子、C 颜色、D 重量均非接收器显示指标。', analysis: '换上新电池后，接收器依然没有显示“信号（signal）”，后文 signal bar 直接复现印证，故选 A。' },
        { qNo: 49, score: 1.0, typeTag: '动词辨析 · 动作排查', stem: '49. as she ___49___ the row of patch cables along the back of the mixer', options: ['A. folded', 'B. painted', 'C. traced', 'D. locked'], answer: 'C', evidenceQuote: 'There it was—one audio plug had slipped half an inch loose', paraphraseMap: '顺着调音台背面的一排连接线逐根摸索排查=traced', distractors: 'A 折叠、B 涂画、D 锁住均非检修线路的动作。', analysis: '为找出故障，她沿调音台背面一排连接线逐一“顺线排查（traced）”，终于发现松脱插头，故选 C。' },
        { qNo: 50, score: 1.0, typeTag: '副词辨析 · 细节动作', stem: '50. She tapped the mic head ___50___ and whispered, “Testing, one, two.”', options: ['A. roughly', 'B. angrily', 'C. gently', 'D. loudly'], answer: 'C', evidenceQuote: 'whispered, “Testing, one, two.”', paraphraseMap: '开演前在后台试麦，轻声说话并“轻拍（gently）”话筒头', distractors: 'A 粗暴地、B 愤怒地、D 大声地均与后台安静试音氛围不符。', analysis: '在后台小声试麦时，她“轻轻（gently）”拍了拍话筒头，与 whispered 形成动作呼应，故选 C。' },
        { qNo: 51, score: 1.0, typeTag: '动词辨析 · 主客视角', stem: '51. nobody in the audience ___51___ the invisible race against time', options: ['A. missed', 'B. noticed', 'C. repeated', 'D. created'], answer: 'B', evidenceQuote: 'without a single glitch... invisible race against time', paraphraseMap: '演出毫无差错，观众没人“察觉（noticed）”幕后争分夺秒的抢修', distractors: 'A 想念/错过、C 重复、D 创造均不合语义。', analysis: '“invisible”提示外人看不见，台下观众无人“察觉（noticed）”幕布后的惊险抢修，故选 B。' },
        { qNo: 52, score: 1.0, typeTag: '名词辨析 · 认可神态', stem: '52. gave Mei an approving ___52___.', options: ['A. warning', 'B. sigh', 'C. nod', 'D. excuse'], answer: 'C', evidenceQuote: 'glanced at the steady green display, and gave Mei an approving...', paraphraseMap: '看到绿色信号稳定，主管投来赞许的“点头（nod）”', distractors: 'A 警告、B 叹息、D 借口均不符合成功救场后的肯定反应。', analysis: '陈浩气喘吁吁赶来看到绿灯稳稳亮着，向小梅露出赞许的“点头（nod）”示意，故选 C。' },
        { qNo: 53, score: 1.0, typeTag: '动词辨析 · 经验对比', stem: '53. something no textbook had ___53___ her', options: ['A. hidden', 'B. lent', 'C. taught', 'D. refused'], answer: 'C', evidenceQuote: 'That evening taught Mei something no textbook had...', paraphraseMap: '与句首 taught 原词复现，课本从未“教过（taught）”她', distractors: 'A 隐藏、B 借给、D 拒绝均不合逻辑。', analysis: '那一晚教会了小梅一条任何课本都没有“教过（taught）”她的道理，与前半句 taught 呼应，故选 C。' },
        { qNo: 54, score: 1.0, typeTag: '动词辨析 · 比喻升华', stem: '54. let every voice on stage ___54___ brightly.', options: ['A. shine', 'B. drop', 'C. fade', 'D. shake'], answer: 'A', evidenceQuote: 'steady preparation and courage... brightly', paraphraseMap: '与 brightly 搭配，让舞台上的声音熠熠生辉（shine）', distractors: 'B 掉落、C 消逝、D 发抖均与 brightly 语义相悖。', analysis: '哪怕身处后台角落，充分准备与勇气也能让台上的每个声音“闪耀（shine）”光芒，故选 A。' },
        { qNo: 55, score: 1.0, typeTag: '名词辨析 · 首尾成长弧光', stem: '55. no longer feeling like the nervous ___55___ she had been an hour before.', options: ['A. audience', 'B. beginner', 'C. actress', 'D. director'], answer: 'B', evidenceQuote: 'a freshman who had joined the sound crew just three weeks earlier', paraphraseMap: '呼应第一段入组仅三周的高一新生=新手（beginner）', distractors: 'A 观众、C 女演员、D 导演均与小梅的音效新手身份不符。', analysis: '照应开篇“joined the sound crew just three weeks earlier”，她不再觉得自己是一小时前那个紧张的“新手（beginner）”，实现首尾呼应，故选 B。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 校园成长与担当迁移 1',
          source: '鼓起勇气走出舒适区，帮助这位高一新生克服了自我怀疑。',
          reference: 'Summoning the courage to step out of her comfort zone helped the freshman overcome self-doubt.',
          keyPoints: [
            { label: 'step out of her comfort zone', patterns: ['comfort zone'] },
            { label: 'overcome self-doubt', patterns: ['overcome', 'self-doubt'] }
          ]
        },
        {
          directionLabel: '汉译英 · 校园成长与担当迁移 2',
          source: '这次幕后经历不仅激发了她的热情，也为她未来的成长打下了坚实基础。',
          reference: 'This backstage experience not only sparked her passion, but also laid a solid foundation for her future growth.',
          keyPoints: [
            { label: 'laid a solid foundation for future growth', patterns: ['solid foundation', 'future growth'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-07 语法填空 · 野生动物保护 (wildlife_biodiversity)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_07',
      sectionKey: 'grammar_cloze',
      topicKey: 'wildlife_biodiversity',
      title: '武汉长江大桥上的游隼“新邻居”（2025湖北新高考模拟卷（三） 语法填空）',
      stem_text: `阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。

High above the roaring Yangtze River, steel towers on several bridges in Wuhan have become unlikely nurseries for peregrine falcons, one of the fastest ___56___ (bird) on the planet. Every spring, volunteer birdwatchers set up telescopes along the riverbanks to record young chicks ___57___ (stretch) their wings on tall bridge girders.

For decades, wildlife experts assumed that peregrine falcons could only raise their young on remote mountain cliffs. However, city bridges offer tall, undisturbed ledges ___58___ resemble natural rock faces, along with abundant food sources such as river pigeons. In 2021, local conservationists ___59___ (notice) a pair of adults returning to the same steel beam for the third year in a row.

___60___ (protect) the eggs from heavy spring winds, bridge engineers worked closely with ecologists to install wooden nesting boxes painted in soft gray. The boxes sit quietly out of reach of maintenance walkways, allowing both repair work ___61___ bird parenting to continue safely side by side.

“Having falcons nest in the heart of a busy metropolis shows how ___62___ (dramatic) river ecology has improved,” says Zhang Lei, a wildlife photographer who has followed the birds since 2019. Cleaner water has brought more fish and waterfowl back to urban wetlands, which in turn supports top hunters ___63___ the peregrine falcon.

Last month, a community school near the bridge held an open exhibition displaying photos of the growing chicks. Many students said they were amazed by the ___64___ (arrive) of wild neighbors right above their daily bus route. With steady public support and thoughtful urban planning, these swift aerial hunters ___65___ (expect) to thrive along the Yangtze for years to come.`,
      sentences: [
        {
          id: 's03_07_s1',
          en: 'High above the roaring Yangtze River, steel towers on several bridges in Wuhan have become unlikely nurseries for peregrine falcons, one of the fastest [56:birds] on the planet.',
          zh: '在奔腾的长江高空之上，武汉多座大桥的钢塔成了游隼出人意料的育雏之地，而游隼正是地球上飞行速度最快的鸟类之一。',
          highlightWords: ['roaring', 'nursery']
        },
        {
          id: 's03_07_s2',
          en: 'Every spring, volunteer birdwatchers set up telescopes along the riverbanks to record young chicks [57:stretching] their wings on tall bridge girders.',
          zh: '每年春天，观鸟志愿者们都会沿江岸架起望远镜，记录雏鸟在高高桥桁上舒展翅膀的画面。',
          highlightWords: ['telescope', 'girder']
        },
        {
          id: 's03_07_s3',
          en: 'However, city bridges offer tall, undisturbed ledges [58:which/that] resemble natural rock faces, along with abundant food sources such as river pigeons.',
          zh: '然而，城市桥梁提供了高大且不受打扰的钢梁平台，酷似天然崖壁，周边还有江鸽等丰富的食物来源。',
          highlightWords: ['resemble', 'abundant']
        },
        {
          id: 's03_07_s4',
          en: '[60:To protect] the eggs from heavy spring winds, bridge engineers worked closely with ecologists to install wooden nesting boxes painted in soft gray.',
          zh: '为保护鸟蛋免受春季强风侵袭，桥梁工程师与生态学家密切合作，安装了涂有柔和灰色的木制巢箱。',
          highlightWords: ['install']
        },
        {
          id: 's03_07_s5',
          en: 'The boxes sit quietly out of reach of maintenance walkways, allowing both repair work [61:and] bird parenting to continue safely side by side.',
          zh: '这些巢箱静静置于检修步道触及不到的位置，使桥梁维护作业与鸟类育雏得以并行不悖、安全共存。',
          highlightWords: ['maintenance', 'side by side']
        },
        {
          id: 's03_07_s6',
          en: '“Having falcons nest in the heart of a busy metropolis shows how [62:dramatically] river ecology has improved,” says Zhang Lei, a wildlife photographer who has followed the birds since 2019.',
          zh: '“游隼能在繁华都市中心筑巢，正说明江河生态得到了多么显著的改善，”自2019年起便跟踪拍摄这些鸟类的野生动物摄影师张磊说道。',
          highlightWords: ['metropolis', 'ecology']
        },
        {
          id: 's03_07_s7',
          en: 'With steady public support and thoughtful urban planning, these swift aerial hunters [65:are expected] to thrive along the Yangtze for years to come.',
          zh: '在持续的公众支持与周全的城市规划下，这些敏捷的空中猎手有望在未来多年沿长江蓬勃繁衍。',
          highlightWords: ['thrive', 'swift']
        }
      ],
      vocabNetwork: [
        {
          word: 'resemble',
          phonetic: '/rɪˈzembl/',
          textbookRef: '人教版选择性必修一 Unit 3 P28',
          polysemyAndPos: 'v. 看起来像，类似（resemble natural rock faces；及物动词不加 with/to！）。',
          wordFamily: 'resemble (v.) → resemblance (n. 相似之处 bear a resemblance to)',
          confusable: { pairs: 'resemble（外表/特征像） vs. assemble（聚集/组装）', mnemonic: 're-(再一次呈现)+semble(相同) → 跟原物长得像(resemble)；as-往一起凑(assemble)。' },
          synonyms: 'look like, mirror, take after',
          antonyms: 'differ from, contrast with',
          collocations: 'closely resemble / bear a striking resemblance'
        },
        {
          word: 'abundant',
          phonetic: '/əˈbʌndənt/',
          textbookRef: '人教版选择性必修四 Unit 3 P30',
          polysemyAndPos: 'adj. 丰富的，充裕的（abundant food sources）。',
          wordFamily: 'abundant (adj.) → abundantly (adv.) → abundance (n. 丰富 in abundance)',
          confusable: { pairs: 'abundant（丰富的） vs. redundant（多余冗赘的）', mnemonic: 'a+bund(波浪涌出) → 源源不断很丰富(abundant)。' },
          synonyms: 'plentiful, rich, ample, generous',
          antonyms: 'scarce, rare, insufficient',
          collocations: 'abundant resources / in abundance'
        },
        {
          word: 'install',
          phonetic: '/ɪnˈstɔːl/',
          textbookRef: '人教版选择性必修一 Unit 2 P14',
          polysemyAndPos: 'v. 安装，安放（install wooden nesting boxes）；安装软件。',
          wordFamily: 'install (v.) → installation (n. 安装；装置艺术)',
          confusable: { pairs: 'install（安装） vs. instill（逐步灌输）', mnemonic: 'in+stall(放到位/摊位) → 装到位(install)。' },
          synonyms: 'mount, fit, put in, set up',
          antonyms: 'remove, uninstall, dismantle',
          collocations: 'install equipment / install solar panels'
        },
        {
          word: 'maintenance',
          phonetic: '/ˈmeɪntənəns/',
          textbookRef: '人教版选择性必修二 Unit 3 P31',
          polysemyAndPos: 'n. 维修保养（maintenance walkways）；维持，保持。',
          wordFamily: 'maintain (v. 维持/保养) → maintenance (n. 注意拼写没有 ai！)',
          confusable: { pairs: 'maintenance（名词保养） vs. maintain（动词保持）', mnemonic: '记住名词拼写缩成 ten：main-ten-ance！' },
          synonyms: 'upkeep, repair, servicing, preservation',
          antonyms: 'neglect, damage, breakdown',
          collocations: 'routine maintenance / bridge maintenance'
        },
        {
          word: 'dramatically',
          phonetic: '/drəˈmætɪkli/',
          textbookRef: '人教版选择性必修三 Unit 3 P27',
          polysemyAndPos: 'adv. 显著地，戏剧性地，急剧地（has improved dramatically）。',
          wordFamily: 'drama (n. 戏剧) → dramatic (adj.) → dramatically (adv. 注意加 -ally！)',
          confusable: { pairs: 'dramatically（显著/急剧地） vs. gradually（逐渐地）', mnemonic: '所有 -ic 结尾形容词变副词几乎都加 -ally（dramatic → dramatically）。' },
          synonyms: 'sharply, remarkably, noticeably, significantly',
          antonyms: 'slightly, barely, steadily',
          collocations: 'improve dramatically / rise dramatically'
        },
        {
          word: 'thrive',
          phonetic: '/θraɪv/',
          textbookRef: '人教版必修二 Unit 2 P18',
          polysemyAndPos: 'v. 茁壮成长，繁盛（expected to thrive along the Yangtze）。',
          wordFamily: 'thrive (v. thrived/throve - thrived/thriven) → thriving (adj. 繁茂的)',
          confusable: { pairs: 'thrive（繁荣茁壮） vs. strive（努力奋斗）', mnemonic: 'th-生长兴旺(thrive)；st-站立拼搏(strive for)。' },
          synonyms: 'flourish, prosper, boom, bloom',
          antonyms: 'decline, wither, struggle',
          collocations: 'thrive in the wild / thriving ecosystem'
        },
        {
          word: 'swift',
          phonetic: '/swɪft/',
          textbookRef: '人教版选择性必修四 Unit 2 P16',
          polysemyAndPos: 'adj. 敏捷的，迅速的（swift aerial hunters）。',
          wordFamily: 'swift (adj.) → swiftly (adv. 迅速地) → swiftness (n.)',
          confusable: { pairs: 'swift（敏捷迅速的） vs. shift（转移/轮班）', mnemonic: 'sw-(挥动翅膀嗖地飞过) → 敏捷迅速(swift)。' },
          synonyms: 'rapid, speedy, nimble, quick',
          antonyms: 'sluggish, slow, clumsy',
          collocations: 'swift action / swift flight'
        },
        {
          word: 'undisturbed',
          phonetic: '/ˌʌndɪˈstɜːbd/',
          textbookRef: '人教版必修二 Unit 2 P20',
          polysemyAndPos: 'adj. 未受打扰的，安静保持原状的（undisturbed ledges）。',
          wordFamily: 'disturb (v. 打扰) → disturbed (adj.) → undisturbed (adj.)',
          confusable: { pairs: 'undisturbed（安静无扰的） vs. unconcerned（漠不关心的）', mnemonic: 'un-没有+disturb(打搅)+ed → 安静无人打扰的。' },
          synonyms: 'quiet, peaceful, untouched, sheltered',
          antonyms: 'disturbed, interrupted, crowded',
          collocations: 'remain undisturbed / undisturbed habitat'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_07_syn1',
          sentence: 'The boxes sit quietly out of reach of maintenance walkways, allowing both repair work and bird parenting to continue safely side by side.',
          zh: '这些巢箱静静置于检修步道触及不到的位置，使桥梁维护作业与鸟类育雏得以并行不悖、安全共存。',
          segments: [
            { text: 'The boxes sit quietly out of reach of maintenance walkways,', role: 'trunk', label: '主干：主语+谓语+状语' },
            { text: 'allowing both repair work and bird parenting to continue safely side by side.', role: 'modifier', label: '现在分词短语作结果状语（含 both... and... 并列宾语）' }
          ],
          trunkSummary: 'The boxes sit quietly out of reach of maintenance walkways.',
          modifierSummary: '逗号后用 allowing... 引出和谐共存的理想结果，其中 both A and B 形成完美并列。',
          gaokaoGrammarPoint: '【语法填空必考】both A and B 并列结构；allow sb./sth. to do sth. 后接不定式作宾补。',
          miniDrill: {
            prompt: '真题微练：Eco-friendly bridge designs allow city traffic ____ (coexist) peacefully with migratory birds.',
            answer: 'to coexist',
            tip: '固定搭配 allow... to do sth.，此处填不定式 to coexist。'
          }
        },
        {
          id: 's03_07_syn2',
          sentence: '“Having falcons nest in the heart of a busy metropolis shows how dramatically river ecology has improved,” says Zhang Lei, a wildlife photographer who has followed the birds since 2019.',
          zh: '“游隼能在繁华都市中心筑巢，正说明江河生态得到了多么显著的改善，”自2019年起便跟踪拍摄这些鸟类的野生动物摄影师张磊说道。',
          segments: [
            { text: 'Having falcons nest in the heart of a busy metropolis', role: 'trunk', label: '动名词复合结构作主语（have sb./sth. do 让…做…）' },
            { text: 'shows', role: 'trunk', label: '主干：第三人称单数谓语' },
            { text: 'how dramatically river ecology has improved,', role: 'trunk', label: 'how 引导感叹式宾语从句' },
            { text: 'says Zhang Lei, a wildlife photographer who has followed the birds since 2019.', role: 'modifier', label: '引语主句（含同位语+who 定语从句）' }
          ],
          trunkSummary: 'Having falcons nest in the city shows how dramatically ecology has improved.',
          modifierSummary: '引语主语是动名词短语 Having falcons nest...，视作单数故谓语用 shows；宾语从句中 how 修饰副词 dramatically 表程度之深。',
          gaokaoGrammarPoint: '【语法填空双考点】1) how + adj./adv. + 主语 + 谓语；2) since 2019 搭配现在完成时 has followed。',
          miniDrill: {
            prompt: '真题微练：Seeing rare birds return to city parks ____ (prove) that long-term conservation works.',
            answer: 'proves',
            tip: '动名词短语 Seeing rare birds return... 作主语，一般现在时谓语用单数 proves。'
          }
        }
      ],
      questions: [
        { qNo: 56, score: 1.5, typeTag: '名词单复数 · one of+最高级', stem: 'one of the fastest ___56___ (bird) on the planet', answer: 'birds', evidenceQuote: 'one of the fastest ___56___ (bird) on the planet', paraphraseMap: 'one of the + 形容词最高级 + 可数名词复数', distractors: '易错点：漏掉复数词尾 s。', analysis: '固定结构“one of + the + 形容词最高级 + 可数名词复数”表示“最……的……之一”，故填 birds。' },
        { qNo: 57, score: 1.5, typeTag: '非谓语动词 · 宾语补足语', stem: 'record young chicks ___57___ (stretch) their wings on tall bridge girders', answer: 'stretching', evidenceQuote: 'record young chicks ___57___ (stretch) their wings', paraphraseMap: 'chicks 与 stretch 为主动且正在进行的动作关系', distractors: '易错点：误填过去分词 stretched。', analysis: 'record sb./sth. doing sth. 表示“记录某物正在做某事”，雏鸟与伸展翅膀为主动关系，用现在分词 stretching 作宾补。' },
        { qNo: 58, score: 1.5, typeTag: '定语从句 · 关系代词', stem: 'tall, undisturbed ledges ___58___ resemble natural rock faces', answer: 'which/that', evidenceQuote: 'tall, undisturbed ledges ___58___ resemble natural rock faces', paraphraseMap: '修饰先行词 ledges（物），在从句中作主语', distractors: '易错点：误填关系副词 where。', analysis: '空处引导限制性定语从句修饰先行词 ledges，且在从句中充当主语（主谓为 resemble），故填关系代词 which 或 that。' },
        { qNo: 59, score: 1.5, typeTag: '谓语动词 · 一般过去时', stem: 'In 2021, local conservationists ___59___ (notice) a pair of adults returning', answer: 'noticed', evidenceQuote: 'In 2021, local conservationists ___59___ (notice)', paraphraseMap: '明确过去时间状语 In 2021 触发一般过去时', distractors: '易错点：误填现在完成时 have noticed。', analysis: '句首有明确具体过去时间状语 In 2021，谓语动词用一般过去时，故填 noticed。' },
        { qNo: 60, score: 1.5, typeTag: '非谓语动词 · 目的状语', stem: '___60___ (protect) the eggs from heavy spring winds, bridge engineers worked...', answer: 'To protect', evidenceQuote: '___60___ (protect) the eggs from heavy spring winds, bridge engineers worked closely', paraphraseMap: '句首表示“为了保护鸟蛋”，表目的且首字母大写', distractors: '易错点：误用 Protecting 或小写 to protect。', analysis: '分析句子结构可知主句已有谓语 worked，此处置于句首表示工程师安装巢箱的目的，应用不定式 To protect（注意首字母大写）。' },
        { qNo: 61, score: 1.5, typeTag: '并列连词 · 固定搭配', stem: 'allowing both repair work ___61___ bird parenting to continue safely', answer: 'and', evidenceQuote: 'both repair work ___61___ bird parenting', paraphraseMap: '固定搭配 both... and...（两者都）', distractors: '易错点：误填 or 或 as well as。', analysis: '句中有标志词 both，构成“both... and...”并列结构，连接两项并列事物，故填 and。' },
        { qNo: 62, score: 1.5, typeTag: '词性转换 · 副词修饰动词', stem: 'shows how ___62___ (dramatic) river ecology has improved', answer: 'dramatically', evidenceQuote: 'how ___62___ (dramatic) river ecology has improved', paraphraseMap: '修饰动词 has improved，且置于 how 之后', distractors: '易错点：拼写错误误写成 dramaticly。', analysis: '空处修饰动词 has improved，需用副词形式；以 -ic 结尾的形容词 dramatic 变副词加 -ally，故填 dramatically。' },
        { qNo: 63, score: 1.5, typeTag: '介词填空 · 列举举例', stem: 'supports top hunters ___63___ the peregrine falcon', answer: 'like', evidenceQuote: 'supports top hunters ___63___ the peregrine falcon', paraphraseMap: '意为“诸如游隼这样的顶级捕食者”', distractors: '易错点：误填 as（“作为”讲不通）。', analysis: '此处表示举例说明“像游隼这样的顶级捕食者”，名词短语前用介词 like。' },
        { qNo: 64, score: 1.5, typeTag: '词性转换 · 动词变名词', stem: 'amazed by the ___64___ (arrive) of wild neighbors', answer: 'arrival', evidenceQuote: 'by the ___64___ (arrive) of wild neighbors', paraphraseMap: '定冠词 the 与介词 of 之间用名词形式', distractors: '易错点：拼写误写成 arriving。', analysis: '定冠词 the 后、介词 of 前应用名词形式，arrive 的名词为 arrival（到来）。' },
        { qNo: 65, score: 1.5, typeTag: '时态语态 · 一般现在时被动', stem: 'these swift aerial hunters ___65___ (expect) to thrive along the Yangtze', answer: 'are expected', evidenceQuote: 'these swift aerial hunters ___65___ (expect) to thrive... for years to come', paraphraseMap: 'hunters 为复数且与 expect 构成被动（被期待/有望）', distractors: '易错点：误用主动 expect 或单数 is expected。', analysis: '主语 hunters 为复数，与 expect 之间为被动关系（be expected to do 有望做某事），结合当前客观展望用一般现在时被动语态 are expected。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 生物多样性保护迁移 1',
          source: '保护城市湿地有助于野生动物与人类和谐共生。',
          reference: 'Protecting urban wetlands helps wildlife live in harmony with humans.',
          keyPoints: [
            { label: 'live in harmony with', patterns: ['harmony'] }
          ]
        },
        {
          directionLabel: '汉译英 · 生物多样性保护迁移 2',
          source: '生态学家正通过修复受损的河岸栖息地来守护生物多样性。',
          reference: 'Ecologists are safeguarding biodiversity by restoring damaged riverbank habitats.',
          keyPoints: [
            { label: 'restoring damaged riverbank habitats', patterns: ['restoring', 'habitat'] },
            { label: 'biodiversity', patterns: ['biodiversity'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-08 应用文写作 · 邀请信 (health_wellbeing, manual_node_id: 'senior_en_c34_i2')
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_08',
      sectionKey: 'applied_writing',
      topicKey: 'health_wellbeing',
      manual_node_id: 'senior_en_c34_i2',
      title: '邀请体育老师开展科学体态与课间微运动工作坊（2025湖北新高考模拟卷（三） 应用文）',
      stem_text: `假定你是校学生会健康部部长李华，近期发现不少高三同学因久坐备考出现含胸驼背与肩颈僵硬问题。请你给本校体育张老师（Mr. Zhang）写一封邮件，邀请他下周为同学们开展一次“科学体态与课间微运动”主题工作坊，内容包括：
1. 发出邀请及活动背景；
2. 建议的时间、地点与活动内容；
3. 表达期待与感谢。

注意：
1. 写作词数应为 80 个左右；
2. 请按如下格式作答。
Dear Mr. Zhang,
___________________________________________________________________________________
Yours,
Li Hua`,
      modelEssay: {
        tierLabel: '湖北新高考 14–15 分实战标杆范文（亲切得体 · 结构清晰）',
        en: 'Dear Mr. Zhang,\nI’m Li Hua from the Student Health Department. Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.\nWe propose holding the 45-minute session in the school gym at 16:30 next Wednesday. It would be wonderful if you could demonstrate simple neck-stretching routines and share practical tips on maintaining proper sitting posture during study.\nYour expert guidance will surely refresh both our bodies and minds. Looking forward to your early reply.\nYours,\nLi Hua',
        zh: '尊敬的张老师：\n我是学生会健康部的李华。近来不少高三同学因长时间伏案学习出现了颈部僵硬和含胸驼背问题，因此特写信邀请您下周主持一次“健康体态与课间微运动”工作坊。\n我们建议于下周三下午16:30在学校体育馆开展这场45分钟的活动。若您能现场示范简单的颈肩拉伸动作，并在学习期间保持正确坐姿方面分享实用建议，那就再好不过了。\n您的专业指导定能让同学们身心焕然一新。期待您的早日回复。\n谨上，\n李华'
      },
      sentences: [
        {
          id: 's03_08_s1',
          en: 'I’m Li Hua from the Student Health Department.',
          zh: '我是学生会健康部的李华。',
          highlightWords: []
        },
        {
          id: 's03_08_s2',
          en: 'Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.',
          zh: '近来不少高三同学因长时间伏案学习出现了颈部僵硬和含胸驼背问题，因此特写信邀请您下周主持一次“健康体态与课间微运动”工作坊。',
          highlightWords: ['stiff', 'posture']
        },
        {
          id: 's03_08_s3',
          en: 'We propose holding the 45-minute session in the school gym at 16:30 next Wednesday.',
          zh: '我们建议于下周三下午16:30在学校体育馆开展这场45分钟的活动。',
          highlightWords: ['propose', 'session']
        },
        {
          id: 's03_08_s4',
          en: 'It would be wonderful if you could demonstrate simple neck-stretching routines and share practical tips on maintaining proper sitting posture during study.',
          zh: '若您能现场示范简单的颈肩拉伸动作，并在学习期间保持正确坐姿方面分享实用建议，那就再好不过了。',
          highlightWords: ['demonstrate', 'routine', 'maintain']
        },
        {
          id: 's03_08_s5',
          en: 'Your expert guidance will surely refresh both our bodies and minds.',
          zh: '您的专业指导定能让同学们身心焕然一新。',
          highlightWords: ['guidance', 'refresh']
        },
        {
          id: 's03_08_s6',
          en: 'Looking forward to your early reply.',
          zh: '期待您的早日回复。',
          highlightWords: []
        }
      ],
      templateFramework: [
        {
          stage: '第一段 · 自我介绍 + 问题背景 + 邀请目的（25–30词）',
          formula: 'I’m [Name] from [Department]. Recently, many students have experienced [health issue] due to _____, so I’m writing to invite you to lead a workshop on _____ next week.',
          tip: '面向校内授课老师语气宜诚恳礼貌，用“问题现象 + 发出邀请”一句话交代背景与目的，紧凑不啰嗦。'
        },
        {
          stage: '第二段 · 建议时间地点 + 期望活动内容（40–45词）',
          formula: 'We propose holding the [duration] session in [venue] at [time]. It would be wonderful if you could demonstrate _____ and share practical tips on _____.',
          tip: '用 propose doing 提出时间地点建议（留有商量余地），用 It would be wonderful if you could... 委婉请求授课老师示范与分享，极富礼貌分寸感。'
        },
        {
          stage: '第三段 · 肯定活动价值 + 期待回复（15词）',
          formula: 'Your expert guidance will surely refresh both our bodies and minds. Looking forward to your early reply.',
          tip: '巧用健康主题金句 refresh both body and mind 点题升华，简洁收尾。'
        }
      ],
      writingAnalysis: {
        promptBreakdown: '本文体裁为校内活动邀请信，收信人为本校体育张老师（Mr. Zhang），语域应庄重而亲切。审题必须覆盖三大要点：① 点明学生伏案久坐致颈肩僵硬、体态不佳的背景并发出工作坊邀请；② 给出明确而可协商的时间（下周三16:30）、地点（学校体育馆）及两大核心环节（拉伸示范 + 坐姿建议）；③ 表达对授课老师到来的期待与谢意。总词数控制在 90 词左右为宜。',
        modelEssay: 'Dear Mr. Zhang,\nI’m Li Hua from the Student Health Department. Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.\nWe propose holding the 45-minute session in the school gym at 16:30 next Wednesday. It would be wonderful if you could demonstrate simple neck-stretching routines and share practical tips on maintaining proper sitting posture during study.\nYour expert guidance will surely refresh both our bodies and minds. Looking forward to your early reply.\nYours,\nLi Hua',
        modelTranslation: '尊敬的张老师：\n我是学生会健康部的李华。近来不少高三同学因长时间伏案学习出现了颈部僵硬和含胸驼背问题，因此特写信邀请您下周主持一次“健康体态与课间微运动”工作坊。\n我们建议于下周三下午16:30在学校体育馆开展这场45分钟的活动。若您能现场示范简单的颈肩拉伸动作，并在学习期间保持正确坐姿方面分享实用建议，那就再好不过了。\n您的专业指导定能让同学们身心焕然一新。期待您的早日回复。\n谨上，\n李华',
        highlights: [
          {
            unitId: 's03_08_hl1',
            kind: '背景引出句',
            title: '踩分亮点句 #1 · 症状+因果邀请衔接',
            sentence: 'Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.',
            translation: '近来不少高三同学因长时间伏案学习出现了颈部僵硬和含胸驼背问题，因此特写信邀请您下周主持一次“健康体态与课间微运动”工作坊。',
            analysis: '用 develop + stiff necks and rounded shoulders 地道表达“出现颈部僵硬与驼背”，比单纯说 have neck pain 更具画面感与地道性。'
          },
          {
            unitId: 's03_08_hl2',
            kind: '委婉请求句',
            title: '踩分亮点句 #2 · 虚拟语气礼貌提议',
            sentence: 'It would be wonderful if you could demonstrate simple neck-stretching routines and share practical tips on maintaining proper sitting posture during study.',
            translation: '若您能现场示范简单的颈肩拉伸动作，并在学习期间保持正确坐姿方面分享实用建议，那就再好不过了。',
            analysis: '采用 It would be wonderful if you could... 委婉请求体式，尊重老师的时间与专业度；demonstrate routines 与 maintaining proper posture 搭配精准。'
          },
          {
            unitId: 's03_08_hl3',
            kind: '点题收尾句',
            title: '踩分亮点句 #3 · 主题升华收束',
            sentence: 'Your expert guidance will surely refresh both our bodies and minds.',
            translation: '您的专业指导定能让同学们身心焕然一新。',
            analysis: '短小精悍，点明体育老师工作坊对高三学生身与心的双重积极意义，完美扣合健康生活主题。'
          }
        ]
      },
      vocabNetwork: [
        {
          word: 'stiff',
          phonetic: '/stɪf/',
          textbookRef: '人教版选择性必修二 Unit 5 P51',
          polysemyAndPos: 'adj. 僵硬的，酸痛的（stiff necks 脖子僵硬）；生硬拘谨的。',
          wordFamily: 'stiff (adj.) → stiffly (adv.) → stiffness (n. 僵硬)',
          confusable: { pairs: 'stiff（僵硬的） vs. staff（全体员工）', mnemonic: 'stiff 的 i 像一根硬邦邦直立的棍子（僵硬）。' },
          synonyms: 'rigid, tight, sore, inflexible',
          antonyms: 'flexible, relaxed, supple',
          collocations: 'a stiff neck / feel stiff after sitting'
        },
        {
          word: 'posture',
          phonetic: '/ˈpɒstʃə(r)/',
          textbookRef: '人教版选择性必修一 Unit 4 P39',
          polysemyAndPos: 'n. 姿势，体态（healthy posture；proper sitting posture）。',
          wordFamily: 'posture (n./v. 摆姿势)',
          confusable: { pairs: 'posture（身体姿势） vs. gesture（手势动作）', mnemonic: 'post-(站姿/位置)+ure → 身体站坐的体态姿势(posture)。' },
          synonyms: 'stance, bearing, carriage, position',
          antonyms: 'slouch, hunch',
          collocations: 'good posture / maintain proper posture'
        },
        {
          word: 'propose',
          phonetic: '/prəˈpəʊz/',
          textbookRef: '人教版必修二 Unit 1 P4',
          polysemyAndPos: 'v. 提议，建议（propose holding the session 建议举办场次；propose that sb. (should) do）。',
          wordFamily: 'propose (v.) → proposal (n. 提议，方案)',
          confusable: { pairs: 'propose（提议） vs. purpose（目的）', mnemonic: 'pro(向前摆出)+pose(方案) → 提出建议(propose)。' },
          synonyms: 'suggest, recommend, put forward',
          antonyms: 'oppose, reject, withdraw',
          collocations: 'propose doing / make a proposal'
        },
        {
          word: 'demonstrate',
          phonetic: '/ˈdemənstreɪt/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'v. 示范，演示（demonstrate neck-stretching routines）；证明。',
          wordFamily: 'demonstrate (v.) → demonstration (n. 示范，演示)',
          confusable: { pairs: 'demonstrate（示范演示） vs. decorate（装饰）', mnemonic: 'de+monstr(展示给看)+ate → 当场演示示范。' },
          synonyms: 'show, illustrate, model, display',
          antonyms: 'conceal, confuse',
          collocations: 'demonstrate a technique / live demonstration'
        },
        {
          word: 'routine',
          phonetic: '/ruːˈtiːn/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'n. 一套固定动作，日常作息（neck-stretching routines 颈部拉伸常规动作）；adj. 常规的。',
          wordFamily: 'routine (n./adj.) → routinely (adv. 例行地)',
          confusable: { pairs: 'routine（日常常规/一套动作） vs. route（路线）', mnemonic: '每天按同一条路线(route)走的常规习惯(routine)。' },
          synonyms: 'habit, exercise set, schedule, practice',
          antonyms: 'exception, improvisation',
          collocations: 'daily fitness routine / break the routine'
        },
        {
          word: 'maintain',
          phonetic: '/meɪnˈteɪn/',
          textbookRef: '人教版选择性必修二 Unit 3 P31',
          polysemyAndPos: 'v. 保持，维持（maintaining proper sitting posture）；保养，坚持认为。',
          wordFamily: 'maintain (v.) → maintenance (n. 保持；维修)',
          confusable: { pairs: 'maintain（维持保持） vs. obtain（获得）', mnemonic: 'main(用手握稳)+tain(拿住) → 稳稳维持住(maintain)。' },
          synonyms: 'keep, preserve, sustain, uphold',
          antonyms: 'abandon, neglect, lose',
          collocations: 'maintain posture / maintain mental balance'
        },
        {
          word: 'guidance',
          phonetic: '/ˈɡaɪdns/',
          textbookRef: '人教版必修一 Unit 5 P66',
          polysemyAndPos: 'n. 指导，引导（your expert guidance 您专业的指导）。',
          wordFamily: 'guide (v./n.) → guidance (n. 不可数名词)',
          confusable: { pairs: 'guidance（抽象指导） vs. guide（向导人/指南书）', mnemonic: 'guide 去 e 加 -ance → 抽象的“指导”(不可数)。' },
          synonyms: 'instruction, advice, direction, coaching',
          antonyms: 'neglect, misdirection',
          collocations: 'under one’s guidance / expert guidance'
        },
        {
          word: 'refresh',
          phonetic: '/rɪˈfreʃ/',
          textbookRef: '人教版选择性必修三 Unit 2 P20',
          polysemyAndPos: 'v. 使恢复精力，使焕然一新（refresh both our bodies and minds）。',
          wordFamily: 'fresh (adj.) → refresh (v.) → refreshing (adj. 令人神清气爽的) → refreshment (n.)',
          confusable: { pairs: 'refresh（提神焕新） vs. reflect（反思/反映）', mnemonic: 're-(重新)+fresh(新鲜) → 重新充满新鲜活力。' },
          synonyms: 'rejuvenate, revitalize, energize, renew',
          antonyms: 'exhaust, drain, weary',
          collocations: 'refresh body and mind / feel refreshed'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_08_syn1',
          sentence: 'Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.',
          zh: '近来不少高三同学因长时间伏案学习出现了颈部僵硬和含胸驼背问题，因此特写信邀请您下周主持一次“健康体态与课间微运动”工作坊。',
          segments: [
            { text: 'Recently,', role: 'modifier', label: '时间副词（触发现在完成时）' },
            { text: 'many senior students have developed stiff necks and rounded shoulders', role: 'trunk', label: '分句1主干：主语+现在完成时谓语+并列宾语' },
            { text: 'from long hours of sitting,', role: 'modifier', label: '原因介词短语（由于长时间静坐）' },
            { text: 'so I’m writing to invite you to lead a workshop on healthy posture and short break exercises next week.', role: 'trunk', label: 'so 引出结果分句（invite sb. to do 邀请意图）' }
          ],
          trunkSummary: 'Students have developed stiff necks, so I’m writing to invite you to lead a workshop.',
          modifierSummary: '用 so 连接“健康痛点”与“发出邀请”两大核心信息，一气呵成，避免两句各自平淡。',
          gaokaoGrammarPoint: '【应用文写译必背】develop + 身体症状表示“逐渐出现某种不适”；from + 动名词 sitting 表诱因。',
          miniDrill: {
            prompt: '应用文仿写微练：Many classmates suffer from tired eyes, so I’m writing to invite you ____ (give) a talk on eye care.',
            answer: 'to give',
            tip: 'invite sb. to do sth. 固定接不定式 to give。'
          }
        },
        {
          id: 's03_08_syn2',
          sentence: 'It would be wonderful if you could demonstrate simple neck-stretching routines and share practical tips on maintaining proper sitting posture during study.',
          zh: '若您能现场示范简单的颈肩拉伸动作，并在学习期间保持正确坐姿方面分享实用建议，那就再好不过了。',
          segments: [
            { text: 'It would be wonderful', role: 'trunk', label: '主句：礼貌虚拟评价句型' },
            { text: 'if you could demonstrate simple neck-stretching routines and share practical tips', role: 'modifier', label: 'if 礼貌条件从句（含并列谓语动词）' },
            { text: 'on maintaining proper sitting posture during study.', role: 'modifier', label: '介词短语作后置定语修饰 tips' }
          ],
          trunkSummary: 'It would be wonderful if you could demonstrate routines and share tips.',
          modifierSummary: '比“You should demonstrate...”礼貌得多，对师长使用虚拟情态动词 could 体现极佳的交际得体性。',
          gaokaoGrammarPoint: '【语法填空+应用文双考点】介词 on 后接动名词 maintaining；复合形容词 neck-stretching（名词+现在分词）作前置定语。',
          miniDrill: {
            prompt: '微练：Thank you for sharing practical advice on ____ (keep) a healthy daily routine.',
            answer: 'keeping',
            tip: '介词 on 后需接动名词 keeping。'
          }
        }
      ],
      questionAnalyses: [
        {
          qNo: '写作要点1',
          score: 5,
          typeTag: '审题立意 · 背景与邀请目的',
          stem: '邀请本校体育张老师开展工作坊的背景与意图',
          answer: '结合高三久坐导致肩颈僵硬、驼背现象，诚挚发出下周主持“科学体态与课间微运动”工作坊的邀请。',
          evidenceQuote: 'Recently, many senior students have developed stiff necks and rounded shoulders from long hours of sitting, so I’m writing to invite you to lead a workshop...',
          paraphraseMap: '久坐含胸驼背与肩颈僵硬 ⇄ stiff necks and rounded shoulders from long hours of sitting',
          distractors: '注意保持对体育老师 Mr. Zhang 的尊重与校园师生礼貌语域。',
          analysis: '开篇开门见山交代学生会健康部身份，紧接着用现在完成时描述近期学生体态问题，自然引出邀请目的，紧凑清晰。'
        },
        {
          qNo: '写作要点2',
          score: 6,
          typeTag: '内容拓展 · 时空与活动建议',
          stem: '建议的时间、地点与工作坊核心内容',
          answer: '提议下周三下午16:30在学校体育馆举行45分钟活动，包含拉伸示范与学习坐姿指导两大实用板块。',
          evidenceQuote: 'We propose holding the 45-minute session in the school gym at 16:30 next Wednesday. It would be wonderful if you could demonstrate...',
          paraphraseMap: '建议时间地点与活动内容 ⇄ propose holding... + It would be wonderful if you could demonstrate... and share...',
          distractors: '避免命令口吻（如 You must come at 16:30），应使用 propose 与虚拟语气礼貌协商。',
          analysis: '用“propose doing”给出具体而可协商的时间地点，用“demonstrate routines + share practical tips”细化工作坊内容，充实且接地气。'
        },
        {
          qNo: '写作要点3',
          score: 4,
          typeTag: '交际结尾 · 期待与字数控制',
          stem: '表达期待、礼貌落款与词数把控（约80词）',
          answer: '高度肯定老师指导的价值，礼貌期盼早日回复，全篇约92词，精准落在高考高分黄金区间。',
          evidenceQuote: 'Your expert guidance will surely refresh both our bodies and minds. Looking forward to your early reply.',
          paraphraseMap: '表达期待与感谢 ⇄ refresh both our bodies and minds + Looking forward to your early reply',
          distractors: '切忌堆砌空洞套话拉长到140词以上，保持85–105词干净利落最易拿第五档。',
          analysis: '结尾既点赞老师的专业价值，又以标准书信结尾礼貌收束，整体语篇连贯自然。'
        }
      ],
      questions: [],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 应用文健康主题迁移 1',
          source: '适当进行课间拉伸练习，有助于同学们养成均衡健康的生活方式。',
          reference: 'Doing proper break-time stretching exercises helps students cultivate a balanced and healthy lifestyle.',
          keyPoints: [
            { label: 'cultivate a balanced and healthy lifestyle', patterns: ['balanced', 'healthy lifestyle'] }
          ]
        },
        {
          directionLabel: '汉译英 · 应用文健康主题迁移 2',
          source: '体育老师的示范不仅能缓解学习压力，也能让同学们身心焕然一新。',
          reference: 'The PE teacher’s demonstration not only relieves study pressure, but also refreshes both body and mind.',
          keyPoints: [
            { label: 'relieves study pressure', patterns: ['relieve'] },
            { label: 'refreshes both body and mind', patterns: ['refresh', 'body and mind'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 03-09 读后续写 · 志愿温情 (charity_community)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s03_09',
      sectionKey: 'continuation_writing',
      topicKey: 'charity_community',
      title: '雪夜车站的提琴盒寻找记（2025湖北新高考模拟卷（三） 读后续写）',
      stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

A sudden January snowstorm swept across the city just as evening rush hour began, turning the square outside Hankou Railway Station into a swirl of icy wind and hurrying passengers. Inside the brightly lit volunteer service booth, seventeen-year-old Lin Yue and two classmates from her high school’s Youth Volunteer Club were busy handing out paper cups of hot ginger tea to delayed travelers.

Among the crowd stood Mr. Carter, an elderly retired music teacher visiting Wuhan to attend a former student’s chamber concert. Wrapped in a worn wool scarf, he carried a small canvas backpack and a dark-brown leather violin case that looked almost as old as he was. When a little boy slipped on melted snow near the platform entrance, Mr. Carter instantly set down his luggage by a metal bench, rushed forward to steady the crying child, and helped carry the child’s heavy suitcase back to the boy’s anxious mother.

By the time Mr. Carter returned to the service booth to warm his stiff fingers with a cup of tea, his face suddenly turned pale. He looked down at his side—only the canvas backpack remained. The violin case, left beside the bench outside Gate 3, was gone. That violin was not merely an expensive instrument; his late wife had bought it for him thirty years ago, and he was scheduled to play a short duet on it at tomorrow’s reunion.

Seeing the old man nearly breathless with panic, Lin Yue quickly reassured him and promised to help search before his boarding call in forty minutes. Together, they hurried back toward Gate 3 through the thickening crowd, scanning every bench, luggage rack, and ticket gate. Half an hour passed in freezing silence. Several commuters shook their heads when asked, and snow kept piling against the glass doors.

注意：
1. 续写词数应为 150 个左右；
2. 请按如下格式在相应位置作答。

Paragraph 1:
Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been. ___________________________________________________________________________________

Paragraph 2:
Just as hope began to fade, a teenager in a bright red volunteer vest hurried toward us. ___________________________________________________________________________________`,
      modelEssay: {
        tierLabel: '湖北新高考 23–25 分实战标杆范文（细节精准照应 · 情感层层递进）',
        en: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been. “It must have been picked up by mistake,” he murmured, his shoulders drooping under the heavy coat. Seeing tears well up in his eyes, I gently steadied his arm and urged him not to give up. Remembering how station staff handle misplaced bags, I dashed to the nearest loudspeaker desk and asked the announcer to broadcast a brief notice describing the dark-brown leather case. Meanwhile, I texted my two club teammates at the service booth, asking them to keep an eye on every incoming passenger.\n\nJust as hope began to fade, a teenager in a bright red volunteer vest hurried toward us. It was my classmate Zhou Ming, holding a familiar dark-brown case carefully against his chest! Catching his breath, he explained that a mother whose son Mr. Carter had helped earlier noticed the forgotten case by the bench and brought it to our tea booth for safekeeping before boarding her train. Opening the latches, Mr. Carter touched the smooth wooden violin, tears of relief streaming down his wrinkled cheeks. Before his train arrived, he raised the bow softly and played a warm, gentle melody, turning the snowy station into a hall of quiet gratitude.',
        zh: '寒风中双手微微颤抖，卡特先生凝望着曾放着小提琴的空长椅。“一定是被人误拿了，”他低声喃喃，肩膀在厚重的大衣下垮了下来。见他眼眶涌上泪光，我轻柔地扶住他的手臂，劝慰他切勿放弃。想起车站工作人员平时处理遗失行李的办法，我飞奔至最近的广播台，请播音员播报一则寻物启事，详细描述那只深棕色皮质琴盒。与此同时，我给服务亭里的两位社团同伴发去信息，请他们留意每一名路过的旅客。\n\n就在希望渐渐消逝之际，一位身穿鲜红志愿者马甲的少年朝我们快步奔来。正是我的同班同学周明，他正把那只熟悉的深棕色琴盒小心翼翼地抱在胸前！他一边喘着气一边解释，原来早些时候受卡特先生搀扶过孩子的母亲发现了长椅旁的遗失琴盒，上车前特意送到了我们的热茶亭妥善保管。打开金属搭扣，卡特先生轻抚光滑的木质琴身，宽慰的泪水顺着布满皱纹的脸颊滑落。在列车进站前，他轻轻扬起琴弓拉响一段温暖柔和的旋律，让风雪中的车站瞬间化作满溢无声感恩的音乐厅。'
      },
      sentences: [
        {
          id: 's03_09_s1',
          en: 'Inside the brightly lit volunteer service booth, seventeen-year-old Lin Yue and two classmates from her high school’s Youth Volunteer Club were busy handing out paper cups of hot ginger tea to delayed travelers.',
          zh: '在灯光明亮的志愿服务亭内，十七岁的林浩宇同学林岳和青年志愿者社团的两位同班同学正忙着向滞留旅客递上一杯杯热姜茶。',
          highlightWords: ['ginger tea', 'delayed']
        },
        {
          id: 's03_09_s2',
          en: 'That violin was not merely an expensive instrument; his late wife had bought it for him thirty years ago, and he was scheduled to play a short duet on it at tomorrow’s reunion.',
          zh: '那把小提琴绝不仅仅是一件昂贵的乐器；它是他已故的妻子三十年前买给他的，而且他原定明天在重聚音乐会上用它演奏一首二重奏。',
          highlightWords: ['merely', 'reunion']
        },
        {
          id: 's03_09_s3',
          en: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been.',
          zh: '寒风中双手微微颤抖，卡特先生凝望着曾放着小提琴的空长椅。',
          highlightWords: ['tremble']
        },
        {
          id: 's03_09_s4',
          en: 'Seeing tears well up in his eyes, I gently steadied his arm and urged him not to give up.',
          zh: '见他眼眶涌上泪光，我轻柔地扶住他的手臂，劝慰他切勿放弃。',
          highlightWords: ['well up', 'steady']
        },
        {
          id: 's03_09_s5',
          en: 'Remembering how station staff handle misplaced bags, I dashed to the nearest loudspeaker desk and asked the announcer to broadcast a brief notice describing the dark-brown leather case.',
          zh: '想起车站工作人员平时处理遗失行李的办法，我飞奔至最近的广播台，请播音员播报一则寻物启事，详细描述那只深棕色皮质琴盒。',
          highlightWords: ['misplaced', 'broadcast']
        },
        {
          id: 's03_09_s6',
          en: 'Catching his breath, he explained that a mother whose son Mr. Carter had helped earlier noticed the forgotten case by the bench and brought it to our tea booth for safekeeping before boarding her train.',
          zh: '他一边喘着气一边解释，原来早些时候受卡特先生搀扶过孩子的母亲发现了长椅旁的遗失琴盒，上车前特意送到了我们的热茶亭妥善保管。',
          highlightWords: ['safekeeping']
        },
        {
          id: 's03_09_s7',
          en: 'Opening the latches, Mr. Carter touched the smooth wooden violin, tears of relief streaming down his wrinkled cheeks.',
          zh: '打开金属搭扣，卡特先生轻抚光滑的木质琴身，宽慰的泪水顺着布满皱纹的脸颊滑落。',
          highlightWords: ['latch', 'relief']
        },
        {
          id: 's03_09_s8',
          en: 'Before his train arrived, he raised the bow softly and played a warm, gentle melody, turning the snowy station into a hall of quiet gratitude.',
          zh: '在列车进站前，他轻轻扬起琴弓拉响一段温暖柔和的旋律，让风雪中的车站瞬间化作满溢无声感恩的音乐厅。',
          highlightWords: ['melody', 'gratitude']
        }
      ],
      templateFramework: [
        {
          stage: 'Paragraph 1 · 承接绝望神态 + 展开多元搜寻行动（75词左右）',
          formula: 'Hands trembling..., Mr. Carter stared at... Seeing tears well up in his eyes, I steadied his arm and urged... Remembering..., I dashed to [action 1] and asked... Meanwhile, I texted [action 2]...',
          tip: '切忌空洞喊口号！必须紧扣前文伏笔“two classmates at the volunteer service booth”和车站广播展开具体行动链，同时为第二段同学奔来送琴做好自然铺垫。'
        },
        {
          stage: 'Paragraph 2 · 失而复得揭晓 + 伏笔闭环 + 温情演奏升华（75词左右）',
          formula: 'Just as hope began to fade, a teenager in a bright red volunteer vest hurried toward us. It was [classmate], holding... He explained that [the mother he helped earlier] brought it to... Opening..., Mr. Carter touched... Before leaving, he played a gentle melody, turning the snowy station into...',
          tip: '神来之笔在于收回前面“帮助摔倒小男孩及其母亲”的善意伏笔（善意闭环），并用现场拉琴表达谢意收束，画面感极强！'
        }
      ],
      writingAnalysis: {
        promptBreakdown: '【读后续写伏笔与人物关系梳理】\n1. 核心物象：dark-brown leather violin case（已故妻子三十年前所赠，明日重聚演奏用）。\n2. 关键伏笔（三大闭环锚点）：① 开篇服务亭里有“two classmates”留在原地发姜茶；② 前文卡特先生因急着搀扶滑倒的“little boy”并帮“anxious mother”提行李才把琴盒留在3号门长椅旁；③ 距发车仅剩不到十分钟。\n3. 段落衔接设计：\n- 第一段顺承卡特先生颤抖绝望的神情，通过“安慰+车站广播寻物+短信联系亭内队友”形成合理求援动作链；\n- 第二段以“身穿鲜红志愿者马甲的少年”揭示正是热茶亭同伴周明，解释恰是此前受助的男孩母亲拾得琴盒并送回服务亭，完成“善意循环”的高分闭环，最后以风雪车站的一曲琴声温暖结尾。',
        modelEssay: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been. “It must have been picked up by mistake,” he murmured, his shoulders drooping under the heavy coat. Seeing tears well up in his eyes, I gently steadied his arm and urged him not to give up. Remembering how station staff handle misplaced bags, I dashed to the nearest loudspeaker desk and asked the announcer to broadcast a brief notice describing the dark-brown leather case. Meanwhile, I texted my two club teammates at the service booth, asking them to keep an eye on every incoming passenger.\n\nJust as hope began to fade, a teenager in a bright red volunteer vest hurried toward us. It was my classmate Zhou Ming, holding a familiar dark-brown case carefully against his chest! Catching his breath, he explained that a mother whose son Mr. Carter had helped earlier noticed the forgotten case by the bench and brought it to our tea booth for safekeeping before boarding her train. Opening the latches, Mr. Carter touched the smooth wooden violin, tears of relief streaming down his wrinkled cheeks. Before his train arrived, he raised the bow softly and played a warm, gentle melody, turning the snowy station into a hall of quiet gratitude.',
        modelTranslation: '寒风中双手微微颤抖，卡特先生凝望着曾放着小提琴的空长椅。“一定是被人误拿了，”他低声喃喃，肩膀在厚重的大衣下垮了下来。见他眼眶涌上泪光，我轻柔地扶住他的手臂，劝慰他切勿放弃。想起车站工作人员平时处理遗失行李的办法，我飞奔至最近的广播台，请播音员播报一则寻物启事，详细描述那只深棕色皮质琴盒。与此同时，我给服务亭里的两位社团同伴发去信息，请他们留意每一名路过的旅客。\n\n就在希望渐渐消逝之际，一位身穿鲜红志愿者马甲的少年朝我们快步奔来。正是我的同班同学周明，他正把那只熟悉的深棕色琴盒小心翼翼地抱在胸前！他一边喘着气一边解释，原来早些时候受卡特先生搀扶过孩子的母亲发现了长椅旁的遗失琴盒，上车前特意送到了我们的热茶亭妥善保管。打开金属搭扣，卡特先生轻抚光滑的木质琴身，宽慰的泪水顺着布满皱纹的脸颊滑落。在列车进站前，他轻轻扬起琴弓拉响一段温暖柔和的旋律，让风雪中的车站瞬间化作满溢无声感恩的音乐厅。',
        continuationLogic: {
          para1Lead: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been.',
          para1Flow: '情绪低落神态（murmured, shoulders drooping, tears well up）→ 主人公安慰扶持（steadied his arm）→ 采取务实行动（广播台播报寻物启事 + 短信联系热茶亭内的同伴），自然引出第二段穿红马甲同伴的出现。',
          para2Lead: 'Just as hope began to fade, a teenager in a bright red volunteer vest hurried toward us.',
          para2Flow: '认出同伴抱着深棕色琴盒 → 揭示琴盒由先前受卡特先生帮助的男孩母亲送回服务亭（完美回收前文善举伏笔）→ 开盒落泪释然 → 临别演奏一曲温暖琴声升华“善意回响”。'
        },
        highlights: [
          {
            unitId: 's03_09_hl1',
            kind: '神态动作描写',
            title: '踩分亮点句 #1 · 情绪克制与肢体安抚',
            sentence: 'Seeing tears well up in his eyes, I gently steadied his arm and urged him not to give up.',
            translation: '见他眼眶涌上泪光，我轻柔地扶住他的手臂，劝慰他切勿放弃。',
            analysis: 'well up 精确刻画泪水盈眶的动态，steadied his arm 将“安慰”化为具体手部动作，避免空洞的 I comforted him。'
          },
          {
            unitId: 's03_09_hl2',
            kind: '伏笔闭环句',
            title: '踩分亮点句 #2 · 善意循环逻辑交代',
            sentence: 'Catching his breath, he explained that a mother whose son Mr. Carter had helped earlier noticed the forgotten case by the bench and brought it to our tea booth for safekeeping before boarding her train.',
            translation: '他一边喘着气一边解释，原来早些时候受卡特先生搀扶过孩子的母亲发现了长椅旁的遗失琴盒，上车前特意送到了我们的热茶亭妥善保管。',
            analysis: '用 whose 定语从句简洁回收前文“扶助小男孩与母亲”的情节伏笔，体现读后续写“草蛇灰线、伏脉千里”的极高叙事技巧。'
          },
          {
            unitId: 's03_09_hl3',
            kind: '意境升华句',
            title: '踩分亮点句 #3 · 独立主格 + 琴声升华',
            sentence: 'Opening the latches, Mr. Carter touched the smooth wooden violin, tears of relief streaming down his wrinkled cheeks.',
            translation: '打开金属搭扣，卡特先生轻抚光滑的木质琴身，宽慰的泪水顺着布满皱纹的脸颊滑落。',
            analysis: '“tears of relief streaming down...” 独立主格结构精准呼应人物年迈身份与如释重负的心境，堪称考场满分定格画面。'
          }
        ]
      },
      vocabNetwork: [
        {
          word: 'tremble',
          phonetic: '/ˈtrembl/',
          textbookRef: '人教版必修三 Unit 5 P56',
          polysemyAndPos: 'v. 颤抖，哆嗦（hands trembling in the freezing wind 寒风中颤抖的手）。',
          wordFamily: 'tremble (v./n.) → trembling (adj. 颤抖的)',
          confusable: { pairs: 'tremble（因冷/害怕/激动发抖） vs. trouble（麻烦）', mnemonic: 'tr-emb-le 身体像树枝在风中颤抖(tremble)。' },
          synonyms: 'shake, shiver, quiver, shudder',
          antonyms: 'steady, stabilize, calm',
          collocations: 'hands trembling with cold / tremble with excitement'
        },
        {
          word: 'droop',
          phonetic: '/druːp/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'v. 低垂，垮下（shoulders drooping under the coat 失落地垂下肩膀）。',
          wordFamily: 'droop (v./n.) → drooping (adj. 低垂萎靡的)',
          confusable: { pairs: 'droop（沮丧垂下/花朵打蔫） vs. drop（掉落）', mnemonic: 'oo 像两只耷拉下来的眼睛/肩膀(droop)。' },
          synonyms: 'slump, sag, sink, hang down',
          antonyms: 'straighten, rise, perk up',
          collocations: 'shoulders droop / drooping eyelids'
        },
        {
          word: 'steady',
          phonetic: '/ˈstedi/',
          textbookRef: '人教版必修二 Unit 3 P30',
          polysemyAndPos: 'v. 【熟词生义】扶稳，稳住（steadied his arm 扶稳他的手臂）；adj. 稳固的，稳定的。',
          wordFamily: 'steady (adj./v.) → steadily (adv. 稳步地) → steadiness (n.)',
          confusable: { pairs: 'steady（稳定的/扶稳） vs. study（学习）', mnemonic: 'ea 站稳脚跟不动摇=稳稳扶住(steady)。' },
          synonyms: 'support, stabilize, hold firm, balance',
          antonyms: 'shake, wobble, loosen',
          collocations: 'steady one’s arm / make steady progress'
        },
        {
          word: 'misplaced',
          phonetic: '/ˌmɪsˈpleɪst/',
          textbookRef: '人教版选择性必修二 Unit 5 P54',
          polysemyAndPos: 'adj. 放错地方的，暂时遗失的（misplaced bags）。',
          wordFamily: 'place (v.) → misplace (v. 放错地方找不到) → misplaced (adj.)',
          confusable: { pairs: 'misplaced（误放遗失的） vs. replaced（被替换的）', mnemonic: 'mis-(错)+place(放置) → 放错位置一时找不到。' },
          synonyms: 'lost, missing, left behind',
          antonyms: 'found, recovered, secure',
          collocations: 'misplaced luggage / misplaced trust'
        },
        {
          word: 'broadcast',
          phonetic: '/ˈbrɔːdkɑːst/',
          textbookRef: '人教版必修三 Unit 4 P42',
          polysemyAndPos: 'v. 广播，播报（broadcast a brief notice；过去式/分词同形 broadcast）；n. 广播节目。',
          wordFamily: 'broad (宽广) + cast (投撒) → broadcast (v./n.) → broadcaster (n.)',
          confusable: { pairs: 'broadcast（广播/播报） vs. forecast（天气预报）', mnemonic: 'broad(广域)+cast(撒出信号) → 广播(broadcast)；fore(提前)+cast → 预报(forecast)。' },
          synonyms: 'announce, air, transmit, relay',
          antonyms: 'suppress, silence, withhold',
          collocations: 'broadcast a notice / live broadcast'
        },
        {
          word: 'relief',
          phonetic: '/rɪˈliːf/',
          textbookRef: '人教版必修二 Unit 2 P19',
          polysemyAndPos: 'n. 如释重负，宽慰（tears of relief 宽慰的泪水；to one’s great relief）。',
          wordFamily: 'relieve (v. 缓解/宽慰) → relieved (adj. 放心的) → relief (n.)',
          confusable: { pairs: 'relief（名词宽慰） vs. relieve（动词缓解）', mnemonic: '名 f 动 v：名词 relief，动词 relieve（与 belief/believe 同理）。' },
          synonyms: 'comfort, ease, reassurance, solace',
          antonyms: 'anxiety, panic, distress',
          collocations: 'sigh with relief / tears of relief'
        },
        {
          word: 'gratitude',
          phonetic: '/ˈɡrætɪtjuːd/',
          textbookRef: '人教版必修三 Unit 1 P6',
          polysemyAndPos: 'n. 感激之情，感恩（a hall of quiet gratitude）。',
          wordFamily: 'grateful (adj. 感激的 be grateful to sb.) → gratefully (adv.) → gratitude (n.)',
          confusable: { pairs: 'gratitude（感激） vs. attitude（态度）', mnemonic: 'grat(令人愉悦的恩惠)+itude → 感恩之情(gratitude)。' },
          synonyms: 'thankfulness, appreciation, indebtedness',
          antonyms: 'ingratitude, indifference, resentment',
          collocations: 'express heartfelt gratitude / owe a debt of gratitude'
        },
        {
          word: 'wrinkled',
          phonetic: '/ˈrɪŋkld/',
          textbookRef: '人教版选择性必修四 Unit 1 P6',
          polysemyAndPos: 'adj. 布满皱纹的（wrinkled cheeks）；起皱的（wrinkled shirt）。',
          wordFamily: 'wrinkle (n. 皱纹 v. 起皱) → wrinkled (adj.)',
          confusable: { pairs: 'wrinkled（有皱纹的） vs. twinkled（闪烁的）', mnemonic: 'wr-像卷曲纹路(wrinkle 皱纹)；tw-像星星一闪一闪(twinkle)。' },
          synonyms: 'lined, creased, weathered, aged',
          antonyms: 'smooth, unlined, youthful',
          collocations: 'wrinkled face / smooth out wrinkles'
        }
      ],
      syntaxDissections: [
        {
          id: 's03_09_syn1',
          sentence: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been.',
          zh: '寒风中双手微微颤抖，卡特先生凝望着曾放着小提琴的空长椅。',
          segments: [
            { text: 'Hands trembling in the freezing wind,', role: 'modifier', label: '独立主格结构（名词+现在分词）作伴随状语' },
            { text: 'Mr. Carter stared at the empty bench', role: 'trunk', label: '主干：主语+谓语+宾语' },
            { text: 'where his violin had been.', role: 'modifier', label: 'where 引导的定语从句修饰 bench（过去完成时）' }
          ],
          trunkSummary: 'Mr. Carter stared at the empty bench.',
          modifierSummary: '句首独立主格 Hands trembling 立刻立住老人失落惊惶的肢体细节，where 定语从句精准回指失物现场。',
          gaokaoGrammarPoint: '【读后续写高分句型】“名词 + V-ing”独立主格刻画手部细微颤抖；定语从句用过去完成时 had been 标明此前状态。',
          miniDrill: {
            prompt: '读后续写微练：Her heart ____ (beat) fast, Lin Yue hurried toward Gate 3.',
            answer: 'beating',
            tip: '独立主格中 Her heart 与 beat 为主动关系，填现在分词 beating。'
          }
        },
        {
          id: 's03_09_syn2',
          sentence: 'Opening the latches, Mr. Carter touched the smooth wooden violin, tears of relief streaming down his wrinkled cheeks.',
          zh: '打开金属搭扣，卡特先生轻抚光滑的木质琴身，宽慰的泪水顺着布满皱纹的脸颊滑落。',
          segments: [
            { text: 'Opening the latches,', role: 'modifier', label: '现在分词短语作时间状语（一打开搭扣）' },
            { text: 'Mr. Carter touched the smooth wooden violin,', role: 'trunk', label: '主干：主语+谓语+宾语' },
            { text: 'tears of relief streaming down his wrinkled cheeks.', role: 'modifier', label: '独立主格结构（名词+现在分词）描写落泪神态' }
          ],
          trunkSummary: 'Mr. Carter touched the smooth wooden violin.',
          modifierSummary: '前有连贯开盒动作，中间实抚琴身，后有独立主格定格眼泪滑落，形成极佳的“动作—触觉—情绪”三连画卷。',
          gaokaoGrammarPoint: '【读后续写高频】tears of + 情绪名词 + streaming down + 脸颊，比单纯写 cried 更富有画面张力。',
          miniDrill: {
            prompt: '句型仿写微练：Hearing the good news, the traveler smiled, tears of joy ____ (well) up in his eyes.',
            answer: 'welling',
            tip: 'tears of joy 与 well up 为主动关系，独立主格填现在分词 welling。'
          }
        }
      ],
      questionAnalyses: [
        {
          qNo: '续写段落1',
          score: 12.5,
          typeTag: '首句衔接 · 行动展开与转机铺垫',
          stem: 'Hands trembling in the freezing wind, Mr. Carter stared at the empty bench where his violin had been.',
          answer: '由寒冷颤抖与泪光切入，主人公稳住老人并立刻求助车站广播+联系服务亭内同伴，为第二段同伴携琴出现搭建必然通道。',
          evidenceQuote: 'Lin Yue and two classmates from her high school’s Youth Volunteer Club were busy handing out paper cups of hot ginger tea...',
          paraphraseMap: '利用前文“two classmates at the service booth”构建救援协作链',
          distractors: '切忌不合逻辑地让小偷主动当面归还，或让老人自己冲上列车放弃小提琴。',
          analysis: '第一段重在“绝望情绪托底 + 务实求援动作”，既凸显寒冷紧迫的时间压力，又通过联系服务亭队友为第二段埋好合理桥梁。'
        },
        {
          qNo: '续写段落2',
          score: 12.5,
          typeTag: '伏笔闭环 · 情感升华与意境收束',
          stem: 'Just as hope began to fade, a teenager in a bright red volunteer vest hurried toward us.',
          answer: '同学周明抱着琴盒赶来，道出原委——先前受助孩童的母亲发现遗失琴盒并交予服务亭保管；老人落泪抚琴并拉响一曲温柔旋律，升华“点滴善举汇聚社区温暖”主题。',
          evidenceQuote: 'helped carry the child’s heavy suitcase back to the boy’s anxious mother... he was scheduled to play a short duet on it',
          paraphraseMap: '善意回报闭环（帮助母亲→母亲送回琴盒）+ 琴声感恩（duet/melody）',
          distractors: '避免草草拿回琴盒直接说“Thank you, goodbye”，应回扣小提琴的音乐属性用现场演奏完成主题升华。',
          analysis: '第二段完美收回“救助母子”与“小提琴重聚意义”两大前文伏笔，以雪夜车站的琴声定格温情，达第五档高分水准。'
        }
      ],
      questions: [],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 社区温情与志愿公益迁移 1',
          source: '青年志愿者们通过日常点滴善举向疲惫的旅客传递温暖。',
          reference: 'Youth volunteers pass on warmth to weary travelers through everyday acts of kindness.',
          keyPoints: [
            { label: 'pass on warmth through everyday acts', patterns: ['pass on warmth', 'everyday acts'] }
          ]
        },
        {
          directionLabel: '汉译英 · 社区温情与志愿公益迁移 2',
          source: '善意的传递让冰冷车站里的陌生人成为彼此关照的邻里。',
          reference: 'Passing on kindness turns strangers in a freezing station into caring neighbors.',
          keyPoints: [
            { label: 'turn strangers into caring neighbors', patterns: ['strangers', 'neighbors'] }
          ]
        }
      ]
    }
  ]
};

const SET_04 = {
  paper_year: '2025',
  paper_region: '湖北新高考模拟卷（四）',
  source_file_name: '2025年湖北新高考英语模拟卷（四）.docx',
  passages: [
    // =========================================================================
    // 04-01 阅读理解 A 篇 · 应用文 (space_science)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_01',
      sectionKey: 'reading_a',
      topicKey: 'space_science',
      title: '秋季公众天文观测四大挑战赛（2025湖北新高考模拟卷（四） 阅读A篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

SkyWatch Autumn: Four Citizen Astronomy Challenges

You do not need a backyard observatory or an expensive telescope to contribute to real space science. Every October, the SkyWatch Citizen Network invites students and amateur stargazers nationwide to join four practical night-sky challenges.

1. Lunar Terminator Shadow Sketch
Equipment: Any 7×35 or 10×50 binoculars, pencil, and sketchpad.
Target: During the first-quarter moon (Oct 10–14), shadows stretch dramatically across craters along the day-night boundary. Pick two major craters near the center, draw their sunlit rims, and upload a photo of your sketch with the exact observation time. Professional lunar mappers use student drawings to verify shadow-angle models.

2. City-Glow Star Count
Equipment: Naked eyes only (no binoculars or phone zoom).
Target: Step outside at 21:00 on a clear night, let your eyes adjust to darkness for ten minutes, and count how many faint stars remain visible inside the constellation Orion. Submit your number and zip code via the SkyWatch web form. Ecologists and astronomers combine these tallies to update the national light-pollution atlas.

3. Tracking Jupiter’s Four Bright Moons
Equipment: Standard binoculars resting on a steady fence or tripod.
Target: On three consecutive clear evenings, sketch the tiny star-like dots lined up beside bright Jupiter. Label which side each moon sits on. Comparing consecutive nights shows how rapidly Io and Europa orbit the giant planet—just as Galileo observed over four centuries ago.

4. Orionid Meteor Time Log
Equipment: Lawn chair, warm blanket, and a stopwatch or voice recorder.
Target: Between Oct 20 and Oct 22 after midnight, lie facing east and record the exact second each shooting star crosses the sky, along with its color and direction. Your timestamps help researchers match bright fireballs with automated all-sky cameras.

Participation Guidelines:
• Registration is free; all data sheets must be uploaded by November 3.
• Use only a dim red flashlight when writing notes so your night vision stays sharp.
• Participants completing at least two challenges receive a digital Citizen Astronomer Certificate verified by the Provincial Science Museum.

21. Which challenge requires no optical equipment at all?
A. Lunar Terminator Shadow Sketch.
B. City-Glow Star Count.
C. Tracking Jupiter’s Four Bright Moons.
D. Orionid Meteor Time Log.

22. Why do organizers ask participants to record Jupiter’s moons on three nights in a row?
A. To measure how fast the moons travel around Jupiter.
B. To help lunar mappers verify crater shadow models.
C. To replace automated all-sky meteor cameras.
D. To calculate the exact age of Galileo’s telescope.

23. What should observers do to qualify for a Citizen Astronomer Certificate?
A. Pay a registration fee before October 10.
B. Brighten their notes with a white phone screen.
C. Finish and submit at least two challenges by November 3.
D. Own a tripod telescope provided by the Science Museum.`,
      sentences: [
        {
          id: 's04_01_s1',
          en: 'You do not need a backyard observatory or an expensive telescope to contribute to real space science.',
          zh: '你无需后院天文台或昂贵望远镜，也能为真正的太空科学贡献力量。',
          highlightWords: ['observatory', 'telescope']
        },
        {
          id: 's04_01_s2',
          en: 'Every October, the SkyWatch Citizen Network invites students and amateur stargazers nationwide to join four practical night-sky challenges.',
          zh: '每年十月，“观天公民网络”都会邀请全国各地的学生和业余观星爱好者参与四项实用夜空观测挑战。',
          highlightWords: ['amateur']
        },
        {
          id: 's04_01_s3',
          en: 'During the first-quarter moon (Oct 10–14), shadows stretch dramatically across craters along the day-night boundary.',
          zh: '在上弦月期间（10月10日至14日），阴影会戏剧性地拉长投射在晨昏线附近的环形山上。',
          highlightWords: ['crater', 'boundary']
        },
        {
          id: 's04_01_s4',
          en: 'Professional lunar mappers use student drawings to verify shadow-angle models.',
          zh: '专业月球制图师会利用学生手绘图来验证阴影角度模型。',
          highlightWords: ['verify']
        },
        {
          id: 's04_01_s5',
          en: 'Step outside at 21:00 on a clear night, let your eyes adjust to darkness for ten minutes, and count how many faint stars remain visible inside the constellation Orion.',
          zh: '在晴朗夜晚21:00走出室外，让眼睛在黑暗中适应十分钟，数一数猎户座内仍肉眼可见的微弱恒星数量。',
          highlightWords: ['adjust', 'faint']
        },
        {
          id: 's04_01_s6',
          en: 'Comparing consecutive nights shows how rapidly Io and Europa orbit the giant planet—just as Galileo observed over four centuries ago.',
          zh: '对比连续数晚的记录，就能直观看出木卫一和木卫二绕这颗巨行星公转得有多快——正如伽利略四个多世纪前所观测到的那样。',
          highlightWords: ['consecutive', 'orbit']
        },
        {
          id: 's04_01_s7',
          en: 'Use only a dim red flashlight when writing notes so your night vision stays sharp.',
          zh: '记笔记时请只使用暗淡的红光手电，以保持夜视能力敏锐。',
          highlightWords: ['dim']
        },
        {
          id: 's04_01_s8',
          en: 'Participants completing at least two challenges receive a digital Citizen Astronomer Certificate verified by the Provincial Science Museum.',
          zh: '完成至少两项挑战的参与者将获得由省科技馆认证的电子版“公民天文学家证书”。',
          highlightWords: ['certificate']
        }
      ],
      vocabNetwork: [
        {
          word: 'amateur',
          phonetic: '/ˈæmətə(r)/',
          textbookRef: '人教版必修二 Unit 5 P53',
          polysemyAndPos: 'adj. 业余爱好的（amateur stargazers 业余观星者）；n. 业余爱好者。',
          wordFamily: 'amateur (n./adj.) → amateurish (adj. 业余水平欠火候的)',
          confusable: { pairs: 'amateur（业余爱好者） vs. professional（专业人士）', mnemonic: 'am-(爱)+ateur → 因热爱而非挣钱去做=业余爱好者。' },
          synonyms: 'non-professional, hobbyist, enthusiast',
          antonyms: 'professional, expert, specialist',
          collocations: 'amateur astronomer / amateur photographer'
        },
        {
          word: 'boundary',
          phonetic: '/ˈbaʊndri/',
          textbookRef: '人教版选择性必修一 Unit 3 P26',
          polysemyAndPos: 'n. 分界线，边界（the day-night boundary 晨昏界线；push back boundaries 拓展认知边界）。',
          wordFamily: 'bound (n. 界限 v. 限制) → boundary (n. 复数 boundaries)',
          confusable: { pairs: 'boundary（边界/分界线） vs. barrier（障碍物）', mnemonic: 'bound(界限)+ary → 划清疆界的分界线。' },
          synonyms: 'border, frontier, dividing line, limit',
          antonyms: 'center, core, interior',
          collocations: 'cross a boundary / push back the boundaries of knowledge'
        },
        {
          word: 'verify',
          phonetic: '/ˈverɪfaɪ/',
          textbookRef: '人教版选择性必修二 Unit 1 P4',
          polysemyAndPos: 'v. 核实，验证，证实（verify shadow-angle models；verified by the Science Museum）。',
          wordFamily: 'verify (v.) → verification (n. 核实，查证) → verifiable (adj.)',
          confusable: { pairs: 'verify（核实真伪） vs. clarify（澄清解释）', mnemonic: 'ver(真实)+ify(使…) → 证实为真(verify)。' },
          synonyms: 'confirm, check, validate, prove',
          antonyms: 'disprove, contradict, fabricate',
          collocations: 'verify facts / verify an assumption'
        },
        {
          word: 'faint',
          phonetic: '/feɪnt/',
          textbookRef: '人教版选择性必修二 Unit 5 P55',
          polysemyAndPos: 'adj. 微弱的，模糊不清的（faint stars 微弱星光；faint signals）；v. 昏厥。',
          wordFamily: 'faint (adj./v.) → faintly (adv. 微弱地) → faintness (n.)',
          confusable: { pairs: 'faint（微弱的/晕倒） vs. bright（明亮的）', mnemonic: '光线声音弱得快站不住昏过去(faint)。' },
          synonyms: 'dim, weak, pale, subtle',
          antonyms: 'bright, vivid, distinct, intense',
          collocations: 'faint stars / not the faintest idea'
        },
        {
          word: 'consecutive',
          phonetic: '/kənˈsekjətɪv/',
          textbookRef: '人教版选择性必修三 Unit 4 P40',
          polysemyAndPos: 'adj. 连续不断的，连贯的（on three consecutive evenings 连续三个晚上）。',
          wordFamily: 'consecutive (adj.) → consecutively (adv. 连续地)',
          confusable: { pairs: 'consecutive（按时间连续不断的） vs. conservative（保守的）', mnemonic: 'con(一起)+secut(跟随) → 一个紧跟一个连续不断(consecutive)。' },
          synonyms: 'successive, back-to-back, continuous, in a row',
          antonyms: 'intermittent, scattered, broken',
          collocations: 'three consecutive nights / consecutive wins'
        },
        {
          word: 'orbit',
          phonetic: '/ˈɔːbɪt/',
          textbookRef: '人教版必修三 Unit 4 P40',
          polysemyAndPos: 'v. 绕轨道运行（orbit the giant planet）；n. 运行轨道（enter stable orbit）。',
          wordFamily: 'orbit (v./n.) → orbital (adj. 轨道的)',
          confusable: { pairs: 'orbit（沿轨道绕行） vs. launch（发射升空）', mnemonic: 'orb(球体/圆圈)+it → 绕球画圆圈运行。' },
          synonyms: 'circle, revolve around, loop',
          antonyms: 'depart, crash, stray',
          collocations: 'orbit the sun / enter orbit'
        },
        {
          word: 'dim',
          phonetic: '/dɪm/',
          textbookRef: '人教版必修三 Unit 5 P54',
          polysemyAndPos: 'adj. 昏暗的，微弱的（a dim red flashlight）；v. 变暗，调暗。',
          wordFamily: 'dim (adj./v. dimmed-dimming) → dimly (adv.) → dimness (n.)',
          confusable: { pairs: 'dim（昏暗微弱的） vs. grim（严峻冷酷的）', mnemonic: 'd-im 灯光暗淡(dim)；gr-im 神色冷峻(grim)。' },
          synonyms: 'faint, soft, muted, shadowy',
          antonyms: 'dazzling, glaring, bright',
          collocations: 'dim light / in the dim corridor'
        },
        {
          word: 'qualify',
          phonetic: '/ˈkwɒlɪfaɪ/',
          textbookRef: '人教版选择性必修三 Unit 4 P41',
          polysemyAndPos: 'v. 取得资格，有资格获得（qualify for a certificate）。',
          wordFamily: 'qualify (v.) → qualified (adj. 胜任有资格的) → qualification (n. 资格)',
          confusable: { pairs: 'qualify（使具资格） vs. quantify（量化）', mnemonic: 'qual(品质资质)+ify → 达到品质条件获资格(qualify)。' },
          synonyms: 'be eligible for, meet requirements, entitle',
          antonyms: 'disqualify, bar, fail',
          collocations: 'qualify for the finals / well-qualified'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_01_syn1',
          sentence: 'Step outside at 21:00 on a clear night, let your eyes adjust to darkness for ten minutes, and count how many faint stars remain visible inside the constellation Orion.',
          zh: '在晴朗夜晚21:00走出室外，让眼睛在黑暗中适应十分钟，数一数猎户座内仍肉眼可见的微弱恒星数量。',
          segments: [
            { text: 'Step outside at 21:00 on a clear night,', role: 'trunk', label: '并列祈使动作1' },
            { text: 'let your eyes adjust to darkness for ten minutes,', role: 'trunk', label: '并列祈使动作2（let sb./sth. do）' },
            { text: 'and count', role: 'trunk', label: '并列祈使动作3' },
            { text: 'how many faint stars remain visible inside the constellation Orion.', role: 'trunk', label: 'how many 引导的宾语从句（remain + adj. 系表）' }
          ],
          trunkSummary: 'Step outside, let your eyes adjust, and count how many stars remain visible.',
          modifierSummary: '三个连续动词原形（Step..., let..., and count...）构成流畅的操作指令链，结尾用 remain visible 系表结构精准表状态持续。',
          gaokaoGrammarPoint: '【语法填空双考】1) adjust to 中 to 为介词后接名词或 V-ing；2) remain 作系动词后接形容词 visible（不可加 -ly）。',
          miniDrill: {
            prompt: '真题微练：Even in suburbs, dozens of bright constellations remain ____ (clearly/clear) visible on autumn nights.',
            answer: 'clearly',
            tip: '修饰形容词 visible 须用副词 clearly（而 remain 后面直接接的是 visible）。'
          }
        },
        {
          id: 's04_01_syn2',
          sentence: 'Participants completing at least two challenges receive a digital Citizen Astronomer Certificate verified by the Provincial Science Museum.',
          zh: '完成至少两项挑战的参与者将获得由省科技馆认证的电子版“公民天文学家证书”。',
          segments: [
            { text: 'Participants', role: 'trunk', label: '主干：主语' },
            { text: 'completing at least two challenges', role: 'modifier', label: '现在分词短语作后置定语（主动完成挑战）' },
            { text: 'receive a digital Citizen Astronomer Certificate', role: 'trunk', label: '主干：谓语+宾语' },
            { text: 'verified by the Provincial Science Museum.', role: 'modifier', label: '过去分词短语作后置定语（被科技馆认证）' }
          ],
          trunkSummary: 'Participants receive a digital certificate.',
          modifierSummary: '同一句话前后分别示范了现在分词作后置定语（主动 completing）与过去分词作后置定语（被动 verified），是绝佳语法对照句。',
          gaokaoGrammarPoint: '【语法填空必考分词对比】看被修饰名词与动作关系：Participants 主动完成→completing；Certificate 被认证→verified。',
          miniDrill: {
            prompt: '真题微练：Every student ____ (submit) a verified star map before November 3 will receive a certificate.',
            answer: 'submitting',
            tip: 'student 与 submit 为逻辑主动关系，填现在分词 submitting 作后置定语。'
          }
        }
      ],
      questions: [
        {
          qNo: 21,
          score: 2.5,
          typeTag: '细节理解 · 器材核对',
          stem: 'Which challenge requires no optical equipment at all?',
          options: [
            'A. Lunar Terminator Shadow Sketch.',
            'B. City-Glow Star Count.',
            'C. Tracking Jupiter’s Four Bright Moons.',
            'D. Orionid Meteor Time Log.'
          ],
          answer: 'B',
          evidenceQuote: '2. City-Glow Star Count / Equipment: Naked eyes only (no binoculars or phone zoom).',
          paraphraseMap: 'requires no optical equipment at all ⇄ Naked eyes only (no binoculars or phone zoom)',
          distractors: 'A、C 均需双筒望远镜（binoculars）；D 虽只肉眼看流星，但需计时器/录音设备且未像 B 明确注明“Naked eyes only”。',
          analysis: '细节定位题。第2项“City-Glow Star Count”在设备栏明确注明“Naked eyes only (no binoculars or phone zoom)”，不需要任何光学仪器，故选 B。'
        },
        {
          qNo: 22,
          score: 2.5,
          typeTag: '目的细节 · 科学原理',
          stem: 'Why do organizers ask participants to record Jupiter’s moons on three nights in a row?',
          options: [
            'A. To measure how fast the moons travel around Jupiter.',
            'B. To help lunar mappers verify crater shadow models.',
            'C. To replace automated all-sky meteor cameras.',
            'D. To calculate the exact age of Galileo’s telescope.'
          ],
          answer: 'A',
          evidenceQuote: 'Comparing consecutive nights shows how rapidly Io and Europa orbit the giant planet—just as Galileo observed over four centuries ago.',
          paraphraseMap: 'measure how fast the moons travel around Jupiter ⇄ shows how rapidly Io and Europa orbit the giant planet',
          distractors: 'B 对应第1项月球观测；C 对应第4项流星记录；D 系无中生有。',
          analysis: '因果细节题。第3项挑战明确解释，对比连续三晚（three consecutive clear evenings）的画图结果能展示木卫一和木卫二绕木星运行的速度，故选 A。'
        },
        {
          qNo: 23,
          score: 2.5,
          typeTag: '规则细节 · 获奖条件',
          stem: 'What should observers do to qualify for a Citizen Astronomer Certificate?',
          options: [
            'A. Pay a registration fee before October 10.',
            'B. Brighten their notes with a white phone screen.',
            'C. Finish and submit at least two challenges by November 3.',
            'D. Own a tripod telescope provided by the Science Museum.'
          ],
          answer: 'C',
          evidenceQuote: 'Registration is free; all data sheets must be uploaded by November 3... Participants completing at least two challenges receive a digital Citizen Astronomer Certificate...',
          paraphraseMap: 'finish and submit at least two challenges by November 3 ⇄ completing at least two challenges + all data sheets must be uploaded by November 3',
          distractors: 'A 错在报名免费（Registration is free）；B 错在只能用暗淡红光手电（dim red flashlight）；D 错在无需自带三脚架望远镜，也不由科技馆配发。',
          analysis: '细节整合题。综合参与须知第一条与第三条可知，须在11月3日前完成并上传至少两项挑战的数据方能获得认证证书，故选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 航天科普与公众探索迁移 1',
          source: '参与公众观星项目，能把青少年大胆的好奇心化作科学现实。',
          reference: 'Joining citizen stargazing projects can turn teenagers’ bold curiosity into scientific reality.',
          keyPoints: [
            { label: 'turn bold curiosity into scientific reality', patterns: ['curiosity', 'scientific reality'] }
          ]
        },
        {
          directionLabel: '汉译英 · 航天科普与公众探索迁移 2',
          source: '业余天文学家的准确记录也有助于拓展人类认知的边界。',
          reference: 'Accurate records from amateur astronomers also help push back the boundaries of human knowledge.',
          keyPoints: [
            { label: 'push back the boundaries of human knowledge', patterns: ['boundaries', 'knowledge'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-02 阅读理解 B 篇 · 记叙文 (family_emotion)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_02',
      sectionKey: 'reading_b',
      topicKey: 'family_emotion',
      title: '姑妈裁缝铺里的老式缝纫机（2025湖北新高考模拟卷（四） 阅读B篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

When my favorite canvas jacket caught on an iron bench outside school and tore a ragged three-inch gap along the sleeve, my first thought was simple: order a new one online before Monday. Then my mother reminded me that Aunt Lin’s tailoring shop was only two blocks away, and that I hadn’t visited her since the Spring Festival.

Reluctantly, I walked into Aunt Lin’s narrow shop on a rainy Saturday afternoon. The room smelled of steam and warm cotton. Before I had even opened my mouth, Aunt Lin examined the torn sleeve under her desk lamp, smiled, and said, “Good sturdy fabric. A pity to toss it.” Instead of picking up a modern electric machine, she pulled the dust cover off a heavy black foot-treadle sewing machine in the corner—a 1984 Butterfly model my grandmother had once given her.

“It’s jammed,” I noticed after she tapped the iron foot pedal and the needle refused to budge. Aunt Lin nodded calmly, handed me a tiny brass screwdriver and a soft cloth, and asked me to sit beside her. For the next hour, I felt clumsier than ever as we unscrewed the metal throat plate, brushed out decades of trapped gray thread lint, and oiled the rusted bobbin shuttle drop by drop.

At first, I kept checking my phone, impatient with how slow the whole process felt. Yet Aunt Lin never rushed. As she wiped each tiny steel gear clean, she told me how she used to mend my father’s worn winter coats by kerosene lamp when he was my age, turning stubborn seams into lessons in patience. Listening to her quiet voice while rain drummed against the shop window, I gradually stopped glancing at the screen.

When we finally reassembled the shuttle and tested the pedal, the black iron wheel spun smoothly with a steady, comforting hum. Guiding the jacket beneath the presser foot, Aunt Lin let me press the treadle slowly as neat dark stitches sealed the tear. Wearing the mended sleeve home, I touched the barely visible seam and realized we had repaired far more than a torn coat—we had stitched away the quiet distance that had grown between us.

24. How did the author initially plan to deal with the torn jacket?
A. Take it straight to Aunt Lin for embroidery.
B. Replace it by buying a new jacket online.
C. Sew the sleeve quickly with a needle at home.
D. Leave it aside until the Spring Festival.

25. What happened when Aunt Lin tried to use the 1984 sewing machine?
A. Its wooden pedal cracked under pressure.
B. The power cord failed in the damp weather.
C. Tangled lint and rust kept its needle from moving.
D. The metal throat plate had gone missing years ago.

26. Why did the author stop checking his phone during the repair?
A. The shop had weak wireless signal in the rain.
B. He was absorbed in his aunt’s stories and steady pace.
C. Aunt Lin strictly forbade phones on the worktable.
D. His phone battery ran out while searching for parts.

27. What does the last sentence imply about the afternoon’s experience?
A. The jacket looked even brighter than before it tore.
B. Fixing the old machine strengthened the family bond.
C. Vintage sewing machines are more durable than electric ones.
D. The author decided to become a tailor after graduation.`,
      sentences: [
        {
          id: 's04_02_s1',
          en: 'When my favorite canvas jacket caught on an iron bench outside school and tore a ragged three-inch gap along the sleeve, my first thought was simple: order a new one online before Monday.',
          zh: '当我最爱的帆布夹克被校门外的铁长椅钩住、袖子上撕开一道三英寸长的锯齿状口子时，我的第一念头很简单：周一前在网上再买一件新的。',
          highlightWords: ['ragged', 'sleeve']
        },
        {
          id: 's04_02_s2',
          en: 'Instead of picking up a modern electric machine, she pulled the dust cover off a heavy black foot-treadle sewing machine in the corner—a 1984 Butterfly model my grandmother had once given her.',
          zh: '她没有去搬现代电动缝纫机，而是掀开角落里一台沉重黑色脚踏缝纫机的防尘罩——那是一台外婆曾送给她的1984年款“蝴蝶牌”老式缝纫机。',
          highlightWords: ['treadle', 'dust cover']
        },
        {
          id: 's04_02_s3',
          en: '“It’s jammed,” I noticed after she tapped the iron foot pedal and the needle refused to budge.',
          zh: '她踩了踩铁脚踏板，机针却纹丝不动，我注意到：“机器卡住了。”',
          highlightWords: ['jammed', 'budge']
        },
        {
          id: 's04_02_s4',
          en: 'For the next hour, I felt clumsier than ever as we unscrewed the metal throat plate, brushed out decades of trapped gray thread lint, and oiled the rusted bobbin shuttle drop by drop.',
          zh: '接下来的一个小时里，我们拧下金属针板、刷掉积存了数十年的灰白线絮，再一滴一滴给生锈的梭芯上油，我只觉得自己比以往任何时候都笨拙。',
          highlightWords: ['clumsy', 'rusted']
        },
        {
          id: 's04_02_s5',
          en: 'As she wiped each tiny steel gear clean, she told me how she used to mend my father’s worn winter coats by kerosene lamp when he was my age, turning stubborn seams into lessons in patience.',
          zh: '一边擦拭着每一枚微小的钢制齿轮，她一边讲起从前我父亲像我这么大时，她如何在煤油灯下缝补他磨破的冬衣，把难缝的接缝化作磨炼耐心的课堂。',
          highlightWords: ['mend', 'patience']
        },
        {
          id: 's04_02_s6',
          en: 'Listening to her quiet voice while rain drummed against the shop window, I gradually stopped glancing at the screen.',
          zh: '听着她温和轻柔的话语，窗外雨点敲打着店铺玻璃，我渐渐不再低头瞥向手机屏幕。',
          highlightWords: ['drum', 'glance']
        },
        {
          id: 's04_02_s7',
          en: 'When we finally reassembled the shuttle and tested the pedal, the black iron wheel spun smoothly with a steady, comforting hum.',
          zh: '当我们终于重新装好梭芯试踩踏板时，黑色铸铁大轮顺畅旋转起来，发出沉稳而令人安心的嗡嗡声。',
          highlightWords: ['reassemble', 'hum']
        },
        {
          id: 's04_02_s8',
          en: 'Guiding the jacket beneath the presser foot, Aunt Lin let me press the treadle slowly as neat dark stitches sealed the tear.',
          zh: '姑妈引导着把夹克送入压脚下方，让我慢慢踩动踏板，细密整齐的深色针脚很快缝合了裂口。',
          highlightWords: ['stitch', 'seal']
        },
        {
          id: 's04_02_s9',
          en: 'Wearing the mended sleeve home, I touched the barely visible seam and realized we had repaired far more than a torn coat—we had stitched away the quiet distance that had grown between us.',
          zh: '穿着补好的袖子走回家时，我轻触那道几乎看不出的接缝，忽然明白我们修补好的远不止一件破损的外套——我们还缝合了彼此之间悄然拉开的沉默距离。',
          highlightWords: ['barely visible', 'distance']
        }
      ],
      vocabNetwork: [
        {
          word: 'reluctantly',
          phonetic: '/rɪˈlʌktəntli/',
          textbookRef: '人教版选择性必修一 Unit 1 P8',
          polysemyAndPos: 'adv. 不情愿地，勉强地（reluctantly walked into the shop）。',
          wordFamily: 'reluctant (adj. 不情愿的 be reluctant to do) → reluctantly (adv.) → reluctance (n.)',
          confusable: { pairs: 'reluctantly（不情愿地） vs. willingly（欣然地）', mnemonic: 're-(往后退)+luct(挣扎) → 心里往后缩不情愿。' },
          synonyms: 'unwillingly, hesitantly, grudgingly',
          antonyms: 'eagerly, willingly, gladly',
          collocations: 'reluctantly agree / be reluctant to leave'
        },
        {
          word: 'sturdy',
          phonetic: '/ˈstɜːdi/',
          textbookRef: '人教版选择性必修四 Unit 2 P16',
          polysemyAndPos: 'adj. 结实的，耐用的（good sturdy fabric 结实的好布料）。',
          wordFamily: 'sturdy (adj.) → sturdily (adv.) → sturdiness (n. 坚固)',
          confusable: { pairs: 'sturdy（结实耐用的） vs. steady（平稳的）', mnemonic: 'st-urd-y 站立如树般结实耐用(sturdy)。' },
          synonyms: 'durable, strong, tough, solid',
          antonyms: 'flimsy, fragile, weak',
          collocations: 'sturdy fabric / a sturdy wooden chair'
        },
        {
          word: 'jammed',
          phonetic: '/dʒæmd/',
          textbookRef: '人教版选择性必修二 Unit 5 P53',
          polysemyAndPos: 'adj. 卡住的，堵塞不动的（It’s jammed 机器卡住了）；拥挤的（traffic jam）。',
          wordFamily: 'jam (v. 卡住/塞满 n. 堵塞；果酱) → jammed (adj.)',
          confusable: { pairs: 'jammed（卡住的） vs. damaged（受损的）', mnemonic: '门缝或齿轮里塞满果酱(jam)一样卡死动不了。' },
          synonyms: 'stuck, blocked, wedged, frozen',
          antonyms: 'smooth, loose, clear',
          collocations: 'get jammed / jammed zipper'
        },
        {
          word: 'clumsy',
          phonetic: '/ˈklʌmzi/',
          textbookRef: '人教版选择性必修四 Unit 1 P5',
          polysemyAndPos: 'adj. 笨拙的，手脚不灵便的（felt clumsier than ever）。',
          wordFamily: 'clumsy (adj. clumsier - clumsiest) → clumsily (adv.) → clumsiness (n.)',
          confusable: { pairs: 'clumsy（笨拙的） vs. gloomy（阴郁的）', mnemonic: 'c-lumsy 像手里抓着一团泥(lump)一样笨手笨脚。' },
          synonyms: 'awkward, uncoordinated, unskillful',
          antonyms: 'graceful, nimble, skillful',
          collocations: 'clumsy fingers / clumsy apology'
        },
        {
          word: 'mend',
          phonetic: '/mend/',
          textbookRef: '人教版必修二 Unit 1 P6',
          polysemyAndPos: 'v. 缝补，修补（mend worn coats 补衣服）；【隐喻高频】修复关系（mend a broken bond）。',
          wordFamily: 'mend (v./n. on the mend 好转中)',
          confusable: { pairs: 'mend（缝补/修补关系） vs. bend（弯曲）', mnemonic: 'm-(母爱手艺)+end(把裂口收尾缝好) → 缝补(mend)。' },
          synonyms: 'repair, patch, stitch, fix',
          antonyms: 'tear, rip, break',
          collocations: 'mend clothes / mend fences with family'
        },
        {
          word: 'impatient',
          phonetic: '/ɪmˈpeɪʃnt/',
          textbookRef: '人教版必修三 Unit 5 P52',
          polysemyAndPos: 'adj. 不耐烦的，急躁的（impatient with how slow...）。',
          wordFamily: 'patient (adj. 耐心的 n. 病人) → impatient (adj.) → impatience (n.)',
          confusable: { pairs: 'impatient（不耐烦的） vs. indifferent（冷漠不关心的）', mnemonic: 'im-(不)+patient(耐心) → 坐不住发急。' },
          synonyms: 'restless, eager, irritated, short-tempered',
          antonyms: 'patient, calm, composed',
          collocations: 'grow impatient with / impatiently wait'
        },
        {
          word: 'reassemble',
          phonetic: '/ˌriːəˈsembl/',
          textbookRef: '人教版选择性必修二 Unit 1 P6',
          polysemyAndPos: 'v. 重新组装（reassembled the shuttle）。',
          wordFamily: 'assemble (v. 组装/集合) → reassemble (v.) → assembly (n. 装配；集会)',
          confusable: { pairs: 'reassemble（重装） vs. resemble（长得像）', mnemonic: 're-(重新)+as(往一起)+semble → 拆开擦净再重新装好。' },
          synonyms: 'put back together, rebuild, reconstruct',
          antonyms: 'dismantle, take apart',
          collocations: 'reassemble parts / assemble a machine'
        },
        {
          word: 'seal',
          phonetic: '/siːl/',
          textbookRef: '人教版选择性必修三 Unit 3 P28',
          polysemyAndPos: 'v. 缝合，封口（sealed the tear 缝合裂口）；密封；n. 印章；海豹。',
          wordFamily: 'seal (v./n.) → sealed (adj. 密封的)',
          confusable: { pairs: 'seal（密封/缝合） vs. heal（伤口愈合）', mnemonic: 's-(丝线缝紧封口 seal)；h-(健康痊愈 heal)。' },
          synonyms: 'close up, mend, fasten, shut',
          antonyms: 'open, split, unseal',
          collocations: 'seal a crack / seal an envelope'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_02_syn1',
          sentence: 'As she wiped each tiny steel gear clean, she told me how she used to mend my father’s worn winter coats by kerosene lamp when he was my age, turning stubborn seams into lessons in patience.',
          zh: '一边擦拭着每一枚微小的钢制齿轮，她一边讲起从前我父亲像我这么大时，她如何在煤油灯下缝补他磨破的冬衣，把难缝的接缝化作磨炼耐心的课堂。',
          segments: [
            { text: 'As she wiped each tiny steel gear clean,', role: 'modifier', label: 'As 引导时间状语从句（wipe+宾语+clean 形容词作宾补）' },
            { text: 'she told me', role: 'trunk', label: '主干：主语+谓语+间接宾语' },
            { text: 'how she used to mend my father’s worn winter coats by kerosene lamp when he was my age,', role: 'trunk', label: 'how 引导的直接宾语从句（含 when 时间从句）' },
            { text: 'turning stubborn seams into lessons in patience.', role: 'modifier', label: '现在分词短语作结果/升华状语' }
          ],
          trunkSummary: 'She told me how she used to mend my father’s winter coats.',
          modifierSummary: '开头 wipe each gear clean 展现细腻动作，中间用 how 讲述长辈岁月故事，句末 turning... 升华到耐心的家庭传承。',
          gaokaoGrammarPoint: '【语法填空双考】1) used to do 过去常常做；2) wipe sth. clean（形容词作结果宾补，不可用 cleanly）。',
          miniDrill: {
            prompt: '真题微练：She wiped the rusted wheel ____ (clean) before pressing the foot pedal.',
            answer: 'clean',
            tip: '“wipe + 宾语 + 形容词”表擦得干干净净，填形容词原级 clean。'
          }
        },
        {
          id: 's04_02_syn2',
          sentence: 'Wearing the mended sleeve home, I touched the barely visible seam and realized we had repaired far more than a torn coat—we had stitched away the quiet distance that had grown between us.',
          zh: '穿着补好的袖子走回家时，我轻触那道几乎看不出的接缝，忽然明白我们修补好的远不止一件破损的外套——我们还缝合了彼此之间悄然拉开的沉默距离。',
          segments: [
            { text: 'Wearing the mended sleeve home,', role: 'modifier', label: '句首现在分词短语作时间/伴随状语' },
            { text: 'I touched the barely visible seam and realized', role: 'trunk', label: '主干：主语+并列谓语（touched... and realized）' },
            { text: 'we had repaired far more than a torn coat', role: 'trunk', label: '省略 that 的宾语从句' },
            { text: '—we had stitched away the quiet distance that had grown between us.', role: 'modifier', label: '破折号升华解说（含 that 定语从句）' }
          ],
          trunkSummary: 'I touched the seam and realized we had repaired more than a coat.',
          modifierSummary: '用具体可感的实物动作（touched the barely visible seam）过渡到抽象亲情修复（stitched away the quiet distance），收束力极强。',
          gaokaoGrammarPoint: '【读后续写压轴升华模板】“realized we had + 动作 + far more than [实物] — we had [隐喻动作] [抽象情感]”。',
          miniDrill: {
            prompt: '真题微练：____ (wear) the repaired jacket, the boy felt closer to his aunt than ever.',
            answer: 'Wearing',
            tip: 'the boy 与 wear 为逻辑主动关系，句首填现在分词 Wearing。'
          }
        }
      ],
      questions: [
        {
          qNo: 24,
          score: 2.5,
          typeTag: '细节理解 · 初始打算',
          stem: 'How did the author initially plan to deal with the torn jacket?',
          options: [
            'A. Take it straight to Aunt Lin for embroidery.',
            'B. Replace it by buying a new jacket online.',
            'C. Sew the sleeve quickly with a needle at home.',
            'D. Leave it aside until the Spring Festival.'
          ],
          answer: 'B',
          evidenceQuote: 'When my favorite canvas jacket caught on an iron bench outside school and tore a ragged three-inch gap along the sleeve, my first thought was simple: order a new one online before Monday.',
          paraphraseMap: 'replace it by buying a new jacket online ⇄ order a new one online before Monday',
          distractors: 'A 去找姑妈是母亲提醒后的事且非刺绣；C 自己在家缝未提及；D 是上次探望姑妈的时间。',
          analysis: '细节理解题。首段明确交代外套袖子撕破后作者的第一反应就是“order a new one online before Monday”，即网购一件新夹克替换，故选 B。'
        },
        {
          qNo: 25,
          score: 2.5,
          typeTag: '细节理解 · 故障原因',
          stem: 'What happened when Aunt Lin tried to use the 1984 sewing machine?',
          options: [
            'A. Its wooden pedal cracked under pressure.',
            'B. The power cord failed in the damp weather.',
            'C. Tangled lint and rust kept its needle from moving.',
            'D. The metal throat plate had gone missing years ago.'
          ],
          answer: 'C',
          evidenceQuote: '“It’s jammed,” I noticed after she tapped the iron foot pedal and the needle refused to budge... brushed out decades of trapped gray thread lint, and oiled the rusted bobbin shuttle drop by drop.',
          paraphraseMap: 'tangled lint and rust kept its needle from moving ⇄ needle refused to budge + decades of trapped gray thread lint + rusted bobbin shuttle',
          distractors: 'A 脚踏板是铁的且未碎；B 这是老式脚踏机械式而非插电款；D 针板被拧下来清理，并非丢失。',
          analysis: '细节整合题。第三段指出机针卡住纹丝不动，随后两人清理出积攒数十年的灰白线絮并给生锈的梭芯上油，说明正是线絮缠绕与铁锈卡住了机针，故选 C。'
        },
        {
          qNo: 26,
          score: 2.5,
          typeTag: '因果推理 · 心理转变',
          stem: 'Why did the author stop checking his phone during the repair?',
          options: [
            'A. The shop had weak wireless signal in the rain.',
            'B. He was absorbed in his aunt’s stories and steady pace.',
            'C. Aunt Lin strictly forbade phones on the worktable.',
            'D. His phone battery ran out while searching for parts.'
          ],
          answer: 'B',
          evidenceQuote: 'Yet Aunt Lin never rushed. As she wiped each tiny steel gear clean, she told me how she used to mend my father’s worn winter coats... Listening to her quiet voice while rain drummed against the shop window, I gradually stopped glancing at the screen.',
          paraphraseMap: 'absorbed in his aunt’s stories and steady pace ⇄ Aunt Lin never rushed + told me how she used to mend + listening to her quiet voice',
          distractors: 'A、C、D 原文均无依据。',
          analysis: '因果推断题。第四段描写姑妈不急不躁擦拭齿轮并讲述往日为父亲缝衣的故事，雨声与温和声音让作者渐渐沉浸其中，不再看手机，故选 B。'
        },
        {
          qNo: 27,
          score: 2.5,
          typeTag: '主旨推理 · 末句意蕴',
          stem: 'What does the last sentence imply about the afternoon’s experience?',
          options: [
            'A. The jacket looked even brighter than before it tore.',
            'B. Fixing the old machine strengthened the family bond.',
            'C. Vintage sewing machines are more durable than electric ones.',
            'D. The author decided to become a tailor after graduation.'
          ],
          answer: 'B',
          evidenceQuote: 'realized we had repaired far more than a torn coat—we had stitched away the quiet distance that had grown between us.',
          paraphraseMap: 'strengthened the family bond ⇄ stitched away the quiet distance that had grown between us (since the Spring Festival)',
          distractors: 'A、D 无依据；C 偏离亲情主旨，只是表象对比。',
          analysis: '推理判断题。开篇交代自春节后就没去看望过姑妈，末尾点出“我们修补的远不止一件破外套，还缝合了两人之间渐生隔阂的距离”，说明共同修补机器拉近了亲情纽带，故选 B。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 家庭亲情与代际沟通迁移 1',
          source: '耐心的倾听能够消融数月积累的沉默隔阂，修补亲情纽带。',
          reference: 'Patient listening can melt away months of silent tension and mend family bonds.',
          keyPoints: [
            { label: 'melt away months of silent tension', patterns: ['melt away', 'silent tension'] },
            { label: 'mend family bonds', patterns: ['mend', 'bond'] }
          ]
        },
        {
          directionLabel: '汉译英 · 家庭亲情与代际沟通迁移 2',
          source: '当我设身处地替长辈着想时，才体会到那些旧物件背后的深情。',
          reference: 'Only when I put myself in my elders’ shoes did I understand the deep affection behind those old objects.',
          keyPoints: [
            { label: 'put myself in... shoes', patterns: ['shoes'] },
            { label: 'deep affection', patterns: ['affection'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-03 阅读理解 C 篇 · 说明文 (history_archaeology)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_03',
      sectionKey: 'reading_c',
      topicKey: 'history_archaeology',
      title: '黄沙封存的丝路绿洲古水渠（2025湖北新高考模拟卷（四） 阅读C篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

To most travelers crossing the Taklamakan Desert along the ancient Silk Road, shifting sand dunes look like agents of erasure, swallowing caravan trails and mud-brick watchtowers alike. Yet to desert archaeologists, dry windblown sand is often the finest preservative on Earth.

Recent excavations near the Niya oasis site have uncovered a network of narrow irrigation canals and carved wooden sluice gates dating back roughly 1,800 years. Unlike stone aqueducts in Mediterranean cities, these desert channels were dug straight into gravel ridges and lined with woven tamarisk branches. Normally, wooden structures exposed to seasonal floods decay within a few generations. Here, however, once the river course shifted and dry sand sealed the trenches under a three-meter blanket, oxygen and moisture vanished, leaving wood grain and tool marks remarkably intact.

By scanning the buried channels with ground-penetrating radar before lifting a single shovel, researchers reconstructed how ancient oasis farmers distributed snowmelt from distant mountains. Microscopic analysis of silt trapped inside the wooden gates revealed preserved pollen grains from barley, apricots, and mulberry trees. Even more telling were alternating clay and sand layers, which recorded how communities carefully timed spring flooding to wash excess salt out of farmland rather than letting fields turn barren.

“People often assume ancient desert settlements collapsed solely because of sudden climate disasters,” says Professor Liu Wenbo, who led the fieldwork. “In fact, the engineering evidence shows centuries of deliberate water governance—rotating crop strips, cleaning silt ditches cooperatively, and adjusting gate heights as river levels rose or fell.” Only when upstream streams migrated miles away did families gradually pack their bronze tools and relocate, leaving the desert to seal their handiwork like a time capsule.

Today, regional hydrologists are studying these Han-and-Jin-era sluice proportions to design low-evaporation water channels for modern oasis orchards—proving that wisdom buried beneath shifting sands still holds answers for drylands facing warmer summers.

28. Why did the ancient wooden sluice gates at Niya survive for 1,800 years?
A. They were built from rare stone rather than local wood.
B. A thick layer of dry sand sealed them from air and dampness.
C. Continuous mountain snowmelt kept them cool underwater.
D. Local farmers coated them with modern chemical sealants.

29. What did researchers learn from the silt and soil layers inside the channels?
A. The exact military routes used by Han Dynasty soldiers.
B. How farmers washed away harmful salt and grew diverse crops.
C. That apricot trees could survive without any spring irrigation.
D. Why Mediterranean aqueducts copied Silk-Road designs.

30. What does Professor Liu Wenbo emphasize about ancient oasis communities?
A. They collapsed overnight due to an unexpected earthquake.
B. They relied mainly on external grain shipments for survival.
C. They practiced organized, long-term water management.
D. They abandoned healthy farms out of fear of sandstorms.

31. What is the main purpose of the last paragraph?
A. To show how ancient engineering informs modern dryland farming.
B. To warn tourists against visiting fragile excavation sites.
C. To compare Han Dynasty bronze tools with modern tractors.
D. To argue that oasis orchards should move out of the desert.`,
      sentences: [
        {
          id: 's04_03_s1',
          en: 'To most travelers crossing the Taklamakan Desert along the ancient Silk Road, shifting sand dunes look like agents of erasure, swallowing caravan trails and mud-brick watchtowers alike.',
          zh: '对沿古丝绸之路穿越塔克拉玛干沙漠的大多数旅人而言，流动的沙丘宛如抹除历史的推手，既吞噬商队古道，也淹没泥砖烽燧。',
          highlightWords: ['shifting', 'erasure']
        },
        {
          id: 's04_03_s2',
          en: 'Recent excavations near the Niya oasis site have uncovered a network of narrow irrigation canals and carved wooden sluice gates dating back roughly 1,800 years.',
          zh: '近期在尼雅绿洲遗址附近的考古发掘揭开了一套窄小灌溉水渠与雕刻木质水闸的网络，其年代可追溯至约1800年前。',
          highlightWords: ['excavation', 'uncover']
        },
        {
          id: 's04_03_s3',
          en: 'Here, however, once the river course shifted and dry sand sealed the trenches under a three-meter blanket, oxygen and moisture vanished, leaving wood grain and tool marks remarkably intact.',
          zh: '然而在这里，一旦河道改道、干燥的流沙用三米厚的沙被把沟渠严密掩埋，氧气与水分便随之消失，使木纹与凿刻工具痕迹异常完好地保存下来。',
          highlightWords: ['moisture', 'intact']
        },
        {
          id: 's04_03_s4',
          en: 'By scanning the buried channels with ground-penetrating radar before lifting a single shovel, researchers reconstructed how ancient oasis farmers distributed snowmelt from distant mountains.',
          zh: '研究者在一铲未动之前先利用探地雷达扫描地下掩埋的水道，从而复原了古代绿洲农人如何调配来自遥远雪山的融水。',
          highlightWords: ['reconstruct', 'distribute']
        },
        {
          id: 's04_03_s5',
          en: 'Microscopic analysis of silt trapped inside the wooden gates revealed preserved pollen grains from barley, apricots, and mulberry trees.',
          zh: '对滞留在木闸内部淤泥的显微分析揭示了保存下来的大麦、杏树与桑树花粉颗粒。',
          highlightWords: ['microscopic', 'pollen']
        },
        {
          id: 's04_03_s6',
          en: 'Even more telling were alternating clay and sand layers, which recorded how communities carefully timed spring flooding to wash excess salt out of farmland rather than letting fields turn barren.',
          zh: '更说明问题的是交替分布的黏土层与沙层，它们记录了古代聚落如何精准把握春季漫灌时机，将农田多余盐分冲洗排出，而不让耕地板结盐碱化。',
          highlightWords: ['alternating', 'barren']
        },
        {
          id: 's04_03_s7',
          en: '“In fact, the engineering evidence shows centuries of deliberate water governance—rotating crop strips, cleaning silt ditches cooperatively, and adjusting gate heights as river levels rose or fell.”',
          zh: '“事实上，这些工程遗迹显示出长达数个世纪审慎有序的水资源治理——轮作条田、协同清淤，以及随河水涨落调节闸门高度。”',
          highlightWords: ['deliberate', 'governance']
        },
        {
          id: 's04_03_s8',
          en: 'Only when upstream streams migrated miles away did families gradually pack their bronze tools and relocate, leaving the desert to seal their handiwork like a time capsule.',
          zh: '直到上游支流改道迁徙到数英里之外，各户人家才渐渐收拾起青铜农具迁往别处，留下沙漠将他们的匠心工程封存如同一枚时间胶囊。',
          highlightWords: ['relocate', 'handiwork']
        },
        {
          id: 's04_03_s9',
          en: 'Today, regional hydrologists are studying these Han-and-Jin-era sluice proportions to design low-evaporation water channels for modern oasis orchards—proving that wisdom buried beneath shifting sands still holds answers for drylands facing warmer summers.',
          zh: '如今，当地水文学家正在研究这些汉晋时期的水闸比例设计，为现代绿洲果园打造低蒸发输水渠——这证明深埋在流沙之下的古人智慧，依然为面临更炎热夏季的干旱区握有答案。',
          highlightWords: ['evaporation', 'orchard']
        }
      ],
      vocabNetwork: [
        {
          word: 'uncover',
          phonetic: '/ʌnˈkʌvə(r)/',
          textbookRef: '人教版选择性必修四 Unit 3 P28',
          polysemyAndPos: 'v. 发掘出土，揭开真相（uncovered a network of canals）。',
          wordFamily: 'cover (v. 覆盖) → uncover (v.) → uncovered (adj.)',
          confusable: { pairs: 'uncover（发掘/揭露） vs. discover（首次发现规律/新大陆）', mnemonic: 'un-(掀掉)+cover(盖子) → 掀开泥土覆盖物发掘出土。' },
          synonyms: 'unearth, excavate, reveal, expose',
          antonyms: 'bury, conceal, cover',
          collocations: 'uncover ancient ruins / uncover evidence'
        },
        {
          word: 'intact',
          phonetic: '/ɪnˈtækt/',
          textbookRef: '人教版必修二 Unit 1 P8',
          polysemyAndPos: 'adj. 完好无损的，保持完整的（leaving wood grain remarkably intact）。',
          wordFamily: 'intact (adj. 常作表语或宾补)',
          confusable: { pairs: 'intact（完好无损） vs. contact（接触联系）', mnemonic: 'in-(没有)+tact(触碰损坏) → 未遭碰损、完好无损(intact)。' },
          synonyms: 'undamaged, unbroken, whole, preserved',
          antonyms: 'damaged, shattered, decayed',
          collocations: 'remain intact / survive intact'
        },
        {
          word: 'reconstruct',
          phonetic: '/ˌriːkənˈstrʌkt/',
          textbookRef: '人教版选择性必修三 Unit 1 P6',
          polysemyAndPos: 'v. 复原，推演重建（reconstructed how farmers distributed snowmelt）。',
          wordFamily: 'construct (v. 建造) → reconstruct (v.) → reconstruction (n. 复原)',
          confusable: { pairs: 'reconstruct（复原重建） vs. destruct（破坏）', mnemonic: 're-(重)+con+struct(建造) → 考古还原昔日图景。' },
          synonyms: 'rebuild, restore, piece together, recreate',
          antonyms: 'destroy, demolish',
          collocations: 'reconstruct history / digitally reconstruct'
        },
        {
          word: 'distribute',
          phonetic: '/dɪˈstrɪbjuːt/',
          textbookRef: '人教版选择性必修四 Unit 2 P14',
          polysemyAndPos: 'v. 分配，调配分发（distributed snowmelt 分配雪水）。',
          wordFamily: 'distribute (v.) → distribution (n. 分配；分布) → distributor (n.)',
          confusable: { pairs: 'distribute（分发分配） vs. contribute（贡献/投稿）', mnemonic: 'dis-(分散开来)+tribute(给予) → 均匀分配出去。' },
          synonyms: 'allocate, channel, spread, share out',
          antonyms: 'hoard, withhold, concentrate',
          collocations: 'distribute resources / evenly distributed'
        },
        {
          word: 'alternating',
          phonetic: '/ˈɔːltəneɪtɪŋ/',
          textbookRef: '人教版选择性必修一 Unit 5 P51',
          polysemyAndPos: 'adj. 交替的，轮流的（alternating clay and sand layers）。',
          wordFamily: 'alternate (v. 交替 adj. 隔一的) → alternating (adj.) → alternative (n./adj. 替代品)',
          confusable: { pairs: 'alternate（轮流交替） vs. alternative（二选一替代的）', mnemonic: '交替出现(alternating) vs. 备选方案(alternative)。' },
          synonyms: 'rotating, successive, back-and-forth',
          antonyms: 'uniform, continuous, unchanging',
          collocations: 'alternating layers / alternate between'
        },
        {
          word: 'barren',
          phonetic: '/ˈbærən/',
          textbookRef: '人教版选择性必修一 Unit 3 P28',
          polysemyAndPos: 'adj. 贫瘠的，不毛之地的（letting fields turn barren）。',
          wordFamily: 'barren (adj.) → barrenness (n. 贫瘠)',
          confusable: { pairs: 'barren（土地贫瘠） vs. fertile（肥沃的）', mnemonic: '光秃秃毫无庄稼的荒地(bare → barren)。' },
          synonyms: 'infertile, arid, sterile, unproductive',
          antonyms: 'fertile, productive, lush',
          collocations: 'barren desert / turn barren'
        },
        {
          word: 'deliberate',
          phonetic: '/dɪˈlɪbərət/',
          textbookRef: '人教版选择性必修三 Unit 2 P17',
          polysemyAndPos: 'adj. 审慎周详的，有意识的（deliberate water governance）；蓄意的。',
          wordFamily: 'deliberate (adj. / v. 仔细商议) → deliberately (adv. 刻意地)',
          confusable: { pairs: 'deliberate（审慎有意的） vs. delicate（精致脆弱的）', mnemonic: 'de+liberate(权衡) → 反复权衡审慎决策的。' },
          synonyms: 'intentional, planned, systematic, careful',
          antonyms: 'accidental, random, hasty',
          collocations: 'deliberate planning / a deliberate attempt'
        },
        {
          word: 'relocate',
          phonetic: '/ˌriːləʊˈkeɪt/',
          textbookRef: '人教版选择性必修四 Unit 4 P42',
          polysemyAndPos: 'v. 迁移，搬迁（pack their tools and relocate）。',
          wordFamily: 'locate (v. 定位) → location (n. 位置) → relocate (v.) → relocation (n.)',
          confusable: { pairs: 'relocate（搬迁新址） vs. allocate（分配拨款）', mnemonic: 're-(重新)+locate(找位置) → 迁往新址。' },
          synonyms: 'move, migrate, resettle, shift',
          antonyms: 'settle, stay, remain',
          collocations: 'relocate a settlement / be forced to relocate'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_03_syn1',
          sentence: 'Here, however, once the river course shifted and dry sand sealed the trenches under a three-meter blanket, oxygen and moisture vanished, leaving wood grain and tool marks remarkably intact.',
          zh: '然而在这里，一旦河道改道、干燥的流沙用三米厚的沙被把沟渠严密掩埋，氧气与水分便随之消失，使木纹与凿刻工具痕迹异常完好地保存下来。',
          segments: [
            { text: 'Here, however,', role: 'modifier', label: '地点与转折过渡' },
            { text: 'once the river course shifted and dry sand sealed the trenches under a three-meter blanket,', role: 'modifier', label: 'once 引导的时间/条件状语从句' },
            { text: 'oxygen and moisture vanished,', role: 'trunk', label: '主干：主语+不及物谓语动词' },
            { text: 'leaving wood grain and tool marks remarkably intact.', role: 'modifier', label: '现在分词短语作结果状语（leave+宾语+形容词作宾补）' }
          ],
          trunkSummary: 'Oxygen and moisture vanished.',
          modifierSummary: '句尾 leaving + 宾语 + intact 是高频高分结果状语结构，说明缺氧干燥环境自然造就文物完好保存。',
          gaokaoGrammarPoint: '【语法填空双考】1) leave + O + adj.(intact) 作宾补表“使保持…状态”；2) 数字+连字符构成复合定语 three-meter（单数）。',
          miniDrill: {
            prompt: '真题微练：Dry desert winds sealed the ruins, leaving painted wooden tablets remarkably ____ (intact).',
            answer: 'intact',
            tip: 'leave + 宾语 + 形容词作宾补，填形容词 intact。'
          }
        },
        {
          id: 's04_03_syn2',
          sentence: 'Even more telling were alternating clay and sand layers, which recorded how communities carefully timed spring flooding to wash excess salt out of farmland rather than letting fields turn barren.',
          zh: '更说明问题的是交替分布的黏土层与沙层，它们记录了古代聚落如何精准把握春季漫灌时机，将农田多余盐分冲洗排出，而不让耕地板结盐碱化。',
          segments: [
            { text: 'Even more telling', role: 'modifier', label: '表语前置（触发主系表完全倒装）' },
            { text: 'were alternating clay and sand layers,', role: 'trunk', label: '完全倒装主干：系动词 were + 复数主语 layers' },
            { text: 'which recorded how communities carefully timed spring flooding to wash excess salt out of farmland', role: 'modifier', label: 'which 非限制性定语从句（含 how 宾语从句+不定式目的状语）' },
            { text: 'rather than letting fields turn barren.', role: 'modifier', label: '对比短语（rather than + 动名词）' }
          ],
          trunkSummary: 'Alternating clay and sand layers were even more telling.',
          modifierSummary: '“形容词比较级表语 + be + 较长主语”的完全倒装结构，既突出核心评价“Even more telling”，又顺畅引出长定语从句，避免头重脚轻。',
          gaokaoGrammarPoint: '【语法填空主谓一致+倒装】倒装句中系动词单复数看后面的真正主语（复数 layers → were）。',
          miniDrill: {
            prompt: '真题微练：Equally important ____ (be) the well-preserved pollen grains found inside the silt.',
            answer: 'were/are',
            tip: '表语 Equally important 置句首倒装，真正主语是复数 pollen grains，系动词用复数 were 或 are。'
          }
        },
        {
          id: 's04_03_syn3',
          sentence: 'Only when upstream streams migrated miles away did families gradually pack their bronze tools and relocate, leaving the desert to seal their handiwork like a time capsule.',
          zh: '直到上游支流改道迁徙到数英里之外，各户人家才渐渐收拾起青铜农具迁往别处，留下沙漠将他们的匠心工程封存如同一枚时间胶囊。',
          segments: [
            { text: 'Only when upstream streams migrated miles away', role: 'modifier', label: 'Only+时间状语从句置句首（触发主句部分倒装）' },
            { text: 'did families gradually pack their bronze tools and relocate,', role: 'trunk', label: '倒装主干：did + 主语 + 动词原形' },
            { text: 'leaving the desert to seal their handiwork like a time capsule.', role: 'modifier', label: '现在分词短语作结果状语' }
          ],
          trunkSummary: 'Families gradually packed their bronze tools and relocated.',
          modifierSummary: 'Only when... did families pack... 强调绿洲居民坚守水土直到水系彻底改道才不得不迁徙的坚韧历史。',
          gaokaoGrammarPoint: '【语法填空倒装+非谓语】1) Only + 状语从句放句首，主句助动词 did 提前；2) pack and relocate 均保持原形。',
          miniDrill: {
            prompt: '真题微练：Only when modern radar scanned the dunes ____ (do) archaeologists spot the hidden channels.',
            answer: 'did',
            tip: 'Only when 置句首且从句为过去时 scanned，主句助动词提前填 did。'
          }
        }
      ],
      questions: [
        {
          qNo: 28,
          score: 2.5,
          typeTag: '细节理解 · 文物保存机理',
          stem: 'Why did the ancient wooden sluice gates at Niya survive for 1,800 years?',
          options: [
            'A. They were built from rare stone rather than local wood.',
            'B. A thick layer of dry sand sealed them from air and dampness.',
            'C. Continuous mountain snowmelt kept them cool underwater.',
            'D. Local farmers coated them with modern chemical sealants.'
          ],
          answer: 'B',
          evidenceQuote: 'once the river course shifted and dry sand sealed the trenches under a three-meter blanket, oxygen and moisture vanished, leaving wood grain and tool marks remarkably intact.',
          paraphraseMap: 'sealed them from air and dampness ⇄ dry sand sealed the trenches... oxygen and moisture vanished',
          distractors: 'A 原文明确是木质水闸（wooden sluice gates）；C 河道改道干涸后才封存；D 现代化学涂料无中生有。',
          analysis: '因果细节题。第二段说明普通暴露木构件很快会腐烂，但河道改道后三米厚干沙将沟渠严密封盖，隔绝了氧气和水分（air and dampness），使木闸完好保存，故选 B。'
        },
        {
          qNo: 29,
          score: 2.5,
          typeTag: '细节理解 · 考古新发现',
          stem: 'What did researchers learn from the silt and soil layers inside the channels?',
          options: [
            'A. The exact military routes used by Han Dynasty soldiers.',
            'B. How farmers washed away harmful salt and grew diverse crops.',
            'C. That apricot trees could survive without any spring irrigation.',
            'D. Why Mediterranean aqueducts copied Silk-Road designs.'
          ],
          answer: 'B',
          evidenceQuote: 'Microscopic analysis of silt... revealed preserved pollen grains from barley, apricots, and mulberry trees. Even more telling were alternating clay and sand layers, which recorded how communities carefully timed spring flooding to wash excess salt out of farmland...',
          paraphraseMap: 'washed away harmful salt and grew diverse crops ⇄ pollen from barley, apricots, mulberry + timed spring flooding to wash excess salt out',
          distractors: 'A 原文仅谈农田灌溉与作物，未及军事路线；C 杏树花粉正是灌溉农业遗存，非无需春灌；D 原文第二段只拿地中海石渠作材质对比，未提谁抄谁。',
          analysis: '细节归纳题。第三段显示淤泥中的花粉证明当时种植大麦、杏树与桑树等多样作物，黏土与沙交替层记录了居民利用春汛洗盐排碱的农耕智慧，故选 B。'
        },
        {
          qNo: 30,
          score: 2.5,
          typeTag: '观点态度 · 专家核心论点',
          stem: 'What does Professor Liu Wenbo emphasize about ancient oasis communities?',
          options: [
            'A. They collapsed overnight due to an unexpected earthquake.',
            'B. They relied mainly on external grain shipments for survival.',
            'C. They practiced organized, long-term water management.',
            'D. They abandoned healthy farms out of fear of sandstorms.'
          ],
          answer: 'C',
          evidenceQuote: '“In fact, the engineering evidence shows centuries of deliberate water governance—rotating crop strips, cleaning silt ditches cooperatively, and adjusting gate heights as river levels rose or fell.”',
          paraphraseMap: 'practiced organized, long-term water management ⇄ centuries of deliberate water governance (rotating, cleaning cooperatively, adjusting gate heights)',
          distractors: 'A 与“rejects sudden disaster / gradually pack”相反；B 原文自产大麦等作物；D 仅当上游改道断水后才逐步迁徙。',
          analysis: '观点细节题。第四段刘文博教授批驳“绿洲因突发灾害瞬间崩溃”的刻板印象，强调遗迹证明了数百年来精妙协同的长期治水管理，故选 C。'
        },
        {
          qNo: 31,
          score: 2.5,
          typeTag: '段落主旨 · 结尾意义',
          stem: 'What is the main purpose of the last paragraph?',
          options: [
            'A. To show how ancient engineering informs modern dryland farming.',
            'B. To warn tourists against visiting fragile excavation sites.',
            'C. To compare Han Dynasty bronze tools with modern tractors.',
            'D. To argue that oasis orchards should move out of the desert.'
          ],
          answer: 'A',
          evidenceQuote: 'Today, regional hydrologists are studying these Han-and-Jin-era sluice proportions to design low-evaporation water channels for modern oasis orchards—proving that wisdom buried beneath shifting sands still holds answers for drylands facing warmer summers.',
          paraphraseMap: 'shows how ancient engineering informs modern dryland farming ⇄ studying Han-and-Jin-era sluice proportions to design low-evaporation channels for modern orchards',
          distractors: 'B、C、D 均非末段古为今用的主旨。',
          analysis: '段落主旨题。末段说明当代水文学家借鉴汉晋古闸比例设计低蒸发渠道服务现代果园，彰显古代考古智慧对现代干旱区农业的现实启示，故选 A。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 历史考古与文明智慧迁移 1',
          source: '这些埋藏于沙下的水渠见证了数个世纪以来先民的治水智慧。',
          reference: 'These water channels buried beneath the sand bear witness to centuries of ancient water-governance wisdom.',
          keyPoints: [
            { label: 'bear witness to', patterns: ['bear witness to'] },
            { label: 'buried beneath the sand', patterns: ['buried'] }
          ]
        },
        {
          directionLabel: '汉译英 · 历史考古与文明智慧迁移 2',
          source: '保护丝路遗址不仅是为了珍藏文物，也能为未来研究与生态农业提供答案。',
          reference: 'Safeguarding Silk Road relics not only preserves artifacts for future scholarship, but also offers answers for eco-farming.',
          keyPoints: [
            { label: 'safeguard relics for future scholarship', patterns: ['safeguard', 'scholarship'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-04 阅读理解 D 篇 · 议论文/科普思辨 (health_wellbeing)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_04',
      sectionKey: 'reading_d',
      topicKey: 'health_wellbeing',
      title: '超加工零食如何“劫持”饱腹信号（2025湖北新高考模拟卷（四） 阅读D篇）',
      stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Pick up a handful of salted almonds and compare them with a bag of cheese puffs bearing the exact same calorie count per serving. Even when numbers on the nutrition label match, most people finish the puffs in half the time and still reach for another snack an hour later. Nutritional physiologists say the difference is rarely a failure of willpower; rather, it lies in how ultra-processed foods bypass the body’s built-in braking system.

Human appetite is regulated by a careful conversation between the digestive tract and the brain. When we chew whole foods such as apples, roasted nuts, or steamed beans, tough plant fibers slow down every bite. As partially broken food moves down the small intestine, specialized cells gradually release satiety hormones—messages telling the brain that energy has arrived and the meal can wind down. This chemical signal typically takes fifteen to twenty minutes to reach full strength.

Ultra-processed snacks short-circuit that timeline. In factory formulations, natural cell walls and fibrous structures are ground down into fine powders, puffed with air, or blended with emulsifiers so they melt rapidly on the tongue. Food scientists even have a term for this rapid dissolve: “vanishing caloric density.” Because a cheese puff requires almost no chewing and passes swiftly from the stomach, a person can consume five hundred calories before the gut’s hormone alarm even finishes ringing.

Recent controlled feeding trials confirm this speed trap. When volunteers were offered meals matched closely for sugar, fat, protein, and fiber, those given ultra-processed dishes ate roughly five hundred extra calories per day simply because their eating rate rose dramatically. When researchers served identical ingredients in whole, lightly cooked textures instead, calorie intake dropped without anyone feeling deprived.

Does this mean every packaged snack must disappear from campus vending machines? Hardly. For busy students, convenient foods play a practical role. Still, understanding texture helps shift the blame away from moral weakness. Slowing down with crisp whole fruits, minimally processed yogurt, or crunchy nuts restores the vital pause that lets biology catch up with appetite.

32. Why do cheese puffs often leave people hungrier than salted almonds of equal calories?
A. Cheese puffs contain fewer printed ingredients on the nutrition label.
B. Their soft, fast-melting texture speeds up intake before fullness signals arrive.
C. Salted almonds carry artificial chemicals that block appetite hormones.
D. People deliberately eat smaller servings of cheese puffs during lunch.

33. What does the underlined term “short-circuit” in Paragraph 3 mean?
A. Strengthen and extend.
B. Measure accurately.
C. Disrupt or bypass.
D. Permanently repair.

34. What did the controlled feeding trials reveal?
A. Volunteers eating ultra-processed meals gained weight despite eating slower.
B. Matching sugar and fat levels eliminated differences in total calories eaten.
C. Whole food textures naturally lowered daily intake without leaving hunger.
D. Participants felt severely starved whenever given lightly cooked dishes.

35. What is the author’s attitude toward packaged snacks in the final paragraph?
A. Completely hostile.
B. Pragmatic and balanced.
C. Indifferent and doubtful.
D. Overly optimistic.`,
      sentences: [
        {
          id: 's04_04_s1',
          en: 'Nutritional physiologists say the difference is rarely a failure of willpower; rather, it lies in how ultra-processed foods bypass the body’s built-in braking system.',
          zh: '营养生理学家指出，这种差异很少归因于意志力薄弱；相反，关键在于超加工食品如何绕过了人体内置的“刹车系统”。',
          highlightWords: ['willpower', 'bypass']
        },
        {
          id: 's04_04_s2',
          en: 'When we chew whole foods such as apples, roasted nuts, or steamed beans, tough plant fibers slow down every bite.',
          zh: '当我们咀嚼苹果、烤坚果或蒸豆子等完整食物时，坚韧的植物纤维会放慢每一口的吞咽节奏。',
          highlightWords: ['chew', 'fiber']
        },
        {
          id: 's04_04_s3',
          en: 'As partially broken food moves down the small intestine, specialized cells gradually release satiety hormones—messages telling the brain that energy has arrived and the meal can wind down.',
          zh: '当部分嚼碎的食物进入小肠时，特化细胞会逐渐释放饱腹激素——这些信号告诉大脑能量已送达，一餐可以收尾了。',
          highlightWords: ['release', 'wind down']
        },
        {
          id: 's04_04_s4',
          en: 'In factory formulations, natural cell walls and fibrous structures are ground down into fine powders, puffed with air, or blended with emulsifiers so they melt rapidly on the tongue.',
          zh: '在工厂配方中，天然细胞壁和纤维结构被磨成细粉、充气膨化，或与乳化剂混合，使其在舌尖迅速融化。',
          highlightWords: ['blend', 'melt']
        },
        {
          id: 's04_04_s5',
          en: 'Because a cheese puff requires almost no chewing and passes swiftly from the stomach, a person can consume five hundred calories before the gut’s hormone alarm even finishes ringing.',
          zh: '由于芝士泡芙几乎无需咀嚼且很快排空出胃部，人往往在肠道激素警报响完之前就已经吃下了五百千卡热量。',
          highlightWords: ['consume', 'swiftly']
        },
        {
          id: 's04_04_s6',
          en: 'When volunteers were offered meals matched closely for sugar, fat, protein, and fiber, those given ultra-processed dishes ate roughly five hundred extra calories per day simply because their eating rate rose dramatically.',
          zh: '当受试者获供糖、脂、蛋白与纤维含量高度接近的餐食时，食用超加工菜肴的那组人每天多摄入约五百千卡，仅仅因为他们的进食速度急剧加快。',
          highlightWords: ['volunteer', 'extra']
        },
        {
          id: 's04_04_s7',
          en: 'When researchers served identical ingredients in whole, lightly cooked textures instead, calorie intake dropped without anyone feeling deprived.',
          zh: '而当研究人员改用完整、轻度烹调质地呈现相同食材时，热量摄入随之下滑，且无人感到挨饿或被剥夺满足感。',
          highlightWords: ['identical', 'deprived']
        },
        {
          id: 's04_04_s8',
          en: 'Still, understanding texture helps shift the blame away from moral weakness.',
          zh: '不过，理解食物物理质地的作用，有助于把责备从道德毅力不足上移开。',
          highlightWords: ['texture', 'moral']
        },
        {
          id: 's04_04_s9',
          en: 'Slowing down with crisp whole fruits, minimally processed yogurt, or crunchy nuts restores the vital pause that lets biology catch up with appetite.',
          zh: '借助脆爽整果、微加工酸奶或香脆坚果放慢进食节奏，能重新找回那个至关重要的缓冲间歇，让生理信号赶上食欲的步伐。',
          highlightWords: ['minimally', 'restore']
        }
      ],
      vocabNetwork: [
        {
          word: 'willpower',
          phonetic: '/ˈwɪlpaʊə(r)/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'n. 意志力，自制力（a failure of willpower）。',
          wordFamily: 'will (n. 意志) + power (n. 力量) → willpower (n. 不可数)',
          confusable: { pairs: 'willpower（意志力） vs. discipline（自律/纪律）', mnemonic: '内在的意志(will)+力量(power)=抗拒诱惑的意志力。' },
          synonyms: 'self-control, determination, grit, resolve',
          antonyms: 'weakness, surrender, indulgence',
          collocations: 'rely on willpower / test one’s willpower'
        },
        {
          word: 'bypass',
          phonetic: '/ˈbaɪpɑːs/',
          textbookRef: '人教版选择性必修二 Unit 3 P27',
          polysemyAndPos: 'v. 绕开，跳过（bypass the built-in braking system）；n. 旁路，绕行公路。',
          wordFamily: 'by (从旁) + pass (经过) → bypass (v./n.)',
          confusable: { pairs: 'bypass（绕开跳过） vs. surpass（超越）', mnemonic: 'by(从旁边擦肩而过)+pass → 绕开不经正门(bypass)。' },
          synonyms: 'skip, avoid, go around, evade',
          antonyms: 'confront, go through, trigger',
          collocations: 'bypass regulations / bypass signals'
        },
        {
          word: 'regulate',
          phonetic: '/ˈreɡjuleɪt/',
          textbookRef: '人教版选择性必修三 Unit 2 P18',
          polysemyAndPos: 'v. 调节，控制，规范（appetite is regulated by...）。',
          wordFamily: 'regulate (v.) → regulation (n. 规章；调节) → regular (adj. 规律的)',
          confusable: { pairs: 'regulate（调控/规范） vs. calculate（计算）', mnemonic: 'reg(规则)=按生理规则精准调控(regulate)。' },
          synonyms: 'control, adjust, balance, govern',
          antonyms: 'disrupt, deregulate, confuse',
          collocations: 'regulate appetite / regulate emotions'
        },
        {
          word: 'consume',
          phonetic: '/kənˈsjuːm/',
          textbookRef: '人教版选择性必修二 Unit 3 P26',
          polysemyAndPos: 'v. 吃下，摄入（consume five hundred calories）；消耗（能源/时间）。',
          wordFamily: 'consume (v.) → consumer (n. 消费者) → consumption (n. 消费；摄入量)',
          confusable: { pairs: 'consume（消耗/吃下） vs. assume（假定认为）', mnemonic: 'con(全)+sume(拿走吃光) → 消耗吃光(consume)；as-自己先拍脑袋想 → 假定(assume)。' },
          synonyms: 'eat, ingest, absorb, use up',
          antonyms: 'produce, conserve, fast',
          collocations: 'consume calories / time-consuming'
        },
        {
          word: 'identical',
          phonetic: '/aɪˈdentɪkl/',
          textbookRef: '人教版选择性必修一 Unit 4 P39',
          polysemyAndPos: 'adj. 完全相同的，一模一样的（identical ingredients 相同的食材）。',
          wordFamily: 'identity (n. 身份/同一性) → identify (v. 识别) → identical (adj.)',
          confusable: { pairs: 'identical（完全相同的） vs. individual（单独个人的）', mnemonic: '同卵双胞胎(identical twins) 身份标识(ID)几乎完全相同。' },
          synonyms: 'same, exact, matching, twin',
          antonyms: 'different, distinct, opposite',
          collocations: 'be identical to / identical twins'
        },
        {
          word: 'deprived',
          phonetic: '/dɪˈpraɪvd/',
          textbookRef: '人教版选择性必修四 Unit 4 P40',
          polysemyAndPos: 'adj. 感到匮乏的，被剥夺满足的（without anyone feeling deprived）。',
          wordFamily: 'deprive (v. 剥夺 deprive sb. of sth.) → deprived (adj.) → deprivation (n.)',
          confusable: { pairs: 'deprive（剥夺） vs. derive（源自获得）', mnemonic: 'de-(去掉)+prive(私有物) → 剥夺掉原本拥有的(deprive)；derive from（从中汲取源自）。' },
          synonyms: 'shortchanged, starved, lacking',
          antonyms: 'satisfied, fulfilled, nourished',
          collocations: 'feel deprived / sleep-deprived'
        },
        {
          word: 'texture',
          phonetic: '/ˈtekstʃə(r)/',
          textbookRef: '人教版选择性必修二 Unit 3 P29',
          polysemyAndPos: 'n. （食物的）口感质地，肌理（whole, lightly cooked textures）。',
          wordFamily: 'text (词根：编织) → texture (n. 质地/纹理)',
          confusable: { pairs: 'texture（质地口感） vs. lecture（讲座）', mnemonic: 't-exture 食物纤维交织出的口感质地。' },
          synonyms: 'consistency, structure, feel, grain',
          antonyms: 'liquid, smoothness',
          collocations: 'crunchy texture / food texture'
        },
        {
          word: 'pragmatic',
          phonetic: '/præɡˈmætɪk/',
          textbookRef: '人教版选择性必修四 Unit 5 P53',
          polysemyAndPos: 'adj. 务实的，讲究实际平衡的（pragmatic and balanced 态度的常见选项词）。',
          wordFamily: 'pragma (实务) → pragmatic (adj.) → pragmatically (adv.)',
          confusable: { pairs: 'pragmatic（务实的） vs. dramatic（戏剧性的）', mnemonic: 'p-rag-matic 实事求是办实事(practical → pragmatic)。' },
          synonyms: 'practical, realistic, sensible, down-to-earth',
          antonyms: 'idealistic, extreme, impractical',
          collocations: 'a pragmatic approach / pragmatic attitude'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_04_syn1',
          sentence: 'As partially broken food moves down the small intestine, specialized cells gradually release satiety hormones—messages telling the brain that energy has arrived and the meal can wind down.',
          zh: '当部分嚼碎的食物进入小肠时，特化细胞会逐渐释放饱腹激素——这些信号告诉大脑能量已送达，一餐可以收尾了。',
          segments: [
            { text: 'As partially broken food moves down the small intestine,', role: 'modifier', label: 'As 引导时间状语从句' },
            { text: 'specialized cells gradually release satiety hormones', role: 'trunk', label: '主干：主语+谓语+宾语' },
            { text: '—messages telling the brain that energy has arrived and the meal can wind down.', role: 'modifier', label: '同位语解释 hormones（含现在分词作定语+并列宾语从句）' }
          ],
          trunkSummary: 'Specialized cells release satiety hormones.',
          modifierSummary: '破折号用拟人化比喻 messages telling the brain... 将抽象的激素生理过程转化得通俗易懂。',
          gaokaoGrammarPoint: '【语法填空高频】telling... 现在分词短语作后置定语修饰 messages（信息主动告知大脑）；partially 为副词修饰过去分词 broken。',
          miniDrill: {
            prompt: '真题微练：Hormones act as chemical signals ____ (tell) the brain when to stop eating.',
            answer: 'telling',
            tip: 'signals 与 tell 为逻辑主动关系，填现在分词 telling 作后置定语。'
          }
        },
        {
          id: 's04_04_syn2',
          sentence: 'When volunteers were offered meals matched closely for sugar, fat, protein, and fiber, those given ultra-processed dishes ate roughly five hundred extra calories per day simply because their eating rate rose dramatically.',
          zh: '当受试者获供糖、脂、蛋白与纤维含量高度接近的餐食时，食用超加工菜肴的那组人每天多摄入约五百千卡，仅仅因为他们的进食速度急剧加快。',
          segments: [
            { text: 'When volunteers were offered meals matched closely for sugar, fat, protein, and fiber,', role: 'modifier', label: 'When 引导的时间状语从句（含过去分词短语 matched... 作后置定语）' },
            { text: 'those', role: 'trunk', label: '主干：替代复数人群的主语' },
            { text: 'given ultra-processed dishes', role: 'modifier', label: '过去分词短语作后置定语（被分到超加工菜肴的那组人）' },
            { text: 'ate roughly five hundred extra calories per day', role: 'trunk', label: '主干：谓语+宾语+频率状语' },
            { text: 'simply because their eating rate rose dramatically.', role: 'modifier', label: '原因状语从句' }
          ],
          trunkSummary: 'Those given ultra-processed dishes ate five hundred extra calories.',
          modifierSummary: '句中两处过去分词作后置定语（meals matched..., those given...）紧凑精准，实验对照条件与因果结论一目了然。',
          gaokaoGrammarPoint: '【语法填空双考】1) those given... 表示“那些被给予…的人”，被动关系用过去分词 given；2) rise 的过去式是不规则变化 rose。',
          miniDrill: {
            prompt: '真题微练：Volunteers ____ (serve) whole-food meals felt full much sooner.',
            answer: 'served',
            tip: 'Volunteers 与 serve 为被动关系（被提供餐食），填过去分词 served 作后置定语。'
          }
        },
        {
          id: 's04_04_syn3',
          sentence: 'Slowing down with crisp whole fruits, minimally processed yogurt, or crunchy nuts restores the vital pause that lets biology catch up with appetite.',
          zh: '借助脆爽整果、微加工酸奶或香脆坚果放慢进食节奏，能重新找回那个至关重要的缓冲间歇，让生理信号赶上食欲的步伐。',
          segments: [
            { text: 'Slowing down with crisp whole fruits, minimally processed yogurt, or crunchy nuts', role: 'trunk', label: '动名词短语作主语（视作单数）' },
            { text: 'restores the vital pause', role: 'trunk', label: '主干：第三人称单数谓语+宾语' },
            { text: 'that lets biology catch up with appetite.', role: 'modifier', label: 'that 引导定语从句修饰 pause' }
          ],
          trunkSummary: 'Slowing down restores the vital pause.',
          modifierSummary: '动名词短语作主语搭配单数谓语 restores，定语从句中的 catch up with 生动点出全文科学主旨。',
          gaokaoGrammarPoint: '【语法填空必考】动名词短语作主语，谓语用第三人称单数 restores；let + 宾语 + 动词原形 catch。',
          miniDrill: {
            prompt: '真题微练：Chewing crisp apples slowly ____ (allow) satiety signals enough time to reach the brain.',
            answer: 'allows',
            tip: '单个动名词短语作主语，一般现在时谓语用单数 allows。'
          }
        }
      ],
      questions: [
        {
          qNo: 32,
          score: 2.5,
          typeTag: '因果细节 · 机理对比',
          stem: 'Why do cheese puffs often leave people hungrier than salted almonds of equal calories?',
          options: [
            'A. Cheese puffs contain fewer printed ingredients on the nutrition label.',
            'B. Their soft, fast-melting texture speeds up intake before fullness signals arrive.',
            'C. Salted almonds carry artificial chemicals that block appetite hormones.',
            'D. People deliberately eat smaller servings of cheese puffs during lunch.'
          ],
          answer: 'B',
          evidenceQuote: 'they melt rapidly on the tongue... Because a cheese puff requires almost no chewing and passes swiftly from the stomach, a person can consume five hundred calories before the gut’s hormone alarm even finishes ringing.',
          paraphraseMap: 'soft, fast-melting texture speeds up intake before fullness signals arrive ⇄ melt rapidly on the tongue + consume 500 calories before the gut’s hormone alarm finishes ringing',
          distractors: 'A、D 与事实不符；C 把超加工食品的缺点强加给坚果，杏仁靠天然植物纤维放慢咀嚼而非人工化学物。',
          analysis: '因果细节题。第二、三段解释泡芙几乎无需咀嚼且迅速溶化，在肠道饱腹激素信号传到大脑之前就让人高速摄入过多热量，因此更容易再饿，故选 B。'
        },
        {
          qNo: 33,
          score: 2.5,
          typeTag: '词义猜测 · 隐喻动作',
          stem: 'What does the underlined term “short-circuit” in Paragraph 3 mean?',
          options: [
            'A. Strengthen and extend.',
            'B. Measure accurately.',
            'C. Disrupt or bypass.',
            'D. Permanently repair.'
          ],
          answer: 'C',
          evidenceQuote: 'it lies in how ultra-processed foods bypass the body’s built-in braking system... Ultra-processed snacks short-circuit that timeline.',
          paraphraseMap: 'short-circuit ⇄ bypass the body’s built-in braking system / skip the 15-20 minute timeline',
          distractors: 'short-circuit 原意“使短路”，此处喻指打断并绕过正常的饱腹计时信号，A“加强延长”、B“精确测量”、D“永久修复”均误。',
          analysis: '词义猜测题。结合首段“bypass the body’s built-in braking system”及第三段解释泡芙跳过了15到20分钟信号传送时间线，可知 short-circuit 意为“打断或绕过（disrupt or bypass）”，故选 C。'
        },
        {
          qNo: 34,
          score: 2.5,
          typeTag: '细节理解 · 对照实验结论',
          stem: 'What did the controlled feeding trials reveal?',
          options: [
            'A. Volunteers eating ultra-processed meals gained weight despite eating slower.',
            'B. Matching sugar and fat levels eliminated differences in total calories eaten.',
            'C. Whole food textures naturally lowered daily intake without leaving hunger.',
            'D. Participants felt severely starved whenever given lightly cooked dishes.'
          ],
          answer: 'C',
          evidenceQuote: 'When researchers served identical ingredients in whole, lightly cooked textures instead, calorie intake dropped without anyone feeling deprived.',
          paraphraseMap: 'whole food textures naturally lowered daily intake without leaving hunger ⇄ whole, lightly cooked textures... calorie intake dropped without anyone feeling deprived',
          distractors: 'A 吃超加工食品者进食速度更快而非更慢；B 匹配营养素后热量差依然达到每天500千卡；D 与“without anyone feeling deprived”相反。',
          analysis: '细节理解题。第四段表明即使糖脂蛋白纤维完全匹配，超加工质地仍使进食变快、热量多出500千卡；而换成完整轻烹质地后，热量自然下降且无人觉得饥饿，故选 C。'
        },
        {
          qNo: 35,
          score: 2.5,
          typeTag: '观点态度 · 末段立场',
          stem: 'What is the author’s attitude toward packaged snacks in the final paragraph?',
          options: [
            'A. Completely hostile.',
            'B. Pragmatic and balanced.',
            'C. Indifferent and doubtful.',
            'D. Overly optimistic.'
          ],
          answer: 'B',
          evidenceQuote: 'Does this mean every packaged snack must disappear from campus vending machines? Hardly. For busy students, convenient foods play a practical role. Still, understanding texture helps...',
          paraphraseMap: 'pragmatic and balanced ⇄ Hardly (disappear) + play a practical role + Still, slowing down with whole fruits restores the pause',
          distractors: 'A“完全敌视”、C“冷漠怀疑”、D“盲目乐观”均未能准确体现作者既认可便捷价值又提倡搭配整果减速的理性平衡态度。',
          analysis: '观点态度题。末段作者反问是否要把包装零食彻底清出校园，紧接着给出否定回答并承认其对忙碌学生的实用价值，同时建议用完整水果、坚果放慢进食，态度务实且客观平衡（pragmatic and balanced），故选 B。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 健康饮食与生理认知迁移 1',
          source: '用脆爽的完整水果替代超加工零食，有助于养成均衡健康的生活方式。',
          reference: 'Replacing ultra-processed snacks with crisp whole fruits helps cultivate a balanced and healthy lifestyle.',
          keyPoints: [
            { label: 'cultivate a balanced and healthy lifestyle', patterns: ['balanced', 'healthy lifestyle'] }
          ]
        },
        {
          directionLabel: '汉译英 · 健康饮食与生理认知迁移 2',
          source: '细嚼慢咽地享用日常膳食能够有效维持稳定的营养吸收。',
          reference: 'Chewing daily meals slowly can effectively maintain steady nutrition absorption.',
          keyPoints: [
            { label: 'maintain steady nutrition', patterns: ['maintain', 'nutrition'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-05 七选五 · 媒介素养 (social_media_literacy)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_05',
      sectionKey: 'seven_choose_five',
      topicKey: 'social_media_literacy',
      title: '摆脱短视频“无限刷屏”的五个实操步骤（2025湖北新高考模拟卷（四） 七选五）',
      stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Practical Steps to Break the Infinite-Scroll Loop

Have you ever unlocked your phone just to check tomorrow’s weather, only to look up forty minutes later wondering how you ended up watching thirty clips of cats playing pianos? You are not alone. ___36___ Fortunately, reshaping your daily environment works far better than relying on sheer willpower alone.

• Switch your screen to grayscale in the evening.
Social platforms are carefully engineered with bright reds and glowing badges that signal urgency to the brain’s reward center. Turning on your phone’s color-filter mode after 20:00 drains the visual candy out of every thumbnail. ___37___

• Move the charger out of reach of your bed.
Keeping a phone on your pillow invites late-night scrolling and steals the first thirty minutes of your morning before your feet even touch the floor. Place your charging cable on a desk across the room or in the hallway, and buy a cheap, ordinary alarm clock. ___38___

• ___39___
Most impulsive scrolling happens during tiny “in-between” moments—waiting for a bus, standing in a cafeteria line, or taking a five-minute break between homework sets. Keep a pocket novel, vocabulary cards, or a small sketchbook in your backpack so your hands have an immediate offline option whenever boredom hits.

• Batch notifications into two daily windows.
Every buzzing alert fractures attention, even if you never tap the message. Turn off banners for entertainment apps and schedule two short check-in windows—say, at noon and after dinner. ___40___ Instead, you decide when to step into the digital stream and when to step back onto dry land.

A. Prepare a low-effort “boredom replacement” in advance.
B. Delete all study and dictionary apps from your smartphone.
C. Infinite feeds are deliberately designed to remove natural stopping cues.
D. Once videos look dull and gray, closing the app feels surprisingly effortless.
E. As a result, you stay up even later checking weather forecasts repeatedly.
F. Putting physical distance between you and the screen protects both sleep and focus.
G. When alerts wait silently for you, you stop reacting to every digital tap on the shoulder.`,
      optionsPool: [
        'A. Prepare a low-effort “boredom replacement” in advance.',
        'B. Delete all study and dictionary apps from your smartphone.',
        'C. Infinite feeds are deliberately designed to remove natural stopping cues.',
        'D. Once videos look dull and gray, closing the app feels surprisingly effortless.',
        'E. As a result, you stay up even later checking weather forecasts repeatedly.',
        'F. Putting physical distance between you and the screen protects both sleep and focus.',
        'G. When alerts wait silently for you, you stop reacting to every digital tap on the shoulder.'
      ],
      sentences: [
        {
          id: 's04_05_s1',
          en: 'Have you ever unlocked your phone just to check tomorrow’s weather, only to look up forty minutes later wondering how you ended up watching thirty clips of cats playing pianos?',
          zh: '你是否曾解锁手机只是想看一眼明天的天气，结果四十分钟后抬起头，纳闷自己怎么刷起了三十条猫咪弹钢琴的短视频？',
          highlightWords: ['unlock', 'clip']
        },
        {
          id: 's04_05_s2',
          en: '[36] Fortunately, reshaping your daily environment works far better than relying on sheer willpower alone.',
          zh: '[36] 幸运的是，重塑日常环境比单靠纯粹的意志力有效得多。',
          highlightWords: ['reshape', 'environment']
        },
        {
          id: 's04_05_s3',
          en: 'Turning on your phone’s color-filter mode after 20:00 drains the visual candy out of every thumbnail. [37]',
          zh: '晚上八点后开启手机的灰度滤镜模式，能抽干每一张视频缩略图里的视觉诱惑。[37]',
          highlightWords: ['drain', 'thumbnail']
        },
        {
          id: 's04_05_s4',
          en: 'Place your charging cable on a desk across the room or in the hallway, and buy a cheap, ordinary alarm clock. [38]',
          zh: '把充电线放在房间另一头的书桌上或走廊里，再买一只普通的平价闹钟。[38]',
          highlightWords: ['ordinary']
        },
        {
          id: 's04_05_s5',
          en: '[39] Most impulsive scrolling happens during tiny “in-between” moments—waiting for a bus, standing in a cafeteria line, or taking a five-minute break between homework sets.',
          zh: '[39] 大多数冲动刷屏都发生在零碎的“间隙时刻”——等公交、在食堂排队，或者做完一套作业后休息五分钟的时候。',
          highlightWords: ['impulsive']
        },
        {
          id: 's04_05_s6',
          en: 'Keep a pocket novel, vocabulary cards, or a small sketchbook in your backpack so your hands have an immediate offline option whenever boredom hits.',
          zh: '在书包里常备一本口袋小说、单词卡或小速写本，这样每当无聊袭来时，你的双手立刻就有了一个离线选择。',
          highlightWords: ['offline', 'boredom']
        },
        {
          id: 's04_05_s7',
          en: 'Every buzzing alert fractures attention, even if you never tap the message.',
          zh: '每一声震动提醒都会割裂注意力，哪怕你根本没有点开那条消息。',
          highlightWords: ['fracture', 'alert']
        },
        {
          id: 's04_05_s8',
          en: '[40] Instead, you decide when to step into the digital stream and when to step back onto dry land.',
          zh: '[40] 相反，是由你来决定何时踏入信息流，又何时退回清醒的陆地。',
          highlightWords: ['stream']
        }
      ],
      vocabNetwork: [
        {
          word: 'reshape',
          phonetic: '/ˌriːˈʃeɪp/',
          textbookRef: '人教版必修二 Unit 3 P32',
          polysemyAndPos: 'v. 重塑，改造（reshaping your daily environment）。',
          wordFamily: 'shape (n./v. 塑造) → reshape (v. 重塑)',
          confusable: { pairs: 'reshape（重塑格局） vs. escape（逃离）', mnemonic: 're-(重新)+shape(塑形) → 重新调整生活环境习惯。' },
          synonyms: 'redesign, reorganize, alter, transform',
          antonyms: 'preserve, leave unchanged',
          collocations: 'reshape habits / reshape the environment'
        },
        {
          word: 'sheer',
          phonetic: '/ʃɪə(r)/',
          textbookRef: '人教版选择性必修三 Unit 4 P40',
          polysemyAndPos: 'adj. 纯粹的，十足的（sheer willpower alone 纯粹靠意志力）。',
          wordFamily: 'sheer (adj./adv.) → sheerly (adv.)',
          confusable: { pairs: 'sheer（纯粹十足的） vs. cheer（欢呼）', mnemonic: 'sh-eer 纯粹凭一腔硬气(sheer willpower)。' },
          synonyms: 'pure, utter, complete, absolute',
          antonyms: 'partial, mixed',
          collocations: 'sheer willpower / out of sheer curiosity'
        },
        {
          word: 'badge',
          phonetic: '/bædʒ/',
          textbookRef: '人教版必修一 Unit 1 P16',
          polysemyAndPos: 'n. 小红点提示角标（glowing badges）；徽章，证章。',
          wordFamily: 'badge (n.)',
          confusable: { pairs: 'badge（徽章/角标） vs. budget（预算）', mnemonic: '胸前或图标右上角戴的小徽章(badge)。' },
          synonyms: 'tag, marker, emblem, symbol',
          antonyms: 'blank space',
          collocations: 'notification badge / wear a volunteer badge'
        },
        {
          word: 'effortless',
          phonetic: '/ˈefətləs/',
          textbookRef: '人教版选择性必修一 Unit 2 P16',
          polysemyAndPos: 'adj. 毫不费力的，轻松自然的（closing the app feels effortless）。',
          wordFamily: 'effort (n. 努力) → effortless (adj.) → effortlessly (adv.)',
          confusable: { pairs: 'effortless（轻松不费力的） vs. endless（无尽的）', mnemonic: 'effort(力气)+less(不用) → 不费吹灰之力。' },
          synonyms: 'easy, painless, smooth, natural',
          antonyms: 'strenuous, exhausting, difficult',
          collocations: 'seem effortless / effortless control'
        },
        {
          word: 'impulsive',
          phonetic: '/ɪmˈpʌlsɪv/',
          textbookRef: '人教版选择性必修三 Unit 2 P18',
          polysemyAndPos: 'adj. 冲动的，一时起意的（impulsive scrolling 冲动刷屏）。',
          wordFamily: 'impulse (n. 冲动) → impulsive (adj.) → impulsively (adv.)',
          confusable: { pairs: 'impulsive（冲动下意识的） vs. compulsory（强制的）', mnemonic: 'im(向内)+puls(推一把) → 脑子一热被推着做=冲动的(impulsive)。' },
          synonyms: 'spontaneous, unthinking, rash, automatic',
          antonyms: 'deliberate, thoughtful, calculated',
          collocations: 'impulsive buying / resist impulsive urges'
        },
        {
          word: 'fracture',
          phonetic: '/ˈfræktʃə(r)/',
          textbookRef: '人教版选择性必修二 Unit 5 P52',
          polysemyAndPos: 'v. 【熟词生义】打碎，割裂（fractures attention 割裂注意力）；n. 骨折，裂缝。',
          wordFamily: 'fract (词根：碎裂) → fracture (v./n.) → fragment (n. 碎片)',
          confusable: { pairs: 'fracture（打碎/骨折） vs. feature（特征）', mnemonic: 'fract(碎)=像分数(fraction)一样把完整专注力切碎(fracture)。' },
          synonyms: 'shatter, split, interrupt, disrupt',
          antonyms: 'unify, sustain, mend',
          collocations: 'fracture focus / bone fracture'
        },
        {
          word: 'deliberately',
          phonetic: '/dɪˈlɪbərətli/',
          textbookRef: '人教版选择性必修三 Unit 2 P17',
          polysemyAndPos: 'adv. 刻意地，故意设计地（deliberately designed to...）。',
          wordFamily: 'deliberate (adj.) → deliberately (adv.)',
          confusable: { pairs: 'deliberately（刻意故意地） vs. accidentally（意外地）', mnemonic: '与 accidentally 反义，指有明确企图地刻意设计。' },
          synonyms: 'intentionally, purposefully, knowingly',
          antonyms: 'accidentally, unintentionally',
          collocations: 'deliberately designed / set aside deliberately'
        },
        {
          word: 'offline',
          phonetic: '/ˌɒfˈlaɪn/',
          textbookRef: '人教版必修二 Unit 3 P30',
          polysemyAndPos: 'adj./adv. 离线的，线下的（an immediate offline option）。',
          wordFamily: 'off (离开) + line (网络连线) → offline (adj./adv.)',
          confusable: { pairs: 'offline（离线/线下） vs. online（在线/线上）', mnemonic: '脱离网线(off the line)的线下纸质替代活动。' },
          synonyms: 'unplugged, disconnected, in-person',
          antonyms: 'online, connected, virtual',
          collocations: 'offline hobbies / go offline'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_05_syn1',
          sentence: 'Have you ever unlocked your phone just to check tomorrow’s weather, only to look up forty minutes later wondering how you ended up watching thirty clips of cats playing pianos?',
          zh: '你是否曾解锁手机只是想看一眼明天的天气，结果四十分钟后抬起头，纳闷自己怎么刷起了三十条猫咪弹钢琴的短视频？',
          segments: [
            { text: 'Have you ever unlocked your phone just to check tomorrow’s weather,', role: 'trunk', label: '主干：现在完成时一般疑问句+目的状语' },
            { text: 'only to look up forty minutes later', role: 'modifier', label: 'only to do 不定式表出乎意料的结果' },
            { text: 'wondering how you ended up watching thirty clips of cats playing pianos?', role: 'modifier', label: '现在分词短语作伴随状语（含 how 宾语从句 + end up doing）' }
          ],
          trunkSummary: 'Have you ever unlocked your phone to check the weather, only to look up forty minutes later?',
          modifierSummary: 'only to look up... 完美表达“本想查天气，结果却意料之外刷了四十分钟”的普遍痛点，紧扣读者共鸣。',
          gaokaoGrammarPoint: '【语法填空双高频】1) only to do 表令人意外或遗憾的结果；2) end up doing sth. 结果竟然做起某事。',
          miniDrill: {
            prompt: '真题微练：He picked up his phone for a quick glance, only ____ (find) an hour had slipped away.',
            answer: 'to find',
            tip: 'only + 不定式 to find 表示出乎预料的结果。'
          }
        },
        {
          id: 's04_05_syn2',
          sentence: 'Keep a pocket novel, vocabulary cards, or a small sketchbook in your backpack so your hands have an immediate offline option whenever boredom hits.',
          zh: '在书包里常备一本口袋小说、单词卡或小速写本，这样每当无聊袭来时，你的双手立刻就有了一个离线选择。',
          segments: [
            { text: 'Keep a pocket novel, vocabulary cards, or a small sketchbook in your backpack', role: 'trunk', label: '祈使句主干（动词+并列宾语+地点状语）' },
            { text: 'so your hands have an immediate offline option', role: 'modifier', label: 'so 引导结果/目的状语从句' },
            { text: 'whenever boredom hits.', role: 'modifier', label: 'whenever 引导时间/让步状语从句' }
          ],
          trunkSummary: 'Keep a pocket novel, cards, or a sketchbook in your backpack.',
          modifierSummary: '祈使句建议明确具体，so... whenever... 层层推进说明该物理准备如何在关键几秒替代刷手机冲动。',
          gaokaoGrammarPoint: '【语法填空必考】whenever = no matter when 引导时间状语从句，从句用一般现在时表普遍情况。',
          miniDrill: {
            prompt: '真题微练：Reach for a paper book ____ (when/whenever) you feel the urge to scroll.',
            answer: 'whenever',
            tip: '表示“无论何时产生刷屏冲动”，用连词 whenever。'
          }
        }
      ],
      questions: [
        {
          qNo: 36,
          score: 2.5,
          typeTag: '段中衔接 · 原因解释',
          stem: '36. 空格位于首段中部：You are not alone. ___36___ Fortunately, reshaping your daily environment...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'C',
          evidenceQuote: 'You are not alone... Fortunately, reshaping your daily environment works far better than relying on sheer willpower alone.',
          paraphraseMap: 'why people lose 40 minutes scrolling ⇄ C. Infinite feeds are deliberately designed to remove natural stopping cues.',
          distractors: 'E（结果睡得更晚）逻辑错位且未解释为何陷入刷屏循环。',
          analysis: '因果解释题。前两句描述大家都会不知不觉刷屏40分钟，C 项点明原因——“无限下拉信息流就是被刻意设计成消除自然停顿提示的”，继而顺接“Fortunately, reshaping your daily environment...”，故选 C。'
        },
        {
          qNo: 37,
          score: 2.5,
          typeTag: '段尾承接 · 措施效果',
          stem: '37. 空格位于第二段末：Turning on your phone’s color-filter mode after 20:00 drains the visual candy out of every thumbnail. ___37___',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'D',
          evidenceQuote: 'Switch your screen to grayscale in the evening... drains the visual candy out of every thumbnail.',
          paraphraseMap: 'grayscale / drains the visual candy ⇄ D. Once videos look dull and gray, closing the app feels surprisingly effortless.',
          distractors: 'D 中的“dull and gray”精准照应小标题“grayscale”及前句“drains the visual candy”，说明灰度模式产生的直接效果，故选 D。',
          analysis: '语义顺承题。该段建议夜间开启灰度模式抽干缩略图色彩诱惑，D 项紧承其后说明结果：“一旦视频变得灰暗乏味，关掉应用就变得出奇轻松”，故选 D。'
        },
        {
          qNo: 38,
          score: 2.5,
          typeTag: '段尾总结 · 措施收益',
          stem: '38. 空格位于第三段末：Place your charging cable on a desk across the room or in the hallway, and buy a cheap, ordinary alarm clock. ___38___',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'F',
          evidenceQuote: 'invites late-night scrolling and steals the first thirty minutes of your morning... Place your charging cable on a desk across the room...',
          paraphraseMap: 'cable across the room / late-night scrolling & morning ⇄ F. Putting physical distance between you and the screen protects both sleep and focus.',
          distractors: 'F 中“physical distance”照应把充电线放在屋子另一头或走廊，“sleep and focus”照应前句熬夜刷屏与清晨专注，故选 F。',
          analysis: '段落总结题。第三段建议把充电线移出床边并改用普通闹钟，F 项总结这一物理隔离做法的双重益处——既保护睡眠又守住晨间专注，故选 F。'
        },
        {
          qNo: 39,
          score: 2.5,
          typeTag: '小标题匹配 · 祈使句概括',
          stem: '39. 空格为第四段小标题：• ___39___ Most impulsive scrolling happens during tiny “in-between” moments...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'A',
          evidenceQuote: 'Keep a pocket novel, vocabulary cards, or a small sketchbook in your backpack so your hands have an immediate offline option whenever boredom hits.',
          paraphraseMap: 'immediate offline option whenever boredom hits ⇄ A. Prepare a low-effort “boredom replacement” in advance.',
          distractors: 'B（删掉所有学习与词典应用）与段内备好单词卡、口袋书的内容完全背离。',
          analysis: '小标题题。该段讲述在书包提前放好口袋小说、单词卡或速写本以应对等车排队的无聊间隙，A 项“提前准备低门槛的‘无聊替代品’”以祈使句精准概括全段，故选 A。'
        },
        {
          qNo: 40,
          score: 2.5,
          typeTag: '段中照应 · 对比句衔接',
          stem: '40. 空格位于末段中部：...schedule two short check-in windows—say, at noon and after dinner. ___40___ Instead, you decide when to step into the digital stream...',
          options: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          answer: 'G',
          evidenceQuote: 'Every buzzing alert fractures attention... Turn off banners... schedule two short check-in windows... Instead, you decide when to step into the digital stream',
          paraphraseMap: 'schedule two check-in windows / Instead you decide ⇄ G. When alerts wait silently for you, you stop reacting to every digital tap on the shoulder.',
          distractors: 'G 中“alerts wait silently for you”精准承接关闭弹窗、分批查看的安排，“stop reacting”与后句“Instead, you decide...”形成强烈主被动对比，故选 G。',
          analysis: '逻辑衔接题。前句建议关掉即时弹窗、固定每日两次集中查看窗口，G 项承接说明这样消息就会静静等你，你不再对每一次电子提醒条件反射，自然引出后句“Instead, you decide...”，故选 G。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 媒介素养与数字自律迁移 1',
          source: '在这个容易分心的时代，我们需要刻意留出离线时段以夺回深度专注力。',
          reference: 'In an age of distraction, we need to set aside phone-free hours deliberately to reclaim deep focus.',
          keyPoints: [
            { label: 'reclaim deep focus in an age of distraction', patterns: ['reclaim', 'deep focus'] }
          ]
        },
        {
          directionLabel: '汉译英 · 媒介素养与数字自律迁移 2',
          source: '聪明的数字公民懂得珍视真实的面对面陪伴，胜过屏幕上的虚拟点赞。',
          reference: 'Thoughtful digital citizens know how to value genuine face-to-face presence over virtual likes on screens.',
          keyPoints: [
            { label: 'value genuine presence over virtual likes', patterns: ['genuine', 'virtual likes'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-06 完形填空 · 乡村振兴 (rural_revitalization)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_06',
      sectionKey: 'cloze',
      topicKey: 'rural_revitalization',
      title: '恩施山村大棚里的太阳能传感器（2025湖北新高考模拟卷（四） 完形填空）',
      stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。

Mist hung low over the terraced hills of Enshi when twenty-four-year-old Zhou Wen returned from agricultural college with a toolbox and a cardboard box of solar sensors. For generations, her mountain village had ___41___ high-altitude winter berries and early tea shoots, yet sudden night frosts often wiped out weeks of patient care before dawn.

When Zhou proposed wiring tiny wireless thermometers inside the plastic greenhouses, several older farmers shook their heads. Uncle Chen, whose family had tended terraced slopes for forty years, ___42___ his cap and muttered, “Soil listens to calloused hands, not little plastic boxes.” He worried the fragile gadgets would ___43___ in the damp mountain air or cost more than a season’s harvest.

Rather than arguing, Zhou ___44___ to install three trial sensors in her parents’ own greenhouse first. Powered by palm-sized solar panels, the devices measured air temperature and soil moisture every ten minutes, sending quiet readings directly to a basic phone app. One freezing Tuesday in late November, at 2:40 a.m., an urgent alert ___45___ Zhou awake: the temperature inside Greenhouse Two had dipped to 1°C.

Zhou pulled on her boots, grabbed Uncle Chen’s hand-cranked flashlight, and hurried down the muddy path with her father to roll down the extra thermal blankets. By sunrise, frost coated the outer plastic like silver glass, yet the tender berry blossoms inside remained ___46___. Learning what had happened overnight, Uncle Chen stepped into the greenhouse, gently touched a blooming flower, and fell ___47___ for a long moment.

Later that afternoon, he knocked on Zhou’s door with a hot mug of roasted ginger tea and a simple ___48___: “Can you show me how those sensors read my lower terrace?” Within two weeks, twelve households had ___49___ the smart alert network, sharing simple voice warnings across their village group chat whenever cold fronts approached.

With steadier yields and fewer losses, the cooperative began ___50___ crisp winter strawberries online to city buyers along the Yangtze. Every weekend, curious visitors also drove up the winding road to ___51___ fresh berries and learn how mountain traditions teamed up with green technology.

Standing beside a row of glowing red fruit, Uncle Chen now ___52___ explains the solar monitors to touring families, calling them “the village’s electronic night watchmen.” Seeing old experience and new knowledge ___53___ side by side, Zhou realized that revitalizing a hometown rarely means replacing the past; it means giving hardworking hands better ___54___ to protect what they love and let rural life ___55___ with fresh hope.

41. A. hidden       B. grown         C. imported     D. wasted
42. A. adjusted     B. burned        C. threw        D. sold
43. A. multiply     B. shine         C. fail         D. float
44. A. refused      B. offered       C. forgot       D. hesitated
45. A. sang         B. shook         C. buzzed       D. whispered
46. A. frozen       B. unharmed      C. empty        D. dark
47. A. asleep       B. silent        C. ill          D. behind
48. A. request      B. excuse        C. warning      D. joke
49. A. left         B. doubted       C. joined       D. blocked
50. A. cooking      B. burying       C. shipping     D. hiding
51. A. pick         B. paint         C. repair       D. guard
52. A. nervously    B. proudly       C. secretly     D. coldly
53. A. argue        B. vanish        C. work         D. compete
54. A. excuses      B. barriers      C. tools        D. rumors
55. A. bloom        B. pause         C. shrink       D. fade`,
      sentences: [
        {
          id: 's04_06_s1',
          en: 'For generations, her mountain village had [41:grown] high-altitude winter berries and early tea shoots, yet sudden night frosts often wiped out weeks of patient care before dawn.',
          zh: '世世代代以来，她的山村一直种植高山冬草莓与早春茶芽，但突如其来的夜霜常常在黎明前毁掉数周的悉心照料。',
          highlightWords: ['terraced', 'wipe out']
        },
        {
          id: 's04_06_s2',
          en: 'Uncle Chen, whose family had tended terraced slopes for forty years, [42:adjusted] his cap and muttered, “Soil listens to calloused hands, not little plastic boxes.”',
          zh: '家族已耕耘梯田坡地四十年的陈大叔扶正帽子喃喃说道：“土地只听长满老茧的手，不听那些小塑料盒子。”',
          highlightWords: ['tend', 'mutter']
        },
        {
          id: 's04_06_s3',
          en: 'Rather than arguing, Zhou [44:offered] to install three trial sensors in her parents’ own greenhouse first.',
          zh: '周雯没有争辩，而是主动提出先在自己父母家的大棚里安装三个试用传感器。',
          highlightWords: ['trial']
        },
        {
          id: 's04_06_s4',
          en: 'One freezing Tuesday in late November, at 2:40 a.m., an urgent alert [45:buzzed] Zhou awake: the temperature inside Greenhouse Two had dipped to 1°C.',
          zh: '十一月下旬一个寒冷周二的凌晨2点40分，一条紧急警报震动把周雯叫醒：二号大棚内的温度已骤降至1℃。',
          highlightWords: ['alert', 'dip']
        },
        {
          id: 's04_06_s5',
          en: 'By sunrise, frost coated the outer plastic like silver glass, yet the tender berry blossoms inside remained [46:unharmed].',
          zh: '日出时分，寒霜像银玻璃般覆满棚外薄膜，但棚内娇嫩的草莓花蕾却完好无损。',
          highlightWords: ['blossom', 'coat']
        },
        {
          id: 's04_06_s6',
          en: 'Later that afternoon, he knocked on Zhou’s door with a hot mug of roasted ginger tea and a simple [48:request]: “Can you show me how those sensors read my lower terrace?”',
          zh: '当天下午晚些时候，他端着一大杯滚烫的烤姜茶敲响了周雯的家门，提出了一个朴素的请求：“你能教我怎么用那些传感器测我家下边那块梯田吗？”',
          highlightWords: ['terrace']
        },
        {
          id: 's04_06_s7',
          en: 'With steadier yields and fewer losses, the cooperative began [50:shipping] crisp winter strawberries online to city buyers along the Yangtze.',
          zh: '随着产量更稳、损失减少，合作社开始通过电商把脆甜的冬草莓冷链发往长江沿线的城市买家手中。',
          highlightWords: ['yield', 'cooperative']
        },
        {
          id: 's04_06_s8',
          en: 'Standing beside a row of glowing red fruit, Uncle Chen now [52:proudly] explains the solar monitors to touring families, calling them “the village’s electronic night watchmen.”',
          zh: '站在成排鲜红诱人的果实旁，陈大叔如今自豪地向来访的游客家庭讲解这些太阳能监测仪，亲切地称它们是“村里的电子守夜人”。',
          highlightWords: ['monitor']
        },
        {
          id: 's04_06_s9',
          en: 'Seeing old experience and new knowledge [53:work] side by side, Zhou realized that revitalizing a hometown rarely means replacing the past; it means giving hardworking hands better [54:tools] to protect what they love and let rural life [55:bloom] with fresh hope.',
          zh: '看着老经验与新知识并肩发挥作用，周雯明白，振兴家乡绝非取代过去，而是为勤劳的双手递上更好的工具，去守护心之所爱，让乡村生活绽放出崭新的希望。',
          highlightWords: ['revitalize']
        }
      ],
      vocabNetwork: [
        {
          word: 'wipe out',
          phonetic: '/waɪp aʊt/',
          textbookRef: '人教版必修一 Unit 4 P54',
          polysemyAndPos: 'v-phr. 彻底摧毁，使颗粒无收（frosts wiped out weeks of care）。',
          wordFamily: 'wipe (v. 擦除) → wipe out (彻底毁灭/消除)',
          confusable: { pairs: 'wipe out（彻底毁坏/抹除） vs. wear out（磨破/使精疲力竭）', mnemonic: '用抹布一下子抹干净(wipe out) = 毁得一干二净。' },
          synonyms: 'destroy, ruin, sweep away, ruin completely',
          antonyms: 'preserve, protect, revive',
          collocations: 'wipe out crops / wipe out poverty'
        },
        {
          word: 'tend',
          phonetic: '/tend/',
          textbookRef: '人教版选择性必修一 Unit 5 P50',
          polysemyAndPos: 'v. 【熟词生义】照料，耕耘看护（tended terraced slopes 照料梯田坡地）；往往会（tend to do）。',
          wordFamily: 'tend (v.) → tendency (n. 趋势/倾向)',
          confusable: { pairs: 'tend（照料/倾向） vs. attend（出席/护理）', mnemonic: 'tend crops/gardens 用心伸手照料田地；attend a meeting 出席会议。' },
          synonyms: 'care for, cultivate, look after, nurture',
          antonyms: 'neglect, abandon',
          collocations: 'tend the fields / tend to happen'
        },
        {
          word: 'dip',
          phonetic: '/dɪp/',
          textbookRef: '人教版选择性必修三 Unit 3 P28',
          polysemyAndPos: 'v. （温度/数值）骤降，轻微下沉（dipped to 1°C）；蘸一下。',
          wordFamily: 'dip (v./n. dipped-dipping)',
          confusable: { pairs: 'dip（小幅下降/蘸取） vs. drop（大幅掉落）', mnemonic: '温度计水银柱往下蘸探一下(dip to 1°C)。' },
          synonyms: 'drop, fall, slip, decline',
          antonyms: 'rise, climb, soar',
          collocations: 'dip below zero / dip into savings'
        },
        {
          word: 'tender',
          phonetic: '/ˈtendə(r)/',
          textbookRef: '人教版选择性必修二 Unit 3 P28',
          polysemyAndPos: 'adj. 娇嫩脆弱的（tender berry blossoms）；温柔体贴的（in a tender voice）。',
          wordFamily: 'tender (adj.) → tenderly (adv. 温柔地) → tenderness (n.)',
          confusable: { pairs: 'tender（娇嫩/温柔） vs. slender（苗条纤细）', mnemonic: '花蕾幼苗温柔娇嫩(tender)。' },
          synonyms: 'delicate, fragile, soft, gentle',
          antonyms: 'tough, hardy, harsh',
          collocations: 'tender shoots / tender smile'
        },
        {
          word: 'yield',
          phonetic: '/jiːld/',
          textbookRef: '人教版选择性必修一 Unit 5 P51',
          polysemyAndPos: 'n. 农业产量，收成（steadier yields 更高的稳产）；v. 产出；让步屈服（yield to）。',
          wordFamily: 'yield (n./v.) → yielding (adj. 顺从的)',
          confusable: { pairs: 'yield（产量/屈服） vs. shield（盾牌/保护）', mnemonic: '田里长出的粮食收成产量(yield)；拿着盾牌(sh-ield)保护。' },
          synonyms: 'harvest, output, crop, return',
          antonyms: 'loss, failure, shortage',
          collocations: 'high-yield crops / steadier yields'
        },
        {
          word: 'cooperative',
          phonetic: '/kəʊˈɒpərətɪv/',
          textbookRef: '人教版选择性必修四 Unit 4 P41',
          polysemyAndPos: 'n. （农业）合作社（the cooperative began shipping）；adj. 合作的，配合的。',
          wordFamily: 'cooperate (v. 合作) → cooperation (n.) → cooperative (adj./n.)',
          confusable: { pairs: 'cooperative（合作的/合作社） vs. corporate（企业的/法人的）', mnemonic: 'co-(共同)+operate(干活) → 共同协作的合作社。' },
          synonyms: 'collective, partnership, association',
          antonyms: 'rival, solo, uncooperative',
          collocations: 'rural cooperative / cooperative attitude'
        },
        {
          word: 'revitalize',
          phonetic: '/ˌriːˈvaɪtəlaɪz/',
          textbookRef: '人教版选择性必修四 Unit 4 P44',
          polysemyAndPos: 'v. 使焕发新活力，振兴（revitalizing a hometown 振兴家乡）。',
          wordFamily: 'vital (adj. 有生机的) → vitality (n. 活力) → revitalize (v.)',
          confusable: { pairs: 'revitalize（重焕活力/振兴） vs. realize（实现/意识到）', mnemonic: 're-(重新)+vital(生命活力)+ize → 赋予新生命力(振兴)。' },
          synonyms: 'rejuvenate, renew, energize, revive',
          antonyms: 'weaken, drain, neglect',
          collocations: 'revitalize rural villages / revitalize local culture'
        },
        {
          word: 'bloom',
          phonetic: '/bluːm/',
          textbookRef: '人教版必修三 Unit 1 P4',
          polysemyAndPos: 'v. 开花，焕发勃勃生机（let rural life bloom with fresh hope）；n. 花朵。',
          wordFamily: 'bloom (v./n.) → blooming (adj. 盛开的)',
          confusable: { pairs: 'bloom（开花/兴盛） vs. gloom（阴郁黯淡）', mnemonic: 'bl-花苞绽放(bloom)；gl-光线黯淡忧郁(gloom)。' },
          synonyms: 'flourish, blossom, thrive, shine',
          antonyms: 'wither, fade, shrink',
          collocations: 'in full bloom / bloom with hope'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_06_syn1',
          sentence: 'Powered by palm-sized solar panels, the devices measured air temperature and soil moisture every ten minutes, sending quiet readings directly to a basic phone app.',
          zh: '这些设备由巴掌大小的太阳能板供电，每隔十分钟监测一次气温与土壤湿度，将静默的读数直接发送到一个简易手机应用上。',
          segments: [
            { text: 'Powered by palm-sized solar panels,', role: 'modifier', label: '句首过去分词短语作方式/条件状语（被动供电）' },
            { text: 'the devices measured air temperature and soil moisture every ten minutes,', role: 'trunk', label: '主干：主语+谓语+并列宾语+频率状语' },
            { text: 'sending quiet readings directly to a basic phone app.', role: 'modifier', label: '现在分词短语作伴随/结果状语（主动发送数据）' }
          ],
          trunkSummary: 'The devices measured air temperature and soil moisture.',
          modifierSummary: '完美展示“句首过去分词表被动状态 + 主干 + 句尾现在分词表主动伴随结果”的新高考黄金句式组合。',
          gaokaoGrammarPoint: '【语法填空双考】the devices 被供电→Powered；the devices 主动发送读数→sending。',
          miniDrill: {
            prompt: '真题微练：____ (link) to village smartphones, the sensors alert growers before frost arrives.',
            answer: 'Linked',
            tip: 'the sensors 与 link 为被动关系（被连接到手机上），句首填过去分词 Linked。'
          }
        },
        {
          id: 's04_06_syn2',
          sentence: 'Seeing old experience and new knowledge work side by side, Zhou realized that revitalizing a hometown rarely means replacing the past; it means giving hardworking hands better tools to protect what they love and let rural life bloom with fresh hope.',
          zh: '看着老经验与新知识并肩发挥作用，周雯明白，振兴家乡绝非取代过去，而是为勤劳的双手递上更好的工具，去守护心之所爱，让乡村生活绽放出崭新的希望。',
          segments: [
            { text: 'Seeing old experience and new knowledge work side by side,', role: 'modifier', label: '现在分词短语作时间状语（see A and B do）' },
            { text: 'Zhou realized that revitalizing a hometown rarely means replacing the past;', role: 'trunk', label: '主干+that 宾语从句（动名词作主语与宾语）' },
            { text: 'it means giving hardworking hands better tools to protect what they love and let rural life bloom with fresh hope.', role: 'trunk', label: '分号后递进阐释（mean doing + 不定式目的 + what 从句）' }
          ],
          trunkSummary: 'Zhou realized that revitalizing a hometown means giving hands better tools.',
          modifierSummary: '分号前否定破除误区（rarely means replacing），分号后正面立意（means giving...），句式对称有力，直击乡村振兴主题主旨。',
          gaokaoGrammarPoint: '【语法填空必考】mean doing sth.“意味着做某事”（区分 mean to do“打算做”）。',
          miniDrill: {
            prompt: '真题微练：Modernizing rural farms does not mean ____ (abandon) traditional wisdom.',
            answer: 'abandoning',
            tip: 'mean doing 表示“意味着……”，后接动名词 abandoning。'
          }
        }
      ],
      questions: [
        { qNo: 41, score: 1.0, typeTag: '动词辨析 · 农事常识', stem: '41. her mountain village had ___41___ high-altitude winter berries and early tea shoots', options: ['A. hidden', 'B. grown', 'C. imported', 'D. wasted'], answer: 'B', evidenceQuote: 'weeks of patient care... mountain village', paraphraseMap: '山村世世代代“种植（grown）”冬草莓与茶芽', distractors: 'A 隐藏、C 进口、D 浪费均与山地农业种植相悖。', analysis: '农耕村落世世代代“种植（grown）”高海拔冬草莓与早茶芽，与后文悉心照料呼应，故选 B。' },
        { qNo: 42, score: 1.0, typeTag: '动词辨析 · 人物动作', stem: '42. ___42___ his cap and muttered', options: ['A. adjusted', 'B. burned', 'C. threw', 'D. sold'], answer: 'A', evidenceQuote: 'Uncle Chen... shook their heads... muttered', paraphraseMap: '老农犹豫怀疑时“扶正/拨弄（adjusted）”帽子喃喃自语', distractors: 'B 烧毁、C 扔掉、D 卖掉均不符合老农沉思动作。', analysis: '陈大叔一边怀疑地嘀咕，一边顺手“调整/扶正（adjusted）”帽子，刻画真实农人细节，故选 A。' },
        { qNo: 43, score: 1.0, typeTag: '动词辨析 · 顾虑担忧', stem: '43. He worried the fragile gadgets would ___43___ in the damp mountain air', options: ['A. multiply', 'B. shine', 'C. fail', 'D. float'], answer: 'C', evidenceQuote: 'fragile gadgets... damp mountain air', paraphraseMap: '脆弱的电子元件在潮湿山气里容易“出故障/失灵（fail）”', distractors: 'A 繁殖增加、B 发光、D 漂浮均非对电子器件的担忧。', analysis: '陈大叔担心脆弱的塑料传感器在潮湿山区空气里容易“出故障（fail）”，故选 C。' },
        { qNo: 44, score: 1.0, typeTag: '动词辨析 · 处事智慧', stem: '44. Rather than arguing, Zhou ___44___ to install three trial sensors', options: ['A. refused', 'B. offered', 'C. forgot', 'D. hesitated'], answer: 'B', evidenceQuote: 'Rather than arguing... in her parents’ own greenhouse first', paraphraseMap: '不争辩，而是“主动提出（offered）”先在自家大棚试用', distractors: 'A 拒绝、C 忘记、D 犹豫均违背她用实效说话的行动。', analysis: '面对长辈质疑，周雯没有争辩，而是“主动提出（offered）”先在父母家大棚安装三个试用，故选 B。' },
        { qNo: 45, score: 1.0, typeTag: '动词辨析 · 拟声动作', stem: '45. at 2:40 a.m., an urgent alert ___45___ Zhou awake', options: ['A. sang', 'B. shook', 'C. buzzed', 'D. whispered'], answer: 'C', evidenceQuote: 'sending quiet readings directly to a basic phone app... urgent alert', paraphraseMap: '手机紧急警报“嗡嗡震动/响起（buzzed）”把她惊醒', distractors: 'A 唱、B 摇晃（非手机动作）、D 轻声耳语均不贴合手机深夜告警。', analysis: '凌晨两点四十分，手机应用发出的紧急警报“嗡嗡响起（buzzed）”把周雯叫醒，故选 C。' },
        { qNo: 46, score: 1.0, typeTag: '形容词辨析 · 转折对比', stem: '46. frost coated the outer plastic... yet the tender berry blossoms inside remained ___46___.', options: ['A. frozen', 'B. unharmed', 'C. empty', 'D. dark'], answer: 'B', evidenceQuote: 'roll down the extra thermal blankets... frost coated the outer plastic... yet', paraphraseMap: 'yet 转折：外面结满银霜，里面及时盖上保温被后花蕾“安然无恙（unharmed）”', distractors: 'A 冻僵、C 空荡、D 黑暗均与及时盖被护花成功相反。', analysis: '连夜拉下保温被后，棚外虽结霜，棚内娇嫩花蕾却“完好无损（unharmed）”，与 yet 转折呼应，故选 B。' },
        { qNo: 47, score: 1.0, typeTag: '形容词辨析 · 心理触动', stem: '47. gently touched a blooming flower, and fell ___47___ for a long moment.', options: ['A. asleep', 'B. silent', 'C. ill', 'D. behind'], answer: 'B', evidenceQuote: 'touched a blooming flower... Later that afternoon, he knocked on Zhou’s door', paraphraseMap: '亲眼见证效果，老农深受触动、陷入长时间“沉默（silent）”反思', distractors: 'A 睡着、C 生病、D 落后均不合情理。', analysis: '陈大叔走进大棚轻抚盛开的花蕾，先前的质疑瞬间被事实打破，他“沉默（fell silent）”良久，故选 B。' },
        { qNo: 48, score: 1.0, typeTag: '名词辨析 · 态度转变', stem: '48. with a hot mug of roasted ginger tea and a simple ___48___: “Can you show me...”', options: ['A. request', 'B. excuse', 'C. warning', 'D. joke'], answer: 'A', evidenceQuote: '“Can you show me how those sensors read my lower terrace?”', paraphraseMap: '端着热姜茶上门提出“请求（request）”：教我怎么用传感器', distractors: 'B 借口、C 警告、D 玩笑均不匹配引语中的虚心请教。', analysis: '引语“你能教我怎么用吗”明确是一个诚恳的“请求（request）”，故选 A。' },
        { qNo: 49, score: 1.0, typeTag: '动词辨析 · 普及推广', stem: '49. Within two weeks, twelve households had ___49___ the smart alert network', options: ['A. left', 'B. doubted', 'C. joined', 'D. blocked'], answer: 'C', evidenceQuote: 'sharing simple voice warnings across their village group chat', paraphraseMap: '十二户村民陆续“加入（joined）”智慧预警网络并在群里共享提示', distractors: 'A 离开、B 怀疑、D 屏蔽均与全村推广相反。', analysis: '两周内十二户农户纷纷“加入（joined）”智能预警网络，故选 C。' },
        { qNo: 50, score: 1.0, typeTag: '动词辨析 · 电商助农', stem: '50. began ___50___ crisp winter strawberries online to city buyers', options: ['A. cooking', 'B. burying', 'C. shipping', 'D. hiding'], answer: 'C', evidenceQuote: 'online to city buyers along the Yangtze', paraphraseMap: '线上卖给沿江城市买家，当然是“发运/冷链寄送（shipping）”草莓', distractors: 'A 烹饪、B 掩埋、D 藏匿均不符农产品电商销售逻辑。', analysis: '产量稳定后，合作社开始通过网络向长江沿线城市顾客“发运（shipping）”冬草莓，故选 C。' },
        { qNo: 51, score: 1.0, typeTag: '动词辨析 · 乡村文旅', stem: '51. curious visitors also drove up the winding road to ___51___ fresh berries', options: ['A. pick', 'B. paint', 'C. repair', 'D. guard'], answer: 'A', evidenceQuote: 'curious visitors... drove up the winding road... fresh berries', paraphraseMap: '游客驾车进山体验乡村采摘，“采摘（pick）”新鲜草莓', distractors: 'B 绘画、C 修理、D 守卫均非果园观光采摘活动。', analysis: '城市游客驱车上山“采摘（pick）”新鲜草莓并了解山乡绿色科技，故选 A。' },
        { qNo: 52, score: 1.0, typeTag: '副词辨析 · 态度反转', stem: '52. Uncle Chen now ___52___ explains the solar monitors to touring families', options: ['A. nervously', 'B. proudly', 'C. secretly', 'D. coldly'], answer: 'B', evidenceQuote: 'calling them “the village’s electronic night watchmen”', paraphraseMap: '从起初不信任到如今赋予爱称并“自豪地（proudly）”向游客讲解', distractors: 'A 紧张地、C 偷偷地、D 冷漠地均与爱称和热情介绍相悖。', analysis: '陈大叔如今“自豪地（proudly）”向来访家庭介绍这些被他称为“电子守夜人”的监测仪，与开头质疑形成鲜明反转，故选 B。' },
        { qNo: 53, score: 1.0, typeTag: '动词辨析 · 协同共进', stem: '53. Seeing old experience and new knowledge ___53___ side by side', options: ['A. argue', 'B. vanish', 'C. work', 'D. compete'], answer: 'C', evidenceQuote: 'side by side... team up with green technology', paraphraseMap: '老经验与新知识并肩“协同运转/发挥作用（work）”', distractors: 'A 争吵、B 消失、D 竞争均背离融合共赢主旨。', analysis: '传统经验与现代科技并肩“发挥作用（work）”，呼应前文 team up with，故选 C。' },
        { qNo: 54, score: 1.0, typeTag: '名词辨析 · 首尾呼应', stem: '54. giving hardworking hands better ___54___ to protect what they love', options: ['A. excuses', 'B. barriers', 'C. tools', 'D. rumors'], answer: 'C', evidenceQuote: 'toolbox... sensors... better ___54___ to protect what they love', paraphraseMap: '呼应开篇工具箱与老农“手”，科技是为辛勤双手添上更好“工具（tools）”', distractors: 'A 借口、B 障碍、D 谣言均非正向赋能工具。', analysis: '振兴家乡不是否定传统，而是给勤劳双手配备更好的“工具（tools）”来守护家园，故选 C。' },
        { qNo: 55, score: 1.0, typeTag: '动词辨析 · 意境升华', stem: '55. and let rural life ___55___ with fresh hope.', options: ['A. bloom', 'B. pause', 'C. shrink', 'D. fade'], answer: 'A', evidenceQuote: 'fresh hope... glowing red fruit... blooming flower', paraphraseMap: '与 fresh hope 搭配，“绽放/焕发（bloom）”新希望', distractors: 'B 暂停、C 缩水、D 消逝均为消极动词。', analysis: '收尾升华：让乡村生活伴随崭新希望“繁茂绽放（bloom）”，呼应棚内草莓花开与硕果累累，故选 A。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 乡村振兴与智慧农业迁移 1',
          source: '返乡青年借助智慧农技推进传统耕作现代化，为山村注入了崭新活力。',
          reference: 'Returning youth modernize traditional farming with smart technology, injecting fresh vitality into mountain villages.',
          keyPoints: [
            { label: 'inject fresh vitality into', patterns: ['fresh vitality'] }
          ]
        },
        {
          directionLabel: '汉译英 · 乡村振兴与智慧农业迁移 2',
          source: '结合电商物流与乡土待客之道，让更多村民把绿水青山化作持久财富。',
          reference: 'Combining smart logistics with hometown hospitality helps villagers turn green mountains into lasting wealth.',
          keyPoints: [
            { label: 'turn green mountains into lasting wealth', patterns: ['green mountains', 'lasting wealth'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-07 语法填空 · 生态环保与绿色出行 (ecology_transport)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_07',
      sectionKey: 'grammar_cloze',
      topicKey: 'ecology_transport',
      title: '景区湖泊的静音电动渡船转型（2025湖北新高考模拟卷（四） 语法填空）',
      stem_text: `阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。

Visitors taking a morning boat ride across East Lake this autumn often notice something missing: the loud roar of diesel engines and the sharp smell of fuel. Since last year, twelve silent electric ferries ___56___ (replace) older oil-burning tour boats along the scenic wetland routes.

For years, conventional boats disturbed nesting waterbirds and left thin oil films on calm water surfaces. Driven by clean battery packs, each new ferry carries up to forty passengers ___57___ producing zero tailpipe emissions. Beneath the surface, aquatic researchers have already recorded a sharp drop in underwater noise, allowing fish and shy waterbirds ___58___ (return) to reed beds near the docks.

“At first, captains wondered whether battery boats could handle strong afternoon winds,” recalls engineer Zhao Kai, ___59___ helped design the lakeside charging docks. By placing fast-charging posts beneath solar canopies along the main pier, the fleet can top up its batteries during short twenty-minute boarding breaks. More importantly, ___60___ (roof) solar panels supply nearly thirty percent of the daily charging power on sunny days.

Passenger feedback has also been overwhelmingly positive. Without engine vibration, guides no longer need microphones to be heard, making the trip far ___61___ (peaceful) for elderly visitors and school field-trip groups. In addition, operating costs have fallen ___62___ roughly half compared with diesel fuel expenses.

Lake managers plan to turn all remaining sightseeing boats electric within three years. With cleaner water, quieter shores, and solar-powered piers, this green shift proves that tourism ___63___ nature conservation do not have to compete. Instead, thoughtful engineering can let travelers enjoy scenic beauty ___64___ leaving wetlands undisturbed for future ___65___ (generation).`,
      sentences: [
        {
          id: 's04_07_s1',
          en: 'Since last year, twelve silent electric ferries [56:have replaced] older oil-burning tour boats along the scenic wetland routes.',
          zh: '自去年以来，十二艘静音电动渡船已经取代了风景湿地航线上的老式燃油游船。',
          highlightWords: ['ferry', 'scenic']
        },
        {
          id: 's04_07_s2',
          en: 'Driven by clean battery packs, each new ferry carries up to forty passengers [57:while] producing zero tailpipe emissions.',
          zh: '由清洁电池组驱动，每艘新渡船最多可载客四十人，同时实现尾气零排放。',
          highlightWords: ['emission', 'pack']
        },
        {
          id: 's04_07_s3',
          en: 'Beneath the surface, aquatic researchers have already recorded a sharp drop in underwater noise, allowing fish and shy waterbirds [58:to return] to reed beds near the docks.',
          zh: '在水面之下，水生生物研究员已经记录到水下噪音显著下降，让鱼类和警觉的水鸟得以重返码头附近的芦苇荡。',
          highlightWords: ['aquatic', 'reed']
        },
        {
          id: 's04_07_s4',
          en: '“At first, captains wondered whether battery boats could handle strong afternoon winds,” recalls engineer Zhao Kai, [59:who] helped design the lakeside charging docks.',
          zh: '“起初，船长们怀疑电池船能否抵御午后强风，”参与设计湖畔充电码头的工程师赵凯回忆道。',
          highlightWords: ['dock']
        },
        {
          id: 's04_07_s5',
          en: 'Without engine vibration, guides no longer need microphones to be heard, making the trip far [61:more peaceful] for elderly visitors and school field-trip groups.',
          zh: '没有了发动机震动，导游无需扩音器也能让游客听清讲解，使老年游客和学校研学团队的航程安静舒适得多。',
          highlightWords: ['vibration']
        },
        {
          id: 's04_07_s6',
          en: 'In addition, operating costs have fallen [62:by] roughly half compared with diesel fuel expenses.',
          zh: '此外，与柴油燃料支出相比，运营成本大约下降了一半。',
          highlightWords: ['expense']
        },
        {
          id: 's04_07_s7',
          en: 'Instead, thoughtful engineering can let travelers enjoy scenic beauty [64:while] leaving wetlands undisturbed for future [65:generations].',
          zh: '相反，周全的工程设计能让游客尽赏湖光山色，同时让湿地得以保持静谧无扰，留给子孙后代。',
          highlightWords: ['undisturbed']
        }
      ],
      vocabNetwork: [
        {
          word: 'emission',
          phonetic: '/ɪˈmɪʃn/',
          textbookRef: '人教版选择性必修三 Unit 3 P27',
          polysemyAndPos: 'n. 排放，排放物（zero tailpipe emissions 零尾气排放）。',
          wordFamily: 'emit (v. 排放/发出) → emission (n.)',
          confusable: { pairs: 'emission（排放物） vs. mission（使命任务）', mnemonic: 'e-(向外)+miss(送出) → 排出去的废气排放物。' },
          synonyms: 'discharge, exhaust, release, output',
          antonyms: 'absorption, retention',
          collocations: 'carbon emissions / cut greenhouse emissions'
        },
        {
          word: 'conventional',
          phonetic: '/kənˈvenʃənl/',
          textbookRef: '人教版选择性必修一 Unit 5 P50',
          polysemyAndPos: 'adj. 传统的，常规老式的（conventional boats 传统燃油船）。',
          wordFamily: 'convention (n. 惯例；大会) → conventional (adj.) → conventionally (adv.)',
          confusable: { pairs: 'conventional（传统常规的） vs. convenient（方便的）', mnemonic: 'convention(传统习俗)+al → 按老规矩来的传统事物。' },
          synonyms: 'traditional, standard, customary, ordinary',
          antonyms: 'innovative, modern, unconventional',
          collocations: 'conventional energy / conventional methods'
        },
        {
          word: 'handle',
          phonetic: '/ˈhændl/',
          textbookRef: '人教版选择性必修二 Unit 1 P2',
          polysemyAndPos: 'v. 应对，应付，操控（handle strong winds 顶住强风）；n. 把手。',
          wordFamily: 'handle (v./n.) → handling (n. 处理)',
          confusable: { pairs: 'handle（应对处理） vs. bundle（一捆）', mnemonic: 'hand(用手掌牢牢握住)+le → 稳稳应对处置(handle)。' },
          synonyms: 'cope with, manage, tackle, withstand',
          antonyms: 'fumble, surrender to, mishandle',
          collocations: 'handle pressure / handle emergencies'
        },
        {
          word: 'canopy',
          phonetic: '/ˈkænəpi/',
          textbookRef: '人教版选择性必修三 Unit 3 P30',
          polysemyAndPos: 'n. 遮阳棚，雨棚（solar canopies 太阳能顶棚）；森林树冠层。',
          wordFamily: 'canopy (n. 复数 canopies)',
          confusable: { pairs: 'canopy（顶棚/树冠） vs. balcony（阳台）', mnemonic: '高高罩在头顶遮风挡雨发电的顶棚(canopy)。' },
          synonyms: 'awning, shelter, roof, cover',
          antonyms: 'foundation, floor',
          collocations: 'solar canopy / forest canopy'
        },
        {
          word: 'overwhelmingly',
          phonetic: '/ˌəʊvəˈwelmɪŋli/',
          textbookRef: '人教版选择性必修二 Unit 2 P16',
          polysemyAndPos: 'adv. 压倒性地，极其显著地（overwhelmingly positive 一边倒的好评）。',
          wordFamily: 'overwhelm (v. 压倒/淹没) → overwhelming (adj.) → overwhelmingly (adv.)',
          confusable: { pairs: 'overwhelmingly（压倒性地） vs. reluctantly（不情愿地）', mnemonic: 'over(盖过)+whelm(巨浪) → 如潮水般压倒性一边倒。' },
          synonyms: 'vastly, decisively, remarkably, hugely',
          antonyms: 'barely, slightly, narrowly',
          collocations: 'overwhelmingly positive / overwhelming majority'
        },
        {
          word: 'vibration',
          phonetic: '/vaɪˈbreɪʃn/',
          textbookRef: '人教版选择性必修二 Unit 5 P53',
          polysemyAndPos: 'n. 震动，颤动（without engine vibration 没有发动机震动）。',
          wordFamily: 'vibrate (v. 震动) → vibration (n.)',
          confusable: { pairs: 'vibration（物理震动） vs. variation（变化差异）', mnemonic: 'vibr-像弹簧高频抖动(vibration)；vari-是多样变化(variation)。' },
          synonyms: 'shaking, trembling, hum, quiver',
          antonyms: 'stillness, calm, steadiness',
          collocations: 'reduce vibration / feel vibrations'
        },
        {
          word: 'rooftop',
          phonetic: '/ˈruːftɒp/',
          textbookRef: '人教版必修二 Unit 4 P42',
          polysemyAndPos: 'n./adj. 屋顶，棚顶的（rooftop solar panels 顶棚光伏板）。',
          wordFamily: 'roof (屋顶) + top (顶部) → rooftop (n./adj.)',
          confusable: { pairs: 'rooftop（屋顶/顶棚的） vs. indoor（室内的）', mnemonic: 'roof(房顶)+top(最上面) → 装太阳能板的好地方。' },
          synonyms: 'overhead, roof-mounted',
          antonyms: 'underground, basement',
          collocations: 'rooftop garden / rooftop solar panels'
        },
        {
          word: 'expense',
          phonetic: '/ɪkˈspens/',
          textbookRef: '人教版必修三 Unit 5 P53',
          polysemyAndPos: 'n. 费用，开支（diesel fuel expenses；at the expense of 以…为代价）。',
          wordFamily: 'spend (v.) → expense (n.) → expensive (adj. 昂贵的)',
          confusable: { pairs: 'expense（花费开支） vs. experience（经历经验）', mnemonic: 'ex+pense(付钱称重) → 实实在在花出去的经费(expense)。' },
          synonyms: 'cost, expenditure, outlay, spending',
          antonyms: 'income, revenue, savings',
          collocations: 'operating expenses / at the expense of'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_07_syn1',
          sentence: 'Driven by clean battery packs, each new ferry carries up to forty passengers while producing zero tailpipe emissions.',
          zh: '由清洁电池组驱动，每艘新渡船最多可载客四十人，同时实现尾气零排放。',
          segments: [
            { text: 'Driven by clean battery packs,', role: 'modifier', label: '句首过去分词短语作原因/方式状语（被动驱动）' },
            { text: 'each new ferry carries up to forty passengers', role: 'trunk', label: '主干：主语+谓语+数量宾语' },
            { text: 'while producing zero tailpipe emissions.', role: 'modifier', label: 'while + 现在分词（状语从句省略，表伴随同时）' }
          ],
          trunkSummary: 'Each new ferry carries up to forty passengers.',
          modifierSummary: '前有被动 Driven，后有主动 while producing，一前一后紧扣主语 each new ferry，精炼展现新能源船“高载客+零排放”双重优势。',
          gaokaoGrammarPoint: '【语法填空双考】1) Driven by... 过去分词作状语；2) while + V-ing 构成时间/伴随状语从句省略形式（主语一致）。',
          miniDrill: {
            prompt: '真题微练：____ (power) by clean electricity, the ferry glides smoothly across the lake.',
            answer: 'Powered',
            tip: 'the ferry 与 power 为被动关系，填过去分词 Powered。'
          }
        },
        {
          id: 's04_07_syn2',
          sentence: 'Without engine vibration, guides no longer need microphones to be heard, making the trip far more peaceful for elderly visitors and school field-trip groups.',
          zh: '没有了发动机震动，导游无需扩音器也能让游客听清讲解，使老年游客和学校研学团队的航程安静舒适得多。',
          segments: [
            { text: 'Without engine vibration,', role: 'modifier', label: '介词短语作条件/原因状语' },
            { text: 'guides no longer need microphones to be heard,', role: 'trunk', label: '主干：主语+谓语+宾语+不定式被动目的状语' },
            { text: 'making the trip far more peaceful for elderly visitors and school field-trip groups.', role: 'modifier', label: '现在分词短语作结果状语（make+宾语+形容词比较级宾补）' }
          ],
          trunkSummary: 'Guides no longer need microphones to be heard.',
          modifierSummary: '逗号后 making the trip far more peaceful 自然引出静音渡船对老少游客的优质体验提升。',
          gaokaoGrammarPoint: '【语法填空高频】1) far 修饰形容词比较级 more peaceful；2) making... 作结果状语表示前句带来的必然积极影响。',
          miniDrill: {
            prompt: '真题微练：Clean ferries cut water noise sharply, ____ (make) lake tours much quieter.',
            answer: 'making',
            tip: '逗号后接现在分词 making 作自然结果状语。'
          }
        }
      ],
      questions: [
        { qNo: 56, score: 1.5, typeTag: '谓语动词 · 现在完成时', stem: 'Since last year, twelve silent electric ferries ___56___ (replace) older oil-burning tour boats', answer: 'have replaced', evidenceQuote: 'Since last year, twelve silent electric ferries ___56___ (replace)', paraphraseMap: '时间标志词 Since last year 触发现在完成时，主语 ferries 为复数', distractors: '易错点：误用一般过去时 replaced 或单数 has replaced。', analysis: '句首出现“Since + 过去时间点（last year）”，主句谓语用现在完成时；主语 twelve ferries 为复数且主动取代旧船，故填 have replaced。' },
        { qNo: 57, score: 1.5, typeTag: '状语从句连词 · 伴随省略', stem: 'carries up to forty passengers ___57___ producing zero tailpipe emissions', answer: 'while', evidenceQuote: 'carries up to forty passengers ___57___ producing zero tailpipe emissions', paraphraseMap: '“while + V-ing”表示在载客运行的同时做到零排放', distractors: '易错点：误填介词 by 或 with（by producing 变成“通过产生零排放来载客”，因果倒置）。', analysis: '此处表示“在载客四十人的同时实现尾气零排放”，连词 while + 现在分词 producing 构成时间伴随状语从句省略结构，故填 while。' },
        { qNo: 58, score: 1.5, typeTag: '非谓语动词 · 宾语补足语', stem: 'allowing fish and shy waterbirds ___58___ (return) to reed beds', answer: 'to return', evidenceQuote: 'allowing fish and shy waterbirds ___58___ (return)', paraphraseMap: '固定搭配 allow sb./sth. to do sth.', distractors: '易错点：受 let sb. do 干扰漏掉 to。', analysis: '固定动词搭配 allow sb./sth. to do sth. 表示“使……能够做某事”，故填不定式 to return。' },
        { qNo: 59, score: 1.5, typeTag: '定语从句 · 关系代词', stem: 'recalls engineer Zhao Kai, ___59___ helped design the lakeside charging docks', answer: 'who', evidenceQuote: 'engineer Zhao Kai, ___59___ helped design', paraphraseMap: '非限制性定语从句修饰先行词（人）Zhao Kai，从句缺主语', distractors: '易错点：在逗号后的非限制性定语从句中误填 that。', analysis: '逗号隔开的非限制性定语从句修饰指人的先行词 Zhao Kai，且从句缺少主语，不可用 that，故填关系代词 who。' },
        { qNo: 60, score: 1.5, typeTag: '词性/合成名词 · 名词作定语', stem: '___60___ (roof) solar panels supply nearly thirty percent', answer: 'rooftop', evidenceQuote: '___60___ (roof) solar panels supply nearly thirty percent', paraphraseMap: 'solar canopies 顶棚 → rooftop（顶棚的/屋顶的）修饰 solar panels', distractors: '易错点：直接填 roofs。', analysis: '结合前句“placing fast-charging posts beneath solar canopies”，此处指安装于棚顶的光伏板，由 roof 转换为合成修饰词 rooftop（屋顶/顶棚的），故填 rooftop。' },
        { qNo: 61, score: 1.5, typeTag: '形容词比较级 · 修饰词 far', stem: 'making the trip far ___61___ (peaceful) for elderly visitors', answer: 'more peaceful', evidenceQuote: 'making the trip far ___61___ (peaceful)', paraphraseMap: '副词 far 修饰多音节形容词比较级，且构成 make + O + adj. 宾补', distractors: '易错点：漏掉 more 或错用副词 peacefully。', analysis: '此处为“make + 宾语(the trip) + 形容词宾补”结构，空前有比较级标志修饰词 far，且 peaceful 为双音节/多音节词，比较级为 more peaceful。' },
        { qNo: 62, score: 1.5, typeTag: '介词填空 · 增减幅度', stem: 'operating costs have fallen ___62___ roughly half', answer: 'by', evidenceQuote: 'operating costs have fallen ___62___ roughly half', paraphraseMap: 'fall/drop by + 比例/差额（下降了大约一半）', distractors: '易错点：误填 to（fall to half 意为降至一半，而文意结合 compared with 表示下降了一半幅度的常用搭配为 fall by half，当然二者语义虽近但英语习惯表达大幅降幅常为 fall by half）。', analysis: '动词 fall/drop/increase 等表示增减变化幅度时，与“幅度/比例（roughly half）”连用需用介词 by，意为“下降了大约一半”。' },
        { qNo: 63, score: 1.5, typeTag: '并列连词 · 主语并列', stem: 'proves that tourism ___63___ nature conservation do not have to compete', answer: 'and', evidenceQuote: 'tourism ___63___ nature conservation do not have to compete', paraphraseMap: '连接两个并列主语，且后面谓语动词为复数 do not', distractors: '易错点：误填 or（or 连接单数主语时谓语应用 does）。', analysis: '由从句复数谓语 do not 可知，tourism 与 nature conservation 为并列复数主语，用并列连词 and 连接。' },
        { qNo: 64, score: 1.5, typeTag: '状语连词 · 同义复现', stem: 'let travelers enjoy scenic beauty ___64___ leaving wetlands undisturbed', answer: 'while', evidenceQuote: 'enjoy scenic beauty ___64___ leaving wetlands undisturbed', paraphraseMap: '让游客赏景的“同时”保持湿地不受惊扰', distractors: '易错点：误填 without（导致语义变成“不让湿地安宁”）。', analysis: '语境意为“在让游客欣赏美景的同时，让湿地保持不受惊扰”，此处与第57空同理，用 while + 现在分词 leaving 表伴随“同时”，故填 while。' },
        { qNo: 65, score: 1.5, typeTag: '名词单复数 · 常用搭配', stem: 'leaving wetlands undisturbed for future ___65___ (generation)', answer: 'generations', evidenceQuote: 'for future ___65___ (generation)', paraphraseMap: '固定环保表达 for future generations（为了子孙后代）', distractors: '易错点：保留单数 generation。', analysis: '“for future generations”为环保主题高频固定复数表达，指“留给子孙后代”，故填复数 generations。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 生态环保与绿色出行迁移 1',
          source: '推广零排放电动渡船有助于遏制湖区污染并保护水鸟栖息地。',
          reference: 'Promoting zero-emission electric ferries helps curb lake pollution and protect waterbird habitats.',
          keyPoints: [
            { label: 'curb lake pollution', patterns: ['curb', 'pollution'] },
            { label: 'zero-emission', patterns: ['zero-emission'] }
          ]
        },
        {
          directionLabel: '汉译英 · 生态环保与绿色出行迁移 2',
          source: '科学规划让我们在出行便利与生态保护之间取得了良好平衡。',
          reference: 'Thoughtful planning helps us strike a balance between travel convenience and ecology.',
          keyPoints: [
            { label: 'strike a balance between convenience and ecology', patterns: ['strike a balance', 'ecology'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-08 应用文写作 · 校园报道帖 (culture_art, manual_node_id: 'senior_en_c34_i4')
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_08',
      sectionKey: 'applied_writing',
      topicKey: 'culture_art',
      manual_node_id: 'senior_en_c34_i4',
      title: '非遗皮影戏体验工坊英文报道帖（2025湖北新高考模拟卷（四） 应用文）',
      stem_text: `假定你是校英语社团负责人李华，上周六你社团在校园文化中心举办了一场“非遗皮影戏体验工坊”（Intangible Heritage Shadow-Puppet Workshop）。请你为校英文网站写一篇活动报道，内容包括：
1. 活动时间、地点及参与情况；
2. 现场体验亮点（如皮影雕刻、操纵与英文配音）；
3. 活动反响与意义。

注意：
1. 写作词数应为 80 个左右；
2. 请按如下格式作答。
Intangible Heritage Shadow-Puppet Workshop Held Successfully
___________________________________________________________________________________`,
      modelEssay: {
        tierLabel: '湖北新高考 14–15 分实战标杆范文（新闻导语紧凑 · 非遗与英语融合）',
        en: 'Intangible Heritage Shadow-Puppet Workshop Held Successfully\nLast Saturday afternoon, our English Club hosted a lively Shadow-Puppet Workshop at the Campus Culture Center, attracting over eighty enthusiastic students.\nGuided by a visiting folk artist, participants first learned to carve delicate patterns on translucent leather. The highlight came when students teamed up behind a lit white screen, operating traditional puppets with bamboo rods while performing creative English dubbing for classic Chinese tales.\nThe workshop received warm praise for breathing new life into intangible heritage and offering a joyful bridge between traditional craftsmanship and English expression.',
        zh: '非遗皮影戏体验工坊圆满举行\n上周六下午，我校英语社团在校园文化中心举办了一场生动的皮影戏体验工坊，吸引了八十余名热情的同学参与。\n在一位受邀民间艺人的指导下，同学们首先学习在半透明皮革上雕刻精细纹样。最精彩的环节当属大家分组来到明亮的白幕之后，用竹签操纵传统皮影，同时为中国经典故事进行创意英文配音。\n本次工坊收获了热烈好评，不仅为非物质文化遗产注入了新的生机，也在传统匠心手艺与英语表达之间架起了一座充满乐趣的桥梁。'
      },
      sentences: [
        {
          id: 's04_08_s1',
          en: 'Last Saturday afternoon, our English Club hosted a lively Shadow-Puppet Workshop at the Campus Culture Center, attracting over eighty enthusiastic students.',
          zh: '上周六下午，我校英语社团在校园文化中心举办了一场生动的皮影戏体验工坊，吸引了八十余名热情的同学参与。',
          highlightWords: ['host', 'enthusiastic']
        },
        {
          id: 's04_08_s2',
          en: 'Guided by a visiting folk artist, participants first learned to carve delicate patterns on translucent leather.',
          zh: '在一位受邀民间艺人的指导下，同学们首先学习在半透明皮革上雕刻精细纹样。',
          highlightWords: ['delicate', 'translucent']
        },
        {
          id: 's04_08_s3',
          en: 'The highlight came when students teamed up behind a lit white screen, operating traditional puppets with bamboo rods while performing creative English dubbing for classic Chinese tales.',
          zh: '最精彩的环节当属大家分组来到明亮的白幕之后，用竹签操纵传统皮影，同时为中国经典故事进行创意英文配音。',
          highlightWords: ['highlight', 'operate']
        },
        {
          id: 's04_08_s4',
          en: 'The workshop received warm praise for breathing new life into intangible heritage and offering a joyful bridge between traditional craftsmanship and English expression.',
          zh: '本次工坊收获了热烈好评，不仅为非物质文化遗产注入了新的生机，也在传统匠心手艺与英语表达之间架起了一座充满乐趣的桥梁。',
          highlightWords: ['intangible', 'craftsmanship']
        },
        {
          id: 's04_08_s5',
          en: 'Many attendees remarked that telling hometown stories through shadow play made cultural heritage feel vivid and accessible.',
          zh: '不少参与者表示，通过皮影戏讲述中国故事让文化遗产变得鲜活可感、平易近人。',
          highlightWords: ['vivid', 'accessible']
        }
      ],
      templateFramework: [
        {
          stage: '第一段 · 新闻导语（时间 + 地点 + 主办 + 参与规模，22词左右）',
          formula: 'Last [time], [organizer] hosted a lively [event] at [venue], attracting over [number] enthusiastic students.',
          tip: '新闻报道首句务必交代 4W 要素（When/Where/Who/What），结尾用 attracting... 现在分词作结果状语既精炼又显人气。'
        },
        {
          stage: '第二段 · 活动流程与高光亮点（40词左右）',
          formula: 'Guided by [guest/artist], participants first learned to _____. The highlight came when students teamed up _____, operating _____ while performing _____.',
          tip: '用 Guided by 过去分词作状语交代指导者，再用 The highlight came when... 引出最核心的“皮影操纵 + 英文配音”双融合体验，极具画面感。'
        },
        {
          stage: '第三段 · 反响与意义升华（25词左右）',
          formula: 'The workshop received warm praise for breathing new life into _____ and offering a joyful bridge between _____ and _____.',
          tip: '套用文化主题金句 breathe new life into intangible heritage，点出“传统文化 + 英语表达”的社团特色意义。'
        }
      ],
      writingAnalysis: {
        promptBreakdown: '本文体裁为校园英文网站新闻报道帖（News Report），需具备简洁客观的标题与三段式新闻结构：① 导语段交代时间（上周六下午）、地点（校园文化中心）、主办方（英语社团）及参与热度；② 主体段紧扣题目提示依次展现“民间艺人指导雕刻皮影”与“幕后竹签操纵+英文配音”两大亮点，凸显英语社团特色；③ 结尾段高度凝练师生反响与非遗传承意义。全篇词数约 93 词，精确贴合 80 词左右要求。',
        modelEssay: 'Intangible Heritage Shadow-Puppet Workshop Held Successfully\nLast Saturday afternoon, our English Club hosted a lively Shadow-Puppet Workshop at the Campus Culture Center, attracting over eighty enthusiastic students.\nGuided by a visiting folk artist, participants first learned to carve delicate patterns on translucent leather. The highlight came when students teamed up behind a lit white screen, operating traditional puppets with bamboo rods while performing creative English dubbing for classic Chinese tales.\nThe workshop received warm praise for breathing new life into intangible heritage and offering a joyful bridge between traditional craftsmanship and English expression.',
        modelTranslation: '非遗皮影戏体验工坊圆满举行\n上周六下午，我校英语社团在校园文化中心举办了一场生动的皮影戏体验工坊，吸引了八十余名热情的同学参与。\n在一位受邀民间艺人的指导下，同学们首先学习在半透明皮革上雕刻精细纹样。最精彩的环节当属大家分组来到明亮的白幕之后，用竹签操纵传统皮影，同时为中国经典故事进行创意英文配音。\n本次工坊收获了热烈好评，不仅为非物质文化遗产注入了新的生机，也在传统匠心手艺与英语表达之间架起了一座充满乐趣的桥梁。',
        highlights: [
          {
            unitId: 's04_08_hl1',
            kind: '新闻导语句',
            title: '踩分亮点句 #1 · 一句话浓缩四要素+结果状语',
            sentence: 'Last Saturday afternoon, our English Club hosted a lively Shadow-Puppet Workshop at the Campus Culture Center, attracting over eighty enthusiastic students.',
            translation: '上周六下午，我校英语社团在校园文化中心举办了一场生动的皮影戏体验工坊，吸引了八十余名热情的同学参与。',
            analysis: '新闻报道开篇黄金句型，用逗号+现在分词 attracting 收尾，避免另起一句写 Many students took part in it。'
          },
          {
            unitId: 's04_08_hl2',
            kind: '核心亮点描绘句',
            title: '踩分亮点句 #2 · 分词联动还原现场高潮',
            sentence: 'The highlight came when students teamed up behind a lit white screen, operating traditional puppets with bamboo rods while performing creative English dubbing for classic Chinese tales.',
            translation: '最精彩的环节当属大家分组来到明亮的白幕之后，用竹签操纵传统皮影，同时为中国经典故事进行创意英文配音。',
            analysis: 'operating... while performing... 双重现在分词叠加，鲜活定格“手中操控竹签 + 口中英文配音”的非遗跨界画面。'
          },
          {
            unitId: 's04_08_hl3',
            kind: '升华结尾句',
            title: '踩分亮点句 #3 · 文化主题金句收束',
            sentence: 'The workshop received warm praise for breathing new life into intangible heritage and offering a joyful bridge between traditional craftsmanship and English expression.',
            translation: '本次工坊收获了热烈好评，不仅为非物质文化遗产注入了新的生机，也在传统匠心手艺与英语表达之间架起了一座充满乐趣的桥梁。',
            analysis: '用 receive warm praise for + 并列动名词同时覆盖“活动反响”与“文化传播意义”两大要点，极其凝练高级。'
          }
        ]
      },
      vocabNetwork: [
        {
          word: 'host',
          phonetic: '/həʊst/',
          textbookRef: '人教版必修一 Unit 3 P36',
          polysemyAndPos: 'v. 主办，主持（hosted a workshop）；n. 东道主，主持人。',
          wordFamily: 'host (v./n.) → hostess (n. 女主人)',
          confusable: { pairs: 'host（主办方/东道主） vs. guest（受邀宾客）', mnemonic: '主场招待来宾的人叫东道主/主办方(host)。' },
          synonyms: 'organize, hold, stage, present',
          antonyms: 'attend, cancel',
          collocations: 'host a workshop / host a cultural festival'
        },
        {
          word: 'delicate',
          phonetic: '/ˈdelɪkət/',
          textbookRef: '人教版选择性必修三 Unit 1 P4',
          polysemyAndPos: 'adj. 精美的，精细的（carve delicate patterns）；脆弱的。',
          wordFamily: 'delicate (adj.) → delicately (adv.) → delicacy (n. 精巧；佳肴)',
          confusable: { pairs: 'delicate（精巧脆弱的） vs. dedicate（奉献给）', mnemonic: 'delic(精致美味)+ate → 精雕细琢的(delicate)；dedic-(宣誓献出) → 奉献(dedicate)。' },
          synonyms: 'intricate, fine, exquisite, fragile',
          antonyms: 'rough, coarse, clumsy',
          collocations: 'delicate patterns / delicate craftsmanship'
        },
        {
          word: 'translucent',
          phonetic: '/trænzˈluːsnt/',
          textbookRef: '人教版选择性必修三 Unit 1 P8',
          polysemyAndPos: 'adj. 半透明的，透光的（translucent leather 皮影所用透光牛皮/驴皮）。',
          wordFamily: 'trans-(穿过)+luc(光)+ent → translucent (adj. 半透明的)',
          confusable: { pairs: 'translucent（半透明透光的） vs. transparent（完全透明清澈的）', mnemonic: 'trans(穿过)+luc(光)=光线透影而过(皮影半透明)。' },
          synonyms: 'semi-transparent, glowing, frosted',
          antonyms: 'opaque, solid, dark',
          collocations: 'translucent screen / translucent leather'
        },
        {
          word: 'operate',
          phonetic: '/ˈɒpəreɪt/',
          textbookRef: '人教版选择性必修二 Unit 5 P51',
          polysemyAndPos: 'v. 操纵，操作（operating traditional puppets）；运转，做手术。',
          wordFamily: 'operate (v.) → operation (n. 操作；手术) → operator (n.)',
          confusable: { pairs: 'operate（操作/运转） vs. cooperate（合作）', mnemonic: 'co-(共同)+operate → 一起干活=合作；单用 operate=操作运转。' },
          synonyms: 'control, handle, maneuver, work',
          antonyms: 'jam, halt, drop',
          collocations: 'operate puppets / operate smoothly'
        },
        {
          word: 'dubbing',
          phonetic: '/ˈdʌbɪŋ/',
          textbookRef: '人教版必修二 Unit 5 P56',
          polysemyAndPos: 'n. 配音（performing creative English dubbing 英文配音）。',
          wordFamily: 'dub (v. 为影片/戏剧配音 dubbed-dubbing) → dubbing (n.)',
          confusable: { pairs: 'dubbing（配音） vs. rubbing（擦拭）', mnemonic: '给画面另配第二条音轨(double → dub)。' },
          synonyms: 'voice-over, narration, audio acting',
          antonyms: 'silent mime',
          collocations: 'English dubbing competition / live dubbing'
        },
        {
          word: 'intangible',
          phonetic: '/ɪnˈtændʒəbl/',
          textbookRef: '人教版必修二 Unit 1 P8',
          polysemyAndPos: 'adj. 无形的，非物质的（intangible cultural heritage 非物质文化遗产）。',
          wordFamily: 'tangible (adj. 有形可触的) → intangible (adj. 非物质的)',
          confusable: { pairs: 'intangible（非物质的/无形的） vs. tangible（有形实物的）', mnemonic: 'in-(不可)+tang(触摸)+ible → 摸不到却代代相传的技艺=非遗。' },
          synonyms: 'non-material, cultural, spiritual',
          antonyms: 'tangible, physical, concrete',
          collocations: 'intangible cultural heritage / intangible value'
        },
        {
          word: 'craftsmanship',
          phonetic: '/ˈkrɑːftsmənʃɪp/',
          textbookRef: '人教版选择性必修三 Unit 1 P2',
          polysemyAndPos: 'n. 匠心手艺，精湛工艺（traditional craftsmanship）。',
          wordFamily: 'craft (n. 手艺) → craftsman (n. 工匠) → craftsmanship (n. 匠心工艺)',
          confusable: { pairs: 'craftsmanship（工匠技艺） vs. friendship（友谊）', mnemonic: 'craftsman(工匠)+-ship(精神技艺) → 匠心手艺。' },
          synonyms: 'artistry, handiwork, skill, mastery',
          antonyms: 'clumsiness, mass production',
          collocations: 'exquisite craftsmanship / spirit of craftsmanship'
        },
        {
          word: 'praise',
          phonetic: '/preɪz/',
          textbookRef: '人教版必修一 Unit 3 P38',
          polysemyAndPos: 'n./v. 赞扬，好评（received warm praise for... 备受好评）。',
          wordFamily: 'praise (n./v.) → praiseworthy (adj. 值得称赞的)',
          confusable: { pairs: 'praise（赞美） vs. prize（奖品） vs. price（价格）', mnemonic: 'ai(爱)心赞美(praise)；priz(奖杯z)奖品；pric(钱c)价格。' },
          synonyms: 'applause, admiration, acclaim, recognition',
          antonyms: 'criticism, blame, disapproval',
          collocations: 'receive warm praise / sing high praise for'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_08_syn1',
          sentence: 'Guided by a visiting folk artist, participants first learned to carve delicate patterns on translucent leather.',
          zh: '在一位受邀民间艺人的指导下，同学们首先学习在半透明皮革上雕刻精细纹样。',
          segments: [
            { text: 'Guided by a visiting folk artist,', role: 'modifier', label: '句首过去分词短语作方式/条件状语（被艺人指导）' },
            { text: 'participants first learned to carve delicate patterns on translucent leather.', role: 'trunk', label: '主干：主语+谓语+不定式宾语+地点状语' }
          ],
          trunkSummary: 'Participants learned to carve delicate patterns on translucent leather.',
          modifierSummary: '用 Guided by... 替代冗长的 Under the guidance of，干净利落凸显校园活动专业指导，同时避免使用无关标签词汇。',
          gaokaoGrammarPoint: '【语法填空高频】participants 与 guide 为被动关系（被指导），句首填过去分词 Guided。',
          miniDrill: {
            prompt: '新闻写译微练：____ (inspire) by traditional tales, students wrote creative English scripts.',
            answer: 'Inspired',
            tip: 'students 与 inspire 为被动关系，句首填过去分词 Inspired。'
          }
        },
        {
          id: 's04_08_syn2',
          sentence: 'The highlight came when students teamed up behind a lit white screen, operating traditional puppets with bamboo rods while performing creative English dubbing for classic Chinese tales.',
          zh: '最精彩的环节当属大家分组来到明亮的白幕之后，用竹签操纵传统皮影，同时为中国经典故事进行创意英文配音。',
          segments: [
            { text: 'The highlight came', role: 'trunk', label: '主干：主语+谓语' },
            { text: 'when students teamed up behind a lit white screen,', role: 'modifier', label: 'when 引导表语/时间从句引出活动高潮' },
            { text: 'operating traditional puppets with bamboo rods', role: 'modifier', label: '现在分词短语作伴随动作描写' },
            { text: 'while performing creative English dubbing for classic Chinese tales.', role: 'modifier', label: 'while + 现在分词表示同步展开的英文配音' }
          ],
          trunkSummary: 'The highlight came when students teamed up behind a lit white screen.',
          modifierSummary: 'The highlight came when... 是活动报道引出高光瞬间的万能高分句型，后接双现在分词凸显跨文化体验质感。',
          gaokaoGrammarPoint: '【语法填空+写作双考】lit 为 light 的过去分词作前置定语表“被点亮的”；while performing 为时间状语从句省略形式。',
          miniDrill: {
            prompt: '微练：The highlight came when visitors tried ____ (operate) clay shadow figures themselves.',
            answer: 'operating',
            tip: 'try doing sth. 表示“尝试做某事（体验过程）”，填动名词 operating。'
          }
        }
      ],
      questionAnalyses: [
        {
          qNo: '写作要点1',
          score: 5,
          typeTag: '新闻导语 · 时空与规模交代',
          stem: '交代活动时间、地点、主办方及参与情况',
          answer: '首句简洁给出上周六下午、校园文化中心、校英语社团主办及八十余名学生热情参与。',
          evidenceQuote: 'Last Saturday afternoon, our English Club hosted a lively Shadow-Puppet Workshop at the Campus Culture Center, attracting over eighty enthusiastic students.',
          paraphraseMap: '时间地点参与情况 ⇄ Last Saturday afternoon + Campus Culture Center + attracting over eighty enthusiastic students',
          distractors: '新闻标题与导语切忌拖沓成书信体（无需 Dear...），用现在分词 attracting 带出参与规模最利落。',
          analysis: '符合校英文网站新闻体裁，开门见山完成信息覆盖。'
        },
        {
          qNo: '写作要点2',
          score: 6,
          typeTag: '主体刻画 · 非遗体验亮点',
          stem: '展示皮影雕刻、操纵与英文配音亮点',
          answer: '以“Guided by...”写出雕刻精细皮革纹样，再用“The highlight came when...”精彩呈现幕后竹签操纵与英文配音联动。',
          evidenceQuote: 'Guided by a visiting folk artist, participants first learned to carve delicate patterns... operating traditional puppets with bamboo rods while performing creative English dubbing...',
          paraphraseMap: '雕刻、操纵与英文配音 ⇄ carve delicate patterns + operating puppets with bamboo rods + English dubbing',
          distractors: '避免泛泛写“we did many interesting activities”，一定要落地具体操作细节（translucent leather / bamboo rods / white screen）。',
          analysis: '把中国非遗匠心与英语社团特色有机融合，细节精准地道。'
        },
        {
          qNo: '写作要点3',
          score: 4,
          typeTag: '报道收束 · 反响与传承意义',
          stem: '总结师生反响及活动文化价值',
          answer: '点明工坊广受赞誉，为非遗注入新活力并搭建传统工艺与英语表达的桥梁。',
          evidenceQuote: 'The workshop received warm praise for breathing new life into intangible heritage and offering a joyful bridge between traditional craftsmanship and English expression.',
          paraphraseMap: '反响与意义 ⇄ received warm praise for breathing new life into intangible heritage',
          distractors: '字数控制在90词左右，既完整覆盖要点又无冗余废话。',
          analysis: '结尾大气而不空洞，完美扣合文化传承主题。'
        }
      ],
      questions: [],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 传统文化与创新传播迁移 1',
          source: '用英文讲述中国故事，为这项古老的非遗手艺注入了新的生机。',
          reference: 'Telling Chinese stories in English breathes new life into this ancient intangible heritage craft.',
          keyPoints: [
            { label: 'breathes new life into', patterns: ['breathes new life into', 'new life'] }
          ]
        },
        {
          directionLabel: '汉译英 · 传统文化与创新传播迁移 2',
          source: '校园皮影工坊不仅展现了古代匠人的智慧，也促进了跨文化理解。',
          reference: 'The campus shadow-puppet workshop not only reflects the wisdom of ancient artisans, but also promotes cross-cultural understanding.',
          keyPoints: [
            { label: 'promotes cross-cultural understanding', patterns: ['cross-cultural'] }
          ]
        }
      ]
    },

    // =========================================================================
    // 04-09 读后续写 · 校园成长与团队抉择 (campus_growth)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s04_09',
      sectionKey: 'continuation_writing',
      topicKey: 'campus_growth',
      title: '辩论决赛前的抉择与并肩上场（2025湖北新高考模拟卷（四） 读后续写）',
      stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

Twenty minutes before the city high school English debate final, the backstage corridor outside the main auditorium hummed with nervous energy. Inside Prep Room B, senior captain Lin Xuan sat before a mirror, silently rehearsing her closing argument. Winning tonight’s championship—and perhaps the Best Speaker trophy she had chased for two years—depended heavily on how sharply she delivered those final four minutes.

Her teammate Su Ran, a soft-spoken freshman assigned to the third-speaker slot after an older member fell ill, paced near the window with a trembling stack of white index cards. Although Su Ran had brilliant evidence in her research binder, she had never spoken before three hundred people and had already stumbled twice during yesterday’s practice.

“I’m stepping out for a sip of water,” Su Ran murmured, her pale face barely hiding her panic. Lin Xuan glanced at the wall clock: 18:42. If she stayed inside the quiet room for another fifteen minutes, she could polish two tricky statistics and lock down her personal speech. Yet something in Su Ran’s rigid shoulders made Lin Xuan pause.

Two minutes later, Lin Xuan stepped into the hallway to check on her junior partner—just in time to hear a sharp slap of paper against the tile floor. Su Ran had dropped all twenty numbered note cards, and a rush of air from the swinging door blew several sheets under a bench. Kneeling awkwardly with her red cheeks burning, Su Ran whispered, “Maybe you should ask the reserve speaker to take my place. I’m going to ruin the whole team’s final.”

注意：
1. 续写词数应为 150 个左右；
2. 请按如下格式在相应位置作答。

Paragraph 1:
Watching the scattered index cards across the hallway floor, I froze for a second. ___________________________________________________________________________________

Paragraph 2:
When the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands. ___________________________________________________________________________________`,
      modelEssay: {
        tierLabel: '湖北新高考 23–25 分实战标杆范文（抉择取舍自然 · 舞台成长动人）',
        en: 'Watching the scattered index cards across the hallway floor, I froze for a second. My mind flashed back to my unfinished closing notes waiting on the desk inside Prep Room B. Yet one look at Su Ran’s glistening eyes made the choice clear: a trophy meant nothing if my teammate stood alone in fear. Kneeling beside her, I quickly gathered the numbered cards and slipped them back into order. “Nobody speaks their first final without shaking,” I said gently, guiding her to sit on the bench. For the next ten minutes, I skipped my own rehearsal and walked her through three slow breaths, marking only three key phrases in bright ink so she wouldn’t have to read every line.\n\nWhen the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands. When it was her turn to counter the opposing team, she glanced briefly at her simplified cards, looked up into the bright stage lights, and delivered every piece of evidence with surprising clarity and calm. Inspired by her courage, I stepped up for my closing speech without worrying about polished tricks, speaking straight from the heart about unity and fairness. Although the judges later awarded the Best Speaker medal to an opponent, our school lifted the team championship cup together—a victory far brighter than any solo prize.',
        zh: '望着散落在走廊地板上的索引卡，我愣了一秒钟。我的脑海里闪过B号备赛室桌上那份尚未打磨完的结辩笔记。然而，只看了一眼苏然泛着泪光的双眼，抉择便瞬间清晰：如果队友独自陷在恐惧里，奖杯又有什么意义？我在她身旁蹲下，迅速拾起带编号的卡片并按顺序理好。“没有谁第一次站上决赛舞台是不紧张发抖的，”我轻声说道，引导她在长椅上坐下。接下来的十分钟里，我放下自己的个人排练，带她做起三次缓慢深呼吸，并用亮色水笔标出最核心的三个关键词，让她不必再逐字念稿。\n\n当主持人终于请我们队登台时，苏然双手稳稳握住了话筒。轮到她反驳对方辩友时，她简短扫了一眼精简后的提示卡，抬起头望向明亮的舞台灯光，条理清晰、沉着冷静地陈述了每一条论据。受她勇气的鼓舞，轮到我发表结辩陈词时，我也抛开了花哨技巧的顾虑，发自内心地谈起团结与公正。尽管评委最终将最佳辩手奖颁给了对手，但我们全校队员一起高举起了团体冠军奖杯——这份胜利比任何个人奖项都要闪耀动人。'
      },
      sentences: [
        {
          id: 's04_09_s1',
          en: 'Watching the scattered index cards across the hallway floor, I froze for a second.',
          zh: '望着散落在走廊地板上的索引卡，我愣了一秒钟。',
          highlightWords: ['scattered', 'freeze']
        },
        {
          id: 's04_09_s2',
          en: 'Yet one look at Su Ran’s glistening eyes made the choice clear: a trophy meant nothing if my teammate stood alone in fear.',
          zh: '然而，只看了一眼苏然泛着泪光的双眼，抉择便瞬间清晰：如果队友独自陷在恐惧里，奖杯又有什么意义？',
          highlightWords: ['glistening', 'trophy']
        },
        {
          id: 's04_09_s3',
          en: 'For the next ten minutes, I skipped my own rehearsal and walked her through three slow breaths, marking only three key phrases in bright ink so she wouldn’t have to read every line.',
          zh: '接下来的十分钟里，我放下自己的个人排练，带她做起三次缓慢深呼吸，并用亮色水笔标出最核心的三个关键词，让她不必再逐字念稿。',
          highlightWords: ['rehearsal', 'bright ink']
        },
        {
          id: 's04_09_s4',
          en: 'When the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands.',
          zh: '当主持人终于请我们队登台时，苏然双手稳稳握住了话筒。',
          highlightWords: ['moderator', 'grip']
        },
        {
          id: 's04_09_s5',
          en: 'When it was her turn to counter the opposing team, she glanced briefly at her simplified cards, looked up into the bright stage lights, and delivered every piece of evidence with surprising clarity and calm.',
          zh: '轮到她反驳对方辩友时，她简短扫了一眼精简后的提示卡，抬起头望向明亮的舞台灯光，条理清晰、沉着冷静地陈述了每一条论据。',
          highlightWords: ['counter', 'clarity']
        },
        {
          id: 's04_09_s6',
          en: 'Inspired by her courage, I stepped up for my closing speech without worrying about polished tricks, speaking straight from the heart about unity and fairness.',
          zh: '受她勇气的鼓舞，轮到我发表结辩陈词时，我也抛开了花哨技巧的顾虑，发自内心地谈起团结与公正。',
          highlightWords: ['unity', 'fairness']
        },
        {
          id: 's04_09_s7',
          en: 'Although the judges later awarded the Best Speaker medal to an opponent, our school lifted the team championship cup together—a victory far brighter than any solo prize.',
          zh: '尽管评委最终将最佳辩手奖颁给了对手，但我们全校队员一起高举起了团体冠军奖杯——这份胜利比任何个人奖项都要闪耀动人。',
          highlightWords: ['opponent', 'championship']
        }
      ],
      templateFramework: [
        {
          stage: 'Paragraph 1 · 权衡取舍 + 蹲身拾卡 + 实操减压（75词左右）',
          formula: 'Watching the scattered index cards..., I froze for a second. My mind flashed back to [my own goal], yet one look at [teammate] made the choice clear. Kneeling beside her, I gathered... For the next ten minutes, I skipped... and helped her [breathing + simplifying cards]...',
          tip: '必须回应核心矛盾“打磨个人最佳辩手讲稿 vs. 帮新队友渡过难关”，并用具体助人方法（呼吸调整 + 提炼3个关键词）铺垫第二段苏然的稳健表现。'
        },
        {
          stage: 'Paragraph 2 · 舞台绽放 + 相互成就 + 团队胜于个人（75词左右）',
          formula: 'When the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands. When it was her turn, she delivered... Inspired by her courage, I spoke straight from the heart... Although [solo award missed], we lifted [team trophy] together...',
          tip: '结尾刻意设计“虽未拿个人最佳辩手，却共同举起团体冠军杯”，既真实不狗血，又强力升华团队精神与成长主题！'
        }
      ],
      writingAnalysis: {
        promptBreakdown: '【读后续写冲突与人称衔接指南】\n1. 人称视角切换提示：前文用第三人称“Lin Xuan”叙述，但两段给定首句改用第一人称“I”（即以队长林轩视角展开续写），作答时务必保持第一人称“I”与“we”一贯到底！\n2. 核心冲突：决赛前20分钟，留屋润色结辩拿个人最佳辩手（Best Speaker trophy）还是走出房间帮吓哭的高一学妹苏然（Su Ran）稳住阵脚。\n3. 段落衔接设计：\n- 第一段承接看见散落卡片后的短暂停顿，展现内心闪回与坚定取舍，蹲身捡卡排序、带她做深呼吸并把繁杂讲稿浓缩为三个关键词；\n- 第二段承接“steady hands”上台画面，写苏然反驳条理清晰、反过来鼓舞“我”真诚结辩，最终虽无个人最佳辩手奖牌却共同捧回团体冠军奖杯，圆满闭环。',
        modelEssay: 'Watching the scattered index cards across the hallway floor, I froze for a second. My mind flashed back to my unfinished closing notes waiting on the desk inside Prep Room B. Yet one look at Su Ran’s glistening eyes made the choice clear: a trophy meant nothing if my teammate stood alone in fear. Kneeling beside her, I quickly gathered the numbered cards and slipped them back into order. “Nobody speaks their first final without shaking,” I said gently, guiding her to sit on the bench. For the next ten minutes, I skipped my own rehearsal and walked her through three slow breaths, marking only three key phrases in bright ink so she wouldn’t have to read every line.\n\nWhen the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands. When it was her turn to counter the opposing team, she glanced briefly at her simplified cards, looked up into the bright stage lights, and delivered every piece of evidence with surprising clarity and calm. Inspired by her courage, I stepped up for my closing speech without worrying about polished tricks, speaking straight from the heart about unity and fairness. Although the judges later awarded the Best Speaker medal to an opponent, our school lifted the team championship cup together—a victory far brighter than any solo prize.',
        modelTranslation: '望着散落在走廊地板上的索引卡，我愣了一秒钟。我的脑海里闪过B号备赛室桌上那份尚未打磨完的结辩笔记。然而，只看了一眼苏然泛着泪光的双眼，抉择便瞬间清晰：如果队友独自陷在恐惧里，奖杯又有什么意义？我在她身旁蹲下，迅速拾起带编号的卡片并按顺序理好。“没有谁第一次站上决赛舞台是不紧张发抖的，”我轻声说道，引导她在长椅上坐下。接下来的十分钟里，我放下自己的个人排练，带她做起三次缓慢深呼吸，并用亮色水笔标出最核心的三个关键词，让她不必再逐字念稿。\n\n当主持人终于请我们队登台时，苏然双手稳稳握住了话筒。轮到她反驳对方辩友时，她简短扫了一眼精简后的提示卡，抬起头望向明亮的舞台灯光，条理清晰、沉着冷静地陈述了每一条论据。受她勇气的鼓舞，轮到我发表结辩陈词时，我也抛开了花哨技巧的顾虑，发自内心地谈起团结与公正。尽管评委最终将最佳辩手奖颁给了对手，但我们全校队员一起高举起了团体冠军奖杯——这份胜利比任何个人奖项都要闪耀动人。',
        continuationLogic: {
          para1Lead: 'Watching the scattered index cards across the hallway floor, I froze for a second.',
          para1Flow: '闪回个人讲稿与奖杯诱惑 → 看见学妹泪光做出果断取舍 → 蹲身拾卡理顺 + 语言共情安抚 + 实操深呼吸与卡片划重点减负，完美铺垫上台稳住心态。',
          para2Lead: 'When the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands.',
          para2Flow: '苏然流畅自信反驳 → 反过来激励“我”真挚结辩 → 个人奖虽旁落但全队捧起团体冠军杯，深化“成就队友即成就团队”的成长主题。'
        },
        highlights: [
          {
            unitId: 's04_09_hl1',
            kind: '心理抉择句',
            title: '踩分亮点句 #1 · 心理冲突一秒决断',
            sentence: 'Yet one look at Su Ran’s glistening eyes made the choice clear: a trophy meant nothing if my teammate stood alone in fear.',
            translation: '然而，只看了一眼苏然泛着泪光的双眼，抉择便瞬间清晰：如果队友独自陷在恐惧里，奖杯又有什么意义？',
            analysis: 'glistening eyes 精准刻画含泪眼眸，冒号后点破团队精神价值观，使“放弃润色个人稿件”的抉择极具感染力。'
          },
          {
            unitId: 's04_09_hl2',
            kind: '实用助人动作链',
            title: '踩分亮点句 #2 · 接地气的备赛指导动作',
            sentence: 'For the next ten minutes, I skipped my own rehearsal and walked her through three slow breaths, marking only three key phrases in bright ink so she wouldn’t have to read every line.',
            translation: '接下来的十分钟里，我放下自己的个人排练，带她做起三次缓慢深呼吸，并用亮色水笔标出最核心的三个关键词，让她不必再逐字念稿。',
            analysis: '“三组深呼吸 + 标出三个关键词”让“help”变得具体可感，逻辑上无缝支撑第二段她只瞄一眼卡片便脱口而出。'
          },
          {
            unitId: 's04_09_hl3',
            kind: '主旨升华收尾句',
            title: '踩分亮点句 #3 · 舍小奖赢大胜的余韵收束',
            sentence: 'Although the judges later awarded the Best Speaker medal to an opponent, our school lifted the team championship cup together—a victory far brighter than any solo prize.',
            translation: '尽管评委最终将最佳辩手奖颁给了对手，但我们全校队员一起高举起了团体冠军奖杯——这份胜利比任何个人奖项都要闪耀动人。',
            analysis: '以个人奖落空反衬团队冠军杯的耀眼，既呼应开篇对 Best Speaker 奖杯的执念，又让人物弧光瞬间圆满。'
          }
        ]
      },
      vocabNetwork: [
        {
          word: 'scattered',
          phonetic: '/ˈskætəd/',
          textbookRef: '人教版必修一 Unit 4 P52',
          polysemyAndPos: 'adj. 散落的，零散分布的（scattered index cards 散落的卡片）。',
          wordFamily: 'scatter (v. 撒开/散落) → scattered (adj.)',
          confusable: { pairs: 'scattered（散落四处的） vs. shattered（粉碎破灭的）', mnemonic: 'sc-(散开)+atter → 四处散落(scattered)；sh-震碎(shattered)。' },
          synonyms: 'strewn, spread out, dispersed',
          antonyms: 'gathered, stacked, tidy',
          collocations: 'scattered papers / scatter across the floor'
        },
        {
          word: 'glistening',
          phonetic: '/ˈɡlɪsnɪŋ/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'adj. 闪亮湿润的，含泪闪光的（glistening eyes 含泪闪烁的眼睛）。',
          wordFamily: 'glisten (v. 闪亮，注意 t 不发音！) → glistening (adj.)',
          confusable: { pairs: 'glistening（湿润闪光的） vs. listening（倾听）', mnemonic: '多一个 g 像水珠(g)在眼睛或露珠上闪光(glisten)。' },
          synonyms: 'teary, shining, sparkling, moist',
          antonyms: 'dry, dull, blank',
          collocations: 'glistening eyes / glisten with tears'
        },
        {
          word: 'rehearsal',
          phonetic: '/rɪˈhɜːsl/',
          textbookRef: '人教版必修二 Unit 5 P54',
          polysemyAndPos: 'n. 排练，彩排，预演（skipped my own rehearsal）。',
          wordFamily: 'rehearse (v. 排练) → rehearsal (n.)',
          confusable: { pairs: 'rehearsal（排练） vs. refusal（拒绝）', mnemonic: 're-(反复)+hear(听自己背诵试讲) → 彩排排练(rehearsal)。' },
          synonyms: 'practice, run-through, preparation, drill',
          antonyms: 'improvisation, live performance',
          collocations: 'dress rehearsal / skip rehearsal'
        },
        {
          word: 'grip',
          phonetic: '/ɡrɪp/',
          textbookRef: '人教版选择性必修二 Unit 5 P52',
          polysemyAndPos: 'v. 紧握，抓牢（gripped the microphone with steady hands；双写 p：gripped）；n. 紧握，掌控。',
          wordFamily: 'grip (v./n. gripped-gripping)',
          confusable: { pairs: 'grip（紧握抓牢） vs. slip（滑落/滑倒）', mnemonic: 'gr-五指紧抓(grip)；sl-脚底一滑(slip)。' },
          synonyms: 'grasp, hold tightly, clutch, clasp',
          antonyms: 'release, let go, drop',
          collocations: 'grip the microphone / lose one’s grip'
        },
        {
          word: 'counter',
          phonetic: '/ˈkaʊntə(r)/',
          textbookRef: '人教版选择性必修一 Unit 1 P6',
          polysemyAndPos: 'v. 【辩论高频】反驳，回击（counter the opposing team）；n. 柜台；adv. 相反地。',
          wordFamily: 'counter (v./n./adv.) → counterargument (n. 反驳论点)',
          confusable: { pairs: 'counter（反驳/柜台） vs. encounter（偶遇）', mnemonic: 'counter-(反方向对着干) → 辩论赛针锋相对反驳(counter)。' },
          synonyms: 'rebut, refute, challenge, respond to',
          antonyms: 'agree with, concede, support',
          collocations: 'counter an argument / counter-attack'
        },
        {
          word: 'clarity',
          phonetic: '/ˈklærəti/',
          textbookRef: '人教版选择性必修三 Unit 2 P19',
          polysemyAndPos: 'n. 清晰，条理分明（with surprising clarity and calm）。',
          wordFamily: 'clear (adj. 清晰的) → clarify (v. 澄清) → clarity (n.)',
          confusable: { pairs: 'clarity（清晰明朗） vs. charity（慈善）', mnemonic: 'clar-(clear 清晰)+ity → 思路声音极其清晰(clarity)。' },
          synonyms: 'clearness, precision, fluency, lucidity',
          antonyms: 'confusion, vagueness, hesitation',
          collocations: 'speak with clarity / inner clarity'
        },
        {
          word: 'unity',
          phonetic: '/ˈjuːnəti/',
          textbookRef: '人教版必修一 Unit 3 P38',
          polysemyAndPos: 'n. 团结一致，齐心协力（unity and fairness）。',
          wordFamily: 'unite (v. 团结) → united (adj. 团结的) → unity (n.)',
          confusable: { pairs: 'unity（团结一致） vs. community（社区）', mnemonic: 'uni-(一)+ty → 众人拧成一股绳合而为一(unity)。' },
          synonyms: 'solidarity, teamwork, harmony, togetherness',
          antonyms: 'division, conflict, isolation',
          collocations: 'team unity / stand in unity'
        },
        {
          word: 'solo',
          phonetic: '/ˈsəʊləʊ/',
          textbookRef: '人教版必修二 Unit 5 P52',
          polysemyAndPos: 'adj./n. 单独的，个人的（any solo prize 个人奖项）；独奏。',
          wordFamily: 'solo (adj./adv./n.) → soloist (n. 独奏者)',
          confusable: { pairs: 'solo（单人的/独奏） vs. solid（坚固的）', mnemonic: 'sol-(单独太阳)=一个人的独角戏(solo)。' },
          synonyms: 'individual, single, lone, personal',
          antonyms: 'team, collective, joint, group',
          collocations: 'solo victory / solo performance'
        }
      ],
      syntaxDissections: [
        {
          id: 's04_09_syn1',
          sentence: 'When it was her turn to counter the opposing team, she glanced briefly at her simplified cards, looked up into the bright stage lights, and delivered every piece of evidence with surprising clarity and calm.',
          zh: '轮到她反驳对方辩友时，她简短扫了一眼精简后的提示卡，抬起头望向明亮的舞台灯光，条理清晰、沉着冷静地陈述了每一条论据。',
          segments: [
            { text: 'When it was her turn to counter the opposing team,', role: 'modifier', label: 'When 时间状语从句（it is one’s turn to do 轮到某人做…）' },
            { text: 'she glanced briefly at her simplified cards, looked up into the bright stage lights, and delivered every piece of evidence', role: 'trunk', label: '主干：三连动作链（glanced..., looked up..., and delivered...）' },
            { text: 'with surprising clarity and calm.', role: 'modifier', label: '方式介词短语刻画表现状态' }
          ],
          trunkSummary: 'She glanced at her cards, looked up, and delivered every piece of evidence.',
          modifierSummary: '三连动词短语（低头瞄卡 → 抬头望灯 → 稳健陈述）精准还原紧张新秀克服怯场的精彩瞬间，极具画面节奏。',
          gaokaoGrammarPoint: '【读后续写动作三连+语法填空】It is one’s turn to do sth.；动词三连并列 A, B, and C 保持时态完全一致（均为一般过去时）。',
          miniDrill: {
            prompt: '读后续写微练：Taking a deep breath, she stepped onto the stage, gripped the mic, and ____ (begin) to speak.',
            answer: 'began',
            tip: 'stepped, gripped, and began 三连动作时态一致，用一般过去时 began。'
          }
        },
        {
          id: 's04_09_syn2',
          sentence: 'Inspired by her courage, I stepped up for my closing speech without worrying about polished tricks, speaking straight from the heart about unity and fairness.',
          zh: '受她勇气的鼓舞，轮到我发表结辩陈词时，我也抛开了花哨技巧的顾虑，发自内心地谈起团结与公正。',
          segments: [
            { text: 'Inspired by her courage,', role: 'modifier', label: '句首过去分词短语作原因状语（受她鼓舞）' },
            { text: 'I stepped up for my closing speech', role: 'trunk', label: '主干：主语+谓语+目的状语' },
            { text: 'without worrying about polished tricks,', role: 'modifier', label: '介词短语作伴随状语' },
            { text: 'speaking straight from the heart about unity and fairness.', role: 'modifier', label: '现在分词短语作伴随动作补充' }
          ],
          trunkSummary: 'I stepped up for my closing speech.',
          modifierSummary: '前有被动 Inspired 交代情感共振，后有 without worrying 和 speaking straight from the heart 描写自我放下的真诚转变。',
          gaokaoGrammarPoint: '【读后续写双考】句首 Inspired by... 过去分词作原因状语；句尾 speaking... 现在分词作伴随状语。',
          miniDrill: {
            prompt: '微练：____ (encourage) by her teammate’s steady voice, Lin Xuan delivered a heartfelt speech.',
            answer: 'Encouraged',
            tip: 'Lin Xuan 与 encourage 为被动关系，句首填过去分词 Encouraged。'
          }
        }
      ],
      questionAnalyses: [
        {
          qNo: '续写段落1',
          score: 12.5,
          typeTag: '内心抉择 · 动作安抚与减负备赛',
          stem: 'Watching the scattered index cards across the hallway floor, I froze for a second.',
          answer: '以第一人称“I”切入（回应题目人称切换），先在个人最佳辩手讲稿与队友恐惧间闪回决断，再蹲身拾卡、轻声共情、带做三次深呼吸并简化卡片至三个关键词。',
          evidenceQuote: 'If she stayed inside the quiet room for another fifteen minutes, she could polish two tricky statistics and lock down her personal speech... Su Ran had dropped all twenty numbered note cards',
          paraphraseMap: '解决核心两难抉择 + 帮队友克服怯场（breathing + marking key phrases）',
          distractors: '注意避免继续用第三人称“Lin Xuan”写，必须紧跟首句“I”保持第一人称；也不要让备用队员替补，否则失去共同克服恐惧的意义。',
          analysis: '第一段既交待内心权衡，又通过具体减压方法合理解释学妹为何第二段能稳住上场。'
        },
        {
          qNo: '续写段落2',
          score: 12.5,
          typeTag: '舞台高光 · 双向成就与团队升华',
          stem: 'When the moderator finally called our team onto the stage, Su Ran gripped the microphone with steady hands.',
          answer: '苏然凭借精简提示卡清晰自信完成反驳，其勇气反哺“我”放下算计真诚结辩，最终虽失个人最佳辩手却共同举起团体冠军杯。',
          evidenceQuote: 'Winning tonight’s championship—and perhaps the Best Speaker trophy she had chased for two years...',
          paraphraseMap: '团体冠军（championship） vs. 个人最佳辩手（Best Speaker trophy）的格局升华',
          distractors: '切忌安排学妹和自己同时包揽所有个人奖的悬浮大团圆，“失去个人奖却赢得团体杯”更真实且深刻扣题。',
          analysis: '双向奔赴的情感线与高水准成长收尾，达湖北新高考读后续写第五档满分水准。'
        }
      ],
      questions: [],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 校园成长与团队担当迁移 1',
          source: '放下个人焦虑并向紧张的队友伸出援手，让她收获了更深厚的团队友谊。',
          reference: 'Putting aside personal anxiety and reaching out to her nervous teammate earned her deeper team friendship.',
          keyPoints: [
            { label: 'reaching out to', patterns: ['reaching out'] }
          ]
        },
        {
          directionLabel: '汉译英 · 校园成长与团队担当迁移 2',
          source: '当他们并肩站在领奖台上时，她深刻领悟到团队荣耀远胜于个人奖杯。',
          reference: 'Standing side by side on the stage, she deeply realized that team glory far outshines any solo trophy.',
          keyPoints: [
            { label: 'outshines any solo trophy', patterns: ['outshines', 'solo'] }
          ]
        }
      ]
    }
  ]
};

export const EXAM_SETS = [SET_03, SET_04];
