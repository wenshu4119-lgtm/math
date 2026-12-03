import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { makePacket, SERIES, SUBJECT } from './assemble.mjs';
import { validatePacket } from './validate.mjs';
import { historyChoices } from './history-choice-source.mjs';
import { geographyChoices } from './geography-choice-source.mjs';
import { historyTextbooks } from './history-textbook.mjs';
import { geographyTextbooks } from './geography-textbook.mjs';
import { historyWritten, geographyWritten } from './written-source.mjs';

const out = new URL('./release/',import.meta.url);
const string = value => `'${String(value).replace(/'/g,"''")}'`;
const val = value => typeof value==='number' ? String(value) : string(value);
const sqlPath = new URL('../../schema.sql',import.meta.url);
const rowList = packet => packet.papers.flatMap(paper=>paper.questions);
const recitFields = ['item_id','subject_key','category','title','prompt_text','content_text','memory_tip','difficulty_tier',
  'priority_weight','manual_node_id','source_q_id','source_type','content_hash'];

function insertQuestion(question) {
  const q=question.d1;
  const cols=Object.keys(q);
  return `INSERT OR REPLACE INTO question_bank (${cols.join(', ')})\nSELECT ${cols.map(key=>val(q[key])).join(', ')}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id=${string(q.q_id)} AND ` +
      `(stage<>'senior' OR subject_key<>${string(q.subject_key)} OR source_file_name IS NOT ${string(q.source_file_name)}))\n` +
    `AND NOT EXISTS (SELECT 1 FROM question_bank WHERE stage='senior' AND subject_key=${string(q.subject_key)} ` +
      `AND text_hash=${string(q.text_hash)} AND q_id<>${string(q.q_id)});`;
}

function insertRecitation(card, question) {
  const q = question.d1;
  return `INSERT OR REPLACE INTO art_recitation_bank (${recitFields.join(', ')})\nSELECT ${recitFields.map(key=>val(card[key])).join(', ')}\n` +
    `WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id=${string(card.source_q_id)} AND stage='senior' ` +
    `AND subject_key=${string(card.subject_key)} AND manual_node_id=${string(card.manual_node_id)} ` +
      `AND source_file_name=${string(q.source_file_name)} AND text_hash=${string(q.text_hash)})\n` +
    `AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE item_id=${string(card.item_id)} AND ` +
      `(subject_key<>${string(card.subject_key)} OR source_type<>${string(SERIES)} OR source_q_id<>${string(card.source_q_id)}))\n` +
    `AND NOT EXISTS (SELECT 1 FROM art_recitation_bank WHERE content_hash=${string(card.content_hash)} AND item_id<>${string(card.item_id)});`;
}

function insertAnalysisDiagram(question) {
  const q=question.d1;
  const id=`kb_${q.q_id}_svg`;
  return `INSERT OR REPLACE INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)\n` +
    `SELECT ${string(id)}, 'senior', 'geo', ${string(q.manual_node_id)}, '地理过程图解', ${string(`${q.source_file_name}第${question.number}题 · 过程图解`)}, ` +
    `${string(question.analysisDiagramSvg)}, ${string(q.source_file_name)}\n` +
    `WHERE EXISTS (SELECT 1 FROM question_bank WHERE q_id=${string(q.q_id)} AND stage='senior' AND subject_key='geo' AND source_file_name=${string(q.source_file_name)})\n` +
    `AND NOT EXISTS (SELECT 1 FROM knowledge_base_docs WHERE doc_id=${string(id)} AND ` +
    `(stage<>'senior' OR subject_key<>'geo' OR source_file_name IS NOT ${string(q.source_file_name)}));`;
}

function makeSql(packet) {
  return [`-- ${packet.subjectLabel} · ${SERIES} · 8 套湖北风格原创模拟`,
    '-- 同批次同来源标识可重跑。既有不同来源的同题干指纹或跨批次同 ID 会跳过。',
    '-- 题目先于对应默写条写入。请核对末尾语句返回的实际题量。',
    ...packet.papers.flatMap(paper=>[`-- ${paper.title}`,...paper.questions.flatMap(question=>[
      insertQuestion(question),...question.recitations.map(card=>insertRecitation(card,question)), ...(question.analysisDiagramSvg ? [insertAnalysisDiagram(question)] : [])
    ])]),
    `SELECT source_file_name,COUNT(*) AS questions FROM question_bank WHERE stage='senior' AND subject_key=${string(packet.subject)} ` +
      `AND q_id GLOB '${SERIES}_${packet.subject}_p*_q*' GROUP BY source_file_name ORDER BY source_file_name;`,
    `SELECT count(*) AS recitation_items FROM art_recitation_bank WHERE source_type=${string(SERIES)} AND subject_key=${string(packet.subject)};`
  ].join('\n\n')+'\n';
}

