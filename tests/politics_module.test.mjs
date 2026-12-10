import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  FULL_MANUAL_CATALOG,
  SENIOR_POLITICS_BOOK_GROUPS,
  findManualNodeById
} from '../manual-catalog.mjs';
import {
  normalizePoliticsStudyPayload,
  computePoliticsStudyCharCount,
  inspectSeniorPoliticsEnrichmentQuality,
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';
import worker from '../paper-worker.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createSqliteD1Adapter(sqliteDb) {
  function makePrepared(sql) {
    const execWithBinds = (args) => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => {
          const row = sqliteDb.prepare(sql).get(...bound);
          return row ?? null;
        },
        all: async () => {
          const results = sqliteDb.prepare(sql).all(...bound);
          return { results };
        },
        run: async () => {
          const info = sqliteDb.prepare(sql).run(...bound);
          return { meta: { changes: Number(info.changes || 0) } };
        }
      };
    };
    return {
      bind: (...args) => execWithBinds(args),
      first: async () => execWithBinds([]).first(),
      all: async () => execWithBinds([]).all(),
      run: async () => execWithBinds([]).run()
    };
  }

  return {
    prepare: (sql) => makePrepared(sql),
    batch: async (preparedList) => {
      const results = [];
      for (const p of preparedList) {
        results.push(await p.run());
      }
      return results;
    }
  };
}

function makeEnv(d1) {
  return {
    DB: d1,
    STUDENT_ACCESS_CODE: 'test-student',
    ADMIN_ACCESS_CODE: 'test-admin',
    PAPER_AI_ENABLED: 'false',
    ASSETS: { fetch: async () => new Response('ok') }
  };
}

