const adviceDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 307" role="img" aria-label="给排练后晚睡同学的建议信结构">',
  '<title>给排练后晚睡同学的建议信结构</title>',
  '<desc>开头回应排练后作业做到太晚，中段并列安排短作业和列截止日的两条建议及理由，结尾建议试一周。</desc>',
  '<rect x="5" y="5" width="610" height="297" rx="15" fill="#f4f8fc"/>',
  '<g font-family="sans-serif" font-size="17" text-anchor="middle" fill="#173450">',
  '<rect x="149" y="22" width="322" height="48" rx="10" fill="#dae8ff"/><text x="310" y="52">回应困扰：排练后作业做到太晚</text>',
  '<path d="M310 72v25M157 97h306M157 97v20M463 97v20" fill="none" stroke="#486b8e" stroke-width="2"/>',
  '<rect x="22" y="119" width="270" height="86" rx="10" fill="#e8f5ed"/><text x="157" y="151">排练前完成一项短作业</text><text x="157" y="181">让晚上的任务少一项</text>',
  '<rect x="328" y="119" width="270" height="86" rx="10" fill="#fff3df"/><text x="463" y="151">请同学帮忙列出截止日</text><text x="463" y="181">把长作业安排到合适的时段</text>',
  '<path d="M157 207v17M463 207v17M157 224h306M310 224v18" fill="none" stroke="#486b8e" stroke-width="2"/>',
  '<rect x="168" y="244" width="284" height="43" rx="10" fill="#dae8ff"/><text x="310" y="271">结尾：试一周，回看效果</text>',
  '</g></svg>'
].join('');

const massDiagram = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 314" role="img" aria-label="开口与封闭装置的质量比较">',
  '<title>开口与封闭装置的质量比较</title>',
  '<desc>相同反应的两种称量边界。开口容器少称到逸出的二氧化碳，封闭装置在反应前后都将气体计入比较范围。</desc>',
  '<rect x="5" y="5" width="630" height="304" rx="15" fill="#f2f7fb"/>',
  '<g font-family="sans-serif" font-size="17" text-anchor="middle" fill="#173450">',
  '<rect x="22" y="23" width="282" height="263" rx="10" fill="#fff" stroke="#a9b8cd"/><rect x="336" y="23" width="282" height="263" rx="10" fill="#fff" stroke="#a9b8cd"/>',
  '<text x="163" y="55">开口装置</text><text x="477" y="55">封闭装置</text>',
  '<path d="M105 116v83h116v-83M419 116v83h116v-83M419 115h116" fill="none" stroke="#214c70" stroke-width="3"/>',
  '<path d="M106 170h114v28H106zM420 170h114v28H420z" fill="#b5dcee"/>',
  '<circle cx="147" cy="155" r="6" fill="none" stroke="#287c6d" stroke-width="2"/><circle cx="175" cy="137" r="7" fill="none" stroke="#287c6d" stroke-width="2"/>',
  '<circle cx="464" cy="145" r="6" fill="none" stroke="#287c6d" stroke-width="2"/><circle cx="494" cy="133" r="7" fill="none" stroke="#287c6d" stroke-width="2"/>',
  '<path d="M164 130V77m-5 6 5-6 5 6" fill="none" stroke="#a65031" stroke-width="2"/>',
  '<text x="163" y="229">二氧化碳离开称量范围</text><text x="477" y="229">二氧化碳留在称量范围内</text>',
  '<text x="163" y="260">132.40 g → 131.52 g</text><text x="477" y="260">132.40 g → 132.40 g</text>',
  '</g></svg>'
].join('');

