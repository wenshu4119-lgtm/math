import { createHash } from 'node:crypto';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { geographyFlowSvg } from './geo-diagrams.mjs';
import { historyTimelineFor } from './history-timelines.mjs';

export const SERIES = 'art_hubei_hg_v1';
export const SUBJECT = Object.freeze({
  hist: { label:'高中历史', stem:'history', choices:16, written:4, writtenMarks:52 },
  geo: { label:'高中地理', stem:'geography', choices:15, written:3, writtenMarks:55 }
});
const alphabet = ['A','B','C','D'];
const rotateIndex = (paper, number) => (paper * 3 + number * 5 + Math.trunc(number/4)) % 4;
const pad = value => String(value).padStart(2,'0');
const join = (values, separator = ' · ') => values.filter(Boolean).join(separator);
const compact = value => String(value || '').trim();
const sentences = values => values.map(value => compact(value).replace(/[。；]+$/,'')).filter(Boolean).join('；') + '。';
const digest = value => createHash('sha256').update(value.normalize('NFKC').replace(/\s+/g,'')).digest('hex');

function textbookReference(entry) {
  const page = Number(entry.page ?? entry.printedPage);
  return {
    book:entry.publisher ? `人教版高中地理 ${entry.book}` : entry.book || entry.volume, edition:entry.edition,
    unit:entry.unit || (entry.chapterTitle && `第${entry.chapter}章 ${entry.chapterTitle}`),
    lesson:entry.lesson || (entry.sectionTitle && `第${entry.section}节 ${entry.sectionTitle}`), page,
    pageBasis:entry.pageBasis || '教材印刷页码，所列课或节的起始页',
    sourceUrl:entry.sourceUrl || entry.url
  };
}

function titleReference(textbook) {
  return join([textbook.book,textbook.unit,textbook.lesson,`P${textbook.page}`,textbook.edition]);
}

function questionsAndOptions(item) {
  const source = item.options;
  const correct = item.answer ? String(item.answer).trim().toUpperCase() : alphabet[item.correctIndex ?? -1];
  if (!Array.isArray(source) || source.length !== 4 || !alphabet.includes(correct)) throw new Error('选择题缺少四个选项或唯一答案');
  const diagnoses = new Map((item.distractors || []).map(row => [row.option,row]));
  return source.map((option,index) => {
    const letter = alphabet[index];
    const entry = typeof option === 'string' ? {text:option} : option;
    const explanation = diagnoses.get(letter) || {};
    const isCorrect = letter === correct;
    return { text:compact(entry.text), correct:isCorrect,
      type:compact(isCorrect ? '正确依据' : entry.type || explanation.type),
      reason:compact(entry.reason || explanation.why || explanation.reason || (isCorrect ? item.takeaway || item.chain.at(-1) : '')) };
  });
}

function reorderOptions(set, paper, number) {
  const ordered = set.filter(row => !row.correct);
  ordered.splice(rotateIndex(paper,number),0,set.find(row => row.correct));
  return ordered.map((option,index) => ({...option,key:alphabet[index]}));
}

function linesForChoice(options) {
  return options.map(row => `${row.key}项｜${row.type}｜${row.reason}`).join('\n');
}

function parseCloze(recalls) {
  return (recalls || []).map(row => {
    const raw = compact(row.prompt);
    const placeholder = /_{2,}|(?:【|\[|〈)挖空(?:】|\]|〉)/;
    const answer = compact(row.answer);
    const prompt = placeholder.test(raw) ? raw.replace(placeholder,'________') : `${raw} ________`;
    return { prompt, answer, content:prompt.replace('________',() => answer) };
  });
}

function scoringLines(parts) {
  return parts.flatMap((part,index) => [
    `第${index+1}问【${part.points}分】 ${part.prompt}`,
    ...part.criteria.map(row => `${row.evidence} → ${row.term} → ${row.answer}【${row.points}分】`)
  ]).join('\n');
}

function geographyFramework(parts) {
  if (!parts) return [];
  return parts.flatMap((part,index) => {
    let approach;
    if (/意义|效益|影响|价值/.test(part.prompt)) approach = '作用或意义｜按材料区分生态、经济、社会效应，写明受影响对象和变化方向。';
    else if (/区位|优势|有利|不利|条件|限制/.test(part.prompt)) approach = '条件｜分别列促进或限制因素。每点交代对应生产环节、成本或产出。';
    else if (/成因|原因|解释|机制/.test(part.prompt)) approach = '原因｜先判自然因素和社会经济因素在题中的作用，写出材料条件、机制和结果。';
    else if (/对策|措施|建议|办法/.test(part.prompt)) approach = '措施｜先定位问题来源，再写调整对象、实施方式和可检验效果。';
    else return [];
    return [`第${index+1}问 ${approach}`];
  });
}

