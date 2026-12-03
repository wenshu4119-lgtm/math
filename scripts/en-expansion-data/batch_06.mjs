// Hubei New Gaokao Senior High English Written Exam Dataset — Batch 06 (Sets 11 & 12)
// 18 complete passages covering all 9 written exam sections per set

const set11 = {
  paper_year: '2024',
  paper_region: '湖北名校联考模拟卷（三）',
  source_file_name: '2024年湖北名校联考模拟卷（三）英语精编卷.docx',
  passages: [
    // =========================================================================
    // SET 11 - 01: Reading A (rural_revitalization)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_01',
      sectionKey: 'reading_a',
      topicKey: 'rural_revitalization',
      title: 'Autumn Harvest Study Tours for Urban High Schoolers',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

**Autumn Harvest Study Tours: Where Classrooms Meet Countryside**

To help urban high school students reconnect with rural ecology and modern farming, the Hubei Youth Rural Practice Center has launched four one-day Autumn Harvest Study Tours for weekends in October and November. Each tour combines hands-on fieldwork with guided reflection led by certified agricultural instructors.

**Route 1: Terraced Rice & Smart Irrigation (Xianning)**
Students step into golden hillside paddies to harvest late-season rice using traditional sickles before comparing yields with automated drone-assisted plots. An afternoon workshop demonstrates how soil-moisture sensors cut water waste by nearly 30 percent.
• Group size: 25–40 students | Fee: ¥120/student (includes lunch and tool rental)

**Route 2: Lotus Pond Ecology & Drying Craft (Honghu)**
Set beside quiet wetlands, this route traces how farmers cultivate lotus roots while protecting migratory waterbirds. After wading in waterproof boots to gather fresh lotus seedpods, participants learn low-temperature drying techniques from local cooperatives.
• Group size: 20–30 students | Fee: ¥145/student (waterproof gear provided)

**Route 3: Chestnut Orchard & E-Commerce Studio (Luotian)**
Morning sessions focus on pruning chestnut trees and sorting nuts by grade. In the afternoon, students shadow young villagers inside a livestream studio, drafting bilingual product cards that turn mountain specialties into nationwide orders.
• Group size: 15–35 students | Fee: ¥110/student (bring a notebook for copywriting)

**Route 4: Tea-Oil Camellia Heritage Walk (Macheng)**
Participants hike gentle ridges lined with blooming white camellia trees, gather fallen seeds, and observe cold-press oil extraction at a restored wooden mill. A rural planner explains how eco-tourism keeps young families rooted in the valley.
• Group size: 20–35 students | Fee: ¥130/student (includes a 100 ml sample bottle)

**Registration & Notes:**
Schools must submit group rosters at least 7 days ahead at www.hbruralstudy.cn. Individual sign-ups are accepted only for Route 2 on Sundays. Long sleeves and closed-toe shoes are required for all routes; rainy-day schedules shift to indoor greenhouses without extra charge.

21. What do students mainly do in the afternoon on Route 1?
A. Fly agricultural drones over hillside paddies.
B. Learn how moisture sensors conserve irrigation water.
C. Repair traditional harvesting sickles with farmers.
D. Compare rice prices across local markets.

22. Which route accepts individual weekend registrations?
A. Route 1 on Saturdays.
B. Route 2 on Sundays.
C. Route 3 on Saturdays.
D. Route 4 on Sundays.

23. What must every participant bring or wear across all four routes?
A. Waterproof boots and a notebook.
B. A 100 ml sample bottle.
C. Long sleeves and closed-toe shoes.
D. An umbrella for indoor greenhouses.`,
      sentences: [
        {
          id: 's_1',
          en: 'To help urban high school students reconnect with rural ecology and modern farming, the Hubei Youth Rural Practice Center has launched four one-day Autumn Harvest Study Tours.',
          zh: '为帮助城市高中生重新建立与乡村生态及现代农业的联系，湖北青年乡村实践中心推出了四条一日秋收研学路线。',
          highlightWords: ['reconnect', 'ecology', 'launched']
        },
        {
          id: 's_2',
          en: 'An afternoon workshop demonstrates how soil-moisture sensors cut water waste by nearly 30 percent.',
          zh: '下午的工作坊将演示土壤湿度传感器如何将水资源浪费减少近百分之三十。',
          highlightWords: ['demonstrates', 'sensors', 'cut']
        },
        {
          id: 's_3',
          en: 'Set beside quiet wetlands, this route traces how farmers cultivate lotus roots while protecting migratory waterbirds.',
          zh: '该路线位于宁静的湿地旁，探寻农户如何在保护迁徙水鸟的同时培育莲藕。',
          highlightWords: ['cultivate', 'migratory']
        },
        {
          id: 's_4',
          en: 'In the afternoon, students shadow young villagers inside a livestream studio, drafting bilingual product cards that turn mountain specialties into nationwide orders.',
          zh: '下午，学生们将在直播间里跟随返乡青年学习，撰写双语产品介绍卡，把山乡特产变成销往全国的订单。',
          highlightWords: ['shadow', 'specialties', 'nationwide']
        },
        {
          id: 's_5',
          en: 'A rural planner explains how eco-tourism keeps young families rooted in the valley.',
          zh: '一位乡村规划师还将讲解生态旅游如何让年轻家庭留在山谷扎根发展。',
          highlightWords: ['eco-tourism', 'rooted']
        },
        {
          id: 's_6',
          en: 'Long sleeves and closed-toe shoes are required for all routes; rainy-day schedules shift to indoor greenhouses without extra charge.',
          zh: '所有路线均要求穿着长袖衣物和包头鞋；若遇雨天，行程将免费调整至室内温室进行。',
          highlightWords: ['required', 'shift']
        }
      ],
      vocabNetwork: [
        {
          word: 'revitalize',
          phonetic: '/ˌriːˈvaɪtəlaɪz/',
          textbookRef: '人教版选择性必修二 Unit 3 P31',
          polysemyAndPos: 'v. 使恢复生机；振兴（语篇延伸：推动乡村产业与文化焕新）',
          wordFamily: 'revitalization n. 振兴；vital adj. 至关重要的；vitality n. 生命力',
          confusable: { pairs: 'revitalize vs. revise', mnemonic: 'vital(生命)表“重焕生机”，vise(看)表“修订校改”' },
          synonyms: 'rejuvenate, renew, invigorate',
          antonyms: 'decline, stagnate, decay',
          collocations: 'revitalize rural villages / rural revitalization'
        },
        {
          word: 'cultivate',
          phonetic: '/ˈkʌltɪveɪt/',
          textbookRef: '人教版选择性必修一 Unit 5 P50',
          polysemyAndPos: 'v. 耕作，培育（作物）；培养（素养、习惯）',
          wordFamily: 'cultivation n. 耕种，培养；cultivated adj. 有修养的',
          confusable: { pairs: 'cultivate vs. calculate', mnemonic: 'cult(耕作/文化)表“培育”，calcul(小石子)表“计算”' },
          synonyms: 'grow, foster, nurture',
          antonyms: 'neglect, abandon',
          collocations: 'cultivate lotus roots / cultivate green awareness'
        },
        {
          word: 'demonstrate',
          phonetic: '/ˈdemənstreɪt/',
          textbookRef: '人教版选择性必修一 Unit 4 P38',
          polysemyAndPos: 'v. 演示，示范；证明；游行示威',
          wordFamily: 'demonstration n. 演示，证明；demonstrative adj. 直观说明的',
          confusable: { pairs: 'demonstrate vs. decorate', mnemonic: 'monstr(展示)表“示范证明”，decor(美化)表“装饰”' },
          synonyms: 'illustrate, showcase, prove',
          antonyms: 'conceal, obscure',
          collocations: 'demonstrate smart farming / clearly demonstrate'
        },
        {
          word: 'specialty',
          phonetic: '/ˈspeʃəlti/',
          textbookRef: '人教版必修三 Unit 2 P16',
          polysemyAndPos: 'n. 地方特产；专业，专长（英式常作 speciality）',
          wordFamily: 'special adj. 特殊的；specialize v. 专攻；specialist n. 专家',
          confusable: { pairs: 'specialty vs. species', mnemonic: 'specialty 指“特产/专长”，species 指“物种”' },
          synonyms: 'local delicacy, craft, expertise',
          antonyms: 'commonplace, generality',
          collocations: 'mountain specialties / regional farm specialty'
        },
        {
          word: 'automated',
          phonetic: '/ˈɔːtəmeɪtɪd/',
          textbookRef: '人教版选择性必修一 Unit 2 P14',
          polysemyAndPos: 'adj. 自动化的，智能控制的',
          wordFamily: 'automate v. 使自动化；automation n. 自动化；automatic adj. 自动的',
          confusable: { pairs: 'automated vs. autonomous', mnemonic: 'automated 强调“机械/系统自动运转”，autonomous 强调“自主决策自治”' },
          synonyms: 'mechanized, computerized, self-operating',
          antonyms: 'manual, hand-operated',
          collocations: 'automated irrigation / automated sorting'
        },
        {
          word: 'cooperative',
          phonetic: '/kəʊˈɒpərətɪv/',
          textbookRef: '人教版必修三 Unit 5 P56',
          polysemyAndPos: 'n. 合作社（农业/供销组织）；adj. 合作的，配合的',
          wordFamily: 'cooperate v. 合作；cooperation n. 协作',
          confusable: { pairs: 'cooperative vs. corporate', mnemonic: 'co-operate(共同劳作)作“合作社”，corpor(团体)指“公司企业的”' },
          synonyms: 'collective, partnership, collaborative',
          antonyms: 'uncooperative, solitary',
          collocations: 'local farmers’ cooperative / cooperative spirit'
        },
        {
          word: 'extraction',
          phonetic: '/ɪkˈstrækʃn/',
          textbookRef: '人教版选择性必修一 Unit 1 P3',
          polysemyAndPos: 'n. 提取，榨取；出身，血统',
          wordFamily: 'extract v. 提取，摘录 n. 精华液，选段',
          confusable: { pairs: 'extract vs. distract', mnemonic: 'ex(向外)+tract(拉)=提取；dis(分开)+tract(拉)=分心' },
          synonyms: 'pressing, separation, withdrawal',
          antonyms: 'insertion, addition',
          collocations: 'cold-press oil extraction / extract data'
        },
        {
          word: 'roster',
          phonetic: '/ˈrɒstə(r)/',
          textbookRef: '人教版选择性必修三 Unit 4 P41',
          polysemyAndPos: 'n. 花名册，值班/成员名单',
          wordFamily: 'roster v. 把……列入名单',
          confusable: { pairs: 'roster vs. poster', mnemonic: 'r 开头的 roster 是“人员花名册”，p 开头的 poster 是“海报”' },
          synonyms: 'list, register, lineup',
          antonyms: 'omission',
          collocations: 'submit group rosters / class roster'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'In the afternoon, students shadow young villagers inside a livestream studio, drafting bilingual product cards that turn mountain specialties into nationwide orders.',
          zh: '下午，学生们在直播间里跟随返乡青年学习，撰写双语产品介绍卡，将山乡特产转化为全国订单。',
          segments: [
            { text: 'In the afternoon,', role: 'modifier', label: '时间状语' },
            { text: 'students shadow young villagers inside a livestream studio,', role: 'trunk', label: '主干（主谓宾+地点状语）' },
            { text: 'drafting bilingual product cards', role: 'modifier', label: '现在分词短语作伴随状语' },
            { text: 'that turn mountain specialties into nationwide orders.', role: 'clause', label: 'that引导定语从句修饰cards' }
          ],
          trunkSummary: 'students shadow young villagers',
          modifierSummary: '现在分词伴随状语 + that 引导的限制性定语从句',
          gaokaoGrammarPoint: '现在分词作伴随状语（主语 students 主动发出 drafting）与定语从句主谓一致（turn 随先行词 cards 用复数）。',
          miniDrill: {
            prompt: '句中 drafting 为何使用现在分词形式，而非 drafted？',
            answer: '因为主句主语 students 与动词 draft 之间为主动关系，且与 shadow 同时发生。',
            tip: '判断非谓语动词看逻辑主语与动作的主被动及时间关系。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Set beside quiet wetlands, this route traces how farmers cultivate lotus roots while protecting migratory waterbirds.',
          zh: '该路线位于宁静的湿地旁，探寻农户如何在保护迁徙水鸟的同时培育莲藕。',
          segments: [
            { text: 'Set beside quiet wetlands,', role: 'modifier', label: '过去分词短语作地点/背景状语' },
            { text: 'this route traces', role: 'trunk', label: '主干（主谓）' },
            { text: 'how farmers cultivate lotus roots', role: 'clause', label: 'how引导宾语从句' },
            { text: 'while protecting migratory waterbirds.', role: 'modifier', label: 'while + 现在分词时间状语从句省略结构' }
          ],
          trunkSummary: 'this route traces how farmers cultivate lotus roots',
          modifierSummary: '句首过去分词短语作状语 + while doing 状语从句省略结构',
          gaokaoGrammarPoint: 'be set beside 省略 be 动词作状语；连词 while 后省略相同主语 farmers 和助动词 are。',
          miniDrill: {
            prompt: '将句首 Set beside quiet wetlands 还原为完整定语或状语逻辑。',
            answer: 'Because it is set beside quiet wetlands (被动定位描述作状语)。',
            tip: 'be set in/beside 表示“坐落于，以……为背景”，作非谓语时常保留过去分词 set。'
          }
        }
      ],
      questions: [
        {
          qNo: '21',
          score: 2.5,
          typeTag: '细节理解题',
          stem: 'What do students mainly do in the afternoon on Route 1?',
          options: [
            'A. Fly agricultural drones over hillside paddies.',
            'B. Learn how moisture sensors conserve irrigation water.',
            'C. Repair traditional harvesting sickles with farmers.',
            'D. Compare rice prices across local markets.'
          ],
          answer: 'B',
          evidenceQuote: 'An afternoon workshop demonstrates how soil-moisture sensors cut water waste by nearly 30 percent.',
          paraphraseMap: 'cut water waste → conserve irrigation water',
          distractors: 'A 项为上午对比无人机地块而非亲自操控飞行；C、D 项原文未提及修镰刀与比对米价。',
          analysis: '根据 Route 1 第二句“An afternoon workshop demonstrates how soil-moisture sensors cut water waste by nearly 30 percent.”可知，下午工作坊展示土壤湿度传感器如何减少近30%的水资源浪费，对应 B 项“了解湿度传感器如何节约灌溉用水”。'
        },
        {
          qNo: '22',
          score: 2.5,
          typeTag: '细节定位题',
          stem: 'Which route accepts individual weekend registrations?',
          options: [
            'A. Route 1 on Saturdays.',
            'B. Route 2 on Sundays.',
            'C. Route 3 on Saturdays.',
            'D. Route 4 on Sundays.'
          ],
          answer: 'B',
          evidenceQuote: 'Individual sign-ups are accepted only for Route 2 on Sundays.',
          paraphraseMap: 'Individual sign-ups → individual weekend registrations',
          distractors: 'A、C、D 项均属于仅限团体报名或日期错配的干扰项。',
          analysis: '末段 Registration & Notes 明确指出“Individual sign-ups are accepted only for Route 2 on Sundays.”，只有周日的路线二接受个人报名，故选 B。'
        },
        {
          qNo: '23',
          score: 2.5,
          typeTag: '综合细节题',
          stem: 'What must every participant bring or wear across all four routes?',
          options: [
            'A. Waterproof boots and a notebook.',
            'B. A 100 ml sample bottle.',
            'C. Long sleeves and closed-toe shoes.',
            'D. An umbrella for indoor greenhouses.'
          ],
          answer: 'C',
          evidenceQuote: 'Long sleeves and closed-toe shoes are required for all routes',
          paraphraseMap: 'required for all routes → across all four routes',
          distractors: 'A 项防水靴由 Route 2 提供、笔记本仅 Route 3 要求；B 项是 Route 4 赠送的小样；D 项无中生有。',
          analysis: '文章最后一句明确说明所有路线都要求穿长袖和包头鞋（Long sleeves and closed-toe shoes are required for all routes），因此选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 乡村振兴实践',
          source: '越来越多的青年把智慧农业与乡土待客之道结合起来，为古村落注入崭新活力。',
          reference: 'More and more young people combine smart agriculture with hometown hospitality, injecting fresh vitality into ancient villages.',
          keyPoints: [
            { label: 'inject fresh vitality into', patterns: ['inject', 'vitality'] },
            { label: 'combine...with...', patterns: ['combine'] }
          ]
        },
        {
          directionLabel: '汉译英 · 生态研学意义',
          source: '此次秋收研学帮助城市学生理解农民如何把绿水青山转化为持久财富。',
          reference: 'This autumn harvest study tour helps urban students understand how farmers turn green mountains into lasting wealth.',
          keyPoints: [
            { label: 'turn green mountains into lasting wealth', patterns: ['green mountains', 'lasting wealth'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 02: Reading B (psychology_mindset)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_02',
      sectionKey: 'reading_b',
      topicKey: 'psychology_mindset',
      title: 'Overcoming Fear of Public Speaking Through Radio Drama',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

Whenever our English teacher asked for volunteers to read aloud, I shrank into my chair until my chin nearly touched my desk. Facing thirty pairs of expectant eyes made my throat tighten and my sentences tumble out half-swallowed. So when my friend Lin Tao dragged me to the school broadcasting room for radio-drama auditions, I expected to flee within five minutes.

Instead, the dark sound booth offered unexpected shelter. No audience sat staring at my trembling hands—only a foam-covered microphone, a script stand, and a red "On Air" lamp. Our club advisor, Ms. Zhou, handed me the lines of an elderly lighthouse keeper. "Don't worry about looking confident," she said quietly. "Let the listener hear the salt wind in your voice."

Without eyes judging my posture, I stopped guarding my image and began paying attention to breath and pause. When my character warned a fishing boat of approaching fog, I leaned slightly closer to the mic and slowed each syllable. Through the headphones, my own voice sounded steadier than I had ever imagined. Over the next two months, we recorded weekly ten-minute mysteries that aired during lunchtime breaks across campus.

The turning point arrived in December, when the school organized a live winter literature night. Our troupe was invited to perform a live radio play on the auditorium stage—complete with live sound effects using coconut shells and tin sheets—facing four hundred students. Minutes before the curtain rose, old panic rushed back into my chest. I stared at the packed rows until Lin Tao tapped my script. "Close your eyes for three seconds," he whispered. "Imagine the red light is right in front of you."

I took a slow breath, pictured the quiet booth, and spoke my opening line into the stage mic. To my surprise, the steadiness I had practiced in the dark returned on command. When applause swept the hall afterward, I realized confidence had never been about silencing fear completely; it was about finding an anchor steady enough to speak through it.

24. Why did the author feel relieved inside the sound booth at first?
A. The script was shorter than classroom passages.
B. There was no audience watching his body language.
C. His friend Lin Tao read the hardest lines for him.
D. The red lamp signaled that recording had stopped.

25. What did Ms. Zhou encourage the author to focus on during auditions?
A. Maintaining formal stage posture.
B. Memorizing the entire script quickly.
C. Conveying atmosphere and emotion through voice.
D. Imitating famous radio broadcasters.

26. How did the author overcome stage fright at the winter literature night?
A. By shifting to sound-effect props backstage.
B. By recalling the calm feeling of the recording booth.
C. By asking the audience to close their eyes.
D. By reading twice as fast to finish early.

27. What lesson did the author learn from the experience?
A. True confidence means speaking steadily despite fear.
B. Radio drama requires better equipment than stage plays.
C. Fear disappears once people earn loud applause.
D. Public speaking depends mostly on natural talent.`,
      sentences: [
        {
          id: 's_1',
          en: 'Facing thirty pairs of expectant eyes made my throat tighten and my sentences tumble out half-swallowed.',
          zh: '面对三十双充满期待的眼睛，我的喉咙发紧，句子还没说清就含糊地滚出了嘴边。',
          highlightWords: ['expectant', 'tighten', 'tumble']
        },
        {
          id: 's_2',
          en: 'Without eyes judging my posture, I stopped guarding my image and began paying attention to breath and pause.',
          zh: '没有了审视我仪态的目光，我不再刻意绷着形象，开始专注于呼吸与停顿。',
          highlightWords: ['posture', 'guarding', 'pause']
        },
        {
          id: 's_3',
          en: 'Through the headphones, my own voice sounded steadier than I had ever imagined.',
          zh: '透过耳机传来的声音，比我以往任何时候想象的都要沉稳。',
          highlightWords: ['steadier', 'imagined']
        },
        {
          id: 's_4',
          en: 'Our troupe was invited to perform a live radio play on the auditorium stage—complete with live sound effects using coconut shells and tin sheets—facing four hundred students.',
          zh: '我们剧社受邀在礼堂舞台上现场演绎广播剧——用椰壳和铁皮现场模拟音效——台下坐着四百名同学。',
          highlightWords: ['auditorium', 'effects']
        },
        {
          id: 's_5',
          en: 'To my surprise, the steadiness I had practiced in the dark returned on command.',
          zh: '令我惊讶的是，我在暗室里反复练习出的那份沉稳应声而至。',
          highlightWords: ['steadiness', 'command']
        },
        {
          id: 's_6',
          en: 'When applause swept the hall afterward, I realized confidence had never been about silencing fear completely; it was about finding an anchor steady enough to speak through it.',
          zh: '当掌声随后席卷礼堂时，我领悟到自信从来不是彻底消除恐惧，而是找到一个足够稳固的锚点，带着敬畏继续发声。',
          highlightWords: ['anchor', 'silencing']
        }
      ],
      vocabNetwork: [
        {
          word: 'expectant',
          phonetic: '/ɪkˈspektənt/',
          textbookRef: '人教版必修一 Unit 1 P15',
          polysemyAndPos: 'adj. 期待的，怀有希望的',
          wordFamily: 'expect v. 期待；expectation n. 期望；unexpected adj. 出乎意料的',
          confusable: { pairs: 'expectant vs. suspect', mnemonic: 'ex(向外)+pect(看)=翘首期待；sus(在下面)+pect(看)=暗中怀疑' },
          synonyms: 'eager, hopeful, anticipatory',
          antonyms: 'indifferent, apathetic',
          collocations: 'expectant eyes / expectant silence'
        },
        {
          word: 'posture',
          phonetic: '/ˈpɒstʃə(r)/',
          textbookRef: '人教版选择性必修一 Unit 4 P39',
          polysemyAndPos: 'n. 姿势，仪态；立场态度',
          wordFamily: 'postural adj. 姿势的；pose v. 摆姿势 n. 姿态',
          confusable: { pairs: 'posture vs. pasture', mnemonic: 'o 站姿 posture（姿势），a 草地 pasture（牧场）' },
          synonyms: 'stance, bearing, attitude',
          antonyms: 'slouch',
          collocations: 'judge one’s posture / upright posture'
        },
        {
          word: 'syllable',
          phonetic: '/ˈsɪləbl/',
          textbookRef: '人教版必修一 Welcome Unit P6',
          polysemyAndPos: 'n. 音节，字音片段',
          wordFamily: 'syllabic adj. 音节的；monosyllabic adj. 单音节的',
          confusable: { pairs: 'syllable vs. syllabus', mnemonic: 'syllable 是语音“音节”，syllabus 是课程“教学大纲”' },
          synonyms: 'sound unit, articulation',
          antonyms: 'whole discourse',
          collocations: 'slow each syllable / stressed syllable'
        },
        {
          word: 'steadiness',
          phonetic: '/ˈstedinəs/',
          textbookRef: '人教版选择性必修二 Unit 1 P4',
          polysemyAndPos: 'n. 稳固，沉着，镇定',
          wordFamily: 'steady adj. 稳定的 v. 稳住；steadily adv. 稳步地',
          confusable: { pairs: 'steady vs. sturdy', mnemonic: 'steady 侧重情绪/速度“平稳不晃”，sturdy 侧重体格/物体“结实耐用”' },
          synonyms: 'composure, stability, firmness',
          antonyms: 'shakiness, panic',
          collocations: 'regain steadiness / vocal steadiness'
        },
        {
          word: 'troupe',
          phonetic: '/truːp/',
          textbookRef: '人教版选择性必修三 Unit 3 P28',
          polysemyAndPos: 'n. 剧团，演出班子',
          wordFamily: 'trouper n. 剧团老练演员',
          confusable: { pairs: 'troupe vs. troop', mnemonic: 'troupe 带 e（演艺娱乐）指“剧团”，troop 指“军队/一群人”' },
          synonyms: 'company, ensemble, cast',
          antonyms: 'soloist',
          collocations: 'drama troupe / touring troupe'
        },
        {
          word: 'anchor',
          phonetic: '/ˈæŋkə(r)/',
          textbookRef: '人教版选择性必修四 Unit 3 P27',
          polysemyAndPos: 'n. 锚；精神支柱；v. 抛锚；使稳固',
          wordFamily: 'anchorage n. 停泊处；精神依托',
          confusable: { pairs: 'anchor vs. author', mnemonic: 'anchor(铁锚/稳固依托)，author(作者)' },
          synonyms: 'mainstay, support, grounding',
          antonyms: 'drift, instability',
          collocations: 'find an emotional anchor / drop anchor'
        },
        {
          word: 'flee',
          phonetic: '/fliː/',
          textbookRef: '人教版选择性必修一 Unit 1 P2',
          polysemyAndPos: 'v. 逃离，迅速离开（过去式/分词 fled）',
          wordFamily: 'flight n. 逃跑；飞行',
          confusable: { pairs: 'flee vs. fly', mnemonic: 'flee-fled-fled 表“逃离”，fly-flew-flown 表“飞翔”' },
          synonyms: 'escape, bolt, retreat',
          antonyms: 'confront, stay',
          collocations: 'flee the scene / flee in panic'
        },
        {
          word: 'panic',
          phonetic: '/ˈpænɪk/',
          textbookRef: '人教版必修二 Unit 5 P54',
          polysemyAndPos: 'n. 惊慌，恐慌；v. 使惊慌（过去式 panicked）',
          wordFamily: 'panicky adj. 惊慌失措的',
          confusable: { pairs: 'panic vs. picnic', mnemonic: 'panic 是“恐慌”，picnic 是“野餐”' },
          synonyms: 'alarm, terror, dread',
          antonyms: 'calmness, serenity',
          collocations: 'in panic / fight back panic'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'When applause swept the hall afterward, I realized confidence had never been about silencing fear completely; it was about finding an anchor steady enough to speak through it.',
          zh: '当掌声随后席卷礼堂时，我意识到自信从来不是彻底消除恐惧，而是找到一个足够稳固的锚点，带着恐惧坚持发声。',
          segments: [
            { text: 'When applause swept the hall afterward,', role: 'clause', label: '时间状语从句' },
            { text: 'I realized', role: 'trunk', label: '主干（主谓）' },
            { text: 'confidence had never been about silencing fear completely;', role: 'clause', label: '宾语从句第一分句' },
            { text: 'it was about finding an anchor steady enough to speak through it.', role: 'clause', label: '并列宾语从句含后置定语' }
          ],
          trunkSummary: 'I realized (that) confidence was about finding an anchor',
          modifierSummary: '时间状语从句 + 过去完成时对比 + adj.+enough to do 后置定语',
          gaokaoGrammarPoint: 'had never been 与 was 形成认知对比；steady enough to speak through it 作后置定语修饰 anchor。',
          miniDrill: {
            prompt: '句末的第二个 it 指代什么？',
            answer: '指代前文提到的 fear（恐惧）。',
            tip: '英语长句中的代词需回溯就近名词并结合语意逻辑确认。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Facing thirty pairs of expectant eyes made my throat tighten and my sentences tumble out half-swallowed.',
          zh: '面对三十双满怀期待的眼睛，我的喉咙发紧，话语几乎是半吞半吐地滚出口中。',
          segments: [
            { text: 'Facing thirty pairs of expectant eyes', role: 'trunk', label: '动名词短语作主语' },
            { text: 'made', role: 'trunk', label: '使役谓语动词' },
            { text: 'my throat tighten and my sentences tumble out half-swallowed.', role: 'modifier', label: '复合宾语（省略to的不定式并列+形容词补语）' }
          ],
          trunkSummary: 'Facing... made my throat tighten and my sentences tumble out',
          modifierSummary: 'make sb/sth do 并列宾补结构 + 过去分词 half-swallowed 作伴随状态补语',
          gaokaoGrammarPoint: '动名词短语作主语谓语用单数；make + 宾语 + 省 to 不定式作宾补。',
          miniDrill: {
            prompt: '为何 tighten 和 tumble 前都不带不定式符号 to？',
            answer: '因为使役动词 make 在主动语态中接省略 to 的不定式作宾语补足语。',
            tip: '若变为被动语态，则需还原 to（be made to do）。'
          }
        }
      ],
      questions: [
        {
          qNo: '24',
          score: 2.5,
          typeTag: '细节因果题',
          stem: 'Why did the author feel relieved inside the sound booth at first?',
          options: [
            'A. The script was shorter than classroom passages.',
            'B. There was no audience watching his body language.',
            'C. His friend Lin Tao read the hardest lines for him.',
            'D. The red lamp signaled that recording had stopped.'
          ],
          answer: 'B',
          evidenceQuote: 'No audience sat staring at my trembling hands... Without eyes judging my posture, I stopped guarding my image',
          paraphraseMap: 'no audience staring / without eyes judging my posture → no audience watching his body language',
          distractors: 'A 原文未比较文本长短；C 朋友未替他念台词；D 红灯为“On Air”正在播音而非停止。',
          analysis: '由第二、三段可知，录音室里没有观众盯着他颤抖的双手或审视仪态，使他得以放下形象包袱，故 B 正确。'
        },
        {
          qNo: '25',
          score: 2.5,
          typeTag: '细节理解题',
          stem: 'What did Ms. Zhou encourage the author to focus on during auditions?',
          options: [
            'A. Maintaining formal stage posture.',
            'B. Memorizing the entire script quickly.',
            'C. Conveying atmosphere and emotion through voice.',
            'D. Imitating famous radio broadcasters.'
          ],
          answer: 'C',
          evidenceQuote: '"Don\'t worry about looking confident," she said quietly. "Let the listener hear the salt wind in your voice."',
          paraphraseMap: 'hear the salt wind in your voice → conveying atmosphere and emotion through voice',
          distractors: 'A 与周老师说的“别担心看起来自信”相反；B、D 原文无依据。',
          analysis: '周老师让作者不要顾虑外在自信姿态，而是“让听众在声音里听出咸湿的海风”，即用声音传递画面感与情感氛围，选 C。'
        },
        {
          qNo: '26',
          score: 2.5,
          typeTag: '推理细节题',
          stem: 'How did the author overcome stage fright at the winter literature night?',
          options: [
            'A. By shifting to sound-effect props backstage.',
            'B. By recalling the calm feeling of the recording booth.',
            'C. By asking the audience to close their eyes.',
            'D. By reading twice as fast to finish early.'
          ],
          answer: 'B',
          evidenceQuote: 'I took a slow breath, pictured the quiet booth, and spoke my opening line into the stage mic.',
          paraphraseMap: 'pictured the quiet booth → recalling the calm feeling of the recording booth',
          distractors: 'A 作者仍是台上配音演员；C 是林涛让作者自己闭眼三秒而非让观众闭眼；D 原文为慢呼吸而非加速朗读。',
          analysis: '面对四百名观众紧张时，林涛提示他闭眼三秒想象提示红灯，作者随即想象安静的录音室并说出开场台词，选 B。'
        },
        {
          qNo: '27',
          score: 2.5,
          typeTag: '主旨升华题',
          stem: 'What lesson did the author learn from the experience?',
          options: [
            'A. True confidence means speaking steadily despite fear.',
            'B. Radio drama requires better equipment than stage plays.',
            'C. Fear disappears once people earn loud applause.',
            'D. Public speaking depends mostly on natural talent.'
          ],
          answer: 'A',
          evidenceQuote: 'confidence had never been about silencing fear completely; it was about finding an anchor steady enough to speak through it.',
          paraphraseMap: 'not silencing fear completely, speak through it → speaking steadily despite fear',
          distractors: 'B 偏离主题；C 与原文“never been about silencing fear”相悖；D 原文强调练习与心理锚点而非天赋。',
          analysis: '尾句明确点明作者的成长感悟：自信并非彻底消除恐惧，而是找到稳定的精神锚点、带着紧张依然从容发声，故选 A。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 心理调节与成长',
          source: '当紧张来袭时，停顿、深呼吸并重拾内心清醒，有助于我们冷静应对。',
          reference: 'When anxiety strikes, pausing, breathing, and regaining inner clarity help us respond calmly.',
          keyPoints: [
            { label: 'regain inner clarity', patterns: ['inner clarity'] },
            { label: 'respond calmly', patterns: ['calmly'] }
          ]
        },
        {
          directionLabel: '汉译英 · 成长型思维',
          source: '我终于明白，走出舒适区尝试挑战能增强我们的自我信心。',
          reference: 'I finally realized that stepping out of one’s comfort zone to try challenges can boost our self-confidence.',
          keyPoints: [
            { label: 'step out of one’s comfort zone', patterns: ['comfort zone'] },
            { label: 'boost self-confidence', patterns: ['boost'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 03: Reading C (wildlife_biodiversity)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_03',
      sectionKey: 'reading_c',
      topicKey: 'wildlife_biodiversity',
      title: 'Acoustic Forest Sensors Detecting Illegal Logging & Rare Gibbons',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

Deep inside misty mountain canopies across southwestern China and Southeast Asia, palm-sized solar boxes strapped to tall tree trunks are quietly listening to the forest. Unlike camera traps, which capture animals only when they pass directly in front of a lens, these acoustic sensors record soundscapes across roughly two square kilometers of dense vegetation—day and night, rain or shine.

Originally deployed to combat illegal logging, the network relies on lightweight edge-computing chips built directly into each unit. Instead of streaming gigabytes of raw audio over weak mountain networks, the device converts sound waves into visual frequency patterns and runs an onboard classifier. When the chip recognizes the sharp, metallic buzz of a chainsaw—distinct from thunder, heavy wind, or cicada choruses—it sends a tiny satellite alert carrying GPS coordinates to forest rangers within minutes.

Yet conservation biologists soon discovered an equally valuable bonus: the same microphones were eavesdropping on some of the planet's rarest primates. Critically endangered skywalker hoolock gibbons and Hainan gibbons spend most of their lives high in the canopy, making ground surveys exhausting and unreliable. However, gibbon pairs announce their territory every dawn with duet calls that travel more than a kilometer through mountain valleys.

By training acoustic models on archived recordings, researchers can now distinguish individual gibbon family groups from their subtle vocal signatures, track whether young offspring have started joining morning songs, and map how noise from nearby roads affects habitat use. "Sound gives us a non-invasive window into canopy life," notes bioacoustics lead Dr. Chen Ming. "We can monitor fragile populations without disturbing a single branch."

Challenges remain. Heavy monsoon rains can blur distant calls, and solar panels struggle beneath thick evergreen crowns, forcing engineers to develop ultra-low-power sleep modes. Still, as hardware costs drop below that of a smartphone, listening networks are turning silent forests into readable, real-time conservation maps.

28. What advantage do acoustic sensors have over traditional camera traps?
A. They produce sharper night photographs of primates.
B. They cover a much wider area regardless of sightlines.
C. They run completely without solar power or batteries.
D. They require rangers to visit every tree weekly.

29. How do the sensors avoid overwhelming weak mountain communication networks?
A. By analyzing sounds locally and sending only brief alerts.
B. By uploading audio files solely during dry seasons.
C. By compressing video clips into short text messages.
D. By turning off microphones whenever wind blows.

30. Why are acoustic sensors especially helpful for studying rare gibbons?
A. Gibbons often approach bright camera flashes at dawn.
B. Gibbons make distinct morning calls high in dense trees.
C. Gibbons migrate across open grasslands every winter.
D. Gibbons only vocalize near loud highway traffic.

31. What can be inferred about the future of forest acoustic networks?
A. Monsoon seasons will soon make them unusable.
B. They will replace all human forest rangers entirely.
C. Declining costs will make wider deployment practical.
D. Bioacoustics researchers will stop recording ground animals.`,
      sentences: [
        {
          id: 's_1',
          en: 'Unlike camera traps, which capture animals only when they pass directly in front of a lens, these acoustic sensors record soundscapes across roughly two square kilometers of dense vegetation.',
          zh: '红外相机陷阱只有在动物直接经过镜头前时才能拍到画面，而这些声学传感器则能记录约两平方公里茂密植被范围内的声景。',
          highlightWords: ['acoustic', 'soundscapes', 'vegetation']
        },
        {
          id: 's_2',
          en: 'Instead of streaming gigabytes of raw audio over weak mountain networks, the device converts sound waves into visual frequency patterns and runs an onboard classifier.',
          zh: '该设备无需通过微弱的山区网络传输数千兆字节的原始音频，而是将声波转化为可视化频率图谱，并在机载芯片上运行分类程序。',
          highlightWords: ['raw', 'frequency', 'classifier']
        },
        {
          id: 's_3',
          en: 'Critically endangered skywalker hoolock gibbons and Hainan gibbons spend most of their lives high in the canopy, making ground surveys exhausting and unreliable.',
          zh: '极度濒危的天行长臂猿与海南长臂猿一生大部分时间都生活在高耸的树冠层中，这使得地面人工调查既费力又难以保证准确。',
          highlightWords: ['endangered', 'canopy', 'unreliable']
        },
        {
          id: 's_4',
          en: 'By training acoustic models on archived recordings, researchers can now distinguish individual gibbon family groups from their subtle vocal signatures.',
          zh: '通过用历史存档录音训练声学模型，研究人员如今能够凭借细微的声纹特征区分不同的长臂猿家庭群体。',
          highlightWords: ['archived', 'distinguish', 'signatures']
        },
        {
          id: 's_5',
          en: 'Heavy monsoon rains can blur distant calls, and solar panels struggle beneath thick evergreen crowns, forcing engineers to develop ultra-low-power sleep modes.',
          zh: '强季风雨会模糊远处的鸣叫声，太阳能板在浓密的常绿树冠下也难以充分采光，这促使工程师研发超低功耗休眠模式。',
          highlightWords: ['blur', 'crowns', 'ultra-low-power']
        },
        {
          id: 's_6',
          en: 'Still, as hardware costs drop below that of a smartphone, listening networks are turning silent forests into readable, real-time conservation maps.',
          zh: '尽管如此，随着硬件成本降至低于一部智能手机的价格，声学监听网络正将寂静森林化作可读的实时生态保护图谱。',
          highlightWords: ['hardware', 'real-time', 'conservation']
        }
      ],
      vocabNetwork: [
        {
          word: 'acoustic',
          phonetic: '/əˈkuːstɪk/',
          textbookRef: '人教版选择性必修四 Unit 2 P16',
          polysemyAndPos: 'adj. 声音的，声学的；原声的',
          wordFamily: 'acoustics n. 声学，音响效果；bioacoustics n. 生物声学',
          confusable: { pairs: 'acoustic vs. visual', mnemonic: 'acoustic 关联声音听觉，visual 关联图像视觉' },
          synonyms: 'auditory, sonic, sound-based',
          antonyms: 'silent, mute',
          collocations: 'acoustic sensors / acoustic signatures'
        },
        {
          word: 'deploy',
          phonetic: '/dɪˈplɔɪ/',
          textbookRef: '人教版选择性必修二 Unit 5 P53',
          polysemyAndPos: 'v. 部署，布设（设备/力量）；有效调动',
          wordFamily: 'deployment n. 部署，配置',
          confusable: { pairs: 'deploy vs. employ', mnemonic: 'deploy 指战略/设备“布设部署”，employ 指“雇用/使用”' },
          synonyms: 'install, position, station',
          antonyms: 'withdraw, remove',
          collocations: 'deploy sensors / deploy conservation tools'
        },
        {
          word: 'canopy',
          phonetic: '/ˈkænəpi/',
          textbookRef: '人教版选择性必修三 Unit 3 P29',
          polysemyAndPos: 'n. 树冠层；遮篷，天篷',
          wordFamily: 'canopied adj. 有顶篷覆盖的',
          confusable: { pairs: 'canopy vs. canyon', mnemonic: 'canopy 是高处的“树冠天篷”，canyon 是深处的“峡谷”' },
          synonyms: 'treetop layer, foliage cover',
          antonyms: 'forest floor, understory',
          collocations: 'rainforest canopy / high in the canopy'
        },
        {
          word: 'distinguish',
          phonetic: '/dɪˈstɪŋɡwɪʃ/',
          textbookRef: '人教版必修三 Unit 1 P8',
          polysemyAndPos: 'v. 区分，辨别；使出众',
          wordFamily: 'distinguished adj. 杰出的；distinguishable adj. 可辨别的',
          confusable: { pairs: 'distinguish vs. extinguish', mnemonic: 'dis(分开)+tingu=辨别区分；ex(出)+tingu=扑灭熄灭' },
          synonyms: 'tell apart, differentiate, identify',
          antonyms: 'confuse, blur',
          collocations: 'distinguish A from B / vocal signatures'
        },
        {
          word: 'non-invasive',
          phonetic: '/ˌnɒn ɪnˈveɪsɪv/',
          textbookRef: '人教版选择性必修二 Unit 2 P18',
          polysemyAndPos: 'adj. 非侵入性的，无干扰的',
          wordFamily: 'invade v. 侵入；invasion n. 入侵；invasive adj. 侵入性的',
          confusable: { pairs: 'invasive vs. evasive', mnemonic: 'in(进入)=侵入的；e(出)=逃避推诿的' },
          synonyms: 'gentle, unobtrusive, harmless',
          antonyms: 'intrusive, disruptive',
          collocations: 'non-invasive monitoring / non-invasive window'
        },
        {
          word: 'fragile',
          phonetic: '/ˈfrædʒaɪl/',
          textbookRef: '人教版选择性必修三 Unit 3 P32',
          polysemyAndPos: 'adj. 脆弱的，易遭破坏的；易碎的',
          wordFamily: 'fragility n. 脆弱性',
          confusable: { pairs: 'fragile vs. agile', mnemonic: 'frag(碎)+ile=脆弱易碎；ag(动)+ile=敏捷灵活' },
          synonyms: 'vulnerable, delicate, precarious',
          antonyms: 'resilient, robust',
          collocations: 'fragile populations / fragile ecosystem'
        },
        {
          word: 'archive',
          phonetic: '/ˈɑːkaɪv/',
          textbookRef: '人教版选择性必修四 Unit 4 P40',
          polysemyAndPos: 'v. 将……存档归档；n. 档案馆，档案库',
          wordFamily: 'archived adj. 归档保存的；archivist n. 档案管理员',
          confusable: { pairs: 'archive vs. achieve', mnemonic: 'arch(古老文件)=存档，achieve=取得成就' },
          synonyms: 'record, catalog, preserve',
          antonyms: 'discard, erase',
          collocations: 'archived recordings / digital archive'
        },
        {
          word: 'territory',
          phonetic: '/ˈterətri/',
          textbookRef: '人教版必修二 Unit 2 P16',
          polysemyAndPos: 'n. 领地，栖息地盘；领域',
          wordFamily: 'territorial adj. 领土的，地盘性的',
          confusable: { pairs: 'territory vs. terror', mnemonic: 'terr(土地)=领土领地；terr(惊恐)=恐怖' },
          synonyms: 'domain, range, habitat',
          antonyms: 'borderlessness',
          collocations: 'announce their territory / native territory'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Unlike camera traps, which capture animals only when they pass directly in front of a lens, these acoustic sensors record soundscapes across roughly two square kilometers of dense vegetation.',
          zh: '红外相机只有在动物直接从镜头前经过时才能捕捉影像，而声学传感器则能记录约两平方公里茂密林区的声景。',
          segments: [
            { text: 'Unlike camera traps,', role: 'modifier', label: '介词短语作对比状语' },
            { text: 'which capture animals only when they pass directly in front of a lens,', role: 'clause', label: '非限制性定语从句修饰traps' },
            { text: 'these acoustic sensors record soundscapes', role: 'trunk', label: '主干（主谓宾）' },
            { text: 'across roughly two square kilometers of dense vegetation.', role: 'modifier', label: '空间范围介词短语' }
          ],
          trunkSummary: 'these acoustic sensors record soundscapes',
          modifierSummary: 'Unlike 对比状语 + which 引导非限制性定语从句嵌套 when 状语从句',
          gaokaoGrammarPoint: 'which 引导非限制性定语从句隔开主语与前导对比介词宾语 camera traps。',
          miniDrill: {
            prompt: '从句中的代词 they 指代前文的哪个名词？',
            answer: 'animals（动物）。',
            tip: '定语从句内的复数代词优先在从句内部寻找复数先行/宾语名词。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Critically endangered skywalker hoolock gibbons and Hainan gibbons spend most of their lives high in the canopy, making ground surveys exhausting and unreliable.',
          zh: '极度濒危的天行长臂猿和海南长臂猿一生大部分时间都在高树冠层活动，令地面调查既费力又不够可靠。',
          segments: [
            { text: 'Critically endangered skywalker hoolock gibbons and Hainan gibbons', role: 'trunk', label: '并列主语' },
            { text: 'spend most of their lives high in the canopy,', role: 'trunk', label: '谓语+宾语+地点状语' },
            { text: 'making ground surveys exhausting and unreliable.', role: 'modifier', label: '现在分词短语作自然结果状语（含宾补）' }
          ],
          trunkSummary: 'gibbons spend most of their lives high in the canopy',
          modifierSummary: '逗号后 making... 作结果状语，且 exhausting and unreliable 作宾补',
          gaokaoGrammarPoint: '现在分词作结果状语（表示前句自然导致的结果），区分不定式 only to do（表意外结果）。',
          miniDrill: {
            prompt: '为何此处用 exhausting 而不是 exhausted 形容 ground surveys？',
            answer: '因为 ground surveys（地面调查）是“令人精疲力竭的”，故用 -ing 形式作宾补。',
            tip: '修饰事物的性质特征多用 -ing 形容词。'
          }
        }
      ],
      questions: [
        {
          qNo: '28',
          score: 2.5,
          typeTag: '细节对比题',
          stem: 'What advantage do acoustic sensors have over traditional camera traps?',
          options: [
            'A. They produce sharper night photographs of primates.',
            'B. They cover a much wider area regardless of sightlines.',
            'C. They run completely without solar power or batteries.',
            'D. They require rangers to visit every tree weekly.'
          ],
          answer: 'B',
          evidenceQuote: 'Unlike camera traps, which capture animals only when they pass directly in front of a lens, these acoustic sensors record soundscapes across roughly two square kilometers of dense vegetation',
          paraphraseMap: 'pass directly in front of a lens vs. two square kilometers → wider area regardless of sightlines',
          distractors: 'A 声学设备不拍照；C 文首即提及 solar boxes；D 依赖卫星远程告警无需每周逐树巡检。',
          analysis: '第一段通过对比说明相机只能在动物经过镜头正前方时拍摄，而声学传感器可覆盖约两平方公里的茂密林区，不受视线遮挡限制，选 B。'
        },
        {
          qNo: '29',
          score: 2.5,
          typeTag: '技术原理题',
          stem: 'How do the sensors avoid overwhelming weak mountain communication networks?',
          options: [
            'A. By analyzing sounds locally and sending only brief alerts.',
            'B. By uploading audio files solely during dry seasons.',
            'C. By compressing video clips into short text messages.',
            'D. By turning off microphones whenever wind blows.'
          ],
          answer: 'A',
          evidenceQuote: 'Instead of streaming gigabytes of raw audio over weak mountain networks, the device... runs an onboard classifier... sends a tiny satellite alert',
          paraphraseMap: 'onboard classifier + tiny satellite alert → analyzing sounds locally and sending only brief alerts',
          distractors: 'B 未提及旱季批量上传；C 并非视频剪辑；D 通过分类器区分风声与电锯声而非关机。',
          analysis: '第二段指出设备在本地运行机载分类器处理声波，仅在识别到电锯声时发送包含 GPS 坐标的轻量卫星警报，选 A。'
        },
        {
          qNo: '30',
          score: 2.5,
          typeTag: '推理判断题',
          stem: 'Why are acoustic sensors especially helpful for studying rare gibbons?',
          options: [
            'A. Gibbons often approach bright camera flashes at dawn.',
            'B. Gibbons make distinct morning calls high in dense trees.',
            'C. Gibbons migrate across open grasslands every winter.',
            'D. Gibbons only vocalize near loud highway traffic.'
          ],
          answer: 'B',
          evidenceQuote: 'spend most of their lives high in the canopy... gibbon pairs announce their territory every dawn with duet calls',
          paraphraseMap: 'high in the canopy + dawn duet calls → distinct morning calls high in dense trees',
          distractors: 'A 长臂猿栖居高枝极难拍摄；C 与树冠栖息特征相悖；D 原文指研究公路噪声对其栖息地的影响而非仅在公路旁鸣叫。',
          analysis: '第三、四段指出长臂猿常年生活在高大树冠层难以地面观测，但每日黎明会发出传播极远的对唱鸣叫，且具有个体声纹特征，选 B。'
        },
        {
          qNo: '31',
          score: 2.5,
          typeTag: '推理延伸题',
          stem: 'What can be inferred about the future of forest acoustic networks?',
          options: [
            'A. Monsoon seasons will soon make them unusable.',
            'B. They will replace all human forest rangers entirely.',
            'C. Declining costs will make wider deployment practical.',
            'D. Bioacoustics researchers will stop recording ground animals.'
          ],
          answer: 'C',
          evidenceQuote: 'Still, as hardware costs drop below that of a smartphone, listening networks are turning silent forests into readable, real-time conservation maps.',
          paraphraseMap: 'hardware costs drop below that of a smartphone → declining costs will make wider deployment practical',
          distractors: 'A 工程师正研发低功耗模式应对挑战，并非无法使用；B 传感器是向护林员发警报辅助工作而非取代护林员；D 无依据。',
          analysis: '末段表明尽管仍有季风等技术挑战，但随着硬件成本降至智能手机以下，声学网络将更广泛实用，选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 生物多样性监测',
          source: '新型声学设备使研究者能够在不惊扰野生动物的前提下持续监测脆弱生态系统。',
          reference: 'New acoustic devices allow researchers to monitor fragile ecosystems continuously without disturbing wildlife.',
          keyPoints: [
            { label: 'monitor fragile ecosystems', patterns: ['fragile', 'monitor'] }
          ]
        },
        {
          directionLabel: '汉译英 · 自然和谐共生',
          source: '保护生物多样性需要人类学会与野生动物和谐共处。',
          reference: 'Protecting biodiversity requires humans to learn to coexist harmoniously with wildlife.',
          keyPoints: [
            { label: 'coexist harmoniously', patterns: ['coexist'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 04: Reading D (culture_art)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_04',
      sectionKey: 'reading_d',
      topicKey: 'culture_art',
      title: 'Why Slow-Paced Film Restoration Needs Young Colorists',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

Inside a darkened grading suite at the provincial film archive, twenty-four-year-old Lin Wei nudges a trackball by a fraction of a millimeter. On the calibrated monitor before her, a 1978 riverside market scene slowly shifts: the washed-out greenish cast of faded celluloid recedes, revealing warm brick walls and subtle reflections on wet cobblestones. To an untrained eye, one click of an automated restoration filter might seem faster and cheaper. Yet Lin spends up to four hours on a single three-minute reel.

Automated restoration software excels at removing uniform dust specks and stabilizing jittery frames. However, when it comes to color, algorithms often misread artistic intent as technical damage. Classic films shot on chemical stock carry distinctive silver-gelatin grain and deliberate shadow hues—cool blues for dawn solitude, amber warmth for kerosene lamps—that directors and cinematographers crafted under physical lighting conditions. "An algorithm tries to make every frame look like it was shot yesterday on a sharp smartphone," explains senior archivist Professor Zhao. "In doing so, it flattens the visual memory of an era."

Restoring color faithfully demands patience and historical literacy. Before touching a digital slider, young colorists consult yellowed continuity notebooks, vintage theater posters, and even textile samples from the decade in which the film was shot. If a blue-dyed cotton jacket from 1982 has faded toward violet on damaged film, the colorist must restore the original indigo without turning skin tones chalky or erasing the delicate grain that gives film its breathing texture.

Even so, film archives worldwide face a quiet workforce gap. Master photochemical technicians are retiring, while many digital-native graduates gravitate toward fast-paced commercial editing rather than frame-by-frame preservation. To bridge that divide, several art academies have launched apprenticeships pairing veteran projectionists with young digital colorists. As Lin puts it, preserving cinema is never merely technical repair—it is keeping alive the exact light through which past generations saw their world.

32. Why does Professor Zhao criticize automated color-restoration algorithms?
A. They fail to remove dust specks from old reels.
B. They erase period-specific grain and artistic lighting intent.
C. They run too slowly on modern archive computers.
D. They cost far more than manual trackball grading.

33. Why do young colorists examine vintage posters and fabric samples before grading?
A. To verify historical color accuracy beyond faded film stock.
B. To design modern marketing posters for re-released movies.
C. To replace damaged film frames with scanned photographs.
D. To train automated algorithms to copy smartphone colors.

34. What does the phrase "gravitate toward" in Paragraph 4 most probably mean?
A. Strongly resist.
B. Naturally lean toward.
C. Carefully inspect.
D. Temporarily abandon.

35. What is the author's main purpose in writing the passage?
A. To compare smartphone cameras with 1970s film projectors.
B. To advertise commercial editing courses at art academies.
C. To highlight why skilled young colorists are vital to film preservation.
D. To argue that AI tools should be banned from cultural archives.`,
      sentences: [
        {
          id: 's_1',
          en: 'On the calibrated monitor before her, a 1978 riverside market scene slowly shifts as the washed-out greenish cast of faded celluloid recedes.',
          zh: '在她面前经过精密校色的监视器上，1978年河畔集市的画面缓缓转变，褪色胶片泛出的灰绿色渐渐退去。',
          highlightWords: ['calibrated', 'washed-out', 'recedes']
        },
        {
          id: 's_2',
          en: 'Automated restoration software excels at removing uniform dust specks and stabilizing jittery frames.',
          zh: '自动修复软件擅长清除均匀分布的灰尘斑点并稳定抖动的画面帧。',
          highlightWords: ['excels', 'uniform', 'stabilizing']
        },
        {
          id: 's_3',
          en: 'However, when it comes to color, algorithms often misread artistic intent as technical damage.',
          zh: '然而一旦涉及色彩，算法往往会把导演的艺术意图误判为技术损伤。',
          highlightWords: ['algorithms', 'misread', 'intent']
        },
        {
          id: 's_4',
          en: 'Before touching a digital slider, young colorists consult yellowed continuity notebooks, vintage theater posters, and even textile samples from the decade in which the film was shot.',
          zh: '在触碰数字调色滑块前，年轻调色师会查阅发黄的场记本、老式影院海报，甚至影片拍摄年代的布料样本。',
          highlightWords: ['consult', 'continuity', 'vintage']
        },
        {
          id: 's_5',
          en: 'Master photochemical technicians are retiring, while many digital-native graduates gravitate toward fast-paced commercial editing rather than frame-by-frame preservation.',
          zh: '资深光化学洗印技师正在陆续退休，而许多伴随数字技术长大的毕业生却更倾向于快节奏的商业剪辑，而非逐帧修复保护。',
          highlightWords: ['photochemical', 'gravitate', 'preservation']
        },
        {
          id: 's_6',
          en: 'As Lin puts it, preserving cinema is never merely technical repair—it is keeping alive the exact light through which past generations saw their world.',
          zh: '正如林薇所说，电影修复从来不只是技术修补——它是把前人当年看见世界时的那束光真实留存下来。',
          highlightWords: ['merely', 'generations']
        }
      ],
      vocabNetwork: [
        {
          word: 'recede',
          phonetic: '/rɪˈsiːd/',
          textbookRef: '人教版选择性必修三 Unit 1 P6',
          polysemyAndPos: 'v. 逐渐退去，减弱；后退',
          wordFamily: 'recession n. 衰退，退去；receding adj. 渐远的',
          confusable: { pairs: 'recede vs. precede', mnemonic: 're(向后)+cede(走)=退去；pre(在前)+cede(走)=先于' },
          synonyms: 'fade, retreat, diminish',
          antonyms: 'advance, intensify',
          collocations: 'color cast recedes / floodwaters recede'
        },
        {
          word: 'intent',
          phonetic: '/ɪnˈtent/',
          textbookRef: '人教版选择性必修四 Unit 1 P5',
          polysemyAndPos: 'n. 意图，目的；adj. 专心致志的（be intent on）',
          wordFamily: 'intend v. 打算；intention n. 意图；intentional adj. 故意的',
          confusable: { pairs: 'intent vs. content', mnemonic: 'in(向内)+tent(伸展)=意图；con(共同)+tent=内容/满足' },
          synonyms: 'purpose, aim, design',
          antonyms: 'accident, neglect',
          collocations: 'artistic intent / original intent'
        },
        {
          word: 'distinctive',
          phonetic: '/dɪˈstɪŋktɪv/',
          textbookRef: '人教版选择性必修二 Unit 3 P27',
          polysemyAndPos: 'adj. 独特的，与众不同的，有鲜明特色的',
          wordFamily: 'distinct adj. 截然不同的；distinction n. 区别，卓越',
          confusable: { pairs: 'distinctive vs. distinct', mnemonic: 'distinctive 指“极具个人/时代特色的”，distinct 指“明显不同的/清晰的”' },
          synonyms: 'characteristic, unique, signature',
          antonyms: 'ordinary, generic',
          collocations: 'distinctive grain / distinctive cultural style'
        },
        {
          word: 'vintage',
          phonetic: '/ˈvɪntɪdʒ/',
          textbookRef: '人教版选择性必修三 Unit 1 P9',
          polysemyAndPos: 'adj. 经典复古的，老式的；n. 酿造年份',
          wordFamily: 'vintner n. 酿酒商（词源扩展）',
          confusable: { pairs: 'vintage vs. vantage', mnemonic: 'vintage 指“老式经典”，vantage 指“有利视角”' },
          synonyms: 'classic, retro, period',
          antonyms: 'modern, contemporary',
          collocations: 'vintage posters / vintage cinema'
        },
        {
          word: 'texture',
          phonetic: '/ˈtekstʃə(r)/',
          textbookRef: '人教版选择性必修三 Unit 1 P4',
          polysemyAndPos: 'n. 质感，纹理，质地',
          wordFamily: 'textured adj. 有纹理质感的；textile n. 纺织品',
          confusable: { pairs: 'texture vs. textile', mnemonic: 'texture 指表面“质感纹理”，textile 指“纺织品布料”' },
          synonyms: 'grain, feel, fabric',
          antonyms: 'flatness, smoothness',
          collocations: 'breathing texture / rich visual texture'
        },
        {
          word: 'literacy',
          phonetic: '/ˈlɪtərəsi/',
          textbookRef: '人教版选择性必修二 Unit 4 P42',
          polysemyAndPos: 'n. 素养，专业识读能力；读写能力',
          wordFamily: 'literate adj. 有读写能力的；literature n. 文学',
          confusable: { pairs: 'literacy vs. literature', mnemonic: 'literacy 是“素养能力”，literature 是“文学作品”' },
          synonyms: 'competence, awareness, scholarship',
          antonyms: 'illiteracy, ignorance',
          collocations: 'historical literacy / media literacy'
        },
        {
          word: 'apprenticeship',
          phonetic: '/əˈprentɪʃɪp/',
          textbookRef: '人教版选择性必修四 Unit 5 P52',
          polysemyAndPos: 'n. 学徒期，师徒传承培养期',
          wordFamily: 'apprentice n. 学徒，徒弟 v. 使当学徒',
          confusable: { pairs: 'apprenticeship vs. scholarship', mnemonic: 'apprentice(学徒)+ship=学徒制；scholar(学者)+ship=奖学金' },
          synonyms: 'mentorship, traineeship',
          antonyms: 'mastery',
          collocations: 'launch apprenticeships / serve an apprenticeship'
        },
        {
          word: 'bridge',
          phonetic: '/brɪdʒ/',
          textbookRef: '人教版必修一 Unit 5 P64',
          polysemyAndPos: 'v. 弥合（鸿沟），架起桥梁；n. 桥梁',
          wordFamily: 'bridgeable adj. 可弥合的',
          confusable: { pairs: 'bridge vs. ridge', mnemonic: 'b 在前为“桥梁”，无 b 的 ridge 为“山脊”' },
          synonyms: 'connect, narrow, span',
          antonyms: 'widen, divide',
          collocations: 'bridge the divide / bridge tradition and technology'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Classic films shot on chemical stock carry distinctive silver-gelatin grain and deliberate shadow hues that directors and cinematographers crafted under physical lighting conditions.',
          zh: '拍摄于化学胶片上的经典电影带有独特的银盐颗粒感与精心设计的暗部色调，这是导演和摄影师在实景灯光条件下打磨出的质感。',
          segments: [
            { text: 'Classic films', role: 'trunk', label: '主语' },
            { text: 'shot on chemical stock', role: 'modifier', label: '过去分词短语作后置定语' },
            { text: 'carry distinctive silver-gelatin grain and deliberate shadow hues', role: 'trunk', label: '谓语+并列宾语' },
            { text: 'that directors and cinematographers crafted under physical lighting conditions.', role: 'clause', label: 'that引导定语从句' }
          ],
          trunkSummary: 'Classic films carry distinctive grain and shadow hues',
          modifierSummary: '过去分词作后置定语 + that 引导定语从句修饰先行词',
          gaokaoGrammarPoint: 'shot 与 films 为被动关系作后置定语；that 在定语从句中作 crafted 的宾语。',
          miniDrill: {
            prompt: '句中的 shot 是否可以省略或改为 shooting？',
            answer: '不能改为 shooting，因为电影是被拍摄在胶片上的，需用过去分词表示被动完成。',
            tip: '辨别后置定语分词的主被动关键看名词与动作的施受关系。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'As Lin puts it, preserving cinema is never merely technical repair—it is keeping alive the exact light through which past generations saw their world.',
          zh: '正如林薇所说，电影保护绝非单纯的技术修补，而是让前几代人审视世界的那束光长久鲜活。',
          segments: [
            { text: 'As Lin puts it,', role: 'clause', label: 'as引导非限制性定语从句' },
            { text: 'preserving cinema is never merely technical repair', role: 'trunk', label: '主干（动名词作主语+系表）' },
            { text: '—it is keeping alive the exact light', role: 'trunk', label: '破折号递进解释（动名词作表语）' },
            { text: 'through which past generations saw their world.', role: 'clause', label: '介词+which引导定语从句' }
          ],
          trunkSummary: 'preserving cinema is keeping alive the exact light',
          modifierSummary: 'as 固定引语从句 + keep alive 宾补倒置 + through which 介词定语从句',
          gaokaoGrammarPoint: 'keep + adj. + 长宾语（把短形容词 alive 提前避免头重脚轻）；介词 through 还原搭配 see the world through the light。',
          miniDrill: {
            prompt: '为何定语从句前选用介词 through 而不是 in 或 on？',
            answer: '搭配含义为“透过那束光去看世界”（saw their world through the exact light）。',
            tip: '“介词+which”选介词看从句谓语或先行词与介词的固定语义搭配。'
          }
        }
      ],
      questions: [
        {
          qNo: '32',
          score: 2.5,
          typeTag: '细节因果题',
          stem: 'Why does Professor Zhao criticize automated color-restoration algorithms?',
          options: [
            'A. They fail to remove dust specks from old reels.',
            'B. They erase period-specific grain and artistic lighting intent.',
            'C. They run too slowly on modern archive computers.',
            'D. They cost far more than manual trackball grading.'
          ],
          answer: 'B',
          evidenceQuote: 'algorithms often misread artistic intent as technical damage... "An algorithm tries to make every frame look like it was shot yesterday on a sharp smartphone... In doing so, it flattens the visual memory of an era."',
          paraphraseMap: 'misread artistic intent + flattens visual memory → erase period-specific grain and artistic lighting intent',
          distractors: 'A 原文说软件擅长去灰尘；C 原文说人工更慢而非软件慢；D 原文指软件更便宜更快。',
          analysis: '第二段指出算法把胶片特有的颗粒感与导演预设的冷暖光影当成损伤抹平，令老电影失去时代视觉记忆，选 B。'
        },
        {
          qNo: '33',
          score: 2.5,
          typeTag: '细节理解题',
          stem: 'Why do young colorists examine vintage posters and fabric samples before grading?',
          options: [
            'A. To verify historical color accuracy beyond faded film stock.',
            'B. To design modern marketing posters for re-released movies.',
            'C. To replace damaged film frames with scanned photographs.',
            'D. To train automated algorithms to copy smartphone colors.'
          ],
          answer: 'A',
          evidenceQuote: 'Restoring color faithfully demands patience and historical literacy... consult yellowed continuity notebooks, vintage theater posters, and even textile samples... restore the original indigo',
          paraphraseMap: 'restore the original indigo faithfully → verify historical color accuracy beyond faded film stock',
          distractors: 'B、C、D 均曲解了查阅时代物证以精准还原胶片本色的目的。',
          analysis: '第三段通过蓝色棉夹克褪色成紫色的例子说明，借助老海报与布料样本是为了考证并忠实还原历史原色，选 A。'
        },
        {
          qNo: '34',
          score: 2.5,
          typeTag: '词义猜测题',
          stem: 'What does the phrase "gravitate toward" in Paragraph 4 most probably mean?',
          options: [
            'A. Strongly resist.',
            'B. Naturally lean toward.',
            'C. Carefully inspect.',
            'D. Temporarily abandon.'
          ],
          answer: 'B',
          evidenceQuote: 'Master photochemical technicians are retiring, while many digital-native graduates gravitate toward fast-paced commercial editing rather than frame-by-frame preservation.',
          paraphraseMap: 'rather than frame-by-frame preservation → naturally lean toward commercial editing',
          distractors: 'A“强烈抵制”与 workforce gap 语境相反；C、D 不符合毕业生流向商业剪辑的对比语境。',
          analysis: '第四段解释电影档案面临人才断层：老师傅退休，而许多数字原住民毕业生更倾向于（naturally lean toward）快节奏的商业剪辑而非逐帧修复，选 B。'
        },
        {
          qNo: '35',
          score: 2.5,
          typeTag: '写作目的题',
          stem: 'What is the author\'s main purpose in writing the passage?',
          options: [
            'A. To compare smartphone cameras with 1970s film projectors.',
            'B. To advertise commercial editing courses at art academies.',
            'C. To highlight why skilled young colorists are vital to film preservation.',
            'D. To argue that AI tools should be banned from cultural archives.'
          ],
          answer: 'C',
          evidenceQuote: 'automated restoration filter might seem faster... Restoring color faithfully demands patience... bridging that divide with young digital colorists',
          paraphraseMap: '全文紧扣标题：慢节奏电影修复需要年轻调色师',
          distractors: 'A 仅作比喻；B 课程是为修复学徒制而非商业剪辑招生；D 原文肯定软件去尘稳像作用，并非主张全面禁用 AI。',
          analysis: '全篇先对比自动算法与人工调色的差异，再阐明历史考据与胶片质感还原的难度，最后呼吁新生代调色师接棒守护光影遗产，选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 文化遗产与科技融合',
          source: '年轻调色师用耐心和历史素养为传统电影艺术注入了新的生机。',
          reference: 'Young colorists breathe new life into traditional film art with patience and historical literacy.',
          keyPoints: [
            { label: 'breathe new life into', patterns: ['new life into'] }
          ]
        },
        {
          directionLabel: '汉译英 · 传统与现代衔接',
          source: '师徒传承项目旨在架起传统工艺与现代数字技术之间的桥梁。',
          reference: 'Apprenticeship programs aim to bridge the gap between traditional craftsmanship and modern digital technology.',
          keyPoints: [
            { label: 'bridge the gap between', patterns: ['bridge the gap'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 05: 7-choose-5 (tech_innovation)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_05',
      sectionKey: 'seven_choose_five',
      topicKey: 'tech_innovation',
      title: 'Evaluating Digital Study Flashcards With Spaced Repetition',
      stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Digital flashcard apps have swept high school study rooms thanks to "spaced repetition"—algorithms that show you a card right before you are likely to forget it. When used thoughtfully, these tools can lock vocabulary, historical timelines, and science definitions into long-term memory. (36)______ Without clear rules, students easily spend hours tapping through screens while retaining surprisingly little.

First, avoid downloading giant pre-made decks created by strangers. (37)______ Writing your own short question-and-answer prompts forces your brain to process the textbook idea once before you even begin reviewing it. Keep each card focused on one single fact or contrast rather than cramming an entire paragraph onto the back.

Second, treat active recall honestly. When a card appears, pause and say or jot down the answer before flipping it. (38)______ Clicking "Easy" out of impatience tricks the algorithm into stretching the review gap too far, guaranteeing you will blank out during an exam.

Third, watch out for the "flashcard trap": mistaking recognition of isolated facts for genuine understanding. (39)______ After finishing a twenty-card review on biological enzymes or economic policies, close the app and sketch a quick mind map or solve two real exam questions to connect the pieces together.

(40)______ Set a firm daily cap of new cards—say, fifteen instead of eighty—so your morning review queue never snowballs into an overwhelming chore. Over a semester, steady ten-minute sessions beat frantic weekend marathons every single time.

A. Finally, protect your daily routine from card overload.
B. However, smart scheduling alone cannot rescue weak study habits.
C. Always choose the most colorful app theme to stay motivated.
D. If you hesitate or guess vaguely, tap "Again" instead of pretending you knew it.
E. Memorizing definitions is helpful, yet exams test how concepts interact in new contexts.
F. Pre-built sets often reflect someone else's wording and skip the crucial step of encoding.
G. Deleting old cards after every quiz ensures your phone saves storage space.`,
      optionsPool: [
        'A. Finally, protect your daily routine from card overload.',
        'B. However, smart scheduling alone cannot rescue weak study habits.',
        'C. Always choose the most colorful app theme to stay motivated.',
        'D. If you hesitate or guess vaguely, tap "Again" instead of pretending you knew it.',
        'E. Memorizing definitions is helpful, yet exams test how concepts interact in new contexts.',
        'F. Pre-built sets often reflect someone else\'s wording and skip the crucial step of encoding.',
        'G. Deleting old cards after every quiz ensures your phone saves storage space.'
      ],
      sentences: [
        {
          id: 's_1',
          en: 'Digital flashcard apps have swept high school study rooms thanks to "spaced repetition"—algorithms that show you a card right before you are likely to forget it.',
          zh: '凭借“间隔重复”技术——即在你即将遗忘之前适时弹出卡片的算法——数字记忆卡片应用风靡高中自习室。',
          highlightWords: ['swept', 'repetition', 'algorithms']
        },
        {
          id: 's_2',
          en: 'Writing your own short question-and-answer prompts forces your brain to process the textbook idea once before you even begin reviewing it.',
          zh: '亲手编写简短的问答提示，能迫使大脑在正式复习前就先把课本概念加工一遍。',
          highlightWords: ['prompts', 'process']
        },
        {
          id: 's_3',
          en: 'Clicking "Easy" out of impatience tricks the algorithm into stretching the review gap too far, guaranteeing you will blank out during an exam.',
          zh: '因不耐烦而点击“简单”，会误导算法把复习间隔拉得过长，从而让你在考场上大脑一片空白。',
          highlightWords: ['impatience', 'stretching', 'blank out']
        },
        {
          id: 's_4',
          en: 'Memorizing definitions is helpful, yet exams test how concepts interact in new contexts.',
          zh: '背熟定义固然有用，但考试考查的是概念在新情境中如何相互关联。',
          highlightWords: ['definitions', 'interact', 'contexts']
        },
        {
          id: 's_5',
          en: 'Set a firm daily cap of new cards so your morning review queue never snowballs into an overwhelming chore.',
          zh: '为每日新增卡片设定明确上限，这样清晨的待复习队列才不会滚雪球般变成令人喘不过气的负担。',
          highlightWords: ['cap', 'queue', 'overwhelming']
        }
      ],
      vocabNetwork: [
        {
          word: 'retention',
          phonetic: '/rɪˈtenʃn/',
          textbookRef: '人教版选择性必修四 Unit 2 P19',
          polysemyAndPos: 'n. 记忆力，保持力；保留',
          wordFamily: 'retain v. 记住，保留；retentive adj. 记忆力强的',
          confusable: { pairs: 'retain vs. attain', mnemonic: 're(回)+tain(拿住)=保留记住；at+tain=努力获得达到' },
          synonyms: 'memory, preservation, recall',
          antonyms: 'forgetting, loss',
          collocations: 'long-term retention / improve retention'
        },
        {
          word: 'encode',
          phonetic: '/ɪnˈkəʊd/',
          textbookRef: '人教版选择性必修一 Unit 2 P16',
          polysemyAndPos: 'v. 编码；（大脑）将信息加工编码存入记忆',
          wordFamily: 'encoding n. 编码过程；decode v. 解码理解',
          confusable: { pairs: 'encode vs. decode', mnemonic: 'en-(放入)编码存入，de-(解开)解码读出' },
          synonyms: 'process, convert, formulate',
          antonyms: 'decode, erase',
          collocations: 'memory encoding / encode knowledge'
        },
        {
          word: 'cram',
          phonetic: '/kræm/',
          textbookRef: '人教版必修一 Unit 1 P18',
          polysemyAndPos: 'v. 硬塞，填满；考前突击死记硬背',
          wordFamily: 'cramming n. 填鸭式突击复习',
          confusable: { pairs: 'cram vs. scan', mnemonic: 'cram 强调“塞满/突击背诵”，scan 强调“快速扫读扫描”' },
          synonyms: 'stuff, pack, squeeze',
          antonyms: 'space out, unpack',
          collocations: 'cram an entire paragraph / cram for finals'
        },
        {
          word: 'vaguely',
          phonetic: '/ˈveɪɡli/',
          textbookRef: '人教版选择性必修二 Unit 1 P7',
          polysemyAndPos: 'adv. 模糊地，隐约地，含糊不清地',
          wordFamily: 'vague adj. 模糊的；vagueness n. 含糊',
          confusable: { pairs: 'vague vs. vogue', mnemonic: 'a 模糊（vague），o 时尚潮流（vogue）' },
          synonyms: 'dimly, faintly, roughly',
          antonyms: 'clearly, precisely',
          collocations: 'guess vaguely / vaguely remember'
        },
        {
          word: 'isolated',
          phonetic: '/ˈaɪsəleɪtɪd/',
          textbookRef: '人教版选择性必修一 Unit 3 P28',
          polysemyAndPos: 'adj. 孤立的，零散孤单的',
          wordFamily: 'isolate v. 隔离，孤立；isolation n. 孤立',
          confusable: { pairs: 'isolated vs. insulated', mnemonic: 'isolated 指“与外界隔绝/孤立的”，insulated 指“绝缘/隔热的”' },
          synonyms: 'disconnected, separate, solitary',
          antonyms: 'connected, integrated',
          collocations: 'isolated facts / feel isolated'
        },
        {
          word: 'cap',
          phonetic: '/kæp/',
          textbookRef: '人教版选择性必修三 Unit 2 P15',
          polysemyAndPos: 'n. 上限，限额；帽子；v. 设定上限',
          wordFamily: 'capped adj. 封顶的',
          confusable: { pairs: 'cap vs. gap', mnemonic: 'cap 是顶部的“上限/帽子”，gap 是中间的“缺口/差距”' },
          synonyms: 'limit, ceiling, upper bound',
          antonyms: 'floor, minimum',
          collocations: 'set a daily cap / price cap'
        },
        {
          word: 'snowball',
          phonetic: '/ˈsnəʊbɔːl/',
          textbookRef: '人教版必修三 Unit 4 P44',
          polysemyAndPos: 'v. 像滚雪球般迅速增大；n. 雪球',
          wordFamily: 'snowballing adj. 滚雪球式扩大的',
          confusable: { pairs: 'snowball vs. skyrocket', mnemonic: 'snowball 侧重“越滚越积越多”，skyrocket 侧重“直线飙升”' },
          synonyms: 'multiply, escalate, accumulate',
          antonyms: 'shrink, dwindle',
          collocations: 'snowball into a chore / snowball effect'
        },
        {
          word: 'frantic',
          phonetic: '/ˈfræntɪk/',
          textbookRef: '人教版选择性必修二 Unit 5 P55',
          polysemyAndPos: 'adj. 紧张忙乱的，手忙脚乱的',
          wordFamily: 'frantically adv. 疯狂似地，焦急慌忙地',
          confusable: { pairs: 'frantic vs. fantastic', mnemonic: 'frantic 是“焦头烂额忙乱的”，fantastic 是“极好的”' },
          synonyms: 'hectic, desperate, hurried',
          antonyms: 'calm, unhurried',
          collocations: 'frantic marathons / frantic pace'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Clicking "Easy" out of impatience tricks the algorithm into stretching the review gap too far, guaranteeing you will blank out during an exam.',
          zh: '因不耐烦而点击“简单”，会欺骗算法把复习间隔拉得过长，几乎注定让你在考场上大脑空白。',
          segments: [
            { text: 'Clicking "Easy" out of impatience', role: 'trunk', label: '动名词短语作主语' },
            { text: 'tricks the algorithm into stretching the review gap too far,', role: 'trunk', label: '谓语+宾语+介词宾补' },
            { text: 'guaranteeing you will blank out during an exam.', role: 'modifier', label: '现在分词短语作结果状语（含宾语从句）' }
          ],
          trunkSummary: 'Clicking "Easy" tricks the algorithm into stretching the gap',
          modifierSummary: 'out of impatience 原因短语 + guaranteeing... 现在分词结果状语',
          gaokaoGrammarPoint: 'trick sb into doing sth（误导某人做某事）；现在分词 guaranteeing 作结果状语。',
          miniDrill: {
            prompt: '句中的 out of impatience 表达什么语义？',
            answer: '“出于不耐烦”（out of 表原因或动机）。',
            tip: 'out of + 抽象名词（curiosity / kindness / impatience）是高考阅读高频原因短语。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Writing your own short question-and-answer prompts forces your brain to process the textbook idea once before you even begin reviewing it.',
          zh: '自己撰写简短的问答提示，能够迫使大脑在开始复习之前就先把课本概念加工处理一遍。',
          segments: [
            { text: 'Writing your own short question-and-answer prompts', role: 'trunk', label: '动名词短语作主语' },
            { text: 'forces your brain to process the textbook idea once', role: 'trunk', label: '谓语+宾语+不定式宾补' },
            { text: 'before you even begin reviewing it.', role: 'clause', label: 'before引导时间状语从句' }
          ],
          trunkSummary: 'Writing prompts forces your brain to process the idea',
          modifierSummary: 'before 时间状语从句',
          gaokaoGrammarPoint: '动名词作主语时谓语动词用单数 forces；force sb/sth to do 固定搭配。',
          miniDrill: {
            prompt: '句末代词 it 指代什么？',
            answer: '指代前文的 the textbook idea（课本知识点/概念）。',
            tip: '单数可数名词短语在后文用 it 精准回指。'
          }
        }
      ],
      questions: [
        {
          qNo: '36',
          score: 2.5,
          typeTag: '转折衔接题',
          stem: 'Blank 36 in Paragraph 1',
          answer: 'B',
          evidenceQuote: 'When used thoughtfully, these tools can lock vocabulary... into long-term memory. (36)______ Without clear rules, students easily spend hours tapping through screens while retaining surprisingly little.',
          paraphraseMap: 'used thoughtfully vs. without clear rules → smart scheduling alone cannot rescue weak study habits',
          distractors: 'C、G 为无关细节；B 恰当地以 However 承接前句算法优势、引出后句“缺乏规则则事倍功半”。',
          analysis: '空前肯定间隔重复工具的潜力，空后转而指出没有明确规则就会耗时低效，B 项“然而仅靠智能排程无法挽救不良学习习惯”完美过渡。'
        },
        {
          qNo: '37',
          score: 2.5,
          typeTag: '因果解释题',
          stem: 'Blank 37 in Paragraph 2',
          answer: 'F',
          evidenceQuote: 'First, avoid downloading giant pre-made decks created by strangers. (37)______ Writing your own short question-and-answer prompts forces your brain to process...',
          paraphraseMap: 'giant pre-made decks → Pre-built sets',
          distractors: 'F 项的 Pre-built sets 与前句 pre-made decks 构成同义复现，解释为何不该直接下载他人卡组。',
          analysis: '前句建议别下载陌生人制作的庞大卡组，后句强调自己编卡的好处，F 项指出预设卡组往往沿用他人措辞并跳过了大脑编码步骤，衔接严密。'
        },
        {
          qNo: '38',
          score: 2.5,
          typeTag: '条件对应题',
          stem: 'Blank 38 in Paragraph 3',
          answer: 'D',
          evidenceQuote: 'When a card appears, pause and say or jot down the answer before flipping it. (38)______ Clicking "Easy" out of impatience tricks the algorithm...',
          paraphraseMap: 'tap "Again" instead of pretending vs. Clicking "Easy" out of impatience',
          distractors: 'D 项与后句点击“Easy”形成操作按钮对比。',
          analysis: '本段主题是“诚实对待主动回忆”，空前讲翻卡前先作答，空后讲不该乱点“Easy”，D 项“若犹豫或猜测模糊就点‘重来’而非假装会了”紧密呼应。'
        },
        {
          qNo: '39',
          score: 2.5,
          typeTag: '段内主旨扩展',
          stem: 'Blank 39 in Paragraph 4',
          answer: 'E',
          evidenceQuote: 'Third, watch out for the "flashcard trap": mistaking recognition of isolated facts for genuine understanding. (39)______ After finishing a twenty-card review...',
          paraphraseMap: 'isolated facts vs. how concepts interact in new contexts',
          distractors: 'E 项承接“孤立记忆与真正理解的区别”，自然引出后文做思维导图和真题串联概念的建议。',
          analysis: '前句提出“把记住零散事实误当成真正理解”的陷阱，E 项说明“背定义有帮助，但考试测查概念在新语境中的联动”，随后给出画导图与做题建议，逻辑顺畅。'
        },
        {
          qNo: '40',
          score: 2.5,
          typeTag: '段落主题句',
          stem: 'Blank 40 in Paragraph 5',
          answer: 'A',
          evidenceQuote: '(40)______ Set a firm daily cap of new cards—say, fifteen instead of eighty—so your morning review queue never snowballs...',
          paraphraseMap: 'Finally + card overload → First / Second / Third + daily cap',
          distractors: 'G 项“删旧卡省手机空间”与 spaced repetition 逻辑背道而驰。',
          analysis: '前文依次出现 First、Second、Third，末段需要收尾序号“Finally”，且后文设定每日新卡上限正对应“避免卡片超载（card overload）”，故选 A。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 智能工具与深度学习',
          source: '科技应提升学习效率，但不能取代学生自身的深度思考。',
          reference: 'Technology should boost learning efficiency, yet it cannot replace students’ own deep thinking.',
          keyPoints: [
            { label: 'boost learning efficiency', patterns: ['learning efficiency'] }
          ]
        },
        {
          directionLabel: '汉译英 · 工具服务人类',
          source: '我们要让数字学习工具负责任地服务于长期理解。',
          reference: 'We ought to make digital study tools serve long-term understanding responsibly.',
          keyPoints: [
            { label: 'serve...responsibly', patterns: ['responsibly'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 06: Cloze (family_emotion)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_06',
      sectionKey: 'cloze',
      topicKey: 'family_emotion',
      title: 'Saving Enough Allowance to Buy Mother a Warm Winter Coat',
      stem_text: `阅读下面短文，从每题所给的A、B、C和D四个选项中，选出可以填入空白处的最佳选项。

By late October, chilly winds already whistled through the alley outside our apartment. One evening, as my mother hung laundry on the balcony, I noticed the dark blue coat she had worn for six winters. Its cuffs were worn thin, and a tiny seam near the pocket had been (41)______ by hand with mismatched thread.

She caught me staring and quickly (42)______ her arms, laughing that the coat still blocked the wind nicely. That night, I opened the tin box inside my desk drawer. Inside lay seventy yuan—far from enough for a decent winter coat. Determined to change that, I made a quiet (43)______ with myself.

Every weekday morning, instead of buying warm milk tea or pastries on the way to school, I packed plain steamed buns from home and (44)______ the saved pocket money into the tin box. On weekends, I volunteered to help our elderly neighbor, Grandpa Wu, organize his cluttered balcony bookshelves and carry heavy bags up the stairs; grateful for my steady (45)______, he always insisted on handing me a twenty-yuan note, refusing my repeated attempts to (46)______ it.

Some days were genuinely (47)______. When friends gathered around the corner bakery laughing over hot snacks, I lingered outside pretending to tie my shoelaces so nobody would see my (48)______ stomach or ask why I wasn't buying anything. Yet whenever I pictured my mother shivering at the early-morning bus stop, the small sacrifice felt (49)______.

By early December, the tin box grew heavy with folded bills and clinking coins. After Saturday afternoon classes, I hurried to the department store three blocks away. The shop assistant smiled when I counted out every note carefully on the counter and chose a soft wool-blend coat in warm caramel—the exact shade my mother had once (50)______ in a shop window without ever trying it on.

I tucked the wrapped box behind the sofa before dinner. When my mother finally lifted the lid and saw the thick wool sleeves, she froze for a (51)______ second. Her fingers gently traced the smooth collar, and her eyes (52)______ with unshed tears. "You've been skipping breakfast snacks, haven't you?" she whispered, her voice slightly (53)______.

She slipped the coat on right there in the living room. It fit her shoulders (54)______. Stepping close, she wrapped both arms around me—not just because the coat was warm, I realized, but because love is sometimes measured in tiny daily (55)______ quietly tucked away.

41. A. mended        B. torn          C. painted       D. hidden
42. A. stretched     B. folded        C. raised        D. waved
43. A. excuse        B. promise       C. complaint     D. joke
44. A. wasted        B. slipped       C. threw         D. lent
45. A. assistance    B. silence       C. curiosity     D. apology
46. A. accept        B. spend         C. decline       D. count
47. A. humorous      B. careless      C. demanding     D. peaceful
48. A. empty         B. full          C. weak          D. warm
49. A. pointless     B. worthwhile    C. risky         D. awkward
50. A. criticized    B. admired       C. avoided       D. forgotten
51. A. noisy         B. silent        C. brief         D. cheerful
52. A. dried         B. closed        C. shone         D. narrowed
53. A. trembling     B. booming       C. sharpening    D. fading
54. A. loosely       B. hardly        C. strangely     D. perfectly
55. A. arguments     B. regrets       C. sacrifices    D. delays`,
      sentences: [
        {
          id: 's_1',
          en: 'Its cuffs were worn thin, and a tiny seam near the pocket had been mended by hand with mismatched thread.',
          zh: '大衣的袖口已经磨薄，口袋旁一道小开线还用颜色并不一致的线手工缝补过。',
          highlightWords: ['cuffs', 'seam', 'mended']
        },
        {
          id: 's_2',
          en: 'When friends gathered around the corner bakery laughing over hot snacks, I lingered outside pretending to tie my shoelaces.',
          zh: '当朋友们在街角面包店旁边吃热乎乎的小吃边说笑时，我在门外磨蹭着假装系鞋带。',
          highlightWords: ['gathered', 'lingered', 'pretending']
        },
        {
          id: 's_3',
          en: 'Yet whenever I pictured my mother shivering at the early-morning bus stop, the small sacrifice felt worthwhile.',
          zh: '然而每当想到母亲清晨在公交站台冻得发抖的身影，这点小小的舍弃便显得十分值得。',
          highlightWords: ['shivering', 'sacrifice', 'worthwhile']
        },
        {
          id: 's_4',
          en: 'The shop assistant smiled when I counted out every note carefully on the counter and chose a soft wool-blend coat in warm caramel.',
          zh: '当我在柜台前仔细数清每一张纸币，选下一件暖焦糖色的柔软羊毛混纺大衣时，店员微笑了。',
          highlightWords: ['counted out', 'wool-blend', 'caramel']
        },
        {
          id: 's_5',
          en: 'Her fingers gently traced the smooth collar, and her eyes shone with unshed tears.',
          zh: '她的手指轻轻抚过光滑的衣领，眼眶里闪烁着强忍未落的泪光。',
          highlightWords: ['traced', 'collar', 'unshed']
        },
        {
          id: 's_6',
          en: 'Love is sometimes measured in tiny daily sacrifices quietly tucked away.',
          zh: '爱有时正是用那些默默积攒起来的日常微小让步来衡量的。',
          highlightWords: ['measured', 'tucked away']
        }
      ],
      vocabNetwork: [
        {
          word: 'mend',
          phonetic: '/mend/',
          textbookRef: '人教版必修三 Unit 2 P18',
          polysemyAndPos: 'v. 缝补，修补（衣物）；弥合，修复（关系）',
          wordFamily: 'mending n. 缝补物，修补活',
          confusable: { pairs: 'mend vs. bend', mnemonic: 'm 缝补衣服关系（mend），b 弯曲折弯（bend）' },
          synonyms: 'repair, patch, stitch',
          antonyms: 'tear, break',
          collocations: 'mend by hand / mend a broken bond'
        },
        {
          word: 'decline',
          phonetic: '/dɪˈklaɪn/',
          textbookRef: '人教版选择性必修三 Unit 1 P2',
          polysemyAndPos: 'v. 婉言谢绝；下降，衰退；n. 衰退',
          wordFamily: 'declining adj. 走下坡路的',
          confusable: { pairs: 'decline vs. incline', mnemonic: 'de-(向下)婉拒下降；in-(向内)倾向于' },
          synonyms: 'refuse politely, turn down, drop',
          antonyms: 'accept, rise',
          collocations: 'decline an offer / in steady decline'
        },
        {
          word: 'linger',
          phonetic: '/ˈlɪŋɡə(r)/',
          textbookRef: '人教版选择性必修二 Unit 3 P28',
          polysemyAndPos: 'v. 逗留，磨蹭，久久不愿离去',
          wordFamily: 'lingering adj. 挥之不去的，持久的',
          confusable: { pairs: 'linger vs. finger', mnemonic: 'linger 是“徘徊逗留”，finger 是“手指”' },
          synonyms: 'loiter, pause, remain',
          antonyms: 'rush, depart',
          collocations: 'linger outside / lingering warmth'
        },
        {
          word: 'sacrifice',
          phonetic: '/ˈsækrɪfaɪs/',
          textbookRef: '人教版必修三 Unit 2 P20',
          polysemyAndPos: 'n. 牺牲，舍弃；v. 牺牲，放弃',
          wordFamily: 'sacrificial adj. 牺牲性的',
          confusable: { pairs: 'sacrifice vs. suffice', mnemonic: 'sacri-(神圣)+fice(做)=牺牲；suf-(足够)+fice=足够' },
          synonyms: 'forfeit, giving up, devotion',
          antonyms: 'indulgence, gain',
          collocations: 'small sacrifice / make sacrifices for family'
        },
        {
          word: 'worthwhile',
          phonetic: '/ˌwɜːθˈwaɪl/',
          textbookRef: '人教版必修二 Unit 1 P5',
          polysemyAndPos: 'adj. 值得花时间/精力的，有意义的',
          wordFamily: 'worth adj. 值得……的；worthy adj. 值得敬重的',
          confusable: { pairs: 'worthwhile vs. worthless', mnemonic: '-while 表“值得投入时间”，-less 表“毫无价值”' },
          synonyms: 'rewarding, valuable, meaningful',
          antonyms: 'pointless, futile',
          collocations: 'feel worthwhile / a worthwhile effort'
        },
        {
          word: 'admire',
          phonetic: '/ədˈmaɪə(r)/',
          textbookRef: '人教版必修一 Unit 2 P26',
          polysemyAndPos: 'v. 欣赏，羡慕；钦佩',
          wordFamily: 'admiration n. 钦佩；admirable adj. 令人钦佩的',
          confusable: { pairs: 'admire vs. admit', mnemonic: 'admire 欣赏倾慕，admit 承认准许' },
          synonyms: 'appreciate, gaze fondly at, respect',
          antonyms: 'despise, overlook',
          collocations: 'admire in a window / deeply admire'
        },
        {
          word: 'tremble',
          phonetic: '/ˈtrembl/',
          textbookRef: '人教版选择性必修二 Unit 5 P56',
          polysemyAndPos: 'v. 颤抖，哆嗦（因激动或寒冷）；n. 颤抖',
          wordFamily: 'trembling adj. 颤抖的',
          confusable: { pairs: 'tremble vs. tumble', mnemonic: 'tremble 是“原地发抖颤声”，tumble 是“跌倒滚落”' },
          synonyms: 'quiver, shake, shiver',
          antonyms: 'steady',
          collocations: 'voice trembling / tremble with emotion'
        },
        {
          word: 'tuck',
          phonetic: '/tʌk/',
          textbookRef: '人教版选择性必修四 Unit 4 P43',
          polysemyAndPos: 'v. 把……塞进/藏妥；把被子掖好',
          wordFamily: 'tucked adj. 塞稳的，藏好的',
          confusable: { pairs: 'tuck vs. stick', mnemonic: 'tuck 温柔地“藏放塞好”，stick“粘贴卡住”' },
          synonyms: 'store, slip, nestle',
          antonyms: 'expose, pull out',
          collocations: 'tuck away / tuck behind the sofa'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'When friends gathered around the corner bakery laughing over hot snacks, I lingered outside pretending to tie my shoelaces so nobody would see my empty stomach.',
          zh: '当朋友们围在街角面包店旁伴着热气腾腾的小吃说笑时，我在门外逗留假装系鞋带，以免有人看出我饿着肚子。',
          segments: [
            { text: 'When friends gathered around the corner bakery laughing over hot snacks,', role: 'clause', label: '时间状语从句（含现在分词伴随）' },
            { text: 'I lingered outside', role: 'trunk', label: '主干（主谓+状语）' },
            { text: 'pretending to tie my shoelaces', role: 'modifier', label: '现在分词作伴随状语' },
            { text: 'so nobody would see my empty stomach.', role: 'clause', label: 'so引导目的状语从句' }
          ],
          trunkSummary: 'I lingered outside pretending to tie my shoelaces',
          modifierSummary: 'When 状语从句 + pretending 伴随状语 + so 目的从句',
          gaokaoGrammarPoint: 'gather... laughing 与 linger... pretending 形成双现在分词伴随状语对称结构。',
          miniDrill: {
            prompt: 'pretend 后接不定式 to tie 还是动名词 tying？',
            answer: '固定搭配 pretend to do sth，用不定式 to tie。',
            tip: 'pretend、decide、afford、refuse 后通常只接不定式作宾语。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Stepping close, she wrapped both arms around me—not just because the coat was warm, I realized, but because love is sometimes measured in tiny daily sacrifices quietly tucked away.',
          zh: '她走近用双臂抱紧了我——我意识到，这不仅因为大衣暖和，更因为爱有时正是由那些默默存下的日常微小让步来衡量的。',
          segments: [
            { text: 'Stepping close,', role: 'modifier', label: '现在分词短语作时间/方式状语' },
            { text: 'she wrapped both arms around me', role: 'trunk', label: '主干（主谓宾+介短）' },
            { text: '—not just because the coat was warm, I realized,', role: 'clause', label: 'not just because 原因分句（含插入语）' },
            { text: 'but because love is sometimes measured in tiny daily sacrifices quietly tucked away.', role: 'clause', label: 'but because 递进原因分句' }
          ],
          trunkSummary: 'she wrapped both arms around me',
          modifierSummary: 'Stepping close 分词状语 + not just because... but because... 递进原因句',
          gaokaoGrammarPoint: 'not just... but (also)... 连接两个原因状语从句，句尾过去分词短语 quietly tucked away 作后置定语修饰 sacrifices。',
          miniDrill: {
            prompt: '句末为何用 tucked away 而不是 tucking away？',
            answer: '因为 sacrifices（牺牲/让步）是“被默默藏起来的”，与 tuck 为被动关系。',
            tip: '过去分词短语置后作定语等价于定语从句 that are quietly tucked away。'
          }
        }
      ],
      questions: [
        {
          qNo: '41', score: 1.0, typeTag: '完形语境动词',
          stem: 'a tiny seam near the pocket had been (41)______ by hand with mismatched thread.',
          options: ['A. mended', 'B. torn', 'C. painted', 'D. hidden'],
          answer: 'A', evidenceQuote: 'with mismatched thread', paraphraseMap: '用不配套的线手工缝补', distractors: 'B 撕破、C 涂漆、D 隐藏均不与 thread 搭配。',
          analysis: '由“by hand with mismatched thread”可知此处指用线手工缝补（mended）开线处，选 A。'
        },
        {
          qNo: '42', score: 1.0, typeTag: '完形动作动词',
          stem: 'She caught me staring and quickly (42)______ her arms',
          options: ['A. stretched', 'B. folded', 'C. raised', 'D. waved'],
          answer: 'B', evidenceQuote: 'laughing that the coat still blocked the wind nicely', paraphraseMap: '抱拢双臂遮掩破旧袖口', distractors: 'A 伸展、C 举起、D 挥手均会暴露袖口磨损。',
          analysis: '母亲发现“我”盯着破袖口看，便下意识抱拢双臂（folded her arms）掩饰并打趣大衣还防风，选 B。'
        },
        {
          qNo: '43', score: 1.0, typeTag: '完形名词搭配',
          stem: 'I made a quiet (43)______ with myself.',
          options: ['A. excuse', 'B. promise', 'C. complaint', 'D. joke'],
          answer: 'B', evidenceQuote: 'Determined to change that', paraphraseMap: '暗下决心/立下约定', distractors: 'A 借口、C 抱怨、D 玩笑均不符决心存钱语境。',
          analysis: '下定决心改变现状，因此和自己立下安静的约定（made a quiet promise），选 B。'
        },
        {
          qNo: '44', score: 1.0, typeTag: '完形动作动词',
          stem: 'and (44)______ the saved pocket money into the tin box.',
          options: ['A. wasted', 'B. slipped', 'C. threw', 'D. lent'],
          answer: 'B', evidenceQuote: 'the saved pocket money into the tin box', paraphraseMap: '轻轻塞进铁皮盒', distractors: 'A 浪费、C 乱扔、D 借出均不合省钱存放细节。',
          analysis: 'slipped（悄悄塞进/放入）贴合每天把省下来的零花钱放进桌洞铁盒的动作，选 B。'
        },
        {
          qNo: '45', score: 1.0, typeTag: '完形名词辨析',
          stem: 'grateful for my steady (45)______, he always insisted on handing me a twenty-yuan note',
          options: ['A. assistance', 'B. silence', 'C. curiosity', 'D. apology'],
          answer: 'A', evidenceQuote: 'organize his cluttered balcony bookshelves and carry heavy bags', paraphraseMap: '长期帮忙整理和提重物', distractors: 'B 沉默、C 好奇、D 道歉皆非老人感谢的原因。',
          analysis: '前面写周末帮吴爷爷整理书架和搬重物，老人感激“我”稳定的帮助（assistance），选 A。'
        },
        {
          qNo: '46', score: 1.0, typeTag: '完形动词辨析',
          stem: 'refusing my repeated attempts to (46)______ it.',
          options: ['A. accept', 'B. spend', 'C. decline', 'D. count'],
          answer: 'C', evidenceQuote: 'insisted on handing me a twenty-yuan note', paraphraseMap: '谢绝报酬', distractors: '老人坚持给钱，拒绝“我”一次次推辞婉拒（decline），选 C。',
          analysis: '由“volunteered”与“insisted”可知，“我”本想帮忙不收钱，多次试图婉拒（decline），但老人不肯，选 C。'
        },
        {
          qNo: '47', score: 1.0, typeTag: '完形形容词',
          stem: 'Some days were genuinely (47)______.',
          options: ['A. humorous', 'B. careless', 'C. demanding', 'D. peaceful'],
          answer: 'C', evidenceQuote: 'nobody would see my empty stomach', paraphraseMap: '挨饿忍耐的日子颇为熬人', distractors: 'A 幽默、B 粗心、D 平静均不符克制食欲的艰难感。',
          analysis: '下文写朋友吃热零食自己只能饿肚子在外徘徊，说明有些日子确实很难熬、很考验人（demanding），选 C。'
        },
        {
          qNo: '48', score: 1.0, typeTag: '完形上下文呼应',
          stem: 'nobody would see my (48)______ stomach',
          options: ['A. empty', 'B. full', 'C. weak', 'D. warm'],
          answer: 'A', evidenceQuote: 'skipping breakfast snacks / packed plain steamed buns', paraphraseMap: '空腹/饿肚子', distractors: 'B 饱、C 虚弱、D 温暖不贴合没买零食的“空肚子”。',
          analysis: '为了攒钱不买点心，自然是空肚子（empty stomach），选 A。'
        },
        {
          qNo: '49', score: 1.0, typeTag: '完形情感形容词',
          stem: 'the small sacrifice felt (49)______.',
          options: ['A. pointless', 'B. worthwhile', 'C. risky', 'D. awkward'],
          answer: 'B', evidenceQuote: 'pictured my mother shivering at the early-morning bus stop', paraphraseMap: '想到母亲受冻就觉得省钱值得', distractors: 'A 无意义、C 有风险、D 尴尬均违背亲情动力。',
          analysis: 'Yet 表转折，虽然忍饥很难，但想到母亲在寒风中瑟瑟发抖，小小的舍弃便觉得十分值得（worthwhile），选 B。'
        },
        {
          qNo: '50', score: 1.0, typeTag: '完形动词辨析',
          stem: 'the exact shade my mother had once (50)______ in a shop window',
          options: ['A. criticized', 'B. admired', 'C. avoided', 'D. forgotten'],
          answer: 'B', evidenceQuote: 'without ever trying it on', paraphraseMap: '曾在橱窗外驻足欣赏却舍不得试穿', distractors: 'A 批评、C 回避、D 遗忘与儿子特意挑中该颜色矛盾。',
          analysis: '母亲曾在橱窗外悄悄欣赏（admired）过这个颜色却从没进去试穿，儿子记在心里买了下来，选 B。'
        },
        {
          qNo: '51', score: 1.0, typeTag: '完形形容词',
          stem: 'she froze for a (51)______ second.',
          options: ['A. noisy', 'B. silent', 'C. brief', 'D. cheerful'],
          answer: 'C', evidenceQuote: 'froze... Her fingers gently traced', paraphraseMap: '愣住短暂的一瞬', distractors: 'A 喧闹、B 沉默修饰 second 不及 brief 自然、D 欢快不合情绪瞬间定格。',
          analysis: 'for a brief second 为地道习惯搭配，意为“愣住短暂的一瞬间”，选 C。'
        },
        {
          qNo: '52', score: 1.0, typeTag: '完形神态动词',
          stem: 'and her eyes (52)______ with unshed tears.',
          options: ['A. dried', 'B. closed', 'C. shone', 'D. narrowed'],
          answer: 'C', evidenceQuote: 'with unshed tears', paraphraseMap: '眼含未落泪水泛光', distractors: 'A 变干、B 闭上、D 眯起均不能搭配 with unshed tears 体现感动泪光。',
          analysis: 'eyes shone with unshed tears（双眼因强忍未落的泪水而闪烁发光）是经典感动神态描写，选 C。'
        },
        {
          qNo: '53', score: 1.0, typeTag: '完形神态分词',
          stem: 'she whispered, her voice slightly (53)______.',
          options: ['A. trembling', 'B. booming', 'C. sharpening', 'D. fading'],
          answer: 'A', evidenceQuote: 'her eyes shone with unshed tears... she whispered', paraphraseMap: '声音微微颤抖', distractors: 'B 洪亮、C 变得尖锐、D 渐弱不合含泪低语的颤音。',
          analysis: '母亲心疼孩子省吃俭用又无比感动，低声询问时嗓音微微颤抖（trembling），选 A。'
        },
        {
          qNo: '54', score: 1.0, typeTag: '完形副词',
          stem: 'It fit her shoulders (54)______.',
          options: ['A. loosely', 'B. hardly', 'C. strangely', 'D. perfectly'],
          answer: 'D', evidenceQuote: 'wrapped both arms around me', paraphraseMap: '肩线十分合身', distractors: 'A 松垮、B 几乎不、C 奇怪地均不合温馨圆满的场景。',
          analysis: '孩子用心挑选的尺码穿在母亲肩上十分合身（perfectly），选 D。'
        },
        {
          qNo: '55', score: 1.0, typeTag: '完形主题呼应词',
          stem: 'because love is sometimes measured in tiny daily (55)______ quietly tucked away.',
          options: ['A. arguments', 'B. regrets', 'C. sacrifices', 'D. delays'],
          answer: 'C', evidenceQuote: 'the small sacrifice felt worthwhile', paraphraseMap: '前后呼应第49题前文的 sacrifice', distractors: 'A 争吵、B 遗憾、D 拖延均偏离主旨。',
          analysis: '末句升华主题，呼应前文省吃俭用的“small sacrifice”，点明爱有时正体现在默默积攒的日常小付出（sacrifices）中，选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 家庭亲情体谅',
          source: '设身处地替母亲着想之后，他明白了看似微小的举动也能带来深深的宽慰。',
          reference: 'After putting himself in his mother’s shoes, he realized that seemingly small gestures could bring deep relief.',
          keyPoints: [
            { label: 'put oneself in another’s shoes', patterns: ['shoes'] }
          ]
        },
        {
          directionLabel: '汉译英 · 亲情细节描写',
          source: '她眼中含着泪水，轻声说道这件大衣带来极大的温暖。',
          reference: 'With tears in her eyes, she spoke quietly that the coat brought immense warmth.',
          keyPoints: [
            { label: 'speak quietly with tears in her eyes', patterns: ['quietly', 'tears'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 07: Grammar Cloze (climate_ocean)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_07',
      sectionKey: 'grammar_cloze',
      topicKey: 'climate_ocean',
      title: 'Deep-Water Oyster Reefs Filtering Estuaries Naturally',
      stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

Where freshwater rivers meet salty ocean tides, cloudy water often blocks sunlight from reaching underwater seagrass beds. Yet beneath the surface of healthy estuaries, stacked oyster reefs work tirelessly as living water treatment plants. A single adult oyster is capable of (56)______(filter) up to 190 liters of coastal water a day, trapping tiny sediment particles and excess algae.

Over the past century, however, overharvesting and coastal construction destroyed nearly eighty percent of natural reefs worldwide. Without (57)______(they) complex three-dimensional shells, shorelines faced harsher storm waves and rapid warming trends. Today, marine biologists are turning the tide by building artificial reef bases out of recycled shells and porous stone.

Once young oyster larvae attach to these submerged structures, a new ecosystem (58)______(gradual) takes shape. Crabs, young fish, and small shrimp shelter in the narrow gaps, (59)______ protects them from larger predators. Even more encouragingly, recent field measurements show that restored reefs absorb excess nitrogen (60)______ would otherwise trigger harmful algal blooms during hot summers.

In several eastern bay projects, local fishing communities now partner (61)______ ocean engineers to monitor water clarity every month. Rather than relying solely (62)______ expensive mechanical pumps, cities are discovering that nature's own architects offer a far more resilient defense. So far, more than forty hectares of deep-water oyster habitat (63)______(restore) along regional coastlines, proving that (64)______ patience and science work together, coastal waters can recover their clear blue (65)______(vital).`,
      sentences: [
        {
          id: 's_1',
          en: 'Where freshwater rivers meet salty ocean tides, cloudy water often blocks sunlight from reaching underwater seagrass beds.',
          zh: '在淡水河流与咸水海洋潮汐交汇的地方，浑浊的水体往往会阻挡阳光照到水下的海草床。',
          highlightWords: ['tides', 'blocks', 'seagrass']
        },
        {
          id: 's_2',
          en: 'A single adult oyster is capable of filtering up to 190 liters of coastal water a day, trapping tiny sediment particles and excess algae.',
          zh: '一只成年牡蛎每天能够过滤高达190升近岸海水，截留微小的泥沙颗粒和过量藻类。',
          highlightWords: ['capable', 'filtering', 'excess']
        },
        {
          id: 's_3',
          en: 'Recent field measurements show that restored reefs absorb excess nitrogen that would otherwise trigger harmful algal blooms during hot summers.',
          zh: '近期的实地监测显示，修复后的牡蛎礁能吸收过量氮元素，否则这些氮会在炎热夏季引发有害藻华。',
          highlightWords: ['absorb', 'nitrogen', 'trigger']
        },
        {
          id: 's_4',
          en: 'Rather than relying solely on expensive mechanical pumps, cities are discovering that nature\'s own architects offer a far more resilient defense.',
          zh: '各城市不再仅仅依赖昂贵的机械水泵，而是发现大自然自身的建筑师能提供韧性强得多的防护。',
          highlightWords: ['relying', 'architects', 'resilient']
        },
        {
          id: 's_5',
          en: 'So far, more than forty hectares of deep-water oyster habitat have been restored along regional coastlines.',
          zh: '截至目前，区域海岸线沿线已有四十余公顷深水牡蛎栖息地得到恢复。',
          highlightWords: ['hectares', 'habitat', 'restored']
        }
      ],
      vocabNetwork: [
        {
          word: 'estuary',
          phonetic: '/ˈestʃuəri/',
          textbookRef: '人教版选择性必修四 Unit 3 P30',
          polysemyAndPos: 'n. 河口，江口（淡咸水交汇区）',
          wordFamily: 'estuarine adj. 河口的',
          confusable: { pairs: 'estuary vs. sanctuary', mnemonic: 'estuary 指河流“入海口”，sanctuary 指野生动物“庇护所”' },
          synonyms: 'river mouth, delta, inlet',
          antonyms: 'headwater, source',
          collocations: 'healthy estuaries / estuary ecosystem'
        },
        {
          word: 'sediment',
          phonetic: '/ˈsedɪmənt/',
          textbookRef: '人教版选择性必修三 Unit 3 P31',
          polysemyAndPos: 'n. 泥沙，沉积物',
          wordFamily: 'sedimentary adj. 沉积的',
          confusable: { pairs: 'sediment vs. sentiment', mnemonic: 'd 泥沙沉降（sediment），t 情感情绪（sentiment）' },
          synonyms: 'silt, deposit, residue',
          antonyms: 'clarity',
          collocations: 'sediment particles / trap sediment'
        },
        {
          word: 'submerged',
          phonetic: '/səbˈmɜːdʒd/',
          textbookRef: '人教版选择性必修四 Unit 3 P28',
          polysemyAndPos: 'adj. 淹没在水下的，水底的',
          wordFamily: 'submerge v. 浸没，沉入水下；submersion n. 淹没',
          confusable: { pairs: 'submerge vs. emerge', mnemonic: 'sub-(向下)沉入水中，e-(向外)浮现出来' },
          synonyms: 'underwater, sunken, flooded',
          antonyms: 'exposed, surfaced',
          collocations: 'submerged structures / submerged reefs'
        },
        {
          word: 'trigger',
          phonetic: '/ˈtrɪɡə(r)/',
          textbookRef: '人教版选择性必修二 Unit 1 P6',
          polysemyAndPos: 'v. 引发，触发；n. 扳机，诱因',
          wordFamily: 'triggering adj. 引发性的',
          confusable: { pairs: 'trigger vs. vigor', mnemonic: 'trigger 是“触发诱因”，vigor 是“精力活力”' },
          synonyms: 'spark, set off, provoke',
          antonyms: 'prevent, halt',
          collocations: 'trigger algal blooms / trigger a reaction'
        },
        {
          word: 'resilient',
          phonetic: '/rɪˈzɪliənt/',
          textbookRef: '人教版选择性必修三 Unit 4 P40',
          polysemyAndPos: 'adj. 有韧性的，抗冲击且易恢复的',
          wordFamily: 'resilience n. 恢复力，韧性；resiliently adv. 有韧性地',
          confusable: { pairs: 'resilient vs. resistant', mnemonic: 'resilient 强调受损后“弹性恢复”，resistant 强调“抵抗抵御”' },
          synonyms: 'adaptable, tough, durable',
          antonyms: 'fragile, brittle',
          collocations: 'resilient defense / resilient coastline'
        },
        {
          word: 'porous',
          phonetic: '/ˈpɔːrəs/',
          textbookRef: '人教版选择性必修一 Unit 3 P30',
          polysemyAndPos: 'adj. 多孔的，透水的',
          wordFamily: 'pore n. 毛孔，微孔；porosity n. 孔隙度',
          confusable: { pairs: 'porous vs. prosperous', mnemonic: 'pore(小孔)+ous=多孔透水；prosper+ous=繁荣兴旺' },
          synonyms: 'permeable, spongy, perforated',
          antonyms: 'solid, watertight',
          collocations: 'porous stone / porous surfaces'
        },
        {
          word: 'absorb',
          phonetic: '/əbˈzɔːb/',
          textbookRef: '人教版必修二 Unit 5 P56',
          polysemyAndPos: 'v. 吸收（热量/氮素）；全神贯注于',
          wordFamily: 'absorption n. 吸收；absorbed adj. 专注的',
          confusable: { pairs: 'absorb vs. adsorb', mnemonic: 'ab-吸收进入内部，ad-吸附停留在表面' },
          synonyms: 'soak up, take in, assimilate',
          antonyms: 'release, emit',
          collocations: 'absorb excess nitrogen / absorb carbon'
        },
        {
          word: 'monitor',
          phonetic: '/ˈmɒnɪtə(r)/',
          textbookRef: '人教版必修三 Unit 4 P41',
          polysemyAndPos: 'v. 监测，持续跟踪；n. 监测仪，班长',
          wordFamily: 'monitoring n. 监测工作',
          confusable: { pairs: 'monitor vs. mentor', mnemonic: 'monitor 负责“监控监测”，mentor 负责“指导引领”' },
          synonyms: 'track, observe, measure',
          antonyms: 'ignore, overlook',
          collocations: 'monitor water clarity / satellite monitoring'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Even more encouragingly, recent field measurements show that restored reefs absorb excess nitrogen that would otherwise trigger harmful algal blooms during hot summers.',
          zh: '更令人鼓舞的是，近期的实地监测显示，修复后的牡蛎礁能吸收过量氮素，否则这些氮素会在炎夏引发有害藻华。',
          segments: [
            { text: 'Even more encouragingly,', role: 'modifier', label: '评注性副词状语' },
            { text: 'recent field measurements show', role: 'trunk', label: '主干（主谓）' },
            { text: 'that restored reefs absorb excess nitrogen', role: 'clause', label: 'that引导宾语从句' },
            { text: 'that would otherwise trigger harmful algal blooms during hot summers.', role: 'clause', label: '定语从句含虚拟语气otherwise' }
          ],
          trunkSummary: 'recent field measurements show that restored reefs absorb excess nitrogen',
          modifierSummary: '双层 that 从句嵌套（宾从 + 定从）+ otherwise 含蓄虚拟语气',
          gaokaoGrammarPoint: '第一个 that 为连词无成分，第二个 that 为关系代词指代 nitrogen 在定从作主语；would otherwise do 表与事实相反的假设推论。',
          miniDrill: {
            prompt: '句中第二个 that 能否省略，或换作 which？',
            answer: '不可省略（作定从主语），且可以替换为 which。',
            tip: '定语从句关系代词作主语时不可省；作宾语时才可省。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Rather than relying solely on expensive mechanical pumps, cities are discovering that nature\'s own architects offer a far more resilient defense.',
          zh: '各个城市不再单纯依赖昂贵的机械水泵，而是发现大自然自身的建筑师能够提供更具韧性的防护。',
          segments: [
            { text: 'Rather than relying solely on expensive mechanical pumps,', role: 'modifier', label: '介词短语表取舍对比状语' },
            { text: 'cities are discovering', role: 'trunk', label: '主干（主谓）' },
            { text: 'that nature\'s own architects offer a far more resilient defense.', role: 'clause', label: '宾语从句含比较级修饰词far' }
          ],
          trunkSummary: 'cities are discovering that nature\'s architects offer a defense',
          modifierSummary: 'Rather than doing + far 修饰比较级 more resilient',
          gaokaoGrammarPoint: 'rather than 置于句首连接动名词 relying；far 修饰形容词比较级表程度“……得多”。',
          miniDrill: {
            prompt: '为何 rely 在 Rather than 后用 -ing 形式？',
            answer: '在句首介词性短语 rather than 后常接动名词或动词原形，此处动名词作介词宾语表示方式对比。',
            tip: '若位于句子主谓结构中对称出现时需与前文动词形式保持一致。'
          }
        }
      ],
      questions: [
        { qNo: '56', score: 1.5, typeTag: '非谓语动词', stem: 'capable of (56)______(filter)', answer: 'filtering', evidenceQuote: 'is capable of (56)______(filter)', paraphraseMap: '介词 of 后接动名词', distractors: '不可用原形或不定式。', analysis: 'be capable of 为固定搭配，介词 of 后接动名词作宾语，故填 filtering。' },
        { qNo: '57', score: 1.5, typeTag: '代词格变化', stem: 'Without (57)______(they) complex three-dimensional shells', answer: 'their', evidenceQuote: 'Without (57)______(they) complex three-dimensional shells', paraphraseMap: '形容词性物主代词修饰名词 shells', distractors: '避免误用宾格 them。', analysis: '修饰名词短语 complex three-dimensional shells 需用形容词性物主代词，故填 their。' },
        { qNo: '58', score: 1.5, typeTag: '副词修饰动词', stem: 'a new ecosystem (58)______(gradual) takes shape', answer: 'gradually', evidenceQuote: 'a new ecosystem (58)______(gradual) takes shape', paraphraseMap: '副词修饰动词短语 takes shape', distractors: '形容词不能直接修饰谓语动词。', analysis: '此处修饰动词短语 takes shape，应用副词形式 gradually。' },
        { qNo: '59', score: 1.5, typeTag: '非限制性定语从句', stem: 'shelter in the narrow gaps, (59)______ protects them', answer: 'which', evidenceQuote: 'shelter in the narrow gaps, (59)______ protects them', paraphraseMap: '指代前句“藏身缝隙”整件事', distractors: '非限制性定从不能用 that，也不能误用 where（从句缺主语）。', analysis: '逗号隔开且从句缺主语，指代前面整件事“在狭缝中栖息避险”，故填关系代词 which。' },
        { qNo: '60', score: 1.5, typeTag: '限制性定语从句', stem: 'excess nitrogen (60)______ would otherwise trigger', answer: 'that/which', evidenceQuote: 'excess nitrogen (60)______ would otherwise trigger', paraphraseMap: '修饰先行词 nitrogen 且作主语', distractors: '不可省，先行词为物。', analysis: '定语从句修饰先行词 nitrogen（物）且在从句中作主语，故填 that 或 which。' },
        { qNo: '61', score: 1.5, typeTag: '介词固定搭配', stem: 'now partner (61)______ ocean engineers', answer: 'with', evidenceQuote: 'partner (61)______ ocean engineers', paraphraseMap: 'partner with sb 与某人合作', distractors: '注意勿受中文“和”影响误用 and（partner 在此为动词）。', analysis: 'partner with sb 为固定动词短语，意为“与……合作”，故填 with。' },
        { qNo: '62', score: 1.5, typeTag: '介词固定搭配', stem: 'relying solely (62)______ expensive mechanical pumps', answer: 'on/upon', evidenceQuote: 'relying solely (62)______ expensive mechanical pumps', paraphraseMap: 'rely on/upon 依赖', distractors: '副词 solely 隔开了动词 rely 与介词 on。', analysis: '考查固定搭配 rely on/upon（依赖，依靠），故填 on 或 upon。' },
        { qNo: '63', score: 1.5, typeTag: '时态语态主谓一致', stem: 'So far, more than forty hectares of deep-water oyster habitat (63)______(restore)', answer: 'have been restored', evidenceQuote: 'So far, more than forty hectares of deep-water oyster habitat (63)______(restore)', paraphraseMap: 'So far 提示现在完成时+被动语态', distractors: '注意主语中心词为复数 hectares。', analysis: '时间状语 So far 与现在完成时连用；主语 forty hectares 为复数概念，且栖息地是被恢复的，故填 have been restored。' },
        { qNo: '64', score: 1.5, typeTag: '状语从句连词', stem: 'proving that (64)______ patience and science work together', answer: 'when', evidenceQuote: 'proving that (64)______ patience and science work together, coastal waters can recover', paraphraseMap: '引导时间/条件从句“当耐心与科学携手时”', distractors: '注意主干已有 that 引导宾从，此空需另选从属连词引导从句。', analysis: 'that 引导的宾语从句内部包含一个逗号隔开的从句与主句，表示“当耐心和科学共同发挥作用时”，填 when（填 if 亦可，when 更贴合自然规律）。' },
        { qNo: '65', score: 1.5, typeTag: '词性转换名词', stem: 'recover their clear blue (65)______(vital)', answer: 'vitality', evidenceQuote: 'recover their clear blue (65)______(vital)', paraphraseMap: '形容词物主代词+形容词后接名词', distractors: '不可用副词或形容词。', analysis: '空前有形容词性物主代词 their 和形容词 clear blue 修饰，需填名词形式 vitality（活力，生机）。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 气候与海洋生态',
          source: '沿海城市正依靠海洋生态系统维持气候稳定并保护脆弱的岸线。',
          reference: 'Coastal cities are relying on ocean ecosystems for climate stability and protecting fragile shorelines.',
          keyPoints: [
            { label: 'rely on ocean ecosystems for climate stability', patterns: ['ocean ecosystems', 'climate stability'] }
          ]
        },
        {
          directionLabel: '汉译英 · 科学警示转行动',
          source: '我们需要把科学预警转化为修复深水栖息地的切实行动。',
          reference: 'We need to turn scientific warnings into concrete action to restore deep-water habitats.',
          keyPoints: [
            { label: 'turn scientific warnings into concrete action', patterns: ['scientific warnings', 'concrete action'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 08: Applied Writing (ecology_transport, manual_node_id: senior_en_c34_i2)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_08',
      sectionKey: 'applied_writing',
      manual_node_id: 'senior_en_c34_i2',
      topicKey: 'ecology_transport',
      title: 'Reply Sharing China’s Campus Green-Commute Challenge',
      stem_text: `第一节 应用文写作（满分15分）

假定你是李华，你的英国交换生朋友 Alex 来信询问你校近期开展的“校园绿色出行周（Campus Green-Commute Challenge）”活动情况。请你给他回一封邮件，内容包括：
1. 活动具体举措；
2. 同学们的反响与收获；
3. 你的后续改进建议。

注意：
1. 写作词数应为 80 个左右；
2. 请按如下格式在答题卡的相应位置作答。

Dear Alex,
________________________________________________________________________________
________________________________________________________________________________
Yours,
Li Hua`,
      sentences: [
        {
          id: 's_1',
          en: 'I am delighted to tell you about our Campus Green-Commute Challenge held last week, which aimed to raise public awareness of green living among students.',
          zh: '我很高兴向你介绍上周举办的“校园绿色出行挑战周”活动，旨在提升同学们的绿色生活意识。',
          highlightWords: ['delighted', 'awareness']
        },
        {
          id: 's_2',
          en: 'During the event, participants logged daily walking or cycling trips via a mini-program while newly marked bike lanes near the south gate eased morning rush congestion.',
          zh: '活动期间，同学们通过小程序打卡每日步行或骑行行程，同时南门旁新划设的慢行车道有效缓解了早高峰拥堵。',
          highlightWords: ['logged', 'congestion']
        },
        {
          id: 's_3',
          en: 'In addition, an exhibition board in the main courtyard translated everyone\'s saved mileage into clear carbon-reduction figures.',
          zh: '此外，主庭院里的展板将大家累计的绿色里程直观换算成了碳减排数据。',
          highlightWords: ['translated', 'carbon-reduction']
        },
        {
          id: 's_4',
          en: 'The challenge drew an enthusiastic response, with nearly eighty percent of students choosing low-carbon transport and forming healthier morning habits.',
          zh: '这项挑战收获了热烈反响，近八成学生选择了低碳出行，并养成了更健康的晨间作息习惯。',
          highlightWords: ['enthusiastic', 'low-carbon']
        },
        {
          id: 's_5',
          en: 'To keep this momentum going, I have suggested adding shaded bike racks and rewarding monthly green commuters with library priority passes.',
          zh: '为延续这股势头，我已建议增设带遮阳棚的自行车架，并向月度绿色出行之星奖励图书馆优先预约券。',
          highlightWords: ['momentum', 'commuters']
        }
      ],
      vocabNetwork: [
        {
          word: 'commute',
          phonetic: '/kəˈmjuːt/',
          textbookRef: '人教版选择性必修一 Unit 2 P16',
          polysemyAndPos: 'v. 通勤，上下班/上学往返；n. 通勤路程',
          wordFamily: 'commuter n. 通勤者；commuting n. 通勤',
          confusable: { pairs: 'commute vs. communicate', mnemonic: 'commute 是“日常往返通勤”，communicate 是“沟通交流”' },
          synonyms: 'travel daily, cycle, journey',
          antonyms: 'stay home',
          collocations: 'green commute / morning commute'
        },
        {
          word: 'congestion',
          phonetic: '/kənˈdʒestʃən/',
          textbookRef: '人教版选择性必修三 Unit 3 P28',
          polysemyAndPos: 'n. 交通拥堵，堵塞',
          wordFamily: 'congested adj. 拥挤不堪的',
          confusable: { pairs: 'congestion vs. digestion', mnemonic: 'con-(一起)堵在一起=拥堵；di-(分开)化开=消化' },
          synonyms: 'gridlock, traffic jam, bottleneck',
          antonyms: 'smooth flow',
          collocations: 'ease morning congestion / curb traffic congestion'
        },
        {
          word: 'momentum',
          phonetic: '/məˈmentəm/',
          textbookRef: '人教版选择性必修二 Unit 4 P40',
          polysemyAndPos: 'n. 势头，推进力；动量',
          wordFamily: 'momentous adj. 重大的',
          confusable: { pairs: 'momentum vs. moment', mnemonic: 'momentum 是持续向前的“势头动力”，moment 是“瞬间”' },
          synonyms: 'impetus, drive, energy',
          antonyms: 'stagnation, halt',
          collocations: 'keep momentum going / gain momentum'
        },
        {
          word: 'emission',
          phonetic: '/ɪˈmɪʃn/',
          textbookRef: '人教版选择性必修三 Unit 3 P27',
          polysemyAndPos: 'n. 排放物，排放量（常用复数）',
          wordFamily: 'emit v. 排放，发出；emitter n. 排放源',
          confusable: { pairs: 'emission vs. omission', mnemonic: 'e-(向外)放=排放；o-(省略)掉=遗漏' },
          synonyms: 'discharge, carbon output',
          antonyms: 'absorption',
          collocations: 'cut carbon emissions / zero-emission travel'
        },
        {
          word: 'infrastructure',
          phonetic: '/ˈɪnfrəstrʌktʃə(r)/',
          textbookRef: '人教版选择性必修二 Unit 4 P39',
          polysemyAndPos: 'n. 基础设施（慢行道、停车棚等）',
          wordFamily: 'infrastructural adj. 基础设施的',
          confusable: { pairs: 'infrastructure vs. architecture', mnemonic: 'infra-(底层)设施，archi-(主)建筑风格' },
          synonyms: 'facilities, framework, network',
          antonyms: 'superstructure',
          collocations: 'green infrastructure / bike infrastructure'
        },
        {
          word: 'log',
          phonetic: '/lɒɡ/',
          textbookRef: '人教版必修一 Unit 4 P52',
          polysemyAndPos: 'v. 打卡记录，登记；n. 原木；航海日志',
          wordFamily: 'logging n. 伐木；记录登记',
          confusable: { pairs: 'log vs. lag', mnemonic: 'log 是“记录日志”，lag 是“滞后落后”' },
          synonyms: 'record, register, track',
          antonyms: 'erase, skip',
          collocations: 'log daily trips / travel log'
        },
        {
          word: 'initiative',
          phonetic: '/ɪˈnɪʃətɪv/',
          textbookRef: '人教版选择性必修三 Unit 3 P31',
          polysemyAndPos: 'n. 倡议，新举措；主动性',
          wordFamily: 'initiate v. 发起；initial adj. 最初的',
          confusable: { pairs: 'initiative vs. incentive', mnemonic: 'initiative 是“主动举措倡议”，incentive 是“激励奖励措施”' },
          synonyms: 'campaign, program, measure',
          antonyms: 'passivity, inaction',
          collocations: 'campus initiative / take the initiative'
        },
        {
          word: 'sustainable',
          phonetic: '/səˈsteɪnəbl/',
          textbookRef: '人教版选择性必修三 Unit 3 P32',
          polysemyAndPos: 'adj. 可持续的，环保长久的',
          wordFamily: 'sustain v. 维持；sustainability n. 可持续性',
          confusable: { pairs: 'sustainable vs. attainable', mnemonic: 'sustain 持续维持，attain 获得实现' },
          synonyms: 'eco-friendly, enduring, green',
          antonyms: 'short-sighted, harmful',
          collocations: 'sustainable travel habits / long-term sustainability'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'During the event, participants logged daily walking or cycling trips via a mini-program while newly marked bike lanes near the south gate eased morning rush congestion.',
          zh: '活动期间，参与者通过小程序记录每日步行或骑行，南门附近新划设的非机动车道也有效缓解了早高峰拥堵。',
          segments: [
            { text: 'During the event,', role: 'modifier', label: '时间状语' },
            { text: 'participants logged daily walking or cycling trips via a mini-program', role: 'trunk', label: '主干分句1' },
            { text: 'while', role: 'connector', label: '并列对比连词（同时/而）' },
            { text: 'newly marked bike lanes near the south gate eased morning rush congestion.', role: 'clause', label: '并列分句2' }
          ],
          trunkSummary: 'participants logged trips while bike lanes eased congestion',
          modifierSummary: '时间状语 + via 方式短语 + 过去分词前置定语 newly marked',
          gaokaoGrammarPoint: 'while 表“与此同时”连接两个同步推进的动作场景，展现应用文紧凑句式。',
          miniDrill: {
            prompt: '句中的 newly marked 为何使用过去分词作前置定语？',
            answer: '因为车道是被画上标线的，表被动完成状态。',
            tip: '“副词 + 过去分词”作前置定语是应用文高级紧凑写法。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'The challenge drew an enthusiastic response, with nearly eighty percent of students choosing low-carbon transport and forming healthier morning habits.',
          zh: '这项挑战引发了热烈反响，近八成学生选择了低碳出行方式并养成了更健康的清晨习惯。',
          segments: [
            { text: 'The challenge drew an enthusiastic response,', role: 'trunk', label: '主干（主谓宾）' },
            { text: 'with nearly eighty percent of students', role: 'modifier', label: 'with 复合结构逻辑主语' },
            { text: 'choosing low-carbon transport and forming healthier morning habits.', role: 'modifier', label: '并列现在分词作宾补' }
          ],
          trunkSummary: 'The challenge drew an enthusiastic response',
          modifierSummary: 'with + 名词 + doing 复合结构作补充说明状语',
          gaokaoGrammarPoint: 'with 复合结构在应用文中用于量化呈现活动反响与成果。',
          miniDrill: {
            prompt: '将 with 复合结构改写为非限制性定语从句或独立句。',
            answer: 'nearly eighty percent of students chose low-carbon transport and formed healthier morning habits.',
            tip: '写作中灵活使用 with 复合结构可以避免连续流水账单句。'
          }
        }
      ],
      modelEssay: {
        en: `Dear Alex,

I am delighted to tell you about our Campus Green-Commute Challenge held last week, which aimed to raise public awareness of green living among students.

During the event, participants logged daily walking or cycling trips via a mini-program while newly marked bike lanes near the south gate eased morning rush congestion. In addition, an exhibition board in the main courtyard translated everyone's saved mileage into clear carbon-reduction figures. The challenge drew an enthusiastic response, with nearly eighty percent of students choosing low-carbon transport and forming healthier morning habits.

To keep this momentum going, I have suggested adding shaded bike racks and rewarding monthly green commuters with library priority passes. I hope you can join our next green week!

Yours,
Li Hua`,
        zh: `亲爱的亚历克斯：

我很高兴向你介绍上周我校举办的“校园绿色出行挑战周”活动，该活动旨在提升同学们的绿色生活意识。

活动期间，同学们通过小程序记录每日步行或骑行行程，同时南门旁新划设的自行车道缓解了早高峰拥堵。此外，主庭院的展板还将大家省下的里程换算成了直观的碳减排数字。这次挑战反响热烈，近八成学生选择了低碳出行并养成了更健康的晨间习惯。

为了延续这股势头，我建议增设带遮阳棚的停车架，并向月度绿色出行之星发放图书馆优先预约券。期待你下次也能加入我们的绿色活动周！

李华`
      },
      writingAnalysis: {
        promptBreakdown: '交际场景为回复英国交换生朋友 Alex 的询问邮件，文体为半正式校园活动反馈信。人称用第一人称，介绍上周活动与反响以一般过去时为主，提出后续建议用现在完成时或一般现在时/情态动词。需完整覆盖“活动举措—反响收获—改进建议”三大要点。',
        scoringCriteria: '第五档（13–15分）：要点齐备（举措2项以上+数据/反响+切实建议），灵活运用非限制性定语从句、with复合结构及“raise awareness / ease congestion / carbon-reduction”等生态高频搭配，语气友好得体。',
        highScoreExpressions: [
          'raise public awareness of green living（提高绿色生活意识）',
          'ease morning rush congestion（缓解早高峰拥堵）',
          'draw an enthusiastic response（收获热烈反响）',
          'keep this momentum going（延续这一良好势头）'
        ],
        modelEssay: {
          en: `Dear Alex,

I am delighted to tell you about our Campus Green-Commute Challenge held last week, which aimed to raise public awareness of green living among students.

During the event, participants logged daily walking or cycling trips via a mini-program while newly marked bike lanes near the south gate eased morning rush congestion. In addition, an exhibition board in the main courtyard translated everyone's saved mileage into clear carbon-reduction figures. The challenge drew an enthusiastic response, with nearly eighty percent of students choosing low-carbon transport and forming healthier morning habits.

To keep this momentum going, I have suggested adding shaded bike racks and rewarding monthly green commuters with library priority passes. I hope you can join our next green week!

Yours,
Li Hua`,
          zh: `亲爱的亚历克斯：

我很高兴向你介绍上周我校举办的“校园绿色出行挑战周”活动，该活动旨在提升同学们的绿色生活意识。

活动期间，同学们通过小程序记录每日步行或骑行行程，同时南门旁新划设的自行车道缓解了早高峰拥堵。此外，主庭院的展板还将大家省下的里程换算成了直观的碳减排数字。这次挑战反响热烈，近八成学生选择了低碳出行并养成了更健康的晨间习惯。

为了延续这股势头，我建议增设带遮阳棚的停车架，并向月度绿色出行之星发放图书馆优先预约券。期待你下次也能加入我们的绿色活动周！

李华`
        }
      },
      templateFramework: [
        {
          part: '第一段：点明来意与活动宗旨',
          goal: '礼貌回应 Alex 来信，简明交代活动时间及绿色出行初衷',
          pattern: 'I am delighted to share details about..., which aimed to...',
          sample: 'I am delighted to tell you about our Campus Green-Commute Challenge held last week, which aimed to raise public awareness of green living among students.'
        },
        {
          part: '第二段：举措呈现与学生反响',
          goal: '列举2项具象举措（打卡+车道/碳排展板），用 with 复合结构点出收获',
          pattern: 'During the event, participants... while... The challenge drew an enthusiastic response, with...',
          sample: 'The challenge drew an enthusiastic response, with nearly eighty percent of students choosing low-carbon transport and forming healthier morning habits.'
        },
        {
          part: '第三段：后续改进建议与祝愿',
          goal: '结合设施/激励机制提出1–2条可行建议并致以期待',
          pattern: 'To keep this momentum going, I have suggested + doing... I hope...',
          sample: 'To keep this momentum going, I have suggested adding shaded bike racks and rewarding monthly green commuters with library priority passes.'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 环保交通措施',
          source: '学校采取切实举措改善慢行基础设施以遏制校园周边的交通拥堵。',
          reference: 'Our school took immediate measures to improve pedestrian infrastructure so as to curb traffic congestion around campus.',
          keyPoints: [
            { label: 'take immediate measures to curb', patterns: ['immediate measures', 'curb'] }
          ]
        },
        {
          directionLabel: '汉译英 · 绿色生活方式',
          source: '我们应当在日常便利与生态保护之间取得平衡，为后代留下更洁净的地球。',
          reference: 'We should strike a balance between convenience and ecology, leaving a cleaner planet for future generations.',
          keyPoints: [
            { label: 'strike a balance between convenience and ecology', patterns: ['strike a balance'] },
            { label: 'leave a cleaner planet for future generations', patterns: ['cleaner planet'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 11 - 09: Continuation Writing (charity_community)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s11_09',
      sectionKey: 'continuation_writing',
      topicKey: 'charity_community',
      title: 'A Midnight Power Outage Inside a Rural Train Waiting Hall',
      stem_text: `第二节 读后续写（满分25分）

阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

November sleet tapped steadily against the tall windows of Qingshan County Railway Station. After finishing a regional debate competition in the provincial capital, I sat on a cold metal bench in the small waiting hall, hugging my backpack and hoping the midnight slow train home would arrive on schedule.

Around me, scarcely twenty passengers waited in quiet weariness. Across the aisle, an elderly woman in a quilted jacket kept glancing anxiously at her old wristwatch while clutching a small plastic pillbox. Two seats down, a young mother rocked a restless toddler wrapped in a thick blanket. At the far corner, the lone night attendant, Uncle Zhou, was sweeping muddy footprints from the tiled floor.

Suddenly, a sharp crack echoed outside as wind whipped a heavy tree branch against a power line. Within a second, every overhead lamp blinked out, leaving the waiting hall swallowed in pitch darkness. Even the glowing timetable board vanished.

A muffled gasp rose from the benches, quickly followed by the toddler's frightened wail. "Don't panic! Everyone stay seated!" Uncle Zhou's steady voice cut through the dark, accompanied by the metallic click of an old brass flashlight. A narrow beam trembled across the floor, illuminating worried faces and damp coats.

"My train isn't due for two hours, and the heating just died," muttered a man near the door. Worse still, the elderly woman whispered nervously that she needed warm water to take her blood-pressure pill at midnight, yet the electric water boiler had gone dead.

My hand brushed the side pocket of my backpack. Inside were a fully charged power bank, a small USB reading light I always brought for late-night study, and—thanks to my mother's insistence before I left—a thermos of hot brown-sugar ginger tea and two spare paper cups. At the ticket window, Uncle Zhou looked out at the sleet, clearly stretched thin trying to check phone alerts from the dispatch desk while keeping passengers calm.

注意：
1. 续写词数应为 150 个左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
Gathering our courage, the station attendant and I began organizing the cramped waiting hall by flashlight.
________________________________________________________________________________
________________________________________________________________________________

Paragraph 2:
When the station lights finally flickered back on around two in the morning, nobody rushed to leave.
________________________________________________________________________________
________________________________________________________________________________`,
      sentences: [
        {
          id: 's_1',
          en: 'Within a second, every overhead lamp blinked out, leaving the waiting hall swallowed in pitch darkness.',
          zh: '转眼间，头顶所有照明灯一齐熄灭，候车厅陷入伸手不见五指的漆黑之中。',
          highlightWords: ['blinked out', 'swallowed', 'pitch']
        },
        {
          id: 's_2',
          en: 'A narrow beam trembled across the floor, illuminating worried faces and damp coats.',
          zh: '一道细窄的光柱在地面上微微晃动，照亮了一张张焦急的脸庞和潮湿的外套。',
          highlightWords: ['beam', 'illuminating']
        },
        {
          id: 's_3',
          en: 'I plugged my portable LED strip into the power bank and hung it above the center bench, instantly softening the shadows into a warm yellow circle.',
          zh: '我将便携小灯插上充电宝挂在中央长椅上方，瞬间把浓重的暗影柔化成了一圈暖黄色光晕。',
          highlightWords: ['portable', 'softening']
        },
        {
          id: 's_4',
          en: 'Uncapping the thermos, I poured steaming ginger tea into a paper cup and carefully handed it to the elderly woman so she could take her medicine on time.',
          zh: '拧开保温杯，我倒出一纸杯冒着热气的姜茶，小心翼翼地递给那位老奶奶，好让她按时服药。',
          highlightWords: ['uncapping', 'steaming']
        },
        {
          id: 's_5',
          en: 'Moved by the gesture, another traveler pulled a bag of tangerines from his suitcase and passed them quietly along the row.',
          zh: '被这一举动触动，另一名旅客从行李箱里掏出一袋砂糖橘，沿着座椅一排排轻声传递开来。',
          highlightWords: ['gesture', 'passed']
        },
        {
          id: 's_6',
          en: 'That storm-bound station taught me that even the smallest light can turn strangers into caring neighbors.',
          zh: '那座被风雪困住的小站教会我，哪怕最微弱的一束光，也能让陌生人变成彼此关照的邻里。',
          highlightWords: ['storm-bound', 'caring']
        }
      ],
      vocabNetwork: [
        {
          word: 'illuminate',
          phonetic: '/ɪˈluːmɪneɪt/',
          textbookRef: '人教版选择性必修三 Unit 1 P8',
          polysemyAndPos: 'v. 照亮，照明；阐明（道理）',
          wordFamily: 'illumination n. 照明，启发；illuminated adj. 被照亮的',
          confusable: { pairs: 'illuminate vs. eliminate', mnemonic: 'il-lumin(光)=照亮；e-limin(门槛)=赶出门外→消除' },
          synonyms: 'light up, brighten, clarify',
          antonyms: 'darken, obscure',
          collocations: 'illuminate worried faces / illuminate the hall'
        },
        {
          word: 'anxiously',
          phonetic: '/ˈæŋkʃəsli/',
          textbookRef: '人教版必修一 Welcome Unit P4',
          polysemyAndPos: 'adv. 焦急地，忧虑地',
          wordFamily: 'anxious adj. 焦虑的；anxiety n. 焦虑',
          confusable: { pairs: 'anxious vs. eager', mnemonic: 'anxious 侧重“担忧不安”，eager 侧重“热切渴望”' },
          synonyms: 'nervously, uneasily, restlessly',
          antonyms: 'calmly, serenely',
          collocations: 'glance anxiously / wait anxiously'
        },
        {
          word: 'muffled',
          phonetic: '/ˈmʌfld/',
          textbookRef: '人教版选择性必修四 Unit 2 P18',
          polysemyAndPos: 'adj. 声音低沉模糊的，被捂住的',
          wordFamily: 'muffle v. 抑制（声音）；裹住',
          confusable: { pairs: 'muffled vs. puzzled', mnemonic: 'muffled 形容声音被闷住低沉，puzzled 形容神情困惑' },
          synonyms: 'muted, faint, stifled',
          antonyms: 'loud, piercing',
          collocations: 'muffled gasp / muffled footsteps'
        },
        {
          word: 'extend',
          phonetic: '/ɪkˈstend/',
          textbookRef: '人教版必修三 Unit 2 P16',
          polysemyAndPos: 'v. 伸出（援手），传递（温暖）；延伸，延长',
          wordFamily: 'extension n. 延伸；extensive adj. 广泛的',
          confusable: { pairs: 'extend vs. intend', mnemonic: 'ex-(向外)伸手传递；in-(向内)心里打算' },
          synonyms: 'offer, reach out, stretch',
          antonyms: 'withhold, withdraw',
          collocations: 'extend a helping hand / extend warmth'
        },
        {
          word: 'uplift',
          phonetic: '/ˌʌpˈlɪft/',
          textbookRef: '人教版选择性必修二 Unit 2 P20',
          polysemyAndPos: 'v. 振奋（精神），鼓舞；抬高',
          wordFamily: 'uplifting adj. 令人振奋的',
          confusable: { pairs: 'uplift vs. upset', mnemonic: 'up+lift(向上举)=振奋鼓舞；up+set=心烦翻覆' },
          synonyms: 'cheer, inspire, raise',
          antonyms: 'depress, dampen',
          collocations: 'uplift everyone’s spirits / uplifting gesture'
        },
        {
          word: 'gratitude',
          phonetic: '/ˈɡrætɪtjuːd/',
          textbookRef: '人教版必修三 Unit 1 P5',
          polysemyAndPos: 'n. 感恩，谢意',
          wordFamily: 'grateful adj. 感激的；gratefully adv. 感激地',
          confusable: { pairs: 'gratitude vs. attitude', mnemonic: 'grat(感激)+itude=感恩之心；att(倾向)+itude=态度' },
          synonyms: 'thankfulness, appreciation',
          antonyms: 'ingratitude, indifference',
          collocations: 'express heartfelt gratitude / in gratitude'
        },
        {
          word: 'huddle',
          phonetic: '/ˈhʌdl/',
          textbookRef: '人教版选择性必修四 Unit 3 P31',
          polysemyAndPos: 'v. 蜷缩，挤在一起（取暖/商议）；n. 一堆',
          wordFamily: 'huddled adj. 依偎挤在一起的',
          confusable: { pairs: 'huddle vs. hurdle', mnemonic: 'huddle 挤在一起取暖，hurdle 是跨栏障碍' },
          synonyms: 'cluster, crowd together, nestle',
          antonyms: 'scatter, disperse',
          collocations: 'huddle together / huddle under a blanket'
        },
        {
          word: 'cherish',
          phonetic: '/ˈtʃerɪʃ/',
          textbookRef: '人教版必修三 Unit 1 P10',
          polysemyAndPos: 'v. 珍视，怀抱（善意/回忆）',
          wordFamily: 'cherished adj. 珍爱的',
          confusable: { pairs: 'cherish vs. perish', mnemonic: 'ch 开头的 cherish 是“珍爱呵护”，p 开头的 perish 是“消亡枯萎”' },
          synonyms: 'treasure, value, hold dear',
          antonyms: 'neglect, forget',
          collocations: 'cherish small kindness / cherish the memory'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'I plugged my portable LED strip into the power bank and hung it above the center bench, instantly softening the shadows into a warm yellow circle.',
          zh: '我把便携 LED 小灯插上充电宝挂在中央长椅上方，瞬间把浓重的暗影柔化成了一圈暖黄色的光晕。',
          segments: [
            { text: 'I plugged my portable LED strip into the power bank and hung it above the center bench,', role: 'trunk', label: '并列谓语主干' },
            { text: 'instantly softening the shadows into a warm yellow circle.', role: 'modifier', label: '现在分词短语作自然结果状语' }
          ],
          trunkSummary: 'I plugged my LED strip and hung it above the bench',
          modifierSummary: '现在分词 softening 作结果状语，画面感极强',
          gaokaoGrammarPoint: '读后续写高分结构：精准连贯动作（plugged... and hung...）+ 现在分词光影氛围渲染（instantly softening...）。',
          miniDrill: {
            prompt: 'hung 作为 hang（悬挂）的过去式与“绞死”含义时有何不同？',
            answer: '表示“悬挂”时过去式和过去分词均为 hung；表示“绞死”时为规则变化 hanged。',
            tip: '口诀：悬挂用 hung，上吊用 hanged。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Uncapping the thermos, I poured steaming ginger tea into a paper cup and carefully handed it to the elderly woman so she could take her medicine on time.',
          zh: '拧开保温杯，我倒出一纸杯冒着热气的姜茶，小心翼翼地递给那位老奶奶，好让她按时服药。',
          segments: [
            { text: 'Uncapping the thermos,', role: 'modifier', label: '现在分词作先发动作状语' },
            { text: 'I poured steaming ginger tea into a paper cup and carefully handed it to the elderly woman', role: 'trunk', label: '并列谓语主干' },
            { text: 'so she could take her medicine on time.', role: 'clause', label: 'so引导目的状语从句' }
          ],
          trunkSummary: 'I poured ginger tea and handed it to the elderly woman',
          modifierSummary: 'Uncapping 分词连续动作链 + so 目的状语从句',
          gaokaoGrammarPoint: '句首现在分词与主句动作紧接发生（uncap→pour→hand），形成读后续写“动作三连链”。',
          miniDrill: {
            prompt: '为什么 Uncapping 用现在分词而不用过去分词 Uncapped？',
            answer: '因为主语 I 主动执行“拧开杯盖”的动作。',
            tip: '句首动作链若为主语主动发出，统一用 V-ing；若为被动状态用 V-ed。'
          }
        }
      ],
      modelEssay: {
        en: `Gathering our courage, the station attendant and I began organizing the cramped waiting hall by flashlight. I plugged my small USB light into the power bank and hung it above the center bench, instantly softening the shadows into a warm yellow circle. Uncapping the thermos, I poured steaming ginger tea into a paper cup and carefully handed it to the elderly woman so she could take her medicine on time. Soon Uncle Zhou fetched extra fleece blankets from the duty room for the young mother and her child. Moved by the gesture, another traveler pulled a bag of tangerines from his suitcase and passed them quietly along the row, uplifting everyone's spirits as sleet tapped outside.

When the station lights finally flickered back on around two in the morning, nobody rushed to leave. People blinked gently at the brightness, still huddled together sharing warm jokes and leftover fruit until the distant train whistle echoed across the valley. Before boarding, the elderly woman pressed my hands in heartfelt gratitude, and the little boy waved sleepily from his mother's shoulder. Stepping onto the train, I watched the station lights shrink behind me, realizing that kindness passed on through everyday acts can turn any cold hall of strangers into caring neighbors.`,
        zh: `鼓起勇气后，站务员周叔叔和我借着手电筒的光开始照料起这间拥挤的候车厅。我把随身携带的 USB 小灯插上充电宝挂在中央长椅上方，瞬间把浓重的暗影柔化成了一圈暖黄色的光晕。拧开保温杯，我倒出一纸杯冒着热气的红糖姜茶，小心递给老奶奶好让她按时服下药片。很快周叔叔又从值班室抱来备用的抓绒毯，盖在年轻母亲和幼儿身上。被这份善意触动，另一名旅客从行李箱拿出一袋橘子沿排轻声分给大家，屋外雨雪敲窗，屋内众人却备受鼓舞。

当凌晨两点左右车站灯光终于闪烁着重新亮起时，没有一个人急着散开。大家在柔和的光亮里轻轻眨眼，依旧围坐在一起分享着暖心的趣事和剩下的水果，直到山谷远处传来列车汽笛声。上车前，老奶奶紧握我的双手表达由衷的谢意，小男孩也趴在妈妈肩头困倦地朝我挥手。踏上车厢后，我望着身后渐远的小站灯光，明白通过日常点滴善举传递出的温暖，足以让任何一间冰冷候车室里的陌生人成为彼此关照的邻里。`
      },
      writingAnalysis: {
        promptBreakdown: '原文刻画了一个暴风雪夜乡村小站突发断电的困境：人物包括第一人称叙述者（刚刚参加完辩论赛的学生）、站务员周叔叔、急需热水吃药的老奶奶、抱着哭闹幼童的年轻母亲，以及背包里的关键伏笔道具（满电充电宝、USB小灯、母亲塞进的热姜茶与纸杯）。续写第一段须紧扣“打着手电筒一起安顿拥挤候车厅”，让伏笔道具全部落地并带动他人互助；第二段须紧扣“凌晨两点来电后众人未急着离开”，凸显温情联结、离别致谢与主题升华。',
        continuationLogic: {
          para1Lead: 'Gathering our courage, the station attendant and I began organizing the cramped waiting hall by flashlight.',
          para1Beats: [
            '用充电宝+USB小灯在中央长椅上方点亮暖光，稳定惊慌情绪',
            '用热姜茶和纸杯帮老奶奶按时服下血压药（精准回收前文伏笔）',
            '周叔叔拿来备用毛毯照顾母子，引发其他乘客拿出水果/食物共享，气氛由冷转暖'
          ],
          para2Lead: 'When the station lights finally flickered back on around two in the morning, nobody rushed to leave.',
          para2Beats: [
            '灯光恢复瞬间大家不舍得分散，继续围坐聊天等待列车到来',
            '列车进站临别前，老奶奶握手工致谢、幼童挥手告别，呼应温暖互动',
            '登上列车回望站台灯光，点明“微光善意把陌生人化作关照邻里”的主题升华'
          ],
          emotionalArc: '惊慌焦虑（断电严寒）→ 主动协同与暖意流淌（点亮小灯、分享姜茶与毯子）→ 依依惜别与心灵余温（来电不舍散开、列车启程升华）',
          conflictResolution: '物理困境（黑暗、寒冷、无热水吃药）由随身微光小灯、热姜茶与站务毛毯化解；心理疏离与恐慌在陌生人接力分享中消融。'
        },
        modelEssay: {
          en: `Gathering our courage, the station attendant and I began organizing the cramped waiting hall by flashlight. I plugged my small USB light into the power bank and hung it above the center bench, instantly softening the shadows into a warm yellow circle. Uncapping the thermos, I poured steaming ginger tea into a paper cup and carefully handed it to the elderly woman so she could take her medicine on time. Soon Uncle Zhou fetched extra fleece blankets from the duty room for the young mother and her child. Moved by the gesture, another traveler pulled a bag of tangerines from his suitcase and passed them quietly along the row, uplifting everyone's spirits as sleet tapped outside.

When the station lights finally flickered back on around two in the morning, nobody rushed to leave. People blinked gently at the brightness, still huddled together sharing warm jokes and leftover fruit until the distant train whistle echoed across the valley. Before boarding, the elderly woman pressed my hands in heartfelt gratitude, and the little boy waved sleepily from his mother's shoulder. Stepping onto the train, I watched the station lights shrink behind me, realizing that kindness passed on through everyday acts can turn any cold hall of strangers into caring neighbors.`,
          zh: `鼓起勇气后，站务员周叔叔和我借着手电筒的光开始照料起这间拥挤的候车厅。我把随身携带的 USB 小灯插上充电宝挂在中央长椅上方，瞬间把浓重的暗影柔化成了一圈暖黄色的光晕。拧开保温杯，我倒出一纸杯冒着热气的红糖姜茶，小心递给老奶奶好让她按时服下药片。很快周叔叔又从值班室抱来备用的抓绒毯，盖在年轻母亲和幼儿身上。被这份善意触动，另一名旅客从行李箱拿出一袋橘子沿排轻声分给大家，屋外雨雪敲窗，屋内众人却备受鼓舞。

当凌晨两点左右车站灯光终于闪烁着重新亮起时，没有一个人急着散开。大家在柔和的光亮里轻轻眨眼，依旧围坐在一起分享着暖心的趣事和剩下的水果，直到山谷远处传来列车汽笛声。上车前，老奶奶紧握我的双手表达由衷的谢意，小男孩也趴在妈妈肩头困倦地朝我挥手。踏上车厢后，我望着身后渐远的小站灯光，明白通过日常点滴善举传递出的温暖，足以让任何一间冰冷候车室里的陌生人成为彼此关照的邻里。`
        }
      },
      c2eDrills: [
        {
          directionLabel: '汉译英 · 社区互助升华',
          source: '通过日常点滴善举传递温暖，能够让陌生人变成彼此关照的邻里。',
          reference: 'Passing on warmth through everyday acts can turn strangers into caring neighbors.',
          keyPoints: [
            { label: 'pass on warmth through everyday acts', patterns: ['warmth', 'everyday acts'] },
            { label: 'turn strangers into caring neighbors', patterns: ['caring neighbors'] }
          ]
        },
        {
          directionLabel: '汉译英 · 感谢与正向影响',
          source: '老人紧紧握住我的手表达由衷的感谢，这微小的一晚给身边的人带来了持久改变。',
          reference: 'The elderly woman pressed my hands to express heartfelt gratitude, as that quiet night made a lasting difference to those around us.',
          keyPoints: [
            { label: 'express heartfelt gratitude', patterns: ['heartfelt gratitude'] },
            { label: 'make a lasting difference', patterns: ['lasting difference'] }
          ]
        }
      ]
    }
  ]
};

const set12 = {
  paper_year: '2024',
  paper_region: '湖北名校联考模拟卷（四）',
  source_file_name: '2024年湖北名校联考模拟卷（四）英语精编卷.docx',
  passages: [
    // =========================================================================
    // SET 12 - 01: Reading A (history_archaeology)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_01',
      sectionKey: 'reading_a',
      topicKey: 'history_archaeology',
      title: 'Museum Tactile Exhibits Designed for Visually Impaired Visitors',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

**Hands on History: Tactile Galleries at the Yangtze Heritage Museum**

"Please do not touch" is the rule in most exhibition halls, yet the newly opened Tactile Wing at the Yangtze Heritage Museum welcomes visitors to read ancient civilization through their fingertips. Designed specifically for visually impaired guests—and open to all curious learners—the wing showcases four touchable stations accompanied by Braille labels and smart audio pens.

**Gallery A: Echoes of Chu Bronze Bells**
Visitors handle 1:1 resin-and-bronze replicas of Warring States chime bells cast from 3D laser scans of the unearthed originals. Lightly striking two different spots on a bell's lower rim demonstrates how ancient craftsmen engineered each bell to produce two distinct musical tones.
• Guided touch session: 10:00 a.m. & 2:30 p.m. daily

**Gallery B: Raised-Relief Oracle Bone Inscriptions**
Enlarged terracotta slabs reproduce early Chinese pictographs carved into tortoise shells more than three millennia ago. By tracing the grooved strokes for "river," "grain," and "sun," guests sense how everyday observation evolved into written characters.
• Includes embossed tactile booklets to take home

**Gallery C: Silk Looms & Raised Brocade Patterns**
A half-scale wooden Chu-style weaving frame lets hands feel tightly stretched warp threads and intricate phoenix motifs raised in thick silk relief. Volunteers explain how dyed mineral pigments survived underground for centuries.
• Open continuous access; cotton gloves unnecessary (hand-sanitizing station at entrance)

**Gallery D: Kiln Fragments Through the Dynasties**
This station displays authentic, sturdy ceramic shards from Tang celadon bowls to Ming blue-and-white jars—carefully smoothed along broken edges for safe handling. Guests compare firing thickness, glaze smoothness, and carved lotus petals across eras.
• Max 6 visitors per table at a time for quiet pacing

**Visitor Information:**
Admission to the Tactile Wing is free with a standard museum ticket. Tactile audio pens and guide-dog water bowls are available at the East Desk. Groups of five or more visually impaired visitors may reserve a free specialist docent 48 hours ahead at access@yangtzemuseum.org.

21. What is special about the chime bell replicas in Gallery A?
A. They are the original Warring States relics unearthed in Hubei.
B. Striking different points on one bell yields two separate tones.
C. Visitors must wear thick cotton gloves before tapping them.
D. They are displayed only during weekend afternoon sessions.

22. Which gallery allows visitors to examine genuine historical fragments rather than replicas?
A. Gallery A.
B. Gallery B.
C. Gallery C.
D. Gallery D.

23. What service requires an advance email reservation 48 hours ahead?
A. Borrowing a smart tactile audio pen at the East Desk.
B. Taking home an embossed oracle-bone booklet.
C. Booking a specialist docent for a group of five or more visually impaired guests.
D. Entering the Tactile Wing with a guide dog.`,
      sentences: [
        {
          id: 's_1',
          en: 'Designed specifically for visually impaired guests—and open to all curious learners—the wing showcases four touchable stations accompanied by Braille labels and smart audio pens.',
          zh: '该展区专为视障观众设计，同时也向所有充满好奇心的学习者开放，设有四个可触摸展台，配有盲文标签与智能语音笔。',
          highlightWords: ['impaired', 'showcases', 'Braille']
        },
        {
          id: 's_2',
          en: 'Visitors handle 1:1 resin-and-bronze replicas of Warring States chime bells cast from 3D laser scans of the unearthed originals.',
          zh: '观众可以触摸按出土战国编钟1:1比例通过三维激光扫描翻制的树脂青铜复刻件。',
          highlightWords: ['replicas', 'unearthed']
        },
        {
          id: 's_3',
          en: 'By tracing the grooved strokes for "river," "grain," and "sun," guests sense how everyday observation evolved into written characters.',
          zh: '通过指尖描摹“川”“禾”“日”的凹刻笔画，来宾能体会古人日常观察如何演变为文字符号。',
          highlightWords: ['grooved', 'evolved']
        },
        {
          id: 's_4',
          en: 'This station displays authentic, sturdy ceramic shards from Tang celadon bowls to Ming blue-and-white jars—carefully smoothed along broken edges for safe handling.',
          zh: '该展台陈列着从唐代青瓷碗到明代青花罐的真实坚固瓷片——残缺边缘均经过细致打磨以便安全触摸。',
          highlightWords: ['authentic', 'shards', 'smoothed']
        },
        {
          id: 's_5',
          en: 'Groups of five or more visually impaired visitors may reserve a free specialist docent 48 hours ahead by email.',
          zh: '五人及以上的视障参观团体可提前48小时通过邮件免费预约专业讲解员。',
          highlightWords: ['reserve', 'docent']
        }
      ],
      vocabNetwork: [
        {
          word: 'tactile',
          phonetic: '/ˈtæktaɪl/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'adj. 触觉的，可触摸感知的',
          wordFamily: 'tact n. 机智体谅；intact adj. 完好无损的',
          confusable: { pairs: 'tactile vs. fragile', mnemonic: 'tact(触碰)+ile=可触摸的；frag(碎)+ile=易碎的' },
          synonyms: 'touchable, palpable, sensory',
          antonyms: 'intangible, untouchable',
          collocations: 'tactile exhibits / tactile audio pens'
        },
        {
          word: 'replica',
          phonetic: '/ˈreplɪkə/',
          textbookRef: '人教版选择性必修三 Unit 1 P5',
          polysemyAndPos: 'n. 精确复制品，仿制品（博物馆等比例复刻）',
          wordFamily: 'replicate v. 复制，复现；replication n. 复制',
          confusable: { pairs: 'replica vs. relic', mnemonic: 'replica 是高仿“复制品”，relic 是出土“历史遗物/文物”' },
          synonyms: 'reproduction, model, duplicate',
          antonyms: 'original, prototype',
          collocations: '1:1 bronze replicas / authentic replica'
        },
        {
          word: 'unearthed',
          phonetic: '/ʌnˈɜːθt/',
          textbookRef: '人教版必修二 Unit 1 P4',
          polysemyAndPos: 'adj. 出土的，发掘出的；v. 掘出，揭露（unearth 的分词）',
          wordFamily: 'unearth v. 发掘，揭开；earth n. 泥土',
          confusable: { pairs: 'unearth vs. bury', mnemonic: 'un-(去除)+earth(泥土)=从土里挖出来' },
          synonyms: 'excavated, uncovered, dug up',
          antonyms: 'buried, concealed',
          collocations: 'unearthed originals / unearth ancient relics'
        },
        {
          word: 'inscription',
          phonetic: '/ɪnˈskrɪpʃn/',
          textbookRef: '人教版必修一 Unit 5 P62',
          polysemyAndPos: 'n. 铭文，碑文，甲骨刻辞',
          wordFamily: 'inscribe v. 雕刻，题写；script n. 书写体',
          confusable: { pairs: 'inscription vs. description', mnemonic: 'in-+script(刻写里面)=铭文刻辞；de-+script=描写' },
          synonyms: 'engraving, carving, writing',
          antonyms: 'blankness',
          collocations: 'oracle bone inscriptions / bronze inscription'
        },
        {
          word: 'intricate',
          phonetic: '/ˈɪntrɪkət/',
          textbookRef: '人教版选择性必修三 Unit 1 P7',
          polysemyAndPos: 'adj. 错综复杂的，精致繁复的',
          wordFamily: 'intricately adv. 精细繁复地；intricacy n. 精巧复杂',
          confusable: { pairs: 'intricate vs. delicate', mnemonic: 'intricate 侧重线条/结构“繁复精巧”，delicate 侧重质地“纤细脆弱”' },
          synonyms: 'elaborate, complex, detailed',
          antonyms: 'plain, simple',
          collocations: 'intricate patterns / intricate craftsmanship'
        },
        {
          word: 'authentic',
          phonetic: '/ɔːˈθentɪk/',
          textbookRef: '人教版选择性必修二 Unit 3 P26',
          polysemyAndPos: 'adj. 真正的，原件的，地道可靠的',
          wordFamily: 'authenticity n. 真实性；authenticate v. 鉴定真伪',
          confusable: { pairs: 'authentic vs. artificial', mnemonic: 'authentic 为“真迹原汁原味”，artificial 为“人造仿制”' },
          synonyms: 'genuine, real, original',
          antonyms: 'fake, counterfeit',
          collocations: 'authentic ceramic shards / authentic historical records'
        },
        {
          word: 'pigment',
          phonetic: '/ˈpɪɡmənt/',
          textbookRef: '人教版选择性必修三 Unit 1 P3',
          polysemyAndPos: 'n. 颜料，天然色素',
          wordFamily: 'pigmentation n. 色素沉着',
          confusable: { pairs: 'pigment vs. fragment', mnemonic: 'pigment 是“着色颜料”，fragment 是“陶瓷碎片”' },
          synonyms: 'dye, coloring, tint',
          antonyms: 'bleach',
          collocations: 'mineral pigments / natural pigment'
        },
        {
          word: 'docent',
          phonetic: '/ˈdəʊsnt/',
          textbookRef: '人教版选择性必修四 Unit 5 P55',
          polysemyAndPos: 'n. 博物馆义务讲解员，导览员',
          wordFamily: 'docentry n. 导览讲解服务',
          confusable: { pairs: 'docent vs. decent', mnemonic: 'doc(教导)+ent=博物馆讲解员；decent 意为“体面的/像样的”' },
          synonyms: 'museum guide, interpreter',
          antonyms: 'visitor',
          collocations: 'specialist docent / reserve a docent'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Designed specifically for visually impaired guests—and open to all curious learners—the wing showcases four touchable stations accompanied by Braille labels and smart audio pens.',
          zh: '该展厅专为视障观众打造，并向所有好奇的学习者开放，呈现了四个可触摸展台，配有盲文标签与智能语音导览笔。',
          segments: [
            { text: 'Designed specifically for visually impaired guests—and open to all curious learners—', role: 'modifier', label: '过去分词短语与形容词短语并列作状语' },
            { text: 'the wing showcases four touchable stations', role: 'trunk', label: '主干（主谓宾）' },
            { text: 'accompanied by Braille labels and smart audio pens.', role: 'modifier', label: '过去分词短语作后置定语' }
          ],
          trunkSummary: 'the wing showcases four touchable stations',
          modifierSummary: '句首被动定位修饰 + 句尾 accompanied by 后置定语',
          gaokaoGrammarPoint: 'Designed... 与 accompanied... 均以主语 the wing / 宾语 stations 为被动承受者使用过去分词。',
          miniDrill: {
            prompt: '句末 accompanied by 中的逻辑主语是谁？',
            answer: 'four touchable stations（四个可触摸展台配有盲文标签和语音笔）。',
            tip: '紧跟名词后的过去分词短语就近修饰该名词。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Lightly striking two different spots on a bell\'s lower rim demonstrates how ancient craftsmen engineered each bell to produce two distinct musical tones.',
          zh: '轻敲钟体下沿的两个不同位置，便可直观感受古代工匠如何设计出“一钟双音”的精密结构。',
          segments: [
            { text: 'Lightly striking two different spots on a bell\'s lower rim', role: 'trunk', label: '动名词短语作主语' },
            { text: 'demonstrates', role: 'trunk', label: '单数谓语动词' },
            { text: 'how ancient craftsmen engineered each bell to produce two distinct musical tones.', role: 'clause', label: 'how引导宾语从句' }
          ],
          trunkSummary: 'Striking two spots demonstrates how craftsmen engineered each bell',
          modifierSummary: '动名词主语 + how 宾语从句 + 不定式目的状语',
          gaokaoGrammarPoint: '动名词短语作主语时，谓语动词必须用第三人称单数 demonstrates。',
          miniDrill: {
            prompt: 'spots 是复数，为何后面谓语动词用单数 demonstrates？',
            answer: '因为真正的主语是动名词短语 Lightly striking...（敲击这个动作），属于单数概念。',
            tip: '找准动名词核心词，勿被其中包含的复数名词干扰主谓一致。'
          }
        }
      ],
      questions: [
        {
          qNo: '21',
          score: 2.5,
          typeTag: '细节理解题',
          stem: 'What is special about the chime bell replicas in Gallery A?',
          options: [
            'A. They are the original Warring States relics unearthed in Hubei.',
            'B. Striking different points on one bell yields two separate tones.',
            'C. Visitors must wear thick cotton gloves before tapping them.',
            'D. They are displayed only during weekend afternoon sessions.'
          ],
          answer: 'B',
          evidenceQuote: 'Lightly striking two different spots on a bell\'s lower rim demonstrates how ancient craftsmen engineered each bell to produce two distinct musical tones.',
          paraphraseMap: 'two different spots → different points; two distinct musical tones → two separate tones',
          distractors: 'A 原文明确是 1:1 复刻件而非出土原件；C 展区C提及无需戴棉手套；D 每天上下午均有。',
          analysis: '由 Gallery A 第二句可知，轻敲钟体下沿两个不同部位能让一口钟发出两个不同的乐音（一钟双音），选 B。'
        },
        {
          qNo: '22',
          score: 2.5,
          typeTag: '细节定位题',
          stem: 'Which gallery allows visitors to examine genuine historical fragments rather than replicas?',
          options: [
            'A. Gallery A.',
            'B. Gallery B.',
            'C. Gallery C.',
            'D. Gallery D.'
          ],
          answer: 'D',
          evidenceQuote: 'Gallery D: Kiln Fragments Through the Dynasties — This station displays authentic, sturdy ceramic shards from Tang celadon bowls to Ming blue-and-white jars',
          paraphraseMap: 'authentic, sturdy ceramic shards → genuine historical fragments',
          distractors: 'A 为树脂青铜复刻件；B 为放大陶板复刻甲骨文；C 为半比例木质织机复原模型。',
          analysis: 'Gallery D 明确标注展出的是唐明各代的真实陶瓷碎片（authentic, sturdy ceramic shards），边角已打磨安全可供触摸，选 D。'
        },
        {
          qNo: '23',
          score: 2.5,
          typeTag: '细节查找题',
          stem: 'What service requires an advance email reservation 48 hours ahead?',
          options: [
            'A. Borrowing a smart tactile audio pen at the East Desk.',
            'B. Taking home an embossed oracle-bone booklet.',
            'C. Booking a specialist docent for a group of five or more visually impaired guests.',
            'D. Entering the Tactile Wing with a guide dog.'
          ],
          answer: 'C',
          evidenceQuote: 'Groups of five or more visually impaired visitors may reserve a free specialist docent 48 hours ahead at access@yangtzemuseum.org.',
          paraphraseMap: 'reserve... 48 hours ahead at access@yangtzemuseum.org → advance email reservation 48 hours ahead',
          distractors: 'A 在东服务台直接领取；B 为 B 馆直接赠送；D 导盲犬水碗现场提供无需邮件预约。',
          analysis: '末段最后一句指出五人及以上视障参观团体可提前48小时发邮件预约免费专业讲解员，选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 文物保护与文明记忆',
          source: '这些精心保存的文物见证了数个世纪以来的文明交流。',
          reference: 'These carefully preserved artifacts bear witness to centuries of cultural exchange.',
          keyPoints: [
            { label: 'bear witness to', patterns: ['bear witness to'] }
          ]
        },
        {
          directionLabel: '汉译英 · 历史复原工作',
          source: '可触摸展品旨在为后世守护历史文物并让视障访客感受真实历史。',
          reference: 'Tactile exhibits aim to safeguard relics for future scholarship and let visually impaired visitors experience authentic history.',
          keyPoints: [
            { label: 'safeguard relics', patterns: ['safeguard'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 02: Reading B (health_wellbeing)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_02',
      sectionKey: 'reading_b',
      topicKey: 'health_wellbeing',
      title: 'From Couch Potato to Sunrise Tai Chi Leader',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

By the middle of tenth grade, my weekend routine consisted almost entirely of sliding from my study chair to the living-room sofa. Between endless homework packets and late-night mobile games, my shoulders stayed knotted, and climbing three flights of stairs left me breathing heavily. When my doctor warned that poor posture was tightening my lower back, my grandfather offered an unexpected prescription: "Come with me to Riverfront Park tomorrow at six."

At 5:45 a.m. that Sunday, shivering in the mist beside elderly neighbors wearing silk jackets, I doubted I would last ten minutes. To my surprise, nobody sprinted or lifted heavy weights. Instead, Grandfather's group moved as quietly as drifting river fog—shifting weight smoothly from heel to toe, circling wrists, and exhaling slowly while sinking into gentle knee bends.

I tried copying them, expecting an easy stretch, yet within five minutes my thighs burned and my balance wobbled. "Slow movement exposes every rush in your body," Grandfather chuckled softly, adjusting my raised elbow. "Tai Chi isn't about force; it's about letting breath carry your joints."

Still half-asleep the next weekend, I showed up again mainly to keep Grandfather company. By week four, however, something subtle had shifted. My stiff neck eased, Monday morning classes no longer felt foggy, and I noticed I could hold the "Parting the Wild Horse's Mane" stance without swaying. Even more remarkably, watching sparrows skim the morning water replaced the urge to scroll endlessly before sleep—I began turning in by ten just to catch the sunrise.

Six months later, several classmates noticed my steadier energy and asked what gym I had joined. Laughing, I invited four curious friends to Riverfront Park on Saturday morning. Watching teenagers stumble gently beside gray-haired mentors, Grandfather stepped aside and gestured for me to count the opening rhythm. Today, our fifteen-member youth warm-up circle meets every weekend beneath the willow trees, proving that fitness does not always roar—sometimes it begins in quiet dawn motion.

24. Why did the author's grandfather invite him to Riverfront Park?
A. To train for a high-school running race.
B. To help ease his stiffness and lack of activity.
C. To introduce him to competitive martial arts clubs.
D. To remind him to complete his weekend homework early.

25. What surprised the author during his very first Tai Chi session?
A. The slow movements were far more demanding on balance than expected.
B. The elderly participants lifted heavy stones to warm up.
C. The park was completely empty at 5:45 in the morning.
D. Grandfather asked him to lead the group immediately.

26. How did regular Tai Chi practice change the author's daily habits?
A. He started sleeping earlier to wake up for sunrise sessions.
B. He stopped studying on weekends altogether.
C. He switched to late-night gym weight training.
D. He gave up meeting friends outside school.

27. Which statement best expresses the main message of the story?
A. Only intense gym workouts can build true endurance.
B. Gentle, consistent movement can transform both health and habits.
C. Teenagers should avoid waking up early on weekends.
D. Traditional exercises appeal mostly to retired seniors.`,
      sentences: [
        {
          id: 's_1',
          en: 'Between endless homework packets and late-night mobile games, my shoulders stayed knotted, and climbing three flights of stairs left me breathing heavily.',
          zh: '在没完没了的作业卷和深夜手机游戏之间，我的肩膀总是僵紧酸痛，爬三层楼就会喘个不停。',
          highlightWords: ['knotted', 'flights']
        },
        {
          id: 's_2',
          en: 'Instead, Grandfather\'s group moved as quietly as drifting river fog—shifting weight smoothly from heel to toe and exhaling slowly.',
          zh: '相反，祖父那群老伙伴移动得像江面上流动的晨雾般安静——重心从脚跟平稳移到脚尖，缓缓吐纳呼吸。',
          highlightWords: ['drifting', 'exhaling']
        },
        {
          id: 's_3',
          en: 'Watching sparrows skim the morning water replaced the urge to scroll endlessly before sleep, so I began turning in by ten just to catch the sunrise.',
          zh: '看着麻雀掠过清晨江面的景象取代了睡前无休止刷手机的冲动，于是我开始十点就上床休息，只为赶上日出。',
          highlightWords: ['skim', 'urge', 'turning in']
        },
        {
          id: 's_4',
          en: 'Watching teenagers stumble gently beside gray-haired mentors, Grandfather stepped aside and gestured for me to count the opening rhythm.',
          zh: '看着青少年们在白发老师傅身旁笨拙又认真地跟练，祖父退到一旁，示意我来喊起势节拍。',
          highlightWords: ['stumble', 'gestured', 'rhythm']
        },
        {
          id: 's_5',
          en: 'Today, our fifteen-member youth warm-up circle meets every weekend beneath the willow trees, proving that fitness does not always roar.',
          zh: '如今，我们这支十五人的青年晨练小队每个周末都在柳树下准时集合，证明了健康活力未必总是喧嚣剧烈的。',
          highlightWords: ['willow', 'roar']
        }
      ],
      vocabNetwork: [
        {
          word: 'knotted',
          phonetic: '/ˈnɒtɪd/',
          textbookRef: '人教版选择性必修二 Unit 1 P7',
          polysemyAndPos: 'adj. 肌肉僵硬打结的；系紧的',
          wordFamily: 'knot n. 结；肌肉硬块 v. 打结',
          confusable: { pairs: 'knot vs. knit', mnemonic: 'knot 是“打结/肌肉紧绷”，knit 是“编织毛衣”' },
          synonyms: 'tense, stiff, tight',
          antonyms: 'relaxed, supple',
          collocations: 'knotted shoulders / tied in a knot'
        },
        {
          word: 'prescription',
          phonetic: '/prɪˈskrɪpʃn/',
          textbookRef: '人教版选择性必修二 Unit 5 P52',
          polysemyAndPos: 'n. 处方，药方；良策建议',
          wordFamily: 'prescribe v. 开处方；规定',
          confusable: { pairs: 'prescription vs. subscription', mnemonic: 'pre-(预先开)处方，sub-(在下方签名)订阅' },
          synonyms: 'remedy, recommendation, cure',
          antonyms: 'symptom',
          collocations: 'unexpected prescription / fill a prescription'
        },
        {
          word: 'exhale',
          phonetic: '/eksˈheɪl/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'v. 呼出，吐气',
          wordFamily: 'exhalation n. 呼气；inhale v. 吸气',
          confusable: { pairs: 'exhale vs. inhale', mnemonic: 'ex-(向外)呼气，in-(向内)吸气' },
          synonyms: 'breathe out, sigh, blow',
          antonyms: 'inhale',
          collocations: 'exhale slowly / exhale deeply'
        },
        {
          word: 'wobble',
          phonetic: '/ˈwɒbl/',
          textbookRef: '人教版选择性必修四 Unit 2 P19',
          polysemyAndPos: 'v. 摇晃，站立不稳；动摇',
          wordFamily: 'wobbly adj. 晃动的，摇摆不定的',
          confusable: { pairs: 'wobble vs. swallow', mnemonic: 'wobble 身体左右晃动，swallow 吞咽' },
          synonyms: 'sway, totter, waver',
          antonyms: 'steady, stabilize',
          collocations: 'balance wobbled / wobble slightly'
        },
        {
          word: 'expose',
          phonetic: '/ɪkˈspəʊz/',
          textbookRef: '人教版选择性必修二 Unit 1 P2',
          polysemyAndPos: 'v. 暴露，显露；使接触',
          wordFamily: 'exposure n. 暴露，接触；exposed adj. 暴露在外的',
          confusable: { pairs: 'expose vs. impose', mnemonic: 'ex-(向外)摆出来=暴露；im-(向上)压上去=强加' },
          synonyms: 'reveal, uncover, lay bare',
          antonyms: 'conceal, hide',
          collocations: 'expose every rush / be exposed to'
        },
        {
          word: 'stiff',
          phonetic: '/stɪf/',
          textbookRef: '人教版选择性必修二 Unit 5 P55',
          polysemyAndPos: 'adj. 僵硬酸痛的；生硬拘谨的',
          wordFamily: 'stiffness n. 僵硬；stiffen v. 变僵硬',
          confusable: { pairs: 'stiff vs. staff', mnemonic: 'stiff(i 像一根硬棍)指“僵硬”，staff 指“全体职员”' },
          synonyms: 'rigid, sore, tight',
          antonyms: 'flexible, limber',
          collocations: 'stiff neck / ease stiffness'
        },
        {
          word: 'urge',
          phonetic: '/ɜːdʒ/',
          textbookRef: '人教版选择性必修三 Unit 2 P18',
          polysemyAndPos: 'n. 强烈冲动，渴望；v. 敦促，力劝',
          wordFamily: 'urgent adj. 紧迫的；urgency n. 紧迫性',
          confusable: { pairs: 'urge vs. surge', mnemonic: 'urge 是内心“冲动/催促”，surge 是潮水/情绪“涌动飙升”' },
          synonyms: 'impulse, craving, desire',
          antonyms: 'reluctance, aversion',
          collocations: 'resist the urge to scroll / urge students to exercise'
        },
        {
          word: 'moderate',
          phonetic: '/ˈmɒdərət/',
          textbookRef: '人教版选择性必修三 Unit 2 P15',
          polysemyAndPos: 'adj. 适度的，温和的；v. 缓和，节制',
          wordFamily: 'moderation n. 适度；moderately adv. 适度地',
          confusable: { pairs: 'moderate vs. modern', mnemonic: 'moderate 指程度“温和适度”，modern 指时代“现代”' },
          synonyms: 'gentle, balanced, mild',
          antonyms: 'extreme, intense',
          collocations: 'moderate exercise / in moderation'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Watching sparrows skim the morning water replaced the urge to scroll endlessly before sleep, so I began turning in by ten just to catch the sunrise.',
          zh: '清晨看麻雀掠过江面的惬意取代了睡前刷手机的冲动，我于是开始十点钟便休息，只为赶上看日出。',
          segments: [
            { text: 'Watching sparrows skim the morning water', role: 'trunk', label: '动名词短语作主语（含省to宾补）' },
            { text: 'replaced the urge to scroll endlessly before sleep,', role: 'trunk', label: '谓语+宾语（含不定式定语）' },
            { text: 'so I began turning in by ten just to catch the sunrise.', role: 'clause', label: 'so结果并列分句' }
          ],
          trunkSummary: 'Watching sparrows replaced the urge, so I began turning in by ten',
          modifierSummary: '感官动词 watch sb/sth do + the urge to do 后置定语',
          gaokaoGrammarPoint: 'watch + 宾语 + 省 to 不定式 skim（看全过程）；turn in 为熟词生义短语“上床睡觉”。',
          miniDrill: {
            prompt: '句中 turning in 在此处的准确意思是什么？',
            answer: '“上床睡觉”（go to bed）。',
            tip: '高考完形和阅读常考日常短语如 turn in / turn down / turn up 的语境词义。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Watching teenagers stumble gently beside gray-haired mentors, Grandfather stepped aside and gestured for me to count the opening rhythm.',
          zh: '看着少年们在白发长辈旁轻缓地学练，祖父退到一旁，挥手示意我来领喊开场节拍。',
          segments: [
            { text: 'Watching teenagers stumble gently beside gray-haired mentors,', role: 'modifier', label: '现在分词短语作伴随/时间状语' },
            { text: 'Grandfather stepped aside and gestured', role: 'trunk', label: '并列谓语主干' },
            { text: 'for me to count the opening rhythm.', role: 'modifier', label: '不定式复合结构作目的/宾补说明' }
          ],
          trunkSummary: 'Grandfather stepped aside and gestured for me to count the rhythm',
          modifierSummary: '句首现在分词伴随状语 + gesture for sb to do 结构',
          gaokaoGrammarPoint: 'gesture for sb to do sth（打手势示意某人做某事）；句首 Watching 的逻辑主语为 Grandfather。',
          miniDrill: {
            prompt: '句首 Watching 的逻辑主语是谁？',
            answer: '主句主语 Grandfather。',
            tip: '分词置于句首作状语，其逻辑主语必须与主句主语保持一致。'
          }
        }
      ],
      questions: [
        {
          qNo: '24', score: 2.5, typeTag: '细节因果题',
          stem: 'Why did the author\'s grandfather invite him to Riverfront Park?',
          options: [
            'A. To train for a high-school running race.',
            'B. To help ease his stiffness and lack of activity.',
            'C. To introduce him to competitive martial arts clubs.',
            'D. To remind him to complete his weekend homework early.'
          ],
          answer: 'B',
          evidenceQuote: 'my shoulders stayed knotted... poor posture was tightening my lower back, my grandfather offered an unexpected prescription: "Come with me to Riverfront Park..."',
          paraphraseMap: 'shoulders stayed knotted + tightening lower back → ease his stiffness and lack of activity',
          distractors: 'A 原文明确无人跑步；C 太极晨练并非竞技搏击俱乐部；D 与作业无关。',
          analysis: '第一段交代作者久坐导致肩紧腰僵、爬楼喘气，医生提醒后祖父带他去公园练太极缓解僵硬与缺乏运动，选 B。'
        },
        {
          qNo: '25', score: 2.5, typeTag: '细节惊喜题',
          stem: 'What surprised the author during his very first Tai Chi session?',
          options: [
            'A. The slow movements were far more demanding on balance than expected.',
            'B. The elderly participants lifted heavy stones to warm up.',
            'C. The park was completely empty at 5:45 in the morning.',
            'D. Grandfather asked him to lead the group immediately.'
          ],
          answer: 'A',
          evidenceQuote: 'I tried copying them, expecting an easy stretch, yet within five minutes my thighs burned and my balance wobbled.',
          paraphraseMap: 'expecting an easy stretch vs. thighs burned and balance wobbled → far more demanding on balance than expected',
          distractors: 'B 原文明确 nobody lifted heavy weights；C 公园里有戴着丝绸衫的老人；D 是六个月后才让作者喊节拍。',
          analysis: '作者本以为只是轻松拉伸，结果五分钟不到大腿酸胀、重心摇晃，慢动作远比想象中考验平衡与核心力量，选 A。'
        },
        {
          qNo: '26', score: 2.5, typeTag: '细节转变题',
          stem: 'How did regular Tai Chi practice change the author\'s daily habits?',
          options: [
            'A. He started sleeping earlier to wake up for sunrise sessions.',
            'B. He stopped studying on weekends altogether.',
            'C. He switched to late-night gym weight training.',
            'D. He gave up meeting friends outside school.'
          ],
          answer: 'A',
          evidenceQuote: 'replaced the urge to scroll endlessly before sleep—I began turning in by ten just to catch the sunrise.',
          paraphraseMap: 'turning in by ten just to catch the sunrise → sleeping earlier to wake up for sunrise sessions',
          distractors: 'B、C、D 均与原文积极作息改变及约同学晨练不符。',
          analysis: '第四段明确提到晨练体验让他戒掉了睡前刷手机的习惯，开始十点前入睡以赶上清晨锻炼，选 A。'
        },
        {
          qNo: '27', score: 2.5, typeTag: '主旨理解题',
          stem: 'Which statement best expresses the main message of the story?',
          options: [
            'A. Only intense gym workouts can build true endurance.',
            'B. Gentle, consistent movement can transform both health and habits.',
            'C. Teenagers should avoid waking up early on weekends.',
            'D. Traditional exercises appeal mostly to retired seniors.'
          ],
          answer: 'B',
          evidenceQuote: 'proving that fitness does not always roar—sometimes it begins in quiet dawn motion.',
          paraphraseMap: 'quiet dawn motion + eases stiff neck + sleeping earlier + youth circle → gentle, consistent movement transforms health and habits',
          distractors: 'A、C、D 均与文章主旨截然相反。',
          analysis: '全文讲述作者通过清晨太极缓动，从久坐沙发族变为作息规律并带领青年小队的蜕变，末句点题“健身未必喧嚣”，选 B。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 身心健康与作息',
          source: '清晨在公园里适度运动能有效缓解学习压力并使身心焕然一新。',
          reference: 'Moderate morning exercise in the park can effectively relieve study stress and refresh both body and mind.',
          keyPoints: [
            { label: 'refresh both body and mind', patterns: ['body and mind'] }
          ]
        },
        {
          directionLabel: '汉译英 · 均衡生活方式',
          source: '坚持规律的作息习惯有助于学生保持稳步提升的活力与健康。',
          reference: 'Sticking to a regular routine helps students maintain steadily improving vitality and well-being.',
          keyPoints: [
            { label: 'well-being', patterns: ['well-being'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 03: Reading C (career_lifelong_learning)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_03',
      sectionKey: 'reading_c',
      topicKey: 'career_lifelong_learning',
      title: 'How Cross-Cultural Translation Trains Precision Thinking',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

With instant translation apps fitting neatly inside every pocket, many students wonder whether learning to translate across languages still carries real career value. Yet university instructors and industry leaders in law, medicine, and international engineering increasingly argue that cross-cultural translation is far more than mechanical word swapping—it is a rigorous workshop in precision thinking.

Consider a deceptively simple Chinese notice on a community signboard: "请勿攀折花木" or an engineering instruction stating a valve should be closed "适度." A machine may output literal equivalents that sound awkward or dangerously vague. A human translator, by contrast, must interrogate the hidden intent: Is a public sign aiming for polite civic encouragement or strict legal warning? Does "适度" in a laboratory manual mean turning a handle a quarter-turn or stopping before pressure peaks?

To settle such questions, translators repeatedly strip away surface phrasing to test underlying logic. Research in cognitive linguistics shows that moving carefully between two unrelated grammatical systems—such as Chinese topic-comment clauses and English tense-heavy structures—forces learners to check every unstated subject, time sequence, and causal link. Ambiguity that hides comfortably inside a native speaker's habit suddenly stands exposed when placed in another tongue.

That analytical discipline pays rich dividends far outside publishing houses. Hospitals rely on medical communication specialists who can bridge specialized terminology and anxious patients' everyday fears without distorting clinical risk. Software product managers trained in bilingual editing often write clearer user manuals and catch flawed assumptions before a single line of code ships. Even courtroom reporters note that translation practice sharpens active listening—training the mind to capture exact tone rather than approximate impressions.

Of course, digital tools will keep accelerating rough first drafts. Still, as workplaces demand clearer cross-border collaboration, professionals who know how to question meaning, weigh cultural nuance, and choose the exact word will always hold an irreplaceable edge.

28. Why does the author mention the two Chinese examples in Paragraph 2?
A. To prove that translation apps always fail on short sentences.
B. To show that real translation requires analyzing context and intent.
C. To suggest that engineering manuals avoid using Chinese terms.
D. To criticize public signboards for unclear grammar.

29. What happens when learners move ideas between two different grammatical systems?
A. Their native vocabulary shrinks rapidly over time.
B. Hidden logical gaps and unstated assumptions become visible.
C. They rely more heavily on literal word-for-word matching.
D. Time sequences become less important in technical writing.

30. How does translation training benefit professionals outside traditional language jobs?
A. It helps doctors replace clinical equipment with digital apps.
B. It improves clarity, risk communication, and precise listening.
C. It allows software engineers to skip writing user manuals.
D. It guarantees higher salaries in courtroom reporting.

31. What is the author's attitude toward machine translation tools?
A. Dismissive of their speed in any workplace.
B. Optimistic that they will soon replace human nuance.
C. Balanced—seeing them as draft aids rather than replacements for judgment.
D. Concerned that they prevent students from traveling abroad.`,
      sentences: [
        {
          id: 's_1',
          en: 'Cross-cultural translation is far more than mechanical word swapping—it is a rigorous workshop in precision thinking.',
          zh: '跨文化翻译绝不仅仅是机械的字词置换——它更是一场严谨的精确思维训练。',
          highlightWords: ['swapping', 'rigorous', 'precision']
        },
        {
          id: 's_2',
          en: 'To settle such questions, translators repeatedly strip away surface phrasing to test underlying logic.',
          zh: '为了解决这类疑问，译者需要反复剥离表层措辞，检验句段背后的深层逻辑。',
          highlightWords: ['strip away', 'underlying']
        },
        {
          id: 's_3',
          en: 'Ambiguity that hides comfortably inside a native speaker\'s habit suddenly stands exposed when placed in another tongue.',
          zh: '那些原本舒适地隐藏在母语者表达习惯里的模糊之处，一旦转换到另一种语言中就会瞬间原形毕露。',
          highlightWords: ['ambiguity', 'exposed', 'tongue']
        },
        {
          id: 's_4',
          en: 'Hospitals rely on medical communication specialists who can bridge specialized terminology and anxious patients\' everyday fears without distorting clinical risk.',
          zh: '医院依赖医学沟通专员，他们能在专业术语与焦虑患者的日常担忧之间架起桥梁，同时不扭曲临床风险。',
          highlightWords: ['terminology', 'distorting', 'clinical']
        },
        {
          id: 's_5',
          en: 'Professionals who know how to question meaning, weigh cultural nuance, and choose the exact word will always hold an irreplaceable edge.',
          zh: '懂得追问词义、权衡文化细微差别并精准用词的职场人，将始终保有不可替代的优势。',
          highlightWords: ['nuance', 'irreplaceable', 'edge']
        }
      ],
      vocabNetwork: [
        {
          word: 'rigorous',
          phonetic: '/ˈrɪɡərəs/',
          textbookRef: '人教版选择性必修二 Unit 1 P5',
          polysemyAndPos: 'adj. 严谨的，缜密的，严苛的',
          wordFamily: 'rigor n. 严谨，严密；rigorously adv. 严格地',
          confusable: { pairs: 'rigorous vs. vigorous', mnemonic: 'rigor 强调逻辑/治学“严谨周密”，vigor 强调身体/行动“精力充沛”' },
          synonyms: 'thorough, strict, meticulous',
          antonyms: 'sloppy, casual',
          collocations: 'rigorous workshop / rigorous analysis'
        },
        {
          word: 'interrogate',
          phonetic: '/ɪnˈterəɡeɪt/',
          textbookRef: '人教版选择性必修四 Unit 5 P53',
          polysemyAndPos: 'v. 深入审视追问；审讯',
          wordFamily: 'interrogation n. 盘问，审视；interrogative adj. 疑问的',
          confusable: { pairs: 'interrogate vs. integrate', mnemonic: 'inter-rog(问)=追问审查；in-tegr(完整)=整合融合' },
          synonyms: 'question closely, probe, examine',
          antonyms: 'accept blindly',
          collocations: 'interrogate the hidden intent / interrogate data'
        },
        {
          word: 'underlying',
          phonetic: '/ˌʌndəˈlaɪɪŋ/',
          textbookRef: '人教版选择性必修三 Unit 2 P19',
          polysemyAndPos: 'adj. 潜在的，深层次的，根本的',
          wordFamily: 'underlie v. 构成……的基础，潜藏在下面',
          confusable: { pairs: 'underlying vs. underlining', mnemonic: 'underlie(隐藏在下)=深层潜在；underline(画下划线)=强调突出' },
          synonyms: 'fundamental, implicit, core',
          antonyms: 'superficial, surface',
          collocations: 'underlying logic / underlying cause'
        },
        {
          word: 'ambiguity',
          phonetic: '/ˌæmbɪˈɡjuːəti/',
          textbookRef: '人教版选择性必修四 Unit 4 P41',
          polysemyAndPos: 'n. 歧义，模棱两可，含糊不清',
          wordFamily: 'ambiguous adj. 模棱两可的；ambiguously adv. 含糊地',
          confusable: { pairs: 'ambiguity vs. ambition', mnemonic: 'ambi-(两边摇摆)+guity=模棱两可；ambition=雄心壮志' },
          synonyms: 'vagueness, uncertainty, double meaning',
          antonyms: 'clarity, precision',
          collocations: 'resolve ambiguity / hidden ambiguity'
        },
        {
          word: 'terminology',
          phonetic: '/ˌtɜːmɪˈnɒlədʒi/',
          textbookRef: '人教版选择性必修二 Unit 5 P54',
          polysemyAndPos: 'n. 专业术语（总称）',
          wordFamily: 'term n. 术语；学期；条款',
          confusable: { pairs: 'terminology vs. technology', mnemonic: 'term(术语)+inology=术语体系；techno=技术工艺' },
          synonyms: 'jargon, technical terms, vocabulary',
          antonyms: 'plain speech',
          collocations: 'medical terminology / legal terminology'
        },
        {
          word: 'distort',
          phonetic: '/dɪˈstɔːt/',
          textbookRef: '人教版选择性必修二 Unit 4 P41',
          polysemyAndPos: 'v. 曲解，歪曲；使变形',
          wordFamily: 'distortion n. 歪曲，失真',
          confusable: { pairs: 'distort vs. resort', mnemonic: 'dis-(偏离)+tort(扭曲)=歪曲；re+sort=求助诉诸' },
          synonyms: 'twist, misrepresent, warp',
          antonyms: 'clarify, convey accurately',
          collocations: 'distort clinical risk / distort the facts'
        },
        {
          word: 'nuance',
          phonetic: '/ˈnjuːɑːns/',
          textbookRef: '人教版选择性必修三 Unit 1 P8',
          polysemyAndPos: 'n. 细微差别（语气、意义、色彩）',
          wordFamily: 'nuanced adj. 细腻丰富的，有微妙差别的',
          confusable: { pairs: 'nuance vs. nuisance', mnemonic: 'nuance 是精妙的“细微差别”，nuisance 是讨厌的“麻烦事”' },
          synonyms: 'subtlety, shade of meaning, distinction',
          antonyms: 'bluntness, oversimplification',
          collocations: 'weigh cultural nuance / subtle nuance'
        },
        {
          word: 'competence',
          phonetic: '/ˈkɒmpɪtəns/',
          textbookRef: '人教版选择性必修四 Unit 5 P50',
          polysemyAndPos: 'n. 胜任力，专业能力',
          wordFamily: 'competent adj. 能胜任的；compete v. 竞争',
          confusable: { pairs: 'competence vs. competition', mnemonic: 'competence 表“自身专业胜任力”，competition 表“外部比赛竞争”' },
          synonyms: 'capability, proficiency, expertise',
          antonyms: 'incompetence, inability',
          collocations: 'core competence / cross-cultural competence'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Research in cognitive linguistics shows that moving carefully between two unrelated grammatical systems forces learners to check every unstated subject, time sequence, and causal link.',
          zh: '认知语言学研究表明，在两种毫无亲缘关系的语法体系之间审慎转换，能迫使学习者核查每一个隐含主语、时间顺序和因果链条。',
          segments: [
            { text: 'Research in cognitive linguistics shows', role: 'trunk', label: '主干（主谓）' },
            { text: 'that moving carefully between two unrelated grammatical systems', role: 'clause', label: '宾语从句中的动名词主语' },
            { text: 'forces learners to check every unstated subject, time sequence, and causal link.', role: 'clause', label: '宾语从句谓语+宾补+并列宾语' }
          ],
          trunkSummary: 'Research shows that moving between systems forces learners to check every link',
          modifierSummary: 'that 宾语从句内部以动名词短语作主语 + 三重并列宾语',
          gaokaoGrammarPoint: '动名词短语 moving... 作宾语从句的主语，因此从句谓语用单数 forces。',
          miniDrill: {
            prompt: '从句里的谓语动词为何用单数 forces，而非复数 force？',
            answer: '因为从句主语是动名词短语 moving carefully...（跨体系转换这一动作），而非复数名词 systems。',
            tip: '遇到“动名词 + 介词 + 复数名词”作主语，谓语一律看核心动名词用单数。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Professionals who know how to question meaning, weigh cultural nuance, and choose the exact word will always hold an irreplaceable edge.',
          zh: '懂得追问语义、权衡文化细微差别并选准措辞的职场人士，将永远保有不可替代的竞争优势。',
          segments: [
            { text: 'Professionals', role: 'trunk', label: '主句主语' },
            { text: 'who know how to question meaning, weigh cultural nuance, and choose the exact word', role: 'clause', label: '定语从句（含疑问词+并列不定式）' },
            { text: 'will always hold an irreplaceable edge.', role: 'trunk', label: '主句谓语+宾语' }
          ],
          trunkSummary: 'Professionals will always hold an irreplaceable edge',
          modifierSummary: 'who 定语从句嵌套“how to do A, B, and C”平行结构',
          gaokaoGrammarPoint: 'how to question..., weigh..., and choose... 共享一个不定式符号 to 构成三动词平行结构。',
          miniDrill: {
            prompt: '句末 edge 在此处作何意理解？',
            answer: '“优势，竞争优势”（advantage）。',
            tip: 'edge 除了“边缘、刀刃”外，熟词生义常考 have/hold an edge over...（占优势）。'
          }
        }
      ],
      questions: [
        {
          qNo: '28', score: 2.5, typeTag: '写作意图题',
          stem: 'Why does the author mention the two Chinese examples in Paragraph 2?',
          options: [
            'A. To prove that translation apps always fail on short sentences.',
            'B. To show that real translation requires analyzing context and intent.',
            'C. To suggest that engineering manuals avoid using Chinese terms.',
            'D. To criticize public signboards for unclear grammar.'
          ],
          answer: 'B',
          evidenceQuote: 'A human translator, by contrast, must interrogate the hidden intent: Is a public sign aiming for polite civic encouragement or strict legal warning?',
          paraphraseMap: 'interrogate the hidden intent → analyzing context and intent',
          distractors: 'A 原文说机器可能译得生硬含糊而非“总是完全失败”；C、D 偏离例证目的。',
          analysis: '第二段通过“请勿攀折花木”与“适度”两例，说明人工翻译必须结合语境追问言外意图（是礼貌劝导还是法律警示，或具体阀门圈数），选 B。'
        },
        {
          qNo: '29', score: 2.5, typeTag: '细节理解题',
          stem: 'What happens when learners move ideas between two different grammatical systems?',
          options: [
            'A. Their native vocabulary shrinks rapidly over time.',
            'B. Hidden logical gaps and unstated assumptions become visible.',
            'C. They rely more heavily on literal word-for-word matching.',
            'D. Time sequences become less important in technical writing.'
          ],
          answer: 'B',
          evidenceQuote: 'Ambiguity that hides comfortably inside a native speaker\'s habit suddenly stands exposed when placed in another tongue.',
          paraphraseMap: 'ambiguity... stands exposed → hidden logical gaps and unstated assumptions become visible',
          distractors: 'A、C、D 均与第三段“迫使核查隐含主语、时序与因果”截然相反。',
          analysis: '第三段指出在两种差异巨大的语法系统间转换，会逼着学习者核查隐含主语和逻辑链条，母语中的模糊处也会立刻显现出来，选 B。'
        },
        {
          qNo: '30', score: 2.5, typeTag: '细节归纳题',
          stem: 'How does translation training benefit professionals outside traditional language jobs?',
          options: [
            'A. It helps doctors replace clinical equipment with digital apps.',
            'B. It improves clarity, risk communication, and precise listening.',
            'C. It allows software engineers to skip writing user manuals.',
            'D. It guarantees higher salaries in courtroom reporting.'
          ],
          answer: 'B',
          evidenceQuote: 'bridge specialized terminology and anxious patients\' everyday fears without distorting clinical risk... write clearer user manuals... sharpens active listening',
          paraphraseMap: 'bridge without distorting risk + clearer manuals + active listening → clarity, risk communication, precise listening',
          distractors: 'A 医疗沟通专员并非用 app 替代设备；C 软件经理写出更清晰的手册而非跳过不写；D 原文未提薪酬保证。',
          analysis: '第四段列举医疗沟通、软件产品手册撰写以及庭审记录三个跨界行业，均指向表达清晰度、风险准确传达与精准倾听，选 B。'
        },
        {
          qNo: '31', score: 2.5, typeTag: '观点态度题',
          stem: 'What is the author\'s attitude toward machine translation tools?',
          options: [
            'A. Dismissive of their speed in any workplace.',
            'B. Optimistic that they will soon replace human nuance.',
            'C. Balanced—seeing them as draft aids rather than replacements for judgment.',
            'D. Concerned that they prevent students from traveling abroad.'
          ],
          answer: 'C',
          evidenceQuote: 'Of course, digital tools will keep accelerating rough first drafts. Still, as workplaces demand clearer cross-border collaboration, professionals... will always hold an irreplaceable edge.',
          paraphraseMap: 'accelerating rough first drafts + irreplaceable human edge → draft aids rather than replacements',
          distractors: 'A“完全否定速度”不对；B“乐观认为会取代人类”相反；D 无中生有。',
          analysis: '末段既肯定数字工具加快粗译初稿的效率，又强调人类译者在语境追问与文化微调上的不可替代性，态度客观平衡，选 C。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 终身学习与核心能力',
          source: '跨文化翻译训练能把理论知识与动手实践结合起来，拓宽我们的认知眼界。',
          reference: 'Cross-cultural translation training can bridge theory with hands-on practice and broaden our horizons.',
          keyPoints: [
            { label: 'bridge theory with hands-on practice', patterns: ['hands-on practice'] },
            { label: 'broaden our horizons', patterns: ['horizons'] }
          ]
        },
        {
          directionLabel: '汉译英 · 职场价值转化',
          source: '在这个瞬息万变的世界里，培养终身好奇心能将个人专长转化为有价值的贡献。',
          reference: 'In a fast-changing world, cultivating lifelong curiosity can turn personal strengths into meaningful contributions.',
          keyPoints: [
            { label: 'turn personal strengths into meaningful contributions', patterns: ['personal strengths', 'contributions'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 04: Reading D (ecology_transport)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_04',
      sectionKey: 'reading_d',
      topicKey: 'ecology_transport',
      title: 'Reclaiming Abandoned Elevated Railways as Linear Botanical Parks',
      stem_text: `阅读下列短文，从每题所给的A、B、C和D四个选项中，选出最佳选项。

Stretching four kilometers above brick warehouses and busy avenues, an abandoned twentieth-century freight viaduct has recently exchanged rusted steel tracks for wild asters, serviceberry trees, and cedar boardwalks. Inspired by elevated greenways from Paris to New York, several riverfront cities are transforming disused overhead rail lines into continuous sky-high botanical parks.

Proponents point out that demolishing concrete viaducts generates mountains of rubble and stalls surface traffic for years. By contrast, reusing existing piers and decks locks in embodied carbon while carving out car-free pedestrian corridors above congested intersections. Landscape ecologists also celebrate a surprising biological bonus: decades of neglect had allowed wind-blown seeds to establish drought-hardy native grasses along the gravel ballast. By preserving that hardy soil base and adding porous rainwater trenches, designers turn a strip of industrial steel into a living sponge that cools summer streets and gives pollinators safe flight paths across concrete districts.

Yet elevated parks have sparked heated debate among urban planners. Because landscaped viaducts instantly create scenic frontage, neighboring apartments often undergo rapid luxury renovation, pushing longtime low-income residents and neighborhood repair shops out of the district—a pattern sociologists call "green gentrification." Critics add that narrow stairways and occasional elevators can make sky parks feel less welcoming to elderly residents with mobility aids than street-level neighborhood plazas.

Encouragingly, newer projects are learning from early missteps. In two recent waterfront conversions, municipal boards paired park construction with rent-stabilized community workshops beneath the arches and wide, gently sloped entrance ramps integrated directly into bus stops. Elevated botanical parks cannot solve every urban challenge alone, yet when green infrastructure is planned alongside housing fairness, old industrial bones can genuinely serve the entire city.

32. Why do landscape ecologists value the gravel base left on abandoned rail tracks?
A. It can be sold to pay for luxury apartment construction.
B. It already supports resilient native plants and aids stormwater retention.
C. It prevents pollinators from crossing busy intersections.
D. It eliminates the need for cedar boardwalks or stairways.

33. What concern is raised by the term "green gentrification" in Paragraph 3?
A. Park trees grow too tall and block apartment sunlight.
B. New greenery drives up local rents and displaces longtime residents.
C. Concrete piers collapse under the weight of added garden soil.
D. Freight trains attempt to reclaim the tracks after planting.

34. How are newer urban park projects addressing earlier criticisms?
A. By tearing down elevated arches to build street-level highways.
B. By restricting elevator access strictly to tourists.
C. By adding affordable under-arch spaces and accessible sloped ramps.
D. By replacing native grasses with artificial plastic lawns.

35. What is the author's overall view on elevated botanical parks?
A. They offer real ecological and transit value if paired with social equity.
B. They cost far more carbon to reuse than to demolish completely.
C. They should only be built in suburban areas far from bus stops.
D. They fail to attract cyclists or pedestrians in modern cities.`,
      sentences: [
        {
          id: 's_1',
          en: 'Reusing existing piers and decks locks in embodied carbon while carving out car-free pedestrian corridors above congested intersections.',
          zh: '保留再利用既有桥墩与桥面能够封存既有建材碳足迹，同时在拥堵路口上方开辟出无车慢行廊道。',
          highlightWords: ['piers', 'embodied', 'corridors']
        },
        {
          id: 's_2',
          en: 'By preserving that hardy soil base and adding porous rainwater trenches, designers turn a strip of industrial steel into a living sponge that cools summer streets.',
          zh: '通过保留耐旱土壤基底并增设透水蓄雨沟槽，设计师将一条工业钢构长廊变成了能为夏季街道降温的“活海绵”。',
          highlightWords: ['hardy', 'trenches', 'sponge']
        },
        {
          id: 's_3',
          en: 'Because landscaped viaducts instantly create scenic frontage, neighboring apartments often undergo rapid luxury renovation, pushing longtime low-income residents out of the district.',
          zh: '由于景观化高架桥瞬间塑造了风景临街面，周边公寓往往迅速经历高端翻新，将长期居住的低收入居民挤出该片区。',
          highlightWords: ['viaducts', 'frontage', 'renovation']
        },
        {
          id: 's_4',
          en: 'Municipal boards paired park construction with rent-stabilized community workshops beneath the arches and wide, gently sloped entrance ramps integrated directly into bus stops.',
          zh: '市政委员会将公园建设与桥拱下稳租社区工坊配套推进，并修建直连公交站台的宽阔缓坡入口。',
          highlightWords: ['municipal', 'rent-stabilized', 'ramps']
        },
        {
          id: 's_5',
          en: 'When green infrastructure is planned alongside housing fairness, old industrial bones can genuinely serve the entire city.',
          zh: '当绿色基础设施规划与居住公平同步推进时，老旧工业骨架才能真正惠及整座城市。',
          highlightWords: ['infrastructure', 'fairness']
        }
      ],
      vocabNetwork: [
        {
          word: 'reclaim',
          phonetic: '/rɪˈkleɪm/',
          textbookRef: '人教版选择性必修三 Unit 3 P29',
          polysemyAndPos: 'v. 改造再利用（废弃地/设施）；开垦；收回',
          wordFamily: 'reclamation n. 改造利用，开垦',
          confusable: { pairs: 'reclaim vs. proclaim', mnemonic: 're-(回)收回改造；pro-(向前)公开宣告' },
          synonyms: 'repurpose, restore, recover',
          antonyms: 'abandon, neglect',
          collocations: 'reclaim abandoned railways / reclaim wasteland'
        },
        {
          word: 'demolish',
          phonetic: '/dɪˈmɒlɪʃ/',
          textbookRef: '人教版必修二 Unit 1 P7',
          polysemyAndPos: 'v. 拆除，拆毁（建筑/高架）；彻底驳倒',
          wordFamily: 'demolition n. 拆除，毁坏',
          confusable: { pairs: 'demolish vs. polish', mnemonic: 'de-(向下毁)拆除；polish 是“打磨抛光”' },
          synonyms: 'tear down, dismantle, level',
          antonyms: 'construct, preserve',
          collocations: 'demolish concrete viaducts / avoid demolition'
        },
        {
          word: 'corridor',
          phonetic: '/ˈkɒrɪdɔː(r)/',
          textbookRef: '人教版选择性必修三 Unit 3 P30',
          polysemyAndPos: 'n. 廊道（生态/交通走廊）；走廊',
          wordFamily: '无常见派生词（常与 ecological/pedestrian 搭配）',
          confusable: { pairs: 'corridor vs. mirror', mnemonic: 'corridor(长走廊通道)，mirror(镜子)' },
          synonyms: 'pathway, greenway, passage',
          antonyms: 'barrier, dead end',
          collocations: 'pedestrian corridors / ecological corridor'
        },
        {
          word: 'drought-hardy',
          phonetic: '/ˈdraʊt hɑːdi/',
          textbookRef: '人教版选择性必修一 Unit 5 P53',
          polysemyAndPos: 'adj. 耐旱顽强的',
          wordFamily: 'hardy adj. 强壮耐寒旱的；drought n. 干旱',
          confusable: { pairs: 'hardy vs. hardly', mnemonic: 'hardy 是形容词“耐受性强的”，hardly 是副词“几乎不”' },
          synonyms: 'resilient, drought-tolerant, tough',
          antonyms: 'delicate, water-hungry',
          collocations: 'drought-hardy native grasses'
        },
        {
          word: 'stall',
          phonetic: '/stɔːl/',
          textbookRef: '人教版选择性必修二 Unit 4 P40',
          polysemyAndPos: 'v. 使停滞，拖延（交通/项目）；熄火；n. 摊位',
          wordFamily: 'stalled adj. 停滞不前的',
          confusable: { pairs: 'stall vs. install', mnemonic: 'stall 是“停滞摊位”，in+stall=安装部署' },
          synonyms: 'halt, delay, gridlock',
          antonyms: 'accelerate, clear',
          collocations: 'stall surface traffic / stall negotiations'
        },
        {
          word: 'renovation',
          phonetic: '/ˌrenəˈveɪʃn/',
          textbookRef: '人教版必修三 Unit 5 P55',
          polysemyAndPos: 'n. 翻新，整修（房屋/老街区）',
          wordFamily: 'renovate v. 翻新，修复；innovate v. 创新',
          confusable: { pairs: 'renovation vs. innovation', mnemonic: 're-+nov(新)=旧屋翻新；in-+nov=科技革新' },
          synonyms: 'refurbishment, remodeling, restoration',
          antonyms: 'deterioration, decay',
          collocations: 'luxury renovation / undergo renovation'
        },
        {
          word: 'sloped',
          phonetic: '/sləʊpt/',
          textbookRef: '人教版选择性必修一 Unit 3 P28',
          polysemyAndPos: 'adj. 有坡度的，斜坡式的',
          wordFamily: 'slope n. 斜坡 v. 倾斜',
          confusable: { pairs: 'slope vs. slip', mnemonic: 'slope 是“斜坡”，slip 是“滑倒/悄悄塞入”' },
          synonyms: 'inclined, ramped, angled',
          antonyms: 'vertical, steep',
          collocations: 'gently sloped ramps / gentle slope'
        },
        {
          word: 'equity',
          phonetic: '/ˈekwəti/',
          textbookRef: '人教版选择性必修四 Unit 4 P42',
          polysemyAndPos: 'n. 公平，社会公正；股权',
          wordFamily: 'equitable adj. 公平合理的；equal adj. 平等的',
          confusable: { pairs: 'equity vs. equality', mnemonic: 'equity 强调按需保障的“公平公正”，equality 强调“数量地位均等”' },
          synonyms: 'fairness, justice, impartiality',
          antonyms: 'inequality, bias',
          collocations: 'social equity / housing equity'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'By preserving that hardy soil base and adding porous rainwater trenches, designers turn a strip of industrial steel into a living sponge that cools summer streets and gives pollinators safe flight paths.',
          zh: '通过保留这层耐旱土壤基底并增设透水蓄雨沟，设计师将一段工业钢构变成既能为夏日街道降温、又为传粉昆虫提供安全通道的“活海绵”。',
          segments: [
            { text: 'By preserving that hardy soil base and adding porous rainwater trenches,', role: 'modifier', label: 'by方式介词短语（含并列动名词）' },
            { text: 'designers turn a strip of industrial steel into a living sponge', role: 'trunk', label: '主干（主谓宾+into介短）' },
            { text: 'that cools summer streets and gives pollinators safe flight paths.', role: 'clause', label: 'that引导定语从句修饰sponge' }
          ],
          trunkSummary: 'designers turn industrial steel into a living sponge',
          modifierSummary: 'By doing A and doing B 方式状语 + that 并列谓语定语从句',
          gaokaoGrammarPoint: '定语从句中并列谓语 cools 和 gives 均与单数先行词 a living sponge 保持单三一致。',
          miniDrill: {
            prompt: '为何定语从句中的 cools 和 gives 都加 -s？',
            answer: '因为先行词是单数名词短语 a living sponge。',
            tip: '定从并列多个动词时，需同时对先行词保持主谓一致。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Because landscaped viaducts instantly create scenic frontage, neighboring apartments often undergo rapid luxury renovation, pushing longtime low-income residents out of the district.',
          zh: '由于景观化的高架桥立刻营造出风景优美的临街界面，周边公寓常迅速经历高端翻新，将长期居住的低收入居民挤出这一街区。',
          segments: [
            { text: 'Because landscaped viaducts instantly create scenic frontage,', role: 'clause', label: '原因状语从句' },
            { text: 'neighboring apartments often undergo rapid luxury renovation,', role: 'trunk', label: '主干（主谓宾）' },
            { text: 'pushing longtime low-income residents out of the district.', role: 'modifier', label: '现在分词作自然结果状语' }
          ],
          trunkSummary: 'neighboring apartments undergo luxury renovation',
          modifierSummary: 'Because 原因从句 + pushing... 结果状语',
          gaokaoGrammarPoint: '逗号后现在分词短语 pushing... 表前文现象自然造成的社会后果。',
          miniDrill: {
            prompt: '句中的 landscaped 为何用过去分词形式？',
            answer: 'viaducts（高架桥）是被进行景观园林改造的，表被动完成特征。',
            tip: '“被园林化的”即 landscaped，作前置定语。'
          }
        }
      ],
      questions: [
        {
          qNo: '32', score: 2.5, typeTag: '细节因果题',
          stem: 'Why do landscape ecologists value the gravel base left on abandoned rail tracks?',
          options: [
            'A. It can be sold to pay for luxury apartment construction.',
            'B. It already supports resilient native plants and aids stormwater retention.',
            'C. It prevents pollinators from crossing busy intersections.',
            'D. It eliminates the need for cedar boardwalks or stairways.'
          ],
          answer: 'B',
          evidenceQuote: 'established drought-hardy native grasses along the gravel ballast. By preserving that hardy soil base and adding porous rainwater trenches... cools summer streets and gives pollinators safe flight paths',
          paraphraseMap: 'drought-hardy native grasses + rainwater trenches → supports resilient native plants and aids stormwater retention',
          distractors: 'A、D 无依据；C 与“gives pollinators safe flight paths”相反。',
          analysis: '第二段说明废弃道砟层上已自然长出耐旱乡土草本，结合蓄雨沟槽能滞蓄雨水、降温并惠及传粉昆虫，选 B。'
        },
        {
          qNo: '33', score: 2.5, typeTag: '词义/概念理解题',
          stem: 'What concern is raised by the term "green gentrification" in Paragraph 3?',
          options: [
            'A. Park trees grow too tall and block apartment sunlight.',
            'B. New greenery drives up local rents and displaces longtime residents.',
            'C. Concrete piers collapse under the weight of added garden soil.',
            'D. Freight trains attempt to reclaim the tracks after planting.'
          ],
          answer: 'B',
          evidenceQuote: 'neighboring apartments often undergo rapid luxury renovation, pushing longtime low-income residents and neighborhood repair shops out of the district—a pattern sociologists call "green gentrification."',
          paraphraseMap: 'pushing longtime low-income residents out → drives up local rents and displaces longtime residents',
          distractors: 'A、C、D 均为无中生有。',
          analysis: '第三段紧接着“green gentrification”前解释：高架公园推高周边公寓豪华翻新与租金，挤走低收入老住户与街区修理铺，选 B。'
        },
        {
          qNo: '34', score: 2.5, typeTag: '细节对策题',
          stem: 'How are newer urban park projects addressing earlier criticisms?',
          options: [
            'A. By tearing down elevated arches to build street-level highways.',
            'B. By restricting elevator access strictly to tourists.',
            'C. By adding affordable under-arch spaces and accessible sloped ramps.',
            'D. By replacing native grasses with artificial plastic lawns.'
          ],
          answer: 'C',
          evidenceQuote: 'paired park construction with rent-stabilized community workshops beneath the arches and wide, gently sloped entrance ramps integrated directly into bus stops.',
          paraphraseMap: 'rent-stabilized community workshops + gently sloped entrance ramps → affordable under-arch spaces and accessible sloped ramps',
          distractors: 'A、B、D 均违背第四段改善无障碍通行和稳租空间的做法。',
          analysis: '第四段明确给出两项纠偏举措：桥拱下配置稳租社区工坊以保障平价空间，并建设直连公交站台的宽阔缓坡道便利行动不便者，选 C。'
        },
        {
          qNo: '35', score: 2.5, typeTag: '主旨观点题',
          stem: 'What is the author\'s overall view on elevated botanical parks?',
          options: [
            'A. They offer real ecological and transit value if paired with social equity.',
            'B. They cost far more carbon to reuse than to demolish completely.',
            'C. They should only be built in suburban areas far from bus stops.',
            'D. They fail to attract cyclists or pedestrians in modern cities.'
          ],
          answer: 'A',
          evidenceQuote: 'when green infrastructure is planned alongside housing fairness, old industrial bones can genuinely serve the entire city.',
          paraphraseMap: 'green infrastructure + housing fairness → ecological and transit value if paired with social equity',
          distractors: 'B 与“locks in embodied carbon”相反；C、D 与“integrated into bus stops / pedestrian corridors”不符。',
          analysis: '全文末句总结：只要绿色基础设施与居住公平同步规划，老旧高架桥就能真正惠及整座城市，选 A。'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 城市慢行与生态平衡',
          source: '高架植物公园在城市便利出行与生态环境保护之间取得了良好平衡。',
          reference: 'Elevated botanical parks strike a healthy balance between urban convenience and ecological protection.',
          keyPoints: [
            { label: 'strike a balance between', patterns: ['strike a', 'balance'] }
          ]
        },
        {
          directionLabel: '汉译英 · 可持续城市更新',
          source: '提升可持续绿色基础设施能够有效遏制城市热岛与交通拥堵。',
          reference: 'Upgrading sustainable green infrastructure can effectively curb urban heat and traffic congestion.',
          keyPoints: [
            { label: 'curb... congestion', patterns: ['curb'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 05: 7-choose-5 (campus_growth)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_05',
      sectionKey: 'seven_choose_five',
      topicKey: 'campus_growth',
      title: 'Taking Notes That You Actually Revisit Before Finals',
      stem_text: `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。

Many senior high students fill three thick notebooks every semester, only to watch them gather dust beneath a pile of practice papers before finals. When notes turn into word-for-word copies of the blackboard, reviewing them feels just as exhausting as re-reading the entire textbook. (36)______ The secret is designing pages for retrieval rather than decoration.

First, leave a wide empty margin on the left side of every sheet. During class, jot down main ideas, key examples, and formulas on the right. Within twenty-four hours, fill that blank margin with short test questions or trigger keywords. (37)______ By covering the right column and answering your own margin prompts, you convert passive pages into an instant self-quiz.

Second, paraphrase instead of transcribing. Copying a teacher's exact slide sentences keeps your hands busy while leaving your mind idle. (38)______ Even a slightly rough summary in your own voice forces deeper comprehension and cuts page length in half.

(39)______ Rainbow-colored pages look impressive on social media, yet spending five minutes switching markers mid-lecture breaks your train of thought. Limit yourself to just two signals: one ink color for core rules and a single highlighter for recurring mistakes or tricky exceptions.

Finally, schedule a fifteen-minute "Friday sweep." (40)______ Combine scattered loose handouts, star the two concepts that still feel shaky, and write a three-line weekly takeaway at the bottom. When exam week arrives, those crisp summaries—not unread piles of transcripts—will become your fastest, calmest review map.

A. Third, keep your color-coding system ruthlessly simple.
B. Always copy every blackboard diagram before asking questions.
C. Fortunately, small structural tweaks can turn notes into active study partners.
D. Listen for the logic first, then capture the takeaway in half as many words.
E. Friday afternoons are usually the best time to buy new gel pens and sticky tabs.
F. Before closing your bag for the weekend, sort through the week's pages calmly.
G. Later, you will not need to stare helplessly at dense paragraphs during revision.`,
      optionsPool: [
        'A. Third, keep your color-coding system ruthlessly simple.',
        'B. Always copy every blackboard diagram before asking questions.',
        'C. Fortunately, small structural tweaks can turn notes into active study partners.',
        'D. Listen for the logic first, then capture the takeaway in half as many words.',
        'E. Friday afternoons are usually the best time to buy new gel pens and sticky tabs.',
        'F. Before closing your bag for the weekend, sort through the week\'s pages calmly.',
        'G. Later, you will not need to stare helplessly at dense paragraphs during revision.'
      ],
      sentences: [
        {
          id: 's_1',
          en: 'When notes turn into word-for-word copies of the blackboard, reviewing them feels just as exhausting as re-reading the entire textbook.',
          zh: '当笔记变成黑板板书的逐字抄录时，复习它就会像重读整本教材一样令人精疲力竭。',
          highlightWords: ['word-for-word', 'exhausting']
        },
        {
          id: 's_2',
          en: 'By covering the right column and answering your own margin prompts, you convert passive pages into an instant self-quiz.',
          zh: '盖住右侧栏并回答自己写在边栏的提示问题，你就能把静态书页变成即时自测题。',
          highlightWords: ['margin', 'convert', 'instant']
        },
        {
          id: 's_3',
          en: 'Even a slightly rough summary in your own voice forces deeper comprehension and cuts page length in half.',
          zh: '哪怕是用自己的话写出的略显粗糙的小结，也能迫使大脑加深理解，并把篇幅缩短一半。',
          highlightWords: ['rough', 'comprehension']
        },
        {
          id: 's_4',
          en: 'Limit yourself to just two signals: one ink color for core rules and a single highlighter for recurring mistakes or tricky exceptions.',
          zh: '只给自己保留两种标记信号：一种墨色记录核心规律，一支荧光笔标注常犯错题或棘手特例。',
          highlightWords: ['signals', 'recurring', 'exceptions']
        },
        {
          id: 's_5',
          en: 'When exam week arrives, those crisp summaries—not unread piles of transcripts—will become your fastest, calmest review map.',
          zh: '当考试周来临时，那些精炼的小结——而非从未翻阅过的厚厚抄录本——将成为你最快捷、最从容的复习地图。',
          highlightWords: ['crisp', 'transcripts']
        }
      ],
      vocabNetwork: [
        {
          word: 'retrieval',
          phonetic: '/rɪˈtriːvl/',
          textbookRef: '人教版选择性必修四 Unit 2 P18',
          polysemyAndPos: 'n. 提取，回忆检索（知识提取）',
          wordFamily: 'retrieve v. 检索找回，挽回',
          confusable: { pairs: 'retrieve vs. relieve', mnemonic: 're-trieve(重新找到)=找回提取；re-lieve(减轻)=缓解' },
          synonyms: 'recall, recovery, access',
          antonyms: 'storage only, forgetting',
          collocations: 'active retrieval / memory retrieval'
        },
        {
          word: 'paraphrase',
          phonetic: '/ˈpærəfreɪz/',
          textbookRef: '人教版选择性必修一 Unit 1 P6',
          polysemyAndPos: 'v. 用自己的话转述；n. 意译转述',
          wordFamily: 'paraphrasing n. 同义改写/意译',
          confusable: { pairs: 'paraphrase vs. transcribe', mnemonic: 'para-(换个方式表达)意译，tran-scribe(原封照搬抄写)' },
          synonyms: 'reword, summarize, restate',
          antonyms: 'copy verbatim, quote word-for-word',
          collocations: 'paraphrase key points / paraphrase in your own words'
        },
        {
          word: 'transcribe',
          phonetic: '/trænˈskraɪb/',
          textbookRef: '人教版选择性必修四 Unit 4 P40',
          polysemyAndPos: 'v. 逐字抄录，誊写；转录',
          wordFamily: 'transcript n. 抄本，文字记录；transcription n. 誊写',
          confusable: { pairs: 'transcribe vs. describe', mnemonic: 'trans(跨过去照抄)=抄录，de(向下描摹)=描述' },
          synonyms: 'copy down, record verbatim',
          antonyms: 'summarize, condense',
          collocations: 'transcribe lectures / piles of transcripts'
        },
        {
          word: 'tweak',
          phonetic: '/twiːk/',
          textbookRef: '人教版选择性必修一 Unit 2 P17',
          polysemyAndPos: 'n. 细微调整；v. 微调改进',
          wordFamily: 'tweaked adj. 微调过的',
          confusable: { pairs: 'tweak vs. peak', mnemonic: 'tweak 是动手“微调”，peak 是山峰“顶峰”' },
          synonyms: 'adjustment, fine-tuning, refinement',
          antonyms: 'overhaul',
          collocations: 'small structural tweaks / tweak a schedule'
        },
        {
          word: 'recurring',
          phonetic: '/rɪˈkɜːrɪŋ/',
          textbookRef: '人教版选择性必修二 Unit 1 P6',
          polysemyAndPos: 'adj. 反复出现的，周期性再现的',
          wordFamily: 'recur v. 再次发生；recurrence n. 重现',
          confusable: { pairs: 'recur vs. occur', mnemonic: 're-(再次)recur=反复出现；oc-cur=偶然发生' },
          synonyms: 'repeated, frequent, persistent',
          antonyms: 'one-off, isolated',
          collocations: 'recurring mistakes / recurring theme'
        },
        {
          word: 'shaky',
          phonetic: '/ˈʃeɪki/',
          textbookRef: '人教版必修一 Unit 4 P51',
          polysemyAndPos: 'adj. 尚不牢固的，生疏摇晃的',
          wordFamily: 'shake v. 摇晃；shakily adv. 颤巍巍地',
          confusable: { pairs: 'shaky vs. shallow', mnemonic: 'shaky 指基础/双腿“摇晃不稳”，shallow 指思考/水深“浅薄”' },
          synonyms: 'uncertain, unsteady, weak',
          antonyms: 'solid, mastered',
          collocations: 'feel shaky / on shaky ground'
        },
        {
          word: 'discipline',
          phonetic: '/ˈdɪsəplɪn/',
          textbookRef: '人教版必修一 Unit 1 P16',
          polysemyAndPos: 'n. 自律，规矩；学科；v. 管教约束',
          wordFamily: 'disciplined adj. 自律严明的',
          confusable: { pairs: 'discipline vs. principle', mnemonic: 'discipline 强调行为“自律纪律”，principle 强调思想“原则原理”' },
          synonyms: 'self-control, rigor, order',
          antonyms: 'chaos, slackness',
          collocations: 'study discipline / cultivate discipline'
        },
        {
          word: 'takeaway',
          phonetic: '/ˈteɪkəweɪ/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'n. 核心收获，要点总结；外卖食物',
          wordFamily: '复合词 take + away',
          confusable: { pairs: 'takeaway vs. drawback', mnemonic: 'takeaway 是带走的“干货收获”，drawback 是“缺点弊端”' },
          synonyms: 'key lesson, core insight, summary',
          antonyms: 'trivia',
          collocations: 'weekly takeaway / capture the takeaway'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'When notes turn into word-for-word copies of the blackboard, reviewing them feels just as exhausting as re-reading the entire textbook.',
          zh: '当笔记变成黑板的逐字抄录时，复习起来就像重读整本教材一样令人疲惫。',
          segments: [
            { text: 'When notes turn into word-for-word copies of the blackboard,', role: 'clause', label: '时间/条件状语从句' },
            { text: 'reviewing them feels just as exhausting', role: 'trunk', label: '主干（动名词主语+系表）' },
            { text: 'as re-reading the entire textbook.', role: 'modifier', label: 'as...as 同级比较状语' }
          ],
          trunkSummary: 'reviewing them feels as exhausting as re-reading the textbook',
          modifierSummary: 'When 从句 + 动名词作主语 + as...as 同级比较前后对称',
          gaokaoGrammarPoint: 'as... as... 比较对象在语法形态上必须保持对称（reviewing vs. re-reading）。',
          miniDrill: {
            prompt: '为什么 as 后用 re-reading 而不用 to re-read？',
            answer: '因为主句主语是动名词短语 reviewing them，同级比较两端结构须平行一致。',
            tip: '比较连词 as / than 前后动名词对动名词、不定式对不定式。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Rainbow-colored pages look impressive on social media, yet spending five minutes switching markers mid-lecture breaks your train of thought.',
          zh: '彩虹般五颜六色的笔记发在社交媒体上确实吸睛，但课上花五分钟不停换笔会打断你的思路。',
          segments: [
            { text: 'Rainbow-colored pages look impressive on social media,', role: 'trunk', label: '第一并列分句' },
            { text: 'yet', role: 'connector', label: '转折并列连词' },
            { text: 'spending five minutes switching markers mid-lecture breaks your train of thought.', role: 'trunk', label: '第二并列分句（动名词作主语）' }
          ],
          trunkSummary: 'Rainbow-colored pages look impressive, yet switching markers breaks your train of thought',
          modifierSummary: 'spend time (in) doing 结构嵌套作动名词主语',
          gaokaoGrammarPoint: 'spending... switching... 为动名词作主语，因此谓语动词 breaks 用第三人称单数。',
          miniDrill: {
            prompt: '句中的 train of thought 是什么意思？',
            answer: '固定习语“思路，思考连贯性”。',
            tip: 'train 作熟词生义常表“一系列连贯事物”，如 train of thought（思路）。'
          }
        }
      ],
      questions: [
        { qNo: '36', score: 2.5, typeTag: '总起过渡句', stem: 'Blank 36 in Paragraph 1', answer: 'C', evidenceQuote: 'reviewing them feels just as exhausting... (36)______ The secret is designing pages for retrieval rather than decoration.', paraphraseMap: 'small structural tweaks → designing pages for retrieval', distractors: 'C 项承接前文抄写笔记疲惫的痛点，引出后文“秘诀在于结构微调以便提取”。', analysis: '首段前两句指出死抄笔记难以复习的问题，C 项“幸运的是，微小的结构调整能把笔记变成主动学习伙伴”自然过渡到下句秘诀，选 C。' },
        { qNo: '37', score: 2.5, typeTag: '前后因果句', stem: 'Blank 37 in Paragraph 2', answer: 'G', evidenceQuote: 'fill that blank margin with short test questions or trigger keywords. (37)______ By covering the right column and answering...', paraphraseMap: 'Later during revision vs. stare helplessly at dense paragraphs', distractors: 'G 项说明左侧写提示词后带来的复习收益，衔接后句盖住右栏自测的操作。', analysis: '前句介绍课后24小时在左栏写自测问题或关键词，G 项承接“日后复习时便不必对着密密麻麻的段落发愁”，选 G。' },
        { qNo: '38', score: 2.5, typeTag: '段内解释句', stem: 'Blank 38 in Paragraph 3', answer: 'D', evidenceQuote: 'paraphrase instead of transcribing... (38)______ Even a slightly rough summary in your own voice... cuts page length in half.', paraphraseMap: 'capture the takeaway in half as many words → cuts page length in half', distractors: 'D 项与后句“cuts page length in half”构成精准数字与逻辑复现。', analysis: '本段主张意译而非照抄，D 项“先听懂逻辑，再用一半的字数抓住要点”恰当连接前句批评抄写与后句强调自身总结，选 D。' },
        { qNo: '39', score: 2.5, typeTag: '段落主题句', stem: 'Blank 39 in Paragraph 4', answer: 'A', evidenceQuote: '(39)______ Rainbow-colored pages look impressive... Limit yourself to just two signals', paraphraseMap: 'First... Second... → Third, keep your color-coding system ruthlessly simple', distractors: 'A 项结构上与前两段 First/Second 严密对齐，内容上领起下文批驳彩虹笔记、限制双色标记。', analysis: '前两段首句分别为 First 和 Second，第四段缺 Third 主题句，且下文围绕彩色标记过多展开，选 A。' },
        { qNo: '40', score: 2.5, typeTag: '动作衔接句', stem: 'Blank 40 in Paragraph 5', answer: 'F', evidenceQuote: 'schedule a fifteen-minute "Friday sweep." (40)______ Combine scattered loose handouts, star the two concepts...', paraphraseMap: 'Friday sweep → Before closing your bag for the weekend, sort through the week\'s pages', distractors: 'E 项买文具偏离主旨；F 项点出周五放学前整理本周笔记的动作。', analysis: '前句提出15分钟“周五清扫”，F 项具体化为“周末合上书包前，静下心整理本周笔记”，再引出合并散页与星标重点，选 F。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 学习习惯培养',
          source: '用自己的话总结重点有助于学生培养批判性思维并激发持久动力。',
          reference: 'Summarizing key points in your own words helps students cultivate critical thinking and spark lasting motivation.',
          keyPoints: [
            { label: 'cultivate critical thinking', patterns: ['critical thinking'] }
          ]
        },
        {
          directionLabel: '汉译英 · 高中成长基石',
          source: '自律的复习习惯能为高中生未来的学业成长打下坚实基础。',
          reference: 'Disciplined review habits can lay a solid foundation for senior high students’ future growth.',
          keyPoints: [
            { label: 'lay a solid foundation for', patterns: ['solid foundation'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 06: Cloze (charity_community)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_06',
      sectionKey: 'cloze',
      topicKey: 'charity_community',
      title: 'Building Little Free Libraries Shaped Like Old Postboxes',
      stem_text: `阅读下面短文，从每题所给的A、B、C和D四个选项中，选出可以填入空白处的最佳选项。

When our neighborhood post office modernized its lobby last spring, three retired green steel postboxes were left stacked behind the maintenance shed. Instead of letting them end up as scrap metal, Grandpa Lin, a retired carpenter on Elm Lane, had an unusual (41)______. "What if we turn them into tiny weatherproof libraries?" he asked our high-school volunteer club.

We (42)______ jumped at the idea. Over two sunny weekends, we sanded away peeling paint, fitted cedar shelves inside each curved frame, and added small clear acrylic windows so passersby could (43)______ the titles inside without opening the door. Across the top, we stenciled a simple (44)______: "Take a story, leave a story."

At first, we worried the boxes might stand (45)______—or worse, collect damp flyers instead of books. On the morning we mounted the first postbox outside the community bakery, only a handful of children stopped to (46)______ curiously through the window. Nobody reached for the brass handle. Feeling slightly (47)______, I walked home wondering whether busy commuters still cared about paper books.

Three days later, however, rain forced me to shelter under the bakery awning—and there stood Mrs. Zhao, our retired biology teacher, carefully slipping three gardening guides onto the middle shelf. Inside the front cover of each book, she had taped a small yellow card (48)______ why she loved it. By the end of that week, the shelves were nearly (49)______—not empty from neglect, but bustling with new arrivals ranging from detective novels to picture books.

Encouraged, we installed the remaining two postbox libraries near the metro exit and the pocket park. Soon a quiet (50)______ formed across the street: readers began replying to one another on sticky notes tucked inside margins. One teenager wrote on a worn astronomy book, "Read this during exam stress—the stars helped me (51)______ down." Another neighbor sketched a tiny cup of tea beside a poetry collection and added, "Best read on a rainy afternoon."

Last Saturday, while I was wiping rainwater off the metro-exit box, a young father lifted his daughter up so she could (52)______ a fairy-tale book inside. Watching her beam as she chose a blue storybook, Grandpa Lin patted my shoulder (53)______. Those old postboxes no longer carried stamped envelopes, yet they still (54)______ something just as precious—quiet encouragement passed from one (55)______ hand to another.

41. A. complaint     B. proposal      C. excuse        D. barrier
42. A. reluctantly   B. eagerly       C. silently      D. nervously
43. A. spot          B. hide          C. rewrite       D. copy
44. A. warning       B. rule          C. invitation    D. address
45. A. crowded       B. unnoticed     C. noisy         D. broken
46. A. peek          B. knock         C. march         D. shout
47. A. proud         B. relieved      C. discouraged   D. amused
48. A. doubting      B. explaining    C. hiding        D. questioning
49. A. dusty         B. identical     C. overflowing   D. locked
50. A. habit         B. argument      C. contest       D. storm
51. A. break         B. settle        C. turn          D. fall
52. A. tear          B. borrow        C. sell          D. print
53. A. warmly        B. strictly      C. bitterly      D. coldly
54. A. delayed       B. refused       C. delivered     D. forgot
55. A. greedy        B. tired         C. lonely        D. caring`,
      sentences: [
        {
          id: 's_1',
          en: 'Instead of letting them end up as scrap metal, Grandpa Lin, a retired carpenter on Elm Lane, had an unusual proposal.',
          zh: '榆树巷的退休木匠林爷爷没有任由这些废旧邮筒当成废铁处理，而是提出了一个与众不同的提议。',
          highlightWords: ['scrap', 'carpenter', 'proposal']
        },
        {
          id: 's_2',
          en: 'We sanded away peeling paint, fitted cedar shelves inside each curved frame, and added small clear acrylic windows so passersby could spot the titles inside.',
          zh: '我们打磨掉剥落的旧漆，在弧形箱体内装上雪松木隔板，并镶上透明亚克力小窗，好让路人一眼看到里面的书名。',
          highlightWords: ['sanded', 'peeling', 'acrylic']
        },
        {
          id: 's_3',
          en: 'Inside the front cover of each book, she had taped a small yellow card explaining why she loved it.',
          zh: '在每本书的封面内页，她都贴了一张黄色小卡片，写着自己喜爱这本书的原因。',
          highlightWords: ['taped', 'explaining']
        },
        {
          id: 's_4',
          en: 'Soon a quiet habit formed across the street: readers began replying to one another on sticky notes tucked inside margins.',
          zh: '很快，整条街养成了一个安静的习惯：读者们开始在夹于书页空白处的便利贴上互相留言回应。',
          highlightWords: ['sticky', 'margins']
        },
        {
          id: 's_5',
          en: 'Those old postboxes no longer carried stamped envelopes, yet they still delivered something just as precious—quiet encouragement passed from one caring hand to another.',
          zh: '那些老邮筒虽不再投递贴着邮票的信封，却依然传递着同样珍贵的东西——从一双温暖的手递向另一双手的静默鼓舞。',
          highlightWords: ['stamped', 'delivered', 'precious']
        }
      ],
      vocabNetwork: [
        {
          word: 'proposal',
          phonetic: '/prəˈpəʊzl/',
          textbookRef: '人教版必修二 Unit 1 P4',
          polysemyAndPos: 'n. 提议，倡议方案；求婚',
          wordFamily: 'propose v. 提议，打算',
          confusable: { pairs: 'proposal vs. purpose', mnemonic: 'proposal 是具体可讨论的“提议方案”，purpose 是抽象“目的意图”' },
          synonyms: 'suggestion, plan, initiative',
          antonyms: 'rejection, objection',
          collocations: 'unusual proposal / put forward a proposal'
        },
        {
          word: 'stencil',
          phonetic: '/ˈstensl/',
          textbookRef: '人教版选择性必修三 Unit 1 P7',
          polysemyAndPos: 'v. 用模版刷印（文字/图案）；n. 镂空模版',
          wordFamily: 'stenciled adj. 模板印制的',
          confusable: { pairs: 'stencil vs. pencil', mnemonic: 'pencil 是手写铅笔，stencil 是镂空喷印模版' },
          synonyms: 'print, stamp, paint',
          antonyms: 'erase',
          collocations: 'stencil an invitation / stencil letters'
        },
        {
          word: 'peek',
          phonetic: '/piːk/',
          textbookRef: '人教版选择性必修四 Unit 2 P16',
          polysemyAndPos: 'v. 好奇地偷看，窥视；n. 一瞥',
          wordFamily: 'peekaboo n. 躲猫猫游戏',
          confusable: { pairs: 'peek vs. peak', mnemonic: 'peek(ee 两只眼睛偷看)，peak(a 像尖山峰)' },
          synonyms: 'glance, peer, peep',
          antonyms: 'stare boldly, ignore',
          collocations: 'peek through the window / take a quick peek'
        },
        {
          word: 'awning',
          phonetic: '/ˈɔːnɪŋ/',
          textbookRef: '人教版选择性必修二 Unit 3 P28',
          polysemyAndPos: 'n. （商店门外的）遮阳/遮雨篷',
          wordFamily: '无常见派生词',
          confusable: { pairs: 'awning vs. yawning', mnemonic: 'awning 是遮雨篷，yawning 是打哈欠' },
          synonyms: 'canopy, shelter, overhang',
          antonyms: 'open sky',
          collocations: 'shelter under the awning / shop awning'
        },
        {
          word: 'overflowing',
          phonetic: '/ˌəʊvəˈfləʊɪŋ/',
          textbookRef: '人教版必修三 Unit 1 P8',
          polysemyAndPos: 'adj. 装得满满溢出、充盈的',
          wordFamily: 'overflow v. 溢出，挤满 n. 溢出物',
          confusable: { pairs: 'overflow vs. overlook', mnemonic: 'over+flow(流出来)=溢满；over+look=俯瞰/忽略' },
          synonyms: 'brimming, packed, full',
          antonyms: 'empty, depleted',
          collocations: 'nearly overflowing / overflowing with books'
        },
        {
          word: 'beam',
          phonetic: '/biːm/',
          textbookRef: '人教版选择性必修一 Unit 4 P41',
          polysemyAndPos: 'v. 眉开眼笑，喜气洋洋；n. 光束；横梁',
          wordFamily: 'beaming adj. 容光焕发的，笑逐颜开的',
          confusable: { pairs: 'beam vs. gleam', mnemonic: 'beam 常指明朗“光束/灿烂笑容”，gleam 指微弱“闪烁微光”' },
          synonyms: 'smile brightly, glow, grin',
          antonyms: 'frown, scowl',
          collocations: 'watch her beam / beam with pride'
        },
        {
          word: 'deliver',
          phonetic: '/dɪˈlɪvə(r)/',
          textbookRef: '人教版必修三 Unit 2 P17',
          polysemyAndPos: 'v. 投递，传递（善意/信件）；发表（演讲）',
          wordFamily: 'delivery n. 投递；发表',
          confusable: { pairs: 'deliver vs. recover', mnemonic: 'deliver 传递交付，recover 康复取回' },
          synonyms: 'convey, pass on, carry',
          antonyms: 'withhold, intercept',
          collocations: 'deliver encouragement / deliver a speech'
        },
        {
          word: 'dedication',
          phonetic: '/ˌdedɪˈkeɪʃn/',
          textbookRef: '人教版选择性必修二 Unit 1 P3',
          polysemyAndPos: 'n. 奉献精神，专注投入',
          wordFamily: 'dedicate v. 致力于，奉献；dedicated adj. 专注投入的',
          confusable: { pairs: 'dedication vs. education', mnemonic: 'dedicate(奉献投身)，educate(教育培养)' },
          synonyms: 'commitment, devotion, passion',
          antonyms: 'apathy, neglect',
          collocations: 'volunteer dedication / community dedication'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'We sanded away peeling paint, fitted cedar shelves inside each curved frame, and added small clear acrylic windows so passersby could spot the titles inside without opening the door.',
          zh: '我们打磨掉起皮的旧漆，在弧形箱体里安装雪松木隔板，并加上透明亚克力小窗，好让路人不用开门就能看到里面的书名。',
          segments: [
            { text: 'We sanded away peeling paint, fitted cedar shelves inside each curved frame, and added small clear acrylic windows', role: 'trunk', label: '三动词并列谓语主干' },
            { text: 'so passersby could spot the titles inside', role: 'clause', label: 'so引导目的状语从句' },
            { text: 'without opening the door.', role: 'modifier', label: '介词短语作伴随条件状语' }
          ],
          trunkSummary: 'We sanded paint, fitted shelves, and added windows',
          modifierSummary: '三连动作并列 + so 目的从句 + without doing 方式状语',
          gaokaoGrammarPoint: 'sanded..., fitted..., and added... 构成精准手工劳作动作链。',
          miniDrill: {
            prompt: '句中的 peeling 为何使用现在分词作前置定语？',
            answer: '表示“正在剥落起皮的”进行状态，类似于 falling leaves。',
            tip: '不及物动词的 -ing 分词作定语表正在进行；-ed 分词表已经完成。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Those old postboxes no longer carried stamped envelopes, yet they still delivered something just as precious—quiet encouragement passed from one caring hand to another.',
          zh: '那些老邮筒不再装盛贴着邮票的信封，却依然投递着同样珍贵的东西——从一双关切的手传向另一双手的默默鼓舞。',
          segments: [
            { text: 'Those old postboxes no longer carried stamped envelopes,', role: 'trunk', label: '前并列分句' },
            { text: 'yet', role: 'connector', label: '转折连词' },
            { text: 'they still delivered something just as precious', role: 'trunk', label: '后并列分句（形容词后置修饰不定代词）' },
            { text: '—quiet encouragement passed from one caring hand to another.', role: 'modifier', label: '破折号同位解释（含过去分词后置定语）' }
          ],
          trunkSummary: 'postboxes no longer carried envelopes, yet they delivered something precious',
          modifierSummary: '复合不定代词+形容词后置 + 破折号同位语扩展',
          gaokaoGrammarPoint: 'something (just as) precious 遵循“形容词修饰复合不定代词必须后置”原则。',
          miniDrill: {
            prompt: '为何 passed 用过去分词修饰 quiet encouragement？',
            answer: '因为鼓舞（encouragement）是“被传递”的，与 pass 为被动关系。',
            tip: '过去分词短语紧跟抽象名词后作后置定语，令结尾凝练有力。'
          }
        }
      ],
      questions: [
        { qNo: '41', score: 1.0, typeTag: '完形名词辨析', stem: 'Grandpa Lin... had an unusual (41)______.', options: ['A. complaint', 'B. proposal', 'C. excuse', 'D. barrier'], answer: 'B', evidenceQuote: 'What if we turn them into tiny weatherproof libraries?', paraphraseMap: '提出把废邮筒改造成图书角的提议', distractors: 'A 抱怨、C 借口、D 障碍均不符。', analysis: '林爷爷提问把旧邮筒改造成迷你防雨图书馆，这是一个有创意的提议（proposal），选 B。' },
        { qNo: '42', score: 1.0, typeTag: '完形副词辨析', stem: 'We (42)______ jumped at the idea.', options: ['A. reluctantly', 'B. eagerly', 'C. silently', 'D. nervously'], answer: 'B', evidenceQuote: 'jumped at the idea... Over two sunny weekends, we sanded...', paraphraseMap: '热切欣然响应', distractors: 'A 勉强地、C 沉默地、D 紧张地均与 jumped at（欣然接受）冲突。', analysis: '由下文两个周末积极打磨刷漆可知，志愿社团的同学们热情地（eagerly）响应了这个点子，选 B。' },
        { qNo: '43', score: 1.0, typeTag: '完形动词辨析', stem: 'so passersby could (43)______ the titles inside without opening the door.', options: ['A. spot', 'B. hide', 'C. rewrite', 'D. copy'], answer: 'A', evidenceQuote: 'clear acrylic windows... without opening the door', paraphraseMap: '透过透明窗一眼看见书名', distractors: 'B 隐藏、C 重写、D 抄写均与“透明小窗”功能不符。', analysis: '装透明亚克力小窗是为了让路人不开门也能看到（spot）里面的书名，选 A。' },
        { qNo: '44', score: 1.0, typeTag: '完形名词辨析', stem: 'we stenciled a simple (44)______: "Take a story, leave a story."', options: ['A. warning', 'B. rule', 'C. invitation', 'D. address'], answer: 'C', evidenceQuote: 'Take a story, leave a story.', paraphraseMap: '友好的邀请语', distractors: 'A 警告、B 严厉规则、D 地址均不如 invitation 贴合温暖共享语气。', analysis: '“带走一个故事，留下一段故事”是对路人友善的邀请语（invitation），选 C。' },
        { qNo: '45', score: 1.0, typeTag: '完形形容词', stem: 'we worried the boxes might stand (45)______', options: ['A. crowded', 'B. unnoticed', 'C. noisy', 'D. broken'], answer: 'B', evidenceQuote: 'or worse, collect damp flyers instead of books', paraphraseMap: '无人问津/被忽视', distractors: 'A 拥挤、C 吵闹、D 破损不符合后句没人在乎的担忧。', analysis: '刚安放时大家担心邮筒无人理会（stand unnoticed），甚至只塞满潮湿传单，选 B。' },
        { qNo: '46', score: 1.0, typeTag: '完形动作动词', stem: 'only a handful of children stopped to (46)______ curiously through the window.', options: ['A. peek', 'B. knock', 'C. march', 'D. shout'], answer: 'A', evidenceQuote: 'curiously through the window. Nobody reached for the brass handle.', paraphraseMap: '好奇地透过小窗窥看', distractors: 'B 敲打、C 行军、D 大喊不搭 through the window。', analysis: '孩子们停下来透过小窗好奇地往里瞧（peek），却没人敢伸手拉把手，选 A。' },
        { qNo: '47', score: 1.0, typeTag: '完形情感形容词', stem: 'Feeling slightly (47)______, I walked home', options: ['A. proud', 'B. relieved', 'C. discouraged', 'D. amused'], answer: 'C', evidenceQuote: 'Nobody reached for the brass handle... wondering whether busy commuters still cared', paraphraseMap: '无人借阅令人略感气馁', distractors: 'A 骄傲、B 宽慰、D 被逗乐不符无人问津后的失落。', analysis: '第一天没人拉门借书，作者心里有些气馁（discouraged），怀疑上班族是否还爱看纸质书，选 C。' },
        { qNo: '48', score: 1.0, typeTag: '完形非谓语动词', stem: 'she had taped a small yellow card (48)______ why she loved it.', options: ['A. doubting', 'B. explaining', 'C. hiding', 'D. questioning'], answer: 'B', evidenceQuote: 'taped a small yellow card... why she loved it', paraphraseMap: '卡片说明喜爱的原因', distractors: 'A 怀疑、C 隐藏、D 质疑均违背推荐图书初衷。', analysis: '赵老师贴的黄色小卡片上写着解释（explaining）她为何喜欢这本书的话，选 B。' },
        { qNo: '49', score: 1.0, typeTag: '完形上下文呼应', stem: 'the shelves were nearly (49)______—not empty from neglect, but bustling with new arrivals', options: ['A. dusty', 'B. identical', 'C. overflowing', 'D. locked'], answer: 'C', evidenceQuote: 'not empty from neglect, but bustling with new arrivals', paraphraseMap: '书籍满满当当几乎溢出来', distractors: 'A 积灰、B 相同、D 上锁均与“bustling with new arrivals”相悖。', analysis: '“not empty... but bustling with new arrivals”提示书架几乎快装满溢出（overflowing），选 C。' },
        { qNo: '50', score: 1.0, typeTag: '完形名词辨析', stem: 'Soon a quiet (50)______ formed across the street: readers began replying to one another', options: ['A. habit', 'B. argument', 'C. contest', 'D. storm'], answer: 'A', evidenceQuote: 'readers began replying to one another on sticky notes', paraphraseMap: '街坊邻里养成安静互留便签的习惯', distractors: 'B 争吵、C 竞赛、D 风暴不符温馨书缘交流。', analysis: '读者们开始在书页里夹便利贴互相回信，整条街逐渐形成了这个美好的小习惯（habit），选 A。' },
        { qNo: '51', score: 1.0, typeTag: '完形短语动词', stem: 'the stars helped me (51)______ down.', options: ['A. break', 'B. settle', 'C. turn', 'D. fall'], answer: 'B', evidenceQuote: 'Read this during exam stress', paraphraseMap: '考前焦虑时仰望星空静下心来', distractors: 'break down 崩溃/抛锚；turn down 拒绝/调低；fall down 跌倒。', analysis: '在考试压力下读这本天文书，星空让我沉静下来（settle down），选 B。' },
        { qNo: '52', score: 1.0, typeTag: '完形动词辨析', stem: 'lifted his daughter up so she could (52)______ a fairy-tale book inside.', options: ['A. tear', 'B. borrow', 'C. sell', 'D. print'], answer: 'B', evidenceQuote: 'Watching her beam as she chose a blue storybook', paraphraseMap: '挑选借阅童话书', distractors: 'A 撕毁、C 售卖、D 印刷皆非迷你图书馆功能。', analysis: '年轻爸爸举起女儿，好让她从高处的邮筒图书馆里挑选借阅（borrow）一本童话书，选 B。' },
        { qNo: '53', score: 1.0, typeTag: '完形副词辨析', stem: 'Grandpa Lin patted my shoulder (53)______.', options: ['A. warmly', 'B. strictly', 'C. bitterly', 'D. coldly'], answer: 'A', evidenceQuote: 'Watching her beam as she chose a blue storybook', paraphraseMap: '欣慰温暖地拍肩', distractors: 'B 严厉地、C 痛苦地、D 冷漠地均不合氛围。', analysis: '看到小女孩选书开心微笑，林爷爷欣慰又温暖地（warmly）拍拍我的肩膀，选 A。' },
        { qNo: '54', score: 1.0, typeTag: '完形动词辨析', stem: 'no longer carried stamped envelopes, yet they still (54)______ something just as precious', options: ['A. delayed', 'B. refused', 'C. delivered', 'D. forgot'], answer: 'C', evidenceQuote: 'no longer carried stamped envelopes... passed from one... hand to another', paraphraseMap: '像邮筒投递信件一样传递珍贵鼓舞', distractors: 'A 延迟、B 拒绝、D 遗忘不与旧邮筒的“投递”职能呼应。', analysis: '邮筒的本职是投递（deliver）信件，如今依旧投递着同样珍贵的鼓励，形成绝妙隐喻呼应，选 C。' },
        { qNo: '55', score: 1.0, typeTag: '完形主题形容词', stem: 'passed from one (55)______ hand to another.', options: ['A. greedy', 'B. tired', 'C. lonely', 'D. caring'], answer: 'D', evidenceQuote: 'quiet encouragement passed from one... hand to another', paraphraseMap: '一颗颗关爱邻里的手接力传递', distractors: 'A 贪婪的、B 疲惫的、C 孤单的均弱于或偏离社区温情主旨。', analysis: '从林爷爷、赵老师到留便利贴的邻里，善意在一双双充满关爱的（caring）手之间接力传递，选 D。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 社区微公益',
          source: '社区共享书箱通过日常点滴善举传递温暖，让陌生人变成了关照彼此的邻里。',
          reference: 'Community book boxes pass on warmth through everyday acts and turn strangers into caring neighbors.',
          keyPoints: [
            { label: 'pass on warmth through everyday acts', patterns: ['pass on warmth'] }
          ]
        },
        {
          directionLabel: '汉译英 · 奉献与感恩',
          source: '志愿者的无私奉献对整个街区产生了持久而深远的影响。',
          reference: 'The volunteers’ selfless dedication made a lasting difference to the whole neighborhood.',
          keyPoints: [
            { label: 'make a lasting difference', patterns: ['lasting difference'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 07: Grammar Cloze (sports_teamwork)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_07',
      sectionKey: 'grammar_cloze',
      topicKey: 'sports_teamwork',
      title: 'Dragon Boat Heritage Racing on Jingzhou Lakes',
      stem_text: `阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。

Every early summer, the quiet surface of Donghu Lake in Jingzhou ripples to the deep, steady thunder of wooden drums. Twenty-two paddlers lean forward in unison, their oars slicing the green water (56)______ a single silver arc as painted dragon heads surge toward the finish banner.

Unlike solo track events, dragon boat racing rewards collective rhythm above individual strength. Perched at the bow, the drummer sets the tempo, (57)______ the steersperson at the stern guides the narrow vessel straight across shifting currents. Even the strongest rower cannot help the crew win if one oar falls half a beat behind, (58)______ synchronization is the true engine of speed.

In recent years, Jingzhou's historic waterway clubs (59)______(welcome) a new wave of teenage participants. Local high schools now partner with veteran boatbuilders to organize seasonal youth leagues, teaching students how cedar hulls (60)______(carve) and why teamwork keeps an ancient Chu tradition alive.

Training starts long before competition day. After school, students run lakeside laps to build (61)______(physical) steady stamina before practicing dry-land paddle drills on wooden benches. Whenever muscles ache during the final hundred meters of a race, crewmates draw courage (62)______ the unified shouts echoing across the hull.

Last May, a mixed youth squad from three neighboring schools narrowly edged ahead in the regional finals—not through flashy solo bursts, (63)______ by holding an unbroken stroke rate through sudden headwinds. Standing dripping on the wooden dock afterward, teenagers who had barely known one another a month (64)______(early) celebrated a shared triumph, proving that ancient oars still inspire modern (65)______(persevere).`,
      sentences: [
        {
          id: 's_1',
          en: 'Twenty-two paddlers lean forward in unison, their oars slicing the green water in a single silver arc as painted dragon heads surge toward the finish banner.',
          zh: '二十二名划手整齐前倾，船桨划破碧水扬起一道银弧，彩绘龙头向着终点彩旗疾驰而去。',
          highlightWords: ['unison', 'slicing', 'surge']
        },
        {
          id: 's_2',
          en: 'Unlike solo track events, dragon boat racing rewards collective rhythm above individual strength.',
          zh: '与单人田径项目不同，龙舟竞渡看重集体的节奏更胜过单兵蛮力。',
          highlightWords: ['collective', 'rhythm']
        },
        {
          id: 's_3',
          en: 'Local high schools now partner with veteran boatbuilders to organize seasonal youth leagues, teaching students how cedar hulls are carved.',
          zh: '当地高中如今与资深造船老师傅合作举办季节性青少年联赛，向学生传授雪松船体是如何雕琢而成的。',
          highlightWords: ['leagues', 'hulls', 'carved']
        },
        {
          id: 's_4',
          en: 'Whenever muscles ache during the final hundred meters of a race, crewmates draw courage from the unified shouts echoing across the hull.',
          zh: '每当冲刺最后一百米肌肉酸痛时，队友们便从回荡在船身的整齐号子声中汲取勇气。',
          highlightWords: ['ache', 'unified', 'echoing']
        },
        {
          id: 's_5',
          en: 'Standing dripping on the wooden dock afterward, teenagers celebrated a shared triumph, proving that ancient oars still inspire modern perseverance.',
          zh: '赛后浑身滴水站在木码头上，少年们欢庆着共同的胜利，证明了古老的船桨至今依然激发着现代人的坚韧毅力。',
          highlightWords: ['dripping', 'triumph', 'perseverance']
        }
      ],
      vocabNetwork: [
        {
          word: 'unison',
          phonetic: '/ˈjuːnɪsn/',
          textbookRef: '人教版必修二 Unit 5 P54',
          polysemyAndPos: 'n. 一致，齐声，同步协同（in unison）',
          wordFamily: 'unite v. 团结；unified adj. 统一的',
          confusable: { pairs: 'unison vs. union', mnemonic: 'in unison 表动作/声音“高度同步”，union 表组织“联盟工会”' },
          synonyms: 'harmony, synchronization, accord',
          antonyms: 'discord, chaos',
          collocations: 'lean forward in unison / shout in unison'
        },
        {
          word: 'synchronization',
          phonetic: '/ˌsɪŋkrənaɪˈzeɪʃn/',
          textbookRef: '人教版选择性必修四 Unit 2 P19',
          polysemyAndPos: 'n. 同步，步调一致',
          wordFamily: 'synchronize v. 使同步；synchronized adj. 同步的',
          confusable: { pairs: 'synchronize vs. synthesize', mnemonic: 'chron(时间)+ize=时间同步；syn+thes(放)=合成综合' },
          synonyms: 'coordination, timing, alignment',
          antonyms: 'mismatch, lag',
          collocations: 'stroke synchronization / achieve synchronization'
        },
        {
          word: 'stamina',
          phonetic: '/ˈstæmɪnə/',
          textbookRef: '人教版必修一 Unit 3 P41',
          polysemyAndPos: 'n. 耐力，持久体能',
          wordFamily: '无常见派生词（不可数名词）',
          confusable: { pairs: 'stamina vs. vitamin', mnemonic: 'stamina 是“持久耐力”，vitamin 是“维生素”' },
          synonyms: 'endurance, staying power, grit',
          antonyms: 'exhaustion, frailty',
          collocations: 'build stamina / physical stamina'
        },
        {
          word: 'unified',
          phonetic: '/ˈjuːnɪfaɪd/',
          textbookRef: '人教版必修一 Unit 3 P38',
          polysemyAndPos: 'adj. 团结一致的，齐心统一的',
          wordFamily: 'unify v. 统一；unity n. 团结',
          confusable: { pairs: 'unified vs. unique', mnemonic: 'unified(联合为一)，unique(独一无二)' },
          synonyms: 'coordinated, united, collective',
          antonyms: 'divided, scattered',
          collocations: 'unified shouts / unified team'
        },
        {
          word: 'triumph',
          phonetic: '/ˈtraɪʌmf/',
          textbookRef: '人教版必修三 Unit 4 P43',
          polysemyAndPos: 'n. 胜利，重大成功；v. 获胜',
          wordFamily: 'triumphant adj. 凯旋的，胜利喜悦的',
          confusable: { pairs: 'triumph vs. trumpet', mnemonic: 'triumph 是“凯旋胜利”，trumpet 是“小号喇叭”' },
          synonyms: 'victory, conquest, achievement',
          antonyms: 'defeat, setback',
          collocations: 'shared triumph / triumph over adversity'
        },
        {
          word: 'perseverance',
          phonetic: '/ˌpɜːsɪˈvɪərəns/',
          textbookRef: '人教版选择性必修四 Unit 4 P40',
          polysemyAndPos: 'n. 毅力，坚韧不拔',
          wordFamily: 'persevere v. 坚持不懈；persevering adj. 锲而不舍的',
          confusable: { pairs: 'perseverance vs. preservation', mnemonic: 'persevere 坚持奋斗→毅力；preserve 保护保存→文物保护' },
          synonyms: 'persistence, tenacity, determination',
          antonyms: 'surrender, quitting',
          collocations: 'inspire perseverance / grit and perseverance'
        },
        {
          word: 'coordinate',
          phonetic: '/kəʊˈɔːdɪneɪt/',
          textbookRef: '人教版必修一 Unit 3 P40',
          polysemyAndPos: 'v. 协调配合；n. 坐标',
          wordFamily: 'coordination n. 协调配合；coordinated adj. 协同的',
          confusable: { pairs: 'coordinate vs. cooperate', mnemonic: 'coordinate 强调各方节奏“协调一致”，cooperate 强调共同“合作”' },
          synonyms: 'align, synchronize, harmonize',
          antonyms: 'clash, disrupt',
          collocations: 'coordinate strokes / team coordination'
        },
        {
          word: 'surge',
          phonetic: '/sɜːdʒ/',
          textbookRef: '人教版选择性必修三 Unit 3 P31',
          polysemyAndPos: 'v. 奔涌向前，急剧冲刺；n. 激增浪潮',
          wordFamily: 'surging adj. 奔涌的',
          confusable: { pairs: 'surge vs. urge', mnemonic: 's 开头的 surge 像波浪向前“冲涌”，urge 是“敦促”' },
          synonyms: 'charge, sweep, dash',
          antonyms: 'recede, stall',
          collocations: 'surge toward the finish / surge of energy'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Twenty-two paddlers lean forward in unison, their oars slicing the green water in a single silver arc as painted dragon heads surge toward the finish banner.',
          zh: '二十二名划手整齐前倾，船桨在碧水中划出一道银色弧线，彩绘龙头向着终点彩旗疾驰冲刺。',
          segments: [
            { text: 'Twenty-two paddlers lean forward in unison,', role: 'trunk', label: '主干（主谓+状语）' },
            { text: 'their oars slicing the green water in a single silver arc', role: 'modifier', label: '独立主格结构作伴随状语' },
            { text: 'as painted dragon heads surge toward the finish banner.', role: 'clause', label: 'as引导时间伴随状语从句' }
          ],
          trunkSummary: 'Twenty-two paddlers lean forward in unison',
          modifierSummary: '独立主格结构 their oars slicing... + as 时间伴随从句',
          gaokaoGrammarPoint: '独立主格结构：名词短语 their oars 充当非谓语 slicing 的独立逻辑主语，描绘细腻动感画面。',
          miniDrill: {
            prompt: '为什么 their oars slicing 前面不加动词 are？',
            answer: '因为整块为独立主格伴随状语，不能出现完整谓语动词（除非添加连词如 and/with）。',
            tip: '逗号后若无连词却出现新名词+动作，需用独立主格（n. + doing/done）。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'Standing dripping on the wooden dock afterward, teenagers who had barely known one another a month earlier celebrated a shared triumph, proving that ancient oars still inspire modern perseverance.',
          zh: '赛后站在木码头上浑身滴着水，一个月前还彼此陌生的少年们共同庆祝胜利，证明古老船桨依然激发着当代人的坚毅品格。',
          segments: [
            { text: 'Standing dripping on the wooden dock afterward,', role: 'modifier', label: '现在分词作时间/伴随状语' },
            { text: 'teenagers', role: 'trunk', label: '主语' },
            { text: 'who had barely known one another a month earlier', role: 'clause', label: '定语从句（含过去完成时对比）' },
            { text: 'celebrated a shared triumph,', role: 'trunk', label: '谓语+宾语' },
            { text: 'proving that ancient oars still inspire modern perseverance.', role: 'modifier', label: '现在分词结果状语（含宾语从句）' }
          ],
          trunkSummary: 'teenagers celebrated a shared triumph',
          modifierSummary: 'Standing... 状语 + who 过去完成时定从 + proving... 结果状语',
          gaokaoGrammarPoint: 'had barely known（在庆祝之前早就几乎不认识）准确运用过去完成时，与 celebrated 形成时间纵深。',
          miniDrill: {
            prompt: '句末的 inspire 在此为何用一般现在时而非过去时 inspired？',
            answer: '因为宾语从句陈述的是跨越时代的客观真理与文化规律，一般现在时不受主句过去时限制。',
            tip: '格言、客观规律及普遍道理在宾从中使用一般现在时。'
          }
        }
      ],
      questions: [
        { qNo: '56', score: 1.5, typeTag: '介词固定搭配', stem: 'slicing the green water (56)______ a single silver arc', answer: 'in', evidenceQuote: 'slicing the green water (56)______ a single silver arc', paraphraseMap: 'in a ... arc 呈弧形', distractors: '“呈……形状/弧线”固定用介词 in。', analysis: '表示“呈一道银色弧线”用介词短语 in a single silver arc，故填 in。' },
        { qNo: '57', score: 1.5, typeTag: '并列对比连词', stem: 'the drummer sets the tempo, (57)______ the steersperson at the stern guides', answer: 'while', evidenceQuote: 'the drummer sets the tempo, (57)______ the steersperson at the stern guides', paraphraseMap: '对比鼓手与舵手各司其职', distractors: 'while 表前后两方画面/职责并列对比“而”。', analysis: '前半句写船头鼓手定节奏，后半句写船尾舵手掌方向，构成对比并列，填 while。' },
        { qNo: '58', score: 1.5, typeTag: '因果连词', stem: 'cannot help the crew win if one oar falls half a beat behind, (58)______ synchronization is the true engine of speed.', answer: 'because/for/as/since', evidenceQuote: 'cannot help the crew win if one oar falls half a beat behind, (58)______ synchronization is', paraphraseMap: '解释前面为何单人强也没用', distractors: '注意前逗号后完整因果逻辑（此处填 for/because/as/since 均可，高考常填 because 或 for）。', analysis: '后半句解释前句原因“因为步调同步才是速度的真正引擎”，可填 because / for / since / as。' },
        { qNo: '59', score: 1.5, typeTag: '现在完成时主谓一致', stem: 'In recent years, Jingzhou\'s historic waterway clubs (59)______(welcome) a new wave', answer: 'have welcomed', evidenceQuote: 'In recent years, Jingzhou\'s historic waterway clubs (59)______(welcome)', paraphraseMap: 'In recent years 触发现在完成时', distractors: '主语 clubs 为复数。', analysis: '时间状语 In recent years 提示用现在完成时，主语 clubs 为复数，故填 have welcomed。' },
        { qNo: '60', score: 1.5, typeTag: '一般现在时被动语态', stem: 'teaching students how cedar hulls (60)______(carve)', answer: 'are carved', evidenceQuote: 'teaching students how cedar hulls (60)______(carve)', paraphraseMap: '船体被雕刻（客观工艺流程）', distractors: 'hulls 为复数，且描述传统造船手艺用一般现在时被动。', analysis: '从句主语 cedar hulls 为复数且与 carve 为被动关系，介绍传统造船工艺用一般现在时被动语态，故填 are carved。' },
        { qNo: '61', score: 1.5, typeTag: '副词修饰形容词', stem: 'build (61)______(physical) steady stamina', answer: 'physically', evidenceQuote: 'build (61)______(physical) steady stamina', paraphraseMap: '副词修饰形容词 steady', distractors: '不可用形容词 physical 直接修饰形容词 steady。', analysis: '此处修饰形容词 steady（体能上稳定的），需用副词形式 physically。' },
        { qNo: '62', score: 1.5, typeTag: '介词固定搭配', stem: 'crewmates draw courage (62)______ the unified shouts', answer: 'from', evidenceQuote: 'draw courage (62)______ the unified shouts', paraphraseMap: 'draw... from... 从……中汲取', distractors: '固定动词介词搭配。', analysis: '考查固定搭配 draw courage from...（从……中汲取勇气），故填 from。' },
        { qNo: '63', score: 1.5, typeTag: '固定结构搭配', stem: 'not through flashy solo bursts, (63)______ by holding an unbroken stroke rate', answer: 'but', evidenceQuote: 'not through flashy solo bursts, (63)______ by holding', paraphraseMap: 'not... but... 不是……而是……', distractors: '勿漏看前面否定词 not。', analysis: '考查并列结构 not... but...（不是靠个人爆发，而是靠保持稳定桨频），故填 but。' },
        { qNo: '64', score: 1.5, typeTag: '副词比较级', stem: 'who had barely known one another a month (64)______(early)', answer: 'earlier', evidenceQuote: 'who had barely known one another a month (64)______(early)', paraphraseMap: 'a month earlier 一个月前', distractors: '不可用原级 early。', analysis: '表示在过去某个时间点“一个月以前”，用时间段 + earlier，故填 earlier。' },
        { qNo: '65', score: 1.5, typeTag: '词性转换名词', stem: 'inspire modern (65)______(persevere)', answer: 'perseverance', evidenceQuote: 'inspire modern (65)______(persevere)', paraphraseMap: '形容词 modern 修饰抽象名词', distractors: '注意拼写 -ance 结尾。', analysis: '形容词 modern 后作动词 inspire 的宾语，应填名词形式 perseverance（毅力）。' }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 体育精神与协作',
          source: '这场龙舟赛让我领悟到团队协作比个人荣誉更加闪耀。',
          reference: 'This dragon boat race taught me that teamwork outshines individual glory.',
          keyPoints: [
            { label: 'teamwork outshines individual glory', patterns: ['outshines', 'glory'] }
          ]
        },
        {
          directionLabel: '汉译英 · 意志与坚持',
          source: '尽管双腿酸痛，划手们仍齐心协力向前推进并带着自豪冲过终点线。',
          reference: 'Despite aching legs, the paddlers pushed forward in unison and crossed the finish line with pride.',
          keyPoints: [
            { label: 'cross the finish line with pride', patterns: ['finish line', 'pride'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 08: Applied Writing (culture_art, manual_node_id: senior_en_c34_i4)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_08',
      sectionKey: 'applied_writing',
      manual_node_id: 'senior_en_c34_i4',
      topicKey: 'culture_art',
      title: 'Reflection Report After Visiting a Local Folk-Art Hall',
      stem_text: `第一节 应用文写作（满分15分）

假定你是李华，上周六你班组织参观了市非遗民俗艺术馆（Municipal Folk-Art Hall）。请你为校英文报写一篇报道兼心得体会，内容包括：
1. 参观过程与体验亮点；
2. 个人收获与文化感悟。

注意：
1. 写作词数应为 80 个左右；
2. 请按如下格式在答题卡的相应位置作答。

**A Memorable Journey into Local Folk Art**
________________________________________________________________________________
________________________________________________________________________________`,
      sentences: [
        {
          id: 's_1',
          en: 'Last Saturday, our class paid an inspiring visit to the Municipal Folk-Art Hall, where centuries-old craftsmanship came vividly to life.',
          zh: '上周六，我们班参观了市非遗民俗艺术馆，在那里跨越数百年历史的匠心技艺鲜活地呈现在眼前。',
          highlightWords: ['inspiring', 'craftsmanship', 'vividly']
        },
        {
          id: 's_2',
          en: 'Guided by a patient curator, we first admired glossy Chu-style lacquerware bowls and delicate bamboo carvings reflecting the wisdom of ancient artisans.',
          zh: '在耐心讲解员的引导下，我们首先欣赏了色泽温润的楚式漆器碗和精巧竹雕，处处折射出古代匠人的智慧。',
          highlightWords: ['curator', 'lacquerware', 'artisans']
        },
        {
          id: 's_3',
          en: 'The highlight arrived at the hands-on workshop, where every student tried cutting symmetrical window-flower paper patterns under a folk master\'s careful instruction.',
          zh: '活动的高潮出现在动手体验工坊，每位同学都在民间艺人的细心指导下尝试剪出对称的窗花剪纸。',
          highlightWords: ['highlight', 'symmetrical', 'instruction']
        },
        {
          id: 's_4',
          en: 'Though my first paper phoenix looked slightly crooked, the quiet focus required taught me to respect the patience behind intangible heritage.',
          zh: '尽管我剪的第一只纸凤凰略显歪斜，但过程所需的静心专注让我学会敬重非物质文化遗产背后的耐心坚守。',
          highlightWords: ['crooked', 'intangible', 'heritage']
        },
        {
          id: 's_5',
          en: 'More importantly, seeing young designers blend traditional patterns into modern bookmarks convinced me that teenagers can breathe new life into traditional art.',
          zh: '更重要的是，看到年轻设计师将传统纹样融入现代书签，让我确信青少年也能为传统艺术注入新的生机。',
          highlightWords: ['blend', 'convinced']
        }
      ],
      vocabNetwork: [
        {
          word: 'heritage',
          phonetic: '/ˈherɪtɪdʒ/',
          textbookRef: '人教版必修二 Unit 1 P2',
          polysemyAndPos: 'n. 遗产，历史传统（intangible cultural heritage 非遗）',
          wordFamily: 'inherit v. 继承；inheritor n. 传承人',
          confusable: { pairs: 'heritage vs. hesitate', mnemonic: 'heritage 指代“文化遗产”，hesitate 指动作“犹豫”' },
          synonyms: 'legacy, tradition, patrimony',
          antonyms: 'novelty',
          collocations: 'intangible cultural heritage / preserve heritage'
        },
        {
          word: 'craftsmanship',
          phonetic: '/ˈkrɑːftsmənʃɪp/',
          textbookRef: '人教版选择性必修三 Unit 1 P6',
          polysemyAndPos: 'n. 精湛工艺，匠心手艺',
          wordFamily: 'craftsman n. 工匠；craft n. 技艺 v. 精心制作',
          confusable: { pairs: 'craftsmanship vs. scholarship', mnemonic: 'craftsman(手艺人)→匠心手艺；scholar(学者)→学术奖学金' },
          synonyms: 'artistry, workmanship, skill',
          antonyms: 'clumsiness',
          collocations: 'exquisite craftsmanship / timeless craftsmanship'
        },
        {
          word: 'curator',
          phonetic: '/kjʊəˈreɪtə(r)/',
          textbookRef: '人教版选择性必修三 Unit 1 P8',
          polysemyAndPos: 'n. 博物馆/美术馆馆长，策展人',
          wordFamily: 'curate v. 策划组织（展览）',
          confusable: { pairs: 'curator vs. creator', mnemonic: 'cur-(照料管理)策展管理人，cre-(创造)创作者' },
          synonyms: 'custodian, keeper, exhibition guide',
          antonyms: 'visitor',
          collocations: 'guided by a curator / museum curator'
        },
        {
          word: 'artisan',
          phonetic: '/ˌɑːtɪˈzæn/',
          textbookRef: '人教版选择性必修二 Unit 3 P27',
          polysemyAndPos: 'n. 民间手艺人，能工巧匠',
          wordFamily: 'artisanal adj. 手工制作的',
          confusable: { pairs: 'artisan vs. artist', mnemonic: 'artisan 侧重传统器物“手艺匠人”，artist 泛指“艺术家”' },
          synonyms: 'craftsperson, master maker',
          antonyms: 'amateur',
          collocations: 'wisdom of ancient artisans / skilled artisan'
        },
        {
          word: 'symmetrical',
          phonetic: '/sɪˈmetrɪkl/',
          textbookRef: '人教版选择性必修三 Unit 1 P4',
          polysemyAndPos: 'adj. 对称的，匀称协调的',
          wordFamily: 'symmetry n. 对称美',
          confusable: { pairs: 'symmetrical vs. symbolic', mnemonic: 'sym-metr(测量相同)=对称；symbol=象征符号' },
          synonyms: 'balanced, proportionate, mirrored',
          antonyms: 'asymmetrical, lopsided',
          collocations: 'symmetrical patterns / symmetrical paper-cuts'
        },
        {
          word: 'blend',
          phonetic: '/blend/',
          textbookRef: '人教版选择性必修三 Unit 1 P5',
          polysemyAndPos: 'v. 融合，交融（传统与现代）；n. 混合体',
          wordFamily: 'blended adj. 混合融合的',
          confusable: { pairs: 'blend vs. bend', mnemonic: 'bl(融合调色)blend，bend(弯折)' },
          synonyms: 'merge, combine, integrate',
          antonyms: 'separate, divide',
          collocations: 'blend tradition with design / seamless blend'
        },
        {
          word: 'preserve',
          phonetic: '/prɪˈzɜːv/',
          textbookRef: '人教版必修二 Unit 1 P3',
          polysemyAndPos: 'v. 保护，保存（遗产、技艺）',
          wordFamily: 'preservation n. 保护；preserver n. 守护者',
          confusable: { pairs: 'preserve vs. reserve', mnemonic: 'pre-(提前护住)保护保存；re-(留存)预订/自然保护区' },
          synonyms: 'safeguard, maintain, cherish',
          antonyms: 'destroy, abandon',
          collocations: 'preserve folk art / well-preserved'
        },
        {
          word: 'vividly',
          phonetic: '/ˈvɪvɪdli/',
          textbookRef: '人教版必修二 Unit 5 P53',
          polysemyAndPos: 'adv. 生动地，鲜明逼真地',
          wordFamily: 'vivid adj. 生动的；vividness n. 生动感',
          confusable: { pairs: 'vivid vs. valid', mnemonic: 'viv(生命)=鲜活生动，val(力量)=有效合法' },
          synonyms: 'brightly, graphically, richly',
          antonyms: 'faintly, dully',
          collocations: 'come vividly to life / remember vividly'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Last Saturday, our class paid an inspiring visit to the Municipal Folk-Art Hall, where centuries-old craftsmanship came vividly to life.',
          zh: '上周六，我们班对市非遗民俗艺术馆进行了一次深受启发的参观，百年匠艺在那里鲜活地呈现在大家眼前。',
          segments: [
            { text: 'Last Saturday,', role: 'modifier', label: '时间状语' },
            { text: 'our class paid an inspiring visit to the Municipal Folk-Art Hall,', role: 'trunk', label: '主干（主谓宾）' },
            { text: 'where centuries-old craftsmanship came vividly to life.', role: 'clause', label: 'where引导非限制性定语从句' }
          ],
          trunkSummary: 'our class paid a visit to the Municipal Folk-Art Hall',
          modifierSummary: '时间状语 + where 非限制性定语从句修饰地点',
          gaokaoGrammarPoint: '活动报道首句高频高分模板：时间 + 群体 + paid an inspiring visit to + 地点, where + 亮点总括。',
          miniDrill: {
            prompt: '此处为何用关系副词 where 而非关系代词 which？',
            answer: '因为定语从句主谓完整（craftsmanship came to life），先行词在从句中作地点状语（in the hall）。',
            tip: '判断定从用 which 还是 where，先看从句是否缺主语或宾语。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'More importantly, seeing young designers blend traditional patterns into modern bookmarks convinced me that teenagers can breathe new life into traditional art.',
          zh: '更重要的是，看到年轻设计师把传统纹样融入现代书签，让我深信青少年也能为传统艺术注入新的活力。',
          segments: [
            { text: 'More importantly,', role: 'modifier', label: '递进副词状语' },
            { text: 'seeing young designers blend traditional patterns into modern bookmarks', role: 'trunk', label: '动名词短语作主语（含省to宾补）' },
            { text: 'convinced me', role: 'trunk', label: '谓语+间接宾语' },
            { text: 'that teenagers can breathe new life into traditional art.', role: 'clause', label: 'that引导直接宾语从句' }
          ],
          trunkSummary: 'seeing designers blend patterns convinced me that teenagers can breathe new life into art',
          modifierSummary: '动名词复合结构作主语 + convince sb that 宾从',
          gaokaoGrammarPoint: 'convince sb that... 比简单的 made me know 更具议论与报道质感；blend... into... 精准表达文创融合。',
          miniDrill: {
            prompt: '感官动词 see 后面的 blend 为何用动词原形？',
            answer: 'see sb do sth 表示亲眼见证动作全过程（也可用 blending 表正在进行）。',
            tip: '写作中动名词短语 seeing... 作主语能显著提升句式丰富度。'
          }
        }
      ],
      modelEssay: {
        en: `**A Memorable Journey into Local Folk Art**

Last Saturday, our class paid an inspiring visit to the Municipal Folk-Art Hall, where centuries-old craftsmanship came vividly to life.

Guided by a patient curator, we first admired glossy Chu-style lacquerware bowls and delicate bamboo carvings reflecting the wisdom of ancient artisans. The highlight arrived at the hands-on workshop, where every student tried cutting symmetrical window-flower paper patterns under a folk master's careful instruction.

Though my first paper phoenix looked slightly crooked, the quiet focus required taught me to respect the patience behind intangible heritage. More importantly, seeing young designers blend traditional patterns into modern bookmarks convinced me that teenagers can breathe new life into traditional art.`,
        zh: `**一次难忘的民间艺术探访之旅**

上周六，我们班参观了市非遗民俗艺术馆，数百年传承的精湛匠艺在那里鲜活地呈现在大家眼前。

在耐心讲解员的带领下，我们首先欣赏了光润的楚式漆器碗与精巧竹雕，件件折射出古代匠人的智慧。活动的高潮落在动手工坊里，每位同学都在民间艺人的悉心指导下尝试剪出对称的窗花剪纸。

虽然我剪出的第一只纸凤凰略有些歪斜，但过程所需的静心专注让我懂得敬重非遗传承背后的坚守耐心。更重要的是，看到年轻设计师把传统纹样融入现代书签，让我坚信我们青少年也能为传统艺术注入崭新活力。`
      },
      writingAnalysis: {
        promptBreakdown: '题型为校园英文报活动报道兼参观感悟（新闻报道+Reflection），属于高频文化传承主题应用文。人称以第一人称复数 we 叙述集体行程、第一人称单数 I 谈个人体会；时态以一般过去时为主，结尾感悟升华可落脚一般现在时/情态动词。需兼顾“参观体验亮点”与“文化感悟”。',
        scoringCriteria: '第五档（13–15分）：标题与三段式结构明晰（时间地点目的→参观浏览+亲手体验高潮→感悟升华），灵活运用 where 定从、过去分词导句、Though 让步从句及动名词主语，文化主题高分词汇（craftsmanship / intangible heritage / breathe new life into）运用自然地道。',
        highScoreExpressions: [
          'come vividly to life（鲜活生动地呈现在眼前）',
          'reflect the wisdom of ancient artisans（折射古代匠人智慧）',
          'intangible cultural heritage（非物质文化遗产）',
          'breathe new life into traditional art（为传统艺术注入新生机）'
        ],
        modelEssay: {
          en: `**A Memorable Journey into Local Folk Art**

Last Saturday, our class paid an inspiring visit to the Municipal Folk-Art Hall, where centuries-old craftsmanship came vividly to life.

Guided by a patient curator, we first admired glossy Chu-style lacquerware bowls and delicate bamboo carvings reflecting the wisdom of ancient artisans. The highlight arrived at the hands-on workshop, where every student tried cutting symmetrical window-flower paper patterns under a folk master's careful instruction.

Though my first paper phoenix looked slightly crooked, the quiet focus required taught me to respect the patience behind intangible heritage. More importantly, seeing young designers blend traditional patterns into modern bookmarks convinced me that teenagers can breathe new life into traditional art.`,
          zh: `**一次难忘的民间艺术探访之旅**

上周六，我们班参观了市非遗民俗艺术馆，数百年传承的精湛匠艺在那里鲜活地呈现在大家眼前。

在耐心讲解员的带领下，我们首先欣赏了光润的楚式漆器碗与精巧竹雕，件件折射出古代匠人的智慧。活动的高潮落在动手工坊里，每位同学都在民间艺人的悉心指导下尝试剪出对称的窗花剪纸。

虽然我剪出的第一只纸凤凰略有些歪斜，但过程所需的静心专注让我懂得敬重非遗传承背后的坚守耐心。更重要的是，看到年轻设计师把传统纹样融入现代书签，让我坚信我们青少年也能为传统艺术注入崭新活力。`
        }
      },
      templateFramework: [
        {
          part: '第一段：报道导语（时间+地点+活动宗旨）',
          goal: '一句话精炼交代何时何人参观何处，用 where 定从总写馆内艺术魅力',
          pattern: 'Last + 时间, our class paid an inspiring visit to..., where...',
          sample: 'Last Saturday, our class paid an inspiring visit to the Municipal Folk-Art Hall, where centuries-old craftsmanship came vividly to life.'
        },
        {
          part: '第二段：参观经过与动手体验亮点',
          goal: '先用 Guided by... 概括静态观展，再用 The highlight arrived at... 引出剪纸/漆艺互动高潮',
          pattern: 'Guided by..., we first admired... The highlight arrived at..., where every student tried...',
          sample: 'The highlight arrived at the hands-on workshop, where every student tried cutting symmetrical window-flower paper patterns under a folk master\'s careful instruction.'
        },
        {
          part: '第三段：个人体验反思与青年传承升华',
          goal: '由亲手尝试的小失误切入耐心感悟，再借文创产品上升到青年传承责任',
          pattern: 'Though..., the quiet focus taught me... More importantly, seeing... convinced me that...',
          sample: 'More importantly, seeing young designers blend traditional patterns into modern bookmarks convinced me that teenagers can breathe new life into traditional art.'
        }
      ],
      c2eDrills: [
        {
          directionLabel: '汉译英 · 非遗活态传承',
          source: '青年学生应当把古典工艺与现代创意结合起来，为传统艺术注入新的生机。',
          reference: 'Young students should blend classic craft with modern creativity to breathe new life into traditional art.',
          keyPoints: [
            { label: 'breathe new life into traditional art', patterns: ['new life into'] }
          ]
        },
        {
          directionLabel: '汉译英 · 匠人智慧与文化理解',
          source: '此次民俗艺术展不仅折射出古代匠人的智慧，还促进了跨文化理解。',
          reference: 'This folk-art exhibition not only reflects the wisdom of ancient artisans, but also promotes cross-cultural understanding.',
          keyPoints: [
            { label: 'reflect the wisdom of ancient artisans', patterns: ['ancient artisans'] },
            { label: 'promote cross-cultural understanding', patterns: ['cross-cultural understanding'] }
          ]
        }
      ]
    },

    // =========================================================================
    // SET 12 - 09: Continuation Writing (psychology_mindset)
    // =========================================================================
    {
      q_id: 'qb_en_hb_s12_09',
      sectionKey: 'continuation_writing',
      topicKey: 'psychology_mindset',
      title: 'Performing a Flawed Piano Encore Instead of Walking Off Stage',
      stem_text: `第二节 读后续写（满分25分）

阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。

Stage spotlights warmed my palms as I took my seat at the grand piano in the Municipal Youth Concert Hall. After six months of early-morning scales and missed weekend outings, I had just delivered my main piece—a lively Chopin waltz—without a single missed note. Warm applause rolled upward from three hundred parents, teachers, and judges.

Smiling gratefully, I bowed and stepped back toward the bench to perform a brief, self-arranged encore: a gentle riverside folk melody I had written for my grandmother. My music teacher, Ms. Chen, had reminded me backstage that an encore was optional, yet I wanted to share something truly mine.

The opening eight bars floated effortlessly into the quiet hall. Halfway through the bridge, however, a sudden flash from a camera near the front row startled my focus. My right thumb landed half a key sharp, producing a harsh, sour chord that cut brutally across the gentle melody. Panic flared instantly inside my chest. Trying to recover at full speed, my left hand slipped off the next arpeggio entirely, and the music stalled mid-phrase.

Heat rushed up my neck until my ears burned. From the darkened front row, someone let out a brief, startled cough. Through the bright glare, I caught a blurred glimpse of Ms. Chen leaning forward anxiously near the side curtain, while the wooden exit door just ten steps behind me promised quick escape from embarrassment.

All my life, I had treated mistakes on stage as unforgivable stains. If I walked off right now with an apologetic bow, people might remember the polished Chopin piece first and forgive an unfinished extra tune. Yet looking down at the quiet keys, I remembered Grandmother humming this very folk melody while mending nets beside the river—never stopping when wind tangled her thread, simply untangling the knot and humming on.

注意：
1. 续写词数应为 150 个左右；
2. 请按如下格式在答题卡的相应位置作答。

Paragraph 1:
My fingers trembled above the ivory keys as a heavy silence settled over the hall.
________________________________________________________________________________
________________________________________________________________________________

Paragraph 2:
Instead of bowing hurriedly and fleeing backstage, I took a slow breath and restarted the broken phrase.
________________________________________________________________________________
________________________________________________________________________________`,
      sentences: [
        {
          id: 's_1',
          en: 'My right thumb landed half a key sharp, producing a harsh, sour chord that cut brutally across the gentle melody.',
          zh: '我的右手大拇指偏高了半个琴键，按出一个刺耳走音的和弦，生生划破了柔美的旋律。',
          highlightWords: ['sharp', 'chord', 'brutally']
        },
        {
          id: 's_2',
          en: 'Heat rushed up my neck until my ears burned, while the wooden exit door just ten steps behind me promised quick escape from embarrassment.',
          zh: '滚烫的潮热顺着脖颈涌上双耳，身后短短十步外的木质出口仿佛承诺着逃离尴尬的捷径。',
          highlightWords: ['glare', 'embarrassment']
        },
        {
          id: 's_3',
          en: 'Every gaze in the auditorium seemed pinned to my stiff shoulders, tempting me to fold the sheet music and slip away.',
          zh: '礼堂里的每一道目光仿佛都钉在我僵硬的肩头，诱惑着我合上乐谱悄悄溜走。',
          highlightWords: ['auditorium', 'pinned', 'tempting']
        },
        {
          id: 's_4',
          en: 'Softly lowering my hands, I played the bridge slightly slower than before, letting each clear note carry the honesty of a real heartbeat.',
          zh: '轻柔地落下双手，我比刚才略放慢地奏出过渡乐句，让每一个清澈音符都承载着真实心跳般的坦诚。',
          highlightWords: ['lowering', 'honesty']
        },
        {
          id: 's_5',
          en: 'When the final chord faded into stillness, the applause rose even warmer than after the Chopin waltz.',
          zh: '当最后一个和弦消散在寂静中时，响起的掌声甚至比先前那首肖邦圆舞曲后还要温暖热烈。',
          highlightWords: ['faded', 'stillness']
        },
        {
          id: 's_6',
          en: 'I walked backstage with steadier steps, having learned that courage is not a flawless performance, but the willingness to finish after stumbling.',
          zh: '我以更沉稳的步伐走回后台，明白了真正的勇气并非零失误的完美演出，而是在跌绊之后仍愿意从容奏完。',
          highlightWords: ['flawless', 'willingness', 'stumbling']
        }
      ],
      vocabNetwork: [
        {
          word: 'resilience',
          phonetic: '/rɪˈzɪliəns/',
          textbookRef: '人教版选择性必修三 Unit 4 P40',
          polysemyAndPos: 'n. 心理韧性，受挫恢复力',
          wordFamily: 'resilient adj. 有韧性的，迅速振作的',
          confusable: { pairs: 'resilience vs. reliance', mnemonic: 'resilience 是抗挫“韧性”，reliance 是“依靠依赖”' },
          synonyms: 'grit, toughness, adaptability',
          antonyms: 'fragility, defeatism',
          collocations: 'emotional resilience / quiet resilience'
        },
        {
          word: 'flawed',
          phonetic: '/flɔːd/',
          textbookRef: '人教版选择性必修二 Unit 1 P8',
          polysemyAndPos: 'adj. 有瑕疵的，出现失误的',
          wordFamily: 'flaw n. 瑕疵，缺点；flawless adj. 完美无瑕的',
          confusable: { pairs: 'flawed vs. flowed', mnemonic: 'flaw(瑕疵)→flawed 有瑕疵的；flow(流动)→flowed 流淌' },
          synonyms: 'imperfect, marred, broken',
          antonyms: 'flawless, spotless',
          collocations: 'a flawed encore / flawless performance'
        },
        {
          word: 'glare',
          phonetic: '/ɡleə(r)/',
          textbookRef: '人教版选择性必修四 Unit 3 P28',
          polysemyAndPos: 'n. 刺眼强光；怒视；v. 怒目而视；发出强光',
          wordFamily: 'glaring adj. 耀眼的，明显的',
          confusable: { pairs: 'glare vs. glance', mnemonic: 'glare 是强光“刺眼”或“怒视”，glance 是快速“瞥一眼”' },
          synonyms: 'spotlight, dazzle, harsh light',
          antonyms: 'soft glow, dimness',
          collocations: 'bright glare / under the glare of spotlights'
        },
        {
          word: 'embarrassment',
          phonetic: '/ɪmˈbærəsmənt/',
          textbookRef: '人教版必修一 Welcome Unit P5',
          polysemyAndPos: 'n. 尴尬，窘迫',
          wordFamily: 'embarrass v. 使尴尬；embarrassed adj. 感到尴尬的',
          confusable: { pairs: 'embarrassment vs. harassment', mnemonic: 'em-barrass(被挡住进退两难)=尴尬；harass=骚扰' },
          synonyms: 'awkwardness, shame, discomfort',
          antonyms: 'composure, pride',
          collocations: 'escape from embarrassment / blush with embarrassment'
        },
        {
          word: 'regulate',
          phonetic: '/ˈreɡjuleɪt/',
          textbookRef: '人教版选择性必修三 Unit 2 P16',
          polysemyAndPos: 'v. 调节，自我调控（呼吸、情绪）',
          wordFamily: 'regulation n. 调节，规章',
          confusable: { pairs: 'regulate vs. calculate', mnemonic: 'regul(规则基准)=调控调节；calcul=计算' },
          synonyms: 'steady, control, balance',
          antonyms: 'lose control of',
          collocations: 'regulate breathing / regulate emotions'
        },
        {
          word: 'stumble',
          phonetic: '/ˈstʌmbl/',
          textbookRef: '人教版必修三 Unit 4 P42',
          polysemyAndPos: 'v. 演奏卡壳，失误；绊脚；结巴',
          wordFamily: 'stumbling n. 绊倒，受挫',
          confusable: { pairs: 'stumble vs. humble', mnemonic: 'stumble(绊一下脚卡壳)，humble(谦逊的)' },
          synonyms: 'falter, trip, slip up',
          antonyms: 'glide, flow smoothly',
          collocations: 'finish after stumbling / stumble mid-phrase'
        },
        {
          word: 'stain',
          phonetic: '/steɪn/',
          textbookRef: '人教版选择性必修二 Unit 3 P29',
          polysemyAndPos: 'n. 污点，瑕疵；v. 弄脏，玷污',
          wordFamily: 'stainless adj. 无瑕的，不锈的',
          confusable: { pairs: 'stain vs. strain', mnemonic: 'stain 是“污点瑕疵”，strain 是“拉紧压力”' },
          synonyms: 'blemish, mark, blot',
          antonyms: 'perfection',
          collocations: 'unforgivable stain / leave a stain'
        },
        {
          word: 'composure',
          phonetic: '/kəmˈpəʊʒə(r)/',
          textbookRef: '人教版选择性必修一 Unit 4 P40',
          polysemyAndPos: 'n. 沉着，镇定自若',
          wordFamily: 'compose v. 作曲；使镇定；composed adj. 镇静的',
          confusable: { pairs: 'compose vs. expose', mnemonic: 'com-(一起把情绪收拢)=使镇定/创作乐曲；ex-(向外)=暴露' },
          synonyms: 'calmness, poise, steadiness',
          antonyms: 'panic, agitation',
          collocations: 'regain composure / play with composure'
        }
      ],
      syntaxDissections: [
        {
          id: 'syn_1',
          sentence: 'Every gaze in the auditorium seemed pinned to my stiff shoulders, tempting me to fold the sheet music and slip away.',
          zh: '礼堂里每一道目光似乎都牢牢钉在我僵硬的肩头，诱惑着我合上乐谱悄然离席。',
          segments: [
            { text: 'Every gaze in the auditorium seemed pinned to my stiff shoulders,', role: 'trunk', label: '主干（主语+系动词+过去分词表语）' },
            { text: 'tempting me to fold the sheet music and slip away.', role: 'modifier', label: '现在分词短语作自然结果/心理诱因状语' }
          ],
          trunkSummary: 'Every gaze seemed pinned to my shoulders',
          modifierSummary: 'seem + 过去分词表状态 + tempting sb to do 分词结果状语',
          gaokaoGrammarPoint: 'pinned 为过去分词作表语形容目光“仿佛被钉住”，与现在分词 tempting 构成“心理压迫→冲动产生”高分描写。',
          miniDrill: {
            prompt: '句中的 slip away 为什么不加 to？',
            answer: '与前面不定式符号 to 后的 fold 并列（to fold... and [to] slip away）。',
            tip: '并列不定式连接两个动词时，第二个动词前常省略 to。'
          }
        },
        {
          id: 'syn_2',
          sentence: 'I walked backstage with steadier steps, having learned that courage is not a flawless performance, but the willingness to finish after stumbling.',
          zh: '我步履更沉稳地走回后台，深刻领悟到勇气并非零失误的完美演出，而是在跌绊之后仍愿意把曲子奏完。',
          segments: [
            { text: 'I walked backstage with steadier steps,', role: 'trunk', label: '主干（主谓+方式状语）' },
            { text: 'having learned', role: 'modifier', label: '现在分词完成式作原因/伴随状语' },
            { text: 'that courage is not a flawless performance, but the willingness to finish after stumbling.', role: 'clause', label: '宾语从句含 not...but... 对比结构' }
          ],
          trunkSummary: 'I walked backstage, having learned that courage is the willingness to finish',
          modifierSummary: 'having done 完成式分词表先于主句发生的领悟 + not... but... 升华句',
          gaokaoGrammarPoint: 'having learned 强调“先在台上经历并领悟，再沉稳走下台”的时间先后；结尾点题凝练深刻。',
          miniDrill: {
            prompt: '此处为什么用 having learned 而不是 learning？',
            answer: '因为“领悟这个道理”发生并完成于“走回后台”之前，用完成式分词体现逻辑先后。',
            tip: '读后续写收尾用 having learned / realized that... 可显着增强语言层次感。'
          }
        }
      ],
      modelEssay: {
        en: `My fingers trembled above the ivory keys as a heavy silence settled over the hall. Every gaze in the auditorium seemed pinned to my stiff shoulders, tempting me to fold the sheet music and slip toward the side exit. My heart hammered against my ribs, and the bright spotlight felt unbearably hot. Yet just as I prepared to stand up, Ms. Chen caught my eye from the curtain and gave a single, unhurried nod. Closing my eyes for one heartbeat, I pictured Grandmother's calm hands beside the river, untangling knotted fishing line without shame or haste.

Instead of bowing hurriedly and fleeing backstage, I took a slow breath and restarted the broken phrase. Softly lowering my hands, I played the bridge slightly slower than before, letting each clear note carry the honesty of a real heartbeat rather than mechanical perfection. This time, my fingers glided cleanly past the tricky chord and carried the riverside melody gently to its final home. When the last note faded into stillness, applause rose even warmer than after the Chopin waltz. I walked backstage with steadier steps, having learned that courage is not a flawless performance, but the willingness to finish after stumbling.`,
        zh: `沉重的寂静笼罩住整个音乐厅，我的手指悬在象牙白琴键上方微微发颤。礼堂里的每一道目光仿佛都钉在我僵硬的肩头上，诱惑着我合上乐谱，朝侧门悄然溜走。心跳重重撞击着胸膛，舞台强光烤得人脸颊发烫。然而就在我准备起身的那一刻，陈老师从侧幕向我投来眼神，沉稳而不慌不忙地轻点了一下头。闭眼屏息的一瞬，我仿佛看见祖母在河边安安静静地解开打结渔线——不羞赧，也不慌张。

我没有仓促鞠躬逃回后台，而是缓缓吸了一口气，重新奏响那段中断的乐句。轻柔落下双手，我把过渡部分弹得比刚才略慢一些，让每一个清澈音符承载着真实心跳般的坦诚，而非机械式的完美无瑕。这一次，我的指尖干净利落地跨过了那个棘手的和弦，将河畔民谣温柔地带向尾声。当最后一个音符融进寂静，掌声响起，甚至比肖邦圆舞曲结束时还要暖心热烈。我迈着更稳的步伐走回后台，已然懂得：真正的勇气并非零失误的完美演出，而是在跌绊之后仍愿意从容奏完的决心。`
      },
      writingAnalysis: {
        promptBreakdown: '原文刻画了一个极具代入感的心理转折情境：主角刚零失误弹完肖邦圆舞曲赢得掌声，却在加演献给祖母的自编民谣返场曲时被闪光灯惊扰按错和弦、演奏卡壳停顿。核心冲突在于“是立刻鞠躬逃回后台保住前面肖邦的体面，还是克服羞耻重新把有瑕疵的返场曲弹完”。关键伏笔有：陈老师在侧幕的注视、祖母河边理顺打结渔网的记忆、以及两段首句“颤抖悬停于琴键与寂静”与“未逃走而是深呼吸重弹卡壳乐句”。',
        continuationLogic: {
          para1Lead: 'My fingers trembled above the ivory keys as a heavy silence settled over the hall.',
          para1Beats: [
            '细致刻画聚光灯下的僵硬与逃离冲动（心跳、目光压迫、十步外的侧门诱惑）',
            '承接关键视觉与心理支撑：侧幕陈老师从容的点头 + 闭眼回忆祖母不慌不忙理顺渔线',
            '完成情绪拐点：从慌乱羞耻转为决定留下来面对失误'
          ],
          para2Lead: 'Instead of bowing hurriedly and fleeing backstage, I took a slow breath and restarted the broken phrase.',
          para2Beats: [
            '具体描写调整节奏（略放慢速度、专注真实情绪而非机械完美）并顺利跨越此前出错的和弦',
            '乐曲完结后收获比肖邦圆舞曲更温暖真诚的掌声，陈老师或观众反应呼应',
            '走回后台点题升华：勇气不是无瑕演出，而是跌倒卡壳后仍有底气重新奏完'
          ],
          emotionalArc: '窘迫窒息与逃避挣扎（静默僵住）→ 精神锚点唤醒镇定（老师点头与祖母记忆）→ 坦然重奏与成长释然（跨过卡壳、掌声肯定与心灵蜕变）',
          conflictResolution: '内心完美主义羞耻心与公开失误的冲突，通过“放慢呼吸、接纳不完美并完整奏完旋律”获得和解。'
        },
        modelEssay: {
          en: `My fingers trembled above the ivory keys as a heavy silence settled over the hall. Every gaze in the auditorium seemed pinned to my stiff shoulders, tempting me to fold the sheet music and slip toward the side exit. My heart hammered against my ribs, and the bright spotlight felt unbearably hot. Yet just as I prepared to stand up, Ms. Chen caught my eye from the curtain and gave a single, unhurried nod. Closing my eyes for one heartbeat, I pictured Grandmother's calm hands beside the river, untangling knotted fishing line without shame or haste.

Instead of bowing hurriedly and fleeing backstage, I took a slow breath and restarted the broken phrase. Softly lowering my hands, I played the bridge slightly slower than before, letting each clear note carry the honesty of a real heartbeat rather than mechanical perfection. This time, my fingers glided cleanly past the tricky chord and carried the riverside melody gently to its final home. When the last note faded into stillness, applause rose even warmer than after the Chopin waltz. I walked backstage with steadier steps, having learned that courage is not a flawless performance, but the willingness to finish after stumbling.`,
          zh: `沉重的寂静笼罩住整个音乐厅，我的手指悬在象牙白琴键上方微微发颤。礼堂里的每一道目光仿佛都钉在我僵硬的肩头上，诱惑着我合上乐谱，朝侧门悄然溜走。心跳重重撞击着胸膛，舞台强光烤得人脸颊发烫。然而就在我准备起身的那一刻，陈老师从侧幕向我投来眼神，沉稳而不慌不忙地轻点了一下头。闭眼屏息的一瞬，我仿佛看见祖母在河边安安静静地解开打结渔线——不羞赧，也不慌张。

我没有仓促鞠躬逃回后台，而是缓缓吸了一口气，重新奏响那段中断的乐句。轻柔落下双手，我把过渡部分弹得比刚才略慢一些，让每一个清澈音符承载着真实心跳般的坦诚，而非机械式的完美无瑕。这一次，我的指尖干净利落地跨过了那个棘手的和弦，将河畔民谣温柔地带向尾声。当最后一个音符融进寂静，掌声响起，甚至比肖邦圆舞曲结束时还要暖心热烈。我迈着更稳的步伐走回后台，已然懂得：真正的勇气并非零失误的完美演出，而是在跌绊之后仍愿意从容奏完的决心。`
        }
      },
      c2eDrills: [
        {
          directionLabel: '汉译英 · 心理韧性与成长',
          source: '当意外发生时，我学会了停顿、深呼吸并重拾内心清醒。',
          reference: 'When unexpected mistakes occurred, I learned to pause, breathe, and regain inner clarity.',
          keyPoints: [
            { label: 'pause, breathe, and regain inner clarity', patterns: ['inner clarity'] }
          ]
        },
        {
          directionLabel: '汉译英 · 挫折重塑表达',
          source: '用成长型思维面对失误，能把挫折化作通往成长的垫脚石。',
          reference: 'Adopting a growth mindset toward mistakes can turn setbacks into stepping stones for growth.',
          keyPoints: [
            { label: 'turn setbacks into stepping stones for growth', patterns: ['stepping stones'] }
          ]
        }
      ]
    }
  ]
};

export const EXAM_SETS = [set11, set12];
