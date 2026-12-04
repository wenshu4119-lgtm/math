import { englishGuide } from './jiaocaibang-language-chemistry.mjs';
const chapterId='kbchapter_senior_en_rj19_required1_1';
const edition='人教版（普通高中2017年版课标教材）';
const asset='/edu_product/esp/assets/8e62f140-1990-411e-8831-59a69bb53c1d.t/zh-CN/1787023199151/transcode/image/';
const sourceFor=page=>'https://r'+(page===5 ? 1 : 2)+'-ndr.ykt.cbern.com.cn'+asset+page+'.jpg';
const note=(title,body,comment) => ({title,body,...(comment ? {comment} : {})});
const pair=(trap,correct) => ({trap,correct});
const work=(stem,steps,answer,scoring) => ({origin:'authored',stem,steps,answer,scoring});
function flow(title,labels) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 145" role="img"><title>'+title+'</title>'+
    '<rect x="2" y="2" width="616" height="141" rx="8" fill="#f4f8fc" stroke="#bacbdf"/>'+
    '<path d="M195 87H223m-7-5 7 5-7 5M397 87H425m-7-5 7 5-7 5" stroke="#32678e" fill="none" stroke-width="2"/>'+
    '<g font-size="18" fill="#173951" text-anchor="middle"><text x="310" y="32">'+title+'</text>'+
    labels.map(([key,value],i)=>'<text x="'+(110+i*200)+'" y="76">'+key+'</text><text x="'+(110+i*200)+'" y="107">'+value+'</text>').join('')+'</g></svg>';
}
function model(id,title,triggers,conclusion,method,labels,practice) {
  return {id,title,triggers,conclusion,method,svgDiagram:flow(title,labels),diagramAlt:labels.flat().join('，'),
    authoredPractice:[{id:id+'_practice',title:title+'同步练习',...practice}]};
}
function makeLesson({index,title,topicId,topic,overview,svgDiagram,studyGuide,models,links=[],modelLinks=[]}) {
  return {
    id:'kbsection_senior_en_rj19_required1_1_'+index,chapterId,title,sourceUrl:sourceFor(index===5 ? 6 : 5),sortOrder:index,
    textbookRef:[edition,'必修第一册','Unit 1 Teenage Life',title].join(' · '),
    lessonGuide:{overview,topics:[{id:topicId,title:topic,svgDiagram,studyGuide}],models},links,modelLinks
  };
}

