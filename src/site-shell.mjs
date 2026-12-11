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
    SITE_PATHS.has(url.pathname) && !url.search && !request.headers.has('Authorization');
}

export function hasSiteSession(request) {
  return /(?:^|;\s*)mrxu_session=/.test(request.headers.get('Cookie') || '');
}

export async function publicHome(request, env, url) {
  const asset = await env.ASSETS.fetch(new Request(new URL('/public/site-home', url), { method: request.method }));
  const headers = new Headers(asset.headers);
  headers.set('Cache-Control', 'private, no-cache');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.append('Vary', VARY);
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

export function staticAssetCache(request, response, url) {
  if (!['GET', 'HEAD'].includes(request.method) || ![200, 206, 304].includes(response.status) ||
      request.headers.has('Authorization') || response.headers.has('Set-Cookie') ||
      /(?:private|no-store)/i.test(response.headers.get('Cache-Control') || '')) return response;
  const revision = Object.hasOwn(siteAssetVersions, url.pathname) && siteAssetVersions[url.pathname];
  const immutable = revision && url.search === '?v=' + revision;
  const isPublicBrand = url.pathname === '/favicon.svg' || url.pathname === '/public/shared/assets/wechat-contact-qr.png';
  if (!immutable && !isPublicBrand) return response;
  if (/^(?:text\/html|application\/json)\b/i.test(response.headers.get('Content-Type') || '')) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

