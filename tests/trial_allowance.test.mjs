import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ART_FOUNDATION_SUBJECTS } from '../art-foundation.mjs';
import { SUBJECT_ORDER } from '../manual-catalog.mjs';
import { checkTrialAllowance, withTrialAllowance } from '../src/trial-allowance.mjs';

const NOW = Date.parse('2026-12-11T09:00:00+08:00');
const fixtureSigningKey = crypto.randomUUID() + crypto.randomUUID();
const ACCOUNT = 'acct_' + 'a'.repeat(32);
const OTHER_ACCOUNT = 'acct_' + 'b'.repeat(32);
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

function fixture(t, { migration = false } = {}) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  if (migration) {
    sql.exec(`
      CREATE TABLE users (student_id TEXT PRIMARY KEY, id TEXT UNIQUE, status TEXT DEFAULT 'active',
        membership_status TEXT DEFAULT 'free');
      INSERT INTO users (student_id,id) VALUES ('existing-student','${ACCOUNT}');`);
    sql.exec(read('migrations/20261211_trial_allowance.sql'));
  } else {
    sql.exec(read('schema.sql'));
    sql.prepare('INSERT INTO users (student_id,id) VALUES (?,?), (?,?)')
      .run('regular-free', ACCOUNT, 'another-free', OTHER_ACCOUNT);
  }

  function prepare(query, args = []) {
    return {
      bind: (...values) => prepare(query, values),
      async first() { return sql.prepare(query).get(...args) ?? null; },
      execute() {
        const statement = sql.prepare(query);
        return statement.columns().length ? { results: statement.all(...args) } : { meta: statement.run(...args) };
      }
    };
  }

  const db = {
    prepare,
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const result = statements.map(statement => statement.execute());
        sql.exec('COMMIT');
        return result;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
  return { sql, env: { DB: db, QBANK_PROOF_SECRET: fixtureSigningKey } };
}

async function get(env, options = {}) {
  const {
    itemId = 'Q101', stage = 'senior', subject = 'math', module = 'question_analysis',
    cookie = '', ip = '192.0.2.21', ua = 'browser-default', host = stage + '.mrxu.uk',
    originSite = 'same-origin', now = NOW, ...rest
  } = options;
  const headers = { 'CF-Connecting-IP': ip, 'User-Agent': ua, 'Sec-Fetch-Site': originSite };
  if (cookie) headers.Cookie = cookie;
  const request = new Request('https://' + host + '/api/content/' + itemId, { headers });
  const trial = await checkTrialAllowance(request, env, { stage, subject, module, itemId, now, ...rest });
  return trial.response || withTrialAllowance(
    Response.json({ itemId, answer: '完整答案', explanation: '完整解析' },
      { headers: { 'Cache-Control': 'public, max-age=300' } }),
    trial
  );
}

const browserCookie = response => (response.headers.get('Set-Cookie') || '').split(';')[0];

async function exhausted(response, subject = '数学', module = 'question_analysis') {
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { code: 'TRIAL_EXHAUSTED', subject, module });
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(response.headers.get('X-Mrxu-Trial'), null);
}

