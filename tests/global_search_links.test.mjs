import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import worker from '../paper-worker.mjs';
import { handleEnrollmentRequest } from '../src/enrollment-api.mjs';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const diagnoses = readFileSync(new URL('../migrations/20261214_exam_photo_diagnoses.sql', import.meta.url), 'utf8');

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);
  sqlite.exec(diagnoses);
  sqlite.exec(`
    INSERT INTO manual_nodes (node_id,stage,subject_key,subject_label,parent_id,node_level,title) VALUES
      ('108','junior','math','数学',NULL,1,'函数'),
      ('109','junior','math','数学','108',2,'一次函数'),
      ('written','senior','en','英语',NULL,1,'阅读理解'),
      ('listen','senior','en','英语',NULL,1,'听力专项'),
      ('listen_child','senior','en','英语','listen',2,'阅读理解练习');
    INSERT INTO knowledge_base (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES ('kb_204','math','109','核心概念','一次函数','斜率可反映变化快慢。','人教版 · 九年级上册 P42','CARD_SOLUTION','[]'),
      ('kb_listen','en','listen_child','核心概念','阅读理解','只出自听力目录','教材 P12','CARD_SOLUTION','[]');
    INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,options_json,answer_text,analysis_text,source_file_name,text_hash,semantic_sig,review_status,listening_script)
    VALUES ('q_1','junior','math','109','中等','选择','一次函数的斜率为多少？\n【答案】 EMBEDDED_SECRET','["A. 1","B. 2"]','ANSWER_SECRET','ANALYSIS_SECRET','母题集','hash1','sig1','approved',''),
      ('q_hidden','junior','math','109','中等','选择','函数待审','[]','ANSWER_SECRET','ANALYSIS_SECRET','母题集','hash2','sig2','pending',''),
      ('q_written','senior','en','written','基础','选择','阅读理解题干。','[]','A','ANALYSIS_SECRET','母题集','hash3','sig3','verified',''),
      ('q_listen','senior','en','listen_child','基础','选择','阅读理解题干。','[]','A','ANALYSIS_SECRET','母题集','hash4','sig4','verified',''),
      ('q_audio','senior','en','written','基础','选择','阅读理解题干。','[]','A','ANALYSIS_SECRET','母题集','hash5','sig5','verified','audio');
  `);
  const DB = { prepare: sql => ({ bind: (...args) => {
    const statement = sqlite.prepare(sql);
    const numbered = [...sql.matchAll(/\?(\d+)/g)];
    const params = numbered.length ? [Object.fromEntries(args.map((value, index) => [String(index + 1), value]))] : args;
    return { all: async () => ({ results: statement.all(...params) }), first: async () => statement.get(...params) ?? null };
  } }) };
  return { sqlite, DB };
}

test('Worker global search groups matching public assets, counts descendants, and strips restricted content', async () => {
  const { sqlite, DB } = fixture();
  try {
    const search = (path, query) => worker.fetch(new Request(`https://mrxu.uk/api/public/search/${path}?${new URLSearchParams(query)}`), { DB });
    const response = await search('global', { band: 'junior', q: '函数' });
    assert.equal(response.status, 200);
    const { groups } = await response.json();
    assert.deepEqual(groups.nodes[0], { type: 'node', id: '108', node: '108', band: 'junior', stage: 'junior', subject: 'math', subjectLabel: '数学', title: '函数', path: ['函数'], questionCount: 1, cardCount: 1 });
    assert.equal(groups.cards[0].textbookRef, '人教版 · 九年级上册 P42');
    assert.deepEqual(groups.questions.map(q => [q.id, q.difficultyStars, q.stem]), [['q_1', 3, '一次函数的斜率为多少？']]);
    assert.doesNotMatch(JSON.stringify(groups), /SECRET|SOLUTION|answer|analysis|diagram/iu);

    const detail = await search('detail', { type: 'question', id: 'q_1' });
    const body = await detail.json();
    assert.deepEqual(body.detail.options, ['A. 1', 'B. 2']);
    assert.doesNotMatch(JSON.stringify(body), /SECRET|analysis|answer|diagram/iu);
    assert.equal((await search('detail', { type: 'question', id: 'q_hidden' })).status, 404);
    assert.equal((await search('global', { band: 'other', q: '函数' })).status, 400);
    assert.deepEqual((await (await search('global', { q: '%' })).json()).groups, { nodes: [], cards: [], questions: [] });
    assert.deepEqual((await (await search('global', { q: '初中函数'.repeat(15) })).json()).groups, { nodes: [], cards: [], questions: [] });

    const english = (await (await search('global', { band: 'senior', q: '阅读理解' })).json()).groups;
    assert.deepEqual(english.nodes.map(row => row.id), ['written']);
    assert.deepEqual(english.questions.map(row => row.id), ['q_written']);
    assert.deepEqual(english.cards, []);
    assert.equal((await search('detail', { type: 'question', id: 'q_listen' })).status, 404);
  } finally { sqlite.close(); }
});

