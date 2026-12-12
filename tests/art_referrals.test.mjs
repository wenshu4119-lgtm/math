import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleArtReferral } from '../src/art-referrals.mjs';

const art = 'https://art.mrxu.uk';
const main = 'https://mrxu.uk';
const adminPath = '/api/admin/referrals';
const publicPath = '/api/public/referrals/';
const schema = readFileSync(new URL('../migrations/20261211_art_referrals.sql', import.meta.url), 'utf8');
const subjects = ['phys', 'geo', 'chem'];

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(schema);
  function prepare(sql, values = []) {
    const query = sqlite.prepare(sql);
    return {
      bind: (...bindings) => prepare(sql, bindings),
      first: async () => query.get(...values),
      all: async () => ({ results: query.all(...values) }),
      run: () => ({ meta: query.run(...values) })
    };
  }
  const env = { DB: { prepare, async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const rows = statements.map(statement => statement.run());
      sqlite.exec('COMMIT');
      return rows;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  } } };
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: (request, url) => !request.headers.has('Origin') || request.headers.get('Origin') === url.origin,
    readJsonBody: request => request.json(),
    resolveAccessIdentity: request => {
      const role = request.headers.get('X-Test-Role');
      return role ? { role } : null;
    }
  };
  async function call(url, { body, method = body === undefined ? 'GET' : 'POST', cookie, role, origin } = {}) {
    const headers = new Headers();
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (cookie) headers.set('Cookie', cookie);
    if (role) headers.set('X-Test-Role', role);
    if (origin) headers.set('Origin', origin);
    const response = await handleArtReferral(new Request(url, {
      method, headers, ...(body !== undefined && { body: JSON.stringify(body) })
    }), env, new URL(url), services);
    const setCookie = response.headers.get('Set-Cookie');
    const data = response.headers.get('Content-Type')?.startsWith('text/html') ? await response.text() : await response.json();
    return { status: response.status, headers: response.headers, data, cookie: setCookie?.split(';')[0] };
  }
  return {
    sqlite, env, call, admin: (path, options) => call(main + adminPath + path, { role: 'admin', ...options }),
    client: (action, body, cookie) => call(art + publicPath + action, { body, cookie })
  };
}

test('referral links retain the school and every via hop; only admins can see or update leads', async t => {
  const { sqlite, call, admin, client } = fixture(t);
  assert.equal((await call(main + adminPath)).status, 401);
  assert.equal((await call(main + adminPath, { role: 'teacher' })).status, 403);
  const first = await admin('', { body: { teacherName: '测试老师甲', orgName: '测试画室甲' } });
  assert.equal(first.status, 201);
  const a = first.data.channel.code;
  const b = (await admin('', { body: { teacherName: '测试老师乙', orgName: '测试画室乙' } })).data.channel.code;
  assert.notEqual(a, b);
  const parent = await client('session', { ref: a });
  assert.equal(parent.data.channel.orgName, '测试画室甲');
  assert.match(parent.headers.get('Set-Cookie'), /Max-Age=7776000.*HttpOnly.*Secure/);
  const retry = await client('session', { ref: b }, parent.cookie);
  assert.equal(retry.data.originRef, a);
  assert.equal(retry.data.visitorId, parent.data.visitorId);
  const shared = await client('share', { audience: 'child' }, parent.cookie);
  const shareUrl = new URL(shared.data.url);
  assert.equal(shareUrl.searchParams.get('ref'), a);
  assert.equal(shareUrl.searchParams.get('via'), parent.data.visitorId);
  assert.equal(shareUrl.hash, '#trial');

  const child = await client('session', { ref: a, via: parent.data.visitorId });
  const friend = await client('session', { ref: a, via: child.data.visitorId });
  const wrongChannel = await client('session', { ref: b, via: child.data.visitorId });
  assert.equal(wrongChannel.data.originRef, b);
  const organic = await client('session', {});
  assert.equal(organic.data.originRef, null);
  assert.equal((await client('session', { ref: b }, organic.cookie)).data.originRef, b);
  const plan = await client('diagnose', { subjects, currentScore: 350, targetScore: 500 }, friend.cookie);
  assert.equal(plan.data.plan.trainingDays,102);
  assert.equal(plan.data.plan.rounds.reduce((sum,item)=>sum+item.days,0),102);
  assert.deepEqual(plan.data.plan.tiers.map(t=>t.name),['保底','主攻','冲刺']);
  const leadBody = { studentName: '临时试做同学', subjects, currentScore: 350, targetScore: 500, parentPhone: '19900000000', ref: b };
  const lead = await client('lead', leadBody, friend.cookie);
  assert.equal(lead.status, 200);
  const id = lead.data.leadId;
  const handout = art + lead.data.handoutUrl;
  assert.equal((await call(handout, { cookie: child.cookie })).status, 401);
  const handoutResponse = await call(handout, { cookie: friend.cookie });
  assert.match(handoutResponse.data, /艺考高频母题精编/);
  assert.equal(handoutResponse.headers.get('Cache-Control'), 'private, no-store');
  assert.equal((await client('lead', leadBody, friend.cookie)).data.leadId, id);
  assert.equal((await client('lead', { ...leadBody, parentPhone: 'bad' }, friend.cookie)).status, 400);
  assert.equal((await admin('/leads/' + id, { method: 'PATCH', body: { status: 'enrolled' } })).status, 200);
  const board = (await admin('?channel=' + a)).data;
  assert.equal(board.channel.stats.visit, 3);
  assert.equal(board.channel.stats.secondary, 2);
  assert.equal(board.channel.stats.diagnose, 1);
  assert.equal(board.channel.stats.share_click, 1);
  assert.equal(board.channel.stats.lead_submit, 1);
  assert.equal(board.channel.stats.enrolled, 1);
  assert.deepEqual(board.leads[0].chain.map(hop => hop.visitorId), [parent.data.visitorId, child.data.visitorId]);
  assert.equal(board.leads[0].parentPhone, '19900000000');
  assert.equal(board.leads[0].status, 'enrolled');
  assert.equal((await admin('?channel=' + b)).data.channel.stats.secondary, 0);

  sqlite.prepare('DELETE FROM referral_channels WHERE channel_code=?').run(a);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM referral_leads').get().count, 0);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM referral_visitors WHERE channel_code=?').get(b).count, 2);
});

