// 构建并导入高考政治旗舰样本真题（严格仅导入 1 套完整真题：2025年高考湖北卷·思想政治 共20题）
// 100% 通过 inspectSeniorPoliticsEnrichmentQuality 四维旗舰防偷懒质量门禁校验后写入 D1
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { FULL_MANUAL_CATALOG, findManualNodeById } from '../manual-catalog.mjs';
import {
  normalizePoliticsStudyPayload,
  inspectSeniorPoliticsEnrichmentQuality,
  computePoliticsStudyCharCount,
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';

const RAW_JSON_PATH = 'C:\\Users\\Administrator\\Desktop\\GPT精切题库\\已入库\\2025年高考湖北卷_政治.json';
const OUT_JSON_PATH = path.resolve('output/exam-json/senior_politics_sample1_2025_hubei.json');
const SOURCE_FILE_NAME = '2025年湖北省普通高中学业水平选择性考试思想政治';
const PAPER_YEAR = '2025';
const PAPER_REGION = '湖北卷';
const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';

// 第15题三代年画演进对比高清矢量 SVG（依据原卷图示说明绘制，绝不使用 base64 位图）
const Q15_NIANHUA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 210" width="100%" height="auto" role="img" aria-label="传统年画、二十世纪六十年代年画与2025年年画演变对比示意图">
  <rect x="0" y="0" width="660" height="210" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
  <!-- 框1：传统年画 -->
  <rect x="18" y="16" width="196" height="148" rx="8" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/>
  <rect x="30" y="26" width="172" height="128" rx="4" fill="#FEF3C7" stroke="#B45309" stroke-dasharray="4 3"/>
  <circle cx="116" cy="64" r="18" fill="#B91C1C" stroke="#7F1D1D" stroke-width="1.5"/>
  <path d="M98,60 L134,60 L128,44 L104,44 Z" fill="#F59E0B" stroke="#78350F" stroke-width="1.5"/>
  <path d="M88,142 C92,102 140,102 144,142 Z" fill="#1E3A8A" stroke="#78350F" stroke-width="1.5"/>
  <line x1="76" y1="54" x2="76" y2="146" stroke="#78350F" stroke-width="3"/>
  <polygon points="76,40 70,56 82,56" fill="#94A3B8"/>
  <text x="116" y="188" text-anchor="middle" font-size="13" font-weight="700" fill="#1B365D">传统年画（古代门神）</text>
  <!-- 框2：二十世纪六十年代年画 -->
  <rect x="232" y="16" width="196" height="148" rx="8" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
  <rect x="244" y="34" width="172" height="62" rx="4" fill="#D1FAE5" stroke="#047857"/>
  <rect x="256" y="44" width="38" height="26" rx="2" fill="#FFFFFF" stroke="#10B981"/>
  <rect x="306" y="44" width="38" height="26" rx="2" fill="#FFFFFF" stroke="#10B981"/>
  <rect x="356" y="44" width="44" height="26" rx="2" fill="#FFFFFF" stroke="#10B981"/>
  <circle cx="282" cy="116" r="10" fill="#2563EB"/>
  <path d="M270,148 L294,148 L290,127 L274,127 Z" fill="#1D4ED8"/>
  <circle cx="332" cy="118" r="10" fill="#DC2626"/>
  <path d="M320,148 L344,148 L340,129 L324,129 Z" fill="#B91C1C"/>
  <circle cx="378" cy="118" r="9" fill="#0D9488"/>
  <path d="M367,148 L389,148 L386,129 L370,129 Z" fill="#0F766E"/>
  <text x="330" y="188" text-anchor="middle" font-size="13" font-weight="700" fill="#1B365D">二十世纪六十年代年画（车站互助）</text>
  <!-- 框3：2025年年画 -->
  <rect x="446" y="16" width="196" height="148" rx="8" fill="#FEF2F2" stroke="#DC2626" stroke-width="2"/>
  <circle cx="544" cy="86" r="34" fill="#EF4444" stroke="#991B1B" stroke-width="2"/>
  <circle cx="532" cy="78" r="5" fill="#111827"/>
  <circle cx="556" cy="78" r="5" fill="#111827"/>
  <path d="M524,62 Q544,44 564,62" fill="none" stroke="#FBBF24" stroke-width="5" stroke-linecap="round"/>
  <circle cx="482" cy="60" r="13" fill="#F97316" stroke="#9A3412" stroke-width="1.5"/>
  <rect x="479" y="42" width="6" height="6" fill="#16A34A"/>
  <path d="M590,118 Q606,104 622,118 L616,130 L596,130 Z" fill="#FACC15" stroke="#B45309" stroke-width="1.5"/>
  <text x="544" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#991B1B">2025 福气国潮</text>
  <text x="544" y="188" text-anchor="middle" font-size="13" font-weight="700" fill="#1B365D">2025年年画（国潮萌狮贺岁）</text>
</svg>`;

function splitMcqStemAndOptions(rawStem = '') {
  const s = String(rawStem || '').replace(/\r\n/g, '\n').trim();
  const m = s.match(/\n\s*A\.\s+[\s\S]+$/);
  if (!m) return { cleanStem: s, options: [] };
  const cleanStem = s.slice(0, m.index).trim();
  const optBlock = s.slice(m.index).trim();
  const options = optBlock
    .split(/\n(?=[A-D]\.\s+)/)
    .map(x => x.trim())
    .filter(Boolean);
  return { cleanStem, options };
}

function buildSummaryAnalysis(study) {
  const pb = study.problemBreaking || {};
  const tt = study.textbookTrace || {};
  const dd = study.deepDerivation || {};
  const parts = [
    `【设问与材料破题】${pb.module}｜${pb.questionCategory}｜核心行为主体：${pb.coreSubject}；${pb.materialClues}`,
    `【统编版教材精准溯源】${tt.book} · ${tt.unit} · ${tt.lesson} · ${tt.frame}（${tt.approxPage}）：${tt.corePrinciples}`
  ];
  if (Array.isArray(dd.optionAnalysis) && dd.optionAnalysis.length) {
    parts.push('【逐肢/逐项推导】\n' + dd.optionAnalysis.map(o => `${o.label}${o.trapType ? ` [${o.trapType}]` : ''}：${o.analysis}`).join('\n'));
  }
  if (Array.isArray(dd.scoringPoints) && dd.scoringPoints.length) {
    parts.push('【高考阅卷双维采分】\n' + dd.scoringPoints.map(s => `${s.pointTitle}：原理[${s.principle}] ＋ 材料[${s.materialAnalysis}]`).join('\n'));
  }
  if (dd.templateAndHotspot) {
    parts.push(`【答题思路模板与时政热点升华】${dd.templateAndHotspot}`);
  }
  if (Array.isArray(study.confusableAndRelated) && study.confusableAndRelated.length) {
    parts.push('【易混易错与关联考点】\n' + study.confusableAndRelated.map(c => `${c.title}：${c.distinction}`).join('\n'));
  }
  if (Array.isArray(study.recitationSummary) && study.recitationSummary.length) {
    parts.push('【相关需背诵知识总结】\n' + study.recitationSummary.map(r => `${r.title}：${r.content}`).join('\n'));
  }
  return parts.join('\n\n');
}

// 2025年高考湖北卷·思想政治 20道真题逐题旗舰四维解析与统编七册教材精准节点映射
const CURATED_HUBEI_2025 = {
  1: {
    manualNodeId: 'senior_politics_c4_i1', // 必修1《中国特色社会主义》中国特色社会主义进入新时代
    politicsStudy: {
      problemBreaking: {
        module: '必修1《中国特色社会主义》× 必修2《经济与社会》',
        questionCategory: '成就认识/体现类组合选择题',
        coreSubject: '党和国家（社会保障治理主体）、广大人民群众',
        materialClues: '抓住时间点“2024年末”与数据“10.12亿人、13.3亿人”及关键定语“建成世界上最大规模的社会保障体系”，从民生共享、百年目标支撑与我国基本国情定位作逻辑判断。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修1《中国特色社会主义》＆必修2《经济与社会》',
        unit: '第四课 只有坚持和发展中国特色社会主义才能实现中华民族伟大复兴（整合必修2第四课）',
        lesson: '第一框 中国特色社会主义进入新时代 ＆ 第四课第二框 我国的社会保障',
        frame: '我国社会主要矛盾变化与“两个基本国情没有变” / 社会保障的作用',
        approxPage: '统编版必修1第44-50页；必修2第49-53页',
        corePrinciples: '我国仍处于并将长期处于社会主义初级阶段的基本国情没有变，我国是世界最大发展中国家的国际地位没有变；社会保障通过国民收入再分配调节利益关系，保障改善民生、维护社会公平。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '基本养老、基本医疗覆盖超10亿人，表明改革发展成果正通过再分配机制惠及广大人民群众，直接体现了共享发展与共同富裕要求，①与材料形成逻辑闭环。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '我国第一个百年奋斗目标是在2021年全面建成小康社会，世界最大规模的社会保障体系织密了民生兜底安全网，为如期全面小康、脱贫攻坚提供了关键条件，②准确。' },
          { label: '题肢③', status: 'wrong', trapType: '行为/领域张冠李戴（脱离材料主旨）', analysis: '“党的建设新的伟大工程”聚焦党的政治、思想、组织、作风建设，而材料论述的是国家社会保障民生工程建设，二者属于不同治理领域，强加因果属于主体与领域错配。' },
          { label: '题肢④', status: 'wrong', trapType: '知识性/表述性错误（核心国情混淆）', analysis: '进入新时代，我国社会“主要矛盾”发生了变化，但我国仍处于并将长期处于社会主义初级阶段的“历史阶段（基本国情）”没有发生根本变化，④踩中教材高频反义陷阱。' },
          { label: '选项结论 A', status: 'summary', trapType: '选①②', analysis: '排除存在领域错配的③和违背基本国情论断的④，仅①②符合题意且表述严密，故唯一正确选项为 A。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【高频防错口诀】遇到“新时代变与不变”，牢记“主要矛盾已变，初级阶段基本国情与发展中国家地位没变”；看到“党的建设伟大工程”，须材料直接出现党建、自我革命、从严治党关键词才入选。'
      },
      confusableAndRelated: [
        { title: '社会主要矛盾的变化 vs 所处历史阶段（基本国情）', distinction: '社会主要矛盾已转化为人民日益增长的美好生活需要和不平衡不充分的发展之间的矛盾，但我国仍处于社会主义初级阶段的历史阶段没有变。' },
        { title: '第一个百年奋斗目标 vs 第二个百年奋斗目标', distinction: '第一个百年（建党百年）是全面建成小康社会；第二个百年（新中国成立百年）是全面建成社会主义现代化强国，时序不可混淆。' }
      ]
    }
  },
  2: {
    manualNodeId: 'senior_politics_c6_i3', // 必修2 推动高质量发展
    politicsStudy: {
      problemBreaking: {
        module: '必修2《经济与社会》',
        questionCategory: '原因/意图与背景推断类组合选择题',
        coreSubject: '中共中央、国务院（执政党与最高行政机关）',
        materialClues: '第一层材料给出粮食产量、农业科技进步率(>63%)、机械化率(>75%)；第二层给出行动“2025年4月中共中央、国务院印发《加快建设农业强国规划（2024—2035）》”，构成“厚实基础 → 顶层规划目标”逻辑链。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修2《经济与社会》',
        unit: '第二单元 经济发展与社会进步',
        lesson: '第三课 我国的经济发展',
        frame: '第二框 推动高质量发展（全面推进乡村振兴、加快建设农业强国）',
        approxPage: '统编版必修2第39-42页',
        corePrinciples: '全面建设社会主义现代化国家，最艰巨最繁重的任务仍然在农村；必须坚持农业农村优先发展，加快建设农业强国，把中国人的饭碗牢牢端在自己手中；工业/实体经济与国民经济主导产业定位需严格区分。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '题干明确“为实现农业强国目标，印发《加快建设农业强国规划（2024—2035）》”，农业强国是社会主义现代化强国的根基，以农业强推动国家强符合规划宗旨，①正确。' },
          { label: '题肢②', status: 'wrong', trapType: '时态混淆（未然当已然）＆脱离材料', analysis: '规划在2025年4月刚刚印发实施（面向2024—2035），不能推导出已经“推动了我国产业结构优化升级”的既成事实，且材料未涉及三次产业结构比例调整，②错误。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '材料列举“粮食产量连续多年稳居世界第一”“科技进步率超63%、机械化率超75%”，用硬核事实证明我国已经具备加快建设农业强国的物质和技术基础，③与材料严格对应。' },
          { label: '题肢④', status: 'wrong', trapType: '知识性错误（基础地位 vs 主导产业）', analysis: '农业在国民经济中处于“基础性地位”，而非“主导产业”；国有经济控制国民经济命脉、工业（制造业/高技术产业等）发挥主导与支柱作用，④混淆“基础”与“主导”。' },
          { label: '选项结论 B', status: 'summary', trapType: '选①③', analysis: '①紧扣规划目标、③紧扣数据支撑，②属未然当已然、④属基础主导概念错误，故本题选 B。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【时态与地位双查法】看到刚印发的“2024—2035规划”，马上警惕“推动了/实现了”已然词；看到“农业……主导”，瞬间识破教材基本定位错误（农业是基础）。'
      },
      confusableAndRelated: [
        { title: '国民经济的“基础” vs “主导”', distinction: '农业是国民经济的基础（粮食安全是压舱石）；国有经济对经济发展起主导作用，制造业/实体经济是立国之本、强国之基。' },
        { title: '“规划印发（手段/目标）” vs “已经取得的结果”', distinction: '政策规划刚刚出台只代表政策导向与预期目的（“旨在/有助于……”），不能未经实践就断言“已经优化/彻底改变”。' }
      ]
    }
  },
  3: {
    manualNodeId: 'senior_politics_c6_i1', // 必修2 坚持以人民为中心的发展思想
    politicsStudy: {
      problemBreaking: {
        module: '必修2《经济与社会》',
        questionCategory: '政策意义与价值导向分析题',
        coreSubject: '国家（政府财政预算安排、中央与地方公共财政）',
        materialClues: '对比“投资于物（基础设施）”与2025年政府工作报告强调的“投资于人”（加大教育、就业、卫生健康财政投入），考查财政支出转向的民生导向与内需激励逻辑。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修2《经济与社会》',
        unit: '第二单元 经济发展与社会进步',
        lesson: '第三课 我国的经济发展 ＆ 第二课 更好发挥政府作用',
        frame: '第一框 坚持新发展理念（以人民为中心的发展思想）＆ 财政政策与扩大内需',
        approxPage: '统编版必修2第24-25页、第32-34页',
        corePrinciples: '以人民为中心的发展思想强调发展为了人民、发展依靠人民、发展成果由人民共享；财政民生支出优化结构能够稳就业、减负担、提消费，形成经济发展与民生改善良性循环。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '财政加大教育、就业、医疗健康投入，既直接增加居民可支配收入、减轻后顾之忧，又能提升劳动者人力资本，从而解除“不敢消费”顾虑、有效释放消费潜能，①闭环成立。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '资金资源紧盯“人”这一关键点、向民生保障与人力发展倾斜，把增进人民福祉作为发展的根本目的，鲜明彰显了以人民为中心的发展思想，②入选。' },
          { label: '题肢③', status: 'wrong', trapType: '逻辑颠倒（正反关系写反）', analysis: '传统粗放模式常表现为“重投资（生产）轻消费”，推动“投资于人”旨在纠正“重生产、轻消费”或“重物轻人”倾向；题肢写成“改变轻生产重消费”恰恰把现实问题颠倒，③错误。' },
          { label: '题肢④', status: 'wrong', trapType: '偷换概念（支出结构优化 vs 总量调节）', analysis: '财政调节“经济总量”通常通过增减财政赤字、国债规模或普遍减税降费实现扩张/紧缩（逆周期总量调控）；题干是将财政资金更多转向教育就业健康，调整的是财政支出“结构”与投资方向，并非调节总供给总需求“总量”，④排除。' },
          { label: '选项结论 A', status: 'summary', trapType: '选①②', analysis: '①②分别对应经济循环效应（释消费）与价值立场（以人民为中心），③逻辑颠倒、④混淆结构优化与总量调节，故选 A。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【2025政府工作报告热点直击】“投资于人”是2025年中央经济政策核心高频词：核心传导路径为“财政民生倾斜 → 增收入/强技能/稳预期 → 扩内需促消费与高质量发展”。'
      },
      confusableAndRelated: [
        { title: '财政“总量调节” vs “结构优化”', distinction: '总量调节关心赤字率、广义货币M2规模（稳增长防通胀）；结构优化关心资金投向科教文旅民生等特定短板领域（提质增效）。' },
        { title: '投资于物 vs 投资于人', distinction: '投资于物偏重基建厂房短期拉动；投资于人聚焦教育就业社保，兼具稳增长、扩消费与培育新质人才的长效效应。' }
      ]
    }
  },
  4: {
    manualNodeId: 'senior_politics_c11_i29', // 必修4 价值判断和价值选择
    politicsStudy: {
      problemBreaking: {
        module: '必修4《哲学与文化》',
        questionCategory: '社会现象哲学与经济综合分析题',
        coreSubject: '不同代际消费主体（老一辈 vs 年轻人）',
        materialClues: '抓住转折对比：“老一辈炫耀东西贵” vs “年轻人1元奶茶排队捡漏、追求反向攀比、花更少钱买更实惠”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修4《哲学与文化》',
        unit: '第二单元 认识社会与价值选择',
        lesson: '第六课 实现人生的价值',
        frame: '第二框 价值判断与价值选择（主体差异性）＆ 第三课 新事物的发展',
        approxPage: '统编版必修4第35页、第74-77页',
        corePrinciples: '人们的社会地位不同、需要不同，对同一事物作出的价值判断和价值选择往往因人而异（主体差异性）；新事物是符合客观规律、具有强大生命力和远大前途的事物，不能以出现时间早晚判断新旧事物。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '知识性错误（偷换新事物概念）', analysis: '哲学上必然战胜旧事物的是“新事物”，而非时间上“新出现的事物”；形式新但违背规律或开倒车的“新出现事物”并不是新事物，①属于高考试卷顶级常考偷换概念坑。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '“比谁花更少的钱买到更实惠的东西”，重性价比而不盲目炫富，反映当今部分年轻人量入为出、务实理性的消费观，②符合题意。' },
          { label: '题肢③', status: 'wrong', trapType: '夸大作用/绝对化（以偏概全）', analysis: '年轻人的性价比消费只是多元消费潮流之一，全社会消费选择受收入水平、文化传统、供需环境等多因素影响，“引领全社会”明显夸大，③错误。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '老一辈重高价面子、年轻人重实惠性价比，针对消费这一同一对象作出截然不同的评价与选择，精准印证价值判断和价值选择的主体差异性，④正确。' },
          { label: '选项结论 D', status: 'summary', trapType: '选②④', analysis: '①错把“新事物”偷换为“新出现的事物”，③夸大“引领全社会”，仅②④准确贴合材料与哲学原理，选 D。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【哲学判断题铁律】遇到“新出现的事物”“最新观点”必然正确或必胜旧事物，100% 错！判断新旧事物的唯一标准是是否符合客观规律、是否具有强大生命力和远大发展前途。'
      },
      confusableAndRelated: [
        { title: '“新出现的事物” vs “新事物”', distinction: '区分核心在于看本质属性（是否符合客观规律、是否代表人民根本利益），不能以时间先后或形式新奇作标准。' },
        { title: '价值判断的社会历史性 vs 主体差异性', distinction: '社会历史性重在同一件事随“不同时代（时间变化）”观念变了；主体差异性重在“不同群体/阶层/立场的人”态度不同。本题若强调代际并存，典型考查主体差异性。' }
      ]
    }
  },
  5: {
    manualNodeId: 'senior_politics_c15_i11', // 选必1 推进高水平对外开放
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修1《当代国际政治与经济》',
        questionCategory: '国际经济表现推理题',
        coreSubject: '中国数字服务/平台企业、海外用户、中国对外开放体制',
        materialClues: '“2025年1~4月，中国APP在169个国家和地区下载榜前十、18国占半数以上；收快递、买潮玩、刷网剧”——折射中国数字贸易、跨境服务贸易与文化产品出海。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修1《当代国际政治与经济》＆必修4《哲学与文化》',
        unit: '第三单元 经济全球化',
        lesson: '第七课 经济全球化与中国',
        frame: '第一框 开放是当代中国的鲜明标识 ＆ 第二框 做全球发展的贡献者',
        approxPage: '统编版选必1第69-77页；必修4第103页',
        corePrinciples: '中国坚持对外开放基本国策，推进高水平对外开放，通过商品与数字服务出口融入并推动世界经济增长；对待文化多样性，我们应认同本民族文化、尊重其他民族文化。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '中国APP密集走向169个国家和地区并高频上榜，体现中国产品与数字服务跨国流通顺畅，印证中国推进高水平对外开放的深度与广度，①正确。' },
          { label: '题肢②', status: 'wrong', trapType: '知识性错误（文化“认同”对象错位）', analysis: '按统编必修4严格表述：“认同本民族文化，尊重其他民族文化”；国外民众使用中国APP最多增强对中国文化的理解、喜爱与“尊重/好感”，不能表述为“认同”中华文化，②错误。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '通过中国APP带动海外收快递、买潮玩、刷网剧，拓展了跨境消费与商业生态，成为推动世界经济增长的重要引擎之一，③正确。' },
          { label: '题肢④', status: 'wrong', trapType: '夸大事实/无中生有（主观臆断主要渠道）', analysis: '材料仅反映APP下载排名与日用消费情况，国际贸易目前仍以一般货物贸易和传统跨境大宗贸易等为主，凭APP热度无法推出跨境电商已是“主要渠道”，④错。' },
          { label: '选项结论 B', status: 'summary', trapType: '选①③', analysis: '排除“认同他国文化”规范红线错误②和“主要渠道”夸大错误④，①③正确，故本题选 B。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【文化题绝对禁区】凡出现“世界各国认同中华文化”“文化趋同”“文化统一”一律直接判错！标准表述只能是“认同本民族文化，尊重理解/欣赏其他民族文化”。'
      },
      confusableAndRelated: [
        { title: '“认同” vs “尊重”文化（必修4核心规范词）', distinction: '文化多样性原则是“认同本民族文化，尊重其他民族文化”；只有本国人民（或海内外中华儿女对中华文化）才谈“文化认同”，外国民众一般说“理解、喜爱、欣赏”。' },
        { title: '经济全球化的“新表现” vs “国际贸易主要渠道”', distinction: '数字贸易、跨境电商是推动贸易升级的新引擎、重要渠道，但不能凭局域下载数据夸大为绝对主导。' }
      ]
    }
  },
  6: {
    manualNodeId: 'senior_politics_c14_i15', // 选必1 独立自主的和平外交政策
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修1《当代国际政治与经济》',
        questionCategory: '图表+外交主张深度归纳题',
        coreSubject: '中国政府（负责任大国外交主体）、全球各国',
        materialClues: '表格梳理三份权威文件：《全球人工智能治理倡议》（以人为本、智能向善、大小国平等）+《上海宣言》（安全治理、生活福祉）+《普惠计划》（设施联通、安全可靠可控）。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修1《当代国际政治与经济》',
        unit: '第二单元 世界多极化',
        lesson: '第五课 中国的外交 ＆ 第三课 国际关系',
        frame: '第一框 中国外交政策的形成与发展 ＆ 第二框 构建人类命运共同体',
        approxPage: '统编版选必1第31页、第42-51页',
        corePrinciples: '维护国家利益是主权国家对外活动的出发点和落脚点；独立自主是我国外交政策的基本立场；中国积极参与全球治理体系改革和建设，贡献中国智慧与中国方案。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '知识性错误（对外活动立足点错位）', analysis: '主权国家对外活动的出发点和落脚点是“维护本国国家利益”，在维护自身利益的同时兼顾他国合理关切；任何国家都不能以“立足各方根本利益”作为自身外交基点，①错。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '表内涵盖“赋能千行百业、生活福祉（发展）”及“安全治理、安全可靠可控（安全）”，加之“以人为本、智能向善”，充分证明发展、安全与科技伦理治理并重，②准确。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '中国根据全球AI治理是非曲直主动发布三份系统倡议，主张各国无论大小强弱平等发展利用AI，坚持独立自主基本立场并提供了中国治理方案，③入选。' },
          { label: '题肢④', status: 'wrong', trapType: '夸大实效/已然混淆未然（“确保了”绝对化）', analysis: '文件主张目标是“推动/确保人工智能安全可靠可控”，把尚在推进中的治理愿景说成目前已经“确保了”，属于典型的时态/效果绝对化错误，④错误。' },
          { label: '选项结论 C', status: 'summary', trapType: '选②③', analysis: '①触犯“维护本国国家利益是出发点落脚点”红线，④犯“确保了”已然绝对化陷阱，②③准确，故选 C。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【国际政治两大铁律】① 国家间“共同利益”是合作基础，但“本国国家利益”永远是一国对外活动出发点和落脚点（不能写立足各方利益/维护共同利益为落脚点）；② 警惕“确保了/彻底解决了/消除了”绝对词。'
      },
      confusableAndRelated: [
        { title: '外交立足点“维护本国利益” vs 合作基础“共同利益”', distinction: '不能说“中国把各国共同利益作为对外政策的出发点”，只能说“以本国国家利益为出发点，把共同利益作为合作基础，同时兼顾他国合理关切”。' },
        { title: '我国外交政策的基本立场、宗旨、基本目标与基本准则', distinction: '基本立场：独立自主；宗旨：维护世界和平、促进共同发展；基本目标：维护我国的主权、安全和发展利益，促进世界的和平与发展；基本准则：和平共处五项原则。' }
      ]
    }
  },
  7: {
    manualNodeId: 'senior_politics_c8_i4', // 必修3 我国的国家职能
    politicsStudy: {
      problemBreaking: {
        module: '必修3《政治与法治》× 选择性必修1《当代国际政治与经济》',
        questionCategory: '国家职能与国家安全观举措推理题',
        coreSubject: '我国国家政权/国家机关、习近平总书记',
        materialClues: '列举打击毒品走私、境外间谍与食药生产网络安全执法 + 强调“坚定不移贯彻总体国家安全观”，设问聚焦“贯彻总体国家安全观需要”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修3《政治与法治》＆选择性必修1《当代国际政治与经济》',
        unit: '必修3第二单元 第四课 ＆ 选必1第一单元 第二课',
        lesson: '第四课 人民民主专政的社会主义国家 ＆ 第二课 国家的结构形式',
        frame: '第二框 坚持人民民主专政（对内对外职能）＆ 国家安全与核心利益',
        approxPage: '统编版必修3第41-43页；选必1第22-24页',
        corePrinciples: '我国国家对内职能主要是维护国家稳定、促进社会发展；对外职能主要是防御外来侵略、保卫国家安全。总体国家安全观坚持以人民安全为宗旨、以政治安全为根本、以经济安全为基础。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '严厉打击毒品犯罪与安全隐患领域违法行为，直接对应必修3国家对内职能中“依法打击危害社会主义制度和人民生命财产安全的犯罪活动、维护国家稳定”，①准确。' },
          { label: '题肢②', status: 'wrong', trapType: '知识性错误（宗旨与根本倒置）', analysis: '总体国家安全观的规范表述是：“以人民安全为宗旨、以政治安全为根本、以经济安全为基础”；题肢将其倒挂为“以人民安全为根本，以政治安全为宗旨”，属经典细节颠倒坑，②错。' },
          { label: '题肢③', status: 'wrong', trapType: '知识性错误（主权原则与属地执法违宪/违国际法）', analysis: '我国坚持独立自主的和平外交政策、尊重各国国家主权与不干涉内政原则，执法机关只能在我国主权管辖权范围内执法，不能随意搞单边“加强境外执法”，③错。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '材料既打击“境外间谍犯罪（外部安全）”，又打击毒品、食药、生产、网络安全（内部安全），准确体现统筹外部安全与内部安全、防范化解各类风险，④正确。' },
          { label: '选项结论 B', status: 'summary', trapType: '选①④', analysis: '②把宗旨与根本写反，③“加强境外执法”违背主权管辖原则，①④精准对应对内稳定职能与内外安全统筹，故选 B。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【总体国家安全观五大要素防混淆】宗旨＝人民安全；根本＝政治安全；基础＝经济安全；保障＝军事科技文化社会安全；依托＝促进国际安全。考试常把“宗旨”和“根本”互换设陷。'
      },
      confusableAndRelated: [
        { title: '人民安全（宗旨） vs 政治安全（根本）', distinction: '民为邦本所以人民安全是“宗旨”，政权稳定与制度安全决定全局所以政治安全是“根本”，切记不可互换。' },
        { title: '打击境外间谍 vs 加强境外执法', distinction: '打击境外间谍是在我国境内/管辖范围内维护国家主权安全；我国坚持不干涉别国内政与尊重领土主权，不存在任意“境外执法”。' }
      ]
    }
  },
  8: {
    manualNodeId: 'senior_politics_c8_i23', // 必修3 民族区域自治制度
    politicsStudy: {
      problemBreaking: {
        module: '必修3《政治与法治》',
        questionCategory: '政治生活材料推导类选择题',
        coreSubject: '云南省人大民族委员会（人大常设专门委员会）、省人大代表、省政协委员',
        materialClues: '主体注意是“省人大民族委员会召开立法协商会”，邀请代表委员对“民族团结誓词碑文化保护传承条例（草案）”提修改意见，关键在于精准辨识机关性质与行为目的。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修3《政治与法治》',
        unit: '第二单元 人民当家作主',
        lesson: '第五课 我国的根本政治制度 ＆ 第六课 我国的基本政治制度',
        frame: '人民代表大会的组织机构 ＆ 协商民主、民族区域自治与民族团结',
        approxPage: '统编版必修3第45-50页、第59-63页',
        corePrinciples: '全国和地方人大设立专门委员会，在人大及其常委会领导下研究、审议和拟订有关议案；中国人民政治协商会议是多党合作和政治协商的重要机构；各民族平等团结互助和谐关系。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '与材料主旨无关（无中生有）', analysis: '题肢本身表述符合文化常识，但题干谈的是为单一地方性法规草案“民族团结誓词碑文化保护”进行立法协商，并未展开论证“我国各民族共同创造了灿烂中华文化”的历史过程，①不选。' },
          { label: '题肢②', status: 'wrong', trapType: '行为主体张冠李戴（机构名称错配）', analysis: '我国多党合作和政治协商的重要机构是“中国人民政治协商会议（人民政协）”，题中“立法协商会”只是人大专门委员会开展民主立法征求意见的一种协商形式/会议活动，并非国家机构或专门政党制度组织，②错。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '地方人大专门针对宁洱民族团结誓词碑文化立法保护，有利于铸牢中华民族共同体意识、传承红色团结基因，直接促进维护民族团结，③准确。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '云南省人大民族委员会牵头召开立法协商会并听取修改完善条例草案意见，体现人大专门委员会协助人大及常委会研究、审议相关立法议案的重要职能，④符合教材原文。' },
          { label: '选项结论 D', status: 'summary', trapType: '选③④', analysis: '识别出②将“立法协商会”与“人民政协”混为一谈、①偏离立法主题，③④紧扣主体与立意，选 D。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【政治机构高频区分】人大专门委员会是人大的工作/辅助研究审议机构，不等于人大自身但协助履行研究审议议案职能；“立法协商会”“听证会”是协商民主的实现形式，不是专门政治机构。'
      },
      confusableAndRelated: [
        { title: '人民政协 vs 立法协商会', distinction: '人民政协是我国政治生活中发扬社会主义民主的重要形式、是多党合作和政治协商的“重要机构”；“立法协商会”只是具体会议/协商活动。' },
        { title: '题肢自身正确 vs 是否符合材料主旨', distinction: '①“各民族共同创造中华文化”本身没错，但高考政审重在“材料对应关系”，不能看见民族就盲选。' }
      ]
    }
  },
  9: {
    manualNodeId: 'senior_politics_c7_i14', // 必修3 解放思想、实事求是、与时俱进、求真务实 + 党的先进性与指导思想
    politicsStudy: {
      problemBreaking: {
        module: '必修3《政治与法治》× 必修4《哲学与文化》',
        questionCategory: '党的精神谱系与指导思想地位辨析题',
        coreSubject: '中国共产党（中国共产党人精神谱系）',
        materialClues: '围绕“遵义会议召开90周年（1935→2025）”及遵义会议精神“坚定信念、坚持真理、独立自主、团结统一”入选首批党人精神谱系，准确区分党内各项“法宝”“根本遵循”与精神价值。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修3《政治与法治》＆必修4《哲学与文化》',
        unit: '必修3第一单元 第二课 ＆ 必修4第三单元 第七课',
        lesson: '第二课 中国共产党的先进性 ＆ 第七课 弘扬中华民族精神',
        frame: '始终走在时代前列（党走在时代前列的法宝）＆ 党的指导思想 / 民族精神的发展',
        approxPage: '统编版必修3第22-24页；必修4第99-101页',
        corePrinciples: '中国共产党之所以能够走在时代前列、保持党的先进性和纯洁性，就在于以接续推进的马克思主义中国化时代化创新理论作为行动指南，坚持解放思想、实事求是、与时俱进、求真务实（党的法宝）；新时代党和国家事业发展的根本遵循是习近平新时代中国特色社会主义思想。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '知识性错误（张冠李戴“党的法宝”）', analysis: '中国共产党始终走在时代前列、永葆生机活力的“法宝”是坚持“解放思想、实事求是、与时俱进、求真务实”，而非遵义会议精神本身，①错配教材核心定论。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '遵义会议精神既是对中华民族伟大精神财富的继承升华，又是党在革命危急关头形成并随时代传承的时代精神体现，属于中华民族精神和时代精神的重要组成部分，②正确。' },
          { label: '题肢③', status: 'wrong', trapType: '知识性错误（拔高为“根本遵循”）', analysis: '为新时代党和国家事业发展提供“根本遵循”和行动指南的是“习近平新时代中国特色社会主义思想”；遵义会议精神能提供重要精神动力和力量源泉，但不是“根本遵循”，③错误。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '遵义会议精神蕴含“坚定信念、坚持真理、独立自主、团结统一”的革命基因，为全面推进强国建设与民族复兴提供强大精神支撑和激励，④正确。' },
          { label: '选项结论 D', status: 'summary', trapType: '选②④', analysis: '①混淆“解放思想等四大法宝”、③把特定革命精神误当“根本遵循”，②④定性准确，故选 D。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【党史与思政定论精准记忆卡片】① 走在时代前列的法宝＝解放思想、实事求是、与时俱进、求真务实；② 新时代行动指南和根本遵循＝习近平新时代中国特色社会主义思想；③ 革命精神（红船/长征/遵义/延安精神）＝精神动力与重要组成部分。'
      },
      confusableAndRelated: [
        { title: '党永葆生机活力的“法宝” vs 精神动力', distinction: '法宝特指党的思想路线（解放思想、实事求是、与时俱进、求真务实）；红色精神提供道德滋养和力量支撑。' },
        { title: '革命精神 vs 习近平新时代中国特色社会主义思想（根本遵循）', distinction: '不能随意把某一具体历史时期精神或文化现象拔高成新时代党和国家发展的“根本遵循”或“行动指南”。' }
      ]
    }
  },
  10: {
    manualNodeId: 'senior_politics_c17_i26', // 选必2 侵权责任 + 诉讼调解举证
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修2《法律与生活》',
        questionCategory: '侵权责任与民事诉讼实务判定题',
        coreSubject: '牛主人甲（侵权责任人）、农田承包人乙（被侵权原告）、人民法院',
        materialClues: '审清案件细节：“甲的牛误入乙农田踩坏庄稼（饲养动物侵权，已损坏既遂）→ 协商不成，乙提起民事诉讼”。注意关键词“误入”“踩坏（侵害已完成）”“提起诉讼”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修2《法律与生活》',
        unit: '第一单元 民事权利与义务 ＆ 第四单元 社会争议解决',
        lesson: '第四课 侵权责任与权利界限 ＆ 第十课 诉讼实现公平正义',
        frame: '第一框 权利保障 于法有据（无过错侵权、承担方式）＆ 民事诉讼举证责任与调解',
        approxPage: '统编版选必2第32-36页、第89-96页',
        corePrinciples: '法律规定无过错侵权责任的，则行为人只要损害了他人的民事权益，不论其有无过错，均应当承担侵权责任（《民法典》第1245条：饲养动物损害适用无过错责任）；民事诉讼实行“谁主张，谁举证”；侵害已停止的不适用“停止侵害”。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '法律适用错误（过错责任 vs 无过错侵权）', analysis: '依据《民法典》，饲养的动物造成他人损害的，适用“无过错侵权责任”（并非一般过错责任），哪怕甲主观上只是疏忽“误入”且没有故意，也必须承担侵权责任，①错。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '民事纠纷进入诉讼程序后，法院在查明事实基础上可依法组织当事人开展诉讼调解，诉讼调解书经签收即具有与判决书同等法律效力，②正确。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '本案既非法律明文规定的举证责任倒置情形（注意：饲养动物致害的无过错归责是指归责要件免证“甲的主观过错”，但原告乙仍须对自己受到牛踩踏及损失数额主张负举证责任），遵循民事诉讼“谁主张，谁举证”，③正确。' },
          { label: '题肢④', status: 'wrong', trapType: '责任承担方式适用错误（状态已终结）', analysis: '“停止侵害”针对的是“正在持续进行中”的侵权行为；本案中牛“误入”并已“踩坏了庄稼”，侵害事实已经结束且并非持续占有或排污状态，不能要求“停止侵害”，只应要求“赔偿损失”，④错。' },
          { label: '选项结论 C', status: 'summary', trapType: '选②③', analysis: '①漏判无过错侵权责任、④错用“停止侵害”救济方式，②③紧扣诉讼法与民法典规定，故选 C。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【法律题侵权责任四大防踩雷点】① 动物致害＝无过错责任（无故意/过失也要赔）；② 无过错责任≠举证全倒置，原告仍需举证受损事实与因果关系；③ 看清动词“踩坏了/砸伤了”还是“持续施工噪声”，前者只用赔偿损失不用“停止侵害”。'
      },
      confusableAndRelated: [
        { title: '无过错侵权责任的法定典型', distinction: '统编选必2常见：饲养动物致人损害、产品缺陷生产者责任、高度危险作业、环境污染（注：动物园动物致害属过错推定责任）。' },
        { title: '停止侵害 vs 排除妨碍 vs 赔偿损失', distinction: '正在进行的侵害用“停止侵害”；持续阻塞通道/违建用“排除妨碍”；财产已经灭失受损用“赔偿损失”。' }
      ]
    }
  },
  11: {
    manualNodeId: 'senior_politics_c19_i15', // 选必2 公平竞争（混淆行为）+ 纠纷解决
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修2《法律与生活》',
        questionCategory: '知识产权、不正当竞争与争议解决综合判定题',
        coreSubject: '王某（知名品牌持有人）、李某（仿冒搭便车竞争者）、孙某（受损消费者）、超市（销售者）',
        materialClues: '李某仿冒知名“小王牌”包装生产“小玉牌”，致使消费者孙某误认扫码购买并食用腹泻，超市未予理会。精准区分“侵权权利类型”“不正当竞争定性”与“维权法定条件”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修2《法律与生活》',
        unit: '第三单元 就业与创业 ＆ 第四单元 社会争议解决',
        lesson: '第八课 自主创业与诚信经营 ＆ 第九课 纠纷的多元解决方式',
        frame: '第一框 自主创业 公平竞争（混淆行为）＆ 第二框 消费者维权 / 商事仲裁的前置条件',
        approxPage: '统编版选必2第73-79页、第83-85页',
        corePrinciples: '《反不正当竞争法》禁止实施混淆行为（擅自使用与他人有一定影响的商品名称、包装、装潢等相同或近似标识，引人误认为是他人商品）；当发生消费争议时，当事人申请仲裁须以双方自愿订立的有效仲裁协议为前提。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '权利客体张冠李戴（商标包装 vs 自然人姓名权）', analysis: '姓名权是自然人享有的依法决定、使用、变更或许可他人使用自己姓名的“人格权”；李某仿冒的是王某生产的“小王牌代餐粉商业包装名称”，侵害的是商标权益/公平竞争秩序，而非自然人姓名权，①排除。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '“小王牌”广受市场好评具有一定影响，李某仿冒其包装推出近似名称“小玉牌”并导致消费者孙某当场误购，是标准的“搭便车”混淆行为（不正当竞争），②正确。' },
          { label: '题肢③', status: 'correct', trapType: '正确入选', analysis: '超市售卖导致腹泻的不合格商品并拒不理会赔偿，侵害孙某安全消费权和求偿权；孙某有权与经营者协商、请求消协/调解，或依法向市场监督管理等有关行政部门投诉，③正确。' },
          { label: '题肢④', status: 'wrong', trapType: '法定条件缺失（仲裁须有仲裁协议）', analysis: '除劳动争议等特殊法定情况外，消费买卖合同/侵权争议适用商事仲裁，必须以“双方事先或事后自愿达成有效书面仲裁协议”为前提；孙某直接扫码购物且超市未予理会，双方无任何仲裁协议，不可单方直接申请仲裁，④错误。' },
          { label: '选项结论 C', status: 'summary', trapType: '选②③', analysis: '①错将商品标识侵害当人格权姓名权，④漏判“仲裁协议前置条件”，②③精准到位，选 C。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【法律纠纷“能不能直接仲裁”黄金检查】商事/消费纠纷想仲裁，必看题干有无“双方签订/约定仲裁条款或协议”；无仲裁协议只能直接起诉、调解、向行政部门投诉。注：劳动仲裁不需要事先有仲裁协议但须先裁后审，两类仲裁勿混。'
      },
      confusableAndRelated: [
        { title: '混淆行为（“搭便车”）侵害商业信誉/商标 vs 自然人姓名权', distinction: '品牌名称哪怕含创始人姓氏，作为商品包装装潢标识被仿冒，定性为“不正当竞争混淆行为”或“侵害注册商标专用权”，非人格权中的姓名权。' },
        { title: '商事仲裁条件 vs 民事诉讼管辖', distinction: '商事仲裁遵循协议自愿与“或裁或审”；无仲裁协议时双方不能强行启动仲裁。' }
      ]
    }
  },
  12: {
    manualNodeId: 'senior_politics_c22_i20', // 选必3 性质判断换质位推理与三段论
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修3《逻辑与思维》',
        questionCategory: '演绎推理规则严谨性逐项验证题',
        coreSubject: '《劳动法》语境下性质判断与三段论推理逻辑结构',
        materialClues: '逐一提取①②③④的判断类型（特称肯定、特称否定、全称肯定、双否定三段论）及主项谓项周延性情况。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修3《逻辑与思维》',
        unit: '第二单元 遵循逻辑思维规则',
        lesson: '第六课 掌握演绎推理方法',
        frame: '第二框 简单判断的演绎推理方法（换质推理、换位推理与三段论推理）',
        approxPage: '统编版选必3第45-51页',
        corePrinciples: '换位推理规则：推理时不改变前提判断的联项，主项和谓项位置互换，且“在前提中不周延的项，换位后也不能周延”（故特称否定判断不能直接换位）；三段论中两个否定前提不能必然推出结论。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '推理合法（SIP → PIS 特称肯定换位）', analysis: '前提“有些以暴力手段强迫劳动的行为是违法行为”是特称肯定判断（I判断），主项、谓项均不周延；换位为“有些违法行为是以暴力手段强迫劳动的行为”仍为特称肯定判断，主谓项均不周延，符合规则，①正确。' },
          { label: '题肢②', status: 'wrong', trapType: '逻辑规则错误（特称否定 SOP 严禁直接换位）', analysis: '前提“有些高强度劳动不是适合女职工从事的劳动”是特称否定判断（O判断），其中主项“高强度劳动”不周延，谓项周延；直接换位成“有些……不是高强度劳动”后，“高强度劳动”变成否定判断的谓项从而由不周延变成周延，违反换位规则，②错误。' },
          { label: '题肢③', status: 'correct', trapType: '推理合法（SAP 先换质再换位）', analysis: '先对全称肯定“所有A是违法的”进行换质得“所有A都不是合法的”（全称否定 SEP，主项A与谓项合法周延）；再换位得“所有合法行为都不是A”（PES），前后主谓项周延完全合法（注：违法与合法在司法守法评价中构成矛盾概念），③正确。' },
          { label: '题肢④', status: 'wrong', trapType: '三段论违规（双否定前提不出结论）', analysis: '大前提“所有……都不是有效合同（全称否定 E）”与小前提“A单位所有合同都不是有效合同（全称否定 E）”均为否定判断，既违反三段论“两个否定前提不能必然推出结论”，也犯了中项“不是有效合同”未构成肯定周延关联错误（二格无效双否定式），④错误。' },
          { label: '选项结论 A', status: 'summary', trapType: '选①③', analysis: '严格按周延性口诀验证：①SIP可换、②SOP不可换、③SAP换质位合法、④双否定前提违三段论规则，故选 A。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【性质判断主谓项周延性速查口诀】全称主项都周延（SAP/SEP），特称主项不周延（SIP/SOP）；否定谓项都周延（SEP/SOP），肯定谓项不周延（SAP/SIP）。牢记：O判断（有的S不是P）绝对不能直接换位！'
      },
      confusableAndRelated: [
        { title: '换质推理 vs 换位推理核心规则', distinction: '换质看联项否定+谓项取矛盾概念；换位保持联项不变+主谓互换且前提不周延的项结论不能周延。' },
        { title: '三段论四大规则检核', distinction: '只能有三个不同项（防四概念）、中项在前提中至少周延一次（防中项不周延）、前提不周延结论不周延（防大/小项不当扩大）、两否定前提不出结论。' }
      ]
    }
  },
  13: {
    manualNodeId: 'senior_politics_c22_i22', // 选必3 复合判断假言推理
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修3《逻辑与思维》',
        questionCategory: '逆向选择题 · 复合判断综合逻辑推导',
        coreSubject: '武汉马拉松甲乙两名报名参与者',
        materialClues: '审题注意“不必然为真的（逆向）”。拆解四条条件：①只有中签才允许缴费（缴费→中签）；②除非缴费否则不允许实际参赛（参赛→缴费）；③甲乙最多一人中签（¬(甲签∧乙签)）；④甲乙至少一人缴费（甲缴∨乙缴）。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修3《逻辑与思维》',
        unit: '第二单元 遵循逻辑思维规则',
        lesson: '第六课 掌握演绎推理方法',
        frame: '第三框 复合判断的演绎推理方法（必要条件假言判断及推理、联言/选言推理）',
        approxPage: '统编版选必3第52-58页',
        corePrinciples: '必要条件假言推理有效式为“否定前件式”和“肯定后件式”（即后件真必推前件真，前件假必推后件假），禁止“否定后件推否定前件”或“肯定前件推肯定后件”。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '选项 A', status: 'wrong', trapType: '必然为真（排查排除）', analysis: '由“除非缴费否则不允许参赛”（仅当缴费才许参赛：¬甲缴 → ¬允许甲参赛）。对甲而言“甲缴 ∨ ¬甲缴”（排中律），若甲缴则为真；若¬甲缴则必然不允许甲参赛，因此“甲或者缴费或者不允许参赛”相当于蕴涵重言式，必然为真，不符合逆向设问，排除 A。' },
          { label: '选项 B', status: 'wrong', trapType: '必然为真（排查排除）', analysis: '若允许甲参赛→(肯后推肯前)甲缴→(肯后推肯前)甲中签→(最多1人中签)乙未中签→(否前推否后)乙未缴费。推理链100%必然成立，不符合设问，排除 B。' },
          { label: '选项 C', status: 'correct', trapType: '不必然为真（逆向入选 · 违背假言推理规则）', analysis: '“不允许甲参赛”是必要条件“只有缴费才允许参赛”的【否定后件】！否定后件不能必然否定前件（甲可能其实已经中签并缴了费，只是因体检/规则原因未被允许参赛）。一旦甲其实中签并缴了费，则由最多一人中签知乙未中签也未缴费，此时“乙中签或乙缴费”完全为假！故 C 不必然为真，精准中选！' },
          { label: '选项 D', status: 'wrong', trapType: '必然为真（排查排除）', analysis: '由“至少一人缴费”及“缴费必中签”知至少一人中签；又“最多一人中签”，故恰好一人中签；没中签那人必未缴费，故只有那名中签者缴费——甲乙恰好一人中签、恰好一人缴费且为同一人，必然为真，排除 D。' },
          { label: '选项结论 C', status: 'summary', trapType: '选 C（逆向选择题）', analysis: '先推导出隐藏强结论“甲乙恰好同1人中签且缴费（另一人未签未缴）”，但C犯“否定后件推否定前件”逻辑漏洞（缴费后仍可能不许参赛），故只有C不必然真，选 C。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【湖北卷压轴逻辑推理“箭号翻译法”】看到“只有P才Q”与“除非P否则不Q”，统一改写成箭头“Q → P（后推前）”！遇到“否定后件¬Q”，绝不能推出“¬P”；本题正是考了“甲已中签缴费，但仍被拒参赛（如抽检/退赛等情形）”导致¬Q下P仍可为真！'
      },
      confusableAndRelated: [
        { title: '“只有P才Q” vs “除非P否则不Q”', distinction: '二者完全等价，均为必要条件假言判断，前件都是P，有效推理只能“肯后推肯前（Q→P）”或“否前推否后（¬P→¬Q）”。' },
        { title: '正向选择 vs 逆向选择（“不必然为真”）', distinction: '审题必须把“下列选项不必然为真的是”加粗圈出，哪怕自己推出一个反例（如甲缴了费但被取消参赛资格），就能果断判定该项不必然真。' }
      ]
    }
  },
  14: {
    manualNodeId: 'senior_politics_c10_i37', // 必修4 整体与部分、系统与要素
    politicsStudy: {
      problemBreaking: {
        module: '必修4《哲学与文化》',
        questionCategory: '图文结合·唯物辩证法与认识论寓意选择题',
        coreSubject: '发明与使用者谢灵运（实践主体）、“谢公屐”前后两齿木屐系统',
        materialClues: '读图+文字关键对比：“上山时拆掉前齿（斜坡抬升，保留后齿稳定踩地）”“下山时拆掉后齿（斜坡向下，保留前齿防滑省力）”。核心抓手在“可拆卸组装结构变化适应主体需求”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修4《哲学与文化》',
        unit: '第一单元 探索世界与把握规律 ＆ 第二单元 第四课',
        lesson: '第三课 把握世界的规律（联系观）＆ 第四课 探索认识的奥秘',
        frame: '第二框 用联系的观点看问题（掌握系统优化方法）＆ 实践是认识发展的动力',
        approxPage: '统编版必修4第29-31页、第52-55页',
        corePrinciples: '系统具有整体性、有序性和内部结构的优化趋向，应着眼整体并优化内部结构组合，使整体功能大于部分功能之和；实践的需要推动人们进行新的探索和研究，创新活动深受实践主体需要的影响和制约。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '谢公屐同样由鞋底与两齿构成，上山拆前齿、下山拆后齿，正是通过内部结构要素排列组合的调节改变，使木屐系统发挥出适配登山或下坡的优化功能（系统结构优化趋向），①正确。' },
          { label: '题肢②', status: 'wrong', trapType: '与材料主旨无关（偏离核心论点）', analysis: '题干重心是人为调整木屐自身可拆卸齿结构以适应攀登需求，并非探讨“事物存在和发展的各种客观条件与联系多样性（如有利/不利、偶然/必然联系区分）”，且“注重客观条件”在此牵强附会，②排除。' },
          { label: '题肢③', status: 'wrong', trapType: '知识性错误（前提条件概念混淆）', analysis: '矛盾双方相互转化需要“一定的客观/主客观条件”，而非仅靠主观层面的“善于分析矛盾”；善于分析矛盾是正确认识与解决矛盾的关键/重要条件，但不能说“分析矛盾是转化的前提”，③错误。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '木屐之所以被发明改造成前后两齿可拆卸结构，正是源于“涉险山”登山、下山过程中主体稳健行进的实践需要，说明实践主体的客观实践需要制约和引导创新创造方向，④符合题意。' },
          { label: '选项结论 B', status: 'summary', trapType: '选①④', analysis: '识别出③混淆“转化所需条件”与“主观分析”且②脱离结构优化主题，①④直击系统结构优化与实践需要动力，选 B。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【哲学漫画/器械结构图解题诀窍】凡出现“拆装重组/排兵布阵/田忌赛马/结构调整使效率倍增”，第一反应锁定唯物辩证法“系统优化方法（注重内部结构优化趋向使整体功能优化）”。'
      },
      confusableAndRelated: [
        { title: '系统优化（内部结构调整增效） vs 联系的多样性', distinction: '元素相同但位置组合改变导致效果不同＝系统内部结构优化；区分直接/间接、本质/非本质等多重联系条件＝联系多样性。' },
        { title: '矛盾转化的“条件” vs “分析矛盾”', distinction: '矛盾向对立面转化必须依靠一定具体条件（如水加热至100℃沸腾）；“分析矛盾”是认识方法，不能取代客观条件作“转化前提”。' }
      ]
    }
  },
  15: {
    manualNodeId: 'senior_politics_c12_i2', // 必修4 文化的内涵、功能与民族文化
    politicsStudy: {
      problemBreaking: {
        module: '必修4《哲学与文化》',
        questionCategory: '图文演进·文化特征与作用综合判断题',
        coreSubject: '中华传统文化载体“年画”（从古代传统年画→1960年代年画→2025年国潮年画）',
        materialClues: '仔细比对三张年画时代印记：传统门神护宅（农耕宗族信仰）→1960年代城乡车站互相照应（社会主义劳动互助建设年代风尚）→2025年国潮卡通舞狮柿子金元宝（数字消费审美），呈现“一定时期文化反映一定时期经济政治”。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修4《哲学与文化》',
        unit: '第三单元 文化传承与文化创新',
        lesson: '第七课 继承发展中华优秀传统文化 ＆ 第八课 学习借鉴外来文化的有益成果',
        frame: '第一框 文化的内涵与功能（经济政治决定文化）＆ 第八课 文化的民族性与多样性',
        approxPage: '统编版必修4第91-94页、第102-104页',
        corePrinciples: '经济是基础，政治是经济的集中表现，文化是经济和政治的反映，一定的文化由一定的经济、政治所决定；民族文化起着维系社会生活、维持社会稳定、激发民族创造力和凝聚力的重要作用，各民族独特文化共同丰富发展了世界文化。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'wrong', trapType: '知识性错误（主体夸大/偷换“中华民族精神”）', analysis: '按教材精准界定：“中华民族精神”集中体现了中华民族的整体风貌和精神特征，体现了中华民族共同的价值追求；“年画”只是一种传统民间绘画艺术形式，不能拔高为体现“整体精神风貌”的唯一或总括符号，①错。' },
          { label: '题肢②', status: 'correct', trapType: '正确入选', analysis: '门神年画反映古代民俗，60年代车站乘车互助年画反映新中国集体生产生活风貌，2025卡通文创年画折射当代审美消费潮流，完美印证一定时期的年画与一定的经济、政治发展相适应，②正确。' },
          { label: '题肢③', status: 'wrong', trapType: '概念范围混淆（“文化” vs “优秀文化”）', analysis: '并非所有内容各异的文化都能提高人们思想道德素质——只有“优秀文化、先进健康文化”才具有教化育人、提高思想道德素质的正向功能；传统年画或杂乱内容若未去粗取精未必全都如此，③犯了以全部代替“优秀”坑，错误。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '年画作为中国特有的民间艺术绘画体裁，历久弥新且富有鲜明中华民俗符号与审美韵味，正是以鲜明民族特色为世界文化百花园增添异彩，④正确。' },
          { label: '选项结论 D', status: 'summary', trapType: '选②④', analysis: '抓住①把“年画”混同“中华民族精神”、③漏掉“优秀”限定词两大政治高频考坑，确认②④为正确答案 D。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【文化题必查两把手术刀】① 看见“提高素质/促进社会发展/增强国力”必查前面有无“优秀/先进”定语（泛泛说文化不一定都起积极作用）；② 看到多时代同一艺术形式对比图，必然对应“经济政治决定文化，文化反映时代”。'
      },
      confusableAndRelated: [
        { title: '文化的功能 vs 优秀文化的功能', distinction: '文化具有引领风尚、教育人民、服务社会、推动发展的功能，但落后腐朽文化会起阻碍作用，只有“优秀文化”才能真正帮助人们提升思想道德素质。' },
        { title: '中华民族精神的地位 vs 具体文艺体裁', distinction: '中华民族精神才是集中体现中华民族整体风貌与精神特征的核心，具体民俗画种不能替代。' }
      ]
    }
  },
  16: {
    manualNodeId: 'senior_politics_c24_i2', // 选必3 联想思维与辩证否定观
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修3《逻辑与思维》× 必修4《哲学与文化》',
        questionCategory: '文化科创跨界事例逻辑思维定性题',
        coreSubject: '《玉兰蝴蝶》非遗创新团队（创作者）、前沿材料科技与传统苏绣',
        materialClues: '剖析创新动作：以传统“苏绣”为底蕴，采用“前沿形状记忆合金+光感材料”（科技跨界嫁接），实现指尖轻触花开蝶舞与日照变色的动态互动体验。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修3《逻辑与思维》＆必修4《哲学与文化》',
        unit: '选必3第四单元 提高创新思维能力 ＆ 第三单元 第十课',
        lesson: '第十一课 创新思维要善于联想 ＆ 第十课 推动认识发展',
        frame: '第二框 联想思维的含义与方法 ＆ 坚持辩证的否定观（扬弃）',
        approxPage: '统编版选必3第85-88页、第99-103页',
        corePrinciples: '辩证的否定具有肯定与否定的双重性，其实质是“扬弃”（既克服又保留）；联想思维就是将记忆中对不同事物的认识进行联结与思考的思维活动，迁移与想象是其重要方法。'
      },
      deepDerivation: {
        isSubjective: false,
        optionAnalysis: [
          { label: '题肢①', status: 'correct', trapType: '正确入选', analysis: '《玉兰蝴蝶》既保留了苏绣传统刺绣技艺与审美意象（肯定/保留），又突破静态展示局限引入记忆合金与光感材质实现动态交互（克服/创新），深刻坚持了对传统苏绣的辩证否定，①正确。' },
          { label: '题肢②', status: 'wrong', trapType: '无中生有/脱离材料逻辑', analysis: '材料描述创新为观众带来了动态化、互动式的观赏“体验”与更广阔展示舞台，并未提及观众自身的专业“审美能力/鉴赏水平”因此得到了提升，②属于主观外推错误。' },
          { label: '题肢③', status: 'wrong', trapType: '条件绝对化（手段错当“前提”）', analysis: '使用记忆合金等新材料只是改造创新非遗文化的一种先进“技术手段/形式载体”，而非“改造非遗文化的前提”；非遗创新更需立足社会实践、尊重文化自身规律，绝非无新材料就不能改造，③错误。' },
          { label: '题肢④', status: 'correct', trapType: '正确入选', analysis: '创作者跨越传统丝线手工艺与前沿智能合金材料两个截然不同的认识领域，运用迁移联想方式把“先进科技”与“传统非遗苏绣”巧妙联结起来，产生全新艺术魅力，④符合联想思维特征。' },
          { label: '选项结论 B', status: 'summary', trapType: '选①④', analysis: '②主观拔高未见依据、③误将手段当唯一前提，①辩证否定观与④联想思维跨界联结精准贴合材料，选 B。' }
        ],
        scoringPoints: [],
        templateAndHotspot: '【非遗+科技热题经典搭配】遇到“非遗/老字号 + AI/AR/新材料”实现破圈互动：①文化观：推动中华优秀传统文化创造性转化、创新性发展；②辩证法/逻辑：坚持辩证否定观（扬弃）与联想思维迁移联结。'
      },
      confusableAndRelated: [
        { title: '思维“手段/途径” vs “前提/基础”', distinction: '看到“……是推动/改造……的前提”，务必反问：没有新材料/AI以前就完全不能改良创新吗？答案否定则说明只是“手段”，绝非“前提”。' },
        { title: '联想思维 vs 发散思维', distinction: '把本不相关的两类事物跨界联结嫁接（科技+非遗）突出联想思维的“跨越的联结性”；由一个问题扩散想出多种用途做法则偏向发散思维。' }
      ]
    }
  },
  17: {
    manualNodeId: 'senior_politics_c5_i18', // 必修2 市场调节和宏观调控
    politicsStudy: {
      problemBreaking: {
        module: '必修2《经济与社会》',
        questionCategory: '“如何/措施过程”类主观材料分析题（10-12分口径）',
        coreSubject: '市场商户/企业、当地政府、行业产业链与国内外大市场',
        materialClues: '按时间与主体拆四层信息：①本地“无羊毛资源”但商户第一时间嗅到商机、以机织毛衣代替手工（有效市场+技术创新）；②市政府依托区位优势拥抱长三角一体化、建设临空产业园/时尚古镇（有为政府）；③“飞地/村村抱团”+完整直播生态圈+涵盖设计生产销售完整产业链（产业集群与新发展理念/实体经济）；④产7亿件销全球20多国（双循环新发展格局与开放发展）。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修2《经济与社会》',
        unit: '第一单元 生产资料所有制与经济体制 ＆ 第二单元 经济发展与社会进步',
        lesson: '第二课 我国的社会主义市场经济体制 ＆ 第三课 我国的经济发展',
        frame: '有效市场与有为政府相结合 / 贯彻新发展理念 / 推动高质量发展与构建新发展格局',
        approxPage: '统编版必修2第14-26页、第34-43页',
        corePrinciples: '充分发挥市场在资源配置中的决定性作用，更好发挥政府作用，推动有效市场和有为政府更好结合；坚持创新、协调、开放、共享等新发展理念；建设现代化产业体系，加快构建以国内大循环为主体、国内国际双循环相互促进的新发展格局。'
      },
      deepDerivation: {
        isSubjective: true,
        optionAnalysis: [],
        scoringPoints: [
          {
            pointTitle: '采分点一 · 有效市场与企业主体创新（约3分）',
            principle: '充分发挥市场在资源配置中的决定性作用，引导企业面向市场、以需求为导向，依靠科技进步与经营方式创新形成竞争优势。',
            materialAnalysis: '当地虽无羊毛资源，但商户在改革开放中敏锐“嗅”到商机，及时用机织装备代替传统手工“打毛衣”，精准顺应并满足国内外羊毛衫市场需求，实现资源优化配置。'
          },
          {
            pointTitle: '采分点二 · 有为政府履行经济职能与区域协调（约3分）',
            principle: '更好发挥政府作用，科学履行经济职能（制定实施发展战略与产业规划、优化公共服务与营商环境），坚持区域协调发展。',
            materialAnalysis: '该市政府立足杭嘉湖平原区位优势，积极对接长三角一体化国家战略，引导产业从家庭作坊转向临空产业园、从马路市场升级为集散中心与时尚古镇，突破资源禀赋制约。'
          },
          {
            pointTitle: '采分点三 · 政企协同、延链补链与数字赋能高质量发展（约3分）',
            principle: '贯彻创新、共享等新发展理念，建设现代化产业体系，发展数字经济与实体经济深度融合，促进产业规模化、集群化与协同共富发展。',
            materialAnalysis: '政府与企业协同发力推行“飞地抱团”“村村抱团”生产模式；建设直播基地及完整直播生态圈，贯通设计、原料、生产、销售全产业链条，增强产业核心竞争力。'
          },
          {
            pointTitle: '采分点四 · 构建双循环新发展格局与高水平开放（约2-3分）',
            principle: '加快构建以国内大循环为主体、国内国际双循环相互促进的新发展格局，坚持开放发展，主动拓展国际市场。',
            materialAnalysis: '打破地域原材料短板约束，面向国内与国际两个市场，实现年产超7亿件、产品销往全球20多个国家和地区、年成交额千亿元级的跨越。'
          }
        ],
        templateAndHotspot: '【《经济与社会》产业奇迹“无中生有”答题黄金模板】凡考查某一地区特色产业“从无到有、做大做强”，直接套用四维主干框架：①市场调节决定作用（商户敏感捕捉需求+技术升级）；②有为政府经济职能（战略对接+园区平台搭建）；③新发展理念+现代产业体系（集群/产业链/电商数字赋能/共富抱团）；④双循环+高水平开放（融入全球供应链）。'
      },
      confusableAndRelated: [
        { title: '经济主观题答“有效市场”与“有为政府”的规范表述', distinction: '切忌只写“政府干预经济”，必须规范写成“发挥市场在资源配置中的决定性作用，更好发挥政府作用，履行经济职能，推动有效市场与有为政府更好结合”。' },
        { title: '“无资源却成大产业”题眼本质', distinction: '打破“唯本地要素论”，依靠“区位＋市场需求敏锐＋现代产业分工与流通渠道”实现全国乃至全球范围要素配置，对应市场配置资源+产业链现代化。' }
      ]
    }
  },
  18: {
    manualNodeId: 'senior_politics_c9_i8', // 必修3 法治政府（附第2问 选必2 违约与侵权）
    politicsStudy: {
      problemBreaking: {
        module: '必修3《政治与法治》＋ 选择性必修2《法律与生活》',
        questionCategory: '双小问（意义分析 + 民事案例评析定责）综合题',
        coreSubject: '（1）党中央、国务院、湖北各级政府；（2）买方甲、卖方违约人乙、第三方损坏人丙',
        materialClues: '第(1)问抓住图示“中共中央决定 → 国务院《条例》 → 湖北探索”四全做法（全覆盖统筹、全周期合规、全链条智慧、全环节阳光）；第(2)问抓住“700元买球拍约定+100元定金+两天后乙打球被丙不小心损坏→无法交付”，切记不能把甲和乙的违约责任与乙和丙的侵权责任混淆！'
      },
      textbookTrace: {
        book: '统编版高中思想政治·必修3《政治与法治》＆选择性必修2《法律与生活》',
        unit: '必修3第三单元 第八课 ＆ 选必2第一单元 第三、四课',
        lesson: '第八课 法治中国建设 ＆ 第三课 订约履约/第四课 侵权责任',
        frame: '第二框 法治政府（权责法定/科学决策/智能高效/公开公正）＆ 违约定金罚则、不可抗力界定与过错侵权',
        approxPage: '统编版必修3第89-93页；选必2第28-36页',
        corePrinciples: '建设职能科学、权责法定、执法严明、公开公正、智能高效、廉洁诚信、人民满意的法治政府；合同有效履行时违约应承担违约责任，收受定金方违约须双倍返还，不可抗力指不能预见、不能避免且不能克服的客观情况；基于过错侵害他人财产权应当承担侵权责任，合同具有相对性。'
      },
      deepDerivation: {
        isSubjective: true,
        optionAnalysis: [],
        scoringPoints: [
          {
            pointTitle: '第(1)问采分点① · 坚持党的全面领导与权责法定法治保障（约3分）',
            principle: '坚持党的领导是中国特色社会主义最本质的特征，为法治政府建设提供根本政治保证；法治政府必须权责法定、依法行政。',
            materialAnalysis: '湖北依据中共中央《决定》与国务院《公平竞争审查条例》健全工作机制、省市县乡一盘棋全覆盖统筹，把党中央部署和行政法规落到实处，确保政府权力在法治轨道规范运行。'
          },
          {
            pointTitle: '第(1)问采分点② · 促进行政决策科学化、民主化、法治化（约2分）',
            principle: '依法推进政府科学决策、民主决策、依法决策，严格规范行政决策程序。',
            materialAnalysis: '实行“全周期合规审查”，将公平竞争审查嵌入政府决策必要环节与办文必经程序，健全跨区与自我审查，预防权力任性与不当行政干预市场。'
          },
          {
            pointTitle: '第(1)问采分点③ · 打造智能高效、公开公正的法治政府（约3分）',
            principle: '运用互联网大数据人工智能提升行政效能，建设智能高效政府；全面推进政务公开，建设公开公正政府以维护公平正义与政府公信力。',
            materialAnalysis: '推行“AI+专家+监管部门”三重全链条智慧审查提升审查效率；设立监测站点并面向社会公开审查及第三方评估情况，保障公民知情权与监督权。'
          },
          {
            pointTitle: '第(2)问采分点④ · 评析甲对乙的主张：合理（合同违约 + 定金罚则 + 非不可抗力）（约4分）',
            principle: '依法成立的合同受法律保护，违约方须承担违约责任；收受定金的一方不履行债务导致合同目的不能实现的，应当双倍返还定金；不可抗力须同时满足不能预见、不能避免且不能克服，第三人原因致违约不属不可抗力。',
            materialAnalysis: '甲乙达成买卖约定且甲已付100元定金，合同合法有效；乙在交付前仍擅自使用球拍致其被丙损坏而无法按约交付，构成违约，乙所称丙损坏属不可抗力不成立，故甲要求乙双倍返还定金（共200元）合法合理。'
          },
          {
            pointTitle: '第(2)问采分点⑤ · 评析甲对丙的主张：不合理（合同相对性 & 球拍所有权尚未转移）（约4分）',
            principle: '动产所有权自交付时转移；合同关系具有相对性，原则上合同只约束缔约双方；行为人因过错侵害他人民事权益应向权利人承担侵权责任。',
            materialAnalysis: '球拍尚未交付给甲，所有权仍归乙所有，丙不小心打坏球拍侵犯的是“乙的财产权”而非甲的物权，且甲丙之间无直接合同关系。因此甲无权直接要求丙赔偿损失，丙应向乙承担侵权责任（甲只可依法要求乙承担违约责任，再由乙向丙追偿）。'
          }
        ],
        templateAndHotspot: '【第(1)(2)双问解题锦囊】① 法治政府固定对标六大特征：“职能科学、权责法定、执法严明、公开公正、智能高效、廉洁诚信”，看材料数字技术对应“智能高效”、信息公示对应“公开公正”、纳入办文必经程序对应“依法科学决策”、全覆盖分工对应“权责法定”。② 法律案例遇三方三角纠纷（甲-乙-丙），先定“所有权转移否（动产看交付）”、再定“合同相对性（谁和谁签合同谁担违约责任）”，绝不跨过合同主体直接向第三人索赔训练费！'
      },
      confusableAndRelated: [
        { title: '不可抗力 vs 第三人过错导致违约', distinction: '自然灾害（地震洪水等）才是典型不可抗力；乙自己使用期间被队友丙弄坏，完全属于违约方乙应当承担的商业/管理风险，乙先向甲承担违约责任后再向丙追赔。' },
        { title: '动产物权转移时间点 vs 合同成立时间点', distinction: '动产买卖合同自双方意思表示一致时生效，但球拍所有权自“交付时”才转移！交付前损坏的物权受侵害人是原物主乙。' }
      ]
    }
  },
  19: {
    manualNodeId: 'senior_politics_c14_i19', // 选必1 贡献中国智慧构建新型国际关系
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修1《当代国际政治与经济》',
        questionCategory: '核心内涵阐述题 · 构建新型国际关系的中国智慧',
        coreSubject: '中国（推动全球治理与新型国际关系的负责任大国）',
        materialClues: '围绕“中国桥”意象逐句解码四种“桥”：①基础设施“硬联通”桥（中马、克罗地亚佩列沙茨、莫桑比克马普托大桥等）；②文化动漫与现代产业“软连接”桥（悟空哪吒突破次元壁 + 家电新能源汽车世界产业链）；③安全破冰桥（全球安全倡议跨越冷战零和思维）；④外交劝和桥（促成伊沙和解谈判桌），展现“命运与共”新画卷。'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修1《当代国际政治与经济》',
        unit: '第二单元 世界多极化 ＆ 第三单元 经济全球化',
        lesson: '第四课 和平与发展 ＆ 第五课 中国的外交（第二框 构建人类命运共同体）',
        frame: '构建相互尊重、公平正义、合作共赢的新型国际关系 / 人类命运共同体的“五个坚持”与全球三大倡议',
        approxPage: '统编版选必1第35-41页、第46-52页',
        corePrinciples: '中国主张构建相互尊重、公平正义、合作共赢的新型国际关系；奉行独立自主的和平外交政策（维护世界和平、促进共同发展）；秉持共商共建共享全球治理观与人类命运共同体理念，反对霸权主义、冷战思维与零和博弈，以共建“一带一路”和全球发展/安全/文明倡议推动世界和平与发展。'
      },
      deepDerivation: {
        isSubjective: true,
        optionAnalysis: [],
        scoringPoints: [
          {
            pointTitle: '采分点一 · 共商共建共享全球治理观与“硬联通”促进共同繁荣（约3分）',
            principle: '秉持共商共建共享的全球治理观，推动经济全球化朝着更加开放、包容、普惠、平衡、共赢的方向发展，夯实互利合作共赢的物质基础。',
            materialAnalysis: '从宋代洛阳桥到现代中国承建中马友谊大桥、佩列沙茨大桥等海外基建，打通当地交通与经贸阻隔，以基础设施“硬联通”促民心“心联通”，增进各国人民福祉与共同利益。'
          },
          {
            pointTitle: '采分点二 · 文明交流互鉴与优势互补，打破隔阂与壁垒（约3分）',
            principle: '尊重世界文明多样性，以文明交流超越文明隔阂、文明互鉴超越文明冲突，携手打造安全稳定互利的全球产供链合作网络。',
            materialAnalysis: '悟空、哪吒等中国数字文创与家电、新能源汽车走向世界，在人文心灵共鸣与高水平产业链融合中连接各国人民，凝聚互信合作共识。'
          },
          {
            pointTitle: '采分点三 · 践行多边主义与全球安全倡议，反对冷战零和思维（约3分）',
            principle: '坚持独立自主的和平外交政策与共同、综合、合作、可持续的安全观，反对霸权主义、强权政治和冷战零和思维，推动国际关系民主化。',
            materialAnalysis: '以“全球安全倡议”为思想桥梁，摒弃集团对抗与零和博弈障碍，倡导各国相互尊重、平等相待、共担安全责任，筑牢普遍安全根基。'
          },
          {
            pointTitle: '采分点四 · 劝和促谈担当与践行人类命运共同体理念（约3分）',
            principle: '中国是维护世界和平与稳定的积极因素和坚定力量，主张通过对话协商以和平方式解决国际争端，积极推动构建人类命运共同体。',
            materialAnalysis: '积极为伊沙和解搭建谈判桥梁，拉近冲突双方距离、展现大国和平担当，向世界生动铺展“命运与共”的新型国际关系画卷。'
          }
        ],
        templateAndHotspot: '【选必1“中国智慧/中国方案”高频材料映射表】遇基建/进博/一带一路＝共商共建共享＋开放包容普惠平衡共赢；遇文化IP出海＝文明交流互鉴（全球文明倡议）；遇全球安全倡议/谈判斡旋＝和平共处原则＋独立自主和平外交政策＋坚持对话协商解决争端＋构建人类命运共同体！'
      },
      confusableAndRelated: [
        { title: '新型国际关系内核 vs 人类命运共同体五维度', distinction: '新型国际关系核心在“相互尊重、公平正义、合作共赢”（拒绝冷战零和）；人类命运共同体对应政治/安全/经济/文化/生态“五个坚持”。题干4句话正好经济(1-2)+文化(2)+安全(3)+政治和平斡旋(4)全覆盖！' },
        { title: '“中国智慧”切忌空喊口号', distinction: '必结合具体桥梁实例（如伊沙和解→劝和促谈；中马大桥→基建互联互通；悟空哪吒→文化出海），方能拿满材料分析分。' }
      ]
    }
  },
  20: {
    manualNodeId: 'senior_politics_c24_i11', // 选必3 逆向思维的含义（附第2问 必修4 探究世界的本质）
    politicsStudy: {
      problemBreaking: {
        module: '选择性必修3《逻辑与思维》＋ 必修4《哲学与文化》',
        questionCategory: '双小问（特定逻辑知识依据 + 限字数哲学主题短文）探究题',
        coreSubject: '几代朱鹮保护者与陕西当地保护区决策者、濒危物种朱鹮与生态环境',
        materialClues: '审透“飞走→飞回”逆转过程：保护区设立之初按常规“人鸟物理隔离（避开人类干扰）”一味把村落迁出5公里之外，结果稻田河滩消失、朱鹮反而跟着村庄飞走；后来逆转思路，“不隔离而是协同共生（鹮田一分、稻鱼共生，在人类稻田中留出一分田投放鱼虾）”，朱鹮又飞回来了！'
      },
      textbookTrace: {
        book: '统编版高中思想政治·选择性必修3《逻辑与思维》＆必修4《哲学与文化》',
        unit: '选必3第四单元 第十二课 ＆ 必修4第一单元 第二课',
        lesson: '第十二课 创新思维要多路探索 ＆ 第二课 探究世界的本质',
        frame: '第三框 逆向思维的含义与作用 ＆ 规律客观性与正确发挥主观能动性（一切从实际出发）',
        approxPage: '统编版选必3第111-113页；必修4第17-26页',
        corePrinciples: '逆向思维是人们从过去所把握的事物原理的反面、构成要素的反面、功能结构的反面等，去思考、去求索，以实现创新的目的；自然界是物质的，规律是客观的，要求我们尊重客观规律、按规律办事，把发挥主观能动性与尊重客观规律结合起来，坚持一切从实际出发、实事求是。'
      },
      deepDerivation: {
        isSubjective: true,
        optionAnalysis: [],
        scoringPoints: [
          {
            pointTitle: '第(1)问采分点① · 精准界定“逆向思维的含义”（约3分）',
            principle: '逆向思维就是反向求索（反向法），是人们从过去所把握的事物原理的反面、构成要素的反面、功能结构的反面等去思考、去求索，以实现创新的目的（事物具有复杂多样的相反相成性质）。',
            materialAnalysis: '朱鹮与人类生存活动之间既存在相互干扰的一面，也存在依托人类稻田河滩提供鱼虾食物的共生依存一面，具备正向保护与反向协同双重关系属性。'
          },
          {
            pointTitle: '第(1)问采分点② · 正向隔离失效 vs 反向协同共生的思路依据（约4分）',
            principle: '合理转换思维视角进行反向思考，克服正向思维僵化带来的无效困境，寻找新解决方案。',
            materialAnalysis: '当地最初只按“避免人类干扰朱鹮”的正向思维不断远迁村落，结果切断了朱鹮觅食所需的稻田与小鱼小虾，适得其反；及时转向反向思维，顺应朱鹮觅食区域与人类耕作区重合特征，实施“鹮田一分”“稻鱼共生”，既满足人类耕作又保障朱鹮食物，让朱鹮重新飞回。'
          },
          {
            pointTitle: '第(2)问采分点③ · 180字以内短文写作核心点（尊重物质规律+主观能动性）（约6分）',
            principle: '自然界是客观的、物质决定意识；规律是客观的、不以人的意志为转移；要尊重自然、顺应自然，把发挥主观能动性与尊重客观规律统一起来，坚持一切从实际出发。',
            materialAnalysis: '示范短文（约145字，严格≤180字上限）：“自然界是物质的，规律具有客观性。早期保护朱鹮仅凭主观意愿盲目远迁村落，忽视朱鹮依托稻田觅食的生态习性与规律，导致保护受挫。后来当地一切从实际出发，尊重自然规律，实施‘鹮田一分’等创新举措，把发挥主观能动性与尊重客观规律结合起来，实现了保护鸟类与农业生产的良性互动、人与自然和谐共生。”'
          }
        ],
        templateAndHotspot: '【限字数政治微写作评分三关】①审限定知识（只答“探究世界的本质”＝唯物论：物质客观性、规律客观性、意识能动性、实事求是，绝对不能混入矛盾/认识论）；②扣主题鲜明观点；③严卡字数上限（如不超过180字通常标点也算字数，控制在130~165字最安全）。'
      },
      confusableAndRelated: [
        { title: '【超级高频审题避雷】“探究世界的本质” vs “把握世界的规律”', distinction: '第二课《探究世界的本质》专指“辩证唯物论”（物质、意识、客观规律、主观能动性、实事求是）；第三课《把握世界的规律》才是“唯物辩证法”（联系、发展、矛盾）。第(2)问只限定“探究世界的本质”，答矛盾或实践会跑题失分！' },
        { title: '逆向思维的具体方法 vs 正逆互补', distinction: '由“隔离人类”转为“人类稻田留一分养鱼虾共生”，典型属于从“事物存在结构及功能反面”作转换思考，而非盲目全盘否定正向目标（保护朱鹮目标未变）。' }
      ]
    }
  }
};

// 第五板块【相关需背诵知识总结】精准补充（紧扣统编版七册教材主干原理与高频必背金句）
const HUBEI_2025_RECITATION = {
  1: [
    { title: '必背金句 1 · 新时代我国基本国情的“变与不变”（必修1 第四课）', content: '我国社会主要矛盾已经转化为**人民日益增长的美好生活需要和不平衡不充分的发展之间的矛盾**；但我国**仍处于并将长期处于社会主义初级阶段的基本国情没有变**，我国是**世界最大发展中国家的国际地位没有变**。' },
    { title: '必背原理 2 · 我国社会保障的核心功能（必修2 第四课）', content: '社会保障作为**“社会减震器”**，通过**国民收入再分配**调节不同社会群体之间的利益关系，保障社会成员基本生活权利、维护社会公平正义、促进**共享改革发展成果与共同富裕**；社会保险是我国社会保障体系的**核心**。' }
  ],
  2: [
    { title: '必背原理 1 · 农业农村优先发展与粮食安全（必修2 第三课）', content: '全面建设社会主义现代化国家，最艰巨最繁重的任务仍然在农村；要坚持**农业农村优先发展**，夯实**粮食安全根基**，加快建设**农业强国**，牢牢把住**粮食安全主动权**，确保中国人的饭碗任何时候都牢牢端在自己手中。' },
    { title: '必背定位 2 · 国民经济各部门的教材规范定性', content: '**农业**是国民经济的**基础**（基础性地位）；**制造业/实体经济**是立国之本、强国之基，是一国经济的立身之本；**国有经济**控制国民经济命脉，对经济发展起**主导作用**。' }
  ],
  3: [
    { title: '必背思想 1 · 坚持以人民为中心的发展思想（必修2 第三课）', content: '坚持以人民为中心的发展思想，就要做到**发展为了人民、发展依靠人民、发展成果由人民共享**，把**增进人民福祉、促进人的全面发展**作为发展的出发点和落脚点。' },
    { title: '必背传导 2 · 积极财政支出“投资于人”的经济意义（必修2 第二、三课）', content: '国家加大教育、就业、卫生健康等民生领域**财政支出结构优化**，有利于**提升人力资本素质、稳定居民收入预期、减轻家庭生活负担**，进而**扩大内需、释放消费潜能**，形成**民生改善与经济增长良性循环**。' }
  ],
  4: [
    { title: '必背原理 1 · 新事物的判断标准（必修4 第三课）', content: '唯物辩证法认为，发展的实质是事物的前进和上升，是**新事物的产生和旧事物的灭亡**；判断新旧事物的唯一客观标准是**是否符合客观规律、有没有强大的生命力和远大的发展前途**，绝不能以**出现时间的先后**或形式新奇作判断标准。' },
    { title: '必背原理 2 · 价值判断与价值选择的三大特征（必修4 第六课）', content: '人们的**价值判断和价值选择**具有**社会历史性**（随时间时代条件变化而变化）、**主体差异性**（因社会地位、需要立场不同而因人而异）和**阶级性**；作出正确价值判断和价值选择必须**遵循社会发展客观规律**、**自觉站在最广大人民的立场上**。' }
  ],
  5: [
    { title: '必背原理 1 · 推进高水平对外开放（选必1 第七课）', content: '开放是当代中国的鲜明标识，我国奉行互利共赢的开放战略，推进**高水平对外开放**，推动**货物贸易优化升级与数字服务贸易创新发展**，既为中国发展注入强大动力，又为**世界经济增长作出重要贡献**。' },
    { title: '必背红线 2 · 尊重世界文化多样性的规范表达（必修4 第八课）', content: '面对世界文化多样性，正确的态度是**在坚持各民族平等的基础上，尊重差异，理解个性，既要认同本民族文化，又要尊重其他民族文化**，相互借鉴，求同存异，共同促进人类文明繁荣进步（切记：对外国/他民族文化绝不用“认同”二字）。' }
  ],
  6: [
    { title: '必背基石 1 · 国际关系的决定性因素（选必1 第三课）', content: '**维护国家利益是主权国家对外活动的出发点和落脚点**；国家间的**共同利益是国家合作的基础**，而**利益对立则是引起国家冲突的根源**；我国在维护自身利益的同时，兼顾他国合理关切，在谋求本国发展中促进各国共同发展。' },
    { title: '必背方针 2 · 我国独立自主的和平外交政策（选必1 第五课）', content: '我国奉行**独立自主的和平外交政策**：**独立自主**是我国外交政策的基本立场；**维护世界和平、促进共同发展**是宗旨；**维护我国的主权、安全和发展利益，促进世界的和平与发展**是基本目标；**和平共处五项原则**是我国对外关系的基本准则。' }
  ],
  7: [
    { title: '必背体系 1 · 坚持总体国家安全观（选必1 第二课）', content: '坚持总体国家安全观，必须**以人民安全为宗旨、以政治安全为根本、以经济安全为基础、以军事科技文化社会安全为保障、以促进国际安全为依托**，统筹**外部安全与内部安全**、国土安全与国民安全，维护国家主权、安全、发展利益。' },
    { title: '必背职能 2 · 人民民主专政的国家职能（必修3 第四课）', content: '我国的国家职能与人民民主专政的国体相适应，**对内职能主要是维护国家稳定、促进社会发展**（依法打击各类违法犯罪活动）；**对外职能主要是防御外来侵略，保卫国家安全**。' }
  ],
  8: [
    { title: '必背制度 1 · 人民代表大会与专门委员会（必修3 第五课）', content: '**人民代表大会**是我国的国家权力机关，地方各级人大及常委会依法享有**地方立法权、决定权、任免权、监督权**；全国和地方人大设立**专门委员会**，在人大及其常委会领导下**研究、审议和拟订有关议案**。' },
    { title: '必背关系 2 · 人民政协与民族团结核心表述（必修3 第六课）', content: '**中国人民政治协商会议**是中国共产党领导的多党合作和政治协商的**重要机构**，履行**政治协商、民主监督和参政议政**职能；我国始终坚持**民族平等、民族团结、各民族共同繁荣**的方针，**铸牢中华民族共同体意识**。' }
  ],
  9: [
    { title: '必背论断 1 · 党始终走在时代前列的法宝与根本遵循（必修3 第二、三课）', content: '中国共产党之所以能够始终走在时代前列、永葆生机活力，关键法宝在于坚持**解放思想、实事求是、与时俱进、求真务实**；**习近平新时代中国特色社会主义思想**是当代中国马克思主义、二十一世纪马克思主义，为新时代党和国家事业发展提供了**根本遵循和行动指南**。' },
    { title: '必背精神 2 · 弘扬伟大民族精神与中国共产党人精神谱系（必修4 第七课）', content: '以**爱国主义为核心的团结统一、爱好和平、勤劳勇敢、自强不息**的伟大民族精神，与以**改革创新为核心的时代精神**相辅相成；包括遵义会议精神在内的中国共产党人精神谱系，是**中华民族精神和时代精神的生动体现和重要组成部分**，为民族复兴提供强大精神动力。' }
  ],
  10: [
    { title: '必背法条 1 · 无过错侵权责任与责任承担方式（选必2 第四课）', content: '法律规定**无过错侵权责任**的（如**饲养的动物造成他人损害**、产品缺陷致损、环境污染等），**不论行为人有无过错，只要损害了他人合法民事权益，均应承担侵权责任**；侵权责任承担方式包括**停止侵害、排除妨碍、消除危险、返还财产、恢复原状、赔偿损失、赔礼道歉**等，应依据侵权状态是否仍在持续精准选用。' },
    { title: '必背规则 2 · 民事诉讼举证原则与诉讼调解（选必2 第九、十课）', content: '民事诉讼实行**“谁主张，谁举证”**的举证原则，当事人对自己提出的主张有责任提供证据（法定举证责任倒置除外）；**法院调解**贯穿民事诉讼审理过程，经双方签收的**人民法院调解书与生效判决书具有同等法律效力**。' }
  ],
  11: [
    { title: '必背法条 1 · 不正当竞争“混淆行为”与消费者权益保护（选必2 第八课）', content: '经营者不得实施**混淆行为**（如**擅自使用与他人有一定影响的商品名称、包装、装潢等相同或者近似的标识**，引人误认为是他人商品）；经营者侵害消费者安全权、知情权等权益时，消费者可通过**与经营者协商和解、请求消费者协会或调解组织调解、向有关行政部门投诉、提请仲裁（须有仲裁协议）或向人民法院提起诉讼**等途径维权。' },
    { title: '必背条件 2 · 商事仲裁与劳动仲裁的启动前提（选必2 第九课）', content: '适用**商事仲裁**解决平等主体间合同或其他财产权益纠纷，**必须以双方自愿订立的有效仲裁协议为前提**，且遵循**或裁或审、一裁终局**制度；无仲裁协议则不能单方强行申请商事仲裁。' }
  ],
  12: [
    { title: '必背规则 1 · 性质判断换位推理（选必3 第六课）', content: '换位推理三大准则：**不改变前提判断的联项**；**将前提判断的主项和谓项的位置互换**；**在前提中不周延的项，换位后也不能周延**。常见结论：**SAP（全称肯定）→ PIS（特称肯定）**；**SEP ↔ PES**；**SIP ↔ PIS**；**SOP（特称否定）不能直接换位**！' },
    { title: '必背规则 2 · 三段论演绎推理四大基本规则（选必3 第六课）', content: '一个形式结构正确的三段论只能有**三个不同的项**（防“四概念”错误）；**中项在前提中至少周延一次**；**前提中不周延的项在结论中不得周延**；**两个否定的前提不能必然推出结论**（结论为否定，当且仅当两前提中有一个为否定）。' }
  ],
  13: [
    { title: '必背规则 1 · 必要条件假言判断等价句式与推理规则（选必3 第六课）', content: '**“只有 P，才 Q”**与**“除非 P，否则不 Q”**等价，都表达**必要条件假言判断**（P 是前件，Q 是后件，即无 P 必无 Q）。其有效推理式仅有两条：**否定前件式（¬P → ¬Q）**和**肯定后件式（Q → P）**；而“肯定前件”和“否定后件”均属无效推理式！' },
    { title: '必背规则 2 · 排中律与逆向选择题审题准则', content: '**排中律（“A 或者非 A”）**要求在同一时间、从同一方面、对同一对象形成的两个互相矛盾的思想不能同假，必有一真；解“不必然为真”类逆向逻辑题时，只需找到一种**与题干前提不矛盾且能使选项为假的反例情境**即可秒选。' }
  ],
  14: [
    { title: '必背原理 1 · 掌握系统优化的方法（必修4 第三课）', content: '系统是由相互联系和相互作用的诸要素构成的统一整体，具有**整体性、有序性和内部结构的优化趋向**；我们应当树立全局观念，**掌握系统优化的方法**，用**综合的思维方法**认识事物，通过调整优化内部结构要素组合，实现**整体功能大于部分功能之和**的理想效果。' },
    { title: '必背原理 2 · 实践是认识的基础与矛盾转化条件（必修4 第三、四课）', content: '**实践决定认识**，实践是认识的来源和**认识发展的动力**（实践提出新问题、产生新需要，推动人们探索研究和创新）；矛盾双方在一定**客观和主观条件**下相互转化，“善于分析矛盾”不能脱离具体条件单独作为转化的前提。' }
  ],
  15: [
    { title: '必背原理 1 · 文化与经济、政治的关系（必修4 第七课）', content: '**经济是基础，政治是经济的集中表现，文化是经济和政治的反映**；一定的文化由**一定的经济、政治所决定**，又反作用于一定的经济、政治，给予经济、政治以重大影响（注：并非所有文化都起促进作用，只有**先进、健康的优秀文化**才能促进社会进步与人的全面发展）。' },
    { title: '必背原理 2 · 文化的民族性与世界性（必修4 第八课）', content: '**民族文化是一个民族区别于其他民族的独特标识**，起着维系社会生活、维持社会稳定、激发民族创造力和凝聚力的重要作用；**文化既是民族的，又是世界的**，各民族丰富多彩的文化共同构成了世界文化的多样性与百花园。' }
  ],
  16: [
    { title: '必背原理 1 · 坚持辩证的否定观（选必3 第十课 / 必修4 第三课）', content: '辩证的否定具有**肯定与否定的双重性**，实质是**“扬弃”**，即**既克服又保留**（克服旧事物中过时的消极内容，保留其中积极合理的因素并增添新内容）；不能作简单肯定一切或简单否定一切。' },
    { title: '必背方法 2 · 联想思维的含义与特征（选必3 第十一课）', content: '**联想思维**是将记忆中对不同事物的认识进行**联结与思考**的思维活动，具有**跨越的联结性**和**非逻辑制约的畅想性**；**迁移**和**想象**是展开联想、推动跨界科技与文化创新的重要思维方式。' }
  ],
  17: [
    { title: '必背大题模板 1 · 《经济与社会》产业发展类“有效市场 + 有为政府”（必修2 第二课）', content: '充分发挥**市场在资源配置中的决定性作用**（通过价格、供求、竞争机制优化资源配置，引导企业面向市场创新）；**更好发挥政府作用**，科学履行经济职能，通过**战略规划、政策引导与营商环境优化**推动**有效市场和有为政府更好结合**。' },
    { title: '必背大题模板 2 · 贯彻新发展理念与构建新发展格局（必修2 第三课）', content: '坚持**创新、协调、绿色、开放、共享**新发展理念，大力推进**实体经济与数字经济深度融合**，推动产业**规模化、集群化、全产业链现代化**升级；加快构建以**国内大循环为主体、国内国际双循环相互促进的新发展格局**，推进高水平对外开放。' }
  ],
  18: [
    { title: '必背大题模板 1 · 建设法治政府的内涵与要求（必修3 第八课）', content: '坚持**党的全面领导**为法治政府建设提供根本政治保证；着力建设**职能科学、权责法定、执法严明、公开公正、智能高效、廉洁诚信、人民满意的法治政府**，坚持**科学决策、民主决策、依法决策**，推进政务公开并运用数字技术赋能高效治理。' },
    { title: '必背法条金句 2 · 合同违约、定金罚则、不可抗力与动产物权（选必2 第二、三、四课）', content: '依法成立的合同具有法律约束力，违约方须承担**继续履行、采取补救措施、赔偿损失、违约金或定金罚则（收受定金方违约须双倍返还）**；**不可抗力**是指**不能预见、不能避免且不能克服的客观情况**；**动产所有权自交付时转移**，且**合同具有相对性**，仅约束合同双方当事人。' }
  ],
  19: [
    { title: '必背大题模板 1 · 构建新型国际关系与人类命运共同体（选必1 第四、五课）', content: '推动建设**相互尊重、公平正义、合作共赢**的新型国际关系；坚持**独立自主的和平外交政策**，践行**共商共建共享的全球治理观**，倡导**全人类共同价值**，践行**全球发展倡议、全球安全倡议、全球文明倡议**，积极推动**构建人类命运共同体**。' },
    { title: '必背金句 2 · 中国在国际事务中的责任担当（选必1 第五、七课）', content: '中国坚持走**和平发展道路**，坚定维护**多边主义**，反对霸权主义、强权政治与冷战零和思维，积极推动**经济全球化朝着更加开放、包容、普惠、平衡、共赢的方向发展**，通过**对话协商、劝和促谈**为解决国际争端贡献**中国智慧与中国方案**。' }
  ],
  20: [
    { title: '必背原理 1 · 逆向思维的含义与正逆互补（选必3 第十二课）', content: '**逆向思维（反向求索 / 反向法）**，是人们从过去所把握的**事物原理的反面、构成要素的反面、功能结构的反面**等去思考、去求索，以实现创新的目的；要正确认识和运用逆向思维，实现**正逆互补、携手共进**。' },
    { title: '必背原理 2 · 辩证唯物论核心原理（必修4 第二课《探究世界的本质》）', content: '**自然界是客观的（物质的）**，**规律是客观的、普遍的，不以人的意志为转移**；人可以在认识和把握规律的基础上**正确发挥主观能动性**，把**尊重客观规律和发挥主观能动性有机结合起来**，坚持**一切从实际出发，实事求是**，实现人与自然和谐共生。' }
  ]
};

function escSqlStr(str) {
  return `'${String(str ?? '').replace(/'/g, "''")}'`;
}

