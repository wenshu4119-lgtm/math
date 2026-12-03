(() => {
  'use strict';

  const DEVICE_COOKIE = 'mrxu_enrollment_device';
  const SALES_COOKIE = 'mrxu_enrollment_sales';
  const enrollmentHost = /^(?:(?:junior|senior|art)\.)?mrxu\.uk$/.test(location.hostname);
  const cookieScope = enrollmentHost ? '; Domain=.mrxu.uk' : '';
  const secure = location.protocol === 'https:' ? '; Secure' : '';

  function writeCookie(name, value, maxAge) {
    document.cookie = name + '=' + encodeURIComponent(value) + '; Path=/; SameSite=Lax; Max-Age='
      + maxAge + cookieScope + secure;
  }

  function ensureDeviceCookie() {
    const current = document.cookie.split(/;\s*/u).find(pair => pair.startsWith(DEVICE_COOKIE + '='))?.split('=')[1];
    if (/^[A-Za-z0-9_-]{16,96}$/u.test(current || '')) return;
    const id = crypto.randomUUID().replace(/-/gu, '');
    writeCookie(DEVICE_COOKIE, id, 31536000);
  }

  const campaign = new URL(location.href).searchParams;
  const tag = (campaign.get('sales_tag') || campaign.get('utm_campaign') || campaign.get('utm_source') || '')
    .normalize('NFKC').toLowerCase();
  if (/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u.test(tag)) writeCookie(SALES_COOKIE, tag, 30 * 86400);

  function recordQuickCompletion() {
    try {
      ensureDeviceCookie();
      return fetch('/api/public/enrollment/quick-complete', {
        method: 'POST', credentials: 'same-origin', keepalive: true
      }).catch(() => {});
    } catch {
      return Promise.resolve();
    }
  }

  window.MingshiEnrollmentAttribution = { recordQuickCompletion };
})();
