import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getPresetRecitation,withExplicitRecitationFields } from '../preset-recitation.mjs';
import { getFiveSubjectRecitationPack } from '../combat-upgrade-engine.mjs';
import { DatabaseSync } from 'node:sqlite';

test('历史已入库的320条题面按原位置截取标准答案',()=>{
  const packet=JSON.parse(readFileSync(new URL('../scripts/art-history-geo-qbank/release/history.json',import.meta.url),'utf8'));
  const memory=packet.papers.flatMap(paper=>paper.questions.flatMap(question=>question.recitations));
  assert.equal(memory.length,320);
  for(const row of memory){
    const result=getPresetRecitation(row);
    assert.equal(result?.clozeText,row.prompt_text,row.item_id);
    assert.equal(result?.answers[0]?.answer,row.cloze_answer,row.item_id);
  }
});

test('精确预设优先于旧内容，普通旧题不伪造空位',()=>{
  const old={subject_key:'hist',prompt_text:'请背诵旧条目',content_text:'战后铁路路网恢复。'};
  assert.equal(getPresetRecitation(old),null);
  assert.equal(getPresetRecitation({...old,prompt_text:'答案为________。'}),null);
  const preset={subject_key:'cn',prompt_text:'请选择____',content_text:'请选择旧数据',blank_text:'句首________，句尾________。',
    blank_answers_json:JSON.stringify([{no:1,answer:'先说明条件',label:'条件'},'再落到结果'])};
  assert.deepEqual(getPresetRecitation(preset),{clozeText:preset.blank_text,
    answers:[{no:1,label:'条件',answer:'先说明条件'},{no:2,label:'预设考点',answer:'再落到结果'}]});
});

test('SQLite集成读取语文权威预设，旧史料仍保留前端兜底和分页授权',async()=>{
  const sql=new DatabaseSync(':memory:');
  try {
    sql.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
    sql.exec(`INSERT INTO recitation_items (item_id,item_code,stage,subject_key,subject_label,module_key,module_title,title,rich_text,full_text,blank_text,blank_answers_json)
      VALUES ('cn_preset','cn_preset','senior','cn','语文','test','测试','用语基础','文本','文本','关键条件________','["文言语境"]')`);
    const insert=sql.prepare(`INSERT INTO art_recitation_bank (item_id,subject_key,category,title,prompt_text,content_text,manual_node_id,content_hash)
      VALUES (?,?,?,?,?,?,?,?)`);
    insert.run('cn_preset','cn','名句','例题','旧提示','旧正文','senior_cn_c10_i1','cn_hash');
    insert.run('hist_old','hist','时空','战后重建','请背诵','战后基础设施恢复。','senior_hist_c18_i1','hist_hash');
    const db={prepare(query){return{bind(...args){return{all:async()=>({results:sql.prepare(query).all(...args)})};}};}};
    const resolved=await withExplicitRecitationFields(db,[{item_id:'cn_preset',subject_key:'hist'}]);
    assert.equal(resolved[0].blank_text,undefined);
    const packet=await getFiveSubjectRecitationPack(db,{stage:'senior',isMember:true,limit:30});
    assert.equal(packet.items.length,2);
    assert.deepEqual(packet.items.find(item=>item.itemId==='cn_preset').clozeAnswers,[{no:1,label:'预设考点',answer:'文言语境'}]);
    assert.deepEqual(packet.items.find(item=>item.itemId==='hist_old').clozeAnswers,[]);
  } finally {sql.close();}
});
