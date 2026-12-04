const edition = '人教版（2022年版课标修订教材）';
const volume = '九年级上册';
const pageEvidenceUrl = 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.t/zh-CN/1787023121026/transcode/image/5.jpg';
const unit = '第五单元 化学反应的定量关系';
const title = '课题2 化学方程式';

const equationMeaning = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 225" role="img">
<title>把方程式读成粒子份数和质量份数</title>
<rect x="2" y="2" width="676" height="221" rx="15" fill="#eff8fc"/>
<g fill="#163e56" font-family="sans-serif" text-anchor="middle">
  <text x="340" y="36" font-size="20">两种反应物在点燃条件下生成氧化铝</text>
  <text x="210" y="83" font-size="24">4 Al</text><text x="383" y="83" font-size="24">3 O₂</text><text x="564" y="83" font-size="24">2 Al₂O₃</text>
  <text x="299" y="83" font-size="20">＋</text><text x="473" y="83" font-size="22">→</text>
  <text x="77" y="130" font-size="17">粒子份数</text><text x="77" y="180" font-size="17">质量份数</text>
  <text x="210" y="132" font-size="19">4</text><text x="383" y="132" font-size="19">3</text><text x="564" y="132" font-size="19">2</text>
  <text x="210" y="182" font-size="19">4 × 27 = 108</text><text x="383" y="182" font-size="19">3 × 32 = 96</text><text x="564" y="182" font-size="19">2 × 102 = 204</text>
  <path d="M24 105H650M24 153H650" stroke="#a7bfce" stroke-width="1.5"/>
</g></svg>`;

const balancingDiagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 207" role="img">
<title>用最小公倍数配平氧原子</title>
<rect x="2" y="2" width="656" height="203" rx="15" fill="#f0f6ff"/>
<g text-anchor="middle" font-family="sans-serif" fill="#224067">
<text x="330" y="39" font-size="21">以氧原子个数 6 为共同目标</text>
<rect x="48" y="63" width="249" height="69" rx="10" fill="#dbe8fb"/><rect x="362" y="63" width="249" height="69" rx="10" fill="#dceee7"/>
<text x="172" y="105" font-size="22">左边 3 O₂，共 6 个 O</text><text x="487" y="105" font-size="22">右边 2 Al₂O₃，共 6 个 O</text>
<text x="330" y="170" font-size="20">再将左边的 Al 配成 4，分别复查 Al 和 O</text>
</g></svg>`;

const symbolDiagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 215" role="img">
<title>化学方程式中的状态符号判断</title>
<rect x="2" y="2" width="656" height="211" rx="15" fill="#f2f9f4"/>
<g fill="#1d4b44" font-family="sans-serif" text-anchor="middle">
<text x="330" y="43" font-size="21">反应物的状态决定生成物是否标箭头</text>
<rect x="25" y="63" width="291" height="97" rx="10" fill="#dcece7"/><rect x="343" y="63" width="292" height="97" rx="10" fill="#dce9f8"/>
<text x="171" y="100" font-size="19">反应物无气体</text><text x="171" y="131" font-size="18">生成气体标 ↑</text>
<text x="489" y="100" font-size="19">两溶液混合</text><text x="489" y="131" font-size="18">生成难溶固体标 ↓</text>
<text x="330" y="190" font-size="16">可能需要标出反应条件，反应物一侧不标 ↑ 或 ↓</text>
</g></svg>`;

const proportionDiagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 658 219" role="img">
<title>按对应物质写同列的质量比例</title>
<rect x="2" y="2" width="654" height="215" rx="15" fill="#fbf7ea"/>
<g fill="#584325" font-family="sans-serif" text-anchor="middle">
<text x="330" y="33" font-size="21">碳酸钙与二氧化碳的比例同列对应</text>
<text x="226" y="77" font-size="21">CaCO₃</text><text x="486" y="77" font-size="21">CO₂</text>
<text x="226" y="118" font-size="21">100 份</text><text x="486" y="118" font-size="21">44 份</text>
<text x="226" y="163" font-size="22">x g</text><text x="486" y="163" font-size="22">5.50 g</text>
<path d="M108 89H587M108 136H587M354 65V176" stroke="#b5a37e" stroke-width="1.5"/>
<text x="356" y="199" font-size="16">比值对同一方向，100 : 44 = x : 5.50</text>
</g></svg>`;