export const englishGuide = {
  kbId: 'humanities_kb_en_048',
  stage: 'senior',
  subjectKey: 'en',
  title: '建议信每条给动作和理由',
  edition: '人教版普通高中英语（2019年6月第1版）',
  volume: '必修第一册',
  unit: 'Unit 1 Teenage Life',
  section: 'Reading for Writing · Write a letter of advice',
  bookId: 'senior_en_required_1',
  sectionId: 'senior_en_c34',
  nodeId: 'senior_en_c34_i2',
  sourceUrl: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/8e62f140-1990-411e-8831-59a69bb53c1d.pkg/pdf.pdf#page=25',
  svgDiagram: adviceDiagram,
  studyGuide: {
    foundation: {
      principle: '建议信先回应对方的具体困扰，再给可执行的做法和理由，结尾可约定试用时间或邀请反馈。',
      referenceNote: '按教材必修第一册 Unit 1 的书面写作环节定位。练习情境和范文为原创。',
      rules: [
        {
          title: '开头复述核心困扰',
          body: '写清对方现在遇到什么。比如 You have been staying up late to finish homework after rehearsal. 这句先抓住晚睡的具体原因。'
        },
        {
          title: '每条建议给出动作',
          body: '用 Try to、You could 或 It might help to 开头，说明做什么和何时做。例如 Try to finish a short assignment before rehearsal.'
        },
        {
          title: '把动作与收益连起来',
          body: '用 because、so that 或单独一句解释收益。把效果落在对方的困扰上，例如 That will leave fewer tasks for later.'
        },
        {
          title: '结尾约定下一步',
          body: '用 Try it for a week and see if it helps. 建议先试一段时间。根据书信对象选择恰当称呼与署名。'
        }
      ]
    },
    methods: {
      explanation: '从来信圈出困难、限制和对方可以掌握的时间。将建议拆成两条，分别改进不同环节，再写清预期收益。例如把短作业移到排练前解决启动困难，按截止日安排长任务处理拖延积累。交卷前逐条问自己，对方读完是否知道今天能做哪一步。',
      diagramAlt: '建议信从排练后作业太晚这个困扰出发，分别给出排练前完成短作业和按截止日安排长作业，再建议先试一周。',
      mnemonic: '一问困扰，两条行动，每条有因，末尾可试。',
      answerTemplate: 'Dear [name],\nI know you have been [specific problem].\nFirst, try to [action] before [time]. This will [benefit].\nYou could also [second action] so that [benefit].\nTry these ideas for a week and see what helps.\nBest wishes,\n[name]'
    },
    example: {
      stem: '原创建议信。你的同学 Maya 参加了学校戏剧排练，最近常在排练后熬夜写作业。请给 Maya 写一封 80–100 词的英文信。回应她遇到的困扰，提出两条不同的建议并解释理由，结尾鼓励她试一周。署名 Lin。',
      steps: [
        {
          title: '从来信确定写作目的',
          body: '困难是排练后作业做到太晚。开头用 I know you have been rushing through homework late at night since joining the school play. 说明你理解这件事。',
          comment: '① 开头点明排练与作业的具体冲突，避免长篇寒暄。'
        },
        {
          title: '让两条建议各解决一个环节',
          body: '一条让她在排练前完成最短的一项作业，减少晚间任务。另一条请同学帮忙列出本周截止日，好为较长的作业留出时间。',
          comment: '② 每条建议都写出动作和理由。两个动作互补，一条利用零散时间，一条改善优先顺序。'
        },
        {
          title: '校对语气和词形',
          body: '用 try to finish 和 ask a classmate to help。用 so that 引出目的。结尾约定先试一周，并祝排练顺利。',
          comment: '③ 检查 try to 后接动词原形，理由句自然衔接，正文长度符合题设。'
        }
      ],
      answer: 'Dear Maya,\n\nI know you have been rushing through homework late at night since joining the school play. A small change might make your evenings easier.\n\nFirst, try to finish the shortest assignment in the library before rehearsal. That will leave fewer tasks for later. Also, ask a classmate to help you list the assignments due this week so that you can plan the longer ones.\n\nTry the routine for a week and see if it helps. I hope rehearsals go well!\n\nBest wishes,\nLin',
      scoring: '课堂练习共8分。准确回应困扰1分，两项行动与各自理由4分，段落衔接与措辞2分，书信格式和下一步1分。'
    },
    pitfalls: [
      { trap: '只写 You should manage your time better.', correct: '具体说明 Try to finish the shortest assignment before rehearsal，并补这一安排怎样减少晚上的任务。' },
      { trap: '两条建议都写 Finish your homework earlier，只有表达形式不同。', correct: '一条利用排练前的短时段，另一条按截止日期和预计工时排长任务。' },
      { trap: '写 I suggest you to work in the library.', correct: '可写 I suggest working in the library 或 You could work in the library。' }
    ],
    pitfallAnalysis: [
      { title: '建议笼统时，对方找不到起点', body: '「好好计划」是目标。给出在某时某地完成哪件事，再说明节省的时间用在哪里，才便于对方立刻尝试。' },
      { title: '理由要能解释对应动作', body: '如果建议是先列出截止日，理由应围绕排序和保留长任务时段。将同一条好处套给两个动作，会让方案看起来重复。' }
    ],
    pitfallMnemonic: '动作用动词，理由对困扰，两条解决两件事。'
  }
};