async function verifySql(outputs) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(await readFile(sqlPath,'utf8'));
    // Prove that applying the two packages twice preserves unrelated subjects and writes stable IDs.
    const sentinel=db.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig)
      VALUES (?,'senior',?,'基础','选择','只读对照','A','只读对照','sentinel','sentinel')`);
    sentinel.run('protected_math','math');
    sentinel.run('protected_en','en');
    for (let run=0;run<2;run++) for (const item of outputs) db.exec(item.sql);
    for (const {packet} of outputs) {
      const questions=rowList(packet);
      const actual=db.prepare('SELECT COUNT(*) AS n FROM question_bank WHERE stage=\'senior\' AND subject_key=?').get(packet.subject).n;
      const memory=db.prepare('SELECT COUNT(*) AS n FROM art_recitation_bank WHERE subject_key=? AND source_type=?').get(packet.subject,SERIES).n;
      const expectedMemory=questions.reduce((n,q)=>n+q.recitations.length,0);
      if (actual!==questions.length || memory!==expectedMemory) throw new Error(`SQLite 重跑后数量不一致 ${packet.subject} ${actual}/${memory}`);
      const rowById=db.prepare('SELECT * FROM question_bank WHERE q_id=?');
      const cardById=db.prepare('SELECT * FROM art_recitation_bank WHERE item_id=?');
      const diagramById=db.prepare('SELECT content_markdown FROM knowledge_base_docs WHERE doc_id=?');
      for (const question of questions) {
        const row=rowById.get(question.d1.q_id);
        if (!Object.entries(question.d1).every(([key,value])=>row[key]===value)) throw new Error(`题目字段往返失真 ${question.d1.q_id}`);
        for (const card of question.recitations) {
          const saved=cardById.get(card.item_id);
          if (!recitFields.every(key=>saved[key]===card[key])) throw new Error(`默写条字段往返失真 ${card.item_id}`);
        }
        if (question.analysisDiagramSvg && diagramById.get(`kb_${question.d1.q_id}_svg`)?.content_markdown!==question.analysisDiagramSvg) {
          throw new Error(`解析图 SVG 字段往返失真 ${question.d1.q_id}`);
        }
      }
    }
    const protectedRows=db.prepare("SELECT * FROM question_bank WHERE subject_key IN ('math','en') ORDER BY q_id").all();
    if (protectedRows.length!==2 || protectedRows.some(row=>row.analysis_text!=='只读对照')) throw new Error('数英对照数据发生变化');
    const formerlyOwned=rowList(outputs[0].packet)[0];
    db.prepare("UPDATE question_bank SET source_file_name='已审核旧记录', answer_text='旧答案' WHERE q_id=?").run(formerlyOwned.d1.q_id);
    db.prepare("UPDATE art_recitation_bank SET prompt_text='旧档案保留' WHERE item_id=?").run(formerlyOwned.recitations[0].item_id);
    db.exec(outputs[0].sql);
    const archivedQuestion=db.prepare('SELECT answer_text FROM question_bank WHERE q_id=?').get(formerlyOwned.d1.q_id);
    const archivedMemo=db.prepare('SELECT prompt_text FROM art_recitation_bank WHERE item_id=?').get(formerlyOwned.recitations[0].item_id);
    if (archivedQuestion.answer_text!=='旧答案' || archivedMemo.prompt_text!=='旧档案保留') throw new Error('跨来源同 ID 冲突未得到保护');
  } finally { db.close(); }
}

const specs = [
  ['hist',historyChoices,historyWritten,historyTextbooks],['geo',geographyChoices,geographyWritten,geographyTextbooks]
];
const outputs=[];
for (const [subject,choice,written,refs] of specs) {
  const packet=makePacket(subject,choice,written,refs);
  const {ok,summary,errors}=validatePacket(packet);
  if (!ok) {
    process.exitCode=1;
    console.error(errors.join('\n'));
  }
  outputs.push({packet,summary,sql:makeSql(packet)});
}
if (!process.exitCode) {
  await verifySql(outputs);
  await mkdir(out,{recursive:true});
  for (const {packet,sql} of outputs) {
    const name=SUBJECT[packet.subject].stem;
    await writeFile(new URL(`${name}.json`,out),JSON.stringify(packet,null,2)+'\n','utf8');
    await writeFile(new URL(`${name}.sql`,out),sql,'utf8');
  }
  const summary={series:SERIES,sqliteImport:'16 套、两次执行和逐字段往返通过',subjects:outputs.map(row=>row.summary)};
  await writeFile(new URL('coverage.json',out),JSON.stringify(summary,null,2)+'\n','utf8');
  console.log(JSON.stringify(summary,null,2));
}
