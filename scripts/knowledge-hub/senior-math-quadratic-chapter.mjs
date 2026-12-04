const edition = '人教A版（普通高中2017年版课标教材）';
const volume = '必修第一册';
const chapterId = 'kbchapter_senior_math_rja19_required1_2';
const chapterTitle = '第二章 一元二次函数、方程和不等式';
const sourceUrl = 'https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6e764703-6e5e-4ea3-9462-34652c2678ef.t/zh-CN/1787023173400/transcode/image/6.jpg';

const explain = (title,body,comment) => ({title,body,...(comment ? {comment} : {})});
const cues = (trap,correct) => ({trap,correct});
const exercise = (stem,steps,answer,scoring) => ({origin:'authored',stem,steps,answer,scoring});
const figure = (title,geometry) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 174" role="img"><title>${title}</title><rect x="2" y="2" width="596" height="170" rx="8" fill="#f4f8fe" stroke="#afc2d6"/><g fill="#183955" font-size="18">${geometry}</g></svg>`;
const diagrams = {
  order:figure('平移保序，取相反数反序',[
    '<path d="M45 57H545m-8-5 8 5-8 5M45 118H545m-8-5 8 5-8 5" fill="none" stroke="#52759b" stroke-width="2"/>',
    '<circle cx="199" cy="57" r="5"/><circle cx="376" cy="57" r="5"/><circle cx="224" cy="118" r="5"/><circle cx="401" cy="118" r="5"/>',
    '<text x="188" y="43">b</text><text x="366" y="43">a</text><text x="209" y="145">−a</text><text x="393" y="145">−b</text>',
    '<text x="42" y="93">同乘 −1</text><text x="457" y="143">顺序互换</text>'
  ].join('')),
  coefficient:figure('乘数符号的三个分支',[
    '<path d="M300 47V75H105V102M300 75V102M300 75H495V102" fill="none" stroke="#34628c" stroke-width="3"/>',
    '<text x="245" y="37">看系数 k</text><text x="65" y="121">k ＜ 0</text><text x="257" y="121">k ＝ 0</text><text x="456" y="121">k ＞ 0</text>',
    '<text x="63" y="150">变号反序</text><text x="242" y="150">回代原式</text><text x="449" y="150">方向保留</text>'
  ].join('')),
  difference:figure('用差与零比较大小',[
    '<path d="M52 84H548m-9-6 9 6-9 6M300 72V97" stroke="#38618a" stroke-width="3" fill="none"/>',
    '<text x="55" y="64">差为负</text><text x="476" y="64">差为正</text><text x="291" y="120">0</text>',
    '<text x="55" y="125">左式较小</text><text x="454" y="125">左式较大</text><text x="256" y="151">相等分界</text>'
  ].join('')),
  amgm:figure('平方非负给出算术平均不小于几何平均',[
    '<rect x="60" y="43" width="70" height="70" fill="#dbeafe" stroke="#38618a"/><rect x="88" y="43" width="42" height="42" fill="#9cc1e8" stroke="#38618a"/>',
    '<path d="M88 34H130m-39-4-3 4 3 4m36-8 3 4-3 4" fill="none" stroke="#38618a"/>',
    '<text x="44" y="145">差的平方面积</text><text x="178" y="60">（√a − √b）² ≥ 0</text>',
    '<text x="178" y="94">展开得 a ＋ b ≥ 2√ab</text><text x="178" y="128">等号对应 √a ＝ √b</text>'
  ].join('')),
  fixedProduct:figure('乘积固定时沿曲线找和的最低点',[
    '<path d="M53 141H343M72 154V22M105 43Q129 118 297 130M111 124L258 58" fill="none" stroke="#38618a" stroke-width="2"/>',
    '<circle cx="161" cy="101" r="5" fill="#a13f25"/><text x="177" y="91">两项相等</text><text x="86" y="32">第二项</text><text x="258" y="159">第一项</text>',
    '<text x="368" y="67">曲线表示乘积固定</text><text x="368" y="105">斜线表示和固定</text><text x="368" y="139">相切处和最小</text>'
  ].join('')),
  fixedSum:figure('和固定时乘积的抛物线模型',[
    '<path d="M42 136H349M78 147V25M78 136Q196 -35 314 136M196 51V136" fill="none" stroke="#38618a" stroke-width="2"/>',
    '<circle cx="196" cy="51" r="5" fill="#a13f25"/><text x="202" y="45">乘积最大</text><text x="66" y="158">0</text><text x="176" y="158">S／2</text><text x="304" y="158">S</text>',
    '<text x="373" y="75">两数的和固定为 S</text><text x="373" y="110">两数都为 S／2 取等</text>'
  ].join('')),
  roots:figure('开口向上的抛物线在两个交点之间低于横轴',[
    '<path d="M46 75H548m-8-5 8 5-8 5M111 30Q300 228 489 30" fill="none" stroke="#38618a" stroke-width="3"/>',
    '<path d="M161 129H439" stroke="#a13f25" stroke-width="4"/><circle cx="160" cy="75" r="5"/><circle cx="440" cy="75" r="5"/>',
    '<text x="147" y="63">x₁</text><text x="429" y="63">x₂</text><text x="235" y="156">负值区间在两根之间</text>'
  ].join('')),
  discriminant:figure('判别式决定横轴交点的数目',[
    '<path d="M32 114H182M225 114H375M418 114H568M47 40Q107 166 167 40M240 40Q300 188 360 40M433 40Q493 222 553 40" fill="none" stroke="#34628c" stroke-width="2"/>',
    '<text x="48" y="148">无交点</text><text x="243" y="148">一个切点</text><text x="444" y="148">两个交点</text>'
  ].join('')),
  intervals:figure('解集与题设区间求交',[
    '<path d="M42 53H548M42 109H548" stroke="#7891a8" stroke-width="2"/>',
    '<path d="M151 53H436M248 109H499" stroke="#34628c" stroke-width="4"/>',
    '<circle cx="151" cy="53" r="5"/><circle cx="436" cy="53" r="5"/><circle cx="248" cy="109" r="6" fill="white" stroke="#38618a" stroke-width="2"/>',
    '<circle cx="499" cy="109" r="6" fill="white" stroke="#38618a" stroke-width="2"/>',
    '<text x="45" y="41">不等式</text><text x="45" y="97">限制范围</text><text x="230" y="151">重合部分才是答案</text>'
  ].join(''))
};

