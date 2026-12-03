/* ==========================================================================
   Independent Mock Data Layer (Pre-Codex API Contract)
   --------------------------------------------------------------------------
   ALL mock payloads carry `_isMock: true` and `_mockNotice` so the UI always
   labels simulated results explicitly and never disguises them as real AI or
   server-verified diagnostics.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = global.EduPlatform = global.EduPlatform || {};

  var CATALOG = {
    subjects: {
      math: { key: 'math', name: '初中数学', short: '数学', icon: '∑', color: '#1d63eb' },
      english: { key: 'english', name: '初中英语', short: '英语', icon: 'Aa', color: '#0d9488' }
    },
    grades: [
      { key: '7', name: '七年级' },
      { key: '8', name: '八年级' },
      { key: '9', name: '九年级' }
    ],
    semesters: [
      { key: 'shang', name: '上学期' },
      { key: 'xia', name: '下学期' },
      { key: 'all', name: '全学年' }
    ],
    modules: {
      math: {
        '7shang': {
          name: '七上·数学', grade: '7', semester: 'shang',
          chapters: {
            youlishu: { name: '有理数与运算', kps: ['正负数与数轴', '绝对值与相反数', '有理数混合运算'] },
            zhengshi: { name: '整式加减', kps: ['单项式与多项式', '合并同类项与去括号'] },
            fangcheng1: { name: '一元一次方程', kps: ['解一元一次方程', '方程实际应用'] }
          }
        },
        '7xia': {
          name: '七下·数学', grade: '7', semester: 'xia',
          chapters: {
            pingxing: { name: '相交线与平行线', kps: ['平行线判定与性质', '平移与几何说理'] },
            shishu: { name: '实数', kps: ['平方根与立方根', '无理数与实数运算'] },
            eryuan: { name: '二元一次方程组', kps: ['消元法解方程组', '方案与配套应用题'] }
          }
        },
        '8shang': {
          name: '八上·数学', grade: '8', semester: 'shang',
          chapters: {
            sanjiaoxing: { name: '三角形', kps: ['三角形三边关系', '内角和与外角性质'] },
            quandeng: { name: '全等三角形', kps: ['全等判定(SSS/SAS/ASA/AAS)', '倍长中线与截长补短'] },
            zhouduichen: { name: '轴对称与坐标', kps: ['轴对称坐标变换', '等腰三角形分类讨论'] },
            yinshi: { name: '整式乘法与因式分解', kps: ['乘法公式(平方差/完全平方)', '提公因式与公式法因式分解'] }
          }
        },
        '8xia': {
          name: '八下·数学', grade: '8', semester: 'xia',
          chapters: {
            ercigenshi: { name: '二次根式', kps: ['二次根式有意义条件', '二次根式化简与运算'] },
            gougu: { name: '勾股定理', kps: ['勾股定理与逆定理', '折叠与最短路径'] },
            yicihanshu: { name: '一次函数', kps: ['一次函数图像与性质', '一次函数与几何综合'] }
          }
        },
        '9shang': {
          name: '九上·数学', grade: '9', semester: 'shang',
          chapters: {
            erci_eq: { name: '一元二次方程', kps: ['求根公式与配方法', '判别式与韦达定理'] },
            erci_fn: { name: '二次函数', kps: ['顶点式与图像性质', '二次函数与最值压轴'] },
            yuan: { name: '圆', kps: ['垂径定理与圆周角', '切线判定与弧长扇形'] }
          }
        },
        '9xia': {
          name: '九下·数学', grade: '9', semester: 'xia',
          chapters: {
            xiangsi: { name: '相似三角形', kps: ['相似判定与比例线段', '相似综合模型'] },
            sanjiao_fn: { name: '锐角三角函数', kps: ['正弦余弦正切计算', '解直角三角形应用'] }
          }
        }
      },
      english: {
        '7shang': {
          name: '七上·英语', grade: '7', semester: 'shang',
          chapters: {
            e_vocab7a: { name: '核心词汇与词性基础', kps: ['高频名词单复数', '代词与介词搭配'] },
            e_tense7a: { name: '一般现在时与句型', kps: ['be动词与实义动词', 'There be 句型'] }
          }
        },
        '7xia': {
          name: '七下·英语', grade: '7', semester: 'xia',
          chapters: {
            e_tense7b: { name: '现在进行与一般过去时', kps: ['动词过去式规则与不规则', '祈使句与情态动词'] },
            e_read7b: { name: '基础阅读细节定位', kps: ['事实细节查找', '词义猜测入门'] }
          }
        },
        '8shang': {
          name: '八上·英语', grade: '8', semester: 'shang',
          chapters: {
            e_grammar8a: { name: '比较级与不定式语法', kps: ['形容词副词比较级最高级', '动词不定式与宾语从句入门'] },
            e_clause8a: { name: '条件与让步状语从句', kps: ['if主将从现条件句', 'although/though让步从句'] },
            e_cloze8a: { name: '语篇完形与语境推理', kps: ['上下文逻辑衔接', '固定短语辨析'] },
            e_read8a: { name: '阅读理解主旨与推断', kps: ['主旨大意归纳', '作者意图与推理判断'] }
          }
        },
        '8xia': {
          name: '八下·英语', grade: '8', semester: 'xia',
          chapters: {
            e_perf8b: { name: '现在完成时与延续动词', kps: ['have/has done 与 for/since', '过去完成与时间状语'] },
            e_voice8b: { name: '被动语态入门', kps: ['一般现在/过去时被动语态', '非谓语基础辨析'] }
          }
        },
        '9shang': {
          name: '九上·英语', grade: '9', semester: 'shang',
          chapters: {
            e_clause9a: { name: '宾语从句与定语从句', kps: ['宾语从句语序与时态呼应', 'that/which/who定语从句'] },
            e_passive9a: { name: '复合被动与情态推测', kps: ['含情态动词的被动语态', 'must/might/can\'t推测'] }
          }
        },
        '9xia': {
          name: '九下·英语', grade: '9', semester: 'xia',
          chapters: {
            e_zhongkao: { name: '中考阅读与书面表达', kps: ['长难句拆解与七选五', '书面表达高级衔接句式'] }
          }
        }
      }
    }
  };

  // Interactive online diagnostic questions (real local scoring on client, mock question bank)
  var SCREENING_QUESTIONS = [
    {
      id: 'sq_m1', subject: 'math', grade: '8', chapter: '三角形', kp: '三角形三边关系',
      diff: '基础', qtype: '选择', maxScore: 4,
      stem: '下列长度的三条线段，能组成三角形的是（    ）',
      options: ['A. $2, 3, 5$', 'B. $3, 4, 8$', 'C. $4, 5, 6$', 'D. $1, 2, 4$'],
      answer: 2,
      explain: '三角形任意两边之和大于第三边：$4 + 5 = 9 > 6$，其余选项均不满足。'
    },
    {
      id: 'sq_m2', subject: 'math', grade: '8', chapter: '整式乘法与因式分解', kp: '乘法公式(平方差/完全平方)',
      diff: '基础', qtype: '选择', maxScore: 4,
      stem: '把多项式 $x^2 - 6x + 9$ 分解因式，结果正确的是（    ）',
      options: ['A. $(x - 3)(x + 3)$', 'B. $(x - 3)^2$', 'C. $(x + 3)^2$', 'D. $x(x - 6) + 9$'],
      answer: 1,
      explain: '符合完全平方公式 $a^2 - 2ab + b^2 = (a - b)^2$，其中 $a=x, b=3$。'
    },
    {
      id: 'sq_m3', subject: 'math', grade: '8', chapter: '全等三角形', kp: '全等判定(SSS/SAS/ASA/AAS)',
      diff: '中档', qtype: '选择', maxScore: 5,
      stem: '如图，已知 $AB = AC$，$AD \\perp BC$ 于点 $D$，则判定 $\\triangle ABD \\cong \\triangle ACD$ 最直接的依据是（    ）',
      options: ['A. $SSA$', 'B. $HL$', 'C. $AAA$', 'D. 无法判定'],
      answer: 1,
      explain: '在 $Rt\\triangle ABD$ 与 $Rt\\triangle ACD$ 中，斜边 $AB = AC$ 且公共直角边 $AD = AD$，满足 $HL$ 定理。'
    },
    {
      id: 'sq_m4', subject: 'math', grade: '8', chapter: '二次根式', kp: '二次根式有意义条件',
      diff: '中档', qtype: '选择', maxScore: 5,
      stem: '若二次根式 $\\sqrt{2x - 4}$ 在实数范围内有意义，则 $x$ 的取值范围是（    ）',
      options: ['A. $x > 2$', 'B. $x \\geq 2$', 'C. $x \\leq 2$', 'D. $x \\neq 2$'],
      answer: 1,
      explain: '被开方数非负：$2x - 4 \\geq 0 \\implies x \\geq 2$。'
    },
    {
      id: 'sq_m5', subject: 'math', grade: '9', chapter: '一元二次方程', kp: '求根公式与配方法',
      diff: '压轴', qtype: '选择', maxScore: 6,
      stem: '一元二次方程 $2x^2 - 5x + 2 = 0$ 使用求根公式 $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ 求解，判别式 $\\Delta$ 与两根分别是（    ）',
      options: [
        'A. $\\Delta = 9$，$x_1 = 2, x_2 = \\frac{1}{2}$',
        'B. $\\Delta = 41$，$x_1 = 2, x_2 = \\frac{1}{2}$',
        'C. $\\Delta = 9$，$x_1 = -2, x_2 = -\\frac{1}{2}$',
        'D. $\\Delta = 1$，$x_1 = 1, x_2 = 2$'
      ],
      answer: 0,
      explain: '$\\Delta = (-5)^2 - 4 \\times 2 \\times 2 = 25 - 16 = 9$，代入公式得 $x = \\frac{5 \\pm 3}{4}$，即 $2$ 与 $\\frac{1}{2}$。'
    },
    {
      id: 'sq_e1', subject: 'english', grade: '8', chapter: '条件与让步状语从句', kp: 'if主将从现条件句',
      diff: '基础', qtype: '单选', maxScore: 4,
      stem: 'If it ____ tomorrow, our offline coaching class will move from the playground to Room 302.',
      options: ['A. rain', 'B. rains', 'C. will rain', 'D. rained'],
      answer: 1,
      explain: 'if 引导的条件状语从句遵循「主将从现」，主句用 will move，从句主语 it 为第三人称单数，故填 rains。'
    },
    {
      id: 'sq_e2', subject: 'english', grade: '9', chapter: '宾语从句与定语从句', kp: '宾语从句语序与时态呼应',
      diff: '中档', qtype: '单选', maxScore: 4,
      stem: '— Could you tell me ____?\n— Sure, at 9:00 a.m. every Tuesday to Sunday.',
      options: [
        'A. when does the museum open',
        'B. when the museum opens',
        'C. where the museum opens',
        'D. when will the museum open'
      ],
      answer: 1,
      explain: '宾语从句必须使用陈述语序（主语 + 谓语），且回答为时间状语，故选 when the museum opens。'
    },
    {
      id: 'sq_e3', subject: 'english', grade: '8', chapter: '比较级与不定式语法', kp: '形容词副词比较级最高级',
      diff: '中档', qtype: '单选', maxScore: 4,
      stem: 'The ____ you review your wrong-question cards, the ____ mistakes you will make in the retest.',
      options: [
        'A. more carefully; fewer',
        'B. more careful; less',
        'C. most carefully; fewest',
        'D. more carefully; less'
      ],
      answer: 0,
      explain: '“the + 比较级，the + 比较级”结构。修饰动词 review 用副词比较级 more carefully；mistakes 为可数名词复数，用 fewer。'
    },
    {
      id: 'sq_e4', subject: 'english', grade: '8', chapter: '阅读理解主旨与推断', kp: '作者意图与推理判断',
      diff: '压轴', qtype: '阅读推断', maxScore: 6,
      stem: '短文节选："Instead of doing 50 random problems blindly, Lin Tao spent 15 minutes labeling why he lost points on two geometry proofs, and then explained them aloud to his tutor." What can we infer about Lin Tao\'s method?',
      options: [
        'A. He prefers memorizing answers over understanding proofs.',
        'B. Targeted reflection and oral explanation improved his efficiency.',
        'C. He stopped doing homework before the offline tutoring session.',
        'D. He thinks 50 problems a day is too few for eighth graders.'
      ],
      answer: 1,
      explain: '文中强调 Lin Tao 用精准错因归因和向辅导老师口头讲解（费曼输出）替代盲目刷题，对应 B 选项。'
    }
  ];

  // Mock AI Paper OCR templates (with deliberate items flagged for human review)
  var MOCK_PAPER_OCR = {
    math: {
      _isMock: true,
      _mockNotice: '模拟 AI 题干识别结果（Demo Mock），未接入真实视觉模型，严禁作为真实诊断依据，须由人工逐题核对。',
      examName: '八年级（上）数学期中局部样卷（Mock 识别）',
      questions: [
        {
          uid: 'mp_1', no: '1', subject: 'math', chapter: '三角形', kp: '三角形三边关系',
          qtype: '选择', diff: '基础', maxScore: 3, confidence: 'high',
          stem: '判断长度 $2,3,5$ / $3,4,8$ / $4,5,6$ 能否构成三角形',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'mp_2', no: '2', subject: 'math', chapter: '轴对称与坐标', kp: '轴对称坐标变换',
          qtype: '选择', diff: '基础', maxScore: 3, confidence: 'high',
          stem: '点 $A(2,-3)$ 关于 $y$ 轴对称的点坐标求解',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'mp_3', no: '3', subject: 'math', chapter: '整式乘法与因式分解', kp: '乘法公式(平方差/完全平方)',
          qtype: '填空', diff: '中档', maxScore: 4, confidence: 'medium',
          stem: '分解因式：$x^2 - 6x + 9$（识别置信度中等，请核对符号）',
          needsReview: true, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'mp_4', no: '4', subject: 'math', chapter: '全等三角形', kp: '全等判定(SSS/SAS/ASA/AAS)',
          qtype: '证明', diff: '中档', maxScore: 8, confidence: 'high',
          stem: '已知 $AB=AC, AD \\perp BC$，求证 $\\triangle ABD \\cong \\triangle ACD$',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'mp_5', no: '5', subject: 'math', chapter: '二次根式', kp: '二次根式有意义条件',
          qtype: '计算', diff: '待确认', maxScore: null, confidence: 'low',
          stem: '卷面未印明满分；含 $\\sqrt{2x-4}$ 范围及 $x=10$ 代入求值（请人工确认难度与满分）',
          needsReview: true, reviewed: false, judge: null, actualScore: null
        }
      ]
    },
    english: {
      _isMock: true,
      _mockNotice: '模拟 AI 题干识别结果（Demo Mock），未接入真实视觉模型，严禁作为真实诊断依据，须由人工逐题核对。',
      examName: '八年级（上）英语期中局部样卷（Mock 识别）',
      questions: [
        {
          uid: 'ep_1', no: '1', subject: 'english', chapter: '宾语从句与定语从句', kp: '宾语从句语序与时态呼应',
          qtype: '单选', diff: '中档', maxScore: 2, confidence: 'high',
          stem: 'Could you please tell me ____ the science museum opens?',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'ep_2', no: '2', subject: 'english', chapter: '被动语态入门', kp: '一般现在/过去时被动语态',
          qtype: '单选', diff: '中档', maxScore: 2, confidence: 'medium',
          stem: 'The robot ____ by the junior high students won first prize.（请核对是否归入非谓语或被动语态）',
          needsReview: true, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'ep_3', no: '3', subject: 'english', chapter: '条件与让步状语从句', kp: 'if主将从现条件句',
          qtype: '单选', diff: '基础', maxScore: 2, confidence: 'high',
          stem: 'If it ____ tomorrow, our offline study camp will move to Room 302.',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'ep_4', no: '4', subject: 'english', chapter: '条件与让步状语从句', kp: 'although/though让步从句',
          qtype: '语法填空', diff: '基础', maxScore: 4, confidence: 'high',
          stem: '识别句子中的让步状语从句引导词（although 与 but 不能连用）',
          needsReview: false, reviewed: false, judge: null, actualScore: null
        },
        {
          uid: 'ep_5', no: '5', subject: 'english', chapter: '阅读理解主旨与推断', kp: '作者意图与推理判断',
          qtype: '阅读简答', diff: '待确认', maxScore: 6, confidence: 'low',
          stem: 'Why did Lin Tao review his mistake notebook before the retest?（简答评分标准请老师核对）',
          needsReview: true, reviewed: false, judge: null, actualScore: null
        }
      ]
    }
  };

  // Today's Mastery Pack (Explanation + Flashcards + Targeted Practice)
  var MASTERY_PACK = {
    _isMock: true,
    _mockNotice: '今日通关包示例教研内容为 Mock 演示包；你的记背状态与练习得分由前端本地实时计算保存。',
    dateLabel: '今日通关任务 · 预计 22 分钟',
    offlineSessionNote: '周六 14:30 线下辅导教室 B204 将针对本包「红标薄弱点」进行 25 分钟面对面过关抽查。',
    teacherNote: '【示例指导语】先独立完成要点讲解与记背卡回想，做靶向练习时写出关键变形步骤；周六面授重点抽查二次根式非负条件与从句语序。',
    topics: [
      {
        id: 'pack_math_quad',
        subject: 'math',
        title: '数学攻坚 · 二次根式与因式分解防错',
        kpTags: ['二次根式有意义条件', '乘法公式(平方差/完全平方)', '全等判定(SSS/SAS/ASA/AAS)'],
        estimatedMin: 12,
        onlineModeHint: '线上微课 6 分钟 + 3 张核心记背卡 + 3 题靶向过关',
        offlineModeHint: '线下辅导带练重点：口述判定依据，手写跳步检查',
        explanations: [
          {
            title: '一、二次根式有意义的双重防线',
            body: '面对形如 $\\frac{\\sqrt{2x - 4}}{x - 3}$ 的代数式时，必须同时检查两处限制：被开方数非负，且分母不为零。',
            formula: '$$2x - 4 \\geq 0 \\quad \\text{且} \\quad x - 3 \\neq 0 \\implies x \\geq 2 \\text{ 且 } x \\neq 3$$',
            onlineTip: '线上做选择/填空时，先在草稿纸画数轴标出空心点与实心点，避免边界丢等号。',
            offlineTip: '线下辅导课衔接自查：课前请先在草稿本圈出题干中的「分母」与「偶次根号」两处限制，面授课堂上向老师口述步骤。'
          },
          {
            title: '二、完全平方公式符号陷阱排查',
            body: '因式分解 $a^2 \\pm 2ab + b^2 = (a \\pm b)^2$ 时，务必检查中间项系数是否为 $2ab$，且首尾平方项同号。',
            formula: '$$x^2 - 6x + 9 = x^2 - 2 \\cdot x \\cdot 3 + 3^2 = (x - 3)^2$$',
            onlineTip: '先拆括号再反向展开验算一次，3 秒即可拦截 80% 的符号错误。',
            offlineTip: '线下辅导课衔接自查：背熟三步自检口诀——先提公因式，再套平方差/完全平方，最后检查括号内能否继续分解。'
          }
        ],
        flashcards: [
          {
            id: 'fc_m1',
            tag: '公式防错',
            front: '二次根式 $\\sqrt{a}$ 有意义的条件是什么？若 $\\sqrt{a^2}$ 化简，等于 $a$ 吗？',
            back: '$\\sqrt{a}$ 有意义需满足 $a \\geq 0$；$\\sqrt{a^2} = |a|$，不一定等于 $a$（当 $a < 0$ 时等于 $-a$）！'
          },
          {
            id: 'fc_m2',
            tag: '几何模型',
            front: '判定两个直角三角形全等，除了 $SSS, SAS, ASA, AAS$，还有哪一条专属定理？',
            back: '$HL$ 定理：斜边（$H$）和一条直角边（$L$）对应相等的两个直角三角形全等。切记 $SSA$ 不能判定一般三角形全等！'
          },
          {
            id: 'fc_m3',
            tag: '公式记忆',
            front: '一元二次方程 $ax^2 + bx + c = 0 (a \\neq 0)$ 的判别式与求根公式是什么？',
            back: '$\\Delta = b^2 - 4ac$；当 $\\Delta \\geq 0$ 时，$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$。'
          }
        ],
        practices: [
          {
            id: 'mp_q1',
            stem: '函数 $y = \\frac{\\sqrt{x - 1}}{x - 2}$ 中，自变量 $x$ 的取值范围是（    ）',
            options: ['A. $x \\geq 1$', 'B. $x > 1$ 且 $x \\neq 2$', 'C. $x \\geq 1$ 且 $x \\neq 2$', 'D. $x \\neq 2$'],
            answer: 2,
            explain: '分子要求 $x - 1 \\geq 0 \\implies x \\geq 1$，分母要求 $x - 2 \\neq 0 \\implies x \\neq 2$，合并为 $x \\geq 1$ 且 $x \\neq 2$。'
          },
          {
            id: 'mp_q2',
            stem: '计算 $\\sqrt{(-5)^2} + \\sqrt{16}$ 的结果是（    ）',
            options: ['A. $-1$', 'B. $9$', 'C. $-9$', 'D. $1$'],
            answer: 1,
            explain: '$\\sqrt{(-5)^2} = |-5| = 5$，$\\sqrt{16} = 4$，相加得 $9$。注意 $\\sqrt{(-5)^2} \\neq -5$！'
          },
          {
            id: 'mp_q3',
            stem: '把 $2x^2 - 8$ 分解因式，最终彻底的结果是（    ）',
            options: ['A. $2(x^2 - 4)$', 'B. $2(x - 2)^2$', 'C. $2(x + 2)(x - 2)$', 'D. $(2x + 4)(x - 2)$'],
            answer: 2,
            explain: '先提公因式 $2$ 得 $2(x^2 - 4)$，再套平方差公式拆到不能再拆：$2(x + 2)(x - 2)$。'
          }
        ]
      },
      {
        id: 'pack_eng_clause',
        subject: 'english',
        title: '英语攻坚 · 条件/宾语从句与语境词义',
        kpTags: ['if主将从现条件句', '宾语从句语序与时态呼应', 'although/though让步从句'],
        estimatedMin: 10,
        onlineModeHint: '线上句式对比表 + 3 张高频考点卡 + 3 题语境巩固',
        offlineModeHint: '线下辅导带练重点：朗读长难句并现场口译主从句关系',
        explanations: [
          {
            title: '一、if 引导条件状语从句 vs 宾语从句时态辨析',
            body: '同一个 if，作「如果」讲引导条件状语从句时用「主将从现」；作「是否」讲引导宾语从句时，按真实语义决定时态。',
            formula: '条件从句：I will call you if he comes. ｜ 宾语从句：I wonder if he will come tomorrow.',
            onlineTip: '做题先翻译 if：翻成“如果”用一般现在时表将来；翻成“是否”正常用 will。',
            offlineTip: '线下辅导课衔接自查：朗读长难句时先划出主句谓语动词，再标出 if 引导的是条件句还是宾语从句。'
          },
          {
            title: '二、让步从句 although 与 but 的互斥原则',
            body: '汉语习惯说“虽然……但是……”，英文中 although / though 不能与 but 在同一句中连用，只能留其一。',
            formula: '✓ Although it rained, we arrived on time.  ✗ Although it rained, but we arrived on time.',
            onlineTip: '看到选项或改错同时出现 although 和 but，直接排除其一。',
            offlineTip: '线下辅导课衔接自查：检查自己的英文造句与作文草稿，确保同一句中不同时出现 although 与 but。'
          }
        ],
        flashcards: [
          {
            id: 'fc_e1',
            tag: '宾语从句',
            front: '宾语从句三大黄金检验顺序是什么？',
            back: '① 引导词（that / if / whether / 特殊疑问词）→ ② 陈述语序（主语在前，谓语在后）→ ③ 时态呼应（主过从过；客观真理永一现）。'
          },
          {
            id: 'fc_e2',
            tag: '高频词辨析',
            front: 'fewer vs less 在初中完形与单选中如何快速区分？',
            back: 'fewer 修饰可数名词复数（fewer mistakes）；less 修饰不可数名词（less time / less water）。'
          },
          {
            id: 'fc_e3',
            tag: '阅读策略',
            front: '遇到阅读理解中 “What can we infer from the passage?” 题型，最常见干扰项陷阱是什么？',
            back: '直接照抄原文事实（未经过合理推理）、或者绝对化词（always / never / only）过度延伸的选项。'
          }
        ],
        practices: [
          {
            id: 'ep_q1',
            stem: 'I don\'t know if my tutor ____ to our study group tomorrow. If he ____, we will practice geometry proofs.',
            options: [
              'A. comes; comes',
              'B. will come; comes',
              'C. will come; will come',
              'D. comes; will come'
            ],
            answer: 1,
            explain: '第一空 if 意为“是否”引导宾语从句，结合 tomorrow 用 will come；第二空 If 意为“如果”引导条件从句，用一般现在时 comes。'
          },
          {
            id: 'ep_q2',
            stem: '____ the math problem was challenging, Mia kept trying until she solved it.',
            options: ['A. Although; but', 'B. Because; so', 'C. Although; /', 'D. Though; but'],
            answer: 2,
            explain: 'although / though 不能与 but 连用，because 不能与 so 连用，故只有 C 正确。'
          },
          {
            id: 'ep_q3',
            stem: 'Can you tell me ____ during the winter camp last month?',
            options: [
              'A. what did you learn',
              'B. what you learned',
              'C. what you learn',
              'D. how did you learn'
            ],
            answer: 1,
            explain: '宾语从句用陈述语序排除 A、D；last month 提示一般过去时，故选 B。'
          }
        ]
      }
    ]
  };

  // Retest questions (short post-pack verification)
  var RETEST_QUESTIONS = [
    {
      id: 'rt_1', subject: 'math', kp: '二次根式有意义条件',
      stem: '若式子 $\\frac{\\sqrt{x + 3}}{x}$ 有意义，则 $x$ 的取值范围是（    ）',
      options: ['A. $x \\geq -3$', 'B. $x \\geq -3$ 且 $x \\neq 0$', 'C. $x > -3$', 'D. $x \\neq 0$'],
      answer: 1,
      explain: '被开方数 $x + 3 \\geq 0$ 且分母 $x \\neq 0$。'
    },
    {
      id: 'rt_2', subject: 'math', kp: '乘法公式(平方差/完全平方)',
      stem: '因式分解 $3a^2 - 12a + 12$ 的正确结果是（    ）',
      options: ['A. $3(a^2 - 4a + 4)$', 'B. $3(a - 2)^2$', 'C. $3(a + 2)(a - 2)$', 'D. $(3a - 6)^2$'],
      answer: 1,
      explain: '先提公因式 $3$，再套用完全平方公式得 $3(a - 2)^2$。'
    },
    {
      id: 'rt_3', subject: 'english', kp: 'if主将从现条件句',
      stem: 'We will go on a field trip unless it ____ heavily this Sunday.',
      options: ['A. rain', 'B. rains', 'C. will rain', 'D. rained'],
      answer: 1,
      explain: 'unless（= if not）同样遵循「主将从现」，主语 it 用三单 rains。'
    },
    {
      id: 'rt_4', subject: 'english', kp: '宾语从句语序与时态呼应',
      stem: 'The teacher asked the students ____ for the offline review session.',
      options: [
        'A. why were they late',
        'B. why they were late',
        'C. why are they late',
        'D. why they are late'
      ],
      answer: 1,
      explain: '主句 asked 为过去时，宾语从句需用陈述语序且时态呼应为过去时。'
    }
  ];

  // Baseline mock archive metadata (NO fabricated ascending score curves!)
  var MOCK_ARCHIVE_HISTORY = {
    _isMock: true,
    _mockNotice: '依据「无复测数据时不编造进步曲线」原则，进步对比图表严格仅依据你在前端真实完成的初筛与复测记录生成；下方仅保留 1 条线下辅导流程示例记录并显式标注 Mock。',
    studentProfile: {
      name: '林同学（演示账号）',
      grade: '八年级',
      school: '示例实验中学',
      track: '线上自主巩固 + 周末线下小班辅导'
    },
    weeklyTrend: [],
    timeline: [
      {
        id: 'tl_m1',
        _isMock: true,
        date: '2026-11-11 19:20',
        channel: '线下辅导 · 45分钟',
        subject: 'math',
        title: '线下课堂反馈示例：全等三角形辅助线规范书写',
        summary: '【Mock 流程示例】手写步骤规范性已有起色，但在「无图分类讨论」仍易漏掉钝角情形；不代表真实提分结论。',
        teacher: '授课老师（演示数据）'
      }
    ]
  };

  // Teacher Workspace Mock Dataset
  var MOCK_TEACHER_DATA = {
    _isMock: true,
    _mockNotice: '教师工作台当前展示为 Mock 教学班演示数据，支持前端交互试算与讲义派发预览，待对接 Codex 后端接口。',
    classes: ['八年级培优A班（18人）', '八年级基础巩固B班（12人）', '九年级冲刺1对1组（6人）'],
    students: [
      {
        id: 'stu_01', name: '林同学', grade: '八年级', mode: '线上+线下',
        mathRate: 74, englishRate: 79, lastCheck: '今日',
        weakKps: ['二次根式有意义条件', 'if主将从现条件句'],
        packStatus: '进行中 (67%)', offlineSlot: '周六 14:30 B204'
      },
      {
        id: 'stu_02', name: '陈同学', grade: '八年级', mode: '线下为主',
        mathRate: 58, englishRate: 72, lastCheck: '1天前',
        weakKps: ['全等判定(SSS/SAS/ASA/AAS)', '乘法公式(平方差/完全平方)'],
        packStatus: '待派发', offlineSlot: '周六 16:00 B204'
      },
      {
        id: 'stu_03', name: '周同学', grade: '九年级', mode: '线上为主',
        mathRate: 86, englishRate: 64, lastCheck: '2天前',
        weakKps: ['宾语从句语序与时态呼应', '作者意图与推理判断'],
        packStatus: '已完成复测', offlineSlot: '周日 10:00 线上连线'
      },
      {
        id: 'stu_04', name: '吴同学', grade: '七年级', mode: '线上+线下',
        mathRate: 68, englishRate: 83, lastCheck: '3天前',
        weakKps: ['有理数混合运算', '解一元一次方程'],
        packStatus: '需复测', offlineSlot: '周日 14:00 A102'
      }
    ],
    classWeakDistribution: [
      { label: '二次根式边界条件', rate: 54 },
      { label: '全等辅助线构造', rate: 61 },
      { label: '乘法公式符号展开', rate: 67 },
      { label: '宾语从句时态呼应', rate: 64 },
      { label: 'if条件与宾从辨析', rate: 71 },
      { label: '阅读主旨推理', rate: 75 }
    ],
    reviewQueue: [
      {
        id: 'rq_101', studentName: '陈同学', subject: 'math',
        examTitle: '八上月考数学纸质卷拍照',
        uploadedAt: '10 分钟前',
        flaggedCount: 2, totalQuestions: 12,
        note: '第 8 题手写遮挡边缘略模糊，第 11 题卷面未印分值，等待老师复核确认。',
        status: '待复核'
      },
      {
        id: 'rq_102', studentName: '周同学', subject: 'english',
        examTitle: '九上英语周测阅读与语法卷',
        uploadedAt: '1 小时前',
        flaggedCount: 1, totalQuestions: 10,
        note: '第 6 题主观简答需老师确认给分点。',
        status: '待复核'
      }
    ]
  };

  // Admin Overview Mock Dataset (Read-only architectural preview)
  var MOCK_ADMIN_DATA = {
    _isMock: true,
    _mockNotice: '管理员概览当前为前端结构与模拟指标预览；不涉及真实数据库、鉴权或 Cloudflare 部署配置修改。',
    metrics: [
      { label: '试点学科覆盖', value: '数学 · 英语', note: '七上至九下共 12 册知识树（Mock）' },
      { label: '四类角色端', value: '4 / 4', note: '学生 · 家长 · 教师 · 管理员' },
      { label: '识图人工复核门禁', value: '已启用前端校验', note: '未核对题目禁止生成正式报告' },
      { label: '后端接口状态', value: 'Mock 隔离运行', note: '等待 Codex 接口契约接入' }
    ],
    roleMatrix: [
      { role: '学生端', scope: '能力筛查、拍照上传预览、今日通关包、复测与成长档案', authNote: '待接 Codex 会话鉴权' },
      { role: '家长端', scope: '孩子成长档案、初筛/复测进步对比、线下辅导反馈单', authNote: '待接家长绑定关系' },
      { role: '教师端', scope: '班级薄弱点总览、识图结果人工复核队列、通关包与线下讲义派发', authNote: '待接教师角色权限' },
      { role: '管理员', scope: '知识点目录配置状态、题干识图限流/启停只读监控、角色权限审计', authNote: '仅保留 UI 预览占位' }
    ]
  };

  NS.MockData = {
    CATALOG: CATALOG,
    SCREENING_QUESTIONS: SCREENING_QUESTIONS,
    MOCK_PAPER_OCR: MOCK_PAPER_OCR,
    MASTERY_PACK: MASTERY_PACK,
    RETEST_QUESTIONS: RETEST_QUESTIONS,
    MOCK_ARCHIVE_HISTORY: MOCK_ARCHIVE_HISTORY,
    MOCK_TEACHER_DATA: MOCK_TEACHER_DATA,
    MOCK_ADMIN_DATA: MOCK_ADMIN_DATA
  };
})(window);
