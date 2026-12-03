// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 《新课标Ⅰ卷 / 湖北高考六科标准题号与历年考点知识图谱》及两层题号级目标与起步诊断引擎

export const GRAPH_SUBJECT_LABELS = Object.freeze({
  cn: '语文',
  math: '数学',
  en: '英语',
  politics: '政治',
  hist: '历史',
  geo: '地理',
  phys: '物理',
  chem: '化学',
  bio: '生物'
});

export const GRAPH_SUBJECT_MAX_SCORES = Object.freeze({
  cn: 150,
  math: 150,
  en: 120,
  politics: 100,
  hist: 100,
  geo: 100,
  phys: 100,
  chem: 100,
  bio: 100
});

export const GAOKAO_QUESTION_GRAPH = Object.freeze({
  cn: Object.freeze([
    {
      qKey: 'cn_q1_3',
      questionNo: '现代文阅读Ⅰ（1-3题单选）',
      fullScore: 9,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '信息筛选与比对（偷换概念/无中生有/因果倒置） / 论点论据论证分析',
      catalogChapterIds: ['senior_cn_c14']
    },
    {
      qKey: 'cn_q4_5',
      questionNo: '现代文阅读Ⅰ（4-5题主观简答）',
      fullScore: 10,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（4题行文思路/概念概括）', fullScore: 4, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（5题文本观点迁移探究）', fullScore: 6, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '信息类文本分层概括技巧 / 观点迁移与材料互证踩分要点',
      catalogChapterIds: ['senior_cn_c14']
    },
    {
      qKey: 'cn_q6_7',
      questionNo: '现代文阅读Ⅱ（6-7题文学单选）',
      fullScore: 6,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '小说/散文情节内容正误辨析 / 人物心理与艺术特色判定',
      catalogChapterIds: ['senior_cn_c15']
    },
    {
      qKey: 'cn_q8_9',
      questionNo: '现代文阅读Ⅱ（8-9题主观鉴赏）',
      fullScore: 10,
      step: 1,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（8题人物形象/句段作用）', fullScore: 4, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（9题深层意蕴与审美探究）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '小说环境描写与人物塑造作用 / 散文主旨意蕴多维探究',
      catalogChapterIds: ['senior_cn_c15']
    },
    {
      qKey: 'cn_q10_12',
      questionNo: '文言文客观题（10断句/11常识/12概括）',
      fullScore: 9,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '高频文言断句标志词 / 古代称谓官职科举文化常识 / 原文细节错位辨析',
      catalogChapterIds: ['senior_cn_c10', 'senior_cn_c11']
    },
    {
      qKey: 'cn_q13_14',
      questionNo: '文言文主观题（13翻译/14简答）',
      fullScore: 11,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（13题两句直译关键字踩分）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（14题事件原因/人物评价简答）', fullScore: 3, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '140个高频文言实词与20个虚词情境直译 / 特殊句式踩分点',
      catalogChapterIds: ['senior_cn_c10']
    },
    {
      qKey: 'cn_q15_16',
      questionNo: '古代诗歌鉴赏（15选择+16主观）',
      fullScore: 9,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（15题诗句理解与赏析选择）', fullScore: 3, step: 3, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（16题意象手法与情感简答）', fullScore: 6, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '古诗词常见意象典故 / 借景抒情用典炼字等表达技巧答题模板',
      catalogChapterIds: ['senior_cn_c12', 'senior_cn_c18']
    },
    {
      qKey: 'cn_q17',
      questionNo: '名篇名句默写（17题情境填空）',
      fullScore: 6,
      step: 1,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '高中必背60篇古诗文情境理解性默写（通假字/生僻字零失误）',
      catalogChapterIds: ['senior_cn_c13']
    },
    {
      qKey: 'cn_q18_22',
      questionNo: '语言文字运用（18-22题综合）',
      fullScore: 20,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（成语辨析/标点符号/词义语境）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（六大病句修改+逻辑补写句子）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q3', label: '第(3)问（修辞效果与句式表达赏析）', fullScore: 4, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '高频易错成语 / 病句六大类型修改 / 语段逻辑补写 / 比喻排比修辞效果',
      catalogChapterIds: ['senior_cn_c1', 'senior_cn_c2', 'senior_cn_c3', 'senior_cn_c6', 'senior_cn_c7']
    },
    {
      qKey: 'cn_q23',
      questionNo: '写作（23题议论文/任务驱动作文）',
      fullScore: 60,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（审题准确+二类文结构保底分）', fullScore: 45, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（思辨深度+素材亮点冲一类）', fullScore: 15, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '二元/三元思辨审题立意 / 五段三分式议论文模板 / 时代青年人物素材',
      catalogChapterIds: ['senior_cn_c16']
    }
  ]),
  math: Object.freeze([
    {
      qKey: 'math_q1',
      questionNo: '单选第1题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '集合的交并补运算与不等式解集 / 复数概念及四则运算',
      catalogChapterIds: ['senior_math_c1', 'senior_math_c39']
    },
    {
      qKey: 'math_q2',
      questionNo: '单选第2题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '复数模长与共轭复数 / 充分必要条件与量词命题真假',
      catalogChapterIds: ['senior_math_c39', 'senior_math_c2']
    },
    {
      qKey: 'math_q3',
      questionNo: '单选第3题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '平面向量线性与坐标运算 / 数量积与向量夹角垂直条件',
      catalogChapterIds: ['senior_math_c35', 'senior_math_c36']
    },
    {
      qKey: 'math_q4',
      questionNo: '单选第4题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '三角恒等变换（诱导公式/二倍角/辅助角） / 已知值求角',
      catalogChapterIds: ['senior_math_c28', 'senior_math_c29']
    },
    {
      qKey: 'math_q5',
      questionNo: '单选第5题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '简单几何体表面积与体积 / 等差等比数列基本量或古典概型',
      catalogChapterIds: ['senior_math_c46', 'senior_math_c41', 'senior_math_c89']
    },
    {
      qKey: 'math_q6',
      questionNo: '单选第6题',
      fullScore: 5,
      step: 5,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '函数奇偶单调性与图像识别 / 分段函数与指对数基本运算',
      catalogChapterIds: ['senior_math_c7', 'senior_math_c9', 'senior_math_c10', 'senior_math_c11']
    },
    {
      qKey: 'math_q7',
      questionNo: '单选第7题',
      fullScore: 5,
      step: 5,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '直线与圆相切弦长 / 椭圆双曲线抛物线定义与基本几何性质',
      catalogChapterIds: ['senior_math_c59', 'senior_math_c60', 'senior_math_c64', 'senior_math_c65', 'senior_math_c66']
    },
    {
      qKey: 'math_q8',
      questionNo: '单选第8题',
      fullScore: 5,
      step: 5,
      difficultyTier: '压轴拔高',
      gaokaoKnowledgeTags: '幂指对比较大小构造函数 / 抽象函数对称周期与零点压轴选择',
      catalogChapterIds: ['senior_math_c12', 'senior_math_c17', 'senior_math_c18']
    },
    {
      qKey: 'math_q9',
      questionNo: '多选第9题',
      fullScore: 6,
      step: 2,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '统计图表（均值方差百分位数） / 正态分布对称性 / 线面位置关系基础判断',
      catalogChapterIds: ['senior_math_c83', 'senior_math_c92', 'senior_math_c47']
    },
    {
      qKey: 'math_q10',
      questionNo: '多选第10题',
      fullScore: 6,
      step: 2,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '三角函数图像平移与ω最值 / 三次函数极值零点 / 抛物线焦点弦性质',
      catalogChapterIds: ['senior_math_c30', 'senior_math_c31', 'senior_math_c20', 'senior_math_c66']
    },
    {
      qKey: 'math_q11',
      questionNo: '多选第11题',
      fullScore: 6,
      step: 2,
      difficultyTier: '压轴拔高',
      gaokaoKnowledgeTags: '外接球内切球 / 立体几何动态截面轨迹 / 圆锥曲线离心率与多选压轴综合',
      catalogChapterIds: ['senior_math_c50', 'senior_math_c51', 'senior_math_c67']
    },
    {
      qKey: 'math_q12',
      questionNo: '填空第12题',
      fullScore: 5,
      step: 5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '二项式定理指定项系数 / 向量夹角投影或等比等差基本计算',
      catalogChapterIds: ['senior_math_c87', 'senior_math_c36', 'senior_math_c42']
    },
    {
      qKey: 'math_q13',
      questionNo: '填空第13题',
      fullScore: 5,
      step: 5,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '导数几何意义切线方程 / 基本不等式最值 / 双曲线渐近线离心率',
      catalogChapterIds: ['senior_math_c14', 'senior_math_c4', 'senior_math_c65']
    },
    {
      qKey: 'math_q14',
      questionNo: '填空第14题',
      fullScore: 5,
      step: 5,
      difficultyTier: '压轴拔高',
      gaokaoKnowledgeTags: '全概率与条件概率计数压轴 / 函数零点分布或隐圆范围最值',
      catalogChapterIds: ['senior_math_c86', 'senior_math_c90', 'senior_math_c25']
    },
    {
      qKey: 'math_q15',
      questionNo: '解答第15题（解三角形/数列）',
      fullScore: 13,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（正余弦边角互化求角 / 求数列通项）', fullScore: 6, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（求三角形面积周长 / 裂项错位求和）', fullScore: 7, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '解三角形正弦余弦定理 / 等差等比数列通项公式与前n项和求和',
      catalogChapterIds: ['senior_math_c32', 'senior_math_c33', 'senior_math_c41', 'senior_math_c43', 'senior_math_c44']
    },
    {
      qKey: 'math_q16',
      questionNo: '解答第16题（立体几何大题）',
      fullScore: 15,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（线面平行/垂直几何证明）', fullScore: 6, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（建系空间向量求二面角/线面角）', fullScore: 9, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '线面平行垂直判定与性质定理 / 空间直角坐标系与法向量夹角计算',
      catalogChapterIds: ['senior_math_c48', 'senior_math_c49', 'senior_math_c54', 'senior_math_c56']
    },
    {
      qKey: 'math_q17',
      questionNo: '解答第17题（概率统计大题）',
      fullScore: 15,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（独立性检验/线性回归/基础概率）', fullScore: 6, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（离散型随机变量分布列与数学期望）', fullScore: 9, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '古典概型与相互独立事件 / 离散型随机变量分布列、期望与方差',
      catalogChapterIds: ['senior_math_c83', 'senior_math_c84', 'senior_math_c90', 'senior_math_c91', 'senior_math_c93']
    },
    {
      qKey: 'math_q18',
      questionNo: '解答第18题（圆锥曲线压轴）',
      fullScore: 17,
      step: 1,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（求椭圆/双曲线/抛物线标准方程）', fullScore: 5, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（常规联立弦长面积与斜率计算）', fullScore: 6, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q3', label: '第(3)问（定点定值与范围最值复杂探究）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '椭圆/双曲线标准方程 / 直线与圆锥曲线联立韦达定理 / 定点定值探究',
      catalogChapterIds: ['senior_math_c64', 'senior_math_c69', 'senior_math_c70', 'senior_math_c71', 'senior_math_c77', 'senior_math_c78']
    },
    {
      qKey: 'math_q19',
      questionNo: '解答第19题（导数与压轴创新）',
      fullScore: 17,
      step: 1,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（求导讨论单调区间与极值）', fullScore: 4, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（含参不等式恒成立与极值点个数）', fullScore: 7, step: 1, difficultyTier: '压轴拔高' },
        { subKey: 'q3', label: '第(3)问（极值点偏移/新定义压轴放缩）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '导数求导与单调性讨论 / 含参恒成立分离参数 / 极值点偏移压轴',
      catalogChapterIds: ['senior_math_c15', 'senior_math_c16', 'senior_math_c21', 'senior_math_c22', 'senior_math_c23', 'senior_math_c24']
    }
  ]),
  en: Object.freeze([
    {
      qKey: 'en_read_a',
      questionNo: '阅读A篇(21-23题应用信息)',
      fullScore: 7.5,
      step: 2.5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '应用文广告/指南类细节定位与价格时间条件核对',
      catalogChapterIds: ['senior_en_c27']
    },
    {
      qKey: 'en_read_b',
      questionNo: '阅读B篇(24-27题记叙人物)',
      fullScore: 10,
      step: 2.5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '记叙文人物态度变化 / 细节因果与故事主旨概括',
      catalogChapterIds: ['senior_en_c27']
    },
    {
      qKey: 'en_read_c',
      questionNo: '阅读C篇(28-31题科普说明)',
      fullScore: 10,
      step: 2.5,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '说明文实验结论对比 / 指代推断与词义猜测高频考点',
      catalogChapterIds: ['senior_en_c27', 'senior_en_c21']
    },
    {
      qKey: 'en_read_d',
      questionNo: '阅读D篇(32-35题高难议论说明)',
      fullScore: 10,
      step: 2.5,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（32-33题细节与段落词义定位）', fullScore: 5, step: 2.5, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（34-35题观点推理与最佳标题）', fullScore: 5, step: 2.5, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '长难复合句拆解 / 作者深层态度推理与最佳标题概括',
      catalogChapterIds: ['senior_en_c27', 'senior_en_c21', 'senior_en_c36']
    },
    {
      qKey: 'en_7to5',
      questionNo: '阅读七选五(36-40题)',
      fullScore: 12.5,
      step: 2.5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '段首主题句/段中逻辑衔接（转折递进因果）与代词指代复现',
      catalogChapterIds: ['senior_en_c28']
    },
    {
      qKey: 'en_cloze',
      questionNo: '完形填空(41-55题)',
      fullScore: 15,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（高频实词复现与情感线索10空）', fullScore: 10, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（熟词生义与语境微辨析5空）', fullScore: 5, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '动名形副高频词汇语境辨析 / 上下文原词同义复现与情感线推理',
      catalogChapterIds: ['senior_en_c29', 'senior_en_c2', 'senior_en_c3', 'senior_en_c35']
    },
    {
      qKey: 'en_grammar',
      questionNo: '语法填空(56-65题)',
      fullScore: 15,
      step: 1.5,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '谓语时态语态 / 非谓语动词(to do/doing/done) / 三大从句连词与词性转换',
      catalogChapterIds: ['senior_en_c30', 'senior_en_c16', 'senior_en_c17', 'senior_en_c18', 'senior_en_c21']
    },
    {
      qKey: 'en_applied',
      questionNo: '应用文写作(66题)',
      fullScore: 15,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（书信格式要点齐备+功能句保底）', fullScore: 11, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（高级句式与衔接润色）', fullScore: 4, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '建议信/邀请信/通知/报道核心功能句模板 / 基本句型零语法错误',
      catalogChapterIds: ['senior_en_c34', 'senior_en_c15']
    },
    {
      qKey: 'en_cont',
      questionNo: '读后续写(67题)',
      fullScore: 25,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（紧扣两段首句+动作心理句模板保底）', fullScore: 16, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（主题升华与地道非谓语倒装描写）', fullScore: 9, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '续写两段协同推进模板 / 情感动作高频句库 / 非谓语倒装修饰加分',
      catalogChapterIds: ['senior_en_c34', 'senior_en_c18', 'senior_en_c23']
    }
  ]),
  politics: Object.freeze([
    {
      qKey: 'pol_mcq_1_6',
      questionNo: '选择第1-6题（中特与经济）',
      fullScore: 18,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '社会主义发展与新时代 / 我国基本经济制度与宏观调控高质量推进',
      catalogChapterIds: ['senior_politics_c1', 'senior_politics_c4', 'senior_politics_c5', 'senior_politics_c6']
    },
    {
      qKey: 'pol_mcq_7_11',
      questionNo: '选择第7-11题（政治法治与国际）',
      fullScore: 15,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '党的领导与人民当家作主 / 全面依法治国 / 多极化与经济全球化',
      catalogChapterIds: ['senior_politics_c7', 'senior_politics_c8', 'senior_politics_c9', 'senior_politics_c14', 'senior_politics_c15']
    },
    {
      qKey: 'pol_mcq_12_16',
      questionNo: '选择第12-16题（哲学文化与法律逻辑）',
      fullScore: 15,
      step: 3,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '唯物论辩证法认识论原理判断 / 民事权利与逻辑推理规则',
      catalogChapterIds: ['senior_politics_c10', 'senior_politics_c11', 'senior_politics_c12', 'senior_politics_c17', 'senior_politics_c22']
    },
    {
      qKey: 'pol_subj_17',
      questionNo: '主观题第17题（经济与当代国际政治）',
      fullScore: 16,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（依据材料提炼经济/开放措施踩分）', fullScore: 10, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（国际格局与高质量意义深层分析）', fullScore: 6, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '新发展格局与高水平对外开放 / 市场与政府作用术语规范作答',
      catalogChapterIds: ['senior_politics_c5', 'senior_politics_c6', 'senior_politics_c14', 'senior_politics_c15']
    },
    {
      qKey: 'pol_subj_18',
      questionNo: '主观题第18题（政治与法治制度题）',
      fullScore: 12,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（党/政府/人大/基层自治主体踩分）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（全过程人民民主与法治综合分析）', fullScore: 4, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '党的领导、人民当家作主与依法治国有机统一 / 基层群众自治与严格执法',
      catalogChapterIds: ['senior_politics_c7', 'senior_politics_c8', 'senior_politics_c9']
    },
    {
      qKey: 'pol_subj_19',
      questionNo: '主观题第19题（法律与生活/逻辑与思维）',
      fullScore: 12,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（侵权责任/合同履行/劳动争议法条分析）', fullScore: 7, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（三段论推理/辩证创新思维规则辨析）', fullScore: 5, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '民事权利与侵权举证责任 / 合同违约 / 三段论与假言推理逻辑判定',
      catalogChapterIds: ['senior_politics_c17', 'senior_politics_c19', 'senior_politics_c20', 'senior_politics_c22', 'senior_politics_c23']
    },
    {
      qKey: 'pol_subj_20',
      questionNo: '主观题第20题（哲学文化与开放探究）',
      fullScore: 12,
      step: 1,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（哲学原理对应+中华文化传承）', fullScore: 8, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（开放性青年倡议/思维拓展短评）', fullScore: 4, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '联系发展矛盾观与价值选择 / 文化强国与文化自信答题主线',
      catalogChapterIds: ['senior_politics_c10', 'senior_politics_c11', 'senior_politics_c12', 'senior_politics_c24']
    }
  ]),
  hist: Object.freeze([
    {
      qKey: 'hist_mcq_1_5',
      questionNo: '选择第1-5题（中国古代史）',
      fullScore: 15,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '先秦至明清政治制度演变、经济重心南移与主流思想文化阶段特征',
      catalogChapterIds: ['senior_hist_c1', 'senior_hist_c2', 'senior_hist_c3', 'senior_hist_c4', 'senior_hist_c21']
    },
    {
      qKey: 'hist_mcq_6_10',
      questionNo: '选择第6-10题（中国近现代史）',
      fullScore: 15,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '晚清救亡图存、辛亥革命、抗战解放及新中国建设与改革开放主干脉络',
      catalogChapterIds: ['senior_hist_c5', 'senior_hist_c6', 'senior_hist_c7', 'senior_hist_c8', 'senior_hist_c9', 'senior_hist_c10']
    },
    {
      qKey: 'hist_mcq_11_15',
      questionNo: '选择第11-15题（世界史综合）',
      fullScore: 15,
      step: 3,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '新航路开辟、资本主义确立与工业革命、二战后冷战与世界格局演变',
      catalogChapterIds: ['senior_hist_c14', 'senior_hist_c15', 'senior_hist_c16', 'senior_hist_c18', 'senior_hist_c19']
    },
    {
      qKey: 'hist_subj_16',
      questionNo: '非选择题第16题（中国古代制度与社会）',
      fullScore: 14,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（依据史料归纳表现与背景原因）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（结合所学分析制度/赋税历史影响）', fullScore: 6, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '古代官僚选拔与基层治理 / 赋税商业与民族关系材料概括模板',
      catalogChapterIds: ['senior_hist_c22', 'senior_hist_c24', 'senior_hist_c25', 'senior_hist_c26']
    },
    {
      qKey: 'hist_subj_17',
      questionNo: '非选择题第17题（中国近现代变迁）',
      fullScore: 15,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（近代/现代阶段特征与材料提炼）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（历史必然性与深层意义评价）', fullScore: 7, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '近代化探索与民族独立 / 社会主义工业化与交通医疗城市变迁',
      catalogChapterIds: ['senior_hist_c7', 'senior_hist_c8', 'senior_hist_c9', 'senior_hist_c10', 'senior_hist_c30', 'senior_hist_c31']
    },
    {
      qKey: 'hist_subj_18',
      questionNo: '非选择题第18题（世界史材料比较）',
      fullScore: 14,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（提取材料核心信息与举措特点）', fullScore: 8, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（跨时代/跨区域因果局限比较）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '两次工业革命与殖民体系 / 战后国际秩序与文明交流互鉴',
      catalogChapterIds: ['senior_hist_c16', 'senior_hist_c17', 'senior_hist_c18', 'senior_hist_c19', 'senior_hist_c36']
    },
    {
      qKey: 'hist_subj_19',
      questionNo: '非选择题第19题（开放性历史小论文）',
      fullScore: 12,
      step: 1,
      difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（明确拟定论题+两则准确史实阐释）', fullScore: 8, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（史论结合与唯物史观升华收尾）', fullScore: 4, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '小论文“标题+两例史实+总结升华”保底结构 / 文明互鉴与改革创新主题',
      catalogChapterIds: ['senior_hist_c33', 'senior_hist_c34', 'senior_hist_c38']
    }
  ]),
  geo: Object.freeze([
    {
      qKey: 'geo_mcq_1_6',
      questionNo: '选择第1-6题（人文与产业区位）',
      fullScore: 18,
      step: 3,
      difficultyTier: '基础送分',
      gaokaoKnowledgeTags: '人口城镇空间结构 / 农业工业服务业与交通区位因素动态变化',
      catalogChapterIds: ['senior_geo_c10', 'senior_geo_c11', 'senior_geo_c12', 'senior_geo_c13']
    },
    {
      qKey: 'geo_mcq_7_12',
      questionNo: '选择第7-12题（自然环境与区域要素）',
      fullScore: 18,
      step: 3,
      difficultyTier: '中档必争',
      gaokaoKnowledgeTags: '天气系统气压带风带 / 陆地水补给洋流 / 植被土壤与自然整体性',
      catalogChapterIds: ['senior_geo_c5', 'senior_geo_c6', 'senior_geo_c8', 'senior_geo_c17', 'senior_geo_c18', 'senior_geo_c19']
    },
    {
      qKey: 'geo_mcq_13_15',
      questionNo: '选择第13-15题（地球运动与高难推理）',
      fullScore: 9,
      step: 3,
      difficultyTier: '压轴拔高',
      gaokaoKnowledgeTags: '等高线剖面判读 / 昼夜长短太阳视运动与岩石圈物质循环过程推导',
      catalogChapterIds: ['senior_geo_c1', 'senior_geo_c3', 'senior_geo_c15', 'senior_geo_c16']
    },
    {
      qKey: 'geo_subj_16',
      questionNo: '非选择题第16题（产业区位与区域协同）',
      fullScore: 18,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（自然/人文区位优势规范套答）', fullScore: 10, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（产业升级与区域经济可持续发展措施）', fullScore: 8, step: 1, difficultyTier: '基础送分' }
      ],
      gaokaoKnowledgeTags: '农业/工业区位分析模板 / 城市辐射与区际联系协同发展对策',
      catalogChapterIds: ['senior_geo_c12', 'senior_geo_c20', 'senior_geo_c22', 'senior_geo_c23']
    },
    {
      qKey: 'geo_subj_17',
      questionNo: '非选择题第17题（地貌水文自然演化）',
      fullScore: 19,
      step: 1,
      difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（空间分布特征与直接水文气候成因）', fullScore: 9, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（内外力地貌演化因果链深度推理）', fullScore: 10, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '河流地貌外力作用与地表塑造 / 水循环环节变化与气候成因推理',
      catalogChapterIds: ['senior_geo_c7', 'senior_geo_c16', 'senior_geo_c17', 'senior_geo_c18']
    },
    {
      qKey: 'geo_subj_18',
      questionNo: '非选择题第18题（资源环境与国家安全）',
      fullScore: 18,
      step: 1,
      difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（生态环境问题成因及资源安全意义）', fullScore: 10, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（流域修复/低碳转型与环保对策）', fullScore: 8, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '自然灾害防御 / 区域生态脆弱治理 / 资源安全与环境安全战略行动',
      catalogChapterIds: ['senior_geo_c9', 'senior_geo_c14', 'senior_geo_c25', 'senior_geo_c26', 'senior_geo_c27']
    }
  ]),
  phys: Object.freeze([
    { qKey: 'phys_mcq_1_7', questionNo: '单选第1-7题', fullScore: 28, step: 4, difficultyTier: '基础送分', gaokaoKnowledgeTags: '直线运动、受力平衡、万有引力、圆周与静电场基础判断', catalogChapterIds: [] },
    { qKey: 'phys_mcq_8_10', questionNo: '多选第8-10题', fullScore: 12, step: 2, difficultyTier: '中档必争', gaokaoKnowledgeTags: '电磁感应图像、交流电与动量机械能守恒多选辨析', catalogChapterIds: [] },
    { qKey: 'phys_exp_11_12', questionNo: '实验第11-12题', fullScore: 16, step: 1, difficultyTier: '基础送分', gaokaoKnowledgeTags: '打点计时器纸带数据处理、电表改装与伏安法测电阻读数', catalogChapterIds: [] },
    {
      qKey: 'phys_calc_13_14', questionNo: '计算第13-14题（热学/中档力学）', fullScore: 24, step: 1, difficultyTier: '中档必争',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（理想气体/力学第一问公式踩分）', fullScore: 12, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（动能定理/动量守恒过程列式）', fullScore: 12, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '理想气体状态方程 / 牛顿定律与能量守恒规范公式得分', catalogChapterIds: []
    },
    {
      qKey: 'phys_calc_15', questionNo: '计算第15题（复合场压轴）', fullScore: 20, step: 1, difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（带电粒子半径速度基础解）', fullScore: 7, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（多阶段复合场/碰撞压轴探究）', fullScore: 13, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '洛伦兹力圆周轨迹几何分析 / 电磁感应双棒复杂动力学', catalogChapterIds: []
    }
  ]),
  chem: Object.freeze([
    { qKey: 'chem_mcq_1_15', questionNo: '选择第1-15题', fullScore: 45, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '化学与生活、NA计算、元素周期律、电化学与离子平衡基础选择', catalogChapterIds: [] },
    {
      qKey: 'chem_subj_16_17', questionNo: '非选择第16-17题（工艺流程与实验）', fullScore: 28, step: 1, difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（流程除杂调pH、装置仪器固定术语）', fullScore: 18, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（陌生方程式配平与产率定量计算）', fullScore: 10, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '化工流程高频设问模板 / 实验准备防倒吸除杂检验', catalogChapterIds: []
    },
    {
      qKey: 'chem_subj_18_19', questionNo: '非选择第18-19题（原理与有机推断）', fullScore: 27, step: 1, difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（热化学盖斯定律/官能团名称反应类型）', fullScore: 14, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（平衡常数KP计算与同分异构体全枚举）', fullScore: 13, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '化学平衡转化率计算 / 陌生有机合成路线逆推', catalogChapterIds: []
    }
  ]),
  bio: Object.freeze([
    { qKey: 'bio_mcq_1_18', questionNo: '选择第1-18题', fullScore: 36, step: 2, difficultyTier: '基础送分', gaokaoKnowledgeTags: '细胞结构代谢、光合呼吸、遗传分子基础、免疫与生态高频选择', catalogChapterIds: [] },
    {
      qKey: 'bio_subj_19_21', questionNo: '非选择第19-21题（代谢/调节/生态）', fullScore: 42, step: 1, difficultyTier: '基础送分',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（教材黑体字术语概念直接填空）', fullScore: 26, step: 1, difficultyTier: '基础送分' },
        { subKey: 'q2', label: '第(2)问（实验对照思路与因果长句规范表述）', fullScore: 16, step: 1, difficultyTier: '中档必争' }
      ],
      gaokaoKnowledgeTags: '神经体液免疫调节通路 / 光合呼吸速率影响因素与生态能量流动', catalogChapterIds: []
    },
    {
      qKey: 'bio_subj_22', questionNo: '非选择第22题（遗传规律与育种计算）', fullScore: 22, step: 1, difficultyTier: '压轴拔高',
      subQuestions: [
        { subKey: 'q1', label: '第(1)问（显隐性及伴性遗传基础判断与基因型）', fullScore: 11, step: 1, difficultyTier: '中档必争' },
        { subKey: 'q2', label: '第(2)问（致死/连锁互换与压轴概率连乘）', fullScore: 11, step: 1, difficultyTier: '压轴拔高' }
      ],
      gaokaoKnowledgeTags: '孟德尔自由组合定律 / 系谱图概率推断与基因工程操作流程', catalogChapterIds: []
    }
  ])
});