export const chemistryGuide = {
  kbId: 'hub_junior_chem_004',
  stage: 'junior',
  subjectKey: 'chem',
  title: '开放体系质量测定为何偏差',
  edition: '人教版义务教育化学（2024年修订版）',
  volume: '九年级上册',
  unit: '第五单元 化学反应的定量关系',
  section: '课题1 质量守恒定律',
  bookId: 'junior_chem_grade9a',
  sectionId: 'junior_chem_c2',
  nodeId: 'junior_chem_c2_i2',
  sourceUrl: 'https://c1.ykt.cbern.com.cn/edu_product/esp/assets/8c419b19-b3a9-4dbf-a8b4-546b7d337528.pkg/%E4%B9%89%E5%8A%A1%E6%95%99%E8%82%B2%E6%95%99%E7%A7%91%E4%B9%A6%20%E5%8C%96%E5%AD%A6%20%E4%B9%9D%E5%B9%B4%E7%BA%A7%20%E4%B8%8A%E5%86%8C_1725097557432.pdf#page=117',
  svgDiagram: massDiagram,
  studyGuide: {
    foundation: {
      principle: '化学反应中参加反应的物质总质量等于生成物总质量。若称量时有气体进出，应把进出称量范围的质量补入比较。',
      referenceNote: '本课起始处见该版教材印刷第110页。下列称量数据用于原创课堂练习。',
      rules: [
        {
          title: '用同一称量边界比较',
          body: '反应前和反应后都先确定称量包含的容器与物质。容器若保持不变，两次都称容器，容器质量可以在比较式中消去。'
        },
        {
          title: '把逸出的生成物计入总量',
          body: '开口装置中二氧化碳逸出后离开秤盘，表面读数减小。若只有该气体离开，读数差等于离开称量范围的气体质量。'
        },
        {
          title: '把进入的反应物计入总量',
          body: '敞口条件下，氧气可能由空气进入反应物。例如金属氧化后固体质量可能增加，增加部分记在参与反应的氧气里。'
        },
        {
          title: '区分原子和分子',
          body: '化学反应使原子重新组合，原子的种类、总数及质量保持。分子的种类和分子个数则可能改变。'
        }
      ]
    },
    methods: {
      explanation: '画一个框表示秤实际称到的物体。对进出框的物质画向内、向外箭头，先看气体和液体是否出入。装置、剩余物和气体等均用同一单位计量后，按质量收支式核算。设备读数有波动时，先检查称量条件、气体泄漏和液体飞溅。',
      diagramAlt: '同一反应的气体在开口容器里逸出，称量由132.40克减为131.52克，封闭装置将气体保留在称量范围里，反应前后均称132.40克。',
      formula: '反应后称量值 = 反应前称量值 + 进入的质量 − 离开的质量。',
      conditions: '两次使用同一称量范围和单位，装置没有更换。计算指定气体质量时，还须排除其他进出物质。',
      mnemonic: '先框称量，再标进出，补齐质量。',
      applicationSteps: [
        { title: '定边界', body: '圈出前后均在秤盘上的物体，并标记可能离开的气体。' },
        { title: '列收支', body: '把进入的质量记为增加，把离开的质量记为减少。' },
        { title: '验结果', body: '用符合题意的单位表示差值，并核对其他物质没有越过称量边界。' }
      ]
    },
    example: {
      stem: '原创实验分析题。教师记录碳酸钙与稀盐酸反应的两份数据。开口装置的总质量由132.40 g减至131.52 g，题设仅有二氧化碳逸出。另用能留住全部物质的装置，反应前后的总质量均为132.40 g。求第一份数据中逸出的二氧化碳质量，再解释为什么两种装置都符合质量守恒。',
      steps: [
        {
          title: '确认两次称量包含什么',
          body: '第一次反应后的秤只称到装置和剩余物。逸出的二氧化碳已经离开秤盘。第二次气体保留在装置内，两次称量都包含它对应的质量。',
          comment: '① 先按题意圈出称量边界，说明二氧化碳是否仍被计入。'
        },
        {
          title: '对开口装置列出质量差',
          body: '题设没有其他物质进入或离开。逸出二氧化碳的质量为132.40 g − 131.52 g = 0.88 g。',
          comment: '② 两次读数使用同一单位。将差值写为0.88 g，计算对象必须指明是逸出的二氧化碳。'
        },
        {
          title: '解释总质量相同',
          body: '把开口装置中逸出的0.88 g加回，剩余与逸出两部分总计132.40 g。封闭装置已称到全部生成物，反应前后直接读到同一质量。',
          comment: '③ 用「补算逸出气体」解释开口装置，用「全部物质仍在称量范围」解释封闭装置。'
        }
      ],
      answer: '第一份实验中逸出的二氧化碳质量为0.88 g。开口装置加回逸出气体后，反应前后质量相等。封闭装置称到了全部物质，反应前后读数相等。',
      scoring: '课堂练习共5分。识别两种称量边界1分，列式及正确结果2分，说明开口装置补计气体、封闭装置含全部物质各1分。'
    },
    pitfalls: [
      { trap: '天平读数下降，质量守恒失效。', correct: '秤盘没有称到逸出的二氧化碳。加回逸出量后再比较反应前后总质量。' },
      { trap: '敞口加热金属时固体质量增加，说明新原子凭空生成。', correct: '空气中的氧气参与反应。新生成的固体含来自外界的氧原子。' },
      { trap: '反应前后的分子总数也一定相同。', correct: '守恒发生在原子的种类、数目及质量层面。原子重新组合时，分子种类和数量可以改变。' }
    ],
    pitfallAnalysis: [
      { title: '为何看见两次数字就急着判断定律', body: '天平测得的是指定范围内的物质。气体离开时，前后比较少了一部分。先复核边界就能区分数据变化和总质量的变化。' },
      { title: '为何会把分子与原子混作同一层次', body: '生成新物质意味着原有微粒的组合方式改变。数原子时把元素种类分开，数分子时按整组微粒计数，两个结论分别检查。' }
    ],
    pitfallMnemonic: '气体也称重，进出记收支，原子重组总量守恒。'
  }
};
