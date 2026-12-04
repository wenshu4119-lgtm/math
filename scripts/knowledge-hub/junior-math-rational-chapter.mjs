import { textbookBooks, textbookChapters, textbookSections } from './textbook-bookshelf.mjs';

const bookId = 'kbbook_junior_math_rj24_7a';
const chapterId = 'kbchapter_junior_math_rj24_7a_1';
const reviewedBook = textbookBooks.find(row => row.bookId === bookId);
const reviewedChapter = textbookChapters.find(row => row.chapterId === chapterId);

export const juniorMathRationalBook = { ...reviewedBook, id: bookId };
export const juniorMathRationalChapter = { ...reviewedChapter, id: chapterId };

function xml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function diagram(title, body, height = 204) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 ' + height + '" role="img">' +
    '<title>' + xml(title) + '</title><rect x="2" y="2" width="626" height="' + (height - 4) +
    '" rx="13" fill="#f1f7fc" stroke="#c1d5e6"/><g font-family="sans-serif" fill="#17364c">' + body + '</g></svg>';
}

function flow(title, rows) {
  const body = rows.map(([label, hint], i) => {
    const x = 15 + i * 202;
    return '<rect x="' + x + '" y="61" width="181" height="72" rx="9" fill="#fff" stroke="#91abc1"/>' +
      '<text x="' + (x + 90) + '" y="88" text-anchor="middle" font-size="18" font-weight="bold">' + xml(label) + '</text>' +
      '<text x="' + (x + 90) + '" y="113" text-anchor="middle" font-size="15">' + xml(hint) + '</text>' +
      (i === rows.length - 1 ? '' : '<path d="M' + (x + 184) + ' 96h13m-5-5 5 5-5 5" fill="none" stroke="#356883" stroke-width="2"/>');
  }).join('');
  return diagram(title, '<text x="315" y="37" text-anchor="middle" font-size="20" font-weight="bold">' +
    xml(title) + '</text>' + body, 150);
}

const gauge = diagram('水尺高度以警戒线为零', [
  '<path d="M290 162V39m-8 13 8-13 8 13" fill="none" stroke="#295a7b" stroke-width="3"/>',
  '<path d="M185 111H490" fill="none" stroke="#58788e" stroke-width="1.7" stroke-dasharray="5 4"/>',
  '<path d="M281 59h18M281 111h18M281 150h18" stroke="#295a7b" stroke-width="2"/>',
  '<text x="312" y="65" font-size="18">高于警戒线 0.4 米，记 +0.4</text>',
  '<text x="312" y="116" font-size="18">恰在警戒线，记 0</text>',
  '<text x="312" y="157" font-size="18">低于警戒线 0.3 米，记 −0.3</text>',
  '<text x="52" y="46" font-size="19" font-weight="bold">向上规定为正</text>',
  '<text x="50" y="116" font-size="18">基准是警戒线</text>',
  '<text x="315" y="190" text-anchor="middle" font-size="16">同一记录使用同一基准、方向和单位</text>'
].join(''));

const numberLine = diagram('数轴位置与到原点的距离', [
  '<path d="M62 111H566m-14-8 14 8-14 8M111 102v18M213 102v18M315 100v22M417 102v18M519 102v18" fill="none" stroke="#295a7b" stroke-width="2.5"/>',
  '<path d="M166 89Q240 32 315 89M315 89Q390 32 464 89" fill="none" stroke="#7b5d22" stroke-width="2.2"/>',
  '<circle cx="166" cy="111" r="5" fill="#7b5d22"/><circle cx="464" cy="111" r="5" fill="#7b5d22"/>',
  '<g text-anchor="middle" font-size="17"><text x="111" y="145">−2</text><text x="213" y="145">−1</text><text x="315" y="145">0</text>',
  '<text x="417" y="145">1</text><text x="519" y="145">2</text>',
  '<text x="166" y="181">−1.46</text><text x="464" y="181">+1.46</text>',
  '<text x="238" y="56">距原点 1.46</text><text x="392" y="56">距原点 1.46</text></g>',
  '<text x="321" y="177" font-size="16">原点</text><text x="540" y="90" font-size="16">正方向</text>'
].join(''));

