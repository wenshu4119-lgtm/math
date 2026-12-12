(() => {
  'use strict';

  const choices = [...document.querySelectorAll('.choices input[name="step"]')];
  const next = document.querySelector('[data-home-next]');
  const actions = ['演示摸底', '演示练习', '演示复测', '免费做 5 题'];
  const current = () => choices.findIndex(input => input.checked);
  const update = () => { next.querySelector('span').textContent = actions[current()]; };
  choices.forEach(input => input.addEventListener('change', update));
  next.addEventListener('click', () => {
    if (current()===choices.length-1) {
      const start=document.querySelector('[data-home-start]');
      location.assign(start?.href.includes('quick=1')?start.href:'/exam-photo-diagnosis?quick=1');
    } else choices[current()+1]?.click();
  });
  next.hidden = false;
  update();

  // A tab signed in with the legacy admin code has no session cookie. Verify it
  // with the same endpoint as the workspace before changing the account links.
  async function restoreAdminLinks() {
    if (document.querySelector('.home-role')) return;
    try {
      if (sessionStorage.getItem('mxu_session_role') !== 'admin') return;
      const code = sessionStorage.getItem('mxu_session_access_code')?.trim();
      if (!code) return;
      const response = await fetch('/api/v1/auth/status', {
        headers: { 'X-Paper-Access-Code': code }, credentials: 'omit', cache: 'no-store',
        redirect: 'error', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return;
      const account = await response.json();
      if (account.verified !== true || account.role !== 'admin' ||
          sessionStorage.getItem('mxu_session_access_code')?.trim() !== code) return;
      const badge = document.createElement('span');
      badge.className = 'home-role';
      badge.textContent = '教务工作台';
      const start = document.querySelector('[data-home-start]');
      start.href = '/admin';
      start.textContent = '进入工作台';
      const enter = start.cloneNode(true);
      enter.removeAttribute('data-home-start');
      enter.textContent = '进入我的工作台';
      document.querySelector('.accounts').replaceChildren(badge, enter);
      const trial = document.querySelector('[data-home-trial]');
      trial.href = '/exam-photo-diagnosis';
      trial.textContent = '试卷诊断';
      trial.removeAttribute('title');
    } catch {
      // Keep guest links available if storage or session verification is unavailable.
    }
  }
  void restoreAdminLinks();
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

  // Keep account referral links intact without forwarding private or routing parameters.
  const entry = new URLSearchParams(location.search);
  const ref = entry.get('ref') || entry.get('origin_ref');
  const via = entry.get('via');
  const from = /^(?:junior|senior|art)(?:\.mrxu\.uk)?$/.test(entry.get('from')) ? entry.get('from') : '';
  if (!ref && !via && !from) return;
  const sources = document.querySelectorAll('a[href="/login"], a[href="/register"], [data-home-start], .paths a[href="https://art.mrxu.uk/"]');
  for (const link of sources) {
    if (link.hasAttribute('data-home-start') && document.querySelector('.home-role')) continue;
    const target = new URL(link.href);
    if (ref) target.searchParams.set('ref', ref);
    if (via && target.hostname === 'art.mrxu.uk') target.searchParams.set('via', via);
    if (from && target.origin === location.origin) target.searchParams.set('from', from);
    if (target.href !== link.href) link.href = target.href;
  }
})();

// Keep the demo and its selected radio in place while inspecting the diagram.
(() => {
  const launch = document.querySelector('[data-plot-open]');
  const reader = document.getElementById('plot-reader');
  const plot = document.querySelector('.plot-frame .plot');
  if (!launch || !plot || typeof reader?.showModal !== 'function') return;
  const detail = reader.querySelector('[data-plot-detail]');
  launch.hidden = false;
  launch.addEventListener('click', () => {
    if (reader.open) return;
    if (!detail.firstElementChild) {
      const figure = plot.cloneNode(true);
      figure.querySelector('pattern').id = 'plot-squares-detail';
      figure.querySelector('rect').setAttribute('fill', 'url(#plot-squares-detail)');
      detail.append(figure);
    }
    reader.showModal();
    reader.scrollTop = 0;
  });
  reader.querySelector('[data-plot-close]').addEventListener('click', () => reader.close());
  reader.addEventListener('click', event => {
    if (event.target !== reader) return;
    const box = reader.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) reader.close();
  });
  reader.addEventListener('close', () => {
    if (!reader.open && launch.isConnected && document.activeElement === document.body) launch.focus({ preventScroll: true });
  });
})();
