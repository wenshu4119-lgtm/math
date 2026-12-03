// 湖北新高考英语｜2025 模拟卷（七）（八）整卷 18 篇语篇精讲数据集
export const EXAM_SETS = [
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（七）',
    source_file_name: '2025年湖北新高考英语全真模拟卷（七）精编版.docx',
    passages: [
      // 1. Reading A - culture_art
      {
        q_id: 'qb_en_hb_s07_01',
        sectionKey: 'reading_a',
        topicKey: 'culture_art',
        title: 'Four Regional Tea-Ceremony & Porcelain Galleries',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Four Regional Tea-Ceremony & Porcelain Galleries

Chinese tea culture and kiln craftsmanship have evolved side by side for over a millennium. This spring, four provincial galleries are opening interactive rooms where visitors can observe historic firing techniques and sample seasonal infusions.

Jingdezhen Blue-and-White Pavilion (Jiangxi)
Built beside an ancient Ming-era kiln site, this pavilion focuses on hand-painted cobalt motifs used on gongfu teaware. Visitors may watch master potters throw thin-walled cups on kick wheels every morning at 10:00 a.m. Admission is free with a valid ID, though the two-hour glaze-painting workshop requires a 60-yuan material fee and advance booking on the museum app.

Wuyi Rock Tea & Clay Hall (Fujian)
Set at the foot of mist-covered cliffs, this gallery pairs dark Yixing stoneware pots with roasted oolong leaves. A sensory wall explains how porous clay absorbs floral oils over years of brewing. Guided tastings run hourly from 9:30 a.m. to 4:30 p.m. Entry costs 45 yuan for adults and 20 yuan for students holding a campus card.

Longquan Celadon Tea House (Zhejiang)
Known for its jade-green glaze, Longquan celadon was once shipped along maritime trade routes. The newly restored courtyard lets guests hold replica Song-dynasty bowls to test how thick walls retain warmth during winter tea sessions. Open Tuesday through Sunday; closed Mondays for kiln maintenance. No reservation is needed for general entry, which is 30 yuan.

Dehua White Porcelain Studio (Fujian)
Often called "Blanc de Chine" in European collections, Dehua porcelain is prized for its ivory-like translucence under candlelight. On Saturday afternoons, resident artisans demonstrate carving bamboo patterns onto unbaked teapots. General admission is 25 yuan, and children under 12 enter free when accompanied by an adult.

21. Which gallery offers free general admission?
A. Jingdezhen Blue-and-White Pavilion.
B. Wuyi Rock Tea & Clay Hall.
C. Longquan Celadon Tea House.
D. Dehua White Porcelain Studio.

22. What can visitors do at Longquan Celadon Tea House?
A. Paint cobalt motifs on thin-walled cups.
B. Compare roasted oolong leaves in clay pots.
C. Test how Song-style bowls keep tea warm.
D. Carve bamboo designs on Saturday afternoons.

23. What do Wuyi Rock Tea & Clay Hall and Dehua White Porcelain Studio have in common?
A. Both remain closed every Monday.
B. Both are located in Fujian Province.
C. Both require reservations via a mobile app.
D. Both charge 20 yuan for student visitors.`,
        sentences: [
          {
            id: 's_1',
            en: 'Chinese tea culture and kiln craftsmanship have evolved side by side for over a millennium.',
            zh: '中国茶文化与窑炉制瓷工艺已并肩演进了逾千年之久。',
            highlightWords: ['craftsmanship', 'evolve', 'millennium']
          },
          {
            id: 's_2',
            en: 'Built beside an ancient Ming-era kiln site, this pavilion focuses on hand-painted cobalt motifs used on gongfu teaware.',
            zh: '这座展馆建于一处明代古窑遗址旁，重点呈现功夫茶具上手绘青花纹饰。',
            highlightWords: ['motif', 'teaware']
          },
          {
            id: 's_3',
            en: 'Admission is free with a valid ID, though the two-hour glaze-painting workshop requires a 60-yuan material fee and advance booking on the museum app.',
            zh: '凭有效身份证件可免费入馆参观，但两小时的釉上彩绘体验坊需缴纳 60 元材料费，并在博物馆应用程序上提前预约。',
            highlightWords: ['admission', 'booking']
          },
          {
            id: 's_4',
            en: 'A sensory wall explains how porous clay absorbs floral oils over years of brewing.',
            zh: '一面感官体验墙阐释了多孔陶土如何在长年冲泡中吸收茶汤花香油脂。',
            highlightWords: ['porous', 'absorb', 'brewing']
          },
          {
            id: 's_5',
            en: 'The newly restored courtyard lets guests hold replica Song-dynasty bowls to test how thick walls retain warmth during winter tea sessions.',
            zh: '新近修缮的庭院让访客可以手捧宋代茶碗复刻品，亲身感受厚胎器壁如何在冬日茶会中锁住温热。',
            highlightWords: ['restore', 'replica', 'retain']
          },
          {
            id: 's_6',
            en: 'Often called "Blanc de Chine" in European collections, Dehua porcelain is prized for its ivory-like translucence under candlelight.',
            zh: '德化白瓷在欧洲馆藏中常被称为“中国白”，因其烛光下如象牙般的温润透光性而备受珍视。',
            highlightWords: ['prize', 'translucence']
          }
        ],
        vocabNetwork: [
          {
            word: 'craftsmanship',
            phonetic: '/ˈkrɑːftsmənʃɪp/',
            textbookRef: '人教版选修四 Unit 4 P38',
            polysemyAndPos: 'n. 技艺，精湛工艺；匠心手艺',
            wordFamily: 'craft n. 手艺 / v. 精制 → craftsman n. 工匠 → craftsmanship n. 工艺水准',
            confusable: { pairs: 'craftsmanship / workmanship', mnemonic: 'craftsmanship 强调艺术级匠心设计；workmanship 侧重普通施工做工质量' },
            synonyms: 'artistry, skill, mastery',
            antonyms: 'clumsiness, roughness',
            collocations: 'exquisite craftsmanship; kiln craftsmanship'
          },
          {
            word: 'admission',
            phonetic: '/ədˈmɪʃn/',
            textbookRef: '人教版必修三 Unit 3 P32',
            polysemyAndPos: 'n. 入场费，准许进入；承认（熟词生义：博物馆门票/入学录取）',
            wordFamily: 'admit v. 准许进入；承认 → admission n. 门票/准入 → admissible adj. 可容许的',
            confusable: { pairs: 'admission / permission', mnemonic: 'ad- 向里 + miss 送 → 允许进入场所或大学；per- 穿过 → 书面或口头许可' },
            synonyms: 'entry, entrance fee, access',
            antonyms: 'exclusion, denial, refusal',
            collocations: 'free admission; general admission'
          },
          {
            word: 'absorb',
            phonetic: '/əbˈzɔːb/',
            textbookRef: '人教版选修一 Unit 1 P2',
            polysemyAndPos: 'v. 吸收（液体/热量/知识）；吸引全部注意力',
            wordFamily: 'absorb v. → absorbed adj. 全神贯注的 → absorption n. 吸收；专注',
            confusable: { pairs: 'absorb / adsorb', mnemonic: 'ab- 深入内部吸收（海绵吸水）；ad- 附着在表面吸附' },
            synonyms: 'soak up, take in, assimilate',
            antonyms: 'release, emit, discharge',
            collocations: 'absorb floral oils; be absorbed in craftsmanship'
          },
          {
            word: 'restore',
            phonetic: '/rɪˈstɔː(r)/',
            textbookRef: '人教版必修二 Unit 1 P4',
            polysemyAndPos: 'v. 修复（古建/文物）；恢复（健康/秩序）',
            wordFamily: 'restore v. → restoration n. 修复工程 → restorative adj. 恢复活力的',
            confusable: { pairs: 'restore / store', mnemonic: 're- 重新 + store 存放 → 把损坏之物修回原貌；store 仅指储存' },
            synonyms: 'renovate, repair, revive',
            antonyms: 'damage, ruin, neglect',
            collocations: 'restore an ancient courtyard; restore cultural relics'
          },
          {
            word: 'retain',
            phonetic: '/rɪˈteɪn/',
            textbookRef: '人教版选修二 Unit 3 P27',
            polysemyAndPos: 'v. 保留，保持（热量/水分/记忆）',
            wordFamily: 'retain v. → retention n. 保留，记忆力 → retentive adj. 记性好的',
            confusable: { pairs: 'retain / attain / obtain', mnemonic: 're- 往回握住（保留）；at- 朝向达成（达到）；ob- 拿到手（获得）' },
            synonyms: 'preserve, keep, hold',
            antonyms: 'lose, release, forfeit',
            collocations: 'retain warmth; retain traditional features'
          },
          {
            word: 'prize',
            phonetic: '/praɪz/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'v. 珍视，高度评价（熟词生义）；n. 奖品，奖项',
            wordFamily: 'prize n./v. → priceless adj. 无价的',
            confusable: { pairs: 'prize / praise', mnemonic: 'prize 作动词表“珍视看重”；praise 表示“口头表扬赞美”' },
            synonyms: 'treasure, value, cherish',
            antonyms: 'undervalue, despise, overlook',
            collocations: 'be prized for translucence; highly prized collection'
          },
          {
            word: 'accompany',
            phonetic: '/əˈkʌmpəni/',
            textbookRef: '人教版选修一 Unit 3 P26',
            polysemyAndPos: 'v. 陪同，伴随；为……伴奏',
            wordFamily: 'company n. 陪伴 → accompany v. 陪同 → accompaniment n. 伴奏；伴随物',
            confusable: { pairs: 'accompany / companion', mnemonic: 'accompany 是动词“陪伴”；companion 是名词“同伴”' },
            synonyms: 'escort, attend, go with',
            antonyms: 'abandon, desert, leave alone',
            collocations: 'be accompanied by an adult; accompany tea tasting with music'
          },
          {
            word: 'evolve',
            phonetic: '/ɪˈvɒlv/',
            textbookRef: '人教版选修三 Unit 2 P16',
            polysemyAndPos: 'v. 逐步演变，进化，发展',
            wordFamily: 'evolve v. → evolution n. 演变，进化 → evolutionary adj. 演进的',
            confusable: { pairs: 'evolve / revolve / involve', mnemonic: 'e- 向外展开（演进）；re- 反复绕圈（旋转）；in- 卷入其中（牵涉）' },
            synonyms: 'develop, progress, unfold',
            antonyms: 'stagnate, regress, decline',
            collocations: 'evolve side by side; evolve into a refined art'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Built beside an ancient Ming-era kiln site, this pavilion focuses on hand-painted cobalt motifs used on gongfu teaware.',
            zh: '这座展馆建于一处明代古窑遗址旁，重点呈现功夫茶具上手绘青花纹饰。',
            segments: [
              { text: 'Built beside an ancient Ming-era kiln site,', role: 'nonfinite', label: '过去分词短语作地点/背景状语' },
              { text: 'this pavilion focuses on hand-painted cobalt motifs', role: 'trunk', label: '主句核心主干' },
              { text: 'used on gongfu teaware.', role: 'modifier', label: '过去分词短语作后置定语' }
            ],
            trunkSummary: 'this pavilion focuses on hand-painted cobalt motifs',
            modifierSummary: '句首 Built... 与句尾 used... 均为过去分词短语，分别与 pavilion 和 motifs 构成被动逻辑。',
            gaokaoGrammarPoint: '过去分词短语作状语与后置定语（高频非谓语考点）',
            miniDrill: {
              prompt: '找出句中唯一充当谓语的动词，并说明 Built 和 used 为何都用过去分词。',
              answer: '谓语动词为 focuses；pavilion 与 build 为被动关系，motifs 与 use 为被动关系。',
              tip: '先排除被动含义的分词，锁定单数第三人称主语后的时态谓语。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'The newly restored courtyard lets guests hold replica Song-dynasty bowls to test how thick walls retain warmth during winter tea sessions.',
            zh: '新近修缮的庭院让访客可以手捧宋代茶碗复刻品，亲身感受厚胎器壁如何在冬日茶会中锁住温热。',
            segments: [
              { text: 'The newly restored courtyard lets guests hold replica Song-dynasty bowls', role: 'trunk', label: '主干（make/let + 宾语 + 不带to不定式）' },
              { text: 'to test', role: 'nonfinite', label: '不定式作目的状语' },
              { text: 'how thick walls retain warmth during winter tea sessions.', role: 'clause', label: 'how 引导的宾语从句' }
            ],
            trunkSummary: 'The courtyard lets guests hold bowls to test how walls retain warmth.',
            modifierSummary: 'newly restored 为副词修饰过去分词作前置定语，to test 后接方式疑问词 how 引导宾语从句。',
            gaokaoGrammarPoint: '使役动词 let + 省略 to 的不定式补语 + how 引导宾语从句',
            miniDrill: {
              prompt: '说出 hold 前为何不加 to，以及 how 从句在句中充当什么成分。',
              answer: 'let sb. do sth. 固定接不带 to 的不定式；how 从句作动词 test 的宾语。',
              tip: '使役动词 let/make/have 主动语态中宾补省去 to。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Often called "Blanc de Chine" in European collections, Dehua porcelain is prized for its ivory-like translucence under candlelight.',
            zh: '德化白瓷在欧洲馆藏中常被称为“中国白”，因其烛光下如象牙般的温润透光性而备受珍视。',
            segments: [
              { text: 'Often called "Blanc de Chine" in European collections,', role: 'nonfinite', label: '过去分词短语作称谓背景状语' },
              { text: 'Dehua porcelain is prized for its ivory-like translucence', role: 'trunk', label: '主句被动谓语主干' },
              { text: 'under candlelight.', role: 'modifier', label: '介词短语作条件/情境状语' }
            ],
            trunkSummary: 'Dehua porcelain is prized for its translucence.',
            modifierSummary: '句首 Often called... 表“常被称为……”，主干使用被动语态 is prized for。',
            gaokaoGrammarPoint: '过去分词作状语 + be prized for 熟词生义搭配',
            miniDrill: {
              prompt: '将句首分词短语还原为时间/让步状语从句，并解释 prized 的词义。',
              answer: 'Although/As it is often called "Blanc de Chine"...；prized 在此处意为“被珍视、被看重”。',
              tip: '注意高频名词 prize 转作及物动词表“珍视”。'
            }
          }
        ],
        questions: [
          {
            qNo: 21,
            typeTag: '细节理解',
            stem: '21. Which gallery offers free general admission?\nA. Jingdezhen Blue-and-White Pavilion.\nB. Wuyi Rock Tea & Clay Hall.\nC. Longquan Celadon Tea House.\nD. Dehua White Porcelain Studio.',
            options: [
              'A. Jingdezhen Blue-and-White Pavilion.',
              'B. Wuyi Rock Tea & Clay Hall.',
              'C. Longquan Celadon Tea House.',
              'D. Dehua White Porcelain Studio.'
            ],
            answer: 'A',
            evidenceQuote: 'Admission is free with a valid ID, though the two-hour glaze-painting workshop requires a 60-yuan material fee...',
            paraphraseMap: 'free general admission ↔ Admission is free with a valid ID',
            distractors: 'B 项成人 45 元、学生 20 元；C 项常规票价 30 元；D 项普通门票 25 元（仅 12 岁以下儿童免票）。',
            analysis: '由 Jingdezhen Blue-and-White Pavilion 段落中的 “Admission is free with a valid ID” 可知，景德镇青花馆凭有效身份证件免费入场，其余三馆均明确标注了常规门票价格，故选 A。'
          },
          {
            qNo: 22,
            typeTag: '细节理解',
            stem: '22. What can visitors do at Longquan Celadon Tea House?\nA. Paint cobalt motifs on thin-walled cups.\nB. Compare roasted oolong leaves in clay pots.\nC. Test how Song-style bowls keep tea warm.\nD. Carve bamboo designs on Saturday afternoons.',
            options: [
              'A. Paint cobalt motifs on thin-walled cups.',
              'B. Compare roasted oolong leaves in clay pots.',
              'C. Test how Song-style bowls keep tea warm.',
              'D. Carve bamboo designs on Saturday afternoons.'
            ],
            answer: 'C',
            evidenceQuote: 'The newly restored courtyard lets guests hold replica Song-dynasty bowls to test how thick walls retain warmth during winter tea sessions.',
            paraphraseMap: 'keep tea warm ↔ retain warmth during winter tea sessions',
            distractors: 'A 项属于景德镇展馆的青花彩绘；B 项属于武夷岩茶展馆；D 项属于德化白瓷工作室。',
            analysis: '龙泉青瓷茶室段落指出，访客可手捧宋代复刻茶碗体验厚胎如何保暖（retain warmth），对应 C 项 keep tea warm，其余选项均为张冠李戴。'
          },
          {
            qNo: 23,
            typeTag: '细节对比',
            stem: '23. What do Wuyi Rock Tea & Clay Hall and Dehua White Porcelain Studio have in common?\nA. Both remain closed every Monday.\nB. Both are located in Fujian Province.\nC. Both require reservations via a mobile app.\nD. Both charge 20 yuan for student visitors.',
            options: [
              'A. Both remain closed every Monday.',
              'B. Both are located in Fujian Province.',
              'C. Both require reservations via a mobile app.',
              'D. Both charge 20 yuan for student visitors.'
            ],
            answer: 'B',
            evidenceQuote: 'Wuyi Rock Tea & Clay Hall (Fujian) ... Dehua White Porcelain Studio (Fujian)',
            paraphraseMap: 'located in Fujian Province ↔ (Fujian)',
            distractors: 'A 项仅在龙泉青瓷茶室提及周—闭馆；C 项仅景德镇彩绘工坊需在 App 预约；D 项 20 元学生票仅在武夷岩茶馆提及。',
            analysis: '两座展馆标题末尾均标明位于福建（Fujian），因此共同点为 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 文化工艺遗产',
            source: '这些精心修缮的古窑展馆为传统制瓷技艺注入了新的生机。',
            reference: 'These carefully restored ancient kiln galleries breathe new life into traditional porcelain craftsmanship.',
            keyPoints: [
              { label: 'breathe new life into', patterns: ['breathe new life into'] },
              { label: 'craftsmanship', patterns: ['craftsmanship'] }
            ]
          },
          {
            directionLabel: '汉译英 · 跨文化理解',
            source: '通过亲手体验宋代茶碗与品茗，中外访客能够更好地促进跨文化理解。',
            reference: 'By holding Song-style tea bowls and tasting seasonal tea in person, domestic and international visitors can better promote cross-cultural understanding.',
            keyPoints: [
              { label: 'promote cross-cultural understanding', patterns: ['cross-cultural understanding'] }
            ]
          }
        ]
      },

      // 2. Reading B - family_emotion
      {
        q_id: 'qb_en_hb_s07_02',
        sectionKey: 'reading_b',
        topicKey: 'family_emotion',
        title: 'Finding Grandmother\'s Handwritten Recipe Notebook in the Attic',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

When my mother decided to downsize from our old two-story house into a smaller apartment, sorting the dusty attic became my weekend assignment. For months, Mom and I had barely spoken beyond polite reminders about bills and grocery lists, a quiet distance lingering since I quit my stable accounting job to open a neighborhood bakery.

Up in the dim light beneath the sloping roof, cardboard boxes smelled faintly of dried cedar. Near the back corner, wedged behind a rusted sewing machine, I lifted a cloth-bound notebook whose spine was held together with faded masking tape. Inside, the pages were stained with sesame oil and dusted with dried flour. Every sheet carried my late grandmother's neat fountain-pen handwriting.

I turned the pages slowly. Alongside measurements for steamed rice cakes and walnut cookies, Grandma had scribbled tiny personal notes in the margins: "Use two spoons less sugar for Grandpa's tea," or "Let the dough rest longer when rain makes the kitchen damp." On the final page, dated just weeks before she passed away, a line caught my breath: "Mei has steady hands and a patient heart—she will feed people well if she trusts her own fire."

Mei was my mother's childhood name. Carrying the notebook downstairs, I found Mom kneeling beside taped cartons in the living room. Without a word, I placed the worn book on her lap. She traced the faded ink with trembling fingertips, her shoulders softening as she read the final note aloud.

"She always wanted me to open a small tea shop," Mom whispered, looking up with glistening eyes. "I was too afraid of failing, so I chose the safest desk job I could find—and maybe I projected that same fear onto you." That evening, for the first time in nearly a year, we stood side by side at the stove, measuring flour from Grandma's stained pages and letting the warm aroma of toasted walnuts fill the quiet kitchen.

24. Why did a quiet distance exist between the author and her mother?
A. They disagreed on selling the old family house.
B. The author left a secure job to run a bakery.
C. The mother forgot to pass down Grandma's recipes.
D. They rarely had time to clean the attic together.

25. What does the underlined word "scribbled" in Paragraph 3 probably mean?
A. Erased carelessly.
B. Copied formally.
C. Written casually in small notes.
D. Hidden beneath kitchen stains.

26. How did the mother feel after reading Grandmother's final note?
A. Regretful yet deeply moved toward understanding.
B. Disappointed that her daughter had changed careers.
C. Relieved that the bakery was finally making a profit.
D. Anxious about packing the remaining boxes on time.

27. What is the best title for the passage?
A. Sorting Out an Old Attic
B. The Secret to Perfect Walnut Cookies
C. Warmth Found Between Flour-Dusted Pages
D. A Brave Switch from Accounting to Business`,
        sentences: [
          {
            id: 's_1',
            en: 'For months, Mom and I had barely spoken beyond polite reminders about bills and grocery lists, a quiet distance lingering since I quit my stable accounting job to open a neighborhood bakery.',
            zh: '好几个月来，妈妈和我除了礼貌地提醒彼此水电账单与采购清单外几乎无话可说；自从我辞去稳定的会计工作、在社区开起烘焙坊，一种静默的隔阂便一直萦绕在我们之间。',
            highlightWords: ['linger', 'stable', 'distance']
          },
          {
            id: 's_2',
            en: 'Near the back corner, wedged behind a rusted sewing machine, I lifted a cloth-bound notebook whose spine was held together with faded masking tape.',
            zh: '在靠近后墙的角落，一台生锈缝纫机的后面夹着一本布面笔记本，书脊用褪色的美纹纸胶带勉强粘在一起。',
            highlightWords: ['wedge', 'spine', 'faded']
          },
          {
            id: 's_3',
            en: 'Alongside measurements for steamed rice cakes and walnut cookies, Grandma had scribbled tiny personal notes in the margins.',
            zh: '在米糕与核桃酥的配料比例旁，外婆在页边空白处随手写下了许多细碎而贴心的批注。',
            highlightWords: ['measurement', 'scribble', 'margin']
          },
          {
            id: 's_4',
            en: 'She traced the faded ink with trembling fingertips, her shoulders softening as she read the final note aloud.',
            zh: '她用微微颤抖的指尖轻抚着褪色的墨迹，当她轻声读出最后那行字时，紧绷的双肩渐渐松弛下来。',
            highlightWords: ['trace', 'trembling', 'soften']
          },
          {
            id: 's_5',
            en: 'I was too afraid of failing, so I chose the safest desk job I could find—and maybe I projected that same fear onto you.',
            zh: '我当时太害怕失败，所以选了能找到的最稳妥的坐班工作——也许我把同样的恐惧投射到了你身上。',
            highlightWords: ['project', 'fear']
          },
          {
            id: 's_6',
            en: 'That evening, for the first time in nearly a year, we stood side by side at the stove, measuring flour from Grandma\'s stained pages.',
            zh: '那天傍晚，近一年来头一次，我们并肩站在灶台前，照着外婆沾满油渍的书页量取面粉。',
            highlightWords: ['stove', 'measure']
          }
        ],
        vocabNetwork: [
          {
            word: 'linger',
            phonetic: '/ˈlɪŋɡə(r)/',
            textbookRef: '人教版选修四 Unit 1 P8',
            polysemyAndPos: 'v. 久留，徘徊不散；拖延',
            wordFamily: 'linger v. → lingering adj. 挥之不去的，持续的',
            confusable: { pairs: 'linger / wander', mnemonic: 'linger 强调舍不得走或情绪久久不散；wander 指漫无目的地闲逛走神' },
            synonyms: 'persist, remain, stay on',
            antonyms: 'vanish, fade immediately, depart',
            collocations: 'a quiet distance lingering; linger over tea'
          },
          {
            word: 'stain',
            phonetic: '/steɪn/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'v. 沾染，弄脏；n. 污渍，印迹',
            wordFamily: 'stain v./n. → stained adj. 留有斑迹的 → stainless adj. 不锈的，无瑕的',
            confusable: { pairs: 'stain / strain', mnemonic: 'stain 无 r，表“油渍/染色”；strain 多了 r，表“拉紧/劳损/压力”' },
            synonyms: 'spot, mark, smudge',
            antonyms: 'cleanse, polish, purify',
            collocations: 'pages stained with sesame oil; tear-stained cheek'
          },
          {
            word: 'margin',
            phonetic: '/ˈmɑːdʒɪn/',
            textbookRef: '人教版选修二 Unit 1 P5',
            polysemyAndPos: 'n. 页边空白；边缘；利润幅度/余地',
            wordFamily: 'margin n. → marginal adj. 微小的，边缘的 → marginally adv. 略微地',
            confusable: { pairs: 'margin / edge', mnemonic: 'margin 专指书页空白边或安全余地；edge 指物体刀口或悬崖边' },
            synonyms: 'border, edge, space',
            antonyms: 'center, core, interior',
            collocations: 'scribble notes in the margins; narrow margin'
          },
          {
            word: 'trace',
            phonetic: '/treɪs/',
            textbookRef: '人教版必修二 Unit 4 P40',
            polysemyAndPos: 'v. 轻描/用指尖轻划；追溯源头；n. 痕迹',
            wordFamily: 'trace v./n. → traceable adj. 可追溯的 → traceless adj. 无影无踪的',
            confusable: { pairs: 'trace / track', mnemonic: 'trace 偏重细微痕迹或指尖沿线条描摹；track 偏重持续追踪行踪或跑道' },
            synonyms: 'outline, follow, track',
            antonyms: 'ignore, overlook',
            collocations: 'trace faded ink; trace back to childhood'
          },
          {
            word: 'tremble',
            phonetic: '/ˈtrembl/',
            textbookRef: '人教版选修一 Unit 4 P39',
            polysemyAndPos: 'v. 颤抖，哆嗦（因激动/紧张/寒冷）',
            wordFamily: 'tremble v./n. → trembling adj. 颤抖的',
            confusable: { pairs: 'tremble / tumble', mnemonic: 'tremble 因情绪或寒意微微发抖；tumble 指失足跌落或翻滚' },
            synonyms: 'shake, quiver, shiver',
            antonyms: 'steady, stabilize, calm',
            collocations: 'trembling fingertips; tremble with emotion'
          },
          {
            word: 'project',
            phonetic: '/prəˈdʒekt/',
            textbookRef: '人教版选修三 Unit 5 P52',
            polysemyAndPos: 'v. 投射（情感/光影）；预测；n. /ˈprɒdʒekt/ 项目，课题',
            wordFamily: 'project v./n. → projection n. 投射，心理投射',
            confusable: { pairs: 'project / protect', mnemonic: 'pro- 向前 + ject 扔 → 投射出去；pro- 在前 + tect 遮盖 → 保护' },
            synonyms: 'transfer, cast, reflect',
            antonyms: 'absorb, withhold',
            collocations: 'project fear onto someone; community project'
          },
          {
            word: 'damp',
            phonetic: '/dæmp/',
            textbookRef: '人教版必修三 Unit 1 P6',
            polysemyAndPos: 'adj. 潮湿的，微湿的；v. 弄湿；削弱热情',
            wordFamily: 'damp adj./v. → dampen v. 润湿；泼冷水（使沮丧）',
            confusable: { pairs: 'damp / dump', mnemonic: 'damp 潮湿；dump 倾倒垃圾或彻底抛弃' },
            synonyms: 'moist, humid, misty',
            antonyms: 'dry, arid, crisp',
            collocations: 'make the kitchen damp; damp autumn air'
          },
          {
            word: 'fade',
            phonetic: '/feɪd/',
            textbookRef: '人教版必修二 Unit 5 P52',
            polysemyAndPos: 'v. 褪色，逐渐消逝，变淡',
            wordFamily: 'fade v. → faded adj. 褪色的；陈旧的',
            confusable: { pairs: 'fade / shade', mnemonic: 'fade 色彩或声音变淡消失；shade 指阴凉处或遮光' },
            synonyms: 'dim, pale, vanish',
            antonyms: 'brighten, intensify, deepen',
            collocations: 'faded masking tape; memories never fade'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'For months, Mom and I had barely spoken beyond polite reminders about bills and grocery lists, a quiet distance lingering since I quit my stable accounting job to open a neighborhood bakery.',
            zh: '好几个月来，妈妈和我除了礼貌地提醒彼此水电账单与采购清单外几乎无话可说；自从我辞去稳定的会计工作、在社区开起烘焙坊，一种静默的隔阂便一直萦绕在我们之间。',
            segments: [
              { text: 'For months, Mom and I had barely spoken beyond polite reminders about bills and grocery lists,', role: 'trunk', label: '主句（过去完成时体现持续状态）' },
              { text: 'a quiet distance lingering', role: 'nonfinite', label: '独立主格结构作伴随状态' },
              { text: 'since I quit my stable accounting job to open a neighborhood bakery.', role: 'clause', label: 'since 引导时间/原因状语从句' }
            ],
            trunkSummary: 'Mom and I had barely spoken, with a quiet distance lingering.',
            modifierSummary: '名词短语 a quiet distance + 现在分词 lingering 构成典型独立主格，生动烘托母女间的微妙冷战气氛。',
            gaokaoGrammarPoint: '独立主格结构（名词 + 现在分词）作伴随状语（读后续写加分结构）',
            miniDrill: {
              prompt: '将独立主格结构 a quiet distance lingering 改写为由 with 引导的复合结构。',
              answer: 'with a quiet distance lingering since I quit my stable accounting job...',
              tip: '独立主格前加上介词 with 即可转为常见的 with 复合结构。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Near the back corner, wedged behind a rusted sewing machine, I lifted a cloth-bound notebook whose spine was held together with faded masking tape.',
            zh: '在靠近后墙的角落，一台生锈缝纫机的后面夹着一本布面笔记本，书脊用褪色的美纹纸胶带勉强粘在一起。',
            segments: [
              { text: 'Near the back corner, wedged behind a rusted sewing machine,', role: 'nonfinite', label: '地点状语及过去分词修饰语' },
              { text: 'I lifted a cloth-bound notebook', role: 'trunk', label: '主句核心主谓宾' },
              { text: 'whose spine was held together with faded masking tape.', role: 'clause', label: 'whose 引导定语从句修饰 notebook' }
            ],
            trunkSummary: 'I lifted a cloth-bound notebook.',
            modifierSummary: 'whose 在定语从句中作定语修饰 spine，相当于 the spine of which。',
            gaokaoGrammarPoint: 'whose 引导限制性定语从句（名词所有格关系）',
            miniDrill: {
              prompt: '把 whose spine 替换为 of which 结构，保持句意不变。',
              answer: 'the spine of which was held together with faded masking tape',
              tip: '指代物的“……的……”可用 whose + n. 或 the + n. + of which。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'She traced the faded ink with trembling fingertips, her shoulders softening as she read the final note aloud.',
            zh: '她用微微颤抖的指尖轻抚着褪色的墨迹，当她轻声读出最后那行字时，紧绷的双肩渐渐松弛下来。',
            segments: [
              { text: 'She traced the faded ink with trembling fingertips,', role: 'trunk', label: '主句动作描写' },
              { text: 'her shoulders softening', role: 'nonfinite', label: '独立主格结构描写神态与肢体松弛' },
              { text: 'as she read the final note aloud.', role: 'clause', label: 'as 引导时间状语从句' }
            ],
            trunkSummary: 'She traced the ink, her shoulders softening.',
            modifierSummary: '动作 + 细节（with trembling fingertips）+ 肢体变化（her shoulders softening）构成细腻温情画面。',
            gaokaoGrammarPoint: '独立主格结构刻画人物神态微变化',
            miniDrill: {
              prompt: '说明 her shoulders softening 中为何用 softening 而非 softened。',
              answer: 'soften 在此作不及物动词表“逐渐松弛/柔和”，shoulders 与 soften 为主动关系。',
              tip: '注意表达情绪或姿态缓和时，soften 常用主动现在分词表渐进过程。'
            }
          }
        ],
        questions: [
          {
            qNo: 24,
            typeTag: '细节理解',
            stem: '24. Why did a quiet distance exist between the author and her mother?\nA. They disagreed on selling the old family house.\nB. The author left a secure job to run a bakery.\nC. The mother forgot to pass down Grandma\'s recipes.\nD. They rarely had time to clean the attic together.',
            options: [
              'A. They disagreed on selling the old family house.',
              'B. The author left a secure job to run a bakery.',
              'C. The mother forgot to pass down Grandma\'s recipes.',
              'D. They rarely had time to clean the attic together.'
            ],
            answer: 'B',
            evidenceQuote: '...a quiet distance lingering since I quit my stable accounting job to open a neighborhood bakery.',
            paraphraseMap: 'left a secure job ↔ quit my stable accounting job',
            distractors: 'A 项并未提及卖房争议，母亲是主动缩小住房搬入公寓；C、D 均非隔阂原因。',
            analysis: '第一段明确指出，自从作者辞去稳定的会计工作（stable accounting job）开社区烘焙坊后，母女间便出现隔阂，B 项精确同义改写。'
          },
          {
            qNo: 25,
            typeTag: '词义猜测',
            stem: '25. What does the underlined word "scribbled" in Paragraph 3 probably mean?\nA. Erased carelessly.\nB. Copied formally.\nC. Written casually in small notes.\nD. Hidden beneath kitchen stains.',
            options: [
              'A. Erased carelessly.',
              'B. Copied formally.',
              'C. Written casually in small notes.',
              'D. Hidden beneath kitchen stains.'
            ],
            answer: 'C',
            evidenceQuote: 'Alongside measurements for steamed rice cakes and walnut cookies, Grandma had scribbled tiny personal notes in the margins: "Use two spoons less sugar for Grandpa\'s tea"...',
            paraphraseMap: 'scribbled tiny personal notes in the margins ↔ 随手在页边写下贴心小字',
            distractors: 'A 项“擦掉”与后文能读到具体批注矛盾；B 项“正式抄写”与随手批注语境不符；D 项混淆了前文沾有油渍的描述。',
            analysis: '由宾语 tiny personal notes 和地点 in the margins 以及冒号后的贴心提醒可知，scribbled 意为“随手写下、潦草记下”，故选 C。'
          },
          {
            qNo: 26,
            typeTag: '情感推理',
            stem: '26. How did the mother feel after reading Grandmother\'s final note?\nA. Regretful yet deeply moved toward understanding.\nB. Disappointed that her daughter had changed careers.\nC. Relieved that the bakery was finally making a profit.\nD. Anxious about packing the remaining boxes on time.',
            options: [
              'A. Regretful yet deeply moved toward understanding.',
              'B. Disappointed that her daughter had changed careers.',
              'C. Relieved that the bakery was finally making a profit.',
              'D. Anxious about packing the remaining boxes on time.'
            ],
            answer: 'A',
            evidenceQuote: 'She traced the faded ink with trembling fingertips, her shoulders softening... "I was too afraid of failing, so I chose the safest desk job I could find—and maybe I projected that same fear onto you."',
            paraphraseMap: 'glistening eyes + shoulders softening + projected that same fear ↔ 既懊悔自省又深受触动、走向和解',
            distractors: 'B 项与母女最后并肩下厨、解开心结相反；C 项文中未提烘焙坊盈利；D 项打包焦虑并非此刻核心情感。',
            analysis: '母亲读完留言后眼泛泪光、肩膀放松，并坦诚自己当年因怕失败而选了稳妥工作、错把恐惧投射给了女儿，体现出既愧疚自省又深感触动与理解的心境，故选 A。'
          },
          {
            qNo: 27,
            typeTag: '主旨标题',
            stem: '27. What is the best title for the passage?\nA. Sorting Out an Old Attic\nB. The Secret to Perfect Walnut Cookies\nC. Warmth Found Between Flour-Dusted Pages\nD. A Brave Switch from Accounting to Business',
            options: [
              'A. Sorting Out an Old Attic',
              'B. The Secret to Perfect Walnut Cookies',
              'C. Warmth Found Between Flour-Dusted Pages',
              'D. A Brave Switch from Accounting to Business'
            ],
            answer: 'C',
            evidenceQuote: 'Inside, the pages were stained with sesame oil and dusted with dried flour... we stood side by side at the stove, measuring flour from Grandma\'s stained pages...',
            paraphraseMap: 'Flour-Dusted Pages（沾满面粉的食谱书页）承载祖孙三代的温情与母女和解（Warmth Found）',
            distractors: 'A 项仅覆盖开头场景；B 项断章取义；D 项偏离家庭亲情和解的核心主旨。',
            analysis: '全文以外婆沾满面粉的手写食谱本为线索，串起三代女性的梦想与母女冰释前嫌的亲情回暖，C 项既有画面感又高度凝练主题。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 家庭情感和解',
            source: '那本沾满面粉的手写笔记消融了母女俩数月来积累的沉默隔阂。',
            reference: 'The flour-dusted handwritten notebook melted away months of silent tension between mother and daughter.',
            keyPoints: [
              { label: 'melt away months of silent tension', patterns: ['melt away', 'silent tension'] }
            ]
          },
          {
            directionLabel: '汉译英 · 共情换位思考',
            source: '只有当我们学会设身处地替亲人着想，误解才会化作由衷的理解。',
            reference: 'Only when we learn to put ourselves in our loved ones\' shoes can misunderstanding turn into heartfelt compassion.',
            keyPoints: [
              { label: 'put oneself in another\'s shoes', patterns: ['shoes'] }
            ]
          }
        ]
      },

      // 3. Reading C - tech_innovation
      {
        q_id: 'qb_en_hb_s07_03',
        sectionKey: 'reading_c',
        topicKey: 'tech_innovation',
        title: 'Passive Radiative Cooling Paint Inspired by Silver Ants',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

During midday in the Sahara Desert, sand temperatures easily climb above 60 degrees Celsius, driving almost every insect underground. Yet the Saharan silver ant thrives in the open sun. For years, biologists wondered how so tiny a creature could survive heat that kills most lizards within minutes. High-resolution imaging eventually revealed an elegant armor: densely packed, triangular silver hairs covering the ant's upper body.

Those microscopic triangles perform two optical tricks at once. First, they act like tiny mirrors, bouncing back most incoming sunlight before it can warm the ant's tissues. Second, they help the insect emit its own internal body heat directly out into the cold sky as mid-infrared waves—a natural channel through which Earth's atmosphere lets heat escape into space without warming the air along the way.

Inspired by this desert survivor, materials engineers have developed ultra-white passive radiative cooling paints that cool rooftops below surrounding air temperatures without consuming a single watt of electricity. By suspending precisely sized barium sulfate particles inside a thin polymer coating, researchers replicated the silver ant's dual strategy: reflecting over 97 percent of solar rays while radiating thermal energy straight through the atmospheric window.

In field tests on sunny warehouse roofs, surfaces brushed with the new paint stayed roughly five degrees cooler than ambient air at noon, cutting peak air-conditioning demand by nearly a quarter. Unlike conventional white paints, which absorb ultraviolet light and warm up under direct sun, the bio-inspired formula stays chilly to the touch even in July.

Still, moving from lab panels to whole cities faces practical hurdles. City dust, bird droppings, and soot gradually dull the ultra-white finish, weakening its reflectivity within a single rainy season. Furthermore, coatings designed to shed heat year-round can unintentionally increase winter heating bills in northern latitudes. To overcome both barriers, teams are now testing self-cleaning nano-textures alongside temperature-sensitive switches that reflect sunlight in summer yet retain indoor warmth when winter arrives.

28. How do the triangular hairs help Saharan silver ants survive midday heat?
A. They trap cool air underneath the ants' legs.
B. They convert solar light into chemical energy.
C. They reflect sunlight while radiating body heat away.
D. They absorb moisture from dry desert sand.

29. What makes the new paint outperform conventional white paints?
A. It requires very little electricity to run.
B. It uses larger polymer layers to block noise.
C. It prevents ultraviolet absorption and stays below air temperature.
D. It warms up roofs evenly across all four seasons.

30. What is a major challenge for applying the cooling paint in northern cities?
A. Barium sulfate particles dissolve in heavy snow.
B. Constant heat shedding can raise winter heating costs.
C. Warehouse roofs are too uneven for thin coatings.
D. Atmospheric windows close during cold months.

31. What are researchers currently exploring to improve the coating?
A. Replacing silver ants' structures with metal roofs.
B. Producing low-cost black pigments for cold climates.
C. Developing self-cleaning and climate-adaptive coatings.
D. Limiting cooling paints strictly to desert warehouses.`,
        sentences: [
          {
            id: 's_1',
            en: 'High-resolution imaging eventually revealed an elegant armor: densely packed, triangular silver hairs covering the ant\'s upper body.',
            zh: '高分辨率成像技术最终揭示了一套精巧的“铠甲”：蚁体上部密集覆盖着呈三角形截面的银色刚毛。',
            highlightWords: ['reveal', 'densely', 'triangular']
          },
          {
            id: 's_2',
            en: 'First, they act like tiny mirrors, bouncing back most incoming sunlight before it can warm the ant\'s tissues.',
            zh: '首先，它们如同一面面微小的镜子，在阳光来得及烘热蚂蚁体内组织前就将大部分入射光线反射回去。',
            highlightWords: ['bounce', 'incoming', 'tissue']
          },
          {
            id: 's_3',
            en: 'Inspired by this desert survivor, materials engineers have developed ultra-white passive radiative cooling paints that cool rooftops below surrounding air temperatures without consuming a single watt of electricity.',
            zh: '受这种沙漠生存能手的启发，材料工程师研发出超白被动辐射制冷涂料，无需消耗一度电即可将屋顶降温至低于周围气温。',
            highlightWords: ['passive', 'radiative', 'consume']
          },
          {
            id: 's_4',
            en: 'By suspending precisely sized barium sulfate particles inside a thin polymer coating, researchers replicated the silver ant\'s dual strategy.',
            zh: '通过将精确粒径的硫酸钡颗粒悬浮于薄聚合物涂层中，研究人员复刻了银蚁的双重策略。',
            highlightWords: ['suspend', 'replicate', 'dual']
          },
          {
            id: 's_5',
            en: 'Unlike conventional white paints, which absorb ultraviolet light and warm up under direct sun, the bio-inspired formula stays chilly to the touch even in July.',
            zh: '传统白漆在直射阳光下会吸收紫外线并升温，而这种仿生配方即使在七月盛夏摸起来依然凉爽。',
            highlightWords: ['conventional', 'ultraviolet', 'formula']
          },
          {
            id: 's_6',
            en: 'City dust, bird droppings, and soot gradually dull the ultra-white finish, weakening its reflectivity within a single rainy season.',
            zh: '城市灰尘、鸟粪与烟尘会逐渐令超白涂层表面失去光泽，仅仅一个雨季便会削弱其反射率。',
            highlightWords: ['gradually', 'dull', 'reflectivity']
          },
          {
            id: 's_7',
            en: 'To overcome both barriers, teams are now testing self-cleaning nano-textures alongside temperature-sensitive switches that reflect sunlight in summer yet retain indoor warmth when winter arrives.',
            zh: '为攻克这两大障碍，研发团队正测试自清洁纳米纹理及温敏开关，使其夏日反射阳光、入冬又能锁住室内暖气。',
            highlightWords: ['barrier', 'sensitive', 'retain']
          }
        ],
        vocabNetwork: [
          {
            word: 'thrive',
            phonetic: '/θraɪv/',
            textbookRef: '人教版选修二 Unit 4 P40',
            polysemyAndPos: 'v. 茁壮成长，蓬勃发展，在逆境中兴旺',
            wordFamily: 'thrive v. → thriving adj. 兴旺的，蓬勃的',
            confusable: { pairs: 'thrive / strive', mnemonic: 'thrive 表示结果上的“蓬勃兴旺”；strive 表示动作上的“努力拼搏”' },
            synonyms: 'flourish, prosper, succeed',
            antonyms: 'wither, decline, perish',
            collocations: 'thrive in extreme heat; a thriving tech ecosystem'
          },
          {
            word: 'emit',
            phonetic: '/iˈmɪt/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'v. 散发，放射（热量/光/气体）',
            wordFamily: 'emit v. → emission n. 排放物，辐射 → emitter n. 发射体',
            confusable: { pairs: 'emit / omit', mnemonic: 'e- 向外 + mit 送 → 发射散出；o- 拿走 + mit → 省去遗漏' },
            synonyms: 'radiate, discharge, release',
            antonyms: 'absorb, retain, trap',
            collocations: 'emit mid-infrared heat; zero-emission cooling'
          },
          {
            word: 'replicate',
            phonetic: '/ˈreplɪkeɪt/',
            textbookRef: '人教版选修一 Unit 2 P16',
            polysemyAndPos: 'v. 复制，仿制，再现（实验/自然结构）',
            wordFamily: 'replicate v. → replica n. 复制品 → replication n. 复制过程',
            confusable: { pairs: 'replicate / reply', mnemonic: 're- 再次 + plic 折叠 → 叠出一样的东西即“复制”；reply 表“回复”' },
            synonyms: 'duplicate, imitate, reproduce',
            antonyms: 'invent from scratch, alter',
            collocations: 'replicate a dual strategy; replicate lab results'
          },
          {
            word: 'conventional',
            phonetic: '/kənˈvenʃənl/',
            textbookRef: '人教版选修一 Unit 5 P50',
            polysemyAndPos: 'adj. 传统的，常规的，因循守旧的',
            wordFamily: 'convention n. 惯例；大会 → conventional adj. 常规的 → unconventional adj. 创新的',
            confusable: { pairs: 'conventional / convenient', mnemonic: 'conventional 源自“惯例”，表传统常规；convenient 表“方便省事”' },
            synonyms: 'traditional, standard, ordinary',
            antonyms: 'innovative, novel, cutting-edge',
            collocations: 'conventional white paint; conventional energy'
          },
          {
            word: 'ambient',
            phonetic: '/ˈæmbiənt/',
            textbookRef: '人教版选修三 Unit 3 P31',
            polysemyAndPos: 'adj. 周围环境的，环绕的',
            wordFamily: 'ambient adj. → ambience n. 环境氛围，格调',
            confusable: { pairs: 'ambient / abundant', mnemonic: 'ambi- 在四周（ambient air 周围空气）；abundant 表示“数量丰富的”' },
            synonyms: 'surrounding, environmental',
            antonyms: 'internal, isolated',
            collocations: 'below ambient air temperature; ambient noise'
          },
          {
            word: 'dull',
            phonetic: '/dʌl/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'v. 使暗淡，削弱光泽（熟词生义）；adj. 枯燥的，迟钝的',
            wordFamily: 'dull adj./v. → dullness n. 沉闷，暗淡',
            confusable: { pairs: 'dull / dim', mnemonic: 'dull 作动词指灰尘等“使光洁表面变暗钝”；dim 多指灯光变昏暗' },
            synonyms: 'tarnish, cloud, weaken',
            antonyms: 'brighten, polish, sharpen',
            collocations: 'dull the ultra-white finish; a dull afternoon'
          },
          {
            word: 'suspend',
            phonetic: '/səˈspend/',
            textbookRef: '人教版选修二 Unit 2 P18',
            polysemyAndPos: 'v. 使悬浮在介质中；暂停，推迟；悬挂',
            wordFamily: 'suspend v. → suspension n. 悬浮液；暂停 → suspense n. 悬念',
            confusable: { pairs: 'suspend / suspect', mnemonic: 'sus- 在下 + pend 挂 → 挂着不落地（悬浮/暂停）；spect 看 → 怀疑' },
            synonyms: 'disperse, float, pause',
            antonyms: 'settle, sink, resume',
            collocations: 'suspend particles inside a coating; suspend operations'
          },
          {
            word: 'consume',
            phonetic: '/kənˈsjuːm/',
            textbookRef: '人教版选修二 Unit 3 P28',
            polysemyAndPos: 'v. 消耗（能源/时间）；吃喝；使充满强烈情绪',
            wordFamily: 'consume v. → consumer n. 消费者 → consumption n. 消耗量',
            confusable: { pairs: 'consume / assume / presume', mnemonic: 'con- 彻底拿走（消耗）；as- 承担接受（假定）；pre- 提前猜测（推定）' },
            synonyms: 'use up, expend, devour',
            antonyms: 'conserve, generate, save',
            collocations: 'without consuming electricity; energy consumption'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Inspired by this desert survivor, materials engineers have developed ultra-white passive radiative cooling paints that cool rooftops below surrounding air temperatures without consuming a single watt of electricity.',
            zh: '受这种沙漠生存能手的启发，材料工程师研发出超白被动辐射制冷涂料，无需消耗一度电即可将屋顶降温至低于周围气温。',
            segments: [
              { text: 'Inspired by this desert survivor,', role: 'nonfinite', label: '过去分词短语作原因/背景状语' },
              { text: 'materials engineers have developed ultra-white passive radiative cooling paints', role: 'trunk', label: '主句核心主谓宾' },
              { text: 'that cool rooftops below surrounding air temperatures without consuming a single watt of electricity.', role: 'clause', label: 'that 引导定语从句说明涂料功效' }
            ],
            trunkSummary: 'materials engineers have developed cooling paints.',
            modifierSummary: 'that 从句内嵌套介词短语 without consuming... 作方式状语，突出“零电耗”核心优势。',
            gaokaoGrammarPoint: '过去分词作状语 + 定语从句嵌套动名词作介宾',
            miniDrill: {
              prompt: '判断定语从句中 cool 的词性及单复数依据。',
              answer: 'cool 为动词“使凉爽”，先行词 paints 为复数，故定语从句谓语用原形 cool。',
              tip: '注意 cool 兼具形容词和及物动词词性，且主谓一致看先行词。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Unlike conventional white paints, which absorb ultraviolet light and warm up under direct sun, the bio-inspired formula stays chilly to the touch even in July.',
            zh: '传统白漆在直射阳光下会吸收紫外线并升温，而这种仿生配方即使在七月盛夏摸起来依然凉爽。',
            segments: [
              { text: 'Unlike conventional white paints,', role: 'modifier', label: '介词短语引出对比对象' },
              { text: 'which absorb ultraviolet light and warm up under direct sun,', role: 'clause', label: 'which 引导非限制性定语从句' },
              { text: 'the bio-inspired formula stays chilly to the touch even in July.', role: 'trunk', label: '主句主系表结构' }
            ],
            trunkSummary: 'the bio-inspired formula stays chilly.',
            modifierSummary: 'stays 为系动词接形容词 chilly，to the touch 为不定式作程度/方面状语，意为“摸起来”。',
            gaokaoGrammarPoint: '非限制性定语从句对比 + 系动词 stay + 形容词 + to the touch',
            miniDrill: {
              prompt: '说出 which 指代的对象以及 to the touch 为何用主动形式。',
              answer: 'which 指代 conventional white paints；在“主语 + 系动词 + 形容词 + 不定式”结构中常用主动形式表被动意义。',
              tip: '类似表达还有 easy to understand / hard to swallow。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'To overcome both barriers, teams are now testing self-cleaning nano-textures alongside temperature-sensitive switches that reflect sunlight in summer yet retain indoor warmth when winter arrives.',
            zh: '为攻克这两大障碍，研发团队正测试自清洁纳米纹理及温敏开关，使其夏日反射阳光、入冬又能锁住室内暖气。',
            segments: [
              { text: 'To overcome both barriers,', role: 'nonfinite', label: '不定式作目的状语' },
              { text: 'teams are now testing self-cleaning nano-textures alongside temperature-sensitive switches', role: 'trunk', label: '主句现在进行时主谓宾' },
              { text: 'that reflect sunlight in summer yet retain indoor warmth when winter arrives.', role: 'clause', label: 'that 定语从句内含 when 时间状语从句' }
            ],
            trunkSummary: 'teams are testing nano-textures alongside temperature-sensitive switches.',
            modifierSummary: 'yet 连接一对并列谓语动词 reflect 和 retain，呈现夏季散热与冬季保温的双态切换。',
            gaokaoGrammarPoint: '不定式作目的状语 + 复合从句并列谓语对比',
            miniDrill: {
              prompt: '找出与 reflect 并列的动词，并分析从句里的转折逻辑。',
              answer: '与 reflect 并列的是 retain；yet 体现“夏反光、冬保温”的功能反差。',
              tip: '长难句中的转折连词 yet 常提示前后功能或态度对比，是阅读高频考点。'
            }
          }
        ],
        questions: [
          {
            qNo: 28,
            typeTag: '细节理解',
            stem: '28. How do the triangular hairs help Saharan silver ants survive midday heat?\nA. They trap cool air underneath the ants\' legs.\nB. They convert solar light into chemical energy.\nC. They reflect sunlight while radiating body heat away.\nD. They absorb moisture from dry desert sand.',
            options: [
              'A. They trap cool air underneath the ants\' legs.',
              'B. They convert solar light into chemical energy.',
              'C. They reflect sunlight while radiating body heat away.',
              'D. They absorb moisture from dry desert sand.'
            ],
            answer: 'C',
            evidenceQuote: 'First, they act like tiny mirrors, bouncing back most incoming sunlight... Second, they help the insect emit its own internal body heat directly out into the cold sky...',
            paraphraseMap: 'reflect sunlight ↔ bouncing back most incoming sunlight；radiating body heat away ↔ emit internal body heat out',
            distractors: 'A、B、D 三项均属于无中生有，文中未提及腿下蓄冷气、光能转化或吸取沙中水分。',
            analysis: '第二段详细解释了银蚁三角形刚毛的两重光学作用：反射大部分阳光，同时以中红外波形式向外散发自身体热，故选 C。'
          },
          {
            qNo: 29,
            typeTag: '细节对比',
            stem: '29. What makes the new paint outperform conventional white paints?\nA. It requires very little electricity to run.\nB. It uses larger polymer layers to block noise.\nC. It prevents ultraviolet absorption and stays below air temperature.\nD. It warms up roofs evenly across all four seasons.',
            options: [
              'A. It requires very little electricity to run.',
              'B. It uses larger polymer layers to block noise.',
              'C. It prevents ultraviolet absorption and stays below air temperature.',
              'D. It warms up roofs evenly across all four seasons.'
            ],
            answer: 'C',
            evidenceQuote: 'Unlike conventional white paints, which absorb ultraviolet light and warm up under direct sun, the bio-inspired formula stays chilly to the touch even in July.',
            paraphraseMap: 'outperform conventional white paints ↔ 对比第三、四段中零电耗、不吸紫外线且低于室温五度',
            distractors: 'A 项错误在于新涂料是“零电耗”（without consuming a single watt），并非“少许用电”；B 项“隔音”无依据；D 项与夏季制冷相反。',
            analysis: '第四段对比指出传统白漆吸收紫外线后升温，而新型仿生涂料不吸紫外线且可使表面比环境空气低约 5℃，故选 C。'
          },
          {
            qNo: 30,
            typeTag: '细节理解',
            stem: '30. What is a major challenge for applying the cooling paint in northern cities?\nA. Barium sulfate particles dissolve in heavy snow.\nB. Constant heat shedding can raise winter heating costs.\nC. Warehouse roofs are too uneven for thin coatings.\nD. Atmospheric windows close during cold months.',
            options: [
              'A. Barium sulfate particles dissolve in heavy snow.',
              'B. Constant heat shedding can raise winter heating costs.',
              'C. Warehouse roofs are too uneven for thin coatings.',
              'D. Atmospheric windows close during cold months.'
            ],
            answer: 'B',
            evidenceQuote: 'Furthermore, coatings designed to shed heat year-round can unintentionally increase winter heating bills in northern latitudes.',
            paraphraseMap: 'raise winter heating costs ↔ increase winter heating bills',
            distractors: 'A、C、D 三项文中均未提及，属于偷换概念或主观臆测。',
            analysis: '第五段明确指出，全年持续散热的涂层在北方高纬度地区会无意中推高冬季供暖账单，故选 B。'
          },
          {
            qNo: 31,
            typeTag: '推理判断',
            stem: '31. What are researchers currently exploring to improve the coating?\nA. Replacing silver ants\' structures with metal roofs.\nB. Producing low-cost black pigments for cold climates.\nC. Developing self-cleaning and climate-adaptive coatings.\nD. Limiting cooling paints strictly to desert warehouses.',
            options: [
              'A. Replacing silver ants\' structures with metal roofs.',
              'B. Producing low-cost black pigments for cold climates.',
              'C. Developing self-cleaning and climate-adaptive coatings.',
              'D. Limiting cooling paints strictly to desert warehouses.'
            ],
            answer: 'C',
            evidenceQuote: 'To overcome both barriers, teams are now testing self-cleaning nano-textures alongside temperature-sensitive switches that reflect sunlight in summer yet retain indoor warmth when winter arrives.',
            paraphraseMap: 'climate-adaptive coatings ↔ temperature-sensitive switches that reflect sunlight in summer yet retain indoor warmth',
            distractors: 'A、B、D 均不符合科研团队正测试“自清洁纳米纹理+温敏切换开关”的研究方向。',
            analysis: '末句说明团队正测试自清洁纳米纹理与随季节/温度切换的温敏结构，即“自清洁与气候自适应型”涂层，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 仿生科技创新',
            source: '这种受到自然界启发的创新涂料为我们大幅提升建筑能效开启了全新可能。',
            reference: 'This innovative nature-inspired coating unlocks unprecedented possibilities for boosting building energy efficiency.',
            keyPoints: [
              { label: 'unlock unprecedented possibilities', patterns: ['unprecedented possibilities'] },
              { label: 'energy efficiency', patterns: ['efficiency'] }
            ]
          },
          {
            directionLabel: '汉译英 · 科技责任应用',
            source: '工程师们不断测试更耐用的材料，力求让节能科技真正造福城市居民。',
            reference: 'Engineers keep testing more durable materials to make energy-saving technology serve city residents responsibly.',
            keyPoints: [
              { label: 'serve ... responsibly', patterns: ['responsibly'] }
            ]
          }
        ]
      },

      // 4. Reading D - climate_ocean
      {
        q_id: 'qb_en_hb_s07_04',
        sectionKey: 'reading_d',
        topicKey: 'climate_ocean',
        title: 'Micro-Algae Biofuels: Promise vs. Scaling Bottlenecks',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Few green energy concepts looked as alluring on paper as microalgae biofuel. Unlike corn or soybeans, which demand fertile farmland and heavy freshwater irrigation, microscopic algae multiply rapidly in brackish coastal ponds while absorbing carbon dioxide at remarkable speeds. Early calculations suggested that an area a fraction of the size of existing croplands could theoretically supply enough oil to keep global aviation flying cleanly.

Yet over the past two decades, dozens of celebrated algae-fuel startups either quietly folded or abandoned transport fuel altogether. Why did an organism with such impressive biology stumble when scaled to industrial barrels? The core bottleneck lies not in chemistry, but in physics and economics. Open raceway ponds are cheap to dig, yet expose delicate single-celled cultures to wild bacteria, predators, and rapid evaporation under hot sun. Enclosed glass photobioreactors solve contamination, but pumping millions of liters of water through narrow tubes consumes massive amounts of electricity—sometimes nearly as much energy as the harvested fuel eventually yields.

Extracting the microscopic oil presents another hidden cost. Because algae float in dilute suspensions containing over 99 percent water, separating, drying, and pressing the tiny cells requires industrial centrifuges and heat energy that push production prices several times higher than fossil jet fuel. As energy economist Martin Hale observes, "Nature never evolved algae to hand over their lipids effortlessly in bulk."

Rather than declaring the technology dead, however, a new wave of marine bio-refineries has pivoted toward a smarter business model. Instead of competing directly against cheap crude oil at the fuel pump, operators harvest multiple products from a single tank: high-value omega-3 fatty acids, natural food pigments, and protein meal for fish farms, using only leftover oils for specialty marine fuels. By linking algae ponds to coastal power plants that supply free waste heat and captured carbon, several pilot plants have finally begun breaking even. Microalgae may not fuel every highway car tomorrow, yet as a multi-purpose ocean-inspired bio-factory, its second act looks far more grounded than its first.

32. Why did microalgae initially attract attention as a biofuel source?
A. They require less fertile land and fresh water than traditional crops.
B. They generate electricity directly inside coastal power plants.
C. They produce oil with almost zero carbon emissions during burning.
D. They grow best in deep ocean currents without sunlight.

33. What is a major disadvantage of enclosed photobioreactors mentioned in Paragraph 2?
A. They suffer severely from open-air evaporation.
B. Wild bacteria easily invade the sealed glass tubes.
C. Circulating water through them demands huge energy inputs.
D. They yield lower oil density than open corn fields.

34. What does Martin Hale imply by saying "Nature never evolved algae to hand over their lipids effortlessly in bulk"?
A. Algae are biologically incapable of storing useful oil.
B. Industrial harvesting of algal oil is inherently energy-intensive.
C. Scientists have misunderstood how algae absorb carbon dioxide.
D. Fossil fuels will always remain cleaner than marine biofuels.

35. How are newer marine bio-refineries making microalgae commercially viable?
A. By selling pure algae jet fuel below crude oil prices.
B. By abandoning closed tanks in favor of freshwater farmland.
C. By extracting high-value co-products alongside specialty fuel.
D. By relying entirely on government fuel subsidies.`,
        sentences: [
          {
            id: 's_1',
            en: 'Unlike corn or soybeans, which demand fertile farmland and heavy freshwater irrigation, microscopic algae multiply rapidly in brackish coastal ponds while absorbing carbon dioxide at remarkable speeds.',
            zh: '玉米和大豆需要肥沃农田与大量淡水灌溉，而微藻不同，它们能在半咸水沿海池塘中迅速繁殖，同时以惊人的速度吸收二氧化碳。',
            highlightWords: ['fertile', 'irrigation', 'multiply']
          },
          {
            id: 's_2',
            en: 'Enclosed glass photobioreactors solve contamination, but pumping millions of liters of water through narrow tubes consumes massive amounts of electricity.',
            zh: '封闭式玻璃光生物反应器解决了污染问题，但将数百万升水泵送穿过狭窄管道需要消耗巨额电力。',
            highlightWords: ['enclosed', 'contamination', 'massive']
          },
          {
            id: 's_3',
            en: 'Because algae float in dilute suspensions containing over 99 percent water, separating, drying, and pressing the tiny cells requires industrial centrifuges and heat energy.',
            zh: '由于微藻悬浮在含水量超过 99% 的极稀溶液中，分离、干燥并压榨这些微小细胞需要工业离心机与大量热能。',
            highlightWords: ['dilute', 'separate', 'centrifuge']
          },
          {
            id: 's_4',
            en: 'Instead of competing directly against cheap crude oil at the fuel pump, operators harvest multiple products from a single tank.',
            zh: '运营方不再在加油站与廉价原油正面竞争，而是从同一套养殖池中收获多种高附加值产物。',
            highlightWords: ['crude', 'harvest', 'multiple']
          },
          {
            id: 's_5',
            en: 'By linking algae ponds to coastal power plants that supply free waste heat and captured carbon, several pilot plants have finally begun breaking even.',
            zh: '通过将藻塘与沿海电厂对接、由电厂免费提供余热与捕集的二氧化碳，几座示范工厂终于开始实现收支平衡。',
            highlightWords: ['pilot', 'break even']
          },
          {
            id: 's_6',
            en: 'Microalgae may not fuel every highway car tomorrow, yet as a multi-purpose ocean-inspired bio-factory, its second act looks far more grounded than its first.',
            zh: '微藻或许明天还无法驱动公路上的每一辆汽车，但作为受海洋启发的多功能生物工厂，它的“第二幕”显然比初登场时务实得多。',
            highlightWords: ['grounded', 'multi-purpose']
          }
        ],
        vocabNetwork: [
          {
            word: 'alluring',
            phonetic: '/əˈljʊərɪŋ/',
            textbookRef: '人教版选修四 Unit 3 P28',
            polysemyAndPos: 'adj. 诱人的，有吸引力的，看似美妙的',
            wordFamily: 'allure v. 诱惑 / n. 魅力 → alluring adj. 迷人的',
            confusable: { pairs: 'alluring / alarming', mnemonic: 'alluring 带诱惑吸引力（常含“看似美好实则有坑”）；alarming 指令人惊恐担忧的' },
            synonyms: 'tempting, appealing, attractive',
            antonyms: 'unattractive, discouraging, grim',
            collocations: 'look alluring on paper; alluring promise'
          },
          {
            word: 'multiply',
            phonetic: '/ˈmʌltɪplaɪ/',
            textbookRef: '人教版选修三 Unit 2 P18',
            polysemyAndPos: 'v. 迅速繁殖，成倍增加；乘',
            wordFamily: 'multiple adj. 多重的 → multiply v. 繁殖；倍增 → multiplication n. 乘法；激增',
            confusable: { pairs: 'multiply / simplify', mnemonic: 'multi- 多（变多倍增）；simpli- 单一（简化）' },
            synonyms: 'reproduce, proliferate, expand',
            antonyms: 'dwindle, shrink, divide',
            collocations: 'multiply rapidly; multiply our efforts'
          },
          {
            word: 'stumble',
            phonetic: '/ˈstʌmbl/',
            textbookRef: '人教版选修二 Unit 1 P7',
            polysemyAndPos: 'v. 受挫，步履蹒跚，绊倒；结巴（熟词生义：商业/技术推进遇阻）',
            wordFamily: 'stumble v./n. → stumbling block 绊脚石',
            confusable: { pairs: 'stumble / tumble', mnemonic: 'stumble 是“绊一下/遇阻”；tumble 是“整个人滚落摔倒或暴跌”' },
            synonyms: 'falter, struggle, trip',
            antonyms: 'advance smoothly, flourish, soar',
            collocations: 'stumble when scaled up; stumble upon a clue'
          },
          {
            word: 'contamination',
            phonetic: '/kənˌtæmɪˈneɪʃn/',
            textbookRef: '人教版选修三 Unit 3 P29',
            polysemyAndPos: 'n. 污染，杂菌侵入，玷污',
            wordFamily: 'contaminate v. 污染，混入杂质 → contamination n. 污染 → contaminant n. 污染物',
            confusable: { pairs: 'contamination / pollution', mnemonic: 'contamination 侧重生物/食品/培养液中混入有害杂菌或毒素；pollution 侧重大气水土宏观污染' },
            synonyms: 'pollution, impurity, infection',
            antonyms: 'purity, sterilization, cleanliness',
            collocations: 'solve contamination; prevent water contamination'
          },
          {
            word: 'yield',
            phonetic: '/jiːld/',
            textbookRef: '人教版选修一 Unit 5 P51',
            polysemyAndPos: 'v. 产出，产生（收益/能量）；屈服；n. 产量',
            wordFamily: 'yield v./n. → yielding adj. 易弯的，顺从的',
            confusable: { pairs: 'yield / shield', mnemonic: 'yield 产出或让步（traffic sign: YIELD 让行）；shield 是“盾牌/保护”' },
            synonyms: 'produce, generate, deliver',
            antonyms: 'consume, resist, withhold',
            collocations: 'yield energy; high-yield crops'
          },
          {
            word: 'pivot',
            phonetic: '/ˈpɪvət/',
            textbookRef: '人教版选修四 Unit 2 P16',
            polysemyAndPos: 'v. 战略转向，围绕旋转；n. 支点，核心人物',
            wordFamily: 'pivot v./n. → pivotal adj. 关键性的，枢纽的',
            confusable: { pairs: 'pivot / pilot', mnemonic: 'pivot 指方向重心“转向/关键支点”；pilot 指飞行员或“试验性示范项目”' },
            synonyms: 'shift, redirect, turn',
            antonyms: 'persist rigidly, stagnate',
            collocations: 'pivot toward a smarter model; pivotal role'
          },
          {
            word: 'viable',
            phonetic: '/ˈvaɪəbl/',
            textbookRef: '人教版选修三 Unit 4 P41',
            polysemyAndPos: 'adj. 可行的，能独立维持运转的，可存活的',
            wordFamily: 'viable adj. → viability n. 可行性，生存力',
            confusable: { pairs: 'viable / variable', mnemonic: 'viable 仅强调“能行得通/能活下去”；variable 源自 vary，表“易变的/变量”' },
            synonyms: 'feasible, workable, sustainable',
            antonyms: 'unworkable, impractical, doomed',
            collocations: 'commercially viable; economically viable alternative'
          },
          {
            word: 'grounded',
            phonetic: '/ˈɡraʊndɪd/',
            textbookRef: '人教版选修二 Unit 5 P54',
            polysemyAndPos: 'adj. 脚踏实地的，务实的（熟词生义）；禁飞的',
            wordFamily: 'ground n./v. → grounded adj. 务实的；有根基的',
            confusable: { pairs: 'grounded / crowded', mnemonic: 'grounded 指“立足现实、有理有据”；crowded 指“拥挤的”' },
            synonyms: 'realistic, practical, down-to-earth',
            antonyms: 'unrealistic, overambitious, groundless',
            collocations: 'look far more grounded; stay grounded in data'
          },
          {
            word: 'evaporation',
            phonetic: '/ɪˌvæpəˈreɪʃn/',
            textbookRef: '人教版选修三 Unit 3 P27',
            polysemyAndPos: 'n. 蒸发，水分散失；消逝',
            wordFamily: 'evaporate v. 蒸发，消失 → evaporation n. 蒸发过程',
            confusable: { pairs: 'evaporation / condensation', mnemonic: 'evaporation 液态变气态蒸发；condensation 气态遇冷液化凝结' },
            synonyms: 'vaporization, drying up',
            antonyms: 'condensation, precipitation',
            collocations: 'rapid evaporation; reduce water evaporation'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Unlike corn or soybeans, which demand fertile farmland and heavy freshwater irrigation, microscopic algae multiply rapidly in brackish coastal ponds while absorbing carbon dioxide at remarkable speeds.',
            zh: '玉米和大豆需要肥沃农田与大量淡水灌溉，而微藻不同，它们能在半咸水沿海池塘中迅速繁殖，同时以惊人的速度吸收二氧化碳。',
            segments: [
              { text: 'Unlike corn or soybeans,', role: 'modifier', label: '介词短语引出对比项' },
              { text: 'which demand fertile farmland and heavy freshwater irrigation,', role: 'clause', label: 'which 引导非限制性定语从句' },
              { text: 'microscopic algae multiply rapidly in brackish coastal ponds', role: 'trunk', label: '主句核心主谓状' },
              { text: 'while absorbing carbon dioxide at remarkable speeds.', role: 'nonfinite', label: 'while + 现在分词时间伴随状语从句省略态' }
            ],
            trunkSummary: 'microscopic algae multiply rapidly in ponds.',
            modifierSummary: 'while absorbing... 省略了主语 algae 和 be 动词 are，体现微藻生长与固碳同步发生。',
            gaokaoGrammarPoint: '非限制性定语从句 + 状语从句的省略（while + doing）',
            miniDrill: {
              prompt: '将 while absorbing... 还原为完整的时间状语从句。',
              answer: 'while they are absorbing carbon dioxide at remarkable speeds',
              tip: '当从句主语与主句一致且含 be 动词时，连词后可省去“主语 + be”。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Because algae float in dilute suspensions containing over 99 percent water, separating, drying, and pressing the tiny cells requires industrial centrifuges and heat energy that push production prices several times higher than fossil jet fuel.',
            zh: '由于微藻悬浮在含水量超过 99% 的极稀溶液中，分离、干燥并压榨这些微小细胞需要工业离心机与大量热能，从而将生产成本推高至化石航空燃油的数倍。',
            segments: [
              { text: 'Because algae float in dilute suspensions containing over 99 percent water,', role: 'clause', label: 'Because 引导原因状语从句' },
              { text: 'separating, drying, and pressing the tiny cells requires industrial centrifuges and heat energy', role: 'trunk', label: '动名词并列主语 + 单数谓语 requires' },
              { text: 'that push production prices several times higher than fossil jet fuel.', role: 'clause', label: 'that 定语从句说明高成本结果' }
            ],
            trunkSummary: 'separating, drying, and pressing the cells requires centrifuges and heat energy.',
            modifierSummary: '三个动名词并列视作单一连贯工艺流程，故谓语动词用单数 requires；句尾含倍数比较结构。',
            gaokaoGrammarPoint: '并列动名词作单一概念主语的主谓一致 + 倍数比较',
            miniDrill: {
              prompt: '解释主句谓语为何用单数 requires 而不用 require。',
              answer: 'separating, drying, and pressing 共同构成同一个提油处理流程，表示整体单一概念。',
              tip: '注意语篇中多步连贯工序用单数谓语，但若指独立多件事则用复数。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'By linking algae ponds to coastal power plants that supply free waste heat and captured carbon, several pilot plants have finally begun breaking even.',
            zh: '通过将藻塘与沿海电厂对接、由电厂免费提供余热与捕集的二氧化碳，几座示范工厂终于开始实现收支平衡。',
            segments: [
              { text: 'By linking algae ponds to coastal power plants', role: 'modifier', label: 'By + 动名词短语作方式状语' },
              { text: 'that supply free waste heat and captured carbon,', role: 'clause', label: 'that 定语从句修饰 coastal power plants' },
              { text: 'several pilot plants have finally begun breaking even.', role: 'trunk', label: '主句现在完成时主干' }
            ],
            trunkSummary: 'several pilot plants have begun breaking even.',
            modifierSummary: 'break even 为高频商业/经济学词块，意为“收支相抵、不赔不赚”。',
            gaokaoGrammarPoint: '方式状语内嵌定语从句 + 现在完成时结果呈现',
            miniDrill: {
              prompt: '写出 break even 在本文语境中的确切含义。',
              answer: '收支平衡（收入刚好覆盖生产成本）。',
              tip: '议论文讨论新兴产业商业化时常考该熟词搭配。'
            }
          }
        ],
        questions: [
          {
            qNo: 32,
            typeTag: '细节理解',
            stem: '32. Why did microalgae initially attract attention as a biofuel source?\nA. They require less fertile land and fresh water than traditional crops.\nB. They generate electricity directly inside coastal power plants.\nC. They produce oil with almost zero carbon emissions during burning.\nD. They grow best in deep ocean currents without sunlight.',
            options: [
              'A. They require less fertile land and fresh water than traditional crops.',
              'B. They generate electricity directly inside coastal power plants.',
              'C. They produce oil with almost zero carbon emissions during burning.',
              'D. They grow best in deep ocean currents without sunlight.'
            ],
            answer: 'A',
            evidenceQuote: 'Unlike corn or soybeans, which demand fertile farmland and heavy freshwater irrigation, microscopic algae multiply rapidly in brackish coastal ponds...',
            paraphraseMap: 'require less fertile land and fresh water ↔ Unlike corn or soybeans, which demand fertile farmland and heavy freshwater irrigation',
            distractors: 'B 项颠倒因果，是电厂向藻塘提供余热和碳源；C、D 项与微藻需光照及碳循环机制不符。',
            analysis: '第一段指出微藻不像玉米和大豆那样占用肥沃耕地并消耗大量淡水，只需沿海微咸水池塘即可快长，因此备受期待，选 A。'
          },
          {
            qNo: 33,
            typeTag: '因果细节',
            stem: '33. What is a major disadvantage of enclosed photobioreactors mentioned in Paragraph 2?\nA. They suffer severely from open-air evaporation.\nB. Wild bacteria easily invade the sealed glass tubes.\nC. Circulating water through them demands huge energy inputs.\nD. They yield lower oil density than open corn fields.',
            options: [
              'A. They suffer severely from open-air evaporation.',
              'B. Wild bacteria easily invade the sealed glass tubes.',
              'C. Circulating water through them demands huge energy inputs.',
              'D. They yield lower oil density than open corn fields.'
            ],
            answer: 'C',
            evidenceQuote: 'Enclosed glass photobioreactors solve contamination, but pumping millions of liters of water through narrow tubes consumes massive amounts of electricity...',
            paraphraseMap: 'circulating water demands huge energy inputs ↔ pumping millions of liters of water... consumes massive amounts of electricity',
            distractors: 'A、B 两项是开放跑道池（open raceway ponds）的弊端而非封闭光生物反应器的缺点；D 项无中生有。',
            analysis: '第二段明确对比两种装置：封闭式玻璃反应器虽解决了污染，但泵水循环消耗巨额电力，故选 C。'
          },
          {
            qNo: 34,
            typeTag: '词句推理',
            stem: '34. What does Martin Hale imply by saying "Nature never evolved algae to hand over their lipids effortlessly in bulk"?\nA. Algae are biologically incapable of storing useful oil.\nB. Industrial harvesting of algal oil is inherently energy-intensive.\nC. Scientists have misunderstood how algae absorb carbon dioxide.\nD. Fossil fuels will always remain cleaner than marine biofuels.',
            options: [
              'A. Algae are biologically incapable of storing useful oil.',
              'B. Industrial harvesting of algal oil is inherently energy-intensive.',
              'C. Scientists have misunderstood how algae absorb carbon dioxide.',
              'D. Fossil fuels will always remain cleaner than marine biofuels.'
            ],
            answer: 'B',
            evidenceQuote: 'Because algae float in dilute suspensions containing over 99 percent water, separating, drying, and pressing the tiny cells requires industrial centrifuges and heat energy... "Nature never evolved algae to hand over their lipids effortlessly in bulk."',
            paraphraseMap: 'inherently energy-intensive ↔ requires industrial centrifuges and heat energy (not effortlessly)',
            distractors: 'A 项与微藻高产油潜力矛盾；C 项偏离提油工艺讨论；D 项与事实及作者立场相悖。',
            analysis: '第三段紧接着脱水压榨高耗能与高成本的分析引用了经济学家的话，意指从极稀悬浮液中大规模提取藻油天生费力耗能，选 B。'
          },
          {
            qNo: 35,
            typeTag: '主旨做法',
            stem: '35. How are newer marine bio-refineries making microalgae commercially viable?\nA. By selling pure algae jet fuel below crude oil prices.\nB. By abandoning closed tanks in favor of freshwater farmland.\nC. By extracting high-value co-products alongside specialty fuel.\nD. By relying entirely on government fuel subsidies.',
            options: [
              'A. By selling pure algae jet fuel below crude oil prices.',
              'B. By abandoning closed tanks in favor of freshwater farmland.',
              'C. By extracting high-value co-products alongside specialty fuel.',
              'D. By relying entirely on government fuel subsidies.'
            ],
            answer: 'C',
            evidenceQuote: '...operators harvest multiple products from a single tank: high-value omega-3 fatty acids, natural food pigments, and protein meal for fish farms, using only leftover oils for specialty marine fuels.',
            paraphraseMap: 'high-value co-products alongside specialty fuel ↔ multiple products... omega-3, pigments, protein meal + leftover oils for marine fuels',
            distractors: 'A、B、D 均与末段阐述的“多联产高价值副产品 + 借力电厂余热废碳”商业转型相违背。',
            analysis: '第四段说明新一代海洋生物炼制厂通过同一罐体同时收获高价脂肪酸、天然色素、鱼饲料蛋白以及特种船用燃料实现盈利，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科学预警与行动',
            source: '科学家正努力将关于能源瓶颈的科学预警转化为切实的产业改进。',
            reference: 'Scientists are working to turn scientific warnings about energy bottlenecks into concrete industrial improvements.',
            keyPoints: [
              { label: 'turn scientific warnings into concrete action', patterns: ['scientific warnings'] }
            ]
          },
          {
            directionLabel: '汉译英 · 气候与海洋生态',
            source: '人类日益依靠海洋微藻与沿海生态系统来减缓全球变暖步伐。',
            reference: 'Humanity increasingly relies on marine microalgae and coastal ecosystems to slow down the pace of global warming.',
            keyPoints: [
              { label: 'slow down the pace of global warming', patterns: ['pace of global warming'] }
            ]
          }
        ]
      },

      // 5. 7-choose-5 - rural_revitalization
      {
        q_id: 'qb_en_hb_s07_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'rural_revitalization',
        title: 'Designing Bilingual Village Walking Maps for Eco-Tourists',
        stem_text: `根据短文内容，从短文后的选项中选出能填入空白处的最佳选项。选项中有两项为多余选项。

Designing Bilingual Village Walking Maps for Eco-Tourists

Across China's picturesque mountain valleys, historic villages are welcoming growing numbers of domestic and overseas hikers. Yet many travelers miss a village's living heritage simply because directional boards are scattered or untranslated. A thoughtfully crafted bilingual walking map does more than prevent wrong turns. ___36___ Here are practical principles for village teams creating their own guides.

Start by listening to elders rather than copying generic travel brochures. Before sketching a single road, gather retired craftspeople, tea farmers, and local teachers for an afternoon walk. ___37___ An ancient stone bridge built for carrying bamboo or a quiet well fed by spring water carries far richer meaning than an ordinary picnic spot.

___38___ Tourists appreciate knowing whether a hillside lane involves steep stone steps, muddy orchard tracks, or shaded wheelchair-friendly paths. Marking estimated walking times between landmarks—rather than vague distances in meters—helps visitors of different ages pace themselves comfortably without rushing back before sunset.

Highlight community businesses respectfully. Instead of crowding the map with bright commercial advertisements, use clean, subtle icons for family-run noodle shops, seasonal citrus stalls, and woodblock-printing studios. ___39___ In this way, foot traffic turns naturally into household income while keeping the village tranquil.

Pay close attention to how English descriptions are phrased. Word-for-word machine translations often confuse foreign guests or flatten poetic place names. ___40___ Once a draft map is printed, invite a few first-time visitors to walk the entire route with only the paper guide in hand and revise every confusing arrow before final printing.

A. Keep path difficulty and timing crystal clear.
B. Replace costly paper maps with complex digital apps.
C. They know which corners hold authentic stories worth sharing.
D. Keep English notes natural and faithful to local culture.
E. It connects curious guests directly with local livelihoods and pride.
F. Include short opening hours so guests do not knock on closed doors.
G. Limit visitors to paved highways to protect mountain wildlife.`,
        optionsPool: [
          'A. Keep path difficulty and timing crystal clear.',
          'B. Replace costly paper maps with complex digital apps.',
          'C. They know which corners hold authentic stories worth sharing.',
          'D. Keep English notes natural and faithful to local culture.',
          'E. It connects curious guests directly with local livelihoods and pride.',
          'F. Include short opening hours so guests do not knock on closed doors.',
          'G. Limit visitors to paved highways to protect mountain wildlife.'
        ],
        sentences: [
          {
            id: 's_1',
            en: 'Across China\'s picturesque mountain valleys, historic villages are welcoming growing numbers of domestic and overseas hikers.',
            zh: '在中国风景如画的群山谷地间，历史古村落正迎来日益增多的国内外徒步客。',
            highlightWords: ['picturesque', 'historic', 'domestic']
          },
          {
            id: 's_2',
            en: 'Yet many travelers miss a village\'s living heritage simply because directional boards are scattered or untranslated.',
            zh: '然而，许多旅行者错失了一座村庄活态的文化遗产，仅仅因为导览牌零散且缺乏翻译。',
            highlightWords: ['heritage', 'scattered']
          },
          {
            id: 's_3',
            en: 'An ancient stone bridge built for carrying bamboo or a quiet well fed by spring water carries far richer meaning than an ordinary picnic spot.',
            zh: '一座当年用来挑运毛竹的古石桥，或是一口由山泉补给的幽静古井，往往比普通的野餐草坪承载着丰厚得多的意义。',
            highlightWords: ['ancient', 'ordinary']
          },
          {
            id: 's_4',
            en: 'Marking estimated walking times between landmarks—rather than vague distances in meters—helps visitors of different ages pace themselves comfortably.',
            zh: '在景点间标注预估步行耗时——而非笼统的米数距离——能帮助不同年龄段的游客从容安排节奏。',
            highlightWords: ['landmark', 'vague', 'pace']
          },
          {
            id: 's_5',
            en: 'In this way, foot traffic turns naturally into household income while keeping the village tranquil.',
            zh: '如此一来，客流量便自然转化为农户收入，同时又不失村落的宁静。',
            highlightWords: ['income', 'tranquil']
          },
          {
            id: 's_6',
            en: 'Once a draft map is printed, invite a few first-time visitors to walk the entire route with only the paper guide in hand and revise every confusing arrow before final printing.',
            zh: '草图印出后，邀请几位首次来访的客人仅凭纸质地图走完全程，并在定稿付印前修正每一处令人困惑的箭头。',
            highlightWords: ['draft', 'revise']
          }
        ],
        vocabNetwork: [
          {
            word: 'picturesque',
            phonetic: '/ˌpɪktʃəˈresk/',
            textbookRef: '人教版选修四 Unit 2 P14',
            polysemyAndPos: 'adj. 风景如画的，生动优美的',
            wordFamily: 'picture n. 图画 → picturesque adj. 如画的',
            confusable: { pairs: 'picturesque / vivid', mnemonic: 'picturesque 专指景致“像画一样美”；vivid 形容描写或色彩“生动鲜明”' },
            synonyms: 'scenic, charming, idyllic',
            antonyms: 'bleak, dreary, unsightly',
            collocations: 'picturesque mountain valleys; a picturesque ancient village'
          },
          {
            word: 'scattered',
            phonetic: '/ˈskætəd/',
            textbookRef: '人教版选修二 Unit 3 P29',
            polysemyAndPos: 'adj. 分散的，零散的；v. 撒播，散开',
            wordFamily: 'scatter v. 分散 → scattered adj. 零星分布的',
            confusable: { pairs: 'scatter / shatter', mnemonic: 'scatter 东西四处“分散”；shatter 玻璃或梦想“彻底粉碎”' },
            synonyms: 'dispersed, sparse, sporadic',
            antonyms: 'concentrated, clustered, unified',
            collocations: 'scattered directional boards; scattered showers'
          },
          {
            word: 'authentic',
            phonetic: '/ɔːˈθentɪk/',
            textbookRef: '人教版选修一 Unit 3 P28',
            polysemyAndPos: 'adj. 原汁原味的，真实的，正宗的',
            wordFamily: 'authentic adj. → authenticity n. 真实性 → authentically adv. 真实地',
            confusable: { pairs: 'authentic / artificial', mnemonic: 'authentic 真实正宗的；artificial 人工合成/虚伪的' },
            synonyms: 'genuine, true, original',
            antonyms: 'fake, artificial, generic',
            collocations: 'authentic local stories; authentic cuisine'
          },
          {
            word: 'vague',
            phonetic: '/veɪɡ/',
            textbookRef: '人教版选修三 Unit 1 P6',
            polysemyAndPos: 'adj. 模糊的，含糊不清的，不明确的',
            wordFamily: 'vague adj. → vaguely adv. 含糊地 → vagueness n. 模糊性',
            confusable: { pairs: 'vague / vogue', mnemonic: 'vague（含 a）表“模糊不清”；vogue（含 o）表“时尚潮流”' },
            synonyms: 'unclear, ambiguous, imprecise',
            antonyms: 'clear, explicit, crystal-clear',
            collocations: 'vague distances; have a vague idea'
          },
          {
            word: 'pace',
            phonetic: '/peɪs/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'v. 调节自己步伐节奏（熟词生义）；n. 步速，节奏',
            wordFamily: 'pace n./v. → pacemaker n. 领跑者，起搏器',
            confusable: { pairs: 'pace / phase', mnemonic: 'pace 步伐节奏（keep pace with）；phase 阶段时期' },
            synonyms: 'regulate, tempo, stride',
            antonyms: 'rush blindly, stall',
            collocations: 'pace themselves comfortably; at a steady pace'
          },
          {
            word: 'subtle',
            phonetic: '/ˈsʌtl/',
            textbookRef: '人教版选修四 Unit 1 P5',
            polysemyAndPos: 'adj. 雅致而不张扬的，微妙的，细微的',
            wordFamily: 'subtle adj. → subtly adv. 微妙地 → subtlety n. 精妙之处',
            confusable: { pairs: 'subtle / stable', mnemonic: 'subtle（b 不发音）指微妙不显眼；stable 指稳定坚固' },
            synonyms: 'delicate, understated, refined',
            antonyms: 'blatant, loud, obvious',
            collocations: 'subtle map icons; subtle cultural flavor'
          },
          {
            word: 'tranquil',
            phonetic: '/ˈtræŋkwɪl/',
            textbookRef: '人教版选修二 Unit 4 P39',
            polysemyAndPos: 'adj. 宁静的，静谧安详的',
            wordFamily: 'tranquil adj. → tranquility n. 宁静',
            confusable: { pairs: 'tranquil / fragile', mnemonic: 'tranquil 宁静平和；fragile 易碎脆弱' },
            synonyms: 'peaceful, serene, calm',
            antonyms: 'noisy, bustling, chaotic',
            collocations: 'keep the village tranquil; tranquil courtyard'
          },
          {
            word: 'revise',
            phonetic: '/rɪˈvaɪz/',
            textbookRef: '人教版必修一 Unit 1 P14',
            polysemyAndPos: 'v. 修订，修改完善；复习',
            wordFamily: 'revise v. → revision n. 修订版；复习',
            confusable: { pairs: 'revise / review', mnemonic: 'revise 强调“发现错漏并修改完善”；review 侧重“回顾检查”' },
            synonyms: 'modify, refine, amend',
            antonyms: 'preserve unchanged, neglect',
            collocations: 'revise confusing arrows; revise a draft'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'An ancient stone bridge built for carrying bamboo or a quiet well fed by spring water carries far richer meaning than an ordinary picnic spot.',
            zh: '一座当年用来挑运毛竹的古石桥，或是一口由山泉补给的幽静古井，往往比普通的野餐草坪承载着丰厚得多的意义。',
            segments: [
              { text: 'An ancient stone bridge built for carrying bamboo or a quiet well fed by spring water', role: 'trunk', label: 'or 连接的并列主语（均带过去分词后置定语）' },
              { text: 'carries far richer meaning', role: 'trunk', label: '单数谓语与宾语' },
              { text: 'than an ordinary picnic spot.', role: 'modifier', label: '比较状语从句省略态' }
            ],
            trunkSummary: 'An ancient bridge or a quiet well carries richer meaning.',
            modifierSummary: 'or 连接两个单数名词作主语时采用就近原则，故谓语 carries 为单数；far 修饰比较级 richer。',
            gaokaoGrammarPoint: 'or 并列主语就近原则 + 过去分词短语作后置定语',
            miniDrill: {
              prompt: '说明谓语动词 carries 用单数的原因，并找出修饰比较级的程度副词。',
              answer: 'or 连接两个单数主语（bridge 和 well），谓语依就近原则用单数 carries；程度副词 far 修饰比较级 richer。',
              tip: '修饰比较级可用 far, much, even, a bit 等，不可用 very。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Marking estimated walking times between landmarks—rather than vague distances in meters—helps visitors of different ages pace themselves comfortably without rushing back before sunset.',
            zh: '在景点间标注预估步行耗时——而非笼统的米数距离——能帮助不同年龄段的游客从容安排节奏，不必在日落前匆忙折返。',
            segments: [
              { text: 'Marking estimated walking times between landmarks—rather than vague distances in meters—', role: 'trunk', label: '动名词短语作主语（含破折号插入对比）' },
              { text: 'helps visitors of different ages pace themselves comfortably', role: 'trunk', label: '谓语 + 宾语 + 不带to不定式补语' },
              { text: 'without rushing back before sunset.', role: 'modifier', label: 'without 介词短语作伴随结果状语' }
            ],
            trunkSummary: 'Marking walking times helps visitors pace themselves.',
            modifierSummary: '破折号内 rather than... 作补充对比不影响主句单数谓语 helps。',
            gaokaoGrammarPoint: '动名词短语作主语 + 插入语结构隔离主谓识别',
            miniDrill: {
              prompt: '剥离破折号插入部分后，写出本句核心主干结构。',
              answer: 'Marking estimated walking times helps visitors pace themselves.',
              tip: '阅读长难句时先跳过双破折号或括号内容，一眼锁定主谓宾。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Once a draft map is printed, invite a few first-time visitors to walk the entire route with only the paper guide in hand and revise every confusing arrow before final printing.',
            zh: '草图印出后，邀请几位首次来访的客人仅凭纸质地图走完全程，并在定稿付印前修正每一处令人困惑的箭头。',
            segments: [
              { text: 'Once a draft map is printed,', role: 'clause', label: 'Once 引导时间/条件状语从句' },
              { text: 'invite a few first-time visitors to walk the entire route', role: 'trunk', label: '祈使句主干一' },
              { text: 'with only the paper guide in hand', role: 'modifier', label: 'with 复合结构作伴随方式状语' },
              { text: 'and revise every confusing arrow before final printing.', role: 'trunk', label: '并列祈使句主干二' }
            ],
            trunkSummary: 'Invite visitors to walk the route and revise every confusing arrow.',
            modifierSummary: 'Once 意为“一旦……就……”，主句由 and 连接两个动词原形构成的祈使句。',
            gaokaoGrammarPoint: 'Once 状语从句 + 并列祈使句 + with 复合结构',
            miniDrill: {
              prompt: '判断 revise 为何用动词原形而非不定式或分词。',
              answer: 'revise 与句中祈使动词 invite 并列，同受 and 连接，并非与 walk 并列。',
              tip: '根据语义判断并列连词层级：邀请访客去走、然后（地图制作者）去修订箭头。'
            }
          }
        ],
        questions: [
          {
            qNo: 36,
            typeTag: '主旨过渡',
            stem: '36. 填入第 1 段空缺处，使上下文衔接最恰当的选项是：',
            answer: 'E',
            evidenceQuote: 'A thoughtfully crafted bilingual walking map does more than prevent wrong turns. ___36___ Here are practical principles...',
            paraphraseMap: 'does more than prevent wrong turns → 不仅防迷路，更进一步连接游客与当地生计及自豪感（It connects...）',
            distractors: 'B 项主张用数字应用取代纸质地图，与末段“纸质地图实测”直接矛盾。',
            analysis: '前句有 “does more than prevent wrong turns”（不仅限于防止走错路），后句顺理成章用 It 承接 map，升华其对乡村生计与文化自豪感的连接作用，故选 E。'
          },
          {
            qNo: 37,
            typeTag: '细节展开',
            stem: '37. 填入第 2 段空缺处，使上下文衔接最恰当的选项是：',
            answer: 'C',
            evidenceQuote: '...gather retired craftspeople, tea farmers, and local teachers for an afternoon walk. ___37___ An ancient stone bridge built for carrying bamboo... carries far richer meaning...',
            paraphraseMap: 'They 指代前句的 retired craftspeople, tea farmers, and local teachers；authentic stories 呼应后句古桥古井故事',
            distractors: 'A、D、F 分别对应后文各段主题，不能呼应本段对老人讲述地方掌故的描述。',
            analysis: '空前提到召集老手艺人、茶农与乡村教师一同散步，空后举例说明古桥与古井背后的故事，C 项中 They 指代这些乡村长者并自然引出“真实故事”，选 C。'
          },
          {
            qNo: 38,
            typeTag: '段落主旨',
            stem: '38. 填入第 3 段段首处，概括本段核心原则的选项是：',
            answer: 'A',
            evidenceQuote: '___38___ Tourists appreciate knowing whether a hillside lane involves steep stone steps... Marking estimated walking times between landmarks... helps visitors...',
            paraphraseMap: 'path difficulty ↔ steep stone steps, muddy orchard tracks；timing ↔ estimated walking times',
            distractors: 'D 项讨论英文地道翻译，G 项“限制游客在铺装公路”与生态徒步导览主旨相悖。',
            analysis: '本段先谈山路坡度与路况难易（path difficulty），再谈标注步行时长（timing），A 项完美充当本段中心句，故选 A。'
          },
          {
            qNo: 39,
            typeTag: '细节补充',
            stem: '39. 填入第 4 段空缺处，衔接商户标注建议的选项是：',
            answer: 'F',
            evidenceQuote: '...use clean, subtle icons for family-run noodle shops, seasonal citrus stalls, and woodblock-printing studios. ___39___ In this way, foot traffic turns naturally into household income...',
            paraphraseMap: 'family-run noodle shops / studios → Include short opening hours（标明营业时段以免游客吃闭门羹）',
            distractors: 'B 项、G 项均为无关或相反干扰项；D 项属于第 5 段英文翻译话题。',
            analysis: '空前说明在地图上标注家庭面馆、果摊和版画工坊，空后说“如此一来客流转化为收入”，中间填入 F 项“附注简短营业时间以免客人敲闭门”，在逻辑与实操上衔接紧凑，故选 F。'
          },
          {
            qNo: 40,
            typeTag: '语篇衔接',
            stem: '40. 填入第 5 段空缺处，紧扣首句主题展开的选项是：',
            answer: 'D',
            evidenceQuote: 'Pay close attention to how English descriptions are phrased. Word-for-word machine translations often confuse foreign guests or flatten poetic place names. ___40___ Once a draft map is printed...',
            paraphraseMap: 'how English descriptions are phrased + avoid word-for-word machine translations ↔ Keep English notes natural and faithful to local culture',
            distractors: 'C 项已在第 2 段使用；F 项涉及开店营业时间，与本段语言表达主题无关。',
            analysis: '本段首句强调打磨英文表述，第二句批评机器逐字直译生硬失真，空缺处应顺势提出正确做法“保持英文说明自然地道并忠于乡土文化”，故选 D。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 乡村文旅融合',
            source: '双语手绘步行地图为历史悠久的古村落注入了崭新的活力。',
            reference: 'Bilingual hand-drawn walking maps inject fresh vitality into ancient villages with rich history.',
            keyPoints: [
              { label: 'inject fresh vitality into ancient villages', patterns: ['vitality', 'ancient villages'] }
            ]
          },
          {
            directionLabel: '汉译英 · 生态旅游增收',
            source: '通过合理引导客流，当地居民成功把绿水青山转化为持久财富。',
            reference: 'By guiding visitor flow thoughtfully, local residents succeed in turning green mountains into lasting wealth.',
            keyPoints: [
              { label: 'turn green mountains into lasting wealth', patterns: ['lasting wealth'] }
            ]
          }
        ]
      },

      // 6. Cloze - health_wellbeing
      {
        q_id: 'qb_en_hb_s07_06',
        sectionKey: 'cloze',
        topicKey: 'health_wellbeing',
        title: 'Morning Swimming Habit That Cured Chronic Back Stiffness',
        stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。

After eight years of leaning over lab notebooks and computer screens, my lower back felt as rigid as dry timber every morning. Painkillers brought only brief ___41___, and long weekend naps somehow left me even more exhausted. When an old classmate suggested joining her at the neighborhood pool at 6:30 a.m., I nearly laughed. I could barely touch my toes, let alone swim before sunrise.

Still, one frosty Tuesday in October, I packed a towel and stepped onto the wet tiles, ___42___ to leave after ten quiet minutes. The moment I eased into the warm lane, however, the constant downward ___43___ on my spine seemed to vanish. Buoyancy held my weight effortlessly, letting stiff muscles finally ___44___ for the first time in years.

The opening two weeks were far from graceful. I swallowed water whenever I turned my head too ___45___, and my legs cramped halfway down the 25-meter lane. Twice I almost ___46___ my gym bag in the back of the closet. Yet my friend kept a steady ___47___ beside me, reminding me to exhale slowly underwater instead of fighting the current.

By November, something unexpected shifted. Not only did I finish twenty laps without stopping, but the dull ache between my shoulders also began to ___48___. Walking into my morning classroom felt lighter; even stressful grading sessions no longer ___49___ my patience. Swimming had taught my body how to release tension rather than ___50___ it up all week.

Half a year later, the early alarm no longer feels like a ___51___. Watching pale daylight ripple across the water gives me thirty minutes of pure ___52___ before messages and bells take over the day. Health, I learned, rarely arrives through dramatic resolutions; it grows quietly from small, ___53___ choices repeated in the dark. Whenever students ask how I stay energetic through exam season, I simply smile and point to the worn ___54___ drying beside my office window—proof that steady motion can gently ___55___ what years of sitting wore down.

41. A. relief   B. warning   C. regret   D. silence
42. A. terrified   B. determined   C. ashamed   D. puzzled
43. A. shelter   B. signal   C. pull   D. praise
44. A. freeze   B. loosen   C. tighten   D. ache
45. A. calmly   B. neatly   C. lazily   D. abruptly
46. A. abandoned   B. repaired   C. donated   D. decorated
47. A. profit   B. secret   C. pace   D. burden
48. A. deepen   B. fade   C. spread   D. multiply
49. A. widened   B. tested   C. protected   D. admired
50. A. bottle   B. give   C. wake   D. clear
51. A. reward   B. hobby   C. punishment   D. vacation
52. A. chaos   B. noise   C. clarity   D. doubt
53. A. reckless   B. consistent   C. temporary   D. expensive
54. A. goggles   B. chalk   C. blanket   D. keyboard
55. A. consume   B. damage   C. replace   D. restore`,
        sentences: [
          {
            id: 's_1',
            en: 'After eight years of leaning over lab notebooks and computer screens, my lower back felt as rigid as dry timber every morning.',
            zh: '连续八年伏案翻看实验记录与电脑屏幕后，每天清晨我的下背部都僵硬得如同干木一般。',
            highlightWords: ['rigid', 'lean']
          },
          {
            id: 's_2',
            en: 'The moment I eased into the warm lane, however, the constant downward pull on my spine seemed to vanish.',
            zh: '然而，当我缓缓滑入温暖泳道的那一刻，脊柱上持续向下的沉重牵引力仿佛瞬间消失了。',
            highlightWords: ['ease', 'spine', 'vanish']
          },
          {
            id: 's_3',
            en: 'Yet my friend kept a steady pace beside me, reminding me to exhale slowly underwater instead of fighting the current.',
            zh: '但朋友始终在我身旁保持着稳定的游速，提醒我在水下缓缓吐气，不要一味与水流对抗。',
            highlightWords: ['steady', 'exhale', 'current']
          },
          {
            id: 's_4',
            en: 'Swimming had taught my body how to release tension rather than bottle it up all week.',
            zh: '游泳教会了我的身体如何及时释放紧绷，而不是将压力积攒一整周。',
            highlightWords: ['release', 'tension']
          },
          {
            id: 's_5',
            en: 'Watching pale daylight ripple across the water gives me thirty minutes of pure clarity before messages and bells take over the day.',
            zh: '看着微亮的天光在水面荡开涟漪，在讯息与铃声接管我的一天前，我拥有了三十分钟纯粹的清醒时光。',
            highlightWords: ['ripple', 'clarity']
          },
          {
            id: 's_6',
            en: 'Health, I learned, rarely arrives through dramatic resolutions; it grows quietly from small, consistent choices repeated in the dark.',
            zh: '我逐渐领悟到，健康很少源于轰轰烈烈的决心，它悄然生长于黎明微光前一次次微小而持之以恒的选择之中。',
            highlightWords: ['resolution', 'consistent']
          }
        ],
        vocabNetwork: [
          {
            word: 'rigid',
            phonetic: '/ˈrɪdʒɪd/',
            textbookRef: '人教版选修四 Unit 1 P6',
            polysemyAndPos: 'adj. 僵硬的，死板的，缺乏变通的',
            wordFamily: 'rigid adj. → rigidity n. 僵化，刚性 → rigidly adv. 僵硬地',
            confusable: { pairs: 'rigid / vivid', mnemonic: 'rigid 肌肉或制度“死板僵硬”；vivid 画面或描述“鲜活生动”' },
            synonyms: 'stiff, inflexible, tense',
            antonyms: 'flexible, relaxed, supple',
            collocations: 'feel rigid in the morning; rigid schedule'
          },
          {
            word: 'relief',
            phonetic: '/rɪˈliːf/',
            textbookRef: '人教版必修二 Unit 4 P39',
            polysemyAndPos: 'n. （疼痛/焦虑的）缓解，宽慰，救济',
            wordFamily: 'relieve v. 缓解 → relief n. 舒缓，宽慰 → relieved adj. 如释重负的',
            confusable: { pairs: 'relief / belief', mnemonic: 're- 再次（减轻疼痛即“缓解”）；be-（内心笃信即“信念”）' },
            synonyms: 'ease, comfort, alleviation',
            antonyms: 'agony, distress, pressure',
            collocations: 'bring brief relief; sigh in relief'
          },
          {
            word: 'buoyancy',
            phonetic: '/ˈbɔɪənsi/',
            textbookRef: '人教版选修三 Unit 4 P42',
            polysemyAndPos: 'n. 浮力；乐观轻快的精神状态',
            wordFamily: 'buoy n. 浮标 / v. 托起 → buoyant adj. 有浮力的；轻快的 → buoyancy n. 浮力',
            confusable: { pairs: 'buoyancy / balance', mnemonic: 'buoyancy 专指水中的“向上浮力”；balance 指“平衡”' },
            synonyms: 'flotation, lightness, uplift',
            antonyms: 'heaviness, sinking, gravity',
            collocations: 'buoyancy held my weight; economic buoyancy'
          },
          {
            word: 'abruptly',
            phonetic: '/əˈbrʌptli/',
            textbookRef: '人教版选修一 Unit 4 P41',
            polysemyAndPos: 'adv. 突然地，唐突生硬地，猛然',
            wordFamily: 'abrupt adj. 突然的 → abruptly adv. 猛地 → abruptness n. 唐突',
            confusable: { pairs: 'abruptly / gradually', mnemonic: 'abruptly 一瞬间猛转；gradually 循序渐进地' },
            synonyms: 'suddenly, sharply, unexpectedly',
            antonyms: 'smoothly, gently, gradually',
            collocations: 'turn one’s head abruptly; stop abruptly'
          },
          {
            word: 'exhale',
            phonetic: '/eksˈheɪl/',
            textbookRef: '人教版选修二 Unit 2 P16',
            polysemyAndPos: 'v. 呼气，吐气（与 inhale 吸气相对）',
            wordFamily: 'exhale v. → exhalation n. 呼气',
            confusable: { pairs: 'exhale / inhale', mnemonic: 'ex- 向外吐气；in- 向里吸气' },
            synonyms: 'breathe out, sigh out',
            antonyms: 'inhale, breathe in',
            collocations: 'exhale slowly underwater; inhale fresh air'
          },
          {
            word: 'clarity',
            phonetic: '/ˈklærəti/',
            textbookRef: '人教版选修三 Unit 1 P9',
            polysemyAndPos: 'n. 清醒，清晰明朗，清澈度',
            wordFamily: 'clear adj. 清晰的 → clarify v. 澄清 → clarity n. 清晰，头脑清明',
            confusable: { pairs: 'clarity / charity', mnemonic: 'clarity（cl- 清晰明朗）；charity（ch- 慈善公益）' },
            synonyms: 'clearness, lucidity, focus',
            antonyms: 'confusion, cloudiness, chaos',
            collocations: 'mental clarity; thirty minutes of pure clarity'
          },
          {
            word: 'consistent',
            phonetic: '/kənˈsɪstənt/',
            textbookRef: '人教版选修二 Unit 3 P26',
            polysemyAndPos: 'adj. 始终如一的，坚持不懈的，一致的',
            wordFamily: 'consist v. 组成/一致 → consistent adj. 一贯的 → consistently adv. 持续地',
            confusable: { pairs: 'consistent / persistent', mnemonic: 'consistent 侧重频率步调“规律一致”；persistent 侧重面对阻力“执着不放弃”' },
            synonyms: 'steady, regular, reliable',
            antonyms: 'irregular, erratic, temporary',
            collocations: 'small consistent choices; consistent with'
          },
          {
            word: 'bottle up',
            phonetic: '/ˈbɒtl ʌp/',
            textbookRef: '人教版选修一 Unit 4 P43',
            polysemyAndPos: 'phr. v. 压抑、憋住（情绪或压力）（熟词生义）',
            wordFamily: 'bottle n. 瓶子 → bottle up 装进瓶子封存 → 压抑情绪',
            confusable: { pairs: 'bottle up / build up', mnemonic: 'bottle up 刻意憋住压抑情绪；build up 逐步积累增强' },
            synonyms: 'suppress, hold back, repress',
            antonyms: 'release, vent, express',
            collocations: 'bottle up tension; bottle up anger'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'The moment I eased into the warm lane, however, the constant downward pull on my spine seemed to vanish.',
            zh: '然而，当我缓缓滑入温暖泳道的那一刻，脊柱上持续向下的沉重牵引力仿佛瞬间消失了。',
            segments: [
              { text: 'The moment I eased into the warm lane,', role: 'clause', label: 'the moment 引导时间状语从句' },
              { text: 'however,', role: 'modifier', label: '转折插入副词' },
              { text: 'the constant downward pull on my spine seemed to vanish.', role: 'trunk', label: '主句（主语 + 介词后置定语 + seem to do）' }
            ],
            trunkSummary: 'the downward pull seemed to vanish.',
            modifierSummary: 'the moment 起连词作用引导时间状语从句，相当于 as soon as，无需再加 when。',
            gaokaoGrammarPoint: '名词词组 the moment 引导时间状语从句',
            miniDrill: {
              prompt: '替换 the moment 并说明为何不能在其后加 when。',
              answer: '可替换为 as soon as / immediately；the moment 本身已充当从属连词，再加 when 会造成连词冗余。',
              tip: '类似时间连词名词组还有 the minute, the instant, every time。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Not only did I finish twenty laps without stopping, but the dull ache between my shoulders also began to fade.',
            zh: '我不仅一口气游完了二十个来回，双肩之间隐隐作痛的酸胀感也开始渐渐消退。',
            segments: [
              { text: 'Not only did I finish twenty laps without stopping,', role: 'trunk', label: 'Not only 置句首引发部分倒装分句' },
              { text: 'but the dull ache between my shoulders also began to fade.', role: 'trunk', label: 'but also 引出正常语序分句' }
            ],
            trunkSummary: 'I finished twenty laps, and the ache began to fade.',
            modifierSummary: 'Not only... but also... 连接两个并列分句且 Not only 位于句首时，前一分句部分倒装，后一分句不倒装。',
            gaokaoGrammarPoint: 'Not only 位于句首的部分倒装句型（前倒后不倒）',
            miniDrill: {
              prompt: '指出若将 Not only 移回 I 之后，前半句该如何还原语序。',
              answer: 'I not only finished twenty laps without stopping...',
              tip: '还原正常语序时助动词 did 消失，动词 finish 恢复过去式 finished。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Watching pale daylight ripple across the water gives me thirty minutes of pure clarity before messages and bells take over the day.',
            zh: '看着微亮的天光在水面荡开涟漪，在讯息与铃声接管我的一天前，我拥有了三十分钟纯粹的清醒时光。',
            segments: [
              { text: 'Watching pale daylight ripple across the water', role: 'trunk', label: '动名词短语作主语（含感官动词 watch + 宾语 + 原形）' },
              { text: 'gives me thirty minutes of pure clarity', role: 'trunk', label: '单数谓语与双宾语' },
              { text: 'before messages and bells take over the day.', role: 'clause', label: 'before 引导时间状语从句' }
            ],
            trunkSummary: 'Watching daylight ripple gives me thirty minutes of clarity.',
            modifierSummary: 'watch sth. do sth. 表示观看某事发生的全过程。',
            gaokaoGrammarPoint: '动名词短语作主语 + 感官动词复合宾语',
            miniDrill: {
              prompt: '说明 ripple 在此句中的语法功能及为何用原形。',
              answer: 'ripple 作宾语 pale daylight 的补足语，感官动词 watch 后接不带 to 的不定式强调完整动态画面。',
              tip: '感官动词 see/watch/hear + 宾语 + do 表示看到/听到动作过程，doing 强调正在进行。'
            }
          }
        ],
        questions: [
          { qNo: 41, typeTag: '名词辨析', stem: '41. Painkillers brought only brief ___.', options: ['A. relief', 'B. warning', 'C. regret', 'D. silence'], answer: 'A', evidenceQuote: 'Painkillers brought only brief relief, and long weekend naps somehow left me even more exhausted.', paraphraseMap: '止痛药仅带来短暂缓解（relief）', distractors: 'warning 警告、regret 后悔、silence 沉默均与止痛药效果无关。', analysis: '由前句背部僵硬疼痛可知，止痛药只带来短暂的“缓解（relief）”，故选 A。' },
          { qNo: 42, typeTag: '形容词辨析', stem: '42. ...stepped onto the wet tiles, ___ to leave after ten quiet minutes.', options: ['A. terrified', 'B. determined', 'C. ashamed', 'D. puzzled'], answer: 'B', evidenceQuote: '...packed a towel and stepped onto the wet tiles, determined to leave after ten quiet minutes.', paraphraseMap: '心意已决仅待十分钟就走（be determined to do）', distractors: 'terrified 恐惧的、ashamed 羞愧的、puzzled 困惑的均不接不定式表下决心离开。', analysis: '作者起初对晨泳并不抱希望，暗下决心游十分钟就走，be determined to do 符合语境，选 B。' },
          { qNo: 43, typeTag: '名词辨析', stem: '43. ...the constant downward ___ on my spine seemed to vanish.', options: ['A. shelter', 'B. signal', 'C. pull', 'D. praise'], answer: 'C', evidenceQuote: 'Buoyancy held my weight effortlessly...', paraphraseMap: '重力对脊柱持续向下的牵拉力（downward pull）因水的浮力而消失', distractors: 'shelter 庇护所、signal 信号、praise 赞扬均不与 downward on my spine 搭配。', analysis: '下句提到浮力轻松托起体重，可见入水前作用于脊柱的是持续向下的“牵引力（pull）”，选 C。' },
          { qNo: 44, typeTag: '动词辨析', stem: '44. ...letting stiff muscles finally ___ for the first time in years.', options: ['A. freeze', 'B. loosen', 'C. tighten', 'D. ache'], answer: 'B', evidenceQuote: '...letting stiff muscles finally loosen for the first time in years.', paraphraseMap: 'stiff（僵硬）与 loosen（舒缓放松）构成反义呼应', distractors: 'freeze 冻僵、tighten 绷紧、ache 作痛均与浮力减压后的舒适感相悖。', analysis: '前文交代肌肉僵硬（stiff），进入温水后终于得以“放松舒展（loosen）”，故选 B。' },
          { qNo: 45, typeTag: '副词辨析', stem: '45. I swallowed water whenever I turned my head too ___.', options: ['A. calmly', 'B. neatly', 'C. lazily', 'D. abruptly'], answer: 'D', evidenceQuote: 'The opening two weeks were far from graceful. I swallowed water whenever I turned my head too abruptly...', paraphraseMap: '新手动作生硬，转头太猛/太突然（abruptly）就呛水', distractors: 'calmly 平静地、neatly 利落地、lazily 懒散地均不会导致呛水窘态。', analysis: '首句点明头两周动作远谈不上优雅，转头太“猛然（abruptly）”导致呛水，选 D。' },
          { qNo: 46, typeTag: '动词辨析', stem: '46. Twice I almost ___ my gym bag in the back of the closet.', options: ['A. abandoned', 'B. repaired', 'C. donated', 'D. decorated'], answer: 'A', evidenceQuote: 'Twice I almost abandoned my gym bag in the back of the closet.', paraphraseMap: '萌生退意差点把泳包弃置衣柜深处（abandoned）', distractors: 'repaired 修补、donated 捐赠、decorated 装饰均不符合半途而废的心理。', analysis: '两次抽筋呛水后差点打退堂鼓，几乎将健身包“丢弃/搁置（abandoned）”在柜子深处，选 A。' },
          { qNo: 47, typeTag: '名词辨析', stem: '47. Yet my friend kept a steady ___ beside me...', options: ['A. profit', 'B. secret', 'C. pace', 'D. burden'], answer: 'C', evidenceQuote: 'Yet my friend kept a steady pace beside me, reminding me to exhale slowly...', paraphraseMap: 'keep a steady pace 保持稳定游速带游', distractors: 'profit 利润、secret 秘密、burden 负担均不符合陪游语境。', analysis: '朋友在旁以稳定“节奏（pace）”领游并提醒吐气，故选 C。' },
          { qNo: 48, typeTag: '动词辨析', stem: '48. ...the dull ache between my shoulders also began to ___.', options: ['A. deepen', 'B. fade', 'C. spread', 'D. multiply'], answer: 'B', evidenceQuote: 'Not only did I finish twenty laps without stopping, but the dull ache between my shoulders also began to fade.', paraphraseMap: '不仅游完二十圈，肩部钝痛也逐渐消退（fade）', distractors: 'deepen 加深、spread 蔓延、multiply 倍增均与健康好转逻辑相反。', analysis: '由 Not only... but also 的递进正向变化可知，疼痛开始“消退（fade）”，选 B。' },
          { qNo: 49, typeTag: '动词辨析', stem: '49. ...even stressful grading sessions no longer ___ my patience.', options: ['A. widened', 'B. tested', 'C. protected', 'D. admired'], answer: 'B', evidenceQuote: '...even stressful grading sessions no longer tested my patience.', paraphraseMap: 'test one’s patience 考验耐心', distractors: 'widened 拓宽、protected 保护、admired 钦佩均不与 stress 形成合理搭配。', analysis: '压力繁重的阅卷工作通常最容易“考验耐心（test one’s patience）”，泳后心态更平和故不再焦躁，选 B。' },
          { qNo: 50, typeTag: '动词短语', stem: '50. ...how to release tension rather than ___ it up all week.', options: ['A. bottle', 'B. give', 'C. wake', 'D. clear'], answer: 'A', evidenceQuote: 'Swimming had taught my body how to release tension rather than bottle it up all week.', paraphraseMap: 'release（释放）与 bottle up（压抑积攒）构成鲜明对比', distractors: 'give up 放弃、wake up 唤醒、clear up 清理均不与 tension 构成“压抑积攒”反义对比。', analysis: 'rather than 连接正反对照，学会释放紧张而非把压力“憋闷积压（bottle up）”，故选 A。' },
          { qNo: 51, typeTag: '名词辨析', stem: '51. Half a year later, the early alarm no longer feels like a ___.', options: ['A. reward', 'B. hobby', 'C. punishment', 'D. vacation'], answer: 'C', evidenceQuote: 'Half a year later, the early alarm no longer feels like a punishment.', paraphraseMap: '起初对六点半早起避之不及如同受罚（punishment），半年后不再觉得煎熬', distractors: 'reward 奖赏、hobby 爱好、vacation 假期均不符合 no longer 的态度反转。', analysis: '早期抗拒早起，半年后习惯成自然，闹钟不再像一种“惩罚（punishment）”，选 C。' },
          { qNo: 52, typeTag: '名词辨析', stem: '52. ...gives me thirty minutes of pure ___ before messages and bells take over...', options: ['A. chaos', 'B. noise', 'C. clarity', 'D. doubt'], answer: 'C', evidenceQuote: 'Watching pale daylight ripple across the water gives me thirty minutes of pure clarity...', paraphraseMap: '在琐事纷扰前享有的三十分钟纯粹清明（clarity）', distractors: 'chaos 混乱、noise 喧嚣、doubt 怀疑均与水波晨光的宁静治愈氛围相悖。', analysis: '独处水面的晨间时刻带来内心的“清晰宁静（clarity）”，与后半句被消息铃声淹没形成对照，选 C。' },
          { qNo: 53, typeTag: '形容词辨析', stem: '53. ...it grows quietly from small, ___ choices repeated in the dark.', options: ['A. reckless', 'B. consistent', 'C. temporary', 'D. expensive'], answer: 'B', evidenceQuote: '...it grows quietly from small, consistent choices repeated in the dark.', paraphraseMap: 'repeated in the dark 复现“持续一致的（consistent）”日常微选择', distractors: 'reckless 鲁莽的、temporary 暂时的、expensive 昂贵的均不符合 repeated 所暗示的长期坚持。', analysis: '由后置定语 repeated 可知，健康源于微小而“持之以恒的（consistent）”选择，故选 B。' },
          { qNo: 54, typeTag: '名词辨析', stem: '54. ...point to the worn ___ drying beside my office window...', options: ['A. goggles', 'B. chalk', 'C. blanket', 'D. keyboard'], answer: 'A', evidenceQuote: '...point to the worn goggles drying beside my office window...', paraphraseMap: '办公窗边晾干的物品自然是磨损的泳镜（goggles）', distractors: 'chalk 粉笔、blanket 毛毯、keyboard 键盘均与早晨游泳晾晒物品不符。', analysis: '通篇讲述晨泳习惯，在窗边晾干（drying）且有使用痕迹的装备应为“泳镜（goggles）”，选 A。' },
          { qNo: 55, typeTag: '动词辨析', stem: '55. ...proof that steady motion can gently ___ what years of sitting wore down.', options: ['A. consume', 'B. damage', 'C. replace', 'D. restore'], answer: 'D', evidenceQuote: '...proof that steady motion can gently restore what years of sitting wore down.', paraphraseMap: 'restore（修复恢复）与 wore down（磨损消耗）形成首尾呼应', distractors: 'consume 消耗、damage 损害、replace 替代均不能表达运动对久坐劳损的修复作用。', analysis: '末句升华主旨：持续温和的运动能够“修复（restore）”多年久坐造成的身体损耗，故选 D。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 压力缓解与健康',
            source: '规律的晨间游泳帮助我有效缓解了长期积累的工作压力与背痛。',
            reference: 'Regular morning swimming helped me effectively relieve work stress and back pain built up over time.',
            keyPoints: [
              { label: 'relieve stress', patterns: ['relieve'] }
            ]
          },
          {
            directionLabel: '汉译英 · 身心焕新',
            source: '在清爽的水中游完几圈使我在开启一天的课堂前身心焕然一新。',
            reference: 'Swimming a few laps in cool water refreshes both body and mind before my classes begin.',
            keyPoints: [
              { label: 'refresh both body and mind', patterns: ['refresh', 'body and mind'] }
            ]
          }
        ]
      },

      // 7. Grammar Cloze - space_science
      {
        q_id: 'qb_en_hb_s07_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'space_science',
        title: 'FAST Sky-Eye Telescope Detecting Pulsars in Deep Space',
        stem_text: `阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。

Nestled inside a natural bowl-shaped valley in Guizhou Province, the Five-hundred-meter Aperture Spherical radio Telescope—widely known ___56___ China's "Sky Eye"—is listening quietly to the distant universe. Since its full operation began, this giant dish ___57___ (identify) more than 900 new pulsars, far exceeding the combined discoveries of other radio telescopes during the same period.

Pulsars are rapidly spinning dead stars that send out regular beams of radio waves like cosmic lighthouses. Detecting their faint signals ___58___ (require) extraordinary sensitivity, because those pulses travel across thousands of light-years before reaching Earth. Rather than moving its massive 4,450-panel reflector as a whole, FAST relies on thousands of steel cables to adjust tiny sections of the surface ___59___ (accurate) in real time.

Behind every signal lies years of patient teamwork. Engineers hike along steep mountain ridges in mist and rain ___60___ (inspect) cables and clean delicate receivers. Meanwhile, young astronomers analyze mountains of radio data, separating genuine stellar beats from everyday interference caused by satellites and mobile phones.

In 2023, researchers using FAST spotted key evidence of low-frequency gravitational waves, ___61___ major step toward understanding how giant black holes merge at the hearts of galaxies. Today, observing time on the telescope is open to scientists worldwide ___62___ proposals pass strict peer review. By sharing these ___63___ (value) sky surveys across borders, China's Sky Eye is turning bold curiosity into a ___64___ (share) human adventure. For high school students gazing up at night, the dish in Guizhou serves as a reminder ___65___ the deepest secrets of space still await patient listeners.`,
        sentences: [
          {
            id: 's_1',
            en: 'Nestled inside a natural bowl-shaped valley in Guizhou Province, the Five-hundred-meter Aperture Spherical radio Telescope—widely known as China\'s "Sky Eye"—is listening quietly to the distant universe.',
            zh: '坐落于贵州省一处天然喀斯特洼地之中，500米口径球面射电望远镜——广为人知的“中国天眼”——正静静聆听着遥远的深空。',
            highlightWords: ['nestle', 'spherical', 'distant']
          },
          {
            id: 's_2',
            en: 'Pulsars are rapidly spinning dead stars that send out regular beams of radio waves like cosmic lighthouses.',
            zh: '脉冲星是高速自转的致密恒星残骸，宛如宇宙灯塔般发出规律的射电波束。',
            highlightWords: ['spin', 'beam', 'cosmic']
          },
          {
            id: 's_3',
            en: 'Rather than moving its massive 4,450-panel reflector as a whole, FAST relies on thousands of steel cables to adjust tiny sections of the surface accurately in real time.',
            zh: '“天眼”并未整体转动庞大的 4450 块反射面板，而是依靠数千根钢索实时精准微调局部反射面。',
            highlightWords: ['massive', 'reflector', 'adjust']
          },
          {
            id: 's_4',
            en: 'Meanwhile, young astronomers analyze mountains of radio data, separating genuine stellar beats from everyday interference caused by satellites and mobile phones.',
            zh: '与此同时，年轻天文学家们分析海量射电数据，将真实的恒星脉冲与卫星及手机造成的日常电磁干扰剥离开来。',
            highlightWords: ['astronomer', 'genuine', 'interference']
          },
          {
            id: 's_5',
            en: 'Today, observing time on the telescope is open to scientists worldwide whose proposals pass strict peer review.',
            zh: '如今，只要科研提案通过严格的同行评审，世界各地的科学家均可申请使用这台望远镜的观测时间。',
            highlightWords: ['proposal', 'strict', 'peer']
          },
          {
            id: 's_6',
            en: 'For high school students gazing up at night, the dish in Guizhou serves as a reminder that the deepest secrets of space still await patient listeners.',
            zh: '对于仰望夜空的高中生而言，贵州群山间的这口“大锅”提醒着我们：宇宙最深邃的奥秘仍在等待耐心的聆听者。',
            highlightWords: ['gaze', 'reminder', 'await']
          }
        ],
        vocabNetwork: [
          {
            word: 'nestle',
            phonetic: '/ˈnesl/',
            textbookRef: '人教版选修四 Unit 2 P16',
            polysemyAndPos: 'v. 舒适地坐落于，依偎，安卧',
            wordFamily: 'nest n. 巢穴 → nestle v. 依山而建，依偎',
            confusable: { pairs: 'nestle / wrestle', mnemonic: 'nestle 像在鸟巢（nest）里安稳依偎；wrestle 指费力摔跤搏斗' },
            synonyms: 'sit, lie sheltered, settle',
            antonyms: 'loom exposed, tower bleakly',
            collocations: 'nestled inside a natural valley; nestle against'
          },
          {
            word: 'exceed',
            phonetic: '/ɪkˈsiːd/',
            textbookRef: '人教版选修二 Unit 1 P8',
            polysemyAndPos: 'v. 超过，超出（数量/预期/限制）',
            wordFamily: 'exceed v. → exceeding adj. 极度的 → exceedingly adv. 非常地',
            confusable: { pairs: 'exceed / excel', mnemonic: 'ex- 超过界限（数量超标/超出总量）；excel 擅长胜过他人' },
            synonyms: 'surpass, top, outstrip',
            antonyms: 'fall short of, trail',
            collocations: 'exceed combined discoveries; exceed expectations'
          },
          {
            word: 'extraordinary',
            phonetic: '/ɪkˈstrɔːdnri/',
            textbookRef: '人教版选修一 Unit 1 P3',
            polysemyAndPos: 'adj. 非凡的，极度敏锐的，异乎寻常的',
            wordFamily: 'ordinary 普通的 → extraordinary 非凡的 → extraordinarily adv. 极其',
            confusable: { pairs: 'extraordinary / extravagant', mnemonic: 'extra- 超出 + ordinary 寻常 → 非凡；extravagant 指花钱铺张奢侈' },
            synonyms: 'remarkable, exceptional, outstanding',
            antonyms: 'ordinary, average, unremarkable',
            collocations: 'extraordinary sensitivity; extraordinary achievement'
          },
          {
            word: 'adjust',
            phonetic: '/əˈdʒʌst/',
            textbookRef: '人教版选修一 Unit 4 P40',
            polysemyAndPos: 'v. 校准微调，调节；适应（环境）',
            wordFamily: 'adjust v. → adjustment n. 调整，校准 → adjustable adj. 可调节的',
            confusable: { pairs: 'adjust / adapt', mnemonic: 'adjust 偏重精密微调机械或自身习惯；adapt 偏重改变自身以适应全新环境' },
            synonyms: 'calibrate, regulate, fine-tune',
            antonyms: 'disrupt, fix rigidly',
            collocations: 'adjust tiny sections accurately; adjust to microgravity'
          },
          {
            word: 'interference',
            phonetic: '/ˌɪntəˈfɪərəns/',
            textbookRef: '人教版选修三 Unit 4 P43',
            polysemyAndPos: 'n. 信号干扰，干涉，妨碍',
            wordFamily: 'interfere v. 干涉，干扰 → interference n. 干扰信号',
            confusable: { pairs: 'interference / inference', mnemonic: 'interfere 中间有 ter（介入打断即“干扰”）；infer 推论 → inference 推理结论' },
            synonyms: 'disturbance, disruption, static',
            antonyms: 'clarity, assistance, smoothness',
            collocations: 'electromagnetic interference; everyday interference'
          },
          {
            word: 'genuine',
            phonetic: '/ˈdʒenjuɪn/',
            textbookRef: '人教版选修四 Unit 3 P30',
            polysemyAndPos: 'adj. 真实的，确凿的，真诚的',
            wordFamily: 'genuine adj. → genuinely adv. 真诚地，确实地',
            confusable: { pairs: 'genuine / generous', mnemonic: 'genuine 真诚真实；generous 慷慨大方' },
            synonyms: 'authentic, real, true',
            antonyms: 'false, artificial, fake',
            collocations: 'genuine stellar beats; genuine curiosity'
          },
          {
            word: 'merge',
            phonetic: '/mɜːdʒ/',
            textbookRef: '人教版选修四 Unit 5 P53',
            polysemyAndPos: 'v. 合并，融合，汇入',
            wordFamily: 'merge v. → merger n. 合并（企业/天体）',
            confusable: { pairs: 'merge / emerge', mnemonic: 'merge 两物合二为一；e- 向外 + merge → 浮现出现' },
            synonyms: 'combine, unite, fuse',
            antonyms: 'split, separate, diverge',
            collocations: 'black holes merge; merge into one'
          },
          {
            word: 'await',
            phonetic: '/əˈweɪt/',
            textbookRef: '人教版必修三 Unit 4 P41',
            polysemyAndPos: 'v. 等待，等候（正式及物动词，后直接接宾语）',
            wordFamily: 'wait v. 等待（不及物，常接 for）→ await vt. 等候',
            confusable: { pairs: 'await / wait', mnemonic: 'await 是及物动词“await sb./sth.”不加 for；wait 需用 wait for' },
            synonyms: 'expect, anticipate, look forward to',
            antonyms: 'ignore, miss',
            collocations: 'await patient listeners; a bright future awaits'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Nestled inside a natural bowl-shaped valley in Guizhou Province, the Five-hundred-meter Aperture Spherical radio Telescope—widely known as China\'s "Sky Eye"—is listening quietly to the distant universe.',
            zh: '坐落于贵州省一处天然喀斯特洼地之中，500米口径球面射电望远镜——广为人知的“中国天眼”——正静静聆听着遥远的深空。',
            segments: [
              { text: 'Nestled inside a natural bowl-shaped valley in Guizhou Province,', role: 'nonfinite', label: '过去分词短语作地点伴随状语' },
              { text: 'the Five-hundred-meter Aperture Spherical radio Telescope', role: 'trunk', label: '主语中心词' },
              { text: '—widely known as China\'s "Sky Eye"—', role: 'modifier', label: '破折号插入语补充别称' },
              { text: 'is listening quietly to the distant universe.', role: 'trunk', label: '现在进行时谓语部分' }
            ],
            trunkSummary: 'the Telescope is listening to the distant universe.',
            modifierSummary: 'nestle 常以过去分词 nestled in... 置于句首表示建筑或地貌坐落于某处。',
            gaokaoGrammarPoint: '过去分词短语作地点状语 + 破折号同位解释',
            miniDrill: {
              prompt: '说出 Nestled in... 句首结构为何不加 is，以及主句谓语为何用单数 is listening。',
              answer: 'Nestled 为非谓语分词短语；主语为单数专有名词 telescope，双破折号内容为插入语不影响主谓一致。',
              tip: '遇到位于句首的 Located in / Situated in / Nestled in，首词均用过去分词。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Meanwhile, young astronomers analyze mountains of radio data, separating genuine stellar beats from everyday interference caused by satellites and mobile phones.',
            zh: '与此同时，年轻天文学家们分析海量射电数据，将真实的恒星脉冲与卫星及手机造成的日常电磁干扰剥离开来。',
            segments: [
              { text: 'Meanwhile, young astronomers analyze mountains of radio data,', role: 'trunk', label: '主句核心动作' },
              { text: 'separating genuine stellar beats from everyday interference', role: 'nonfinite', label: '现在分词短语作伴随状语' },
              { text: 'caused by satellites and mobile phones.', role: 'modifier', label: '过去分词短语作后置定语' }
            ],
            trunkSummary: 'young astronomers analyze radio data, separating beats from interference.',
            modifierSummary: '一个主句同时出现主动伴随分词 separating 与被动后置定语 caused by，动静结合精确交代数据清洗过程。',
            gaokaoGrammarPoint: '现在分词作伴随状语 + 过去分词作后置定语',
            miniDrill: {
              prompt: '判断 separating 与 caused 各自的逻辑主语。',
              answer: 'separating 的逻辑主语是主句主语 astronomers（主动）；caused 的逻辑主语是 interference（被动）。',
              tip: '非谓语解题铁律：状语看主句主语，定语看先行修饰名词。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'For high school students gazing up at night, the dish in Guizhou serves as a reminder that the deepest secrets of space still await patient listeners.',
            zh: '对于仰望夜空的高中生而言，贵州群山间的这口“大锅”提醒着我们：宇宙最深邃的奥秘仍在等待耐心的聆听者。',
            segments: [
              { text: 'For high school students gazing up at night,', role: 'modifier', label: '介词短语含现在分词后置定语' },
              { text: 'the dish in Guizhou serves as a reminder', role: 'trunk', label: '主句核心主谓宾' },
              { text: 'that the deepest secrets of space still await patient listeners.', role: 'clause', label: 'that 引导同位语从句解释 reminder 内容' }
            ],
            trunkSummary: 'the dish serves as a reminder that secrets await listeners.',
            modifierSummary: 'that 从句成分完整、语义独立，用来具体阐明抽象名词 reminder 的内涵，故为同位语从句而非定语从句。',
            gaokaoGrammarPoint: '抽象名词后的同位语从句（that 不作成分但不可省略）',
            miniDrill: {
              prompt: '如何快速区分此处的 that 从句是同位语从句而非定语从句？',
              answer: '从句主谓宾（secrets await listeners）完全齐全，that 在从句中不充当任何成分，只负责解释 reminder 的具体内容。',
              tip: 'reminder, news, fact, belief, evidence 等抽象名词后常接 that 同位语从句。'
            }
          }
        ],
        questions: [
          { qNo: 56, typeTag: '介词固定搭配', stem: '56. ...widely known ___ China\'s "Sky Eye"...', answer: 'as', evidenceQuote: 'widely known as China\'s "Sky Eye"', paraphraseMap: 'be known as 作为……而闻名 / 被称为……', distractors: '不可误填 for（因某事出名）或 to（为某人所知）。', analysis: '空格后为望远镜的别称 China\'s "Sky Eye"，表示“作为……而广为人知”应用固定搭配 known as，故填 as。' },
          { qNo: 57, typeTag: '动词时态与主谓一致', stem: '57. Since its full operation began, this giant dish ___ (identify) more than 900 new pulsars...', answer: 'has identified', evidenceQuote: 'Since its full operation began, this giant dish has identified more than 900 new pulsars...', paraphraseMap: 'since + 过去式从句作标志，主句用现在完成时；主语 dish 为单数', distractors: '不可忽略 since 时间轴而误填一般过去时 identified。', analysis: '句首出现“Since + 一般过去时时间状语从句”，主句动作从过去持续至今且产生累计成果，应用现在完成时；主语 this giant dish 为单数，故填 has identified。' },
          { qNo: 58, typeTag: '主谓一致与时态', stem: '58. Detecting their faint signals ___ (require) extraordinary sensitivity...', answer: 'requires', evidenceQuote: 'Detecting their faint signals requires extraordinary sensitivity...', paraphraseMap: '单个动名词短语作主语，谓语用第三人称单数', distractors: '不可被 signals 复数干扰而填原形 require。', analysis: '本句主语为动名词短语 Detecting their faint signals，表达客观科学事实，谓语动词需用一般现在时第三人称单数，故填 requires。' },
          { qNo: 59, typeTag: '词性转换（副词）', stem: '59. ...adjust tiny sections of the surface ___ (accurate) in real time.', answer: 'accurately', evidenceQuote: '...to adjust tiny sections of the surface accurately in real time.', paraphraseMap: '形容词 accurate 转换为副词修饰动词 adjust', distractors: '不可遗漏双写 c 及去 e 规律或误留形容词原形。', analysis: '此处需副词修饰前面的不定式动词 adjust，表示“精准地微调”，故填 accurately。' },
          { qNo: 60, typeTag: '非谓语动词（目的状语）', stem: '60. Engineers hike along steep mountain ridges in mist and rain ___ (inspect) cables...', answer: 'to inspect', evidenceQuote: 'Engineers hike along steep mountain ridges in mist and rain to inspect cables...', paraphraseMap: '徒步翻越山脊的目的是检修钢索，不定式作目的状语', distractors: '不可误填 inspecting（易与伴随混用）或 inspected。', analysis: '工程师在雨雾中攀登陡峭山脊是为了检查钢索与清理接收器，动词不定式表目的最精准，故填 to inspect。' },
          { qNo: 61, typeTag: '冠词', stem: '61. ...spotted key evidence of low-frequency gravitational waves, ___ major step toward understanding...', answer: 'a', evidenceQuote: '...spotted key evidence of low-frequency gravitational waves, a major step toward understanding...', paraphraseMap: '泛指“迈向理解……的重要一步”，单数可数名词 step 前用不定冠词', distractors: '不可填定冠词 the（并非唯一一步）或零冠词。', analysis: '同位语部分泛指科研进展中的“重要一步”，major 以辅音音素开头，故填不定冠词 a。' },
          { qNo: 62, typeTag: '定语从句关系代词', stem: '62. ...open to scientists worldwide ___ proposals pass strict peer review.', answer: 'whose', evidenceQuote: '...open to scientists worldwide whose proposals pass strict peer review.', paraphraseMap: '先行词为 scientists，与后文 proposals 构成所属关系“科学家的提案”', distractors: '不可误填 who 或 which，因从句中 proposals 缺定语而非主宾语。', analysis: '先行词 scientists 在从句中作定语修饰名词 proposals（即 scientists\' proposals），故填关系代词 whose。' },
          { qNo: 63, typeTag: '词性转换（形容词）', stem: '63. By sharing these ___ (value) sky surveys across borders...', answer: 'valuable', evidenceQuote: 'By sharing these valuable sky surveys across borders...', paraphraseMap: '名词 value 转为形容词修饰名词词组 sky surveys', distractors: '注意去掉词尾 e 再加 -able，不可误拼为 valueable。', analysis: '修饰名词短语 sky surveys 需用形容词“宝贵的、有价值的”，故填 valuable。' },
          { qNo: 64, typeTag: '非谓语动词（过去分词作定语）', stem: '64. ...turning bold curiosity into a ___ (share) human adventure.', answer: 'shared', evidenceQuote: '...turning bold curiosity into a shared human adventure.', paraphraseMap: 'adventure 与 share 呈被动关系，“人类共同分享的探索之旅”', distractors: '不可填 sharing（共享经济常用，此处强调被全人类共享的旅程）。', analysis: '被修饰名词 human adventure 与动词 share 构成逻辑被动关系，应用过去分词作前置定语，故填 shared。' },
          { qNo: 65, typeTag: '同位语从句引导词', stem: '65. ...serves as a reminder ___ the deepest secrets of space still await patient listeners.', answer: 'that', evidenceQuote: '...serves as a reminder that the deepest secrets of space still await patient listeners.', paraphraseMap: 'reminder 后接完整陈述句解释其内容，用 that 引导同位语从句', distractors: '不可误填 which，因同位语从句成分完整且不缺主宾。', analysis: '空后从句句意与成分均完整，用来具体说明名词 reminder 的内容，属于同位语从句，故填连接词 that。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 深空探测贡献',
            source: '这座射电望远镜为深空探测与天文学研究奠定了坚实基础。',
            reference: 'This radio telescope has laid a solid foundation for deep-space exploration and astronomical research.',
            keyPoints: [
              { label: 'lay a solid foundation for deep-space exploration', patterns: ['solid foundation', 'deep-space exploration'] }
            ]
          },
          {
            directionLabel: '汉译英 · 科学家精神',
            source: '几代科研人员不懈努力，不断拓展人类认知的边界。',
            reference: 'Generations of researchers work relentlessly to push back the boundaries of human knowledge.',
            keyPoints: [
              { label: 'push back the boundaries of human knowledge', patterns: ['boundaries of human knowledge'] }
            ]
          }
        ]
      },

      // 8. Applied Writing - charity_community (manual_node_id: 'senior_en_c34_i2')
      {
        q_id: 'qb_en_hb_s07_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i2',
        topicKey: 'charity_community',
        title: 'Invitation to Join the Campus Book-Donation Drive',
        stem_text: `第一节（满分15分）
假定你是李华，你校学生会将于下周六开展“书香传递”校园旧书捐赠公益活动，为乡村小学共建阅读角。请你给外教 Chris 写一封电子邮件，邀请他一同参与。内容包括：
1. 活动时间与地点；
2. 活动形式与意义；
3. 期待回复。

注意：
1. 写作词数应为 80 左右；
2. 请按如下格式在答题卡的相应位置作答。

Dear Chris,
________________________________________________________________________________
________________________________________________________________________________
Yours,
Li Hua`,
        sentences: [
          {
            id: 's_1',
            en: 'I am writing to warmly invite you to join a campus book-donation drive organized by our Student Union next Saturday morning.',
            zh: '我写信是想诚挚邀请您参加下周六上午由我校学生会主办的校园旧书捐赠公益活动。',
            highlightWords: ['warmly', 'drive', 'organize']
          },
          {
            id: 's_2',
            en: 'The event will run from 9:00 a.m. to 11:30 a.m. at the school library square, where collection booths and packing stations will be set up.',
            zh: '活动将于上午 9:00 至 11:30 在学校图书馆广场举行，现场将设立收书展台与打包站点。',
            highlightWords: ['booth', 'station']
          },
          {
            id: 's_3',
            en: 'Teachers and students are welcome to bring gently used storybooks, science magazines, or bilingual picture books and write an encouraging note inside the front cover.',
            zh: '欢迎师生们带来保存完好的故事书、科普杂志或双语绘本，并在扉页写下一句鼓励的话。',
            highlightWords: ['gently used', 'encouraging']
          },
          {
            id: 's_4',
            en: 'All collected books will be sorted and mailed to build bright reading corners for two partner rural primary schools, helping children broaden their horizons.',
            zh: '所有募得的书籍经分类后将寄往两所对口乡村小学共建明亮的阅读角，帮助孩子们开阔眼界。',
            highlightWords: ['sort', 'partner', 'horizon']
          },
          {
            id: 's_5',
            en: 'If you have a few favorite English children\'s books to share or would like to help sort donations with us, your presence will truly uplift everyone\'s spirits.',
            zh: '如果您手头有几本喜爱的英文童书愿意分享，或愿与我们一同整理捐赠图书，您的到来定会极大鼓舞大家的热情。',
            highlightWords: ['presence', 'uplift']
          }
        ],
        vocabNetwork: [
          {
            word: 'drive',
            phonetic: '/draɪv/',
            textbookRef: '人教版必修二 Unit 3 P31',
            polysemyAndPos: 'n. 公益募捐/宣传活动（熟词生义）；驱动力；v. 驾驶',
            wordFamily: 'drive v./n. → driven adj. 受……驱动的',
            confusable: { pairs: 'book-donation drive / campaign', mnemonic: 'drive 侧重有组织、集中时间推进的公益筹款或募书行动；campaign 覆盖面更广' },
            synonyms: 'campaign, initiative, effort',
            antonyms: 'inaction, boycott',
            collocations: 'campus book-donation drive; charity drive'
          },
          {
            word: 'gently used',
            phonetic: '/ˈdʒentli juːzd/',
            textbookRef: '人教版选修三 Unit 3 P32',
            polysemyAndPos: 'adj. phr. 保存完好的旧物，八九成新的',
            wordFamily: 'gentle adj. → gently adv. 爱惜地，轻柔地',
            confusable: { pairs: 'gently used / worn-out', mnemonic: 'gently used 强调虽用过但爱护得当、可继续阅读；worn-out 指破损不堪的' },
            synonyms: 'secondhand, well-kept, pre-owned',
            antonyms: 'tattered, damaged, brand-new',
            collocations: 'gently used storybooks; gently used winter coats'
          },
          {
            word: 'sort',
            phonetic: '/sɔːt/',
            textbookRef: '人教版必修一 Unit 4 P48',
            polysemyAndPos: 'v. 分类整理（熟词生义）；n. 种类，类型',
            wordFamily: 'sort v./n. → sorted adj. 分类完毕的',
            confusable: { pairs: 'sort / seek', mnemonic: 'sort 分拣归类；seek 搜寻寻求' },
            synonyms: 'classify, categorize, organize',
            antonyms: 'jumble, scatter, mix up',
            collocations: 'sort donations by grade; sort waste'
          },
          {
            word: 'uplift',
            phonetic: '/ˌʌpˈlɪft/',
            textbookRef: '人教版选修四 Unit 4 P40',
            polysemyAndPos: 'v. 振奋精神，鼓舞人心；抬升',
            wordFamily: 'uplift v. → uplifting adj. 令人振奋的，积极向上的',
            confusable: { pairs: 'uplift / update', mnemonic: 'up + lift 向上托举（鼓舞精神）；update 更新数据' },
            synonyms: 'encourage, inspire, boost',
            antonyms: 'discourage, depress, dampen',
            collocations: 'uplift everyone’s spirits; uplifting message'
          },
          {
            word: 'presence',
            phonetic: '/ˈprezns/',
            textbookRef: '人教版选修一 Unit 4 P39',
            polysemyAndPos: 'n. 到场，出席；存在感',
            wordFamily: 'present adj. 出席的 → presence n. 出席，在场',
            confusable: { pairs: 'presence / presents', mnemonic: 'presence 为不可数名词“到场出席”；presents 是名词复数“礼物”' },
            synonyms: 'attendance, participation, company',
            antonyms: 'absence, withdrawal',
            collocations: 'your presence is warmly welcome; in the presence of'
          },
          {
            word: 'horizon',
            phonetic: '/həˈraɪzn/',
            textbookRef: '人教版选修四 Unit 2 P18',
            polysemyAndPos: 'n. 眼界，认知视野（常复数）；地平线',
            wordFamily: 'horizon n. → horizontal adj. 水平的',
            confusable: { pairs: 'broaden horizons / open minds', mnemonic: 'broaden one’s horizons 是写作最高频地道的“开阔眼界”搭配' },
            synonyms: 'outlook, vision, perspective',
            antonyms: 'narrow-mindedness',
            collocations: 'broaden children’s horizons; on the horizon'
          },
          {
            word: 'contribute',
            phonetic: '/kənˈtrɪbjuːt/',
            textbookRef: '人教版必修二 Unit 1 P5',
            polysemyAndPos: 'v. 捐赠，贡献；撰稿；促成（contribute to）',
            wordFamily: 'contribute v. → contribution n. 贡献，捐赠物 → contributor n. 捐赠人',
            confusable: { pairs: 'contribute / distribute', mnemonic: 'con- 共同拿出来（捐献）；dis- 分散给众人（分发派送）' },
            synonyms: 'donate, give, dedicate',
            antonyms: 'withhold, take away',
            collocations: 'contribute books to rural schools; make a contribution'
          },
          {
            word: 'grateful',
            phonetic: '/ˈɡreɪtfl/',
            textbookRef: '人教版必修三 Unit 1 P7',
            polysemyAndPos: 'adj. 感激的，感谢的',
            wordFamily: 'gratitude n. 感激 → grateful adj. 感恩的 → gratefully adv. 感激地',
            confusable: { pairs: 'grateful / graceful', mnemonic: 'grateful 源自 gratitude（心怀感恩）；graceful 源自 grace（体态优雅）' },
            synonyms: 'thankful, appreciative, obliged',
            antonyms: 'ungrateful, indifferent',
            collocations: 'be deeply grateful for; grateful smile'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'The event will run from 9:00 a.m. to 11:30 a.m. at the school library square, where collection booths and packing stations will be set up.',
            zh: '活动将于上午 9:00 至 11:30 在学校图书馆广场举行，现场将设立收书展台与打包站点。',
            segments: [
              { text: 'The event will run from 9:00 a.m. to 11:30 a.m. at the school library square,', role: 'trunk', label: '主句（精准交代时间与地点）' },
              { text: 'where collection booths and packing stations will be set up.', role: 'clause', label: 'where 引导非限制性定语从句补充场地布置' }
            ],
            trunkSummary: 'The event will run from 9:00 a.m. to 11:30 a.m. at the square.',
            modifierSummary: '用 run 表示活动“持续开展”，再用 where 从句自然引出活动现场设施，避免干瘪流水账。',
            gaokaoGrammarPoint: 'where 引导非限制性定语从句（应用文时间地点细节合并高分句式）',
            miniDrill: {
              prompt: '将 where 从句替换为“介词 + which”形式。',
              answer: 'at which collection booths and packing stations will be set up',
              tip: '先行词 square 搭配介词 at，可用 at which 替代关系副词 where。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'All collected books will be sorted and mailed to build bright reading corners for two partner rural primary schools, helping children broaden their horizons.',
            zh: '所有募得的书籍经分类后将寄往两所对口乡村小学共建明亮的阅读角，帮助孩子们开阔眼界。',
            segments: [
              { text: 'All collected books will be sorted and mailed', role: 'trunk', label: '主句一般将来时被动语态' },
              { text: 'to build bright reading corners for two partner rural primary schools,', role: 'nonfinite', label: '不定式作目的状语' },
              { text: 'helping children broaden their horizons.', role: 'nonfinite', label: '现在分词短语作自然结果状语' }
            ],
            trunkSummary: 'All collected books will be sorted and mailed to build reading corners.',
            modifierSummary: '“目的不定式 + 逗号 + 现在分词表结果”清晰写出捐赠去向与公益意义。',
            gaokaoGrammarPoint: '不定式表目的 + 现在分词作结果状语',
            miniDrill: {
              prompt: '指出 helping 的逻辑主语，并解释为何不用 helped。',
              answer: 'helping 的逻辑主语是前面整件事（募书并寄送建阅读角），这件事主动“帮助孩子开阔眼界”。',
              tip: '逗号后现在分词常作整个主句事件的自然顺承结果。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'If you have a few favorite English children\'s books to share or would like to help sort donations with us, your presence will truly uplift everyone\'s spirits.',
            zh: '如果您手头有几本喜爱的英文童书愿意分享，或愿与我们一同整理捐赠图书，您的到来定会极大鼓舞大家的热情。',
            segments: [
              { text: 'If you have a few favorite English children\'s books to share or would like to help sort donations with us,', role: 'clause', label: 'If 引导条件状语从句提出两种参与方式' },
              { text: 'your presence will truly uplift everyone\'s spirits.', role: 'trunk', label: '主句礼貌热情地表达邀请期待' }
            ],
            trunkSummary: 'Your presence will uplift everyone\'s spirits.',
            modifierSummary: '用两种柔性选择（捐英文绘本或协助分拣）降低外教参与门槛，语气诚挚得体。',
            gaokaoGrammarPoint: '条件状语从句 + 礼貌邀请交际句型',
            miniDrill: {
              prompt: '指出 books to share 中不定式的主被动形式规则。',
              answer: '在 have sth. to do 结构中，主语 you 是 share 的发出者，故不定式用主动形式 to share。',
              tip: '当句中主语正是该不定式动作的执行者时用主动式。'
            }
          }
        ],
        modelEssay: {
          en: `Dear Chris,

I am writing to warmly invite you to join a campus book-donation drive organized by our Student Union next Saturday morning.

The event will run from 9:00 a.m. to 11:30 a.m. at the school library square, where collection booths and packing stations will be set up. Participants can donate gently used books and leave encouraging notes inside the covers. All collected books will be mailed to build reading corners for two partner rural primary schools, helping children broaden their horizons. If you have any English storybooks to share or would like to help sort donations with us, your presence will truly uplift everyone's spirits.

Please let me know at your convenience whether you can make it. Looking forward to your reply!

Yours,
Li Hua`,
          zh: `亲爱的克里斯：

我写信是想诚挚邀请您参加下周六上午由我校学生会主办的校园旧书捐赠公益活动。

活动将于上午 9:00 至 11:30 在学校图书馆广场举行，现场将设立收书展台与打包站点。参与者可捐赠保存完好的旧书，并在书页内留下鼓励寄语。所有募得的图书将寄往两所对口乡村小学共建阅读角，帮助孩子们开阔眼界。如果您有英文故事书愿意分享，或愿与我们一同整理捐赠图书，您的到来定会极大鼓舞大家的热情。

方便时请告知您能否出席。期待您的回复！

您的，
李华`
        },
        writingAnalysis: {
          promptBreakdown: '文体为半正式邀请信（写给外教 Chris），核心任务包含三点：① 明确活动时间（下周六上午）与具体校园地点；② 介绍“书香传递”捐赠流程（捐旧书+留寄语+建乡村阅读角）及助学意义；③ 礼貌发出参与邀约并期待回复。注意外教身份与词数 80 左右的精准凝练。',
          scoringCriteria: '第五档（13–15分）要求：覆盖时间、地点、形式、意义与期待回复全部要点；语域得体自然（对老师礼貌而不生硬）；巧妙运用定语从句、非谓语动词与公益主题词块（gently used, broaden horizons, uplift spirits）。',
          keyVocabulary: ['book-donation drive', 'gently used', 'reading corners', 'broaden one’s horizons', 'uplift spirits', 'at one’s convenience'],
          modelEssay: {
            en: `Dear Chris,

I am writing to warmly invite you to join a campus book-donation drive organized by our Student Union next Saturday morning.

The event will run from 9:00 a.m. to 11:30 a.m. at the school library square, where collection booths and packing stations will be set up. Participants can donate gently used books and leave encouraging notes inside the covers. All collected books will be mailed to build reading corners for two partner rural primary schools, helping children broaden their horizons. If you have any English storybooks to share or would like to help sort donations with us, your presence will truly uplift everyone's spirits.

Please let me know at your convenience whether you can make it. Looking forward to your reply!

Yours,
Li Hua`,
            zh: `亲爱的克里斯：

我写信是想诚挚邀请您参加下周六上午由我校学生会主办的校园旧书捐赠公益活动。

活动将于上午 9:00 至 11:30 在学校图书馆广场举行，现场将设立收书展台与打包站点。参与者可捐赠保存完好的旧书，并在书页内留下鼓励寄语。所有募得的图书将寄往两所对口乡村小学共建阅读角，帮助孩子们开阔眼界。如果您有英文故事书愿意分享，或愿与我们一同整理捐赠图书，您的到来定会极大鼓舞大家的热情。

方便时请告知您能否出席。期待您的回复！

您的，
李华`
          }
        },
        templateFramework: [
          {
            section: '第一段：写信背景与诚挚邀约',
            slots: ['I am writing to warmly invite you to...', 'organized by our Student Union'],
            sampleSentence: 'I am writing to warmly invite you to join a campus book-donation drive organized by our Student Union next Saturday morning.'
          },
          {
            section: '第二段：时空安排 + 活动形式与公益意义 + 邀约切入点',
            slots: ['will run from ... to ... at ..., where ...', 'All collected items will be ..., helping ...', 'If you would like to ..., your presence will ...'],
            sampleSentence: 'The event will run from 9:00 a.m. to 11:30 a.m. at the school library square, where collection booths will be set up.'
          },
          {
            section: '第三段：礼貌确认与期待回复',
            slots: ['Please let me know at your convenience whether...', 'Looking forward to your reply!'],
            sampleSentence: 'Please let me know at your convenience whether you can make it.'
          }
        ],
        questionAnalyses: [
          {
            qNo: '写作要点1',
            score: 5,
            typeTag: '交际目的与时空信息',
            stem: '明确提出邀请并交代活动时间、地点。',
            answer: 'I am writing to warmly invite you to... / next Saturday morning at the library square',
            evidenceQuote: 'The event will run from 9:00 a.m. to 11:30 a.m. at the school library square...',
            paraphraseMap: '用 where 定语从句把场地布置融入时间地点句，凝练紧凑。',
            distractors: '避免将时间、地点拆成多个短碎简单句，浪费宝贵词数。',
            analysis: '首段开门见山亮明邀请意图，第二段首句即用“时间 + 地点 + where 现场设摊”实现一举两得。'
          },
          {
            qNo: '写作要点2',
            score: 10,
            typeTag: '活动意义与礼貌期待',
            stem: '阐述捐书助学形式与意义，并邀请外教参与。',
            answer: 'helping children broaden their horizons / uplift everyone\'s spirits',
            evidenceQuote: 'All collected books will be mailed to build reading corners... helping children broaden their horizons.',
            paraphraseMap: '紧扣外教身份提出“分享英文童书或协助分拣”的贴心参与建议。',
            distractors: '切忌泛泛而谈空话，要结合外教特色给出可落地的参与方式。',
            analysis: '通过动宾短语与现在分词结果状语展现活动温度，尾段礼貌请求确认日程，符合英语邮件规范。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 社区公益传递',
            source: '通过日常点滴善举传递温暖，能让我们的社区与校园更加紧密相连。',
            reference: 'Passing on warmth through everyday acts of kindness helps build a closer campus and community.',
            keyPoints: [
              { label: 'pass on warmth through everyday acts', patterns: ['pass on warmth'] }
            ]
          },
          {
            directionLabel: '汉译英 · 志愿活动意义',
            source: '捐赠旧书虽是小事，却能给远方的孩子们带来深远的正向改变。',
            reference: 'Donating used books seems small, yet it can make a lasting difference to children far away.',
            keyPoints: [
              { label: 'make a lasting difference to', patterns: ['lasting difference'] }
            ]
          }
        ]
      },

      // 9. Continuation Writing - psychology_mindset
      {
        q_id: 'qb_en_hb_s07_09',
        sectionKey: 'continuation_writing',
        topicKey: 'psychology_mindset',
        title: 'After Failing the Regional Chemistry Lab Qualifier, Rebuilding Confidence in the Darkroom',
        stem_text: `第二节（满分25分）
阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

The smell of iodine lingered in my jacket long after I walked out of the regional chemistry lab qualifier. Only twenty minutes into the two-hour titration test, my elbow had knocked over a calibrated flask of standard solution. Though the supervisor quietly handed me a spare bottle, the lost ten minutes rattled me. My hands grew clammy, my readings blurred, and when the final score sheet went up outside the lecture hall, my name sat near the bottom—far short of the provincial finals.

For three days afterward, I could barely look at my lab coat hanging behind the door. Every time I opened my chemistry textbook, the glass crash echoed in my head. Wanting me out of the house that Saturday afternoon, Mom sent me across town to help Uncle Zhou clean his old photography darkroom before he moved studios.

Unlike the bright, humming school laboratory, Uncle Zhou's darkroom felt like a quiet sanctuary lit only by a warm amber safelight. Trays of clear liquids sat lined up along a narrow sink, alongside bottles labeled with chemical formulas I actually recognized from class. For an hour, I silently dusted enlargers and sorted glass negatives, keeping my eyes down so Uncle Zhou would not ask about the competition.

He didn't ask. Instead, he pulled a strip of black-and-white film from a wooden drawer and turned on a soft timer. "This negative was exposed on a rainy mountain morning," he said calmly. "If you rush the developer by ten seconds or shake the tray out of panic, the whole print turns muddy gray." He stepped back from the sink, inviting me to take his place under the amber glow.

注意：
1. 续写词数150左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
When Uncle Zhou handed me a pair of bamboo tongs and pointed to the blank paper in the developer tray, my hands still trembled slightly.
________________________________________________________________________________
________________________________________________________________________________

Paragraph 2:
Two weeks later, as I stepped back into the school chemistry lab for the open-bench review, the darkroom lesson stayed firmly in my mind.
________________________________________________________________________________
________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'Though the supervisor quietly handed me a spare bottle, the lost ten minutes rattled me.',
            zh: '尽管监考老师轻声递给我一瓶备用溶液，损失的那十分钟还是彻底搅乱了我的心神。',
            highlightWords: ['supervisor', 'spare', 'rattle']
          },
          {
            id: 's_2',
            en: 'For three days afterward, I could barely look at my lab coat hanging behind the door.',
            zh: '随后的三天里，我几乎不敢正眼去看挂在门后的那件实验服。',
            highlightWords: ['barely']
          },
          {
            id: 's_3',
            en: 'Unlike the bright, humming school laboratory, Uncle Zhou\'s darkroom felt like a quiet sanctuary lit only by a warm amber safelight.',
            zh: '与明亮且仪器嗡鸣的学校实验室不同，周叔叔的暗房宛如一处宁静的避风港，仅有一盏暖琥珀色安全灯温柔照亮。',
            highlightWords: ['sanctuary', 'amber']
          },
          {
            id: 's_4',
            en: 'If you rush the developer by ten seconds or shake the tray out of panic, the whole print turns muddy gray.',
            zh: '如果显影时抢快了十秒，或者因为慌乱晃动药盘，整张相纸就会变得灰蒙蒙一片。',
            highlightWords: ['developer', 'panic']
          },
          {
            id: 's_5',
            en: 'I drew a slow, steady breath, matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse.',
            zh: '我缓缓吸了一口平稳的气，让呼吸的节拍去贴合计时器轻柔的滴答声，而非自己狂跳的脉搏。',
            highlightWords: ['steady', 'pulse']
          },
          {
            id: 's_6',
            en: 'Faint outlines of mist-wrapped pine trees gradually surfaced across the blank paper like memories returning in silence.',
            zh: '薄雾缭绕的松树轮廓渐渐在空白相纸上显露出来，宛如静默中缓缓苏醒的记忆。',
            highlightWords: ['outline', 'surface']
          }
        ],
        vocabNetwork: [
          {
            word: 'rattle',
            phonetic: '/ˈrætl/',
            textbookRef: '人教版选修四 Unit 3 P31',
            polysemyAndPos: 'v. 使心神不宁、打乱阵脚（熟词生义）；发出咔嗒响声',
            wordFamily: 'rattle v./n. → rattled adj. 心慌意乱的，紧张失措的',
            confusable: { pairs: 'rattle / battle', mnemonic: 'rattle 心情被意外声音或突发失误搅乱心慌；battle 积极迎战搏斗' },
            synonyms: 'fluster, unsettle, shake',
            antonyms: 'calm, steady, compose',
            collocations: 'rattle my confidence; get rattled under pressure'
          },
          {
            word: 'sanctuary',
            phonetic: '/ˈsæŋktʃuəri/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'n. 避风港，心灵庇护所；野生动物保护区',
            wordFamily: 'sanctuary n. （本义：神圣庇护处）',
            confusable: { pairs: 'sanctuary / laboratory', mnemonic: 'sanctuary 偏重精神安宁庇护处；laboratory 侧重实验场所' },
            synonyms: 'haven, shelter, refuge',
            antonyms: 'battlefield, exposure',
            collocations: 'a quiet sanctuary; wildlife sanctuary'
          },
          {
            word: 'expose',
            phonetic: '/ɪkˈspəʊz/',
            textbookRef: '人教版选修二 Unit 1 P2',
            polysemyAndPos: 'v. 使感光曝光（摄影熟义）；暴露，揭露',
            wordFamily: 'expose v. → exposure n. 曝光，接触 → exposed adj. 暴露在外的',
            confusable: { pairs: 'expose / oppose', mnemonic: 'ex- 向外放出来（曝光/暴露）；op- 站在对面（反对）' },
            synonyms: 'uncover, reveal, subject to light',
            antonyms: 'conceal, shield, cover',
            collocations: 'expose a film negative; be exposed to'
          },
          {
            word: 'surface',
            phonetic: '/ˈsɜːfɪs/',
            textbookRef: '人教版选修三 Unit 4 P39',
            polysemyAndPos: 'v. 浮现，显现（熟词生义）；n. 表面，水面',
            wordFamily: 'surface n./v. → superficial adj. 表面的，肤浅的',
            confusable: { pairs: 'surface / emerge', mnemonic: 'surface 作动词生动描写图像、情绪或真相慢慢“浮出水面”' },
            synonyms: 'emerge, appear, come to light',
            antonyms: 'sink, vanish, fade',
            collocations: 'outlines gradually surfaced; surface from the shadows'
          },
          {
            word: 'compose',
            phonetic: '/kəmˈpəʊz/',
            textbookRef: '人教版必修二 Unit 5 P54',
            polysemyAndPos: 'v. 使镇定，控制情绪（compose oneself）；作曲；构成',
            wordFamily: 'compose v. → composed adj. 沉着冷静的 → composure n. 沉着镇定',
            confusable: { pairs: 'compose / oppose', mnemonic: 'com- 放在一起 → 整理思绪使镇定/谱曲/构成' },
            synonyms: 'calm down, steady, collect',
            antonyms: 'panic, fluster, lose control',
            collocations: 'compose oneself; regain composure'
          },
          {
            word: 'deliberately',
            phonetic: '/dɪˈlɪbərətli/',
            textbookRef: '人教版选修一 Unit 2 P19',
            polysemyAndPos: 'adv. 从容不迫地，有意识地，刻意地',
            wordFamily: 'deliberate adj. 慎重的 / v. 深思 → deliberately adv. 从容地；故意地',
            confusable: { pairs: 'deliberately / desperately', mnemonic: 'deliberately 有意识从容放慢；desperately 绝望拼命地' },
            synonyms: 'intentionally, measuredly, calmly',
            antonyms: 'hastily, impulsively, recklessly',
            collocations: 'move deliberately; breathe deliberately'
          },
          {
            word: 'clarity',
            phonetic: '/ˈklærəti/',
            textbookRef: '人教版选修三 Unit 1 P9',
            polysemyAndPos: 'n. （影像/思路的）清晰度，内心清醒',
            wordFamily: 'clear adj. → clarify v. → clarity n.',
            confusable: { pairs: 'clarity / charity', mnemonic: 'clarity 清晰透亮；charity 慈善温暖' },
            synonyms: 'sharpness, focus, lucidity',
            antonyms: 'blur, muddiness, confusion',
            collocations: 'appear with sharp clarity; inner clarity'
          },
          {
            word: 'resilience',
            phonetic: '/rɪˈzɪliəns/',
            textbookRef: '人教版选修四 Unit 4 P42',
            polysemyAndPos: 'n. 心理韧性，受挫后的复原力',
            wordFamily: 'resilient adj. 有弹性的，能快速恢复的 → resilience n. 韧性',
            confusable: { pairs: 'resilience / resistance', mnemonic: 'resilience 强调被打倒后“弹性恢复”；resistance 强调抵抗拒绝外力' },
            synonyms: 'toughness, adaptability, grit',
            antonyms: 'fragility, vulnerability',
            collocations: 'emotional resilience; build resilience through setbacks'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Unlike the bright, humming school laboratory, Uncle Zhou\'s darkroom felt like a quiet sanctuary lit only by a warm amber safelight.',
            zh: '与明亮且仪器嗡鸣的学校实验室不同，周叔叔的暗房宛如一处宁静的避风港，仅有一盏暖琥珀色安全灯温柔照亮。',
            segments: [
              { text: 'Unlike the bright, humming school laboratory,', role: 'modifier', label: '介词短语构建环境对比' },
              { text: 'Uncle Zhou\'s darkroom felt like a quiet sanctuary', role: 'trunk', label: '主句感官系表主干' },
              { text: 'lit only by a warm amber safelight.', role: 'nonfinite', label: '过去分词短语作后置定语' }
            ],
            trunkSummary: 'Uncle Zhou\'s darkroom felt like a quiet sanctuary.',
            modifierSummary: 'lit 为 light 的过去分词形式，修饰 sanctuary，营造安全温和的光影氛围。',
            gaokaoGrammarPoint: '空间环境对比 + light 的不规则过去分词 lit 作后置定语',
            miniDrill: {
              prompt: '写出动词 light 的过去式和过去分词两种常见形式，并说明此处为何用 lit。',
              answer: 'light—lit/lighted—lit/lighted；此处与 sanctuary 构成被动修饰关系，作定语多用简洁的 lit。',
              tip: '作前置定语修饰名词时常用 lighted（a lighted candle），作后置定语或被动多用 lit。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'I drew a slow, steady breath, matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse.',
            zh: '我缓缓吸了一口平稳的气，让呼吸的节拍去贴合计时器轻柔的滴答声，而非自己狂跳的脉搏。',
            segments: [
              { text: 'I drew a slow, steady breath,', role: 'trunk', label: '主句平复情绪动作' },
              { text: 'matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse.', role: 'nonfinite', label: '现在分词短语作伴随状态' }
            ],
            trunkSummary: 'I drew a steady breath, matching my breathing to the timer.',
            modifierSummary: '用 tick（滴答声）与 racing beat（狂跳声）形成听觉节拍对比，把抽象的“镇定下来”写得具体可感。',
            gaokaoGrammarPoint: '现在分词作伴随状语 + 感官细节对比描写',
            miniDrill: {
              prompt: '指出句中两处并列名词词组的中心词。',
              answer: 'the soft tick（轻柔滴答声）与 the racing beat（急促跳动声）。',
              tip: '续写高分技巧：用听觉或触觉名词词组具体外化情绪由慌转稳的过程。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Faint outlines of mist-wrapped pine trees gradually surfaced across the blank paper like memories returning in silence.',
            zh: '薄雾缭绕的松树轮廓渐渐在空白相纸上显露出来，宛如静默中缓缓苏醒的记忆。',
            segments: [
              { text: 'Faint outlines of mist-wrapped pine trees', role: 'trunk', label: '主语部分（含合成形容词修饰）' },
              { text: 'gradually surfaced across the blank paper', role: 'trunk', label: '核心谓语与空间状语' },
              { text: 'like memories returning in silence.', role: 'modifier', label: 'like 介词短语构成明喻意象' }
            ],
            trunkSummary: 'Faint outlines gradually surfaced across the paper.',
            modifierSummary: 'surfaced 动词生动写出现象显影的动态过程，returning 现在分词作 memories 后置定语。',
            gaokaoGrammarPoint: '动词活用（surface）+ 明喻意象结尾升华',
            miniDrill: {
              prompt: '说出 returning 为何不用过去分词 returned。',
              answer: 'return 表示“回归、苏醒”时为不及物动词，与 memories 为主动关系。',
              tip: '不及物动词的过去分词一般不表被动，仅偶表完成状态；进行中的意象用现在分词。'
            }
          }
        ],
        modelEssay: {
          en: `When Uncle Zhou handed me a pair of bamboo tongs and pointed to the blank paper in the developer tray, my hands still trembled slightly. Remembering what had happened in the qualifier, I feared another slip would ruin the print. "Watch the clock, not your mistakes," Uncle Zhou reminded softly. I drew a slow, steady breath, matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse. As I rocked the tray gently at measured intervals, faint outlines of mist-wrapped pine trees gradually surfaced across the blank paper like memories returning in silence. By the time I transferred the crisp photo into the fixer bath, the tight knot inside my chest had finally loosened.

Two weeks later, as I stepped back into the school chemistry lab for the open-bench review, the darkroom lesson stayed firmly in my mind. Instead of rushing straight for the pipette when the bell rang, I paused for three seconds, arranged every flask along the edge of the bench, and checked each label carefully. When a neighboring beaker wobbled halfway through the procedure, I steadied it calmly without losing focus. Seeing my balanced final reading on the teacher's clipboard, I realized that genuine precision comes not from never stumbling, but from pausing, breathing, and trusting steady hands to bring clarity back into view.`,
          zh: `当周叔叔递给我一把竹夹，指向显影盘里的空白相纸时，我的双手仍微微颤抖。想起选拔赛上的那一幕，我生怕再次失手毁掉照片。“盯着计时器，别盯着失误，”周叔叔轻声提醒。我缓缓吸了一口平稳的气，让呼吸的节拍贴合计时器轻柔的滴答声，而非自己狂跳的脉搏。当我按平稳间隔轻轻摇晃药盘时，薄雾缭绕的松树轮廓渐渐在相纸上显现出来，宛如静默中缓缓苏醒的记忆。等我将清晰的照片移入定影液时，胸口那团紧绷的郁结终于松开了。

两周后，当我重新走进学校化学实验室参加开放实验复盘测试时，暗房里学到的那一课牢牢印在脑海。铃声响起时，我没有急着去抓移液管，而是停顿三秒，把每个烧瓶沿实验台边缘排好，仔细核对标签。实验半途旁边的烧杯微微晃动时，我镇定地扶稳它，节奏丝毫未乱。看着老师记录板上写下我平稳准确的最终读数，我明白了：真正的严谨并非从不失手，而是在跌倒后懂得停顿、呼吸，并相信稳健的双手能重新带回清晰的画面。`
        },
        writingAnalysis: {
          promptBreakdown: '核心矛盾：林涛在区域化学实验选拔赛中因打翻烧瓶而心态崩盘、落选省赛，一度逃避实验服与课本；转折契机在周叔叔的暗房——显影同样讲求化学时间与沉稳控制。续写第一段需写“在暗房亲手控制节奏完成显影、焦虑消融”；第二段需自然回扣“两周后重返化学实验室实操复盘，用暗房悟出的沉着重新证明自己并完成认知升华”。',
          continuationLogic: {
            para1Lead: 'When Uncle Zhou handed me a pair of bamboo tongs and pointed to the blank paper in the developer tray, my hands still trembled slightly.',
            para2Lead: 'Two weeks later, as I stepped back into the school chemistry lab for the open-bench review, the darkroom lesson stayed firmly in my mind.',
            conflictArc: '初持竹夹余悸未消 → 周叔叔点拨“看计时而非看失误” → 呼吸同步滴答声平稳显影 → 画面清晰浮现、心结松动。',
            emotionProgression: '手抖胆怯（trembled slightly / feared another slip）→ 调整呼吸归于平稳（steady breath）→ 释然自信（knot loosened）→ 冷静从容重返实验台（steadied calmly）。',
            thematicResolution: '点明成长型思维主旨：真正的科学严谨不是永不出错，而是在失误后学会调节情绪、以定力重拾清晰。'
          },
          modelEssay: {
            en: `When Uncle Zhou handed me a pair of bamboo tongs and pointed to the blank paper in the developer tray, my hands still trembled slightly. Remembering what had happened in the qualifier, I feared another slip would ruin the print. "Watch the clock, not your mistakes," Uncle Zhou reminded softly. I drew a slow, steady breath, matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse. As I rocked the tray gently at measured intervals, faint outlines of mist-wrapped pine trees gradually surfaced across the blank paper like memories returning in silence. By the time I transferred the crisp photo into the fixer bath, the tight knot inside my chest had finally loosened.

Two weeks later, as I stepped back into the school chemistry lab for the open-bench review, the darkroom lesson stayed firmly in my mind. Instead of rushing straight for the pipette when the bell rang, I paused for three seconds, arranged every flask along the edge of the bench, and checked each label carefully. When a neighboring beaker wobbled halfway through the procedure, I steadied it calmly without losing focus. Seeing my balanced final reading on the teacher's clipboard, I realized that genuine precision comes not from never stumbling, but from pausing, breathing, and trusting steady hands to bring clarity back into view.`,
            zh: `当周叔叔递给我一把竹夹，指向显影盘里的空白相纸时，我的双手仍微微颤抖。想起选拔赛上的那一幕，我生怕再次失手毁掉照片。“盯着计时器，别盯着失误，”周叔叔轻声提醒。我缓缓吸了一口平稳的气，让呼吸的节拍贴合计时器轻柔的滴答声，而非自己狂跳的脉搏。当我按平稳间隔轻轻摇晃药盘时，薄雾缭绕的松树轮廓渐渐在相纸上显现出来，宛如静默中缓缓苏醒的记忆。等我将清晰的照片移入定影液时，胸口那团紧绷的郁结终于松开了。

两周后，当我重新走进学校化学实验室参加开放实验复盘测试时，暗房里学到的那一课牢牢印在脑海。铃声响起时，我没有急着去抓移液管，而是停顿三秒，把每个烧瓶沿实验台边缘排好，仔细核对标签。实验半途旁边的烧杯微微晃动时，我镇定地扶稳它，节奏丝毫未乱。看着老师记录板上写下我平稳准确的最终读数，我明白了：真正的严谨并非从不失手，而是在跌倒后懂得停顿、呼吸，并相信稳健的双手能重新带回清晰的画面。`
          }
        },
        templateFramework: [
          {
            section: '第一段推进骨架：紧承抖动微动作 → 调息同步节拍 → 显影画面治愈',
            slots: ['Remembering ..., I feared ...', 'I drew a slow, steady breath, matching ...', 'As I rocked ..., faint outlines gradually surfaced ...'],
            sampleSentence: 'I drew a slow, steady breath, matching my breathing to the soft tick of the timer rather than the racing beat of my own pulse.'
          },
          {
            section: '第二段推进骨架：重返实验室 → 稳住突发小状况 → 点睛升华',
            slots: ['Instead of rushing ..., I paused and ...', 'When ..., I steadied it calmly without ...', 'I realized that genuine precision comes not from ..., but from ...'],
            sampleSentence: 'Seeing my balanced final reading on the teacher\'s clipboard, I realized that genuine precision comes not from never stumbling, but from pausing, breathing, and trusting steady hands.'
          }
        ],
        questionAnalyses: [
          {
            qNo: '续写段落1',
            score: 13,
            typeTag: '顺承首句与情绪转折',
            stem: '第一段首句给出“手微颤持竹夹面对显影液”，需写明如何在暗房完成情绪平稳过渡。',
            answer: '通过听觉（timer tick）、触觉（rocked the tray gently）与视觉（pine outlines surfaced）完成心理松绑。',
            evidenceQuote: 'If you rush the developer by ten seconds or shake the tray out of panic, the whole print turns muddy gray.',
            paraphraseMap: '紧扣原文“不能急不能慌”的显影要诀，让显影过程成为心理重建隐喻。',
            distractors: '避免直接跳过暗房操作仅写空洞说教，应聚焦动作细节与视觉显影呼应。',
            analysis: '紧扣前文“不抢十秒、不慌晃盘”的伏笔，描写竹夹轻摇与松林显影，心理从手抖平稳过渡到胸口释然。'
          },
          {
            qNo: '续写段落2',
            score: 12,
            typeTag: '伏笔回扣与主题升华',
            stem: '第二段需从暗房回到学校化学实验台，展现“稳健心态”的迁移应用与成长悟道。',
            answer: '停顿三秒摆好烧瓶 + 镇定扶稳晃动烧杯 + 领悟“真正的精准来自从容复原”。',
            evidenceQuote: 'My hands grew clammy, my readings blurred...',
            paraphraseMap: '与开篇打翻烧瓶后手心出汗、读数模糊形成闭环对照。',
            distractors: '忌写“立刻拿了全国金牌”之类脱离“open-bench review”背景的夸张反转。',
            analysis: '以开篇对照的细节收束（有序摆放烧瓶、应对烧杯晃动），最后用议论性点睛句升华抗挫韧性。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 情绪自我调节',
            source: '遭遇意外失利后，学会停顿、深呼吸并重拾内心清醒至关重要。',
            reference: 'After an unexpected setback, it is vital to pause, breathe, and regain inner clarity.',
            keyPoints: [
              { label: 'pause, breathe, and regain inner clarity', patterns: ['regain inner clarity'] }
            ]
          },
          {
            directionLabel: '汉译英 · 积极挫折观',
            source: '在暗房的静谧时光教会了我把挫折化作通往成长的垫脚石。',
            reference: 'Those quiet hours in the darkroom taught me to turn setbacks into stepping stones for growth.',
            keyPoints: [
              { label: 'turn setbacks into stepping stones for growth', patterns: ['stepping stones for growth'] }
            ]
          }
        ]
      }
    ]
  },
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（八）',
    source_file_name: '2025年湖北新高考英语全真模拟卷（八）精编版.docx',
    passages: [
      // 1. Reading A - social_media_literacy
      {
        q_id: 'qb_en_hb_s08_01',
        sectionKey: 'reading_a',
        topicKey: 'social_media_literacy',
        title: 'Public Library Fact-Checking & Archive Workshops',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Public Library Fact-Checking & Archive Workshops

As edited clips and unverified claims spread rapidly across social feeds, our Municipal Public Library is launching four free weekend workshops this May to help residents evaluate online sources with calm, critical judgment.

1. Visual Clues & Reverse-Search Lab (Room 204, Saturdays 10:00–11:30 a.m.)
Ever seen a dramatic storm photo shared as breaking news even though it was snapped ten years ago? Librarians will demonstrate how to trace an image's original upload date, spot shadows that fail to match weather reports, and verify locations using street maps. Bring your own tablet or borrow one of the library's 20 laptops at the front desk.

2. Local Newspaper Microfilm Clinic (History Annex, Sundays 2:00–3:30 p.m.)
Social media posts often misquote old headlines to spark outrage. In this hands-on session, participants learn how to search digitized regional newspapers dating back to 1952 and cross-check viral "historic facts" against primary print records. Open to ages 14 and above; advance sign-up closes Friday at 5:00 p.m.

3. Teen Media-Bias Reading Circle (Youth Lounge, Saturdays 3:00–4:30 p.m.)
Designed specifically for middle and high school students, this discussion group compares how three different outlets frame the same science or campus policy story. Rather than memorizing rules, teens practice spotting emotional adjectives and missing statistics. No registration is needed—just drop in with a notebook.

4. Senior Scam-Alert & Link-Check Desk (Main Lobby, Sundays 9:30–11:00 a.m.)
Targeted health rumors and fake parcel texts frequently trick older readers. Patient student volunteers sit one-on-one with senior visitors to check suspicious links, adjust phone privacy settings, and bookmark trusted public health portals. Tea is provided, and family members are welcome to accompany older relatives.

21. What should you do before attending the Local Newspaper Microfilm Clinic?
A. Bring a personal laptop to the History Annex.
B. Register prior to Friday at 5:00 p.m.
C. Submit a viral storm photo for review.
D. Join with a middle school reading partner.

22. Which session requires no advance sign-up and welcomes walk-in teenagers?
A. Visual Clues & Reverse-Search Lab.
B. Local Newspaper Microfilm Clinic.
C. Teen Media-Bias Reading Circle.
D. Senior Scam-Alert & Link-Check Desk.

23. What is the main goal of these library workshops?
A. To train librarians to digitize newspapers from 1952.
B. To help residents examine digital information critically.
C. To replace social media feeds with printed school newsletters.
D. To recruit volunteers for the municipal front desk.`,
        sentences: [
          {
            id: 's_1',
            en: 'As edited clips and unverified claims spread rapidly across social feeds, our Municipal Public Library is launching four free weekend workshops this May to help residents evaluate online sources with calm, critical judgment.',
            zh: '随着剪辑片段与未经核实的说法在社交动态中迅速传播，我市公共图书馆将于今年五月推出四期免费周末工作坊，帮助市民以冷静理性的审辨眼光评估网络信息来源。',
            highlightWords: ['unverified', 'evaluate', 'critical']
          },
          {
            id: 's_2',
            en: 'Librarians will demonstrate how to trace an image\'s original upload date, spot shadows that fail to match weather reports, and verify locations using street maps.',
            zh: '馆员将现场演示如何溯源图片的最初上传日期、识别与天气报道不符的光影细节，并借助街景地图核实拍摄地点。',
            highlightWords: ['trace', 'verify']
          },
          {
            id: 's_3',
            en: 'In this hands-on session, participants learn how to search digitized regional newspapers dating back to 1952 and cross-check viral "historic facts" against primary print records.',
            zh: '在这场实操课中，参与者将学习如何检索可追溯至 1952 年的数字化地方报纸，并将网上疯传的“历史事实”与原始纸质报刊档案交叉比对。',
            highlightWords: ['digitized', 'cross-check', 'primary']
          },
          {
            id: 's_4',
            en: 'Designed specifically for middle and high school students, this discussion group compares how three different outlets frame the same science or campus policy story.',
            zh: '这一讨论小组专为初高中生设计，对比三家不同媒体机构如何叙事呈现同一则科学进展或校园政策新闻。',
            highlightWords: ['outlet', 'frame']
          },
          {
            id: 's_5',
            en: 'Rather than memorizing rules, teens practice spotting emotional adjectives and missing statistics.',
            zh: '青少年们不必死记硬背条文，而是通过练习识破带有煽动色彩的形容词以及被刻意省略的数据统计。',
            highlightWords: ['memorize', 'statistics']
          },
          {
            id: 's_6',
            en: 'Patient student volunteers sit one-on-one with senior visitors to check suspicious links, adjust phone privacy settings, and bookmark trusted public health portals.',
            zh: '耐心的学生志愿者将与老年访客一对一交流，帮忙甄别可疑链接、调整手机隐私权限，并收藏权威可靠的公共卫生信息入口。',
            highlightWords: ['suspicious', 'privacy', 'portal']
          }
        ],
        vocabNetwork: [
          {
            word: 'unverified',
            phonetic: '/ˌʌnˈverɪfaɪd/',
            textbookRef: '人教版选修二 Unit 1 P7',
            polysemyAndPos: 'adj. 未经核实的，缺乏证实的',
            wordFamily: 'verify v. 核实 → verified adj. 已证实的 → unverified adj. 未核实的 → verification n. 核查',
            confusable: { pairs: 'verify / clarify', mnemonic: 'verify 核实真假对错（truth）；clarify 解释清楚含糊之处（clarity）' },
            synonyms: 'unconfirmed, unchecked, unproven',
            antonyms: 'verified, confirmed, authentic',
            collocations: 'unverified claims; verify online sources'
          },
          {
            word: 'evaluate',
            phonetic: '/ɪˈvæljueɪt/',
            textbookRef: '人教版选修一 Unit 1 P4',
            polysemyAndPos: 'v. 评估，评价，甄别价值与可信度',
            wordFamily: 'value n. 价值 → evaluate v. 评估 → evaluation n. 评估结果',
            confusable: { pairs: 'evaluate / estimate', mnemonic: 'evaluate 重在衡量“质量、可信度或优劣”；estimate 重在估算“数量、费用或时长”' },
            synonyms: 'assess, judge, examine',
            antonyms: 'overlook, accept blindly',
            collocations: 'evaluate online sources; critical evaluation'
          },
          {
            word: 'frame',
            phonetic: '/freɪm/',
            textbookRef: '人教版选修三 Unit 1 P8',
            polysemyAndPos: 'v. （用特定视角或措辞）表述、构筑报道角度（熟词生义）；n. 画框',
            wordFamily: 'frame v./n. → framework n. 框架体系',
            confusable: { pairs: 'frame / blame', mnemonic: 'frame 作动词在新闻素养中表“以某种口径建构叙事”；作法律义也可指“陷害”' },
            synonyms: 'present, angle, word',
            antonyms: 'report neutrally',
            collocations: 'frame the same story; media framing'
          },
          {
            word: 'outrage',
            phonetic: '/ˈaʊtreɪdʒ/',
            textbookRef: '人教版选修四 Unit 5 P54',
            polysemyAndPos: 'n. 强烈愤慨，义愤；v. 激怒',
            wordFamily: 'outrage n./v. → outrageous adj. 令人愤慨的，骇人听闻的',
            confusable: { pairs: 'outrage / courage', mnemonic: 'out- 情绪爆出 + rage 怒火（愤慨）；courage 是“勇气”' },
            synonyms: 'anger, fury, indignation',
            antonyms: 'calmness, approval, sympathy',
            collocations: 'spark outrage; public outrage'
          },
          {
            word: 'cross-check',
            phonetic: '/ˌkrɒs ˈtʃek/',
            textbookRef: '人教版选修二 Unit 3 P30',
            polysemyAndPos: 'v. 交叉核对，多方印证；n. 复核',
            wordFamily: 'cross + check 合成动词（交叉比对）',
            confusable: { pairs: 'cross-check / overlook', mnemonic: 'cross-check 多源头比对核准；overlook 疏忽漏看' },
            synonyms: 'double-check, verify, corroborate',
            antonyms: 'take at face value, assume',
            collocations: 'cross-check against primary records'
          },
          {
            word: 'primary',
            phonetic: '/ˈpraɪməri/',
            textbookRef: '人教版必修三 Unit 2 P16',
            polysemyAndPos: 'adj. 第一手的，原始的（史料/记录）；首要的',
            wordFamily: 'prime adj. 首要的 → primary adj. 原始的；主要的 → primarily adv. 主要地',
            confusable: { pairs: 'primary / secondary', mnemonic: 'primary records 一手原始记录；secondary sources 二手转述材料' },
            synonyms: 'original, firsthand, chief',
            antonyms: 'secondary, derivative, minor',
            collocations: 'primary print records; primary source'
          },
          {
            word: 'suspicious',
            phonetic: '/səˈspɪʃəs/',
            textbookRef: '人教版选修二 Unit 1 P5',
            polysemyAndPos: 'adj. 可疑的，令人生疑的；怀疑的',
            wordFamily: 'suspect v. 怀疑 → suspicion n. 疑心 → suspicious adj. 可疑的；多疑的',
            confusable: { pairs: 'suspicious / skeptical', mnemonic: 'suspicious 可指信息“本身可疑”或人“起疑”；skeptical 专指人“持审慎怀疑态度”' },
            synonyms: 'doubtful, questionable, shady',
            antonyms: 'trustworthy, reliable, credible',
            collocations: 'check suspicious links; remain suspicious of'
          },
          {
            word: 'statistics',
            phonetic: '/stəˈtɪstɪks/',
            textbookRef: '人教版选修二 Unit 1 P4',
            polysemyAndPos: 'n. 统计数据（作复数）；统计学（作单数）',
            wordFamily: 'statistic n. 单项统计数字 → statistics n. 统计资料 → statistical adj. 统计学的',
            confusable: { pairs: 'statistics / status', mnemonic: 'statistics 统计数字；status 社会地位或当前状态' },
            synonyms: 'data, figures, metrics',
            antonyms: 'guesswork, rumor',
            collocations: 'missing statistics; official statistics'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'As edited clips and unverified claims spread rapidly across social feeds, our Municipal Public Library is launching four free weekend workshops this May to help residents evaluate online sources with calm, critical judgment.',
            zh: '随着剪辑片段与未经核实的说法在社交动态中迅速传播，我市公共图书馆将于今年五月推出四期免费周末工作坊，帮助市民以冷静理性的审辨眼光评估网络信息来源。',
            segments: [
              { text: 'As edited clips and unverified claims spread rapidly across social feeds,', role: 'clause', label: 'As 引导时间/背景伴随状语从句' },
              { text: 'our Municipal Public Library is launching four free weekend workshops this May', role: 'trunk', label: '主句现在进行时表近期计划安排' },
              { text: 'to help residents evaluate online sources with calm, critical judgment.', role: 'nonfinite', label: '不定式作目的状语' }
            ],
            trunkSummary: 'our Municipal Public Library is launching four workshops.',
            modifierSummary: 'is launching 用现在进行时表即将到来的官方安排；help sb. do sth. 省去不定式符号 to。',
            gaokaoGrammarPoint: '现在进行时表将来安排 + 过去分词作前置定语',
            miniDrill: {
              prompt: '指出 edited 与 unverified 为何都以 -ed 形式修饰名词。',
              answer: 'clips 与 edit、claims 与 verify 均构成被动关系，表“被剪辑过的片段”和“未被核实的言论”。',
              tip: '注意区分主动意义（-ing）与被动完成状态（-ed）作前置定语。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'In this hands-on session, participants learn how to search digitized regional newspapers dating back to 1952 and cross-check viral "historic facts" against primary print records.',
            zh: '在这场实操课中，参与者将学习如何检索可追溯至 1952 年的数字化地方报纸，并将网上疯传的“历史事实”与原始纸质报刊档案交叉比对。',
            segments: [
              { text: 'In this hands-on session,', role: 'modifier', label: '介词短语作场景状语' },
              { text: 'participants learn how to search digitized regional newspapers dating back to 1952', role: 'trunk', label: '主干（how to do 并列结构一）' },
              { text: 'and cross-check viral "historic facts" against primary print records.', role: 'trunk', label: '并列不定式宾语二（省略重复的 to）' }
            ],
            trunkSummary: 'participants learn how to search newspapers and cross-check facts.',
            modifierSummary: 'date back to 无被动语态，故作后置定语时固定用现在分词 dating back to。',
            gaokaoGrammarPoint: 'date back to 的现在分词后置定语（高频防错点）',
            miniDrill: {
              prompt: '解释为何不把 dating back to 1952 改为 dated back to 1952。',
              answer: 'date back to 表示“追溯至……年代”，为不及物动词短语，没有被动语态，作定语必须用现在分词 dating。',
              tip: '类似的无被动短语还有 belong to, consist of, come from。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Designed specifically for middle and high school students, this discussion group compares how three different outlets frame the same science or campus policy story.',
            zh: '这一讨论小组专为初高中生设计，对比三家不同媒体机构如何叙事呈现同一则科学进展或校园政策新闻。',
            segments: [
              { text: 'Designed specifically for middle and high school students,', role: 'nonfinite', label: '过去分词短语作目的/对象背景状语' },
              { text: 'this discussion group compares', role: 'trunk', label: '主句主谓' },
              { text: 'how three different outlets frame the same science or campus policy story.', role: 'clause', label: 'how 引导宾语从句' }
            ],
            trunkSummary: 'this discussion group compares how three outlets frame the same story.',
            modifierSummary: 'Designed for... 是应用文广告类阅读最高频的句首分词结构。',
            gaokaoGrammarPoint: '过去分词短语作状语 + 宾语从句的陈述语序',
            miniDrill: {
              prompt: '将 Designed specifically for... 还原为完整非限制性定语从句。',
              answer: 'which is designed specifically for middle and high school students',
              tip: '句首被动分词常可通过补充“主语 + be”轻松理解其逻辑指向。'
            }
          }
        ],
        questions: [
          {
            qNo: 21,
            typeTag: '细节理解',
            stem: '21. What should you do before attending the Local Newspaper Microfilm Clinic?\nA. Bring a personal laptop to the History Annex.\nB. Register prior to Friday at 5:00 p.m.\nC. Submit a viral storm photo for review.\nD. Join with a middle school reading partner.',
            options: [
              'A. Bring a personal laptop to the History Annex.',
              'B. Register prior to Friday at 5:00 p.m.',
              'C. Submit a viral storm photo for review.',
              'D. Join with a middle school reading partner.'
            ],
            answer: 'B',
            evidenceQuote: 'Open to ages 14 and above; advance sign-up closes Friday at 5:00 p.m.',
            paraphraseMap: 'register prior to ↔ advance sign-up closes',
            distractors: 'A 项携带电脑或借用笔记本属于第 1 场工作坊；C 项风暴照片也属第 1 场；D 项无此要求。',
            analysis: '第二项活动说明提到提前报名于周五下午 5 点截止（advance sign-up closes Friday at 5:00 p.m.），即需在此之前完成报名，故选 B。'
          },
          {
            qNo: 22,
            typeTag: '细节定位',
            stem: '22. Which session requires no advance sign-up and welcomes walk-in teenagers?\nA. Visual Clues & Reverse-Search Lab.\nB. Local Newspaper Microfilm Clinic.\nC. Teen Media-Bias Reading Circle.\nD. Senior Scam-Alert & Link-Check Desk.',
            options: [
              'A. Visual Clues & Reverse-Search Lab.',
              'B. Local Newspaper Microfilm Clinic.',
              'C. Teen Media-Bias Reading Circle.',
              'D. Senior Scam-Alert & Link-Check Desk.'
            ],
            answer: 'C',
            evidenceQuote: 'Designed specifically for middle and high school students... No registration is needed—just drop in with a notebook.',
            paraphraseMap: 'requires no advance sign-up ↔ No registration is needed；walk-in teenagers ↔ drop in + middle and high school students',
            distractors: 'B 项明确要求提前报名；A、D 两项非专为青少年设立的免预约沙龙。',
            analysis: '第 3 项 Teen Media-Bias Reading Circle 专为初高中生设计，且明确注明“无需报名，带笔记本直接参加即可”，故选 C。'
          },
          {
            qNo: 23,
            typeTag: '写作目的',
            stem: '23. What is the main goal of these library workshops?\nA. To train librarians to digitize newspapers from 1952.\nB. To help residents examine digital information critically.\nC. To replace social media feeds with printed school newsletters.\nD. To recruit volunteers for the municipal front desk.',
            options: [
              'A. To train librarians to digitize newspapers from 1952.',
              'B. To help residents examine digital information critically.',
              'C. To replace social media feeds with printed school newsletters.',
              'D. To recruit volunteers for the municipal front desk.'
            ],
            answer: 'B',
            evidenceQuote: '...launching four free weekend workshops this May to help residents evaluate online sources with calm, critical judgment.',
            paraphraseMap: 'examine digital information critically ↔ evaluate online sources with calm, critical judgment',
            distractors: 'A 项并非培训馆员而是教市民检索；C、D 项均曲解活动主旨。',
            analysis: '首段开门见山点明图书馆开设四期公益工作坊的核心目的——帮助居民冷静审慎地鉴别网络信息来源，选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 媒介素养',
            source: '在点击转发网络热门消息前先核实思考，是每一位理性网民的基本素养。',
            reference: 'Questioning before clicking share on viral online claims is an essential habit for every thoughtful digital citizen.',
            keyPoints: [
              { label: 'question before clicking share', patterns: ['clicking share'] }
            ]
          },
          {
            directionLabel: '汉译英 · 深度阅读回归',
            source: '图书馆的周末工作坊引导青少年在分心时代夺回深度专注力。',
            reference: 'Weekend library workshops guide teenagers to reclaim deep focus in an age of distraction.',
            keyPoints: [
              { label: 'reclaim deep focus in an age of distraction', patterns: ['reclaim deep focus', 'distraction'] }
            ]
          }
        ]
      },

      // 2. Reading B - sports_teamwork
      {
        q_id: 'qb_en_hb_s08_02',
        sectionKey: 'reading_b',
        topicKey: 'sports_teamwork',
        title: 'Backup Goalkeeper Step-Up in the City School Cup',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

For two straight seasons, Lin Kai knew every scuff mark on the sidelines bench better than the turf inside the penalty box. As our school team's backup goalkeeper, his job on match days mostly meant carrying spare gloves, warming up our star keeper Zhou Yang, and shouting encouragement from behind the white touchline.

Everything shifted in the 65th minute of the City School Cup semifinal. Protecting a narrow 1–0 lead under relentless drizzle, Zhou Yang dove horizontally to tip away a low corner kick and landed awkwardly on his right shoulder. Silence fell across the bleachers as the team medic helped him limp toward the sideline. Coach Chen turned straight to the bench and tapped Kai's chest: "You're up. Trust your drills."

Jogging across the slick grass, Kai felt his knees wobble under his damp shin guards. As he pulled on his gloves beside the goalposts, Zhou Yang—one arm already in a sling—leaned over the railing and caught his eye. "Watch the striker's hips, not the ball's spin," Zhou murmured firmly. "And shout loud enough so our center backs hear you through the rain."

Five minutes later, the rival forward broke clear down the left wing and fired from ten yards out. Remembering Zhou's cue, Kai kept his eyes anchored on the shooter's hip angle, dove right at the last split second, and pushed the wet leather ball onto the crossbar. The roar from the stands shook the raindrops off the net. Through the final twenty minutes of nonstop pressure, Kai organized the defense line with crisp, booming calls—pushing defenders left on free kicks and claiming high crosses cleanly in the air.

When the final whistle blew, teammates sprinted straight to the six-yard box, lifting Kai off his feet before carrying him over to Zhou Yang by the sideline. "You didn't just hold my spot," Zhou laughed, clasping Kai's muddy glove with his good hand. "You owned the box." Standing together under the stadium floodlights, Kai realized that two quiet years of practice had never been wasted—every routine drill had simply been waiting for one rainy evening.

24. What happened to the starting goalkeeper Zhou Yang in the semifinal?
A. He received a red card for arguing with the referee.
B. He injured his shoulder while making a diving save.
C. He slipped on the sidelines before entering the pitch.
D. He asked to be replaced due to heavy rainfall.

25. Why did Zhou Yang advise Kai to watch the striker's hips?
A. To help Kai predict the shot's direction accurately.
B. To avoid being distracted by the center backs.
C. To check whether the rival player was tired.
D. To signal the coach for a defensive formation.

26. How did Kai perform during the remaining twenty minutes of the match?
A. He stayed quiet to stay focused on penalty kicks.
B. He relied on luck after letting in an early equalizer.
C. He made a decisive save and directed the defense confidently.
D. He requested extra defenders to stand on the goal line.

27. What lesson did Kai learn at the end of the match?
A. Star players always win championships on their own.
B. Silent, consistent preparation pays off when opportunity arrives.
C. Wet weather makes defensive soccer much easier to play.
D. Backup athletes should switch positions to get more playtime.`,
        sentences: [
          {
            id: 's_1',
            en: 'For two straight seasons, Lin Kai knew every scuff mark on the sidelines bench better than the turf inside the penalty box.',
            zh: '整整两个赛季以来，林凯对场边替补席上的每一道磨痕都比对禁区里的草皮更为熟悉。',
            highlightWords: ['straight', 'turf', 'penalty box']
          },
          {
            id: 's_2',
            en: 'Protecting a narrow 1–0 lead under relentless drizzle, Zhou Yang dove horizontally to tip away a low corner kick and landed awkwardly on his right shoulder.',
            zh: '在连绵细雨中守着微弱的 1:0 领先优势时，周阳横身鱼跃扑出一记低平角球，落地时却别扭地磕伤了右肩。',
            highlightWords: ['relentless', 'drizzle', 'awkwardly']
          },
          {
            id: 's_3',
            en: 'Watch the striker\'s hips, not the ball\'s spin, and shout loud enough so our center backs hear you through the rain.',
            zh: '盯住前锋的髋部朝向，别被球的旋转迷惑；喊声要足够响亮，让中后卫在雨声中也能听清你的指挥。',
            highlightWords: ['striker', 'spin']
          },
          {
            id: 's_4',
            en: 'Remembering Zhou\'s cue, Kai kept his eyes anchored on the shooter\'s hip angle, dove right at the last split second, and pushed the wet leather ball onto the crossbar.',
            zh: '记起周阳的提示，林凯紧盯射门球员的髋部角度，在最后一瞬向右侧扑，将湿滑的皮球托在了横梁上。',
            highlightWords: ['cue', 'anchor', 'split second']
          },
          {
            id: 's_5',
            en: 'Through the final twenty minutes of nonstop pressure, Kai organized the defense line with crisp, booming calls.',
            zh: '在最后二十分钟持续不断的攻防高压下，林凯用干脆洪亮的呼喊稳稳调度着防线。',
            highlightWords: ['crisp', 'booming', 'defense']
          },
          {
            id: 's_6',
            en: 'When the final whistle blew, teammates sprinted straight to the six-yard box, lifting Kai off his feet before carrying him over to Zhou Yang by the sideline.',
            zh: '终场哨响时，队友们径直冲进小禁区把林凯高高举起，随后将他一路簇拥到场边的周阳面前。',
            highlightWords: ['whistle', 'sprint']
          },
          {
            id: 's_7',
            en: 'Kai realized that two quiet years of practice had never been wasted—every routine drill had simply been waiting for one rainy evening.',
            zh: '林凯豁然明白，两年默默无闻的训练从未白费——每一次日复一日的常规演练，都只是在等待这一个雨夜的到来。',
            highlightWords: ['routine', 'drill']
          }
        ],
        vocabNetwork: [
          {
            word: 'relentless',
            phonetic: '/rɪˈlentləs/',
            textbookRef: '人教版选修二 Unit 4 P41',
            polysemyAndPos: 'adj. 持续不断的，不懈的，无情的',
            wordFamily: 'relent v. 缓和 → relentless adj. 不停歇的 → relentlessly adv. 坚持不懈地',
            confusable: { pairs: 'relentless / effortless', mnemonic: 'relentless 雨势或拼搏“丝毫不松懈”；effortless “毫不费力的”' },
            synonyms: 'nonstop, persistent, unyielding',
            antonyms: 'brief, intermittent, gentle',
            collocations: 'relentless drizzle; relentless effort'
          },
          {
            word: 'cue',
            phonetic: '/kjuː/',
            textbookRef: '人教版选修一 Unit 4 P42',
            polysemyAndPos: 'n. 提示信号，关键暗示（熟词生义）；v. 给……提示',
            wordFamily: 'cue n./v. （戏剧或比赛中的动作/语言暗号）',
            confusable: { pairs: 'cue / clue', mnemonic: 'cue 侧重临场“立即触发行动的口令或信号”；clue 侧重破案或解题“线索”' },
            synonyms: 'signal, prompt, reminder',
            antonyms: 'distraction, misdirection',
            collocations: 'remember one’s cue; take a cue from'
          },
          {
            word: 'anchor',
            phonetic: '/ˈæŋkə(r)/',
            textbookRef: '人教版选修三 Unit 4 P40',
            polysemyAndPos: 'v. 牢牢锁定、固定（目光/阵脚）（熟词生义）；n. 船锚；主持人',
            wordFamily: 'anchor n./v. → anchorage n. 锚地',
            confusable: { pairs: 'anchor / angle', mnemonic: 'anchor 像船锚一样“稳稳钉住”；angle 指几何“角度”' },
            synonyms: 'fix, lock, steady',
            antonyms: 'wander, drift, shift',
            collocations: 'keep eyes anchored on; anchor the defense'
          },
          {
            word: 'crisp',
            phonetic: '/krɪsp/',
            textbookRef: '人教版选修四 Unit 2 P17',
            polysemyAndPos: 'adj. 干脆利落的（口令/动作）（熟词生义）；清脆的；空气清冽的',
            wordFamily: 'crisp adj. → crisply adv. 干脆地 → crispness n. 清爽，干脆',
            confusable: { pairs: 'crisp / damp', mnemonic: 'crisp 指令清晰干脆或秋风爽利；damp 潮湿沉闷' },
            synonyms: 'sharp, clear, decisive',
            antonyms: 'vague, mumbled, hesitant',
            collocations: 'crisp booming calls; crisp autumn morning'
          },
          {
            word: 'claim',
            phonetic: '/kleɪm/',
            textbookRef: '人教版必修三 Unit 3 P28',
            polysemyAndPos: 'v. 稳稳摘下（高空球）（体育熟词生义）；声称；索赔',
            wordFamily: 'claim v./n. → unclaimed adj. 无人认领的',
            confusable: { pairs: 'claim / exclaim', mnemonic: 'claim 声明或稳拿球权；exclaim 惊呼大叫' },
            synonyms: 'capture, secure, catch cleanly',
            antonyms: 'drop, fumble, lose',
            collocations: 'claim high crosses; claim a victory'
          },
          {
            word: 'clasp',
            phonetic: '/klɑːsp/',
            textbookRef: '人教版选修一 Unit 4 P44',
            polysemyAndPos: 'v. 紧握，紧紧抱住；n. 扣环',
            wordFamily: 'clasp v./n.',
            confusable: { pairs: 'clasp / grasp', mnemonic: 'clasp 带温情或激动地“紧握握手/拥抱”；grasp 重在牢牢“抓住机会或理解原理”' },
            synonyms: 'grip, squeeze, hold tightly',
            antonyms: 'release, let go',
            collocations: 'clasp one’s muddy glove; clasp hands'
          },
          {
            word: 'limp',
            phonetic: '/lɪmp/',
            textbookRef: '人教版必修一 Unit 3 P41',
            polysemyAndPos: 'v. 一瘸一拐地走，艰难前行；adj. 软弱无力的',
            wordFamily: 'limp v./n./adj.',
            confusable: { pairs: 'limp / leap', mnemonic: 'limp 受伤后一瘸一拐；leap 奋力纵身跳跃' },
            synonyms: 'hobble, stagger',
            antonyms: 'sprint, stride briskly',
            collocations: 'limp toward the sideline; walk with a limp'
          },
          {
            word: 'drill',
            phonetic: '/drɪl/',
            textbookRef: '人教版必修一 Unit 3 P39',
            polysemyAndPos: 'n. 反复训练，演练；钻头；v. 钻孔；操练',
            wordFamily: 'drill n./v.',
            confusable: { pairs: 'drill / skill', mnemonic: 'drill 是高强度重复的“基本功操练”；skill 是练就的“本领技能”' },
            synonyms: 'practice, exercise, rehearsal',
            antonyms: 'improvisation, neglect',
            collocations: 'trust your drills; routine training drill'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Protecting a narrow 1–0 lead under relentless drizzle, Zhou Yang dove horizontally to tip away a low corner kick and landed awkwardly on his right shoulder.',
            zh: '在连绵细雨中守着微弱的 1:0 领先优势时，周阳横身鱼跃扑出一记低平角球，落地时却别扭地磕伤了右肩。',
            segments: [
              { text: 'Protecting a narrow 1–0 lead under relentless drizzle,', role: 'nonfinite', label: '现在分词短语作时间/背景状语' },
              { text: 'Zhou Yang dove horizontally to tip away a low corner kick', role: 'trunk', label: '并列谓语动作一（含不定式结果/目的）' },
              { text: 'and landed awkwardly on his right shoulder.', role: 'trunk', label: '并列谓语动作二' }
            ],
            trunkSummary: 'Zhou Yang dove to tip away a corner kick and landed awkwardly.',
            modifierSummary: 'Protecting... 逻辑主语为 Zhou Yang；连续动词 dove... and landed 构成紧凑的赛场动作链。',
            gaokaoGrammarPoint: '现在分词短语作背景状语 + 连续动作链描写',
            miniDrill: {
              prompt: '找出句中的两个并列谓语动词，并说明 Protecting 为何用现在分词。',
              answer: '并列谓语为 dove 与 landed；主语 Zhou Yang 正在主动“守住领先优势”，故用现在分词。',
              tip: 'dive 的过去式在美式体育报道中常见 dove，也可作 dived。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Remembering Zhou\'s cue, Kai kept his eyes anchored on the shooter\'s hip angle, dove right at the last split second, and pushed the wet leather ball onto the crossbar.',
            zh: '记起周阳的提示，林凯紧盯射门球员的髋部角度，在最后一瞬向右侧扑，将湿滑的皮球托在了横梁上。',
            segments: [
              { text: 'Remembering Zhou\'s cue,', role: 'nonfinite', label: '现在分词短语作原因/心理伴随状语' },
              { text: 'Kai kept his eyes anchored on the shooter\'s hip angle,', role: 'trunk', label: '核心动作一（keep + 宾语 + 过去分词宾补）' },
              { text: 'dove right at the last split second, and pushed the wet leather ball onto the crossbar.', role: 'trunk', label: '核心动作二、三构成“三连动词链”' }
            ],
            trunkSummary: 'Kai kept his eyes anchored, dove right, and pushed the ball onto the crossbar.',
            modifierSummary: 'keep one’s eyes anchored on 是“紧盯不放”的高阶替换表达；A, B, and C 三连动作极具画面冲击力。',
            gaokaoGrammarPoint: 'keep + 宾语 + 过去分词作宾补 + 三连动作链',
            miniDrill: {
              prompt: '分析 kept his eyes anchored 中 anchored 的词性及主被动关系。',
              answer: 'anchored 为过去分词作宾语补足语，eyes 与 anchor 呈被动关系（眼睛被牢牢固定在……上）。',
              tip: '类似高频搭配：keep one’s gaze fixed on / keep one’s attention focused on。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'When the final whistle blew, teammates sprinted straight to the six-yard box, lifting Kai off his feet before carrying him over to Zhou Yang by the sideline.',
            zh: '终场哨响时，队友们径直冲进小禁区把林凯高高举起，随后将他一路簇拥到场边的周阳面前。',
            segments: [
              { text: 'When the final whistle blew,', role: 'clause', label: 'When 引导时间状语从句' },
              { text: 'teammates sprinted straight to the six-yard box,', role: 'trunk', label: '主句核心动作' },
              { text: 'lifting Kai off his feet before carrying him over to Zhou Yang by the sideline.', role: 'nonfinite', label: '现在分词作伴随结果 + before 动名词延续动作' }
            ],
            trunkSummary: 'teammates sprinted to the box, lifting Kai off his feet.',
            modifierSummary: '用 lifting 和 before carrying 将哨响后全队拥抱的团队情感自然接续到受伤队长身上。',
            gaokaoGrammarPoint: '时间状语从句 + 现在分词结果状语 + 团队协作主题升华',
            miniDrill: {
              prompt: '写出 lifting Kai off his feet 在情景描写中的表意效果。',
              answer: '生动表现队友激动的欢呼瞬间，将林凯高高抱离地面，凸显团队认可。',
              tip: '记叙文结尾常用“动作 + 伴随分词”渲染胜利后的温暖氛围。'
            }
          }
        ],
        questions: [
          {
            qNo: 24,
            typeTag: '细节理解',
            stem: '24. What happened to the starting goalkeeper Zhou Yang in the semifinal?\nA. He received a red card for arguing with the referee.\nB. He injured his shoulder while making a diving save.\nC. He slipped on the sidelines before entering the pitch.\nD. He asked to be replaced due to heavy rainfall.',
            options: [
              'A. He received a red card for arguing with the referee.',
              'B. He injured his shoulder while making a diving save.',
              'C. He slipped on the sidelines before entering the pitch.',
              'D. He asked to be replaced due to heavy rainfall.'
            ],
            answer: 'B',
            evidenceQuote: '...Zhou Yang dove horizontally to tip away a low corner kick and landed awkwardly on his right shoulder.',
            paraphraseMap: 'injured his shoulder while making a diving save ↔ dove horizontally to tip away... and landed awkwardly on his right shoulder',
            distractors: 'A、C、D 均与第二段描述的扑救受伤过程不符。',
            analysis: '第二段提到主力门将周阳在鱼跃扑出低平角球时落地伤了右肩，随后林凯临危受命，故选 B。'
          },
          {
            qNo: 25,
            typeTag: '推理判断',
            stem: '25. Why did Zhou Yang advise Kai to watch the striker\'s hips?\nA. To help Kai predict the shot\'s direction accurately.\nB. To avoid being distracted by the center backs.\nC. To check whether the rival player was tired.\nD. To signal the coach for a defensive formation.',
            options: [
              'A. To help Kai predict the shot\'s direction accurately.',
              'B. To avoid being distracted by the center backs.',
              'C. To check whether the rival player was tired.',
              'D. To signal the coach for a defensive formation.'
            ],
            answer: 'A',
            evidenceQuote: '"Watch the striker\'s hips, not the ball\'s spin," Zhou murmured firmly... Kai kept his eyes anchored on the shooter\'s hip angle, dove right at the last split second, and pushed the wet leather ball onto the crossbar.',
            paraphraseMap: 'watch the hips rather than ball’s spin → 判断真实射门方向并准确向右侧扑',
            distractors: 'B 项相反，后文明确要求与中后卫保持喊话呼应；C、D 均无文本依据。',
            analysis: '第四段林凯正是依靠盯紧前锋髋部角度才预判对方向并扑出近距离爆射，可见周阳此举旨在帮他准确预判射门方向，故选 A。'
          },
          {
            qNo: 26,
            typeTag: '细节概括',
            stem: '26. How did Kai perform during the remaining twenty minutes of the match?\nA. He stayed quiet to stay focused on penalty kicks.\nB. He relied on luck after letting in an early equalizer.\nC. He made a decisive save and directed the defense confidently.\nD. He requested extra defenders to stand on the goal line.',
            options: [
              'A. He stayed quiet to stay focused on penalty kicks.',
              'B. He relied on luck after letting in an early equalizer.',
              'C. He made a decisive save and directed the defense confidently.',
              'D. He requested extra defenders to stand on the goal line.'
            ],
            answer: 'C',
            evidenceQuote: '...pushed the wet leather ball onto the crossbar... Kai organized the defense line with crisp, booming calls—pushing defenders left on free kicks and claiming high crosses cleanly in the air.',
            paraphraseMap: 'decisive save ↔ pushed ball onto the crossbar；directed the defense confidently ↔ organized the defense line with crisp, booming calls',
            distractors: 'A 项与他大声调度后卫相反；B 项球队守住了 1–0 胜果并未失球；D 项无中生有。',
            analysis: '第四段详述林凯扑出必进球后又响亮指挥防线、稳稳摘下高空球，守住胜果，选 C。'
          },
          {
            qNo: 27,
            typeTag: '主旨感悟',
            stem: '27. What lesson did Kai learn at the end of the match?\nA. Star players always win championships on their own.\nB. Silent, consistent preparation pays off when opportunity arrives.\nC. Wet weather makes defensive soccer much easier to play.\nD. Backup athletes should switch positions to get more playtime.',
            options: [
              'A. Star players always win championships on their own.',
              'B. Silent, consistent preparation pays off when opportunity arrives.',
              'C. Wet weather makes defensive soccer much easier to play.',
              'D. Backup athletes should switch positions to get more playtime.'
            ],
            answer: 'B',
            evidenceQuote: '...Kai realized that two quiet years of practice had never been wasted—every routine drill had simply been waiting for one rainy evening.',
            paraphraseMap: 'silent, consistent preparation pays off ↔ two quiet years of practice had never been wasted... waiting for one rainy evening',
            distractors: 'A、C、D 均违背全文凸显的团队精神与厚积薄发主旨。',
            analysis: '末句林凯感悟到两年坐冷板凳时的默默苦练从未白费，每一堂日常训练都在等待属于它的雨夜登场，选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 体育协作精神',
            source: '这场雨夜半决赛让全队领悟到，团队协作比个人荣誉更加闪耀。',
            reference: 'This rainy-night semifinal taught the whole squad that teamwork outshines individual glory.',
            keyPoints: [
              { label: 'teamwork outshines individual glory', patterns: ['teamwork outshines'] }
            ]
          },
          {
            directionLabel: '汉译英 · 场边助力与防线联动',
            source: '在比赛最后关头，门将与后卫默契协调配合，成功守住了胜果。',
            reference: 'In the closing minutes of the match, the goalkeeper and defenders coordinated smoothly to protect their lead.',
            keyPoints: [
              { label: 'coordinate smoothly', patterns: ['coordinate'] }
            ]
          }
        ]
      },

      // 3. Reading C - psychology_mindset
      {
        q_id: 'qb_en_hb_s08_03',
        sectionKey: 'reading_c',
        topicKey: 'psychology_mindset',
        title: 'The "Fresh Start Effect" of Weekly Calendar Resets',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Why do gym sign-ups, vocabulary-app downloads, and study timetables surge every Monday morning and on the first day of a new semester? Behavioral scientists call this predictable pattern the "fresh start effect." Tracking years of search queries, gym attendance logs, and savings commitments, researchers Hengchen Dai, Katherine Milkman, and Jason Riis found that people are markedly more willing to launch demanding goals right after temporal landmarks—meaningful markers on the calendar such as Mondays, birthdays, or national holidays.

Psychologists explain that temporal landmarks act like mental chapter breaks. Ordinary Tuesdays blur smoothly into one another, making yesterday's missed workout or forgotten flashcards feel like part of who we permanently are. A new week or new month, by contrast, creates a psychological boundary between an imperfect "past self" and an optimistic "new self." Freed from the weight of earlier slip-ups, people feel energized to look at the big picture and imagine steadier progress ahead.

Yet calendar magic comes with a subtle trap. In follow-up experiments, behavioral economists noticed that once someone breaks a freshly started Monday streak—say, skipping Wednesday's morning run—they often experience a sharp "what-the-hell effect." Rather than waiting merely until Thursday morning to resume, many abandon the entire habit until the next Monday or the start of next month, wasting four productive days waiting for another clean page.

Even more intriguing, fresh starts can briefly work against people who are already performing well. When a student who maintained an unbroken study rhythm hits a holiday break or new month, that calendar reset can subtly interrupt existing momentum unless deliberate cues carry the habit across the boundary.

How can learners harvest the motivational lift of Monday resets without falling into the stop-and-start cycle? Behavioral coaches recommend pairing weekly landmarks with a low "daily floor"—a tiny version of the habit small enough to survive busy days, such as reading just two textbook pages or doing ten minutes of review. In that way, a Monday reset sparks the engine, while flexible daily floors keep the wheels turning smoothly through Thursday and Friday alike.

28. What is the "fresh start effect" mainly about?
A. People perform better physically on cold Monday mornings.
B. Calendar boundaries motivate people to begin ambitious goals.
C. Gym memberships are cheaper at the start of every semester.
D. Students remember vocabulary faster after long holidays.

29. Why do temporal landmarks boost people's motivation according to Paragraph 2?
A. They erase memories of future exams and deadlines.
B. They separate present hopes from past mistakes.
C. They increase daily free time on weekends and holidays.
D. They force people to compete publicly with classmates.

30. What negative consequence of the fresh start effect is described in Paragraph 3?
A. Learners set goals that are far too easy to measure.
B. People wait passively for the next reset after one small slip.
C. Holiday breaks completely eliminate long-term study habits.
D. Gym attendance declines permanently after the first month.

31. What solution do behavioral coaches suggest in the last paragraph?
A. Replacing Monday planning with strict monthly exams.
B. Avoiding any study goals during the first week of a month.
C. Combining calendar resets with tiny, sustainable daily habits.
D. Doubling daily study hours whenever a day is missed.`,
        sentences: [
          {
            id: 's_1',
            en: 'Researchers found that people are markedly more willing to launch demanding goals right after temporal landmarks—meaningful markers on the calendar such as Mondays, birthdays, or national holidays.',
            zh: '研究人员发现，人们在“时间地标”——即周一、生日或法定假期等具有标志意义的日历节点——之后，明显更愿意开启颇具挑战性的目标。',
            highlightWords: ['markedly', 'demanding', 'temporal']
          },
          {
            id: 's_2',
            en: 'Ordinary Tuesdays blur smoothly into one another, making yesterday\'s missed workout or forgotten flashcards feel like part of who we permanently are.',
            zh: '平淡的周二往往彼此连成一片，让人觉得昨天落下的锻炼或忘背的单词卡片仿佛成了我们改不掉的固定本性。',
            highlightWords: ['blur', 'permanently']
          },
          {
            id: 's_3',
            en: 'A new week or new month, by contrast, creates a psychological boundary between an imperfect "past self" and an optimistic "new self."',
            zh: '相比之下，新的一周或新的一个月在不够完美的“过去的自己”与充满希望的“崭新的自己”之间划出了一道心理界线。',
            highlightWords: ['boundary', 'optimistic']
          },
          {
            id: 's_4',
            en: 'Rather than waiting merely until Thursday morning to resume, many abandon the entire habit until the next Monday or the start of next month, wasting four productive days waiting for another clean page.',
            zh: '许多人并非只等到周四早上就重启计划，而是干脆彻底搁置整个习惯，苦等下周一或下月初，白白浪费四天本可有所收获的时光去等待一张“新白纸”。',
            highlightWords: ['resume', 'abandon', 'productive']
          },
          {
            id: 's_5',
            en: 'When a student who maintained an unbroken study rhythm hits a holiday break or new month, that calendar reset can subtly interrupt existing momentum unless deliberate cues carry the habit across the boundary.',
            zh: '当一位保持着连贯学习节奏的学生遇到假期或新月之交时，除非刻意设置衔接提示把习惯渡过边界，否则日历重置反而可能悄然打断原有的惯性动力。',
            highlightWords: ['unbroken', 'momentum', 'deliberate']
          },
          {
            id: 's_6',
            en: 'Behavioral coaches recommend pairing weekly landmarks with a low "daily floor"—a tiny version of the habit small enough to survive busy days.',
            zh: '行为教练建议将每周时间节点与低门槛的“每日保底线”结合起来——即一个微缩版的习惯，轻巧到足以撑过最忙碌的日子。',
            highlightWords: ['pair', 'survive']
          },
          {
            id: 's_7',
            en: 'In that way, a Monday reset sparks the engine, while flexible daily floors keep the wheels turning smoothly through Thursday and Friday alike.',
            zh: '如此一来，周一重置就像点燃引擎，而灵活的每日保底线则让车轮在周四和周五同样稳稳转动。',
            highlightWords: ['spark', 'flexible']
          }
        ],
        vocabNetwork: [
          {
            word: 'surge',
            phonetic: '/sɜːdʒ/',
            textbookRef: '人教版选修二 Unit 3 P28',
            polysemyAndPos: 'v. 激增，骤升；涌动；n. 激增浪潮',
            wordFamily: 'surge v./n.',
            confusable: { pairs: 'surge / urge', mnemonic: 'surge 以 s 开头表数量“骤然涌升”；urge 表“催促恳求”' },
            synonyms: 'soar, spike, jump',
            antonyms: 'plunge, drop, decline',
            collocations: 'sign-ups surge every Monday; a surge in motivation'
          },
          {
            word: 'markedly',
            phonetic: '/ˈmɑːkɪdli/',
            textbookRef: '人教版选修四 Unit 1 P7',
            polysemyAndPos: 'adv. 显著地，明显地',
            wordFamily: 'mark v. 标记 → marked adj. 显著的 → markedly adv. 明显地',
            confusable: { pairs: 'markedly / market', mnemonic: 'markedly 源自 marked（显著突出）；market 是“市场/推广”' },
            synonyms: 'noticeably, significantly, distinctly',
            antonyms: 'slightly, barely, negligibly',
            collocations: 'markedly more willing; improve markedly'
          },
          {
            word: 'boundary',
            phonetic: '/ˈbaʊndri/',
            textbookRef: '人教版选修一 Unit 3 P26',
            polysemyAndPos: 'n. 心理界限，边界，分界线',
            wordFamily: 'bound v. 划界 → boundary n. 边界',
            confusable: { pairs: 'boundary / border', mnemonic: 'boundary 可用于心理、学科或抽象界线；border 多指国界线或物体镶边' },
            synonyms: 'divide, line, border',
            antonyms: 'continuity, overlap',
            collocations: 'psychological boundary; cross the boundary'
          },
          {
            word: 'resume',
            phonetic: '/rɪˈzjuːm/',
            textbookRef: '人教版选修二 Unit 2 P19',
            polysemyAndPos: 'v. 中断后重新开始，恢复（熟词生义：注意区别名词“简历”）',
            wordFamily: 'resume v. 恢复 → resumption n. 重启',
            confusable: { pairs: 'resume / assume', mnemonic: 're- 再次拿起（恢复继续）；as- 承担接受（假定/承担）' },
            synonyms: 'restart, continue, pick up again',
            antonyms: 'abandon, quit, suspend',
            collocations: 'resume a morning run; resume classes'
          },
          {
            word: 'momentum',
            phonetic: '/məˈmentəm/',
            textbookRef: '人教版选修四 Unit 4 P42',
            polysemyAndPos: 'n. 推进势头，惯性动力，冲劲',
            wordFamily: 'momentum n. （物理动量引申为行动势头）',
            confusable: { pairs: 'momentum / moment', mnemonic: 'moment 指短暂瞬间；momentum 指持续向前的“势头动能”' },
            synonyms: 'drive, impetus, pace',
            antonyms: 'stagnation, pause, setback',
            collocations: 'interrupt existing momentum; build momentum'
          },
          {
            word: 'subtle',
            phonetic: '/ˈsʌtl/',
            textbookRef: '人教版选修四 Unit 1 P5',
            polysemyAndPos: 'adj. 潜在隐蔽的，微妙的，细微的',
            wordFamily: 'subtle adj. → subtly adv. 悄然地，微妙地',
            confusable: { pairs: 'subtle / sudden', mnemonic: 'subtle 潜移默化难察觉；sudden 突如其来' },
            synonyms: 'hidden, delicate, understated',
            antonyms: 'obvious, blatant, overt',
            collocations: 'a subtle trap; subtly interrupt'
          },
          {
            word: 'blur',
            phonetic: '/blɜː(r)/',
            textbookRef: '人教版选修一 Unit 4 P41',
            polysemyAndPos: 'v. 变得模糊混作一团；使模糊；n. 模糊记忆',
            wordFamily: 'blur v./n. → blurred adj. 模糊不清的',
            confusable: { pairs: 'blur / burst', mnemonic: 'blur 界限变模糊；burst 突然爆发' },
            synonyms: 'blend, merge indistinctly, fade',
            antonyms: 'sharpen, distinguish, separate',
            collocations: 'blur smoothly into one another; blurred vision'
          },
          {
            word: 'sustainable',
            phonetic: '/səˈsteɪnəbl/',
            textbookRef: '人教版选修三 Unit 3 P30',
            polysemyAndPos: 'adj. 可持续坚持的，长期可维系的',
            wordFamily: 'sustain v. 维持 → sustainable adj. 可持续的 → sustainability n. 可持续性',
            confusable: { pairs: 'sustainable / attainable', mnemonic: 'sustainable 能长期撑下去；attainable 努努力够得着' },
            synonyms: 'lasting, durable, maintainable',
            antonyms: 'unsustainable, short-lived, fleeting',
            collocations: 'sustainable daily habits; sustainable progress'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Ordinary Tuesdays blur smoothly into one another, making yesterday\'s missed workout or forgotten flashcards feel like part of who we permanently are.',
            zh: '平淡的周二往往彼此连成一片，让人觉得昨天落下的锻炼或忘背的单词卡片仿佛成了我们改不掉的固定本性。',
            segments: [
              { text: 'Ordinary Tuesdays blur smoothly into one another,', role: 'trunk', label: '主句描述心理倦怠感' },
              { text: 'making yesterday\'s missed workout or forgotten flashcards feel like part of', role: 'nonfinite', label: '现在分词作自然结果状语（make + 宾语 + 原形）' },
              { text: 'who we permanently are.', role: 'clause', label: 'who 引导介词 of 的宾语从句' }
            ],
            trunkSummary: 'Ordinary Tuesdays blur into one another, making slips feel permanent.',
            modifierSummary: 'who we permanently are 作介词 of 宾语，构成典型“心理定势”表达。',
            gaokaoGrammarPoint: '现在分词结果状语 + make 复合宾语 + who 宾语从句',
            miniDrill: {
              prompt: '说出 feel 为何用原形以及 who we permanently are 的从句类型。',
              answer: 'make sb./sth. do 结构中宾补省略 to；who 引导宾语从句作介词 of 的宾语。',
              tip: '注意区别 missed workout（过去分词表已完成失误）作前置定语。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'When a student who maintained an unbroken study rhythm hits a holiday break or new month, that calendar reset can subtly interrupt existing momentum unless deliberate cues carry the habit across the boundary.',
            zh: '当一位保持着连贯学习节奏的学生遇到假期或新月之交时，除非刻意设置衔接提示把习惯渡过边界，否则日历重置反而可能悄然打断原有的惯性动力。',
            segments: [
              { text: 'When a student who maintained an unbroken study rhythm hits a holiday break or new month,', role: 'clause', label: 'When 时间从句内嵌 who 定语从句' },
              { text: 'that calendar reset can subtly interrupt existing momentum', role: 'trunk', label: '主句核心主谓宾' },
              { text: 'unless deliberate cues carry the habit across the boundary.', role: 'clause', label: 'unless 引导条件状语从句（= if... not）' }
            ],
            trunkSummary: 'that calendar reset can interrupt existing momentum unless cues carry the habit across.',
            modifierSummary: '嵌套时间从句 + 定语从句 + unless 否定条件从句，精准交代新起点效应的反面情形。',
            gaokaoGrammarPoint: '多重从句嵌套 + unless 引导条件状语从句',
            miniDrill: {
              prompt: '找出时间状语从句的主语及其对应的谓语动词。',
              answer: '主语是 a student，谓语是 hits；中间的 who maintained... 是修饰 student 的定语从句。',
              tip: '遇到主语后紧跟关系代词时，先把定语从句括起来，再找后面的真正谓语动词。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'In that way, a Monday reset sparks the engine, while flexible daily floors keep the wheels turning smoothly through Thursday and Friday alike.',
            zh: '如此一来，周一重置就像点燃引擎，而灵活的每日保底线则让车轮在周四和周五同样稳稳转动。',
            segments: [
              { text: 'In that way, a Monday reset sparks the engine,', role: 'trunk', label: '分句一（比喻启动机制）' },
              { text: 'while flexible daily floors keep the wheels turning smoothly through Thursday and Friday alike.', role: 'clause', label: 'while 表对比并列（keep + 宾语 + 现在分词）' }
            ],
            trunkSummary: 'A Monday reset sparks the engine, while daily floors keep the wheels turning.',
            modifierSummary: 'while 在此表示两个互补机制的温和对比；keep the wheels turning 用现在分词表持续运转。',
            gaokaoGrammarPoint: 'while 对比并列句 + keep sth. doing 持续状态结构',
            miniDrill: {
              prompt: '说明 turning 在 keep the wheels turning 中的语法成分及作用。',
              answer: '现在分词作宾语补足语，表示车轮“一直保持主动转动”的状态。',
              tip: '注意区分 keep + 宾语 + doing（主动持续）与 keep + 宾语 + done（被动保持）。'
            }
          }
        ],
        questions: [
          {
            qNo: 28,
            typeTag: '概念理解',
            stem: '28. What is the "fresh start effect" mainly about?\nA. People perform better physically on cold Monday mornings.\nB. Calendar boundaries motivate people to begin ambitious goals.\nC. Gym memberships are cheaper at the start of every semester.\nD. Students remember vocabulary faster after long holidays.',
            options: [
              'A. People perform better physically on cold Monday mornings.',
              'B. Calendar boundaries motivate people to begin ambitious goals.',
              'C. Gym memberships are cheaper at the start of every semester.',
              'D. Students remember vocabulary faster after long holidays.'
            ],
            answer: 'B',
            evidenceQuote: '...people are markedly more willing to launch demanding goals right after temporal landmarks—meaningful markers on the calendar such as Mondays, birthdays, or national holidays.',
            paraphraseMap: 'calendar boundaries ↔ temporal landmarks；motivate people to begin ambitious goals ↔ more willing to launch demanding goals',
            distractors: 'A、C、D 均为偷换概念或主观臆断，未切中“日历时间节点激发目标启动”的概念核心。',
            analysis: '第一段通过研究数据定义“全新开始效应”：人们在周一、生日或新学期等日历节点之后更愿意开启有挑战性的目标，选 B。'
          },
          {
            qNo: 29,
            typeTag: '原因分析',
            stem: '29. Why do temporal landmarks boost people\'s motivation according to Paragraph 2?\nA. They erase memories of future exams and deadlines.\nB. They separate present hopes from past mistakes.\nC. They increase daily free time on weekends and holidays.\nD. They force people to compete publicly with classmates.',
            options: [
              'A. They erase memories of future exams and deadlines.',
              'B. They separate present hopes from past mistakes.',
              'C. They increase daily free time on weekends and holidays.',
              'D. They force people to compete publicly with classmates.'
            ],
            answer: 'B',
            evidenceQuote: 'A new week or new month, by contrast, creates a psychological boundary between an imperfect "past self" and an optimistic "new self." Freed from the weight of earlier slip-ups...',
            paraphraseMap: 'separate present hopes from past mistakes ↔ creates a psychological boundary between an imperfect "past self" and an optimistic "new self"',
            distractors: 'A 项时间逻辑错误且无依据；C、D 项文中并未提及。',
            analysis: '第二段解释时间地标在“不够完美的过去自我”和“乐观的新自我”之间划清心理界线，让人卸下过往失误包袱，故选 B。'
          },
          {
            qNo: 30,
            typeTag: '细节推断',
            stem: '30. What negative consequence of the fresh start effect is described in Paragraph 3?\nA. Learners set goals that are far too easy to measure.\nB. People wait passively for the next reset after one small slip.\nC. Holiday breaks completely eliminate long-term study habits.\nD. Gym attendance declines permanently after the first month.',
            options: [
              'A. Learners set goals that are far too easy to measure.',
              'B. People wait passively for the next reset after one small slip.',
              'C. Holiday breaks completely eliminate long-term study habits.',
              'D. Gym attendance declines permanently after the first month.'
            ],
            answer: 'B',
            evidenceQuote: 'Rather than waiting merely until Thursday morning to resume, many abandon the entire habit until the next Monday or the start of next month, wasting four productive days waiting for another clean page.',
            paraphraseMap: 'wait passively for the next reset after one small slip ↔ abandon the entire habit until the next Monday... waiting for another clean page',
            distractors: 'A 项与后文反义；C 项“彻底消除”过于绝对，第 4 段说的是“除非设提示否则可能微弱打断”；D 项无依据。',
            analysis: '第三段指出一旦周三漏跑，许多人会触发“干脆放弃”效应，被动干等下周一或下月初重置而浪费多天，故选 B。'
          },
          {
            qNo: 31,
            typeTag: '建议做法',
            stem: '31. What solution do behavioral coaches suggest in the last paragraph?\nA. Replacing Monday planning with strict monthly exams.\nB. Avoiding any study goals during the first week of a month.\nC. Combining calendar resets with tiny, sustainable daily habits.\nD. Doubling daily study hours whenever a day is missed.',
            options: [
              'A. Replacing Monday planning with strict monthly exams.',
              'B. Avoiding any study goals during the first week of a month.',
              'C. Combining calendar resets with tiny, sustainable daily habits.',
              'D. Doubling daily study hours whenever a day is missed.'
            ],
            answer: 'C',
            evidenceQuote: 'Behavioral coaches recommend pairing weekly landmarks with a low "daily floor"—a tiny version of the habit small enough to survive busy days...',
            paraphraseMap: 'combining calendar resets with tiny, sustainable daily habits ↔ pairing weekly landmarks with a low "daily floor"—a tiny version of the habit',
            distractors: 'A、B、D 均违背末段提出的“低门槛每日保底线 + 周一启动”方案。',
            analysis: '末段建议把每周节点重置与低门槛的“每日保底微习惯”（如只读两页或复习十分钟）结合，让节奏持续运转，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 成长型思维',
            source: '以成长型思维面对偶发中断，能帮助我们更快回归既定学习轨道。',
            reference: 'Adopting a growth mindset toward occasional slips helps us return to our study routine much sooner.',
            keyPoints: [
              { label: 'adopt a growth mindset toward', patterns: ['growth mindset'] }
            ]
          },
          {
            directionLabel: '汉译英 · 挫折转化为垫脚石',
            source: '我们应当把每一次小挫折化作通往持久进步的垫脚石。',
            reference: 'We ought to turn every small setback into a stepping stone for lasting progress.',
            keyPoints: [
              { label: 'turn ... into a stepping stone', patterns: ['stepping stone'] }
            ]
          }
        ]
      },

      // 4. Reading D - history_archaeology
      {
        q_id: 'qb_en_hb_s08_04',
        sectionKey: 'reading_d',
        topicKey: 'history_archaeology',
        title: 'Can Acoustic Modeling Reconstruct Ancient Amphitheaters?',
        stem_text: `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。

Visitors climbing the steep stone tiers of the ancient theater at Epidaurus in Greece often test an old rumor: standing at the very top row, fifty meters from the center stage, they drop a coin and hear its sharp ring with startling clarity. For centuries, travelers attributed such clarity to secret architectural wisdom lost to time. Today, acoustic archaeologists are combining laser LiDAR scanning with three-dimensional sound-ray tracing to test how ancient theaters actually sounded when full of people.

To reconstruct a vanished performance, engineers first map every surviving marble step down to millimeter accuracy. Because exposed ruins lack the wooden stage roofs, painted backdrop panels, and silk shade canopies recorded in classical texts, modeling teams digitally rebuild those missing surfaces using historical woodwork dimensions and tested surface-reflection values. Running virtual sound waves through the 3D geometry lets researchers hear how an actor's voice bounced off stone risers versus timber floors—without ever drilling or altering a fragile ruin.

Early simulations already overturned one popular myth. Contrary to guidebooks praising Epidaurus for amplifying whispers cleanly across fifty meters, researchers found that modern quiet mornings exaggerate the effect. In reality, background wind, birdsong, and the rustle of thousands of linen robes once masked quiet tones. What the stepped stone rows actually did brilliantly was suppress low-frequency crowd murmur while letting higher-pitched vocal consonants travel crisply upward.

Still, acoustic historians urge caution before treating computer renders as time machines. Virtual models struggle to capture how shifting coastal breezes bend sound waves, or how packed spectators wearing heavy wool cloaks absorb echo differently across seasons. Even more fundamentally, sound physics cannot recreate cultural listening habits: an audience trained to follow poetic meter in chorus chants hears emphasis differently from twenty-first-century tourists holding smartphones.

Even with those limits, digital acoustics has opened a vital window into endangered heritage. When weather erosion threatens stone tiers or local towns propose concerts inside fragile monuments, 3D sound models reveal which repairs preserve original clarity—proving that carefully calibrated modeling, paired with historical humility, lets modern ears listen closer to antiquity than ever before.

32. Why do researchers digitally add wooden stage roofs and canopies to LiDAR scans?
A. To plan permanent modern renovations inside ancient ruins.
B. To restore missing elements that shaped original sound reflection.
C. To protect ancient marble steps from tourist footprints.
D. To block birdsong and wind during live outdoor recordings.

33. What did acoustic simulations reveal about the stone tiers at Epidaurus?
A. They equally amplified every frequency including whispers.
B. They worked best only when the entire theater stood empty.
C. They filtered out low crowd noise while carrying speech clearly.
D. They relied on hidden bronze pipes beneath the orchestra floor.

34. Why do acoustic historians warn against treating 3D sound models as complete "time machines"?
A. Laser scans frequently damage delicate marble carvings.
B. Models cannot fully replicate weather shifts and ancient listening habits.
C. Classical texts contain zero records of wooden theater roofs.
D. Modern microphones cannot record high-pitched vocal consonants.

35. What is the author's overall attitude toward digital acoustic modeling?
A. Dismissive of its accuracy for cultural heritage.
B. Doubtful about its value for monument repairs.
C. Appreciative of its usefulness when paired with caution.
D. Overconfident that it replaces traditional field excavation.`,
        sentences: [
          {
            id: 's_1',
            en: 'Today, acoustic archaeologists are combining laser LiDAR scanning with three-dimensional sound-ray tracing to test how ancient theaters actually sounded when full of people.',
            zh: '如今，声学考古学家正将激光雷达扫描与三维声线追踪技术结合起来，测算古剧场在座无虚席时的真实声场效果。',
            highlightWords: ['acoustic', 'archaeologist', 'tracing']
          },
          {
            id: 's_2',
            en: 'Because exposed ruins lack the wooden stage roofs, painted backdrop panels, and silk shade canopies recorded in classical texts, modeling teams digitally rebuild those missing surfaces using historical woodwork dimensions.',
            zh: '由于露天遗址已遗失古典文献中记载的木制舞台顶棚、彩绘背景板与丝质遮阳幕布，建模团队依据古代木作尺寸对这些缺失表面进行了数字化复原。',
            highlightWords: ['exposed', 'canopy', 'dimension']
          },
          {
            id: 's_3',
            en: 'Running virtual sound waves through the 3D geometry lets researchers hear how an actor\'s voice bounced off stone risers versus timber floors—without ever drilling or altering a fragile ruin.',
            zh: '让虚拟声波穿过三维几何模型，研究人员便能听出演员嗓音在石阶与木地板之间截然不同的反射效果——全程无需对脆弱遗址进行任何钻孔或改动。',
            highlightWords: ['geometry', 'alter', 'fragile']
          },
          {
            id: 's_4',
            en: 'What the stepped stone rows actually did brilliantly was suppress low-frequency crowd murmur while letting higher-pitched vocal consonants travel crisply upward.',
            zh: '阶梯状石质座位真正精妙之处在于抑制了低频人群嘈杂声，同时让高频人声辅音清脆地向上方传去。',
            highlightWords: ['suppress', 'frequency', 'murmur']
          },
          {
            id: 's_5',
            en: 'Virtual models struggle to capture how shifting coastal breezes bend sound waves, or how packed spectators wearing heavy wool cloaks absorb echo differently across seasons.',
            zh: '虚拟模型仍难以捕捉变幻的海岸微风如何折射声波，也难测算身着厚羊毛斗篷的密集观众在不同季节对回声的吸收差异。',
            highlightWords: ['capture', 'spectator', 'echo']
          },
          {
            id: 's_6',
            en: 'Even more fundamentally, sound physics cannot recreate cultural listening habits: an audience trained to follow poetic meter in chorus chants hears emphasis differently from twenty-first-century tourists.',
            zh: '更为根本的是，声学物理无法复原文化聆听习惯：习惯于顺着合唱韵律体会诗句节拍的古代观众，与现代游客听到的重音重点截然不同。',
            highlightWords: ['fundamentally', 'meter']
          },
          {
            id: 's_7',
            en: 'Proving that carefully calibrated modeling, paired with historical humility, lets modern ears listen closer to antiquity than ever before.',
            zh: '这证明只要将精密校准的模型与对待历史的谦逊态度结合，现代人的双耳就能比以往任何时候都更贴近古代声景。',
            highlightWords: ['calibrate', 'humility', 'antiquity']
          }
        ],
        vocabNetwork: [
          {
            word: 'attribute',
            phonetic: '/əˈtrɪbjuːt/',
            textbookRef: '人教版选修二 Unit 1 P5',
            polysemyAndPos: 'v. 把……归因于（attribute A to B）；n. /ˈætrɪbjuːt/ 属性特质',
            wordFamily: 'attribute v./n. → attribution n. 归因，归属',
            confusable: { pairs: 'attribute / contribute', mnemonic: 'at- 归咎归功于（attribute A to B）；con- 共同献力促进（contribute to）' },
            synonyms: 'ascribe, credit, trace back to',
            antonyms: 'separate from, disconnect',
            collocations: 'attribute clarity to ancient wisdom'
          },
          {
            word: 'reconstruct',
            phonetic: '/ˌriːkənˈstrʌkt/',
            textbookRef: '人教版必修二 Unit 1 P8',
            polysemyAndPos: 'v. 复原，重建（历史场景/遗址声场）',
            wordFamily: 'construct v. 建造 → reconstruct v. 重建复原 → reconstruction n. 重建',
            confusable: { pairs: 'reconstruct / deconstruct', mnemonic: 're- 重新拼回还原；de- 拆解解构' },
            synonyms: 'rebuild, recreate, restore',
            antonyms: 'dismantle, demolish',
            collocations: 'reconstruct a vanished performance; digital reconstruction'
          },
          {
            word: 'suppress',
            phonetic: '/səˈpres/',
            textbookRef: '人教版选修三 Unit 2 P19',
            polysemyAndPos: 'v. 抑制，衰减（噪音/情绪）；镇压',
            wordFamily: 'suppress v. → suppression n. 抑制，压制',
            confusable: { pairs: 'suppress / compress / express', mnemonic: 'sup- 往下压住（抑制）；com- 挤到一起（压缩）；ex- 向外说出来（表达）' },
            synonyms: 'muffle, dampen, curb',
            antonyms: 'amplify, boost, release',
            collocations: 'suppress low-frequency murmur; suppress laughter'
          },
          {
            word: 'exaggerate',
            phonetic: '/ɪɡˈzædʒəreɪt/',
            textbookRef: '人教版选修四 Unit 3 P30',
            polysemyAndPos: 'v. 夸大，夸张渲染',
            wordFamily: 'exaggerate v. → exaggerated adj. 夸张的 → exaggeration n. 夸张',
            confusable: { pairs: 'exaggerate / accelerate', mnemonic: 'exaggerate（gg 像大眼睛夸大其词）；accelerate（cc 加速冲刺）' },
            synonyms: 'overstate, magnify, overplay',
            antonyms: 'understate, minimize, downplay',
            collocations: 'exaggerate the acoustic effect; greatly exaggerated'
          },
          {
            word: 'fragile',
            phonetic: '/ˈfrædʒaɪl/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'adj. 脆弱的，易损毁的',
            wordFamily: 'fragile adj. → fragility n. 脆弱性',
            confusable: { pairs: 'fragile / fertile', mnemonic: 'fragile 一摔就碎（脆弱）；fertile 土地高产（肥沃）' },
            synonyms: 'delicate, vulnerable, breakable',
            antonyms: 'sturdy, durable, resilient',
            collocations: 'a fragile ruin; fragile artifacts'
          },
          {
            word: 'calibrate',
            phonetic: '/ˈkælɪbreɪt/',
            textbookRef: '人教版选修三 Unit 4 P42',
            polysemyAndPos: 'v. 精密校准，标定刻度',
            wordFamily: 'calibrate v. → calibration n. 校准',
            confusable: { pairs: 'calibrate / celebrate', mnemonic: 'calibrate（cali- 测量校准仪器模型）；celebrate（cele- 庆祝节日）' },
            synonyms: 'adjust, fine-tune, standardize',
            antonyms: 'distort, misalign',
            collocations: 'carefully calibrated modeling; calibrate sensors'
          },
          {
            word: 'humility',
            phonetic: '/hjuːˈmɪləti/',
            textbookRef: '人教版选修四 Unit 1 P8',
            polysemyAndPos: 'n. 谦逊，敬畏谦卑的态度',
            wordFamily: 'humble adj. 谦虚的 → humility n. 谦逊',
            confusable: { pairs: 'humility / humanity', mnemonic: 'humility 谦逊不自大；humanity 人类或人道主义' },
            synonyms: 'modesty, restraint, openness',
            antonyms: 'arrogance, overconfidence',
            collocations: 'historical humility; accept feedback with humility'
          },
          {
            word: 'antiquity',
            phonetic: '/ænˈtɪkwəti/',
            textbookRef: '人教版必修二 Unit 1 P7',
            polysemyAndPos: 'n. 古代文明时期，高古年代；古物',
            wordFamily: 'antique adj. 古老的 / n. 古董 → antiquity n. 远古时代',
            confusable: { pairs: 'antiquity / ambiguity', mnemonic: 'antiq- 古老（古代）；ambigu- 模棱两可（歧义）' },
            synonyms: 'ancient times, the distant past',
            antonyms: 'modernity, the present era',
            collocations: 'listen closer to antiquity; preserved from antiquity'
          },
          {
            word: 'erosion',
            phonetic: '/ɪˈrəʊʒn/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'n. 侵蚀，风化剥落，削弱',
            wordFamily: 'erode v. 侵蚀，腐蚀 → erosion n. 侵蚀作用',
            confusable: { pairs: 'erosion / explosion', mnemonic: 'erosion 缓慢风化侵蚀；explosion 瞬间爆炸激增' },
            synonyms: 'weathering, wearing away, decay',
            antonyms: 'preservation, reinforcement',
            collocations: 'weather erosion; soil erosion'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'What the stepped stone rows actually did brilliantly was suppress low-frequency crowd murmur while letting higher-pitched vocal consonants travel crisply upward.',
            zh: '阶梯状石质座位真正精妙之处在于抑制了低频人群嘈杂声，同时让高频人声辅音清脆地向上方传去。',
            segments: [
              { text: 'What the stepped stone rows actually did brilliantly', role: 'clause', label: 'What 引导主语从句' },
              { text: 'was suppress low-frequency crowd murmur', role: 'trunk', label: '系动词 was + 省略 to 的不定式表语' },
              { text: 'while letting higher-pitched vocal consonants travel crisply upward.', role: 'nonfinite', label: 'while + 现在分词表并列对比功能' }
            ],
            trunkSummary: 'What the stone rows did was suppress crowd murmur.',
            modifierSummary: '当主语从句含实义动词 do 时，作表语的不定式常省去符号 to（was suppress）。',
            gaokaoGrammarPoint: 'What 主语从句 + 表语不定式省 to 规则 + while 分词省略',
            miniDrill: {
              prompt: '说明 was 后面的动词原形 suppress 为何不用 suppressed 或 suppressing。',
              answer: '前方主语从句中出现实义动词 did，此处为省略了 to 的不定式作表语，说明“石阶做到的事情是抑制噪音”。',
              tip: '高考热点：All you have to do is (to) + 动词原形。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Virtual models struggle to capture how shifting coastal breezes bend sound waves, or how packed spectators wearing heavy wool cloaks absorb echo differently across seasons.',
            zh: '虚拟模型仍难以捕捉变幻的海岸微风如何折射声波，也难测算身着厚羊毛斗篷的密集观众在不同季节对回声的吸收差异。',
            segments: [
              { text: 'Virtual models struggle to capture', role: 'trunk', label: '主句主谓' },
              { text: 'how shifting coastal breezes bend sound waves,', role: 'clause', label: 'how 引导并列宾语从句一' },
              { text: 'or how packed spectators wearing heavy wool cloaks absorb echo differently across seasons.', role: 'clause', label: 'how 引导并列宾语从句二（含现在分词定语）' }
            ],
            trunkSummary: 'Virtual models struggle to capture how breezes bend waves or how spectators absorb echo.',
            modifierSummary: 'or 连接两个结构对称的 how 宾语从句；packed（拥挤的）与 wearing...（穿着……）分别作前置与后置定语修饰 spectators。',
            gaokaoGrammarPoint: 'or 连接对称宾语从句 + 双重非谓语修饰同一名词',
            miniDrill: {
              prompt: '找出第二条宾语从句的主干主谓宾。',
              answer: 'spectators absorb echo（观众吸收回声）。',
              tip: '剥离 wearing heavy wool cloaks 这一后置分词定语后，从句谓语 absorb 立刻清晰。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'When weather erosion threatens stone tiers or local towns propose concerts inside fragile monuments, 3D sound models reveal which repairs preserve original clarity.',
            zh: '当风雨侵蚀威胁石阶或当地城镇提议在脆弱古迹内举办音乐会时，三维声学模型能够揭示哪些修缮方案能留住原本的音质清晰度。',
            segments: [
              { text: 'When weather erosion threatens stone tiers or local towns propose concerts inside fragile monuments,', role: 'clause', label: 'When 引导并列条件时间状语从句' },
              { text: '3D sound models reveal', role: 'trunk', label: '主句主谓' },
              { text: 'which repairs preserve original clarity.', role: 'clause', label: 'which 引导宾语从句（which 作定语修饰 repairs）' }
            ],
            trunkSummary: '3D sound models reveal which repairs preserve clarity.',
            modifierSummary: 'which repairs 为疑问限定词结构，表示“哪一些修缮措施”。',
            gaokaoGrammarPoint: '并列时间状语从句 + which 引导带限定词的宾语从句',
            miniDrill: {
              prompt: '判断 which repairs preserve... 为何不可改用 that repairs preserve...。',
              answer: '此处表特指选择范围中的“哪些修缮方案”，需用疑问限定词 which；that 无“哪一些”之疑问选择含义。',
              tip: '区分定语从句的关系代词 which 与宾语从句的限定词 which（译作“哪一个/哪些”）。'
            }
          }
        ],
        questions: [
          {
            qNo: 32,
            typeTag: '目的细节',
            stem: '32. Why do researchers digitally add wooden stage roofs and canopies to LiDAR scans?\nA. To plan permanent modern renovations inside ancient ruins.\nB. To restore missing elements that shaped original sound reflection.\nC. To protect ancient marble steps from tourist footprints.\nD. To block birdsong and wind during live outdoor recordings.',
            options: [
              'A. To plan permanent modern renovations inside ancient ruins.',
              'B. To restore missing elements that shaped original sound reflection.',
              'C. To protect ancient marble steps from tourist footprints.',
              'D. To block birdsong and wind during live outdoor recordings.'
            ],
            answer: 'B',
            evidenceQuote: 'Because exposed ruins lack the wooden stage roofs, painted backdrop panels, and silk shade canopies recorded in classical texts, modeling teams digitally rebuild those missing surfaces... lets researchers hear how an actor\'s voice bounced off...',
            paraphraseMap: 'restore missing elements that shaped original sound reflection ↔ digitally rebuild those missing surfaces... hear how an actor’s voice bounced off',
            distractors: 'A 项明确违背“without ever drilling or altering a fragile ruin”；C、D 项偏离数字化声学重构实验目的。',
            analysis: '第二段指出露天遗址缺少古籍记载的木质舞台顶棚和丝质天幕，数字化补全这些表面旨在还原当时声波反射条件，故选 B。'
          },
          {
            qNo: 33,
            typeTag: '细节纠正',
            stem: '33. What did acoustic simulations reveal about the stone tiers at Epidaurus?\nA. They equally amplified every frequency including whispers.\nB. They worked best only when the entire theater stood empty.\nC. They filtered out low crowd noise while carrying speech clearly.\nD. They relied on hidden bronze pipes beneath the orchestra floor.',
            options: [
              'A. They equally amplified every frequency including whispers.',
              'B. They worked best only when the entire theater stood empty.',
              'C. They filtered out low crowd noise while carrying speech clearly.',
              'D. They relied on hidden bronze pipes beneath the orchestra floor.'
            ],
            answer: 'C',
            evidenceQuote: 'What the stepped stone rows actually did brilliantly was suppress low-frequency crowd murmur while letting higher-pitched vocal consonants travel crisply upward.',
            paraphraseMap: 'filtered out low crowd noise ↔ suppress low-frequency crowd murmur；carrying speech clearly ↔ letting higher-pitched vocal consonants travel crisply upward',
            distractors: 'A 项正是被实验推翻的导游词误区；B、D 项文中均未出现或相反。',
            analysis: '第三段明确推翻“全面放大耳语”的传说，指出石阶的真实声学机制是抑制低频观众嗡鸣、清晰传送人声辅音，选 C。'
          },
          {
            qNo: 34,
            typeTag: '推理判断',
            stem: '34. Why do acoustic historians warn against treating 3D sound models as complete "time machines"?\nA. Laser scans frequently damage delicate marble carvings.\nB. Models cannot fully replicate weather shifts and ancient listening habits.\nC. Classical texts contain zero records of wooden theater roofs.\nD. Modern microphones cannot record high-pitched vocal consonants.',
            options: [
              'A. Laser scans frequently damage delicate marble carvings.',
              'B. Models cannot fully replicate weather shifts and ancient listening habits.',
              'C. Classical texts contain zero records of wooden theater roofs.',
              'D. Modern microphones cannot record high-pitched vocal consonants.'
            ],
            answer: 'B',
            evidenceQuote: 'Virtual models struggle to capture how shifting coastal breezes bend sound waves... Even more fundamentally, sound physics cannot recreate cultural listening habits...',
            paraphraseMap: 'cannot fully replicate weather shifts and ancient listening habits ↔ struggle to capture shifting breezes... cannot recreate cultural listening habits',
            distractors: 'A 项与非接触激光扫描不损文物相反；C 项与第二段“classical texts”记载相反；D 项无中生有。',
            analysis: '第四段点明虚拟模型的两重局限：难以重现海风与季节衣料吸声变化，也无法还原古代观众的文化听觉习惯，选 B。'
          },
          {
            qNo: 35,
            typeTag: '作者态度',
            stem: '35. What is the author\'s overall attitude toward digital acoustic modeling?\nA. Dismissive of its accuracy for cultural heritage.\nB. Doubtful about its value for monument repairs.\nC. Appreciative of its usefulness when paired with caution.\nD. Overconfident that it replaces traditional field excavation.',
            options: [
              'A. Dismissive of its accuracy for cultural heritage.',
              'B. Doubtful about its value for monument repairs.',
              'C. Appreciative of its usefulness when paired with caution.',
              'D. Overconfident that it replaces traditional field excavation.'
            ],
            answer: 'C',
            evidenceQuote: 'Even with those limits, digital acoustics has opened a vital window into endangered heritage... carefully calibrated modeling, paired with historical humility, lets modern ears listen closer to antiquity...',
            paraphraseMap: 'appreciative of its usefulness when paired with caution ↔ vital window + carefully calibrated modeling, paired with historical humility',
            distractors: 'A、B 项过度消极，D 项过度吹捧；作者既承认模型局限又肯定其在文物保护与研究中的重要价值。',
            analysis: '末段在正视局限的同时肯定数字声学为古迹保护开了重要窗口，强调需秉持严谨校准与历史谦逊态度，属于审慎赞赏（C）。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 历史文物守护',
            source: '三维声学模型有助于为后世研究守护珍贵的历史建筑遗址。',
            reference: 'Three-dimensional acoustic models help safeguard historical monuments for future scholarship.',
            keyPoints: [
              { label: 'safeguard relics/monuments for future scholarship', patterns: ['future scholarship'] }
            ]
          },
          {
            directionLabel: '汉译英 · 文明见证',
            source: '这些历尽沧桑的石阶剧场见证了数个世纪以来的文明交流。',
            reference: 'These weathered stone theaters bear witness to centuries of cultural exchange.',
            keyPoints: [
              { label: 'bear witness to centuries of cultural exchange', patterns: ['bear witness to'] }
            ]
          }
        ]
      },

      // 5. 7-choose-5 - culture_art
      {
        q_id: 'qb_en_hb_s08_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'culture_art',
        title: 'Appreciating Song-Dynasty Landscape Painting Without Expert Jargon',
        stem_text: `根据短文内容，从短文后的选项中选出能填入空白处的最佳选项。选项中有两项为多余选项。

Appreciating Song-Dynasty Landscape Painting Without Expert Jargon

Stepping into a classical Chinese painting hall can feel intimidating if you do not memorize dynasty dates or technical brushwork terms. Yet Song-dynasty masters never painted solely for art critics. Their hanging scrolls and handscrolls were designed as quiet journeys for the human eye. ___36___ Here are four simple ways to enjoy an ink landscape on your very first museum visit.

Ask yourself where your eyes are standing. Unlike a camera locked onto one spot, a Song painter shifts viewpoints freely across a single silk scroll. You may look up at a towering cliff from a valley path, gaze straight across a misty lake, and look down upon distant mountain ridges all at once. ___37___

Zoom in on the tiniest human figures. Somewhere beside a wooden bridge or half-hidden pavilion, you will often spot a tiny scholar on a donkey or two fishermen tying a boat. ___38___ Without those small travelers, you would never sense how vast the pine cliffs truly are.

___39___ Beginners often rush past pale stretches of unpainted silk, assuming nothing was drawn there. In Song aesthetics, untouched space is never empty; it transforms into floating cloud banks, quiet river mist, or wide autumn water that lets the mountains breathe.

Slow down to spend five uninterrupted minutes with one scroll instead of glancing at twenty rooms. Watch how dry strokes rough up ancient tree bark while watery ink fades softly into rain. ___40___ When you step back into the bustling street outside, that quiet sense of stillness tends to linger with you all afternoon.

A. Treat unpainted silk as living mist and water.
B. You do not need specialist terms to enter the scenery.
C. Read the collector's red stamps before looking at the mountains.
D. Follow their winding path to step inside the landscape's scale.
E. Compare Song silk scrolls directly with European oil portraits.
F. Letting your gaze wander slowly reveals why the painting feels alive.
G. Moving your viewpoint gently unlocks the painting's three-dimensional depth.`,
        optionsPool: [
          'A. Treat unpainted silk as living mist and water.',
          'B. You do not need specialist terms to enter the scenery.',
          'C. Read the collector\'s red stamps before looking at the mountains.',
          'D. Follow their winding path to step inside the landscape\'s scale.',
          'E. Compare Song silk scrolls directly with European oil portraits.',
          'F. Letting your gaze wander slowly reveals why the painting feels alive.',
          'G. Moving your viewpoint gently unlocks the painting\'s three-dimensional depth.'
        ],
        sentences: [
          {
            id: 's_1',
            en: 'Stepping into a classical Chinese painting hall can feel intimidating if you do not memorize dynasty dates or technical brushwork terms.',
            zh: '如果不曾背过朝代年表或专业笔法术语，步入中国古典书画展厅可能会让人感到有些望而生畏。',
            highlightWords: ['intimidating', 'brushwork']
          },
          {
            id: 's_2',
            en: 'Their hanging scrolls and handscrolls were designed as quiet journeys for the human eye.',
            zh: '他们的立轴与手卷本就是为人眼漫游而构想的静谧旅程。',
            highlightWords: ['scroll']
          },
          {
            id: 's_3',
            en: 'You may look up at a towering cliff from a valley path, gaze straight across a misty lake, and look down upon distant mountain ridges all at once.',
            zh: '在同一幅绢本画卷中，你可以同时从谷底仰望巍峨峭壁、平眺烟波湖面，并俯瞰远方绵延山脊。',
            highlightWords: ['towering', 'ridge']
          },
          {
            id: 's_4',
            en: 'Without those small travelers, you would never sense how vast the pine cliffs truly are.',
            zh: '倘若没有那些小小的行旅人物，你便永远无法真切感受到苍松悬崖究竟何等宏阔。',
            highlightWords: ['vast']
          },
          {
            id: 's_5',
            en: 'In Song aesthetics, untouched space is never empty; it transforms into floating cloud banks, quiet river mist, or wide autumn water that lets the mountains breathe.',
            zh: '在宋代美学中，留白从不意味着空洞；它化作流云层峦、江上薄雾，或令群山得以舒展呼吸的浩渺秋水。',
            highlightWords: ['aesthetics', 'untouched']
          },
          {
            id: 's_6',
            en: 'Watch how dry strokes rough up ancient tree bark while watery ink fades softly into rain.',
            zh: '细看焦墨枯笔如何皴擦出老树苍劲的树皮，而湿润水墨又如何轻柔地晕染进烟雨之中。',
            highlightWords: ['stroke', 'bark']
          },
          {
            id: 's_7',
            en: 'When you step back into the bustling street outside, that quiet sense of stillness tends to linger with you all afternoon.',
            zh: '当你重新走出展馆踏入熙攘街道时，画卷留下的那份沉静之感往往会伴随你整个下午。',
            highlightWords: ['bustling', 'stillness', 'linger']
          }
        ],
        vocabNetwork: [
          {
            word: 'intimidating',
            phonetic: '/ɪnˈtɪmɪdeɪtɪŋ/',
            textbookRef: '人教版选修四 Unit 4 P41',
            polysemyAndPos: 'adj. 令人望而生畏的，有压迫感的',
            wordFamily: 'intimidate v. 吓唬，使怯步 → intimidating adj. 令人生怯的 → intimidation n. 威吓',
            confusable: { pairs: 'intimidating / imitating', mnemonic: 'intimidating（中间 timid 胆怯 → 让人胆怯）；imitating（源自 imitate 模仿）' },
            synonyms: 'daunting, overwhelming, forbidding',
            antonyms: 'inviting, approachable, welcoming',
            collocations: 'feel intimidating at first; an intimidating technical list'
          },
          {
            word: 'scroll',
            phonetic: '/skrəʊl/',
            textbookRef: '人教版选修三 Unit 1 P4',
            polysemyAndPos: 'n. （书画）卷轴；v. 上下滚动屏幕（数码熟义）',
            wordFamily: 'scroll n./v.',
            confusable: { pairs: 'scroll / stroll', mnemonic: 'scroll 古代画卷或鼠标滚屏；stroll 悠闲漫步（stroll along the path）' },
            synonyms: 'roll, manuscript, painting',
            antonyms: 'framed canvas',
            collocations: 'hanging scrolls and handscrolls; scroll down'
          },
          {
            word: 'towering',
            phonetic: '/ˈtaʊərɪŋ/',
            textbookRef: '人教版选修一 Unit 3 P28',
            polysemyAndPos: 'adj. 高耸入云的，巍峨的，卓越的',
            wordFamily: 'tower n. 塔 / v. 高耸 → towering adj. 巍峨高耸的',
            confusable: { pairs: 'towering / lowering', mnemonic: 'towering 像高塔一样高耸；lowering 正在降低或阴沉' },
            synonyms: 'lofty, soaring, monumental',
            antonyms: 'low-lying, tiny, dwarfed',
            collocations: 'a towering cliff; a towering achievement'
          },
          {
            word: 'scale',
            phonetic: '/skeɪl/',
            textbookRef: '人教版选修三 Unit 1 P7',
            polysemyAndPos: 'n. 比例尺度，规模；天平；鱼鳞；v. 攀登',
            wordFamily: 'scale n./v. → large-scale adj. 大规模的',
            confusable: { pairs: 'scale / scar', mnemonic: 'scale 比例规模；scar 伤疤痕迹' },
            synonyms: 'proportion, magnitude, dimension',
            antonyms: 'tiny detail, lack of proportion',
            collocations: 'the landscape’s scale; on a grand scale'
          },
          {
            word: 'aesthetic',
            phonetic: '/iːsˈθetɪk/',
            textbookRef: '人教版选修三 Unit 1 P3',
            polysemyAndPos: 'n. 审美理念，美学观（常用复数 aesthetics）；adj. 审美的',
            wordFamily: 'aesthetic adj./n. → aesthetically adv. 在审美上',
            confusable: { pairs: 'aesthetic / athletic', mnemonic: 'aesthetic（ae- 审美艺术）；athletic（athl- 体育田径）' },
            synonyms: 'artistic taste, beauty, philosophy of art',
            antonyms: 'ugliness, tastelessness',
            collocations: 'Song aesthetics; aesthetic appreciation'
          },
          {
            word: 'bustling',
            phonetic: '/ˈbʌslɪŋ/',
            textbookRef: '人教版必修二 Unit 4 P42',
            polysemyAndPos: 'adj. 熙熙攘攘的，繁忙热闹的',
            wordFamily: 'bustle v. 忙碌奔走 / n. 喧闹 → bustling adj. 热闹喧嚣的',
            confusable: { pairs: 'bustling / rustling', mnemonic: 'bustling 街道人群喧闹；rustling 树叶丝绸沙沙作响' },
            synonyms: 'lively, crowded, hectic',
            antonyms: 'tranquil, deserted, quiet',
            collocations: 'the bustling street outside; bustling market'
          },
          {
            word: 'unlock',
            phonetic: '/ˌʌnˈlɒk/',
            textbookRef: '人教版选修四 Unit 5 P50',
            polysemyAndPos: 'v. 开启，揭开（深层意境/潜力）；开锁',
            wordFamily: 'lock v. 锁 → unlock v. 解锁，开启',
            confusable: { pairs: 'unlock / block', mnemonic: 'unlock 打开通道；block 阻挡阻塞' },
            synonyms: 'reveal, open up, unleash',
            antonyms: 'conceal, seal, shut out',
            collocations: 'unlock three-dimensional depth; unlock potential'
          },
          {
            word: 'gaze',
            phonetic: '/ɡeɪz/',
            textbookRef: '人教版选修一 Unit 3 P27',
            polysemyAndPos: 'v. 凝望，静静注视；n. 目光，凝视',
            wordFamily: 'gaze v./n.',
            confusable: { pairs: 'gaze / glance', mnemonic: 'gaze 带着欣赏或沉浸感“长久凝望”；glance 匆匆“瞥一眼”' },
            synonyms: 'stare softly, contemplate, behold',
            antonyms: 'glance away, ignore',
            collocations: 'gaze across a misty lake; let your gaze wander'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Without those small travelers, you would never sense how vast the pine cliffs truly are.',
            zh: '倘若没有那些小小的行旅人物，你便永远无法真切感受到苍松悬崖究竟何等宏阔。',
            segments: [
              { text: 'Without those small travelers,', role: 'modifier', label: 'Without 引导含蓄虚拟条件' },
              { text: 'you would never sense', role: 'trunk', label: '虚拟语气主句谓语' },
              { text: 'how vast the pine cliffs truly are.', role: 'clause', label: 'how 感叹词引导的宾语从句' }
            ],
            trunkSummary: 'Without those travelers, you would never sense how vast the cliffs are.',
            modifierSummary: 'Without... 构成典型含蓄虚拟语气，主句用 would never + 动词原形表达“若非如此便难以体会”。',
            gaokaoGrammarPoint: 'Without 含蓄虚拟语气 + how 引导程度宾语从句',
            miniDrill: {
              prompt: '将 Without those small travelers 改写为完整 if 虚拟条件句。',
              answer: 'If it were not for those small travelers / If there were no small travelers',
              tip: '高考常考 without, but for 替代 if 引导的含蓄虚拟条件句。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'In Song aesthetics, untouched space is never empty; it transforms into floating cloud banks, quiet river mist, or wide autumn water that lets the mountains breathe.',
            zh: '在宋代美学中，留白从不意味着空洞；它化作流云层峦、江上薄雾，或令群山得以舒展呼吸的浩渺秋水。',
            segments: [
              { text: 'In Song aesthetics, untouched space is never empty;', role: 'trunk', label: '分号前主题句' },
              { text: 'it transforms into floating cloud banks, quiet river mist, or wide autumn water', role: 'trunk', label: '分号后具体意象展开' },
              { text: 'that lets the mountains breathe.', role: 'clause', label: 'that 定语从句赋予山水以拟人生命感' }
            ],
            trunkSummary: 'Untouched space is never empty; it transforms into mist or water.',
            modifierSummary: '分号连接因果递进解释，that 从句以“让山峦呼吸”的拟人写法精准阐释中国画“留白”哲学。',
            gaokaoGrammarPoint: '分号并列句 + 拟人化定语从句阐释艺术理念',
            miniDrill: {
              prompt: '说出 lets 用单数第三人称的语法依据。',
              answer: '先行词 autumn water 为不可数名词，or 连接的并列名词短语遵从就近原则，故定语从句谓语用单数 lets。',
              tip: '注意 water 不可数与 or 就近原则双重保障了单数谓语。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'When you step back into the bustling street outside, that quiet sense of stillness tends to linger with you all afternoon.',
            zh: '当你重新走出展馆踏入熙攘街道时，画卷留下的那份沉静之感往往会伴随你整个下午。',
            segments: [
              { text: 'When you step back into the bustling street outside,', role: 'clause', label: 'When 引导时间状语从句' },
              { text: 'that quiet sense of stillness tends to linger with you all afternoon.', role: 'trunk', label: '主句（tend to do 表自然倾向）' }
            ],
            trunkSummary: 'that quiet sense of stillness tends to linger with you.',
            modifierSummary: '用 bustling（喧闹街头）与 stillness（画中静气）形成收尾反差，余韵悠长。',
            gaokaoGrammarPoint: 'tend to do 惯常趋势表达 + 情景对比结尾',
            miniDrill: {
              prompt: '替换 tends to linger，使其保持“通常会久留”的客观柔和语气。',
              answer: 'often remains / usually stays with you',
              tip: 'tend to do 是高考议论和说明文中避免表述绝对化的高频好词组。'
            }
          }
        ],
        questions: [
          {
            qNo: 36,
            typeTag: '主旨承接',
            stem: '36. 填入第 1 段空缺处，承接上文引出下文建议的选项是：',
            answer: 'B',
            evidenceQuote: 'Their hanging scrolls and handscrolls were designed as quiet journeys for the human eye. ___36___ Here are four simple ways...',
            paraphraseMap: 'do not memorize dynasty dates or technical brushwork terms ↔ You do not need specialist terms to enter the scenery',
            distractors: 'C 项“看印章”、E 项“对比欧洲油画”均偏离“不用专业术语也能看懂宋画”的主题。',
            analysis: '空前指出宋画本就是为人眼游览而作，并非只给评论家看，B 项顺势宽慰读者“无需专业术语即可步入画境”，随后引出四条简易赏画法，故选 B。'
          },
          {
            qNo: 37,
            typeTag: '段末总结',
            stem: '37. 填入第 2 段段尾，总结“视角移动”效果的选项是：',
            answer: 'G',
            evidenceQuote: 'You may look up at a towering cliff... gaze straight across a misty lake, and look down upon distant mountain ridges all at once. ___37___',
            paraphraseMap: 'look up + gaze across + look down（宋画“三远法”视角移动）↔ Moving your viewpoint gently unlocks the painting’s three-dimensional depth',
            distractors: 'F 项更适合末段放慢脚步细观笔墨；D 项专指微小行旅人物，应属第 3 段。',
            analysis: '第 2 段重点讲宋画中仰视、平视、俯视自由切换，G 项精准点出“轻移视角解锁画作立体纵深感”，故选 G。'
          },
          {
            qNo: 38,
            typeTag: '细节衔接',
            stem: '38. 填入第 3 段空缺处，衔接“微小人物”与“山石尺度”的选项是：',
            answer: 'D',
            evidenceQuote: '...you will often spot a tiny scholar on a donkey or two fishermen tying a boat. ___38___ Without those small travelers, you would never sense how vast the pine cliffs truly are.',
            paraphraseMap: 'their 指代 a tiny scholar / two fishermen；scale 呼应下句 how vast the pine cliffs truly are',
            distractors: 'A 项对应第 4 段留白；C 项和 E 项均为干扰项。',
            analysis: '空前出现骑驴文人与泊舟渔夫，空后提到“没有这些小旅人就感受不到山崖浩瀚”，D 项中 their 指代这些小人物，scale（比例尺度）衔接天衣无缝，选 D。'
          },
          {
            qNo: 39,
            typeTag: '段落主题句',
            stem: '39. 填入第 4 段段首处，概括本段“留白”观画法的选项是：',
            answer: 'A',
            evidenceQuote: '___39___ Beginners often rush past pale stretches of unpainted silk... In Song aesthetics, untouched space is never empty; it transforms into floating cloud banks, quiet river mist, or wide autumn water...',
            paraphraseMap: 'unpainted silk + mist and water ↔ untouched space... floating cloud banks, quiet river mist, or wide autumn water',
            distractors: 'B 项已在首段，C、E 项均未谈及未着墨绢面。',
            analysis: '全段围绕初学者常忽略的“未画之处（unpainted silk）”展开，阐释其化为云雾秋水的功能，A 项完美充当主旨句，故选 A。'
          },
          {
            qNo: 40,
            typeTag: '语篇呼应',
            stem: '40. 填入第 5 段空缺处，说明“静赏五分钟”带来体验的选项是：',
            answer: 'F',
            evidenceQuote: 'Slow down to spend five uninterrupted minutes with one scroll... Watch how dry strokes rough up ancient tree bark while watery ink fades softly into rain. ___40___ When you step back into the bustling street outside...',
            paraphraseMap: 'spend five uninterrupted minutes + watch dry strokes and watery ink ↔ Letting your gaze wander slowly reveals why the painting feels alive',
            distractors: 'G 项已用于第 2 段；C、E 项与慢赏单幅画作无逻辑关联。',
            analysis: '前句细描放慢节奏观看枯笔与水墨晕染，F 项承接“让视线缓缓游走会让你发现画作何以鲜活”，自然过渡到末句的静谧余韵，选 F。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 古代匠心与审美',
            source: '宋代山水画中的留白折射出古代艺术家深邃而灵动的审美智慧。',
            reference: 'The untouched space in Song landscape paintings reflects the profound wisdom of ancient artists.',
            keyPoints: [
              { label: 'reflect the wisdom of', patterns: ['wisdom of ancient'] }
            ]
          },
          {
            directionLabel: '汉译英 · 经典与现代对话',
            source: '学会在博物馆慢下来欣赏古画，有助于将传统美学的永恒魅力融入现代生活。',
            reference: 'Learning to slow down in museums helps convey the timeless charm of traditional aesthetics into modern life.',
            keyPoints: [
              { label: 'timeless charm', patterns: ['timeless'] }
            ]
          }
        ]
      },

      // 6. Cloze - wildlife_biodiversity
      {
        q_id: 'qb_en_hb_s08_06',
        sectionKey: 'cloze',
        topicKey: 'wildlife_biodiversity',
        title: 'Tracking Tagged Sea Turtles Along Tropical Beaches',
        stem_text: `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。

At midnight along a quiet tropical bay, bright white flashlights are strictly forbidden. Stepping softly onto the damp sand under silver starlight, our six-person conservation team carried only dim red headlamps, which do not ___41___ female green sea turtles coming ashore to lay their eggs.

This beach once teemed with nesting turtles every summer, yet coastal lighting and stray fishing nets had driven their numbers dangerously ___42___. For the past five seasons, marine biologists and student volunteers have patrolled this three-kilometer cove to ___43___ every returning mother and protect her clutch until hatching.

Around 1:15 a.m., team leader Mei held up a quiet hand. Fifty meters ahead, a heavy shadow crept slowly past the high-tide line, her front flippers ___44___ rhythmic arcs across the dark sand. We waited silently at a safe ___45___ while she dug a deep, pear-shaped chamber with her back flippers. Once she entered the calm nesting trance and began dropping smooth white eggs, Mei knelt gently beside her to ___46___ her shell length and check the small metal tag clipped near her left flipper.

"It's Number 47!" Mei whispered with sudden ___47___. Checking our waterproof logbook, we realized this very turtle had been tagged here four years earlier and had just traveled over a thousand kilometers across open ocean currents to ___48___ to the exact beach where she herself had hatched.

When the turtle finished sweeping sand neatly over the nest to ___49___ it from predators, she turned back toward the foaming surf. Our job was only half done. Because the nest lay slightly too close to the rising tide, we carefully ___50___ all eighty-six eggs into a cool bucket lined with moist sand and relocated them to a sheltered dune enclosure higher up the shore.

Seven weeks later, our patience brought an unforgettable ___51___. Just after sunset, the surface sand above Nest 47 began to sink and tremble. Moments later, dozens of coin-sized hatchlings pushed upward into the cool night air, their tiny flippers instinctively ___52___ toward the brightest horizon over the ocean. Standing motionless along the shore, we watched the silver foam gently ___53___ each miniature swimmer into the deep. Watching these fragile creatures reclaim their ancient ___54___ reminded us that even modest human care can help marine life ___55___ safely alongside coastal communities.

41. A. disturb   B. attract   C. cure   D. imitate
42. A. heavy   B. low   C. wide   D. steady
43. A. trap   B. ignore   C. monitor   D. replace
44. A. hiding   B. carving   C. blocking   D. measuring
45. A. speed   B. height   C. distance   D. temperature
46. A. measure   B. shorten   C. paint   D. polish
47. A. sorrow   B. doubt   C. relief   D. excitement
48. A. adjust   B. return   C. object   D. reply
49. A. steal   B. separate   C. disguise   D. rescue
50. A. transferred   B. dropped   C. donated   D. threw
51. A. excuse   B. reward   C. warning   D. puzzle
52. A. floating   B. steering   C. resting   D. sinking
53. A. refuse   B. freeze   C. carry   D. divide
54. A. route   B. shelter   C. cage   D. shore
55. A. compete   B. suffer   C. disappear   D. coexist`,
        sentences: [
          {
            id: 's_1',
            en: 'Stepping softly onto the damp sand under silver starlight, our six-person conservation team carried only dim red headlamps, which do not disturb female green sea turtles coming ashore to lay their eggs.',
            zh: '在银色星光下轻步踏上湿润沙滩时，我们六人保护小队仅佩戴微弱的红光头灯，以免惊扰上岸产卵的雌性绿海龟。',
            highlightWords: ['conservation', 'disturb', 'ashore']
          },
          {
            id: 's_2',
            en: 'For the past five seasons, marine biologists and student volunteers have patrolled this three-kilometer cove to monitor every returning mother and protect her clutch until hatching.',
            zh: '过去五个产卵季以来，海洋生物学家与学生志愿者一直巡护着这片三公里长的海湾，监测每一只归来的海龟妈妈并守护整窝龟卵直至孵化。',
            highlightWords: ['patrol', 'monitor', 'hatch']
          },
          {
            id: 's_3',
            en: 'We realized this very turtle had been tagged here four years earlier and had just traveled over a thousand kilometers across open ocean currents to return to the exact beach where she herself had hatched.',
            zh: '我们意识到这只海龟正是四年前在这里打上标记的那一只，她刚刚穿越上千公里辽阔洋流，精准回到自己当年破壳而出的那片沙滩。',
            highlightWords: ['tag', 'current']
          },
          {
            id: 's_4',
            en: 'Because the nest lay slightly too close to the rising tide, we carefully transferred all eighty-six eggs into a cool bucket lined with moist sand and relocated them to a sheltered dune enclosure.',
            zh: '由于这处巢穴距离涨潮线稍近，我们小心地将全部 86 枚龟卵转移进铺有湿沙的清凉水桶，重新安置到海岸高处有遮蔽的沙丘保护区内。',
            highlightWords: ['transfer', 'moist', 'relocate']
          },
          {
            id: 's_5',
            en: 'Dozens of coin-sized hatchlings pushed upward into the cool night air, their tiny flippers instinctively steering toward the brightest horizon over the ocean.',
            zh: '数十只硬币大小的小海龟钻出沙层呼吸着清凉夜风，小小的鳍足本能地朝着大洋上方最明亮的海平线划去。',
            highlightWords: ['hatchling', 'instinctively', 'steer']
          },
          {
            id: 's_6',
            en: 'Watching these fragile creatures reclaim their ancient route reminded us that even modest human care can help marine life coexist safely alongside coastal communities.',
            zh: '注视着这些脆弱的生命重新踏上古老的迁徙航道，这提醒着我们：哪怕微薄的人类善意守护，也能助力海洋生物与沿海社区安全共存。',
            highlightWords: ['fragile', 'reclaim', 'coexist']
          }
        ],
        vocabNetwork: [
          {
            word: 'disturb',
            phonetic: '/dɪˈstɜːb/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'v. 惊扰，打扰，扰乱自然节律',
            wordFamily: 'disturb v. → disturbance n. 干扰 → undisturbed adj. 未受打扰的',
            confusable: { pairs: 'disturb / distribute', mnemonic: 'disturb 令人心烦或惊扰动物；distribute 把物资分发下去' },
            synonyms: 'upset, startle, interfere with',
            antonyms: 'calm, soothe, leave undisturbed',
            collocations: 'do not disturb nesting turtles; mental disturbance'
          },
          {
            word: 'teem',
            phonetic: '/tiːm/',
            textbookRef: '人教版选修三 Unit 3 P27',
            polysemyAndPos: 'v. 充满，富于（teem with 生机勃勃地充斥）',
            wordFamily: 'teem v. → teeming adj. 挤满的，生机盎然的',
            confusable: { pairs: 'teem / team', mnemonic: 'teem with 大量涌现（鱼群/生物）；team 指协作团队' },
            synonyms: 'swarm, abound, overflow',
            antonyms: 'lack, be barren of',
            collocations: 'teem with nesting turtles; teeming ocean waters'
          },
          {
            word: 'patrol',
            phonetic: '/pəˈtrəʊl/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'v. 巡逻，巡护；n. 巡逻队',
            wordFamily: 'patrol v./n.',
            confusable: { pairs: 'patrol / petrol', mnemonic: 'patrol（pa- 保护区巡护）；petrol（pe- 汽油）' },
            synonyms: 'guard, watch over, monitor',
            antonyms: 'abandon, leave unguarded',
            collocations: 'patrol a three-kilometer cove; night patrol'
          },
          {
            word: 'disguise',
            phonetic: '/dɪsˈɡaɪz/',
            textbookRef: '人教版必修三 Unit 5 P55',
            polysemyAndPos: 'v. 伪装掩盖（巢穴/身份）；n. 伪装物',
            wordFamily: 'disguise v./n. → disguised adj. 乔装掩饰的',
            confusable: { pairs: 'disguise / distinguish', mnemonic: 'disguise 隐藏掩饰让人看不出来；distinguish 仔细分辨出来' },
            synonyms: 'camouflage, conceal, mask',
            antonyms: 'expose, reveal, uncover',
            collocations: 'disguise the nest from predators; in disguise'
          },
          {
            word: 'relocate',
            phonetic: '/ˌriːləʊˈkeɪt/',
            textbookRef: '人教版选修四 Unit 2 P16',
            polysemyAndPos: 'v. 迁移，重新安置到安全地段',
            wordFamily: 'locate v. 定位 → relocate v. 重新安置 → relocation n. 迁址',
            confusable: { pairs: 'relocate / allocate', mnemonic: 're- 换地方（重迁）；al- 分派给某人（分配资源）' },
            synonyms: 'move, transfer, shift',
            antonyms: 'leave in place, fix',
            collocations: 'relocate turtle eggs safely; habitat relocation'
          },
          {
            word: 'instinctively',
            phonetic: '/ɪnˈstɪŋktɪvli/',
            textbookRef: '人教版选修一 Unit 4 P40',
            polysemyAndPos: 'adv. 本能地，出于天性地',
            wordFamily: 'instinct n. 本能 → instinctive adj. 本能的 → instinctively adv. 本能地',
            confusable: { pairs: 'instinctively / deliberately', mnemonic: 'instinctively 天生不假思索；deliberately 深思熟虑刻意地' },
            synonyms: 'naturally, automatically, intuitively',
            antonyms: 'consciously, deliberately',
            collocations: 'instinctively steer toward the sea; survival instinct'
          },
          {
            word: 'steer',
            phonetic: '/stɪə(r)/',
            textbookRef: '人教版选修三 Unit 4 P39',
            polysemyAndPos: 'v. 朝……行进，掌舵引导；n. 阉牛',
            wordFamily: 'steer v. → steering n. 转向装置',
            confusable: { pairs: 'steer / stare', mnemonic: 'steer 驾驶舵手控制方向；stare 睁大眼睛盯着看' },
            synonyms: 'head, navigate, guide',
            antonyms: 'drift aimlessly, stray',
            collocations: 'steer toward the brightest horizon; steer clear of'
          },
          {
            word: 'coexist',
            phonetic: '/ˌkəʊɪɡˈzɪst/',
            textbookRef: '人教版必修二 Unit 2 P20',
            polysemyAndPos: 'v. 共存，和谐共处',
            wordFamily: 'co- 共同 + exist 存在 → coexist v. 共存 → coexistence n. 共生',
            confusable: { pairs: 'coexist / consist', mnemonic: 'coexist 共存共处；consist of 由……组成' },
            synonyms: 'live together, harmonize, survive alongside',
            antonyms: 'clash, wipe out, conflict',
            collocations: 'coexist safely with coastal communities'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Stepping softly onto the damp sand under silver starlight, our six-person conservation team carried only dim red headlamps, which do not disturb female green sea turtles coming ashore to lay their eggs.',
            zh: '在银色星光下轻步踏上湿润沙滩时，我们六人保护小队仅佩戴微弱的红光头灯，以免惊扰上岸产卵的雌性绿海龟。',
            segments: [
              { text: 'Stepping softly onto the damp sand under silver starlight,', role: 'nonfinite', label: '现在分词短语作伴随动作状语' },
              { text: 'our six-person conservation team carried only dim red headlamps,', role: 'trunk', label: '主句核心主谓宾' },
              { text: 'which do not disturb female green sea turtles coming ashore to lay their eggs.', role: 'clause', label: 'which 非限制性定语从句（含现在分词后置定语）' }
            ],
            trunkSummary: 'our conservation team carried dim red headlamps.',
            modifierSummary: 'which 指代 dim red headlamps 复数名词，故从句谓语为 do not disturb；coming ashore 修饰 sea turtles。',
            gaokaoGrammarPoint: '非限制性定语从句主谓一致 + 现在分词作状语与定语',
            miniDrill: {
              prompt: '说出 which 从句为何用 do not disturb 而非 does not disturb。',
              answer: '先行词为复数名词 headlamps，因此关系代词 which 代表复数概念，从句谓语用复数 do。',
              tip: '先锁定先行词单复数，再判断定语从句助动词形式。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Dozens of coin-sized hatchlings pushed upward into the cool night air, their tiny flippers instinctively steering toward the brightest horizon over the ocean.',
            zh: '数十只硬币大小的小海龟钻出沙层呼吸着清凉夜风，小小的鳍足本能地朝着大洋上方最明亮的海平线划去。',
            segments: [
              { text: 'Dozens of coin-sized hatchlings pushed upward into the cool night air,', role: 'trunk', label: '主句核心动态' },
              { text: 'their tiny flippers instinctively steering toward the brightest horizon over the ocean.', role: 'nonfinite', label: '独立主格结构作细节伴随描绘' }
            ],
            trunkSummary: 'dozens of hatchlings pushed upward, their flippers steering toward the horizon.',
            modifierSummary: '独立主格“their tiny flippers + steering”将视角从群体拉近到微小鳍足，极具纪录片镜头感。',
            gaokaoGrammarPoint: '独立主格结构描绘自然生物细节',
            miniDrill: {
              prompt: '判断独立主格中 steering 为何用现在分词而非过去分词。',
              answer: 'flippers（鳍足）与 steer（划向/转向）之间为主动关系，小海龟鳍足主动划向大海方向。',
              tip: '独立主格两步法：① 找逻辑主语（flippers）；② 判断主被动决定 -ing/-ed。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Watching these fragile creatures reclaim their ancient route reminded us that even modest human care can help marine life coexist safely alongside coastal communities.',
            zh: '注视着这些脆弱的生命重新踏上古老的迁徙航道，这提醒着我们：哪怕微薄的人类善意守护，也能助力海洋生物与沿海社区安全共存。',
            segments: [
              { text: 'Watching these fragile creatures reclaim their ancient route', role: 'trunk', label: '动名词短语作主语（含 watch + 宾语 + 原形）' },
              { text: 'reminded us', role: 'trunk', label: '单数谓语与间接宾语' },
              { text: 'that even modest human care can help marine life coexist safely alongside coastal communities.', role: 'clause', label: 'that 引导直接宾语从句' }
            ],
            trunkSummary: 'Watching these creatures reclaim their route reminded us of coexistence.',
            modifierSummary: 'remind sb. that... 为双宾语从句结构，自然承载全文野生动物保护主题升华。',
            gaokaoGrammarPoint: '动名词主语 + 感官动词补语 + remind sb. that 宾语从句',
            miniDrill: {
              prompt: '找出句中充当主语的成分，并指出其内部非谓语结构。',
              answer: '动名词短语 Watching these fragile creatures reclaim their ancient route 作主语；reclaim 为省略 to 的不定式作 watch 宾补。',
              tip: '动名词短语无论多长，作主语时核心结构均视作单数事件。'
            }
          }
        ],
        questions: [
          { qNo: 41, typeTag: '动词辨析', stem: '41. ...carried only dim red headlamps, which do not ___ female green sea turtles...', options: ['A. disturb', 'B. attract', 'C. cure', 'D. imitate'], answer: 'A', evidenceQuote: 'bright white flashlights are strictly forbidden... carried only dim red headlamps, which do not disturb female green sea turtles...', paraphraseMap: '禁强光用弱红光只为不惊扰（disturb）母龟产卵', distractors: 'attract 吸引、cure 治愈、imitate 模仿均不符合保护人员佩戴微弱红灯的初衷。', analysis: '前句点明禁用强白光手电，微弱红灯正是为了不“惊扰（disturb）”上岸产卵的绿海龟，选 A。' },
          { qNo: 42, typeTag: '形容词辨析', stem: '42. ...coastal lighting and stray fishing nets had driven their numbers dangerously ___.', options: ['A. heavy', 'B. low', 'C. wide', 'D. steady'], answer: 'B', evidenceQuote: 'This beach once teemed with nesting turtles every summer, yet coastal lighting and stray fishing nets had driven their numbers dangerously low.', paraphraseMap: 'once teemed with（曾经极多）与 driven dangerously low（数量跌至危险低谷）对比', distractors: 'heavy 沉重、wide 宽阔、steady 稳定均与数量锐减濒危矛盾。', analysis: '由 yet 转折可知海龟数量被光照和渔网压得危险地“低（low）”，选 B。' },
          { qNo: 43, typeTag: '动词辨析', stem: '43. ...patrolled this three-kilometer cove to ___ every returning mother...', options: ['A. trap', 'B. ignore', 'C. monitor', 'D. replace'], answer: 'C', evidenceQuote: '...patrolled this three-kilometer cove to monitor every returning mother and protect her clutch until hatching.', paraphraseMap: '巡滩“监测（monitor）”归来母龟并保护龟卵', distractors: 'trap 诱捕、ignore 忽视、replace 替代均与保育人员职责相悖。', analysis: '生物学家与志愿者巡护海湾是为了“监测记录（monitor）”每只产卵海龟并保护巢穴，选 C。' },
          { qNo: 44, typeTag: '动词辨析', stem: '44. ...her front flippers ___ rhythmic arcs across the dark sand.', options: ['A. hiding', 'B. carving', 'C. blocking', 'D. measuring'], answer: 'B', evidenceQuote: '...a heavy shadow crept slowly past the high-tide line, her front flippers carving rhythmic arcs across the dark sand.', paraphraseMap: '海龟前肢在沙地上划出（carving）有节奏的弧线爬痕', distractors: 'hiding 隐藏、blocking 阻挡、measuring 测量均不符合爬行轨迹形象描写。', analysis: '沉重的绿海龟在沙滩爬行时，前鳍一左一右在沙面“刻画出（carving）”有节奏的弧痕，画面感极强，选 B。' },
          { qNo: 45, typeTag: '名词辨析', stem: '45. We waited silently at a safe ___ while she dug a deep, pear-shaped chamber...', options: ['A. speed', 'B. height', 'C. distance', 'D. temperature'], answer: 'C', evidenceQuote: 'We waited silently at a safe distance while she dug a deep, pear-shaped chamber...', paraphraseMap: 'at a safe distance 保持安全距离静候', distractors: 'speed 速度、height 高度、temperature 温度均无法与“静静等待以免打扰掘穴”搭配。', analysis: '海龟挖巢穴期间极易受惊折返，队员必须在安全“距离（distance）”处静静等候，选 C。' },
          { qNo: 46, typeTag: '动词辨析', stem: '46. ...Mei knelt gently beside her to ___ her shell length and check the small metal tag...', options: ['A. measure', 'B. shorten', 'C. paint', 'D. polish'], answer: 'A', evidenceQuote: '...knelt gently beside her to measure her shell length and check the small metal tag...', paraphraseMap: 'measure shell length 测量背甲长度（常规科研登记动作）', distractors: 'shorten 缩短、paint 涂漆、polish 抛光均非科研记录动作且伤害海龟。', analysis: '与后面核对金属号牌并列的生物科研动作自然是“测量（measure）”龟壳长度，选 A。' },
          { qNo: 47, typeTag: '名词辨析', stem: '47. "It\'s Number 47!" Mei whispered with sudden ___.', options: ['A. sorrow', 'B. doubt', 'C. relief', 'D. excitement'], answer: 'D', evidenceQuote: '"It\'s Number 47!" Mei whispered with sudden excitement. Checking our waterproof logbook, we realized this very turtle had been tagged here four years earlier...', paraphraseMap: '重逢四年前亲手标记的47号海龟难掩激动兴奋（excitement）', distractors: 'sorrow 悲伤、doubt 怀疑、relief 宽慰均不如兴奋惊喜贴合认出老友的语气。', analysis: '认出 47 号正是四年前在此挂牌的老海龟，队员压低声音却掩不住惊喜“兴奋（excitement）”，选 D。' },
          { qNo: 48, typeTag: '动词辨析', stem: '48. ...traveled over a thousand kilometers across open ocean currents to ___ to the exact beach...', options: ['A. adjust', 'B. return', 'C. object', 'D. reply'], answer: 'B', evidenceQuote: '...had just traveled over a thousand kilometers across open ocean currents to return to the exact beach where she herself had hatched.', paraphraseMap: '洄游千里精准“返回（return）”当年破壳故乡海滩', distractors: 'adjust to 适应、object to 反对、reply to 回复均与海龟洄游产卵习性无关。', analysis: '海龟跨越上千公里洋流只为“回到（return）”自己出生的原籍沙滩产卵，故选 B。' },
          { qNo: 49, typeTag: '动词辨析', stem: '49. When the turtle finished sweeping sand neatly over the nest to ___ it from predators...', options: ['A. steal', 'B. separate', 'C. disguise', 'D. rescue'], answer: 'C', evidenceQuote: 'When the turtle finished sweeping sand neatly over the nest to disguise it from predators...', paraphraseMap: '扫平细沙覆盖龟巢以向天敌“伪装掩盖（disguise）”痕迹', distractors: 'steal 偷窃、separate 隔离、rescue 拯救均不合母龟用沙抹平巢痕的本能目的。', analysis: '母龟产完卵后会用鳍将沙扫平，借此向天敌“伪装隐藏（disguise）”巢穴位置，选 C。' },
          { qNo: 50, typeTag: '动词辨析', stem: '50. ...we carefully ___ all eighty-six eggs into a cool bucket lined with moist sand...', options: ['A. transferred', 'B. dropped', 'C. donated', 'D. threw'], answer: 'A', evidenceQuote: '...we carefully transferred all eighty-six eggs into a cool bucket... and relocated them to a sheltered dune enclosure...', paraphraseMap: 'carefully transferred... and relocated 小心转移龟卵避开涨潮', distractors: 'dropped 掉落、donated 捐赠、threw 抛扔均不符合轻拿轻放保护龟卵的动作。', analysis: '因巢穴离涨潮线过近，队员必须小心地将 86 枚卵“转移（transferred）”到铺湿沙的桶中迁至高处沙丘，选 A。' },
          { qNo: 51, typeTag: '名词辨析', stem: '51. Seven weeks later, our patience brought an unforgettable ___.', options: ['A. excuse', 'B. reward', 'C. warning', 'D. puzzle'], answer: 'B', evidenceQuote: 'Seven weeks later, our patience brought an unforgettable reward. Just after sunset, the surface sand above Nest 47 began to sink and tremble.', paraphraseMap: '七周耐心守候终于迎来小海龟破壳的珍贵回报（reward）', distractors: 'excuse 借口、warning 警告、puzzle 谜团均与破壳惊喜无关。', analysis: '七周守护换来幼龟顺利孵化出沙这一难忘“回报（reward）”，选 B。' },
          { qNo: 52, typeTag: '动词辨析', stem: '52. ...their tiny flippers instinctively ___ toward the brightest horizon over the ocean.', options: ['A. floating', 'B. steering', 'C. resting', 'D. sinking'], answer: 'B', evidenceQuote: '...their tiny flippers instinctively steering toward the brightest horizon over the ocean.', paraphraseMap: '幼龟小鳍本能地朝大海最亮天际线“定向前行（steering）”', distractors: 'floating 漂浮（未入水）、resting 休息、sinking 下沉均与破沙奔海动态相反。', analysis: '初生幼龟依赖海面天光本能导航，小鳍奋力“驶向/转向（steering）”大海方向，选 B。' },
          { qNo: 53, typeTag: '动词辨析', stem: '53. ...we watched the silver foam gently ___ each miniature swimmer into the deep.', options: ['A. refuse', 'B. freeze', 'C. carry', 'D. divide'], answer: 'C', evidenceQuote: '...we watched the silver foam gently carry each miniature swimmer into the deep.', paraphraseMap: '银色浪花温柔地把小海龟“带入/托入（carry）”深海', distractors: 'refuse 拒绝、freeze 冻结、divide 分割均与海浪迎回幼龟的温柔画面不符。', analysis: '岸边浪花温柔地“托送/载着（carry）”一只只袖珍泳将游向深海，选 C。' },
          { qNo: 54, typeTag: '名词辨析', stem: '54. Watching these fragile creatures reclaim their ancient ___ reminded us...', options: ['A. route', 'B. shelter', 'C. cage', 'D. shore'], answer: 'A', evidenceQuote: 'Watching these fragile creatures reclaim their ancient route reminded us...', paraphraseMap: 'reclaim their ancient route 呼应前文跨越洋流洄游的“古老迁徙航道”', distractors: 'shelter 庇护所、cage 笼子、shore 岸边（小海龟正离开岸边游向大海）均不如 route 贴合洄游路径。', analysis: '幼龟入海即开启祖先传承的远洋迁徙“航线（route）”，与前文千里洄游形成首尾呼应，选 A。' },
          { qNo: 55, typeTag: '动词辨析', stem: '55. ...human care can help marine life ___ safely alongside coastal communities.', options: ['A. compete', 'B. suffer', 'C. disappear', 'D. coexist'], answer: 'D', evidenceQuote: '...can help marine life coexist safely alongside coastal communities.', paraphraseMap: 'marine life 与 coastal communities 安全“共存（coexist）”', distractors: 'compete 竞争、suffer 受苦、disappear 消失均背离生态保护主旨。', analysis: '末句升华“人与自然和谐共生”主旨：微小的善意照护助力海洋生物与沿海居民安全“共存（coexist）”，选 D。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 人与自然共生',
            source: '沿海志愿者正通过夜晚巡护助力濒危海龟与人类和谐共生。',
            reference: 'Coastal volunteers patrol beaches at night to help endangered sea turtles live in harmony with humans.',
            keyPoints: [
              { label: 'live in harmony with', patterns: ['harmony with'] }
            ]
          },
          {
            directionLabel: '汉译英 · 生态保护行动',
            source: '在远离强光干扰的保护海湾内，越来越多的幼龟从灭绝边缘被挽救回来。',
            reference: 'Inside protected bays free from artificial light, more hatchlings are rescued from the edge of extinction.',
            keyPoints: [
              { label: 'rescue ... from the edge of extinction', patterns: ['edge of extinction'] }
            ]
          }
        ]
      },

      // 7. Grammar Cloze - campus_growth
      {
        q_id: 'qb_en_hb_s08_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'campus_growth',
        title: 'A Peer-Run Classical Chinese & English Translation Salon',
        stem_text: `阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。

Every Friday afternoon after the last bell, Room 302 of our school library transforms into a lively workshop ___56___ twenty high school students gather around wooden tables with Chinese classics in one hand and English notebooks in the other. Founded two semesters ago by three juniors, our peer-run translation salon aims to bridge ancient Eastern thought ___57___ clear, idiomatic English.

Instead of following dull textbook drills, each session opens with a single short line from Tang poetry or The Analects. Last week, the group spent forty minutes ___58___ (debate) how best to translate a famous line about keeping calm when others overlook your talent. One student proposed a literal version, while another argued that natural English rhythm mattered far ___59___ (much) than matching words one by one.

Whenever disagreements arise, nobody rushes to declare a single "correct" answer. Rather, members place three published versions side by side and examine ___60___ cultural images are gained or lost in each choice. Through such patient comparison, students gradually notice subtle habits in both languages—why English often favors concrete verbs ___61___ classical Chinese treasures concise symmetry.

Since joining the salon last autumn, sophomore Lin Yu says her fear of writing essays ___62___ (fade) noticeably. "Once you try turning a four-character idiom into a natural English clause, ordinary grammar rules stop feeling rigid," she explained with a bright smile.

Currently, the club ___63___ (prepare) a bilingual booklet of hometown proverbs for exchange students visiting next month. As senior adviser Mr. Zhang noted during last Friday's review, ___64___ (true) mastering two languages begins when young readers care enough to carry meaning gently across borders without losing ___65___ (it) original warmth.`,
        sentences: [
          {
            id: 's_1',
            en: 'Every Friday afternoon after the last bell, Room 302 of our school library transforms into a lively workshop where twenty high school students gather around wooden tables with Chinese classics in one hand and English notebooks in the other.',
            zh: '每周五下午最后一节下课铃响后，我校图书馆 302 室便化作一处生气勃勃的工坊，二十名高中生一手捧着中文典籍、一手拿着英文笔记围坐在木桌旁。',
            highlightWords: ['transform', 'classics']
          },
          {
            id: 's_2',
            en: 'Founded two semesters ago by three juniors, our peer-run translation salon aims to bridge ancient Eastern thought with clear, idiomatic English.',
            zh: '这个同伴互助翻译沙龙由三位高二同学在两学期前创办，旨在以清晰地道的英文架起连接东方古老思想的桥梁。',
            highlightWords: ['peer-run', 'idiomatic']
          },
          {
            id: 's_3',
            en: 'One student proposed a literal version, while another argued that natural English rhythm mattered far more than matching words one by one.',
            zh: '一位同学提出了直译版本，而另一位则主张自然的英文韵律远比逐字机械对应更重要。',
            highlightWords: ['literal', 'rhythm']
          },
          {
            id: 's_4',
            en: 'Rather, members place three published versions side by side and examine what cultural images are gained or lost in each choice.',
            zh: '相反，成员们将三个已出版译本并排对照，细究每一种译法中保留或流失了哪些文化意象。',
            highlightWords: ['published', 'image']
          },
          {
            id: 's_5',
            en: 'Once you try turning a four-character idiom into a natural English clause, ordinary grammar rules stop feeling rigid.',
            zh: '一旦你试着把一个四字成语转化为自然的英文从句，寻常的语法规则就不再显得刻板枯燥了。',
            highlightWords: ['idiom', 'clause', 'rigid']
          },
          {
            id: 's_6',
            en: 'Truly mastering two languages begins when young readers care enough to carry meaning gently across borders without losing its original warmth.',
            zh: '真正驾驭两种语言，始于年轻读者愿意怀着珍视之心，跨越语言边界轻柔传递语义，同时留住原本的温度。',
            highlightWords: ['master', 'border']
          }
        ],
        vocabNetwork: [
          {
            word: 'idiomatic',
            phonetic: '/ˌɪdiəˈmætɪk/',
            textbookRef: '人教版选修四 Unit 1 P5',
            polysemyAndPos: 'adj. 地道的，符合语言习惯的',
            wordFamily: 'idiom n. 习语，成语 → idiomatic adj. 地道的 → idiomatically adv. 地道地',
            confusable: { pairs: 'idiomatic / literal', mnemonic: 'idiomatic 表达符合母语者习惯（意译地道）；literal 照字面逐字死译' },
            synonyms: 'natural, fluent, authentic',
            antonyms: 'literal, stiff, awkward',
            collocations: 'clear, idiomatic English; idiomatic expression'
          },
          {
            word: 'literal',
            phonetic: '/ˈlɪtərəl/',
            textbookRef: '人教版选修三 Unit 5 P53',
            polysemyAndPos: 'adj. 字面上的，逐字直译的',
            wordFamily: 'literal adj. → literally adv. 字面上地；简直',
            confusable: { pairs: 'literal / literary', mnemonic: 'literal 字面逐字的；literary 文学的（literary works 文学作品）' },
            synonyms: 'word-for-word, strict, direct',
            antonyms: 'figurative, free, idiomatic',
            collocations: 'propose a literal version; literal meaning'
          },
          {
            word: 'symmetry',
            phonetic: '/ˈsɪmətri/',
            textbookRef: '人教版选修三 Unit 1 P8',
            polysemyAndPos: 'n. 对仗工整，对称美',
            wordFamily: 'symmetry n. → symmetrical adj. 对称的',
            confusable: { pairs: 'symmetry / summary', mnemonic: 'symmetry 结构左右匀称或对仗；summary 内容简明扼要的总结' },
            synonyms: 'balance, harmony, proportion',
            antonyms: 'asymmetry, imbalance',
            collocations: 'concise symmetry; architectural symmetry'
          },
          {
            word: 'concrete',
            phonetic: '/ˈkɒŋkriːt/',
            textbookRef: '人教版选修四 Unit 2 P18',
            polysemyAndPos: 'adj. 具体的，形象可感的（与 abstract 相对）；n. 混凝土',
            wordFamily: 'concrete adj./n. → concretely adv. 具体地',
            confusable: { pairs: 'concrete / abstract', mnemonic: 'concrete 具象实实在在；abstract 抽象概括' },
            synonyms: 'specific, tangible, vivid',
            antonyms: 'abstract, vague, general',
            collocations: 'favor concrete verbs; take concrete action'
          },
          {
            word: 'treasure',
            phonetic: '/ˈtreʒə(r)/',
            textbookRef: '人教版必修二 Unit 1 P3',
            polysemyAndPos: 'v. 珍视，推崇（熟词生义）；n. 珍宝，财富',
            wordFamily: 'treasure n./v.',
            confusable: { pairs: 'treasure / measure', mnemonic: 'treasure 珍惜看重（作动词）；measure 测量衡量' },
            synonyms: 'cherish, value, prize',
            antonyms: 'neglect, disregard',
            collocations: 'treasure concise symmetry; treasure friendship'
          },
          {
            word: 'overlook',
            phonetic: '/ˌəʊvəˈlʊk/',
            textbookRef: '人教版选修一 Unit 3 P29',
            polysemyAndPos: 'v. 忽视，未赏识（人不知而不愠）；俯瞰',
            wordFamily: 'overlook v.',
            confusable: { pairs: 'overlook / oversee', mnemonic: 'overlook 漏看忽视或居高俯瞰；oversee 监督管理工作' },
            synonyms: 'ignore, neglect, miss',
            antonyms: 'recognize, notice, appreciate',
            collocations: 'overlook your talent; overlook the lake'
          },
          {
            word: 'propose',
            phonetic: '/prəˈpəʊz/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'v. 提出（方案/译法）；提议；求婚',
            wordFamily: 'propose v. → proposal n. 提议，方案',
            confusable: { pairs: 'propose / suppose', mnemonic: 'pro- 向前摆出（提出建议）；sup- 放在底下假设（假定猜想）' },
            synonyms: 'suggest, put forward, offer',
            antonyms: 'reject, withdraw',
            collocations: 'propose a literal version; propose a plan'
          },
          {
            word: 'concise',
            phonetic: '/kənˈsaɪs/',
            textbookRef: '人教版选修三 Unit 5 P51',
            polysemyAndPos: 'adj. 简练的，简洁明快的',
            wordFamily: 'concise adj. → concisely adv. 简明地 → conciseness n. 简练',
            confusable: { pairs: 'concise / precise', mnemonic: 'concise 言简意赅（字数少）；precise 精确毫厘不差（准确度高）' },
            synonyms: 'brief, compact, pithy',
            antonyms: 'wordy, lengthy, rambling',
            collocations: 'concise symmetry; a concise summary'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Every Friday afternoon after the last bell, Room 302 of our school library transforms into a lively workshop where twenty high school students gather around wooden tables with Chinese classics in one hand and English notebooks in the other.',
            zh: '每周五下午最后一节下课铃响后，我校图书馆 302 室便化作一处生气勃勃的工坊，二十名高中生一手捧着中文典籍、一手拿着英文笔记围坐在木桌旁。',
            segments: [
              { text: 'Every Friday afternoon after the last bell, Room 302 of our school library transforms into a lively workshop', role: 'trunk', label: '主句（场所与时间设定）' },
              { text: 'where twenty high school students gather around wooden tables', role: 'clause', label: 'where 定语从句修饰 workshop' },
              { text: 'with Chinese classics in one hand and English notebooks in the other.', role: 'modifier', label: 'with 复合结构并列描绘手捧典籍与笔记的场景' }
            ],
            trunkSummary: 'Room 302 transforms into a workshop where students gather.',
            modifierSummary: 'with + 名词 + 介词短语 构成对称场景描写，直观呈现“双语对照”沙龙特色。',
            gaokaoGrammarPoint: 'where 引导地点定语从句 + with 复合结构并行描绘',
            miniDrill: {
              prompt: '说出此处定语从句为何用关系副词 where 而不用 which。',
              answer: '从句主谓 gather 为不及物动词，先行词 workshop 在从句中充当地点状语（in the workshop）。',
              tip: '判断定语从句用 which 还是 where，先看从句是否缺主语或宾语。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Last week, the group spent forty minutes debating how best to translate a famous line about keeping calm when others overlook your talent.',
            zh: '上周，小组成员花了四十分钟热烈探讨如何最恰当地翻译那句关于“人不知而不愠”的名言。',
            segments: [
              { text: 'Last week, the group spent forty minutes debating', role: 'trunk', label: '主句（spend time doing 结构）' },
              { text: 'how best to translate a famous line', role: 'nonfinite', label: '“疑问词 + 不定式”作 debate 宾语' },
              { text: 'about keeping calm when others overlook your talent.', role: 'clause', label: '介词短语内含 when 时间状语从句' }
            ],
            trunkSummary: 'the group spent forty minutes debating how best to translate a famous line.',
            modifierSummary: '“人不知而不愠”用 keeping calm when others overlook your talent 意译，既达意又地道。',
            gaokaoGrammarPoint: 'spend time doing + 疑问词+不定式作宾语',
            miniDrill: {
              prompt: '将 how best to translate 改写为完整宾语从句。',
              answer: 'how they could best translate',
              tip: '“疑问词 + to do”常可替换为“疑问词 + 主语 + should/could + do”。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Through such patient comparison, students gradually notice subtle habits in both languages—why English often favors concrete verbs while classical Chinese treasures concise symmetry.',
            zh: '通过这样耐心的比照，同学们渐渐体悟到两种语言细微的表达习惯——为何英语常偏爱具象动词，而古汉语珍视凝练对仗。',
            segments: [
              { text: 'Through such patient comparison, students gradually notice subtle habits in both languages', role: 'trunk', label: '主句核心主谓宾' },
              { text: '—why English often favors concrete verbs', role: 'clause', label: '破折号同位解释分句一' },
              { text: 'while classical Chinese treasures concise symmetry.', role: 'clause', label: 'while 对比分句二' }
            ],
            trunkSummary: 'students notice subtle habits in both languages.',
            modifierSummary: '破折号后的 why 从句作为 habits 的具体展开说明，内嵌 while 凸显英汉句法美学差异。',
            gaokaoGrammarPoint: '破折号同位解释从句 + while 跨语言特征对比',
            miniDrill: {
              prompt: '说明此处 while 在语义上表达何种逻辑关系。',
              answer: '表示“而、然而”，用于对比英语和古汉语在表达习惯上的差异。',
              tip: 'while 置于句中表对比时通常不可用 when 替代。'
            }
          }
        ],
        questions: [
          { qNo: 56, typeTag: '定语从句关系副词', stem: '56. ...transforms into a lively workshop ___ twenty high school students gather...', answer: 'where', evidenceQuote: '...transforms into a lively workshop where twenty high school students gather around wooden tables...', paraphraseMap: '先行词 workshop 在从句中作地点状语（in the workshop）', distractors: '不可误填 which 或 that，因 gather around wooden tables 不缺宾语。', analysis: '定语从句修饰地点名词 workshop，且从句主干完整，先行词在从句中充当地点状语，故填关系副词 where。' },
          { qNo: 57, typeTag: '介词固定搭配', stem: '57. ...aims to bridge ancient Eastern thought ___ clear, idiomatic English.', answer: 'with', evidenceQuote: '...aims to bridge ancient Eastern thought with clear, idiomatic English.', paraphraseMap: 'bridge A with B（或 bridge A and B）以地道英文连接东方思想', distractors: '不可误填 between（前面无 between），此处结构为 bridge A with B。', analysis: '动词 bridge 在此意为“架起桥梁连接……与……”，常用搭配 bridge A with B（或 and），结合语境填 with。' },
          { qNo: 58, typeTag: '非谓语动词（动名词）', stem: '58. Last week, the group spent forty minutes ___ (debate) how best to translate...', answer: 'debating', evidenceQuote: '...the group spent forty minutes debating how best to translate a famous line...', paraphraseMap: 'spend + 时间 + (in) doing sth. 固定句型', distractors: '不可误填不定式 to debate。', analysis: '考查固定搭配 spend time (in) doing sth.，表示“花费四十分钟讨论”，故填 debating。' },
          { qNo: 59, typeTag: '副词比较级', stem: '59. ...natural English rhythm mattered far ___ (much) than matching words one by one.', answer: 'more', evidenceQuote: '...natural English rhythm mattered far more than matching words one by one.', paraphraseMap: 'than 及程度副词 far 提示使用比较级', distractors: '不可直接留原级 much。', analysis: '根据后文的比较连词 than 及修饰比较级的程度副词 far 可知，此处应填 much 的比较级 more。' },
          { qNo: 60, typeTag: '宾语从句引导词', stem: '60. ...examine ___ cultural images are gained or lost in each choice.', answer: 'what', evidenceQuote: '...examine what cultural images are gained or lost in each choice.', paraphraseMap: 'examine 后接宾语从句，作定语修饰 cultural images 表“哪些文化意象”', distractors: '不可误填 that（无“什么/哪些”含义）或 how（不能修饰名词 images）。', analysis: '动词 examine 后接宾语从句，空处位于名词短语 cultural images 前作限定词，意为“哪些文化意象”，故填 what。' },
          { qNo: 61, typeTag: '并列连词（对比）', stem: '61. ...why English often favors concrete verbs ___ classical Chinese treasures concise symmetry.', answer: 'while', evidenceQuote: '...why English often favors concrete verbs while classical Chinese treasures concise symmetry.', paraphraseMap: '对比英汉两种语言不同偏好的并列连词“而”', distractors: '不可误填 when（表时间），此处强调跨语言对照。', analysis: '前后分句对比英语偏好具象动词与古汉语珍视凝练对仗的差异，表“然而、而”应用对比连词 while。' },
          { qNo: 62, typeTag: '动词时态与主谓一致', stem: '62. Since joining the salon last autumn, sophomore Lin Yu says her fear of writing essays ___ (fade) noticeably.', answer: 'has faded', evidenceQuote: '...her fear of writing essays has faded noticeably.', paraphraseMap: 'Since joining... 时间状语提示动作从过去延续至今，主语 fear 为不可数单数', distractors: '不可忽略 Since 标志而误填一般过去时 faded。', analysis: '句首“Since + 过去时间起点”表明变化从去年秋天持续至今且结果显著，主语 her fear 为单数，故填现在完成时 has faded。' },
          { qNo: 63, typeTag: '动词时态（现在进行时）', stem: '63. Currently, the club ___ (prepare) a bilingual booklet of hometown proverbs...', answer: 'is preparing', evidenceQuote: 'Currently, the club is preparing a bilingual booklet of hometown proverbs...', paraphraseMap: 'Currently 提示当前阶段正在进行的项目；club 作单数整体处理', distractors: '注意主语 the club 为单数且动作正在筹备中。', analysis: '时间副词 Currently 表明沙龙现阶段正在推进双语小册子编纂工作，主语 the club 强调整体用单数，故填现在进行时 is preparing。' },
          { qNo: 64, typeTag: '词性转换（副词）', stem: '64. ...___ (true) mastering two languages begins when young readers care enough...', answer: 'truly', evidenceQuote: '...truly mastering two languages begins when young readers care enough...', paraphraseMap: '副词修饰动名词短语 mastering two languages，注意去 e 变 truly', distractors: '常见拼写陷阱：切勿错拼为 truely。', analysis: '此处需副词修饰动名词 mastering，表示“真正地掌握”；形容词 true 变副词须去掉词尾 e 再加 -ly，故填 truly。' },
          { qNo: 65, typeTag: '形容词性物主代词', stem: '65. ...carry meaning gently across borders without losing ___ (it) original warmth.', answer: 'its', evidenceQuote: '...without losing its original warmth.', paraphraseMap: '指代前文不可数名词 meaning，“它原有的温度”', distractors: '切勿混淆为 it\'s（it is 缩写）。', analysis: '空格后为名词短语 original warmth，应使用形容词性物主代词指代前文 meaning，故填 its。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 好奇心与视野',
            source: '这个翻译沙龙成功激发了同学们对双语表达与经典阅读的好奇心与热情。',
            reference: 'The translation salon has successfully sparked students\' curiosity and passion for bilingual expression and classic reading.',
            keyPoints: [
              { label: 'spark students\' curiosity and passion', patterns: ['curiosity and passion'] }
            ]
          },
          {
            directionLabel: '汉译英 · 走出舒适区',
            source: '勇敢尝试用英文诠释古诗词，能帮助高中生走出舒适区并拓展全新视角。',
            reference: 'Trying to interpret classical poems in English helps high school students step out of their comfort zone and gain a fresh perspective.',
            keyPoints: [
              { label: 'step out of one\'s comfort zone', patterns: ['comfort zone'] }
            ]
          }
        ]
      },

      // 8. Applied Writing - tech_innovation (manual_node_id: 'senior_en_c34_i4')
      {
        q_id: 'qb_en_hb_s08_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i4',
        topicKey: 'tech_innovation',
        title: 'Article Reporting Our School\'s Robotics & Heritage Hackathon',
        stem_text: `第一节（满分15分）
假定你是校英文报学生记者李华。上周六，你校举办了主题为“智创赋能非遗”的校园机器人与文化遗产创客马拉松（Robotics & Heritage Hackathon）。请你写一篇英文新闻报道投稿校报，内容包括：
1. 活动时间、地点及参与人员；
2. 比赛亮点（如智能修复模型、互动非遗展示等）；
3. 活动反响与意义。

注意：
1. 写作词数应为 80 左右；
2. 请按如下格式在答题卡的相应位置作答。

Robotics Meets Intangible Heritage on Campus
________________________________________________________________________________
________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers from all three grades.',
            zh: '上周六，我校在科学馆成功举办了“机器人与文化遗产创客马拉松”，吸引了来自三个年级的 120 余名学生创客踊跃参加。',
            highlightWords: ['host', 'maker']
          },
          {
            id: 's_2',
            en: 'Working in cross-grade teams, participants spent six intense hours designing smart tools to safeguard traditional Chinese crafts.',
            zh: '跨年级组队的参赛者们投入了紧张的六小时，设计用于守护中国传统手工艺的智能工具。',
            highlightWords: ['cross-grade', 'safeguard']
          },
          {
            id: 's_3',
            en: 'Among the standout entries were a sensor-guided robotic arm that delicately traces damaged porcelain patterns and an interactive shadow-puppet stage controlled by motion cameras.',
            zh: '脱颖而出的参赛作品包括一台能精细描摹破损瓷器纹样的传感机械臂，以及一座由体感摄像头操控的互动皮影舞台。',
            highlightWords: ['standout', 'sensor-guided', 'interactive']
          },
          {
            id: 's_4',
            en: 'Both judges and student spectators praised how seamlessly the projects integrated cutting-edge engineering with timeless cultural artistry.',
            zh: '评委与现场观赛学生纷纷称赞这些作品将前沿工程技术与历久弥新的文化艺术完美融合。',
            highlightWords: ['seamlessly', 'integrate', 'timeless']
          },
          {
            id: 's_5',
            en: 'Not only did the hackathon sharpen students\' hands-on coding skills, but it also inspired young minds to bridge tradition and modernity responsibly.',
            zh: '这场创客马拉松不仅磨砺了学生的编程实操能力，更激励年轻心灵肩负起连接传统与现代的创新使命。',
            highlightWords: ['sharpen', 'bridge']
          }
        ],
        vocabNetwork: [
          {
            word: 'host',
            phonetic: '/həʊst/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'v. 主办，承办（活动/赛事）；n. 东道主，主持人',
            wordFamily: 'host v./n. → hostess n. 女主人/女主持',
            confusable: { pairs: 'host / hold', mnemonic: 'host 凸显“作为东道主隆重筹办”；hold 为通用“举办”' },
            synonyms: 'organize, stage, present',
            antonyms: 'cancel, attend passively',
            collocations: 'successfully host the hackathon; host school'
          },
          {
            word: 'standout',
            phonetic: '/ˈstændaʊt/',
            textbookRef: '人教版选修四 Unit 4 P39',
            polysemyAndPos: 'adj. 杰出的，脱颖而出的；n. 突出者',
            wordFamily: 'stand out 脱颖而出 → standout adj. 亮眼的',
            confusable: { pairs: 'standout / outstanding', mnemonic: 'standout 多作定语“引人注目的展品”；outstanding 既可作定语也可作表语' },
            synonyms: 'remarkable, impressive, notable',
            antonyms: 'ordinary, mediocre',
            collocations: 'standout entries; standout innovation'
          },
          {
            word: 'seamlessly',
            phonetic: '/ˈsiːmləsli/',
            textbookRef: '人教版选修二 Unit 3 P29',
            polysemyAndPos: 'adv. 无缝地，流畅自然地',
            wordFamily: 'seam n. 接缝 → seamless adj. 无缝衔接的 → seamlessly adv. 天衣无缝地',
            confusable: { pairs: 'seamlessly / seemingly', mnemonic: 'seamlessly（无接缝 → 流畅融合）；seemingly（表面上看似）' },
            synonyms: 'smoothly, harmoniously, effortlessly',
            antonyms: 'awkwardly, roughly',
            collocations: 'integrate seamlessly; blend seamlessly'
          },
          {
            word: 'integrate',
            phonetic: '/ˈɪntɪɡreɪt/',
            textbookRef: '人教版选修一 Unit 2 P16',
            polysemyAndPos: 'v. 融合，整合（科技与文化/理论与实践）',
            wordFamily: 'integrate v. → integration n. 融合 → integrated adj. 综合的',
            confusable: { pairs: 'integrate / imitate', mnemonic: 'integrate 将不同元素有机合一；imitate 单纯模仿复刻' },
            synonyms: 'combine, blend, merge',
            antonyms: 'separate, isolate, divide',
            collocations: 'integrate engineering with artistry; integrate AI into learning'
          },
          {
            word: 'cutting-edge',
            phonetic: '/ˌkʌtɪŋ ˈedʒ/',
            textbookRef: '人教版选修一 Unit 2 P18',
            polysemyAndPos: 'adj. 前沿的，尖端的，领先时代的',
            wordFamily: 'cutting-edge 复合形容词',
            confusable: { pairs: 'cutting-edge / conventional', mnemonic: 'cutting-edge 最前沿尖端；conventional 传统常规' },
            synonyms: 'advanced, pioneering, state-of-the-art',
            antonyms: 'outdated, obsolete, conventional',
            collocations: 'cutting-edge engineering; cutting-edge sensors'
          },
          {
            word: 'entry',
            phonetic: '/ˈentri/',
            textbookRef: '人教版必修二 Unit 5 P53',
            polysemyAndPos: 'n. 参赛作品（熟词生义）；词条；入口',
            wordFamily: 'enter v. 参加/进入 → entry n. 参赛作品；入场',
            confusable: { pairs: 'entry / exit', mnemonic: 'entry 参赛作品或入口；exit 出口' },
            synonyms: 'submission, project, work',
            antonyms: 'withdrawal',
            collocations: 'standout entries; submit an entry'
          },
          {
            word: 'delicately',
            phonetic: '/ˈdelɪkətli/',
            textbookRef: '人教版选修三 Unit 1 P5',
            polysemyAndPos: 'adv. 精细轻巧地，谨慎微妙地',
            wordFamily: 'delicate adj. 精致的，脆弱的 → delicately adv. 精细地',
            confusable: { pairs: 'delicately / deliberately', mnemonic: 'delicately 手法精细轻柔；deliberately 刻意有意识地' },
            synonyms: 'finely, carefully, gently',
            antonyms: 'clumsily, roughly',
            collocations: 'delicately trace patterns; delicate porcelain'
          },
          {
            word: 'sharpen',
            phonetic: '/ˈʃɑːpən/',
            textbookRef: '人教版选修四 Unit 5 P52',
            polysemyAndPos: 'v. 磨砺提高（技能/思维）；削尖',
            wordFamily: 'sharp adj. 敏锐的 → sharpen v. 提升磨砺',
            confusable: { pairs: 'sharpen / shape', mnemonic: 'sharpen 把本领打磨锋利（技能提高）；shape 塑造品格或格局' },
            synonyms: 'hone, refine, strengthen',
            antonyms: 'dull, blunt, weaken',
            collocations: 'sharpen coding skills; sharpen critical thinking'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers from all three grades.',
            zh: '上周六，我校在科学馆成功举办了“机器人与文化遗产创客马拉松”，吸引了来自三个年级的 120 余名学生创客踊跃参加。',
            segments: [
              { text: 'Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall,', role: 'trunk', label: '新闻导语主干（交代何时、何地、何事）' },
              { text: 'attracting over 120 student makers from all three grades.', role: 'nonfinite', label: '现在分词短语作自然结果状语交代“何人”' }
            ],
            trunkSummary: 'our school hosted the Hackathon in the Science Hall.',
            modifierSummary: '新闻报道首段典型“5W 浓缩导语”：用主句覆盖时间、地点、事件，用逗号后 attracting... 顺承交代规模与参与群体。',
            gaokaoGrammarPoint: '新闻导语浓缩句（一般过去时 + 现在分词结果状语）',
            miniDrill: {
              prompt: '说明 attracting 为何不可替换为 attracted。',
              answer: '校园创客马拉松主动“吸引”了 120 多名学生参与，与逻辑主语为主动关系。',
              tip: '新闻第一句常以“事件主句 + , attracting / drawing + 参与人数”高分起笔。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Among the standout entries were a sensor-guided robotic arm that delicately traces damaged porcelain patterns and an interactive shadow-puppet stage controlled by motion cameras.',
            zh: '脱颖而出的参赛作品包括一台能精细描摹破损瓷器纹样的传感机械臂，以及一座由体感摄像头操控的互动皮影舞台。',
            segments: [
              { text: 'Among the standout entries were', role: 'trunk', label: '介词短语置句首引发完全倒装（系动词提前）' },
              { text: 'a sensor-guided robotic arm that delicately traces damaged porcelain patterns', role: 'trunk', label: '并列主语一（含 that 定语从句）' },
              { text: 'and an interactive shadow-puppet stage controlled by motion cameras.', role: 'trunk', label: '并列主语二（含过去分词后置定语）' }
            ],
            trunkSummary: 'A robotic arm and a shadow-puppet stage were among the standout entries.',
            modifierSummary: '因两件亮点作品均带有较长后置修饰语，用 Among... were 全部倒装使句子头轻脚稳、避免头重脚轻。',
            gaokaoGrammarPoint: '表语介词短语置句首的完全倒装结构（新闻亮点罗列高分句型）',
            miniDrill: {
              prompt: '解释谓语动词为何用复数 were 而非单数 was。',
              answer: '倒装句的真正主语在系动词之后，是由 and 连接的两个单数物品（arm 和 stage），故谓语用复数 were。',
              tip: '倒装句主谓一致看后面真正主语的数。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Not only did the hackathon sharpen students\' hands-on coding skills, but it also inspired young minds to bridge tradition and modernity responsibly.',
            zh: '这场创客马拉松不仅磨砺了学生的编程实操能力，更激励年轻心灵肩负起连接传统与现代的创新使命。',
            segments: [
              { text: 'Not only did the hackathon sharpen students\' hands-on coding skills,', role: 'trunk', label: 'Not only 句首部分倒装分句' },
              { text: 'but it also inspired young minds to bridge tradition and modernity responsibly.', role: 'trunk', label: 'but also 递进升华分句' }
            ],
            trunkSummary: 'The hackathon sharpened skills and inspired minds to bridge tradition and modernity.',
            modifierSummary: '新闻报道结尾用 Not only 倒装句同时总结“实践能力提升”与“文化传承情怀”。',
            gaokaoGrammarPoint: 'Not only 倒装句收尾升华新闻意义',
            miniDrill: {
              prompt: '检查倒装后前半句的动词形式是否正确，并说明原因。',
              answer: '正确；助动词 did 提前后，实义动词 sharpen 必须恢复动词原形。',
              tip: '考场写作使用 Not only did... 时务必谨记后面动词用原形。'
            }
          }
        ],
        modelEssay: {
          en: `Robotics Meets Intangible Heritage on Campus

Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers from all three grades.

Working in cross-grade teams, participants spent six intense hours designing smart tools to safeguard traditional crafts. Among the standout entries were a sensor-guided robotic arm that delicately traces damaged porcelain patterns and an interactive shadow-puppet stage controlled by motion cameras. Both judges and spectators praised how seamlessly the projects integrated cutting-edge engineering with timeless artistry.

Not only did the hackathon sharpen students' coding skills, but it also inspired young minds to bridge tradition and modernity responsibly.`,
          zh: `校园里的机器人遇上非遗文化

上周六，我校在科学馆成功举办了“机器人与文化遗产创客马拉松”，吸引了来自三个年级的 120 余名学生创客参加。

跨年级组队的参赛者们投入了紧张的六小时，设计用于守护传统手工艺的智能工具。脱颖而出的参赛作品包括一台能精细描摹破损瓷器纹样的传感机械臂，以及一座由体感摄像头操控的互动皮影舞台。评委与现场观众纷纷称赞这些作品将前沿工程技术与历久弥新的传统艺术完美融合。

这场创客马拉松不仅磨砺了学生的编程实操能力，更激励年轻心灵肩负起连接传统与现代的创新使命。`
        },
        writingAnalysis: {
          promptBreakdown: '文体为校英文报新闻报道（News Report），要求在 80 词左右完整呈现：① 导语（时间上周六、地点科学馆、事件创客马拉松、参与师生）；② 主体（跨年级协作与两大代表性“科技+非遗”创客亮点）；③ 结语（师生反响与能力/文化双维意义）。新闻语言须客观精炼、多用倒装与分词浓缩信息。',
          scoringCriteria: '第五档（13–15分）要求：紧扣新闻“倒金字塔”三段式结构；有具体可信的赛场作品细节（如传感机械臂修瓷纹、体感皮影）；高级句式（Among... were 完全倒装、Not only did... 部分倒装）与主题词块自然贴切。',
          keyVocabulary: ['host', 'cross-grade teams', 'standout entries', 'seamlessly integrate', 'cutting-edge engineering', 'bridge tradition and modernity'],
          modelEssay: {
            en: `Robotics Meets Intangible Heritage on Campus

Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers from all three grades.

Working in cross-grade teams, participants spent six intense hours designing smart tools to safeguard traditional crafts. Among the standout entries were a sensor-guided robotic arm that delicately traces damaged porcelain patterns and an interactive shadow-puppet stage controlled by motion cameras. Both judges and spectators praised how seamlessly the projects integrated cutting-edge engineering with timeless artistry.

Not only did the hackathon sharpen students' coding skills, but it also inspired young minds to bridge tradition and modernity responsibly.`,
            zh: `校园里的机器人遇上非遗文化

上周六，我校在科学馆成功举办了“机器人与文化遗产创客马拉松”，吸引了来自三个年级的 120 余名学生创客参加。

跨年级组队的参赛者们投入了紧张的六小时，设计用于守护传统手工艺的智能工具。脱颖而出的参赛作品包括一台能精细描摹破损瓷器纹样的传感机械臂，以及一座由体感摄像头操控的互动皮影舞台。评委与现场观众纷纷称赞这些作品将前沿工程技术与历久弥新的传统艺术完美融合。

这场创客马拉松不仅磨砺了学生的编程实操能力，更激励年轻心灵肩负起连接传统与现代的创新使命。`
          }
        },
        templateFramework: [
          {
            section: '第一段：新闻导语（5W 一句高度浓缩）',
            slots: ['Last Saturday, our school successfully hosted ... in ...,', 'attracting over ... from ...'],
            sampleSentence: 'Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers from all three grades.'
          },
          {
            section: '第二段：赛场过程与两大典型亮点',
            slots: ['Working in ..., participants spent ... designing ...', 'Among the standout entries were ... and ...', 'Both judges and spectators praised how ...'],
            sampleSentence: 'Among the standout entries were a sensor-guided robotic arm that delicately traces damaged porcelain patterns and an interactive shadow-puppet stage controlled by motion cameras.'
          },
          {
            section: '第三段：双重意义升华结语',
            slots: ['Not only did the event sharpen ...,', 'but it also inspired ... to bridge ...'],
            sampleSentence: 'Not only did the hackathon sharpen students\' coding skills, but it also inspired young minds to bridge tradition and modernity responsibly.'
          }
        ],
        questionAnalyses: [
          {
            qNo: '写作要点1',
            score: 5,
            typeTag: '新闻导语与5W要素',
            stem: '导语段须一次性交代时间、地点、主题与参与人数。',
            answer: 'Last Saturday + Science Hall + Robotics & Heritage Hackathon + over 120 student makers',
            evidenceQuote: 'Last Saturday, our school successfully hosted the Robotics & Heritage Hackathon in the Science Hall, attracting over 120 student makers...',
            paraphraseMap: '以主句 + 现在分词结果状语替代多个碎句。',
            distractors: '避免写“I am Li Hua”书信套话，新闻报道应使用第三人称客观视角。',
            analysis: '第一段紧扣新闻文体特点，开门见山完成时空与人物信息闭环。'
          },
          {
            qNo: '写作要点2',
            score: 10,
            typeTag: '项目亮点与意义升华',
            stem: '具象刻画“智能+非遗”参赛作品，并用倒装句提炼反响与意义。',
            answer: 'sensor-guided robotic arm / interactive shadow-puppet stage / bridge tradition and modernity',
            evidenceQuote: 'Among the standout entries were a sensor-guided robotic arm... and an interactive shadow-puppet stage...',
            paraphraseMap: '用具体技术名词（sensor-guided, motion cameras）展现科技含金量。',
            distractors: '切忌只写“many robots were cool”等空泛描述。',
            analysis: '主体与结尾兼具具象科技画面感与人文传承立意，精准踩中五档阅卷标准。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科技与传统融合',
            source: '这次活动成功架起了传统文化与现代科技之间的桥梁。',
            reference: 'This event successfully bridged the gap between traditional culture and modern technology.',
            keyPoints: [
              { label: 'bridge the gap between tradition and modernity', patterns: ['bridge the gap'] }
            ]
          },
          {
            directionLabel: '汉译英 · 负责任创新',
            source: '高中生应当探索创新方法，让科技负责任地服务于文化遗产保护。',
            reference: 'High school students should explore innovative ways to make technology serve heritage preservation responsibly.',
            keyPoints: [
              { label: 'make technology serve ... responsibly', patterns: ['serve', 'responsibly'] }
            ]
          }
        ]
      },

      // 9. Continuation Writing - charity_community
      {
        q_id: 'qb_en_hb_s08_09',
        sectionKey: 'continuation_writing',
        topicKey: 'charity_community',
        title: 'A Missing Wallet Found Inside a Secondhand Uniform Coat',
        stem_text: `第二节（满分25分）
阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

Every November, our senior high school holds a "Warm Winter Swap" in the gym, where graduating students donate outgrown uniform coats for a symbolic five-yuan charity fee that funds library lamps. Earlier that week, Mei had dropped off her thick navy winter coat—the one she had worn for two years before a sudden growth spurt left the sleeves too short.

On Friday afternoon, transfer student Chen Hao, who had arrived from a mountain town two weeks prior without heavy winter gear, browsed the crowded gym racks. Spotting the neat navy coat tucked near the end, he tried it on. The shoulders fit comfortably, and the quilted lining smelled faintly of clean cedar soap. Gratefully handing five yuan to the student volunteer at the door, Chen Hao wore the coat straight home through the chilly twilight wind.

Inside his small rented room that evening, Chen Hao emptied the outer pockets before hanging the coat up to air. As his fingers brushed the inner lining near the left ribs, however, he felt a hidden zippered pouch he hadn't noticed in the gym. Sliding the zipper open, he pulled out a slim, worn leather wallet.

Inside lay a faded student bus pass printed with the name "Lin Mei," two crisp banknotes totaling 120 yuan, and a small yellow square of paper folded three times. Gently unfolding the note, Chen Hao saw trembling handwriting in blue ink: "To Mei—keep this spare fare folded tight in winter so you never have to walk home in sleet again. Love, Grandpa." Beneath the date stood a recent school library stamp, meaning Mei still attended the very same campus.

注意：
1. 续写词数150左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
Holding the small leather wallet under the desk lamp, Chen Hao hesitated for only a second before checking the name on the faded bus pass.
________________________________________________________________________________
________________________________________________________________________________

Paragraph 2:
The next morning outside the school's Lost and Found office, Mei hurried up looking breathless and anxious.
________________________________________________________________________________
________________________________________________________________________________`,
        sentences: [
          {
            id: 's_1',
            en: 'Earlier that week, Mei had dropped off her thick navy winter coat—the one she had worn for two years before a sudden growth spurt left the sleeves too short.',
            zh: '那周早些时候，小梅捐出了自己的厚实藏青色校服冬外套——那件她穿了两年、直到突然蹿个子后袖口显得太短的大衣。',
            highlightWords: ['drop off', 'growth spurt', 'sleeve']
          },
          {
            id: 's_2',
            en: 'The shoulders fit comfortably, and the quilted lining smelled faintly of clean cedar soap.',
            zh: '肩线恰到好处，夹棉内衬还散发着淡淡的雪松香皂清香。',
            highlightWords: ['quilted', 'lining']
          },
          {
            id: 's_3',
            en: 'Gently unfolding the note, Chen Hao saw trembling handwriting in blue ink reminding her never to walk home in sleet again.',
            zh: '轻轻展开纸条，陈浩看见蓝墨水写下的微颤字迹，叮嘱她绝不要再冒着雨夹雪步行回家。',
            highlightWords: ['unfold', 'sleet']
          },
          {
            id: 's_4',
            en: 'Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches, Chen Hao immediately understood that the paper square meant far more than cash.',
            zh: '尽管这 120 元足够支付他自己近两周的食堂热饭，陈浩却立刻明白那张小纸条承载的分量远胜金钱。',
            highlightWords: ['cover', 'mean']
          },
          {
            id: 's_5',
            en: 'Mei pressed the folded paper tightly against her palm, tears of pure relief shining along her eyelashes.',
            zh: '小梅将那张叠好的纸条紧紧贴在掌心，如释重负的泪花在睫毛间闪烁。',
            highlightWords: ['relief', 'eyelash']
          },
          {
            id: 's_6',
            en: 'From one donated coat to a sincere friendship, a simple five-yuan swap had turned two strangers into caring neighbors on campus.',
            zh: '从一件捐赠的棉衣到一份真挚的友谊，一场简单的五元义卖交换让校园里的两位陌生同学成了彼此关照的暖心伙伴。',
            highlightWords: ['sincere', 'caring']
          }
        ],
        vocabNetwork: [
          {
            word: 'symbolic',
            phonetic: '/sɪmˈbɒlɪk/',
            textbookRef: '人教版选修三 Unit 1 P6',
            polysemyAndPos: 'adj. 象征性的，代表性的',
            wordFamily: 'symbol n. 象征 → symbolize v. 象征 → symbolic adj. 象征性的',
            confusable: { pairs: 'symbolic / sympathetic', mnemonic: 'symbolic 象征意义上的（5元象征性收费）；sympathetic 富有同情心的' },
            synonyms: 'token, representative, emblematic',
            antonyms: 'commercial, full-price, literal',
            collocations: 'a symbolic five-yuan fee; symbolic gesture'
          },
          {
            word: 'browse',
            phonetic: '/braʊz/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'v. 随意浏览挑选（衣物/书架/网页）',
            wordFamily: 'browse v. → browser n. 浏览器',
            confusable: { pairs: 'browse / bruise', mnemonic: 'browse 悠闲翻看挑选；bruise 磕碰瘀伤' },
            synonyms: 'look through, scan, inspect',
            antonyms: 'ignore, pass by',
            collocations: 'browse the crowded racks; browse websites'
          },
          {
            word: 'hesitate',
            phonetic: '/ˈhezɪteɪt/',
            textbookRef: '人教版必修三 Unit 5 P53',
            polysemyAndPos: 'v. 犹豫，迟疑，停顿片刻',
            wordFamily: 'hesitate v. → hesitation n. 犹豫 → hesitant adj. 踌躇的',
            confusable: { pairs: 'hesitate / resist', mnemonic: 'hesitate 犹豫拿不定主意；resist 坚决抵抗诱惑' },
            synonyms: 'pause, waver, linger',
            antonyms: 'act decisively, rush',
            collocations: 'hesitate for only a second; without hesitation'
          },
          {
            word: 'breathless',
            phonetic: '/ˈbreθləs/',
            textbookRef: '人教版选修二 Unit 4 P40',
            polysemyAndPos: 'adj. 上气不接下气的，屏息焦急的',
            wordFamily: 'breath n. 呼吸 → breathless adj. 喘不过气的 → breathlessly adv. 屏息地',
            confusable: { pairs: 'breathless / breathtaking', mnemonic: 'breathless 急跑后上气不接下气；breathtaking 景色美得令人屏息惊叹' },
            synonyms: 'panting, out of breath, rushed',
            antonyms: 'composed, calm, unhurried',
            collocations: 'look breathless and anxious; arrive breathless'
          },
          {
            word: 'cherish',
            phonetic: '/ˈtʃerɪʃ/',
            textbookRef: '人教版必修二 Unit 1 P9',
            polysemyAndPos: 'v. 珍视，怀念，用心爱护',
            wordFamily: 'cherish v. → cherished adj. 珍爱的',
            confusable: { pairs: 'cherish / perish', mnemonic: 'cherish 用心呵护珍藏；perish 消逝毁灭' },
            synonyms: 'treasure, hold dear, value',
            antonyms: 'neglect, abandon, discard',
            collocations: 'cherish a keepsake; cherish every act of kindness'
          },
          {
            word: 'grateful',
            phonetic: '/ˈɡreɪtfl/',
            textbookRef: '人教版必修三 Unit 1 P7',
            polysemyAndPos: 'adj. 感激的，心怀谢意的',
            wordFamily: 'gratitude n. 感恩 → grateful adj. 感激的 → gratefully adv. 感激地',
            confusable: { pairs: 'grateful / graceful', mnemonic: 'grateful 心存感恩；graceful 姿态优雅' },
            synonyms: 'thankful, appreciative, touched',
            antonyms: 'ungrateful, indifferent',
            collocations: 'express heartfelt gratitude; gratefully hand over'
          },
          {
            word: 'relief',
            phonetic: '/rɪˈliːf/',
            textbookRef: '人教版必修二 Unit 4 P39',
            polysemyAndPos: 'n. 如释重负，宽慰，安心',
            wordFamily: 'relieve v. 缓解 → relief n. 宽慰 → relieved adj. 放心的',
            confusable: { pairs: 'relief / grief', mnemonic: 'relief 心头重石落地（宽慰）；grief 深切悲痛（哀伤）' },
            synonyms: 'comfort, ease, reassurance',
            antonyms: 'anxiety, panic, distress',
            collocations: 'tears of pure relief; breathe a sigh of relief'
          },
          {
            word: 'sincere',
            phonetic: '/sɪnˈsɪə(r)/',
            textbookRef: '人教版选修四 Unit 3 P28',
            polysemyAndPos: 'adj. 真诚的，发自内心的，笃实的',
            wordFamily: 'sincere adj. → sincerely adv. 真诚地 → sincerity n. 诚挚',
            confusable: { pairs: 'sincere / severe', mnemonic: 'sincere 待人真诚温暖；severe 严厉或恶劣（严冬/重伤）' },
            synonyms: 'genuine, heartfelt, earnest',
            antonyms: 'fake, insincere, hollow',
            collocations: 'a sincere friendship; offer a sincere thank-you'
          }
        ],
        syntaxDissections: [
          {
            id: 'syn_1',
            sentence: 'On Friday afternoon, transfer student Chen Hao, who had arrived from a mountain town two weeks prior without heavy winter gear, browsed the crowded gym racks.',
            zh: '周五下午，两周前刚从山区小镇转学而来、还没备齐厚冬衣的转学生陈浩在拥挤的体育馆衣架间挑选起来。',
            segments: [
              { text: 'On Friday afternoon, transfer student Chen Hao,', role: 'trunk', label: '主句时间状语与人物主语' },
              { text: 'who had arrived from a mountain town two weeks prior without heavy winter gear,', role: 'clause', label: 'who 非限制性定语从句交代“缺冬衣”家境背景' },
              { text: 'browsed the crowded gym racks.', role: 'trunk', label: '主句核心谓语与宾语' }
            ],
            trunkSummary: 'Chen Hao browsed the crowded gym racks.',
            modifierSummary: '定语从句用过去完成时 had arrived 交代两周前的背景，突出 120 元对经济紧张的陈浩而言其实并非小数目。',
            gaokaoGrammarPoint: '非限制性定语从句（过去完成时体现背景前置）',
            miniDrill: {
              prompt: '说明定语从句为何用过去完成时 had arrived。',
              answer: '“从山城转学抵达”发生在“周五逛义卖（browsed）”的过去动作之前，属于“过去的过去”。',
              tip: '叙事中补充人物此前经历时，常用过去完成时拉开时间纵深。'
            }
          },
          {
            id: 'syn_2',
            sentence: 'Gently unfolding the note, Chen Hao saw trembling handwriting in blue ink reminding her never to walk home in sleet again.',
            zh: '轻轻展开纸条，陈浩看见蓝墨水写下的微颤字迹，叮嘱她绝不要再冒着雨夹雪步行回家。',
            segments: [
              { text: 'Gently unfolding the note,', role: 'nonfinite', label: '现在分词短语作动作先后伴随状语' },
              { text: 'Chen Hao saw trembling handwriting in blue ink', role: 'trunk', label: '主句核心视觉动作' },
              { text: 'reminding her never to walk home in sleet again.', role: 'nonfinite', label: '现在分词短语作后置定语修饰 handwriting' }
            ],
            trunkSummary: 'Chen Hao saw trembling handwriting reminding her never to walk home in sleet.',
            modifierSummary: '用字迹（handwriting）作主语拟人“提醒（reminding）”，使外公的叮咛跃然纸上。',
            gaokaoGrammarPoint: '现在分词短语作状语与拟人化后置定语',
            miniDrill: {
              prompt: '区分句中两个 -ing 动词（unfolding 与 reminding）的语法功能。',
              answer: 'unfolding 作句首伴随状语，逻辑主语为 Chen Hao；reminding 作后置定语修饰 handwriting。',
              tip: '注意 never 在不定式中的否定位置：never to do（绝不置于 to 之后）。'
            }
          },
          {
            id: 'syn_3',
            sentence: 'Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches, Chen Hao immediately understood that the paper square meant far more than cash.',
            zh: '尽管这 120 元足够支付他自己近两周的食堂热饭，陈浩却立刻明白那张小纸条承载的分量远胜金钱。',
            segments: [
              { text: 'Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches,', role: 'clause', label: 'Though 引导让步状语从句（含情态动词虚拟估算）' },
              { text: 'Chen Hao immediately understood', role: 'trunk', label: '主句主谓' },
              { text: 'that the paper square meant far more than cash.', role: 'clause', label: 'that 引导宾语从句' }
            ],
            trunkSummary: 'Chen Hao understood that the paper square meant far more than cash.',
            modifierSummary: '通过“两周热饭”的具体价值对比“祖父手迹的无价温情”，深刻塑造人物善良正直品格。',
            gaokaoGrammarPoint: 'Though 让步状语从句 + 人物内心价值抉择刻画',
            miniDrill: {
              prompt: '分析 could have covered 在让步从句中传达的语气。',
              answer: '表达“本足够抵得上……（但主人公根本未考虑据为己有）”，衬托其毫不动摇的归还决心。',
              tip: 'could have done 既可表对过去的推测，也常在叙事中体现“本可以却未选择”的品格张力。'
            }
          }
        ],
        modelEssay: {
          en: `Holding the small leather wallet under the desk lamp, Chen Hao hesitated for only a second before checking the name on the faded bus pass. Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches, he immediately understood that the trembling note from Mei's grandfather meant far more than cash. Careful not to wrinkle the yellow paper, he slipped everything back into the wallet, set his alarm twenty minutes early, and sent a quick message to the student volunteer desk asking them to notify Lin Mei via the campus Lost and Found notice board.

The next morning outside the school's Lost and Found office, Mei hurried up looking breathless and anxious. When Chen Hao stepped forward in her navy coat and handed over the intact wallet, Mei froze in disbelief before unfolding the yellow square inside. Pressing the note tightly against her palm, she looked up with tears of pure relief shining along her eyelashes. "Thank you—I didn't even notice it had slipped into the lining," she whispered warmly, insisting on walking him to the library cafe for warm soy milk. From one donated coat to a sincere friendship, a simple five-yuan swap had turned two strangers into caring neighbors on campus.`,
          zh: `在台灯下握着那只小巧的皮夹，陈浩只迟疑了一秒，便查看起褪色公交卡上的名字。尽管这 120 元足够支付他自己近两周的食堂热饭，他却立刻明白小梅外公那张略显颤抖的字条分量远胜金钱。他小心翼翼地生怕折皱黄纸条，把所有东西原样放回皮夹，把闹钟调早二十分钟，并给学生志愿者服务台发去信息，请他们通过校园失物招领栏通知林梅。

第二天清晨在学校失物招领处外，小梅上气不接下气、神色焦急地赶了过来。当穿着她那件藏青色冬衣的陈浩走上前、将完好无损的皮夹递给她时，小梅先是难以置信地怔住，随后展开了里面的黄色小纸条。她将纸条紧紧贴在掌心，抬起头时睫毛间闪烁着如释重负的泪光。“谢谢你——我甚至没发现它滑进了夹层里，”她温和地轻声说道，执意陪他去图书馆水吧喝杯热豆浆。从一件捐赠棉衣到一份真挚友谊，一场简单的五元义卖交换让校园里的两位陌生同学成了彼此关照的暖心伙伴。`
        },
        writingAnalysis: {
          promptBreakdown: '故事背景：校园冬季义卖上，初来乍到的山城转学生陈浩花五元买下高年级女生小梅捐出的藏青棉衣，回家摸出夹层暗袋里装有 120 元、旧公交卡及“外公提醒别在雨雪天走回家”手写纸条的小皮夹。续写第一段需写“陈浩面对两周伙食费诱惑却毫不犹豫决定物归原主并联系失物招领”；第二段需写“次日清晨失物招领处外小梅急切寻回纸条的感动落泪、两人因这件冬衣建立起校园温情”。',
          continuationLogic: {
            para1Lead: 'Holding the small leather wallet under the desk lamp, Chen Hao hesitated for only a second before checking the name on the faded bus pass.',
            para2Lead: 'The next morning outside the school\'s Lost and Found office, Mei hurried up looking breathless and anxious.',
            conflictArc: '灯光下短暂思索 → 对比自身清贫与纸条亲情分量 → 细心保管并主动联络校失物招领 → 次日清晨穿着冬衣当面归还 → 小梅泪目感谢并请喝热豆浆结为挚友。',
            emotionProgression: '一秒迟疑（hesitated for a second）→ 坚毅果断（immediately understood）→ 急切焦虑（breathless and anxious）→ 震惊释然落泪（in disbelief / tears of pure relief）→ 校园温情流淌（caring neighbors）。',
            thematicResolution: '升华社区/校园互助精神：善意双向奔赴，微小的善举让陌生人成为彼此关照的校园邻里。'
          },
          modelEssay: {
            en: `Holding the small leather wallet under the desk lamp, Chen Hao hesitated for only a second before checking the name on the faded bus pass. Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches, he immediately understood that the trembling note from Mei's grandfather meant far more than cash. Careful not to wrinkle the yellow paper, he slipped everything back into the wallet, set his alarm twenty minutes early, and sent a quick message to the student volunteer desk asking them to notify Lin Mei via the campus Lost and Found notice board.

The next morning outside the school's Lost and Found office, Mei hurried up looking breathless and anxious. When Chen Hao stepped forward in her navy coat and handed over the intact wallet, Mei froze in disbelief before unfolding the yellow square inside. Pressing the note tightly against her palm, she looked up with tears of pure relief shining along her eyelashes. "Thank you—I didn't even notice it had slipped into the lining," she whispered warmly, insisting on walking him to the library cafe for warm soy milk. From one donated coat to a sincere friendship, a simple five-yuan swap had turned two strangers into caring neighbors on campus.`,
            zh: `在台灯下握着那只小巧的皮夹，陈浩只迟疑了一秒，便查看起褪色公交卡上的名字。尽管这 120 元足够支付他自己近两周的食堂热饭，他却立刻明白小梅外公那张略显颤抖的字条分量远胜金钱。他小心翼翼地生怕折皱黄纸条，把所有东西原样放回皮夹，把闹钟调早二十分钟，并给学生志愿者服务台发去信息，请他们通过校园失物招领栏通知林梅。

第二天清晨在学校失物招领处外，小梅上气不接下气、神色焦急地赶了过来。当穿着她那件藏青色冬衣的陈浩走上前、将完好无损的皮夹递给她时，小梅先是难以置信地怔住，随后展开了里面的黄色小纸条。她将纸条紧紧贴在掌心，抬起头时睫毛间闪烁着如释重负的泪光。“谢谢你——我甚至没发现它滑进了夹层里，”她温和地轻声说道，执意陪他去图书馆水吧喝杯热豆浆。从一件捐赠棉衣到一份真挚友谊，一场简单的五元义卖交换让校园里的两位陌生同学成了彼此关照的暖心伙伴。`
          }
        },
        templateFramework: [
          {
            section: '第一段推进骨架：内心价值权衡 → 珍惜护好纸条 → 提前联络失物招领',
            slots: ['Though 120 yuan could have ..., he understood that ...', 'Careful not to ..., he slipped ...', 'He sent a message asking volunteers to notify ...'],
            sampleSentence: 'Though 120 yuan could have covered nearly two weeks of his own hot cafeteria lunches, he immediately understood that the trembling note from Mei\'s grandfather meant far more than cash.'
          },
          {
            section: '第二段推进骨架：次日身穿旧衣归还 → 护住纸条落泪感谢 → 双向温暖升华',
            slots: ['When Chen Hao stepped forward in ... and handed over ..., Mei froze ...', 'Pressing the note against her palm, she looked up with ...', 'From ... to ..., a simple swap had turned strangers into ...'],
            sampleSentence: 'Pressing the note tightly against her palm, she looked up with tears of pure relief shining along her eyelashes.'
          }
        ],
        questionAnalyses: [
          {
            qNo: '续写段落1',
            score: 13,
            typeTag: '心理权衡与果断行动',
            stem: '第一段首句点明“在台灯下迟疑一秒后核对名字”，须写清为何迟疑及如何下定决心联系失主。',
            answer: '用两周食堂热饭衬托转学生现实需要，再以外公字条重逾千金完成品质弧光，并交待次日早起联络失物招领处（精准铺垫第 2 段地点）。',
            evidenceQuote: 'transfer student Chen Hao, who had arrived from a mountain town two weeks prior without heavy winter gear',
            paraphraseMap: '紧扣转学生家境伏笔解释“一秒迟疑”，避免突兀无因。',
            distractors: '避免直接跳过怎么通知小梅就突然在次日碰面，必须交代联络志愿台或公告栏的桥梁动作。',
            analysis: '第一段兼顾人性真实考量与善良抉择，且用提前设闹钟、联系志愿台实现第二段无缝过渡。'
          },
          {
            qNo: '续写段落2',
            score: 12,
            typeTag: '细节回收与温情升华',
            stem: '第二段在失物招领处外展开归还高潮，须重点呼应外公字条与藏青棉衣的善意闭环。',
            answer: '陈浩穿着棉衣归还皮夹 + 小梅急寻后紧握纸条落泪 + 热豆浆回赠善意 + 点题升华校园温情。',
            evidenceQuote: 'To Mei—keep this spare fare folded tight in winter so you never have to walk home in sleet again.',
            paraphraseMap: '用 warm soy milk 呼应“冬日保暖”线索，将善意从单向捐赠转化为双向友谊。',
            distractors: '忌写小梅掏大把现金酬谢，会削弱“纸条情义比钱重”的立意。',
            analysis: '动作神态细腻动人，结尾句紧扣“让陌生人成为校园里彼此关照的暖心伙伴”，立意清正饱满。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 社区与校园互助',
            source: '一件冬衣的传递让校园里的陌生人成了彼此关照的暖心邻里。',
            reference: 'Passing on a winter coat turned strangers on campus into caring neighbors.',
            keyPoints: [
              { label: 'turn strangers into caring neighbors', patterns: ['caring neighbors'] }
            ]
          },
          {
            directionLabel: '汉译英 · 点滴善举传递温暖',
            source: '哪怕最微小的日常善举，也能通过真诚传递温暖周围每一个人。',
            reference: 'Even the smallest everyday acts of kindness can pass on warmth to everyone around us.',
            keyPoints: [
              { label: 'pass on warmth through everyday acts', patterns: ['pass on warmth'] }
            ]
          }
        ]
      }
    ]
  }
];
