import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../paper-worker.mjs';
import { d1, loadQuestions, png } from './helpers/senior-math-d1.cjs';
import { gradeManualAnswer, splitManualMath, validateManualQuestion } from '../public/shared/manual-question.mjs';
import katex from '../public/vendor/katex-0.19.1/katex.min.js';

const photo = 'data:image/png;base64,' + png.toString('base64');
const origin = 'https://mrxu.uk';
const endpoint = '/api/v1/admin/ingest-commit?manual=';
function bucket() {
  const objects = new Map();
  return { objects, async put(key, data, { httpMetadata, customMetadata }) {
    const bytes = await new Response(data).arrayBuffer();
    objects.set(key, { size: bytes.byteLength, bytes, customMetadata, httpMetadata });
  }, head: key => objects.get(key), delete: key => objects.delete(key),
  get(key) {
    const object = objects.get(key);
    return object && { ...object, body: new Response(object.bytes).body, arrayBuffer: () => object.bytes };
  } };
}

function fixture(t) {
  const main = new DatabaseSync(':memory:'), handout = new DatabaseSync(':memory:');
  t.after(() => { main.close(); handout.close(); });
  const env = { ADMIN_ACCESS_CODE: crypto.randomUUID(), STUDENT_ACCESS_CODE: crypto.randomUUID(),
    DB: d1(main, ['schema.sql', 'migrations/20261216_unified_accounts.sql']),
    SENIOR_MATH_HANDOUT_DB: d1(handout, ['migrations/20270101_senior_math_handouts.sql','migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']),
    ART_QUIZ_ANSWERS: bucket(), SENIOR_MATH_HANDOUT_ASSETS: bucket() };
  loadQuestions(handout);
  const post = async (action, body, status = 200, code = env.ADMIN_ACCESS_CODE, from = origin) => {
    const response = await worker.fetch(new Request(origin + endpoint + action, { method: 'POST',
      headers: { 'X-Paper-Access-Code': code, 'Content-Type': 'application/json', Origin: from },
      body: JSON.stringify(body) }), env);
    const data = await response.json();
    assert.equal(response.status, status, action + ': ' + JSON.stringify(data).slice(0, 150));
    if (status === 200) assert.match(response.headers.get('Cache-Control'), /private, no-store/);
    return data;
  };
  return { main, handout, env, post };
}

const sample = target => ({ target, requestId: crypto.randomUUID(), type: 'multiple',
  stage: 'senior', subjectKey: 'math', isMother: true,
  runId: 'demo', docId: 'doc1', afterId: 'q1',
  stem: '哪些数等于 $\\frac{1}{2}$？', options: ['$0.5$', '2', '$50\\%$', '1'], answers: ['A','C'],
  knowledge: '分数', guide: '先化简', analysis: '因为 $$1/2=0.5$$', pitfall: '看清分母', images: {} });

test('模拟与正式批改共用判分引擎，选择、按序多空、备选答案不混用', () => {
  assert.equal(gradeManualAnswer(sample('main'), 'ＣＡ').correct, true);
  const q = { ...sample('main'), type: 'blank', answers: ['1/2','3'], answerMode: 'ordered' };
  assert.equal(gradeManualAnswer(q, '0.5；3').correct, true);
  assert.equal(gradeManualAnswer(q, '3；0.5').correct, false);
  assert.equal(gradeManualAnswer(q, '0.5').correct, false);
  assert.equal(gradeManualAnswer({ ...q, answerMode: 'alternatives' }, '0.5').correct, true);
  assert.equal(gradeManualAnswer({ ...q, answerMode: 'alternatives' }, '0.5；3').correct, false);
});

test('所有题面与讲解字段均用同版本 KaTeX 拦截损坏公式，保留转义美元符', () => {
  assert.equal(splitManualMath('a\\$1和$$x$$，$y$').filter(x => x.math).length, 2);
  assert.equal(validateManualQuestion(sample('handout'), katex).length, 0);
  for (const field of ['stem', 'guide', 'analysis', 'pitfall', 'knowledge']) {
    for (const text of ['$x', '$\\badcommand$', '$\\frac{1}{$']) {
      assert.ok(validateManualQuestion({ ...sample('handout'), [field]: text }, katex).some(e => e.field === field));
    }
  }
  assert.equal(validateManualQuestion({ ...sample('main'), type: 'blank', answerMode: 'ordered',
    answers: ['$x$','$y'] }, katex)[0].field, 'answers.1');
});

