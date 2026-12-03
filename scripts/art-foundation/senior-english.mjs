// One stem, one operation, one answer. Each micro passage is self-contained.
const grammar = [
 'c30_i2|词性转换·定语|根据提示词选出合适的形式。 Jade gave a ____ (clear) explanation of the rule, so everyone understood it. |clearly~clear~clarity~clearness|1|空后是名词 explanation，空处要用形容词作定语。a clear explanation 意为清楚的解释。|clearly 是副词、clarity 与 clearness 是名词。看清位置，选出说明 explanation 特点的形式。',
 'c30_i2|词性转换·状语|根据提示词选出合适的形式。 We checked each name ____ (care) before we printed the tickets. |carefully~careful~care~carefulness|0|空处说明 checked 这一动作是怎样完成的，应用副词 carefully。|空前虽有名词 name，句意并未要求在其后描述某个名字的性质。',
 'c1_i5|不可数名词计量|选择合适的表达。 The guide gave us two ____ for the visit. One was about food, and the other was about transport. |advices~pieces of advice~advice~piece of advices|1|advice 是不可数名词，two 应修饰可数单位 pieces：two pieces of advice。|advices 不是学校英语中的标准复数；two 后 piece 应变成 pieces。',
 'c30_i3|无提示词·冠词|选出合适的词。 A reader left ____ useful booklet on the reading table. It had clear maps and opening hours. |an~many~the~a|3|第一次提到一本小册子，用不定冠词。useful 开头读辅音音素 /j/，因此用 a。|a/an 看发音，不看字母 u 是否属于元音字母。',
 'c30_i3|无提示词·介词|选出合适的词。 The library will hold a short orientation ____ 9:30 a.m. on Tuesday. |for~in~at~from and at|2|9:30 a.m. 表具体钟点，用 at；后面的 on Tuesday 单独修饰星期。|不要把 in the morning 的介词套到含 a.m. 的具体时刻前。',
 'c21_i4|宾语从句·连接词|选出适当的连接词。 I do not know ____ the repair shop is still open. There is no timetable on its door. |which~what~whether~where|2|the repair shop is still open 是成分完整的陈述结构，问“是否仍营业”，用 whether。|what 或 which 通常要在从句中占成分，本句无相关缺口；也不是问地点。',
 'c19_i1|主谓一致·中心词|选出合适的谓语。 The list of safety rules ____ beside the door, and everyone can read it. |is~are~have~were|0|中心词 the list 是单数，of safety rules 只是修饰语。当前状态用 is。|不要让离空位较近的 rules 误导你把复数当主语。',
 'c9_i2|特指与复现|选出合适的冠词。 I found a blue notebook by the stairs. I took ____ notebook to the office. |an~the~any~零冠词|1|第二句的 notebook 是首句已经出现的那本，读者已经能确定所指，用 the。|a/an 会重新引入另一本不特定的笔记本；本句 notebook 是单数可数名词。',
 'c21_i2|定语从句·关系代词|选择正确的关系词。 The volunteers visited a workshop ____ repairs old bicycles for children. |whose~where~when~which|3|先行词 workshop 指机构。后面 repairs 缺主语，which 可指物并充当主语。|where 只能充当地点状语，不能充当 repairs 的主语。',
 'c8_i2|转折与让步线索|选择连接词。 ____ the path was longer, we chose it because it ran under the trees. |Because~Although~Unless~Since|1|路更长通常不利于选择，但有树荫足以补偿，前后形成让步；Although 可引导让步从句。|不能把前半句的“路更长”误当成选择它的原因，真正原因在 because 后。'
];
const verbs = [
 'c16_i3|一般过去时·定位词|选出正确动词形式。 Last Friday, my group ____ a map of the quiet study areas for new students. |makes~made~has made~will make|1|Last Friday 是明确的过去时间，动作也完成于那天，因此一般过去时用 made。|现在完成时通常不与 last Friday 这样的确定过去时间连用。',
 'c16_i5|现在进行时·共同阅读|选择合适的谓语。 The students cannot leave yet because they ____ the final page together right now. |read~have read~are reading~will read|2|right now 指当下正在进行的阅读，they 配 are reading。|have read 强调已读完，和 cannot leave yet 的原因不吻合。',
 'c16_i6|过去进行时·被打断动作|选出合适形式。 I ____ the final box when the lights suddenly went out. |was packing~have packed~will pack~pack|0|when the lights went out 表过去某一时刻，箱子正处在打包过程中，使用 was packing 表背景动作。|通常用一般过去时标出突然发生的动作，用过去进行时写当时正在进行的动作。',
 'c17_i1|被动构成·单数过去|选出恰当的谓语。 The old clock ____ by a local volunteer last month and is now running again. |repairs~was repaired~has repaired~were repair|1|clock 是 repair 的承受者，last month 指过去。单数主语配 was repaired。|只给过去分词 repair 的形式仍缺 be。先判施受关系，再落实时间与主谓一致。',
 'c18_i2|不定式表达用途|选出恰当形式。 We opened both windows ____ the room before the guests arrived. |airing~aired~airs~to air|3|句中已有谓语 opened，打开窗的目的是给房间通风，因此用 to air。|不要看到 two actions 就并排放两个过去式，中间也没有并列连词。',
 'c18_i3|练习类动词搭配|选出恰当形式。 The team practised ____ each visitor in English before the public day. |greet~to greet~greeting~greeted|2|practise 后常接名词或动名词作宾语；这里是练习“向游客打招呼”这一活动，greeting 正确。|不能把 plan to do 的搭配移植到 practise 后。',
 'c18_i4|过去分词作后置定语|选出正确的词。 The bags ____ outside the hall were later returned to their owners. |leaving~left~leave~to leaving|1|bags 与 leave 是被动关系，left outside the hall 是过去分词短语，修饰 bags。|全句谓语是 were returned，空处不是另一个独立谓语；leaving 易误成主动。',
 'c2_i6|情态动词与动词形式|选出恰当形式。 If anyone spots a loose shelf, they must ____ the person in charge at once. |telling~tells~told~tell|3|must 后直接接动词原形 tell，表必须立即告知。|不要因为前面有第三人称 anyone 就在 must 后加 -s。',
 'c16_i7|现在完成时·持续到现在|选择恰当形式。 Lian ____ in this volunteer group since September and still attends every meeting. |has worked~worked tomorrow~work~works last year|0|since September 提供持续起点，still attends 说明现在仍然参与。因此主句用 has worked。|不要把 since 当成只描述九月一次动作的明确过去时间。',
 'c18_i5|stop 与目的动作|选择合适选项。 On the way back, we stopped ____ a picture of the sunset, then continued walking. |takes~took~to take~taken|2|停止的是正在进行的走路，拍照是停下来的目的，因此用 stop to take。|stop doing 指停止后面那个动作。“休息后继续走”支持 stop to take a picture。'
];
const reading = [
 'c27_i1|阅读细节·地点变化|Read: The event is usually in Room 4. Today Room 4 is being painted, so all the sessions will take place in the school hall. Where will the sessions take place today? |In Room 4.~In the school hall.~At an outdoor field.~In the art shop.|1|Today 后交代临时更改。will take place in the school hall 直接给出今天的地点。|usually 描述惯常地点，题干 today 要找当前安排。',
 'c27_i1|阅读细节·申请截止|Read: Applications for the garden project open on Monday. Anyone wishing to join must hand in the form by Thursday noon. When must the forms be handed in? |By Monday evening.~On Friday afternoon.~By Thursday noon.~Only at the weekend.|2|by Thursday noon 在 must hand in 之后，直接说明提交截止。|on Monday 是开始报名的时间，不是截止。',
 'c27_i1|阅读条件·年级限制|Read: The reading team meets on Wednesdays. Students in Grade 10 may join if they have returned their permission slips. Which Grade 10 student can join? |A student who has returned the permission slip.~A student whose form is still at home.~A student who has forgotten the form.~Every student without any condition.|0|if they have returned their permission slips 是必要条件。A 明确满足。|活动日期 Wednesday 属于时间信息，不能替代 permission slip 条件。',
 'c27_i3|阅读主旨·共同关键词|Read: A refill station supplies drinking water. It cuts the number of disposable cups, and visitors can bring any clean bottle. The hall added two more stations this month. What is the passage mainly about? |How to paint bottles.~When to shut the hall.~Why shops sell cups.~How refill stations reduce waste.|3|三句围绕补水站展开，指出它让游客自带瓶子、减少一次性水杯。D 准确统合。|只因出现 hall 或 bottles 就选相应局部细节，会丢掉中心对象。',
 'c27_i4|词义推断·通过举例|Read: The road was slippery after the rain. Two cyclists lost their balance, and the teacher asked us to walk carefully instead of riding. What does slippery most nearly mean here? |Too wide.~Easy to slip on.~Very noisy.~Completely dry.|1|骑车人失去平衡、老师建议小心步行，语境说明路面易滑。|不要孤立依赖词根拼写；用 lost their balance 和 after the rain 互证。',
 'c27_i2|推断·由改变做法判断|Read: When the schedule changed, Mei posted a new copy at the entrance. She also replaced the old copy on each noticeboard so nobody would read the wrong date. What can we infer about Mei? |She preferred not to mention the dates.~She kept the wrong dates on purpose.~She wanted to stop readers from being misled.~She did not know how the schedule changed.|2|同时更换每个公告栏并解释目的 so nobody would read the wrong date，可推出她在防止误解。|推断必须有行动和结果的证据，不能从 changed 猜她不知改期。',
 'c27_i1|阅读细节·指出变化|Read: Last year the lunch meal came with a paper cup. This year, the canteen gives each student water in a reusable cup instead. What changed this year? |The type of cup used for water.~The number of classrooms.~The beginning of the lunch hour.~The price of the meal.|0|last year 的 paper cup 对比 this year 的 reusable cup，是杯子类型改变。|文章未谈餐费或午餐开始时刻，不宜自行推断这些信息。',
 'c27_i4|词义推断·动作结果|Read: The leaflet says to fold the card before posting it. Once folded, the card should be small enough to fit into an ordinary envelope. What does fold mean here? |Write on.~Cut away.~Open wide.~Bend over into a smaller shape.|3|folded 后卡片变小以装入信封，且不要求剪掉部分，所以是折叠。|题干说明 fold 的后果，不是信封能做什么。',
 'c27_i1|阅读细节·辨人物目的|Read: Sam turned off his phone so his group could work without interruptions. After the discussion ended, he switched it back on. Why did Sam turn off his phone? |To save it from the rain.~To avoid interrupting the group work.~To end the discussion early.~To try a new phone app.|1|so his group could work without interruptions 是目的说明，指减少小组任务中的打扰。|不要由 phone 想到省电或应用软件，题干没有给这类原因。',
 'c27_i3|阅读归纳·标题范围|Read: Our school started a repair table for broken rulers, notebooks and lunch boxes. Students learn to fix small problems and can use the items again. What is the best title? |Selling New Lunch Boxes~Types of School Notebooks~Fixing Things for Further Use~Cleaning the Classroom|2|两句合在一起写学校设立修补点，让坏掉的小用品修好后继续使用。|标题要覆盖三种物件和修补再用的共同主旨，单讲午餐盒或笔记本范围太窄。'
];

