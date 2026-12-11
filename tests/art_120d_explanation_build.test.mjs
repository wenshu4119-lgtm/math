import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ART_120D_EXPLANATION_BUILD_PATH, handleArt120dExplanationBuild } from '../src/art-120d-explanation-build.mjs';

test('the explanation build grant is time limited and can only generate Day 1–45 without returning teaching content', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/20261211_art_120d_explanation_build_grant.sql', import.meta.url), 'utf8'));
  db.exec(`CREATE TABLE art_120d_questions (question_id TEXT PRIMARY KEY, day_index INTEGER);
    INSERT INTO art_120d_questions VALUES ('day15', 15), ('day16', 16), ('day45', 45), ('day46', 46)`);
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO art_120d_explanation_build_grant VALUES (1, ?, unixepoch()+3600)')
    .run(createHash('sha256').update(token).digest('hex'));
  const requested = [];
  const env = { DB: { prepare(sql) {
    return { bind(...params) {
      const s = db.prepare(sql);
      return { first: async () => s.get(...params), all: async () => ({ results: s.all(...params) }) };
    } };
  } } };
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    readJsonBody: request => request.json(),
    sameOrigin: (request, url) => !request.headers.has('Origin') || request.headers.get('Origin') === url.origin,
    generate: (_db, _env, questionId) => {
      requested.push(questionId);
      return { status: 'cached', detail_analysis_json: { hook_line: 'protected' } };
    }
  };
  const url = new URL(ART_120D_EXPLANATION_BUILD_PATH, 'https://mrxu.uk');
  const request = (questionIds, auth, origin) => handleArt120dExplanationBuild(new Request(url, {
    method: 'POST', body: JSON.stringify({ questionIds }),
    headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...(origin ? { Origin: origin } : {}) }
  }), env, url, services);
  try {
    assert.equal((await request(['day15'])).status, 401);
    assert.equal((await request(['day15'], token, 'https://example.com')).status, 403);
    assert.equal((await request(['day16', 'day46'], token)).status, 403);
    assert.equal((await request(['day15', 'day15'], token)).status, 400);
    assert.deepEqual(requested, []);
    const response = await request(['day15', 'day16', 'day45'], token);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), { results: ['day15', 'day16', 'day45']
      .map(questionId => ({ questionId, status: 'ready' })) });
    assert.deepEqual(requested, ['day15', 'day16', 'day45']);
    db.exec('UPDATE art_120d_explanation_build_grant SET expires_at=unixepoch()-1');
    assert.equal((await request(['day15'], token)).status, 401);
  } finally {
    db.close();
  }
});
