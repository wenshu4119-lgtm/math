const chineseDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 260" role="img" aria-label="用句法和上下文推断文言实词">',
  '<title>用句法和上下文推断文言实词</title>',
  '<desc>先圈出实词和它支配的对象，再根据前后动作辨义，最后回填整句。借来的舟用于渡水，事后归还。</desc>',
  '<rect x="4" y="4" width="612" height="252" rx="14" fill="#f0f6fc" stroke="#c7d8ec"/>',
  '<g font-family="sans-serif" text-anchor="middle" fill="#183547">',
  '<text x="310" y="44" font-size="22" font-weight="bold">从用字位置找证据</text>',
  '<rect x="22" y="66" width="170" height="106" rx="11" fill="#fff" stroke="#b9cde3"/>',
  '<rect x="224" y="66" width="170" height="106" rx="11" fill="#fff" stroke="#b9cde3"/>',
  '<rect x="426" y="66" width="170" height="106" rx="11" fill="#fff" stroke="#b9cde3"/>',
  '<text x="107" y="101" font-size="18" font-weight="bold">看句法</text><text x="107" y="138" font-size="17">动词带对象「舟」</text>',
  '<text x="309" y="101" font-size="18" font-weight="bold">找语境</text><text x="309" y="138" font-size="17">渡水后归还船只</text>',
  '<text x="511" y="101" font-size="18" font-weight="bold">代整句验</text><text x="511" y="138" font-size="17">借用船来渡水</text>',
  '<path d="M196 119h24m-7-6 7 6-7 6m185-6h24m-7-6 7 6-7 6" fill="none" stroke="#386a8a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  '<rect x="22" y="194" width="574" height="41" rx="8" fill="#dcece7"/><text x="309" y="221" font-size="17">释义能解释前因、动作和后果，整句才译得通。</text>',
  '</g></svg>'
].join('');

const geographyDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 295" role="img" aria-label="新月形沙丘东西剖面">',
  '<title>新月形沙丘东西剖面</title>',
  '<desc>西侧是四十八米长的迎风缓坡，东侧是十二米长的背风陡坡，坡顶到两侧坡脚均高六米。主导风和沙丘净迁移从西向东。</desc>',
  '<rect x="4" y="4" width="612" height="287" rx="14" fill="#f8fbfe" stroke="#c7d8ea"/>',
  '<g font-family="sans-serif" font-size="18" fill="#25384e">',
  '<path d="M60 206H560" stroke="#50677b" stroke-width="2"/>',
  '<path d="M78 206Q244 197 414 90L498 206Z" fill="#f3db9b" stroke="#8a5c2e" stroke-width="2.5" stroke-linejoin="round"/>',
  '<path d="M414 95V206" stroke="#946f45" stroke-width="1.5" stroke-dasharray="5 4"/>',
  '<path d="M86 57h396m-11-8 11 8-11 8" fill="none" stroke="#176c99" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  '<text x="283" y="42" text-anchor="middle" fill="#165b80" font-weight="bold">主导风从西向东</text>',
  '<text x="230" y="159" text-anchor="middle">迎风缓坡</text>',
  '<text x="482" y="132" text-anchor="middle">背风陡坡</text>',
  '<text x="410" y="84" text-anchor="middle">沙脊</text>',
  '<text x="411" y="174" text-anchor="end" font-size="15">高 6 米</text>',
  '<text x="78" y="227" text-anchor="middle">西</text><text x="498" y="227" text-anchor="middle">东</text>',
  '<path d="M78 247h336m0 0h84M78 241v12M414 241v12M498 241v12" fill="none" stroke="#536b80" stroke-width="1.8"/>',
  '<text x="246" y="276" text-anchor="middle" font-size="16">水平距离 48 米</text><text x="456" y="276" text-anchor="middle" font-size="16">12 米</text>',
  '</g></svg>'
].join('');

const politicsDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 278" role="img" aria-label="居民参与社区公共事务的三个环节">',
  '<title>居民参与社区公共事务的三个环节</title>',
  '<desc>居委会组织协商，居民通过会议依法作出决定，实施过程公开并接受反馈和监督。</desc>',
  '<rect x="4" y="4" width="612" height="270" rx="14" fill="#f8faf5" stroke="#c4d3be"/>',
  '<g font-family="sans-serif" text-anchor="middle" fill="#234535">',
  '<rect x="92" y="25" width="436" height="49" rx="9" fill="#daeadd"/><text x="310" y="56" font-size="21" font-weight="bold">同一公共事务中的居民有序参与</text>',
  '<rect x="22" y="104" width="170" height="93" rx="9" fill="#fff" stroke="#a7c2b1"/>',
  '<rect x="225" y="104" width="170" height="93" rx="9" fill="#fff" stroke="#a7c2b1"/>',
  '<rect x="428" y="104" width="170" height="93" rx="9" fill="#fff" stroke="#a7c2b1"/>',
  '<text x="107" y="139" font-size="19" font-weight="bold">民主协商</text><text x="107" y="172" font-size="16">讨论需求和分歧</text>',
  '<text x="310" y="139" font-size="19" font-weight="bold">民主决策</text><text x="310" y="172" font-size="16">居民会议依法决定</text>',
  '<text x="513" y="139" font-size="19" font-weight="bold">民主监督</text><text x="513" y="172" font-size="16">公开执行，回应反馈</text>',
  '<path d="M196 151h25m-7-6 7 6-7 6m184-6h25m-7-6 7 6-7 6" fill="none" stroke="#487968" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  '<text x="310" y="242" font-size="17">识别环节时，先看参与者做了什么。</text>',
  '</g></svg>'
].join('');