const cohesion = [
 'c28_i3|衔接·同义复现|Choose a sentence to complete the text. Many old houses in this village have thick stone walls. ____ These solid walls keep the rooms cool in summer. |The thick walls also last for many years.~Visitors can buy bread near the station.~The village has only one school.~Some rooms need clearer signs.|0|首句 thick stone walls 与末句 these solid walls 指同一对象，补句延续墙体特点。|仅重复 village 的句子也可能转移话题，要看指代能否连续。',
 'c28_i4|衔接·先后顺序|What fits the gap? First, mark the spot where you want to plant the seed. ____ Finally, cover the seed with soil and water it gently. |Water the ground heavily before you begin.~Put the seed into a small hole at the marked spot.~Choose a different garden next week.~Collect the vegetables after they grow.|1|标记位置后把种子放进小坑，末句才能盖土浇水。|下种与收获先后不同，不可在播种步骤中跳到收成。',
 'c28_i4|衔接·转折|Complete the short paragraph. At first, the path looked short on the map. ____ It took us twice as long as we had planned. |In fact, it was steep and covered with loose stones.~All the walkers arrived early that morning.~The map was printed in blue and white.~We had already packed our lunch.|0|地图上的路程给人容易的印象，实际又陡又滑，随后耗时翻倍，有明确转折。|能接上一句的 map 不一定能解释下一句的耗时。',
 'c28_i4|衔接·结果|Complete the paragraph. The water pipe froze during the night and no water came out in the morning. ____ By noon the repair team had fixed it. |We went swimming before lunch.~We called the building manager for help.~Our neighbour put up a new curtain.~We enjoyed the sound of the river.|1|停水后联系负责人，随后的修理队到场是求助的结果。|和水有关的词面线索不能替代事件因果。',
 'c28_i3|衔接·指代|Read and choose. Two volunteers checked all the bicycles before the children arrived. ____ They tightened the brakes on three bikes. |These volunteers found several small safety problems.~Some of the children brought music books.~The bicycles were painted bright colours.~Visitors liked the school garden.|0|末句 They 指前文两位志愿者，补句写他们发现隐患，才有拧紧刹车的处理。|末句拧刹车的行为主体是人，不能把自行车当作 They 的先行词。',
 'c28_i5|衔接·总分结构|Which sentence best begins this paragraph? ____ For example, a message may contain an old meeting time. A second message may correct it. Read both before you decide when to go. |The meeting room has a large window.~Read related messages together to avoid mistakes.~Old meetings usually started late.~Short messages are always wrong.|1|后面给出旧消息和更正消息应合读的例子，段首应先概括这条做法。|always wrong 是绝对判断，旧消息被更正不代表所有短消息都错。',
 'c28_i4|衔接·解释具体原因|Choose the missing sentence. Please leave a small gap between the wet paintings on the shelf. ____ With enough space, all the edges can dry evenly. |The gap lets air move around the paper.~The paintings will be sold next month.~Some shelves are taller than others.~Wet paint is available in many colours.|0|句间共指纸边的间隔，空气在纸张周围流动，可以均匀干燥。|同时提到 paint 的 D 不能回答为何要留间隔。',
 'c28_i4|衔接·比较两种做法|Choose the best transition word. Mia wrote each new word once. ____, Ravi wrote a second example and reviewed it the following day. |For example~As a result~By contrast~In other words|2|前一句是只写一次，后一句列举补例句和复习的另一种方法，是两种做法的对照。|As a result 要有前因后果，这里是不同人的做法。',
 'c28_i3|衔接·概括指代|Read and choose. We tested the well water twice and wrote both results in the notebook. ____ These records helped the engineer understand what had changed. |The notebook also showed the dates of the tests.~The water looked clear on the lake.~The engineer lived in another village.~The well was painted last year.|0|the dates 也是记录的一部分，连同两次测试结果由 These records 概括。|尽量确认指代范围，记录包括测值与日期，不等同于地点。',
 'c28_i5|篇章结构·段尾收束|Choose the best last sentence. The tour map uses larger letters and fewer colours. It also shows the walking time between stops. ____ |Maps used to be printed on thin paper.~The park has more trees than last year.~Each change makes the route easier to follow.~The first bus is usually full.|2|前两句列了阅读清楚、信息方便等调整，结尾概括这些改动的共同目标。|能与旅游相关的树和公交不是地图调整的总结。'
];

