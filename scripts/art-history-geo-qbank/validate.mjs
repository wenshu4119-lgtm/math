import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { normalizeQuestionStem, computeSimilarityScore, computeTextHash, computeSemanticSignature } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { SERIES, SUBJECT } from './assemble.mjs';
import { validateDiagram } from './geo-diagrams.mjs';

const hasText = (value,min=1) => typeof value === 'string' && value.trim().replace(/\s+/g,'').length >= min;
const sum = values => values.reduce((total,value)=>total+value,0);
const round = value => Math.round(value*100)/100;
const placeholderRx = /兼职|高考中全脱产|初中衔接|\bTBD\b|待补充|待考证|占位草稿|无解析|参见上题|此处插图|答案略|未知页码|P0(?!\d)/iu;
const optionKeys = ['A','B','C','D'];

function authoredEvidence(stem,evidence) {
  const source = normalizeQuestionStem(stem);
  const cue = normalizeQuestionStem(evidence);
  if (cue && source.includes(cue)) return true;
  const cues = evidence.split(/[…；、/｜]+/u).map(normalizeQuestionStem).filter(text=>text.length>=3);
  return cues.length >= 2 && cues.every(text=>source.includes(text));
}

export function measureCoverage(subject,questions) {
  const catalogue = FULL_MANUAL_CATALOG.senior[subject];
  const nodes = new Set(questions.map(question=>question.d1.manual_node_id));
  const chapters = new Set(questions.map(question=>question.scope));
  const textbooks = new Set(questions.map(question=>question.textbook.book));
  const lessons = new Set(questions.map(question=>JSON.stringify([question.textbook.book,question.textbook.edition,question.textbook.lesson,question.textbook.page])));
  const required = catalogue.chapters.filter(row => subject==='hist' || /必修/.test(row.group));
  const covered = required.filter(row=>chapters.has(row.chapterId));
  return { textbookBooks:textbooks.size,textbookLocations:lessons.size,chapters:chapters.size,catalogueChapters:catalogue.chapters.length,
    chapterPercent:round(chapters.size/catalogue.chapters.length*100), requiredChapters:required.length, requiredChaptersCovered:covered.length,
    requiredChapterPercent:round(covered.length/required.length*100),missingRequiredChapters:required.filter(row=>!chapters.has(row.chapterId)).map(row=>row.title),
    nodes:nodes.size,catalogueNodes:catalogue.totalNodes,nodePercent:round(nodes.size/catalogue.totalNodes*100) };
}

