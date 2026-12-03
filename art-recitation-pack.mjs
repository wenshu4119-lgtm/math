/**
 * 艺考生文化课百日冲刺 · 五科分栏高密度成组块背诵引擎 & 挖空默写生成器
 * 纯 D1 + 静态精编教研组块驱动（0 AI 额度消耗）
 */

import {
  tokenizeMathSegments,
  protectMathBlocks,
  restoreMathBlocks,
  safeSlicePreservingMath,
  sanitizeBrokenLatexText,
  hasBrokenLatexOrOddDollar,
  splitOutsideMath,
  splitFirstColonOutsideMath
} from './latex-math-utils.mjs';

export {
  tokenizeMathSegments,
  protectMathBlocks,
  restoreMathBlocks,
  safeSlicePreservingMath,
  sanitizeBrokenLatexText,
  hasBrokenLatexOrOddDollar,
  splitOutsideMath,
  splitFirstColonOutsideMath
};

export const RECITATION_SECTION_ORDER = ['en', 'cn', 'hist', 'politics', 'geo'];

export const RECITATION_SECTION_META = {
  en: {
    subjectKey: 'en',
    subjectLabel: '英语必背区',
    shortLabel: '英语',
    icon: '🇬🇧',
    slotSession: 'morning',
    quotaHint: '25~30 核心词群（音标/考义/派生/真题搭配）+ 5 组黄金短语/功能句型',
    accentColor: '#1D4ED8',
    badgeBg: '#DBEAFE'
  },
  cn: {
    subjectKey: 'cn',
    subjectLabel: '语文必背区',
    shortLabel: '语文',
    icon: '📜',
    slotSession: 'morning',
    quotaHint: '1 组连续上下文古诗文（含易错字与题眼）+ 5 组成语病句 + 1 套人物作文素材包',
    accentColor: '#0F766E',
    badgeBg: '#CCFBF1'
  },
  hist: {
    subjectKey: 'hist',
    subjectLabel: '历史必背区',
    shortLabel: '历史',
    icon: '🏛️',
    slotSession: 'evening',
    quotaHint: '1 个时间轴阶段专题包（5~6 条“精确时间+事件+原因+内容+影响”完整因果链）',
    accentColor: '#B45309',
    badgeBg: '#FEF3C7'
  },
  politics: {
    subjectKey: 'politics',
    subjectLabel: '政治必背区',
    shortLabel: '政治',
    icon: '⚖️',
    slotSession: 'evening',
    quotaHint: '1 个课本框题核心术语群（5 条主观题阅卷采分术语链）+ 2 组易混概念辨析',
    accentColor: '#7C3AED',
    badgeBg: '#EDE9FE'
  },
  geo: {
    subjectKey: 'geo',
    subjectLabel: '地理必背区',
    shortLabel: '地理',
    icon: '🌍',
    slotSession: 'evening',
    quotaHint: '1 套高频成因/区位/措施答题模板 + 4 条“地理要素→演变过程→地理特征”因果链',
    accentColor: '#047857',
    badgeBg: '#D1FAE5'
  }
};

export const CURATED_EN_WRITING_PATTERNS = [
  { funcTag: '引出观点', title: '话题引出句 · 当下普遍认同', pattern: 'When it comes to [主题], an increasing number of people hold the firm belief that...', meaning: '当谈及某话题时，越来越多的人坚定认为……', example: 'When it comes to cultural heritage protection, people hold that digital technology bridges tradition and youth.' },
  { funcTag: '引出观点', title: '开篇点题句 · 正反观点碰撞', pattern: 'Opinions are sharply divided on whether [议题]. Some advocate that..., while others argue...', meaning: '对于该议题人们意见分歧：一些人主张……而另一些人认为……', example: 'Opinions are divided on whether AI tools should enter art classrooms.' },
  { funcTag: '转折对比', title: '让步转折句 · 否定表面看实质', pattern: 'Admittedly, [让步事实] brings short-term convenience; nevertheless, its long-term impact should never be overlooked.', meaning: '诚然这带来了短期便利，然而其深远影响绝不容忽视。', example: 'Admittedly, fast reading saves time; nevertheless, deep thinking should never be overlooked.' },
  { funcTag: '转折对比', title: '强对比句式 · 远胜于/而非', pattern: 'Far from being a burden, [核心词] serves as a powerful driving force rather than an obstacle.', meaning: '远非负担，它更是一股强大动力而非阻碍。', example: 'Far from being a burden, daily vocabulary drills serve as a driving force for reading speed.' },
  { funcTag: '举例论证', title: '典型例证句 · 以某事为例', pattern: 'Take [案例] as a vivid illustration, which demonstrates beyond doubt that...', meaning: '以……为例即可生动印证，毫无疑问……', example: 'Take the Dunhuang digital gallery as an illustration, which shows tradition thrives through innovation.' },
  { funcTag: '递进深化', title: '因果递进句 · 不仅而且', pattern: 'Not only does [做法] cultivate [能力], but it also lays a solid foundation for [长远目标].', meaning: '不仅培养了……能力，而且为……打下坚实基础。', example: 'Not only does morning recitation sharpen memory, but it also boosts exam confidence.' },
  { funcTag: '递进深化', title: '倒装强调句 · 唯有如此方能', pattern: 'Only when we strike a balance between [A] and [B] can we truly achieve sustainable progress.', meaning: '只有当我们在 A 与 B 之间取得平衡，才能真正实现可持续进步。', example: 'Only when we balance art training with cultural study can we realize our dream.' },
  { funcTag: '结尾升华', title: '呼吁收束句 · 从此刻从我做起', pattern: 'It is high time that we took concrete measures to [行动], thus creating a brighter future for...', meaning: '是时候采取切实措施去……，从而开创更光明的未来。', example: 'It is high time that we took concrete steps to turn weak points into scoring strengths.' },
  { funcTag: '结尾升华', title: '价值升华句 · 个人与时代共鸣', pattern: 'In conclusion, perseverance combined with scientific methods makes what seems impossible within reach.', meaning: '总之，坚持与科学方法结合会让看似遥不可及的目标触手可及。', example: 'Perseverance combined with targeted review makes your ideal university within reach.' },
  { funcTag: '引出观点', title: '书信/应用文 · 写信目的高频框架', pattern: 'Knowing that you show keen interest in [主题], I am writing to share my practical suggestions concerning...', meaning: '得知你对……浓厚兴趣，特写信分享关于……的实用建议。', example: 'Knowing that you are curious about Chinese calligraphy, I am writing to invite you to the exhibition.' },
  { funcTag: '转折对比', title: '对比衔接句 · 与传统模式相比', pattern: 'In sharp contrast to traditional methods, this interactive approach significantly enhances students’ engagement.', meaning: '与传统方法形成鲜明对比，这种互动方式显著提升了参与度。', example: 'In sharp contrast to rote memorization, contextual reading builds lasting retention.' },
  { funcTag: '结尾升华', title: '倡议结尾句 · 期待携手共行', pattern: 'Every small effort counts. Let us join hands and commit ourselves to making a lasting difference.', meaning: '点滴努力皆有意义，让我们携手致力于带来持久改变。', example: 'Every small step counts in the 100-day sprint; let us make a lasting difference.' }
];

