const duskDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 322" role="img" aria-label="渡口暮色与归舟对照的意象图">',
  '<title>渡口暮色与归舟对照的意象图</title>',
  '<desc>渡口水面上归舟驶向灯下，旅人停在渡亭，手里攥着家书。两处人物的行动差别衬出旅人思归。</desc>',
  '<rect x="5" y="5" width="630" height="312" rx="15" fill="#eff4fa"/>',
  '<rect x="22" y="60" width="596" height="156" rx="10" fill="#dfebf4"/>',
  '<circle cx="87" cy="93" r="21" fill="#f0cd9b"/>',
  '<path d="M31 166h575M67 181h89M191 194h123M376 182h74" fill="none" stroke="#7694aa" stroke-width="2"/>',
  '<path d="M230 153h130l-18 21h-94z" fill="#6d8fa5"/><path d="M273 154v-34h38v34M273 120l19-18 19 18" fill="none" stroke="#1e4665" stroke-width="3"/>',
  '<path d="M464 116l49-29 49 29h-98zM475 116v55M551 116v55M477 170h72M499 137h28v18h-28z" fill="#efd9b5" stroke="#48627e" stroke-width="2"/>',
  '<path d="M337 118h75m-10-7 10 7-10 7" fill="none" stroke="#8d562c" stroke-width="2"/>',
  '<g font-family="sans-serif" font-size="17" fill="#17344c" text-anchor="middle">',
  '<text x="138" y="39">渡口入暮</text><text x="298" y="208">归舟驶向灯下</text><text x="516" y="208">旅人留在渡亭</text>',
  '<rect x="25" y="242" width="281" height="54" rx="9" fill="#fff2d9"/><text x="165" y="276">归舟已有去处</text>',
  '<rect x="334" y="242" width="281" height="54" rx="9" fill="#e1edf8"/><text x="475" y="276">家书在手，仍未到家</text>',
  '</g></svg>'
].join('');

const friendDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 638 325" role="img" aria-label="新朋友的个人资料对照图">',
  '<title>新朋友的个人资料对照图</title>',
  '<desc>对照两张新朋友资料。Iris来自宁波，现住合肥，周三可去美术社。Noah来自合肥，周三要去图书馆帮忙。</desc>',
  '<rect x="5" y="5" width="628" height="315" rx="16" fill="#f2f7fb"/>',
  '<rect x="22" y="27" width="279" height="212" rx="12" fill="#e3eefc"/><rect x="337" y="27" width="279" height="212" rx="12" fill="#e6f4e9"/>',
  '<path d="M38 73h247M353 73h247M38 126h247M353 126h247M38 173h247M353 173h247" fill="none" stroke="#a1b5c6" stroke-width="1"/>',
  '<g font-family="sans-serif" font-size="18" text-anchor="middle" fill="#173450">',
  '<text x="161" y="58">Iris</text><text x="476" y="58">Noah</text>',
  '<text x="161" y="107">来自宁波</text><text x="476" y="107">来自合肥</text>',
  '<text x="161" y="152">现在住在合肥</text><text x="476" y="152">现在住处未提到</text>',
  '<text x="161" y="205">周三可去美术社</text><text x="476" y="205">周三在图书馆帮忙</text>',
  '<path d="M162 240v16H476v-16M319 256v13" fill="none" stroke="#476988" stroke-width="2"/>',
  '<rect x="175" y="271" width="288" height="39" rx="10" fill="#fff2d9"/><text x="319" y="297">共同爱好：都喜欢画画</text>',
  '</g></svg>'
].join('');