const balancing = {
  id:'balance_by_atom_count',title:'按元素原子数配平',triggers:['给出了未配平的化学式','要求配出最简整数计量数'],
  method:[
    {title:'先固定物质',body:'按题设写对反应物、生成物的化学式，配平过程不变更任何式内下标。'},
    {title:'选一个容易对应的元素',body:'两边某元素分别以 2、3 个成组时，可先用最小公倍数 6，决定相关系数。'},
    {title:'复查和化简',body:'再配其他元素，逐项重数；如果所有系数有公因数，约成最简整数。'}
  ],
  conclusion:'配平时只调整化学式前的化学计量数。每种元素分别守恒，不能只检查总原子数。',
  svgDiagram:balancingDiagram,diagramAlt:'三份氧气与两份氧化铝都含六个氧原子。随后检验四个铝原子。',
  authoredPractice:[{
    id:'balancing_copper_oxide',title:'从氧原子个数确定系数',origin:'authored',
    stem:'纸面反应式中，铜和氧气在加热条件下生成氧化铜。将 Cu + O₂ → CuO 配平，说明不能把产物改写为 CuO₂ 的原因。',
    answer:'2Cu + O₂ → 2CuO（加热）。CuO₂ 改变了题给产物的组成，不能用它配平。',
    steps:[
      {title:'先平衡氧',body:'左边 1 个 O₂ 提供 2 个氧原子，右边需有 2 个 CuO。'},
      {title:'再核对铜',body:'2CuO 含 2 个铜原子，左边将 Cu 的系数改为 2。左右均含 2 个铜和 2 个氧。'},
      {title:'补全题设条件',body:'在方程式中注明加热。CuO 内的下标不能擅自改变。'}
    ],
    scoring:'配平系数、反应条件、不能改变产物组成分别核对。'
  }]
};

const symbols = {
  id:'conditions_and_symbols',title:'用状态判断反应条件和箭头',triggers:['问 ↑ 或 ↓ 能否省略','文字给出气体、溶液或沉淀状态'],
  method:[
    {title:'在化学式前先认身份',body:'确认哪一侧是反应物、哪一侧是生成物，并分清气体和固体。'},
    {title:'由题情形判箭头',body:'反应物没有气体而生成气体时在生成物后标 ↑；两种溶液反应并生成难溶固体时在生成物后标 ↓。'},
    {title:'单独注明条件',body:'题给点燃、加热、通电等条件时，按方程式书写规范注明，不将条件写成反应物。'}
  ],
  conclusion:'↑、↓ 表示特定反应形成的气体或沉淀。反应条件与生成物状态分两处写，不凭化学式位置猜测。',
  svgDiagram:symbolDiagram,diagramAlt:'左框说明气体符号判断，右框说明两种溶液产生沉淀时的写法。',
  authoredPractice:[{
    id:'precipitation_symbol_position',title:'白色固体该标在哪里',origin:'authored',
    stem:'已知氯化钙溶液与碳酸钠溶液反应，生成白色固体碳酸钙及氯化钠。写出化学方程式，注明应标的状态符号。',
    answer:'CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl。CaCO₃ 是生成的沉淀，符号标在它后面。',
    steps:[
      {title:'按题设落化学式',body:'左边写 CaCl₂ 和 Na₂CO₃，右边写 CaCO₃ 和 NaCl。'},
      {title:'平衡 Na 和 Cl',body:'左边钠和氯各有 2 个，在 NaCl 前加系数 2，复查其他元素数目。'},
      {title:'把箭头写在生成物上',body:'题设为两种溶液反应，难溶固体 CaCO₃ 填写 ↓，溶液中的 NaCl 不标。'}
    ],
    scoring:'反应物及产物化学式、系数 2、CaCO₃ 的沉淀符号分别核对。'
  }]
};