const axisPracticeDiagram = diagram('数轴上等距的两个点', [
  '<path d="M60 101H568m-13-7 13 7-13 7M135 91v20M225 91v20M315 89v24M405 91v20M495 91v20" fill="none" stroke="#2a5b77" stroke-width="2.4"/>',
  '<path d="M180 81Q247 27 315 81M315 81Q382 27 450 81" fill="none" stroke="#87642b" stroke-width="2"/>',
  '<circle cx="180" cy="101" r="5" fill="#87642b"/><circle cx="450" cy="101" r="5" fill="#87642b"/>',
  '<g text-anchor="middle" font-size="16"><text x="135" y="129">−2</text><text x="225" y="129">−1</text>',
  '<text x="315" y="129">0</text><text x="405" y="129">1</text><text x="495" y="129">2</text>',
  '<text x="178" y="77">−1.5</text><text x="452" y="77">+1.5</text>',
  '<text x="244" y="45">距原点 1.5</text><text x="386" y="45">距原点 1.5</text></g>',
  '<text x="315" y="159" text-anchor="middle" font-size="17">位置分居两侧，距离相同</text>'
].join(''), 180);

const authored = (id, title, stem, steps, answer, scoring) => ({ id, title, origin: 'authored', stem, steps, answer, scoring });
const step = (title, body, comment) => ({ title, body, ...(comment ? { comment } : {}) });

const signedModels = [
  {
    id: 'signed_from_reference',
    title: '以参照值为零记录偏差',
    triggers: ['题目规定水平面、基准高度或目标长度', '同一种量可高于基准、低于基准或与基准相等'],
    conclusion: '先把基准记作0，再按规定给两个方向分配正负。符号说明偏离的一侧，数值部分说明偏离多少。',
    method: [
      step('点清比较的量', '区分实际数值和相对基准的偏差。这里需要记录的是偏差。'),
      step('算出相差多少', '比较实际值和基准值，写明相差的大小和单位。'),
      step('按方向写符号', '按题设的正方向判断加正号还是负号。实际值等于基准时记0。')
    ],
    svgDiagram: flow('从标定值写相对记录', [['给出基准', '规定值记作零'], ['比较实际值', '判断哪一侧'], ['按方向写数', '补上差值与单位']]),
    diagramAlt: '基准记零，比较实际值在基准的哪一侧，再用规定的正负方向写出偏差。',
    authoredPractice: [authored('signed_wire_cut', '用正负记录线段偏差',
      '一批电线规定每段长4.0米，长于规定长度记正。甲段4.3米，乙段3.8米，丙段4.0米。分别写出三段相对规定长度的偏差。',
      [step('比较长短', '甲比基准长0.3米，乙比基准短0.2米，丙与基准相等。'),
        step('按规定记数', '长于基准记正，短于基准记负，与基准相等记0。')],
      '甲 +0.3米，乙 −0.2米，丙 0米。', '每个偏差的数值与符号均正确，各1分。')]
  },
  {
    id: 'signed_reversed_direction',
    title: '零点不动，换正方向重新记录',
    triggers: ['同一条直线上的两个相反方向', '起点不变，但改用另一侧作为正方向'],
    conclusion: '基准不变、正方向反过来时，原来的非零记录取相反的符号，距离大小保持。基准仍记0。',
    method: [
      step('核对什么变了', '确认只换了正方向，零点、单位和物体的位置都没有变。'),
      step('逐个核对方向', '按新约定，把与新正方向一致的位置写正，在反方向的位置写负。'),
      step('验证记录的意义', '根据新约定读回实际的位置，检查得到的距离和原记录相同。')
    ],
    svgDiagram: flow('换记号时保留实际位置', [['记住零点', '基准仍在原处'], ['反转正方向', '对换正侧与负侧'], ['复述原位置', '距离大小不变']]),
    diagramAlt: '只反转正方向，保持零点和实际距离，再按新约定复述每个位置。',
    authoredPractice: [authored('signed_tunnel_switch', '检修线路改用相反的正方向',
      '一处检修站是起点0。原规定向北为正，工具箱A记 +18米，照明架B记 −7米。改为向南为正，起点、距离单位和设备位置都不变。重新记录A与B。',
      [step('还原实际方位', 'A在站北18米，B在站南7米。'),
        step('改用新约定', '向南为正后，A在负方向，记 −18米。B在正方向，记 +7米。')],
      'A记 −18米，B记 +7米。检修站仍记0。', '还原原方位1分，两项新记录各1分。')]
  }
];

