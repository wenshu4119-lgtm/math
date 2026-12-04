import { pinholeCardDetails } from '../../knowledge-pinhole-card.mjs';

const optics = pinholeCardDetails({
  kb_id:'art_hubei_jun_v1_stem_complete_v1_phys_k_13',node_id:'junior_phys_c13_i6',subject_key:'phys'
});

export const physicsGuide = {
  kbId:'art_hubei_jun_v1_stem_complete_v1_phys_k_13',stage:'junior',subjectKey:'phys',title:'小孔成像与几何光路',
  edition:'人教版义务教育物理（2024 年修订）',volume:'八年级上册',unit:'第四章 光现象',section:'第1节 光的直线传播',
  sourceUrl:'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240925_1995627.html',verifiedPage:88,
  svgDiagram:optics.svgDiagram,
  studyGuide:{
    ...optics.studyGuide,
    foundation:{...optics.studyGuide.foundation,keywords:['同种均匀','足够小','倒立的实像']},
    methods:{
      ...optics.studyGuide.methods,explanation:optics.studyGuide.methods.explanation || optics.studyGuide.methods.similarity,
      applicationSteps:[
        {title:'标出孔和物屏',body:'标出小孔 O、物体两端 A 和 B，以及与物平行的接收屏。分清物距与像距都从孔量起。'},
        {title:'连物端到孔',body:'把 AO 和 BO 沿传播方向延长到屏上，用交点确定像的上下端。'},
        {title:'用相似比较大小',body:'物像对应边长比等于它们到孔的距离比。由屏能承接实际光线判断实虚。'}
      ]
    }
  }
};

