import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';

const CARD_ID = 'art_hubei_jun_v1_stem_complete_v1_phys_k_13';
const NEIGHBOR_ID = 'physics_fixture_neighbor';
const CHAPTER_ID = 'junior_phys_c13';
const ORIGIN = 'https://mrxu.uk';
const ADMIN = 'knowledge-card-fixture-admin';
const REFERENCE = '人教版《物理》八年级上册（2024年修订版）第88页';
const MNEMONIC = '孔小成倒实，形状随物体；物近像远像变大，孔大变亮成光斑';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const path of ['schema.sql', 'migrations/20261212_knowledge_hub.sql']) {
    sqlite.exec(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
  }
  const insert = sqlite.prepare(`INSERT INTO knowledge_base
    (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref, formula_or_template, trap_comparison)
    VALUES (?, 'phys', ?, '光学作图与实验', ?, ?, ?, '旧讲解', '[]')`);
  insert.run(CARD_ID, 'junior_phys_c13_i6', '小孔成像与几何光路', '旧知识卡正文', REFERENCE);
  insert.run(NEIGHBOR_ID, 'junior_phys_c13_i2', '同章其他考点', '普通考点正文', REFERENCE);
  const db = {
    prepare(sql) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(sql).get(...args) ?? null,
        all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
        execute: async () => /RETURNING\b/i.test(sql) ? { results: sqlite.prepare(sql).all(...args) }
          : { meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      const results = [];
      for (const statement of statements) results.push(await statement.execute());
      return results;
    }
  };
  const objects = new Map();
  const env = {
    DB: db, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: ADMIN, VISION_PHOTO_SECRET: 'test-private-knowledge-key',
    TRIAL_QUOTA_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    DOWNLOADS_BUCKET: {
      async put(key, data, metadata) { objects.set(key, { data, metadata }); },
      async get(key) {
        const object = objects.get(key);
        return object ? { arrayBuffer: async () => new Response(object.data).arrayBuffer() } : null;
      },
      async delete(key) { objects.delete(key); }
    }
  };
  const send = (path, { code, body, cookie } = {}) => worker.fetch(new Request(ORIGIN + path, {
    method: body ? 'POST' : 'GET',
    headers: { ...(code ? { 'X-Paper-Access-Code': code } : {}), ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { Origin: ORIGIN, 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined
  }), env);
  return { send, objects, sqlite };
}

test('小孔成像完整开放首张知识卡，同科第二张按知识卡配额拦截', async t => {
  const { send, sqlite } = fixture(t);
  const detail = '/api/v1/knowledge/detail?kbId=';
  const first = await send(detail + CARD_ID);
  assert.equal(first.status, 200, await first.clone().text());
  assert.equal(first.headers.get('X-Mrxu-Trial'), '1');
  const cookie = first.headers.get('Set-Cookie').split(';')[0];
  const guest = await first.json();
  assert.equal(guest.deepAccess, true);
  assert.equal(guest.trial, true);
  assert.equal(guest.card.canExportStudyGuide, false);
  assert.equal(guest.card.studyGuide.example.answer, '像高 9 cm，倒立，实像。');
  assert.ok(guest.card.svgDiagram);
  assert.equal((await send(detail + CARD_ID, { cookie })).status, 200);
  const denied = await send(detail + NEIGHBOR_ID, { cookie });
  assert.equal(denied.status, 403);
  assert.deepEqual(await denied.json(), { code: 'TRIAL_EXHAUSTED', subject: '物理', module: 'knowledge_card' });

  const response = await send(detail + CARD_ID, { code: ADMIN });
  assert.equal(response.status, 200);
  const { card } = await response.json();
  assert.equal(card.chapterId, CHAPTER_ID);
  assert.equal(card.textbookRef, REFERENCE);
  assert.match(card.plainDefinition, /同种均匀介质/);
  assert.deepEqual(card.studyGuide.foundation.rules.map(rule => rule.title),
    ['像的正倒、虚实与形状', '像的大小', '亮度与清晰度']);
  assert.match(card.studyGuide.methods.similarity, /△ABO ∽ △A′B′O.*从 O 向两条平行底边.*对应的高之比 v\/u/);
  assert.match(card.studyGuide.methods.formula, /A′B′\/AB = v\/u/);
  assert.equal(card.studyGuide.methods.mnemonic, MNEMONIC);
  assert.match(card.studyGuide.example.steps[1].body, /h像\/6 cm = 27 cm\/18 cm/);
  assert.equal(card.studyGuide.example.answer, '像高 9 cm，倒立，实像。');
  assert.match(card.studyGuide.example.steps[2].comment, /漏一项扣 1 分/);
  assert.equal(card.studyGuide.pitfalls.length, 4);
  assert.equal(card.studyGuide.pitfallAnalysis.length, 2);
  assert.match(card.studyGuide.pitfallAnalysis[1].body, /同一物点.*不同位置.*摊成一片亮斑/);
  assert.match(card.studyGuide.pitfallMnemonic, /孔小看物形，像高看距离/);
  for (const label of ['物体 AB','光屏','小孔 O','遮光板','v（像距）','u（物距）','>A′<','>B′<']) assert.ok(card.svgDiagram.includes(label), label);
  assert.doesNotMatch(card.svgDiagram, /(?:onload\s*=|<script|href=)/i);
  const neighbor = (await (await send(detail + NEIGHBOR_ID, { code: ADMIN })).json()).card;
  assert.equal(neighbor.studyGuide, undefined);
  assert.equal(neighbor.plainDefinition, '普通考点正文');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM knowledge_base').get().total, 2);
  assert.equal(sqlite.prepare('SELECT plain_definition FROM knowledge_base WHERE kb_id=?').get(CARD_ID).plain_definition, '旧知识卡正文');
});

test('小孔成像单卡与本章 Word 使用同一内容，含光路 SVG 与左右边批并加密入桶', async t => {
  const { send, objects } = fixture(t);
  const generate = '/api/v1/downloads/generate';
  const chapter = { docType: 'kb_chapter_manual', stage: 'junior', subject: 'phys', chapterId: CHAPTER_ID };
  const single = { ...chapter, kbId: CARD_ID };
  const guest = await send(generate, { body: single });
  assert.equal(guest.status, 403);
  const wrongChapter = await send(generate, { code: ADMIN, body: { ...single, chapterId: 'junior_phys_c14' } });
  assert.equal(wrongChapter.status, 404);
  assert.equal(objects.size, 0);

  for (const body of [single,chapter]) {
    const generated = await send(generate, { code: ADMIN, body });
    assert.equal(generated.status, 200, await generated.clone().text());
    const { file } = await generated.json();
    assert.equal(Object.hasOwn(file, 'r2Key'), false);
    if (body.kbId) assert.equal(file.fileName, '小孔成像与几何光路 · 教材帮.docx');
    const encrypted = [...objects.values()].at(-1);
    assert.equal(encrypted.data[0], 1);
    assert.equal(encrypted.metadata.httpMetadata.contentType, 'application/octet-stream');

    const download = await send(file.downloadUrl, { code: ADMIN });
    assert.equal(download.status, 200);
    assert.equal(download.headers.get('Cache-Control'), 'private, no-store');
    assert.match(download.headers.get('Content-Type'), /wordprocessingml/);
    const bytes = Buffer.from(await download.arrayBuffer());
    assert.equal(bytes.subarray(0, 2).toString(), 'PK');
    const zipped = bytes.toString('utf8');
    for (const expected of ['教材知识全解（基础帮）','原理图解与二级结论（方法帮）','左讲右例·典型母题精析（例题帮）',
      '易错易混警示（易错帮）','错因深度剖析','一句话避坑口诀','边批与采分','h像/6 cm = 27 cm/18 cm','像高 9 cm，倒立，实像。','漏一项扣 1 分',
      REFERENCE, MNEMONIC, 'word/media/figure-1.svg', 'asvg:svgBlip', '<w:tbl>', '像 A′B′']) {
      assert.ok(zipped.includes(expected), expected);
    }
    assert.equal(zipped.includes('普通考点正文'), !body.kbId);
  }
});