const signedTopic = {
  id: 'signed_quantities',
  title: '参照值、相反意义与正负记录',
  svgDiagram: gauge,
  studyGuide: {
    foundation: {
      principle: '正数大于0，负数小于0。用正数和负数记录相反意义的量时，要先确定同一个基准与正方向。0既不是正数，也不是负数，相对记录中的0表示恰在基准。',
      keywords: ['正数', '负数', '相反意义', '基准', '正方向'],
      rules: [
        step('同一对象才可作相反记录', '收入与支出都是同一账目里的钱，上升与下降都是同一高度上的变化。先核对记录的量和单位。'),
        step('正方向由题意给出', '向上、向右、增加通常可以规定为正，也可根据题意选取相反约定。同一道题始终沿用同一规定。'),
        step('区分量本身与相对记录', '实际水位可以是3.2米。若以3.2米为基准，相对记录为0，这个0说明实际量等于基准。'),
        step('数的符号从字面判断', '例如 +4 和 4 都是正数，−4 是负数，0在正数和负数之间。−4中的4说明偏离量的大小。')
      ]
    },
    methods: {
      explanation: '把同一种量的相反情况放到一条方向线上。先在基准标0，再根据题意标正方向。记录每个对象时先判断它在0的哪一侧，随后写出与0对应基准相差的大小。',
      diagramAlt: '水尺以警戒线为0，向上为正。高于基准0.4米记录为正，低于基准0.3米记录为负。',
      mnemonic: '同一基准、同一单位，方向定符号，偏离量定数值。',
      answerTemplate: '以……为基准，规定……方向为正。……位于正方向，距离基准……，记 +……。……位于反方向，距离基准……，记 −……。',
      applicationSteps: [
        step('检查参照', '读出基准、正方向和单位，把基准对应到0。'),
        step('安放各个量', '看每个对象在基准哪一侧，再写距离或差值。'),
        step('说回原情境', '用符号和数值说明原来的方向与多少。')
      ]
    },
    example: {
      origin: 'authored',
      stem: '一座鹤类观测站把平台平面记为0，规定平台上方为正，并以米为单位。云台位于平台上方1.25米，水位探头位于平台下方0.8米，摄像标记正好在平台平面。请用带符号的数分别表示三个位置，并说明探头记录的含义。',
      steps: [
        step('找参照平面', '平台平面对应0，向上是正方向，向下是负方向。', '三个位置共用同一个0和同一单位。'),
        step('把各位置写成数', '云台在正方向1.25米，记 +1.25。探头在反方向0.8米，记 −0.8。标记在基准平面，记0。', '负号表方向，0.8表距离的大小。'),
        step('解释探头数值', '−0.8表示探头在平台下方0.8米。', '解释时要说清相对于哪个平面、朝哪一侧和多少米。')
      ],
      answer: '云台 +1.25米，探头 −0.8米，摄像标记 0米。−0.8米表示探头位于平台下方0.8米。',
      scoring: '三条记录各1分，清楚解释负号与偏离量1分。'
    },
    pitfalls: [
      { trap: '0离正数很近，因此是正数。', correct: '正数必须大于0，负数必须小于0，0单独看待。' },
      { trap: '记录 −0.8 就表示探头与平台的距离是负0.8米。', correct: '距离的大小为0.8米，负号表示在规定的负方向。' },
      { trap: '实际高度是3米，所以相对记录必为 +3。', correct: '先明确0所对应的基准。实际高度3米等于基准高度3米时，相对偏差为0。' }
    ],
    pitfallAnalysis: [
      step('忘了基准会误取符号', '同一位置相对于不同参考面，偏离关系可能不同。题给基准时把它作为比较起点。'),
      step('把负号和距离混为一谈', '同一个记录同时包含方向和大小。先说方向，再说大小，可以核对符号有没有随意添减。')
    ],
    pitfallMnemonic: '基准先定在0，方向决定正负，距离只说大小。'
  }
};

