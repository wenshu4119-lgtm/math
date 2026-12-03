// 湖北新高考英语全真模拟语篇数据集（Batch 01：模拟卷一 & 模拟卷二，共18篇完整语篇）

export const EXAM_SETS = [
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（一）',
    source_file_name: '2025年湖北新高考英语全真模拟精编卷（一）.docx',
    passages: [
      // ==================== SET 01 - 01: Reading A ====================
      {
        q_id: 'qb_en_hb_s01_01',
        sectionKey: 'reading_a',
        topicKey: 'ecology_transport',
        title: 'Reading A · National Park Eco-Shuttle Guide',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

Greenridge National Park Eco-Shuttle Visitor Guide

To curb vehicle emissions and protect fragile alpine meadows, private cars are not permitted past the South Gate from May 1 to October 31. Visitors are encouraged to leave their cars at the Valley Transit Hub and ride our zero-emission electric shuttles.

● Route A: Canyon Loop (Express)
Operating every 15 minutes from 7:00 a.m. to 6:30 p.m., this non-stop shuttle connects the Valley Transit Hub directly with Skywalk Overlook and Pine Lake Trailhead. Total round-trip travel time is 40 minutes. Folding strollers are welcome, though bicycles are not allowed on board.

● Route B: Heritage & Wetland Line
Running hourly between 8:00 a.m. and 5:00 p.m., Route B stops at five points of interest, including the Ranger Nature Center, Cedar Waterfall, and the Migratory Bird Boardwalk. Audio commentary on wetland restoration is available in English and Mandarin through QR codes on seatbacks.

● Route C: Summit Sunrise Special
Designed for photographers and early hikers, a single morning coach departs from the Transit Hub at 5:15 a.m. sharp on Saturdays and Sundays. Advance seat reservation online is mandatory by 8:00 p.m. the previous evening, as standing passengers are prohibited on steep mountain grades.

Passes & Accessibility
• Day Pass: $8 per adult; free for children under 12 and seniors aged 65 or above.
• Green Commuter Discount: Present a same-day intercity train or public bus ticket at the ticket booth to receive 50% off a Day Pass.
• All shuttles feature low-floor ramps for wheelchair users and space for certified guide dogs. Lost items collected on board are held at the South Gate Visitor Desk for up to 14 days.

21. Which route should a visitor take to learn about wetland conservation along the way?
A. Route A directly from Skywalk Overlook.
B. Route B via the QR code commentary.
C. Route C at 5:15 a.m. on weekends.
D. Any shuttle departing after 6:30 p.m.

22. How much does a Day Pass cost for an adult who arrives by intercity train on the same day?
A. Free of charge.
B. $4.
C. $8.
D. $12.

23. What is required for passengers wishing to take the Summit Sunrise Special?
A. Traveling with a folding stroller.
B. Boarding at Pine Lake Trailhead.
C. Booking a seat online the night before.
D. Carrying a valid driver's license.`,
        sentences: [
          {
            en: 'To curb vehicle emissions and protect fragile alpine meadows, private cars are not permitted past the South Gate from May 1 to October 31.',
            zh: '为遏制车辆尾气排放并保护脆弱的高山草甸，5月1日至10月31日期间私家车禁止驶过南门。',
            highlightWords: ['curb', 'emissions', 'fragile', 'permitted']
          },
          {
            en: 'Visitors are encouraged to leave their cars at the Valley Transit Hub and ride our zero-emission electric shuttles.',
            zh: '园区鼓励游客将车停放在山谷换乘中心，改乘零排放电动接驳巴士。',
            highlightWords: ['transit', 'zero-emission', 'shuttle']
          },
          {
            en: 'Audio commentary on wetland restoration is available in English and Mandarin through QR codes on seatbacks.',
            zh: '乘客扫描椅背上的二维码即可收听中英双语的湿地修复语音讲解。',
            highlightWords: ['commentary', 'restoration', 'available']
          },
          {
            en: 'Advance seat reservation online is mandatory by 8:00 p.m. the previous evening, as standing passengers are prohibited on steep mountain grades.',
            zh: '由于陡峭山路严禁站立乘车，乘客必须在出发前一晚八点前在线完成强制性座位预订。',
            highlightWords: ['mandatory', 'prohibited', 'steep']
          },
          {
            en: 'Present a same-day intercity train or public bus ticket at the ticket booth to receive 50% off a Day Pass.',
            zh: '在售票亭出示当日城际列车或公交车票，即可享受单日通票五折优惠。',
            highlightWords: ['present', 'intercity', 'discount']
          },
          {
            en: 'All shuttles feature low-floor ramps for wheelchair users and space for certified guide dogs.',
            zh: '所有接驳车均配备低地板轮椅坡道，并为持证导盲犬预留专用空间。',
            highlightWords: ['feature', 'wheelchair', 'certified']
          }
        ],
        vocabNetwork: [
          {
            word: 'curb',
            phonetic: '/kɜːb/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'v. 遏制，抑制，控制；n. 路边石，限制措施（熟词生义：作动词指控制排放或不良趋势）',
            wordFamily: 'curb (v./n.) → uncurbed (adj. 未受控制的)',
            confusable: { pairs: 'curb (遏制；路缘) vs curve (曲线，弯曲)', mnemonic: 'curb 结尾 b 像路边挡板（bar）阻挡车流；curve 结尾 ve 像弯道弧线' },
            synonyms: 'restrain, control, limit, check',
            antonyms: 'encourage, fuel, accelerate',
            collocations: 'curb carbon emissions / curb private car use / put a curb on'
          },
          {
            word: 'fragile',
            phonetic: '/ˈfrædʒaɪl/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'adj. 脆弱的，易损的，精细易碎的（可指生态链或物体）',
            wordFamily: 'fragile (adj.) → fragility (n. 脆弱性) → fragilely (adv. 脆弱地)',
            confusable: { pairs: 'fragile (易碎的，脆弱的) vs flexible (灵活的)', mnemonic: 'frag- 来自“碎裂（fracture）”，易碎即 fragile' },
            synonyms: 'delicate, vulnerable, brittle',
            antonyms: 'sturdy, resilient, durable',
            collocations: 'fragile alpine meadows / fragile ecosystem / handle fragile goods'
          },
          {
            word: 'emission',
            phonetic: '/ɪˈmɪʃn/',
            textbookRef: '人教版选择性必修三 Unit 3 P26',
            polysemyAndPos: 'n. 排放，散发；排放物（常用复数 emissions 指尾气/碳排放）',
            wordFamily: 'emit (v. 排放，发出) → emission (n.) → emitter (n. 发射器)',
            confusable: { pairs: 'emission (排放) vs omission (遗漏，疏忽)', mnemonic: 'e- (向外) + miss (送出) = 向外排放；o- (离开) + miss = 漏掉' },
            synonyms: 'discharge, release, exhaust',
            antonyms: 'absorption, retention',
            collocations: 'zero-emission shuttles / curb vehicle emissions / greenhouse gas emissions'
          },
          {
            word: 'restoration',
            phonetic: '/ˌrestəˈreɪʃn/',
            textbookRef: '人教版选择性必修三 Unit 3 P32',
            polysemyAndPos: 'n. 修复，恢复，复原（生态修复、古迹修复）',
            wordFamily: 'restore (v. 恢复，修复) → restoration (n.) → restorative (adj. 恢复精力的)',
            confusable: { pairs: 'restore (修复，归还) vs store (储存，商店)', mnemonic: 're- (重新) + store (存放) = 重新放回原位即“修复”' },
            synonyms: 'recovery, renewal, reconstruction',
            antonyms: 'destruction, deterioration, decay',
            collocations: 'wetland restoration / ecological restoration / restore balance'
          },
          {
            word: 'mandatory',
            phonetic: '/ˈmændətəri/',
            textbookRef: '人教版选择性必修二 Unit 4 P40',
            polysemyAndPos: 'adj. 强制性的，法定的，必须履行的',
            wordFamily: 'mandate (n. 授权，指令；v. 强制执行) → mandatory (adj.) → mandatorily (adv.)',
            confusable: { pairs: 'mandatory (强制的) vs voluntary (自愿的)', mnemonic: 'mand- 表“命令（command）”，下令必须做的就是 mandatory' },
            synonyms: 'compulsory, required, obligatory',
            antonyms: 'optional, voluntary, discretionary',
            collocations: 'mandatory seat reservation / make safety checks mandatory'
          },
          {
            word: 'prohibit',
            phonetic: '/prəˈhɪbɪt/',
            textbookRef: '人教版选择性必修一 Unit 3 P27',
            polysemyAndPos: 'v. （尤指通过法规）禁止，阻止',
            wordFamily: 'prohibit (v.) → prohibition (n. 禁令) → prohibitive (adj. 严禁的，高昂到令人望而却步的)',
            confusable: { pairs: 'prohibit (明令禁止) vs inhibit (抑制，约束内心或进程)', mnemonic: 'pro- (在前面) + hibit (拿住) = 提前挡住不让做（禁止）' },
            synonyms: 'ban, forbid, bar',
            antonyms: 'permit, allow, authorize',
            collocations: 'prohibit standing passengers / prohibit sb from doing sth'
          },
          {
            word: 'present',
            phonetic: '/prɪˈzent/',
            textbookRef: '人教版必修一 Unit 1 P18',
            polysemyAndPos: 'v. 出示，呈递，呈现；n. 礼物，目前；adj. 在场的，当前的（注意动词与名词重音不同）',
            wordFamily: 'present (v./n./adj.) → presentation (n. 展示，演示) → presence (n. 出席，存在)',
            confusable: { pairs: 'present (出示，在场) vs represent (代表，象征)', mnemonic: 'pre- (在前) + sent (在) = 摆在面前即“出示/在场”' },
            synonyms: 'show, display, submit',
            antonyms: 'withhold, conceal',
            collocations: 'present a valid ticket / at present / be present at'
          },
          {
            word: 'feature',
            phonetic: '/ˈfiːtʃə(r)/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'v. 以……为特色，由……主演；n. 特征，特色，专题报道',
            wordFamily: 'feature (v./n.) → featureless (adj. 平淡无奇的) → featured (adj. 重点推荐的)',
            confusable: { pairs: 'feature (特色，以……为特点) vs figure (数字，人物，认为)', mnemonic: 'feat- 源自“做成、亮点”，即引人注目的特色' },
            synonyms: 'highlight, showcase, characteristic',
            antonyms: 'omit, overlook',
            collocations: 'feature low-floor ramps / key features of eco-travel'
          },
          {
            word: 'certified',
            phonetic: '/ˈsɜːtɪfaɪd/',
            textbookRef: '人教版选择性必修四 Unit 5 P52',
            polysemyAndPos: 'adj. 有官方证明的，持证的，经认证的',
            wordFamily: 'certify (v. 证明，颁发证书) → certificate (n. 证书) → certified (adj.) → certification (n. 认证)',
            confusable: { pairs: 'certify (证明，发证) vs clarify (澄清，阐明)', mnemonic: 'cert- 表“确定无疑（certain）”，书面确定即发证认证' },
            synonyms: 'licensed, accredited, qualified',
            antonyms: 'unlicensed, unqualified',
            collocations: 'certified guide dogs / certified organic produce'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'To curb vehicle emissions and protect fragile alpine meadows, private cars are not permitted past the South Gate from May 1 to October 31.',
            zh: '为遏制车辆尾气排放并保护脆弱的高山草甸，5月1日至10月31日期间私家车禁止驶过南门。',
            segments: [
              { text: 'To curb vehicle emissions and protect fragile alpine meadows,', role: 'modifier', label: '不定式目的状语' },
              { text: 'private cars are not permitted past the South Gate', role: 'trunk', label: '被动语态主干' },
              { text: 'from May 1 to October 31.', role: 'modifier', label: '时间状语' }
            ],
            trunkSummary: 'private cars are not permitted past the South Gate',
            modifierSummary: '句首并列不定式作目的状语（To curb... and protect...），句末介词短语限定管制时间段。',
            gaokaoGrammarPoint: '不定式前置作目的状语 + 介词 past（经过，越过）与被动语态搭配'
          },
          {
            id: 'syn_2',
            sentence: 'Advance seat reservation online is mandatory by 8:00 p.m. the previous evening, as standing passengers are prohibited on steep mountain grades.',
            zh: '由于陡峭山路严禁站立乘车，乘客必须在出发前一晚八点前在线完成强制性座位预订。',
            segments: [
              { text: 'Advance seat reservation online is mandatory', role: 'trunk', label: '主系表核心主干' },
              { text: 'by 8:00 p.m. the previous evening,', role: 'modifier', label: '截止时间状语' },
              { text: 'as standing passengers are prohibited on steep mountain grades.', role: 'modifier', label: 'as 引导原因状语从句' }
            ],
            trunkSummary: 'Advance seat reservation online is mandatory',
            modifierSummary: 'by 引导截止时间，as 引导原因状语从句说明必须提前订座的安全缘由。',
            gaokaoGrammarPoint: 'as 引导原因状语从句 + 现在分词 standing 作前置定语修饰 passengers'
          }
        ],
        questions: [
          {
            qNo: '21',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'Which route should a visitor take to learn about wetland conservation along the way?',
            options: [
              'A. Route A directly from Skywalk Overlook.',
              'B. Route B via the QR code commentary.',
              'C. Route C at 5:15 a.m. on weekends.',
              'D. Any shuttle departing after 6:30 p.m.'
            ],
            answer: 'B',
            evidenceQuote: 'Route B: Heritage & Wetland Line ... Audio commentary on wetland restoration is available in English and Mandarin through QR codes on seatbacks.',
            paraphraseMap: 'learn about wetland conservation = Audio commentary on wetland restoration',
            distractors: 'A项Route A直达观景台和步道，无湿地讲解；C项Route C用于拍摄日出；D项6:30 p.m.后Route A已停运。',
            analysis: '定位 Route B 部分，明确提到通过椅背二维码可收听“湿地修复（wetland restoration）”双语讲解，对应题干中的 learn about wetland conservation，故选 B。'
          },
          {
            qNo: '22',
            score: 2.5,
            typeTag: '数字计算与细节题',
            stem: 'How much does a Day Pass cost for an adult who arrives by intercity train on the same day?',
            options: [
              'A. Free of charge.',
              'B. $4.',
              'C. $8.',
              'D. $12.'
            ],
            answer: 'B',
            evidenceQuote: 'Day Pass: $8 per adult ... Present a same-day intercity train or public bus ticket at the ticket booth to receive 50% off a Day Pass.',
            paraphraseMap: 'arrives by intercity train on the same day -> 50% off $8 = $4',
            distractors: 'A项仅适用于12岁以下儿童及65岁以上老人；C项为未折前原价；D项无原文依据。',
            analysis: '成人单日票原价 8 美元，持当日城际列车车票可享五折（50% off），折后价格为 4 美元，故选 B。'
          },
          {
            qNo: '23',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'What is required for passengers wishing to take the Summit Sunrise Special?',
            options: [
              'A. Traveling with a folding stroller.',
              'B. Boarding at Pine Lake Trailhead.',
              'C. Booking a seat online the night before.',
              'D. Carrying a valid driver\'s license.'
            ],
            answer: 'C',
            evidenceQuote: 'Advance seat reservation online is mandatory by 8:00 p.m. the previous evening, as standing passengers are prohibited on steep mountain grades.',
            paraphraseMap: 'Booking a seat online the night before = Advance seat reservation online ... the previous evening',
            distractors: 'A项折叠婴儿车属于Route A允许携带物品而非Route C要求；B项为Route A站点；D项文中未提及驾照。',
            analysis: '定位 Route C，原文指出“在前一晚8点前在线提前订座是强制要求（mandatory）”，对应 C 项“前一晚在线订座”。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生态出行举措表达',
            source: '为了遏制碳排放，公园鼓励游客将私家车留在换乘中心，改乘电动接驳巴士。',
            reference: 'To curb carbon emissions, the park encourages visitors to leave private cars at the transit hub and take electric shuttles instead.',
            keyPoints: [
              { label: '遏制碳排放', patterns: ['curb carbon emissions', 'emissions'] },
              { label: '鼓励做某事', patterns: ['encourages', 'encourage'] }
            ]
          },
          {
            directionLabel: '汉译英 · 规则告知与原因衔接',
            source: '出于安全考虑，陡峭山路上严禁站立乘车，因此提前在线订座是强制要求。',
            reference: 'For safety reasons, standing passengers are prohibited on steep mountain roads, so advance online reservation is mandatory.',
            keyPoints: [
              { label: '严禁/禁止', patterns: ['prohibited', 'banned'] },
              { label: '强制要求', patterns: ['mandatory', 'required'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 02: Reading B ====================
      {
        q_id: 'qb_en_hb_s01_02',
        sectionKey: 'reading_b',
        topicKey: 'charity_community',
        title: 'Reading B · A Quiet Book-Mender at the Community Library',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

Every Tuesday morning, long before the Oakwood Community Library unlocks its glass doors at nine, a small light glows behind the basement workroom window. Inside sits seventy-two-year-old Clara Jenkins, wearing a faded canvas apron and a pair of magnifying glasses perched halfway down her nose. Before retiring as a hospital archivist, Clara spent forty years preserving fragile medical records. Today, she volunteers her mornings to mend torn spines and loose pages for neighborhood readers.

The library operates on a tight municipal budget, which rarely leaves enough funds to replace worn-out paperbacks—especially well-loved children's picture books and classic mysteries. When a favorite volume comes back from circulation with split seams or coffee-stained margins, most branches would reluctantly send it to the recycling bin. Clara refuses to give up on them so easily. With acid-free Japanese tissue, bone folders, and a steady hand, she gives battered books what she calls "a second season."

One rainy afternoon in November, a ten-year-old boy named Leo rushed up to the front desk, clutching a damp copy of The Secret Garden. His backpack zipper had failed on the walk from school, and rain had warped the front cover. Tears welled up in his eyes as he feared he would be barred from borrowing books. The librarian gently walked him downstairs to Clara's corner.

Rather than scolding him, Clara laid a clean blotting sheet between the wet pages, weighed the book down under a brass press, and invited Leo to watch how paste was brushed along a frayed hinge. Over the next three afternoons, Leo returned after school to assist her—holding tiny strips of linen tape and wiping away excess glue. By Friday, the book stood crisp and sturdy on the shelf again, bearing a neat handwritten note inside the back cover: "Repaired with care by Clara & Leo."

Last month, the library launched a "Young Book-Menders" weekend club after four of Leo's classmates asked how to save their damaged schoolbooks. Watching teenagers lean over wooden tables, patiently pressing paper edges smooth, Clara smiled softly. "A book carries dozens of strangers' fingerprints," she said. "When we mend one, we are really tending to the bridge between readers."

24. Why did Clara begin volunteering at the Oakwood Community Library?
A. She wanted to earn extra savings after retirement.
B. Her former archiving skills suited repairing worn books.
C. The library lacked staff to manage its digital catalog.
D. She hoped to teach children how to write mystery stories.

25. How did Clara react when Leo brought in the rain-damaged book?
A. She fined him for failing to protect library property.
B. She replaced the book immediately with a brand-new copy.
C. She comforted him indirectly by involving him in the repair.
D. She asked the head librarian to mend the cover overnight.

26. What does Clara mean by "tending to the bridge between readers" in the last paragraph?
A. Repairing books preserves shared connections across readers.
B. Wooden tables in the basement need regular maintenance.
C. Children should donate personal books to build a library bridge.
D. Librarians ought to restrict borrowing on rainy days.

27. Which of the following best describes Clara Jenkins?
A. Strict and impatient.
B. Devoted and warm-hearted.
C. Ambitious and competitive.
D. Cautious and hesitant.`,
        sentences: [
          {
            en: 'Before retiring as a hospital archivist, Clara spent forty years preserving fragile medical records.',
            zh: '在从医院档案管理员岗位退休前，克拉拉花了四十年时间精心保存脆弱的医疗档案。',
            highlightWords: ['retiring', 'archivist', 'preserving']
          },
          {
            en: 'The library operates on a tight municipal budget, which rarely leaves enough funds to replace worn-out paperbacks.',
            zh: '这座图书馆依靠紧张的市政预算运转，很少有充足资金去替换磨损严重的平装书。',
            highlightWords: ['budget', 'replace', 'worn-out']
          },
          {
            en: 'With acid-free Japanese tissue, bone folders, and a steady hand, she gives battered books what she calls "a second season."',
            zh: '凭借无酸日本棉纸、骨质折纸刀和一双稳健的手，她赋予破旧图书她口中的“第二个春天”。',
            highlightWords: ['acid-free', 'steady', 'battered']
          },
          {
            en: 'Rather than scolding him, Clara laid a clean blotting sheet between the wet pages and invited Leo to watch.',
            zh: '克拉拉没有责备他，而是在潮湿的书页间垫入干净的吸墨纸，并邀请利奥在一旁观看。',
            highlightWords: ['scolding', 'blotting', 'invited']
          },
          {
            en: 'Over the next three afternoons, Leo returned after school to assist her, holding tiny strips of linen tape and wiping away excess glue.',
            zh: '随后的三个下午，利奥放学后都会回来协助她，帮忙扶住细小的亚麻胶带并擦拭多余的胶水。',
            highlightWords: ['assist', 'linen', 'excess']
          },
          {
            en: 'When we mend one, we are really tending to the bridge between readers.',
            zh: '每当我们修补好一本书，其实都是在呵护读者与读者之间相连的桥梁。',
            highlightWords: ['mend', 'tending', 'bridge']
          }
        ],
        vocabNetwork: [
          {
            word: 'preserve',
            phonetic: '/prɪˈzɜːv/',
            textbookRef: '人教版必修二 Unit 1 P4',
            polysemyAndPos: 'v. 保存，保护，维持原状；n. 保护区，果酱',
            wordFamily: 'preserve (v.) → preservation (n. 保存，保护) → preservative (n. 防腐剂；adj. 保护的)',
            confusable: { pairs: 'preserve (妥善保存免受损坏) vs reserve (预订，保留名额)', mnemonic: 'pre- (提前) + serve (保持) = 提前保护好使之长存；re- + serve = 留作后用（预订）' },
            synonyms: 'conserve, safeguard, protect',
            antonyms: 'neglect, abandon, ruin',
            collocations: 'preserve fragile records / well-preserved heritage'
          },
          {
            word: 'budget',
            phonetic: '/ˈbʌdʒɪt/',
            textbookRef: '人教版选择性必修二 Unit 2 P16',
            polysemyAndPos: 'n. 预算，经费安排；v. 合理安排开支；adj. 经济实惠的',
            wordFamily: 'budget (n./v.) → budgetary (adj. 预算的)',
            confusable: { pairs: 'budget (预算) vs badge (徽章，证章)', mnemonic: 'b-u-d-g-e-t 读音似“把钱记”，管理资金预算' },
            synonyms: 'allowance, allocation, funds',
            antonyms: 'extravagance, overspending',
            collocations: 'on a tight budget / balance the municipal budget'
          },
          {
            word: 'circulation',
            phonetic: '/ˌsɜːkjəˈleɪʃn/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'n. 图书借阅流通，发行量；血液循环，空气流通',
            wordFamily: 'circulate (v. 循环，流传) → circulation (n.) → circular (adj. 圆形的，循环的)',
            confusable: { pairs: 'circulation (流通，循环) vs calculation (计算)', mnemonic: 'circul- 与 circle（圆圈）同源，书在读者手里转一圈回来叫流通' },
            synonyms: 'distribution, rotation, flow',
            antonyms: 'stagnation, storage',
            collocations: 'return from circulation / boost blood circulation'
          },
          {
            word: 'reluctantly',
            phonetic: '/rɪˈlʌktəntli/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'adv. 不情愿地，勉强地',
            wordFamily: 'reluctant (adj. 不情愿的) → reluctantly (adv.) → reluctance (n. 勉强，不情愿)',
            confusable: { pairs: 'reluctant (勉强的) vs willing (乐意的)', mnemonic: 're- (向后) + luct (挣扎) = 往后缩着挣扎，不情愿' },
            synonyms: 'unwillingly, hesitantly, grudgingly',
            antonyms: 'eagerly, willingly, gladly',
            collocations: 'reluctantly send to / be reluctant to give up'
          },
          {
            word: 'clutch',
            phonetic: '/klʌtʃ/',
            textbookRef: '人教版选择性必修三 Unit 4 P40',
            polysemyAndPos: 'v. 紧抓，紧握，紧抱；n. 离合器；一把',
            wordFamily: 'clutch (v./n.) → clutched (v-ed)',
            confusable: { pairs: 'clutch (因紧张或害怕而紧抓) vs crush (压碎，碾压)', mnemonic: 'clutch 含 t 像小手抓紧（catch）；crush 含 r 像轰隆压碎' },
            synonyms: 'grip, grasp, clasp',
            antonyms: 'release, drop, loosen',
            collocations: 'clutch a damp copy / clutch at a straw'
          },
          {
            word: 'scold',
            phonetic: '/skəʊld/',
            textbookRef: '人教版必修三 Unit 1 P8',
            polysemyAndPos: 'v. 责骂，训斥；n. 爱唠叨责备的人',
            wordFamily: 'scold (v.) → scolding (n. 训斥，责备)',
            confusable: { pairs: 'scold (严厉责备) vs comfort (安慰)', mnemonic: 's + cold（冷冰冰地说话）= 冷言训斥' },
            synonyms: 'reprimand, blame, lecture',
            antonyms: 'praise, comfort, encourage',
            collocations: 'scold sb for carelessness / rather than scolding him'
          },
          {
            word: 'assist',
            phonetic: '/əˈsɪst/',
            textbookRef: '人教版必修三 Unit 4 P42',
            polysemyAndPos: 'v. 协助，帮助，配合（较正式）；n. 助攻',
            wordFamily: 'assist (v.) → assistance (n. 协助，援助) → assistant (n. 助手)',
            confusable: { pairs: 'assist (协助) vs insist (坚持) vs resist (抵抗)', mnemonic: 'as- (朝向) + sist (站立) = 站在身旁帮忙即“协助”' },
            synonyms: 'aid, support, help',
            antonyms: 'hinder, obstruct, oppose',
            collocations: 'assist sb with sth / come to one’s assistance'
          },
          {
            word: 'excess',
            phonetic: '/ɪkˈses/',
            textbookRef: '人教版选择性必修二 Unit 3 P28',
            polysemyAndPos: 'adj. 过量的，多余的；n. 过度，过剩，超出部分',
            wordFamily: 'exceed (v. 超过) → excess (n./adj.) → excessive (adj. 过度的)',
            confusable: { pairs: 'excess (过量，多余) vs access (接近，通道)', mnemonic: 'ex- (超出) + cess (走) = 走过头即“过量”；ac- (向) + cess = 走近即“通道”' },
            synonyms: 'surplus, extra, spare',
            antonyms: 'shortage, deficit, lack',
            collocations: 'wipe away excess glue / in excess of'
          },
          {
            word: 'tend',
            phonetic: '/tend/',
            textbookRef: '人教版必修三 Unit 2 P16',
            polysemyAndPos: 'v. 照料，呵护（tend to）；往往会，趋向（tend to do）（高考高频一词多义）',
            wordFamily: 'tend (v.) → tendency (n. 趋势，倾向) → tender (adj. 温柔的，细心的)',
            confusable: { pairs: 'tend to sb (照料) vs attend to (处理，专心于)', mnemonic: 'tend 本义“伸手照看”，延伸为“照料”和“倾向”' },
            synonyms: 'nurture, care for, look after',
            antonyms: 'neglect, ignore',
            collocations: 'tend to the bridge / tend to appreciate'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'The library operates on a tight municipal budget, which rarely leaves enough funds to replace worn-out paperbacks—especially well-loved children\'s picture books and classic mysteries.',
            zh: '这座图书馆依靠紧张的市政预算运转，这很少能留出充足资金去替换磨损严重的平装书——尤其是广受喜爱的儿童绘本和经典推理小说。',
            segments: [
              { text: 'The library operates on a tight municipal budget,', role: 'trunk', label: '主谓状核心主干' },
              { text: 'which rarely leaves enough funds to replace worn-out paperbacks—especially well-loved children\'s picture books and classic mysteries.', role: 'modifier', label: '非限制性定语从句及同位补充' }
            ],
            trunkSummary: 'The library operates on a tight municipal budget',
            modifierSummary: 'which 引导非限制性定语从句说明预算紧张的后果，破折号后举出具体受损书目。',
            gaokaoGrammarPoint: 'which 引导非限制性定语从句指代前文主句或先行词 budget + 复合形容词 worn-out / well-loved'
          },
          {
            id: 'syn_2',
            sentence: 'Over the next three afternoons, Leo returned after school to assist her—holding tiny strips of linen tape and wiping away excess glue.',
            zh: '随后的三个下午，利奥放学后都会回来协助她——扶住细小的亚麻胶带并擦去多余胶水。',
            segments: [
              { text: 'Over the next three afternoons,', role: 'modifier', label: '时间状语' },
              { text: 'Leo returned after school to assist her—', role: 'trunk', label: '主谓及目的状语主干' },
              { text: 'holding tiny strips of linen tape and wiping away excess glue.', role: 'modifier', label: '现在分词并列作伴随状语' }
            ],
            trunkSummary: 'Leo returned after school to assist her',
            modifierSummary: '破折号后用 holding... and wiping... 两个现在分词短语具体刻画协助修书的动作画面。',
            gaokaoGrammarPoint: '并列现在分词短语作伴随状语，与主语 Leo 构成主动逻辑关系'
          }
        ],
        questions: [
          {
            qNo: '24',
            score: 2.5,
            typeTag: '细节与因果理解',
            stem: 'Why did Clara begin volunteering at the Oakwood Community Library?',
            options: [
              'A. She wanted to earn extra savings after retirement.',
              'B. Her former archiving skills suited repairing worn books.',
              'C. The library lacked staff to manage its digital catalog.',
              'D. She hoped to teach children how to write mystery stories.'
            ],
            answer: 'B',
            evidenceQuote: 'Before retiring as a hospital archivist, Clara spent forty years preserving fragile medical records. Today, she volunteers her mornings to mend torn spines and loose pages...',
            paraphraseMap: 'spent forty years preserving fragile medical records -> former archiving skills suited repairing worn books',
            distractors: 'A项与volunteers（义务志愿）矛盾；C项digital catalog未提及；D项教写推理小说属偷换概念。',
            analysis: '第一、二段交代克拉拉退休前做了40年档案保管员，积累了保存脆弱纸质文献的技能，正好用来修补因经费紧张而无法替换的破损图书，故选 B。'
          },
          {
            qNo: '25',
            score: 2.5,
            typeTag: '行为与态度理解',
            stem: 'How did Clara react when Leo brought in the rain-damaged book?',
            options: [
              'A. She fined him for failing to protect library property.',
              'B. She replaced the book immediately with a brand-new copy.',
              'C. She comforted him indirectly by involving him in the repair.',
              'D. She asked the head librarian to mend the cover overnight.'
            ],
            answer: 'C',
            evidenceQuote: 'Rather than scolding him, Clara laid a clean blotting sheet between the wet pages... and invited Leo to watch... Over the next three afternoons, Leo returned after school to assist her.',
            paraphraseMap: 'Rather than scolding him ... invited Leo to watch / assist -> comforted him indirectly by involving him in the repair',
            distractors: 'A项没有罚款；B项图书馆预算紧张不会立即换新；D项是克拉拉自己和利奥一起花了三天修好而非让馆长连夜修。',
            analysis: '第四段显示克拉拉不仅没有批评慌张流泪的利奥，反而邀请他观看并参与修书过程，以此温和地化解了他的愧疚与恐惧，故选 C。'
          },
          {
            qNo: '26',
            score: 2.5,
            typeTag: '句意猜测题',
            stem: 'What does Clara mean by "tending to the bridge between readers" in the last paragraph?',
            options: [
              'A. Repairing books preserves shared connections across readers.',
              'B. Wooden tables in the basement need regular maintenance.',
              'C. Children should donate personal books to build a library bridge.',
              'D. Librarians ought to restrict borrowing on rainy days.'
            ],
            answer: 'A',
            evidenceQuote: '"A book carries dozens of strangers\' fingerprints," she said. "When we mend one, we are really tending to the bridge between readers."',
            paraphraseMap: 'carries dozens of strangers\' fingerprints + bridge between readers = shared connections across readers',
            distractors: 'B项把bridge局限于木桌维护，望文生义；C、D两项均无原文依据。',
            analysis: '前句提到“一本书承载着几十个陌生人的指纹”，可见图书本身就是连接前后代、不同读者的纽带，修补书本即是维系这份共享的情感联结，故选 A。'
          },
          {
            qNo: '27',
            score: 2.5,
            typeTag: '人物性格推断',
            stem: 'Which of the following best describes Clara Jenkins?',
            options: [
              'A. Strict and impatient.',
              'B. Devoted and warm-hearted.',
              'C. Ambitious and competitive.',
              'D. Cautious and hesitant.'
            ],
            answer: 'B',
            evidenceQuote: 'long before the Oakwood Community Library unlocks its glass doors ... Clara refuses to give up on them ... Rather than scolding him, Clara ... invited Leo to watch',
            paraphraseMap: '早到志愿修书体现 devoted（投入奉献），温和接纳并引导小男孩体现 warm-hearted（热心温暖）',
            distractors: 'A项impatient与耐心修书、教孩子相反；C项competitive无依据；D项hesitant（犹豫）与行动果断修书不符。',
            analysis: '克拉拉退休后每周二清早坚持义务修书、对弄湿书的孩子耐心引导还带动成立青少年修书社，充分体现她的敬业奉献与温暖善良，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 志愿精神与日常善举',
            source: '退休后，她用数十年的专业技能志愿服务社区，通过点滴善举传递温暖。',
            reference: 'After retiring, she volunteered her decades of expertise to serve the community, passing on warmth through everyday acts.',
            keyPoints: [
              { label: '志愿服务', patterns: ['volunteered', 'volunteer'] },
              { label: '通过日常点滴传递温暖', patterns: ['passing on warmth', 'everyday acts'] }
            ]
          },
          {
            directionLabel: '汉译英 · 温和引导与情感抚慰',
            source: '她没有责备这个紧张的男孩，而是耐心邀请他一起修补受损的书页。',
            reference: 'Instead of scolding the nervous boy, she patiently invited him to join her in mending the damaged pages.',
            keyPoints: [
              { label: '没有责备', patterns: ['instead of scolding', 'rather than scolding'] },
              { label: '修补受损书页', patterns: ['mending the damaged pages', 'repairing'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 03: Reading C ====================
      {
        q_id: 'qb_en_hb_s01_03',
        sectionKey: 'reading_c',
        topicKey: 'tech_innovation',
        title: 'Reading C · Wearable Translation Earbuds in Rural Clinics',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

When Dr. Lin Zhou began visiting remote clinics in multi-ethnic mountain counties across southwestern China, her biggest challenge was not a shortage of medicine, but a quiet gap in language. Many elderly patients spoke only local dialects that standard medical software failed to recognize, forcing nurses to rely on hurried gestures or wait hours for a relative to translate symptoms accurately.

Last spring, a medical engineering team from Wuhan partnered with county health bureaus to pilot lightweight, clip-on translation earbuds tailored for grassroots clinics. Unlike consumer translation apps that depend heavily on high-speed cloud servers, the new device runs an offline acoustic model trained on 18 regional dialects and 2,400 common clinical terms—from "dull chest ache" to "blood-pressure dosage."

During a six-month trial across 22 township clinics, the earbuds cut average consultation misunderstandings by nearly two-thirds. Patients speak naturally in their own dialect while the doctor hears a clear Mandarin summary within 0.8 seconds; when the doctor explains follow-up care, the earbud whispers back in gentle local phrasing. Crucially, no voice recordings are uploaded to external networks, addressing long-standing privacy concerns in sensitive medical consultations.

Yet the researchers remain cautious about treating technology as a complete replacement for human empathy. "An algorithm can map a word for dizziness, yet it cannot notice the slight tremor in an elder's fingers or sense why someone hesitates to mention side effects," Dr. Lin noted in a review published last month. Her team now trains local health workers to pair the earbuds with unhurried eye contact and plain visual medication cards.

Even so, the project's practical impact is hard to ignore. In one valley clinic, seventy-eight-year-old Grandpa Wu finally understood why he needed to take his heart pills before breakfast rather than only when feeling unwell. As rural clinics adopt more purpose-built tools like these, engineers say the real breakthrough lies not in flashy hardware, but in designing technology that quietly meets people where they live.

28. What made communication difficult in remote mountain clinics before the trial?
A. Doctors refused to learn basic medical terms.
B. Elderly patients mostly spoke unrecognized local dialects.
C. Rural clinics lacked reliable electricity for medical instruments.
D. Relatives were unwilling to accompany patients to hospitals.

29. How do the new earbuds differ from ordinary consumer translation apps?
A. They store patient voice files on cloud servers for research.
B. They automatically prescribe medicine based on symptoms.
C. They operate offline with dialect and clinical vocabulary models.
D. They translate Mandarin exclusively into foreign languages.

30. What does Dr. Lin emphasize in paragraph 4?
A. Earbuds are too expensive for most township clinics.
B. Algorithmic tools still need to be paired with human observation.
C. Elders prefer visual cards to spoken explanations.
D. Side effects are often ignored by medical software engineers.

31. What is the author's main purpose in writing the text?
A. To promote a commercial brand of consumer earbuds.
B. To warn against privacy risks in rural health bureaus.
C. To introduce a practical medical translation tool and its balanced use.
D. To compare healthcare funding between urban and rural areas.`,
        sentences: [
          {
            en: 'Many elderly patients spoke only local dialects that standard medical software failed to recognize, forcing nurses to rely on hurried gestures.',
            zh: '许多年长患者只讲地方方言，标准医疗软件难以识别，迫使护士只能依靠仓促的手势沟通。',
            highlightWords: ['dialects', 'recognize', 'gestures']
          },
          {
            en: 'Unlike consumer translation apps that depend heavily on high-speed cloud servers, the new device runs an offline acoustic model.',
            zh: '与高度依赖高速云服务器的消费级翻译应用不同，这款新设备运行本地离线声学模型。',
            highlightWords: ['consumer', 'cloud', 'offline']
          },
          {
            en: 'Crucially, no voice recordings are uploaded to external networks, addressing long-standing privacy concerns in sensitive medical consultations.',
            zh: '尤为关键的是，所有语音记录均不上传至外部网络，打消了敏感问诊中长期存在的隐私顾虑。',
            highlightWords: ['uploaded', 'external', 'privacy']
          },
          {
            en: 'Yet the researchers remain cautious about treating technology as a complete replacement for human empathy.',
            zh: '然而，研究人员对于将科技视为人类共情能力的完全替代品仍持审慎态度。',
            highlightWords: ['cautious', 'replacement', 'empathy']
          },
          {
            en: 'An algorithm can map a word for dizziness, yet it cannot notice the slight tremor in an elder\'s fingers.',
            zh: '算法可以匹配出“头晕”一词，却察觉不到老人指尖轻微的颤抖。',
            highlightWords: ['algorithm', 'dizziness', 'tremor']
          },
          {
            en: 'Engineers say the real breakthrough lies not in flashy hardware, but in designing technology that quietly meets people where they live.',
            zh: '工程师们表示，真正的突破不在于炫目的硬件，而在于设计出贴合民众真实生活场景的技术。',
            highlightWords: ['breakthrough', 'flashy', 'hardware']
          }
        ],
        vocabNetwork: [
          {
            word: 'dialect',
            phonetic: '/ˈdaɪəlekt/',
            textbookRef: '人教版必修一 Unit 5 P62',
            polysemyAndPos: 'n. 方言，地方话（对比：accent 口音）',
            wordFamily: 'dialect (n.) → dialectal (adj. 方言的)',
            confusable: { pairs: 'dialect (词汇和语法均具地方特色的方言) vs accent (语音腔调，口音)', mnemonic: 'dia- (跨越不同地区) + lect (说) = 不同地区说的方言' },
            synonyms: 'vernacular, local tongue, regional speech',
            antonyms: 'standard language',
            collocations: 'speak local dialects / preserve regional dialects'
          },
          {
            word: 'symptom',
            phonetic: '/ˈsɪmptəm/',
            textbookRef: '人教版选择性必修二 Unit 5 P50',
            polysemyAndPos: 'n. 症状；征兆，表征',
            wordFamily: 'symptom (n.) → symptomatic (adj. 有症状的，作为征兆的)',
            confusable: { pairs: 'symptom (症状，征兆) vs symbol (象征，符号)', mnemonic: 'symp- (共同出现) + tom (切面) = 疾病共同表现出的症状' },
            synonyms: 'sign, indication, warning',
            antonyms: 'cause, cure',
            collocations: 'translate symptoms accurately / relieve mild symptoms'
          },
          {
            word: 'tailor',
            phonetic: '/ˈteɪlə(r)/',
            textbookRef: '人教版选择性必修一 Unit 2 P16',
            polysemyAndPos: 'v. 专门定制，使适应特定需要（tailor sth for）；n. 裁缝',
            wordFamily: 'tailor (v./n.) → tailored (adj. 定制的，量身打造的)',
            confusable: { pairs: 'tailor (量身定制) vs trailer (拖车，预告片)', mnemonic: '裁缝（tailor）量体裁衣，延伸为“专门定制”' },
            synonyms: 'customize, adapt, adjust',
            antonyms: 'standardize, generalize',
            collocations: 'tailored for grassroots clinics / tailor lessons to learners'
          },
          {
            word: 'consultation',
            phonetic: '/ˌkɒnslˈteɪʃn/',
            textbookRef: '人教版选择性必修二 Unit 5 P56',
            polysemyAndPos: 'n. 就诊，会诊；咨询，磋商',
            wordFamily: 'consult (v. 咨询，请教，就诊) → consultation (n.) → consultant (n. 顾问，会诊医师)',
            confusable: { pairs: 'consult (咨询，查阅) vs console (安慰)', mnemonic: 'con- + sult (召集坐一起商议) = 咨询、会诊' },
            synonyms: 'appointment, discussion, conference',
            antonyms: 'neglect, isolation',
            collocations: 'medical consultations / cut consultation misunderstandings'
          },
          {
            word: 'privacy',
            phonetic: '/ˈprɪvəsi/',
            textbookRef: '人教版必修二 Unit 3 P32',
            polysemyAndPos: 'n. 隐私，私密，不受打扰的独处',
            wordFamily: 'private (adj. 私人的) → privacy (n.) → privately (adv. 私下地)',
            confusable: { pairs: 'privacy (隐私权) vs privilege (特权，荣幸)', mnemonic: 'priv- 源自 private（私人的），保护私人信息即 privacy' },
            synonyms: 'confidentiality, secrecy, solitude',
            antonyms: 'publicity, exposure',
            collocations: 'privacy concerns / safeguard patient privacy'
          },
          {
            word: 'cautious',
            phonetic: '/ˈkɔːʃəs/',
            textbookRef: '人教版选择性必修一 Unit 2 P18',
            polysemyAndPos: 'adj. 谨慎的，审慎的，小心的（高考阅读作者态度题高频词）',
            wordFamily: 'caution (n. 谨慎；v. 警告) → cautious (adj.) → cautiously (adv.)',
            confusable: { pairs: 'cautious (谨慎的) vs curious (好奇的)', mnemonic: 'caut- 含“小心防备”，不要和 curi-（好奇）混淆' },
            synonyms: 'prudent, careful, guarded',
            antonyms: 'reckless, hasty, careless',
            collocations: 'remain cautious about / take a cautious approach'
          },
          {
            word: 'empathy',
            phonetic: '/ˈempəθi/',
            textbookRef: '人教版选择性必修四 Unit 3 P30',
            polysemyAndPos: 'n. 共情，同理心，感同身受',
            wordFamily: 'empathy (n.) → empathetic (adj. 有同理心的) → empathize (v. 产生共鸣)',
            confusable: { pairs: 'empathy (感同身受的共情) vs sympathy (居高临下或由衷的同情)', mnemonic: 'em- (进入里面) + pathy (情感) = 走进他人内心感受' },
            synonyms: 'compassion, understanding, rapport',
            antonyms: 'indifference, apathy',
            collocations: 'human empathy / show empathy toward patients'
          },
          {
            word: 'algorithm',
            phonetic: '/ˈælɡərɪðəm/',
            textbookRef: '人教版选择性必修一 Unit 2 P20',
            polysemyAndPos: 'n. 算法，计算程序规则',
            wordFamily: 'algorithm (n.) → algorithmic (adj. 算法的)',
            confusable: { pairs: 'algorithm (算法) vs rhythm (节奏，韵律)', mnemonic: 'algo- 源自阿拉伯数学家名字，加上 rhythm 的尾音记忆“算法逻辑节奏”' },
            synonyms: 'formula, computation, logic model',
            antonyms: 'intuition, guesswork',
            collocations: 'recommendation algorithm / algorithmic mapping'
          },
          {
            word: 'breakthrough',
            phonetic: '/ˈbreɪkθruː/',
            textbookRef: '人教版选择性必修一 Unit 1 P8',
            polysemyAndPos: 'n. 重大突破，关键进展',
            wordFamily: 'break through (突破) → breakthrough (n.)',
            confusable: { pairs: 'breakthrough (突破进展) vs breakdown (故障，崩溃，细目分类)', mnemonic: 'break + through（穿透阻碍向前）= 重大突破' },
            synonyms: 'milestone, leap, advance',
            antonyms: 'setback, deadlock, regression',
            collocations: 'make a real breakthrough / technological breakthrough'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Many elderly patients spoke only local dialects that standard medical software failed to recognize, forcing nurses to rely on hurried gestures or wait hours for a relative to translate symptoms accurately.',
            zh: '许多年长患者只讲地方方言，标准医疗软件难以识别，迫使护士只能依靠仓促的手势沟通，或花数小时等待亲属到场准确转述症状。',
            segments: [
              { text: 'Many elderly patients spoke only local dialects', role: 'trunk', label: '主谓宾主干' },
              { text: 'that standard medical software failed to recognize,', role: 'modifier', label: 'that 引导定语从句修饰 dialects' },
              { text: 'forcing nurses to rely on hurried gestures or wait hours for a relative to translate symptoms accurately.', role: 'modifier', label: '现在分词短语作结果状语' }
            ],
            trunkSummary: 'Many elderly patients spoke only local dialects',
            modifierSummary: '定语从句补充说明方言不被软件识别，现在分词 forcing... 引出由此导致的现实困境。',
            gaokaoGrammarPoint: 'that 引导限制性定语从句 + 现在分词 forcing 作自然结果状语'
          },
          {
            id: 'syn_2',
            sentence: 'As rural clinics adopt more purpose-built tools like these, engineers say the real breakthrough lies not in flashy hardware, but in designing technology that quietly meets people where they live.',
            zh: '随着乡村诊所采用更多此类专用工具，工程师们表示，真正的突破不在于炫目的硬件，而在于设计出安静贴合民众真实生活的技术。',
            segments: [
              { text: 'As rural clinics adopt more purpose-built tools like these,', role: 'modifier', label: 'as 引导时间/伴随状语从句' },
              { text: 'engineers say the real breakthrough lies not in flashy hardware, but in designing technology', role: 'trunk', label: '主句及 not...but... 宾语从句核心' },
              { text: 'that quietly meets people where they live.', role: 'modifier', label: '定语从句及地点状语从句' }
            ],
            trunkSummary: 'engineers say the real breakthrough lies not in flashy hardware, but in designing technology',
            modifierSummary: '句首 as 从句交代背景，句末 that 定语从句与 where 地点从句精准界定好技术的标准。',
            gaokaoGrammarPoint: 'not in... but in... 并列结构 + where 引导地点状语从句'
          }
        ],
        questions: [
          {
            qNo: '28',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'What made communication difficult in remote mountain clinics before the trial?',
            options: [
              'A. Doctors refused to learn basic medical terms.',
              'B. Elderly patients mostly spoke unrecognized local dialects.',
              'C. Rural clinics lacked reliable electricity for medical instruments.',
              'D. Relatives were unwilling to accompany patients to hospitals.'
            ],
            answer: 'B',
            evidenceQuote: 'Many elderly patients spoke only local dialects that standard medical software failed to recognize',
            paraphraseMap: 'spoke only local dialects that standard medical software failed to recognize -> spoke unrecognized local dialects',
            distractors: 'A项Doctors refused无中生有；C项电力问题未提及；D项是等待亲属耗时而非亲属不愿陪同。',
            analysis: '第一段指出主要障碍在于许多老年患者只说当地高识别难度的方言，标准医疗软件无法听懂，故选 B。'
          },
          {
            qNo: '29',
            score: 2.5,
            typeTag: '细节对比题',
            stem: 'How do the new earbuds differ from ordinary consumer translation apps?',
            options: [
              'A. They store patient voice files on cloud servers for research.',
              'B. They automatically prescribe medicine based on symptoms.',
              'C. They operate offline with dialect and clinical vocabulary models.',
              'D. They translate Mandarin exclusively into foreign languages.'
            ],
            answer: 'C',
            evidenceQuote: 'Unlike consumer translation apps that depend heavily on high-speed cloud servers, the new device runs an offline acoustic model trained on 18 regional dialects and 2,400 common clinical terms',
            paraphraseMap: 'runs an offline acoustic model trained on 18 regional dialects and 2,400 common clinical terms -> operate offline with dialect and clinical vocabulary models',
            distractors: 'A项与第三段no voice recordings are uploaded相反；B项自动开药未提及；D项为方言与普通话互译而非外语。',
            analysis: '第二段通过 Unlike 明确对比：新款翻译耳机无需云端联网，采用离线模型且内置18种方言和常见临床词汇，故选 C。'
          },
          {
            qNo: '30',
            score: 2.5,
            typeTag: '段落主旨与态度理解',
            stem: 'What does Dr. Lin emphasize in paragraph 4?',
            options: [
              'A. Earbuds are too expensive for most township clinics.',
              'B. Algorithmic tools still need to be paired with human observation.',
              'C. Elders prefer visual cards to spoken explanations.',
              'D. Side effects are often ignored by medical software engineers.'
            ],
            answer: 'B',
            evidenceQuote: 'Yet the researchers remain cautious about treating technology as a complete replacement for human empathy. ... Her team now trains local health workers to pair the earbuds with unhurried eye contact',
            paraphraseMap: 'cautious about treating technology as a complete replacement for human empathy -> Algorithmic tools still need to be paired with human observation',
            distractors: 'A项价格昂贵未提及；C项并非二选一偏好而是搭配使用；D项歪曲“患者犹豫未提副作用”的细节。',
            analysis: '第四段通过林医生的话强调算法虽能译词，却无法察觉老人手指微颤等细微神态，因此智能工具必须与医务人员的人文观察和眼神交流配合使用，故选 B。'
          },
          {
            qNo: '31',
            score: 2.5,
            typeTag: '写作目的题',
            stem: 'What is the author\'s main purpose in writing the text?',
            options: [
              'A. To promote a commercial brand of consumer earbuds.',
              'B. To warn against privacy risks in rural health bureaus.',
              'C. To introduce a practical medical translation tool and its balanced use.',
              'D. To compare healthcare funding between urban and rural areas.'
            ],
            answer: 'C',
            evidenceQuote: 'pilot lightweight, clip-on translation earbuds tailored for grassroots clinics ... remain cautious about treating technology as a complete replacement for human empathy ... designing technology that quietly meets people where they live',
            paraphraseMap: '客观介绍基层医疗方言翻译耳机的实用成效及人与科技协同的平衡理念',
            distractors: 'A项文中未提商业品牌推广；B项耳机已离线保护隐私，并非警告风险；D项城乡医疗经费对比未展开。',
            analysis: '全文先交代乡村问诊语言障碍，再介绍离线方言翻译耳机的原理、成效与隐私保障，继而点明科技需配合人文关怀的理性立场，意在介绍这一实用医疗工具及其平衡应用，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科技与人文平衡观点',
            source: '尽管智能工具提升了效率，但它们无法完全替代医生面对面的关怀与细致观察。',
            reference: 'Although smart tools boost efficiency, they cannot completely replace doctors\' face-to-face empathy and careful observation.',
            keyPoints: [
              { label: '提升效率', patterns: ['boost efficiency', 'improve efficiency'] },
              { label: '完全替代', patterns: ['completely replace', 'replace'] }
            ]
          },
          {
            directionLabel: '汉译英 · 科技服务人类主题句',
            source: '真正的创新在于架起科技与日常实际需求之间的桥梁，让技术负责任地服务人类。',
            reference: 'Real innovation lies in bridging the gap between technology and everyday practical needs, making technology serve humanity responsibly.',
            keyPoints: [
              { label: '架起桥梁', patterns: ['bridging the gap', 'bridge the gap'] },
              { label: '负责任地服务人类', patterns: ['serve humanity responsibly'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 04: Reading D ====================
      {
        q_id: 'qb_en_hb_s01_04',
        sectionKey: 'reading_d',
        topicKey: 'psychology_mindset',
        title: 'Reading D · Why Boredom Sparks Teenage Creativity',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

Wait five minutes at a bus stop today, and watch what nearly every teenager does within ten seconds: a hand slides into a pocket, a bright screen lights up, and thumbs begin scrolling. Modern adolescents rarely experience an uninterrupted gap of unstructured time. Yet psychologists studying cognitive development warn that by banishing boredom altogether, we may be quietly starving one of the brain's richest engines of original thought.

Boredom is often mistaken for laziness, but neuroscientists view it as an internal alarm signaling that our current environment lacks meaningful stimulation. When no external feed occupies our attention, the brain shifts from the focused "task-positive network" into the "default mode network" (DMN)—a system active during daydreaming, memory weaving, and distant mental simulation. Far from sitting idle, the DMN links unrelated ideas stored across memory, producing unexpected solutions and creative storylines.

In a widely cited study led by psychologist Sandi Mann, participants were divided into two groups before completing a creative challenge: listing unusual uses for ordinary plastic cups. Those first assigned a monotonous fifteen-minute task—copying numbers from a directory—generated significantly more original ideas afterward than peers who had gone straight into the test or engaged in stimulating puzzles. Even passive daydreaming during a boring wait outperformed constant external entertainment.

For senior high students, however, constant micro-distractions between classes or before sleep leave the DMN with few quiet windows to operate. Whenever a mild wave of restlessness arrives, short videos offer an instant, low-effort reward. Over time, young minds grow accustomed to being fed ready-made images rather than tolerating the brief discomfort out of which personal curiosity grows.

Does this mean teenagers should abandon digital tools or endure hours of pointless waiting? Not at all. Cognitive researchers suggest scheduling modest "screen-free pockets"—such as a twenty-minute afternoon walk without headphones, or keeping a blank pocket notebook beside the bed. Allowing the mind to wander occasionally does not waste study time; rather, it gives young thinkers space to connect lessons, regulate mental fatigue, and rediscover questions worth asking.

32. Why does the author mention teenagers at a bus stop in paragraph 1?
A. To criticize poor public transportation schedules.
B. To show how quickly young people fill every idle moment with screens.
C. To prove that smartphones improve waiting efficiency.
D. To encourage schools to restrict phone use on buses.

33. What happens when the brain enters the "default mode network"?
A. All memory storage temporarily shuts down to save energy.
B. The brain demands stronger stimulation from short videos.
C. Unrelated memories connect to generate fresh, original ideas.
D. Students perform worse on routine copying exercises.

34. What did Sandi Mann's experiment demonstrate?
A. Copying telephone numbers reduces creative ability.
B. Solving puzzles is the best warm-up for original thinking.
C. Experiencing mild boredom can enhance subsequent creativity.
D. Fifteen minutes of rest lowers teenagers' concentration.

35. What is the author's attitude toward scheduling "screen-free pockets"?
A. Skeptical.
B. Supportive.
C. Indifferent.
D. Disapproving.`,
        sentences: [
          {
            en: 'Psychologists studying cognitive development warn that by banishing boredom altogether, we may be quietly starving one of the brain\'s richest engines of original thought.',
            zh: '研究认知发展的心理学家警告说，将无聊彻底驱逐出生活，可能会让我们悄然削弱大脑中最丰沛的原创意念引擎之一。',
            highlightWords: ['cognitive', 'banishing', 'original']
          },
          {
            en: 'Neuroscientists view boredom as an internal alarm signaling that our current environment lacks meaningful stimulation.',
            zh: '神经科学家将无聊视为一种内在警报，提示我们所处的当前环境缺乏有意义的刺激。',
            highlightWords: ['internal', 'signaling', 'stimulation']
          },
          {
            en: 'Far from sitting idle, the default mode network links unrelated ideas stored across memory, producing unexpected solutions.',
            zh: '默认模式网络非但没有闲置停摆，反而将储存在记忆各处的不相干想法联结起来，催生出意想不到的解决方案。',
            highlightWords: ['idle', 'links', 'unexpected']
          },
          {
            en: 'Over time, young minds grow accustomed to being fed ready-made images rather than tolerating the brief discomfort out of which curiosity grows.',
            zh: '久而久之，年轻的心灵会习惯于被投喂现成画面，而不愿忍受那段恰恰能孕育好奇心的短暂不适。',
            highlightWords: ['accustomed', 'tolerating', 'discomfort']
          },
          {
            en: 'Allowing the mind to wander occasionally does not waste study time; rather, it gives young thinkers space to regulate mental fatigue.',
            zh: '偶尔允许思绪漫游并不会浪费学习时间，相反，它为年轻的思考者留出了调节精神疲惫的空间。',
            highlightWords: ['wander', 'occasionally', 'fatigue']
          }
        ],
        vocabNetwork: [
          {
            word: 'cognitive',
            phonetic: '/ˈkɒɡnətɪv/',
            textbookRef: '人教版选择性必修一 Unit 4 P40',
            polysemyAndPos: 'adj. 认知的，感知与思维过程的',
            wordFamily: 'cognition (n. 认知) → cognitive (adj.) → cognitively (adv. 认知上地)',
            confusable: { pairs: 'cognitive (认知的，脑力理解的) vs emotional (情绪的)', mnemonic: 'cogn- 表示“知道、认识（recognize）”，与心智思考相关' },
            synonyms: 'mental, intellectual, perceptual',
            antonyms: 'physical, unconscious',
            collocations: 'cognitive development / cognitive flexibility'
          },
          {
            word: 'banish',
            phonetic: '/ˈbænɪʃ/',
            textbookRef: '人教版选择性必修二 Unit 1 P6',
            polysemyAndPos: 'v. 驱逐，消除，把……排除在外',
            wordFamily: 'banish (v.) → banishment (n. 驱逐，放逐)',
            confusable: { pairs: 'banish (驱逐，消除) vs vanish (突然消失)', mnemonic: 'ban (禁止) + ish = 明令禁止离开即“驱逐”；v 开头 vanish 像一阵风吹散“消失”' },
            synonyms: 'eliminate, expel, drive away',
            antonyms: 'welcome, embrace, foster',
            collocations: 'banish boredom altogether / banish negative thoughts'
          },
          {
            word: 'idle',
            phonetic: '/ˈaɪdl/',
            textbookRef: '人教版选择性必修四 Unit 4 P42',
            polysemyAndPos: 'adj. 闲置的，无所事事的，懒散的；v. 虚度，空转',
            wordFamily: 'idle (adj./v.) → idly (adv. 懒散地) → idleness (n. 闲散)',
            confusable: { pairs: 'idle (闲置的) vs idol (偶像) vs ideal (理想的)', mnemonic: 'idle 结尾 le 像躺平闲着；idol 有 o 像光环偶像；ideal 含 a 像A级理想' },
            synonyms: 'inactive, unoccupied, dormant',
            antonyms: 'busy, active, engaged',
            collocations: 'far from sitting idle / idle moments / stand idle'
          },
          {
            word: 'monotonous',
            phonetic: '/məˈnɒtənəs/',
            textbookRef: '人教版选择性必修三 Unit 5 P52',
            polysemyAndPos: 'adj. 单调乏味的，千篇一律的',
            wordFamily: 'monotonous (adj.) → monotony (n. 单调，千篇一律)',
            confusable: { pairs: 'monotonous (单调重复的) vs mysterious (神秘的)', mnemonic: 'mono- (单一) + ton (音调) = 从头到尾只有一个音调，即单调' },
            synonyms: 'repetitive, tedious, dull',
            antonyms: 'varied, stimulating, dynamic',
            collocations: 'a monotonous task / break the monotony'
          },
          {
            word: 'generate',
            phonetic: '/ˈdʒenəreɪt/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'v. 产生，引发（想法/能量/收入）',
            wordFamily: 'generate (v.) → generation (n. 一代人；产生) → generator (n. 发电机)',
            confusable: { pairs: 'generate (产生想法/能源) vs generalize (概括，笼统归纳)', mnemonic: 'gen- 表“生出（gene 基因）”，生出新点子即 generate' },
            synonyms: 'produce, spark, yield',
            antonyms: 'destroy, suppress, stifle',
            collocations: 'generate original ideas / generate clean electricity'
          },
          {
            word: 'distraction',
            phonetic: '/dɪˈstrækʃn/',
            textbookRef: '人教版选择性必修一 Unit 4 P42',
            polysemyAndPos: 'n. 分心之物，干扰，消遣',
            wordFamily: 'distract (v. 使分心) → distraction (n.) → distracted (adj. 注意力分散的)',
            confusable: { pairs: 'distract (把注意力拉走，分心) vs attract (吸引过来)', mnemonic: 'dis- (分开) + tract (拉) = 把心拉散即“分心”' },
            synonyms: 'interruption, disturbance, diversion',
            antonyms: 'focus, concentration, immersion',
            collocations: 'micro-distractions / minimize digital distractions'
          },
          {
            word: 'accustomed',
            phonetic: '/əˈkʌstəmd/',
            textbookRef: '人教版选择性必修二 Unit 2 P14',
            polysemyAndPos: 'adj. 习惯于……的（be/grow accustomed to doing）',
            wordFamily: 'accustom (v. 使习惯) → accustomed (adj.) → custom (n. 习俗)',
            confusable: { pairs: 'be accustomed to doing (习惯于，to为介词) vs used to do (过去常常)', mnemonic: 'ac- + custom（习惯）= 养成习惯，后接动名词' },
            synonyms: 'used to, familiar with, adapted to',
            antonyms: 'unaccustomed, unfamiliar',
            collocations: 'grow accustomed to instant rewards / accustomed routine'
          },
          {
            word: 'tolerate',
            phonetic: '/ˈtɒləreɪt/',
            textbookRef: '人教版选择性必修三 Unit 4 P38',
            polysemyAndPos: 'v. 容忍，忍受，宽容',
            wordFamily: 'tolerate (v.) → tolerance (n. 容忍，耐受力) → tolerant (adj. 宽容的)',
            confusable: { pairs: 'tolerate (忍受，容忍) vs imitate (模仿)', mnemonic: 'toler- 表“承受重量”，承受不适即 tolerate' },
            synonyms: 'endure, bear, put up with',
            antonyms: 'reject, resist, forbid',
            collocations: 'tolerate brief discomfort / zero tolerance for'
          },
          {
            word: 'fatigue',
            phonetic: '/fəˈtiːɡ/',
            textbookRef: '人教版选择性必修二 Unit 5 P54',
            polysemyAndPos: 'n. 极度疲惫，劳累；v. 使疲惫',
            wordFamily: 'fatigue (n./v.) → fatigued (adj. 疲惫不堪的)',
            confusable: { pairs: 'fatigue (身心疲惫) vs figure (身材，数字)', mnemonic: '读音似“乏踢”，累到腿都踢不动就是 fatigue' },
            synonyms: 'exhaustion, weariness, burnout',
            antonyms: 'vitality, vigor, energy',
            collocations: 'regulate mental fatigue / relieve screen fatigue'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Psychologists studying cognitive development warn that by banishing boredom altogether, we may be quietly starving one of the brain\'s richest engines of original thought.',
            zh: '研究认知发展的心理学家警告说，将无聊彻底驱逐出生活，可能会让我们悄然削弱大脑中最丰沛的原创意念引擎之一。',
            segments: [
              { text: 'Psychologists', role: 'trunk', label: '主语' },
              { text: 'studying cognitive development', role: 'modifier', label: '现在分词作后置定语' },
              { text: 'warn', role: 'trunk', label: '核心谓语' },
              { text: 'that by banishing boredom altogether, we may be quietly starving one of the brain\'s richest engines of original thought.', role: 'modifier', label: 'that 引导宾语从句（含方式状语）' }
            ],
            trunkSummary: 'Psychologists warn that we may be starving one of the brain\'s engines',
            modifierSummary: 'studying... 修饰 psychologists，by banishing... 点明导致创造力匮乏的方式原因。',
            gaokaoGrammarPoint: '现在分词作后置定语 + that 引导宾语从句 + 进行体情态动词 may be doing 表正在发生的隐性后果'
          },
          {
            id: 'syn_2',
            sentence: 'Over time, young minds grow accustomed to being fed ready-made images rather than tolerating the brief discomfort out of which personal curiosity grows.',
            zh: '久而久之，年轻的心灵会习惯于被投喂现成画面，而不愿忍受那段恰恰能孕育个人好奇心的短暂不适。',
            segments: [
              { text: 'Over time,', role: 'modifier', label: '时间状语' },
              { text: 'young minds grow accustomed to being fed ready-made images', role: 'trunk', label: '主系表核心主干' },
              { text: 'rather than tolerating the brief discomfort', role: 'modifier', label: 'rather than 并列对比成分' },
              { text: 'out of which personal curiosity grows.', role: 'modifier', label: '介词+which引导定语从句' }
            ],
            trunkSummary: 'young minds grow accustomed to being fed ready-made images',
            modifierSummary: 'rather than 引出对比行为，out of which 引导定语从句修饰 discomfort（grow out of 源于……）。',
            gaokaoGrammarPoint: 'be accustomed to doing（被动动名词 being fed）+ 介词短语提前的定语从句 out of which'
          }
        ],
        questions: [
          {
            qNo: '32',
            score: 2.5,
            typeTag: '例证目的题',
            stem: 'Why does the author mention teenagers at a bus stop in paragraph 1?',
            options: [
              'A. To criticize poor public transportation schedules.',
              'B. To show how quickly young people fill every idle moment with screens.',
              'C. To prove that smartphones improve waiting efficiency.',
              'D. To encourage schools to restrict phone use on buses.'
            ],
            answer: 'B',
            evidenceQuote: 'watch what nearly every teenager does within ten seconds: a hand slides into a pocket, a bright screen lights up, and thumbs begin scrolling. Modern adolescents rarely experience an uninterrupted gap of unstructured time.',
            paraphraseMap: 'fill every idle moment with screens = within ten seconds ... thumbs begin scrolling / rarely experience an uninterrupted gap',
            distractors: 'A项公共交通时刻表偏离主旨；C项与下文担忧相反；D项学校限手机未在首段提及。',
            analysis: '第一段用公交站等车十秒钟就掏手机刷屏的场景，直观展现当代青少年几乎从不留白、瞬间用屏幕填满空闲时间的普遍现象，为后文引出“无聊的价值”铺垫，故选 B。'
          },
          {
            qNo: '33',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'What happens when the brain enters the "default mode network"?',
            options: [
              'A. All memory storage temporarily shuts down to save energy.',
              'B. The brain demands stronger stimulation from short videos.',
              'C. Unrelated memories connect to generate fresh, original ideas.',
              'D. Students perform worse on routine copying exercises.'
            ],
            answer: 'C',
            evidenceQuote: 'Far from sitting idle, the DMN links unrelated ideas stored across memory, producing unexpected solutions and creative storylines.',
            paraphraseMap: 'links unrelated ideas stored across memory, producing unexpected solutions -> Unrelated memories connect to generate fresh, original ideas',
            distractors: 'A项与Far from sitting idle相反；B项是人脑遇无聊刷视频的外部习惯而非DMN内部作用；D项为抄写实验反推错误。',
            analysis: '第二段末句明确解释默认模式网络（DMN）并不闲置，而是把记忆中原本不相干的念头串联起来，催生意料之外的解决方案与创意构想，故选 C。'
          },
          {
            qNo: '34',
            score: 2.5,
            typeTag: '实验结论题',
            stem: 'What did Sandi Mann\'s experiment demonstrate?',
            options: [
              'A. Copying telephone numbers reduces creative ability.',
              'B. Solving puzzles is the best warm-up for original thinking.',
              'C. Experiencing mild boredom can enhance subsequent creativity.',
              'D. Fifteen minutes of rest lowers teenagers\' concentration.'
            ],
            answer: 'C',
            evidenceQuote: 'Those first assigned a monotonous fifteen-minute task—copying numbers from a directory—generated significantly more original ideas afterward than peers who had gone straight into the test or engaged in stimulating puzzles.',
            paraphraseMap: 'assigned a monotonous fifteen-minute task ... generated significantly more original ideas afterward -> Experiencing mild boredom can enhance subsequent creativity',
            distractors: 'A项与实验结果正相反；B项与实验对比中“拼图组不如单调抄写组”相反；D项文中未提降低专注力。',
            analysis: '第三段实验表明，先经历15分钟单调抄写数字（轻度无聊）的受试者，随后想出的塑料杯创意用途显著多于直接测试组和拼图组，说明适度无聊能激发后续创造力，故选 C。'
          },
          {
            qNo: '35',
            score: 2.5,
            typeTag: '观点态度题',
            stem: 'What is the author\'s attitude toward scheduling "screen-free pockets"?',
            options: [
              'A. Skeptical.',
              'B. Supportive.',
              'C. Indifferent.',
              'D. Disapproving.'
            ],
            answer: 'B',
            evidenceQuote: 'Allowing the mind to wander occasionally does not waste study time; rather, it gives young thinkers space to connect lessons, regulate mental fatigue, and rediscover questions worth asking.',
            paraphraseMap: '肯定“无屏幕留白时段”不仅不浪费学习时间，还能整合所学、调节疲劳并重拾好奇心 -> Supportive',
            distractors: 'A项怀疑、C项漠不关心、D项不赞成均与末段积极肯定态度相悖。',
            analysis: '最后一段介绍认知研究者建议的“无屏幕留白时间”，并积极论证这绝非浪费学习时间，而是有助于整合知识、缓解精神疲劳和找回有价值的问题，故作者态度为支持（Supportive），选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 心态调节与深度思考',
            source: '允许思绪偶尔漫游并不会浪费时间；相反，它能帮我们调节疲劳并激发灵感。',
            reference: 'Allowing the mind to wander occasionally does not waste time; rather, it helps us regulate fatigue and spark inspiration.',
            keyPoints: [
              { label: '调节疲劳', patterns: ['regulate fatigue', 'relieve fatigue'] },
              { label: '相反，而是', patterns: ['rather', 'instead'] }
            ]
          },
          {
            directionLabel: '汉译英 · 面对短暂不适的心理韧性',
            source: '学会忍受短暂的无聊与不适，能让我们以更客观和有创造力的视角看待问题。',
            reference: 'Learning to tolerate brief boredom and discomfort enables us to view problems from a more objective and creative perspective.',
            keyPoints: [
              { label: '忍受短暂不适', patterns: ['tolerate', 'discomfort'] },
              { label: '客观视角', patterns: ['objective', 'perspective'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 05: Seven-Choose-Five ====================
      {
        q_id: 'qb_en_hb_s01_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'health_wellbeing',
        title: '7选5 · Science-Backed Evening Routines for Better Sleep',
        stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Many high school students assume that falling asleep quickly is simply a matter of closing their eyes after finishing homework. Yet sleep researchers point out that the brain cannot switch from intense mental focus to deep rest in an instant. ___36___ Building a consistent, low-stimulation evening routine helps signal your nervous system that the workday has ended.

● Dim Overhead Lights One Hour Earlier
Your internal body clock relies heavily on light cues to release melatonin, the hormone that prepares your body for rest. Bright white ceiling lights keep the brain convinced it is still midday. ___37___ Switching to a warm-toned desk lamp after 9:30 p.m. creates a gentle visual sunset indoors.

● Offload Tomorrow's Worries onto Paper
Ever noticed how unfinished math problems or upcoming speeches suddenly echo louder once the room goes dark? Keeping a small notepad beside your desk solves this cleanly. ___38___ Studies show that writing a brief three-item to-do list for the next morning noticeably shortens the time it takes to fall asleep.

● Keep Evening Exercise Gentle
Physical activity supports deep sleep, yet timing matters greatly. Vigorous running or competitive ball games within ninety minutes of bedtime raise core body temperature and heart rate. ___39___ Gentle stretching or slow breathing exercises, by contrast, lower muscle tension without overstimulating the body.

● Protect the Bed as a Rest-Only Zone
___40___ If you routinely read textbooks, answer group chats, or scroll through short videos under the covers, your brain begins associating the pillow with mental effort rather than calm. Even if your bedroom is small, try completing evening review at your desk or kitchen table so your bed stays linked strictly to recovery.

A. Instead, it needs a gradual cooling-down period just like an engine after a long drive.
B. However, skipping dinner completely rarely improves overnight digestion.
C. Therefore, save intense workouts for the afternoon or early evening whenever possible.
D. Spend five minutes jotting down lingering tasks so your mind stops rehearsing them.
E. Where you study in the evening shapes how quickly your mind settles later on.
F. For that reason, harsh brightness right before bed often delays natural drowsiness.
G. Drinking three cups of green tea after dinner keeps students focused until midnight.`,
        optionsPool: [
          'A. Instead, it needs a gradual cooling-down period just like an engine after a long drive.',
          'B. However, skipping dinner completely rarely improves overnight digestion.',
          'C. Therefore, save intense workouts for the afternoon or early evening whenever possible.',
          'D. Spend five minutes jotting down lingering tasks so your mind stops rehearsing them.',
          'E. Where you study in the evening shapes how quickly your mind settles later on.',
          'F. For that reason, harsh brightness right before bed often delays natural drowsiness.',
          'G. Drinking three cups of green tea after dinner keeps students focused until midnight.'
        ],
        sentences: [
          {
            en: 'Sleep researchers point out that the brain cannot switch from intense mental focus to deep rest in an instant.',
            zh: '睡眠研究人员指出，大脑无法在高强度脑力专注与深度休息之间瞬间完成切换。',
            highlightWords: ['intense', 'focus', 'instant']
          },
          {
            en: 'Building a consistent, low-stimulation evening routine helps signal your nervous system that the workday has ended.',
            zh: '建立一套规律且低刺激的睡前程序，有助于向神经系统发出一天学习任务已经结束的信号。',
            highlightWords: ['consistent', 'routine', 'nervous']
          },
          {
            en: 'Your internal body clock relies heavily on light cues to release melatonin, the hormone that prepares your body for rest.',
            zh: '人体的生物钟高度依赖光线信号来分泌褪黑素，这种激素能使身体做好休息准备。',
            highlightWords: ['melatonin', 'hormone', 'cues']
          },
          {
            en: 'Studies show that writing a brief three-item to-do list for the next morning noticeably shortens the time it takes to fall asleep.',
            zh: '研究表明，为次日清晨列一张简短的三项待办清单，能显著缩短入睡所需的时间。',
            highlightWords: ['noticeably', 'shortens', 'list']
          },
          {
            en: 'Gentle stretching or slow breathing exercises, by contrast, lower muscle tension without overstimulating the body.',
            zh: '相比之下，轻柔的拉伸或缓慢呼吸练习能够缓解肌肉紧绷，且不会过度刺激身体。',
            highlightWords: ['stretching', 'tension', 'overstimulating']
          },
          {
            en: 'If you routinely read textbooks or scroll through short videos under the covers, your brain begins associating the pillow with mental effort rather than calm.',
            zh: '如果你习惯躲在被窝里读课本或刷短视频，大脑就会逐渐将枕头与脑力消耗而非平静休息联系起来。',
            highlightWords: ['routinely', 'associating', 'effort']
          }
        ],
        vocabNetwork: [
          {
            word: 'consistent',
            phonetic: '/kənˈsɪstənt/',
            textbookRef: '人教版选择性必修二 Unit 3 P26',
            polysemyAndPos: 'adj. 一贯的，持续稳定的，前后一致的',
            wordFamily: 'consist (v. 组成，在于) → consistent (adj.) → consistently (adv.) → consistency (n. 一致性)',
            confusable: { pairs: 'consistent (前后一致的，稳定的) vs insistent (坚持不懈的)', mnemonic: 'con- (共同) + sist (站立) = 始终站在同一立场，即一贯稳定' },
            synonyms: 'steady, regular, uniform',
            antonyms: 'erratic, inconsistent, irregular',
            collocations: 'a consistent evening routine / consistent with the data'
          },
          {
            word: 'cue',
            phonetic: '/kjuː/',
            textbookRef: '人教版选择性必修二 Unit 2 P18',
            polysemyAndPos: 'n. 提示，信号，暗示；v. 给……提示',
            wordFamily: 'cue (n./v.)',
            confusable: { pairs: 'cue (信号，提示) vs clue (破案或解题线索) vs queue (排队队列)', mnemonic: 'clue 多 l（look 寻找线索）；cue 无 l 是舞台或生物钟的直接触发信号' },
            synonyms: 'signal, prompt, trigger',
            antonyms: 'block, silence',
            collocations: 'light cues / take one’s cue from'
          },
          {
            word: 'drowsiness',
            phonetic: '/ˈdraʊzinəs/',
            textbookRef: '人教版选择性必修三 Unit 2 P16',
            polysemyAndPos: 'n. 困倦，昏昏欲睡',
            wordFamily: 'drowsy (adj. 昏昏欲睡的) → drowsiness (n.) → drowsily (adv.)',
            confusable: { pairs: 'drowsy (困倦欲睡的) vs dizzy (头晕目眩的)', mnemonic: 'drowsy 像夜深（down）想睡；dizzy 含两个 z 像天旋地转' },
            synonyms: 'sleepiness, fatigue, lethargy',
            antonyms: 'alertness, wakefulness',
            collocations: 'delay natural drowsiness / overcome daytime drowsiness'
          },
          {
            word: 'jot',
            phonetic: '/dʒɒt/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'v. 草草记下，快速记下（jot down）；n. 一丁点儿',
            wordFamily: 'jot (v./n.) → jotted (v-ed)',
            confusable: { pairs: 'jot down (快速记录) vs jog (慢跑，轻推)', mnemonic: 'jot 结尾 t 像拿笔尖（tip）快速点记几笔' },
            synonyms: 'note down, record, scribble',
            antonyms: 'erase, forget',
            collocations: 'jot down lingering tasks / without a jot of doubt'
          },
          {
            word: 'linger',
            phonetic: '/ˈlɪŋɡə(r)/',
            textbookRef: '人教版选择性必修四 Unit 2 P18',
            polysemyAndPos: 'v. 徘徊不去，逗留，萦绕心头',
            wordFamily: 'linger (v.) → lingering (adj. 挥之不去的，持久的)',
            confusable: { pairs: 'linger (久留，萦绕) vs finger (手指；触摸)', mnemonic: 'l-i-n-g-e-r 像长（long）久停留在原地' },
            synonyms: 'remain, persist, loiter',
            antonyms: 'vanish, depart, fade',
            collocations: 'lingering tasks / linger in one’s memory'
          },
          {
            word: 'vigorous',
            phonetic: '/ˈvɪɡərəs/',
            textbookRef: '人教版选择性必修三 Unit 2 P18',
            polysemyAndPos: 'adj. 剧烈的，精力充沛的，强健有力的',
            wordFamily: 'vigor (n. 活力，精力) → vigorous (adj.) → vigorously (adv.)',
            confusable: { pairs: 'vigorous (剧烈有活力的) vs rigorous (严密的，严苛的)', mnemonic: 'vigor 开头 v 像胜利活力（vitality）；rigor 含 rig（规则严苛）' },
            synonyms: 'energetic, intense, strenuous',
            antonyms: 'gentle, mild, sluggish',
            collocations: 'vigorous running / make vigorous efforts'
          },
          {
            word: 'tension',
            phonetic: '/ˈtenʃn/',
            textbookRef: '人教版必修三 Unit 2 P20',
            polysemyAndPos: 'n. 紧张，紧绷状态；紧张局势',
            wordFamily: 'tense (adj. 紧张的) → tension (n.) → tensely (adv.)',
            confusable: { pairs: 'tension (紧张感，拉力) vs attention (注意力)', mnemonic: 'tens- 来自拉紧的绳子（tense），肌肉或情绪拉紧就是 tension' },
            synonyms: 'strain, stress, tightness',
            antonyms: 'relaxation, calm, ease',
            collocations: 'lower muscle tension / ease mental tension'
          },
          {
            word: 'associate',
            phonetic: '/əˈsəʊsieɪt/',
            textbookRef: '人教版选择性必修二 Unit 3 P28',
            polysemyAndPos: 'v. 将……联系起来（associate A with B）；n. 同事，伙伴；adj. 副的',
            wordFamily: 'associate (v./n.) → association (n. 关联，协会) → associated (adj. 相关的)',
            confusable: { pairs: 'associate A with B (把A与B联系起来) vs separate A from B (把A与B分开)', mnemonic: 'as- + soci (同伴、社会) = 把两个事物凑成同伴建立联系' },
            synonyms: 'connect, link, relate',
            antonyms: 'disconnect, separate, detach',
            collocations: 'associate the pillow with calm / in association with'
          },
          {
            word: 'recovery',
            phonetic: '/rɪˈkʌvəri/',
            textbookRef: '人教版必修一 Unit 4 P52',
            polysemyAndPos: 'n. 恢复精力，康复，复苏',
            wordFamily: 'recover (v. 恢复，寻回) → recovery (n.) → recoverable (adj. 可恢复的)',
            confusable: { pairs: 'recovery (恢复，康复) vs discovery (发现)', mnemonic: 're- (重新) + cover (盖上保护恢复元气) = 康复；dis- + cover (揭开盖子) = 发现' },
            synonyms: 'restoration, recuperation, healing',
            antonyms: 'exhaustion, decline, relapse',
            collocations: 'stay linked to recovery / make a full recovery'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Studies show that writing a brief three-item to-do list for the next morning noticeably shortens the time it takes to fall asleep.',
            zh: '研究表明，为次日清晨列一张简短的三项待办清单，能显著缩短入睡所需的时间。',
            segments: [
              { text: 'Studies show', role: 'trunk', label: '主谓核心' },
              { text: 'that writing a brief three-item to-do list for the next morning noticeably shortens the time', role: 'modifier', label: 'that 引导宾语从句（含动名词主语）' },
              { text: 'it takes to fall asleep.', role: 'modifier', label: '省略关系词的定语从句修饰 time' }
            ],
            trunkSummary: 'Studies show that writing a list shortens the time',
            modifierSummary: 'writing... 作宾从主语，it takes to fall asleep 为省略 that/which 的定语从句修饰 time。',
            gaokaoGrammarPoint: '动名词短语作主语 + 固定句型 the time (that) it takes to do sth'
          },
          {
            id: 'syn_2',
            sentence: 'If you routinely read textbooks, answer group chats, or scroll through short videos under the covers, your brain begins associating the pillow with mental effort rather than calm.',
            zh: '如果你习惯躲在被窝里读课本、回复群聊或刷短视频，大脑就会逐渐将枕头与脑力消耗而非平静休息联系起来。',
            segments: [
              { text: 'If you routinely read textbooks, answer group chats, or scroll through short videos under the covers,', role: 'modifier', label: 'if 引导条件状语从句' },
              { text: 'your brain begins associating the pillow with mental effort', role: 'trunk', label: '主句主谓宾' },
              { text: 'rather than calm.', role: 'modifier', label: 'rather than 对比成分' }
            ],
            trunkSummary: 'your brain begins associating the pillow with mental effort',
            modifierSummary: 'if 条件从句内含三组并列动作，主句揭示“条件反射联结”的睡眠心理学原理。',
            gaokaoGrammarPoint: 'if 条件状语从句 + 并列谓语动词 + associate A with B 固定搭配'
          }
        ],
        questions: [
          {
            qNo: '36',
            score: 2.5,
            typeTag: '七选五·句际转折衔接',
            stem: 'Gap 36',
            answer: 'A',
            evidenceQuote: 'the brain cannot switch from intense mental focus to deep rest in an instant. ___36___ Building a consistent, low-stimulation evening routine...',
            paraphraseMap: 'cannot switch ... in an instant 与 A 项 Instead, it needs a gradual cooling-down period 形成“不能瞬间切换—反而需要逐步降温过渡”的直接逻辑承接。',
            distractors: 'F项涉及光线亮度，尚未在首段出现；E项针对学习地点，属于末段内容。',
            analysis: '前句指出大脑无法在高强度专注与深度睡眠之间瞬间切换，A项以 Instead 承接并比喻“就像长途行驶后的引擎需要逐步冷却期”，自然过渡到下句建立睡前低刺激程序，故选 A。'
          },
          {
            qNo: '37',
            score: 2.5,
            typeTag: '七选五·因果承接句',
            stem: 'Gap 37',
            answer: 'F',
            evidenceQuote: 'Bright white ceiling lights keep the brain convinced it is still midday. ___37___ Switching to a warm-toned desk lamp...',
            paraphraseMap: 'Bright white ceiling lights 与 F 项 harsh brightness 精准复现，For that reason 承接前句因果，引出换用暖光台灯的做法。',
            distractors: 'A项已在首段使用且核心词为冷却期；C项针对剧烈运动，主题不符。',
            analysis: '前句说明明亮的吸顶白灯会让大脑误以为仍是正午，F项中的 harsh brightness 回指前句强光，指出“因此睡前刺眼强光常会推迟自然困意”，再顺接后文改用暖光台灯，故选 F。'
          },
          {
            qNo: '38',
            score: 2.5,
            typeTag: '七选五·做法具体化',
            stem: 'Gap 38',
            answer: 'D',
            evidenceQuote: 'Keeping a small notepad beside your desk solves this cleanly. ___38___ Studies show that writing a brief three-item to-do list...',
            paraphraseMap: 'small notepad + writing a brief three-item to-do list 与 D 项 jotting down lingering tasks 构成动宾同义呼应。',
            distractors: 'B项谈不吃晚饭，与备忘录无关；E项讨论学习地点，偏离本段“把担忧写下来”的主题。',
            analysis: '前句提出在书桌旁放小笔记本，D项具体说明做法：“花五分钟写下尚未完成的任务，让大脑停止反复预演”，与后句研究列待办清单无缝衔接，故选 D。'
          },
          {
            qNo: '39',
            score: 2.5,
            typeTag: '七选五·因果建议句',
            stem: 'Gap 39',
            answer: 'C',
            evidenceQuote: 'Vigorous running or competitive ball games within ninety minutes of bedtime raise core body temperature and heart rate. ___39___ Gentle stretching or slow breathing exercises, by contrast...',
            paraphraseMap: 'Vigorous running ... raise core body temperature 与 C 项 save intense workouts for the afternoon 形成直接因果建议，且与下句 Gentle stretching 构成对比。',
            distractors: 'B项讨论晚餐；G项喝绿茶与运动段落无关。',
            analysis: '前句指出睡前90分钟内剧烈运动会升高体温和心率，C项用 Therefore 引出结论：“尽可能把高强度锻炼留到下午或傍晚”，随后再用“相比之下轻柔拉伸……”形成对比，故选 C。'
          },
          {
            qNo: '40',
            score: 2.5,
            typeTag: '七选五·段落主题主旨句',
            stem: 'Gap 40',
            answer: 'E',
            evidenceQuote: '___40___ If you routinely read textbooks... under the covers, your brain begins associating the pillow with mental effort... try completing evening review at your desk',
            paraphraseMap: 'under the covers / at your desk or kitchen table 呼应 E 项 Where you study in the evening。',
            distractors: 'B、G两项为无关干扰项（饮食/饮茶）。',
            analysis: '设空位于末段段首，后文对比“在被窝里复习刷手机”与“在书桌或餐桌完成晚间复习”对大脑联想的影响，核心围绕晚间学习地点的选择，与 E 项“你在哪里进行晚间学习会影响大脑之后平静下来的速度”高度契合，故选 E。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 规律作息与身心健康',
            source: '保持规律的睡前作息，有助于在忙碌一天后让身心同时得到恢复。',
            reference: 'Maintaining a consistent evening routine helps refresh both body and mind after a busy day.',
            keyPoints: [
              { label: '保持规律作息', patterns: ['consistent', 'routine'] },
              { label: '身心焕然一新', patterns: ['refresh both body and mind'] }
            ]
          },
          {
            directionLabel: '汉译英 · 缓解压力与专注休息',
            source: '写下明天的待办事项能有效缓解焦虑，帮助我们把压力挡在门外。',
            reference: 'Writing down tomorrow\'s tasks can effectively relieve anxiety and help keep negative stress at bay.',
            keyPoints: [
              { label: '缓解焦虑', patterns: ['relieve anxiety', 'ease anxiety'] },
              { label: '控制压力', patterns: ['keep negative stress at bay', 'keep stress at bay'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 06: Cloze ====================
      {
        q_id: 'qb_en_hb_s01_06',
        sectionKey: 'cloze',
        topicKey: 'family_emotion',
        title: '完形填空 · Grandfather\'s Hand-Carved Chess Set',
        stem_text: `阅读下面短文，从每题所给的A、B、C、D四个选项中选出可以填入空白处的最佳选项。

When I moved into my grandfather's old wooden house after his passing, the quiet rooms felt heavier than I had expected. For the last two years of his life, we had barely spoken beyond brief holiday phone calls. I had been too ___41___ with university applications and college roommates to return to our quiet river town, convincing myself there would always be ___42___ time later.

Sorting through the attic on a drizzly Saturday, I spotted a dusty walnut box tucked behind a stack of gardening magazines. Inside lay the hand-carved wooden chess set my grandfather had spent an entire winter ___43___ when I was nine. Each piece bore tiny chisel marks where his steady thumb had ___44___ the smooth edges of the knights and rooks.

At the bottom of the box rested a folded sheet of ruled paper. Seeing my own childhood handwriting at the top, my breath ___45___. It was a scorecard we had kept during my twelfth summer, documenting seventeen games played on the front porch. Beside the final score—which I had narrowly ___46___—my grandfather had added a faded pencil note: "He didn't give up even after losing his queen. Proud of his patience."

A wave of ___47___ washed over me as I traced the faint graphite letters. All those months I had assumed my grandfather found my busy city life ___48___, yet he had carefully tucked away this small proof of our afternoon matches. Tears blurred the wood grain while I set the pieces gently upon the coffee table, ___49___ the afternoon rain drumming softly against the windowpane.

Just then, a neighbor knocked at the door carrying a jar of homemade plum jam. Seeing the chess set spread out, Mrs. Chen smiled warmly and told me how my grandfather used to ___50___ the wooden board every spring, hoping I might drop by for a rematch. "He always said you taught him to think three moves ahead," she added ___51___.

That evening, I cleaned every piece with olive oil until the dark walnut ___52___ its quiet glow. I realized then that love between generations rarely announces itself with dramatic speeches; more often, it waits ___53___ inside small, kept objects. The next morning, I invited my younger cousin over and placed the white pieces on his side of the board, eager to ___54___ the warmth my grandfather had left behind. Grief had not vanished, yet beside the polished knights, a quiet ___55___ had taken its place.

41. A. bored       B. absorbed    C. disappointed  D. alarmed
42. A. plenty of   B. short of    C. free from     D. proud of
43. A. purchasing  B. painting    C. shaping       D. repairing
44. A. sharpened   B. rounded     C. broken        D. hidden
45. A. quickened   B. eased       C. caught        D. cooled
46. A. lost        B. postponed   C. canceled      D. won
47. A. remorse     B. envy        C. pride         D. relief
48. A. admirable   B. distant     C. humorous      D. stressful
49. A. listening to B. arguing with C. searching for D. staring at
50. A. fold        B. polish      C. hide          D. lend
51. A. coldly      B. awkwardly   C. tenderly      D. urgently
52. A. lost        B. feared      C. regained      D. offered
53. A. patiently   B. noisily     C. carelessly    D. bitterly
54. A. lock away   B. pass on     C. put off       D. turn down
55. A. regret      B. panic       C. comfort       D. doubt`,
        sentences: [
          {
            en: 'I had been too absorbed with university applications to return to our quiet river town, convincing myself there would always be plenty of time later.',
            zh: '我曾一门心思扑在大学申请上，没能回到宁静的河畔小镇，还安慰自己以后总会有大把时间。',
            highlightWords: ['absorbed', 'convincing', 'plenty']
          },
          {
            en: 'Inside lay the hand-carved wooden chess set my grandfather had spent an entire winter shaping when I was nine.',
            zh: '盒子里静静躺着那副手工木雕国际象棋，是我九岁那年祖父花了一整个冬天细细雕琢而成的。',
            highlightWords: ['hand-carved', 'shaping', 'winter']
          },
          {
            en: 'All those months I had assumed my grandfather found my busy city life distant, yet he had carefully tucked away this small proof of our afternoon matches.',
            zh: '那些日子里我一直以为祖父觉得我忙碌的城市生活疏离冷漠，可他却小心珍藏着当年午后对弈的小小凭证。',
            highlightWords: ['assumed', 'distant', 'tucked']
          },
          {
            en: 'I realized then that love between generations rarely announces itself with dramatic speeches; more often, it waits patiently inside small, kept objects.',
            zh: '那一刻我明白，两代人之间的爱极少靠惊天动地的言辞宣告；更多时候，它只是耐心地安放在被珍藏的小物件里。',
            highlightWords: ['generations', 'dramatic', 'patiently']
          },
          {
            en: 'Grief had not vanished, yet beside the polished knights, a quiet comfort had taken its place.',
            zh: '悲伤并未消散，但在擦拭得温润光亮的木马棋子旁，一份宁静的慰藉悄然生根。',
            highlightWords: ['vanished', 'polished', 'comfort']
          }
        ],
        vocabNetwork: [
          {
            word: 'absorbed',
            phonetic: '/əbˈzɔːbd/',
            textbookRef: '人教版选择性必修二 Unit 1 P2',
            polysemyAndPos: 'adj. 全神贯注的，专心致志的（be absorbed in/with）',
            wordFamily: 'absorb (v. 吸收，吸引全神贯注) → absorbed (adj.) → absorbing (adj. 十分吸引人的)',
            confusable: { pairs: 'absorbed (全神贯注的) vs bored (感到无聊的)', mnemonic: 'ab- (吸纳) + sorb (吞下) = 心神被完全吸进去了，即全神贯注' },
            synonyms: 'immersed, engrossed, preoccupied',
            antonyms: 'distracted, indifferent',
            collocations: 'be absorbed with applications / absorbed in reading'
          },
          {
            word: 'carve',
            phonetic: '/kɑːv/',
            textbookRef: '人教版必修一 Unit 5 P64',
            polysemyAndPos: 'v. 雕刻，刻画；切（熟肉）；开创',
            wordFamily: 'carve (v.) → carving (n. 雕刻品，雕工) → hand-carved (adj. 手工雕刻的)',
            confusable: { pairs: 'carve (用刀雕刻) vs curve (弯曲)', mnemonic: 'carve 里有 a（像刻刀尖），用刀雕刻木头或石头' },
            synonyms: 'sculpt, chisel, engrave',
            antonyms: 'smooth over, flatten',
            collocations: 'hand-carved chess set / carve out a career'
          },
          {
            word: 'catch',
            phonetic: '/kætʃ/',
            textbookRef: '人教版必修三 Unit 3 P30',
            polysemyAndPos: 'v. （呼吸因震惊/感动）一窒，屏住（one’s breath caught）；赶上，抓住',
            wordFamily: 'catch (v.) → catching (adj. 迷人的，传染的)',
            confusable: { pairs: 'one’s breath caught (激动或震惊得屏住呼吸) vs catch one’s breath (喘口气)', mnemonic: '主语是 breath 时表示“呼吸卡住一屏”；主语是人时表示“歇口气”' },
            synonyms: 'pause, freeze, gasp',
            antonyms: 'exhale, relax',
            collocations: 'my breath caught / catch a glimpse of'
          },
          {
            word: 'narrowly',
            phonetic: '/ˈnærəʊli/',
            textbookRef: '人教版选择性必修一 Unit 5 P52',
            polysemyAndPos: 'adv. 勉强地，险胜地（narrowly win/escape）；狭隘地',
            wordFamily: 'narrow (adj. 狭窄的；v. 缩小) → narrowly (adv.)',
            confusable: { pairs: 'narrowly (险些，勉强以微弱差距) vs widely (广泛地)', mnemonic: 'narrow 是“窄”，差距窄到几乎没有就赢了 = 险胜' },
            synonyms: 'barely, closely, by a narrow margin',
            antonyms: 'easily, comfortably, widely',
            collocations: 'narrowly won / narrowly escape injury'
          },
          {
            word: 'remorse',
            phonetic: '/rɪˈmɔːs/',
            textbookRef: '人教版选择性必修四 Unit 1 P6',
            polysemyAndPos: 'n. 懊悔，深深的自责，内疚',
            wordFamily: 'remorse (n.) → remorseful (adj. 懊悔的) → remorseless (adj. 无情的)',
            confusable: { pairs: 'remorse (深切懊悔自责) vs relief (宽慰释然)', mnemonic: 're- (反复) + mors (咬) = 良心反复啃咬自己的内疚懊悔' },
            synonyms: 'regret, guilt, sorrow',
            antonyms: 'satisfaction, pride, indifference',
            collocations: 'a wave of remorse / feel remorseful for'
          },
          {
            word: 'distant',
            phonetic: '/ˈdɪstənt/',
            textbookRef: '人教版选择性必修一 Unit 2 P14',
            polysemyAndPos: 'adj. 疏远的，冷淡的；遥远的',
            wordFamily: 'distance (n. 距离，疏远) → distant (adj.) → distantly (adv.)',
            confusable: { pairs: 'distant (空间或情感上疏远的) vs distinct (截然不同的，清晰的)', mnemonic: 'di + stant (站得远远的) = 疏远、遥远' },
            synonyms: 'detached, remote, aloof',
            antonyms: 'intimate, close, affectionate',
            collocations: 'find one’s life distant / in the distant past'
          },
          {
            word: 'polish',
            phonetic: '/ˈpɒlɪʃ/',
            textbookRef: '人教版选择性必修三 Unit 1 P8',
            polysemyAndPos: 'v. 擦亮，打磨；润色（文章）；n. 光泽，鞋油',
            wordFamily: 'polish (v./n.) → polished (adj. 擦亮的，精湛得体的)',
            confusable: { pairs: 'polish (擦亮，润色) vs punish (惩罚)', mnemonic: '读音似“泡亮石”，擦亮打磨让木头或文章发光' },
            synonyms: 'shine, buff, refine',
            antonyms: 'dull, tarnish, roughen',
            collocations: 'polish the wooden board / polished knights / polish an essay'
          },
          {
            word: 'tenderly',
            phonetic: '/ˈtendəli/',
            textbookRef: '人教版选择性必修四 Unit 4 P40',
            polysemyAndPos: 'adv. 温柔地，体贴地，亲切地',
            wordFamily: 'tender (adj. 温柔的，细嫩的) → tenderly (adv.) → tenderness (n. 温柔)',
            confusable: { pairs: 'tenderly (温柔轻声地) vs awkwardly (尴尬笨拙地)', mnemonic: 'tender 本意柔软温和，对亲人说话温柔即 tenderly' },
            synonyms: 'gently, affectionately, warmly',
            antonyms: 'harshly, coldly, roughly',
            collocations: 'add tenderly / smile tenderly'
          },
          {
            word: 'vanish',
            phonetic: '/ˈvænɪʃ/',
            textbookRef: '人教版必修二 Unit 5 P56',
            polysemyAndPos: 'v. 突然消失，消散，不复存在',
            wordFamily: 'vanish (v.) → vanishing (adj. 正在消失的)',
            confusable: { pairs: 'vanish (自行消失不见) vs banish (人为驱逐)', mnemonic: 'v 开头像风吹散，不知不觉消失' },
            synonyms: 'disappear, fade, evaporate',
            antonyms: 'appear, emerge, linger',
            collocations: 'grief had not vanished / vanish without a trace'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Inside lay the hand-carved wooden chess set my grandfather had spent an entire winter shaping when I was nine.',
            zh: '盒子里静静躺着那副手工木雕国际象棋，是我九岁那年祖父花了一整个冬天细细雕琢而成的。',
            segments: [
              { text: 'Inside lay the hand-carved wooden chess set', role: 'trunk', label: '地点副词前置引起的完全倒装主干' },
              { text: 'my grandfather had spent an entire winter shaping', role: 'modifier', label: '省略关系词的定语从句' },
              { text: 'when I was nine.', role: 'modifier', label: '时间状语从句' }
            ],
            trunkSummary: 'Inside lay the hand-carved wooden chess set',
            modifierSummary: '省略 that/which 的定语从句修饰 chess set，且过去完成时强调雕棋发生在我回忆之前。',
            gaokaoGrammarPoint: '地点副词 inside 置于句首引起的全部倒装 + spend time (in) doing 结构作定语从句'
          },
          {
            id: 'syn_2',
            sentence: 'I realized then that love between generations rarely announces itself with dramatic speeches; more often, it waits patiently inside small, kept objects.',
            zh: '那一刻我明白，两代人之间的爱极少靠惊天动地的言辞宣告；更多时候，它只是耐心地安放在被珍藏的小物件里。',
            segments: [
              { text: 'I realized then', role: 'trunk', label: '主谓核心' },
              { text: 'that love between generations rarely announces itself with dramatic speeches;', role: 'modifier', label: 'that 引导宾语从句' },
              { text: 'more often, it waits patiently inside small, kept objects.', role: 'modifier', label: '分号后并列句主旨升华' }
            ],
            trunkSummary: 'I realized then that love rarely announces itself; it waits patiently inside small objects',
            modifierSummary: '过去分词 kept 作前置定语修饰 objects，拟人手法凸显亲情无声陪伴的主题。',
            gaokaoGrammarPoint: '分号连接并列对照句 + 过去分词 kept 作前置定语'
          }
        ],
        questions: [
          { qNo: '41', score: 1, typeTag: '完形·形容词搭配', stem: '41', options: ['A. bored', 'B. absorbed', 'C. disappointed', 'D. alarmed'], answer: 'B', evidenceQuote: 'too ___ with university applications and college roommates to return', paraphraseMap: 'be absorbed with 忙于、专注于大学申请', distractors: 'bored 厌烦；disappointed 失望；alarmed 惊恐，均不符合忙于大学事务的语境。', analysis: '前文说疏于回家，后文解释自己一直忙于大学申请和室友事务，be absorbed with 意为“全神贯注于、忙于”，故选 B。' },
          { qNo: '42', score: 1, typeTag: '完形·短语辨析', stem: '42', options: ['A. plenty of', 'B. short of', 'C. free from', 'D. proud of'], answer: 'A', evidenceQuote: 'convincing myself there would always be ___ time later', paraphraseMap: '以为以后总有充足的时间（plenty of time）', distractors: 'short of 缺少；free from 免于；proud of 自豪，与自我安慰拖延回家的心理不符。', analysis: '作者年轻时安慰自己以后“总会有大把时间（plenty of time）”，才导致与祖父联系越来越少，故选 A。' },
          { qNo: '43', score: 1, typeTag: '完形·动词辨析', stem: '43', options: ['A. purchasing', 'B. painting', 'C. shaping', 'D. repairing'], answer: 'C', evidenceQuote: 'hand-carved wooden chess set ... spent an entire winter ___', paraphraseMap: '手工木雕象棋对应花了一整个冬天雕刻成形（shaping）', distractors: 'purchasing 购买与 hand-carved 矛盾；painting 涂漆、repairing 修理未体现凿痕刻制。', analysis: '后句明确提到每颗棋子上都有细小的凿刀印记，可见祖父是花了一整个冬天亲手雕琢塑造（shaping）这副棋，故选 C。' },
          { qNo: '44', score: 1, typeTag: '完形·熟词生义动词', stem: '44', options: ['A. sharpened', 'B. rounded', 'C. broken', 'D. hidden'], answer: 'B', evidenceQuote: 'steady thumb had ___ the smooth edges of the knights and rooks', paraphraseMap: '将棋子边缘打磨圆润（rounded）呼应 smooth edges', distractors: 'sharpened 磨尖与 smooth edges 矛盾；broken 弄碎、hidden 隐藏均不合理。', analysis: '下文对应 smooth edges（光滑边缘），round 作动词意为“使圆润光滑”，恰当描写祖父细心磨平棱角的手工动作，故选 B。' },
          { qNo: '45', score: 1, typeTag: '完形·动作神态固定搭配', stem: '45', options: ['A. quickened', 'B. eased', 'C. caught', 'D. cooled'], answer: 'C', evidenceQuote: 'Seeing my own childhood handwriting at the top, my breath ___', paraphraseMap: '突然看到儿时笔迹时呼吸一滞（one’s breath caught）', distractors: 'eased 放松、cooled 冷却不符瞬间震撼；quickened 多接 pulse/heartbeat。', analysis: '看见自己十二岁时的笔迹瞬间愣住、激动屏息，英文常用固定描写 my breath caught，故选 C。' },
          { qNo: '46', score: 1, typeTag: '完形·语境反推', stem: '46', options: ['A. lost', 'B. postponed', 'C. canceled', 'D. won'], answer: 'D', evidenceQuote: 'which I had narrowly ___ ... "He didn\'t give up even after losing his queen."', paraphraseMap: '虽丢失皇后却没有放弃并最终险胜（narrowly won）', distractors: '后文祖父夸赞“没放弃、有耐心”，说明在丢子劣势下仍勉强赢下了棋局。', analysis: 'narrowly won 表示“险胜”。祖父批注写着“哪怕丢了皇后也没放弃，为他的耐心骄傲”，正印证作者逆转险胜，故选 D。' },
          { qNo: '47', score: 1, typeTag: '完形·情感名词', stem: '47', options: ['A. remorse', 'B. envy', 'C. pride', 'D. relief'], answer: 'A', evidenceQuote: 'A wave of ___ washed over me ... All those months I had assumed... Tears blurred', paraphraseMap: '想起自己此前忙于城市生活冷落祖父，涌上一阵懊悔自责（remorse）', distractors: 'envy 嫉妒、pride 自豪、relief 宽慰均不符合下文流泪自责的语境。', analysis: '得知祖父一直珍藏儿时记分单并写下暖心评语，对比自己两年来极少探望，作者内心涌起深深的愧疚与懊悔（remorse），故选 A。' },
          { qNo: '48', score: 1, typeTag: '完形·形容词情感辨析', stem: '48', options: ['A. admirable', 'B. distant', 'C. humorous', 'D. stressful'], answer: 'B', evidenceQuote: 'assumed my grandfather found my busy city life ___, yet he had carefully tucked away this small proof', paraphraseMap: '以为祖父觉得自己疏离（distant），与后句珍藏温暖回忆形成转折', distractors: 'admirable 令人钦佩、humorous 幽默、stressful 有压力，均无法与 yet 构成“疏远误解—深情珍藏”的对比。', analysis: '首段交代作者和祖父很少联系，此处自以为祖父觉得自己的城市生活让他觉得疏远（distant），yet 后引出真相，故选 B。' },
          { qNo: '49', score: 1, typeTag: '完形·感官动词短语', stem: '49', options: ['A. listening to', 'B. arguing with', 'C. searching for', 'D. staring at'], answer: 'A', evidenceQuote: '___ the afternoon rain drumming softly against the windowpane', paraphraseMap: '倾听（listening to）午后雨水轻敲窗棂的声音', distractors: 'drumming softly（轻敲作响）是听觉画面，staring at（盯着）多用于视觉主体，arguing with / searching for 不合逻辑。', analysis: '后文 drumming softly against the windowpane 描摹雨滴敲打玻璃的轻响，与听觉动作 listening to 精准搭配，故选 A。' },
          { qNo: '50', score: 1, typeTag: '完形·上下文词义复现', stem: '50', options: ['A. fold', 'B. polish', 'C. hide', 'D. lend'], answer: 'B', evidenceQuote: 'used to ___ the wooden board every spring ... cleaned every piece with olive oil ... beside the polished knights', paraphraseMap: '每年春天把木棋盘擦亮打磨（polish），与末段 polished knights 形成原词复现', distractors: 'fold 折叠、hide 藏起、lend 借出均不符合下文“擦拭打磨恢复光泽”和等待孙子回来下棋的细节。', analysis: '祖父每年春天都会精心擦亮（polish）棋盘盼着孙子回来再战一局，且与末段“beside the polished knights”呼应，故选 B。' },
          { qNo: '51', score: 1, typeTag: '完形·副词神态描写', stem: '51', options: ['A. coldly', 'B. awkwardly', 'C. tenderly', 'D. urgently'], answer: 'C', evidenceQuote: 'smiled warmly and told me ... she added ___', paraphraseMap: '温情回忆老人对孙子的挂念，与 smiled warmly 呼应，应用 tenderly（温柔亲切地）', distractors: 'coldly 冷漠地、awkwardly 尴尬地、urgently 急切地均破坏温暖叙事基调。', analysis: '邻居陈太太微笑着转述祖父生前对“我”的骄傲与想念，神态温柔亲切（tenderly），故选 C。' },
          { qNo: '52', score: 1, typeTag: '完形·动词词义搭配', stem: '52', options: ['A. lost', 'B. feared', 'C. regained', 'D. offered'], answer: 'C', evidenceQuote: 'cleaned every piece with olive oil until the dark walnut ___ its quiet glow', paraphraseMap: '用橄榄油擦拭积灰的核桃木棋子，直到它重新焕发出（regained）温润光泽', distractors: 'dusty（蒙尘的）说明原本有光泽后来暗淡，擦拭后是“重获光泽”，而非 lost / feared / offered。', analysis: '此前棋盒在阁楼蒙尘已久，经橄榄油擦拭保养后，深色核桃木重拾（regained）昔日柔和光泽，故选 C。' },
          { qNo: '53', score: 1, typeTag: '完形·副词与主旨呼应', stem: '53', options: ['A. patiently', 'B. noisily', 'C. carelessly', 'D. bitterly'], answer: 'A', evidenceQuote: 'rarely announces itself with dramatic speeches; more often, it waits ___ inside small, kept objects', paraphraseMap: '爱不像激昂演说那样张扬，而是耐心地（patiently）守候在被留存的旧物中', distractors: 'noisily 喧闹地、carelessly 粗心地、bitterly 苦涩地均与温情守候的主旨不符。', analysis: '分号前后形成对比：前句说很少高调宣告，后句说更多时候是在小心物件里耐心（patiently）等待被后辈读懂，故选 A。' },
          { qNo: '54', score: 1, typeTag: '完形·动词短语辨析', stem: '54', options: ['A. lock away', 'B. pass on', 'C. put off', 'D. turn down'], answer: 'B', evidenceQuote: 'invited my younger cousin over ... eager to ___ the warmth my grandfather had left behind', paraphraseMap: '邀请表弟一起下棋，把祖父留下的这份温暖传递下去（pass on）', distractors: 'lock away 锁起来、put off 推迟、turn down 拒绝均与邀请表弟对弈传递爱意的行为相反。', analysis: '邀请年幼的表弟并把白棋摆在他面前，正是为了将祖父留下的爱与陪伴延续传递（pass on）给下一代，故选 B。' },
          { qNo: '55', score: 1, typeTag: '完形·情感升华名词', stem: '55', options: ['A. regret', 'B. panic', 'C. comfort', 'D. doubt'], answer: 'C', evidenceQuote: 'Grief had not vanished, yet beside the polished knights, a quiet ___ had taken its place.', paraphraseMap: '与 grief（悲痛）通过 yet 形成对比转折，擦亮棋子并传承爱意后，内心获得了宁静的慰藉（comfort）', distractors: 'regret 遗憾、panic 恐慌、doubt 怀疑均与前面释放心结、传递温暖的积极收尾相反。', analysis: '虽然对祖父的哀思尚未完全散去，但通过理解祖父的爱并将棋艺与温情传给表弟，一份沉静的宽慰（comfort）取代了原先的愧疚与沉重，故选 C。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 亲情细节与情感和解',
            source: '起初我内心满怀懊悔，但那些被珍藏的小物件消融了我数月来的遗憾。',
            reference: 'At first I felt deeply remorseful, yet those kept small objects melted away months of regret.',
            keyPoints: [
              { label: '深感懊悔', patterns: ['remorseful', 'regretful'] },
              { label: '消融隔阂/遗憾', patterns: ['melted away', 'melt away'] }
            ]
          },
          {
            directionLabel: '汉译英 · 代际理解与温暖传承',
            source: '通过日常的温柔陪伴，两代人之间的爱被安静而持久地传递下去。',
            reference: 'Through quiet and tender companionship, love between generations is passed on softly and lastingly.',
            keyPoints: [
              { label: '温柔陪伴', patterns: ['tender companionship', 'companionship'] },
              { label: '传递下去', patterns: ['passed on', 'pass on'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 07: Grammar Cloze ====================
      {
        q_id: 'qb_en_hb_s01_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'culture_art',
        title: '语法填空 · Dunhuang Mural Restoration with Digital Pigments',
        stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

For over a thousand years, the Mogao Caves in Dunhuang have guarded priceless Buddhist murals along the ancient Silk Road. Yet windblown sand and subtle shifts in humidity pose a constant threat to these delicate walls, ___56___ (cause) mineral pigments to fade or flake off over the centuries.

In recent years, conservation scientists at the Dunhuang Academy ___57___ (turn) to high-precision spectral imaging to document every hairline crack before physical repairs begin. Instead of guessing how a damaged lotus pattern once looked, specialists analyze microscopic mineral traces ___58___ (remain) beneath the dust. By combining chemical databases with 3D laser scanning, they can reconstruct lost color layers digitally without ever touching the fragile surface.

One remarkable project focuses on Cave 220, ___59___ Tang Dynasty painters originally layered azurite blue and malachite green to achieve luminous depth. When parts of the side wall turned dark due to chemical oxidation, researchers simulated the original brightness on digital screens, allowing visitors ___60___ (experience) the mural's seventh-century brilliance in immersive exhibitions.

Physical restoration, however, still relies ___61___ extraordinary human patience. Conservators mix natural clay pastes matched to the cave's exact mineral profile and inject them drop by drop behind loose plaster. "Digital tools guide our eyes, ___62___ steady hands remain irreplaceable," explained senior restorer Zhang Wei during a recent lecture.

What excites young heritage engineers most is that these digital archives are now open to global scholars for free. Thanks to such cross-disciplinary teamwork, the timeless artistry of Dunhuang is being preserved not only in desert stone, but also in living ___63___ (memory) worldwide. Whether viewed inside a quiet cave ___64___ explored through a museum screen, each restored line reflects the wisdom of ancient artisans ___65___ craftsmanship continues to inspire modern viewers.

56. ________  57. ________  58. ________  59. ________  60. ________
61. ________  62. ________  63. ________  64. ________  65. ________`,
        sentences: [
          {
            en: 'Windblown sand and subtle shifts in humidity pose a constant threat to these delicate walls, causing mineral pigments to fade or flake off over the centuries.',
            zh: '风沙与湿度的细微变化对这些精脆弱的壁画墙面构成持续威胁，导致矿物颜料在数百年间逐渐褪色或剥落。',
            highlightWords: ['humidity', 'threat', 'pigments']
          },
          {
            en: 'Instead of guessing how a damaged lotus pattern once looked, specialists analyze microscopic mineral traces remaining beneath the dust.',
            zh: '专家们不再凭空猜测受损莲花纹样昔日的模样，而是分析遗留在尘埃之下的微观矿物痕迹。',
            highlightWords: ['lotus', 'microscopic', 'traces']
          },
          {
            en: 'By combining chemical databases with 3D laser scanning, they can reconstruct lost color layers digitally without ever touching the fragile surface.',
            zh: '通过将化学数据库与三维激光扫描相结合，他们无需触碰脆弱的壁画表面，即可在数字端复原遗失的色彩层次。',
            highlightWords: ['databases', 'reconstruct', 'digitally']
          },
          {
            en: 'Conservators mix natural clay pastes matched to the cave\'s exact mineral profile and inject them drop by drop behind loose plaster.',
            zh: '修复师调配出与洞窟矿物成分精准匹配的天然黏土浆料，逐滴注射到松动的壁画灰泥层背面。',
            highlightWords: ['conservators', 'pastes', 'inject']
          },
          {
            en: 'Each restored line reflects the wisdom of ancient artisans whose craftsmanship continues to inspire modern viewers.',
            zh: '每一笔被修复的线条都折射出古代匠人的智慧，他们精湛的工艺至今仍在启迪着当代观众。',
            highlightWords: ['wisdom', 'artisans', 'craftsmanship']
          }
        ],
        vocabNetwork: [
          {
            word: 'humidity',
            phonetic: '/hjuːˈmɪdəti/',
            textbookRef: '人教版选择性必修三 Unit 3 P30',
            polysemyAndPos: 'n. 湿度，潮湿程度',
            wordFamily: 'humid (adj. 潮湿的) → humidity (n.)',
            confusable: { pairs: 'humidity (空气湿度) vs humility (谦逊，谦虚)', mnemonic: 'humid 含 id 像汗水湿润；humility 含 mil（mild 温和谦卑）' },
            synonyms: 'moisture, dampness',
            antonyms: 'dryness, aridity',
            collocations: 'shifts in humidity / control relative humidity'
          },
          {
            word: 'pigment',
            phonetic: '/ˈpɪɡmənt/',
            textbookRef: '人教版选择性必修三 Unit 1 P4',
            polysemyAndPos: 'n. 颜料，天然色素',
            wordFamily: 'pigment (n.) → pigmentation (n. 色素沉着)',
            confusable: { pairs: 'pigment (颜料，色素) vs fragment (碎片，片段)', mnemonic: 'paint（颜料）开头 p，fragment 是 f 开头（fracture 碎裂）' },
            synonyms: 'dye, colorant, tint',
            antonyms: 'bleach',
            collocations: 'mineral pigments / natural pigments'
          },
          {
            word: 'microscopic',
            phonetic: '/ˌmaɪkrəˈskɒpɪk/',
            textbookRef: '人教版选择性必修二 Unit 1 P4',
            polysemyAndPos: 'adj. 微观的，极微小的，需用显微镜观察的',
            wordFamily: 'microscope (n. 显微镜) → microscopic (adj.) → microscopically (adv.)',
            confusable: { pairs: 'microscopic (微观极小的) vs macroscopic (宏观的)', mnemonic: 'micro- (极小) + scop (看) = 用显微镜看的极微小细节' },
            synonyms: 'tiny, minute, invisible to the naked eye',
            antonyms: 'macroscopic, huge, vast',
            collocations: 'microscopic mineral traces / microscopic inspection'
          },
          {
            word: 'reconstruct',
            phonetic: '/ˌriːkənˈstrʌkt/',
            textbookRef: '人教版选择性必修三 Unit 1 P8',
            polysemyAndPos: 'v. 重建，复原，重现（历史风貌或结构）',
            wordFamily: 'construct (v. 建造) → reconstruct (v. 重建) → reconstruction (n. 重建，复原)',
            confusable: { pairs: 'reconstruct (复原重建) vs deconstruct (解构，拆解)', mnemonic: 're- (重新) + construct (构建) = 重新还原构建' },
            synonyms: 'rebuild, restore, recreate',
            antonyms: 'demolish, destroy, dismantle',
            collocations: 'reconstruct lost layers / reconstruct ancient murals'
          },
          {
            word: 'luminous',
            phonetic: '/ˈluːmɪnəs/',
            textbookRef: '人教版选择性必修三 Unit 1 P6',
            polysemyAndPos: 'adj. 发光的，明亮鲜艳的，流光溢彩的',
            wordFamily: 'luminous (adj.) → luminosity (n. 光亮度) → illuminate (v. 照亮，阐明)',
            confusable: { pairs: 'luminous (散发柔和光芒的) vs numerous (众多的)', mnemonic: 'lumin- 表“光（lumen 流明）”，发光生辉的颜色即 luminous' },
            synonyms: 'radiant, glowing, vivid',
            antonyms: 'dim, dull, gloomy',
            collocations: 'achieve luminous depth / luminous colors'
          },
          {
            word: 'immersive',
            phonetic: '/ɪˈmɜːsɪv/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'adj. 沉浸式的，身临其境的',
            wordFamily: 'immerse (v. 沉浸，浸入) → immersion (n. 沉浸) → immersive (adj.)',
            confusable: { pairs: 'immerse (沉浸投入) vs emerge (浮现，出现)', mnemonic: 'im- (向里进入) + merse (沉入水中) = 完全沉浸进去' },
            synonyms: 'absorbing, engaging, interactive',
            antonyms: 'detached, superficial',
            collocations: 'immersive exhibitions / immerse oneself in heritage'
          },
          {
            word: 'irreplaceable',
            phonetic: '/ˌɪrɪˈpleɪsəbl/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'adj. 不可替代的，独一无二的',
            wordFamily: 'replace (v. 替代) → replaceable (adj. 可替代的) → irreplaceable (adj. 不可替代的)',
            confusable: { pairs: 'irreplaceable (不可替代的) vs irreversible (不可逆转的)', mnemonic: 'ir- (否定) + replace + able = 无法被替换的' },
            synonyms: 'unique, priceless, indispensable',
            antonyms: 'replaceable, ordinary, dispensable',
            collocations: 'remain irreplaceable / irreplaceable cultural heritage'
          },
          {
            word: 'archive',
            phonetic: '/ˈɑːkaɪv/',
            textbookRef: '人教版选择性必修四 Unit 4 P44',
            polysemyAndPos: 'n. 档案馆，历史档案（常复数）；v. 归档保存',
            wordFamily: 'archive (n./v.) → archivist (n. 档案管理员) → archival (adj. 档案的)',
            confusable: { pairs: 'archive (历史档案库) vs architecture (建筑学，建筑风格)', mnemonic: 'arch- 表“古老起点”，古代流传下来的记录即 archive' },
            synonyms: 'records, repository, chronicles',
            antonyms: 'deletion, loss',
            collocations: 'digital archives / open archives to global scholars'
          },
          {
            word: 'artisan',
            phonetic: '/ˌɑːtɪˈzæn/',
            textbookRef: '人教版选择性必修三 Unit 1 P2',
            polysemyAndPos: 'n. 手艺人，工匠，技师',
            wordFamily: 'art (n. 艺术) → artisan (n. 工匠) → artistry (n. 艺术造诣)',
            confusable: { pairs: 'artisan (传统手艺工匠) vs artist (艺术家)', mnemonic: 'art + isan = 专注手工制作实用艺术品的匠人' },
            synonyms: 'craftsman, master maker, skilled worker',
            antonyms: 'amateur, novice',
            collocations: 'ancient artisans / spirit of craftsmanship'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'One remarkable project focuses on Cave 220, where Tang Dynasty painters originally layered azurite blue and malachite green to achieve luminous depth.',
            zh: '一个引人注目的项目聚焦于第220窟，当年唐代画师正是在这里层层敷染石青与石绿颜料，营造出流光溢彩的纵深感。',
            segments: [
              { text: 'One remarkable project focuses on Cave 220,', role: 'trunk', label: '主谓宾主干' },
              { text: 'where Tang Dynasty painters originally layered azurite blue and malachite green', role: 'modifier', label: 'where 引导非限制性定语从句' },
              { text: 'to achieve luminous depth.', role: 'modifier', label: '不定式作目的状语' }
            ],
            trunkSummary: 'One remarkable project focuses on Cave 220',
            modifierSummary: 'where 在非限制性定语从句中充当地点状语，指代 in Cave 220。',
            gaokaoGrammarPoint: 'where 引导非限制性定语从句修饰具体地点先行词 Cave 220'
          },
          {
            id: 'syn_2',
            sentence: 'Whether viewed inside a quiet cave or explored through a museum screen, each restored line reflects the wisdom of ancient artisans whose craftsmanship continues to inspire modern viewers.',
            zh: '无论是在幽静的洞窟内凝视，还是透过博物馆屏幕细览，每一笔修复而成的线条都折射出古代匠人的智慧，他们的精湛工艺至今仍在启迪着当代观众。',
            segments: [
              { text: 'Whether viewed inside a quiet cave or explored through a museum screen,', role: 'modifier', label: 'whether...or... 省略主语的让步状语从句' },
              { text: 'each restored line reflects the wisdom of ancient artisans', role: 'trunk', label: '主谓宾主干' },
              { text: 'whose craftsmanship continues to inspire modern viewers.', role: 'modifier', label: 'whose 引导定语从句' }
            ],
            trunkSummary: 'each restored line reflects the wisdom of ancient artisans',
            modifierSummary: '句首为“连词 + 过去分词”状语从句省略结构，句尾用 whose 引出所属定语从句。',
            gaokaoGrammarPoint: 'whether + 过去分词并列省略结构 + whose 引导定语从句'
          }
        ],
        questions: [
          { qNo: '56', score: 1.5, typeTag: '非谓语动词·现在分词作结果状语', stem: '56', answer: 'causing', evidenceQuote: 'pose a constant threat to these delicate walls, ___ (cause) mineral pigments to fade', paraphraseMap: '风沙湿度威胁构成持续影响，自然导致颜料褪色，表主动顺承结果', distractors: '不可误填 caused 或 to cause（非意外结果）。', analysis: '主句已有谓语动词 pose，此处用现在分词 causing 作伴随/自然结果状语，表示前面威胁所造成的影响，故填 causing。' },
          { qNo: '57', score: 1.5, typeTag: '谓语动词时态与主谓一致', stem: '57', answer: 'have turned', evidenceQuote: 'In recent years, conservation scientists at the Dunhuang Academy ___ (turn) to high-precision spectral imaging', paraphraseMap: '标志词 In recent years + 复数主语 scientists -> 现在完成时', distractors: '不可忽略 In recent years 而误填 turned。', analysis: '时间状语 In recent years（近年来）是现在完成时的典型信号，主语 scientists 为复数，故填 have turned。' },
          { qNo: '58', score: 1.5, typeTag: '非谓语动词·现在分词作定语', stem: '58', answer: 'remaining', evidenceQuote: 'analyze microscopic mineral traces ___ (remain) beneath the dust', paraphraseMap: 'traces 与 remain 之间为主动关系，且 remain 无被动语态', distractors: '切忌误填 remained，remain 表示“遗留、存留”为不及物动词。', analysis: '句子已有谓语动词 analyze，traces 与 remain 之间为主动逻辑（且 remain 作“留存”讲不可用于被动），故填现在分词 remaining 作后置定语。' },
          { qNo: '59', score: 1.5, typeTag: '定语从句关系副词', stem: '59', answer: 'where', evidenceQuote: 'Cave 220, ___ Tang Dynasty painters originally layered azurite blue', paraphraseMap: '先行词 Cave 220 表地点，在非限制性定语从句中作地点状语（in Cave 220）', distractors: '不可误用 which 或 that（非限制性且从句不缺主宾）。', analysis: '先行词为 Cave 220，逗号后的非限制性定语从句主谓宾完整，缺少地点状语，故填关系副词 where。' },
          { qNo: '60', score: 1.5, typeTag: '非谓语动词·固定搭配不定式', stem: '60', answer: 'to experience', evidenceQuote: 'allowing visitors ___ (experience) the mural\'s seventh-century brilliance', paraphraseMap: 'allow sb to do sth 允许/使某人能够做某事', distractors: 'allow 后直接接动词用 doing，接宾语 sb 后须接带 to 不定式。', analysis: '考查固定搭配 allow sb. to do sth.（使游客能够体验），故填不定式 to experience。' },
          { qNo: '61', score: 1.5, typeTag: '介词固定搭配', stem: '61', answer: 'on / upon', evidenceQuote: 'still relies ___ extraordinary human patience', paraphraseMap: 'rely on/upon 依靠，依赖', distractors: '注意不可填 in 或 with。', analysis: '动词 rely 与介词 on 或 upon 构成固定搭配，意为“依靠、依赖”，故填 on 或 upon。' },
          { qNo: '62', score: 1.5, typeTag: '并列连词·转折关系', stem: '62', answer: 'but / yet', evidenceQuote: '"Digital tools guide our eyes, ___ steady hands remain irreplaceable,"', paraphraseMap: '数字工具固然引导视线，但稳健双手依然不可替代（语义转折）', distractors: '不可误用 and 或 so。', analysis: '引号内前后分句分别肯定数字工具和手工修护，存在明显对比转折关系，故填并列连词 but 或 yet。' },
          { qNo: '63', score: 1.5, typeTag: '名词单复数', stem: '63', answer: 'memories', evidenceQuote: 'preserved not only in desert stone, but also in living ___ (memory) worldwide', paraphraseMap: 'worldwide 指全世界无数人的记忆，可数名词前无冠词用复数', distractors: '不可填单数 memory（前面没有限定词 a）。', analysis: 'memory 指具体“人们的记忆”时为可数名词，此处前无冠词且后接 worldwide，表示世界各地人们共同活着的记忆，用复数 memories。' },
          { qNo: '64', score: 1.5, typeTag: '固定并列连词结构', stem: '64', answer: 'or', evidenceQuote: 'Whether viewed inside a quiet cave ___ explored through a museum screen', paraphraseMap: '固定搭配 whether... or... 无论……还是……', distractors: '不可误用 and。', analysis: '考查让步状语固定关联词 whether... or...（无论在洞窟内看还是通过屏幕浏览），故填 or。' },
          { qNo: '65', score: 1.5, typeTag: '定语从句关系代词', stem: '65', answer: 'whose', evidenceQuote: 'ancient artisans ___ craftsmanship continues to inspire modern viewers', paraphraseMap: '先行词 artisans 与后文名词 craftsmanship 之间为所属关系（匠人们的技艺）', distractors: '不可误填 who 或 which（artisans\' craftsmanship）。', analysis: '先行词为 ancient artisans，空格后紧跟名词 craftsmanship，表示“古代匠人的工艺”，故填关系代词 whose 引导定语从句。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科技赋能传统文化',
            source: '借助数字扫描技术，专家们为古老的传统艺术注入了新的生机。',
            reference: 'With the help of digital scanning technology, experts have breathed new life into traditional art.',
            keyPoints: [
              { label: '注入新的生机', patterns: ['breathed new life into', 'breathe new life into'] },
              { label: '传统艺术', patterns: ['traditional art'] }
            ]
          },
          {
            directionLabel: '汉译英 · 文化技艺与工匠智慧',
            source: '这些被修复的壁画不仅保护了文化遗产，还折射出古代匠人的非凡智慧。',
            reference: 'These restored murals not only preserve cultural heritage, but also reflect the extraordinary wisdom of ancient artisans.',
            keyPoints: [
              { label: '保护文化遗产', patterns: ['preserve cultural heritage'] },
              { label: '折射古代匠人智慧', patterns: ['reflect', 'wisdom of ancient artisans'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 08: Applied Writing ====================
      {
        q_id: 'qb_en_hb_s01_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i2',
        topicKey: 'campus_growth',
        title: '应用文写作 · 推荐设立“校园英语播客角”建议信',
        stem_text: `假定你是李华，你校英语社计划在下学期增设一个互动学习栏目。请你给外教老师 Mr. Brown 写一封电子邮件，推荐设立“英语播客角（English Podcast Corner）”，内容包括：
1. 提出具体建议及开设方式；
2. 阐述推荐理由；
3. 表达期待回复。

注意：
1. 写作词数应为 80 左右；
2. 请按如下格式作答。

Dear Mr. Brown,
________________________________________________________________________
________________________________________________________________________
Yours,
Li Hua`,
        sentences: [
          {
            en: 'Hearing that our English Club plans to launch a new interactive column next term, I am writing to recommend setting up an English Podcast Corner.',
            zh: '听说我校英语社计划下学期增设一个新的互动栏目，我特此写信建议设立“英语播客角”。',
            highlightWords: ['launch', 'interactive', 'recommend']
          },
          {
            en: 'Students can work in pairs to record five-minute audio clips about campus stories, book reviews, or cultural tips on the school platform every Friday.',
            zh: '同学们可以两人一组，每周五在校园平台上录制五分钟左右的音频短片，分享校园故事、书评或文化小贴士。',
            highlightWords: ['record', 'clips', 'platform']
          },
          {
            en: 'Compared with traditional written notices, short podcasts spark students\' curiosity and make spoken practice much more engaging during breaks.',
            zh: '与传统的书面通知相比，简短的播客节目更能激发学生的好奇心，并让课间的口语练习变得生动有趣。',
            highlightWords: ['spark', 'curiosity', 'engaging']
          },
          {
            en: 'Moreover, inviting native teachers to give brief weekly feedback will boost learners\' confidence and cultivate a consistent habit of expression.',
            zh: '此外，邀请外教老师每周给予简短点评，将极大增强学习者的自信心并培养持之以恒的表达习惯。',
            highlightWords: ['feedback', 'boost', 'cultivate']
          },
          {
            en: 'I sincerely hope you will take this proposal into consideration, and I look forward to your insightful suggestions.',
            zh: '衷心希望您能考虑这一提议，并期待您富有见地的反馈建议。',
            highlightWords: ['proposal', 'consideration', 'insightful']
          }
        ],
        vocabNetwork: [
          {
            word: 'column',
            phonetic: '/ˈkɒləm/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'n. 专栏，栏目；圆柱，纵队',
            wordFamily: 'column (n.) → columnist (n. 专栏作者)',
            confusable: { pairs: 'column (报刊/栏目专栏，柱子) vs volume (音量，卷册)', mnemonic: 'column 结尾 mn 像多行排成竖栏的版面' },
            synonyms: 'section, feature, program',
            antonyms: 'whole, body',
            collocations: 'launch an interactive column / write a weekly column'
          },
          {
            word: 'recommend',
            phonetic: '/ˌrekəˈmend/',
            textbookRef: '人教版必修一 Unit 1 P14',
            polysemyAndPos: 'v. 推荐，建议（后接 doing 或 that 从句用虚拟 should+do）',
            wordFamily: 'recommend (v.) → recommendation (n. 推荐，建议)',
            confusable: { pairs: 'recommend (推荐，建议) vs command (命令，掌握)', mnemonic: 're- + commend（赞扬）= 一再夸奖推荐给别人' },
            synonyms: 'propose, suggest, advocate',
            antonyms: 'oppose, discourage',
            collocations: 'recommend setting up / write a letter of recommendation'
          },
          {
            word: 'spark',
            phonetic: '/spɑːk/',
            textbookRef: '人教版选择性必修一 Unit 1 P6',
            polysemyAndPos: 'v. 激发，点燃，引发；n. 火花，闪光',
            wordFamily: 'spark (v./n.) → sparkle (v. 闪烁；n. 活力光芒)',
            confusable: { pairs: 'spark (激发灵感或热情) vs spare (抽出，空闲的)', mnemonic: 'spark 结尾 k 像摩擦划出小火花，点燃好奇心' },
            synonyms: 'inspire, ignite, trigger',
            antonyms: 'extinguish, dampen, stifle',
            collocations: 'spark students’ curiosity / spark lively discussion'
          },
          {
            word: 'engaging',
            phonetic: '/ɪnˈɡeɪdʒɪŋ/',
            textbookRef: '人教版选择性必修三 Unit 5 P56',
            polysemyAndPos: 'adj. 迷人的，引人入胜的，有趣吸引人的',
            wordFamily: 'engage (v. 吸引，参与) → engaging (adj.) → engagement (n. 参与度，约定)',
            confusable: { pairs: 'engaging (内容吸引人的) vs engaged (正忙碌专注的，已订婚的)', mnemonic: '-ing 修饰事物“令人投入”，-ed 修饰人“专注忙于……”' },
            synonyms: 'appealing, captivating, lively',
            antonyms: 'dull, tedious, dry',
            collocations: 'an engaging learning format / engaging episodes'
          },
          {
            word: 'feedback',
            phonetic: '/ˈfiːdbæk/',
            textbookRef: '人教版选择性必修二 Unit 2 P16',
            polysemyAndPos: 'n. 反馈，评价意见（不可数名词）',
            wordFamily: 'feed (提供) + back (回传) → feedback (n.)',
            confusable: { pairs: 'feedback (不可数，用 give/offer feedback) vs advice (同为不可数建议)', mnemonic: 'feed（喂入）+ back（返回）= 回传的评价信息' },
            synonyms: 'response, comment, evaluation',
            antonyms: 'silence, neglect',
            collocations: 'constructive feedback / give brief weekly feedback'
          },
          {
            word: 'cultivate',
            phonetic: '/ˈkʌltɪveɪt/',
            textbookRef: '人教版选择性必修一 Unit 5 P54',
            polysemyAndPos: 'v. 培养（习惯/素养）；耕作，栽培',
            wordFamily: 'cultivate (v.) → cultivation (n. 培养，耕作) → culture (n. 文化)',
            confusable: { pairs: 'cultivate (长期悉心培养) vs motivate (激励驱动)', mnemonic: 'cult- 与 culture（文化）同源，文化素养和习惯靠日积月累耕耘培养' },
            synonyms: 'foster, develop, nurture',
            antonyms: 'neglect, abandon',
            collocations: 'cultivate a consistent habit / cultivate critical thinking'
          },
          {
            word: 'perspective',
            phonetic: '/pəˈspektɪv/',
            textbookRef: '人教版选择性必修四 Unit 2 P16',
            polysemyAndPos: 'n. 视角，观点，看待事物的方式',
            wordFamily: 'perspective (n.)',
            confusable: { pairs: 'perspective (看待问题的视角) vs prospective (有望的，未来的)', mnemonic: 'per- (穿透) + spect (看) = 透视问题的角度' },
            synonyms: 'viewpoint, angle, standpoint',
            antonyms: 'blindness, prejudice',
            collocations: 'from a fresh perspective / broaden one’s perspective'
          },
          {
            word: 'insightful',
            phonetic: '/ˈɪnsaɪtfl/',
            textbookRef: '人教版选择性必修四 Unit 5 P54',
            polysemyAndPos: 'adj. 有深刻见解的，富有洞察力的',
            wordFamily: 'insight (n. 洞察力，深刻见解) → insightful (adj.)',
            confusable: { pairs: 'insightful (富有真知灼见的) vs thoughtful (体贴周到的，沉思的)', mnemonic: 'in + sight（往里看透）= 洞察力，加 -ful 即有深刻见解的' },
            synonyms: 'perceptive, wise, penetrating',
            antonyms: 'shallow, superficial',
            collocations: 'insightful suggestions / gain insight into'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Hearing that our English Club plans to launch a new interactive column next term, I am writing to recommend setting up an English Podcast Corner.',
            zh: '听说我校英语社计划下学期增设一个新的互动栏目，我特此写信建议设立“英语播客角”。',
            segments: [
              { text: 'Hearing that our English Club plans to launch a new interactive column next term,', role: 'modifier', label: '现在分词短语作时间/原因状语' },
              { text: 'I am writing to recommend setting up an English Podcast Corner.', role: 'trunk', label: '写信目的核心主干' }
            ],
            trunkSummary: 'I am writing to recommend setting up an English Podcast Corner',
            modifierSummary: '句首 Hearing that... 简洁自然地交代写信缘起，比单一 Using when 从句更地道流畅。',
            gaokaoGrammarPoint: '现在分词作原因状语 + recommend doing sth 动名词作宾语'
          },
          {
            id: 'syn_2',
            sentence: 'Moreover, inviting native teachers to give brief weekly feedback will boost learners\' confidence and cultivate a consistent habit of expression.',
            zh: '此外，邀请外教老师每周给予简短点评，将极大增强学习者的自信心并培养持之以恒的表达习惯。',
            segments: [
              { text: 'Moreover,', role: 'modifier', label: '逻辑递进副词' },
              { text: 'inviting native teachers to give brief weekly feedback', role: 'trunk', label: '动名词短语作主语' },
              { text: 'will boost learners\' confidence and cultivate a consistent habit of expression.', role: 'trunk', label: '并列谓语与宾语' }
            ],
            trunkSummary: 'inviting teachers will boost confidence and cultivate a habit',
            modifierSummary: '用 Moreover 承接前文理由，动名词作主语将“建议举措”与“正向成效”紧凑压入同一句。',
            gaokaoGrammarPoint: '动名词短语作主语 + 并列动词 boost... and cultivate...'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本篇为典型“校园栏目建议信”（应用文·写给外教 Mr. Brown）。审题需紧扣三点：① 明确写信目的（推荐设立 English Podcast Corner）及落地方式（时长、频率、内容分工）；② 给出两条有说服力的推荐理由（如贴近课间碎片学习、激发口语兴趣、结合外教点评提升自信）；③ 结尾礼貌期待回复。语体应礼貌诚恳、结构清晰（三段式），词数控制在 80–100 词之间。',
          structurePlan: '第一段：说明写信缘由（获悉社团招新栏目）并直接推荐 English Podcast Corner；第二段：先交代操作形式（每周五双人录制5分钟音频），再分两点阐释益处（激发好奇与趣味 + 外教点评培养表达习惯）；第三段：礼貌呼吁采纳并期待回信。',
          scoringHighlights: [
            '使用 Hearing that... 分词开头，开门见山且句式高级；',
            '运用 Compared with... 与 Moreover... 形成清晰对比和递进层次；',
            '准确嵌入话题词块 spark students\' curiosity, constructive feedback, cultivate a consistent habit。'
          ],
          modelEssay: {
            en: `Dear Mr. Brown,

Hearing that our English Club plans to launch a new interactive column next term, I am writing to recommend setting up an "English Podcast Corner."

Under this plan, students could work in pairs to record five-minute audio clips sharing campus stories, book reviews, or cultural tips every Friday. Compared with traditional notices, short podcasts can spark students' curiosity and make spoken practice far more engaging during breaks. Moreover, inviting teachers to offer brief weekly feedback will boost learners' confidence and help cultivate a consistent habit of expression.

I sincerely hope you will take this proposal into consideration, and I look forward to your insightful suggestions.

Yours,
Li Hua`,
            zh: `亲爱的布朗先生：

听说我校英语社计划下学期增设一个新的互动栏目，我特此写信推荐设立“英语播客角”。

按照这一设想，同学们可以两人一组，每周五录制五分钟左右的音频短片，分享校园故事、书评或文化小贴士。与传统书面通知相比，简短的播客节目能够激发同学们的求知欲，让课间的口语练习更加生动有趣。此外，邀请老师每周给予简短点评，也将增强大家的自信心并帮助养成持之以恒的表达习惯。

衷心希望您能考虑这一提议，期待您的宝贵建议。

您真诚的，
李华`
          }
        },
        modelEssay: {
          en: `Dear Mr. Brown,

Hearing that our English Club plans to launch a new interactive column next term, I am writing to recommend setting up an "English Podcast Corner."

Under this plan, students could work in pairs to record five-minute audio clips sharing campus stories, book reviews, or cultural tips every Friday. Compared with traditional notices, short podcasts can spark students' curiosity and make spoken practice far more engaging during breaks. Moreover, inviting teachers to offer brief weekly feedback will boost learners' confidence and help cultivate a consistent habit of expression.

I sincerely hope you will take this proposal into consideration, and I look forward to your insightful suggestions.

Yours,
Li Hua`,
          zh: `亲爱的布朗先生：

听说我校英语社计划下学期增设一个新的互动栏目，我特此写信推荐设立“英语播客角”。

按照这一设想，同学们可以两人一组，每周五录制五分钟左右的音频短片，分享校园故事、书评或文化小贴士。与传统书面通知相比，简短的播客节目能够激发同学们的求知欲，让课间的口语练习更加生动有趣。此外，邀请老师每周给予简短点评，也将增强大家的自信心并帮助养成持之以恒的表达习惯。

衷心希望您能考虑这一提议，期待您的宝贵建议。

您真诚的，
李华`
        },
        templateFramework: [
          {
            step: '段一 · 缘由 + 明确建议',
            pattern: 'Hearing that [背景], I am writing to recommend setting up / launching [栏目名称].',
            tip: '用现在分词 Hearing / Learning that 开头，迅速交代写信原因与核心建议。'
          },
          {
            step: '段二 · 实施方案 + 双重亮点',
            pattern: 'Under this plan, students could [具体形式与频率]. Compared with [旧方式], it can spark students\' curiosity... Moreover, [第二点理由] will boost confidence and cultivate [好习惯].',
            tip: '具体形式1句 + 益处2句，字数紧凑且论据扎实。'
          },
          {
            step: '段三 · 礼貌收束 + 期待回信',
            pattern: 'I sincerely hope you will take this proposal into consideration, and I look forward to your insightful suggestions.',
            tip: '保持外教沟通的礼貌分寸感，不强迫、重交流。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 建议信高分理由句',
            source: '这个互动栏目不仅能激发学生的好奇心，还能培养他们良好的表达习惯。',
            reference: 'Not only can this interactive column spark students\' curiosity, but it also cultivates a good habit of expression.',
            keyPoints: [
              { label: '激发好奇心', patterns: ['spark students\' curiosity', 'spark curiosity'] },
              { label: '倒装或并列连词', patterns: ['not only', 'but also'] }
            ]
          },
          {
            directionLabel: '汉译英 · 建议信结尾期待句',
            source: '如果您能考虑这一建议并给出宝贵意见，我将不胜感激。',
            reference: 'I would appreciate it if you could take this proposal into consideration and share your valuable feedback.',
            keyPoints: [
              { label: '考虑建议', patterns: ['take this proposal into consideration', 'consider this suggestion'] },
              { label: '不胜感激', patterns: ['appreciate it if'] }
            ]
          }
        ]
      },

      // ==================== SET 01 - 09: Continuation Writing ====================
      {
        q_id: 'qb_en_hb_s01_09',
        sectionKey: 'continuation_writing',
        topicKey: 'sports_teamwork',
        title: '读后续写 · Missing the Baton in the 4x400m Preliminaries and Rising in the Final',
        stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

The afternoon sun baked the red track of Riverside High as our school's 4x400-meter relay squad lined up for the city preliminaries. For three months, Maya, Daniel, Leo, and I had stayed after school until dusk, drilling starts and perfecting baton handovers. As the anchor runner, I carried the team's hopes for the fourth and final leg—and perhaps the heaviest share of nerves.

When the starting pistol cracked, Maya burst forward like an arrow, keeping pace with the top two schools. Daniel held third place cleanly on the backstretch, and Leo tore around the curve with remarkable stamina, narrowing the gap to half a stride. As Leo sprinted into the final twenty-meter exchange zone, I began accelerating, extending my left hand backward just as Coach Lin had drilled us a hundred times.

"Stick!" Leo shouted breathlessly.

In my eagerness to explode onto the track a fraction earlier, I pulled my arm forward too soon. My fingertips grazed the smooth aluminum tube—and then it slipped, clattering sharply across lane four. A collective gasp rose from the stands. Frozen for a heartbeat, I scrambled back three steps, snatched up the baton, and sprinted with burning lungs. Though I poured every ounce of strength into that final lap, we finished fourth—two hundredths of a second shy of third, barely scraping into the next day's consolation final instead of the championship heat, or so I thought until Coach Lin walked up holding the official heat sheet.

Sitting alone on the concrete bleachers afterward, I stared at my dusty spikes, my chest tight with shame. Every muscle ached, yet the sting of letting my teammates down hurt far worse. When footsteps approached, I braced myself for blame. Instead, Leo dropped beside me, handing me a cold bottle of water. "Hey," he said quietly, "we didn't come this far to quit over one missed touch. Wait—did you hear the announcement? The second-place squad stepped out of their lane, so we just qualified for tomorrow's main final as lane eight!"

注意：
1. 续写词数应为 150 左右；
2. 请按如下格式在相应位置作答。

Paragraph 1:
Hearing Leo's words, I looked up in disbelief as Maya and Daniel jogged over.
________________________________________________________________________
________________________________________________________________________

Paragraph 2:
The next afternoon, standing in lane eight, I waited for Leo to round the final bend.
________________________________________________________________________
________________________________________________________________________`,
        sentences: [
          {
            en: 'As the anchor runner, I carried the team\'s hopes for the fourth and final leg—and perhaps the heaviest share of nerves.',
            zh: '作为最后一棒选手，我肩负着全队冲刺第四棒的期望，也承受着最沉重的紧张感。',
            highlightWords: ['anchor', 'leg', 'nerves']
          },
          {
            en: 'In my eagerness to explode onto the track a fraction earlier, I pulled my arm forward too soon, and my fingertips grazed the aluminum tube.',
            zh: '由于急于提前哪怕零点几秒冲上跑道，我过早往前收回了手臂，指尖仅仅擦过冰凉的铝制接力棒。',
            highlightWords: ['eagerness', 'fraction', 'grazed']
          },
          {
            en: 'Sitting alone on the concrete bleachers afterward, I stared at my dusty spikes, my chest tight with shame.',
            zh: '赛后我独自坐在水泥看台上，盯着沾满灰尘的钉鞋，胸口因羞愧而阵阵发紧。',
            highlightWords: ['bleachers', 'spikes', 'shame']
          },
          {
            en: 'Every muscle ached, yet the sting of letting my teammates down hurt far worse.',
            zh: '浑身每一块肌肉都在酸痛，但辜负队友期待的刺痛感却比身体疼痛更难受。',
            highlightWords: ['ached', 'sting', 'worse']
          },
          {
            en: 'We didn\'t come this far to quit over one missed touch; the second-place squad stepped out of their lane, so we just qualified for tomorrow\'s final.',
            zh: '我们拼到今天可不是为了因一次失误而放弃；第二名队伍因踩线犯规，我们刚好以第八道身份晋级明天决赛。',
            highlightWords: ['quit', 'qualified', 'final']
          }
        ],
        vocabNetwork: [
          {
            word: 'stamina',
            phonetic: '/ˈstæmɪnə/',
            textbookRef: '人教版选择性必修三 Unit 4 P42',
            polysemyAndPos: 'n. 耐力，持久力，体能韧性',
            wordFamily: 'stamina (n.)',
            confusable: { pairs: 'stamina (长期耐力) vs strength (瞬时力量)', mnemonic: 'stamina 含 stand（持久站立坚持到底的能力）' },
            synonyms: 'endurance, staying power, resilience',
            antonyms: 'weakness, exhaustion',
            collocations: 'remarkable stamina / build physical stamina'
          },
          {
            word: 'accelerate',
            phonetic: '/əkˈseləreɪt/',
            textbookRef: '人教版选择性必修一 Unit 2 P18',
            polysemyAndPos: 'v. 加速，加快步伐；促进进程',
            wordFamily: 'accelerate (v.) → acceleration (n. 加速度，加速) → accelerator (n. 油门，加速器)',
            confusable: { pairs: 'accelerate (加速) vs celebrate (庆祝)', mnemonic: 'ac- + celer（快）= 越跑越快；celebrate 是欢庆' },
            synonyms: 'speed up, quicken, hasten',
            antonyms: 'decelerate, slow down, brake',
            collocations: 'accelerate into the exchange zone / accelerate recovery'
          },
          {
            word: 'graze',
            phonetic: '/ɡreɪz/',
            textbookRef: '人教版选择性必修二 Unit 4 P42',
            polysemyAndPos: 'v. 轻擦，擦伤；吃草，放牧',
            wordFamily: 'graze (v.)',
            confusable: { pairs: 'graze (轻擦过去；吃草) vs gaze (凝视，盯着看)', mnemonic: '多 r 像风擦过草尖（grass），无 r 的 gaze 是用眼睛（eye）看' },
            synonyms: 'brush, skim, touch lightly',
            antonyms: 'grip, grasp firmly',
            collocations: 'graze the aluminum tube / graze one’s knee'
          },
          {
            word: 'scramble',
            phonetic: '/ˈskræmbl/',
            textbookRef: '人教版选择性必修三 Unit 4 P40',
            polysemyAndPos: 'v. 慌忙爬回，争抢，仓促行动；炒（蛋）',
            wordFamily: 'scramble (v./n.) → scrambled (adj. 炒熟的，混乱的)',
            confusable: { pairs: 'scramble (手脚并用慌忙赶回/争抢) vs struggle (挣扎努力)', mnemonic: '读音似“死赶不”，慌忙狼狈赶过去捡起' },
            synonyms: 'rush, dash, hurry awkwardly',
            antonyms: 'stroll, linger',
            collocations: 'scramble back three steps / scramble to one’s feet'
          },
          {
            word: 'qualify',
            phonetic: '/ˈkwɒlɪfaɪ/',
            textbookRef: '人教版选择性必修四 Unit 5 P50',
            polysemyAndPos: 'v. 取得晋级资格，胜任，使合格（qualify for）',
            wordFamily: 'qualify (v.) → qualification (n. 资格，资质) → qualified (adj. 合格的)',
            confusable: { pairs: 'qualify (获得资格) vs clarify (澄清说明)', mnemonic: 'qual- 来自 quality（品质过关），过关才能晋级' },
            synonyms: 'advance, earn a spot, become eligible',
            antonyms: 'disqualify, fail, eliminate',
            collocations: 'qualify for the main final / highly qualified'
          },
          {
            word: 'coordinate',
            phonetic: '/kəʊˈɔːdɪneɪt/',
            textbookRef: '人教版选择性必修一 Unit 3 P30',
            polysemyAndPos: 'v. 协调配合，使步调一致；n. 坐标',
            wordFamily: 'coordinate (v./n.) → coordination (n. 协调配合) → coordinated (adj. 协调的)',
            confusable: { pairs: 'coordinate (协调配合) vs cooperate (合作)', mnemonic: 'co- + ordin（顺序、节奏）= 把各棒衔接节奏排顺协调好' },
            synonyms: 'synchronize, align, harmonize',
            antonyms: 'clash, disrupt, misalign',
            collocations: 'coordinate baton handovers / eye-hand coordination'
          },
          {
            word: 'determined',
            phonetic: '/dɪˈtɜːmɪnd/',
            textbookRef: '人教版必修三 Unit 4 P40',
            polysemyAndPos: 'adj. 意志坚定的，决意要做的',
            wordFamily: 'determine (v. 决定) → determined (adj.) → determination (n. 决心)',
            confusable: { pairs: 'determined (内心坚定决绝的) vs devoted (忠诚投入的)', mnemonic: 'de- + termin（界限终点）= 咬定终点不回头即坚定' },
            synonyms: 'resolute, steadfast, firm',
            antonyms: 'hesitant, wavering, discouraged',
            collocations: 'a determined look / be determined to redeem oneself'
          },
          {
            word: 'surpass',
            phonetic: '/səˈpɑːs/',
            textbookRef: '人教版选择性必修四 Unit 2 P20',
            polysemyAndPos: 'v. 超越，胜过（过往成绩或预期）',
            wordFamily: 'surpass (v.) → unsurpassed (adj. 无与伦比的)',
            confusable: { pairs: 'surpass (超越) vs suppress (压制，抑制)', mnemonic: 'sur- (在上面) + pass (走过) = 从上方跨越过去即超越' },
            synonyms: 'exceed, outdo, transcend',
            antonyms: 'fall behind, trail',
            collocations: 'surpass personal bests / surpass expectations'
          },
          {
            word: 'triumph',
            phonetic: '/ˈtraɪʌmf/',
            textbookRef: '人教版选择性必修一 Unit 1 P10',
            polysemyAndPos: 'n. 重大胜利，凯旋，喜悦；v. 获胜，成功',
            wordFamily: 'triumph (n./v.) → triumphant (adj. 凯旋欢欣的)',
            confusable: { pairs: 'triumph (历经拼搏的伟大胜利) vs trumpet (小号，喇叭)', mnemonic: '胜利欢呼常伴军号声，但 triumph 结尾 mph 才是“胜利”' },
            synonyms: 'victory, conquest, achievement',
            antonyms: 'defeat, failure, setback',
            collocations: 'a shared team triumph / triumph over self-doubt'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Frozen for a heartbeat, I scrambled back three steps, snatched up the baton, and sprinted with burning lungs.',
            zh: '僵住短短一拍后，我慌忙退回三步，一把抓起接力棒，肺部火辣辣地燃烧着继续向前冲刺。',
            segments: [
              { text: 'Frozen for a heartbeat,', role: 'modifier', label: '过去分词短语作时间/状态状语' },
              { text: 'I scrambled back three steps, snatched up the baton, and sprinted', role: 'trunk', label: '三连动作链核心主干' },
              { text: 'with burning lungs.', role: 'modifier', label: 'with 介短作伴随生理刻画' }
            ],
            trunkSummary: 'I scrambled back, snatched up the baton, and sprinted',
            modifierSummary: 'Frozen... 刻画掉棒瞬间的凝固感，随即用三个紧凑动词连贯推进救场动作。',
            gaokaoGrammarPoint: '过去分词作状语 + 三动作连动（A, B, and C）极具赛场画面张力'
          },
          {
            id: 'syn_2',
            sentence: 'Sitting alone on the concrete bleachers afterward, I stared at my dusty spikes, my chest tight with shame.',
            zh: '赛后我独自坐在水泥看台上，盯着沾满灰尘的钉鞋，胸口因羞愧而阵阵发紧。',
            segments: [
              { text: 'Sitting alone on the concrete bleachers afterward,', role: 'modifier', label: '现在分词作时间/伴随状语' },
              { text: 'I stared at my dusty spikes,', role: 'trunk', label: '主谓宾主干' },
              { text: 'my chest tight with shame.', role: 'modifier', label: '独立主格结构刻画内心情绪' }
            ],
            trunkSummary: 'I stared at my dusty spikes',
            modifierSummary: '句尾 my chest tight with shame 为“名词 + 形容词短语”独立主格，将无声羞愧具象化。',
            gaokaoGrammarPoint: '现在分词作状语 + 独立主格结构（名词+形容词）作情绪细节描写'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本篇为“校园体育接力失误后逆转晋级”的读后续写。前文核心伏笔：① 主角在预赛接最后一棒时因求胜心切提前收臂导致掉棒，仅列第四，内疚自责；② 队友 Leo 未责怪反而递水安慰，并带来第二名踩线犯规、全队意外以第八道晋级次日决赛的转机。续写须紧扣“团队包容治愈自责—抓紧赛前加练打磨默契—决赛稳稳接棒奋力超越”的情节链。',
          continuationLogic: {
            para1Lead: 'Hearing Leo\'s words, I looked up in disbelief as Maya and Daniel jogged over.',
            para2Lead: 'The next afternoon, standing in lane eight, I waited for Leo to round the final bend.',
            plotArc: '第一段：惊讶抬头确认消息→Maya与Daniel上前搭肩鼓励、化解愧疚→全队趁黄昏加练20次接棒节奏找回信心；第二段：决赛第八道上阵稳住心态→精准听口令稳定交接→迈大步在最后直道连续追赶冲线→虽未必夺金但超越自我与队友相拥升华“团队信任胜过遗憾”。',
            actionEmotionTemplates: [
              'A warm current surged through my chest, melting away the lingering knot of guilt.（一股暖流涌上心头，融化了萦绕不散的内疚心结。）',
              'Swallowing a steady breath, I locked my eyes on the approaching baton rather than rushing forward blindly.（我稳稳吸了一口气，紧盯递来的接力棒，不再盲目抢跑。）',
              'Stride by stride, my legs burned with exhaustion, yet Leo\'s cheering voice carried me across the finish line.（一步接一步，双腿因疲惫而酸胀，但队友的呐喊托举着我冲过终点。）'
            ]
          },
          modelEssay: {
            en: `Hearing Leo's words, I looked up in disbelief as Maya and Daniel jogged over. "Check the board—we're really in!" Daniel grinned, resting a reassuring hand on my shoulder. Instead of blaming me for the dropped baton, Maya insisted that one stumble belonged to the whole squad and would be fixed together. A warm current surged through my chest, melting away the tight knot of shame. Without wasting another minute, the four of us returned to the fading light on lane eight, practicing twenty calm, rhythmic handovers until our timing clicked effortlessly again.

The next afternoon, standing in lane eight, I waited for Leo to round the final bend. My palms felt damp, yet this time I forced myself to pause, breathe, and trust our drills. As Leo charged into the exchange zone and called "Stick!", I kept my stride steady and waited that crucial half-second until the cool aluminum pressed firmly into my palm. Tightening my grip, I drove forward down the home straight, pushing past one runner and then another despite aching legs. Though we crossed the finish line in third place rather than first, as my teammates rushed to embrace me, I knew true sportsmanship lay in standing united when it mattered most.`,
            zh: `听完利奥的话，我难以置信地抬起头，此时玛雅和丹尼尔也小跑了过来。“快看公告栏——我们真的晋级了！”丹尼尔笑着说道，把一只令人安心的手搭在我的肩上。玛雅没有责怪我掉棒，反而坚定地说，一次失误属于全队，大家一起补救回来就好。一股暖流瞬间涌上我的心头，融化了胸口紧绷的羞愧。大家没有再多耽搁一分钟，回到暮色渐浓的第八道上，沉下心反复演练了二十次充满节奏感的交接棒，直到彼此的配合再次严丝合缝。

次日下午，站在第八道上，我屏息等待着利奥跑过最后一个弯道。我的掌心微微出汗，但这一次我提醒自己停顿、呼吸，并完全信任昨夜的磨合。当利奥冲进接力区喊出“接棒！”时，我稳住步幅，耐心多等了那关键的半秒，直到冰凉的铝棒稳稳压进掌心。我一把攥紧接力棒，顶着酸痛的双腿在最后直道奋力提速，接连超越了一名又一名对手。尽管我们最终以第三名而非第一名冲过终点，但当队友们冲上来将我紧紧拥入怀中时，我明白了真正的体育精神就在于关键时刻彼此托举、团结一心。`
          }
        },
        modelEssay: {
          en: `Hearing Leo's words, I looked up in disbelief as Maya and Daniel jogged over. "Check the board—we're really in!" Daniel grinned, resting a reassuring hand on my shoulder. Instead of blaming me for the dropped baton, Maya insisted that one stumble belonged to the whole squad and would be fixed together. A warm current surged through my chest, melting away the tight knot of shame. Without wasting another minute, the four of us returned to the fading light on lane eight, practicing twenty calm, rhythmic handovers until our timing clicked effortlessly again.

The next afternoon, standing in lane eight, I waited for Leo to round the final bend. My palms felt damp, yet this time I forced myself to pause, breathe, and trust our drills. As Leo charged into the exchange zone and called "Stick!", I kept my stride steady and waited that crucial half-second until the cool aluminum pressed firmly into my palm. Tightening my grip, I drove forward down the home straight, pushing past one runner and then another despite aching legs. Though we crossed the finish line in third place rather than first, as my teammates rushed to embrace me, I knew true sportsmanship lay in standing united when it mattered most.`,
          zh: `听完利奥的话，我难以置信地抬起头，此时玛雅和丹尼尔也小跑了过来。“快看公告栏——我们真的晋级了！”丹尼尔笑着说道，把一只令人安心的手搭在我的肩上。玛雅没有责怪我掉棒，反而坚定地说，一次失误属于全队，大家一起补救回来就好。一股暖流瞬间涌上我的心头，融化了胸口紧绷的羞愧。大家没有再多耽搁一分钟，回到暮色渐浓的第八道上，沉下心反复演练了二十次充满节奏感的交接棒，直到彼此的配合再次严丝合缝。

次日下午，站在第八道上，我屏息等待着利奥跑过最后一个弯道。我的掌心微微出汗，但这一次我提醒自己停顿、呼吸，并完全信任昨夜的磨合。当利奥冲进接力区喊出“接棒！”时，我稳住步幅，耐心多等了那关键的半秒，直到冰凉的铝棒稳稳压进掌心。我一把攥紧接力棒，顶着酸痛的双腿在最后直道奋力提速，接连超越了一名又一名对手。尽管我们最终以第三名而非第一名冲过终点，但当队友们冲上来将我紧紧拥入怀中时，我明白了真正的体育精神就在于关键时刻彼此托举、团结一心。`
        },
        templateFramework: [
          {
            step: '段一 · 情绪反转 + 队友托举 + 重整训练',
            pattern: 'Looking up in disbelief, [队友语言安慰] -> A warm current melted away the shame -> returned to the track to coordinate handovers.',
            tip: '用“拍肩+肯定语言”化解孤立愧疚，再落回“加练交接节奏”为决赛成功埋下合理铺垫。'
          },
          {
            step: '段二 · 决赛交接 + 奋力冲刺 + 主旨升华',
            pattern: 'Waiting at the zone, I paused and gripped the baton firmly -> pushed forward stride by stride despite aching legs -> crossed the finish line with pride.',
            tip: '紧扣“等半秒稳接棒”呼应前文抢跑失误，结尾点出团结超越名次的体育精神。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 读后续写动作坚持句',
            source: '尽管双腿酸痛，我仍一步一步顽强向前，带着自豪而非遗憾冲过终点线。',
            reference: 'Despite aching legs, I pushed forward stride by stride and crossed the finish line with pride rather than regret.',
            keyPoints: [
              { label: '顽强向前', patterns: ['pushed forward stride by stride', 'stride by stride'] },
              { label: '带着自豪冲线', patterns: ['crossed the finish line with pride'] }
            ]
          },
          {
            directionLabel: '汉译英 · 团队精神升华句',
            source: '我们领悟到，在跑道上相互信任与团结协作比个人荣誉更加闪耀。',
            reference: 'We learned that mutual trust and teamwork on the track outshine individual glory.',
            keyPoints: [
              { label: '团队协作', patterns: ['teamwork'] },
              { label: '比个人荣誉更闪耀', patterns: ['outshine individual glory'] }
            ]
          }
        ]
      }
    ]
  },
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（二）',
    source_file_name: '2025年湖北新高考英语全真模拟精编卷（二）.docx',
    passages: [
      // ==================== SET 02 - 01: Reading A ====================
      {
        q_id: 'qb_en_hb_s02_01',
        sectionKey: 'reading_a',
        topicKey: 'campus_growth',
        title: 'Reading A · Four Youth Science Field Camps',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

2025 Summer Youth Science Field Camps

Looking to step out of the classroom and conduct hands-on research this July? Four university-led science camps are now accepting applications from senior high students across Hubei Province.

● Camp 1: Yangtze Wetland Observation Camp (Wuhan)
Dates: July 8–13 | Fee: ¥1,400 (meals and dorm included)
Guided by ecology professors, participants sample river water quality, monitor migratory waterbirds through spotting scopes, and compile field logs. Applicants must submit a 300-word statement of interest by May 25.

● Camp 2: Shennongjia Forest Canopy Lab (Yichang & Shennongjia)
Dates: July 15–21 | Fee: ¥2,100
Designed for students curious about botany and forest insects, this camp trains teams to map moss species along mountain trails and build solar-powered weather sensors. Moderate hiking stamina is required, as daily walks cover up to 8 kilometers.

● Camp 3: Smart Robotics & Sensor Workshop (HUST Campus, Wuhan)
Dates: July 22–26 | Fee: ¥1,650 (scholarships cover 50% for rural school applicants)
No prior coding experience is necessary. Undergraduates and engineering mentors help campers wire automated plant-watering prototypes and test mini rovers on obstacle courses.

● Camp 4: Dark-Sky Astronomy Week (Dabie Mountains Observatory)
Dates: August 3–8 | Fee: ¥1,800
Campers spend clear nights photographing star clusters through 14-inch telescopes and analyzing light-curve data during afternoon workshops. Warm jackets are essential because mountain temperatures drop sharply after midnight.

Registration Notes: Each student may enroll in only one camp per summer. Full refunds are granted for cancellations made at least 14 days before opening day.

21. Which camp offers partial financial support to applicants from rural schools?
A. Yangtze Wetland Observation Camp.
B. Shennongjia Forest Canopy Lab.
C. Smart Robotics & Sensor Workshop.
D. Dark-Sky Astronomy Week.

22. What should a student prepare before joining Dark-Sky Astronomy Week?
A. Prior coding certificates.
B. Warm evening clothing.
C. A 300-word observation log.
D. An 8-kilometer hiking record.

23. What do the four summer science camps have in common?
A. They all take place on university campuses in Wuhan.
B. They all allow one student to attend multiple sessions.
C. They all accept senior high students across Hubei Province.
D. They all require participants to bring personal telescopes.`,
        sentences: [
          {
            en: 'Looking to step out of the classroom and conduct hands-on research this July, senior high students can apply for four university-led science camps.',
            zh: '希望在今年七月走出教室并开展动手科研的高中生，可以报名参加四个由高校主导的科学夏令营。',
            highlightWords: ['conduct', 'hands-on', 'apply']
          },
          {
            en: 'Guided by ecology professors, participants sample river water quality, monitor migratory waterbirds, and compile field logs.',
            zh: '在生态学教授的指导下，营员们将采集河流水质样本、用观鸟镜监测迁徙水鸟，并编写野外考察日志。',
            highlightWords: ['sample', 'monitor', 'compile']
          },
          {
            en: 'Moderate hiking stamina is required, as daily walks along mountain trails cover up to eight kilometers.',
            zh: '营员需要具备适度的徒步耐力，因为每天沿着山间小径的考察行程最多可达八公里。',
            highlightWords: ['moderate', 'stamina', 'trails']
          },
          {
            en: 'Undergraduates and engineering mentors help campers wire automated plant-watering prototypes and test mini rovers on obstacle courses.',
            zh: '本科生助教与工程导师会指导营员连接自动植物浇灌原型机，并在障碍赛道上测试小型探测车。',
            highlightWords: ['mentors', 'prototypes', 'obstacle']
          },
          {
            en: 'Full refunds are granted for cancellations made at least fourteen days before opening day.',
            zh: '凡在开营前至少十四天提交退营申请的，均可获得全额退款。',
            highlightWords: ['refunds', 'granted', 'cancellations']
          }
        ],
        vocabNetwork: [
          {
            word: 'conduct',
            phonetic: '/kənˈdʌkt/',
            textbookRef: '人教版选择性必修二 Unit 1 P2',
            polysemyAndPos: 'v. 开展，实施（研究/实验）；指挥，引导；n. 行为举止（动词重音在后，名词重音在前）',
            wordFamily: 'conduct (v./n.) → conductor (n. 列车长，指挥，导体) → conduction (n. 传导)',
            confusable: { pairs: 'conduct (开展科研，引导行为) vs instruct (教授，下达指令)', mnemonic: 'con- (共同) + duct (引导) = 带领推进活动开展' },
            synonyms: 'carry out, perform, execute',
            antonyms: 'halt, abandon, misbehave',
            collocations: 'conduct hands-on research / conduct an experiment'
          },
          {
            word: 'compile',
            phonetic: '/kəmˈpaɪl/',
            textbookRef: '人教版选择性必修四 Unit 4 P40',
            polysemyAndPos: 'v. 汇编，整理编纂（资料/数据/日志）',
            wordFamily: 'compile (v.) → compilation (n. 汇编，合辑)',
            confusable: { pairs: 'compile (汇集整理数据文件) vs compose (创作，构成)', mnemonic: 'com- (一起) + pile (堆叠) = 把收集的记录堆放到一起整理成册' },
            synonyms: 'assemble, collect, organize',
            antonyms: 'scatter, disperse',
            collocations: 'compile field logs / compile survey statistics'
          },
          {
            word: 'botany',
            phonetic: '/ˈbɒtəni/',
            textbookRef: '人教版选择性必修一 Unit 5 P50',
            polysemyAndPos: 'n. 植物学',
            wordFamily: 'botany (n.) → botanical (adj. 植物学的) → botanist (n. 植物学家)',
            confusable: { pairs: 'botany (植物学) vs biology (生物学)', mnemonic: 'botan- 指花草植物，如 botanical garden（植物园）' },
            synonyms: 'plant science, flora study',
            antonyms: 'zoology',
            collocations: 'curious about botany / botanical expedition'
          },
          {
            word: 'prototype',
            phonetic: '/ˈprəʊtətaɪp/',
            textbookRef: '人教版选择性必修一 Unit 2 P16',
            polysemyAndPos: 'n. 原型，雏形，初期样品',
            wordFamily: 'prototype (n.) → prototypical (adj. 典型的，原型的)',
            confusable: { pairs: 'prototype (工程或产品原型机) vs stereotype (刻板印象)', mnemonic: 'proto- (第一、最初) + type (样式) = 最初做出来的样机模型' },
            synonyms: 'model, mock-up, sample',
            antonyms: 'finished product, mass edition',
            collocations: 'build a working prototype / test prototypes'
          },
          {
            word: 'obstacle',
            phonetic: '/ˈɒbstəkl/',
            textbookRef: '人教版必修三 Unit 4 P42',
            polysemyAndPos: 'n. 障碍物，阻拦，前进中的困难',
            wordFamily: 'obstacle (n.)',
            confusable: { pairs: 'obstacle (具体或抽象障碍) vs observe (观察，遵守)', mnemonic: 'ob- (挡在前面) + sta (站立) = 站在路前挡道的东西即“障碍”' },
            synonyms: 'barrier, hurdle, hindrance',
            antonyms: 'aid, advantage, stepping stone',
            collocations: 'obstacle course / overcome obstacles'
          },
          {
            word: 'prior',
            phonetic: '/ˈpraɪə(r)/',
            textbookRef: '人教版选择性必修二 Unit 3 P26',
            polysemyAndPos: 'adj. 事先的，在先的，优先的（prior to 在……之前）',
            wordFamily: 'prior (adj.) → priority (n. 优先事项)',
            confusable: { pairs: 'prior to (在……之前，to 为介词) vs superior to (比……更优越)', mnemonic: 'pri- 表“第一、在前（prime）”，时间或次序排在前面' },
            synonyms: 'previous, earlier, preceding',
            antonyms: 'subsequent, following, later',
            collocations: 'no prior coding experience / prior to departure'
          },
          {
            word: 'grant',
            phonetic: '/ɡrɑːnt/',
            textbookRef: '人教版必修三 Unit 3 P30',
            polysemyAndPos: 'v. 准予，批准，授予；n. 政府或机构拨款，助学金（take... for granted 视作理所当然）',
            wordFamily: 'grant (v./n.) → granted (conj./prep. 诚然)',
            confusable: { pairs: 'grant (正式批准资金或权利) vs guarantee (担保，保证)', mnemonic: 'grant 短小干脆，批款准许一目了然' },
            synonyms: 'approve, award, permit',
            antonyms: 'deny, refuse, reject',
            collocations: 'grant a full refund / research grant / take for granted'
          },
          {
            word: 'enroll',
            phonetic: '/ɪnˈrəʊl/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'v. 报名参加，注册入学（enroll in）',
            wordFamily: 'enroll (v.) → enrollment (n. 报名人数，录取)',
            confusable: { pairs: 'enroll in (报名登记加入) vs control (控制)', mnemonic: 'en- (放入) + roll (名册卷轴) = 把名字写进花名册即报名' },
            synonyms: 'register, sign up, join',
            antonyms: 'withdraw, drop out',
            collocations: 'enroll in one camp / college enrollment'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Guided by ecology professors, participants sample river water quality, monitor migratory waterbirds through spotting scopes, and compile field logs.',
            zh: '在生态学教授的指导下，营员们将采集河流水质样本、用观鸟镜监测迁徙水鸟，并编写野外考察日志。',
            segments: [
              { text: 'Guided by ecology professors,', role: 'modifier', label: '过去分词短语作伴随/条件状语' },
              { text: 'participants sample river water quality, monitor migratory waterbirds through spotting scopes, and compile field logs.', role: 'trunk', label: '主语 + 三并列谓语核心' }
            ],
            trunkSummary: 'participants sample water quality, monitor waterbirds, and compile logs',
            modifierSummary: '句首 Guided by... 交代专业指导背景，主句用三个精准科研动词连动展示营地实践内容。',
            gaokaoGrammarPoint: '过去分词作状语（participants 与 guide 为被动关系）+ 三动词并列'
          },
          {
            id: 'syn_2',
            sentence: 'Warm jackets are essential because mountain temperatures drop sharply after midnight.',
            zh: '保暖外套必不可少，因为山区气温在午夜后会骤然下降。',
            segments: [
              { text: 'Warm jackets are essential', role: 'trunk', label: '主系表核心主干' },
              { text: 'because mountain temperatures drop sharply after midnight.', role: 'modifier', label: 'because 引导原因状语从句' }
            ],
            trunkSummary: 'Warm jackets are essential',
            modifierSummary: 'because 从句具体说明必须携带保暖外套的自然气候原因。',
            gaokaoGrammarPoint: 'because 引导原因状语从句 + 程度副词 sharply 修饰动词 drop'
          }
        ],
        questions: [
          {
            qNo: '21',
            score: 2.5,
            typeTag: '细节定位题',
            stem: 'Which camp offers partial financial support to applicants from rural schools?',
            options: [
              'A. Yangtze Wetland Observation Camp.',
              'B. Shennongjia Forest Canopy Lab.',
              'C. Smart Robotics & Sensor Workshop.',
              'D. Dark-Sky Astronomy Week.'
            ],
            answer: 'C',
            evidenceQuote: 'Camp 3: Smart Robotics & Sensor Workshop ... scholarships cover 50% for rural school applicants',
            paraphraseMap: 'partial financial support = scholarships cover 50%',
            distractors: '其余三个夏令营均未提及为农村学校申请者提供奖学金或学费减免。',
            analysis: '定位 Camp 3，括号中注明“奖学金为乡村学校申请者减免50%费用”，与题干 partial financial support 完全对应，故选 C。'
          },
          {
            qNo: '22',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'What should a student prepare before joining Dark-Sky Astronomy Week?',
            options: [
              'A. Prior coding certificates.',
              'B. Warm evening clothing.',
              'C. A 300-word observation log.',
              'D. An 8-kilometer hiking record.'
            ],
            answer: 'B',
            evidenceQuote: 'Camp 4: Dark-Sky Astronomy Week ... Warm jackets are essential because mountain temperatures drop sharply after midnight.',
            paraphraseMap: 'Warm evening clothing = Warm jackets',
            distractors: 'A项与Camp 3无关且无需编程基础；C项为Camp 1所需300字申请意向陈述而非观察日志；D项为Camp 2日常徒步量。',
            analysis: '定位 Camp 4，末句提示由于山区午夜后气温骤降，保暖外套（Warm jackets）必不可少，故选 B。'
          },
          {
            qNo: '23',
            score: 2.5,
            typeTag: '综合信息匹配题',
            stem: 'What do the four summer science camps have in common?',
            options: [
              'A. They all take place on university campuses in Wuhan.',
              'B. They all allow one student to attend multiple sessions.',
              'C. They all accept senior high students across Hubei Province.',
              'D. They all require participants to bring personal telescopes.'
            ],
            answer: 'C',
            evidenceQuote: 'Four university-led science camps are now accepting applications from senior high students across Hubei Province.',
            paraphraseMap: 'Four university-led science camps are now accepting applications from senior high students across Hubei Province.',
            distractors: 'A项Camp 2与Camp 4在宜昌/神农架与大别山；B项与Each student may enroll in only one camp相反；D项自带望远镜文中未提。',
            analysis: '首段明确指出这四个由高校主导的科学营面向全湖北省高中生开放报名，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 研学实践与兴趣激发',
            source: '走出教室参加科学营，能激发学生对自然探索的好奇心与热情。',
            reference: 'Stepping out of the classroom to join science camps can spark students\' curiosity and passion for exploring nature.',
            keyPoints: [
              { label: '激发好奇与热情', patterns: ['spark', 'curiosity', 'passion'] },
              { label: '走出教室', patterns: ['stepping out of the classroom', 'step out of the classroom'] }
            ]
          },
          {
            directionLabel: '汉译英 · 校园成长基础表达',
            source: '这些动手科研活动帮助同学们拓展视野，并为未来成长打下坚实基础。',
            reference: 'These hands-on research activities help students broaden their horizons and lay a solid foundation for future growth.',
            keyPoints: [
              { label: '拓展视野', patterns: ['broaden their horizons', 'broaden'] },
              { label: '打下坚实基础', patterns: ['lay a solid foundation for'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 02: Reading B ====================
      {
        q_id: 'qb_en_hb_s02_02',
        sectionKey: 'reading_b',
        topicKey: 'rural_revitalization',
        title: 'Reading B · Returning from Shanghai to Build a Mountain Tea Co-op',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

At twenty-nine, Chen Yu left a comfortable branding job in downtown Shanghai and boarded a westbound train back to misty Wufeng County in western Hubei. Friends in the city were puzzled: why trade glass office towers for steep tea terraces where mobile signals still flickered in the fog? Chen simply pointed to a tin of wild spring green tea packed in her suitcase—harvested by her parents, yet sold in bulk to middlemen for barely enough to cover fertilizer.

Growing up among those emerald slopes, Chen knew the leaves held crisp floral fragrance unmatched by lowland varieties. What the village lacked was not quality, but modern packaging, transparent quality standards, and direct links to urban consumers. Within two months of returning, she persuaded twelve hesitant farming households to pool part of their spring pickings into a shared cooperative.

The first harvest tested everyone's patience. Heavy April showers delayed picking, and older growers doubted whether younger buyers online would pay fair prices for plain mountain tea. Rather than lecturing them, Chen set up solar drying racks behind the village hall, invited agricultural technicians to test soil nutrients, and invited two neighboring college graduates to help photograph morning mist drifting across the terraces. Each tea tin carried a QR code linking buyers directly to the grower's surname and harvest date.

By autumn, orders began trickling in from Wuhan, Beijing, and Hangzhou. When an independent tea shop placed a repeat order for three hundred tins, Uncle Zhao—who had nearly withdrawn from the co-op in April—sat quietly on the stone steps counting the proceeds. That winter, the cooperative invested part of its earnings in frost-warning sensors along the upper ridge.

Two years later, forty-six families participate in the co-op, and three young villagers who once worked on coastal assembly lines have returned as packaging designers and livestream hosts. Standing beside the newly paved mountain road, Chen watches delivery vans wind down the valley each morning. "Revitalizing a village doesn't mean turning it into a copy of a big city," she says. "It means giving hometown treasures a fair stage."

24. Why did Chen Yu decide to leave Shanghai and return to Wufeng County?
A. She struggled to adapt to fast-paced office work.
B. Her hometown's quality tea fetched unfairly low prices.
C. Her parents asked her to manage a coastal factory.
D. Mobile communication in Shanghai had become too costly.

25. How did Chen win the trust of skeptical older tea growers?
A. By guaranteeing fixed salaries regardless of harvest weather.
B. By organizing visible improvements in drying, testing, and traceability.
C. By selling tea exclusively to local county supermarkets.
D. By hiring professional actors to host tea festivals.

26. What does Uncle Zhao's story in paragraph 4 illustrate?
A. Frost sensors completely stopped April rainfall.
B. Older growers remain unwilling to adopt online sales.
C. Tangible market success turned early doubts into shared confidence.
D. Large city shops prefer buying raw tea leaves in bulk.

27. What can be inferred from Chen Yu's remark in the last paragraph?
A. Rural progress should honor and elevate unique local strengths.
B. Mountain villages must build tall glass towers to attract youth.
C. Urban lifestyle is unsuitable for packaging designers.
D. Delivery vans should replace traditional terraced farming.`,
        sentences: [
          {
            en: 'Chen simply pointed to a tin of wild spring green tea packed in her suitcase—harvested by her parents, yet sold in bulk to middlemen for barely enough to cover fertilizer.',
            zh: '陈宇只是指了指行李箱里装的一罐野生春茶——那是父母辛苦采摘的，却只能散装卖给中间商，所得勉强够买化肥。',
            highlightWords: ['bulk', 'middlemen', 'fertilizer']
          },
          {
            en: 'What the village lacked was not quality, but modern packaging, transparent quality standards, and direct links to urban consumers.',
            zh: '村里真正缺少的不是茶叶品质，而是现代化的包装、透明的质量标准以及直连城市消费者的渠道。',
            highlightWords: ['packaging', 'transparent', 'consumers']
          },
          {
            en: 'Within two months of returning, she persuaded twelve hesitant farming households to pool part of their spring pickings into a shared cooperative.',
            zh: '返乡不到两个月，她便说服十二户尚存顾虑的茶农拿出一部分春茶，合股组建了共享合作社。',
            highlightWords: ['persuaded', 'households', 'cooperative']
          },
          {
            en: 'Each tea tin carried a QR code linking buyers directly to the grower\'s surname and harvest date.',
            zh: '每一个茶叶罐上都印有二维码，能让买家直接查到种植户姓氏与具体采摘日期。',
            highlightWords: ['linking', 'grower', 'harvest']
          },
          {
            en: 'Revitalizing a village doesn\'t mean turning it into a copy of a big city; it means giving hometown treasures a fair stage.',
            zh: '振兴乡村并不意味着把它改造成大城市的翻版，而是给家乡的宝藏一个公平展示的舞台。',
            highlightWords: ['revitalizing', 'treasures', 'stage']
          }
        ],
        vocabNetwork: [
          {
            word: 'puzzled',
            phonetic: '/ˈpʌzld/',
            textbookRef: '人教版必修二 Unit 4 P40',
            polysemyAndPos: 'adj. 感到困惑的，不解的',
            wordFamily: 'puzzle (v. 使困惑；n. 谜题) → puzzled (adj.) → puzzling (adj. 令人费解的)',
            confusable: { pairs: 'puzzled (人感到困惑的) vs dazzling (令人目眩的)', mnemonic: '做拼图（puzzle）卡住时，心里就感到困惑 puzzled' },
            synonyms: 'confused, bewildered, perplexed',
            antonyms: 'clear, certain, enlightened',
            collocations: 'friends were puzzled / a puzzled expression'
          },
          {
            word: 'bulk',
            phonetic: '/bʌlk/',
            textbookRef: '人教版选择性必修三 Unit 3 P30',
            polysemyAndPos: 'n. 大量，大宗，主体（in bulk 散装/大宗批发）；v. 显得庞大',
            wordFamily: 'bulk (n.) → bulky (adj. 笨重的，体积庞大的)',
            confusable: { pairs: 'in bulk (大宗地，散装地) vs in detail (详细地)', mnemonic: 'bulk 像一大捆大宗货物，散装低价出售' },
            synonyms: 'mass, volume, wholesale',
            antonyms: 'retail, individual packet',
            collocations: 'sell in bulk / the bulk of the harvest'
          },
          {
            word: 'transparent',
            phonetic: '/trænsˈpærənt/',
            textbookRef: '人教版选择性必修四 Unit 1 P8',
            polysemyAndPos: 'adj. 透明公开的（标准/信息）；透明的（玻璃/水质）',
            wordFamily: 'transparent (adj.) → transparency (n. 透明度) → transparently (adv.)',
            confusable: { pairs: 'transparent (公开透明的，透光的) vs apparent (显而易见的)', mnemonic: 'trans- (穿透) + parent (显现) = 光或信息一眼看穿，公开透明' },
            synonyms: 'clear, open, verifiable',
            antonyms: 'opaque, hidden, secretive',
            collocations: 'transparent quality standards / transparent pricing'
          },
          {
            word: 'cooperative',
            phonetic: '/kəʊˈɒpərətɪv/',
            textbookRef: '人教版选择性必修一 Unit 5 P56',
            polysemyAndPos: 'n. 合作社（简作 co-op）；adj. 合作的，配合的',
            wordFamily: 'cooperate (v. 合作) → cooperation (n. 合作) → cooperative (adj./n.)',
            confusable: { pairs: 'cooperative (合作社，合作的) vs competitive (竞争的)', mnemonic: 'co- (共同) + oper（劳动工作）= 农户一起劳动的合作社' },
            synonyms: 'collective, partnership, collaborative',
            antonyms: 'uncooperative, individual',
            collocations: 'build a shared cooperative / cooperative spirit'
          },
          {
            word: 'nutrient',
            phonetic: '/ˈnjuːtriənt/',
            textbookRef: '人教版选择性必修一 Unit 5 P52',
            polysemyAndPos: 'n. 营养物，养分',
            wordFamily: 'nutrition (n. 营养) → nutrient (n.) → nutritious (adj. 有营养的)',
            confusable: { pairs: 'nutrient (具体某种养分，可数) vs nutrition (营养学/总营养，不可数)', mnemonic: 'nutr- 表“滋养”，土壤养分就是 soil nutrients' },
            synonyms: 'nourishment, mineral, sustenance',
            antonyms: 'toxin, waste',
            collocations: 'test soil nutrients / rich in nutrients'
          },
          {
            word: 'trickle',
            phonetic: '/ˈtrɪkl/',
            textbookRef: '人教版选择性必修二 Unit 4 P44',
            polysemyAndPos: 'v. 陆续缓慢到来，细细流淌（trickle in）；n. 细流，少量陆续出现',
            wordFamily: 'trickle (v./n.)',
            confusable: { pairs: 'trickle (订单或水流慢慢陆续涌入) vs tackle (处理解决难题)', mnemonic: 'trickle 含 i 像细细小溪（river）一滴一滴慢慢流来' },
            synonyms: 'drip, flow steadily, arrive gradually',
            antonyms: 'pour, flood, surge',
            collocations: 'orders began trickling in / a trickle of visitors'
          },
          {
            word: 'withdraw',
            phonetic: '/wɪðˈdrɔː/',
            textbookRef: '人教版选择性必修二 Unit 2 P18',
            polysemyAndPos: 'v. 退出，撤回；取款（withdraw money）',
            wordFamily: 'withdraw (v.) → withdrawal (n. 退出，撤回，取款)',
            confusable: { pairs: 'withdraw (退出组织，取款) vs withhold (扣留，隐瞒不给)', mnemonic: 'with- (向后) + draw (拉) = 把自己往后拉出来，即退出' },
            synonyms: 'pull out, quit, retreat',
            antonyms: 'join, enroll, deposit',
            collocations: 'withdraw from the co-op / withdraw cash'
          },
          {
            word: 'proceeds',
            phonetic: '/ˈprəʊsiːdz/',
            textbookRef: '人教版选择性必修三 Unit 2 P20',
            polysemyAndPos: 'n. 收入，收益，进款（常用复数）',
            wordFamily: 'proceed (v. 继续前进) → proceeds (n. 收益，营收) → procedure (n. 程序)',
            confusable: { pairs: 'proceeds (售卖所得收益，复数) vs process (过程，加工)', mnemonic: '交易向前推进（proceed）换回来的钱就是收益 proceeds' },
            synonyms: 'earnings, revenue, profits',
            antonyms: 'loss, debt, expenditure',
            collocations: 'count the proceeds / donate proceeds to charity'
          },
          {
            word: 'revitalize',
            phonetic: '/ˌriːˈvaɪtəlaɪz/',
            textbookRef: '人教版选择性必修一 Unit 5 P54',
            polysemyAndPos: 'v. 使重焕生机，振兴（乡村/经济/古镇）',
            wordFamily: 'vital (adj. 充满活力的) → vitality (n. 活力) → revitalize (v.) → revitalization (n. 振兴)',
            confusable: { pairs: 'revitalize (使恢复生机振兴) vs realize (意识到，实现)', mnemonic: 're- (重新) + vital（生命活力）+ ize = 注入新活力实现振兴' },
            synonyms: 'rejuvenate, revive, energize',
            antonyms: 'weaken, neglect, decline',
            collocations: 'revitalize a mountain village / rural revitalization'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'What the village lacked was not quality, but modern packaging, transparent quality standards, and direct links to urban consumers.',
            zh: '村里真正缺少的不是茶叶品质，而是现代化的包装、透明的质量标准以及直连城市消费者的渠道。',
            segments: [
              { text: 'What the village lacked', role: 'trunk', label: 'what 引导主语从句' },
              { text: 'was not quality, but modern packaging, transparent quality standards, and direct links', role: 'trunk', label: '系动词 + not...but... 并列表语' },
              { text: 'to urban consumers.', role: 'modifier', label: '介词短语作后置定语修饰 links' }
            ],
            trunkSummary: 'What the village lacked was not quality, but packaging, standards, and links',
            modifierSummary: '主语从句精准点题，not...but... 突出品牌与渠道建设的缺口，介短限定链接对象。',
            gaokaoGrammarPoint: 'what 引导主语从句 + not A but B 并列表语结构'
          },
          {
            id: 'syn_2',
            sentence: 'When an independent tea shop placed a repeat order for three hundred tins, Uncle Zhao—who had nearly withdrawn from the co-op in April—sat quietly on the stone steps counting the proceeds.',
            zh: '当一家独立茶馆追加订购三百罐茶叶时，四月份曾险些退出合作社的赵大伯静静坐在石阶上清点着收益。',
            segments: [
              { text: 'When an independent tea shop placed a repeat order for three hundred tins,', role: 'modifier', label: 'when 引导时间状语从句' },
              { text: 'Uncle Zhao—who had nearly withdrawn from the co-op in April—', role: 'modifier', label: '破折号内非限制性定语从句（含过去完成时）' },
              { text: 'sat quietly on the stone steps', role: 'trunk', label: '主句核心主谓状' },
              { text: 'counting the proceeds.', role: 'modifier', label: '现在分词作伴随状语' }
            ],
            trunkSummary: 'Uncle Zhao sat quietly on the stone steps',
            modifierSummary: '过去完成时定语从句回溯先前的动摇，现在分词 counting... 勾勒出丰收喜悦画面。',
            gaokaoGrammarPoint: '非限制性定语从句插入语 + 过去完成时 + 现在分词作伴随状语'
          }
        ],
        questions: [
          {
            qNo: '24',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'Why did Chen Yu decide to leave Shanghai and return to Wufeng County?',
            options: [
              'A. She struggled to adapt to fast-paced office work.',
              'B. Her hometown\'s quality tea fetched unfairly low prices.',
              'C. Her parents asked her to manage a coastal factory.',
              'D. Mobile communication in Shanghai had become too costly.'
            ],
            answer: 'B',
            evidenceQuote: 'Chen simply pointed to a tin of wild spring green tea ... harvested by her parents, yet sold in bulk to middlemen for barely enough to cover fertilizer. ... Chen knew the leaves held crisp floral fragrance unmatched by lowland varieties.',
            paraphraseMap: 'sold in bulk to middlemen for barely enough to cover fertilizer = quality tea fetched unfairly low prices',
            distractors: 'A项原文是comfortable branding job而非难适应；C、D两项均无中生有。',
            analysis: '第一、二段交代家乡的野生春茶品质极佳，但因缺乏包装和直连渠道只能低价散卖给中间商，收益微薄，这促使陈宇返乡创业，故选 B。'
          },
          {
            qNo: '25',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'How did Chen win the trust of skeptical older tea growers?',
            options: [
              'A. By guaranteeing fixed salaries regardless of harvest weather.',
              'B. By organizing visible improvements in drying, testing, and traceability.',
              'C. By selling tea exclusively to local county supermarkets.',
              'D. By hiring professional actors to host tea festivals.'
            ],
            answer: 'B',
            evidenceQuote: 'Rather than lecturing them, Chen set up solar drying racks behind the village hall, invited agricultural technicians to test soil nutrients... Each tea tin carried a QR code linking buyers directly to the grower\'s surname and harvest date.',
            paraphraseMap: 'solar drying racks + test soil nutrients + QR code linking to grower and date -> visible improvements in drying, testing, and traceability',
            distractors: 'A项保证固定薪水、C项只卖本地超市、D项雇专业演员办节均与原文不符。',
            analysis: '第三段显示陈宇没有空口说教，而是搭设太阳能晾茶架、请农技员检测土壤营养并印制溯源二维码，用看得见的实干打动老茶农，故选 B。'
          },
          {
            qNo: '26',
            score: 2.5,
            typeTag: '推理判断·例证作用',
            stem: 'What does Uncle Zhao\'s story in paragraph 4 illustrate?',
            options: [
              'A. Frost sensors completely stopped April rainfall.',
              'B. Older growers remain unwilling to adopt online sales.',
              'C. Tangible market success turned early doubts into shared confidence.',
              'D. Large city shops prefer buying raw tea leaves in bulk.'
            ],
            answer: 'C',
            evidenceQuote: 'When an independent tea shop placed a repeat order for three hundred tins, Uncle Zhao—who had nearly withdrawn from the co-op in April—sat quietly on the stone steps counting the proceeds. That winter, the cooperative invested part of its earnings in frost-warning sensors',
            paraphraseMap: '从四月险些退出到数着复购收益、共同投资防冻设备 -> 实实在在的市场成效打消疑虑、树立共同信心',
            distractors: 'A项霜冻预警器不是阻止降雨；B项与合作社规模扩大相反；D项是整罐采购而非散装。',
            analysis: '第四段借四月几乎退社的赵大伯在收到300罐复购订单后清点收益、随后全社合力添置防冻设备的转变，生动说明切实的收益打消了最初顾虑，凝聚起发展信心，故选 C。'
          },
          {
            qNo: '27',
            score: 2.5,
            typeTag: '推理判断题',
            stem: 'What can be inferred from Chen Yu\'s remark in the last paragraph?',
            options: [
              'A. Rural progress should honor and elevate unique local strengths.',
              'B. Mountain villages must build tall glass towers to attract youth.',
              'C. Urban lifestyle is unsuitable for packaging designers.',
              'D. Delivery vans should replace traditional terraced farming.'
            ],
            answer: 'A',
            evidenceQuote: '"Revitalizing a village doesn\'t mean turning it into a copy of a big city," she says. "It means giving hometown treasures a fair stage."',
            paraphraseMap: 'giving hometown treasures a fair stage = honor and elevate unique local strengths',
            distractors: 'B项与doesn\'t mean turning it into a copy of a big city矛盾；C、D两项过度臆断。',
            analysis: '末段陈宇强调“乡村振兴不是把村子变成大城市的翻版，而是给家乡好物一个公平的舞台”，言下之意是农村发展应尊重并放大本地特色优势，故选 A。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 乡村振兴与青年返乡',
            source: '越来越多的返乡青年将现代电商与乡土特色结合起来，为古村落注入了崭新活力。',
            reference: 'More and more returning youths combine modern e-commerce with local specialties, injecting fresh vitality into ancient villages.',
            keyPoints: [
              { label: '注入崭新活力', patterns: ['injecting fresh vitality into', 'inject fresh vitality into'] },
              { label: '地方特产', patterns: ['local specialties', 'specialties'] }
            ]
          },
          {
            directionLabel: '汉译英 · 绿水青山主题表达',
            source: '通过建设透明的品质标准，山村正逐步把绿水青山转化为持久财富。',
            reference: 'By establishing transparent quality standards, mountain villages are gradually turning green mountains into lasting wealth.',
            keyPoints: [
              { label: '把绿水青山转化为财富', patterns: ['turning green mountains into lasting wealth', 'green mountains'] },
              { label: '透明标准', patterns: ['transparent quality standards'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 03: Reading C ====================
      {
        q_id: 'qb_en_hb_s02_03',
        sectionKey: 'reading_c',
        topicKey: 'wildlife_biodiversity',
        title: 'Reading C · Urban Rooftop Pollinator Corridors',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

To most pedestrians rushing down concrete streets, a city's skyline appears hostile to wildlife. Glass office blocks and asphalt avenues divide remaining green parks into isolated islands, leaving native bees, butterflies, and hoverflies with shrinking pockets of nectar. Yet over the past five years, urban ecologists in several Chinese and European cities have begun looking upward—transforming flat, sun-baked rooftops into connected "pollinator corridors."

Pollinators do not simply need one large flowerbed; they require stepping stones spaced within their typical flight range—often 300 to 600 meters—so they can feed, rest, and migrate safely across dense districts. When a solitary rooftop garden sits surrounded by bare roofs, small native bees may struggle to reach it against wind currents. By coordinating native plantings across neighboring schools, apartment blocks, and transit stations, planners stitch scattered green roofs together into a continuous aerial highway.

A three-year survey in central Shanghai and Bristol tracked insect diversity across 42 linked rooftops planted with drought-tolerant wildflowers such as aster, clover, and wild thyme. Compared with nearby manicured lawns made up mostly of cut grass, the linked roofs hosted nearly four times as many wild bee species. Surprisingly, researchers also recorded ground beetles and rare migrating butterflies resting at heights above ten stories, proving that altitude poses less of a barrier when fragrant blooms act as visual beacons.

Beyond sheltering biodiversity, vegetated corridors offer measurable benefits to buildings below. Thick soil mats and diverse root systems absorb heavy summer downpours, reducing stormwater runoff into street drains by up to 45 percent. Meanwhile, leaf shade cools exposed concrete slabs, cutting top-floor air-conditioning demand during heatwaves.

Still, ecologists caution against treating every rooftop meadow as an instant success. Shallow soil layers require hardy native species rather than thirsty ornamental imports, and chemical pesticides must be strictly banned if pollinators are to thrive. As cities expand upward, turning forgotten concrete tops into living stepping stones demonstrates how architecture and wild nature can coexist rather than compete for scarce urban land.

28. Why do urban planners connect multiple rooftop gardens instead of building one large rooftop park?
A. Flat roofs cannot support the weight of a large park.
B. Pollinators need closely spaced stepping stones within flight range.
C. Ground parks are too noisy for migratory birds to nest.
D. City governments forbid planting flowers on single apartment roofs.

29. What did the three-year survey in Shanghai and Bristol reveal?
A. Manicured grass lawns attract more butterflies than wildflowers.
B. Insects refuse to fly above ten-story buildings due to strong winds.
C. Linked wildflower roofs supported far more wild bee species than lawns.
D. Ground beetles cannot survive in drought-tolerant soil.

30. How do rooftop pollinator corridors benefit urban buildings directly?
A. They absorb rainwater runoff and cool top-floor interiors.
B. They generate solar power for rooftop irrigation pumps.
C. They eliminate the need for street drainage pipes completely.
D. They replace chemical fertilizers in city parks.

31. What is essential for keeping a rooftop pollinator corridor successful according to the last paragraph?
A. Importing rare tropical flowers from coastal greenhouses.
B. Spraying mild pesticides to protect young wildflower leaves.
C. Selecting drought-hardy native plants and banning chemical pesticides.
D. Deepening rooftop soil to at least two meters across all buildings.`,
        sentences: [
          {
            en: 'Glass office blocks and asphalt avenues divide remaining green parks into isolated islands, leaving native bees and butterflies with shrinking pockets of nectar.',
            zh: '玻璃写字楼与沥青大道将残存的绿色公园割裂成一座座孤岛，使本土蜜蜂与蝴蝶赖以觅食的花蜜点位日益萎缩。',
            highlightWords: ['isolated', 'native', 'shrinking']
          },
          {
            en: 'By coordinating native plantings across neighboring schools, apartment blocks, and transit stations, planners stitch scattered green roofs together into a continuous aerial highway.',
            zh: '通过在邻近学校、住宅楼与公交站顶协调栽种本土植物，规划者将零散绿顶串联成一条连贯的“空中生态廊道”。',
            highlightWords: ['coordinating', 'stitch', 'continuous']
          },
          {
            en: 'Compared with nearby manicured lawns made up mostly of cut grass, the linked roofs hosted nearly four times as many wild bee species.',
            zh: '与附近主要由修剪草坪构成的整洁绿地相比，互联屋顶栖息的野生蜂种类几乎达到前者的四倍。',
            highlightWords: ['manicured', 'hosted', 'species']
          },
          {
            en: 'Thick soil mats and diverse root systems absorb heavy summer downpours, reducing stormwater runoff into street drains by up to 45 percent.',
            zh: '厚实的土层与丰富的根系能够吸纳夏季强降雨，将排入街道下水道的雨水径流减少高达45%。',
            highlightWords: ['absorb', 'downpours', 'runoff']
          },
          {
            en: 'Turning forgotten concrete tops into living stepping stones demonstrates how architecture and wild nature can coexist rather than compete for scarce urban land.',
            zh: '把被遗忘的混凝土屋顶改造成生机勃勃的生态跳板，展现出建筑与野生自然如何在稀缺的城市土地上和谐共生而非相互争抢。',
            highlightWords: ['stepping stones', 'coexist', 'scarce']
          }
        ],
        vocabNetwork: [
          {
            word: 'hostile',
            phonetic: '/ˈhɒstaɪl/',
            textbookRef: '人教版选择性必修三 Unit 4 P40',
            polysemyAndPos: 'adj. 不友好的，恶劣的（自然环境）；敌对的',
            wordFamily: 'hostile (adj.) → hostility (n. 敌意，恶劣环境)',
            confusable: { pairs: 'hostile (恶劣的，敌对的) vs hospitable (好客的，适宜生存的)', mnemonic: 'hostile 末尾 tile 像冰冷硬砖，对生命极不友好；hospitable 像医院/宾馆般热情' },
            synonyms: 'inhospitable, harsh, unfavorable',
            antonyms: 'friendly, welcoming, hospitable',
            collocations: 'appear hostile to wildlife / hostile climate'
          },
          {
            word: 'isolated',
            phonetic: '/ˈaɪsəleɪtɪd/',
            textbookRef: '人教版选择性必修二 Unit 4 P38',
            polysemyAndPos: 'adj. 孤立的，隔绝的，偏僻的',
            wordFamily: 'isolate (v. 使隔离，孤立) → isolated (adj.) → isolation (n. 孤立，隔离)',
            confusable: { pairs: 'isolate (隔离开来) vs insulate (使绝缘，隔热)', mnemonic: 'isol- 源自 island（岛屿），像海岛一样四面隔绝即 isolated' },
            synonyms: 'separated, disconnected, solitary',
            antonyms: 'connected, linked, integrated',
            collocations: 'isolated islands / feel isolated'
          },
          {
            word: 'corridor',
            phonetic: '/ˈkɒrɪdɔː(r)/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'n. 生态廊道；走廊，过道，狭长地带',
            wordFamily: 'corridor (n.)',
            confusable: { pairs: 'corridor (走廊，生态廊道) vs barrier (障碍，壁垒)', mnemonic: 'corridor 像通畅走廊让物种迁徙通行；barrier 则拦住去路' },
            synonyms: 'passageway, pathway, link',
            antonyms: 'barrier, obstacle, blockade',
            collocations: 'pollinator corridors / set up ecological corridors'
          },
          {
            word: 'solitary',
            phonetic: '/ˈsɒlɪtəri/',
            textbookRef: '人教版选择性必修四 Unit 3 P32',
            polysemyAndPos: 'adj. 单独的，孤零零的，独自生活的',
            wordFamily: 'solitary (adj.) → solitude (n. 独处，清静)',
            confusable: { pairs: 'solitary (孤单一个的) vs solid (坚固的，固体的)', mnemonic: 'sol- 表“单一（solo 独奏）”，单独一块绿顶即 solitary' },
            synonyms: 'single, lone, isolated',
            antonyms: 'connected, clustered, companionable',
            collocations: 'a solitary rooftop garden / solitary bees'
          },
          {
            word: 'drought',
            phonetic: '/draʊt/',
            textbookRef: '人教版必修一 Unit 4 P48',
            polysemyAndPos: 'n. 干旱，旱灾，长期缺水（drought-tolerant 耐旱的）',
            wordFamily: 'drought (n.) → dry (adj. 干燥的)',
            confusable: { pairs: 'drought (旱灾，长期干旱) vs draught / draft (穿堂风，草稿)', mnemonic: 'drought 含 ough 像干涸裂开的土地，没水' },
            synonyms: 'aridity, dry spell, water shortage',
            antonyms: 'downpour, flood, abundance',
            collocations: 'drought-tolerant wildflowers / severe drought'
          },
          {
            word: 'beacon',
            phonetic: '/ˈbiːkən/',
            textbookRef: '人教版选择性必修三 Unit 4 P44',
            polysemyAndPos: 'n. 信号灯，灯塔，指引标志',
            wordFamily: 'beacon (n.)',
            confusable: { pairs: 'beacon (灯塔，视觉指引信号) vs beckon (招手示意)', mnemonic: 'bea- 像高处发光的灯塔指引方向' },
            synonyms: 'signal, guidepost, landmark',
            antonyms: 'blind spot, obscurity',
            collocations: 'act as visual beacons / a beacon of hope'
          },
          {
            word: 'downpour',
            phonetic: '/ˈdaʊnpɔː(r)/',
            textbookRef: '人教版必修一 Unit 4 P50',
            polysemyAndPos: 'n. 倾盆大雨，暴雨',
            wordFamily: 'down (向下) + pour (倾泻) → downpour (n.)',
            confusable: { pairs: 'downpour (骤降暴雨) vs drizzle (毛毛细雨)', mnemonic: '天上往下（down）直接泼水（pour）= 倾盆暴雨' },
            synonyms: 'torrential rain, cloudburst, deluge',
            antonyms: 'drizzle, drought',
            collocations: 'heavy summer downpours / caught in a downpour'
          },
          {
            word: 'coexist',
            phonetic: '/ˌkəʊɪɡˈzɪst/',
            textbookRef: '人教版必修二 Unit 2 P20',
            polysemyAndPos: 'v. 共存，共处（coexist with）',
            wordFamily: 'exist (v. 存在) → coexist (v.) → coexistence (n. 共存)',
            confusable: { pairs: 'coexist (共同存在、和平共处) vs compete (竞争抢夺)', mnemonic: 'co- (共同) + exist (存在) = 一起存在、和谐共生' },
            synonyms: 'live together, harmonize, share space',
            antonyms: 'clash, conflict, exclude',
            collocations: 'coexist rather than compete / peaceful coexistence'
          },
          {
            word: 'scarce',
            phonetic: '/skeəs/',
            textbookRef: '人教版选择性必修一 Unit 5 P50',
            polysemyAndPos: 'adj. 稀缺的，不足的，罕见的',
            wordFamily: 'scarce (adj.) → scarcely (adv. 几乎不) → scarcity (n. 稀缺，匮乏)',
            confusable: { pairs: 'scarce (资源稀缺珍贵的) vs scared (感到害怕的)', mnemonic: 'scarce 结尾 ce，资源少才珍贵；scared 结尾 ed 表人的情绪“害怕”' },
            synonyms: 'limited, rare, insufficient',
            antonyms: 'abundant, plentiful, ample',
            collocations: 'scarce urban land / water scarcity'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Pollinators do not simply need one large flowerbed; they require stepping stones spaced within their typical flight range—often 300 to 600 meters—so they can feed, rest, and migrate safely across dense districts.',
            zh: '传粉昆虫并不仅仅需要一座大型花坛；它们需要间距在自身典型飞行范围（通常300至600米）内的生态跳板，以便安全地穿过密集城区觅食、歇息与迁徙。',
            segments: [
              { text: 'Pollinators do not simply need one large flowerbed;', role: 'trunk', label: '分号前主干分句' },
              { text: 'they require stepping stones', role: 'trunk', label: '分号后主谓宾主干' },
              { text: 'spaced within their typical flight range—often 300 to 600 meters—', role: 'modifier', label: '过去分词短语作后置定语' },
              { text: 'so they can feed, rest, and migrate safely across dense districts.', role: 'modifier', label: 'so 引导结果/目的状语从句' }
            ],
            trunkSummary: 'Pollinators do not need one flowerbed; they require stepping stones',
            modifierSummary: 'spaced... 修饰 stepping stones 说明生态跳板间距要求，so 从句说明其迁徙功能。',
            gaokaoGrammarPoint: '过去分词 spaced 作后置定语 + so 引导目的/结果状语从句'
          },
          {
            id: 'syn_2',
            sentence: 'Surprisingly, researchers also recorded ground beetles and rare migrating butterflies resting at heights above ten stories, proving that altitude poses less of a barrier when fragrant blooms act as visual beacons.',
            zh: '令人惊讶的是，研究人员还记录到地面甲虫与罕见迁徙蝴蝶在十层楼以上的高度栖息，这证明只要芬芳花朵充当视觉信号灯，高度本身并不会构成太大障碍。',
            segments: [
              { text: 'Surprisingly,', role: 'modifier', label: '评注副词' },
              { text: 'researchers also recorded ground beetles and rare migrating butterflies', role: 'trunk', label: '主谓宾主干' },
              { text: 'resting at heights above ten stories,', role: 'modifier', label: '现在分词作宾补' },
              { text: 'proving that altitude poses less of a barrier when fragrant blooms act as visual beacons.', role: 'modifier', label: '现在分词作结果状语（含宾从与时间/条件从句）' }
            ],
            trunkSummary: 'researchers recorded ground beetles and butterflies',
            modifierSummary: 'resting... 补充说明被记录昆虫的状态，proving... 顺承引出研究结论。',
            gaokaoGrammarPoint: 'record sb/sth doing 宾补结构 + 现在分词 proving 作自然结果状语'
          }
        ],
        questions: [
          {
            qNo: '28',
            score: 2.5,
            typeTag: '细节因果题',
            stem: 'Why do urban planners connect multiple rooftop gardens instead of building one large rooftop park?',
            options: [
              'A. Flat roofs cannot support the weight of a large park.',
              'B. Pollinators need closely spaced stepping stones within flight range.',
              'C. Ground parks are too noisy for migratory birds to nest.',
              'D. City governments forbid planting flowers on single apartment roofs.'
            ],
            answer: 'B',
            evidenceQuote: 'Pollinators do not simply need one large flowerbed; they require stepping stones spaced within their typical flight range—often 300 to 600 meters—so they can feed, rest, and migrate safely',
            paraphraseMap: 'stepping stones spaced within their typical flight range -> closely spaced stepping stones within flight range',
            distractors: 'A项承重限制、C项地面公园噪音、D项政府禁令均未在文中出现。',
            analysis: '第二段开宗明义解释原因：传粉昆虫飞行半径通常只有300至600米，单个孤立大花坛无法助其穿越城区，必须串联起间距适中的“生态跳板”，故选 B。'
          },
          {
            qNo: '29',
            score: 2.5,
            typeTag: '研究发现题',
            stem: 'What did the three-year survey in Shanghai and Bristol reveal?',
            options: [
              'A. Manicured grass lawns attract more butterflies than wildflowers.',
              'B. Insects refuse to fly above ten-story buildings due to strong winds.',
              'C. Linked wildflower roofs supported far more wild bee species than lawns.',
              'D. Ground beetles cannot survive in drought-tolerant soil.'
            ],
            answer: 'C',
            evidenceQuote: 'Compared with nearby manicured lawns made up mostly of cut grass, the linked roofs hosted nearly four times as many wild bee species.',
            paraphraseMap: 'hosted nearly four times as many wild bee species -> supported far more wild bee species than lawns',
            distractors: 'A项与原文nearly four times opposite；B项与recorded... resting at heights above ten stories相反；D项文中发现甲虫确实栖息其中。',
            analysis: '第三段对比调查结果显示，种植耐旱野花的互联屋顶所栖息的野生蜂物种数量几乎是附近修剪草坪的四倍，故选 C。'
          },
          {
            qNo: '30',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'How do rooftop pollinator corridors benefit urban buildings directly?',
            options: [
              'A. They absorb rainwater runoff and cool top-floor interiors.',
              'B. They generate solar power for rooftop irrigation pumps.',
              'C. They eliminate the need for street drainage pipes completely.',
              'D. They replace chemical fertilizers in city parks.'
            ],
            answer: 'A',
            evidenceQuote: 'Thick soil mats and diverse root systems absorb heavy summer downpours, reducing stormwater runoff into street drains by up to 45 percent. Meanwhile, leaf shade cools exposed concrete slabs, cutting top-floor air-conditioning demand',
            paraphraseMap: 'reducing stormwater runoff + cools exposed concrete slabs, cutting top-floor air-conditioning demand -> absorb rainwater runoff and cool top-floor interiors',
            distractors: 'B项太阳能抽水泵未提及；C项只是减少45%而非完全取消排水管；D项化肥替代未提及。',
            analysis: '第四段指出屋顶生态廊道的两个直接建筑收益：吸纳暴雨减少径流，以及树叶遮阴降温从而降低顶层空调能耗，故选 A。'
          },
          {
            qNo: '31',
            score: 2.5,
            typeTag: '细节条件题',
            stem: 'What is essential for keeping a rooftop pollinator corridor successful according to the last paragraph?',
            options: [
              'A. Importing rare tropical flowers from coastal greenhouses.',
              'B. Spraying mild pesticides to protect young wildflower leaves.',
              'C. Selecting drought-hardy native plants and banning chemical pesticides.',
              'D. Deepening rooftop soil to at least two meters across all buildings.'
            ],
            answer: 'C',
            evidenceQuote: 'Shallow soil layers require hardy native species rather than thirsty ornamental imports, and chemical pesticides must be strictly banned if pollinators are to thrive.',
            paraphraseMap: 'hardy native species + chemical pesticides must be strictly banned -> drought-hardy native plants and banning chemical pesticides',
            distractors: 'A项与rather than thirsty ornamental imports相反；B项与strictly banned相反；D项两米深土层属无中生有。',
            analysis: '末段强调浅土层需要抗旱耐瘠薄的本土物种而非外来耗水观赏花卉，且必须严禁化学杀虫剂，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生态廊道与物种迁徙',
            source: '通过建立连续的屋顶生态廊道，城市规划者保障了传粉昆虫的安全迁徙。',
            reference: 'By setting up continuous rooftop ecological corridors, urban planners safeguard the safe migration of pollinators.',
            keyPoints: [
              { label: '设立生态廊道', patterns: ['ecological corridors', 'corridors'] },
              { label: '安全迁徙', patterns: ['safe migration', 'migrate safely'] }
            ]
          },
          {
            directionLabel: '汉译英 · 人与自然和谐共生',
            source: '城市建筑与野生自然完全可以和平共处，而不是互相争夺稀缺土地。',
            reference: 'Urban architecture and wild nature can coexist peacefully rather than compete for scarce land.',
            keyPoints: [
              { label: '和平共处', patterns: ['coexist peacefully', 'coexist'] },
              { label: '争夺稀缺土地', patterns: ['compete for scarce land', 'scarce'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 04: Reading D ====================
      {
        q_id: 'qb_en_hb_s02_04',
        sectionKey: 'reading_d',
        topicKey: 'social_media_literacy',
        title: 'Reading D · Algorithmic Echo Chambers and Deep Reading',
        stem_text: `阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。

Open a social video feed for three minutes, and a quiet negotiation begins behind the screen. Every pause, replay, or quick thumb-up teaches a recommendation algorithm what holds your attention longest—and usually, what keeps teenagers scrolling is not calm explanation, but sharp emotion and familiar opinions. Within days, a user interested in astronomy or debate may find their screen flooded with one-sided claims that confirm what they already suspect.

Psychologists call this self-reinforcing loop an "echo chamber." Because algorithmic feeds prioritize immediate engagement over balanced verification, ideas that challenge a reader's assumptions rarely surface. Worse still, constant exposure to thirty-second clips trains the brain to expect quick emotional peaks, quietly eroding the patience required for sustained, critical reading.

To measure how feed habits affect comprehension, educational researchers at a university in Nanjing recently compared 180 senior high students reading a complex essay on urban energy transition. Students who regularly consumed more than two hours of algorithm-curated short feeds daily struggled significantly when asked to identify counterarguments or check whether cited statistics supported the author's conclusion. In contrast, peers who maintained a habit of reading long-form print articles or verified science magazines spotted logical leaps twice as accurately.

Does that mean algorithms are inherently harmful to young minds? Researchers caution against simplistic blame. Algorithms excel at surfacing practical tutorials or connecting niche hobbyists; the genuine risk arises when passive scrolling replaces deliberate information selection. Just as nutritious eating requires looking beyond the sweetest snacks on a counter, digital literacy demands questioning why a post appeared in your feed before clicking "share."

Fortunately, reclaiming deep focus does not require abandoning modern devices altogether. Educators recommend two modest shifts: replacing autoplay feeds with subscribed, trustworthy publications, and reading at least one contrasting viewpoint before forming strong opinions on public issues. When young readers choose what to read rather than letting an invisible equation choose for them, screens become windows to wider truth instead of mirrors of narrow bias.

32. How do recommendation algorithms typically shape a teenager's social media feed?
A. By prioritizing verified academic articles over personal posts.
B. By feeding emotional and opinion-confirming clips that hold attention.
C. By limiting daily viewing time to thirty-second educational clips.
D. By hiding topics related to astronomy and school debates.

33. What did the Nanjing university study show about heavy short-feed users?
A. They finished reading the energy essay twice as fast as other peers.
B. They relied heavily on print magazines for statistical evidence.
C. They had greater difficulty spotting counterarguments and weak evidence.
D. They scored higher when memorizing headline keywords.

34. What does the underlined comparison with "sweetest snacks" in paragraph 4 suggest?
A. Teenagers should avoid reading food-related articles online.
B. Appealing recommended posts are not always intellectually nutritious.
C. Short videos provide necessary mental energy between classes.
D. Social platforms ought to ban entertainment content completely.

35. Which could be the best title for the passage?
A. Why Short Videos Will Replace Traditional Textbooks
B. Breaking Out of Echo Chambers to Reclaim Deep Reading
C. How Teenage Hobbies Drive Algorithmic Design
D. The Hidden Costs of Printing Science Magazines`,
        sentences: [
          {
            en: 'Within days, a user interested in astronomy or debate may find their screen flooded with one-sided claims that confirm what they already suspect.',
            zh: '短短几天内，一位原本对天文或辩论感兴趣的用户就会发现，屏幕被迎合自身既有预设的片面观点所淹没。',
            highlightWords: ['flooded', 'one-sided', 'confirm']
          },
          {
            en: 'Because algorithmic feeds prioritize immediate engagement over balanced verification, ideas that challenge a reader\'s assumptions rarely surface.',
            zh: '由于算法推荐把即时互动置于客观核实之上，能够挑战读者固有假设的观点极少浮出水面。',
            highlightWords: ['prioritize', 'verification', 'assumptions']
          },
          {
            en: 'Constant exposure to thirty-second clips trains the brain to expect quick emotional peaks, quietly eroding the patience required for sustained, critical reading.',
            zh: '长期沉浸于三十秒短视频会训练大脑期待快速的情绪刺激，悄然消磨深度审辨阅读所需的耐心。',
            highlightWords: ['eroding', 'sustained', 'critical']
          },
          {
            en: 'Just as nutritious eating requires looking beyond the sweetest snacks on a counter, digital literacy demands questioning why a post appeared in your feed before clicking share.',
            zh: '正如营养均衡的饮食不能只盯着柜台上最甜的零食，媒介素养也要求我们在点击转发前先追问一条帖子为何出现在自己的信息流中。',
            highlightWords: ['nutritious', 'literacy', 'questioning']
          },
          {
            en: 'When young readers choose what to read rather than letting an invisible equation choose for them, screens become windows to wider truth instead of mirrors of narrow bias.',
            zh: '当年轻读者主动选择阅读内容而非交由看不见的公式替自己决定时，屏幕便会成为通往更广阔真相的窗户，而非映照狭隘偏见的镜子。',
            highlightWords: ['equation', 'truth', 'bias']
          }
        ],
        vocabNetwork: [
          {
            word: 'confirm',
            phonetic: '/kənˈfɜːm/',
            textbookRef: '人教版必修一 Unit 2 P24',
            polysemyAndPos: 'v. 证实，确认；强化既定偏见或看法（confirmation bias 确认偏误）',
            wordFamily: 'confirm (v.) → confirmation (n. 证实，确认) → confirmed (adj. 根深蒂固的)',
            confusable: { pairs: 'confirm (证实，确认) vs conform (顺从，遵守规则)', mnemonic: 'con- + firm（稳固）= 拿证据把想法坐实稳固，即“证实”' },
            synonyms: 'verify, validate, reinforce',
            antonyms: 'disprove, contradict, refute',
            collocations: 'confirm existing suspicions / confirmation bias'
          },
          {
            word: 'verification',
            phonetic: '/ˌverɪfɪˈkeɪʃn/',
            textbookRef: '人教版选择性必修二 Unit 1 P8',
            polysemyAndPos: 'n. 核实，查证，验证',
            wordFamily: 'verify (v. 核实，查证) → verification (n.) → verifiable (adj. 可核实的)',
            confusable: { pairs: 'verify (查证真伪) vs clarify (解释澄清)', mnemonic: 'ver- 表“真实（very）”，核对是否真实即 verify' },
            synonyms: 'fact-checking, confirmation, validation',
            antonyms: 'assumption, guesswork, fabrication',
            collocations: 'balanced verification / verify facts before sharing'
          },
          {
            word: 'erode',
            phonetic: '/ɪˈrəʊd/',
            textbookRef: '人教版选择性必修三 Unit 3 P30',
            polysemyAndPos: 'v. 逐渐消磨，削弱（信心/耐心/信任）；侵蚀（土壤岩石）',
            wordFamily: 'erode (v.) → erosion (n. 侵蚀，削弱)',
            confusable: { pairs: 'erode (日积月累侵蚀削弱) vs explode (突然爆炸)', mnemonic: 'e- (向外) + rode (啃咬) = 像水一点点啃噬掉耐心或岩石' },
            synonyms: 'wear away, undermine, weaken',
            antonyms: 'strengthen, build up, reinforce',
            collocations: 'erode reading patience / soil erosion'
          },
          {
            word: 'sustained',
            phonetic: '/səˈsteɪnd/',
            textbookRef: '人教版选择性必修三 Unit 4 P42',
            polysemyAndPos: 'adj. 持久的，持续稳定的，不间断的',
            wordFamily: 'sustain (v. 维持，支撑) → sustained (adj.) → sustainable (adj. 可持续的)',
            confusable: { pairs: 'sustained (持续不断维持住的) vs strained (紧张吃力的)', mnemonic: 'sus- (在下面) + tain (托住) = 稳稳托住不掉链子，即持久稳定的' },
            synonyms: 'continuous, prolonged, steady',
            antonyms: 'brief, fleeting, interrupted',
            collocations: 'sustained critical reading / sustained attention'
          },
          {
            word: 'curate',
            phonetic: '/kjʊəˈreɪt/',
            textbookRef: '人教版选择性必修三 Unit 1 P6',
            polysemyAndPos: 'v. 精选编排（展览/信息流内容）；担任策展人',
            wordFamily: 'curate (v.) → curator (n. 馆长，策展人) → algorithm-curated (adj. 算法精选推送的)',
            confusable: { pairs: 'curate (精心挑选编排) vs cure (治愈，解决)', mnemonic: 'cur- 含“照看（care）”，博物馆细心挑选照看展品或推送内容' },
            synonyms: 'select, filter, organize',
            antonyms: 'scatter, dump',
            collocations: 'algorithm-curated feeds / curate an exhibition'
          },
          {
            word: 'inherently',
            phonetic: '/ɪnˈherəntli/',
            textbookRef: '人教版选择性必修四 Unit 1 P10',
            polysemyAndPos: 'adv. 内在地，天生地，本质上',
            wordFamily: 'inherent (adj. 固有的，内在的) → inherently (adv.)',
            confusable: { pairs: 'inherent (内在固有的) vs coherent (连贯条理清晰的)', mnemonic: 'in- (在里面) + her (粘连) = 天生黏在事物本质里面的' },
            synonyms: 'intrinsically, fundamentally, naturally',
            antonyms: 'externally, accidentally',
            collocations: 'inherently harmful / inherent risks'
          },
          {
            word: 'deliberate',
            phonetic: '/dɪˈlɪbərət/',
            textbookRef: '人教版选择性必修二 Unit 5 P56',
            polysemyAndPos: 'adj. 有意识的，审慎刻意的（熟词生义：作动词读 /dɪˈlɪbəreɪt/ 意为深思熟虑）',
            wordFamily: 'deliberate (adj./v.) → deliberately (adv. 有意识地，刻意地)',
            confusable: { pairs: 'deliberate (深思熟虑、有意识的) vs desperate (绝望拼命的)', mnemonic: 'de- + liber（天平称量）= 上秤仔细权衡过再行动，即审慎有意识的' },
            synonyms: 'intentional, conscious, purposeful',
            antonyms: 'passive, accidental, random',
            collocations: 'deliberate information selection / set aside time deliberately'
          },
          {
            word: 'literacy',
            phonetic: '/ˈlɪtərəsi/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'n. 读写能力；专业素养（media/digital literacy 媒介/数字素养）',
            wordFamily: 'literate (adj. 有读写能力的) → literacy (n.) → illiterate (adj. 文盲的)',
            confusable: { pairs: 'literacy (素养，识字能力) vs literature (文学作品)', mnemonic: 'liter- 表“文字”，看懂文字并辨别真伪的能力即 literacy' },
            synonyms: 'competence, awareness, proficiency',
            antonyms: 'ignorance, illiteracy',
            collocations: 'digital literacy / foster media literacy'
          },
          {
            word: 'bias',
            phonetic: '/ˈbaɪəs/',
            textbookRef: '人教版选择性必修四 Unit 2 P18',
            polysemyAndPos: 'n. 偏见，信息倾向性，成见；v. 使产生偏见',
            wordFamily: 'bias (n./v.) → biased (adj. 有偏见的) → unbiased (adj. 公正无偏的)',
            confusable: { pairs: 'bias (倾向性偏见) vs basis (基础，根据)', mnemonic: 'bias 像天平歪向一侧（斜线），即偏向、偏见' },
            synonyms: 'prejudice, partiality, one-sidedness',
            antonyms: 'objectivity, neutrality, fairness',
            collocations: 'mirrors of narrow bias / confirmation bias'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Students who regularly consumed more than two hours of algorithm-curated short feeds daily struggled significantly when asked to identify counterarguments or check whether cited statistics supported the author\'s conclusion.',
            zh: '每天习惯性刷两小时以上算法推荐短视频的学生，在被要求找出反方论点或核查所引数据是否支撑作者结论时，表现出了明显困难。',
            segments: [
              { text: 'Students', role: 'trunk', label: '主句主语' },
              { text: 'who regularly consumed more than two hours of algorithm-curated short feeds daily', role: 'modifier', label: 'who 引导限制性定语从句' },
              { text: 'struggled significantly', role: 'trunk', label: '主句谓语及状语' },
              { text: 'when asked to identify counterarguments or check whether cited statistics supported the author\'s conclusion.', role: 'modifier', label: '状语从句省略 + whether 宾语从句' }
            ],
            trunkSummary: 'Students struggled significantly',
            modifierSummary: 'who 定语从句精确限定受试群体，when asked... 为“连词+过去分词”时间状语从句省略。',
            gaokaoGrammarPoint: 'who 定语从句 + when asked 状语从句省略 + whether 引导宾语从句'
          },
          {
            id: 'syn_2',
            sentence: 'When young readers choose what to read rather than letting an invisible equation choose for them, screens become windows to wider truth instead of mirrors of narrow bias.',
            zh: '当年轻读者主动选择阅读内容而非交由看不见的公式替自己决定时，屏幕便会成为通往更广阔真相的窗户，而非映照狭隘偏见的镜子。',
            segments: [
              { text: 'When young readers choose what to read rather than letting an invisible equation choose for them,', role: 'modifier', label: 'when 引导时间/条件状语从句' },
              { text: 'screens become windows to wider truth', role: 'trunk', label: '主系表核心主干' },
              { text: 'instead of mirrors of narrow bias.', role: 'modifier', label: 'instead of 对比状语' }
            ],
            trunkSummary: 'screens become windows to wider truth',
            modifierSummary: 'what to read 作宾语，“窗户”与“镜子”双喻对照凸显阅读自主权的主旨。',
            gaokaoGrammarPoint: '特殊疑问词+不定式 what to read + rather than / instead of 双重对比表达'
          }
        ],
        questions: [
          {
            qNo: '32',
            score: 2.5,
            typeTag: '细节理解题',
            stem: 'How do recommendation algorithms typically shape a teenager\'s social media feed?',
            options: [
              'A. By prioritizing verified academic articles over personal posts.',
              'B. By feeding emotional and opinion-confirming clips that hold attention.',
              'C. By limiting daily viewing time to thirty-second educational clips.',
              'D. By hiding topics related to astronomy and school debates.'
            ],
            answer: 'B',
            evidenceQuote: 'what keeps teenagers scrolling is not calm explanation, but sharp emotion and familiar opinions. Within days, a user ... may find their screen flooded with one-sided claims that confirm what they already suspect.',
            paraphraseMap: 'sharp emotion and familiar opinions / confirm what they already suspect -> emotional and opinion-confirming clips',
            distractors: 'A项与prioritize immediate engagement over balanced verification相反；C项30秒指片段时长而非限看时长；D项歪曲原文例子。',
            analysis: '第一段指出算法为了留住注意力，会不断推送带有强烈情绪和迎合既有观点的片面内容，故选 B。'
          },
          {
            qNo: '33',
            score: 2.5,
            typeTag: '研究结论题',
            stem: 'What did the Nanjing university study show about heavy short-feed users?',
            options: [
              'A. They finished reading the energy essay twice as fast as other peers.',
              'B. They relied heavily on print magazines for statistical evidence.',
              'C. They had greater difficulty spotting counterarguments and weak evidence.',
              'D. They scored higher when memorizing headline keywords.'
            ],
            answer: 'C',
            evidenceQuote: 'Students who regularly consumed more than two hours of algorithm-curated short feeds daily struggled significantly when asked to identify counterarguments or check whether cited statistics supported the author\'s conclusion.',
            paraphraseMap: 'struggled significantly when asked to identify counterarguments or check whether cited statistics supported -> greater difficulty spotting counterarguments and weak evidence',
            distractors: 'A项twice as accurately指长文阅读组准确度高两倍而非短刷组速度快；B、D两项均为无中生有。',
            analysis: '第三段实验表明，每天重度浏览算法推荐短视频的学生在识别反方观点和核查数据论证漏洞方面明显吃力，故选 C。'
          },
          {
            qNo: '34',
            score: 2.5,
            typeTag: '修辞与推理题',
            stem: 'What does the comparison with "sweetest snacks" in paragraph 4 suggest?',
            options: [
              'A. Teenagers should avoid reading food-related articles online.',
              'B. Appealing recommended posts are not always intellectually nutritious.',
              'C. Short videos provide necessary mental energy between classes.',
              'D. Social platforms ought to ban entertainment content completely.'
            ],
            answer: 'B',
            evidenceQuote: 'Just as nutritious eating requires looking beyond the sweetest snacks on a counter, digital literacy demands questioning why a post appeared in your feed before clicking "share."',
            paraphraseMap: '以柜台里最甜的零食比喻极具诱惑力但营养单一的算法投喂内容，强调保持媒介判断力',
            distractors: 'A项字面误解；C项把甜零食误当必要能量；D项过于极端，原文反对 simplistic blame。',
            analysis: '第四段用“健康饮食不能只看最甜的零食”类比数字素养，暗示迎合喜好的热门推送虽然爽口，却未必有益于心智成长，需要主动甄别，故选 B。'
          },
          {
            qNo: '35',
            score: 2.5,
            typeTag: '文章主旨与标题题',
            stem: 'Which could be the best title for the passage?',
            options: [
              'A. Why Short Videos Will Replace Traditional Textbooks',
              'B. Breaking Out of Echo Chambers to Reclaim Deep Reading',
              'C. How Teenage Hobbies Drive Algorithmic Design',
              'D. The Hidden Costs of Printing Science Magazines'
            ],
            answer: 'B',
            evidenceQuote: 'echo chamber ... eroding the patience required for sustained, critical reading ... reclaiming deep focus ... When young readers choose what to read ... screens become windows to wider truth',
            paraphraseMap: '剖析算法回音室对深度阅读的削弱，并提出夺回深度专注与破圈策略 -> Breaking Out of Echo Chambers to Reclaim Deep Reading',
            distractors: 'A、C、D三项均偏离“警惕信息茧房、重拾深度阅读”的中心主旨。',
            analysis: '全文围绕“算法回音室如何侵蚀深度审辨阅读能力”及“青少年如何通过主动选读与对比视角打破茧房、夺回专注力”展开，B 项最贴切全面，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 媒介素养核心句',
            source: '在分心时代，我们需要有意识地核实信息并夺回深度专注力。',
            reference: 'In an age of distraction, we need to verify facts deliberately and reclaim deep focus.',
            keyPoints: [
              { label: '夺回深度专注力', patterns: ['reclaim deep focus', 'deep focus'] },
              { label: '核实信息', patterns: ['verify facts', 'verify'] }
            ]
          },
          {
            directionLabel: '汉译英 · 信息判断与转发原则',
            source: '在点击转发前先思考并提问，有助于我们避免陷入狭隘的信息偏见。',
            reference: 'Questioning before clicking share helps us avoid falling into narrow information bias.',
            keyPoints: [
              { label: '点击转发前先思考', patterns: ['question before clicking share', 'questioning before clicking share'] },
              { label: '信息偏见', patterns: ['bias'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 05: Seven-Choose-Five ====================
      {
        q_id: 'qb_en_hb_s02_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'career_lifelong_learning',
        title: '7选5 · How to Conduct Meaningful Informational Interviews',
        stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Choosing a college major or future career path often feels like guessing in the dark. Online job descriptions list formal duties, yet they rarely reveal what a typical Tuesday actually feels like for an architect, nurse, or museum conservator. ___36___ Unlike a job interview where you compete for a position, an informational interview is simply a brief, curious conversation with someone working in a field you wish to explore.

● Prepare Specific Questions Ahead of Time
Before reaching out to an alumnus or community professional, research their recent projects or published work. ___37___ Instead of asking, "What do you do every day?" try specific prompts such as, "What part of your training surprised you most during your first year?" Thoughtful questions show respect for the speaker's calendar and invite vivid, honest stories.

● Keep the Ask Modest and Flexible
Busy professionals are far more willing to say yes when the request feels manageable. Politely ask for just fifteen to twenty minutes over coffee, by phone, or via video call, and offer two or three time windows. ___38___ Making that boundary clear removes pressure and increases your chances of receiving a warm reply.

● Listen More Than You Speak
During the chat, treat curiosity as your compass. Take brief notes on key terms or book recommendations, and ask follow-up questions when the speaker's eyes light up about a favorite project. ___39___ You might uncover unexpected interdisciplinary roles that combine art with data or engineering with public service.

● Follow Up Within Twenty-Four Hours
The real value of career exploration grows after the call ends. ___40___ Mention one insight from the conversation that shifted your thinking or a resource you plan to explore next. Maintaining genuine, unhurried gratitude turns a one-time chat into a lasting bridge for lifelong learning.

A. Emphasize in your message that you are seeking perspective, not asking for a job.
B. One practical way to close that information gap is an informational interview.
C. Send a concise thank-you note that highlights a specific takeaway you appreciated.
D. Never ask professionals about challenges they faced early in their careers.
E. This background reading prevents you from wasting precious minutes on facts easily found online.
F. Resist the urge to steer the conversation back to your own exam scores.
G. Wait at least three weeks before writing back so you appear independent.`,
        optionsPool: [
          'A. Emphasize in your message that you are seeking perspective, not asking for a job.',
          'B. One practical way to close that information gap is an informational interview.',
          'C. Send a concise thank-you note that highlights a specific takeaway you appreciated.',
          'D. Never ask professionals about challenges they faced early in their careers.',
          'E. This background reading prevents you from wasting precious minutes on facts easily found online.',
          'F. Resist the urge to steer the conversation back to your own exam scores.',
          'G. Wait at least three weeks before writing back so you appear independent.'
        ],
        sentences: [
          {
            en: 'Online job descriptions list formal duties, yet they rarely reveal what a typical Tuesday actually feels like for an architect, nurse, or museum conservator.',
            zh: '网上的岗位介绍罗列着正式职责，却很少揭示建筑师、护士或博物馆修复师在普通星期二的真实工作感受。',
            highlightWords: ['formal', 'reveal', 'conservator']
          },
          {
            en: 'An informational interview is simply a brief, curious conversation with someone working in a field you wish to explore.',
            zh: '信息访谈本质上只是一场简短而充满好奇心的交流，对象正是你希望探索领域中的从业者。',
            highlightWords: ['brief', 'curious', 'explore']
          },
          {
            en: 'Thoughtful questions show respect for the speaker\'s calendar and invite vivid, honest stories.',
            zh: '经过深思熟虑的问题体现出对受访者日程的尊重，也能引出鲜活而坦诚的行业故事。',
            highlightWords: ['thoughtful', 'respect', 'vivid']
          },
          {
            en: 'You might uncover unexpected interdisciplinary roles that combine art with data or engineering with public service.',
            zh: '你甚至可能发现意想不到的跨学科岗位，例如将艺术与数据结合，或将工程与公共服务融为一体。',
            highlightWords: ['uncover', 'interdisciplinary', 'combine']
          },
          {
            en: 'Maintaining genuine, unhurried gratitude turns a one-time chat into a lasting bridge for lifelong learning.',
            zh: '保持真诚而不急功近利的感恩之心，能把一次性的交谈转化为终身学习的持久桥梁。',
            highlightWords: ['genuine', 'gratitude', 'lifelong']
          }
        ],
        vocabNetwork: [
          {
            word: 'conservator',
            phonetic: '/kənˈsɜːvətə(r)/',
            textbookRef: '人教版必修二 Unit 1 P8',
            polysemyAndPos: 'n. 文物保护修复专家，博物馆管理员',
            wordFamily: 'conserve (v. 保护) → conservation (n. 保护) → conservator (n.)',
            confusable: { pairs: 'conservator (专业文物保护师) vs conservative (保守的)', mnemonic: '后缀 -or 表“做保护工作的人”，后缀 -ive 表形容词“守旧的”' },
            synonyms: 'restorer, curator, preservationist',
            antonyms: 'destroyer',
            collocations: 'museum conservator / art conservation'
          },
          {
            word: 'alumnus',
            phonetic: '/əˈlʌmnəs/',
            textbookRef: '人教版选择性必修四 Unit 5 P54',
            polysemyAndPos: 'n. 校友，毕业生（复数 alumni）',
            wordFamily: 'alumnus (n. 男校友/单数) → alumna (n. 女校友) → alumni (pl. 校友们)',
            confusable: { pairs: 'alumnus (毕业校友) vs amateur (业余爱好者)', mnemonic: 'alumn- 来自“学校滋养培育出的人”，即校友' },
            synonyms: 'graduate, former student',
            antonyms: 'freshman, newcomer',
            collocations: 'reach out to an alumnus / alumni network'
          },
          {
            word: 'prompt',
            phonetic: '/prɒmpt/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'n. 启发提示语，提问引子；adj. 迅速及时的；v. 促使',
            wordFamily: 'prompt (n./adj./v.) → promptly (adv. 迅速地，准时地)',
            confusable: { pairs: 'prompt (提示语；及时的) vs promote (促进，晋升)', mnemonic: 'prompt 简短有力，给一句精准提示就能立刻反应' },
            synonyms: 'cue, question, timely',
            antonyms: 'delayed, hesitant',
            collocations: 'specific prompts / prompt reply'
          },
          {
            word: 'manageable',
            phonetic: '/ˈmænɪdʒəbl/',
            textbookRef: '人教版选择性必修二 Unit 2 P16',
            polysemyAndPos: 'adj. 易于安排控制的，适度可承受的',
            wordFamily: 'manage (v. 管理，设法做到) → manageable (adj.) → management (n.)',
            confusable: { pairs: 'manageable (可控可负担的) vs imaginable (可想象的)', mnemonic: 'manage（搞定）+ able（能够）= 对方轻松能搞定腾出时间' },
            synonyms: 'reasonable, modest, feasible',
            antonyms: 'overwhelming, impossible, excessive',
            collocations: 'feel manageable / break tasks into manageable steps'
          },
          {
            word: 'boundary',
            phonetic: '/ˈbaʊndri/',
            textbookRef: '人教版选择性必修三 Unit 1 P10',
            polysemyAndPos: 'n. 边界，分界线，分寸界限',
            wordFamily: 'bound (v. 限制；n. 界限) → boundary (n.)',
            confusable: { pairs: 'boundary (清楚的边界线) vs burden (沉重负担)', mnemonic: 'bound + ary = 划定清清楚楚的边界区域' },
            synonyms: 'limit, border, line',
            antonyms: 'center, infinity',
            collocations: 'make that boundary clear / push back boundaries'
          },
          {
            word: 'interdisciplinary',
            phonetic: '/ˌɪntəˈdɪsəplɪnəri/',
            textbookRef: '人教版选择性必修四 Unit 5 P52',
            polysemyAndPos: 'adj. 跨学科的，多学科交叉的',
            wordFamily: 'discipline (n. 学科，纪律) → interdisciplinary (adj.)',
            confusable: { pairs: 'discipline (学科；自律) vs certificate (证书)', mnemonic: 'inter- (之间) + discipline (学科) = 跨越不同学科之间的合作' },
            synonyms: 'cross-disciplinary, integrated',
            antonyms: 'single-subject, specialized',
            collocations: 'interdisciplinary roles / interdisciplinary teamwork'
          },
          {
            word: 'concise',
            phonetic: '/kənˈsaɪs/',
            textbookRef: '人教版选择性必修四 Unit 4 P42',
            polysemyAndPos: 'adj. 简明扼要的，精炼清晰的',
            wordFamily: 'concise (adj.) → concisely (adv. 简明地) → conciseness (n.)',
            confusable: { pairs: 'concise (言简意赅的) vs precise (精确无误的)', mnemonic: 'con- + cise (切) = 把废话全都切掉，只留精华，即简明' },
            synonyms: 'brief, succinct, compact',
            antonyms: 'wordy, lengthy, rambling',
            collocations: 'a concise thank-you note / concise summary'
          },
          {
            word: 'takeaway',
            phonetic: '/ˈteɪkəweɪ/',
            textbookRef: '人教版选择性必修二 Unit 3 P30',
            polysemyAndPos: 'n. 核心收获，关键启示（熟词生义：除“外卖”外，高考常指从讲座或交谈中带走的心得收获）',
            wordFamily: 'take away (带走收获) → takeaway (n.)',
            confusable: { pairs: 'key takeaway (核心收获) vs giveaway (赠品，泄密)', mnemonic: '聊完能“带走（take away）”放进脑子里的金句启示就是 takeaway' },
            synonyms: 'insight, lesson, key point',
            antonyms: 'trivia, filler',
            collocations: 'highlight a specific takeaway / main takeaways'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Unlike a job interview where you compete for a position, an informational interview is simply a brief, curious conversation with someone working in a field you wish to explore.',
            zh: '与争夺岗位的求职面试不同，信息访谈本质上只是与你希望探索领域里的从业者进行的一场简短而充满好奇心的交谈。',
            segments: [
              { text: 'Unlike a job interview where you compete for a position,', role: 'modifier', label: 'unlike 介短 + where 定语从句作对比状语' },
              { text: 'an informational interview is simply a brief, curious conversation', role: 'trunk', label: '主系表核心主干' },
              { text: 'with someone working in a field you wish to explore.', role: 'modifier', label: '现在分词短语与省略关系词定从多层修饰' }
            ],
            trunkSummary: 'an informational interview is a brief, curious conversation',
            modifierSummary: '句首对比清晰界定概念，句尾用 working... 和省略 that 的定从多层精确定位访谈对象。',
            gaokaoGrammarPoint: 'where 引导定语从句修饰抽象地点/场景 interview + 多重后置定语'
          },
          {
            id: 'syn_2',
            sentence: 'Maintaining genuine, unhurried gratitude turns a one-time chat into a lasting bridge for lifelong learning.',
            zh: '保持真诚而不急功近利的感恩之心，能把一次性的交谈转化为终身学习的持久桥梁。',
            segments: [
              { text: 'Maintaining genuine, unhurried gratitude', role: 'trunk', label: '动名词短语作主语' },
              { text: 'turns a one-time chat into a lasting bridge', role: 'trunk', label: '谓语与宾语及补足转化结果' },
              { text: 'for lifelong learning.', role: 'modifier', label: '介词短语作后置定语' }
            ],
            trunkSummary: 'Maintaining gratitude turns a one-time chat into a lasting bridge',
            modifierSummary: '动名词短语简洁作主语，turn A into B 点明人际联结对终身成长的长远价值。',
            gaokaoGrammarPoint: '动名词作主语（单数谓语 turns）+ turn... into... 固定结构'
          }
        ],
        questions: [
          {
            qNo: '36',
            score: 2.5,
            typeTag: '七选五·概念引入句',
            stem: 'Gap 36',
            answer: 'B',
            evidenceQuote: 'rarely reveal what a typical Tuesday actually feels like ... ___36___ Unlike a job interview ... an informational interview is simply a brief, curious conversation',
            paraphraseMap: 'B项 an informational interview 与下句定义句形成原词复现，并承接前句“网上的简介不足以了解真实工作状态”的信息缺口。',
            distractors: 'A项讲请求边界，属于第三段；E项讲背景调研，属于第二段。',
            analysis: '前句指出网上岗位描述存在真实信息缺口，B项提出解决该信息缺口的方法就是“信息访谈（informational interview）”，自然引出后句对这一概念的具体解释，故选 B。'
          },
          {
            qNo: '37',
            score: 2.5,
            typeTag: '七选五·因果衔接句',
            stem: 'Gap 37',
            answer: 'E',
            evidenceQuote: 'research their recent projects or published work. ___37___ Instead of asking, "What do you do every day?" try specific prompts...',
            paraphraseMap: 'research their recent projects 与 E 项 This background reading 构成精准指代关系。',
            distractors: 'D项“从不问职业早期挑战”与后文示范提问“第一年最惊讶的培训”自相矛盾。',
            analysis: '前句建议提前调研对方的项目和成果，E项以 This background reading 回指该调研准备，说明这样做能避免把宝贵时间浪费在网上随手可查的基础信息上，衔接流畅，故选 E。'
          },
          {
            qNo: '38',
            score: 2.5,
            typeTag: '七选五·逻辑呼应句',
            stem: 'Gap 38',
            answer: 'A',
            evidenceQuote: 'Politely ask for just fifteen to twenty minutes ... ___38___ Making that boundary clear removes pressure and increases your chances of receiving a warm reply.',
            paraphraseMap: 'that boundary 指代 A 项中“表明自己只为交流视角而非直接求职”的清楚界线。',
            distractors: 'F项针对交谈过程中的倾听态度，应在下一段而非邀请发信阶段。',
            analysis: '下句提到“把那条界限（that boundary）说清楚能减轻对方压力”，A项明确指出“在消息中强调自己只是寻求视角参考，而非开口索要工作”，正好充当 that boundary 的先行指代内容，故选 A。'
          },
          {
            qNo: '39',
            score: 2.5,
            typeTag: '七选五·段落主旨承接',
            stem: 'Gap 39',
            answer: 'F',
            evidenceQuote: 'Listen More Than You Speak ... Take brief notes ... ask follow-up questions ... ___39___ You might uncover unexpected interdisciplinary roles',
            paraphraseMap: '围绕“多听少说（Listen More Than You Speak）”，F项提醒克制把话题扯回自己考试分数的冲动。',
            distractors: 'C项与G项均属于最后一段“事后致谢跟进”。',
            analysis: '本段小标题为“多听少说”，F项顺接前文倾听和追问的要求，提示不要急着把话题拉回自己成绩，才能专心挖掘对方分享的跨学科岗位信息，故选 F。'
          },
          {
            qNo: '40',
            score: 2.5,
            typeTag: '七选五·动作建议句',
            stem: 'Gap 40',
            answer: 'C',
            evidenceQuote: 'Follow Up Within Twenty-Four Hours ... ___40___ Mention one insight from the conversation that shifted your thinking',
            paraphraseMap: 'C项 Send a concise thank-you note 承接小标题“24小时内跟进”，且 specific takeaway 呼应下句 Mention one insight。',
            distractors: 'G项“等至少三周再回信”与小标题 Within Twenty-Four Hours 直接矛盾。',
            analysis: '本段围绕访谈结束后24小时内的跟进展开，C项给出具体动作“发一封简明致谢信，点出一项令你受益的具体收获”，并由下句进一步展开说明写法，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生涯探索与实践结合',
            source: '开展信息访谈有助于高中生把课堂理论与真实职业实践联系起来。',
            reference: 'Conducting informational interviews helps high school students bridge classroom theory with hands-on workplace practice.',
            keyPoints: [
              { label: '理论与实践结合', patterns: ['bridge', 'theory', 'practice'] },
              { label: '开展信息访谈', patterns: ['conducting informational interviews'] }
            ]
          },
          {
            directionLabel: '汉译英 · 终身学习主旨表达',
            source: '在快速变化的世界里保持终身好奇心，能不断拓宽我们的认知视野。',
            reference: 'Cultivating lifelong curiosity in a fast-changing world continuously broadens our horizons.',
            keyPoints: [
              { label: '终身好奇心', patterns: ['lifelong curiosity'] },
              { label: '拓宽视野', patterns: ['broadens our horizons', 'broaden'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 06: Cloze ====================
      {
        q_id: 'qb_en_hb_s02_06',
        sectionKey: 'cloze',
        topicKey: 'charity_community',
        title: '完形填空 · Winter Soup Kitchen Run by Senior Volunteers',
        stem_text: `阅读下面短文，从每题所给的A、B、C、D四个选项中选出可以填入空白处的最佳选项。

January winds blew icy rain across Maple Street as I stepped inside St. Jude's community hall for the first time. At seventeen, I had signed up to earn required community-service credits, expecting to ___41___ a quiet morning wiping folding tables. Instead, the warm scent of ginger, carrots, and simmering soup greeted me before my coat was even ___42___.

Behind a row of gleaming steel pots stood four silver-haired volunteers moving with effortless ___43___. Leading them was Aunt Mei, a retired school cook whose cheerful voice instantly cut through the morning chill. "Grab an apron, kid!" she called out, handing me a wooden ladle. "Our early guests have been waiting in the cold."

Within minutes, neighbors began stepping in—elderly retirees on fixed pensions, night-shift street cleaners finishing work, and young delivery riders seeking a ___44___ from the freezing drizzle. What struck me most was not how quickly the bowls emptied, but how gently the volunteers ___45___ every person who walked through the doorway. Nobody was rushed along a line like a number; Aunt Mei remembered who preferred less salt and who liked an extra slice of steamed bread.

Halfway through the rush, an elderly man in a worn wool coat hesitated near the entrance, clutching an empty plastic box. Sensing his ___46___, Uncle Lin quietly stepped out from behind the counter and pulled out a chair near the heater. "Come warm your hands first," he murmured, pouring a steaming mug of hot barley tea. Only after the man's shoulders ___47___ did Lin gently ask if he was taking lunch home for someone else. Nodding softly, the man explained his wife had recently caught a cold. Without a second thought, Uncle Lin packed two extra containers and slipped a handwritten wellness card inside the bag.

Watching that quiet exchange, my original motive—merely ___48___ a graduation form—suddenly felt terribly small. When the noon crowd thinned, Aunt Mei sat beside me peeling potatoes for tomorrow's broth. She told me she had started the kitchen twelve winters ago after breaking her ankle and experiencing firsthand how lonely a freezing apartment could feel without ___49___. "A bowl of soup warms the stomach," she smiled, "but being called by your name warms the ___50___."

By two o'clock, my arms ached from stirring heavy pots, yet my heart felt remarkably ___51___. Before leaving, I asked Aunt Mei if she needed regular weekend help once my school hours were ___52___. Her eyes crinkled with delight as she wrote my name onto the February chalkboard schedule.

Walking home through the lighter mist, I passed the street cleaner I had served earlier, who gave me a warm ___53___ across the crosswalk. True charity, I realized, is never about looking down from above to hand out leftovers; it is about standing shoulder to shoulder so no neighbor faces winter ___54___. That evening, I circled every Saturday on my desk calendar—eager not to count hours, but to keep ___55___ warmth where it mattered most.

41. A. waste        B. spend       C. cancel       D. dread
42. A. buttoned     B. dried       C. folded       D. hung
43. A. panic        B. hesitation  C. rhythm       D. doubt
44. A. shelter      B. route       C. signal       D. lesson
45. A. judged       B. questioned  C. greeted      D. ignored
46. A. pride        B. excitement  C. unease       D. relief
47. A. tightened    B. relaxed     C. trembled     D. stiffened
48. A. signing off  B. tearing up  C. throwing out D. checking off
49. A. competition  B. company     C. luggage      D. permission
50. A. spirit       B. wallet      C. pavement     D. weather
51. A. heavy        B. anxious     C. light        D. empty
52. A. extended     B. completed   C. delayed      D. questioned
53. A. lecture      B. wave        C. warning      D. bill
54. A. proudly      B. early       C. alone        D. indoors
55. A. hiding       B. measuring   C. borrowing    D. passing on`,
        sentences: [
          {
            en: 'What struck me most was not how quickly the bowls emptied, but how gently the volunteers greeted every person who walked through the doorway.',
            zh: '最触动我的不是汤碗见底的速度，而是志愿者们迎接每一位推门而入的街坊时那份温柔的体贴。',
            highlightWords: ['struck', 'gently', 'greeted']
          },
          {
            en: 'Nobody was rushed along a line like a number; Aunt Mei remembered who preferred less salt and who liked an extra slice of steamed bread.',
            zh: '没有人像流水线上的编号一样被催促；梅姨记得谁口味偏淡，谁喜欢多拿一块蒸馍。',
            highlightWords: ['rushed', 'preferred', 'extra']
          },
          {
            en: 'Without a second thought, Uncle Lin packed two extra containers and slipped a handwritten wellness card inside the bag.',
            zh: '林伯伯毫不犹豫地多打包了两份餐盒，还往袋子里悄悄塞进一张手写问候卡。',
            highlightWords: ['containers', 'slipped', 'handwritten']
          },
          {
            en: 'Watching that quiet exchange, my original motive—merely checking off a graduation form—suddenly felt terribly small.',
            zh: '看着那幕静谧的交流，我最初仅仅为了在毕业志愿表上打钩凑时长的念头，瞬间显得格外渺小。',
            highlightWords: ['exchange', 'motive', 'checking off']
          },
          {
            en: 'True charity is never about looking down from above to hand out leftovers; it is about standing shoulder to shoulder so no neighbor faces winter alone.',
            zh: '真正的公益从来不是居高临下地施舍余粮，而是并肩而立，不让任何一位邻里独自面对寒冬。',
            highlightWords: ['charity', 'shoulder to shoulder', 'neighbor']
          }
        ],
        vocabNetwork: [
          {
            word: 'simmer',
            phonetic: '/ˈsɪmə(r)/',
            textbookRef: '人教版选择性必修二 Unit 3 P28',
            polysemyAndPos: 'v. 慢炖，微沸；酝酿（情绪）',
            wordFamily: 'simmer (v.) → simmering (adj. 慢火炖煮的)',
            confusable: { pairs: 'simmer (慢火炖煮) vs shiver (冷得发抖)', mnemonic: 'simmer 开头 s + im 像锅盖下慢慢冒热气慢炖；shiver 是寒风吹得发抖' },
            synonyms: 'stew, boil gently, bubble',
            antonyms: 'freeze, chill',
            collocations: 'simmering soup / simmer over low heat'
          },
          {
            word: 'pension',
            phonetic: '/ˈpenʃn/',
            textbookRef: '人教版选择性必修四 Unit 2 P18',
            polysemyAndPos: 'n. 养老金，退休金，抚恤金',
            wordFamily: 'pension (n.) → pensioner (n. 领养老金的老人)',
            confusable: { pairs: 'pension (退休养老金) vs passion (热情)', mnemonic: 'pens- 表“称量支付（spend 同源）”，退休后按月发放的钱即 pension' },
            synonyms: 'retirement allowance, annuity',
            antonyms: 'debt, penalty',
            collocations: 'on fixed pensions / collect a state pension'
          },
          {
            word: 'shelter',
            phonetic: '/ˈʃeltə(r)/',
            textbookRef: '人教版必修一 Unit 4 P50',
            polysemyAndPos: 'n. 庇护所，避风处，遮蔽；v. 保护，躲避风雨',
            wordFamily: 'shelter (n./v.) → sheltered (adj. 受保护的)',
            confusable: { pairs: 'shelter (遮风避雨之所) vs shatter (碎裂)', mnemonic: 'she + l + ter 像支起的小屋檐，挡住冰雨' },
            synonyms: 'refuge, haven, protection',
            antonyms: 'exposure, danger',
            collocations: 'seek a shelter from drizzle / emergency shelter'
          },
          {
            word: 'unease',
            phonetic: '/ʌnˈiːz/',
            textbookRef: '人教版选择性必修一 Unit 4 P42',
            polysemyAndPos: 'n. 局促不安，拘谨，担忧',
            wordFamily: 'ease (n. 自在，安逸) → uneasy (adj. 不安的) → unease (n.)',
            confusable: { pairs: 'unease (拘谨局促感) vs disease (疾病)', mnemonic: 'un- (不) + ease (自在) = 站在门口放不开的不自在感' },
            synonyms: 'awkwardness, discomfort, hesitation',
            antonyms: 'ease, comfort, confidence',
            collocations: 'sense one’s unease / calm public unease'
          },
          {
            word: 'murmur',
            phonetic: '/ˈmɜːmə(r)/',
            textbookRef: '人教版选择性必修四 Unit 4 P40',
            polysemyAndPos: 'v. 轻声低语，喃喃安抚；n. 低语声',
            wordFamily: 'murmur (v./n.)',
            confusable: { pairs: 'murmur (轻柔低声说) vs mutter (不满咕哝抱怨)', mnemonic: '两个 mur 像轻轻柔柔、不带火气地贴耳低语安抚' },
            synonyms: 'whisper, speak softly',
            antonyms: 'shout, yell, roar',
            collocations: 'murmur gently / a quiet murmur of gratitude'
          },
          {
            word: 'motive',
            phonetic: '/ˈməʊtɪv/',
            textbookRef: '人教版选择性必修三 Unit 2 P16',
            polysemyAndPos: 'n. 动机，初衷，出发点；adj. 推动的',
            wordFamily: 'motive (n.) → motivate (v. 激励) → motivation (n. 动力)',
            confusable: { pairs: 'motive (做某事的内在初衷) vs emotion (情绪情感)', mnemonic: 'mot- 表“移动（move）”，推动你去做这件事的最初念头即 motive' },
            synonyms: 'intention, purpose, reason',
            antonyms: 'consequence, result',
            collocations: 'original motive / selfless motive'
          },
          {
            word: 'company',
            phonetic: '/ˈkʌmpəni/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'n. 陪伴，做伴（熟词生义：除“公司”外，常考“陪伴”含义，如 keep sb company）',
            wordFamily: 'company (n.) → companion (n. 同伴) → accompany (v. 陪伴)',
            confusable: { pairs: 'company (陪伴；公司) vs campaign (社会运动，战役)', mnemonic: 'com- (一起) + pan (面包) = 坐在一起分面包陪伴彼此' },
            synonyms: 'companionship, fellowship, presence',
            antonyms: 'solitude, loneliness, isolation',
            collocations: 'without company / keep elderly neighbors company'
          },
          {
            word: 'crinkle',
            phonetic: '/ˈkrɪŋkl/',
            textbookRef: '人教版选择性必修一 Unit 4 P40',
            polysemyAndPos: 'v. （眼角因笑意）起细纹，微微起皱；n. 皱纹',
            wordFamily: 'crinkle (v./n.) → crinkled (adj.)',
            confusable: { pairs: 'crinkle (笑得眼角挤出纹) vs twinkle (眼睛闪烁发光)', mnemonic: 'crinkle 像眼角弯起小折纹；twinkle 像星星闪亮' },
            synonyms: 'wrinkle, crease, soften',
            antonyms: 'flatten, smooth',
            collocations: 'eyes crinkled with delight / crinkle into a smile'
          },
          {
            word: 'community',
            phonetic: '/kəˈmjuːnəti/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'n. 社区，街区共同体，群体',
            wordFamily: 'common (adj. 共同的) → community (n.) → communal (adj. 公共的，社区共享的)',
            confusable: { pairs: 'community (社区群体) vs communication (沟通交流)', mnemonic: '同根于 commun-（共同），住在一起互帮互助的群体即 community' },
            synonyms: 'neighborhood, fellowship, society',
            antonyms: 'isolation',
            collocations: 'community hall / a close-knit community'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'What struck me most was not how quickly the bowls emptied, but how gently the volunteers greeted every person who walked through the doorway.',
            zh: '最触动我的不是汤碗见底的速度，而是志愿者们迎接每一位推门而入的街坊时那份温柔的体贴。',
            segments: [
              { text: 'What struck me most', role: 'trunk', label: 'what 引导主语从句' },
              { text: 'was not how quickly the bowls emptied, but how gently the volunteers greeted every person', role: 'trunk', label: 'not...but... 连接两个 how 引导表语从句' },
              { text: 'who walked through the doorway.', role: 'modifier', label: 'who 引导定语从句修饰 person' }
            ],
            trunkSummary: 'What struck me most was not how bowls emptied, but how volunteers greeted every person',
            modifierSummary: 'who 定语从句限定来访街坊，how 感叹句式作表语从句极富感染力。',
            gaokaoGrammarPoint: 'what 主语从句 + not...but... 引导双表语从句 + who 定语从句'
          },
          {
            id: 'syn_2',
            sentence: 'Only after the man\'s shoulders relaxed did Lin gently ask if he was taking lunch home for someone else.',
            zh: '直到老人紧绷的肩膀放松下来，林伯伯才轻声询问他是不是还想帮家里人带一份午饭回去。',
            segments: [
              { text: 'Only after the man\'s shoulders relaxed', role: 'modifier', label: 'Only + 时间状语从句前置' },
              { text: 'did Lin gently ask', role: 'trunk', label: '部分倒装主干（助动词 did 提前）' },
              { text: 'if he was taking lunch home for someone else.', role: 'modifier', label: 'if 引导宾语从句' }
            ],
            trunkSummary: 'Lin gently asked if he was taking lunch home',
            modifierSummary: 'Only 修饰状语从句置于句首触发主句部分倒装，突出林伯伯耐心等待对方安心后再开口的细心。',
            gaokaoGrammarPoint: 'Only + 状语从句置于句首引起主句部分倒装（did + 主语 + 动词原形）'
          }
        ],
        questions: [
          { qNo: '41', score: 1, typeTag: '完形·动词辨析', stem: '41', options: ['A. waste', 'B. spend', 'C. cancel', 'D. dread'], answer: 'B', evidenceQuote: 'signed up to earn required community-service credits, expecting to ___ a quiet morning wiping folding tables', paraphraseMap: '原本以为只是打发/度过（spend）一个安静上午擦擦桌子来凑学分', distractors: 'waste 浪费、cancel 取消、dread 畏惧均不符合“以为轻松混个学分”的预期。', analysis: 'spend time doing sth 表示“花费时间做某事”，作者原以为只需平静擦桌子混完一上午社区服务时长，故选 B。' },
          { qNo: '42', score: 1, typeTag: '完形·生活场景动词', stem: '42', options: ['A. buttoned', 'B. dried', 'C. folded', 'D. hung'], answer: 'D', evidenceQuote: 'stepped inside St. Jude\'s community hall ... before my coat was even ___', paraphraseMap: '刚踏进屋子连大衣都还没挂好（hung），饭菜香气就扑面而来', distractors: '进室内是脱下并挂好（hang）外套，而非 buttoned 扣扣子、dried 烘干或 folded 叠起。', analysis: '进屋通常先脱大衣挂在衣架上，before my coat was even hung 生动写出刚进门瞬间就被暖香包围，故选 D。' },
          { qNo: '43', score: 1, typeTag: '完形·名词与画面搭配', stem: '43', options: ['A. panic', 'B. hesitation', 'C. rhythm', 'D. doubt'], answer: 'C', evidenceQuote: 'moving with effortless ___', paraphraseMap: '几位白发志愿者配合默契、动作行云流水般富有节奏（effortless rhythm）', distractors: 'panic 惊慌、hesitation 犹豫、doubt 怀疑均为负面状态，与下文热情利落场面不符。', analysis: 'with effortless rhythm 意为“带着毫不费力的从容节奏”，精准描绘老人们长年搭档分餐的熟练默契，故选 C。' },
          { qNo: '44', score: 1, typeTag: '完形·名词词义辨析', stem: '44', options: ['A. shelter', 'B. route', 'C. signal', 'D. lesson'], answer: 'A', evidenceQuote: 'seeking a ___ from the freezing drizzle', paraphraseMap: '在冰冷毛毛雨中寻找一处避风取暖之地（shelter）', distractors: 'route 路线、signal 信号、lesson 教训均不能和 from the freezing drizzle 合理搭配。', analysis: 'seek a shelter from... 意为“寻找避雨/避寒处”，呼应首句 icy rain 和 freezing drizzle，故选 A。' },
          { qNo: '45', score: 1, typeTag: '完形·核心动词', stem: '45', options: ['A. judged', 'B. questioned', 'C. greeted', 'D. ignored'], answer: 'C', evidenceQuote: 'how gently the volunteers ___ every person who walked through the doorway', paraphraseMap: '志愿者温柔迎候（greeted）每一位推门进来的人', distractors: 'judged 评判、questioned 盘问、ignored 忽视均与热情体贴的主旨相悖。', analysis: '前文是进门（walked through the doorway），后面讲述梅姨记得每个人的口味细节，可见 volunteers greeted every person 最贴切，故选 C。' },
          { qNo: '46', score: 1, typeTag: '完形·情感名词', stem: '46', options: ['A. pride', 'B. excitement', 'C. unease', 'D. relief'], answer: 'C', evidenceQuote: 'hesitated near the entrance, clutching an empty plastic box. Sensing his ___', paraphraseMap: '老人在门口犹豫踌躇、攥着空饭盒，体现内心的局促不安（unease）', distractors: 'pride 骄傲、excitement 兴奋、relief 宽慰均与 hesitated（犹豫局促）相反。', analysis: '老人站在门边踟蹰不前，林伯伯察觉到了他的拘谨不安（unease），才主动出来邀他先烤火喝茶，故选 C。' },
          { qNo: '47', score: 1, typeTag: '完形·动作神态对比', stem: '47', options: ['A. tightened', 'B. relaxed', 'C. trembled', 'D. stiffened'], answer: 'B', evidenceQuote: 'Only after the man\'s shoulders ___ did Lin gently ask', paraphraseMap: '喝了热大麦茶暖手后，老人原本紧绷的肩膀终于放松（relaxed）下来，林伯伯才轻声开口询问', distractors: 'tightened 紧绷、trembled 颤抖、stiffened 僵硬均是紧张状态，与温情安抚的效果相反。', analysis: '暖和的大麦茶驱散了寒意与尴尬，老人肩膀舒缓放松（relaxed）后林伯伯才照顾对方自尊轻声询问，故选 B。' },
          { qNo: '48', score: 1, typeTag: '完形·动词短语辨析', stem: '48', options: ['A. signing off', 'B. tearing up', 'C. throwing out', 'D. checking off'], answer: 'D', evidenceQuote: 'my original motive—merely ___ a graduation form—suddenly felt terribly small', paraphraseMap: '起初只是为了应付毕业学分清单打卡（checking off a graduation form）', distractors: 'signing off 结束签退、tearing up 撕毁、throwing out 扔掉均不符合凑学分完成表格的本意。', analysis: 'check off 意为“在清单或表格项目上打钩完成”，呼应首段 earn required community-service credits，故选 D。' },
          { qNo: '49', score: 1, typeTag: '完形·熟词生义名词', stem: '49', options: ['A. competition', 'B. company', 'C. luggage', 'D. permission'], answer: 'B', evidenceQuote: 'how lonely a freezing apartment could feel without ___', paraphraseMap: '摔伤脚踝独居时深切体会到没有陪伴（company）的冰冷孤单', distractors: 'competition 竞争、luggage 行李、permission 允许均与 lonely（孤独）无逻辑对立。', analysis: 'without company 意为“无人陪伴”，与前文 how lonely 形成鲜明对照，也是梅姨创办施汤厨房的初衷，故选 B。' },
          { qNo: '50', score: 1, typeTag: '完形·对比升华名词', stem: '50', options: ['A. spirit', 'B. wallet', 'C. pavement', 'D. weather'], answer: 'A', evidenceQuote: 'A bowl of soup warms the stomach, but being called by your name warms the ___', paraphraseMap: '一碗热汤暖胃，而被亲切喊出名字则温暖心灵精神（spirit）', distractors: 'wallet 钱包、pavement 人行道、weather 天气均不与 stomach（生理温饱）构成“身—心”升华对比。', analysis: '前句暖胃（stomach），but 后上升至被记住名字、获得尊严与关怀从而温暖人的精神心灵（spirit），故选 A。' },
          { qNo: '51', score: 1, typeTag: '完形·形容词对比', stem: '51', options: ['A. heavy', 'B. anxious', 'C. light', 'D. empty'], answer: 'C', evidenceQuote: 'my arms ached from stirring heavy pots, yet my heart felt remarkably ___', paraphraseMap: '尽管搅动沉重汤锅让双臂酸痛，心里却无比轻快充实（light），与 heavy pots 形成巧对', distractors: 'heavy 沉重、anxious 焦虑、empty 空虚均破坏 yet 转折后的愉悦感。', analysis: 'heavy pots 与 light（轻松愉悦）形成绝妙反义呼应，展现付出劳动后内心的轻快满足，故选 C。' },
          { qNo: '52', score: 1, typeTag: '完形·动词搭配', stem: '52', options: ['A. extended', 'B. completed', 'C. delayed', 'D. questioned'], answer: 'B', evidenceQuote: 'if she needed regular weekend help once my school hours were ___', paraphraseMap: '主动询问哪怕学校规定的服务时长修满完成（completed）后，周末是否还能常来帮忙', distractors: 'extended 延长、delayed 推迟、questioned 质疑均不合语境。', analysis: '作者彻底转变态度，不再只顾凑学分，表示即便学校要求的时长完成（completed）了也想周末常来，故选 B。' },
          { qNo: '53', score: 1, typeTag: '完形·日常互动名词', stem: '53', options: ['A. lecture', 'B. wave', 'C. warning', 'D. bill'], answer: 'B', evidenceQuote: 'gave me a warm ___ across the crosswalk', paraphraseMap: '此前服务过的环卫工人在斑马线对面热情地向“我”挥手致意（a warm wave）', distractors: 'lecture 说教、warning 警告、bill 账单均不符合街坊熟络问候画面。', analysis: '过马路时隔着斑马线互相打招呼，最自然的是给予一个温暖的挥手（a warm wave），故选 B。' },
          { qNo: '54', score: 1, typeTag: '完形·副词与主题照应', stem: '54', options: ['A. proudly', 'B. early', 'C. alone', 'D. indoors'], answer: 'C', evidenceQuote: 'standing shoulder to shoulder so no neighbor faces winter ___', paraphraseMap: '邻里并肩站在一起，不让任何一位邻居独自一人（alone）面对寒冬', distractors: 'proudly 自豪、early 早早、indoors 在室内均无法与“并肩站立（shoulder to shoulder）”构成对比呼应。', analysis: 'shoulder to shoulder（并肩同行）正是为了消除孤独，让每位街坊不再独自面对凛冬（faces winter alone），故选 C。' },
          { qNo: '55', score: 1, typeTag: '完形·动词短语收束', stem: '55', options: ['A. hiding', 'B. measuring', 'C. borrowing', 'D. passing on'], answer: 'D', evidenceQuote: 'eager not to count hours, but to keep ___ warmth where it mattered most', paraphraseMap: '不再计较时长数字，而是渴望把温暖不断传递下去（passing on warmth）', distractors: 'hiding 隐藏、measuring 衡量（与 not to count hours 意思雷同）、borrowing 借用均不合主旨。', analysis: '首尾呼应公益主题：不计较打卡时长，而是去最需要的地方持续传递温暖（passing on warmth），故选 D。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 社区互助与邻里温度',
            source: '通过日常的点滴善举，社区志愿者把陌生人变成了彼此关照的好邻居。',
            reference: 'Through everyday acts of kindness, community volunteers turn strangers into caring neighbors.',
            keyPoints: [
              { label: '日常善举', patterns: ['everyday acts of kindness', 'acts of kindness'] },
              { label: '陌生人变邻里', patterns: ['turn strangers into caring neighbors'] }
            ]
          },
          {
            directionLabel: '汉译英 · 志愿奉献主旨句',
            source: '这些长者的无私奉献给身边的每一个人带来了深远而温暖的影响。',
            reference: 'The selfless dedication of these seniors makes a lasting and warm difference to everyone around them.',
            keyPoints: [
              { label: '无私奉献', patterns: ['selfless dedication'] },
              { label: '带来深远影响', patterns: ['makes a lasting', 'difference'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 07: Grammar Cloze ====================
      {
        q_id: 'qb_en_hb_s02_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'history_archaeology',
        title: '语法填空 · Hubei Yunmeng Qin Bamboo Slips Exhibition',
        stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

In late 1975, farmers digging a drainage ditch in Yunmeng County, Hubei Province, accidentally uncovered a Qin Dynasty tomb that reshaped China's legal and social history. Inside the waterlogged coffin lay 1,155 narrow bamboo slips ___56___ (date) back more than 2,200 years—the famous Shuihudi Qin Bamboo Slips.

Before this remarkable ___57___ (discover), historians knew little about how everyday rules functioned at the county level during the Qin period. Written in crisp ink by a local clerk named Xi, the slips record everything from farmland drainage regulations ___58___ detailed calendars for planting rice and millet. Remarkably, the ink stayed legible ___59___ underground groundwater sealed the wooden chamber away from oxygen for centuries.

Recently, the Yunmeng County Museum launched a special exhibition where visitors can view high-resolution replicas alongside interactive touchscreens. Rather than merely displaying fragile wood behind glass, curators reconstructed a Qin county office ___60___ (digital), allowing students to trace individual brush strokes and compare ancient legal terms with modern Chinese.

Among the most touching artifacts ___61___ (be) two wooden letters mailed home by soldiers stationed at the frontier—the earliest known family letters excavated in China. In simple, urgent lines, brothers Hei Fu and Jing asked their mother ___62___ (send) summer clothes and money while promising to protect each other on campaign.

Walking past the softly lit cases, high school visitors often pause ___63___ (long) before these letters than before any royal bronze vessel. Though centuries have passed, the ink preserved on thin bamboo continues to speak directly to modern hearts, ___64___ (serve) as a living chronicle of ordinary lives. For young learners in Hubei, safeguarding these relics means keeping alive a dialogue with ancestors ___65___ voices still echo across time.

56. ________  57. ________  58. ________  59. ________  60. ________
61. ________  62. ________  63. ________  64. ________  65. ________`,
        sentences: [
          {
            en: 'Inside the waterlogged coffin lay 1,155 narrow bamboo slips dating back more than 2,200 years.',
            zh: '在那具饱水浸泡的棺木之中，静静躺着1155枚距今两千二百余年的狭长竹简。',
            highlightWords: ['waterlogged', 'bamboo slips', 'dating back']
          },
          {
            en: 'Written in crisp ink by a local clerk named Xi, the slips record everything from farmland drainage regulations to detailed calendars for planting rice.',
            zh: '这些竹简由名叫“喜”的地方小吏用清晰的墨迹抄录，内容涵盖农田排水条例乃至详尽的水稻耕种历法。',
            highlightWords: ['clerk', 'regulations', 'calendars']
          },
          {
            en: 'Rather than merely displaying fragile wood behind glass, curators reconstructed a Qin county office digitally.',
            zh: '策展团队没有仅仅将脆弱的木简陈列在玻璃罩后，而是以数字化方式复原了一座秦代县衙。',
            highlightWords: ['curators', 'reconstructed', 'digitally']
          },
          {
            en: 'Among the most touching artifacts are two wooden letters mailed home by soldiers stationed at the frontier.',
            zh: '最动人的文物当属两封由戍边士兵寄回家的木牍家书。',
            highlightWords: ['artifacts', 'frontier', 'stationed']
          },
          {
            en: 'Though centuries have passed, the ink preserved on thin bamboo continues to speak directly to modern hearts, serving as a living chronicle of ordinary lives.',
            zh: '尽管数个世纪流逝，留存在薄薄竹片上的墨迹依然直击当代人心，成为一部鲜活的平民生活编年史。',
            highlightWords: ['preserved', 'chronicle', 'ordinary']
          }
        ],
        vocabNetwork: [
          {
            word: 'uncover',
            phonetic: '/ʌnˈkʌvə(r)/',
            textbookRef: '人教版选择性必修四 Unit 3 P28',
            polysemyAndPos: 'v. 发掘，揭开，发现（历史遗迹或真相）',
            wordFamily: 'cover (v. 覆盖) → uncover (v. 揭开，发掘) → uncovered (adj. 未覆盖的，被发掘的)',
            confusable: { pairs: 'uncover (发掘，揭露真相) vs recover (恢复，找回)', mnemonic: 'un- (去掉覆盖物) + cover = 掀开泥土发现文物' },
            synonyms: 'excavate, unearth, reveal',
            antonyms: 'bury, conceal, cover',
            collocations: 'uncover a Qin tomb / uncover historical clues'
          },
          {
            word: 'legible',
            phonetic: '/ˈledʒəbl/',
            textbookRef: '人教版选择性必修三 Unit 1 P8',
            polysemyAndPos: 'adj. 字迹清晰的，易辨认阅读的',
            wordFamily: 'legible (adj.) → illegible (adj. 模糊难辨的) → legibly (adv.)',
            confusable: { pairs: 'legible (字迹清晰可读的) vs eligible (有资格入选的)', mnemonic: 'leg- 表“阅读（lecture 演讲/读物）”，字迹清晰能读懂即 legible' },
            synonyms: 'readable, clear, distinct',
            antonyms: 'illegible, blurred, faded',
            collocations: 'stay legible for centuries / legible handwriting'
          },
          {
            word: 'replica',
            phonetic: '/ˈreplɪkə/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'n. 复制品，仿制品（博物馆展陈常用）',
            wordFamily: 'replicate (v. 复制，重现) → replica (n.) → replication (n. 复制)',
            confusable: { pairs: 'replica (高保真文物复制品) vs relic (历史真迹文物)', mnemonic: 're- (重复) + plic (折叠做一份) = 照原件做出的复制件' },
            synonyms: 'copy, reproduction, duplicate',
            antonyms: 'original, authentic piece',
            collocations: 'high-resolution replicas / an exact replica'
          },
          {
            word: 'excavate',
            phonetic: '/ˈekskəveɪt/',
            textbookRef: '人教版选择性必修四 Unit 3 P30',
            polysemyAndPos: 'v. 考古发掘，挖掘出',
            wordFamily: 'excavate (v.) → excavation (n. 考古发掘) → excavator (n. 挖掘者/机)',
            confusable: { pairs: 'excavate (考古挖出) vs evacuate (紧急疏散撤离)', mnemonic: 'ex- (向外) + cav (洞穴，cave) = 从土洞里往外挖出文物' },
            synonyms: 'dig up, unearth, uncover',
            antonyms: 'bury, inter',
            collocations: 'excavated in China / excavation site'
          },
          {
            word: 'frontier',
            phonetic: '/ˈfrʌntɪə(r)/',
            textbookRef: '人教版选择性必修三 Unit 4 P44',
            polysemyAndPos: 'n. 边境，边疆；知识或科研前沿',
            wordFamily: 'frontier (n.)',
            confusable: { pairs: 'frontier (边疆前线；学术前沿) vs border (国界线)', mnemonic: 'front（前方最前线）+ ier = 守卫最前方的边疆或探索前沿' },
            synonyms: 'borderland, outpost, cutting edge',
            antonyms: 'interior, heartland',
            collocations: 'stationed at the frontier / push back scientific frontiers'
          },
          {
            word: 'chronicle',
            phonetic: '/ˈkrɒnɪkl/',
            textbookRef: '人教版选择性必修四 Unit 3 P32',
            polysemyAndPos: 'n. 编年史，历史记录；v. 按时间顺序记述',
            wordFamily: 'chronicle (n./v.) → chronic (adj. 长期慢性的)',
            confusable: { pairs: 'chronicle (编年史记载) vs chemical (化学的)', mnemonic: 'chron- 表“时间（synchronize 同步）”，按时间记录的史料即 chronicle' },
            synonyms: 'record, history, annal',
            antonyms: 'fiction, myth',
            collocations: 'a living chronicle / chronicle everyday life'
          },
          {
            word: 'artifact',
            phonetic: '/ˈɑːtɪfækt/',
            textbookRef: '人教版必修二 Unit 1 P4',
            polysemyAndPos: 'n. 人工手工艺品，历史出土文物',
            wordFamily: 'artifact (n.)',
            confusable: { pairs: 'artifact (人工制造的历史文物) vs fossil (天然形成动植物化石)', mnemonic: 'arti- (技艺) + fact (制作) = 古代人手艺做出来的器物即文物' },
            synonyms: 'relic, antique, heirloom',
            antonyms: 'natural rock',
            collocations: 'touching artifacts / preserve fragile artifacts'
          },
          {
            word: 'safeguard',
            phonetic: '/ˈseɪfɡɑːd/',
            textbookRef: '人教版必修二 Unit 1 P10',
            polysemyAndPos: 'v. 保护，捍卫，守护；n. 保障措施',
            wordFamily: 'safe (安全的) + guard (守卫) → safeguard (v./n.)',
            confusable: { pairs: 'safeguard (重在防范守护安全) vs neglect (疏忽忽视)', mnemonic: 'safe + guard = 安保人员严密守卫保护文物' },
            synonyms: 'protect, defend, preserve',
            antonyms: 'endanger, harm, abandon',
            collocations: 'safeguard these relics / safeguard cultural heritage'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'In late 1975, farmers digging a drainage ditch in Yunmeng County, Hubei Province, accidentally uncovered a Qin Dynasty tomb that reshaped China\'s legal and social history.',
            zh: '1975年底，湖北省云梦县的农民在开挖排水沟时，意外发掘出一座改写中国法制史与社会史的秦代古墓。',
            segments: [
              { text: 'In late 1975,', role: 'modifier', label: '时间状语' },
              { text: 'farmers', role: 'trunk', label: '主语' },
              { text: 'digging a drainage ditch in Yunmeng County, Hubei Province,', role: 'modifier', label: '现在分词作后置定语修饰 farmers' },
              { text: 'accidentally uncovered a Qin Dynasty tomb', role: 'trunk', label: '谓语及宾语主干' },
              { text: 'that reshaped China\'s legal and social history.', role: 'modifier', label: 'that 引导定语从句修饰 tomb' }
            ],
            trunkSummary: 'farmers uncovered a Qin Dynasty tomb',
            modifierSummary: 'digging... 交代发掘契机，that 定语从句评价该考古发现的深远历史地位。',
            gaokaoGrammarPoint: '现在分词作后置定语 + that 引导限制性定语从句'
          },
          {
            id: 'syn_2',
            sentence: 'Among the most touching artifacts are two wooden letters mailed home by soldiers stationed at the frontier—the earliest known family letters excavated in China.',
            zh: '最动人的文物当属两封由戍边士兵寄回家的木牍家书——这也是中国目前出土的最早家书。',
            segments: [
              { text: 'Among the most touching artifacts', role: 'modifier', label: '介词短语置于句首引发完全倒装' },
              { text: 'are two wooden letters', role: 'trunk', label: '倒装主干（谓语 are + 复数主语 two wooden letters）' },
              { text: 'mailed home by soldiers stationed at the frontier—the earliest known family letters excavated in China.', role: 'modifier', label: '多重过去分词作定语及同位语' }
            ],
            trunkSummary: 'two wooden letters are among the most touching artifacts',
            modifierSummary: '介词短语前置触发完全倒装，mailed...、stationed... 与 excavated... 三个过去分词短语紧扣被动修饰。',
            gaokaoGrammarPoint: '介词短语前置引起的完全倒装（主谓一致看后置主语）+ 多重过去分词作定语'
          }
        ],
        questions: [
          { qNo: '56', score: 1.5, typeTag: '非谓语动词·固定短语', stem: '56', answer: 'dating', evidenceQuote: '1,155 narrow bamboo slips ___ (date) back more than 2,200 years', paraphraseMap: 'date back to / date back 追溯至……（不及物动词短语，主动形式作定语）', distractors: 'date back 无被动语态，切忌误填 dated。', analysis: '句中已有倒装谓语动词 lay，此处应用非谓语动词修饰 bamboo slips；date back 表示“追溯到”，作定语始终用现在分词主动形式，故填 dating。' },
          { qNo: '57', score: 1.5, typeTag: '词性转换·形容词后接名词', stem: '57', answer: 'discovery', evidenceQuote: 'Before this remarkable ___ (discover), historians knew little', paraphraseMap: '指示代词 this + 形容词 remarkable 后应接单数可数名词 discovery', distractors: '注意名词拼写为 discovery，勿写错为 discover 或复数。', analysis: '前面有 this remarkable 修饰，需要填入名词形式，discover 的名词为 discovery，意为“重大的考古发现”，故填 discovery。' },
          { qNo: '58', score: 1.5, typeTag: '介词固定搭配', stem: '58', answer: 'to', evidenceQuote: 'record everything from farmland drainage regulations ___ detailed calendars', paraphraseMap: '固定搭配 from... to... 从……到……', distractors: '不可误填 and 或 until。', analysis: '考查固定介词搭配 from A to B（从农田排水条例到详尽耕种历法），故填 to。' },
          { qNo: '59', score: 1.5, typeTag: '状语从句连词', stem: '59', answer: 'because / as / since', evidenceQuote: 'the ink stayed legible ___ underground groundwater sealed the wooden chamber away from oxygen', paraphraseMap: '后半句解释墨迹清晰留存的物理原因，引导原因状语从句', distractors: '不可误填 so（前果后因）。', analysis: '前句说墨迹保持清晰可读，后句解释“地下水将木椁室与氧气隔绝”，前果后因，故填引导原因状语从句的连词 because / as / since。' },
          { qNo: '60', score: 1.5, typeTag: '词性转换·副词修饰动词', stem: '60', answer: 'digitally', evidenceQuote: 'curators reconstructed a Qin county office ___ (digital)', paraphraseMap: '修饰动词 reconstructed 需用副词形式 digitally（数字化地）', distractors: '注意形容词 digital 变为副词直接加 -ly。', analysis: '此处修饰前面动词 reconstructed，说明复原秦代县衙的方式，应将形容词 digital 转换为副词 digitally。' },
          { qNo: '61', score: 1.5, typeTag: '倒装句主谓一致与时态', stem: '61', answer: 'are', evidenceQuote: 'Among the most touching artifacts ___ (be) two wooden letters mailed home', paraphraseMap: '表方位的介词短语置于句首引起完全倒装，真正主语为复数 two wooden letters，且描述当前展品用一般现在时', distractors: '不可被单数或前面逻辑干扰而误填 is 或 was。', analysis: '本句为介词短语 Among... 提前构成的完全倒装，真正主语是后面的复数名词短语 two wooden letters，且上下文介绍正在举办的展览，用一般现在时，故填 are。' },
          { qNo: '62', score: 1.5, typeTag: '非谓语动词·不定式作宾补', stem: '62', answer: 'to send', evidenceQuote: 'brothers Hei Fu and Jing asked their mother ___ (send) summer clothes and money', paraphraseMap: '固定搭配 ask sb to do sth 请求某人做某事', distractors: '不可填 sending 或 send。', analysis: '考查动词不定式作宾语补足语：ask sb. to do sth.（请求母亲寄去夏衣和钱款），故填 to send。' },
          { qNo: '63', score: 1.5, typeTag: '副词比较级', stem: '63', answer: 'longer', evidenceQuote: 'high school visitors often pause ___ (long) before these letters than before any royal bronze vessel', paraphraseMap: '句中出现比较标志词 than，故用副词 long 的比较级 longer', distractors: '不可忽略后文的 than 而填原级 long。', analysis: '句尾含有比较连词 than，表示在这些家书前驻足的时间比在王室青铜器前“更长”，故填副词比较级 longer。' },
          { qNo: '64', score: 1.5, typeTag: '非谓语动词·现在分词作伴随状语', stem: '64', answer: 'serving', evidenceQuote: 'continues to speak directly to modern hearts, ___ (serve) as a living chronicle of ordinary lives', paraphraseMap: '逗号后没有连词，主语 the ink 与 serve as 构成主动伴随关系，用现在分词', distractors: '不可误填 served 或 to serve。', analysis: '主句谓语为 continues，逗号后无连接词，主语 the ink 与短语 serve as（充当……）为主动关系，故填现在分词 serving 作伴随状语。' },
          { qNo: '65', score: 1.5, typeTag: '定语从句关系代词', stem: '65', answer: 'whose', evidenceQuote: 'a dialogue with ancestors ___ voices still echo across time', paraphraseMap: '先行词 ancestors 与 voices 之间为所属关系（祖先们的声音）', distractors: '不可误用 who 或 which。', analysis: '先行词是 ancestors，空格后直接接名词 voices，从句意为“祖先们的声音仍在跨越时空回响”，故填关系代词 whose。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 历史文物与文明对话',
            source: '这些出土文物见证了数个世纪的文明交流，并守护着珍贵的历史记忆。',
            reference: 'These excavated artifacts bear witness to centuries of cultural exchange and safeguard precious historical memories.',
            keyPoints: [
              { label: '见证交流', patterns: ['bear witness to', 'cultural exchange'] },
              { label: '守护文物/记忆', patterns: ['safeguard'] }
            ]
          },
          {
            directionLabel: '汉译英 · 科技辅助历史复原',
            source: '借助数字技术复原古代遗址，帮助我们揭开深埋地下的历史奥秘。',
            reference: 'Reconstructing ancient sites digitally helps us unlock secrets buried beneath the earth.',
            keyPoints: [
              { label: '数字复原', patterns: ['reconstructing', 'digitally'] },
              { label: '揭开地下奥秘', patterns: ['unlock secrets buried beneath the earth'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 08: Applied Writing ====================
      {
        q_id: 'qb_en_hb_s02_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i4',
        topicKey: 'ecology_transport',
        title: '应用文写作 · “校园无塑周”启动仪式英文演讲稿',
        stem_text: `假定你是学生会主席李华，你校将于下周开展“校园无塑周（Campus Plastic-Free Week）”活动。请你用英文写一篇面向全校师生的国旗下演讲稿，内容包括：
1. 阐明减少校园一次性塑料的意义；
2. 提出两到三项切实可行的校园减塑做法；
3. 发出共同行动的呼吁。

注意：
1. 写作词数应为 80 左右；
2. 开头和结尾已为你写好，不计入总词数。

Good morning, dear teachers and fellow students,
________________________________________________________________________
________________________________________________________________________
Thank you for listening!`,
        sentences: [
          {
            en: 'With plastic waste piling up at an alarming rate, our school is launching Campus Plastic-Free Week to raise public awareness of green living.',
            zh: '随着塑料垃圾以令人担忧的速度不断累积，我校将启动“校园无塑周”，以提高大家的绿色生活意识。',
            highlightWords: ['piling up', 'alarming', 'awareness']
          },
          {
            en: 'Single-use bottles and food wrappers take centuries to degrade, threatening soil health and aquatic habitats far beyond our school gates.',
            zh: '一次性塑料瓶与食品包装袋需要数百年才能降解，对校园之外更广袤的土壤健康与水域栖息地造成持久威胁。',
            highlightWords: ['single-use', 'degrade', 'habitats']
          },
          {
            en: 'First, let us carry reusable water bottles and canvas bags instead of purchasing bottled drinks or plastic bags on campus.',
            zh: '首先，让我们随身携带可重复使用的水杯与帆布袋，替代在校园里购买瓶装饮料或塑料袋。',
            highlightWords: ['reusable', 'canvas', 'purchasing']
          },
          {
            en: 'Second, bringing personal lunchboxes to the canteen and sorting recyclables properly will curb daily plastic waste immediately.',
            zh: '其次，在食堂用餐时自带餐盒并规范做好可回收物分类，能够立刻遏制校园每日产生的塑料垃圾。',
            highlightWords: ['canteen', 'sorting', 'curb']
          },
          {
            en: 'Together, small daily choices can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.',
            zh: '齐心协力之下，微小的日常选择定能在便利与生态之间取得平衡，为后代留下一个更洁净的地球。',
            highlightWords: ['strike a balance', 'convenience', 'generations']
          }
        ],
        vocabNetwork: [
          {
            word: 'alarming',
            phonetic: '/əˈlɑːmɪŋ/',
            textbookRef: '人教版必修二 Unit 2 P14',
            polysemyAndPos: 'adj. 令人担忧的，惊人的，告急的',
            wordFamily: 'alarm (n. 警报；v. 使惊慌) → alarming (adj.) → alarmed (adj. 感到担忧惊慌的)',
            confusable: { pairs: 'at an alarming rate (以惊人令人担忧的速度) vs at an amazing rate (以令人赞叹的速度)', mnemonic: 'alarm 是火警/警报声，负面趋势严峻时用 alarming' },
            synonyms: 'worrying, disturbing, shocking',
            antonyms: 'reassuring, encouraging',
            collocations: 'at an alarming rate / alarming pollution trend'
          },
          {
            word: 'single-use',
            phonetic: '/ˌsɪŋɡl ˈjuːs/',
            textbookRef: '人教版选择性必修三 Unit 3 P28',
            polysemyAndPos: 'adj. 一次性的，用完即弃的',
            wordFamily: 'single-use (adj.) ↔ reusable (adj. 可重复使用的)',
            confusable: { pairs: 'single-use (用完即扔的一次性物品) vs disposable (一次性的，可支配的)', mnemonic: 'single（单一）+ use（使用）= 只用一次就扔' },
            synonyms: 'disposable, throwaway',
            antonyms: 'reusable, durable, refillable',
            collocations: 'ban single-use plastics / single-use wrappers'
          },
          {
            word: 'degrade',
            phonetic: '/dɪˈɡreɪd/',
            textbookRef: '人教版选择性必修三 Unit 3 P30',
            polysemyAndPos: 'v. 降解，分解；使恶化，降级',
            wordFamily: 'degrade (v.) → degradation (n. 恶化，降解) → biodegradable (adj. 可生物降解的)',
            confusable: { pairs: 'degrade (降解，退化) vs upgrade (升级改善)', mnemonic: 'de- (向下) + grade (等级) = 向下分解退化；up- + grade = 向上升级' },
            synonyms: 'break down, decompose, deteriorate',
            antonyms: 'upgrade, improve, preserve',
            collocations: 'take centuries to degrade / environmental degradation'
          },
          {
            word: 'reusable',
            phonetic: '/ˌriːˈjuːzəbl/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'adj. 可重复使用的，耐用的',
            wordFamily: 'use (v.) → reuse (v. 再利用) → reusable (adj.)',
            confusable: { pairs: 'reusable (无需回炉直接洗净再用的) vs recyclable (回收再造的)', mnemonic: 're- + use + able = 能反复直接再用的水杯或布袋' },
            synonyms: 'refillable, durable, multi-use',
            antonyms: 'single-use, disposable',
            collocations: 'reusable water bottles / reusable lunchboxes'
          },
          {
            word: 'canteen',
            phonetic: '/kænˈtiːn/',
            textbookRef: '人教版必修一 Welcome Unit P6',
            polysemyAndPos: 'n. 食堂，餐厅（尤指学校或单位食堂）',
            wordFamily: 'canteen (n.)',
            confusable: { pairs: 'canteen (校园食堂) vs café (咖啡馆/小餐吧)', mnemonic: '校园常用 cafeteria 或 canteen 表食堂' },
            synonyms: 'cafeteria, dining hall',
            antonyms: 'fast-food stand',
            collocations: 'bring lunchboxes to the canteen / school canteen'
          },
          {
            word: 'convenience',
            phonetic: '/kənˈviːniəns/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'n. 便利，方便；便利设施',
            wordFamily: 'convenient (adj. 方便的，注意不可用人作主语) → convenience (n.) → conveniently (adv.)',
            confusable: { pairs: 'it is convenient for sb to do (正确) vs I am convenient (中式错句)', mnemonic: 'convenience store 便利店，名词形式可用于比较“便利与生态”' },
            synonyms: 'ease, comfort, accessibility',
            antonyms: 'inconvenience, trouble, burden',
            collocations: 'strike a balance between convenience and ecology / at one’s convenience'
          },
          {
            word: 'sustainability',
            phonetic: '/səˌsteɪnəˈbɪləti/',
            textbookRef: '人教版选择性必修三 Unit 3 P32',
            polysemyAndPos: 'n. 可持续性，生态永续发展',
            wordFamily: 'sustain (v. 维持) → sustainable (adj. 可持续的) → sustainability (n.)',
            confusable: { pairs: 'sustainable (可长期维系的生态发展) vs temporary (暂时的)', mnemonic: 'sustain + ability = 长久维持下去的能力，即“可持续性”' },
            synonyms: 'eco-stability, durability',
            antonyms: 'exhaustion, short-termism',
            collocations: 'campus sustainability / promote long-term sustainability'
          },
          {
            word: 'initiative',
            phonetic: '/ɪˈnɪʃətɪv/',
            textbookRef: '人教版选择性必修一 Unit 1 P8',
            polysemyAndPos: 'n. 倡议行动，新方案；主动性（take the initiative）',
            wordFamily: 'initial (adj. 最初的) → initiate (v. 发起) → initiative (n.)',
            confusable: { pairs: 'initiative (正式环保倡议/举措) vs intention (意图打算)', mnemonic: 'init- 表“开始（initial）”，率先发起的行动倡议即 initiative' },
            synonyms: 'campaign, proposal, drive',
            antonyms: 'passivity, inaction',
            collocations: 'plastic-free initiative / take the initiative to recycle'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'With plastic waste piling up at an alarming rate, our school is launching Campus Plastic-Free Week to raise public awareness of green living.',
            zh: '随着塑料垃圾以令人担忧的速度不断累积，我校将启动“校园无塑周”，以提高大家的绿色生活意识。',
            segments: [
              { text: 'With plastic waste piling up at an alarming rate,', role: 'modifier', label: 'with 复合结构作原因/背景状语' },
              { text: 'our school is launching Campus Plastic-Free Week', role: 'trunk', label: '现在进行时表将来主干' },
              { text: 'to raise public awareness of green living.', role: 'modifier', label: '不定式作目的状语' }
            ],
            trunkSummary: 'our school is launching Campus Plastic-Free Week',
            modifierSummary: '句首 with + 名词 + 现在分词短语紧扣现实背景，句尾不定式点明活动核心目标。',
            gaokaoGrammarPoint: 'with 复合结构（with + n. + doing）+ 现在进行时表近期计划安排'
          },
          {
            id: 'syn_2',
            sentence: 'Together, small daily choices can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.',
            zh: '齐心协力之下，微小的日常选择定能在便利与生态之间取得平衡，为后代留下一个更洁净的地球。',
            segments: [
              { text: 'Together, small daily choices can strike a balance between convenience and ecology,', role: 'trunk', label: '主谓宾状核心主干' },
              { text: 'leaving a cleaner planet for future generations.', role: 'modifier', label: '现在分词作自然结果状语' }
            ],
            trunkSummary: 'small daily choices can strike a balance between convenience and ecology',
            modifierSummary: '句末 leaving... 用现在分词顺承结果，构成极具感染力的演讲结尾升华。',
            gaokaoGrammarPoint: 'strike a balance between... and... + 现在分词作结果状语'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本篇为“校园环保活动国旗下英文演讲稿”（应用文·李华面向全校师生发言）。审题要素：① 开篇点题：阐明举办 Campus Plastic-Free Week 的背景及减少一次性塑料的紧迫生态意义；② 主体建议：提出 2–3 条贴合高中生校园日常的具体可行做法（如自带水杯帆布袋、食堂用可循环餐盒、分类回收塑料瓶）；③ 结尾号召：用对称短语鼓舞师生立即行动，共同守护绿色校园。语言风格应富有演讲感染力，善用 First/Second/Together 路标词和祈使呼告句。',
          structurePlan: '第一段：With 复合结构引出塑料污染现状，宣布启动校园无塑周并解释一次性塑料难降解的危害；第二段：First/Second 分条提出自带水杯布袋、食堂少用一次性打包盒及塑料分类举措；第三段：发出热情呼吁，以“平衡便利与生态、留给后代更洁净地球”升华收尾。',
          scoringHighlights: [
            '演讲开篇使用 With plastic waste piling up at an alarming rate 瞬间抓耳；',
            '措施全部落地高中校园真实场景（bottles, canvas bags, canteen lunchboxes, sorting recyclables）；',
            '自然融合生态主题高分词块 curb pollution, raise awareness, strike a balance, leave a cleaner planet。'
          ],
          modelEssay: {
            en: `Good morning, dear teachers and fellow students,

With plastic waste piling up at an alarming rate, our school is launching Campus Plastic-Free Week next week to raise awareness of green living. Single-use bottles and wrappers take centuries to degrade, threatening soil and water habitats far beyond our campus.

To curb plastic pollution, small daily actions make all the difference. First, let us carry reusable water bottles and canvas bags instead of buying plastic-packaged items. Second, bringing personal lunchboxes to the canteen and sorting empty bottles into recycling bins will cut daily waste immediately.

Let us take action today! Together, our choices can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.

Thank you for listening!`,
            zh: `敬爱的老师们、亲爱的同学们，大家早上好！

随着塑料垃圾以令人担忧的速度不断累积，我校将于下周开展“校园无塑周”活动，旨在提升大家的绿色生活意识。一次性塑料瓶与包装袋需要数百年才能降解，正持续威胁着校园之外的土壤与水域生态。

要遏制塑料污染，每天微小的举动就能带来巨大改变。首先，请大家随身携带可重复使用的水杯与帆布袋，减少购买塑料包装物品；其次，在食堂就餐时自带餐盒，并将空瓶规范投入可回收垃圾桶，都能立竿见影地减少浪费。

让我们从今天起立刻行动起来！齐心协力之下，我们的选择定能在便利与生态之间取得平衡，为后代留下一颗更洁净的星球。

感谢大家的聆听！`
          }
        },
        modelEssay: {
          en: `Good morning, dear teachers and fellow students,

With plastic waste piling up at an alarming rate, our school is launching Campus Plastic-Free Week next week to raise awareness of green living. Single-use bottles and wrappers take centuries to degrade, threatening soil and water habitats far beyond our campus.

To curb plastic pollution, small daily actions make all the difference. First, let us carry reusable water bottles and canvas bags instead of buying plastic-packaged items. Second, bringing personal lunchboxes to the canteen and sorting empty bottles into recycling bins will cut daily waste immediately.

Let us take action today! Together, our choices can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.

Thank you for listening!`,
          zh: `敬爱的老师们、亲爱的同学们，大家早上好！

随着塑料垃圾以令人担忧的速度不断累积，我校将于下周开展“校园无塑周”活动，旨在提升大家的绿色生活意识。一次性塑料瓶与包装袋需要数百年才能降解，正持续威胁着校园之外的土壤与水域生态。

要遏制塑料污染，每天微小的举动就能带来巨大改变。首先，请大家随身携带可重复使用的水杯与帆布袋，减少购买塑料包装物品；其次，在食堂就餐时自带餐盒，并将空瓶规范投入可回收垃圾桶，都能立竿见影地减少浪费。

让我们从今天起立刻行动起来！齐心协力之下，我们的选择定能在便利与生态之间取得平衡，为后代留下一颗更洁净的星球。

感谢大家的聆听！`
        },
        templateFramework: [
          {
            step: '段一 · 背景切入 + 活动意义',
            pattern: 'With [环境问题] worsening at an alarming rate, our school is launching [活动名称] to raise awareness of [主题]. [危害一句].',
            tip: '用 With 复合结构迅速定调，点出一次性塑料难降解的紧迫性。'
          },
          {
            step: '段二 · 校园减塑具体行动（First / Second）',
            pattern: 'To curb [问题], small daily actions count. First, let us [举措一]. Second, [举措二，动名词主语] will reduce waste immediately.',
            tip: '使用 let us 和动名词主语让演讲既具号召力又紧凑有力。'
          },
          {
            step: '段三 · 激情号召 + 生态升华',
            pattern: 'Let us take action today! Together, our choices can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.',
            tip: '用短祈使句+现在分词结果状语完美收束演讲。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 环保演讲高分号召句',
            source: '我们应当立即采取措施遏制塑料污染，提高全校师生的绿色生活意识。',
            reference: 'We ought to take immediate measures to curb plastic pollution and raise green living awareness across the campus.',
            keyPoints: [
              { label: '采取措施遏制污染', patterns: ['take immediate measures to curb', 'curb plastic pollution'] },
              { label: '提高环保意识', patterns: ['raise', 'awareness'] }
            ]
          },
          {
            directionLabel: '汉译英 · 演讲结尾主旨升华',
            source: '日常环保习惯能在便利与生态之间取得平衡，为后代留下更洁净的地球。',
            reference: 'Daily eco-friendly habits can strike a balance between convenience and ecology, leaving a cleaner planet for future generations.',
            keyPoints: [
              { label: '在便利与生态间平衡', patterns: ['strike a balance between convenience and ecology'] },
              { label: '为后代留洁净地球', patterns: ['leaving a cleaner planet for future generations'] }
            ]
          }
        ]
      },

      // ==================== SET 02 - 09: Continuation Writing ====================
      {
        q_id: 'qb_en_hb_s02_09',
        sectionKey: 'continuation_writing',
        topicKey: 'family_emotion',
        title: '读后续写 · The Burnt Birthday Noodles and Midnight Apology',
        stem_text: `阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

For months after starting my final year of high school, dinner at home felt more like a silent race than a family meal. With mock exams piling up every fortnight, I buried myself in grammar drills and grew increasingly impatient whenever Mom knocked gently on my bedroom door with sliced fruit or asked how my week had gone.

Friday happened to be my seventeenth birthday, though I had snapped that morning that I had "no time for cake or fuss" because of a Saturday physics test. Still, when I hurried home at 9:30 p.m. after evening self-study, a warm glow spilled across the hallway from the kitchen. Mom stood beside the stove wearing her faded floral apron, holding a bowl of hand-pulled longevity noodles topped with two golden fried eggs. Yet the kitchen smelled faintly of scorched garlic, and a darkened stain clung to the bottom of the soup pot.

"You're back early, Lin," Mom said softly, wiping her flour-dusted hands on a towel. "The soup boiled over while I answered a work message, so the broth got a bit burnt—let me quickly make a fresh pot for you."

Exhausted and irritable from a tough physics mock, I barely looked at the tired lines around her eyes. "Why bother cooking something so complicated when I told you not to wait up?" I blurted out, tossing my heavy backpack onto a chair. "I don't even want noodles tonight. Please just leave me alone so I can finish my problem set!"

Mom froze, the ceramic bowl hovering midair. Without saying another word, she set the noodles gently on the table, turned off the kitchen light, and walked quietly back into her bedroom.

At 11:40 p.m., my eyes burned over a blank physics worksheet, and my stomach gave a low, hollow rumble. Stepping out into the dim living room to fetch a glass of water, I paused beside the dining table. Beneath a clear glass cover sat the bowl of noodles, still lukewarm, beside a small folded sticky note. Picking it up under the faint streetlight filtering through the curtains, I recognized Mom's careful handwriting: "Even burnt noodles carry my wish that you stay healthy and safe at seventeen. Eat a little before sleeping." Beside the bowl lay a tiny bandage wrapped around an empty bowl lid—she must have burned her thumb grabbing the hot pot handle.

注意：
1. 续写词数应为 150 左右；
2. 请按如下格式在相应位置作答。

Paragraph 1:
A lump formed in my throat as I stared at the note and the cooling noodles.
________________________________________________________________________
________________________________________________________________________

Paragraph 2:
Taking a deep breath, I walked barefoot toward the hallway and knocked softly on Mom's door.
________________________________________________________________________
________________________________________________________________________`,
        sentences: [
          {
            en: 'With mock exams piling up every fortnight, I buried myself in grammar drills and grew increasingly impatient whenever Mom knocked gently on my bedroom door.',
            zh: '随着模拟考每两周接踵而至，我整日埋首刷题，每当妈妈轻敲房门送水果时，我都越发显得不耐烦。',
            highlightWords: ['fortnight', 'buried', 'impatient']
          },
          {
            en: 'Mom stood beside the stove wearing her faded floral apron, holding a bowl of hand-pulled longevity noodles topped with two golden fried eggs.',
            zh: '妈妈系着那条洗得发白的花布围裙站在灶台旁，手里端着一碗手工长寿面，上面卧着两颗金黄的煎蛋。',
            highlightWords: ['stove', 'apron', 'longevity']
          },
          {
            en: 'Mom froze, the ceramic bowl hovering midair; without saying another word, she set the noodles gently on the table.',
            zh: '妈妈瞬间僵住了，陶瓷碗悬在半空；她没有再多说一句话，只是轻轻将面条放在了餐桌上。',
            highlightWords: ['froze', 'ceramic', 'hovering']
          },
          {
            en: 'Even burnt noodles carry my wish that you stay healthy and safe at seventeen; eat a little before sleeping.',
            zh: '哪怕是煮糊了一点的面条，也盛着妈妈祝你十七岁平安顺遂的心意；睡前多少吃一点吧。',
            highlightWords: ['burnt', 'wish', 'safe']
          },
          {
            en: 'Beside the bowl lay a tiny bandage wrapped around an empty bowl lid—she must have burned her thumb grabbing the hot pot handle.',
            zh: '碗旁放着一小截缠在盖边上的创可贴包装纸——她刚才徒手去端滚烫的锅柄时一定是烫伤了拇指。',
            highlightWords: ['bandage', 'thumb', 'handle']
          }
        ],
        vocabNetwork: [
          {
            word: 'impatient',
            phonetic: '/ɪmˈpeɪʃnt/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'adj. 不耐烦的，急躁的',
            wordFamily: 'patient (adj. 耐心的) → impatient (adj.) → impatience (n. 急躁)',
            confusable: { pairs: 'impatient (失去耐心的) vs passive (被动的，消极的)', mnemonic: 'im- (否定) + patient (耐心) = 没耐心烦躁' },
            synonyms: 'irritable, restless, testy',
            antonyms: 'patient, calm, tolerant',
            collocations: 'grow increasingly impatient / impatient tone'
          },
          {
            word: 'scorched',
            phonetic: '/skɔːtʃt/',
            textbookRef: '人教版选择性必修二 Unit 5 P52',
            polysemyAndPos: 'adj. 烧焦的，略糊的（scorch v. 烤焦，烧糊）',
            wordFamily: 'scorch (v.) → scorched (adj.) → scorching (adj. 灼热的)',
            confusable: { pairs: 'scorch (局部烤焦烧糊) vs scratch (刮伤抓痕)', mnemonic: 'scorch 含 o 像火烧起黑烟糊味；scratch 含 t 像爪子抓痕' },
            synonyms: 'burnt, charred, singed',
            antonyms: 'fresh, raw',
            collocations: 'smell of scorched garlic / scorching heat'
          },
          {
            word: 'blurt',
            phonetic: '/blɜːt/',
            textbookRef: '人教版选择性必修四 Unit 4 P42',
            polysemyAndPos: 'v. 脱口而出，冲口说出伤人或未加思索的话（blurt out）',
            wordFamily: 'blurt (v.) → blurted (v-ed)',
            confusable: { pairs: 'blurt out (脱口说出) vs burst out (突然爆发笑声/哭声)', mnemonic: 'blurt 结尾 t 像管不住嘴（mouth）一下吐出伤人话语' },
            synonyms: 'snap, let slip, utter impulsively',
            antonyms: 'withhold, swallow, pause',
            collocations: 'blurt out harsh words / blurt out without thinking'
          },
          {
            word: 'hover',
            phonetic: '/ˈhɒvə(r)/',
            textbookRef: '人教版选择性必修一 Unit 4 P40',
            polysemyAndPos: 'v. 悬停在空中；徘徊犹豫',
            wordFamily: 'hover (v.) → hovering (adj./v-ing)',
            confusable: { pairs: 'hover (悬在半空停住) vs cover (覆盖)', mnemonic: 'h 像停在空中的小飞机（helicopter）悬停不动' },
            synonyms: 'float, linger, pause midair',
            antonyms: 'drop, settle, plunge',
            collocations: 'hovering midair / hover near the doorway'
          },
          {
            word: 'lukewarm',
            phonetic: '/ˌluːkˈwɔːm/',
            textbookRef: '人教版选择性必修二 Unit 3 P28',
            polysemyAndPos: 'adj. 微温的，尚留余温的；冷淡不热心的',
            wordFamily: 'lukewarm (adj.)',
            confusable: { pairs: 'lukewarm (微温不冷不热的) vs boiling (滚烫沸腾的)', mnemonic: 'luke + warm = 放了一会儿还留有一丝余温' },
            synonyms: 'tepid, mildly warm',
            antonyms: 'scalding, icy, freezing',
            collocations: 'still lukewarm / lukewarm response'
          },
          {
            word: 'apologize',
            phonetic: '/əˈpɒlədʒaɪz/',
            textbookRef: '人教版必修三 Unit 1 P6',
            polysemyAndPos: 'v. 道歉，认错（apologize to sb for sth）',
            wordFamily: 'apologize (v.) → apology (n. 道歉) → apologetic (adj. 愧疚抱歉的)',
            confusable: { pairs: 'apologize (口头或行动致歉) vs forgive (宽恕原谅别人)', mnemonic: '子辈犯错主动 apologize，长辈宽容选择 forgive' },
            synonyms: 'say sorry, make amends, ask forgiveness',
            antonyms: 'defend, accuse, blame',
            collocations: 'apologize sincerely / midnight apology'
          },
          {
            word: 'remorseful',
            phonetic: '/rɪˈmɔːsfl/',
            textbookRef: '人教版选择性必修四 Unit 1 P8',
            polysemyAndPos: 'adj. 懊悔的，深深内疚的',
            wordFamily: 'remorse (n. 懊悔) → remorseful (adj.) → remorsefully (adv.)',
            confusable: { pairs: 'remorseful (因伤人而痛悔) vs relieved (松了一口气)', mnemonic: 're- + morse (咬) + ful = 满怀自责懊悔' },
            synonyms: 'regretful, guilt-ridden, sorry',
            antonyms: 'unrepentant, proud, indifferent',
            collocations: 'feel deeply remorseful / remorseful tears'
          },
          {
            word: 'reconcile',
            phonetic: '/ˈrekənsaɪl/',
            textbookRef: '人教版选择性必修一 Unit 4 P44',
            polysemyAndPos: 'v. 和解，重归于好（reconcile with）',
            wordFamily: 'reconcile (v.) → reconciliation (n. 和解)',
            confusable: { pairs: 'reconcile (重归于好) vs recognize (认出，认可)', mnemonic: 're- (重新) + concil (召集拉近) = 把闹别扭的家人重新聚拢和好' },
            synonyms: 'make up, mend fences, harmonize',
            antonyms: 'estrange, clash, separate',
            collocations: 'reconcile with Mom / warm reconciliation'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Picking it up under the faint streetlight filtering through the curtains, I recognized Mom\'s careful handwriting.',
            zh: '借着透过窗帘渗进来的微弱街灯，我拿起那张便签，认出了妈妈工整用心的字迹。',
            segments: [
              { text: 'Picking it up under the faint streetlight', role: 'modifier', label: '现在分词作时间/伴随状语' },
              { text: 'filtering through the curtains,', role: 'modifier', label: '现在分词作后置定语修饰 streetlight' },
              { text: 'I recognized Mom\'s careful handwriting.', role: 'trunk', label: '主谓宾主干' }
            ],
            trunkSummary: 'I recognized Mom\'s careful handwriting',
            modifierSummary: '两处现在分词（Picking... 与 filtering...）营造深夜静谧氛围与光线聚焦感。',
            gaokaoGrammarPoint: '句首现在分词作状语 + 句中现在分词作后置定语的双重活用'
          },
          {
            id: 'syn_2',
            sentence: 'Exhausted and irritable from a tough physics mock, I barely looked at the tired lines around her eyes.',
            zh: '刚经历完一场艰难的物理模考，我又累又烦躁，几乎没有看清她眼角疲惫的细纹。',
            segments: [
              { text: 'Exhausted and irritable from a tough physics mock,', role: 'modifier', label: '并列形容词短语前置作原因/状态状语' },
              { text: 'I barely looked at the tired lines around her eyes.', role: 'trunk', label: '主谓宾核心主干' }
            ],
            trunkSummary: 'I barely looked at the tired lines around her eyes',
            modifierSummary: '形容词短语前置直观交代主角失态发火的身心状态，与母亲疲惫眼神形成令人心疼的呼应。',
            gaokaoGrammarPoint: '形容词短语置于句首作状态与原因状语（极佳的读后续写开头句式）'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本篇为“亲情沟通与深夜和解”读后续写。前文冲突清晰：① 高三压力使“我”屡屡对母亲不耐烦，17岁生日当晚因物理模考受挫，对端来略微煮糊的长寿面的母亲口出重话；② 深夜十一点四十出来倒水，看见玻璃罩下尚带余温的面、母亲的祝福便签以及缠在碗盖边的创可贴包装纸（母亲烫伤了手）。续写须顺承悔悟心理、主动吃面行动及叩门深夜致歉实现亲情和解。',
          continuationLogic: {
            para1Lead: 'A lump formed in my throat as I stared at the note and the cooling noodles.',
            para2Lead: 'Taking a deep breath, I walked barefoot toward the hallway and knocked softly on Mom\'s door.',
            plotArc: '第一段：喉咙哽咽、热泪涌上→回想母亲接工作消息仍赶着煮面烫伤手却被自己伤心吼走→放下骄傲端起面条大口吃下（那口焦香汤底反而无比温暖）；第二段：深呼吸赤脚走到门前轻敲→母亲开门看见手中空碗与红肿拇指的互动→我低声诚恳道歉、母子相拥→领悟亲情包容与换位思考的真谛。',
            actionEmotionTemplates: [
              'Warm tears blurred the ink on the sticky note as a wave of remorse washed over my chest.（温热的泪水模糊了便签上的字迹，一阵深深的懊悔涌上我的心头。）',
              'Swallowing my foolish pride, I lifted the bowl and ate every single strand, tasting not burnt broth, but quiet love.（我放下愚蠢的骄傲端起碗，一口口吃光了每一根面条，尝到的不是焦味汤底，而是无声的深爱。）',
              'Hearing my quiet apology, Mom reached out tenderly, her gentle embrace melting away hours of silent tension.（听到我轻声的道歉，妈妈温柔地伸出手臂，轻轻一抱瞬间消融了数小时的沉默隔阂。）'
            ]
          },
          modelEssay: {
            en: `A lump formed in my throat as I stared at the note and the cooling noodles. Warm tears quickly blurred the ink as I pictured Mom juggling work messages beside the hot stove, burning her own thumb just to cook my birthday bowl. Shame and remorse flooded my chest for snapping so cruelly at the person who cared most. Swallowing my foolish pride, I lifted the glass cover, sat down at the quiet table, and picked up the chopsticks. Even slightly scorched and lukewarm, the broth tasted richer than any restaurant meal—every strand of noodles seemed wrapped in patience and unspoken affection. When the bowl stood clean, I carried it quietly to the sink and rinsed it before turning toward the hallway.

Taking a deep breath, I walked barefoot toward the hallway and knocked softly on Mom's door. Moments later, the door cracked open, revealing Mom still awake in a knit sweater, a small white bandage wrapped neatly around her left thumb. Seeing my red eyes, she reached out anxiously to touch my cheek. "Mom, I'm so sorry for yelling earlier—and thank you for the best birthday noodles," I whispered, my voice trembling slightly. A tender smile broke across her tired face as she pulled me into a warm embrace. Beneath her gentle hand patting my back, the midnight chill vanished, and I promised myself never to let exam stress blind me to love at home again.`,
            zh: `凝视着那张便签和逐渐凉下来的面条，我的喉头顿时哽咽起来。温热的泪水很快模糊了字迹，脑海里浮现出妈妈在滚烫灶台旁一边回复工作信息、一边为我煮长寿面甚至烫伤拇指的画面。想到自己竟对最疼爱我的人那样刻薄吼叫，羞愧与懊悔瞬间涌满胸口。我放下可笑的倔强与骄傲，揭开玻璃罩，在寂静的餐桌前坐下拿起筷子。哪怕略微带着焦香且只有余温，那口汤却比任何餐馆佳肴都要醇厚——每一根面条仿佛都裹着耐心与无言的深爱。吃完最后一口后，我轻手轻脚把碗端到水池边洗净，随即转身走向走廊。

我深吸一口气，光着脚走到走廊尽头，轻轻敲响了妈妈的房门。片刻后，门悄然开了一条缝，只见妈妈仍穿着针织毛衣坐在灯下没睡，左手拇指上工整地缠着一小块白色创可贴。看到我泛红的眼眶，她焦急地伸手轻触我的脸颊。“妈，对不起，晚上我不该那样冲您喊——也谢谢您，这是我吃过最好的生日面。”我轻声说道，声音微微有些发颤。她疲惫的脸上顿时绽开一抹温柔的笑意，将我拉入一个温暖的怀抱。在她轻拍我后背的手掌下，午夜的寒意悄然消散，我在心里暗暗发誓，往后再也不让备考焦虑遮住自己看见家里这份爱意的眼睛。`
          }
        },
        modelEssay: {
          en: `A lump formed in my throat as I stared at the note and the cooling noodles. Warm tears quickly blurred the ink as I pictured Mom juggling work messages beside the hot stove, burning her own thumb just to cook my birthday bowl. Shame and remorse flooded my chest for snapping so cruelly at the person who cared most. Swallowing my foolish pride, I lifted the glass cover, sat down at the quiet table, and picked up the chopsticks. Even slightly scorched and lukewarm, the broth tasted richer than any restaurant meal—every strand of noodles seemed wrapped in patience and unspoken affection. When the bowl stood clean, I carried it quietly to the sink and rinsed it before turning toward the hallway.

Taking a deep breath, I walked barefoot toward the hallway and knocked softly on Mom's door. Moments later, the door cracked open, revealing Mom still awake in a knit sweater, a small white bandage wrapped neatly around her left thumb. Seeing my red eyes, she reached out anxiously to touch my cheek. "Mom, I'm so sorry for yelling earlier—and thank you for the best birthday noodles," I whispered, my voice trembling slightly. A tender smile broke across her tired face as she pulled me into a warm embrace. Beneath her gentle hand patting my back, the midnight chill vanished, and I promised myself never to let exam stress blind me to love at home again.`,
          zh: `凝视着那张便签和逐渐凉下来的面条，我的喉头顿时哽咽起来。温热的泪水很快模糊了字迹，脑海里浮现出妈妈在滚烫灶台旁一边回复工作信息、一边为我煮长寿面甚至烫伤拇指的画面。想到自己竟对最疼爱我的人那样刻薄吼叫，羞愧与懊悔瞬间涌满胸口。我放下可笑的倔强与骄傲，揭开玻璃罩，在寂静的餐桌前坐下拿起筷子。哪怕略微带着焦香且只有余温，那口汤却比任何餐馆佳肴都要醇厚——每一根面条仿佛都裹着耐心与无言的深爱。吃完最后一口后，我轻手轻脚把碗端到水池边洗净，随即转身走向走廊。

我深吸一口气，光着脚走到走廊尽头，轻轻敲响了妈妈的房门。片刻后，门悄然开了一条缝，只见妈妈仍穿着针织毛衣坐在灯下没睡，左手拇指上工整地缠着一小块白色创可贴。看到我泛红的眼眶，她焦急地伸手轻触我的脸颊。“妈，对不起，晚上我不该那样冲您喊——也谢谢您，这是我吃过最好的生日面。”我轻声说道，声音微微有些发颤。她疲惫的脸上顿时绽开一抹温柔的笑意，将我拉入一个温暖的怀抱。在她轻拍我后背的手掌下，午夜的寒意悄然消散，我在心里暗暗发誓，往后再也不让备考焦虑遮住自己看见家里这份爱意的眼睛。`
        },
        templateFramework: [
          {
            step: '段一 · 触动落泪 + 悔悟动作 + 吃面呼应',
            pattern: 'A lump formed in my throat -> remorse flooded my chest -> Swallowing my pride, I ate the lukewarm noodles filled with unspoken affection.',
            tip: '用“创可贴+便利贴”视觉细节触发悔恨，再以安静吃光面条的动作表现态度转变。'
          },
          {
            step: '段二 · 深夜叩门 + 轻声致歉 + 拥抱升华',
            pattern: 'Knocking softly -> Mom opened the door with the bandage -> "I\'m sorry..." -> a tender embrace melted away silent tension.',
            tip: '用轻声对话和拥抱动作完成家庭和解，点出学会换位思考、珍视家人付出的主旨。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 家庭和解动作描写',
            source: '他放下骄傲主动向妈妈道歉，那一刻的拥抱消融了沉默与隔阂。',
            reference: 'He swallowed his pride and apologized to Mom first, and their embrace melted away the silent tension.',
            keyPoints: [
              { label: '放下骄傲', patterns: ['swallowed his pride', 'swallow'] },
              { label: '消融沉默隔阂', patterns: ['melted away', 'silent tension'] }
            ]
          },
          {
            directionLabel: '汉译英 · 亲情共情主旨句',
            source: '这次经历让我明白，真正成熟的成长始于学会设身处地替亲人着想。',
            reference: 'This experience taught me that real growth begins when we learn to put ourselves in our loved ones\' shoes.',
            keyPoints: [
              { label: '设身处地替人着想', patterns: ['put ourselves in', 'shoes'] },
              { label: '真正的成长', patterns: ['real growth'] }
            ]
          }
        ]
      }
    ]
  }
];