async function callApi(env, urlPath, { method = 'GET', body = null, code = 'test-student' } = {}) {
  const req = new Request(`https://localhost${urlPath}`, {
    method,
    headers: {
      'X-Paper-Access-Code': code,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await worker.fetch(req, env);
  const json = await res.json();
  return { status: res.status, json };
}

test('High School Politics catalog structure & 7 unified textbooks mapping', () => {
  const pol = FULL_MANUAL_CATALOG.senior.politics;
  assert.equal(pol.totalNodes, 512);
  assert.equal(pol.chapters.length, 24);
  assert.equal(SENIOR_POLITICS_BOOK_GROUPS.length, 7);

  const coveredCh = new Set();
  for (const bk of SENIOR_POLITICS_BOOK_GROUPS) {
    const resolved = findManualNodeById(bk.nodeId);
    assert.ok(resolved);
    assert.equal(resolved.subjectKey, 'politics');
    assert.deepEqual(resolved.chapterIds, bk.chapterIds);
    bk.chapterIds.forEach(c => coveredCh.add(c));
  }
  assert.equal(coveredCh.size, 24);

  const allNode = findManualNodeById('all_senior_politics');
  assert.ok(allNode);
  assert.equal(allNode.stage, 'senior');
  assert.equal(allNode.subjectKey, 'politics');
});

test('Politics 5-module flagship quality gate validates 2025 Hubei sample + Batch 1 (80 total, 24/24 chapters) & rejects incomplete payloads', () => {
  const sample = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'output', 'exam-json', 'senior_politics_sample1_2025_hubei.json'), 'utf8'));
  assert.equal(sample.total, 20);
  assert.equal(sample.items.length, 20);

  for (const row of sample.items) {
    const gate = validateQuestionQualityGate(row, { requirePoliticsEnrichment: true });
    assert.equal(gate.ok, true, `${row.q_id} failed gate: ${gate.reasons.join(';')}`);
    const rich = inspectSeniorPoliticsEnrichmentQuality(row);
    assert.equal(rich.pass, true);
    assert.ok(computePoliticsStudyCharCount(rich.study) >= 650);
    assert.ok(rich.study.recitationSummary.length >= 2);
  }

  const batch1 = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'output', 'exam-json', 'senior_politics_batch1_3papers.json'), 'utf8'));
  assert.equal(batch1.totalNew, 60);
  assert.equal(batch1.totalWithSample1, 80);
  assert.equal(batch1.totalChapters, 24);
  assert.equal(batch1.coveredChapterCount, 24);
  assert.equal(batch1.uncoveredChapters.length, 0);
  assert.equal(batch1.items.length, 60);

  for (const row of batch1.items) {
    const gate = validateQuestionQualityGate(row, { requirePoliticsEnrichment: true });
    assert.equal(gate.ok, true, `${row.q_id} failed gate: ${gate.reasons.join(';')}`);
    const rich = inspectSeniorPoliticsEnrichmentQuality(row);
    assert.equal(rich.pass, true);
    assert.ok(computePoliticsStudyCharCount(rich.study) >= 650);
    assert.ok(rich.study.recitationSummary.length >= 2);
  }

  const batch2 = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'output', 'exam-json', 'senior_politics_batch2_3papers.json'), 'utf8'));
  assert.equal(batch2.totalNew, 68);
  assert.equal(batch2.existingCount, 80);
  assert.equal(batch2.totalAll, 148);
  assert.equal(batch2.totalPapersAll, 7);
  assert.equal(batch2.totalChapters, 24);
  assert.equal(batch2.coveredChapterCount, 24);
  assert.equal(batch2.items.length, 68);

  const seenQIds = new Set([...sample.items, ...batch1.items].map(r => r.q_id));
  const seenHashes = new Set([...sample.items, ...batch1.items].map(r => r.text_hash));
  for (const row of batch2.items) {
    assert.equal(seenQIds.has(row.q_id), false, `Duplicate q_id across batches: ${row.q_id}`);
    assert.equal(seenHashes.has(row.text_hash), false, `Duplicate text_hash across batches: ${row.q_id}`);
    seenQIds.add(row.q_id);
    seenHashes.add(row.text_hash);

    const gate = validateQuestionQualityGate(row, { requirePoliticsEnrichment: true });
    assert.equal(gate.ok, true, `${row.q_id} failed gate: ${gate.reasons.join(';')}`);
    const rich = inspectSeniorPoliticsEnrichmentQuality(row);
    assert.equal(rich.pass, true);
    assert.ok(computePoliticsStudyCharCount(rich.study) >= 650);
    assert.ok(rich.study.recitationSummary.length >= 2);
  }

  const validRecite = [
    { title: '必背原理 1 · 财政调控结构优化（必修2）', content: '**积极财政政策**注重精准提效，加大对**教育就业医疗**等民生与科技创新领域支持，推动高质量发展。' },
    { title: '必背理念 2 · 坚持以人民为中心（必修2）', content: '坚持**发展为了人民、发展依靠人民、发展成果由人民共享**，在高质量发展中不断增进人民福祉与**共同富裕**。' }
  ];

  // Negative test 1: MCQ wrong limb missing trapType
  const badMcq = normalizePoliticsStudyPayload({
    problemBreaking: { module: '必修2', questionCategory: '体现类', coreSubject: '政府', materialClues: '政府实施财政资金重点投向教育就业医疗改善民生福祉' },
    textbookTrace: { book: '统编版必修2《经济与社会》', unit: '第二单元', lesson: '第三课', frame: '第一框', approxPage: '第32页', corePrinciples: '坚持以人民为中心的发展思想推动高质量发展与民生改善相统一' },
    deepDerivation: {
      isSubjective: false,
      optionAnalysis: [
        { label: '①', status: 'correct', trapType: '正确入选', analysis: '该选项紧扣题干财政民生倾斜释放消费潜能机制表述准确' },
        { label: '②', status: 'wrong', trapType: '', analysis: '该选项错配领域，实际表述脱离了题干的民生改善主题' },
        { label: '③', status: 'wrong', trapType: '夸大作用', analysis: '该选项把阶段性调控措施夸大成了唯一决定机制所以错' },
        { label: '④', status: 'correct', trapType: '正确入选', analysis: '该选项符合教材核心观点体现发展成果由人民共享的原则' }
      ],
      templateAndHotspot: '结合最新政府工作报告投资于人热点展开辨析与总结分析模板。'
    },
    confusableAndRelated: [{ title: '总量 vs 结构', distinction: '支出总额变化属于总量调节，投入方向转向科教文卫属于结构优化。' }],
    recitationSummary: validRecite
  });
  const badMcqCheck = inspectSeniorPoliticsEnrichmentQuality({
    stage: 'senior', subject_key: 'politics', question_type: '选择', answer_text: 'A', politicsStudy: badMcq
  });
  assert.equal(badMcqCheck.pass, false);
  assert.ok(badMcqCheck.reasons.some(r => /设错陷阱定性/.test(r)));

  // Negative test 2: Subjective missing dual-dimension scoring or template
  const badSubj = normalizePoliticsStudyPayload({
    problemBreaking: { module: '必修3', questionCategory: '意义类', coreSubject: '政府', materialClues: '开展全周期合规公平竞争审查建设法治政府保障市场活力' },
    textbookTrace: { book: '统编版必修3《政治与法治》', unit: '第三单元', lesson: '第八课', frame: '第二框', approxPage: '第89页', corePrinciples: '建设职能科学、权责法定、执法严明、公开公正、智能高效政府' },
    deepDerivation: {
      isSubjective: true,
      scoringPoints: [{ pointTitle: '采分点一', principle: '太短', materialAnalysis: '材料分析也很短' }],
      templateAndHotspot: '太短'
    },
    confusableAndRelated: [{ title: 'A vs B', distinction: '详细区分政府依法行政与共产党依法执政的权力边界差异。' }],
    recitationSummary: validRecite
  });
  const badSubjCheck = inspectSeniorPoliticsEnrichmentQuality({
    stage: 'senior', subject_key: 'politics', question_type: '解答', answer_text: '略述', politicsStudy: badSubj
  });
  assert.equal(badSubjCheck.pass, false);
  assert.ok(badSubjCheck.reasons.length >= 2);

  // Negative test 3: Missing section 5 recitationSummary fails 5-dim gate
  const missingRecite = normalizePoliticsStudyPayload({
    problemBreaking: { module: '必修2', questionCategory: '体现类', coreSubject: '政府', materialClues: '政府实施财政资金重点投向教育就业医疗改善民生福祉' },
    textbookTrace: { book: '统编版必修2《经济与社会》', unit: '第二单元', lesson: '第三课', frame: '第一框', approxPage: '第32页', corePrinciples: '坚持以人民为中心的发展思想推动高质量发展与民生改善相统一' },
    deepDerivation: {
      isSubjective: false,
      optionAnalysis: [
        { label: '①', status: 'correct', trapType: '正确入选', analysis: '该选项紧扣题干财政民生倾斜释放消费潜能机制表述准确' },
        { label: '②', status: 'wrong', trapType: '偷换概念', analysis: '该选项错配领域，实际表述脱离了题干的民生改善主题' },
        { label: '③', status: 'wrong', trapType: '夸大作用', analysis: '该选项把阶段性调控措施夸大成了唯一决定机制所以错' },
        { label: '④', status: 'correct', trapType: '正确入选', analysis: '该选项符合教材核心观点体现发展成果由人民共享的原则' }
      ],
      templateAndHotspot: '结合最新政府工作报告投资于人热点展开辨析与总结分析模板。'
    },
    confusableAndRelated: [{ title: '总量 vs 结构', distinction: '支出总额变化属于总量调节，投入方向转向科教文卫属于结构优化。' }],
    recitationSummary: []
  });
  const missingReciteCheck = inspectSeniorPoliticsEnrichmentQuality({
    stage: 'senior', subject_key: 'politics', question_type: '选择', answer_text: 'A', politicsStudy: missingRecite
  });
  assert.equal(missingReciteCheck.pass, false);
  assert.ok(missingReciteCheck.reasons.some(r => /板块⑤【相关需背诵知识总结】/.test(r)));
});

