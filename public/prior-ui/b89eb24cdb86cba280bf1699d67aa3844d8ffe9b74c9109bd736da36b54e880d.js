/* frontend/data/catalog-fallback.js */
// 考点消灯学习平台 (mrxu.uk) · 初高中全学科考点目录与示范题库兜底模块
// 节点 ID 规范与后端 catalog-junior.mjs / catalog-senior-*.mjs 保持严格一致；登录后自动融合 /api/v1/bootstrap 实时数据。

(() => {
  'use strict';

  const SUBJECT_ORDER = {
    junior: [
      { key: 'math', label: '初中数学', short: '数学', maxScore: 120 },
      { key: 'en', label: '初中英语', short: '英语', maxScore: 120 },
      { key: 'cn', label: '初中语文', short: '语文', maxScore: 120 },
      { key: 'phys', label: '中考物理', short: '物理', maxScore: 70 },
      { key: 'chem', label: '中考化学', short: '化学', maxScore: 50 },
      { key: 'politics', label: '中考道法', short: '道法', maxScore: 60 },
      { key: 'hist', label: '中考历史', short: '历史', maxScore: 60 }
    ],
    senior: [
      { key: 'math', label: '高中数学', short: '数学', maxScore: 150 },
      { key: 'en', label: '高中英语', short: '英语', maxScore: 150 },
      { key: 'cn', label: '高中语文', short: '语文', maxScore: 150 },
      { key: 'hist', label: '高中历史', short: '历史', maxScore: 100 },
      { key: 'geo', label: '高中地理', short: '地理', maxScore: 100 },
      { key: 'politics', label: '高中政治', short: '政治', maxScore: 100 },
      { key: 'phys', label: '高中物理', short: '物理', maxScore: 100 },
      { key: 'chem', label: '高中化学', short: '化学', maxScore: 100 },
      { key: 'bio', label: '高中生物', short: '生物', maxScore: 100 }
    ]
  };

  const RAW_CATALOG = {
    junior: {
      math: { label: '初中数学', chapters: [] },
      en: {
        label: '初中英语',
        chapters: [
          {
            group: '语法基础',
            title: '专题 1 核心词法与时态语态',
            items: [
              '名词单复数与冠词固定搭配【基础】',
              '一般现在/过去/将来与现在完成时辨析【基础】',
              '被动语态与情态动词推测【中等】'
            ]
          },
          {
            group: '句法复合',
            title: '专题 2 从句与非谓语动词',
            items: [
              '宾语从句语序与时态呼应【基础】',
              '定语从句关系代词 that/which/who【中等】',
              '状语从句连词辨析（条件/让步/时间）【中等】'
            ]
          },
          {
            group: '阅读与写作',
            title: '专题 3 完形、阅读与书面表达',
            items: [
              '完形填空上下文复现与情感线索【中等】',
              '阅读理解细节定位与主旨推断【基础】',
              '中考应用文写作审题与高分句型【中等】'
            ]
          }
        ]
      },
      cn: {
        label: '初中语文',
        chapters: [
          {
            group: '基础积累',
            title: '专题 1 字音字形、病句与古诗文默写',
            items: [
              '高频易错字音字形辨析【基础】',
              '常见六大病句类型辨析与修改【基础】',
              '课标古诗文理解性默写【基础】'
            ]
          },
          {
            group: '阅读鉴赏',
            title: '专题 2 文言文与现代文阅读',
            items: [
              '文言实词一词多义与特殊句式【中等】',
              '记叙文人物形象与赏析题答题模板【基础】',
              '议论文论点提取与论证方法作用【中等】'
            ]
          }
        ]
      },
      phys: {
        label: '中考物理',
        chapters: [
          {
            group: '声光热',
            title: '第 1 章 光学与热学基础',
            items: [
              '光的反射、折射与平面镜成像【基础】',
              '凸透镜成像规律及应用【中等】',
              '物态变化与比热容热量计算【基础】'
            ]
          },
          {
            group: '力学与电学',
            title: '第 2 章 压强浮力与欧姆定律',
            items: [
              '受力分析与二力平衡【基础】',
              '固体液体压强与阿基米德浮力综合【培优】',
              '串并联电路分析与欧姆定律计算【中等】',
              '电功率动态电路与极值计算【培优】'
            ]
          }
        ]
      },
      chem: {
        label: '中考化学',
        chapters: [
          {
            group: '基本概念',
            title: '第 1 章 物质变化与化学方程式',
            items: [
              '物理变化与化学变化判断【基础】',
              '空气氧气制取与实验装置选择【基础】',
              '质量守恒定律与化学方程式配平【中等】'
            ]
          },
          {
            group: '酸碱盐与推断',
            title: '第 2 章 溶液、金属与酸碱盐',
            items: [
              '溶解度曲线读取与溶质质量分数【基础】',
              '金属活动性顺序及置换反应【中等】',
              '酸碱盐复分解反应与框图推断【培优】'
            ]
          }
        ]
      },
      politics: {
        label: '中考道法',
        chapters: [
          {
            group: '成长与法治',
            title: '专题 1 生命安全、法治意识与宪法',
            items: [
              '宪法核心地位与公民基本权利义务【基础】',
              '依法治国与青少年法治实践【基础】',
              '民族精神与文化自信材料分析【中等】'
            ]
          },
          {
            group: '国情担当',
            title: '专题 2 改革开放与人类命运共同体',
            items: [
              '创新驱动与高质量发展【中等】',
              '全过程人民民主与制度优势【中等】',
              '生态文明与绿色发展作答规范【基础】'
            ]
          }
        ]
      },
      hist: {
        label: '中考历史',
        chapters: [
          {
            group: '中国史',
            title: '专题 1 中国古代制度与近现代探索',
            items: [
              '秦汉至明清中央集权演变【基础】',
              '中国近代化探索（洋务/戊戌/辛亥/五四）【基础】',
              '新中国成立、三大改造与改革开放【中等】'
            ]
          },
          {
            group: '世界史',
            title: '专题 2 资本主义确立与世界格局演变',
            items: [
              '文艺复兴、新航路与早期资产阶级革命【基础】',
              '两次工业革命影响对比【中等】',
              '二战后冷战格局与世界多极化【中等】'
            ]
          }
        ]
      }
    },
    senior: {
      math: {
        label: '高中数学',
        chapters: [
          {
            group: '预备知识与函数',
            title: '专题 1 集合、不等式与函数性质',
            items: [
              '集合交并补运算与充分必要条件【基础】',
              '一元二次不等式与基本不等式求最值【基础】',
              '函数单调性、奇偶性与周期性综合【中等】',
              '指对幂函数大小比较与零点问题【培优】'
            ]
          },
          {
            group: '三角与向量',
            title: '专题 2 三角函数、解三角形与平面向量',
            items: [
              '三角恒等变换与图像平移伸缩【基础】',
              '正弦定理与余弦定理解三角形【中等】',
              '平面向量数量积与坐标运算【基础】'
            ]
          },
          {
            group: '数列与立几',
            title: '专题 3 数列通项求和与立体几何',
            items: [
              '等差、等比数列基本量计算【基础】',
              '裂项相消与错位相减数列求和【中等】',
              '空间线面平行与垂直证明【基础】',
              '空间向量求线面角与二面角【中等】'
            ]
          },
          {
            group: '解析几何与导数',
            title: '专题 4 圆锥曲线与导数应用',
            items: [
              '椭圆与双曲线标准方程及离心率【中等】',
              '抛物线焦点弦与直线联立韦达定理【培优】',
              '导数切线方程与单调区间求解【基础】',
              '利用导数研究函数极值与恒成立问题【培优】'
            ]
          }
        ]
      },
      en: {
        label: '高中英语',
        chapters: [
          {
            group: '语法填空核心',
            title: '专题 1 动词时态、非谓语与三大从句',
            items: [
              '非谓语动词作定语/状语/宾补辨析【基础】',
              '定语从句关系词与介词+which【中等】',
              '名词性从句与强调句型【中等】',
              '虚拟语气与倒装句特殊结构【培优】'
            ]
          },
          {
            group: '阅读与七选五',
            title: '专题 2 阅读理解与信息还原',
            items: [
              '阅读细节同义替换与长难句拆解【基础】',
              '主旨大意与作者态度推断【中等】',
              '七选五段首段中过渡句逻辑衔接【中等】'
            ]
          },
          {
            group: '写作输出',
            title: '专题 3 完形填空、应用文与读后续写',
            items: [
              '完形填空熟词生义与语境逻辑【中等】',
              '高考应用文（建议信/通知/报道）结构模板【基础】',
              '读后续写动作心理描写与升华结尾【培优】'
            ]
          }
        ]
      },
      cn: {
        label: '高中语文',
        chapters: [
          {
            group: '现代文阅读',
            title: '专题 1 信息类与文学类文本阅读',
            items: [
              '信息类文本论证思路与选项比对排雷【基础】',
              '小说环境、人物、情节作用题规范作答【中等】',
              '散文主旨意蕴与语言风格赏析【中等】'
            ]
          },
          {
            group: '古诗文与语用',
            title: '专题 2 文言文、古诗词与语言运用',
            items: [
              '文言断句、文化常识与实词推断【基础】',
              '古代诗歌情感基调与表达技巧鉴赏【中等】',
              '情境式古诗文默写与成语修辞语用【基础】'
            ]
          }
        ]
      },
      hist: {
        label: '高中历史',
        chapters: [
          {
            group: '中国史',
            title: '专题 1 中国古代政治制度与经济演进',
            items: [
              '先秦分封宗法制与秦汉大一统制度【基础】',
              '唐宋三省六部、科举制与经济重心南移【基础】',
              '晚清救亡图存与新民主主义革命道路【中等】',
              '新中国外交突破与改革开放历史转折【基础】'
            ]
          },
          {
            group: '世界史',
            title: '专题 2 世界现代化与全球格局',
            items: [
              '新航路开辟、早期殖民与全球联系建立【基础】',
              '欧美资产阶级代议制确立与工业革命【中等】',
              '十月革命、冷战格局与战后国际秩序【中等】'
            ]
          }
        ]
      },
      geo: {
        label: '高中地理',
        chapters: [
          {
            group: '自然地理',
            title: '专题 1 地球运动、大气环流与水循环',
            items: [
              '昼夜长短、太阳高度与区时计算【培优】',
              '热力环流、气压带风带与气候类型判读【基础】',
              '河流水文特征、洋流分布及地理意义【中等】',
              '内外力作用与常见地貌成因分析【基础】'
            ]
          },
          {
            group: '人文与区域',
            title: '专题 2 人口城市、农业工业区位与区域协同',
            items: [
              '农业区位条件分析与可持续发展【基础】',
              '工业集聚分散与交通区位选址【中等】',
              '区域生态环境问题治理与资源调配【中等】'
            ]
          }
        ]
      },
      politics: {
        label: '高中政治',
        chapters: [
          {
            group: '经济与政治',
            title: '专题 1 社会主义市场经济与法治中国',
            items: [
              '有效市场与有为政府、宏观调控工具【基础】',
              '新发展理念与现代化产业体系建设【中等】',
              '人民代表大会制度与全过程人民民主【基础】',
              '全面依法治国总目标与法治政府【中等】'
            ]
          },
          {
            group: '哲学与逻辑',
            title: '专题 2 唯物辩证法与逻辑思维',
            items: [
              '唯物论与认识论（实践与真理）原理应用【基础】',
              '矛盾分析法与系统优化方法【中等】',
              '形式逻辑推理与三段论排误【培优】'
            ]
          }
        ]
      },
      phys: {
        label: '高中物理',
        chapters: [
          {
            group: '力学核心',
            title: '专题 1 直线运动、牛顿定律与能量动量',
            items: [
              '匀变速直线运动图像与追及相遇【基础】',
              '受力分析、共点力平衡与牛顿第二定律【基础】',
              '圆周运动、万有引力与天体运行【中等】',
              '动能定理、机械能守恒与动量碰撞综合【培优】'
            ]
          },
          {
            group: '电磁学',
            title: '专题 2 静电场、恒定电流与电磁感应',
            items: [
              '库仑定律、电场强度与电势能变化【基础】',
              '带电粒子在复合场中的偏转与圆周运动【培优】',
              '法拉第电磁感应定律与双棒切割问题【培优】'
            ]
          }
        ]
      },
      chem: {
        label: '高中化学',
        chapters: [
          {
            group: '原理与无机',
            title: '专题 1 氧化还原、离子反应与元素周期律',
            items: [
              '阿伏伽德罗常数 NA 正误判断【基础】',
              '离子共存与离子方程式正误书写【基础】',
              '氧化还原反应配平与电子转移计算【中等】'
            ]
          },
          {
            group: '反应原理与有机',
            title: '专题 2 电化学、平衡移动与有机合成',
            items: [
              '化学平衡移动与平衡常数 K 计算【中等】',
              '原电池与电解池电极反应式书写【中等】',
              '常见有机官能团性质与同分异构体【基础】'
            ]
          }
        ]
      },
      bio: {
        label: '高中生物',
        chapters: [
          {
            group: '细胞与遗传',
            title: '专题 1 细胞代谢与遗传定律',
            items: [
              '细胞器分工与物质跨膜运输【基础】',
              '光合作用与细胞呼吸曲线及实验【中等】',
              '孟德尔遗传定律与伴性遗传系谱图推断【培优】'
            ]
          },
          {
            group: '稳态与生态',
            title: '专题 2 生命活动调节与生态系统',
            items: [
              '神经-体液-免疫调节网络【基础】',
              '植物激素调节与生长素两重性【基础】',
              '种群数量变化与生态系统能量流动【中等】'
            ]
          }
        ]
      }
    }
  };

  function buildCatalog() {
    const out = { junior: {}, senior: {} };
    for (const stage of ['junior', 'senior']) {
      for (const [subjectKey, raw] of Object.entries(RAW_CATALOG[stage])) {
        const chapters = (raw.chapters || []).map((ch, cIdx) => {
          const chapterId = `${stage}_${subjectKey}_c${cIdx + 1}`;
          const items = (ch.items || []).map((rawTitle, iIdx) => {
            const title = String(rawTitle || '').trim();
            let difficultyTag = '基础';
            if (/【培优】/.test(title)) difficultyTag = '培优';
            else if (/【中等】/.test(title)) difficultyTag = '中等';
            const nodeId = `${stage}_${subjectKey}_c${cIdx + 1}_i${iIdx + 1}`;
            return {
              nodeId,
              stage,
              subjectKey,
              subjectLabel: raw.label,
              chapterId,
              chapterGroup: ch.group || '',
              chapterTitle: ch.title,
              title,
              difficultyTag,
              defaultPlannedCount: 4
            };
          });
          return { chapterId, group: ch.group || '', title: ch.title, items };
        });
        out[stage][subjectKey] = {
          stage,
          subjectKey,
          label: raw.label,
          totalNodes: chapters.reduce((s, c) => s + c.items.length, 0),
          chapters
        };
      }
    }
    return out;
  }

  const FALLBACK_CATALOG = buildCatalog();

  const SAMPLE_QUESTION_TEMPLATES = {
    math: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '已知集合 $A=\\{x \\mid x^2 - 3x - 4 \\le 0\\}$，$B=\\{x \\mid 0 < x < 5\\}$，则 $A \\cap B = (\\quad)$',
        options: ['A. $(0, 4]$', 'B. $[-1, 5)$', 'C. $(0, 4)$', 'D. $[0, 4]$'],
        answer: 'A',
        analysis: '解不等式 $x^2-3x-4\\le 0$ 得 $A=[-1,4]$，再与 $B=(0,5)$ 取交集得 $(0,4]$。'
      },
      {
        questionType: '单选',
        difficulty: '中等',
        stem: '若正实数 $x, y$ 满足 $x + 2y = 4$，则 $\\frac{1}{x} + \\frac{2}{y}$ 的最小值为 $(\\quad)$',
        options: ['A. $\\frac{9}{4}$', 'B. $\\frac{5}{2}$', 'C. $2$', 'D. $4$'],
        answer: 'A',
        analysis: '利用“1的代换”：$\\frac{1}{4}(x+2y)(\\frac{1}{x}+\\frac{2}{y})=\\frac{1}{4}(5+\\frac{2y}{x}+\\frac{2x}{y})\\ge\\frac{9}{4}$。'
      },
      {
        questionType: '填空',
        difficulty: '基础',
        stem: '已知函数 $f(x)=x^3 - 3x + 2$，则曲线 $y=f(x)$ 在点 $(2, 4)$ 处的切线斜率为 ______。',
        options: [],
        answer: '9',
        analysis: '求导 $f\'(x)=3x^2-3$，代入 $x=2$ 得切线斜率 $k=3\\times 4 - 3 = 9$。'
      },
      {
        questionType: '解答',
        difficulty: '中等',
        stem: '在 $\\triangle ABC$ 中，角 $A,B,C$ 所对的边分别为 $a,b,c$，已知 $b\\cos C + c\\cos B = 2a\\cos A$，求角 $A$ 的大小。',
        options: [],
        answer: 'A = π/3 (60°)',
        analysis: '由射影定理或正弦定理得 $\\sin(B+C)=2\\sin A\\cos A$，即 $\\sin A=2\\sin A\\cos A$，因为 $\\sin A>0$，故 $\\cos A=\\frac{1}{2}$，$A=60^\\circ$。'
      }
    ],
    en: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '________ in the studio for six hours every day, the art student still keeps up with her cultural subjects.',
        options: ['A. Training', 'B. Trained', 'C. To train', 'D. Having trained'],
        answer: 'A',
        analysis: '主语 the art student 与 train 为主动关系，且强调与主句动作伴随进行，故用现在分词 Training 作状语。'
      },
      {
        questionType: '语法填空',
        difficulty: '中等',
        stem: 'The exhibition ________ (hold) in the city museum next week will display over 200 classic paintings.',
        options: [],
        answer: 'to be held',
        analysis: '由时间状语 next week 及被动关系可知，需用不定式被动式 to be held 作后置定语。'
      },
      {
        questionType: '单选',
        difficulty: '基础',
        stem: 'This is the very textbook ________ helped me clear all my grammar blind spots.',
        options: ['A. which', 'B. that', 'C. what', 'D. where'],
        answer: 'B',
        analysis: '先行词被 the very 修饰时，定语从句关系代词只用 that，不用 which。'
      }
    ],
    cn: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '下列各句中，没有语病的一项是（  ）',
        options: [
          'A. 通过这次专项复习，使我对古诗文默写有了更清晰的把握。',
          'B. 能否坚持每日靶向复盘，是考前稳步提分的关键所在。',
          'C. 学习平台提供的消灯诊断系统，帮助同学们精准定位了薄弱考点。',
          'D. 考场上切忌不要因为一道小题卡壳而打乱整场考试节奏。'
        ],
        answer: 'C',
        analysis: 'A 项缺主语；B 项两面对一面；D 项“切忌不要”否定不当。只有 C 项表述准确。'
      },
      {
        questionType: '填空',
        difficulty: '基础',
        stem: '补写出下列名篇名句中的空缺部分：苏轼《赤壁赋》中“__________________，__________________”两句用侧面描写展现箫声的悲凉幽怨。',
        options: [],
        answer: '舞幽壑之潜蛟，泣孤舟之嫠妇',
        analysis: '紧扣“侧面描写箫声悲凉”这一提示，准确书写“幽壑”“潜蛟”“嫠妇”。'
      }
    ],
    hist: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '秦始皇在全国推行郡县制，郡县长官一概由皇帝任免调动、不得世袭。这一举措的核心意义在于（  ）',
        options: [
          'A. 强化了血缘宗法纽带',
          'B. 标志着官僚政治取代贵族政治',
          'C. 扩大了地方诸侯的财政自主权',
          'D. 确立了儒家思想的正统地位'
        ],
        answer: 'B',
        analysis: '郡县制以中央垂直管理、官吏任免流转替代分封制下的世卿世禄，实现了官僚政治对贵族政治的取代。'
      },
      {
        questionType: '材料分析',
        difficulty: '中等',
        stem: '简述 1978 年中共十一届三中全会在思想路线与国家工作中心方面实现的伟大历史转折。',
        options: [],
        answer: '思想路线：重新确立解放思想、实事求是的马克思主义思想路线；工作中心：果断停止“以阶级斗争为纲”，把党和国家工作中心转移到经济建设上来，作出实行改革开放的历史性决策。',
        analysis: '回答需包含“思想路线”与“工作中心转移+改革开放”两个核心采分点。'
      }
    ],
    geo: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '我国西北内陆地区昼夜温差大的主要大气热力过程原因是（  ）',
        options: [
          'A. 白天大气削弱作用弱，夜晚大气逆辐射弱',
          'B. 白天大气削弱作用强，夜晚大气逆辐射强',
          'C. 太阳辐射总量全年稳定不变',
          'D. 地面长波辐射完全被云层吸收'
        ],
        answer: 'A',
        analysis: '西北内陆晴天多、云量少，白天大气对太阳辐射削弱少（气温高），夜晚大气逆辐射弱（保温差、气温低）。'
      },
      {
        questionType: '综合题',
        difficulty: '中等',
        stem: '简析某沿海港口城市发展临港高端装备制造业的三项有利区位条件。',
        options: [],
        answer: '① 濒临深水良港，海陆联运便利，便于大宗原料输入与大型设备外运；② 临港工业基础较好，产业协作配套完善；③ 政策扶持与科技人才集聚，辐射国内外广阔市场。',
        analysis: '从交通（海运）、产业协作、市场与政策三个高频采分角度切入作答。'
      }
    ],
    politics: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '推动高质量发展必须坚持“有效市场”与“有为政府”更好结合。下列属于政府履行经济职能的是（  ）',
        options: [
          'A. 某新能源汽车企业主动下调产品售价',
          'B. 央行下调金融机构存款准备金率以保持流动性合理充裕',
          'C. 行业协会自发制定自律公约',
          'D. 消费者根据收入水平调整消费结构'
        ],
        answer: 'B',
        analysis: 'A、C、D 分别为企业、行业协会与消费者行为；B 项央行货币政策属于政府宏观调控职能。'
      },
      {
        questionType: '辨析简答',
        difficulty: '中等',
        stem: '运用“矛盾的基本属性”知识，说明经济发展与生态环境保护之间的关系。',
        options: [],
        answer: '矛盾即对立统一，同一性和斗争性是矛盾的两种基本属性。经济发展与生态保护既存在资源消耗的制约关系（斗争性），又相互依存、相互转化，绿水青山就是金山银山（同一性），应统筹推进绿色发展。',
        analysis: '先亮明原理（同一性+斗争性），再结合“高质量发展与生态保护”精准阐释。'
      }
    ],
    phys: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '一汽车以 $20\\,\\text{m/s}$ 的速度匀速行驶，刹车后以大小为 $4\\,\\text{m/s}^2$ 的加速度做匀减速直线运动，则刹车后 $6\\,\\text{s}$ 内的位移为（  ）',
        options: ['A. $48\\,\\text{m}$', 'B. $50\\,\\text{m}$', 'C. $72\\,\\text{m}$', 'D. $120\\,\\text{m}$'],
        answer: 'B',
        analysis: '注意“刹车陷阱”：停车时间 $t_0 = v_0/a = 20/4 = 5\\,\\text{s} < 6\\,\\text{s}$，故 $6\\,\\text{s}$ 内位移等于 $5\\,\\text{s}$ 内位移：$x = \\frac{v_0^2}{2a} = \\frac{400}{8} = 50\\,\\text{m}$。'
      },
      {
        questionType: '计算',
        difficulty: '中等',
        stem: '质量为 $2\\,\\text{kg}$ 的物体在水平拉力 $F=10\\,\\text{N}$ 作用下由静止开始运动，若动摩擦因数 $\\mu=0.2$（$g=10\\,\\text{m/s}^2$），求 $3\\,\\text{s}$ 末物体的速度大小。',
        options: [],
        answer: '9 m/s',
        analysis: '摩擦力 $f=\\mu mg=4\\,\\text{N}$，加速度 $a=(F-f)/m=(10-4)/2=3\\,\\text{m/s}^2$，故 $v=at=9\\,\\text{m/s}$。'
      }
    ],
    chem: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '用 $N_A$ 表示阿伏伽德罗常数的值，下列说法正确的是（  ）',
        options: [
          'A. 常温常压下，$22.4\\,\\text{L}\\,\\text{O}_2$ 所含分子数为 $N_A$',
          'B. $1\\,\\text{mol}\\,\\text{Na}_2\\text{O}_2$ 中所含阴离子数为 $2N_A$',
          'C. $18\\,\\text{g}\\,\\text{H}_2\\text{O}$ 中所含电子数为 $10N_A$',
          'D. $1\\,\\text{L}\\,1\\,\\text{mol/L}$ 醋酸溶液中 $\\text{H}^+$ 数为 $N_A$'
        ],
        answer: 'C',
        analysis: 'A 非标况；B $\\text{Na}_2\\text{O}_2$ 中阴离子为 $\\text{O}_2^{2-}$，应为 $N_A$；D 醋酸为弱电解质不完全电离；C 中 $1\\,\\text{mol}\\,\\text{H}_2\\text{O}$ 含 $10\\,\\text{mol}$ 电子，正确。'
      }
    ],
    bio: [
      {
        questionType: '单选',
        difficulty: '基础',
        stem: '下列关于细胞呼吸原理在生产生活中应用的叙述，错误的是（  ）',
        options: [
          'A. 选用透气“创可贴”可抑制厌氧菌大量繁殖',
          'B. 农田适时松土有利于根系有氧呼吸吸收矿质离子',
          'C. 水果储藏应保持零上低温、低氧与一定湿度',
          'D. 提倡慢跑是因为剧烈运动时肌细胞只进行无氧呼吸'
        ],
        answer: 'D',
        analysis: '剧烈运动时肌细胞以有氧呼吸为主，同时辅以少量无氧呼吸产生乳酸，并非“只进行无氧呼吸”。'
      }
    ]
  };

  function getQuestionsForNode(stage, subjectKey, nodeId, nodeTitle, count = 3) {
    const pool = SAMPLE_QUESTION_TEMPLATES[subjectKey] || SAMPLE_QUESTION_TEMPLATES.math;
    const targetCount = Math.max(1, Math.min(8, Number(count || 3)));
    const out = [];
    for (let i = 0; i < targetCount; i++) {
      const tpl = pool[i % pool.length];
      const suffix = i >= pool.length ? `（变式训练 ${i + 1}）` : '';
      out.push({
        qId: `fb_${nodeId}_q${i + 1}`,
        stage,
        subjectKey,
        manualNodeId: nodeId,
        manualNodeTitle: nodeTitle || nodeId,
        questionType: tpl.questionType,
        difficulty: tpl.difficulty,
        stem: `【考点：${nodeTitle || nodeId}】${suffix}\n${tpl.stem}`,
        options: Array.isArray(tpl.options) ? [...tpl.options] : [],
        answer: tpl.answer,
        analysis: tpl.analysis,
        isFallback: true
      });
    }
    return out;
  }

  const ART_CULTURE_SUBJECT_KEYS = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];

  const ART_CULTURE_SUBJECT_ORDER = [
    { key: 'cn', label: '艺考语文', short: '语文', maxScore: 150 },
    { key: 'math', label: '艺考数学', short: '数学', maxScore: 150 },
    { key: 'en', label: '艺考英语', short: '英语', maxScore: 150 },
    { key: 'hist', label: '艺考历史', short: '历史', maxScore: 100 },
    { key: 'geo', label: '艺考地理', short: '地理', maxScore: 100 },
    { key: 'politics', label: '艺考政治', short: '政治', maxScore: 100 }
  ];

  const ART_DEMO_PROFILE = {
    baselineScore: 350,
    targetScore: 520,
    gapScore: 170,
    subjectBreakdown: [
      { key: 'cn', label: '语文', baseline: 85, target: 108, max: 150, focus: '保底古诗文默写与文言实词，专攻现代文答题模板与稳分作文结构' },
      { key: 'math', label: '数学', baseline: 45, target: 88, max: 150, focus: '战略放弃压轴最后一问，死磕集合/复数/向量/三角/数列/立几前两问等98个基础母题' },
      { key: 'en', label: '英语', baseline: 55, target: 92, max: 150, focus: '高频1,800核心词过关 + 读后续写黄金句型库 + 七选五与完形逻辑词突破' },
      { key: 'hist', label: '历史', baseline: 56, target: 78, max: 100, focus: '人教版页码定位 + 材料分析踩分点' },
      { key: 'geo', label: '地理', baseline: 54, target: 77, max: 100, focus: '自然气候环流 + 人文区位规范作答' },
      { key: 'politics', label: '政治', baseline: 55, target: 77, max: 100, focus: '经济法治哲学原理 + 材料精准对接' }
    ],
    roadmap: [
      { phase: '第一阶段 · 止血清红灯', range: '350分 ➔ 420分 (+70分)', weeks: '第 1–4 周', goal: '聚焦350分基线暴露的【红灯薄弱考点】，每天1组母题精讲 + 防误触手写/打印过关，红灯清零突破420分' },
      { phase: '第二阶段 · 攻坚转绿灯', range: '420分 ➔ 480分 (+60分)', weeks: '第 5–10 周', goal: '主攻【黄灯待巩固考点】与高频中档综合题，开启“错题自动入库周测（大考一票否决验证）”，推升至480分' },
      { phase: '第三阶段 · 全真模考稳520', range: '480分 ➔ 520分+ (+40分+)', weeks: '第 11 周至考前', goal: '每周2套湖北高考真题全真限时实战 + 错题回炉重测，确保核心抓分点90%以上亮起【稳固绿灯】，锁定520分+' }
    ]
  };

  const ART_350_TO_520_BLUEPRINT = {
    title: '艺考生文化课 · 350分 ➔ 520分（+170分）靶向消灯冲刺全案',
    slogan: '不啃超纲压轴题 · 死磕基础与中档 · 每消1盏红/黄灯 = 稳拿考场确定分',
    metrics: [
      { label: '总提分目标', value: '+170分', sub: '350分 ➔ 520分' },
      { label: '核心抓分考点数', value: '680 个', sub: '高频必考母题点' },
      { label: '淘汰无效盲刷', value: '舍弃 35%', sub: '主动跳过偏难怪压轴题' },
      { label: '达标消灯节奏', value: '4~6 盏/天', sub: '日均消灭红/黄灯' }
    ],
    subjectRows: [
      {
        subject: '语文',
        baseline: 85,
        target: 108,
        gain: '+23分',
        highlight: false,
        strategy: '保底古诗文默写与文言实词（消绿），专攻现代文阅读答题模板与稳分作文结构。'
      },
      {
        subject: '数学',
        baseline: 45,
        target: 88,
        gain: '+43分 · 最大提分点',
        highlight: true,
        strategy: '彻底战略放弃最后两道压轴大题最后一问，死磕集合/复数/向量/三角/数列/立体几何前两问等 98 个基础母题。'
      },
      {
        subject: '英语',
        baseline: 55,
        target: 92,
        gain: '+37分',
        highlight: false,
        strategy: '高频 1,800 核心词过关 + 读后续写黄金句型库 + 七选五与完形高频逻辑词靶向突破。'
      },
      {
        subject: '历史 / 地理 / 政治',
        baseline: 165,
        target: 232,
        gain: '+67分（三科合计）',
        highlight: false,
        strategy: '依托人教版教材页码定位与九维母题拆解，消灭材料分析题“答不到采分点”的红灯盲区，大题得分率从 45% 推升至 80%+。'
      }
    ],
    timeline: [
      {
        stage: '第一阶段',
        weeks: '第 1–4 周 · 止血清红灯',
        targetScore: '突破 420分',
        badgeClass: 'red',
        detail: '聚焦 350 分基线暴露的【红灯薄弱考点】，每天 1 组母题精讲 + 防误触手写/打印过关，目标将红灯清零，总分突破 420 分。'
      },
      {
        stage: '第二阶段',
        weeks: '第 5–10 周 · 攻坚转绿灯',
        targetScore: '推升至 480分',
        badgeClass: 'yellow',
        detail: '主攻【黄灯待巩固考点】与高频中档综合题，开启“错题自动入库周测（大考一票否决验证）”，总分稳步推升至 480 分。'
      },
      {
        stage: '第三阶段',
        weeks: '第 11 周至考前 · 全真模考稳 520',
        targetScore: '锁定 520分+',
        badgeClass: 'green',
        detail: '每周 2 套湖北高考真题全真限时实战 + 错题回炉重测，确保核心抓分点 90% 以上亮起【稳固绿灯】，冲刺锁定 520 分+。'
      }
    ],
    presetScores: {
      cn: { current: 85, target: 108, max: 150 },
      math: { current: 45, target: 88, max: 150 },
      en: { current: 55, target: 92, max: 150 },
      hist: { current: 56, target: 78, max: 100 },
      geo: { current: 54, target: 77, max: 100 },
      politics: { current: 55, target: 77, max: 100 }
    }
  };

  function isHardExtensionItem(item) {
    const tag = String(item?.difficultyTag || '');
    const title = String(item?.title || '');
    if (tag === '培优' || tag === '扩展') return true;
    return /压轴|培优|拓展|扩展|创新|超纲/.test(title);
  }

  /**
   * 基于全量高中目录派生【艺考生文化课】专项考点池：
   * - 聚焦高考文化课 6 科（语/数/英/历/地/政）
   * - 复用原有 senior nodeId，确保与 D1 题库及学习记录 100% 打通
   * - 过滤超纲偏难压轴/培优考点，突出基础与中档核心抓分点
   */
  function deriveArtCultureCatalog(fullCatalog) {
    const seniorCat = fullCatalog?.senior || {};
    const out = {};
    for (const sKey of ART_CULTURE_SUBJECT_KEYS) {
      const subj = seniorCat[sKey];
      if (!subj) continue;
      const chapters = (subj.chapters || []).map(ch => {
        const allItems = ch.items || [];
        let filtered = allItems.filter(it => !isHardExtensionItem(it));
        if (!filtered.length && allItems.length) {
          filtered = [allItems[0]];
        }
        return {
          ...ch,
          items: filtered.map(it => ({ ...it }))
        };
      }).filter(ch => ch.items.length > 0);
      const totalNodes = chapters.reduce((s, c) => s + c.items.length, 0);
      const meta = ART_CULTURE_SUBJECT_ORDER.find(m => m.key === sKey);
      out[sKey] = {
        stage: 'art_culture',
        subjectKey: sKey,
        label: meta?.label || subj.label || sKey,
        totalNodes,
        chapters
      };
    }
    return out;
  }

  function getDemoSchoolPaper(stage = 'senior', subjectKey = 'math') {
    const catalog = stage === 'art_culture'
      ? deriveArtCultureCatalog(FALLBACK_CATALOG)
      : (FALLBACK_CATALOG[stage] || FALLBACK_CATALOG.senior);
    const subj = catalog[subjectKey] || catalog.math || Object.values(catalog)[0];
    const nodes = [];
    for (const ch of (subj.chapters || [])) {
      for (const it of (ch.items || [])) nodes.push(it);
    }
    const templates = SAMPLE_QUESTION_TEMPLATES[subj.subjectKey] || SAMPLE_QUESTION_TEMPLATES.math;
    const total = Math.min(8, Math.max(4, nodes.length));
    const items = [];
    for (let i = 0; i < total; i++) {
      const nd = nodes[i % nodes.length];
      const tpl = templates[i % templates.length];
      items.push({
        no: String(i + 1),
        subject: subj.subjectKey,
        qtype: tpl.questionType,
        diff: nd.difficultyTag || tpl.difficulty || '中等',
        manualNodeId: nd.nodeId,
        manualNodeTitle: nd.title,
        chapterTitle: nd.chapterTitle,
        scope: `${nd.chapterTitle} · ${nd.title}`,
        evidence: tpl.stem,
        stem: tpl.stem,
        options: tpl.options || [],
        answer: tpl.answer,
        analysis: tpl.analysis
      });
    }
    return {
      exam: `${subj.label}近期校内阶段诊断卷（样例）`,
      stage,
      subjectKey: subj.subjectKey,
      questions: items
    };
  }

  const MODULE3_DEMO_SHOWCASES = [
    {
      key: 'math',
      tabLabel: '📐 数学实录 · 三角函数图像变换',
      subjectLabel: '艺考数学',
      topicTitle: '三角函数图像变换与性质（高频抓分母题）',
      provenanceTag: '来自模块二规划 · 原红灯考点（正确率 45%）➔ 目标消灯至绿灯（≥90%）',
      beforeLight: 'red',
      afterLight: 'yellow',
      beforeAccuracy: 45,
      afterAccuracy: 83,
      questions: [
        {
          no: 1,
          tag: '湖北新高考真题母题 · 选择题',
          stem: '为了得到函数 $y = \\sin(2x - \\frac{\\pi}{3})$ 的图像，只需把函数 $y = \\sin 2x$ 的图像上所有的点（  ）',
          options: [
            'A. 向左平移 $\\frac{\\pi}{3}$ 个单位长度',
            'B. 向右平移 $\\frac{\\pi}{3}$ 个单位长度',
            'C. 向左平移 $\\frac{\\pi}{6}$ 个单位长度',
            'D. 向右平移 $\\frac{\\pi}{6}$ 个单位长度'
          ],
          answer: 'D',
          motherModel: {
            textbookLoc: '人教A版必修第一册 第5章 5.6节 P231–P238',
            mnemonic: '先提系数后平移；左加右减只改 x 单独括号！',
            steps: [
              '第1步（提系数）：将目标式写为 $y = \\sin\\left[2\\left(x - \\frac{\\pi}{6}\\right)\\right]$，切忌直接按 $-\\frac{\\pi}{3}$ 平移。',
              '第2步（定方向）：括号内为 $x - \\frac{\\pi}{6}$，遵循“左加右减”原则，应向右平移。',
              '第3步（防踩坑）：若题目反过来“先平移再伸缩”，则平移量直接加在 $x$ 上（即不提系数）。'
            ],
            trap: '90% 艺考生易忽略 $x$ 前面的系数 $2$，误选 B（向右平移 $\\frac{\\pi}{3}$）。'
          }
        },
        {
          no: 2,
          tag: '湖北联考变式过关题 · 解答题',
          stem: '已知函数 $f(x) = 2\\sin\\left(2x + \\frac{\\pi}{6}\\right)$，求 $f(x)$ 在区间 $\\left[0, \\frac{\\pi}{2}\\right]$ 上的最大值与最小值，并写出取得最小值时 $x$ 的取值。',
          options: [],
          answer: '最大值为 2，最小值为 -1（此时 x = π/2）',
          motherModel: {
            textbookLoc: '人教A版必修第一册 第5章 5.4–5.6节 P207–P238',
            mnemonic: '整体换元定相位，画图看端点，勿忘符号校验！',
            steps: [
              '第1步（求整体范围）：由 $x \\in \\left[0, \\frac{\\pi}{2}\\right]$，得 $2x + \\frac{\\pi}{6} \\in \\left[\\frac{\\pi}{6}, \\frac{7\\pi}{6}\\right]$。',
              '第2步（单位圆/图像定极值）：令 $t = 2x + \\frac{\\pi}{6}$，在 $\\left[\\frac{\\pi}{6}, \\frac{7\\pi}{6}\\right]$ 上，$\\sin t$ 最大值为 $1$（$t=\\frac{\\pi}{2}$），最小值为 $-\\frac{1}{2}$（$t=\\frac{7\\pi}{6}$）。',
              '第3步（回代求值）：故 $f(x)_{\\max}=2$，$f(x)_{\\min}=2\\times\\left(-\\frac{1}{2}\\right)=-1$，此时 $2x+\\frac{\\pi}{6}=\\frac{7\\pi}{6} \\Rightarrow x=\\frac{\\pi}{2}$。'
            ],
            trap: '求整体相位区间时，右端点 $\\frac{7\\pi}{6}$ 常算错或忘记乘振幅系数 $2$，导致符号/极值错误。'
          }
        }
      ],
      handwritingDemo: {
        title: '第2题线上手写实录 + AI 红笔逐行批改',
        scoreText: '6 / 8 分（第3步符号/端点失误）',
        stepsSvgLines: [
          { y: 34, hand: '解：① 由 0 ≤ x ≤ π/2，得 π/6 ≤ 2x+π/6 ≤ 7π/6', mark: '✓ 第1步相位区间正确', ok: true },
          { y: 78, hand: '② 当 2x+π/6 = π/2 时，f(x)max = 2×1 = 2', mark: '✓ 第2步最大值正确', ok: true },
          { y: 122, hand: '③ 当 2x+π/6 = 7π/6 时，sin(7π/6) = +1/2，min = 1', mark: '✗ 圈出：第三象限正弦为负 -1/2 (-2分)', ok: false }
        ],
        summaryFeedback: 'AI 批注：前两步整体换元规范；第3步忽略 7π/6 处于第三象限导致符号变号失误（应为 -1/2，最小值 -1）。'
      },
      handoutPreview: {
        title: '《艺考数学靶向过关讲义 · 三角函数图像变换》',
        badge: '含 3 道母题 + 3 道变式过关题 · 留白手写区',
        items: [
          '【母题1】y = sin(2x - π/3) 平移系数提取（含步骤留白）',
          '【母题2】整体换元法求区间最值（含单位圆辅助框）',
          '【变式1-3】同考点 3 题巩固打卡（右下角扫码对答案）'
        ]
      },
      matrixQuestions: [
        { qId: 'demo_m3_q1', no: '1', nodeTitle: '图像平移提系数', defaultWrong: false, wrongReason: '' },
        { qId: 'demo_m3_q2', no: '2', nodeTitle: '相位符号变号失误', defaultWrong: true, wrongReason: '符号变号失误' },
        { qId: 'demo_m3_q3', no: '3', nodeTitle: '变式巩固过关题', defaultWrong: false, wrongReason: '' }
      ],
      examTargetTitle: '《周测靶向重考卷》第 1 题'
    },
    {
      key: 'en',
      tabLabel: '🔤 英语实录 · 定语从句核心连接词',
      subjectLabel: '艺考英语',
      topicTitle: '定语从句核心连接词（that / which / where 必考母题）',
      provenanceTag: '来自模块二规划 · 原红灯考点（正确率 48%）➔ 目标消灯至绿灯（≥90%）',
      beforeLight: 'red',
      afterLight: 'yellow',
      beforeAccuracy: 48,
      afterAccuracy: 85,
      questions: [
        {
          no: 1,
          tag: '湖北高考英语真题母题 · 语法填空',
          stem: 'The art studio ________ I practiced sketching every evening last winter has become my favorite memory.',
          options: ['A. which', 'B. that', 'C. where', 'D. what'],
          answer: 'C',
          motherModel: {
            textbookLoc: '人教版高中英语必修第一册 Unit 4 / Unit 5 P52–P64',
            mnemonic: '先看先行词，再看从句缺啥成分：缺主宾用 which/that，不缺主宾看状语！',
            steps: [
              '第1步（划从句）：从句为 I practiced sketching every evening last winter。',
              '第2步（查成分）：主语 I、谓语 practiced、宾语 sketching 齐全，不缺主干成分。',
              '第3步（定关系词）：先行词 the art studio 表地点且在从句作地点状语（in the studio），故填 where。'
            ],
            trap: '见到地点名词就无脑选 where 或 which，未先分析从句是否缺少宾语。'
          }
        },
        {
          no: 2,
          tag: '高考语法改错/填空变式 · 介词+关系代词',
          stem: 'This is the classic novel ________ the film director drew inspiration for his award-winning movie.',
          options: [],
          answer: 'from which',
          motherModel: {
            textbookLoc: '人教版高中英语必修第二册 Unit 1 P6 语法聚焦',
            mnemonic: '固定搭配往前放，指物只用 which，指人只用 whom！',
            steps: [
              '第1步（找动词搭配）：固定短语为 draw inspiration from...（从……汲取灵感）。',
              '第2步（还原先行词）：drew inspiration from the classic novel。',
              '第3步（锁定连接词）：介词 from 后接指物的关系代词，只能用 which（不可用 that）。'
            ],
            trap: '漏掉介词 from 或误写成 from that。'
          }
        }
      ],
      handwritingDemo: {
        title: '第2题线上手写实录 + AI 红笔逐行批改',
        scoreText: '1 / 2 空（漏掉固定搭配介词）',
        stepsSvgLines: [
          { y: 36, hand: '分析：从句主谓宾完整，先行词 novel', mark: '✓ 句子成分判断正确', ok: true },
          { y: 82, hand: '试填：which  （未还原 draw inspiration from）', mark: '✗ 圈出：缺介词 from，应为 from which', ok: false },
          { y: 126, hand: '订正口诀：介词提前 + which（指物禁用 that）', mark: '✓ 错因已自动归集模块四', ok: true }
        ],
        summaryFeedback: 'AI 批注：成分识别准确，但忽略动词短语 draw inspiration from 的介词搭配，正确答案应为 from which。'
      },
      handoutPreview: {
        title: '《艺考英语靶向过关讲义 · 定语从句连接词》',
        badge: '含 3 道母题 + 3 道变式过关题 · 留白手写区',
        items: [
          '【母题1】关系代词 vs 关系副词三步判断法',
          '【母题2】介词 + which/whom 高频动词搭配表',
          '【变式1-3】真题语篇语法填空专项过关'
        ]
      },
      matrixQuestions: [
        { qId: 'demo_en_q1', no: '1', nodeTitle: '关系副词 where 判定', defaultWrong: false, wrongReason: '' },
        { qId: 'demo_en_q2', no: '2', nodeTitle: '介词+which搭配遗漏', defaultWrong: true, wrongReason: '介词搭配遗漏' },
        { qId: 'demo_en_q3', no: '3', nodeTitle: '语篇变式巩固题', defaultWrong: false, wrongReason: '' }
      ],
      examTargetTitle: '《周测靶向重考卷》第 1 题'
    }
  ];

  const MODULE4_SAMPLE_DIAGNOSTIC_REPORT = {
    title: '阶段学情诊断与消灯调优报告（样例 · 艺考生 350➔520 冲刺阶段测试）',
    sampleBadge: '样板展示 · 上传试卷或完成组卷检测后自动替换为您的专属报告',
    kpis: [
      { label: '本次诊断覆盖考点', value: '28 个', sub: '语数英史地政核心抓分点', tone: 'primary' },
      { label: '大考一票否决预警', value: '3 个', sub: '原绿灯/黄灯失分强制降红', tone: 'red' },
      { label: '本卷直接提分空间', value: '+26 分', sub: '基础与中档非压轴丢分', tone: 'green' },
      { label: '已自动重排模块二任务', value: '新增 6 项', sub: '高优先级靶向攻坚', tone: 'amber' }
    ],
    nodeChanges: [
      {
        code: '考点①',
        nodeTitle: '三角函数图像平移与周期性',
        questionRef: '数学第 8 题 · 人教A版必修第一册 P231',
        beforeLight: 'green',
        beforeLabel: '🟢 原绿灯',
        afterLight: 'red',
        afterLabel: '🔴 强制降红灯',
        tag: '大考一票否决',
        diagnosis: '左右平移未先提 $\\omega$ 系数，属于“伪掌握”，已置顶推入模块二今日首练。'
      },
      {
        code: '考点②',
        nodeTitle: '定语从句介词+关系代词',
        questionRef: '英语语法填空第 61 题 · 人教版必修第一册 P62',
        beforeLight: 'yellow',
        beforeLabel: '🟡 原黄灯',
        afterLight: 'red',
        afterLabel: '🔴 降为红灯',
        tag: '高频易错预警',
        diagnosis: '先行词指物误用 who，高频易错点已自动写入下周《靶向重考卷》。'
      },
      {
        code: '考点③',
        nodeTitle: '古代雅典民主政治的局限性',
        questionRef: '历史材料题第 18 题 · 人教版纲要下 P21',
        beforeLight: 'gray',
        beforeLabel: '⚪ 原灰灯',
        afterLight: 'green',
        afterLabel: '🟢 直接点亮绿灯',
        tag: '试卷做对直通',
        diagnosis: '未刷过日常题但大考材料提炼满分，免除重复刷题，节省 1.5 小时无效复习。'
      }
    ],
    lossSplit: {
      rescuePct: 72,
      rescueTitle: '【必拿基础与中档题丢分 · 72%】',
      rescueDesc: '粗心符号错误、公式记忆偏差、采分点漏答（系统重点抢救区，2 周内可全部消灯抢回）',
      skipPct: 28,
      skipTitle: '【超纲/压轴难题丢分 · 28%】',
      skipDesc: '高考最后两问高难度综合题（艺考生战略性舍弃区，不浪费宝贵时间）'
    },
    loopActions: [
      {
        label: '动作 1 ➔ 【模块一 · 考点消灯盘】',
        detail: '已同步刷新 28 个考点灯色（新增 2 红、点亮 5 绿）。'
      },
      {
        label: '动作 2 ➔ 【模块二 · 智能任务规划】',
        detail: '已自动将上述 3 个预警红灯考点插入明日优先学习清单，并支持一键导出错题重练卷。'
      }
    ]
  };

  window.MingshiV2Data = {
    SUBJECT_ORDER,
    ART_CULTURE_SUBJECT_KEYS,
    ART_CULTURE_SUBJECT_ORDER,
    ART_DEMO_PROFILE,
    ART_350_TO_520_BLUEPRINT,
    MODULE3_DEMO_SHOWCASES,
    MODULE4_SAMPLE_DIAGNOSTIC_REPORT,
    FALLBACK_CATALOG,
    deriveArtCultureCatalog,
    getQuestionsForNode,
    getDemoSchoolPaper
  };
})();