test('管理员身份、来源、归属及图片内容受服务端校验', async t => {
  const { post, env } = fixture(t);
  const q = sample('main');
  await post('catalog', q, 401, '');
  await post('catalog', q, 403, env.STUDENT_ACCESS_CODE);
  await post('save', q, 403, env.ADMIN_ACCESS_CODE, 'https://other.invalid');
  await post('save', { ...q, nodeId: 'fake' }, 400);
  await post('save', { ...q, nodeId: 'x', stem: '$\\badcommand$' }, 400);
  await post('upload', { ...q, slot: 'analysis', dataUrl: 'data:image/png;base64,' + btoa('<svg>invalid</svg>') }, 400);
  await post('get', { ...q, id: 'q1' }, 400);
});

for (const target of ['main','handout']) test(target + ' 实际 Worker 双图、重试、防篡改、查看与双确认删除', async t => {
  const { post, env } = fixture(t);
  const q = sample(target);
  const catalog = await post('catalog', { target, stage: 'senior', subjectKey: 'math' });
  if (target === 'main') q.nodeId = catalog.nodes[0].id;
  else assert.equal(catalog.documents.length, 2);
  for (const slot of ['stem','analysis']) {
    q.images[slot] = (await post('upload', { ...q, slot, dataUrl: photo })).image;
  }
  const storage = target === 'main' ? env.ART_QUIZ_ANSWERS : env.SENIOR_MATH_HANDOUT_ASSETS;
  await post('save', { ...q, images: { stem: q.images.analysis } }, 400);
  const result = await post('save', q);
  assert.equal(result.id, 'manual_' + q.requestId);
  assert.equal((await post('save', q)).id, result.id);
  await post('save', { ...q, stem: '已改动' }, 409);
  assert.equal(storage.objects.size, 2);
  assert.equal((await post('get', result)).draft.stem, q.stem);
  for (const slot of ['stem','analysis']) {
    await post('removeImage', { ...q, slot, image: q.images[slot] });
    assert.equal((await post('readImage', { ...result, slot })).dataUrl, photo);
  }
  await post('delete', result, 400);
  await post('delete', { ...result, confirm: true, confirmId: result.id + 'x' }, 400);
  await post('delete', { ...result, confirm: true, confirmId: result.id });
  await post('get', result, 404);
  assert.equal(storage.objects.size, 0);
});


test('一题双库，精品端断线与主库拒绝可分别重试，保留另一端回执、位置和私有配图',async t=>{
  const {commitPair}=await import('../frontend/components/admin-manual-question.js');
  const {post,main,handout,env}=fixture(t);
  const catalog=await post('catalog',{target:'main',stage:'senior',subjectKey:'math'});
  for(const bad of ['handout','main']){
    const q={...sample('main'),nodeId:catalog.nodes[0].id};
    const urls={stem:photo,analysis:photo};
    for(const [slot,dataUrl] of Object.entries(urls)) q.images[slot]=(await post('upload',{...q,slot,dataUrl})).image;
    const calls={main:0,handout:0},saved={};
    const api={manualQuestion:async(action,payload)=>{
      if(action==='save') {
        calls[payload.target]++;
        if(bad==='main'&&payload.target==='main'&&calls.main===1)throw new Error('模拟断线');
      }
      const result=await post(action,payload);
      if(action==='save'&&bad==='handout'&&payload.target==='handout'&&calls.handout===1)throw new Error('回执途中断线');
      return result;
    }};
    await commitPair(api,q,urls,saved);
    assert.ok(saved[bad].error);
    assert.ok(saved[bad==='main'?'handout':'main'].saved);
    await commitPair(api,q,urls,saved);
    assert.equal(calls[bad],2);assert.equal(calls[bad==='main'?'handout':'main'],1);
    assert.equal(saved.main.saved.id,saved.handout.saved.id);
    assert.equal(main.prepare('SELECT COUNT(*) n FROM question_bank WHERE q_id=?').get(saved.main.saved.id).n,1);
    const copies=handout.prepare('SELECT id,ordinal,answer_json FROM senior_math_handout_questions WHERE id=? OR id=? ORDER BY id')
      .all(saved.handout.saved.id,saved.handout.saved.id+'.teacher');
    assert.equal(copies.length,2);
    assert.ok(copies[0].ordinal>1&&copies[0].ordinal<2);
    assert.equal(copies[0].answer_json,null);
    assert.equal(copies[1].answer_json,'"AC"');
    await commitPair(api,q,urls,saved);
    assert.equal(calls[bad],2);
  }
  assert.equal(env.ART_QUIZ_ANSWERS.objects.size,4);
  assert.equal(env.SENIOR_MATH_HANDOUT_ASSETS.objects.size,4);
});