test('paper-worker E2E: High School Politics sample counts, multi-filter, unreviewed draft isolation, exam assembly & notes saving', async () => {
  const sqlite = new DatabaseSync(':memory:');
  const d1 = createSqliteD1Adapter(sqlite);
  const env = makeEnv(d1);

  const boot0 = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot0.status, 200);

  const sample = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'output', 'exam-json', 'senior_politics_sample1_2025_hubei.json'), 'utf8'));
  const insertStmt = sqlite.prepare(`
    INSERT INTO question_bank (
      q_id, stage, subject_key, manual_node_id, difficulty, question_type,
      stem_text, options_json, answer_text, analysis_text, diagram_svg,
      source_file_name, paper_year, paper_region, politics_study_json, text_hash, semantic_sig, is_variant, review_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of sample.items) {
    insertStmt.run(
      r.q_id, r.stage, r.subject_key, r.manual_node_id, r.difficulty, r.question_type,
      r.stem_text, r.options_json, r.answer_text, r.analysis_text, r.diagram_svg || '',
      r.source_file_name, r.paper_year, r.paper_region, r.politics_study_json, r.text_hash, r.semantic_sig, 0, 'approved'
    );
  }
  // Seed an unreviewed draft row from another paper and verify it is NOT exposed in counts or retrieval
  insertStmt.run(
    'pol_unreviewed_draft_trap', 'senior', 'politics', 'senior_politics_c5_i1', '基础', '选择',
    '这是一道未精修的政治草稿题目', '["A. 1","B. 2","C. 3","D. 4"]', 'A', '普通解析', '',
    '2024年湖南卷_政治.json', '2024', '湖南卷', '', 'h_pol_trap', 'sig_pol_trap', 0, 'unreviewed'
  );

  // 1. Bootstrap counts across all 7 books
  const boot = await callApi(env, '/api/v1/bootstrap');
  assert.equal(boot.status, 200);
  assert.equal(boot.json.nodeQuestionCounts.all_senior_politics?.totalCount, 20);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_1?.totalCount, 1);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_2?.totalCount, 3);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_3?.totalCount, 4);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_4?.totalCount, 3);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_5?.totalCount, 3);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_6?.totalCount, 2);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_book_7?.totalCount, 4);
  assert.equal(boot.json.nodeQuestionCounts.senior_politics_c5_i1, undefined);

  // 2. Node-questions retrieval & multi-filter
  const allRes = await callApi(env, '/api/v1/manual/node-questions?nodeId=all_senior_politics&pageSize=30');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.json.isSeniorPolitics, true);
  assert.equal(allRes.json.total, 20);
  assert.equal(allRes.json.items.some(it => it.qId === 'pol_unreviewed_draft_trap'), false);
  assert.deepEqual(allRes.json.availableYears, ['2025']);
  assert.deepEqual(allRes.json.availablePaperTypes, ['湖北卷']);
  assert.equal(allRes.json.availableBooks.length, 7);
  assert.ok(allRes.json.items[0].politicsStudy?.problemBreaking?.coreSubject);

  // Subjective filter
  const subjOnly = await callApi(env, '/api/v1/manual/node-questions?nodeId=all_senior_politics&qtype=' + encodeURIComponent('大题'));
  assert.equal(subjOnly.json.total, 4);
  assert.ok(subjOnly.json.items.every(it => it.politicsStudy?.deepDerivation?.scoringPoints?.length >= 3));

  // Book filter (Book 3: 政治与法治)
  const book3Res = await callApi(env, '/api/v1/manual/node-questions?nodeId=senior_politics_book_3');
  assert.equal(book3Res.status, 200);
  assert.equal(book3Res.json.total, 4);

  // 3. Smart exam assembly carries politicsStudy
  const asmRes = await callApi(env, '/api/v1/exams/assemble-manual', {
    method: 'POST',
    body: {
      stage: 'senior',
      subjectKey: 'politics',
      selectedNodeIds: ['all_senior_politics'],
      counts: { basic: 2, medium: 2, hard: 2 },
      examTitle: '湖北政治样本测试卷'
    }
  });
  assert.equal(asmRes.status, 200);
  assert.equal(asmRes.json.exam.questions.length, 6);
  assert.ok(asmRes.json.exam.questions.every(q => q.politicsStudy && q.qId !== 'pol_unreviewed_draft_trap'));

  // 4. Notes saving: both politics_card (5-dim with recitationSummary) and wrong_question
  const q1 = allRes.json.items[0];
  assert.ok(Array.isArray(q1.politicsStudy?.recitationSummary) && q1.politicsStudy.recitationSummary.length >= 2);
  const cardSave1 = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_pol_1',
      subject: 'politics',
      sourceQuestionId: q1.qId,
      noteType: 'politics_card',
      title: '中国特色社会主义进入新时代 · 政治五维考点卡',
      contentJson: { politicsStudy: q1.politicsStudy }
    }
  });
  assert.equal(cardSave1.status, 200);
  assert.equal(cardSave1.json.saved, true);

  const cardDup = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_pol_1',
      subject: 'politics',
      sourceQuestionId: q1.qId,
      noteType: 'politics_card',
      title: '中国特色社会主义进入新时代 · 政治五维考点卡',
      contentJson: { politicsStudy: q1.politicsStudy }
    }
  });
  assert.equal(cardDup.status, 200);
  assert.equal(cardDup.json.duplicate, true);

  const wrongSave = await callApi(env, '/api/notes/save', {
    method: 'POST',
    body: {
      studentId: 'stu_pol_1',
      subject: 'politics',
      sourceQuestionId: q1.qId,
      noteType: 'wrong_question'
    }
  });
  assert.equal(wrongSave.status, 200);
  assert.equal(wrongSave.json.saved, true);

  const listRes = await callApi(env, '/api/notes/list?studentId=stu_pol_1&subject=politics');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.json.notes.length, 2);
  const savedCard = listRes.json.notes.find(n => n.noteType === 'politics_card');
  assert.ok(savedCard?.content?.politicsStudy?.recitationSummary?.length >= 2);
});