test('guest unlocks the first valid item and repeats it across hosts with signed cookie', async t => {
  const { env, sql } = fixture(t);
  const first = await get(env);
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('X-Mrxu-Trial'), '1');
  assert.equal(first.headers.get('Cache-Control'), 'private, no-store');
  assert.match(first.headers.get('Set-Cookie'), /^mrxu_trial_quota=v1\.[a-f0-9]{32}\.\d+\.[a-f0-9]{64};/);
  assert.match(first.headers.get('Set-Cookie'), /Path=\/; Max-Age=\d+; HttpOnly; SameSite=Lax; Domain=mrxu\.uk; Secure$/);
  assert.deepEqual(await first.json(), { itemId: 'Q101', answer: '完整答案', explanation: '完整解析' });
  const cookie = browserCookie(first);
  const again = await get(env, { cookie, host: 'mrxu.uk', ip: '192.0.2.24', now: NOW + 7200000 });
  assert.equal(again.status, 200);
  assert.equal(again.headers.get('Set-Cookie'), null);
  await exhausted(await get(env, { cookie, itemId: 'Q102' }));

  assert.equal((await get(env, { cookie, subject: 'en', itemId: 'E103' })).status, 200);
  await exhausted(await get(env, { cookie, subject: '英语', itemId: 'E104' }), '英语');
  for (const module of ['knowledge_card', 'study_guide', 'exam_diagnose']) {
    assert.equal((await get(env, { cookie, module, itemId: 'first' })).status, 200);
    assert.equal((await get(env, { cookie, module, itemId: 'first' })).status, 200);
    await exhausted(await get(env, { cookie, module, itemId: 'second' }), '数学', module);
  }
  assert.equal((await get(env, { cookie, stage: 'junior', itemId: 'JM201' })).status, 200);
  assert.equal((await get(env, { cookie, stage: 'art', subject: 'hist', module: 'knowledge_card', itemId: 'H34' })).status, 200);
  assert.deepEqual([...sql.prepare('SELECT dimension FROM trial_guest_usage ORDER BY dimension').iterate()].map(row => row.dimension), [
    'art:历史:knowledge_card', 'junior:数学:question_analysis', 'senior:数学:exam_diagnose',
    'senior:数学:knowledge_card', 'senior:数学:question_analysis', 'senior:数学:study_guide', 'senior:英语:question_analysis'
  ]);
});

test('free membership stores claims in D1 across devices and keeps scopes separate', async t => {
  const { env, sql } = fixture(t, { migration: true });
  const first = await get(env, { accountId: ACCOUNT });
  assert.equal(first.status, 200);
  assert.ok(browserCookie(first));
  const elsewhere = { accountId: ACCOUNT, ip: '198.51.100.11', ua: 'another browser' };
  assert.equal((await get(env, elsewhere)).status, 200);
  await exhausted(await get(env, { ...elsewhere, itemId: 'Q102' }));
  assert.equal((await get(env, { ...elsewhere, subject: 'phys', itemId: 'P102' })).status, 200);
  for (const module of ['knowledge_card', 'study_guide', 'exam_diagnose']) {
    assert.equal((await get(env, { ...elsewhere, module, itemId: 'first' })).status, 200);
    assert.equal((await get(env, { ...elsewhere, module, itemId: 'first' })).status, 200);
    await exhausted(await get(env, { ...elsewhere, module, itemId: 'second' }), '数学', module);
  }
  assert.equal((await get(env, { ...elsewhere, stage: 'junior', subject: 'phys', itemId: 'JP203' })).status, 200);
  await exhausted(await get(env, { ...elsewhere, stage: 'junior', subject: 'phys', itemId: 'JP204' }), '物理');
  const row = sql.prepare('SELECT membership_status, trial_usage_json FROM users WHERE id=?').get(ACCOUNT);
  assert.equal(row.membership_status, 'free');
  assert.deepEqual(JSON.parse(row.trial_usage_json), {
    'senior:数学:question_analysis': 'Q101',
    'senior:物理:question_analysis': 'P102',
    'senior:数学:knowledge_card': 'first',
    'senior:数学:study_guide': 'first',
    'senior:数学:exam_diagnose': 'first',
    'junior:物理:question_analysis': 'JP203'
  });
});

