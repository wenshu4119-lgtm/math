import { en1, en2, english } from './languages-common.mjs';

const reading = en1(14, 'Unit 1 · Reading and Thinking: The Freshman Challenge');
const letter = en1(18, 'Unit 1 · Reading for Writing: Write a Letter of Advice');
const speech = en2(56, 'Unit 5 · Reading for Writing: Write a Speech');
const speechPlan = en2(57, 'Unit 5 · Reading for Writing: Plan a Speech');

export const english01 = [
  english({ id: 'c31_i2', difficulty: '中等', textbook: reading, type: '选择', score: 1.5,
    sentences: [
      ['The welcome team needed a sign that visitors could read from the school gate.', '迎新团队需要一块访客从校门口就能看清的标牌。'],
      ['A volunteer recommended the smaller sign, but the team chose one with larger letters because it was more _____ for the location.', '一位志愿者推荐了较小的标牌，但团队选了字更大的那块，因为它更适合摆在那个位置。'],
      ['The smaller sign was later used at the registration desk, where people could stand right beside it.', '较小的标牌后来放在登记台，那里的人可以站在它旁边看。']
    ],
    vocabulary: [['recommend', 'v. 推荐，建议选用', 'recommendation n. 推荐、建议；recommender n. 推荐人'], ['suitable', 'adj. 适合某一场合或目的的', 'suitability n. 适合性；unsuitable adj. 不合适的']],
    syntax: [[1, 'A volunteer recommended the smaller sign, but the team chose one.', 'with larger letters 后置修饰 one；because 引导原因状语从句', '在 be + 形容词 + for 结构里用语境限定形容词的含义']],
    ask: 'Which word best completes the passage?', answer: 'C', options: ['ordinary', 'familiar', 'suitable', 'available'],
    reasoning: '第一句要求从校门口读清，第三句说明小牌近看也有用。二者优劣随位置而变，空处要表达“对该摆放位置更合适”，适用 be suitable for。',
    reasons: ['ordinary 意为普通，无法说明远看清晰是选择理由。', 'familiar 意为熟悉，常用 familiar to sb. 或 familiar with sth.，与摆放地点的适切性无关。', 'suitable 表示符合特定用途或场合，远距离可读正是该地点的要求。', 'available 意为可得到、可使用；两块牌后来都用了，题眼在适合程度。'] }),
  english({ id: 'c31_i2', difficulty: '压轴', textbook: reading, type: '选择', score: 1.5,
    sentences: [
      ['When a small town invited teenagers to help at its archive, one applicant asked whether she could simply sort photographs from home.', '一座小镇邀请青少年到档案馆帮忙时，一名申请者问能否只在家里整理照片。'],
      ['The organiser explained that the job required checking dates against handwritten records, so she would _____ the other role, which was designed for remote volunteers.', '组织者解释说，那项工作需要用手写记录核对日期，因此她会推荐另一种岗位，那是专为远程志愿者设计的。'],
      ['There was no promise that the applicant would be accepted for either role.', '没有人保证这名申请者会被任一岗位录取。']
    ],
    vocabulary: [['recommend', 'v. 推荐，建议', 'recommendation n. 推荐意见；recommender n. 推荐者'], ['volunteer', 'n. 志愿者；v. 自愿做', 'voluntary adj. 自愿的；voluntarily adv. 自愿地']],
    syntax: [[1, 'The organiser explained …, so she would recommend the other role.', 'that the job required … 作 explained 的宾语；which was designed … 非限制性定语从句补充说明另一岗位', '区分 recommend 表示提出建议与 offer 表示向对方提供职位']],
    ask: 'Which word best completes the passage?', answer: 'B', options: ['offer', 'recommend', 'reserve', 'assign'],
    reasoning: '要同时满足“远程岗更符合申请者要求”和末句“尚无录取承诺”。组织者提出建议，未授予、保留或分配岗位。',
    reasons: ['offer the role 通常是提出给予该职位，超出仅建议并尚无录取承诺的动作。', 'recommend 只表示建议考虑该岗位，与末句完全一致。', 'reserve 表示把岗位留出来，文中没有承诺留位。', 'assign 表示直接分派岗位，与申请尚未决定不符。'] }),
  english({ id: 'c34_i2', difficulty: '基础', textbook: letter, type: '应用文写作', score: 15, writing: true,
    context: '假定你是李华。交换生 Alex 说，放学后群消息太多，他写作业时一直分心。请写一封约80词的邮件，表示理解，提出两条具体建议并说明理由。请使用邮件称呼与落款。',
    ask: 'Write your email to Alex.',
    sentences: [
      ['Dear Alex,', '亲爱的亚历克斯：'],
      ['I understand how hard it is to focus when your phone keeps lighting up during homework.', '我明白，做作业时手机屏幕不断亮起，要集中注意力有多难。'],
      ['First, I recommend that you mute the class chat for half an hour and tell your group when you will check it again.', '首先，我建议你给班级群静音半小时，并告诉小组你何时会再查看群消息。'],
      ['That way, you can finish one task without worrying about missing a reply.', '这样，你不用担心漏掉回复，可以专心完成一项任务。'],
      ['You could also write down questions on paper and send them together during a short break.', '你也可以先把问题写在纸上，短暂休息时一起发出去。'],
      ['I hope these changes make homework feel easier.', '我希望这些改变能让你做作业时轻松一些。'],
      ['Best wishes,\nLi Hua', '祝好！\n李华']
    ],
    vocabulary: [['recommend', 'v. 建议；推荐', 'recommendation n. 建议；recommender n. 推荐人'], ['focus', 'v. 集中注意力；n. 焦点', 'focused adj. 专心的；unfocused adj. 注意力不集中的']],
    syntax: [[2, 'I recommend …', 'that you mute … and tell … 为建议的内容，when you will check it again 作 tell 的直接宾语', 'recommend that 后可用动词原形 mute/tell；when 宾从保持陈述语序']],
    reasoning: '开头语气用理解而非指责。第一条建议有“静音半小时”和明确回复时间，直接减少打断又保留沟通。第二条用集中发送把作业时的即时聊天变成短休息内的批量回复。称呼和落款完整，正文约80词。',
    answer: 'Dear Alex,\n\nI understand how hard it is to focus when your phone keeps lighting up during homework. First, I recommend that you mute the class chat for half an hour and tell your group when you will check it again. That way, you can finish one task without worrying about missing a reply. You could also write down questions on paper and send them together during a short break. I hope these changes make homework feel easier.\n\nBest wishes,\nLi Hua' }),
  english({ id: 'c34_i2', difficulty: '压轴', textbook: letter, type: '应用文写作', score: 15, writing: true,
    context: '假定你是李华。交换生 Noor 因膝伤不能参加你们小组周末的校园导览，担心失去介绍展区的机会。现场投影设备已订满，且不应在组里透露个人伤情。请回复约80词的邮件，回应顾虑，提出可执行的替代参与方案，并解释具体衔接办法。',
    ask: 'Write your email to Noor.',
    sentences: [
      ['Dear Noor,', '亲爱的努尔：'],
      ['I understand why you are anxious about missing the tour, but you can still introduce your section.', '我理解你为什么担心错过导览，但你仍然可以介绍自己负责的展区。'],
      ['Since the projector is unavailable, I recommend that you record a one-minute introduction which we can play on a phone at the entrance.', '由于没办法使用投影仪，我建议你录一段一分钟的介绍，我们可以在入口用手机播放。'],
      ['Please send it by Friday evening so that I can check the volume and prepare a printed copy as a backup.', '请在星期五晚上前发给我，以便我检查音量，并印一份文字稿备用。'],
      ['I will share the new plan with the team without giving a reason for your absence.', '我会把新方案告诉大家，不透露你缺席的原因。'],
      ['Best,\nLi Hua', '祝好！\n李华']
    ],
    vocabulary: [['anxious', 'adj. 焦虑的；担忧的', 'anxiety n. 焦虑；anxiously adv. 焦虑地'], ['recommend', 'v. 建议', 'recommendation n. 建议；recommender n. 推荐者']],
    syntax: [[2, 'I recommend that you record a one-minute introduction.', 'Since 从句上承设备限制；which 引导定语从句，指代 introduction 并交代播放方式', '用原因前置、介词地点状语和后置定语同时交代约束与执行细节']],
    reasoning: '回应的是错失展示机会，不能只说“好好休息”。录音由手机播，规避设备限制；约定交付期限、测试音量及纸稿备用形成闭环，向组员只交代安排，守住隐私。',
    answer: 'Dear Noor,\n\nI understand why you are anxious about missing the tour, but you can still introduce your section. Since the projector is unavailable, I recommend that you record a one-minute introduction which we can play on a phone at the entrance. Please send it by Friday evening so that I can check the volume and prepare a printed copy as a backup. I will share the new plan with the team without giving a reason for your absence.\n\nBest,\nLi Hua' }),
  english({ id: 'c34_i4', difficulty: '基础', textbook: speech, type: '应用文写作', score: 15, writing: true,
    context: '你是学校合唱社的李华。在社团开放日，你将代表合唱社做约80词的发言。请写明一次参加合唱的经历、它怎样改变了你，并邀请同学来体验。',
    ask: 'Write the speech for the open day.',
    sentences: [
      ['Good afternoon, everyone!', '大家下午好！'],
      ['Have you ever been too shy to sing in front of others?', '你们有没有因为害羞而不敢在人前唱歌？'],
      ['I felt that way when I first joined the choir, until a classmate stood beside me and sang the first line with me.', '刚加入合唱社时我也是这样，后来一位同学站在我身边，和我一起唱出第一句。'],
      ['Her encouragement helped me relax, and I now look forward to every rehearsal.', '她的鼓励让我放松下来，如今我期待每一次排练。'],
      ['If you would like to try, join our open rehearsal in Room 204 this Friday.', '如果你也想试试，星期五欢迎到204教室参加我们的公开排练。'],
      ['You can stand next to me for the first song.', '唱第一首歌时，你可以站在我旁边。'],
      ['Thank you!', '谢谢大家！']
    ],
    vocabulary: [['encouragement', 'n. 鼓励；给予信心的行为', 'encourage v. 鼓励；encouraging adj. 令人鼓舞的', speechPlan], ['relax', 'v. 放松', 'relaxation n. 放松；relaxed adj. 放松的；relaxing adj. 让人放松的']],
    syntax: [[2, 'I felt that way.', 'when I first joined the choir 给出感觉出现的时间；until 引出结束点；stood 与 sang 共用主语 a classmate', 'when 与 until 分别把背景和变化节点放入同一句中']],
    reasoning: '问候后用问句调动听众经验。“站在身旁、一同唱”是能看得见的帮助，过渡到改变；结尾重复“站在身旁”的动作，将经历化成具体邀请，并写明时间地点。' }),
  english({ id: 'c34_i4', difficulty: '压轴', textbook: speech, type: '应用文写作', score: 15, writing: true,
    context: '学校午间音乐会试行后，有同学希望扩至每天，也有同学需要安静自习。你要在学生代表会上用英语作约80词发言，承认双方诉求，提出不额外占用教室的方案，并说明如何收集反馈。',
    ask: 'Write the speech for the student council meeting.',
    sentences: [
      ['Good afternoon, everyone.', '大家下午好。'],
      ['Our lunchtime concerts offer encouragement and help some students relax, while others need the same break to study in peace.', '午间音乐会给一些同学带来鼓励，并帮助他们放松，另一些同学却需要利用同一段休息时间安静学习。'],
      ['Rather than move into another classroom, let us keep one concert a week in the courtyard and leave the study hall available as usual.', '我们不妨不迁入另一间教室，而是在庭院每周保留一场音乐会，自习厅照常开放。'],
      ['After two weeks, a short survey can ask both listeners and students using the hall whether the arrangement works.', '两周后，用一份简短问卷询问观众和使用自习厅的同学这项安排是否可行。'],
      ['Then we can decide together whether to continue.', '然后，我们可以一起决定是否继续。'],
      ['Thank you.', '谢谢大家。']
    ],
    vocabulary: [['encouragement', 'n. 鼓励，鼓舞', 'encourage v. 鼓励；discourage v. 使气馁', speechPlan], ['relax', 'v. （使）放松', 'relaxation n. 放松；relaxing adj. 令人放松的']],
    syntax: [[3, 'A short survey can ask both listeners and students … whether the arrangement works.', 'After two weeks 是时间状语；using the hall 后置修饰 students；whether 从句交代问卷所问内容', '同一句交代调查时间、调查对象与待检验的问题']],
    reasoning: '开篇用 while 正面呈现两类需求。把频次限制为每周一次并留在庭院，自习厅照常开放，满足不占新教室的约束。问卷同时覆盖听众和自习者，两周后才决定是否继续，避免只凭一种声音定案。' })
];
