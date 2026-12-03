export const EXAM_SETS = [
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（五）',
    source_file_name: '2025年湖北新高考英语模拟精编卷（五）.docx',
    passages: [
      // ==================== SET 05 · 01 Reading A (health_wellbeing) ====================
      {
        q_id: 'qb_en_hb_s05_01',
        sectionKey: 'reading_a',
        topicKey: 'health_wellbeing',
        title: '城市近郊四季越野跑公园指南（湖北模拟卷五 A篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Seasonal Trail Running Parks Near Cities',
          'Looking to trade hard concrete pavements for soft forest earth without driving hours out of town? These four regional trail parks offer marked loops, drinking-water stations, and changing seasonal scenery within 40 minutes of downtown.',
          'Cedar Ridge Loop (12 km | Best: Autumn)',
          'Rising gently through red maples and oak groves, Cedar Ridge features packed dirt paths with minimal rock steps, making it ideal for runners recovering from road-running fatigue. Free lockers and warm showers sit beside the north trailhead, though the main footbridge closes after heavy snow from December to February.',
          'Reed Marsh Boardwalk (6.5 km | Best: Spring)',
          'Built over shallow wetlands, this flat route combines crushed-gravel tracks with wide timber boardwalks. Migrating egrets appear beside the reeds every April. Because boardwalk planks grow slippery during rain, trail shoes with firm rubber grip are required, and pets are not permitted on the wooden sections.',
          'Pinecrest Quarry Trail (18 km | Best: Summer)',
          'Set around a former stone quarry now filled with clear spring water, this shaded pine circuit stays roughly 4°C cooler than downtown streets. Steep climbs test stamina, so beginners are advised to stop at the 8 km lookout. Weekend entry requires an online reservation ($5 per person, including a downloadable GPS map).',
          'Sunset Orchard Path (9 km | Best: Winter)',
          'Winding past terraced pear orchards and stone farmhouses, this sunny, south-facing loop stays dry and wind-sheltered throughout winter. Volunteers staff a weekend tea tent at the 5 km mark, serving hot ginger tea free of charge to runners carrying a reusable cup.',
          '',
          '21. Which park is most suitable for a runner seeking a flat route with wildlife views in April?',
          'A. Cedar Ridge Loop.',
          'B. Reed Marsh Boardwalk.',
          'C. Pinecrest Quarry Trail.',
          'D. Sunset Orchard Path.',
          '22. What should visitors do before going to Pinecrest Quarry Trail on a Saturday?',
          'A. Bring a reusable tea cup.',
          'B. Wear shoes with soft foam soles.',
          'C. Book a spot online in advance.',
          'D. Check whether the footbridge is open.',
          '23. What do Cedar Ridge Loop and Sunset Orchard Path have in common?',
          'A. Both charge a $5 entry fee.',
          'B. Both offer a free service for runners.',
          'C. Both feature steep climbs for advanced runners.',
          'D. Both close completely during snowy winter months.'
        ].join('\n'),
        sentences: [
          {
            id: 's05_01_1',
            en: 'Looking to trade hard concrete pavements for soft forest earth without driving hours out of town?',
            zh: '想不用开车几小时出城，就把坚硬的水泥路面换成松软的林间泥土路吗？',
            highlightWords: ['concrete', 'pavement']
          },
          {
            id: 's05_01_2',
            en: 'These four regional trail parks offer marked loops, drinking-water stations, and changing seasonal scenery within 40 minutes of downtown.',
            zh: '这四个距离市中心 40 分钟车程以内的区域越野公园，均提供标识清晰的环线、饮水补给站以及四季变换的自然风光。',
            highlightWords: ['regional', 'scenery']
          },
          {
            id: 's05_01_3',
            en: 'Rising gently through red maples and oak groves, Cedar Ridge features packed dirt paths with minimal rock steps, making it ideal for runners recovering from road-running fatigue.',
            zh: '雪松岭环线穿过红枫与橡树林缓缓爬升，以压实土路为主、极少岩石台阶，非常适合刚从公路跑疲劳中恢复的跑者。',
            highlightWords: ['minimal', 'fatigue', 'recover']
          },
          {
            id: 's05_01_4',
            en: 'Because boardwalk planks grow slippery during rain, trail shoes with firm rubber grip are required, and pets are not permitted on the wooden sections.',
            zh: '由于木栈道板面在下雨时会变滑，跑者须穿着橡胶抓地力稳固的越野跑鞋，且木栈道区域禁止携带宠物进入。',
            highlightWords: ['slippery', 'permit']
          },
          {
            id: 's05_01_5',
            en: 'Set around a former stone quarry now filled with clear spring water, this shaded pine circuit stays roughly 4°C cooler than downtown streets.',
            zh: '这条林荫松径环绕一处如今蓄满清冽泉水的废弃采石场，气温比市区街道大约低 4 摄氏度。',
            highlightWords: ['former', 'roughly']
          },
          {
            id: 's05_01_6',
            en: 'Volunteers staff a weekend tea tent at the 5 km mark, serving hot ginger tea free of charge to runners carrying a reusable cup.',
            zh: '志愿者周末会在 5 公里处驻守茶水帐篷，为自带可重复使用水杯的跑者免费提供热姜茶。',
            highlightWords: ['volunteer', 'reusable']
          }
        ],
        vocabNetwork: [
          {
            word: 'fatigue',
            phonetic: '/fəˈtiːɡ/',
            textbookRef: '人教版选修二 Unit 3 P28',
            polysemyAndPos: 'n. 疲劳，疲乏（mental/physical fatigue）；v. 使疲劳，使厌倦。',
            wordFamily: 'fatigue (n./v.) → fatigued (adj. 筋疲力尽的) → fatiguing (adj. 令人疲惫的)',
            confusable: { pairs: 'fatigue（极度疲乏） vs. figure（数字/人物）', mnemonic: 'fat(胖)+igue=背太重走不动而产生的“疲劳”。' },
            synonyms: 'exhaustion, tiredness, weariness',
            antonyms: 'vitality, energy, vigor',
            collocations: 'recover from fatigue / mental fatigue / relieve fatigue'
          },
          {
            word: 'minimal',
            phonetic: '/ˈmɪnɪml/',
            textbookRef: '人教版选修一 Unit 2 P16',
            polysemyAndPos: 'adj. 极小的，最低限度的（minimal impact 极小影响）。',
            wordFamily: 'minimum (n./adj. 最小值) → minimal (adj.) → minimize (v. 最小化)',
            confusable: { pairs: 'minimal（极少的） vs. maximum（最大的） vs. minor（次要的）', mnemonic: 'mini-小（miniskirt 迷你裙）→ minimal 最低限度的。' },
            synonyms: 'slight, negligible, least',
            antonyms: 'maximal, enormous, substantial',
            collocations: 'with minimal effort / at minimal cost / minimal damage'
          },
          {
            word: 'slippery',
            phonetic: '/ˈslɪpəri/',
            textbookRef: '人教版必修三 Unit 4 P42',
            polysemyAndPos: 'adj. 湿滑的；【熟词生义】狡猾靠不住的（a slippery customer）。',
            wordFamily: 'slip (v./n. 滑倒；纸条) → slippery (adj.) → slipper (n. 拖鞋)',
            confusable: { pairs: 'slippery（湿滑的） vs. steep（陡峭的） vs. steady（稳固的）', mnemonic: 'slip 滑倒 + -ery 形容词后缀 = 容易滑倒的（湿滑的）。' },
            synonyms: 'slick, icy, greasy',
            antonyms: 'dry, rough, grippy',
            collocations: 'grow slippery / slippery slope / wet and slippery'
          },
          {
            word: 'permit',
            phonetic: '/pəˈmɪt/',
            textbookRef: '人教版必修三 Unit 5 P52',
            polysemyAndPos: 'v. 允许，准许（permit doing / sb. to do）；n. 许可证（/ˈpɜːmɪt/）。',
            wordFamily: 'permit (v./n.) → permission (n. 允许) → permissible (adj. 允许的)',
            confusable: { pairs: 'permit（正式允许） vs. forbid（禁止） vs. admit（承认/准许进入）', mnemonic: 'per-(穿过)+mit(送)=放行允许(permit)；weather permitting 天气允许的话。' },
            synonyms: 'allow, authorize, approve',
            antonyms: 'forbid, prohibit, ban',
            collocations: 'be permitted to do / weather permitting / entry permit'
          },
          {
            word: 'stamina',
            phonetic: '/ˈstæmɪnə/',
            textbookRef: '人教版选修三 Unit 2 P19',
            polysemyAndPos: 'n. 耐力，持久力，精力（test one’s stamina 考验耐力）。',
            wordFamily: 'stamina (n. 不可数名词，无复数变化)',
            confusable: { pairs: 'stamina（体能耐力） vs. standard（标准） vs. status（地位）', mnemonic: 'sta(站立 stand)+mina=能长久站立跑下去的耐力。' },
            synonyms: 'endurance, staying power, resilience',
            antonyms: 'weakness, frailty',
            collocations: 'build stamina / test one’s stamina / physical stamina'
          },
          {
            word: 'reservation',
            phonetic: '/ˌrezəˈveɪʃn/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'n. ① 预订，预约（make a reservation）；② 保留意见（without reservation）；③ 自然/印第安保留地。',
            wordFamily: 'reserve (v. 预订；保留 n. 保护区) → reserved (adj. 内敛的；预留的) → reservation (n.)',
            confusable: { pairs: 'reservation（预订/保留地） vs. conservation（生态保护）', mnemonic: 're-serve 提前留座=预订(reservation)；con-serve 共同守护=生态保护(conservation)。' },
            synonyms: 'booking, appointment, arrangement',
            antonyms: 'cancellation',
            collocations: 'require a reservation / make an online reservation / without reservation'
          },
          {
            word: 'shelter',
            phonetic: '/ˈʃeltə(r)/',
            textbookRef: '人教版必修一 Unit 4 P50',
            polysemyAndPos: 'v. 遮蔽，躲避（wind-sheltered 背风的）；n. 庇护所，遮蔽处（take shelter from）。',
            wordFamily: 'shelter (n./v.) → sheltered (adj. 受保护的；背风的)',
            confusable: { pairs: 'shelter（庇护所） vs. shatter（粉碎） vs. shadow（阴影）', mnemonic: 'shell(贝壳外壳)+ter=像壳一样遮风挡雨的庇护所(shelter)。' },
            synonyms: 'shield, protect, refuge',
            antonyms: 'expose, uncover',
            collocations: 'wind-sheltered / take shelter from rain / provide shelter for'
          },
          {
            word: 'reusable',
            phonetic: '/ˌriːˈjuːzəbl/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'adj. 可重复使用的（a reusable cup 可循环水杯）。',
            wordFamily: 'use (v.) → reuse (v. 再利用) → reusable (adj.) ↔ disposable (adj. 一次性的)',
            confusable: { pairs: 'reusable（可重复使用的） vs. recyclable（可回收再造的）', mnemonic: 're-use 直接洗洗再用(reusable)；re-cycle 送去工厂回炉再造(recyclable)。' },
            synonyms: 'refillable, durable, sustainable',
            antonyms: 'disposable, single-use',
            collocations: 'reusable cup / reusable shopping bag'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_01_syn1',
            sentence: 'Rising gently through red maples and oak groves, Cedar Ridge features packed dirt paths with minimal rock steps, making it ideal for runners recovering from road-running fatigue.',
            zh: '雪松岭环线穿过红枫与橡树林缓缓爬升，以压实土路为主、极少岩石台阶，非常适合刚从公路跑疲劳中恢复的跑者。',
            segments: [
              { text: 'Rising gently through red maples and oak groves,', role: 'modifier', label: '现在分词短语作伴随/描述状语' },
              { text: 'Cedar Ridge features packed dirt paths with minimal rock steps,', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'making it ideal for runners recovering from road-running fatigue.', role: 'modifier', label: '现在分词作自然结果状语+后置定语' }
            ],
            trunkSummary: 'Cedar Ridge features packed dirt paths.',
            modifierSummary: '句首 Rising gently 描述路线走势，句末 making it ideal 补充效果，recovering from 修饰 runners。',
            gaokaoGrammarPoint: '【语法填空高频】同一句连用三处非谓语：Rising（主语主动爬升）、making（自然结果）、recovering（runners 主动恢复）。',
            miniDrill: {
              prompt: '真题迁移微练：The soft forest path runs beside a stream, ____ (make) the morning jog deeply refreshing.',
              answer: 'making',
              tip: '主句已有谓语 runs，逗号后无连词且表自然顺承结果，用现在分词 making。'
            }
          },
          {
            id: 's05_01_syn2',
            sentence: 'Volunteers staff a weekend tea tent at the 5 km mark, serving hot ginger tea free of charge to runners carrying a reusable cup.',
            zh: '志愿者周末会在 5 公里处驻守茶水帐篷，为自带可重复使用水杯的跑者免费提供热姜茶。',
            segments: [
              { text: 'Volunteers staff a weekend tea tent at the 5 km mark,', role: 'trunk', label: '主干：主语+谓语(staff 驻守)+宾语+地点状语' },
              { text: 'serving hot ginger tea free of charge', role: 'modifier', label: '现在分词短语作伴随状语' },
              { text: 'to runners carrying a reusable cup.', role: 'modifier', label: '介词短语+现在分词后置定语' }
            ],
            trunkSummary: 'Volunteers staff a weekend tea tent.',
            modifierSummary: '熟词生义 staff 作动词表示“在……担任工作人员/驻守”。',
            gaokaoGrammarPoint: '【熟词生义+非谓语】staff v. 为……配备人员；free of charge 免费；runners carrying... 主动关系用现在分词作定语。',
            miniDrill: {
              prompt: '真题迁移微练：The aid station is staffed by medical students ____ (provide) basic first aid.',
              answer: 'providing',
              tip: 'medical students 与 provide 为主动关系，用现在分词作后置定语。'
            }
          }
        ],
        questions: [
          {
            qNo: 21, score: 2.5, typeTag: '细节理解 · 条件匹配',
            stem: '21. Which park is most suitable for a runner seeking a flat route with wildlife views in April?',
            options: ['A. Cedar Ridge Loop.', 'B. Reed Marsh Boardwalk.', 'C. Pinecrest Quarry Trail.', 'D. Sunset Orchard Path.'],
            answer: 'B',
            evidenceQuote: 'Reed Marsh Boardwalk (6.5 km | Best: Spring)... this flat route combines crushed-gravel tracks with wide timber boardwalks. Migrating egrets appear beside the reeds every April.',
            paraphraseMap: 'flat route（平坦路线）+ wildlife views in April（四月迁徙白鹭观赏） ⇄ B. Reed Marsh Boardwalk',
            distractors: 'A. 雪松岭虽平缓但最佳季节是秋季且无四月候鸟；C. 松岭采石场陡峭且最佳为夏季；D. 日落果园步道最佳为冬季且未提及四月野生动物。',
            analysis: '紧扣题干三个定位词 flat route、wildlife views、in April，对应 Reed Marsh Boardwalk 段中的 flat route 与 Migrating egrets appear beside the reeds every April，故选 B。'
          },
          {
            qNo: 22, score: 2.5, typeTag: '细节理解 · 游览要求定位',
            stem: '22. What should visitors do before going to Pinecrest Quarry Trail on a Saturday?',
            options: ['A. Bring a reusable tea cup.', 'B. Wear shoes with soft foam soles.', 'C. Book a spot online in advance.', 'D. Check whether the footbridge is open.'],
            answer: 'C',
            evidenceQuote: 'Weekend entry requires an online reservation ($5 per person, including a downloadable GPS map).',
            paraphraseMap: 'on a Saturday（周末）+ online reservation（线上预约） ⇄ C. Book a spot online in advance',
            distractors: 'A. 自带水杯属于 Sunset Orchard Path；B. 湿滑防滑鞋属于 Reed Marsh，且要求硬质橡胶底而非软泡沫底；D. 核查木桥是否关闭属于 Cedar Ridge 冬季提示。',
            analysis: 'Saturday 对应 Weekend entry，requires an online reservation 同义替换为 Book a spot online in advance，故选 C。'
          },
          {
            qNo: 23, score: 2.5, typeTag: '细节对比 · 共性归纳',
            stem: '23. What do Cedar Ridge Loop and Sunset Orchard Path have in common?',
            options: ['A. Both charge a $5 entry fee.', 'B. Both offer a free service for runners.', 'C. Both feature steep climbs for advanced runners.', 'D. Both close completely during snowy winter months.'],
            answer: 'B',
            evidenceQuote: 'Cedar Ridge: Free lockers and warm showers sit beside the north trailhead... Sunset Orchard: serving hot ginger tea free of charge to runners carrying a reusable cup.',
            paraphraseMap: 'Free lockers and warm showers + hot ginger tea free of charge ⇄ B. Both offer a free service for runners',
            distractors: 'A. $5 门票是 Pinecrest Quarry Trail；C. steep climbs 是 Pinecrest；D. Cedar Ridge 仅在雪季关闭主木桥而非全园关闭，Sunset Orchard 冬季照常开放。',
            analysis: '逐项比对两园信息：雪松岭提供免费储物柜与热水淋浴（Free lockers and warm showers），日落果园提供免费热姜茶（free of charge），共性为均向跑者提供免费服务，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 健康减压表达迁移 1',
            source: '周末去林间慢跑有助于缓解学业压力，让身心焕然一新。',
            reference: 'Jogging along forest trails on weekends helps relieve academic stress and refresh both body and mind.',
            keyPoints: [{ label: 'relieve stress / refresh both body and mind', patterns: ['relieve', 'refresh both body and mind'] }]
          },
          {
            directionLabel: '汉译英 · 健康减压表达迁移 2',
            source: '在户外坚持适度运动能够稳步提升我们的耐力与日常生活幸福感。',
            reference: 'Keeping up moderate outdoor exercise can steadily boost our stamina and daily well-being.',
            keyPoints: [{ label: 'moderate exercise / well-being', patterns: ['moderate', 'well-being'] }]
          }
        ]
      },

      // ==================== SET 05 · 02 Reading B (career_lifelong_learning) ====================
      {
        q_id: 'qb_en_hb_s05_02',
        sectionKey: 'reading_b',
        topicKey: 'career_lifelong_learning',
        title: '六十岁花匠的植物手绘之路（湖北模拟卷五 B篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'For 35 years, Arthur Bennett cared for the lawns and rose beds of Riverview Botanical Garden. His hands, rough from winter pruning and summer soil, could tell the health of a maple leaf just by touch. When he retired at 60, colleagues gave him a silver trowel and wished him quiet mornings. Yet within three weeks, Arthur felt strangely unanchored without the garden’s daily rhythm.',
          'The turning point came while he was clearing an attic shelf. Beneath old seed catalogs lay a yellowed sketchbook belonging to his late mother, filled with delicate pencil drawings of wild violets. Next to it sat an unused box of watercolor pencils. That afternoon, Arthur walked back to the conservatory—not as a staff member, but as a visitor carrying a cheap notebook.',
          'His first attempts were humbling. Accustomed to gripping heavy shears, his fingers stiffened around the thin brush, leaving smudged petals and crooked stems. At an evening community art class, younger students smoothly blended light washes while Arthur struggled just to keep ink lines steady. “I felt like a clumsy beginner who had wandered into the wrong room,” he recalled. Once, after tearing up three ruined drawings of a camellia, he nearly packed his supplies away for good.',
          'Instead, his instructor, Ms. Patel, suggested a different approach: stop trying to draw like a painter and start observing like a gardener. Following her advice, Arthur began magnifying pressed leaves under a pocket lens, counting veins and noting how frost browned only the outer edges. Slowly, patience replaced frustration. Over two winters, he filled four notebooks with 90 local plant species—including six native ferns rarely noticed by casual visitors.',
          'Last month, the botanical garden hosted a small gallery display of Arthur’s drawings beside the very flowerbeds he had tended for decades. Visitors leaned close to read his handwritten notes on blooming dates and soil needs. “Gardening taught me how plants live,” Arthur told a reporter, smiling at a young boy sketching a tulip nearby. “Drawing taught me how to help others really see them.”',
          '',
          '24. Why did Arthur feel unsettled shortly after his retirement?',
          'A. He missed his daily routine in the garden.',
          'B. He disliked the gift from his colleagues.',
          'C. He worried about his health after turning 60.',
          'D. He had difficulty cleaning up his old attic.',
          '25. What does the underlined word “humbling” in paragraph 3 most probably mean?',
          'A. Encouraging.',
          'B. Embarrassing.',
          'C. Exhausting.',
          'D. Rewarding.',
          '26. How did Ms. Patel help Arthur overcome his difficulty in drawing?',
          'A. By lending him professional watercolor brushes.',
          'B. By pairing him up with younger art students.',
          'C. By guiding him to use his plant-observation strengths.',
          'D. By advising him to focus only on camellia flowers.',
          '27. What can we learn from Arthur’s story?',
          'A. Talent matters more than years of experience.',
          'B. Traditional gardening is being replaced by art.',
          'C. Lifelong learning can renew one’s sense of purpose.',
          'D. Retirement is the best time to leave familiar places.'
        ].join('\n'),
        sentences: [
          {
            id: 's05_02_1',
            en: 'For 35 years, Arthur Bennett cared for the lawns and rose beds of Riverview Botanical Garden.',
            zh: '35年来，亚瑟·贝内特一直照料着河景植物园的草坪与玫瑰花坛。',
            highlightWords: ['botanical']
          },
          {
            id: 's05_02_2',
            en: 'Yet within three weeks, Arthur felt strangely unanchored without the garden’s daily rhythm.',
            zh: '然而不到三周，失去了植物园日常作息节奏的亚瑟，内心却莫名感到无所适从。',
            highlightWords: ['rhythm']
          },
          {
            id: 's05_02_3',
            en: 'Accustomed to gripping heavy shears, his fingers stiffened around the thin brush, leaving smudged petals and crooked stems.',
            zh: '习惯了紧握沉重园艺剪的他，握起细画笔时手指格外僵硬，画出的花瓣晕染糊成一团，茎秆也歪歪扭扭。',
            highlightWords: ['accustomed', 'stiffen']
          },
          {
            id: 's05_02_4',
            en: 'Instead, his instructor, Ms. Patel, suggested a different approach: stop trying to draw like a painter and start observing like a gardener.',
            zh: '相反，他的指导老师帕特尔女士给出了另一条路径：别再一心想着像画家那样去画，而是要开始像园丁一样去观察。',
            highlightWords: ['approach', 'observe']
          },
          {
            id: 's05_02_5',
            en: 'Over two winters, he filled four notebooks with 90 local plant species—including six native ferns rarely noticed by casual visitors.',
            zh: '历经两个冬天，他在四本画册里画满了90种本地植物——其中包括六种普通游客极少留意的本土蕨类。',
            highlightWords: ['species', 'casual']
          },
          {
            id: 's05_02_6',
            en: '“Gardening taught me how plants live,” Arthur told a reporter, smiling at a young boy sketching a tulip nearby. “Drawing taught me how to help others really see them.”',
            zh: '“园艺教会我植物如何生长，”亚瑟对记者说道，朝旁边正素描郁金香的小男孩微微一笑，“而绘画教会我如何帮大家真正看见它们。”',
            highlightWords: ['sketch']
          }
        ],
        vocabNetwork: [
          {
            word: 'botanical',
            phonetic: '/bəˈtænɪkl/',
            textbookRef: '人教版选修一 Unit 5 P53',
            polysemyAndPos: 'adj. 植物学的，植物的（botanical garden 植物园；botanical illustration 植物科学画）。',
            wordFamily: 'botany (n. 植物学) → botanist (n. 植物学家) → botanical (adj.)',
            confusable: { pairs: 'botany（植物学） vs. biology（生物学）', mnemonic: 'bot-关联植物草木，botanical garden 即“植物园”。' },
            synonyms: 'plant-related, floral, herbal',
            antonyms: 'zoological, mineral',
            collocations: 'botanical garden / botanical species / botanical illustration'
          },
          {
            word: 'accustomed',
            phonetic: '/əˈkʌstəmd/',
            textbookRef: '人教版选修三 Unit 2 P16',
            polysemyAndPos: 'adj. 习惯于……的（be accustomed to doing sth. 熟词注意：to 是介词！）。',
            wordFamily: 'custom (n. 习俗) → accustom (v. 使习惯) → accustomed (adj.)',
            confusable: { pairs: 'be accustomed to doing（习惯于做） vs. used to do（过去常做）', mnemonic: 'accustomed 带双 c 和 to，与 be used to doing 同为“习惯于做”。' },
            synonyms: 'used to, familiar with, adapted to',
            antonyms: 'unaccustomed, unfamiliar',
            collocations: 'be accustomed to doing / grow accustomed to'
          },
          {
            word: 'clumsy',
            phonetic: '/ˈklʌmzi/',
            textbookRef: '人教版必修二 Unit 4 P42',
            polysemyAndPos: 'adj. 笨拙的，不灵巧的（clumsy fingers）；（措辞等）不得体的。',
            wordFamily: 'clumsy (adj.) → clumsily (adv.) → clumsiness (n. 笨拙)',
            confusable: { pairs: 'clumsy（笨手笨脚的） vs. skillful（娴熟的） vs. fragile（易碎的）', mnemonic: 'clum-像“咔嚓碰倒东西”，指动作笨拙(clumsy)。' },
            synonyms: 'awkward, unskillful, stiff',
            antonyms: 'graceful, skillful, nimble',
            collocations: 'feel like a clumsy beginner / clumsy attempt'
          },
          {
            word: 'approach',
            phonetic: '/əˈprəʊtʃ/',
            textbookRef: '人教版必修二 Unit 4 P44',
            polysemyAndPos: 'n. 方法，途径（an approach to doing sth.）；v. 靠近，接近；着手处理。',
            wordFamily: 'approach (v./n.) → approachable (adj. 易接近的；和蔼可亲的)',
            confusable: { pairs: 'approach to doing（注意介词 to） vs. method of doing vs. way to do/of doing', mnemonic: 'ap-朝向 + proach(接近) = 走近解决问题的方法(approach)。' },
            synonyms: 'method, strategy, technique',
            antonyms: 'retreat, departure',
            collocations: 'suggest a different approach / approach to learning'
          },
          {
            word: 'magnify',
            phonetic: '/ˈmæɡnɪfaɪ/',
            textbookRef: '人教版选修一 Unit 1 P6',
            polysemyAndPos: 'v. 放大（尺寸/细节），夸大（magnifying glass 放大镜）。',
            wordFamily: 'magnify (v.) → magnification (n. 放大倍率) → magnificent (adj. 宏伟的)',
            confusable: { pairs: 'magnify（放大） vs. modify（修改） vs. clarify（澄清）', mnemonic: 'magni-(大，如 magnificent) + -fy(使) = 使变大，放大(magnify)。' },
            synonyms: 'enlarge, zoom in on, amplify',
            antonyms: 'shrink, minimize, reduce',
            collocations: 'magnify pressed leaves / magnifying lens'
          },
          {
            word: 'frustration',
            phonetic: '/frʌˈstreɪʃn/',
            textbookRef: '人教版选修二 Unit 1 P4',
            polysemyAndPos: 'n. 挫败感，沮丧（patience replaced frustration）。',
            wordFamily: 'frustrate (v. 使挫败) → frustrated (adj. 感到沮丧的) → frustrating (adj. 令人沮丧的) → frustration (n.)',
            confusable: { pairs: 'frustrated（人感到受挫） vs. frustrating（事让人受挫）', mnemonic: 'frustrate+-ion→frustration 挫败感；人 ed 物 ing 永不混。' },
            synonyms: 'discouragement, disappointment, annoyance',
            antonyms: 'satisfaction, fulfillment, delight',
            collocations: 'in frustration / overcome frustration / ease one’s frustration'
          },
          {
            word: 'native',
            phonetic: '/ˈneɪtɪv/',
            textbookRef: '人教版必修一 Unit 5 P60',
            polysemyAndPos: 'adj. 本土的，原产的（native ferns）；天生的；n. 本地人。',
            wordFamily: 'native (adj./n.) → natively (adv.)',
            confusable: { pairs: 'native（本土原生的） vs. foreign（外来的） vs. natural（自然的）', mnemonic: 'nat-(出生，同 nature)=生于本地的(native)。' },
            synonyms: 'local, indigenous, homegrown',
            antonyms: 'foreign, exotic, imported',
            collocations: 'native species / be native to / native habitat'
          },
          {
            word: 'tend',
            phonetic: '/tend/',
            textbookRef: '人教版必修三 Unit 2 P16',
            polysemyAndPos: 'v. ① 【熟词生义】照料，护理（tended the flowerbeds）；② 倾向于，往往会（tend to do）。',
            wordFamily: 'tend (v.) → tendency (n. 趋势，倾向)',
            confusable: { pairs: 'tend（照料/倾向） vs. attend（出席/看护） vs. pretend（假装）', mnemonic: 'tend 伸手照顾=照料花坛；at-tend 到场出席；pre-tend 提前装=假装。' },
            synonyms: 'care for, look after, cultivate',
            antonyms: 'neglect, abandon',
            collocations: 'tend the garden / tend to agree / a tendency to'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_02_syn1',
            sentence: 'Accustomed to gripping heavy shears, his fingers stiffened around the thin brush, leaving smudged petals and crooked stems.',
            zh: '习惯了紧握沉重园艺剪的他，握起细画笔时手指格外僵硬，画出的花瓣晕染糊成一团，茎秆也歪歪扭扭。',
            segments: [
              { text: 'Accustomed to gripping heavy shears,', role: 'modifier', label: '过去分词短语作原因状语' },
              { text: 'his fingers stiffened around the thin brush,', role: 'trunk', label: '主干：主语+谓语+地点状语' },
              { text: 'leaving smudged petals and crooked stems.', role: 'modifier', label: '现在分词短语作自然结果状语' }
            ],
            trunkSummary: 'his fingers stiffened around the thin brush.',
            modifierSummary: '开头 Accustomed to... 交代手指僵硬的缘由，句末 leaving... 引出绘画失败的画面结果。',
            gaokaoGrammarPoint: '【语法填空高频】be accustomed to 中 to 为介词，后面接动名词 gripping；句首省去 being 仅保留过去分词 Accustomed。',
            miniDrill: {
              prompt: '真题迁移微练：____ (accustom) to working outdoors, the retired gardener missed the scent of wet soil.',
              answer: 'Accustomed',
              tip: '固定搭配 be accustomed to... 作状语时，省略 be 动词，直接用过去分词 Accustomed 置于句首。'
            }
          },
          {
            id: 's05_02_syn2',
            sentence: 'Last month, the botanical garden hosted a small gallery display of Arthur’s drawings beside the very flowerbeds he had tended for decades.',
            zh: '上个月，植物园在亚瑟照料了数十年的花坛旁，为他的画作举办了一场小型画展。',
            segments: [
              { text: 'Last month,', role: 'modifier', label: '时间状语' },
              { text: 'the botanical garden hosted a small gallery display of Arthur’s drawings', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'beside the very flowerbeds', role: 'modifier', label: '地点介词短语(the very 表“正是那个”)' },
              { text: 'he had tended for decades.', role: 'modifier', label: '省略 that 的定语从句(过去完成时)' }
            ],
            trunkSummary: 'the botanical garden hosted a small gallery display.',
            modifierSummary: 'the very 表示强调“正是那些……”，定语从句用过去完成时 had tended 体现“过去的过去”。',
            gaokaoGrammarPoint: '【语法填空必考】1) 定语从句关系词在从句作宾语可省略，若填词则因先行词前有 the very 修饰而首选 that；2) tend 熟词生义“照料”。',
            miniDrill: {
              prompt: '真题迁移微练：Visitors admired the rare roses ____ the old gardener had cared for over three decades.',
              answer: 'that',
              tip: '修饰物 roses 且在定语从句作 care for 的宾语，可填 that 或 which（若前有 the very 限定则优先填 that）。'
            }
          }
        ],
        questions: [
          {
            qNo: 24, score: 2.5, typeTag: '细节理解 · 心理成因',
            stem: '24. Why did Arthur feel unsettled shortly after his retirement?',
            options: ['A. He missed his daily routine in the garden.', 'B. He disliked the gift from his colleagues.', 'C. He worried about his health after turning 60.', 'D. He had difficulty cleaning up his old attic.'],
            answer: 'A',
            evidenceQuote: 'Yet within three weeks, Arthur felt strangely unanchored without the garden’s daily rhythm.',
            paraphraseMap: 'unanchored without the garden’s daily rhythm（失去植物园日常节奏而感到无所适从） ⇄ A. missed his daily routine in the garden',
            distractors: 'B. 文中只提到同事送了银质小花铲祝他享受清晨，未表示不喜欢；C. 担忧60岁健康无中生有；D. 清理阁楼只是引出素描本，并非不安的原因。',
            analysis: '第一段末句指出他退休三周内因失去植物园日常作息节奏（daily rhythm）而感到莫名不安（unanchored），与 A 项完美对应。'
          },
          {
            qNo: 25, score: 2.5, typeTag: '词义猜测 · 语境线索',
            stem: '25. What does the underlined word “humbling” in paragraph 3 most probably mean?',
            options: ['A. Encouraging.', 'B. Embarrassing.', 'C. Exhausting.', 'D. Rewarding.'],
            answer: 'B',
            evidenceQuote: 'His first attempts were humbling. Accustomed to gripping heavy shears, his fingers stiffened... “I felt like a clumsy beginner who had wandered into the wrong room,” he recalled.',
            paraphraseMap: 'smudged petals, crooked stems + felt like a clumsy beginner（花瓣涂糊、觉得自己像走错教室的笨拙新手） ⇄ B. Embarrassing（令人窘迫受挫的）',
            distractors: 'A. Encouraging（鼓舞人心的）与“差点收起画具放弃”相反；C. Exhausting（令人精疲力竭的）偏离“笨拙难堪”的情感核心；D. Rewarding（有收获的）是正向词，与前几次失败的语境不符。',
            analysis: '后文紧接描绘他手指僵硬、画砸三幅茶花并自嘲“像误入教室的笨拙新手”，可见最初尝试让他倍感窘迫与受挫，B 项最贴切。'
          },
          {
            qNo: 26, score: 2.5, typeTag: '细节理解 · 解决策略',
            stem: '26. How did Ms. Patel help Arthur overcome his difficulty in drawing?',
            options: ['A. By lending him professional watercolor brushes.', 'B. By pairing him up with younger art students.', 'C. By guiding him to use his plant-observation strengths.', 'D. By advising him to focus only on camellia flowers.'],
            answer: 'C',
            evidenceQuote: 'Instead, his instructor, Ms. Patel, suggested a different approach: stop trying to draw like a painter and start observing like a gardener.',
            paraphraseMap: 'start observing like a gardener + magnifying pressed leaves（像园丁一样观察植物细节） ⇄ C. guiding him to use his plant-observation strengths',
            distractors: 'A. 借专业画笔无中生有；B. 安排与年轻学生结对未提及；D. 茶花是他之前画坏撕掉的画作，并非老师建议专攻茶花。',
            analysis: '第四段清晰说明帕特尔老师建议他不要刻意模仿画家，而要发挥园丁长期观察植物的特长（observing like a gardener），从而用放大镜细数叶脉重拾信心，故选 C。'
          },
          {
            qNo: 27, score: 2.5, typeTag: '主旨大意 · 人生感悟',
            stem: '27. What can we learn from Arthur’s story?',
            options: ['A. Talent matters more than years of experience.', 'B. Traditional gardening is being replaced by art.', 'C. Lifelong learning can renew one’s sense of purpose.', 'D. Retirement is the best time to leave familiar places.'],
            answer: 'C',
            evidenceQuote: 'Yet within three weeks, Arthur felt strangely unanchored... “Gardening taught me how plants live,” Arthur told a reporter... “Drawing taught me how to help others really see them.”',
            paraphraseMap: '从退休后失去方向（unanchored）→ 60岁学植物绘画并开画展帮助他人看见植物之美 ⇄ C. Lifelong learning can renew one’s sense of purpose',
            distractors: 'A. 故事强调的恰恰是35年园艺经验与耐心观察助他成功，而非空谈天赋；B. 园艺与绘画相辅相成而非相互替代；D. 他不仅没离开熟悉的地方，反而回到了植物园举办画展。',
            analysis: '60岁退休后陷入失落的花匠通过学习植物绘画，将一生所学转化为新的价值与热情，充分印证了“终身学习能让人重拾人生目标感”，故选 C。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 终身学习迁移 1',
            source: '把理论观察与动手实践结合起来，能帮助初学者更快走出困境。',
            reference: 'Bridging careful observation with hands-on practice helps beginners step out of early difficulties more smoothly.',
            keyPoints: [{ label: 'bridge ... with hands-on practice', patterns: ['hands-on practice', 'bridge'] }]
          },
          {
            directionLabel: '汉译英 · 终身学习迁移 2',
            source: '无论年纪多大，保持终身好奇都能为平淡日常注入新的目标感。',
            reference: 'No matter how old we are, cultivating lifelong curiosity can bring a renewed sense of purpose to everyday life.',
            keyPoints: [{ label: 'cultivate lifelong curiosity', patterns: ['lifelong curiosity'] }]
          }
        ]
      },

      // ==================== SET 05 · 03 Reading C (space_science) ====================
      {
        q_id: 'qb_en_hb_s05_03',
        sectionKey: 'reading_c',
        topicKey: 'space_science',
        title: '倾听火星深处的火山脉动（湖北模拟卷五 C篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'For decades, many textbooks described Mars as a cold, geologically dead world whose volcanoes fell silent hundreds of millions of years ago. Unlike Earth, Mars has no shifting tectonic plates colliding to build mountains or trigger frequent earthquakes. Yet data sent back from a quiet robotic lander on Elysium Planitia—a broad volcanic plain near the Martian equator—is forcing planetary scientists to revise that picture.',
          'Before its solar panels were covered by dust, the lander placed an ultra-sensitive seismometer directly onto the Martian soil. Over four Earth years, the instrument recorded more than 1,300 faint vibrations, or “marsquakes.” Most appeared to come from cooling rocks cracking underground or small space rocks striking the thin atmosphere. However, a cluster of dozens of low-frequency quakes puzzled researchers: they all pointed back to Cerberus Fossae, a jagged system of volcanic cracks roughly 1,600 kilometers away.',
          'To pinpoint what caused those deeper signals, a team at the University of Zurich combined seismic wave timing with high-resolution orbital photographs. When a meteoroid slams into Mars, it leaves a fresh impact crater and sharp, high-pitched surface waves. By contrast, the Cerberus Fossae tremors traveled through deep warm rock and lacked impact marks on satellite images. Their steady, rhythmic waveforms closely matched signals produced on Earth when molten magma pushes upward beneath active volcanic zones.',
          'Equally surprising were orbital photos showing dark, powdery ash deposits spread unevenly around one fissure—material young enough that wind has not yet erased it, suggesting an eruption occurred within the past 50,000 years. In geological time, that is practically yesterday.',
          'Does this mean Mars could support life underground? Scientists remain cautious. Still, magma pockets slowly warming buried ice could create temporary pockets of liquid water beneath the frozen crust. Rather than a lifeless stone museum, Mars now looks like a planet still humming softly beneath the surface.',
          '',
          '28. Why did many scientists previously consider Mars geologically inactive?',
          'A. It is much smaller and colder than Earth.',
          'B. No spacecraft had ever landed near its equator.',
          'C. It lacks Earth-like moving plates that drive quakes.',
          'D. Its surface dust prevents instruments from detecting waves.',
          '29. How did researchers confirm the Cerberus Fossae quakes were not caused by impacts?',
          'A. By examining rock samples brought back to Earth.',
          'B. By comparing seismic waveforms with orbital imagery.',
          'C. By cleaning dust off the lander’s solar panels remotely.',
          'D. By measuring surface wind speeds around the lander.',
          '30. What does the underlined sentence “In geological time, that is practically yesterday” imply?',
          'A. Mars has changed faster than Earth in recent decades.',
          'B. Volcanic activity on Mars happened relatively recently.',
          'C. Wind erosion on Mars removes ash within a single day.',
          'D. Scientists should update orbital photos every few years.',
          '31. Which of the following is the best title for the text?',
          'A. A Dust-Covered Lander’s Final Mission',
          'B. How Tectonic Plates Shape Rocky Planets',
          'C. Traces of Liquid Water Found on Mars',
          'D. Faint Quakes Reveal a Restless Mars'
        ].join('\n'),
        sentences: [
          {
            id: 's05_03_1',
            en: 'For decades, many textbooks described Mars as a cold, geologically dead world whose volcanoes fell silent hundreds of millions of years ago.',
            zh: '数十年来，许多教科书都将火星描绘成一个寒冷、地质活动停滞的星球，其火山早在数亿年前便已沉寂。',
            highlightWords: ['geologically', 'silent']
          },
          {
            id: 's05_03_2',
            en: 'Before its solar panels were covered by dust, the lander placed an ultra-sensitive seismometer directly onto the Martian soil.',
            zh: '在太阳能电池板被尘埃覆盖之前，着陆器将一台超高灵敏度的地震仪直接放置在火星土壤上。',
            highlightWords: ['sensitive', 'seismometer']
          },
          {
            id: 's05_03_3',
            en: 'To pinpoint what caused those deeper signals, a team at the University of Zurich combined seismic wave timing with high-resolution orbital photographs.',
            zh: '为了精确定位这些深层信号的成因，苏黎世大学的一支科研团队将地震波到达时间与高分辨率轨道影像结合起来分析。',
            highlightWords: ['pinpoint', 'resolution']
          },
          {
            id: 's05_03_4',
            en: 'Their steady, rhythmic waveforms closely matched signals produced on Earth when molten magma pushes upward beneath active volcanic zones.',
            zh: '这些地震波平稳而有节奏的波形，与地球上活火山带下方炽热岩浆向上涌动时产生的信号高度吻合。',
            highlightWords: ['rhythmic', 'molten']
          },
          {
            id: 's05_03_5',
            en: 'Equally surprising were orbital photos showing dark, powdery ash deposits spread unevenly around one fissure—material young enough that wind has not yet erased it, suggesting an eruption occurred within the past 50,000 years.',
            zh: '同样令人惊奇的是，轨道照片显示一条裂缝周围不均匀分布着深色粉状火山灰沉积物——这些物质年轻到尚未被风力抹去，表明过去 5 万年内曾发生过一次喷发。',
            highlightWords: ['deposit', 'erupt']
          },
          {
            id: 's05_03_6',
            en: 'Rather than a lifeless stone museum, Mars now looks like a planet still humming softly beneath the surface.',
            zh: '如今看来，火星绝非一座毫无生气的岩石博物馆，而是一颗地表之下仍在轻声脉动的行星。',
            highlightWords: ['lifeless', 'beneath']
          }
        ],
        vocabNetwork: [
          {
            word: 'trigger',
            phonetic: '/ˈtrɪɡə(r)/',
            textbookRef: '人教版选修二 Unit 3 P28',
            polysemyAndPos: 'v. 触发，引发（trigger frequent earthquakes）；n. 扳机；诱因。',
            wordFamily: 'trigger (v./n.) → triggered (过去式)',
            confusable: { pairs: 'trigger（引发/扳机） vs. target（靶子/目标）', mnemonic: 't-r-i-g-g-e-r 扣动扳机(trigger)一瞬间就“引发”地震或连锁反应。' },
            synonyms: 'spark, provoke, set off, cause',
            antonyms: 'prevent, suppress, halt',
            collocations: 'trigger earthquakes / act as a trigger for'
          },
          {
            word: 'revise',
            phonetic: '/rɪˈvaɪz/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'v. 修正，修订（观念/理论 revise that picture）；温习功课。',
            wordFamily: 'revise (v.) → revision (n. 修订；复习) → revised (adj. 修订版的)',
            confusable: { pairs: 'revise（修订/复习） vs. advise（建议） vs. supervise（监督）', mnemonic: '词根 vis=看：re-再看一遍并修改=修订/复习(revise)；super-从上面看=监督(supervise)。' },
            synonyms: 'amend, update, reconsider, modify',
            antonyms: 'maintain, preserve unchanged',
            collocations: 'revise a theory / revise for an exam'
          },
          {
            word: 'sensitive',
            phonetic: '/ˈsensətɪv/',
            textbookRef: '人教版选修一 Unit 4 P40',
            polysemyAndPos: 'adj. 灵敏的（ultra-sensitive seismometer）；敏感的，体贴善解人意的（be sensitive to）。',
            wordFamily: 'sense (n./v. 感觉) → sensitive (adj.) → sensitivity (n. 灵敏度；敏感)',
            confusable: { pairs: 'sensitive（敏感的/灵敏的） vs. sensible（明智合情理的）', mnemonic: 'sensit-ive 像皮肤一样敏感灵敏；sens-ible 能够用大脑明智判断（a sensible choice）。' },
            synonyms: 'responsive, delicate, perceptive',
            antonyms: 'insensitive, numb, dull',
            collocations: 'be sensitive to / ultra-sensitive instrument'
          },
          {
            word: 'pinpoint',
            phonetic: '/ˈpɪnpɔɪnt/',
            textbookRef: '人教版选修二 Unit 1 P5',
            polysemyAndPos: 'v. 精准定位，准确指出（pinpoint the cause）；adj. 极其精确的。',
            wordFamily: 'pin (大头针) + point (点) → pinpoint (v./adj.)',
            confusable: { pairs: 'pinpoint（精准指出） vs. overlook（忽略） vs. predict（预测）', mnemonic: '用细细的大头针尖(pin+point)扎准地图上的那一个点=精确锁定(pinpoint)。' },
            synonyms: 'locate, identify, spot, determine',
            antonyms: 'miss, overlook, confuse',
            collocations: 'pinpoint the location / pinpoint what caused...'
          },
          {
            word: 'match',
            phonetic: '/mætʃ/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'v. 与……相吻合，匹配（closely matched signals）；比得上；n. 比赛；火柴；相配之物。',
            wordFamily: 'match (v./n.) → matching (adj. 相配的) → unmatched (adj. 无与伦比的)',
            confusable: { pairs: 'match（内在特质匹配） vs. suit（颜色/时间/需求适合） vs. fit（尺寸合适）', mnemonic: '波形数据与地球信号吻合用 match；衣服尺码 fit；颜色款式 suit。' },
            synonyms: 'correspond to, resemble, equal',
            antonyms: 'contradict, differ from',
            collocations: 'closely match / a perfect match'
          },
          {
            word: 'deposit',
            phonetic: '/dɪˈpɒzɪt/',
            textbookRef: '人教版选修三 Unit 3 P30',
            polysemyAndPos: 'n. 沉积物，矿藏（ash deposits）；押金，存款；v. 沉积，存放。',
            wordFamily: 'deposit (n./v.) → deposition (n. 沉积作用)',
            confusable: { pairs: 'deposit（沉积/存款） vs. dispose（处理 dispose of）', mnemonic: 'de-向下 + posit(放置) = 颗粒往下沉淀→沉积物；钱存进银行→存款。' },
            synonyms: 'layer, sediment, accumulation',
            antonyms: 'erosion, withdrawal',
            collocations: 'ash deposits / mineral deposits / leave a deposit'
          },
          {
            word: 'erase',
            phonetic: '/ɪˈreɪz/',
            textbookRef: '人教版必修三 Unit 4 P44',
            polysemyAndPos: 'v. 抹去，擦除（erased by wind）；消除记忆或痕迹。',
            wordFamily: 'erase (v.) → eraser (n. 橡皮擦) → erasure (n. 擦除)',
            confusable: { pairs: 'erase（抹去擦掉） vs. ease（缓解） vs. raise（举起/抚养）', mnemonic: 'eraser 橡皮擦就是用来 erase（抹掉）铅笔痕的。' },
            synonyms: 'wipe out, remove, eliminate',
            antonyms: 'preserve, record, engrave',
            collocations: 'erase traces / erase the memory of'
          },
          {
            word: 'cautious',
            phonetic: '/ˈkɔːʃəs/',
            textbookRef: '人教版选修二 Unit 1 P8',
            polysemyAndPos: 'adj. 谨慎的，审慎的（Scientists remain cautious 科学家态度高频考查词！）。',
            wordFamily: 'caution (n. 谨慎 v. 警告) → cautious (adj.) → cautiously (adv.)',
            confusable: { pairs: 'cautious（审慎的） vs. curious（好奇的） vs. conscious（有意识的）', mnemonic: 'caut-小心（Look out! 谐音近 caution）→ cautious 小心谨慎的。' },
            synonyms: 'careful, prudent, guarded',
            antonyms: 'reckless, careless, hasty',
            collocations: 'remain cautious about / take a cautious approach'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_03_syn1',
            sentence: 'For decades, many textbooks described Mars as a cold, geologically dead world whose volcanoes fell silent hundreds of millions of years ago.',
            zh: '数十年来，许多教科书都将火星描绘成一个寒冷、地质活动停滞的星球，其火山早在数亿年前便已沉寂。',
            segments: [
              { text: 'For decades,', role: 'modifier', label: '时间状语' },
              { text: 'many textbooks described Mars as a cold, geologically dead world', role: 'trunk', label: '主干：主语+谓语+宾语+as宾补' },
              { text: 'whose volcanoes fell silent hundreds of millions of years ago.', role: 'modifier', label: 'whose引导的定语从句(修饰 world)' }
            ],
            trunkSummary: 'many textbooks described Mars as a dead world.',
            modifierSummary: 'whose 在定语从句中充当定语（the world’s volcanoes），修饰先行词 world；fall silent 为系表结构。',
            gaokaoGrammarPoint: '【语法填空必考】1) describe... as... 把……描绘为；2) 先行词是物 world，从句缺定语表示“它的火山”，必须用关系代词 whose！',
            miniDrill: {
              prompt: '真题迁移微练：Scientists are studying a distant plain ____ surface shows signs of recent volcanic activity.',
              answer: 'whose',
              tip: 'plain’s surface = whose surface，关系词在从句中作定语修饰名词 surface，无论先行词是人还是物都填 whose。'
            }
          },
          {
            id: 's05_03_syn2',
            sentence: 'Equally surprising were orbital photos showing dark, powdery ash deposits spread unevenly around one fissure—material young enough that wind has not yet erased it, suggesting an eruption occurred within the past 50,000 years.',
            zh: '同样令人惊奇的是，轨道照片显示一条裂缝周围不均匀分布着深色粉状火山灰沉积物——这些物质年轻到尚未被风力抹去，表明过去 5 万年内曾发生过一次喷发。',
            segments: [
              { text: 'Equally surprising were', role: 'trunk', label: '全部倒装：表语提前+系动词' },
              { text: 'orbital photos', role: 'trunk', label: '主语(复数名词，决定动词用 were)' },
              { text: 'showing dark, powdery ash deposits spread unevenly around one fissure', role: 'modifier', label: '现在分词定语+过去分词后置定语' },
              { text: '—material young enough that wind has not yet erased it, suggesting an eruption occurred within the past 50,000 years.', role: 'modifier', label: '同位语+现在分词表“表明……”' }
            ],
            trunkSummary: 'Orbital photos were equally surprising.',
            modifierSummary: '表语 Equally surprising 置于句首引发全部倒装，真正主语是复数 orbital photos，故谓语用 were。',
            gaokaoGrammarPoint: '【语法填空压轴考点】全部倒装主谓一致：看到形容词短语放句首（Equally surprising...），立刻往后找真正主语（photos）确定单复数！',
            miniDrill: {
              prompt: '真题迁移微练：Equally important ____ (be) the subtle signals recorded deep beneath the crust.',
              answer: 'are',
              tip: '主语是后面的复数 signals（一般现在时），全部倒装句谓语动词用 are。'
            }
          }
        ],
        questions: [
          {
            qNo: 28, score: 2.5, typeTag: '因果细节 · 科学背景',
            stem: '28. Why did many scientists previously consider Mars geologically inactive?',
            options: ['A. It is much smaller and colder than Earth.', 'B. No spacecraft had ever landed near its equator.', 'C. It lacks Earth-like moving plates that drive quakes.', 'D. Its surface dust prevents instruments from detecting waves.'],
            answer: 'C',
            evidenceQuote: 'Unlike Earth, Mars has no shifting tectonic plates colliding to build mountains or trigger frequent earthquakes.',
            paraphraseMap: 'no shifting tectonic plates（没有移动的构造板块） ⇄ C. lacks Earth-like moving plates that drive quakes',
            distractors: 'A. 原文只提 cold，未以“体积更小”作为地质沉寂的原因；B. 着陆器降落赤道附近只是本次新发现契机，非过去误判原因；D. 尘埃覆盖电池板发生在工作四年后。',
            analysis: '第一段通过与地球对比点明，科学家以往认为火星地质静止是因为它没有像地球那样不断碰撞、引发频繁地震的活动板块（shifting tectonic plates），故选 C。'
          },
          {
            qNo: 29, score: 2.5, typeTag: '科学方法 · 证据比对',
            stem: '29. How did researchers confirm the Cerberus Fossae quakes were not caused by impacts?',
            options: ['A. By examining rock samples brought back to Earth.', 'B. By comparing seismic waveforms with orbital imagery.', 'C. By cleaning dust off the lander’s solar panels remotely.', 'D. By measuring surface wind speeds around the lander.'],
            answer: 'B',
            evidenceQuote: 'combined seismic wave timing with high-resolution orbital photographs... lacked impact marks on satellite images. Their steady, rhythmic waveforms closely matched signals produced on Earth when molten magma pushes upward...',
            paraphraseMap: 'waveforms + orbital photographs / satellite images ⇄ B. comparing seismic waveforms with orbital imagery',
            distractors: 'A. 尚未将火星岩石样本带回地球检验；C. 原文未提及远程清理尘埃；D. 测量风速并未用于排查撞击成因。',
            analysis: '第三段明确指出苏黎世大学团队将地震波波形及时间（seismic waveforms）与高分辨率轨道卫星影像（orbital photographs）结合比对，排除了陨石撞击坑并确认岩浆活动波形特征，故选 B。'
          },
          {
            qNo: 30, score: 2.5, typeTag: '句意推断 · 修辞理解',
            stem: '30. What does the underlined sentence “In geological time, that is practically yesterday” imply?',
            options: ['A. Mars has changed faster than Earth in recent decades.', 'B. Volcanic activity on Mars happened relatively recently.', 'C. Wind erosion on Mars removes ash within a single day.', 'D. Scientists should update orbital photos every few years.'],
            answer: 'B',
            evidenceQuote: 'suggesting an eruption occurred within the past 50,000 years. In geological time, that is practically yesterday.',
            paraphraseMap: '在以亿年计的地质尺度中，5万年前的喷发“几乎就像昨天发生一样” ⇄ B. Volcanic activity on Mars happened relatively recently',
            distractors: 'A. 拿火星变化速度和地球比较属于无中生有；C. 字面误解 yesterday，风力至今尚未吹散火山灰；D. 更新卫星照片偏离文意。',
            analysis: '该句承接“过去5万年内曾发生喷发”，相对于第一段“数亿年前沉寂”的旧观点，5万年在地质时间尺度上极为晚近，故选 B。'
          },
          {
            qNo: 31, score: 2.5, typeTag: '标题归纳 · 主旨概括',
            stem: '31. Which of the following is the best title for the text?',
            options: ['A. A Dust-Covered Lander’s Final Mission', 'B. How Tectonic Plates Shape Rocky Planets', 'C. Traces of Liquid Water Found on Mars', 'D. Faint Quakes Reveal a Restless Mars'],
            answer: 'D',
            evidenceQuote: 'Rather than a lifeless stone museum, Mars now looks like a planet still humming softly beneath the surface.',
            paraphraseMap: 'more than 1,300 faint vibrations + planet still humming softly beneath the surface ⇄ D. Faint Quakes Reveal a Restless Mars',
            distractors: 'A. 仅局部提及电池板落灰，未涵盖深层岩浆与火山灰主旨；B. 火星恰恰没有地球式构造板块；C. 地下液态水只是末段谨慎推测（could create），并非“已发现痕迹”。',
            analysis: '全文围绕着陆器探测到的微弱“火星震”揭示火星地下岩浆仍在活动、打破“死寂星球”旧认知展开，D 项“微弱震动揭示仍躁动的火星”精准概括全篇。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 科研探索迁移 1',
            source: '高灵敏度探测器不仅拓展了人类认知的边界，也为深空探测奠定了坚实基础。',
            reference: 'Ultra-sensitive detectors not only push back the boundaries of human knowledge, but also lay a solid foundation for deep-space exploration.',
            keyPoints: [{ label: 'push back the boundaries / lay a solid foundation', patterns: ['boundaries of human knowledge', 'lay a solid foundation'] }]
          },
          {
            directionLabel: '汉译英 · 科研探索迁移 2',
            source: '科研人员将不懈努力，通过持续观测来验证这一大胆假说。',
            reference: 'Researchers will work relentlessly to verify this bold assumption through continuous observation.',
            keyPoints: [{ label: 'work relentlessly / verify', patterns: ['relentlessly', 'verify'] }]
          }
        ]
      },

      // ==================== SET 05 · 04 Reading D (wildlife_biodiversity) ====================
      {
        q_id: 'qb_en_hb_s05_04',
        sectionKey: 'reading_d',
        topicKey: 'wildlife_biodiversity',
        title: '顶级捕食者消失如何重塑河流地貌（湖北模拟卷五 D篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Walk beside an unfamiliar mountain stream, and you may assume its shape is carved solely by rock, gravity, and rainfall. Yet ecologists increasingly point out that invisible food webs also sculpt riverbanks—and removing top predators can physically alter the course of water.',
          'Consider what researchers have documented across temperate river valleys after wolves or river otters vanished in the twentieth century. Without predators patrolling the open meadows, large plant-eaters such as elk lingered fearlessly along streamsides for months at a time. They stripped young willows and cottonwoods down to bare stems before saplings could anchor the soil. Over several summers, root networks thinned out. When spring snowmelt surged, unprotected riverbanks crumbled into the current, turning narrow, shaded channels into wide, shallow, sun-baked flats too warm for cold-water trout.',
          'Biologists call this chain reaction a trophic cascade: a top-down shift in which changes at the peak of the food chain ripple downward to reshape plants, soils, and even water temperature. In several protected parks where predators gradually returned, elk kept moving rather than camping beside open banks. Young trees shot up within a decade, stabilizing loose mud, cooling the water with shade, and inviting beavers back to build ponds that slowed seasonal floods.',
          'Still, conservation scholars warn against treating predator reintroduction as an instant ecological miracle. In heavily farmed valleys, concrete levees, dam schedules, and warming air temperatures often exert stronger control over rivers than wildlife alone ever could. Moreover, bringing wolves back near family ranches carries real social costs unless governments fund livestock protection, compensate losses fairly, and listen to rural communities.',
          'The lesson is neither romantic nor simple: rivers remember the creatures that walk their banks, yet restoring healthy ecosystems demands pairing ecological science with patient respect for the people living alongside them.',
          '',
          '32. What happens to a river when elk graze continuously along its banks?',
          'A. Tree roots grow deeper to reach groundwater.',
          'B. Soil erosion widens and warms the stream.',
          'C. Cold-water trout gain more shaded hiding spots.',
          'D. Beavers build more dams to block snowmelt.',
          '33. Why does the author mention “concrete levees” and “dam schedules” in paragraph 4?',
          'A. To praise human engineering for preventing spring floods.',
          'B. To prove that predators cannot survive in farmed valleys.',
          'C. To show that reintroducing predators has limits in human-altered areas.',
          'D. To argue that dams cool river water more effectively than trees.',
          '34. What does the author think is essential when reintroducing wolves near ranches?',
          'A. Relocating ranches away from river valleys.',
          'B. Addressing local farmers’ practical concerns.',
          'C. Relying solely on park ecologists to manage cattle.',
          'D. Fencing off entire streams to keep wild elk out.',
          '35. What is the author’s overall attitude toward predator reintroduction?',
          'A. Cautiously supportive.',
          'B. Strongly skeptical.',
          'C. Completely indifferent.',
          'D. Overly optimistic.'
        ].join('\n'),
        sentences: [
          {
            id: 's05_04_1',
            en: 'Yet ecologists increasingly point out that invisible food webs also sculpt riverbanks—and removing top predators can physically alter the course of water.',
            zh: '然而，生态学家日益指出，看不见的食物网同样在塑造河岸——移除顶级捕食者甚至能在物理层面上改变水流走向。',
            highlightWords: ['ecologist', 'predator', 'alter']
          },
          {
            id: 's05_04_2',
            en: 'Without predators patrolling the open meadows, large plant-eaters such as elk lingered fearlessly along streamsides for months at a time.',
            zh: '没有捕食者在开阔草甸巡游后，马鹿等大型食草动物便毫无顾忌地在溪畔一连逗留数月。',
            highlightWords: ['patrol', 'linger']
          },
          {
            id: 's05_04_3',
            en: 'When spring snowmelt surged, unprotected riverbanks crumbled into the current, turning narrow, shaded channels into wide, shallow, sun-baked flats too warm for cold-water trout.',
            zh: '当春季融雪暴涨时，失去根系保护的河岸纷纷坍塌入水，把原本窄而阴凉的河道变成宽阔、浅平、烈日暴晒的滩涂，水温过高令冷水鳟鱼难以栖息。',
            highlightWords: ['surge', 'crumble', 'shallow']
          },
          {
            id: 's05_04_4',
            en: 'In several protected parks where predators gradually returned, elk kept moving rather than camping beside open banks.',
            zh: '在几个捕食者逐步回归的自然保护区里，马鹿开始不断迁徙移动，而不再长期盘踞在裸露河岸边啃食。',
            highlightWords: ['gradually']
          },
          {
            id: 's05_04_5',
            en: 'Moreover, bringing wolves back near family ranches carries real social costs unless governments fund livestock protection, compensate losses fairly, and listen to rural communities.',
            zh: '此外，将狼群引回家庭牧场附近会带来现实的社会成本，除非政府出资保护牲畜、公平赔偿损失并认真倾听乡村社区的声音。',
            highlightWords: ['compensate', 'rural']
          },
          {
            id: 's05_04_6',
            en: 'The lesson is neither romantic nor simple: rivers remember the creatures that walk their banks, yet restoring healthy ecosystems demands pairing ecological science with patient respect for the people living alongside them.',
            zh: '其中的启示既不浪漫也不简单：河流铭记着曾在岸边行走的生灵，但修复健康的生态系统必须将生态科学与对周边居民的耐心尊重结合起来。',
            highlightWords: ['restore', 'demand']
          }
        ],
        vocabNetwork: [
          {
            word: 'predator',
            phonetic: '/ˈpredətə(r)/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'n. 捕食者，食肉动物（apex/top predator 顶级捕食者）。',
            wordFamily: 'prey (n. 猎物 v. 捕食) ↔ predator (n. 捕食者) → predatory (adj. 掠夺性的)',
            confusable: { pairs: 'predator（捕食者） vs. prey（猎物）', mnemonic: 'pred-抢在前面抓别人=捕食者；prey 短词被吃掉=猎物。' },
            synonyms: 'hunter, carnivore',
            antonyms: 'prey, victim',
            collocations: 'top predator / natural predator / predator-prey balance'
          },
          {
            word: 'alter',
            phonetic: '/ˈɔːltə(r)/',
            textbookRef: '人教版选修三 Unit 3 P27',
            polysemyAndPos: 'v. 改变，改动（alter the course of water）；修改衣服尺寸。',
            wordFamily: 'alter (v.) → alteration (n. 改变) → alternative (n./adj. 替代的)',
            confusable: { pairs: 'alter（v. 局部改变） vs. altar（n. 祭坛） vs. alert（adj. 警觉的）', mnemonic: 'alter 里是 er（改变者），altar 里两个 a 像对称的祭坛。' },
            synonyms: 'modify, transform, reshape, shift',
            antonyms: 'preserve, keep, maintain',
            collocations: 'alter the course of / fundamentally alter'
          },
          {
            word: 'linger',
            phonetic: '/ˈlɪŋɡə(r)/',
            textbookRef: '人教版选修四 Unit 1 P8',
            polysemyAndPos: 'v. 逗留，流连（lingered along streamsides）；（气味/记忆/病痛）久久不散。',
            wordFamily: 'linger (v.) → lingering (adj. 持久不散的)',
            confusable: { pairs: 'linger（流连拖延） vs. wander（漫步游荡） vs. lounge（懒散躺卧）', mnemonic: 'long→linger，时间拉长(long)不肯离开就是逗留(linger)。' },
            synonyms: 'stay, remain, loiter, hang around',
            antonyms: 'rush, depart, flee',
            collocations: 'linger along / lingering smell / linger in one’s memory'
          },
          {
            word: 'crumble',
            phonetic: '/ˈkrʌmbl/',
            textbookRef: '人教版必修一 Unit 4 P51',
            polysemyAndPos: 'v. 坍塌，碎裂（riverbanks crumbled）；（希望/体系）瓦解崩溃。',
            wordFamily: 'crumb (n. 面包屑) → crumble (v. 碎成屑；坍塌)',
            confusable: { pairs: 'crumble（碎裂坍塌） vs. tumble（跌倒翻滚） vs. stumble（绊倒）', mnemonic: 'crumb 是面包渣，加上 le 就是“碎成渣坍塌”(crumble)。' },
            synonyms: 'collapse, break down, erode',
            antonyms: 'solidify, strengthen, hold together',
            collocations: 'crumble into the river / crumble under pressure'
          },
          {
            word: 'shallow',
            phonetic: '/ˈʃæləʊ/',
            textbookRef: '人教版选修二 Unit 3 P29',
            polysemyAndPos: 'adj. 浅的（shallow flats）；肤浅的（shallow thinking）；v. 变浅；n. 浅滩。',
            wordFamily: 'shallow (adj./n.) → shallowly (adv.) → shallowness (n. 浅薄)',
            confusable: { pairs: 'shallow（浅的） vs. narrow（窄的） vs. shadow（阴影）', mnemonic: 'sh-all-ow 水面“全都能一眼看穿”=浅的(shallow)。' },
            synonyms: 'superficial, surface-level, low',
            antonyms: 'deep, profound',
            collocations: 'wide and shallow / shallow waters / shallow understanding'
          },
          {
            word: 'stabilize',
            phonetic: '/ˈsteɪbəlaɪz/',
            textbookRef: '人教版选修三 Unit 3 P32',
            polysemyAndPos: 'v. 使稳固，稳定（stabilizing loose mud 稳固松散泥土）。',
            wordFamily: 'stable (adj. 稳定的) → stability (n. 稳定性) → stabilize (v.)',
            confusable: { pairs: 'stabilize（使稳定） vs. specialize（专攻） vs. standardize（标准化）', mnemonic: 'stable(稳固)+-ize(使动)=使稳定稳固(stabilize)。' },
            synonyms: 'secure, steady, anchor, reinforce',
            antonyms: 'destabilize, unsettle, weaken',
            collocations: 'stabilize soil / stabilize temperatures'
          },
          {
            word: 'exert',
            phonetic: '/ɪɡˈzɜːt/',
            textbookRef: '人教版选修一 Unit 5 P51',
            polysemyAndPos: 'v. 施加（影响/控制 exert stronger control over）；竭尽全力（exert oneself）。',
            wordFamily: 'exert (v.) → exertion (n. 费力；运用)',
            confusable: { pairs: 'exert（施加影响） vs. insert（插入） vs. desert（抛弃/沙漠）', mnemonic: 'ex-(向外)+ert(用力)=向外施加控制或影响(exert control/influence)。' },
            synonyms: 'exercise, apply, wield',
            antonyms: 'withhold, relax',
            collocations: 'exert control over / exert influence on / exert oneself'
          },
          {
            word: 'compensate',
            phonetic: '/ˈkɒmpenseɪt/',
            textbookRef: '人教版选修四 Unit 3 P31',
            polysemyAndPos: 'v. 赔偿，弥补（compensate losses fairly；compensate for 弥补……）。',
            wordFamily: 'compensate (v.) → compensation (n. 赔偿金；补偿)',
            confusable: { pairs: 'compensate（赔偿/弥补） vs. compete（竞争） vs. complete（完成）', mnemonic: 'com-(共同)+pens(称重/付钱，同 expense)=花钱填平亏空=赔偿弥补(compensate)。' },
            synonyms: 'reimburse, repay, make up for',
            antonyms: 'deprive, penalize, forfeit',
            collocations: 'compensate for losses / fair compensation'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_04_syn1',
            sentence: 'When spring snowmelt surged, unprotected riverbanks crumbled into the current, turning narrow, shaded channels into wide, shallow, sun-baked flats too warm for cold-water trout.',
            zh: '当春季融雪暴涨时，失去根系保护的河岸纷纷坍塌入水，把原本窄而阴凉的河道变成宽阔、浅平、烈日暴晒的滩涂，水温过高令冷水鳟鱼难以栖息。',
            segments: [
              { text: 'When spring snowmelt surged,', role: 'modifier', label: '时间状语从句' },
              { text: 'unprotected riverbanks crumbled into the current,', role: 'trunk', label: '主干：主语+谓语+状语' },
              { text: 'turning narrow, shaded channels into wide, shallow, sun-baked flats', role: 'modifier', label: '现在分词短语作自然结果状语(turn A into B)' },
              { text: 'too warm for cold-water trout.', role: 'modifier', label: '形容词短语作后置定语(too... for... 太……以至于不适合)' }
            ],
            trunkSummary: 'unprotected riverbanks crumbled into the current.',
            modifierSummary: 'turning... into... 精准串联因果链条，too warm for... 后置修饰 flats。',
            gaokaoGrammarPoint: '【阅读细节+语法填空】1) turn A into B；2) current 熟词生义“水流，激流”；3) 现在分词 turning 表自然恶果。',
            miniDrill: {
              prompt: '真题迁移微练：Without willow roots holding the mud, heavy rains wash away soil, ____ (turn) clear streams muddy.',
              answer: 'turning',
              tip: '主句已有谓语 wash away，逗号后无连词且表顺承结果，填现在分词 turning。'
            }
          },
          {
            id: 's05_04_syn2',
            sentence: 'Moreover, bringing wolves back near family ranches carries real social costs unless governments fund livestock protection, compensate losses fairly, and listen to rural communities.',
            zh: '此外，将狼群引回家庭牧场附近会带来现实的社会成本，除非政府出资保护牲畜、公平赔偿损失并认真倾听乡村社区的声音。',
            segments: [
              { text: 'Moreover,', role: 'modifier', label: '递进副词' },
              { text: 'bringing wolves back near family ranches', role: 'trunk', label: '主干：动名词短语作主语' },
              { text: 'carries real social costs', role: 'trunk', label: '主干：单数谓语+宾语' },
              { text: 'unless governments fund livestock protection, compensate losses fairly, and listen to rural communities.', role: 'modifier', label: 'unless 条件状语从句(含三项并列谓语)' }
            ],
            trunkSummary: 'bringing wolves back carries real social costs.',
            modifierSummary: '动名词短语作主语谓语用三单 carries；unless 从句中 A, B, and C 三动词平行并列。',
            gaokaoGrammarPoint: '【写作+语法双核心】1) 单个动名词短语作主语谓语用单数；2) unless (= if... not) 引导真实条件状语从句，从句用一般现在时代替将来时。',
            miniDrill: {
              prompt: '真题迁移微练：Restoring top predators ____ (require) both scientific research and fair support for local farmers.',
              answer: 'requires',
              tip: '动名词短语 Restoring top predators 作主语，谓语动词必须用第三人称单数 requires。'
            }
          }
        ],
        questions: [
          {
            qNo: 32, score: 2.5, typeTag: '因果细节 · 生态链条',
            stem: '32. What happens to a river when elk graze continuously along its banks?',
            options: ['A. Tree roots grow deeper to reach groundwater.', 'B. Soil erosion widens and warms the stream.', 'C. Cold-water trout gain more shaded hiding spots.', 'D. Beavers build more dams to block snowmelt.'],
            answer: 'B',
            evidenceQuote: 'Over several summers, root networks thinned out. When spring snowmelt surged, unprotected riverbanks crumbled into the current, turning narrow, shaded channels into wide, shallow, sun-baked flats too warm for cold-water trout.',
            paraphraseMap: 'root networks thinned out + riverbanks crumbled + wide, shallow, sun-baked flats too warm ⇄ B. Soil erosion widens and warms the stream',
            distractors: 'A. 根系变稀疏而非扎得更深；C. 遮荫减少且水温升高不利于冷水鳟鱼；D. 河狸是在捕食者回归、幼树长起之后才回来的，而非过度啃食时期。',
            analysis: '第二段描述马鹿长期啃食嫩柳与杨树导致根系稀疏，融雪冲垮河岸（水土流失），最终使河道变宽变浅且水温升高，故选 B。'
          },
          {
            qNo: 33, score: 2.5, typeTag: '写作意图 · 例证作用',
            stem: '33. Why does the author mention “concrete levees” and “dam schedules” in paragraph 4?',
            options: ['A. To praise human engineering for preventing spring floods.', 'B. To prove that predators cannot survive in farmed valleys.', 'C. To show that reintroducing predators has limits in human-altered areas.', 'D. To argue that dams cool river water more effectively than trees.'],
            answer: 'C',
            evidenceQuote: 'Still, conservation scholars warn against treating predator reintroduction as an instant ecological miracle. In heavily farmed valleys, concrete levees, dam schedules, and warming air temperatures often exert stronger control over rivers than wildlife alone ever could.',
            paraphraseMap: 'warn against treating predator reintroduction as an instant miracle + exert stronger control over rivers than wildlife alone ⇄ C. reintroducing predators has limits in human-altered areas',
            distractors: 'A. 作者并未赞扬堤坝工程防洪，而是将其作为人类强力干预因素；B. 未证明捕食者无法存活，而是说其对河道的主导力有限；D. 文中未对比大坝与树木哪个降温更强。',
            analysis: '第四段首句提示学者警告不要把重引入捕食者当成“万能生态奇迹”，紧接着用混凝土堤岸与大坝调度说明在人类高度改造的农耕河谷中，重引入野生动物的作用存在局限，故选 C。'
          },
          {
            qNo: 34, score: 2.5, typeTag: '细节推理 · 政策条件',
            stem: '34. What does the author think is essential when reintroducing wolves near ranches?',
            options: ['A. Relocating ranches away from river valleys.', 'B. Addressing local farmers’ practical concerns.', 'C. Relying solely on park ecologists to manage cattle.', 'D. Fencing off entire streams to keep wild elk out.'],
            answer: 'B',
            evidenceQuote: 'Moreover, bringing wolves back near family ranches carries real social costs unless governments fund livestock protection, compensate losses fairly, and listen to rural communities.',
            paraphraseMap: 'fund livestock protection, compensate losses fairly, and listen to rural communities ⇄ B. Addressing local farmers’ practical concerns',
            distractors: 'A. 搬迁牧场无中生有；C. 仅靠公园生态学家管牛与“倾听乡村社区”相反；D. 用围栏隔绝整条河流未提及。',
            analysis: '第四段末句及第五段明确指出，除非政府资助牲畜防护、公平赔偿损失并倾听牧民/乡村社区诉求（即解决当地农户的实际关切），否则恢复生态难以持续，故选 B。'
          },
          {
            qNo: 35, score: 2.5, typeTag: '态度观点 · 议论文思辨',
            stem: '35. What is the author’s overall attitude toward predator reintroduction?',
            options: ['A. Cautiously supportive.', 'B. Strongly skeptical.', 'C. Completely indifferent.', 'D. Overly optimistic.'],
            answer: 'A',
            evidenceQuote: 'In several protected parks where predators gradually returned... Young trees shot up within a decade... Still, conservation scholars warn against treating predator reintroduction as an instant ecological miracle... demands pairing ecological science with patient respect for the people living alongside them.',
            paraphraseMap: '肯定保护区生态修复成效 + 同时冷静指出人类流域局限与牧民补偿条件 ⇄ A. Cautiously supportive（审慎支持）',
            distractors: 'B. 强烈怀疑忽视了第三段正面成效；C. 毫不关心错误；D. 盲目乐观与“neither romantic nor simple”相悖。',
            analysis: '作者既通过营养级联案例肯定了捕食者回归对河流修复的积极价值，又客观警示其局限与社会成本、强调科学需与社区共治并行，态度为审慎支持，故选 A。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 生物多样性迁移 1',
            source: '修复湿地生态系统不仅能防止水土流失，还能帮助野生动物与人类和谐共生。',
            reference: 'Restoring wetland ecosystems not only prevents soil erosion, but also helps wildlife coexist harmoniously with humans.',
            keyPoints: [{ label: 'restore / coexist harmoniously', patterns: ['restoring', 'coexist'] }]
          },
          {
            directionLabel: '汉译英 · 生物多样性迁移 2',
            source: '只有把生态科学与对当地社区的尊重结合起来，保护项目才能长久。',
            reference: 'Only by pairing ecological science with respect for local communities can conservation projects last.',
            keyPoints: [{ label: 'conservation / ecological', patterns: ['ecological', 'conservation'] }]
          }
        ]
      },

      // ==================== SET 05 · 05 7-choose-5 (charity_community) ====================
      {
        q_id: 'qb_en_hb_s05_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'charity_community',
        title: '如何在社区搭建微型种子共享图书馆（湖北模拟卷五 七选五）',
        optionsPool: [
          'A. Keep the borrowing rules simple and inviting.',
          'B. Always sell rare seeds online to cover wooden box repairs.',
          'C. Pick a dry, shaded spot that neighbors pass every day.',
          'D. Start by collecting easy-to-grow, open-pollinated seeds.',
          'E. This explains why modern supermarkets stopped selling flower bulbs.',
          'F. Over a single season, a tiny wooden cabinet can connect dozens of balconies.',
          'G. Ask experienced gardeners in the building to host a quick weekend swap.'
        ],
        stem_text: [
          '阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。',
          'How to Start a Micro-Seed Library in Your Neighborhood',
          'You do not need a large community garden to get neighbors excited about growing food and flowers. A shoebox-sized seed cabinet—filled with small paper packets people can borrow and replace—works just as well. ___36___ Here is a practical way to launch one on your block.',
          'Choose a spot with steady foot traffic and shelter. A hallway entrance, a community noticeboard, or a friendly café porch makes an ideal home for a weatherproof wooden box. ___37___ Sunlight and damp air quickly ruin seed quality, so add a small overhang or tight-fitting door.',
          '___38___ Cherry tomatoes, marigolds, green beans, and basil are forgiving choices for beginners. Unlike commercial hybrids, open-pollinated varieties produce seeds that grow true to the parent plant next spring. Pack them in labeled paper envelopes showing the plant name, harvest month, and sunlight needs.',
          '___39___ Skip complicated sign-out forms or late fees. A tiny notebook tied to a pencil is plenty for neighbors to jot down what they took and share growing notes. Encourage borrowers to return a handful of dried seeds at the end of the harvest if their plants succeed—and reassure them there is no penalty if a crop fails.',
          'Build momentum with seasonal gatherings. ___40___ Trading tips over homemade iced tea turns a silent wooden box into a warm meeting place where newcomers learn from longtime residents and spare seedlings never go to waste.',
          '',
          'A. Keep the borrowing rules simple and inviting.',
          'B. Always sell rare seeds online to cover wooden box repairs.',
          'C. Pick a dry, shaded spot that neighbors pass every day.',
          'D. Start by collecting easy-to-grow, open-pollinated seeds.',
          'E. This explains why modern supermarkets stopped selling flower bulbs.',
          'F. Over a single season, a tiny wooden cabinet can connect dozens of balconies.',
          'G. Ask experienced gardeners in the building to host a quick weekend swap.'
        ].join('\n'),
        sentences: [
          {
            id: 's05_05_1',
            en: 'You do not need a large community garden to get neighbors excited about growing food and flowers.',
            zh: '你不需要拥有一片大型社区花园，也能激起邻里种植蔬果与花卉的热情。',
            highlightWords: ['community']
          },
          {
            id: 's05_05_2',
            en: 'A shoebox-sized seed cabinet—filled with small paper packets people can borrow and replace—works just as well. [36] Here is a practical way to launch one on your block.',
            zh: '一个鞋盒大小的种子柜——里面装满大家可借可还的小纸包——同样行之有效。[36] 下面是在你所在街区启动微型种子库的一套实用方法。',
            highlightWords: ['cabinet', 'launch']
          },
          {
            id: 's05_05_3',
            en: 'Choose a spot with steady foot traffic and shelter. [37] Sunlight and damp air quickly ruin seed quality, so add a small overhang or tight-fitting door.',
            zh: '选择一个日常人流稳定且能遮风挡雨的地方。[37] 日晒与潮湿空气会很快破坏种子发芽率，因此要加上小挑檐或严实的柜门。',
            highlightWords: ['damp', 'ruin']
          },
          {
            id: 's05_05_4',
            en: '[38] Unlike commercial hybrids, open-pollinated varieties produce seeds that grow true to the parent plant next spring.',
            zh: '[38] 与商业杂交品种不同，自然授粉品种结出的种子来年春天种下后能保持母本的优良性状。',
            highlightWords: ['variety', 'hybrid']
          },
          {
            id: 's05_05_5',
            en: '[39] Skip complicated sign-out forms or late fees. A tiny notebook tied to a pencil is plenty for neighbors to jot down what they took and share growing notes.',
            zh: '[39] 省去繁琐的登记表或逾期罚款。用绳子栓支铅笔的小笔记本就足够邻居记下拿走的种子并分享种植心得。',
            highlightWords: ['complicated', 'penalty']
          },
          {
            id: 's05_05_6',
            en: 'Build momentum with seasonal gatherings. [40] Trading tips over homemade iced tea turns a silent wooden box into a warm meeting place where newcomers learn from longtime residents and spare seedlings never go to waste.',
            zh: '[40] 通过季节性聚会延续社区热度。[40] 一边喝着自制冰茶一边交流种植窍门，能让静默的木柜变成温暖的邻里汇合点，新住户能向老街坊取经，多余的幼苗也不会白白浪费。',
            highlightWords: ['momentum', 'resident']
          }
        ],
        vocabNetwork: [
          {
            word: 'launch',
            phonetic: '/lɔːntʃ/',
            textbookRef: '人教版必修三 Unit 4 P40',
            polysemyAndPos: 'v. 启动，发起（launch a project/seed library）；发射（航天器）；上市。',
            wordFamily: 'launch (v./n.) → launcher (n. 发射器；发起者)',
            confusable: { pairs: 'launch（发起/发射） vs. lunch（午餐）', mnemonic: 'a-u 像火箭发射喷出的火焰(launch)，中间没 a 是吃午饭(lunch)。' },
            synonyms: 'initiate, start, set up, kick off',
            antonyms: 'halt, terminate, close down',
            collocations: 'launch a project / launch a campaign'
          },
          {
            word: 'damp',
            phonetic: '/dæmp/',
            textbookRef: '人教版选修二 Unit 4 P39',
            polysemyAndPos: 'adj. 微湿的，潮湿的（damp air）；v. 抑制，使沮丧（dampen enthusiasm）。',
            wordFamily: 'damp (adj./n./v.) → dampen (v. 弄湿；泼冷水) → dampness (n. 潮湿)',
            confusable: { pairs: 'damp（阴冷微湿） vs. dump（倾倒垃圾）', mnemonic: 'a 像小水滴浸在空气里=潮湿(damp)；u 像垃圾桶=倾倒(dump)。' },
            synonyms: 'moist, humid, wet',
            antonyms: 'dry, arid, parched',
            collocations: 'damp air / damp cloth / put a dampener on'
          },
          {
            word: 'variety',
            phonetic: '/vəˈraɪəti/',
            textbookRef: '人教版必修一 Unit 5 P62',
            polysemyAndPos: 'n. ① 植物/生物“品种”（open-pollinated varieties）；② 多样化，种类（a variety of）。',
            wordFamily: 'vary (v. 变化) → various (adj. 各种各样的) → variety (n.)',
            confusable: { pairs: 'a variety of + 复数名（许多种） vs. the variety of（……的多样性）', mnemonic: '记住复数主谓一致：A variety of seeds ARE stored...；The variety of seeds IS amazing.' },
            synonyms: 'breed, strain, assortment, diversity',
            antonyms: 'uniformity, sameness',
            collocations: 'a wide variety of / plant varieties'
          },
          {
            word: 'complicated',
            phonetic: '/ˈkɒmplɪkeɪtɪd/',
            textbookRef: '人教版选修一 Unit 2 P18',
            polysemyAndPos: 'adj. 复杂的，难懂的（complicated sign-out forms）。',
            wordFamily: 'complicate (v. 使复杂化) → complicated (adj.) → complication (n. 并发症；复杂情况)',
            confusable: { pairs: 'complicated（复杂的） vs. complete（完整的）', mnemonic: 'com-一起 + plic(折叠，同 duplicate) = 折了很多层=复杂的(complicated)。' },
            synonyms: 'complex, intricate, involved',
            antonyms: 'simple, straightforward, clear',
            collocations: 'skip complicated forms / become complicated'
          },
          {
            word: 'penalty',
            phonetic: '/ˈpenəlti/',
            textbookRef: '人教版必修二 Unit 3 P32',
            polysemyAndPos: 'n. 惩罚，罚款（no penalty if a crop fails）；【体育】点球，罚球。',
            wordFamily: 'penalize (v. 处罚) → penalty (n.)',
            confusable: { pairs: 'penalty（处罚/点球） vs. plenty（大量 plenty of）', mnemonic: 'penal-惩罚（如 penal code 刑法）→ penalty；plenty 是“充足”。' },
            synonyms: 'fine, punishment, sanction',
            antonyms: 'reward, bonus, prize',
            collocations: 'late penalty / without penalty / penalty kick'
          },
          {
            word: 'momentum',
            phonetic: '/məˈmentəm/',
            textbookRef: '人教版选修四 Unit 2 P19',
            polysemyAndPos: 'n. 势头，推进力，热度（build momentum 积聚热度/推进动力）。',
            wordFamily: 'moment (n. 时刻) → momentous (adj. 重大的) → momentum (n.)',
            confusable: { pairs: 'momentum（发展势头） vs. monument（纪念碑）', mnemonic: 'moment(此刻不断往前推)=发展势头(momentum)；monument 是石头纪念碑。' },
            synonyms: 'drive, impetus, energy, traction',
            antonyms: 'stagnation, slowdown',
            collocations: 'build momentum / gain momentum / lose momentum'
          },
          {
            word: 'resident',
            phonetic: '/ˈrezɪdənt/',
            textbookRef: '人教版必修三 Unit 3 P30',
            polysemyAndPos: 'n. 居民，住户（longtime residents）；adj. 常驻的，居住的。',
            wordFamily: 'reside (v. 居住 reside in) → residence (n. 住宅；居留) → resident (n./adj.) → residential (adj. 住宅区的)',
            confusable: { pairs: 'resident（居民） vs. president（总统/校长）', mnemonic: 're-反复 + sid(坐，同 sit) = 长期安坐居住的人=居民(resident)；pre-坐在最前面=总统/主席(president)。' },
            synonyms: 'inhabitant, local, neighbor, citizen',
            antonyms: 'visitor, tourist, passerby',
            collocations: 'local residents / residential area / reside in'
          },
          {
            word: 'spare',
            phonetic: '/speə(r)/',
            textbookRef: '人教版必修一 Unit 2 P26',
            polysemyAndPos: 'adj. 多余的，备用的（spare seedlings）；空闲的（spare time）；v. 抽出，饶恕，不吝惜（spare no effort）。',
            wordFamily: 'spare (adj./v.) → sparingly (adv. 节俭地)',
            confusable: { pairs: 'spare（备用的/抽出） vs. share（分享） vs. scare（惊吓）', mnemonic: 'sp-are 多出来的备用(spare)；sh-are 共享(share)。' },
            synonyms: 'extra, surplus, leftover',
            antonyms: 'scarce, needed, occupied',
            collocations: 'spare seedlings / in one’s spare time / spare no effort'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_05_syn1',
            sentence: 'A tiny notebook tied to a pencil is plenty for neighbors to jot down what they took and share growing notes.',
            zh: '用绳子拴着支铅笔的小笔记本就足够邻居们记下拿走的种子并分享种植心得。',
            segments: [
              { text: 'A tiny notebook', role: 'trunk', label: '主干：主语' },
              { text: 'tied to a pencil', role: 'modifier', label: '过去分词短语作后置定语' },
              { text: 'is plenty', role: 'trunk', label: '主干：系动词+表语' },
              { text: 'for neighbors to jot down what they took and share growing notes.', role: 'modifier', label: '不定式复合结构+what宾语从句' }
            ],
            trunkSummary: 'A tiny notebook is plenty.',
            modifierSummary: 'tied to a pencil 被动修饰 notebook；what they took 为宾语从句作 jot down 的宾语。',
            gaokaoGrammarPoint: '【语法填空必考】1) notebook 与 tie 为被动关系，用过去分词 tied 作后置定语；2) what 引导宾语从句并在从句中作 took 的宾语。',
            miniDrill: {
              prompt: '真题迁移微练：A small clipboard ____ (attach) to the door lets neighbors write down ____ they plant.',
              answer: 'attached; what',
              tip: 'clipboard 被固定在门上用过去分词 attached；plant 后缺宾语且表“所种的东西”，填 what。'
            }
          },
          {
            id: 's05_05_syn2',
            sentence: 'Trading tips over homemade iced tea turns a silent wooden box into a warm meeting place where newcomers learn from longtime residents and spare seedlings never go to waste.',
            zh: '一边喝着自制冰茶一边交流种植窍门，能让静默的木柜变成温暖的邻里汇合点，新住户能向老街坊取经，多余的幼苗也不会白白浪费。',
            segments: [
              { text: 'Trading tips over homemade iced tea', role: 'trunk', label: '主干：动名词短语作主语' },
              { text: 'turns a silent wooden box into a warm meeting place', role: 'trunk', label: '主干：单数谓语+宾语+介短' },
              { text: 'where newcomers learn from longtime residents and spare seedlings never go to waste.', role: 'modifier', label: 'where 引导的定语从句(修饰 place)' }
            ],
            trunkSummary: 'Trading tips turns a wooden box into a meeting place.',
            modifierSummary: '先行词为地点抽象名词 meeting place，定语从句内部主谓宾完整，故用关系副词 where。',
            gaokaoGrammarPoint: '【语法填空必考】1) 动名词短语作主语谓语用三单 turns；2) where 引导定语从句在从句中作地点状语（in the meeting place）。',
            miniDrill: {
              prompt: '真题迁移微练：Sharing surplus seeds creates a friendly corner ____ neighbors greet one another warmly.',
              answer: 'where',
              tip: '先行词 corner 表地点，从句主谓宾完整（greet one another），缺少地点状语，填 where。'
            }
          }
        ],
        questions: [
          {
            qNo: 36, score: 2.5, typeTag: '总起过渡 · 承上启下',
            stem: '36. ___36___ Here is a practical way to launch one on your block.',
            answer: 'F',
            evidenceQuote: 'A shoebox-sized seed cabinet... works just as well. ___36___ Here is a practical way to launch one on your block.',
            paraphraseMap: 'shoebox-sized seed cabinet（鞋盒大小的种子柜） ⇄ F. a tiny wooden cabinet（小木柜）同义复现且引出下文建柜价值',
            distractors: 'E 项超市停止卖花球茎属无关干扰。',
            analysis: '空前介绍鞋盒大小的种子柜同样管用，F 项“短短一个季节，一个小木柜就能把几十个阳台连接起来”承接其作用，自然引出后文实操步骤，故选 F。'
          },
          {
            qNo: 37, score: 2.5, typeTag: '细节展开 · 因果呼应',
            stem: '37. ___37___ Sunlight and damp air quickly ruin seed quality, so add a small overhang or tight-fitting door.',
            answer: 'C',
            evidenceQuote: 'Choose a spot with steady foot traffic and shelter... ___37___ Sunlight and damp air quickly ruin seed quality...',
            paraphraseMap: 'spot with steady foot traffic and shelter（人流稳定且能避风雨之处）+ 避免日晒潮湿 ⇄ C. Pick a dry, shaded spot that neighbors pass every day',
            distractors: 'B 项网上倒卖种子与社区免费共享主旨相悖。',
            analysis: '本段主题是选址，C 项中 dry, shaded（干燥阴凉）精准对应后句“阳光和潮湿空气会毁坏种子”，neighbors pass every day 呼应 steady foot traffic，故选 C。'
          },
          {
            qNo: 38, score: 2.5, typeTag: '段落主题句 · 核心词复现',
            stem: '38. ___38___ Cherry tomatoes, marigolds, green beans, and basil are forgiving choices for beginners.',
            answer: 'D',
            evidenceQuote: '___38___ Cherry tomatoes, marigolds, green beans, and basil are forgiving choices for beginners. Unlike commercial hybrids, open-pollinated varieties produce seeds...',
            paraphraseMap: 'forgiving choices for beginners（新手易种）+ open-pollinated varieties（自然授粉品种） ⇄ D. Start by collecting easy-to-grow, open-pollinated seeds',
            distractors: 'A 项借阅规则对应下一段。',
            analysis: '本段位于段首主题句位置，后文紧接列举易种植物并解释 open-pollinated varieties，D 项原词复现 open-pollinated 且总领全段，故选 D。'
          },
          {
            qNo: 39, score: 2.5, typeTag: '段落主题句 · 规则简化',
            stem: '39. ___39___ Skip complicated sign-out forms or late fees.',
            answer: 'A',
            evidenceQuote: '___39___ Skip complicated sign-out forms or late fees. A tiny notebook tied to a pencil is plenty...',
            paraphraseMap: 'Skip complicated sign-out forms or late fees + no penalty ⇄ A. Keep the borrowing rules simple and inviting',
            distractors: 'G 项周末交换属于最后一段社区活动。',
            analysis: '本段讲免去复杂登记表和逾期罚金，只需小笔记本记录，与 A 项“让借阅规则简单且亲民”高度契合，故选 A。'
          },
          {
            qNo: 40, score: 2.5, typeTag: '段内衔接 · 活动落地',
            stem: '40. Build momentum with seasonal gatherings. ___40___ Trading tips over homemade iced tea turns a silent wooden box into a warm meeting place...',
            answer: 'G',
            evidenceQuote: 'Build momentum with seasonal gatherings. ___40___ Trading tips over homemade iced tea turns a silent wooden box into a warm meeting place...',
            paraphraseMap: 'seasonal gatherings（季节聚会）+ Trading tips（交流技巧）+ learn from longtime residents ⇄ G. Ask experienced gardeners in the building to host a quick weekend swap',
            distractors: 'F 项已填入第36空，B/E 均偏离语篇逻辑。',
            analysis: '前句提出举办季节性聚会，G 项给出具体做法“请楼里经验丰富的园艺达人主持周末交换活动”，直接衔接后句边喝冰茶边向老街坊学习，故选 G。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 社区互助迁移 1',
            source: '一个小小的种子共享柜通过日常善举把陌生人变成了互相关照的邻里。',
            reference: 'A tiny seed-sharing cabinet turns strangers into caring neighbors through everyday acts of kindness.',
            keyPoints: [{ label: 'turn strangers into caring neighbors', patterns: ['strangers into caring neighbors', 'everyday acts'] }]
          },
          {
            directionLabel: '汉译英 · 社区互助迁移 2',
            source: '人人都可以为建设一个更温暖、更和谐的社区贡献力量。',
            reference: 'Everyone can contribute to building a warmer and more harmonious community.',
            keyPoints: [{ label: 'contribute to building', patterns: ['contribute to', 'community'] }]
          }
        ]
      },
      // ==================== SET 05 · 06 Cloze (psychology_mindset) ====================
      {
        q_id: 'qb_en_hb_s05_06',
        sectionKey: 'cloze',
        topicKey: 'psychology_mindset',
        title: '首次小提琴独奏前的舞台焦虑与调适（湖北模拟卷五 完形填空）',
        stem_text: [
          '阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Ten minutes before the autumn school concert began, I sat backstage staring at my violin case. My palms were so ___41___ that I had to wipe them twice against my black trousers. For three months, I had practiced the solo piece until every note felt ___42___ in my bedroom. Yet behind the heavy velvet curtain, the hall’s murmur sounded like a rising ___43___, and my confidence suddenly shrank.',
          'What if my bow slipped on the opening chord? What if the audience noticed my ___44___? I pressed my eyes shut, wishing I could ___45___ quietly through the side exit.',
          'Just then, my orchestra teacher, Mr. Zhou, crouched beside my chair. Instead of telling me to “just relax,” he placed a small tuning fork against the wooden table. A clear, gentle ___46___ floated through the crowded dressing room.',
          '“Listen,” he said softly. “Stage fright tricks you into worrying about the whole mountain at once. When you step onto that stage, don’t ___47___ the hundred pairs of eyes in the dark. Simply give all your attention to producing one honest, steady ___48___—then the next.”',
          'His calm voice ___49___ my racing thoughts. Taking a slow breath, I loosened my grip on the bow and walked out under the warm ___50___. As the piano introduction faded, I closed my eyes for half a second, pictured the quiet practice room, and ___51___ the horsehair onto the G string.',
          'The first tone rang out richer than I had ___52___. Once that single note found its balance, the rest of the melody seemed to ___53___ on its own. My knees still trembled slightly during the fast middle passage, yet I no longer fought the ___54___. Instead, I let it sharpen my focus until the final chord echoed across a silent hall.',
          'When the applause finally broke out, I bowed with a smile of pure ___55___. I had not erased fear—I had simply learned to play beside it.',
          '',
          '41. A. cold  B. sweaty  C. rough  D. steady',
          '42. A. natural  B. distant  C. awkward  D. empty',
          '43. A. storm  B. whisper  C. melody  D. sigh',
          '44. A. hesitation  B. ambition  C. curiosity  D. kindness',
          '45. A. slip away  B. look up  C. show off  D. settle down',
          '46. A. shadow  B. scent  C. hum  D. spark',
          '47. A. fear  B. invite  C. miss  D. avoid',
          '48. A. smile  B. gesture  C. sound  D. pause',
          '49. A. ignored  B. anchored  C. confused  D. rushed',
          '50. A. streetlights  B. spotlights  C. curtains  D. posters',
          '51. A. dropped  B. drew  C. folded  D. tossed',
          '52. A. expected  B. regretted  C. doubted  D. refused',
          '53. A. pause  B. unfold  C. fade  D. repeat',
          '54. A. boredom  B. fatigue  C. nervousness  D. silence',
          '55. A. relief  B. envy  C. regret  D. surprise'
        ].join('\n'),
        sentences: [
          {
            id: 's05_06_1',
            en: 'My palms were so sweaty that I had to wipe them twice against my black trousers.',
            zh: '我的手心满是汗水，不得不在黑裤子上擦了两次。',
            highlightWords: ['palm', 'sweaty']
          },
          {
            id: 's05_06_2',
            en: 'Yet behind the heavy velvet curtain, the hall’s murmur sounded like a rising storm, and my confidence suddenly shrank.',
            zh: '然而在厚重的天鹅绒幕布后面，礼堂里的嘈杂声听起来像一场正在逼近的风暴，我的信心骤然跌落。',
            highlightWords: ['murmur', 'shrink']
          },
          {
            id: 's05_06_3',
            en: '“Stage fright tricks you into worrying about the whole mountain at once. When you step onto that stage, don’t fear the hundred pairs of eyes in the dark.”',
            zh: '“怯场会诱使你一口气为整座高山发愁。当你踏上舞台时，别去畏惧黑暗里的上百双眼睛。”',
            highlightWords: ['trick', 'fright']
          },
          {
            id: 's05_06_4',
            en: 'His calm voice anchored my racing thoughts. Taking a slow breath, I loosened my grip on the bow and walked out under the warm spotlights.',
            zh: '他平静的声音稳住了我狂奔的思绪。我缓缓深吸一口气，放松紧握琴弓的手指，步入温暖的聚光灯下。',
            highlightWords: ['anchor', 'grip']
          },
          {
            id: 's05_06_5',
            en: 'Once that single note found its balance, the rest of the melody seemed to unfold on its own.',
            zh: '一旦那第一个音符找准了平衡，后面的旋律仿佛便顺理成章地自然流淌开来。',
            highlightWords: ['unfold', 'balance']
          },
          {
            id: 's05_06_6',
            en: 'My knees still trembled slightly during the fast middle passage, yet I no longer fought the nervousness. Instead, I let it sharpen my focus until the final chord echoed across a silent hall.',
            zh: '中段快板时我的膝盖仍在微微颤抖，但我不再与紧张感对抗，而是任由它磨亮我的专注力，直到最后一个和弦在寂静的礼堂里回响。',
            highlightWords: ['tremble', 'nervousness']
          },
          {
            id: 's05_06_7',
            en: 'When the applause finally broke out, I bowed with a smile of pure relief. I had not erased fear—I had simply learned to play beside it.',
            zh: '当掌声终于响起时，我带着如释重负的微笑鞠躬致意。我并没有抹除恐惧——我只是学会了与它并肩演奏。',
            highlightWords: ['relief', 'erase']
          }
        ],
        vocabNetwork: [
          {
            word: 'shrink',
            phonetic: '/ʃrɪŋk/',
            textbookRef: '人教版选修二 Unit 5 P54',
            polysemyAndPos: 'v. 萎缩，退缩，缩小（confidence shrank；不规则变化：shrink-shrank-shrunk）。',
            wordFamily: 'shrink (v.) → shrinkage (n. 收缩)',
            confusable: { pairs: 'shrink（缩小/退缩） vs. shriek（尖叫）', mnemonic: 's-h-r-ink 墨水吸进去变少=缩小/退缩(shrink)。' },
            synonyms: 'diminish, dwindle, retreat',
            antonyms: 'expand, swell, grow',
            collocations: 'shrink back from / confidence shrank'
          },
          {
            word: 'hesitation',
            phonetic: '/ˌhezɪˈteɪʃn/',
            textbookRef: '人教版必修三 Unit 5 P53',
            polysemyAndPos: 'n. 犹豫，迟疑（without hesitation 毫不犹豫地）。',
            wordFamily: 'hesitate (v. 犹豫 hesitate to do) → hesitation (n.) → hesitant (adj. 迟疑的)',
            confusable: { pairs: 'hesitation（犹豫） vs. destination（目的地）', mnemonic: 'hesitate 去掉 e 加 -ion → hesitation；常用搭配 without hesitation。' },
            synonyms: 'uncertainty, pause, reluctance',
            antonyms: 'decisiveness, determination, readiness',
            collocations: 'without hesitation / hesitate to do sth.'
          },
          {
            word: 'trick',
            phonetic: '/trɪk/',
            textbookRef: '人教版必修三 Unit 1 P6',
            polysemyAndPos: 'v. 欺骗，诱使（trick sb. into doing sth.）；n. 诡计，诀窍（play a trick on）。',
            wordFamily: 'trick (n./v.) → tricky (adj. 棘手的，狡猾的)',
            confusable: { pairs: 'trick sb. into doing（哄骗做） vs. persuade sb. into doing（说服做）', mnemonic: 'trick 本义戏法/把戏，加 into 表示“把某人诱入圈套做某事”。' },
            synonyms: 'deceive, mislead, fool',
            antonyms: 'enlighten, guide honestly',
            collocations: 'trick sb. into doing / play a trick on / a tricky problem'
          },
          {
            word: 'anchor',
            phonetic: '/ˈæŋkə(r)/',
            textbookRef: '人教版选修四 Unit 3 P28',
            polysemyAndPos: 'v. 使稳固，安定（anchored my racing thoughts）；抛锚；n. 铁锚；精神支柱；新闻主播。',
            wordFamily: 'anchor (n./v.) → anchorage (n. 停泊处)',
            confusable: { pairs: 'anchor（锚/稳住） vs. author（作者）', mnemonic: '像轮船抛下铁锚(anchor)一样把狂乱的思绪“稳住”。' },
            synonyms: 'steady, ground, calm, stabilize',
            antonyms: 'unsettle, shake, destabilize',
            collocations: 'anchor one’s thoughts / drop anchor'
          },
          {
            word: 'grip',
            phonetic: '/ɡrɪp/',
            textbookRef: '人教版选修一 Unit 4 P41',
            polysemyAndPos: 'n. 紧握，控制力（loosened my grip）；v. 紧抓；深深吸引（grip-gripped-gripped）。',
            wordFamily: 'grip (v./n.) → gripping (adj. 扣人心弦的)',
            confusable: { pairs: 'grip（紧握） vs. slip（滑落） vs. trip（绊倒）', mnemonic: 'g-r-i-p 手抓(grab)得紧(grip)；s-l-i-p 脚下一滑(slip)。' },
            synonyms: 'grasp, hold, clutch',
            antonyms: 'release, let go',
            collocations: 'loosen one’s grip / lose one’s grip / a gripping story'
          },
          {
            word: 'unfold',
            phonetic: '/ˌʌnˈfəʊld/',
            textbookRef: '人教版必修二 Unit 5 P55',
            polysemyAndPos: 'v. 展开，徐徐呈现（the melody seemed to unfold）；打开折叠物。',
            wordFamily: 'fold (v. 折叠) → unfold (v. 展开；显露) → unfolding (adj. 逐渐展开的)',
            confusable: { pairs: 'unfold（展开/呈现） vs. uphold（维护支持）', mnemonic: 'un-(解开)+fold(折叠)=把折叠的画卷或旋律缓缓展开(unfold)。' },
            synonyms: 'develop, emerge, flow, reveal',
            antonyms: 'fold, close up, conceal',
            collocations: 'unfold naturally / as the story unfolds'
          },
          {
            word: 'tremble',
            phonetic: '/ˈtrembl/',
            textbookRef: '人教版选修二 Unit 5 P52',
            polysemyAndPos: 'v. （因紧张、寒冷或激动而）颤抖，哆嗦（knees trembled slightly）；n. 颤抖。',
            wordFamily: 'tremble (v./n.) → trembling (adj. 颤抖的)',
            confusable: { pairs: 'tremble（微颤） vs. stumble（绊脚跌撞） vs. crumble（坍塌）', mnemonic: 'trem-(震颤)→tremble 紧张颤抖（续写神态高频词：hands trembling）。' },
            synonyms: 'shake, shiver, quiver',
            antonyms: 'steady, calm down',
            collocations: 'tremble with fear / knees trembled slightly'
          },
          {
            word: 'relief',
            phonetic: '/rɪˈliːf/',
            textbookRef: '人教版必修二 Unit 2 P20',
            polysemyAndPos: 'n. 宽慰，如释重负（a smile of pure relief；to one’s relief 令人欣慰的是）；救济物资。',
            wordFamily: 'relieve (v. 缓解) → relieved (adj. 放心的) → relief (n.)',
            confusable: { pairs: 'relief（n. 宽慰，注意 ie 拼写） vs. belief（n. 信念）', mnemonic: '动词是 relieve (ve结尾)，名词变 f 就是 relief（同 believe → belief）。' },
            synonyms: 'comfort, reassurance, ease',
            antonyms: 'anxiety, distress, tension',
            collocations: 'sigh with relief / a smile of relief / much to one’s relief'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_06_syn1',
            sentence: 'Taking a slow breath, I loosened my grip on the bow and walked out under the warm spotlights.',
            zh: '我缓缓深吸一口气，放松紧握琴弓的手指，步入温暖的聚光灯下。',
            segments: [
              { text: 'Taking a slow breath,', role: 'modifier', label: '现在分词短语作时间/伴随状语' },
              { text: 'I loosened my grip on the bow', role: 'trunk', label: '主干：主语+谓语1+宾语' },
              { text: 'and walked out under the warm spotlights.', role: 'trunk', label: '主干：并列谓语2+地点状语' }
            ],
            trunkSummary: 'I loosened my grip and walked out.',
            modifierSummary: '非谓语动作 Taking a slow breath 与主语 I 构成主动顺承关系，适合读后续写心理转折动作链。',
            gaokaoGrammarPoint: '【语法填空+续写动作链】“Doing..., sb. did A and did B”结构让人物动作描写紧凑且高级。',
            miniDrill: {
              prompt: '真题迁移微练：____ (take) a deep breath, the young violinist stepped calmly onto the stage.',
              answer: 'Taking',
              tip: '主语 the young violinist 主动吸气，用现在分词 Taking 作状语。'
            }
          },
          {
            id: 's05_06_syn2',
            sentence: 'Instead, I let it sharpen my focus until the final chord echoed across a silent hall.',
            zh: '相反，我任由它磨亮我的专注力，直到最后一个和弦在寂静的礼堂里回响。',
            segments: [
              { text: 'Instead,', role: 'modifier', label: '转折副词' },
              { text: 'I let it sharpen my focus', role: 'trunk', label: '主干：主语+使役动词let+宾语+省to不定式宾补' },
              { text: 'until the final chord echoed across a silent hall.', role: 'modifier', label: 'until引导的时间状语从句' }
            ],
            trunkSummary: 'I let it sharpen my focus.',
            modifierSummary: '使役动词 let 后接不带 to 的动词原形 sharpen 作宾语补足语；until 从句收束高潮画面。',
            gaokaoGrammarPoint: '【完形+语法核心】let sb./sth. do sth.（不加 to）；副词化转换 sharpen（sharp + -en 动词“使敏锐/聚焦”）。',
            miniDrill: {
              prompt: '真题迁移微练：Rather than hiding her worry, she let the excitement ____ (sharp) her attention.',
              answer: 'sharpen',
              tip: '使役动词 let 后接动词原形，形容词 sharp 加后缀 -en 转为动词 sharpen。'
            }
          }
        ],
        questions: [
          { qNo: 41, score: 1, typeTag: '形容词 · 语境线索', stem: '41. My palms were so ___41___ that I had to wipe them twice against my black trousers.', options: ['A. cold', 'B. sweaty', 'C. rough', 'D. steady'], answer: 'B', evidenceQuote: 'wipe them twice against my black trousers', paraphraseMap: '在裤子上反复擦拭手掌 → 手心出汗（sweaty）', distractors: 'A/C/D 均不需要擦拭，且舞台恐惧典型生理反应为手心冒汗。', analysis: '紧扣后半句“不得不在裤子上擦了两次”，可知手掌全是汗水（sweaty），故选 B。' },
          { qNo: 42, score: 1, typeTag: '形容词 · 练习熟练度', stem: '42. For three months, I had practiced the solo piece until every note felt ___42___ in my bedroom.', options: ['A. natural', 'B. distant', 'C. awkward', 'D. empty'], answer: 'A', evidenceQuote: 'For three months, I had practiced the solo piece... Yet... my confidence suddenly shrank.', paraphraseMap: '练了三个月在卧室里游刃有余（natural）与后台自信骤减形成对比', distractors: 'B/C/D 均为负向词，无法体现练习三个月后的熟练状态及后文 Yet 转折。', analysis: '练满三个月使每个音符都变得顺畅自然（natural），与后文踏上舞台前信心骤降形成反差，故选 A。' },
          { qNo: 43, score: 1, typeTag: '名词 · 感官比喻', stem: '43. Yet behind the heavy velvet curtain, the hall’s murmur sounded like a rising ___43___, and my confidence suddenly shrank.', options: ['A. storm', 'B. whisper', 'C. melody', 'D. sigh'], answer: 'A', evidenceQuote: 'the hall’s murmur sounded like a rising ___, and my confidence suddenly shrank.', paraphraseMap: '自信骤减的压迫感 + rising（逼近/升级的） ⇄ storm（风暴）', distractors: 'B whisper（轻声）、C melody（旋律）、D sigh（叹息）均无令人怯场的压迫气势。', analysis: '观众席嗡嗡的低语在紧张者耳中宛如越来越猛烈的风暴（storm），烘托舞台怯场氛围，故选 A。' },
          { qNo: 44, score: 1, typeTag: '名词 · 舞台担忧', stem: '44. What if my bow slipped on the opening chord? What if the audience noticed my ___44___?', options: ['A. hesitation', 'B. ambition', 'C. curiosity', 'D. kindness'], answer: 'A', evidenceQuote: 'What if my bow slipped on the opening chord? What if the audience noticed my ___?', paraphraseMap: '琴弓打滑失误 → 观众察觉自己的怯场迟疑（hesitation）', distractors: 'B 雄心、C 好奇、D 善良均与“生怕出错出丑”的心理顾虑无关。', analysis: '两连问均体现对演奏失态的恐惧，担心观众发现自己手抖迟疑（hesitation），故选 A。' },
          { qNo: 45, score: 1, typeTag: '动词短语 · 逃避心理', stem: '45. I pressed my eyes shut, wishing I could ___45___ quietly through the side exit.', options: ['A. slip away', 'B. look up', 'C. show off', 'D. settle down'], answer: 'A', evidenceQuote: 'wishing I could ___ quietly through the side exit.', paraphraseMap: '悄悄从侧门溜走逃离舞台 → slip away', distractors: 'B 抬头/查阅、C 炫耀、D 安顿下来均不符合想从侧门逃跑的语境。', analysis: '紧张到极点想从侧门悄悄溜走（slip away），精准契合怯场心理，故选 A。' },
          { qNo: 46, score: 1, typeTag: '名词 · 声音细节', stem: '46. he placed a small tuning fork against the wooden table. A clear, gentle ___46___ floated through the crowded dressing room.', options: ['A. shadow', 'B. scent', 'C. hum', 'D. spark'], answer: 'C', evidenceQuote: 'placed a small tuning fork against the wooden table... “Listen,” he said softly.', paraphraseMap: '音叉轻敲木桌发出清亮柔和的嗡鸣（hum）+ 后文 Listen', distractors: 'A 影子、B 气味、D 火花均不能用“Listen”来聆听。', analysis: '音叉敲在木桌上会发出持续温和的共振嗡鸣声（hum），与下文老师说“Listen”呼应，故选 C。' },
          { qNo: 47, score: 1, typeTag: '动词 · 心理指导', stem: '47. When you step onto that stage, don’t ___47___ the hundred pairs of eyes in the dark.', options: ['A. fear', 'B. invite', 'C. miss', 'D. avoid'], answer: 'A', evidenceQuote: 'Stage fright tricks you into worrying about... don’t ___ the hundred pairs of eyes in the dark.', paraphraseMap: '呼应前文 Stage fright 及末段 I had not erased fear → don’t fear', distractors: 'B 邀请、C 错过均不合逻辑；D 避免看眼睛虽近，但后文末句明确点题“fear”，且老师是劝他“别害怕”台下目光。', analysis: '老师拆解舞台恐惧的根源，劝慰他面对黑暗中的百双眼睛不要害怕（fear），与末句“had not erased fear”形成呼应，故选 A。' },
          { qNo: 48, score: 1, typeTag: '名词 · 同义复现', stem: '48. Simply give all your attention to producing one honest, steady ___48___—then the next.', options: ['A. smile', 'B. gesture', 'C. sound', 'D. pause'], answer: 'C', evidenceQuote: 'producing one honest, steady ___—then the next... The first tone rang out richer...', paraphraseMap: '上文音叉清音 + 下文 The first tone / that single note → sound（声音）', distractors: 'A 微笑、B 手势、D 停顿均无法直接对应后文“the first tone rang out”。', analysis: '老师引导他把注意力收拢到演奏好第一个诚挚平稳的音（sound），然后再接下一个音，与下文 tone、note 呼应，故选 C。' },
          { qNo: 49, score: 1, typeTag: '动词 · 情感转折', stem: '49. His calm voice ___49___ my racing thoughts.', options: ['A. ignored', 'B. anchored', 'C. confused', 'D. rushed'], answer: 'B', evidenceQuote: 'His calm voice ___ my racing thoughts. Taking a slow breath, I loosened my grip...', paraphraseMap: '平静声音使狂躁奔涌的思绪安定稳固下来 → anchored（稳住）', distractors: 'A 忽略、C 使混乱、D 催促均无法导向“深呼吸放松手腕从容上台”。', analysis: 'anchor 比喻像抛锚一样稳住狂乱飞奔的思绪，衔接后句冷静深呼吸，故选 B。' },
          { qNo: 50, score: 1, typeTag: '名词 · 舞台场景', stem: '50. I loosened my grip on the bow and walked out under the warm ___50___.', options: ['A. streetlights', 'B. spotlights', 'C. curtains', 'D. posters'], answer: 'B', evidenceQuote: 'walked out under the warm ___. As the piano introduction faded...', paraphraseMap: '踏上音乐会舞台，走在温暖的聚光灯（spotlights）下', distractors: 'A 街灯在户外；C 幕布在后台已掀开；D 海报不在头顶照耀。', analysis: '独奏者从幕布后走到台前站在温暖的聚光灯（spotlights）下，符合舞台场景常识，故选 B。' },
          { qNo: 51, score: 1, typeTag: '动词 · 乐器动作搭配', stem: '51. pictured the quiet practice room, and ___51___ the horsehair onto the G string.', options: ['A. dropped', 'B. drew', 'C. folded', 'D. tossed'], answer: 'B', evidenceQuote: '___ the horsehair onto the G string. The first tone rang out...', paraphraseMap: '拉动琴弓马尾擦过 G 弦发出声音 → drew（拉/划过）', distractors: 'A 摔落、C 折叠、D 抛掷均非拉小提琴的精准动作。', analysis: 'draw the bow/horsehair onto/across the string 为拉弦乐器的地道动词搭配，意为“运弓拉响琴弦”，故选 B。' },
          { qNo: 52, score: 1, typeTag: '动词 · 实际与预期对比', stem: '52. The first tone rang out richer than I had ___52___.', options: ['A. expected', 'B. regretted', 'C. doubted', 'D. refused'], answer: 'A', evidenceQuote: 'The first tone rang out richer than I had ___.', paraphraseMap: '原本担心琴弓打滑，结果第一声比预期（expected）更饱满悦耳', distractors: 'B 后悔、C 怀疑、D 拒绝均不与 richer than 构成合理逻辑。', analysis: '上台前生怕失误，实际奏出的第一声却比自己预料（expected）的更加醇厚，故选 A。' },
          { qNo: 53, score: 1, typeTag: '动词 · 顺畅推进', stem: '53. Once that single note found its balance, the rest of the melody seemed to ___53___ on its own.', options: ['A. pause', 'B. unfold', 'C. fade', 'D. repeat'], answer: 'B', evidenceQuote: 'the rest of the melody seemed to ___ on its own.', paraphraseMap: '其余乐章仿佛自行铺展流淌出来 → unfold（展开）', distractors: 'A 停顿、C 消散、D 机械重复均背离渐入佳境的演奏状态。', analysis: '首个音符站稳后，整段旋律似乎自己舒展流淌开来（unfold），故选 B。' },
          { qNo: 54, score: 1, typeTag: '名词 · 原义复现', stem: '54. My knees still trembled slightly during the fast middle passage, yet I no longer fought the ___54___.', options: ['A. boredom', 'B. fatigue', 'C. nervousness', 'D. silence'], answer: 'C', evidenceQuote: 'My knees still trembled slightly... yet I no longer fought the ___. Instead, I let it sharpen my focus...', paraphraseMap: '膝盖微颤仍是紧张（nervousness）的表现，但不再抗拒它', distractors: 'A 无聊、B 疲劳、D 沉默均与“膝盖发抖”及“fear”主题不符。', analysis: '膝盖颤抖正说明紧张感（nervousness）仍在，但作者接纳并转化为专注力，故选 C。' },
          { qNo: 55, score: 1, typeTag: '名词 · 结局情感', stem: '55. When the applause finally broke out, I bowed with a smile of pure ___55___.', options: ['A. relief', 'B. envy', 'C. regret', 'D. surprise'], answer: 'A', evidenceQuote: 'When the applause finally broke out, I bowed with a smile of pure ___.', paraphraseMap: '完美完成独奏、赢得掌声后的释然与宽慰 → relief', distractors: 'B 嫉妒、C 遗憾均是负向情绪；D 惊讶不及“如释重负（relief）”贴合战胜焦虑后的心境。', analysis: '跨越舞台焦虑完成演出听到掌声，此刻微笑里满是纯粹的宽慰与释然（relief），故选 A。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 心态调节迁移 1',
            source: '与其与焦虑对抗，不如停下来深呼吸并重新把注意力集中到眼前的第一步。',
            reference: 'Instead of fighting anxiety, pause, breathe deeply, and refocus your attention on the first step ahead.',
            keyPoints: [{ label: 'pause, breathe', patterns: ['anxiety', 'breathe'] }]
          },
          {
            directionLabel: '汉译英 · 心态调节迁移 2',
            source: '这次经历提升了我的自信，也教会我如何把紧张转化为专注力。',
            reference: 'This experience boosted my self-confidence and taught me how to turn nervousness into sharp focus.',
            keyPoints: [{ label: 'boost self-confidence', patterns: ['self-confidence', 'focus'] }]
          }
        ]
      },

      // ==================== SET 05 · 07 Grammar Cloze (rural_revitalization) ====================
      {
        q_id: 'qb_en_hb_s05_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'rural_revitalization',
        title: '梯田稻作湿地获绿色生态旅游认可（湖北模拟卷五 语法填空）',
        stem_text: [
          '阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。',
          'High in the misty hills of southwestern China, layers of mirrored rice paddies curve along steep mountainsides like giant green ribbons. Recently, an ancient terraced wetland system in Yunnan ___56___ (award) national recognition for turning traditional farming into sustainable eco-tourism.',
          'Unlike flat-land farms that rely ___57___ modern canals, these mountain terraces depend on a centuries-old gravity irrigation system. Rainwater collected in hilltop forests flows down through hand-carved bamboo channels, ___58___ (feed) thousands of stepped pools below. Local farmers raise both red rice and small carp in the same shallow water—a circular method ___59___ reduces chemical fertilizer use while keeping soil rich.',
          'For years, however, young villagers moved to coastal cities because terrace farming brought modest returns. Things began changing when cooperatives launched weekend farming camps and sold organic rice ___60___ (pack) in eco-friendly paper boxes. Drawn by cleaner air and living heritage, ___61___ (grow) numbers of graduates have returned home to renovate wooden farmhouses into tidy homestays.',
          '“Visitors no longer just snap photos and leave,” said Lin Mei, ___62___ 28-year-old returnee who runs a family workshop. “They help transplant seedlings in May, catch fish in September, and learn ___63___ our grandparents protected these forests.”',
          'Last year alone, eco-tourism ___64___ (double) average household income across twelve mountain villages. By respecting both highland water cycles and ancestral wisdom, these green terraces prove that rural traditions can thrive ___65___ (steady) in a modern economy.'
        ].join('\n'),
        sentences: [
          {
            id: 's05_07_1',
            en: 'Recently, an ancient terraced wetland system in Yunnan has been awarded national recognition for turning traditional farming into sustainable eco-tourism.',
            zh: '近期，云南一处古老的梯田稻作湿地系统因将传统农耕转化为可持续生态旅游而荣获国家级认可。',
            highlightWords: ['terraced', 'recognition', 'sustainable']
          },
          {
            id: 's05_07_2',
            en: 'Rainwater collected in hilltop forests flows down through hand-carved bamboo channels, feeding thousands of stepped pools below.',
            zh: '汇集在山顶林间的雨水顺着手工开凿的竹渠流淌而下，滋养着下方成千上万块阶梯状水田。',
            highlightWords: ['channel', 'irrigation']
          },
          {
            id: 's05_07_3',
            en: 'Local farmers raise both red rice and small carp in the same shallow water—a circular method that reduces chemical fertilizer use while keeping soil rich.',
            zh: '当地农户在同一片浅水中同时培育红米与小鲤鱼——这种循环农法在保持土壤肥沃的同时减少了化肥使用。',
            highlightWords: ['circular', 'fertilizer']
          },
          {
            id: 's05_07_4',
            en: 'Drawn by cleaner air and living heritage, growing numbers of graduates have returned home to renovate wooden farmhouses into tidy homestays.',
            zh: '受清新空气与活态文化遗产的吸引，越来越多大学毕业生返乡将木屋农舍改造成整洁的民宿。',
            highlightWords: ['renovate', 'homestay']
          },
          {
            id: 's05_07_5',
            en: 'Last year alone, eco-tourism doubled average household income across twelve mountain villages.',
            zh: '仅去年一年，生态旅游就使十二个山村的户均收入翻了一番。',
            highlightWords: ['income', 'household']
          },
          {
            id: 's05_07_6',
            en: 'By respecting both highland water cycles and ancestral wisdom, these green terraces prove that rural traditions can thrive steadily in a modern economy.',
            zh: '通过尊重山地水循环与先辈智慧，这片绿色梯田证明乡村传统完全能够在现代经济中稳步兴盛。',
            highlightWords: ['ancestral', 'thrive']
          }
        ],
        vocabNetwork: [
          {
            word: 'recognition',
            phonetic: '/ˌrekəɡˈnɪʃn/',
            textbookRef: '人教版必修一 Unit 2 P26',
            polysemyAndPos: 'n. 认可，赞誉（win/be awarded national recognition）；认出，识别（beyond recognition 面目全非）。',
            wordFamily: 'recognize (v. 认出；认可) → recognizable (adj. 可辨认的) → recognition (n.)',
            confusable: { pairs: 'recognition（认可/辨认） vs. recommendation（推荐）', mnemonic: 're-cogn(认知)+ition=被重新认知并肯定=认可(recognition)。' },
            synonyms: 'acknowledgment, appreciation, honor',
            antonyms: 'neglect, disregard, obscurity',
            collocations: 'national recognition / gain recognition for / beyond recognition'
          },
          {
            word: 'sustainable',
            phonetic: '/səˈsteɪnəbl/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'adj. 可持续的，生态友好的（sustainable eco-tourism）。',
            wordFamily: 'sustain (v. 维持，支撑) → sustainable (adj.) → sustainability (n. 可持续性)',
            confusable: { pairs: 'sustainable（可持续的） vs. suitable（合适的）', mnemonic: 'sus-(在下面)+tain(握住，同 contain)=在下面长期托住=维持/可持续(sustain/sustainable)。' },
            synonyms: 'eco-friendly, renewable, lasting',
            antonyms: 'unsustainable, short-lived, destructive',
            collocations: 'sustainable development / sustainable tourism'
          },
          {
            word: 'rely',
            phonetic: '/rɪˈlaɪ/',
            textbookRef: '人教版选修二 Unit 3 P31',
            polysemyAndPos: 'v. 依赖，依靠（rely on/upon 固定搭配）。',
            wordFamily: 'rely (v.) → reliable (adj. 可靠的) → reliability (n. 可靠性)',
            confusable: { pairs: 'rely on（依靠） vs. reply to（回复）', mnemonic: '注意变形：rely 去 y 变 i 加 -able → reliable（可靠的）；rely 与 reply 多一个 p 表“回复”。' },
            synonyms: 'depend on, count on, lean on',
            antonyms: 'distrust, be independent of',
            collocations: 'rely heavily on / a reliable partner'
          },
          {
            word: 'circular',
            phonetic: '/ˈsɜːkjələ(r)/',
            textbookRef: '人教版选修一 Unit 5 P54',
            polysemyAndPos: 'adj. 循环的（a circular farming method）；圆形的。',
            wordFamily: 'circle (n./v. 圆；环绕) → circular (adj.) → circulate (v. 循环；流传)',
            confusable: { pairs: 'circular（循环的/圆形的） vs. particular（特别的）', mnemonic: 'circle 去 e 加 -ular = 循环利用的(circular economy 循环经济)。' },
            synonyms: 'cyclical, self-sustaining, round',
            antonyms: 'linear, one-way',
            collocations: 'circular agriculture / circular economy'
          },
          {
            word: 'modest',
            phonetic: '/ˈmɒdɪst/',
            textbookRef: '人教版必修三 Unit 5 P55',
            polysemyAndPos: 'adj. ① 【熟词生义】不太高的，适度的（modest returns 收益微薄）；② 谦虚的，朴素的。',
            wordFamily: 'modest (adj.) → modestly (adv.) → modesty (n. 谦虚)',
            confusable: { pairs: 'modest（适度的/谦虚的） vs. modern（现代的）', mnemonic: 'modest 不仅形容人谦虚，高考阅读常考 modest income/improvement 表“有限的、不大的”。' },
            synonyms: 'moderate, humble, limited',
            antonyms: 'lavish, arrogant, enormous',
            collocations: 'modest returns / modest progress / a modest house'
          },
          {
            word: 'renovate',
            phonetic: '/ˈrenəveɪt/',
            textbookRef: '人教版必修二 Unit 1 P6',
            polysemyAndPos: 'v. 翻新，修缮（renovate wooden farmhouses）。',
            wordFamily: 'renovate (v.) → renovation (n. 翻新工程)',
            confusable: { pairs: 'renovate（翻新旧物） vs. innovate（创新新事物）', mnemonic: 're-(重新)+nov(新)+ate=把旧房子重新弄新=翻新(renovate)；in-nov-ate=往里加入新意=创新(innovate)。' },
            synonyms: 'refurbish, restore, remodel',
            antonyms: 'neglect, demolish',
            collocations: 'renovate old houses / under renovation'
          },
          {
            word: 'transplant',
            phonetic: '/trænsˈplɑːnt/',
            textbookRef: '人教版选修一 Unit 5 P50',
            polysemyAndPos: 'v. 插秧，移植植物（transplant seedlings）；移植器官；n. 移植。',
            wordFamily: 'plant (v. 种植) → transplant (v./n. 移栽；移植)',
            confusable: { pairs: 'transplant（移栽/移植） vs. transport（运输）', mnemonic: 'trans-(转移)+plant(植物)=把秧苗从育秧田移到梯田里=插秧/移栽(transplant)。' },
            synonyms: 'replant, relocate, transfer',
            antonyms: 'uproot, discard',
            collocations: 'transplant rice seedlings / organ transplant'
          },
          {
            word: 'thrive',
            phonetic: '/θraɪv/',
            textbookRef: '人教版选修四 Unit 4 P42',
            polysemyAndPos: 'v. 蓬勃发展，茁壮成长（thrive steadily in a modern economy；thrive on 以……为乐/越挫越勇）。',
            wordFamily: 'thrive (v. thrive-throve/thrived-thriven) → thriving (adj. 兴旺的)',
            confusable: { pairs: 'thrive（兴盛繁茂） vs. strive（奋斗努力 strive to do）', mnemonic: 'thrive 像树木茁壮繁盛；strive 对应 struggle 拼搏奋斗。' },
            synonyms: 'flourish, prosper, boom',
            antonyms: 'decline, wither, struggle',
            collocations: 'thrive steadily / a thriving community / thrive on challenges'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_07_syn1',
            sentence: 'Rainwater collected in hilltop forests flows down through hand-carved bamboo channels, feeding thousands of stepped pools below.',
            zh: '汇集在山顶林间的雨水顺着手工开凿的竹渠流淌而下，滋养着下方成千上万块阶梯状水田。',
            segments: [
              { text: 'Rainwater', role: 'trunk', label: '主干：主语' },
              { text: 'collected in hilltop forests', role: 'modifier', label: '过去分词短语作后置定语' },
              { text: 'flows down through hand-carved bamboo channels,', role: 'trunk', label: '主干：单数谓语+介短状语' },
              { text: 'feeding thousands of stepped pools below.', role: 'modifier', label: '现在分词作自然结果状语(第58题考点)' }
            ],
            trunkSummary: 'Rainwater flows down through channels.',
            modifierSummary: '前有过去分词短语 collected... 修饰不可数主语 Rainwater，后有现在分词 feeding... 表达顺承灌溉效果。',
            gaokaoGrammarPoint: '【第58题直击】句中已有核心谓语 flows down，逗号后无连词且主语 Rainwater 主动“滋养”梯田，必须用现在分词 feeding！',
            miniDrill: {
              prompt: '真题原空核验：Mountain springs flow down bamboo pipes, ____ (provide) clean water for every terrace.',
              answer: 'providing',
              tip: '主谓完整且无连词，springs 与 provide 为主动关系，用现在分词 providing 作结果状语。'
            }
          },
          {
            id: 's05_07_syn2',
            sentence: 'Drawn by cleaner air and living heritage, growing numbers of graduates have returned home to renovate wooden farmhouses into tidy homestays.',
            zh: '受清新空气与活态文化遗产的吸引，越来越多大学毕业生返乡将木屋农舍改造成整洁的民宿。',
            segments: [
              { text: 'Drawn by cleaner air and living heritage,', role: 'modifier', label: '过去分词短语作原因状语(be drawn by 被吸引)' },
              { text: 'growing numbers of graduates', role: 'trunk', label: '主干：主语(第61题形容词修饰)' },
              { text: 'have returned home', role: 'trunk', label: '主干：现在完成时谓语' },
              { text: 'to renovate wooden farmhouses into tidy homestays.', role: 'modifier', label: '不定式作目的状语' }
            ],
            trunkSummary: 'graduates have returned home to renovate farmhouses.',
            modifierSummary: '句首 Drawn by... 为被动分词作原因状语，逻辑主语 graduates 与 draw 为被动关系（被吸引）。',
            gaokaoGrammarPoint: '【第61题+分词状语】growing 表“不断增长的”，修饰 numbers；句首过去分词 Drawn by 表被动原因。',
            miniDrill: {
              prompt: '真题迁移微练：____ (inspire) by the village’s success, neighboring towns began developing green homestays.',
              answer: 'Inspired',
              tip: 'neighboring towns 与 inspire 为被动关系（受到鼓舞），用过去分词 Inspired 作状语。'
            }
          }
        ],
        questions: [
          { qNo: 56, score: 1.5, typeTag: '有提示词 · 现在完成时被动语态', stem: '56. Recently, an ancient terraced wetland system in Yunnan ___56___ (award) national recognition...', answer: 'has been awarded', evidenceQuote: 'Recently, an ancient terraced wetland system in Yunnan has been awarded national recognition...', paraphraseMap: '时间状语 Recently（近来/至今）+ 单数主语 system + 与 award 构成被动（被授予认可）→ has been awarded', distractors: '错填 was awarded（忽略 Recently 优先触发现在完成时）或 have been awarded（误把 Yunnan/terraces 当主语，真正主语是单数 system）。', analysis: '句首时间标志词 Recently 常配现在完成时，主语 an ancient terraced wetland system 为单数且与 award 是被动关系，故填 has been awarded。' },
          { qNo: 57, score: 1.5, typeTag: '无提示词 · 固定介词搭配', stem: '57. Unlike flat-land farms that rely ___57___ modern canals...', answer: 'on / upon', evidenceQuote: 'flat-land farms that rely on/upon modern canals', paraphraseMap: '固定动词短语 rely on/upon（依靠，依赖）→ on / upon', distractors: '误填 to/with/in；rely 后只能搭配介词 on 或 upon。', analysis: '考查高频动词短语 rely on/upon，意为“依赖、依靠”，故填 on 或 upon。' },
          { qNo: 58, score: 1.5, typeTag: '有提示词 · 现在分词结果状语', stem: '58. Rainwater... flows down through hand-carved bamboo channels, ___58___ (feed) thousands of stepped pools below.', answer: 'feeding', evidenceQuote: 'flows down through hand-carved bamboo channels, feeding thousands of stepped pools below.', paraphraseMap: '主句已有谓语 flows，逗号后无连词且 Rainwater 主动滋养水田 → feeding', distractors: '错填 feeds（逗号无法连接两个独立谓语动词）或 fed（误判被动）。', analysis: '主干谓语为 flows down，逗号后设空作伴随/结果状语，主语 rainwater 与 feed 之间为主动关系，故填 feeding。' },
          { qNo: 59, score: 1.5, typeTag: '无提示词 · 限制性定语从句', stem: '59. ...a circular method ___59___ reduces chemical fertilizer use while keeping soil rich.', answer: 'that / which', evidenceQuote: 'a circular method that/which reduces chemical fertilizer use...', paraphraseMap: '先行词 method（物）+ 限制性定语从句 + 从句缺主语 → that / which', distractors: '误填 where 或 in which（从句动词 reduces 前缺少主语，而非地点/方式状语）。', analysis: '先行词是表示物的名词 method，定语从句缺主语，故填关系代词 that 或 which。' },
          { qNo: 60, score: 1.5, typeTag: '有提示词 · 过去分词后置定语', stem: '60. ...and sold organic rice ___60___ (pack) in eco-friendly paper boxes.', answer: 'packed', evidenceQuote: 'sold organic rice packed in eco-friendly paper boxes.', paraphraseMap: 'organic rice 与 pack 为被动关系（被包装在环保纸盒里的大米）→ packed', distractors: '错填 packing（大米不能主动打包）或 packs（已有并列谓语 launched 和 sold）。', analysis: '句子谓语为 launched... and sold...，rice 与 pack 呈被动关系，用过去分词短语作后置定语，故填 packed。' },
          { qNo: 61, score: 1.5, typeTag: '有提示词 · 分词转化形容词', stem: '61. ...___61___ (grow) numbers of graduates have returned home...', answer: 'growing', evidenceQuote: 'growing numbers of graduates have returned home', paraphraseMap: '修饰名词 numbers（数量）表“不断增加的，越来越多的” → growing', distractors: '错填 grown（grown 表“已长大的”）或 growth（名词不能直接修饰复数名词 numbers 作定语表增长趋势）。', analysis: 'growing numbers of... 为高频地道搭配，意为“越来越多的……”，用现在分词转化的形容词 growing，故填 growing。' },
          { qNo: 62, score: 1.5, typeTag: '无提示词 · 不定冠词', stem: '62. ...said Lin Mei, ___62___ 28-year-old returnee who runs a family workshop.', answer: 'a', evidenceQuote: 'Lin Mei, a 28-year-old returnee who runs a family workshop.', paraphraseMap: '泛指“一位28岁的返乡青年”，作 Lin Mei 的同位语且 28 (twenty-eight) 开头为辅音音素 → a', distractors: '错填 an（仅看数字 8 误以为元音开头，28 读作 /ˈtwenti eɪt/，首音为辅音 /t/）或 the。', analysis: '单数可数名词 returnee 前表泛指“一位”，28-year-old 首音素为辅音 /t/，故填不定冠词 a。' },
          { qNo: 63, score: 1.5, typeTag: '无提示词 · 宾语从句引导词', stem: '63. ...and learn ___63___ our grandparents protected these forests.', answer: 'how', evidenceQuote: 'learn how our grandparents protected these forests.', paraphraseMap: 'learn 后接宾语从句，从句主谓宾齐全，语义表“祖辈是如何保护森林的” → how', distractors: '错填 what（从句 protected these forests 不缺宾语）或 why（语境强调亲身体验传承保护做法）。', analysis: '宾语从句成分完整，结合体验农耕与传承保护方法语境，缺少方式状语“如何”，故填 how。' },
          { qNo: 64, score: 1.5, typeTag: '有提示词 · 一般过去时', stem: '64. Last year alone, eco-tourism ___64___ (double) average household income across twelve mountain villages.', answer: 'doubled', evidenceQuote: 'Last year alone, eco-tourism doubled average household income...', paraphraseMap: '明确过去时间状语 Last year alone + 主动语态（使收入翻倍）→ doubled', distractors: '错填 doubles（忽视 Last year）或 was doubled（主语 eco-tourism 主动使 income 翻倍，宾语在后）。', analysis: '由明确过去时间标志 Last year alone 可知用一般过去时，且为主动语态，故填 doubled。' },
          { qNo: 65, score: 1.5, typeTag: '有提示词 · 词性转换（形→副）', stem: '65. ...rural traditions can thrive ___65___ (steady) in a modern economy.', answer: 'steadily', evidenceQuote: 'rural traditions can thrive steadily in a modern economy.', paraphraseMap: '修饰动词 thrive（稳步兴盛）须用副词 → steadily', distractors: '拼写失误写成 steadyly（以辅音字母+y 结尾须变 y 为 i 再加 -ly）。', analysis: '此处修饰谓语动词 thrive，需将形容词 steady 转换为副词 steadily，故填 steadily。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 乡村振兴迁移 1',
            source: '通过发展可持续生态旅游，这座古村落把绿水青山变成了持久财富。',
            reference: 'By developing sustainable eco-tourism, this ancient village has turned green mountains into lasting wealth.',
            keyPoints: [{ label: 'turn green mountains into lasting wealth', patterns: ['sustainable', 'lasting wealth'] }]
          },
          {
            directionLabel: '汉译英 · 乡村振兴迁移 2',
            source: '生态农业为古老村落注入了崭新活力，吸引了不少年轻人才回乡。',
            reference: 'Eco-agriculture has injected fresh vitality into ancient villages, attracting many young talents back home.',
            keyPoints: [{ label: 'inject fresh vitality', patterns: ['vitality', 'attracting'] }]
          }
        ]
      },

      // ==================== SET 05 · 08 Applied Writing (social_media_literacy) ====================
      {
        q_id: 'qb_en_hb_s05_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i2',
        topicKey: 'social_media_literacy',
        title: '给笔友的“无屏幕专注学习冲刺”建议信（湖北模拟卷五 应用文）',
        stem_text: [
          '66. 假定你是李华，你的英国笔友 Alex 来信说自己在备考复习时总忍不住刷手机短视频，难以集中精力，向你寻求建议。请你给他回一封电子邮件，内容包括：',
          '(1) 表示理解；',
          '(2) 提出开展“无屏幕专注学习冲刺（screen-free study sprints）”的具体建议。',
          '注意：',
          '1. 写作词数应为 80 个左右；',
          '2. 请按如下格式在答题卡的相应位置作答。',
          'Dear Alex,',
          '____________________________________________________________________________',
          'Yours,',
          'Li Hua'
        ].join('\n'),
        modelEssay: {
          tierLabel: '湖北新高考 14–15 分实战标杆范文（自然共情 · 结构清晰）',
          en: 'Dear Alex,\nI totally understand your frustration—short videos are designed to grab our attention and easily distract us from deep revision.\nTo reclaim your focus, why not try “screen-free study sprints”? First, place your phone in another room before starting a 35-minute sprint, which removes the temptation to check notifications. During each sprint, rely on printed notes and set a clear mini-goal, such as finishing one reading passage. Afterward, reward yourself with a ten-minute walk or stretch instead of scrolling through feeds.\nGive this routine a week, and you’ll feel far calmer and sharper. Wishing you steady progress!\nYours,\nLi Hua',
          zh: '亲爱的亚历克斯：\n我完全理解你的烦恼——短视频本就是为了抓取我们的注意力而设计的，很容易让我们从深度复习中分心。\n为了重新夺回专注力，何不试试“无屏幕专注学习冲刺”呢？首先，在开始一段 35 分钟的学习冲刺前把手机放到另一个房间，这能消除查看消息提醒的诱惑。在每次冲刺期间，使用纸质笔记并设定明确的小目标，比如完成一篇阅读理解。冲刺结束后，用十分钟散步或拉伸奖励自己，而不是刷信息流。\n坚持这套作息一周，你会感到更加平静且思维敏捷。祝你稳步进步！\n谨上，\n李华'
        },
        templateFramework: [
          {
            stage: '第一段 · 共情理解 + 痛点点明（20词左右）',
            formula: 'I totally understand your frustration—short videos are designed to grab our attention and easily distract us from _____.',
            tip: '用一两句真诚共情打破说教感，自然代入媒介素养词汇 distract / attention。'
          },
          {
            stage: '第二段 · 核心建议“物理隔离 + 目标冲刺 + 离线奖励”（55词左右）',
            formula: 'To reclaim your focus, why not try “screen-free study sprints”? First, place your phone _____, which removes _____. During each sprint, _____ and set a clear mini-goal. Afterward, reward yourself with _____ instead of _____.',
            tip: '三条可执行微动作逻辑闭环（学前隔离→学中定小目标→学后非屏幕休息），用 which 非限制性定语从句提升句式档次！'
          },
          {
            stage: '第三段 · 鼓励落地 + 暖心祝福（15词左右）',
            formula: 'Give this routine a week, and you’ll feel _____. Wishing you steady progress!',
            tip: '用祈使句 + and + 陈述句（Give..., and you’ll...）简洁有力收尾，总词数约 95 词。'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本题为建议信（Advice Email），写信人是李华，收信人是遭遇短视频分心困扰的英国笔友 Alex。审题核心三要素：① 交际语气亲切共情（先理解再支招，忌居高临下指责）；② 紧扣核心概念“screen-free study sprints（无屏幕专注学习冲刺）”给出可操作步骤（时长切分、手机物理隔离、小目标与休息替代）；③ 字数精准控制在 80–100 词之间，合理嵌入媒介素养话题词块（distract / reclaim deep focus / disconnect / notification）。',
          modelEssay: {
            tierLabel: '湖北新高考 14–15 分实战标杆范文（自然共情 · 结构清晰）',
            en: 'Dear Alex,\nI totally understand your frustration—short videos are designed to grab our attention and easily distract us from deep revision.\nTo reclaim your focus, why not try “screen-free study sprints”? First, place your phone in another room before starting a 35-minute sprint, which removes the temptation to check notifications. During each sprint, rely on printed notes and set a clear mini-goal, such as finishing one reading passage. Afterward, reward yourself with a ten-minute walk or stretch instead of scrolling through feeds.\nGive this routine a week, and you’ll feel far calmer and sharper. Wishing you steady progress!\nYours,\nLi Hua',
            zh: '亲爱的亚历克斯：\n我完全理解你的烦恼——短视频本就是为了抓取我们的注意力而设计的，很容易让我们从深度复习中分心。\n为了重新夺回专注力，何不试试“无屏幕专注学习冲刺”呢？首先，在开始一段 35 分钟的学习冲刺前把手机放到另一个房间，这能消除查看消息提醒的诱惑。在每次冲刺期间，使用纸质笔记并设定明确的小目标，比如完成一篇阅读理解。冲刺结束后，用十分钟散步或拉伸奖励自己，而不是刷信息流。\n坚持这套作息一周，你会感到更加平静且思维敏捷。祝你稳步进步！\n谨上，\n李华'
          }
        },
        sentences: [
          {
            id: 's05_08_1',
            en: 'I totally understand your frustration—short videos are designed to grab our attention and easily distract us from deep revision.',
            zh: '我完全理解你的烦恼——短视频本就是为了抓取我们的注意力而设计的，很容易让我们从深度复习中分心。',
            highlightWords: ['frustration', 'distract']
          },
          {
            id: 's05_08_2',
            en: 'To reclaim your focus, why not try “screen-free study sprints”?',
            zh: '为了重新夺回专注力，何不试试“无屏幕专注学习冲刺”呢？',
            highlightWords: ['reclaim', 'sprint']
          },
          {
            id: 's05_08_3',
            en: 'First, place your phone in another room before starting a 35-minute sprint, which removes the temptation to check notifications.',
            zh: '首先，在开始一段 35 分钟的学习冲刺前把手机放到另一个房间，这能消除查看消息提醒的诱惑。',
            highlightWords: ['temptation', 'notification']
          },
          {
            id: 's05_08_4',
            en: 'During each sprint, rely on printed notes and set a clear mini-goal, such as finishing one reading passage.',
            zh: '在每次冲刺期间，使用纸质笔记并设定明确的小目标，比如完成一篇阅读理解。',
            highlightWords: ['printed']
          },
          {
            id: 's05_08_5',
            en: 'Afterward, reward yourself with a ten-minute walk or stretch instead of scrolling through feeds.',
            zh: '冲刺结束后，用十分钟散步或拉伸奖励自己，而不是刷信息流。',
            highlightWords: ['reward', 'scroll']
          },
          {
            id: 's05_08_6',
            en: 'Give this routine a week, and you’ll feel far calmer and sharper.',
            zh: '坚持这套作息一周，你会感到更加平静且思维敏捷。',
            highlightWords: ['routine', 'sharper']
          }
        ],
        vocabNetwork: [
          {
            word: 'distract',
            phonetic: '/dɪˈstrækt/',
            textbookRef: '人教版选修二 Unit 1 P6',
            polysemyAndPos: 'v. 分散（注意力），使分心（distract sb. from doing sth.）。',
            wordFamily: 'distract (v.) → distraction (n. 分心之物) → distracted (adj. 注意力分散的)',
            confusable: { pairs: 'distract（使分心） vs. attract（吸引） vs. extract（提取）', mnemonic: '词根 tract=拉：dis-(分散)+tract(拉)=把注意力拉散=分心(distract)；at-(朝向)=吸引(attract)。' },
            synonyms: 'divert, sidetrack, disturb',
            antonyms: 'focus, concentrate, engage',
            collocations: 'distract sb. from revision / digital distraction'
          },
          {
            word: 'reclaim',
            phonetic: '/rɪˈkleɪm/',
            textbookRef: '人教版选修三 Unit 3 P29',
            polysemyAndPos: 'v. 夺回，重新获得（reclaim your focus）；开垦荒地。',
            wordFamily: 'claim (v./n. 声称；索取) → reclaim (v. 收回，重获) → reclamation (n. 开垦；收回)',
            confusable: { pairs: 'reclaim（收回/夺回） vs. exclaim（惊呼） vs. proclaim（宣告）', mnemonic: 're-(回)+claim(要)=把失去的专注力要回来(reclaim)。' },
            synonyms: 'regain, recover, win back',
            antonyms: 'surrender, lose, abandon',
            collocations: 'reclaim deep focus / reclaim wasted time'
          },
          {
            word: 'temptation',
            phonetic: '/tempˈteɪʃn/',
            textbookRef: '人教版选修二 Unit 2 P18',
            polysemyAndPos: 'n. 诱惑，引诱（resist/remove the temptation to do sth.）。',
            wordFamily: 'tempt (v. 诱惑，吸引) → temptation (n.) → tempting (adj. 诱人的)',
            confusable: { pairs: 'temptation（诱惑） vs. attempt（尝试 attempt to do）', mnemonic: 'tempt 诱惑人偏离正道；at-tempt 努力去试一试。' },
            synonyms: 'lure, attraction, pull',
            antonyms: 'deterrent, repulsion',
            collocations: 'resist the temptation to / remove temptation'
          },
          {
            word: 'notification',
            phonetic: '/ˌnəʊtɪfɪˈkeɪʃn/',
            textbookRef: '人教版必修二 Unit 3 P31',
            polysemyAndPos: 'n. 通知，手机推送提醒（turn off notifications 关闭消息推送）。',
            wordFamily: 'notify (v. 通知 notify sb. of sth.) → notification (n.)',
            confusable: { pairs: 'notification（系统通知/推送） vs. note（笔记/便条）', mnemonic: 'notify(告知)+-cation=手机弹出来的消息通知(notification)。' },
            synonyms: 'alert, message, reminder',
            antonyms: 'silence, mute',
            collocations: 'check notifications / mute phone notifications'
          },
          {
            word: 'scroll',
            phonetic: '/skrəʊl/',
            textbookRef: '人教版必修二 Unit 3 P28',
            polysemyAndPos: 'v. 刷（屏幕），滚动浏览（scroll through feeds）；n. 古代画卷，卷轴。',
            wordFamily: 'scroll (v./n.) → scrolling (n. 刷屏浏览)',
            confusable: { pairs: 'scroll（滚动刷屏） vs. stroll（悠闲散步）', mnemonic: 'sc-roll 像滚轮(roll)一样刷屏幕(scroll)；st-roll 用脚漫步街头(stroll)。' },
            synonyms: 'browse, swipe, skim',
            antonyms: 'disconnect, read deeply',
            collocations: 'scroll through feeds / mindless scrolling'
          },
          {
            word: 'reward',
            phonetic: '/rɪˈwɔːd/',
            textbookRef: '人教版必修一 Unit 5 P66',
            polysemyAndPos: 'v. 奖励，犒劳（reward yourself with...）；n. 回报，报酬（in reward for）。',
            wordFamily: 'reward (v./n.) → rewarding (adj. 值得的，有回报的)',
            confusable: { pairs: 'reward（因付出给予奖励/回报） vs. award（官方颁发奖项）', mnemonic: 're-ward 私人辛苦后给自己或他人的回报(reward)；a-ward 官方授予证书奖金(award)。' },
            synonyms: 'treat, compensate, encourage',
            antonyms: 'punish, penalize',
            collocations: 'reward oneself with / a rewarding habit'
          },
          {
            word: 'revision',
            phonetic: '/rɪˈvɪʒn/',
            textbookRef: '人教版必修一 Unit 1 P17',
            polysemyAndPos: 'n. 考前复习，温习（deep revision）；修订版。',
            wordFamily: 'revise (v. 复习；修改) → revision (n.)',
            confusable: { pairs: 'revision（复习/修订） vs. vision（视力/远见）', mnemonic: 're-(再)+vis(看)+ion=考前再看一遍=复习(revision)。' },
            synonyms: 'review, study, preparation',
            antonyms: 'neglect, distraction',
            collocations: 'deep revision / exam revision / make a revision plan'
          },
          {
            word: 'disconnect',
            phonetic: '/ˌdɪskəˈnekt/',
            textbookRef: '人教版选修三 Unit 2 P17',
            polysemyAndPos: 'v. 暂时离线，断开连接（disconnect from social media）；拆开。',
            wordFamily: 'connect (v.) → disconnect (v.) → disconnected (adj. 脱节的；断网的)',
            confusable: { pairs: 'disconnect（断开连接） vs. reconnect（重新连接）', mnemonic: 'dis-(否定/分离)+connect(连接)=切断屏幕干扰，回归离线专注(disconnect)。' },
            synonyms: 'unplug, log off, step away from',
            antonyms: 'connect, plug in, stay glued to',
            collocations: 'disconnect from screens / deliberately disconnect'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_08_syn1',
            sentence: 'First, place your phone in another room before starting a 35-minute sprint, which removes the temptation to check notifications.',
            zh: '首先，在开始一段 35 分钟的学习冲刺前把手机放到另一个房间，这能消除查看消息提醒的诱惑。',
            segments: [
              { text: 'First,', role: 'modifier', label: '序数过渡词' },
              { text: 'place your phone in another room', role: 'trunk', label: '主干：祈使句(动词原形开头提建议)' },
              { text: 'before starting a 35-minute sprint,', role: 'modifier', label: '时间介词+动名词短语' },
              { text: 'which removes the temptation to check notifications.', role: 'modifier', label: '非限制性定语从句(which指代前句做法)' }
            ],
            trunkSummary: 'place your phone in another room.',
            modifierSummary: '祈使句直接提出可行举措，再用逗号 + which 从句交代好处，是建议信第二段黄金结构。',
            gaokaoGrammarPoint: '【建议信+语法填空】1) before + V-ing（介词后接动名词）；2) 逗号后 which 指代整句话且作主语，谓语动词用单数 removes；3) temptation to do sth.',
            miniDrill: {
              prompt: '真题迁移微练：Keep your desk clear of gadgets before ____ (begin) homework, which ____ (reduce) distractions.',
              answer: 'beginning; reduces',
              tip: '介词 before 后填动名词 beginning；which 指代前面整个做法，从句谓语用单数 reduces。'
            }
          },
          {
            id: 's05_08_syn2',
            sentence: 'Give this routine a week, and you’ll feel far calmer and sharper.',
            zh: '坚持这套作息一周，你会感到更加平静且思维敏捷。',
            segments: [
              { text: 'Give this routine a week,', role: 'trunk', label: '祈使句(表条件“只要试一周”)' },
              { text: 'and', role: 'modifier', label: '并列连词(祈使句+and+陈述句)' },
              { text: 'you’ll feel far calmer and sharper.', role: 'trunk', label: '结果分句(一般将来时+比较级)' }
            ],
            trunkSummary: 'Give this routine a week, and you’ll feel calmer.',
            modifierSummary: '“祈使句 + and + 陈述句(常用 will)”等价于“If you give this routine a week, you’ll...”。',
            gaokaoGrammarPoint: '【语法填空必考】“祈使句 + and/or + 陈述句”句型：前面用动词原形 Give（切忌写成 Giving），中间顺承用 and，修饰比较级用 far/much。',
            miniDrill: {
              prompt: '真题迁移微练：____ (try) one phone-free evening, and you will notice how peaceful reading feels.',
              answer: 'Try',
              tip: '句中有并列连词 and 连接完整主句 you will notice，前半句须为动词原形开头的祈使句 Try。'
            }
          }
        ],
        questionAnalyses: [
          {
            qNo: '写作要点1', score: 7, typeTag: '共情回应与问题定位',
            stem: '表示理解笔友面对短视频分心的困扰',
            answer: 'I totally understand your frustration—short videos are designed to grab our attention and easily distract us from deep revision.',
            evidenceQuote: 'I totally understand your frustration—short videos are designed to grab our attention...',
            paraphraseMap: '避免干瘪套话 I am sorry to hear that...，改用短破折号点出算法夺取注意力的客观原因以拉近距离',
            distractors: '切忌指责对方缺乏自制力或写成“不要玩手机”空洞口号。',
            analysis: '首段两句话完成共情与切入话题，自然使用 grab attention、distract sb. from 等媒介素养核心词块。'
          },
          {
            qNo: '写作要点2', score: 8, typeTag: '可操作建议与语法亮点',
            stem: '提出“无屏幕专注学习冲刺”的具体做法与正向收尾',
            answer: '手机跨房间隔离 + 35分钟纸质冲刺与小目标 + 离线散步奖励 + 祈使句并列结构展望',
            evidenceQuote: 'place your phone in another room before starting a 35-minute sprint, which removes the temptation...',
            paraphraseMap: '用 which 非限制性定语从句解释举措效用，并用 instead of scrolling through feeds 形成鲜明对照',
            distractors: '注意避免词数严重超标或脱离“screen-free study sprints”泛谈多喝水、早睡等无关建议。',
            analysis: '建议按“冲刺前—冲刺中—冲刺后”时间顺序展开，逻辑严密、词数约95词，完美契合应用文14–15分档标准。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 媒介素养迁移 1',
            source: '在分心时代夺回深度专注力的最好方式，就是有意识地留出无屏幕时间。',
            reference: 'The best way to reclaim deep focus in an age of distraction is to set aside screen-free hours deliberately.',
            keyPoints: [{ label: 'reclaim deep focus / age of distraction', patterns: ['reclaim deep focus', 'distraction'] }]
          },
          {
            directionLabel: '汉译英 · 媒介素养迁移 2',
            source: '现实中的面对面交流远比虚拟点赞更能带来温暖。',
            reference: 'Genuine face-to-face interaction brings far more warmth than virtual likes.',
            keyPoints: [{ label: 'face-to-face interaction', patterns: ['interaction', 'virtual likes'] }]
          }
        ]
      },

      // ==================== SET 05 · 09 Continuation Writing (family_emotion) ====================
      {
        q_id: 'qb_en_hb_s05_09',
        sectionKey: 'continuation_writing',
        topicKey: 'family_emotion',
        title: '除夕前夜教固执父亲使用视频通话（湖北模拟卷五 读后续写）',
        stem_text: [
          '67. 阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。',
          'For twenty years, my father had worn the same quiet pride like a heavy winter coat. A retired railway mechanic, he trusted steel wrenches, handwritten notebooks, and his scratched button phone that could only dial numbers and receive short texts. Whenever I suggested buying him a smartphone so we could see each other while I taught at a high school three provinces away, he always waved a calloused hand. “Voices travel just fine through wires,” he would declare. “Those glass screens only make simple things complicated.”',
          'Yet this winter was different. A heavy snowstorm forced me to stay at school helping supervise boarding students before the holiday, meaning I would not board the train home until the morning of the second day of the lunar new year. When I broke the news over the phone, my mother sighed softly, while my father cleared his throat and said, “Work comes first. Don’t worry about us.” Still, my mother later texted me a secret message: “He keeps staring at the calendar and asking whether the school cafeteria serves dumplings.”',
          'Determined not to let Spring Festival Eve pass without seeing their faces, I mailed a pre-set tablet to my aunt who lived downstairs, asking her to bring it up on the afternoon before New Year’s Eve—along with a handmade step-by-step card I had drawn with thick black arrows.',
          'When I called home that evening to check on them, my mother whispered that the tablet was sitting on the dining table, untouched. “Your dad says he doesn’t need a glowing toy,” she murmured, “though he wiped his reading glasses twice and walked past it three times.” A minute later, my father’s voice came onto the line, sounding slightly gruff. “You kids waste money on useless gadgets,” he began, yet he didn’t hang up.',
          'Fortunately, my cousin had set up a spare laptop at my aunt’s home for a test call, and I realized my father didn’t truly hate technology—he simply feared looking helpless in front of his family. If I stayed patient and let him take the lead, maybe the screen wouldn’t feel so cold after all.',
          '注意：',
          '1. 续写词数应为 150 个左右；',
          '2. 请按如下格式在答题卡的相应位置作答。',
          'Paragraph 1:',
          'That night, through the speakerphone, I asked my mother to hand him the bright green instruction card.',
          'Paragraph 2:',
          'When the first video call finally connected on Spring Festival Eve, my father froze for a second.'
        ].join('\n'),
        modelEssay: {
          tierLabel: '湖北新高考 23–25 分读后续写标杆范文（细节细腻 · 情感克制升华）',
          en: 'That night, through the speakerphone, I asked my mother to hand him the bright green instruction card. There was a brief silence before I heard the crisp rustle of paper. “Look at the first arrow, Dad—only one button,” I said gently, careful not to sound hurried. Reluctantly, he tapped the power key and squinted at the single green camera icon on the screen. “Just like turning on a radio,” he muttered, his tone softening. Guided step by step, he practiced touching the large icon twice until my aunt’s test ring chimed. By the time we hung up, he was tucking the card neatly beside his wrench toolbox.\nWhen the first video call finally connected on Spring Festival Eve, my father froze for a second. Then, leaning close to the tablet, he caught sight of my steaming bowl of dumplings and broke into a wide, boyish grin. His weathered fingers hovered carefully over the screen’s edge, as if afraid he might accidentally shatter the image. “Look at your mom’s red sweater—and the dumplings on the stove!” he called out proudly, turning the tablet slightly to show off the bustling kitchen. Watching his sparkling eyes fill the screen, I realized the glowing glass had quietly bridged three provinces, turning silent pride into shared warmth.',
          zh: '那天夜里，我透过免提电话请母亲把那张亮绿色的说明卡递给父亲。电话那头沉默了片刻，接着传来纸张清脆的沙沙声。“看第一个箭头，爸——只有一个按钮，”我放轻声音说道，生怕显得急躁。他有些勉强地按下电源键，眯起眼看向屏幕上唯一那个绿色的摄像头图标。“倒和拧开收音机差不多，”他嘀咕着，语气缓和了下来。在一步步引导下，他试着轻触了两下那个大图标，直到楼下姑姑家的测试铃声清脆响起。等我们挂断电话时，他正把那张卡片整齐地收进扳手工具箱旁。\n当除夕夜的第一通视频电话终于接通时，父亲整个人定住了片刻。紧接着，他凑近屏幕，一眼看见我面前热气腾腾的一碗饺子，顿时绽开像孩子般灿烂的笑容。他饱经风霜的手指小心翼翼地悬在屏幕边缘，仿佛生怕一不小心碰碎了画面。“瞧瞧你妈的红毛衣——还有灶上的饺子！”他自豪地大声喊道，微微转动平板电脑炫耀着热闹的厨房。望着屏幕里他闪闪发亮的眼睛，我明白这块发光的玻璃已悄然跨越三个省份，将沉默的骄傲化作了彼此相伴的温暖。'
        },
        templateFramework: [
          {
            stage: '第一段 · 破冰尝试与父爱软化（80词左右）',
            formula: '递过绿色指引卡 → 父亲嘴硬心软试按单键 → 类比“拧收音机”消除陌生感 → 测试成功并将卡片珍藏工具箱旁。',
            tip: '用纸张沙沙声、眯眼（squinted）、嘀咕（muttered）和收进工具箱的细节呼应前文“铁路机械师”人设！'
          },
          {
            stage: '第二段 · 除夕接通与隔空团圆（80词左右）',
            formula: '短暂愣神 → 看见饺子露笑 → 手指悬停护屏 → 转镜头炫耀厨房 → 点题“跨越三省连接亲情”。',
            tip: '用 steaming bowl of dumplings 精准呼应前文母亲短信细节，结尾回归主题“陪伴与代际理解”。'
          }
        ],
        writingAnalysis: {
          promptBreakdown: '本文讲述铁路机械师出身、固执节俭的父亲长期排斥智能手机，但作者因暴雪留校值守无法在除夕赶回家。母亲透露父亲嘴上不在意却偷偷擦眼镜看平板。续写需要紧扣“消除老人面对科技的窘迫感 + 除夕视频连线团圆”两条线推进，保留父亲“铁路机械师”与“不善言辞的骄傲”人物底色。',
          modelEssay: {
            tierLabel: '湖北新高考 23–25 分读后续写标杆范文（细节细腻 · 情感克制升华）',
            en: 'That night, through the speakerphone, I asked my mother to hand him the bright green instruction card. There was a brief silence before I heard the crisp rustle of paper. “Look at the first arrow, Dad—only one button,” I said gently, careful not to sound hurried. Reluctantly, he tapped the power key and squinted at the single green camera icon on the screen. “Just like turning on a radio,” he muttered, his tone softening. Guided step by step, he practiced touching the large icon twice until my aunt’s test ring chimed. By the time we hung up, he was tucking the card neatly beside his wrench toolbox.\nWhen the first video call finally connected on Spring Festival Eve, my father froze for a second. Then, leaning close to the tablet, he caught sight of my steaming bowl of dumplings and broke into a wide, boyish grin. His weathered fingers hovered carefully over the screen’s edge, as if afraid he might accidentally shatter the image. “Look at your mom’s red sweater—and the dumplings on the stove!” he called out proudly, turning the tablet slightly to show off the bustling kitchen. Watching his sparkling eyes fill the screen, I realized the glowing glass had quietly bridged three provinces, turning silent pride into shared warmth.',
            zh: '那天夜里，我透过免提电话请母亲把那张亮绿色的说明卡递给父亲。电话那头沉默了片刻，接着传来纸张清脆的沙沙声。“看第一个箭头，爸——只有一个按钮，”我放轻声音说道，生怕显得急躁。他有些勉强地按下电源键，眯起眼看向屏幕上唯一那个绿色的摄像头图标。“倒和拧开收音机差不多，”他嘀咕着，语气缓和了下来。在一步步引导下，他试着轻触了两下那个大图标，直到楼下姑姑家的测试铃声清脆响起。等我们挂断电话时，他正把那张卡片整齐地收进扳手工具箱旁。\n当除夕夜的第一通视频电话终于接通时，父亲整个人定住了片刻。紧接着，他凑近屏幕，一眼看见我面前热气腾腾的一碗饺子，顿时绽开像孩子般灿烂的笑容。他饱经风霜的手指小心翼翼地悬在屏幕边缘，仿佛生怕一不小心碰碎了画面。“瞧瞧你妈的红毛衣——还有灶上的饺子！”他自豪地大声喊道，微微转动平板电脑炫耀着热闹的厨房。望着屏幕里他闪闪发亮的眼睛，我明白这块发光的玻璃已悄然跨越三个省份，将沉默的骄傲化作了彼此相伴的温暖。'
          },
          continuationLogic: {
            para1Lead: 'That night, through the speakerphone, I asked my mother to hand him the bright green instruction card.',
            para1Focus: '父亲由嘴硬抗拒转向小心尝试：借助极简绿色单键指引卡、比作收音机降低门槛，成功完成一次测试拨打并把卡片郑重收好。',
            para2Lead: 'When the first video call finally connected on Spring Festival Eve, my father froze for a second.',
            para2Focus: '从愣神到展露孩童般笑容，呼应前文“学校食堂有没有饺子”的牵挂，以“转屏展示厨房”体现主动分享与跨越距离的亲情温暖。',
            emotionArc: '固执防备（reluctant/gruff）→ 耐心引导下的试探软化（softening）→ 除夕初见时的震撼与欣喜（froze → boyish grin → proud warmth）。',
            themeTieIn: '科技从不是冷冰冰的玻璃，耐心的沟通与设身处地的理解才能融化代际隔阂。'
          }
        },
        sentences: [
          {
            id: 's05_09_1',
            en: '“Look at the first arrow, Dad—only one button,” I said gently, careful not to sound hurried.',
            zh: '“看第一个箭头，爸——只有一个按钮，”我放轻声音说道，生怕显得急躁。',
            highlightWords: ['arrow', 'hurried']
          },
          {
            id: 's05_09_2',
            en: 'Reluctantly, he tapped the power key and squinted at the single green camera icon on the screen.',
            zh: '他有些勉强地按下电源键，眯起眼看向屏幕上唯一那个绿色的摄像头图标。',
            highlightWords: ['reluctantly', 'squint']
          },
          {
            id: 's05_09_3',
            en: 'Guided step by step, he practiced touching the large icon twice until my aunt’s test ring chimed.',
            zh: '在一步步引导下，他试着轻触了两下那个大图标，直到楼下姑姑家的测试铃声清脆响起。',
            highlightWords: ['chime']
          },
          {
            id: 's05_09_4',
            en: 'Then, leaning close to the tablet, he caught sight of my steaming bowl of dumplings and broke into a wide, boyish grin.',
            zh: '紧接着，他凑近屏幕，一眼看见我面前热气腾腾的一碗饺子，顿时绽开像孩子般灿烂的笑容。',
            highlightWords: ['steaming', 'grin']
          },
          {
            id: 's05_09_5',
            en: 'His weathered fingers hovered carefully over the screen’s edge, as if afraid he might accidentally shatter the image.',
            zh: '他饱经风霜的手指小心翼翼地悬在屏幕边缘，仿佛生怕一不小心碰碎了画面。',
            highlightWords: ['weathered', 'hover', 'shatter']
          },
          {
            id: 's05_09_6',
            en: 'Watching his sparkling eyes fill the screen, I realized the glowing glass had quietly bridged three provinces, turning silent pride into shared warmth.',
            zh: '望着屏幕里他闪闪发亮的眼睛，我明白这块发光的玻璃已悄然跨越三个省份，将沉默的骄傲化作了彼此相伴的温暖。',
            highlightWords: ['sparkling', 'bridge']
          }
        ],
        vocabNetwork: [
          {
            word: 'stubborn',
            phonetic: '/ˈstʌbən/',
            textbookRef: '人教版必修一 Unit 3 P38',
            polysemyAndPos: 'adj. 固执的，倔强的（stubborn pride）；顽固难除的（a stubborn stain）。',
            wordFamily: 'stubborn (adj.) → stubbornly (adv.) → stubbornness (n. 固执)',
            confusable: { pairs: 'stubborn（固执倔强的） vs. determined（意志坚定的）', mnemonic: '褒贬区分：determined 表积极的“坚定”；stubborn 多带点“嘴硬不听劝”的倔脾气。' },
            synonyms: 'obstinate, headstrong, inflexible',
            antonyms: 'flexible, agreeable, open-minded',
            collocations: 'stubborn pride / too stubborn to admit'
          },
          {
            word: 'supervise',
            phonetic: '/ˈsuːpəvaɪz/',
            textbookRef: '人教版选修四 Unit 5 P51',
            polysemyAndPos: 'v. 照看，监督，管理（supervise boarding students）。',
            wordFamily: 'supervise (v.) → supervision (n. 监管) → supervisor (n. 指导老师；主管)',
            confusable: { pairs: 'supervise（监督指导） vs. survive（幸存） vs. revise（复习）', mnemonic: 'super-(在上方)+vis(看)=在旁边看着指导(supervise)。' },
            synonyms: 'oversee, monitor, guide',
            antonyms: 'neglect, ignore',
            collocations: 'supervise students / under close supervision'
          },
          {
            word: 'reluctantly',
            phonetic: '/rɪˈlʌktəntli/',
            textbookRef: '人教版选修二 Unit 1 P5',
            polysemyAndPos: 'adv. 不情愿地，勉强地（reluctantly tapped the key）。',
            wordFamily: 'reluctant (adj. 不情愿的 be reluctant to do) → reluctantly (adv.) → reluctance (n.)',
            confusable: { pairs: 'reluctant（勉强不情愿） vs. eager（渴望） vs. willing（愿意）', mnemonic: 're-(往回)+luct(挣扎)=心里往回缩不太情愿(reluctant)。' },
            synonyms: 'unwillingly, hesitantly',
            antonyms: 'willingly, eagerly, readily',
            collocations: 'be reluctant to admit / nod reluctantly'
          },
          {
            word: 'squint',
            phonetic: '/skwɪnt/',
            textbookRef: '人教版选修一 Unit 4 P42',
            polysemyAndPos: 'v. 眯着眼睛看（squinted at the screen 续写老年人物经典神态动作！）。',
            wordFamily: 'squint (v./n.) → squinting (adj. 眯眼的)',
            confusable: { pairs: 'squint（眯眼细看） vs. stare（盯着看） vs. glance（瞥一眼）', mnemonic: '眼睛看不清小字时眯成一条缝(squint at)，续写描写老人极传神！' },
            synonyms: 'peer, narrow one’s eyes',
            antonyms: 'gaze wide-eyed',
            collocations: 'squint at the small print / squint in the sunlight'
          },
          {
            word: 'mutter',
            phonetic: '/ˈmʌtə(r)/',
            textbookRef: '人教版必修三 Unit 5 P54',
            polysemyAndPos: 'v. 轻声嘀咕，小声咕哝（muttered softly 续写嘴硬心软对话替代 said 必用词！）。',
            wordFamily: 'mutter (v./n.) → muttered (过去式)',
            confusable: { pairs: 'mutter（小声咕哝） vs. murmur（低语呢喃） vs. whisper（耳语）', mnemonic: 'mutter 带有一点不服气、小声嘀咕的意味，适合口嫌体正直的父亲。' },
            synonyms: 'grumble, murmur, mumble',
            antonyms: 'shout, exclaim, declare',
            collocations: 'mutter to oneself / mutter under one’s breath'
          },
          {
            word: 'hover',
            phonetic: '/ˈhɒvə(r)/',
            textbookRef: '人教版选修三 Unit 2 P19',
            polysemyAndPos: 'v. 悬停，徘徊犹豫（fingers hovered over the edge）；（鸟/直升机）盘旋。',
            wordFamily: 'hover (v.) → hovering (adj. 悬停的)',
            confusable: { pairs: 'hover（悬停/犹豫徘徊） vs. cover（覆盖）', mnemonic: '手悬在按钮上方不敢点下去就是 hover over；老鹰在天空盘旋也是 hover。' },
            synonyms: 'linger, pause, float',
            antonyms: 'press firmly, plunge',
            collocations: 'hover over the button / hover in the air'
          },
          {
            word: 'shatter',
            phonetic: '/ˈʃætə(r)/',
            textbookRef: '人教版必修一 Unit 4 P52',
            polysemyAndPos: 'v. 粉碎，打碎（shatter the image/silence/dream）；使极其震惊。',
            wordFamily: 'shatter (v.) → shattered (adj. 破碎的；心碎的)',
            confusable: { pairs: 'shatter（玻璃般碎裂） vs. shelter（庇护所）', mnemonic: 'sh-at-ter 听声如玻璃“哗啦”碎成渣(shatter)。' },
            synonyms: 'smash, break, crack',
            antonyms: 'mend, preserve, unite',
            collocations: 'shatter into pieces / shatter one’s dream'
          },
          {
            word: 'grin',
            phonetic: '/ɡrɪn/',
            textbookRef: '人教版选修一 Unit 4 P39',
            polysemyAndPos: 'n./v. 露齿大笑，咧嘴笑（broke into a wide, boyish grin；注意双写 n：grinned）。',
            wordFamily: 'grin (v./n. → grinned / grinning)',
            confusable: { pairs: 'grin（咧嘴大笑） vs. grim（冷峻严厉的）', mnemonic: 'grin 嘴角咧开笑开花；grim 结尾 m 抿紧嘴唇严肃冷峻。' },
            synonyms: 'beam, smile broadly',
            antonyms: 'frown, scowl',
            collocations: 'break into a wide grin / grin from ear to ear'
          }
        ],
        syntaxDissections: [
          {
            id: 's05_09_syn1',
            sentence: 'His weathered fingers hovered carefully over the screen’s edge, as if afraid he might accidentally shatter the image.',
            zh: '他饱经风霜的手指小心翼翼地悬在屏幕边缘，仿佛生怕一不小心碰碎了画面。',
            segments: [
              { text: 'His weathered fingers hovered carefully over the screen’s edge,', role: 'trunk', label: '主干：主语+谓语+状语' },
              { text: 'as if afraid he might accidentally shatter the image.', role: 'modifier', label: 'as if引导的方式状语从句省略结构(省略了 he was)' }
            ],
            trunkSummary: 'His fingers hovered over the screen’s edge.',
            modifierSummary: 'as if (he was) afraid... 省去主系部分，直接接形容词 afraid 及宾语从句，刻画父亲生疏而珍视的神态。',
            gaokaoGrammarPoint: '【读后续写+语法】1) as if + adj. 状语从句省略（省略主语和 be 动词）；2) weathered 形容“饱经风霜的（脸庞/双手）”，人物刻画极地道。',
            miniDrill: {
              prompt: '真题迁移微练：He held the porcelain cup with both hands, as if ____ (worry) it might slip.',
              answer: 'worried',
              tip: '主语 He 与 worry（感到担忧 be worried）呈被动心理状态，省略 he was 后填 worried。'
            }
          },
          {
            id: 's05_09_syn2',
            sentence: 'Watching his sparkling eyes fill the screen, I realized the glowing glass had quietly bridged three provinces, turning silent pride into shared warmth.',
            zh: '望着屏幕里他闪闪发亮的眼睛，我明白这块发光的玻璃已悄然跨越三个省份，将沉默的骄傲化作了彼此相伴的温暖。',
            segments: [
              { text: 'Watching his sparkling eyes fill the screen,', role: 'modifier', label: '现在分词作时间状语(watch sb./sth. do)' },
              { text: 'I realized the glowing glass had quietly bridged three provinces,', role: 'trunk', label: '主干：主语+谓语+宾语从句(过去完成时)' },
              { text: 'turning silent pride into shared warmth.', role: 'modifier', label: '现在分词短语作结果状语(主旨升华)' }
            ],
            trunkSummary: 'I realized the glowing glass had bridged three provinces.',
            modifierSummary: '首尾两处现在分词（Watching... / turning...）夹心包裹主干，兼顾画面感与情感升华，是续写末句典范。',
            gaokaoGrammarPoint: '【读后续写满分句型】1) watch + 宾语 + 动词原形 fill（看见动作全过程）；2) 结尾“主句 + , turning A into B”精准点题升华。',
            miniDrill: {
              prompt: '真题迁移微练：____ (see) his father smile at the camera, the boy felt distance melt away.',
              answer: 'Seeing',
              tip: '主语 the boy 主动看见，用现在分词 Seeing 作时间/原因状语。'
            }
          }
        ],
        questionAnalyses: [
          {
            qNo: '续写段落1', score: 12, typeTag: '行动破冰 · 人物性格一致',
            stem: 'That night, through the speakerphone, I asked my mother to hand him the bright green instruction card.',
            answer: '紧扣父亲“机械师/嘴硬心软”底色，描写从勉强拿起卡片、比作收音机到试拨成功并收进工具箱的过程。',
            evidenceQuote: '“Just like turning on a radio,” he muttered, his tone softening... tucking the card neatly beside his wrench toolbox.',
            paraphraseMap: '用 tool-box、squinted、muttered 等细节呼应前文“retired railway mechanic / calloused hand”设定',
            distractors: '避免写父亲一分钟就突然变成平板高手，或写得毫无性格转变过程。',
            analysis: '第一段重在“以耐心拆解恐惧”，通过物理动作与简短对话体现父子双向奔赴，为除夕连线做好铺垫。'
          },
          {
            qNo: '续写段落2', score: 13, typeTag: '情感爆发 · 前后伏笔回收',
            stem: 'When the first video call finally connected on Spring Festival Eve, my father froze for a second.',
            answer: '精准回收前文母亲短信中的“dumplings”伏笔，刻画父亲从惊喜定格、悬指护屏到主动展示厨房的温情高潮。',
            evidenceQuote: 'caught sight of my steaming bowl of dumplings and broke into a wide, boyish grin... turning silent pride into shared warmth.',
            paraphraseMap: '通过 steaming bowl of dumplings 与 bustling kitchen 形成隔空团圆闭环，尾句自然收束主题',
            distractors: '避免在第二段突然改成自己连夜坐车赶回家，偏离题目所给首句“video call connected on Spring Festival Eve”。',
            analysis: '第二段紧扣“跨越距离的屏幕团圆”，情绪层层推进并在末句以“turning silent pride into shared warmth”点睛升华。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 家庭亲情迁移 1',
            source: '放下骄傲、率先伸出理解之手，消融了父子之间长达数月的沉默隔阂。',
            reference: 'Swallowing their pride and reaching out first melted away months of silent tension between father and son.',
            keyPoints: [{ label: 'swallow pride / melt away tension', patterns: ['pride', 'tension'] }]
          },
          {
            directionLabel: '汉译英 · 家庭亲情迁移 2',
            source: '学会设身处地替家人着想，才能用温柔与耐心修补隔阂。',
            reference: 'Learning to put ourselves in our family’s shoes helps mend distance with tenderness and patience.',
            keyPoints: [{ label: 'put ourselves in ... shoes', patterns: ['shoes', 'patience'] }]
          }
        ]
      }
    ]
  },
  {
    paper_year: '2025',
    paper_region: '湖北新高考模拟卷（六）',
    source_file_name: '2025年湖北新高考英语模拟精编卷（六）.docx',
    passages: [
      // ==================== SET 06 · 01 Reading A (career_lifelong_learning) ====================
      {
        q_id: 'qb_en_hb_s06_01',
        sectionKey: 'reading_a',
        topicKey: 'career_lifelong_learning',
        title: '周末木工与陶艺职业技能强化工坊（湖北模拟卷六 A篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Vocational Woodworking & Ceramics Weekend Intensives',
          'Looking to pick up practical craft skills without quitting your weekday studies or job? Harbor Technical Workshop offers four small-group weekend intensives led by master craftspeople. All tools, safety goggles, and raw materials are included in the tuition.',
          '1. Timber Joinery Basics (Sat & Sun, 9:00–16:00)',
          'Learn how to measure, saw, and assemble a sturdy solid-oak step stool using classic mortise-and-tenon joints—no metal screws required. Maximum class size: 10 learners. Tuition: $160. Closed-toe leather shoes are mandatory in the woodshop.',
          '2. Wheel-Thrown Stoneware (Saturday Only, 9:30–17:30)',
          'From centering wet clay on the electric wheel to trimming clean foot rings, this one-day intensive helps beginners shape two durable soup bowls. Your pieces are glazed and kiln-fired by workshop technicians and ready for pickup in two weeks. Tuition: $115 (12 seats).',
          '3. Bamboo & Cane Furniture Repair (Sunday Only, 10:00–16:30)',
          'Ideal for learners interested in sustainable home restoration, this studio session teaches traditional weaving patterns used to mend sagging chair seats. Bring one damaged wooden frame if you have one, or practice on a studio sample. Tuition: $95 (8 seats).',
          '4. Natural Wood Finishing & Carving (Sat & Sun, 13:00–17:30)',
          'Focus on hand-planing, carving shallow relief spoons, and applying food-safe beeswax and walnut oil. Experienced instructors adapt steps for left-handed carvers upon request. Tuition: $130 (10 seats). Full-time high school and college students receive a 15% discount with valid ID.',
          '',
          '21. Which workshop restricts its seats to the smallest group of learners?',
          'A. Timber Joinery Basics.',
          'B. Wheel-Thrown Stoneware.',
          'C. Bamboo & Cane Furniture Repair.',
          'D. Natural Wood Finishing & Carving.',
          '22. What is special about Wheel-Thrown Stoneware?',
          'A. It requires bringing your own protective goggles.',
          'B. It costs the least among all four intensives.',
          'C. Finished bowls must be collected at a later date.',
          'D. Students receive a 15% discount with a student card.',
          '23. How much would a full-time college student pay for Natural Wood Finishing & Carving?',
          'A. $95.',
          'B. $110.50.',
          'C. $115.',
          'D. $130.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_01_1',
            en: 'Looking to pick up practical craft skills without quitting your weekday studies or job?',
            zh: '想在不放弃工作日学业或工作的前提下掌握实用的手工技艺吗？',
            highlightWords: ['practical', 'craft']
          },
          {
            id: 's06_01_2',
            en: 'Harbor Technical Workshop offers four small-group weekend intensives led by master craftspeople.',
            zh: '海港技术工坊推出四门由资深匠人授课老师带领的小班制周末强化课程。',
            highlightWords: ['intensive', 'craftspeople']
          },
          {
            id: 's06_01_3',
            en: 'Learn how to measure, saw, and assemble a sturdy solid-oak step stool using classic mortise-and-tenon joints—no metal screws required.',
            zh: '学习如何测量、锯切并使用经典榫卯结构组装一把结实的实木橡木脚凳——全程无需金属螺丝。',
            highlightWords: ['assemble', 'sturdy']
          },
          {
            id: 's06_01_4',
            en: 'Your pieces are glazed and kiln-fired by workshop technicians and ready for pickup in two weeks.',
            zh: '你的作品将由工坊技术员施釉并入窑烧制，两周后即可前来领取。',
            highlightWords: ['technician', 'pickup']
          },
          {
            id: 's06_01_5',
            en: 'Ideal for learners interested in sustainable home restoration, this studio session teaches traditional weaving patterns used to mend sagging chair seats.',
            zh: '本课程非常适合对可持续家居修复感兴趣的学习者，将教授用于修补塌陷椅面的传统编织技法。',
            highlightWords: ['restoration', 'mend']
          },
          {
            id: 's06_01_6',
            en: 'Full-time high school and college students receive a 15% discount with valid ID.',
            zh: '全日制高中生及大学生凭有效证件可享受八五折优惠。',
            highlightWords: ['discount', 'valid']
          }
        ],
        vocabNetwork: [
          {
            word: 'vocational',
            phonetic: '/vəʊˈkeɪʃənl/',
            textbookRef: '人教版选修四 Unit 5 P50',
            polysemyAndPos: 'adj. 职业的，职业技能培训的（vocational education/training 职业教育）。',
            wordFamily: 'vocation (n. 职业；使命感) → vocational (adj.)',
            confusable: { pairs: 'vocational（职业技能的） vs. vacation（假期）', mnemonic: 'voc-（召唤/职业声望）→ vocation 职业使命；vac-（空着的时间）→ vacation 假期。' },
            synonyms: 'occupational, professional, technical',
            antonyms: 'purely theoretical, recreational',
            collocations: 'vocational training / vocational skills'
          },
          {
            word: 'intensive',
            phonetic: '/ɪnˈtensɪv/',
            textbookRef: '人教版选修二 Unit 1 P7',
            polysemyAndPos: 'adj. 强化的，密集的（intensive reading 精读）；n. 短期集训强化班（weekend intensives）。',
            wordFamily: 'intense (adj. 强烈的) → intensely (adv.) → intensify (v. 增强) → intensive (adj./n.)',
            confusable: { pairs: 'intensive（密集强化的） vs. extensive（广泛的/泛读）', mnemonic: 'in-往里钻得深=精读/强化(intensive)；ex-往外铺得广=泛读/广泛(extensive)。' },
            synonyms: 'concentrated, crash, focused',
            antonyms: 'extensive, relaxed, casual',
            collocations: 'weekend intensive / intensive course / labor-intensive'
          },
          {
            word: 'assemble',
            phonetic: '/əˈsembl/',
            textbookRef: '人教版必修三 Unit 1 P8',
            polysemyAndPos: 'v. 组装，装配（assemble a step stool）；集合，聚集。',
            wordFamily: 'assemble (v.) → assembly (n. 装配；集会)',
            confusable: { pairs: 'assemble（组装/集合） vs. resemble（与……相似）', mnemonic: 'as-semble 把零件凑到一起=组装(assemble)；re-semble 长得像=相似(resemble)。' },
            synonyms: 'put together, construct, gather',
            antonyms: 'dismantle, take apart, scatter',
            collocations: 'assemble furniture / assembly line / morning assembly'
          },
          {
            word: 'sturdy',
            phonetic: '/ˈstɜːdi/',
            textbookRef: '人教版选修三 Unit 2 P17',
            polysemyAndPos: 'adj. 结实的，坚固耐用的（a sturdy solid-oak step stool）；强壮的。',
            wordFamily: 'sturdy (adj.) → sturdily (adv.) → sturdiness (n. 坚固)',
            confusable: { pairs: 'sturdy（结实耐用的） vs. steady（平稳的）', mnemonic: 'stur-像硬木结构一样结实(sturdy)；stead-站得稳(steady)。' },
            synonyms: 'solid, durable, tough, robust',
            antonyms: 'fragile, flimsy, weak',
            collocations: 'a sturdy stool / sturdy boots / sturdy construction'
          },
          {
            word: 'mandatory',
            phonetic: '/ˈmændətəri/',
            textbookRef: '人教版选修四 Unit 3 P30',
            polysemyAndPos: 'adj. 强制性的，必须遵守的（closed-toe shoes are mandatory）。',
            wordFamily: 'mandate (n./v. 授权；强制要求) → mandatory (adj.)',
            confusable: { pairs: 'mandatory（强制必做的） vs. optional（自愿可选的）', mnemonic: 'mand-(命令)+atory=按指令必须执行的=强制的(mandatory)。' },
            synonyms: 'compulsory, required, obligatory',
            antonyms: 'optional, voluntary',
            collocations: 'be mandatory for / mandatory safety gear'
          },
          {
            word: 'durable',
            phonetic: '/ˈdjʊərəbl/',
            textbookRef: '人教版选修一 Unit 2 P19',
            polysemyAndPos: 'adj. 耐用的，持久的（durable soup bowls）。',
            wordFamily: 'endure (v. 持续；忍受) → duration (n. 持续时间) → durable (adj.)',
            confusable: { pairs: 'durable（耐用的） vs. adorable（可爱的）', mnemonic: 'dur-(持久，同 during)=用得久的=耐用的(durable)。' },
            synonyms: 'long-lasting, tough, resilient',
            antonyms: 'fragile, disposable, short-lived',
            collocations: 'durable goods / durable materials'
          },
          {
            word: 'restoration',
            phonetic: '/ˌrestəˈreɪʃn/',
            textbookRef: '人教版必修二 Unit 1 P7',
            polysemyAndPos: 'n. 修复，复原，恢复（home restoration / ecological restoration）。',
            wordFamily: 'restore (v. 恢复；修复) → restoration (n.)',
            confusable: { pairs: 'restoration（修复复原） vs. reservation（预订/保留）', mnemonic: 're-(重新)+store(保存完好)=修复还原(restore/restoration)。' },
            synonyms: 'repair, renovation, revival',
            antonyms: 'damage, destruction, decay',
            collocations: 'furniture restoration / under restoration'
          },
          {
            word: 'valid',
            phonetic: '/ˈvælɪd/',
            textbookRef: '人教版必修三 Unit 5 P53',
            polysemyAndPos: 'adj. 有效的，合法的（with valid ID）；站得住脚的，有充分根据的（a valid argument）。',
            wordFamily: 'valid (adj.) → validity (n. 有效性) → validate (v. 验证)',
            confusable: { pairs: 'valid（有效的/有理的） vs. vivid（生动的） vs. void（无效的/空虚）', mnemonic: 'val-(强壮有价值，同 value)=站得住且在有效期内的(valid)。' },
            synonyms: 'effective, legitimate, sound',
            antonyms: 'invalid, expired, groundless',
            collocations: 'valid ID / remain valid for / make a valid point'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_01_syn1',
            sentence: 'Harbor Technical Workshop offers four small-group weekend intensives led by master craftspeople.',
            zh: '海港技术工坊推出四门由资深匠人授课老师带领的小班制周末强化课程。',
            segments: [
              { text: 'Harbor Technical Workshop offers four small-group weekend intensives', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'led by master craftspeople.', role: 'modifier', label: '过去分词短语作后置定语(修饰 intensives)' }
            ],
            trunkSummary: 'Harbor Technical Workshop offers four weekend intensives.',
            modifierSummary: 'intensives 与 lead 为被动关系（课程由匠人带领），用过去分词短语 led by... 简洁修饰。',
            gaokaoGrammarPoint: '【语法填空高频】名词 intensives 后直接接 led by...，无连接词且表被动，注意 lead 的过去分词拼写为 led（切忌误拼为 leaded）。',
            miniDrill: {
              prompt: '真题迁移微练：Students joined a ceramic class ____ (teach) by a veteran potter.',
              answer: 'taught',
              tip: 'ceramic class 与 teach 为被动关系，用过去分词 taught 作后置定语。'
            }
          },
          {
            id: 's06_01_syn2',
            sentence: 'Ideal for learners interested in sustainable home restoration, this studio session teaches traditional weaving patterns used to mend sagging chair seats.',
            zh: '本课程非常适合对可持续家居修复感兴趣的学习者，将教授用于修补塌陷椅面的传统编织技法。',
            segments: [
              { text: 'Ideal for learners interested in sustainable home restoration,', role: 'modifier', label: '形容词短语置句首作原因/说明状语' },
              { text: 'this studio session teaches traditional weaving patterns', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'used to mend sagging chair seats.', role: 'modifier', label: '过去分词短语作后置定语(be used to do 被用来做)' }
            ],
            trunkSummary: 'this studio session teaches traditional weaving patterns.',
            modifierSummary: '句首形容词短语 Ideal for... 作状语说明课程定位；句尾 used to mend... 意为“被用来修补”。',
            gaokaoGrammarPoint: '【句首形容词状语+易混辨析】区分 patterns (which are) used to mend（被用来修补，表目的用不定式）与 be used to doing（习惯于做）。',
            miniDrill: {
              prompt: '真题迁移微练：This simple hand tool ____ (use) to smooth rough oak edges before oiling.',
              answer: 'is used',
              tip: '工具被用来打磨边缘，且为一般性原理介绍，用被动语态 is used to do。'
            }
          }
        ],
        questions: [
          {
            qNo: 21, score: 2.5, typeTag: '细节理解 · 数据对比',
            stem: '21. Which workshop restricts its seats to the smallest group of learners?',
            options: ['A. Timber Joinery Basics.', 'B. Wheel-Thrown Stoneware.', 'C. Bamboo & Cane Furniture Repair.', 'D. Natural Wood Finishing & Carving.'],
            answer: 'C',
            evidenceQuote: '3. Bamboo & Cane Furniture Repair... Tuition: $95 (8 seats).',
            paraphraseMap: '8 seats（仅限8个名额）vs. 10 / 12 seats ⇄ C. Bamboo & Cane Furniture Repair',
            distractors: 'A 与 D 均为 10 个名额，B 为 12 个名额，均多于竹藤家居修复课的 8 个名额。',
            analysis: '逐一比对四门课程限额：木工榫卯 10 人、拉坯陶艺 12 人、竹藤家具修复 8 人、木器涂蜡雕刻 10 人，人数最少的是 C 项，故选 C。'
          },
          {
            qNo: 22, score: 2.5, typeTag: '细节理解 · 流程特征',
            stem: '22. What is special about Wheel-Thrown Stoneware?',
            options: ['A. It requires bringing your own protective goggles.', 'B. It costs the least among all four intensives.', 'C. Finished bowls must be collected at a later date.', 'D. Students receive a 15% discount with a student card.'],
            answer: 'C',
            evidenceQuote: 'Your pieces are glazed and kiln-fired by workshop technicians and ready for pickup in two weeks.',
            paraphraseMap: 'ready for pickup in two weeks（两周后才可领取） ⇄ C. Finished bowls must be collected at a later date',
            distractors: 'A. 导语明确说明所有工具、护目镜和材料均包含在学费内；B. 学费最低是 $95 的竹藤课；D. 全日制学生八五折优惠仅标注在第四门课。',
            analysis: '陶艺课作品须由技术员施釉窑烧，两周后方可领取，这正是其有别于其他木竹手作课的特色，故选 C。'
          },
          {
            qNo: 23, score: 2.5, typeTag: '数字计算 · 费用折扣',
            stem: '23. How much would a full-time college student pay for Natural Wood Finishing & Carving?',
            options: ['A. $95.', 'B. $110.50.', 'C. $115.', 'D. $130.'],
            answer: 'B',
            evidenceQuote: 'Tuition: $130 (10 seats). Full-time high school and college students receive a 15% discount with valid ID.',
            paraphraseMap: '$130 × (1 - 15%) = $130 × 0.85 = $110.50 ⇄ B. $110.50',
            distractors: 'A. $95 是竹藤课原价；C. $115 是陶艺课原价；D. $130 未计算 15% 学生折扣。',
            analysis: '该课程原价 130 美元，全日制大学新生凭有效证件享受八五折（减免 15%，即 19.50 美元），实付 110.50 美元，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 技能学习迁移 1',
            source: '参加手工实践工坊能帮助年轻人把课堂理论与动手实践结合起来。',
            reference: 'Joining hands-on craft workshops helps young people bridge theory with practical experience.',
            keyPoints: [{ label: 'bridge theory with ... practice', patterns: ['bridge', 'hands-on'] }]
          },
          {
            directionLabel: '汉译英 · 技能学习迁移 2',
            source: '掌握一门实用技艺能让我们不断拓宽眼界、增强适应力。',
            reference: 'Mastering a practical craft enables us to broaden our horizons and become more adaptable.',
            keyPoints: [{ label: 'broaden horizons', patterns: ['broaden', 'horizons'] }]
          }
        ]
      },
      // ==================== SET 06 · 02 Reading B (charity_community) ====================
      {
        q_id: 'qb_en_hb_s06_02',
        sectionKey: 'reading_b',
        topicKey: 'charity_community',
        title: '地铁 B 出口的雨天共享伞架（湖北模拟卷六 B篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Every June, sudden afternoon downpours turn Subway Exit B into a crowded waiting room. Commuters huddle under the narrow concrete awning, checking weather apps and sighing at sheets of gray rain. Across the street, Mrs. Tang used to watch soaked high school students sprint toward the bus stop with backpacks held over their heads.',
          'Mrs. Tang ran a tiny shoe-repair stall tucked beside the exit’s flower kiosk. After one particularly fierce storm left a dozen elderly shoppers and teenagers stranded for an hour, she dragged an unused pine bookshelf from her back room, sanded its rough edges, and painted a bright yellow sign on top: “Borrow Dry, Return Kindness.”',
          'That evening, she filled the rack with fourteen mismatched umbrellas—some repaired from broken ribs neighbors had thrown away, others donated by her married daughter. There were no locks, QR codes, or deposit boxes. Anyone caught off guard by rain could simply take one and bring it back when the sky cleared.',
          'The first month tested her patience. By mid-July, only three umbrellas remained on the shelf. A neighbor leaning over the flower counter shook his head and muttered, “People take what’s free and never look back. You’re wasting your time.” Mrs. Tang felt a quiet sting of doubt, yet she kept repairing discarded umbrellas she found near trash bins.',
          'Then, on a sunny Monday morning in August, something shifted. Mrs. Tang unlocked her stall to find not only eleven returned umbrellas neatly dried and folded, but also four brand-new folding ones tied with a handwritten card: “Thank you for keeping my daughter dry before her final exam.” Over the autumn, office workers began leaving extra umbrellas before traveling, and a middle school art class repainted the faded yellow board with cheerful raindrops.',
          'Today, the shelf holds nearly thirty umbrellas, and Exit B rarely looks gloomy during storms. “A good umbrella does more than block rain,” Mrs. Tang says, wiping dust from the wooden frame. “It reminds strangers that someone in this rush-hour city is looking out for them.”',
          '',
          '24. What inspired Mrs. Tang to set up the umbrella sharing shelf?',
          'A. Her daughter’s suggestion to clear out old furniture.',
          'B. Seeing people trapped by heavy rain outside the subway.',
          'C. A local art class offering to paint a community signboard.',
          'D. Noticeable profits from repairing broken umbrellas for commuters.',
          '25. Why did Mrs. Tang’s neighbor doubt the sharing shelf in July?',
          'A. The pine bookshelf looked too worn out for public use.',
          'B. Commuters preferred scanning QR codes to borrow umbrellas.',
          'C. Most of the umbrellas had not been returned after a month.',
          'D. Rainstorms had damaged the repaired frames beyond use.',
          '26. What happened in August that encouraged Mrs. Tang?',
          'A. The subway station installed an official umbrella locker.',
          'B. Borrowers returned umbrellas and strangers added new ones.',
          'C. Elderly shoppers volunteered to guard the shelf every morning.',
          'D. A local newspaper interviewed her about the flower kiosk.',
          '27. What does the story mainly convey?',
          'A. Public rules are necessary to stop selfish behavior.',
          'B. Small acts of trust can build warmth across a busy city.',
          'C. Handmade items last longer than store-bought products.',
          'D. Weather forecasts are often unreliable in summer.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_02_1',
            en: 'Commuters huddle under the narrow concrete awning, checking weather apps and sighing at sheets of gray rain.',
            zh: '通勤者们挤在狭窄的水泥雨棚下，一边刷着天气软件，一边对着灰蒙蒙的雨幕叹气。',
            highlightWords: ['commuter', 'huddle']
          },
          {
            id: 's06_02_2',
            en: 'After one particularly fierce storm left a dozen elderly shoppers and teenagers stranded for an hour, she dragged an unused pine bookshelf from her back room, sanded its rough edges, and painted a bright yellow sign on top: “Borrow Dry, Return Kindness.”',
            zh: '一场格外猛烈的暴雨让十来位老人和青少年被困了一个小时后，她从里屋拖出一个闲置的松木书架，打磨去毛刺，并在顶部漆上一块亮黄色木牌：“借伞避雨，归还善意。”',
            highlightWords: ['strand', 'rough']
          },
          {
            id: 's06_02_3',
            en: 'Anyone caught off guard by rain could simply take one and bring it back when the sky cleared.',
            zh: '任何被突如其来的大雨淋个措手不及的人都可以直接取走一把，等天晴后再送回即可。',
            highlightWords: ['guard']
          },
          {
            id: 's06_02_4',
            en: 'Mrs. Tang felt a quiet sting of doubt, yet she kept repairing discarded umbrellas she found near trash bins.',
            zh: '唐阿姨心里涌起一阵隐隐的动摇，但她依然坚持修补自己在垃圾桶旁捡到的废弃雨伞。',
            highlightWords: ['sting', 'discarded']
          },
          {
            id: 's06_02_5',
            en: 'Mrs. Tang unlocked her stall to find not only eleven returned umbrellas neatly dried and folded, but also four brand-new folding ones tied with a handwritten card: “Thank you for keeping my daughter dry before her final exam.”',
            zh: '唐阿姨打开摊位锁时，发现不仅有十把晾干叠齐的归还雨伞，还有四把崭新的折叠伞，上面系着一张手写卡片：“谢谢您在女儿期末考试前为她遮风挡雨。”',
            highlightWords: ['folded', 'handwritten']
          },
          {
            id: 's06_02_6',
            en: '“It reminds strangers that someone in this rush-hour city is looking out for them.”',
            zh: '“它提醒陌生人，在这座早晚高峰奔忙的城市里，总有人在默默惦记着他们。”',
            highlightWords: ['remind']
          }
        ],
        vocabNetwork: [
          {
            word: 'commuter',
            phonetic: '/kəˈmjuːtə(r)/',
            textbookRef: '人教版选修一 Unit 2 P14',
            polysemyAndPos: 'n. 上下班往返的通勤者（rush-hour commuters）。',
            wordFamily: 'commute (v. 通勤 n. 通勤路程) → commuter (n.)',
            confusable: { pairs: 'commuter（通勤上班族） vs. community（社区） vs. consumer（消费者）', mnemonic: 'com-(共同)+mut(移动，同 mutual)=每天早晚共同往返移动的通勤族(commuter)。' },
            synonyms: 'traveler, passenger, daily rider',
            antonyms: 'homebody, remote worker',
            collocations: 'daily commute / subway commuters'
          },
          {
            word: 'strand',
            phonetic: '/strænd/',
            textbookRef: '人教版必修二 Unit 4 P44',
            polysemyAndPos: 'v. 使滞留，使处于困境（be/leave stranded by rain 被大雨困住）；n. 海岸；一缕线。',
            wordFamily: 'strand (v./n.) → stranded (adj. 被困住的，滞留的)',
            confusable: { pairs: 'stranded（滞留被困的） vs. standard（标准）', mnemonic: '船搁浅在沙滩(strand)上动弹不得=被困滞留(stranded)。' },
            synonyms: 'trap, maroon, leave helpless',
            antonyms: 'rescue, release, assist',
            collocations: 'left stranded by the storm / stranded passengers'
          },
          {
            word: 'deposit',
            phonetic: '/dɪˈpɒzɪt/',
            textbookRef: '人教版必修三 Unit 5 P53',
            polysemyAndPos: 'n. 押金（no deposit boxes 免押金）；存款；沉积物；v. 存入，放下。',
            wordFamily: 'deposit (n./v.) → depositor (n. 存款人)',
            confusable: { pairs: 'deposit（押金/存款） vs. opposite（相反的/对面）', mnemonic: 'de-向下 + posit(放)=先放一笔钱作担保=押金(deposit)。' },
            synonyms: 'security, down payment, pledge',
            antonyms: 'refund, withdrawal',
            collocations: 'deposit box / pay a deposit / security deposit'
          },
          {
            word: 'discarded',
            phonetic: '/dɪsˈkɑːdɪd/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'adj. 被丢弃的，废弃的（discarded umbrellas）。',
            wordFamily: 'discard (v. 丢弃，抛弃) → discarded (adj.)',
            confusable: { pairs: 'discard（扔掉废弃物） vs. regard（看待） vs. guard（守卫）', mnemonic: 'dis-(移走)+card(纸牌)=打牌时把废牌甩掉=丢弃(discard)。' },
            synonyms: 'abandoned, thrown-away, cast-off',
            antonyms: 'kept, cherished, preserved',
            collocations: 'discarded items / repair discarded umbrellas'
          },
          {
            word: 'sting',
            phonetic: '/stɪŋ/',
            textbookRef: '人教版选修二 Unit 5 P51',
            polysemyAndPos: 'n. 刺痛，内心一阵酸楚（a quiet sting of doubt）；v. 叮咬，刺痛（sting-stung-stung）。',
            wordFamily: 'sting (v./n.) → stinging (adj. 刺痛的，尖刻的)',
            confusable: { pairs: 'sting（刺痛/蜂蜇） vs. string（细绳） vs. swing（摇摆）', mnemonic: '比 string 少了个 r 像根细细的蜂刺，扎一下心里泛起酸楚刺痛(a sting of doubt)。' },
            synonyms: 'pang, ache, prick',
            antonyms: 'comfort, soothe',
            collocations: 'a sting of doubt / bee sting'
          },
          {
            word: 'neatly',
            phonetic: '/ˈniːtli/',
            textbookRef: '人教版必修一 Unit 1 P15',
            polysemyAndPos: 'adv. 整洁地，有条理地（neatly dried and folded 晾干叠得整整齐齐）。',
            wordFamily: 'neat (adj. 整洁的；巧妙的) → neatly (adv.) → neatness (n. 整洁)',
            confusable: { pairs: 'neatly（整洁地） vs. nearly（几乎）', mnemonic: 't 像一把小尺子排得齐整=整洁(neatly)；r 像接近的弧线=几乎(nearly)。' },
            synonyms: 'tidily, cleanly, orderly',
            antonyms: 'messily, carelessly',
            collocations: 'neatly folded / neatly arranged'
          },
          {
            word: 'gloomy',
            phonetic: '/ˈɡluːmi/',
            textbookRef: '人教版选修一 Unit 4 P40',
            polysemyAndPos: 'adj. 阴郁沉闷的，昏暗的（rarely looks gloomy）；令人沮丧的。',
            wordFamily: 'gloom (n. 阴暗；忧郁) → gloomy (adj.) → gloomily (adv.)',
            confusable: { pairs: 'gloomy（阴暗忧郁的） vs. blooming（盛开的）', mnemonic: 'gl-oo-my 像阴天乌云压顶让人心情沉闷(gloomy)；bl-oom 则是花朵灿烂盛开(bloom)。' },
            synonyms: 'bleak, dreary, downcast',
            antonyms: 'bright, cheerful, sunny',
            collocations: 'gloomy weather / gloomy atmosphere'
          },
          {
            word: 'kindness',
            phonetic: '/ˈkaɪndnəs/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'n. 善意，仁慈，善举（Return Kindness；random acts of kindness）。',
            wordFamily: 'kind (adj.) → kindly (adv./adj.) → kindness (n.)',
            confusable: { pairs: 'kindness（善意） vs. fondness（喜爱）', mnemonic: 'kind + -ness 抽象名词后缀，高考高频核心德育名词。' },
            synonyms: 'warmth, generosity, goodwill',
            antonyms: 'cruelty, indifference, selfishness',
            collocations: 'return kindness / act of kindness / out of kindness'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_02_syn1',
            sentence: 'After one particularly fierce storm left a dozen elderly shoppers and teenagers stranded for an hour, she dragged an unused pine bookshelf from her back room, sanded its rough edges, and painted a bright yellow sign on top: “Borrow Dry, Return Kindness.”',
            zh: '一场格外猛烈的暴雨让十来位老人和青少年被困了一个小时后，她从里屋拖出一个闲置的松木书架，打磨去毛刺，并在顶部漆上一块亮黄色木牌：“借伞避雨，归还善意。”',
            segments: [
              { text: 'After one particularly fierce storm left a dozen elderly shoppers and teenagers stranded for an hour,', role: 'modifier', label: 'After时间状语从句(leave+宾语+过去分词宾补)' },
              { text: 'she dragged an unused pine bookshelf from her back room, sanded its rough edges, and painted a bright yellow sign on top:', role: 'trunk', label: '主干：主语+三个并列谓语(dragged..., sanded..., and painted...)' }
            ],
            trunkSummary: 'she dragged a bookshelf, sanded its edges, and painted a sign.',
            modifierSummary: '从句考查 leave + sb. + stranded（使某人滞留处于某状态）；主句用 A, B, and C 三连动作链刻画人物行动力。',
            gaokaoGrammarPoint: '【语法填空+续写动作链】1) leave + 宾语 + 过去分词宾补（people 与 strand 为被动关系）；2) 三连动词并列时态一致（dragged, sanded, and painted）。',
            miniDrill: {
              prompt: '真题迁移微练：A sudden downpour left dozens of students ____ (strand) at the school gate without umbrellas.',
              answer: 'stranded',
              tip: 'students 与 strand 为被动关系（学生被雨水困住），用过去分词 stranded 作宾补。'
            }
          },
          {
            id: 's06_02_syn2',
            sentence: 'Mrs. Tang unlocked her stall to find not only eleven returned umbrellas neatly dried and folded, but also four brand-new folding ones tied with a handwritten card.',
            zh: '唐阿姨打开摊位锁时，发现不仅有十把晾干叠齐的归还雨伞，还有四把崭新的折叠伞，上面系着一张手写卡片。',
            segments: [
              { text: 'Mrs. Tang unlocked her stall', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'to find', role: 'modifier', label: '不定式作结果状语(表示意料之外的惊喜发现)' },
              { text: 'not only eleven returned umbrellas neatly dried and folded, but also four brand-new folding ones tied with a handwritten card.', role: 'modifier', label: 'not only... but also 并列宾语+过去分词定语' }
            ],
            trunkSummary: 'Mrs. Tang unlocked her stall to find umbrellas.',
            modifierSummary: 'to find 在此处表出乎意料的惊喜结果；对比 dried and folded（被晾干叠好）与 folding ones（可折叠的伞）。',
            gaokaoGrammarPoint: '【语法填空难点】区分 folding umbrella（正在/可折叠功能→现在分词作前置定语）与 folded umbrella（被折叠好的→过去分词）。',
            miniDrill: {
              prompt: '真题迁移微练：She opened the box only ____ (find) a warm thank-you note tucked inside.',
              answer: 'to find',
              tip: 'only to do sth. 表示“结果却发现/出乎意料地看到”，用不定式 to find。'
            }
          }
        ],
        questions: [
          {
            qNo: 24, score: 2.5, typeTag: '因果细节 · 人物动机',
            stem: '24. What inspired Mrs. Tang to set up the umbrella sharing shelf?',
            options: ['A. Her daughter’s suggestion to clear out old furniture.', 'B. Seeing people trapped by heavy rain outside the subway.', 'C. A local art class offering to paint a community signboard.', 'D. Noticeable profits from repairing broken umbrellas for commuters.'],
            answer: 'B',
            evidenceQuote: 'Mrs. Tang used to watch soaked high school students sprint... After one particularly fierce storm left a dozen elderly shoppers and teenagers stranded for an hour, she dragged an unused pine bookshelf...',
            paraphraseMap: 'storm left a dozen elderly shoppers and teenagers stranded（暴雨将老人和学生困住） ⇄ B. Seeing people trapped by heavy rain outside the subway',
            distractors: 'A. 女儿只是捐赠了多余雨伞，未提清理旧家具；C. 美术班重绘木牌是在秋天之后；D. 共享伞免费借用，毫无利润。',
            analysis: '第二段交代唐阿姨目睹暴雨把十多名老人与青少年困在地铁口一小时后，遂搬出旧书架设立共享伞架，故选 B。'
          },
          {
            qNo: 25, score: 2.5, typeTag: '细节理解 · 人物态度成因',
            stem: '25. Why did Mrs. Tang’s neighbor doubt the sharing shelf in July?',
            options: ['A. The pine bookshelf looked too worn out for public use.', 'B. Commuters preferred scanning QR codes to borrow umbrellas.', 'C. Most of the umbrellas had not been returned after a month.', 'D. Rainstorms had damaged the repaired frames beyond use.'],
            answer: 'C',
            evidenceQuote: 'By mid-July, only three umbrellas remained on the shelf. A neighbor... muttered, “People take what’s free and never look back.”',
            paraphraseMap: '14 umbrellas → only three remained + People take what’s free and never look back ⇄ C. Most of the umbrellas had not been returned after a month',
            distractors: 'A. 邻居质疑的是人性不归还而非书架外观；B. 文中明确没有二维码；D. 伞架上的伞并非被暴雨吹坏，而是借出未还。',
            analysis: '第四段指出到了七月中旬，14把伞只剩3把，邻居由此认为大家只取不还，故选 C。'
          },
          {
            qNo: 26, score: 2.5, typeTag: '细节理解 · 情节转折',
            stem: '26. What happened in August that encouraged Mrs. Tang?',
            options: ['A. The subway station installed an official umbrella locker.', 'B. Borrowers returned umbrellas and strangers added new ones.', 'C. Elderly shoppers volunteered to guard the shelf every morning.', 'D. A local newspaper interviewed her about the flower kiosk.'],
            answer: 'B',
            evidenceQuote: 'in August... Mrs. Tang unlocked her stall to find not only eleven returned umbrellas neatly dried and folded, but also four brand-new folding ones tied with a handwritten card...',
            paraphraseMap: 'eleven returned umbrellas + four brand-new folding ones（归还11把且陌生人新添4把） ⇄ B. Borrowers returned umbrellas and strangers added new ones',
            distractors: 'A/C/D 均属于原文未提及的无中生有信息。',
            analysis: '第五段描述八月一个周一清晨，11把借出的伞干爽整齐地回归，还多了4把陌生人附感谢卡的新伞，令她倍受鼓舞，故选 B。'
          },
          {
            qNo: 27, score: 2.5, typeTag: '主旨大意 · 故事寓意',
            stem: '27. What does the story mainly convey?',
            options: ['A. Public rules are necessary to stop selfish behavior.', 'B. Small acts of trust can build warmth across a busy city.', 'C. Handmade items last longer than store-bought products.', 'D. Weather forecasts are often unreliable in summer.'],
            answer: 'B',
            evidenceQuote: 'There were no locks, QR codes, or deposit boxes... “It reminds strangers that someone in this rush-hour city is looking out for them.”',
            paraphraseMap: 'no locks/deposit boxes（纯凭信任）+ reminds strangers someone is looking out for them（温暖陌生人） ⇄ B. Small acts of trust can build warmth across a busy city',
            distractors: 'A. 全文恰恰强调无锁、无押金、无规则约束的信任之美；C/D 均非故事主旨。',
            analysis: '唐阿姨以无押金、无二维码的质朴信任传递善意，并最终收获全社区陌生人的接力回馈，点明了微小善举与信任能够温暖忙碌都市的主旨，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 社区温情迁移 1',
            source: '这座免押金的共享伞架通过日常点滴善举在邻里间传递着温暖。',
            reference: 'This deposit-free umbrella shelf passes on warmth among neighbors through everyday acts of kindness.',
            keyPoints: [{ label: 'pass on warmth / everyday acts', patterns: ['pass on warmth', 'kindness'] }]
          },
          {
            directionLabel: '汉译英 · 社区温情迁移 2',
            source: '哪怕一个小小的善意举动，也能给周围忙碌的陌生人带来持久慰藉。',
            reference: 'Even a small gesture of kindness can make a lasting difference to busy strangers around us.',
            keyPoints: [{ label: 'make a lasting difference', patterns: ['lasting difference', 'kindness'] }]
          }
        ]
      },

      // ==================== SET 06 · 03 Reading C (climate_ocean) ====================
      {
        q_id: 'qb_en_hb_s06_03',
        sectionKey: 'reading_c',
        topicKey: 'climate_ocean',
        title: '守护脆弱海岸线的生物混凝土礁块（湖北模拟卷六 C篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Rising sea levels and fiercer coastal storms are eating away at sandy shorelines worldwide. For decades, coastal engineers responded by pouring smooth, flat concrete seawalls. While vertical walls deflect incoming waves in the short run, they also bounce wave energy downward, washing away the sand at their own foundations and turning shallow tidal zones into lifeless underwater deserts.',
          'Now, marine engineers and ecologists are teaming up to replace sterile barriers with “bio-concrete” reef blocks. Unlike ordinary Portland cement, which is too alkaline for young shellfish to attach comfortably, bio-concrete blends lower-acidity binders with crushed oyster shells recycled from seafood markets and coarse sand.',
          'Shape matters just as much as chemistry. Instead of casting flat slabs, designers mold each two-ton block with deep grooves, shaded overhang ledges, and narrow pockets mimicking natural rocky reefs. When submerged along eroding shores, these rough surfaces slow rushing water and trap floating mud before tides carry it out to sea.',
          'Even better, the textured pockets quickly become apartment buildings for coastal life. Microscopic algae settle first, followed by barnacles, crabs, and juvenile oysters seeking shelter from hungry predators and midday heat. As oyster colonies grow over three to five years, their calcium shells fuse neighboring blocks together—effectively forming a self-repairing living breakwater that gains strength as storms hit.',
          'Field trials along estuaries in southern China and the North Sea show promising numbers: bio-concrete units hosted nearly three times as many marine species as standard seawalls after two years, while cutting near-shore wave height by up to 40 percent. Researchers caution that reef blocks cannot stop extreme typhoons alone and work best alongside restored mangrove belts or salt marshes. Still, by inviting sea creatures to act as co-builders, engineers are learning to defend coastlines with nature rather than against it.',
          '',
          '28. What is a drawback of traditional smooth concrete seawalls?',
          'A. They cannot block any waves during small storms.',
          'B. They wear down quickly because of crushed shells.',
          'C. They redirect wave force and erode nearby seabed sand.',
          'D. They cost three times as much as bio-concrete blocks.',
          '29. Why are crushed oyster shells and special shapes used in bio-concrete blocks?',
          'A. To make the two-ton blocks lighter for cranes to lift.',
          'B. To create chemical and physical conditions friendly to sea life.',
          'C. To prevent algae from sticking to coastal breakwaters.',
          'D. To reflect wave energy straight back into the open ocean.',
          '30. How do oyster colonies strengthen bio-concrete reef blocks over time?',
          'A. By producing calcium shells that bind adjacent blocks together.',
          'B. By consuming floating mud that clogs narrow pockets.',
          'C. By raising water alkalinity around standard seawalls.',
          'D. By replacing damaged blocks with artificial cement.',
          '31. What can be inferred from the last paragraph?',
          'A. Bio-concrete blocks have completely replaced mangrove forests.',
          'B. Combining reef blocks with natural wetlands offers stronger defense.',
          'C. Standard seawalls still shelter more species than bio-concrete.',
          'D. Extreme typhoons can easily destroy all salt marshes.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_03_1',
            en: 'While vertical walls deflect incoming waves in the short run, they also bounce wave energy downward, washing away the sand at their own foundations and turning shallow tidal zones into lifeless underwater deserts.',
            zh: '垂直防波墙短期内虽能挡住来袭海浪，却也会把波浪能量向下折射，冲刷掉墙基处的沙土，并将浅海潮间带变成毫无生机的水下荒漠。',
            highlightWords: ['deflect', 'foundation']
          },
          {
            id: 's06_03_2',
            en: 'Unlike ordinary Portland cement, which is too alkaline for young shellfish to attach comfortably, bio-concrete blends lower-acidity binders with crushed oyster shells recycled from seafood markets and coarse sand.',
            zh: '普通硅酸盐水泥碱性过强、幼贝难以舒适附着，而生物混凝土则将低碱度胶凝材料与海鲜市场回收的碎牡蛎壳及粗砂混合制成。',
            highlightWords: ['blend', 'recycle']
          },
          {
            id: 's06_03_3',
            en: 'Instead of casting flat slabs, designers mold each two-ton block with deep grooves, shaded overhang ledges, and narrow pockets mimicking natural rocky reefs.',
            zh: '设计人员不再浇筑平板，而是把每块两吨重的礁块塑造成带有深沟槽、遮荫挑檐和狭窄孔隙的形态，以模拟天然岩礁。',
            highlightWords: ['mold', 'mimic']
          },
          {
            id: 's06_03_4',
            en: 'As oyster colonies grow over three to five years, their calcium shells fuse neighboring blocks together—effectively forming a self-repairing living breakwater that gains strength as storms hit.',
            zh: '随着牡蛎群落在三到五年内生长，它们的钙质外壳会把相邻礁块牢牢黏合在一起——从而形成一道越遭风浪冲击越坚固的自修复活体防波堤。',
            highlightWords: ['colony', 'fuse']
          },
          {
            id: 's06_03_5',
            en: 'Field trials along estuaries in southern China and the North Sea show promising numbers: bio-concrete units hosted nearly three times as many marine species as standard seawalls after two years, while cutting near-shore wave height by up to 40 percent.',
            zh: '华南河口与北海沿岸的实地试验呈现出可喜的数据：两年后，生物混凝土单元容纳的海洋物种数量接近普通防波墙的三倍，同时将近岸浪高削减了高达 40%。',
            highlightWords: ['trial', 'species']
          },
          {
            id: 's06_03_6',
            en: 'Still, by inviting sea creatures to act as co-builders, engineers are learning to defend coastlines with nature rather than against it.',
            zh: '尽管如此，通过邀请海洋生物充当“共建者”，工程师们正学会顺应自然而非对抗自然来守护海岸线。',
            highlightWords: ['defend', 'coastline']
          }
        ],
        vocabNetwork: [
          {
            word: 'deflect',
            phonetic: '/dɪˈflekt/',
            textbookRef: '人教版选修一 Unit 1 P8',
            polysemyAndPos: 'v. 使偏转，挡开（deflect incoming waves）；转移（注意力/批评）。',
            wordFamily: 'deflect (v.) → deflection (n. 偏转)',
            confusable: { pairs: 'deflect（使偏斜/挡开） vs. reflect（反射/反思）', mnemonic: 'de-(偏离)+flect(弯曲)=把浪头打偏(deflect)；re-(回)+flect=反射回来/深思(reflect)。' },
            synonyms: 'redirect, turn aside, ward off',
            antonyms: 'absorb, attract',
            collocations: 'deflect waves / deflect criticism'
          },
          {
            word: 'foundation',
            phonetic: '/faʊnˈdeɪʃn/',
            textbookRef: '人教版必修一 Unit 1 P18',
            polysemyAndPos: 'n. ① 建筑“地基，基础”（at their own foundations）；② 基金会；③ 基本原理（lay a solid foundation）。',
            wordFamily: 'found (v. 建立，打基础；注意过去式 founded) → foundation (n.) → founder (n. 创立者)',
            confusable: { pairs: 'found-founded（建立） vs. find-found（发现）', mnemonic: '千万别混：found 表“创立”时过去式是 founded；find 的过去式才是 found！' },
            synonyms: 'base, footing, groundwork',
            antonyms: 'summit, roof, superstructure',
            collocations: 'lay a solid foundation for / shake the foundation of'
          },
          {
            word: 'mimic',
            phonetic: '/ˈmɪmɪk/',
            textbookRef: '人教版选修一 Unit 4 P41',
            polysemyAndPos: 'v. 模仿，模拟（mimicking natural reefs；注意变形加 k：mimicked / mimicking）；n. 模仿者。',
            wordFamily: 'mimic (v./n.) → mimicry (n. 仿生/拟态)',
            confusable: { pairs: 'mimic（逼真模仿） vs. mirror（映照/反映）', mnemonic: '仿生学常考 mimic nature（师法自然），注意加 -ed/-ing 时要补 k：mimicking！' },
            synonyms: 'imitate, copy, echo, mirror',
            antonyms: 'invent, originate',
            collocations: 'mimic natural reefs / mimic human speech'
          },
          {
            word: 'submerge',
            phonetic: '/səbˈmɜːdʒ/',
            textbookRef: '人教版选修三 Unit 3 P31',
            polysemyAndPos: 'v. 淹没，浸没于水中（submerged along eroding shores）；掩盖（情绪）。',
            wordFamily: 'submerge (v.) → submerged (adj. 水下的) → submarine (n. 潜艇)',
            confusable: { pairs: 'submerge（浸没水下） vs. emerge（浮现出现）', mnemonic: 'sub-(在下面)+merg(沉)=沉入水下(submerge)；e-(向外)+merg=冒出水面(emerge)。' },
            synonyms: 'sink, immerse, flood',
            antonyms: 'surface, emerge, float',
            collocations: 'be submerged underwater / submerged reefs'
          },
          {
            word: 'colony',
            phonetic: '/ˈkɒləni/',
            textbookRef: '人教版必修二 Unit 2 P17',
            polysemyAndPos: 'n. ① 【生物】群体，群落（oyster colonies 牡蛎群落）；② 殖民地。',
            wordFamily: 'colony (n.) → colonize (v. 殖民；群居定殖) → colonial (adj.)',
            confusable: { pairs: 'colony（生物群落/殖民地） vs. ecology（生态学）', mnemonic: '生物阅读高频词：a colony of ants/oysters/penguins（一群蚂蚁/牡蛎/企鹅）。' },
            synonyms: 'cluster, community, settlement',
            antonyms: 'solitary individual',
            collocations: 'oyster colonies / ant colony'
          },
          {
            word: 'fuse',
            phonetic: '/fjuːz/',
            textbookRef: '人教版选修四 Unit 2 P18',
            polysemyAndPos: 'v. 熔合，融为一体，黏合（fuse neighboring blocks together）；n. 保险丝；导火索。',
            wordFamily: 'fuse (v./n.) → fusion (n. 融合；核聚变)',
            confusable: { pairs: 'fuse（融合成一体） vs. refuse（拒绝） vs. confuse（混淆）', mnemonic: '词根 fus=流/熔：把两块东西熔流到一起=融合黏合(fuse/fusion)。' },
            synonyms: 'weld, merge, bond, unite',
            antonyms: 'separate, split, divide',
            collocations: 'fuse together / fuse tradition with innovation'
          },
          {
            word: 'trial',
            phonetic: '/ˈtraɪəl/',
            textbookRef: '人教版选修二 Unit 1 P7',
            polysemyAndPos: 'n. 试验，试用（field trials 实地试验）；审判，审讯（on trial 受审）。',
            wordFamily: 'try (v. 尝试) → trial (n./adj. 试验的)',
            confusable: { pairs: 'trial（试验/审讯） vs. trail（小径/越野道）', mnemonic: 't-r-i-a-l 来自 try，反复尝试就是试验(trial)；t-r-a-i-l 是林间小路(trail)。' },
            synonyms: 'test, experiment, pilot study',
            antonyms: 'proof, certainty',
            collocations: 'field trials / trial and error / on trial'
          },
          {
            word: 'caution',
            phonetic: '/ˈkɔːʃn/',
            textbookRef: '人教版选修二 Unit 1 P8',
            polysemyAndPos: 'v. 提醒，告诫（researchers caution that...）；n. 谨慎，警告。',
            wordFamily: 'caution (n./v.) → cautious (adj. 谨慎的) → cautiously (adv.)',
            confusable: { pairs: 'caution（提醒/谨慎） vs. auction（拍卖）', mnemonic: 'caution 做动词接 that 从句时，是科研说明文“提出局限性警告”的信号词！' },
            synonyms: 'warn, advise, alert',
            antonyms: 'encourage blindly, overlook',
            collocations: 'researchers caution that / proceed with caution'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_03_syn1',
            sentence: 'While vertical walls deflect incoming waves in the short run, they also bounce wave energy downward, washing away the sand at their own foundations and turning shallow tidal zones into lifeless underwater deserts.',
            zh: '垂直防波墙短期内虽能挡住来袭海浪，却也会把波浪能量向下折射，冲刷掉墙基处的沙土，并将浅海潮间带变成毫无生机的水下荒漠。',
            segments: [
              { text: 'While vertical walls deflect incoming waves in the short run,', role: 'modifier', label: 'While让步状语从句(尽管……)' },
              { text: 'they also bounce wave energy downward,', role: 'trunk', label: '主干：主语+谓语+宾语+状语' },
              { text: 'washing away the sand at their own foundations and turning shallow tidal zones into lifeless underwater deserts.', role: 'modifier', label: '并列现在分词短语作自然结果状语' }
            ],
            trunkSummary: 'they bounce wave energy downward.',
            modifierSummary: '句首 While 引导让步状语（相当于 Although）；句尾用 washing away... and turning... 两个并列现在分词呈现连锁生态破坏。',
            gaokaoGrammarPoint: '【语法填空+阅读推意】1) While 置句首常考“尽管/虽然”；2) 并列分词 washing... and turning... 形态必须一致，同表主句行为带来的必然恶果。',
            miniDrill: {
              prompt: '真题迁移微练：____ flat concrete walls look strong at first, they often speed up seabed erosion.',
              answer: 'While / Although',
              tip: '前后分句构成“看似坚固 vs 实际加速侵蚀”的让步转折，句首填 While 或 Although。'
            }
          },
          {
            id: 's06_03_syn2',
            sentence: 'As oyster colonies grow over three to five years, their calcium shells fuse neighboring blocks together—effectively forming a self-repairing living breakwater that gains strength as storms hit.',
            zh: '随着牡蛎群落在三到五年内生长，它们的钙质外壳会把相邻礁块牢牢黏合在一起——从而形成一道越遭风浪冲击越坚固的自修复活体防波堤。',
            segments: [
              { text: 'As oyster colonies grow over three to five years,', role: 'modifier', label: 'As时间状语从句(随着……)' },
              { text: 'their calcium shells fuse neighboring blocks together', role: 'trunk', label: '主干：主语+谓语+宾语+副词' },
              { text: '—effectively forming a self-repairing living breakwater', role: 'modifier', label: '破折号+现在分词作结果状语' },
              { text: 'that gains strength as storms hit.', role: 'modifier', label: '定语从句(修饰 breakwater)' }
            ],
            trunkSummary: 'their calcium shells fuse neighboring blocks together.',
            modifierSummary: '两个 as 用法精妙呼应：句首 As 表“随着时间推移”，句末 as storms hit 表“当风暴袭来时”。',
            gaokaoGrammarPoint: '【语法填空必考】破折号后 forming 为现在分词作结果状语；that 引导限制性定语从句修饰单数先行词 breakwater，故从句谓语用单数 gains。',
            miniDrill: {
              prompt: '真题迁移微练：Growing shellfish form a living reef that ____ (protect) fragile shores from rough waves.',
              answer: 'protects',
              tip: '先行词 a living reef 为单数，关系代词 that 指代单数物，从句谓语用第三人称单数 protects。'
            }
          }
        ],
        questions: [
          {
            qNo: 28, score: 2.5, typeTag: '细节理解 · 弊端剖析',
            stem: '28. What is a drawback of traditional smooth concrete seawalls?',
            options: ['A. They cannot block any waves during small storms.', 'B. They wear down quickly because of crushed shells.', 'C. They redirect wave force and erode nearby seabed sand.', 'D. They cost three times as much as bio-concrete blocks.'],
            answer: 'C',
            evidenceQuote: 'While vertical walls deflect incoming waves in the short run, they also bounce wave energy downward, washing away the sand at their own foundations...',
            paraphraseMap: 'bounce wave energy downward + washing away the sand at their own foundations ⇄ C. redirect wave force and erode nearby seabed sand',
            distractors: 'A. 短期内能够挡住来浪（deflect incoming waves in the short run）；B. 碎牡蛎壳用于生物混凝土而非传统墙；D. “three times”指两年后容纳物种数是普通海堤的三倍，非造价。',
            analysis: '第一段指出传统光滑海堤虽然短期挡浪，却会把波浪能量向下反弹（bounce wave energy downward），冲刷并侵蚀墙基泥沙，故选 C。'
          },
          {
            qNo: 29, score: 2.5, typeTag: '因果细节 · 工程设计原理',
            stem: '29. Why are crushed oyster shells and special shapes used in bio-concrete blocks?',
            options: ['A. To make the two-ton blocks lighter for cranes to lift.', 'B. To create chemical and physical conditions friendly to sea life.', 'C. To prevent algae from sticking to coastal breakwaters.', 'D. To reflect wave energy straight back into the open ocean.'],
            answer: 'B',
            evidenceQuote: 'bio-concrete blends lower-acidity binders with crushed oyster shells... Shape matters just as much as chemistry... deep grooves, shaded overhang ledges, and narrow pockets mimicking natural rocky reefs... apartment buildings for coastal life.',
            paraphraseMap: 'lower-acidity chemistry（化学环境）+ deep grooves/ledges（物理空间）→ shelter coastal life ⇄ B. create chemical and physical conditions friendly to sea life',
            distractors: 'A. 减重便于吊装未提及；C. 设计恰恰是吸引藻类率先附着定居（Microscopic algae settle first）；D. 目标是削减浪高而非反弹浪能。',
            analysis: '第二、三、四段阐明低碱碎壳配方改善化学附着条件，深沟槽与挑檐模仿天然礁石提供物理栖息空间，共同惠及海洋生物，故选 B。'
          },
          {
            qNo: 30, score: 2.5, typeTag: '细节理解 · 作用机制',
            stem: '30. How do oyster colonies strengthen bio-concrete reef blocks over time?',
            options: ['A. By producing calcium shells that bind adjacent blocks together.', 'B. By consuming floating mud that clogs narrow pockets.', 'C. By raising water alkalinity around standard seawalls.', 'D. By replacing damaged blocks with artificial cement.'],
            answer: 'A',
            evidenceQuote: 'As oyster colonies grow over three to five years, their calcium shells fuse neighboring blocks together—effectively forming a self-repairing living breakwater...',
            paraphraseMap: 'calcium shells fuse neighboring blocks together ⇄ A. producing calcium shells that bind adjacent blocks together',
            distractors: 'B. 截留淤泥的是礁块凹凸表面，非牡蛎吞食泥巴；C. 生物混凝土本身降低了碱性；D. 牡蛎用天然钙质壳而非人工水泥。',
            analysis: '第四段末句直接解释：牡蛎群落生长时分泌的钙质外壳会将相邻礁块融黏在一起（fuse neighboring blocks together），使防波堤越加牢固，故选 A。'
          },
          {
            qNo: 31, score: 2.5, typeTag: '细节推断 · 科学局限与协同',
            stem: '31. What can be inferred from the last paragraph?',
            options: ['A. Bio-concrete blocks have completely replaced mangrove forests.', 'B. Combining reef blocks with natural wetlands offers stronger defense.', 'C. Standard seawalls still shelter more species than bio-concrete.', 'D. Extreme typhoons can easily destroy all salt marshes.'],
            answer: 'B',
            evidenceQuote: 'Researchers caution that reef blocks cannot stop extreme typhoons alone and work best alongside restored mangrove belts or salt marshes.',
            paraphraseMap: 'work best alongside restored mangrove belts or salt marshes（与红树林带或盐沼湿地协同发挥最佳效能） ⇄ B. Combining reef blocks with natural wetlands offers stronger defense',
            distractors: 'A. 与红树林协同而非取代；C. 生物混凝土容纳物种数是普通海堤的近三倍；D. 原文仅说礁块单独难挡极端台风，未说台风轻易摧毁所有盐沼。',
            analysis: '末段科学家提醒生物混凝土礁块单打独斗难抵极端台风，与修复后的红树林或盐沼湿地搭配效果最好，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 海洋科普迁移 1',
            source: '沿海社区正依靠生物礁块等科学方案来保护脆弱的海洋生态系统。',
            reference: 'Coastal communities are relying on scientific solutions like bio-reef blocks to protect fragile marine ecosystems.',
            keyPoints: [{ label: 'rely on / fragile marine ecosystems', patterns: ['relying on', 'marine ecosystems'] }]
          },
          {
            directionLabel: '汉译英 · 海洋科普迁移 2',
            source: '通过把科学预警转化为切实行动，我们能顺应自然地守护海岸线。',
            reference: 'By turning scientific warnings into concrete action, we can defend coastlines alongside nature.',
            keyPoints: [{ label: 'turn ... into concrete action', patterns: ['scientific warnings', 'concrete action'] }]
          }
        ]
      },

      // ==================== SET 06 · 04 Reading D (campus_growth) ====================
      {
        q_id: 'qb_en_hb_s06_04',
        sectionKey: 'reading_d',
        topicKey: 'campus_growth',
        title: '手写课堂笔记是否真的胜过电脑打字？（湖北模拟卷六 D篇）',
        stem_text: [
          '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
          'Step into any university lecture hall, and a quiet click-clack of keyboards often drowns out the scratch of pens. Students naturally assume faster typing means fuller notes—and fuller notes mean higher exam scores. Yet cognitive psychologists have spent the past decade questioning whether recording every spoken word actually helps our brains learn.',
          'In a widely cited series of experiments, researchers Pam Mueller and Daniel Oppenheimer asked students to watch academic talks while taking notes either by hand or on unplugged laptops. Immediately afterward, both groups performed similarly on simple fact-recall questions. However, on conceptual questions requiring students to connect ideas and apply theories to new cases, longhand note-takers significantly outperformed laptop users—even when laptop students were allowed to review their longer typed files beforehand.',
          'Why did slower handwriting beat speed? Because average handwriting moves at roughly half the pace of speech, pen users cannot possibly copy every sentence word for word. Instead, their brains are forced to listen actively, filter out minor details, and summarize core arguments in their own words. That mental struggle—what learning scientists call “generative processing”—builds stronger pathways in memory. By contrast, fast typists easily slip into mindless dictation, capturing impressive transcripts without deeply understanding them.',
          'Does this mean campuses should ban laptops from classrooms? Critics of strict bans urge caution. Follow-up studies show that when class slides contain dense charts, technical code, or rapid data tables, digital devices let students annotate diagrams without falling behind. Moreover, for learners with hand fatigue or processing disabilities, speech-to-text tools and keyboards remain vital equalizers rather than distractions.',
          'Rather than treating pen and screen as enemies, many educators now advocate a thoughtful hybrid habit: capture key concepts by hand during live explanations to force deep thinking, then organize digital summaries afterward for searchable long-term review. Speed records information; reflection turns it into knowledge.',
          '',
          '32. What did Mueller and Oppenheimer’s experiments reveal about longhand note-takers?',
          'A. They wrote down more words than laptop users.',
          'B. They scored much higher on simple fact-recall tests.',
          'C. They understood and applied concepts better.',
          'D. They needed less time to review before exams.',
          '33. According to paragraph 3, why does handwriting aid deeper learning?',
          'A. It trains finger muscles and slows down speech.',
          'B. It pushes learners to select and rephrase main ideas.',
          'C. It produces neat transcripts for effortless dictation.',
          'D. It prevents students from looking at projection screens.',
          '34. Why do some scholars oppose banning laptops in classrooms?',
          'A. Keyboards help students summarize lectures in their own words.',
          'B. Digital tools support learners with special physical needs.',
          'C. Typing improves memory retention more than handwriting.',
          'D. Professors prefer grading digital notes instead of paper notebooks.',
          '35. What is the main purpose of the passage?',
          'A. To persuade colleges to replace laptops with paper notebooks.',
          'B. To explain why handwriting works and propose a balanced approach.',
          'C. To introduce new software for organizing searchable study files.',
          'D. To criticize students for taking too many notes during lectures.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_04_1',
            en: 'Yet cognitive psychologists have spent the past decade questioning whether recording every spoken word actually helps our brains learn.',
            zh: '然而过去十年间，认知心理学家一直在质疑：把讲者说的每个字都录下来，是否真的有助于大脑学习。',
            highlightWords: ['cognitive', 'question']
          },
          {
            id: 's06_04_2',
            en: 'However, on conceptual questions requiring students to connect ideas and apply theories to new cases, longhand note-takers significantly outperformed laptop users—even when laptop students were allowed to review their longer typed files beforehand.',
            zh: '然而，在要求学生关联观点并将理论应用到新案例的概念性试题中，手写笔记者的表现显著优于电脑使用者——即便电脑组学生提前复习了篇幅更长的电子笔记也是如此。',
            highlightWords: ['conceptual', 'outperform']
          },
          {
            id: 's06_04_3',
            en: 'Instead, their brains are forced to listen actively, filter out minor details, and summarize core arguments in their own words.',
            zh: '相反，他们的大脑被迫主动倾听、筛除次要细节，并用自己的话概括核心论点。',
            highlightWords: ['filter', 'summarize']
          },
          {
            id: 's06_04_4',
            en: 'By contrast, fast typists easily slip into mindless dictation, capturing impressive transcripts without deeply understanding them.',
            zh: '相比之下，打字飞快的学生很容易滑向机械听写，虽然记下了洋洋洒洒的逐字稿，却并未真正理解透彻。',
            highlightWords: ['mindless', 'transcript']
          },
          {
            id: 's06_04_5',
            en: 'Moreover, for learners with hand fatigue or processing disabilities, speech-to-text tools and keyboards remain vital equalizers rather than distractions.',
            zh: '此外，对于手部易疲劳或存在信息处理障碍的学习者而言，语音转文字工具和键盘依然是至关重要的公平辅助手段，而非分心之物。',
            highlightWords: ['disability', 'vital']
          },
          {
            id: 's06_04_6',
            en: 'Speed records information; reflection turns it into knowledge.',
            zh: '速度记录信息；思考才将其化为知识。',
            highlightWords: ['reflection']
          }
        ],
        vocabNetwork: [
          {
            word: 'cognitive',
            phonetic: '/ˈkɒɡnətɪv/',
            textbookRef: '人教版选修二 Unit 1 P6',
            polysemyAndPos: 'adj. 认知的，感知思考的（cognitive psychologists 认知心理学家）。',
            wordFamily: 'cognition (n. 认知) → cognitive (adj.) → recognize (v. 认出)',
            confusable: { pairs: 'cognitive（认知的） vs. sensitive（敏感的）', mnemonic: 'cogn-（知道，同 recognize）→ cognitive 涉及大脑认识与思考过程的。' },
            synonyms: 'mental, intellectual, perceptual',
            antonyms: 'physical, unconscious',
            collocations: 'cognitive ability / cognitive psychology'
          },
          {
            word: 'outperform',
            phonetic: '/ˌaʊtpəˈfɔːm/',
            textbookRef: '人教版选修四 Unit 2 P18',
            polysemyAndPos: 'v. 表现胜过，超过（outperform laptop users 表现优于电脑用户）。',
            wordFamily: 'perform (v. 表现) → performance (n. 表现) → outperform (v. 胜过)',
            confusable: { pairs: 'outperform（表现超越） vs. outnumber（数量超过） vs. outlive（活得比……久）', mnemonic: '前缀 out-+动词 = “比对方更……”，outperform 即表现力盖过他人。' },
            synonyms: 'surpass, exceed, outshine',
            antonyms: 'lag behind, fall short of',
            collocations: 'significantly outperform / outperform expectations'
          },
          {
            word: 'summarize',
            phonetic: '/ˈsʌməraɪz/',
            textbookRef: '人教版必修一 Unit 1 P16',
            polysemyAndPos: 'v. 总结，概括（summarize core arguments）。',
            wordFamily: 'summary (n. 摘要/总结 adj. 简括的) → summarize (v.)',
            confusable: { pairs: 'summarize（概括总结） vs. memorize（背诵记忆）', mnemonic: 'sum(总数)+mary→summary 汇总摘要；加上 -ize 就是“总结概括”。' },
            synonyms: 'sum up, condense, outline, synthesize',
            antonyms: 'elaborate, expand on',
            collocations: 'summarize main points / in one’s own words'
          },
          {
            word: 'mindless',
            phonetic: '/ˈmaɪndləs/',
            textbookRef: '人教版选修三 Unit 2 P18',
            polysemyAndPos: 'adj. 无需动脑的，机械麻木的（mindless dictation 机械听写）。',
            wordFamily: 'mind (n.) → mindful (adj. 留心的) ↔ mindless (adj. 不动脑的)',
            confusable: { pairs: 'mindless（不动脑子的） vs. mindful（留神专注的）', mnemonic: '反义后缀一对：-ful 满满用心（mindful）；-less 毫无心思（mindless）。' },
            synonyms: 'mechanical, automatic, thoughtless',
            antonyms: 'mindful, thoughtful, attentive',
            collocations: 'mindless dictation / mindless scrolling'
          },
          {
            word: 'annotate',
            phonetic: '/ˈænəteɪt/',
            textbookRef: '人教版选修一 Unit 3 P31',
            polysemyAndPos: 'v. 给……作批注，加注释（annotate diagrams 在图表上做批注）。',
            wordFamily: 'note (n./v. 笔记) → annotate (v. 批注) → annotation (n. 注释)',
            confusable: { pairs: 'annotate（做批注） vs. hesitate（犹豫） vs. motivate（激励）', mnemonic: 'an-(朝向)+not(记号)+ate=往图表旁边做记号=批注(annotate)。' },
            synonyms: 'comment on, mark up, gloss',
            antonyms: 'erase, leave blank',
            collocations: 'annotate diagrams / annotate a text'
          },
          {
            word: 'advocate',
            phonetic: '/ˈædvəkeɪt/',
            textbookRef: '人教版选修一 Unit 2 P16',
            polysemyAndPos: 'v. 提倡，主张（advocate a hybrid habit；接 doing，不接 to do！）；n. 拥护者（/ˈædvəkət/）。',
            wordFamily: 'advocate (v./n.) → advocacy (n. 提倡，倡导)',
            confusable: { pairs: 'advocate（提倡主张） vs. devote（奉献 devote... to）', mnemonic: 'ad-(朝向)+voc(呼喊，同 voice)=大声呼吁提倡(advocate)。' },
            synonyms: 'recommend, champion, promote',
            antonyms: 'oppose, discourage, ban',
            collocations: 'advocate doing sth. / a strong advocate of'
          },
          {
            word: 'hybrid',
            phonetic: '/ˈhaɪbrɪd/',
            textbookRef: '人教版选修一 Unit 5 P50',
            polysemyAndPos: 'adj. 混合型的，结合两者的（a hybrid habit；hybrid rice 杂交水稻）；n. 混合物。',
            wordFamily: 'hybrid (adj./n.) → hybridize (v. 杂交)',
            confusable: { pairs: 'hybrid（混合的/杂交的） vs. vivid（生动的）', mnemonic: '袁隆平单元核心词：hybrid rice 杂交水稻 → 延伸指线上线下或手写打字“混合模式”(hybrid)。' },
            synonyms: 'blended, combined, mixed',
            antonyms: 'pure, single, uniform',
            collocations: 'hybrid approach / hybrid learning / hybrid rice'
          },
          {
            word: 'reflection',
            phonetic: '/rɪˈflekʃn/',
            textbookRef: '人教版必修三 Unit 1 P9',
            polysemyAndPos: 'n. ① 深思，反思（reflection turns it into knowledge）；② 倒影，映像；③ 反映。',
            wordFamily: 'reflect (v. 反射；反思 reflect on) → reflective (adj. 沉思的) → reflection (n.)',
            confusable: { pairs: 'reflection（反思/倒影） vs. reaction（反应）', mnemonic: 're-(回)+flect(弯曲)=把思绪折回来想一想=反思(reflection)。' },
            synonyms: 'contemplation, thought, review',
            antonyms: 'impulse, carelessness',
            collocations: 'upon reflection / deep reflection / reflect on'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_04_syn1',
            sentence: 'However, on conceptual questions requiring students to connect ideas and apply theories to new cases, longhand note-takers significantly outperformed laptop users—even when laptop students were allowed to review their longer typed files beforehand.',
            zh: '然而，在要求学生关联观点并将理论应用到新案例的概念性试题中，手写笔记者的表现显著优于电脑使用者——即便电脑组学生提前复习了篇幅更长的电子笔记也是如此。',
            segments: [
              { text: 'However,', role: 'modifier', label: '转折副词' },
              { text: 'on conceptual questions requiring students to connect ideas and apply theories to new cases,', role: 'modifier', label: '介词短语+现在分词后置定语(require sb. to do)' },
              { text: 'longhand note-takers significantly outperformed laptop users', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: '—even when laptop students were allowed to review their longer typed files beforehand.', role: 'modifier', label: 'even when让步状语从句' }
            ],
            trunkSummary: 'longhand note-takers outperformed laptop users.',
            modifierSummary: '主干之前有长介词短语限定比较维度（conceptual questions），之后用 even when 排除“电脑笔记更全更好复习”的混淆因素。',
            gaokaoGrammarPoint: '【语法填空+阅读长难句】1) questions requiring... 主动关系用现在分词作定语；2) allow sb. to do 被动形式 be allowed to do。',
            miniDrill: {
              prompt: '真题迁移微练：Even when ____ (allow) to review typed transcripts, students still struggled with deep questions.',
              answer: 'allowed',
              tip: '状语从句主语 students 与 allow 为被动关系，省略 they were 后保留过去分词 allowed。'
            }
          },
          {
            id: 's06_04_syn2',
            sentence: 'Rather than treating pen and screen as enemies, many educators now advocate a thoughtful hybrid habit: capture key concepts by hand during live explanations to force deep thinking, then organize digital summaries afterward for searchable long-term review.',
            zh: '许多教育者不再将纸笔与屏幕视为对立面，而是倡导一种审慎的混合习惯：在现场听讲时手写记录核心概念以倒逼深度思考，随后再整理电子摘要以便检索和长期复习。',
            segments: [
              { text: 'Rather than treating pen and screen as enemies,', role: 'modifier', label: 'Rather than+动名词作状语' },
              { text: 'many educators now advocate a thoughtful hybrid habit:', role: 'trunk', label: '主干：主语+谓语+宾语' },
              { text: 'capture key concepts by hand during live explanations to force deep thinking, then organize digital summaries afterward for searchable long-term review.', role: 'modifier', label: '冒号同位解释(两个并列祈使句给出具体做法)' }
            ],
            trunkSummary: 'many educators advocate a hybrid habit.',
            modifierSummary: 'Rather than 后接动名词 treating；冒号后用对称的“动作+目的”结构清晰呈现混合笔记法。',
            gaokaoGrammarPoint: '【语法填空核心】Rather than 置句首作介词短语时后接动名词 doing（treating）；treat A as B 把 A 视作 B。',
            miniDrill: {
              prompt: '真题迁移微练：Rather than ____ (abandon) laptops altogether, teachers suggest combining digital tools with paper notes.',
              answer: 'abandoning',
              tip: 'Rather than 放句首与主句构成分离对比状语，此处通常接动名词 abandoning。'
            }
          }
        ],
        questions: [
          {
            qNo: 32, score: 2.5, typeTag: '细节理解 · 实验结论',
            stem: '32. What did Mueller and Oppenheimer’s experiments reveal about longhand note-takers?',
            options: ['A. They wrote down more words than laptop users.', 'B. They scored much higher on simple fact-recall tests.', 'C. They understood and applied concepts better.', 'D. They needed less time to review before exams.'],
            answer: 'C',
            evidenceQuote: 'both groups performed similarly on simple fact-recall questions. However, on conceptual questions requiring students to connect ideas and apply theories to new cases, longhand note-takers significantly outperformed laptop users...',
            paraphraseMap: 'outperformed on conceptual questions requiring students to connect ideas and apply theories ⇄ C. understood and applied concepts better',
            distractors: 'A. 电脑组记下的篇幅更长（longer typed files）；B. 简单事实回忆两组成绩相近（performed similarly）；D. 文中未对比复习耗时多少。',
            analysis: '第二段清楚说明两组在简单记忆题上得分相近，但在需要关联并运用理论的概念题上，手写组显著胜出，故选 C。'
          },
          {
            qNo: 33, score: 2.5, typeTag: '因果细节 · 认知机理',
            stem: '33. According to paragraph 3, why does handwriting aid deeper learning?',
            options: ['A. It trains finger muscles and slows down speech.', 'B. It pushes learners to select and rephrase main ideas.', 'C. It produces neat transcripts for effortless dictation.', 'D. It prevents students from looking at projection screens.'],
            answer: 'B',
            evidenceQuote: 'their brains are forced to listen actively, filter out minor details, and summarize core arguments in their own words.',
            paraphraseMap: 'filter out minor details and summarize core arguments in their own words ⇄ B. pushes learners to select and rephrase main ideas',
            distractors: 'A. 速度慢是手写的客观限制，它不会让老师放慢语速；C. 机械听写逐字稿正是打字的弊端；D. 原文未提及看屏幕问题。',
            analysis: '第三段解释因为手写速度只有说话的一半，迫使大脑主动筛选次要信息并用自己的话重新概括核心论点（generative processing），从而加深记忆，故选 B。'
          },
          {
            qNo: 34, score: 2.5, typeTag: '推理判断 · 反对理由',
            stem: '34. Why do some scholars oppose banning laptops in classrooms?',
            options: ['A. Keyboards help students summarize lectures in their own words.', 'B. Digital tools support learners with special physical needs.', 'C. Typing improves memory retention more than handwriting.', 'D. Professors prefer grading digital notes instead of paper notebooks.'],
            answer: 'B',
            evidenceQuote: 'Moreover, for learners with hand fatigue or processing disabilities, speech-to-text tools and keyboards remain vital equalizers rather than distractions.',
            paraphraseMap: 'learners with hand fatigue or processing disabilities + vital equalizers ⇄ B. Digital tools support learners with special physical needs',
            distractors: 'A/C 均与第三段实证结论相反；D. 教授批改笔记形式无中生有。',
            analysis: '第四段反对一刀切禁用电脑的理由有二：方便标注复杂图表代码，以及为手部疲劳或信息处理障碍学生提供重要平等辅助，B 项精准对应后者，故选 B。'
          },
          {
            qNo: 35, score: 2.5, typeTag: '写作目的 · 主旨归纳',
            stem: '35. What is the main purpose of the passage?',
            options: ['A. To persuade colleges to replace laptops with paper notebooks.', 'B. To explain why handwriting works and propose a balanced approach.', 'C. To introduce new software for organizing searchable study files.', 'D. To criticize students for taking too many notes during lectures.'],
            answer: 'B',
            evidenceQuote: 'Why did slower handwriting beat speed?... Rather than treating pen and screen as enemies, many educators now advocate a thoughtful hybrid habit...',
            paraphraseMap: '剖析手写促进深度加工的科学机制 + 提出“听讲手写+课后电子整理”的平衡混合策略 ⇄ B. explain why handwriting works and propose a balanced approach',
            distractors: 'A. 末段明确拒绝纸笔替代电脑的二元对立；C. 未推荐具体软件；D. 重点在于学习方式思辨而非批判学生笔记太多。',
            analysis: '文章先用研究揭示手写笔记在概念理解上的优势及背后认知原理，随后结合电脑的无障碍与图表优势，最终倡导手写与数字工具结合的平衡之道，故选 B。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 校园学习迁移 1',
            source: '在课堂上培养主动概括核心论点的习惯能显著提升学习效率。',
            reference: 'Cultivating the habit of summarizing core arguments actively in class can significantly boost learning efficiency.',
            keyPoints: [{ label: 'cultivate the habit / learning efficiency', patterns: ['habit', 'efficiency'] }]
          },
          {
            directionLabel: '汉译英 · 校园学习迁移 2',
            source: '我们应当在纸笔深度思考与数字高效整理之间取得健康平衡。',
            reference: 'We ought to strike a healthy balance between deep paper-and-pen reflection and efficient digital organization.',
            keyPoints: [{ label: 'strike a healthy balance', patterns: ['healthy balance', 'reflection'] }]
          }
        ]
      },

      // ==================== SET 06 · 05 7-choose-5 (ecology_transport) ====================
      {
        q_id: 'qb_en_hb_s06_05',
        sectionKey: 'seven_choose_five',
        topicKey: 'ecology_transport',
        title: '将宿舍餐饮与包装垃圾减半的五个习惯（湖北模拟卷六 七选五）',
        optionsPool: [
          'A. Share bulk snacks with your roommates.',
          'B. Bring a clean container when fetching canteen meals.',
          'C. Start by observing what fills your dorm bin for three days.',
          'D. Never buy fresh fruit unless it comes wrapped in plastic trays.',
          'E. A few simple daily habits can make an immediate difference.',
          'F. Small campus compost bins turn peelings into garden soil.',
          'G. Ask local delivery apps to cancel plastic cutlery automatically.'
        ],
        stem_text: [
          '阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。',
          'Cutting Dormitory Food & Packaging Waste by Half',
          'Have you ever noticed how quickly a dormitory trash bin overflows after just one busy week of classes? Between late-night takeout boxes, forgotten fruit, and single-use drink cups, student living spaces quietly generate a surprising share of campus waste. Yet trimming that pile by half does not require complicated rules. ___36___',
          '___37___ Before changing any shopping habit, notice what you actually throw away between Monday and Wednesday. Most students discover the same two culprits: single-use sauce packets and half-eaten bread or bananas bought during an ambitious grocery run.',
          'Switch to reusable foodware for short trips. ___38___ Keeping one stainless-steel lunchbox and a folding fork in your backpack saves dozens of foam containers each month. Many campus dining halls even knock fifty cents off your bill when you skip disposable bowls.',
          '___39___ Giant economy bags of crackers, oats, or apples seem cheap, yet one person rarely finishes them before they turn stale. Splitting one larger bag across three roommates saves money, eliminates extra mini-wrappers, and keeps snacks fresh.',
          'Make one-tap green choices on delivery orders and handle scraps wisely. ___40___ Meanwhile, collecting coffee grounds and orange peels in a small covered jar lets campus gardening clubs turn kitchen scraps into rich compost rather than smelly landfill trash.',
          '',
          'A. Share bulk snacks with your roommates.',
          'B. Bring a clean container when fetching canteen meals.',
          'C. Start by observing what fills your dorm bin for three days.',
          'D. Never buy fresh fruit unless it comes wrapped in plastic trays.',
          'E. A few simple daily habits can make an immediate difference.',
          'F. Small campus compost bins turn peelings into garden soil.',
          'G. Ask local delivery apps to cancel plastic cutlery automatically.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_05_1',
            en: 'Between late-night takeout boxes, forgotten fruit, and single-use drink cups, student living spaces quietly generate a surprising share of campus waste.',
            zh: '在夜宵外卖盒、被遗忘的水果和一次性水杯之间，学生宿舍悄然产生了惊人比例的校园垃圾。',
            highlightWords: ['single-use', 'generate']
          },
          {
            id: 's06_05_2',
            en: 'Before changing any shopping habit, notice what you actually throw away between Monday and Wednesday.',
            zh: '在改变任何购物习惯之前，先留意周一到周三你实际扔掉了哪些东西。',
            highlightWords: ['habit']
          },
          {
            id: 's06_05_3',
            en: 'Keeping one stainless-steel lunchbox and a folding fork in your backpack saves dozens of foam containers each month.',
            zh: '书包里常备一个不锈钢饭盒和一把折叠叉，每个月就能省下几十个泡沫打包盒。',
            highlightWords: ['container', 'foam']
          },
          {
            id: 's06_05_4',
            en: 'Giant economy bags of crackers, oats, or apples seem cheap, yet one person rarely finishes them before they turn stale.',
            zh: '大包装经济装的饼干、燕麦片或苹果看似划算，但一个人往往还没吃完它们就受潮变质了。',
            highlightWords: ['stale', 'economy']
          },
          {
            id: 's06_05_5',
            en: 'Splitting one larger bag across three roommates saves money, eliminates extra mini-wrappers, and keeps snacks fresh.',
            zh: '三位室友合买并分装一大袋零食，既省钱又省去多余小包装，还能让零食始终保持新鲜。',
            highlightWords: ['eliminate', 'wrapper']
          },
          {
            id: 's06_05_6',
            en: 'Meanwhile, collecting coffee grounds and orange peels in a small covered jar lets campus gardening clubs turn kitchen scraps into rich compost rather than smelly landfill trash.',
            zh: '与此同时，用带盖小罐收集咖啡渣和橘子皮，能让校园园艺社把厨余果皮转化为肥沃堆肥，而非散发异味的填埋垃圾。',
            highlightWords: ['compost', 'landfill']
          }
        ],
        vocabNetwork: [
          {
            word: 'generate',
            phonetic: '/ˈdʒenəreɪt/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'v. 产生，生成（generate waste/electricity/ideas）。',
            wordFamily: 'generate (v.) → generation (n. 一代；产生) → generator (n. 发电机)',
            confusable: { pairs: 'generate（产生能量/垃圾） vs. generalize（概括）', mnemonic: 'gen-(出生/产生，同 gene)=生出来、产生(generate)。' },
            synonyms: 'produce, create, cause',
            antonyms: 'reduce, eliminate, absorb',
            collocations: 'generate waste / generate electricity / generate discussion'
          },
          {
            word: 'single-use',
            phonetic: '/ˌsɪŋɡl ˈjuːs/',
            textbookRef: '人教版选修三 Unit 3 P29',
            polysemyAndPos: 'adj. 一次性的（single-use cups/cutlery）。',
            wordFamily: 'single-use (adj.) ↔ reusable (adj. 可重复使用的)',
            confusable: { pairs: 'single-use（一次性的） vs. second-hand（二手的）', mnemonic: 'single(单一)+use(使用)=只用一次就扔的“一次性”。' },
            synonyms: 'disposable, throwaway',
            antonyms: 'reusable, refillable, durable',
            collocations: 'ban single-use plastics / single-use packaging'
          },
          {
            word: 'culprit',
            phonetic: '/ˈkʌlprɪt/',
            textbookRef: '人教版选修四 Unit 3 P32',
            polysemyAndPos: 'n. 罪魁祸首，肇事原因（discover the same two culprits）。',
            wordFamily: 'culprit (n. 可数名词)',
            confusable: { pairs: 'culprit（祸首/元凶） vs. victim（受害者）', mnemonic: '阅读生态问题分析文章高频词：find the main culprit behind pollution（找出污染元凶）。' },
            synonyms: 'offender, root cause, source',
            antonyms: 'solution, hero',
            collocations: 'the main culprit / identify the culprits'
          },
          {
            word: 'disposable',
            phonetic: '/dɪˈspəʊzəbl/',
            textbookRef: '人教版选修三 Unit 3 P28',
            polysemyAndPos: 'adj. 一次性的，用完即弃的（disposable bowls）；可自由支配的（disposable income）。',
            wordFamily: 'dispose (v. 处理 dispose of) → disposal (n. 处理) → disposable (adj.)',
            confusable: { pairs: 'disposable（一次性的） vs. responsible（负责的）', mnemonic: 'dispose of 是“扔掉处理”，加上 -able 就是“用完即可扔掉的(disposable)”。' },
            synonyms: 'single-use, throwaway',
            antonyms: 'reusable, permanent',
            collocations: 'disposable chopsticks / disposable income'
          },
          {
            word: 'bulk',
            phonetic: '/bʌlk/',
            textbookRef: '人教版选修二 Unit 3 P30',
            polysemyAndPos: 'n. 大量，大宗，大体积（in bulk 散装/大批量购买）；adj. 大批量的（bulk snacks）。',
            wordFamily: 'bulk (n./adj.) → bulky (adj. 笨重的，体积庞大的)',
            confusable: { pairs: 'in bulk（大批量/散装） vs. in detail（详细地）', mnemonic: 'buy in bulk 超市“大包装散买”。' },
            synonyms: 'large quantity, mass, volume',
            antonyms: 'tiny portion, individual pack',
            collocations: 'buy in bulk / bulk snacks / the bulk of'
          },
          {
            word: 'stale',
            phonetic: '/steɪl/',
            textbookRef: '人教版选修二 Unit 3 P27',
            polysemyAndPos: 'adj. 不新鲜的，变味受潮的（turn stale）；陈腐老套的（a stale joke）。',
            wordFamily: 'stale (adj.) → staleness (n. 不新鲜)',
            confusable: { pairs: 'stale（陈旧不新鲜） vs. fresh（新鲜的） vs. steal（偷窃）', mnemonic: 'bread turns stale 面包放久了干硬变味。' },
            synonyms: 'spoiled, flat, moldy, outdated',
            antonyms: 'fresh, crisp, novel',
            collocations: 'turn stale / go stale / stale bread'
          },
          {
            word: 'eliminate',
            phonetic: '/ɪˈlɪmɪneɪt/',
            textbookRef: '人教版必修二 Unit 2 P19',
            polysemyAndPos: 'v. 消除，去除，淘汰（eliminates extra mini-wrappers）。',
            wordFamily: 'eliminate (v.) → elimination (n. 消除；淘汰)',
            confusable: { pairs: 'eliminate（彻底消除） vs. illuminate（照亮/阐明）', mnemonic: 'e-(出)+limin(门槛)+ate=把多余垃圾踢出门槛外=消除(eliminate)。' },
            synonyms: 'remove, cut out, get rid of',
            antonyms: 'introduce, keep, add',
            collocations: 'eliminate waste / eliminate errors'
          },
          {
            word: 'cutlery',
            phonetic: '/ˈkʌtləri/',
            textbookRef: '人教版选修二 Unit 3 P31',
            polysemyAndPos: 'n. [总称，不可数] 餐具（刀叉勺，plastic cutlery 一次性塑料餐具）。',
            wordFamily: 'cutler (刀匠) → cutlery (n. 不可数名词，无复数 s！)',
            confusable: { pairs: 'cutlery（餐具总称，不可数） vs. container（容器，可数）', mnemonic: 'cut(切菜刀)+lery=餐具总称，外卖软件里常见“无需餐具 No cutlery”。' },
            synonyms: 'tableware, utensils, silverware',
            antonyms: 'bare hands',
            collocations: 'plastic cutlery / cancel disposable cutlery'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_05_syn1',
            sentence: 'Keeping one stainless-steel lunchbox and a folding fork in your backpack saves dozens of foam containers each month.',
            zh: '书包里常备一个不锈钢饭盒和一把折叠叉，每个月就能省下几十个泡沫打包盒。',
            segments: [
              { text: 'Keeping one stainless-steel lunchbox and a folding fork in your backpack', role: 'trunk', label: '主干：单个动名词短语作主语' },
              { text: 'saves dozens of foam containers', role: 'trunk', label: '主干：单数谓语(saves)+宾语' },
              { text: 'each month.', role: 'modifier', label: '时间频率状语' }
            ],
            trunkSummary: 'Keeping a lunchbox and a fork saves foam containers.',
            modifierSummary: '虽然动名词内部包含 and 连接的两件物品，但“随身携带它们”作为一个整体习惯作主语，谓语动词必须用单数 saves！',
            gaokaoGrammarPoint: '【语法填空必考】动名词短语（Keeping A and B）表示单一行为习惯作主语时，谓语动词用第三人称单数 saves。',
            miniDrill: {
              prompt: '真题迁移微练：Carrying a reusable cup and cloth bag ____ (cut) down on campus plastic waste.',
              answer: 'cuts',
              tip: '单个动名词短语作主语表示一件事，谓语动词用单数 cuts。'
            }
          },
          {
            id: 's06_05_syn2',
            sentence: 'Meanwhile, collecting coffee grounds and orange peels in a small covered jar lets campus gardening clubs turn kitchen scraps into rich compost rather than smelly landfill trash.',
            zh: '与此同时，用带盖小罐收集咖啡渣和橘子皮，能让校园园艺社把厨余果皮转化为肥沃堆肥，而非散发异味的填埋垃圾。',
            segments: [
              { text: 'Meanwhile,', role: 'modifier', label: '过渡副词' },
              { text: 'collecting coffee grounds and orange peels in a small covered jar', role: 'trunk', label: '主干：动名词短语作主语' },
              { text: 'lets campus gardening clubs turn kitchen scraps into rich compost', role: 'trunk', label: '主干：单数谓语lets+宾语+省to不定式宾补(turn A into B)' },
              { text: 'rather than smelly landfill trash.', role: 'modifier', label: '并列对比短语(而不是……)' }
            ],
            trunkSummary: 'collecting scraps lets gardening clubs turn scraps into compost.',
            modifierSummary: 'let sb. do sth. 结构不带 to；rather than 连接前后名词性对比项（rich compost vs. smelly landfill trash）。',
            gaokaoGrammarPoint: '【词性+句式】covered jar 加盖的罐子（过去分词作前置定语）；let + 宾语 + 动词原形 turn。',
            miniDrill: {
              prompt: '真题迁移微练：Sorting organic scraps separately enables volunteers ____ (turn) waste into useful soil.',
              answer: 'to turn',
              tip: '注意区分！let sb. do sth. 不加 to，但 enable sb. to do sth. 必须带 to！'
            }
          }
        ],
        questions: [
          {
            qNo: 36, score: 2.5, typeTag: '段末过渡 · 承前启后',
            stem: '36. Yet trimming that pile by half does not require complicated rules. ___36___',
            answer: 'E',
            evidenceQuote: 'Yet trimming that pile by half does not require complicated rules. ___36___',
            paraphraseMap: 'E项“几个简单的日常习惯就能带来立竿见影的改变”既呼应前句不需要复杂规则，又自然引出下文逐条习惯建议。',
            distractors: 'D项“非塑封水果不买”与减塑主旨背道而驰；C项具体操作应置于下段段首第37空。',
            analysis: '前句点明减少宿舍垃圾无需繁琐规定，第36空置于首段段尾起总领下文分条建议的作用，E项衔接自然，故选E。'
          },
          {
            qNo: 37, score: 2.5, typeTag: '段首主题句 · 方法起手式',
            stem: '37. ___37___ Before changing any shopping habit, notice what you actually throw away between Monday and Wednesday.',
            answer: 'C',
            evidenceQuote: 'Before changing any shopping habit, notice what you actually throw away between Monday and Wednesday.',
            paraphraseMap: 'observe what fills your dorm bin for three days 与空后 notice what you actually throw away between Monday and Wednesday 精准同义复现。',
            distractors: 'F项堆肥话题属于末段具体处理果皮举措，与本段“先观察三天丢弃物”主题无关。',
            analysis: '第37空位于第二段段首作主题句，后句立刻解释“在改变购物习惯前，先观察周一至周三到底扔了什么”，C项恰好对应“先观察三天宿舍垃圾桶里都装了些什么”，故选C。'
          },
          {
            qNo: 38, score: 2.5, typeTag: '段中例证衔接 · 餐具复现',
            stem: '38. Switch to reusable foodware for short trips. ___38___ Keeping one stainless-steel lunchbox and a folding fork...',
            answer: 'B',
            evidenceQuote: 'Switch to reusable foodware for short trips. ___38___ Keeping one stainless-steel lunchbox and a folding fork in your backpack saves dozens of foam containers each month.',
            paraphraseMap: 'fetching canteen meals 携带干净容器呼应段首 reusable foodware 与下句 stainless-steel lunchbox。',
            distractors: 'G项讨论点外卖软件，应放在最后一段“delivery orders”中。',
            analysis: '段首提出“短途外出改用可重复使用餐具”，空后举例说明包里常备不锈钢饭盒的好处，B项“去食堂打饭时自备干净饭盒”承上启下，故选B。'
          },
          {
            qNo: 39, score: 2.5, typeTag: '段首主题句 · 零食拼单复现',
            stem: '39. ___39___ Giant economy bags of crackers, oats, or apples seem cheap...',
            answer: 'A',
            evidenceQuote: 'Splitting one larger bag across three roommates saves money, eliminates extra mini-wrappers, and keeps snacks fresh.',
            paraphraseMap: 'Share bulk snacks with your roommates 对应段末 Splitting one larger bag across three roommates。',
            distractors: 'D项逻辑荒谬，倡导购买塑封包装，与整篇减废理念完全冲突。',
            analysis: '本段围绕大包装饼干麦片单人吃不完易受潮、三人室友平分既省钱又减塑展开，A项“与室友分享大包装零食”准确概括全段中心，故选A。'
          },
          {
            qNo: 40, score: 2.5, typeTag: '段中方法展开 · 外卖选单',
            stem: '40. Make one-tap green choices on delivery orders and handle scraps wisely. ___40___',
            answer: 'G',
            evidenceQuote: 'Make one-tap green choices on delivery orders and handle scraps wisely. ___40___',
            paraphraseMap: 'delivery apps to cancel plastic cutlery automatically 精确照应段首语块 one-tap green choices on delivery orders。',
            distractors: 'F项仅涉及堆肥，且下句 Meanwhile... 已具体介绍咖啡渣橘皮堆肥做法，会造成语义重叠。',
            analysis: '主旨句包含两层动作：一是外卖下单的一键绿色选择，二是妥善处理残渣。空后 Meanwhile 引出后者，故第40空必须落实前者——在外卖平台默认取消一次性塑料餐具，故选G。'
          }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 环保减废表达 1',
            source: '去食堂打饭时自带可重复使用的饭盒，每月能减少大量一次性包装垃圾。',
            reference: 'Bringing a reusable lunchbox when fetching canteen meals cuts down on plenty of disposable packaging waste each month.',
            keyPoints: [
              { label: '可重复使用饭盒', patterns: ['reusable', 'lunchbox'] },
              { label: '减少一次性垃圾', patterns: ['disposable', 'waste'] }
            ]
          },
          {
            directionLabel: '汉译英 · 环保减废表达 2',
            source: '与室友平分大包装零食不仅省钱，还能避免食物受潮浪费。',
            reference: 'Sharing bulk snacks with roommates not only saves money but also keeps food from turning stale.',
            keyPoints: [
              { label: '分享大包装零食', patterns: ['bulk snacks', 'roommates'] },
              { label: '避免受潮', patterns: ['stale', 'saves'] }
            ]
          }
        ]
      },
      // ==================== SET 06 · 06 Cloze (sports_teamwork) ====================
      {
        q_id: 'qb_en_hb_s06_06',
        sectionKey: 'cloze',
        topicKey: 'sports_teamwork',
        title: '半马赛道上搀扶受伤队友携手冲线（湖北模拟卷六 完形填空）',
        stem_text: [
          '阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。',
          'At kilometer sixteen of our city’s spring half-marathon, the morning sun began to bake the asphalt. All winter, my training partner Zhou Lei and I had ___41___ five mornings a week, dreaming of finishing under one hour and forty minutes. My legs felt surprisingly ___42___, and the timing clock ahead was within easy reach.',
          'Suddenly, I heard a sharp gasp just behind my left shoulder. Turning around, I saw Zhou Lei hopping onto the grass verge, holding his right ankle in obvious ___43___. He had stepped awkwardly onto a loose bottle cap near the water station. Sweat ___44___ down his forehead as he tried to stand, only to wobble again.',
          '“Go ahead without me!” he urged, trying to ___45___ a reassuring wave while biting his lip. Dozens of runners streamed past us, their footsteps echoing like rapid drumbeats. I glanced at my watch: stopping now would ___46___ months of strict morning training and ruin my personal best.',
          'For three long seconds I stood ___47___ between chasing a stopwatch and honoring a friendship. Then I remembered how Zhou Lei had patiently ___48___ me through icy December winds when a bad flu almost made me quit the running club. Medals sit quietly in drawers, yet loyalty is tested only when plans ___49___.',
          'I walked back and gently looped his right arm over my shoulders. “We started on the same starting mat,” I said ___50___, “and we are crossing that blue finish line together.” At first, our uneven ___51___ felt clumsy, drawing curious glances from tired strangers. Gradually we found a steady rhythm—step, breathe, nod.',
          'At the nineteenth-kilometer turn, a young volunteer handed us two cups of cool water without breaking our ___52___. Crowd cheers along the final bridge grew louder as spectators realized we were running as one ___53___ unit. Zhou Lei kept apologizing for slowing me down, yet I told him his grit was the strongest ___54___ I had ever carried.',
          'When we finally stepped across the timing carpet thirty-two minutes behind my original target, nobody looked at the scoreboard. Instead, our coach hugged both of us tightly, proving that true ___55___ is measured not in seconds shaved, but in teammates never left behind.',
          '',
          '41. A. debated    B. practiced    C. doubted     D. rested',
          '42. A. light      B. heavy        C. stiff       D. numb',
          '43. A. relief     B. pride        C. pain        D. excitement',
          '44. A. froze      B. streamed     C. vanished    D. dried',
          '45. A. fake       B. demand       C. accept      D. refuse',
          '46. A. preserve   B. reward       C. erase       D. confirm',
          '47. A. confident  B. torn         C. relaxed     D. eager',
          '48. A. ignored    B. blamed       C. paced       D. left',
          '49. A. succeed    B. multiply     C. shine       D. collapse',
          '50. A. firmly     B. angrily      C. nervously   D. weakly',
          '51. A. silence    B. stride       C. speech      D. smile',
          '52. A. promise    B. habit        C. balance     D. record',
          '53. A. selfish    B. united       C. careless    D. divided',
          '54. A. regret     B. burden       C. weight      D. fuel',
          '55. A. victory    B. wealth       C. fame        D. fortune'
        ].join('\n'),
        sentences: [
          {
            id: 's06_06_1',
            en: 'All winter, my training partner Zhou Lei and I had practiced five mornings a week, dreaming of finishing under one hour and forty minutes.',
            zh: '整个冬天，我和训练搭档周磊每周五个清晨刻苦训练，梦想着能在1小时40分钟内完成半程马拉松。',
            highlightWords: ['partner', 'finish']
          },
          {
            id: 's06_06_2',
            en: 'Turning around, I saw Zhou Lei hopping onto the grass verge, holding his right ankle in obvious pain.',
            zh: '我转过身，看见周磊单脚跳到草地边上，显然疼得捂着右脚踝。',
            highlightWords: ['pain', 'ankle']
          },
          {
            id: 's06_06_3',
            en: 'For three long seconds I stood torn between chasing a stopwatch and honoring a friendship.',
            zh: '足足有三秒钟，我站在那里左右为难——一边是追逐秒表成绩，一边是守护并肩情谊。',
            highlightWords: ['torn', 'honor']
          },
          {
            id: 's06_06_4',
            en: 'Crowd cheers along the final bridge grew louder as spectators realized we were running as one united unit.',
            zh: '最后一座大桥旁观众的欢呼声越来越响亮，因为大家看清了我们正作为一个团结的整体一起向前奔跑。',
            highlightWords: ['united', 'spectator']
          },
          {
            id: 's06_06_5',
            en: 'Instead, our coach hugged both of us tightly, proving that true victory is measured not in seconds shaved, but in teammates never left behind.',
            zh: '相反，教练紧紧拥抱了我们俩，这证明真正的胜利从不用省下的秒数衡量，而在于永不丢下任何一位队友。',
            highlightWords: ['victory', 'measure']
          }
        ],
        vocabNetwork: [
          {
            word: 'ankle',
            phonetic: '/ˈæŋkl/',
            textbookRef: '人教版选修二 Unit 5 P50',
            polysemyAndPos: 'n. 脚踝（sprain/twist one’s ankle 扭伤脚踝）。',
            wordFamily: 'ankle (n.)',
            confusable: { pairs: 'ankle（脚踝） vs. angle（角度）', mnemonic: 'k 像弯腿走路扭到脚踝(ankle)；g 像几何角标(angle)。' },
            synonyms: 'joint below the leg',
            antonyms: 'wrist（手腕对照部位）',
            collocations: 'twist one’s ankle / hold one’s ankle in pain'
          },
          {
            word: 'torn',
            phonetic: '/tɔːn/',
            textbookRef: '人教版选修一 Unit 4 P40',
            polysemyAndPos: 'adj. 纠结的，左右为难的（be torn between A and B）；tear 的过去分词（撕破的）。',
            wordFamily: 'tear (v. tore, torn) → torn (adj.)',
            confusable: { pairs: 'be torn between（在……之间内心撕扯犹豫） vs. worn（穿破的）', mnemonic: '心仿佛被两股拉力撕开(tear-tore-torn)→左右为难。' },
            synonyms: 'hesitant, conflicted, undecided',
            antonyms: 'decisive, certain, determined',
            collocations: 'stand torn between A and B / be torn apart'
          },
          {
            word: 'pace',
            phonetic: '/peɪs/',
            textbookRef: '人教版必修一 Unit 3 P42',
            polysemyAndPos: 'v. 为……定配速/引领节奏（paced me through winds）；n. 步速，节奏（keep pace with）。',
            wordFamily: 'pace (v./n.) → pace-setter (n. 领跑员)',
            confusable: { pairs: 'pace（步速；领跑） vs. space（空间） vs. peace（和平）', mnemonic: '熟词生义：运动语篇动词 pace sb. 指“在前方带节奏陪跑”。' },
            synonyms: 'guide, lead, keep steady rhythm',
            antonyms: 'lag behind, rush blindly',
            collocations: 'keep pace with / at a steady pace / pace a runner'
          },
          {
            word: 'collapse',
            phonetic: '/kəˈlæps/',
            textbookRef: '人教版必修三 Unit 2 P16',
            polysemyAndPos: 'v. 崩溃，落空（plans collapse）；倒塌，昏倒；n. 倒塌，瘫痪。',
            wordFamily: 'collapse (v./n.) → collapsible (adj. 可折叠的)',
            confusable: { pairs: 'collapse（垮掉/落空） vs. collide（相撞）', mnemonic: 'col-(共同)+lapse(滑落)=一起塌下来→计划彻底落空/倒塌。' },
            synonyms: 'fall apart, fail, break down',
            antonyms: 'succeed, hold together',
            collocations: 'when plans collapse / collapse in exhaustion'
          },
          {
            word: 'stride',
            phonetic: '/straɪd/',
            textbookRef: '人教版必修一 Unit 3 P40',
            polysemyAndPos: 'n. 大步，步伐，步调（uneven stride）；v. 大步走（strode, stridden）。',
            wordFamily: 'stride (n./v.) → make great strides (取得长足进步)',
            confusable: { pairs: 'stride（大步步伐） vs. strike（敲击/罢工）', mnemonic: 'd 像长腿跨出一大步(stride)。' },
            synonyms: 'step, pace, gait',
            antonyms: 'crawl, shuffle',
            collocations: 'break stride / hit one’s stride / stride by stride'
          },
          {
            word: 'grit',
            phonetic: '/ɡrɪt/',
            textbookRef: '人教版选修二 Unit 1 P6',
            polysemyAndPos: 'n. 毅力，咬牙坚持的勇气；沙砾。v. 咬紧（grit one’s teeth）。',
            wordFamily: 'grit (n./v.) → gritty (adj. 坚毅的)',
            confusable: { pairs: 'grit（刚毅勇气） vs. greet（问候）', mnemonic: '体育与励志阅读常考词：grit and perseverance（毅力与韧性）。' },
            synonyms: 'determination, courage, backbone',
            antonyms: 'cowardice, surrender',
            collocations: 'grit one’s teeth / true grit'
          },
          {
            word: 'united',
            phonetic: '/juˈnaɪtɪd/',
            textbookRef: '人教版必修二 Unit 4 P41',
            polysemyAndPos: 'adj. 团结一致的，联合的（one united unit）。',
            wordFamily: 'unite (v. 联合) → united (adj.) → unity (n. 团结)',
            confusable: { pairs: 'united（团结的） vs. untied（解开的）', mnemonic: '注意拼写！u-n-i-t-e-d 才是“团结”；字母 i 和 t 换位就变成“松开解开(untied)”！' },
            synonyms: 'unified, cooperative, together',
            antonyms: 'divided, split, isolated',
            collocations: 'stand united / a united team'
          },
          {
            word: 'shave',
            phonetic: '/ʃeɪv/',
            textbookRef: '人教版必修一 Unit 3 P44',
            polysemyAndPos: '熟词生义：v. 略微减少，缩减（seconds shaved 省下几秒钟）；本义：剃须，削去薄片。',
            wordFamily: 'shave (v./n.) → shaver (n. 剃须刀)',
            confusable: { pairs: 'shave（刮去；缩短时间） vs. save（拯救/省下）', mnemonic: '体育报道常用 shave seconds off a record（把纪录削减掉几秒）。' },
            synonyms: 'trim, cut down, reduce',
            antonyms: 'add, lengthen, delay',
            collocations: 'shave seconds off / a close shave (死里逃生)'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_06_syn1',
            sentence: 'Turning around, I saw Zhou Lei hopping onto the grass verge, holding his right ankle in obvious pain.',
            zh: '我转过身，看见周磊单脚跳到草地边上，显然疼得捂着右脚踝。',
            segments: [
              { text: 'Turning around,', role: 'modifier', label: '现在分词作时间/伴随状语' },
              { text: 'I saw Zhou Lei hopping onto the grass verge,', role: 'trunk', label: '主干：主+谓(saw)+宾+现在分词宾补(表正发生的动作)' },
              { text: 'holding his right ankle in obvious pain.', role: 'modifier', label: '现在分词作伴随状语' }
            ],
            trunkSummary: 'I saw Zhou Lei hopping onto the grass verge.',
            modifierSummary: '前后两处现在分词短语分别交代“转身时”和“同时捂着脚踝”，逻辑主语均为人称动作发出者。',
            gaokaoGrammarPoint: '【读写双考】see sb. doing sth. 强调看见动作正在进行；连续分词短语是读后续写描绘瞬间动作的黄金结构。',
            miniDrill: {
              prompt: '真题迁移微练：Hearing the cheering crowd, the injured runner kept ____ (push) toward the finish line.',
              answer: 'pushing',
              tip: 'keep doing sth. 持续不断做某事；句首 Hearing 作时间状语。'
            }
          },
          {
            id: 's06_06_syn2',
            sentence: 'Instead, our coach hugged both of us tightly, proving that true victory is measured not in seconds shaved, but in teammates never left behind.',
            zh: '相反，教练紧紧拥抱了我们俩，这证明真正的胜利从不用省下的秒数衡量，而在于永不丢下任何一位队友。',
            segments: [
              { text: 'Instead, our coach hugged both of us tightly,', role: 'trunk', label: '主干：主语(coach)+谓语(hugged)+宾语+副词' },
              { text: 'proving that true victory is measured not in seconds shaved, but in teammates never left behind.', role: 'modifier', label: '现在分词结果状语+that宾语从句+not A but B 对比结构' }
            ],
            trunkSummary: 'Our coach hugged both of us tightly.',
            modifierSummary: 'proving 表自然而然的结果；shaved 和 left behind 均为过去分词作后置定语，分别修饰 seconds 与 teammates。',
            gaokaoGrammarPoint: '【语法填空必考】not in A but in B 并列介词短语对称结构；left behind 被落下（过去分词作后置定语）。',
            miniDrill: {
              prompt: '真题迁移微练：True sports spirit lies not in medals ____ in fairness and loyalty.',
              answer: 'but',
              tip: '固定对称结构 not... but...（不是……而是……）。'
            }
          }
        ],
        questions: [
          { qNo: 41, score: 1, typeTag: '动词辨析 · 上文语境', stem: '41. had ___41___ five mornings a week', answer: 'B', evidenceQuote: 'months of strict morning training', paraphraseMap: 'practiced 对应下文 strict morning training（坚持训练）。', distractors: 'A 辩论；C 怀疑；D 休息，均不合半马备战语境。', analysis: '后文直接出现 months of strict morning training，说明一整个冬天每周训练五个清晨，故选 B. practiced。' },
          { qNo: 42, score: 1, typeTag: '形容词辨析 · 赛程状态', stem: '42. My legs felt surprisingly ___42___', answer: 'A', evidenceQuote: 'the timing clock ahead was within easy reach', paraphraseMap: 'leg felt light 步履轻快才符合“目标计时牌触手可及”。', distractors: 'B 沉重、C 僵硬、D 麻木均属于疲惫信号，与 within easy reach 相矛盾。', analysis: '16公里处状态绝佳、有希望冲线达标，说明双腿出奇地“轻快(light)”，故选 A。' },
          { qNo: 43, score: 1, typeTag: '名词辨析 · 受伤反应', stem: '43. holding his right ankle in obvious ___43___', answer: 'C', evidenceQuote: 'heard a sharp gasp ... stepped awkwardly onto a loose bottle cap', paraphraseMap: 'in obvious pain 疼痛难忍呼应倒吸凉气和踩空滑倒。', distractors: 'A 宽慰；B 自豪；D 兴奋，均不符合崴脚瞬间。', analysis: '踩中松动瓶盖崴伤脚踝、发出急促倒吸气声，捂着脚踝显然是陷入剧痛(pain)，故选 C。' },
          { qNo: 44, score: 1, typeTag: '动词辨析 · 疼痛神态', stem: '44. Sweat ___44___ down his forehead', answer: 'B', evidenceQuote: 'Sweat ___44___ down his forehead as he tried to stand', paraphraseMap: 'streamed down 汗珠成股顺着额头流下（后文亦有 runners streamed past 同词复现）。', distractors: 'A 结冰（春天太阳晒沥青路面不可能）；C 消失；D 变干。', analysis: '上午阳光炙烤加之剧痛挣扎，汗水顺着额头淌下来(streamed)，故选 B。' },
          { qNo: 45, score: 1, typeTag: '动词辨析 · 强颜忍痛', stem: '45. trying to ___45___ a reassuring wave while biting his lip', answer: 'A', evidenceQuote: 'trying to ___45___ a reassuring wave while biting his lip', paraphraseMap: 'fake a wave 强装挥手安慰队友（搭配 while biting his lip 咬唇忍痛对比）。', distractors: 'B 要求；C 接受；D 拒绝。', analysis: '他一边疼得咬嘴唇，一边强挤出一记让人安心的挥手催我先跑，fake 准确体现“强装出来的安心姿态”，故选 A。' },
          { qNo: 46, score: 1, typeTag: '动词辨析 · 抉择代价', stem: '46. stopping now would ___46___ months of strict morning training', answer: 'C', evidenceQuote: 'and ruin my personal best', paraphraseMap: 'erase（抹去/付诸东流）与并列动词 ruin 感情色彩和语义强度完全一致。', distractors: 'A 保留；B 回报；D 证实，均为正向词，与 ruin 冲突。', analysis: '现在停下来会让数月严苛晨训的心血“付诸东流(erase)”，并毁掉个人最佳成绩，故选 C。' },
          { qNo: 47, score: 1, typeTag: '形容词辨析 · 心理挣扎', stem: '47. I stood ___47___ between chasing a stopwatch and honoring a friendship', answer: 'B', evidenceQuote: 'between chasing a stopwatch and honoring a friendship', paraphraseMap: 'be torn between A and B 为高考完形固定搭配“在两者之间左右为难”。', distractors: 'A 自信；C 放松；D 急切，均无法表达长达三秒的内心天平拉扯。', analysis: '面对秒表成绩与搭档情谊的二选一冲突，站在原地“内心撕扯纠结(torn)”，故选 B。' },
          { qNo: 48, score: 1, typeTag: '动词辨析 · 往事支撑', stem: '48. patiently ___48___ me through icy December winds', answer: 'C', evidenceQuote: 'when a bad flu almost made me quit the running club', paraphraseMap: 'paced me 在凛冽冬风中耐心带跑配速，陪着大病初愈的我熬过低谷。', distractors: 'A 忽视；B 责怪；D 丢下，与“我差点退社却被他留住”的温情逻辑相反。', analysis: '前面说差点退队，正是周磊在十二月寒风中耐心陪跑带节奏(paced)才挺了过来，故选 C。' },
          { qNo: 49, score: 1, typeTag: '动词辨析 · 主旨对比', stem: '49. loyalty is tested only when plans ___49___', answer: 'D', evidenceQuote: 'Medals sit quietly in drawers, yet loyalty is tested only when plans ___49___', paraphraseMap: 'plans collapse 计划突然崩盘受挫时，忠诚才真正受考验（呼应眼前突发的脚踝受伤意外）。', distractors: 'A 成功；B 成倍增长；C 闪耀，均不体现突发困境对忠诚的考验。', analysis: '奖牌静躺抽屉，唯有原定计划猝然落空崩溃(collapse)时，才验得出并肩的情谊，故选 D。' },
          { qNo: 50, score: 1, typeTag: '副词辨析 · 坚定表态', stem: '50. I said ___50___, “and we are crossing that blue finish line together.”', answer: 'A', evidenceQuote: '“We started on the same starting mat,” I said ___50___', paraphraseMap: 'firmly 语气坚定地作出决定，打消周磊的犹豫愧疚。', distractors: 'B 愤怒；C 紧张；D 虚弱，不符合挺身扶持的果决心态。', analysis: '已经做出舍弃PB、搀扶队友同行决定，说话自然笃定有力(firmly)，故选 A。' },
          { qNo: 51, score: 1, typeTag: '名词辨析 · 动作呼应', stem: '51. our uneven ___51___ felt clumsy... Gradually we found a steady rhythm—step, breathe, nod.', answer: 'B', evidenceQuote: 'Gradually we found a steady rhythm—step, breathe, nod.', paraphraseMap: 'uneven stride 起步时磕绊不齐的步伐对应下文 step, breathe, nod（迈步、呼吸、点头）。', distractors: 'A 沉默；C 演讲；D 微笑。', analysis: '架着一条伤腿并肩前行，起初不齐整的“步伐(stride)”显得笨拙，随后逐渐找到步调节奏，故选 B。' },
          { qNo: 52, score: 1, typeTag: '名词辨析 · 运动习惯语', stem: '52. handed us two cups of cool water without breaking our ___52___', answer: 'C', evidenceQuote: 'without breaking our ___52___', paraphraseMap: 'without breaking our balance 不打乱双人互相支撑前行的身体平衡。', distractors: 'A 诺言；B 习惯；D 纪录（速度早已落后于目标，谈不上保纪录）。', analysis: '两人肩并肩架臂迈步最怕重心失衡，志愿者递水动作轻巧，没有破坏我们的平衡(balance)，故选 C。' },
          { qNo: 53, score: 1, typeTag: '形容词辨析 · 主题词汇', stem: '53. running as one ___53___ unit', answer: 'B', evidenceQuote: 'we were running as one ___53___ unit', paraphraseMap: 'one united unit 一个团结一心的整体（直接呼应主题词 united）。', distractors: 'A 自私的；C 粗心的；D 分裂的，均与观众敬佩喝彩相反。', analysis: '两人搭肩共跑、步调一致，在观众眼中犹如“团结一致的整体(united)”，故选 B。' },
          { qNo: 54, score: 1, typeTag: '名词辨析 · 隐喻替换', stem: '54. his grit was the strongest ___54___ I had ever carried', answer: 'D', evidenceQuote: 'Zhou Lei kept apologizing for slowing me down, yet I told him his grit was the strongest ___54___ I had ever carried.', paraphraseMap: '与周磊自责拖累我成为“负累”相反，我说他的韧劲是我背负过最强劲的“燃料动力(fuel)”。', distractors: 'A 遗憾；B 负担（语义与 yet 转折彻底相反）；C 重量。', analysis: 'yet 构成强烈转折：周磊道歉说自己拖慢了我，我却反过来赞美他的坚毅是推动我们前行的最强“燃料动力(fuel)”，故选 D。' },
          { qNo: 55, score: 1, typeTag: '名词辨析 · 全文点题', stem: '55. proving that true ___55___ is measured not in seconds shaved, but in teammates never left behind.', answer: 'A', evidenceQuote: 'true ___55___ is measured not in seconds shaved, but in teammates never left behind.', paraphraseMap: 'true victory 真正的胜利，升华前文对秒表名次与情谊取舍的主题。', distractors: 'B 财富；C 名望；D 运气。', analysis: '末句揭示全篇主题：赛场上真正的“胜利(victory)”不在于抢快几秒，而在于绝不抛下队友，故选 A。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 体育情谊表达 1',
            source: '在比赛的关键时刻，我宁愿放弃个人纪录，也要和受伤的队友一起冲过终点线。',
            reference: 'At the critical moment of the race, I would rather give up my personal record than leave my injured teammate behind.',
            keyPoints: [
              { label: 'would rather ... than ...', patterns: ['would rather', 'than'] },
              { label: 'leave ... behind', patterns: ['leave', 'behind'] }
            ]
          },
          {
            directionLabel: '汉译英 · 体育情谊表达 2',
            source: '真正的体育精神不仅在于拼尽全力超越过往成绩，更在于危急时伸出援手。',
            reference: 'True sportsmanship lies not only in striving to surpass past scores, but also in lending a helping hand in times of difficulty.',
            keyPoints: [
              { label: 'sportsmanship', patterns: ['sportsmanship'] },
              { label: 'not only ... but also', patterns: ['not only', 'but also'] }
            ]
          }
        ]
      },
      // ==================== SET 06 · 07 Grammar Cloze (tech_innovation) ====================
      {
        q_id: 'qb_en_hb_s06_07',
        sectionKey: 'grammar_cloze',
        topicKey: 'tech_innovation',
        title: '北斗精准植保无人机助力高山柑橘园（湖北模拟卷六 语法填空）',
        stem_text: [
          '阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。',
          'High along the misty slopes of Zigui County in western Hubei, orange orchards climb steep stone terraces ___56___ heavy tractors can hardly turn around. For decades, local farmers had to carry forty-kilogram liquid tanks on their backs to protect blossoms from insects, ___57___ (leave) elderly growers exhausted each spring.',
          'Everything began to shift when agricultural technicians introduced navigation drones powered by China’s Beidou satellite system. Equipped with high-definition cameras and terrain sensors, these aircraft map ___58___ (mountain) ridges to the centimeter before takeoff. Within fifteen minutes, a single drone completes a spraying route ___59___ used to take six workers an entire afternoon.',
          'Even more ___60___ (impress) is how smart algorithms cut chemical waste. Rather than misting every tree blindly, onboard sensors check leaf density first and release exact droplets only where pests ___61___ (spot). According to a county agricultural survey, water use dropped by nearly eighty percent, while ___62___ (farm) household incomes rose steadily thanks to higher fruit quality.',
          'Last autumn, twenty-four-year-old Lin Hang returned after graduating ___63___ agricultural engineering to train fifty villagers as certified drone pilots. “Technology should never stay inside laboratories,” Lin smiled, adjusting a battery pack ___64___ dawn broke over the Yangtze River. “Only when tools fit steep soil and real farmers do they unlock ___65___ (they) true value.”'
        ].join('\n'),
        sentences: [
          {
            id: 's06_07_1',
            en: 'High along the misty slopes of Zigui County in western Hubei, orange orchards climb steep stone terraces where heavy tractors can hardly turn around.',
            zh: '在鄂西秭归县云雾缭绕的高坡上，一片片柑橘园顺着陡峭石梯田向上延伸，重型拖拉机在那里几乎无法掉头。',
            highlightWords: ['terrace', 'steep']
          },
          {
            id: 's06_07_2',
            en: 'Equipped with high-definition cameras and terrain sensors, these aircraft map mountainous ridges to the centimeter before takeoff.',
            zh: '配备高清摄像头与地形传感器的无人机，在起飞前就能将起伏山脊测绘精确到厘米级。',
            highlightWords: ['sensor', 'ridge']
          },
          {
            id: 's06_07_3',
            en: 'Rather than misting every tree blindly, onboard sensors check leaf density first and release exact droplets only where pests are spotted.',
            zh: '机载传感器不会盲目喷洒每棵果树，而是先检测叶片密度，仅在发现虫害的位置精准释放药雾微滴。',
            highlightWords: ['density', 'droplet']
          },
          {
            id: 's06_07_4',
            en: 'Last autumn, twenty-four-year-old Lin Hang returned after graduating in agricultural engineering to train fifty villagers as certified drone pilots.',
            zh: '去年秋天，二十四岁的林航从农业工程专业毕业返乡，培训了五十位村民成为持证无人机飞手。',
            highlightWords: ['certified', 'pilot']
          },
          {
            id: 's06_07_5',
            en: 'Only when tools fit steep soil and real farmers do they unlock their true value.',
            zh: '只有当科技工具真正契合陡坡泥土与一线农户时，它们才能释放出自身真正的价值。',
            highlightWords: ['unlock', 'value']
          }
        ],
        vocabNetwork: [
          {
            word: 'terrace',
            phonetic: '/ˈterəs/',
            textbookRef: '人教版必修一 Unit 6 P62',
            polysemyAndPos: 'n. 梯田（stone terraces）；露天平台，排屋。v. 把（斜坡）修成梯田。',
            wordFamily: 'terrace (n./v.) → terraced (adj. 梯田状的 terraced fields)',
            confusable: { pairs: 'terrace（梯田/露台） vs. trace（痕迹/追溯）', mnemonic: 'terra- 土地(如 terrain 地形)=一层层土地削平而成的“梯田”。' },
            synonyms: 'stepped hillside, platform',
            antonyms: 'flat plain, cliff',
            collocations: 'stone terraces / terraced rice fields'
          },
          {
            word: 'terrain',
            phonetic: '/təˈreɪn/',
            textbookRef: '人教版选修二 Unit 4 P39',
            polysemyAndPos: 'n. 地形，地势，地带（terrain sensors 地形传感器）。',
            wordFamily: 'terrain (n. 多作不可数/单数)',
            confusable: { pairs: 'terrain（地形地势） vs. train（训练/火车）', mnemonic: '词根 terr=earth 土地（同 territory 领土），地势特点就是 terrain。' },
            synonyms: 'topography, landscape, ground',
            antonyms: 'open sea',
            collocations: 'mountainous terrain / rugged terrain'
          },
          {
            word: 'precision',
            phonetic: '/prɪˈsɪʒn/',
            textbookRef: '人教版选修一 Unit 2 P16',
            polysemyAndPos: 'n. 精确，准确，精密度（precision farming 精准农业）。',
            wordFamily: 'precise (adj. 精确的) → precisely (adv.) → precision (n.)',
            confusable: { pairs: 'precision（精确度） vs. decision（决定）', mnemonic: 'pre-(预先)+cis(切)=提前像外科手术那样精准切分→精确。' },
            synonyms: 'accuracy, exactness',
            antonyms: 'vagueness, error',
            collocations: 'with precision / precision agriculture'
          },
          {
            word: 'density',
            phonetic: '/ˈdensəti/',
            textbookRef: '人教版选修三 Unit 2 P18',
            polysemyAndPos: 'n. 密度，浓度（leaf density 叶片茂密度；population density 人口密度）。',
            wordFamily: 'dense (adj. 密集的；浓密的) → densely (adv.) → density (n.)',
            confusable: { pairs: 'density（密度） vs. destiny（命运）', mnemonic: '注意拼写区分：dense(稠密)去 e 加 -ity=密度(density)；命运(destiny)含 t！' },
            synonyms: 'thickness, concentration',
            antonyms: 'sparseness, thinness',
            collocations: 'leaf density / high-density orchard'
          },
          {
            word: 'spot',
            phonetic: '/spɒt/',
            textbookRef: '人教版必修三 Unit 5 P55',
            polysemyAndPos: 'v. 发现，认出，察觉（spotted, spotted）；n. 斑点，地点（on the spot 当场）。',
            wordFamily: 'spot (v./n.) → spotless (adj. 一尘不染的)',
            confusable: { pairs: 'spot（双写 t 变为 spotted） vs. plot（情节/阴谋）', mnemonic: '短元音重读闭音节，过去式/过去分词务必双写 t → spotted！' },
            synonyms: 'detect, identify, notice',
            antonyms: 'overlook, miss',
            collocations: 'spot pests / on the spot / scenic spot'
          },
          {
            word: 'household',
            phonetic: '/ˈhaʊshəʊld/',
            textbookRef: '人教版必修二 Unit 3 P30',
            polysemyAndPos: 'n. 家庭，一家人；adj. 家庭的，家喻户晓的（household name）。',
            wordFamily: 'house + hold = 支撑起一个家→户，家庭收入 household income。',
            confusable: { pairs: 'household（一户人家） vs. housework（家务活）', mnemonic: '农业统计常用 farmer household incomes 农户家庭收入。' },
            synonyms: 'family, domestic',
            antonyms: 'industrial, commercial',
            collocations: 'household income / household name'
          },
          {
            word: 'certify',
            phonetic: '/ˈsɜːtɪfaɪ/',
            textbookRef: '人教版选修四 Unit 5 P52',
            polysemyAndPos: 'v. 证明，颁发合格证书 → certified (adj. 有资质认证的，持证的)。',
            wordFamily: 'certify (v.) → certificate (n. 证书) → certified (adj.)',
            confusable: { pairs: 'certified（持证合格的） vs. satisfied（满意的）', mnemonic: 'cert-(确定)+ify=官方盖章确认资质→certified drone pilots 持证飞手。' },
            synonyms: 'licensed, qualified, accredited',
            antonyms: 'untrained, unlicensed',
            collocations: 'certified pilot / health certificate'
          },
          {
            word: 'dawn',
            phonetic: '/dɔːn/',
            textbookRef: '人教版选修二 Unit 4 P42',
            polysemyAndPos: 'n. 黎明，破晓，开端（at dawn；dawn broke）；v. 开始明白（dawn on sb.）。',
            wordFamily: 'dawn (n./v.)',
            confusable: { pairs: 'dawn（黎明；渐渐明白） vs. yawn（打哈欠） vs. lawn（草坪）', mnemonic: '固定搭配 It dawned on me that...（我突然明白……）。' },
            synonyms: 'daybreak, sunrise, beginning',
            antonyms: 'dusk, twilight',
            collocations: 'as dawn broke / at dawn / dawn on someone'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_07_syn1',
            sentence: 'High along the misty slopes of Zigui County in western Hubei, orange orchards climb steep stone terraces where heavy tractors can hardly turn around.',
            zh: '在鄂西秭归县云雾缭绕的高坡上，一片片柑橘园顺着陡峭石梯田向上延伸，重型拖拉机在那里几乎无法掉头。',
            segments: [
              { text: 'High along the misty slopes of Zigui County in western Hubei,', role: 'modifier', label: '地点状语' },
              { text: 'orange orchards climb steep stone terraces', role: 'trunk', label: '主干：主语(orchards)+谓语(climb)+宾语(terraces)' },
              { text: 'where heavy tractors can hardly turn around.', role: 'modifier', label: 'where 引导定语从句(在梯田上)' }
            ],
            trunkSummary: 'Orange orchards climb steep stone terraces.',
            modifierSummary: '先行词 terraces 表地点概念，定语从句内部 tractors turn around 不缺主宾，因此缺地点状语填 where（相当于 on which）。',
            gaokaoGrammarPoint: '【第56空映射】先看从句是否缺主语/宾语：turn around 不及物，故填关系副词 where。',
            miniDrill: {
              prompt: '真题迁移微练：We visited the mountain orchard ____ Beidou drones were spraying blossoms.',
              answer: 'where',
              tip: '从句主谓宾完整，缺“在果园里”地点状语，故填 where。'
            }
          },
          {
            id: 's06_07_syn2',
            sentence: 'Only when tools fit steep soil and real farmers do they unlock their true value.',
            zh: '只有当科技工具真正契合陡坡泥土与一线农户时，它们才能释放出自身真正的价值。',
            segments: [
              { text: 'Only when tools fit steep soil and real farmers', role: 'modifier', label: 'Only + 时间/条件状语从句置于句首' },
              { text: 'do they unlock their true value.', role: 'trunk', label: '主干：部分倒装(助动词do+主语they+动词原形unlock+宾语)' }
            ],
            trunkSummary: 'they unlock their true value.',
            modifierSummary: 'Only 修饰状语从句置于句首时，从句本身不倒装，但后方主句必须采用部分倒装（do + 主语 + 动原）。',
            gaokaoGrammarPoint: '【高考必考倒装】Only + 状语/状语从句放句首引发主句部分倒装（常见助动词 do/does/did/can/will）。',
            miniDrill: {
              prompt: '真题迁移微练：Only by working alongside growers ____ engineers design truly helpful machines. (can / do)',
              answer: 'can',
              tip: 'Only + 介词短语放句首，主句需把情态动词/助动词提到主语 engineers 之前。'
            }
          }
        ],
        questions: [
          { qNo: 56, score: 1.5, typeTag: '定语从句关系副词', stem: 'climb steep stone terraces ___56___ heavy tractors can hardly turn around', answer: 'where', evidenceQuote: 'terraces where heavy tractors can hardly turn around', paraphraseMap: '从句主谓完整（turn around 不及物），缺地点状语“在梯田上”，用关系副词 where。', distractors: '易误填 which：若填 which 则从句缺少介词 on。', analysis: '先行词为 terraces，在从句中作地点状语，故填 where。' },
          { qNo: 57, score: 1.5, typeTag: '非谓语动词 · 结果状语', stem: 'had to carry forty-kilogram liquid tanks..., ___57___ (leave) elderly growers exhausted', answer: 'leaving', evidenceQuote: 'carry forty-kilogram liquid tanks..., leaving elderly growers exhausted', paraphraseMap: '前面整件事“人工背40公斤药箱爬坡”自然导致“年长果农精疲力竭”，用现在分词 leaving 作结果状语。', distractors: '不可误填 left：逗号后无连词且为主动引起结果，不用过去分词。', analysis: '现在分词作自然而然的结果状语，填 leaving。' },
          { qNo: 58, score: 1.5, typeTag: '词性转换 · 名词变形容词', stem: 'map ___58___ (mountain) ridges to the centimeter', answer: 'mountainous', evidenceQuote: 'map mountainous ridges to the centimeter', paraphraseMap: '名词 ridges（山脊）前需形容词修饰，“多山的，崎岖山区的”为 mountainous。', distractors: '易错拼写：注意不要漏掉 u，正确拼写为 mountain + ous = mountainous。', analysis: '考查名词 mountain 转形容词 mountainous 修饰 ridges。' },
          { qNo: 59, score: 1.5, typeTag: '定语从句关系代词', stem: 'completes a spraying route ___59___ used to take six workers an entire afternoon', answer: 'that / which', evidenceQuote: 'a spraying route that/which used to take six workers an entire afternoon', paraphraseMap: '从句缺主语，先行词为物（a spraying route），故填关系代词 that 或 which。', distractors: '不可填 what：限制性定语从句不以 what 引导。', analysis: '先行词为 route，在从句中作主语，填 that 或 which。' },
          { qNo: 60, score: 1.5, typeTag: '形容词转化与倒装表语', stem: 'Even more ___60___ (impress) is how smart algorithms cut chemical waste', answer: 'impressive', evidenceQuote: 'Even more impressive is how smart algorithms cut chemical waste', paraphraseMap: '表语提前的倒装结构（原句为 How smart algorithms... is even more impressive），修饰物/事用形容词 impressive“令人印象深刻的”。', distractors: '切勿受主语形式迷惑写成 impressed（impressed 表“人感到震撼”）。', analysis: '形容“智慧算法如何减少浪费这件事令人赞叹”，形容事物性质用 impressive。' },
          { qNo: 61, score: 1.5, typeTag: '时态与被动语态 · 主谓一致', stem: 'only where pests ___61___ (spot)', answer: 'are spotted', evidenceQuote: 'check leaf density first and release exact droplets only where pests are spotted', paraphraseMap: '主语 pests 为复数且与动词 spot（发现）构成被动关系，全文陈述客观工作原理用一般现在时，注意 spot 双写 t！', distractors: '常见失分点：漏写双写 t 写成 spoted 或错用单数 is。', analysis: '一般现在时复数被动语态，故填 are spotted。' },
          { qNo: 62, score: 1.5, typeTag: '名词所有格复数', stem: 'while ___62___ (farm) household incomes rose steadily', answer: 'farmers’', evidenceQuote: 'while farmers’ household incomes rose steadily', paraphraseMap: '表“农户家庭收入”，需先将 farm 转为指人名词复数 farmers，再加名词所有格撇号 ’。', distractors: '若仅写 farm 或 farmer 单数缺少泛指所属关系。', analysis: 'farm→farmer（农户）→复数所有格 farmers’ 修饰 household incomes。' },
          { qNo: 63, score: 1.5, typeTag: '固定介词搭配', stem: 'graduating ___63___ agricultural engineering', answer: 'in', evidenceQuote: 'graduating in agricultural engineering', paraphraseMap: 'graduate from + 学校；graduate in + 专业学科（农业工程）。', distractors: '极易误填 from：后接的是专业名称而非大学校名，必须填 in！', analysis: '后接学科专业 agricultural engineering，表示“毕业于某专业”用介词 in。' },
          { qNo: 64, score: 1.5, typeTag: '时间状语从句连词', stem: 'adjusting a battery pack ___64___ dawn broke over the Yangtze River', answer: 'as / when', evidenceQuote: 'adjusting a battery pack as dawn broke', paraphraseMap: '空前后均为主谓结构，“当破晓曙光照耀长江时（一边整理电池一边微笑）”，填时间状语从句连词 as 或 when。', distractors: '不要误填介词 at：后面有动词 broke，属于完整从句。', analysis: '引导时间状语从句表伴随同步时刻，填 as 或 when。' },
          { qNo: 65, score: 1.5, typeTag: '形容词性物主代词', stem: 'do they unlock ___65___ (they) true value', answer: 'their', evidenceQuote: 'do they unlock their true value', paraphraseMap: '空后为名词短语 true value，须将代词主格 they 变为形容词性物主代词 their，指代前文 tools 的价值。', distractors: '注意辨别 their 与 theirs（无名词才用 theirs）。', analysis: '修饰名词短语 true value，填形容词性物主代词 their。' }
        ],
        c2eDrills: [
          {
            directionLabel: '汉译英 · 智慧农业表达 1',
            source: '装备了高清地形传感器的无人机仅需十五分钟就能完成以前六个人工的喷洒任务。',
            reference: 'Drones equipped with high-definition terrain sensors finish in fifteen minutes what used to take six workers an entire afternoon.',
            keyPoints: [
              { label: '过去分词配备', patterns: ['equipped with', 'sensors'] },
              { label: 'what 宾语从句', patterns: ['what used to take'] }
            ]
          },
          {
            directionLabel: '汉译英 · 倒装升华句 2',
            source: '只有当科技真正服务于乡村农户的日常需求时，它才能发挥出长远价值。',
            reference: 'Only when technology truly serves rural farmers’ daily needs can it make a lasting difference.',
            keyPoints: [
              { label: 'Only 部分倒装', patterns: ['only when', 'can it'] },
              { label: '乡村农户需求', patterns: ['rural', 'farmers'] }
            ]
          }
        ]
      },
      // ==================== SET 06 · 08 Applied Writing (career_lifelong_learning) ====================
      {
        q_id: 'qb_en_hb_s06_08',
        sectionKey: 'applied_writing',
        manual_node_id: 'senior_en_c34_i4',
        topicKey: 'career_lifelong_learning',
        title: '致谢校园职业实践导师演讲稿（湖北模拟卷六 应用文写作）',
        stem_text: [
          '假定你是李华，你校本周即将举办“劳动与职业体验工坊”闭幕分享会。请你写一篇英语发言稿，代表全体同学向指导你们完成木工与陶艺实践的校外技师和辅导老师们表达感谢，内容包括：',
          '1. 实践过程中的收获（动手技能与耐心工匠精神）；',
          '2. 表达诚挚谢意与未来期待。',
          '注意：',
          '1. 写作词数应为 80 个左右；',
          '2. 请按如下格式在答题卡的相应位置作答。',
          'Dear respected mentors and teachers,',
          '________________________________________________________________________',
          'Thank you for listening!'
        ].join('\n'),
        sentences: [
          {
            id: 's06_08_1',
            en: 'As our week-long craft and career workshop draws to a close, I feel honored to express heartfelt gratitude on behalf of all participating students.',
            zh: '随着为期一周的手工与职业体验工坊接近尾声，我深感荣幸代表全体参与同学向各位致以最诚挚的谢意。',
            highlightWords: ['gratitude', 'behalf']
          },
          {
            id: 's06_08_2',
            en: 'Under your patient guidance, we learned not only how to shape clay and fit wooden joints cleanly, but also what real craftsmanship demands.',
            zh: '在您耐心的指导下，我们不仅学会了塑形陶土与精准拼接木榫，更领悟到真正的工匠精神需要怎样的坚守。',
            highlightWords: ['craftsmanship', 'guidance']
          },
          {
            id: 's06_08_3',
            en: 'Every time our tools slipped or measurements went wrong, you stood beside us calmly, encouraging us to slow down and refine each detail.',
            zh: '每当我们的工具打滑或尺寸出错时，您总平静地守在身旁，鼓励我们沉下心来打磨每一处细节。',
            highlightWords: ['refine', 'calmly']
          },
          {
            id: 's06_08_4',
            en: 'This hands-on journey has bridged classroom theory with practical competence and taught us to respect the quiet dignity of manual labor.',
            zh: '这段动手实践之旅架起了课堂理论与实际胜任力之间的桥梁，也教会我们尊重劳动朴素而深厚的尊严。',
            highlightWords: ['competence', 'bridge']
          },
          {
            id: 's06_08_5',
            en: 'Armed with these unforgettable lessons, we will consistently strive to hone our skills and embrace lifelong learning ahead.',
            zh: '怀揣这些难忘的收获，今后我们将始终如一地打磨本领，并拥抱终身学习的成长之路。',
            highlightWords: ['consistently', 'hone']
          }
        ],
        vocabNetwork: [
          {
            word: 'gratitude',
            phonetic: '/ˈɡrætɪtjuːd/',
            textbookRef: '人教版必修三 Unit 1 P8',
            polysemyAndPos: 'n. [不可数] 感激之情，谢意（express heartfelt gratitude to sb.）。',
            wordFamily: 'grateful (adj. 感激的) → gratefully (adv.) → gratitude (n.)',
            confusable: { pairs: 'express gratitude to（向……表达谢意） vs. altitude（海拔高度）', mnemonic: 'grat-(感谢/愉快，同 grateful)+itude=感激之情；alt(高)+itude=海拔高度！' },
            synonyms: 'thanks, appreciation',
            antonyms: 'ingratitude, indifference',
            collocations: 'express heartfelt gratitude / owe a debt of gratitude'
          },
          {
            word: 'behalf',
            phonetic: '/bɪˈhɑːf/',
            textbookRef: '人教版选修二 Unit 3 P31',
            polysemyAndPos: 'n. 代表，利益（on behalf of / on one’s behalf）。',
            wordFamily: '固定介词短语，发言稿开头必用语块。',
            confusable: { pairs: 'on behalf of（代表某群体发言） vs. because of（因为）', mnemonic: '开幕/闭幕致辞第一段高频黄金结构：I stand here on behalf of all students。' },
            synonyms: 'representing, speaking for',
            antonyms: 'personally alone',
            collocations: 'on behalf of all students / on my own behalf'
          },
          {
            word: 'guidance',
            phonetic: '/ˈɡaɪdəns/',
            textbookRef: '人教版必修一 Welcome Unit P6',
            polysemyAndPos: 'n. [不可数] 指导，引导（under one’s patient guidance）。',
            wordFamily: 'guide (v./n. 引导/向导) → guidance (n.)',
            confusable: { pairs: 'guidance（指导） vs. audience（观众）', mnemonic: 'guide 去 e 加 -ance=来自老师或导师的指导(guidance)。' },
            synonyms: 'instruction, mentorship, supervision',
            antonyms: 'neglect, misdirection',
            collocations: 'under the guidance of / career guidance'
          },
          {
            word: 'refine',
            phonetic: '/rɪˈfaɪn/',
            textbookRef: '人教版选修一 Unit 3 P28',
            polysemyAndPos: 'v. 精炼，打磨细节，改进（refine each detail / refine one’s writing）。',
            wordFamily: 'refine (v.) → refined (adj. 优雅的；精制的) → refinement (n.)',
            confusable: { pairs: 'refine（打磨改进） vs. define（下定义）', mnemonic: 're-(再一次)+fine(变好变精细)=反复打磨得更好(refine)。' },
            synonyms: 'polish, perfect, sharpen',
            antonyms: 'neglect, coarsen',
            collocations: 'refine details / refine practical skills'
          },
          {
            word: 'hands-on',
            phonetic: '/ˌhændz ˈɒn/',
            textbookRef: '人教版选修二 Unit 2 P16',
            polysemyAndPos: 'adj. 亲自动手实践的，实地操作的（hands-on journey/experience）。',
            wordFamily: '合成形容词，作定语修饰 experience / workshop / learning。',
            confusable: { pairs: 'hands-on（动手实操的） vs. theoretical（纯理论的）', mnemonic: '把手(hands)直接放上去做(on)=“亲自动手实践的”！' },
            synonyms: 'practical, experiential, first-hand',
            antonyms: 'armchair, abstract, purely theoretical',
            collocations: 'hands-on experience / hands-on practice'
          },
          {
            word: 'dignity',
            phonetic: '/ˈdɪɡnəti/',
            textbookRef: '人教版必修三 Unit 2 P19',
            polysemyAndPos: 'n. 尊严，庄重感（respect the dignity of labor）。',
            wordFamily: 'dignify (v. 使有尊严) → dignity (n.)',
            confusable: { pairs: 'dignity（尊严） vs. identity（身份）', mnemonic: '劳动教育写作高分表达：dignity of manual labor（体力劳动的尊严）。' },
            synonyms: 'honor, self-respect, nobility',
            antonyms: 'shame, humiliation',
            collocations: 'human dignity / the dignity of labor'
          },
          {
            word: 'hone',
            phonetic: '/həʊn/',
            textbookRef: '人教版选修四 Unit 5 P55',
            polysemyAndPos: 'v. 磨砺，精进（技艺、能力 hone one’s skills / hone one’s craft）。',
            wordFamily: 'hone (v.)',
            confusable: { pairs: 'hone（磨砺技艺） vs. tone（语气） vs. bone（骨头）', mnemonic: '本义是“在磨刀石上把刀磨锋利”，引申为不断磨练本领！' },
            synonyms: 'sharpen, improve, polish',
            antonyms: 'blunt, neglect',
            collocations: 'hone one’s craft / hone problem-solving skills'
          },
          {
            word: 'armed',
            phonetic: '/ɑːmd/',
            textbookRef: '人教版必修二 Unit 4 P44',
            polysemyAndPos: 'adj./过去分词 武装起来的，配备了（经验/知识的 be armed with）。',
            wordFamily: 'arm (v. 武装；n. 手臂) → armed (adj.)',
            confusable: { pairs: 'Armed with...（怀揣着/装备着……作原因伴随状语）', mnemonic: '应用文升华结尾黄金句首分词结构：Armed with this lesson, we will...' },
            synonyms: 'equipped with, prepared with',
            antonyms: 'unprepared, helpless',
            collocations: 'armed with courage and skills'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_08_syn1',
            sentence: 'Under your patient guidance, we learned not only how to shape clay and fit wooden joints cleanly, but also what real craftsmanship demands.',
            zh: '在您耐心的指导下，我们不仅学会了塑形陶土与精准拼接木榫，更领悟到真正的工匠精神需要怎样的坚守。',
            segments: [
              { text: 'Under your patient guidance,', role: 'modifier', label: '方式/条件介词短语' },
              { text: 'we learned not only how to shape clay and fit wooden joints cleanly,', role: 'trunk', label: '主干：主语+谓语+并列宾语1(疑问词+不定式)' },
              { text: 'but also what real craftsmanship demands.', role: 'modifier', label: '并列宾语2(what引导宾语从句)' }
            ],
            trunkSummary: 'we learned not only A, but also B.',
            modifierSummary: 'not only 连接的“疑问词+不定式(how to do)”与后面 what 引导的名词性从句对称作 learned 的宾语，句式丰富饱满。',
            gaokaoGrammarPoint: '【写作升级点】用 not only how to do..., but also what... 替换简单句 we learned skills and spirit，瞬间拔高句式多样性得分档。',
            miniDrill: {
              prompt: '写作仿写微练：Through the camp, we discovered not only how to cooperate, but also ____ true perseverance means.',
              answer: 'what',
              tip: 'means 缺宾语且指内容，用连接代词 what 引导宾语从句。'
            }
          },
          {
            id: 's06_08_syn2',
            sentence: 'Armed with these unforgettable lessons, we will consistently strive to hone our skills and embrace lifelong learning ahead.',
            zh: '怀揣这些难忘的收获，今后我们将始终如一地打磨本领，并拥抱终身学习的成长之路。',
            segments: [
              { text: 'Armed with these unforgettable lessons,', role: 'modifier', label: '过去分词短语作伴随/条件状语' },
              { text: 'we will consistently strive to hone our skills and embrace lifelong learning ahead.', role: 'trunk', label: '主干：主语+谓语+并列不定式宾语' }
            ],
            trunkSummary: 'we will strive to hone our skills and embrace lifelong learning.',
            modifierSummary: 'be armed with 结构省去主语和 be 动词，保留 Armed with 放句首，使演讲收尾显得铿锵有力、收束自然。',
            gaokaoGrammarPoint: '【演讲结尾黄金模版】Armed with + 感悟名词，we will strive to + 行动决心。',
            miniDrill: {
              prompt: '写作仿写微练：____ (equip) with hands-on skills, students feel far more confident about future careers.',
              answer: 'Equipped',
              tip: '主语 students 与 equip 为被动关系，过去分词作状语填 Equipped。'
            }
          }
        ],
        modelEssay: {
          en: 'Dear respected mentors and teachers,\n\nAs our week-long craft and career workshop draws to a close, I feel truly honored to express our heartfelt gratitude on behalf of all participating students.\n\nUnder your patient guidance, we learned not only how to shape clay and fit wooden joints cleanly, but also what real craftsmanship demands. Every time our tools slipped or measurements went wrong, you stood beside us calmly, encouraging us to slow down and refine each detail. This hands-on journey has bridged classroom theory with practical competence and taught us to respect the quiet dignity of manual labor.\n\nArmed with these unforgettable lessons, we will consistently strive to hone our skills and embrace lifelong learning ahead. Wishing you good health and endless joy!\n\nThank you for listening!',
          zh: '尊敬的各位导师和老师：\n\n随着为期一周的手工与职业体验工坊接近尾声，我深感荣幸能代表全体参与同学向大家致以最诚挚的谢意。\n\n在您耐心的指导下，我们不仅学会了塑形陶土与精准拼接木榫，更领悟到真正的工匠精神需要怎样的坚守。每当我们的工具打滑或尺寸出错时，您总平静地守在身旁，鼓励我们沉下心来打磨每一处细节。这段动手实践之旅架起了课堂理论与实际胜任力之间的桥梁，也教会我们尊重劳动朴素而深厚的尊严。\n\n怀揣这些难忘的收获，今后我们将始终如一地打磨本领，拥抱终身学习的成长之路。祝愿各位身体健康、诸事顺遂！\n\n谢谢大家的聆听！'
        },
        templateFramework: [
          { stage: '第一段 · 闭幕背景 + 代表全体诚挚致谢（约25词）', formula: 'As our week-long ... workshop draws to a close, I feel honored to express heartfelt gratitude on behalf of ...', tip: '演讲稿切忌直白只写 Thank you，用 draws to a close + on behalf of 点出场合身份。' },
          { stage: '第二段 · 技能+精神双维度收获 + 老师指导细节（约45词）', formula: 'Under your patient guidance, we learned not only how to ..., but also what ... demands.', tip: '务必紧扣题干中的木工/陶艺与耐心工匠精神，做到虚实结合、有细节画面感。' },
          { stage: '第三段 · 分词结构承前承诺 + 礼貌祝福结尾（约25词）', formula: 'Armed with these unforgettable lessons, we will strive to hone our skills and embrace ...', tip: '结尾加上简短真挚的祝福语，契合发言致辞的口语交际得体性。' }
        ],
        writingAnalysis: {
          promptBreakdown: '本篇为劳动教育与职业体验主题的闭幕英文发言稿，身份为学生代表李华，面向校外技师（mentors）与校内授课老师（teachers）。必须完成两大内容板块：1) 实践收获（既要有动手实操技能细节，也要升华到工匠精神）；2) 诚挚感谢与未来行动表态。词数控制 80–110 词为佳，语言兼具尊重诚恳与口语演讲韵律。',
          modelEssay: '使用 draws to a close 交代时间背景，采用 not only how to... but also what... 并列结构呈现“技与道”双重收获，借 bridge theory with hands-on practice 融入话题高分句块，结尾以过去分词短语 Armed with 收束升华，完美达标一类文（13~15分）标准。'
        },
        c2eDrills: [
          {
            directionLabel: '汉译英 · 致谢演讲套句 1',
            source: '在老师耐心的指导下，我们不仅掌握了实用技能，更体会到了工匠精神的可贵。',
            reference: 'Under the patient guidance of our teachers, we not only mastered practical skills but also appreciated the value of craftsmanship.',
            keyPoints: [
              { label: '耐心指导下', patterns: ['guidance', 'teachers'] },
              { label: '工匠精神', patterns: ['craftsmanship', 'skills'] }
            ]
          },
          {
            directionLabel: '汉译英 · 理论联系实践 2',
            source: '这次体验帮我们把课堂理论和动手实践结合起来，令每位同学受益匪浅。',
            reference: 'This experience helped us bridge theory with hands-on practice, which benefited every participating student.',
            keyPoints: [
              { label: '连接理论与实践', patterns: ['bridge theory', 'hands-on'] },
              { label: '定语从句受益', patterns: ['which benefited'] }
            ]
          }
        ]
      },
      // ==================== SET 06 · 09 Continuation Writing (wildlife_biodiversity) ====================
      {
        q_id: 'qb_en_hb_s06_09',
        sectionKey: 'continuation_writing',
        topicKey: 'wildlife_biodiversity',
        title: '暴风雨后救助幼年猫头鹰并趁暮色放归山林（湖北模拟卷六 读后续写）',
        stem_text: [
          '阅读下面材料，根据其内容和所给段落开头语续写两段，使之构成一篇完整的短文。',
          'A sudden July thunderstorm pounded against our farmhouse roof just before supper, snapping dry pine branches across the backyard fence. When the wind finally died down and golden clouds parted over the ridge, my younger sister Mia stepped onto the wet porch and spotted a small bundle of gray feathers huddled motionless beneath the soaked lilac bush.',
          'Carefully scooping it up inside an old wool scarf, we realized it was a fledgling owl with one wing trailing awkwardly against its chest. Its round amber eyes blinked up at us in frightened confusion rather than aggression. Grandpa, who had volunteered at the county wildlife station years ago, gently examined the bird under our kitchen lamp. “No bones are broken,” he whispered with relief, “only a bruised shoulder and waterlogged feathers. Keep it warm, quiet, and away from bright noise tonight.”',
          'We lined a cardboard box with soft towels and set it near the pantry corner. Instead of crowding around to take photos, Mia and I spoke in soft voices and placed a shallow dish of water beside a tiny strip of lean meat supplied by Grandpa. Every two hours, I peeked through the air holes. At midnight, the little owl finally shook its dried feathers and let out a soft, steady click—a hopeful sign that its strength was returning.',
          'By late afternoon the next day, the young bird was hopping energetically inside the box, testing both wings against the cardboard sides with crisp flapping sounds. Grandpa checked its shoulder again and smiled toward the pine ridge where mature owls called at dusk. “Wait until twilight,” he advised, handing me the box as shadows lengthened across the clover field. “And remember—wild creatures heal best when we know how to let them go.”',
          '注意：',
          '1. 续写词数应为 150 个左右；',
          '2. 请按如下格式在答题卡的相应位置作答。',
          'Paragraph 1:',
          'As the ridge faded into a soft violet dusk, Mia and I carried the box to the edge of the pine woods.',
          'Paragraph 2:',
          'Just as we turned back toward the warm kitchen lights, a familiar soft call echoed from the highest branch.'
        ].join('\n'),
        sentences: [
          {
            id: 's06_09_1',
            en: 'When the wind finally died down and golden clouds parted over the ridge, my younger sister Mia stepped onto the wet porch and spotted a small bundle of gray feathers huddled motionless beneath the soaked lilac bush.',
            zh: '当狂风终于平息、金色云层在山脊上空散开时，妹妹米娅走上湿漉漉的门廊，发现一团灰色羽毛正一动不动地蜷缩在湿透的紫丁香灌木下。',
            highlightWords: ['huddle', 'motionless']
          },
          {
            id: 's06_09_2',
            en: 'Instead of crowding around to take photos, Mia and I spoke in soft voices and placed a shallow dish of water beside a tiny strip of lean meat.',
            zh: '我和米娅没有凑成一团围着拍照，而是放轻嗓音说话，并在爷爷备好的一小条瘦肉旁放了一浅碟清水。',
            highlightWords: ['shallow', 'instead of']
          },
          {
            id: 's06_09_3',
            en: 'Wild creatures heal best when we know how to let them go.',
            zh: '野生生灵最好的痊愈，在于人类懂得适时放手让它们回归天际。',
            highlightWords: ['creature', 'heal']
          },
          {
            id: 's06_09_4',
            en: 'Kneeling quietly on the damp moss, I unfastened the cardboard flaps and tilted the box toward the open sky.',
            zh: '我轻手轻脚地跪在湿润的青苔上，解开纸箱盖板，把箱口朝开阔的暮空缓缓倾斜。',
            highlightWords: ['kneel', 'tilt']
          },
          {
            id: 's06_09_5',
            en: 'For a breathless moment, the young owl perched on the rim, spread both balanced wings, and lifted silently into the darkening canopy.',
            zh: '屏息凝神的那一刻，小猫头鹰站在箱沿停顿片刻，舒展双翼保持平衡，随后悄然振翅掠入渐渐变深的林梢天幕。',
            highlightWords: ['perch', 'canopy']
          }
        ],
        vocabNetwork: [
          {
            word: 'huddle',
            phonetic: '/ˈhʌdl/',
            textbookRef: '人教版选修二 Unit 4 P39',
            polysemyAndPos: 'v. 蜷缩成一团，挤在一起（huddled motionless）。n. 挤成一堆的人或物。',
            wordFamily: 'huddle (v./n.)',
            confusable: { pairs: 'huddle（蜷缩拥挤） vs. puddle（小水坑）', mnemonic: 'h-像低头缩成一团(huddle)；p-像雨后地面的小水洼(puddle)——大雨后两种场景常同时出现！' },
            synonyms: 'curl up, crouch, nestle',
            antonyms: 'stretch out, spread',
            collocations: 'huddle beneath the bush / huddle together for warmth'
          },
          {
            word: 'motionless',
            phonetic: '/ˈməʊʃnləs/',
            textbookRef: '人教版必修二 Unit 2 P16',
            polysemyAndPos: 'adj. 一动不动的，静止的（huddled motionless）。',
            wordFamily: 'motion (n. 动作) + -less (无) → motionless (adj.)',
            confusable: { pairs: 'motionless（静止不动的） vs. emotionless（毫无情感的）', mnemonic: 'motion 动作；加了 e- 是 emotion 情感。' },
            synonyms: 'still, frozen, unmoving',
            antonyms: 'restless, active, energetic',
            collocations: 'stand motionless / lie motionless'
          },
          {
            word: 'dusk',
            phonetic: '/dʌsk/',
            textbookRef: '人教版必修二 Unit 2 P18',
            polysemyAndPos: 'n. 黄昏，暮色（at dusk；a soft violet dusk）。',
            wordFamily: 'dusk (n.) → dusky (adj. 昏暗的)',
            confusable: { pairs: 'dusk（黄昏傍晚） vs. dawn（黎明破晓） vs. dust（灰尘）', mnemonic: '读后续写时间轴黄金词组：from dawn to dusk（从清晨到日暮）。' },
            synonyms: 'twilight, sunset, evening',
            antonyms: 'dawn, daybreak, sunrise',
            collocations: 'at dusk / fade into dusk'
          },
          {
            word: 'perch',
            phonetic: '/pɜːtʃ/',
            textbookRef: '人教版必修二 Unit 2 P20',
            polysemyAndPos: 'v. （鸟）栖息，停驻在边缘（perched on the rim）；处于高处。n. 栖木，高处。',
            wordFamily: 'perch (v./n.)',
            confusable: { pairs: 'perch（鸟停驻栖息） vs. search（搜寻）', mnemonic: '鸟类描写专属高频词：The owl perched on a low branch（栖息在低枝上）。' },
            synonyms: 'rest, settle, alight',
            antonyms: 'take off, dive',
            collocations: 'perch on the rim / perch atop a pine'
          },
          {
            word: 'canopy',
            phonetic: '/ˈkænəpi/',
            textbookRef: '人教版选修三 Unit 3 P32',
            polysemyAndPos: 'n. 树冠层，天幕，华盖（darkening canopy 暮色下的森林树冠层）。',
            wordFamily: 'canopy (n.)',
            confusable: { pairs: 'canopy（森林树冠层/天蓬） vs. balcony（阳台）', mnemonic: '生态与自然描写升华词汇：disappear into the green forest canopy。' },
            synonyms: 'treetops, leafy roof, shelter',
            antonyms: 'forest floor',
            collocations: 'forest canopy / under the canopy of stars'
          },
          {
            word: 'tilt',
            phonetic: '/tɪlt/',
            textbookRef: '人教版选修一 Unit 4 P39',
            polysemyAndPos: 'v. 使倾斜，翘起（tilt the box / tilt one’s head 歪头倾听）；n. 倾斜。',
            wordFamily: 'tilt (v./n.)',
            confusable: { pairs: 'tilt（倾斜；动物歪头） vs. silt（泥沙淤积）', mnemonic: '小动物听到呼唤常 tilt its head（可爱地歪起小脑袋）。' },
            synonyms: 'lean, tip, incline',
            antonyms: 'level, straighten',
            collocations: 'tilt the box / tilt one’s head curiously'
          },
          {
            word: 'relieved',
            phonetic: '/rɪˈliːvd/',
            textbookRef: '人教版必修三 Unit 2 P20',
            polysemyAndPos: 'adj. 如释重负的，宽慰的（feel deeply relieved）。',
            wordFamily: 'relieve (v. 缓解) → relief (n. 宽慰 with relief) → relieved (adj.)',
            confusable: { pairs: 'relieved（宽慰的） vs. believed（相信）', mnemonic: '续写放归成功后高频情绪句：Mia let out a relieved sigh。' },
            synonyms: 'reassured, eased, comforted',
            antonyms: 'anxious, alarmed, worried',
            collocations: 'let out a relieved sigh / feel relieved to see...'
          },
          {
            word: 'harmony',
            phonetic: '/ˈhɑːməni/',
            textbookRef: '人教版必修二 Unit 2 P22',
            polysemyAndPos: 'n. 和谐，融洽（live in harmony with nature 与自然和谐共生）。',
            wordFamily: 'harmony (n.) → harmonious (adj.) → harmoniously (adv.)',
            confusable: { pairs: 'in harmony with（与……和谐共存） vs. in memory of（为纪念……）', mnemonic: '野生动物保护题材压轴升华必备词组：coexist in harmony with wildlife！' },
            synonyms: 'peace, coexistence, balance',
            antonyms: 'conflict, tension, discord',
            collocations: 'live in harmony with / restore natural harmony'
          }
        ],
        syntaxDissections: [
          {
            id: 's06_09_syn1',
            sentence: 'Kneeling quietly on the damp moss, I unfastened the cardboard flaps and tilted the box toward the open sky.',
            zh: '我轻手轻脚地跪在湿润的青苔上，解开纸箱盖板，把箱口朝开阔的暮空缓缓倾斜。',
            segments: [
              { text: 'Kneeling quietly on the damp moss,', role: 'modifier', label: '现在分词短语作姿态状语' },
              { text: 'I unfastened the cardboard flaps and tilted the box', role: 'trunk', label: '主干：主语+并列动作谓语(unfastened... and tilted...)' },
              { text: 'toward the open sky.', role: 'modifier', label: '方向介词短语' }
            ],
            trunkSummary: 'I unfastened the cardboard flaps and tilted the box.',
            modifierSummary: '开头 Kneeling quietly 精准刻画不惊吓幼鸟的蹲伏轻手动作，随后双动词短语紧凑连贯，画面极强。',
            gaokaoGrammarPoint: '【读后续写动作链公式】Doing..., Sb did A and did B toward...（一个分词伴随动作+两个精准连续动词）。',
            miniDrill: {
              prompt: '续写微练：____ (hold) her breath, Mia stepped aside and watched the young bird stretch its wings.',
              answer: 'Holding',
              tip: '主语 Mia 与 hold her breath 构成主动伴随关系，故用现在分词 Holding。'
            }
          },
          {
            id: 's06_09_syn2',
            sentence: 'For a breathless moment, the young owl perched on the rim, spread both balanced wings, and lifted silently into the darkening canopy.',
            zh: '屏息凝神的那一刻，小猫头鹰站在箱沿停顿片刻，舒展双翼保持平衡，随后悄然振翅掠入渐渐变深的林梢天幕。',
            segments: [
              { text: 'For a breathless moment,', role: 'modifier', label: '时间氛围短语' },
              { text: 'the young owl perched on the rim, spread both balanced wings, and lifted silently', role: 'trunk', label: '主干：三连动词短语(A, B, and C)' },
              { text: 'into the darkening canopy.', role: 'modifier', label: '去向地点状语' }
            ],
            trunkSummary: 'The young owl perched, spread its wings, and lifted into the canopy.',
            modifierSummary: '“停站→展翅→静静升空”三步动词链丝滑流畅，暗合猫头鹰无声飞行的生物习性，结尾画面感拉满。',
            gaokaoGrammarPoint: '【语法与写作联动】spread 过去式仍为 spread；三动作并列时只在最后两项间使用连词 and。',
            miniDrill: {
              prompt: '续写微练：Hearing the adult owls, the fledgling shook its feathers, flapped twice, and ____ (rise) toward the treetops.',
              answer: 'rose',
              tip: 'rise-rose-risen，与 shook/flapped 保持一般过去时一致。'
            }
          }
        ],
        modelEssay: {
          en: 'Paragraph 1:\nAs the ridge faded into a soft violet dusk, Mia and I carried the box to the edge of the pine woods. The air smelled fresh of wet needles and cooling earth. Kneeling quietly on the damp moss, I unfastened the cardboard flaps and tilted the box toward the open sky, while Mia stepped back to give the bird ample room. For a breathless moment, the young owl perched on the rim, blinking once as if taking in the wide green world. Then, spreading both balanced wings without a trace of injury, it lifted silently into the darkening canopy. Mia squeezed my hand, her eyes shining with both pride and reluctant relief as the gray shape merged with the shadows above.\n\nParagraph 2:\nJust as we turned back toward the warm kitchen lights, a familiar soft call echoed from the highest branch. Stopping beneath the lilac hedge, we looked up against the pale crescent moon. Beside a larger adult silhouette, the little owl tilted its head and clicked softly twice, just as it had at midnight inside our pantry. Instead of keeping wildness in a cage, our quiet care had returned a creature to where it truly belonged. Walking home beside Grandpa, who waited proudly on the porch, we finally understood that living in harmony with nature sometimes begins with simply opening a box and letting go.',
          zh: '第一段：\n当山脊渐渐隐入柔和的紫罗兰色暮霭中，我和米娅捧着纸箱来到松林边缘。空气里弥漫着湿松针和微凉泥土的清新气息。我轻手轻脚地跪在湿润的青苔上，解开纸箱盖板，把箱口朝开阔的暮空缓缓倾斜，米娅则向后退开几步给小鸟留出充足空间。屏息凝神的那一刻，小猫头鹰站在箱沿，眨了眨眼，仿佛正将这片开阔绿意收入眼底。紧接着，它舒展毫无伤痕、平稳有力的双翼，悄然掠入越来越深的林梢天幕。看着灰影融入头顶夜色，米娅捏了捏我的手，眼中闪烁着自豪又带点依依不舍的宽慰。\n\n第二段：\n就在我们转身朝温暖的厨房灯光走去时，最高处的枝桠间传来一声熟悉而轻柔的鸣叫。我们在紫丁香树篱下停步，迎着弯弯新月仰望树梢。只见一个更大的成年猫头鹰剪影身旁，那只幼鸟轻轻歪着脑袋发出了两声低鸣，正如午夜在我们食品储藏室里发出的声响。我们没有把野性关进笼中，而是用安静的守护把生灵送回它真正所属的天地。走回门廊旁满眼欣慰迎候我们的爷爷身边时，我们终于明白，与自然和谐共生，有时就始于轻轻打开一只纸箱，懂得放手。'
        },
        templateFramework: [
          { stage: '第一段 · 暮色环境+蹲身开箱+三连放飞动作（75词左右）', formula: 'Kneeling quietly on..., I unfastened... and tilted...; perched, spread both wings, and lifted silently into...', tip: '严格照应原文首句“紫暮松林”，忌突然跳跃到第二天早晨，并用三连动词完成放归高潮。' },
          { stage: '第二段 · 熟悉呼唤+亲鸟团聚+爷爷教诲点题升华（80词左右）', formula: 'Stopping beneath..., we looked up...; living in harmony with nature begins with simply letting go.', tip: '务必回扣第二段首句“familiar soft call”与前文爷爷叮嘱“heal best when we know how to let them go”，实现闭环升华。' }
        ],
        writingAnalysis: {
          promptBreakdown: '典型“人与自然 · 动物救助放归”读后续写，核心矛盾非惊险搏斗，而是“安静救助—适时放手”的温度细节。第1段写暮林松涛、轻手开箱、幼鸟确认安全后展翅入林与姐妹俩的欣慰不舍；第2段呼应 familiar soft call，安排幼鸟与树顶亲鸟会合后低鸣致意，最后回到爷爷等待的温暖门廊，完美呼应前文“let them go”主旨。',
          modelEssay: '范文运用 Kneeling quietly 分词动作链、her eyes shining 独立主格神态描写及“三连动词放飞+月下亲鸟剪影回望”镜头设计，兼顾视觉听觉细节与升华收尾。',
          continuationLogic: {
            para1Lead: '照应 dusk 与 pine woods 氛围，描写轻放箱体、退步留白、幼鸟停留试翼后无声起飞的全过程。',
            para2Lead: '照应 familiar soft call，安排高枝剪影呼应与夜间“click”声重现，完成感情递进与尊重自然规律的主题收束。',
            plotArc: '紫暮松林静候 → 开箱蓄力展翅飞入树冠 → 回头闻声仰望 → 亲鸟旁幼鸟轻鸣告别 → 领悟“放手即守护”',
            actionEmotionTemplates: [
              'Kneeling quietly on the damp moss, Sb unfastened ... and tilted ...（轻柔动作链）',
              'For a breathless moment, the fledgling perched on the rim, spread ..., and lifted silently into ...（放飞高潮三连动词）',
              'Sb squeezed my hand, her eyes shining with both pride and reluctant relief.（细腻复合情绪独立主格）'
            ]
          }
        },
        c2eDrills: [
          {
            directionLabel: '汉译英 · 动物救助动作链 1',
            source: '小猫头鹰在箱沿站定片刻，随后舒展双翼悄然飞入暮色森林。',
            reference: 'The little owl perched briefly on the box rim, spread its wings, and flew silently into the twilight woods.',
            keyPoints: [
              { label: '停驻三连动', patterns: ['perched', 'spread', 'woods'] }
            ]
          },
          {
            directionLabel: '汉译英 · 主题点睛句 2',
            source: '这次救助让我们明白，与自然和谐共生有时意味着适时放手。',
            reference: 'This rescue taught us that living in harmony with nature sometimes means knowing how to let go.',
            keyPoints: [
              { label: '与自然和谐共生', patterns: ['harmony with nature', 'let go'] }
            ]
          }
        ]
      }
    ]
  }
];
