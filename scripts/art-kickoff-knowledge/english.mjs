import { EXPANDED_THEMATIC_ATLAS } from '../en-expansion-data/thematic-atlas-expanded.mjs';

// Coordinate is the printed theme opening, not a claim that every derivative appears on it.
const units = {
  ecology_transport: ['选择性必修第三册','2020版','gd3c',28,25,'Unit 3 Environmental Protection'],
  wildlife_biodiversity: ['必修第二册','2019年审定','igbx2',15,13,'Unit 2 Wildlife Protection'],
  climate_ocean: ['选择性必修第三册','2020版','gd3c',29,26,'Unit 3 Climate Change Requires World Attention'],
  tech_innovation: ['选择性必修第一册','2020版','gxb1',16,14,'Unit 2 Smart Homes to Make Life Easier'],
  space_science: ['必修第三册','2019年审定','ukbx3',39,37,'Unit 4 Space Exploration'],
  culture_art: ['选择性必修第三册','2020版','gd3c',4,1,'Unit 1 Art'],
  history_archaeology: ['必修第二册','2019年审定','igbx2',3,1,'Unit 1 Cultural Heritage'],
  campus_growth: ['必修第一册','2019年审定','rsbx1',13,11,'Unit 1 Teenage Life'],
  career_lifelong_learning: ['选择性必修第二册','2020版','eg2c',17,14,'Unit 2 Welcome, Xie Lei!'],
  health_wellbeing: ['选择性必修第三册','2020版','gd3c',17,14,'Unit 2 Habits for a Healthy Lifestyle'],
  psychology_mindset: ['选择性必修第三册','2020版','gd3c',41,38,'Unit 4 A Successful Failure'],
  charity_community: ['必修第三册','2019年审定','ukbx3',15,13,'Unit 2 Morals and Virtues'],
  family_emotion: ['必修第一册','2019年审定','rsbx1',13,11,'Unit 1 Teenage Life'],
  social_media_literacy: ['必修第二册','2019年审定','igbx2',27,25,'Unit 3 The Internet'],
  rural_revitalization: ['选择性必修第一册','2020版','gxb1',52,50,'Unit 5 A Pioneer for All People'],
  sports_teamwork: ['必修第一册','2019年审定','rsbx1',37,35,'Unit 3 Sports and Fitness']
};