const cloze = [
 'c29_i4|场景完形·行动|Choose what fits the story. During the school fair, I saw a child looking for her parents. I stayed nearby and ____ her until they returned. |ignored~calmed~followed~joined|1|看孩子在找家长，后文 stayed nearby 和 until they returned 表明陪着并安抚她，calmed 最合情节。|followed 表示跟随，题中动作是停在附近照应。',
 'c29_i4|场景完形·动词搭配|Choose the verb. Nina had packed an extra pair of gloves. When she saw Amir had none, she ____ him the pair for the outdoor lesson. |lent~borrowed~collected~lost|0|妮娜是借出方，lend someone something 表示借给某人物品。|borrow 的方向相反，使用 borrow something from someone。',
 'c29_i5|场景完形·名词|Choose the noun. Each visitor had to wear shoes with firm soles. The rule was made for their ____ on the wet stairs. |speed~success~safety~surprise|2|firm soles（结实鞋底）和 wet stairs（湿楼梯）提示规则为了安全。|穿鞋限制针对滑倒风险，与加快参观无关。',
 'c29_i4|场景完形·动作衔接|Choose the verb. A plate was about to fall. Will moved his hand just in time and ____ it before it hit the floor. |counted~broke~hid~caught|3|前面说盘子要掉了，just in time 和 before it hit the floor 说明他及时接住盘子。|broke 与 before it hit the floor 的成功避免落地不符。',
 'c29_i6|场景完形·方式副词|Choose the adverb. The baby was asleep in the next room, so Dad closed the door ____. |quietly~suddenly~brightly~loudly|0|婴儿在睡觉，so 引出的动作需要降低响声，quietly 表示轻轻地。|突然关门不一定安静，suddenly 不能说明控制声响。',
 'c29_i5|场景完形·心理变化|Choose the word. Rina was sure she had lost the key. When she found it inside her shoe, she felt ____. |relieved~sleepy~hungry~patient|0|先以为丢钥匙，后来找到了，焦虑消除。relieved 表示松了一口气。|题意包含心理由焦虑转轻松的变化，不能只选普通状态。',
 'c29_i6|场景完形·逻辑副词|Choose the adverb. By the time Theo arrived, the meeting had ____ been under way for over an hour. |tomorrow~rarely~already~suddenly|2|by the time 给出过去的参照时点。到达时会议已经进行了一小时以上，用 already。|suddenly 表突发，无法强调到达前已经持续一段时间。',
 'c29_i5|场景完形·目的线索|Choose the noun. We took water, a torch and a simple map as basic ____ for our short night walk. |rewards~supplies~stories~drawings|1|水、手电筒和地图一起都是夜行提前准备的物资，supplies。|maps 可以是图，但 water 和 torch 并非 drawings。',
 'c29_i4|场景完形·搭配辨析|Choose the verb. Each gate was locked until someone could ____ the code; he had to enter all four numbers in order. |invent~forget~give away~type in|3|分号后的 enter all four numbers 解释了动作是依序输入密码，type in。|give away 表示泄露，密码被泄露与向门锁输入密码不是同一行为。',
 'c29_i6|场景完形·态度程度|Choose the adverb. The volunteers had given out every coat by noon, so the boxes were ____ empty. |almost~possibly~completely~rarely|2|each 或 every 指全部，此处所有外套都已发完，箱子完全空了。|almost empty 还留少量东西，与 every coat 已发完矛盾。'
];

