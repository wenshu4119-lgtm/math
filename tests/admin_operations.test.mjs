import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { inspectSystemHealth } from '../src/admin-system-health.mjs';
import { enrollmentFunnelSummary, prepareAssessmentFunnelTouch, prepareGuestFunnelLead, photoFunnelStatement } from '../src/enrollment-funnel.mjs';
import { handleUnifiedAccountApi } from '../src/unified-account-api.mjs';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(`
    CREATE TABLE users (student_id TEXT PRIMARY KEY, id TEXT UNIQUE, role TEXT, phone TEXT, grade_band TEXT, created_at TEXT);
    CREATE TABLE guest_learning_profiles (student_id TEXT PRIMARY KEY, phone TEXT, stage TEXT, created_at TEXT);
    CREATE TABLE parent_student_links (parent_id TEXT, student_id TEXT);
    CREATE TABLE user_subscriptions (account_id TEXT, plan_id TEXT, plan_code TEXT, granted_at TEXT);
  `);
  for (const file of ['20261214_exam_photo_diagnoses.sql', '20261220_enrollment_operations.sql', '20261221_enrollment_quick_assessment.sql']) {
    sqlite.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  const DB = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      function bind(...parameters) {
        // Node SQLite binds numbered placeholders by their index.
        const args = /\?\d/.test(sql) ? [Object.fromEntries(parameters.map((param, index) => [String(index + 1), param]))] : parameters;
        return {
          bind, first: async () => statement.get(...args) || null,
          all: async () => ({ results: statement.all(...args) }),
          run: async () => ({ meta: { changes: statement.run(...args).changes } }),
          execute() {
            return /^SELECT/i.test(sql.trim())
              ? { results: statement.all(...args) }
              : { meta: { changes: statement.run(...args).changes } };
          }
        };
      }
      return bind();
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  return { sqlite, DB };
}

function addPhoto(sqlite, id, track, device, when, claimedUser = null, claim = null) {
  sqlite.prepare(`INSERT INTO exam_photo_diagnoses (
    diag_id, device_fingerprint, subdomain, subject_key, image_keys_json, recognized_items_json,
    four_color_summary_json, trial_handout_json, claim_token_hash, claimed_user_id, claimed_at, created_at
  ) VALUES (?,?,?,'math','[]','[]','{}','{}','hash',?,?,?)`).run(id, device, track, claimedUser, claim, when);
}

function opsRequest(host, path, { method = 'GET', cookie = '', origin = 'https://' + host } = {}) {
  return new Request('https://' + host + path, { method, headers: { Origin: origin, Cookie: cookie } });
}

const admin = { role: 'admin', sessionAccount: true, accountId: 'admin' };
const service = identity => ({
  resolveAccessIdentity: async () => identity,
  sameOrigin: (request, url) => request.headers.get('Origin') === url.origin,
  reply: (body, status = 200, headers) => Response.json(body, { status, headers }),
  readJsonBody: () => { throw new Error('This route has no request body'); }
});

function viaApi(request, env, identity = admin) {
  return handleUnifiedAccountApi(request, env, new URL(request.url), service(identity));
}