export const seniorChineseGuide = {
  kbId: 'textbook_senior_cn_jia_context',
  stage: 'senior',
  subjectKey: 'cn',
  title: '文言实词「假」的语境推断',
  edition: '统编版高中语文（人民教育出版社）',
  volume: '必修上册',
  unit: '第六单元',
  section: '第10课《劝学》',
  bookId: 'kbbook_senior_cn_tong19_required_a',
  sectionId: 'kbsection_senior_cn_tong19_required_a_6_10',
  nodeId: '',
  sourceUrl: 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=91',
  verifiedPage: 84,
  svgDiagram: chineseDiagram,
  studyGuide: {
    foundation: {
      principle: '文言实词的词义要放回语境。《劝学》里「假」跟车马、舟船等外部工具相连，是借助的意思。遇到陌生句子，先判断它做不做谓语，再看动作对象和前后的事情。',
      keywords: ['语境', '借助', '动作对象'],
      referenceNote: '教材印刷第84页可核对《劝学》课文和「假」的注释。例题为原创文言短句。',
      rules: [
        { title: '先看字在句中做什么', body: '字后带有名词性对象，前面有实施动作的人时，先检验能否作动词。再结合实词与后面成分的关系判断，不只看字的位置。' },
        { title: '让语境缩小候选词义', body: '上下文若同时交代遇到的困难、用到的物品和结果，可判断该物品是否在帮助完成动作。若还写明事后归还，借用的意思更具体。' },
        { title: '回填整句核对', body: '找到合适的义项后，把人物、物品、动作、目的一起译成现代汉语，检查有没有漏译对象或错写成已经完成的结果。' }
      ]
    },
    methods: {
      explanation: '遇到需要释义的字，先画出「谁做、对什么做」的句法线，再从邻句找能印证动作含义的事实。用候选义项替换原字后读一遍，比较能否串起人物的困难、手段和结果。',
      diagramAlt: '三步判断图。先确认「假」带对象「舟」，再从渡水、归还的语境取证，最后把词义回填为借用船来渡水。',
      mnemonic: '定位置，找关系，回填一句再核实。',
      answerTemplate: '「……」在句中接……作对象。前后写到……，说明……，因此应译为……。整句可译为……。',
      applicationSteps: [
        { title: '看用法', body: '圈出待解释的字与后面所接的对象。' },
        { title: '找证据', body: '联系邻句的困难、行为和结果，取能排除其他义项的信息。' },
        { title: '验译文', body: '回填意思，译出人物、对象与动作间的关系。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '行者至溪，水方涨，乃假渔者之舟而渡。既至彼岸，遣人还舟。解释「假」的意思，写出一处上下文依据，再翻译「乃假渔者之舟而渡」。',
      steps: [
        { title: '找主语和动作对象', body: '句中实施动作的是行者。「假」后面接「渔者之舟」，是一个动词带对象的结构。', comment: '先判断字在句中的用法，把「渔者之舟」当成一个完整的对象。' },
        { title: '用上下文取证', body: '溪水正涨，行者需要船过溪，到了对岸又派人还船。尤其是「还舟」，可直接印证前面从渔人那里借用了船。', comment: '答题可以选「遣人还舟」作依据，并说清归还与借用的先后关系。' },
        { title: '回填词义并翻译', body: '把「假」译为借用，把「乃」译为于是，连成一句「于是借了渔人的船渡过溪水」。', comment: '「借了船」之后还有「渡」的动作，不能只译前半句。' }
      ],
      answer: '「假」指借用。行者抵达对岸后派人还船（「遣人还舟」），可推知前面借用了渔人的船。句子译为「于是借了渔人的船渡过溪水」。',
      scoring: '本题共4分。释义1分，依据1分，译清借船、渡溪两个动作各1分。'
    },
    pitfalls: [
      { trap: '看到「假」便套用现代词义「虚假」。', correct: '看它在此处带的对象和后文动作。还船说明实际借用了船。' },
      { trap: '知道「假」是借，整句也只写「于是借了渔夫的船」。', correct: '把「而渡」补译出来，句子从借船的手段落到渡溪的动作。' }
    ],
    pitfallAnalysis: [
      { title: '为什么看词形容易选错义项', body: '同一个字可承担多种用法。现代常用义往往最先浮现，却未必能解释宾语和事件顺序。先列个候选义，再用句中事实核验。' },
      { title: '为什么词义对也可能丢翻译分', body: '释词和翻译是两步。认出「假」以后，把句子剩下的谓语、对象和连接关系逐一对照，译文才能复原原句发生的事。' }
    ],
    pitfallMnemonic: '字义看搭配，理由找原句，翻译补齐动作。'
  }
};

export const seniorGeographyGuide = {
  kbId: 'hub_senior_geo_012',
  stage: 'senior',
  subjectKey: 'geo',
  title: '自然过程08：新月形沙丘朝哪边移动',
  edition: '人教版普通高中地理',
  volume: '必修第一册',
  unit: '第四章 地貌',
  section: '第一节 常见地貌类型 · 风沙地貌',
  bookId: 'senior_geo_required_1',
  sectionId: 'senior_geo_c7',
  nodeId: 'senior_geo_c7_i3',
  sourceUrl: 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/e2c5fb9c-9a73-4f1a-8fb5-10b1299c7f5c.pkg/pdf.pdf#page=78',
  verifiedPage: 73,
  svgDiagram: geographyDiagram,
  studyGuide: {
    foundation: {
      principle: '在单一主导风作用下，典型新月形沙丘的迎风坡较缓，背风坡较陡。风把沙粒沿缓坡搬到沙脊，越过沙脊后，沙粒在背风侧沉积并向下滑落，沙丘因而向下风方向移动。',
      keywords: ['迎风坡', '背风坡', '下风方向'],
      referenceNote: '教材印刷第73页说明典型新月形沙丘的坡形。本卡的坡长、高差和剖面均为原创示例。',
      rules: [
        { title: '用高差和水平距离判断坡形', body: '当两坡高差相同，水平距离长的一侧更缓。一般先核对两侧高差，再按高差与水平距离的关系比较坡度。' },
        { title: '从风吹来的方向命名', body: '迎风坡朝向来风的一侧。风从西向东吹称为西风，沙丘向下风方向移动，迁移方向与风向名称指的来向不同。' },
        { title: '注明判读成立的条件', body: '这里针对发育较充分、长期主导风明显的典型新月形沙丘。若为其他类型的堆积体，或多方向风频繁交替，应补充风向记录等证据。' }
      ]
    },
    methods: {
      explanation: '先在剖面上标出两侧方位，比较坡脚到沙脊的高差和水平距离。典型新月形沙丘中，风从缓坡一侧吹来，搬运沙粒上坡并越过沙脊。背风侧的遮蔽和颗粒滑落使沙粒在陡坡侧堆积，沙丘整体向该侧迁移。',
      diagramAlt: '东西向剖面示意，西侧坡高六米、水平距离四十八米，东侧同高而水平距离十二米。西侧为迎风缓坡，东侧为背风陡坡，箭头从西向东。',
      conditions: '选取沿主导风方向的地形剖面，并给出能判定迎背风关系的新月形沙丘类型。',
      mnemonic: '先比相对坡度，再判风的来向，堆积侧就是净迁移方向。',
      answerTemplate: '根据……剖面数据，……坡较缓，为迎风坡，因此主导风从……吹向……。沙粒由迎风坡搬运越过沙脊，在背风坡堆积，沙丘向……迁移。',
      applicationSteps: [
        { title: '比坡形', body: '标出坡脚、沙脊与方位，用高差和水平距离比较两坡。' },
        { title: '判风向', body: '缓坡为典型迎风坡，由地理方位确定来风名称。' },
        { title: '连过程', body: '写清沙粒上坡、越脊、落到背风侧，再说明净迁移方向。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '某干旱地区一座由单一主导风形成的新月形沙丘，东西向剖面的西、东两坡脚等高，沙脊高出两坡脚6米。从西坡脚和东坡脚量到沙脊的水平距离分别是48米和12米。判断当地主导风的来向，并解释沙丘长期净迁移的方向。',
      steps: [
        { title: '据数据比较坡度', body: '两侧高差同为6米。西坡水平距离48米，比东坡的12米长，所以西坡缓、东坡陡。', comment: '两侧高差相同时，可以直接比水平距离。题目给的是水平距离，须与坡面长度区分。' },
        { title: '说清风的来向', body: '典型新月形沙丘的缓坡迎风，因此西坡迎风、东坡背风。主导风从西向东吹，按来向命名为西风。', comment: '风向按来向命名。从西向东是西风，和沙丘朝东移动是两种表述。' },
        { title: '补上搬运与沉积的过程', body: '风把沙粒从西侧缓坡搬到沙脊，沙粒越过后在东侧背风坡堆积、滑落。长期如此，沙丘向东净迁移。', comment: '迁移方向要有机制支撑。写出沙粒怎样由迎风一侧转到背风一侧。' }
      ],
      answer: '主导风为西风，从西向东。西侧迎风坡较缓，沙粒被风搬运上坡并越过沙脊，在东侧背风陡坡堆积和滑落，所以长期净迁移方向为东。',
      scoring: '本题共5分。判准两坡陡缓1分，判准主导风1分，迎风侧搬运和背风侧堆积各1分，净迁移朝东1分。'
    },
    pitfalls: [
      { trap: '东侧坡陡，说明东侧长期迎着强风。', correct: '典型新月形沙丘在缓坡上发生迎风搬运，陡坡出现在沙粒沉积滑落的背风侧。' },
      { trap: '写「风吹向东，所以当地为东风」。', correct: '风以吹来的方位命名。这里风自西来，沙丘向东移。' },
      { trap: '所有形态不对称的沙丘都能仅凭剖面判风。', correct: '先核对沙丘类型、观察方向及主导风条件。缺少条件时再用现场风向或多期地貌证据判断。' }
    ],
    pitfallAnalysis: [
      { title: '为何把缓陡和迎背风硬记容易出错', body: '剖面左右的位置可随画法变化。先由高差与水平距离判断坡度，再判断是哪一侧迎风，不能记成画面固定左或右。' },
      { title: '为何迁移不是整座沙丘一次被吹走', body: '迁移由细小过程累积。沙粒不断由迎风侧输送到背风侧，迎风一侧的沙粒被搬走，背风一侧不断得到补充，整体外形才逐步向下风移。' }
    ],
    pitfallMnemonic: '缓坡来风，越脊落沙，沙丘向下风走。'
  }
};

export const seniorPoliticsGuide = {
  kbId: 'textbook_senior_politics_community_participation',
  stage: 'senior',
  subjectKey: 'politics',
  title: '从社区公共事务辨析协商、决策与监督',
  edition: '统编版高中思想政治（人民教育出版社）',
  volume: '必修3《政治与法治》',
  unit: '第二单元 人民当家作主',
  section: '第六课 我国的基本政治制度 · 基层群众自治制度',
  bookId: 'kbbook_senior_politics_tong_required_3',
  sectionId: 'kbsection_senior_politics_tong_required_3_2_603',
  nodeId: '',
  sourceUrl: 'https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/A06/202506/W020250625697282575780.pdf#page=489',
  svgDiagram: politicsDiagram,
  studyGuide: {
    foundation: {
      principle: '基层群众自治让居民、村民在基层公共事务中依法参与。遇到材料题，按事实区分民主协商、民主决策与民主监督，分别看有没有听取意见、依程序形成决定、核对并反馈执行情况。',
      keywords: ['基层群众自治', '民主协商', '民主决策', '民主监督'],
      referenceNote: '教材定位依据教育部公开课程名录。社区案例和采分说明均为原创课堂练习。',
      rules: [
        { title: '认清组织和参与主体', body: '城镇居民委员会是基层群众性自治组织。居民依法参与地方公共事务，居委会可组织并协助实施。答题时把居委会的自治组织身份与街道办事处的行政机关身份区分开。' },
        { title: '按参与动作辨析三种环节', body: '讨论方案、听取不同意见对应民主协商。居民依法依程序对共同事务形成决定，对应民主决策。公开执行信息、居民核对和反映问题，对应民主监督。' },
        { title: '从事实解释参与的意义', body: '把每个环节和它解决的具体问题相连。协商让需求得到表达，决策使选择有程序，监督有助于发现问题并促成回应。' }
      ]
    },
    methods: {
      explanation: '按时间标注材料中是谁做了什么。意见仍在形成时，检查是否有协商。确定正式安排时，核对决定的主体与程序。方案执行后，再找居民是否能查询、反馈并得到回应。最后把这些事实连到居民有序参与社区治理的意义。',
      diagramAlt: '同一社区公共事务依次经历民主协商、民主决策和民主监督。居民讨论分歧，依法由居民会议作决定，执行信息再公布让居民监督。',
      mnemonic: '听意见叫协商，定方案看程序，查落实才到监督。',
      answerTemplate: '材料中……主体实施了……动作，体现民主……。这个环节让居民能够……，有助于依法有序参与基层公共事务。',
      applicationSteps: [
        { title: '标明行为主体', body: '分清居民、居民会议与居委会在材料中的不同作用。' },
        { title: '圈出参与动作', body: '把征询、决定和反馈一一落在具体句子上。' },
        { title: '说明制度意义', body: '写出这些参与怎样影响方案形成与落实。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '某社区拟调整公共阅读室开放时段。居委会先召集老人、家长和学生代表讨论，记录分歧并汇总两个备选方案。社区按规定召开居民会议，讨论后决定试行延长周末开放时间。试行后，居委会公布值班和开放记录，居民提交意见，工作人员对未按时开门的反馈作出回应。指出三段材料分别体现哪种民主参与方式，并说明这些环节对基层治理的作用。',
      steps: [
        { title: '识别意见如何进入方案', body: '公开讨论时段并记录分歧，使不同居民的需求进入备选方案。这一段体现民主协商。', comment: '用讨论和汇总说明协商的证据。材料尚处在形成备选方案的阶段。' },
        { title: '找出最终方案由谁决定', body: '居民会议按规定讨论并决定试行安排，使讨论成果成为共同遵循的方案，体现民主决策。', comment: '把居委会的召集与居民会议的决定分开。决策要明确形成结论的主体。' },
        { title: '用公开和反馈解释监督', body: '公布记录使居民能核对实际执行情况，提交意见并获得回应，体现民主监督。三种环节让居民在基层公共事务中依法有序表达意愿、参与决定和监督执行。', comment: '既写公开，也写群众能核对和反馈。再从同一事项说明制度怎样发挥作用。' }
      ],
      answer: '讨论和汇总意见体现民主协商，居民会议按规定决定安排体现民主决策，公开执行情况、居民反馈并获回应体现民主监督。这些环节使社区方案兼顾需求、遵循程序，居民还能监督执行并推动解决问题。',
      scoring: '本题共8分。三种方式各1分、对应材料依据各1分，共6分。说明居民有序参与并联系治理作用2分。'
    },
    pitfalls: [
      { trap: '看到居委会召集讨论，就写居委会代表政府作决定。', correct: '分辨组织者和决定者。居委会组织听取意见，材料里的决定由居民会议按规定作出。' },
      { trap: '有讨论就是完成民主决策。', correct: '讨论使意见充分交换。还需看有没有明确主体按程序形成决定。' },
      { trap: '把公布时间表作为监督全部依据。', correct: '公开提供信息。论证民主监督时，再结合居民能核对执行、提出意见及问题得到回应等事实。' }
    ],
    pitfallAnalysis: [
      { title: '为什么同一个会场会出现不同环节', body: '会场和人员可以相同，正在做的事情不同。开放交流是在协商，依法形成选择才进入决策。按动作判断比按场所贴标签更准确。' },
      { title: '为什么意义题不能只写一个术语', body: '术语概括参与方式，意义要解释它改善了什么。用需求被听见、方案依程序确定、执行偏差能纠正等结果补出机制。' }
    ],
    pitfallMnemonic: '先看谁参与，再按动作分类，让制度意义回到材料。'
  }
};
