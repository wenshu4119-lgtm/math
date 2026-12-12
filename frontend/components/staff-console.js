(() => {
  'use strict';

  const names = [
    'activity', 'archive', 'arrow-right', 'book-open', 'calendar-days', 'chart-column', 'check', 'circle-help',
    'clipboard-list','clock', 'copy', 'download', 'external-link', 'file-down', 'file-pen-line', 'file-text', 'filter',
    'folder-open', 'graduation-cap', 'key-round', 'layout-dashboard', 'library-big', 'list-checks', 'lock',
    'pencil', 'plus', 'printer', 'refresh-cw', 'search', 'send', 'shield-check', 'target', 'ticket', 'trash-2',
    'user-round', 'users', 'x', 'zap'
  ];
  const styles = document.createElement('style');
  styles.textContent = names.map(name => {
    const glyph = window.MrxuIcons?.icon(name, 16);
    if (!glyph) return '';
    const image = encodeURIComponent(glyph.replace(/<svg\b(?![^>]*\bxmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"'));
    return `[data-staff-icon="${name}"]{--staff-icon:url("data:image/svg+xml,${image}")}`;
  }).join('\n');
  document.head.append(styles);

  let current, placedAt, anchorPointer;
  let tooltip;
  let dismissTimer;
  const close = () => {
    clearTimeout(dismissTimer);
    if (tooltip?.hidePopover && tooltip.matches(':popover-open')) tooltip.hidePopover();
    tooltip?.remove();
    tooltip = current = anchorPointer = null;
  };

  function open(button) {
    if (!button) return;
    if (button === current) { clearTimeout(dismissTimer); return; }
    close();
    const label = button.dataset.staffTip || button.getAttribute('aria-label') || button.textContent.trim();
    if (!label) return;
    current = button;
    tooltip = document.createElement('div');
    tooltip.className = 'staff-tooltip';
    tooltip.textContent = label;
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.setAttribute('role', 'tooltip');
    if (tooltip.showPopover) tooltip.popover = 'manual';
    (button.closest('dialog') || document.body).append(tooltip);
    tooltip.showPopover?.();

    place(button);
  }

  function place(button) {
    const rect = placedAt = button.getBoundingClientRect();
    const width = tooltip.offsetWidth;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + (rect.width - width) / 2));
    const above = rect.top - tooltip.offsetHeight - 6;
    Object.assign(tooltip.style, { left: `${left}px`, top: `${above > 6 ? above : rect.bottom + 6}px` });
  }

  const action = target => target instanceof Element ? target.closest('[data-staff-tool], [data-staff-tip]') : null;
  function dismissLater() {
    clearTimeout(dismissTimer);
    const anchor = current;
    const activeTip = tooltip;
    dismissTimer = setTimeout(() => {
      if (current === anchor && tooltip === activeTip) close();
    }, 120);
  }
  function leave(event) {
    if (!current || !current.contains(event.target) || current.contains(event.relatedTarget) || tooltip?.contains(event.relatedTarget)) return;
    dismissLater();
  }

  document.addEventListener('focusin', event => {
    const button = action(event.target);
    if (button?.matches(':focus-visible')) open(button);
  });
  document.addEventListener('focusout', leave);
  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    if (tooltip?.contains(event.target) || action(event.target) === current) clearTimeout(dismissTimer);
    open(action(event.target));
    if(current && current.contains(event.target)) anchorPointer = { x:event.clientX, y:event.clientY };
  });
  document.addEventListener('pointerout', event => {
    if (tooltip?.contains(event.target) && !current?.contains(event.relatedTarget) && !tooltip.contains(event.relatedTarget)) {
      dismissLater();
    } else leave(event);
  });
  document.addEventListener('click', close, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !current) return;
    close();
    event.preventDefault();
  });
  let frame = 0;
  function checkAnchor() {
    if (frame || !current) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!current) return;
      if (!current.isConnected || !tooltip?.isConnected) return close();
      const rect = current.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 ||
          rect.left >= innerWidth || rect.top >= innerHeight) return close();
      // An auto-scroll can be reported *after* pointerover, with no
      // displacement since placement. Chromium may already have reset :hover.
      if (placedAt?.top === rect.top && placedAt.left === rect.left &&
          placedAt.width === rect.width && placedAt.height === rect.height) return;
      const underPointer = anchorPointer && document.elementFromPoint(anchorPointer.x, anchorPointer.y);
      if (!current.matches(':hover, :focus-visible') && !current.contains(underPointer || null)) return close();
      place(current);
    });
  }
  document.addEventListener('scroll', checkAnchor, {capture: true, passive: true});
  window.addEventListener('resize', close);

  function idle(callback) {
    const connection = navigator.connection;
    if (connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)) return;
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(callback, { timeout: 1500 });
    else window.setTimeout(callback, 220);
  }

  function skeleton(label, rows = 3) {
    return `<div class="staff-skeleton" role="status" aria-label="${label}" aria-busy="true">
      ${'<div aria-hidden="true"><i></i><i></i><i></i></div>'.repeat(rows)}</div>`;
  }

  window.MrxuStaffConsole = { idle, skeleton };
})();