test('enrollment funnel groups dated, deduplicated photo and quick cohorts by domain and sales tag', async t => {
  const { sqlite, DB } = fixture(t);
  sqlite.exec(`
    INSERT INTO users VALUES
      ('junior-student','junior-account','student','13800000001','junior','2026-12-01T07:00:00.000Z'),
      ('senior-student','senior-account','student','13800000002','senior','2026-11-15T07:00:00.000Z'),
      ('legacy-student','legacy-account','student','13800000003','junior','2026-12-02T10:00:00.000Z'),
      ('guest-student','guest-account','student','13800000004','art','2026-12-02T10:00:00.000Z');
    INSERT INTO user_subscriptions VALUES
      ('junior-account','legacy','full_time','2026-12-02T07:00:00.000Z'),
      ('senior-account','legacy','term','2026-11-15T07:00:00.000Z'),
      ('legacy-account','legacy','term','2026-12-02T10:00:00.000Z'),
      ('guest-account','legacy','term','2026-12-02T10:00:00.000Z');
    INSERT INTO guest_learning_profiles VALUES
      ('old-profile','13800000003','junior','2026-12-01 10:00:00'),
      ('new-profile','13800000004','art_culture','2026-12-01 10:00:00');
    INSERT INTO enrollment_quick_assessments
      (assessment_id, track, subject_key, origin_host, answer_hash, report_json, submitted_at, contact_phone, booked_at)
      VALUES
        ('new-assessment','junior','math','junior.mrxu.uk','hash','{}','2026-12-01 06:00:00','13800000001','2026-12-01 07:00:00'),
        ('old-assessment','senior','math','senior.mrxu.uk','hash','{}','2026-12-01 06:00:00','13800000002','2026-12-01 07:30:00');
  `);
  const fingerprint = '0123456789abcdef0123456789abcdef';
  const cookie = 'mrxu_enrollment_device=' + fingerprint + '; mrxu_enrollment_sales=School-A';
  const env = { DB, ENROLLMENT_RATE_LIMIT_SECRET: 'test-only-key' };
  const junior = opsRequest('junior.mrxu.uk', '/api/public/enrollment/quick-submit', { method: 'POST', cookie });
  await (await prepareAssessmentFunnelTouch(env, junior, new URL(junior.url), 'new-assessment', 'hash')).run();
  const hash = sqlite.prepare("SELECT device_hash FROM enrollment_funnel_touches WHERE touch_id='assessment:new-assessment'").get().device_hash;
  const main = opsRequest('mrxu.uk', '/api/public/enrollment/diagnose', { method: 'POST', cookie });
  addPhoto(sqlite, 'junior-photo', 'junior', hash, '2026-12-01T06:30:00.000Z', 'junior-student', '2026-12-01T07:00:00.000Z');
  await photoFunnelStatement(DB, main, new URL(main.url), { diagId: 'junior-photo' }).run();
  addPhoto(sqlite, 'anonymous-art', 'art', 'anonymous', '2026-12-01T08:00:00.000Z');
  addPhoto(sqlite, 'older-photo', 'senior', 'older', '2026-11-15T08:00:00.000Z');

  const guestRequest = opsRequest('art.mrxu.uk', '/api/v1/combat/guest/bind', {
    method: 'POST', cookie: 'mrxu_enrollment_device=abcdefabcdefabcdefabcdef; mrxu_enrollment_sales=art-tag'
  });
  await DB.batch(await prepareGuestFunnelLead(env, guestRequest, new URL(guestRequest.url), 'new-profile', '2026-12-01T10:00:00.000Z'));
  const { windows } = await enrollmentFunnelSummary(DB, new Date('2026-12-03T12:00:00.000Z'));
  const [weekly, monthly] = windows;
  assert.deepEqual(weekly.sites.map(site => site.site), ['main', 'junior', 'senior', 'art']);
  assert.deepEqual(weekly.totals, { diagnosedCount: 5, photoCount: 2, quickCount: 4, leadCount: 4,
    openedCount: 3, touchToLead: 80, leadToOpened: 75, touchToOpened: 60 });
  assert.equal(monthly.totals.diagnosedCount, 6);
  assert.equal(weekly.sites[1].tags[0].tag, 'school-a');
  assert.equal(weekly.sites[1].photoCount, 1);
  assert.equal(weekly.sites[2].openedCount, 0);
  assert.equal(weekly.sites[3].tags[1].tag, 'art-tag');
  assert.ok(!JSON.stringify(windows).includes('138000000'));
});

test('operations routes require an administrator and quick completion is same-origin and deduplicated', async t => {
  const { DB, sqlite } = fixture(t);
  const env = { DB, ENROLLMENT_RATE_LIMIT_SECRET: 'test-only-key', DOWNLOADS_BUCKET: { list: async () => ({ objects: [] }) } };
  const funnel = opsRequest('mrxu.uk', '/api/admin/enrollment-funnel');
  assert.equal((await viaApi(funnel, env, null)).status, 401);
  assert.equal((await viaApi(funnel, env, { role: 'parent', sessionAccount: true })).status, 403);
  assert.equal((await viaApi(funnel, env)).status, 200);
  const health = opsRequest('mrxu.uk', '/api/admin/system-health', { method: 'POST' });
  assert.equal((await viaApi(health, env, { role: 'teacher', sessionAccount: true })).status, 403);
  const healthResponse = await viaApi(health, env);
  assert.equal(healthResponse.status, 200);
  assert.equal(healthResponse.headers.get('Cache-Control'), 'private, no-store');
  const { checks } = await healthResponse.json();
  assert.equal(checks.find(check => check.key === 'd1Write').status, 'green');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS total FROM system_health_probes').get().total, 0);
  const quick = '/api/public/enrollment/quick-complete';
  const cookie = 'mrxu_enrollment_device=0123456789abcdef0123456789abcdef';
  assert.equal((await viaApi(opsRequest('art.mrxu.uk', quick, { method: 'POST', cookie, origin: 'https://other.test' }), env, null)).status, 403);
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await viaApi(opsRequest('art.mrxu.uk', quick, { method: 'POST', cookie }), env, null)).status, 200);
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS total FROM enrollment_funnel_touches WHERE site='art'").get().total, 1);
});

