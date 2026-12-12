import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getQbankStats, gradeQbankPreview, submitQbankPractice } from '../qbank-practice.mjs';
import { exportQbankPaper, getQbankPaper, getQbankQuestion, listQbankCatalog, listQbankQuestions } from '../qbank-library.mjs';
import { signQbankProof, verifyQbankProof } from '../qbank-proof.mjs';
import worker from '../paper-worker.mjs';
import { bootstrapAdminAccount } from '../unified-account-store.mjs';
import { EQUATION_SAMPLE } from '../scripts/junior-math-equation-sample.mjs';

const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const MIGRATION = readFileSync(new URL('../migrations/20261202_qbank_practice.sql', import.meta.url), 'utf8');
const OWNER = 'fixture-qbank-student';
const NODE = 'junior_math_pep_c3_s3';

test('题组的过程待评结果不入错题与灯色，其他题正常计分，重试保留待评', async t => {
  const { db, sqlite } = fixture();
  t.after(() => sqlite.close());
  sqlite.prepare("UPDATE question_bank SET stem_text='请写出计算过程', answer_text='4' WHERE q_id='fraction-equation'").run();
  const body = { submissionId: 'process-pending', mode: 'online', answers: [
    { questionId: 'fraction-equation', answer: '4' }, { questionId: 'multiple-choice', answer: 'AC' }
  ] };
  for (const replayed of [false, true]) {
    const result = await submitQbankPractice(db, { userId: OWNER, body });
    assert.equal(result.replayed, replayed);
    const [pending, choice] = result.questionResults;
    assert.equal(pending.isCorrect, null);
    assert.equal(pending.pendingReview, true);
    assert.match(pending.feedback, /结论正确、过程待评/);
    assert.equal(choice.isCorrect, true);
    assert.equal(result.wrongQuestions.length, 0);
    assert.equal(sqlite.prepare('SELECT count(*) n FROM user_question_logs').get().n, 1);
    assert.equal(sqlite.prepare('SELECT attempts FROM user_qbank_node_progress').get().attempts, 1);
  }
});

