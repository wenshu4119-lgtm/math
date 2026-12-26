/* public/js/wyj-motion.js */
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

;
/* public/shared/research-updates.js */
(() => {
  'use strict';

  const entries = [
    ['14,969 道同源母题', '从考点目录定位题目，按学段、学科和章节查看。'],
    ['2,665+ 幅 SVG 过程图', '把辅助线、条件关系和关键推导画进题目解析。'],
    ['2,020 张秒懂知识卡', '覆盖 416 / 416 个教材章节，卡片标出教材版本和页码。'],
    ['免登录拍卷四色诊断', '三个招生站支持上传试卷照片，查看薄弱考点、四色过关表和试用提高讲义。']
  ];

  function badge(value) {
    const text = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (!text) return null;
    const element = document.createElement('span');
    element.className = 'textbook-source-badge';
    element.textContent = text;
    return element;
  }

  function appendSources(host, values) {
    const references = [...new Set((Array.isArray(values) ? values : [values]).filter(Boolean))];
    for (const value of references) {
      const label = badge(value);
      if (label) host.append(label);
    }
  }

  for (const host of document.querySelectorAll('[data-research-updates]')) {
    const list = document.createElement('ul');
    for (const [title, summary] of entries) {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = title;
      const detail = document.createElement('p');
      detail.textContent = summary;
      item.append(name, detail);
      list.append(item);
    }
    host.append(list);
  }

  window.MingshiTextbookSource = { append: appendSources };
})();

;
/* public/js/drill-shortcuts.js */
(() => {
  'use strict';

  const bindings = new WeakMap();
  const editable = 'input:not([type="radio"]):not([type="checkbox"]):not([type="button"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';
  const hint = `<p class="drill-key-hint" aria-hidden="true"><kbd>1–4 / A–D</kbd> 选答案 · <kbd>Enter</kbd> 提交 · <kbd>Space</kbd> 展开解析 · <kbd>→</kbd> 下一题</p>`;

  function mount(root, controls) {
    const host = root.closest('dialog') || root;
    const previous = bindings.get(host);
    bindings.set(host, { root, controls, index: previous?.index ?? 0 });
  }

  function activeBinding(target) {
    if (!target?.closest) return;
    const dialog = target.closest('dialog');
    if (dialog) return bindings.get(dialog);
    for (let element = target; element; element = element.parentElement) {
      if (bindings.has(element)) return bindings.get(element);
    }
  }

  function getCards(binding) {
    return [...binding.root.querySelectorAll(binding.controls.cards)];
  }

  function setActive(binding, card, cards) {
    binding.index = cards.indexOf(card);
    for (const item of cards) item.toggleAttribute('data-drill-current', item === card);
  }

  function jump(card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  document.addEventListener('focusin', event => {
    const binding = activeBinding(event.target);
    if (!binding) return;
    const cards = getCards(binding);
    const card = event.target.closest(binding.controls.cards);
    if (cards.includes(card)) setActive(binding, card, cards);
  });

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
      || event.target.closest?.(editable) || document.fullscreenElement) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('a, summary, button')?.matches(':focus-visible')
      && !event.target.closest('[data-drill-option], [data-drill-default]')) return;
    const binding = activeBinding(event.target);
    if (!binding) return;
    const cards = getCards(binding);
    const card = cards[binding.index] || cards[0];
    if (!card) return;
    const controls = binding.controls;
    const key = event.key.toUpperCase();
    const answer = /^[1-4]$/.test(key) ? 'ABCD'[Number(key) - 1] : /^[A-D]$/.test(key) ? key : '';
    const option = answer ? card.querySelector(`[data-drill-option="${answer}"]`) : null;
    if (option?.matches(':enabled')) {
      event.preventDefault();
      option.click();
      if (!card.isConnected) getCards(binding)[binding.index]?.focus({ preventScroll: true });
    } else if (event.key === 'Enter' && controls.submit?.(card)) {
      event.preventDefault();
    } else if ((event.key === ' ' || event.code === 'Space') && controls.explain?.(card)) {
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      const next = cards[cards.indexOf(card) + 1];
      if (next) {
        event.preventDefault();
        setActive(binding, next, cards);
        jump(next);
      } else if (controls.next?.(card)) event.preventDefault();
    }
  });

  window.MingshiDrillShortcuts = { mount, hint };
})();

;
/* public/shared/conversion-modals.js */
(() => {
  'use strict';

  const registrationUrl = 'https://mrxu.uk/?mode=register';
  const phone = '18986280310';
  const address = '百步亭现代城一区商铺';
  let dialog;
  let previousFocus;
  let paidFeatureCheck;
  let upgradeAction;
  let memberAccountCheck;
  let registrationHref;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(label, className, action) {
    const control = element('button', className, label);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  function link(label, href, className) {
    const control = element('a', className, label);
    control.href = href;
    return control;
  }

  function restoreFocus() {
    previousFocus?.focus({ preventScroll: true });
    previousFocus = null;
  }

  function closeModal() {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    restoreFocus();
  }

  function handleKeys(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = dialog.querySelectorAll('a[href], button:not([disabled])');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function mountModal() {
    const style = element('style');
    style.textContent = `
      dialog.mrxu-conversion {
        position: fixed; inset: 0; z-index: 2147483647; box-sizing: border-box;
        width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; border: 0;
        padding: 20px; padding: max(20px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom));
        background: rgba(15, 23, 42, .52); color: #0f172a;
        -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px);
        font: 16px/1.55 system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
      }
      dialog.mrxu-conversion:not([open]) { display: none; }
      dialog.mrxu-conversion[open] { display: grid; place-items: center; }
      dialog.mrxu-conversion::backdrop { background: transparent; }
      .mrxu-conversion .mrxu-conversion__panel {
        position: relative; box-sizing: border-box; width: min(100%, 420px); max-height: 100%; overflow: auto;
        overscroll-behavior: contain; padding: 24px; border: 1px solid #e2e8f0; border-radius: 22px;
        background: #fff; box-shadow: 0 24px 70px rgba(15, 23, 42, .2);
      }
      html:has(dialog.mrxu-conversion[open]) { overflow: hidden; scrollbar-gutter: stable; }
      .mrxu-conversion[open] .mrxu-conversion__panel { animation: mrxu-conversion-in 220ms cubic-bezier(.22,1,.36,1) both; }
      @keyframes mrxu-conversion-in {
        from { transform: translateY(15px) scale(.97); opacity: 0; }
        to { transform: translateY(0) scale(1); opacity: 1; }
      }
      .mrxu-conversion .mrxu-conversion__title { margin: 0 40px 10px 0; font: inherit; font-size: 23px; font-weight: 750; }
      .mrxu-conversion .mrxu-conversion__description { margin: 0 0 18px; color: #475569; }
      .mrxu-conversion .mrxu-conversion__close {
        position: absolute; top: 15px; right: 15px; width: 44px; height: 44px; padding: 0;
        border: 0; border-radius: 50%; background: #f1f5f9; color: #334155; font: 24px/1 system-ui; cursor: pointer;
      }
      .mrxu-conversion .mrxu-conversion__qr {
        display: grid; justify-items: center; gap: 8px; margin: 0 0 14px; text-align: center;
      }
      .mrxu-conversion .mrxu-conversion__qr img {
        display: block; box-sizing: content-box; width: min(100%, 192px); height: auto; min-height: 120px;
        border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; object-fit: contain;
      }
      .mrxu-conversion .mrxu-conversion__qr figcaption { color: #475569; font-size: 14px; }
      .mrxu-conversion .mrxu-conversion__contact { display: grid; gap: 8px; margin: 0; }
      .mrxu-conversion .mrxu-conversion__row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px;
        padding: 9px 12px; border: 1px solid #e2e8f0; border-radius: 12px; background: #f8fafc;
      }
      .mrxu-conversion .mrxu-conversion__row dl { margin: 0; }
      .mrxu-conversion .mrxu-conversion__row dt { color: #475569; font-size: 13px; }
      .mrxu-conversion .mrxu-conversion__row dd { margin: 1px 0 0; font-weight: 650; }
      .mrxu-conversion .mrxu-conversion__actions { display: flex; flex-wrap: wrap; gap: 8px; }
      .mrxu-conversion .mrxu-conversion__button {
        display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
        min-height: 44px; padding: 7px 12px; border: 1px solid #cbd5e1; border-radius: 10px;
        background: white; color: #1e3a5f; text-decoration: none; font: inherit; font-size: 14px;
        font-weight: 650; cursor: pointer;
      }
      .mrxu-conversion .mrxu-conversion__button--primary { border-color: #1d4ed8; background: #1d4ed8; color: #fff; }
      .mrxu-conversion .mrxu-conversion__status { min-height: 1.55em; margin: 8px 0 0; color: #334155; font-size: 13px; }
      .mrxu-conversion :focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
      @media (prefers-reduced-motion: reduce) {
        .mrxu-conversion[open] .mrxu-conversion__panel { animation: none; }
      }
    `;
    document.head.append(style);

    dialog = element('dialog', 'mrxu-conversion');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'mrxu-conversion-title');
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeModal();
    });
    dialog.addEventListener('keydown', handleKeys);
    dialog.addEventListener('close', () => {
      if (!dialog.open) restoreFocus();
    });
    document.body.append(dialog);
  }

  function showModal(title, content) {
    if (!dialog) mountModal();
    const panel = element('section', 'mrxu-conversion__panel');
    const heading = element('h2', 'mrxu-conversion__title', title);
    heading.id = 'mrxu-conversion-title';
    const dismiss = button('×', 'mrxu-conversion__close', closeModal);
    dismiss.setAttribute('aria-label', '关闭弹窗');
    panel.append(heading, dismiss, ...content);
    dialog.replaceChildren(panel);
    if (!dialog.open && !dialog.hasAttribute('open')) {
      previousFocus = document.activeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    dismiss.focus();
  }

  async function copyValue(value, label, status) {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = `已复制${label}`;
      return;
    } catch {
      // Keep the fallback field inside the modal so it can receive focus.
    }
    const active = document.activeElement;
    const field = element('textarea');
    field.value = value;
    field.readOnly = true;
    field.style.cssText = 'position:absolute;opacity:0;pointer-events:none;';
    status.after(field);
    let copied = false;
    try {
      field.select();
      field.setSelectionRange(0, value.length);
      copied = document.execCommand('copy');
    } catch {
      // The visible contact value remains available for manual selection.
    } finally {
      field.remove();
      if (active?.isConnected) active.focus();
    }
    status.textContent = copied ? `已复制${label}` : `请长按${label}手动复制`;
  }

  function contactRow(label, value, status, actions = []) {
    const row = element('div', 'mrxu-conversion__row');
    const details = element('dl');
    const controls = element('div', 'mrxu-conversion__actions');
    const copy = button('复制', 'mrxu-conversion__button', () => copyValue(value, label, status));
    copy.setAttribute('aria-label', `复制${label}`);
    details.append(element('dt', '', label), element('dd', '', value));
    controls.append(...actions, copy);
    row.append(details, controls);
    return row;
  }

  function openOfflineEnrollmentModal() {
    const qr = element('figure', 'mrxu-conversion__qr');
    const image = element('img');
    image.src = '/public/shared/assets/wechat-contact-qr.png';
    image.alt = '个人微信联系二维码';
    image.addEventListener('error', () => {
      qr.replaceChildren(element('figcaption', '', '可在微信中搜索手机号 18986280310 添加咨询。'));
    });
    qr.append(image, element('figcaption', '', '手机长按识别添加微信咨询'));
    const details = element('div', 'mrxu-conversion__contact');
    const status = element('p', 'mrxu-conversion__status');
    status.setAttribute('role', 'status');
    details.append(
      contactRow('联系电话', phone, status, [
        link('一键拨号', `tel:${phone}`, 'mrxu-conversion__button mrxu-conversion__button--primary')
      ]),
      contactRow('线下地址', address, status)
    );
    showModal('联系线下报名', [qr, details, status]);
  }

  function guardPaidFeature(featureName) {
    const feature = typeof featureName === 'string' && featureName.trim() ? featureName.trim() : '完整题库功能';
    try {
      if (paidFeatureCheck?.(feature) === true) return true;
    } catch {
      // Access remains locked until the site's check confirms entitlement.
    }
    if (upgradeAction) {
      upgradeAction(feature);
      return false;
    }
    const member = memberAccountCheck?.() === true;
    const destination = new URL(member ? 'https://mrxu.uk/?module=member' : registrationHref?.() || registrationUrl);
    const description = element('p', 'mrxu-conversion__description', member
      ? `「${feature}」需要会员学习权益。升级后即可使用完整题库与学习工具。`
      : `「${feature}」需要会员学习权益。前往主站注册后可查看套餐。`);
    const controls = element('div', 'mrxu-conversion__actions');
    controls.append(
      link(member ? '查看会员权益' : '前往主站注册', destination.href, 'mrxu-conversion__button mrxu-conversion__button--primary'),
      button('继续浏览', 'mrxu-conversion__button', closeModal)
    );
    showModal('解锁完整学习权益', [description, controls]);
    return false;
  }

  function handleTrigger(event) {
    const trigger = event.target.closest?.('[data-offline-enrollment], [data-paid-feature]');
    if (!trigger || trigger.matches(':disabled, [aria-disabled="true"]')) return;
    const offline = trigger.hasAttribute('data-offline-enrollment');
    if (!offline && guardPaidFeature(trigger.dataset.paidFeature)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (offline) openOfflineEnrollmentModal();
  }

  document.addEventListener('click', handleTrigger, true);
  document.addEventListener('auxclick', handleTrigger, true);
  window.openOfflineEnrollmentModal = openOfflineEnrollmentModal;
  window.guardPaidFeature = guardPaidFeature;
  window.EnrollmentConversion = {
    // The main site can supply a synchronous check of server-verified entitlement.
    setPaidFeatureCheck(check) {
      paidFeatureCheck = typeof check === 'function' ? check : undefined;
    },
    setUpgradeAction(action) {
      upgradeAction = typeof action === 'function' ? action : undefined;
    },
    setMemberAccountCheck(check) {
      memberAccountCheck = typeof check === 'function' ? check : undefined;
    },
    setRegistrationUrl(href) {
      registrationHref = typeof href === 'function' ? href : undefined;
    }
  };
})();

;
/* public/shared/command-palette.js */
(() => {
  'use strict';

  const GROUPS = [['nodes', '考点目录节点'], ['cards', '秒懂知识卡'], ['questions', '同源母题']];
  const BANDS = { junior: '初中', senior: '高中', art: '艺考文化课' };
  const SUBJECTS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const IDENTIFIER = /^[A-Za-z0-9_:-]{1,128}$/u;
  const TOAST = '直达链接已复制，可直接粘贴发送至微信';
  const icon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.25"/><path d="m15 15 4.5 4.5" stroke-linecap="round"/></svg>';
  let palette;
  let drawer;
  let urlOwner;
  let toastTimer;

  function bandKey(value) {
    const band = value === 'art_culture' ? 'art' : value;
    return Object.hasOwn(BANDS, band) ? band : '';
  }

  function id(value) { return IDENTIFIER.test(value || '') ? value : ''; }

  function readState(href = location.href) {
    const { searchParams: params } = new URL(href, location.origin);
    const textbook = Object.fromEntries(['bookId', 'chapterId', 'sectionId']
      .map(key => [key, id(params.get(key))]).filter(([, value]) => value));
    return { band: bandKey(params.get('band') || params.get('stage')), sub: params.get('sub') || params.get('subject') || '',
      node: id(params.get('node') || params.get('nodeId')), card: id(params.get('card')), qid: id(params.get('qid') || params.get('qId')), ...textbook };
  }

  function urlWith(patch, href = location.href) {
    const url = new URL(href, location.origin);
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'band') url.searchParams.delete('stage');
      if (key === 'sub') url.searchParams.delete('subject');
      if (key === 'node') url.searchParams.delete('nodeId');
      if (key === 'qid') url.searchParams.delete('qId');
      if (value) url.searchParams.set(key, key === 'band' ? bandKey(value) : value);
      else url.searchParams.delete(key);
    }
    return url;
  }

  function writeState(patch) {
    const next = urlWith(patch);
    if (next.href !== location.href) history.replaceState(history.state, '', next.href);
  }

  function targetState(target) {
    return { band: target.band || target.stage, sub: target.subject, node: target.node || '',
      card: target.type === 'card' ? target.id : '', qid: target.type === 'question' ? target.id : '' };
  }

  function currentTarget() {
    const { band, sub: subject, node, card, qid } = readState();
    return card ? { type: 'card', id: card, band, subject, node }
      : qid ? { type: 'question', id: qid, band, subject, node } : null;
  }

  function element(tag, className, value) {
    const out = document.createElement(tag);
    if (className) out.className = className;
    if (value != null) out.textContent = value;
    return out;
  }

  function button(label, handler, className = 'command-action') {
    const out = element('button', className, label);
    out.type = 'button';
    out.addEventListener('click', handler);
    return out;
  }

  function toast(message) {
    const active = [...document.querySelectorAll('dialog[open]')].at(-1);
    if (!active && window.MingshiV2App?.toast) return window.MingshiV2App.toast(message);
    let output = document.getElementById('commandToast');
    if (!output) {
      output = element('div', 'command-toast');
      output.id = 'commandToast';
      output.setAttribute('role', 'status');
      document.body.append(output);
    }
    (active || document.body).append(output);
    output.hidden = false;
    output.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { output.hidden = true; }, 3600);
  }

  async function copyLink(href = location.href) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(String(href));
    } catch {
      const focus = document.activeElement;
      const input = element('textarea', 'command-clipboard');
      input.value = href;
      input.readOnly = true;
      ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(input);
      input.select();
      let copied;
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      input.remove();
      focus?.focus({ preventScroll: true });
      if (!copied) {
        window.prompt('复制下方直达链接', href);
        return false;
      }
    }
    toast(TOAST);
    return true;
  }

  function copyButton(getUrl = () => location.href) {
    return button('复制直达链接', () => void copyLink(getUrl()));
  }

  function bindDetail(dialog, target, container, { sync = true } = {}) {
    const path = location.pathname;
    if (sync) {
      writeState(targetState(target));
      if (urlOwner !== dialog) {
        urlOwner = dialog;
        dialog.addEventListener('close', () => {
          if (urlOwner !== dialog) return;
          urlOwner = null;
          if (location.pathname === path) writeState({ card: '', qid: '' });
        }, { once: true });
      }
    }
    if (target.type !== 'node' && container && !container.querySelector('[data-command-copy]')) {
      const copy = copyButton(() => {
        const track = document.documentElement.dataset.enrollmentTrack;
        const destination = target.type === 'card' ? '/knowledge' : '/qbank';
        if (sync && (track || path === destination)) return location.href;
        const origin = track ? 'https://mrxu.uk' : location.origin;
        return urlWith(targetState(target), new URL(destination, origin)).href;
      });
      copy.dataset.commandCopy = '';
      container.append(copy);
    }
  }

  async function publicRequest(path, params, signal) {
    const response = await fetch(`/api/public/search/${path}?${new URLSearchParams(params)}`, { signal, credentials: 'omit' });
    if (!response.ok) throw Object.assign(new Error(response.status === 404 ? '当前范围暂无可浏览的内容。' : '搜索暂不可用，请稍后重试。'), { status: response.status });
    return response.json();
  }

  function accessPage(feature) {
    if (window.guardPaidFeature) return window.guardPaidFeature(feature);
    const path = new URL('https://mrxu.uk/');
    path.searchParams.set('mode', 'register');
    path.searchParams.set('module', 'member');
    location.assign(path.href);
  }

  function appendMeta(host, row) {
    const parts = [BANDS[row.band], SUBJECTS[row.subject], row.difficultyStars && '★'.repeat(row.difficultyStars)];
    host.append(element('p', 'command-meta', parts.filter(Boolean).join(' · ')));
  }

  function hasQuestionAccess() {
    const session = window.MingshiV2App?.getSession?.();
    return Boolean(session && window.MingshiV2Api?.hasPremiumAccess?.(session) && ['student', 'admin'].includes(session.role));
  }

  async function authorizedQuestion(row) {
    const stage = bandKey(row.band) === 'art' ? 'art_culture' : row.stage || row.band;
    const params = new URLSearchParams({ qId: row.id, analysis: '1' });
    if (stage) params.set('stage', stage);
    if (row.subject) params.set('subjectKey', row.subject);
    const role=window.MingshiV2App?.getSession?.()?.role;
    const base=role==='teacher'?'/api/teacher/prep/question':'/api/qbank/question';
    const result = await window.MingshiV2Api.requestJson(`${base}?${params}`, { upgradeOnLocked: false });
    return !result.question || result.previewOnly ? null : { ...result.question, trial: result.trial };
  }

  function renderDetail(host, row, dialog) {
    const app = window.MingshiV2App;
    const qp = window.MingshiV2Modules?.ModuleQbank;
    host.replaceChildren();
    appendMeta(host, row);
    if (row.type === 'node') {
      host.append(element('p', '', row.path.join(' / ')),
        element('p', '', `${row.questionCount.toLocaleString('zh-CN')} 道关联母题 · ${row.cardCount.toLocaleString('zh-CN')} 张知识卡`));
      const links = element('div', 'command-actions');
      for (const [title, path] of [['查看知识卡', '/knowledge'], ['浏览关联题目', '/qbank']]) {
        const link = element('a', 'command-action', title);
        const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
        link.href = urlWith(targetState(row), new URL(path, origin)).href;
        links.append(link);
      }
      host.append(links);
      return;
    }
    if (row.type === 'card') {
      if (row.textbookRef) {
        if (window.MingshiTextbookSource) window.MingshiTextbookSource.append(host, row.textbookRef);
        else host.append(element('span', 'command-source', row.textbookRef));
      }
      host.append(element('p', 'command-prose', row.summary));
      const link = element('a', 'command-action', '进入知识库查看');
      const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
      link.href = urlWith(targetState(row), new URL('/knowledge', origin)).href;
      host.append(link);
      const kb = window.MingshiV2Modules?.ModuleKnowledge;
      if (kb?.renderSharedCard && window.MingshiV2Api.hasPremiumAccess() && ['student', 'teacher', 'admin'].includes(app?.getSession?.()?.role)) {
        const enrichment = element('div');
        host.insertBefore(enrichment, link);
        const params = new URLSearchParams({ kbId: row.id });
        if (row.band === 'art') params.set('trialStage', 'art');
        void window.MingshiV2Api.requestJson(`/api/v1/knowledge/detail?${params}`, { upgradeOnLocked: false }).then(data => {
          if (dialog.open && data.deepAccess && !data.trial) kb.renderSharedCard(enrichment, data.card);
        }).catch(() => {});
      }
    } else {
      host.append(element('p', 'command-prose', row.stem));
      if (row.options?.length) {
        const choices = element('ul', 'command-choices');
        choices.append(...row.options.map(choice => element('li', '', choice)));
        host.append(choices);
      }
      const actions = element('div', 'command-actions');
      const potentiallyPremium = hasQuestionAccess();
      const analysis = element('div');
      actions.append(button('查看 4+2 解析', async event => {
        if (!qp?.renderSharedAnalysis) {
          const origin = document.documentElement.dataset.enrollmentTrack ? 'https://mrxu.uk' : location.origin;
          location.assign(urlWith(targetState(row), new URL('/qbank', origin)).href);
          return;
        }
        const trigger = event.currentTarget;
        if (analysis.childElementCount) { analysis.hidden = !analysis.hidden; return; }
        trigger.disabled = true;
        analysis.textContent = '正在读取解析…';
        try {
          const detail = row.authorized || await authorizedQuestion(row);
          if (!detail) throw new Error('解析暂时无法读取。');
          if(dialog.open&&window.ClassroomKit&&window.MingshiV2App?.getSession?.()?.role==='teacher'){
            const lesson=document.createElement('div');
            host.append(lesson);
            window.ClassroomKit.mount(lesson,row.title||'课堂讲义',[{...detail,id:row.id,role:detail.isVariant?'variant':'mother'}]);
          }
          if (dialog.open) qp.renderSharedAnalysis(analysis, detail);
        } catch (error) {
          if (!dialog.open) return;
          window.MrxuTrialAccess?.openForError(error, { trackBand: row.band });
          analysis.textContent = error.message || '解析暂时无法读取。';
        } finally { trigger.disabled = false; }
      }));
      const download = button('下载练习卷', () => {
        if (!potentiallyPremium) return accessPage('下载练习卷');
        location.assign(urlWith(targetState(row), new URL('/qbank', location.origin)).href);
      });
      actions.append(download);
      host.append(actions, analysis);
    }
    const feedback = element('div', 'command-feedback');
    host.append(feedback);
    window.ContentFeedback?.mount(feedback,{...row,inlineNote:row.type==='question'&&!!window.ContentFeedback?.questionShortcut});
    app?.renderMath?.(host);
  }

  async function openDetail(target, { native = true, sync = true } = {}) {
    if (!target || !id(target.id) || !['node', 'card', 'question'].includes(target.type)) return false;
    const enrollment = document.documentElement.dataset.enrollmentTrack;
    const module = window.MingshiV2Modules;
    if (native && !enrollment) {
      if (location.pathname === '/knowledge' && target.type === 'card' && module?.ModuleKnowledge?.openLinkedDetail?.(target)) return true;
      if (location.pathname === '/qbank' && target.type === 'question' && module?.ModuleQbank?.openLinkedDetail?.(target)) return true;
    }
    drawer?.close();
    const opener = document.activeElement;
    const dialog = drawer = element('dialog', 'command-detail');
    const header = element('header', 'command-detail-head');
    const heading = element('h2', '', target.title || { node: '考点详情', card: '知识卡详情', question: '题目详情' }[target.type]);
    const close = button('关闭', () => { if (!window.WYJMotion) dialog.close(); });
    close.setAttribute('data-wyj-drawer-close', '');
    const actions = element('div', 'command-actions');
    actions.append(close);
    header.append(heading, actions);
    const host = element('div', 'command-detail-body');
    const waiting = element('p', '', '正在读取详情…');
    waiting.setAttribute('role', 'status');
    host.append(waiting);
    dialog.append(header, host);
    dialog.setAttribute('aria-label', heading.textContent);
    document.body.append(dialog);
    const controller = new AbortController();
    dialog.addEventListener('close', () => {
      controller.abort();
      if (drawer === dialog) drawer = null;
      dialog.remove();
    }, { once: true });
    if (target.band && (target.subject || target.type === 'node') && (!enrollment || enrollment === bandKey(target.band))) {
      bindDetail(dialog, target, null, { sync });
    }
    if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
    else dialog.showModal();
    try {
      let detail;
      try {
        ({ detail } = await publicRequest('detail', { type: target.type, id: target.id, band: bandKey(target.band) }, controller.signal));
      } catch (error) {
        if (error.status !== 404 || target.type !== 'question' || !hasQuestionAccess() || !dialog.open) throw error;
        const question = await authorizedQuestion(target);
        if (!question) throw error;
        const stage = question.sourceStage || question.stage;
        detail = { ...target, stage, band: bandKey(target.band || question.stage), subject: question.subjectKey || target.subject,
          node: question.manualNodeId || target.node, title: question.manualNodeTitle || question.nodeTitle || question.qId,
          stem: question.stem || question.stemText, options: (question.options || []).map(option => option?.text || option?.label || option), authorized: question };
      }
      if (!dialog.open) return false;
      heading.textContent = detail.title;
      dialog.setAttribute('aria-label', detail.title);
      const sameTrack = !enrollment || enrollment === detail.band || enrollment === 'art' && detail.band === 'senior';
      if (sameTrack && sync) document.dispatchEvent(new CustomEvent('command:target', { detail }));
      bindDetail(dialog, detail, actions, { sync: sync && sameTrack });
      renderDetail(host, detail, dialog);
    } catch (error) {
      if (error.name !== 'AbortError') waiting.textContent = error.message;
    }
    return true;
  }

  function rowCaption(row) {
    return row.type === 'node' ? row.path.slice(0, -1).join(' / ')
      : row.type === 'card' ? [row.textbookRef, row.summary].filter(Boolean).join(' · ')
        : [row.id, row.difficultyStars && '★'.repeat(row.difficultyStars), row.stem].filter(Boolean).join(' · ');
  }

  function makePalette() {
    const dialog = element('dialog', 'command-palette');
    dialog.innerHTML = `<label class="command-query">${icon}<input type="search" placeholder="搜索考点 / 知识卡 / 母题…" aria-label="全站搜索" role="combobox" aria-autocomplete="list" aria-controls="commandOptions" aria-expanded="true" autocomplete="off" maxlength="80"><kbd>Esc</kbd></label>
      <p class="command-status" role="status"></p><div class="command-options" id="commandOptions" role="listbox" aria-label="搜索结果"></div>`;
    dialog.setAttribute('aria-label', '全站搜索');
    document.body.append(dialog);
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('.command-status');
    const output = dialog.querySelector('.command-options');
    let items = [];
    let selected = 0;
    let timer;
    let controller;
    let opener;

    function highlight(index) {
      if (!items.length) { input.removeAttribute('aria-activedescendant'); return; }
      selected = (index + items.length) % items.length;
      items.forEach((item, pos) => item.setAttribute('aria-selected', String(pos === selected)));
      const item = items[selected];
      if (item) {
        input.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }

    function render(groups = {}) {
      output.replaceChildren();
      items = [];
      for (const [key, label] of GROUPS) {
        const rows = groups[key] || [];
        if (!rows.length) continue;
        const group = element('div', 'command-group');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', label);
        group.append(element('h3', '', label));
        for (const row of rows) {
          const item = button('', () => {
            dialog.close();
            void openDetail(row);
          }, 'command-result');
          item.id = `commandResult${items.length}`;
          item.setAttribute('role', 'option');
          item.tabIndex = -1;
          item.append(element('strong', '', row.title), element('small', '', rowCaption(row)));
          item.addEventListener('pointermove', () => {
            const index = items.indexOf(item);
            if (selected !== index) highlight(index);
          });
          items.push(item);
          group.append(item);
        }
        output.append(group);
      }
      highlight(0);
    }

    function queueSearch(event) {
      if (event?.isComposing) return;
      controller?.abort();
      clearTimeout(timer);
      const q = input.value.trim();
      render();
      status.textContent = q ? '正在搜索…' : '输入关键词或题号。';
      if (!q) return;
      timer = setTimeout(async () => {
        const current = controller = new AbortController();
        try {
          const band = document.documentElement.dataset.enrollmentTrack || '';
          const { groups } = await publicRequest('global', { q, ...(band ? { band } : {}) }, current.signal);
          if (!dialog.open || current.signal.aborted) return;
          render(groups);
          status.textContent = items.length ? '' : '未找到匹配的内容。';
        } catch (error) {
          if (error.name !== 'AbortError') status.textContent = error.message;
        }
      }, 100);
    }

    input.addEventListener('input', queueSearch);
    input.addEventListener('compositionend', queueSearch);
    dialog.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (!items.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        highlight(selected + (event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Enter' && event.target === input) {
        event.preventDefault();
        items[selected]?.click();
      }
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      controller?.abort();
      clearTimeout(timer);
      if (!drawer?.open && opener?.isConnected) opener.focus({ preventScroll: true });
    });
    return { open() {
      if (dialog.open) return;
      opener = document.activeElement;
      dialog.showModal();
      input.focus();
      input.select();
      queueSearch();
    }, toggle() { if (dialog.open) dialog.close(); else this.open(); } };
  }

  function openPalette() { (palette ||= makePalette()).open(); }

  function mount(container) {
    if (!container || container.querySelector('.command-trigger')) return;
    const trigger = button('', openPalette, 'command-trigger');
    const shortcut = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘ K' : 'Ctrl K';
    trigger.innerHTML = `${icon}<span>搜索考点 / 知识卡 / 母题…</span><kbd>${shortcut}</kbd>`;
    trigger.setAttribute('aria-label', '搜索考点 / 知识卡 / 母题… '+shortcut);
    trigger.setAttribute('aria-haspopup', 'dialog');
    container.append(trigger);
  }

  document.addEventListener('keydown', event => {
    if (event.isComposing || event.repeat || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    (palette ||= makePalette()).toggle();
  }, { capture: true });

  window.CommandPalette = { mount, readState, writeState, urlWith, currentTarget, bindDetail, openDetail, copyButton, copyLink, toast };
})();