const raw = {
  ecology_transport: `
pollute|排出有害物，弄脏水、空气等。|pollute v. → pollution n. 污染 → polluted adj. 受污染的 → pollutant n. 污染物。|Water pollution harms wildlife.|把 water pollution 写成 water pollute，把动作动词放到了名词的位置。
sustain|让某事能持续，也可指支撑。|sustain v. → sustainable adj. 可持续的 → sustainability n. 可持续性。|The town needs sustainable transport.|sustainability transport 中把名词直接替代题目要求的形容词。
emit|释放气体、光或热。|emit v. → emission n. 排放 → emissions n. 排放量或排放物。|The bus emits less carbon dioxide.|emits less carbon dioxide emissions 混用“排放二氧化碳”与“二氧化碳排放”。
conserve|保护并节约已有的资源。|conserve v. → conservation n. 保护 → conserve energy 节约能源。|Walking helps conserve energy.|conservation energy 当作 help 后的动词短语。
`,
  wildlife_biodiversity: `
protect|让对象免受伤害。|protect v. → protection n. → protective adj.。搭配 protect … from …。|Rules protect birds from disturbance.|protect birds of disturbance 误用介词。
threaten|意味着有人或事可能受到损害。|threat n. 威胁 → threaten v. 威胁 → threatened adj. 受威胁的。|Habitat loss threatens these birds.|Habitat loss threat these birds，把名词当谓语。
survive|困难之后仍然活着或继续存在。|survive v. → survival n. → survivor n.。survive the winter 可直接接宾语。|Some young turtles survive the winter.|survive from the winter 误加 from。
extinct|指一个物种已经完全消失。|extinct adj. → extinction n.。go extinct 指消失，face extinction 指面临灭绝。|Some species face extinction.|face extinct 在动词后误用形容词。
`,
  climate_ocean: `
warm|使温度上升或变得温暖。|warm adj./v. → warmth n. 温暖 → warming n. 升温（如 global warming）。|Ocean warming can affect marine life.|ocean warmth 当作海温上升的过程。
absorb|把水、热或注意力吸收进来。|absorb v. → absorption n. → absorbent adj.。be absorbed in 表“全神贯注”。|The sea absorbs much of the extra heat.|The sea is absorbed in heat 误用“专心”描述物理吸热。
expand|由小范围、体积或规模变大。|expand v. → expansion n.。expand into 表扩大到。|Water expands as it warms in this model.|water expansioning，把名词 expansion 又加 -ing。
rise|自己上升，后面不能直接带上被升高的对象。|rise–rose–risen 为不及物动词。raise 为及物动词。|Sea levels have risen.|Sea levels have raised，抬高对象未出现。
`,
  tech_innovation: `
innovate|通过新办法改进产品或做法。|innovate v. → innovation n. → innovative adj. → innovator n.。|An innovative device can collect the data.|An innovation device 中未用形容词形式修饰 device。
automate|用机器或程序使一项操作自动完成。|automate v. → automation n. → automatic adj. → automatically adv.。|The lights switch off automatically.|The lights switch off automatic，形容词直接修饰动词。
predict|根据线索推测以后会发生什么。|predict v. → prediction n. → predictable adj.。|The system predicts when a room will be used.|The system makes a predict，冠词后误用动词。
efficient|用较少的时间或资源完成任务。|efficient adj. → efficiently adv. → efficiency n.。effective 指“达到预期目的”。|The device works efficiently.|It works efficient 把形容词直接放在实义动词后。
`,
  space_science: `
explore|去了解或寻找未知的事物。|explore v. → exploration n. → explorer n.。space exploration 指太空探索。|Scientists explore distant planets.|Scientists exploration distant planets，把名词作谓语。
determine|可指确定结果，也可指决心做事。|determine v. → determination n. → determined adj.。be determined to do。|They were determined to complete the mission.|determined to completing，把不定式 to 后写成动名词。
observe|仔细观察或遵守规则。|observe v. → observation n. → observer n.。observe a distant object 指观察远处物体。|The team recorded its observations.|The team made several observe，在 several 后误用动词。
orbit|绕天体运行，也指运行轨道。|orbit n./v. → orbital adj. 轨道的。in orbit 表在轨，orbit Earth 表绕地球运行。|The satellite orbits Earth.|The satellite orbits around of Earth，多加介词。
`,
  culture_art: `
exhibit|把物品陈列给人看，作名词时可以指展品。|exhibit v./n. → exhibition n. 展览。on display 与 on exhibition 都可表示展出。|The paintings were exhibited last month.|The paintings were exhibitioned last month，把名词 exhibition 当作动词使用。
create|从原本没有做出新事物。|create v. → creation n. → creative adj. → creativity n. 创造力。|A creative design brings the story to life.|a creativity design 把抽象名词当题目要求的形容词。
represent|用一个图形或事物表达另一种含义。|represent v. → representation n. → representative n./adj.。|The pattern represents a flowing river.|The pattern representative a river，把形容词当谓语。
influence|对人的想法或事物变化产生作用。|influence v./n. → influential adj.。have an influence on …。|The painter had an influence on later artists.|have an influence to 后误用 to。
`,
  history_archaeology: `
preserve|把已有的文物、资料或风貌保留下来。|preserve v. → preservation n.。preserve a site 表保护遗址。|Water control helps preserve the old buildings.|preservation the old buildings，当作 help 后的动词。
identify|根据特征认出对象或确认身份。|identify v. → identification n. → identifiable adj.。|The marks help identify the owner.|help identification the owner 考查动词位置时误用名词。
origin|事物最早的源头。|origin n. → original adj./n. → originally adv. → originate v.。|The object was originally used to store grain.|It was original used 把形容词用于修饰过去分词。
restore|把受损对象修回原来的状态或恢复使用。|restore v. → restoration n.。restore … to … 表恢复至某状态。|Workers restored the gate to its former condition.|Workers retored the gate with its former condition，错拼且误用介词。
`,
  campus_growth: `
challenge|需要动脑或努力才应付得来的事，也可指提出质疑。|challenge n./v. → challenging adj.。rise to a challenge 表迎接挑战。|The first week was challenging.|The first week was challenged when describing difficulty of the week。
responsible|对一件事承担责任，也指做事可靠。|responsible adj. → responsibility n. → responsibly adv.。be responsible for …。|Students are responsible for keeping the room tidy.|are responsible of keeping 误用介词。
confident|相信自己做得到或相信某事会成功。|confident adj. → confidence n. → confidently adv.。have confidence in。|She spoke confidently at the club meeting.|She spoke confident 修饰说话的方式时词性错。
recommend|建议某种做法或向别人推荐事物。|recommend v. → recommendation n.。recommend doing；recommend that sb. (should) do。|I recommend joining the science club.|I recommend to join，此处主动提出建议时误选结构。
`,
  career_lifelong_learning: `
qualify|达到某项工作或活动的资格。|qualify v. → qualified adj. → qualification n.。qualify for …。|The course helps her qualify for the job.|qualify to the job，把 for 换成 to。
participate|作为其中一员参加活动。|participate v. → participation n. → participant n.。participate in …。|The intern participated in a workshop.|The intern participated a workshop，遗漏 in。
adapt|调整自己或物品，让它能适应新情况。|adapt v. → adaptation n. → adaptable adj.。adapt to … 表适应。|She adapted to the new schedule.|She adopted to the new schedule，把 adopt“采用”误作 adapt。
motivate|给人一个愿意行动的理由。|motivate v. → motivation n. → motivated adj.。motivate sb. to do。|The project motivated us to learn more.|motivated us learning more，误写成 make/keep 一类结构。
`,
  health_wellbeing: `
recover|身体或状态逐步恢复，也可指找回物品。|recover v. → recovery n.。recover from illness。|She recovered from the injury.|She recovered of the injury，介词应为 from。
strength|力量、能力或某个人的长处。|strong adj. → strength n. → strengthen v.。|Regular activity can strengthen the heart.|can strength the heart，在情态动词后误用名词。
regular|有规律、反复发生。|regular adj. → regularly adv. → irregular adj. 不规律的。|Take short breaks regularly.|Take breaks regular，用形容词修饰实义动词。
balance|使两种需要之间不偏向一边。|balance n./v. → balanced adj.。balance A with B。|Try to balance study with rest.|Try to balanced study with rest，在 to 后误用过去分词。
`,
  psychology_mindset: `
persevere|虽然困难，还坚持继续做。|persevere v. → perseverance n.。persevere in doing。|They persevered in solving the problem.|They persevered to solving the problem，固定介词用错。
resist|顶住压力、拒绝诱惑或抵抗变化。|resist v. → resistance n. → resistant adj.。resist doing 表忍住不做。|She resisted checking her phone again.|She resisted to check her phone again，搭配误用不定式。
encourage|通过支持让别人更敢去做。|encourage v. → encouragement n. → encouraging adj. 给人鼓舞的。|The feedback encouraged him to try again.|encouraged him try again，漏 to。
optimism|觉得事情存在进展、改善的可能性。|optimism n. → optimistic adj. → optimistically adv.。be optimistic about。|She remained optimistic about the result.|remained optimism about the result，系动词后用词性错误。
`,
  charity_community: `
volunteer|自愿付出时间帮忙的人，也可指自愿做。|volunteer n./v. → voluntary adj. → voluntarily adv.。volunteer to do。|He volunteered to deliver the meals.|He volunteered delivering the meals，训练搭配宜用不定式。
donate|把钱物等无偿给需要它的人或组织。|donate v. → donation n. → donor n.。donate sth. to …。|They donated books to the library.|They donated the library books 在此把 donate 误作可用双宾的 give。
assist|和别人一起做难事，为其提供帮助。|assist v. → assistance n. → assistant n.。assist sb. with sth.。|She assisted the team with registration.|She assisted the team of registration，介词用错。
generous|愿意给予比通常预期更多的帮助或资源。|generous adj. → generosity n. → generously adv.。|Their generosity kept the centre open.|Their generous kept the centre open，将形容词作主语。
`,
  family_emotion: `
communicate|让想法、信息或感受在双方之间传到和听懂。|communicate v. → communication n. → communicative adj.。communicate with sb.。|She communicates openly with her family.|She communicates to her family openly where reciprocal dialogue is meant，把双向沟通误作单向传达。
apologize|承认做错并表示歉意。|apologize v. → apology n. → apologetic adj.。apologize to sb. for sth.。|He apologized to his sister for shouting.|He apologized his sister for shouting，遗漏 to。
forgive|愿意放下对别人某次过错的怨恨。|forgive–forgave–forgiven → forgiveness n.。forgive sb. for sth.。|She forgave him for being late.|She forgived him，把不规则过去式写成规则形式。
`,
  social_media_literacy: `
access|能进入某处或查到某种资源。|access n./v. → accessible adj. → accessibility n.。have access to …。|Students have access to reliable sources.|Students can access to the database，将名词搭配的 to 硬加在动词 access 后。
inform|把事实、进展或决定告知别人。|inform v. → information n.（不可数）→ informed adj.。inform sb. of sth.。|We need more information before sharing it.|We need more informations，把不可数名词直接变复数。
privacy|个人不希望被公开的信息或生活空间。|private adj. → privacy n. → privately adv.。protect one's privacy。|The app should protect users' privacy.|protect users' private，所有格后所需的中心名词缺位。
`,
  rural_revitalization: `
cultivate|耕种土地，也可指逐步培养技能。|cultivate v. → cultivation n. → cultivated adj.。cultivate a crop 或 cultivate a skill。|Farmers cultivate crops on the hillsides.|Farmers cultivation crops，把名词当谓语。
produce|生产产品，也可作不可数名词表示农产品。|produce v./n. → product n. → production n. → productive adj.。|The market sells local produce.|local produces 作“当地农产品”时误用复数。
develop|让某事逐渐形成或进一步壮大。|develop v. → development n. → developed/ developing adj.。|A cooperative supports rural development.|rural develop 作 support 的宾语时词性错误。
`,
  sports_teamwork: `
compete|与对手争取同一个目标。|compete v. → competition n. → competitor n. → competitive adj.。compete against sb. for sth.。|The teams compete for a place in the final.|compete a place，漏掉表示争取目标的 for。
cooperate|为了共同的目标分工或一起行动。|cooperate v. → cooperation n. → cooperative adj.。cooperate with sb.。|Players must cooperate with their teammates.|Players must cooperate their teammates，漏掉 with。
achieve|通过行动完成目标、取得成果。|achieve v. → achievement n. → achievable adj.。achieve a goal。|Winning the final was a major achievement.|a major achieve，把动词放在形容词后的名词位。
`
};

