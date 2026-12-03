import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash, normalizeQuestionStem } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { buildChineseStudyDigest } from '../../chinese-study.mjs';
import { getPresetRecitation } from '../../preset-recitation.mjs';
import { firstPapers } from './papers-1-5.mjs';
import { lastPapers } from './papers-6-10.mjs';

const SERIES='art_hubei_cn_v1';
const columns = {
  question_bank:['q_id','stage','subject_key','manual_node_id','difficulty','question_type','stem_text','options_json','answer_text','analysis_text',
    'source_file_name','paper_region','cn_study_json','text_hash','semantic_sig','review_status'],
  art_recitation_bank:['item_id','subject_key','category','title','prompt_text','content_text','memory_tip','difficulty_tier','priority_weight',
    'manual_node_id','source_q_id','source_type','content_hash'],
  recitation_items:['item_id','item_code','stage','subject_key','subject_label','module_key','module_title','title','prompt_text','rich_text',
    'full_text','blank_text','blank_answers_json','textbook_ref','memory_tip','sort_order','target_band','edition_tag']
};
const spec = {
  info:[[1,2,3,4,5],19,280],lit:[[6,7,8,9],16,350],classical:[[10,11,12,13,14],20,65],poem:[[15,16],9,23],
  dicta:[[17],6,0],language:[[18,19,20,'21–22'],20,65],essay:[[23],60,45]
};
const mappedNodes = {
  1:'14_i5',2:'14_i6',3:'14_i7',4:'14_i11',5:'14_i14',6:'15_i6',7:'15_i7',8:'15_i9',9:'15_i18',
  10:'10_i12',11:'11_i6',12:'10_i13',13:'10_i15',14:'10_i14',15:'12_i5',16:'12_i7',17:'13_i1',18:'2_i6',
  19:'3_i2',20:'1_i4','21–22':'6_i10',23:'16_i2'
};
const standardPoints={1:3,2:3,3:3,4:4,5:6,6:3,7:3,8:4,9:6,10:3,11:3,12:3,13:8,14:3,15:3,16:6,17:6,23:60};
const standardChoices=new Set(['1','2','3','6','7','11','12','15']);
const labels={mingju:'名篇名句默写',shici:'文言实词',translation:'文言长句直译',culture:'文学文化常识',reading:'语用阅读'};
const memoNodes={mingju:'13_i1',shici:'10_i1',translation:'10_i15',culture:'11_i6',reading:'14_i5'};
const EMPTY = /兼\u804c|高考中全脱产|初中衔接|(?:题干|答案|解析)待补|待补充|\bTBD\b|占位草稿|答案略/u;
const local = value=>String(value??'').trim();
const plain = value=>Array.isArray(value) ? value.filter(Boolean).join('\n') : local(value);
const size = value=>local(value).replace(/\s+/gu,'').length;
const everyText = (value)=>Array.isArray(value) && value.length>0 && value.every(item=>size(item)>0);
const pad=n=>String(n).padStart(2,'0');
const hash=text=>createHash('sha256').update(local(text).normalize('NFKC').replace(/\s+/gu,'')).digest('hex');
const sqlValue=value=>typeof value==='number'?String(value):`'${String(value).replace(/'/g,"''")}'`;
const allNodes=new Set(FULL_MANUAL_CATALOG.senior.cn.flatNodes.map(node=>node.nodeId));
const useNode=(explicit,fallback)=>{
  const node=explicit || 'senior_cn_c'+fallback;
  assert.ok(allNodes.has(node),'语文考点缺失 '+node);
  return node;
};

function validateTranslation(group, source) {
  if (!['classical','poem'].includes(group.key)) return;
  assert.ok(group.translation?.length>=4,source+' 缺逐句精译');
  const normalized = normalizeQuestionStem(group.text);
  for (const line of group.translation) {
    assert.ok(size(line.original)>=2 && size(line.plain)>=4 && size(plain(line.notes))>=4,source+' 精译字段不完整');
    assert.ok(normalized.includes(normalizeQuestionStem(line.original)),source+' 精译原句不在材料中 '+line.original);
  }
  const covered=group.translation.map(line=>normalizeQuestionStem(line.original)).join('');
  // Titles and provenance often appear outside the main paragraphs.
  assert.ok(covered.length>=normalized.length*.72,source+' 译文未覆盖主体语篇');
}

