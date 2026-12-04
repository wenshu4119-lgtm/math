import { textbookBooks, textbookChapters, textbookSections } from './textbook-bookshelf.mjs';

const bookId = 'kbbook_senior_en_rj19_required1';
const chapterId = 'kbchapter_senior_en_rj19_required1_1';
const reviewedBook = textbookBooks.find(row => row.bookId === bookId);
const reviewedChapter = textbookChapters.find(row => row.chapterId === chapterId);

export const seniorEnglishTeenageBook = { ...reviewedBook, id: bookId };
export const seniorEnglishTeenageChapter = { ...reviewedChapter, id: chapterId };

function xml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function flow(title, rows) {
  const boxes = rows.map(([label, detail], i) => {
    const x = 14 + i * 205;
    return '<rect x="' + x + '" y="61" width="188" height="72" rx="9" fill="#fff" stroke="#9bb5ca"/>' +
      '<text x="' + (x + 94) + '" y="88" text-anchor="middle" font-size="18" font-weight="bold">' + xml(label) + '</text>' +
      '<text x="' + (x + 94) + '" y="113" text-anchor="middle" font-size="15">' + xml(detail) + '</text>' +
      (i === rows.length - 1 ? '' : '<path d="M' + (x + 189) + ' 96h14m-5 -5 5 5-5 5" fill="none" stroke="#355e7d" stroke-width="2"/>');
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 635 152" role="img"><title>' + xml(title) +
    '</title><rect x="2" y="2" width="631" height="148" rx="12" fill="#f0f7fc"/><g fill="#17364e" font-family="sans-serif">' +
    '<text x="317" y="38" text-anchor="middle" font-size="21" font-weight="bold">' + xml(title) + '</text>' + boxes + '</g></svg>';
}

const step = (title, body, comment) => ({ title, body, ...(comment ? { comment } : {}) });
const practice = (id, title, stem, steps, answer, scoring) => ({ id, title, origin: 'authored', stem, steps, answer, scoring });

const readingModels = [
  {
    id: 'teenage_main_idea',
    title: '用困难和应对概括新生经历',
    triggers: ['题问全篇主旨、最佳标题或段落大意', '人物遇到新环境的困难，随后调整做法'],
    conclusion: '先找贯穿全文的困难及应对。主旨选项要统摄两部分，个别场所、时间和物品通常只支持其中一环。',
    method: [
      step('抓人物和贯穿全文的问题', '用几个词概括谁遇到了什么，暂时略过次数、地点等细节。'),
      step('找转折后的应对', '对照前后行动，判断作者怎样回应开头的困难。'),
      step('逐项检查覆盖范围', '优先保留同时概括困难和应对的选项，排除只说一处细节的选项。')
    ],
    svgDiagram: flow('概括新生经历的三段线索', [['起因', '先遇到什么困难'], ['行动', '后来怎样调整'], ['主旨', '用一句统摄两段']]),
    diagramAlt: '先读出开头的困难，再找转折后的行动，最后用一句话涵盖两者。',
    authoredPractice: [practice('en_teenage_garden_gist', '给校园菜园短文选标题',
      'Mira joined the school garden club in her first week. The members usually watered the beds after class, but Mira had to collect her younger brother then. She offered to check the soil before lessons. Another member took the afternoon watering, and Mira kept the weekly record. With these changes, she could stay in the club.\nWhich title best covers the passage?\nA. How often vegetables need water\nB. Making a club responsibility fit a new schedule\nC. Why younger children need outdoor time\nD. Writing a weekly record for a science report',
      [step('抓核心矛盾', 'Mira的放学时间和社团原先的任务冲突。'),
        step('核对选项覆盖面', 'B同时覆盖时间冲突和调整任务。A、C、D分别抓住片段中的物品或人，未覆盖全文。')],
      'B。Mira通过调整分工，让社团责任适应自己的新作息。', '选对题目1分，说明冲突和调整措施各1分。')]
  },
  {
    id: 'teenage_evidence_inference',
    title: '用时间顺序和句子依据回答细节题',
    triggers: ['题问人物为什么改变某项做法', '段落同时有事件原因、行动、随后结果'],
    conclusion: '先定位题干动作，再找先发生的直接困难或句子里的因果词。结局可证实办法有效，解释“为什么”时要回到行动前的依据。',
    method: [
      step('在原文定位题干动作', '用人名、动词或物品名找到题干转述的是哪一句。'),
      step('向前找原因', '把动作前的事实、作者明说的原因和动作后的结果区分开。'),
      step('用最小推断作答', '把证据换成短答案，避免加入材料未说的成绩、情绪或他人评价。')
    ],
    svgDiagram: flow('回答原因题的定位线索', [['找动作', '题干提到的变化'], ['向前找', '直接困难或原因'], ['写依据', '别把后果当原因']]),
    diagramAlt: '定位人物的具体动作，向前找到触发该动作的事实，作答时引用简短依据。',
    authoredPractice: [practice('en_teenage_noah_reason', '为什么把清单放进笔袋',
      'Noah often forgot which homework was due after his new timetable began. He put a short checklist in his pencil case so that he would see it every time he took out a pen. By Friday, he had handed in both assignments on time.\nWhy did Noah put the checklist in his pencil case? Use one detail from the passage to support your answer.',
      [step('定位动作', '题问 put a short checklist in his pencil case。'),
        step('分清原因和结果', '先前他常忘记截止任务。笔袋经常打开，能让他看到清单。按时交作业是后来发生的结果。')],
      'He put it there to remind himself which homework was due. He would see the checklist whenever he took out a pen.',
      '写明提醒目的1分，用看到清单的具体条件支持答案1分。')]
  }
];

const readingTopic = {
  id: 'senior_teenage_reading',
  title: '梳理新生经历的挑战、应对与证据',
  svgDiagram: flow('阅读新生经历时分清三类信息', [['读困扰', '找行为之前的条件'], ['读应对', '圈人物改变的行动'], ['读结果', '只写材料能支持的结论']]),
  studyGuide: {
    foundation: {
      principle: '阅读新生适应校园的经历，可以把材料分成困难、应对和结果三类信息。概括主旨时把前两类联系起来，回答细节和推断题时写出材料中的证据。',
      keywords: ['困难', '应对', '结果', '主旨', '证据'],
      rules: [
        step('每段先写一个短标签', '把学校活动、选课或任务变化等细节标到困难、做法或结果下。不要把段落改写成逐句翻译。'),
        step('区分主旨和支持信息', '主旨贯穿文章。地点、人数和一项活动通常用于支撑主旨，不能自动替代全篇概括。'),
        step('按材料建立最短的推断', '文中如果只说新办法减少了迟交，不能据此断定人物取得班级最高分。推断要有直接证据支持。')
      ]
    },
    methods: {
      explanation: '初读用一行记下困难和办法。再读按题干圈定人物及动词，找被转述的句子。主旨题比较选项能否解释全文，细节题核对人物、时间和原因。若题问看法或态度，分别用表达和行动佐证。',
      diagramAlt: '阅读新生经历，按困扰、应对、结果三个阶段整理信息，最后用原文依据检查答案。',
      mnemonic: '主旨要覆盖全文，细节找原文对应处，推断只走证据支持的一步。',
      answerTemplate: 'The passage is mainly about how [person] dealt with [challenge] by [action]. For a detail question: [person] did [action] because [direct evidence].',
      applicationSteps: [
        step('写脉络', '用三个短标签分别概括困难、措施和结果。'),
        step('回文定位', '根据题干人物和动作找证据句。'),
        step('核对范围', '主旨答案不要只记一个例子，细节答案不要添加原文之外的信息。')
      ]
    },
    example: {
      origin: 'authored',
      stem: 'On her first Monday at a new school, Leena missed the library orientation. A construction fence had changed the route from her classroom, and she followed an old map. She asked a student volunteer for the updated route. The next morning she drew a small route card with the new stairs and entrance. In the following week she shared it with two classmates who were also getting lost.\n1. 用一句英文概括短文主旨。\n2. Why did Leena need an updated route? 写出文中依据。',
      steps: [
        step('找开头的困难', 'Leena跟着旧地图走。施工围栏改变了路线，因此她错过图书馆的说明活动。', '主旨不能只写施工本身。它是人物遇到困难的原因。'),
        step('归纳行动过程', '她询问新路线，画路线卡，并和同样迷路的同学分享。', '把一系列行动概括为找出并使用新路线，不必逐条写进主旨。'),
        step('主旨用一句，细节落到证据', '可用 how Leena solved a navigation problem at her new school 概括。细节题要写明 a construction fence had changed the route 和旧地图已不再适用。', '回答为什么时说明路线已经改变，避免只写她后来画了路线卡。')
      ],
      answer: '1. The passage is about how Leena solved a navigation problem at her new school and shared the new route with classmates.\n2. She needed an updated route because a construction fence had changed the way to the library. Her old map did not reflect the change.',
      scoring: '主旨写出新校园中的困难1分、应对1分。原因正确1分、贴合原文依据1分。'
    },
    pitfalls: [
      { trap: '主旨只写 The construction fence near the library。', correct: '围栏是处境的一部分。要写主人公怎样发现问题并找到新办法。' },
      { trap: '因为她画了路线卡，所以需要新路线。', correct: '路线被围栏改变在先，路线卡是后来的应对。' },
      { trap: '她与同学分享了卡片，所以大家从此从未再迷路。', correct: '材料只写她分享了卡片，未交代所有同学此后是否还会迷路。' }
    ],
    pitfallAnalysis: [
      step('为什么主旨容易选窄', '一个细节可以非常生动，但主旨选项还需要覆盖人物的困难与其应对。检查它能不能概括中段和结尾。'),
      step('为什么推断会超过材料', '正常情况下的可能结果和材料明确说过的结果有差别。将答案中的关键判断和原句逐项比对。')
    ],
    pitfallMnemonic: '主旨找全链条，细节看时间顺序，推断守住原文依据。'
  }
};

const structureModels = [
  {
    id: 'teenage_phrase_head',
    title: '先定中心词再辨短语类别',
    triggers: ['要求区分名词短语、形容词短语、副词短语', '含程度副词的短语容易把整体判成副词短语'],
    conclusion: '短语类别按中心词判断。多个词一起作主语或宾语、说明性质或修饰动作时，先圈出完整短语，再判它在句中的功能。',
    method: [
      step('连同修饰成分圈出短语', '看哪些词共同指一个人或物，或共同描述一个性质、一个动作。'),
      step('去掉可省的程度和数量修饰', '保留词组要表达的中心。中心是名词、形容词或副词时，对应三类短语。'),
      step('补上句中功能', '用主语、表语、修饰某个动词等说清这组词在句中起什么作用。')
    ],
    svgDiagram: flow('中心词决定短语的类别', [['名词短语', '核心说明谁或什么'], ['形容词短语', '核心说明性质'], ['副词短语', '核心说明动作情况']]),
    diagramAlt: '名词短语、形容词短语、副词短语分别以名词、形容词、副词为中心。',
    authoredPractice: [practice('en_teenage_phrase_identify', '在社团活动记录中辨认三种短语',
      'Several new students felt surprisingly confident and finished the map task quite quickly.\n分别判断 Several new students、surprisingly confident、quite quickly 的短语类别和在句中的作用。',
      [step('找三个中心词', 'students 是名词，confident 是形容词，quickly 是副词。surprisingly 和 quite 分别说明程度。'),
        step('回到句子核对作用', 'Several new students 作主语。surprisingly confident 在连系动词 felt 后作表语。quite quickly 修饰 finished。')],
      'Several new students 是名词短语，作主语。surprisingly confident 是形容词短语，作表语。quite quickly 是副词短语，修饰 finished。',
      '三个类型各1分，三个作用各1分。')]
  },
  {
    id: 'teenage_phrase_revision',
    title: '按可核对的事实扩写短稿',
    triggers: ['短稿有许多笼统的名词、性质描写或动作', '要求用三种短语增加细节并保持原意'],
    conclusion: '名词短语补充对象信息，形容词短语把性质说具体，副词短语把动作方式说清楚。添加信息应由题设事实支持，句子仍须完整。',
    method: [
      step('圈出要扩写的三处', '从句子找一个名词成分、一个性质说明和一个动作。'),
      step('加入题设给出的细节', '可补数量、程度或动作方式。没有题设依据的时间、原因和结果先不加。'),
      step('再读完整的句子', '检查中心词、指代、语序及主谓一致，把新增信息放在它真正修饰的位置。')
    ],
    svgDiagram: flow('扩写短稿时明确补充对象', [['名词短语', '补人物或物品信息'], ['形容词短语', '精确说明程度'], ['副词短语', '补动作的方式']]),
    diagramAlt: '名词短语为名词增添细节，形容词短语说明性质，副词短语限定动作方式。',
    authoredPractice: [practice('en_teenage_draft_revision', '为图书馆活动补足事实',
      '初稿\nStudents entered. The plan was clear. We worked.\n已知事实\n进入教室的是三名新生，方案足够清楚、可以照做，工作时很安静。用三类短语各一处扩写三个句子，保留原来的主干。',
      [step('把 Students 写具体', 'Three new students entered. 以 students 为中心的短语增加人数和身份。'),
        step('补性质和动作方式', 'The plan was clear enough to follow. 用形容词短语补清楚的程度。We worked very quietly. 用副词短语说明工作方式。')],
      'Three new students entered. The plan was clear enough to follow. We worked very quietly.',
      '按事实扩写三处各1分，三句主干和语序均正确1分。')]
  }
];

const structureTopic = {
  id: 'senior_teenage_structures',
  title: '用中心词辨短语，并用短语润色书面初稿',
  svgDiagram: flow('从中心词回到句子作用', [['以名词为中心', '给对象加精确信息'], ['以形容词为中心', '描述性质或程度'], ['以副词为中心', '说明动作或程度']]),
  studyGuide: {
    foundation: {
      principle: '名词短语以名词为中心，形容词短语以形容词为中心，副词短语以副词为中心。短语里还有修饰词时，先看整组在说对象、性质还是动作情况。',
      keywords: ['名词短语', '形容词短语', '副词短语', '中心'],
      rules: [
        step('名词短语可整体做主语或宾语', 'two printed maps 以 maps 为中心。two 和 printed 都提供信息，整组可以作主语或宾语。'),
        step('含副词的整组不必是副词短语', 'almost ready 以形容词 ready 为中心，almost 只说明程度。整组可在连系动词后作表语。'),
        step('副词短语能说明动作怎么发生', 'quite smoothly 以副词 smoothly 为中心，quite 说明程度。整组可以修饰 went。'),
        step('润色不改变题干给出的事实', '先找想补充的信息，再把它加到对应短语，防止给时间、人数或原因增加无依据的内容。')
      ]
    },
    methods: {
      explanation: '辨类时从完整短语中保留最核心的词。润色时按信息性质分工。给对象补数量或限定信息用名词短语，给性质补程度用形容词短语，给动作补方式用副词短语。在写出的新句中复查格位和主谓一致。',
      diagramAlt: '用短语中心词判断类别，再把三类短语用于明确对象、描述性质和说明动作。',
      mnemonic: '找中心定类别，回句子找功能，按事实加信息。',
      answerTemplate: '[Phrase] has [head word] as its head, so it is a [phrase type]. It [serves as the subject/object/complement or modifies the verb].',
      applicationSteps: [
        step('圈整组', '把修饰词与中心词放到同一个圈内。'),
        step('判类别', '说出中心词的词性作为依据。'),
        step('找作用', '回到句子说它承担什么成分或修饰哪一项。')
      ]
    },
    example: {
      origin: 'authored',
      stem: 'A pair of class representatives found the checklist especially useful and completed each task quite steadily.\n判断 A pair of class representatives、especially useful、quite steadily 三个短语的类别及作用。若已知清单贴在教室后墙，用一个名词短语扩写 the checklist。',
      steps: [
        step('找主语里的中心名词', 'A pair of class representatives 表示一对班级代表，中心为名词 pair，整组是句子的主语。', 'of class representatives 限定了 pair 的内容，不能只看最后一个名词。'),
        step('区分描述性质与说明动作', 'especially useful 以形容词 useful 为中心，作宾语补足语，说明 checklist 的性质。quite steadily 以副词 steadily 为中心，修饰 completed。', 'especially 与 quite 都是程度词，短语类别仍由它们各自修饰的中心决定。'),
        step('把已知事实加到名词后', '用 the checklist on the back wall of the classroom 替换 the checklist。', '扩写要保持 checklist 为中心，并保留原句其他信息。')
      ],
      answer: 'A pair of class representatives 是名词短语，作主语。especially useful 是形容词短语，作宾语补足语，说明 the checklist 的性质。quite steadily 是副词短语，修饰 completed。扩写可用 the checklist on the back wall of the classroom。',
      scoring: '三个短语类别各1分，三个作用各1分，扩写信息准确1分。'
    },
    pitfalls: [
      { trap: 'especially useful 包含 especially，所以整组是副词短语。', correct: 'useful 是形容词中心，especially 修饰 useful，整组为形容词短语。' },
      { trap: 'a pair of class representatives 的最后一词是 representatives，所以只能把 representatives 当中心。', correct: '短语核心名词是 pair，后面的 of 短语说明这对是谁。由意义和结构一起判断。' },
      { trap: '润色时把 “in the library” 改成 “last Wednesday” 也算写得具体。', correct: '题设若只给地点，加入日期会改变信息类型。用能从题设核实的细节扩写。' }
    ],
    pitfallAnalysis: [
      step('为什么看修饰词会误判类别', '程度副词常跨类别修饰形容词和副词。先去掉程度词，看剩下的中心词表达什么，再判断短语类别。'),
      step('为什么短语较长未必更清楚', '长短不是润色目标。增加的信息应依附在合适的中心词上，并说明可核对的具体事实。')
    ],
    pitfallMnemonic: '中心定类型，位置定作用，扩写只加有依据的信息。'
  }
};

function lesson(order, overview, topic, models, linked) {
  const sectionId = 'kbsection_senior_en_rj19_required1_1_' + order;
  const section = textbookSections.find(row => row.sectionId === sectionId);
  if (!section) throw new Error('Missing verified textbook section ' + sectionId);
  return {
    id: section.sectionId, chapterId: section.chapterId, title: section.title,
    sourceUrl: section.sourceUrl, sortOrder: section.sortOrder,
    textbookRef: [reviewedBook.edition, reviewedBook.title, reviewedChapter.title, section.title].join(' · '),
    lessonGuide: { overview, topics: [topic], models },
    links: linked ? [{ nodeId: linked.nodeId, topicId: topic.id, sortOrder: 1 }] : [],
    modelLinks: linked ? [{ modelId: linked.modelId, questionId: linked.questionId, sortOrder: 1 }] : []
  };
}

export const seniorEnglishTeenageCoreLessons = [
  lesson(1, '从新生的适应经历读出困难、做法与结果，分别完成主旨概括和基于证据的细节回答。', readingTopic, readingModels, {
    nodeId: 'senior_en_c27_i2', modelId: 'teenage_evidence_inference', questionId: 'art_foundation_v1_senior_en_q26'
  }),
  lesson(4, '根据中心词辨认三类短语，用原材料提供的细节提升书面表达。', structureTopic, structureModels)
];
