import { getScopedQbankRow, invalidateQbankCache, listQbankCatalog, qbankSubjects } from '../qbank-library.mjs';
import { manualQbankEntry, manualQbankImageUrl } from '../qbank-practice.mjs';
import { computeSemanticSignature, computeTextHash } from '../question-ingestor.mjs';

const TYPES = { single: '单选题', multiple: '多选题', blank: '填空题', solution: '解答题' };
const MANUAL_ID = /^manual_[a-f0-9-]{32,36}$/i;
const LABEL = '教务手动录入';
const MOTHER = LABEL + ' · 同源母题';

function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

export async function mainCatalog(db, { stage, subjectKey }) {
  if (!stage) fail('请先选择学段。');
  const subjects = qbankSubjects(stage).map(({ key, short }) => ({ id: key, title: short }));
  if (!subjectKey) return { subjects, nodes: [] };
  if (!subjects.some(subject => subject.id === subjectKey)) fail('请选择当前学段的学科。');
  const { volumes } = await listQbankCatalog(db, { stage, subjectKey });
  const nodes = new Map();
  for (const volume of volumes) {
    for (const chapter of volume.chapters) {
      for (const node of chapter.nodes) {
        if (!nodes.has(node.id)) nodes.set(node.id, {
          id: node.id, title: node.label, chapter: [volume.label, chapter.label].filter(Boolean).join(' · ')
        });
      }
    }
  }
  return { subjects, nodes: [...nodes.values()] };
}

function resultFor(row) {
  if (!row || ![LABEL, MOTHER].includes(row.source_file_name)) return null;
  const entry = manualQbankEntry(row);
  if (!entry) return null;
  const { requestId, stage, nodeTitle, type, answerMode, answers, images, pitfall } = entry;
  const id = row.q_id;
  const draft = {
    id, requestId, target: 'main', stage, subjectKey: row.subject_key, nodeId: row.manual_node_id,
    isMother: row.source_file_name === MOTHER, type, stem: row.stem_text,
    options: JSON.parse(row.options_json).map(option => option.slice(3)), answers, answerMode,
    analysis: pitfall ? row.analysis_text.slice(0, -('\n\n易错点：' + pitfall).length) : row.analysis_text,
    pitfall, knowledge: '', guide: '', images
  };
  return { id, label: nodeTitle, images, draft };
}

export async function getMain(db, { id }) {
  if (!MANUAL_ID.test(id)) return null;
  return resultFor(await db.prepare('SELECT * FROM question_bank WHERE q_id = ?').bind(id).first());
}

export async function saveMain(db, draft) {
  const { id, requestId, stage, subjectKey, nodeId, isMother, type, stem, analysis,
    options = [], answers, answerMode, pitfall = '', images = {} } = draft;
  if (!MANUAL_ID.test(id) || id !== 'manual_' + requestId) fail('录入请求编号无效。');
  if (typeof isMother !== 'boolean' || !Object.hasOwn(TYPES, type)) fail('请确认题型和同源母题标志。');
  const { subjects, nodes } = await mainCatalog(db, { stage, subjectKey });
  const node = nodes.find(item => item.id === nodeId);
  if (!node) fail('考点不在当前学段、学科的题库目录中，请重新选择。');
  // Art learners share the senior catalog and question rows. Retain the selected track for receipts.
  const bankStage = stage === 'art_culture' ? 'senior' : stage;
  const subject = subjects.find(item => item.id === subjectKey);
  const nodeTitle = [subject.title, node.chapter, node.title].join(' · ');
  const choices = options.map((option, index) => String.fromCharCode(65 + index) + '. ' + option);
  const choice = type === 'multiple' || type === 'single';
  const ordered = type === 'blank' && answerMode === 'ordered';
  const answer = answers.join(choice ? '' : ordered ? '；' : ' 或 ');
  const manualEntry = {
    requestId, stage, nodeTitle, type, answerMode, answers, blankCount: ordered ? answers.length : type === 'blank' ? 1 : 0,
    pitfall, images
  };
  const study = JSON.stringify({ manualEntry });
  const source = isMother ? MOTHER : LABEL;
  const image = images.stem ? manualQbankImageUrl(id, stage, subjectKey, 'stem') : '';
  const explanation = pitfall ? analysis + '\n\n易错点：' + pitfall : analysis;
  // The existing primary key is the idempotency key, including across concurrent Worker isolates.
  const write = await db.prepare(`INSERT INTO question_bank (
    q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text,
    analysis_text, image_url, source_file_name, math_study_json, text_hash, semantic_sig, review_status
  ) VALUES (?,?,?,?, '中等', ?,?,?,?,?,?,?,?,?,?, 'approved') ON CONFLICT(q_id) DO NOTHING`)
    .bind(id, bankStage, subjectKey, nodeId, TYPES[type], stem, JSON.stringify(choices), answer,
      explanation, image, source, study, computeTextHash(stem), computeSemanticSignature(stem)).run();
  const row = await db.prepare('SELECT * FROM question_bank WHERE q_id = ?').bind(id).first();
  if (!row || row.math_study_json !== study || row.manual_node_id !== nodeId || row.subject_key !== subjectKey ||
      row.stem_text !== stem || row.options_json !== JSON.stringify(choices) || row.analysis_text !== explanation ||
      row.source_file_name !== source || row.answer_text !== answer) {
    fail('此请求编号已用于其他题目，请核对入库回执。', 409);
  }
  invalidateQbankCache(db);
  return { ...resultFor(row), replayed: write.meta?.changes === 0 };
}

export async function deleteMain(db, { id }) {
  const current = await getMain(db, { id });
  if (!current) return null;
  // Check usage in the same statement to avoid removing a question after a concurrent submission.
  const deleted = await db.prepare(`DELETE FROM question_bank
    WHERE q_id = ? AND source_file_name IN (?, ?)
      AND json_extract(math_study_json,'$.manualEntry.requestId') = ?
      AND NOT EXISTS (SELECT 1 FROM user_question_logs WHERE question_id = ?)
      AND NOT EXISTS (SELECT 1 FROM user_qbank_papers p, json_each(p.question_ids_json) j WHERE j.value = ?)`)
    .bind(id, LABEL, MOTHER, current.draft.requestId, id, id).run();
  if (!deleted.meta?.changes) fail('该题已有作答、已加入试卷或记录已变化，无法直接删除。', 409);
  invalidateQbankCache(db);
  return current;
}

export async function getManualQuestionImage(env, input, options) {
  const slot = input.manualImage;
  if (!MANUAL_ID.test(input.qId) || !['stem', 'analysis'].includes(slot)) fail('题目配图编号无效。');
  const { row, stage, qId } = await getScopedQbankRow(env.DB, input, options);
  const image = manualQbankEntry(row)?.images?.[slot];
  if (!image?.key?.startsWith('manual-questions/' + qId + '/') || !/^image\/(?:png|jpeg|webp|gif)$/.test(image.mime)) {
    fail('该题没有此配图。', 404);
  }
  if (slot === 'analysis') {
    if (options.authorizeAnalysis) await options.authorizeAnalysis({ stage, subjectKey: row.subject_key, itemId: qId });
    else if (!options.userId || row.last_correct == null) fail('请先提交本题作答后再查看解析配图。', 403);
  }
  const object = await env.ART_QUIZ_ANSWERS.get(image.key);
  if (!object) fail('题目配图不存在。', 404);
  return new Response(object.body, { headers: {
    'Content-Type': image.mime, 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin'
  } });
}