;
/* public/shared/enrollment-attribution.js */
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

;
/* frontend/components/top-nav.js */
(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const steps = [
    { key: 'planner', num: '①', title: '起点测算与排课' },
    { key: 'lights', num: '②', title: '摸底定级与灯盘' },
    { key: 'daily', num: '③', title: '今日任务与讲义' },
    { key: 'exam', num: '④', title: '错题模考与家长战报' }
  ];
  const stepForModule = { 'quick-test': 'lights', qbank: 'daily', 'battle-report': 'exam', acceptance: 'exam' };
  const extraTitles = { dashboard: '学生工作台', qbank: '题库', knowledge: '知识库', deeptutor: '答疑', admin: '教务控制台', teacher: '授课老师工作台', parent: '家长监督端', member: '会员权益', 'quick-test': '规划定级测验' };
  const roleNames = { admin: '教务管理员', teacher: '授课老师', student: '学员', parent: '家长' };
  const workspaceNames = { student: '学生学习台', teacher: '教师教学台', admin: '教务控制台', parent: '家长监督端' };
  const mainPortal = ['mrxu.uk', 'www.mrxu.uk'].includes(window.location?.hostname);
  const sidebarIcons = {
    cockpit: '<path d="M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M6 12h1m5-6v1m5 5h1"/>',
    contents: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    library: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M8 7h8M8 11h8"/>',
    home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
    direct: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8z"/>',
    qbank: '<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5"/>',
    knowledge: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
    deeptutor: '<path d="M20 11a7 7 0 0 1-7 7H9l-5 3v-5a7 7 0 0 1 5-12h4a7 7 0 0 1 7 7Z"/><path d="M8 11h8m-8 3h5"/>'
  };
  const rolePaths = { student: '/student', teacher: '/teacher', parent: '/parent', admin: '/admin' };
  const icon = name => window.MrxuIcons?.icon(name, 18) || '';

  let sidebarChoice;
  let sidebarMedia;
  document.addEventListener?.('pointerdown', event => {
    const toggle = document.querySelector('#v2TopNavRoot [data-student-menu][aria-expanded="true"]');
    if (toggle && !toggle.parentNode.contains(event.target)) toggle.setAttribute('aria-expanded', 'false');
    for (const item of document.querySelectorAll('#v2TopNavRoot :is(.shell-account, .shell-scenes-menu)[open]')) {
      if (!item.contains(event.target)) item.open = false;
    }
  });

  function sidebarIcon(key) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${sidebarIcons[key]}</svg>`;
  }

  function activeStepFor(state) {
    if (state.activeModule === 'exam' && state.examSubTab === 'upload') return 'lights';
    return stepForModule[state.activeModule] || state.activeModule;
  }

  function pageTitle(state) {
    return extraTitles[state.activeModule] || steps.find(step => step.key === activeStepFor(state))?.title || '学习工作台';
  }

  function bindStepLinks(root, app) {
    root.querySelectorAll('[data-v2-nav]').forEach(link => link.addEventListener('click', () => app.navigateModule(link.dataset.v2Nav)));
  }

  function stepLinks(state) {
    const active = activeStepFor(state);
    return steps.map(({ key, num, title }) => `<button type="button" data-v2-nav="${key}" class="shell-nav-item${key === active ? ' is-current' : ''}"
      ${key === active ? 'aria-current="step"' : ''}><span class="shell-nav-number" aria-hidden="true">${num}</span><span>${title}</span></button>`).join('');
  }

  function teachingScenes(app, family) {
    return Object.keys(app.scenes).filter(category => {
      const group = app.getSceneConfig(category).family;
      return family ? group === family : ['weekend_burst', 'full_time'].includes(group);
    });
  }

  function sceneLink(app, category, { label = app.scenes[category], current, variant = 'tab', id } = {}) {
    const { path } = app.getSceneConfig(category);
    return `<a class="shell-scene-${variant}" href="${path}#/${category}" data-v2-scene="${category}"
      ${id ? `id="${id}"` : ''} ${category === current ? 'aria-current="page"' : ''}>${esc(label)}</a>`;
  }

  function bindSceneLinks(root, app) {
    root.querySelectorAll('[data-v2-scene]').forEach(link => link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      app.selectScene(link.dataset.v2Scene);
    }));
  }

  function renderLandingEntries(moduleRoot, state) {
    const app = window.MingshiV2App;
    const existing = document.getElementById('v2LandingTeachingEntries');
    if (state.activeModule !== 'home') {
      existing?.remove();
      return;
    }
    const account = app.getSession();
    // Login and protected-link fallbacks share the portal's routes. The Worker owns /.
    if (mainPortal) {
      if (existing) return;
      moduleRoot.innerHTML = `<section id="v2LandingTeachingEntries" class="shell-entry">
        <h1>考点逐项过关。</h1>
        <a class="wyj-home-button primary" href="/">返回首页</a>
        <a class="wyj-home-button" href="/#materials">学习资料直达</a>
      </section>`;
      return;
    }
    if (existing?.dataset.role === (account?.role || 'guest')) {
      window.WYJHome.refreshDirectory(existing);
      return;
    }
    const entries = document.createElement('section');
    entries.id = 'v2LandingTeachingEntries';
    entries.className = 'wyj-home';
    entries.dataset.role = account?.role || 'guest';
    entries.setAttribute('aria-labelledby', 'v2LandingTeachingTitle');
    const channels = [
      ['full-time', ['art_full', 'senior_full']],
      ['burst', ['junior_burst', 'senior_burst']],
      ['zhongkao', ['zhongkao_full']]
    ];
    const scenes = channels.map(([key, categories]) => `<div data-landing-channel="${key}">${categories.map(category =>
      sceneLink(app, category, { variant: 'card' })).join('')}</div>`).join('');
    window.WYJHome.mount(entries, account, scenes, app);
    moduleRoot.replaceChildren(entries);
    if (!account || account.role === 'admin') bindSceneLinks(entries, app);
    const anchor = window.location?.hash.slice(1);
    if (window.WYJHome.anchors.includes(anchor)) window.WYJHome.focusAnchor(anchor);
  }

  function renderPublicNav(root, state, account, app) {
    const module = state.activeModule;
    const active = (key, value = 'page') => module === key ? ` aria-current="${value}"` : '';
    const route = rolePaths[account?.role];
    root.innerHTML = `<header class="wyj-public-header">
      <a class="wyj-public-brand" id="v2BrandHome" href="/" aria-label="考点消灯首页">
        <span class="wyj-public-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>考点消灯</span>
      </a>
      <nav class="wyj-public-nav" id="wyjPublicNav" data-wyj-pill aria-label="产品导航">
        ${mainPortal ? `<a href="/">首页</a><a href="/knowledge"${active('knowledge')}>知识库</a>
        <a href="/qbank"${active('qbank')}>题库</a><a href="/brochure">艺考课程手册</a>` : `
        <a href="/#learning-logic" data-home-anchor="learning-logic"${active('home', 'location')} aria-label="核心学习逻辑"><span class="nav-expanded">核心</span>学习<span class="nav-expanded">逻辑</span></a>
        <a href="${module === 'qbank' ? '/qbank' : '/#catalog-preview'}" data-home-anchor="catalog-preview"${active('qbank')} aria-label="题库预览">题库<span class="nav-expanded">预览</span></a>
        <a href="/knowledge"${active('knowledge')} aria-label="知识库体系">知识库<span class="nav-expanded">体系</span></a>${!account || account.role === 'student' ? '<a href="/deeptutor">答疑</a>' : ''}<a href="/#enrollment" data-home-anchor="enrollment" aria-label="招生诊断端"><span class="nav-expanded">招生</span>诊断<span class="nav-expanded">端</span></a>
        `}
      </nav>
      <div class="wyj-public-actions">
        <span data-command-palette></span>
        ${mainPortal ? '<a href="/teacher" class="wyj-home-button">教师入口</a><a href="/parent" class="wyj-home-button">家长入口</a>' : `<a href="/#contact" class="wyj-home-button" data-offline-enrollment aria-label="联系线下报名">${icon('map-pin')}<span class="nav-expanded">联系线下报名</span></a>`}
        ${route ? `<a class="wyj-home-button primary" href="${route}">进入工作台</a>`
          : `<button type="button" class="wyj-home-button primary" id="openAuthModalBtn">${mainPortal ? '登录' : '注册 / 登录'}</button>`}
      </div>
    </header>`;
    window.CommandPalette?.mount(root.querySelector('[data-command-palette]'));
    root.querySelectorAll('[data-home-anchor]').forEach(link => link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.WYJHome.focusAnchor(link.dataset.homeAnchor)) event.preventDefault();
    }));
    root.querySelector('#openAuthModalBtn')?.addEventListener('click', app.openLogin);
  }

  function sceneSwitcher(state, app, isAdmin) {
    const current = ['admin', 'teacher', 'parent'].includes(state.activeModule) ? '' : state.sceneCategory;
    const categories = [...teachingScenes(app), ...(isAdmin ? ['online_member', 'qbank_practice'] : [])];
    return `<nav class="shell-global-scenes" aria-label="教学类别切换" ${isAdmin ? 'data-admin-scene-nav' : 'data-demo-scene-nav'}>
      ${categories.map(category => sceneLink(app, category, { current,
        ...(category === 'qbank_practice' ? { label: '题库', id: 'v2AdminQbankScene' } : {}) })).join('')}
    </nav>`;
  }

  function studentLinks(state) {
    const page=state.activeModule==='dashboard'?state.studentView||'today':state.activeModule;
    const current=page==='lights'?'today':['handouts','qbank','knowledge','deeptutor'].includes(page)?'resources':page;
    const links = [
      ['today','/student','今日学习'],
      ['resources','/student?view=resources','学习资料'],
      ['review','/student?view=review','错题复盘'],
      ['report','/student?view=report','学习报告']
    ];
    return `<div class="shell-student-links">
      <button type="button" data-student-menu aria-controls="studentSections" aria-expanded="false" aria-label="学习导航">导航</button>
      <nav id="studentSections" aria-label="学生学习台导航">${links.map(([key, href, label]) =>
        `<a href="${href}" data-student-view="${key}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <a href="/content-library" class="shell-library-link">资料目录</a>
    </div>`;
  }

  function accountMenu(account, studentHeader, workspace) {
    const isAdmin = account.role === 'admin';
    const isolated = ['teacher', 'parent'].includes(account.role);
    const role = { student: '学生', teacher: '教师', admin: '教务管理员', parent: '家长' }[account.role];
    const alias = account.displayName || account.studentAlias || account.loginName || role;
    const fullName = esc(role === alias ? role : `${role} · ${alias}`);
    return `<details class="shell-account">
      <summary class="shell-account-trigger" aria-label="当前视角与账号，${fullName}" title="${fullName}">
        ${alias === role ? '' : `<span class="shell-account-role">${role}</span>`}
        <span class="shell-account-name">${esc(alias)}</span>
        <span class="shell-disclosure" aria-hidden="true">▾</span>
      </summary>
      <div class="shell-account-options">
        ${workspace ? `<div class="shell-account-full">${fullName}</div>` : ''}
        ${studentHeader ? '<a href="/content-library">资料目录（全部资料 / 72篇古诗文）</a>' : ''}
        ${workspace && account.role !== 'parent' ? '<button type="button" data-compact-downloads>我的下载</button>' : ''}
        ${isAdmin ? '<button type="button" id="v2OpenAdminBtn">教务派单与后台总控</button><button type="button" data-account-password>修改管理员密码</button>' : ''}
        ${account.role === 'student' && !window.MingshiV2Api.getArtLearningScope?.(account)?.internal ? '<button type="button" data-v2-nav="member">会员权益</button>' : ''}
        ${isolated ? '' : '<button type="button" id="v2OpenThresholdBtn">工作台设置</button>'}
        ${studentHeader ? '<button type="button" data-v2-nav="deeptutor">答疑</button>' : ''}
        ${workspace ? '' : '<button type="button" id="v2SignOutBtn">退出登录</button>'}
      </div>
    </details>`;
  }

  function productLinks(state, account, demo, sidebar = false) {
    const role = demo || account?.role;
    const portal = ['teacher', 'parent'].includes(role);
    const homeLabel = portal ? extraTitles[role] : role === 'admin' ? extraTitles.admin : role === 'student' ? '今日任务' : '首页';
    const homeHref = demo ? `/admin#/demo/${role}` : portal || role === 'student' || role === 'admin' ? `/${role}` : '/';
    const direct = role === 'admin' && state.activeModule === 'admin' && window.location?.hash === '#direct-grant';
    const current = key => (key === 'direct' ? direct : state.activeModule === key && !(key === 'admin' && direct)) ? ' aria-current="page"' : '';
    const shortTitle = { qbank: '题库', knowledge: '知识库', deeptutor: '答疑' };
    const link = (key, url, title, activeKey = key) => `<a href="${url}" data-v2-product="${key}"${current(activeKey)}${sidebar ? ` title="${title}"` : ''}>${sidebar ? sidebarIcon(key) : ''}<span>${title}</span>${!sidebar ? `<span class="nav-short">${shortTitle[key] || title}</span>` : ''}</a>`;
    const contentLibraryLinks = account && ['admin', 'teacher', 'student'].includes(account.role) && !account.trial
      ? `<a href="/content-library" title="现有内容总览">${sidebar ? sidebarIcon('contents') : ''}<span>现有内容总览</span></a><a href="/content-library" title="资料目录">${sidebar ? sidebarIcon('library') : ''}<span>资料目录</span></a>`
      : '';
    return `<nav id="${sidebar ? 'v2RoleNavigation' : 'v2ProductNavigation'}" class="shell-product-nav" aria-label="${sidebar ? '工作台导航' : '产品导航'}">
      ${role === 'admin' ? link('direct', '/admin#direct-grant', '极速建档授权') : ''}
      ${link('home', homeHref, homeLabel, portal ? role : role === 'student' ? 'dashboard' : role === 'admin' ? 'admin' : 'home')}
      ${sidebar && role==='teacher' && !demo && !account.trial && document.querySelector('meta[name="teacher-cockpit"][data-cockpit-entry]') ? link('cockpit','/teacher/cockpit','督导指挥舱') : ''}
      ${contentLibraryLinks}
      ${role === 'teacher' ? '' : link('qbank', '/qbank', '题库')}
      ${link('knowledge', '/knowledge', '知识库')}
      ${!role || account?.role === 'student' ? link('deeptutor', '/deeptutor', extraTitles.deeptutor) : ''}
    </nav>`;
  }

  function renderTopNav(root, state) {
    const app = window.MingshiV2App;
    const account = app.getSession();
    const isAdmin = account?.role === 'admin';
    const category = state.sceneCategory || app.getSceneCategory();
    const demo = app.getDemoView?.() || '';
    const categoryLabel = ['admin','teacher','parent'].includes(state.activeModule) ? roleNames[state.activeModule] : app.scenes[category];
    const switchable = isAdmin || (!account && category !== 'guest_landing' && ['planner', 'lights', 'daily', 'exam'].includes(state.activeModule));
    const sidebar = document.getElementById('v2StudentProductNav');
    const publicNav = state.activeModule === 'home' || (!account && ['qbank', 'knowledge', 'quick-test'].includes(state.activeModule));
    const studentHeader = !publicNav && account?.role === 'student' && account.accountId && account.studentId && !account.trial && !account.anonymousCourse;
    const useSidebar = Boolean(!studentHeader && !publicNav && state.activeModule !== 'deeptutor' && sidebar && Object.hasOwn(roleNames, account?.role) && !account.trial);
    const workspace = Boolean(studentHeader || useSidebar);
    const signature = JSON.stringify([account?.accountId, account?.studentId, account?.role, account?.trial, account?.displayName, account?.studentAlias, account?.loginName,
      category, state.activeModule, state.studentView, demo, useSidebar, isAdmin && window.location?.hash === '#direct-grant']);
    if (root.dataset.signature === signature) return;
    root.dataset.signature = signature;
    sidebarMedia?.abort();
    if (sidebar) {
      sidebar.hidden = !useSidebar;
      sidebar.innerHTML = useSidebar ? `<button type="button" class="shell-sidebar-toggle" aria-controls="v2RoleNavigation" data-sidebar-toggle>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14"/></svg><span>收起导航</span>
      </button>${productLinks(state, account, demo, true)}` : '';
      const toggle = sidebar.querySelector('[data-sidebar-toggle]');
      if (toggle) {
        const narrow = window.matchMedia('(max-width: 950px)');
        const update = () => {
          const collapsed = sidebarChoice ?? narrow.matches;
          sidebar.dataset.collapsed = String(collapsed);
          const label = collapsed ? '展开导航' : '收起导航';
          toggle.setAttribute('aria-expanded', String(!collapsed));
          toggle.setAttribute('aria-label', label);
          toggle.title = label;
          toggle.querySelector('span').textContent = label;
        };
        update();
        toggle.addEventListener('click', () => {
          sidebarChoice = sidebar.dataset.collapsed !== 'true';
          update();
        });
        sidebarMedia = new AbortController();
        narrow.addEventListener('change', () => { if (toggle.isConnected) update(); }, { signal: sidebarMedia.signal });
      }
    }
    if (publicNav) return renderPublicNav(root, state, account, app);
    const workspaceName = workspaceNames[account?.role] || 'mrxu.uk';
    root.innerHTML = `<header class="shell-global-header${studentHeader ? ' shell-learning-header' : useSidebar ? '' : ' has-product-nav'}${switchable ? ' can-switch' : ''}" ${workspace ? 'data-workspace-nav' : ''}>
      <button type="button" class="shell-brand" id="v2BrandHome" aria-label="考点消灯 · ${workspace ? workspaceName : '首页'}">
        <span class="shell-brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="shell-brand-copy">
          <span class="shell-brand-name">考点消灯</span>
          <span class="shell-brand-domain">${workspaceName}</span>
        </span>
      </button>
      ${studentHeader ? studentLinks(state) : useSidebar ? '' : productLinks(state, account, demo)}
      ${account?.role === 'teacher' ? '<a href="/teacher" class="shell-teaching-home" data-v2-product="home">教学视图</a>' : ''}
      ${switchable ? `<details class="shell-scenes-menu"><summary>${isAdmin ? (demo ? '教学视图' : '教务视图') : '切换赛道'}</summary><div class="shell-view-panel">
        ${isAdmin ? `<nav class="shell-view-shortcuts" aria-label="切换工作视图">
          <button type="button" data-staff-view="admin"${!demo ? ' aria-pressed="true"' : ''}>教务视图</button>
          <button type="button" data-staff-view="teacher"${demo === 'teacher' ? ' aria-pressed="true"' : ''}>教学视图</button>
        </nav>` : ''}
        ${isAdmin ? `<label class="shell-demo-account">演示身份<select id="v2RoleDemoSelect" class="v2-select" aria-label="全流程演示视图切换">
          ${Object.entries(roleNames).map(([role, label]) => `<option value="${role}"${role === (demo || 'admin') ? ' selected' : ''}>${label}</option>`).join('')}
        </select></label>` : ''}
        ${sceneSwitcher(state, app, isAdmin)}</div></details>` : ''}
      <div class="shell-global-actions">
        <span data-command-palette></span>
        ${account && account.role !== 'parent' ? `<button type="button" id="globalDownloadsCenterBtn" class="shell-icon-btn shell-download-button" aria-label="我的下载（Word 档案）" title="我的下载（Word 档案）">
          ${icon('download')}<span>我的下载</span><span id="globalDownloadsCountBadge" class="downloads-count-badge hidden">0</span>
        </button>` : ''}
        ${account ? accountMenu(account, studentHeader, workspace) : `<button type="button" class="v2-btn v2-btn-primary shell-login" id="openAuthModalBtn">
          <span>登录</span><span class="shell-login-view">${category !== 'guest_landing' ? esc(categoryLabel) : '访客'}</span>
        </button>`}
        ${workspace ? '<button type="button" class="shell-student-logout" id="v2SignOutBtn">退出登录</button>' : ''}
      </div>
    </header>`;

    window.CommandPalette?.mount(root.querySelector('[data-command-palette]'));
    const toggle = root.querySelector('[data-student-menu]');
    if (toggle) {
      toggle.onclick = () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
      toggle.parentNode.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      });
      toggle.parentNode.addEventListener('focusout', event => {
        if (event.relatedTarget && !toggle.parentNode.contains(event.relatedTarget)) toggle.setAttribute('aria-expanded', 'false');
      });
    }
    const menu = root.querySelector('.shell-account');
    root.querySelector('[data-account-password]')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiV2Modules.ModuleAdminAccounts.openPassword();
    });
    for (const dropdown of root.querySelectorAll('.shell-account, .shell-scenes-menu')) {
      dropdown.addEventListener('keydown', event => {
        if (event.key === 'Escape' && dropdown.open) {
          event.preventDefault();
          dropdown.open = false;
          dropdown.querySelector('summary').focus();
        }
      });
      dropdown.addEventListener('focusout', event => {
        if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) dropdown.open = false;
      });
    }
    root.querySelectorAll('[data-student-view]').forEach(link => link.addEventListener('click', event => {
      if (!app.navigateStudentView || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      toggle?.setAttribute('aria-expanded', 'false');
      app.navigateStudentView(link.dataset.studentView);
    }));
    root.querySelector('#v2BrandHome')?.addEventListener('click', studentHeader
      ? () => app.navigateStudentView ? app.navigateStudentView('today') : window.location.assign('/student')
      : app.goHome);
    const products = { home: app.goHome, qbank: app.openQbank, knowledge: app.openKnowledge,
      deeptutor: () => window.MingshiV2Modules.ModuleDeepTutor.open() };
    for (const links of useSidebar ? [root, sidebar] : [root]) {
      links.querySelectorAll('[data-v2-product]').forEach(link => link.addEventListener('click', event => {
        if (!products[link.dataset.v2Product] || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        products[link.dataset.v2Product]();
      }));
    }
    root.querySelector('#openAuthModalBtn')?.addEventListener('click', app.openLogin);
    root.querySelector('#v2OpenAdminBtn')?.addEventListener('click', () => {
      menu.open = false;
      app.openAdmin();
    });
    root.querySelector('#v2OpenThresholdBtn')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiV2Components.StatusBar.openThresholdModal();
    });
    root.querySelector('#v2SignOutBtn')?.addEventListener('click', app.signOut);
    root.querySelector('[data-compact-downloads]')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiDownloads?.openModal();
    });
    root.querySelectorAll('[data-staff-view]').forEach(button => button.addEventListener('click', () => {
      button.closest('details').open = false;
      app.selectDemo(button.dataset.staffView);
    }));
    root.querySelector('#v2RoleDemoSelect')?.addEventListener('change', event => {
      const panel = event.currentTarget.closest('details');
      panel.open = false;
      panel.querySelector('summary').focus();
      app.selectDemo(event.currentTarget.value);
    });
    root.querySelector('#globalDownloadsCenterBtn')?.addEventListener('click', () => {
      if (account) window.MingshiDownloads?.openModal();
      else app.openLogin();
    });
    bindSceneLinks(root, app);
    bindStepLinks(root, app);
    window.MingshiDownloads?.updateHeaderBadge?.();
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.TopNav = { render: renderTopNav, pageTitle, renderLandingEntries, stepLinks, bindStepLinks };
})();