export const CURATED_CN_POEM_PASSAGES = [
  {
    title: '苏轼《赤壁赋》（宇宙人生哲理连段）',
    lines: [
      '客亦知夫水与月乎？逝者如斯，而未尝往也；盈虚者如彼，而卒莫消长也。',
      '盖将自其变者而观之，则天地曾不能以一瞬；自其不变者而观之，则物与我皆无尽也，而又何羡乎！',
      '且夫天地之间，物各有主，苟非吾之所有，虽一毫而莫取。',
      '惟江上之清风，与山间之明月，耳得之而为声，目遇之而成色，取之无禁，用之不竭，是造物者之无尽藏也，而吾与子之所共适。'
    ],
    confusableChars: ['盈虚（勿写赢）', '卒（终究，非猝）', '一毫（非一豪）', '无尽藏（非长）', '共适（享用，非共食）'],
    examHints: [
      '【理解性默写题眼提示①】从“变”与“不变”辩证角度指出万物与人类都无穷尽的两句：自其不变者而观之，则物与我皆无尽也。',
      '【理解性默写题眼提示②】写清风明月取用不竭、大自然无穷宝藏的句子：取之无禁，用之不竭，是造物者之无尽藏也。'
    ]
  },
  {
    title: '荀子《劝学》（比喻积累与专一连段）',
    lines: [
      '积土成山，风雨兴焉；积水成渊，蛟龙生焉；积善成德，而神明自得，圣心备焉。',
      '故不积跬步，无以至千里；不积小流，无以成江海。',
      '骐骥一跃，不能十步；驽马十驾，功在不舍。',
      '锲而舍之，朽木不折；锲而不舍，金石可镂。',
      '蚓无爪牙之利，筋骨之强，上食埃土，下饮黄泉，用心一也。'
    ],
    confusableChars: ['跬步（足旁圭）', '至千里（非致）', '骐骥（双马旁）', '驽马（非努）', '锲（金旁契）', '镂（金旁娄）', '埃土（非尘）'],
    examHints: [
      '【理解性默写题眼提示①】以雕刻正反对比论证坚持不懈重要性的句子：锲而舍之，朽木不折；锲而不舍，金石可镂。',
      '【理解性默写题眼提示②】借助良马与劣马对比说明坚持就能弥平资质差距的句子：骐骥一跃，不能十步；驽马十驾，功在不舍。'
    ]
  },
  {
    title: '韩愈《师说》（从师之道与择师标准连段）',
    lines: [
      '古之学者必有师。师者，所以传道受业解惑也。',
      '人非生而知之者，孰能无惑？惑而不从师，其为惑也，终不解矣。',
      '生乎吾前，其闻道也固先乎吾，吾从而师之；生乎吾后，其闻道也亦先乎吾，吾从而师之。',
      '吾师道也，夫庸知其年之先后生于吾乎？',
      '是故无贵无贱，无长无少，道之所存，师之所存也。'
    ],
    confusableChars: ['受业（通授，课本原字为受！）', '终不解（非总）', '庸知（非用）', '道之所存（非在）'],
    examHints: [
      '【理解性默写题眼提示①】概括教师三大职责的名句：师者，所以传道受业解惑也（注意“受”不写“授”）。',
      '【理解性默写题眼提示②】提出不论身份年龄、以“道”为唯一择师标准的两句：是故无贵无贱，无长无少，道之所存，师之所存也。'
    ]
  },
  {
    title: '杜甫《登高》（悲秋登临全篇语境）',
    lines: [
      '风急天高猿啸哀，渚清沙白鸟飞回。',
      '无边落木萧萧下，不尽长江滚滚来。',
      '万里悲秋常作客，百年多病独登台。',
      '艰难苦恨繁霜鬓，潦倒新停浊酒杯。'
    ],
    confusableChars: ['猿啸哀（非猿啼）', '渚清（非诸）', '萧萧（草字头肃）', '作客（非做客）', '繁霜鬓（非烦/斑）', '潦倒（水旁）'],
    examHints: [
      '【理解性默写题眼提示①】以落叶与江水营造宏阔沉郁意境、暗喻生命流逝的两句：无边落木萧萧下，不尽长江滚滚来。',
      '【理解性默写题眼提示②】从空间广度与人生晚景凝练“八层悲意”的颈联：万里悲秋常作客，百年多病独登台。'
    ]
  },
  {
    title: '白居易《琵琶行》（听乐沉醉与天涯沦落连段）',
    lines: [
      '冰泉冷涩弦凝绝，凝绝不通声暂歇。',
      '别有幽愁暗恨生，此时无声胜有声。',
      '银瓶乍破水浆迸，铁骑突出刀枪鸣。',
      '东船西舫悄无言，唯见江心秋月白。',
      '同是天涯沦落人，相逢何必曾相识！'
    ],
    confusableChars: ['凝绝（非停绝）', '暂歇（非渐）', '幽愁暗恨（山旁幺）', '乍破（非炸）', '水浆迸（辵旁并）', '舫（舟旁方）', '唯见（非惟）'],
    examHints: [
      '【理解性默写题眼提示①】写演奏停顿时意韵更深、留白传情的名句：别有幽愁暗恨生，此时无声胜有声。',
      '【理解性默写题眼提示②】以听众寂静与江月夜景侧面烘托音乐高超感染力的两句：东船西舫悄无言，唯见江心秋月白。'
    ]
  },
  {
    title: '苏轼《念奴娇·赤壁怀古》（江山豪杰连段）',
    lines: [
      '大江东去，浪淘尽，千古风流人物。',
      '乱石穿空，惊涛拍岸，卷起千堆雪。',
      '江山如画，一时多少豪杰。',
      '羽扇纶巾，谈笑间，樯橹灰飞烟灭。',
      '人生如梦，一尊还酹江月。'
    ],
    confusableChars: ['浪淘尽（非涛）', '穿空（非崩）', '纶巾（绞丝旁，读guān）', '樯橹（木旁啬+木旁鲁，非强虏）', '一尊（通樽，原词作尊）', '酹（酉旁）'],
    examHints: [
      '【理解性默写题眼提示①】从形声色三觉写赤壁江水奇险壮阔的三句：乱石穿空，惊涛拍岸，卷起千堆雪。',
      '【理解性默写题眼提示②】刻画周瑜儒雅镇定、轻松大破曹军的句子：羽扇纶巾，谈笑间，樯橹灰飞烟灭。'
    ]
  },
  {
    title: '杜牧《阿房宫赋》（兴亡警醒连段）',
    lines: [
      '灭六国者六国也，非秦也；族秦者秦也，非天下也。',
      '嗟乎！使六国各爱其人，则足以拒秦；使秦复爱六国之人，则递三世可至万世而为君，谁得而族灭也？',
      '秦人不暇自哀，而后人哀之；后人哀之而不鉴之，亦使后人而复哀后人也。'
    ],
    confusableChars: ['族秦（灭族）', '拒秦（非抗）', '递三世（传代）', '不暇（日旁叚，非假）', '鉴之（以为镜鉴）'],
    examHints: [
      '【理解性默写题眼提示①】一针见血点破六国与秦覆灭内在根源的句子：灭六国者六国也，非秦也；族秦者秦也，非天下也。',
      '【理解性默写题眼提示②】警告唐朝统治者勿重蹈历史覆辙的结尾名句：后人哀之而不鉴之，亦使后人而复哀后人也。'
    ]
  },
  {
    title: '范仲淹《岳阳楼记》（贬谪情怀与忧乐担当连段）',
    lines: [
      '不以物喜，不以己悲，居庙堂之高则忧其民，处江湖之远则忧其君。',
      '是进亦忧，退亦忧。然则何时而乐耶？',
      '其必曰“先天下之忧而忧，后天下之乐而乐”乎！',
      '噫！微斯人，吾谁与归？'
    ],
    confusableChars: ['居庙堂（非处）', '处江湖（非居）', '耶（非也）', '噫（非意）', '微斯人（如果没有这样的人）'],
    examHints: [
      '【理解性默写题眼提示①】表现古仁人超越个人得失的旷达胸襟：不以物喜，不以己悲。',
      '【理解性默写题眼提示②】直抒儒家士大夫政治抱负千古名言：先天下之忧而忧，后天下之乐而乐。'
    ]
  },
  {
    title: '诸葛亮《出师表》（临危受命与忠诚托付连段）',
    lines: [
      '臣本布衣，躬耕于南阳，苟全性命于乱世，不求闻达于诸侯。',
      '先帝不以臣卑鄙，猥自枉屈，三顾臣于草庐之中，咨臣以当世之事，由是感激，遂许先帝以驱驰。',
      '后值倾覆，受任于败军之际，奉命于危难之间，尔来二十有一年矣。'
    ],
    confusableChars: ['躬耕（非公）', '苟全（姑且）', '闻达（非文）', '猥自枉屈（非委）', '驱驰（非驰驱）', '值倾覆（正逢兵败）'],
    examHints: [
      '【理解性默写题眼提示①】陈述自己早年隐居淡泊志向的两句：苟全性命于乱世，不求闻达于诸侯。',
      '【理解性默写题眼提示②】概括自己在蜀汉最危急关头临危受命的两句：受任于败军之际，奉命于危难之间。'
    ]
  },
  {
    title: '辛弃疾《永遇乐·京口北固亭怀古》（英雄感怀连段）',
    lines: [
      '千古江山，英雄无觅，孙仲谋处。',
      '想当年，金戈铁马，气吞万里如虎。',
      '元嘉草草，封狼居胥，赢得仓皇北顾。',
      '凭谁问：廉颇老矣，尚能饭否？'
    ],
    confusableChars: ['无觅（寻觅）', '金戈铁马（非金鼓）', '元嘉草草（宋文帝年号）', '封狼居胥（非胥居）', '赢得（贝旁，非赢利以外误字）', '仓皇北顾（非仓惶）'],
    examHints: [
      '【理解性默写题眼提示①】盛赞刘裕北伐气势如虹的两句：想当年，金戈铁马，气吞万里如虎。',
      '【理解性默写题眼提示②】借南朝宋文帝草率北伐惨败告诫南宋当政者勿重蹈覆辙的三句：元嘉草草，封狼居胥，赢得仓皇北顾。'
    ]
  },
  {
    title: '屈原《离骚》（修身坚持与九死未悔连段）',
    lines: [
      '亦余心之所善兮，虽九死其犹未悔。',
      '怨灵修之浩荡兮，终不察夫民心。',
      '宁溘死以流亡兮，余不忍为此态也。',
      '民生各有所乐兮，余独好修以为常。',
      '虽体解吾犹未变兮，岂余心之可惩？'
    ],
    confusableChars: ['所善兮（非爱）', '犹未悔（犬旁尤）', '浩荡（荒唐）', '溘死（水旁盍，突然死去）', '好修以为常（爱美德修养）', '可惩（心旁）'],
    examHints: [
      '【理解性默写题眼提示①】直抒哪怕经历九次死亡也绝不后悔追求真理之句：亦余心之所善兮，虽九死其犹未悔。',
      '【理解性默写题眼提示②】宁可突然死去流亡也绝不与世俗同流合污的两句：宁溘死以流亡兮，余不忍为此态也。'
    ]
  },
  {
    title: '王勃《滕王阁序》（秋水长天与穷且益坚连段）',
    lines: [
      '潦水尽而寒潭清，烟光凝而暮山紫。',
      '落霞与孤鹜齐飞，秋水共长天一色。',
      '老当益壮，宁移白首之心？穷且益坚，不坠青云之志。',
      '东隅已逝，桑榆非晚。'
    ],
    confusableChars: ['潦水（水旁）', '孤鹜（鸟旁，非骛）', '白首（非白发）', '不坠（土旁，非堕）', '东隅（耳朵旁）', '桑榆（木旁）'],
    examHints: [
      '【理解性默写题眼提示①】色彩动静交融、描绘江南暮秋水天相接的名句：落霞与孤鹜齐飞，秋水共长天一色。',
      '【理解性默写题眼提示②】以境遇困顿反衬志向愈发坚定、常用于逆境励志的两句：穷且益坚，不坠青云之志。'
    ]
  }
];