const readingAdvice=makeLesson({
  index:2,title:'Reading · A Letter of Advice',topicId:'reading_advice',topic:'建议信阅读中的对象、建议和目的',
  overview:'按来信语境找困难，按动词短语识别建议，再回文判断每条行动的目的和语气。用具体线索解释作者如何回应对方。',
  svgDiagram:flow('建议信阅读的证据链',[['对方处境','找困难和限制'],['动作方案','找建议与条件'],['预期作用','把理由对回困难']]),
  studyGuide:{
    foundation:{principle:'读建议信时把困难、建议动作与预期作用一一配对。建议句中的情态和条件成分决定应把行动理解为可选项还是有约束的要求。',
      keywords:['困难','建议动作','预期作用'],rules:[note('确定关系与困难','人称和称呼帮助锁定写信人和收信人，首段说明对方求助的缘由。'),
        note('区分建议与结果','Try、consider、could 等引出可采取的动作。So that、because 或后文可提示目的。'),
        note('回读措辞和条件','If、when、instead 等词会限制建议适用的情境。')]},
    methods:{explanation:'圈出与题干对应的障碍，再按建议、行动、结果的顺序核对。判断语气时，用原文里的情态词、肯定词或替代选项构成有据解释。',
      diagramAlt:'把困难连到建议动作，再把动作连到它改善该困难的方式。',mnemonic:'先问困扰，再查动作，理由回指。',
      answerTemplate:'The writer suggests [action] because it can [benefit] when [condition]. The wording [clue] shows that [tone].',
      applicationSteps:[note('定位所问的障碍','圈出题干的对象、时间或条件。'),note('找语气和因果线索','提取动作与连接理由的词。'),note('用证据复核','检查所选的动作确实回应题干中的障碍。')]},
    example:work('Original extract: “I know it is hard to join the school newspaper when you do not recognise anyone there. Try sending one short review to the editor first. Once you have received feedback, you could attend an editing meeting with a friend.” What first step does the writer recommend, and why may the later step feel easier with a friend?',
      [note('辨认求助原因','The reader wants to join but does not know anyone there.','指出陌生环境这一障碍。'),
        note('抓住时序词','First modifies sending a short review. Attending a meeting comes after receiving feedback.','用 first 和 once 区分步骤。'),
        note('联系后一步的困难','A friend offers familiar company, so approaching the group may feel less intimidating.','用 may 保留原文允许的推断程度。')],
      'Send a short review to the editor first. A friend offers familiar company, so attending the meeting may feel less intimidating.','首项动作、时序依据及理由各 1 分。'),
    pitfalls:[pair('以为最重要的建议一定是问到的第一步。','按时序词定位 first 与 once。'),pair('把有帮助的建议写成必然成功。','用 may 或 could 保留原文语气。')],
    pitfallAnalysis:[note('何时容易混淆顺序','两项行动都回应困扰。需要用时序标记分开即时动作与后续动作。'),note('何时会推断过度','有帮助与保证成功有不同的证据标准，核对原文是否真的给出必然性。')],
    pitfallMnemonic:'动作看时序，目的找证据，语气不升级。'
  },
  models:[
    model('advice_problem_fit','建议对应具体困难',['多条建议','why 或 which problem','各建议采取不同动作'],
      '把困难细分为具体障碍，每项建议应用语境中的对象、时段和限制来解释。',
      [note('找问题名词','圈出最短的困难描述。'),note('用动作加目的回答','提取动作，再指出它针对的障碍。')],
      [['眼前困难','圈出时间或对象'],['建议动作','找动词短语'],['针对效果','解释为何有效']],
      work('Original text: Sam can revise for only twenty minutes before practice. His tutor writes: “Review five familiar words in that gap, and keep your essay draft for Saturday.” Which suggestion uses the short gap, and why is it suitable?',
        [note('找时间限制','The gap is the twenty minutes before practice.','题干问短时段。'),note('配对行动','Review five familiar words. A small task fits the limited time.','用任务量解释时段。')],
        'Reviewing five familiar words fits the twenty-minute gap because it is a small task.','动作和原因各 1 分。')),
    model('advice_tone','建议措辞的语气推断',['作者态度或用词作用','could、might、try','存在替代建议'],
      '将情态动词和受信人能否选择结合起来判断。条件句可说明何时调整行动方案。',
      [note('找语言证据','找 could、might 或 if。'),note('解释交际作用','说明建议是可尝试选择还是有约束的义务。')],
      [['情态措辞','看建议强度'],['语境限制','看可选方案'],['作者态度','写证据和解释']],
      work('Original text: “You could study with Priya on Tuesday. If that day is already full, try a short session on Thursday instead.” Does the writer insist on Tuesday? Give a clue.',
        [note('看 could','Could introduces a possibility.','找出保留选择的词。'),note('看备选','The writer explicitly offers Thursday if Tuesday is full.','用第二句支持判断。')],
        'No. “Could” makes Tuesday optional, and Thursday is another choice.','判断和证据各 1 分。'))
  ]
});