const skillNodes = {
  c1_i3: ['inform', 'produce'], c1_i7: ['privacy'],
  c2_i1: ['forgive'], c2_i2: ['orbit', 'rise', 'survive'],
  c3_i3: ['create', 'innovate', 'sustain'], c4_i3: ['automate', 'confident', 'efficient', 'regular'],
  c7_i4: ['apologize', 'assist', 'cooperate', 'influence', 'participate', 'protect', 'recover', 'responsible'],
  c7_i5: ['access', 'adapt', 'communicate'],
  c11_i1: ['cultivate', 'emit', 'extinct', 'origin', 'pollute', 'strength', 'warm'],
  c11_i2: ['exhibit', 'volunteer'],
  c18_i2: ['determine', 'encourage', 'motivate'], c18_i3: ['recommend', 'resist']
};
const wordNodes = new Map(Object.entries(skillNodes)
  .flatMap(([node, words]) => words.map(word => [word, `senior_en_${node}`])));

export const englishCards = Object.entries(raw).flatMap(([topic, rows]) => {
  const [book, edition, directory, scanPage, page, unit] = units[topic];
  const category = EXPANDED_THEMATIC_ATLAS[topic].topicLabel;
  return rows.trim().split('\n').map(row => {
    const [title, plain_definition, formula_or_template, correct, trap] = row.split('|');
    return {
      kb_id: `art_kb_en_${title}`,
      subject_key: 'en',
      node_id: wordNodes.get(title) ?? 'senior_en_c35_i3',
      category,
      title,
      plain_definition,
      textbook_ref: `人教版高中英语（${edition}·${book}）${unit} P${page}（印刷页·话题回读）`,
      formula_or_template,
      trap_comparison: [{ correct, trap }],
      svg_diagram: '',
      source_url: `https://www.haoduoyun.cc/book/rjb/yingyu/${directory}/${scanPage}.shtml`
    };
  });
});