async function main() {
  const rawArr = JSON.parse(fs.readFileSync(RAW_JSON_PATH, 'utf8'));
  if (!Array.isArray(rawArr) || rawArr.length !== 20) {
    throw new Error(`期望 2025 湖北卷包含 20 题，实际仅 ${rawArr?.length || 0} 题`);
  }

  const outItems = [];
  const bookCountMap = {};

  for (let i = 0; i < rawArr.length; i++) {
    const raw = rawArr[i];
    const qNo = Number(raw.question_number || (i + 1));
    const curated = CURATED_HUBEI_2025[qNo];
    if (!curated) throw new Error(`缺少第 ${qNo} 题的旗舰解析配置`);

    const node = findManualNodeById(curated.manualNodeId);
    if (!node || node.nodeId !== curated.manualNodeId) {
      throw new Error(`第 ${qNo} 题手册节点不存在: ${curated.manualNodeId}`);
    }

    const rawStem = String(raw.stem || '').trim();
    const qType = raw.question_type === '选择' ? '选择' : '解答';
    const { cleanStem, options } = qType === '选择'
      ? splitMcqStemAndOptions(rawStem)
      : { cleanStem: rawStem, options: [] };

    if (qType === '选择' && options.length !== 4) {
      throw new Error(`第 ${qNo} 题选择题未成功拆分出 4 个选项 (实际 ${options.length})`);
    }

    const curatedWithRecite = {
      ...curated.politicsStudy,
      recitationSummary: HUBEI_2025_RECITATION[qNo] || curated.politicsStudy.recitationSummary || []
    };
    const normStudy = normalizePoliticsStudyPayload(curatedWithRecite);
    const enrichedAnalysis = buildSummaryAnalysis(normStudy);
    const svgToSave = qNo === 15 ? Q15_NIANHUA_SVG : String(raw.diagramSvg || '');

    const qId = `pol_2025_hubei_q${String(qNo).padStart(2, '0')}`;
    const candidateRow = {
      q_id: qId,
      stage: 'senior',
      subject_key: 'politics',
      manual_node_id: curated.manualNodeId,
      difficulty: ['基础', '中等', '压轴'].includes(raw.difficulty) ? raw.difficulty : '中等',
      question_type: qType,
      stem_text: cleanStem,
      options_json: JSON.stringify(options),
      answer_text: String(raw.answer || '').trim(),
      analysis_text: enrichedAnalysis,
      diagram_svg: svgToSave,
      image_url: '',
      source_file_name: SOURCE_FILE_NAME,
      paper_year: PAPER_YEAR,
      paper_region: PAPER_REGION,
      politics_study_json: JSON.stringify(normStudy),
      text_hash: crypto.createHash('sha256').update(cleanStem).digest('hex').slice(0, 32),
      semantic_sig: `${PAPER_YEAR}_${PAPER_REGION}_q${qNo}_${curated.manualNodeId}`,
      is_variant: 0,
      review_status: 'approved'
    };

    const gate = validateQuestionQualityGate(candidateRow, { requirePoliticsEnrichment: true });
    const richGate = inspectSeniorPoliticsEnrichmentQuality(candidateRow);
    if (!gate.ok || !richGate.pass) {
      throw new Error(`第 ${qNo} 题未通过质量门禁: ${[...gate.reasons, ...richGate.reasons].join('；')}`);
    }

    const chars = computePoliticsStudyCharCount(normStudy);
    const grp = node.chapterGroup || '其他';
    bookCountMap[grp] = (bookCountMap[grp] || 0) + 1;
    outItems.push({
      qNo,
      qId,
      manualNodeId: curated.manualNodeId,
      chapterGroup: grp,
      nodeTitle: node.title,
      questionType: qType,
      difficulty: candidateRow.difficulty,
      chars,
      svgLen: svgToSave.length,
      row: candidateRow
    });
    console.log(`✓ Q${String(qNo).padStart(2, '0')} [${qType}/${candidateRow.difficulty}] -> ${curated.manualNodeId} (${grp}) · 四维字数=${chars} · SVG=${svgToSave.length}`);
  }

  console.log('\n统编版七册新教材分布统计:', bookCountMap);
  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify({
    paper: SOURCE_FILE_NAME,
    year: PAPER_YEAR,
    region: PAPER_REGION,
    total: outItems.length,
    bookBreakdown: bookCountMap,
    items: outItems.map(x => ({
      ...x.row,
      chapterGroup: x.chapterGroup,
      nodeTitle: x.nodeTitle
    }))
  }, null, 2), 'utf8');
  console.log(`已写出结构化样板 JSON: ${OUT_JSON_PATH}`);

  if (process.argv.includes('--apply-remote')) {
    console.log('\n正在写入远程 Cloudflare D1 (mingshi-planning-db)...');
    // 先精准删除所有早期不合格/未精修/非旗舰的高中政治存量题，严格保留并升级 20 道 2025 湖北卷合格样本
    const preSql = [
      "DELETE FROM question_bank WHERE stage = 'senior' AND subject_key = 'politics' AND q_id NOT LIKE 'pol_2025_hubei_q%';"
    ].join('\n');
    const preSqlPath = path.resolve('output/exam-json/_tmp_pol_pre.sql');
    fs.writeFileSync(preSqlPath, preSql, 'utf8');
    console.log('清理 D1 早期不合格高中政治旧题（严格保留 20 题 pol_2025_hubei_q*）...');
    execFileSync(process.execPath, [WRANGLER_JS, 'd1', 'execute', 'mingshi-planning-db', '--remote', '--file', preSqlPath], { stdio: 'inherit' });

    // 分 5 题一批执行 INSERT ... ON CONFLICT DO UPDATE，确保单批体积可控
    for (let i = 0; i < outItems.length; i += 4) {
      const slice = outItems.slice(i, i + 4);
      const stmts = slice.map(it => {
        const r = it.row;
        return `INSERT INTO question_bank (
          q_id, stage, subject_key, manual_node_id, difficulty, question_type,
          stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
          source_file_name, paper_year, paper_region, politics_study_json,
          text_hash, semantic_sig, is_variant, review_status
        ) VALUES (
          ${escSqlStr(r.q_id)}, 'senior', 'politics', ${escSqlStr(r.manual_node_id)}, ${escSqlStr(r.difficulty)}, ${escSqlStr(r.question_type)},
          ${escSqlStr(r.stem_text)}, ${escSqlStr(r.options_json)}, ${escSqlStr(r.answer_text)}, ${escSqlStr(r.analysis_text)}, ${escSqlStr(r.diagram_svg)}, '',
          ${escSqlStr(r.source_file_name)}, ${escSqlStr(r.paper_year)}, ${escSqlStr(r.paper_region)}, ${escSqlStr(r.politics_study_json)},
          ${escSqlStr(r.text_hash)}, ${escSqlStr(r.semantic_sig)}, 0, 'approved'
        ) ON CONFLICT(q_id) DO UPDATE SET
          manual_node_id = excluded.manual_node_id,
          difficulty = excluded.difficulty,
          question_type = excluded.question_type,
          stem_text = excluded.stem_text,
          options_json = excluded.options_json,
          answer_text = excluded.answer_text,
          analysis_text = excluded.analysis_text,
          diagram_svg = excluded.diagram_svg,
          source_file_name = excluded.source_file_name,
          paper_year = excluded.paper_year,
          paper_region = excluded.paper_region,
          politics_study_json = excluded.politics_study_json,
          review_status = 'approved';`;
      }).join('\n');
      const tmpPath = path.resolve(`output/exam-json/_tmp_pol_batch_${i}.sql`);
      fs.writeFileSync(tmpPath, stmts, 'utf8');
      console.log(`执行写入批次 ${i + 1}~${i + slice.length}...`);
      execFileSync(process.execPath, [WRANGLER_JS, 'd1', 'execute', 'mingshi-planning-db', '--remote', '--file', tmpPath], { stdio: 'inherit' });
      try { fs.unlinkSync(tmpPath); } catch (_) {}
    }
    try { fs.unlinkSync(preSqlPath); } catch (_) {}
    console.log('✅ 2025年高考湖北卷·政治（20题完整样本）已全部通过门禁并写入远程 D1！');
  }
}

main().catch(err => {
  console.error('❌ 脚本执行失败:', err);
  process.exit(1);
});