test('public search caches only canonical successful response data across account cookies', async t => {
  const { sqlite, DB } = fixture();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  const recorded = new Map();
  const pending = [];
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: { default: {
    async match(request) { return recorded.get(request.url)?.clone(); },
    async put(request, response) { recorded.set(request.url, response); }
  } } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'caches', previous);
    else delete globalThis.caches;
    sqlite.close();
  });
  const ctx = { waitUntil: promise => pending.push(promise) };
  const search = (query, cookie) => worker.fetch(new Request(`https://mrxu.uk/api/public/search/global?${new URLSearchParams(query)}`,
    { headers: { Cookie: cookie } }), { DB }, ctx);
  const first = await search({ q: ' 函数 ', band: 'junior', extra: 'ignored' }, 'mrxu_session=first');
  await Promise.all(pending);
  const second = await search({ band: 'junior', q: '函数' }, 'mrxu_session=second');
  assert.match(first.headers.get('Server-Timing'), /^d1;dur=/);
  assert.equal(second.headers.get('Server-Timing'), 'search-cache;desc="HIT"');
  assert.deepEqual(await second.json(), await first.json());
  assert.equal(recorded.size, 1);
  assert.equal((await search({ q: '函数', band: 'unknown' }, '')).status, 400);
  assert.equal(recorded.size, 1);
});

test('direct links round-trip state and open the matching native slide-over without navigation', async () => {
  const initial = 'https://mrxu.uk/knowledge?band=junior&sub=math&node=108&card=kb_204&source=wx#library';
  const location = { href: initial, origin: 'https://mrxu.uk', pathname: '/knowledge' };
  const opened = [];
  const document = { documentElement: { dataset: {} }, addEventListener() {} };
  const window = { MingshiV2Modules: { ModuleKnowledge: { openLinkedDetail(target) { opened.push(target); return true; } } } };
  const history = { state: { keep: true }, replaceState(state, unused, href) {
    assert.deepEqual(state, { keep: true }); location.href = href;
  } };
  runInNewContext(readFileSync(new URL('../public/shared/command-palette.js', import.meta.url), 'utf8'), { window, document, location, history, URL, URLSearchParams });
  const commands = window.CommandPalette;
  assert.deepEqual({ ...commands.readState() }, { band: 'junior', sub: 'math', node: '108', card: 'kb_204', qid: '' });
  assert.equal(await commands.openDetail(commands.currentTarget()), true);
  assert.deepEqual({ ...opened[0] }, { type: 'card', id: 'kb_204', band: 'junior', subject: 'math', node: '108' });
  commands.writeState({ band: 'art_culture', sub: 'en', node: '', card: '', qid: 'question-3' });
  assert.equal(location.href, 'https://mrxu.uk/knowledge?band=art&sub=en&source=wx&qid=question-3#library');
  assert.equal(commands.currentTarget().id, 'question-3');
  assert.deepEqual({ ...commands.readState('/qbank?stage=senior&subject=math&nodeId=108&card=%3Csvg%3E') },
    { band: 'senior', sub: 'math', node: '108', card: '', qid: '' });
  assert.deepEqual({ ...commands.readState('/knowledge?band=junior&sub=phys&bookId=kbbook_1&chapterId=kbchapter_1&sectionId=kbsection_1') },
    { band: 'junior', sub: 'phys', node: '', card: '', qid: '', bookId: 'kbbook_1', chapterId: 'kbchapter_1', sectionId: 'kbsection_1' });
});