function validateEssay(value,source) {
  assert.ok(value && everyText(value.keywords) && value.keywords.length>=2,source+' 作文审题关键词不全');
  for (const [track,target] of [['basic',45],['advanced',52]]) {
    const row=value[track];
    assert.ok(row?.target===target && everyText(row.outline) && row.outline.length>=4,source+' 缺训练版提纲 '+track);
    assert.ok(everyText(row.sample) && row.sample.length>=5 && size(row.sample.join(''))>=730,source+' 范文字数不足 '+track+' '+size(row?.sample?.join('')));
  }
  assert.notEqual(value.basic.sample.join(''),value.advanced.sample.join(''),source+' 两轨范文重复');
}

function createQuestion(paper,group,item) {
  const number=String(item.no).replace(/[~—-]/gu,'–');
  const source=`第 ${paper.number} 套 ${group.key} ${number}`;
  const qId=`${SERIES}_p${pad(paper.number)}_${group.key}_q${pad(number.split('–')[0])}`;
  const points=Number(item.points);
  const {ask,type}=item;
  assert.ok(['选择','解答','填空'].includes(type)&&size(ask)>=4&&Number.isInteger(points)&&points>0,source+' 题目或分值缺失');
  if(Object.hasOwn(standardPoints,number)) assert.equal(points,standardPoints[number],source+' 不符合各题卷面分值');
  if(standardChoices.has(number)) assert.equal(type,'选择',source+' 应为单项选择');
  if(number==='17') assert.equal(type,'填空',source+' 名句默写须保留六空');
  assert.ok(size(item.signal)>=4 && size(plain(item.evidence))>=3,source+' 缺少题型识别或定位线索');
  assert.ok(item.scoring?.length && item.scoring.every(point=>Number.isInteger(point.points)&&point.points>0&&size(point.text)>=5),source+' 无有效采分项');
  assert.equal(item.scoring.reduce((total,r)=>total+r.points,0),points,source+' 采分不守恒');
  let options=[];
  let answer=plain(item.answer);
  if (type==='选择') {
    assert.ok(item.options?.length===4 && everyText(item.options),source+' 选择题选项不足');
    options=item.options.map((value,index)=>`${'ABCD'[index]}. ${local(value).replace(/^[A-D][.．、)）]\s*/u,'')}`);
    assert.equal(new Set(options.map(value=>value.slice(3))).size,4,source+' 选项重复');
    assert.match(answer,/^[ABCD]$/,source+' 选择题答案应为单项字母');
  }
  if (group.key==='dicta') {
    assert.ok(item.blanks?.length===3 && item.blanks.every(row=>size(row.prompt)>=7 && row.answers?.length===2 && everyText(row.answers)),source+' 需三小题六空');
    answer=item.blanks.flatMap(row=>row.answers).join('\n');
  }
  if (number==='21–22') {
    assert.deepEqual(item.parts?.map(part=>Number(part.no)),[21,22],source+' 语用分题题号必须为21和22');
    assert.ok(item.parts.every(part=>size(part.ask)>=5&&size(part.answer)>=5&&part.points>0),source+' 合并语用小题缺材料或答案');
    assert.equal(item.parts.reduce((sum,part)=>sum+part.points,0),points,source+' 合并语用分值不守恒');
    answer=item.parts.map(part=>`第${part.no}题 ${part.answer}`).join('\n');
  }
  if (group.key==='essay') validateEssay(item.essay,source);
  assert.ok(size(answer)>0,source+' 参考答案为空');
  const fragments=group.key==='dicta'
    ? [`第17题（6分）按下列语境补写名篇名句，共六空。`,...item.blanks.map((part,index)=>`（${index+1}）${part.prompt}`),'请按照六个空位的顺序填写，各空之间换行。']
    : [local(group.text),`第${number}题（${points}分）${item.parts?.length ? '' : local(ask)}`,
      ...(item.parts || []).map(part=>`第${part.no}题（${part.points}分）${part.ask}`)];
  const stem=fragments.filter(Boolean).join('\n');
  const study={version:1,paper:paper.number,
    group:{key:group.key,id:`${SERIES}_p${pad(paper.number)}_${group.key}`,title:group.title,text:local(group.text),...(group.translation ? {translation:group.translation}:{}),
      positions:group.questions.map(question=>question.no)},
    question:{no:number,points,ask:local(ask),signal:local(item.signal),evidence:plain(item.evidence),scoring:item.scoring,
      ...(item.optionDiagnostics || item.diagnostics ? {optionDiagnostics:item.optionDiagnostics || item.diagnostics}:{}),
      ...(item.parts ? {parts:item.parts}:{}),...(item.blanks ? {blanks:item.blanks}:{}),...(item.essay ? {essay:item.essay}:{})}};
  const cn=JSON.stringify(study);
  const analysis=buildChineseStudyDigest({subject_key:'cn',cn_study_json:cn}).sections.map(item=>`【${item.heading}】\n${item.body}`).join('\n\n');
  const row={q_id:qId,stage:'senior',subject_key:'cn',manual_node_id:useNode(item.nodeId,mappedNodes[number]),difficulty:group.key==='essay'?'中等':item.difficulty||'中等',
    question_type:type,stem_text:stem,options_json:JSON.stringify(options),answer_text:answer,analysis_text:analysis,
    source_file_name:`湖北新高考风格原创模拟·高中语文·第${pad(paper.number)}套`,paper_region:'湖北原创模拟',cn_study_json:cn,
    text_hash:computeTextHash(stem),semantic_sig:computeSemanticSignature(stem),review_status:'approved'};
  assert.ok(!EMPTY.test(JSON.stringify(row)),source+' 含占位或禁用文字');
  const checked=validateQuestionQualityGate(row);
  assert.ok(checked.ok,source+' '+checked.reasons.join('；'));
  return {no:number,points,source:study.group.id,ask:local(ask),row};
}

