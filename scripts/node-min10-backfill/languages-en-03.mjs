import { en1, en2, en3, english } from './languages-common.mjs';

const derivation = en1(63, 'Unit 5 · Reading and Thinking: Related Word Forms');
const teen = en1(14, 'Unit 1 · Reading and Thinking: The Freshman Challenge');
const advice = en1(18, 'Unit 1 · Reading for Writing: Write a Letter of Advice');
const culture = en3(25, 'Unit 3 · Diverse Cultures');
const speech = en2(56, 'Unit 5 · Reading for Writing: Write a Speech');
const space = en3(40, 'Unit 4 · Reading and Thinking: Space Exploration');

function form(difficulty, sentences, answer, cue, sentence, vocabulary, syntax, reasoning) {
  return english({ id: 'c11_i1', difficulty, textbook: derivation, type: '填空', score: 1.5,
    context: '用括号内词的正确派生形式补全以下语境。', ask: '按教材英式拼写写出完整单词。', sentences, answer,
    blank: { sentence, from: answer, cue }, vocabulary, syntax, reasoning });
}

export const english03 = [
  form('基础', [
    ['Before joining the summer workshop, Aya thought of calligraphy as an exercise in copying.', '参加暑期工作坊前，阿雅把书法当成临摹练习。'],
    ['Her appreciation of the art grew after a teacher let her compare several ways of writing the same character.', '一位老师让她比较同一汉字的几种写法后，她对这门艺术的欣赏加深了。']
  ], 'appreciation', 'appreciate', 1, [['appreciation', 'n. 欣赏、理解', 'appreciate v. 欣赏；appreciative adj. 欣赏的']],
  [[1, 'Her appreciation of the art grew.', 'after 引导时间状语从句；let her compare 后接不带 to 的不定式；of writing… 后置修饰 ways', 'Her 后需名词作主语中心；grew 已是谓语']],
  '先找到全句谓语 grew，再把 Her ___ of the art 划成主语名词短语。appreciate 去掉末尾 e，加 -ion 构成 appreciation。'),
  form('基础', [
    ['During our first meeting, the exchange group communicated mostly in short phrases.', '第一次见面时，交流小组大多使用简短词组来沟通。'],
    ['By the end of the term, its youngest member could explain the plan fluently, even when the other group asked unexpected questions.', '到学期末，最年轻的成员能流利地解释方案，就算另一组提出意想不到的问题也一样。']
  ], 'fluently', 'fluent', 1, [['fluently', 'adv. 流利地', 'fluent adj. 流利的；fluency n. 流利程度', teen]],
  [[1, 'Its youngest member could explain the plan.', 'By the end of the term 给出时间终点，even when 引导让步意味突出的时间从句；fluently 写解释方式', '修饰动词短语 explain the plan，需方式副词']],
  '“怎样解释”才是空格的句法位置，形容词 fluent 加 -ly 成为 fluently。fluency 是名词，不能直接作 explain 的方式状语。'),
  form('基础', [
    ['The club painted one symbol on each box so that returned books could be sorted without reading the labels.', '读书社在每个箱子上画了一个符号，这样不读标签也能给归还的书分类。'],
    ['On the blue box, a small tree symbolises books about forests.', '蓝箱上的一棵小树代表关于森林的书。']
  ], 'symbolises', 'symbol', 1, [['symbol', 'n. 符号、象征', 'symbolise v. 象征；symbolic adj. 象征性的']],
  [[1, 'A small tree symbolises books.', 'On the blue box 是地点状语；about forests 后置修饰 books', '派生出动词后还需根据单数主语和一般现在时加 -s']],
  '空前 a small tree 是单数主语，空后 books 是宾语，空处缺谓语。题目要求按教材英式拼写，symbol 加 -ise 成为动词 symbolise，再加 -s。'),
  form('中等', [
    ['The guide wanted the festival programme to reflect the town’s diversity rather than list activities from only its biggest neighbourhood.', '导览员希望节庆活动安排体现小镇的多样性，而不只列出最大街区的活动。'],
    ['She therefore invited groups from four smaller districts to lead workshops.', '因此她请四个较小区的团体带领工作坊。']
  ], 'diversity', 'diverse', 0, [['diversity', 'n. 多样性', 'diverse adj. 多样的；diversify v. 使多样化', culture]],
  [[0, 'The guide wanted the festival programme to reflect the town’s diversity.', 'rather than list … 和前面的 reflect 对照；from only its biggest neighbourhood 修饰 activities', '所有格 the town’s 后用抽象名词，语境要体现多种来源']],
  'reflect 的宾语是 the town’s ___；下文邀请不同区团体，为“多样性”提供证据。diverse 去掉词尾 e，加 -ity。'),
  form('中等', [
    ['The team made an unusual telescope whose body could bend around a corner.', '团队做了一架不同寻常的望远镜，它的镜筒能绕过拐角弯折。'],
    ['None of the visitors had seen this feature in a school model before.', '以前没有一位访客在学校模型里见过这种特点。']
  ], 'unusual', 'usual', 0, [['unusual', 'adj. 不寻常的', 'usual adj. 通常的；usually adv. 通常；unusually adv. 异乎寻常地', advice]],
  [[0, 'The team made an unusual telescope.', 'whose 引出定语从句，body 指望远镜的主体部分；around a corner 指弯折路线', 'an 与单数名词 telescope 之间为属性形容词；上下文要求否定“通常”']],
  '先用 whose 从句和后一句确定特点少见，再在 usual 前加否定前缀 un-。a usual 中的 usual 以辅音音素 /j/ 开头，an 也能帮助排除它。'),
  form('中等', [
    ['The archive discovered that the old photographs had been stored in envelopes that let moisture through.', '档案馆发现，旧照片原来一直放在会透入潮气的信封里。'],
    ['That discovery led the staff to change both the envelopes and the cupboard before the rainy season.', '这一发现促使工作人员在雨季前更换信封和储藏柜。']
  ], 'discovery', 'discover', 1, [['discovery', 'n. 发现', 'discover v. 发现；discoverer n. 发现者', space]],
  [[0, 'The archive discovered that …', 'that the old photographs had been stored … 是宾语从句；第二个 that 引出限定 envelopes 的定语从句', '第一句给发现事件，下一句由指示限定词加事件名词指回它']],
  'That 在第二句限定一个单数名词，led 是谓语；前句叙述的是“发现照片储存条件不佳”，因此选事件名词 discovery，不能用表示人的 discoverer。'),
  form('中等', [
    ['After the first rehearsal failed, Jai considered leaving the choir.', '第一次排练不成功后，杰伊考虑退出合唱社。'],
    ['What changed his mind was the quiet encouragement that he received from a student who once had the same difficulty.', '让他改变主意的，是一名曾遇到同样困难的同学给予的低调鼓励。']
  ], 'encouragement', 'encourage', 1, [['encouragement', 'n. 鼓励；使人有信心的言行', 'encourage v. 鼓励；encouraging adj. 令人鼓舞的；discouragement n. 气馁', speech]],
  [[1, 'What changed his mind was the quiet encouragement.', 'what 引导主语从句；that he received… 修饰 encouragement；who once had… 修饰 student', 'the quiet ___ 作表语，且是 received 的对象，需要名词']],
  'quiet 修饰名词，received 需要可被给予的东西。encourage 直接加名词后缀 -ment 得 encouragement，-ing 形态在这里会丢失“收到一份鼓励”这一语义。'),
  form('压轴', [
    ['Although new players initially called the written rules confusing, the trial showed that experienced players were also confused when two signals appeared together.', '虽然新队员起初认为书面规则令人困惑，但试运行表明，两种信号同时出现时，老队员也感到困惑。'],
    ['The report treated this shared confusion as evidence that the design needed revision, not as a failure by either group.', '报告把这种共同的困惑看作需要修订设计的证据，而没有把它看成任何一组表现不佳。']
  ], 'confusion', 'confuse', 1, [['confusion', 'n. 困惑；混乱', 'confuse v. 使困惑；confusing adj. 令人困惑的；confused adj. 感到困惑的', teen]],
  [[1, 'The report treated this shared confusion as evidence.', 'that the design needed revision 解释 evidence 的内容；not as… 与 as evidence 对举', 'treat 后须用名词性宾语，that 从句描述重做设计而非参与者能力']],
  '空格不能照抄前句中的 -ing 或 -ed。confusing 写规则使人困惑，confused 写人的感受，空处的 this shared ___ 把两组感受概括成报告处理的一个事实。confuse 去除末尾 e，再使用名词形式 confusion。')
];
