import { buildStoredExplanationForQuestion } from './art-120d-explanations.mjs';

export const ART_120D_EXPLANATION_BUILD_PATH = '/api/v1/art-120d/explanation-build';
export const ART_120D_EXPLANATION_BUILD_LAST_DAY = 45;
const privateHeaders = { 'Cache-Control': 'private, no-store' };

export async function handleArt120dExplanationBuild(request, env, url, {
  reply, readJsonBody, sameOrigin, generate = buildStoredExplanationForQuestion
}) {
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405, { ...privateHeaders, Allow: 'POST' });
  if (!sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return reply({ error: 'origin_not_allowed' }, 403, privateHeaders);
  }
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('Authorization') || '')?.[1];
  if (!token) return reply({ error: 'build_grant_required' }, 401, privateHeaders);
  const hashed = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  const digest = Array.from(hashed, byte => byte.toString(16).padStart(2, '0')).join('');
  try {
    const db = env.DB?.withSession ? env.DB.withSession('first-primary') : env.DB;
    const grant = await db?.prepare(`SELECT 1 FROM art_120d_explanation_build_grant
      WHERE id=1 AND token_sha256=? AND expires_at > unixepoch()`).bind(digest).first();
    if (!grant) return reply({ error: 'build_grant_required' }, 401, privateHeaders);
    const { questionIds } = await readJsonBody(request, 4096) ?? {};
    if (!Array.isArray(questionIds) || questionIds.length < 1 || questionIds.length > 3 ||
        new Set(questionIds).size !== questionIds.length ||
        questionIds.some(id => typeof id !== 'string' || !/^[\w:.-]{1,160}$/.test(id))) {
      return reply({ error: 'invalid_question_ids' }, 400, privateHeaders);
    }
    const { results: assigned } = await db.prepare(`SELECT question_id FROM art_120d_questions
      WHERE day_index BETWEEN 1 AND ? AND question_id IN (SELECT value FROM json_each(?))`)
      .bind(ART_120D_EXPLANATION_BUILD_LAST_DAY, JSON.stringify(questionIds)).all();
    if (assigned.length !== questionIds.length) return reply({ error: 'build_scope_denied' }, 403, privateHeaders);
    const results = await Promise.all(questionIds.map(async questionId => {
      try {
        const item = await generate(db, env, questionId, { forceRetry: true });
        const status = item.status === 'ready' || item.status === 'cached' ? 'ready' :
          item.status === 'pending' || item.status === 'deferred' ? 'pending' : 'unavailable';
        const reason = item.reason ?? item.code;
        const error = /^[a-z][a-z0-9_]{1,63}$/.test(reason ?? '') ? reason : undefined;
        return { questionId, status, ...(status === 'unavailable' && error ? { error } : {}) };
      } catch {
        return { questionId, status: 'unavailable' };
      }
    }));
    return reply({ results }, 200, privateHeaders);
  } catch (error) {
    if (error?.status >= 400 && error.status < 500) {
      return reply({ error: error.code || 'invalid_build_request' }, error.status, privateHeaders);
    }
    return reply({ error: 'build_unavailable' }, 503, privateHeaders);
  }
}