const rationalModels = [
  {
    id: 'rational_classify_value',
    title: '有理数分类先把数表示清楚',
    triggers: ['整数、分数和有限小数放在同一组', '同一个数写成分数、小数或可化成整数的分式'],
    conclusion: '整数和分数统称有理数。有限小数能化为分数。分类按化简后表示的数判断，同一个数不会因写法变化而变成另一种数。',
    method: [
      step('分清符号和数值', '例如 −0.6=−3/5，先把有限小数改写成容易归类的形式。'),
      step('先查是不是整数', '例如 8/4=2，化简所得的数属于整数。'),
      step('再按题问归组', '题目若按正负分组，0单独列出。题目若按整数、分数分组，0放在整数。')
    ],
    svgDiagram: flow('整数与分数按数值判断', [['改写', '0.6 可以写成 3/5'], ['化简', '8/4 与 2 表同一数'], ['选择分法', '按题目指定的组别']]),
    diagramAlt: '用等值改写核对是整数还是分数，然后按题目指定的组别归类。',
    authoredPractice: [authored('rational_classify_sample', '同组数字有不同写法',
      '把 −0.6、8/4、0、3/5、−2 先按整数和非整数的分数分类。再找出所有互为相反数的配对。',
      [step('等值改写', '8/4=2，−0.6=−3/5。'),
        step('分组并找等距反向', '8/4、0、−2属于整数。−0.6、3/5属于非整数的分数。−0.6和3/5互为相反数，8/4和−2也互为相反数。')],
      '整数为8/4、0、−2，非整数的分数为−0.6、3/5。相反数有两对，分别是−0.6与3/5、8/4与−2。',
      '两组归类各1分，两对相反数各1分。')]
  },
  {
    id: 'rational_axis_distance',
    title: '数轴定点后求相反数与绝对值',
    triggers: ['要求作数轴并标点', '给出两数的相反数、绝对值或到原点的距离'],
    conclusion: '相反数的点在原点两侧且距原点相等，0的相反数仍是0。数的绝对值是点到原点的距离，取值非负。',
    method: [
      step('画好数轴三要素', '标出原点、正方向和单位长度，刻度间隔保持一致。'),
      step('把点放在正确位置', '看正负决定在哪一侧，再按数值确定离原点多远。'),
      step('区分镜像位置与距离', '求相反数要读原点另一侧的坐标。求绝对值只读距原点多少。')
    ],
    svgDiagram: axisPracticeDiagram,
    diagramAlt: '数轴上负一点五与正一点五距原点相等，位置分在原点两侧。',
    authoredPractice: [authored('rational_axis_sample', '等距不等于同一个点',
      '在数轴上标出 A=−1.5、B=+1.5、C=0。分别写出A、B、C表示的数的相反数和绝对值。',
      [step('按正负定位', 'A在原点左边1.5个单位，B在右边1.5个单位，C在原点。'),
        step('读镜像与距离', 'A的相反数是+1.5，B的相反数是−1.5，C的相反数为0。三点到原点的距离分别是1.5、1.5和0。')],
      '相反数依次为 +1.5、−1.5、0。绝对值依次为 1.5、1.5、0。', '相反数全部正确2分，绝对值全部正确2分。')]
  },
  {
    id: 'rational_order_by_sign',
    title: '混合正负数排序先分符号再比距离',
    triggers: ['分数、小数和0混合排序', '多个负数大小比较，还需核对绝对值'],
    conclusion: '在通常向右为正的数轴上，右边的点表示的数较大。两个负数比大小时，离原点更远的那个数更小。',
    method: [
      step('按符号分开', '负数排在0左边，正数排在0右边。'),
      step('统一表示', '把便于比较的分数和小数化成同一形式，避免只看分子或小数位数。'),
      step('按数轴顺序写式子', '负数一侧从离原点最远排向最近，正数一侧按相反的距离顺序。')
    ],
    svgDiagram: flow('由数轴位置写从小到大', [['先分符号', '负数、零、正数'], ['比同侧距离', '负数较远更小'], ['读左右顺序', '从左到右递增']]),
    diagramAlt: '先把负数、零、正数分开，比较同侧到原点的距离，然后从左到右写从小到大的顺序。',
    authoredPractice: [authored('rational_sort_sample', '分数和小数放在同一尺度',
      '将 −0.55、−3/5、−0.5、0、+0.7 从小到大排列，并说明三个负数内部的顺序。',
      [step('把分数化为小数', '−3/5=−0.60，−0.5=−0.50。'),
        step('比较负数到原点的距离', '0.60大于0.55，0.55大于0.50。因此这三个负数从小到大为−3/5、−0.55、−0.5，随后是0和+0.7。')],
      '−3/5＜−0.55＜−0.5＜0＜+0.7。', '统一表示1分，负数次序1分，完整排列1分。')]
  }
];