function historyStudy(item,node,textbook,details) {
  const { stem,options,parts,chain,recalls,takeaway } = details;
  const context = compact(item.timeAnchor || item.context);
  const result = options ? linesForChoice(options) : ['【材料拆解】【教材迁移】【标准踩分点】',scoringLines(parts)].join('\n');
  const timeline = historyTimelineFor(node.chapterId);
  const labels = ['背景','措施或过程','影响'];
  const causalExplanation = chain.map((value,index) => `${labels[index] || '拓展'}：${value}`).join('\n');
  return {
    reasoningType:'时空+事件双维推理',
    thinkingSteps: {
      step1Clues:`${options ? '题眼与材料' : '【材料拆解】'}｜${stem}`,
      step2Era:`时空定位｜${context || textbook.lesson}。${causalExplanation}`,
      step3Options: result
    },
    timeline,
    coreOverview: {
      background:`材料所列背景：${chain[0]}`,
      figures:`主体与对象按材料界定。${context || textbook.lesson}`,
      measures:`关键制度、举措或变化：${chain[1]}`,
      impact:`结论与历史影响：${chain.at(-1)}。${takeaway}`
    },
    textbookTrace: {
      ...textbook, subheading:node.title.replace(/^【[^】]+】\s*/,''), approxPage:`P${textbook.page}（印刷起始页）`,
      quote:`课文要义（转述）：${sentences(chain.slice(0,2))}`
    },
    stickyNotes: [
      { title:'授课老师讲解抓手',content:`${takeaway}。先划出材料可直接证明的结论，再区分制度安排、执行条件和后续影响。` },
      ...recalls.map((row,index) => ({title:`默写 ${index+1}`,content:`${row.prompt}｜参考：${row.answer}`}))
    ],
    workbook:{ version:1, recall:recalls.map(({prompt,answer})=>({prompt,answer})), ...(parts ? {parts} : {}) }
  };
}

function historyText(study) {
  return [
    `【思路判定】${study.reasoningType}`,
    `【三步破题】\n${Object.values(study.thinkingSteps).join('\n')}`,
    `【关联时间线】\n${study.timeline.map(row => `${row.year}｜${row.event}｜${row.significance}`).join('\n')}`,
    `【人物、举措与影响】\n${Object.values(study.coreOverview).join('\n')}`,
    `【统编版教材溯源】${titleReference({...study.textbookTrace,page:study.textbookTrace.page})}\n${study.textbookTrace.quote}`,
    ...study.stickyNotes.map(note => `【${note.title}】${note.content}`)
  ].join('\n\n');
}

const geographyLens = {
  4:'宇宙环境题先分清观测位置、太阳辐射来源及天体层级。判断成因时扣住观测对象、尺度与材料信息，避免把短期天气同长期天文变化等同。',
  5:'比较大气受热先识别能量从哪里进入、由谁吸收、往何处传递。地面、空气和云层的作用有所区别。遇到日夜对照时把太阳短波输入与地面长波收支分开。',
  6:'水文题沿水从哪来、经何通道、最后流向哪里检查。下渗、地表径流与地下径流对应不同时间尺度，不能由某一时点流量直接判断全年水量。',
  7:'地貌判断要同时看形态、位置和物质来源。侵蚀、搬运和堆积常在同一河段或海岸系统先后发生，应指出哪种作用在观察点占主导。',
  8:'植被与土壤不能单凭颜色定位。结合水热、母质、地形和利用方式判断，明确物质或能量如何进入生态系统，最后落到可观察的土壤或群落变化。',
  9:'灾害题区分致灾因子、承灾体暴露程度和防御能力。在同等强度条件下，人口和设施暴露越多、承灾体越脆弱，潜在损失往往越大。',
  10:'人口问题先判断总量、增量还是比例。自然变动与机械变动要分开推断。若讨论迁移，应分别说明迁出动因、迁入吸引及限制条件。',
  11:'观察居住和产业空间要比较通达性、土地成本和环境质量，同时判断公共服务的影响半径。功能区的划分根据主导用途，现实街区通常存在混合用地。',
  12:'产业区位宜先明确产业在生产链上的环节，再比较自然条件与市场、劳动力、交通、政策等社会经济因素。优势写成降低何种成本或改善何种质量。',
  13:'交通影响要指出联系的是哪些节点、运输什么和通达性如何改变。线路布局兼顾需求、工程条件和环境约束，不能仅凭直线距离判断实际成本。',
  14:'分析人地关系关注资源利用强度、环境承载能力及反馈。措施要说明对象、作用方式与预期效果，并将局地改进与区域发展目标相联系。',
  15:'使用地球运动规律时先确定半球、日期和当地经度。日变化、季节变化和地方时变化应分别判断，最后以空间位置或时间次序核对。',
  16:'区分地质构造、地表形态和造成现状的外力过程。不同岩层抗蚀能力、坡度与流速可能改变最后的形态，不能只凭地势高低给构造命名。',
  17:'先据气压、风向、气温或降水识别过程，再把水平的空气移动与垂直升降分开说明。锋前锋后特征、等压线疏密和冷暖性质是不同线索。',
  18:'用补给、运动及物质交换三层解释水体变化。洋流影响要明确水温、盐度、营养盐和垂向交换中的有效变量，避免把同一现象都归为海温。',
  19:'地理要素变化要写出受到影响的其他环节。区域差异解释先判主导尺度，再排除局地条件；示意图表示一般过程，实地仍需与观测相互印证。',
  20:'区域比较必须有相同的观察尺度和可比对象。区域属性取决于研究目的，应从自然和社会经济条件分析联系，而非把行政边界当成现象突变线。',
  21:'资源开发的收益与环境成本应分开讨论。说明条件差异、发展约束和利益相关方，在治理题中给出可操作的源头、过程或末端对策。',
  22:'城镇或产业转型要结合原有产业基础、市场变化和区域空间联系。分析新功能时同时交代就业、土地利用与公共服务的联动。',
  23:'区际联系题分别写输出地、输入地和通道的作用，指出流动的要素和方向。效益可分经济、社会、生态三项，环境压力不会因跨区调配自动消失。',
  24:'自然环境既提供资源与生态服务，也具有阈值。分析影响应区分直接用量与间接服务，结合材料说明何种利用方式改变了系统的自我调节能力。',
  25:'资源安全从储量、获取能力、供应渠道和消费韧性判断。治理兼顾开源、节流、替代和储备，并根据材料说明哪项安排针对主要风险。',
  26:'环境风险关注污染源、迁移通道和受影响对象。先说明污染物如何传输和累积，再区分源头控制、过程阻断和受体防护。',
  27:'采取资源与环境战略时，同时考虑近期可实施性和长期恢复。措施宜明确空间单元及其管理对象，避免仅用不具操作对象的泛化口号。'
};