export const CURATED_CN_ESSAY_MATERIALS = [
  {
    person: '樊锦诗 · “敦煌的女儿”',
    themes: '坚守初心、文化传承、择一事终一生、个人与时代',
    deed: '1963年，25岁的北大才女樊锦诗远赴大漠莫高窟。面对风沙漫天、清苦孤独与多次调回北京的机会，她选择一守就是六十余年。她率先推动敦煌石窟数字化保护，让千年壁画跨越时空永生于云端，兑现了“只要一息尚存，绝不停止守护”的诺言。',
    goldenQuotes: [
      '岁月可以风化砂岩，却风化不了守护者向着文明星火的深情凝望。',
      '真正的光芒，从不喧嚣于浮华之地，而在数十年如一日“择一业、守一窟、终一生”的静水流深里。'
    ]
  },
  {
    person: '南仁东 · “中国天眼”首席科学家',
    themes: '科技创新、默默耕耘、敢为人先、使命担当',
    deed: '为了寻找建“中国天眼”FAST的理想洼地，南仁东从壮年走向暮年，十二年间穿坏胶鞋走遍贵州数百个喀斯特深窝，随后又耗尽十余载心血攻克索网疲劳等世界级难题。直到生命尽头，病痛缠身的他仍守望在群山之巅的射电望远镜旁，为人类听见深空脉冲信号鞠躬尽瘁。',
    goldenQuotes: [
      '二十二载寻山问谷，他把生命铸成一面望向宇宙深处的巨镜，让中国聆听星辰的声音震彻苍穹。',
      '所有看似瞬间惊艳世人的大国重器，背后都沉淀着“板凳甘坐十年冷”的孤勇与执着。'
    ]
  },
  {
    person: '张桂梅 · 大山里的“燃灯校长”',
    themes: '教育奉献、打破偏见、拼搏奋斗、托举希望',
    deed: '看到大山女孩早早辍学命运受限，张桂梅筹办全国第一所全免费女子高中。十余年来她患二十多种疾病、双手贴满膏药，仍每天凌晨五点拿小喇叭催醒学生，送出两千多名女孩走出大山圆梦大学。她以近乎燃尽自己的姿态告诉女孩们：“我生来就是高山而非溪流！”',
    goldenQuotes: [
      '她以病弱之躯作灯芯，烧尽黑夜的偏见与贫瘠，点亮无数山里女孩越过崇山峻岭的光明前途。',
      '一个人的价值从不取决于顺境中的索取，而在于困境中仍愿俯身为他人铺桥渡河的炽热担当。'
    ]
  },
  {
    person: '苏轼 · 逆境中活出明月清风',
    themes: '逆境豁达、精神超脱、苦难转化、审美人生',
    deed: '乌台诗案险些丧命，被贬黄州、惠州、儋州，一路南下至天涯海角。然而苏轼从未被政局泥淖击垮：在黄州他开荒坡地自号“东坡”，写下赤壁二赋与《定风波》；在岭南他啃荔枝兴水利，“日啖荔枝三百颗”。越是被世界挤兑到角落，他越能把苦涩日子酿成诗酒清欢。',
    goldenQuotes: [
      '命运屡屡投之以风雨狂澜，他偏报之以“一蓑烟雨任平生”的竹杖芒鞋与月色清风。',
      '真正的精神强者，不是一生免于跌落尘埃，而是身处泥泞仍保有仰望澄澈明月、自我治愈的余裕。'
    ]
  },
  {
    person: '黄文秀 · 驻村百坭的“青春之花”',
    themes: '青年担当、脚踏实地、无私奉献、理想落地',
    deed: '北师大硕士毕业后，黄文秀放弃大城市高薪工作，主动申请回到家乡广西百色深度贫困村百坭村担任第一书记。一年多里她挨家挨户绘制民情地图，带领村民发展砂糖橘与八角产业，将全村贫困率从22.88%降至2.71%，在山洪夜赶回村护民途中心系群众牺牲在岗位上，年仅30岁。',
    goldenQuotes: [
      '青春最厚重的注脚，不是留在象牙塔里的清谈，而是双脚踩进泥土、把论文写在祖国田野上的笃行。',
      '有些人选择回到起点，不是为了退缩，而是要把自己长成的光带回曾照亮过根脉的土地。'
    ]
  },
  {
    person: '屠呦呦 · 荒草青蒿济苍生',
    themes: '守正创新、古籍启迪、科研坚韧、以身试药',
    deed: '历经190次乙醚提取失败后，屠呦呦从东晋葛洪《肘后备急方》“青蒿一握，以水二升渍，绞取汁”中突发灵感，发现高温会破坏药效，改用低沸点乙醚冷提。为加速新药用于临床，她和团队亲自服药做人体安全试验，最终发现青蒿素拯救全球数百万疟疾患者生命，荣膺诺贝尔奖。',
    goldenQuotes: [
      '古老典籍的一句吉光片羽，遇上千百次实验不肯言弃的目光，便能开出拯救百万生命的科学奇花。',
      '创新从来不是对传统的无根背叛，而是在深挖文明古井时与现代科学精神发生的奇妙共振。'
    ]
  },
  {
    person: '顾诵芬 · 蓝天铸鹰“两院院士”',
    themes: '自主研发、谦逊务实、冲锋一线、终身报国',
    deed: '研制我国自主设计的歼-8Ⅱ战机时，飞机在高空遇到剧烈抖振难题，地面风洞无法完全复现真实气流。近五十岁的总设计师顾诵芬不顾劝阻，三次亲自搭乘伴飞教练机贴近高速试飞战机观察流线、直面生死一线，终于查清病灶攻克跨音速抖振难关，九十高龄仍每日牵挂航空报国。',
    goldenQuotes: [
      '真正的领航者从不躲在图纸之后空谈数据，而是在最关键的险关亲自迎风起飞。',
      '把“别人没有给过我们的底气”亲手画进每一条气动曲线，就是一代科学家最硬核的浪漫。'
    ]
  },
  {
    person: '司马迁 · 忍辱负重著“信史”',
    themes: '苦难与成就、价值选择、生命厚度、独立人格',
    deed: '因替李陵辩言触怒汉武帝，司马迁遭受人生最耻辱的宫刑。若为一死固然可博名节，但他想到未竟的太史公书稿，“人固有一死，或重于泰山，或轻于鸿毛”。他咬牙咽下所有耻辱冷眼，以“究天人之际，通古今之变”的宏愿潜心修书二十余载，留下照耀后世两千年的《史记》。',
    goldenQuotes: [
      '世俗的刀斧可以摧折一个人的体面，却永远割不断一颗向着“信史千秋”燃烧的灵魂。',
      '忍得住他人无法承受的暗夜屈辱，才配得上把自己的名字刻进人类文明永不褪色的丰碑。'
    ]
  },
  {
    person: '林俊德 · 生命最后一息冲锋的“马兰将军”',
    themes: '敬业专注、分秒必争、淡泊名利、家国情怀',
    deed: '隐姓埋名扎根罗布泊戈壁52年，林俊德参与了中国全部核试验，从青丝算盘熬成白发院士。确诊胆管癌晚期后他坚决拒绝手术昏迷，在病房佩戴氧气面罩、忍着剧痛整理移交几十年核心科研档案，直到生命最后两小时仍在电脑前敲出整理指令：“不能躺，一躺下就起不来了！”',
    goldenQuotes: [
      '把半个世纪隐入戈壁风沙，却把共和国最挺直的脊梁留在了历史的天空之上。',
      '生命长度虽由天地划定，而一个人灵魂的爆发力，却能在分秒必争的热爱中被拉向无限。'
    ]
  },
  {
    person: '袁隆平 · 一粒种子改变世界',
    themes: '脚踏实地、实事求是、不畏权威、造福人民',
    deed: '1960年代国际权威普遍断言“水稻等自花授粉作物没有杂交优势”。青年教师袁隆平不迷信书本教条，顶着烈日踩进安江农校泥泞稻田，十余年间在成千上万株稻穗里用放大镜一棵棵筛找天然雄性不育株“野败”。九十岁仍坚持下田看稻：“我有两个梦，禾下乘凉梦和杂交水稻覆盖全球梦。”',
    goldenQuotes: [
      '真正的学问不在纸上高悬的权威教条里，而在烈日下沾满泥点、实事求是弯腰求证的田埂间。',
      '他一生俯首向着大地索取一粒稻谷的答案，却抬头送给世界端稳饭碗的无边安宁。'
    ]
  }
];

