'use strict';

const cacheName = 'mrxu-offline-shell-v5';
const offlinePage = '/public/offline-recitation.html';
const offlineAssets = [offlinePage, '/public/shared/offline-recitation.js', '/public/styles/pwa.css', '/frontend/styles/site-design.css',
  '/public/shared/grade-answer-smart.mjs', '/public/shared/smart-grade-science.mjs', '/frontend/services/junior-math-answer.js'];
const localFirst = new Set(['/public/shared/offline-recitation.js', '/public/styles/pwa.css']);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(offlineAssets)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('mrxu-offline-shell-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (offlineAssets.includes(url.pathname) && url.pathname !== offlinePage) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const local = await cache.match(url.pathname);
      if (local && localFirst.has(url.pathname) && !url.search) return local;
      try { return await fetch(request); } catch { return local || Response.error(); }
    })());
    return;
  }
  if (request.mode === 'navigate' && ['/', '/student', '/student/', '/index.html', offlinePage].includes(url.pathname)) {
    event.respondWith((async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const response = await fetch(request, { signal: controller.signal, cache: 'no-store' });
        if (response.status < 500) return response;
      } catch { /* 脱网时返回各角色都可访问的静态外壳。 */ }
      finally { clearTimeout(timer); }
      return (await (await caches.open(cacheName)).match(offlinePage)) || Response.error();
    })());
  }
});
