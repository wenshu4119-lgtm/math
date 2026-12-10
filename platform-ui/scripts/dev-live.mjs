import { createServer } from 'node:http';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const uiRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const backendRoot = resolve(uiRoot, '..', '..', 'junior-learning-platform');

const { handleApi } = await import(pathToFileURL(join(backendRoot, 'src', 'api.mjs')).href);
const { securityHeaders, randomToken, id, now, passwordHash } = await import(pathToFileURL(join(backendRoot, 'src', 'security.mjs')).href);
const { seedContent } = await import(pathToFileURL(join(backendRoot, 'src', 'content.mjs')).href);
const { openDatabase, migrate } = await import(pathToFileURL(join(backendRoot, 'scripts', 'local-db.mjs')).href);
const { localStorage: localFiles } = await import(pathToFileURL(join(backendRoot, 'scripts', 'local-storage.mjs')).href);

const PROTECTED_PRINT_FILES = new Set([
  '/print.html',
  '/print.js',
  '/print-data.js',
  '/print.css',
  '/export-registry.js',
  '/assessment-scope.js',
  '/math-text.js'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

function createMemoryStorage() {
  const objects = new Map();
  return {
    async put(key, bytes) { objects.set(key, bytes); },
    async get(key) { return objects.has(key) ? { body: objects.get(key) } : null; },
    async delete(key) { objects.delete(key); }
  };
}

function seedLocalAccounts(db, accountsFile, fixedPassword = null) {
  const existing = db.sqlite.prepare('SELECT id FROM organizations LIMIT 1').get();
  if (existing) return null;
  const org = id();
  db.sqlite.prepare('INSERT INTO organizations VALUES (?, ?)').run(org, 'platform-ui 隔离本地机构');
  const users = {};
  const secrets = [];
  const specs = [
    ['admin', '平台管理员', 'admin'],
    ['teacher', '李老师（示范）', 'teacher'],
    ['student', '陈同学（示例A）', 'student'],
    ['parent', '陈同学家长', 'parent'],
    ['student-b', '未关联学生B', 'student'],
    ['teacher-b', '未关联老师B', 'teacher']
  ];
  for (const [username, display, role] of specs) {
    const uid = id();
    const password = fixedPassword || randomToken();
    users[username] = { id: uid, username, displayName: display, role };
    db.sqlite.prepare('INSERT INTO users (id, org_id, username, display_name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uid, org, username, display, role, passwordHash(password), now());
    secrets.push(`${username}\t${display}\t${password}`);
  }
  for (const adultName of ['teacher', 'parent']) {
    db.sqlite.prepare('INSERT INTO relationships VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id(), org, users[adultName].id, users.student.id, users[adultName].role, users.admin.id, now());
  }
  if (accountsFile) {
    writeFileSync(
      accountsFile,
      'platform-ui 隔离本地测试账号（勿提交或外传）\n登录名\t显示别名\t初始密码\n' + secrets.join('\n') + '\n',
      { flag: 'w' }
    );
  }
  return { org, users };
}

export async function startLiveServer({
  port = 8790,
  memory = false,
  ocr = null,
  fixedTestPassword = null,
  writeAccountsFile = true
} = {}) {
  const localDir = join(uiRoot, '.local');
  if (!memory) mkdirSync(localDir, { recursive: true });
  const db = memory ? openDatabase() : openDatabase(join(localDir, 'live.sqlite'));
  migrate(db);
  await seedContent(db);
  const seeded = seedLocalAccounts(
    db,
    !memory && writeAccountsFile ? join(localDir, 'accounts.txt') : null,
    fixedTestPassword
  );

  const env = {
    DB: db,
    APP_ENV: 'local',
    APP_ORIGIN: `http://127.0.0.1:${port}`,
    SESSION_SECRET: randomToken(),
    PAPERS: memory ? createMemoryStorage() : localFiles(join(localDir, 'papers'))
  };
  if (ocr) env.OCR = ocr;

  const backendPublicRoot = resolve(backendRoot, 'public');
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, env.APP_ORIGIN);
      let response;
      if (url.pathname.startsWith('/api/')) {
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (v) headers.set(k, Array.isArray(v) ? v.join(',') : v);
        }
        headers.set('cf-connecting-ip', req.socket.remoteAddress || 'local');
        const request = new Request(url, {
          method: req.method,
          headers,
          ...(!['GET', 'HEAD'].includes(req.method) ? { body: Readable.toWeb(req), duplex: 'half' } : {})
        });
        response = await handleApi(request, env);
      } else {
        const name = decodeURIComponent(url.pathname) === '/' ? '/index.html' : decodeURIComponent(url.pathname);
        if (!['GET', 'HEAD'].includes(req.method) || name.includes('\\') || name.split('/').some(p => p.startsWith('.') && p.length > 0)) {
          response = new Response('Not found', { status: 404, headers: securityHeaders });
        } else if (PROTECTED_PRINT_FILES.has(name)) {
          const target = resolve(backendPublicRoot, '.' + name);
          if (!target.startsWith(backendPublicRoot + sep)) {
            response = new Response('Not found', { status: 404, headers: securityHeaders });
          } else {
            response = new Response(req.method === 'HEAD' ? null : await readFile(target), {
              headers: { ...securityHeaders, 'Content-Type': MIME_TYPES[extname(target)] || 'application/octet-stream' }
            });
          }
        } else {
          // Restrict static serving to safe frontend assets (do not expose scripts/ or question-bank/ drafts directly as runtime quiz)
          const blockedPrefixes = ['/scripts/', '/question-bank/', '/prototype-archive/', '/test-results/', '/output/', '/codex-dropin/'];
          const target = resolve(uiRoot, '.' + name);
          if (blockedPrefixes.some(pre => name.startsWith(pre)) || !target.startsWith(uiRoot + sep)) {
            response = new Response('Not found', { status: 404, headers: securityHeaders });
          } else {
            try {
              response = new Response(req.method === 'HEAD' ? null : await readFile(target), {
                headers: { ...securityHeaders, 'Content-Type': MIME_TYPES[extname(target)] || 'application/octet-stream' }
              });
            } catch {
              response = new Response('Not found', { status: 404, headers: securityHeaders });
            }
          }
        }
      }
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.writeHead(500, securityHeaders);
      res.end('Local live server error');
    }
  });

  await new Promise((resolveListen) => server.listen(port, '127.0.0.1', resolveListen));
  const actualPort = server.address().port;
  env.APP_ORIGIN = `http://127.0.0.1:${actualPort}`;

  return {
    origin: env.APP_ORIGIN,
    port: actualPort,
    db,
    env,
    seeded,
    async close() {
      await new Promise((resolveClose) => server.close(resolveClose));
      db.sqlite.close();
    }
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const memory = args.includes('--isolated-memory');
  const portArg = args.find(a => a.startsWith('--port='));
  const port = portArg ? Number(portArg.split('=')[1]) : 8790;
  let ocr = null;
  if (args.includes('--ocr')) {
    try {
      const { createLocalOcr } = await import(pathToFileURL(join(backendRoot, 'scripts', 'local-ocr.mjs')).href);
      ocr = await createLocalOcr();
      console.log('Local OCR enabled for platform-ui live server.');
    } catch {
      console.log('Local OCR unavailable; OCR endpoints will return 503 OCR_UNAVAILABLE.');
    }
  }
  const instance = await startLiveServer({ port, memory, ocr });
  console.log(`platform-ui live server running at ${instance.origin} (isolated DB; junior-learning-platform read-only)`);
  if (!memory && existsSync(join(uiRoot, '.local', 'accounts.txt'))) {
    console.log('Isolated accounts initialized in platform-ui/.local/accounts.txt');
  }
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, async () => {
      await instance.close();
      process.exit(0);
    });
  }
}
