import { publisherHistoryPrintedPages, publisherHistoryToc } from './textbook-history-toc.mjs';

const volume = 'senior_hist_tong19_required_b';
const bookId = 'kbbook_' + volume;
const chapterId = 'kbchapter_' + volume + '_5';
const [, , chapterTitle, contents, listedLessons] = publisherHistoryToc.find(([key, order]) => key === volume && order === 5);
const edition = '统编版普通高中教材';
const bookTitle = '必修 中外历史纲要（下）';

const diagram = (title,body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 212" role="img">
<title>${title}</title><rect x="2" y="2" width="656" height="208" rx="14" fill="#f1f7fb"/>
<g font-family="sans-serif" text-anchor="middle" fill="#203b59">${body}</g></svg>`;

const industryModel = diagram('工业革命的两条时间带',`
<rect x="44" y="58" width="291" height="42" rx="8" fill="#d3ebdd"/><rect x="321" y="120" width="294" height="42" rx="8" fill="#dce8fe"/>
<path d="M312 81h48m-10-6l10 6-10 6M592 142h35m-10-6l10 6-10 6" fill="none" stroke="#375b81" stroke-width="2"/>
<text x="330" y="35" font-size="21">先辨主导线索，再判断属于哪一轮变化</text>
<text x="186" y="85" font-size="18">第一轮：机器、蒸汽、工厂</text>
<text x="467" y="147" font-size="18">第二轮：电力、内燃机、新工业</text>
<text x="330" y="193" font-size="16">两条时间带允许旧动力和新动力并存</text>`);

const conditionsDiagram = diagram('条件怎样推动英国以机器扩大生产',`
<rect x="29" y="53" width="183" height="54" rx="8" fill="#d6edf3"/><rect x="448" y="53" width="183" height="54" rx="8" fill="#e1eddb"/>
<rect x="231" y="133" width="198" height="44" rx="8" fill="#eee7d6"/>
<text x="120" y="85" font-size="19">订单扩张：需要多生产</text><text x="539" y="85" font-size="19">设备能源：能够多生产</text>
<path d="M121 112L232 151m-14-12l14 12-18 2M539 112L427 151m15-13l-15 13 19 2" fill="none" stroke="#466f83" stroke-width="2"/>
<text x="330" y="161" font-size="20">机器生产与劳动集中</text>`);

const effectsDiagram = diagram('用两条证据判断工业城市的变化',`
<path d="M65 153V44M65 153H602" stroke="#4a6586" stroke-width="2" fill="none"/>
<rect x="113" y="107" width="86" height="46" fill="#cddff3"/><rect x="218" y="69" width="86" height="84" fill="#3976a0"/>
<rect x="380" y="93" width="86" height="60" fill="#cddff3"/><rect x="485" y="57" width="86" height="96" fill="#3976a0"/>
<text x="330" y="34" font-size="20">示意：同时核对务工人口和配套设施</text>
<text x="207" y="181" font-size="18">迁入务工增加</text><text x="475" y="181" font-size="18">住房与交通扩张</text>
<text x="330" y="203" font-size="15">浅色为前期，深色为后期，此图不代表历史统计值</text>`);

const theoryDiagram = diagram('马克思主义从时代问题走向传播与实践',`
<rect x="28" y="70" width="185" height="69" rx="10" fill="#d9e8f7"/>
<rect x="239" y="70" width="182" height="69" rx="10" fill="#e4edd9"/>
<rect x="447" y="70" width="185" height="69" rx="10" fill="#f2e5d7"/>
<text x="330" y="33" font-size="20">同一时序中的问题、理论和实践</text>
<text x="120" y="100" font-size="19">工人处境和行动</text><text x="120" y="124" font-size="15">工业化背景</text>
<text x="330" y="100" font-size="19">论著形成与传播</text><text x="330" y="124" font-size="15">理论表达</text>
<text x="540" y="100" font-size="19">国际联合与探索</text><text x="540" y="124" font-size="15">实际行动</text>
<path d="M213 103h24m-8-4l8 4-8 4M421 103h24m-8-4l8 4-8 4" fill="none" stroke="#4d708b" stroke-width="2"/>
<text x="330" y="181" font-size="17">先后关系只给顺序，因果关系仍需证据</text>`);

const workerDiagram = diagram('工人运动材料中可以分读的两类诉求',`
<path d="M330 63V100M330 100H164v34M330 100H496v34" fill="none" stroke="#4a708c" stroke-width="2"/>
<text x="330" y="46" font-size="22">工人有组织地表达要求</text>
<rect x="51" y="132" width="226" height="43" rx="9" fill="#d8ece6"/><rect x="384" y="132" width="225" height="43" rx="9" fill="#dfe7f8"/>
<text x="164" y="158" font-size="18">工时与工资：经济诉求</text><text x="496" y="158" font-size="18">投票与代表：政治诉求</text>
<text x="330" y="200" font-size="16">同一运动可能涉及两类要求</text>`);

const timeDiagram = diagram('用四个年份辨认理论、组织与实践',`
<path d="M40 104H620m-14-6l14 6-14 6" fill="none" stroke="#4a6586" stroke-width="2"/>
<g fill="#277768"><circle cx="109" cy="104" r="7"/><circle cx="259" cy="104" r="7"/><circle cx="410" cy="104" r="7"/><circle cx="550" cy="104" r="7"/></g>
<text x="330" y="36" font-size="20">材料里的关键词要和事件性质一起核对</text>
<text x="109" y="87" font-size="20">1848</text><text x="259" y="87" font-size="20">1864</text><text x="410" y="87" font-size="20">1867</text><text x="550" y="87" font-size="20">1871</text>
<text x="109" y="143" font-size="17">《共产党宣言》</text><text x="259" y="143" font-size="17">第一国际</text><text x="410" y="143" font-size="17">《资本论》第一卷</text><text x="550" y="143" font-size="17">巴黎公社</text>
<text x="330" y="185" font-size="15">为比较事件顺序，标注间距不代表实际年数</text>`);

const communeDiagram = diagram('用机构措施与环境证据评价巴黎公社',`
<rect x="22" y="56" width="299" height="89" rx="11" fill="#ddece3"/><rect x="338" y="56" width="300" height="89" rx="11" fill="#f0e7d9"/>
<text x="171" y="86" font-size="21">政权内部</text><text x="171" y="118" font-size="17">选举、责任、罢免</text>
<text x="488" y="86" font-size="21">历史环境</text><text x="488" y="118" font-size="17">战争和国内外压力</text>
<text x="330" y="183" font-size="19">措施显示制度方向，环境解释实践局限</text>`);

const industryConditions = {
  id:'industrial_conditions_chain',title:'按投入与需求解释工业革命条件',
  triggers:['首先在英国','市场扩大而工场供应不足','要求说明某项条件如何起作用'],
  method:[
    {title:'分清需求和供给',body:'把订单或海外销路归为需求，把劳动力、资本、原料、技术和能源归为供给。'},
    {title:'给每项材料补出作用',body:'写清订单增长如何使扩产迫切，说明能源、工具或劳动者怎样支持扩产。'},
    {title:'说明几项因素合在一起的结果',body:'指出压力和可行性相遇时，机器改良和规模化生产更可能被投入使用。'}
  ],
  conclusion:'市场需求说明改进动力，生产资源与制度环境说明改进为何可行。列举条件后还需答出机制。',
  svgDiagram:conditionsDiagram,diagramAlt:'左框订单扩张、右框供给条件，两支箭头共同指向机器生产与劳动集中。',
  authoredPractice:[{
    id:'cloth_orders_and_investment',title:'布匹订单为何催生设备投资',origin:'authored',
    stem:'教学材料。18世纪后半叶英国一地的布商连续收到更大批量的订单，交货速度已跟不上需求。附近有能修理木机和金属零件的工匠，商人也能提前获得资金。依据材料说明厂主考虑投入新设备的两个原因。',
    answer:'大批量订单和交货压力促使提高效率。当地工匠具备设备制作维修能力，商人能筹资，使购置和使用设备可行。',
    steps:[
      {title:'找出压力的证据',body:'订单增多且难以按时交货，说明现有生产效率不足。',comment:'用材料中的需求变化解释为什么要改。'},
      {title:'找出可能的投入条件',body:'工匠可以维护设备，资金可以支付购置费用，两者降低了改变生产方式的障碍。'}
    ],
    scoring:'需求及其作用为一项，技术或资金及其作用为一项。'
  }]
};

const industryStages = {
  id:'industrial_waves_distinguish',title:'用主导技术线索区分两轮工业革命',
  triggers:['蒸汽动力与电力并列','给出不同年代的发明','要求比较动力或产业变化'],
  method:[
    {title:'圈出动力与应用场景',body:'从材料提取蒸汽运输、电力设备、内燃机或通信技术等成组线索。'},
    {title:'在同一维度比较',body:'两组都谈动力时就写动力变化，两组都谈交通时就写使用了什么交通工具。'},
    {title:'检查时间表述',body:'新技术扩大应用并不意味着旧技术立即消失，具体判断要以题目的时间和地区为条件。'}
  ],
  conclusion:'第一次工业革命体现出机器生产和蒸汽动力的广泛作用，第二次工业革命中电力和内燃机等带来新选择。',
  svgDiagram:industryModel,diagramAlt:'两条时间带显示两轮工业革命的主导技术，不把新动力出现理解为旧动力立即退出。',
  authoredPractice:[{
    id:'port_timeline_comparison',title:'从两段港口技术记录判别阶段',origin:'authored',
    stem:'教学材料。记录甲提到1830年代港口一条铁路通过蒸汽机车运送煤炭。记录乙提到1900年前后码头启用电灯，并出现由内燃机驱动的车辆。两段记录分别更能说明哪一轮工业革命的技术应用？它们呈现怎样的变化？',
    answer:'甲更能说明第一次工业革命中蒸汽动力进入交通。乙更能说明第二次工业革命中电力和内燃机得到应用。动力来源和应用场景趋于多样。',
    steps:[
      {title:'依据组合线索定位甲',body:'蒸汽机车与早期铁路共同支持第一次工业革命的技术应用。'},
      {title:'依据组合线索定位乙',body:'电灯与内燃机同时出现，体现第二次工业革命在照明和交通中的发展。'},
      {title:'写同维度比较',body:'由突出蒸汽动力转向多类动力和能源的使用。不能据此断言码头不再使用蒸汽。'}
    ],
    scoring:'两段定位分别计入，完整比较能源或动力的使用另计。'
  }]
};

const industryEffects = {
  id:'industrial_urban_evidence',title:'用人口与设施证据解释工业城市变化',
  triggers:['农村人口迁入','工业城镇扩大','材料既有新设施又有公共问题'],
  method:[
    {title:'提取不同性质的证据',body:'把迁入登记、雇工人数和住房、交通等基础设施区分开。'},
    {title:'按用工机制连接两类证据',body:'工厂集中带来工作岗位，吸引外来人口聚居，进一步增加住房和交通需求。'},
    {title:'在结果中写出限制',body:'若材料同时提到污染、拥挤或卫生问题，可作为城市增长中的矛盾加以说明。'}
  ],
  conclusion:'工业增长可以带动就业与城市扩张。评价社会影响时，应同时看成就、风险以及证据能说明的范围。',
  svgDiagram:effectsDiagram,diagramAlt:'两组对比示意分别表示迁入务工和住房交通扩张，并非实际统计。',
  authoredPractice:[{
    id:'mill_town_two_records',title:'用两类记录说明城市增长',origin:'authored',
    stem:'教学材料。一个工业镇的厂工名册记有不少来自乡村的新增工人。市政会议记录开设通往工厂的公共马车线路，同时讨论居民饮水不洁问题。用这些线索说明工厂发展如何变化当地生活，并指出材料不足以说明的一点。',
    answer:'工厂用工吸引乡村人口迁入，市政增设线路以满足交通需求。饮水问题提示服务跟不上人口和生产增长。资料不足以证明所有工业镇都经历同样变化。',
    steps:[
      {title:'用名册建立就业与迁入联系',body:'来自乡村的新增工人显示工厂为外来者提供了工作机会。'},
      {title:'据市政记录说明两种结果',body:'公共线路反映通勤需求和服务扩展，饮水讨论反映公共卫生的压力。'},
      {title:'限定结论',body:'两份记录来自一个镇，不能外推到所有地区。'}
    ],
    scoring:'劳动力流动、生活服务和公共压力分别列证据，限制结论另计。'
  }]
};

const industry = {
  id:'industry_conditions_process_impact',title:'工业革命的条件、进程与影响',svgDiagram:industryModel,
  studyGuide:{
    foundation:{
      principle:'工业革命是从手工生产转向机器大生产的一系列变化。判断它怎样发生，需要把市场需求与技术、劳动力和资本等条件结合，观察工厂和社会结构的改变。',
      keywords:['机器大生产','市场需求','劳动力','城市化','世界市场'],
      rules:[
        {title:'英国首先发生有多重条件',body:'政局相对稳定、农业发展、工场手工业基础以及国内外市场扩大共同创造了条件。殖民扩张为英国积累资本并扩大原料供应地和销售市场。'},
        {title:'先有纺织机器应用，蒸汽推动扩展',body:'18世纪60年代以珍妮纺纱机为代表的机器开始用于纺织生产。瓦特改良的蒸汽机推广后，工厂减弱对水力地点的依赖，铁路和轮船也得到发展。到19世纪中期，英国率先基本完成工业革命，变革也已向欧美其他地区扩展。'},
        {title:'第二次工业革命有新的技术与组织变化',body:'19世纪中后期至20世纪初，电力、内燃机、化学等技术迅速发展，多个主要工业国家参与。企业规模扩大，一些行业出现垄断组织。'},
        {title:'社会与世界联系同时改变',body:'就业结构改变、城市化加速，工业资产阶级和工业无产阶级力量壮大。生产和运输能力增强也促进世界市场发展，殖民扩张和社会环境问题需要一并考察。'}
      ]
    },
    methods:{
      explanation:'阅读“首先发生”的材料时先分条件，阅读动力技术材料时定位阶段，阅读社会结果时用因果链连接证据。如果材料只有工厂数量，不能直接证明城市所有人口增长都来自工厂。把题目关心的层次和每条可见证据配上。',
      diagramAlt:'用两条时间带比较机器和蒸汽与电力、内燃机、新工业，提示技术可以并存。',
      mnemonic:'条件辨推力，过程抓动力，影响用证据连链。',
      answerTemplate:'就发生条件，用“材料……表明……，因而有利于……”说明作用。就进程，写出时间或技术线索及典型应用。就影响，按生产、社会、世界联系分层，写出材料可以支持的改变。'
    },
    example:{
      origin:'authored',
      stem:'教学材料。某纺纱业研究记录提到，18世纪中后期订单增加，熟练工匠不断改进设备。19世纪上半叶，一些机器工厂改用蒸汽动力，新增用工来自附近农村，地方记录也出现住房紧张的记载。依据材料区分工业革命的两项条件和两项影响，并解释其中一个影响的成因。',
      answer:'条件为市场需求扩大和工匠技术积累。影响为动力和生产方式改变、乡村劳动力迁入并使城镇住房需求提高。新工厂集中增加用工岗位，由此吸引劳动者迁入聚居。',
      scoring:'两条条件和两条影响分别提取，另核对影响的机制和材料对应性。',
      steps:[
        {title:'辨别发生以前已具备的条件',body:'订单增加对应市场需求，工匠改进设备对应技术积累。',comment:'这两项说明改变生产为什么有需求、有基础。'},
        {title:'辨别生产扩大后的变化',body:'采用蒸汽动力改变生产，新增乡村工人和住房紧张提示城市人口与居住条件的变化。',comment:'把技术变化和社会变化分别作答，避免重复列举设备。'},
        {title:'连接岗位、迁入和住房需求',body:'工厂集中创造用工机会，引来外地劳动者，人口在工业镇集中，住房需求增大。',comment:'机制要有中间环节，不能只说“工业革命促进发展”。'}
      ]
    },
    pitfalls:[
      {trap:'英国有蒸汽机，所以之前不用核对市场与劳动力条件。',correct:'蒸汽推广是进程的一部分，背景分析还需说明投资动力和生产条件。'},
      {trap:'有蒸汽机应用就能证明第二次工业革命已开始。',correct:'蒸汽是第一次工业革命的重要线索，并可在后期继续使用。分期要看成组线索。'},
      {trap:'城市增长说明所有劳动者的生活环境都改善了。',correct:'岗位和设施发展可以与住房紧张、污染或劳动条件问题同时出现。'}
    ],
    pitfallAnalysis:[
      {title:'把条件和影响写反',body:'先看年代，再判断材料说的是在生产变革前已经存在，还是在工厂发展后出现。'},
      {title:'只列标签不解释过程',body:'“城市化”是概括，评分还需要说明工厂岗位如何吸引人口，以及人口集中带来何种设施需求。'}
    ],
    pitfallMnemonic:'先分前后，再讲机制，正反影响都找材料。'
  }
};

const workerModel = {
  id:'worker_demands_from_material',title:'辨认早期工人运动的诉求与组织程度',
  triggers:['工人请愿或集体行动','材料并列工作条件和选举','要求由证据推断运动性质'],
  method:[
    {title:'找行动主体和要求',body:'从材料圈出劳动者、组织以及所要求的工资、工时、代表资格或投票权等。'},
    {title:'按经济与政治诉求归纳',body:'工时和工资直接指向劳动条件，投票和代表资格反映对政治参与的要求。'},
    {title:'谨慎判断组织程度',body:'共同请愿或罢工表明一定组织行动，仍不可由一则材料断定运动完全统一或已有成熟理论指导。'}
  ],
  conclusion:'早期工人运动显示劳动者逐步有组织地争取权益，为后来的理论和运动发展提供社会实践背景。',
  svgDiagram:workerDiagram,diagramAlt:'有组织表达要求分为经济诉求与政治诉求两条分支。',
  authoredPractice:[{
    id:'two_workers_petitions',title:'比较两种工人诉求',origin:'authored',
    stem:'教学情境。19世纪上半叶欧洲两个工人团体的行动一是联名要求缩短劳动时间，二是公开请愿争取工人的投票权。归纳两种行动的不同诉求和共同点，并说明它们能否证明工人已经拥有统一的成熟理论。',
    answer:'第一项是经济或劳动条件诉求，第二项是政治参与诉求。两者都是工人有组织地表达利益要求，材料不能证明有统一的成熟理论。',
    steps:[
      {title:'从措辞归类',body:'工时关系劳动条件，投票权关系政治参与。'},
      {title:'比较共同的行动方式',body:'联名和请愿是集体行动的证据。材料只呈现诉求和方式，没有说明理论认同。'}
    ],
    scoring:'分别归纳两种诉求，写出共同特征及证据限制。'
  }]
};

const theoryTime = {
  id:'theory_event_timeline',title:'用时序区分理论标志、组织与政权实践',
  triggers:['标志诞生','把人物论著和历史事件连线','要求比较国际组织与地方政权'],
  method:[
    {title:'识别事件性质',body:'先判断材料说的是理论文本、国际组织还是政权实践。'},
    {title:'把名称和已知年份配对',body:'1848年《共产党宣言》发表，1864年第一国际成立，1867年《资本论》第一卷出版，1871年巴黎公社建立。'},
    {title:'先写顺序再说明联系',body:'理论为运动提供思想依据，组织促进交流和团结，实践需要具体历史条件。不得将时间先后写成直接命令。'}
  ],
  conclusion:'1848年《共产党宣言》发表是马克思主义诞生的标志，与后来的理论深化、国际组织和政权实践不同。',
  svgDiagram:timeDiagram,diagramAlt:'1848、1864、1867、1871四个时间点分别对应《共产党宣言》、第一国际、《资本论》第一卷、巴黎公社。',
  authoredPractice:[{
    id:'history_exhibition_label_pairing',title:'给四张展签匹配性质',origin:'authored',
    stem:'某教学展览把事件标成“工人国际组织”“理论的诞生标志”“工人政权尝试”“政治经济学著作第一卷”。将四项按发生先后排列，各写对应事件。',
    answer:'1848年《共产党宣言》发表，1864年第一国际成立，1867年《资本论》第一卷出版，1871年巴黎公社建立。',
    steps:[
      {title:'识别两个理论条目',body:'诞生标志是《共产党宣言》，政治经济学著作第一卷是《资本论》第一卷。'},
      {title:'区别组织和政权',body:'第一国际是国际工人组织，巴黎公社是政权尝试。'},
      {title:'按年份排出序列',body:'分别写成 1848、1864、1867、1871，核对著作出版和组织成立的前后。'}
    ],
    scoring:'事件与性质对应正确，并用年份或正确顺序说明。'
  }]
};

const communeModel = {
  id:'commune_measures_and_limits',title:'用具体制度与历史环境评价巴黎公社',
  triggers:['普选、监督或罢免','说明巴黎公社政权特点','分析历史地位与失败局限'],
  method:[
    {title:'先说材料中明确的制度措施',body:'查找委员或公职人员如何产生、对谁负责、是否可以罢免等。'},
    {title:'从制度说明特点',body:'选举与责任约束体现劳动者参与和监督的政权探索。组织之间的支持不能简单写成指挥关系。'},
    {title:'评估时结合历史环境',body:'纳入普法战争失败、当时法国的国内外压力和公社存续时间，区分历史意义和实际成效。'}
  ],
  conclusion:'评价巴黎公社以政权制度和实际条件为依据，可以肯定政权尝试的意义，同时看到其短期性与局限。',
  svgDiagram:communeDiagram,diagramAlt:'左侧为公社内部选举监督的制度材料，右侧为战争和政治压力等历史环境。',
  authoredPractice:[{
    id:'commune_election_evidence',title:'用制度细节说明公社特点',origin:'authored',
    stem:'教学情境。某研究卡片记录巴黎公社委员由选举产生并接受监督，另记录公社在战争及国内对抗压力下存续不长。依据两项信息，分别解释公社的一个制度特点和一个实践局限。',
    answer:'选举产生委员并接受监督体现了由选民参与和约束公职的政权探索。严峻压力和存续不长限制了制度实践的持续与扩大。',
    steps:[
      {title:'把特点从制度事实推出',body:'选举提供参与方式，监督意味着公职需要对公众负责。'},
      {title:'结合环境说明限度',body:'战争和国内对抗压力使实践环境不稳定，存续时间有限。',comment:'制度探索的意义并不等同于长期实现其全部目标。'}
    ],
    scoring:'能够分别结合制度和历史环境作出解释，且不过度外推。'
  }]
};

const marx = {
  id:'marx_theory_and_international_workers',title:'马克思主义形成、传播与工人运动实践',svgDiagram:theoryDiagram,
  studyGuide:{
    foundation:{
      principle:'工业化后工人阶级的处境与有组织行动提出了新的社会问题。马克思和恩格斯在吸收已有思想成果并关注实践的基础上创立马克思主义，理论又在国际工人运动中传播和发展。',
      keywords:['工人阶级','有组织行动','阶级','国际工人运动','工人政权'],
      rules:[
        {title:'先看工业化产生的社会条件',body:'工业发展壮大了工人阶级，贫困、工时等现实问题推动劳动者相继发动罢工、请愿等有组织行动。法国里昂工人起义、英国宪章运动、德意志西里西亚纺织工人起义，都是19世纪三四十年代的重要例子。'},
        {title:'区分空想社会主义和科学社会主义',body:'空想社会主义者批评资本主义并设想改良社会。马克思与恩格斯批判继承德国古典哲学、英国古典政治经济学和英法空想社会主义等成果，在研究生产关系、阶级和社会发展中形成新的理论。'},
        {title:'用论著分辨诞生和理论深化',body:'1848年《共产党宣言》发表标志马克思主义诞生。1867年《资本论》第一卷出版，深入剖析资本主义经济关系和剩余价值。唯物史观重视生产力和生产关系的联系，也强调人民群众的历史作用。'},
        {title:'组织与政权实践是不同环节',body:'1864年第一国际在伦敦成立，推动各国工人运动联系。1871年巴黎公社进行了工人政权尝试，其制度措施和失败留下重要经验。'}
      ]
    },
    methods:{
      explanation:'把材料先分到“工人处境与行动”“理论形成”“组织联系与政权实践”三个层次。解说时一边给出具体事实，一边说明它属于哪个层次；阅读材料的时间点不等于直接因果。比如工人协会提供跨国联系，不等于巴黎地方行动的每条决定都由协会直接下令。',
      diagramAlt:'示意工人处境与行动、理论形成传播以及国际联合与政权实践三个层次，提示证据界限。',
      mnemonic:'先读行动诉求，再认论著标志，最后分组织与政权。',
      answerTemplate:'背景题写出“材料所示现象或行动”和造成它的社会条件。特征题用组织、参与方式或制度措施归纳。意义或局限题区分理论、组织和实践，并各用材料证据支撑。'
    },
    example:{
      origin:'authored',
      stem:'教学材料。某历史展览设置三组信息牌：十九世纪上半叶英国工人公开要求扩大选举权；1848年马克思和恩格斯发表一份阐述共产主义者主张的纲领；1860年代欧洲各地工人组织通过协会建立联系。分别指出三组信息对应的层次，写出中间和最后一组信息中的历史事件，并解释三者为什么不是同一件事。',
      answer:'第一组属于早期工人争取政治权利的实际行动，第二组是1848年《共产党宣言》发表和马克思主义诞生，第三组是1864年第一国际成立及组织联合。三组分别涉及社会行动、理论纲领、跨国组织。',
      scoring:'三个层次逐项辨识，两个事件及其作用另行说明。',
      steps:[
        {title:'辨明请愿要求',body:'扩大选举权反映工人争取政治权利，属于早期工人运动。',comment:'有集体政治要求不等于已有后来那一套理论。'},
        {title:'用年份和纲领性质对应论著',body:'1848年马克思与恩格斯合作发表《共产党宣言》，标志马克思主义诞生。',comment:'同时核对年份、作者和纲领性质，便可与《资本论》第一卷区分。'},
        {title:'把联系来自组织和传播结合',body:'1864年第一国际为各国工人加强联系提供平台。它是组织形式，不是纲领文本。',comment:'“建立联系”说明有组织的跨国联合，而非理论著作的发表。'}
      ]
    },
    pitfalls:[
      {trap:'三大工人运动都由《共产党宣言》直接指导。',correct:'这些重要早期工人运动出现在19世纪三四十年代，是理论产生的社会实践背景。'},
      {trap:'把《资本论》第一卷出版当成马克思主义诞生的标志。',correct:'诞生标志为1848年的《共产党宣言》，1867年《资本论》第一卷体现理论深化。'},
      {trap:'第一国际成立就等于巴黎公社已经建立。',correct:'第一国际是1864年建立的国际工人组织，巴黎公社是1871年法国的政权实践。'}
    ],
    pitfallAnalysis:[
      {title:'把历史背景当成已成立的指导理论',body:'讨论早期工人运动时先锚定发生年代，再分析行动要求。后来的理论不可随意套到更早的运动身上。'},
      {title:'以共同参与者否定事件区别',body:'不同事件可以共享参与者和关注的问题，识别事件时仍应以名称、时间和性质三项共同确定。'}
    ],
    pitfallMnemonic:'运动找诉求，理论看论著，组织与政权分清。'
  }
};

export const historyIndustrialBook = {id:bookId,stage:'senior',subjectKey:'hist',title:bookTitle,edition,sourceUrl:contents,sortOrder:2};
export const historyIndustrialChapter = {id:chapterId,bookId,title:chapterTitle,sourceUrl:contents,sortOrder:5};
const lessons = [
  {
    topic:industry,models:[industryConditions,industryStages,industryEffects],nodes:[1,2,3,4],
    overview:'沿英国工业革命发生条件、两次工业革命技术进程与社会影响三条线，学习用材料解释原因和评价变化。',
    questionIds:['art_foundation_pack_v1_hist_053','art_hubei_hg_v1_hist_p04_q09','hubei_real_homologous_v1_hist_38']
  },
  {
    topic:marx,models:[workerModel,theoryTime,communeModel],nodes:[5,6,7,8],
    overview:'把早期工人运动、马克思主义诞生与传播、第一国际和巴黎公社放在同一时序中，用不同类型的证据解释联系与区别。',
    questionIds:['qb_hist_mwppw46j_fp_973c0','art_foundation_pack_v1_hist_043','qb_hist_mwpprxb7_fp_6ef6e']
  }
];

export const historyIndustrialLessons = lessons.map(({topic,models,nodes,overview,questionIds},index) => {
  const [sortOrder,title] = listedLessons[index];
  const id = 'kbsection_' + volume + '_5_' + sortOrder;
  const verifiedPage = publisherHistoryPrintedPages[id];
  return {
    id,bookId,chapterId,stage:'senior',subjectKey:'hist',title,sortOrder,sourceUrl:contents,verifiedPage,
    textbookRef:[edition,bookTitle,chapterTitle,title,'印刷第' + verifiedPage + '页'].join(' · '),
    lessonGuide:{overview,topics:[topic],models},
    links:nodes.map((order,index) => ({nodeId:'senior_hist_c16_i'+order,topicId:topic.id,sortOrder:index+1})),
    modelLinks:models.map((model,index) => ({modelId:model.id,questionId:questionIds[index]}))
  };
});