function identifyCategory(raw) {
  const cat=local(raw);
  if (Object.hasOwn(labels,cat)) return cat;
  if (/直译|翻译|长句/.test(cat)) return 'translation';
  if (/名句|默写|古诗文|诗文背诵/.test(cat)) return 'mingju';
  if (/实词|虚词|活用|词义|文言/.test(cat)) return 'shici';
  if (/文化|常识|文学/.test(cat)) return 'culture';
  if (/语用|阅读|语文|修辞|语言|标点|作文|鉴赏/.test(cat)) return 'reading';
  throw new Error('无法识别的语文默写分类 '+cat);
}

function createRecitations(paper,q) {
  const authored=paper.recitations.map(item=>{
    const prompt=local(item.prompt).replace(/_{4,}/,'________');
    const answer=local(item.answer);
    return {prompt,answer,filled:prompt.replace('________',()=>answer),index:prompt.indexOf('________')};
  });
  return paper.recitations.map((item,index)=>{
    const category=identifyCategory(item.category);
    const raw=local(item.prompt);
    assert.equal([...raw.matchAll(/_{4,}/g)].length,1,`第 ${paper.number} 套默写 ${index+1} 需一处预设空格`);
    const {answer,prompt,filled,index:gapIndex}=authored[index];
    const complementary=category==='mingju' ? authored.find(row=>row.filled===filled && row.index!==gapIndex) : null;
    const blank=complementary ? `${gapIndex<complementary.index?'从下句反推上句':'从上句续写下句'}。${prompt}` : prompt;
    assert.ok(size(blank)>8&&size(answer)>0&&!EMPTY.test(blank+answer),`第${paper.number}套默写${index+1}字段异常`);
    const full=blank.replace('________',()=>answer);
    const id=`${SERIES}_p${pad(paper.number)}_r${pad(index+1)}`;
    const no={mingju:'17',shici:'11',translation:'13',culture:'11',reading:'4'}[category];
    const common={item_id:id,title:`第${pad(paper.number)}套 ${labels[category]} · ${pad(index+1)}`,
      prompt_text:blank,memory_tip:local(item.memoryTip)||`回到第${paper.number}套对应材料核对字词、语境和固定搭配。`};
    const bank={...common,subject_key:'cn',category:labels[category],content_text:full,difficulty_tier:'基础',priority_weight:82,
      manual_node_id:useNode(item.nodeId,memoNodes[category]),source_q_id:q.find(row=>row.no===no).row.q_id,source_type:SERIES,content_hash:hash(full)};
    const preset={...common,item_code:id,stage:'senior',subject_key:'cn',subject_label:'语文',module_key:category,module_title:labels[category],
      rich_text:full,full_text:full,blank_text:blank,blank_answers_json:JSON.stringify([{no:1,label:labels[category],answer}]),
      textbook_ref:local(item.textbookRef || item.source)||`高中语文原创模拟第${paper.number}套及第${no}题材料`,
      sort_order:paper.number*100+index,target_band:'art_420_480',edition_tag:SERIES};
    assert.equal(getPresetRecitation(preset)?.answers[0]?.answer,answer,`${id}预设挖空序列化错误`);
    return {bank,preset};
  });
}