const vocab = [
 'c31_i2|语境词义·费用|Choose the best meaning of charge. Students can borrow tools free of charge from the school repair room. |费用~电荷~控告~照管|0|free of charge 指不收费，这里修理室免费借出工具。|charge 有多义，先整体识别 free of charge。',
 'c31_i2|语境词义·问题|Choose the best meaning of issue. The main issue is that the old bridge shakes when heavy vehicles cross it. |期刊~问题~颁发~水源|1|that 从句具体说明桥梁摇晃的隐患，issue 是需解决的问题。|期刊是 issue 的另一常用义，放在这里不能解释后面的同位语信息。',
 'c31_i2|词组辨析·摆放|Choose the best phrase. At dawn, we ____ clean cups and plates on the tables so visitors could eat when they arrived. |set aside~set off~set out~set back|2|clean cups and plates 是被摆放的物品，set out ... on tables 表示在桌上摆开。|set off 常指动身或触发；有 on the tables 说明杯盘已摆出来。',
 'c31_i2|语境词义·处置|What does handle mean? Can you handle a complaint from a visitor without calling your supervisor? |提起~处理~把手~安装|1|handle 的宾语为 complaint，和不用叫主管就能解决问题的语境搭配，意为处理。|这里 handle 后直接跟宾语，是动词，不能选名词把手。',
 'c11_i1|词族·名词后缀|Choose the correct word. The team needs your written ____ before it can display your photographs. |permissive~permissibly~permission~permitted|2|your written 后需要名词，permission 是所需的书面许可。|permissive 是形容词，permissibly 是副词；都不能直接作 needs 的宾语。',
 'c31_i2|习惯搭配·负责|Choose the best phrase. Ms Han is ____ checking that every student returns safely from the trip. |in support of~instead of~in need of~in charge of|3|checking 之后说核对每人安全返回，形成 in charge of checking，表示负责这项核查。|in support of 表示支持，不说明谁负核查责任。',
 'c31_i2|多义词·主持|What does run mean in this sentence? The students run a small book exchange near the school gate every Tuesday. |奔跑~流动~经营管理~竞选|2|run 的对象是一个定期活动的换书点，表示学生负责组织运营。|地点 school gate 与时间 every Tuesday 不能单独决定动词义，要看 run 的宾语。',
 'c11_i1|词族·形容词后缀|Choose the best word. Because of the ice, it was ____ for bikes to use the bridge. |danger~endanger~dangerous~dangerously|2|空前为 was，后有 for bikes to use，应用形容词 dangerous 描述骑车过桥有危险。|dangerously 是副词，不能单独作表语说明这种行为有危险。',
 'c31_i2|语境词义·鲜明|What does sharp mean? The old poster is badly faded, but this new copy has a sharp image. |锋利的~清晰的~急剧的~准时的|1|前半句 faded 说老海报影像褪色，与后半句新印本的影像清晰对照。|sharp 常表示锋利；宾语 image 指所见影像，应根据名词定意思。',
 'c31_i2|动词搭配·确认|Choose the best verb. Before setting out, please ____ that your name and departure time are correct on the ticket. |compare~repair~believe~confirm|3|出发前核实姓名与发车时间，confirm that... 表示确认某件事属实。|compare 需指出拿什么来比较；believe 表心中相信，不能代替核对。'
];

export const seniorEnglishOriginals = [...grammar, ...verbs, ...reading, ...cohesion, ...cloze, ...vocab].map((row) => {
  const [node, topic, stem, choices, answerIndex, proof, trap] = row.split('|');
  return {
    subject: 'en',
    stage: 'senior',
    nodeId: 'senior_en_' + node,
    topic,
    stem: stem.trim(),
    options: choices.split('~'),
    answerIndex: Number(answerIndex),
    proof,
    trap
  };
});