;
/* frontend/components/status-bar.js */
(() => {
  'use strict';

  let settingsDialog;

  function openThresholdModal() {
    if (settingsDialog?.open) return;
    const dialog = document.createElement('dialog');
    settingsDialog = dialog;
    dialog.className = 'shell-settings no-print';
    dialog.setAttribute('aria-labelledby', 'v2ThresholdTitle');
    dialog.innerHTML = `<form id="v2ThresholdForm" class="shell-settings-form">
      <header class="shell-panel-head">
        <h2 id="v2ThresholdTitle">工作台设置</h2>
        <button type="button" class="shell-icon-btn" id="v2ThresholdCloseBtn" aria-label="关闭设置">×</button>
      </header>
      <section class="shell-settings-section">
        <h3>统一过关标准</h3>
        <p>未做为灰灯。正确率低于 80% 为红灯，达到 80% 且低于 90% 为黄灯，达到 90% 为绿灯。灯色按原始得分计算。</p>
      </section>
      <section class="shell-settings-section">
        <h3>战略暂缓与基线评估</h3>
        <p>暂缓考点可在章节底部展开，保留实测灯色，暂不计入有效总数。章节自评和分数基线只作计划参考。</p>
      </section>
    </form>`;
    dialog.querySelector('#v2ThresholdCloseBtn').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      settingsDialog = null;
      document.querySelector('.shell-account summary')?.focus();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function progressContent(stats, delivery, scopeLabel, persistent, previousPercent, cleared) {
    const colors = [
      ['gray', '未作答灰灯', stats.gray],
      ['red', '薄弱红灯', stats.red],
      ['yellow', '待巩固黄灯', stats.yellow],
      ['green', '已过关绿灯', stats.green]
    ];
    const count = value => Math.max(0, Math.round(Number(value) || 0));
    const score = value => Math.round(Number(value) || 0);
    const hasPlan = Number(delivery?.targetScore) > Number(delivery?.startScore);
    const percent = hasPlan ? Math.max(0, Math.min(100, score(delivery.progressPercent))) : 0;
    return `<div class="shell-status-lights" aria-label="${scopeLabel}四色灯盘">
      ${colors.map(([key, label, value]) => `<button type="button" class="shell-light-stat" data-v2-status-jump="${key}" title="${label}">
        <span class="v2-dot ${key}${key === 'green' && cleared ? ' wyj-green-pulse' : ''}" aria-hidden="true"></span>
        <span>${label}</span> <strong>${count(value)}</strong>
      </button>`).join('')}
    </div>
    ${stats.lockedGray ? `<button type="button" class="shell-light-stat" data-v2-status-jump="locked_gray">战略暂缓 ${count(stats.lockedGray)}</button>` : ''}
    <div class="shell-status-delivery">
      <span class="shell-lesson-count">2h 面授 <strong>${count(delivery?.scheduled)} 已排 / ${count(delivery?.completed)} 已上</strong></span>
      <div class="shell-score-progress">
        <span>总提分进度 <strong>${hasPlan ? percent + '%' : '待测算'}</strong></span>
        <progress max="100" value="${percent}" class="shell-progress-value" style="--shell-progress-from:${previousPercent ?? percent}%;--shell-progress-to:${percent}%" aria-label="总提分进度" aria-valuetext="${hasPlan ? `${percent}%，估算 ${score(delivery.estimatedScore)} 分，目标 ${score(delivery.targetScore)} 分` : '待测算'}"></progress>
      </div>
    </div>`;
  }

  function renderStatusBar(root, state) {
    const app = window.MingshiV2App;
    const account = app.getSession();
    const persistent = account?.role === 'student' && !account.trial;
    const stepsHidden = ['dashboard','knowledge','deeptutor'].includes(state.activeModule);
    if (['home','teacher','parent'].includes(state.activeModule) || (stepsHidden && !persistent) || (state.activeModule === 'qbank' && !account)) {
      root.replaceChildren();
      delete root.dataset.signature;
      delete root.dataset.progressScope;
      return;
    }
    const nav = window.MingshiV2Components.TopNav;
    const store = window.MingshiV2Store;
    const isAdminPage = state.activeModule === 'admin';
    const bridge = Boolean(store.getJuniorMathBridge?.());
    const title = bridge ? '初中关联知识补充' : nav.pageTitle(state);
    const subject = bridge ? 'math' : state.activeScene === 'weekend_burst' ? state.selectedSubject || 'math' : '';
    const subjectKeys = subject ? [subject] : [];
    const scopeLabel = bridge ? '初中数学' : subject ? window.MingshiV2Api.escapeHtml(store.getSubjectShortLabel?.(state.stage, subject) || '') : '';
    const stats = isAdminPage ? null : store.getStageOverviewStats(state.stage, subject || 'all');
    const delivery = isAdminPage ? null : store.getDynamicDeliveryStats?.(state.stage, subjectKeys);
    const signature = JSON.stringify([account?.studentId, state.sceneCategory, state.activeModule, title, subject, stats, delivery, bridge, state.examSubTab]);
    if (root.dataset.signature === signature) return;
    root.dataset.signature = signature;
    const scope = JSON.stringify([account?.studentId, state.stage, subject]);
    const sameScope = root.dataset.progressScope === scope;
    const previousPercent = sameScope && root.dataset.progressPercent !== undefined ? Number(root.dataset.progressPercent) : null;
    const cleared = sameScope && Number(root.dataset.redCount) > stats?.red && Number(root.dataset.greenCount) < stats?.green;
    root.dataset.progressScope = scope;
    root.dataset.progressPercent = Number(delivery?.targetScore) > Number(delivery?.startScore) ? String(Math.min(100, Math.max(0, Math.round(Number(delivery.progressPercent) || 0)))) : '0';
    root.dataset.redCount = stats?.red ?? '';
    root.dataset.greenCount = stats?.green ?? '';
    root.innerHTML = `${stepsHidden ? '' : `<h1 id="v2WorkspaceTitle" class="shell-sr-only" tabindex="-1">${title}</h1>`}
      ${stats ? `<div class="shell-status" data-workspace-status>${progressContent(stats, delivery, scopeLabel, persistent && stepsHidden, previousPercent, cleared)}</div>
        ${stepsHidden ? '' : `
        <div class="shell-step-row">
          <nav class="shell-step-nav" aria-label="四步学习导航" data-workspace-steps data-wyj-pill>${nav.stepLinks(state)}</nav>
          <div class="shell-step-utilities">
            ${bridge ? '<button type="button" class="shell-step-utility" data-return-junior-bridge>返回原工作台</button>' : ''}
            ${state.activeModule !== 'qbank' ? '<button type="button" class="shell-step-utility" data-v2-nav="qbank">九维题库中心</button>' : ''}
          </div>
        </div>`}` : ''}`;
    nav.bindStepLinks(root, app);
    root.querySelectorAll('[data-v2-status-jump]').forEach(button => {
      button.addEventListener('click', () => {
        app.navigateModule('lights', { lightFilter: button.dataset.v2StatusJump });
      });
    });
    root.querySelector('[data-return-junior-bridge]')?.addEventListener('click', store.returnFromJuniorMathBridge);
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.StatusBar = { render: renderStatusBar, openThresholdModal };
})();

;
/* frontend/services/workspace-preferences.js */
(() => {
  'use strict';
  const endpoint='/api/auth/preferences';
  const fieldNames=['practiceMinutes','agenda','notices'];
  const api=()=>window.MingshiV2Api;
  let current;
  const activeScope=()=>{
    const a=api()?.getSessionAuth?.();
    return a?.verified && a.sessionAccount && !a.trial && a.accountId && !api().getAccessCode?.()
      ? a.role+'.'+a.accountId : '';
  };
  const valid=(key,value)=>typeof value==='string'&&(
    key==='practiceMinutes'?['5','15','30'].includes(value):
    key==='agenda'?['today','recent'].includes(value):
    key==='notices'&&(value==='open'||/^closed:[a-f0-9]{64}$/.test(value)));
  const live=c=>c===current && c.scope===activeScope();
  const diskKey=(c,key)=>'mrxu.settings.v1.'+c.scope+'.'+key;
  const hasVersion=r=>Number.isSafeInteger(r?.revision)&&r.revision>=0;
  function row(c,key) {
    if(!c.rows.has(key)){
      const item={revision:0};
      try{
        const saved=JSON.parse(localStorage.getItem(diskKey(c,key)));
        if(hasVersion(saved)&&valid(key,saved.value)){
          item.revision=saved.revision;
          item.value=saved.value;
          if(saved.dirty===true)item.pending={value:item.value,revision:item.revision};
        }
      }catch{}
      c.rows.set(key,item);
    }
    return c.rows.get(key);
  }
  function cache(c,key,item){
    try{
      localStorage.setItem(diskKey(c,key),JSON.stringify({
        value:item.pending?.value??item.value,revision:item.revision,dirty:!!item.pending
      }));
    }catch{} // A disabled browser cache must not stop live synchronization.
  }
  function display(c,key,item) {
    const w=c.listeners.get(key);
    if(!live(c)||!w||!w.host.isConnected)return;
    const value=item.pending?.value??item.value;
    if(valid(key,value)&&value!==w.presented){
      if(w.apply(value)!==false)w.presented=value;
    }
  }
  function merge(c,key,remote,sent) {
    if(!live(c)||!hasVersion(remote)||remote.revision<1||!valid(key,remote.value))return;
    const r=row(c,key);
    if(remote.revision<r.revision)return;
    const dirty=!!r.pending;
    if(r.pending){
      if(r.pending===sent || r.pending.value===remote.value)delete r.pending;
      else if(sent||r.pending.fresh){r.pending.revision=remote.revision;r.pending.fresh=false;}
      else if(remote.revision>r.pending.revision){
        // Don't replay older offline changes over a more recent explicit choice.
        delete r.pending;
        window.MingshiV2App?.toast?.('另一台设备已更新此设置，已按最新选择显示。','info');
      }
    }
    const changed=r.revision!==remote.revision||r.value!==remote.value;
    r.revision=remote.revision;
    r.value=remote.value;
    if(changed||sent||dirty)cache(c,key,r);
    display(c,key,r);
  }
  function client(){
    const scope=activeScope();
    if(!scope)return null;
    if(current?.scope!==scope || (current?.stale && current.account.deref()!==api()?.getSessionAuth?.())){
      if(current)clearTimeout(current.timer);
      current={scope,account:new WeakRef(api().getSessionAuth()),rows:new Map(),listeners:new Map(),loaded:false,busy:false,again:false};
      for(const k of fieldNames)row(current,k);
    }
    return current;
  }
  function trigger(c,delay=0) {
    if(!live(c))return;
    if(c.busy){c.again=true;return;}
    clearTimeout(c.timer);
    c.timer=setTimeout(()=>void sync(c),delay);
  }
  async function sync(c){
    if(!live(c)||c.busy)return;
    c.timer=null;
    for(const [key,w] of c.listeners)if(!w.host.isConnected)c.listeners.delete(key);
    const pending=()=>[...c.rows.values()].some(x=>x.pending);
    if(!pending()&&(!c.listeners.size||document.hidden))return;
    c.busy=true;
    const request=options=>api().requestJson(endpoint,{
      timeoutMs:8000,cache:'no-store',headers:{'X-Mrxu-Preference-Scope':c.scope},upgradeOnLocked:false,...options
    });
    let retry=10000;
    try{
      if(!c.loaded||!pending()){
        const response=await request({});
        if(!live(c)||response?.scope!==c.scope||!response.ok)return;
        for(const key of fieldNames)merge(c,key,response.settings?.[key]);
        c.loaded=true;
      }
      for(const [key,item] of c.rows){
        if(!live(c))return;
        const sent=item.pending;
        if(!sent)continue;
        try{
          const response=await request({method:'POST',body:{key,value:sent.value,revision:sent.revision}});
          if(!live(c)||!response?.ok||response.scope!==c.scope)return;
          merge(c,key,response.settings?.[key],sent);
        }catch(e){
          if(!live(c))return;
          if(e.status===409&&e.code==='preference_changed'&&e.data?.scope===c.scope){
            const latest=e.data.settings?.[key];
            if(latest)merge(c,key,latest);
            continue;
          }
          throw e;
        }
      }
    }catch(e){
      if(!live(c))return;
      for (const item of c.rows.values())if(item.pending)item.pending.fresh=false;
      if(e.status===401||e.code==='account_changed'){c.stale=true;return;}
      retry=e.status===429?60000:15000;
    }finally{
      c.busy=false;
      if(live(c)&&!c.stale&&(pending()||c.listeners.size)){
        const next=c.again?80:retry;
        c.again=false;
        trigger(c,next);
      }
    }
  }
  function watch(key,host,apply) {
    const c=client();
    if(!c||!fieldNames.includes(key)||!host)return;
    c.listeners.set(key,{host,apply});
    const state=row(c,key);
    queueMicrotask(()=>display(c,key,state));
    if(!c.loaded||state.pending||!c.timer)trigger(c,60);
  }
  function choose(key,value,host) {
    const c=client();
    if(!c||c.stale||!valid(key,value)||!host?.isConnected||c.listeners.get(key)?.host!==host)return;
    const r=row(c,key);
    r.pending={value,revision:r.revision,fresh:!c.loaded&&!r.revision&&navigator.onLine!==false};
    const w=c.listeners.get(key);
    if(w)w.presented=value;
    cache(c,key,r);
    trigger(c,130);
  }
  const refresh=()=>{if(current&&live(current)&&!current.stale)trigger(current);};
  window.addEventListener('online',refresh);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('mrxu-session-expired',()=>{if(current)clearTimeout(current.timer);current=null;});
  window.MrxuPreferences=Object.freeze({watch,choose});
})();

;
/* frontend/components/workbench-notices.js */
(() => {
  'use strict';

  const endpoint = '/api/workbench/notices';
  const roles = { student: 'dashboard', parent: 'parent', teacher: 'teacher', admin: 'admin' };
  const storagePrefix = 'mrxu_workbench_notices:';
  let active;

  function getPreferences(scope) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storagePrefix + scope));
      return { collapsed: saved?.collapsed === true, known: Array.isArray(saved?.known) ? saved.known : [] };
    } catch (_) {
      return { collapsed: false, known: [] };
    }
  }

  function savePreferences(view, explicit = false) {
    if (explicit && view.noticeHash) {
      window.MrxuPreferences?.choose('notices',view.preferences.collapsed ? 'closed:'+view.noticeHash : 'open',view.root);
    }
    try {
      window.localStorage.setItem(storagePrefix + view.scope, JSON.stringify(view.preferences));
    } catch (_) {}
  }

  function paint(view, focusControl = false) {
    const { root, preferences, notices, currentId } = view;
    const index = Math.max(0, notices.findIndex(item => item.id === currentId));
    const notice = notices[index];
    const collapsed = preferences?.collapsed;
    root.hidden = !notice && !collapsed;
    root.dataset.collapsed = String(Boolean(collapsed));
    if (root.hidden) {
      root.innerHTML = '';
      return;
    }
    if (collapsed) {
      root.innerHTML = '<button type="button" class="workbench-notice-toggle" data-notice-expand aria-expanded="false">通知已收起（点击展开）</button>';
      const toggle = root.querySelector('[data-notice-expand]');
      toggle.addEventListener('click', () => {
        preferences.collapsed = false;
        savePreferences(view,true);
        paint(view, true);
      });
      if (focusControl) toggle.focus();
      return;
    }
    const esc = window.MingshiV2Api.escapeHtml;
    root.innerHTML = `<div class="workbench-notice-bar">
      <span class="workbench-notice-icon" aria-hidden="true">${window.MrxuIcons?.icon('clipboard-list', 18) || ''}</span>
      <button type="button" class="workbench-notice-action" data-notice-action title="${esc(notice.message)}">${esc(notice.message)}</button>
      ${notices.length > 1 ? `<button type="button" class="workbench-notice-next" data-notice-next aria-label="${index + 1}/${notices.length} · 下一条通知">${index + 1}/${notices.length} <span aria-hidden="true">›</span></button>` : ''}
      <button type="button" class="workbench-notice-toggle" data-notice-collapse aria-expanded="true">收起</button>
    </div>`;
    const action = root.querySelector('[data-notice-action]');
    action.addEventListener('click', async () => {
      if (action.disabled) return;
      action.disabled = true;
      try {
        await openTarget(view, notice.target, action);
      } finally {
        action.disabled = false;
        if (view.role === 'teacher') void refresh(view);
      }
    });
    root.querySelector('[data-notice-next]')?.addEventListener('click', () => {
      view.currentId = notices[(index + 1) % notices.length].id;
      paint(view);
      root.querySelector('[data-notice-next]')?.focus();
    });
    const toggle = root.querySelector('[data-notice-collapse]');
    toggle.addEventListener('click', () => {
      preferences.collapsed = true;
      savePreferences(view,true);
      paint(view, true);
    });
    if (focusControl) toggle.focus();
  }

  async function openTarget(view, target, opener) {
    const modules = window.MingshiV2Modules;
    if (target?.kind === 'archive' && view.role === 'student') {
      await modules.ModuleStudentDashboard?.openArchive(target.fileId, target.studentId);
    } else if (target?.kind === 'archive' && view.role === 'parent') {
      await modules.ModuleParentPortal?.openArchive(target.fileId, target.studentId);
    } else if (target?.kind === 'membership' && view.role === 'student') {
      window.MingshiV2App.openMembership({ studentId: target.studentId, manual: true });
    } else if (target?.kind === 'lesson' && view.role === 'teacher') {
      await modules.ModuleTeacherPortal?.openNoticeLesson(target.studentId, target.lessonId);
    } else if (target?.kind === 'admin' && view.role === 'admin') {
      await modules.ModuleAdmin?.openNotice(target, opener);
    }
  }

  function paintInbox(view) {
    const panel = view.inbox;
    if (!panel?.isConnected || view !== active) return;
    panel.replaceChildren();
    if (!view.notices.length) {
      panel.textContent = view.painted ? '暂无通知。' : view.loading ? '正在读取通知…' : '通知暂时无法读取。';
      return;
    }
    for (const notice of view.notices) {
      const button = document.createElement('button');
      button.className = 'v2-btn';
      button.type = 'button';
      button.textContent = notice.message;
      button.onclick = async () => {
        if (active !== view || button.disabled) return;
        button.disabled = true;
        try { await openTarget(view, notice.target, button); }
        finally { button.disabled = false; }
      };
      panel.append(button);
    }
  }

  function mountInbox(panel) {
    if (!panel || active?.role !== 'student') return;
    active.inbox = panel;
    if (!active.painted) void refresh(active);
    paintInbox(active);
  }

  async function refresh(view, { afterCurrent = false } = {}) {
    if (active !== view) return;
    if (view.loading) {
      if (afterCurrent) view.pending = true;
      return;
    }
    if (document.visibilityState === 'hidden') return;
    view.loading = true;
    try {
      const { scope, notices } = await window.MingshiV2Api.requestJson(endpoint, {
        timeoutMs: 8000, upgradeOnLocked: false
      });
      if (active !== view || !scope || !Array.isArray(notices)) return;
      if (view.scope !== scope) {
        view.scope = scope;
        view.preferences = getPreferences(scope);
        view.currentId = '';
      }
      const visible = notices.filter(item => item?.id && item.message && item.target &&
        !(view.role === 'parent' && item.target.kind === 'membership'));
      // Only the hash of important notice ids is shared. A new important
      // announcement on another device must still expand the notice bar.
      const ids=visible.filter(v=>v.important!==false).map(v=>v.id).sort();
      let signature='';
      if(window.MrxuPreferences&&window.crypto?.subtle){
        const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(ids)));
        signature=Array.from(new Uint8Array(raw),n=>n.toString(16).padStart(2,'0')).join('');
      }
      if(active!==view)return;
      view.noticeHash=signature;
      const newlyUnread = visible.find(item => item.important !== false && !view.preferences.known.includes(item.id));
      if (newlyUnread) {
        view.preferences.collapsed = false;
        view.currentId = newlyUnread.id;
      }
      view.preferences.known = [...new Set([...visible.map(item => item.id), ...view.preferences.known])].slice(0, 100);
      savePreferences(view);
      const changed = JSON.stringify(view.notices) !== JSON.stringify(visible);
      view.notices = visible;
      if (signature) window.MrxuPreferences.watch('notices',view.root,value=>{
        if(active!==view||view.noticeHash!==signature)return;
        const collapsed=value==='closed:'+signature && visible.length>0;
        if(view.preferences.collapsed===collapsed)return;
        if(view.root.contains(document.activeElement))return false;
        view.preferences.collapsed=collapsed;
        savePreferences(view);
        paint(view);
      });
      if (changed || !view.painted) {
        view.painted = true;
        paint(view);
        paintInbox(view);
      }
    } catch (_) {
      // A background refresh failure leaves the last successful notices visible.
    } finally {
      view.loading = false;
      if (!view.painted) paintInbox(view);
      if (view.pending) {
        view.pending = false;
        void refresh(view);
      }
    }
  }

  function render(root, account, state) {
    if (!root) return;
    const owner = account?.verified && !account.trial && !state.scenePreview &&
      Object.hasOwn(roles, account.role) && state.activeModule === roles[account.role]
      ? JSON.stringify([account.role, account.accountId || account.studentId || account.loginName || '']) : '';
    if (active?.owner === owner || (!active && !owner)) return;
    if (active) window.clearInterval(active.timer);
    active = null;
    root.hidden = true;
    root.innerHTML = '';
    if (!owner) return;
    const view = active = { owner, root, role: account.role, notices: [], currentId: '' };
    view.timer = window.setInterval(() => void refresh(view), 60000);
    void refresh(view);
  }

  window.addEventListener('focus', () => { if (active) void refresh(active); });
  document.addEventListener('visibilitychange', () => { if (active) void refresh(active); });
  window.addEventListener('mrxu-workbench-update', () => { if (active) void refresh(active, { afterCurrent: true }); });
  window.MingshiV2Components ||= {};
  window.MingshiV2Components.WorkbenchNotices = { render, mountInbox };
})();

;
/* frontend/components/student-file-archive.js */
(() => {
  'use strict';

  const endpoint = '/api/v1/student-file-archives';
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const categories = {
    '': '全部', lesson_handout: '2h面授讲义', practice_paper: '巩固练习卷',
    pitfall_handbook: '避坑手册', photo_diagnosis: '拍卷诊断存档'
  };
  const subjects = {
    '': '全部学科', cn: '语文', math: '数学', en: '英语', phys: '物理',
    chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治', all: '全科'
  };
  const panelState = new WeakMap();
  const timestamp = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' });

  function formatDate(value) {
    const date = new Date(typeof value === 'string' && /^\d{4}-\d\d-\d\d \d\d:/.test(value)
      ? value.replace(' ', 'T') + 'Z' : value);
    return Number.isNaN(date.valueOf()) ? '—' : timestamp.format(date);
  }

  function renderRows(view) {
    const { panel, files, nextOffset, targetId } = view;
    panel.querySelector('[data-archive-files]').innerHTML = files.map(file =>
      `<li class="workbench-archive-file">
        <div class="workbench-archive-file-info">
          <strong>${esc(file.title)}</strong>
          <div class="workbench-archive-meta">
            <span class="workbench-archive-subject">${esc(subjects[file.subject] || file.subject || '全科')}</span>
            <time datetime="${esc(file.createdAt)}">${esc(formatDate(file.createdAt))}</time><span>${esc(file.source)}</span>
          </div>
        </div>
        <button type="button" class="v2-btn v2-btn-sm workbench-archive-download" data-archive-download="${esc(file.id)}">一键下载</button>
      </li>`).join('');
    panel.querySelector('[data-archive-all]').hidden = !targetId;
    panel.querySelector('[data-archive-more]').hidden = nextOffset == null || Boolean(targetId);
    for (const button of panel.querySelectorAll('[data-archive-download]')) {
      const file = files.find(item => item.id === button.dataset.archiveDownload);
      button.addEventListener('click', () => void download(view, file, button));
    }
  }

  async function download(view, file, button) {
    const status = view.panel.querySelector('[data-archive-status]');
    const ext = /^[a-z0-9]{1,10}$/.test(file.fileExt) ? '.' + file.fileExt : '';
    const title = file.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
    const fileName = title.toLowerCase().endsWith(ext) ? title : title + ext;
    button.disabled = true;
    try {
      const result = await api().downloadBinaryFile(`${endpoint}/${encodeURIComponent(file.id)}/download`, {
        fileName, feature: '下载档案'
      });
      status.textContent = result?.downloadGuided ? '请在浏览器中打开后下载档案。' : '已开始下载。';
    } catch (error) {
      status.textContent = error.message || '档案暂时无法下载。';
    } finally {
      button.disabled = false;
    }
  }

  async function load(view, { append = false } = {}) {
    const { panel, studentId, category, subject, targetId } = view;
    const version = ++view.version;
    const status = panel.querySelector('[data-archive-status]');
    const more = panel.querySelector('[data-archive-more]');
    for (const button of panel.querySelectorAll('[data-archive-category]')) {
      button.setAttribute('aria-pressed', String(button.dataset.archiveCategory === category));
    }
    panel.querySelector('[data-archive-subject]').value = subject;
    view.loaded = true;
    if (!append) {
      view.files = [];
      view.nextOffset = null;
      renderRows(view);
    }
    more.disabled = true;
    status.textContent = '正在读取档案…';
    const query = new URLSearchParams();
    if (studentId) query.set('studentId', studentId);
    if (category) query.set('category', category);
    if (subject) query.set('subject', subject);
    if (targetId) query.set('fileId', targetId);
    if (append && view.nextOffset != null) query.set('offset', view.nextOffset);
    try {
      const data = await api().requestJson(endpoint + (query.size ? '?' + query : ''), { upgradeOnLocked: false });
      if (version !== view.version) return;
      view.files = append ? [...view.files, ...(data.files || [])] : (data.files || []);
      view.nextOffset = data.nextOffset ?? null;
      renderRows(view);
      status.textContent = view.files.length ? '' : targetId ? '当前无法查看这份档案。' : '暂无符合条件的档案。';
    } catch (error) {
      if (version !== view.version) return;
      view.loaded = false;
      status.textContent = error.message || '档案暂时无法读取。';
    } finally {
      if (version === view.version) more.disabled = false;
    }
  }

  function mount(root, { studentId = '', previous } = {}) {
    if (!root) return null;
    const existing = panelState.get(previous);
    if (existing?.studentId === studentId) {
      root.replaceChildren(previous);
      return previous;
    }
    const panel = document.createElement('details');
    panel.className = 'workbench-archives workbench-card';
    panel.innerHTML = `<summary>${window.MrxuIcons?.icon('folder-open', 16) || ''} 讲义与原卷档案柜</summary>
      <div class="workbench-archive-body">
        <div class="workbench-archive-filters">
          <div class="workbench-archive-categories" role="group" aria-label="档案分类">${Object.entries(categories).map(([key, label]) =>
            `<button type="button" data-archive-category="${key}" aria-pressed="${key === ''}">${label}</button>`).join('')}</div>
          <select class="v2-select" aria-label="按学科筛选" data-archive-subject>${Object.entries(subjects).map(([key, label]) =>
            `<option value="${key}">${label}</option>`).join('')}</select>
        </div>
        <button type="button" class="v2-btn v2-btn-sm" data-archive-all hidden>查看全部档案</button>
        <p role="status" class="workbench-archive-status" data-archive-status></p>
        <ul class="workbench-archive-files" data-archive-files></ul>
        <button type="button" class="v2-btn v2-btn-sm" data-archive-more hidden>加载更多</button>
      </div>`;
    const view = { panel, studentId, category: '', subject: '', targetId: '', files: [], nextOffset: null, version: 0 };
    panelState.set(panel, view);
    panel.addEventListener('toggle', () => {
      if (panel.open && !view.loaded) void load(view);
    });
    for (const button of panel.querySelectorAll('[data-archive-category]')) {
      button.addEventListener('click', () => {
        view.category = button.dataset.archiveCategory;
        view.targetId = '';
        void load(view);
      });
    }
    panel.querySelector('[data-archive-subject]').addEventListener('change', event => {
      view.subject = event.currentTarget.value;
      view.targetId = '';
      void load(view);
    });
    panel.querySelector('[data-archive-all]').addEventListener('click', () => {
      view.targetId = '';
      void load(view);
    });
    panel.querySelector('[data-archive-more]').addEventListener('click', () => void load(view, { append: true }));
    root.replaceChildren(panel);
    return panel;
  }

  async function open(panel, fileId) {
    const view = panelState.get(panel);
    if (!view || !fileId) return;
    view.category = view.subject = '';
    view.targetId = fileId;
    panel.open = true;
    const summary = panel.querySelector('summary');
    summary.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
    await load(view);
  }

  window.addEventListener('mrxu-workbench-update', () => {
    const panel = document.querySelector('[data-workbench-archive] > details[open]');
    const view = panelState.get(panel);
    if (view) void load(view);
  });
  window.MingshiV2Components ||= {};
  window.MingshiV2Components.FileArchive = { mount, open };
})();

;
/* frontend/components/answer-matrix.js */
// 纸卷回填：勾出错题，并明确核对其余题目才可送出。
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');

  /**
   * @param {HTMLElement} containerEl
   * @param {Object} opts
   * @param {Array} opts.questions - [{ qId, no?, manualNodeId, manualNodeTitle, nodeId, nodeTitle, stem, options, answer, analysis, questionType }]
   * @param {string} [opts.title]
   * @param {string} [opts.submitLabel]
   * @param {Function} opts.onSubmit - ({ questionResults, wrongIds, correctCount, accuracy }) => void
   */
  function mountAnswerMatrix(containerEl, opts = {}) {
    if (!containerEl) return;
    const questions = Array.isArray(opts.questions) ? opts.questions : [];
    const wrongSet = new Set(Array.isArray(opts.initialWrongIds) ? opts.initialWrongIds : []);
    let checked = false;
    let submitting = false;

    function render() {
      const total = questions.length;
      const wrongCount = wrongSet.size;
      const correctCount = Math.max(0, total - wrongCount);
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 100;

      const cellsHtml = questions.map((q, idx) => {
        const key = q.qId || `q_${idx + 1}`;
        const noLabel = q.no || String(idx + 1);
        const isWrong = wrongSet.has(key);
        const nodeName = q.manualNodeTitle || q.nodeTitle || '';
        return `
          <button type="button"
                  class="v2-matrix-cell ${isWrong ? 'is-wrong' : checked ? '' : 'is-unchecked'}"
                  aria-pressed="${isWrong}"
                  data-matrix-qid="${esc(key)}"
                  title="${esc(nodeName ? `考点：${nodeName}` : `第 ${noLabel} 题`)}">
            <div>第 ${esc(noLabel)} 题</div>
            <small>${isWrong ? '错题/不会' : checked ? '做对' : '未核对'}</small>
          </button>
        `;
      }).join('');

      containerEl.innerHTML = `
        <div class="v2-matrix-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong style="font-size:15.5px;color:var(--text-main);">${esc(opts.title || '纸卷回填答题卡')}</strong>
              <div style="font-size:13.5px;color:var(--text-sub);margin-top:2px;">
                共 ${total} 题 · 错题 ${wrongCount} 题 · ${checked ? `做对 ${correctCount} 题 · 正确率 ${accuracy}%` : `未核对 ${correctCount} 题`}
              </div>
            </div>
            <button type="button" class="v2-btn v2-btn-sm" data-matrix-reset="1">重置为未核对</button>
          </div>
          <div class="v2-matrix-grid">${cellsHtml}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <label><input type="checkbox" data-matrix-checked ${checked ? 'checked' : ''}>
              我已逐题核对，已点选全部错题，其余题目均正确</label>
            <button type="button" class="v2-btn v2-btn-primary" data-matrix-submit="1" ${!total || !checked || submitting ? 'disabled' : ''}>
              ${esc(opts.submitLabel || '确认提交并更新考点灯盘 →')}
            </button>
          </div>
        </div>
      `;

      containerEl.querySelectorAll('[data-matrix-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          const qid = btn.getAttribute('data-matrix-qid');
          if (wrongSet.has(qid)) wrongSet.delete(qid);
          else wrongSet.add(qid);
          checked = false;
          opts.onChange?.([...wrongSet]);
          render();
        });
      });

      containerEl.querySelector('[data-matrix-reset]')?.addEventListener('click', () => {
        wrongSet.clear();
        checked = false;
        opts.onChange?.([]);
        render();
      });

      containerEl.querySelector('[data-matrix-checked]').addEventListener('change', event => {
        checked = event.currentTarget.checked;
        render();
      });
      containerEl.querySelector('[data-matrix-submit]')?.addEventListener('click', async event => {
        if (submitting || !checked || !questions.length) return;
        submitting = true;
        containerEl.querySelectorAll('input,button').forEach(button => { button.disabled = true; });
        const questionResults = questions.map((q, idx) => {
          const key = q.qId || `q_${idx + 1}`;
          const isCorrect = !wrongSet.has(key);
          return {
            qId: key,
            isFallback: Boolean(q.isFallback || q.needsBankReplenish || q.sourceType === 'template_supplement'),
            no: q.no || String(idx + 1),
            nodeId: q.manualNodeId || q.nodeId,
            nodeTitle: q.manualNodeTitle || q.nodeTitle || '',
            subjectKey: q.subjectKey || q.subject,
            questionType: q.questionType || q.qtype || '综合',
            stem: q.stem || q.evidence || `第 ${q.no || idx + 1} 题`,
            options: Array.isArray(q.options) ? q.options : [],
            answer: q.answer || '略',
            analysis: q.analysis || '',
            ...(q.deepStudy?.kind === 'math_9dim' ? { deepStudy: q.deepStudy } : {}),
            isCorrect
          };
        });
        try {
          const saved = await opts.onSubmit?.({
          checked,
          questionResults,
          wrongIds: Array.from(wrongSet),
          correctCount: questionResults.filter(x => x.isCorrect).length,
          accuracy: questionResults.length
            ? Math.round((questionResults.filter(x => x.isCorrect).length / questionResults.length) * 100)
            : 100
          });
          if (saved === false) {
            submitting = checked = false;
            if (containerEl.isConnected) render();
          }
        } catch (error) {
          submitting = checked = false;
          if (containerEl.isConnected) render();
          window.MingshiV2App?.toast?.(error.message || '提交失败，请重试。', 'warn');
        }
      });
    }

    render();
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.AnswerMatrix = { mount: mountAnswerMatrix };
})();