const rationalTopic = {
  id: 'rational_numbers_and_order',
  title: '分类、数轴、相反数、绝对值与比较大小',
  svgDiagram: numberLine,
  studyGuide: {
    foundation: {
      principle: '整数和分数统称有理数。数轴规定原点、正方向和单位长度，用点表示有理数。绝对值是点到原点的距离，相反数的数轴位置关于原点对称。通常的数轴向右为正，右边表示较大的数。',
      keywords: ['有理数', '数轴', '相反数', '绝对值', '原点'],
      rules: [
        step('用数值分类', '整数包括正整数、0和负整数。有限小数可以写成分数。看到可化为整数的分式，按化简后的数值归类。'),
        step('刻度用同一个单位', '等长的线段表示相同数量。一条数轴上的0和正方向只能按同一约定使用。'),
        step('相反数、绝对值与比较服务不同问题', '相反数改变的是坐标的正负，0仍是0。绝对值衡量距离。大小关系看坐标的左右位置。'),
        step('用距离比较同侧的数', '两个负数中绝对值大的反而小，因为距离原点更远的负数位于更左侧。两个正数中，离原点更远的数更大。')
      ]
    },
    methods: {
      explanation: '先把分数与小数化成同一种易比较的形式。用符号判断点在原点的哪一侧，再用绝对值找点到原点的距离。求相反数时把位置镜像到原点另一侧。排序时把所列点从左到右读出。',
      diagramAlt: '数轴上两个点等距分布在0两侧，负一点四六在左，正一点四六在右，两点的绝对值都为一点四六。',
      mnemonic: '先看符号定一侧，再看距零多远。负数更远更小，从左到右读排序。',
      answerTemplate: '先把……统一写成……。负数都小于0，正数都大于0。对两个负数，……的绝对值较大，其点位于更左侧，因此……。',
      applicationSteps: [
        step('先统一数的形式', '分数和小数尽量化到同一尺度。能化为整数的先化简。'),
        step('在数轴上安放', '标出原点和单位，按正负定方向，按绝对值量距离。'),
        step('根据问法读结果', '相反数找镜像，绝对值读距离，排序读从左到右。')
      ]
    },
    example: {
      origin: 'authored',
      stem: '博物馆三个展柜的恒温控制器与设定温度的偏差分别为 −1.25 ℃、−0.4 ℃、+5/4 ℃，另有一个柜的偏差为0 ℃。将四个偏差从小到大排列，说明 −1.25 和 +5/4 之间的关系，并写出 −0.4 的绝对值。',
      steps: [
        step('把分数改写成小数', '+5/4=+1.25。两个负数的绝对值分别是1.25和0.4，另两个数分别为0和正数。', '统一写法可直接核对绝对值和相反数。'),
        step('先排列负数再接0和正数', '−1.25离原点较远，在−0.4的左侧。因此−1.25＜−0.4＜0＜+5/4。', '负数的绝对值较大时，原数更小。'),
        step('分开回答关系与绝对值', '−1.25和+5/4互为相反数。−0.4到原点的距离为0.4，所以它的绝对值是0.4。', '相反数判断看方向和与0的距离，绝对值只写距离。')
      ],
      answer: '从小到大为 −1.25＜−0.4＜0＜+5/4。−1.25与+5/4互为相反数，|−0.4|=0.4。',
      scoring: '等值改写1分，完整排序2分，相反数关系和绝对值各1分。'
    },
    pitfalls: [
      { trap: '8/4写成分数样子，所以它一定是非整数。', correct: '8/4=2，归类时按它实际表示的数判断。' },
      { trap: '−9的绝对值大于−4的绝对值，所以−9大于−4。', correct: '−9离原点更远并在更左侧，因此−9小于−4。' },
      { trap: '绝对值相同的两个数必为相反数。', correct: '绝对值相同只说明到原点等距，也可能是同一个数。若两数不同且绝对值相同，则互为相反数。' }
    ],
    pitfallAnalysis: [
      step('把分数的写法当成分类结果', '有理数的同一个值可有几种表示。先做等值改写，再根据数值分类。'),
      step('把离原点远等同于更大', '离原点远只说明绝对值大。大小取决于点在数轴的左右顺序，还需看它位于原点哪一侧。')
    ],
    pitfallMnemonic: '整数先化简，绝对值量距离，数轴从左到右读大小。'
  }
};

