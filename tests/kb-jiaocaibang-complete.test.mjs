import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  auditKnowledgeSnapshot, buildInsertBatch, preflightKnowledgePack, prepareKnowledgeBatches, runKnowledgeBatches
} from '../scripts/kb-jiaocaibang-complete.mjs';

const subjects = ['cn','math','en','phys','chem','bio','politics','hist','geo'];
const publication = 'https://www.pep.com.cn/';
const replicaDate = '2026-12-03T05:30:00Z';

function makeFixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  const setNode = db.prepare('INSERT INTO manual_nodes (node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,?,?,?,1,?)');
  const setQuestion = db.prepare("INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,paper_year,paper_region,review_status) VALUES (?,?,?,?,'基础','解答',?,?,?, ?, ?,?, ?,?,'approved')");
  setQuestion.run('retained_question','senior','math','unused_question_node','原备份题干','原答案','解析','id','sig','原卷','2024','原地区');
  const sections = [];
  const entries = [];
  for (const stage of ['junior','senior']) for (const subjectKey of (stage === 'junior' ? subjects.slice(0,5) : subjects)) {
    const id = stage + '_' + subjectKey;
    const title = '用例考点 ' + id;
    const stem = '写出' + title + '的判断依据与结论。';
    setNode.run(id,stage,subjectKey,subjectKey,title);
    sections.push({ stage,subjectKey,bookId:'book-'+id,bookTitle:'测试分册',edition:'测试版次',
      chapterId:'chapter-'+id,chapterTitle:'测试单元',sectionId:'section-'+id,title,sourceUrl:publication });
    entries.push({
      kbId:'kb_'+id,stage,subjectKey,bookId:'book-'+id,sectionId:'section-'+id,
      base:{ title,category:'核心概念' },sourceUrl:publication,
      svgDiagram:'<svg viewBox="0 0 100 60"><line x1="5" y1="12" x2="70" y2="12"/><text x="10" y="24">条件</text></svg>',
      studyGuide:{
        foundation:{ principle:'从题设条件出发，再写明结论。',keywords:['条件'],rules:[
          {title:'前提',body:'先标出已知条件。'}, {title:'边界',body:'写出成立范围。'}, {title:'结果',body:'给出带限定的结论。'}
        ]},
        methods:{ explanation:'逐项核对题设并写出推出的关系。',diagramAlt:'条件指向结果',
          mnemonic:'核对条件再给结论',answerTemplate:'根据已知条件，说明它支撑的判断，再作有范围的结论。',
          applicationSteps:[{title:'列已知',body:'从题干找信息。'},{title:'搭关系',body:'逐项写依据。'},{title:'写结论',body:'核对适用范围。'}]},
        example:{ stem,answer:'按限定条件列式。',scoring:'条件和结论分开采分。',
          steps:[{title:'列条件',body:'保留题干给定的范围。',comment:'限定词必须完整。'},
            {title:'写结论',body:'根据题设给出结论。',comment:'把给定条件列在结论前。'}]},
        pitfalls:[{trap:'漏条件',correct:'写明已知。'},{trap:'泛化结论',correct:'限定结论。'}],
        pitfallAnalysis:[{title:'条件漏写',body:'条件缺失使读者无法复核。'},{title:'范围错误',body:'结论只在给定范围有效。'}],
        pitfallMnemonic:'抄全条件，圈出范围。'
      },
      review:{ reviewedBy:'test-reviewer',reviewedAt:replicaDate,textbookLocatorVerified:true,teachingContentVerified:true }
    });
  }
  db.prepare("INSERT INTO knowledge_base(kb_id,node_id,subject_key,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison) VALUES ('kb_junior_math','junior_math','math','核心概念','旧卡标题','旧卡说明','测试版次 第12页','旧公式','[]')").run();
  return { db, pack:{ curriculum:{ review:{ complete:true,evidenceUrl:publication },sections },entries } };
}

const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');

test('完整清单通过后只追加知识卡与补充，重复执行保留原卡和原题快照', async t => {
  const { db, pack } = makeFixture(t);
  const before = auditKnowledgeSnapshot(db);
  assert.equal(before.knowledgeCards,1);
  assert.equal(before.existingLegacyMappings,1);
  const plan = await preflightKnowledgePack(db,pack);
  assert.deepEqual(plan.errors,[]);
  assert.equal(plan.entries.length,14);
  const sql = buildInsertBatch(plan.entries);
  db.exec(sql);
  db.exec(sql);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM knowledge_base").get().n,14);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM knowledge_card_supplements").get().n,14);
  assert.equal(db.prepare("SELECT title FROM knowledge_base WHERE kb_id='kb_junior_math'").get().title,'旧卡标题');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM question_bank").get().n,1);
  assert.equal(db.prepare("SELECT node_id FROM knowledge_base WHERE kb_id='kb_junior_phys'").get().node_id,'');
  assert.equal(db.prepare("SELECT node_id FROM knowledge_base WHERE kb_id='kb_junior_math'").get().node_id,'junior_math');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM knowledge_card_supplements WHERE mother_q_id IS NOT NULL").get().n,0);
});

test('全量门禁拒绝缺章、存量换学科、猜测页码及英语音频材料', async t => {
  const { db, pack } = makeFixture(t);
  const gaps = structuredClone(pack);
  gaps.entries.find(row => row.kbId === 'kb_junior_math').subjectKey = 'phys';
  gaps.entries.find(row => row.kbId === 'kb_senior_en').studyGuide.example.stem = 'You will hear a conversation.';
  gaps.entries.find(row => row.kbId === 'kb_senior_geo').verifiedPage = 32;
  const outcome = await preflightKnowledgePack(db,gaps);
  assert.equal(outcome.approved,false);
  assert.ok(outcome.remainingCardIds.includes('kb_junior_math'));
  assert.equal(outcome.remainingSections.length,3);
  for (const id of ['kb_junior_math','kb_senior_en','kb_senior_geo']) assert.ok(outcome.errors.some(row => row.id===id));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM knowledge_card_supplements").get().n,0);
});

test('限流和丢失回应自动复核重试，断点续跑不会重复写入', async t => {
  const { db, pack } = makeFixture(t);
  const plan = await preflightKnowledgePack(db,pack);
  const directory = await mkdtemp(join(tmpdir(),'kb-jiaocaibang-'));
  t.after(() => rm(directory,{recursive:true,force:true}));
  const config = { checksum:'a'.repeat(64), checkpointFile:join(directory,'state.json'), outputDirectory:join(directory,'sql') };
  const state = await prepareKnowledgeBatches(plan,config);
  let available = false;
  let probes = 0;
  let writes = 0;
  const waits = [];
  const io = {
    checkpointFile:config.checkpointFile,
    async verifyBatch() {
      if (++probes === 1) throw Object.assign(new Error('429'),{retryable:true});
      return available;
    },
    async writeBatch() {
      writes++;
      available = true;
      throw Object.assign(new Error('响应中断'),{retryable:true});
    },
    async wait(ms) { waits.push(ms); }
  };
  assert.equal((await runKnowledgeBatches(state,io)).status,'applied');
  assert.deepEqual(waits,[1000,2000]);
  assert.equal(writes,1);
  const resumed = await prepareKnowledgeBatches(plan,config);
  assert.equal(resumed.appliedCardIds.length,14);
  await runKnowledgeBatches(resumed,io);
  assert.equal(writes,1);
  const disk = JSON.parse(await readFile(config.checkpointFile,'utf8'));
  assert.equal(disk.appliedSections.length,14);
});