const EN_COLLOCATION_FALLBACK = {
  n: w => `Exam pairing: lay emphasis on ${w} / cope with ${w}（高考高频：重视 / 应对 ${w}）`,
  v: w => `Exam pairing: manage to ${w} / tend to ${w} effectively（高考高频：设法 / 往往有效 ${w}）`,
  adj: w => `Exam pairing: a ${w} approach / play a ${w} role in（高考高频：一种${w}的方法 / 在……中发挥关键作用）`,
  adv: w => `Exam pairing: act ${w} / ${w} improve performance（高考高频：采取……行动 / 显著提升表现）`
};

const BUILTIN_MIN_EN_VOCAB = [
  ['approach', '/əˈprəʊtʃ/', 'v. 接近；着手处理；n. 方法，途径', 'approaches (n./v.), approachable (adj.)', 'adopt a practical approach to 采取务实方法处理……'],
  ['available', '/əˈveɪləbl/', 'adj. 可获得的；有空的', 'availability (n.), unavailable (adj.)', 'make resources available to students 为学生提供可用资源'],
  ['benefit', '/ˈbenɪfɪt/', 'n. 益处；v. 受益于，使受益', 'beneficial (adj.), beneficially (adv.)', 'benefit greatly from daily practice 从每日练习中大受裨益'],
  ['challenge', '/ˈtʃælɪndʒ/', 'n. 挑战；v. 向……挑战', 'challenging (adj.), challenged (adj.)', 'rise to the challenge of 迎难而上应对……的挑战'],
  ['commit', '/kəˈmɪt/', 'v. 承诺，致力于；犯（错）', 'commitment (n.), committed (adj.)', 'commit oneself to cultural study 致力于文化课学习'],
  ['concentrate', '/ˈkɒnsntreɪt/', 'v. 全神贯注，集中精力', 'concentration (n.), concentrated (adj.)', 'concentrate on high-frequency points 专注于高频考点'],
  ['contribute', '/kənˈtrɪbjuːt/', 'v. 贡献；促成，导致；投稿', 'contribution (n.), contributor (n.)', 'contribute significantly to total score 对总分贡献巨大'],
  ['convince', '/kənˈvɪns/', 'v. 使确信，说服', 'convincing (adj.), convinced (adj.)', 'be fully convinced that 坚信……'],
  ['crucial', '/ˈkruːʃl/', 'adj. 至关重要的，关键性的', 'crucially (adv.)', 'play a crucial role in exam success 在考试成功中起关键作用'],
  ['demonstrate', '/ˈdemənstreɪt/', 'v. 证明，展示，示范', 'demonstration (n.), demonstrative (adj.)', 'demonstrate a clear grasp of 展现对……的清晰掌握'],
  ['determine', '/dɪˈtɜːmɪn/', 'v. 决定；下定决心', 'determination (n.), determined (adj.)', 'be determined to bridge the gap 决心弥补差距'],
  ['efficient', '/ɪˈfɪʃnt/', 'adj. 效率高的，有能力的', 'efficiency (n.), efficiently (adv.)', 'improve learning efficiency 提高学习效率'],
  ['emphasize', '/ˈemfəsaɪz/', 'v. 强调，重视', 'emphasis (n.), emphatic (adj.)', 'place great emphasis on fundamentals 高度重视基础'],
  ['encourage', '/ɪnˈkʌrɪdʒ/', 'v. 鼓励，激励；促进', 'encouragement (n.), encouraging (adj.)', 'encourage independent reflection 鼓励独立思考'],
  ['essential', '/ɪˈsenʃl/', 'adj. 必不可少的；本质的', 'essentially (adv.), essence (n.)', 'be essential for higher marks 对提分必不可少'],
  ['evaluate', '/ɪˈvæljueɪt/', 'v. 评估，评价', 'evaluation (n.), evaluative (adj.)', 'evaluate progress objectively 客观评估进度'],
  ['feature', '/ˈfiːtʃə/', 'n. 特征，特色；v. 以……为特色', 'featured (adj.)', 'feature a systematic review 具备系统复习特色'],
  ['focus', '/ˈfəʊkəs/', 'v./n. 聚焦，关注，中心', 'focused (adj.)', 'stay focused on core templates 始终聚焦核心模板'],
  ['impact', '/ˈɪmpækt/', 'n./v. 影响，冲击', 'impactful (adj.)', 'have a profound impact on writing 对写作产生深远影响'],
  ['maintain', '/meɪnˈteɪn/', 'v. 保持，维持；主张', 'maintenance (n.)', 'maintain a steady study rhythm 保持稳定学习节奏'],
  ['motivate', '/ˈməʊtɪveɪt/', 'v. 激励，激发……的积极性', 'motivation (n.), motivated (adj.)', 'motivate students to persist 激励学生坚持'],
  ['overcome', '/ˌəʊvəˈkʌm/', 'v. 克服，战胜', 'overcoming (n.)', 'overcome fear of math problems 克服数学畏难情绪'],
  ['participate', '/pɑːˈtɪsɪpeɪt/', 'v. 参与，参加', 'participation (n.), participant (n.)', 'participate actively in discussions 积极参与讨论'],
  ['persist', '/pəˈsɪst/', 'v. 坚持不懈；持续存在', 'persistence (n.), persistent (adj.)', 'persist in daily recitation 坚持每日背诵'],
  ['potential', '/pəˈtenʃl/', 'n. 潜力；adj. 潜在的', 'potentially (adv.)', 'unlock full academic potential 释放完整学业潜力'],
  ['reflect', '/rɪˈflekt/', 'v. 反映；反思；反射', 'reflection (n.), reflective (adj.)', 'reflect deeply on past mistakes 深刻反思过往错题'],
  ['significant', '/sɪɡˈnɪfɪkənt/', 'adj. 重大的，显著的', 'significance (n.), significantly (adv.)', 'make significant progress 取得显著进步'],
  ['strategy', '/ˈstrætədʒi/', 'n. 策略，战略', 'strategic (adj.), strategically (adv.)', 'adopt a targeted exam strategy 采取靶向备考策略'],
  ['transform', '/trænsˈfɔːm/', 'v. 彻底改变，转变', 'transformation (n.), transformative (adj.)', 'transform weak points into gains 将薄弱点转化为得分点'],
  ['vital', '/ˈvaɪtl/', 'adj. 极其重要的，生死攸关的', 'vitally (adv.), vitality (n.)', 'be of vital importance to 极其重要']
];