export const juniorChineseGuide = {
  kbId: 'kb_jcb_junior_cn_autumn_imagery',
  stage: 'junior',
  subjectKey: 'cn',
  title: '从暮色归舟读出羁旅思乡',
  edition: '统编版义务教育语文（2024年修订版）',
  volume: '七年级上册',
  unit: '第一单元 阅读',
  section: '第4课 古代诗歌四首 · 天净沙·秋思',
  bookId: 'junior_cn_grade7a',
  sectionId: 'junior_cn_c7',
  nodeId: 'junior_cn_c7_i1',
  foundationKeywords: ['意象', '氛围', '景情结合', '羁旅思乡'],
  sourceUrl: 'https://cdncs.ykt.cbern.com.cn/v0.1/static/competitive_activities/portal/html/chuzhong.pdf#page=1',
  svgDiagram: duskDiagram,
  studyGuide: {
    foundation: {
      principle: '景物带着时间、空间和人物位置进入诗歌，便能帮助读者体会情绪。读羁旅诗先圈意象，再看行旅者与景物之间的关系。',
      referenceNote: '按七年级上册第一单元第4课篇目定位。例题中的渡口片段为原创。',
      rules: [
        {
          title: '先把景物读成一幅画',
          body: '《天净沙·秋思》选择枯藤、老树、昏鸦等景物。修饰语给出衰败、暮色的信息。答题时把景物和这些具体特点合写。'
        },
        {
          title: '把景物与人物位置对照',
          body: '曲中有小桥、流水和人家，也有古道上的行旅者。人家让读者看到可以归去的生活，与仍在远方的旅人形成对照。'
        },
        {
          title: '从句末回查情绪',
          body: '写到「断肠人在天涯」时，曲中人物的远游处境和悲愁变得明确。回头核对前面的夕阳、古道和瘦马，就能讲清情绪如何由景物显现。'
        },
        {
          title: '同一个意象先看上下文',
          body: '灯火在不同作品里可以写团聚、等候或离别。看到灯火后继续读它和行人、家书、归舟怎样组合，再确定表达的感情。'
        }
      ]
    },
    methods: {
      explanation: '用三步分析。先摘出带特点的景物，说明时间和氛围。再辨别人物的动作与处境，找出景物和动作之间的反差。最后把情绪连回文本，比如归舟有去处、旅人仍留在渡亭，联同家书可读出思亲盼归。',
      diagramAlt: '渡口天色已晚，归舟驶向灯下，旅人仍留在渡亭并拿着家书。两边的行动形成对照。',
      mnemonic: '圈景物，找人物，借动作，落到情。',
      answerTemplate: '片段写了……等景物，营造……的氛围。……与……形成对照，结合人物……的动作，表现了……。'
    },
    example: {
      stem: '原创阅读片段。暮色落到渡口。一只归舟靠向岸灯，小窗里有人迎上前去。渡亭里，旅人仍独坐着。他把家书取出，摸了摸封口，又收回袖中。请结合景物和人物动作，说明片段怎样表现旅人的心情。',
      steps: [
        {
          title: '提取时间和景物',
          body: '暮色、渡口、岸灯交代傍晚的水边场景。归舟向岸靠拢，岸上有人迎接，写出回家有着落的画面。',
          comment: '① 引用具体景物。写「画面凄凉」之前先交代晚时、渡口和岸灯。'
        },
        {
          title: '跟住旅人的具体动作',
          body: '旅人「仍独坐」，与归舟靠岸、有人迎接不同。他拿出家书，摸了摸封口又收起，动作暗示他牵挂家人，此刻仍未团聚。',
          comment: '② 「摸」和「又收回」是情绪证据。避免凭空推断他已经知道家书内容。'
        },
        {
          title: '把对照写成完整答案',
          body: '归舟有人迎接，旅人独自停留。岸灯照出的归家场景与家书动作放在一起，衬出旅人在外的孤独与思归。',
          comment: '③ 把对照对象说全，再落到孤独、思亲和盼归。'
        }
      ],
      answer: '片段用暮色、渡口和岸灯写出傍晚水边的场景。归舟靠岸并有人迎接，旅人仍独坐并反复触摸家书，两处画面形成对照，表现旅人在外的孤独与对家人的牵挂。',
      scoring: '课堂练习共4分。写出景物特点和氛围1分，指出两处画面的对照1分，结合家书动作解释情感1分，准确写出孤独或思归1分。'
    },
    pitfalls: [
      { trap: '只堆砌几个景物名词，直接答借景抒情。', correct: '说明景物特点、人物动作和两处画面怎样发生联系。' },
      { trap: '小桥流水旁的人家就是行旅者自己的家。', correct: '结合旅人的行旅处境，阅读重点是眼前安顿景象与远行之间的对照。' },
      { trap: '把所有黄昏灯火都解释成思乡。', correct: '灯火本身可以有多种含义。联系家书、归舟和独坐动作之后再确定本题的思乡证据。' }
    ],
    pitfallAnalysis: [
      { title: '为什么先圈定证据再套术语', body: '单写术语只能概括写法。摘出归舟和「仍独坐」，再解释这两处差别，才交代了情绪如何从画面中生发。' },
      { title: '为什么看见温暖的景物也要读处境', body: '有人迎接的画面可以显得温暖。把它放在独自等候的旅人旁边，会让盼归的心情更明显。' }
    ],
    pitfallMnemonic: '景物带特点，情感有证据，术语写清两边。'
  }
};