test('every supported stage, subject and module keeps one full reusable item for each visitor and free account', async t => {
  const { env } = fixture(t);
  const modules = ['question_analysis', 'knowledge_card', 'study_guide', 'exam_diagnose'];
  const stages = {
    ...SUBJECT_ORDER,
    art: SUBJECT_ORDER.senior.filter(subject => ART_FOUNDATION_SUBJECTS.includes(subject.key))
  };
  const guestCookie = browserCookie(await get(env));
  for (const identity of [{ cookie: guestCookie }, { accountId: ACCOUNT }]) {
    for (const [stage, subjects] of Object.entries(stages)) {
      for (const { key, short } of subjects) {
        for (const module of modules) {
          const options = { ...identity, stage, subject: key, module };
          for (let view = 0; view < 2; view++) {
            const opened = await get(env, options);
            assert.equal(opened.status, 200, `${stage}:${key}:${module}`);
            assert.equal(opened.headers.get('X-Mrxu-Trial'), '1');
            assert.equal((await opened.json()).explanation, '完整解析');
          }
          await exhausted(await get(env, { ...options, itemId: 'Q102' }), short, module);
        }
      }
    }
  }
});

test('art stage names and junior politics aliases map to the same stored scopes', async t => {
  const { env, sql } = fixture(t);
  const first = await get(env, { stage: 'art_culture', host: 'art.mrxu.uk', subject: 'hist' });
  assert.equal(first.status, 200);
  const cookie = browserCookie(first);
  await exhausted(await get(env, { stage: 'art', cookie, subject: '历史', itemId: 'next' }), '历史');
  const junior = { stage: 'junior', cookie, module: 'knowledge_card' };
  assert.equal((await get(env, { ...junior, subject: 'politics' })).status, 200);
  await exhausted(await get(env, { ...junior, subject: '道德与法治', itemId: 'new' }), '道法', 'knowledge_card');
  assert.ok(sql.prepare("SELECT dimension FROM trial_guest_usage WHERE dimension='junior:道法:knowledge_card'").get());
});

test('registering keeps the same browser trial and account D1 claims take priority afterwards', async t => {
  const { env } = fixture(t);
  const signedVisitor = browserCookie(await get(env, { itemId: 'guest-1' }));
  const account = { accountId: ACCOUNT, cookie: signedVisitor };
  await exhausted(await get(env, { ...account, itemId: 'different' }));
  assert.equal((await get(env, { accountId: ACCOUNT, itemId: 'guest-1' })).status, 200);
  assert.equal((await get(env, { accountId: OTHER_ACCOUNT, itemId: 'other-member-item' })).status, 200);
  assert.equal((await get(env, { ...account, accountId: OTHER_ACCOUNT, itemId: 'other-member-item' })).status, 200);
});

test('parallel requests choose a single item for both cold guest and free account', async t => {
  const { env, sql } = fixture(t);
  for (const client of [{}, { accountId: ACCOUNT }]) {
    const responses = await Promise.all(['a', 'b', 'c'].map(itemId => get(env, { ...client, itemId })));
    assert.deepEqual(responses.map(response => response.status).sort(), [200, 403, 403]);
    const allowed = responses.find(response => response.ok);
    const { itemId } = await allowed.json();
    const cookie = browserCookie(allowed);
    assert.equal((await get(env, { ...client, cookie, itemId })).status, 200);
    if (!client.accountId) {
      for (const response of responses.filter(response => response.status === 403)) {
        assert.equal(browserCookie(response), cookie);
      }
      assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM trial_guest_usage').get().count, 1);
    }
  }
});

test('forged cookies and clearing cookies cannot bypass the network rate', async t => {
  const { env, sql } = fixture(t);
  const options = { ip: '2001:db8::1' };
  const original = browserCookie(await get(env, options));
  const forged = original.replace(/.$/, last => last === '0' ? '1' : '0');
  const other = await get(env, { ...options, ip: '2001:0db8:0:0::2', cookie: forged, now: NOW + 6000, itemId: 'Q102' });
  assert.equal(other.status, 200);
  assert.notEqual(browserCookie(other), original);
  for (let i = 0; i < 14; i++) {
    assert.equal((await get(env, { ...options, ip: '2001:db8::3', ua: 'rotating-' + i })).status, 200);
  }
  const blocked = await get(env, { ...options, ip: '2001:db8::4', ua: 'rotating-blocked' });
  assert.equal(blocked.status, 429);
  assert.deepEqual(await blocked.json(), { code: 'TRIAL_RATE_LIMITED' });
  assert.ok(Number(blocked.headers.get('Retry-After')) > 0);
  assert.equal((await get(env, { ...options, cookie: original })).status, 200);
  assert.equal((await get(env, { ip: '2001:db8:0:1::1', ua: 'elsewhere' })).status, 200);
  assert.equal(sql.prepare('SELECT COUNT(DISTINCT ip_hash) AS count FROM trial_ip_rates').get().count, 2);
});