const model = (id,title,triggers,conclusion,method,diagramAlt,worked) => ({
  id,title,triggers,conclusion,method,svgDiagram:diagrams[id],diagramAlt,
  authoredPractice:[{id:id+'_practice',title:title+'同步练习',...worked}]
});

const sections = [
  {
    title:'2.1 等式性质与不等式性质',id:'order_and_inequalities',topic:'差值判断与保序运算',diagram:'order',
    overview:'用差与零的关系比较大小，按正负讨论含参不等式的同乘同除。遇到多个不等式时检查各项符号和能否逐式相加。',
    foundation:{principle:'a 大于 b 当且仅当 a−b 为正，即把差与零比较。对不等式两边做保序运算可以保持方向，乘除负数后方向互换。',keywords:['保序运算','方向互换','差与零'],
      rules:[explain('等式性质','等式两边同加、同减、同乘同一个实数仍成立。同除时除数必须不为零。'),
        explain('不等式的同加与同乘','两边同加同减一个实数保持方向。乘除同一个正数保持方向，乘除同一个负数反向。'),
        explain('传递、相加与取倒数','若 a＞b 且 b＞c，则 a＞c。同向严格不等式可以相加。两非零同号数的倒数次序相反，依据 1/a−1/b＝(b−a)/(ab)。')]},
    methods:{diagramAlt:'上数轴 b 位于 a 左边，下数轴 −a 位于 −b 左边，表示同乘负数后顺序互换。',
      explanation:'用差证明符号规则。已知 a＞b，则 a−b＞0；同加 c 后差仍为 a−b，同乘 k 后差为 k(a−b)。k 的符号决定新差的符号。k＝0 时两边变成相等。',
      formula:'(a＋c)−(b＋c)＝a−b；ka−kb＝k(a−b)。',conditions:'乘除时必须先判系数符号，除数为零须回原式。',
      mnemonic:'比较先作差，乘除先问正负零。',answerTemplate:'移项到同一边 → 判断差式或参数符号 → 写相应方向并补零值分支。',
      applicationSteps:[explain('识别运算','确定是平移、缩放还是取倒数。'),explain('检查前提','记录除数、参数和取倒数时的符号。'),explain('回代边界','把零值分支、端点或同号条件写在结论里。')]},
    example:exercise('已知 m 为实数，求 (m−2)(x−1)＞0 的实数解集。',
      [explain('系数为正','m＞2 时 x−1＞0，解为 x＞1。','注明相除的是正数，方向保持。'),
        explain('系数为负','m＜2 时 x−1＜0，解为 x＜1。','相除为负数要反号。'),
        explain('检验系数为零','m＝2 时原式成为 0＞0，无解。','必须回到原不等式检查严格号。')],
      'm＞2 时 (1,＋∞)；m＜2 时 (−∞,1)；m＝2 时 ∅。','正、负、零三种条件及对应解集各 1 分。'),
    pitfalls:[cues('把正负未知的系数直接移到分母。','先对系数的正、负、零分类。'),
      cues('a＞b 就推出 a²＞b²。','同向平方只在适当区间单调。例如 a＝−1、b＝−3 时 a²＜b²。')],
    analysis:[explain('为何会忘记方向变化','将移项和同乘视为一条规则。实际同加后差不变，同乘后差还乘了系数。'),
      explain('为何只证明一个分支','严格不等号下系数为零可能无解，非严格时也可能全体成立。必须代回判断。')],
    mnemonic:'移项看差，除数看号，零值代回。',
    models:[
      model('coefficient','含参一次不等式的系数分支',['参数乘未知数','解集依赖参数','系数可能为零'],
        '将式子整理为 k(x−a) 与零比较。k＜0 时反序；k＝0 时将原式化为常值判断。',
        [explain('提取系数','将含 x 的因式和值隔开。'),explain('分类并写结果','按 k 正、负、零给出三行解集。')],
        '三叉图按照系数小于、等于、大于零分别进入反序、回代和保序。',
        exercise('求 (2−m)(x＋3)≥0 的解集。',[explain('处理 m≠2','m＜2 时 x≥−3，m＞2 时 x≤−3。','两个分支方向相反。'),explain('检查 m＝2','不等式 0≥0 恒成立，所有实数均满足。','非严格号允许等号。')],
          'm＜2 时 [−3,＋∞)，m＞2 时 (−∞,−3]，m＝2 时 ℝ。','各分支正确 1 分。')),
      model('difference','作差因式分解比较两个式子',['比较两个含字母式子的大小','已知参数范围','可整理为因式'],
        '写出左减右，将差的符号转为因式符号。任何取等值都要同时满足参数范围。',
        [explain('作得有用的差式','左式减右式并合并同类项。'),explain('逐因式定符号','用已知取值范围判断正负或零。')],
        '数轴以零为分界，差的正负分别决定左式较大或较小。',
        exercise('x≥1 时比较 A＝x²＋2 和 B＝3x。',[explain('作差分解','A−B＝(x−1)(x−2)。','不要把两个因式的符号都当正。'),
          explain('按 x＝1、2 分类','x＝1 或 2 时差为零；1＜x＜2 时差为负；x＞2 时差为正。','按给定范围删除 x＜1。')],
          'x＝1、2 时 A＝B；1＜x＜2 时 A＜B；x＞2 时 A＞B。','差式 1 分，区间及边界 2 分。'))
    ]
  },{
    title:'2.2 基本不等式',id:'arithmetic_geometric_means',topic:'正量均值与最值取等',diagram:'amgm',
    overview:'由平方非负推出两个非负量的均值关系，再用定积求和的最小值、定和求积的最大值。完整判定变量范围内能否取等。',
    foundation:{principle:'两个非负实数的算术平均数不小于几何平均数，且只有两数相等时取等。用此工具求极值要验证取等点。',keywords:['算术平均数','几何平均数','取等点'],
      rules:[explain('非负数的基本不等式','a,b≥0 时 (a＋b)/2≥√(ab)，等号当且仅当 a＝b。'),
        explain('定积和最小','ab＝P＞0 且 a,b＞0 时，a＋b≥2√P。题设允许 a＝b＝√P 时得到最小值。'),
        explain('定和积最大','a＋b＝S＞0 时，ab≤S²/4。a＝b＝S/2 且满足额外约束时才达到上界。')]},
    methods:{diagramAlt:'用两个正方形边长之差解释平方非负，再展开并找等号条件。',
      explanation:'由 (√a−√b)²＝a＋b−2√(ab)≥0 得所需关系。若目标是 x 项加倒数项，分别设为 a、b，往往能消去 x 得常积。',
      formula:'a＋b≥2√(ab)；ab≤(a＋b)²/4。',conditions:'含根号的两项须非负，含倒数的量满足分母不为零。极值要求等号可达。',
      mnemonic:'先判正，找定值，求等号。',answerTemplate:'构造两项并说明正性 → 写固定和或积和不等式 → 解等号方程并验证定义域。',
      applicationSteps:[explain('构造目标项','按常积或常和重写目标。'),explain('代入均值关系','写出常数界并注明等号条件。'),explain('核验可达性','代回原条件，给出最值与取到的位置。')]},
    example:exercise('x＞0，求 4x＋9/x 的最小值及取到最小值的 x。',
      [explain('核对正量','4x 与 9/x 均为正，乘积恒为 36。','把正性和固定积写齐。'),
        explain('建立下界','4x＋9/x≥2√36＝12。','不能把两项固定和当作条件。'),
        explain('解取等条件','4x＝9/x 得 x＝3/2（负根不在定义域）。','代回为 6＋6＝12，确认下界可达。')],
      '最小值 12，在 x＝3/2 时取得。','正性和定积、下界、取等及核验各 1 分。'),
    pitfalls:[cues('任何时刻都能把不等式给出的界叫作最值。','先验证等号对应的变量值在允许范围，边界另行分析。'),
      cues('a＋b 的两项看上去对称就直接相等。','只有乘积固定等前提正确且等号可达时才能用此法判最值。')],
    analysis:[explain('为何会漏写非负','把均值不等式当作代数恒等式。平方根成立的前提和原变量定义域是两项独立核验。'),
      explain('为何容易混淆最值方向','固定的是乘积才给和的下界，固定的是和才给积的上界。先圈题设给出的定值。')],
    mnemonic:'正量、定值、取等可达。',
    models:[
      model('fixedProduct','系数项与倒数项的定积模型',['x＞0','形如 ax＋b/x','求最小值与位置'],
        'a,b＞0 时，ax 与 b/x 的积恒为 ab，若 x＝√(b/a) 可取，则最小值为 2√(ab)。',
        [explain('拆为两正项','指出正域与定积等于 ab。'),explain('解平衡点','令 ax＝b/x，校对得到的正根是否满足限制。')],
        '固定积曲线与和的等值线相切在两项相等的位置。',
        exercise('t＞0 时求 3t＋12/t 的最小值。',[explain('识别定积','3t 与 12/t 都大于零，乘积为 36，所以和至少为 12。','写出两项。'),
          explain('求等号','3t＝12/t 给 t＝2，确实在定义域。','用原式验值。')],'最小值 12，t＝2 时取得。','下界 1 分，等号和结果 2 分。')),
      model('fixedSum','定周长矩形面积最大模型',['周长或两边和固定','面积等于两个正量之积','求最大面积'],
        '长与宽固定和为 S 时，面积不超过 S²/4，允许正方形时达到。比例约束可能排除取等。',
        [explain('把周长除以二','设相邻两边，和为半周长。'),explain('核对等号','由两边相等确定尺寸并确认题设允许。')],
        '两边和固定时面积图开口向下，峰值在两边相等。',
        exercise('周长为 28 cm 的矩形，求面积最大值及对应两边。',[explain('确定固定和','长宽均为正，两者之和为 14 cm。','周长不能当作两边和。'),
          explain('用定和求积','乘积≤14²/4＝49 cm²，两边同为 7 cm 时取等。','注明单位为平方厘米。')],
          '两边各 7 cm 时面积最大，为 49 cm²。','固定和、定理对应、等号验算各 1 分。'))
    ]
  },{
    title:'2.3 二次函数与一元二次方程、不等式',id:'quadratic_sign',topic:'用二次函数看方程根与不等式解集',diagram:'roots',
    overview:'把二次方程的实根看作横轴交点，把二次不等式看作函数在横轴上方或下方的横坐标范围，结合判别式、开口和端点作判断。',
    foundation:{principle:'对 a≠0 的二次函数 f(x)=ax²＋bx＋c，方程 f(x)=0 给出横轴交点。判别式给出横轴交点个数，不等式的解集由图像在横轴上下的位置决定。',keywords:['判别式','横轴交点','解集'],
      rules:[explain('两个异根','Δ＞0 且 a＞0 时，两根之间为负，两根外侧为正。a＜0 时符号反向。'),
        explain('重根与无根','Δ＝0 时 f(x)＝a(x−x₀)²，根以外符号与 a 一致。Δ＜0 时全域符号与 a 一致。'),
        explain('端点由不等号决定','f(x)≥0 或 f(x)≤0 可包含使 f(x)＝0 的根。再和上下文给定范围求交。')]},
    methods:{diagramAlt:'两根 x₁ 和 x₂ 之间的开口向上抛物线在横轴以下，区间外在横轴以上。',
      explanation:'当有两个实根时分解为 a(x−x₁)(x−x₂)，在两根内因式异号，在两根外同号。配方法写成 a[(x＋b/(2a))²−Δ/(4a²)]，可直接判断 Δ 非正时的符号。',
      formula:'Δ＝b²−4ac；x₁,₂＝(−b±√Δ)/(2a)（Δ≥0）。',conditions:'首项系数必须非零，若参数允许首项为零，应单独解一次或常值式。',
      mnemonic:'先看开口与根，再看区间取交。',answerTemplate:'移到一边并记开口 → 求根或判别式并标号 → 处理端点并与定义域求交。',
      applicationSteps:[explain('整理成标准式','将不等式一边化为零，检查首项系数。'),explain('判符号区间','求根并画简图，或将重根和无根特例配方。'),
        explain('写最终区间','按严格号选开闭端点，再求限制条件的交集。')]},
    example:exercise('在 2＜x＜5 内求 x²−5x＋4≤0 的解集。',
      [explain('求临界根','x²−5x＋4＝(x−1)(x−4)，两根为 1、4，开口向上。','等式的根是用来分割数轴的。'),
        explain('先解完整不等式','函数在 1 与 4 中间为负，两根处为零，得到 [1,4]。','≤ 应包含相等端点。'),
        explain('与题设范围取交','[1,4] ∩ (2,5) ＝ (2,4]。','2 来自限制条件是开端点，4 来自非严格不等式是闭端点。')],
      '解集为 (2,4]。','求根和开口、完整区间、取交与端点各 1 分。'),
    pitfalls:[cues('Δ＝0 时 f(x)＞0 对所有 x 都成立。','若 a＞0，只有重根之外为正，重根处等于零。'),
      cues('负首项系数也照搬两根之间为负。','当 a＜0 时两根之间为正。若先同乘 −1，必须翻转不等号。')],
    analysis:[explain('为何不等式求成两个方程根','根只是改变符号的界点。每个区间必须用开口、代入测试点或因式符号判断。'),
      explain('为何漏掉外部条件','图像给出全实数上的结果。时间、长度或定义域限制应最后与图像解集取交。')],
    mnemonic:'看开口、定根数、取交集。',
    models:[
      model('discriminant','重根与恒正的判别式边界',['关于 x 恒成立','首项为正','判别式需要含等号讨论'],
        'a＞0 时 f(x)＞0 恒成立要求 Δ＜0，f(x)≥0 恒成立要求 Δ≤0。重根只给后者允许的边界。',
        [explain('以最小值判断','配方得最小值为 −Δ/(4a)。'),explain('按不等号区分','用严格或非严格要求确定参数范围并检查边界。')],
        '同样开口向上的三条抛物线与横轴分别无交点、有一个切点、有两个交点。',
        exercise('求参数 k 使 x²−4x＋k≥0 对所有实数 x 成立。',[explain('配方','x²−4x＋k＝(x−2)²＋k−4。','顶点在 x＝2。'),
          explain('检查最小值','最小值 k−4≥0，所以 k≥4；等号时 x＝2 给零。','非严格号允许切点。')],'k∈[4,＋∞)。','配方 1 分，必充分条件及端点 2 分。')),
      model('intervals','有外部限制的一元二次不等式',['自变量另有范围','开闭端点混合','需要求交而非并集'],
        '先在实数范围解二次不等式，再和题设范围取交。端点只有在两个集合均包含时才能写成闭端点。',
        [explain('写图像解集','用根和开口确定满足原号的区间。'),explain('分别验证端点','把左右边界从两个来源逐个检查。')],
        '两条数轴分别标出不等式和限制范围，答案取重合部分。',
        exercise('若 x≥0，求 (x＋2)(x−3)＜0 的解集。',[explain('求全域负值区间','因为开口向上，两个不同实根之间为负，即 (−2,3)。','严格号不取根。'),
          explain('与限制相交','(−2,3)∩[0,＋∞)＝[0,3)。','0 满足两条件而 3 不满足严格号。')],'解集 [0,3)。','全域区间 1 分，取交与端点 2 分。'))
    ]
  }
];