function tagWordFamilyPos(derivStr = '') {
  const parts = String(derivStr || '')
    .split(/[,，;；/]+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!parts.length) return '';
  return parts.map(w => {
    if (/\((?:n\.|v\.|adj\.|adv\.|prep\.)/i.test(w)) return w;
    const lw = w.toLowerCase();
    if (/(?:tion|sion|ment|ness|ity|ance|ence|ship|ism|ist|or|er)$/.test(lw)) return `${w} (n.)`;
    if (/(?:ly)$/.test(lw) && lw.length > 4) return `${w} (adv.)`;
    if (/(?:al|ive|able|ible|ful|less|ous|ic|ed|ing)$/.test(lw)) return `${w} (adj.)`;
    if (/(?:ize|ise|ify|ate)$/.test(lw)) return `${w} (v.)`;
    return `${w} (派生)`;
  }).join('、');
}

function buildEnglishVocabEntry(row, idx) {
  const word = String(row.title || '').trim() || `word_${idx}`;
  const rawContent = String(row.content_text || row.contentText || '').trim();
  const rawTip = String(row.memory_tip || row.memoryTip || '').trim();

  const segments = rawContent.split('|').map(s => s.trim()).filter(Boolean);
  const firstSeg = segments[0] || rawContent;
  const phoneticMatch = firstSeg.match(/\/[^/]{1,40}\//);
  const phonetic = phoneticMatch ? phoneticMatch[0] : '/ˈkɒmən/';
  const meaningRaw = firstSeg.replace(/\/[^/]{1,40}\//, '').trim() || rawContent || '核心高考高频义';

  let posKey = 'n';
  if (/\bv(?:t|i)?\./i.test(meaningRaw)) posKey = 'v';
  else if (/\badj\./i.test(meaningRaw)) posKey = 'adj';
  else if (/\badv\./i.test(meaningRaw)) posKey = 'adv';

  const derivSeg = segments.find(s => /^词族派生[:：]/.test(s));
  const synSeg = segments.find(s => /^同近义词[:：]/.test(s));
  const rawDeriv = derivSeg ? derivSeg.replace(/^词族派生[:：]\s*/, '') : '';
  const derivTagged = tagWordFamilyPos(rawDeriv) || `${word} (核心原词) / ${word}ing · ${word}ed`;
  const synonyms = synSeg ? synSeg.replace(/^同近义词[:：]\s*/, '') : '';

  const collMatch = rawTip.match(/搭配[:：]\s*([^|；;]+)/);
  const collocation = collMatch ? collMatch[1].trim() : EN_COLLOCATION_FALLBACK[posKey](word);

  const formattedText = [
    `音标：${phonetic} ｜ 核心考义：${meaningRaw}`,
    `词族派生：${derivTagged}${synonyms ? ` ｜ 同义替换：${synonyms}` : ''}`,
    `高频真题搭配：${collocation}`
  ].join('\n');

  return {
    id: String(row.item_id || row.id || `en_voc_${idx}_${word}`),
    subjectKey: 'en',
    subjectLabel: '英语',
    sectionKey: 'en',
    blockType: 'en_vocab_cluster',
    groupTitle: '一、核心高频词群（音标 · 核心考义 · 词族派生 · 真题搭配）',
    slotSession: 'morning',
    category: '核心高频词群',
    title: word,
    promptText: `请根据英文词头【${word} ${phonetic}】默写核心考义与真题搭配：`,
    contentText: formattedText,
    memoryTip: rawTip || `结合真题语境与词缀记忆 ${word}`,
    trackType: String(row.track_type || row.trackType || 'regular'),
    meta: {
      word,
      phonetic,
      meaning: meaningRaw,
      derivatives: derivTagged,
      synonyms,
      collocation
    }
  };
}

function extractHistYearNum(str = '') {
  const s = String(str || '');
  const bc = s.match(/公元前\s*(\d{1,4})/);
  if (bc) return -Number(bc[1]);
  const ad4 = s.match(/(\d{3,4})\s*年?/);
  if (ad4) return Number(ad4[1]);
  const cent = s.match(/(\d{1,2})\s*世纪/);
  if (cent) return (Number(cent[1]) - 1) * 100 + 50;
  return 9999;
}

function buildStructuredHistEntry(row, idx) {
  const title = String(row.title || '').trim();
  const rawText = String(row.content_text || row.contentText || '').trim();
  const rawTip = String(row.memory_tip || row.memoryTip || '').trim();
  const yearNum = extractHistYearNum(`${title} ${rawText}`);

  const timeMatch = title.match(/^(公元前?\s*\d{1,4}年?|\d{3,4}年?世纪?|\d{1,2}世纪[\d年代初末]*)/)
    || rawText.match(/(公元前?\s*\d{1,4}年|\d{4}年|\d{1,2}世纪\d{0,2}年代?)/);
  const timeLabel = timeMatch ? timeMatch[1].trim() : (yearNum < 9000 ? `${yearNum}年` : '关键阶段节点');

  const bgM = rawText.match(/背景[:：]([\s\S]*?)(?=内容\/措施[:：]|核心内容[:：]|影响[:：]|$)/);
  const coreM = rawText.match(/(?:内容\/措施|核心内容|内容)[:：]([\s\S]*?)(?=影响[:：]|$)/);
  const impM = rawText.match(/影响[:：]([\s\S]*)$/);

  const eventName = title.replace(/^专题\d+\s*[^·]*·\s*/, '').replace(/^[\d公元前年世纪·\s]+/, '').trim() || title;
  const background = bgM ? bgM[1].trim() : '时代转型与社会主要矛盾演变推动体制或思想变革。';
  const coreContent = coreM ? coreM[1].trim() : rawText;
  const impact = impM ? impM[1].trim() : (rawText.length < 90 ? rawText : '深刻改变了当时的政治格局、经济结构或历史走向。');

  const contentText = [
    `【精确时间】${timeLabel} ｜ 【事件】${eventName}`,
    `【背景原因】${background}`,
    `【核心内容】${coreContent}`,
    `【历史影响】${impact}`
  ].join('\n');

  return {
    id: String(row.item_id || row.id || `hist_chain_${idx}`),
    subjectKey: 'hist',
    subjectLabel: '历史',
    sectionKey: 'hist',
    blockType: 'hist_timeline_chain',
    groupTitle: '按时间轴推进 · 阶段专题完整因果逻辑链（5~6 条）',
    slotSession: 'evening',
    category: '历史时间轴因果链',
    title: `${timeLabel} · ${eventName}`,
    promptText: `请写出【${eventName}】的精确时间与核心历史影响：`,
    contentText,
    memoryTip: rawTip,
    trackType: String(row.track_type || row.trackType || 'regular'),
    meta: { yearNum, timeLabel, eventName, background, coreContent, impact }
  };
}

function buildStructuredPoliticsEntry(row, idx, blockType = 'pol_core_terms') {
  const title = String(row.title || '').trim();
  const rawText = String(row.content_text || row.contentText || '').trim();
  const rawTip = String(row.memory_tip || row.memoryTip || '').trim();
  const frameM = rawTip.match(/(必修\d|选择性必修\d)[^|]*/) || title.match(/\(([^)]+)\)/);
  const moduleFrame = frameM ? frameM[0].trim() : '统编版高中政治高频考框';
  const isDiff = blockType === 'pol_concept_diff';

  return {
    id: String(row.item_id || row.id || `pol_${idx}`),
    subjectKey: 'politics',
    subjectLabel: '政治',
    sectionKey: 'politics',
    blockType,
    groupTitle: isDiff ? '二、易混概念精准辨析（2 组排雷）' : '一、课本核心框题阅卷采分术语链（5 条）',
    slotSession: 'evening',
    category: isDiff ? '易混概念辨析' : '课本框题采分术语链',
    title: title || `政治核心术语 #${idx + 1}`,
    promptText: `请结合【${moduleFrame}】默写得分采分术语：`,
    contentText: `【教材框题】${moduleFrame}\n【${isDiff ? '辨析核心结论' : '阅卷标准采分术语链'}】${rawText}`,
    memoryTip: rawTip,
    trackType: String(row.track_type || row.trackType || 'regular'),
    meta: { moduleFrame, coreText: rawText, isDiff }
  };
}

function buildStructuredGeoEntry(row, idx, blockType = 'geo_causal_chain') {
  const title = String(row.title || '').trim();
  const rawText = String(row.content_text || row.contentText || '').trim();
  const rawTip = String(row.memory_tip || row.memoryTip || '').trim();
  const isTpl = blockType === 'geo_answer_template';

  let displayContent = rawText;
  let causalParts = null;
  if (!isTpl && !rawText.includes('→')) {
    const sents = rawText.split(/[。；;\n]+/).map(s => s.trim()).filter(Boolean);
    if (sents.length >= 3) {
      causalParts = {
        element: sents[0],
        process: sents.slice(1, -1).join('；'),
        feature: sents[sents.length - 1]
      };
      displayContent = `【地理要素】${causalParts.element} → 【演变过程】${causalParts.process} → 【地理特征/结论】${causalParts.feature}`;
    } else if (sents.length === 2) {
      causalParts = { element: sents[0], process: '水热/动力/人为耦合作用', feature: sents[1] };
      displayContent = `【地理要素】${causalParts.element} → 【演变过程】${causalParts.process} → 【地理特征/结论】${causalParts.feature}`;
    }
  }

  return {
    id: String(row.item_id || row.id || `geo_${idx}`),
    subjectKey: 'geo',
    subjectLabel: '地理',
    sectionKey: 'geo',
    blockType,
    groupTitle: isTpl ? '一、高频成因 / 区位 / 措施大题答题模板' : '二、自然 / 人文因果推理链（要素 → 过程 → 特征）',
    slotSession: 'evening',
    category: isTpl ? '大题高分答题模板' : '地理因果推理链',
    title: title || `地理核心模板 #${idx + 1}`,
    promptText: isTpl ? '请默写本题型的高频答题切入维度与核心得分句式：' : '请推导完整地理因果链（地理要素 → 演变过程 → 地理特征）：',
    contentText: displayContent,
    memoryTip: rawTip,
    trackType: String(row.track_type || row.trackType || 'regular'),
    meta: { rawText, causalParts, isTemplate: isTpl }
  };
}

export function buildClozeForRecitationItem(item) {
  if (!item || typeof item !== 'object') {
    return { clozeText: '', answers: [], hintText: '' };
  }
  const text = sanitizeBrokenLatexText(String(item.contentText || '').trim(), { mode: 'display' });
  const { protectedText, blocks } = protectMathBlocks(text);

  const answers = [];
  const pushBlank = (label, ansRaw, minLen = 10) => {
    const clean = restoreMathBlocks(String(ansRaw || ''), blocks).trim();
    if (!clean) return '__________';
    const no = answers.length + 1;
    answers.push({ no, label, answer: clean });
    const visibleLen = clean.replace(/\$+/g, '').length;
    const dashes = '_'.repeat(Math.max(minLen, Math.min(24, visibleLen * 2)));
    return `（${no}）${dashes}`;
  };
  const finalizeCloze = (clozeProtected, hintText = '') => {
    const restored = restoreMathBlocks(clozeProtected, blocks);
    return {
      clozeText: sanitizeBrokenLatexText(restored, { mode: 'cloze' }),
      answers,
      hintText
    };
  };

  const bt = item.blockType || '';
  const m = item.meta || {};

  if (bt === 'en_vocab_cluster') {
    const word = m.word || item.title || '';
    const phonetic = m.phonetic || '';
    const meaningAns = m.meaning || text.split('\n')[0] || text;
    const derivBase = String(m.derivatives || '').split('｜')[0]?.trim() || '';
    const b1 = pushBlank('核心考义', meaningAns, 10);
    const b2 = derivBase ? pushBlank('词族派生/搭配', derivBase, 12) : '';
    return finalizeCloze(
      `${word} ${phonetic} ｜ 词义：${b1}${b2 ? ` ｜ 派生：${b2}` : ''}`,
      m.collocation ? `提示搭配首词：${String(m.collocation).split(/\s+/).slice(0, 3).join(' ')}...` : ''
    );
  }

  if (bt === 'en_phrase_sentence') {
    const enBody = m.english || item.title || text.split(':')[0] || text;
    const cnMean = m.meaning || text.split(/[:：]/).slice(1).join('：') || item.memoryTip || '';
    const words = String(enBody).trim().split(/\s+/);
    let clozeEn = enBody;
    if (words.length >= 3) {
      const keepStart = words[0];
      const blankPart = words.slice(1, Math.min(words.length, 6)).join(' ');
      clozeEn = `${keepStart} ${pushBlank('核心英文表达', blankPart, 14)}${words.length > 6 ? ' ' + words.slice(6).join(' ') : ''}`;
    } else {
      clozeEn = pushBlank('英语核心短语', enBody, 12);
    }
    return finalizeCloze(
      `${m.funcTag ? `[${m.funcTag}] ` : ''}${cnMean ? `${cnMean} → ` : ''}${clozeEn}`,
      m.example ? `例句语境：${m.example}` : ''
    );
  }

  if (bt === 'cn_poem_context') {
    const lines = Array.isArray(m.lines) && m.lines.length ? m.lines : text.split('\n').filter(Boolean);
    const blankedLines = lines.map((ln, idx) => {
      const halves = ln.split(/([，,；;。！？])/).filter(Boolean);
      if (halves.length >= 3 && idx % 2 === 0) {
        const targetClause = halves.slice(2).join('').replace(/[。！？]+$/, '');
        return `${halves[0]}${halves[1]}${pushBlank(`诗文第${idx + 1}联默写`, targetClause, 14)}。`;
      }
      if (halves.length >= 3 && idx % 2 === 1) {
        const targetClause = halves[0];
        return `${pushBlank(`诗文第${idx + 1}联默写`, targetClause, 14)}${halves[1]}${halves.slice(2).join('')}`;
      }
      return idx === 0 ? ln : pushBlank(`诗文整联${idx + 1}`, ln, 16);
    });
    const hints = Array.isArray(m.examHints) ? m.examHints.join('\n') : '';
    return finalizeCloze(
      `${hints ? hints + '\n' : ''}${blankedLines.join('\n')}`,
      Array.isArray(m.confusableChars) ? `易错字核对：${m.confusableChars.join('、')}` : ''
    );
  }

  if (bt === 'cn_essay_material') {
    const person = m.person || item.title;
    const themes = m.themes || '';
    const deed = String(m.deed || text);
    const deedSents = deed.split(/([。！？])/).filter(Boolean);
    const keyDeed = deedSents.length >= 3 ? deedSents[2] : deed.slice(0, 32);
    const clozeDeed = deedSents.length >= 3
      ? `${deedSents[0]}${deedSents[1]}${pushBlank('关键事迹核心句', keyDeed, 16)}${deedSents.slice(3).join('')}`
      : pushBlank('精炼事迹要点', deed.slice(0, 36), 16);
    const quotes = Array.isArray(m.quotes) ? m.quotes : [];
    const clozeQuotes = quotes.map((q, qi) => {
      const parts = String(q).split(/[，,]/);
      if (parts.length >= 2) {
        return `${parts[0]}，${pushBlank(`升华金句${qi + 1}`, parts.slice(1).join('，'), 16)}`;
      }
      return pushBlank(`升华金句${qi + 1}`, q, 16);
    });
    return finalizeCloze(
      `【人物】${person} ｜ 【适用主题】${themes}\n【事迹填空】${clozeDeed}${clozeQuotes.length ? `\n【金句默写】${clozeQuotes.join(' / ')}` : ''}`,
      ''
    );
  }

  if (bt === 'hist_timeline_chain') {
    const tLabel = m.timeLabel || '';
    const eName = m.eventName || item.title || '';
    const impact = m.impact || '';
    const tBlank = tLabel ? pushBlank('精确时间', tLabel, 8) : '';
    const impBlank = impact ? pushBlank('历史影响', impact.slice(0, 48), 16) : '';
    return finalizeCloze(
      `【精确时间】${tBlank} ｜ 【事件】${eName}\n【背景原因】${m.background || '——'}\n【核心内容】${m.coreContent || '——'}\n【历史影响】${impBlank}`,
      item.memoryTip || ''
    );
  }

  // 含完整 LaTeX 数学公式的条目（数学公式卡或任意含 `$ ... $` 表达式的条文）：
  // 绝不从公式内部切分，整块公式视为不可分割原子单元直接整体挖空，其余公式完整保留成对 `$ ... $`
  if (blocks.length > 0 && (bt === 'math_formula_card' || blocks.some(b => b.length >= 5))) {
    const substantive = blocks
      .map((b, idx) => ({ idx, len: b.length }))
      .filter(x => x.len >= 5)
      .sort((a, b) => b.len - a.len);
    const chosen = substantive[0] || { idx: 0, len: blocks[0].length };
    const token = `@@MATH_${chosen.idx}@@`;
    if (protectedText.includes(token)) {
      const blank = pushBlank(item.title || '核心公式', token, 12);
      return finalizeCloze(protectedText.replace(token, blank), item.memoryTip || '');
    }
  }

  if (bt === 'pol_core_terms' || bt === 'pol_concept_diff' || bt === 'geo_answer_template' || bt === 'geo_causal_chain') {
    // 保留结构框架与公式占位符，仅在公式外部挖空关键得分短语
    let out = protectedText;
    const arrowMatch = out.match(/→\s*【?[^】\n→]{2,18}】?([^\n→]{4,36})/);
    if (arrowMatch && arrowMatch[1]) {
      const ans = arrowMatch[1].trim();
      out = out.replace(ans, pushBlank('因果演变核心环节', ans, 14));
    }
    const quoted = out.match(/[“"「]([^”"」]{3,22})[”"」]/);
    if (quoted && quoted[1] && !answers.some(a => a.answer === restoreMathBlocks(quoted[1], blocks))) {
      out = out.replace(quoted[1], pushBlank('关键踩分术语', quoted[1], 10));
    }
    if (!answers.length) {
      const sents = out.split(/[。；;\n]+/).map(s => s.trim()).filter(s => s.length >= 6);
      const pick = sents[sents.length - 1] || safeSlicePreservingMath(out, 60);
      const cleanPick = pick.replace(/^【[^】]+】\s*/, '');
      const cleanTokens = cleanPick.match(/@@MATH_\d+@@|[\s\S]/g) || [];
      const slicePick = cleanTokens.slice(0, 42).join('');
      if (slicePick) {
        out = out.replace(slicePick, pushBlank('核心得分结论', slicePick, 14));
      }
    }
    return finalizeCloze(out, item.memoryTip || '');
  }

  // 通用中文/错题划词挖空：所有切分均在保护公式占位符后的文本上执行，严禁切碎公式
  const sents = protectedText.split(/([：:，,。；;\n])/).filter(Boolean);
  if (sents.length >= 3) {
    const target = sents.slice(2, 5).join('').trim();
    if (target.length >= 3) {
      return finalizeCloze(
        `${sents[0]}${sents[1]}${pushBlank(item.title || '关键背诵点', target, 12)}${sents.slice(5).join('')}`,
        item.memoryTip || ''
      );
    }
  }
  const atomicTokens = protectedText.match(/@@MATH_\d+@@|[\s\S]/g) || [];
  const mid = Math.max(2, Math.floor(atomicTokens.length * 0.4));
  const end = Math.min(atomicTokens.length, mid + 32);
  const blankSegment = atomicTokens.slice(mid, end).join('');
  return finalizeCloze(
    `${atomicTokens.slice(0, mid).join('')}${pushBlank(item.title || '核心内容', blankSegment, 12)}${atomicTokens.slice(end).join('')}`,
    item.memoryTip || ''
  );
}

export function enrichAndOrderRecitationEntry(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const contentText = String(raw.contentText || raw.content_text || '').trim();
  const title = String(raw.title || '').trim();
  if (!contentText && !title) return null;

  const sk = RECITATION_SECTION_ORDER.includes(raw.subjectKey || raw.subject_key)
    ? (raw.subjectKey || raw.subject_key)
    : 'cn';
  const meta = RECITATION_SECTION_META[sk];
  let blockType = String(raw.blockType || '').trim();
  if (!blockType) {
    if (sk === 'en') blockType = (raw.category || '').includes('词') ? 'en_vocab_cluster' : 'en_phrase_sentence';
    else if (sk === 'cn') blockType = (raw.category || '').includes('诗') ? 'cn_poem_context' : ((raw.category || '').includes('作文') || (raw.category || '').includes('素材') ? 'cn_essay_material' : 'cn_idiom_grammar');
    else if (sk === 'hist') blockType = 'hist_timeline_chain';
    else if (sk === 'politics') blockType = (raw.category || '').includes('辨析') ? 'pol_concept_diff' : 'pol_core_terms';
    else blockType = (raw.category || '').includes('模板') ? 'geo_answer_template' : 'geo_causal_chain';
  }

  return {
    id: String(raw.id || raw.itemId || raw.item_id || raw.logId || raw.log_id || `rec_${sk}_${fallbackIdx}`),
    subjectKey: sk,
    subjectLabel: meta?.shortLabel || sk,
    sectionKey: sk,
    blockType,
    groupTitle: String(raw.groupTitle || raw.category || '核心专题背诵块'),
    slotSession: String(raw.slotSession || meta?.slotSession || 'morning'),
    category: String(raw.category || '核心必背'),
    title: title || `${meta?.shortLabel || sk}核心要点`,
    promptText: String(raw.promptText || raw.prompt_text || '请背诵/默写以下关键内容：'),
    contentText,
    memoryTip: String(raw.memoryTip || raw.memory_tip || ''),
    trackType: String(raw.trackType || raw.track_type || 'regular'),
    isCustom: Boolean(raw.isCustom),
    isEveningReview: Boolean(raw.isEveningReview || (raw.trackType || raw.track_type) === 'rollover_red' || (raw.trackType || raw.track_type) === 'error_derived' || (raw.trackType || raw.track_type) === 'user_highlight'),
    meta: (raw.meta && typeof raw.meta === 'object') ? raw.meta : {}
  };
}

export function groupFlatRecitationItemsIntoSections(flatItems = []) {
  const buckets = { en: [], cn: [], hist: [], politics: [], geo: [] };
  (Array.isArray(flatItems) ? flatItems : []).forEach((it, idx) => {
    const norm = enrichAndOrderRecitationEntry(it, idx);
    if (!norm) return;
    norm.cloze = buildClozeForRecitationItem(norm);
    buckets[norm.sectionKey].push(norm);
  });

  const sections = RECITATION_SECTION_ORDER.map(sk => {
    const items = buckets[sk];
    const groupsMap = new Map();
    for (const item of items) {
      const gKey = item.groupTitle || '专题记忆块';
      if (!groupsMap.has(gKey)) groupsMap.set(gKey, []);
      groupsMap.get(gKey).push(item);
    }
    const groups = [...groupsMap.entries()].map(([groupTitle, gItems]) => ({
      groupTitle,
      blockType: gItems[0]?.blockType || 'regular',
      items: gItems
    }));
    return {
      ...RECITATION_SECTION_META[sk],
      totalItems: items.length,
      groups,
      items
    };
  });

  const orderedItems = RECITATION_SECTION_ORDER.flatMap(sk => buckets[sk]);
  const morningCount = buckets.en.length + buckets.cn.length;
  const eveningCount = buckets.hist.length + buckets.politics.length + buckets.geo.length;

  return {
    items: orderedItems,
    sections,
    morningCount,
    eveningCount
  };
}

export function assembleFiveSubjectRecitationPack({
  dayIndex = 1,
  bankBySubject = {},
  reviewLogs = []
} = {}) {
  const day = Math.max(1, Number(dayIndex || 1));
  const pickRotated = (arr, count, stride = 5) => {
    if (!arr.length || count <= 0) return [];
    const offset = ((day - 1) * stride) % arr.length;
    const rotated = [...arr.slice(offset), ...arr.slice(0, offset)];
    return rotated.slice(0, count);
  };

  // ==================== 1. 英语区：25 核心高频词群 + 5 组短语/作文万能句型 ====================
  const enAll = bankBySubject.en || [];
  const enVocabRaw = enAll.filter(r => (r.category || '').includes('词'));
  const enPhraseRaw = enAll.filter(r => !(r.category || '').includes('词'));

  const pickedVocab = pickRotated(enVocabRaw.length ? enVocabRaw : enAll, 25, 13);
  const enItems = [];
  const seenEnWords = new Set();
  for (let i = 0; i < pickedVocab.length; i++) {
    const e = buildEnglishVocabEntry(pickedVocab[i], i);
    seenEnWords.add(e.title.toLowerCase());
    enItems.push(e);
  }
  let builtInIdx = 0;
  while (enItems.length < 25 && builtInIdx < BUILTIN_MIN_EN_VOCAB.length) {
    const [w, ph, mean, drv, coll] = BUILTIN_MIN_EN_VOCAB[builtInIdx++];
    if (seenEnWords.has(w)) continue;
    seenEnWords.add(w);
    enItems.push(enrichAndOrderRecitationEntry({
      id: `en_core_${day}_${w}`,
      subjectKey: 'en',
      blockType: 'en_vocab_cluster',
      groupTitle: '一、核心高频词群（音标 · 核心考义 · 词族派生 · 真题搭配）',
      category: '核心高频词群',
      title: w,
      contentText: `音标：${ph} ｜ 核心考义：${mean}\n词族派生：${drv}\n高频真题搭配：${coll}`,
      memoryTip: '覆盖音标、考义、词族派生与真题高频搭配',
      meta: { word: w, phonetic: ph, meaning: mean, derivatives: drv, collocation: coll }
    }, enItems.length));
  }

  // 2 条黄金短语 + 3 条标明功能类别的作文万能句型 = 5 组
  const pickedPhrases = pickRotated(enPhraseRaw.length ? enPhraseRaw : enAll, 2, 3);
  pickedPhrases.forEach((pr, idx) => {
    const rawTxt = String(pr.content_text || '').trim();
    const parts = rawTxt.split(/[:：]/);
    const eng = parts[0]?.trim() || pr.title || '';
    const mean = parts.slice(1).join('：').trim() || rawTxt;
    enItems.push(enrichAndOrderRecitationEntry({
      id: pr.item_id || `en_phrase_${idx}`,
      subjectKey: 'en',
      blockType: 'en_phrase_sentence',
      groupTitle: '二、黄金高频短语 & 作文万能功能句型（5 组）',
      category: '黄金短语/功能句型',
      title: `短语必备 · ${pr.title || eng}`,
      contentText: `[高频短语] ${eng}：${mean}`,
      memoryTip: pr.memory_tip || '书面表达与完形填空高频采分短语',
      meta: { funcTag: '高频短语', english: eng, meaning: mean }
    }, enItems.length));
  });

  const pickedPatterns = pickRotated(CURATED_EN_WRITING_PATTERNS, 3, 3);
  pickedPatterns.forEach((pt, idx) => {
    enItems.push(enrichAndOrderRecitationEntry({
      id: `en_pat_${day}_${idx}`,
      subjectKey: 'en',
      blockType: 'en_phrase_sentence',
      groupTitle: '二、黄金高频短语 & 作文万能功能句型（5 组）',
      category: '作文万能句型',
      title: `【${pt.funcTag}】${pt.title}`,
      contentText: `【功能类别：${pt.funcTag}】${pt.pattern}\n中文句意：${pt.meaning}\n高分范句：${pt.example}`,
      memoryTip: `作文阅卷亮点句式（${pt.funcTag}），建议整句套用`,
      meta: { funcTag: pt.funcTag, english: pt.pattern, meaning: pt.meaning, example: pt.example }
    }, enItems.length));
  });

  // ==================== 2. 语文区：1 组连续上下文古诗文群 + 5 组成语/病句口诀 + 1 个人物素材包 ====================
  const cnAll = bankBySubject.cn || [];
  const cnPoemTips = cnAll.filter(r => (r.category || '').includes('诗'));
  const cnIdiomRaw = cnAll.filter(r => (r.category || '').includes('成语') || (r.category || '').includes('病句'));
  const cnEssayRaw = cnAll.filter(r => (r.category || '').includes('作文') || (r.category || '').includes('素材'));

  const poem = CURATED_CN_POEM_PASSAGES[(day - 1) % CURATED_CN_POEM_PASSAGES.length];
  const matchedPoemBankTip = cnPoemTips.find(r => poem.title.includes(String(r.title || '').slice(1, 4)));
  const cnItems = [];
  cnItems.push(enrichAndOrderRecitationEntry({
    id: `cn_poem_group_${day}`,
    subjectKey: 'cn',
    blockType: 'cn_poem_context',
    groupTitle: '一、连续上下文古诗文情境群（3~5 联语境 + 易错字高亮 + 题眼提示）',
    category: '古诗文情境群',
    title: poem.title,
    promptText: '结合上下文语境与【理解性默写题眼提示】准确默写名句：',
    contentText: [
      poem.lines.join('\n'),
      '',
      ...poem.examHints,
      `【高亮易错字】${poem.confusableChars.join(' ｜ ')}`
    ].join('\n'),
    memoryTip: matchedPoemBankTip?.memory_tip || `重点关注易错字：${poem.confusableChars.slice(0, 3).join('、')}`,
    meta: {
      lines: poem.lines,
      confusableChars: poem.confusableChars,
      examHints: poem.examHints
    }
  }, 0));

  const pickedIdioms = pickRotated(cnIdiomRaw.length ? cnIdiomRaw : cnAll, 5, 5);
  pickedIdioms.forEach((it, idx) => {
    cnItems.push(enrichAndOrderRecitationEntry({
      id: it.item_id || `cn_idiom_${idx}`,
      subjectKey: 'cn',
      blockType: 'cn_idiom_grammar',
      groupTitle: '二、易混成语辨析 & 病句秒杀口诀（5 组）',
      category: '易混成语/病句口诀',
      title: it.title || `成语/病句精讲 #${idx + 1}`,
      promptText: it.prompt_text || '请明确分辨正误并说出秒杀判断依据：',
      contentText: String(it.content_text || '').trim(),
      memoryTip: String(it.memory_tip || '').trim(),
      meta: {}
    }, cnItems.length));
  });

  const essayDossier = CURATED_CN_ESSAY_MATERIALS[(day - 1) % CURATED_CN_ESSAY_MATERIALS.length];
  const extraEssayTip = pickRotated(cnEssayRaw, 1, 2)[0];
  cnItems.push(enrichAndOrderRecitationEntry({
    id: `cn_essay_pack_${day}`,
    subjectKey: 'cn',
    blockType: 'cn_essay_material',
    groupTitle: '三、高考作文万能人物素材深度包（适用主题 + 120字精炼事迹 + 2句升华金句）',
    category: '作文人物素材包',
    title: `人物档案 · ${essayDossier.person}`,
    promptText: '背诵事迹关键细节与两句可直接嵌入议论文段的升华金句：',
    contentText: [
      `【适用主题】${essayDossier.themes}`,
      `【精炼事迹】${essayDossier.deed}`,
      `【议论升华金句 1】${essayDossier.goldenQuotes[0]}`,
      `【议论升华金句 2】${essayDossier.goldenQuotes[1]}`
    ].join('\n'),
    memoryTip: extraEssayTip ? `同主题破题句参考：${String(extraEssayTip.content_text || '').slice(0, 75)}` : '适用于议论文例证段+论据分析升华',
    meta: {
      person: essayDossier.person,
      themes: essayDossier.themes,
      deed: essayDossier.deed,
      quotes: essayDossier.goldenQuotes
    }
  }, cnItems.length));

  // ==================== 3. 历史区：1 个按时间顺序推进的阶段专题包（5~6 条完整因果链） ====================
  const histAll = bankBySubject.hist || [];
  const histFacts = histAll.filter(r => (r.category || '').includes('史实') || (r.category || '').includes('概要'));
  const histTimes = histAll.filter(r => (r.category || '').includes('时间线'));
  const combinedHistSource = [...histFacts, ...histTimes].length ? [...histFacts, ...histTimes] : histAll;

  // 按专题前缀聚类（senior_hist_c{k}_）保证同阶段关联性
  const histClusters = new Map();
  for (const r of combinedHistSource) {
    const ch = String(r.manual_node_id || 'common').match(/^senior_hist_c\d+/)?.[0] || 'common';
    if (!histClusters.has(ch)) histClusters.set(ch, []);
    histClusters.get(ch).push(r);
  }
  const clusterKeys = [...histClusters.keys()].filter(k => (histClusters.get(k)?.length || 0) >= 3);
  let histCandidates = [];
  if (clusterKeys.length) {
    const chosenKey = clusterKeys[(day - 1) % clusterKeys.length];
    histCandidates = [...(histClusters.get(chosenKey) || [])];
    if (histCandidates.length < 6) {
      const nextKey = clusterKeys[day % clusterKeys.length];
      histCandidates.push(...(histClusters.get(nextKey) || []));
    }
  } else {
    histCandidates = pickRotated(combinedHistSource, 8, 5);
  }

  const histStructured = histCandidates
    .map((r, i) => buildStructuredHistEntry(r, i))
    .sort((a, b) => (a.meta.yearNum - b.meta.yearNum))
    .slice(0, 6);

  const eraTopicMatch = histStructured[0]?.memoryTip?.match(/《[^》]+》[^|]*/)?.[0] || '高频必考阶段专题';
  const histItems = histStructured.map(it => ({
    ...it,
    groupTitle: `历史阶段时间轴专题包：${eraTopicMatch.slice(0, 32)}（共 ${histStructured.length} 条完整因果链）`
  }));

  // ==================== 4. 政治区：1 个课本框题核心术语群 5 条 + 2 组易混概念辨析 ====================
  const polAll = bankBySubject.politics || [];
  const polCoreRaw = polAll.filter(r => !(r.category || '').includes('辨析'));
  const polDiffRaw = polAll.filter(r => (r.category || '').includes('辨析'));

  const polClusters = new Map();
  for (const r of (polCoreRaw.length ? polCoreRaw : polAll)) {
    const ch = String(r.manual_node_id || 'common').match(/^senior_politics_c\d+/)?.[0] || 'common';
    if (!polClusters.has(ch)) polClusters.set(ch, []);
    polClusters.get(ch).push(r);
  }
  const polKeys = [...polClusters.keys()].filter(k => (polClusters.get(k)?.length || 0) >= 3);
  let polPickedCore = [];
  if (polKeys.length) {
    const pk = polKeys[(day - 1) % polKeys.length];
    polPickedCore = [...(polClusters.get(pk) || [])];
    let pStep = 0;
    while (polPickedCore.length < 5 && pStep < polKeys.length) {
      pStep += 1;
      const alt = polClusters.get(polKeys[(day - 1 + pStep) % polKeys.length]) || [];
      polPickedCore.push(...alt);
    }
    polPickedCore = polPickedCore.slice(0, 5);
  } else {
    polPickedCore = pickRotated(polCoreRaw.length ? polCoreRaw : polAll, 5, 4);
  }

  const polPickedDiff = pickRotated(polDiffRaw.length ? polDiffRaw : polAll, 2, 2);
  const polItems = [
    ...polPickedCore.map((r, i) => buildStructuredPoliticsEntry(r, i, 'pol_core_terms')),
    ...polPickedDiff.map((r, i) => buildStructuredPoliticsEntry(r, 100 + i, 'pol_concept_diff'))
  ];

  // ==================== 5. 地理区：1 套大题答题模板 + 4 条自然/人文因果推理链 ====================
  const geoAll = bankBySubject.geo || [];
  const geoTplRaw = geoAll.filter(r => (r.category || '').includes('模板'));
  const geoChainRaw = geoAll.filter(r => !(r.category || '').includes('模板'));

  const pickedTpl = pickRotated(geoTplRaw.length ? geoTplRaw : geoAll, 1, 1);
  const pickedChains = pickRotated(geoChainRaw.length ? geoChainRaw : geoAll, 4, 3);
  const geoItems = [
    ...pickedTpl.map((r, i) => buildStructuredGeoEntry(r, i, 'geo_answer_template')),
    ...pickedChains.map((r, i) => buildStructuredGeoEntry(r, 20 + i, 'geo_causal_chain'))
  ];

  // ==================== 6. 合并昨日红灯重背 / 错题衍生 / 划词收藏（归并进对应学科晚间巩固，绝不混编！） ====================
  const reviewItemsToMerge = [];
  const seenTexts = new Set([...enItems, ...cnItems, ...histItems, ...polItems, ...geoItems].map(it => it.contentText));
  for (const log of (Array.isArray(reviewLogs) ? reviewLogs : [])) {
    if (reviewItemsToMerge.length >= 5) break;
    const norm = enrichAndOrderRecitationEntry({ ...log, isEveningReview: true }, reviewItemsToMerge.length);
    if (!norm || seenTexts.has(norm.contentText)) continue;
    seenTexts.add(norm.contentText);
    norm.groupTitle = '红灯重背 & 划词专属复盘（归入对应学科巩固）';
    reviewItemsToMerge.push(norm);
  }

  const mergedAll = [
    ...enItems,
    ...cnItems,
    ...histItems,
    ...polItems,
    ...geoItems,
    ...reviewItemsToMerge
  ];

  return groupFlatRecitationItemsIntoSections(mergedAll);
}
