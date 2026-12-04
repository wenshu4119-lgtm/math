export const seniorPhysicsGuide = {
  kbId: 'hub_senior_phys_003', stage: 'senior', subjectKey: 'phys', title: '任意时刻速度反推中点位置',
  edition: '人教版《普通高中教科书·物理》（2019 年审定）', volume: '必修第一册',
  unit: '第二章 匀变速直线运动的研究', section: '第3节 匀变速直线运动的位移与时间的关系',
  sourceUrl: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/708256b6-6f06-4d14-89c7-4df16dfe3b81.pkg/pdf.pdf#page=47',
  verifiedPage: 42,
  svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 244" role="img"><title>用速度图算中间时刻的位置</title>
  <rect x="2" y="2" width="636" height="240" rx="12" fill="#f0f5fc"/>
  <path d="M132 149L303 110V184H132Z" fill="#d5f2e7"/><path d="M303 110L474 71V184H303Z" fill="#dce8f8"/>
  <path d="M80 37V184H572m-12-6l12 6-12 6M75 49l5-12 5 12" fill="none" stroke="#334155" stroke-width="2"/>
  <path d="M132 149L474 71" stroke="#1d4ed8" stroke-width="3"/>
  <path d="M132 149V184M303 110V184M474 71V184" stroke="#476789" stroke-dasharray="5 4" stroke-width="2"/>
  <g fill="#234261" font-size="19" text-anchor="middle">
    <text x="116" y="34">速度 v</text><text x="557" y="218">时间 t</text><text x="72" y="207">0</text>
    <text x="132" y="138">0.80</text><text x="303" y="99">1.70</text><text x="474" y="60">2.60</text>
    <text x="132" y="213">0.40 s</text><text x="303" y="213">1.00 s</text><text x="474" y="213">1.60 s</text>
    <text x="237" y="171">前半段 0.75 m</text><text x="394" y="158">后半段 1.29 m</text>
  </g></svg>`,
  studyGuide: {
    foundation: {
      principle: '匀变速直线运动的速度随时间等量变化。等长时间段的中间时刻速度等于该段的平均速度，位移可用速度图的带符号面积求出。',
      keywords: ['角标与时间区间', '中间时刻', '带符号面积'],
      rules: [
        { title: '角标与时间区间', body: '先定正方向，记一段起点 t₁、终点 t₂。速度和坐标均按题给的时刻读取。' },
        { title: '速度在时间轴上线性变化', body: '当加速度恒定时，时间中点的速度为两端速度的算术平均。速度可正可负，代入前核对符号。' },
        { title: '位移可以比较，位置需要起点', body: '图像面积给出一段内的位移。要得到某一时刻的位置，还要加上计算区间起点的位置坐标。' }
      ]
    },
    methods: {
      explanation: '速度图的一段斜直线与时间轴围出的有向面积，可按梯形计算。梯形高为时间差，两条平行边分别是起点和终点的速度。前后半段等时，但两段速度平均值一般不同，因此前后两段的位移通常不同。',
      diagramAlt: '小车正向匀加速的速度图。时间从 0.40 s 到 1.60 s，中间时刻 1.00 s，标出前后半段面积。',
      formula: 'v中 = (v₁+v₂)/2，Δx = (v₁+v₂)(t₂−t₁)/2，x₂=x₁+Δx。',
      mnemonic: '先圈时间段，中速取两端，面积给位移，位置加起点。',
      applicationSteps: [
        { title: '圈出区间', body: '把所求时刻与已知起点标在同一时间轴，并标出正方向和已知坐标。' },
        { title: '确定区间两端速度', body: '所求时刻若是已知时间段的中点，用两端速度平均值。其他时刻用 v=v₁+a(t−t₁)。' },
        { title: '由面积回到坐标', body: '用所选区间的两端速度和时长求位移，再按符号加到该区间起点位置上。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '一辆小车沿直导轨向正方向做匀加速运动。t=0.40 s 时，速度为 0.80 m/s，位置为 1.25 m。t=1.60 s 时，速度为 2.60 m/s。求 t=1.00 s 时的速度和位置，并判断该位置是否恰在所给两端位置的正中间。',
      answer: '1.00 s 时速度为 1.70 m/s，位置为 2.00 m。两端位置的中点为 2.27 m，二者不重合。',
      scoring: '先找出时间中点并求中点速度。由前半段速度求位移并加起点坐标。最后比较两个等时段的位移或求两端位置的中点。',
      steps: [
        { title: '求中间时刻速度', body: '1.00 s 是两已知时刻的中点，v中=(0.80+2.60)/2=1.70 m/s。', comment: '“时间差相同”与“加速度恒定”共同支持平均这两个速度。' },
        { title: '用前半段算位置', body: '前半段相隔 0.60 s，Δx前=(0.80+1.70)×0.60/2=0.75 m，因此 x中=1.25+0.75=2.00 m。', comment: '0.75 m 只是相对 0.40 s 的位移，题目所问位置要加起点坐标。' },
        { title: '比较时间中点和空间中点', body: '全段位移为 (0.80+2.60)×1.20/2=2.04 m，终点为 3.29 m。两端坐标平均为 2.27 m，和 2.00 m 不相等。', comment: '也可比较前后两段位移 0.75 m 和 1.29 m，结论相同。' }
      ]
    },
    pitfalls: [
      { trap: '中间时刻的坐标就是两端坐标的平均值。', correct: '先比较两半时间内的位移。匀加速时后半段平均速度更大，时间中点一般不同于位置中点。' },
      { trap: '前半段位移用全段平均速度乘一半时间。', correct: '所选区间变了，端点速度也要换。用 0.80、1.70 m/s 计算前半段。' }
    ],
    pitfallAnalysis: [
      { title: '把速度图识别为位置图', body: '两图的斜率和纵轴含义不同。速度图的斜率描述加速度，所求位移是面积，不能直接读纵坐标。' },
      { title: '把时间区间和位移区间互换', body: '等时只约束横轴差值。加速时后段速度大，同样的时间里走得更远，所以两段位移不等。' }
    ],
    pitfallMnemonic: '时间中点可平均速度，位置中点要比较位移。'
  }
};

export const seniorChemistryGuide = {
  kbId: 'hub_senior_chem_004', stage: 'senior', subjectKey: 'chem', title: '混合气体用总物质的量',
  edition: '人教版《普通高中教科书·化学》（国家中小学智慧教育平台电子版）', volume: '必修第一册',
  unit: '第二章 海水中的重要元素——钠和氯', section: '第三节 物质的量',
  sourceUrl: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/5cd19072-e40d-4a73-8580-7b7ada5d4005.pkg/pdf.pdf#page=62',
  verifiedPage: 57,
  svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 236" role="img"><title>同温同压下两种气体从体积换算物质的量</title>
  <rect x="2" y="2" width="616" height="232" rx="12" fill="#f0fafa"/>
  <text x="310" y="37" fill="#134e4a" font-size="20" text-anchor="middle">同温同压，每摩尔占 25.0 L</text>
  <rect x="66" y="68" width="282" height="55" rx="8" fill="#cfefe5"/>
  <rect x="348" y="68" width="188" height="55" rx="8" fill="#d6e9fc"/>
  <g fill="#12475a" font-size="18" text-anchor="middle">
    <text x="207" y="101">氦气 3.00 L</text><text x="442" y="101">氖气 2.00 L</text>
    <text x="207" y="192">0.120 mol</text><text x="442" y="192">0.0800 mol</text>
    <text x="310" y="220">合计 0.200 mol，氦气占 60.0%</text>
  </g>
  <path d="M207 131v42m-7-10l7 10 7-10M442 131v42m-7-10l7 10 7-10" fill="none" stroke="#27737c" stroke-width="2"/>
  <text x="321" y="156" fill="#27737c" font-size="17" text-anchor="middle">同除以 Vₘ</text></svg>`,
  studyGuide: {
    foundation: {
      principle: '理想气体在同温同压时具有相同的气体摩尔体积。各组分先以 V/Vₘ 换成物质的量，再求总量、摩尔分数和总质量。',
      keywords: ['同温同压', '气体摩尔体积', '摩尔分数'],
      rules: [
        { title: '先看气体状态', body: '气体摩尔体积由温度、压强决定。题设给出的 Vₘ 必须与所用体积对应。' },
        { title: '物质的量可直接相加', body: '若两组分混合不反应，混合气体总物质的量等于混合前各组分物质的量之和。' },
        { title: '体积份额与质量份额分开', body: '以同一温压下各组分单独占有的体积计算，理想气体的体积分数等于摩尔分数。求质量仍要按各组分摩尔质量分别换算。' }
      ]
    },
    methods: {
      explanation: 'Vₘ 是每 1 mol 理想气体在特定状态下所占的体积。相同状态时，各个 V_i/Vₘ 用了同一个除数，因此 n_i/n总 中的 Vₘ 会约去。总质量没有这个约分关系，因为各组分的摩尔质量可以不同。',
      diagramAlt: '同一温压下 3.00 L 氦气和 2.00 L 氖气分成两段，分别换算 0.120 mol 和 0.0800 mol。',
      formula: 'n_i=V_i/Vₘ，n总=Σn_i，x_i=n_i/n总；m总=Σ(n_iM_i)。',
      conditions: '各体积必须按同温同压相比较。将实际气体近似为理想气体，并假定混合不发生反应。',
      mnemonic: '先统一温压，再按升数换摩尔，算质量要各乘各的。',
      applicationSteps: [
        { title: '对齐状态和单位', body: '判断可否共用 Vₘ，再将各体积换到与 Vₘ 一致的单位。' },
        { title: '分组分换算再加总', body: '分别用 V_i/Vₘ 求 n_i，按题意求 n总 和相应摩尔分数。' },
        { title: '答质量时加上摩尔质量', body: '把每项 n_i 乘它自己的 M_i 再加。检查 g、mol 和百分数是否写在对应结果后。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '在同一温度和压强下，分别量取氦气 3.00 L 和氖气 2.00 L，混合时两者不反应。按理想气体处理，已知该状态下 Vₘ=25.0 L/mol，M(He)=4.00 g/mol，M(Ne)=20.0 g/mol。求混合后的总物质的量、氦气的摩尔分数和混合气体总质量。',
      answer: '总物质的量为 0.200 mol，氦气的摩尔分数为 60.0%，总质量为 2.08 g。',
      scoring: '分别写出两组分物质的量，再正确求和。用总物质的量作氦气摩尔分数的分母。两个质量项目应各用相应摩尔质量。',
      steps: [
        { title: '换算两种气体的量', body: 'n(He)=3.00/25.0=0.120 mol，n(Ne)=2.00/25.0=0.0800 mol。合计 0.200 mol。', comment: '题给的是该状态的 Vₘ，直接代入即可。' },
        { title: '确定摩尔分数', body: 'x(He)=0.120/0.200=0.600，即 60.0%。', comment: '分母为两组分之和，不能除以另一组分的量。' },
        { title: '两项质量分别计入', body: 'm总=0.120×4.00+0.0800×20.0=0.480+1.60=2.08 g。', comment: '氦的体积分数较大，但氖的质量贡献更大，检查两种占比的含义。' }
      ]
    },
    pitfalls: [
      { trap: '凡是气体都除以 22.4 L/mol。', correct: '先核对题给的温度、压强或 Vₘ，换算只用该状态对应值。' },
      { trap: '氦占 60.0% 的体积，也占 60.0% 的质量。', correct: '摩尔分数和质量分数的分母不同。氦质量分数为 0.480/2.08，约 23.1%。' }
    ],
    pitfallAnalysis: [
      { title: '把一个条件下的体积常数当成普遍常数', body: '体积会随温度和压强改变。看到 L 先找状态和单位，确认后才能选用气体摩尔体积。' },
      { title: '把日常的“占多少”当成唯一比例', body: '体积、质量、物质的量各有总量。先在分数旁写清统计口径，计算时才能对上同一种物理量。' }
    ],
    pitfallMnemonic: '体积分数先对温压，质量分数别丢摩尔质量。'
  }
};

export const seniorBiologyGuide = {
  kbId: 'hub_senior_bio_003', stage: 'senior', subjectKey: 'bio', title: '分泌蛋白路线用位置证据判断',
  edition: '人教版《普通高中教科书·生物学》（国家中小学智慧教育平台电子版）', volume: '必修1 分子与细胞',
  unit: '第3章 细胞的基本结构', section: '第2节 细胞器之间的分工合作',
  sourceUrl: 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/9d522562-b529-446c-9b5b-084812beee6e.pkg/pdf.pdf#page=60',
  verifiedPage: 51,
  svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 247" role="img"><title>分泌蛋白的位置变化和卡点</title>
  <rect x="2" y="2" width="636" height="243" rx="12" fill="#f0f7ff"/>
  <g fill="#d7eee4" stroke="#4a7d70" stroke-width="1.5"><rect x="20" y="71" width="118" height="58" rx="10"/>
    <rect x="181" y="71" width="118" height="58" rx="10"/><rect x="342" y="71" width="118" height="58" rx="10"/>
    <rect x="503" y="71" width="118" height="58" rx="10"/></g>
  <g fill="#153c52" font-size="18" text-anchor="middle">
    <text x="320" y="36">同一批标记蛋白随时间更换主要位置</text>
    <text x="79" y="97">粗面内质网</text><text x="79" y="119" font-size="14">进入并加工</text>
    <text x="240" y="97">高尔基体</text><text x="240" y="119" font-size="14">修饰与分选</text>
    <text x="401" y="97">运向细胞膜</text><text x="401" y="119" font-size="14">囊泡携带</text>
    <text x="562" y="97">细胞外</text><text x="562" y="119" font-size="14">释放完成</text>
    <text x="243" y="190">高尔基体积累</text><text x="526" y="190">细胞外信号减少</text>
    <text x="320" y="224" fill="#966036">只能先定位出口一侧，仍需额外信息缩小范围</text>
  </g>
  <path d="M144 100h30m-8-5l8 5-8 5M305 100h30m-8-5l8 5-8 5M466 100h30m-8-5l8 5-8 5" fill="none" stroke="#25628a" stroke-width="2.4"/>
  <path d="M240 137v33M562 137v33" stroke="#a86238" stroke-width="2" stroke-dasharray="5 3"/>
  </svg>`,
  studyGuide: {
    foundation: {
      principle: '分泌蛋白在核糖体上合成，经粗面内质网和高尔基体加工与转运。跟踪同一批蛋白的标记位置，有助于区分运输经过的结构与真正的合成场所。',
      keywords: ['分泌蛋白', '核糖体', '同一批蛋白'],
      rules: [
        { title: '合成与进入细胞器有先后', body: '核糖体负责多肽链的合成。进入内质网腔的分泌蛋白继续折叠和加工，再随囊泡运往高尔基体。' },
        { title: '末端按囊泡释放理解', body: '分泌蛋白由高尔基体进一步修饰和分选，装入囊泡。囊泡与细胞膜融合后，内容物释放到细胞外。' },
        { title: '卡点看两边的相对变化', body: '如果某一位置积累而下游信号减少，优先检查离开该位置到达下游的环节。单凭总量减少无法精确定位。' }
      ]
    },
    methods: {
      explanation: '用题设中同一批蛋白的标记信号作路标。对照组的主要位置若依次变化，可与运输模型对应。另加处理后，一个位置的信号比对照高而后续位置比对照低，说明该位置至下游的通行可能受阻。信号分布可缩小范围，还要用其他证据分辨囊泡形成、转运或融合等具体环节。',
      diagramAlt: '标记的分泌蛋白从粗面内质网经高尔基体和运向细胞膜的囊泡到达细胞外。图示高尔基体积累和细胞外信号减少。',
      mnemonic: '先排同批位置，再找上游积累，用结论的强度对齐证据。',
      applicationSteps: [
        { title: '先认追踪对象和对照', body: '核对各时点追踪的是否是同一批分泌蛋白，并分清正常组与额外处理组。' },
        { title: '按时间排列主要位置', body: '逐个时点找信号比例较高的位置，分别标记合成、加工和释放环节。' },
        { title: '同一时点比较上游和下游', body: '找出处理后积累的位置及信号减少的区域，再按证据可支持的范围写推断。' }
      ]
    },
    example: {
      origin: 'authored',
      stem: '一组模拟数据追踪同一批分泌蛋白。按“粗面内质网、高尔基体、细胞外”统计标记信号比例。对照组 2 min 为 82%、14%、4%，9 min 为 18%、70%、12%，20 min 为 5%、17%、78%。处理组在 20 min 为 6%、73%、21%。两组检测条件相同，在 20 min 回收的标记信号总量也相同。写出对照组的运输方向，并指出处理可能影响的区段及其证据。',
      answer: '对照支持朝粗面内质网、高尔基体、细胞外的顺序转运。处理可能妨碍蛋白由高尔基体一侧到细胞外，因为高尔基体信号更高，细胞外信号更低。数据不足以判定具体阻断步骤。',
      scoring: '分别核对对照的时序、处理组和对照组的同一时点比较，以及是否将结论限在证据能支持的区段。',
      steps: [
        { title: '先读对照的三次高值', body: '2 min 的高值在粗面内质网，9 min 在高尔基体，20 min 在细胞外。', comment: '比较的是同一类标记信号随时间的主要分布。' },
        { title: '在相同时间点进行组间比较', body: '20 min 时，高尔基体由对照的 17% 上升到 73%，细胞外由 78% 降至 21%，内质网差异较小。', comment: '同一时点相比较，能把处理造成的位置差异从正常转运的时间变化中区分出来。' },
        { title: '限定影响范围', body: '结果支持高尔基体至细胞外的区段受影响。没有区分运输囊泡的数据，无法定位至囊泡形成或膜融合。', comment: '用“可能影响”对应题给数据，避免无依据地指定唯一机制。' }
      ]
    },
    pitfalls: [
      { trap: '标记在高尔基体出现，说明它由高尔基体合成。', correct: '标记说明该时点的位置。多肽由核糖体合成，高尔基体承担修饰与分选等工作。' },
      { trap: '细胞外信号减少，足以证明囊泡无法和细胞膜融合。', correct: '先对照高尔基体是否积累，再定位区段。需要直接观察囊泡位置或取得额外证据才能区分具体环节。' }
    ],
    pitfallAnalysis: [
      { title: '把经过误读成生成', body: '观察到蛋白在某处，不代表它在那里开始合成。先写题目直接测量的是位置分布，再区分观察与机制。' },
      { title: '只取末端一个数据', body: '细胞外信号降低有多个可能原因。高尔基体的相对积累和内质网变化较小，才让本题能够优先判断靠近分泌终点的区段。' }
    ],
    pitfallMnemonic: '标记位置看经过，上游积累配下游减少，只判证据能到的位置。'
  }
};