export const juniorMathGuide = {
  kbId:'kb_jcb_jun_math_signed_subtraction',stage:'junior',subjectKey:'math',title:'数轴上解释减去负数',
  edition:'人教版义务教育数学（2012 年版）',volume:'七年级上册',unit:'第一章 有理数',section:'1.3 有理数的加减法',
  sourceUrl:'https://www.pep.com.cn/products/jc/czjks/201602/t20160228_1258405.shtml',
  svgDiagram:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 210" role="img">
  <title>从负四走到正二，再退到负一</title><rect x="2" y="2" width="596" height="206" rx="13" fill="#f1f5ff"/>
  <g fill="#193454" font-size="19" text-anchor="middle">
    <path d="M58 122H554m-15 -8l15 8 -15 8M110 113v18M230 113v18M270 113v18M350 113v18" fill="none" stroke="#476789" stroke-width="2"/>
    <text x="110" y="155">−4</text><text x="230" y="155">−1</text><text x="270" y="155">0</text><text x="350" y="155">2</text>
    <path d="M110 93Q230 9 350 93m-18 -1l18 1 -7 -15" fill="none" stroke="#1d79a3" stroke-width="3"/>
    <text x="230" y="54">减去 −6，向右六格</text>
    <path d="M350 172Q290 205 230 172m15 2l-15 -2 4 12" fill="none" stroke="#9e4b23" stroke-width="3"/>
    <text x="439" y="188">加上 −3，向左三格</text>
  </g></svg>`,
  studyGuide:{
    foundation:{principle:'减去一个有理数等于加上它的相反数。数轴上先确定起点，再用改写后加数的正负决定方向，用绝对值决定格数。',keywords:['相反数','正负','绝对值'],
      rules:[
        {title:'减号改成加号',body:'被减数保持原值。只把减号右边作为整体的减数改成相反数。'},
        {title:'括号里面有符号',body:'减去负数相当于加上相应正数，减去正数相当于加上负数，减去零结果等于起点。'},
        {title:'加法决定走向',body:'加上正数向右走，加上负数向左走。走完读终点坐标，不能把格数直接当成结果。'}
      ]},
    methods:{explanation:'把差 a−b 记作 d，则 d+b=a。设 d=a+(−b)，利用加法结合律有 d+b=a+[(−b)+b]=a+0=a，故 a−b=a+(−b)。这一等式允许把整条加减算式读成连续位移。',
      diagramAlt:'数轴从负四向右六格到正二，然后向左三格到负一。',formula:'a−b=a+(−b)，因为 [a+(−b)]+b=a。',
      mnemonic:'减号改加号，只变减数号。正向右，负向左。',applicationSteps:[
        {title:'辨符号',body:'用括号圈出紧跟减号的整个减数。'},
        {title:'化加法',body:'将减号变加号，右侧减数改为相反数。'},
        {title:'查终点',body:'由起点逐次移动，重新读终点；也可用“差加减数得被减数”回验减法。'}
      ]},
    example:{stem:'一次温度记录中，清晨温度是 −4 ℃。计算校正量时先从 −4 中减去 −6，再加上 −3。求最后的温度，并说明数轴上两次移动的方向。',
      answer:'−4−(−6)+(−3)=−1，最后温度为 −1 ℃，先向右六格，再向左三格。',scoring:'改写减法、说明两次移动方向并写出温度和单位，可分别核对。',
      steps:[
        {title:'改写减负数',body:'−4−(−6)=−4+6。',comment:'−6 是整个减数，改为相反数 +6，起点 −4 保持不变。'},
        {title:'依次移动',body:'从 −4 向右六格到 2，再向左三格到 −1。',comment:'方向由每一步的加数决定。不是从零重复起算。'},
        {title:'带单位作答',body:'结果为 −1 ℃。',comment:'题问温度，数轴坐标之外要有 ℃。'}
      ]},
    pitfalls:[{trap:'−4−(−6)=−4−6',correct:'减去 −6 变成加上 +6。'}, {trap:'移动了三格，所以最后是 −3 ℃',correct:'第二步仍从 2 出发，终点是 −1 ℃。'}],
    pitfallAnalysis:[{title:'负号层级混淆',body:'把运算符减号与减数自身的负号视为同一个符号，容易漏掉“取相反数”。把减数圈在一对括号里再化简。'},
      {title:'把位移当位置',body:'加数描述本次变化，结果描述从起点累计后的终点。画出每一步的起点可分清二者。'}],
    pitfallMnemonic:'先圈减数改相反数，接着从当前点走。'
  }
};

export const seniorMathGuide = {
  kbId:'art_kb_math_c7_i6',stage:'senior',subjectKey:'math',title:'奇偶性先检查定义域',
  edition:'人教 A 版高中数学（2019 年审定）',volume:'必修第一册',unit:'第三章 函数的概念与性质',section:'3.2 函数的基本性质',
  sourceUrl:'https://www.pep.com.cn/xw/zt/xkzt/gsazy/gsabx1/',
  svgDiagram:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 206" role="img"><title>定义域的镜像配对</title>
  <rect x="2" y="2" width="596" height="202" rx="14" fill="#f0f5fc"/>
  <path d="M75 128H535m-13 -6l13 6 -13 6M135 115v26M220 115v26M300 108v40M380 115v26M465 115v26" fill="none" stroke="#315071" stroke-width="2"/>
  <path d="M135 109Q300 8 465 109" fill="none" stroke="#168466" stroke-width="3"/>
  <circle cx="220" cy="128" r="7" fill="#f0f5fc" stroke="#b2533d" stroke-width="2"/>
  <circle cx="380" cy="128" r="7" fill="#f0f5fc" stroke="#b2533d" stroke-width="2"/>
  <g fill="#203b58" font-size="18" text-anchor="middle"><text x="300" y="43">以 0 对称，先核对成对可取</text>
  <text x="135" y="169">−2</text><text x="220" y="169">−1 排除</text><text x="300" y="169">0</text><text x="380" y="169">1 排除</text><text x="465" y="169">2</text></g></svg>`,
  studyGuide:{
    foundation:{principle:'判断函数的奇偶性，先确认定义域关于原点对称。只有 x 与 −x 总能同时取到，才有必要比较 f(−x) 与 f(x)。',keywords:['定义域','关于原点对称','同时取到'],
      rules:[{title:'定义域看成对',body:'定义域每有一个 x，就必须有对应的 −x。题目另给定义域时，要使用指定范围。'},
        {title:'等式对整个定义域成立',body:'若恒有 f(−x)=f(x)，则为偶函数；若恒有 f(−x)=−f(x)，则为奇函数。检验单点无从得到恒等。'},
        {title:'分母零点也要成对',body:'先从定义域中去掉使分母为零的数，再检验剩下的集合关于原点是否对称。'}]},
    methods:{explanation:'对称定义域保证每个输入对 (x,−x) 都有函数值。相等给出图像点 (x,f(x)) 与 (−x,f(x))，关于 y 轴成对。相反给出 (−x,−f(x))，关于原点成对。',
      diagramAlt:'数轴原点两侧的正二和负二成对，正一和负一同时为空点。',formula:'偶函数 f(−x)=f(x)，奇函数 f(−x)=−f(x)，前提是任意 x∈D 均有 −x∈D。',
      mnemonic:'先配定义域，再比较两值。等是偶，反是奇。',applicationSteps:[
        {title:'列定义域',body:'分母非零等条件与题给范围一起核对。'},
        {title:'检查镜像',body:'检查任取 x 在范围内时 −x 是否仍在范围内。'},
        {title:'比较代入式',body:'化简 f(−x)，和 f(x)、−f(x) 分别比较，写明是恒等还是存在反例。'}
      ]},
    example:{stem:'函数 g(x)=x²/(1−x²) 取使式子有意义的最大实数范围。另设 h(x)=g(x)，但 h 的定义域再限制为 x≥0。分别判断 g、h 的奇偶性。',
      answer:'g 为偶函数。h 的定义域不关于原点对称，既非奇函数也非偶函数。',scoring:'定义域、镜像检验、代入等式和两项分类分别核对。',
      steps:[
        {title:'写两个定义域',body:'1−x²≠0，故 Dg=ℝ∖{−1,1}；Dh=[0,1)∪(1,+∞)。',comment:'不能把 x≥0 忘掉，也不能保留分母为零的 1。'},
        {title:'判定 g',body:'Dg 关于原点对称，g(−x)=(−x)²/[1−(−x)²]=g(x)，所以 g 为偶函数。',comment:'分子分母都代入 −x，等式在整个定义域成立。'},
        {title:'判定限制后的 h',body:'2∈Dh，−2∉Dh，说明 Dh 不对称，h 为非奇非偶函数。',comment:'解析式未变不能推出奇偶性相同。此处一个定义域反例已经足够。'}
      ]},
    pitfalls:[{trap:'分子有 x²，所以 h 一定为偶函数。',correct:'必须先验证完整定义域关于原点对称。'}, {trap:'测试 g(2)=g(−2) 就证明 g 为偶函数。',correct:'一个取值不能证明恒等，应化简一般 x 的 g(−x)。'}],
    pitfallAnalysis:[{title:'把解析式当成整个函数',body:'同一公式与不同定义域组成不同函数。限制输入范围可能破坏图像的对称性。'},
      {title:'把偶数次项当成充分条件',body:'奇偶性是整个函数值关系。分母、绝对值、分段条件和定义域都可能改变结论。'}],
    pitfallMnemonic:'定义域不成对，代式再像也不判奇偶。'
  }
};