export const juniorEnglishGuide = {
  kbId: 'kb_jcb_junior_en_friend_profiles',
  stage: 'junior',
  subjectKey: 'en',
  title: '读新朋友资料时分清来处、住处和时间',
  edition: '人教版义务教育英语（2024年修订版）',
  volume: '七年级上册',
  unit: 'Unit 1 You and Me',
  section: 'Section B What do we need to know about a new friend?',
  bookId: 'junior_en_grade7a',
  sectionId: 'junior_en_c20',
  nodeId: 'junior_en_c20_i7',
  foundationKeywords: ['人物信息定位', 'be from', 'live in', '时间条件', '共同爱好'],
  sourceUrl: 'https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/202506/W020250624684887950733.pdf#page=139',
  svgDiagram: friendDiagram,
  studyGuide: {
    foundation: {
      principle: '读新朋友的资料时，先把每条信息分给正确的人。区分来自哪里、现在住哪里、喜欢什么以及哪天有空。',
      referenceNote: '按人教版七年级上册 Unit 1 Section B 定位。人物介绍与练习为原创书面材料。',
      rules: [
        {
          title: '来自哪里和住在哪里分栏',
          body: 'I am from Ningbo. 说来自宁波。I live in Hefei now. 说现在住在合肥。两句话可以讲同一个人，也可以出现两个不同地名。'
        },
        {
          title: '从人名切换第一、第三人称',
          body: '资料里的 I 指作者。用姓名回答时改成 Iris is from Ningbo. 或 Iris lives in Hefei. 注意 is 和 lives 的形式。'
        },
        {
          title: '共同爱好需要两份证据',
          body: '读到 I like drawing 和 I like drawing, too，才能判断两人都喜欢画画。一起参加活动还要比较时间限制。'
        },
        {
          title: '按星期与活动核对能否参加',
          body: '圈出 on Wednesday 或 on Friday，连到同一句的活动。遇到 at the same time 判断，要在两个人的资料里各找到同一天的证据。'
        }
      ]
    },
    methods: {
      explanation: '给两个人各画一栏。先填姓名，再在每列标出来源、住处、爱好和时间。遇到相同地名时回读它前面的词，区分 from 和 live in。回答共同点或能否相约时，同时用两列信息。资料没写出的内容留空。',
      diagramAlt: 'Iris 来自宁波、现在住合肥，周三能去美术社。Noah 来自合肥，周三在图书馆帮忙。两人均喜欢画画。',
      mnemonic: '先认人，再看词，问哪天，就回哪句。',
      answerTemplate: 'A is from [place] and now lives in [place]. Both A and B like [hobby]. They cannot meet on [day] because B [activity].'
    },
    example: {
      stem: '原创书面阅读。\nIris: Hello! I’m Iris. I’m from Ningbo, but now I live in Hefei. I like drawing birds. I can go to the art club from four to five on Wednesday.\nNoah: Hi! I’m Noah. I’m from Hefei. I like drawing, too. On Wednesday I help in the school library from four to five. I am free on Friday.\nQ1. Who is from Hefei? Q2. Where does Iris live now? Q3. What hobby do they share? Can they both go to the art club on Wednesday? Give a reason.',
      steps: [
        {
          title: '按人物栏找到来源和现住地',
          body: 'Noah 的 I’m from Hefei 对应问题1。Iris资料中 but now I live in Hefei 对应问题2。两题的地名相同，问的关系不同。',
          comment: '① 先用 from 或 live in 定位。题干问 Who 时先答人名，问 Where 时先答地点。'
        },
        {
          title: '用 too 回到相同爱好',
          body: 'Iris 写 I like drawing birds，Noah 写 I like drawing, too。共同点可写 They both like drawing，保留两人都明确说到的部分。',
          comment: '② 共同点取双方重合的范围。Noah 的资料没有说明他也画鸟。'
        },
        {
          title: '按同一天核对两个人',
          body: 'Iris 周三四点至五点能去美术社。Noah 同一时间在学校图书馆帮忙，所以两人周三无法一起去。回答时用 because 给出时间冲突的证据。',
          comment: '③ 同一天要查两列。Noah 周五有空不能证明 Iris 周五也有空。'
        }
      ],
      answer: 'Q1. Noah is from Hefei. Q2. Iris lives in Hefei now. Q3. They both like drawing. No, they cannot both go to the art club on Wednesday because Noah helps in the school library that day.',
      scoring: '课堂练习共5分。人名与住处各1分，共同爱好1分，周三能否同行的判断和理由各1分。'
    },
    pitfalls: [
      { trap: 'Iris 住合肥，所以她来自合肥。', correct: '她的 I’m from Ningbo 说明来自宁波，live in Hefei now 说明现在住合肥。' },
      { trap: 'They both like drawing birds.', correct: '两人的重合信息是喜欢画画。只有 Iris 细说画鸟。' },
      { trap: 'Noah 周五有空，所以他们可以周五一起去。', correct: '需要同时知道 Iris 周五是否有空，才能做这个判断。' }
    ],
    pitfallAnalysis: [
      { title: '为什么读短资料也容易串人', body: '两段都出现 Hefei 和 drawing。按人名分列能保留每条词语在各自段落中的关系。' },
      { title: '为什么相同爱好和共同时间要分开判断', body: '爱好说明想做什么，时间说明哪天能做。共同爱好可以支持发出邀请，是否能成行需要再查两人的时间。' }
    ],
    pitfallMnemonic: '词定信息，人定归属，两份证据再下结论。'
  }
};