function makePacket() {
  const papers=[...firstPapers,...lastPapers].sort((a,b)=>a.number-b.number);
  assert.deepEqual(papers.map(row=>row.number),[1,2,3,4,5,6,7,8,9,10]);
  const seen={group:new Set(),stem:new Set(),memorization:new Set()};
  return papers.map(paper=>{
    const q=[];
    assert.deepEqual(paper.groups.map(group=>group.key),Object.keys(spec),`第${paper.number}套题组次序失配`);
    for(const group of paper.groups){
      const [order,points,min]=spec[group.key];
      const source=`第${paper.number}套 ${group.key}`;
      assert.ok(size(group.title)>=2 && size(group.text)>=min,source+' 材料长度不够');
      const signature=hash(group.text);
      if(min){assert.ok(!seen.group.has(signature),source+' 材料重复');seen.group.add(signature);}
      assert.deepEqual(group.questions.map(item=>String(item.no).replace(/[~—-]/gu,'–')),order.map(String),source+' 题号缺失');
      assert.equal(group.questions.reduce((sum,item)=>sum+item.points,0),points,source+' 题组分值错误');
      validateTranslation(group,source);
      for(const item of group.questions){
        const row=createQuestion(paper,group,item);
        assert.ok(!seen.stem.has(row.row.text_hash),source+' 重复题干');
        seen.stem.add(row.row.text_hash);q.push(row);
      }
    }
    assert.equal(q.length,22);
    assert.equal(q.reduce((sum,item)=>sum+item.points,0),150);
    assert.equal(paper.recitations.length,25,`第${paper.number}套默写数量`);
    const recitations=createRecitations(paper,q);
    for(const entry of recitations){
      const fingerprint=entry.bank.content_hash;
      assert.ok(!seen.memorization.has(fingerprint),'重复默写 '+entry.bank.item_id);
      seen.memorization.add(fingerprint);
    }
    return {number:paper.number,title:paper.title,maxScore:150,groups:paper.groups.map(({questions,...group})=>({...group,questions:questions.map(row=>row.no)})),questions:q,recitations};
  });
}

const entries=makePacket();
const questions=entries.flatMap(paper=>paper.questions.map(item=>item.row));
const sourcesById=new Map(questions.map(question=>[question.q_id,question.source_file_name]));
const memory=entries.flatMap(paper=>paper.recitations);
const totals=Object.fromEntries(Object.entries(labels).map(([key,label])=>[label,memory.filter(item=>item.preset.module_key===key).length]));
assert.equal(questions.length,220);assert.equal(memory.length,250);
assert.ok(totals.名篇名句默写>=50 && totals.文言实词>=40 && totals.文言长句直译>=20,'每日两轨材料储量不足');