const screenReading=makeLesson({
  index:3,title:'Reading · The Face-down Generation',topicId:'screen_reading',topic:'青少年移动设备议题的论点与证据',
  overview:'辨别有关青少年低头用屏的文章如何从场景引出问题、用例子提供证据，最后提出有条件的结论。把事实、作者观点和推断分开。',
  svgDiagram:flow('从生活现象到论证结论',[['场景事实','核对所见内容'],['解释观点','找作者范围词'],['有据推断','保留限定程度']]),
  studyGuide:{
    foundation:{principle:'阅读社会生活议题时先区分场景事实、作者观点与有据推断。转折会改变论证重心，例子只能支持与其范围相符的结论。',
      keywords:['场景事实','作者观点','有据推断'],rules:[note('标段落功能','找开头的场景、随后讨论的影响和结尾主张，概括时保留主要矛盾。'),
        note('用转折识别立场','However、yet、even though 标明限制或转向。作者可以承认设备有用，同时批评特定场景中的无节制使用。'),
        note('核对证据范围','单个故事可说明一种可能影响。缺少比较和控制时，不能从并列现象直接断定因果。')]},
    methods:{explanation:'列出场景、设备用法、结果，分别核查哪些直接写在文本中。选择主旨时覆盖核心问题，结合范围排除带 all、always、never 的过强说法。',
      diagramAlt:'从可观察场景过渡到有限定词的作者观点，再做同范围的推断。',mnemonic:'例子找范围，转折读立场，推断留限定。',
      answerTemplate:'The example shows [observed fact] in [context]. The writer argues [limited point], as indicated by [contrast or qualifier].',
      applicationSteps:[note('提取可观察行为','保留原文的事件与条件。'),note('辨认实际转折','找出作者承认与质疑的对象。'),note('过滤无据外推','核查绝对化、因果与新增的对象。')]},
    example:work('Original text: “At lunch, two classmates checked the club timetable on a phone. A few minutes later, everyone at the table was scrolling alone. Phones help us organise school events, yet keeping them out for the whole break can leave little time for conversation.” State the writer’s view in one sentence and give one supporting detail.',
      [note('标出转折两边','Phones can organise events, yet continuous use during a break may displace conversation.','保留设备有用的让步。'),
        note('选同场景细节','Everyone was scrolling alone later at the lunch table.','一例只说明该场景。'),
        note('用适当程度概括','Phones are useful for planning, but spending a whole break on them can reduce time for conversation.','can 保留原结论的程度。')],
      'Phones can aid planning, but continued use during a break can reduce time for conversation. At lunch, the group later scrolled separately.','立场的益处与限制各 1 分，匹配细节 1 分。'),
    pitfalls:[pair('看到设备有用便选作者完全赞成。','转折后给出针对持续使用的限制。'),pair('将午休一例推广到所有青少年。','保留原场景和 can 等限定。')],
    pitfallAnalysis:[note('为何会将例子选成主旨','生活细节鲜明，容易压过段落转折。主旨要回答作者用它证明什么。'),
      note('为何会误判因果','添加 makes 或 proves 可能把观察提升为因果。用 can 或 suggests 对齐证据强度。')],
    pitfallMnemonic:'转折标重心，细节不越界。'
  },
  models:[
    model('screen_qualified_position','转折后的限定性立场',['先承认好处再提出限制','however、yet','选择作者意见'],
      '将转折两边分成承认项和论点项。答案保留针对的行为、场景和范围。',
      [note('记录让步','明确作者承认的作用。'),note('圈定限制','从转折后提取行为和适用场景。')],
      [['让步句','何时有帮助'],['转折词','重心切换'],['结论句','限制何种行为']],
      work('Original extract: “Group messages can make project work easier. However, checking every new reply during a lesson can interrupt a student’s concentration.” Is the writer against group messages in all cases?',
        [note('找让步','Messages help with projects.','保留有用场景。'),note('找限制','The concern is checking replies repeatedly during a lesson.','指明受限制的行为。')],
        'No. The writer accepts their benefit in projects and warns about repeated checking during lessons.','判断与两个场景各 1 分。')),
    model('screen_evidence_boundary','用证据范围排除过度推断',['问 can conclude 或 infer','只有一组观察','选项包含必然或因果'],
      '先复述观察。缺少比较或控制时，不能由相关推出因果，也不能把几人的观察外推为全体。',
      [note('明确证据对象','写清对象及场景。'),note('检查选项强度','排除比原文人数、条件或因果更强的说法。')],
      [['观察范围','对象与时段'],['证据所示','可核对现象'],['越界信号','因果绝对化']],
      work('Original note: “During one week, three volunteers who put their phones away before bedtime said they fell asleep sooner.” Does this prove the practice improves everyone’s sleep?',
        [note('锁定样本','The note describes three volunteers over one week.','避免把小样本外推到所有人。'),note('查因果','There is no comparison showing that putting away the phones was the only cause.','观察不能单独证明因果。')],
        'No. It reports a short observation of three volunteers and does not establish a general causal effect.','样本范围、因果边界各 1 分。'))
  ]
});

