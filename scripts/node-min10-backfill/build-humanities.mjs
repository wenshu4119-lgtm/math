import { readFileSync, writeFileSync } from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { geographyFlowSvg } from '../art-history-geo-qbank/geo-diagrams.mjs';
import { historyTimelineFor } from '../art-history-geo-qbank/history-timelines.mjs';
import { historyGroups } from './history-items.mjs';
import { geographyGroups } from './geography-items.mjs';
import { politicsGroups } from './politics-items.mjs';

const nodeSets = {
  hist: { subject:'senior_history', groups:historyGroups },
  geo: { subject:'senior_geography', groups:geographyGroups },
  politics: { subject:'senior_politics', groups:politicsGroups }
};
const baseline = JSON.parse(readFileSync(new URL('./audit-gap-report.json',import.meta.url),'utf8'));
const labels = ['A','B','C','D'];
const candidates = [];
const errors = [];

function makeChoice(item, index) {
  const [right, ...wrong] = item.options.map(([text, explanation, trapType], option) => ({
    text, explanation, trapType, correct:option === 0
  }));
  const shift = (index * 3 + Math.floor(index / 4)) % labels.length;
  const ordered = wrong.slice();
  ordered.splice(shift, 0, right);
  const choices = ordered.map((option, position) => ({ ...option, label:labels[position] }));
  return {
    options:choices.map(({ label,text }) => ({label,text})),
    answer:choices.find(option=>option.correct).label,
    diagnostics:choices.map(({ label,text,explanation,trapType,correct }) => ({
      label, status:correct ? 'correct' : 'wrong', trapType:correct ? '正确依据' : trapType,
      analysis:`「${text}」${explanation}`
    }))
  };
}

function lineAnalysis(diagnostics) {
  return diagnostics.map(({label,trapType,analysis})=>`${label}项｜${trapType}｜${analysis}`).join('\n');
}

function scoringFor({ criteria }) {
  return criteria.map(([points, evidence, principle, conclusion])=>({
    points, evidence, principle, conclusion,
    answer:`${evidence}体现${principle}。${conclusion}`
  }));
}

function renderHistory(item,group,node,review,scoring) {
  const {textbook, context, recap, contrast} = group;
  const step3Options = review ? lineAnalysis(review.diagnostics)
    : `【标准踩分点】\n${scoring.map(({answer,points})=>`${answer}【${points}分】`).join('\n')}`;
  const study = {
    reasoningType:'时空+事件双维推理',
    thinkingSteps:{
      step1Clues:`${review ? '题眼' : '【材料拆解】'} ${item.clue}`,
      step2Era:`${review ? '时空定位' : '【教材迁移】'} ${item.reasoning}`,
      step3Options
    },
    timeline:historyTimelineFor(node.chapterId),
    coreOverview:{ background:context[0], figures:context[1], measures:context[2], impact:context[3] },
    textbookTrace:{ book:textbook.volume, unit:textbook.unit, lesson:textbook.lesson,
      subheading:textbook.frame, approxPage:`P${textbook.page}（印刷页码）`, quote:`教材要义（转述）${recap}` },
    stickyNotes:[{title:'易混辨析',content:contrast},{title:'迁移训练',content:item.transfer}]
  };
  const analysis = [
    `【思路判定】${study.reasoningType}`, `【三步破题】\n${Object.values(study.thinkingSteps).join('\n')}`,
    `【关联时间线】\n${study.timeline.map(row=>`${row.year}｜${row.event}｜${row.significance}`).join('\n')}`,
    `【历史背景、人物、举措与影响】\n${context.join('\n')}`,
    `【统编版教材溯源】${textbook.volume} ${textbook.lesson} P${textbook.page}（印刷页码）\n${recap}\n${textbook.source_url}`,
    `【易混易错】${contrast}\n【迁移训练】${item.transfer}`
  ].join('\n\n');
  return {analysis,hist_study:study};
}

function renderGeography(item,group,node,review,scoring) {
  const {textbook, context, recap, contrast} = group;
  const heading = review ? '选项逐一诊断与命题陷阱拆解' : '评分细则拆解与踩点诊断';
  const derivation = review ? lineAnalysis(review.diagnostics) : scoring.map(({evidence,principle,answer,points})=>
    `材料关键词「${evidence}」 → 学科术语「${principle}」 → 作答「${answer}」【${points}分】`).join('\n');
  const analysis = [
    `【区域定位与空间尺度】${context}`,
    `【图文信息解码（审题破局点）】${item.clue}`,
    `【地理过程与因果链推演（综合思维）】${item.chain.join(' → ')}。${item.reasoning}`,
    `【${heading}】\n${derivation}`,
    `【人教版高中地理教材溯源】${textbook.volume} ${textbook.lesson} P${textbook.page}（印刷页码）。${recap}\n${textbook.source_url}`,
    `【高考名师延展与思维升华】${item.transfer}`,
    `【相关知识点】${node.title}。${contrast}`
  ].join('\n\n');
  if (group.natural && !item.figure) throw new Error(`地理题缺少题干示意图信息 ${node.nodeId}`);
  return {analysis,diagram_svg:group.natural ? geographyFlowSvg(item.figure) : ''};
}

