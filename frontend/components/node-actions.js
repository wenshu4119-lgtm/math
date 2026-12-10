(() => {
  'use strict';

  const closeDelay = 200;
  const gap = 8;
  const edge = 8;
  const hoverPointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const labels = {
    details: '查看详情', practice: '立即练习', add: '加入今日任务',
    'view-handout': '查看学习讲义', handout: '下载讲义', teacher: '呼叫老师讲解',
    'update-teacher': '更新求助标签'
  };
  let active;
  let sequence = 0;

  function markup(actions) {
    return `<div class="node-action-popover" data-node-menu role="group" aria-label="考点操作" hidden>
      <div class="node-action-items">${actions.filter(action => Object.hasOwn(labels, action)).map(action =>
        `<button type="button" data-node-menu-action="${action}">${labels[action]}</button>`).join('')}</div>
    </div>`;
  }

  function close({ restoreFocus = false } = {}) {
    if (!active) return;
    const { trigger, popup, originalParent, before, observer, timer, frame } = active;
    active = null;
    clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    observer.disconnect();
    if (typeof popup.hidePopover === 'function' && popup.matches(':popover-open')) popup.hidePopover();
    popup.hidden = true;
    if (popup.parentNode !== originalParent) {
      if (originalParent.isConnected) originalParent.insertBefore(popup, before?.parentNode === originalParent ? before : null);
      else popup.remove();
    }
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function position() {
    if (!active) return;
    const { trigger, popup, items } = active;
    const anchor = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? document.documentElement.clientWidth);
    const bottom = top + (viewport?.height ?? document.documentElement.clientHeight);
    if (!anchor.width || !anchor.height || anchor.bottom < top || anchor.top > bottom || !trigger.isConnected) return close();
    const width = Math.min(Math.max(anchor.width, 150), 275, right - left - edge * 2);
    popup.style.width = `${width}px`;
    popup.style.left = `${Math.max(left + edge, Math.min(anchor.left, right - edge - width))}px`;
    const above = Math.max(0, anchor.top - top - gap - edge);
    const below = Math.max(0, bottom - anchor.bottom - gap - edge);
    const height = items.scrollHeight + 2;
    const upward = height > below && above > below;
    popup.dataset.placement = upward ? 'above' : 'below';
    popup.style.setProperty('--node-menu-gap', `${gap}px`);
    items.style.maxHeight = `${Math.max(0, (upward ? above : below) - 2)}px`;
    popup.style.top = `${upward ? anchor.top - gap - popup.offsetHeight : anchor.bottom + gap}px`;
  }

  function positionOnFrame() {
    if (!active || active.frame) return;
    active.frame = requestAnimationFrame(() => {
      if (!active) return;
      active.frame = 0;
      position();
    });
  }

  function open(entry, pinned) {
    if (active?.entry === entry) {
      clearTimeout(active.timer);
      if (pinned) active.pinned = true;
      return;
    }
    // Mouse movement across a neighboring card must not displace a clicked menu.
    if (active?.pinned && !pinned) return;
    close();
    const { trigger, popup } = entry;
    const observer = new MutationObserver(() => {
      if (active?.entry !== entry) return;
      if (!trigger.isConnected) close();
      else positionOnFrame();
    });
    active = { ...entry, entry, pinned, observer, originalParent: popup.parentNode, before: popup.nextSibling };
    popup.hidden = false;
    if (typeof popup.showPopover === 'function') {
      popup.setAttribute('popover', 'manual');
      popup.showPopover();
    } else {
      document.body.append(popup);
    }
    trigger.setAttribute('aria-expanded', 'true');
    position();
    if (active?.entry === entry) observer.observe(document.body, { childList: true, subtree: true });
  }

  function bind(trigger, popup, onAction) {
    if (!trigger || !popup) return;
    const entry = { trigger, popup, items: popup.querySelector('.node-action-items') };
    popup.id ||= `node-action-menu-${++sequence}`;
    trigger.setAttribute('aria-controls', popup.id);
    trigger.setAttribute('aria-expanded', 'false');
    const focusFirstAction = () => {
      if (active?.entry === entry) popup.querySelector('button:not(:disabled)')?.focus();
    };
    const cameFromMenu = node => node?.nodeType && (trigger.contains(node) || popup.contains(node));
    const enter = () => {
      if (active?.entry === entry) clearTimeout(active.timer);
    };
    const leave = event => {
      if (active?.entry !== entry || active.pinned || cameFromMenu(event.relatedTarget)) return;
      clearTimeout(active.timer);
      active.timer = setTimeout(() => {
        if (active?.entry === entry && !active.pinned && !popup.contains(document.activeElement)) close();
      }, closeDelay);
    };
    trigger.addEventListener('click', event => {
      if (active?.entry === entry && active.pinned) return close({ restoreFocus: true });
      open(entry, true);
      if (event.detail === 0) focusFirstAction();
    });
    trigger.addEventListener('pointerenter', event => {
      // Closing a popup can uncover another card while the mouse stays still.
      if (event.relatedTarget?.closest?.('[data-node-menu]')?.hidden) return;
      if (event.pointerType === 'mouse' && hoverPointer.matches) open(entry, false);
    });
    trigger.addEventListener('pointerleave', leave);
    popup.addEventListener('pointerenter', enter);
    popup.addEventListener('pointerleave', leave);
    popup.addEventListener('focusout', leave);
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      open(entry, true);
      focusFirstAction();
    });
    popup.addEventListener('click', event => {
      const action = event.target.closest('[data-node-menu-action]')?.dataset.nodeMenuAction;
      if (!action) return;
      close({ restoreFocus: true });
      onAction(action, trigger);
    });
  }

  document.addEventListener('pointerdown', event => {
    if (active && !active.trigger.contains(event.target) && !active.popup.contains(event.target)) close();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    event.stopPropagation();
    close({ restoreFocus: true });
  }, true);
  window.addEventListener('scroll', positionOnFrame, { capture: true, passive: true });
  window.addEventListener('resize', positionOnFrame);
  window.visualViewport?.addEventListener('resize', positionOnFrame);
  window.visualViewport?.addEventListener('scroll', positionOnFrame);

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.NodeActions = { markup, bind, closeWithin(root) {
    if (active && root.contains(active.trigger)) close();
  } };
})();