;
/* frontend/components/call-teacher-modal.js */
// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 【呼叫老师讲解】弹窗组件
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const HELP_TAGS = ['看解析仍不懂', '计算步骤卡壳', '概念不清'];

  function open({ nodeId, nodeTitle = '', chapterTitle = '', subjectKey = 'math', profileId = '', wrongQIds = [] } = {}) {
    const store = window.MingshiV2Store;
    const state = store.getState();
    const scene = state.activeScene;
    if (!['full_time', 'weekend_burst'].includes(scene)) return;
    const nd = store.findNodeById(nodeId);
    const resolvedTitle = nodeTitle || nd?.title || nodeId;
    const resolvedChapter = chapterTitle || nd?.chapterTitle || '';
    const resolvedSubj = subjectKey || nd?.subjectKey || 'math';

    const modalRoot = document.getElementById('v2ModalRoot');
    if (!modalRoot) return;
    const trigger = document.activeElement;
    const existing = state.teacherHelpMap?.[nodeId];
    const selectedTags = new Set(existing?.reasonTags?.length ? existing.reasonTags : ['看解析仍不懂']);

    modalRoot.innerHTML = `
      <div class="v2-modal-backdrop" id="v2CallTeacherBackdrop" role="dialog" aria-modal="true" aria-labelledby="v2CallTeacherTitle">
        <div class="v2-modal-box" style="max-width:520px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">
            <div>
              <span class="v2-badge red">待面授攻坚红灯 · 呼叫老师讲解</span>
              <h3 id="v2CallTeacherTitle" style="margin:6px 0 2px;font-size:18px;font-weight:800;">${esc(resolvedTitle)}</h3>
              ${resolvedChapter ? `<div style="font-size:13px;color:var(--text-muted);">${esc(resolvedChapter)}</div>` : ''}
            </div>
            <button type="button" class="v2-btn v2-btn-sm" id="v2CallTeacherCloseBtn">✕</button>
          </div>

          <div class="notice-box" style="margin:10px 0 14px;font-size:13.5px;">
            提交后，该考点会进入按科聚合派单台，授课老师可根据卡点准备面授攻坚讲义。
          </div>

          <div style="margin-bottom:14px;">
            <label style="display:block;font-size:14px;font-weight:700;margin-bottom:8px;">请勾选卡壳原因（可多选）：</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;" id="v2CallTeacherTagGroup">
              ${HELP_TAGS.map(tg => `
                <button type="button"
                        class="v2-tab-pill ${selectedTags.has(tg) ? 'active' : ''}"
                        aria-pressed="${selectedTags.has(tg)}"
                        data-ct-tag="${esc(tg)}">
                  ${esc(tg)}
                </button>
              `).join('')}
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <label for="v2CallTeacherStudentName" style="display:block;font-size:13.5px;font-weight:700;margin-bottom:6px;">学员姓名 / 昵称（方便老师派单点名）：</label>
            <input id="v2CallTeacherStudentName" class="v2-input" type="text" value="${esc(state.studentAlias || '学员')}" placeholder="请输入学员姓名">
          </div>

          <div style="margin-bottom:16px;">
            <label for="v2CallTeacherNote" style="display:block;font-size:13.5px;font-weight:700;margin-bottom:6px;">补充卡壳位置（选填）：</label>
            <textarea id="v2CallTeacherNote" class="v2-input" rows="2" placeholder="例如：第2步换元符号总是算错 / 题干条件不会翻译"></textarea>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" class="v2-btn" id="v2CallTeacherCancelBtn">取消</button>
            <button type="button" class="v2-btn v2-btn-primary" id="v2CallTeacherSubmitBtn">确认呼叫老师讲解</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      modalRoot.innerHTML = '';
      if (trigger?.isConnected) trigger.focus();
    };
    modalRoot.querySelector('#v2CallTeacherCloseBtn')?.addEventListener('click', close);
    modalRoot.querySelector('#v2CallTeacherCancelBtn')?.addEventListener('click', close);
    modalRoot.querySelector('#v2CallTeacherBackdrop')?.addEventListener('click', ev => {
      if (ev.target.id === 'v2CallTeacherBackdrop') close();
    });
    modalRoot.querySelector('#v2CallTeacherBackdrop')?.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
    });
    modalRoot.querySelector('#v2CallTeacherCloseBtn')?.focus();

    modalRoot.querySelectorAll('[data-ct-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tg = btn.getAttribute('data-ct-tag');
        if (selectedTags.has(tg)) {
          if (selectedTags.size > 1) {
            selectedTags.delete(tg);
            btn.classList.remove('active');
            btn.setAttribute('aria-pressed', 'false');
          }
        } else {
          selectedTags.add(tg);
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
        }
      });
    });

    modalRoot.querySelector('#v2CallTeacherSubmitBtn')?.addEventListener('click', async ev => {
      const btn = ev.currentTarget;
      const stuName = String(modalRoot.querySelector('#v2CallTeacherStudentName')?.value || state.studentAlias || '学员').trim() || '学员';
      const noteText = String(modalRoot.querySelector('#v2CallTeacherNote')?.value || '').trim();
      const reasonTags = [...selectedTags];

      btn.disabled = true;
      btn.textContent = '提交中...';
      try {
        if (!state.scenePreview) await window.MingshiV2Api.submitHelpRequest({
          studentId: state.studentId || 'stu_v2_local',
          studentName: stuName,
          ...(profileId ? { profileId } : {}),
          studyMode: scene,
          subjectKey: resolvedSubj,
          nodeId,
          nodeTitle: resolvedTitle,
          chapterTitle: resolvedChapter,
          wrongQIds,
          reasonTags,
          noteText
        });
        if (store.getState().studentId !== state.studentId || store.getState().activeScene !== scene) return;
        store.markNodeNeedTeacher(nodeId, { needTeacher: true, reasonTags, wrongQIds, status: 'pending' });
        close();
        window.MingshiV2App?.toast?.(state.scenePreview ? '已在场景预览中标记卡点。' : `已将「${resolvedTitle}」提交给授课老师。`, 'success');
      } catch (error) {
        window.MingshiV2App?.toast?.(error.message || '提交失败，请重试。', 'warn');
      } finally {
        btn.disabled = false;
        btn.textContent = '确认呼叫老师讲解';
      }
    });
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.CallTeacherModal = { open };
})();

;
/* frontend/components/rumination-gate.js */
(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  let opening = false;

  function targetItems(data) {
    const wrong = (data.wrongQuestions || []).slice(0, 3).map(question => {
      const choice = Array.isArray(question.options) && question.options.length;
      const key = choice && String(question.answer || '').normalize('NFKC').trim()
        .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1];
      const answer = key || (/填空|判断|标点|默写/.test(question.questionType || '') ? question.answer : '');
      return {
        id: question.qId,
        title: `${question.subjectLabel || question.subjectKey} · ${question.nodeTitle || '昨日错题'}`,
        prompt: question.stem,
        subject: question.subjectKey,
        questionType: question.questionType,
        choice: Boolean(key),
        options: question.options || [],
        answer: question.answer,
        notes: question.analysis,
        fields: [{ label: key ? '填写选项字母' : '书写作答要点', answer }]
      };
    });
    const recitation = (data.recitationClozeItems || []).map(item => ({
      id: item.itemId,
      title: `${item.subjectLabel || item.subjectKey} · ${item.title}`,
      prompt: item.clozeText || item.contentText,
      subject: item.subjectKey,
      questionType: 'cloze',
      options: [],
      answer: item.contentText,
      fields: item.clozeAnswers?.length
        ? item.clozeAnswers.map(({ no, label, answer }) => ({ label: `第 ${no} 空 · ${label || '默写'}`, answer }))
        : [{ label: '书写默写要点', answer: '' }]
    }));
    return { wrong, recitation };
  }

  function renderItem(item, type, index) {
    const selfReview = item.fields.some(field => !String(field.answer || '').trim());
    return `<form class="v2-question-card" data-rum-item="${type}-${index}">
      <h4>${esc(item.title)}</h4>
      <div class="scene-preline">${esc(item.prompt)}</div>
      ${item.options.map(option => `<div>${esc(option)}</div>`).join('')}
      ${item.fields.map(field => `<label class="v2-rumination-field">${esc(field.label)}
        <input class="v2-input" type="text" autocomplete="off" required></label>`).join('')}
      <button type="submit" class="v2-btn v2-btn-sm">核验作答</button>
      ${selfReview ? '' : '<button type="button" class="v2-btn v2-btn-sm" data-rum-hint>查看参考答案</button>'}
      <p role="status" data-rum-feedback></p>
      <div data-rum-reference hidden>
        <p class="scene-preline"><strong>参考答案：</strong>${esc(item.answer)}</p>
        ${item.notes ? `<p class="scene-preline">${esc(item.notes)}</p>` : ''}
        ${selfReview ? '<button type="button" class="v2-btn v2-btn-sm" data-rum-confirm>已核对书写要点并订正</button>' : ''}
      </div>
    </form>`;
  }

  function renderGate(modalRoot, data, studentId, onUnlocked, gradeAnswerSmart) {
    const { wrong, recitation } = targetItems(data);
    const passed = new Map();
    const total = wrong.length + recitation.length;
    modalRoot.innerHTML = `
      <div class="v2-modal-backdrop" id="v2RuminationBackdrop" role="dialog" aria-modal="true" aria-labelledby="v2RuminationTitle">
        <div class="v2-modal-box" style="max-width:780px;max-height:90vh;overflow-y:auto;">
          <h3 id="v2RuminationTitle" tabindex="-1">昨日错题重做与挖空默写核验</h3>
          <p>${esc(data.ruminationDate)} · 约 15 分钟。完成核验后可领取今日讲义与训练任务。</p>
          <h4>昨日错题原题重做</h4>
          ${wrong.length ? wrong.map((item, index) => renderItem(item, 'wrong', index)).join('') : '<p>昨日没有待重做错题。</p>'}
          <h4>挖空默写核验</h4>
          ${recitation.length ? recitation.map((item, index) => renderItem(item, 'recit', index)).join('') : '<p>暂无待核验默写条目。</p>'}
          <div class="scene-actions">
            <span id="v2RuminationProgress" role="status">核验进度 0 / ${total}</span>
            <button type="button" class="v2-btn v2-btn-primary" id="v2UnlockTodayBtn" ${total ? 'disabled' : ''}>完成核验，解锁今日任务</button>
          </div>
          <p id="v2RuminationSaveMessage" role="status"></p>
        </div>
      </div>`;

    const unlock = modalRoot.querySelector('#v2UnlockTodayBtn');
    function markPassed(form, item, confirmed = false, feedback = '') {
      const answers = [...form.querySelectorAll('input')].map(input => input.value.trim());
      const result = { id: item.id, ...(confirmed ? { confirmed: true } : {}) };
      if (form.dataset.rumItem.startsWith('wrong-')) result.answer = answers[0];
      else result.answers = answers;
      passed.set(form.dataset.rumItem, result);
      form.querySelector('[data-rum-feedback]').textContent = feedback || '核验通过';
      form.querySelectorAll('input, button').forEach(control => { control.disabled = true; });
      modalRoot.querySelector('#v2RuminationProgress').textContent = `核验进度 ${passed.size} / ${total}`;
      unlock.disabled = passed.size < total;
    }

    modalRoot.querySelectorAll('[data-rum-item]').forEach(form => {
      const [kind, index] = form.dataset.rumItem.split('-');
      const item = (kind === 'wrong' ? wrong : recitation)[Number(index)];
      function gradesFor(values) {
        return item.fields.map((field, i) => String(field.answer || '').trim()
          ? gradeAnswerSmart(values[i], field.answer, {
            subject: item.subject, questionType: item.questionType, choice: item.choice, maxChoice: 'H', prompt: item.prompt
          }) : null);
      }
      form.addEventListener('submit', event => {
        event.preventDefault();
        const values = [...form.querySelectorAll('input')].map(input => input.value.trim());
        if (values.some(value => !value)) {
          form.querySelector('[data-rum-feedback]').textContent = '请先填写作答内容。';
          return;
        }
        const grades = gradesFor(values);
        const missed = grades.findIndex(grade => grade && !grade.correct);
        if (missed >= 0) {
          form.querySelector('[data-rum-feedback]').textContent = `${grades.length > 1 ? item.fields[missed].label + ' · ' : ''}${grades[missed].feedback || '请检查本题作答。'}`;
        } else if (grades.includes(null)) {
          form.querySelector('[data-rum-reference]').hidden = false;
          form.querySelector('[data-rum-feedback]').textContent = '请逐项核对已书写内容与参考答案。';
        } else {
          markPassed(form, item, false, grades.find(grade => grade.feedback)?.feedback);
        }
      });
      form.querySelector('[data-rum-hint]')?.addEventListener('click', () => {
        const reference = form.querySelector('[data-rum-reference]');
        reference.hidden = !reference.hidden;
      });
      form.querySelector('[data-rum-confirm]')?.addEventListener('click', () => {
        const values = [...form.querySelectorAll('input')].map(input => input.value.trim());
        if (values.every(Boolean) && gradesFor(values).every(grade => !grade || grade.correct)) {
          markPassed(form, item, true);
        }
      });
    });

    unlock.addEventListener('click', async () => {
      if (passed.size !== total) return;
      unlock.disabled = true;
      const message = modalRoot.querySelector('#v2RuminationSaveMessage');
      message.textContent = '正在保存核验记录…';
      try {
        const result = await window.MingshiV2Api.completeRumination({
          studentId,
          wrongQTotal: wrong.length,
          wrongQPassed: wrong.length,
          recitTotal: recitation.length,
          recitPassed: recitation.length,
          payload: {
            date: data.ruminationDate,
            wrongAnswers: wrong.map((_, index) => passed.get(`wrong-${index}`)),
            recitationAnswers: recitation.map((_, index) => passed.get(`recit-${index}`))
          }
        });
        if (!result?.unlocked) throw new Error('未能解锁，请重试。');
        modalRoot.replaceChildren();
        const store = window.MingshiV2Store;
        if (store.getState().studentId !== studentId) return;
        store.markRuminationUnlocked(result.ruminationDate || data.ruminationDate);
        window.MingshiV2App?.toast?.('已完成早读反刍核验，今日讲义与训练任务已解锁。', 'success');
        onUnlocked?.();
      } catch (error) {
        unlock.disabled = false;
        message.textContent = error.message || '核验记录未能保存，请重试。';
      }
    });

    modalRoot.querySelector('#v2RuminationTitle')?.focus();
    window.MingshiV2App?.renderMath?.(modalRoot);
  }

  async function checkAndPromptIfNeeded({ onUnlocked } = {}) {
    const store = window.MingshiV2Store;
    const state = store.getState();
    const modalRoot = document.getElementById('v2ModalRoot');
    if (opening || !store.isRuminationRequiredNow?.() || !modalRoot || modalRoot.querySelector('#v2RuminationBackdrop')) return false;

    opening = true;
    try {
      const [data, { gradeAnswerSmart }] = await Promise.all([
        window.MingshiV2Api.fetchRuminationStatus(state.studentId, 'full_time'),
        import('/public/shared/grade-answer-smart.mjs')
      ]);
      if (store.getState().studentId !== state.studentId || store.getState().activeScene !== 'full_time') return false;
      if (data.unlocked) {
        store.markRuminationUnlocked(data.ruminationDate);
        return false;
      }
      renderGate(modalRoot, data, state.studentId, onUnlocked, gradeAnswerSmart);
      return true;
    } catch (_) {
      if (store.getState().studentId !== state.studentId || store.getState().activeScene !== 'full_time') return false;
      modalRoot.innerHTML = `
        <div class="v2-modal-backdrop" id="v2RuminationBackdrop" role="alertdialog" aria-modal="true" aria-labelledby="v2RuminationErrorTitle">
          <div class="v2-modal-box"><h3 id="v2RuminationErrorTitle">早读核验暂时无法加载</h3>
            <p>请重试读取今日反刍题目。</p><button class="v2-btn v2-btn-primary" type="button" id="v2RuminationRetry">重新加载</button>
          </div>
        </div>`;
      modalRoot.querySelector('#v2RuminationRetry')?.addEventListener('click', () => {
        modalRoot.replaceChildren();
        checkAndPromptIfNeeded({ onUnlocked });
      });
      return true;
    } finally {
      opening = false;
    }
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.RuminationGate = { checkAndPromptIfNeeded };
})();

;
/* frontend/components/nine-dimensions.js */
(() => {
  'use strict';

  const RAD_LOCAL_KEY = 'mingshi_en_rad_pool';

  function loadLocalRadPool() {
    try {
      const list = JSON.parse(localStorage.getItem(RAD_LOCAL_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function saveLocalRadWord(entry) {
    try {
      const list = loadLocalRadPool().filter(x => String(x?.word || '').toLowerCase() !== String(entry.word || '').toLowerCase());
      list.unshift(entry);
      localStorage.setItem(RAD_LOCAL_KEY, JSON.stringify(list.slice(0, 60)));
    } catch (_) {}
  }

  function sanitizeInlineSvg(svg) {
    const value = String(svg || '').trim();
    if (!value || value.length >= 40000) return '';
    if (!/^<svg\b[\s\S]*<\/svg>$/.test(value)) return '';
    if (/<(?:script|foreignObject|image|use|iframe|animate|set|style)\b|<!DOCTYPE|<!ENTITY|\bon[a-z]+\s*=|\bhref\s*=|\burl\s*\(/i.test(value)) {
      return '';
    }
    return value;
  }

  function bindGlobalHandlers() {
    if (typeof document === 'undefined' || document.__jmPracticalJumpBound) return;
    document.__jmPracticalJumpBound = true;
    document.addEventListener('click', async event => {
      // 1. Junior math Drawer B jump chip
      const chip = event.target?.closest?.('[data-practical-jump-node]');
      if (chip) {
        const nodeId = chip.dataset.practicalJumpNode || '';
        const rawStage = chip.dataset.practicalJumpStage || 'junior';
        const stateStage = window.MingshiV2Store?.getState?.()?.stage;
        const stage = rawStage === 'art_culture' && stateStage === 'senior' ? 'senior' : rawStage;
        const subjectKey = chip.dataset.practicalJumpSubject || 'math';
        const qbank = window.MingshiV2Modules?.ModuleQbank;
        const jumped = typeof qbank?.jumpToNode === 'function'
          ? qbank.jumpToNode({ nodeId, stage, subjectKey })
          : (qbank?.openScope?.({ nodeId, stage, subjectKey }), true);
        if (jumped === false) {
          window.MingshiV2App?.toast?.('该考点不在当前学习范围内。');
          return;
        }
        const dialog = chip.closest('dialog') || chip.closest('[role="dialog"]');
        if (dialog && typeof dialog.close === 'function') dialog.close();
        else dialog?.querySelector?.('[data-qb-close], button')?.click?.();
        return;
      }

      // 2. English bilingual translation toggle
      const toggleZh = event.target?.closest?.('[data-en-toggle-zh]');
      if (toggleZh) {
        const panel = toggleZh.closest('[data-en-practical]');
        if (!panel) return;
        const hidden = panel.classList.toggle('en-hide-zh');
        toggleZh.textContent = hidden ? '展开逐句中英对照精译' : '切换纯英文沉浸阅读';
        return;
      }

      // 3. Highlighted word jump to 6-dim card
      const wordMark = event.target?.closest?.('[data-en-jump-word]');
      if (wordMark) {
        const panel = wordMark.closest('[data-en-practical]');
        const targetWord = String(wordMark.dataset.enJumpWord || '').toLowerCase();
        const card = [...(panel?.querySelectorAll('[data-en-vocab-word]') || [])]
          .find(el => String(el.dataset.enVocabWord || '').toLowerCase() === targetWord);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('is-pulsing');
          setTimeout(() => card.classList.remove('is-pulsing'), 1400);
        }
        return;
      }

      // 4. Thematic radiation self-test mask toggle
      const radMaskBtn = event.target?.closest?.('[data-rad-toggle-mask]');
      if (radMaskBtn) {
        const radBox = radMaskBtn.closest('[data-thematic-radiation]');
        if (!radBox) return;
        const masked = radBox.classList.toggle('is-masked');
        radBox.querySelectorAll('.en-rad-item.is-peeked').forEach(el => el.classList.remove('is-peeked'));
        radMaskBtn.textContent = masked ? '切换学习模式（显示全部释义）' : '切换遮盖释义自测模式';
        radMaskBtn.setAttribute('aria-pressed', masked ? 'true' : 'false');
        return;
      }

      // 5. Click masked radiation meaning to peek
      const radMeaning = event.target?.closest?.('.en-rad-meaning');
      if (radMeaning) {
        const radBox = radMeaning.closest('[data-thematic-radiation]');
        if (radBox?.classList.contains('is-masked')) {
          radMeaning.closest('.en-rad-item')?.classList.toggle('is-peeked');
        }
        return;
      }

      // 6. Add radiation word to today's rumination pool
      const addWordBtn = event.target?.closest?.('[data-rad-add-word]');
      if (addWordBtn) {
        const entry = {
          word: addWordBtn.dataset.radAddWord || '',
          topicLabel: addWordBtn.dataset.radTopic || '',
          meaning: addWordBtn.dataset.radMeaning || '',
          collocation: addWordBtn.dataset.radCollocation || '',
          sourceQId: addWordBtn.dataset.radSourceQid || ''
        };
        if (!entry.word) return;
        saveLocalRadWord(entry);
        addWordBtn.disabled = true;
        addWordBtn.textContent = '✓ 已加入今日反刍';
        addWordBtn.classList.add('is-added');
        try {
          if (window.MingshiV2Api?.requestJson) {
            await window.MingshiV2Api.requestJson('/api/v1/english/radiation-review', {
              method: 'POST',
              body: entry
            });
          }
          window.MingshiV2App?.toast?.(`已将「${entry.word}」加入今日词句反刍池`, 'ok');
        } catch (_) {}
      }
    });
  }

  function highlightEnText(enText, words, esc) {
    let html = esc(enText);
    const list = [...new Set(Array.isArray(words) ? words : [])].filter(Boolean).sort((a, b) => b.length - a.length);
    for (const w of list) {
      const clean = String(w).replace(/[^A-Za-z0-9 -]/g, '');
      if (!clean) continue;
      const re = new RegExp(`\\b(${clean}[a-z]*)\\b`, 'gi');
      html = html.replace(re, `<button type="button" class="en-vocab-mark" data-en-jump-word="${esc(w)}">$1</button>`);
    }
    return html;
  }

  function renderEnglishPractical(enPractical, { print = false } = {}) {
    bindGlobalHandlers();
    const esc = window.MingshiV2Api.escapeHtml;
    const rad = enPractical.thematicRadiation || {};
    const savedSet = new Set(loadLocalRadPool().map(x => String(x?.word || '').toLowerCase()));
    const sentences = Array.isArray(enPractical.sentences) ? enPractical.sentences : [];
    const vocab = Array.isArray(enPractical.vocabNetwork) ? enPractical.vocabNetwork : [];
    const syntax = Array.isArray(enPractical.syntaxDissections) ? enPractical.syntaxDissections : [];
    const qaList = Array.isArray(enPractical.questionAnalyses) ? enPractical.questionAnalyses : [];
    const openAttr = print ? ' open' : '';

    const radGroups = [
      ['话题核心动词（完形/续写高频）', rad.verbs || []],
      ['话题核心名词（阅读高频概念）', rad.nouns || []],
      ['态度与情感形副（推理推断抓手）', rad.attitudes || []],
      ['高分写作替换短语（应用文/续写套用）', rad.writingPhrases || []]
    ].filter(([, arr]) => arr.length > 0);

    return `<section class="en-practical-panel" data-en-practical aria-label="高中英语全闭环精讲">
      <div class="en-card en-card-passage" data-en-module="passage">
        <div class="en-card-head">
          <div>
            <span class="en-badge en-badge-blue">${esc(enPractical.topicLabel || '高考英语真题语篇')}</span>
            ${enPractical.title ? `<strong class="en-passage-title">${esc(enPractical.title)}</strong>` : ''}
          </div>
          <button type="button" class="en-btn-toggle" data-en-toggle-zh>切换纯英文沉浸阅读</button>
        </div>
        ${enPractical.modelEssay ? `<div class="en-essay-box">
          <div class="en-badge en-badge-teal">${esc(enPractical.modelEssay.tierLabel || '高分标杆范文')}</div>
          <pre class="en-essay-en">${esc(enPractical.modelEssay.en)}</pre>
          <div class="en-sent-zh en-essay-zh">${esc(enPractical.modelEssay.zh)}</div>
        </div>` : ''}
        ${enPractical.optionsPool ? `<div class="en-options-pool">${enPractical.optionsPool.map(op => `<div>${esc(op)}</div>`).join('')}</div>` : ''}
        ${sentences.length ? `<div class="en-sent-list">${sentences.map(s => `<div class="en-sent-row">
          <div class="en-sent-en">${highlightEnText(s.en, s.highlightWords, esc)}</div>
          <div class="en-sent-zh">${esc(s.zh)}</div>
        </div>`).join('')}</div>` : ''}
      </div>

      ${vocab.length ? `<div class="en-card" data-en-module="vocab">
        <h5 class="en-card-title">六维核心词汇网络（共 ${vocab.length} 词 · 人教版页码溯源）</h5>
        <div class="en-vocab-grid">${vocab.map(v => `<article class="en-vocab-card" data-en-vocab-word="${esc(v.word)}">
          <div class="en-vocab-top">
            <div><strong class="en-vocab-word">${esc(v.word)}</strong> <span class="en-vocab-phon">${esc(v.phonetic || '')}</span></div>
            <span class="en-badge en-badge-blue">${esc(v.textbookRef || '人教版高中英语')}</span>
          </div>
          <div class="en-vocab-dims">
            <div><strong>① 多性与熟义：</strong>${esc(v.polysemyAndPos || '')}</div>
            <div><strong>② 词性派生：</strong>${esc(v.wordFamily || '')}</div>
            <div class="en-vocab-mnemonic"><strong>③ 形似辨析：</strong>${esc(v.confusable?.pairs || '')} <em>(${esc(v.confusable?.mnemonic || '')})</em></div>
            <div><strong>④ 近义替换：</strong>${esc(v.synonyms || '')}</div>
            <div><strong>⑤ 反义词：</strong>${esc(v.antonyms || '')}</div>
            <div><strong>⑥ 高频搭配：</strong>${esc(v.collocations || '')}</div>
          </div>
        </article>`).join('')}</div>
      </div>` : ''}

      ${radGroups.length ? `<div class="en-card en-rad-card" data-thematic-radiation data-topic-key="${esc(rad.topicKey || '')}">
        <div class="en-card-head">
          <div>
            <span class="en-badge en-badge-teal">主题辐射词汇学习（${esc(rad.topicLabel || '')} · ${Number(rad.totalCount || 0)} 项）</span>
            <p class="en-rad-desc">${esc(rad.summary || '')}</p>
          </div>
          <button type="button" class="en-btn-toggle en-btn-mask" data-rad-toggle-mask aria-pressed="false">切换遮盖释义自测模式</button>
        </div>
        <div class="en-rad-groups">${radGroups.map(([groupTitle, list]) => `<section class="en-rad-group">
          <h6>${esc(groupTitle)}</h6>
          <ul class="en-rad-list">${list.map(item => {
            const label = item.word || item.phrase || '';
            const meaning = item.meaning || '';
            const collocation = item.collocation || item.usage || '';
            const added = savedSet.has(label.toLowerCase());
            return `<li class="en-rad-item">
              <div class="en-rad-main">
                <div class="en-rad-term">
                  <strong>${esc(label)}</strong>
                  ${item.phonetic ? `<span class="en-vocab-phon">${esc(item.phonetic)}</span>` : ''}
                </div>
                <div class="en-rad-meaning" title="自测模式下点击可查看释义">${esc(meaning)}</div>
                ${collocation ? `<div class="en-rad-colloc">搭配/用法：${esc(collocation)}</div>` : ''}
              </div>
              <button type="button" class="en-rad-add${added ? ' is-added' : ''}" data-rad-add-word="${esc(label)}"
                data-rad-topic="${esc(rad.topicLabel || '')}" data-rad-meaning="${esc(meaning)}"
                data-rad-collocation="${esc(collocation)}" data-rad-source-qid="${esc(enPractical.qId || '')}"
                ${added ? 'disabled' : ''}>${added ? '✓ 已加入今日反刍' : '+ 加入今日反刍'}</button>
            </li>`;
          }).join('')}</ul>
        </section>`).join('')}</div>
      </div>` : ''}

      ${syntax.length ? `<div class="en-card" data-en-module="syntax">
        <h5 class="en-card-title">长难句语法解剖（共 ${syntax.length} 句 · 映射高考语法填空）</h5>
        <div class="en-syn-legend"><span class="en-seg-trunk">蓝色实底 = 句子主干</span><span class="en-seg-modifier">琥珀底虚线 = 修饰成分</span></div>
        ${syntax.map((syn, idx) => `<div class="en-syn-item">
          <div class="en-syn-visual"><strong>句 ${idx + 1}：</strong>${(syn.segments || []).map(seg =>
            `<span class="${seg.role === 'trunk' ? 'en-seg-trunk' : 'en-seg-modifier'}" title="${esc(seg.label || '')}">${esc(seg.text)}</span>`
          ).join(' ')}</div>
          <div class="en-syn-meta">
            <div><strong>译文：</strong>${esc(syn.zh || '')}</div>
            <div><strong>主干提取：</strong><code>${esc(syn.trunkSummary || '')}</code></div>
            <div class="en-syn-point">${esc(syn.gaokaoGrammarPoint || '')}</div>
            ${syn.miniDrill?.prompt ? `<details${openAttr}><summary>即时考点核验：${esc(syn.miniDrill.prompt)}</summary>
              <p class="en-syn-drill-ans"><strong>答案：</strong>${esc(syn.miniDrill.answer)} ｜ ${esc(syn.miniDrill.tip || '')}</p>
            </details>` : ''}
          </div>
        </div>`).join('')}
      </div>` : ''}

      ${qaList.length ? `<div class="en-card" data-en-module="questions">
        <h5 class="en-card-title">小题得分拆解与避坑指南（共 ${qaList.length} 题）</h5>
        ${qaList.map(q => `<div class="en-qa-item">
          <div class="en-qa-head">
            <strong>第 ${esc(q.qNo)} 题</strong>
            <span class="en-badge en-badge-blue">${esc(q.typeTag || '')}</span>
            ${q.answer ? `<span class="en-badge en-badge-teal">答案：${esc(q.answer)}</span>` : ''}
          </div>
          ${q.evidenceQuote ? `<div class="en-qa-line"><strong>原文定位：</strong>${esc(q.evidenceQuote)}</div>` : ''}
          ${q.paraphraseMap ? `<div class="en-qa-line"><strong>同义/逻辑转换：</strong>${esc(q.paraphraseMap)}</div>` : ''}
          ${q.distractors ? `<div class="en-qa-trap"><strong>干扰与避坑：</strong>${esc(q.distractors)}</div>` : ''}
        </div>`).join('')}
      </div>` : ''}
    </section>`;
  }

  function renderPractical(practical, { print = false } = {}) {
    const esc = window.MingshiV2Api.escapeHtml;
    const m1 = practical.module1 || {};
    const m2 = practical.module2 || {};
    const m3 = practical.module3 || {};
    const m4 = practical.module4 || {};
    const drawers = practical.drawers || {};

    const formulas = Array.isArray(m1.formulas) ? m1.formulas : [];
    const cues = Array.isArray(m2.cues) ? m2.cues : [];
    const diag = m2.processDiagram || {};
    const inlineSvg = sanitizeInlineSvg(diag.svg);
    const steps = Array.isArray(m3.steps) ? m3.steps : [];
    const pitfalls = Array.isArray(m4.pitfalls) ? m4.pitfalls : [];
    const teacherNote = String(m4.teacherNote || '').trim();
    const variant = drawers.variant || null;
    const relatedNodes = Array.isArray(drawers.relatedNodes) ? drawers.relatedNodes : [];

    bindGlobalHandlers();

    const openAttr = print ? ' open' : '';
    return `<section class="jm-practical-panel" aria-label="初中数学实战解析" data-practical-explanation="junior_math">
      <div class="jm-card jm-card-origin" data-practical-module="1">
        <div class="jm-origin-head">
          <span class="jm-badge jm-badge-blue">教材溯源</span>
          <span class="jm-textbook-coord">${esc(m1.textbookCoord || '人教版初中数学')}</span>
        </div>
        ${formulas.length ? `<ul class="jm-formula-list">${formulas.map(item => `<li>
          <strong>${esc(item.name || '核心公式')}：</strong><span class="jm-formula-expr">${esc(item.formula || '')}</span>
          ${item.condition ? `<span class="jm-formula-cond">（${esc(item.condition)}）</span>` : ''}
        </li>`).join('')}</ul>` : ''}
      </div>

      <div class="jm-card jm-card-visual" data-practical-module="2">
        <h5 class="jm-card-title">破题抓手与【解析过程图解】</h5>
        ${cues.length ? `<ul class="jm-cue-list">${cues.map(cue => `<li>
          <span class="jm-cue-trigger">看到「${esc(String(cue.trigger || '').replace(/^看到[「【]?|[」】]$/g, ''))}」</span>
          <span class="jm-cue-arrow">→</span>
          <span class="jm-cue-action">${esc(cue.action)}</span>
        </li>`).join('')}</ul>` : ''}
        ${inlineSvg ? `<figure class="jm-diagram-box" data-diagram-kind="${esc(diag.kind || 'diagram')}">
          <div class="jm-diagram-stage">${inlineSvg}</div>
          ${diag.caption ? `<figcaption class="jm-diagram-caption">${esc(diag.caption)}</figcaption>` : ''}
        </figure>` : ''}
      </div>

      <div class="jm-card jm-card-steps" data-practical-module="3">
        <h5 class="jm-card-title">满分规范步骤（含中考采分点）</h5>
        ${steps.length ? `<ol class="jm-step-list">${steps.map(step => `<li class="jm-step-row">
          <div class="jm-step-main">
            <span class="jm-step-no">（${esc(step.index)}）</span>
            <span class="jm-step-body">${step.title ? `<strong>${esc(step.title)}：</strong>` : ''}${esc(step.text)}</span>
          </div>
          ${step.scoreLabel ? `<span class="jm-score-badge">${esc(step.scoreLabel)}</span>` : ''}
        </li>`).join('')}</ol>` : ''}
        ${m3.shortcut ? `<details class="jm-shortcut-box" data-extra-method${openAttr}>
          <summary>一题多解（${esc(m3.shortcut.title || '巧解')}）</summary>
          <span>${esc(m3.shortcut.body)}</span>
        </details>` : ''}
      </div>

      <div class="jm-card jm-card-warning" data-practical-module="4">
        <h5 class="jm-card-title">易错红线与老师微笔记</h5>
        ${pitfalls.length ? `<ul class="jm-pitfall-list">${pitfalls.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
        ${teacherNote ? `<p class="jm-teacher-note"><strong>老师微笔记：</strong>${esc(teacherNote)}</p>` : ''}
      </div>

      ${variant ? `<details class="jm-drawer jm-drawer-variant" data-practical-drawer="variant"${openAttr}>
        <summary>趁热打铁：同源变式过关练</summary>
        <div class="jm-drawer-body">
          <p class="jm-variant-stem">${esc(variant.stem)}</p>
          ${variant.hint ? `<p class="jm-variant-hint"><strong>破题提示：</strong>${esc(variant.hint)}</p>` : ''}
          ${variant.answer ? `<details class="jm-variant-reveal"${openAttr}>
            <summary class="jm-reveal-btn">核对答案与过程</summary>
            <div class="jm-variant-answer">${esc(variant.answer)}</div>
          </details>` : ''}
        </div>
      </details>` : ''}

      ${relatedNodes.length ? `<details class="jm-drawer jm-drawer-links" data-practical-drawer="links"${openAttr}>
        <summary>知识关联与前置地基（${relatedNodes.length}）</summary>
        <div class="jm-drawer-body">
          <div class="jm-link-chips">${relatedNodes.map(node => `<button type="button" class="jm-link-chip"
            data-practical-jump-node="${esc(node.nodeId)}"
            data-practical-jump-stage="${esc(node.stage || 'junior')}"
            data-practical-jump-subject="${esc(node.subjectKey || 'math')}"
            title="${esc(node.reason || node.nodeTitle)}">
            <span class="jm-chip-rel">${esc(node.relationType)}</span>
            <span class="jm-chip-title">${esc(node.nodeTitle)}</span>
          </button>`).join('')}</div>
        </div>
      </details>` : ''}
    </section>`;
  }

  // Preserve the printed sequence and the original section boundaries.
  // Moving between reading levels never copies solution text or changes a grade.
  const readingLevels={start:[2,5],method:[1,2,3,5,6],extend:[4,7,8,9],all:[1,2,3,4,5,6,7,8,9]};
  function connectLevels(){
    if(typeof document==='undefined'||document.__nineReading)return;
    document.__nineReading=true;
    document.addEventListener('click',event=>{
      const key=event.target.closest?.('[data-reading-level]');
      const panel=key?.closest('[data-nine-dimensions]');
      const level=key?.dataset.readingLevel;
      if(!panel||!Object.hasOwn(readingLevels,level))return;
      for(const button of panel.querySelectorAll('[data-reading-level]')){
        button.setAttribute('aria-pressed',String(button===key));
      }
      for(const part of panel.querySelectorAll('[data-study-dimension]')){
        part.open=readingLevels[level].includes(Number(part.dataset.studyDimension));
      }
      panel.querySelector('[data-reading-tip]').textContent={
        start:'读完题意，遮住步骤，独立写下第一行。',
        method:'对照题设条件检查用到的公式，再核对易错点。',
        extend:'换一个条件做变式，再解释原方法是否仍然成立。',
        all:'按原顺序展开了九个维度，可逐项折叠。'
      }[level];
    });
    let saved=[];
    window.addEventListener?.('beforeprint',()=>{
      if(saved.length)return;
      saved=[...document.querySelectorAll('[data-nine-dimensions] details:not([open])')];
      for(const entry of saved)entry.open=true;
    });
    window.addEventListener?.('afterprint',()=>{
      for(const entry of saved)entry.open=false;
      saved=[];
    });
  }

  function renderNineLegacy(sections, { print = false } = {}) {
    if (!Array.isArray(sections) || sections.length !== 9) return '';
    const dimensions = sections.map(section => {
      const heading = String(section?.heading || '').replace(/名师/g, '老师').trim();
      const dimension = Number(section?.dimension || heading.match(/^第\s*([1-9])\s*维/)?.[1]);
      return { dimension, heading, body: String(section?.body || '').trim() };
    });
    if (dimensions.some((section, index) => section.dimension !== index + 1 || !section.heading || !section.body)) return '';

    const esc = window.MingshiV2Api.escapeHtml;
    if(!print)connectLevels();
    return `<section class="nine-dimensions-panel" aria-label="九维完整解析" data-nine-dimensions>
      <h4>九维完整解析</h4>
      ${print?'':`<div class="study-levels no-print" role="group" aria-label="选择阅读层次">
        <button type="button" data-reading-level="start" aria-pressed="true">题意与步骤</button>
        <button type="button" data-reading-level="method" aria-pressed="false">方法与易错点</button>
        <button type="button" data-reading-level="extend" aria-pressed="false">多解与变式</button>
        <button type="button" data-reading-level="all" aria-pressed="false">全部展开</button>
      </div><p data-reading-tip class="no-print" role="status">读完题意，遮住步骤，独立写下第一行。</p>`}
      ${dimensions.map(({dimension,heading,body})=>`<details class="nine-dimension${dimension===9?' nine-micro-note':''}" data-study-dimension="${dimension}"${print||readingLevels.start.includes(dimension)?' open':''}>
        <summary>${esc(heading)}</summary><p>${esc(body)}</p></details>`).join('')}
    </section>`;
  }

  function renderStructuredStudy(study, print) {
    const entries=Array.isArray(study.sections)?study.sections.filter(section=>section?.heading&&section?.body):[];
    if(!entries.length)return '';
    const esc=window.MingshiV2Api.escapeHtml;
    const badge=String(study.badge || '实战解析');
    const physics = study.juniorPhysics || study.kind === 'senior_physics';
    const figures = study.juniorPhysics
      ? [{ svg: study.juniorPracticeSvg, alt: '初中物理过程示意图', section: 1 }]
      : study.processFigures || [];
    return `<section class="nine-dimensions-panel" aria-label="${esc(badge)}" data-structured-study="${esc(study.kind)}"${physics ? ' data-physics-practical' : ''}>
      <h4>${esc(badge)}</h4>
      ${study.kind === 'senior_physics' && study.textbookRef ? `<p class="qb-source">${esc(study.textbookRef)}</p>` : ''}
      ${entries.map(({heading,body},index)=>{
        const folded=physics ? index>=4 : /拔尖|保底.*范文|长难句|每日双向/.test(heading);
        const pictures = figures.filter(figure => figure.section === index).map(renderProcessFigure).join('');
        const content = `${pictures}<p>${esc(body)}</p>`;
        return folded ? `<details class="nine-dimension"${print ? ' open' : ''}><summary>${esc(heading)}</summary>${content}</details>`
          : `<section class="nine-dimension"><h5>${esc(heading)}</h5>${content}</section>`;
      }).join('')}
    </section>`;
  }

  function renderProcessFigure(figure) {
    const svg = String(figure?.svg || '').trim();
    if (!sanitizeInlineSvg(svg.replace(/url\(\s*#[a-z0-9_-]+\s*\)/gi, 'none'))) return '';
    const esc = window.MingshiV2Api.escapeHtml;
    return `<figure class="jm-process-figure"><img class="qb-figure" style="max-width:100%;height:auto" alt="${esc(figure.alt || '解题过程示意图')}" src="data:image/svg+xml,${esc(encodeURIComponent(svg.toWellFormed()))}"></figure>`;
  }

  function render(question, { print = false } = {}) {
    const practical = question?.deepStudy?.practical;
    if (practical && typeof practical === 'object' && practical.module1) {
      return renderPractical(practical, { print });
    }
    const enPractical = question?.deepStudy?.enPractical;
    if (enPractical && typeof enPractical === 'object' && (enPractical.thematicRadiation || enPractical.vocabNetwork?.length)) {
      return renderEnglishPractical(enPractical, { print });
    }
    if (['cn_hubei_dual_track','junior_study','senior_physics'].includes(question?.deepStudy?.kind)) return renderStructuredStudy(question.deepStudy,print);
    return renderNineLegacy(question?.deepStudy?.sections, { print });
  }

  window.MingshiV2NineDimensions = { render, renderPractical, renderEnglishPractical, renderProcessFigure };
})();

;
/* frontend/components/english-daily-pass.js */
(() => {
  'use strict';

  const esc = v => window.MingshiV2Api.escapeHtml(v);
  const RAD_LOCAL_KEY = 'mingshi_en_rad_pool';
  const hwPads = new Map();

  function loadLocalRadPool() {
    try {
      const list = JSON.parse(localStorage.getItem(RAD_LOCAL_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }

  function scoreTranslation(item, answerText) {
    const clean = String(answerText || '').trim().toLowerCase();
    const matched = [];
    const missed = [];
    for (const kp of (item.keyPoints || [])) {
      if ((kp.patterns || []).some(p => clean.includes(p.toLowerCase()))) matched.push(kp.label);
      else missed.push(kp.label);
    }
    return { score: matched.length, max: (item.keyPoints || []).length, matched, missed };
  }

  function renderPanel(host, { dayType = 'A' } = {}) {
    if (!host?.isConnected) return;
    host.innerHTML = '<section class="v2-card"><p role="status">正在加载今日英语四项强制过关包（A/B日轮换）…</p></section>';

    window.MingshiV2Api.requestJson(`/api/v1/english/daily-pass?day=${dayType}`).then(data => {
      if (!host.isConnected) return;
      const localExtra = loadLocalRadPool();
      const existingSet = new Set((data.vocabCore25 || []).map(x => String(x.word || '').toLowerCase()));
      const merged25 = [...(data.vocabCore25 || [])];
      for (const extra of localExtra) {
        if (merged25.length >= 25) break;
        if (!existingSet.has(String(extra.word || '').toLowerCase())) {
          existingSet.add(String(extra.word || '').toLowerCase());
          merged25.unshift({
            index: 0,
            word: extra.word,
            phonetic: '',
            textbookRef: `辐射反刍池 · ${extra.topicLabel || ''}`,
            meaningShort: extra.meaning || '话题核心词',
            collocations: extra.collocation || '',
            choices: [extra.meaning || '话题核心词', '无关干扰释义', '否定对比义', '动作相反义'],
            correctChoice: extra.meaning || '话题核心词'
          });
        }
      }
      const vocabList = merged25.slice(0, 25).map((item, i) => ({ ...item, index: i + 1 }));
      const pack = data.dailyScorePack || { totalScore: 40, passages: [] };

      host.innerHTML = `<section class="v2-card" data-en-daily-pass>
        <div class="scene-card-head" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <h2>${esc(data.title || '今日英语四项强制过关包')}</h2>
            <p class="scene-hint">含已加入的主题辐射反刍词（当前共 ${vocabList.length} 核心词 + ${(data.confusableDerived10 || []).length} 形似派生组 + 5 句翻译 + ${pack.totalScore} 分题型包）</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="v2-btn v2-btn-sm ${data.dayType === 'A' ? 'v2-btn-primary' : ''}" data-en-day-switch="A">A日包 (40分)</button>
            <button type="button" class="v2-btn v2-btn-sm ${data.dayType === 'B' ? 'v2-btn-primary' : ''}" data-en-day-switch="B">B日包 (42.5分)</button>
          </div>
        </div>

        <details class="v2-question-card" open>
          <summary><strong>① 25 个核心词（含辐射词）+ 10 组形似/派生词双向闯关</strong></summary>
          <div class="en-vocab-grid" style="margin-top:8px;">
            ${vocabList.map(v => `<div class="en-vocab-card" data-en-v25="${v.index}">
              <div><strong>${v.index}. ${esc(v.word)}</strong> <span class="en-vocab-phon">${esc(v.textbookRef || '')}</span></div>
              <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;">
                ${(v.choices || []).map(ch => `<button type="button" class="v2-btn v2-btn-sm" data-en-pick-v25="${v.index}" data-choice="${esc(ch)}">${esc(ch)}</button>`).join('')}
              </div>
              <p class="scene-hint" data-en-fb-v25="${v.index}"></p>
            </div>`).join('')}
          </div>
          <h4 style="margin:12px 0 6px;">形似/派生词辨析（10 组）</h4>
          <div class="en-vocab-grid">
            ${(data.confusableDerived10 || []).map(c => `<div class="en-vocab-card" data-en-c10="${c.index}">
              <div><strong>${esc(c.prompt)}</strong></div>
              <p style="font-size:12.5px;margin:4px 0;">${esc(c.drillSentence)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${(c.options || []).map(op => `<button type="button" class="v2-btn v2-btn-sm" data-en-pick-c10="${c.index}" data-choice="${esc(op)}">${esc(op)}</button>`).join('')}
              </div>
              <p class="scene-hint" data-en-fb-c10="${c.index}"></p>
            </div>`).join('')}
          </div>
        </details>

        <details class="v2-question-card" style="margin-top:10px;">
          <summary><strong>② 3 句英译汉 + 2 句汉译英（支持键盘输入与手写板自动判分）</strong></summary>
          <div style="margin-top:8px;display:flex;flex-direction:column;gap:10px;">
            ${(data.translation5 || []).map(t => `<div class="en-vocab-card" data-en-trans="${t.index}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="en-badge en-badge-blue">${esc(t.directionLabel)}</span>
                <button type="button" class="v2-btn v2-btn-sm" data-en-toggle-hw="${t.index}">手写板</button>
              </div>
              <p style="font-weight:700;margin:6px 0;">${esc(t.source)}</p>
              <textarea class="v2-input" rows="2" data-en-trans-input="${t.index}" placeholder="输入译文核对主干采分点"></textarea>
              <div class="v2-hw-canvas-wrap hidden" data-en-hw-wrap="${t.index}" data-hw-wrap data-hw-empty="1" style="margin:6px 0;">
                <canvas class="v2-hw-canvas" data-en-hw-canvas="${t.index}" data-hw-canvas></canvas>
              </div>
              <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-en-grade-trans="${t.index}">零 AI 自动判分</button>
              <div class="scene-hint" data-en-trans-res="${t.index}" style="margin-top:4px;"></div>
            </div>`).join('')}
          </div>
        </details>

        <details class="v2-question-card" style="margin-top:10px;">
          <summary><strong>③ ${esc(pack.dayType || 'A')} 日轮换 ${pack.totalScore} 分高考题型每日得分训练包</strong></summary>
          <div style="margin-top:8px;">
            ${(pack.passages || []).map(u => `<div class="en-card" style="margin-bottom:10px;">
              <h4>${esc(u.title)}（${u.scoreTotal} 分）</h4>
              ${(u.sentences || []).map(s => `<p style="margin:0 0 4px;">${esc(s.en)}</p>`).join('')}
              ${(u.questions || []).map(q => `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #e2e8f0;">
                <div><strong>${esc(q.stem || '')}</strong></div>
                ${q.options?.length ? `<div style="display:flex;gap:10px;flex-wrap:wrap;">${q.options.map(op => `<label><input type="radio" name="enp_${u.id}_${q.qNo}" value="${esc(op.trim()[0])}" data-enp-q="${u.id}_${q.qNo}"> ${esc(op)}</label>`).join('')}</div>` : `<input class="v2-input" style="max-width:180px;" data-enp-q="${u.id}_${q.qNo}" placeholder="填空答案">`}
              </div>`).join('')}
            </div>`).join('')}
            <button type="button" class="v2-btn v2-btn-primary" data-en-submit-pack>交卷自动计分（满分 ${pack.totalScore} 分）</button>
            <p role="status" data-en-pack-status style="margin-top:6px;"></p>
          </div>
        </details>

        <section style="margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;">
          <h4 style="margin:0 0 8px;">基础一般学生 · 四阶段 2 小时面授课阶梯讲义（含主题辐射词汇表 .docx）</h4>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(data.lessonLadder || []).map(l => `<a class="v2-btn v2-btn-sm" href="/api/v1/english/lesson-handout-docx?stage=${l.stage}" target="_blank" rel="noopener">下载${esc(l.title.split('：')[0])}讲义 (.docx)</a>`).join('')}
          </div>
        </section>
      </section>`;

      host.querySelectorAll('[data-en-day-switch]').forEach(btn => btn.addEventListener('click', () => {
        renderPanel(host, { dayType: btn.dataset.enDaySwitch });
      }));
      host.querySelectorAll('[data-en-pick-v25]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enPickV25);
        const item = vocabList.find(x => x.index === idx);
        const fb = host.querySelector(`[data-en-fb-v25="${idx}"]`);
        if (fb && item) fb.textContent = btn.dataset.choice === item.correctChoice ? '掌握！' : `正解：${item.correctChoice}`;
      }));
      host.querySelectorAll('[data-en-pick-c10]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enPickC10);
        const item = (data.confusableDerived10 || []).find(x => x.index === idx);
        const fb = host.querySelector(`[data-en-fb-c10="${idx}"]`);
        if (fb && item) fb.textContent = `${btn.dataset.choice.toLowerCase() === item.answer.toLowerCase() ? '正确' : `正解：${item.answer}`} ｜ 口诀：${item.mnemonic}`;
      }));
      host.querySelectorAll('[data-en-toggle-hw]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enToggleHw);
        const wrap = host.querySelector(`[data-en-hw-wrap="${idx}"]`);
        if (!wrap) return;
        wrap.classList.toggle('hidden');
        if (!wrap.classList.contains('hidden') && !hwPads.has(idx) && window.MingshiHandwritingPad) {
          hwPads.set(idx, window.MingshiHandwritingPad.mount(wrap.querySelector('canvas')));
        }
      }));
      host.querySelectorAll('[data-en-grade-trans]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.enGradeTrans);
        const item = (data.translation5 || []).find(x => x.index === idx);
        const input = host.querySelector(`[data-en-trans-input="${idx}"]`);
        const res = host.querySelector(`[data-en-trans-res="${idx}"]`);
        if (!item || !res) return;
        const graded = scoreTranslation(item, input?.value || '');
        res.innerHTML = `<strong>命中 ${graded.score} / ${graded.max} 个采分点</strong>（待补：${esc(graded.missed.join('、') || '无')}）<br>参考：${esc(item.reference)}`;
      }));
      host.querySelector('[data-en-submit-pack]')?.addEventListener('click', () => {
        let earned = 0;
        for (const u of (pack.passages || [])) {
          for (const q of (u.questions || [])) {
            const key = `${u.id}_${q.qNo}`;
            const val = u.sectionKey === 'grammar_cloze'
              ? String(host.querySelector(`input[data-enp-q="${key}"]`)?.value || '').trim().toLowerCase()
              : String(host.querySelector(`input[data-enp-q="${key}"]:checked`)?.value || '').trim().toUpperCase();
            if (u.sectionKey === 'grammar_cloze') {
              if (val && String(q.answer).split('/').map(s => s.trim().toLowerCase()).includes(val)) earned += q.score;
            } else if (val === String(q.answer).trim().toUpperCase()) {
              earned += q.score;
            }
          }
        }
        const status = host.querySelector('[data-en-pack-status]');
        if (status) status.textContent = `本日 ${pack.dayType} 包得分：${earned} / ${pack.totalScore} 分`;
      });
    }).catch(err => {
      if (host.isConnected) host.innerHTML = `<section class="v2-card"><p role="alert">${esc(err.message || '英语过关包加载失败')}</p></section>`;
    });
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.EnglishDailyPass = { render: renderPanel };
})();