const qbMatches = [
  [['difference','qb_math9d_fp_765ae8bbf23903b1_c3_i2','senior_math_c3_i2']],
  [['fixedProduct','qb_math9d_fp_16c0783d85e7df37_c4_i2','senior_math_c4_i2'],
    ['fixedSum','qb_math9d_fp_b4640a2249d8878c_c4_i1','senior_math_c4_i1']],
  [['discriminant','qb_math9d_fp_b6d6e8e7d7c075db_c5_i6','senior_math_c5_i6'],
    ['intervals','qb_math9d_fp_328d0705fabf6b01_c5_i1','senior_math_c5_i1']]
];
const legacyNodes = ['senior_math_c3_i1','senior_math_c4_i9','senior_math_c5_i2'];

export const quadraticChapter = {id:chapterId,title:chapterTitle};
export const quadraticLessons = sections.map((section,index) => ({
  id:'kbsection_senior_math_rja19_required1_2_'+(index+1),chapterId,title:section.title,sourceUrl,sortOrder:index+1,
  textbookRef:[edition,volume,chapterTitle,section.title].join(' · '),
  lessonGuide:{overview:section.overview,topics:[{
    id:section.id,title:section.topic,svgDiagram:diagrams[section.diagram],studyGuide:{
      foundation:section.foundation,methods:section.methods,example:section.example,pitfalls:section.pitfalls,
      pitfallAnalysis:section.analysis,pitfallMnemonic:section.mnemonic}
  }],models:section.models},
  links:[legacyNodes[index],...qbMatches[index].map(([, , nodeId])=>nodeId)].map((nodeId,position)=>({
    nodeId,topicId:section.id,sortOrder:position+1
  })),
  modelLinks:qbMatches[index].map(([modelId,questionId],position)=>({modelId,questionId,sortOrder:position+1}))
}));