test('preflight and gated reads never claim an item or mint a visitor', async t => {
  const { env, sql } = fixture(t);
  const peek = await get(env, { peekOnly: true });
  assert.equal(peek.status, 200);
  assert.equal(peek.headers.get('Set-Cookie'), null);
  assert.equal(peek.headers.get('X-Mrxu-Trial'), null);
  const noPriorItem = await get(env, { revisitOnly: true });
  assert.equal(noPriorItem.status, 403);
  assert.deepEqual(await noPriorItem.json(), { code: 'TRIAL_ITEM_REQUIRED' });
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM trial_guest_usage').get().count, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM trial_ip_rates').get().count, 0);

  const cookie = browserCookie(await get(env));
  assert.equal((await get(env, { cookie, revisitOnly: true })).status, 200);
  await exhausted(await get(env, { cookie, itemId: 'Q102', peekOnly: true }));
  await exhausted(await get(env, { cookie, itemId: 'Q102', revisitOnly: true }));
  const crossSite = await get(env, { cookie, module: 'study_guide', originSite: 'cross-site' });
  assert.equal(crossSite.status, 403);
  assert.equal((await crossSite.json()).code, 'TRIAL_CROSS_SITE');
  assert.equal((await get(env, { cookie, module: 'study_guide' })).status, 200);
});

test('corresponding paid entitlement bypasses storage, cookie checks and rate limits', async () => {
  const inaccessible = { get DB() { assert.fail('paid access reached trial DB'); } };
  for (const module of ['question_analysis', 'knowledge_card', 'study_guide', 'exam_diagnose']) {
    for (const itemId of ['one', 'two']) {
      const response = await get(inaccessible, { paid: true, stage: 'art', module, itemId });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('X-Mrxu-Trial'), null);
      assert.equal(response.headers.get('Set-Cookie'), null);
    }
  }
});

test('样卷和五题摸底与真卷分账，历史误占可恢复一次，不能覆盖已用的真卷', async t=>{
  const {sql,env}=fixture(t);
  const quick=await get(env,{module:'quick_assessment',itemId:'quick-first'});
  const cookie=browserCookie(quick);
  assert.equal(quick.status,200);
  const old='senior:数学:exam_diagnose';
  sql.prepare('INSERT INTO trial_guest_usage SELECT visitor_id,?,?,expires_at FROM trial_guest_usage LIMIT 1').run(old,'photo-sample');
  assert.equal((await get(env,{module:'exam_diagnose',itemId:'real-1',cookie,peekOnly:true})).status,200);
  const photo=await get(env,{module:'exam_diagnose',itemId:'real-1',cookie});
  assert.equal(photo.status,200);
  assert.equal((await get(env,{module:'exam_diagnose',itemId:'real-1',cookie})).status,200);
  await exhausted(await get(env,{module:'exam_diagnose',itemId:'real-2',cookie}),'数学','exam_diagnose');
  sql.prepare('UPDATE users SET trial_usage_json=? WHERE id=?').run(JSON.stringify({[old]:'quick-old'}),ACCOUNT);
  const opts={module:'exam_diagnose',accountId:ACCOUNT,itemId:'account-real'};
  assert.equal((await get(env,opts)).status,200);
  await exhausted(await get(env,{...opts,itemId:'second'}),'数学','exam_diagnose');
});
