const SITE = 'mrxu.uk';
const ART_ASSETS = new Set(['/public/shared/figure-reader.js','/public/shared/art-workload.js','/frontend/styles/figure-reader.css',
  '/public/shared/assets/wechat-contact-qr.png', '/favicon.svg',
  '/public/styles/content-library.css', '/public/js/content-library.js',
  '/public/vendor/katex-0.19.1/katex.min.js', '/public/vendor/katex-0.19.1/katex.min.css',
  '/public/styles/art-referral.css', '/public/js/art-referral.js', '/frontend/components/site-icons.js',
  '/public/shared/compact-header.js', '/public/shared/request-deadline.js', '/public/shared/password-policy.mjs',
  '/public/styles/site-contact.css', '/public/js/site-contact.js', '/public/shared/trial-access.js',
  '/public/shared/trial-access.css', '/public/js/art-trial-library.js',
  '/public/styles/art-guest-trial.css', '/public/js/art-guest-trial.js', '/public/shared/grade-answer-smart.mjs',
  '/public/shared/smart-grade-science.mjs', '/frontend/services/junior-math-answer.js',
  '/frontend/styles/app-v2.css', '/frontend/styles/site-design.css', '/frontend/styles/art-quiz.css',
  '/frontend/styles/art-100d.css', '/frontend/styles/art-120d.css', '/frontend/styles/art-mock.css',
  '/frontend/styles/art-study-cycle.css', '/frontend/styles/art-gaokao-weekly.css', '/frontend/styles/student-today.css',
  '/frontend/components/site-math.js', '/handwriting-pad.js', '/frontend/services/api-bridge.js',
  '/frontend/components/voice-input.js', '/frontend/components/art-quiz.js', '/frontend/components/art-100d.js', '/frontend/components/art-120d.js',
  '/frontend/components/art-mock.js', '/frontend/components/art-mock-student.js', '/frontend/components/art-weekly.js',
  '/frontend/components/art-gaokao-weekly.js', '/frontend/components/art-study-cycle.js', '/frontend/components/student-today.js']);
const ART_TRIAL_ROUTES = new Set(['/api/v1/art-100d/trial', '/api/v1/art-120d/trial-guide',
  '/api/v1/art-sprint/mother-bank', '/api/v1/art-sprint/question-study']);
const TRACKS = Object.freeze({
  junior: {
    label: '中考招生端',
    title: '武汉／湖北中考冲刺 · 考点消灯',
    description: '上传初中试卷，免费定位武汉、湖北中考易错考点，生成四色过关表和提分讲义。',
    scope: '武汉／湖北中考 · 同步消灯与压轴突破',
    note: '覆盖初中语文、数学、英语笔试、物理、化学。从常丢分的题型入手，基础同步巩固，压轴分步突破。'
  },
  senior: {
    label: '高中招生端',
    title: '高中九科靶向提分 · 考点消灯',
    description: '高中九科按新高考选科查看。拍照查出失分考点，试用靶向提高讲义，了解高中全脱产安排。',
    scope: '高中九科 · 新高考选科与高中全脱产',
    note: '按选科组合筛选目录。语数英和选考科目都可以拍卷，按红灯优先安排复习。'
  },
  art: {
    label: '艺考招生端',
    title: '艺考文化课 300～480 分冲刺 · 考点消灯',
    description: '艺考文化课 300～480 分冲刺。先拍卷识别保底考点，再领薄弱点靶向提高讲义。',
    scope: '艺考文化课 · 300～480 分冲刺',
    note: '先核对能稳定拿到的分，再安排文化课冲刺。'
  }
});

function attribute(value) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

