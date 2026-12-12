(() => {
  'use strict';

  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});

  if (!matchMedia('(max-width: 760px) and (pointer: coarse)').matches ||
    matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  try { if (localStorage.getItem('mrxu-pwa-install-dismissed')) return; } catch { /* 无存储时仍可关闭本次提示。 */ }

  let installEvent;
  let bar;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if (bar) bar.querySelector('[data-pwa-install]').textContent = '添加';
  });
  window.addEventListener('appinstalled', () => bar?.remove());
  function show() {
    bar = document.createElement('aside');
    bar.className = 'pwa-install';
    bar.setAttribute('aria-label', '添加到手机主屏幕');
    bar.innerHTML = `<p>添加到手机主屏幕，像原生 App 一样一键打开消灯</p>
      <button type="button" data-pwa-install>${installEvent ? '添加' : '查看方法'}</button>
      <button type="button" data-pwa-close aria-label="关闭主屏幕引导">关闭</button>`;
    bar.querySelector('[data-pwa-close]').addEventListener('click', () => {
      try { localStorage.setItem('mrxu-pwa-install-dismissed', '1'); } catch { /* 本页关闭。 */ }
      bar.remove();
    });
    bar.querySelector('[data-pwa-install]').addEventListener('click', async event => {
      const button = event.currentTarget;
      if (installEvent) {
        const prompt = installEvent;
        installEvent = null;
        await prompt.prompt().catch(() => {});
        if ((await prompt.userChoice)?.outcome === 'accepted') bar.remove();
        else button.textContent = '查看方法';
        return;
      }
      const description = bar.querySelector('p');
      description.setAttribute('aria-live', 'polite');
      description.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        ? '在 Safari 点按分享按钮，选择“添加到主屏幕”。'
        : '打开浏览器菜单，选择“添加到主屏幕”或“安装应用”。';
    });
    const footer = document.querySelector('.site-footer');
    if (footer) footer.before(bar);
    else document.body.append(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, { once: true });
  else show();
})();
