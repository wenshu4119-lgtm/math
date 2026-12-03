import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { buildJuniorStudyDigest } from '../../junior-study.mjs';
import { getPresetRecitation } from '../../preset-recitation.mjs';
import { validateDiagram } from '../art-history-geo-qbank/geo-diagrams.mjs';
import { countBalancedEquations } from './check-equations.mjs';
import { englishPapers } from './english-source.mjs';
import { physicsPapers } from './physics-source.mjs';
import { chemistryPapers } from './chemistry-source.mjs';

const SERIES='art_hubei_jun_v1';
const style={en:{label:'英语',size:9,marks:90},phys:{label:'物理',size:20,marks:70},chem:{label:'化学',size:18,marks:50}};
const englishGroups=['cloze','reading','reading','reading','restoration','grammar','writing','supplement','supplement'];
const englishCount=[15,5,5,5,5,10,1,1,1];
const englishMarks=[15,10,10,10,10,10,15,5,5];
const englishNodes=[2,4,5,6,5,9,16,7,9];
const columns={
 question_bank:['q_id','stage','subject_key','manual_node_id','difficulty','question_type','stem_text','options_json','answer_text','analysis_text','diagram_svg',
   'source_file_name','paper_region','junior_study_json','text_hash','semantic_sig','review_status'],
 art_recitation_bank:['item_id','subject_key','category','title','prompt_text','content_text','memory_tip','difficulty_tier','priority_weight',
   'manual_node_id','source_q_id','source_type','content_hash'],
 recitation_items:['item_id','item_code','stage','subject_key','subject_label','module_key','module_title','title','prompt_text','rich_text',
   'full_text','blank_text','blank_answers_json','textbook_ref','memory_tip','sort_order','target_band','edition_tag']
};
const disallowed=/兼\u804c|高考中全脱产|初中衔接|待补充|占位草稿|见上题|\bTBD\b/u;
const str=value=>String(value??'').trim();
const size=value=>str(value).replace(/\s+/g,'').length;
const padding=num=>String(num).padStart(2,'0');
const digest=value=>createHash('sha256').update(str(value).normalize('NFKC').replace(/\s+/gu,'')).digest('hex');
const lines=value=>Array.isArray(value) ? value.join('\n') : str(value);
function normalizeTeacherLabels(value){
  if(typeof value==='string')return value.replace(/教师|名师/gu,'老师');
  if(Array.isArray(value))return value.map(normalizeTeacherLabels);
  if(value && typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,entry])=>[key,normalizeTeacherLabels(entry)]));
  return value;
}
const sqlValue=value=>typeof value==='number' ? String(value) : `'${String(value).replace(/'/g,"''")}'`;
const nodeIndex=Object.fromEntries(Object.keys(style).map(subject=>[subject,new Set(FULL_MANUAL_CATALOG.junior[subject].flatNodes.map(node=>node.nodeId))]));