function geographyText(item,node,textbook,details) {
  const {stem,options,parts,chain,takeaway,recalls,diagramSvg} = details;
  const context = compact(item.context || item.spaceAnchor || item.region);
  const chapter = Number(node.chapterId.match(/c(\d+)$/)?.[1]);
  const lens = geographyLens[chapter] || '读区域资料先确定空间范围、相对方位和材料给出的时间条件。明确观察结果与成因假设各自的证据后，再说明推论适用的空间尺度。';
  const diagnosis = options ? linesForChoice(options) : scoringLines(parts);
  return [
    `【区域定位与空间尺度】\n${context || `以题干给出的观察范围为准，落到「${node.chapterTitle.replace(/^专题\d+\s*/,'')}」所考的过程或区域联系。`} ${lens}`,
    `【图文信息解码（审题破局点）】\n材料与设问：${stem}\n${diagramSvg ? '过程图用于串联因果。观察条件、方位与数值以原题为准。' : '从材料中提取地点、比较对象及时间条件，按设问限定的角度使用；支撑结论要点要能回指题干。'}`,
    `【地理过程与因果链推演（综合思维）】\n${chain.join(' → ')}。回答成因先写驱动条件，再写中间发生的变化，最后写可观察的结果。${takeaway}`,
    `【${options ? '选项逐一诊断与命题陷阱拆解' : '评分细则拆解与踩点诊断'}】\n${diagnosis}`,
    `【人教版高中地理教材溯源】\n${titleReference(textbook)}。${textbook.pageBasis}。教材概念用来解释材料中「${node.title.replace(/^(知识|拓展|类型)\s*\d*\s*[:：]?\s*/,'')}」的变化。`,
    `【高考名师延展与思维升华】\n授课老师可先回收本题结论，再用下列默写检查能否准确写出中间环节。${takeaway}\n${geographyFramework(parts).concat(recalls.map(row=>`${row.prompt}｜参考：${row.answer}`)).join('\n')}`,
    `【相关知识点】\n${node.chapterTitle} · ${node.title}。复盘可沿「${chain[0]}」回到题干，比对其是否支持「${chain.at(-1)}」。若换了材料，需要重新确认主导条件。`
  ].join('\n\n');
}