test('health probes invoke both configured multimodal models with sample media and sanitize upstream errors', async t => {
  const { DB } = fixture(t);
  const env = { DB, PAPER_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only-secret',
    AI: { async run(_model, payload) {
      assert.ok(payload.messages[0].content.some(part => part.type === 'image_url'));
      return { response: 'white' };
    } },
    DOWNLOADS_BUCKET: { list: async () => ({ objects: [] }) }
  };
  const available = await inspectSystemHealth(env, { fetchImpl: async (url, init) => {
    assert.ok(url.endsWith('/responses'));
    assert.ok(JSON.parse(init.body).input[0].content.some(part => part.type === 'input_image'));
    return Response.json({ output_text: 'white' });
  } });
  assert.equal(available.status, 'green');
  const degraded = await inspectSystemHealth(env, { fetchImpl: async () => Response.json({
    error: { message: 'test-only-secret could not be accepted' }
  }, { status: 429 }) });
  assert.equal(degraded.status, 'yellow');
  assert.equal(degraded.checks.find(check => check.key === 'primaryModel').code, 'rate_limited');
  assert.ok(!JSON.stringify(degraded).includes('test-only-secret'));
});


test('经营台账以到账凭据去重，复制、赠课、报价、权益与第一节课不代替付款', async t=>{
  const {DB,sqlite}=fixture(t);
  const {recordEnrollment,periodOperations}=await import('../src/enrollment-ledger.mjs');
  sqlite.exec(`ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active';
    CREATE TABLE membership_opening_requests(status TEXT,channel TEXT,provider_event_id TEXT,completed_at TEXT,account_id TEXT,amount_cents INTEGER);
    CREATE TABLE user_lesson_plans(user_id TEXT,status TEXT,completed_at TEXT);
    INSERT INTO users(student_id,id,role) VALUES('student-1','account-1','student'),('student-2','account-2','student');
    INSERT INTO user_lesson_plans VALUES('student-1','pending',NULL),('student-2','done','2026-12-11');
    INSERT INTO user_subscriptions VALUES('account-1','term','term','2026-12-10'),('account-1','term','term','2026-12-11');
    INSERT INTO membership_opening_requests VALUES('approved','offline',NULL,'2026-12-10','account-1',NULL);
  `);
  const now=Date.parse('2026-12-12T02:00:00Z');
  const stats=()=>periodOperations(DB,'2026-12-08','2026-12-13');
  const actor={role:'admin',accountId:'staff',sessionAccount:true};
  const record=(action,data={})=>recordEnrollment(DB,actor,{key:'student:student-1',action,id:'isolated-op-'+action,...data},now);
  await record('contact');await record('quote',{amountCents:96000});await record('gift',{giftHours:8});
  const before=await stats();
  assert.equal(before.opened.people,1);assert.equal(before.manual.people,1);assert.equal(before.firstLesson.people,1);
  assert.equal(before.gift.hours,8);assert.equal(before.quote.cents,96000);assert.equal(before.paid.cents,0);
  await assert.rejects(record('paid',{amountCents:9800}),{status:422});
  const payment={receiptRef:'receipt-A',confirmed:true,amountCents:32800};
  await record('paid',payment);await record('paid',payment);
  await assert.rejects(record('paid',{...payment,id:'another-event-12'}),{status:409});
  await record('renewal',{...payment,receiptRef:'receipt-B'});
  const after=await stats();
  assert.equal(after.paid.cents,32800);
  assert.equal(after.renewal.cents,32800);
  assert.equal(after.paid.people,1);assert.equal(after.paid.records,1);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM user_subscriptions').get().n,2);
});