function renderPolitics(item,group,_node,review,scoring) {
  const {textbook, recap, contrast, recitations} = group;
  const study = {
    problemBreaking:{ module:textbook.volume, questionCategory:review ? '材料分析类选择题' : '材料分析类主观题',
      coreSubject:item.actor, materialClues:item.clue },
    textbookTrace:{ book:textbook.volume, unit:textbook.unit, lesson:textbook.lesson,frame:textbook.frame,
      approxPage:`P${textbook.page}（印刷页码）`,corePrinciples:recap },
    deepDerivation:{isSubjective:!review,optionAnalysis:review?.diagnostics ?? [],
      scoringPoints:scoring.map(({evidence,principle,conclusion,points})=>({pointTitle:`${evidence}（${points}分）`,principle,materialAnalysis:conclusion})),
      templateAndHotspot:item.transfer},
    confusableAndRelated:[{title:'概念辨析',distinction:contrast}],
    recitationSummary:recitations.map(([title,content])=>({title,content}))
  };
  const analysis = [
    `【设问与材料破题】${item.clue}\n${item.reasoning}`,
    `【统编版教材精准溯源】${textbook.volume} ${textbook.lesson} ${textbook.frame} P${textbook.page}（印刷页码）\n${recap}\n${textbook.source_url}`,
    review ? `【选项逐项推导】\n${lineAnalysis(review.diagnostics)}` :
      `【材料关键词 → 学科术语 → 分条规范作答】\n${scoring.map(({evidence,principle,answer,points})=>`「${evidence}」 → 「${principle}」 → ${answer}【${points}分】`).join('\n')}`,
    `【方法迁移】${item.transfer}`, `【易混易错】${contrast}`,
    `【相关需背诵知识总结】\n${recitations.map(row=>row.join('｜')).join('\n')}`
  ].join('\n\n');
  return {analysis,politics_study:study};
}

const renderers = {hist:renderHistory,geo:renderGeography,politics:renderPolitics};
for (const [key,{subject,groups}] of Object.entries(nodeSets)) {
  const catalogue = new Map(FULL_MANUAL_CATALOG.senior[key].flatNodes.map(node=>[node.nodeId,node]));
  const gaps = new Map(baseline.subjects[subject].gaps.map(row=>[row.node_id,row.gap]));
  for (const group of groups) {
    const node = catalogue.get(group.nodeId);
    if (!node || !gaps.has(group.nodeId)) throw new Error(`缺口叶子无效 ${group.nodeId}`);
    if (gaps.get(group.nodeId) !== group.items.length) throw new Error(`目录缺口${gaps.get(group.nodeId)}，题数${group.items.length} ${group.nodeId}`);
    for (const [index,item] of group.items.entries()) {
      const review = item.options ? makeChoice(item,index * 2) : null;
      const scoring = item.criteria ? scoringFor(item) : [];
      const stem = review ? item.stem : `${item.stem}\n${item.prompt}（${scoring.reduce((sum,row)=>sum+row.points,0)}分）`;
      const {analysis,hist_study,politics_study,diagram_svg} = renderers[key](item,group,node,review,scoring);
      const candidate = {
        subject,node_id:group.nodeId,difficulty:item.difficulty,question_type:review ? '选择' : '解答',
        stem_text:stem, options:review?.options ?? [], answer_text:review?.answer ?? scoring.map(row=>`${row.answer}【${row.points}分】`).join('\n'),
        analysis_text:analysis, diagram_svg:diagram_svg ?? '', textbook:group.textbook,
        ...(hist_study ? {hist_study} : {}), ...(politics_study ? {politics_study} : {})
      };
      if (group.natural) candidate.natural_geography = true;
      const quality = validateQuestionQualityGate({
        ...candidate,stage:'senior',subject_key:key,
        options_json:JSON.stringify(candidate.options.map(({label,text})=>`${label}. ${text}`))
      },{requireHistoryEnrichment:true,requirePoliticsEnrichment:true,requireGeoEnrichment:true});
      if (!quality.ok) errors.push({nodeId:group.nodeId,index,reasons:quality.reasons});
      candidates.push(candidate);
    }
  }
}
if (errors.length) throw new Error(JSON.stringify(errors,null,2));
if (new Set(candidates.map(row=>row.stem_text)).size !== candidates.length) throw new Error('发现重复题干');
writeFileSync(new URL('./humanities-candidates.ndjson',import.meta.url),candidates.map(row=>JSON.stringify(row)).join('\n')+'\n','utf8');
console.log(JSON.stringify(Object.fromEntries(Object.values(nodeSets).map(({subject})=>[
  subject,candidates.filter(row=>row.subject===subject).length
])),null,2));