test('diagnosis share proof only yields a signed, read-only summary for the correct track', async () => {
  const { sqlite, DB } = fixture();
  try {
    const id = 'diag_' + 'a'.repeat(32);
    const proof = 'b'.repeat(64);
    const hash = createHash('sha256').update(`enrollment-claim:${proof}`).digest('hex');
    const topic = { nodeId: '109', title: 'OCR_STUDENT_NAME', lossReasons: ['PRIVATE_HANDWRITING'], textbookReferences: ['人教版 · 九年级上册 P42'] };
    sqlite.prepare(`INSERT INTO exam_photo_diagnoses (diag_id,device_fingerprint,subdomain,subject_key,image_keys_json,recognized_items_json,four_color_summary_json,trial_handout_json,claim_token_hash)
      VALUES (?, 'DEVICE_ID', 'junior', 'math', '["PRIVATE_PHOTO"]','["PRIVATE_HANDWRITING"]',?, '{"data":"PRIVATE_ANSWERS"}',?)`)
      .run(id, JSON.stringify({ topics: [topic], red: [topic] }), hash);
    const env = { DB, ENROLLMENT_RATE_LIMIT_SECRET: 'test-enrollment-signing-secret' };
    const url = 'https://junior.mrxu.uk/api/public/enrollment/share';
    const post = headers => handleEnrollmentRequest(new Request(url, { method: 'POST', headers: {
      'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ diagId: id }) }), env);
    assert.equal((await post({})).status, 404);
    const issued = await post({ Cookie: `__Secure-mrxu_enrollment_claim=${id}.${proof}` });
    assert.equal(issued.status, 200);
    const { url: sharedUrl } = await issued.json();
    assert.equal(new URL(sharedUrl).origin, 'https://mrxu.uk');
    assert.equal(new URL(sharedUrl).pathname, '/exam-photo-diagnosis');
    assert.equal(new URL(sharedUrl).searchParams.get('track'), 'junior');
    assert.doesNotMatch(sharedUrl, new RegExp(proof));
    const token = new URL(sharedUrl).searchParams.get('report');
    const open = (base, value) => handleEnrollmentRequest(new Request(`${base}?report=${encodeURIComponent(value)}`), env);
    const report = await open(url, token);
    assert.equal(report.status, 200);
    const body = await report.json();
    assert.deepEqual(body.fourColorSummary.red, [{ title: '一次函数', light: 'red', textbookReferences: ['人教版 · 九年级上册 P42'] }]);
    assert.doesNotMatch(JSON.stringify(body), /PRIVATE|OCR_STUDENT_NAME|DEVICE_ID/);
    assert.equal((await open(url, `${token.slice(0, -1)}${token.endsWith('0') ? '1' : '0'}`)).status, 404);
    assert.equal((await open(url.replace('junior.', 'senior.'), token)).status, 404);
    const reader = url.replace('junior.', '');
    for (const track of ['junior', 'senior', 'art']) {
      sqlite.prepare('UPDATE exam_photo_diagnoses SET subdomain=? WHERE diag_id=?').run(track, id);
      const result = await post({ Cookie: `__Secure-mrxu_enrollment_claim=${id}.${proof}` });
      const link = new URL((await result.json()).url);
      assert.equal(link.origin + link.pathname, 'https://mrxu.uk/exam-photo-diagnosis');
      assert.equal(link.searchParams.get('track'), track);
      assert.equal((await handleEnrollmentRequest(new Request(reader + link.search), env)).status, 200);
      link.searchParams.set('track', track === 'junior' ? 'senior' : 'junior');
      assert.equal((await handleEnrollmentRequest(new Request(reader + link.search), env)).status, 404);
    }
  } finally { sqlite.close(); }
});
