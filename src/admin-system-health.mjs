import { getTaskRoute, resolveModelSpec } from '../ai-config.mjs';
import { callCloudflareWorkersAi, callOpenAiResponses, normalizeMessagesForProvider } from '../ai-service.mjs';

const TIMEOUT_MS = 5500;
const PROBE_IMAGE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAV0lEQVR4nO3PAQ0AAAjAIPuX1hjM7TRg9rnZ5wpoBbQCWgGtgFZAK6AV0ApoBbQCWgGtgFZAK6AV0ApoBbQCWgGtgFZAK6AV0ApoBbQCWgGtgFZAK7DYAcpT0sJB2IUMAAAAAElFTkSuQmCC';

function probeFailure(error) {
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') return 'timeout';
  const status = Number(error?.httpStatus ?? error?.status);
  if (status === 429) return 'rate_limited';
  if (status === 401 || status === 403) return 'access_denied';
  return 'unavailable';
}

async function probe(key, configured, operation, timeoutMs) {
  if (!configured) return { key, status: 'yellow', code: 'not_configured' };
  const start = Date.now();
  let timer;
  const abort = new AbortController();
  try {
    await Promise.race([Promise.resolve().then(() => operation(abort.signal)), new Promise((_, reject) => {
      timer = setTimeout(() => {
        const error = new DOMException('Health probe timed out', 'TimeoutError');
        reject(error);
        abort.abort(error);
      }, timeoutMs);
    })]);
    return { key, status: 'green', latencyMs: Date.now() - start };
  } catch (error) {
    const code = probeFailure(error);
    return { key, status: ['timeout', 'rate_limited'].includes(code) ? 'yellow' : 'red',
      code, latencyMs: Date.now() - start };
  } finally {
    clearTimeout(timer);
  }
}

async function performD1Write(db) {
  const id = crypto.randomUUID();
  const [write, read, remove] = await db.batch([
    db.prepare('INSERT INTO system_health_probes (probe_id) VALUES (?)').bind(id),
    db.prepare('SELECT probe_id FROM system_health_probes WHERE probe_id=?').bind(id),
    db.prepare('DELETE FROM system_health_probes WHERE probe_id=?').bind(id)
  ]);
  if (write.meta?.changes !== 1 || read.results?.[0]?.probe_id !== id || remove.meta?.changes !== 1) {
    throw new Error('d1_health_write_failed');
  }
}

function requireText(result) {
  if (typeof result?.text !== 'string' || !result.text.trim()) throw new Error('health_model_no_text');
}

export async function inspectSystemHealth(env, { fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const route = getTaskRoute('paper_structure_ocr');
  const modelSpec = resolveModelSpec(route.primaryModel, env);
  const normalized = normalizeMessagesForProvider({
    userText: 'Look at the attached sample image and reply with its color in one word.',
    images: [PROBE_IMAGE]
  });
  const modelsEnabled = env.PAPER_AI_ENABLED === 'true';
  const checks = await Promise.all([
    probe('d1Read', Boolean(env.DB?.prepare), async () => {
      await env.DB.prepare('SELECT student_id FROM users LIMIT 1').first();
    }, timeoutMs),
    probe('d1Write', Boolean(env.DB?.batch), () => performD1Write(env.DB), timeoutMs),
    probe('r2', Boolean(env.DOWNLOADS_BUCKET?.list), async () => {
      await env.DOWNLOADS_BUCKET.list({ prefix: '_health/', limit: 1 });
    }, timeoutMs),
    probe('primaryModel', modelsEnabled && Boolean(env.OPENAI_API_KEY && modelSpec?.capabilities?.vision), async signal => {
      const result = await callOpenAiResponses({ env, fetchImpl, modelSpec, reasoningEffort: 'none', normalized,
        maxOutputTokens: 64, timeoutMs, signal });
      requireText(result);
    }, timeoutMs),
    probe('backupModel', modelsEnabled && Boolean(env.AI?.run && route.cfFallbacks[0]), async signal => {
      const result = await callCloudflareWorkersAi({ env, cfModelId: route.cfFallbacks[0], normalized,
        hasImages: true, maxOutputTokens: 64, temperature: 0, timeoutMs, signal });
      requireText(result);
    }, timeoutMs)
  ]);
  const core = checks.slice(0, 3);
  const anyModel = checks.slice(3).some(check => check.status === 'green');
  const status = core.some(check => check.status === 'red') || !anyModel
    ? 'red' : checks.every(check => check.status === 'green') ? 'green' : 'yellow';
  return { ok: true, status, checkedAt: new Date().toISOString(), checks };
}
