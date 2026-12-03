import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  deleteExamPhotos, recognizeExamPhotos, recognizeTutorPhoto, validateVisionImages
} from '../src/vision-ocr-api.mjs';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ZkAAAAASUVORK5CYII=';
const IMAGE = 'data:image/png;base64,' + PNG;
const DIAG_ID = 'diag_vision_test_example';
const STEM = '已知圆O的半径为3，过点A作圆O的切线AB，求证AB垂直于OB。';
const VISION_MODEL = '@cf/mistralai/mistral-small-3.1-24b-instruct';

function fixture(t, results) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const db = {
    prepare(sql) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(sql).get(...args),
        all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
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
    }
  };
  sqlite.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('junior_math_circle_test', 'junior', 'math', '数学', 3, '圆的切线性质')`).run();
  sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES ('vision_question1','junior','math','junior_math_circle_test','基础','解答',?,
    '付费答案','付费解析','vision_hash','vision_sig','approved')`).run(STEM);
  const calls = [];
  const objects = new Map();
  const env = {
    DB: db, PAPER_AI_ENABLED: 'true', AI_ROUTING_MODE: 'cloudflare_only',
    QBANK_PROOF_SECRET: 'local-fixture-secret-only',
    AI: {
      async run(model, input) {
        calls.push({ model, input });
        assert.equal(model, VISION_MODEL);
        const imageParts = input.messages.flatMap(message => Array.isArray(message.content) ? message.content : [])
          .filter(part => part.type === 'image_url');
        assert.deepEqual(imageParts, [{ type: 'image_url', image_url: { url: IMAGE } }]);
        return { response: results[calls.length - 1], usage: { prompt_tokens: 85, completion_tokens: 100 } };
      }
    },
    DOWNLOADS_BUCKET: {
      async put(key, bytes, options) { objects.set(key, { bytes, options }); },
      async delete(keys) { keys.forEach(key => objects.delete(key)); }
    }
  };
  return { env, calls, objects };
}

const wrong = {
  questionNumber: '21', stemText: STEM, studentAnswer: 'AB 平行于 OB',
  gradingStatus: 'incorrect', maxScore: 5, earnedScore: 0, scoreSource: 'teacher',
  lossReasons: ['切线与半径的关系判错。'], topicHints: ['圆的切线性质'], confidence: 0.96, needsReview: false
};

test('识图按照片保留错题与得分证据，使用学段学科内的 D1 真题节点并加密 R2 原件', async t => {
  const changedNumbers = { ...wrong, questionNumber: '22', stemText: STEM.replace('为3', '为4') };
  const { env, objects, calls } = fixture(t, [{ items: [wrong] }, { items: [wrong, changedNumbers] }, { items: [] }]);
  const run = env.AI.run;
  const allStarted = Promise.withResolvers();
  env.AI.run = async (...args) => {
    const response = await run(...args);
    if (calls.length === 3) allStarted.resolve();
    await allStarted.promise;
    return response;
  };
  const result = await recognizeExamPhotos({
    env, stage: 'junior', subjectKey: 'math', images: [IMAGE, { contentType: 'image/png', data: PNG }, IMAGE], diagId: DIAG_ID
  });
  assert.equal(calls.length, 3);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].questionId, 'vision_question1');
  assert.equal(result.items[0].nodeId, 'junior_math_circle_test');
  assert.equal(result.items[0].earnedScore, 0);
  assert.equal(result.items[0].scoreSource, 'teacher');
  assert.equal(result.items[0].needsReview, false);
  assert.equal(result.items[1].questionId, null);
  assert.equal(result.items[1].nodeId, 'junior_math_circle_test');
  assert.doesNotMatch(JSON.stringify(result.items), /付费答案|付费解析/);
  assert.deepEqual(result.unreadableImageIndexes, [2]);
  assert.equal(result.imageKeys.length, 3);
  assert.equal(objects.size, 3);

  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', encoder.encode(env.QBANK_PROOF_SECRET), 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({
    name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('mrxu.uk:vision-photo:v1'),
    info: encoder.encode('R2 exam photo encryption')
  }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const archivedKey = result.imageKeys[0];
  const { bytes, options } = objects.get(archivedKey);
  assert.equal(bytes[0], 1);
  assert.equal(options.httpMetadata.contentType, 'application/octet-stream');
  assert.notDeepEqual(bytes, objects.get(result.imageKeys[1]).bytes);
  const recovered = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: bytes.subarray(1, 13), additionalData: encoder.encode(archivedKey)
  }, key, bytes.subarray(13));
  assert.equal(Buffer.from(recovered).toString('base64'), PNG);
  await assert.rejects(crypto.subtle.decrypt({
    name: 'AES-GCM', iv: bytes.subarray(1, 13), additionalData: encoder.encode(result.imageKeys[1])
  }, key, bytes.subarray(13)));
  await deleteExamPhotos(env, [...result.imageKeys, 'unrelated.txt']);
  assert.equal(objects.size, 0);
});

