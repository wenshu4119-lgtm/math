import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { d1, png } from './helpers/senior-math-d1.cjs';
import { getQbankQuestion, listQbankQuestions } from '../qbank-library.mjs';
import { submitQbankPractice } from '../qbank-practice.mjs';
import { mainCatalog, getManualQuestionImage, saveMain, getMain, deleteMain } from '../src/manual-main-bank.mjs';
import { manualQuestionAction } from '../src/manual-question-admin.mjs';

const user = { userId: 'manual-fixture-student' };
const scope = { stage: 'senior', subjectKey: 'math', nodeId: 'senior_math_c1_i1' };

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const objects = new Map();
  const bucket = {
    get: async key => objects.get(key),
    head: async key => objects.get(key),
    put: async (key, body, meta) => objects.set(key, { body, size: body.byteLength, ...meta }),
    delete: async key => objects.delete(key)
  };
  return { DB: d1(sql, ['schema.sql']), ART_QUIZ_ANSWERS: bucket, sql, objects };
}

function draft(input = {}) {
  const requestId = crypto.randomUUID();
  return {
    ...scope, target: 'main', requestId, id: 'manual_' + requestId, isMother: true, type: 'multiple',
    stem: '下面哪些式子与 $0.5$ 相等？', options: ['$1/2$', '$2$', '$50\\%$', '$5$'],
    answerMode: 'ordered', answers: ['A', 'C'], analysis: '因为 $1/2=50\\%$。', pitfall: '注意小数点。', ...input
  };
}

const submit = (db, questionId, answer) => submitQbankPractice(db, {
  ...user, body: { mode: 'online', submissionId: crypto.randomUUID(), answers: [{ questionId, answer }] }
}).then(result => result.questionResults[0]);

test('主库手动题按原目录入库，重试幂等，题图受控，闭卷提交后才返回解析', async t => {
  const env = fixture(t);
  const db = env.DB;
  const question = draft();
  const { id } = question;
  const input = { ...scope, qId: id };
  question.images = {};
  for (const slot of ['stem', 'analysis']) {
    const { image } = await manualQuestionAction(env, 'upload', {
      ...question, slot, dataUrl: 'data:image/png;base64,' + png.toString('base64')
    });
    question.images[slot] = image;
  }
  const save = () => manualQuestionAction(env, 'save', question);
  const receipts = await Promise.all([save(), save()]);
  assert.equal(receipts.filter(item => item.replayed).length, 1);
  assert.match(receipts[0].label, /集合/);
  assert.deepEqual([...env.objects.keys()].sort(), Object.values(question.images).map(img => img.key).sort());
  assert.deepEqual((await getMain(db, { id })).draft, { ...question, knowledge: '', guide: '' });
  await assert.rejects(saveMain(db, { ...question, stem: '另一个题干' }), { status: 409 });
  const list = await listQbankQuestions(db, { ...scope, filter: 'mother' }, user);
  assert.equal(list.total, 1);
  assert.equal(list.items[0].isMother, true);
  assert.equal(list.items[0].manualEntry, true);
  assert.equal(list.items[0].options[0], 'A. $1/2$');
  assert.equal(list.items[0].stem, question.stem);
  const before = await getQbankQuestion(db, { ...input, analysis: '1' }, user);
  for (const row of [before.question, list.items[0]]) {
    assert.doesNotMatch(JSON.stringify(row), /小数点|manual-questions|manualImage=analysis|"answer"|"answers"|"analysis"|mathStudy/);
  }
  const image = (slot, options = user) => getManualQuestionImage(env, { ...input, manualImage: slot }, options);
  assert.match(before.question.imageUrl, /manualImage=stem/);
  const stem = await image('stem');
  assert.equal(stem.headers.get('Content-Type'), 'image/png');
  assert.deepEqual(Buffer.from(await stem.arrayBuffer()), png);
  await assert.rejects(image('analysis'), { status: 403 });
  await assert.rejects(image('stem', { ...user, allowedSubjects: ['cn'] }), { status: 403 });
  const graded = await submit(db, id, 'ＣＡ');
  assert.equal(graded.isCorrect, true);
  assert.match(graded.analysis, /注意小数点/);
  assert.match(graded.analysisImageUrl, /manualImage=analysis/);
  assert.equal((await getQbankQuestion(db, input, user)).question.answer, 'AC');
  assert.equal((await image('analysis')).status, 200);
  await assert.rejects(image('analysis', { userId: 'another-student' }), { status: 403 });
  await assert.rejects(deleteMain(db, { id }), { status: 409 });
  assert.equal(env.sql.prepare('SELECT COUNT(*) count FROM question_bank').get().count, 1);
});

test('有序多空逐项核对，等价备选分别匹配，艺考复用高中学科且不写入额外题表', async t => {
  const { DB: db, sql } = fixture(t);
  const fill = draft({ type: 'blank', options: [], answers: ['1/2', '3'], isMother: false, stage: 'art_culture' });
  const backup = draft({ ...scope, type: 'blank', options: [], answers: ['1/2', '3'], answerMode: 'alternatives' });
  await saveMain(db, fill);
  await saveMain(db, backup);
  assert.equal(sql.prepare('SELECT stage FROM question_bank WHERE q_id=?').get(fill.id).stage, 'senior');
  const { items } = await listQbankQuestions(db, { ...scope, stage: 'art_culture' }, user);
  assert.equal(items.find(row => row.qId === fill.id).blankCount, 2);
  assert.equal(items.find(row => row.qId === backup.id).blankCount, 1);
  assert.equal((await submit(db, fill.id, '0.5；3')).isCorrect, true);
  assert.equal((await submit(db, fill.id, '3；0.5')).isCorrect, false);
  assert.equal((await submit(db, fill.id, '3')).isCorrect, false);
  assert.equal((await submit(db, backup.id, '3')).isCorrect, true);
  assert.equal((await submit(db, backup.id, '0.5')).isCorrect, true);
  const subjects = await mainCatalog(db, { stage: 'art_culture' });
  assert.equal(subjects.subjects.some(row => row.id === 'phys'), false);
  await assert.rejects(saveMain(db, draft({ stage: 'junior' })), { status: 400 });
});

test('手动题删除只针对未使用的目标行，不改变知识卡、其他题目或原有答案', async t => {
  const { DB: db, sql } = fixture(t);
  const other = draft({ type: 'solution', options: [], answers: ['1/2'] });
  const item = draft({ stage: 'junior', nodeId: 'junior_math_pep_c3_s3', type: 'single', answers: ['A'] });
  await saveMain(db, other);
  await saveMain(db, item);
  const initial = await getMain(db, other);
  assert.equal((await deleteMain(db, item)).id, item.id);
  assert.equal(await getMain(db, item), null);
  assert.equal(await deleteMain(db, { id: 'regular' }), null);
  assert.deepEqual(await getMain(db, other), initial);
  assert.equal((await submit(db, other.id, '0.5')).isCorrect, true);
  assert.equal(sql.prepare('SELECT COUNT(*) count FROM knowledge_base').get().count, 0);
})