const writeAdvice=makeLesson({
  index:5,title:englishGuide.section,topicId:'writing_advice',topic:englishGuide.title,
  overview:'把建议信写成可执行的行动建议。不同段落各解决一项障碍，结尾给容易尝试并能回访的下一步。',
  svgDiagram:englishGuide.svgDiagram,
  studyGuide:{
    ...englishGuide.studyGuide,
    foundation:{...englishGuide.studyGuide.foundation,keywords:['具体困扰','可执行','理由']},
    methods:{...englishGuide.studyGuide.methods,applicationSteps:[
      note('限定情境','圈出困难、对象和可改变的动作。'),note('一条建议一条理由','用动作和时间词写清能执行的一步。'),
      note('检查语气与格式','逐项复核署名、结语、词数和情态。')
    ]},
    example:{...englishGuide.studyGuide.example,origin:'authored'}
  },
  models:[
    model('write_advice_action_reason','动作和收益的配对写作',['两条建议','解释理由','时间或任务限制'],
      '每条建议写明能做什么，并限定时间或对象。理由用 so that 或句际衔接，写清通过行动改善哪项困难。',
      [note('定位可控制问题','把抽象困扰写成能改变的环节。'),note('补明确效果','核对理由是否解释选定的动作。')],
      [['对方限制','明确哪处卡住'],['一个动作','写动词和时段'],['对应理由','说明改进之处']],
      work('Your friend Alex delays starting a long reading task. Write one sentence proposing a first action and one sentence explaining how it helps.',
        [note('使建议具体','Try reading the first two pages before you leave the library.','动作、数量和时段齐全。'),
          note('说明怎样起作用','A short start can make the rest of the task feel easier.','理由对应难以开始。')],
        'Try reading the first two pages before you leave the library. A short start can make the rest of the task feel easier.','动作、匹配理由各 1 分。')),
    model('write_advice_supportive_close','礼貌表达与反馈型结尾',['同学来信求助','结尾要求鼓励','照顾对方语境'],
      '用 could 或 might 保留选择。结尾约定一次可实施的短期尝试，并邀请对方反馈。',
      [note('调整力度','用 You could、It might help to 等结构。'),note('安排下一步','限定试用期并邀请反馈。')],
      [['礼貌语气','给尝试空间'],['下一步','限定试用时间'],['反馈邀请','便于调整策略']],
      work('Rewrite “You must follow my timetable. Tell me your results.” as a supportive ending to a letter to a classmate.',
        [note('改命令为建议','Use could to offer the timetable as an option.','适合同学关系。'),note('给试用节点','Mention a week and use let me know to invite feedback.','时段与结果可检验。')],
        'You could try the timetable for a week. Let me know which parts work for you.','语气、时段与反馈各 1 分。'))
  ],
  links:[{nodeId:'senior_en_c34_i2',topicId:'writing_advice',sortOrder:1}],
  modelLinks:[
    {modelId:'write_advice_action_reason',questionId:'min10_bf_senior_english_senior_en_c34_i2_10551766659130117885'},
    {modelId:'write_advice_supportive_close',questionId:'hubei_real_homologous_v1_en_47'}
  ]
});
export const seniorEnglishTeenageLifeExtra=[readingAdvice,screenReading,writeAdvice];
