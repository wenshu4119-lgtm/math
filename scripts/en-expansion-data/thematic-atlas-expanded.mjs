// 湖北新高考英语｜16 大高频主题辐射词汇图谱（人与自我 · 人与社会 · 人与自然全覆盖）

export const EXPANDED_THEMATIC_ATLAS = {
  ecology_transport: {
    topicKey: 'ecology_transport',
    topicLabel: '生态环保与绿色出行',
    contextDomain: '人与自然',
    summary: '覆盖低碳交通、微塑料污染治理、城市街道重塑与绿色消费等高频生态话题。',
    verbs: [
      { word: 'curb', phonetic: '/kɜːb/', meaning: 'v. 遏制，控制（污染/排放）', collocation: 'curb carbon emissions / curb traffic congestion' },
      { word: 'degrade', phonetic: '/dɪˈɡreɪd/', meaning: 'v. 降解；恶化，退化', collocation: 'degrade slowly in soil / environmental degradation' },
      { word: 'ban', phonetic: '/bæn/', meaning: 'v. 禁止；取缔（单用塑料/燃油）', collocation: 'ban single-use plastics / impose a ban on' },
      { word: 'recycle', phonetic: '/ˌriːˈsaɪkl/', meaning: 'v. 回收再利用，循环处理', collocation: 'recycle waste materials / promote recycling' }
    ],
    nouns: [
      { word: 'sustainability', phonetic: '/səˌsteɪnəˈbɪləti/', meaning: 'n. 可持续性（生态/发展核心词）', collocation: 'environmental sustainability / long-term sustainability' },
      { word: 'emission', phonetic: '/ɪˈmɪʃn/', meaning: 'n. 排放，排放物（常复数）', collocation: 'zero-emission transport / cut greenhouse emissions' },
      { word: 'habitat', phonetic: '/ˈhæbɪtæt/', meaning: 'n. 栖息地，生态环境', collocation: 'natural habitat / habitat destruction' },
      { word: 'infrastructure', phonetic: '/ˈɪnfrəstrʌktʃə(r)/', meaning: 'n. 基础设施（慢行道/充电网）', collocation: 'pedestrian infrastructure / green infrastructure' }
    ],
    attitudes: [
      { word: 'eco-friendly', phonetic: '/ˌiːkəʊ ˈfrendli/', meaning: 'adj. 环保的，生态友好的', collocation: 'eco-friendly alternatives / packaging' },
      { word: 'alarming', phonetic: '/əˈlɑːmɪŋ/', meaning: 'adj. 令人担忧的，惊人的', collocation: 'at an alarming rate / alarming trend' },
      { word: 'vital', phonetic: '/ˈvaɪtl/', meaning: 'adj. 至关重要的，生死攸关的', collocation: 'play a vital role in protecting...' }
    ],
    writingPhrases: [
      { phrase: 'take immediate measures to curb pollution', meaning: '立即采取措施遏制污染', usage: '环保建议信/倡议书核心举措句' },
      { phrase: 'raise public awareness of green living', meaning: '提高公众绿色生活意识', usage: '应用文呼吁行动高频句块' },
      { phrase: 'strike a balance between convenience and ecology', meaning: '在便利与生态之间取得平衡', usage: '议论文/演讲稿升华主旨句' },
      { phrase: 'leave a cleaner planet for future generations', meaning: '为后代留下更洁净的地球', usage: '绿色生活主题结尾升华' }
    ]
  },

  wildlife_biodiversity: {
    topicKey: 'wildlife_biodiversity',
    topicLabel: '野生动物保护与生物多样性',
    contextDomain: '人与自然',
    summary: '覆盖濒危物种救助、生态廊道建设、人与自然共生及栖息地修复等高考真题高频语境。',
    verbs: [
      { word: 'endanger', phonetic: '/ɪnˈdeɪndʒə(r)/', meaning: 'v. 危及，使面临灭绝风险', collocation: 'endangered species / endanger marine life' },
      { word: 'restore', phonetic: '/rɪˈstɔː(r)/', meaning: 'v. 恢复，修复（湿地/生态链）', collocation: 'restore wetland ecosystems / restore balance' },
      { word: 'migrate', phonetic: '/maɪˈɡreɪt/', meaning: 'v. 迁徙，季节性移栖', collocation: 'seasonal migration / migration route' },
      { word: 'coexist', phonetic: '/ˌkəʊɪɡˈzɪst/', meaning: 'v. 共存，和谐共处', collocation: 'coexist peacefully with wildlife' }
    ],
    nouns: [
      { word: 'biodiversity', phonetic: '/ˌbaɪəʊdaɪˈvɜːsəti/', meaning: 'n. 生物多样性', collocation: 'protect biodiversity / loss of biodiversity' },
      { word: 'reserve', phonetic: '/rɪˈzɜːv/', meaning: 'n. 自然保护区；v. 保留，预订', collocation: 'nature reserve / wildlife reserve' },
      { word: 'ecosystem', phonetic: '/ˈiːkəʊsɪstəm/', meaning: 'n. 生态系统', collocation: 'fragile ecosystem / marine ecosystem' },
      { word: 'extinction', phonetic: '/ɪkˈstɪŋkʃn/', meaning: 'n. 灭绝，消亡', collocation: 'on the brink of extinction / prevent extinction' }
    ],
    attitudes: [
      { word: 'fragile', phonetic: '/ˈfrædʒaɪl/', meaning: 'adj. 脆弱的，易受破坏的', collocation: 'a fragile ecological chain' },
      { word: 'urgent', phonetic: '/ˈɜːdʒənt/', meaning: 'adj. 紧迫的，急需关注的', collocation: 'an urgent call for conservation' },
      { word: 'harmonious', phonetic: '/hɑːˈməʊniəs/', meaning: 'adj. 和谐共生的', collocation: 'build a harmonious relationship with nature' }
    ],
    writingPhrases: [
      { phrase: 'live in harmony with nature', meaning: '与自然和谐共生', usage: '生态保护主题点睛核心表达' },
      { phrase: 'rescue rare creatures from the edge of extinction', meaning: '将珍稀物种从灭绝边缘挽救回来', usage: '环保新闻报道/演讲高分句' },
      { phrase: 'set up ecological corridors for safe migration', meaning: '设立生态廊道保障安全迁徙', usage: '野生动物保护政策说明表达' }
    ]
  },

  climate_ocean: {
    topicKey: 'climate_ocean',
    topicLabel: '气候变化与海洋科普',
    contextDomain: '人与自然',
    summary: '覆盖极端天气预警、极地冰川监测、珊瑚礁白化与蓝色海洋经济等说明文常见题材。',
    verbs: [
      { word: 'melt', phonetic: '/melt/', meaning: 'v. 融化，消融（冰川/雪线）', collocation: 'melting glaciers / melt at a steady pace' },
      { word: 'absorb', phonetic: '/əbˈzɔːb/', meaning: 'v. 吸收（热量/二氧化碳）', collocation: 'absorb excess heat / absorb carbon' },
      { word: 'monitor', phonetic: '/ˈmɒnɪtə(r)/', meaning: 'v. 监测，持续跟踪；n. 监测仪', collocation: 'monitor ocean temperatures / satellite monitoring' },
      { word: 'adapt', phonetic: '/əˈdæpt/', meaning: 'v. 适应（环境变化）；改编', collocation: 'adapt to warming waters / climate adaptation' }
    ],
    nouns: [
      { word: 'phenomenon', phonetic: '/fəˈnɒmɪnən/', meaning: 'n. 现象（复数 phenomena）', collocation: 'extreme weather phenomenon' },
      { word: 'glacier', phonetic: '/ˈɡlæsiə(r)/', meaning: 'n. 冰川，冰河', collocation: 'retreating glaciers / polar glacier' },
      { word: 'current', phonetic: '/ˈkʌrənt/', meaning: 'n. 洋流，水流；adj. 当前的', collocation: 'deep ocean currents / current climate trend' },
      { word: 'drought', phonetic: '/draʊt/', meaning: 'n. 干旱，长期缺水', collocation: 'severe drought / drought-resistant crops' }
    ],
    attitudes: [
      { word: 'unprecedented', phonetic: '/ʌnˈpresɪdentɪd/', meaning: 'adj. 前所未有的，史无前例的', collocation: 'unprecedented temperature rise' },
      { word: 'reversible', phonetic: '/rɪˈvɜːsəbl/', meaning: 'adj. 可逆转的，尚可挽回的', collocation: 'reversible damage / irreversible loss' },
      { word: 'scientifically', phonetic: '/ˌsaɪənˈtɪfɪkli/', meaning: 'adv. 科学地，严谨实证地', collocation: 'scientifically proven data' }
    ],
    writingPhrases: [
      { phrase: 'slow down the pace of global warming', meaning: '减缓全球变暖步伐', usage: '气候倡议与科普说明核心短语' },
      { phrase: 'rely on ocean ecosystems for climate stability', meaning: '依靠海洋生态系统维持气候稳定', usage: '说明文因果剖析句块' },
      { phrase: 'turn scientific warnings into concrete action', meaning: '将科学预警转化为切实行动', usage: '环保演讲稿号召段落结尾句' }
    ]
  },

  tech_innovation: {
    topicKey: 'tech_innovation',
    topicLabel: '科技创新与数字媒介',
    contextDomain: '人与社会',
    summary: '覆盖人工智能与人类协同、数字影像艺术、智能辅助工具与算法伦理思辨等热点场景。',
    verbs: [
      { word: 'accelerate', phonetic: '/əkˈseləreɪt/', meaning: 'v. 加速，促进技术演进', collocation: 'accelerate innovation / accelerate at a fast pace' },
      { word: 'integrate', phonetic: '/ˈɪntɪɡreɪt/', meaning: 'v. 融合，整合（传统与科技）', collocation: 'integrate AI with art / integrate theory into practice' },
      { word: 'simulate', phonetic: '/ˈsɪmjuleɪt/', meaning: 'v. 模拟，仿真推演', collocation: 'simulate real-world tasks / computer simulation' },
      { word: 'dominate', phonetic: '/ˈdɒmɪneɪt/', meaning: 'v. 主导，支配（注意力/市场）', collocation: 'dominate daily life / screen-dominated habits' }
    ],
    nouns: [
      { word: 'breakthrough', phonetic: '/ˈbreɪkθruː/', meaning: 'n. 重大突破，关键进展', collocation: 'make a major breakthrough in...' },
      { word: 'algorithm', phonetic: '/ˈælɡərɪðəm/', meaning: 'n. 算法，智能推荐规则', collocation: 'recommendation algorithm / algorithmic bias' },
      { word: 'efficiency', phonetic: '/ɪˈfɪʃnsi/', meaning: 'n. 效率，效能', collocation: 'boost learning efficiency / energy efficiency' },
      { word: 'privacy', phonetic: '/ˈprɪvəsi/', meaning: 'n. 隐私，信息安全', collocation: 'protect personal privacy / privacy concern' }
    ],
    attitudes: [
      { word: 'innovative', phonetic: '/ˈɪnəveɪtɪv/', meaning: 'adj. 创新的，革新的', collocation: 'an innovative approach / innovative design' },
      { word: 'cautious', phonetic: '/ˈkɔːʃəs/', meaning: 'adj. 谨慎的，审慎评估风险的', collocation: 'remain cautious about AI / cautious optimism' },
      { word: 'indispensable', phonetic: '/ˌɪndɪˈspensəbl/', meaning: 'adj. 不可或缺的', collocation: 'an indispensable tool in modern research' }
    ],
    writingPhrases: [
      { phrase: 'bridge the gap between tradition and modernity', meaning: '架起传统与现代之间的桥梁', usage: '科技+文化类主题写作亮点表达' },
      { phrase: 'make technology serve humanity responsibly', meaning: '让科技负责任地服务人类', usage: '科技思辨类议论收尾句' },
      { phrase: 'unlock unprecedented possibilities for learning', meaning: '为学习开启前所未有的可能', usage: '智慧校园/科技突破评价句块' }
    ]
  },

  space_science: {
    topicKey: 'space_science',
    topicLabel: '航天探索与基础科研',
    contextDomain: '人与自然',
    summary: '覆盖深空探测、太空站科学实验、天文学观测与科学家精神等科普长文语境。',
    verbs: [
      { word: 'launch', phonetic: '/lɔːntʃ/', meaning: 'v. 发射（航天器）；发起项目', collocation: 'launch a probe / launch an expedition' },
      { word: 'orbit', phonetic: '/ˈɔːbɪt/', meaning: 'v. 环绕轨道运行；n. 轨道', collocation: 'orbit Earth / enter stable orbit' },
      { word: 'detect', phonetic: '/dɪˈtekt/', meaning: 'v. 探测，捕捉（信号/微粒）', collocation: 'detect faint signals / early detection' },
      { word: 'verify', phonetic: '/ˈverɪfaɪ/', meaning: 'v. 验证，证实（假说/实验）', collocation: 'verify scientific assumptions' }
    ],
    nouns: [
      { word: 'astronomy', phonetic: '/əˈstrɒnəmi/', meaning: 'n. 天文学', collocation: 'modern astronomy / radio telescope' },
      { word: 'gravity', phonetic: '/ˈɡrævəti/', meaning: 'n. 重力，引力；严重性', collocation: 'zero gravity / microgravity lab' },
      { word: 'sample', phonetic: '/ˈsɑːmpl/', meaning: 'n. 样本，标本；v. 采样', collocation: 'lunar soil samples / sample analysis' },
      { word: 'mission', phonetic: '/ˈmɪʃn/', meaning: 'n. 太空任务，使命', collocation: 'manned space mission / accomplish a mission' }
    ],
    attitudes: [
      { word: 'accurate', phonetic: '/ˈækjərət/', meaning: 'adj. 精确的，准确的', collocation: 'accurate measurements / accurate forecast' },
      { word: 'pioneering', phonetic: '/ˌpaɪəˈnɪərɪŋ/', meaning: 'adj. 开拓性的，先锋的', collocation: 'pioneering space research' },
      { word: 'relentlessly', phonetic: '/rɪˈlentləsli/', meaning: 'adv. 不懈地，坚持不懈地', collocation: 'work relentlessly to solve problems' }
    ],
    writingPhrases: [
      { phrase: 'push back the boundaries of human knowledge', meaning: '拓展人类认知的边界', usage: '科学家精神/探索主题亮点升华' },
      { phrase: 'lay a solid foundation for deep-space exploration', meaning: '为深空探测奠定坚实基础', usage: '科技新闻报道评价句块' },
      { phrase: 'turn bold curiosity into scientific reality', meaning: '将大胆好奇心化作科学现实', usage: '航空航天主题结尾升华句' }
    ]
  },

  culture_art: {
    topicKey: 'culture_art',
    topicLabel: '文化艺术与人文传承',
    contextDomain: '人与社会',
    summary: '覆盖围棋哲学、博物馆特展、非遗手作与东西方艺术审美对话等人文语篇。',
    verbs: [
      { word: 'preserve', phonetic: '/prɪˈzɜːv/', meaning: 'v. 保护，保存（文化遗产/技艺）', collocation: 'preserve cultural heritage / well-preserved' },
      { word: 'convey', phonetic: '/kənˈveɪ/', meaning: 'v. 传达，传递（思想/审美/情感）', collocation: 'convey Eastern philosophy / convey subtle emotions' },
      { word: 'exhibit', phonetic: '/ɪɡˈzɪbɪt/', meaning: 'v. 展出，表现；n. 展品', collocation: 'exhibit local artworks / on exhibition' },
      { word: 'blend', phonetic: '/blend/', meaning: 'v. 融合，交融（风格/文化）', collocation: 'blend classic craft with modern vision' }
    ],
    nouns: [
      { word: 'heritage', phonetic: '/ˈherɪtɪdʒ/', meaning: 'n. 遗产，历史传统', collocation: 'intangible cultural heritage / rich heritage' },
      { word: 'craftsmanship', phonetic: '/ˈkrɑːftsmənʃɪp/', meaning: 'n. 匠心手艺，精湛工艺', collocation: 'exquisite craftsmanship / spirit of craftsmanship' },
      { word: 'aesthetic', phonetic: '/iːsˈθetɪk/', meaning: 'n. 审美理念；adj. 美学的', collocation: 'aesthetic appreciation / visual aesthetics' },
      { word: 'inspiration', phonetic: '/ˌɪnspəˈreɪʃn/', meaning: 'n. 灵感，启迪', collocation: 'draw inspiration from nature / source of inspiration' }
    ],
    attitudes: [
      { word: 'profound', phonetic: '/prəˈfaʊnd/', meaning: 'adj. 深远的，博大精深的', collocation: 'profound philosophy / have a profound impact on' },
      { word: 'timeless', phonetic: '/ˈtaɪmləs/', meaning: 'adj. 永恒的，经久不衰的', collocation: 'timeless charm / timeless masterpiece' },
      { word: 'visually', phonetic: '/ˈvɪʒuəli/', meaning: 'adv. 在视觉上，形象地', collocation: 'visually appealing / visually stunning' }
    ],
    writingPhrases: [
      { phrase: 'breathe new life into traditional art', meaning: '为传统艺术注入新的生机', usage: '文化展览/非遗报道高分短语' },
      { phrase: 'promote cross-cultural understanding', meaning: '促进跨文化理解与交流', usage: '国际文化交流书面表达通用句' },
      { phrase: 'reflect the wisdom of ancient artisans', meaning: '折射出古代匠人的智慧', usage: '传统文化说明文/语法填空搭配' }
    ]
  },

  history_archaeology: {
    topicKey: 'history_archaeology',
    topicLabel: '历史考古与文明互鉴',
    contextDomain: '人与社会',
    summary: '覆盖丝路遗址发掘、古籍数字化修复、农耕文明考证与历史文物对话等高考高频场景。',
    verbs: [
      { word: 'uncover', phonetic: '/ʌnˈkʌvə(r)/', meaning: 'v. 发掘，揭开（遗址/历史真相）', collocation: 'uncover ancient relics / uncover clues' },
      { word: 'date', phonetic: '/deɪt/', meaning: 'v. 追溯至……年代（date back to）', collocation: 'date back to the Han Dynasty' },
      { word: 'reconstruct', phonetic: '/ˌriːkənˈstrʌkt/', meaning: 'v. 重建，复原（古貌/遗址）', collocation: 'reconstruct historical scenes digitally' },
      { word: 'document', phonetic: '/ˈdɒkjument/', meaning: 'v. 详实记录；n. 文献档案', collocation: 'document trade routes / historical documents' }
    ],
    nouns: [
      { word: 'artifact', phonetic: '/ˈɑːtɪfækt/', meaning: 'n. 手工艺品，历史文物', collocation: 'bronze artifacts / fragile artifacts' },
      { word: 'civilization', phonetic: '/ˌsɪvəlaɪˈzeɪʃn/', meaning: 'n. 人类文明', collocation: 'ancient civilization / Silk Road civilization' },
      { word: 'excavation', phonetic: '/ˌekskəˈveɪʃn/', meaning: 'n. 考古发掘', collocation: 'archaeological excavation site' },
      { word: 'chronicle', phonetic: '/ˈkrɒnɪkl/', meaning: 'n. 编年史，史料记录', collocation: 'local chronicles / living chronicle' }
    ],
    attitudes: [
      { word: 'authentic', phonetic: '/ɔːˈθentɪk/', meaning: 'adj. 真实的，原汁原味的', collocation: 'authentic historical records' },
      { word: 'intact', phonetic: '/ɪnˈtækt/', meaning: 'adj. 完好无损的，保持完整的', collocation: 'remain remarkably intact for centuries' },
      { word: 'gradually', phonetic: '/ˈɡrædʒuəli/', meaning: 'adv. 逐渐地，历时久远地', collocation: 'gradually piece together the past' }
    ],
    writingPhrases: [
      { phrase: 'bear witness to centuries of cultural exchange', meaning: '见证数个世纪以来的文明交流', usage: '遗址博物类写作升华句' },
      { phrase: 'safeguard relics for future scholarship', meaning: '为后世研究守护历史文物', usage: '文化遗产倡议核心动宾短语' },
      { phrase: 'unlock secrets buried beneath the earth', meaning: '揭开深埋地下的历史奥秘', usage: '考古类阅读与续写渲染表达' }
    ]
  },

  campus_growth: {
    topicKey: 'campus_growth',
    topicLabel: '校园生活与成长蜕变',
    contextDomain: '人与自我',
    summary: '覆盖校园活动、阅读写作习惯、自律学习方法与青春挑战突破等贴近高中生生活的场景。',
    verbs: [
      { word: 'inspire', phonetic: '/ɪnˈspaɪə(r)/', meaning: 'v. 激发，鼓舞，启发创作灵感', collocation: 'inspire students to explore / be inspired by' },
      { word: 'cultivate', phonetic: '/ˈkʌltɪveɪt/', meaning: 'v. 培养（习惯/兴趣/品质）', collocation: 'cultivate critical thinking / a reading habit' },
      { word: 'overcome', phonetic: '/ˌəʊvəˈkʌm/', meaning: 'v. 克服（困难/恐惧/短板）', collocation: 'overcome self-doubt / overcome obstacles' },
      { word: 'engage', phonetic: '/ɪnˈɡeɪdʒ/', meaning: 'v. 参与，全身心投入；吸引', collocation: 'engage in classroom debate / engage young readers' }
    ],
    nouns: [
      { word: 'motivation', phonetic: '/ˌməʊtɪˈveɪʃn/', meaning: 'n. 动力，积极性', collocation: 'intrinsic motivation / lack of motivation' },
      { word: 'discipline', phonetic: '/ˈdɪsəplɪn/', meaning: 'n. 自律；纪律；学科', collocation: 'self-discipline / academic discipline' },
      { word: 'perspective', phonetic: '/pəˈspektɪv/', meaning: 'n. 视角，看待问题的观点', collocation: 'from a fresh perspective / broaden one’s perspective' },
      { word: 'feedback', phonetic: '/ˈfiːdbæk/', meaning: 'n. 反馈意见，评价', collocation: 'constructive feedback / peer feedback' }
    ],
    attitudes: [
      { word: 'insightful', phonetic: '/ˈɪnsaɪtfl/', meaning: 'adj. 有深刻见解的，富有洞察力的', collocation: 'insightful remarks / an insightful teacher' },
      { word: 'enthusiastic', phonetic: '/ɪnˌθjuːziˈæstɪk/', meaning: 'adj. 热情洋溢的，积极的', collocation: 'be enthusiastic about / enthusiastic response' },
      { word: 'rewarding', phonetic: '/rɪˈwɔːdɪŋ/', meaning: 'adj. 值得的，令人充实收获的', collocation: 'a rewarding learning experience' }
    ],
    writingPhrases: [
      { phrase: 'spark students’ curiosity and passion', meaning: '激发学生的好奇心与热情', usage: '校园活动/栏目推荐原因段核心句' },
      { phrase: 'step out of one’s comfort zone', meaning: '走出舒适区尝试挑战', usage: '记叙文/读后续写成长转折句' },
      { phrase: 'strike a healthy balance between study and leisure', meaning: '在学习与休闲间取得健康平衡', usage: '校园规范演讲稿核心建议' },
      { phrase: 'lay a solid foundation for future growth', meaning: '为未来成长打下坚实基础', usage: '校园成长主题收尾亮点句' }
    ]
  },

  career_lifelong_learning: {
    topicKey: 'career_lifelong_learning',
    topicLabel: '职业规划与终身学习',
    contextDomain: '人与自我',
    summary: '覆盖跨学科能力培养、手工工匠体验、青年职业探索与适应时代变革的实用文本。',
    verbs: [
      { word: 'equip', phonetic: '/ɪˈkwɪp/', meaning: 'v. 装备，赋予（技能/素养）', collocation: 'equip young people with practical skills' },
      { word: 'pursue', phonetic: '/pəˈsjuː/', meaning: 'v. 追求，致力于（事业/理想）', collocation: 'pursue a fulfilling career / pursue further study' },
      { word: 'specialize', phonetic: '/ˈspeʃəlaɪz/', meaning: 'v. 专攻，专门从事', collocation: 'specialize in environmental design' },
      { word: 'collaborate', phonetic: '/kəˈlæbəreɪt/', meaning: 'v. 协作，跨团队合作', collocation: 'collaborate closely with mentors' }
    ],
    nouns: [
      { word: 'competence', phonetic: '/ˈkɒmpɪtəns/', meaning: 'n. 核心胜任力，专业能力', collocation: 'core competence / digital competence' },
      { word: 'internship', phonetic: '/ˈɪntɜːnʃɪp/', meaning: 'n. 实习，岗位实践', collocation: 'summer internship program' },
      { word: 'craft', phonetic: '/krɑːft/', meaning: 'n. 技艺，手艺；v. 精心制作', collocation: 'hone one’s craft / craft a career path' },
      { word: 'horizon', phonetic: '/həˈraɪzn/', meaning: 'n. 眼界，认知视野', collocation: 'broaden one’s horizons' }
    ],
    attitudes: [
      { word: 'versatile', phonetic: '/ˈvɜːsətaɪl/', meaning: 'adj. 多才多艺的，适应力强的', collocation: 'a versatile problem-solver' },
      { word: 'ambitious', phonetic: '/æmˈbɪʃəs/', meaning: 'adj. 有抱负的，宏大的', collocation: 'ambitious yet realistic goals' },
      { word: 'consistently', phonetic: '/kənˈsɪstəntli/', meaning: 'adv. 始终如一地，持续稳定地', collocation: 'update skills consistently' }
    ],
    writingPhrases: [
      { phrase: 'bridge theory with hands-on practice', meaning: '把理论与动手实践结合起来', usage: '职业体验/研学报告亮点表达' },
      { phrase: 'cultivate lifelong curiosity in a fast-changing world', meaning: '在瞬息万变的世界中保持终身好奇', usage: '演讲稿收尾高分金句' },
      { phrase: 'turn personal strengths into meaningful contributions', meaning: '将个人专长转化为有价值的贡献', usage: '生涯规划主题升华表达' }
    ]
  },

  health_wellbeing: {
    topicKey: 'health_wellbeing',
    topicLabel: '身心健康与平衡生活',
    contextDomain: '人与自我',
    summary: '覆盖规律作息、营养膳食、睡眠科学与适度运动减压等健康生活主题。',
    verbs: [
      { word: 'relieve', phonetic: '/rɪˈliːv/', meaning: 'v. 缓解（压力/焦虑/疲劳）', collocation: 'relieve stress / relieve anxiety' },
      { word: 'maintain', phonetic: '/meɪnˈteɪn/', meaning: 'v. 保持（健康作息/心态）', collocation: 'maintain a balanced routine / mental well-being' },
      { word: 'moderate', phonetic: '/ˈmɒdəreɪt/', meaning: 'v. 节制，适度调节；adj. 适度的', collocation: 'moderate exercise / in moderation' },
      { word: 'recover', phonetic: '/rɪˈkʌvə(r)/', meaning: 'v. 恢复精力，康复', collocation: 'recover from exhaustion / full recovery' }
    ],
    nouns: [
      { word: 'well-being', phonetic: '/ˈwel biːɪŋ/', meaning: 'n. 身心健康，幸福感', collocation: 'physical and mental well-being' },
      { word: 'routine', phonetic: '/ruːˈtiːn/', meaning: 'n. 日常作息，常规习惯', collocation: 'daily fitness routine / stick to a routine' },
      { word: 'vitality', phonetic: '/vaɪˈtæləti/', meaning: 'n. 活力，生命力', collocation: 'restore vitality / full of vitality' },
      { word: 'nutrition', phonetic: '/njuˈtrɪʃn/', meaning: 'n. 营养，膳食均衡', collocation: 'balanced nutrition / nutritional value' }
    ],
    attitudes: [
      { word: 'wholesome', phonetic: '/ˈhəʊlsəm/', meaning: 'adj. 有益健康的，积极向上的', collocation: 'wholesome lifestyle / habits' },
      { word: 'mindful', phonetic: '/ˈmaɪndfl/', meaning: 'adj. 留心的，有意识调节的', collocation: 'be mindful of screen time / mindful breathing' },
      { word: 'steadily', phonetic: '/ˈstedəli/', meaning: 'adv. 稳步地，持续地', collocation: 'improve steadily over time' }
    ],
    writingPhrases: [
      { phrase: 'cultivate a balanced and healthy lifestyle', meaning: '养成均衡健康的生活方式', usage: '健康生活倡议核心表达' },
      { phrase: 'keep negative stress at bay', meaning: '远离并控制负面压力', usage: '心理减压类写作亮眼短语' },
      { phrase: 'refresh both body and mind', meaning: '使身心焕然一新', usage: '运动/户外类结尾常用句块' }
    ]
  },

  psychology_mindset: {
    topicKey: 'psychology_mindset',
    topicLabel: '情绪认知与积极心态',
    contextDomain: '人与自我',
    summary: '覆盖拖延心理、失败重塑、正念专注与自信建立等心理学实验与科普议论文。',
    verbs: [
      { word: 'perceive', phonetic: '/pəˈsiːv/', meaning: 'v. 感知，看待，理解', collocation: 'perceive setbacks as stepping stones' },
      { word: 'regulate', phonetic: '/ˈreɡjuleɪt/', meaning: 'v. 调节，自我调控（情绪）', collocation: 'regulate emotions effectively' },
      { word: 'reflect', phonetic: '/rɪˈflekt/', meaning: 'v. 反思，深刻省察；反映', collocation: 'reflect on personal setbacks' },
      { word: 'boost', phonetic: '/buːst/', meaning: 'v. 提升，增强（自信/专注力）', collocation: 'boost self-confidence / boost morale' }
    ],
    nouns: [
      { word: 'resilience', phonetic: '/rɪˈzɪliəns/', meaning: 'n. 心理韧性，抗压恢复力', collocation: 'build emotional resilience' },
      { word: 'mindset', phonetic: '/ˈmaɪndset/', meaning: 'n. 思维模式，心态', collocation: 'growth mindset / positive mindset' },
      { word: 'anxiety', phonetic: '/æŋˈzaɪəti/', meaning: 'n. 焦虑，担忧情绪', collocation: 'ease exam anxiety / ease social anxiety' },
      { word: 'habit', phonetic: '/ˈhæbɪt/', meaning: 'n. 习惯，心理定势', collocation: 'break the habit of procrastinating' }
    ],
    attitudes: [
      { word: 'optimistic', phonetic: '/ˌɒptɪˈmɪstɪk/', meaning: 'adj. 乐观向上的', collocation: 'remain optimistic amid difficulties' },
      { word: 'objective', phonetic: '/əbˈdʒektɪv/', meaning: 'adj. 客观理性的', collocation: 'take an objective view of failure' },
      { word: 'calmly', phonetic: '/ˈkɑːmli/', meaning: 'adv. 冷静从容地', collocation: 'respond calmly to unexpected changes' }
    ],
    writingPhrases: [
      { phrase: 'turn setbacks into stepping stones for growth', meaning: '把挫折化作通往成长的垫脚石', usage: '抗挫鼓励/七选五高频核心句' },
      { phrase: 'adopt a growth mindset toward challenges', meaning: '以成长型思维面对挑战', usage: '心理类说明文主旨表达' },
      { phrase: 'pause, breathe, and regain inner clarity', meaning: '停顿、深呼吸并重拾内心清醒', usage: '读后续写/心理调节动作描写' }
    ]
  },

  charity_community: {
    topicKey: 'charity_community',
    topicLabel: '社区温情与志愿公益',
    contextDomain: '人与社会',
    summary: '覆盖平凡服务者、社区互助书屋、邻里共享减废与青年公益行动等高考记叙文完形常考题。',
    verbs: [
      { word: 'uplift', phonetic: '/ˌʌpˈlɪft/', meaning: 'v. 振奋精神，鼓舞人心', collocation: 'uplift someone’s spirits / uplifting words' },
      { word: 'extend', phonetic: '/ɪkˈstend/', meaning: 'v. 伸出（援手），传递（善意）', collocation: 'extend a helping hand / extend warmth to neighbors' },
      { word: 'cherish', phonetic: '/ˈtʃerɪʃ/', meaning: 'v. 珍视，怀抱（善意/回忆）', collocation: 'cherish small moments of kindness' },
      { word: 'contribute', phonetic: '/kənˈtrɪbjuːt/', meaning: 'v. 贡献，助力（社区和谐）', collocation: 'contribute to a warmer neighborhood' }
    ],
    nouns: [
      { word: 'kindness', phonetic: '/ˈkaɪndnəs/', meaning: 'n. 善意，体贴之举', collocation: 'random acts of kindness / repay one’s kindness' },
      { word: 'dedication', phonetic: '/ˌdedɪˈkeɪʃn/', meaning: 'n. 奉献精神，敬业坚守', collocation: 'selfless dedication / dedication to service' },
      { word: 'community', phonetic: '/kəˈmjuːnəti/', meaning: 'n. 社区，共同体', collocation: 'a close-knit community / community spirit' },
      { word: 'gratitude', phonetic: '/ˈɡrætɪtjuːd/', meaning: 'n. 感激，感恩之心', collocation: 'express heartfelt gratitude to...' }
    ],
    attitudes: [
      { word: 'heartwarming', phonetic: '/ˈhɑːtwɔːmɪŋ/', meaning: 'adj. 暖心的，令人感动的', collocation: 'a heartwarming exchange / gesture' },
      { word: 'devoted', phonetic: '/dɪˈvəʊtɪd/', meaning: 'adj. 忠实投入的，全心奉献的', collocation: 'be devoted to serving students' },
      { word: 'sincerely', phonetic: '/sɪnˈsɪəli/', meaning: 'adv. 真诚地，衷心地', collocation: 'sincerely appreciate / offer sincere smiles' }
    ],
    writingPhrases: [
      { phrase: 'pass on warmth through everyday acts', meaning: '通过日常点滴善举传递温暖', usage: '人物特写/公益主题续写点睛句' },
      { phrase: 'turn strangers into caring neighbors', meaning: '让陌生人成为彼此关照的邻里', usage: '完形/应用文社区主题高分表达' },
      { phrase: 'make a lasting difference to those around us', meaning: '给身边的人带来深远正向改变', usage: '无名英雄主题收尾升华' }
    ]
  },

  family_emotion: {
    topicKey: 'family_emotion',
    topicLabel: '家庭亲情与沟通和解',
    contextDomain: '人与社会',
    summary: '覆盖代际理解、手足和解、家庭日常细节治愈等读后续写必考温情主题。',
    verbs: [
      { word: 'reconcile', phonetic: '/ˈrekənsaɪl/', meaning: 'v. 和解，冰释前嫌', collocation: 'reconcile with family / reach reconciliation' },
      { word: 'apologize', phonetic: '/əˈpɒlədʒaɪz/', meaning: 'v. 道歉，认错', collocation: 'apologize sincerely for pride / make an apology' },
      { word: 'embrace', phonetic: '/ɪmˈbreɪs/', meaning: 'v. 拥抱；欣然接受', collocation: 'embrace one another tightly / embrace differences' },
      { word: 'mend', phonetic: '/mend/', meaning: 'v. 修补（破裂的关系/误解）', collocation: 'mend a broken bond / mend fences' }
    ],
    nouns: [
      { word: 'affection', phonetic: '/əˈfekʃn/', meaning: 'n. 深情，关爱，喜爱', collocation: 'show deep affection for family' },
      { word: 'misunderstanding', phonetic: '/ˌmɪsʌndəˈstændɪŋ/', meaning: 'n. 误解，隔阂', collocation: 'clear up a misunderstanding' },
      { word: 'compassion', phonetic: '/kəmˈpæʃn/', meaning: 'n. 同情心，怜悯与包容', collocation: 'treat loved ones with compassion' },
      { word: 'relief', phonetic: '/rɪˈliːf/', meaning: 'n. 宽慰，释然，如释重负', collocation: 'sigh with relief / to one’s great relief' }
    ],
    attitudes: [
      { word: 'remorseful', phonetic: '/rɪˈmɔːsfl/', meaning: 'adj. 懊悔的，内疚的', collocation: 'feel deeply remorseful for being stubborn' },
      { word: 'tender', phonetic: '/ˈtendə(r)/', meaning: 'adj. 温柔的，体贴的', collocation: 'in a tender voice / tender smile' },
      { word: 'quietly', phonetic: '/ˈkwaɪətli/', meaning: 'adv. 轻声地，平静温柔地', collocation: 'speak quietly with tears in his eyes' }
    ],
    writingPhrases: [
      { phrase: 'swallow one’s pride and reach out first', meaning: '放下骄傲率先伸出和解之手', usage: '读后续写矛盾化解经典动作描写' },
      { phrase: 'melt away months of silent tension', meaning: '消融数月积累的沉默隔阂', usage: '亲情和解神态气氛描写金句' },
      { phrase: 'put oneself in another’s shoes', meaning: '设身处地替对方着想', usage: '亲情与共情主旨点题句' }
    ]
  },

  social_media_literacy: {
    topicKey: 'social_media_literacy',
    topicLabel: '媒介素养与数字断舍离',
    contextDomain: '人与社会',
    summary: '覆盖信息茧房辨析、青少年深度阅读回归、现实社交温度与数字自律等高考D篇常考思辨话题。',
    verbs: [
      { word: 'filter', phonetic: '/ˈfɪltə(r)/', meaning: 'v. 过滤，筛选真伪信息', collocation: 'filter reliable sources / information filter' },
      { word: 'distract', phonetic: '/dɪˈstrækt/', meaning: 'v. 分散（注意力），分神', collocation: 'distract teens from deep reading' },
      { word: 'verify', phonetic: '/ˈverɪfaɪ/', meaning: 'v. 核实信息来源', collocation: 'verify facts before sharing' },
      { word: 'disconnect', phonetic: '/ˌdɪskəˈnekt/', meaning: 'v. 暂时离线，摆脱屏幕依赖', collocation: 'disconnect from social feeds' }
    ],
    nouns: [
      { word: 'attention', phonetic: '/əˈtenʃn/', meaning: 'n. 注意力，专注跨度', collocation: 'shorten attention span / undivided attention' },
      { word: 'literacy', phonetic: '/ˈlɪtərəsi/', meaning: 'n. 媒介素养，读写理解力', collocation: 'media literacy / digital literacy' },
      { word: 'interaction', phonetic: '/ˌɪntərˈækʃn/', meaning: 'n. 真实互动，面对面交流', collocation: 'face-to-face interaction' },
      { word: 'bias', phonetic: '/ˈbaɪəs/', meaning: 'n. 偏见，信息倾向性', collocation: 'confirmation bias / balanced view' }
    ],
    attitudes: [
      { word: 'skeptical', phonetic: '/ˈskeptɪkl/', meaning: 'adj. 持审慎怀疑态度的', collocation: 'remain skeptical of viral claims' },
      { word: 'thoughtful', phonetic: '/ˈθɔːtfl/', meaning: 'adj. 审慎思考的，体贴周到的', collocation: 'thoughtful digital citizens' },
      { word: 'deliberately', phonetic: '/dɪˈlɪbərətli/', meaning: 'adv. 有意识地，刻意地', collocation: 'set aside phone-free hours deliberately' }
    ],
    writingPhrases: [
      { phrase: 'reclaim deep focus in an age of distraction', meaning: '在分心时代夺回深度专注力', usage: '数字媒介议论文核心论点句' },
      { phrase: 'question before clicking share', meaning: '点击转发前先核实思考', usage: '媒介素养倡议书金句' },
      { phrase: 'value genuine presence over virtual likes', meaning: '珍视真实陪伴胜过虚拟点赞', usage: '人际与网络主题升华表达' }
    ]
  },

  rural_revitalization: {
    topicKey: 'rural_revitalization',
    topicLabel: '乡村振兴与生态文旅',
    contextDomain: '人与社会',
    summary: '覆盖智慧农业、古村落文旅焕新、返乡青年创业与非遗农产电商助农等中国故事高考语篇。',
    verbs: [
      { word: 'revitalize', phonetic: '/ˌriːˈvaɪtəlaɪz/', meaning: 'v. 使焕发新活力，振兴', collocation: 'revitalize rural villages' },
      { word: 'modernize', phonetic: '/ˈmɒdənaɪz/', meaning: 'v. 推进现代化（灌溉/冷链）', collocation: 'modernize traditional farming' },
      { word: 'market', phonetic: '/ˈmɑːkɪt/', meaning: 'v. 推广销售；n. 市场', collocation: 'market local crafts nationwide' },
      { word: 'attract', phonetic: '/əˈtrækt/', meaning: 'v. 吸引（游客/人才回流）', collocation: 'attract young talent back home' }
    ],
    nouns: [
      { word: 'agriculture', phonetic: '/ˈæɡrɪkʌltʃə(r)/', meaning: 'n. 农业，生态农耕', collocation: 'smart agriculture / green harvest' },
      { word: 'specialty', phonetic: '/ˈspeʃəlti/', meaning: 'n. 地方特产，特色风味', collocation: 'regional farm specialties' },
      { word: 'income', phonetic: '/ˈɪnkʌm/', meaning: 'n. 收入，农户增收', collocation: 'boost villagers’ household income' },
      { word: 'landscape', phonetic: '/ˈlændskeɪp/', meaning: 'n. 田园风光，自然景致', collocation: 'picturesque terraced landscape' }
    ],
    attitudes: [
      { word: 'prosperous', phonetic: '/ˈprɒspərəs/', meaning: 'adj. 繁荣兴旺的', collocation: 'a prosperous and livable countryside' },
      { word: 'sustainable', phonetic: '/səˈsteɪnəbl/', meaning: 'adj. 可持续发展的', collocation: 'sustainable eco-tourism model' },
      { word: 'proudly', phonetic: '/ˈpraʊdli/', meaning: 'adv. 自豪地，自信地', collocation: 'proudly introduce hometown traditions' }
    ],
    writingPhrases: [
      { phrase: 'turn green mountains into lasting wealth', meaning: '把绿水青山转化为持久财富', usage: '生态助农/语法填空高频表达' },
      { phrase: 'inject fresh vitality into ancient villages', meaning: '为古村落注入崭新活力', usage: '乡村振兴新闻写作高分句块' },
      { phrase: 'combine smart logistics with hometown hospitality', meaning: '将智慧物流与乡土待客之道相结合', usage: '乡村文旅应用文核心展开句' }
    ]
  },

  sports_teamwork: {
    topicKey: 'sports_teamwork',
    topicLabel: '体育精神与团队协作',
    contextDomain: '人与自我',
    summary: '覆盖接力逆转、校园运动会志愿协作、伤后坚持与公平竞技风尚等记叙与写作常考话题。',
    verbs: [
      { word: 'endure', phonetic: '/ɪnˈdjʊə(r)/', meaning: 'v. 忍耐，坚持到底', collocation: 'endure intense training / endure muscle pain' },
      { word: 'coordinate', phonetic: '/kəʊˈɔːdɪneɪt/', meaning: 'v. 协调配合，默契联动', collocation: 'coordinate baton handovers smoothly' },
      { word: 'cheer', phonetic: '/tʃɪə(r)/', meaning: 'v. 欢呼鼓舞；n. 喝彩声', collocation: 'cheer teammates from the sidelines' },
      { word: 'surpass', phonetic: '/səˈpɑːs/', meaning: 'v. 超越（自我极限/过往成绩）', collocation: 'surpass personal bests' }
    ],
    nouns: [
      { word: 'perseverance', phonetic: '/ˌpɜːsɪˈvɪərəns/', meaning: 'n. 毅力，坚持不懈', collocation: 'grit and perseverance' },
      { word: 'sportsmanship', phonetic: '/ˈspɔːtsmənʃɪp/', meaning: 'n. 体育精神，公平风度', collocation: 'true sportsmanship above medals' },
      { word: 'stamina', phonetic: '/ˈstæmɪnə/', meaning: 'n. 耐力，体能持久力', collocation: 'build physical stamina' },
      { word: 'triumph', phonetic: '/ˈtraɪʌmf/', meaning: 'n. 胜利，重大成功', collocation: 'a shared team triumph' }
    ],
    attitudes: [
      { word: 'determined', phonetic: '/dɪˈtɜːmɪnd/', meaning: 'adj. 意志坚定的', collocation: 'a determined look on the track' },
      { word: 'united', phonetic: '/juˈnaɪtɪd/', meaning: 'adj. 团结一心的', collocation: 'stand united as one squad' },
      { word: 'breathlessly', phonetic: '/ˈbreθləsli/', meaning: 'adv. 屏息紧张地；上气不接下气地', collocation: 'watch breathlessly near the finish line' }
    ],
    writingPhrases: [
      { phrase: 'cross the finish line with pride rather than regret', meaning: '带着自豪而非遗憾冲过终点线', usage: '运动主题读后续写高潮金句' },
      { phrase: 'learn that teamwork outshines individual glory', meaning: '领悟团队协作比个人荣誉更闪耀', usage: '体育赛事心得结尾升华句' },
      { phrase: 'push forward stride by stride despite aching legs', meaning: '尽管双腿酸痛仍一步一步顽强向前', usage: '长跑/接力动作神态描写句块' }
    ]
  }
};