export function validatePacket(packet) {
  const report = [];
  const check = (valid,message) => { if (!valid) report.push(message); };
  const spec = SUBJECT[packet.subject];
  if (!spec) throw new Error('数据包学科只能是高中历史或高中地理');
  check(packet.schemaVersion===1 && packet.stage==='senior' && packet.series===SERIES, '数据包版本、学段或批次标识失配');
  check(packet.papers?.length===8,'应提供八套卷');
  const qIds = new Set();
  const ids = new Set();
  const stems = new Set();
  const fingerprints = new Set();
  const signatures = new Set();
  const memory = new Set();
  const catalogue = new Map(FULL_MANUAL_CATALOG.senior[packet.subject].flatNodes.map(row=>[row.nodeId,row]));
  const questions = [];
  let choices=0;
  let written=0;
  let diagrams=0;
  let recitations=0;
  for (const [index,paper] of (packet.papers || []).entries()) {
    const p = `第${index+1}套`;
    const choiceRows = paper.questions.filter(row=>row.d1.question_type==='选择');
    const writtenRows = paper.questions.filter(row=>row.d1.question_type==='解答');
    choices += choiceRows.length;
    written += writtenRows.length;
    check(paper.number===index+1 && paper.fullScore===100 && paper.kind==='原创模拟',`${p}编号或卷面信息有误`);
    check(choiceRows.length===spec.choices && choiceRows.every(row=>row.points===3),`${p}选择题题量或分值有误`);
    check(writtenRows.length===spec.written && sum(writtenRows.map(row=>row.points))===spec.writtenMarks,`${p}大题题量或分值有误`);
    check(optionKeys.every(key=>choiceRows.some(row=>row.d1.answer_text===key)),`${p}存在未使用的答案字母`);
    for (const [qIndex,question] of paper.questions.entries()) {
      const location = `${spec.label}${p}第${qIndex+1}题`;
      const q = question.d1;
      const node = catalogue.get(q.manual_node_id);
      const expectedType = qIndex < spec.choices ? '选择' : '解答';
      const stem = normalizeQuestionStem(q.stem_text);
      const requiredKeys = ['q_id','manual_node_id','stage','subject_key','question_type','difficulty','stem_text','answer_text',
        'analysis_text','source_file_name','paper_region','review_status','text_hash','semantic_sig','options_json'];
      check(question.number===qIndex+1 && q.question_type===expectedType,`${location}题号或位置有误`);
      check(q.stage==='senior' && q.subject_key===packet.subject && node?.chapterId===question.scope,`${location}学段、学科或考点有误`);
      check(q.q_id.startsWith(`${SERIES}_${packet.subject}_`) && !qIds.has(q.q_id),`${location}题目编号重复或不属本批次`);
      check(q.review_status==='approved' && q.source_file_name===paper.title,`${location}来源或入库状态有误`);
      check(requiredKeys.every(key=>hasText(q[key])),`${location}D1必填字段为空`);
      check(hasText(q.stem_text,28) && !placeholderRx.test(q.stem_text + q.analysis_text + q.answer_text),`${location}题干过短或包含禁用文案`);
      check(!stems.has(stem) && !fingerprints.has(q.text_hash) && !signatures.has(q.semantic_sig),`${location}存在重复题干或签名`);
      check(q.text_hash===computeTextHash(q.stem_text) && q.semantic_sig===computeSemanticSignature(q.stem_text),`${location}题干指纹与正文不符`);
      qIds.add(q.q_id);
      stems.add(stem);
      fingerprints.add(q.text_hash);
      signatures.add(q.semantic_sig);
      const ref = question.textbook;
      check(/人教版|统编版/.test(ref.book) && ['edition','unit','lesson','pageBasis'].every(key=>hasText(ref[key]))
        && Number.isInteger(ref.page) && ref.page>0 && ref.page<400 && /^https:\/\//.test(ref.sourceUrl),`${location}教材版次、印刷页或来源不完整`);
      check(question.chain?.length>=3 && question.chain.every(text=>hasText(text,2)),`${location}因果传导链不足`);
      const svg = question.analysisDiagramSvg || q.diagram_svg;
      if (svg) {
        diagrams++;
        try { validateDiagram(svg); } catch (error) { report.push(`${location} ${error.message}`); }
      }
      check(!question.natural || Boolean(svg),`${location}自然地理过程图缺失`);
      check(packet.subject!=='geo' || !/见下图|见右图|见左图|据图|如下图|读图可知/.test(q.stem_text) || Boolean(q.diagram_svg),`${location}题干引用图但题面未提供`);
      if (expectedType==='选择') {
        const options = JSON.parse(q.options_json);
        const optionTexts = options.map(option=>option.replace(/^[A-D]\.\s*/,''));
        check(options.length===4 && new Set(optionTexts).size===4 && optionTexts.every(text=>hasText(text,3)),`${location}选择题选项缺失或重复`);
        check(optionKeys.includes(q.answer_text) && question.optionDiagnostics?.length===4
          && question.optionDiagnostics.every((entry,i)=>entry.key===optionKeys[i] && hasText(entry.reason,8) && hasText(entry.type,2)
            && (entry.key===q.answer_text)===(entry.type==='正确依据')),`${location}选择题缺少唯一答案或逐项排错`);
      } else {
        check(question.parts?.length>=2 && sum(question.parts.map(part=>part.points))===question.points,`${location}分问分值不守恒`);
        for (const [partIndex,part] of (question.parts || []).entries()) {
          check(hasText(part.prompt,5) && part.criteria?.length>=2
            && sum(part.criteria.map(row=>row.points))===part.points,`${location}第${partIndex+1}问采分项不齐或分值不守恒`);
          for (const row of (part.criteria || [])) {
            check(hasText(row.evidence,2) && !/^(?:部分|若干|某地|该地|一些)$/.test(row.evidence) && authoredEvidence(q.stem_text,row.evidence) && hasText(row.term,2) && hasText(row.answer,8)
              && (packet.subject==='hist' ? [2,4] : [1,2,3,4]).includes(row.points),`${location}第${partIndex+1}问采分点未回指材料或字段不全：${row.evidence}`);
          }
        }
      }
      const gate = validateQuestionQualityGate(q,{ requireHistoryEnrichment:packet.subject==='hist', requireGeoEnrichment:packet.subject==='geo' });
      check(gate.ok,`${location}未过既有题库门禁 ${gate.reasons.join('；')}`);
      check([2,3].includes(question.recitations?.length),`${location}默写条数量有误`);
      for (const card of (question.recitations || [])) {
        recitations++;
        check(card.subject_key===packet.subject && card.manual_node_id===q.manual_node_id && card.source_q_id===q.q_id && card.source_type===SERIES,`${location}背诵条未绑定本题`);
        check(hasText(card.prompt_text,5) && hasText(card.cloze_answer,1) && (card.prompt_text.match(/_{8}/g)||[]).length===1
          && card.prompt_text.replace('________',()=>card.cloze_answer)===card.content_text
          && hasText(card.title) && hasText(card.memory_tip)
          && !placeholderRx.test(card.prompt_text+card.content_text),`${location}默写条缺少可复原的真实挖空`);
        check(!ids.has(card.item_id) && !memory.has(card.content_hash),`${location}背诵条重复`);
        ids.add(card.item_id);
        memory.add(card.content_hash);
      }
      questions.push(question);
    }
  }

  const nearlyRepeated = [];
  for (let i=0;i<questions.length;i++) for (let j=0;j<i;j++) {
    const a=questions[i].d1;
    const b=questions[j].d1;
    const aLines = a.stem_text.split('\n');
    const bLines = b.stem_text.split('\n');
    const sharedStimulus = a.question_type==='选择' && aLines.length>1 && bLines.length>1
      && aLines.slice(0,-1).join('\n')===bLines.slice(0,-1).join('\n');
    const similarity = a.question_type===b.question_type
      ? computeSimilarityScore(sharedStimulus?aLines.at(-1):a.stem_text,sharedStimulus?bLines.at(-1):b.stem_text) : 0;
    if (similarity>=0.91) nearlyRepeated.push({first:b.q_id,second:a.q_id,similarity:round(similarity)});
  }
  check(nearlyRepeated.length===0,`发现高相似题干 ${JSON.stringify(nearlyRepeated)}`);
  const summary = { subject:packet.subject,papers:packet.papers.length,choices,written,diagrams,recitations,
    coverage:measureCoverage(packet.subject,questions),structureErrors:report.length };
  if (summary.coverage.textbookBooks!==5 || summary.coverage.requiredChapterPercent!==100) {
    report.push(`教材主干覆盖不完整：${summary.coverage.missingRequiredChapters.join('、')}`);
    summary.structureErrors=report.length;
  }
  return { ok:report.length===0,summary,errors:[...new Set(report)] };
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const inputs = process.argv.slice(2);
  const files = inputs.length ? inputs : ['history','geography'].map(name=>new URL(`./release/${name}.json`,import.meta.url));
  for (const file of files) {
    const packet=JSON.parse(await readFile(file,'utf8'));
    const check=validatePacket(packet);
    if (!check.ok) { process.exitCode=1; console.error(check.errors.join('\n')); }
    else console.log(JSON.stringify(check.summary,null,2));
  }
}