function sqlRow(table,row,guard){
  const names=columns[table];
  assert.ok(names.every(key=>row[key]!==undefined && (typeof row[key]==='number' || size(row[key])>=1)),`空字段 ${table} ${row.q_id||row.item_id}`);
  return `INSERT OR REPLACE INTO ${table} (${names.join(', ')}) SELECT ${names.map(key=>sqlValue(row[key])).join(', ')} WHERE ${guard};`;
}

const batchSql=[`-- ${SERIES} 10套高中语文原创模拟，22条/套，250个预设默写。`,
  ...questions.map(q=>sqlRow('question_bank',q,`NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id=${sqlValue(q.q_id)}
    AND (stage<>'senior' OR subject_key<>'cn' OR source_file_name IS NOT ${sqlValue(q.source_file_name)}))
    AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key='cn' AND text_hash=${sqlValue(q.text_hash)} AND q_id<>${sqlValue(q.q_id)})`)),
  ...memory.flatMap(({bank,preset})=>[
    sqlRow('art_recitation_bank',bank,`EXISTS (SELECT 1 FROM question_bank WHERE q_id=${sqlValue(bank.source_q_id)} AND stage='senior' AND subject_key='cn'
      AND source_file_name=${sqlValue(sourcesById.get(bank.source_q_id))})
      AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id=${sqlValue(bank.item_id)} AND (source_type<>'${SERIES}' OR subject_key<>'cn'))
      AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash=${sqlValue(bank.content_hash)} AND item_id<>${sqlValue(bank.item_id)})`),
    sqlRow('recitation_items',preset,`EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id=${sqlValue(bank.item_id)} AND subject_key='cn' AND source_type='${SERIES}')
      AND NOT EXISTS (SELECT 1 FROM recitation_items WHERE (item_id=${sqlValue(preset.item_id)} OR item_code=${sqlValue(preset.item_code)})
      AND (item_id<>${sqlValue(preset.item_id)} OR edition_tag<>'${SERIES}' OR stage<>'senior' OR subject_key<>'cn'))`)
  ]),
  `SELECT source_file_name,count(*) AS questions FROM question_bank WHERE q_id GLOB '${SERIES}_*' GROUP BY source_file_name;`,
  `SELECT count(*) AS presets FROM recitation_items WHERE edition_tag='${SERIES}' AND subject_key='cn';`
].join('\n\n')+'\n';

const localDb = new DatabaseSync(':memory:');
try {
  localDb.exec(await readFile(new URL('../../schema.sql',import.meta.url),'utf8'));
  for(let retry=0;retry<2;retry++) localDb.exec(batchSql);
  const same=(table,idKey,rows)=>{
    assert.equal(localDb.prepare(`SELECT count(*) AS n FROM ${table}`).get().n,rows.length);
    const get=localDb.prepare(`SELECT * FROM ${table} WHERE ${idKey}=?`);
    for (const row of rows){const read=get.get(row[idKey]);assert.ok(read, row[idKey]);for(const key of columns[table])assert.equal(read[key],row[key],row[idKey]+' '+key);}
  };
  same('question_bank','q_id',questions);same('art_recitation_bank','item_id',memory.map(row=>row.bank));same('recitation_items','item_id',memory.map(row=>row.preset));
} finally { localDb.close(); }

const report={series:SERIES,papers:10,questions:questions.length,fixedPresets:memory.length,categoryCounts:totals,
  classicalPassages:10,poetryPassages:10,essayPrompts:10,essaySamples:20,
  translationLines:entries.flatMap(paper=>paper.groups).reduce((count,group)=>count+(group.translation?.length||0),0),
  simulatedMarks:entries.map(paper=>paper.maxScore),sqliteReplays:2};
const out = new URL('./release/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('./chinese.sql',out),batchSql,'utf8');
await writeFile(new URL('./chinese.json',out),JSON.stringify({report,papers:entries},null,2)+'\n','utf8');
await writeFile(new URL('./quality.json',out),JSON.stringify(report,null,2)+'\n','utf8');
console.log(JSON.stringify(report,null,2));