const TIER_PRIORITY_ORDER = Object.freeze({
  '基础送分': 1,
  '中档必争': 2,
  '压轴拔高': 3
});

function snapScore(val, step = 1, maxScore = 100) {
  const s = Number(step || 1);
  const clamped = Math.max(0, Math.min(Number(maxScore || 100), Number(val || 0)));
  if (s === 0.5) return Math.round(clamped * 2) / 2;
  if (s === 1) return Math.round(clamped);
  const k = Math.round(clamped / s) * s;
  return Math.max(0, Math.min(maxScore, Number(k.toFixed(1))));
}

function formatHalfNum(val) {
  const r = Math.round(Number(val || 0) * 2) / 2;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function flattenSubjectQuestionSlots(subjectKey) {
  const qs = GAOKAO_QUESTION_GRAPH[subjectKey] || [];
  const slots = [];
  let order = 0;
  for (const q of qs) {
    const paperQuestionTitle = subjectKey === 'math' ? q.questionNo.split('（', 1)[0] : q.questionNo;
    if (Array.isArray(q.subQuestions) && q.subQuestions.length) {
      for (const sq of q.subQuestions) {
        const paperSubLabel = subjectKey === 'math' ? sq.label.split('（', 1)[0] : sq.label;
        order += 1;
        slots.push({
          slotId: `${q.qKey}__${sq.subKey}`,
          qKey: q.qKey,
          subKey: sq.subKey,
          questionNo: q.questionNo,
          subLabel: sq.label,
          displayTitle: `${q.questionNo} · ${sq.label}`,
          paperQuestionTitle,
          paperTitle: `${paperQuestionTitle} · ${paperSubLabel}`,
          questionFullScore: Number(q.fullScore || 0),
          fullScore: Number(sq.fullScore || 0),
          step: Number(sq.step || q.step || 1),
          difficultyTier: sq.difficultyTier || q.difficultyTier || '中档必争',
          gaokaoKnowledgeTags: q.gaokaoKnowledgeTags || '',
          catalogChapterIds: [...(q.catalogChapterIds || [])],
          order
        });
      }
    } else {
      order += 1;
      slots.push({
        slotId: q.qKey,
        qKey: q.qKey,
        subKey: '',
        questionNo: q.questionNo,
        subLabel: '',
        displayTitle: q.questionNo,
        paperQuestionTitle,
        paperTitle: paperQuestionTitle,
        questionFullScore: Number(q.fullScore || 0),
        fullScore: Number(q.fullScore || 0),
        step: Number(q.step || 1),
        difficultyTier: q.difficultyTier || '基础送分',
        gaokaoKnowledgeTags: q.gaokaoKnowledgeTags || '',
        catalogChapterIds: [...(q.catalogChapterIds || [])],
        order
      });
    }
  }
  return slots;
}

export function getEnrichedQuestionGraph(subjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'], catalogTree = null) {
  const list = Array.isArray(subjects) && subjects.length ? subjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const out = {};
  for (const sk of list) {
    const qs = GAOKAO_QUESTION_GRAPH[sk] || [];
    const subjTree = catalogTree?.[sk] || null;
    const chapMap = new Map((subjTree?.chapters || []).map(ch => [ch.chapterId, ch]));
    out[sk] = qs.map(q => {
      const catalogChapters = (q.catalogChapterIds || [])
        .map(cid => {
          const ch = chapMap.get(cid);
          if (!ch) return null;
          return {
            chapterId: ch.chapterId,
            chapterTitle: ch.title,
            nodeCount: (ch.items || []).length
          };
        })
        .filter(Boolean);
      const catalogNodeIds = [];
      for (const cid of (q.catalogChapterIds || [])) {
        const ch = chapMap.get(cid);
        if (ch) {
          for (const it of (ch.items || [])) catalogNodeIds.push(it.nodeId);
        }
      }
      return {
        ...q,
        catalogChapters,
        catalogNodeIds
      };
    });
  }
  return out;
}

export function getQuickTargetPresetByTotal(totalTarget = 450, comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
  const subjects = Array.isArray(comboSubjects) && comboSubjects.length
    ? [...new Set(comboSubjects.filter(k => GRAPH_SUBJECT_MAX_SCORES[k]))]
    : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const maxPossible = subjects.reduce((s, k) => s + (GRAPH_SUBJECT_MAX_SCORES[k] || 100), 0);
  const safeTotal = Math.max(120, Math.min(maxPossible, Math.round(Number(totalTarget || 450))));

  // 艺考生目标分档推荐各科配比（500分档约：语文105/数学78/英语92/政治79/历史75/地理71）
  const lowWeights = { cn: 0.240, math: 0.145, en: 0.165, politics: 0.155, hist: 0.150, geo: 0.145, phys: 0.140, chem: 0.145, bio: 0.150 };
  const midWeights = { cn: 0.210, math: 0.156, en: 0.184, politics: 0.158, hist: 0.150, geo: 0.142, phys: 0.145, chem: 0.150, bio: 0.155 };
  const highWeights = { cn: 0.200, math: 0.185, en: 0.195, politics: 0.146, hist: 0.140, geo: 0.134, phys: 0.155, chem: 0.150, bio: 0.150 };
  const wTable = safeTotal < 430 ? lowWeights : (safeTotal <= 530 ? midWeights : highWeights);

  const wSum = subjects.reduce((s, k) => s + (wTable[k] || 0.15), 0) || 1;
  const targets = {};
  const rems = {};
  let sum = 0;
  for (const k of subjects) {
    const maxS = GRAPH_SUBJECT_MAX_SCORES[k] || 100;
    const raw = Math.min(maxS, safeTotal * ((wTable[k] || 0.15) / wSum));
    targets[k] = Math.floor(raw);
    rems[k] = raw - targets[k];
    sum += targets[k];
  }
  let diff = safeTotal - sum;
  const order = [...subjects].sort((a, b) => rems[b] - rems[a]);
  while (diff > 0) {
    let moved = false;
    for (const k of order) {
      if (diff <= 0) break;
      const maxS = GRAPH_SUBJECT_MAX_SCORES[k] || 100;
      if (targets[k] < maxS) {
        targets[k] += 1;
        diff -= 1;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return targets;
}

/**
 * 第一层：根据单科目标分，按性价比优先级从易到难分配每个题号（及解答题各小问）的标准目标得分，严格守恒等于 subjectTargetScore
 */
export function computeLayer1QuestionTargets(subjectKey, subjectTargetScore, catalogTree = null) {
  const unit = subjectKey === 'en' ? 0.5 : 1;
  const slots = flattenSubjectQuestionSlots(subjectKey).map(s => ({
    ...s,
    layer1Target: 0
  }));
  const maxS = slots.reduce((sum, slot) => sum + slot.fullScore, 0) || GRAPH_SUBJECT_MAX_SCORES[subjectKey] || 100;
  const target = Math.max(0, Math.min(maxS, Number(subjectTargetScore || 0)));

  // 优先级：基础送分 -> 中档必争 -> 压轴拔高；同级内部主观大题第(1)问与稳定模块优先
  const orderedIndices = slots
    .map((s, idx) => ({ s, idx }))
    .sort((a, b) => {
      const pa = TIER_PRIORITY_ORDER[a.s.difficultyTier] || 2;
      const pb = TIER_PRIORITY_ORDER[b.s.difficultyTier] || 2;
      if (pa !== pb) return pa - pb;
      return a.s.order - b.s.order;
    })
    .map(x => x.idx);

  let remaining = Number(target.toFixed(1));
  const roundAdd = v => (subjectKey === 'en' ? Math.round(v * 2) / 2 : Math.round(v));

  // 第一轮：按每题阶梯 step 从易到难逐步填满（不超单题满分）
  for (const idx of orderedIndices) {
    if (remaining <= 1e-6) break;
    const slot = slots[idx];
    const step = Number(slot.step || 1);
    const affordable = Math.floor((remaining + 1e-6) / step) * step;
    const take = Math.min(slot.fullScore, affordable);
    if (take > 0) {
      slot.layer1Target = Number(take.toFixed(1));
      remaining = Number((remaining - take).toFixed(1));
    }
  }

  // 第二轮：如果因为选填固定 3分/5分步长残留零头（如 +1分/+2分），优先填入按1分制给分的主观题/作文保底问（严格守恒到零误差）
  if (remaining > 1e-6) {
    const fineIndices = orderedIndices.filter(idx => Number(slots[idx].step || 1) <= 1.5 || slots[idx].subKey);
    for (const idx of [...fineIndices, ...orderedIndices]) {
      if (remaining <= 1e-6) break;
      const slot = slots[idx];
      const room = Number((slot.fullScore - slot.layer1Target).toFixed(1));
      if (room <= 0) continue;
      const add = Math.min(room, roundAdd(remaining));
      if (add > 0) {
        slot.layer1Target = Number((slot.layer1Target + add).toFixed(1));
        remaining = Number((remaining - add).toFixed(1));
      }
    }
  }

  // 第三轮微调整数/0.5分守恒兜底：若客观题满额而微调导致差 0.5/1 分，在步长允许的主观题上补齐或调减
  const sumNow = Number(slots.reduce((s, x) => s + x.layer1Target, 0).toFixed(1));
  let residual = Number((target - sumNow).toFixed(1));
  if (Math.abs(residual) >= unit - 1e-6) {
    for (const idx of orderedIndices) {
      if (Math.abs(residual) < unit - 1e-6) break;
      const slot = slots[idx];
      if (residual > 0 && slot.layer1Target + unit <= slot.fullScore + 1e-6) {
        const delta = Math.min(residual, slot.fullScore - slot.layer1Target);
        slot.layer1Target = Number((slot.layer1Target + delta).toFixed(1));
        residual = Number((residual - delta).toFixed(1));
      } else if (residual < 0 && slot.layer1Target >= Math.abs(residual)) {
        const delta = Math.min(slot.layer1Target, Math.abs(residual));
        slot.layer1Target = Number((slot.layer1Target - delta).toFixed(1));
        residual = Number((residual + delta).toFixed(1));
      }
    }
  }

  // 汇总回题目级与章节级
  const rawQuestions = GAOKAO_QUESTION_GRAPH[subjectKey] || [];
  const chapMap = new Map((catalogTree?.[subjectKey]?.chapters || []).map(ch => [ch.chapterId, ch]));
  const slotById = new Map(slots.map(s => [s.slotId, s]));

  const mustPassChapterIds = new Set();
  const droppedChapterIds = new Set();

  const questions = rawQuestions.map(q => {
    const subRows = Array.isArray(q.subQuestions) && q.subQuestions.length
      ? q.subQuestions.map(sq => slotById.get(`${q.qKey}__${sq.subKey}`)).filter(Boolean)
      : [slotById.get(q.qKey)].filter(Boolean);
    const targetSum = Number(subRows.reduce((s, r) => s + Number(r.layer1Target || 0), 0).toFixed(1));
    const droppedSubs = subRows.filter(r => r.layer1Target <= 0).map(r => r.subLabel || q.questionNo);
    const activeCids = q.catalogChapterIds || [];
    if (targetSum > 0) activeCids.forEach(cid => mustPassChapterIds.add(cid));
    else activeCids.forEach(cid => droppedChapterIds.add(cid));

    return {
      ...q,
      layer1Target: targetSum,
      isFullDropped: targetSum <= 0,
      droppedSubs,
      slots: subRows,
      catalogChapters: activeCids.map(cid => {
        const ch = chapMap.get(cid);
        return ch ? { chapterId: cid, chapterTitle: ch.title, nodeCount: (ch.items || []).length } : { chapterId: cid, chapterTitle: cid, nodeCount: 0 };
      })
    };
  });

  const activeDesc = questions
    .filter(q => q.layer1Target > 0)
    .map(q => {
      if (Array.isArray(q.subQuestions) && q.subQuestions.length && q.droppedSubs.length) {
        const kept = q.slots.filter(s => s.layer1Target > 0).map(s => `${s.subLabel.replace(/（.*?）/g, '')}(${formatHalfNum(s.layer1Target)}分)`).join('+');
        return `${q.questionNo}[${kept}]`;
      }
      return `${q.questionNo}(${formatHalfNum(q.layer1Target)}分)`;
    });

  const mustPassFormulaText = activeDesc.length
    ? `${activeDesc.join(' + ')} = 锁定 ${formatHalfNum(target)}+ 分`
    : `基础保底 = ${formatHalfNum(target)} 分`;

  const droppedList = [];
  for (const q of questions) {
    if (q.layer1Target <= 0) {
      droppedList.push(`${q.questionNo}(${q.fullScore}分)`);
    } else if (q.droppedSubs.length) {
      droppedList.push(`${q.questionNo}${q.droppedSubs.map(x => x.replace(/（.*?）/g, '')).join('/')}`);
    }
  }
  const droppedQuestionText = droppedList.length
    ? `明确舍弃得 0 分：${droppedList.join('、')}`
    : '目标冲刺高分档：全卷各题号全面覆盖无舍弃';

  return {
    subjectKey,
    fullScore: maxS,
    targetScore: Number(slots.reduce((s, x) => s + x.layer1Target, 0).toFixed(1)),
    questions,
    slots,
    mustPassFormulaText,
    droppedQuestionText,
    mustPassChapterIds: [...mustPassChapterIds],
    droppedChapterIds: [...droppedChapterIds].filter(cid => !mustPassChapterIds.has(cid))
  };
}

export function estimateDefaultQuestionStarts(subjectKey, subjectBaselineScore = 50) {
  const maxS = GRAPH_SUBJECT_MAX_SCORES[subjectKey] || 100;
  const safeBase = Math.max(0, Math.min(maxS, Number(subjectBaselineScore || 0)));
  const l1 = computeLayer1QuestionTargets(subjectKey, safeBase, null);
  const out = {};
  for (const sl of l1.slots) {
    out[sl.slotId] = Number(sl.layer1Target || 0);
  }
  return out;
}

/**
 * 基于“个人目标得分 vs 起步摸底得分”严格判灯：
 *  - target === 0 -> ⚪ 战略放弃 (D)
 *  - start >= target (且 target > 0) -> 🟢 巩固保分 (A)
 *  - start === 0 && target > 0 (或大题净缺口 >= 60% 满分) -> 🔴 重点攻克 (C)
 *  - 0 < start < target -> 🟡 强化抢分 (B)
 */
export function classifyQuestionSlotLamp(startScore, personalTarget, fullScore = 5) {
  const start = Math.max(0, Number(startScore || 0));
  const target = Math.max(0, Number(personalTarget || 0));
  const full = Math.max(1, Number(fullScore || 5));

  if (target <= 0) {
    return { light: 'gray', icon: '⚪', grade: 'D', tag: '战略放弃' };
  }
  if (start >= target) {
    return { light: 'green', icon: '🟢', grade: 'A', tag: '巩固保分' };
  }
  if (start <= 0 || (full >= 10 && (target - start) >= Math.ceil(full * 0.6))) {
    return { light: 'red', icon: '🔴', grade: 'C', tag: '重点攻克' };
  }
  return { light: 'yellow', icon: '🟡', grade: 'B', tag: '强化抢分' };
}

/**
 * 两层题号级目标与起步诊断核心函数：
 *  Layer 1（通用标准目标拆解） + Layer 2（学生题号级起步摸底 + 个人微调目标） -> 驱动消灯总表 & 动态日历
 */
export function computeTwoLayerDiagnosis({
  subjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  subjectTargets = {},
  subjectBaselines = {},
  studentQuestionStarts = null,
  studentQuestionTargetOverrides = null,
  catalogTree = null
} = {}) {
  const cleanSubjects = (Array.isArray(subjects) && subjects.length ? subjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'])
    .filter(k => GRAPH_SUBJECT_MAX_SCORES[k]);

  const rawStartsObj = studentQuestionStarts && typeof studentQuestionStarts === 'object' ? studentQuestionStarts : {};
  const rawOverridesObj = studentQuestionTargetOverrides && typeof studentQuestionTargetOverrides === 'object' ? studentQuestionTargetOverrides : {};

  let hasDetailedStart = false;
  let hasPersonalTargetOverrides = false;

  const bySubject = {};
  const outBaselines = {};
  const outTargets = {};
  const derivedChapters = {};
  const chapterGradesAcc = {}; // chapterId -> Set(grade)

  const totals = {
    fullScoreTotal: 0,
    startTotal: 0,
    layer1TargetTotal: 0,
    personalTargetTotal: 0,
    gainTotal: 0,
    greenSlots: 0,
    yellowSlots: 0,
    redSlots: 0,
    graySlots: 0
  };

  for (const sk of cleanSubjects) {
    const maxS = GRAPH_SUBJECT_MAX_SCORES[sk] || 100;
    const subjStartsMap = rawStartsObj[sk] && typeof rawStartsObj[sk] === 'object' ? rawStartsObj[sk] : {};
    const subjOverridesMap = rawOverridesObj[sk] && typeof rawOverridesObj[sk] === 'object' ? rawOverridesObj[sk] : {};
    const subjHasDetailedStart = Object.keys(subjStartsMap).some(k => Number.isFinite(Number(subjStartsMap[k])));
    if (subjHasDetailedStart) hasDetailedStart = true;

    const baseInput = Number(subjectBaselines?.[sk] ?? Math.round(maxS * 0.45));
    const defaultStarts = estimateDefaultQuestionStarts(sk, baseInput);

    const targetInput = Number(subjectTargets?.[sk] ?? Math.min(maxS, Math.round(baseInput + 15)));
    const l1 = computeLayer1QuestionTargets(sk, targetInput, catalogTree);

    const slots = [];
    let startSum = 0;
    let l1Sum = 0;
    let personalSum = 0;
    const lampCounts = { green: 0, yellow: 0, red: 0, gray: 0 };
    let subjHasOverride = false;

    for (const s of l1.slots) {
      const hasS = subjStartsMap[s.slotId] !== undefined && subjStartsMap[s.slotId] !== null && subjStartsMap[s.slotId] !== '' && Number.isFinite(Number(subjStartsMap[s.slotId]));
      const startScore = hasS
        ? snapScore(subjStartsMap[s.slotId], s.step === 0.5 || sk === 'en' ? 0.5 : 1, s.fullScore)
        : Number(defaultStarts[s.slotId] || 0);

      const hasO = subjOverridesMap[s.slotId] !== undefined && subjOverridesMap[s.slotId] !== null && subjOverridesMap[s.slotId] !== '' && Number.isFinite(Number(subjOverridesMap[s.slotId]));
      const personalTarget = hasO
        ? snapScore(subjOverridesMap[s.slotId], s.step === 0.5 || sk === 'en' ? 0.5 : 1, s.fullScore)
        : Number(s.layer1Target || 0);
      if (hasO && Math.abs(personalTarget - s.layer1Target) > 1e-6) {
        subjHasOverride = true;
        hasPersonalTargetOverrides = true;
      }

      const lamp = classifyQuestionSlotLamp(startScore, personalTarget, s.fullScore);
      lampCounts[lamp.light] += 1;

      startSum += startScore;
      l1Sum += s.layer1Target;
      personalSum += personalTarget;

      for (const cid of (s.catalogChapterIds || [])) {
        if (!chapterGradesAcc[cid]) chapterGradesAcc[cid] = [];
        chapterGradesAcc[cid].push(lamp.grade);
      }

      slots.push({
        ...s,
        startScore,
        personalTarget,
        isOverridden: hasO && Math.abs(personalTarget - s.layer1Target) > 1e-6,
        gapScore: Number(Math.max(0, personalTarget - startScore).toFixed(1)),
        ...lamp
      });
    }

    startSum = Number(startSum.toFixed(1));
    l1Sum = Number(l1Sum.toFixed(1));
    personalSum = Number(personalSum.toFixed(1));
    const gainTotal = Number(Math.max(0, personalSum - startSum).toFixed(1));

    outBaselines[sk] = Math.round(startSum);
    outTargets[sk] = Math.round(personalSum);

    totals.fullScoreTotal += maxS;
    totals.startTotal += startSum;
    totals.layer1TargetTotal += l1Sum;
    totals.personalTargetTotal += personalSum;
    totals.greenSlots += lampCounts.green;
    totals.yellowSlots += lampCounts.yellow;
    totals.redSlots += lampCounts.red;
    totals.graySlots += lampCounts.gray;

    // 题号级汇总反推第 3/4/5 列策略文本
    const slotMap = new Map(slots.map(x => [x.slotId, x]));
    const qRows = l1.questions.map(q => {
      const qSlots = q.slots.map(sl => slotMap.get(sl.slotId)).filter(Boolean);
      const qStart = Number(qSlots.reduce((acc, x) => acc + x.startScore, 0).toFixed(1));
      const qL1 = Number(qSlots.reduce((acc, x) => acc + x.layer1Target, 0).toFixed(1));
      const qPersonal = Number(qSlots.reduce((acc, x) => acc + x.personalTarget, 0).toFixed(1));
      const lamp = classifyQuestionSlotLamp(qStart, qPersonal, q.fullScore);
      return {
        ...q,
        slots: qSlots,
        startScore: qStart,
        layer1Target: qL1,
        personalTarget: qPersonal,
        ...lamp
      };
    });

    const activeDesc = qRows
      .filter(q => q.personalTarget > 0)
      .map(q => {
        if (Array.isArray(q.subQuestions) && q.subQuestions.length) {
          const keptSubs = q.slots.filter(sl => sl.personalTarget > 0);
          if (keptSubs.length && keptSubs.length < q.slots.length) {
            return `${q.questionNo}[${keptSubs.map(sl => `${sl.subLabel.replace(/（.*?）/g, '')}(${formatHalfNum(sl.personalTarget)}分)`).join('+')}]`;
          }
        }
        return `${q.questionNo}(${formatHalfNum(q.personalTarget)}分)`;
      });
    const mustPassFormulaText = activeDesc.length
      ? `${activeDesc.join(' + ')} = 锁定 ${formatHalfNum(personalSum)}+ 分`
      : `基础保底 = ${formatHalfNum(personalSum)} 分`;

    const droppedList = [];
    for (const q of qRows) {
      if (q.personalTarget <= 0) {
        droppedList.push(`${q.questionNo}(${q.fullScore}分)`);
      } else {
        const dSubs = q.slots.filter(sl => sl.personalTarget <= 0);
        if (dSubs.length) {
          droppedList.push(`${q.questionNo}${dSubs.map(sl => sl.subLabel.replace(/（.*?）/g, '')).join('/')}`);
        }
      }
    }
    const droppedQuestionText = droppedList.length
      ? `明确舍弃得 0 分：${droppedList.join('、')}`
      : '目标冲刺高分档：全卷各题号全面覆盖无舍弃';

    bySubject[sk] = {
      subjectKey: sk,
      subjectLabel: GRAPH_SUBJECT_LABELS[sk] || sk,
      fullScore: maxS,
      startTotal: startSum,
      layer1TargetTotal: l1Sum,
      personalTargetTotal: personalSum,
      gainTotal,
      hasDetailedStart: subjHasDetailedStart,
      hasPersonalOverride: subjHasOverride,
      lampCounts,
      questions: qRows,
      slots,
      mustPassFormulaText,
      droppedQuestionText
    };
  }

  // 根据各题关联章节的所有题号灯色推导章节定级：只要有 C(红灯) 则 C，其次 B(黄灯)，再 A(绿灯)，全部 D 才标 D(战略放弃)
  for (const [cid, grades] of Object.entries(chapterGradesAcc)) {
    const set = new Set(grades);
    if (set.has('C')) derivedChapters[cid] = 'C';
    else if (set.has('B')) derivedChapters[cid] = 'B';
    else if (set.has('A')) derivedChapters[cid] = 'A';
    else if (set.has('D')) derivedChapters[cid] = 'D';
  }

  totals.startTotal = Number(totals.startTotal.toFixed(1));
  totals.layer1TargetTotal = Number(totals.layer1TargetTotal.toFixed(1));
  totals.personalTargetTotal = Number(totals.personalTargetTotal.toFixed(1));
  totals.gainTotal = Number(Math.max(0, totals.personalTargetTotal - totals.startTotal).toFixed(1));

  return {
    bySubject,
    totals,
    subjectBaselines: outBaselines,
    subjectTargets: outTargets,
    derivedNodeMastery: {
      chapters: derivedChapters,
      nodes: {}
    },
    hasDetailedStart,
    hasPersonalTargetOverrides
  };
}