test('高中数学单科激活只允许本学段本科解析、刷题、答疑与 Word 导出', async t => {
  const { db, sqlite } = fixture({ unified: true });
  t.after(() => sqlite.close());
  const password = 'Scoped-local-test-2026!';
  await bootstrapAdminAccount(db, { username: 'scope-admin', password });
  const add = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'senior',?,?,'基础','单项选择题','测试题干','["A. 甲","B. 乙"]','A','仅限本科解析',?,?,'approved')`);
  add.run('scoped-math', 'math', 'senior_math_c1_i1', 'scoped-math', 'scoped-math');
  add.run('scoped-physics', 'phys', 'senior_phys_c1_i1', 'scoped-physics', 'scoped-physics');
  add.run('scoped-variant', 'math', 'senior_math_c1_i1', 'scoped-variant', 'scoped-variant');
  sqlite.prepare("UPDATE question_bank SET variant_of_id='scoped-math',is_variant=1,stem_text='求两个给定集合的并集所含元素。' WHERE q_id='scoped-variant'").run();
  const bucket = new Map();
  const env = { DB: db, RBAC_STRICT_ACCOUNTS: 'true', VISION_PHOTO_SECRET: 'test-only-practice-archive',
    TRIAL_QUOTA_SECRET: crypto.randomUUID() + crypto.randomUUID(), DOWNLOADS_BUCKET: {
    put: async (key, body, options) => bucket.set(key, { body, httpMetadata: options?.httpMetadata,
      arrayBuffer: async () => new Response(body).arrayBuffer() }),
    get: async key => bucket.get(key), delete: async key => bucket.delete(key)
  } };
  const call = (route, cookie, body) => worker.fetch(new Request(`https://mrxu.uk/api/${route}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  }), env);
  const auth = async (route, body) => {
    const response = await call(route, '', body);
    assert.ok(response.ok, await response.clone().text());
    return response.headers.getSetCookie()[0].split(';')[0];
  };
  const admin = await auth('auth/login', { account: 'scope-admin', password });
  const student = await auth('auth/register', { role: 'student', username: 'scope-student', password, gradeBand: 'senior' });
  const code = await call('v1/membership/admin/codes', admin, { planCode: 'senior_single', allowedSubject: 'math' });
  assert.equal(code.status, 201, await code.clone().text());
  const activated = await call('v1/membership/redeem', student, { code: (await code.json()).codes[0] });
  assert.equal(activated.status, 200, await activated.clone().text());
  const locked = async (path, body) => {
    const response = await call(path, student, body);
    assert.equal(response.status, 403, await response.clone().text());
    const json = await response.json();
    assert.equal(json.error, 'membership_subject_required');
    assert.match(json.message, /高中数学单科爆破卡.*增购单科爆破卡或升级全科卡/);
  };
  const session = await (await call('auth/session', student)).json();
  assert.equal(session.membershipStatus, 'active');
  assert.equal(session.scopedMembership, true);
  const math = 'stage=senior&subjectKey=math&qId=scoped-math';
  const physics = 'stage=senior&subjectKey=phys&qId=scoped-physics';
  const unlocked = await call(`qbank/question?${math}&analysis=1`, student);
  assert.equal(unlocked.status, 200, await unlocked.clone().text());
  assert.equal((await unlocked.json()).question.analysis, '仅限本科解析');
  const preview = await call(`qbank/question?${physics}`, student);
  assert.equal(preview.status, 200, await preview.clone().text());
  const previewBody = await preview.json();
  assert.equal(previewBody.membershipLocked, true);
  assert.equal(previewBody.question.analysis, undefined);
  await locked(`qbank/question?${physics}&analysis=1`);
  await locked('qbank/submit', { submissionId: 'scope-forged-question', mode: 'online', stage: 'senior', subjectKey: 'math',
    answers: [{ questionId: 'scoped-physics', answer: 'A' }] });
  const submitted = await call('qbank/submit', student, { submissionId: 'scope-wrong-math', mode: 'online', stage: 'senior', subjectKey: 'math',
    answers: [{ questionId: 'scoped-math', answer: 'B' }] });
  assert.equal(submitted.status, 200, await submitted.clone().text());
  const exported = await call('qbank/export', student, { stage: 'senior', subjectKey: 'math', questionIds: ['scoped-math'] });
  assert.equal(exported.status, 200, await exported.clone().text());
  const file = (await exported.json()).file;
  assert.equal(bucket.size, 2);
  for (const object of bucket.values()) {
    assert.equal(object.body[0], 1);
    assert.equal(object.httpMetadata.contentType, 'application/octet-stream');
  }
  assert.equal((await call(file.downloadUrl.replace(/^\/api\//, ''), student)).status, 200);
  const pitfall = await call('qbank/pitfall-handbook?stage=senior&subjectKey=math', student);
  assert.equal(pitfall.status, 200, await pitfall.clone().text());
  assert.match(pitfall.headers.get('Content-Disposition'), /%E9%81%BF%E5%9D%91%E6%89%8B%E5%86%8C/);
  const archived = await call('v1/student-file-archives', student);
  assert.equal(archived.status, 200, await archived.clone().text());
  const archiveFiles = (await archived.json()).files;
  assert.deepEqual(archiveFiles.map(file => file.category).sort(), ['pitfall_handbook', 'practice_paper']);
  assert.equal((await call(archiveFiles[0].downloadUrl.replace(/^\/api\//, ''), student)).status, 200);
  const variants = await call('v1/combat/wrong-book/variants', student, {
    stage: 'senior', subjectKey: 'math', questionIds: ['scoped-math']
  });
  assert.equal(variants.status, 200, await variants.clone().text());
  assert.deepEqual((await variants.json()).questions.map(question => question.qId), ['scoped-variant']);
  const practiceList = await call('v1/student-file-archives?category=practice_paper', student);
  const generatedPractice = (await practiceList.json()).files.find(item => item.source === '同源练习生成');
  assert.ok(generatedPractice);
  const practiceFile = await call(generatedPractice.downloadUrl.replace(/^\/api\//, ''), student);
  assert.equal(practiceFile.status, 200);
  assert.equal(Buffer.from(await practiceFile.arrayBuffer()).subarray(0, 2).toString(), 'PK');
  await locked('qbank/export', { stage: 'senior', subjectKey: 'phys', questionIds: ['scoped-physics'] });
  await locked('qbank/pitfall-handbook?stage=senior&subjectKey=phys');
  await locked('v1/deeptutor/ask', { stage: 'senior', subjectKey: 'phys', questionText: '为什么这样计算？' });
  sqlite.prepare("UPDATE user_subscriptions SET expires_at='2000-01-01T00:00:00Z'").run();
  assert.equal((await call(archiveFiles[0].downloadUrl.replace(/^\/api\//, ''), student)).status, 403);
  const free = await call(`qbank/question?${math}&analysis=1`, student);
  assert.equal(free.status, 200, await free.clone().text());
  assert.equal(free.headers.get('X-Mrxu-Trial'), '1');
  sqlite.prepare("UPDATE users SET membership_status='archived' WHERE username='scope-student'").run();
  const expired = await call(`qbank/question?${math}&analysis=1`, student);
  assert.equal(expired.status, 403);
  assert.deepEqual(await expired.json(), { error: 'membership_required', membershipStatus: 'archived',
    message: '会员已归档，续期后可继续学习。' });
});

function fixture({ unified = false } = {}) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(SCHEMA);
  sqlite.exec(readFileSync(new URL('../migrations/20261220_student_file_archives.sql', import.meta.url), 'utf8'));
  // The legacy upgrade temporarily drops users, which modern scheduling views
  // already reference in the full fixture. Keep view names stable on this rename.
  function applyLegacyUpgrade() {
    sqlite.exec('PRAGMA legacy_alter_table=ON');
    try { sqlite.exec(MIGRATION); }
    finally { sqlite.exec('PRAGMA legacy_alter_table=OFF'); }
  }
  if (!unified) applyLegacyUpgrade();
  // Reapplying the migration must keep learner rows and allow the same API shape.
  sqlite.prepare('INSERT INTO users (student_id,user_scene) VALUES (?,?)').run(OWNER, 'qbank_practice');
  if (!unified) applyLegacyUpgrade();
  assert.equal(sqlite.prepare('SELECT user_scene FROM users WHERE student_id=?').get(OWNER).user_scene, 'qbank_practice');
  const addQuestion = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?, ?, ?, ?, '基础', ?, ?, ?, ?, '结构化解析', ?, ?, 'approved')`);
  for (const [questionId, stage, subject, node, type, stem, options, answer] of [
    ['fraction-equation', 'junior', 'math', NODE, '解答', '求一元一次方程的解。', '[]', '$x=\\frac{1}{2}$'],
    ['multiple-choice', 'junior', 'math', NODE, '多项选择题', '选出符合要求的两项。', '["A. 一","B. 二","C. 三"]', 'A、C'],
    ['short-essay', 'senior', 'hist', 'senior_hist_c1_i1', '材料论述', '结合材料解释两项历史条件。', '[]', '参考评分要点']
  ]) addQuestion.run(questionId, stage, subject, node, type, stem, options, answer, questionId, questionId);
  sqlite.prepare('INSERT INTO user_qbank_papers (paper_id,user_id,stage,subject,question_ids_json) VALUES (?,?,?,?,?)')
    .run('paper-for-owner', OWNER, 'junior', 'math', '["fraction-equation","multiple-choice"]');
  const prepare = query => {
    const bind = (...values) => ({
      first: async () => sqlite.prepare(query).get(...values),
      all: async () => ({ results: sqlite.prepare(query).all(...values) }),
      run: async () => {
        const statement = sqlite.prepare(query);
        return statement.columns().length ? { results: statement.all(...values) }
          : { meta: { changes: Number(statement.run(...values).changes) } };
      }
    });
    return { ...bind(), bind };
  };
  let pending = Promise.resolve();
  const db = { prepare, batch(statements) {
    const batch = pending.then(async () => {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    });
    pending = batch.catch(() => {});
    return batch;
  } };
  return { db, sqlite };
}

test('刷题逐题按 D1 答案判定，并发重试仅记录一次，重做可把红灯转绿', async () => {
  const { db } = fixture();
  const direct = (submissionId, answer) => submitQbankPractice(db, { userId: OWNER, body: {
    submissionId, mode: 'online', answers: [{ questionId: 'fraction-equation', answer }]
  } });
  const failed = await direct('initial-answer', '5');
  assert.equal(failed.questionResults[0].isCorrect, false);
  assert.equal(failed.nodeStats[NODE].light, 'red');
  assert.equal(failed.wrongQuestions[0].qId, 'fraction-equation');
  const recovered = await Promise.all([direct('same-retry-key', '0.5'), direct('same-retry-key', '0.5')]);
  assert.deepEqual(recovered.map(result => result.replayed).sort(), [false, true]);
  assert.equal(recovered[0].nodeStats[NODE].light, 'green');
  assert.equal(recovered[0].nodeStats[NODE].masteryAccuracy, 100);
  assert.equal(recovered[0].stats.accuracy, 50);
  assert.equal(recovered[0].stats.todayGreen, 1);
  assert.equal(recovered[0].stats.cumulativeGreen, 1);
  assert.equal(recovered[0].stats.currentGreen, 1);
  assert.equal(recovered[0].stats.total, 2);
  assert.equal(recovered[0].wrongQuestions.length, 0);
  assert.deepEqual(recovered[0].resolvedQuestionIds, ['fraction-equation']);
  assert.equal(recovered[0].todayWrongQuestions.length, 0);
  assert.equal(recovered[0].stats.todayWrong, 1);
  await assert.rejects(direct('same-retry-key', '7'), { code: 'submission_conflict' });
});

test('纸卷回填仅标记自评错题，未勾选不能计对，重放仍待核对', async () => {
  const { db } = fixture();
  const submit = (userId, submissionId, wrongQuestionIds) => submitQbankPractice(db, { userId, body: {
    submissionId, mode: 'offline_fill', paperId: 'paper-for-owner', wrongQuestionIds
  } });
  await assert.rejects(submit('other-student', 'another-user', []), { code: 'paper_not_found' });
  await assert.rejects(submit(OWNER, 'foreign-question', ['short-essay']), { code: 'question_not_in_paper' });
  const saved = await submit(OWNER, 'paper-first-fill', ['multiple-choice']);
  assert.deepEqual(saved.questionResults.map(q => [q.questionId, q.isCorrect, q.gradingMethod]), [
    ['fraction-equation', null, 'offline_self_check'], ['multiple-choice', false, 'offline_self_check']
  ]);
  assert.equal(saved.questionResults[0].gradeSource, '学生自评');
  assert.equal(saved.questionResults[0].pendingReview,true);
  const replay=await submit(OWNER,'paper-first-fill',['multiple-choice']);
  assert.equal(replay.questionResults[0].isCorrect,null);
  assert.equal(saved.stats.total, 1);
  assert.equal(saved.stats.todayCorrect, 0);
  assert.equal(saved.stats.todayWrong, 1);
  assert.equal(saved.wrongQuestions[0].qId, 'multiple-choice');
  assert.equal(saved.todayWrongQuestions[0].qId, 'multiple-choice');
  assert.equal(saved.nodeProgress[0].attempts, 1);
  assert.equal(saved.nodeProgress[0].light, 'red');
});

test('初中关联知识补充按题库实际考点限制详情、成绩、作答、导出和归档回填', async () => {
  const { db,sqlite } = fixture();
  const ordinaryNode = 'junior_math_pep_c3_s4';
  sqlite.prepare("UPDATE question_bank SET manual_node_id=? WHERE q_id='multiple-choice'").run(ordinaryNode);
  const input = {stage:'junior',subjectKey:'math'};
  const options = {userId:OWNER,allowedSubjects:['math'],allowedNodeIds:[NODE],
    checkScope:(stage,subject,nodeId) => stage === 'junior' && subject === 'math' && nodeId === NODE};
  const catalog = await listQbankCatalog(db,input,options);
  assert.deepEqual(catalog.volumes.flatMap(book => book.chapters.flatMap(chapter => chapter.nodes.map(node => node.id))),[NODE]);
  assert.deepEqual((await listQbankQuestions(db,input,options)).items.map(question => question.qId),['fraction-equation']);
  await assert.rejects(getQbankQuestion(db,{...input,qId:'multiple-choice'},options),{code:'question_not_found'});
  await assert.rejects(exportQbankPaper({DB:db,DOWNLOADS_BUCKET:{}},{...input,questionIds:['multiple-choice']},options),
    {code:'questions_outside_paper_scope'});
  await assert.rejects(getQbankPaper(db,{paperId:'paper-for-owner'},options),{code:'paper_not_found'});
  await assert.rejects(submitQbankPractice(db,{...options,body:{submissionId:'bridge-outside',mode:'offline_fill',
    paperId:'paper-for-owner',wrongQuestionIds:[]}}),{code:'stage_not_allowed'});
  await submitQbankPractice(db,{userId:OWNER,body:{submissionId:'regular-outside',mode:'online',
    answers:[{questionId:'multiple-choice',answer:'A,C'}]}});
  assert.equal((await getQbankStats(db,options)).stats.total,0);
  const body = {submissionId:'bridge-canonical',mode:'online',answers:[{questionId:'fraction-equation',answer:'0.5'}]};
  const scoped = await submitQbankPractice(db,{...options,body});
  assert.equal(scoped.stats.total,1);
  sqlite.prepare("UPDATE question_bank SET manual_node_id=? WHERE q_id='fraction-equation'").run(ordinaryNode);
  await assert.rejects(submitQbankPractice(db,{...options,body}),{code:'stage_not_allowed'});
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM user_question_logs').get().total,2);
});

test('题库按册、章节和考点聚合子孙，空白叶子优先回退同父级母题', async () => {
  const { db, sqlite } = fixture();
  const stage = 'senior';
  const subjectKey = 'math';
  const chapterId = 'senior_math_c1';
  const root = `${chapterId}_i1`;
  const emptyLeaf = 'fixture-senior-math-empty';
  const child = 'fixture-senior-math-child';
  const grandchild = 'fixture-senior-math-grandchild';
  const sibling = `${chapterId}_i2`;
  const options = { userId: OWNER };
  const createNode = sqlite.prepare(`INSERT INTO manual_nodes
    (node_id, stage, subject_key, subject_label, parent_id, node_level, title)
    VALUES (?, 'senior', 'math', '高考数学', ?, ?, ?)`);
  createNode.run(child, root, 4, '子考点');
  createNode.run(grandchild, child, 5, '孙考点');
  createNode.run(emptyLeaf, root, 4, '无有效题考点');
  const createQuestion = sqlite.prepare(`INSERT INTO question_bank
    (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, answer_text, analysis_text,
      text_hash, semantic_sig, source_file_name, review_status)
    VALUES (?, ?, 'math', ?, '基础', '填空题', '测试题干', ?, '解析', ?, ?, ?, ?)`);
  function question(id, nodeId, { source = '', status = 'approved', answer = '1', bankStage = stage } = {}) {
    createQuestion.run(id, bankStage, nodeId, answer, id, id, source, status);
  }
  question('root-mother', root, { source: '集合母题.docx' });
  question('subtree-question', grandchild);
  question('chapter-question', chapterId);
  question('chapter-mother', sibling, { source: '集合章节母题.docx' });
  question('sibling-ordinary', sibling);
  question('wrong-stage', grandchild, { bankStage: 'junior' });
  question('rejected-leaf', emptyLeaf, { status: 'rejected' });
  question('incomplete-leaf', emptyLeaf, { answer: '' });
  question('other-chapter', 'senior_math_c2_i1', { source: '命题母题.docx' });

  const catalog = await listQbankCatalog(db, { stage, subjectKey }, options);
  const volume = catalog.volumes.find(book => book.chapters.some(chapter => chapter.id === chapterId));
  const chapter = volume.chapters.find(entry => entry.id === chapterId);
  assert.equal(volume.questionCount, 6);
  assert.equal(chapter.questionCount, 5);
  assert.equal(chapter.nodes.find(node => node.id === root).questionCount, 2);
  assert.equal(chapter.nodes.find(node => node.id === child).questionCount, 1);
  assert.equal(chapter.nodes.find(node => node.id === emptyLeaf).questionCount, 0);

  const list = params => listQbankQuestions(db, { stage, subjectKey, ...params }, options);
  const ids = response => response.items.map(question => question.qId).sort();
  assert.deepEqual(ids(await list({ nodeId: root })), ['root-mother', 'subtree-question']);
  assert.deepEqual(ids(await list({ nodeId: child })), ['subtree-question']);
  assert.equal((await list({ chapterId })).total, 5);
  assert.equal((await list({ volumeId: volume.id })).total, 6);
  const sameParent = await list({ volumeId: volume.id, chapterId, nodeId: emptyLeaf });
  assert.equal(sameParent.fallbackUsed, true);
  assert.deepEqual(ids(sameParent), ['root-mother']);
  sqlite.prepare("UPDATE question_bank SET review_status = 'discarded' WHERE q_id = 'root-mother'").run();
  assert.deepEqual(ids(await list({ nodeId: emptyLeaf })), ['chapter-mother']);
  await assert.rejects(list({ chapterId: 'senior_math_c2', nodeId: emptyLeaf }), { code: 'invalid_node' });

  const restricted = { ...options, allowedNodeIds: [root] };
  assert.equal((await listQbankQuestions(db, { stage, subjectKey, nodeId: root }, restricted)).total, 0);
  const restrictedCatalog = await listQbankCatalog(db, { stage, subjectKey }, restricted);
  assert.equal(restrictedCatalog.volumes[0].questionCount, 0);
  await assert.rejects(listQbankQuestions(db, { stage, subjectKey, nodeId: grandchild }, restricted), { code: 'invalid_node' });
});

test('四色灯用未四舍五入的掌握率，89.58% 仍是黄灯，79.59% 仍是红灯', async () => {
  const { db, sqlite } = fixture();
  const add = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?, 'junior', 'math', ?, '基础', '填空题','独立题目','1','核验', ?, ?, 'approved')`);
  for (const [nodeId, total, correct, light] of [[NODE, 48, 43, 'yellow'], ['junior_math_pep_c3_s2', 49, 39, 'red']]) {
    const answers = Array.from({ length: total }, (_, i) => {
      const questionId = `${light}-${i}`;
      add.run(questionId, nodeId, questionId, questionId);
      return { questionId, answer: i < correct ? '1' : '2' };
    });
    const result = await submitQbankPractice(db, { userId: OWNER, body: {
      submissionId: `threshold-${light}`, mode: 'online', answers
    } });
    assert.equal(result.nodeStats[nodeId].light, light);
    assert.ok(Math.abs(result.nodeStats[nodeId].masteryAccuracy - 100 * correct / total) < 1e-10);
  }
});

test('独立预览评分不落库，手写证明严格校验，主观自评区分记录方式', async () => {
  const { db } = fixture();
  const previewBody = { submissionId: 'preview-fixed', answers: [{ questionId: 'multiple-choice', answer: ['C', 'A'] }] };
  const preview = await gradeQbankPreview(db, { body: previewBody, allowedQuestionIds: ['multiple-choice'] });
  assert.equal(preview.questionResults[0].isCorrect, true);
  assert.equal((await getQbankStats(db, { userId: OWNER })).stats.total, 0);
  await assert.rejects(gradeQbankPreview(db, { body: previewBody, allowedQuestionIds: ['fraction-equation'] }), { code: 'preview_limit' });
  const useProof = proof => submitQbankPractice(db, {
    userId: OWNER,
    body: { submissionId: 'handwriting-proof', mode: 'online', answers: [{ questionId: 'fraction-equation', handwritingProof: proof }] },
    verifyHandwritingProof: async (provided, binding) => {
      assert.deepEqual(binding, { userId: OWNER, questionId: 'fraction-equation' });
      return provided === 'valid' ? { isCorrect: true } : null;
    }
  });
  await assert.rejects(useProof('forged'), { code: 'invalid_handwriting_proof' });
  assert.equal((await useProof('valid')).questionResults[0].gradingMethod, 'handwriting');
  const body = { submissionId: 'subjective-practice', mode: 'online', answers: [{ questionId: 'short-essay', selfCheck: 'wrong' }] };
  await assert.rejects(submitQbankPractice(db, { userId: OWNER, body, allowedSubjects: ['math'] }), { code: 'subject_not_bound' });
  const selfCheck = await submitQbankPractice(db, { userId: OWNER, body });
  assert.equal(selfCheck.questionResults[0].gradingMethod, 'self_check');
  const mathStats = await getQbankStats(db, { userId: OWNER, allowedSubjects: ['math'] });
  assert.equal(mathStats.stats.total, 1);
  assert.deepEqual(mathStats.wrongQuestions, []);
});

test('访客浏览已审核题干，只解锁本学科所选首题解析', async () => {
  const { db, sqlite } = fixture();
  const insert = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status,listening_script)
    VALUES (?,'junior','en','junior_en_c1_i1','基础',?,'Choose the right option.','["A. one","B. two"]','A',
      '解析',?,?,?,?)`);
  for (let index = 1; index <= 7; index++) {
    const id = 'preview-' + index;
    insert.run(id, '单项选择', id, id, 'approved', '');
  }
  insert.run('hidden-audio', '单项选择', 'audio', 'audio', 'approved', 'Listen before answering.');
  insert.run('hidden-draft', '单项选择', 'draft', 'draft', 'unreviewed', '');
  const scope = 'stage=junior&subjectKey=en';
  const fixtureSigningKey = crypto.randomUUID() + crypto.randomUUID();
  const call = (path, cookie = '') => worker.fetch(new Request('https://mrxu.uk/api/qbank/' + path, {
    headers: { Cookie: cookie }
  }), { DB: db, RBAC_STRICT_ACCOUNTS: 'true', TRIAL_QUOTA_SECRET: fixtureSigningKey });
  const listPath = 'questions?' + scope + '&nodeId=junior_en_c1_i1&limit=5';
  const items = [];
  for (const offset of [0, 5]) {
    const response = await call(listPath + '&offset=' + offset);
    assert.equal(response.status, 200);
    const page = await response.json();
    assert.equal(page.total, 7);
    assert.equal(page.previewOnly, true);
    assert.equal(page.hasMore, offset === 0);
    items.push(...page.items);
  }
  assert.deepEqual(items.map(item => item.qId).sort(), Array.from({ length: 7 }, (_, index) => 'preview-' + (index + 1)));
  for (const item of items) {
    assert.equal(item.stem, 'Choose the right option.');
    assert.deepEqual(item.options, ['A. one', 'B. two']);
    assert.equal(item.answer, undefined);
    assert.equal(item.analysis, undefined);
    assert.equal(item.deepStudy, undefined);
  }
  const detail = await call('question?' + scope + '&qId=preview-7');
  assert.equal(detail.status, 200);
  const detailBody = await detail.json();
  assert.equal(detailBody.previewOnly, true);
  assert.equal(detailBody.question.stem, 'Choose the right option.');
  assert.equal(detailBody.question.answer, undefined);
  assert.equal(detailBody.question.analysis, undefined);
  assert.equal(detailBody.question.deepStudy, undefined);
  for (const id of ['hidden-audio', 'hidden-draft']) {
    assert.equal((await call('question?' + scope + '&qId=' + id)).status, 404);
  }
  const analysis = await call('question?' + scope + '&qId=preview-7&analysis=1');
  assert.equal(analysis.status, 200);
  assert.equal((await analysis.json()).question.analysis, '解析');
  const cookie = analysis.headers.getSetCookie()[0].split(';')[0];
  const exhausted = await call('question?' + scope + '&qId=preview-6&analysis=1', cookie);
  assert.equal(exhausted.status, 403);
  assert.deepEqual(await exhausted.json(), { code: 'TRIAL_EXHAUSTED', subject: '英语', module: 'question_analysis' });
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM user_question_logs').get().n, 0);
});

test('Worker 题库允许访客查看题干并拦截提交和导出，认证账号可练习及归档', async () => {
  const { db, sqlite } = fixture();
  sqlite.prepare(`UPDATE question_bank SET is_variant=1,variant_of_id='fraction-equation'
    WHERE q_id='multiple-choice'`).run();
  const bucket = new Map();
  const env = {
    DB: db, STUDENT_ACCESS_CODE: 'member-fixture', ADMIN_ACCESS_CODE: 'admin-fixture',
    QBANK_PROOF_SECRET: 'private-test-signing-key-material',
    DOWNLOADS_BUCKET: {
      put: async (key, body, options) => bucket.set(key, { body, httpMetadata: options?.httpMetadata }),
      get: async key => bucket.get(key),
      delete: async key => bucket.delete(key)
    }
  };
  const call = (path, code, body) => worker.fetch(new Request('https://mrxu.uk/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(code ? { 'X-Paper-Access-Code': code } : {}), 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  }), env);
  const guest = await call('qbank/questions?stage=junior&subjectKey=math');
  assert.equal(guest.status, 200);
  assert.equal((await guest.json()).items[0].answer, undefined);
  const alias = await call(`v1/questions?nodeId=${NODE}`);
  assert.equal(alias.status, 200);
  const aliasBody = await alias.json();
  assert.equal(aliasBody.stage, 'junior');
  assert.equal(aliasBody.previewOnly, true);
  assert.deepEqual(aliasBody.items.map(question => question.qId).sort(), ['fraction-equation', 'multiple-choice']);
  const deniedSubmit = await call('qbank/submit', '', {
    submissionId: 'guest-submit', mode: 'online', stage: 'junior', subjectKey: 'math',
    answers: [{ questionId: 'fraction-equation', answer: '0.5' }]
  });
  assert.equal(deniedSubmit.status, 401);
  assert.equal((await deniedSubmit.json()).error, 'qbank_access_required');
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM user_question_logs').get().n, 0);
  const deniedExport = await call('qbank/export', '', { stage: 'junior', subjectKey: 'math', questionIds: ['fraction-equation'] });
  assert.equal(deniedExport.status, 401);
  assert.equal((await deniedExport.json()).error, 'qbank_access_required');
  assert.equal(bucket.size, 0);

  const proof = await signQbankProof(env.QBANK_PROOF_SECRET, {
    userId: 'stu_v2_local', questionId: 'fraction-equation', isCorrect: true
  });
  assert.equal(await verifyQbankProof(env.QBANK_PROOF_SECRET, proof, { userId: OWNER, questionId: 'fraction-equation' }), null);
  const attempted = await call('qbank/submit', 'member-fixture', {
    submissionId: 'member-proof-attempt', mode: 'online', answers: [{ questionId: 'fraction-equation', handwritingProof: proof }]
  });
  const graded = await attempted.json();
  assert.equal(attempted.status, 200, JSON.stringify(graded));
  assert.equal(graded.stats.total, 1);
  assert.equal(graded.stats.currentGreen, 1);
  const paper = await call('qbank/export', 'member-fixture', {
    stage: 'junior', subjectKey: 'math', questionIds: ['fraction-equation','multiple-choice']
  });
  const print = await paper.json();
  assert.equal(paper.status, 200, JSON.stringify(print));
  const downloaded = await call(print.file.downloadUrl.replace('/api/',''), 'member-fixture');
  assert.equal(downloaded.status, 200);
  assert.equal(Buffer.from(await downloaded.arrayBuffer()).subarray(0, 4).toString('hex'), '504b0304');
  const stored = await call('qbank/paper?paperId=' + print.paperId, 'member-fixture');
  assert.equal(stored.status, 200);
  assert.deepEqual((await stored.json()).questionIds, ['fraction-equation','multiple-choice']);
  sqlite.prepare("UPDATE question_bank SET paper_year='2024',paper_region='湖北',is_variant=0 WHERE q_id='multiple-choice'").run();
  const realFirst = await call('qbank/questions?stage=junior&subjectKey=math&filter=real', 'member-fixture');
  const preferred = await realFirst.json();
  assert.deepEqual(preferred.items.map(item => item.qId), ['multiple-choice','fraction-equation']);
  assert.equal(preferred.items[0].isReal, true);
  assert.equal(preferred.items[1].isReal, false);
  for (const [submissionId, answer] of [['wrong-for-history','2'],['correct-for-history','0.5']]) {
    assert.equal((await call('qbank/submit','member-fixture',{ submissionId, mode:'online',
      answers:[{questionId:'fraction-equation',answer}] })).status, 200);
  }
  const history = await call('qbank/questions?stage=junior&subjectKey=math&filter=wrong', 'member-fixture');
  assert.equal((await history.json()).items[0].status, 'right');
  const cannotRead = await call('qbank/paper?paperId=' + print.paperId, 'admin-fixture');
  assert.equal(cannotRead.status, 404);
});

test('初中数学母题与变式保留九维详情、批改重试与 Word 答案区，普通列表不泄露答案', async () => {
  const { db, sqlite } = fixture();
  const putQuestion = sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,options_json,answer_text,analysis_text,text_hash,semantic_sig,is_variant,variant_of_id,review_status,math_study_json)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const row of EQUATION_SAMPLE) {
    putQuestion.run(row.q_id,row.stage,row.subject_key,row.manual_node_id,row.difficulty,row.question_type,row.stem_text,
      row.options_json,row.answer_text,row.analysis_text,row.text_hash,row.semantic_sig,row.is_variant,row.variant_of_id,
      row.review_status,row.math_study_json);
  }
  putQuestion.run('archived-junior-math','junior','math','junior_math_c1_i1','基础','填空','归档题','[]','2','归档旧解析',
    'archived-junior-math','archived-junior-math',0,null,'unreviewed','');
  let word;
  const env = { DB:db, STUDENT_ACCESS_CODE:'member-fixture', DOWNLOADS_BUCKET:{ put:async (_key, bytes) => { word = bytes; } } };
  const call = (path, { guest = false, body } = {}) => worker.fetch(new Request(`https://mrxu.uk/api/${path}`, {
    method:body ? 'POST' : 'GET', headers:{ 'Content-Type':'application/json', ...(guest ? {} : { 'X-Paper-Access-Code':'member-fixture' }) },
    ...(body ? { body:JSON.stringify(body) } : {})
  }), env);
  const json = async (path, options) => {
    const res = await call(path,options);
    const data = await res.json();
    assert.equal(res.status,200, JSON.stringify({ error:data.error,message:data.message }));
    return data;
  };
  const scope = 'stage=junior&subjectKey=math';
  const assertNine = study => {
    assert.equal(study.kind,'math_9dim');
    assert.deepEqual(study.sections.map(section => section.dimension), [1,2,3,4,5,6,7,8,9]);
    assert.match(study.textbookRef,/第93页/);
    assert.match(study.sections[0].body,/为什么可以去掉分母/);
    assert.ok(study.sections[8].isMasterNote);
  };
  const paperback = await json(`qbank/questions?${scope}`);
  assert.ok(paperback.items.every(item => item.answer === undefined && item.deepStudy === undefined && item.mathStudy === undefined));
  assert.ok(!paperback.items.some(item => item.qId === 'archived-junior-math'));
  assert.ok((await json(`qbank/questions?${scope}&volumeId=archive`)).items.some(item => item.qId === 'archived-junior-math'));
  for (const row of EQUATION_SAMPLE.slice(0,2)) {
    const detail = (await json(`qbank/question?${scope}&qId=${row.q_id}`)).question;
    assertNine(detail.deepStudy);
    const body = { stage:'junior',subjectKey:'math',mode:'online',submissionId:`fixture-${row.q_id}`,
      answers:[{ questionId:row.q_id, answer:row.answer_text }] };
    const accepted = await json('qbank/submit',{ body });
    const replayed = await json('qbank/submit',{ body });
    assert.ok(accepted.questionResults[0].isCorrect && replayed.replayed);
    assertNine(accepted.questionResults[0].deepStudy);
    assert.deepEqual(accepted.questionResults[0].deepStudy,replayed.questionResults[0].deepStudy);
  }
  const node = await json(`v1/manual/node-questions?nodeId=${NODE}`);
  assertNine(node.items.find(item => item.qId === EQUATION_SAMPLE[0].q_id).deepStudy);
  await json('qbank/export',{ body:{ stage:'junior',subjectKey:'math',questionIds:EQUATION_SAMPLE.slice(0,2).map(row => row.q_id) } });
  const documentXml = Buffer.from(word).toString('utf8');
  assert.match(documentXml, /【教材溯源与核心公式】/);
  assert.match(documentXml, /【破题抓手与过程图解】/);
  assert.match(documentXml, /【满分规范步骤（含中考采分点）】/);
  assert.match(documentXml, /【易错红线与老师微笔记】/);
  assert.match(documentXml, /P93|第93页/);
  assert.match(documentXml, /figure-\d+\.svg/);
});