const proportion = {
  id:'equation_mass_ratio',title:'由化学计量数与相对质量求实际质量',triggers:['给一种物质质量，求另一种','题设说明纯净或完全反应'],
  method:[
    {title:'选反应和对应量',body:'写出配平方程式，用已知量和所求量找到分属哪两种物质。'},
    {title:'将两项换成质量份数',body:'分别计算化学计量数乘相对分子质量。单质需要按题设粒子用相对原子质量或相对分子质量。'},
    {title:'列比例并检查单位',body:'把已知量、未知量写在对应化学式下，单位相同后列比例。最后验算合理性。'}
  ],
  conclusion:'化学计量数比是微粒个数比。只有分别乘对应相对质量，才能拿来比实际质量。',
  svgDiagram:proportionDiagram,diagramAlt:'碳酸钙与二氧化碳各列相对质量份数，再分别放入未知质量和已知质量。',
  authoredPractice:[{
    id:'carbonate_reverse_mass',title:'从气体质量倒推反应物质量',origin:'authored',
    stem:'在一道纸面模型题中，纯净的 CaCO₃ 在高温下全部分解生成 CaO 和 CO₂，测得 CO₂ 的质量为 5.50 g。已知 Ca、C、O 的相对原子质量分别为 40、12、16，求参加反应的 CaCO₃ 质量。',
    answer:'参加反应的 CaCO₃ 质量为 12.5 g。',
    steps:[
      {title:'写式并选列',body:'CaCO₃ → CaO + CO₂（高温）。仅列 CaCO₃ 与 CO₂，两者的化学计量数均为 1。'},
      {title:'写质量份数',body:'CaCO₃ 的相对式量为 100，CO₂ 的相对分子质量为 44。设 CaCO₃ 的质量为 x g。'},
      {title:'按同一方向取比',body:'100/44=x/5.50，得 x=12.5。',comment:'5.50 g 是生成的二氧化碳，不是固体质量。'}
    ],
    scoring:'方程式、所选物质和质量份数、比例、数值和单位逐项核对。'
  }]
};