test('重叠照片合并手写批改，保留同题号但比较符号不同的题干和所有可见题目', async t => {
  const stemText = '已知 x < −3，请画出所有满足条件的实数 x 的范围。';
  const left = { ...wrong, questionNumber: '１', stemText, studentAnswer: '先画数轴。', gradingAnnotations: ['作图待补'] };
  const overlap = { ...left, questionNumber: '1', stemText: stemText.replace('−', '-'), studentAnswer: '第二步标点。',
    gradingAnnotations: ['第二步扣 1 分'] };
  const different = { ...overlap, stemText: stemText.replace('<', '>') };
  const short = Array.from({ length: 37 }, (_, index) => ({ questionNumber: String(index + 2), stemText: `填 ${index}` }));
  const { env } = fixture(t, [{ items: [left, ...short] }, { items: [overlap, different] }]);
  const result = await recognizeExamPhotos({ env, stage: 'junior', subjectKey: 'math', images: [IMAGE, IMAGE], diagId: DIAG_ID, archive: false });
  assert.equal(result.items.length, 39);
  assert.deepEqual(result.items[0].imageIndexes, [0, 1]);
  assert.equal(result.items[0].studentAnswer, '先画数轴。\n\n第二步标点。');
  assert.deepEqual(result.items[0].gradingAnnotations, ['作图待补', '第二步扣 1 分']);
  assert.match(result.items.at(-1).stemText, /x > −3/u);
});

test('整卷识图在存储部分失败时清除本次对象', async t => {
  const { env, objects } = fixture(t, [{ items: [wrong] }, { items: [wrong] }]);
  const put = env.DOWNLOADS_BUCKET.put;
  env.DOWNLOADS_BUCKET.put = async (...args) => {
    await put(...args);
    if (objects.size === 2) throw new Error('bucket write failed after write');
  };
  await assert.rejects(recognizeExamPhotos({
    env, stage: 'junior', subjectKey: 'math', images: [IMAGE, IMAGE], diagId: DIAG_ID
  }), { status: 503, code: 'vision_storage_unavailable' });
  assert.equal(objects.size, 0);
});

test('拆分识别的同卷小问通过独立原文和数字匹配 D1 大题，保留实际批改证据', async t => {
  const stem = '一条抛物线经过 A(−6, −3)、B(2, 5)、C(−1, −13)。P 在抛物线 A、B 之间的弧上运动。\n（1）求抛物线解析式。\n（2）求 △ABP 面积最大值及对应点 P。\n（3）求面积恰为最大值的 3/4 时 P 的所有坐标。';
  const parts = [
    '已知一条抛物线经过 A(-6,-3)、B(2,5)、C(-1,-13)，求抛物线解析式。',
    'P 在抛物线 A、B 之间的弧上运动，求△ABP面积最大值及对应点P。',
    'P 在抛物线 A、B 之间的弧上运动，求面积恰为最大值的3/4时P的所有坐标。'
  ];
  const items = (version, questionNumber) => parts.map((stemText, index) => ({
    ...wrong, stemText: version ? stemText.replace('3/4', '3/5') : stemText,
    questionNumber: `${questionNumber}(${index + 1})`, topicHints: ['二次函数综合问题'], earnedScore: null, maxScore: null
  }));
  const { env } = fixture(t, [{ items: [...items(false, 21), ...items(true, 22)] }]);
  await env.DB.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('junior_math_pep_c22_s3', 'junior', 'math', '数学', 3, '二次函数与实际问题')`).run();
  await env.DB.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES ('zk_final_math_big_001','junior','math','junior_math_pep_c22_s3','hard','解答',?,
      '参考答案','参考解析','vision_multipart_hash','vision_multipart_sig','approved')`).bind(stem).run();
  const result = await recognizeExamPhotos({ env, stage: 'junior', subjectKey: 'math', images: [IMAGE], diagId: DIAG_ID, archive: false });
  for (const match of result.items.slice(0, 3)) {
    assert.equal(match.questionId, 'zk_final_math_big_001');
    assert.equal(match.nodeId, 'junior_math_pep_c22_s3');
    assert.equal(match.gradingStatus, 'incorrect');
    assert.equal(match.scoreSource, 'teacher');
    assert.equal(match.needsReview, false);
    assert.equal(match.earnedScore, null);
  }
  assert.deepEqual(result.items.slice(3).map(item => item.questionId), [null, null, null]);
});

test('单题识图传回原题、公式和图形关系，仅接受真实照片类型', async t => {
  const { env, objects } = fixture(t, [{
    stem: STEM, formulas: ['AB \\perp OB'],
    diagramFeatures: [{ type: 'geometry', description: 'B 在圆周上，画有半径 OB。' }],
    needsReview: false
  }, { multipleQuestions: true }]);
  const options = { env, stage: 'junior', subjectKey: 'math', image: IMAGE };
  const recognized = await recognizeTutorPhoto(options);
  assert.equal(recognized.stem, STEM);
  assert.deepEqual(recognized.formulas, ['AB \\perp OB']);
  assert.equal(recognized.diagramFeatures[0].type, 'geometry');
  assert.match(recognized.questionText, /【图中可见特征】/);
  assert.equal(objects.size, 0);
  await assert.rejects(recognizeTutorPhoto(options), { status: 422, code: 'multiple_questions' });
  await assert.rejects(validateVisionImages(['data:image/jpeg;base64,' + PNG]), { code: 'invalid_image' });
  await assert.rejects(validateVisionImages([IMAGE, IMAGE], 'tutor'), { code: 'invalid_image_count' });
});