test('private cookie, fixed trial bank and rate limits protect anonymous practice', async t => {
  const { env, call, client } = fixture(t);
  const parent = await client('session', {});
  const child = await client('session', {});
  assert.equal((await client('trial', { kind: 'questions', subject: 'math' })).status, 401);
  assert.equal((await call(main + publicPath + 'trial', { body: { kind: 'questions', subject: 'math' } })).status, 404);
  assert.equal((await call(art + publicPath + 'session', { origin: 'https://example.com', body: {} })).status, 403);
  assert.equal((await client('trial', { kind: 'questions', subject: '__proto__' }, parent.cookie)).status, 400);
  const trial = (await client('trial', { kind: 'questions', subject: 'math', limit: 500, ids: ['private'] }, parent.cookie)).data;
  assert.equal(trial.items.length, 3);
  assert.deepEqual(Object.keys(trial.items[0]).sort(), ['id','options','prompt']);
  const answers = Object.fromEntries(trial.items.map(item => [item.id, 0]));
  assert.equal((await client('grade', { attemptId: trial.attemptId, answers }, child.cookie)).status, 404);
  assert.equal((await client('grade', { attemptId: trial.attemptId, answers: { ...answers, private: 0 } }, parent.cookie)).status, 400);
  const result = await client('grade', { attemptId: trial.attemptId, answers }, parent.cookie);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Cache-Control'), 'private, no-store');
  assert.ok(result.data.result.items.every(item => Number.isInteger(item.answer) && item.detail.steps.length === 3 && item.detail.card.content));
  assert.deepEqual((await client('grade', { attemptId: trial.attemptId, answers: {} }, parent.cookie)).data.result, result.data.result);
  assert.deepEqual((await client('trial', { kind: 'questions', subject: 'math' }, parent.cookie)).data.result, result.data.result);
  assert.equal(Object.hasOwn((await client('trial', { kind: 'questions', subject: 'math' }, child.cookie)).data, 'result'), false);
  assert.equal((await client('trial', { kind: 'cards' }, parent.cookie)).data.items.length, 2);
  env.ENROLLMENT_RATE_LIMITER = { limit: async () => ({ success: false }) };
  const blocked = await client('trial', { kind: 'questions', subject: 'en' }, parent.cookie);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('Retry-After'), '60');
});

test('only expiry releases first-touch lock and inactive or foreign via values cannot mint attribution', async t => {
  const { sqlite, admin, client } = fixture(t);
  const a = (await admin('', { body: { teacherName: '甲', orgName: '机构甲' } })).data.channel.code;
  const b = (await admin('', { body: { teacherName: '乙', orgName: '机构乙' } })).data.channel.code;
  const old = await client('session', { ref: a });
  sqlite.prepare('UPDATE referral_visitors SET expires_at=0 WHERE visitor_id=?').run(old.data.visitorId);
  const current = await client('session', { ref: b, via: old.data.visitorId }, old.cookie);
  assert.equal(current.data.originRef, b);
  assert.notEqual(current.data.visitorId, old.data.visitorId);
  const via = sqlite.prepare('SELECT via_visitor_id FROM referral_visitors WHERE visitor_id=?').get(current.data.visitorId);
  assert.equal(via.via_visitor_id, null);
  sqlite.prepare("UPDATE referral_channels SET status='disabled' WHERE channel_code=?").run(b);
  assert.equal((await client('session', { ref: b })).data.originRef, null);
});