;
/* frontend/services/api-bridge.js */
// 考点消灯学习平台 (mrxu.uk) · 后端接口桥接与离线优雅降级层
(() => {
  'use strict';

  const SESSION_CODE_KEY = 'mxu_session_access_code';
  const SESSION_ROLE_KEY = 'mxu_session_role';
  const SESSION_ACCOUNT_KEY = 'mxu_session_account';

  function getAccessCode() {
    try {
      return String(sessionStorage.getItem(SESSION_CODE_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function getAdminAccessCode() {
    try {
      return sessionStorage.getItem(SESSION_ROLE_KEY) === 'admin' ? getAccessCode() : '';
    } catch (_) {
      return '';
    }
  }

  const roleRoutes = Object.freeze({ market:'/content-library', admin: '/admin', teacher: '/teacher', student: '/student', parent: '/parent' });
  const artSubjectOrder = ['cn', 'math', 'en', 'hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
  const subjectAliases = Object.freeze({ physics: 'phys', chemistry: 'chem', biology: 'bio' });
  let accountSession = null;

  function getRole() {
    return accountSession?.role || 'student';
  }

  function getSessionAuth() {
    return accountSession;
  }

  function setSessionAuth(code, role = 'student', account = null) {
    accountSession = code && account?.verified ? acceptSession({ ...account, role }) : null;
    try {
      if (code) sessionStorage.setItem(SESSION_CODE_KEY, code);
      else sessionStorage.removeItem(SESSION_CODE_KEY);
      sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
      if (code && role === 'admin' && accountSession) sessionStorage.setItem(SESSION_ROLE_KEY, role);
      else sessionStorage.removeItem(SESSION_ROLE_KEY);
    } catch (_) {}
  }

  function isLoggedIn() {
    return Boolean(accountSession?.verified);
  }

  function hasPremiumAccess(account = accountSession) {
    return Boolean(account && (['admin', 'teacher'].includes(account.role) || account.membershipStatus === 'active'));
  }

  function subjectKey(value) {
    const key = String(value ?? '').trim().toLowerCase();
    return Object.hasOwn(subjectAliases, key) ? subjectAliases[key] : key;
  }

  function getArtLearningScope(account = accountSession) {
    if (account?.role !== 'student' || account.trial) return null;
    const scenes = [account.user_scene, account.userScene, account.learnerCategory];
    const artBand = ['art', 'art_culture'].includes(account.gradeBand) || ['art', 'art_culture'].includes(account.stage);
    const fullTimeScene = scenes.includes('art_full') || (artBand && scenes.includes('full_time'));
    const isArt = artBand || fullTimeScene;
    const now = Date.now();
    const grants = (Array.isArray(account.subscriptions) ? account.subscriptions : []).filter(grant => {
      if (!grant || grant.active === false || !['single_subject', 'all_subjects', 'full_sprint'].includes(grant.scopeType)) return false;
      const band = grant.allowedBand;
      if (!['art', 'art_culture'].includes(band) && !(band === 'all' && isArt)) return false;
      return grant.expiresAt ? Date.parse(grant.expiresAt) > now : grant.active === true;
    });
    if (!fullTimeScene && !grants.length) return null;

    const preferences = [account.enrolledSubjects, account.subjectKeys, account.allowedSubjectKeys];
    const preferred = preferences.find(keys => Array.isArray(keys) && keys.some(key => artSubjectOrder.includes(subjectKey(key)))) || [];
    const preferredKeys = preferred.map(subjectKey).filter(key => artSubjectOrder.includes(key));
    const unrestricted = grants.some(grant => grant.scopeType !== 'single_subject' && grant.allowedSubject == null);
    const granted = new Set(grants.map(grant => subjectKey(grant.allowedSubject)).filter(key => artSubjectOrder.includes(key)));
    const keys = grants.length && !unrestricted
      ? [...preferredKeys.filter(key => granted.has(key)), ...artSubjectOrder.filter(key => granted.has(key))]
      : preferredKeys;
    return { subjectKeys: Array.from(new Set(keys)), internal: fullTimeScene || grants.some(grant => grant.scopeType === 'full_sprint') };
  }

  function acceptSession(result) {
    const account = { ...result, ...result?.account, ...result?.session };
    if (!Object.hasOwn(roleRoutes, account.role)) return null;
    accountSession = {
      verified: true,
      role: account.role,
      sessionAccount: account.sessionAccount === true,
      accessRole: account.role,
      redirectTo: roleRoutes[account.role],
      membershipStatus: account.membershipStatus || 'free',
      membershipExpiresAt: account.membershipExpiresAt || '',
      subscriptions: Array.isArray(account.subscriptions) ? account.subscriptions : [],
      scopedMembership: account.scopedMembership === true || account.premium === true && account.unrestricted === false,
      premium: account.membershipStatus === 'active' || ['admin', 'teacher'].includes(account.role),
      accountId: account.accountId || account.id || '',
      loginName: account.loginName || account.username || '',
      displayName: account.displayName || '',
      studentId: account.studentId || (account.role === 'student' ? account.id : '') || '',
      studentAlias: account.studentAlias || account.displayName || '',
      gradeBand: account.gradeBand || '',
      stage: account.stage || (account.gradeBand === 'art' ? 'art_culture' : account.gradeBand) || '',
      user_scene: account.user_scene || account.userScene || 'online_member',
      learnerCategory: account.learnerCategory || '',
      lockedTargetScore: Number(account.lockedTargetScore) || null,
      subjectKeys: Array.isArray(account.subjectKeys) ? account.subjectKeys : [],
      enrolledSubjects: Array.isArray(account.enrolledSubjects) ? account.enrolledSubjects : null,
      allowedSubjectKeys: Array.isArray(account.allowedSubjectKeys) ? account.allowedSubjectKeys : [],
      trial: Boolean(account.trial)
    };
    window.MingshiOfflineRecitation?.remember(account);
    return accountSession;
  }

  function buildHeaders(extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    const code = getAccessCode();
    if (code) headers['X-Paper-Access-Code'] = code;
    return headers;
  }

  function openMembershipForError(data, { includeFree = false, feature } = {}) {
    if (getArtLearningScope()) return false;
    const locked = ['membership_subject_required', 'membership_subject_locked', 'membership_scope_required'].includes(data?.error);
    if (!locked && !(includeFree && data?.error === 'membership_required')) return false;
    window.MingshiV2App?.openMembership({ message: data.message, feature, trackBand: data.trackBand || data.allowedBand || data.band });
    return true;
  }

  let checkingSession;
  async function recheckSession(owner) {
    if (checkingSession?.owner === owner) return checkingSession.promise;
    const code = getAdminAccessCode();
    const probe = code
      ? requestJson('/api/v1/auth/status', { credentials: 'omit', timeoutMs: 8000 })
      : requestJson('/api/auth/session', { publicPreview: true, timeoutMs: 8000 });
    const promise = probe.then(data => code ? data.verified === false : data.authenticated === false,
      error => error.status === 401).then(expired => {
      if (!expired || owner !== accountSession || code !== getAdminAccessCode()) return;
      window.MingshiOfflineRecitation?.forget();
      setSessionAuth('');
      window.dispatchEvent(new CustomEvent('mrxu-session-expired', { detail: { role: owner.role } }));
    }).finally(() => { if (checkingSession?.owner === owner) checkingSession = null; });
    checkingSession = { owner, promise };
    return promise;
  }

  // Re-submit only the blocked action's identity. The server records an application
  // or purchase intent instead of executing the export, then checks the original route again.
  window.MrxuExportPermission = function (data,url,opts={}) {
    if(data?.error!=='library_download_required'||new URL(url,location.href).origin!==location.origin)return false;
    const dialog=document.createElement('dialog');
    dialog.style.cssText='max-width:min(92vw,440px);border:1px solid #d6e6e1;border-radius:16px;padding:24px;color:#20443b';
    const message=document.createElement('p');
    const eligible=['locked','revoked','cancelled','declined'].includes(data.state);
    message.textContent=eligible?'下载本项教学资料需单独申请权限或购买使用。':'本项已提交，请到「我的下载」查看处理状态。';
    const status=document.createElement('p');status.setAttribute('role','status');
    const add=(label,action)=>{const btn=document.createElement('button');btn.className='v2-btn';btn.textContent=label;btn.type='button';btn.style.margin='8px 6px 0 0';btn.onclick=action;dialog.append(btn)};
    dialog.append(message,status);
    if(eligible)for(const [label,intent] of [['单独申请权限','apply'],['购买使用','buy']])add(label,async()=>{
      const body=opts.body;
      const controls=Array.from(dialog.querySelectorAll('button'));
      controls.forEach(b=>b.disabled=true);
      try{
        const r=await fetch(url,{method:'POST',headers:buildHeaders({'Content-Type':'application/json','X-Library-Intent':intent,'X-Library-Original':opts.method||'GET'}),
          body:body?(typeof body==='string'?body:JSON.stringify(body)):'{}'});
        const result=await r.json();if(!r.ok||!result.ok)throw Error(result.message||'操作未完成');
        status.textContent='已提交。请在总览中查看进度，开通后回到原入口下载。';
        controls.slice(0,2).forEach(b=>b.hidden=true);
      }catch(e){status.textContent=e.message}finally{controls.forEach(b=>b.disabled=false)}
    });
    add('查看我的下载',()=>window.open('/content-library#downloads','_blank','noopener'));
    add('关闭',()=>dialog.close());dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
    return true;
  };
  async function requestJson(url, opts = {}) {
    const owner = accountSession;
    const timeoutMs = Number(opts.timeoutMs || 15000);
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const signal = opts.signal && controller ? AbortSignal.any([opts.signal, controller.signal]) : opts.signal || controller?.signal;
    try {
      const formBody = typeof FormData === 'function' && opts.body instanceof FormData;
      const headers = opts.publicPreview ? { 'Content-Type': 'application/json', ...opts.headers } : buildHeaders(opts.headers || {});
      if (formBody) delete headers['Content-Type'];
      const res = await fetch(url, {
        method: opts.method || 'GET',
        credentials: opts.credentials || (!opts.publicPreview && getAdminAccessCode() ? 'omit' : 'same-origin'),
        ...(opts.cache ? { cache: opts.cache } : {}),
        headers,
        ...(opts.body ? { body: formBody ? opts.body : JSON.stringify(opts.body) } : {}),
        ...(signal ? { signal } : {})
      });
      const data = await res.json().catch(error => {
        if (res.ok && (signal?.aborted || ['/api/auth/session', '/api/v1/auth/status'].includes(url))) throw error;
        return {};
      });
      if (!res.ok) {
        if(data?.error==='library_download_required')window.MrxuExportPermission(data,url,opts);
        if (/^\/api\/(?:v1\/knowledge|qbank|v1\/questions)(?:\/|\?|$)/.test(url) &&
            (res.status>=500 || /D1_ERROR|SQLITE_|no such table|database is locked|constraint failed|SELECT .+ FROM/i.test([data.message,data.error].join(' ')))) {
          throw Object.assign(new Error('学习资料暂时无法读取，筛选条件已保留。请重试。'),{status:res.status,code:'library_unavailable'});
        }
        const err = new Error(data.message || (data.code === 'TRIAL_EXHAUSTED'
          ? window.MrxuTrialAccess?.notice(data.subject, data.module) : data.error) || `请求失败 (${res.status})`);
        err.status = res.status;
        err.code = data.code || data.error || '';
        err.data = data;
        if (res.status === 401 && owner && owner === accountSession && !opts.publicPreview &&
            !/^\/api\/(?:v1\/)?auth\//.test(url) && url !== '/api/admin/password') {
          void recheckSession(owner);
        }
        if (res.status === 403 && err.code !== 'TRIAL_EXHAUSTED' && opts.upgradeOnLocked !== false) {
          openMembershipForError(data, { includeFree: opts.upgradeOnLocked === true });
        }
        throw err;
      }
      if (res.headers?.get('X-Mrxu-Trial') === '1') data.trial = true;
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function authenticate(route, body) {
    const result = await requestJson('/api/auth/' + route, { method: 'POST', body, publicPreview: true });
    setSessionAuth('');
    if (!result.ok || !acceptSession(result)) throw new Error('账号认证未完成，请重试。');
    if (!accountSession.accountId) await restoreSessionAuth();
    return result;
  }

  async function verifyAdminAccessCode(value) {
    const code = String(value || '').trim();
    const result = await requestJson('/api/v1/auth/verify', {
      method: 'POST', body: { accessCode: code, role: 'admin' }, publicPreview: true, credentials: 'omit'
    });
    if (result.verified !== true || result.role !== 'admin') throw new Error('请核对管理员访问码后重试。');
    await requestJson('/api/auth/logout', { method: 'POST', publicPreview: true });
    window.MingshiOfflineRecitation?.forget();
    setSessionAuth(code, 'admin', result);
    return getSessionAuth();
  }

  async function restoreSessionAuth({anonymousEntry=false}={}) {
    const code = getAdminAccessCode();
    // The private, uncached login document was served without a session cookie.
    // A tab's admin code and all authenticated opens still need live validation.
    if (anonymousEntry && !code && !accountSession) {
      window.MingshiOfflineRecitation?.forget();
      return null;
    }
    if (code) {
      const result = await requestJson('/api/v1/auth/status', { credentials: 'omit', timeoutMs: 8000 });
      if (code !== getAdminAccessCode()) return getSessionAuth();
      if (result.verified === true && result.role === 'admin') return acceptSession(result);
      setSessionAuth('');
    }
    try {
      const result = await requestJson('/api/auth/session', { publicPreview: true, timeoutMs: 8000,
        headers: { 'X-Mrxu-Session-Probe':'1' } });
      if (result.authenticated !== false) {
        const restored = result.ok && acceptSession(result);
        if (!restored) throw new Error('无法确认账号身份，请重新连接。');
        return restored;
      }
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    window.MingshiOfflineRecitation?.forget();
    return accountSession = null;
  }

  async function logout() {
    if (!getAdminAccessCode()) await requestJson('/api/auth/logout', { method: 'POST', publicPreview: true });
    window.MingshiOfflineRecitation?.forget();
    setSessionAuth('');
  }

  function cloneFallbackCatalog() {
    const fb = window.MingshiV2Data?.FALLBACK_CATALOG || { junior: {}, senior: {} };
    return JSON.parse(JSON.stringify(fb));
  }

  async function loadBootstrapCatalog() {
    const fallback = cloneFallbackCatalog();
    const subjectOrder = JSON.parse(JSON.stringify(window.MingshiV2Data?.SUBJECT_ORDER || { junior: [], senior: [] }));

    if (isLoggedIn()) {
      try {
        const boot = await requestJson('/api/v1/bootstrap', { timeoutMs: 8000 });
        if (boot?.catalog && (boot.catalog.junior || boot.catalog.senior)) {
          const courseOrder = { ...subjectOrder };
          for (const [stage, rows] of Object.entries(boot.subjectOrder || {})) {
            if (!Array.isArray(rows)) continue;
            const scoring = new Map((subjectOrder[stage] || []).map(row => [row.key, row.maxScore]));
            courseOrder[stage] = rows.map(row => ({ ...row, maxScore: row.maxScore ?? scoring.get(row.key) }));
          }
          return {
            source: 'd1_bootstrap',
            catalog: boot.catalog,
            subjectOrder: courseOrder,
            nodeQuestionCounts: boot.nodeQuestionCounts || {}
          };
        }
      } catch (_) {}
    }

    const [treeRes, juniorMath] = await Promise.all([
      requestJson('/api/v1/art-sprint/catalog-tree', { timeoutMs: 5000 }).catch(() => null),
      requestJson('/api/v1/combat/guest/junior-math-catalog', { timeoutMs: 5000 }).catch(() => null)
    ]);
    if (treeRes?.ok && Array.isArray(treeRes.subjects) && treeRes.subjects.length) {
      for (const s of treeRes.subjects) {
        if (s?.subjectKey && Array.isArray(s.chapters) && s.chapters.length) {
          fallback.senior[s.subjectKey] = {
            stage: 'senior',
            subjectKey: s.subjectKey,
            label: s.label || fallback.senior[s.subjectKey]?.label || s.subjectKey,
            totalNodes: s.chapters.reduce((sum, ch) => sum + (ch.items?.length || 0), 0),
            chapters: s.chapters
          };
        }
      }
    }
    if (juniorMath?.catalog?.chapters?.length) fallback.junior.math = juniorMath.catalog;

    return {
      source: 'fallback_local',
      catalog: fallback,
      subjectOrder,
      nodeQuestionCounts: juniorMath?.nodeQuestionCounts || {}
    };
  }

  async function fetchNodeQuestions(stage, subjectKey, nodeId, nodeTitle, limit = 3) {
    const textbookNode = stage === 'junior' && subjectKey === 'math' && /^junior_math_pep_/.test(nodeId);
    if (isLoggedIn()) {
      try {
        const data = await requestJson(
          `/api/v1/manual/node-questions?nodeId=${encodeURIComponent(nodeId)}&trainingOnly=1&page=1&pageSize=${Math.max(3, limit)}`,
          { timeoutMs: 7000 }
        );
        const rows = Array.isArray(data?.questions) ? data.questions : (Array.isArray(data?.items) ? data.items : []);
        if (rows.length > 0) {
          return rows.filter(q => (q.qId || q.q_id) && !q.isFallback && !q.needsBankReplenish &&
            (q.manualNodeId || q.manual_node_id) === nodeId && (q.subjectKey || q.subject_key || subjectKey) === subjectKey &&
            (!q.stage || q.stage === toBackendStage(stage))).slice(0, limit).map(q => ({
            qId: q.qId || q.q_id,
            stage,
            subjectKey,
            manualNodeId: q.manualNodeId || q.manual_node_id || nodeId,
            manualNodeTitle: nodeTitle || q.manualNodeTitle || nodeId,
            questionType: q.questionType || q.question_type || '综合',
            difficulty: q.difficulty || '中等',
            stem: q.stem || q.stem_text || '',
            options: Array.isArray(q.options) ? q.options : [],
            diagramSvg: q.diagramSvg || q.diagram_svg || '',
            imageUrl: q.imageUrl || q.image_url || '',
            sourceRef: q.sourceRef || q.source_ref || '',
            deepStudy: q.deepStudy,
            isVariant: Boolean(q.isVariant || q.is_variant),
            variantOfId: q.variantOfId || q.variant_of_id || '',
            answer: q.answer || q.answer_text || '略',
            analysis: q.analysis || q.analysis_text || '结合核心考点步骤作答。',
            isFallback: false
          }));
        }
      } catch (_) {}
    }

    if (textbookNode || isLoggedIn()) return [];
    if (window.MingshiV2Data?.getQuestionsForNode) {
      return window.MingshiV2Data.getQuestionsForNode(stage, subjectKey, nodeId, nodeTitle, limit);
    }
    return [];
  }

  async function verifyHandwriting({ taskType = 'practice_general', itemId, stem = '', expectedAnswer = '', imageBase64, gradingMode = 'subjective', profileId, sourceTaskId, context }) {
    if (!isLoggedIn()) {
      return {
        fallbackRequired: true,
        reason: '当前处于本地/访客体验模式，未连接手写 AI 批改服务，请对照标准答案自行核验对错。'
      };
    }
    try {
      const res = await requestJson('/api/verify-handwriting', {
        method: 'POST',
        timeoutMs: 30000,
        body: {
          taskType,
          itemId: String(itemId || 'q_hw'),
          stem: String(stem || ''),
          expectedAnswer: String(expectedAnswer || '参考标准解析'),
          imageBase64,
          gradingMode,
          ...(profileId ? { profileId } : {}),
          ...(sourceTaskId ? { sourceTaskId } : {}),
          ...(context ? { context } : {})
        }
      });
      if (res.pendingReview) return { ...res, fallbackRequired: true, reason: res.feedback || '结论正确、过程待评' };
      return { fallbackRequired: false, ...res };
    } catch (err) {
      return {
        fallbackRequired: true,
        reason: err.message || '手写 AI 核验服务暂不可用，请对照标准答案手动核对。'
      };
    }
  }

  function toBackendStage(stage) {
    return stage === 'junior' ? 'junior' : 'senior';
  }

  async function analyzeSchoolPaper({ imageDataUrl, stage = 'senior', subjectHint = 'auto', consent = true }) {
    if (!isLoggedIn()) {
      const err = new Error('校内试卷 AI 识图需要登录正式学员账号后使用；您可点击“载入校内试卷样例”直接体验完整流程。');
      err.code = 'guest_ai_blocked';
      throw err;
    }
    return await requestJson('/api/paper/analyze', {
      method: 'POST',
      timeoutMs: 90000,
      body: {
        image: imageDataUrl,
        stage: toBackendStage(stage),
        subjectHint,
        consent: Boolean(consent)
      }
    });
  }

  async function assembleTargetedExam({ stage = 'senior', subjectKey = 'math', nodeIds = [], wrongIds = [], count = 8, examTitle = '' }) {
    if (isLoggedIn()) {
      try {
        const res = await requestJson('/api/v1/exams/assemble-manual', {
          method: 'POST',
          timeoutMs: 12000,
          body: {
            stage: toBackendStage(stage),
            subjectKey,
            selectedNodeIds: nodeIds,
            selectedQuestionIds: wrongIds,
            trainingOnly: true,
            counts: {
              basic: Math.max(2, Math.round(count * 0.4)),
              medium: Math.max(2, Math.round(count * 0.4)),
              hard: Math.max(1, count - Math.round(count * 0.4) * 2)
            },
            examTitle
          }
        });
        if (res?.exam?.questions?.length) {
          return res.exam;
        }
      } catch (_) {}
    }
    return null;
  }

  function downloadClientWordHtml({ title, subtitle = '', sections = [], fileName = '学习讲义.doc' }) {
    if (window.MingshiWechatDownload?.block()) return { ok: false, blocked: true, downloadGuided: true };
    const secHtml = sections.map(sec => {
      const items = Array.isArray(sec.items) ? sec.items : [];
      const bodyText = sec.body ? `<p>${escapeHtml(sec.body)}</p>` : '';
      const listHtml = items.length
        ? `<ol>${items.map(it => `<li style="margin-bottom:10px;">${escapeHtml(it).replace(/\n/g, '<br>')}</li>`).join('')}</ol>`
        : '';
      return `<h2 style="font-size:15pt;color:#1D4ED8;border-bottom:1px solid #CBD5E1;padding-bottom:4px;">${escapeHtml(sec.heading || '')}</h2>${bodyText}${listHtml}`;
    }).join('');

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="zh-CN">
<head><meta charset="UTF-8"><title>${escapeHtml(title)}</title></head>
<body style="font-family:'Microsoft YaHei',SimSun,sans-serif;line-height:1.7;color:#0F172A;">
  <h1 style="font-size:18pt;text-align:center;margin-bottom:4px;">${escapeHtml(title)}</h1>
  ${subtitle ? `<p style="text-align:center;color:#475569;font-size:10.5pt;margin-top:0;">${escapeHtml(subtitle)}</p>` : ''}
  ${secHtml}
</body>
</html>`;

    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.doc') || fileName.endsWith('.docx') ? fileName : `${fileName}.doc`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1000);
    return { ok: true, mode: 'client_word' };
  }

  async function exportPrintableWord({ title, subtitle = '', sections = [], fileName = '靶向练习讲义', stage, subjectKey }) {
    if (isLoggedIn() && !hasPremiumAccess()) {
      window.MingshiV2App?.openMembership({ feature: '下载 Word 讲义' });
      return { ok: false, membershipRequired: true };
    }
    if (isLoggedIn() && window.MingshiDownloads && typeof window.MingshiDownloads.exportDocx === 'function') {
      try {
        return await window.MingshiDownloads.exportDocx({
          docType: 'generic_doc',
          stage,
          subjectKey,
          genericPayload: {
            title,
            subtitle,
            fileName: fileName.endsWith('.docx') ? fileName : `${fileName}.docx`,
            sections: sections.map(s => ({
              heading: s.heading,
              paragraphs: [
                ...(s.body ? [s.body] : []),
                ...((s.items || []).map((x, idx) => `${idx + 1}. ${x}`))
              ]
            }))
          }
        });
      } catch (error) {
        if (error.membershipLocked) return { ok: false, membershipRequired: true };
        if (accountSession?.scopedMembership) return { ok: false };
      }
    }
    if (accountSession?.scopedMembership) return { ok: false };
    return downloadClientWordHtml({ title, subtitle, sections, fileName: `${fileName}.doc` });
  }

  function printHtmlDocument({ title, subtitle = '', htmlBody = '' }) {
    const sheet = document.getElementById('v2PrintSheet');
    if (!sheet) {
      window.print();
      return;
    }
    sheet.innerHTML = `
      <div style="border-bottom:2px solid #0F172A;padding-bottom:8px;margin-bottom:16px;">
        <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(title)}</h1>
        ${subtitle ? `<div style="font-size:13px;color:#475569;">${escapeHtml(subtitle)}</div>` : ''}
      </div>
      <div>${htmlBody}</div>
    `;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(sheet, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (_) {}
    }
    setTimeout(() => window.print(), 120);
  }

  async function submitTrainingResult(attempt) {
    if (!isLoggedIn() || getRole() !== 'student' || getSessionAuth()?.studentId !== attempt.studentId) {
      throw new Error('账号已切换，请使用原账号重试。');
    }
    return requestJson('/api/v1/exams/training-result', { method:'POST', body:attempt, timeoutMs:15000 });
  }

  async function syncToCloudD1(snapshot) {
    if (!isLoggedIn()) return { skipped: true };
    if (getRole() !== 'admin') return { error:true, skipped:true };
    snapshot = window.MingshiV2Store?.durableLearningState?.(snapshot) || snapshot;
    try {
      const studentId = snapshot.studentId || 'stu_v2_default';
      return await requestJson('/api/v1/cloud/student/save', {
        method: 'POST',
        timeoutMs: 8000,
        body: {
          studentId,
          workspace: {
            studentId,
            role: getRole(),
            manualStage: toBackendStage(snapshot.stage),
            manualSubject: snapshot.selectedSubject,
            thresholds: {
              redErrorRate: (100 - snapshot.thresholds.yellowMin) / 100,
              yellowErrorRate: (100 - snapshot.thresholds.greenMin) / 100,
              redConsecutiveWrong: 2
            },
            profile: {
              studentName: snapshot.studentAlias || '学员01',
              stage: toBackendStage(snapshot.stage),
              grade: snapshot.stage === 'junior' ? '九年级（初三冲刺）' : (snapshot.stage === 'art_culture' ? '高三艺考文化课冲刺' : '高三文化课冲刺'),
              enrollmentCategory: 'graduation_sprint',
              sprintSubType: snapshot.stage === 'art_culture' ? 'gaokao_art' : (snapshot.stage === 'junior' ? 'zhongkao' : 'gaokao_culture'),
              province: '湖北省',
              studyRhythm: snapshot.studyMode || 'part_time'
            },
            v2State: {
              stage: snapshot.stage,
              targetScoreTier: snapshot.targetScoreTier || 400,
              goalPlanning: snapshot.goalPlanning || null,
              studyMode: snapshot.studyMode || 'full_time',
              lastRuminationDate: snapshot.lastRuminationDate || '',
              thresholds: snapshot.thresholds,
              nodeStats: snapshot.nodeStats,
              teacherHelpMap: snapshot.teacherHelpMap || {},
              dailyTasks: snapshot.dailyTasks,
              wrongBank: snapshot.wrongBank,
              examReports: (snapshot.examReports || []).slice(0, 10),
              externalMockScores: (snapshot.externalMockScores || []).slice(0, 24),
              subjectBaselines: snapshot.subjectBaselines || {},
              coldStartSubjectAssessments: snapshot.coldStartSubjectAssessments || {},
              battleReports: (snapshot.battleReports || []).slice(0, 10)
            }
          }
        }
      });
    } catch (_) {
      return { error: true };
    }
  }

  async function loadCloudSceneProfile(studentId) {
    return requestJson(`/api/v1/cloud/student?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 8000, cache:'no-store' });
  }

  async function downloadBinaryFile(url, { method = 'GET', body = null, fileName = '学习讲义.docx', feature = '下载 Word 讲义' } = {}) {
    if (/\.(?:docx?|pdf)$/i.test(fileName) && window.MingshiWechatDownload?.block()) return { ok: false, blocked: true, downloadGuided: true };
    const res = await fetch(url, {
      method,
      headers: buildHeaders(),
      credentials: getAdminAccessCode() ? 'omit' : 'same-origin',
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      if (errData?.error==='library_download_required')window.MrxuExportPermission(errData,url,{method,body});
      else if (res.status === 403) openMembershipForError(errData, { includeFree: true, feature });
      throw new Error(errData.message || errData.error || `导出失败 (${res.status})`);
    }
    if (window.MingshiDownloads?.showWechatDownloadGuide?.()) {
      void res.body?.cancel().catch(() => {});
      return { ok: true, downloadGuided: true };
    }
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(objUrl);
      a.remove();
    }, 1500);
    return { ok: true };
  }

  // ==================== 实战四大场景增量 API ====================

  async function fetchGuestQuickTest(subjectKey = 'math', count = 6, stage = 'senior', targetScore = 400) {
    const params = new URLSearchParams({ subjectKey, count, stage, targetScore });
    return requestJson(`/api/v1/combat/guest/quick-test?${params}`, { timeoutMs: 12000 });
  }

  async function fetchGuestSampleHandout(subjectKey = 'math', stage = 'senior', targetScoreTier = 400) {
    return await requestJson('/api/v1/combat/guest/sample-handout', {
      method: 'POST',
      timeoutMs: 12000,
      body: { subjectKey, stage, targetScoreTier }
    });
  }

  async function downloadGuestSampleDocx(subjectKey = 'math', stage = 'senior', targetScoreTier = 400) {
    return await downloadBinaryFile('/api/v1/combat/guest/sample-handout-docx', {
      method: 'POST',
      body: { subjectKey, stage, targetScoreTier },
      fileName: `示例九维母题讲义_${subjectKey}.docx`
    });
  }

  async function bindGuestProfile(payload) {
    return requestJson('/api/v1/combat/guest/bind', { method: 'POST', body: payload, timeoutMs: 12000 });
  }

  async function fetchRecitationPack(subjectKey = 'all', studentId = '', limit = 15) {
    return await requestJson(`/api/v1/combat/recitation/pack?subjectKey=${encodeURIComponent(subjectKey)}&studentId=${encodeURIComponent(studentId)}&limit=${encodeURIComponent(limit)}`, { timeoutMs: 10000 });
  }

  async function fetchMemberStatus(studentId = '') {
    return await requestJson(`/api/v1/combat/member/status?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 8000 });
  }

  async function redeemMemberCode({ code, studentId = '', allowedSubject = '', allowedSubjects = [] }) {
    const path = code.startsWith('KDXD-') ? '/api/v1/membership/redeem' : '/api/membership/activate';
    const data = await requestJson(path, {
      method: 'POST',
      timeoutMs: 10000,
      body: { code, ...(studentId ? { studentId } : {}), ...(allowedSubjects.length ? { allowed_subjects: allowedSubjects }
        : allowedSubject ? { allowedSubject } : {}) }
    });
    await restoreSessionAuth();
    return data;
  }

  async function submitHelpRequest(payload) {
    return await requestJson('/api/v1/combat/help-request', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  async function fetchMyHelpAndDispatches(studentId = '') {
    return await requestJson(`/api/v1/combat/help-requests/my?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 10000 });
  }

  async function fetchDispatchHandout(dispatchId) {
    return await requestJson(`/api/v1/combat/dispatch-handout/${encodeURIComponent(dispatchId)}`, { timeoutMs: 10000 });
  }

  async function downloadDispatchDocx(dispatchId, fileName = '面授攻坚讲义.docx') {
    return await downloadBinaryFile(`/api/v1/combat/dispatch-handout/${encodeURIComponent(dispatchId)}/docx`, {
      method: 'GET',
      fileName
    });
  }

  async function submitDispatchAcceptance(payload) {
    return await requestJson('/api/v1/combat/dispatch-acceptance/submit', {
      method: 'POST',
      timeoutMs: 12000,
      body: payload
    });
  }

  async function syncTargetScoreTier({ studentId = '', profileId = '', targetScoreTier = 400, targetScore, goalPlanning }) {
    return await requestJson('/api/v1/combat/target-tier', {
      method: 'POST',
      timeoutMs: 10000,
      body: { studentId, profileId, targetScoreTier, targetScore, goalPlanning }
    });
  }

  async function fetchRuminationStatus(studentId = '', studyMode = 'full_time') {
    return await requestJson(`/api/v1/combat/rumination/status?studentId=${encodeURIComponent(studentId)}&studyMode=${encodeURIComponent(studyMode)}`, { timeoutMs: 10000 });
  }

  async function completeRumination(payload) {
    return await requestJson('/api/v1/combat/rumination/complete', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  async function generateBattleReport(payload) {
    return await requestJson('/api/v1/combat/battle-report/generate', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  function manualQuestion(action, data) {
    return requestJson('/api/v1/admin/ingest-commit?manual=' + encodeURIComponent(action), {
      method: 'POST', body: data, timeoutMs: 45000, cache: 'no-store'
    });
  }

  async function fetchAdminDispatchBoard(subjectKey = 'all', status = 'all', category = 'all') {
    const params = new URLSearchParams({ subjectKey, status, category });
    return requestJson(`/api/v1/combat/admin/dispatch-board?${params}`, { timeoutMs: 12000 });
  }

  async function createAdminDispatchHandout(payload) {
    return await requestJson('/api/v1/combat/admin/dispatch-handout', {
      method: 'POST',
      timeoutMs: 20000,
      body: payload
    });
  }

  function fetchAdminUsers(q = '', offset = 0) {
    const params = new URLSearchParams({ q, offset: String(offset) });
    return requestJson(`/api/v1/combat/admin/users?${params}`);
  }

  function updateAdminUser(payload) {
    return requestJson('/api/v1/combat/admin/users/update', { method: 'POST', body: payload });
  }

  function fetchAdminLessonBoard(studentId) {
    return requestJson(`/api/v1/combat/admin/lesson-board?${new URLSearchParams({ studentId })}`, { timeoutMs: 15000 });
  }

  function previewAdminLessonHandout(payload) {
    return requestJson('/api/v1/combat/admin/lesson-handout/preview', { method: 'POST', body: payload, timeoutMs: 20000 });
  }

  function completeAdminLesson(payload) {
    return requestJson('/api/v1/combat/admin/lesson-complete', { method: 'POST', body: payload, timeoutMs: 15000 });
  }

  async function downloadLessonDocument(path, payload, fileName) {
    const result = await downloadBinaryFile(path, { method: 'POST', body: payload, fileName });
    window.MingshiDownloads?.refreshList?.({ silent: true });
    return result;
  }

  function downloadAdminLessonDocx(payload, fileName = '面授讲义.docx') {
    return downloadLessonDocument('/api/v1/combat/admin/lesson-handout/docx', payload, fileName);
  }

  function downloadPlanLessonDocx(payload, fileName = '面授讲义.docx') {
    return downloadLessonDocument('/api/plan/lesson-handout/docx', payload, fileName);
  }

  function downloadFamilyReport(payload, fileName = '家长学情周报.docx') {
    return downloadLessonDocument('/api/v1/combat/family-report/docx', payload, fileName);
  }

  async function downloadSceneHandout(payload, fileName) {
    const result = await downloadBinaryFile('/api/v1/combat/scene-handout/docx', {
      method: 'POST',
      body: payload,
      fileName
    });
    window.MingshiDownloads?.refreshList?.({ silent: true });
    return result;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.MingshiV2Api = {
    getAccessCode,
    getRole,
    getSessionAuth,
    setSessionAuth,
    isLoggedIn,
    hasPremiumAccess,
    getArtLearningScope,
    login: credentials => authenticate('login', credentials),
    register: details => authenticate('register', details),
    verifyAdminAccessCode,
    restoreSessionAuth,
    logout,
    requestJson,
    openMembershipForError,
    downloadBinaryDocx: downloadBinaryFile,
    downloadBinaryFile,
    loadBootstrapCatalog,
    fetchNodeQuestions,
    verifyHandwriting,
    analyzeSchoolPaper,
    assembleTargetedExam,
    exportPrintableWord,
    printHtmlDocument,
    syncToCloudD1,
    submitTrainingResult,
    loadCloudSceneProfile,
    fetchGuestQuickTest,
    fetchGuestSampleHandout,
    downloadGuestSampleDocx,
    bindGuestProfile,
    fetchRecitationPack,
    fetchMemberStatus,
    redeemMemberCode,
    submitHelpRequest,
    fetchMyHelpAndDispatches,
    fetchDispatchHandout,
    downloadDispatchDocx,
    submitDispatchAcceptance,
    syncTargetScoreTier,
    fetchRuminationStatus,
    completeRumination,
    generateBattleReport,
    fetchAdminDispatchBoard,
    manualQuestion,
    createAdminDispatchHandout,
    downloadSceneHandout,
    fetchAdminUsers,
    updateAdminUser,
    fetchAdminLessonBoard,
    previewAdminLessonHandout,
    completeAdminLesson,
    downloadAdminLessonDocx,
    downloadPlanLessonDocx,
    downloadFamilyReport,
    escapeHtml
  };
})();

