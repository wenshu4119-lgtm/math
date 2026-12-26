import {retainedAssets} from './retained-assets.mjs';
import { siteAssetVersions } from './site-asset-versions.mjs';

const HOME_HOSTS = new Set(['mrxu.uk', 'localhost', '127.0.0.1']);
const SITE_PATHS = new Set(['/', '/index.html']);
const VARY = 'Cookie';
const ART_CONTACT_ASSETS = [
  {
    path: '/public/styles/site-contact.css',
    tag: /<link\b[^>]*\shref=["'](\/public\/styles\/site-contact\.css(?:\?[^"']*)?)["'][^>]*>/gi,
    required: /\srel=["']stylesheet["']/i,
    prefix: '<link rel="stylesheet" href="',
    suffix: '">',
  },
  {
    path: '/public/js/site-contact.js',
    tag: /<script\b[^>]*\ssrc=["'](\/public\/js\/site-contact\.js(?:\?[^"']*)?)["'][^>]*>\s*<\/script>/gi,
    required: /\sdefer(?:\s|=|>)/i,
    prefix: '<script src="',
    suffix: '" defer></script>',
  },
];
const ART_CONTACT_FOOTER_TAG = /<footer\b[^>]*\sid=["']page-contact["'][^>]*>[\s\S]*?<\/footer>/gi;
const ART_CONTACT_FOOTER = [
  '<footer class="contact-bar" id="page-contact" aria-labelledby="page-contact-title">',
  '  <div class="contact-line page-width">',
  '    <h2 id="page-contact-title">武汉百步亭</h2>',
  '    <a class="button contact-phone" href="tel:18986280310" data-contact-phone><span data-icon="phone" aria-hidden="true"></span><span>许老师，18986280310（微信同号）</span></a>',
  '  </div>',
  '  <div class="contact-toast" data-contact-toast role="status"></div>',
  '</footer>',
].join('\n');

export function isMainSiteHost(url) {
  return HOME_HOSTS.has(url.hostname);
}

export function isPublicHome(request, url) {
  return ['GET', 'HEAD'].includes(request.method) && isMainSiteHost(url) &&
    SITE_PATHS.has(url.pathname);
}

export function hasSiteSession(request) {
  return /(?:^|;\s*)mrxu_session=/.test(request.headers.get('Cookie') || '');
}

// Leave the individual student desk choice to /student and its existing gate.
export const workspaceHome=Object.freeze({admin:'/target-plan',teacher:'/teacher/cockpit',student:'/student',parent:'/parent'});

const HOME_ROLES = Object.freeze({ student: '学生端', teacher: '教师端', admin: '教务工作台', parent: '家长端' });

export async function publicHome(request, env, url, role) {
  const asset = await env.ASSETS.fetch(new Request(new URL('/public/site-home', url), { method: request.method }));
  const headers = new Headers(asset.headers);
  const personalized = url.search || hasSiteSession(request) || request.headers.has('Authorization');
  headers.set('Cache-Control', personalized ? 'no-store, no-cache, must-revalidate' : 'private, no-cache');
  if (personalized) headers.set('Pragma', 'no-cache');
  for (const key of ['ETag', 'Last-Modified', 'Content-Encoding', 'Content-Length']) headers.delete(key);
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.append('Vary', VARY);
  // Only a verified session selects a role. Never interpolate names, IDs or query values.
  if (request.method === 'GET' && Object.hasOwn(HOME_ROLES, role)) {
    const start = role === 'student' ? '继续今日学习' : '进入工作台';
    const html = (await asset.text())
      .replace(/(<nav class="nav accounts"[^>]*>)[\s\S]*?<\/nav>/,
        `$1<span class="home-role">${HOME_ROLES[role]}</span><a class="button primary" href="${workspaceHome[role]}">进入我的工作台</a></nav>`)
      .replace(/<a [^>]*\bdata-home-start\b[^>]*>[^<]*<\/a>/,
        `<a class="button primary" data-home-start href="${workspaceHome[role]}">${start}</a>`)
      .replace(/<a [^>]*\bdata-home-trial\b[^>]*>[^<]*<\/a>/,
        '<a class="button secondary" data-home-trial href="/exam-photo-diagnosis">试卷诊断</a>');
    return new Response(html, { status: asset.status, headers });
  }
  return new Response(asset.body, { status: asset.status, headers });
}

function restoreArtContact(html) {
  let page = html;
  for (const { path, tag, required, prefix, suffix } of ART_CONTACT_ASSETS) {
    const url = path + '?v=' + siteAssetVersions[path];
    const matches = [...page.matchAll(tag)];
    if (matches.length === 1 && matches[0][1] === url && required.test(matches[0][0])) continue;
    page = page.replace(tag, '').replace(/<\/head>/i, end => prefix + url + suffix + '\n' + end);
  }

  const footers = [...page.matchAll(ART_CONTACT_FOOTER_TAG)];
  const correct = footers.find(([footer]) => /武汉百步亭\s*<\/h[23]>/u.test(footer) &&
    /<a\b(?=[^>]*\shref=["']tel:18986280310["'])(?=[^>]*\sdata-contact-phone\b)[^>]*>[\s\S]*?许老师，18986280310（微信同号）[\s\S]*?<\/a>/u.test(footer) &&
    /<[^>]*(?=[^>]*\sdata-contact-toast\b)(?=[^>]*\srole=["']status["'])[^>]*>/u.test(footer));
  if (correct && footers.length === 1) return page;

  const selected = correct ?? footers[0];
  if (!selected) return page.replace(/<\/body>/i, end => ART_CONTACT_FOOTER + '\n' + end);
  return page.replace(ART_CONTACT_FOOTER_TAG, (footer, offset) => {
    if (offset !== selected.index) return '';
    return correct ? footer : ART_CONTACT_FOOTER;
  });
}

export async function publicArtGuestShell(request, response, url) {
  const isArtAlias = /^\/art\/?$/.test(url.pathname);
  const entry = url.hostname === 'art.mrxu.uk' ? SITE_PATHS.has(url.pathname) || isArtAlias : isMainSiteHost(url) && isArtAlias;
  if (!entry || !['GET', 'HEAD'].includes(request.method) || response.status !== 200 ||
      ['login', 'register'].includes(url.searchParams.get('mode'))) return null;

  let body = null;
  if (request.method === 'GET') {
    const html = await response.clone().text();
    body = restoreArtContact(html);
    if (body === html) return response;
    await response.body?.cancel();
  }
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store');
  for (const name of ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding']) headers.delete(name);
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

// A tab can receive HTML before a deploy and request its deferred JS after it.
// Serve only a byte-verified, previously published static path and hash pair.
export async function priorSiteAsset(request,env,url) {
  if(!['GET','HEAD'].includes(request.method)||!url.search.startsWith('?v=sha256-'))return null;
  const key=url.pathname+url.search;
  if(!Object.hasOwn(retainedAssets,key))return null;
  const digest=retainedAssets[key],ext=url.pathname.endsWith('.css')?'css':'js';
  const address=new URL('/public/prior-ui/'+digest+'.'+ext,url.origin);
  const source=await env.ASSETS.fetch(new Request(address));
  const error=()=>new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
  if(source.status!==200)return error();
  const body=await source.arrayBuffer();
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),
    b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==digest||url.search!=='?v=sha256-'+actual.slice(0,20))return error();
  const headers={'Cache-Control':'public, max-age=31536000, immutable',
    'X-Content-Type-Options':'nosniff','Content-Type':ext==='css'?'text/css;charset=UTF-8':'text/javascript;charset=UTF-8'};
  return new Response(request.method==='HEAD'?null:body,{headers});
}

export function staticAssetCache(request, response, url) {
  if (!['GET', 'HEAD'].includes(request.method) || ![200, 206, 304].includes(response.status) ||
      request.headers.has('Authorization') || response.headers.has('Set-Cookie') ||
      /(?:private|no-store)/i.test(response.headers.get('Cache-Control') || '')) return response;
  const revision = Object.hasOwn(siteAssetVersions, url.pathname) && siteAssetVersions[url.pathname];
  const bundle = /^\/frontend\/workspace-packs\/(css|js)-([a-f0-9]{20})\.\1$/.exec(url.pathname);
  const immutable = revision && url.search === '?v=' + revision ||
    bundle && url.search === '?v=sha256-' + bundle[2] && response.status === 200 &&
    /^(?:text\/css|(?:application|text)\/javascript)\b/i.test(response.headers.get('Content-Type') || '');
  const isPublicBrand = url.pathname === '/favicon.svg' || url.pathname === '/public/shared/assets/wechat-contact-qr.png';
  if (!immutable && !isPublicBrand) return response;
  if (/^(?:text\/html|application\/json)\b/i.test(response.headers.get('Content-Type') || '')) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