;
/* frontend/components/art-foundation.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const esc = value => api().escapeHtml(value);
  const knowledgeLabel = '查看秒懂知识卡与答题模板';

  function canRead(state, node) {
    return Boolean(node?.nodeId && node.subjectKey && !state.scenePreview && api().isLoggedIn());
  }

  function comparisonMarkup(comparison) {
    const rows = Array.isArray(comparison) ? comparison : [comparison];
    return rows.flatMap(row => {
      if (typeof row === 'string' && row) return `<dt>易错提醒</dt><dd>${esc(row)}</dd>`;
      if (!row || typeof row !== 'object') return [];
      return [['正确理解', row.correct], ['常见错法', row.trap]]
        .filter(([, value]) => typeof value === 'string' && value)
        .map(([label, value]) => `<dt>${label}</dt><dd>${esc(value)}</dd>`);
    }).join('');
  }

  function cardMarkup(card, index) {
    const reference = /^https:\/\//i.test(card.textbookUrl || '') && card.textbookRef
      ? `<a href="${esc(card.textbookUrl)}" target="_blank" rel="noopener noreferrer">${esc(card.textbookRef)}</a>` : esc(card.textbookRef);
    const comparison = comparisonMarkup(card.comparison);
    const diagram = /^\s*<svg(?:\s|>)/i.test(card.diagramSvg || '') ? card.diagramSvg : '';
    return `<article class="v2-card art-knowledge-entry">
      <h3>${esc(card.title)}</h3>${reference ? `<p class="art-knowledge-reference textbook-source-badge">${reference}</p>` : ''}
      ${card.definition ? `<p class="art-knowledge-text">${esc(card.definition)}</p>` : ''}
      ${card.template ? `<h4>公式与答题模板</h4><p class="art-knowledge-text">${esc(card.template)}</p>` : ''}
      ${diagram ? `<img alt="${esc(card.title)}图解" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(diagram.toWellFormed())}">` : ''}
      ${comparison ? `<h4>常见陷阱</h4><dl class="art-knowledge-compare">${comparison}</dl>` : ''}
      <button type="button" class="v2-btn v2-btn-sm" data-knowledge-practice="${index}">练习该考点变式</button>
      <span data-foundation-copy="${index}"></span>
      <details data-foundation-feedback="${index}"><summary>个人笔记与勘误</summary><div data-foundation-feedback-body></div></details>
    </article>`;
  }

  function openKnowledge({ nodeId, nodeTitle, subjectKey, stage, opener }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'art-knowledge-dialog';
    dialog.setAttribute('aria-labelledby', 'artKnowledgeTitle');
    dialog.innerHTML = `<header class="art-knowledge-toolbar"><div><h2 id="artKnowledgeTitle">秒懂知识卡与答题模板</h2>
      <p>${esc(nodeTitle || store().getSubjectShortLabel(stage, subjectKey))}</p></div>
      <button type="button" class="v2-btn v2-btn-sm" data-knowledge-close>关闭</button></header>
      <form class="v2-filter-row" data-knowledge-search><label>本学科搜索 <input type="search" name="q" class="v2-input" maxlength="80" placeholder="考点、公式或题型"></label>
        <button type="submit" class="v2-btn v2-btn-sm">查找知识卡</button></form>
      <p role="status" data-knowledge-status></p><div data-knowledge-results></div>`;
    document.body.append(dialog);
    const status = dialog.querySelector('[data-knowledge-status]');
    const results = dialog.querySelector('[data-knowledge-results]');
    let request = 0;
    async function load(route, params) {
      const current = ++request;
      results.replaceChildren();
      status.textContent = '正在查找知识卡…';
      try {
        const data = await api().requestJson(`/api/v1/knowledge/${route}?${new URLSearchParams({ ...params, ...(stage ? { stage } : {}) })}`);
        if (!dialog.open || current !== request) return;
        const cards = data.cards || [];
        status.textContent = cards.length ? (data.match === 'chapter' ? '以下是同章节的关联知识卡。' : `${cards.length} 张知识卡`) : '暂未找到知识卡，可按考点名称或题型继续搜索。';
        results.innerHTML = cards.map(cardMarkup).join('');
        const links = window.CommandPalette;
        results.querySelectorAll('[data-foundation-copy]').forEach(host => {
          const card = cards[Number(host.dataset.foundationCopy)];
          if (!links || !card.id) return;
          host.append(links.copyButton(() => links.urlWith({
            band: stage || store().getState().stage, sub: card.subjectKey, node: card.nodeId, card: card.id
          }, '/knowledge').href));
        });
        results.querySelectorAll('[data-foundation-feedback]').forEach(details => details.addEventListener('toggle', () => {
          const card = cards[Number(details.dataset.foundationFeedback)];
          if (details.open && card.id) window.ContentFeedback?.mount(details.querySelector('[data-foundation-feedback-body]'), { type: 'card', id: card.id });
        }));
        results.querySelectorAll('[data-knowledge-practice]').forEach(button => button.addEventListener('click', () => {
          const card = cards[Number(button.dataset.knowledgePractice)];
          dialog.close();
          window.MingshiV2Modules.ModuleQbank.openScope({ stage: stage || store().getState().stage, subjectKey: card.subjectKey, nodeId: card.nodeId, preferVariants: true });
        }));
      } catch (error) {
        if (dialog.open && current === request) status.textContent = error.message || '知识卡暂时无法读取。';
      }
    }
    dialog.querySelector('[data-knowledge-close]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-knowledge-search]').addEventListener('submit', event => {
      event.preventDefault();
      void load('search', { subjectKey, q: new FormData(event.currentTarget).get('q') });
    });
    dialog.addEventListener('close', () => { dialog.remove(); if (opener?.isConnected) opener.focus(); }, { once: true });
    dialog.showModal();
    void load('by-node', { nodeId });
  }

  function artMembershipSubject(state) {
    const session = api().getSessionAuth?.();
    if (!session?.scopedMembership) return '';
    const subjects = (session.subscriptions || []).filter(item => item.allowedBand === 'art' && item.scopeType === 'single_subject')
      .map(item => item.allowedSubject).filter(Boolean);
    return subjects.includes(state.selectedSubject) ? state.selectedSubject : subjects[0] || '';
  }

  async function mountPack(host, state, subjectKey = '') {
    const artSubject = artMembershipSubject(state);
    if (state.scenePreview || !api().isLoggedIn() || (!artSubject && !['art_full', 'senior_burst'].includes(state.sceneCategory))) return;
    const stage = artSubject ? 'art_culture' : state.stage;
    try {
      const params = new URLSearchParams({ stage, subjectKey: artSubject || subjectKey });
      const pack = await api().requestJson(`/api/v1/art-foundation/today?${params}`);
      if (!pack.active || !host.isConnected) return;
      host.innerHTML = `<section class="v2-card art-foundation-pack">
        <h2 class="v2-card-title">前 3 周低起点保底专项包</h2>
        <p>第 ${esc(pack.day)} / 21 天 · ${pack.basis === 'scaled_subject' ? '单科分差按满分折算至 750 分制' : '按六科实际分差'} ${esc(pack.gap)} 分</p>
        ${pack.rest ? '<p>今天是周一休整日，下一学习日继续基础训练。</p>' : `<ul class="scene-node-list">${pack.assignments.map(row => `<li>
          <div><strong>${esc(store().getSubjectShortLabel(stage, row.subjectKey))}</strong>
          <span>累计答对 ${esc(row.solved)} / ${esc(row.total)} 道${row.assigned.length ? ` · 今日推荐 ${row.assigned.length} 道` : ''}</span>
          ${row.assigned.length ? `<span>${esc(row.assigned.map(item => item.topic).join('、'))}</span>` : ''}</div>
          ${row.assigned.length ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-foundation-subject="${esc(row.subjectKey)}">练习今日基础题</button>` : '<span>今日任务已完成或基础题已达标</span>'}</li>`).join('')}</ul>`}
      </section>`;
      host.querySelectorAll('[data-foundation-subject]').forEach(button => button.addEventListener('click', () => {
        const row = pack.assignments.find(item => item.subjectKey === button.dataset.foundationSubject);
        window.MingshiV2Modules.ModuleQbank.openScope({ stage, subjectKey: row.subjectKey,
          questionIds: row.assigned.map(item => item.questionId) });
      }));
    } catch (error) {
      if (host.isConnected) host.textContent = '低起点专项暂时无法读取，重新进入本页可重试。';
    }
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.ArtFoundation = { canRead, knowledgeLabel, openKnowledge, artMembershipSubject, mountPack };
})();

;
/* frontend/components/voice-input.js */
(() => {
  'use strict';

  const fallback = '当前浏览器暂不支持网页语音，请点键盘麦克风口述';
  const messages = {
    'not-allowed': '请允许浏览器使用麦克风，或改用键盘麦克风口述。',
    'service-not-allowed': '浏览器未允许本机识别，请检查权限或改用键盘麦克风。',
    'audio-capture': '未找到可用麦克风，请检查设备和权限。',
    'no-speech': '没有听清，请靠近麦克风重试，或改用键盘麦克风。',
    network: '语音服务连接失败，请改用键盘麦克风口述。',
    'language-not-supported': '本机暂不支持中文识别，请点键盘麦克风口述。'
  };
  const retry = '语音录入未能启动，请重试或改用键盘麦克风。';
  const lang = 'zh-CN';
  let active = null;

  function finish(session, message = '', stop = true) {
    if (!session || session !== active) return;
    active = null;
    const { recognition, button, note } = session;
    clearTimeout(session.timeout);
    recognition.onstart = recognition.onresult = recognition.onend = recognition.onerror = null;
    button.textContent = '语音录入';
    button.setAttribute('aria-pressed', 'false');
    note.textContent = message;
    if (stop) {
      try { recognition.stop(); }
      catch { try { recognition.abort(); } catch { /* Already closed. */ } }
    }
  }

  function writeResult(session, event) {
    if (active !== session) return;
    const { dialog, field, prefix } = session;
    if (!dialog.open || !field.isConnected || field.disabled || field.value !== session.lastValue) {
      finish(session);
      return;
    }
    clearTimeout(session.timeout);
    // The Web Speech results list is cumulative. A final result replaces its
    // interim hypothesis, never the text already present at the first click.
    const speech = Array.from(event.results, part => part[0]?.transcript || '').join('');
    const room = field.maxLength < 0 ? Infinity : field.maxLength - prefix.length;
    const suffix = speech.slice(0, room).replace(/[\uD800-\uDBFF]$/, '');
    if (prefix + suffix !== session.lastValue) {
      field.setRangeText(suffix, prefix.length, field.value.length, 'end');
      session.lastValue = field.value;
      field.scrollTop = field.scrollHeight;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (speech.length >= room) finish(session, '已到字数上限，录入已停止，请核对答案。');
  }

  function configure(recognition) {
    // Some implementations send audio to a remote service by default.
    // Test the native capability BEFORE assignment to avoid creating an expando.
    if (!('processLocally' in recognition)) return false;
    recognition.processLocally = true;
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    return recognition.processLocally === true;
  }

  function mount(dialog) {
    const fields = dialog.querySelectorAll('textarea[data-voice-answer]');
    if (!fields.length) return;
    let Recognition, first;
    try {
      Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (Recognition) {
        const probe = new Recognition();
        if (configure(probe)) first = probe;
      }
    } catch { /* Some embedded browsers expose a blocked constructor. */ }
    if (!first) {
      for (const row of new Set([...fields].map(field => field.closest('.art-quiz-item')))) {
        const hint = row.querySelector('.art-quiz-voice-hint') || document.createElement('small');
        hint.className = 'art-quiz-voice-hint';
        hint.textContent = fallback;
        if (!hint.isConnected) row.querySelector('[data-voice-answer]').before(hint);
      }
      return;
    }

    const events = new AbortController();
    const options = { signal: events.signal };
    function stop() {
      if (active?.dialog === dialog) finish(active);
    }
    function toggle(field, button, note) {
      const same = active?.field === field;
      finish(active);
      if (same || !dialog.open || field.hidden || field.matches(':disabled')) return;
      if (field.maxLength >= 0 && field.value.length >= field.maxLength) {
        note.textContent = '已到字数上限，请先修改答案。';
        return;
      }
      let session;
      try {
        const recognition = first || new Recognition();
        first = null;
        if (!configure(recognition)) { note.textContent = fallback; return; }
        const prefix = field.value;
        session = { dialog, field, button, note, recognition, prefix, lastValue: prefix };
        active = session;
        button.textContent = '停止录入';
        button.setAttribute('aria-pressed', 'true');
        note.textContent = '正在开启麦克风…';
        session.timeout = setTimeout(() => finish(session, '麦克风未启动，请检查权限或改用键盘麦克风。'), 15000);
        recognition.onstart = () => {
          if (active !== session) return;
          clearTimeout(session.timeout);
          note.textContent = '录入中 · 本机识别';
        };
        recognition.onresult = event => writeResult(session, event);
        recognition.onerror = event => finish(session, messages[event.error] || retry);
        recognition.onend = () => finish(session, '', false);
        recognition.start();
      } catch (error) {
        const msg = error.name === 'NotAllowedError' ? messages['not-allowed'] : retry;
        if (session) finish(session, msg, false);
        else note.textContent = msg;
      }
    }

    fields.forEach((field, index) => {
      const bar = document.createElement('span');
      bar.className = 'art-voice-bar';
      bar.hidden = field.hidden;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v2-btn v2-btn-sm';
      button.dataset.voiceInput = '';
      button.textContent = '语音录入';
      button.setAttribute('aria-pressed', 'false');
      field.id ||= 'art-voice-answer-' + index;
      button.setAttribute('aria-controls', field.id);
      const note = document.createElement('small');
      note.setAttribute('role', 'status');
      bar.append(button, note);
      field.before(bar);
      button.addEventListener('click', event => {
        event.stopPropagation();
        toggle(field, button, note);
      }, options);
    });
    function changedTarget(event) {
      if (active && event.target !== active.field && !active.button.contains(event.target)) stop();
    }
    dialog.addEventListener('focusin', changedTarget, options);
    dialog.addEventListener('pointerdown', changedTarget, options);
    dialog.addEventListener('beforeinput', stop, options);
    dialog.addEventListener('input', event => {
      if (active && (event.target !== active.field || active.field.value !== active.lastValue)) stop();
    }, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, options);
    window.addEventListener('pagehide', stop, options);
    return { stop, destroy() { stop(); events.abort(); } };
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.VoiceInput = { mount };
})();

;
/* frontend/components/art-quiz.js */
(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const lights = { green: '绿灯 · 已过关', yellow: '黄灯 · 待复测', red: '红灯 · 需重测', pending: '灰灯 · 待评' };
  const actions = { wrong: '只看错题', all: '全部明细', correct: '只看答对' };
  const scienceSubject = /^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/i;
  const mathSubject = /^(?:math|mathematics|数学)$/i;
  const geoSubject = /^(?:geo|geography|地理)$/i;
  const mathSymbols = [
    ['α', '阿尔法'], ['β', '贝塔'], ['θ', '西塔'], ['π', '圆周率'],
    ['sin', '正弦'], ['cos', '余弦'], ['tan', '正切'], ['±', '正负'],
    ['°', '度'], ['/', '分数斜线'], ['^', '次方'], ['√', '根号'],
    ['≤', '小于等于'], ['≥', '大于等于'], ['≠', '不等于'], ['∈', '属于'],
    ['⊆', '子集'], ['∪', '并集'], ['∩', '交集'], ['∅', '空集'],
    ['→', '推出'], ['()', '括号']
  ];
  const scienceSymbols = [
    ['^', '次方'], ['√', '根号'], ['±', '正负'], ['°', '度'],
    ['/', '分数'], ['≤', '小于等于'], ['≥', '大于等于'], ['≠', '不等于'],
    ['→', '反应/推出'], ['∈', '属于'], ['⊆', '子集']
  ];
  const geoSymbols = [
    ['°', '度'], ['℃', '摄氏度'], ['～', '至'], ['→', '箭头']
  ];
  function symbolsForSubject(subjectKey) {
    if (mathSubject.test(subjectKey)) return { list: mathSymbols, label: '常用数学符号', hint: '次方用 <b>^</b>，例如 x² 输入 <b>x^2</b>；分数用 <b>/</b>' };
    if (scienceSubject.test(subjectKey)) return { list: scienceSymbols, label: '常用理科符号', hint: '次方用 <b>^</b>，例如 x² 输入 <b>x^2</b>' };
    if (geoSubject.test(subjectKey)) return { list: geoSymbols, label: '常用地理符号', hint: '点击符号插入当前空位' };
    return null;
  }
  function fitBlankWidth(field) {
    if (!field || !field.matches?.('input[data-blank]')) return;
    const raw = String(field.value || field.placeholder || '');
    const visualLen = [...raw].reduce((n, ch) => n + (/[\u3400-\u9fff]/.test(ch) ? 1.8 : 1), 0);
    field.style.inlineSize = `${Math.min(28, Math.max(6, Math.ceil(visualLen) + 2.5))}ch`;
  }
  function openFallbackZoom(img, trigger) {
    if (window.MrxuFigures?.open) return window.MrxuFigures.open(img, trigger || img);
    if (!img?.isConnected || document.querySelector('dialog[data-figure-reader]')) return;
    const dialog = document.createElement('dialog');
    dialog.dataset.figureReader = '';
    dialog.setAttribute('aria-label', '原图查看器');
    dialog.style.cssText = 'padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:rgba(15,23,42,.92);color:#fff;';
    dialog.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:rgba(15,23,42,.85)">
      <div style="display:flex;gap:6px"><button type="button" data-less>－</button><button type="button" data-reset>100%</button><button type="button" data-more>＋</button></div>
      <button type="button" data-close-reader autofocus>返回原题</button></div>
      <div style="display:grid;place-items:center;width:100%;height:calc(100dvh - 54px);overflow:auto;padding:12px;box-sizing:border-box">
      <img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt || '原图')}" style="max-width:100%;max-height:100%;object-fit:contain;background:#fff;border-radius:6px;transition:transform .15s"></div>`;
    let zoom = 1;
    const preview = dialog.querySelector('img');
    const reset = dialog.querySelector('[data-reset]');
    const apply = () => { preview.style.transform = `scale(${zoom})`; reset.textContent = Math.round(zoom * 100) + '%'; };
    dialog.querySelector('[data-more]').onclick = () => { zoom = Math.min(5, zoom * 1.4); apply(); };
    dialog.querySelector('[data-less]').onclick = () => { zoom = Math.max(1, zoom / 1.4); apply(); };
    reset.onclick = () => { zoom = 1; apply(); };
    dialog.querySelector('[data-close-reader]').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onclose = () => { dialog.remove(); if (trigger?.isConnected) trigger.focus?.({ preventScroll: true }); };
    document.body.append(dialog);
    dialog.showModal();
  }
  const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取答卷"><span></span><span></span></div>';
  let current = null;

  function button(label, action, { primary = false, pressed, disabled = false } = {}) {
    return `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" data-quiz-action="${action}"
      ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${disabled ? 'disabled' : ''}>${label}</button>`;
  }

  function reviewGroups(ui) {
    const groups = ui.data?.groups || [];
    if (!ui.reviewSubject) return groups;
    const filtered = groups.filter(group => group.subjectKey === ui.reviewSubject);
    if (filtered.length) return filtered;
    // Clearing the last question in this subject must leave other subjects visible.
    ui.reviewSubject = '';
    return groups;
  }

  function subjectFilter(ui, unit) {
    const subjects = new Map([['', { label: '全部科目', count: 0 }]]);
    for (const group of ui.data.groups) {
      if (!group.subjectKey) continue;
      const subject = subjects.get(group.subjectKey) || { label: group.label, count: 0 };
      subject.count += group.items.length;
      subjects.set(group.subjectKey, subject);
      subjects.get('').count += group.items.length;
    }
    if (subjects.size === 1) return '';
    return `<div class="art100d-subjects" role="group" aria-label="按科目筛选错题">${[...subjects].map(([key, subject]) =>
      `<button type="button" class="v2-btn v2-btn-sm" data-review-subject="${esc(key)}" aria-pressed="${key === (ui.reviewSubject || '')}">
        ${esc(subject.label)} ${subject.count}${unit}</button>`).join('')}</div>`;
  }

  const markKey = (day, group, itemId) => JSON.stringify([day, group.key, itemId]);
  function markButton(ui, group, item) {
    const key = markKey(ui.selection ?? ui.day, group, item.id);
    const saved = group.unmasteredIds?.includes(item.id) || ui.marked?.has(key);
    const pending = ui.marking?.has(key);
    return `<button type="button" class="v2-btn v2-btn-sm" data-unmastered="${esc(item.id)}" data-mark-key="${esc(key)}"
      ${pending || saved ? 'disabled' : ''}>${saved ? '已加入错题复盘' : pending ? '正在收录…' : '未掌握，加入复盘'}</button>`;
  }

  async function markUnmastered(ui, control, group, dayIndex, send, notify) {
    const itemId = control.dataset.unmastered;
    if (!group?.items.some(item => item.id === itemId) || control.disabled) return;
    const key = markKey(dayIndex, group, itemId);
    if (key !== control.dataset.markKey || ui.marking?.has(key)) return;
    const { view } = ui;
    ui.marking ||= new Set();
    ui.marking.add(key);
    control.disabled = true;
    control.textContent = '正在收录…';
    let failure = '';
    try {
      const saved = await send({ dayIndex, subjectKey: group.key, itemId, unmastered: true });
      if (saved?.itemId !== itemId || saved.unmastered !== true) throw new Error('收录未确认，请重试。');
    } catch (error) {
      failure = error.message || '未能加入复盘，请重试。';
    }
    ui.marking.delete(key);
    if (!failure) {
      ui.marked ||= new Set();
      ui.marked.add(key);
      view.onReviewChange?.();
    }
    if (!ui.dialog.open) return;
    const visible = [...ui.dialog.querySelectorAll('[data-unmastered]')].find(el => el.dataset.markKey === key);
    if (!visible) return;
    visible.disabled = !failure;
    visible.textContent = failure ? '未掌握，加入复盘' : '已加入错题复盘';
    notify(ui, failure || '已加入' + group.label + '错题复盘。', !!failure);
  }

  function preventUnload(event) {
    if (!current?.attempt) return;
    event.preventDefault();
    event.returnValue = '';
  }

  function storageKey(config, attempt) {
    return `art-quiz/${config.course}/${config.owner}/${attempt.attemptId}`;
  }

  function rememberMode(state) {
    try { sessionStorage.setItem(storageKey(state.config, state.attempt), state.config.inputMode); } catch {}
  }

  function clearRememberedMode(state, attempt) {
    if (!attempt) return;
    try { sessionStorage.removeItem(storageKey(state.config, attempt)); } catch {}
  }

  function open(config, { mode = 'initial', result = false, resultFilter, attemptId, activeQuiz } = {}) {
    if (current?.dialog.open) return false;
    const dialog = document.createElement('dialog');
    const opener = config.opener || document.activeElement;
    const state = { config, dialog, attempt: activeQuiz?.submitted ? null : activeQuiz || null, result: null, resultFilter, filter: 'wrong', busy: false, pads: [], selfWrong: new Set(),
      uploadedPhotos: new Map(), gaveUp: new Set(), kpDrafts: new Map(), revealedAt: 0, cooldownTimer: null,
      mode: activeQuiz?.mode || mode };
    if (activeQuiz?.submitted) clearRememberedMode(state, activeQuiz);
    else if (activeQuiz) {
      try {
        const stored = sessionStorage.getItem(storageKey(config, activeQuiz));
        if (['pen', 'type', 'online'].includes(stored)) config.inputMode = stored;
      } catch {}
    }
    current = state;
    dialog.className = 'art-quiz-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'art-quiz-title');
    dialog.innerHTML = `<header class="art-quiz-header"><div><h2 id="art-quiz-title">${esc(config.title)}</h2>
      <p class="art-quiz-meta">${esc(config.periodLabel || `Day ${config.dayIndex}`)} · ${esc(config.subjectLabel)}</p>
      <p class="art-quiz-status" data-quiz-status role="status"></p></div><div data-quiz-exit></div>
      <div data-quiz-conflict hidden></div></header>
      <div class="art-quiz-body" data-quiz-body></div>`;
    dialog.onclose = () => {
      state.voice?.destroy();
      clearTimeout(state.draftTimer);
      clearInterval(state.cooldownTimer);
      state.cooldownTimer = null;
      destroyPads(state);
      clearMedia(state);
      window.removeEventListener('beforeunload', preventUnload);
      dialog.remove();
      if (current === state) current = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    dialog.oncancel = event => {
      event.preventDefault();
      if (state.busy) return;
      if (state.attempt) void abandon(state);
      else returnToTask(state);
    };
    dialog.onclick = event => void onClick(state, event);
    dialog.addEventListener('focusin', event => {
      if (event.target.matches('input[data-blank], textarea[data-blank]')) {
        chooseBlank(state, event.target.closest('[data-quiz-question]'), Number(event.target.dataset.blank), false);
      }
    });
    dialog.addEventListener('change', event => {
      if (event.target.matches('input[data-quiz-photo]')) void handlePhotoSelect(state, event.target);
    });
    dialog.addEventListener('input', event => updateProgress(state, event.target));
    for (const end of ['pointerup', 'pointercancel']) dialog.addEventListener(end, event => {
      if (event.target.matches('canvas')) updateProgress(state, event.target);
    });
    dialog.addEventListener('keydown', event => {
      if (!state.attempt || state.busy || event.repeat || event.isComposing || event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      dialog.querySelector('[data-quiz-action="submit"]')?.click();
    });
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('beforeunload', preventUnload);
    const saveOnHide = () => { if (document.hidden) flushDraft(state); };
    document.addEventListener('visibilitychange', saveOnHide);
    dialog.addEventListener('close', () => document.removeEventListener('visibilitychange', saveOnHide), { once: true });
    if (activeQuiz?.submitted) void viewResult(state, activeQuiz.attemptId);
    else if (activeQuiz) renderAttempt(state);
    else if (result) void viewResult(state, attemptId);
    else void start(state, mode);
    return true;
  }

  const query = state => new URLSearchParams({ day: state.config.dayIndex, subject: state.config.subjectKey });
  const targetBody = state => state.dialog.querySelector('[data-quiz-body]');

  function requestResult(state, attemptId) {
    const params = query(state);
    if (attemptId) params.set('attemptId', attemptId);
    return state.config.request(`result?${params}`);
  }

  function status(state, message = '', error = false) {
    const target = state.dialog.querySelector('[data-quiz-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', error);
  }

  function conflict(state, error) {
    const row = state.dialog.querySelector('[data-quiz-conflict]');
    if (!row.firstChild) row.innerHTML = button('返回任务核对记录', 'return');
    row.hidden = false;
    status(state, error.code === 'draft_conflict'
      ? '草稿版本不一致，未能确认交卷。本页输入还在，请先复制文字或截图保存，再返回核对。'
      : error.message || '未能确认交卷，请先保存本页输入。', true);
  }

  function exitButton(state) {
    state.dialog.querySelector('[data-quiz-exit]').innerHTML = state.attempt ?
      button('放弃作答', 'abandon', { disabled: state.busy }) : button('关闭', 'close', { disabled: state.busy });
  }

  function destroyPads(state) {
    state.pads.forEach(controller => controller.destroy());
    state.pads = [];
  }

  function clearMedia(state) {
    state.media?.forEach(url => URL.revokeObjectURL(url));
    state.media = null;
  }

  function renderContent(state) {
    const body = targetBody(state);
    state.config.renderMath(body);
    if (!state.config.loadImages) return;
    clearMedia(state);
    const urls = [];
    state.media = urls;
    void state.config.loadImages(body, urls).catch(error => {
      if (state.dialog.open && state.media === urls) status(state, error.message || '附图暂不可用。', true);
    }).finally(() => {
      if (state.media !== urls) urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  function addFormulaTools(state, items) {
    const config = symbolsForSubject(state.config.subjectKey);
    targetBody(state).querySelectorAll('.art-quiz-list > .art-quiz-item').forEach((row, index) => {
      const fields = [...row.querySelectorAll('input[data-blank], textarea[data-blank], input[data-typed], textarea[data-typed]')];
      fields.forEach((field, i) => {
        if (field.hasAttribute('data-blank')) {
          if (!field.placeholder) field.placeholder = `第${i + 1}空`;
          fitBlankWidth(field);
        }
      });
      if (items[index]?.recommendHandwriting) {
        const picker = row.querySelector('.hw-mode-picker');
        if (picker && !row.querySelector('.art-quiz-hw-recommend')) {
          const tip = document.createElement('p');
          tip.className = 'art-quiz-hw-recommend';
          tip.textContent = '提示：本卡含复杂公式，推荐优先使用「手指触控 / 手写笔」作答，或点击下方符号栏输入。';
          picker.before(tip);
        }
      }
      if (!config || items[index]?.gradingMode === 'choice') return;
      if (!fields.length) return;
      const bar = document.createElement('div');
      bar.className = 'art-quiz-symbols';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', config.label);
      // Use a neutral example so the hint cannot give away the subset count.
      const hintId = 'quiz-power-hint-' + index;
      bar.innerHTML = `<small id="${hintId}">${config.hint}</small>
        <div>${config.list.map(([key, name]) =>
          `<button type="button" data-quiz-symbol="${key}" aria-label="插入${name} ${key}">${key}</button>`
        ).join('')}</div>`;
      row.insertBefore(bar, row.querySelector('.hw-mode-picker'));
      let lastFocused = fields.find(field => !field.value) || fields[0];
      fields.forEach((field, i) => {
        field.setAttribute('autocapitalize', 'off');
        field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), hintId].filter(Boolean).join(' '));
        if (field.hasAttribute('data-blank') && !field.placeholder) field.placeholder = `第${i + 1}空`;
        field.addEventListener('focus', () => { lastFocused = field; });
      });
      // Keep the selection and mobile keyboard in the field while tapping a key.
      bar.onpointerdown = event => { if (event.target.closest('button')) event.preventDefault(); };
      bar.onclick = event => {
        const key = event.target.closest('button')?.dataset.quizSymbol;
        // Restored drafts can have a selected blank before any field gains focus.
        const active = row.querySelector('input[data-blank][data-current]') || lastFocused;
        if (!key || state.busy || state.confirming || active.disabled) return;
        event.stopPropagation();
        const { selectionStart: start, selectionEnd: end, maxLength } = active;
        active.focus({ preventScroll: true });
        if (maxLength >= 0 && active.value.length - (end - start) + key.length > maxLength) return;
        active.setRangeText(key, start, end, key === '()' ? 'preserve' : 'end');
        if (key === '()') active.setSelectionRange(start + 1, start + 1);
        fitBlankWidth(active);
        active.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
  }

  function padMarkup(item, index, unit, allowPhoto = false) {
    const height = Math.min(1120, Math.max(170, Number(item.blankCount || 0) * 27 + 44, (item.subquestionCount || 0) * 75));
    const photoControls = allowPhoto ? `${button('拍照上传', 'upload-photo')}
      <input type="file" accept="image/*" capture="environment" data-quiz-photo hidden aria-label="第 ${esc(index)} ${unit}拍照上传">` : '';
    return `<div class="art-quiz-pad" data-hw-wrap style="--art-quiz-pad-height:${height}px">
      <div class="art-quiz-photo-preview" data-photo-preview hidden></div>
      <canvas data-hw-canvas aria-label="第 ${esc(index)} ${unit}手写区"></canvas>
      <div class="art-quiz-actions">${button('撤销笔画', 'undo')}${button('清空手写', 'clear')}${photoControls}</div>
    </div>`;
  }

  function channelPicker(item,index,unit,allowPhoto = false){
    return `<div class="hw-mode-picker" role="group" aria-label="第 ${esc(index)} ${unit}作答方式">
      <button type="button" data-channel="touch">手指触控</button>
      <button type="button" data-channel="pen">手写笔</button>
      <button type="button" data-channel="type">文字输入</button></div>
      <small class="answer-source" data-channel-note></small>${padMarkup(item,index,unit,allowPhoto)}`;
  }

  // One mounted pad per card. Park the other blanks as vectors, including
  // their original coordinate spaces, so changing slots never rasterizes ink.
  const blankGroups = new WeakMap();

  function bindBlanks(state, row, item) {
    if (state.config.course !== '100d') return;
    const fields = [...row.querySelectorAll('input[data-blank], textarea[data-blank]')];
    if (!fields.length || fields.length !== item.blankCount) return;
    const draft = state.attempt.draft;
    const saved = draft?.inkSlots?.[item.id];
    const lines = draft?.strokes?.[item.id];
    const wrap = row.querySelector('[data-hw-wrap]');
    if (fields.length > 1 && lines?.length && saved?.counts?.length !== fields.length) {
      // There are no defensible boundaries in an old whole-card drawing.
      row.dataset.wholeDraft = String(lines.length);
      wrap.querySelector('[data-quiz-action=undo]').textContent = '撤销新增笔画';
      wrap.querySelector('[data-quiz-action=clear]').hidden = true;
      return;
    }
    const question = '第' + (Number(row.dataset.quizQuestion) + 1) + '题';
    const active = fields[saved?.active] ? saved.active : 0;
    const strip = document.createElement('div');
    strip.className = 'quiz-slots';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', question + '切换空位');
    const slots = fields.map((field, i) => {
      const label = '第' + (i + 1) + '空';
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.dataset.inkPlaceholder = i;
      marker.textContent = label;
      field.after(marker);
      field.placeholder = label;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.dataset.quizSlot = i;
      tab.innerHTML = label + '<small></small>';
      strip.append(tab);
      return { field, marker, tab, lines: [] };
    });
    wrap.before(strip);
    wrap.style.setProperty('--art-quiz-pad-height', '170px');
    wrap.insertAdjacentHTML('afterbegin', '<div class="quiz-ink-heading"><strong data-ink-target aria-live="polite"></strong><span data-ink-count></span></div>');
    blankGroups.set(row, { question, slots, active, strip, wrap, canvas: wrap.querySelector('canvas') });
  }

  function storeInk(group) {
    const pad = group.canvas.__hwController;
    if (!pad) return;
    const slot = group.slots[group.active];
    slot.lines = pad.getStrokes();
    slot.size = pad.getSize();
  }

  function blankStatus(row) {
    const group = blankGroups.get(row);
    const { question, slots, active, strip, wrap, canvas } = group;
    const typing = row.dataset.channel === 'type';
    const pad = canvas.__hwController;
    let count = 0;
    let parked = 0;
    for (const [i, slot] of slots.entries()) {
      const { field, marker, tab } = slot;
      const selected = i === active;
      const ink = selected && pad ? !pad.isEmpty() : slot.lines.length > 0;
      const text = !!field.value.trim();
      const done = typing ? text : ink;
      if (done) count++;
      if (typing ? ink : text) parked++;
      const label = done ? (typing ? '已输入' : '已手写') : '未作答';
      if (tab.lastElementChild.textContent !== label) tab.lastElementChild.textContent = label;
      field.toggleAttribute('data-current', selected);
      marker.setAttribute('aria-label', question + ' · 第' + (i + 1) + '空，' + label);
      for (const el of [marker, tab]) {
        el.setAttribute('aria-pressed', String(selected));
        el.toggleAttribute('data-answered', done);
      }
    }
    group.count = count;
    group.parked = parked;
    const target = question + ' · 第' + (active + 1) + '空';
    const heading = wrap.querySelector('[data-ink-target]');
    if (heading.textContent !== '当前作答：' + target) heading.textContent = '当前作答：' + target;
    canvas.setAttribute('aria-label', target + '手写区');
    wrap.querySelector('[data-ink-count]').textContent = '已写 ' + count + ' / ' + slots.length;
    for (const btn of wrap.querySelectorAll('[data-quiz-action]')) {
      btn.disabled = !pad || pad.isEmpty();
      btn.title = btn.textContent + ' · ' + target;
    }
    strip.hidden = slots.length === 1;
    const note = row.querySelector('[data-channel-note]');
    const source = typing ? '本卡提交文字' : '本卡提交手写';
    const other = typing ? '手写' : '文字';
    const hint = typing ? '点选空位输入答案' : row.dataset.channel === 'touch' ?
      '单指书写，画布外滑动翻页' : '用笔或鼠标写，手指可翻页';
    note.textContent = source + ' · ' + (parked ? parked + ' 空' + other + '仅保留草稿' : hint);
    if (typing && slots.length === 1) note.textContent += count ? ' · 已输入' : ' · 未作答';
    return count === slots.length;
  }

  function chooseBlank(state, row, i, focus = true) {
    const group = blankGroups.get(row);
    const slot = group?.slots[i];
    if (!slot || state.busy || state.confirming) return;
    if (group.active !== i) {
      storeInk(group);
      group.active = i;
      group.canvas.__hwController?.setStrokes(slot.lines, slot.size);
      updateProgress(state, row);
    }
    revealTab(group);
    if (!focus) return;
    if (row.dataset.channel === 'type') {
      slot.field.focus({ preventScroll: true });
      slot.field.scrollIntoView({ block: 'nearest' });
    } else {
      group.wrap.scrollIntoView({ block: 'nearest' });
    }
  }

  function revealTab({ slots, active, strip }) {
    const tab = slots[active].tab;
    const bounds = tab.getBoundingClientRect();
    const area = strip.getBoundingClientRect();
    if (bounds.left < area.left || bounds.right > area.right) {
      strip.scrollLeft += bounds.left - area.left - (area.width - bounds.width) / 2;
    }
  }

  // Keep the existing flat [x,y,w] draft and one size per card. Lay out
  // the groups vertically for older readers, and record exact boundaries.
  function saveBlanks(group, id, inkSlots, strokes, sizes) {
    storeInk(group);
    const { slots, active } = group;
    const counts = slots.map(slot => slot.lines.length);
    if (slots.length > 1) inkSlots[id] = { active, counts };
    if (!counts.some(Boolean)) return;
    const [width, height] = slots.find(slot => slot.lines.length).size;
    const lane = Math.min(height, Math.floor(10000 / slots.length));
    sizes[id] = [width, lane * slots.length];
    strokes[id] = slots.flatMap(({ lines, size }, i) => lines.map(line =>
      line.points.map(({ x, y, w }) => [x * width / size[0], (i + y / size[1]) * lane, w || 2].map(round))));
  }

  const round = n => Math.round(n * 10000) / 10000;

  function restoreBlanks(group, pad, draft, id) {
    const { slots, active } = group;
    const lines = draft.strokes[id];
    if (!lines.length) return;
    const [width, height] = draft.sizes?.[id] || pad.getSize();
    const lane = height / slots.length;
    const counts = slots.length === 1 ? [lines.length] : draft.inkSlots[id].counts;
    let start = 0;
    slots.forEach((slot, i) => {
      slot.size = [width, lane];
      slot.lines = lines.slice(start, start + counts[i]).map(line => ({
        points: line.map(([x, y, w]) => ({ x, y: y - i * lane, w }))
      }));
      start += counts[i];
    });
    pad.setStrokes(slots[active].lines, slots[active].size);
  }

  function channelFor(state,row){
    return row.dataset.channel||(state.config.inputMode==='pen'?'pen':'type');
  }
  function mountPad(state,row,channel){
    const canvas=row.querySelector('canvas');
    if(!canvas)return;
    if(canvas.__hwController)return canvas.__hwController;
    const pad=window.MingshiHandwritingPad?.mount(canvas,{modeBar:false,inputMode:channel});
    if(pad)state.pads.push(pad);
    return pad;
  }
  function selectChannel(state,row,channel,changed=false){
    if(!row||!['touch','pen','type'].includes(channel))return;
    const wrap=row.querySelector('.art-quiz-pad');
    if(!wrap)return;
    if (changed) state.voice?.stop();
    const typing=channel==='type';
    wrap.hidden=typing;
    const pad=typing?null:mountPad(state,row,channel);
    if(!typing&&!pad){
      status(state,'手写板暂时不可用，已切换为文字输入。',true);
      return selectChannel(state,row,'type',changed);
    }
    row.dataset.channel=channel;
    for(const btn of row.querySelectorAll('button[data-channel]'))
      btn.setAttribute('aria-pressed',String(btn.dataset.channel===channel));
    for(const field of row.querySelectorAll('input:not([type=file]),textarea')){
      field.disabled=!typing;
      if(field.hasAttribute('data-blank')){
        if(!field.nextElementSibling?.matches('[data-ink-placeholder]')){
          const blank=document.createElement('span');
          blank.className='art100d-blank';blank.dataset.inkPlaceholder='';
          blank.textContent='（'+(Number(field.dataset.blank)+1)+'）';field.after(blank);
        }
        field.nextElementSibling.hidden=typing;
      }
      field.hidden=!typing;
      const label=field.closest('[data-quiz-typed-label]');if(label)label.hidden=!typing;
    }
    const group = blankGroups.get(row);
    for (const hint of row.querySelectorAll('.art-quiz-voice-hint,.art-voice-bar')) hint.hidden = !typing;
    const note=row.querySelector('[data-channel-note]');
    note.textContent=typing?'本题提交文字或选项，保留已有笔迹。':channel==='touch'?
      '本题提交手写。用一根手指写，在画布外滑动翻页。':'本题提交手写。用笔或鼠标写，手指可翻页。';
    if (!typing && row.hasAttribute('data-whole-draft')) {
      note.textContent = '第' + (Number(row.dataset.quizQuestion) + 1) + '题 · 旧版整卡笔迹已保护。可继续标号书写，或切换文字输入。';
    }
    if(!typing){pad.setInputMode(channel);pad.resize();}
    if (group && !changed) blankStatus(row);
    if(changed){
      updateProgress(state,row);
      if (group) chooseBlank(state, row, group.active);
      else if (typing) row.querySelector('input,textarea')?.focus({preventScroll:true});
    }
    if (group) revealTab(group);
  }

  async function ask(state, options) {
    if (state.confirming || state.busy) return false;
    state.confirming = true;
    try {
      const ok = window.MrxuDialogs
        ? await window.MrxuDialogs.ask(options)
        : window.confirm(options.title + '\n' + options.detail) && (!options.destructive || window.confirm('再次确认 · ' + options.detail));
      return ok && current === state && state.dialog.open;
    } finally { state.confirming = false; }
  }

  function filled(value) {
    return Array.isArray(value) ? value.length > 0 && value.every(part => part.trim()) : !!value.trim();
  }

  function draftSnapshot(state) {
    const { config, attempt } = state;
    const answers = Object.create(null);
    const strokes = Object.create(null);
    const inkSlots = Object.create(null);
    const channels=Object.create(null),sizes=Object.create(null);
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(row.dataset.quizQuestion)];
      const pad = row.querySelector('canvas')?.__hwController;
      const group = blankGroups.get(row);
      if (group) saveBlanks(group, item.id, inkSlots, strokes, sizes);
      else if (pad && !pad.isEmpty()) {
        const size=pad.getSize?.();
        if(size)sizes[item.id]=size;
        strokes[item.id] = pad.getStrokes().map(line => line.points.map(({ x, y, w }) =>
          [x, y, w || 2].map(round)));
      }
      if(config.submitInk)channels[item.id]=channelFor(state,row);
      answers[item.id] = config.readAnswer(row, item);
    }
    return { attemptId: attempt.attemptId, inputMode: config.inputMode, revision: state.revision, answers, strokes,
      ...(config.submitInk ? { channels, sizes } : {}), ...(Object.keys(inkSlots).length ? { inkSlots } : {}) };
  }

  function restoreDraft(state) {
    const draft = state.attempt.draft;
    state.unconfirmed = null;
    state.dialog.querySelector('[data-quiz-conflict]').hidden = true;
    state.revision = draft?.revision || 0;
    state.dirty = false;
    if (!draft) return;
    for (const row of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      const strokes = draft.strokes?.[item.id];
      const pen = row.querySelector('canvas')?.__hwController||
        (state.config.submitInk&&strokes&&mountPad(state,row,'pen'));
      const group = blankGroups.get(row);
      if (group && pen && Array.isArray(strokes)) restoreBlanks(group, pen, draft, item.id);
      else if (pen && Array.isArray(strokes)) pen.setStrokes(strokes.map(line => ({
        points: line.map(([x, y, w]) => ({ x, y, w }))
      })),draft.sizes?.[item.id]);
      const answer = draft.answers?.[item.id];
      if (typeof answer === 'string' || Array.isArray(answer)) {
        row.querySelectorAll('input:not([type=file]),textarea').forEach((input, index) => {
          if (['checkbox', 'radio'].includes(input.type)) input.checked = answer.includes(input.value);
          else input.value = Array.isArray(answer) ? answer[index] || '' : item.subquestionCount && index ? '' : answer;
        });
      }
      updateProgress(state, row, false);
    }
    status(state, '已恢复草稿 · ' + new Date(draft.savedAt).toLocaleString('zh-CN'));
  }

  // A connection may fail after the server stored this exact snapshot.
  // Never adopt an arbitrary newer revision or replace the current inputs.
  async function checkUnconfirmed(state) {
    const sent = state.unconfirmed;
    if (!sent) return;
    const { activeQuiz: active } = await state.config.request('quiz/active');
    if (state.unconfirmed !== sent || state.attempt?.attemptId !== sent.attemptId) return;
    state.unconfirmed = null;
    const saved = active?.draft;
    if (active?.attemptId !== sent.attemptId || saved?.revision !== sent.revision + 1 ||
        !['inputMode', 'answers', 'channels', 'strokes', 'sizes', 'inkSlots'].every(key =>
          JSON.stringify(saved[key]) === JSON.stringify(sent[key]))) return;
    state.revision = saved.revision;
    return saved;
  }

  async function syncDraft(state) {
    clearTimeout(state.draftTimer);
    const attempt = state.attempt;
    while (state.saving) await state.saving;
    // A debounce or visibility save queued behind a previous request may
    // wake after submit has taken ownership of the answer sheet.
    if (state.busy || !attempt || attempt !== state.attempt || !state.dirty || !state.dialog.open) return;
    const snapshot = draftSnapshot(state);
    state.dirty = false;
    state.saving = (async () => {
      try {
        let data;
        try {
          if (state.unconfirmed) {
            await checkUnconfirmed(state);
            snapshot.revision = state.revision;
          }
          data = await state.config.request('quiz/draft', snapshot);
          if (data?.revision !== snapshot.revision + 1) throw new Error('草稿同步未完成。');
        } catch (error) {
          if (state.unconfirmed || state.config.course !== '100d' || (error.status && error.status < 500)) throw error;
          state.unconfirmed = snapshot;
          data = await checkUnconfirmed(state);
          if (!data) throw error;
        }
        if (attempt !== state.attempt || !state.dialog.open) return;
        state.revision = data.revision;
        status(state, '草稿已同步 · ' + new Date(data.savedAt).toLocaleTimeString('zh-CN'));
      } catch (error) {
        state.dirty = true;
        throw error;
      } finally {
        state.saving = null;
      }
    })();
    await state.saving;
  }

  function flushDraft(state) {
    if (state.busy || !state.attempt) return;
    void syncDraft(state).catch(error => {
      if (!state.dialog.open || !state.attempt) return;
      if (error.code === 'draft_conflict') conflict(state, error);
      else status(state, error.message || '草稿未同步，请检查网络后重试。', true);
    });
  }

  function updateProgress(state, control, changed = true) {
    if (control?.matches?.('input[data-blank]')) fitBlankWidth(control);
    const row = control.closest('[data-quiz-question]');
    if (!row || !state.attempt || !row.isConnected) return;
    if (changed) {
      state.dirty = true;
      clearTimeout(state.draftTimer);
      state.draftTimer = setTimeout(() => flushDraft(state), 420);
    }
    const item = state.attempt.items[Number(row.dataset.quizQuestion)];
    const pen = channelFor(state,row)!=='type' && state.config.submitInk;
    const pad = pen && row.querySelector('canvas')?.__hwController;
    if (row.hasAttribute('data-whole-draft')) {
      row.querySelector('[data-quiz-action=undo]').disabled = !pad || pad.getStrokeCount() <= Number(row.dataset.wholeDraft);
    }
    const complete = state.gaveUp.has(item.id) || (pen && state.uploadedPhotos.has(item.id)) || (blankGroups.has(row) ? blankStatus(row) :
      pen ? (pad && !pad.isEmpty()) : filled(state.config.readAnswer(row, item)));
    row.toggleAttribute('data-filled', !!complete);
    updateSummary(state);
  }

  function updateSummary(state) {
    const progress = state.dialog.querySelector('[data-quiz-progress]');
    const rows = [...state.dialog.querySelectorAll('[data-quiz-question]')];
    const groups = rows.map(row => blankGroups.get(row));
    const next = groups.every(Boolean) ?
      '已答 ' + groups.reduce((n, g) => n + g.count, 0) + ' / ' + groups.reduce((n, g) => n + g.slots.length, 0) + ' 空' :
      '已作答 ' + rows.filter(row => row.hasAttribute('data-filled')).length + ' / ' + state.attempt.items.length;
    if (progress && progress.textContent !== next) progress.textContent = next;
  }

  function renderMissedHint(item) {
    const hint = item?.missedPointHints;
    if (!hint) return '';
    if (item.subquestionCount && hint.positions?.length) return `<p class="art-quiz-missed-hint" role="note">上次漏点 · ${esc(hint.positions.map(i => '第 ('+i+') 问').join('、'))}，请闭卷补齐。</p>`;
    const positions = Array.isArray(hint.positions) && hint.positions.length
      ? `第 ${hint.positions.join('、')} 个要点`
      : Array.isArray(hint.blankIndexes) && hint.blankIndexes.length
        ? `第 ${hint.blankIndexes.map(i => i + 1).join('、')} 空`
        : `${hint.count || 0} 个要点`;
    const totalNote = hint.totalCount ? `（共 ${hint.totalCount} 点）` : '';
    return `<p class="art-quiz-missed-hint" role="note">上次复盘提示：漏背${esc(positions)}${esc(totalNote)}，本次闭卷请重点补齐。</p>`;
  }

  function renderAttempt(state) {
    const { attempt, config } = state;
    clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    state.uploadedPhotos.clear();
    state.gaveUp.clear();
    if (attempt.draft?.inputMode) config.inputMode = attempt.draft.inputMode;
    const usePen = config.inputMode === 'pen';
    const sendInk = usePen && config.submitInk;
    const allowHumanities = Boolean(config.humanitiesSelfCheck);
    const guide = sendInk ? config.penGuide || '逐题手写作答，提交整份答卷后查看对错。' :
      '按题目顺序作答，提交整份答卷后查看对错。';
    destroyPads(state);
    targetBody(state).innerHTML = `<p class="art-quiz-meta">${guide}</p>
      <fieldset class="art-quiz-fieldset" data-quiz-fields>
        <ol class="art-quiz-list">${attempt.items.map((item, index) => {
          const isGiveUp = state.gaveUp.has(item.id);
          const showVoiceHint = Boolean(item.longSubjective);
          const showGiveUp = allowHumanities || Boolean(item.humanitiesSubjective || item.subquestionCount);
          return `<li class="art-quiz-item" data-quiz-question="${index}" ${isGiveUp ? 'data-gave-up="1"' : ''}><h3>${config.course === '100d' ? '第' + (index + 1) + '题' :
            '第 ' + esc(item.sequence ?? index + 1) + ' ' + config.unit}
            ${config.course === '100d' && item.sequence != null && item.sequence !== index + 1 ? '<small>原卡 ' + esc(item.sequence) + '</small>' : ''}
            <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${renderMissedHint(item)}
          ${window.MingshiV2Components.ArtLearning?.flagButton(config.course)||''}
          ${showVoiceHint ? '<p class="art-quiz-voice-hint">可直接点键盘麦克风口述作答，说完核对错字再交</p>' : ''}
          ${config.renderQuestion(item, index, true, false)}
          ${showGiveUp ? `<div class="art-quiz-giveup-row"><button type="button" class="v2-btn v2-btn-sm art-quiz-giveup-btn" data-quiz-action="give-up" aria-pressed="${isGiveUp}">${isGiveUp ? '已标「不会」（点此取消）' : '不会（交卷看标答）'}</button></div>` : ''}
          ${config.submitInk ? channelPicker(item,item.sequence ?? index + 1,config.unit,showGiveUp) :
            usePen ? padMarkup(item, item.sequence ?? index + 1, config.unit, showGiveUp) : ''}</li>`;
        }).join('')}</ol>
      </fieldset><footer class="art-quiz-actions art-quiz-footer">
        <span class="art-quiz-progress" data-quiz-progress role="status">已作答 0 / ${attempt.items.length}</span>
        <small class="art-quiz-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> 核对答卷</small>
        ${button('提交答卷并查看对错', 'submit', { primary: true })}</footer>`;
    if(config.submitInk) {
      for(const row of state.dialog.querySelectorAll('[data-quiz-question]')){
        const item=attempt.items[Number(row.dataset.quizQuestion)];
        const saved=attempt.draft?.channels?.[item.id];
        bindBlanks(state, row, item);
        selectChannel(state,row,saved||(sendInk?'pen':'type'));
      }
    }else if (usePen) {
      for (const canvas of state.dialog.querySelectorAll('[data-hw-canvas]')) {
        const pad = window.MingshiHandwritingPad?.mount(canvas);
        if (pad) state.pads.push(pad);
      }
    }
    restoreDraft(state);
    state.voice?.destroy();
    state.voice = window.MingshiV2Components.VoiceInput?.mount(state.dialog);
    updateSummary(state);
    addFormulaTools(state, attempt.items);
    renderContent(state);
    exitButton(state);
    if (config.course === '100d') state.dialog.scrollTop = 0;
    else state.dialog.querySelector('[data-quiz-question]')?.scrollIntoView({ block: 'nearest' });
  }

  async function start(state, mode) {
    if (state.busy) return;
    const wasResult = Boolean(state.result);
    const clearResult = wasResult && state.config.clearResultDuringStart;
    const previousAttempt = state.result?.attemptId || null;
    state.busy = true;
    state.mode = mode;
    exitButton(state);
    if (!wasResult || clearResult) targetBody(state).innerHTML = skeleton;
    status(state);
    try {
      const params = query(state);
      params.set('mode', mode);
      if (state.config.short && mode==='initial') {
        params.set('short',state.config.short);
        params.set('page',String(state.config.page || 0));
      }
      if (mode === 'wrong_only' && previousAttempt) params.set('attemptId', previousAttempt);
      const data = await (state.config.startAttempt ? state.config.startAttempt(mode, previousAttempt) :
        state.config.request(`quiz?${params}`));
      if (!state.dialog.open) return;
      if (data?.report) return showResult(state, data.report);
      if (data?.submitted && data.attemptId) {
        const result = await requestResult(state, data.attemptId);
        if (state.dialog.open) showResult(state, result);
        return;
      }
      if (!data?.attemptId || !Array.isArray(data.items) || !data.items.length) throw new Error('当前没有可作答的题目。');
      state.attempt = data;
      if(state.config.course==='weekly')window.MingshiV2Components.ArtLearning?.refresh();
      state.result = null;
      rememberMode(state);
      status(state);
      renderAttempt(state);
    } catch (error) {
      if (state.dialog.open) {
        status(state, error.message || '打开答卷失败，请重试。', true);
        if (!wasResult) targetBody(state).innerHTML = `<div class="art-quiz-actions">
          ${button('重新打开答卷', 'restart', { primary: true })}${button('查看过关结果', 'view-result')}</div>`;
        else if (clearResult) renderResult(state);
      }
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  async function viewResult(state, attemptId) {
    if (state.busy) return;
    state.busy = true;
    exitButton(state);
    status(state, '正在读取过关结果…');
    try {
      const result = await requestResult(state, attemptId);
      if (state.dialog.open) showResult(state, result);
    } catch (error) {
      if (state.dialog.open) {
        status(state, error.status === 404 ? '该科还没有已提交的在线答卷。' : error.message || '读取结果失败。', true);
        targetBody(state).innerHTML = `<div class="art-quiz-actions">${button('返回今日任务', 'return', { primary: true })}</div>`;
      }
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  async function handlePhotoSelect(state, input) {
    const file = input.files?.[0];
    const row = input.closest('[data-quiz-question]');
    if (!file || !row || !state.attempt) return;
    const item = state.attempt.items[Number(row.dataset.quizQuestion)];
    if (!item) return;
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      state.uploadedPhotos.set(item.id, dataUrl);
      const preview = row.querySelector('[data-photo-preview]');
      if (preview) {
        preview.hidden = false;
        preview.innerHTML = `<img src="${esc(dataUrl)}" alt="拍照上传作答预览">${button('移除照片', 'remove-photo')}`;
      }
      status(state, '已添加拍照作答，交卷后可立刻对照标答逐点自查。');
      updateProgress(state, row, false);
    } catch (error) {
      status(state, error.message || '图片处理失败，请重试。', true);
    } finally {
      input.value = '';
    }
  }

  function compressPhotoToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('无法读取所选图片。'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('请上传有效的图片文件（PNG / JPEG）。'));
        img.onload = () => {
          const maxW = 1000;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', .84));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function collectAnswers(state) {
    const { attempt, config } = state;
    const answers = Object.create(null);
    const handwritingImages = Object.create(null);
    const gaveUpIds = [];
    let unanswered = 0;
    for (const element of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(element.dataset.quizQuestion)];
      if (state.gaveUp.has(item.id)) {
        gaveUpIds.push(item.id);
        answers[item.id] = Array.from({ length: item.subquestionCount || item.blankCount || 1 }, () => '不会');
        continue;
      }
      if (state.uploadedPhotos.has(item.id) && channelFor(state,element) !== 'type') {
        handwritingImages[item.id] = state.uploadedPhotos.get(item.id);
        continue;
      }
      if (config.submitInk&&channelFor(state,element)!=='type') {
        const pad = element.querySelector('canvas')?.__hwController;
        if (!pad) throw new Error('手写板没有载入，请重新打开本次答卷。');
        const group = blankGroups.get(element);
        if (group && group.slots.length > 1) {
          storeInk(group);
          if (group.slots.some(slot => !slot.lines.length)) unanswered++;
          if (group.slots.some(slot => slot.lines.length)) {
            handwritingImages[item.id] = window.MingshiHandwritingPad.numberedImage(group.slots);
          }
        } else if (pad.isEmpty()) unanswered++;
        else handwritingImages[item.id] = pad.toDataURL({ mimeType: 'image/png', maxWidth: 1000 });
      } else {
        const value = config.readAnswer(element, item);
        const complete = filled(value);
        if (!complete) unanswered++;
        answers[item.id] = value;
      }
    }
    return {
      unanswered,
      body: {
        attemptId: attempt.attemptId,
        answers,
        ...(Object.keys(handwritingImages).length ? { handwritingImages } : {}),
        ...(gaveUpIds.length ? { gaveUpIds } : {})
      }
    };
  }

  async function submit(state, control) {
    if (!state.attempt || state.busy || state.confirming) return;
    state.voice?.stop();
    let collected;
    try {
      collected = collectAnswers(state);
    } catch (error) {
      status(state, error.message, true);
      return;
    }
    const total = state.attempt.items.length;
    const unit = state.config.unit;
    const parked = [...state.dialog.querySelectorAll('[data-quiz-question]')].filter(row => blankGroups.get(row)?.parked);
    const detail = (parked.length ? '第' + parked.map(row => Number(row.dataset.quizQuestion) + 1).join('、') +
      '题还有其他方式的草稿。每题只提交当前方式的答案。\n' : '') +
      (state.config.course === '100d' ? '已完成 ' : '已作答 ') + (total - collected.unanswered) + ' / ' + total + ' ' + unit + '。' +
      (collected.unanswered ? '还有 ' + collected.unanswered + ' ' + unit + '未完成，有标准答案的未作答题计错。' : '已全部作答。') +
      '\n交卷后本次答案将锁定，可查看逐题反馈。';
    if (!await ask(state, { title: '确认提交答卷？', detail, accept: '确认交卷', cancel: '继续作答' })) {
      if (collected.unanswered) {
        const next = state.dialog.querySelector('[data-quiz-question]:not([data-filled])');
        const group = blankGroups.get(next);
        if (group) {
          chooseBlank(state, next, group.slots.findIndex(slot => !slot.tab.hasAttribute('data-answered')));
        } else {
          next?.scrollIntoView({ block: 'center' });
          next?.querySelector('input, textarea')?.focus({ preventScroll: true });
        }
      }
      return;
    }
    state.busy = true;
    exitButton(state);
    control.disabled = true;
    control.setAttribute('aria-busy', 'true');
    const fields = state.dialog.querySelector('[data-quiz-fields]');
    fields.disabled = true;
    status(state, '正在提交整份答卷…');
    try {
      clearTimeout(state.draftTimer);
      // Submission itself protects the current revision. It must remain
      // possible when the latest edit is larger than the draft-size budget.
      if (state.saving) await state.saving;
      if (state.unconfirmed) await checkUnconfirmed(state);
      if (state.revision) collected.body.revision = state.revision;
      const result = await state.config.request('submit', collected.body);
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        state.submittedInk = collected.body.handwritingImages &&
          { attemptId: collected.body.attemptId, images: collected.body.handwritingImages };
        showResult(state, result);
      }
    } catch (error) {
      if (state.dialog.open) {
        if (error.status === 409) conflict(state, error);
        else status(state, error.message || '提交失败，作答已保留。', true);
      }
    } finally {
      state.busy = false;
      fields.disabled = false;
      control.disabled = false;
      control.removeAttribute('aria-busy');
      if (state.dialog.open) exitButton(state);
    }
  }

  async function abandon(state) {
    state.voice?.stop();
    if (!state.attempt || !await ask(state, {
      title: '放弃本次作答？', detail: [state.config.title, state.config.periodLabel || 'Day ' + state.config.dayIndex, state.config.subjectLabel].filter(Boolean).join(' · ') + '\n本次 ' + state.attempt.items.length + ' ' + state.config.unit + '的未提交答案与手写内容将被清除，无法恢复。已提交的记录不受影响。',
      cancel: '继续作答', accept: '放弃作答', destructive: true
    })) return;
    state.busy = true;
    exitButton(state);
    status(state, '正在退出闭卷答卷…');
    try {
      await state.config.request('quiz/abandon', { attemptId: state.attempt.attemptId });
      clearRememberedMode(state, state.attempt);
      state.attempt = null;
      if(state.config.course==='weekly')window.MingshiV2Components.ArtLearning?.refresh();
      if (state.dialog.open) returnToTask(state);
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '退出失败，请重试。', true);
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  function showResult(state, result) {
    window.MingshiV2Components.ArtLearning?.refresh();
    if (!result || !Array.isArray(result.items)) throw new Error('答卷结果暂不可用，请重试。');
    clearRememberedMode(state, state.attempt);
    state.attempt = null;
    state.dialog.querySelector('[data-quiz-conflict]').hidden = true;
    state.result = result;
    state.kpDrafts.clear();
    for (const item of result.items) {
      if (Array.isArray(item.keyPoints) && item.keyPoints.length) {
        state.kpDrafts.set(item.id, new Map(item.keyPoints.filter(pt => pt.hit).map(pt => [pt.id,'hit'])));
      }
    }
    state.selfWrong.clear();
    state.selfRight = new Set();
    for (const item of result.items) {
      if (item.graded !== false) continue;
      const saved = result.selfDecisions?.[item.id];
      if (saved === 'wrong') state.selfWrong.add(item.id);
      if (saved === 'right') state.selfRight.add(item.id);
    }
    state.filter = result.canSelfScore && result.items.some(item => item.graded === false) ? 'all' : state.resultFilter ||
      (!state.config.showAllResults && result.wrong > 0 && !result.items.some(item => item.graded === false) ? 'wrong' : 'all');
    state.resultFilter = null;
    destroyPads(state);
    status(state);
    state.revealedAt = Date.now();
    renderResult(state);
    exitButton(state);
    state.dialog.scrollTop = 0;
    state.dialog.querySelector('[data-quiz-action="filter-' + state.filter + '"]')?.focus({ preventScroll: true });
  }

  function answerValue(value, science) {
    // Only typeset unambiguous keyboard expressions. Keep prose and missing carets intact.
    const text = String(value);
    if (science && !text.includes('$') && (
      /^(?:\d+|[a-z])\s*\^\s*(?:[a-z0-9]|\{[a-z0-9]+\})(?:\s*[+-]\s*\d+)?$/iu.test(text) ||
      /^[a-z]\s*[⊆⊊⊂∈∉≠]\s*[a-z]$/iu.test(text) ||
      /^[+-]?\\?(?:sin|cos|tan|cot)\s*\([^)]+\)\s*=\s*[+-]?\\?(?:sin|cos|tan|cot)\s*[αβγθa-z]$/iu.test(text) ||
      /^[+-]?\\?(?:sin|cos|tan|cot)\s*[αβγθ]$/iu.test(text)
    )) {
      return '$' + esc(text) + '$';
    }
    return esc(text);
  }

  function answerMarkup(item, handwritingImage, science) {
    const parts = item.parts || [];
    if (!parts.length) return '';
    const positive = item.correct && parts.find(part => part.correct && part.feedback)?.feedback;
    const sheet = handwritingImage && parts.length > 1 && item.blankCount > 1;
    return `${sheet ? `<details><summary>查看本题手写原图（共 ${parts.length} 空）</summary>
      <img src="${esc(handwritingImage)}" alt="本题各空的手写作答"></details>` : ''}
      <dl class="art-quiz-answer-list">${parts.map((part, index) => `
      <div class="art-quiz-answer-row" ${part.correct === false ? 'data-wrong-answer' : part.correct === true ? 'data-correct-answer' : (item.graded === false || part.pendingReview) ? 'data-pending-answer' : ''}>
      <dt>${parts.length > 1 ? `第 ${index + 1} 空` : '作答'}</dt>
      <dd ${science && !handwritingImage && [part.submitted, part.expected].every(v => v && v.length <= 20) ? 'data-short-pair' : ''}>
        <div><strong>你的作答</strong>
        ${handwritingImage && !sheet && index === 0 ? `<img src="${esc(handwritingImage)}" alt="你的手写作答">` : ''}
        <span class="art-quiz-answer-value">${answerValue(part.submitted || (item.carriedForward && part.correct === null ? '沿用纸笔判定' : '未作答'), science)}</span></div>
        <div><strong>标准答案</strong><span class="art-quiz-answer-value">${answerValue(part.expected || '暂无标准答案', science)}</span></div>
        ${(part.correct === false || part.pendingReview) && part.feedback ? `<p class="art-quiz-meta">${esc(part.feedback)}</p>` : ''}</dd></div>`).join('')}</dl>
      ${positive ? `<p class="art-quiz-meta">${esc(positive)}</p>` : ''}`;
  }

  function needsProcessReview(item) {
    return item.graded === false && item.parts?.some(part => part.pendingReview);
  }

  function selfControls(state, item) {
    const process = needsProcessReview(item);
    return `<label>${process ? '核对推导' : '核对作答'}
      <select class="v2-select" data-quiz-process="${esc(item.id)}">
        <option value="" ${state.config.saveDecision ? 'disabled' : ''}
          ${!state.selfRight.has(item.id) && !state.selfWrong.has(item.id) ? 'selected' : ''}>未核对</option>
        <option value="right" ${state.selfRight.has(item.id) ? 'selected' : ''}>${process ? '过程完整且正确' : '正确'}</option>
        <option value="wrong" ${state.selfWrong.has(item.id) ? 'selected' : ''}>${process ? '过程缺失或有误' : '有误'}</option>
      </select></label>`;
  }

  function cleanEvalText(value) {
    return String(value ?? '').replace(/\{\{image:\d+\}\}/g, '').replace(/\s+/g, ' ').trim();
  }

  function clipEvalText(value, max = 120) {
    const text = cleanEvalText(value);
    if (!text) return '';
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }

  function evalExpectedText(item) {
    const parts = Array.isArray(item.parts) ? item.parts : [];
    const expectedParts = parts.length
      ? parts.map(part => cleanEvalText(part?.expected) || (item.answer_image_url || item.solutionImages?.length ? '详见规范答案图' : ''))
      : [cleanEvalText(item.teacherContent || item.expected || item.answer || '')].filter(Boolean);
    if (!expectedParts.length || expectedParts.every(v => !v)) {
      return item.answer_image_url || item.solutionImages?.length ? '详见规范答案图' : '暂未提供参考答案';
    }
    if (expectedParts.length === 1) return clipEvalText(expectedParts[0], 150);
    return expectedParts.map((text, idx) => `第${idx + 1}空「${clipEvalText(text || '略', 80)}」`).join('；');
  }

  function evalStudentQuote(item) {
    const parts = Array.isArray(item.parts) ? item.parts : [];
    if (parts.length > 1) {
      return parts.map((part, idx) => part?.submitted ? `第${idx + 1}空「${clipEvalText(part.submitted, 50)}」` : `第${idx + 1}空（未填）`).join('；');
    }
    const sub = cleanEvalText(parts[0]?.submitted ?? item.submitted);
    if (!sub) return item.carriedForward ? '沿用此前纸笔判定（未重填）' : '未作答（空白）';
    if (sub === '手写作答') return '手写作答（见下方作答图）';
    return `原答：「${clipEvalText(sub, 120)}」`;
  }

  function resolveEvaluation(result, config) {
    if (result.evaluation?.overview && result.evaluation?.details) return result.evaluation;
    const unit = config.unit || '题';
    const course = config.course || '120d';
    const items = Array.isArray(result.items) ? result.items : [];
    const isShort = Boolean(result.short && result.blankStats);
    const gains = [];
    const deductions = [];
    const pendingItems = [];
    const corrections = [];
    let score = 0;
    let maxScore = 0;

    items.forEach((item, index) => {
      const seq = item.sequence ?? index + 1;
      const parts = Array.isArray(item.parts) ? item.parts : [];
      const module = cleanEvalText(item.chapter || item.module || '');
      const isPending = item.graded === false || (item.correct == null && parts.some(part => part?.pendingReview));
      if (isPending) {
        const quote = evalStudentQuote(item);
        const fb = cleanEvalText(parts[0]?.feedback);
        pendingItems.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, studentQuote: quote,
          reason: fb || `本题为主观/手写作答，当前状态为「${item.gradeSource || '待老师复核'}」，暂不计入自动得分与扣分。`
        });
        return;
      }
      const itemMax = isShort
        ? Math.max(1, parts.filter(p => p?.correct !== null && p?.correct !== undefined).length || parts.length || 1)
        : (Number.isFinite(Number(item.maxScore)) && Number(item.maxScore) > 0 ? Number(item.maxScore) : 1);
      const itemScore = isShort
        ? parts.filter(p => p?.correct === true).length
        : (Number.isFinite(Number(item.score)) ? Number(item.score) : (item.correct ? itemMax : 0));
      score += itemScore;
      maxScore += itemMax;
      const quote = evalStudentQuote(item);
      const expected = evalExpectedText(item);
      const hasWrongParts = parts.some(p => p?.correct === false);

      if (item.correct) {
        gains.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, pointsText: `+${itemScore} 分`,
          studentAnswer: quote,
          reason: `${quote}与规范答案「${clipEvalText(expected, 60)}」一致，判定正确，计 +${itemScore} 分。`
        });
      }
      if (!item.correct || (hasWrongParts && !isShort)) {
        const isWarning = Boolean(item.correct);
        const lost = isWarning ? 0 : Math.max(1, itemMax - itemScore);
        const missing = parts.flatMap(p => Array.isArray(p?.missing) ? p.missing : []).map(cleanEvalText).filter(Boolean);
        const fb = cleanEvalText(parts.find(p => p?.correct === false)?.feedback || parts[0]?.feedback);
        let reason;
        if (isWarning) {
          reason = `${quote}，本卡总分过线但存在错空，不扣整卡分，错空仍计入复盘。`;
        } else if (!cleanEvalText(parts[0]?.submitted ?? item.submitted) && parts.length <= 1) {
          reason = `未作答（空白），缺少规范答案「${clipEvalText(expected, 80)}」，扣 ${lost} 分。`;
        } else if (missing.length) {
          reason = `${quote}遗漏核心要点：「${missing.join('」「')}」${fb ? `（${clipEvalText(fb, 70)}）` : ''}，扣 ${lost} 分。`;
        } else {
          reason = `${quote}与规范答案「${clipEvalText(expected, 80)}」不符${fb ? `（${clipEvalText(fb, 70)}）` : ''}，扣 ${lost} 分。`;
        }
        deductions.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, lostPoints: lost,
          pointsText: isWarning ? '扣 0 分（错空预警）' : `扣 ${lost} 分`,
          studentQuote: quote, expected, reason,
          impact: isWarning ? '错空已加入「错题复盘」队列。' : `导致本卷失 ${lost} 分，已自动写入「错题复盘」队列。`,
          isWarning
        });
        const detail = item.detail_analysis_json;
        const explanation = (missing.length ? `补全遗漏要点：「${missing.join('」「')}」；` : '') +
          (cleanEvalText(detail?.hook_line || item.analysis) || cleanEvalText(fb) || '对照规范答案修正审题与关键步骤。');
        corrections.push({
          id: item.id, sequence: seq, label: `第 ${seq} ${unit}`, module, before: quote, after: expected,
          explanation: clipEvalText(explanation, 150)
        });
      }
    });

    if (isShort && result.blankStats) {
      score = Number(result.blankStats.correct || 0);
      maxScore = Number(result.blankStats.correct || 0) + Number(result.blankStats.wrong || 0);
    }
    const accuracy = maxScore > 0 ? score * 100 / maxScore : null;
    const rate = accuracy === null ? '—' : `${accuracy.toFixed(1).replace(/\.0$/, '')}%`;
    const light = result.light || 'pending';
    const passMap = {
      green: '绿灯达标（已过关）', yellow: '黄灯待巩固（基本达标，需复盘错题）',
      red: '红灯未过关（需订正并复测）', pending: '待老师复核（暂未出正式灯色）'
    };
    const scoreLabel = maxScore > 0
      ? `得分：${score} / ${maxScore} 分${isShort ? '（按填空计分）' : ''}`
      : `得分：0 / 0 分（${pendingItems.length} ${unit}待老师复核，暂未计分）`;
    const scoringRule = (isShort
      ? '分段短练按填空计分：每空 1 分，答对 +1 分，错答或未填扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。'
      : `每${unit} 1 分，答对 +1 分，错答/漏要点/未作答扣 1 分；绿灯 ≥ 90%、黄灯 80%～89.9%、红灯 < 80%。`) +
      (pendingItems.length ? `当前有 ${pendingItems.length} ${unit}待老师复核，暂不计入自动评分分母。` : '');
    const realLost = deductions.filter(d => !d.isWarning).length;
    const summary = maxScore > 0
      ? `本次已评改 ${maxScore} ${isShort ? '空' : unit}，实得 ${score} / ${maxScore} 分（正确率 ${rate}）：做对 ${gains.length} ${unit}，失分 ${realLost} ${unit}${pendingItems.length ? `，另有 ${pendingItems.length} ${unit}待老师复核` : ''}。${deductions.length ? '请逐条核对失分依据并即时订正。' : '已评改部分全部答对，继续保持。'}`
      : `本次共提交 ${pendingItems.length} ${unit}待老师复核作答，待人工批改后输出最终分数与灯色。`;
    const nextSteps = [];
    if (deductions.length) {
      nextSteps.push(`立即订正失分项：点击下方「当堂即时订正（不计分）」，重写 ${deductions.map(d => `第 ${d.sequence} ${unit}`).join('、')}，直到与「正确示范」一致。`);
      const weakModules = [...new Set(deductions.map(d => d.module).filter(Boolean))];
      if (weakModules.length) nextSteps.push(`回看薄弱模块：「${weakModules.join('」「')}」，补牢核心概念与审题条件。`);
      if (['100d', '120d'].includes(course) && !isShort) {
        nextSteps.push(result.nextReviewAt ? `正式复测将于 ${result.nextReviewAt} 开放，届时进入「错题复盘」重测消灯。` : '错题已纳入「错题复盘」队列，复测时优先消除红/黄灯错题。');
      }
    } else if (maxScore > 0) {
      nextSteps.push('本次已评改题目全部答对，保持闭卷审题规范，可继续下一学习日任务。');
    }
    if (pendingItems.length) {
      nextSteps.push(`待复核自查：第 ${pendingItems.map(p => p.sequence).join('、')} ${unit}待老师复核，可先对照参考答案与解析检查关键步骤。`);
    }
    return {
      overview: {
        score, maxScore, pendingCount: pendingItems.length, accuracy, accuracyText: rate, light,
        passStatus: (passMap[light] || passMap.pending) + (pendingItems.length && maxScore > 0 ? ` · 另有 ${pendingItems.length} ${unit}待老师复核` : ''),
        scoreLabel, scoringRule, summary
      },
      details: { gains, deductions, pendingItems },
      corrections,
      nextSteps
    };
  }

  function renderEvaluation(evaluation) {
    const { overview, details, corrections, nextSteps } = evaluation;
    const gainsHtml = details.gains.length
      ? `<ul class="art-quiz-eval-items">${details.gains.map(g =>
        `<li><strong>${esc(g.label)}${g.module ? `（${esc(g.module)}）` : ''} · <span class="art-quiz-eval-tag is-gain">${esc(g.pointsText)}</span></strong><p>${esc(g.reason)}</p></li>`).join('')}</ul>`
      : '<p class="art-quiz-eval-empty">本次已自动评改部分暂无拿分项。</p>';
    const deductionsHtml = details.deductions.length
      ? `<ul class="art-quiz-eval-items">${details.deductions.map(d =>
        `<li><strong>${esc(d.label)}${d.module ? `（${esc(d.module)}）` : ''} · <span class="art-quiz-eval-tag is-loss">${esc(d.pointsText)}</span></strong><p>${esc(d.reason)}</p><p class="art-quiz-eval-impact">${esc(d.impact)}</p></li>`).join('')}</ul>`
      : '<p class="art-quiz-eval-empty">本次已自动评改部分无扣分/失分项。</p>';
    const pendingHtml = details.pendingItems.length
      ? `<div class="art-quiz-eval-pending"><h5>待老师复核项（暂不计分）</h5><ul class="art-quiz-eval-items">${details.pendingItems.map(p =>
        `<li><strong>${esc(p.label)}${p.module ? `（${esc(p.module)}）` : ''} · <span class="art-quiz-eval-tag is-pending">待复核</span></strong><p>${esc(p.studentQuote)} — ${esc(p.reason)}</p></li>`).join('')}</ul></div>`
      : '';
    const correctionsHtml = corrections.length
      ? `<div class="art-quiz-eval-corrections">${corrections.map(c =>
        `<article class="art-quiz-eval-correction"><h5>${esc(c.label)}${c.module ? ` · ${esc(c.module)}` : ''}</h5>
          <div class="art-quiz-eval-compare">
            <div class="art-quiz-eval-before"><strong>原答</strong><p>${esc(String(c.before || '').replace(/^原答：/, ''))}</p></div>
            <div class="art-quiz-eval-after"><strong>正确示范</strong><p>${esc(c.after)}</p></div>
          </div>
          <p class="art-quiz-eval-explain"><b>纠正要点：</b>${esc(c.explanation)}</p>
        </article>`).join('')}</div>`
      : '<p class="art-quiz-eval-empty">本次已自动评改题目全部正确，无需额外订正。</p>';
    const stepsHtml = `<ol class="art-quiz-eval-steps">${nextSteps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`;

    return `<section class="art-quiz-evaluation" aria-label="批改与评估报告">
      <div class="art-quiz-eval-block">
        <div class="art-quiz-eval-head">
          <h4>一、得分与总评</h4>
          <strong class="art-quiz-eval-score">${esc(overview.scoreLabel)}</strong>
        </div>
        <p class="art-quiz-eval-status">过关状态：<b>${esc(overview.passStatus)}</b></p>
        <p>${esc(overview.summary)}</p>
        <p class="art-quiz-eval-rule"><b>计分依据：</b>${esc(overview.scoringRule)}</p>
      </div>
      <div class="art-quiz-eval-block">
        <h4>二、得分与扣分原因明细</h4>
        <div class="art-quiz-eval-columns">
          <div class="art-quiz-eval-gains"><h5>做对 / 加分点（${details.gains.length}）</h5>${gainsHtml}</div>
          <div class="art-quiz-eval-deductions"><h5>主要扣分点（带原句/具体依据，${details.deductions.length}）</h5>${deductionsHtml}</div>
        </div>
        ${pendingHtml}
      </div>
      <div class="art-quiz-eval-block">
        <h4>三、针对性纠正示范</h4>
        ${correctionsHtml}
      </div>
      <div class="art-quiz-eval-block">
        <h4>四、下一步改进建议</h4>
        ${stepsHtml}
      </div>
    </section>`;
  }

  function itemReasonMarkup(item) {
    const detail = item.scoreDetail;
    const isPending = item.graded === false || (item.correct == null && item.parts?.some(p => p?.pendingReview));
    const tone = isPending ? 'is-pending' : (item.correct && !item.parts?.some(p => p?.correct === false)) ? 'is-correct' : 'is-wrong';
    const title = isPending ? '复核说明' : !item.correct ? '扣分依据' : item.parts?.some(p => p?.correct === false) ? '得分与错空预警' : '得分依据';
    let text = detail?.reason;
    if (!text) {
      const quote = evalStudentQuote(item);
      const expected = evalExpectedText(item);
      text = isPending
        ? `${quote}，当前为待老师复核状态，暂不计入自动得分与扣分。`
        : item.correct
          ? `${quote}与规范答案「${clipEvalText(expected, 60)}」一致，判定正确。`
          : `${quote}与规范答案「${clipEvalText(expected, 60)}」不符，本题扣 1 分。`;
    }
    return `<div class="art-quiz-item-reason ${tone}"><strong>${title}：</strong><span>${esc(text)}</span></div>`;
  }

  const COOLDOWN_MS = 2000;
  function cooldownRemaining(state) {
    return Math.max(0, COOLDOWN_MS - (Date.now() - (state.revealedAt || 0)));
  }

  function renderSelfCheckPanel(state, item) {
    if (!state.config.selfCheck || !Array.isArray(item.keyPoints) || !item.keyPoints.length) return '';
    const compound = Boolean(item.subquestionCount);
    const draft = state.kpDrafts.get(item.id) || new Map();
    const editable = item.canSelfCheck && item.needsSelfCheck && !item.selfChecked;
    const total = item.keyPoints.length;
    const hitCount = editable ? [...draft.values()].filter(v => v === 'hit').length : item.hitCount;
    const remaining = cooldownRemaining(state);
    const allHitSelected = hitCount === total;
    const waitSec = Math.ceil(remaining / 1000);
    const heading = compound ? '逐问自查' : '逐点自查核对';
    const list = item.keyPoints.map((pt,idx) => {
      const choice = editable ? draft.get(pt.id) : pt.hit ? 'hit' : pt.unmastered ? 'unmastered' : 'missed';
      const color = choice === 'hit' ? 'is-hit' : choice ? 'is-missed' : '';
      const part = item.parts[pt.blankIndex];
      const ref = compound ? `<div>你的作答 · ${esc(part.submitted || '未作答')}</div>
        <div>标答 · <mark class="art-kp-mark ${color}">${esc(part.expected)}</mark></div>` : '';
      const buttons = [['hit',compound ? '答对' : '背出'],['missed',compound ? '漏点' : '漏背'],['unmastered','未掌握']];
      return `<li class="art-kp-row" data-kp-row="${esc(pt.id)}" data-hit="${choice ? choice === 'hit' : ''}">
        <div><mark class="art-kp-mark ${color}">${compound ? '' : (idx+1)+'. '}${esc(pt.text)}</mark>${ref}</div>
        ${editable ? `<div class="art-kp-toggles" role="group" aria-label="第 ${idx+1} 个采分点">
          ${buttons.map(([key,label]) => `<button type="button" class="art-kp-toggle" data-kp-id="${esc(pt.id)}" data-kp-state="${key}" aria-pressed="${choice === key}">${label}</button>`).join('')}
        </div>` : `<strong>${buttons.find(([key]) => key === choice)[1]}</strong>`}</li>`;
    }).join('');
    return `<section class="art-self-check-panel" data-self-check-item="${esc(item.id)}" aria-label="${heading}">
      <div class="art-self-check-head"><strong>${heading} · 命中 ${hitCount}/${total} 个采分点</strong>
        <small>${editable ? '逐项核对，确认后只能通过闭卷复测改分。' : item.correct ? '已过关' : '请在下次闭卷复测补齐漏点。'}</small>
      </div>
      <ol class="art-kp-list">${list}</ol>
      ${editable ? `
      <div class="art-kp-quick-bar" role="group" aria-label="快捷自查选项">
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="all_hit" data-cooldown-guard ${remaining > 0 ? 'disabled' : ''}>${remaining > 0 ? `全命中（${waitSec}s）` : '全命中'}</button>
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="partial_missed">漏背部分</button>
        <button type="button" class="v2-btn v2-btn-sm" data-kp-quick="unmastered">未掌握</button>
        <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-quiz-action="confirm-self-check" data-item-id="${esc(item.id)}" ${remaining > 0 && allHitSelected ? 'disabled data-cooldown-confirm="1"' : ''}>确认自查结果</button>
      </div>
      ${remaining > 0 ? `<p class="art-kp-cooldown-note" data-cooldown-note>请认真对照标准答案，${waitSec} 秒后可提交「全命中」。</p>` : '<p class="art-kp-cooldown-note" data-cooldown-note hidden></p>'}` : ''}
    </section>`;
  }

  function renderAnswerFeedbackBox(state, item) {
    if (!state.config.reportAnswerError || (!item.subquestionCount && !state.config.humanitiesSelfCheck)) return '';
    return `<div class="art-answer-feedback-wrap">
      <button type="button" class="v2-btn v2-btn-sm" data-quiz-action="toggle-answer-feedback" aria-expanded="false">反馈标答有误</button>
      <div class="art-answer-feedback-box" data-feedback-box="${esc(item.id)}" hidden>
        <textarea class="v2-input" data-feedback-input maxlength="500" placeholder="请简述哪处标答可能有误（500 字以内）"></textarea>
        <div class="art-quiz-actions"><button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-quiz-action="submit-answer-feedback" data-item-id="${esc(item.id)}">提交反馈</button></div>
      </div>
    </div>`;
  }

  function startCooldownTicker(state) {
    clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    if (cooldownRemaining(state) <= 0) return;
    const sync = () => {
      if (!state.dialog.open || state.attempt) {
        clearInterval(state.cooldownTimer);
        state.cooldownTimer = null;
        return;
      }
      const rem = cooldownRemaining(state);
      const waitSec = Math.ceil(rem / 1000);
      state.dialog.querySelectorAll('[data-cooldown-guard]').forEach(btn => {
        btn.disabled = rem > 0;
        btn.textContent = rem > 0 ? `全命中（${waitSec}s）` : '全命中';
      });
      state.dialog.querySelectorAll('[data-cooldown-confirm]').forEach(btn => {
        btn.disabled = rem > 0;
      });
      state.dialog.querySelectorAll('[data-cooldown-note]').forEach(note => {
        if (rem > 0) {
          note.hidden = false;
          note.textContent = `请认真对照标准答案，${waitSec} 秒后可提交「全命中」。`;
        } else {
          note.hidden = true;
          note.textContent = '';
        }
      });
      if (rem <= 0) {
        clearInterval(state.cooldownTimer);
        state.cooldownTimer = null;
      }
    };
    state.cooldownTimer = setInterval(sync, 250);
  }

  function renderResult(state) {
    state.voice?.destroy();
    state.voice = null;
    const { result, config, filter } = state;
    const ink = state.submittedInk?.attemptId === result.attemptId ? state.submittedInk.images : null;
    const counts = { wrong: Number(result.wrong), all: Number(result.total), correct: Number(result.correct) };
    const pending = result.items.filter(item => item.graded === false);
    const canSelfScore = pending.length > 0 && result.canSelfScore !== false && typeof config.selfScore === 'function';
    const gradedTotal = result.gradedCount ?? Math.max(0, counts.all - pending.length);
    const activeFilter = filter === 'pending' && !pending.length ? 'all' : filter;
    const filterKeys = pending.length ? { ...actions, pending: '待老师复核' } : actions;
    const filterCounts = { ...counts, pending: pending.length };
    const entries = result.items.filter(item => activeFilter === 'all' ||
      (activeFilter === 'correct' ? item.correct :
       activeFilter === 'pending' ? item.graded === false :
       item.correct === false && item.graded !== false));
    const accuracy = Number.isFinite(result.accuracy) ? result.accuracy : gradedTotal ? 100 * counts.correct / gradedTotal : 0;
    const rate = accuracy.toFixed(1).replace(/\.0$/, '');
    const blank = result.blankStats;
    const blankSummary = blank ? `<p class="art-quiz-meta">填空 ${esc(blank.correct)} 对 · ${esc(blank.wrong)} 错${blank.unknown ?
      ` · ${esc(blank.unknown)} 空${pending.length ? '待复核' : '沿用纸笔判定'}` : ''}</p>` : '';
    const light = canSelfScore ? 'pending' : (Object.hasOwn(lights, result.light) ? result.light : 'pending');
    const daily = ['100d', '120d'].includes(config.course);
    const waiting = result.short || result.queueOnly || (!daily && pending.length > 0) || daily && (result.canRetest === false || config.reviewHeld);
    const reviewNote = daily && gradedTotal > 0 && result.nextReviewAt && !config.reviewHeld ?
      `<p class="art-quiz-meta">${waiting ? esc(result.nextReviewAt) + ' 开放正式复测' : '正式复测已开放'}，复测成绩更新灯色。当堂订正不计分。</p>` : '';
    const summaryText = gradedTotal
      ? `得分 ${esc(result.points ?? counts.correct)}/${esc(gradedTotal)} 分 · 正确率 ${esc(rate)}% · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误`
      : '已交卷，暂无可计分题目';
    const cardStats = result.cardStats;
    const hasCardStats = daily && cardStats && result.items.some(it => it.cardStatus);
    const cardStatsBar = hasCardStats
      ? `<div class="art-quiz-card-stats" role="status" aria-label="过关状态分布">
          <span class="art-quiz-card-stat is-green">绿灯已过关 ${esc(cardStats.passed)} ${config.unit}</span>
          <span class="art-quiz-card-stat is-yellow">黄灯待补漏 ${esc(cardStats.partial)} ${config.unit}</span>
          <span class="art-quiz-card-stat is-red">红灯未掌握 ${esc(cardStats.failed)} ${config.unit}</span>
        </div>`
      : '';
    const automatic = result.autoGradedCount ?? gradedTotal;
    const statusPills = pending.length ? `<div class="art-quiz-status-pills">
      ${automatic ? `<span class="art-quiz-status-pill is-auto">已自动评改 ${esc(automatic)} ${config.unit}</span>` : ''}
      <span class="art-quiz-status-pill is-pending">${canSelfScore ? '待核对' : '待老师复核'} ${esc(pending.length)} ${config.unit}，暂不计分</span>
    </div>` : '';
    const evaluation = resolveEvaluation(result, config);
    const checking = result.items.some(it => it.needsSelfCheck);
    const report = checking ? `<details><summary>查看完整评估报告</summary>${renderEvaluation(evaluation)}</details>` : renderEvaluation(evaluation);
    entries.sort((a,b) => Number(Boolean(b.needsSelfCheck))-Number(Boolean(a.needsSelfCheck)));
    targetBody(state).innerHTML = `<section class="art-quiz-summary" aria-label="本科过关结果">
      ${result.queueOnly ? '<strong>错题复测</strong>' : `<span class="art-quiz-light is-${light}">${pending.length && !gradedTotal && !canSelfScore ? '已交卷 · 待复核' : lights[light]}</span>`}
      <p>${summaryText}${result.attemptCount ? ` · <span style="white-space:nowrap">第 ${esc(result.attemptCount)} 次尝试</span>` : ''}</p>${cardStatsBar}${statusPills}${blankSummary}
      ${checking ? '<p class="art-quiz-meta">请先完成下方自查。确认前按规则初判或未掌握记录，暂不计入过关。</p>' : ''}
      ${daily && (counts.wrong || blank?.wrong) ? `<p class="art-quiz-meta">${config.course === '100d'
        ? '未过关或待补漏的卡片已自动写入「错题复盘」，重测全命中后消灯移出。' : '错题已加入「错题复盘」，可按科目查看。'}</p>` : ''}
      ${result.queueOnly ? '<p class="art-quiz-meta">本次仅复测待消项，整科过关成绩保持不变。</p>' :
        result.short ? '<p class="art-quiz-meta">分段短练 · 按本次填写的空数核对。不替代整科闭卷，不会提前改变正式灯色。</p>' : reviewNote}</section>${report}<div class="art-quiz-actions art-quiz-filters" aria-label="筛选逐题结果">
      ${Object.keys(filterKeys).map(key => button(`${filterKeys[key]}（${filterCounts[key]}）`, 'filter-' + key, { pressed: activeFilter === key })).join('')}</div>
      ${entries.length ? `<ol class="art-quiz-list">${entries.map((item, index) => {
        const isPending = item.graded === false;
        const sourceText = item.gradeSource || (item.reviewSource === 'teacher' ? '教师复核' : result.reviewSource === 'student' ? '学生自评' : isPending ? (canSelfScore ? '待核对' : '待老师复核') : '系统已评改');
        const flagText = isPending ? (canSelfScore ? '待核对' : '待老师复核')
          : item.cardStatus === 'partial' ? '黄灯待补漏'
          : item.cardStatus === 'failed' ? '红灯未掌握'
          : item.cardStatus === 'passed' ? '绿灯已过关'
          : !item.correct ? '错误'
          : config.course === '100d' && item.parts?.some(part => part.correct === false) ? '达标 · 有错空' : '正确';
        const flagClass = isPending || item.cardStatus === 'partial' ? 'is-pending' : item.correct ? 'is-correct' : 'is-wrong';
        const sourceClass = isPending ? 'is-pending' : item.reviewSource === 'teacher' ? 'is-teacher' : 'is-auto';
        const hitBadge = Number.isFinite(item.totalCount) && item.totalCount > 0
          ? `<span class="art-quiz-score">命中 ${esc(item.hitCount ?? 0)}/${esc(item.totalCount)} 点</span>` : '';
        const scoreBadge = !isPending
          ? `<span class="art-quiz-score">得分 ${esc(item.score ?? item.earned ?? (item.correct ? 1 : 0))}/${esc(item.maxScore ?? 1)} 分</span>` : '';
        return `<li class="art-quiz-item" data-result-item="${esc(item.id)}"><h3>第 ${esc(item.sequence ?? index + 1)} ${config.unit}
          <span class="art-quiz-result-flag ${flagClass}">${flagText}</span>
          ${hitBadge}${scoreBadge}
          ${sourceText === flagText ? '' : `<span class="art-quiz-grade-source ${sourceClass}">${esc(sourceText)}</span>`}
          <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${item.subquestionCount && item.keyPoints?.length ? `<details><summary>查看原题</summary>${config.renderQuestion(item,index,false)}</details>
            ${item.reviewInk ? `<img alt="你的手写作答" src="${esc(item.reviewInk)}">` : ''}${renderSelfCheckPanel(state,item)}`
            : config.renderQuestion(item,index,false) + answerMarkup(item, item.reviewInk || ink?.[item.id], scienceSubject.test(config.subjectKey)) + renderSelfCheckPanel(state,item)}${itemReasonMarkup(item)}${item.analysis ? `<div class="art-quiz-analysis-box"><strong>记忆与解题要点</strong><div class="art-quiz-analysis-text">${esc(item.analysis)}</div></div>` : ''}${config.renderReference(item, result)}${renderAnswerFeedbackBox(state, item)}
          ${canSelfScore && isPending ? selfControls(state, item) : ''}</li>`;
      }).join('')}</ol>` : '<p class="art-quiz-empty">' + (activeFilter === 'wrong' ? '暂无错题。可切换到「全部明细」查看每题反馈。' : '此筛选下没有题目，试试「全部明细」。') + '</p>'}
      <footer class="art-quiz-actions art-quiz-footer">
        ${canSelfScore ? button('提交自评，待复核', 'self-score', { primary: true }) : pending.length && !gradedTotal ? '' :
          `${daily && counts.wrong ? button('当堂即时订正（不计分）', 'correct-now', { primary: waiting }) : ''}
          ${!waiting && counts.wrong ? button(`仅重测本次错题（${counts.wrong} 题）`, 'wrong-retry', { primary: true }) : ''}
          ${waiting ? '' : button('全科重新过关', 'full-retry', { primary: !counts.wrong })}`}
        ${button('返回今日任务', 'return')}
      </footer>`;
    const saveBanner=document.querySelector('#trial-preserve');
    if (saveBanner && !saveBanner.hidden && !pending.length) {
      const save=document.createElement('button');
      save.className='v2-btn v2-btn-primary';
      save.type='button';
      save.textContent='保存进度，换设备续学';
      save.onclick=()=>{state.dialog.close(); window.dispatchEvent(new Event('mrxu-trial-preserve'));};
      targetBody(state).querySelector('.art-quiz-footer').prepend(save);
    }
    targetBody(state).querySelectorAll('[data-quiz-process]').forEach(control => control.onchange = () => {
      const id = control.dataset.quizProcess;
      if (config.saveDecision) return void saveDecision(state, control);
      state.selfWrong.delete(id);
      state.selfRight.delete(id);
      if (control.value === 'right') state.selfRight.add(id);
      if (control.value === 'wrong') state.selfWrong.add(id);
    });
    startCooldownTicker(state);
    renderContent(state);
    config.onResultRendered?.(targetBody(state), result);
  }

  async function saveDecision(state, control) {
    const { result, config } = state;
    const itemId = control.dataset.quizProcess;
    const decision = control.value;
    if (state.busy || !['right', 'wrong'].includes(decision)) return;
    const previous = state.selfWrong.has(itemId) ? 'wrong' : state.selfRight.has(itemId) ? 'right' : '';
    if (previous === decision) return;
    state.busy = true;
    exitButton(state);
    const controls = targetBody(state).querySelectorAll('[data-quiz-process], [data-quiz-action="self-score"]');
    controls.forEach(el => { el.disabled = true; });
    const currentResult = () => current === state && state.dialog.open && state.result === result;
    status(state, '正在保存本题核对结果…');
    try {
      const saved = await config.saveDecision(result.attemptId, itemId, decision);
      if (!currentResult()) return;
      if (saved?.itemId !== itemId || saved.decision !== decision) throw new Error('本题未确认保存，请重新选择。');
      state.selfRight.delete(itemId);
      state.selfWrong.delete(itemId);
      (decision === 'right' ? state.selfRight : state.selfWrong).add(itemId);
      config.onReviewChange?.();
      status(state, decision === 'wrong' ? '本题已加入错题复盘。请继续核对并提交自评。' : '本题已暂存。自评正确仍需教师复核。');
    } catch (error) {
      if (currentResult()) {
        control.value = previous;
        status(state, error.message || '本题未能保存，请重新选择。', true);
      }
    } finally {
      state.busy = false;
      if (currentResult()) {
        controls.forEach(el => { el.disabled = false; });
        exitButton(state);
      }
    }
  }

  function correctNow(state) {
    const { config, result } = state;
    if (state.attempt || !result || result.canSelfScore) return;
    const questions = result.items.filter(item => item.graded !== false && item.correct === false);
    if (!questions.length) return;
    const body = targetBody(state);
    body.innerHTML = `<h3>当堂即时订正</h3>
      <p class="art-quiz-meta">请重新作答，再展开参考答案自行核对。本次订正不保存、不计分、不改变灯色。</p>
      <ol class="art-quiz-list">${questions.map((item, i) => `
        <li class="art-quiz-item"><h3>第 ${esc(item.sequence ?? i + 1)} ${config.unit}</h3>
          ${config.renderQuestion(item, i, true)}
          <details><summary>核对参考答案</summary>
          ${(item.parts || []).map(part => `<p>${esc(part.expected || '见解析')}</p>`).join('')}
          ${config.renderReference(item, result)}</details>
        </li>`).join('')}</ol>
      <footer class="art-quiz-actions art-quiz-footer">${button('返回过关结果', 'correction-back', { primary: true })}</footer>`;
    addFormulaTools(state, questions);
    state.voice = window.MingshiV2Components.VoiceInput?.mount(state.dialog);
    renderContent(state);
    body.querySelector('input,textarea,summary')?.focus();
  }

  async function selfScore(state, control) {
    const unchecked = state.result.items.find(item => item.graded === false &&
      !state.selfRight.has(item.id) && !state.selfWrong.has(item.id));
    if (unchecked) {
      state.filter = 'all';
      renderResult(state);
      status(state, '还有题目未核对，请逐题选择正确或有误。', true);
      [...targetBody(state).querySelectorAll('[data-quiz-process]')].find(el => el.dataset.quizProcess === unchecked.id)?.focus();
      return;
    }
    if (!window.confirm('请确认已逐题核对。自评正确的题会保留待复核，不计入正式成绩。')) return;
    state.busy = true;
    exitButton(state);
    control.disabled = true;
    status(state, '正在提交核对结果…');
    try {
      const result = await state.config.selfScore(state.result.attemptId, [...state.selfWrong], [...state.selfRight]);
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        showResult(state, result);
      }
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '核对结果暂时无法保存。', true);
    } finally {
      state.busy = false;
      control.disabled = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  function returnToTask(state) {
    state.dialog.close();
    void state.config.onReturn?.();
  }

  async function submitSelfCheck(state, itemId, quickAction = null, control = null) {
    if (!state.config.selfCheck || !state.result) return;
    const item = state.result.items.find(it => it.id === itemId);
    if (!item) return;
    const draft = state.kpDrafts.get(itemId) || new Map();
    const checks = (item.keyPoints || []).map((pt, idx) => {
      const pid = pt.id || `p${idx}`;
      return { id: pid, hit: draft.get(pid) === 'hit', unmastered: draft.get(pid) === 'unmastered' };
    });
    if (!quickAction && control?.closest('[data-choose-miss]') && checks.every(c => c.hit)) {
      status(state,'请先点出具体漏点，全部正确请使用「全命中」。',true);
      return;
    }
    if (!quickAction && checks.some(c => !draft.has(c.id))) {
      status(state,'请逐项勾选，或使用快捷选择。',true);
      return;
    }
    const elapsedMs = Math.max(0, Date.now() - (state.revealedAt || 0));
    state.busy = true;
    if (control) control.disabled = true;
    status(state, '正在保存逐点自查结果…');
    try {
      const updated = await state.config.selfCheck({
        attemptId: state.result.attemptId,
        itemId,
        checks,
        ...(quickAction ? { quickAction } : {}),
        elapsedMs
      });
      if (state.dialog.open) {
        state.config.onReviewChange?.();
        window.MingshiV2Components.ArtLearning?.refresh();
        state.result = updated;
        state.kpDrafts.delete(itemId);
        renderResult(state);
        const next = state.dialog.querySelector('[data-self-check-item]:has([data-kp-quick])');
        if (next) next.scrollIntoView({block:'start'});
        else state.dialog.scrollTop = 0;
        status(state, '自查已保存，过关统计和错题复盘已同步。');
      }
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '保存自查结果失败，请重试。', true);
    } finally {
      state.busy = false;
      if (control && control.isConnected) control.disabled = false;
    }
  }

  async function submitAnswerFeedback(state, itemId, control) {
    const box = control.closest('.art-answer-feedback-box');
    const textarea = box?.querySelector('[data-feedback-input]');
    const reason = textarea?.value.trim() || '';
    if (!reason) {
      status(state, '请先简述标答哪处有误。', true);
      textarea?.focus();
      return;
    }
    state.busy = true;
    control.disabled = true;
    try {
      await state.config.reportAnswerError({
        attemptId: state.result.attemptId,
        dayIndex: state.config.dayIndex,
        subjectKey: state.config.subjectKey,
        itemId,
        reason
      });
      if (box) box.hidden = true;
      if (textarea) textarea.value = '';
      status(state, '已收到标答反馈，后续教研将统一核校。');
    } catch (error) {
      status(state, error.message || '反馈提交失败，请稍后再试。', true);
    } finally {
      state.busy = false;
      control.disabled = false;
    }
  }

  async function onClick(state, event) {
    const clickedImg = event.target.closest('img');
    if (clickedImg && !event.target.closest('button, a, [data-figure-reader]') && state.dialog.contains(clickedImg)) {
      event.preventDefault();
      event.stopPropagation();
      return openFallbackZoom(clickedImg, clickedImg);
    }
    const control = event.target.closest('button');
    if (!control || control.disabled || state.busy || state.confirming) return;
    const action = control.dataset.quizAction;
    const row = control.closest('[data-quiz-question]');
    if (control.hasAttribute('data-kp-id') && state.result) {
      const panel = control.closest('[data-self-check-item]');
      const itemId = panel?.dataset.selfCheckItem;
      const kpId = control.dataset.kpId;
      const hit = control.dataset.kpState === 'hit';
      if (itemId && kpId) {
        const draft = state.kpDrafts.get(itemId) || new Map();
        draft.set(kpId, control.dataset.kpState);
        state.kpDrafts.set(itemId, draft);
        const kpRow = control.closest('[data-kp-row]');
        if (kpRow) {
          kpRow.dataset.hit = String(hit);
          for (const mark of kpRow.querySelectorAll('mark')) mark.className = 'art-kp-mark ' + (hit ? 'is-hit' : 'is-missed');
          kpRow.querySelectorAll('[data-kp-state]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.kpState === control.dataset.kpState));
          });
        }
        const total = panel.querySelectorAll('[data-kp-row]').length;
        const hitCount = panel.querySelectorAll('[data-kp-row][data-hit="true"]').length;
        const head = panel.querySelector('.art-self-check-head strong');
        if (head) head.textContent = `${panel.getAttribute("aria-label")} · 命中 ${hitCount}/${total} 个采分点`;
        const confirmBtn = panel.querySelector('[data-quiz-action="confirm-self-check"]');
        if (confirmBtn) {
          const allHit = hitCount === total;
          const locked = allHit && cooldownRemaining(state) > 0;
          confirmBtn.disabled = locked;
          if (locked) confirmBtn.dataset.cooldownConfirm = '1';
          else delete confirmBtn.dataset.cooldownConfirm;
        }
      }
      return;
    }
    if (control.hasAttribute('data-kp-quick') && state.result) {
      const panel = control.closest('[data-self-check-item]');
      const itemId = panel?.dataset.selfCheckItem;
      if (itemId && control.dataset.kpQuick === 'partial_missed') {
        panel.dataset.chooseMiss = 'true';
        const draft = state.kpDrafts.get(itemId);
        for (const hit of panel.querySelectorAll('[data-kp-state="hit"]')) {
          if (!draft?.has(hit.dataset.kpId)) hit.click();
        }
        const note = panel.querySelector('[data-cooldown-note]');
        const help = document.createElement('p');
        help.className='art-quiz-meta';
        help.textContent='已预选其余项为命中，请点出具体漏点再确认。';
        if (!panel.querySelector('.art-quiz-meta')) note.before(help);
        panel.querySelector('[data-kp-row]')?.scrollIntoView({block:'center'});
      } else if (itemId) await submitSelfCheck(state, itemId, control.dataset.kpQuick, control);
      return;
    }
    if (action === 'confirm-self-check' && state.result) {
      await submitSelfCheck(state, control.dataset.itemId, null, control);
      return;
    }
    if (action === 'toggle-answer-feedback') {
      const box = control.nextElementSibling;
      if (box) {
        box.hidden = !box.hidden;
        control.setAttribute('aria-expanded', String(!box.hidden));
        if (!box.hidden) box.querySelector('textarea')?.focus();
      }
      return;
    }
    if (action === 'submit-answer-feedback') {
      await submitAnswerFeedback(state, control.dataset.itemId, control);
      return;
    }
    if (action === 'give-up' && state.attempt && row) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      if (state.gaveUp.has(item.id)) state.gaveUp.delete(item.id);
      else state.gaveUp.add(item.id);
      const active = state.gaveUp.has(item.id);
      row.toggleAttribute('data-gave-up', active);
      control.setAttribute('aria-pressed', String(active));
      control.textContent = active ? '已标「不会」（点此取消）' : '不会（交卷看标答）';
      updateProgress(state, row, false);
      return;
    }
    if (action === 'upload-photo' && state.attempt && row) {
      row.querySelector('input[data-quiz-photo]')?.click();
      return;
    }
    if (action === 'remove-photo' && state.attempt && row) {
      const item = state.attempt.items[Number(row.dataset.quizQuestion)];
      state.uploadedPhotos.delete(item.id);
      const preview = row.querySelector('[data-photo-preview]');
      if (preview) { preview.hidden = true; preview.innerHTML = ''; }
      updateProgress(state, row, false);
      return;
    }
    if(control.hasAttribute('data-mistake-flag')&&state.attempt){
      return window.MingshiV2Components.ArtLearning.mark(control,state.config,state.attempt,Number(row.dataset.quizQuestion));
    }
    const index = control.dataset.inkPlaceholder ?? control.dataset.quizSlot;
    if (index !== undefined && state.attempt) return chooseBlank(state, row, Number(index));
    if(control.dataset.channel && state.attempt){
      selectChannel(state,row,control.dataset.channel,true);return;
    }
    if (action === 'close') returnToTask(state);
    else if (action === 'abandon') await abandon(state);
    else if (action === 'submit') await submit(state, control);
    else if (action === 'restart') await start(state, state.mode);
    else if (action === 'view-result') await viewResult(state);
    else if (action === 'correct-now') correctNow(state);
    else if (action === 'correction-back') renderResult(state);
    else if (action === 'wrong-retry') await start(state, 'wrong_only');
    else if (action === 'full-retry') await start(state, 'full_retry');
    else if (action === 'self-score') await selfScore(state, control);
    else if (action === 'return') {
      if (state.attempt && control.closest('[data-quiz-conflict]') && !await ask(state, {
        title: '已保存本页答案吗？', detail: '返回会关闭本页，未同步的输入将无法恢复。请先复制文字或截图保存。',
        accept: '已保存，返回核对', cancel: '留在答卷', destructive: true
      })) return;
      returnToTask(state);
    }
    else if (action?.startsWith('filter-')) {
      state.filter = action.slice(7);
      renderResult(state);
      state.dialog.querySelector(`[data-quiz-action="${action}"]`)?.focus();
    } else if (action === 'undo' || action === 'clear') {
      const group = blankGroups.get(row);
      if (action === 'clear' && row.hasAttribute('data-whole-draft')) return;
      const active = group?.active;
      const target = group ? group.question + '第' + (active + 1) + '空' : '本题';
      if (action === 'clear' && !await ask(state, {
        title: '清空' + target + '的手写内容？', detail: '只删除' + target + '的笔画，保留其他作答和文字草稿。清空后无法撤销。', accept: '清空手写', destructive: true
      })) return;
      if (group && (active !== group.active || row.dataset.channel === 'type')) return;
      control.closest('[data-hw-wrap]').querySelector('canvas').__hwController?.[action]();
      updateProgress(state, control);
    } else state.config.handleQuestionAction?.(control);
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ArtReview = { reviewGroups, subjectFilter, markButton, markUnmastered };
  window.MingshiV2Components.ArtQuiz = { open, syncOwner(owner) {
    if (current && current.config.owner !== owner) current.dialog.close();
  } };
})();

