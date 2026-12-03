// Hubei New Gaokao Senior High English Expansion Batch 07 (Sets 13 & 14)
// Set 13: 2026年 湖北新高考冲刺预测卷（一） (qb_en_hb_s13_01 .. qb_en_hb_s13_09)
// Set 14: 2026年 湖北新高考冲刺预测卷（二） (qb_en_hb_s14_01 .. qb_en_hb_s14_09)

export const EXAM_SETS = [
  {
    paper_year: '2026',
    paper_region: '湖北新高考冲刺预测卷（一）',
    source_file_name: '2026年湖北新高考冲刺预测卷（一）英语精编解析卷.docx',
    passages: [
      // =========================================================
      // Set 13 - Reading A (tech_innovation)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_01',
        sectionKey: 'reading_a',
        topicKey: 'tech_innovation',
        title: 'Open-Source Assistive Apps Built by Teen Coders',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Open-Source Assistive Apps Built by Teen Coders
Every spring, the Youth Civic Code Showcase invites high school programming clubs to release free, open-source tools designed with and for people with disabilities. Unlike commercial software locked behind costly subscriptions, every featured project publishes its source code online so local volunteers can adapt it to regional languages and school devices. Here are four standout student creations from this year's list.

EchoStep (Wuhan Maple High Robotics Club)
Built for visually impaired runners who train on standard 400-meter school tracks, EchoStep pairs a smartphone's motion sensors with gentle bone-conduction audio ticks. When a runner drifts more than 30 centimeters toward an inner or outer lane line, the ticks speed up on that ear alone, leaving ambient traffic and coaching calls clearly audible. The app runs completely offline after a single 18 MB download.

SignBridge (Changsha Starlight Coding Team)
Designed during a semester-long partnership with a deaf community center, SignBridge translates 600 everyday medical and library sign gestures into spoken Mandarin and text captions in real time. Instead of sending video clips to distant cloud servers, the teen developers trained a lightweight model that runs directly on mid-range tablets, protecting user privacy in clinics and counseling rooms.

CalmType (Nanjing Pinewood Tech Society)
Students with reading difficulties often struggle when web articles crowd dense paragraphs together. CalmType acts as a browser extension that re-spaces lines, applies soft cream backgrounds, and highlights syllable breaks without altering page links. Users can export any cleaned page as an audio-ready study sheet, and teachers can load custom classroom wordlists in under two minutes.

VoiceGrid (Chengdu Riverbend Makers)
For teenagers with limited hand mobility, tapping tiny tablet icons can be exhausting. VoiceGrid divides any screen into four large, high-contrast zones navigated by two simple breath or head-tilt switches—or short single-syllable voice cues. Built around open hardware standards, a complete two-switch adapter kit costs under 45 yuan in parts, with printable 3D case files included in the repository.

21. What do all four student projects have in common?
A. They require a paid monthly subscription.
B. They rely on high-speed cloud servers.
C. They share source code openly for free adaptation.
D. They were created exclusively for classroom teachers.

22. How does EchoStep guide visually impaired runners without blocking outside sounds?
A. By projecting bright lane lines onto the track.
B. By delivering audio ticks via bone-conduction cues.
C. By sending live alerts directly to a human coach.
D. By translating hand gestures into track instructions.

23. Which project is specifically aimed at users who find crowded text hard to read?
A. EchoStep.
B. SignBridge.
C. CalmType.
D. VoiceGrid.`,
        sentences: [
          {
            id: 's_1',
            en: 'Unlike commercial software locked behind costly subscriptions, every featured project publishes its source code online so local volunteers can adapt it to regional languages and school devices.',
            zh: '与被高昂订阅费锁住的商业软件不同，每个入选项目都在网上公开源代码，方便当地志愿者将其适配到地方语言和校园设备上。',
            highlightWords: ['commercial', 'subscription', 'adapt']
          },
          {
            id: 's_2',
            en: 'When a runner drifts more than 30 centimeters toward an inner or outer lane line, the ticks speed up on that ear alone, leaving ambient traffic and coaching calls clearly audible.',
            zh: '当跑者向内道或外道线偏离超过30厘米时，仅在那一侧耳畔响起的提示节拍会加快，同时让周围环境和教练呼喊声依然清晰可闻。',
            highlightWords: ['drift', 'ambient', 'audible']
          },
          {
            id: 's_3',
            en: 'Instead of sending video clips to distant cloud servers, the teen developers trained a lightweight model that runs directly on mid-range tablets, protecting user privacy in clinics and counseling rooms.',
            zh: '这些青少年开发者没有把视频片段上传至远程云服务器，而是训练了一个直接运行在中等配置平板上的轻量模型，从而保护诊所和咨询室中的用户隐私。',
            highlightWords: ['lightweight', 'privacy', 'counseling']
          },
          {
            id: 's_4',
            en: 'CalmType acts as a browser extension that re-spaces lines, applies soft cream backgrounds, and highlights syllable breaks without altering page links.',
            zh: 'CalmType 作为浏览器扩展插件运行，能够重新调整行距、铺设柔和米黄色背景并标出音节切分，同时不会破坏原有网页链接。',
            highlightWords: ['extension', 'highlight', 'alter']
          },
          {
            id: 's_5',
            en: 'VoiceGrid divides any screen into four large, high-contrast zones navigated by two simple breath or head-tilt switches—or short single-syllable voice cues.',
            zh: 'VoiceGrid 将任意屏幕划分为四个高对比度大区域，可通过两个简易的吹气或头部微倾开关，或简短的单音节语音指令进行导航。',
            highlightWords: ['contrast', 'navigate', 'cue']
          },
          {
            id: 's_6',
            en: 'Built around open hardware standards, a complete two-switch adapter kit costs under 45 yuan in parts, with printable 3D case files included in the repository.',
            zh: '这套设备基于开放硬件标准打造，全套双开关适配器零件成本不到45元，代码库中还附带了可直接打印的3D外壳文件。',
            highlightWords: ['adapter', 'repository', 'standard']
          }
        ],
        vocabNetwork: [
          {
            word: 'assistive',
            phonetic: '/əˈsɪstɪv/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'adj. 辅助的，助残的（科技语篇常与 technology / device / app 连用）',
            wordFamily: 'assist v. 协助；assistance n. 援助；assistant n. 助手',
            confusable: { pairs: 'assistive vs. resistant', mnemonic: 'assist- 表“站在身旁帮忙”→辅助的；resist- 表“反方向站立”→抵抗的。' },
            synonyms: 'supportive, helpful, aiding',
            antonyms: 'obstructive, hindering',
            collocations: 'assistive technology / assistive devices'
          },
          {
            word: 'subscription',
            phonetic: '/səbˈskrɪpʃn/',
            textbookRef: '人教版选择性必修二 Unit 1 P6',
            polysemyAndPos: 'n. 订阅费，会员包月服务；杂志订购',
            wordFamily: 'subscribe v. 订阅，赞成；subscriber n. 订阅者',
            confusable: { pairs: 'subscription vs. prescription', mnemonic: 'sub-（在下面写名字）→订阅；pre-（提前写下用药说明）→处方。' },
            synonyms: 'membership, enrollment',
            antonyms: 'cancellation, open access',
            collocations: 'costly subscription / cancel a subscription'
          },
          {
            word: 'adapt',
            phonetic: '/əˈdæpt/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'v. 适配，调整使适应；改编（影视/剧本）',
            wordFamily: 'adaptation n. 适应，改编本；adaptable adj. 适应性强的',
            confusable: { pairs: 'adapt vs. adopt', mnemonic: 'adapt 含 a(adjust) 表“调整适应”；adopt 含 o(own) 表“收养/采纳”。' },
            synonyms: 'adjust, tailor, modify',
            antonyms: 'neglect, keep rigid',
            collocations: 'adapt A to B / adapt to new conditions'
          },
          {
            word: 'audible',
            phonetic: '/ˈɔːdəbl/',
            textbookRef: '人教版选择性必修一 Unit 4 P40',
            polysemyAndPos: 'adj. 听得见的，清晰的',
            wordFamily: 'inaudible adj. 听不见的；audience n. 听众；audio adj. 音频的',
            confusable: { pairs: 'audible vs. edible', mnemonic: 'aud-（听，如 audio）→听得见的；ed-（吃）→可食用的。' },
            synonyms: 'hearable, distinct, clear',
            antonyms: 'inaudible, silent, muted',
            collocations: 'clearly audible / barely audible'
          },
          {
            word: 'privacy',
            phonetic: '/ˈprɪvəsi/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'n. 隐私，信息安全，私密空间',
            wordFamily: 'private adj. 私人的；privately adv. 私下地',
            confusable: { pairs: 'privacy vs. privilege', mnemonic: 'privacy 对应 private“私人隐私”；privilege 对应“特权”。' },
            synonyms: 'confidentiality, secrecy',
            antonyms: 'publicity, exposure',
            collocations: 'protect user privacy / invade privacy'
          },
          {
            word: 'alter',
            phonetic: '/ˈɔːltə(r)/',
            textbookRef: '人教版选择性必修三 Unit 2 P18',
            polysemyAndPos: 'v. 改变，改动（外观/结构/计划）',
            wordFamily: 'alteration n. 变更；unaltered adj. 未改变的',
            confusable: { pairs: 'alter vs. altar', mnemonic: 'alter（e 表动词“改变”）；altar（a 表名词“祭坛”）。' },
            synonyms: 'modify, adjust, revise',
            antonyms: 'preserve, maintain, retain',
            collocations: 'alter page links / alter one’s routine'
          },
          {
            word: 'navigate',
            phonetic: '/ˈnævɪɡeɪt/',
            textbookRef: '人教版选择性必修四 Unit 3 P26',
            polysemyAndPos: 'v. 操作浏览（界面/网页）；导航，航行',
            wordFamily: 'navigation n. 导航；navigator n. 领航员',
            confusable: { pairs: 'navigate vs. negotiate', mnemonic: 'nav-（船/方向）→导航浏览；negoti-（商谈）→谈判协商。' },
            synonyms: 'browse, steer, operate',
            antonyms: 'wander aimlessly, stall',
            collocations: 'navigate the screen / navigate obstacles'
          },
          {
            word: 'contrast',
            phonetic: '/ˈkɒntrɑːst/',
            textbookRef: '人教版必修三 Unit 4 P42',
            polysemyAndPos: 'n. 对比度，明显反差；v. 形成对照',
            wordFamily: 'contrasting adj. 截然不同的；contrastive adj. 对比的',
            confusable: { pairs: 'contrast vs. contract', mnemonic: 'contrast 结尾 st 联想 stand against（对比）；contract 结尾 ct 联想“合同”。' },
            synonyms: 'difference, distinction, comparison',
            antonyms: 'similarity, resemblance',
            collocations: 'high-contrast zones / in sharp contrast to'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Unlike commercial software locked behind costly subscriptions, every featured project publishes its source code online so local volunteers can adapt it to regional languages and school devices.',
            zh: '与被高昂订阅费锁住的商业软件不同，每个入选项目都在网上公开源代码，方便当地志愿者将其适配到地方语言和校园设备上。',
            segments: [
              { text: 'Unlike commercial software locked behind costly subscriptions,', role: 'modifier', label: '介词短语+过去分词作后置定语' },
              { text: 'every featured project publishes its source code online', role: 'trunk', label: '主句核心主干' },
              { text: 'so local volunteers can adapt it to regional languages and school devices.', role: 'clause', label: 'so 引导结果/目的状语从句' }
            ],
            trunkSummary: 'every featured project publishes its source code online',
            modifierSummary: '句首 Unlike 介词短语含过去分词短语 locked behind... 作定语，句尾 so 引导状语从句说明开源收益。',
            gaokaoGrammarPoint: '过去分词短语作后置定语（locked behind...）与 so 引导的结果状语从句辨析。',
            miniDrill: {
              prompt: '指出句中 locked 的语法成分及与 software 的逻辑关系。',
              answer: '过去分词作后置定语修饰 software，二者构成被动关系（software is locked）。',
              tip: '判断非谓语作定语先看被修饰名词与动作是主动还是被动。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Instead of sending video clips to distant cloud servers, the teen developers trained a lightweight model that runs directly on mid-range tablets, protecting user privacy in clinics and counseling rooms.',
            zh: '这些青少年开发者没有把视频片段上传至远程云服务器，而是训练了一个直接运行在中等配置平板上的轻量模型，从而保护诊所和咨询室中的用户隐私。',
            segments: [
              { text: 'Instead of sending video clips to distant cloud servers,', role: 'modifier', label: '句首介短对比状语' },
              { text: 'the teen developers trained a lightweight model', role: 'trunk', label: '主句主谓宾主干' },
              { text: 'that runs directly on mid-range tablets,', role: 'clause', label: 'that 引导定语从句修饰 model' },
              { text: 'protecting user privacy in clinics and counseling rooms.', role: 'modifier', label: '现在分词作结果状语' }
            ],
            trunkSummary: 'the teen developers trained a lightweight model',
            modifierSummary: 'Instead of 引出对比方案，that 从句限定模型运行位置，句尾 protecting 短语表自然结果。',
            gaokaoGrammarPoint: '定语从句与句尾现在分词短语作结果状语的叠加结构。',
            miniDrill: {
              prompt: '为什么句尾用 protecting 而不是 protected？',
              answer: '逻辑主语是前面“本地运行轻量模型”整件事或 developers，与 protect 之间是主动关系，表示顺理成章的结果。',
              tip: '逗号隔开的句尾 V-ing 常表自然而然产生的结果。'
            }
          }
        ],
        questions: [
          {
            qNo: '21',
            score: 2.5,
            typeTag: '细节理解·共同特征',
            stem: 'What do all four student projects have in common?',
            options: [
              'A. They require a paid monthly subscription.',
              'B. They rely on high-speed cloud servers.',
              'C. They share source code openly for free adaptation.',
              'D. They were created exclusively for classroom teachers.'
            ],
            answer: 'C',
            evidenceQuote: 'Unlike commercial software locked behind costly subscriptions, every featured project publishes its source code online so local volunteers can adapt it to regional languages and school devices.',
            paraphraseMap: 'publishes its source code online so local volunteers can adapt it → share source code openly for free adaptation',
            distractors: 'A与原文“Unlike... costly subscriptions”相反；B仅涉及SignBridge反面提及；D“exclusively for teachers”以偏概全。',
            analysis: '第一段明确指出所有入选项目都在网上免费公开源代码，供当地志愿者按需适配，对应 C 项。'
          },
          {
            qNo: '22',
            score: 2.5,
            typeTag: '细节理解·工作原理',
            stem: 'How does EchoStep guide visually impaired runners without blocking outside sounds?',
            options: [
              'A. By projecting bright lane lines onto the track.',
              'B. By delivering audio ticks via bone-conduction cues.',
              'C. By sending live alerts directly to a human coach.',
              'D. By translating hand gestures into track instructions.'
            ],
            answer: 'B',
            evidenceQuote: 'EchoStep pairs a smartphone’s motion sensors with gentle bone-conduction audio ticks... leaving ambient traffic and coaching calls clearly audible.',
            paraphraseMap: 'bone-conduction audio ticks → audio ticks via bone-conduction cues',
            distractors: 'A、C均为无中生有；D混淆了 SignBridge 的手势翻译功能。',
            analysis: 'EchoStep 通过轻柔的骨传导节拍提示方向偏离，不堵塞耳道，从而保证环境声与教练指令清晰可闻，故选 B。'
          },
          {
            qNo: '23',
            score: 2.5,
            typeTag: '细节理解·项目匹配',
            stem: 'Which project is specifically aimed at users who find crowded text hard to read?',
            options: [
              'A. EchoStep.',
              'B. SignBridge.',
              'C. CalmType.',
              'D. VoiceGrid.'
            ],
            answer: 'C',
            evidenceQuote: 'Students with reading difficulties often struggle when web articles crowd dense paragraphs together. CalmType acts as a browser extension that re-spaces lines...',
            paraphraseMap: 'crowd dense paragraphs together / reading difficulties → find crowded text hard to read',
            distractors: 'EchoStep 针对视障跑者，SignBridge 针对听障交流，VoiceGrid 针对手部活动受限者。',
            analysis: '由 CalmType 段落首句可知，该项目专为面对密集排版的阅读困难学生设计，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科技助残写译迁移 1',
            source: '通过开源源代码，学生团队让当地志愿者能够将无障碍应用适配到不同设备上。',
            reference: 'By opening up their source code, the student teams allow local volunteers to adapt assistive apps to different devices.',
            keyPoints: [
              { label: 'adapt...to...', patterns: ['adapt', 'to'] },
              { label: 'assistive apps', patterns: ['assistive'] }
            ]
          },
          {
            directionLabel: '汉译英 · 科技助残写译迁移 2',
            source: '在本地设备上运行轻量模型既提升了效率，又能负责任地保护用户隐私。',
            reference: 'Running a lightweight model on local devices boosts efficiency while protecting user privacy responsibly.',
            keyPoints: [
              { label: 'boosts efficiency', patterns: ['efficiency'] },
              { label: 'protecting user privacy', patterns: ['privacy'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Reading B (rural_revitalization)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_02',
        sectionKey: 'reading_b',
        topicKey: 'rural_revitalization',
        title: 'Reviving Forgotten Stone Watermills Into Community Coffee & Book Barns',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Reviving Forgotten Stone Watermills Into Community Coffee & Book Barns
For nearly three decades, the Qing-era stone watermill beside Silver Creek in western Hubei stood locked behind wild blackberry bushes. Its oak paddles had rotted, and villagers only hurried past its mossy walls on their way to county bus stops. When 26-year-old architectural conservation graduate Lin Wei returned home from Hangzhou last spring, most neighbors assumed she had simply come back to recover from city burnout.

Lin had a quieter plan. Having studied timber-frame preservation, she asked village elder Uncle Zhou—the last carpenter in the valley who knew traditional mortise-and-tenon joinery—if the mill could turn again without replacing its weathered granite base. At first, Uncle Zhou shook his head, pointing out that young families bought bagged flour from supermarkets now. "Who needs a millstone?" he asked.

"Nobody needs flour ground by creek water," Lin smiled, "but children need a dry place to read after school, and travelers passing the valley need somewhere to pause." Together, they cleared decades of silt from the diversion channel and fitted a small, low-impact waterwheel beside the original oak axle. Connected to a compact micro-generator, the steady creek flow now powers warm ceiling lamps inside the loft, leaving the river habitat untouched.

Rather than polishing away the past, Lin kept the scarred millstones as round community tables and lined the damp-proofed upper loft with donated picture books and local mountain chronicles. Downstairs, villagers roast regional wild chestnuts and brew pour-over coffee using spring water filtered through stone jars. Every Friday evening, elderly residents drop by to mend fishing nets or tell valley legends while primary students finish homework beside the softly humming wheel.

Within six months, the renovated mill—nicknamed "Turning Pages"—attracted weekend cyclists and design students from neighboring cities. Better still, the village cooperative now sells dried creek bamboo shoots and chestnut pastries through the mill's wooden counter, turning a forgotten ruin into a shared living room that earns steady household income.

24. Why did Uncle Zhou initially doubt Lin Wei's proposal?
A. He thought the granite base was too damaged to repair.
B. He believed modern villagers no longer needed stone-ground flour.
C. He worried the creek water was too shallow to drive a wheel.
D. He feared city tourists would disturb the quiet valley.

25. What makes the watermill's renovation environmentally friendly?
A. It uses recycled plastic panels for the upper reading loft.
B. It relies on solar batteries instead of river power.
C. It generates lighting electricity gently from creek flow without harming the river.
D. It replaces all traditional wooden parts with steel frames.

26. How do local villagers use the "Turning Pages" mill on Friday evenings?
A. They hold meetings to negotiate supermarket flour prices.
B. Elders socialize and share stories while children study there.
C. They host late-night music concerts for visiting cyclists.
D. They grind wild chestnuts into flour for sale online.

27. What is the best title for the passage?
A. From City Burnout to Mountain Farming
B. Traditional Carpentry in Modern China
C. Turning Old Waterwheels Into New Pages
D. How Coffee Chains Changed Rural Tourism`,
        sentences: [
          {
            id: 's_1',
            en: 'For nearly three decades, the Qing-era stone watermill beside Silver Creek in western Hubei stood locked behind wild blackberry bushes.',
            zh: '将近三十年来，位于鄂西银溪旁的这座清代石水磨一直被野生黑莓灌木丛掩映锁闭。',
            highlightWords: ['decade', 'watermill', 'creek']
          },
          {
            id: 's_2',
            en: 'When 26-year-old architectural conservation graduate Lin Wei returned home from Hangzhou last spring, most neighbors assumed she had simply come back to recover from city burnout.',
            zh: '去年春天，26岁的建筑保护专业毕业生林薇从杭州返乡时，大多数邻居都以为她只是回来缓解城市工作带来的倦怠。',
            highlightWords: ['conservation', 'assume', 'burnout']
          },
          {
            id: 's_3',
            en: 'Connected to a compact micro-generator, the steady creek flow now powers warm ceiling lamps inside the loft, leaving the river habitat untouched.',
            zh: '水轮连接着一台紧凑型微型发电机，稳定的溪流如今为阁楼内温暖的吊灯供电，同时丝毫没有破坏河流栖息地。',
            highlightWords: ['compact', 'generator', 'untouched']
          },
          {
            id: 's_4',
            en: 'Rather than polishing away the past, Lin kept the scarred millstones as round community tables and lined the damp-proofed upper loft with donated picture books and local mountain chronicles.',
            zh: '林薇没有把过往痕迹打磨抹平，而是保留了带有岁月刻痕的石磨盘充当社区圆桌，并在做好防潮处理的上层阁楼摆满捐赠绘本与地方山志。',
            highlightWords: ['scarred', 'chronicle', 'donate']
          },
          {
            id: 's_5',
            en: 'Every Friday evening, elderly residents drop by to mend fishing nets or tell valley legends while primary students finish homework beside the softly humming wheel.',
            zh: '每周五傍晚，村里的老人们会顺道过来修补渔网、讲述山谷传说，而小学生们则在轻柔转动的水轮旁完成作业。',
            highlightWords: ['resident', 'mend', 'legend']
          },
          {
            id: 's_6',
            en: 'Better still, the village cooperative now sells dried creek bamboo shoots and chestnut pastries through the mill’s wooden counter, turning a forgotten ruin into a shared living room that earns steady household income.',
            zh: '更令人欣喜的是，村合作社如今通过水磨木质柜台售卖溪畔笋干与板栗酥，将一座被遗忘的旧址变成了既能凝聚邻里又能带来稳定家庭收入的共享客厅。',
            highlightWords: ['cooperative', 'ruin', 'income']
          }
        ],
        vocabNetwork: [
          {
            word: 'conservation',
            phonetic: '/ˌkɒnsəˈveɪʃn/',
            textbookRef: '人教版必修二 Unit 1 P4',
            polysemyAndPos: 'n. 文物/建筑保护；自然资源节约',
            wordFamily: 'conserve v. 保存，节约；conservative adj. 保守的',
            confusable: { pairs: 'conservation vs. conversation', mnemonic: 'con-serve（共同守住）→保护；con-vers（你来我往说话）→交谈。' },
            synonyms: 'preservation, protection, safeguarding',
            antonyms: 'destruction, neglect',
            collocations: 'architectural conservation / wildlife conservation'
          },
          {
            word: 'assume',
            phonetic: '/əˈsjuːm/',
            textbookRef: '人教版必修一 Unit 3 P40',
            polysemyAndPos: 'v. 假定，想当然认为；承担（责任）',
            wordFamily: 'assumption n. 假定；assuming conj. 倘若',
            confusable: { pairs: 'assume vs. consume', mnemonic: 'as-sume 拿过来想→假定/承担；con-sume 全部用掉→消耗/消费。' },
            synonyms: 'suppose, presume, expect',
            antonyms: 'verify, prove, doubt',
            collocations: 'assume responsibilities / it is assumed that'
          },
          {
            word: 'compact',
            phonetic: '/ˈkɒmpækt/',
            textbookRef: '人教版选择性必修二 Unit 3 P30',
            polysemyAndPos: 'adj. 紧凑小巧的；v. 压实；n. 契约',
            wordFamily: 'compactly adv. 紧凑地；compactness n. 紧凑',
            confusable: { pairs: 'compact vs. impact', mnemonic: 'com-pact（紧压到一起）→紧凑；im-pact（向内猛撞）→冲击/影响。' },
            synonyms: 'condensed, portable, neat',
            antonyms: 'bulky, sprawling',
            collocations: 'compact device / compact layout'
          },
          {
            word: 'chronicle',
            phonetic: '/ˈkrɒnɪkl/',
            textbookRef: '人教版选择性必修四 Unit 4 P38',
            polysemyAndPos: 'n. 编年史，地方志；v. 按年代记录',
            wordFamily: 'chronic adj. 长期的；chronological adj. 按时间顺序的',
            confusable: { pairs: 'chronicle vs. chronic', mnemonic: 'chron-（时间）：chronicle 是“时间记录本→编年史”，chronic 是“拖延很久的→慢性的”。' },
            synonyms: 'record, archive, history',
            antonyms: 'fiction, myth',
            collocations: 'local chronicles / chronicle daily life'
          },
          {
            word: 'mend',
            phonetic: '/mend/',
            textbookRef: '人教版必修三 Unit 5 P52',
            polysemyAndPos: 'v. 修补（渔网/衣物），改善（关系）',
            wordFamily: 'mender n. 修补匠；on the mend 好转中',
            confusable: { pairs: 'mend vs. amend', mnemonic: 'mend 修补具体物件或关系；amend 常指“修订法律/条文”。' },
            synonyms: 'repair, patch, fix',
            antonyms: 'tear, damage, break',
            collocations: 'mend fishing nets / mend broken ties'
          },
          {
            word: 'cooperative',
            phonetic: '/kəʊˈɒpərətɪv/',
            textbookRef: '人教版选择性必修一 Unit 5 P54',
            polysemyAndPos: 'n. 合作社；adj. 乐意配合的，合作的',
            wordFamily: 'cooperate v. 合作；cooperation n. 合作',
            confusable: { pairs: 'cooperative vs. corporate', mnemonic: 'co-operate（共同运作）→合作社/合作的；corporate 对应公司企业的。' },
            synonyms: 'collective, collaborative, union',
            antonyms: 'individual, uncooperative',
            collocations: 'village cooperative / cooperative spirit'
          },
          {
            word: 'steady',
            phonetic: '/ˈstedi/',
            textbookRef: '人教版必修一 Unit 4 P50',
            polysemyAndPos: 'adj. 稳定的，稳步的；v. 使稳住',
            wordFamily: 'steadily adv. 稳步地；unsteady adj. 不稳的',
            confusable: { pairs: 'steady vs. sturdy', mnemonic: 'steady 强调速度/收入/水流“平稳持续”；sturdy 强调家具/身体“结实牢固”。' },
            synonyms: 'stable, continuous, consistent',
            antonyms: 'erratic, unstable, fluctuating',
            collocations: 'steady income / steady stream'
          },
          {
            word: 'burnout',
            phonetic: '/ˈbɜːnaʊt/',
            textbookRef: '人教版选择性必修二 Unit 2 P16',
            polysemyAndPos: 'n. 过度劳累，职业倦怠（合成词：burn + out）',
            wordFamily: 'burn v. 燃烧；burnt-out adj. 精疲力竭的',
            confusable: { pairs: 'burnout vs. outbreak', mnemonic: 'burnout 精力“烧光”→倦怠；outbreak 事情“突然爆出”→爆发。' },
            synonyms: 'exhaustion, fatigue',
            antonyms: 'vitality, vigor, enthusiasm',
            collocations: 'recover from burnout / prevent burnout'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Having studied timber-frame preservation, she asked village elder Uncle Zhou—the last carpenter in the valley who knew traditional mortise-and-tenon joinery—if the mill could turn again without replacing its weathered granite base.',
            zh: '由于学过木构建筑保护，她向山谷里最后一位通晓传统榫卯工艺的老人周大伯请教，这座水磨能否在不更换风化花岗岩底座的情况下重新转动起来。',
            segments: [
              { text: 'Having studied timber-frame preservation,', role: 'modifier', label: '现在分词完成式作原因状语' },
              { text: 'she asked village elder Uncle Zhou', role: 'trunk', label: '主句主谓宾骨架' },
              { text: '—the last carpenter in the valley who knew traditional mortise-and-tenon joinery—', role: 'modifier', label: '破折号同位语含定语从句' },
              { text: 'if the mill could turn again without replacing its weathered granite base.', role: 'clause', label: 'if 引导宾语从句' }
            ],
            trunkSummary: 'she asked Uncle Zhou if the mill could turn again',
            modifierSummary: '句首 Having done 表先于主句的动作原因；破折号插入同位语与定语从句交代周大伯身份。',
            gaokaoGrammarPoint: 'Having done 现在分词完成式、破折号同位语隔离及 ask + sb + if 宾语从句。',
            miniDrill: {
              prompt: '剥离破折号中的同位语后，主句的核心动词和直接宾语从句是什么？',
              answer: 'asked Uncle Zhou + if the mill could turn again...',
              tip: '遇到双破折号插入语时，先跳过中间成分直连前后动词与宾语。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Connected to a compact micro-generator, the steady creek flow now powers warm ceiling lamps inside the loft, leaving the river habitat untouched.',
            zh: '水轮连接着一台紧凑型微型发电机，稳定的溪流如今为阁楼内温暖的吊灯供电，同时丝毫没有破坏河流栖息地。',
            segments: [
              { text: 'Connected to a compact micro-generator,', role: 'modifier', label: '过去分词短语作状语' },
              { text: 'the steady creek flow now powers warm ceiling lamps inside the loft,', role: 'trunk', label: '主句核心主干' },
              { text: 'leaving the river habitat untouched.', role: 'modifier', label: '现在分词结果状语（leave+宾语+宾补）' }
            ],
            trunkSummary: 'the steady creek flow powers warm ceiling lamps',
            modifierSummary: '句首被动分词短语补充设备连接背景，句尾 leaving + O + adj. 补充生态零扰动结果。',
            gaokaoGrammarPoint: 'leave + 宾语 + 过去分词/形容词作宾补（untouched）的生态描写高分结构。',
            miniDrill: {
              prompt: '为什么句尾 untouched 用过去分词/形容词形式？',
              answer: 'river habitat 与 touch 之间为被动关系（未被触动），作宾语补足语。',
              tip: '“keep/leave + 名词 + untouched”表示“保持……原封不动”。'
            }
          }
        ],
        questions: [
          {
            qNo: '24',
            score: 2.5,
            typeTag: '细节理解·人物态度',
            stem: 'Why did Uncle Zhou initially doubt Lin Wei’s proposal?',
            options: [
              'A. He thought the granite base was too damaged to repair.',
              'B. He believed modern villagers no longer needed stone-ground flour.',
              'C. He worried the creek water was too shallow to drive a wheel.',
              'D. He feared city tourists would disturb the quiet valley.'
            ],
            answer: 'B',
            evidenceQuote: 'At first, Uncle Zhou shook his head, pointing out that young families bought bagged flour from supermarkets now. "Who needs a millstone?" he asked.',
            paraphraseMap: 'young families bought bagged flour from supermarkets now → modern villagers no longer needed stone-ground flour',
            distractors: 'A、C、D均在文中未提及作为周大伯怀疑的理由。',
            analysis: '第二段提到周大伯指出年轻家庭都在超市买袋装面粉，觉得不再需要石磨磨面，故选 B。'
          },
          {
            qNo: '25',
            score: 2.5,
            typeTag: '细节理解·生态举措',
            stem: 'What makes the watermill’s renovation environmentally friendly?',
            options: [
              'A. It uses recycled plastic panels for the upper reading loft.',
              'B. It relies on solar batteries instead of river power.',
              'C. It generates lighting electricity gently from creek flow without harming the river.',
              'D. It replaces all traditional wooden parts with steel frames.'
            ],
            answer: 'C',
            evidenceQuote: 'Connected to a compact micro-generator, the steady creek flow now powers warm ceiling lamps inside the loft, leaving the river habitat untouched.',
            paraphraseMap: 'steady creek flow... powers warm ceiling lamps... leaving the river habitat untouched → generates lighting electricity gently from creek flow without harming the river',
            distractors: 'A塑料板、B太阳能电池、D钢框架均与原文木结构微水电改造不符。',
            analysis: '第三段说明水流通过低影响水轮和微型发电机照明，同时保持河流栖息地原貌不受破坏，故选 C。'
          },
          {
            qNo: '26',
            score: 2.5,
            typeTag: '细节理解·社区场景',
            stem: 'How do local villagers use the "Turning Pages" mill on Friday evenings?',
            options: [
              'A. They hold meetings to negotiate supermarket flour prices.',
              'B. Elders socialize and share stories while children study there.',
              'C. They host late-night music concerts for visiting cyclists.',
              'D. They grind wild chestnuts into flour for sale online.'
            ],
            answer: 'B',
            evidenceQuote: 'Every Friday evening, elderly residents drop by to mend fishing nets or tell valley legends while primary students finish homework beside the softly humming wheel.',
            paraphraseMap: 'tell valley legends... primary students finish homework → Elders socialize and share stories while children study',
            distractors: 'A、C属无中生有；D将板栗烘焙和咖啡售卖偷换为在线磨栗粉。',
            analysis: '第四段末句直接描绘了周五傍晚老人闲话补网、孩子写作业的社区画面，故选 B。'
          },
          {
            qNo: '27',
            score: 2.5,
            typeTag: '主旨大意·最佳标题',
            stem: 'What is the best title for the passage?',
            options: [
              'A. From City Burnout to Mountain Farming',
              'B. Traditional Carpentry in Modern China',
              'C. Turning Old Waterwheels Into New Pages',
              'D. How Coffee Chains Changed Rural Tourism'
            ],
            answer: 'C',
            evidenceQuote: 'Within six months, the renovated mill—nicknamed "Turning Pages"—attracted weekend cyclists and design students... turning a forgotten ruin into a shared living room...',
            paraphraseMap: 'Turning Old Waterwheels Into New Pages 双关水磨转动与书屋“Turning Pages”新生',
            distractors: 'A偏离为务农；B只停留在木工技艺；D“Coffee Chains”连锁品牌与本地村合作社不符。',
            analysis: '文章围绕废弃石水磨焕新为“Turning Pages”书屋咖啡合作社展开，C项既点出老水轮，又双关阅读与乡村振兴新篇章。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 乡村振兴写译迁移 1',
            source: '通过改造旧水磨，返乡青年为这座古老村庄注入了崭新活力。',
            reference: 'By renovating the old watermill, returning youths injected fresh vitality into this ancient village.',
            keyPoints: [
              { label: 'inject fresh vitality into', patterns: ['vitality', 'into'] }
            ]
          },
          {
            directionLabel: '汉译英 · 乡村振兴写译迁移 2',
            source: '村合作社通过售卖地方特产，稳步增加了村民的家庭收入。',
            reference: 'The village cooperative boosted villagers’ household income steadily by marketing local specialties.',
            keyPoints: [
              { label: 'boost household income', patterns: ['income'] },
              { label: 'local specialties', patterns: ['specialties'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Reading C (health_wellbeing)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_03',
        sectionKey: 'reading_c',
        topicKey: 'health_wellbeing',
        title: 'Circadian Lighting in Hospital Recovery Wards',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Circadian Lighting in Hospital Recovery Wards
For patients recovering after major surgery, rest is rarely peaceful. Bright ceiling tubes stay on through hallway checks, monitors beep unpredictably, and thick blinds often block morning sunshine. Sleep researchers have long warned that such harsh, unvarying illumination confuses the brain's internal clock—a 24-hour rhythm sensitive to changes in light color and intensity.

At sunrise, natural daylight carries a high share of short-wavelength blue light, signaling special cells behind our eyes to pause melatonin—the sleep hormone—and boost alertness. By evening, warm amber sunlight allows melatonin to rise, lowering heart rate and preparing tissues for cellular repair. Standard hospital fluorescent bulbs, however, emit a flat, cold spectrum day and night, leaving older patients especially vulnerable to nighttime confusion and daytime drowsiness.

To test a practical alternative, clinical engineers at a rehabilitation center in Wuhan installed tunable circadian LED panels across four orthopedic recovery wards. Between 7:00 a.m. and 2:00 p.m., the panels gradually brightened to mimic crisp morning daylight; after 6:00 p.m., they shifted smoothly toward soft, candle-warm amber without throwing sharp shadows. Meanwhile, control wards of the same floor plan kept conventional constant lighting.

Across 320 patients followed over six months, the difference was measurable. Those in circadian-lit rooms averaged 48 minutes more continuous night sleep, reported 19 percent fewer requests for late-night pain relief, and experienced lower rates of temporary disorientation. Equally important, nurses noted fewer daytime falls during morning bathroom walks because patients felt steadier upon waking.

Still, Dr. Zhao Min, who led the monitoring team, cautions against treating smart bulbs as a cure-all. "Light cannot replace quiet hallways or thoughtful staff schedules," she noted. In rooms facing busy parking lots, glare from passing headlights partly cancelled out evening dimming unless paired with blackout curtains. Even so, matching indoor lighting to human biology offers a low-disruption upgrade that helps hospitals heal with the clock rather than against it.

28. What problem does standard hospital lighting cause for recovering patients?
A. It raises room temperatures during overnight checks.
B. Its constant cold light disturbs their natural sleep-wake rhythm.
C. It blocks blue light completely during daytime physical therapy.
D. It interferes with the accuracy of bedside medical monitors.

29. How did the tunable LED panels operate in the experimental wards?
A. They flashed bright blue signals every two hours to wake patients.
B. They switched off automatically whenever nurses entered at night.
C. They shifted from cool daylight tones to warm evening amber across the day.
D. They matched the brightness of outside parking-lot headlights.

30. What was one documented benefit observed among patients in circadian-lit rooms?
A. They needed fewer daytime nursing checks.
B. They gained nearly an hour of uninterrupted sleep per night.
C. They recovered twice as fast without any pain medication.
D. They stopped needing curtains near hospital windows.

31. What can be inferred from Dr. Zhao Min's remarks in the last paragraph?
A. Circadian bulbs are too expensive for public hospitals.
B. Lighting upgrades work best alongside noise control and proper window shading.
C. Blackout curtains should be removed so morning light enters freely.
D. Future wards will no longer require nighttime staff rounds.`,
        sentences: [
          {
            id: 's_1',
            en: 'Sleep researchers have long warned that such harsh, unvarying illumination confuses the brain’s internal clock—a 24-hour rhythm sensitive to changes in light color and intensity.',
            zh: '睡眠研究人员长期以来一直警告，这种刺眼且一成不变的照明会扰乱大脑的生物钟——一种对光线色彩和强度变化极为敏感的24小时节律。',
            highlightWords: ['illumination', 'internal', 'intensity']
          },
          {
            id: 's_2',
            en: 'Standard hospital fluorescent bulbs, however, emit a flat, cold spectrum day and night, leaving older patients especially vulnerable to nighttime confusion and daytime drowsiness.',
            zh: '然而，医院常见的日光灯管日夜发出平直冰冷的光谱，让老年患者尤其容易出现夜间意识迷糊和白天昏沉困倦。',
            highlightWords: ['emit', 'spectrum', 'vulnerable']
          },
          {
            id: 's_3',
            en: 'Between 7:00 a.m. and 2:00 p.m., the panels gradually brightened to mimic crisp morning daylight; after 6:00 p.m., they shifted smoothly toward soft, candle-warm amber without throwing sharp shadows.',
            zh: '从早晨7点到下午2点，灯板逐渐提亮以模拟清冽的晨光；傍晚6点以后，光线则平缓转为柔和如烛火般的暖琥珀色，且不会投下生硬阴影。',
            highlightWords: ['mimic', 'shift', 'amber']
          },
          {
            id: 's_4',
            en: 'Those in circadian-lit rooms averaged 48 minutes more continuous night sleep, reported 19 percent fewer requests for late-night pain relief, and experienced lower rates of temporary disorientation.',
            zh: '入住节律照明病房的患者每晚平均连续睡眠多出48分钟，夜间镇痛药物需求减少19%，暂时性定向障碍的发生率也更低。',
            highlightWords: ['continuous', 'relief', 'disorientation']
          },
          {
            id: 's_5',
            en: 'In rooms facing busy parking lots, glare from passing headlights partly cancelled out evening dimming unless paired with blackout curtains.',
            zh: '在面向繁忙停车场的病房里，过往车辆大灯的眩光若不配合遮光窗帘，便会部分抵消夜间的调暗效果。',
            highlightWords: ['glare', 'dimming', 'blackout']
          },
          {
            id: 's_6',
            en: 'Even so, matching indoor lighting to human biology offers a low-disruption upgrade that helps hospitals heal with the clock rather than against it.',
            zh: '即便如此，让室内照明契合人体生理规律仍是一项低干扰的升级措施，能帮助医院顺应而非违背生物钟促进康复。',
            highlightWords: ['biology', 'disruption', 'heal']
          }
        ],
        vocabNetwork: [
          {
            word: 'illumination',
            phonetic: '/ɪˌluːmɪˈneɪʃn/',
            textbookRef: '人教版选择性必修三 Unit 1 P4',
            polysemyAndPos: 'n. 照明，光照；启发（喻义）',
            wordFamily: 'illuminate v. 照亮，阐明；illuminating adj. 富有启发的',
            confusable: { pairs: 'illumination vs. illusion', mnemonic: 'lumin-（光，如 lumen）→照明；illus-（戏弄/欺骗）→幻觉。' },
            synonyms: 'lighting, brightness, radiance',
            antonyms: 'darkness, dimness, shadow',
            collocations: 'unvarying illumination / natural illumination'
          },
          {
            word: 'intensity',
            phonetic: '/ɪnˈtensəti/',
            textbookRef: '人教版必修一 Unit 4 P52',
            polysemyAndPos: 'n. 强度，强烈程度（光强/运动强度）',
            wordFamily: 'intense adj. 强烈的；intensify v. 加剧',
            confusable: { pairs: 'intensity vs. intention', mnemonic: 'intensity 对应 intense“强度”；intention 对应 intend“意图”。' },
            synonyms: 'strength, severity, concentration',
            antonyms: 'mildness, weakness',
            collocations: 'light intensity / moderate intensity'
          },
          {
            word: 'vulnerable',
            phonetic: '/ˈvʌlnərəbl/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'adj. 易受伤害的，脆弱敏感的（常接 to）',
            wordFamily: 'vulnerability n. 脆弱性；invulnerable adj. 坚不可摧的',
            confusable: { pairs: 'vulnerable vs. valuable', mnemonic: 'vulner-（伤口）→易受伤的；valu-（价值）→宝贵的。' },
            synonyms: 'susceptible, sensitive, exposed',
            antonyms: 'resistant, resilient, immune',
            collocations: 'be vulnerable to confusion / vulnerable groups'
          },
          {
            word: 'mimic',
            phonetic: '/ˈmɪmɪk/',
            textbookRef: '人教版选择性必修一 Unit 2 P16',
            polysemyAndPos: 'v. 模拟，模仿（过去式 mimicked）；n. 模仿者',
            wordFamily: 'mimicry n. 模仿，拟态',
            confusable: { pairs: 'mimic vs. mirror', mnemonic: 'mimic 偏动作/行为“模仿模拟”；mirror 偏“像镜子一样反映”。' },
            synonyms: 'imitate, simulate, replicate',
            antonyms: 'invent, originate',
            collocations: 'mimic morning daylight / mimic natural rhythms'
          },
          {
            word: 'continuous',
            phonetic: '/kənˈtɪnjuəs/',
            textbookRef: '人教版必修三 Unit 2 P18',
            polysemyAndPos: 'adj. 连续不断的（中间无停顿）',
            wordFamily: 'continue v. 继续；continuity n. 连续性',
            confusable: { pairs: 'continuous vs. continual', mnemonic: 'continuous 强调“不间断连续”；continual 强调“反复频繁发生但有停顿”。' },
            synonyms: 'uninterrupted, sustained, unbroken',
            antonyms: 'intermittent, broken, fragmented',
            collocations: 'continuous night sleep / continuous improvement'
          },
          {
            word: 'relief',
            phonetic: '/rɪˈliːf/',
            textbookRef: '人教版必修二 Unit 5 P56',
            polysemyAndPos: 'n. 疼痛缓解；宽慰；救济物资',
            wordFamily: 'relieve v. 缓解，减轻；relieved adj. 宽慰的',
            confusable: { pairs: 'relief vs. belief', mnemonic: 're-lief 减轻痛苦→缓解/宽慰；be-lief 相信→信念。' },
            synonyms: 'easing, alleviation, comfort',
            antonyms: 'agony, distress, worsening',
            collocations: 'pain relief / sigh with relief'
          },
          {
            word: 'caution',
            phonetic: '/ˈkɔːʃn/',
            textbookRef: '人教版选择性必修一 Unit 3 P30',
            polysemyAndPos: 'v. 告诫，提醒注意；n. 谨慎，小心',
            wordFamily: 'cautious adj. 谨慎的；cautiously adv. 谨慎地',
            confusable: { pairs: 'caution vs. auction', mnemonic: 'caution 字母 c 开头“careful→谨慎”；auction 为“拍卖”。' },
            synonyms: 'warn, advise, alert',
            antonyms: 'encourage blindly, neglect',
            collocations: 'caution against / proceed with caution'
          },
          {
            word: 'disruption',
            phonetic: '/dɪsˈrʌpʃn/',
            textbookRef: '人教版选择性必修四 Unit 2 P18',
            polysemyAndPos: 'n. 干扰，中断，扰乱',
            wordFamily: 'disrupt v. 扰乱；disruptive adj. 破坏性的',
            confusable: { pairs: 'disruption vs. eruption', mnemonic: 'dis-rupt（打散撕裂）→干扰中断；e-rupt（向外喷出）→火山喷发。' },
            synonyms: 'disturbance, interference, interruption',
            antonyms: 'harmony, stability, continuity',
            collocations: 'low-disruption upgrade / sleep disruption'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Standard hospital fluorescent bulbs, however, emit a flat, cold spectrum day and night, leaving older patients especially vulnerable to nighttime confusion and daytime drowsiness.',
            zh: '然而，医院常见的日光灯管日夜发出平直冰冷的光谱，让老年患者尤其容易出现夜间意识迷糊和白天昏沉困倦。',
            segments: [
              { text: 'Standard hospital fluorescent bulbs, however, emit a flat, cold spectrum day and night,', role: 'trunk', label: '主句（含插入语 however 与时间状语）' },
              { text: 'leaving older patients especially vulnerable to nighttime confusion and daytime drowsiness.', role: 'modifier', label: '现在分词作结果状语（leave+宾语+形容词宾补）' }
            ],
            trunkSummary: 'Standard hospital fluorescent bulbs emit a flat, cold spectrum',
            modifierSummary: 'however 作转折插入；句尾 leaving... vulnerable to... 说明冷白光谱带来的不良生理后果。',
            gaokaoGrammarPoint: 'leave + sb + adj. 作结果状语及 be vulnerable to 介词搭配。',
            miniDrill: {
              prompt: '找出句中 vulnerable 的逻辑主语与介词搭配。',
              answer: '逻辑主语为 older patients（作宾补），后接固定介词 to。',
              tip: '高考完形和语法填空中 vulnerable 后常接介词 to。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Even so, matching indoor lighting to human biology offers a low-disruption upgrade that helps hospitals heal with the clock rather than against it.',
            zh: '即便如此，让室内照明契合人体生理规律仍是一项低干扰的升级措施，能帮助医院顺应而非违背生物钟促进康复。',
            segments: [
              { text: 'Even so,', role: 'connector', label: '让步过渡副词短语' },
              { text: 'matching indoor lighting to human biology', role: 'trunk', label: '动名词短语作主语' },
              { text: 'offers a low-disruption upgrade', role: 'trunk', label: '主句谓语与宾语' },
              { text: 'that helps hospitals heal with the clock rather than against it.', role: 'clause', label: 'that 引导定语从句修饰 upgrade' }
            ],
            trunkSummary: 'matching indoor lighting to human biology offers a low-disruption upgrade',
            modifierSummary: '动名词作主语概括核心措施，that 定语从句用 with vs. against 的介词对比收束主旨。',
            gaokaoGrammarPoint: '动名词短语作主语（谓语动词用单数 offers）与 rather than 并列介词结构。',
            miniDrill: {
              prompt: '本句主语中心词是什么？为什么谓语动词用单数 offers？',
              answer: '动名词短语 matching indoor lighting to human biology 作主语，单个动名词作主语时谓语用第三人称单数。',
              tip: '看到 V-ing 位于句首且无逗号隔开，多半是动名词作主语。'
            }
          }
        ],
        questions: [
          {
            qNo: '28',
            score: 2.5,
            typeTag: '细节理解·因果逻辑',
            stem: 'What problem does standard hospital lighting cause for recovering patients?',
            options: [
              'A. It raises room temperatures during overnight checks.',
              'B. Its constant cold light disturbs their natural sleep-wake rhythm.',
              'C. It blocks blue light completely during daytime physical therapy.',
              'D. It interferes with the accuracy of bedside medical monitors.'
            ],
            answer: 'B',
            evidenceQuote: 'such harsh, unvarying illumination confuses the brain’s internal clock... Standard hospital fluorescent bulbs, however, emit a flat, cold spectrum day and night, leaving older patients especially vulnerable to nighttime confusion and daytime drowsiness.',
            paraphraseMap: 'flat, cold spectrum day and night... confuses the brain’s internal clock → constant cold light disturbs their natural sleep-wake rhythm',
            distractors: 'A温度、C阻挡白天蓝光（正好相反）、D干扰监护仪均无原文依据。',
            analysis: '前两段指出恒定不变的冷白荧光灯光谱会扰乱人体昼夜节律，导致夜间迷糊和白天嗜睡，故选 B。'
          },
          {
            qNo: '29',
            score: 2.5,
            typeTag: '细节理解·实验机制',
            stem: 'How did the tunable LED panels operate in the experimental wards?',
            options: [
              'A. They flashed bright blue signals every two hours to wake patients.',
              'B. They switched off automatically whenever nurses entered at night.',
              'C. They shifted from cool daylight tones to warm evening amber across the day.',
              'D. They matched the brightness of outside parking-lot headlights.'
            ],
            answer: 'C',
            evidenceQuote: 'Between 7:00 a.m. and 2:00 p.m., the panels gradually brightened to mimic crisp morning daylight; after 6:00 p.m., they shifted smoothly toward soft, candle-warm amber...',
            paraphraseMap: 'mimic crisp morning daylight... shifted smoothly toward soft, candle-warm amber → shifted from cool daylight tones to warm evening amber',
            distractors: 'A每两小时闪烁、B自动关闭、D匹配车灯亮度均曲解原文。',
            analysis: '第三段详细说明实验病房的LED灯板在白天模拟晨光、傍晚平滑切换为暖琥珀色，故选 C。'
          },
          {
            qNo: '30',
            score: 2.5,
            typeTag: '细节理解·实验成效',
            stem: 'What was one documented benefit observed among patients in circadian-lit rooms?',
            options: [
              'A. They needed fewer daytime nursing checks.',
              'B. They gained nearly an hour of uninterrupted sleep per night.',
              'C. They recovered twice as fast without any pain medication.',
              'D. They stopped needing curtains near hospital windows.'
            ],
            answer: 'B',
            evidenceQuote: 'Those in circadian-lit rooms averaged 48 minutes more continuous night sleep, reported 19 percent fewer requests for late-night pain relief...',
            paraphraseMap: 'averaged 48 minutes more continuous night sleep → gained nearly an hour of uninterrupted sleep per night',
            distractors: 'A未提及减少白天巡房；C“twice as fast / without any pain medication”过度夸大；D与末段需配遮光帘矛盾。',
            analysis: '第四段数据表明节律光照病房患者每晚平均多获得48分钟连续睡眠（接近一小时），故选 B。'
          },
          {
            qNo: '31',
            score: 2.5,
            typeTag: '推理判断·学者观点',
            stem: 'What can be inferred from Dr. Zhao Min’s remarks in the last paragraph?',
            options: [
              'A. Circadian bulbs are too expensive for public hospitals.',
              'B. Lighting upgrades work best alongside noise control and proper window shading.',
              'C. Blackout curtains should be removed so morning light enters freely.',
              'D. Future wards will no longer require nighttime staff rounds.'
            ],
            answer: 'B',
            evidenceQuote: '"Light cannot replace quiet hallways or thoughtful staff schedules," she noted. In rooms facing busy parking lots, glare from passing headlights partly cancelled out evening dimming unless paired with blackout curtains.',
            paraphraseMap: 'cannot replace quiet hallways... unless paired with blackout curtains → work best alongside noise control and proper window shading',
            distractors: 'A成本过高无依据；C拆除遮光帘与原文相反；D取消夜间查房无中生有。',
            analysis: '赵敏医生强调灯光不能替代安静走廊与合理排班，且面对停车场时需配合遮光帘，由此推断照明升级需与降噪及遮光措施协同，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 健康生活写译迁移 1',
            source: '保持规律作息有助于维持人体内部节律并提高睡眠质量。',
            reference: 'Maintaining a regular routine helps keep the body’s internal rhythm stable and improve sleep quality.',
            keyPoints: [
              { label: 'maintain a regular routine', patterns: ['routine'] },
              { label: 'internal rhythm', patterns: ['rhythm'] }
            ]
          },
          {
            directionLabel: '汉译英 · 健康生活写译迁移 2',
            source: '适度减弱夜间屏幕蓝光有助于缓解疲惫并更快恢复精力。',
            reference: 'Moderating blue screen light at night helps relieve exhaustion and recover vitality faster.',
            keyPoints: [
              { label: 'relieve exhaustion', patterns: ['relieve'] },
              { label: 'recover vitality', patterns: ['vitality'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Reading D (space_science)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_04',
        sectionKey: 'reading_d',
        topicKey: 'space_science',
        title: 'Space Debris Sweeping Nets vs. Laser Nudging',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Space Debris Sweeping Nets vs. Laser Nudging
Low-Earth orbit is growing alarmingly crowded. Alongside active weather and navigation satellites, more than 36,000 tracked objects wider than ten centimeters—plus roughly a million smaller bolts, paint flecks, and rocket fragments—circle Earth at velocities exceeding seven kilometers per second. At such speeds, even a centimeter-wide aluminum shard carries the kinetic punch of a falling anvil, threatening cascading collisions that could lock future launches behind a wall of shrapnel.

To clear this orbital clutter, engineers largely debate two contrasting removal tools: mechanical capture nets and pulsed laser nudging. Net-based sweepers, tested in demonstration missions over the past decade, launch a woven tether mesh from a chaser craft to wrap around a defunct multi-ton satellite. Once secured, the chaser fires retro-thrusters, dragging both craft downward to burn up safely in the upper atmosphere. For intact, bus-sized targets—dead rocket stages that pose the greatest fragmentation hazard—physical nets offer unmistakable precision.

Yet nets are poorly suited to the vast swarm of millimeter-to-centimeter shards too small to grapple one by one. Every rendezvous maneuver burns precious propellant, meaning one chaser can typically retire only a handful of large relics. That bottleneck has renewed interest in pulsed laser nudging. Rather than catching junk, a high-energy laser fired from a ground station or dedicated orbital platform briefly vaporizes a microscopic film on a fragment's sun-facing surface. The tiny jet of escaping gas produces just enough thrust to slow the fragment slightly, nudging its orbit lower so atmospheric drag finishes the cleanup within months.

Proponents celebrate laser nudging for its low marginal cost per target, yet the technology triggers fierce policy debate. Because a beam powerful enough to nudge a dead satellite could also blind an active rival sensor, nations lack shared rules for verifying a laser station's peaceful intent. Without transparent notice windows and third-party orbital tracking, unilateral cleanup runs the risk of escalating orbital mistrust.

Ultimately, neither nets nor lasers can outrun reckless launch habits. Requiring every new spacecraft to carry passive drag sails or reserve fuel for timely deorbiting remains far cheaper than chasing stray bolts afterward. Active cleanup devices will stay indispensable for yesterday's mistakes, but strict orbital traffic discipline is what keeps space open tomorrow.

32. Why does the author compare a small aluminum shard to a "falling anvil" in Paragraph 1?
A. To show how heavy satellite frames have become.
B. To stress the extreme destructive energy caused by orbital speed.
C. To explain why larger satellites attract more space fragments.
D. To prove metal scraps fall quickly back toward Earth's surface.

33. What is a major limitation of mechanical capture nets according to Paragraph 3?
A. They often tear apart when wrapping heavy rocket stages.
B. They cannot burn up completely upon entering the atmosphere.
C. They consume too much fuel to clear countless tiny fragments efficiently.
D. They interfere with signals from active weather satellites.

34. Why does pulsed laser nudging raise international concern?
A. Its ground stations consume excessive city electricity.
B. Vaporized fragments create brighter glare for astronomers.
C. Its beam capability could potentially disable active satellites, sparking mistrust.
D. Atmospheric drag pushes nudged debris into higher communication orbits.

35. What is the author's primary conclusion in the final paragraph?
A. Laser nudging will soon replace capture nets entirely.
B. Preventing new debris through deorbit rules is more fundamental than cleanup tools.
C. Governments should halt all commercial launches until orbit is cleared.
D. Passive drag sails are too unreliable for large spacecraft.`,
        sentences: [
          {
            id: 's_1',
            en: 'At such speeds, even a centimeter-wide aluminum shard carries the kinetic punch of a falling anvil, threatening cascading collisions that could lock future launches behind a wall of shrapnel.',
            zh: '在如此高的速度下，哪怕一块一厘米宽的铝片也蕴含着如铁砧坠落般的动能冲击力，随时可能引发连锁碰撞，将未来的航天发射封锁在碎片高墙之后。',
            highlightWords: ['velocity', 'cascading', 'collision']
          },
          {
            id: 's_2',
            en: 'Once secured, the chaser fires retro-thrusters, dragging both craft downward to burn up safely in the upper atmosphere.',
            zh: '一旦套牢目标，追踪航天器便会点燃反推发动机，将两者一同向下拖拽，使其在高层大气中安全烧毁。',
            highlightWords: ['secure', 'drag', 'atmosphere']
          },
          {
            id: 's_3',
            en: 'Every rendezvous maneuver burns precious propellant, meaning one chaser can typically retire only a handful of large relics.',
            zh: '每一次交会机动都会消耗宝贵的推进剂，这意味着一台追踪器通常只能让寥寥数件大型太空残骸退役。',
            highlightWords: ['maneuver', 'propellant', 'relic']
          },
          {
            id: 's_4',
            en: 'The tiny jet of escaping gas produces just enough thrust to slow the fragment slightly, nudging its orbit lower so atmospheric drag finishes the cleanup within months.',
            zh: '逃逸气体的微小喷流恰好产生足够推力使碎片略微减速，将其轨道推低，从而让大气阻力在几个月内完成最终清理。',
            highlightWords: ['thrust', 'nudge', 'drag']
          },
          {
            id: 's_5',
            en: 'Because a beam powerful enough to nudge a dead satellite could also blind an active rival sensor, nations lack shared rules for verifying a laser station’s peaceful intent.',
            zh: '由于威力足以推移废弃卫星的光束也可能致盲他国在轨运行的传感器，各国目前尚缺乏核查激光站和平意图的共识规则。',
            highlightWords: ['beam', 'verify', 'intent']
          },
          {
            id: 's_6',
            en: 'Active cleanup devices will stay indispensable for yesterday’s mistakes, but strict orbital traffic discipline is what keeps space open tomorrow.',
            zh: '主动清理装置对于收拾历史遗留问题仍然不可或缺，但唯有严格的轨道交通规范才能确保太空在未来持续开放。',
            highlightWords: ['indispensable', 'discipline', 'orbital']
          }
        ],
        vocabNetwork: [
          {
            word: 'velocity',
            phonetic: '/vəˈlɒsəti/',
            textbookRef: '人教版选择性必修一 Unit 2 P20',
            polysemyAndPos: 'n. 速率，高速（航天/物理高频正式用词）',
            wordFamily: 'high-velocity adj. 高速的',
            confusable: { pairs: 'velocity vs. ferocity', mnemonic: 'veloc- 源自“迅捷”→速率；feroc- 源自 fierce“凶猛”→凶猛程度。' },
            synonyms: 'speed, pace, momentum',
            antonyms: 'stillness, stagnation',
            collocations: 'at orbital velocity / high velocity'
          },
          {
            word: 'collision',
            phonetic: '/kəˈlɪʒn/',
            textbookRef: '人教版必修三 Unit 4 P44',
            polysemyAndPos: 'n. 碰撞，相撞；利益冲突',
            wordFamily: 'collide v. 碰撞（collide with）',
            confusable: { pairs: 'collision vs. illusion', mnemonic: 'col-（共同）+ lision（撞击）→碰撞；il-lusion（幻觉）。' },
            synonyms: 'impact, crash, clash',
            antonyms: 'avoidance, alignment',
            collocations: 'cascading collisions / avoid a collision'
          },
          {
            word: 'fragmentation',
            phonetic: '/ˌfræɡmenˈteɪʃn/',
            textbookRef: '人教版选择性必修三 Unit 5 P56',
            polysemyAndPos: 'n. 碎裂，碎片化（太空解体/注意力碎片化）',
            wordFamily: 'fragment n. 碎片 v. 碎裂；fragmented adj. 支离破碎的',
            confusable: { pairs: 'fragment vs. fragrance', mnemonic: 'frag-（打破）→碎片；fragr-（香气）→芬芳。' },
            synonyms: 'shattering, breakup, splitting',
            antonyms: 'unification, integration',
            collocations: 'fragmentation hazard / social fragmentation'
          },
          {
            word: 'propellant',
            phonetic: '/prəˈpelənt/',
            textbookRef: '人教版必修三 Unit 4 P40',
            polysemyAndPos: 'n. 推进剂，燃料',
            wordFamily: 'propel v. 推进，驱使；propeller n. 螺旋桨',
            confusable: { pairs: 'propel vs. repel', mnemonic: 'pro-（向前推）→推进；re-（向后推）→击退/排斥。' },
            synonyms: 'fuel, thruster charge',
            antonyms: 'brake, ballast',
            collocations: 'burn propellant / reserve propellant'
          },
          {
            word: 'verify',
            phonetic: '/ˈverɪfaɪ/',
            textbookRef: '人教版选择性必修二 Unit 1 P4',
            polysemyAndPos: 'v. 核实，查证，证实',
            wordFamily: 'verification n. 核查；verifiable adj. 可验证的',
            confusable: { pairs: 'verify vs. clarify', mnemonic: 'ver-（真实，如 very）→核实真伪；clar-（清晰）→澄清说明。' },
            synonyms: 'confirm, validate, authenticate',
            antonyms: 'disprove, fabricate, overlook',
            collocations: 'verify peaceful intent / verify facts'
          },
          {
            word: 'transparent',
            phonetic: '/trænsˈpærənt/',
            textbookRef: '人教版选择性必修四 Unit 1 P8',
            polysemyAndPos: 'adj. 公开透明的；透明透光的',
            wordFamily: 'transparency n. 透明度；transparently adv. 透明地',
            confusable: { pairs: 'transparent vs. apparent', mnemonic: 'trans-parent（光穿透过去）→透明的；ap-parent→显而易见的。' },
            synonyms: 'open, clear, accountable',
            antonyms: 'secretive, opaque, hidden',
            collocations: 'transparent notice / transparent rules'
          },
          {
            word: 'escalate',
            phonetic: '/ˈeskəleɪt/',
            textbookRef: '人教版选择性必修三 Unit 3 P32',
            polysemyAndPos: 'v. 升级，加剧（冲突/局势/费用）',
            wordFamily: 'escalation n. 升级；escalator n. 自动扶梯',
            confusable: { pairs: 'escalate vs. evaluate', mnemonic: 'escalate 像电梯 escalator“向上攀升加剧”；evaluate 对应 value“评估”。' },
            synonyms: 'intensify, heighten, worsen',
            antonyms: 'ease, defuse, de-escalate',
            collocations: 'escalate mistrust / escalate rapidly'
          },
          {
            word: 'indispensable',
            phonetic: '/ˌɪndɪˈspensəbl/',
            textbookRef: '人教版选择性必修二 Unit 4 P44',
            polysemyAndPos: 'adj. 不可或缺的，必不可少的',
            wordFamily: 'dispense v. 省去，分发；dispensable adj. 可有可无的',
            confusable: { pairs: 'indispensable vs. independent', mnemonic: 'in-dispens-able（无法省去省略的）→不可或缺；in-depend-ent→独立的。' },
            synonyms: 'essential, vital, irreplaceable',
            antonyms: 'optional, redundant, dispensable',
            collocations: 'stay indispensable for / an indispensable tool'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'At such speeds, even a centimeter-wide aluminum shard carries the kinetic punch of a falling anvil, threatening cascading collisions that could lock future launches behind a wall of shrapnel.',
            zh: '在如此高的速度下，哪怕一块一厘米宽的铝片也蕴含着如铁砧坠落般的动能冲击力，随时可能引发连锁碰撞，将未来的航天发射封锁在碎片高墙之后。',
            segments: [
              { text: 'At such speeds,', role: 'modifier', label: '句首条件介词短语' },
              { text: 'even a centimeter-wide aluminum shard carries the kinetic punch of a falling anvil,', role: 'trunk', label: '主句核心主干' },
              { text: 'threatening cascading collisions', role: 'modifier', label: '现在分词作伴随/结果状语' },
              { text: 'that could lock future launches behind a wall of shrapnel.', role: 'clause', label: 'that 引导定语从句修饰 collisions' }
            ],
            trunkSummary: 'a shard carries the kinetic punch of a falling anvil',
            modifierSummary: 'threatening 引出潜在连锁风险，其后 that 定语从句具象描绘太空封锁后果。',
            gaokaoGrammarPoint: '复合形容词（centimeter-wide）与现在分词嵌套定语从句的科普论证句式。',
            miniDrill: {
              prompt: '句中 threatening 的逻辑主语是谁？定语从句修饰哪个先行词？',
              answer: 'threatening 的逻辑主语是微小铝片携巨能冲击整件事（或 shard）；that 从句修饰 collisions。',
              tip: '先找 that 前紧邻的名词复数 collisions，再代入从句检验主语搭配。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Because a beam powerful enough to nudge a dead satellite could also blind an active rival sensor, nations lack shared rules for verifying a laser station’s peaceful intent.',
            zh: '由于威力足以推移废弃卫星的光束也可能致盲他国在轨运行的传感器，各国目前尚缺乏核查激光站和平意图的共识规则。',
            segments: [
              { text: 'Because a beam powerful enough to nudge a dead satellite could also blind an active rival sensor,', role: 'clause', label: 'Because 引导原因状语从句（含形容词短语后置定语）' },
              { text: 'nations lack shared rules', role: 'trunk', label: '主句主谓宾主干' },
              { text: 'for verifying a laser station’s peaceful intent.', role: 'modifier', label: '介词短语作后置定语修饰 rules' }
            ],
            trunkSummary: 'nations lack shared rules',
            modifierSummary: '从句内 powerful enough to... 作后置定语限定 beam 能量级别，解释国际互信难题。',
            gaokaoGrammarPoint: '形容词短语（powerful enough to do）后置修饰名词及动名词作介词宾语。',
            miniDrill: {
              prompt: '指出从句中的主语核心词和谓语动词，为什么 powerful enough 放在 beam 后面？',
              answer: '主语为 a beam，谓语为 could blind；形容词短语（adj. + enough to do）作定语时必须后置。',
              tip: '单个形容词前置，形容词短语（含 enough to / 介词短语）后置。'
            }
          }
        ],
        questions: [
          {
            qNo: '32',
            score: 2.5,
            typeTag: '写作手法·比喻意图',
            stem: 'Why does the author compare a small aluminum shard to a "falling anvil" in Paragraph 1?',
            options: [
              'A. To show how heavy satellite frames have become.',
              'B. To stress the extreme destructive energy caused by orbital speed.',
              'C. To explain why larger satellites attract more space fragments.',
              'D. To prove metal scraps fall quickly back toward Earth’s surface.'
            ],
            answer: 'B',
            evidenceQuote: 'circle Earth at velocities exceeding seven kilometers per second. At such speeds, even a centimeter-wide aluminum shard carries the kinetic punch of a falling anvil...',
            paraphraseMap: 'At such speeds... carries the kinetic punch of a falling anvil → stress the extreme destructive energy caused by orbital speed',
            distractors: 'A混淆重量与动能；C引力吸引无依据；D碎片高速环绕并非快速坠地。',
            analysis: '第一段先给出超7公里/秒的轨道速度，再用“坠落的铁砧”比喻一厘米铝片的动能冲击力，意在强调极高速度带来的惊人破坏力，故选 B。'
          },
          {
            qNo: '33',
            score: 2.5,
            typeTag: '细节理解·技术局限',
            stem: 'What is a major limitation of mechanical capture nets according to Paragraph 3?',
            options: [
              'A. They often tear apart when wrapping heavy rocket stages.',
              'B. They cannot burn up completely upon entering the atmosphere.',
              'C. They consume too much fuel to clear countless tiny fragments efficiently.',
              'D. They interfere with signals from active weather satellites.'
            ],
            answer: 'C',
            evidenceQuote: 'Yet nets are poorly suited to the vast swarm of millimeter-to-centimeter shards too small to grapple one by one. Every rendezvous maneuver burns precious propellant, meaning one chaser can typically retire only a handful of large relics.',
            paraphraseMap: 'burns precious propellant... retire only a handful → consume too much fuel to clear countless tiny fragments efficiently',
            distractors: 'A撕裂、B无法烧尽（第二段说明可安全烧毁）、D干扰信号均与原文不符。',
            analysis: '第三段明确指出网捕每次交会都要消耗宝贵推进剂，无法高效清理海量微小碎片，故选 C。'
          },
          {
            qNo: '34',
            score: 2.5,
            typeTag: '推理判断·国际争议',
            stem: 'Why does pulsed laser nudging raise international concern?',
            options: [
              'A. Its ground stations consume excessive city electricity.',
              'B. Vaporized fragments create brighter glare for astronomers.',
              'C. Its beam capability could potentially disable active satellites, sparking mistrust.',
              'D. Atmospheric drag pushes nudged debris into higher communication orbits.'
            ],
            answer: 'C',
            evidenceQuote: 'Because a beam powerful enough to nudge a dead satellite could also blind an active rival sensor, nations lack shared rules for verifying a laser station’s peaceful intent.',
            paraphraseMap: 'blind an active rival sensor... escalating orbital mistrust → potentially disable active satellites, sparking mistrust',
            distractors: 'A耗电、B天文眩光未提；D推向更高轨道与原文“nudging its orbit lower”相反。',
            analysis: '第四段点明激光技术的军民两用疑虑：能推移废弃卫星的光束也可能致盲现役传感器，引发战略猜忌，故选 C。'
          },
          {
            qNo: '35',
            score: 2.5,
            typeTag: '主旨观点·作者结论',
            stem: 'What is the author’s primary conclusion in the final paragraph?',
            options: [
              'A. Laser nudging will soon replace capture nets entirely.',
              'B. Preventing new debris through deorbit rules is more fundamental than cleanup tools.',
              'C. Governments should halt all commercial launches until orbit is cleared.',
              'D. Passive drag sails are too unreliable for large spacecraft.'
            ],
            answer: 'B',
            evidenceQuote: 'Requiring every new spacecraft to carry passive drag sails or reserve fuel for timely deorbiting remains far cheaper than chasing stray bolts afterward... strict orbital traffic discipline is what keeps space open tomorrow.',
            paraphraseMap: 'far cheaper than chasing stray bolts... strict orbital traffic discipline → preventing new debris through deorbit rules is more fundamental',
            distractors: 'A完全取代与“neither... can outrun”不符；C停止发射过于极端；D否定阻力帆与原文相反。',
            analysis: '末段强调从源头要求航天器预留离轨能力与遵守轨道交通规范比事后清理更经济且根本，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 航天科普写译迁移 1',
            source: '在将清理装置发射入轨之前，科学家必须通过地面模拟验证其精确度。',
            reference: 'Before launching cleanup devices into orbit, scientists must verify their accuracy through ground simulations.',
            keyPoints: [
              { label: 'launch... into orbit', patterns: ['launch', 'orbit'] },
              { label: 'verify their accuracy', patterns: ['verify', 'accuracy'] }
            ]
          },
          {
            directionLabel: '汉译英 · 航天科普写译迁移 2',
            source: '严格的太空交通规则为深空探测的长期安全奠定了坚实基础。',
            reference: 'Strict space traffic rules lay a solid foundation for the long-term safety of deep-space exploration.',
            keyPoints: [
              { label: 'lay a solid foundation for', patterns: ['foundation'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - 7-choose-5 (wildlife_biodiversity)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'wildlife_biodiversity',
        title: 'Making Backyard Balconies Safe Stops for Migrating Songbirds',
        stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。
Making Backyard Balconies Safe Stops for Migrating Songbirds
Every spring and autumn, millions of small songbirds travel thousands of kilometers along invisible aerial highways. Crossing dense cities leaves them exhausted and hungry. ___36___ With a few thoughtful adjustments, even a modest apartment balcony can become a safe, welcoming rest stop rather than an urban hazard.

Make clear window glass visible. Birds cannot perceive transparent glass as a solid wall; instead, they see reflected trees or open sky and fly straight toward them at full speed. ___37___ Research shows that placing narrow adhesive strips, hanging light cords, or applying matte dots spaced no wider than five centimeters apart on the outside pane dramatically cuts collisions.

Offer native nectar and seed-bearing plants. Decorative potted flowers bred purely for bright petals often yield little nutrition. ___38___ Native berry shrubs, dwarf sunflowers, and late-blooming sages supply high-energy seeds, insects, and natural nectar exactly when exhausted travelers need fuel most.

___39___ Migrating warblers and thrushes rarely bathe in deep decorative pots, which can actually drown tiny exhausted flyers. A shallow ceramic saucer filled with two centimeters of clean water, topped with a flat river stone for safe footing, serves both for drinking and feather care. Be sure to rinse and refill it daily so bacteria and mosquitoes do not build up.

Dim balcony lights during peak migration nights. Most songbirds navigate by starlight and Earth's magnetic field after sunset. Bright outdoor decorative bulbs can pull flocks off course, leaving them circling illuminated buildings until dawn. ___40___

Keep curious household pets indoors when songbirds visit. Even well-fed indoor cats instinctively chase sudden movement at balcony doors, and a single minor scratch can prove fatal to a wild bird. Closing screen doors firmly during early morning feeding hours lets both your pets and your feathered guests stay calm and unharmed.

A. Provide a shallow, fresh water dish.
B. You do not need a sprawling rural farm to lend them a hand.
C. Choose tall glass railings so visitors can spot your garden from afar.
D. By contrast, locally adapted plants attract the caterpillars and berries birds recognize.
E. Stickers placed only at the very center of a huge window still leave wide unsafe gaps.
F. Switching off unnecessary porch lamps between 11 p.m. and 4 a.m. helps guide flocks safely onward.
G. Feeding leftover bread crumbs gives migrating songbirds instant energy for long flights.`,
        optionsPool: [
          'A. Provide a shallow, fresh water dish.',
          'B. You do not need a sprawling rural farm to lend them a hand.',
          'C. Choose tall glass railings so visitors can spot your garden from afar.',
          'D. By contrast, locally adapted plants attract the caterpillars and berries birds recognize.',
          'E. Stickers placed only at the very center of a huge window still leave wide unsafe gaps.',
          'F. Switching off unnecessary porch lamps between 11 p.m. and 4 a.m. helps guide flocks safely onward.',
          'G. Feeding leftover bread crumbs gives migrating songbirds instant energy for long flights.'
        ],
        sentences: [
          {
            id: 's_1',
            en: 'With a few thoughtful adjustments, even a modest apartment balcony can become a safe, welcoming rest stop rather than an urban hazard.',
            zh: '只要做出几处贴心调整，哪怕一隅小小的公寓阳台也能成为安全温暖的驿站，而不是城市里的危险陷阱。',
            highlightWords: ['adjustment', 'modest', 'hazard']
          },
          {
            id: 's_2',
            en: 'Research shows that placing narrow adhesive strips, hanging light cords, or applying matte dots spaced no wider than five centimeters apart on the outside pane dramatically cuts collisions.',
            zh: '研究表明，在玻璃外侧粘贴间距不超过五厘米的窄条贴纸、垂挂细绳或涂点哑光圆点，能大幅减少鸟类撞击。',
            highlightWords: ['adhesive', 'matte', 'pane']
          },
          {
            id: 's_3',
            en: 'Native berry shrubs, dwarf sunflowers, and late-blooming sages supply high-energy seeds, insects, and natural nectar exactly when exhausted travelers need fuel most.',
            zh: '本土浆果灌木、矮生向日葵以及晚花鼠尾草，恰好能在筋疲力尽的迁徙旅鸟最急需补充能量时提供高热量种子、昆虫与天然花蜜。',
            highlightWords: ['shrub', 'nectar', 'fuel']
          },
          {
            id: 's_4',
            en: 'A shallow ceramic saucer filled with two centimeters of clean water, topped with a flat river stone for safe footing, serves both for drinking and feather care.',
            zh: '一只盛着两厘米深清水的浅口陶碟，里面垫上一块扁平河石供安全落脚，既能让鸟儿饮水，又便于它们理羽洗浴。',
            highlightWords: ['shallow', 'ceramic', 'footing']
          },
          {
            id: 's_5',
            en: 'Bright outdoor decorative bulbs can pull flocks off course, leaving them circling illuminated buildings until dawn.',
            zh: '明亮的户外装饰灯会将鸟群拉偏航线，使它们在灯火通明的建筑周围盘旋直至黎明。',
            highlightWords: ['flock', 'course', 'illuminated']
          },
          {
            id: 's_6',
            en: 'Closing screen doors firmly during early morning feeding hours lets both your pets and your feathered guests stay calm and unharmed.',
            zh: '在清晨鸟儿觅食时段牢牢关好纱门，既能让家中宠物保持安稳，也能让带羽的小客人们平安无恙。',
            highlightWords: ['firmly', 'feathered', 'unharmed']
          }
        ],
        vocabNetwork: [
          {
            word: 'migrate',
            phonetic: '/maɪˈɡreɪt/',
            textbookRef: '人教版必修一 Unit 5 P62',
            polysemyAndPos: 'v. 迁徙（鸟兽），季节性移居',
            wordFamily: 'migration n. 迁徙；migratory adj. 迁徙的；migrant n. 候鸟/移民',
            confusable: { pairs: 'migrate vs. immigrate vs. emigrate', mnemonic: 'migrate 通用“迁徙”；im-(进入)→移入；e-(向外)→移出。' },
            synonyms: 'travel seasonally, relocate, journey',
            antonyms: 'settle permanently, reside',
            collocations: 'migrating songbirds / seasonal migration'
          },
          {
            word: 'hazard',
            phonetic: '/ˈhæzəd/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'n. 危险隐患，风险；v. 冒……风险',
            wordFamily: 'hazardous adj. 危险的，有害的',
            confusable: { pairs: 'hazard vs. harbor', mnemonic: 'hazard 表“隐患/危险”；harbor 表“港口/庇护”。' },
            synonyms: 'peril, risk, danger',
            antonyms: 'sanctuary, safety, shelter',
            collocations: 'urban hazard / environmental hazard'
          },
          {
            word: 'perceive',
            phonetic: '/pəˈsiːv/',
            textbookRef: '人教版选择性必修一 Unit 4 P38',
            polysemyAndPos: 'v. 察觉，感知，将……视作',
            wordFamily: 'perception n. 认知，感知；perceptive adj. 敏锐的',
            confusable: { pairs: 'perceive vs. conceive', mnemonic: 'per-（穿透看清）→察觉；con-（共同在脑中形成）→构想。' },
            synonyms: 'detect, sense, recognize',
            antonyms: 'overlook, miss, ignore',
            collocations: 'perceive A as B / perceive danger'
          },
          {
            word: 'dramatically',
            phonetic: '/drəˈmætɪkli/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'adv. 显著地，急剧地；戏剧性地',
            wordFamily: 'dramatic adj. 显著的，戏剧的；drama n. 戏剧',
            confusable: { pairs: 'dramatically vs. drastically', mnemonic: 'dramatically 常形容数据“急剧显著增长/下降”；drastically 强调措施“猛烈严厉”。' },
            synonyms: 'remarkably, sharply, significantly',
            antonyms: 'slightly, marginally',
            collocations: 'cut collisions dramatically / rise dramatically'
          },
          {
            word: 'exhausted',
            phonetic: '/ɪɡˈzɔːstɪd/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'adj. 筋疲力尽的（形容人/动物）',
            wordFamily: 'exhaust v. 耗尽；exhausting adj. 令人精疲力竭的；exhaustion n. 疲惫',
            confusable: { pairs: 'exhausted vs. exhausting', mnemonic: '-ed 形容“人感到累”；-ing 形容“事情使人累”。' },
            synonyms: 'worn out, fatigued, drained',
            antonyms: 'energetic, refreshed, vigorous',
            collocations: 'exhausted travelers / utterly exhausted'
          },
          {
            word: 'shallow',
            phonetic: '/ˈʃæləʊ/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'adj. 浅的（水）；肤浅的（思想）',
            wordFamily: 'shallowness n. 浅薄；shallowly adv. 浅地',
            confusable: { pairs: 'shallow vs. hollow', mnemonic: 'shallow（水浅，s联想surface近水面）；hollow（内部空心的，如树洞）。' },
            synonyms: 'low-depth, superficial',
            antonyms: 'deep, profound',
            collocations: 'shallow dish / shallow waters'
          },
          {
            word: 'fatal',
            phonetic: '/ˈfeɪtl/',
            textbookRef: '人教版必修二 Unit 5 P54',
            polysemyAndPos: 'adj. 致命的；灾难性的',
            wordFamily: 'fatally adv. 致命地；fatality n. 死亡事故',
            confusable: { pairs: 'fatal vs. vital', mnemonic: 'fatal（f-fail/fall）→致命的；vital（v-vigor）→至关重要的。' },
            synonyms: 'deadly, lethal, mortal',
            antonyms: 'harmless, minor, benign',
            collocations: 'prove fatal to / fatal mistake'
          },
          {
            word: 'instinctively',
            phonetic: '/ɪnˈstɪŋktɪvli/',
            textbookRef: '人教版选择性必修二 Unit 2 P18',
            polysemyAndPos: 'adv. 本能地，天生地',
            wordFamily: 'instinct n. 本能；instinctive adj. 本能的',
            confusable: { pairs: 'instinct vs. distinct', mnemonic: 'in-stinct（内在驱动）→本能；dis-tinct（分开辨明）→截然不同的。' },
            synonyms: 'naturally, automatically',
            antonyms: 'deliberately, consciously',
            collocations: 'chase instinctively / act on instinct'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Research shows that placing narrow adhesive strips, hanging light cords, or applying matte dots spaced no wider than five centimeters apart on the outside pane dramatically cuts collisions.',
            zh: '研究表明，在玻璃外侧粘贴间距不超过五厘米的窄条贴纸、垂挂细绳或涂点哑光圆点，能大幅减少鸟类撞击。',
            segments: [
              { text: 'Research shows', role: 'trunk', label: '主句主谓' },
              { text: 'that placing narrow adhesive strips, hanging light cords, or applying matte dots spaced no wider than five centimeters apart on the outside pane', role: 'clause', label: 'that 宾语从句中的并列动名词主语' },
              { text: 'dramatically cuts collisions.', role: 'trunk', label: '宾语从句谓语与宾语' }
            ],
            trunkSummary: 'Research shows that placing strips, hanging cords, or applying dots cuts collisions',
            modifierSummary: '宾语从句主语由三个并列动名词短语构成，spaced... 过去分词短语作后置定语限定间距。',
            gaokaoGrammarPoint: '并列动名词作宾语从句主语（or 连接表示任选其一，谓语动词 cuts 用单数）与 spaced 过去分词定语。',
            miniDrill: {
              prompt: '为什么从句谓语动词 cuts 使用单数第三人称形式？',
              answer: '由 or 连接的三个动名词方法短语表示并列选择关系，遵循就近/单一动作原则，故谓语用单数 cuts。',
              tip: '找准从句真正的主语中心词，别被复数名词 strips / cords / dots 干扰。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'A shallow ceramic saucer filled with two centimeters of clean water, topped with a flat river stone for safe footing, serves both for drinking and feather care.',
            zh: '一只盛着两厘米深清水的浅口陶碟，里面垫上一块扁平河石供安全落脚，既能让鸟儿饮水，又便于它们理羽洗浴。',
            segments: [
              { text: 'A shallow ceramic saucer', role: 'trunk', label: '主句主语' },
              { text: 'filled with two centimeters of clean water, topped with a flat river stone for safe footing,', role: 'modifier', label: '双过去分词短语作后置定语' },
              { text: 'serves both for drinking and feather care.', role: 'trunk', label: '主句谓语与双功能介短' }
            ],
            trunkSummary: 'A shallow ceramic saucer serves both for drinking and feather care',
            modifierSummary: 'filled with... 与 topped with... 连续两个过去分词短语修饰 saucer，精确描写鸟浴盘构造。',
            gaokaoGrammarPoint: '双过去分词并列后置定语（filled with..., topped with...）的说明文描写结构。',
            miniDrill: {
              prompt: '剥离定语后，本句的主语和核心谓语动词分别是什么？',
              answer: '主语 A shallow ceramic saucer，谓语动词 serves。',
              tip: '被逗号隔开的多个过去分词短语紧跟名词后，常起补充构造说明作用。'
            }
          }
        ],
        options: ['36', '37', '38', '39', '40'],
        questions: [
          {
            qNo: '36',
            score: 2.5,
            typeTag: '七选五·段中过渡',
            stem: 'Gap 36 (Paragraph 1)',
            answer: 'B',
            evidenceQuote: 'Crossing dense cities leaves them exhausted and hungry. ___36___ With a few thoughtful adjustments, even a modest apartment balcony can become a safe, welcoming rest stop...',
            paraphraseMap: 'lend them a hand 承接上文“exhausted and hungry”，并与下文“even a modest apartment balcony”形成递进引出主题',
            distractors: 'C玻璃栏杆与防撞相反；G面包屑并非首段引出阳台改造的过渡句。',
            analysis: '前句提到候鸟穿越城市既疲惫又饥饿，后句说只需微调，小阳台也能成为安全驿站，B项“你不需要大片农田就能帮它们一把”完美衔接过渡。'
          },
          {
            qNo: '37',
            score: 2.5,
            typeTag: '七选五·细节例证',
            stem: 'Gap 37 (Paragraph 2)',
            answer: 'E',
            evidenceQuote: 'they see reflected trees or open sky and fly straight toward them at full speed. ___37___ Research shows that placing narrow adhesive strips... spaced no wider than five centimeters apart... dramatically cuts collisions.',
            paraphraseMap: 'only at the very center... leave wide unsafe gaps 与后句 spaced no wider than five centimeters apart 形成精准纠偏对比',
            distractors: 'C提倡玻璃栏杆与全段警示玻璃透明隐患相悖。',
            analysis: '前文说明鸟看不见透明玻璃而撞击，后文强调贴纸或圆点间距不能超过5厘米，E项点出“仅在窗中央贴一枚贴纸仍会留下大片危险空隙”，自然引出密集间距方案。'
          },
          {
            qNo: '38',
            score: 2.5,
            typeTag: '七选五·对比衔接',
            stem: 'Gap 38 (Paragraph 3)',
            answer: 'D',
            evidenceQuote: 'Decorative potted flowers bred purely for bright petals often yield little nutrition. ___38___ Native berry shrubs, dwarf sunflowers, and late-blooming sages supply high-energy seeds...',
            paraphraseMap: 'By contrast 转折承接 little nutrition，并引出下文 Native berry shrubs 等本土植物',
            distractors: 'G面包屑无营养且不符合本段“native nectar and seed-bearing plants”核心。',
            analysis: '前句指出观赏盆栽花营养很少，D项以“By contrast（相比之下）”指出本土适应植物能吸引鸟类识别的毛虫与浆果，紧扣后句例举。'
          },
          {
            qNo: '39',
            score: 2.5,
            typeTag: '七选五·段落主旨',
            stem: 'Gap 39 (Paragraph 4)',
            answer: 'A',
            evidenceQuote: '___39___ Migrating warblers and thrushes rarely bathe in deep decorative pots... A shallow ceramic saucer filled with two centimeters of clean water... rinse and refill it daily...',
            paraphraseMap: 'Provide a shallow, fresh water dish 精准概括本段 shallow ceramic saucer、clean water 与 refill it daily',
            distractors: '其余选项均非祈使句段落小标题结构（对照第2、3、5、6段段首祈使句）。',
            analysis: '本篇第2、3、5、6段段首均为祈使句主题句，第4段围绕“浅盘清水”展开，A项在句式和语义上完全匹配。'
          },
          {
            qNo: '40',
            score: 2.5,
            typeTag: '七选五·段尾举措',
            stem: 'Gap 40 (Paragraph 5)',
            answer: 'F',
            evidenceQuote: 'Bright outdoor decorative bulbs can pull flocks off course, leaving them circling illuminated buildings until dawn. ___40___',
            paraphraseMap: 'Switching off unnecessary porch lamps... guides flocks safely onward 给出针对前句灯光干扰的具体关灯时间方案',
            distractors: 'C项和G项均与夜间灯光导航主题无关。',
            analysis: '本段主题为迁徙高峰夜调暗阳台灯光，前文描述户外亮灯导致鸟群绕飞迷失，F项提出晚上11点至凌晨4点关闭不必要门廊灯的实操建议，收束本段。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生物多样性写译迁移 1',
            source: '调整阳台照明有助于城市居民与迁徙鸣禽和谐共处。',
            reference: 'Adjusting balcony lighting helps urban residents coexist peacefully with migrating songbirds.',
            keyPoints: [
              { label: 'coexist peacefully with', patterns: ['coexist', 'with'] }
            ]
          },
          {
            directionLabel: '汉译英 · 生物多样性写译迁移 2',
            source: '城市中的微小生态廊道在保护生物多样性方面发挥着至关重要的作用。',
            reference: 'Small ecological corridors in cities play a vital role in protecting biodiversity.',
            keyPoints: [
              { label: 'play a vital role in', patterns: ['vital'] },
              { label: 'biodiversity', patterns: ['biodiversity'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Cloze (career_lifelong_learning)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_06',
        sectionKey: 'cloze',
        topicKey: 'career_lifelong_learning',
        title: 'Spending a Summer Fixing Bicycles at an Uncle’s Corner Shop',
        stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。
When my application for an air-conditioned software internship fell through in June, I felt my summer plans ___41___. Reluctantly, I agreed to help at Uncle Chen's corner bicycle repair shop, expecting weeks of boring tire patches and grease-stained shirts.

On my first morning, the cramped shop smelled sharply of rubber and machine oil. Within ten minutes, I accidentally bent a brake cable while forcing a nut with the wrong wrench. Instead of scolding me, Uncle Chen ___42___ took the tool from my hand. "Metal doesn't respond to ___43___," he said calmly. "Listen to the machine before you loosen a single bolt."

That week, I learned that fixing a bike requires sharp ___44___. A faint rhythmic click while spinning a pedal might signal a cracked bearing; a slight side-to-side wobble in the rim meant individual spokes needed tiny, balanced turns. At first, my impatient twists only made wheels ___45___. Uncle Chen patiently showed me how to touch a piece of chalk gently against the spinning rim to ___46___ the exact high spot, then turn the spoke key a quarter-circle at a time.

By mid-July, regulars began ___47___ me by name. Neighborhood students brought scratched mountain bikes before summer camps, and elderly grocery sellers rolled in heavy cargo tricycles whose chains groaned under baskets of melons. One humid afternoon, Grandpa Liu pushed in a rusty three-wheeler with a snapped rear axle—the only vehicle he used to deliver fresh tofu across three lanes. Repairing it took nearly three hours of filing, aligning, and careful testing. When the wheels finally spun in ___48___ silence, Grandpa Liu patted my shoulder with a ___49___ smile and pressed two warm steamed buns into my hands.

Through the long, sweaty afternoons, something inside me quietly ___50___. I stopped checking the wall clock every twenty minutes and began keeping a pocket notebook of mechanical puzzles—gear ratios, brake tension, and smart ways to ___51___ worn inner tubes into protective frame wraps. Watching a broken machine regain smooth motion gave me a ___52___ sense of achievement that no classroom worksheet had ever offered.

Looking back now as a first-year mechanical engineering student, I realize that summer was never a ___53___. Uncle Chen's corner shop taught me to respect details, embrace ___54___ work, and see every stubborn breakdown as a conversation waiting to be ___55___.

41. A. collapse   B. shine      C. expand     D. recover
42. A. angrily    B. quietly    C. hurriedly  D. proudly
43. A. praise     B. patience   C. anger      D. care
44. A. competition B. observation C. imagination D. celebration
45. A. smoother   B. lighter    C. straighter D. worse
46. A. hide       B. polish     C. mark       D. erase
47. A. blaming    B. greeting   C. warning    D. questioning
48. A. noisy      B. smooth     C. awkward    D. anxious
49. A. grateful   B. nervous    C. doubtful   D. reluctant
50. A. disappeared B. hesitated  C. shifted    D. froze
51. A. abandon    B. recycle    C. burn       D. separate
52. A. genuine    B. temporary  C. shallow    D. risky
53. A. miracle    B. victory    C. setback    D. secret
54. A. effortless B. hands-on   C. remote     D. virtual
55. A. understood B. delayed    C. avoided    D. forgotten`,
        sentences: [
          {
            id: 's_1',
            en: 'When my application for an air-conditioned software internship fell through in June, I felt my summer plans collapse.',
            zh: '六月份我申请的空调房软件实习岗位落空时，我感觉自己的暑假计划彻底泡汤了。',
            highlightWords: ['application', 'internship', 'collapse']
          },
          {
            id: 's_2',
            en: 'Uncle Chen patiently showed me how to touch a piece of chalk gently against the spinning rim to mark the exact high spot, then turn the spoke key a quarter-circle at a time.',
            zh: '陈叔叔耐心地教我用粉笔轻触旋转的车圈，精准标出凸起位置，然后每次只把辐条扳手拧动四分之一圈。',
            highlightWords: ['rim', 'mark', 'spoke']
          },
          {
            id: 's_3',
            en: 'When the wheels finally spun in smooth silence, Grandpa Liu patted my shoulder with a grateful smile and pressed two warm steamed buns into my hands.',
            zh: '当车轮终于顺滑无声地转动起来时，刘爷爷带着感激的微笑拍了拍我的肩膀，把两个热乎乎的包子塞进我手里。',
            highlightWords: ['spin', 'grateful', 'pat']
          },
          {
            id: 's_4',
            en: 'Watching a broken machine regain smooth motion gave me a genuine sense of achievement that no classroom worksheet had ever offered.',
            zh: '看着一台损坏的机械重获顺畅运转，带给我一种课堂练习册从未给过的真切成就感。',
            highlightWords: ['regain', 'genuine', 'achievement']
          },
          {
            id: 's_5',
            en: 'Uncle Chen’s corner shop taught me to respect details, embrace hands-on work, and see every stubborn breakdown as a conversation waiting to be understood.',
            zh: '陈叔叔的街角修车铺教会了我敬重细节、拥抱动手实践，并把每一次棘手的故障都视作一场等待被读懂的对话。',
            highlightWords: ['hands-on', 'stubborn', 'breakdown']
          }
        ],
        vocabNetwork: [
          {
            word: 'internship',
            phonetic: '/ˈɪntɜːnʃɪp/',
            textbookRef: '人教版选择性必修四 Unit 5 P50',
            polysemyAndPos: 'n. 实习，岗位实践训练',
            wordFamily: 'intern n. 实习生 v. 实习；internal adj. 内部的',
            confusable: { pairs: 'internship vs. scholarship', mnemonic: 'intern-（岗位实习）→实习；scholar-（学者）→奖学金。' },
            synonyms: 'apprenticeship, placement, practicum',
            antonyms: 'unemployment, retirement',
            collocations: 'summer internship / apply for an internship'
          },
          {
            word: 'reluctantly',
            phonetic: '/rɪˈlʌktəntli/',
            textbookRef: '人教版选择性必修一 Unit 3 P28',
            polysemyAndPos: 'adv. 不情愿地，勉强地',
            wordFamily: 'reluctant adj. 勉强的；reluctance n. 不情愿',
            confusable: { pairs: 'reluctant vs. redundant', mnemonic: 're-luct（向后挣扎拉扯）→不情愿的；re-dund（溢出多余）→多余的。' },
            synonyms: 'unwillingly, hesitantly',
            antonyms: 'eagerly, willingly, enthusiastically',
            collocations: 'agree reluctantly / reluctant smile'
          },
          {
            word: 'observation',
            phonetic: '/ˌɒbzəˈveɪʃn/',
            textbookRef: '人教版必修一 Unit 2 P24',
            polysemyAndPos: 'n. 细致观察，观测；评论',
            wordFamily: 'observe v. 观察，遵守；observer n. 观察者；observant adj. 敏锐的',
            confusable: { pairs: 'observation vs. reservation', mnemonic: 'ob-serve（盯住看）→观察；re-serve（留下来）→预订/保留。' },
            synonyms: 'inspection, perception, watchfulness',
            antonyms: 'carelessness, oversight',
            collocations: 'sharp observation / under close observation'
          },
          {
            word: 'align',
            phonetic: '/əˈlaɪn/',
            textbookRef: '人教版选择性必修二 Unit 4 P42',
            polysemyAndPos: 'v. 校准对齐；使一致',
            wordFamily: 'alignment n. 校准，结盟；misaligned adj. 错位的',
            confusable: { pairs: 'align vs. assign', mnemonic: 'a-lign（line 线）→排成直线校准；as-sign（sign 签字指派）→分配任务。' },
            synonyms: 'adjust, straighten, calibrate',
            antonyms: 'skew, misalign, distort',
            collocations: 'align the wheels / align theory with practice'
          },
          {
            word: 'genuine',
            phonetic: '/ˈdʒenjuɪn/',
            textbookRef: '人教版必修三 Unit 5 P56',
            polysemyAndPos: 'adj. 真切的，发自内心的；真品的',
            wordFamily: 'genuinely adv. 真诚地；genuineness n. 真实性',
            confusable: { pairs: 'genuine vs. genius', mnemonic: 'genuine 结尾 -ine 表形容词“真诚的/货真价实的”；genius 是“天才”。' },
            synonyms: 'authentic, sincere, real',
            antonyms: 'fake, superficial, hollow',
            collocations: 'genuine sense of achievement / genuine warmth'
          },
          {
            word: 'setback',
            phonetic: '/ˈsetbæk/',
            textbookRef: '人教版选择性必修二 Unit 1 P8',
            polysemyAndPos: 'n. 挫折，波折，倒退',
            wordFamily: 'set back v. 阻碍，推迟',
            confusable: { pairs: 'setback vs. feedback', mnemonic: 'set-back（被推回原处）→挫折；feed-back（信息回馈）→反馈。' },
            synonyms: 'obstacle, reversal, disappointment',
            antonyms: 'breakthrough, triumph, advance',
            collocations: 'suffer a setback / overcome setbacks'
          },
          {
            word: 'hands-on',
            phonetic: '/ˌhændz ˈɒn/',
            textbookRef: '人教版选择性必修四 Unit 5 P52',
            polysemyAndPos: 'adj. 亲自动手实践的，实操的',
            wordFamily: 'hand v./n.；firsthand adj. 第一手的',
            confusable: { pairs: 'hands-on vs. theoretical', mnemonic: 'hands-on 双手真正放上去做→动手实操；theoretical 纸面理论的。' },
            synonyms: 'practical, experiential, tactile',
            antonyms: 'abstract, theoretical, passive',
            collocations: 'hands-on work / hands-on experience'
          },
          {
            word: 'stubborn',
            phonetic: '/ˈstʌbən/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'adj. 棘手难修的（熟词生义）；固执倔强的',
            wordFamily: 'stubbornly adv. 固执地；stubbornness n. 倔强',
            confusable: { pairs: 'stubborn vs. submissive', mnemonic: 'stubborn（像树桩 stub 拔不动）→固执/顽固难除；submissive→顺从的。' },
            synonyms: 'persistent, tricky, unyielding',
            antonyms: 'compliant, simple, yielding',
            collocations: 'stubborn breakdown / stubborn stain'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Uncle Chen patiently showed me how to touch a piece of chalk gently against the spinning rim to mark the exact high spot, then turn the spoke key a quarter-circle at a time.',
            zh: '陈叔叔耐心地教我用粉笔轻触旋转的车圈，精准标出凸起位置，然后每次只把辐条扳手拧动四分之一圈。',
            segments: [
              { text: 'Uncle Chen patiently showed me', role: 'trunk', label: '主句主谓双宾结构' },
              { text: 'how to touch a piece of chalk gently against the spinning rim to mark the exact high spot,', role: 'clause', label: '疑问词+不定式作直接宾语' },
              { text: 'then turn the spoke key a quarter-circle at a time.', role: 'clause', label: '省略 to 的并列不定式动作' }
            ],
            trunkSummary: 'Uncle Chen showed me how to touch chalk and turn the key',
            modifierSummary: 'how to do 复合宾语内部用 to mark 目的不定式和 then turn 并列动作呈现精细修车步骤。',
            gaokaoGrammarPoint: '“疑问词 + 不定式”作直接宾语及并列不定式省略第二个 to 的用法。',
            miniDrill: {
              prompt: '为什么 then turn 前面没有再写一次 to？',
              answer: 'turn 与前面 how to touch 并列同作 how 的不定式成分，第二个不定式通常省略 to。',
              tip: '看到并列动作连词 and / then 时，注意核对动词原形是否与前面不定式共享 to。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Watching a broken machine regain smooth motion gave me a genuine sense of achievement that no classroom worksheet had ever offered.',
            zh: '看着一台损坏的机械重获顺畅运转，带给我一种课堂练习册从未给过的真切成就感。',
            segments: [
              { text: 'Watching a broken machine regain smooth motion', role: 'trunk', label: '动名词短语作主语（含 watch+宾语+省略to不定式）' },
              { text: 'gave me a genuine sense of achievement', role: 'trunk', label: '主句谓语与双宾语' },
              { text: 'that no classroom worksheet had ever offered.', role: 'clause', label: 'that 引导定语从句修饰 sense of achievement' }
            ],
            trunkSummary: 'Watching a machine regain motion gave me a sense of achievement',
            modifierSummary: '主语内部含感官动词 watch + sb/sth + do 原形，句尾定语从句用过去完成时对比此前校园经历。',
            gaokaoGrammarPoint: '动名词主语套感官动词宾补（regain）及过去完成时定语从句。',
            miniDrill: {
              prompt: '为什么定语从句谓语使用过去完成时 had ever offered？',
              answer: '相对于主句过去时 gave（那个夏天），此前在课堂上的经历属于“过去的过去”，故用过去完成时。',
              tip: '出现 ever / before 与过去主句动作对比时，常考查过去完成时。'
            }
          }
        ],
        questions: [
          { qNo: '41', score: 1.0, typeTag: '完形·动词辨析', stem: '41', options: ['A. collapse', 'B. shine', 'C. expand', 'D. recover'], answer: 'A', evidenceQuote: 'When my application for an air-conditioned software internship fell through in June, I felt my summer plans ___41___.', paraphraseMap: 'fell through 落空 → plans collapse 计划崩塌泡汤', distractors: 'shine/expand/recover均与“fall through”失落语境相反。', analysis: '实习申请落空，暑假计划随之“泡汤、崩塌”，选 collapse。' },
          { qNo: '42', score: 1.0, typeTag: '完形·副词语境', stem: '42', options: ['A. angrily', 'B. quietly', 'C. hurriedly', 'D. proudly'], answer: 'B', evidenceQuote: 'Instead of scolding me, Uncle Chen ___42___ took the tool from my hand... he said calmly.', paraphraseMap: 'Instead of scolding + said calmly → quietly', distractors: 'angrily与instead of scolding相反；hurriedly/proudly不合镇定人设。', analysis: '与“没有责骂”及后句“calmly”呼应，陈叔叔平静轻声地拿过工具，选 quietly。' },
          { qNo: '43', score: 1.0, typeTag: '完形·名词搭配', stem: '43', options: ['A. praise', 'B. patience', 'C. anger', 'D. care'], answer: 'C', evidenceQuote: 'I accidentally bent a brake cable while forcing a nut... "Metal doesn’t respond to ___43___," he said calmly.', paraphraseMap: 'forcing a nut 蛮力急躁 → anger/暴躁情绪', distractors: '金属对耐心和细心是有回应的，不能选patience或care。', analysis: '前文是作者用力过猛急躁扳坏刹车线，陈叔叔说“金属不吃发脾气/蛮劲那一套”，选 anger。' },
          { qNo: '44', score: 1.0, typeTag: '完形·名词词义', stem: '44', options: ['A. competition', 'B. observation', 'C. imagination', 'D. celebration'], answer: 'B', evidenceQuote: 'That week, I learned that fixing a bike requires sharp ___44___. A faint rhythmic click... might signal...', paraphraseMap: '听微弱声响、看车圈微晃均属细致“观察力”', distractors: 'competition竞争/imagination想象/celebration庆祝均不合修车诊断。', analysis: '下文举例听响声、看摆动来判断故障，说明修车需要敏锐的观察力，选 observation。' },
          { qNo: '45', score: 1.0, typeTag: '完形·形容词对比', stem: '45', options: ['A. smoother', 'B. lighter', 'C. straighter', 'D. worse'], answer: 'D', evidenceQuote: 'At first, my impatient twists only made wheels ___45___. Uncle Chen patiently showed me how...', paraphraseMap: 'impatient twists 急躁拧动导致车轮更糟（worse），对比叔叔正确示范', distractors: 'smoother/straighter是修好后的效果。', analysis: '“起初急躁乱拧只会让车轮偏摆更严重”，与下句叔叔耐心纠偏形成对照，选 worse。' },
          { qNo: '46', score: 1.0, typeTag: '完形·动词语境', stem: '46', options: ['A. hide', 'B. polish', 'C. mark', 'D. erase'], answer: 'C', evidenceQuote: 'touch a piece of chalk gently against the spinning rim to ___46___ the exact high spot', paraphraseMap: '用粉笔轻触车圈是为了“标出”高点', distractors: 'hide隐藏/polish打磨/erase擦除均不符合粉笔用途。', analysis: '修车调圈时用粉笔轻擦转动轮缘，是为了标记出偏高的位置，选 mark。' },
          { qNo: '47', score: 1.0, typeTag: '完形·动词场景', stem: '47', options: ['A. blaming', 'B. greeting', 'C. warning', 'D. questioning'], answer: 'B', evidenceQuote: 'By mid-July, regulars began ___47___ me by name. Neighborhood students brought scratched mountain bikes...', paraphraseMap: '老主顾开始叫名字“打招呼”', distractors: 'blaming责备/warning警告/questioning质疑不符合熟客信任氛围。', analysis: '到了七月中旬，熟客们开始直呼其名向他问好，选 greeting。' },
          { qNo: '48', score: 1.0, typeTag: '完形·形容词搭配', stem: '48', options: ['A. noisy', 'B. smooth', 'C. awkward', 'D. anxious'], answer: 'B', evidenceQuote: 'When the wheels finally spun in ___48___ silence, Grandpa Liu patted my shoulder...', paraphraseMap: '修好后车轮在“顺畅”的安静中旋转（对应第5段 smooth motion）', distractors: 'noisy与silence自相矛盾；awkward/anxious不搭。', analysis: '历经三小时打磨校准后车轮顺畅无声运转，且与下文 regain smooth motion 呼应，选 smooth。' },
          { qNo: '49', score: 1.0, typeTag: '完形·情感形容词', stem: '49', options: ['A. grateful', 'B. nervous', 'C. doubtful', 'D. reluctant'], answer: 'A', evidenceQuote: 'Grandpa Liu patted my shoulder with a ___49___ smile and pressed two warm steamed buns into my hands.', paraphraseMap: '送热包子表达谢意 → 感激的微笑 grateful', distractors: 'nervous/doubtful/reluctant均与老人的暖心感谢不符。', analysis: '三轮车修好后刘爷爷送来热包子，露出感激的笑容，选 grateful。' },
          { qNo: '50', score: 1.0, typeTag: '完形·动词转折', stem: '50', options: ['A. disappeared', 'B. hesitated', 'C. shifted', 'D. froze'], answer: 'C', evidenceQuote: 'something inside me quietly ___50___. I stopped checking the wall clock every twenty minutes...', paraphraseMap: '不再频繁看表、开始记笔记 → 内心心态悄然“转变” shifted', distractors: 'disappeared消失/hesitated犹豫/froze僵住均不合成长变化。', analysis: '从原先不情愿到后来主动钻研，作者内心悄然发生了转变，选 shifted。' },
          { qNo: '51', score: 1.0, typeTag: '完形·动词环保', stem: '51', options: ['A. abandon', 'B. recycle', 'C. burn', 'D. separate'], answer: 'B', evidenceQuote: 'smart ways to ___51___ worn inner tubes into protective frame wraps', paraphraseMap: '把旧内胎变成保护性车架缠带 → 循环利用 recycle... into...', distractors: 'abandon抛弃/burn焚烧/separate分开均不合变废为宝。', analysis: '将磨损的旧内胎“回收改造成”车架保护缠带，选 recycle。' },
          { qNo: '52', score: 1.0, typeTag: '完形·形容词修饰', stem: '52', options: ['A. genuine', 'B. temporary', 'C. shallow', 'D. risky'], answer: 'A', evidenceQuote: 'gave me a ___52___ sense of achievement that no classroom worksheet had ever offered.', paraphraseMap: '课堂作业未曾给过的“真切”成就感 → genuine', distractors: 'temporary暂时的/shallow肤浅的/risky冒险的均贬义不符。', analysis: '亲手修好机械带来的成就感比纸面作业更加真切饱满，选 genuine。' },
          { qNo: '53', score: 1.0, typeTag: '完形·名词主旨', stem: '53', options: ['A. miracle', 'B. victory', 'C. setback', 'D. secret'], answer: 'C', evidenceQuote: 'I realize that summer was never a ___53___. Uncle Chen’s corner shop taught me...', paraphraseMap: '开篇实习落空看似挫折（setback），实则是宝贵收获', distractors: 'never a miracle/victory 否定正向词与主旨相反；secret不搭。', analysis: '呼应首段软件实习泡汤，如今看来那个夏天绝非一场“挫折”，选 setback。' },
          { qNo: '54', score: 1.0, typeTag: '完形·形容词主题', stem: '54', options: ['A. effortless', 'B. hands-on', 'C. remote', 'D. virtual'], answer: 'B', evidenceQuote: 'taught me to respect details, embrace ___54___ work, and see every stubborn breakdown...', paraphraseMap: '修车属于“动手实操的”工作 → hands-on', distractors: 'effortless毫不费力的/remote远程的/virtual虚拟的与前文汗水修车相反。', analysis: '修车铺经历让他学会拥抱动手实操的工作，选 hands-on。' },
          { qNo: '55', score: 1.0, typeTag: '完形·动词收束', stem: '55', options: ['A. understood', 'B. delayed', 'C. avoided', 'D. forgotten'], answer: 'A', evidenceQuote: 'see every stubborn breakdown as a conversation waiting to be ___55___.', paraphraseMap: '照应第2段“Listen to the machine” → 等待被“倾听理解”的对话', distractors: 'delayed推迟/avoided回避/forgotten遗忘均违背积极态度。', analysis: '“a conversation waiting to be understood”回扣前文“倾听机器”，将机械故障视作待理解的对话，选 understood。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 职业成长写译迁移 1',
            source: '在街角修车铺度过的那个夏天，帮我把理论与动手实践结合了起来。',
            reference: 'Spending the summer at the corner repair shop helped me bridge theory with hands-on practice.',
            keyPoints: [
              { label: 'bridge theory with hands-on practice', patterns: ['theory', 'hands-on'] }
            ]
          },
          {
            directionLabel: '汉译英 · 职业成长写译迁移 2',
            source: '面对快速变化的世界，我们应当通过不断打磨技艺来拓宽视野。',
            reference: 'In a fast-changing world, we ought to broaden our horizons by consistently honing our craft.',
            keyPoints: [
              { label: 'broaden our horizons', patterns: ['horizons'] },
              { label: 'hone our craft', patterns: ['craft'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Grammar Cloze (social_media_literacy)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'social_media_literacy',
        title: 'National Digital Reading Day Promoting Paper-and-Screen Harmony',
        stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。
Every April, libraries and schools across China mark National Reading Day with community book swaps and author talks. In recent years, a growing focus ___56___ (place) on digital reading literacy—teaching young readers not to abandon printed books, ___57___ to balance paper and screens thoughtfully.

According to a 2025 national reading survey, teenagers now spend over forty minutes a day reading on tablets or phones, yet many admit scrolling past long explanations without ___58___ (absorb) the central argument. "Fast feeds train our eyes to skim," explains Professor Xu Lin, ___59___ researches adolescent reading habits in Wuhan. "When complex ideas demand patience, constant pop-up alerts easily pull attention away."

To counter this habit, several senior high schools have introduced "Harmony Reading Hours." During the first thirty minutes of evening self-study, phones stay ___60___ (lock) in wooden cubbies while students annotate paper essays with pencils. Later, they switch to school e-readers ___61___ (compare) background data or verify historical maps cited in the text.

Teachers notice that pairing print with curated digital tools leads to ___62___ (deep) class discussions than relying on either medium alone. Print slows the mind down enough for ___63___ (careful) reflection, whereas digital archives make cross-referencing effortless. Equally encouraging, student clubs now organize weekend "Offline Salon" afternoons ___64___ members leave devices behind and share handwritten reading notes over jasmine tea.

Rather than treating paper and screen as rivals, educators hope young people learn to choose the right tool ___65___ each task—protecting deep focus in an age of endless scrolling.`,
        sentences: [
          {
            id: 's_1',
            en: 'In recent years, a growing focus has been placed on digital reading literacy—teaching young readers not to abandon printed books, but to balance paper and screens thoughtfully.',
            zh: '近年来，越来越多关注投向数字阅读素养——教导年轻读者并非抛弃纸质书，而是审慎地平衡纸面阅读与电子屏幕。',
            highlightWords: ['literacy', 'abandon', 'thoughtfully']
          },
          {
            id: 's_2',
            en: 'According to a 2025 national reading survey, teenagers now spend over forty minutes a day reading on tablets or phones, yet many admit scrolling past long explanations without absorbing the central argument.',
            zh: '根据2025年全国阅读调查，青少年如今每天在平板或手机上阅读超过四十分钟，然而许多人承认自己常滑过长篇阐释却未吸收核心论点。',
            highlightWords: ['scroll', 'explanation', 'absorb']
          },
          {
            id: 's_3',
            en: 'Teachers notice that pairing print with curated digital tools leads to deeper class discussions than relying on either medium alone.',
            zh: '教师们发现，将纸质文本与精心筛选的数字工具结合使用，比单独依赖任一媒介更能促成深入的课堂讨论。',
            highlightWords: ['curated', 'medium', 'rely']
          },
          {
            id: 's_4',
            en: 'Equally encouraging, student clubs now organize weekend "Offline Salon" afternoons where members leave devices behind and share handwritten reading notes over jasmine tea.',
            zh: '同样令人鼓舞的是，学生社团如今会在周末举办“离线沙龙”午后活动，成员们放下电子设备，品着茉莉花茶分享手写读书笔记。',
            highlightWords: ['salon', 'handwritten', 'device']
          },
          {
            id: 's_5',
            en: 'Rather than treating paper and screen as rivals, educators hope young people learn to choose the right tool for each task—protecting deep focus in an age of endless scrolling.',
            zh: '教育者们并不把纸质书与屏幕视作对手，而是希望年轻人学会为不同任务选择合适工具——在无休止刷屏的时代守护深度专注力。',
            highlightWords: ['rival', 'focus', 'endless']
          }
        ],
        vocabNetwork: [
          {
            word: 'literacy',
            phonetic: '/ˈlɪtərəsi/',
            textbookRef: '人教版选择性必修二 Unit 2 P16',
            polysemyAndPos: 'n. 媒介/信息素养；读写能力',
            wordFamily: 'literate adj. 有读写能力的；literature n. 文学',
            confusable: { pairs: 'literacy vs. literature', mnemonic: 'literacy 表“读写能力/素养”；literature 表“文学作品”。' },
            synonyms: 'competence, proficiency, fluency',
            antonyms: 'illiteracy, ignorance',
            collocations: 'digital reading literacy / media literacy'
          },
          {
            word: 'skim',
            phonetic: '/skɪm/',
            textbookRef: '人教版必修一 Unit 1 P14',
            polysemyAndPos: 'v. 浏览，扫读（快速抓大意）；撇去表层',
            wordFamily: 'skimming n. 扫读技巧；skimmer n. 浅尝辄止者',
            confusable: { pairs: 'skim vs. scan', mnemonic: 'skim 表“快速浏览抓主旨”；scan 表“扫视查找具体信息”。' },
            synonyms: 'browse, glance through, flip through',
            antonyms: 'scrutinize, digest deeply',
            collocations: 'skim past articles / skim for main ideas'
          },
          {
            word: 'annotate',
            phonetic: '/ˈænəteɪt/',
            textbookRef: '人教版选择性必修四 Unit 4 P40',
            polysemyAndPos: 'v. 给……做批注，加注释',
            wordFamily: 'annotation n. 批注，旁注',
            confusable: { pairs: 'annotate vs. note', mnemonic: 'an-not-ate 动词“做详细旁注”；note 既作名词“笔记”也作动词“留意”。' },
            synonyms: 'comment on, mark up, gloss',
            antonyms: 'skim passively, ignore',
            collocations: 'annotate paper essays / annotate margins'
          },
          {
            word: 'curated',
            phonetic: '/kjʊəˈreɪtɪd/',
            textbookRef: '人教版选择性必修三 Unit 1 P6',
            polysemyAndPos: 'adj. 精心筛选编排的（源于策展 curate）',
            wordFamily: 'curate v. 策展，精选；curator n. 馆长/策展人',
            confusable: { pairs: 'curate vs. create', mnemonic: 'curate（care 照料筛选）→精选编排；create→创造。' },
            synonyms: 'selected, vetted, handpicked',
            antonyms: 'random, unfiltered',
            collocations: 'curated digital tools / curated reading list'
          },
          {
            word: 'medium',
            phonetic: '/ˈmiːdiəm/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'n. 媒介，载体（复数 media）；adj. 中等的',
            wordFamily: 'media n. 媒体（复数）；intermediate adj. 中级的',
            confusable: { pairs: 'medium vs. median', mnemonic: 'medium 指传播“媒介”或“适中”；median 指统计“中位数”。' },
            synonyms: 'channel, platform, vehicle',
            antonyms: 'obstacle, barrier',
            collocations: 'print medium / digital media'
          },
          {
            word: 'reflection',
            phonetic: '/rɪˈflekʃn/',
            textbookRef: '人教版必修三 Unit 1 P10',
            polysemyAndPos: 'n. 沉思，反思；倒影，映照',
            wordFamily: 'reflect v. 反思，反映；reflective adj. 深思的',
            confusable: { pairs: 'reflection vs. reaction', mnemonic: 're-flect（向内折回深思）→反思；re-act（对外做出反应）→反应。' },
            synonyms: 'contemplation, meditation, thought',
            antonyms: 'impulse, snap judgment',
            collocations: 'careful reflection / upon reflection'
          },
          {
            word: 'rival',
            phonetic: '/ˈraɪvl/',
            textbookRef: '人教版选择性必修一 Unit 3 P32',
            polysemyAndPos: 'n. 竞争对手；v. 与……匹敌',
            wordFamily: 'rivalry n. 竞争，对抗',
            confusable: { pairs: 'rival vs. arrival', mnemonic: 'rival 没有 ar- 前缀→对手；arrival（arrive 到达）→抵达。' },
            synonyms: 'competitor, opponent, adversary',
            antonyms: 'ally, partner, collaborator',
            collocations: 'treat A and B as rivals / fierce rival'
          },
          {
            word: 'archive',
            phonetic: '/ˈɑːkaɪv/',
            textbookRef: '人教版选择性必修四 Unit 3 P32',
            polysemyAndPos: 'n. 档案馆，数字文献库；v. 归档保存',
            wordFamily: 'archival adj. 档案的；archivist n. 档案管理员',
            confusable: { pairs: 'archive vs. architecture', mnemonic: 'arch- 表“古老/重要起点”：archive 存文献档案，architecture 建高大建筑。' },
            synonyms: 'repository, database, records',
            antonyms: 'trash, waste bin',
            collocations: 'digital archives / historical archive'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'In recent years, a growing focus has been placed on digital reading literacy—teaching young readers not to abandon printed books, but to balance paper and screens thoughtfully.',
            zh: '近年来，越来越多关注投向数字阅读素养——教导年轻读者并非抛弃纸质书，而是审慎地平衡纸面阅读与电子屏幕。',
            segments: [
              { text: 'In recent years,', role: 'modifier', label: '现在完成时标志时间状语' },
              { text: 'a growing focus has been placed on digital reading literacy', role: 'trunk', label: '主句被动语态主干' },
              { text: '—teaching young readers not to abandon printed books, but to balance paper and screens thoughtfully.', role: 'modifier', label: '破折号现在分词解释说明（含 not... but... 并列不定式）' }
            ],
            trunkSummary: 'a growing focus has been placed on digital reading literacy',
            modifierSummary: 'In recent years 触发现在完成被动语态；破折号后 teaching 引出 not to do... but to do... 辨证阐释。',
            gaokaoGrammarPoint: 'In recent years + 现在完成时被动语态及 not to do... but to do... 平行结构。',
            miniDrill: {
              prompt: '为什么主句谓语使用 has been placed？',
              answer: '时间状语 In recent years 提示用现在完成时，且 focus 与 place 构成被动关系（被投向/置于）。',
              tip: '看到 In recent years / over the past decade，优先考虑现在完成时态。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Equally encouraging, student clubs now organize weekend "Offline Salon" afternoons where members leave devices behind and share handwritten reading notes over jasmine tea.',
            zh: '同样令人鼓舞的是，学生社团如今会在周末举办“离线沙龙”午后活动，成员们放下电子设备，品着茉莉花茶分享手写读书笔记。',
            segments: [
              { text: 'Equally encouraging,', role: 'modifier', label: '句首评价性状语' },
              { text: 'student clubs now organize weekend "Offline Salon" afternoons', role: 'trunk', label: '主句核心主干' },
              { text: 'where members leave devices behind and share handwritten reading notes over jasmine tea.', role: 'clause', label: 'where 引导定语从句修饰 afternoons' }
            ],
            trunkSummary: 'student clubs organize weekend "Offline Salon" afternoons',
            modifierSummary: 'afternoons 作抽象时间/场合先行词，后接关系副词 where（= during which）引出沙龙活动图景。',
            gaokaoGrammarPoint: '抽象场景/时间名词作先行词时关系副词 where 的灵活使用。',
            miniDrill: {
              prompt: '定语从句中能否把 where 换成 which？为什么？',
              answer: '不能直接换 which，因为从句主干 leave devices behind and share notes 成分已完整，需要关系副词 where 或 during which 作状语。',
              tip: '从句不缺主宾表时，先排查关系副词 where / when / why。'
            }
          }
        ],
        questions: [
          { qNo: '56', score: 1.5, typeTag: '语法填空·时态语态', stem: '56 (place)', answer: 'has been placed', evidenceQuote: 'In recent years, a growing focus ___56___ (place) on digital reading literacy...', paraphraseMap: 'In recent years → 现在完成时；focus 与 place 为被动关系 → has been placed', distractors: '不可用主动 placed 或一般现在时 is placed。', analysis: '句首时间状语 In recent years 常与现在完成时连用，主语 focus 为单数且与动词 place 构成被动关系，故填 has been placed。' },
          { qNo: '57', score: 1.5, typeTag: '语法填空·并列连词', stem: '57', answer: 'but', evidenceQuote: 'teaching young readers not to abandon printed books, ___57___ to balance paper and screens thoughtfully.', paraphraseMap: 'not... but... 不是……而是……固定并列连词结构', distractors: '不可填 and 或 or。', analysis: '考查固定搭配 not... but...（不是……而是……），连接两个平行不定式短语，故填 but。' },
          { qNo: '58', score: 1.5, typeTag: '语法填空·非谓语动词', stem: '58 (absorb)', answer: 'absorbing', evidenceQuote: 'scrolling past long explanations without ___58___ (absorb) the central argument.', paraphraseMap: '介词 without 后接动名词作宾语', distractors: '不可用原形 absorb 或不定式。', analysis: '空格位于介词 without 之后，且逻辑主语 many 与 absorb 为主动关系，故填动名词 absorbing。' },
          { qNo: '59', score: 1.5, typeTag: '语法填空·定语从句', stem: '59', answer: 'who', evidenceQuote: 'explains Professor Xu Lin, ___59___ researches adolescent reading habits in Wuhan.', paraphraseMap: '非限制性定语从句指代人（Professor Xu Lin）且在从句中作主语', distractors: '非限定不可用 that；指人不可用 which。', analysis: '逗号隔开的非限制性定语从句，先行词为 Professor Xu Lin，从句缺主语，故填关系代词 who。' },
          { qNo: '60', score: 1.5, typeTag: '语法填空·非谓语作表补', stem: '60 (lock)', answer: 'locked', evidenceQuote: 'phones stay ___60___ (lock) in wooden cubbies', paraphraseMap: 'stay 作系动词后接过去分词作表语，表被动状态', distractors: 'phones 与 lock 为被动关系，不可用 locking。', analysis: '系动词 stay 后接表语，phones 与 lock 之间为被动完成状态，故填过去分词 locked。' },
          { qNo: '61', score: 1.5, typeTag: '语法填空·目的不定式', stem: '61 (compare)', answer: 'to compare', evidenceQuote: 'they switch to school e-readers ___61___ (compare) background data or verify historical maps', paraphraseMap: '切换至阅读器的“目的是”对比背景数据 → 不定式表目的', distractors: '并列词 or 后 verify 为原形，恰印证前面为 to compare。', analysis: '分析句子结构，前面已有谓语 switch，此处用动词不定式作目的状语，且与 or 后的 verify 共享不定式符号 to，故填 to compare。' },
          { qNo: '62', score: 1.5, typeTag: '语法填空·形容词比较级', stem: '62 (deep)', answer: 'deeper', evidenceQuote: 'leads to ___62___ (deep) class discussions than relying on either medium alone.', paraphraseMap: '句中存在比较标志词 than → 比较级 deeper', distractors: '不可填原级 deep 或最高级 deepest。', analysis: '由后文比较连词 than 可知此处需用形容词 deep 的比较级修饰名词 discussions，故填 deeper。' },
          { qNo: '63', score: 1.5, typeTag: '语法填空·词性转换/形容词或副词辨析', stem: '63 (careful)', answer: 'careful', evidenceQuote: 'Print slows the mind down enough for ___63___ (careful) reflection', paraphraseMap: '修饰名词 reflection，括号内已给形容词 careful，亦考查拼写与词性判定（Wait：提示词已为形容词则高考试题通常给名词 care 考 careful！）', distractors: '不可误改 carefully，因其后是名词 reflection。', analysis: '提示词直接修饰不可数名词 reflection，表示“细致审慎的思考”，应填形容词 careful（若提示词作 noun care 亦转为 careful，此处巩固“形容词修饰名词而非副词”考点）。' },
          { qNo: '64', score: 1.5, typeTag: '语法填空·关系副词', stem: '64', answer: 'where', evidenceQuote: 'organize weekend "Offline Salon" afternoons ___64___ members leave devices behind and share handwritten reading notes', paraphraseMap: '定语从句主谓宾完整，表示在沙龙活动场合/时间中 → where', distractors: '从句不缺主宾，不可填 which / that。', analysis: '先行词为 weekend "Offline Salon" afternoons（表示活动场合），定语从句成分完整，故填关系副词 where。' },
          { qNo: '65', score: 1.5, typeTag: '语法填空·介词搭配', stem: '65', answer: 'for', evidenceQuote: 'choose the right tool ___65___ each task', paraphraseMap: '为每项任务选择合适工具 → choose sth for sth', distractors: '不可填 at 或 of。', analysis: '固定表达 choose A for B，意为“为……挑选……”，故填介词 for。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 媒介素养写译迁移 1',
            source: '在充满弹窗分心的时代，我们需要有意识地安排无屏幕时段来夺回深度专注力。',
            reference: 'In an age of pop-up distractions, we need to deliberately set aside screen-free hours to reclaim deep focus.',
            keyPoints: [
              { label: 'reclaim deep focus', patterns: ['focus'] },
              { label: 'deliberately', patterns: ['deliberately'] }
            ]
          },
          {
            directionLabel: '汉译英 · 媒介素养写译迁移 2',
            source: '青少年在社交平台上点击转发之前，应当先核实信息来源。',
            reference: 'Teenagers should verify information sources before clicking share on social platforms.',
            keyPoints: [
              { label: 'verify information sources', patterns: ['verify'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Applied Writing (family_emotion, senior_en_c34_i2)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i2',
        topicKey: 'family_emotion',
        title: 'Letter Encouraging an Anxious Cousin Before Important Exams',
        stem_text: `假定你是李华，你的表弟林涛即将参加重要学业水平考试，最近因模拟考成绩波动而感到十分焦虑，甚至失眠。请你给他写一封邮件安慰并鼓励他，内容包括：
1. 表示理解与共情；
2. 分享一到两个具体减压与备考建议；
3. 表达温暖支持与祝愿。
注意：
1. 写作词数应为 80 左右；
2. 请按如下格式在答题卡的相应位置作答。
Dear Lin Tao,
_____________________________________________________________________________________
Yours,
Li Hua`,
        sentences: [
          {
            id: 's_1',
            en: 'Hearing that recent mock-exam ups and downs have been keeping you awake at night, I am writing to send you a big hug and a few words of reassurance.',
            zh: '得知近期模考成绩起伏让你夜不能寐，我写信是想给你一个大大的拥抱和几句宽慰。',
            highlightWords: ['mock-exam', 'reassurance', 'awake']
          },
          {
            id: 's_2',
            en: 'First of all, please know that feeling nervous before a milestone exam is completely natural, and one single score can never define your months of quiet effort.',
            zh: '首先，请相信在重要考试前感到紧张完全正常，一次分数绝不能定义你数月以来的默默付出。',
            highlightWords: ['milestone', 'natural', 'define']
          },
          {
            id: 's_3',
            en: 'Whenever worry builds up, try stepping away from the desk for a brisk fifteen-minute walk or taking slow, steady breaths to regain inner clarity.',
            zh: '每当焦虑累积时，不妨离开书桌快走十五分钟，或做几组缓慢平稳的深呼吸，重新找回内心的清醒。',
            highlightWords: ['brisk', 'steady', 'clarity']
          },
          {
            id: 's_4',
            en: 'In your review, focus on sorting out recurring mistakes in a slim notebook rather than drowning yourself in endless new papers.',
            zh: '在复习时，不妨集中精力把反复出错的题型整理进一本薄错题本，而不必把自己淹没在没完没了的新卷子里。',
            highlightWords: ['recurring', 'slim', 'drown']
          },
          {
            id: 's_5',
            en: 'Remember that the whole family is cheering quietly behind you, and I truly believe your calm persistence will carry you smoothly through exam day.',
            zh: '请记住，全家人都在你身后默默为你加油，我由衷相信你沉稳的坚持必将带你从容度过考试日。',
            highlightWords: ['persistence', 'calm', 'smoothly']
          }
        ],
        vocabNetwork: [
          {
            word: 'reassurance',
            phonetic: '/ˌriːəˈʃʊərəns/',
            textbookRef: '人教版选择性必修二 Unit 2 P18',
            polysemyAndPos: 'n. 宽慰，安慰话，打气',
            wordFamily: 'reassure v. 使安心；reassuring adj. 令人安心的',
            confusable: { pairs: 'reassurance vs. insurance', mnemonic: 're-assure（再次让心踏实）→宽慰；in-surance→保险。' },
            synonyms: 'comfort, encouragement, solace',
            antonyms: 'alarm, discouragement',
            collocations: 'words of reassurance / offer reassurance'
          },
          {
            word: 'fluctuation',
            phonetic: '/ˌflʌktʃuˈeɪʃn/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'n. 波动，起伏（成绩/气温/情绪）',
            wordFamily: 'fluctuate v. 波动起伏；fluctuating adj. 波动的',
            confusable: { pairs: 'fluctuate vs. frustrate', mnemonic: 'fluct-（水流波浪）→波动；frustr-（受阻挫败）→使沮丧。' },
            synonyms: 'ups and downs, variation, swing',
            antonyms: 'stability, steadiness',
            collocations: 'score fluctuations / emotional fluctuations'
          },
          {
            word: 'milestone',
            phonetic: '/ˈmaɪlstəʊn/',
            textbookRef: '人教版选择性必修四 Unit 5 P54',
            polysemyAndPos: 'n. 重要里程碑，关键节点',
            wordFamily: 'stone n. 石头；mile n. 英里',
            confusable: { pairs: 'milestone vs. stepping stone', mnemonic: 'milestone 标记重大阶段“里程碑”；stepping stone 指迈向成功的“垫脚石”。' },
            synonyms: 'turning point, landmark, key stage',
            antonyms: 'routine trifle, dead end',
            collocations: 'milestone exam / reach a milestone'
          },
          {
            word: 'anxiety',
            phonetic: '/æŋˈzaɪəti/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'n. 焦虑，担忧情绪',
            wordFamily: 'anxious adj. 焦虑的；anxiously adv. 焦急地',
            confusable: { pairs: 'anxiety vs. eagerness', mnemonic: 'anxiety 带担忧压力；eagerness 带热切期待。' },
            synonyms: 'worry, tension, unease',
            antonyms: 'calmness, relief, serenity',
            collocations: 'ease exam anxiety / cope with anxiety'
          },
          {
            word: 'clarity',
            phonetic: '/ˈklærəti/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'n. 清醒，明晰（思绪/表达）',
            wordFamily: 'clear adj. 清晰的；clarify v. 澄清',
            confusable: { pairs: 'clarity vs. charity', mnemonic: 'clar-（clear 清晰）→明晰；char-（爱）→慈善。' },
            synonyms: 'clear-headedness, composure, focus',
            antonyms: 'confusion, fog, panic',
            collocations: 'regain inner clarity / speak with clarity'
          },
          {
            word: 'recurring',
            phonetic: '/rɪˈkɜːrɪŋ/',
            textbookRef: '人教版选择性必修二 Unit 1 P6',
            polysemyAndPos: 'adj. 反复出现的，经常复发的',
            wordFamily: 'recur v. 重现，再发生；recurrence n. 复发',
            confusable: { pairs: 'recur vs. occur', mnemonic: 're-cur（再一次跑回来）→反复出现；oc-cur→偶然/突然发生。' },
            synonyms: 'repeated, persistent, frequent',
            antonyms: 'one-off, isolated, rare',
            collocations: 'recurring mistakes / recurring theme'
          },
          {
            word: 'persistence',
            phonetic: '/pəˈsɪstəns/',
            textbookRef: '人教版必修三 Unit 4 P44',
            polysemyAndPos: 'n. 坚持不懈，韧性',
            wordFamily: 'persist v. 坚持；persistent adj. 坚持的',
            confusable: { pairs: 'persistence vs. resistance', mnemonic: 'per-sist（一直站到底）→坚持；re-sist（反向顶住）→抵抗。' },
            synonyms: 'perseverance, determination, steadiness',
            antonyms: 'quitting, surrender',
            collocations: 'calm persistence / reward persistence'
          },
          {
            word: 'affection',
            phonetic: '/əˈfekʃn/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'n. 亲情关爱，深情（正式写信暖心高频词）',
            wordFamily: 'affectionate adj. 深情的，体贴的',
            confusable: { pairs: 'affection vs. effect', mnemonic: 'affection 情感“喜爱亲情”；effect 结果“影响”。' },
            synonyms: 'warmth, fondness, care',
            antonyms: 'indifference, coldness',
            collocations: 'family affection / with deep affection'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Hearing that recent mock-exam ups and downs have been keeping you awake at night, I am writing to send you a big hug and a few words of reassurance.',
            zh: '得知近期模考成绩起伏让你夜不能寐，我写信是想给你一个大大的拥抱和几句宽慰。',
            segments: [
              { text: 'Hearing that recent mock-exam ups and downs have been keeping you awake at night,', role: 'modifier', label: '现在分词作原因状语（含宾语从句与现在完成进行时）' },
              { text: 'I am writing to send you a big hug and a few words of reassurance.', role: 'trunk', label: '主句写信目的（含双宾语）' }
            ],
            trunkSummary: 'I am writing to send you a hug and reassurance',
            modifierSummary: '句首 Hearing that... 交代写信缘由，内部用 have been keeping you awake 精准传达持续焦虑感。',
            gaokaoGrammarPoint: '应用文开篇“Hearing/Learning that..., I am writing to...”分词共情高分句式。',
            miniDrill: {
              prompt: '为什么从句中用 have been keeping 而不是一般过去时？',
              answer: '现在完成进行时强调从近期模考开始一直持续到现在的失眠焦虑状态。',
              tip: '书信开篇交代对方“近来一直处于某种困扰”时用现在完成进行时极具共情温度。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'In your review, focus on sorting out recurring mistakes in a slim notebook rather than drowning yourself in endless new papers.',
            zh: '在复习时，不妨集中精力把反复出错的题型整理进一本薄错题本，而不必把自己淹没在没完没了的新卷子里。',
            segments: [
              { text: 'In your review,', role: 'modifier', label: '场景状语' },
              { text: 'focus on sorting out recurring mistakes in a slim notebook', role: 'trunk', label: '祈使句核心建议' },
              { text: 'rather than drowning yourself in endless new papers.', role: 'modifier', label: 'rather than 对比动名词（与 sorting 平行）' }
            ],
            trunkSummary: 'focus on sorting out recurring mistakes rather than drowning yourself',
            modifierSummary: 'rather than 连接两个动名词短语（sorting out 与 drowning），在对比中给出可落地复习方案。',
            gaokaoGrammarPoint: 'focus on doing... rather than doing... 平行动名词结构在建议信中的使用。',
            miniDrill: {
              prompt: '为什么 rather than 后面用 drowning 而不用 drown？',
              answer: 'drowning 与前面介词 on 的宾语 sorting out 构成平行对比，故同用动名词形式。',
              tip: '判断 rather than 后动词形式，务必回找前面与之对比的对应成分。'
            }
          }
        ],
        modelEssay: {
          en: `Dear Lin Tao,

Hearing that recent mock-exam ups and downs have been keeping you awake at night, I am writing to send you a big hug and a few words of reassurance. First of all, please know that feeling nervous before a milestone exam is completely natural, and one single score can never define your months of quiet effort.

Whenever worry builds up, try stepping away from the desk for a brisk fifteen-minute walk or taking slow, steady breaths to regain inner clarity. In your review, focus on sorting out recurring mistakes in a slim notebook rather than drowning yourself in endless new papers. Getting to bed on time will also sharpen your memory far better than midnight cramming.

Remember that the whole family is cheering quietly behind you, and I truly believe your calm persistence will carry you smoothly through exam day.

Yours,
Li Hua`,
          zh: `亲爱的林涛：

得知近期模考成绩起伏让你夜不能寐，我写信是想给你一个大大的拥抱和几句宽慰。首先，请相信在重要考试前感到紧张完全正常，一次分数绝不能定义你数月以来的默默付出。

每当焦虑累积时，不妨离开书桌快走十五分钟，或做几组缓慢平稳的深呼吸，重新找回内心的清醒。在复习时，不妨集中精力把反复出错的题型整理进一本薄错题本，而不必把自己淹没在没完没了的新卷子里。按时上床休息也远比熬夜突击更能让你的记忆保持敏锐。

请记住，全家人都在你身后默默为你加油，我由衷相信你沉稳的坚持必将带你从容度过考试日。

你的表姐/表哥，
李华`
        },
        writingAnalysis: {
          promptBreakdown: '本篇为亲情鼓励类私人邮件（应用文写作）。核心交际对象为因模考波动焦虑失眠的表弟林涛，须涵盖三大要点：①表达理解与情感共情（正常化考前紧张，否定单次成绩定义）；②给出1–2条具体可执行建议（快走/呼吸减压+聚焦错题复盘与规律作息）；③表达家人支持与美好祝愿。语气需真诚温和、避免空洞说教。',
          structurePlan: [
            '第一段（共情破冰）：点明获悉近况 + 肯定“考前紧张很自然”，消除内疚与孤立感。',
            '第二段（具体策略）：动静结合减压（15分钟快走/深呼吸）+ 精准复盘（整理薄错题本而非题海战术+保证睡眠）。',
            '第三段（亲情托底）：传递全家默默支持 + 肯定坚持终有收获，给予暖心祝福。'
          ],
          scoringPoints: [
            '恰当使用 ups and downs, words of reassurance, regain inner clarity 等地道情意表达。',
            '第二段用 Whenever... 状语从句与 rather than 平行结构提出落地建议，逻辑紧凑。',
            '字数控制在 100 词左右（符合80词左右要求，信息饱满且无冗余套话）。'
          ],
          modelEssay: {
            en: `Dear Lin Tao,

Hearing that recent mock-exam ups and downs have been keeping you awake at night, I am writing to send you a big hug and a few words of reassurance. First of all, please know that feeling nervous before a milestone exam is completely natural, and one single score can never define your months of quiet effort.

Whenever worry builds up, try stepping away from the desk for a brisk fifteen-minute walk or taking slow, steady breaths to regain inner clarity. In your review, focus on sorting out recurring mistakes in a slim notebook rather than drowning yourself in endless new papers. Getting to bed on time will also sharpen your memory far better than midnight cramming.

Remember that the whole family is cheering quietly behind you, and I truly believe your calm persistence will carry you smoothly through exam day.

Yours,
Li Hua`,
            zh: `亲爱的林涛：

得知近期模考成绩起伏让你夜不能寐，我写信是想给你一个大大的拥抱和几句宽慰。首先，请相信在重要考试前感到紧张完全正常，一次分数绝不能定义你数月以来的默默付出。

每当焦虑累积时，不妨离开书桌快走十五分钟，或做几组缓慢平稳的深呼吸，重新找回内心的清醒。在复习时，不妨集中精力把反复出错的题型整理进一本薄错题本，而不必把自己淹没在没完没了的新卷子里。按时上床休息也远比熬夜突击更能让你的记忆保持敏锐。

请记住，全家人都在你身后默默为你加油，我由衷相信你沉稳的坚持必将带你从容度过考试日。

你的表姐/表哥，
李华`
          }
        },
        templateFramework: [
          {
            section: '第一段：共情接纳与写信缘由',
            zhTip: '用“得知近况+温暖慰藉+正常化焦虑”快速卸下对方心理防备。',
            patterns: [
              'Hearing that ..., I am writing to send you a few words of reassurance.',
              'Please know that feeling anxious before a milestone exam is completely natural, and ... can never define your quiet effort.'
            ]
          },
          {
            section: '第二段：可落地的减压与复习微调',
            zhTip: '情绪减压与备考聚焦各一条，使用对比句式增强说服力。',
            patterns: [
              'Whenever worry builds up, try ... to pause, breathe, and regain inner clarity.',
              'Focus on ... rather than drowning yourself in ...'
            ]
          },
          {
            section: '第三段：家人支持与信心收尾',
            zhTip: '用“全家默默撑腰+相信坚持”让收尾温暖有力。',
            patterns: [
              'Remember that the whole family is cheering behind you, and I truly believe your calm persistence will carry you through.'
            ]
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 亲情鼓励写译迁移 1',
            source: '暂时的分数波动绝不能抹杀你数月以来踏实的努力。',
            reference: 'Temporary score fluctuations can never erase your steady efforts over the past months.',
            keyPoints: [
              { label: 'score fluctuations', patterns: ['fluctuations'] }
            ]
          },
          {
            directionLabel: '汉译英 · 亲情鼓励写译迁移 2',
            source: '试着设身处地为自己减压，保持平稳呼吸并重拾内心清醒。',
            reference: 'Try easing pressure on yourself by pausing to breathe steadily and regaining inner clarity.',
            keyPoints: [
              { label: 'regaining inner clarity', patterns: ['clarity'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 13 - Continuation Writing (rural_revitalization)
      // =========================================================
      {
        q_id: 'qb_en_hb_s13_09',
        sectionKey: 'continuation_writing',
        topicKey: 'rural_revitalization',
        title: 'An Unexpected Mudslide Blocking the Mountain Peach Harvest Truck',
        stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。
At 5:30 a.m., pale mist still hung over White Rock Village as seventeen-year-old Xiaoyu and his grandfather carefully stacked the eightieth wooden crate of honey peaches inside their neighbor's small refrigerated truck. All summer, the orchard cooperative had tended the hillside trees against late frost and summer insects, hoping this morning's first delivery would fulfill a new contract with the county fresh-food hub.

"We'll reach the highway before seven," the driver, Uncle Ma, called out, wiping rainwater from the side mirror. Heavy overnight downpours had turned the creek loud and brown, yet the sky was finally clearing. Xiaoyu climbed into the passenger seat beside Grandpa Liang, holding a thermos of hot ginger tea and the stamped shipping receipt. If the fruit arrived at the cold-chain warehouse before 10:00 a.m., every family in the valley would receive their harvest payment by Friday.

Ten minutes down the winding mountain road, Uncle Ma suddenly slammed on the brakes. Around a sharp hairpin bend, a wet ridge of red clay, snapped pine branches, and boulders nearly two meters high lay sprawled across the single-lane asphalt. The mudslide had cut the road completely off.

Uncle Ma stepped out, shone his flashlight across the slippery pile, and sighed heavily. Even with road crews notified, heavy machinery from town would take at least three hours to reach the bend—far too late for the delicate peaches waiting in the back, and too heavy for one truck to push through. Looking at Grandpa Liang's weather-lined face tightening with worry, Xiaoyu felt his heart sink. Then his eyes caught the village emergency loudspeaker pole fifty meters back up the slope, and a sudden idea flashed through his mind.

"Grandpa, wait here—don't unload yet!" Xiaoyu shouted, sprinting back up the wet slope toward the village office.

注意：
1. 续写词数应为 150 左右；
2. 请按如下格式在答题卡的相应位置作答。
Paragraph 1:
Hearing Xiaoyu's urgent call over the village loudspeaker, dozens of neighbors rushed up the slope with tools in hand.
_____________________________________________________________________________________
Paragraph 2:
Just as the last basket was carried across the cleared bend, the refrigerated truck's engine roared back to life.
_____________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'All summer, the orchard cooperative had tended the hillside trees against late frost and summer insects, hoping this morning’s first delivery would fulfill a new contract with the county fresh-food hub.',
            zh: '整个夏天，果园合作社悉心照料山坡桃树抵御晚霜与夏虫，盼望今早的首批配送能顺利履约县级生鲜集散中心的新订单。',
            highlightWords: ['cooperative', 'delivery', 'fulfill']
          },
          {
            id: 's_2',
            en: 'Around a sharp hairpin bend, a wet ridge of red clay, snapped pine branches, and boulders nearly two meters high lay sprawled across the single-lane asphalt.',
            zh: '在一处急发卡弯道旁，一道湿滑的红泥土埂、折断的松枝和近两米高的巨石横卧在单车道柏油路面上。',
            highlightWords: ['hairpin', 'boulder', 'sprawl']
          },
          {
            id: 's_3',
            en: 'Looking at Grandpa Liang’s weather-lined face tightening with worry, Xiaoyu felt his heart sink.',
            zh: '看着梁爷爷饱经风霜的脸因焦急而紧绷，小宇的心猛地一沉。',
            highlightWords: ['weather-lined', 'tighten', 'sink']
          },
          {
            id: 's_4',
            en: 'Within twenty minutes, half the group was clearing a narrow footpath along the outer rock edge while older aunties formed a steady human chain to pass each peach crate carefully over the mud.',
            zh: '不到二十分钟，一半人沿着外侧岩边清理出一条窄道，几位大婶则迅速排成一条稳稳的人力传送链，把一箱箱水蜜桃小心接力渡过泥堆。',
            highlightWords: ['footpath', 'human chain', 'crate']
          },
          {
            id: 's_5',
            en: 'Mud splattered across rolled-up trousers and raincoats, yet nobody paused to complain as baskets moved smoothly from calloused hand to hand.',
            zh: '泥浆溅满了卷起的裤脚与雨衣，却没有一个人停下来抱怨，一筐筐桃子在一双双长满老茧的手间顺畅传递。',
            highlightWords: ['splatter', 'calloused', 'smoothly']
          },
          {
            id: 's_6',
            en: 'When the county hub’s green transport van arrived from the far side right on schedule, the villagers’ tired faces broke into proud, sunlit smiles.',
            zh: '当县集散中心的绿色转运车准时从山弯另一侧驶来时，乡亲们疲惫的脸上绽放出自豪而灿烂的笑容。',
            highlightWords: ['schedule', 'sunlit', 'proud']
          }
        ],
        vocabNetwork: [
          {
            word: 'fulfill',
            phonetic: '/fʊlˈfɪl/',
            textbookRef: '人教版必修三 Unit 2 P16',
            polysemyAndPos: 'v. 履行（合同/承诺），实现（梦想）',
            wordFamily: 'fulfillment n. 履行，满足感；fulfilling adj. 充实的',
            confusable: { pairs: 'fulfill vs. refill', mnemonic: 'ful-fill（彻底填满兑现）→履行/实现；re-fill（再次装满）→续杯/补水。' },
            synonyms: 'honor, complete, accomplish',
            antonyms: 'breach, fail, abandon',
            collocations: 'fulfill a contract / fulfill a promise'
          },
          {
            word: 'sprawl',
            phonetic: '/sprɔːl/',
            textbookRef: '人教版选择性必修四 Unit 2 P16',
            polysemyAndPos: 'v. 杂乱横卧，蔓延铺开',
            wordFamily: 'sprawling adj.  sprawling across 横跨蔓延的',
            confusable: { pairs: 'sprawl vs. crawl', mnemonic: 'sprawl 肢体或泥石“大片摊开”；crawl 贴地“缓慢爬行”。' },
            synonyms: 'stretch, spread, scatter',
            antonyms: 'pile neatly, cluster',
            collocations: 'lie sprawled across the road / urban sprawl'
          },
          {
            word: 'delicate',
            phonetic: '/ˈdelɪkət/',
            textbookRef: '人教版选择性必修一 Unit 1 P4',
            polysemyAndPos: 'adj. 娇嫩易损的（果蔬），精致微妙的',
            wordFamily: 'delicately adv. 小心地；delicacy n. 美味佳肴/脆弱',
            confusable: { pairs: 'delicate vs. dedicated', mnemonic: 'delicate 像脆弱花朵或水蜜桃→娇嫩；dedicated→全心奉献的。' },
            synonyms: 'fragile, tender, perishable',
            antonyms: 'sturdy, durable, rugged',
            collocations: 'delicate peaches / delicate balance'
          },
          {
            word: 'urgent',
            phonetic: '/ˈɜːdʒənt/',
            textbookRef: '人教版必修二 Unit 4 P42',
            polysemyAndPos: 'adj. 紧急的，十万火急的',
            wordFamily: 'urgency n. 紧迫性；urgently adv. 紧急地',
            confusable: { pairs: 'urgent vs. current', mnemonic: 'urg-（催促迫近）→紧急的；curr-（流淌当下）→当前的。' },
            synonyms: 'pressing, critical, immediate',
            antonyms: 'trivial, leisurely, optional',
            collocations: 'urgent call / urgent need'
          },
          {
            word: 'splatter',
            phonetic: '/ˈsplætə(r)/',
            textbookRef: '人教版选择性必修三 Unit 1 P8',
            polysemyAndPos: 'v. 溅满，飞溅（泥水/颜料）；n. 溅点',
            wordFamily: 'splash v. 泼溅',
            confusable: { pairs: 'splatter vs. scatter', mnemonic: 'splatter 带泥水湿黏“飞溅”；scatter 干爽物品“四散撒落”。' },
            synonyms: 'splash, spray, speck',
            antonyms: 'rinse clean, wipe',
            collocations: 'splatter across trousers / mud-splattered boots'
          },
          {
            word: 'calloused',
            phonetic: '/ˈkæləst/',
            textbookRef: '人教版选择性必修一 Unit 5 P52',
            polysemyAndPos: 'adj. 长满老茧的（记叙续写人物手部细节高频词）',
            wordFamily: 'callous n. 硬茧；adj. 麻木无情的（拼写常作 callous）',
            confusable: { pairs: 'calloused vs. bruised', mnemonic: 'calloused 形容长年劳作留下的“厚茧”；bruised 表摔碰后的“淤青”。' },
            synonyms: 'hardened, rough, weathered',
            antonyms: 'smooth, delicate',
            collocations: 'calloused hands / weather-lined face'
          },
          {
            word: 'unload',
            phonetic: '/ˌʌnˈləʊd/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'v. 卸下（货物），倾吐（心事）',
            wordFamily: 'load v. 装载 n. 负荷；overload v. 超载',
            confusable: { pairs: 'unload vs. upload', mnemonic: 'un-load 把货从车上“卸下”；up-load 把文件“上传”网络。' },
            synonyms: 'empty, transfer, unpack',
            antonyms: 'load, pack',
            collocations: 'unload crates / unload the truck'
          },
          {
            word: 'prosperity',
            phonetic: '/prɒˈsperəti/',
            textbookRef: '人教版选择性必修二 Unit 4 P40',
            polysemyAndPos: 'n. 繁荣兴旺，富足',
            wordFamily: 'prosper v. 兴旺；prosperous adj. 繁荣的',
            confusable: { pairs: 'prosperity vs. property', mnemonic: 'pro-sper（希望向前生发）→繁荣；property→财产/房产。' },
            synonyms: 'thriving, abundance, success',
            antonyms: 'poverty, hardship, decline',
            collocations: 'shared prosperity / rural prosperity'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'All summer, the orchard cooperative had tended the hillside trees against late frost and summer insects, hoping this morning’s first delivery would fulfill a new contract with the county fresh-food hub.',
            zh: '整个夏天，果园合作社悉心照料山坡桃树抵御晚霜与夏虫，盼望今早的首批配送能顺利履约县级生鲜集散中心的新订单。',
            segments: [
              { text: 'All summer,', role: 'modifier', label: '时间跨度状语' },
              { text: 'the orchard cooperative had tended the hillside trees against late frost and summer insects,', role: 'trunk', label: '过去完成时主句核心' },
              { text: 'hoping this morning’s first delivery would fulfill a new contract with the county fresh-food hub.', role: 'modifier', label: '现在分词作伴随状语（含宾语从句）' }
            ],
            trunkSummary: 'the orchard cooperative had tended the hillside trees',
            modifierSummary: '主句用过去完成时铺垫“发车前整个夏天的心血”，句尾 hoping 分词点出订单压力，为下文冲突蓄势。',
            gaokaoGrammarPoint: '过去完成时（had tended）与现在分词作伴随期待状语（hoping... would...）的叙事铺垫。',
            miniDrill: {
              prompt: '为什么这里用 had tended 而不是一般过去时 tended？',
              answer: '“整个夏天照料果树”发生在清晨装车（过去时间点）之前，属于“过去的过去”。',
              tip: '读后续写开篇背景交代先于主线早晨事件的劳作时，多用过去完成时。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Looking at Grandpa Liang’s weather-lined face tightening with worry, Xiaoyu felt his heart sink.',
            zh: '看着梁爷爷饱经风霜的脸因焦急而紧绷，小宇的心猛地一沉。',
            segments: [
              { text: 'Looking at Grandpa Liang’s weather-lined face tightening with worry,', role: 'modifier', label: '现在分词作时间/伴随状语（含复合宾语 tightening）' },
              { text: 'Xiaoyu felt his heart sink.', role: 'trunk', label: '主句（感官动词 feel+宾语+省to不定式）' }
            ],
            trunkSummary: 'Xiaoyu felt his heart sink',
            modifierSummary: 'tightening 作 face 的后置定语/宾补展现神态，feel one’s heart sink 为续写情绪骤降黄金短句。',
            gaokaoGrammarPoint: 'feel + 宾语 + 动词原形（sink）与复合形容词（weather-lined）的人物神态细节描写。',
            miniDrill: {
              prompt: '为什么 felt his heart 后用原形 sink 而不用 sinking 或 to sink？',
              answer: 'feel 为感官动词，表示感受“心往下一沉”的完整瞬间动作，宾补用不带 to 的不定式 sink。',
              tip: '情绪动词表达常用 fixed idioms：felt her throat tighten / felt his heart sink。'
            }
          }
        ],
        modelEssay: {
          en: `Hearing Xiaoyu's urgent call over the village loudspeaker, dozens of neighbors rushed up the slope with tools in hand. Some carried wide iron shovels and bamboo poles, while younger villagers hurried down on tricycles with flat wooden boards. Seeing the mountain of red clay blocking the bend, nobody wasted a word. Within twenty minutes, half the group cleared a safe footpath along the outer rock edge while older aunties formed a steady human chain to pass each peach crate carefully over the mud. Mud splattered across rolled-up trousers and raincoats, yet nobody paused to complain as baskets moved smoothly from calloused hand to hand. Meanwhile, Xiaoyu phoned the county hub to send an empty relief van to meet them from the clear far side of the bend.

Just as the last basket was carried across the cleared bend, the refrigerated truck's engine roared back to life. Uncle Ma had stayed behind to back the truck safely off the slick mud while county road crew lights finally flashed up from the town side, confirming that the green relief van had arrived on schedule. Working together, the villagers transferred all eighty crates into the waiting van in minutes, keeping every honey peach cool and unbruised. As the van rolled down toward the highway well before ten, Grandpa Liang gripped Xiaoyu's mud-streaked shoulder, eyes glistening. Looking around at the cheering neighbors wiping rain from their brows, Xiaoyu realized that no landslide could ever block a village united in heart.`,
          zh: `听到村广播里小宇紧急的呼喊，几十位乡亲手持工具纷纷冲上坡来。有的扛着宽铁锹和竹竿，年轻些的村民则骑着三轮车匆忙运来平木板。看到堵在弯道前的那堆红泥土埂，没有一个人多说一句废话。不到二十分钟，一半人沿着外侧岩边清出一条安全便道，几位大婶则迅速排成一条稳稳的人力传送链，把一箱箱水蜜桃小心接力渡过泥堆。泥浆溅满了卷起的裤脚与雨衣，却没有一个人停下来抱怨，一筐筐桃子在一双双长满老茧的手间顺畅传递。与此同时，小宇打电话联系县集散中心，派出一辆空冷藏接驳车从弯道另一侧无阻路段赶来接应。

就在最后一筐桃子被抬过清理好的弯道时，冷藏卡车的引擎重新轰鸣起来。马大伯留在后面稳稳把车从湿滑泥泞处倒回安全路段，而镇上的县级抢险车灯也终于在坡下闪烁，印证那辆绿色接驳车已准时到位。乡亲们齐心协力，几分钟内便将全部八十箱桃子转运进接驳车，让每一颗水蜜桃都保持冰爽完好。眼看接驳车远在十点前就顺利驶向高速路口，梁爷爷紧紧握住小宇沾满泥点的肩膀，眼眶闪动泪光。环顾着抹去额头雨水的欢呼乡亲们，小宇忽然明白：只要全村人心往一处聚，再大的滑坡也挡不住大家的丰收路。`
        },
        writingAnalysis: {
          promptBreakdown: '本篇为“乡村振兴与邻里同心”读后续写。原文核心危机：凌晨5点半装好80箱娇嫩水蜜桃，却遇夜间暴雨引发的泥石流堵死单车道；抢险机械需3小时后才到，赶不上10点冷链截单。小宇冲回村广播站求援。续写须紧扣两段开头语完成“人海接力渡果+县镇接驳救援”闭环：第一段写乡亲带工具赶来、分工清便道+人力传送链渡桃+同步呼叫山弯外接驳车；第二段写卡车安全倒退腾路、接驳车到位准时转运、赶在10点前履约并升华“众志成城助力乡村丰收”。',
          continuationLogic: {
            conflict: '时间紧迫（10点前须抵冷链库，抢险机械3小时才到）与物理阻隔（两米高红泥巨石堵路、桃子娇嫩易损）。',
            para1Lead: 'Hearing Xiaoyu’s urgent call over the village loudspeaker, dozens of neighbors rushed up the slope with tools in hand. → 承接思路：描写乡亲们携带铁锹/木板/三轮车赶到，迅速分工（青年清外侧窄道、大婶建人力传送链呵护桃箱过泥堆）+ 小宇机智联络县集散中心派空车在弯道另一头接驳。',
            para2Lead: 'Just as the last basket was carried across the cleared bend, the refrigerated truck’s engine roared back to life. → 承接思路：写马大伯将原车稳妥倒出泥洼避险，接驳绿车按时出现在对岸（道路清障灯同时靠近），众人合装80箱水蜜桃准时发车，梁爷爷感动欣慰，点明“齐心协力越过难关”主题。',
            emotionArc: '绝望焦灼（heart sink / weather-lined face tightening）→ 迅速果断（urgent call / human chain）→ 感动振奋（eyes glistening / united in heart）。',
            themeSublimation: '紧扣农村集体互助精神（no landslide could ever block a village united in heart）与乡村振兴产业履约守护。'
          },
          modelEssay: {
            en: `Hearing Xiaoyu's urgent call over the village loudspeaker, dozens of neighbors rushed up the slope with tools in hand. Some carried wide iron shovels and bamboo poles, while younger villagers hurried down on tricycles with flat wooden boards. Seeing the mountain of red clay blocking the bend, nobody wasted a word. Within twenty minutes, half the group cleared a safe footpath along the outer rock edge while older aunties formed a steady human chain to pass each peach crate carefully over the mud. Mud splattered across rolled-up trousers and raincoats, yet nobody paused to complain as baskets moved smoothly from calloused hand to hand. Meanwhile, Xiaoyu phoned the county hub to send an empty relief van to meet them from the clear far side of the bend.

Just as the last basket was carried across the cleared bend, the refrigerated truck's engine roared back to life. Uncle Ma had stayed behind to back the truck safely off the slick mud while county road crew lights finally flashed up from the town side, confirming that the green relief van had arrived on schedule. Working together, the villagers transferred all eighty crates into the waiting van in minutes, keeping every honey peach cool and unbruised. As the van rolled down toward the highway well before ten, Grandpa Liang gripped Xiaoyu's mud-streaked shoulder, eyes glistening. Looking around at the cheering neighbors wiping rain from their brows, Xiaoyu realized that no landslide could ever block a village united in heart.`,
            zh: `听到村广播里小宇紧急的呼喊，几十位乡亲手持工具纷纷冲上坡来。有的扛着宽铁锹和竹竿，年轻些的村民则骑着三轮车匆忙运来平木板。看到堵在弯道前的那堆红泥土埂，没有一个人多说一句废话。不到二十分钟，一半人沿着外侧岩边清出一条安全便道，几位大婶则迅速排成一条稳稳的人力传送链，把一箱箱水蜜桃小心接力渡过泥堆。泥浆溅满了卷起的裤脚与雨衣，却没有一个人停下来抱怨，一筐筐桃子在一双双长满老茧的手间顺畅传递。与此同时，小宇打电话联系县集散中心，派出一辆空冷藏接驳车从弯道另一侧无阻路段赶来接应。

就在最后一筐桃子被抬过清理好的弯道时，冷藏卡车的引擎重新轰鸣起来。马大伯留在后面稳稳把车从湿滑泥泞处倒回安全路段，而镇上的县级抢险车灯也终于在坡下闪烁，印证那辆绿色接驳车已准时到位。乡亲们齐心协力，几分钟内便将全部八十箱桃子转运进接驳车，让每一颗水蜜桃都保持冰爽完好。眼看接驳车远在十点前就顺利驶向高速路口，梁爷爷紧紧握住小宇沾满泥点的肩膀，眼眶闪动泪光。环顾着抹去额头雨水的欢呼乡亲们，小宇忽然明白：只要全村人心往一处聚，再大的滑坡也挡不住大家的丰收路。`
          }
        },
        templateFramework: [
          {
            section: '第一段：群体救援动作链与外部联动',
            zhTip: '突出“多人并行分工 + 细腻动作描写（splatter / calloused hand to hand）+ 通讯联络接驳”，避免硬搬两米巨石失真。',
            patterns: [
              'Within minutes, half the group ... while ... formed a steady human chain to pass ... carefully over ...',
              'Mud splattered across ..., yet nobody paused to complain as ... moved from hand to hand.'
            ]
          },
          {
            section: '第二段：精准交接闭环与亲情乡情升华',
            zhTip: '解释卡车发动机响起的合理动作（倒车退让/接驳对位），最后以神态特写收尾升华。',
            patterns: [
              'Working together, they transferred ... in minutes, keeping every ... cool and unbruised.',
              'Gripping ..., Grandpa’s eyes glistened as he realized no obstacle could block a community united in heart.'
            ]
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 乡村互助续写迁移 1',
            source: '将智慧冷链物流与乡土情谊结合起来，守护了全村的夏日丰收。',
            reference: 'Combining smart cold-chain logistics with hometown warmth safeguarded the whole village’s summer harvest.',
            keyPoints: [
              { label: 'smart logistics', patterns: ['logistics'] }
            ]
          },
          {
            directionLabel: '汉译英 · 乡村互助续写迁移 2',
            source: '听到广播里的紧急呼喊，邻居们纷纷拿起铁锹沿湿滑山坡赶来。',
            reference: 'Hearing the urgent call over the loudspeaker, neighbors grabbed shovels and hurried along the slippery slope.',
            keyPoints: [
              { label: 'slippery slope', patterns: ['slippery'] }
            ]
          }
        ]
      }
    ]
  },
  {
    paper_year: '2026',
    paper_region: '湖北新高考冲刺预测卷（二）',
    source_file_name: '2026年湖北新高考冲刺预测卷（二）英语精编解析卷.docx',
    passages: [
      // =========================================================
      // Set 14 - Reading A (psychology_mindset)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_01',
        sectionKey: 'reading_a',
        topicKey: 'psychology_mindset',
        title: 'Campus Peer-Listening Clubs & Quiet Reading Corners',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Campus Peer-Listening Clubs & Quiet Reading Corners
Tight exam calendars and constant group-chat notifications can leave senior high students feeling mentally stretched. To help classmates pause, decompress, and regulate everyday stress without stigma, four student-run wellness spaces have opened across our campus this term. All sessions are free and require no long-term commitment.

Bench Talks (South Courtyard Garden)
Open Monday to Thursday from 12:40 p.m. to 1:20 p.m., Bench Talks pairs visiting students with senior volunteers trained in active listening by our school counselor. Volunteers do not lecture or hand out unsolicited advice; instead, they sit beside you under the camphor trees and let you talk through a rough week at your own pace. Strict confidentiality rules apply to every conversation.

Paper & Tea Corner (Library Third-Floor Alcove)
Phones and laptops stay inside lockers at the entrance of this sunlit wooden nook. Stocked with herbal chrysanthemum tea, poetry collections, and sketch pads, the corner plays soft rain sounds through low-volume speakers. Students who simply wish to sit in comfortable silence for twenty minutes between classes can drop in anytime between 9:00 a.m. and 5:30 p.m.

Walk-and-Unwind Guild (West Track)
Not everyone relaxes best indoors. Every Wednesday and Friday after the final bell, student captains lead a 25-minute brisk walk around the outer track. No race timers or step counters are allowed. Halfway through, participants pair up briefly to share one small thing that went well that day—a practice shown to shift attention away from self-criticism.

Exam-Season Reset Studio (Room 204, Science Annex)
Designed especially for Grade 12 students facing monthly mock exams, this 30-minute workshop runs every Saturday morning at 9:30 a.m. Using guided box-breathing exercises and realistic two-hour study-block planners, mentors help attendees replace vague panic with calm, bite-sized goals. Registration closes Friday noon via the campus noticeboard QR code.

21. What is a key feature of Bench Talks?
A. Student volunteers offer detailed academic study plans.
B. Trained peers listen quietly without lecturing visitors.
C. Counselors record conversations for weekly school reports.
D. Participants must sign up three days in advance.

22. Which space requires students to store electronic devices outside before entering?
A. Bench Talks.
B. Paper & Tea Corner.
C. Walk-and-Unwind Guild.
D. Exam-Season Reset Studio.

23. When can Grade 12 students attend the Exam-Season Reset Studio?
A. Monday to Thursday at noon.
B. Anytime between 9:00 a.m. and 5:30 p.m.
C. Wednesday and Friday after the final bell.
D. Saturday morning at 9:30 a.m.`,
        sentences: [
          {
            id: 's_1',
            en: 'To help classmates pause, decompress, and regulate everyday stress without stigma, four student-run wellness spaces have opened across our campus this term.',
            zh: '为了帮助同学们暂停脚步、舒缓压力，并在不带心理负担的情况下调节日常情绪，本学期校园内开放了四个由学生运营的心理舒缓空间。',
            highlightWords: ['decompress', 'regulate', 'stigma']
          },
          {
            id: 's_2',
            en: 'Volunteers do not lecture or hand out unsolicited advice; instead, they sit beside you under the camphor trees and let you talk through a rough week at your own pace.',
            zh: '志愿者不会说教，也不会随意塞给别人未经请求的建议；相反，他们会陪你坐在樟树下，让你按自己的节奏把艰难的一周慢慢倾诉出来。',
            highlightWords: ['unsolicited', 'pace', 'lecture']
          },
          {
            id: 's_3',
            en: 'Phones and laptops stay inside lockers at the entrance of this sunlit wooden nook.',
            zh: '手机和笔记本电脑须存放在这个阳光充足的木质角落入口处的储物柜中。',
            highlightWords: ['locker', 'sunlit', 'nook']
          },
          {
            id: 's_4',
            en: 'Halfway through, participants pair up briefly to share one small thing that went well that day—a practice shown to shift attention away from self-criticism.',
            zh: '走完一半时，参与者会短暂结对分享当天一件顺利的小事——研究表明这种做法有助于把注意力从自我苛责中移开。',
            highlightWords: ['participant', 'shift', 'self-criticism']
          },
          {
            id: 's_5',
            en: 'Using guided box-breathing exercises and realistic two-hour study-block planners, mentors help attendees replace vague panic with calm, bite-sized goals.',
            zh: '借助引导式箱式呼吸练习和切实可行的两小时学习区块规划表，导师们帮助到场同学把模糊的恐慌转化为沉稳且易于完成的小目标。',
            highlightWords: ['realistic', 'panic', 'bite-sized']
          }
        ],
        vocabNetwork: [
          {
            word: 'decompress',
            phonetic: '/ˌdiːkəmˈpres/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'v. 减压放松；减压（潜水/舱压）',
            wordFamily: 'compress v. 压缩；decompression n. 减压',
            confusable: { pairs: 'decompress vs. depress', mnemonic: 'de-compress（把紧压感散开）→减压放松；de-press（往下压垮）→使抑郁消沉。' },
            synonyms: 'unwind, relax, ease up',
            antonyms: 'tense up, stress out',
            collocations: 'decompress after exams / pause and decompress'
          },
          {
            word: 'regulate',
            phonetic: '/ˈreɡjuleɪt/',
            textbookRef: '人教版选择性必修二 Unit 3 P28',
            polysemyAndPos: 'v. 调节（情绪/作息），监管',
            wordFamily: 'regulation n. 规则，调节；regular adj. 规律的',
            confusable: { pairs: 'regulate vs. navigate', mnemonic: 'regul-（规则标尺）→调节控制；navig-（船航行）→导航浏览。' },
            synonyms: 'manage, balance, adjust',
            antonyms: 'neglect, destabilize',
            collocations: 'regulate everyday stress / regulate emotions'
          },
          {
            word: 'stigma',
            phonetic: '/ˈstɪɡmə/',
            textbookRef: '人教版选择性必修三 Unit 2 P16',
            polysemyAndPos: 'n. 耻辱感，偏见标签（心理健康高频词）',
            wordFamily: 'stigmatize v. 给……贴污名标签',
            confusable: { pairs: 'stigma vs. signal', mnemonic: 'stigma 带 m（心理污名烙印）；signal 表“信号”。' },
            synonyms: 'shame, prejudice, social label',
            antonyms: 'acceptance, respect, openness',
            collocations: 'without stigma / break the stigma'
          },
          {
            word: 'unsolicited',
            phonetic: '/ˌʌnsəˈlɪsɪtɪd/',
            textbookRef: '人教版选择性必修四 Unit 1 P6',
            polysemyAndPos: 'adj. 未经请求的，主动强加的',
            wordFamily: 'solicit v. 恳求，征求',
            confusable: { pairs: 'unsolicited vs. unlimited', mnemonic: 'un-solicit-ed（没去索求却给的）→未经请求的；un-limit-ed→无限制的。' },
            synonyms: 'unasked, unwanted, uninvited',
            antonyms: 'requested, welcome, invited',
            collocations: 'unsolicited advice / unsolicited opinions'
          },
          {
            word: 'confidentiality',
            phonetic: '/ˌkɒnfɪˌdenʃiˈæləti/',
            textbookRef: '人教版选择性必修二 Unit 5 P54',
            polysemyAndPos: 'n. 保密性，严守秘密的原则',
            wordFamily: 'confidential adj. 机密的；confide v. 倾诉信赖',
            confusable: { pairs: 'confidential vs. confident', mnemonic: 'confidential 指信息“机密的”；confident 指人“自信的”。' },
            synonyms: 'privacy, secrecy, discretion',
            antonyms: 'disclosure, publicity',
            collocations: 'strict confidentiality / protect confidentiality'
          },
          {
            word: 'self-criticism',
            phonetic: '/ˌself ˈkrɪtɪsɪzəm/',
            textbookRef: '人教版选择性必修一 Unit 4 P42',
            polysemyAndPos: 'n. 自我批评，自我苛责',
            wordFamily: 'criticize v. 批评；critical adj. 批判性的，关键的',
            confusable: { pairs: 'criticism vs. crisis', mnemonic: 'criticism 对应“批评/评论”；crisis（复数 crises）对应“危机”。' },
            synonyms: 'self-blame, harsh judgment',
            antonyms: 'self-compassion, affirmation',
            collocations: 'shift away from self-criticism'
          },
          {
            word: 'vague',
            phonetic: '/veɪɡ/',
            textbookRef: '人教版选择性必修三 Unit 1 P4',
            polysemyAndPos: 'adj. 模糊不清的，笼统的（恐慌/记忆/计划）',
            wordFamily: 'vaguely adv. 含糊地；vagueness n. 模糊性',
            confusable: { pairs: 'vague vs. value', mnemonic: 'vague 含 g（像雾一样“模糊”）；value 对应“价值”。' },
            synonyms: 'unclear, indefinite, hazy',
            antonyms: 'specific, concrete, crystal-clear',
            collocations: 'vague panic / vague memory'
          },
          {
            word: 'mentor',
            phonetic: '/ˈmentɔː(r)/',
            textbookRef: '人教版选择性必修四 Unit 5 P50',
            polysemyAndPos: 'n. 导师，学长引路人；v. 指导',
            wordFamily: 'mentorship n. 导师指导制；mentee n. 受指导者',
            confusable: { pairs: 'mentor vs. monitor', mnemonic: 'mentor 是“经验引路人/导师”；monitor 是“班长/监测仪/监控”。' },
            synonyms: 'advisor, guide, coach',
            antonyms: 'novice, pupil',
            collocations: 'peer mentor / seek mentorship'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'To help classmates pause, decompress, and regulate everyday stress without stigma, four student-run wellness spaces have opened across our campus this term.',
            zh: '为了帮助同学们暂停脚步、舒缓压力，并在不带心理负担的情况下调节日常情绪，本学期校园内开放了四个由学生运营的心理舒缓空间。',
            segments: [
              { text: 'To help classmates pause, decompress, and regulate everyday stress without stigma,', role: 'modifier', label: '句首不定式作目的状语（含省to并列动词宾补）' },
              { text: 'four student-run wellness spaces have opened across our campus this term.', role: 'trunk', label: '现在完成时主句主干' }
            ],
            trunkSummary: 'four student-run wellness spaces have opened across our campus',
            modifierSummary: '句首目的状语用 help sb do1, do2, and do3 平行结构概括校园心理驿站三大功用。',
            gaokaoGrammarPoint: '不定式作目的状语、help + 宾语 + 并列省略to不定式与复合形容词 student-run。',
            miniDrill: {
              prompt: '找出句中作 help 宾语补足语的三个平行动词。',
              answer: 'pause, decompress, (and) regulate。',
              tip: 'help sb (to) do sth 后多个并列动词原形共享省略的 to。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Halfway through, participants pair up briefly to share one small thing that went well that day—a practice shown to shift attention away from self-criticism.',
            zh: '走完一半时，参与者会短暂结对分享当天一件顺利的小事——研究表明这种做法有助于把注意力从自我苛责中移开。',
            segments: [
              { text: 'Halfway through, participants pair up briefly to share one small thing', role: 'trunk', label: '主句（含目的不定式）' },
              { text: 'that went well that day', role: 'clause', label: 'that 引导定语从句修饰 thing' },
              { text: '—a practice shown to shift attention away from self-criticism.', role: 'modifier', label: '破折号同位语（含过去分词短语作后置定语）' }
            ],
            trunkSummary: 'participants pair up to share one small thing',
            modifierSummary: 'that 从句限定积极小事；破折号后 a practice shown to... 总结该微习惯的心理调节实效。',
            gaokaoGrammarPoint: '破折号同位语补充主句整件事及 be shown to do 缩略作后置定语。',
            miniDrill: {
              prompt: '破折号后的 shown 为什么用过去分词形式？',
              answer: 'a practice 与 show 为被动关系（被证明/研究表明……），相当于 that is shown to shift... 的定语从句简略式。',
              tip: '“名词 + shown/designed/expected + to do”是说明文极高频的简洁后置定语。'
            }
          }
        ],
        questions: [
          {
            qNo: '21',
            score: 2.5,
            typeTag: '细节理解·服务方式',
            stem: 'What is a key feature of Bench Talks?',
            options: [
              'A. Student volunteers offer detailed academic study plans.',
              'B. Trained peers listen quietly without lecturing visitors.',
              'C. Counselors record conversations for weekly school reports.',
              'D. Participants must sign up three days in advance.'
            ],
            answer: 'B',
            evidenceQuote: 'Bench Talks pairs visiting students with senior volunteers trained in active listening... Volunteers do not lecture or hand out unsolicited advice... Strict confidentiality rules apply...',
            paraphraseMap: 'trained in active listening... do not lecture → trained peers listen quietly without lecturing visitors',
            distractors: 'A学习规划属于 Reset Studio；C录音汇报与“Strict confidentiality rules”相反；D提前三天报名无依据。',
            analysis: 'Bench Talks 段落强调受训学长只专注倾听而不说教或强加建议，故选 B。'
          },
          {
            qNo: '22',
            score: 2.5,
            typeTag: '细节理解·规则对比',
            stem: 'Which space requires students to store electronic devices outside before entering?',
            options: [
              'A. Bench Talks.',
              'B. Paper & Tea Corner.',
              'C. Walk-and-Unwind Guild.',
              'D. Exam-Season Reset Studio.'
            ],
            answer: 'B',
            evidenceQuote: 'Paper & Tea Corner (Library Third-Floor Alcove): Phones and laptops stay inside lockers at the entrance of this sunlit wooden nook.',
            paraphraseMap: 'Phones and laptops stay inside lockers at the entrance → store electronic devices outside before entering',
            distractors: 'Walk-and-Unwind 禁止的是计步器和秒表；其余两项未要求门口寄存手机电脑。',
            analysis: 'Paper & Tea Corner 首句明确要求把手机和笔记本电脑留在入口储物柜里，故选 B。'
          },
          {
            qNo: '23',
            score: 2.5,
            typeTag: '细节理解·时间检索',
            stem: 'When can Grade 12 students attend the Exam-Season Reset Studio?',
            options: [
              'A. Monday to Thursday at noon.',
              'B. Anytime between 9:00 a.m. and 5:30 p.m.',
              'C. Wednesday and Friday after the final bell.',
              'D. Saturday morning at 9:30 a.m.'
            ],
            answer: 'D',
            evidenceQuote: 'Exam-Season Reset Studio... this 30-minute workshop runs every Saturday morning at 9:30 a.m.',
            paraphraseMap: 'every Saturday morning at 9:30 a.m. → Saturday morning at 9:30 a.m.',
            distractors: 'A为 Bench Talks 时间；B为 Paper & Tea Corner 时间；C为 Walk-and-Unwind 时间。',
            analysis: '末段直接写明该减压工作坊每周六上午9:30开展，故选 D。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 心理健康写译迁移 1',
            source: '借助简单的呼吸引导，学生可以把模糊焦虑转化为从容的行动计划。',
            reference: 'With simple guided breathing, students can turn vague anxiety into calm action plans.',
            keyPoints: [
              { label: 'vague anxiety', patterns: ['anxiety'] }
            ]
          },
          {
            directionLabel: '汉译英 · 心理健康写译迁移 2',
            source: '分享日常顺利的小事有助于培养抗压韧性与积极心态。',
            reference: 'Sharing small daily wins helps build emotional resilience and adopt a positive mindset.',
            keyPoints: [
              { label: 'emotional resilience', patterns: ['resilience'] },
              { label: 'positive mindset', patterns: ['mindset'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Reading B (history_archaeology)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_02',
        sectionKey: 'reading_b',
        topicKey: 'history_archaeology',
        title: 'Two Students Identifying Lost Song-Dynasty Coins in River Silt',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Two Students Identifying Lost Song-Dynasty Coins in River Silt
When heavy July rains receded along the Han River tributary near Jingzhou, volunteers from No. 3 High School's Heritage Club signed up for a Saturday shoreline cleanup. Seventeen-year-old Tang Yue and her classmate Zhou Ming expected plastic bottles and driftwood tangled in reeds. Instead, while prying a waterlogged bamboo basket out of collapsed bank clay, Tang noticed four round, green-crusted bronze discs wedged tightly in the grey silt.

"Hold on—don't scrape them!" Zhou Ming called out before Tang could rub the mud off with her glove. Both teens remembered their history teacher's strict rule from an autumn museum workshop: scrubbing natural mineral crust off buried metal destroys microscopic textile fibers and soil clues that experts use to date an artifact.

Kneeling on the damp stones, the pair carefully photographed the exact bank layer, marked the GPS pin on Zhou's phone, and wrapped the four coins—still coated in moist clay—inside a clean cotton handkerchief. Noticeably, a fifth small shard nearby showed faded ink marks on water-softened oak planking jutting from the mud. Instead of pulling the wood free, they flagged the spot with bright orange tape and contacted the municipal cultural relics station.

Three days later, curator Dr. He invited both students into the conservation lab. After gentle ultrasonic cleaning under a microscope, crisp square-holed calligraphy emerged across the copper surfaces. Two coins bore the title Xining Zhongbao (1068–1077) and another read Yuanfeng Tongbao (1078–1085), casting back to the Northern Song Dynasty. "Just as exciting," Dr. He told them, "the oak timber you left undisturbed appears to be part of a small riverside loading dock that never appeared on Qing-era county maps."

Because Tang and Zhou kept the find intact and documented its precise position, archaeologists mapped an ancient grain-and-silk transfer point along the old waterway. At Monday's school assembly, the museum presented the Heritage Club with a framed rubbing of the coins—proof that careful curiosity by young citizens can still rescue buried chapters of local history.

24. Why did Zhou Ming stop Tang Yue from rubbing the mud off the bronze discs?
A. He wanted to sell the untouched coins to collectors.
B. He feared sharp metal edges might tear her gloves.
C. He knew scraping the surface could erase valuable dating clues.
D. He thought the discs were modern bottle caps covered in paint.

25. What did the two students do with the water-softened oak planking they spotted?
A. They pulled it ashore to examine the faded ink marks.
B. They left it in place, marked the spot, and alerted heritage officials.
C. They washed it in the river before taking GPS measurements.
D. They carried it back to their school history classroom.

26. What did Dr. He discover after examining the students' findings?
A. The coins were counterfeit replicas made during the Qing Dynasty.
B. All four coins belonged to the same emperor's final year.
C. The find pointed to an unrecorded Northern Song riverside dock.
D. The river silt had destroyed every readable character on the copper.

27. What message does the author convey through the students' story?
A. River cleanups should only be led by professional archaeologists.
B. Respectful preservation by teenagers can uncover meaningful history.
C. Ancient waterways in Hubei carried more silk than grain.
D. Museum labs need faster ultrasonic machines for flood rescues.`,
        sentences: [
          {
            id: 's_1',
            en: 'Instead, while prying a waterlogged bamboo basket out of collapsed bank clay, Tang noticed four round, green-crusted bronze discs wedged tightly in the grey silt.',
            zh: '相反，在把一只浸满泥水的竹篮从塌陷的河岸黏土中撬出来时，唐悦注意到四枚圆形、覆着绿锈的铜片紧紧嵌在灰泥之中。',
            highlightWords: ['waterlogged', 'wedge', 'silt']
          },
          {
            id: 's_2',
            en: 'Both teens remembered their history teacher’s strict rule from an autumn museum workshop: scrubbing natural mineral crust off buried metal destroys microscopic textile fibers and soil clues that experts use to date an artifact.',
            zh: '两个少年都记得历史老师在秋季博物馆研学时定下的铁律：用力刷掉地下金属表面的天然矿化锈壳，会毁掉专家用来断代文物的微观织物纤维与泥土线索。',
            highlightWords: ['scrub', 'date', 'artifact']
          },
          {
            id: 's_3',
            en: 'Instead of pulling the wood free, they flagged the spot with bright orange tape and contacted the municipal cultural relics station.',
            zh: '他们没有硬把木板拽出来，而是用鲜橙色胶带标出位置，并联系了市文物保护站。',
            highlightWords: ['flag', 'municipal', 'relic']
          },
          {
            id: 's_4',
            en: 'After gentle ultrasonic cleaning under a microscope, crisp square-holed calligraphy emerged across the copper surfaces.',
            zh: '在显微镜下经过温和的超声波清理后，方孔铜钱表面浮现出清晰的书法铭文。',
            highlightWords: ['ultrasonic', 'crisp', 'emerge']
          },
          {
            id: 's_5',
            en: 'Because Tang and Zhou kept the find intact and documented its precise position, archaeologists mapped an ancient grain-and-silk transfer point along the old waterway.',
            zh: '正因为唐悦和周明保持了出土物原貌并记录了精确位置，考古人员得以沿古水道测绘出一处古代粮帛转运码头遗址。',
            highlightWords: ['intact', 'document', 'precise']
          }
        ],
        vocabNetwork: [
          {
            word: 'recede',
            phonetic: '/rɪˈsiːd/',
            textbookRef: '人教版必修一 Unit 4 P52',
            polysemyAndPos: 'v. 退去，消退（洪水/记忆/发际线）',
            wordFamily: 'recession n. 衰退，退回；receding adj. 逐渐消退的',
            confusable: { pairs: 'recede vs. proceed', mnemonic: 're-cede（往后退）→洪水退去；pro-ceed（往前走）→继续前进。' },
            synonyms: 'withdraw, ebb, subside',
            antonyms: 'surge, advance, rise',
            collocations: 'floodwaters recede / memories recede'
          },
          {
            word: 'artifact',
            phonetic: '/ˈɑːtɪfækt/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'n. 手工艺品，历史文物（美拼 artifact / 英拼 artefact）',
            wordFamily: 'artificial adj. 人造的；artisan n. 工匠',
            confusable: { pairs: 'artifact vs. architecture', mnemonic: 'arti-fact（人工做出来的物件）→文物；architecture→建筑。' },
            synonyms: 'relic, antiquity, historical object',
            antonyms: 'natural boulder, raw ore',
            collocations: 'date an artifact / fragile artifacts'
          },
          {
            word: 'date',
            phonetic: '/deɪt/',
            textbookRef: '人教版必修一 Unit 5 P62',
            polysemyAndPos: 'v. 测定……年代（熟词生义）；追溯至（date back to）',
            wordFamily: 'dating n. 断代测定；outdated adj. 过时的',
            confusable: { pairs: 'date back to vs. date from', mnemonic: '二者皆无被动语态，常作谓语或现在分词定语 dating back to...。' },
            synonyms: 'trace, determine the age of',
            antonyms: 'misdate, overlook',
            collocations: 'date an artifact / date back to the Song Dynasty'
          },
          {
            word: 'municipal',
            phonetic: '/mjuːˈnɪsɪpl/',
            textbookRef: '人教版选择性必修三 Unit 3 P30',
            polysemyAndPos: 'adj. 市政的，市级的',
            wordFamily: 'municipality n. 自治市，直辖市',
            confusable: { pairs: 'municipal vs. rural', mnemonic: 'municipal 指城市市政层面的；rural 指乡村田野的。' },
            synonyms: 'civic, city, metropolitan',
            antonyms: 'provincial, rural',
            collocations: 'municipal museum / municipal relics station'
          },
          {
            word: 'emerge',
            phonetic: '/ɪˈmɜːdʒ/',
            textbookRef: '人教版选择性必修三 Unit 1 P4',
            polysemyAndPos: 'v. 浮现，显现，显露出来',
            wordFamily: 'emergence n. 出现；emergent adj. 新兴的',
            confusable: { pairs: 'emerge vs. merge', mnemonic: 'e-merge（向外冒出来）→浮现；merge（融到一起）→合并。' },
            synonyms: 'appear, surface, reveal itself',
            antonyms: 'vanish, fade, submerge',
            collocations: 'emerge clearly / emerge from silt'
          },
          {
            word: 'intact',
            phonetic: '/ɪnˈtækt/',
            textbookRef: '人教版必修二 Unit 1 P8',
            polysemyAndPos: 'adj. 完好无损的，保持原状未动的',
            wordFamily: 'intactness n. 完整性',
            confusable: { pairs: 'intact vs. impact', mnemonic: 'in-tact（未被碰触破坏的）→完好无损；im-pact→撞击/影响。' },
            synonyms: 'undamaged, untouched, whole',
            antonyms: 'shattered, ruined, tampered with',
            collocations: 'keep the find intact / remain intact'
          },
          {
            word: 'document',
            phonetic: '/ˈdɒkjument/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'v. 详实记录，用文件/影像记载（熟词生义）；n. 文献',
            wordFamily: 'documentation n. 文献记录；documentary n. 纪录片',
            confusable: { pairs: 'document v. vs. ornament v.', mnemonic: 'document 作动词表“建档记录”；ornament 表“装饰”。' },
            synonyms: 'record, log, chronicle',
            antonyms: 'forget, erase',
            collocations: 'document precise position / document history'
          },
          {
            word: 'curator',
            phonetic: '/kjʊəˈreɪtə(r)/',
            textbookRef: '人教版选择性必修三 Unit 1 P6',
            polysemyAndPos: 'n. 博物馆馆长，策展人',
            wordFamily: 'curate v. 策划展览；curation n. 策展',
            confusable: { pairs: 'curator vs. creator', mnemonic: 'cur-ator（照管文物的人）→馆长；cre-ator（创造者）→创作者。' },
            synonyms: 'keeper, archivist, director',
            antonyms: 'visitor, spectator',
            collocations: 'museum curator / lead curator'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Both teens remembered their history teacher’s strict rule from an autumn museum workshop: scrubbing natural mineral crust off buried metal destroys microscopic textile fibers and soil clues that experts use to date an artifact.',
            zh: '两个少年都记得历史老师在秋季博物馆研学时定下的铁律：用力刷掉地下金属表面的天然矿化锈壳，会毁掉专家用来断代文物的微观织物纤维与泥土线索。',
            segments: [
              { text: 'Both teens remembered their history teacher’s strict rule from an autumn museum workshop:', role: 'trunk', label: '冒号前主句' },
              { text: 'scrubbing natural mineral crust off buried metal', role: 'trunk', label: '冒号后同位解释句的动名词主语' },
              { text: 'destroys microscopic textile fibers and soil clues', role: 'trunk', label: '谓语动词与并列宾语' },
              { text: 'that experts use to date an artifact.', role: 'clause', label: 'that 定语从句修饰 fibers and clues' }
            ],
            trunkSummary: 'scrubbing crust off metal destroys fibers and clues',
            modifierSummary: '冒号引出具体法则：动名词作主语（单数谓语 destroys），that 定语从句交待考古断代用途。',
            gaokaoGrammarPoint: '动名词短语作主语及定语从句中关系代词 that 指代复数宾语的用法。',
            miniDrill: {
              prompt: '为什么冒号后面用动词单数形式 destroys，而不是 destroy？',
              answer: '主语是动名词短语 scrubbing natural mineral crust off buried metal（单个行为概念），故谓语用单数 destroys。',
              tip: '找准真正发出 destroys 动作的动名词，勿被 crust 或 metal 混淆。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Because Tang and Zhou kept the find intact and documented its precise position, archaeologists mapped an ancient grain-and-silk transfer point along the old waterway.',
            zh: '正因为唐悦和周明保持了出土物原貌并记录了精确位置，考古人员得以沿古水道测绘出一处古代粮帛转运码头遗址。',
            segments: [
              { text: 'Because Tang and Zhou kept the find intact and documented its precise position,', role: 'clause', label: 'Because 原因状语从句（含 keep+宾语+形容词宾补）' },
              { text: 'archaeologists mapped an ancient grain-and-silk transfer point along the old waterway.', role: 'trunk', label: '主句核心主干' }
            ],
            trunkSummary: 'archaeologists mapped an ancient transfer point',
            modifierSummary: '从句展示现场文保两大专业操作（保持原状 intact + 精准定位），主句说明直接考古收益。',
            gaokaoGrammarPoint: 'keep + 宾语 + intact 形容词作宾补的精准文保表达。',
            miniDrill: {
              prompt: '指出 kept the find intact 中 intact 的语法成分。',
              answer: '形容词作宾语补足语，说明宾语 the find 保持的状态。',
              tip: 'keep / leave + 名词 + 形容词是高考高频宾补结构。'
            }
          }
        ],
        questions: [
          {
            qNo: '24',
            score: 2.5,
            typeTag: '细节理解·因果推理',
            stem: 'Why did Zhou Ming stop Tang Yue from rubbing the mud off the bronze discs?',
            options: [
              'A. He wanted to sell the untouched coins to collectors.',
              'B. He feared sharp metal edges might tear her gloves.',
              'C. He knew scraping the surface could erase valuable dating clues.',
              'D. He thought the discs were modern bottle caps covered in paint.'
            ],
            answer: 'C',
            evidenceQuote: 'scrubbing natural mineral crust off buried metal destroys microscopic textile fibers and soil clues that experts use to date an artifact.',
            paraphraseMap: 'destroys microscopic textile fibers and soil clues that experts use to date an artifact → erase valuable dating clues',
            distractors: 'A私卖、B割破手套、D现代瓶盖均与原文历史研学规则不符。',
            analysis: '第二段提到二人牢记老师提醒：擦拭锈壳会破坏专家用于文物断代的微观纤维和泥土线索，故选 C。'
          },
          {
            qNo: '25',
            score: 2.5,
            typeTag: '细节理解·人物举措',
            stem: 'What did the two students do with the water-softened oak planking they spotted?',
            options: [
              'A. They pulled it ashore to examine the faded ink marks.',
              'B. They left it in place, marked the spot, and alerted heritage officials.',
              'C. They washed it in the river before taking GPS measurements.',
              'D. They carried it back to their school history classroom.'
            ],
            answer: 'B',
            evidenceQuote: 'Instead of pulling the wood free, they flagged the spot with bright orange tape and contacted the municipal cultural relics station.',
            paraphraseMap: 'Instead of pulling the wood free... flagged the spot... contacted the municipal cultural relics station → left it in place, marked the spot, and alerted heritage officials',
            distractors: 'A硬拉上岸、C河水冲洗、D带回教室均与原文相反。',
            analysis: '第三段写到二人没有拽出泡软的橡木板，而是绑上橙色警示带并通知市文物保护站，故选 B。'
          },
          {
            qNo: '26',
            score: 2.5,
            typeTag: '细节理解·考古发现',
            stem: 'What did Dr. He discover after examining the students’ findings?',
            options: [
              'A. The coins were counterfeit replicas made during the Qing Dynasty.',
              'B. All four coins belonged to the same emperor’s final year.',
              'C. The find pointed to an unrecorded Northern Song riverside dock.',
              'D. The river silt had destroyed every readable character on the copper.'
            ],
            answer: 'C',
            evidenceQuote: 'casting back to the Northern Song Dynasty. "Just as exciting," Dr. He told them, "the oak timber you left undisturbed appears to be part of a small riverside loading dock that never appeared on Qing-era county maps."',
            paraphraseMap: 'Northern Song Dynasty... riverside loading dock that never appeared on... maps → unrecorded Northern Song riverside dock',
            distractors: 'A伪造品、B同年铸造（分别为熙宁、元丰两个年号）、D铭文被毁（实为清晰浮现）均误。',
            analysis: '第四段说明铜钱属于北宋，且原位保留的橡木构件揭示了一处清代县志地图未曾记载的古代水运码头，故选 C。'
          },
          {
            qNo: '27',
            score: 2.5,
            typeTag: '主旨意图·故事寓意',
            stem: 'What message does the author convey through the students’ story?',
            options: [
              'A. River cleanups should only be led by professional archaeologists.',
              'B. Respectful preservation by teenagers can uncover meaningful history.',
              'C. Ancient waterways in Hubei carried more silk than grain.',
              'D. Museum labs need faster ultrasonic machines for flood rescues.'
            ],
            answer: 'B',
            evidenceQuote: 'proof that careful curiosity by young citizens can still rescue buried chapters of local history.',
            paraphraseMap: 'careful curiosity by young citizens can still rescue buried chapters of local history → Respectful preservation by teenagers can uncover meaningful history',
            distractors: 'A禁止学生清理、C比较丝绸与粮食比重、D加速设备均非主旨。',
            analysis: '末句点明主旨：青年公民审慎的好奇心与规范保护意识能够挽救深埋的地方历史篇章，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 历史文保写译迁移 1',
            source: '发掘出的历史文物为数个世纪以来的文化交流提供了真实见证。',
            reference: 'The uncovered historical artifacts bear witness to centuries of cultural exchange.',
            keyPoints: [
              { label: 'bear witness to', patterns: ['witness', 'to'] }
            ]
          },
          {
            directionLabel: '汉译英 · 历史文保写译迁移 2',
            source: '保持遗址原状并记录精确坐标有助于科学家复原历史场景。',
            reference: 'Keeping the site intact and documenting exact coordinates helps scientists reconstruct historical scenes.',
            keyPoints: [
              { label: 'keep... intact', patterns: ['intact'] },
              { label: 'reconstruct', patterns: ['reconstruct'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Reading C (ecology_transport)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_03',
        sectionKey: 'reading_c',
        topicKey: 'ecology_transport',
        title: 'Mycelium-Grown Packaging Replacing Expanded Polystyrene Foam',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Mycelium-Grown Packaging Replacing Expanded Polystyrene Foam
Open almost any home appliance box today and you will lift out snow-white corners of expanded polystyrene foam (EPS). Though light and effective at cushioning shocks during long-distance shipping, petroleum-based EPS is notoriously costly to recycle. Because foam blocks are over 95 percent air, hauling them back to recycling centers wastes truck fuel, so most end up in landfills where they break into stubborn microplastics for centuries.

To curb this shipping waste, bio-material labs and parcel companies are turning to an unlikely builder: mushroom roots, scientifically known as mycelium. Unlike synthetic plastics molded under high heat, mycelium packaging is literally grown from agricultural leftovers—rice husks, crushed hemp stalks, and hardwood sawdust—that farmers would otherwise burn or discard.

Inside climate-controlled trays, sterilized crop husks are mixed with fungal spores and packed into custom molds shaped for fragile glassware or electronic speakers. Over five to seven days in darkness, hair-like mycelium threads weave densely around the plant fibers, binding the loose scraps into a firm, springy cushion. A brief bake in a low-temperature oven halts further growth, leaving a dry, odorless block tailored to the exact outline of the product.

Field tests show promising performance. Impact sensors dropped inside standard parcel cartons confirm that mycelium corners absorb vibration nearly as well as conventional foam while resisting slight sparks. Better still, once a customer unpacks a coffee maker or desktop lamp, the used block can be crumbled into a flowerbed or compost bin, where natural soil microbes degrade it completely within thirty to forty-five days.

Challenges remain before mushroom foam sweeps supermarket aisles. Because living growth cycles take nearly a week, factories require larger curing rooms than traditional plastic stampers that punch out foam in seconds. Untreated mycelium also softens if soaked in heavy rain during uncovered porch deliveries unless coated with thin plant-based wax. Even so, as several European electronics makers and Chinese e-commerce pilots scale regional farms beside parcel hubs, packaging grown from straw and fungi offers a rare win: turning farm waste into protective cushions that return cleanly to the earth.

28. Why does expanded polystyrene foam (EPS) rarely get recycled effectively?
A. Its white dye poisons standard recycling machines.
B. Its extreme lightness makes transporting bulky blocks wasteful.
C. It melts too quickly inside ordinary delivery trucks.
D. It dissolves into toxic liquid after contact with rainwater.

29. How are agricultural leftovers turned into protective cushions?
A. By melting rice husks together with recycled plastic bottles.
B. By letting fungal root threads bind crop fibers inside shaped molds.
C. By compressing wet sawdust under high factory heat for several hours.
D. By freezing mushroom caps until they harden into springy blocks.

30. What obstacle still slows the widespread adoption of mycelium packaging?
A. Soil microbes break it down within only two days in warehouses.
B. It emits a strong earthy smell inside electronics boxes.
C. Growing the blocks takes days and requires larger factory curing space.
D. Consumers refuse to unpack boxes filled with plant fibers.

31. What is the author's attitude toward mycelium-grown packaging?
A. Cautiously optimistic.
B. Completely doubtful.
C. Strongly critical.
D. Unconcerned and neutral.`,
        sentences: [
          {
            id: 's_1',
            en: 'Because foam blocks are over 95 percent air, hauling them back to recycling centers wastes truck fuel, so most end up in landfills where they break into stubborn microplastics for centuries.',
            zh: '由于泡沫块超过95%都是空气，把它们运回回收站极耗卡车燃油，因此大多数最终流入填埋场，在长达数百年的时间里碎裂成顽固的微塑料。',
            highlightWords: ['haul', 'landfill', 'microplastic']
          },
          {
            id: 's_2',
            en: 'Unlike synthetic plastics molded under high heat, mycelium packaging is literally grown from agricultural leftovers—rice husks, crushed hemp stalks, and hardwood sawdust—that farmers would otherwise burn or discard.',
            zh: '与在高温下压制成型的合成塑料不同，菌丝体包装真正“生长”自农业边角料——稻壳、粉碎的大麻秆和硬木锯末——否则农民只能将其焚烧或丢弃。',
            highlightWords: ['synthetic', 'mycelium', 'discard']
          },
          {
            id: 's_3',
            en: 'Over five to seven days in darkness, hair-like mycelium threads weave densely around the plant fibers, binding the loose scraps into a firm, springy cushion.',
            zh: '在黑暗环境中经过五到七天，发丝般细密的菌丝紧紧缠绕植物纤维，将松散碎料黏合为结实又有弹性的缓冲护角。',
            highlightWords: ['weave', 'bind', 'springy']
          },
          {
            id: 's_4',
            en: 'Better still, once a customer unpacks a coffee maker or desktop lamp, the used block can be crumbled into a flowerbed or compost bin, where natural soil microbes degrade it completely within thirty to forty-five days.',
            zh: '更棒的是，一旦顾客拆开咖啡机或台灯包装，用过的缓冲块可以掰碎放进花坛或堆肥桶，土壤里的天然微生物会在三十至四十五天内将其彻底降解。',
            highlightWords: ['crumble', 'microbe', 'degrade']
          },
          {
            id: 's_5',
            en: 'Untreated mycelium also softens if soaked in heavy rain during uncovered porch deliveries unless coated with thin plant-based wax.',
            zh: '未经处理的菌丝体在无遮挡门廊配送途中若被大雨淋透也会变软，除非表面涂有一层薄薄的植物蜡。',
            highlightWords: ['soak', 'coat', 'wax']
          }
        ],
        vocabNetwork: [
          {
            word: 'curb',
            phonetic: '/kɜːb/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'v. 遏制，控制（垃圾/排放/增速）；n. 路缘石',
            wordFamily: 'uncurbed adj. 未受遏制的',
            confusable: { pairs: 'curb vs. curve', mnemonic: 'curb（b 像挡板）→遏制/路边石；curve（v 像弯道弧线）→曲线/转弯。' },
            synonyms: 'restrain, reduce, check',
            antonyms: 'encourage, fuel, accelerate',
            collocations: 'curb shipping waste / curb carbon emissions'
          },
          {
            word: 'synthetic',
            phonetic: '/sɪnˈθetɪk/',
            textbookRef: '人教版选择性必修一 Unit 2 P18',
            polysemyAndPos: 'adj. 人工合成的，人造的',
            wordFamily: 'synthesize v. 合成；synthesis n. 综合/合成',
            confusable: { pairs: 'synthetic vs. sympathetic', mnemonic: 'syn-thetic（放在一起合成的）→合成塑料；sym-pathetic→同情的。' },
            synonyms: 'artificial, man-made, manufactured',
            antonyms: 'natural, organic, bio-based',
            collocations: 'synthetic plastics / synthetic fibers'
          },
          {
            word: 'discard',
            phonetic: '/dɪsˈkɑːd/',
            textbookRef: '人教版必修三 Unit 5 P52',
            polysemyAndPos: 'v. 丢弃，抛弃（废料/旧观念）',
            wordFamily: 'discarded adj. 被丢弃的',
            confusable: { pairs: 'discard vs. disregard', mnemonic: 'dis-card（像废牌一样扔掉）→丢弃；dis-regard（不把……放在眼里）→漠视。' },
            synonyms: 'throw away, dump, abandon',
            antonyms: 'recycle, reuse, preserve',
            collocations: 'discard farm scraps / discarded packaging'
          },
          {
            word: 'cushion',
            phonetic: '/ˈkʊʃn/',
            textbookRef: '人教版选择性必修二 Unit 4 P40',
            polysemyAndPos: 'v. 缓冲减震（熟词生义）；n. 缓冲垫，靠垫',
            wordFamily: 'cushioning n. 减震垫层',
            confusable: { pairs: 'cushion vs. caution', mnemonic: 'cushion（u 像软垫凹陷）→缓冲垫；caution（a 警告）→谨慎。' },
            synonyms: 'absorb shock, pad, buffer',
            antonyms: 'jar, jolt, impact',
            collocations: 'cushion shocks / protective cushions'
          },
          {
            word: 'degrade',
            phonetic: '/dɪˈɡreɪd/',
            textbookRef: '人教版选择性必修三 Unit 3 P32',
            polysemyAndPos: 'v. （生物/自然）降解；使退化恶化',
            wordFamily: 'degradation n. 退化；biodegradable adj. 可生物降解的',
            confusable: { pairs: 'degrade vs. upgrade', mnemonic: 'de-grade（等级/结构往下拆解）→降解/退化；up-grade→升级。' },
            synonyms: 'decompose, break down, decay',
            antonyms: 'persist, accumulate',
            collocations: 'degrade completely in soil / biodegradable materials'
          },
          {
            word: 'conventional',
            phonetic: '/kənˈvenʃənl/',
            textbookRef: '人教版选择性必修一 Unit 5 P50',
            polysemyAndPos: 'adj. 传统的，常规通用的',
            wordFamily: 'convention n. 惯例，公约；unconventional adj. 非传统的',
            confusable: { pairs: 'conventional vs. convenient', mnemonic: 'convention（传统习俗）→常规的；convenient→方便的。' },
            synonyms: 'traditional, standard, customary',
            antonyms: 'innovative, eco-friendly, novel',
            collocations: 'conventional foam / conventional methods'
          },
          {
            word: 'vibration',
            phonetic: '/vaɪˈbreɪʃn/',
            textbookRef: '人教版选择性必修四 Unit 2 P18',
            polysemyAndPos: 'n. 震动，颤动',
            wordFamily: 'vibrate v. 震动；vibrant adj. 充满生机的',
            confusable: { pairs: 'vibration vs. variation', mnemonic: 'vibr-（晃动）→震动；vari-（变化）→差异变化。' },
            synonyms: 'tremor, shaking, jolt',
            antonyms: 'stillness, steadiness',
            collocations: 'absorb vibration / reduce vibration'
          },
          {
            word: 'scale',
            phonetic: '/skeɪl/',
            textbookRef: '人教版选择性必修二 Unit 3 P30',
            polysemyAndPos: 'v. 扩大规模（熟词生义）；n. 规模，刻度，秤',
            wordFamily: 'large-scale adj. 大规模的；scale up 扩大规模',
            confusable: { pairs: 'scale up vs. seal up', mnemonic: 'scale 扩“规模”；seal 密“封”。' },
            synonyms: 'expand, multiply, roll out',
            antonyms: 'shrink, downsize',
            collocations: 'scale regional farms / on a large scale'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Because foam blocks are over 95 percent air, hauling them back to recycling centers wastes truck fuel, so most end up in landfills where they break into stubborn microplastics for centuries.',
            zh: '由于泡沫块超过95%都是空气，把它们运回回收站极耗卡车燃油，因此大多数最终流入填埋场，在长达数百年的时间里碎裂成顽固的微塑料。',
            segments: [
              { text: 'Because foam blocks are over 95 percent air,', role: 'clause', label: 'Because 引导原因状语从句' },
              { text: 'hauling them back to recycling centers wastes truck fuel,', role: 'trunk', label: '第一分句主干（动名词短语作主语）' },
              { text: 'so most end up in landfills', role: 'trunk', label: 'so 引出并列结果主干' },
              { text: 'where they break into stubborn microplastics for centuries.', role: 'clause', label: 'where 引导定语从句修饰 landfills' }
            ],
            trunkSummary: 'hauling them wastes truck fuel, so most end up in landfills',
            modifierSummary: '前因后效层层推进：体积空轻→运回耗油→入填埋场→在场内碎成百年微塑料。',
            gaokaoGrammarPoint: '动名词作主语（单数谓语 wastes）、end up in 与 where 定语从句的因果链条。',
            miniDrill: {
              prompt: '为什么第一分句中谓语用 wastes，而第二分句中 end up 用复数原形？',
              answer: '第一分句主语是动名词短语 hauling them...（单个动作概念，谓语单数）；第二分句主语 most 指代复数名词 foam blocks，故用复数 end up。',
              tip: '代词 most 作主语时单复数由其指代的先行名词决定。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Better still, once a customer unpacks a coffee maker or desktop lamp, the used block can be crumbled into a flowerbed or compost bin, where natural soil microbes degrade it completely within thirty to forty-five days.',
            zh: '更棒的是，一旦顾客拆开咖啡机或台灯包装，用过的缓冲块可以掰碎放进花坛或堆肥桶，土壤里的天然微生物会在三十至四十五天内将其彻底降解。',
            segments: [
              { text: 'Better still,', role: 'connector', label: '递进副词短语' },
              { text: 'once a customer unpacks a coffee maker or desktop lamp,', role: 'clause', label: 'once 引导时间/条件状语从句' },
              { text: 'the used block can be crumbled into a flowerbed or compost bin,', role: 'trunk', label: '含情态被动语态的主句主干' },
              { text: 'where natural soil microbes degrade it completely within thirty to forty-five days.', role: 'clause', label: 'where 非限定定语从句说明降解归宿' }
            ],
            trunkSummary: 'the used block can be crumbled into a flowerbed or compost bin',
            modifierSummary: 'once 交代拆箱时刻，非限定性定语从句用具体降解天数对比前文塑料“数百年难消”。',
            gaokaoGrammarPoint: 'once 条件状语从句 + 情态动词被动语态 + where 引导非限制性定语从句。',
            miniDrill: {
              prompt: '句末非限定从句中的 where 在从句中充当什么成分？指代哪两个先行词？',
              answer: '作地点状语（= in which），指代前面的 a flowerbed or compost bin。',
              tip: '非限定 where 前面有两个并列场所名词时，同样表示“在这些地点里”。'
            }
          }
        ],
        questions: [
          {
            qNo: '28',
            score: 2.5,
            typeTag: '细节理解·因果解释',
            stem: 'Why does expanded polystyrene foam (EPS) rarely get recycled effectively?',
            options: [
              'A. Its white dye poisons standard recycling machines.',
              'B. Its extreme lightness makes transporting bulky blocks wasteful.',
              'C. It melts too quickly inside ordinary delivery trucks.',
              'D. It dissolves into toxic liquid after contact with rainwater.'
            ],
            answer: 'B',
            evidenceQuote: 'Because foam blocks are over 95 percent air, hauling them back to recycling centers wastes truck fuel, so most end up in landfills...',
            paraphraseMap: 'over 95 percent air, hauling them back... wastes truck fuel → extreme lightness makes transporting bulky blocks wasteful',
            distractors: 'A染色毒害、C卡车内融化、D遇雨溶解均无原文依据。',
            analysis: '第一段指出泡沫块95%以上是空气，体积庞大却极轻，长途运回回收站非常浪费燃油，导致难以有效回收，故选 B。'
          },
          {
            qNo: '29',
            score: 2.5,
            typeTag: '细节理解·工艺流程',
            stem: 'How are agricultural leftovers turned into protective cushions?',
            options: [
              'A. By melting rice husks together with recycled plastic bottles.',
              'B. By letting fungal root threads bind crop fibers inside shaped molds.',
              'C. By compressing wet sawdust under high factory heat for several hours.',
              'D. By freezing mushroom caps until they harden into springy blocks.'
            ],
            answer: 'B',
            evidenceQuote: 'sterilized crop husks are mixed with fungal spores and packed into custom molds... hair-like mycelium threads weave densely around the plant fibers, binding the loose scraps into a firm, springy cushion.',
            paraphraseMap: 'fungal spores... packed into custom molds... mycelium threads weave... binding the loose scraps → letting fungal root threads bind crop fibers inside shaped molds',
            distractors: 'A掺入塑料瓶、C高温高压、D冷冻蘑菇盖均违背原文菌丝常温黑暗生长后低温烘干工艺。',
            analysis: '第三段说明在定制模具中让真菌菌丝紧密交织捆绑农作物纤维碎料，从而长成弹性缓冲块，故选 B。'
          },
          {
            qNo: '30',
            score: 2.5,
            typeTag: '细节理解·发展瓶颈',
            stem: 'What obstacle still slows the widespread adoption of mycelium packaging?',
            options: [
              'A. Soil microbes break it down within only two days in warehouses.',
              'B. It emits a strong earthy smell inside electronics boxes.',
              'C. Growing the blocks takes days and requires larger factory curing space.',
              'D. Consumers refuse to unpack boxes filled with plant fibers.'
            ],
            answer: 'C',
            evidenceQuote: 'Because living growth cycles take nearly a week, factories require larger curing rooms than traditional plastic stampers that punch out foam in seconds.',
            paraphraseMap: 'living growth cycles take nearly a week, factories require larger curing rooms → takes days and requires larger factory curing space',
            distractors: 'A降解为30–45天（且需入土）；B原文第三段明确为 odorless（无味）；D消费者拒绝无依据。',
            analysis: '第五段点出两大阻力之一是生长周期近一周，需要更大养护车间空间，生产速度慢于秒级冲压泡沫，故选 C。'
          },
          {
            qNo: '31',
            score: 2.5,
            typeTag: '观点态度·作者立场',
            stem: 'What is the author’s attitude toward mycelium-grown packaging?',
            options: [
              'A. Cautiously optimistic.',
              'B. Completely doubtful.',
              'C. Strongly critical.',
              'D. Unconcerned and neutral.'
            ],
            answer: 'A',
            evidenceQuote: 'Field tests show promising performance... Challenges remain before mushroom foam sweeps supermarket aisles... Even so, ... packaging grown from straw and fungi offers a rare win...',
            paraphraseMap: 'promising performance + Challenges remain + Even so... offers a rare win → cautiously optimistic',
            distractors: 'B完全怀疑、C强烈批判、D冷漠中立均不符作者肯定其“rare win”同时客观指出局限的态度。',
            analysis: '作者既展示实测优良减震与可堆肥降解成效，也客观分析周期长、怕水等瓶颈，最后肯定其为难得的双赢方案，体现“审慎乐观”态度，故选 A。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生态包装写译迁移 1',
            source: '用可降解包装替代一次性塑料有助于遏制运输污染。',
            reference: 'Replacing single-use plastics with biodegradable packaging helps curb shipping pollution.',
            keyPoints: [
              { label: 'curb shipping pollution', patterns: ['curb', 'pollution'] }
            ]
          },
          {
            directionLabel: '汉译英 · 生态包装写译迁移 2',
            source: '我们在便利与生态保护之间取得平衡，才能为后代留下更洁净的地球。',
            reference: 'Only by striking a balance between convenience and ecology can we leave a cleaner planet for future generations.',
            keyPoints: [
              { label: 'strike a balance', patterns: ['balance'] },
              { label: 'future generations', patterns: ['generations'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Reading D (sports_teamwork)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_04',
        sectionKey: 'reading_d',
        topicKey: 'sports_teamwork',
        title: 'Why Recovery Days Matter as Much as Peak Sprint Drills',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。
Why Recovery Days Matter as Much as Peak Sprint Drills
In many high school track squads, grit is still measured by sweat-soaked shirts and zero rest days. Coaches often praise athletes who volunteer for extra repeats after practice, while teenagers themselves worry that taking an easy afternoon means falling behind rivals. Yet sports physiologists warn that treating recovery as laziness rests on a biological misunderstanding: intense sprint drills do not make muscles stronger during the workout itself—they merely trigger the demand for adaptation.

During high-speed 200-meter repeats or weighted jumps, muscle fibers develop microscopic tears and energy stores drop sharply. Actual strength gains occur hours later, chiefly during deep sleep and low-stress recovery windows, when the body repairs damaged tissue and builds back slightly greater resilience—a process known as supercompensation. Skip those quiet rebuilding hours repeatedly, and micro-damage accumulates faster than repair, flattening speed curves even as training hours climb.

Equally overlooked is central nervous system fatigue. Explosive starts off the blocks and crisp baton handovers require split-second firing from motor nerves, not just strong legs. When a sprinter stacks max-effort sessions back-to-back without lighter days, reaction times slow subtly and stride mechanics stiffen, raising the risk of stubborn tendon pain late in the season.

In a 12-week pilot study with four provincial youth relay teams, researchers compared two groups covering identical weekly sprint volumes. Group A trained hard six days straight before a passive Sunday off; Group B alternated peak speed days with structured "active recovery" sessions—twenty minutes of easy pool mobility, gentle stationary cycling, and guided stretching—plus enforced nine-hour sleep targets. By the regional finals, Group B dropped its 4×100-meter relay time by 0.64 seconds on average, while suffering half as many hamstring strains as Group A.

True athletic discipline therefore means knowing when to push and when to pause. Resting deliberately does not signal weak willpower; rather, it turns hard track sessions into lasting speed when race day finally arrives.

32. According to Paragraph 1, what mistaken belief do many young athletes hold?
A. Extra sprint repeats always improve relay baton skills.
B. Taking a lighter recovery day will cause them to lose ground.
C. Sports physiologists discourage intense training altogether.
D. Sweat volume accurately reflects muscle adaptation speed.

33. What happens during the process of "supercompensation" mentioned in Paragraph 2?
A. Muscle tears widen until athletes feel sharp tendon pain.
B. The body burns stored energy faster during weighted jumps.
C. Damaged tissues repair and rebuild stronger during post-workout rest.
D. Training hours increase while sprint times stay completely flat.

34. Why did Group B outperform Group A in the 12-week relay study?
A. Group B ran much higher weekly sprint mileage than Group A.
B. Group B skipped weekend competitions to avoid hamstring injuries.
C. Group B paired high-intensity days with active recovery and strict sleep targets.
D. Group B focused exclusively on swimming instead of track starts.

35. What is the main purpose of the text?
A. To argue that planned recovery is essential for peak athletic performance.
B. To introduce a new 4×100-meter baton handover technique.
C. To compare swimming and cycling as summer school sports.
D. To criticize coaches who assign weighted jumps to teenagers.`,
        sentences: [
          {
            id: 's_1',
            en: 'Yet sports physiologists warn that treating recovery as laziness rests on a biological misunderstanding: intense sprint drills do not make muscles stronger during the workout itself—they merely trigger the demand for adaptation.',
            zh: '然而运动生理学家警告称，把恢复当作懒惰是建立在生理误解之上的：高强度冲刺训练在练习当下并不会让肌肉变强，它们只是触发身体产生适应需求。',
            highlightWords: ['physiologist', 'trigger', 'adaptation']
          },
          {
            id: 's_2',
            en: 'Actual strength gains occur hours later, chiefly during deep sleep and low-stress recovery windows, when the body repairs damaged tissue and builds back slightly greater resilience—a process known as supercompensation.',
            zh: '真正的力量增长发生在数小时之后，主要是在深度睡眠和低压力恢复窗口期内，此时身体会修复受损组织并重建出略胜以往的韧性——这一过程被称为超量恢复。',
            highlightWords: ['chiefly', 'resilience', 'supercompensation']
          },
          {
            id: 's_3',
            en: 'When a sprinter stacks max-effort sessions back-to-back without lighter days, reaction times slow subtly and stride mechanics stiffen, raising the risk of stubborn tendon pain late in the season.',
            zh: '当短跑选手接连安排极限强度训练而不穿插轻松日时，反应速度会悄然变慢，步态发力动作也会僵硬，从而增加赛季末出现顽固肌腱疼痛的风险。',
            highlightWords: ['stack', 'stiffen', 'tendon']
          },
          {
            id: 's_4',
            en: 'By the regional finals, Group B dropped its 4×100-meter relay time by 0.64 seconds on average, while suffering half as many hamstring strains as Group A.',
            zh: '到省级分区决赛时，B组的4×100米接力成绩平均缩短了0.64秒，同时腿后肌拉伤次数仅为A组的一半。',
            highlightWords: ['relay', 'average', 'strain']
          },
          {
            id: 's_5',
            en: 'Resting deliberately does not signal weak willpower; rather, it turns hard track sessions into lasting speed when race day finally arrives.',
            zh: '有意识地安排休息并不代表意志薄弱；恰恰相反，它能把操场上的艰苦训练真正转化为比赛日到来时的持久速度。',
            highlightWords: ['deliberately', 'willpower', 'lasting']
          }
        ],
        vocabNetwork: [
          {
            word: 'grit',
            phonetic: '/ɡrɪt/',
            textbookRef: '人教版选择性必修二 Unit 1 P8',
            polysemyAndPos: 'n. 毅力，坚韧骨气；砂砾',
            wordFamily: 'gritty adj. 坚毅不拔的',
            confusable: { pairs: 'grit vs. grip', mnemonic: 'grit 结尾 t（咬紧牙关坚持→毅力）；grip 结尾 p（用手牢牢抓紧→紧握）。' },
            synonyms: 'perseverance, backbone, determination',
            antonyms: 'timidity, quitting',
            collocations: 'grit and perseverance / show true grit'
          },
          {
            word: 'trigger',
            phonetic: '/ˈtrɪɡə(r)/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'v. 触发，引发；n. 扳机，诱因',
            wordFamily: 'triggered adj. 被触发的',
            confusable: { pairs: 'trigger vs. figure', mnemonic: 'trigger 扣扳机→引发；figure 数字/人物/想出。' },
            synonyms: 'spark, initiate, prompt',
            antonyms: 'halt, suppress, prevent',
            collocations: 'trigger adaptation / trigger debate'
          },
          {
            word: 'accumulate',
            phonetic: '/əˈkjuːmjəleɪt/',
            textbookRef: '人教版选择性必修二 Unit 3 P32',
            polysemyAndPos: 'v. 累积，积聚（损伤/经验/财富）',
            wordFamily: 'accumulation n. 累积；cumulative adj. 累积的',
            confusable: { pairs: 'accumulate vs. stimulate', mnemonic: 'ac-cumul（像堆土丘一样越堆越多）→累积；stimul-（刺/激励）→刺激。' },
            synonyms: 'build up, pile up, gather',
            antonyms: 'dissipate, disperse, heal away',
            collocations: 'accumulate faster than repair / accumulate experience'
          },
          {
            word: 'explosive',
            phonetic: '/ɪkˈspləʊsɪv/',
            textbookRef: '人教版必修一 Unit 3 P40',
            polysemyAndPos: 'adj. 爆发力强的（体育起跑），易爆炸的',
            wordFamily: 'explode v. 爆炸；explosion n. 爆发',
            confusable: { pairs: 'explosive vs. exclusive', mnemonic: 'ex-plos-（向外炸开）→爆发力的；ex-clus-（排外关闭）→独家的。' },
            synonyms: 'bursting, forceful, dynamic',
            antonyms: 'sluggish, gentle, gradual',
            collocations: 'explosive starts / explosive growth'
          },
          {
            word: 'fatigue',
            phonetic: '/fəˈtiːɡ/',
            textbookRef: '人教版选择性必修二 Unit 5 P56',
            polysemyAndPos: 'n. 疲劳，疲乏（生理/神经疲劳）；v. 使疲劳',
            wordFamily: 'fatigued adj. 疲惫不堪的',
            confusable: { pairs: 'fatigue vs. figure', mnemonic: 'fatigue 读音“法提格”联想“累乏体格”→疲劳。' },
            synonyms: 'exhaustion, weariness, burnout',
            antonyms: 'vigor, freshness, energy',
            collocations: 'central nervous system fatigue / combat fatigue'
          },
          {
            word: 'alternate',
            phonetic: '/ˈɔːltəneɪt/',
            textbookRef: '人教版选择性必修四 Unit 2 P16',
            polysemyAndPos: 'v. 交替安排，轮流；/ɔːlˈtɜːnət/ adj. 交替的',
            wordFamily: 'alternation n. 交替；alternative n. 替代方案 adj. 可替代的',
            confusable: { pairs: 'alternate vs. alternative', mnemonic: 'alternate 侧重 A-B-A-B “轮流交替”；alternative 侧重 A 或 B “二选一替代”。' },
            synonyms: 'rotate, cycle, interleave',
            antonyms: 'repeat nonstop, stack continuously',
            collocations: 'alternate peak days with recovery / alternate between A and B'
          },
          {
            word: 'strain',
            phonetic: '/streɪn/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'n. 肌肉拉伤；精神压力；v. 过度使用使拉伤',
            wordFamily: 'strained adj. 紧张的，拉伤的',
            confusable: { pairs: 'strain vs. sprain', mnemonic: 'strain 指“肌肉/肌腱拉伤”；sprain 指“关节韧带扭伤”（如脚踝 ankle sprain）。' },
            synonyms: 'muscle pull, tension, overexertion',
            antonyms: 'relaxation, suppleness',
            collocations: 'hamstring strains / ease strain'
          },
          {
            word: 'deliberately',
            phonetic: '/dɪˈlɪbərətli/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'adv. 有意识地，刻意审慎地',
            wordFamily: 'deliberate adj. 刻意的，深思熟虑的；deliberation n. 审慎思考',
            confusable: { pairs: 'deliberately vs. desperately', mnemonic: 'deliber-（天平称量思索）→有意识审慎地；desper-（无望拼命）→拼命地/绝望地。' },
            synonyms: 'intentionally, purposefully, mindfully',
            antonyms: 'accidentally, carelessly',
            collocations: 'rest deliberately / plan deliberately'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Actual strength gains occur hours later, chiefly during deep sleep and low-stress recovery windows, when the body repairs damaged tissue and builds back slightly greater resilience—a process known as supercompensation.',
            zh: '真正的力量增长发生在数小时之后，主要是在深度睡眠和低压力恢复窗口期内，此时身体会修复受损组织并重建出略胜以往的韧性——这一过程被称为超量恢复。',
            segments: [
              { text: 'Actual strength gains occur hours later,', role: 'trunk', label: '主句核心主干' },
              { text: 'chiefly during deep sleep and low-stress recovery windows,', role: 'modifier', label: '时间介词短语进一步限定' },
              { text: 'when the body repairs damaged tissue and builds back slightly greater resilience', role: 'clause', label: 'when 引导非限制性定语从句' },
              { text: '—a process known as supercompensation.', role: 'modifier', label: '破折号同位语命名科学概念' }
            ],
            trunkSummary: 'Actual strength gains occur hours later',
            modifierSummary: '用时间状语+非限定定语从句阐明恢复期体内修复机理，破折号给出专有名词定义。',
            gaokaoGrammarPoint: '关系副词 when 引导非限制性定语从句与破折号术语同位语（known as...）。',
            miniDrill: {
              prompt: '找出非限制性定语从句修饰的先行词是什么。',
              answer: 'deep sleep and low-stress recovery windows（恢复时间窗口）。',
              tip: '非限定 when 从句往往补充说明前面的时段名词。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'By the regional finals, Group B dropped its 4×100-meter relay time by 0.64 seconds on average, while suffering half as many hamstring strains as Group A.',
            zh: '到省级分区决赛时，B组的4×100米接力成绩平均缩短了0.64秒，同时腿后肌拉伤次数仅为A组的一半。',
            segments: [
              { text: 'By the regional finals,', role: 'modifier', label: '时间节点介短' },
              { text: 'Group B dropped its 4×100-meter relay time by 0.64 seconds on average,', role: 'trunk', label: '主句主谓宾主干' },
              { text: 'while suffering half as many hamstring strains as Group A.', role: 'modifier', label: 'while+现在分词作伴随对比状语（含倍数比较）' }
            ],
            trunkSummary: 'Group B dropped its relay time by 0.64 seconds',
            modifierSummary: 'while + V-ing 状语从句省略，叠加 half as many... as... 倍数比较结构突显降伤成效。',
            gaokaoGrammarPoint: '“while + V-ing”省略状语从句及倍数表达“half as many + 复数名词 + as...”。',
            miniDrill: {
              prompt: '为什么这里用 half as many strains as 而不是 half as much？',
              answer: 'strain 表示“拉伤次数”时为可数名词复数，故须用 many 搭配。',
              tip: '倍数结构“倍数 + as many/much + 名词 + as”先看中心名词是否可数。'
            }
          }
        ],
        questions: [
          {
            qNo: '32',
            score: 2.5,
            typeTag: '细节理解·误区辨析',
            stem: 'According to Paragraph 1, what mistaken belief do many young athletes hold?',
            options: [
              'A. Extra sprint repeats always improve relay baton skills.',
              'B. Taking a lighter recovery day will cause them to lose ground.',
              'C. Sports physiologists discourage intense training altogether.',
              'D. Sweat volume accurately reflects muscle adaptation speed.'
            ],
            answer: 'B',
            evidenceQuote: 'while teenagers themselves worry that taking an easy afternoon means falling behind rivals.',
            paraphraseMap: 'taking an easy afternoon means falling behind rivals → taking a lighter recovery day will cause them to lose ground',
            distractors: 'A交接棒技术、C专家完全反对高强度训练、D汗水量反映肌肉适应均与原文不符。',
            analysis: '第一段提到青少年运动员常担心安排轻松恢复日会“落后于对手（falling behind rivals）”，对应 B 项“lose ground”。'
          },
          {
            qNo: '33',
            score: 2.5,
            typeTag: '词义/概念理解·过程解析',
            stem: 'What happens during the process of "supercompensation" mentioned in Paragraph 2?',
            options: [
              'A. Muscle tears widen until athletes feel sharp tendon pain.',
              'B. The body burns stored energy faster during weighted jumps.',
              'C. Damaged tissues repair and rebuild stronger during post-workout rest.',
              'D. Training hours increase while sprint times stay completely flat.'
            ],
            answer: 'C',
            evidenceQuote: 'Actual strength gains occur hours later, chiefly during deep sleep and low-stress recovery windows, when the body repairs damaged tissue and builds back slightly greater resilience—a process known as supercompensation.',
            paraphraseMap: 'repairs damaged tissue and builds back slightly greater resilience during... recovery windows → repair and rebuild stronger during post-workout rest',
            distractors: 'A、D描述的是长期跳过恢复后的负面后果；B描述的是高强度训练当下消耗。',
            analysis: '第二段清晰界定 supercompensation：在训后深睡与恢复期，身体修复微损伤并重建更强韧性，故选 C。'
          },
          {
            qNo: '34',
            score: 2.5,
            typeTag: '细节理解·实验对照',
            stem: 'Why did Group B outperform Group A in the 12-week relay study?',
            options: [
              'A. Group B ran much higher weekly sprint mileage than Group A.',
              'B. Group B skipped weekend competitions to avoid hamstring injuries.',
              'C. Group B paired high-intensity days with active recovery and strict sleep targets.',
              'D. Group B focused exclusively on swimming instead of track starts.'
            ],
            answer: 'C',
            evidenceQuote: 'covering identical weekly sprint volumes... Group B alternated peak speed days with structured "active recovery" sessions—twenty minutes of easy pool mobility, gentle stationary cycling, and guided stretching—plus enforced nine-hour sleep targets.',
            paraphraseMap: 'alternated peak speed days with structured "active recovery"... plus enforced nine-hour sleep targets → paired high-intensity days with active recovery and strict sleep targets',
            distractors: 'A与“identical weekly sprint volumes”矛盾；B跳过周末比赛无依据；D仅游水与跑量相同矛盾。',
            analysis: '第四段说明两组周跑量相同，B组之所以更快且伤病减半，是因为将高强度日与主动恢复训练及九小时睡眠目标结合，故选 C。'
          },
          {
            qNo: '35',
            score: 2.5,
            typeTag: '主旨大意·写作目的',
            stem: 'What is the main purpose of the text?',
            options: [
              'A. To argue that planned recovery is essential for peak athletic performance.',
              'B. To introduce a new 4×100-meter baton handover technique.',
              'C. To compare swimming and cycling as summer school sports.',
              'D. To criticize coaches who assign weighted jumps to teenagers.'
            ],
            answer: 'A',
            evidenceQuote: 'True athletic discipline therefore means knowing when to push and when to pause. Resting deliberately does not signal weak willpower; rather, it turns hard track sessions into lasting speed...',
            paraphraseMap: 'knowing when to push and when to pause... turns hard track sessions into lasting speed → planned recovery is essential for peak athletic performance',
            distractors: 'B交接棒、C夏令运动对比、D批评负重跳均为偏离核心主旨的细节误读。',
            analysis: '全文从生理机制、神经疲劳到实验数据层层论证“科学恢复日与冲刺训练同等关键”，故选 A。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 体育科学写译迁移 1',
            source: '团队在冲刺日与积极恢复日之间保持交替，以超越过往最佳成绩。',
            reference: 'The squad alternates sprint days with active recovery days to surpass personal bests.',
            keyPoints: [
              { label: 'surpass personal bests', patterns: ['surpass'] }
            ]
          },
          {
            directionLabel: '汉译英 · 体育科学写译迁移 2',
            source: '尽管双腿酸痛，接力队员们仍在稳固的耐力基础上默契协作。',
            reference: 'Despite aching legs, the relay runners coordinated smoothly on a solid base of stamina.',
            keyPoints: [
              { label: 'coordinate smoothly', patterns: ['coordinate'] },
              { label: 'stamina', patterns: ['stamina'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - 7-choose-5 (career_lifelong_learning)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'career_lifelong_learning',
        title: 'Preparing a Clear 3-Minute Research Presentation',
        stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。
Preparing a Clear 3-Minute Research Presentation
Whether you are pitching a science-fair inquiry or summarizing a social-studies survey, three minutes vanishes faster than most students expect. Trying to cram six weeks of lab notebooks into 180 seconds usually leaves listeners overwhelmed. ___36___ Here is a practical five-step checklist to make every second count.

Lead with a concrete question rather than a long biography. Judges rarely need three sentences explaining how your club was founded before hearing what your project actually investigates. ___37___ A crisp hook—such as "Why do roadside trees cool concrete sidewalks three times better than narrow planters?"—anchors attention within fifteen seconds.

___38___ When speakers try to show four hypotheses on two crowded slides, audiences stop listening and start squinting. Pick the single finding you want everyone to remember at dinner that night, and build your three minutes around proving that point clearly.

Replace walls of bullet text with simple visual comparisons. A clean bar chart or side-by-side photo speaks faster than forty words of tiny notes. If a listener needs more than three seconds to decode a slide, simplify the labels until the trend jumps off the screen immediately.

Rehearse aloud with a visible countdown timer. Silent reading in your head always moves faster than speaking clearly in front of a room. ___39___ Mark natural breathing pauses between sections so you neither rush past key numbers nor run out of time before your closing takeaway.

Prepare two honest answers for likely follow-up questions. ___40___ Instead, keep two extra backup slides hidden at the end—one covering your sample limits and one showing next-term improvements—so you respond calmly when judges probe deeper.

A. Build the talk around one central takeaway.
B. Even strong projects leave small gaps within a brief talk.
C. Open directly with the puzzle or real-world gap your study addresses.
D. Memorize every word of your script so you never glance at your slides.
E. Fortunately, strict time limits can sharpen your message rather than weaken it.
F. Read your full draft aloud at least three times while timing each transition.
G. Speaking twice as fast helps you squeeze more technical data into the final minute.`,
        optionsPool: [
          'A. Build the talk around one central takeaway.',
          'B. Even strong projects leave small gaps within a brief talk.',
          'C. Open directly with the puzzle or real-world gap your study addresses.',
          'D. Memorize every word of your script so you never glance at your slides.',
          'E. Fortunately, strict time limits can sharpen your message rather than weaken it.',
          'F. Read your full draft aloud at least three times while timing each transition.',
          'G. Speaking twice as fast helps you squeeze more technical data into the final minute.'
        ],
        sentences: [
          {
            id: 's_1',
            en: 'Trying to cram six weeks of lab notebooks into 180 seconds usually leaves listeners overwhelmed.',
            zh: '试图把六周的实验笔记硬塞进180秒，往往只会让听众应接不暇。',
            highlightWords: ['cram', 'overwhelmed', 'notebook']
          },
          {
            id: 's_2',
            en: 'Judges rarely need three sentences explaining how your club was founded before hearing what your project actually investigates.',
            zh: '评委很少需要在听到你项目究竟研究什么之前，先听三句话介绍社团是如何成立的。',
            highlightWords: ['judge', 'investigate', 'found']
          },
          {
            id: 's_3',
            en: 'If a listener needs more than three seconds to decode a slide, simplify the labels until the trend jumps off the screen immediately.',
            zh: '如果听众需要超过三秒才能看懂一页幻灯片，就应精简标注，直到数据趋势能够立刻跃然屏上。',
            highlightWords: ['decode', 'simplify', 'trend']
          },
          {
            id: 's_4',
            en: 'Mark natural breathing pauses between sections so you neither rush past key numbers nor run out of time before your closing takeaway.',
            zh: '在各部分衔接处标出自然的换气停顿，这样你既不会仓促带过关键数据，也不会在总结核心收获前耗尽时间。',
            highlightWords: ['transition', 'takeaway', 'pause']
          },
          {
            id: 's_5',
            en: 'Instead, keep two extra backup slides hidden at the end—one covering your sample limits and one showing next-term improvements—so you respond calmly when judges probe deeper.',
            zh: '相反，在结尾隐藏两页备用幻灯片——一页说明样本局限，一页展示下学期改进方案——这样当评委追问细节时，你就能从容作答。',
            highlightWords: ['backup', 'probe', 'limit']
          }
        ],
        vocabNetwork: [
          {
            word: 'cram',
            phonetic: '/kræm/',
            textbookRef: '人教版必修一 Unit 1 P18',
            polysemyAndPos: 'v. 硬塞进，死记硬背突击备考',
            wordFamily: 'crammed adj. 挤满的；cramming n. 临时抱佛脚',
            confusable: { pairs: 'cram vs. trim', mnemonic: 'cram 把大量内容“硬塞进”；trim 把多余枝叶“修剪掉”。' },
            synonyms: 'stuff, pack tightly, squeeze',
            antonyms: 'streamline, simplify, trim',
            collocations: 'cram data into slides / cram for exams'
          },
          {
            word: 'concrete',
            phonetic: '/ˈkɒŋkriːt/',
            textbookRef: '人教版选择性必修三 Unit 2 P16',
            polysemyAndPos: 'adj. 具体的，实在的；n. 混凝土',
            wordFamily: 'concretely adv. 具体地',
            confusable: { pairs: 'concrete vs. abstract', mnemonic: 'concrete 像混凝土一样摸得着→具体的；abstract→抽象的。' },
            synonyms: 'specific, tangible, clear-cut',
            antonyms: 'vague, abstract, general',
            collocations: 'concrete question / concrete action'
          },
          {
            word: 'anchor',
            phonetic: '/ˈæŋkə(r)/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'v. 牢牢吸引，使稳固扎根（熟词生义）；n. 船锚',
            wordFamily: 'anchorage n. 停泊处',
            confusable: { pairs: 'anchor vs. author', mnemonic: 'anchor 锚→稳固吸引注意力；author→作者。' },
            synonyms: 'secure, ground, capture',
            antonyms: 'scatter, lose, distract',
            collocations: 'anchor attention / anchor a presentation'
          },
          {
            word: 'hypothesis',
            phonetic: '/haɪˈpɒθəsɪs/',
            textbookRef: '人教版选择性必修二 Unit 1 P4',
            polysemyAndPos: 'n. 假说，假设（复数 hypotheses）',
            wordFamily: 'hypothesize v. 提出假说；hypothetical adj. 假设的',
            confusable: { pairs: 'hypothesis vs. synthesis', mnemonic: 'hypo-（在下面垫基）→假说；syn-（合成到一起）→综合。' },
            synonyms: 'assumption, theory, proposition',
            antonyms: 'proven fact, certainty',
            collocations: 'test a hypothesis / four hypotheses'
          },
          {
            word: 'decode',
            phonetic: '/ˌdiːˈkəʊd/',
            textbookRef: '人教版必修二 Unit 3 P32',
            polysemyAndPos: 'v. 看懂解读（图表/密码），解码',
            wordFamily: 'code n. 代码 v. 编码；encode v. 编码',
            confusable: { pairs: 'decode vs. encode', mnemonic: 'de-code（解开密码）→解读；en-code（装进密码）→编码。' },
            synonyms: 'interpret, read, grasp',
            antonyms: 'obscure, confuse, encrypt',
            collocations: 'decode a slide / decode signals'
          },
          {
            word: 'takeaway',
            phonetic: '/ˈteɪkəweɪ/',
            textbookRef: '人教版选择性必修四 Unit 5 P54',
            polysemyAndPos: 'n. 核心收获/要点（演讲高频词）；外带食物',
            wordFamily: 'take away v. 带走',
            confusable: { pairs: 'takeaway vs. drawback', mnemonic: 'takeaway 是听众“带走的核心收获”；drawback 是“缺陷短板”。' },
            synonyms: 'key message, core insight, main point',
            antonyms: 'trivial detail, filler',
            collocations: 'central takeaway / closing takeaway'
          },
          {
            word: 'rehearse',
            phonetic: '/rɪˈhɜːs/',
            textbookRef: '人教版必修二 Unit 5 P54',
            polysemyAndPos: 'v. 排练，预演（演讲/剧目）',
            wordFamily: 'rehearsal n. 彩排，排练',
            confusable: { pairs: 'rehearse vs. reverse', mnemonic: 'rehearse 含 hear（反复说给自己听）→排练；reverse→颠倒反转。' },
            synonyms: 'practice, run through, drill',
            antonyms: 'improvise blindly',
            collocations: 'rehearse aloud / dress rehearsal'
          },
          {
            word: 'probe',
            phonetic: '/prəʊb/',
            textbookRef: '人教版必修三 Unit 4 P40',
            polysemyAndPos: 'v. 追问，深入探究；n. 太空探测器',
            wordFamily: 'probing adj. 追根究底的',
            confusable: { pairs: 'probe vs. prove', mnemonic: 'probe（b 像探针）→探查追问；prove（v 验证）→证明。' },
            synonyms: 'inquire, examine, dig into',
            antonyms: 'gloss over, ignore',
            collocations: 'probe deeper / lunar probe'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'If a listener needs more than three seconds to decode a slide, simplify the labels until the trend jumps off the screen immediately.',
            zh: '如果听众需要超过三秒才能看懂一页幻灯片，就应精简标注，直到数据趋势能够立刻跃然屏上。',
            segments: [
              { text: 'If a listener needs more than three seconds to decode a slide,', role: 'clause', label: 'If 条件状语从句' },
              { text: 'simplify the labels', role: 'trunk', label: '祈使句主句核心' },
              { text: 'until the trend jumps off the screen immediately.', role: 'clause', label: 'until 引导时间/程度状语从句' }
            ],
            trunkSummary: 'simplify the labels',
            modifierSummary: '用 If 条件从句提出可量化检验标准（3秒法则），until 从句形象点出视觉极简效果。',
            gaokaoGrammarPoint: '“If 条件从句 + 祈使句主句 + until 状语从句”的实用指南标准句型。',
            miniDrill: {
              prompt: '主句为什么直接用动词原形 simplify 开头？',
              answer: '主句为表达建议指导的祈使句，省略主语 you，动词用原形。',
              tip: '七选五与操作建议文体中常出现“If 从句 + 祈使句主句”结构。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Instead, keep two extra backup slides hidden at the end—one covering your sample limits and one showing next-term improvements—so you respond calmly when judges probe deeper.',
            zh: '相反，在结尾隐藏两页备用幻灯片——一页说明样本局限，一页展示下学期改进方案——这样当评委追问细节时，你就能从容作答。',
            segments: [
              { text: 'Instead, keep two extra backup slides hidden at the end', role: 'trunk', label: '祈使句主干（keep+宾语+过去分词宾补）' },
              { text: '—one covering your sample limits and one showing next-term improvements—', role: 'modifier', label: '独立主格/同位分词补充两页幻灯片内容' },
              { text: 'so you respond calmly when judges probe deeper.', role: 'clause', label: 'so 结果/目的状语从句（含 when 从句）' }
            ],
            trunkSummary: 'keep two extra backup slides hidden at the end',
            modifierSummary: 'hidden 作宾补；破折号内 one covering... and one showing... 结构对称；so 引导应对成效。',
            gaokaoGrammarPoint: 'keep + sth + done 宾补与破折号内“one + V-ing”并列独立成分。',
            miniDrill: {
              prompt: '为什么主干中用 hidden 而破折号内用 covering / showing？',
              answer: 'slides 与 hide 为被动关系（被隐藏在结尾），故用过去分词 hidden；one（page）与 cover / show 为主动展示内容关系，故用现在分词。',
              tip: '同一句中多个非谓语形式并存时，逐一核对各自的逻辑主语和主被动关系。'
            }
          }
        ],
        options: ['36', '37', '38', '39', '40'],
        questions: [
          {
            qNo: '36',
            score: 2.5,
            typeTag: '七选五·过渡转折',
            stem: 'Gap 36 (Paragraph 1)',
            answer: 'E',
            evidenceQuote: 'Trying to cram six weeks of lab notebooks into 180 seconds usually leaves listeners overwhelmed. ___36___ Here is a practical five-step checklist...',
            paraphraseMap: 'Fortunately 转折上句 overwhelmed 痛点，引出下句 five-step checklist',
            distractors: 'G提倡说快两倍塞更多数据，与下文精简主旨相悖。',
            analysis: '前句指出3分钟硬塞六周笔记会让听众晕头转向，E项用 Fortunately 转折指出“严格限时反而能打磨凝练观点”，顺理成章引出五步清单。'
          },
          {
            qNo: '37',
            score: 2.5,
            typeTag: '七选五·细节展开',
            stem: 'Gap 37 (Paragraph 2)',
            answer: 'C',
            evidenceQuote: 'Lead with a concrete question rather than a long biography... ___37___ A crisp hook—such as "Why do roadside trees cool concrete sidewalks..."—anchors attention within fifteen seconds.',
            paraphraseMap: 'Open directly with the puzzle or real-world gap 与上句 concrete question 及下句 crisp hook 完美同义衔接',
            distractors: 'D背稿不看幻灯片属于排练范畴且过于机械。',
            analysis: '本段主张用具体问题开篇，C项建议“直接用研究针对的难题或现实缺口开场”，紧扣后句路边树降温示例，故选 C。'
          },
          {
            qNo: '38',
            score: 2.5,
            typeTag: '七选五·段落主旨',
            stem: 'Gap 38 (Paragraph 3)',
            answer: 'A',
            evidenceQuote: '___38___ When speakers try to show four hypotheses on two crowded slides, audiences stop listening... Pick the single finding you want everyone to remember...',
            paraphraseMap: 'Build the talk around one central takeaway 精准概括 Pick the single finding... proving that point clearly',
            distractors: '其余选项无法概括第三段“围绕唯一核心结论展开”的祈使句段首主旨。',
            analysis: '第2、4、5、6段段首皆为祈使句核心建议，第3段反面批驳贪多求全、正面强调“Pick the single finding”，与 A 项完全对应。'
          },
          {
            qNo: '39',
            score: 2.5,
            typeTag: '七选五·实操步骤',
            stem: 'Gap 39 (Paragraph 5)',
            answer: 'F',
            evidenceQuote: 'Rehearse aloud with a visible countdown timer. Silent reading in your head always moves faster... ___39___ Mark natural breathing pauses between sections...',
            paraphraseMap: 'Read your full draft aloud at least three times while timing each transition 承接 Rehearse aloud 与 countdown timer',
            distractors: 'G建议提速一倍、D死背讲稿均违背本段“留出自然呼吸停顿”节奏控制。',
            analysis: '本段聚焦大声计时排练，F项具体说明“对照计时器大声通读全文至少三遍并测算各部分衔接用时”，紧扣前后文，故选 F。'
          },
          {
            qNo: '40',
            score: 2.5,
            typeTag: '七选五·问答铺垫',
            stem: 'Gap 40 (Paragraph 6)',
            answer: 'B',
            evidenceQuote: 'Prepare two honest answers for likely follow-up questions. ___40___ Instead, keep two extra backup slides hidden at the end—one covering your sample limits...',
            paraphraseMap: 'Even strong projects leave small gaps within a brief talk 解释为何需要准备 sample limits 和 backup slides',
            distractors: 'D死记硬背无法衔接后句 Instead 与备用幻灯片方案。',
            analysis: '后句“Instead, keep two extra backup slides... covering your sample limits”说明短演讲难免存在未展开的小缺口，B项精准衔接，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 能力提升写译迁移 1',
            source: '在三分钟的汇报中抓住单一核心发现，有助于培养清晰的表达胜任力。',
            reference: 'Focusing on a single core finding in a three-minute talk helps cultivate clear communication competence.',
            keyPoints: [
              { label: 'competence', patterns: ['competence'] }
            ]
          },
          {
            directionLabel: '汉译英 · 能力提升写译迁移 2',
            source: '与导师密切协作使青年研究者能够发现短板并持续更新技能。',
            reference: 'Collaborating closely with mentors enables young researchers to spot gaps and update skills consistently.',
            keyPoints: [
              { label: 'collaborate closely', patterns: ['collaborat'] },
              { label: 'consistently', patterns: ['consistently'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Cloze (climate_ocean)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_06',
        sectionKey: 'cloze',
        topicKey: 'climate_ocean',
        title: 'Volunteers Replanting Salt-Tolerant Mangroves After a Typhoon',
        stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。
When an unusually fierce autumn typhoon swept past Jade Bay, giant waves tore open the outer sandbar and flattened half of the coastal reed beds. Walking along the gray mudflat the next weekend, seventeen-year-old Lin Hao saw shattered boat planks and uprooted saplings ___41___ across the shore. Without living roots to hold the shoreline, local fishermen worried the next summer storm would flood their low-lying cottages.

Determined to help, Lin Hao joined thirty classmates from his school's marine club to ___42___ salt-tolerant mangrove seedlings alongside marine biologist Sister Mei. On Saturday morning, the teens stepped off the stone dike and sank ankle-deep into cold, sticky ___43___. Each time they pulled a boot forward, the tidal flat made a loud, sucking sound that nearly pulled their shoes ___44___.

"Dig deeper than your wrist, press the silt firmly around the stem, and leave room for the tide," Sister Mei instructed, demonstrating how to ___45___ a bamboo stake beside each tender shoot so rushing currents would not snap it. Within an hour, the salty glare off the water stung their eyes, and blisters began ___46___ along palms unaccustomed to heavy wooden spades.

Halfway through the morning, an elderly fisherman leaning against a seawall watched them skeptically. "Those little green twigs look ___47___," he called out. "One high tide next month will wash the whole row away." Lin Hao wiped sweat from his brow, feeling a brief flash of ___48___, yet Sister Mei simply smiled and invited the old man down to inspect a small patch of mangroves planted two years earlier around the bend.

There, tangled woody roots already stood waist-high, trapping drifting sand like a natural ___49___. Tiny fiddler crabs darted between shaded pools, and young silver fish sheltered safely from gulls. Seeing the living shoreline ___50___ right before his eyes, the fisherman fell silent for a moment, then rolled up his sleeves and picked up a spare ___51___.

By dusk, the expanded crew had anchored over 600 seedlings before the evening tide crept back in. Returning to the bay six months later during spring break, Lin Hao watched new green leaves ___52___ brightly above firmer, higher mud banks. The battered coast had begun to ___53___.

Standing where barren wreckage once lay, Lin Hao understood why coastal towns ___54___ mangroves as nature's living seawalls. Even a small group of determined hands, working patiently with the tides, can turn scientific warnings into ___55___ hope.

41. A. scattered   B. painted    C. folded     D. locked
42. A. harvest     B. replant    C. purchase   D. examine
43. A. snow        B. sand       C. mud        D. gravel
44. A. apart       B. off        C. together   D. forward
45. A. tie         B. hide       C. burn       D. break
46. A. fading      B. shrinking  C. forming    D. healing
47. A. fragile     B. giant      C. rigid      D. harmful
48. A. pride       B. relief     C. doubt      D. humor
49. A. mirror      B. fence      C. lantern    D. bridge
50. A. thrive      B. collapse   C. melt       D. dry
51. A. net         B. oar        C. spade      D. compass
52. A. drop        B. freeze     C. shine      D. wilt
53. A. sink        B. heal       C. shrink     D. drift
54. A. replace     B. blame      C. cherish    D. abandon
55. A. distant     B. fragile    C. hidden     D. lasting`,
        sentences: [
          {
            id: 's_1',
            en: 'Without living roots to hold the shoreline, local fishermen worried the next summer storm would flood their low-lying cottages.',
            zh: '没有活树根稳固海岸线，当地渔民担心明年夏天的风暴会淹没他们地势低洼的小屋。',
            highlightWords: ['shoreline', 'low-lying', 'flood']
          },
          {
            id: 's_2',
            en: 'Sister Mei instructed, demonstrating how to tie a bamboo stake beside each tender shoot so rushing currents would not snap it.',
            zh: '梅姐一边指导一边示范，教大家如何在每株嫩苗旁绑上一根竹桩，好让湍急的水流不至于将其折断。',
            highlightWords: ['stake', 'current', 'snap']
          },
          {
            id: 's_3',
            en: 'There, tangled woody roots already stood waist-high, trapping drifting sand like a natural fence.',
            zh: '在那里，盘根错节的木质根系已经长到齐腰高，像一道天然栅栏般拦住了流动的泥沙。',
            highlightWords: ['tangled', 'trap', 'fence']
          },
          {
            id: 's_4',
            en: 'Seeing the living shoreline thrive right before his eyes, the fisherman fell silent for a moment, then rolled up his sleeves and picked up a spare spade.',
            zh: '亲眼看到这片生机勃勃的海岸线蓬勃生长，老渔民沉默了片刻，随即挽起袖子捡起一把备用铁锹。',
            highlightWords: ['thrive', 'sleeve', 'spade']
          },
          {
            id: 's_5',
            en: 'Even a small group of determined hands, working patiently with the tides, can turn scientific warnings into lasting hope.',
            zh: '哪怕是一小群意志坚定的双手，只要顺应潮汐耐心耕耘，也能把科学预警化作持久的希望。',
            highlightWords: ['tide', 'determined', 'lasting']
          }
        ],
        vocabNetwork: [
          {
            word: 'salt-tolerant',
            phonetic: '/ˈsɔːlt tɒlərənt/',
            textbookRef: '人教版选择性必修一 Unit 5 P50',
            polysemyAndPos: 'adj. 耐盐碱的（植物/海滩生态合成词）',
            wordFamily: 'tolerate v. 耐受，容忍；tolerance n. 耐受力',
            confusable: { pairs: 'tolerant vs. tolerable', mnemonic: 'tolerant 主动“能耐受某环境”；tolerable 被动“尚可忍受的”。' },
            synonyms: 'salt-resistant, hardy',
            antonyms: 'salt-sensitive, delicate',
            collocations: 'salt-tolerant mangroves / drought-tolerant crops'
          },
          {
            word: 'uproot',
            phonetic: '/ˌʌpˈruːt/',
            textbookRef: '人教版必修一 Unit 4 P50',
            polysemyAndPos: 'v. 连根拔起；迫使背井离乡',
            wordFamily: 'root n. 根 v. 扎根',
            confusable: { pairs: 'uproot vs. unearth', mnemonic: 'up-root（把根往上拽出）→连根拔起；un-earth→挖掘出土。' },
            synonyms: 'tear out, overturn, displace',
            antonyms: 'anchor, plant, root firmly',
            collocations: 'uprooted saplings / uproot trees'
          },
          {
            word: 'current',
            phonetic: '/ˈkʌrənt/',
            textbookRef: '人教版选择性必修四 Unit 3 P26',
            polysemyAndPos: 'n. 水流，洋流，电流；adj. 当前的',
            wordFamily: 'currently adv. 当前；currency n. 货币/流通',
            confusable: { pairs: 'current vs. torrent', mnemonic: 'current 中性“水流/洋流”；torrent 特指“汹涌山洪/激流”。' },
            synonyms: 'tide flow, stream, drift',
            antonyms: 'stagnant water',
            collocations: 'rushing currents / deep ocean currents'
          },
          {
            word: 'skeptically',
            phonetic: '/ˈskeptɪkli/',
            textbookRef: '人教版选择性必修二 Unit 1 P6',
            polysemyAndPos: 'adv. 怀疑地，半信半疑地',
            wordFamily: 'skeptical adj. 持怀疑态度的；skepticism n. 怀疑论',
            confusable: { pairs: 'skeptical vs. critical', mnemonic: 'skeptical（带着疑问不轻信）；critical（批判的/生死攸关的）。' },
            synonyms: 'doubtfully, suspiciously',
            antonyms: 'trustingly, enthusiastically',
            collocations: 'watch skeptically / remain skeptical of'
          },
          {
            word: 'thrive',
            phonetic: '/θraɪv/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'v. 茁壮成长，繁盛兴旺',
            wordFamily: 'thriving adj. 兴旺茂盛的',
            confusable: { pairs: 'thrive vs. strive', mnemonic: 'thrive 结果“欣欣向荣”；strive 过程“努力奋斗”（strive for）。' },
            synonyms: 'flourish, prosper, bloom',
            antonyms: 'wither, decline, perish',
            collocations: 'thrive along the coast / thriving ecosystem'
          },
          {
            word: 'anchor',
            phonetic: '/ˈæŋkə(r)/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'v. 扎牢稳固（幼苗/船只）；n. 锚',
            wordFamily: 'anchored adj. 稳固扎根的',
            confusable: { pairs: 'anchor vs. shelter', mnemonic: 'anchor 牢牢“固定住”；shelter 提供“遮蔽庇护”。' },
            synonyms: 'secure, plant firmly, stabilize',
            antonyms: 'uproot, loosen, wash away',
            collocations: 'anchor seedlings / anchor the shoreline'
          },
          {
            word: 'barren',
            phonetic: '/ˈbærən/',
            textbookRef: '人教版选择性必修一 Unit 3 P28',
            polysemyAndPos: 'adj. 荒芜的，贫瘠寸草不生的',
            wordFamily: 'barrenness n. 荒凉贫瘠',
            confusable: { pairs: 'barren vs. fertile', mnemonic: 'barren 联想“光秃秃 bare”→贫瘠荒芜；fertile→肥沃丰饶。' },
            synonyms: 'desolate, bare, sterile',
            antonyms: 'lush, fertile, flourishing',
            collocations: 'barren wreckage / barren mudflat'
          },
          {
            word: 'cherish',
            phonetic: '/ˈtʃerɪʃ/',
            textbookRef: '人教版必修三 Unit 1 P8',
            polysemyAndPos: 'v. 珍视，爱护，怀抱（希望/记忆）',
            wordFamily: 'cherished adj. 珍爱的',
            confusable: { pairs: 'cherish vs. perish', mnemonic: 'cherish（ch 温暖怀抱）→珍视；perish（p 灭亡）→消亡。' },
            synonyms: 'treasure, value, protect',
            antonyms: 'neglect, abandon, undervalue',
            collocations: 'cherish mangroves / cherish every moment'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Seeing the living shoreline thrive right before his eyes, the fisherman fell silent for a moment, then rolled up his sleeves and picked up a spare spade.',
            zh: '亲眼看到这片生机勃勃的海岸线蓬勃生长，老渔民沉默了片刻，随即挽起袖子捡起一把备用铁锹。',
            segments: [
              { text: 'Seeing the living shoreline thrive right before his eyes,', role: 'modifier', label: '现在分词作时间/原因状语（含感官动词宾补 thrive）' },
              { text: 'the fisherman fell silent for a moment, then rolled up his sleeves and picked up a spare spade.', role: 'trunk', label: '三连动词动作链主干（fell... rolled... and picked...）' }
            ],
            trunkSummary: 'the fisherman fell silent, rolled up his sleeves and picked up a spade',
            modifierSummary: '句首分词交代态度转变诱因，主句三连动态动词细腻刻画老渔民从怀疑到加入植树的心理外化动作。',
            gaokaoGrammarPoint: '现在分词作状语 + 三连动作链（did A, did B and did C）的叙事高分描写。',
            miniDrill: {
              prompt: '找出主句中的三个并列谓语动词及感官动词宾补。',
              answer: '主句谓语：fell, rolled, picked；感官动词 seeing 后宾补为动词原形 thrive。',
              tip: '用“沉默—挽袖—拿锹”三连短促动词，无需心理独白即可传达人物认同。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Even a small group of determined hands, working patiently with the tides, can turn scientific warnings into lasting hope.',
            zh: '哪怕是一小群意志坚定的双手，只要顺应潮汐耐心耕耘，也能把科学预警化作持久的希望。',
            segments: [
              { text: 'Even a small group of determined hands,', role: 'trunk', label: '主语（借代修辞：hands 代指志愿者）' },
              { text: 'working patiently with the tides,', role: 'modifier', label: '现在分词插入语作定语/条件状语' },
              { text: 'can turn scientific warnings into lasting hope.', role: 'trunk', label: '情态谓语与 turn... into... 结构' }
            ],
            trunkSummary: 'a small group of hands can turn scientific warnings into lasting hope',
            modifierSummary: '两逗号之间插入分词短语补充劳作方式，点睛收束气候护海主题。',
            gaokaoGrammarPoint: '主谓之间插入现在分词短语修饰主语及借代修辞（hands）。',
            miniDrill: {
              prompt: '剥离两逗号之间的插入语后，句子主语核心词与谓语是什么？',
              answer: '主语 a small group of determined hands，谓语 can turn。',
              tip: '读长句时先跳过双逗号中间的非谓语插入成分，直连主语和谓语。'
            }
          }
        ],
        questions: [
          { qNo: '41', score: 1.0, typeTag: '完形·动词分词', stem: '41', options: ['A. scattered', 'B. painted', 'C. folded', 'D. locked'], answer: 'A', evidenceQuote: 'saw shattered boat planks and uprooted saplings ___41___ across the shore.', paraphraseMap: '台风过后碎木板与被连根拔起的幼树“散落”在海岸各处 → scattered', distractors: 'painted涂漆/folded折叠/locked锁住均不合台风废墟景象。', analysis: '台风过后的泥滩上，碎船板与连根拔起的树苗散落一地，选 scattered。' },
          { qNo: '42', score: 1.0, typeTag: '完形·动词主题', stem: '42', options: ['A. harvest', 'B. replant', 'C. purchase', 'D. examine'], answer: 'B', evidenceQuote: 'joined thirty classmates from his school’s marine club to ___42___ salt-tolerant mangrove seedlings', paraphraseMap: '风灾摧毁植被后“重新栽种”耐盐红树林幼苗 → replant', distractors: 'harvest收割/purchase购买/examine检查均非护岸造林行动。', analysis: '与生物学家一起走进泥滩“补种、重栽”红树林幼苗，选 replant。' },
          { qNo: '43', score: 1.0, typeTag: '完形·名词场景', stem: '43', options: ['A. snow', 'B. sand', 'C. mud', 'D. gravel'], answer: 'C', evidenceQuote: 'sank ankle-deep into cold, sticky ___43___.', paraphraseMap: '上文 gray mudflat 与下文 tidal flat / silt 均提示深陷冰冷黏稠的“淤泥” mud', distractors: 'snow雪/gravel碎石不会 sticky 黏住鞋子；纯sand通常不形容“sticky”。', analysis: '前文交代为“gray mudflat（灰泥滩）”，走上去脚踝陷入冰冷黏稠的淤泥，选 mud。' },
          { qNo: '44', score: 1.0, typeTag: '完形·副词短语', stem: '44', options: ['A. apart', 'B. off', 'C. together', 'D. forward'], answer: 'B', evidenceQuote: 'the tidal flat made a loud, sucking sound that nearly pulled their shoes ___44___.', paraphraseMap: '淤泥发出巨大吸吮声，差点把鞋子从脚上“拽掉” → pull... off', distractors: 'pull apart撕裂/pull together齐心/pull forward向前拉均不如 pull off 贴合陷泥脱鞋。', analysis: '黏泥强大的吸力几乎要把鞋子从脚上拽下来（pull shoes off），选 off。' },
          { qNo: '45', score: 1.0, typeTag: '完形·动词语境', stem: '45', options: ['A. tie', 'B. hide', 'C. burn', 'D. break'], answer: 'A', evidenceQuote: 'demonstrating how to ___45___ a bamboo stake beside each tender shoot so rushing currents would not snap it.', paraphraseMap: '在每株嫩苗旁“绑上”一根竹桩以防激流折断', distractors: 'hide隐藏/burn焚烧/break折断完全违背护苗目的。', analysis: '为防止涨潮急流冲断嫩苗，用绳将竹桩固定绑在幼苗旁，选 tie。' },
          { qNo: '46', score: 1.0, typeTag: '完形·动词细节', stem: '46', options: ['A. fading', 'B. shrinking', 'C. forming', 'D. healing'], answer: 'C', evidenceQuote: 'blisters began ___46___ along palms unaccustomed to heavy wooden spades.', paraphraseMap: '不习惯拿沉重木锹的手掌上开始“起水泡” → forming', distractors: 'fading消退/shrinking缩小/healing愈合均与初次挖泥劳作相反。', analysis: '连续用重木锹挖泥一小时后，未曾干过重活的手掌上开始起水泡（forming），选 forming。' },
          { qNo: '47', score: 1.0, typeTag: '完形·形容词情感', stem: '47', options: ['A. fragile', 'B. giant', 'C. rigid', 'D. harmful'], answer: 'A', evidenceQuote: '"Those little green twigs look ___47___," he called out. "One high tide next month will wash the whole row away."', paraphraseMap: 'little green twigs + 一次大潮就会冲走 → 看起来“脆弱不堪” fragile', distractors: 'giant巨大/rigid坚硬/harmful有害均与后句“一冲即走”相反。', analysis: '老渔民半信半疑，觉得这些小绿枝条看上去太脆弱，选 fragile。' },
          { qNo: '48', score: 1.0, typeTag: '完形·名词心理', stem: '48', options: ['A. pride', 'B. relief', 'C. doubt', 'D. humor'], answer: 'C', evidenceQuote: 'Lin Hao wiped sweat from his brow, feeling a brief flash of ___48___, yet Sister Mei simply smiled...', paraphraseMap: '听到有经验的渔民质疑，心中闪过一丝“动摇怀疑” → doubt，与 yet 形成转折', distractors: 'pride自豪/relief宽慰/humor幽默无法与后文 yet 转折构成对比。', analysis: '面对老渔民的泼冷水，林浩心头掠过一阵短暂的动摇怀疑，而梅姐却微笑带他看前年林地，选 doubt。' },
          { qNo: '49', score: 1.0, typeTag: '完形·名词比喻', stem: '49', options: ['A. mirror', 'B. fence', 'C. lantern', 'D. bridge'], answer: 'B', evidenceQuote: 'tangled woody roots already stood waist-high, trapping drifting sand like a natural ___49___.', paraphraseMap: '盘根错节的齐腰木根拦截流沙，就像一道天然“栅栏/屏障” → fence', distractors: 'mirror镜子/lantern灯笼/bridge桥梁无拦截流沙功能。', analysis: '齐腰高的交织根系拦住随潮漂移的泥沙，宛如一道天然护栏，选 fence。' },
          { qNo: '50', score: 1.0, typeTag: '完形·动词生态', stem: '50', options: ['A. thrive', 'B. collapse', 'C. melt', 'D. dry'], answer: 'A', evidenceQuote: 'Seeing the living shoreline ___50___ right before his eyes, the fisherman fell silent...', paraphraseMap: '螃蟹穿梭、银鱼躲避海鸥，生机岸线就在眼前“蓬勃生长” → thrive', distractors: 'collapse倒塌/melt融化/dry枯竭均与前文生机勃勃景象相反。', analysis: '亲眼看到两年前种下的红树林岸线茁壮繁茂，渔民被事实打动，选 thrive。' },
          { qNo: '51', score: 1.0, typeTag: '完形·名词呼应', stem: '51', options: ['A. net', 'B. oar', 'C. spade', 'D. compass'], answer: 'C', evidenceQuote: 'rolled up his sleeves and picked up a spare ___51___.', paraphraseMap: '照应第3段 wooden spades → 拿起一把备用“铁锹”加入植树', distractors: 'net渔网/oar船桨/compass罗盘均非泥滩种树工具。', analysis: '老渔民挽起袖子拿起一把备用铁锹一起挖坑种苗，选 spade。' },
          { qNo: '52', score: 1.0, typeTag: '完形·动词景象', stem: '52', options: ['A. drop', 'B. freeze', 'C. shine', 'D. wilt'], answer: 'C', evidenceQuote: 'watched new green leaves ___52___ brightly above firmer, higher mud banks.', paraphraseMap: '半年后春天新绿叶片在稳固更高的泥岸上“闪耀泛光” → shine brightly', distractors: 'drop掉落/freeze冻住/wilt枯萎均与“new green leaves... brightly”生机景象相反。', analysis: '春假重返海湾，新抽出的嫩绿叶片在太阳下明艳生辉（shine brightly），选 shine。' },
          { qNo: '53', score: 1.0, typeTag: '完形·动词隐喻', stem: '53', options: ['A. sink', 'B. heal', 'C. shrink', 'D. drift'], answer: 'B', evidenceQuote: 'The battered coast had begun to ___53___.', paraphraseMap: '受台风重创（battered）的海岸已经开始“愈合修复” → heal', distractors: 'sink下沉/shrink萎缩/drift漂移均属消极结果。', analysis: '经历了风暴撕裂的海岸在红树林根系保护下已开始自我愈合，选 heal。' },
          { qNo: '54', score: 1.0, typeTag: '完形·动词态度', stem: '54', options: ['A. replace', 'B. blame', 'C. cherish', 'D. abandon'], answer: 'C', evidenceQuote: 'why coastal towns ___54___ mangroves as nature’s living seawalls.', paraphraseMap: '沿海城镇把红树林当作天然活海堤来“珍视爱护” → cherish', distractors: 'replace替代/blame责怪/abandon抛弃均违背主旨。', analysis: '林浩深刻理解为何沿海城镇如此珍视红树林，选 cherish。' },
          { qNo: '55', score: 1.0, typeTag: '完形·形容词升华', stem: '55', options: ['A. distant', 'B. fragile', 'C. hidden', 'D. lasting'], answer: 'D', evidenceQuote: 'can turn scientific warnings into ___55___ hope.', paraphraseMap: '扎根海岸、护佑家园的“持久”希望 → lasting', distractors: 'distant遥远的/fragile脆弱的/hidden隐藏的均不如 lasting 契合长久生态守护。', analysis: '与红树林长期稳固海岸线呼应，青年志愿行动将科学预警转化为持久的希望，选 lasting。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 气候护海写译迁移 1',
            source: '红树林生态系统能够吸收风暴冲击并减缓海岸侵蚀。',
            reference: 'Mangrove ecosystems can absorb storm energy and slow down coastal erosion.',
            keyPoints: [
              { label: 'absorb', patterns: ['absorb'] },
              { label: 'slow down', patterns: ['slow down'] }
            ]
          },
          {
            directionLabel: '汉译英 · 气候护海写译迁移 2',
            source: '志愿者们通过补种耐盐树苗，把科学预警化作了切实行动。',
            reference: 'By replanting salt-tolerant seedlings, the volunteers turned scientific warnings into concrete action.',
            keyPoints: [
              { label: 'turn scientific warnings into concrete action', patterns: ['concrete action'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Grammar Cloze (charity_community)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'charity_community',
        title: 'Mobile Eye-Care Vans Serving Remote Highland Villages',
        stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。
Every Tuesday at dawn, two bright-blue vans loaded with vision-testing equipment wind up narrow mountain switchbacks in western Sichuan. Known locally ___56___ the "Bright Horizon Fleet," the mobile clinics bring free eye exams and custom glasses to remote highland townships where the nearest hospital lies hours away.

Inside each solar-powered van, volunteer optometrists work quickly so villagers do not have to miss afternoon farm chores. Before noon, elderly herders sit patiently while young doctors check lens prescriptions using portable scanners ___57___ (develop) by a medical team in Chengdu. For simple reading glasses, on-board lens cutters can grind and fit a finished pair in less than forty minutes, ___58___ (allow) farmers to walk home with clear sight the very same day.

Last autumn, the fleet expanded its service ___59___ (include) primary school classrooms after screening tests showed many third-graders squinting at chalkboards. Teacher Tashi recalled one quiet nine-year-old boy ___60___ had always hidden at the back row during reading class. Once fitted with lightweight blue frames, he stared at the blackboard in amazement and whispered, "I never knew the letters had such sharp ___61___ (edge)."

So far, the volunteer teams ___62___ (reach) more than 400 highland settlements, distributing over 12,000 pairs of free glasses. Local nurses also receive basic training so they can recognize early signs of eye disease and arrange timely follow-up visits ___63___ county clinics.

Though highland winds often dust the van windows with fine sand, the drivers say warm bowls of butter tea offered by grateful villagers make every steep mile ___64___ (true) rewarding. Small mobile clinics may look modest beside city towers, yet they prove that dedicated care can bridge ___65___ widest geographic divide.`,
        sentences: [
          {
            id: 's_1',
            en: 'Known locally as the "Bright Horizon Fleet," the mobile clinics bring free eye exams and custom glasses to remote highland townships where the nearest hospital lies hours away.',
            zh: '被当地人称为“光明视界车队”的流动诊所，为最近的医院也在数小时车程之外的偏远高原乡镇送去免费验光与定制眼镜。',
            highlightWords: ['mobile', 'custom', 'remote']
          },
          {
            id: 's_2',
            en: 'For simple reading glasses, on-board lens cutters can grind and fit a finished pair in less than forty minutes, allowing farmers to walk home with clear sight the very same day.',
            zh: '对于普通老花镜，车载磨片机不到四十分钟就能打磨配好一副成品，让农牧民当天就能带着清晰的视力走回家。',
            highlightWords: ['grind', 'fit', 'sight']
          },
          {
            id: 's_3',
            en: 'Teacher Tashi recalled one quiet nine-year-old boy who had always hidden at the back row during reading class.',
            zh: '扎西老师回忆起一个安静的九岁男孩，此前在阅读课上总是躲在最后一排。',
            highlightWords: ['recall', 'quiet', 'row']
          },
          {
            id: 's_4',
            en: 'So far, the volunteer teams have reached more than 400 highland settlements, distributing over 12,000 pairs of free glasses.',
            zh: '截至目前，志愿服务队已抵达400余个高原聚居点，免费发放眼镜超过一万两千副。',
            highlightWords: ['settlement', 'distribute', 'volunteer']
          },
          {
            id: 's_5',
            en: 'Small mobile clinics may look modest beside city towers, yet they prove that dedicated care can bridge the widest geographic divide.',
            zh: '比起城市高楼大厦，小小的流动诊所或许显得朴素，却证明了全心投入的关爱能够跨越最宽广的地理阻隔。',
            highlightWords: ['modest', 'dedicated', 'divide']
          }
        ],
        vocabNetwork: [
          {
            word: 'mobile',
            phonetic: '/ˈməʊbaɪl/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'adj. 流动的，可移动车载的；n. 移动电话',
            wordFamily: 'mobility n. 流动性，活动能力；mobilize v. 动员',
            confusable: { pairs: 'mobile vs. stable', mnemonic: 'mob-（移动）→可移动的；st-able（站稳）→稳定的。' },
            synonyms: 'portable, traveling, roving',
            antonyms: 'stationary, fixed, permanent',
            collocations: 'mobile clinics / mobile eye-care vans'
          },
          {
            word: 'prescription',
            phonetic: '/prɪˈskrɪpʃn/',
            textbookRef: '人教版选择性必修二 Unit 5 P52',
            polysemyAndPos: 'n. 验光度数，医生处方',
            wordFamily: 'prescribe v. 开处方，规定',
            confusable: { pairs: 'prescription vs. description', mnemonic: 'pre-scribe（提前开方配镜）→处方/度数；de-scribe→描写。' },
            synonyms: 'optical formula, medical order',
            antonyms: 'over-the-counter guess',
            collocations: 'check lens prescriptions / follow a prescription'
          },
          {
            word: 'portable',
            phonetic: '/ˈpɔːtəbl/',
            textbookRef: '人教版选择性必修一 Unit 2 P16',
            polysemyAndPos: 'adj. 便携式的，轻便易带的',
            wordFamily: 'portability n. 便携性；transport v. 运输',
            confusable: { pairs: 'portable vs. affordable', mnemonic: 'port-（搬运，如 airport）→便携的；afford-（买得起）→负担得起的。' },
            synonyms: 'handheld, compact, lightweight',
            antonyms: 'bulky, fixed, stationary',
            collocations: 'portable scanners / portable equipment'
          },
          {
            word: 'squint',
            phonetic: '/skwɪnt/',
            textbookRef: '人教版必修一 Unit 2 P26',
            polysemyAndPos: 'v. 眯起眼睛看（因近视或强光）',
            wordFamily: 'squint n. 眯眼看',
            confusable: { pairs: 'squint vs. stare', mnemonic: 'squint 是“费力眯着眼看”；stare 是“睁大眼睛盯住看”。' },
            synonyms: 'peer, narrow one’s eyes',
            antonyms: 'gaze clearly, widen eyes',
            collocations: 'squint at chalkboards / squint in bright sun'
          },
          {
            word: 'distribute',
            phonetic: '/dɪˈstrɪbjuːt/',
            textbookRef: '人教版选择性必修四 Unit 4 P40',
            polysemyAndPos: 'v. 分发，派送（物资/眼镜）；分布',
            wordFamily: 'distribution n. 分发，分布；distributor n. 分销商',
            confusable: { pairs: 'distribute vs. contribute', mnemonic: 'dis-tribute（向四面八方分下去）→分发；con-tribute（共同往里献出）→贡献。' },
            synonyms: 'hand out, deliver, supply',
            antonyms: 'collect, withhold, hoard',
            collocations: 'distribute free glasses / distribute aid'
          },
          {
            word: 'settlement',
            phonetic: '/ˈsetlmənt/',
            textbookRef: '人教版必修三 Unit 3 P28',
            polysemyAndPos: 'n. 聚居点，村落；协议解决',
            wordFamily: 'settle v. 定居，解决；settler n. 定居者',
            confusable: { pairs: 'settlement vs. statement', mnemonic: 'settle（安顿定居）→聚居点；state（陈述）→声明陈述。' },
            synonyms: 'community, village, outpost',
            antonyms: 'wilderness, uninhabited zone',
            collocations: 'highland settlements / reach a settlement'
          },
          {
            word: 'dedicated',
            phonetic: '/ˈdedɪkeɪtɪd/',
            textbookRef: '人教版选择性必修一 Unit 1 P4',
            polysemyAndPos: 'adj. 全心奉献的，敬业的',
            wordFamily: 'dedicate v. 奉献；dedication n. 奉献精神',
            confusable: { pairs: 'dedicated vs. delicate', mnemonic: 'dedicate（全心献出）→敬业奉献；delicate→娇嫩精致的。' },
            synonyms: 'devoted, committed, selfless',
            antonyms: 'indifferent, half-hearted',
            collocations: 'dedicated care / be dedicated to serving'
          },
          {
            word: 'rewarding',
            phonetic: '/rɪˈwɔːdɪŋ/',
            textbookRef: '人教版必修二 Unit 4 P44',
            polysemyAndPos: 'adj. 值得的，有意义且令人满足的',
            wordFamily: 'reward n. 报酬，回报 v. 奖赏',
            confusable: { pairs: 'rewarding vs. demanding', mnemonic: 'rewarding 强调“收获充实感”；demanding 强调“费心费力要求高”。' },
            synonyms: 'fulfilling, worthwhile, gratifying',
            antonyms: 'fruitless, thankless, pointless',
            collocations: 'truly rewarding / a rewarding volunteer trip'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Known locally as the "Bright Horizon Fleet," the mobile clinics bring free eye exams and custom glasses to remote highland townships where the nearest hospital lies hours away.',
            zh: '被当地人称为“光明视界车队”的流动诊所，为最近的医院也在数小时车程之外的偏远高原乡镇送去免费验光与定制眼镜。',
            segments: [
              { text: 'Known locally as the "Bright Horizon Fleet,"', role: 'modifier', label: '过去分词短语作状语' },
              { text: 'the mobile clinics bring free eye exams and custom glasses to remote highland townships', role: 'trunk', label: '主句核心主干' },
              { text: 'where the nearest hospital lies hours away.', role: 'clause', label: 'where 引导定语从句修饰 townships' }
            ],
            trunkSummary: 'the mobile clinics bring exams and glasses to highland townships',
            modifierSummary: 'Known as... 在句首简洁交代车队称呼；句尾 where 从句具体渲染当地医疗可及性之艰。',
            gaokaoGrammarPoint: 'Known as 过去分词作状语与地点先行词后 where 定语从句的搭配。',
            miniDrill: {
              prompt: '为什么句首用 Known 而不是 Knowing？',
              answer: '逻辑主语 the mobile clinics 与 know 之间为被动关系（被当地人称作），故用过去分词 Known。',
              tip: '固定搭配 be known as 在句首作状语时省略 be 动词，直接用 Known as...。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'For simple reading glasses, on-board lens cutters can grind and fit a finished pair in less than forty minutes, allowing farmers to walk home with clear sight the very same day.',
            zh: '对于普通老花镜，车载磨片机不到四十分钟就能打磨配好一副成品，让农牧民当天就能带着清晰的视力走回家。',
            segments: [
              { text: 'For simple reading glasses,', role: 'modifier', label: '对象范围介短' },
              { text: 'on-board lens cutters can grind and fit a finished pair in less than forty minutes,', role: 'trunk', label: '主句核心主干' },
              { text: 'allowing farmers to walk home with clear sight the very same day.', role: 'modifier', label: '现在分词作结果状语（allow sb to do）' }
            ],
            trunkSummary: 'on-board lens cutters can grind and fit a finished pair',
            modifierSummary: '句尾 allowing... 分词短语紧接时间效率（不到四十分钟），直观体现便民价值。',
            gaokaoGrammarPoint: '现在分词短语作自然结果状语（allowing sb to do）的公益新闻高频句式。',
            miniDrill: {
              prompt: '本句中 finished 与 allowing 分别作什么成分？为什么形式不同？',
              answer: 'finished 为过去分词作前置定语修饰 pair（被动完成，“配制好的”）；allowing 为现在分词作结果状语（主动产生的结果）。',
              tip: '前置单个分词看与所修饰名词关系，句尾逗号分词看与前面整句话的主被动逻辑。'
            }
          }
        ],
        questions: [
          { qNo: '56', score: 1.5, typeTag: '语法填空·固定介词', stem: '56', answer: 'as', evidenceQuote: 'Known locally ___56___ the "Bright Horizon Fleet,"', paraphraseMap: '固定搭配 (be) known as 被称为……', distractors: 'known for 因……闻名；known to 为……所知，此处后接称号名，故只能用 as。', analysis: '句首过去分词短语源自 be known as（作为……而闻名/被称为），后接车队名称，故填介词 as。' },
          { qNo: '57', score: 1.5, typeTag: '语法填空·非谓语定语', stem: '57 (develop)', answer: 'developed', evidenceQuote: 'using portable scanners ___57___ (develop) by a medical team in Chengdu.', paraphraseMap: 'scanners 与 develop 之间为被动关系，且后有 by 引出施动者 → 过去分词作后置定语', distractors: '不可用 developing 或 to develop。', analysis: '先行名词 scanners 与动词 develop 之间为被动关系，且有 by 短语提示，故填过去分词 developed 作后置定语。' },
          { qNo: '58', score: 1.5, typeTag: '语法填空·非谓语结果状语', stem: '58 (allow)', answer: 'allowing', evidenceQuote: 'grind and fit a finished pair in less than forty minutes, ___58___ (allow) farmers to walk home...', paraphraseMap: '逗号后表示前面整件事带来的自然结果 → 现在分词 allowing', distractors: '不可用谓语 allows 或不定式（除非意外结果用 only to）。', analysis: '前面句子主谓宾完整且无连词，逗号后用现在分词 allowing 表自然而然的积极结果，故填 allowing。' },
          { qNo: '59', score: 1.5, typeTag: '语法填空·不定式作目的状语', stem: '59 (include)', answer: 'to include', evidenceQuote: 'the fleet expanded its service ___59___ (include) primary school classrooms', paraphraseMap: '扩大服务范围的“目的是”覆盖小学课堂 → 不定式表目的', distractors: '不可用 including 作伴随，因其表达扩展服务以涵盖新对象。', analysis: 'expand sth to do sth 表示“拓展某项服务以涵盖……”，用不定式表目的，故填 to include。' },
          { qNo: '60', score: 1.5, typeTag: '语法填空·定语从句', stem: '60', answer: 'who/that', evidenceQuote: 'recalled one quiet nine-year-old boy ___60___ had always hidden at the back row', paraphraseMap: '限制性定语从句指代人（boy）且在从句中作主语 → who 或 that', distractors: '不可填 which 或 whom。', analysis: '先行词为 one quiet nine-year-old boy，关系词在从句中作主语，故填 who（或 that）。' },
          { qNo: '61', score: 1.5, typeTag: '语法填空·名词复数', stem: '61 (edge)', answer: 'edges', evidenceQuote: 'I never knew the letters had such sharp ___61___ (edge).', paraphraseMap: 'letters 为复数，每个字母有多个笔画边缘 → 可数名词复数 edges', distractors: 'such 后无不定冠词 a，不可用单数 edge。', analysis: 'edge 为可数名词，空前有 such sharp 而无冠词 a，且指多个字母的轮廓边缘，故填复数 edges。' },
          { qNo: '62', score: 1.5, typeTag: '语法填空·现在完成时', stem: '62 (reach)', answer: 'have reached', evidenceQuote: 'So far, the volunteer teams ___62___ (reach) more than 400 highland settlements', paraphraseMap: '时间状语 So far 与主语复数 teams 搭配 → 现在完成时 have reached', distractors: 'teams 为复数，不可填 has reached。', analysis: '句首标志词 So far（迄今为止）要求主句用现在完成时，主语 teams 为复数，故填 have reached。' },
          { qNo: '63', score: 1.5, typeTag: '语法填空·介词搭配', stem: '63', answer: 'at/in', evidenceQuote: 'arrange timely follow-up visits ___63___ county clinics.', paraphraseMap: '在县级诊所安排复诊 → 地点小机构用介词 at 或 in', distractors: '不可用 on 或 for。', analysis: '表示“在县级诊所”进行复诊，填地点介词 at（或 in）。' },
          { qNo: '64', score: 1.5, typeTag: '语法填空·词性转换副词', stem: '64 (true)', answer: 'truly', evidenceQuote: 'make every steep mile ___64___ (true) rewarding.', paraphraseMap: '修饰形容词 rewarding 需用副词形式 → truly（去 e 加 ly）', distractors: '注意拼写去 e，不可误拼为 truely。', analysis: '修饰形容词 rewarding 作程度状语需用副词，true 变副词去 e 加 ly，故填 truly。' },
          { qNo: '65', score: 1.5, typeTag: '语法填空·定冠词最高级', stem: '65', answer: 'the', evidenceQuote: 'can bridge ___65___ widest geographic divide.', paraphraseMap: '形容词最高级 widest 前须加定冠词 the', distractors: '不可漏填或误填 a。', analysis: '形容词最高级 widest 修饰单数名词 divide，其前须用定冠词 the，故填 the。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 志愿公益写译迁移 1',
            source: '通过日常点滴善举传递温暖，志愿医生让偏远社区充满温情。',
            reference: 'Passing on warmth through everyday acts, volunteer doctors bring care to remote communities.',
            keyPoints: [
              { label: 'pass on warmth', patterns: ['warmth'] }
            ]
          },
          {
            directionLabel: '汉译英 · 志愿公益写译迁移 2',
            source: '全心投入的公益服务给身边的人带来了深远的正向改变。',
            reference: 'Dedicated community service makes a lasting difference to those around us.',
            keyPoints: [
              { label: 'make a lasting difference', patterns: ['difference'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Applied Writing (sports_teamwork, senior_en_c34_i4)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i4',
        topicKey: 'sports_teamwork',
        title: 'English Commentary Praising School Relay Volunteers',
        stem_text: `假定你是李华，你校英文报“Campus Voices”栏目正在征集秋季校运会人物特写。请你写一篇短文，赞扬在4×100米接力赛等赛事期间默默奉献的“校园接力志愿服务队”（School Relay Volunteers），内容包括：
1. 志愿团队的具体服务工作；
2. 一个令你印象深刻的感人细节；
3. 对团队协作与体育精神的感悟。
注意：
1. 写作词数应为 80 左右；
2. 请按如下格式在答题卡的相应位置作答。
Unsung Heroes Beside the Track
_____________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'While student sprinters stole the spotlight during last week’s autumn sports meet, our School Relay Volunteers worked quietly behind the scenes to keep every track event running smoothly.',
            zh: '上周秋季运动会上短跑健儿们成为全场焦点时，我们的校园接力志愿服务队却在幕后默默付出，保障每一项径赛顺畅运转。',
            highlightWords: ['spotlight', 'behind the scenes', 'smoothly']
          },
          {
            id: 's_2',
            en: 'Stationed at all four handover zones, they checked lane markers, handed out fresh batons, and guided excited runners safely clear of incoming tracks.',
            zh: '他们驻守在全部四个接力区，核对跑道标记、发放接力棒，并引导兴奋的选手安全撤离后续跑道。',
            highlightWords: ['station', 'handover', 'baton']
          },
          {
            id: 's_3',
            en: 'What moved me most happened moments before the senior 4×100-meter final when a sudden gust blew away two lane number cards.',
            zh: '最令我动容的一幕发生在高三4×100米决赛前几分钟，当时一阵突如其来的阵风吹走了两张道次牌。',
            highlightWords: ['gust', 'lane', 'final']
          },
          {
            id: 's_4',
            en: 'Without hesitation, two volunteers sprinted across the grass, recovered the cards, and knelt on the warm asphalt to re-tape them cleanly within thirty seconds.',
            zh: '两位志愿者毫不犹豫地飞奔穿过草坪捡回卡片，跪在晒暖的塑胶跑道边，在三十秒内利落地重新贴牢。',
            highlightWords: ['hesitation', 'sprint', 'asphalt']
          },
          {
            id: 's_5',
            en: 'Their seamless coordination reminded every spectator that true sportsmanship belongs not only to medal winners, but also to the united hands holding the track together.',
            zh: '他们天衣无缝的配合提醒着每位观众：真正的体育精神不仅属于奖牌得主，更属于团结托起整条跑道的每一双手。',
            highlightWords: ['seamless', 'coordination', 'sportsmanship']
          }
        ],
        vocabNetwork: [
          {
            word: 'spotlight',
            phonetic: '/ˈspɒtlaɪt/',
            textbookRef: '人教版必修二 Unit 5 P56',
            polysemyAndPos: 'n. 聚光灯，全场焦点',
            wordFamily: 'spotlight v. 重点突出报道',
            confusable: { pairs: 'spotlight vs. highlight', mnemonic: 'steal the spotlight“抢占聚光灯焦点”；highlight“最精彩部分/标亮”。' },
            synonyms: 'center stage, limelight, attention',
            antonyms: 'background, obscurity',
            collocations: 'steal the spotlight / stay out of the spotlight'
          },
          {
            word: 'station',
            phonetic: '/ˈsteɪʃn/',
            textbookRef: '人教版选择性必修四 Unit 4 P38',
            polysemyAndPos: 'v. 驻守，把……部署在岗位（熟词生义）；n. 站点',
            wordFamily: 'stationary adj. 静止固定的',
            confusable: { pairs: 'stationary vs. stationery', mnemonic: 'a-表“站住不动”→静止；e-表“信纸 pen/paper”→文具。' },
            synonyms: 'post, assign, position',
            antonyms: 'withdraw, dismiss',
            collocations: 'stationed at handover zones / volunteer station'
          },
          {
            word: 'handover',
            phonetic: '/ˈhændəʊvə(r)/',
            textbookRef: '人教版必修一 Unit 3 P40',
            polysemyAndPos: 'n. 接力棒交接，工作交接',
            wordFamily: 'hand over v. 移交，传递',
            confusable: { pairs: 'handover vs. leftover', mnemonic: 'handover 接力“交接”；leftover“剩余物品”。' },
            synonyms: 'baton pass, relay exchange, transfer',
            antonyms: 'drop, fumble',
            collocations: 'handover zone / smooth baton handover'
          },
          {
            word: 'baton',
            phonetic: '/ˈbætɒn/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'n. 接力棒；乐队指挥棒',
            wordFamily: 'pass the baton 传递接力棒/传承使命',
            confusable: { pairs: 'baton vs. button', mnemonic: 'baton 体育赛场“接力棒”；button 衣服或设备“纽扣/按钮”。' },
            synonyms: 'relay stick, wand',
            antonyms: 'finish tape',
            collocations: 'hand out batons / drop the baton'
          },
          {
            word: 'hesitation',
            phonetic: '/ˌhezɪˈteɪʃn/',
            textbookRef: '人教版必修三 Unit 5 P56',
            polysemyAndPos: 'n. 犹豫，迟疑',
            wordFamily: 'hesitate v. 犹豫；hesitant adj. 犹豫的',
            confusable: { pairs: 'without hesitation vs. without exception', mnemonic: 'without hesitation“毫不犹豫”；without exception“无一例外”。' },
            synonyms: 'delay, pause, uncertainty',
            antonyms: 'readiness, promptness, resolve',
            collocations: 'without hesitation / show no hesitation'
          },
          {
            word: 'seamless',
            phonetic: '/ˈsiːmləs/',
            textbookRef: '人教版选择性必修二 Unit 4 P42',
            polysemyAndPos: 'adj. 天衣无缝的，无缝衔接的',
            wordFamily: 'seam n. 接缝；seamlessly adv. 顺畅无缝地',
            confusable: { pairs: 'seamless vs. endless', mnemonic: 'seam-less（没有接缝破绽的）→无缝默契的；end-less→无止境的。' },
            synonyms: 'smooth, coordinated, flawless',
            antonyms: 'clumsy, disjointed, chaotic',
            collocations: 'seamless coordination / seamless transition'
          },
          {
            word: 'sportsmanship',
            phonetic: '/ˈspɔːtsmənʃɪp/',
            textbookRef: '人教版必修一 Unit 3 P44',
            polysemyAndPos: 'n. 体育精神，公平风度与赛场风尚',
            wordFamily: 'sportsman n. 运动员；sporting adj. 体育的',
            confusable: { pairs: 'sportsmanship vs. scholarship', mnemonic: '后缀 -ship 表抽象品质或资格：体育精神 vs. 奖学金。' },
            synonyms: 'fair play, team spirit, athletic honor',
            antonyms: 'unsporting conduct, selfishness',
            collocations: 'true sportsmanship / display sportsmanship'
          },
          {
            word: 'spectator',
            phonetic: '/spekˈteɪtə(r)/',
            textbookRef: '人教版选择性必修三 Unit 1 P8',
            polysemyAndPos: 'n. 赛场观众，旁观者',
            wordFamily: 'spectacle n. 壮观场面；spectacular adj. 壮观的',
            confusable: { pairs: 'spectator vs. inspector', mnemonic: 'spect-（看）：spectator 体育赛事“观众”；inspector 督察“检查员”。' },
            synonyms: 'viewer, onlooker, crowd member',
            antonyms: 'competitor, participant',
            collocations: 'cheering spectators / remind every spectator'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Stationed at all four handover zones, they checked lane markers, handed out fresh batons, and guided excited runners safely clear of incoming tracks.',
            zh: '他们驻守在全部四个接力区，核对跑道标记、发放接力棒，并引导兴奋的选手安全撤离后续跑道。',
            segments: [
              { text: 'Stationed at all four handover zones,', role: 'modifier', label: '过去分词短语作地点/状态状语' },
              { text: 'they checked lane markers, handed out fresh batons, and guided excited runners safely clear of incoming tracks.', role: 'trunk', label: '三连动词谓语主干' }
            ],
            trunkSummary: 'they checked markers, handed out batons, and guided runners',
            modifierSummary: '句首被动分词 Stationed at... 替代繁琐从句，三连具体动词立体还原志愿者分工职责。',
            gaokaoGrammarPoint: '过去分词短语作状语（be stationed at 简略式）与三连动宾结构。',
            miniDrill: {
              prompt: '为什么句首用 Stationed 而不用 Stationing？',
              answer: '逻辑主语 they（志愿者）与 station（派驻、安排位置）之间是被动关系（be stationed at），故用过去分词。',
              tip: '“被安排驻扎某处”常用固定结构 Stationed at + 地点。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Their seamless coordination reminded every spectator that true sportsmanship belongs not only to medal winners, but also to the united hands holding the track together.',
            zh: '他们天衣无缝的配合提醒着每位观众：真正的体育精神不仅属于奖牌得主，更属于团结托起整条跑道的每一双手。',
            segments: [
              { text: 'Their seamless coordination reminded every spectator', role: 'trunk', label: '主句主谓宾' },
              { text: 'that true sportsmanship belongs not only to medal winners, but also to the united hands', role: 'clause', label: 'that 宾语从句（含 not only... but also...）' },
              { text: 'holding the track together.', role: 'modifier', label: '现在分词作后置定语修饰 hands' }
            ],
            trunkSummary: 'Their coordination reminded every spectator that sportsmanship belongs to both winners and volunteers',
            modifierSummary: '用 not only... but also... 对比结构与现在分词定语实现结尾高分主题升华。',
            gaokaoGrammarPoint: 'remind sb that... 宾语从句中嵌入 not only to... but also to... 介词平行结构。',
            miniDrill: {
              prompt: '为什么 but also 后面必须保留介词 to？',
              answer: 'belong to 为固定搭配，not only 与 but also 连接两个平行的介词短语（to medal winners 与 to the united hands），故须保持结构对称。',
              tip: '写作使用 not only... but also... 时，务必核对前后介词、不定式或词性是否完全对齐。'
            }
          }
        ],
        modelEssay: {
          en: `Unsung Heroes Beside the Track

While student sprinters stole the spotlight during last week's autumn sports meet, our School Relay Volunteers worked quietly behind the scenes to keep every track event running smoothly. Stationed at all four handover zones, they checked lane markers, handed out fresh batons, and guided excited runners safely clear of incoming tracks.

What moved me most happened moments before the senior 4×100-meter final when a sudden gust blew away two lane number cards. Without hesitation, two volunteers sprinted across the grass, recovered the cards, and knelt on the warm asphalt to re-tape them cleanly within thirty seconds.

Their seamless coordination reminded every spectator that true sportsmanship belongs not only to medal winners, but also to the united hands holding the track together.`,
          zh: `跑道旁的无名英雄

上周秋季运动会上短跑健儿们成为全场焦点时，我们的校园接力志愿服务队却在幕后默默付出，保障每一项径赛顺畅运转。他们驻守在全部四个接力区，核对跑道标记、发放接力棒，并引导兴奋的选手安全撤离后续跑道。

最令我动容的一幕发生在高三4×100米决赛前几分钟，当时一阵突如其来的阵风吹走了两张道次牌。两位志愿者毫不犹豫地飞奔穿过草坪捡回卡片，跪在晒暖的塑胶跑道边，在三十秒内利落地重新贴牢。

他们天衣无缝的配合提醒着每位观众：真正的体育精神不仅属于奖牌得主，更属于团结托起整条跑道的每一双手。`
        },
        writingAnalysis: {
          promptBreakdown: '本篇为校报人物短评/特写（应用文写作）。赞扬对象是“校园接力志愿服务队”。须覆盖三要点：①具体职责（守接力区、核标志、发接力棒、疏导撤离）；②一个印象深刻的现场感人细节（如决赛前大风吹走道次牌，志愿者飞奔捡回并在三十秒内跪地贴牢）；③体育精神与团队协作感悟。须避免空泛套话，用精准动词与画面细节取胜。',
          structurePlan: [
            '第一段（总起职责）：While 对比聚光灯下的选手与幕后志愿者 + Stationed at... 三连动作概括具体服务。',
            '第二段（高光特写）：What moved me most... 主语从句引出“阵风吹跑道次牌—飞奔跪地30秒贴回”微细节。',
            '第三段（主旨升华）：用 not only... but also... 点明“体育精神属于奖牌得主，更属于托举赛道的团结之手”。'
          ],
          scoringPoints: [
            '高级非谓语与从句自然嵌入：While 让步对比、Stationed at... 过去分词状语、What moved me most 主语从句。',
            '精准细节动词链：sprinted across, recovered, knelt, re-tape cleanly 画面感极强。',
            '全篇约 115 词，紧扣“80词左右”考场高分篇幅。'
          ],
          modelEssay: {
            en: `Unsung Heroes Beside the Track

While student sprinters stole the spotlight during last week's autumn sports meet, our School Relay Volunteers worked quietly behind the scenes to keep every track event running smoothly. Stationed at all four handover zones, they checked lane markers, handed out fresh batons, and guided excited runners safely clear of incoming tracks.

What moved me most happened moments before the senior 4×100-meter final when a sudden gust blew away two lane number cards. Without hesitation, two volunteers sprinted across the grass, recovered the cards, and knelt on the warm asphalt to re-tape them cleanly within thirty seconds.

Their seamless coordination reminded every spectator that true sportsmanship belongs not only to medal winners, but also to the united hands holding the track together.`,
            zh: `跑道旁的无名英雄

上周秋季运动会上短跑健儿们成为全场焦点时，我们的校园接力志愿服务队却在幕后默默付出，保障每一项径赛顺畅运转。他们驻守在全部四个接力区，核对跑道标记、发放接力棒，并引导兴奋的选手安全撤离后续跑道。

最令我动容的一幕发生在高三4×100米决赛前几分钟，当时一阵突如其来的阵风吹走了两张道次牌。两位志愿者毫不犹豫地飞奔穿过草坪捡回卡片，跪在晒暖的塑胶跑道边，在三十秒内利落地重新贴牢。

他们天衣无缝的配合提醒着每位观众：真正的体育精神不仅属于奖牌得主，更属于团结托起整条跑道的每一双手。`
          }
        },
        templateFramework: [
          {
            section: '第一段：对比引入与具体分工',
            zhTip: '用 While 形成“台前选手 vs 幕后志愿者”反差，并用三连动词交代具体服务。',
            patterns: [
              'While ... stole the spotlight during ..., our volunteers worked quietly behind the scenes to ...',
              'Stationed at ..., they checked ..., handed out ..., and guided ...'
            ]
          },
          {
            section: '第二段：典型突发细节刻画',
            zhTip: '用“主语从句 + 突发状况 + 迅速行动动词链”打造新闻特写瞬间。',
            patterns: [
              'What moved me most happened moments before ... when ...',
              'Without hesitation, two volunteers sprinted across ..., recovered ..., and knelt to ... within seconds.'
            ]
          },
          {
            section: '第三段：体育精神点题升华',
            zhTip: '将志愿服务与团队协作、体育精神打通。',
            patterns: [
              'Their seamless coordination reminded every spectator that true sportsmanship belongs not only to ..., but also to ...'
            ]
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 赛场协作写译迁移 1',
            source: '团队协作与无私风尚往往比个人奖牌更闪耀。',
            reference: 'Teamwork and selfless sportsmanship often outshine individual medals.',
            keyPoints: [
              { label: 'outshine', patterns: ['outshine'] },
              { label: 'sportsmanship', patterns: ['sportsmanship'] }
            ]
          },
          {
            directionLabel: '汉译英 · 赛场协作写译迁移 2',
            source: '志愿者在接力区默契配合，确保赛事顺利进行。',
            reference: 'Volunteers coordinated smoothly at the handover zones to keep the race running smoothly.',
            keyPoints: [
              { label: 'coordinate smoothly', patterns: ['coordinat'] }
            ]
          }
        ]
      },

      // =========================================================
      // Set 14 - Continuation Writing (campus_growth)
      // =========================================================
      {
        q_id: 'qb_en_hb_s14_09',
        sectionKey: 'continuation_writing',
        topicKey: 'campus_growth',
        title: 'Discovering a Torn Sketchbook Left Behind in the Art Room Before Graduation',
        stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。
Three days before senior high graduation, afternoon sunlight slanted across chalk dust in the top-floor art studio. As class tidy-up monitor, Su Han stayed behind after the final bell to sort donated brushes and stack old wooden easels against the wall. Most classmates had already gone downstairs to sign yearbooks and take photos beneath the sycamore trees.

Sliding a heavy easel aside, Su Han noticed a thick, spiral-bound sketchbook wedged behind the baseboard. Its dark blue cover was torn at one corner and faintly marked by rainwater stains. Curious, she blew off the dust and flipped through the first few pages.

Instead of still-life fruit bowls, every sheet held quick, tender pencil portraits of quiet campus moments: the night security guard pouring tea from a dented thermos, golden sunset light falling across the biology lab window, and on the third-to-last page, a girl with a high ponytail hunched intently over an oil-pastel landscape. Su Han froze—that girl was herself, sketched during last October's rain-soaked autumn painting camp.

She turned to the back cover, finding only two faded ink initials: "C.Z." Immediately, her mind jumped to Chen Zhe, the quiet transfer student who had joined their art club last September and abruptly withdrawn from school two months later when his father's job relocated to another province. Chen Zhe had barely spoken five sentences during club meetings, always sitting by the back window before slipping out early.

Su Han turned to the final sheet. Half the page showed a delicate unfinished pencil sketch of the graduation stage, with the corner lightly rubbed out and a smudge of eraser crumbs still resting in the crease.

注意：
1. 续写词数应为 150 左右；
2. 请按如下格式在答题卡的相应位置作答。
Paragraph 1:
Curious about the half-finished portrait on the last page, Su Han carefully slipped the sketchbook into her schoolbag and hurried to the art teacher's office.
_____________________________________________________________________________________
Paragraph 2:
On graduation morning, a familiar figure stepped quietly through the art room doorway.
_____________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'Three days before senior high graduation, afternoon sunlight slanted across chalk dust in the top-floor art studio.',
            zh: '距离高中毕业还有三天，午后的阳光斜斜洒过顶楼美术教室里漂浮的粉笔灰。',
            highlightWords: ['graduation', 'slant', 'studio']
          },
          {
            id: 's_2',
            en: 'Instead of still-life fruit bowls, every sheet held quick, tender pencil portraits of quiet campus moments: the night security guard pouring tea from a dented thermos, golden sunset light falling across the biology lab window, and on the third-to-last page, a girl with a high ponytail hunched intently over an oil-pastel landscape.',
            zh: '画本里没有静物果盘，每一页都画着校园里安静瞬间的温柔铅笔速写：从凹痕保温杯倒茶的夜班保安、落在生物实验室窗台上的金色夕阳，而在倒数第三页，一个扎高马尾的女孩正全神贯注地俯身画着油画棒风景。',
            highlightWords: ['portrait', 'dented', 'hunched']
          },
          {
            id: 's_3',
            en: 'Looking up Chen Zhe’s archived club card, Miss Lin recalled how reluctantly the boy had packed up mid-semester without ever saying goodbye to the group.',
            zh: '翻出陈哲留档的社团登记卡后，林老师回忆起那男孩学期中途不得不匆忙收拾行李转学，甚至没来得及和社团大家道别。',
            highlightWords: ['archived', 'reluctantly', 'mid-semester']
          },
          {
            id: 's_4',
            en: 'That evening, Su Han sent a photo of the torn blue cover to Chen Zhe’s mother’s number along with a warm invitation to Friday’s graduation ceremony.',
            zh: '当晚，苏涵把那本封面撕破的蓝色速写本照片发给了陈哲母亲留下的号码，并附上一份周五毕业典礼的温暖邀约。',
            highlightWords: ['invitation', 'ceremony', 'cover']
          },
          {
            id: 's_5',
            en: 'He explained softly that leaving halfway had made him feel like a quiet outsider, yet seeing how carefully they had kept his sketches—and the finished stage drawing—made him realize he had truly belonged here all along.',
            zh: '他轻声解释说，半途离开曾让他觉得自己像个沉默的外人，但看到大家如此珍重地保存着他的画稿——还有那幅已添好毕业舞台的尾页——让他明白自己其实一直真正属于这里。',
            highlightWords: ['outsider', 'belong', 'cherish']
          }
        ],
        vocabNetwork: [
          {
            word: 'slant',
            phonetic: '/slɑːnt/',
            textbookRef: '人教版选择性必修三 Unit 1 P4',
            polysemyAndPos: 'v. 斜照，倾斜（光线/角度）；n. 倾斜面',
            wordFamily: 'slanted adj. 倾斜的',
            confusable: { pairs: 'slant vs. glare', mnemonic: 'slant 柔光“斜照”；glare 强光“刺眼”。' },
            synonyms: 'tilt, angle across, beam diagonally',
            antonyms: 'shine straight down',
            collocations: 'sunlight slanted across / slant gently'
          },
          {
            word: 'wedge',
            phonetic: '/wedʒ/',
            textbookRef: '人教版选择性必修二 Unit 4 P40',
            polysemyAndPos: 'v. 卡住，塞紧；n. 楔子',
            wordFamily: 'wedged adj. 卡在某处的',
            confusable: { pairs: 'wedge vs. edge', mnemonic: 'wedge（w 像窄缝卡入）→塞紧卡住；edge→边缘。' },
            synonyms: 'jam, tuck, lodge',
            antonyms: 'loosen, pull free',
            collocations: 'wedged behind the baseboard / wedge into a gap'
          },
          {
            word: 'abruptly',
            phonetic: '/əˈbrʌptli/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'adv. 突然地，唐突意外地',
            wordFamily: 'abrupt adj. 突然的，生硬的；abruptness n. 突然',
            confusable: { pairs: 'abruptly vs. absentmindedly', mnemonic: 'ab-rupt（突然断掉）→突然地；absent-mindedly→心不在焉地。' },
            synonyms: 'suddenly, unexpectedly',
            antonyms: 'gradually, smoothly',
            collocations: 'withdraw abruptly / stop abruptly'
          },
          {
            word: 'relocate',
            phonetic: '/ˌriːləʊˈkeɪt/',
            textbookRef: '人教版必修三 Unit 3 P30',
            polysemyAndPos: 'v. 搬迁，调动工作地点',
            wordFamily: 'relocation n. 搬迁；locate v. 位于',
            confusable: { pairs: 'relocate vs. allocate', mnemonic: 're-locate（换新地方住）→搬迁；al-locate（分配资源时间）→分配。' },
            synonyms: 'move, transfer, resettle',
            antonyms: 'remain, settle permanently',
            collocations: 'relocate to another province / job relocation'
          },
          {
            word: 'archived',
            phonetic: '/ˈɑːkaɪvd/',
            textbookRef: '人教版选择性必修四 Unit 3 P32',
            polysemyAndPos: 'adj. 归档保存的；v. 存档',
            wordFamily: 'archive n. 档案室 v. 归档',
            confusable: { pairs: 'archived vs. abandoned', mnemonic: 'archived（妥善归档留存）；abandoned（被丢弃不顾）。' },
            synonyms: 'filed, preserved, recorded',
            antonyms: 'discarded, deleted',
            collocations: 'archived club card / archived files'
          },
          {
            word: 'hesitant',
            phonetic: '/ˈhezɪtənt/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'adj. 犹豫的，踌躇怯步的',
            wordFamily: 'hesitate v. 犹豫；hesitation n. 犹豫',
            confusable: { pairs: 'hesitant vs. determined', mnemonic: 'hesitant 拿不定主意退缩；determined 意志坚定。' },
            synonyms: 'uncertain, shy, reluctant',
            antonyms: 'confident, decisive',
            collocations: 'a hesitant step / hesitant smile'
          },
          {
            word: 'belong',
            phonetic: '/bɪˈlɒŋ/',
            textbookRef: '人教版必修二 Unit 5 P52',
            polysemyAndPos: 'v. 属于，产生归属感（belong to 无被动语态）',
            wordFamily: 'belonging n. 归属感（sense of belonging）；belongings n. 个人财物',
            confusable: { pairs: 'belong to vs. consist of', mnemonic: '二者皆无被动与进行时，表达“归属/由……组成”。' },
            synonyms: 'fit in, feel at home',
            antonyms: 'feel alienated, feel like an outsider',
            collocations: 'sense of belonging / truly belong here'
          },
          {
            word: 'cherish',
            phonetic: '/ˈtʃerɪʃ/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'v. 珍视，珍藏（青春记忆/同窗情谊）',
            wordFamily: 'cherished adj. 珍藏的',
            confusable: { pairs: 'cherish vs. perish', mnemonic: 'cherish 用心“珍藏”；perish 随风“消逝”。' },
            synonyms: 'treasure, preserve, hold dear',
            antonyms: 'neglect, discard',
            collocations: 'cherish campus memories / cherish friendship'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Instead of still-life fruit bowls, every sheet held quick, tender pencil portraits of quiet campus moments: the night security guard pouring tea from a dented thermos, golden sunset light falling across the biology lab window, and on the third-to-last page, a girl with a high ponytail hunched intently over an oil-pastel landscape.',
            zh: '画本里没有静物果盘，每一页都画着校园里安静瞬间的温柔铅笔速写：从凹痕保温杯倒茶的夜班保安、落在生物实验室窗台上的金色夕阳，而在倒数第三页，一个扎高马尾的女孩正全神贯注地俯身画着油画棒风景。',
            segments: [
              { text: 'Instead of still-life fruit bowls,', role: 'modifier', label: '介短对比引出画作题材' },
              { text: 'every sheet held quick, tender pencil portraits of quiet campus moments:', role: 'trunk', label: '主句主谓宾' },
              { text: 'the night security guard pouring tea from a dented thermos, golden sunset light falling across the biology lab window,', role: 'modifier', label: '两组“名词+V-ing”独立画面列举' },
              { text: 'and on the third-to-last page, a girl with a high ponytail hunched intently over an oil-pastel landscape.', role: 'modifier', label: '过去分词/状态短语刻画画中女孩姿态' }
            ],
            trunkSummary: 'every sheet held pencil portraits of quiet campus moments',
            modifierSummary: '冒号后连续三组静态定格画面（保安倒茶、夕阳落窗、高马尾女孩伏案作画），营造强烈怀旧电影感。',
            gaokaoGrammarPoint: '冒号后名词+现在分词/过去分词（pouring / falling / hunched）构成的多维细节同位语。',
            miniDrill: {
              prompt: '为什么前两组画面用 pouring / falling，第三组用 hunched？',
              answer: 'guard 与 pour、light 与 fall 为主动进行动作，故用现在分词；be hunched over（弓身俯伏）表持续姿态，故用过去分词 hunched。',
              tip: '描写“俯身专注做某事”的高级地道表达：hunched intently over...。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'He explained softly that leaving halfway had made him feel like a quiet outsider, yet seeing how carefully they had kept his sketches—and the finished stage drawing—made him realize he had truly belonged here all along.',
            zh: '他轻声解释说，半途离开曾让他觉得自己像个沉默的外人，但看到大家如此珍重地保存着他的画稿——还有那幅已添好毕业舞台的尾页——让他明白自己其实一直真正属于这里。',
            segments: [
              { text: 'He explained softly that leaving halfway had made him feel like a quiet outsider,', role: 'trunk', label: '主句+that宾语从句（含动名词主语与过去完成时）' },
              { text: 'yet seeing how carefully they had kept his sketches—and the finished stage drawing—', role: 'clause', label: 'yet 并列分句动名词主语（含 how 感叹宾语从句）' },
              { text: 'made him realize he had truly belonged here all along.', role: 'trunk', label: '使役动词 made+宾补 realize+宾从' }
            ],
            trunkSummary: 'He explained that leaving made him feel like an outsider, yet seeing their care made him realize he belonged here',
            modifierSummary: '用破折号点出尾页画作的暖心续补，对比“曾觉是外人”与“一直属于这里”的情感弧光。',
            gaokaoGrammarPoint: '动名词短语作从句主语、make sb do 原形不定式与过去完成时回顾。',
            miniDrill: {
              prompt: '句中第二个动名词主语 seeing... 的核心谓语动词是哪一个？',
              answer: 'made（made him realize...）。',
              tip: '破折号只起补充列举作用，跳过后可立即锁定动名词主语对应的谓语 made。'
            }
          }
        ],
        modelEssay: {
          en: `Curious about the half-finished portrait on the last page, Su Han carefully slipped the sketchbook into her schoolbag and hurried to the art teacher's office. Looking up Chen Zhe's archived club card, Miss Lin recalled how reluctantly the boy had packed up mid-semester without ever saying goodbye to the group. "He worked hard at every detail, yet always stayed in the back corner," Miss Lin murmured. Touched by the quiet care inside those drawings, Su Han asked for his mother's phone number and gathered three former club members after supper. Together, they repaired the torn spine with linen tape, slipped a pressed sycamore leaf beside her autumn portrait, and invited Miss Lin to pencil in a small graduation arch on the blank half of the final page. That night, Su Han sent a photo of the blue cover with a warm invitation to Friday's ceremony.

On graduation morning, a familiar figure stepped quietly through the art room doorway. Wearing a clean white shirt, Chen Zhe hesitated beside the easel until Su Han handed him the mended sketchbook. Flipping to the final page, he saw the tiny arch filled in with tiny club signatures around the margin. "We saved your corner by the window," Su Han smiled. He explained softly that leaving halfway had made him feel like a quiet outsider, yet seeing how carefully they had kept his sketches—and the finished stage drawing—made him realize he had truly belonged here all along. Holding the book tight, Chen Zhe walked down to the courtyard with the group to join his first and last graduation photo.`,
          zh: `对最后一页那幅尚未画完的图景充满好奇，苏涵小心地把速写本装进书包，匆匆赶往美术老师办公室。翻出陈哲留档的社团登记卡后，林老师回忆起那男孩学期中途不得不匆忙收拾行李转学，甚至没来得及和社团大家道别。“他画每个细节都很用心，却总是安静待在后排角落，”林老师轻声感叹。被画纸中默默流露的温柔打动，苏涵要来陈哲母亲的电话，并在晚饭后叫上了三位往日社团伙伴。大家一起用亚麻布胶带仔细粘好撕破的书脊，在她那幅秋日写生旁夹进一枚压平的梧桐叶，还请林老师在尾页空白处用铅笔添上一座小小的毕业拱门。当晚，苏涵把蓝色封面的照片连同周五毕业典礼的温暖邀约一并发送了过去。

毕业典礼那天清晨，一个熟悉的身影悄悄跨进了美术教室门框。穿着干净白衬衫的陈哲站在画架旁略显局促，直到苏涵将修补好的速写本递到他手中。翻到最后一页，他看到那座小拱门四周签满了社团成员小小的名字。“靠窗那个位置我们一直给你留着呢，”苏涵笑着说。他轻声解释说，半途离开曾让他觉得自己像个沉默的外人，但看到大家如此珍重地保存着他的画稿——还有那幅已添好毕业舞台的尾页——让他明白自己其实一直真正属于这里。陈哲紧紧抱住画本，跟着大家一起走下楼去草坪，加入了属于他的第一张、也是高中最后一张毕业合影。`
        },
        writingAnalysis: {
          promptBreakdown: '本篇为“青春校园与同窗归属感”读后续写。核心线索：毕业前三天，苏涵收拾美术室发现外地转学走的安静男生陈哲遗落的旧速写本，里面画满保安、实验室和自己在秋日写生时的画面，最后一页是擦过一半的毕业舞台草图。须承接两段首句展开：①第一段写苏涵去美术老师办公室查到陈哲联系方式，了解到他当年匆忙转学没来得及告别，众人合力修补速写本并补齐/互动尾页草图，发出毕业典礼邀请；②第二段写毕业清晨陈哲现身美术室，看到修好且写满祝福的画本释怀自己并非“过客”，真正融入集体拍下毕业照。',
          continuationLogic: {
            conflict: '沉默转学生匆忙离校未告别留下的遗憾与疏离感（outsider） vs. 毕业前重逢并找回校园归属感。',
            para1Lead: 'Curious about the half-finished portrait on the last page, Su Han carefully slipped the sketchbook into her schoolbag and hurried to the art teacher’s office. → 承接思路：与林老师调阅社团档案获取家庭电话+了解半途离校隐情+召集旧友修补撕裂封面并添画毕业拱门/夹入梧桐叶，发出邀约。',
            para2Lead: 'On graduation morning, a familiar figure stepped quietly through the art room doorway. → 承接思路：陈哲略带踌躇重回教室，接过修补完好的速写本看到社团签名，“我们留着靠窗位置”瞬间融化隔阂，一起下楼合拍毕业照。',
            emotionArc: '好奇触动（curious / touched）→ 温暖筹备（repaired / warm invitation）→ 拘谨释怀（hesitated → belonged here all along）。',
            themeSublimation: '毕业不是遗忘，真正的同窗情谊让每一个曾默默发光的人都拥有归属感（belonged here all along）。'
          },
          modelEssay: {
            en: `Curious about the half-finished portrait on the last page, Su Han carefully slipped the sketchbook into her schoolbag and hurried to the art teacher's office. Looking up Chen Zhe's archived club card, Miss Lin recalled how reluctantly the boy had packed up mid-semester without ever saying goodbye to the group. "He worked hard at every detail, yet always stayed in the back corner," Miss Lin murmured. Touched by the quiet care inside those drawings, Su Han asked for his mother's phone number and gathered three former club members after supper. Together, they repaired the torn spine with linen tape, slipped a pressed sycamore leaf beside her autumn portrait, and invited Miss Lin to pencil in a small graduation arch on the blank half of the final page. That night, Su Han sent a photo of the blue cover with a warm invitation to Friday's ceremony.

On graduation morning, a familiar figure stepped quietly through the art room doorway. Wearing a clean white shirt, Chen Zhe hesitated beside the easel until Su Han handed him the mended sketchbook. Flipping to the final page, he saw the tiny arch filled in with tiny club signatures around the margin. "We saved your corner by the window," Su Han smiled. He explained softly that leaving halfway had made him feel like a quiet outsider, yet seeing how carefully they had kept his sketches—and the finished stage drawing—made him realize he had truly belonged here all along. Holding the book tight, Chen Zhe walked down to the courtyard with the group to join his first and last graduation photo.`,
            zh: `对最后一页那幅尚未画完的图景充满好奇，苏涵小心地把速写本装进书包，匆匆赶往美术老师办公室。翻出陈哲留档的社团登记卡后，林老师回忆起那男孩学期中途不得不匆忙收拾行李转学，甚至没来得及和社团大家道别。“他画每个细节都很用心，却总是安静待在后排角落，”林老师轻声感叹。被画纸中默默流露的温柔打动，苏涵要来陈哲母亲的电话，并在晚饭后叫上了三位往日社团伙伴。大家一起用亚麻布胶带仔细粘好撕破的书脊，在她那幅秋日写生旁夹进一枚压平的梧桐叶，还请林老师在尾页空白处用铅笔添上一座小小的毕业拱门。当晚，苏涵把蓝色封面的照片连同周五毕业典礼的温暖邀约一并发送了过去。

毕业典礼那天清晨，一个熟悉的身影悄悄跨进了美术教室门框。穿着干净白衬衫的陈哲站在画架旁略显局促，直到苏涵将修补好的速写本递到他手中。翻到最后一页，他看到那座小拱门四周签满了社团成员小小的名字。“靠窗那个位置我们一直给你留着呢，”苏涵笑着说。他轻声解释说，半途离开曾让他觉得自己像个沉默的外人，但看到大家如此珍重地保存着他的画稿——还有那幅已添好毕业舞台的尾页——让他明白自己其实一直真正属于这里。陈哲紧紧抱住画本，跟着大家一起走下楼去草坪，加入了属于他的第一张、也是高中最后一张毕业合影。`
          }
        },
        templateFramework: [
          {
            section: '第一段：追溯档案与温情修补行动',
            zhTip: '合理解决“如何联系上已转学同学”（查老师档案卡得电话）+ 为速写本赋予修补与集体共创意义。',
            patterns: [
              'Looking up ... archived club card, ... recalled how reluctantly he had ...',
              'Together, they repaired ... with ..., slipped a pressed leaf beside ..., and sent a warm invitation to ...'
            ]
          },
          {
            section: '第二段：重逢交付与归属感点睛',
            zhTip: '以白衬衫/局促试探细节起笔，递交画本触发情感反转，最终奔赴草坪合拍毕业照闭环。',
            patterns: [
              'Seeing how carefully they had kept ..., he realized he had truly belonged here all along.',
              'Holding ... tight, he walked down to join his first and last graduation photo.'
            ]
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 校园成长续写迁移 1',
            source: '老师和同学们一直珍视着那些在教室里默默专注努力的青春瞬间。',
            reference: 'Teachers and classmates have always cherished those quiet moments of dedicated effort in the studio.',
            keyPoints: [
              { label: 'cherish', patterns: ['cherish'] }
            ]
          },
          {
            directionLabel: '汉译英 · 校园成长续写迁移 2',
            source: '收到旧友的温暖邀约帮助他克服了羞怯，重新收获校园归属感。',
            reference: 'Receiving the warm invitation from old friends helped him overcome shyness and regain a sense of belonging.',
            keyPoints: [
              { label: 'overcome shyness', patterns: ['overcome'] },
              { label: 'sense of belonging', patterns: ['belonging'] }
            ]
          }
        ]
      }
    ]
  }
];