function requireEnglish(row,index,label) {
  assert.equal(row.kind,englishGroups[index],label+' 语篇类别');
  assert.equal(Number(row.points),englishMarks[index],label+' 笔试分值');
  const study=row.study;
  assert.ok(row.kind==='supplement' ? study.itemCount>=englishCount[index] : study.itemCount===englishCount[index],label+' 语篇小题数');
  assert.ok(size(row.stem)>=65 && !/听力|listening\s+test|audio\s+track/i.test(row.stem),label+' 笔试材料缺失或含听力');
  assert.ok(study.translations?.length>=3,label+' 缺逐句精译');
  for(const line of study.translations)assert.ok(size(line.original)>=6&&size(line.plain)>=3,label+' 精译句对不完整');
  assert.ok(study.vocab?.length>=6&&study.vocab.length<=8,label+' 核心词数量');
  assert.equal(new Set(study.vocab.map(item=>item.word.toLowerCase())).size,study.vocab.length,label+' 重复词条');
  for(const item of study.vocab)assert.ok(['word','meaning','pos','wordFamily','confusable','textbookRef','sourceUrl'].every(key=>size(item[key])>0)
    && /(?:\bp\s*\.?\s*\d+|\d+\s*页)/i.test(item.textbookRef) && /^https:\/\//.test(item.sourceUrl),label+' 词汇教材定位或辨析缺字段');
  assert.ok(study.sentences?.length>=2&&study.sentences.every(item=>size(item.original)>=10&&size(item.structure)>=4&&size(item.plain)>=6),label+' 长难句主干缺字段');
  for(const kind of ['enToCn','cnToEn'])assert.ok(study.bilingual?.[kind]?.length===2&&study.bilingual[kind].every(item=>size(item.prompt)>=5&&size(item.answer)>=5),label+' 双向过关应为2+2');
}

function makeQuestion(subject,paper,item,index) {
  const name=`第${paper.number}套${style[subject].label}第${index+1}题`;
  assert.equal(Number(item.no),index+1,name+' 题号失配');
  assert.ok(Number.isInteger(item.points)&&item.points>0&&['选择','填空','解答'].includes(item.type),name+' 分值或类型无效');
  const node=item.nodeId || (subject==='en' ? `junior_en_c20_i${englishNodes[index]}` : null);
  assert.ok(nodeIndex[subject].has(node),name+' 考点未匹配 '+node);
  if(subject==='en')requireEnglish(item,index,name);
  const sections=item.study?.sections;
  assert.ok(sections?.length && sections.every(row=>size(row.heading)>=2&&size(row.body)>=5),name+' 解析字段不齐');
  if(subject==='phys')assert.deepEqual(sections.map(row=>row.heading),['考点定位','破题过程','规范步骤','易错预警','同源变式','微笔记'],name+' 4+2 板块不齐');
  const analysisSvg=item.study.diagramSvg || item.diagramSvg || '';
  const stemSvg=item.stemDiagramSvg || '';
  for(const svg of [analysisSvg,stemSvg].filter(Boolean)) validateDiagram(svg);
  const stem=str(item.stem);
  assert.ok(size(stem)>=15 && !disallowed.test(JSON.stringify(item)),name+' 题干或解析含占位');
  let answer=lines(item.answer);
  assert.ok(answer,name+' 答案为空');
  const checkedEquations=subject==='chem' ? [answer,...sections.filter(row=>row.heading!=='易错提醒').map(row=>row.body)]
    .reduce((total,text)=>total+countBalancedEquations(text),0) : 0;
  const options=(item.options || []).map((option,i)=>`${'ABCD'[i]}. ${str(option).replace(/^[A-D][.．、)）]\s*/,'')}`);
  if(item.type==='选择')assert.ok(options.length===4 && /^[A-D]$/.test(answer) && new Set(options.map(row=>row.slice(3))).size===4,name+' 选项或答案失配');
  const qId=`${SERIES}_${subject}_p${padding(paper.number)}_q${padding(index+1)}`;
  const study={...item.study,version:1,subject,paper:paper.number,number:item.no,points:item.points,topic: str(item.topic || item.kind),
    ...(item.kind ? {kind:item.kind} : {}),...(analysisSvg ? {diagramSvg:analysisSvg} : {})};
  const analysis=buildJuniorStudyDigest({q_id:qId,subject_key:subject,junior_study_json:study}).sections
    .map(block=>`【${block.heading}】\n${block.body}`).join('\n\n');
  const row={q_id:qId,stage:'junior',subject_key:subject,manual_node_id:node,difficulty:item.difficulty || '中等',question_type:item.type,
    stem_text:stem,options_json:JSON.stringify(options),answer_text:answer,analysis_text:analysis,diagram_svg:stemSvg,
    source_file_name:`湖北中考风格原创模拟·${style[subject].label}·第${padding(paper.number)}套`,paper_region:'湖北原创模拟',
    junior_study_json:JSON.stringify(study),text_hash:computeTextHash(stem),semantic_sig:computeSemanticSignature(stem),review_status:'approved'};
  const check=validateQuestionQualityGate(row);
  assert.ok(check.ok,name+' '+check.reasons.join('；'));
  return {no:item.no,points:item.points,kind:item.kind || item.type,juniorStudy:study,row,checkedEquations};
}

function makeRecitations(subject,paper,questions) {
  const sources=subject==='en' ? questions.flatMap(question=>{
    const {bilingual}=question.juniorStudy;
    return [...bilingual.enToCn.map(entry=>({...entry,category:'英译汉'})),...bilingual.cnToEn.map(entry=>({...entry,category:'汉译英'}))]
      .map((entry,index)=>({...entry,prompt:`第${question.no}组第${index+1}句 ${entry.category}：${entry.prompt}\n________`,nodeId:question.row.manual_node_id,qId:question.row.q_id}));
  }) : paper.recitations;
  assert.equal(sources?.length,subject==='en'?36:15,`第${paper.number}套${subject}默写数量`);
  return sources.map((entry,index)=>{
    const title=`初中${style[subject].label}第${padding(paper.number)}套 · ${entry.category} ${padding(index+1)}`;
    let prompt=str(entry.prompt);
    assert.equal([...prompt.matchAll(/_{4,}/g)].length,1,title+' 需一个预设空格');
    prompt=prompt.replace(/_{4,}/,'________');
    const answer=str(entry.answer);
    if(subject==='chem')countBalancedEquations(answer);
    assert.ok(size(answer)>=1&&size(entry.category)>=2&&!disallowed.test(prompt+answer),title+' 默写字段不齐');
    const full=prompt.replace('________',()=>answer);
    const id=`${SERIES}_${subject}_p${padding(paper.number)}_r${padding(index+1)}`;
    const canon=questions.find(q=>q.row.q_id===entry.qId || q.row.manual_node_id===entry.nodeId) || questions[index%questions.length];
    const node=entry.nodeId || canon.row.manual_node_id;
    assert.ok(nodeIndex[subject].has(node),title+' 学科考点不符');
    const memo={item_id:id,title,subject_key:subject,prompt_text:prompt,
      memory_tip:str(entry.memoryTip)||'先按题设复述，再核对关键词、条件、单位和顺序。'};
    const preset={...memo,item_code:id,stage:'junior',subject_label:style[subject].label,module_key:`${SERIES}_${subject}`,module_title:entry.category,
      rich_text:full,full_text:full,blank_text:prompt,blank_answers_json:JSON.stringify([{no:1,label:entry.category,answer}]),
      textbook_ref:str(entry.textbookRef)||`湖北中考风格原创模拟·${style[subject].label}·第${paper.number}套`,sort_order:paper.number*100+index,target_band:'zhongkao',edition_tag:SERIES};
    const bank={...memo,category:entry.category,content_text:full,difficulty_tier:'基础',priority_weight:80,manual_node_id:node,
      source_q_id:canon.row.q_id,source_type:SERIES,content_hash:digest(full)};
    assert.equal(getPresetRecitation(preset)?.answers[0]?.answer,answer,title+' 无法按预设直返');
    return {preset,bank};
  });
}

const packs=[];
for(const [subject,sources] of [['en',englishPapers],['phys',physicsPapers],['chem',chemistryPapers]]){
  assert.deepEqual(sources.map(row=>row.number),[1,2,3,4,5,6,7,8],subject+' 八套不齐');
  const papers=sources.map(normalizeTeacherLabels).map(paper=>{
    assert.equal(paper.questions.length,style[subject].size,subject+' 套卷题数');
    const questions=paper.questions.map((item,index)=>makeQuestion(subject,paper,item,index));
    assert.equal(questions.reduce((sum,item)=>sum+item.points,0),style[subject].marks,subject+' 套卷分数');
    return {number:paper.number,title:paper.title,subject,maxScore:style[subject].marks,questions,recitations:makeRecitations(subject,paper,questions)};
  });
  const questions=papers.flatMap(paper=>paper.questions);
  const recitations=papers.flatMap(paper=>paper.recitations);
  assert.equal(new Set(questions.map(q=>q.row.text_hash)).size,questions.length,subject+' 题干重复');
  assert.equal(new Set(recitations.map(q=>q.bank.content_hash)).size,recitations.length,subject+' 默写重复');
  packs.push({subject,papers,questions,recitations});
}
const qs=packs.flatMap(pack=>pack.questions.map(item=>item.row));
const allMem=packs.flatMap(pack=>pack.recitations);
const byId=new Map(qs.map(row=>[row.q_id,row]));

function sqlRow(table,row,guard) {
  const keys=columns[table];
  return `INSERT OR REPLACE INTO ${table} (${keys.join(', ')}) SELECT ${keys.map(key=>sqlValue(row[key])).join(', ')} WHERE ${guard};`;
}

const sql=['-- 中考英语（无听力）、物理与化学原创模拟，24套批次。',
  ...qs.map(q=>sqlRow('question_bank',q,`NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id=${sqlValue(q.q_id)} AND
    (stage<>'junior' OR subject_key<>${sqlValue(q.subject_key)} OR source_file_name IS NOT ${sqlValue(q.source_file_name)}))
    AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='junior' AND subject_key=${sqlValue(q.subject_key)} AND text_hash=${sqlValue(q.text_hash)} AND q_id<>${sqlValue(q.q_id)})`)),
  ...allMem.flatMap(({preset,bank})=>[
    sqlRow('art_recitation_bank',bank,`EXISTS (SELECT 1 FROM question_bank WHERE q_id=${sqlValue(bank.source_q_id)} AND stage='junior'
      AND subject_key=${sqlValue(bank.subject_key)} AND source_file_name=${sqlValue(byId.get(bank.source_q_id).source_file_name)})
      AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id=${sqlValue(bank.item_id)} AND (source_type<>'${SERIES}' OR subject_key<>${sqlValue(bank.subject_key)}))
      AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash=${sqlValue(bank.content_hash)} AND item_id<>${sqlValue(bank.item_id)})`),
    sqlRow('recitation_items',preset,`EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id=${sqlValue(bank.item_id)} AND subject_key=${sqlValue(bank.subject_key)} AND source_type='${SERIES}')
      AND NOT EXISTS (SELECT 1 FROM recitation_items WHERE (item_id=${sqlValue(preset.item_id)} OR item_code=${sqlValue(preset.item_code)})
      AND (item_id<>${sqlValue(preset.item_id)} OR edition_tag<>'${SERIES}' OR stage<>'junior' OR subject_key<>${sqlValue(preset.subject_key)}))`)
  ]),
  `SELECT subject_key,count(*) AS n FROM question_bank WHERE q_id GLOB '${SERIES}_*' GROUP BY subject_key;`,
  `SELECT subject_key,count(*) AS n FROM recitation_items WHERE edition_tag='${SERIES}' GROUP BY subject_key;`
].join('\n\n')+'\n';
const testDb=new DatabaseSync(':memory:');
try{
  testDb.exec(await readFile(new URL('../../schema.sql',import.meta.url),'utf8'));
  testDb.exec(sql);testDb.exec(sql);
  const same=(table,idKey,rows)=>{
    assert.equal(testDb.prepare(`SELECT count(*) AS n FROM ${table}`).get().n,rows.length,table);
    const get=testDb.prepare(`SELECT * FROM ${table} WHERE ${idKey}=?`);
    for(const row of rows){const actual=get.get(row[idKey]);for(const key of columns[table])assert.equal(actual[key],row[key],row[idKey]+' '+key);}
  };
  same('question_bank','q_id',qs);same('art_recitation_bank','item_id',allMem.map(row=>row.bank));same('recitation_items','item_id',allMem.map(row=>row.preset));
}finally{testDb.close();}
const report={series:SERIES,sqliteReplays:2,subjects:packs.map(pack=>({subject:pack.subject,papers:pack.papers.length,
  questions:pack.questions.length,presets:pack.recitations.length,diagrams:pack.questions.filter(item=>item.juniorStudy.diagramSvg || item.row.diagram_svg).length,
  equationsChecked:pack.questions.reduce((sum,item)=>sum+item.checkedEquations,0),
  distinctNodes:new Set(pack.questions.map(item=>item.row.manual_node_id)).size}))};
const out=new URL('./release/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('junior.sql',out),sql,'utf8');
await writeFile(new URL('quality.json',out),JSON.stringify(report,null,2)+'\n','utf8');
for(const pack of packs)await writeFile(new URL(pack.subject+'.json',out),JSON.stringify({series:SERIES,subject:pack.subject,papers:pack.papers},null,2)+'\n','utf8');
console.log(JSON.stringify(report,null,2));