export const chemistryEquationLesson = {
  id:'kbsection_junior_chem_rj24_9a_5_2',chapterId:'kbchapter_junior_chem_rj24_9a_5',bookId:'kbbook_junior_chem_rj24_9a',
  stage:'junior',subjectKey:'chem',title,sourceUrl:pageEvidenceUrl,sortOrder:2,verifiedPage:117,
  textbookRef:[edition,volume,unit,title,'印刷第117页'].join(' · '),
  lessonGuide:{
    overview:'从物质的化学式、微粒数守恒出发，读懂并书写化学方程式，再用方程式所示质量关系进行简单计算。',
    topics:[{
      id:'equation_representation_and_mass',title:'反应的表示、配平与计算',svgDiagram:equationMeaning,
      studyGuide:{
        foundation:{
          principle:'化学方程式说明反应物、生成物以及反应条件。配平方程式时，各元素原子数守恒，化学计量数和相对质量一起决定质量比。',
          keywords:['原子数守恒','化学计量数','质量比','下标'],
          rules:[
            {title:'先说反应发生了什么',body:'反应物写在左侧，生成物写在右侧。反应条件写在连接两边的符号上方或下方。'},
            {title:'配平不改物质',body:'化学式下标表示物质组成。改下标等于改物质，配平只能改化学式前面的系数。'},
            {title:'把份数换成质量',body:'一种物质的质量份数是其系数与相对质量的乘积。题目给的实际质量按这一质量关系换算。'}
          ]
        },
        methods:{
          explanation:'把化学方程式读成一张对应表。上行写化学式及系数，下行写每种物质的相对质量乘它的系数。解题只需保留涉及质量的两列，再在同一列写题给质量或未知量。改变反应规模只改变各项的共同倍数。',
          diagramAlt:'铝和氧气生成氧化铝时，上行系数 4、3、2 换成下行质量份数 108、96、204。',
          formula:'实际质量之比 = 相关化学计量数与各自相对质量乘积之比。',
          mnemonic:'先定化学式，再配系数。相对质量各自乘，已知未知列对齐。',
          answerTemplate:'设所求质量为 x g。写出配平方程式和反应条件，在有关化学式下写化学计量数乘相对质量，再把题给质量与 x 放入相应两列。列比例式求解，最后写上单位。',
          applicationSteps:[
            {title:'从题设锁定化学反应',body:'找反应物、生成物和反应条件，完成配平并检查状态符号。'},
            {title:'指出要求哪两种物质',body:'分别列化学计量数乘相对质量，再在相应化学式下记录实际量。'},
            {title:'写比例并验算',body:'比例两边上下顺序相同。需要时用反应总质量对结果作交叉检查。'}
          ]
        },
        example:{
          origin:'authored',
          stem:'模拟物料核算中，5.40 g 铝在充足氧气中完全反应生成 Al₂O₃。已知 Al、O 的相对原子质量为 27、16。求实际消耗的氧气质量和生成的 Al₂O₃ 质量。',
          answer:'消耗氧气 4.80 g，生成氧化铝 10.20 g。',
          scoring:'正确配平方程式，逐项算出质量份数，比例对应后写出两个质量及其单位。',
          steps:[
            {title:'配平铝与氧的原子数',body:'4Al + 3O₂ → 2Al₂O₃（点燃）。两边均为 4 个 Al 和 6 个 O。',comment:'Al₂O₃ 由题给，原子配平必须保留其组成。'},
            {title:'计算质量份数',body:'Al、O₂、Al₂O₃ 的质量份数依次为 4×27=108、3×32=96、2×102=204。',comment:'O₂ 的相对分子质量为 32，两个氧化铝式量都要计入。'},
            {title:'将 5.40 g 对应到 108 份',body:'氧气质量 5.40×96/108=4.80 g，氧化铝质量 5.40×204/108=10.20 g。',comment:'铝和氧气实际参与反应的质量相加等于产物质量，可快速验算。'}
          ]
        },
        pitfalls:[
          {trap:'把 Al₂O₃ 改成 AlO，使左右更容易配平。',correct:'修改下标改变了题给产物，只能调各物质前的系数。'},
          {trap:'把 4:3:2 直接当成反应中的质量比。',correct:'4:3:2 是微粒数比。质量比为 108:96:204。'},
          {trap:'氧气充足，所以要把加入的氧气全算进产物。',correct:'按配平后的质量比只求实际消耗的氧气。多余氧气没有参与反应。'}
        ],
        pitfallAnalysis:[
          {title:'把分子内原子数和组数混在一起',body:'下标是每个粒子中的原子数，系数是有多少个粒子。先读单个再乘份数，就能分别检查各元素。'},
          {title:'把投料表当成反应消耗表',body:'“充足”保证另一反应物能完全反应，给出的全部投料未必耗尽。只有实际消耗的质量与实际生成量按方程式成比例。'}
        ],
        pitfallMnemonic:'方程式先配好，计算量要对位，余料不计进反应。'
      }
    }],models:[balancing,symbols,proportion]
  },
  links:['junior_chem_c3_i1','junior_chem_c3_i2','junior_chem_c3_i4'].map((nodeId,index) => ({
    nodeId,topicId:'equation_representation_and_mass',sortOrder:index+1
  })),
  modelLinks:[
    {modelId:'balance_by_atom_count',questionId:'art_hubei_jun_v1_chem_p01_q14'},
    {modelId:'conditions_and_symbols',questionId:'art_hubei_jun_v1_chem_p08_q14'},
    {modelId:'equation_mass_ratio',questionId:'art_hubei_jun_v1_chem_p01_q18'}
  ]
};
