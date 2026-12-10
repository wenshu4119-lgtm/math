import { siteAssetVersions } from './site-asset-versions.mjs';

const HOME_HOSTS = new Set(['mrxu.uk', 'localhost', '127.0.0.1']);
const SITE_PATHS = new Set(['/', '/index.html']);
const VARY = 'Cookie';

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