function lesson(number, title, overview, topic, models, { nodeId, questions }) {
  const sectionId = 'kbsection_junior_math_rj24_7a_1_' + number;
  const section = textbookSections.find(row => row.sectionId === sectionId);
  if (section?.title !== title) throw new Error('Missing verified textbook section ' + sectionId);
  return {
    id: section.sectionId, chapterId: section.chapterId, title: section.title,
    sourceUrl: section.sourceUrl, sortOrder: section.sortOrder,
    textbookRef: [reviewedBook.edition, reviewedBook.title, reviewedChapter.title, section.title].join(' · '),
    lessonGuide: { overview, topics: [topic], models },
    links: [{ nodeId, topicId: topic.id, sortOrder: 1 }],
    modelLinks: questions.map(([modelId, questionId]) => ({ modelId, questionId, sortOrder: 1 }))
  };
}

export const juniorMathRationalLessons = [
  lesson(1, '1.1 正数和负数', '用统一基准和方向记录相反意义的量，讲清0、符号和数值部分各自表达什么。', signedTopic, signedModels, {
    nodeId: 'junior_math_pep_c1_s1', questions: [['signed_from_reference', 'qb_jmpep_1_1_m']]
  }),
  lesson(2, '1.2 有理数及其大小比较', '先辨整数和分数，再用数轴理解相反数、绝对值和大小关系。', rationalTopic, rationalModels, {
    nodeId: 'junior_math_pep_c1_s2', questions: [
      ['rational_axis_distance', 'qb_jmpep_1_2_m'],
      ['rational_order_by_sign', 'qb_jmpep_1_2_m_v1']
    ]
  })
];
