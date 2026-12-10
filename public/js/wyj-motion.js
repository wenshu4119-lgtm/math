(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const groups = new WeakMap();
  const revealItems = new WeakSet();
  const drawerStates = new WeakMap();
  const openDrawers = new Set();
  const itemSelector = 'a[href], button, [role="tab"], [data-wyj-pill-item]';
  const activeSelector = '[aria-current]:not([aria-current="false"]),[aria-selected="true"],[aria-pressed="true"],.is-active';

  function positionPill(group, active) {
    const state = groups.get(group);
    if (!state) return;
    const item = active || Array.from(group.querySelectorAll(itemSelector)).find(el => el.matches(activeSelector));
    if (!item || !item.getClientRects().length) {
      state.pill.classList.remove('is-positioned');
      return;
    }
    const outer = group.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    const left = rect.left - outer.left - group.clientLeft + group.scrollLeft;
    const top = rect.top - outer.top - group.clientTop + group.scrollTop;
    state.pill.style.width = `${rect.width}px`;
    state.pill.style.height = `${rect.height}px`;
    state.pill.style.transform = `translate(${left}px, ${top}px)`;
    state.pill.classList.add('is-positioned');
  }

  const groupResize = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
    for (const entry of entries) positionPill(entry.target);
  }) : null;

  function bindPill(group) {
    if (groups.has(group)) return;
    const pill = doc.createElement('span');
    pill.className = 'wyj-sliding-pill';
    pill.setAttribute('aria-hidden', 'true');
    groups.set(group, { pill });
    group.prepend(pill);
    groupResize?.observe(group);
    group.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch') return;
      const item = event.target.closest(itemSelector);
      if (item && group.contains(item)) positionPill(group, item);
    });
    group.addEventListener('pointerleave', () => positionPill(group));
    group.addEventListener('focusin', event => {
      const item = event.target.closest(itemSelector);
      if (item && group.contains(item)) positionPill(group, item);
    });
    group.addEventListener('focusout', event => {
      if (!group.contains(event.relatedTarget)) positionPill(group);
    });
    positionPill(group);
  }

  function reveal(group) {
    for (const [index, item] of Array.from(group.children).entries()) {
      if (revealItems.has(item)) continue;
      revealItems.add(item);
      item.style.setProperty('--wyj-reveal-delay', `${Math.min(index, 9) * 40}ms`);
      item.classList.add('wyj-revealing');
      item.addEventListener('animationend', () => item.classList.remove('wyj-revealing'), { once: true });
    }
  }

  const viewport = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal(target);
      viewport.unobserve(target);
    }
  }, { threshold: 0.01 }) : null;

  function trackReveals(group) {
    if (reduced.matches) return;
    if (viewport) viewport.observe(group);
    else reveal(group);
  }

  function scan(node) {
    if (node.nodeType === 1) {
      if (node.matches('[data-wyj-pill]')) bindPill(node);
      if (node.matches('[data-wyj-reveal]')) trackReveals(node);
    }
    node.querySelectorAll?.('[data-wyj-pill]').forEach(bindPill);
    node.querySelectorAll?.('[data-wyj-reveal]').forEach(trackReveals);
  }

  function openDrawer(dialog, opener = doc.activeElement) {
    if (!dialog || dialog.open) return;
    const state = { opener, closing: false };
    drawerStates.set(dialog, state);
    dialog.setAttribute('data-wyj-drawer', '');
    dialog.setAttribute('data-wyj-motion', '');
    const cancel = event => { event.preventDefault(); closeDrawer(dialog); };
    const click = event => {
      const close = event.target.closest('[data-wyj-drawer-close]');
      const rect = dialog.getBoundingClientRect();
      const outside = event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom);
      if (outside || close) closeDrawer(dialog);
    };
    dialog.addEventListener('cancel', cancel);
    dialog.addEventListener('click', click);
    dialog.addEventListener('close', () => {
      dialog.removeEventListener('cancel', cancel);
      dialog.removeEventListener('click', click);
      drawerStates.delete(dialog);
      openDrawers.delete(dialog);
      root.classList.toggle('wyj-drawer-open', openDrawers.size > 0);
      dialog.classList.remove('wyj-drawer-visible');
      if (!openDrawers.size && state.opener?.isConnected) state.opener.focus({ preventScroll: true });
    }, { once: true });
    dialog.showModal();
    openDrawers.add(dialog);
    root.classList.add('wyj-drawer-open');
    if (!reduced.matches) dialog.getBoundingClientRect();
    dialog.classList.add('wyj-drawer-visible');
  }

  function closeDrawer(dialog, returnValue) {
    if (!dialog?.open) return;
    const state = drawerStates.get(dialog);
    if (!state || reduced.matches) return dialog.close(returnValue);
    if (state.closing) return;
    state.closing = true;
    dialog.classList.remove('wyj-drawer-visible');
    const finish = () => dialog.close(returnValue);
    const transition = dialog.getAnimations?.().find(animation => animation.transitionProperty === 'transform');
    if (transition) transition.finished.then(finish, finish);
    else finish();
  }

  function green(element) {
    if (!element || reduced.matches) return;
    element.classList.remove('wyj-green-pulse');
    element.getBoundingClientRect();
    element.classList.add('wyj-green-pulse');
  }

  const observer = new MutationObserver(records => {
    const changes = new Set();
    for (const record of records) {
      for (const node of record.addedNodes) scan(node);
      for (const node of record.removedNodes) {
        if (node.nodeType !== 1) continue;
        if (groups.has(node)) groupResize?.unobserve(node);
        node.querySelectorAll('[data-wyj-pill]').forEach(group => groupResize?.unobserve(group));
      }
      const pillGroup = record.target.closest?.('[data-wyj-pill]');
      if (pillGroup) changes.add(pillGroup);
      if (record.type === 'childList' && record.target.matches?.('[data-wyj-reveal]')) trackReveals(record.target);
    }
    changes.forEach(group => positionPill(group));
  });

  window.WYJMotion = { openDrawer, closeDrawer, green };
  scan(doc);
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected'] });
})();