export function makeQuestion(subject, paper, number, item, references) {
  const node = FULL_MANUAL_CATALOG.senior[subject].flatNodes.find(row => row.nodeId === item.nodeId);
  if (!node) throw new Error(`${subject}-${paper}-${number} 考点不在现有高中目录 ${item.nodeId}`);
  const entry = references[item.textbookKey];
  if (!entry) throw new Error(`${subject}-${paper}-${number} 教材定位缺失 ${item.textbookKey || item.nodeId}`);
  const textbook = textbookReference(entry);
  const stem = compact(item.stem);
  const chain = (item.chain || []).map(compact);
  const recalls = parseCloze(item.recalls || item.recitation);
  const options = item.options ? reorderOptions(questionsAndOptions(item),paper,number) : undefined;
  const parts = item.parts;
  const takeaway = compact(item.takeaway || item.summary || (options && options.find(row => row.correct)?.reason) || item.context || chain.at(-1));
  const points = options ? 3 : Number(item.points);
  const chapter = Number(node.chapterId.match(/c(\d+)$/)?.[1]);
  const natural = subject === 'geo' && (item.natural || item.svgKey || (chapter >= 4 && chapter <= 9) || (chapter >= 15 && chapter <= 19));
  const diagramSvg = subject === 'geo' ? item.diagramSvg || (natural ? geographyFlowSvg(chain) : '') : '';
  const stemDiagram = item.diagramPlacement === 'stem' ? diagramSvg : '';
  const analysisDiagramSvg = diagramSvg && !stemDiagram ? diagramSvg : '';
  if (!options && !Array.isArray(parts)) throw new Error('材料题或综合题缺少分问');
  const material = { stem,options,parts,chain,recalls,takeaway,diagramSvg };
  const study = subject === 'hist' ? historyStudy(item,node,textbook,material) : null;
  const analysis = study ? historyText(study) : geographyText(item,node,textbook,material);
  const answer = options ? options.find(row => row.correct).key : parts.map((part,index) =>
    `（${index+1}）${part.criteria.map(row=>`${row.answer}【${row.points}分】`).join('；')}`).join('\n');
  const printedStem = options ? stem : `${stem}\n${parts.map((part,index)=>`（${index+1}）${part.prompt}（${part.points}分）`).join('\n')}`;
  const qId = `${SERIES}_${subject}_p${pad(paper)}_q${pad(number)}`;
  const paperName = `湖北新高考风格原创模拟·${SUBJECT[subject].label}·第${pad(paper)}套`;
  return {
    number, points, textbook, scope:node.chapterId, ...(natural ? {natural:true} : {}), chain,
    ...(options ? {optionDiagnostics:options.map(({key,type,reason})=>({key,type,reason}))} : {parts}),
    ...(subject==='geo' && parts && geographyFramework(parts).length ? {answerFramework:geographyFramework(parts)} : {}),
    ...(analysisDiagramSvg ? {analysisDiagramSvg} : {}),
    d1:{
      q_id:qId,stage:'senior',subject_key:subject,manual_node_id:node.nodeId,difficulty:item.difficulty || '中等',
      question_type:options?'选择':'解答',stem_text:printedStem,options_json:JSON.stringify((options || []).map(row=>`${row.key}. ${row.text}`)),
      answer_text:answer,analysis_text:analysis,source_file_name:paperName,paper_region:'湖北原创模拟',review_status:'approved',
      text_hash:computeTextHash(printedStem),semantic_sig:computeSemanticSignature(printedStem),
      ...(study ? {hist_study_json:JSON.stringify(study)} : {}), ...(stemDiagram ? {diagram_svg:stemDiagram} : {})
    },
    recitations:recalls.map((row,index)=>({
      item_id:`${qId}_r${index+1}`,subject_key:subject,category:subject==='hist'?'时空因果默写':'地理要素与采分默写',
      title:`${node.title.replace(/^【[^】]+】\s*/,'')} · 要点${index+1}`, prompt_text:row.prompt, content_text:row.content,
      memory_tip:`题目坐标：第${paper}套第${number}题，${textbook.lesson} P${textbook.page}。`,difficulty_tier:'基础',priority_weight:75,
      manual_node_id:node.nodeId,source_q_id:qId,source_type:'art_hubei_hg_v1',content_hash:digest(row.content),
      cloze_answer:row.answer
    }))
  };
}

export function makePacket(subject,choices,written,references) {
  const spec = SUBJECT[subject];
  const papers = Array.from({length:8},(_,index) => {
    const number = index+1;
    const objective = choices.filter(row=>Number(row.paper)===number).sort((a,b)=>a.number-b.number);
    const essays = written[index] || [];
    if (objective.length !== spec.choices || essays.length !== spec.written) throw new Error(`${spec.label}第${number}套题量失配 ${objective.length}+${essays.length}`);
    const questions = [...objective,...essays].map((item,idx) => {
      try { return makeQuestion(subject,number,idx+1,item,references); }
      catch (error) { throw new Error(`${spec.label}第${number}套第${idx+1}题 ${error.message}`, {cause:error}); }
    });
    return {number,title:questions[0].d1.source_file_name,region:'湖北',kind:'原创模拟',fullScore:100,questions};
  });
  return {schemaVersion:1,series:SERIES,stage:'senior',subject,subjectLabel:spec.label,papers};
}