export async function serveArtEnrollment(request, env, url = new URL(request.url)) {
  if (url.hostname !== `art.${SITE}`) return null;
  const read = request.method === 'GET' || request.method === 'HEAD';
  const libraryFont = /^\/public\/vendor\/katex-0\.19\.1\/fonts\/KaTeX_[a-zA-Z0-9_-]+\.woff2$/.test(url.pathname);
  if (read && (ART_ASSETS.has(url.pathname) || libraryFont)) return env.ASSETS.fetch(request);
  if (request.method === 'POST' && url.pathname === '/api/auth/login') return null;
  if (read && (ART_TRIAL_ROUTES.has(url.pathname) ||
      /^\/api\/v1\/art-(?:100d\/trial|120d\/trial-guide)\/images\/[a-f0-9]{64}\.webp$/.test(url.pathname))) return null;
  const authMode = ['login', 'register'].includes(url.searchParams.get('mode'));
  if (!read || authMode || !['/', '/index.html', '/admissions', '/admissions/'].includes(url.pathname)) {
    const destination = new URL(`https://${SITE}/`);
    destination.pathname = url.pathname;
    destination.search = url.search;
    if (url.pathname === '/qbank' && !destination.searchParams.has('stage')) destination.searchParams.set('stage', 'art_culture');
    if (url.pathname === '/knowledge' && !destination.searchParams.has('trialStage')) destination.searchParams.set('trialStage', 'art');
    return new Response(null, { status: 302, headers: { Location: destination.href, 'Cache-Control': 'no-store' } });
  }
  const asset = await env.ASSETS.fetch(new Request(new URL('/public/art-admissions', url), { method: request.method }));
  const headers = new Headers(asset.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return new Response(asset.body, { status: asset.status, headers });
}

export async function serveEnrollmentPage(request, env, url = new URL(request.url)) {
  if (!['GET', 'HEAD'].includes(request.method)) return null;
  const diagnosisView = url.pathname === '/exam-photo-diagnosis' && [SITE, 'localhost', '127.0.0.1'].includes(url.hostname);
  const hostTrack = /^(junior|senior)\.mrxu\.uk$/i.exec(url.hostname)?.[1]?.toLowerCase();
  if (!diagnosisView && (!hostTrack || !['/', '/index.html'].includes(url.pathname))) return null;
  const requestedTrack = url.searchParams.get('track');
  const track = diagnosisView ? (Object.hasOwn(TRACKS, requestedTrack) ? requestedTrack : 'junior') : hostTrack;

  const assetUrl = new URL('/public/enrollment/', url);
  const template = await env.ASSETS.fetch(new Request(assetUrl));
  if (!template.ok) return template;
  const profile = TRACKS[track];
  const canonical = diagnosisView ? `https://${SITE}/exam-photo-diagnosis?track=${track}` : `https://${track}.${SITE}/`;
  const shareTags = [
    ['og:type', 'website'], ['og:site_name', '考点消灯'], ['og:title', profile.title],
    ['og:description', profile.description], ['og:url', canonical], ['og:locale', 'zh_CN']
  ].map(([property, value]) => `<meta property="${property}" content="${attribute(value)}">`).join('\n  ');
  const view = diagnosisView ? ' data-enrollment-view="diagnosis"' : '';
  const title = diagnosisView ? 'DeepTutor · 完整试卷诊断' : profile.title;
  const body = (await template.text())
    .replace('data-enrollment-track="junior"', `data-enrollment-track="${track}"${view}`)
    .replace(/<title>[^<]*<\/title>/, `<title>${attribute(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, `$1${attribute(profile.description)}$2`)
    .replace('<!-- enrollment-share -->', `${shareTags}\n  <link rel="canonical" href="${canonical}">`)
    .replace(/(data-track-label>)[^<]*/, `$1当前：${attribute(profile.label)}`)
    .replace(/(data-track-scope>)[^<]*/, `$1${attribute(profile.scope)}`)
    .replace(/(data-track-note>)[^<]*/, `$1${attribute(profile.note)}`);
  return new Response(request.method === 'HEAD' ? null : body, { headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, no-cache, must-revalidate',
    ...(diagnosisView && { 'X-Frame-Options': 'SAMEORIGIN', 'X-Robots-Tag': 'noindex' }),
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': url.searchParams.has('report') ? 'no-referrer' : 'strict-origin-when-cross-origin'
  } });
}
