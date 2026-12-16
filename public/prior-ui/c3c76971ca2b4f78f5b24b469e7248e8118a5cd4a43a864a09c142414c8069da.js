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
    contents: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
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
        ${mainPortal ? '<a href="/parent" class="wyj-home-button">家长入口</a>' : `<a href="/#contact" class="wyj-home-button" data-offline-enrollment aria-label="联系线下报名">${icon('map-pin')}<span class="nav-expanded">联系线下报名</span></a>`}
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
    const current=['handouts','qbank','knowledge','deeptutor'].includes(page)?'resources':page;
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
      <a href="/content-library" class="shell-library-link" target="_blank" rel="noopener">现有内容总览</a>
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
        ${studentHeader ? '<a href="/content-library" target="_blank" rel="noopener">现有内容总览</a>' : ''}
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
    return `<nav id="${sidebar ? 'v2RoleNavigation' : 'v2ProductNavigation'}" class="shell-product-nav" aria-label="${sidebar ? '工作台导航' : '产品导航'}"${sidebar ? ' data-wyj-pill' : ''}>
      ${role === 'admin' ? link('direct', '/admin#direct-grant', '极速建档授权') : ''}
      ${link('home', homeHref, homeLabel, portal ? role : role === 'student' ? 'dashboard' : role === 'admin' ? 'admin' : 'home')}
      ${account && ['admin','teacher','student'].includes(account.role)&&!account.trial ? '<a href="/content-library" '+(account.sessionAccount?'target="_blank" rel="noopener"':'')+' title="现有内容总览">'+(sidebar?sidebarIcon('contents'):'')+'<span>现有内容总览</span></a>' : ''}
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
/* frontend/components/art-quiz.js */
(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const lights = { green: '绿灯 · 已过关', yellow: '黄灯 · 待复测', red: '红灯 · 需重测', pending: '灰灯 · 待评' };
  const actions = { wrong: '只看错题', all: '全部明细', correct: '只看答对' };
  const scienceSubject = /^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/i;
  const symbols = [['^', '次方'], ['⊆', '子集'], ['∈', '属于'], ['≠', '不等于'], ['√', '根号']];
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
      <p class="art-quiz-status" data-quiz-status role="status"></p></div><div data-quiz-exit></div></header>
      <div class="art-quiz-body" data-quiz-body></div>`;
    dialog.onclose = () => {
      clearTimeout(state.draftTimer);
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
      if (event.target.matches('input[data-blank]')) {
        chooseBlank(state, event.target.closest('[data-quiz-question]'), Number(event.target.dataset.blank), false);
      }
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
    if (!scienceSubject.test(state.config.subjectKey)) return;
    targetBody(state).querySelectorAll('.art-quiz-list > .art-quiz-item').forEach((row, index) => {
      if (items[index]?.gradingMode === 'choice') return;
      const fields = [...row.querySelectorAll('input[data-blank], input[data-typed], textarea[data-typed]')];
      if (!fields.length) return;
      const bar = document.createElement('div');
      bar.className = 'art-quiz-symbols';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '常用数学符号');
      // Use a neutral example so the hint cannot give away the subset count.
      const hintId = 'quiz-power-hint-' + index;
      bar.innerHTML = `<small id="${hintId}">次方用 <b>^</b>，例如 x² 输入 <b>x^2</b></small>
        <div>${symbols.map(([key, name]) =>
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
        active.setRangeText(key, start, end, 'end');
        active.dispatchEvent(new Event('input', { bubbles: true }));
      };
    });
  }

  function padMarkup(item, index, unit) {
    const height = Math.min(1120, Math.max(170, Number(item.blankCount || 0) * 27 + 44));
    return `<div class="art-quiz-pad" data-hw-wrap style="--art-quiz-pad-height:${height}px">
      <canvas data-hw-canvas aria-label="第 ${esc(index)} ${unit}手写区"></canvas>
      <div class="art-quiz-actions">${button('撤销笔画', 'undo')}${button('清空手写', 'clear')}</div>
    </div>`;
  }

  function channelPicker(item,index,unit){
    return `<div class="hw-mode-picker" role="group" aria-label="第 ${esc(index)} ${unit}作答方式">
      <button type="button" data-channel="touch">手指触控</button>
      <button type="button" data-channel="pen">手写笔</button>
      <button type="button" data-channel="type">文字输入</button></div>
      <small class="answer-source" data-channel-note></small>${padMarkup(item,index,unit)}`;
  }

  // One mounted pad per card. Park the other blanks as vectors, including
  // their original coordinate spaces, so changing slots never rasterizes ink.
  const blankGroups = new WeakMap();

  function bindBlanks(state, row, item) {
    if (state.config.course !== '100d') return;
    const fields = [...row.querySelectorAll('input[data-blank]')];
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
    for(const field of row.querySelectorAll('input,textarea')){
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
        row.querySelectorAll('input,textarea').forEach((input, index) => {
          if (['checkbox', 'radio'].includes(input.type)) input.checked = answer.includes(input.value);
          else input.value = Array.isArray(answer) ? answer[index] || '' : answer;
        });
      }
      updateProgress(state, row, false);
    }
    status(state, '已恢复草稿 · ' + new Date(draft.savedAt).toLocaleString('zh-CN'));
  }

  async function syncDraft(state) {
    clearTimeout(state.draftTimer);
    if (state.saving) await state.saving;
    if (!state.attempt || !state.dirty || !state.dialog.open) return;
    const snapshot = draftSnapshot(state);
    state.dirty = false;
    state.saving = (async () => {
      try {
        const data = await state.config.request('quiz/draft', snapshot);
        if (!Number.isInteger(data?.revision)) throw new Error('草稿同步未完成。');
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
    void syncDraft(state).catch(error => status(state, error.message || '草稿未同步，请检查网络后重试。', true));
  }

  function updateProgress(state, control, changed = true) {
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
    const complete = blankGroups.has(row) ? blankStatus(row) :
      pen ? pad && !pad.isEmpty() : filled(state.config.readAnswer(row, item));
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

  function renderAttempt(state) {
    const { attempt, config } = state;
    if (attempt.draft?.inputMode) config.inputMode = attempt.draft.inputMode;
    const usePen = config.inputMode === 'pen';
    const sendInk = usePen && config.submitInk;
    const guide = sendInk ? config.penGuide || '逐题手写作答，提交整份答卷后查看对错。' :
      '按题目顺序作答，提交整份答卷后查看对错。';
    destroyPads(state);
    targetBody(state).innerHTML = `<p class="art-quiz-meta">${guide}</p>
      <fieldset class="art-quiz-fieldset" data-quiz-fields>
        <ol class="art-quiz-list">${attempt.items.map((item, index) => `
          <li class="art-quiz-item" data-quiz-question="${index}"><h3>${config.course === '100d' ? '第' + (index + 1) + '题' :
            '第 ' + esc(item.sequence ?? index + 1) + ' ' + config.unit}
            ${config.course === '100d' && item.sequence != null && item.sequence !== index + 1 ? '<small>原卡 ' + esc(item.sequence) + '</small>' : ''}
            <small>${esc(item.chapter || item.module || '')}</small></h3>
          ${config.renderQuestion(item, index, true, false)}${config.submitInk ? channelPicker(item,item.sequence ?? index + 1,config.unit) :
            usePen ? padMarkup(item, item.sequence ?? index + 1, config.unit) : ''}</li>`).join('')}</ol>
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

  function collectAnswers(state) {
    const { attempt, config } = state;
    const answers = Object.create(null);
    const handwritingImages = Object.create(null);
    let unanswered = 0;
    for (const element of state.dialog.querySelectorAll('[data-quiz-question]')) {
      const item = attempt.items[Number(element.dataset.quizQuestion)];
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
      unanswered, body: { attemptId: attempt.attemptId, answers, ...(Object.keys(handwritingImages).length ? { handwritingImages } : {}) }
    };
  }

  async function submit(state, control) {
    if (!state.attempt) return;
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
      (collected.unanswered ? '还有 ' + collected.unanswered + ' ' + unit + '未完成，未作答部分计错。' : '已全部作答。') +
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
        status(state, error.message || '提交失败，作答已保留。', true);
        if (error.status === 409) {
          const exit = state.dialog.querySelector('[data-quiz-exit]');
          exit.insertAdjacentHTML('beforebegin', button('返回任务核对记录', 'return'));
        }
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
      if (state.dialog.open) returnToTask(state);
    } catch (error) {
      if (state.dialog.open) status(state, error.message || '退出失败，请重试。', true);
    } finally {
      state.busy = false;
      if (state.dialog.open) exitButton(state);
    }
  }

  function showResult(state, result) {
    if (!result || !Array.isArray(result.items)) throw new Error('答卷结果暂不可用，请重试。');
    clearRememberedMode(state, state.attempt);
    state.attempt = null;
    state.result = result;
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
    renderResult(state);
    exitButton(state);
    state.dialog.querySelector('[data-quiz-action="filter-' + state.filter + '"]')?.focus();
  }

  function answerValue(value, science) {
    // Only typeset unambiguous keyboard expressions. Keep prose and missing carets intact.
    const text = String(value);
    if (science && (/^(?:\d+|[a-z])\s*\^\s*(?:[a-z0-9]|\{[a-z0-9]+\})(?:\s*[+-]\s*\d+)?$/iu.test(text) ||
        /^[a-z]\s*[⊆⊊⊂∈∉≠]\s*[a-z]$/iu.test(text))) {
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
      <div class="art-quiz-answer-row" ${part.correct === false ? 'data-wrong-answer' : part.correct === true ? 'data-correct-answer' : ''}>
      <dt>${parts.length > 1 ? `第 ${index + 1} 空` : '作答'}</dt>
      <dd ${science && !handwritingImage && [part.submitted, part.expected].every(v => v && v.length <= 20) ? 'data-short-pair' : ''}>
        <div><strong>你的作答</strong>
        ${handwritingImage && !sheet && index === 0 ? `<img src="${esc(handwritingImage)}" alt="你的手写作答">` : ''}
        <span class="art-quiz-answer-value">${answerValue(part.submitted || (item.carriedForward && part.correct === null ? '沿用纸笔判定' : '未作答'), science)}</span></div>
        <div><strong>标准答案</strong><span class="art-quiz-answer-value">${answerValue(part.expected || '见下方原文与解析', science)}</span></div>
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

  function renderResult(state) {
    const { result, config, filter } = state;
    const ink = state.submittedInk?.attemptId === result.attemptId ? state.submittedInk.images : null;
    const counts = { wrong: Number(result.wrong), all: Number(result.total), correct: Number(result.correct) };
    const pending = result.items.filter(item => item.graded === false);
    const canSelfScore = pending.length > 0 && result.canSelfScore !== false && typeof config.selfScore === 'function';
    const entries = result.items.filter(item => filter === 'all' || (filter === 'correct' ? item.correct : item.correct === false && item.graded !== false));
    const accuracy = Number.isFinite(result.accuracy) ? result.accuracy : counts.all ? 100 * counts.correct / counts.all : 0;
    const rate = accuracy.toFixed(1).replace(/\.0$/, '');
    const blank = result.blankStats;
    const blankSummary = blank ? `<p class="art-quiz-meta">填空 ${esc(blank.correct)} 对 · ${esc(blank.wrong)} 错${blank.unknown ?
      ` · ${esc(blank.unknown)} 空沿用纸笔判定` : ''}</p>` : '';
    const light = pending.length ? 'pending' : Object.hasOwn(lights, result.light) ? result.light : 'pending';
    const daily = ['100d', '120d'].includes(config.course);
    const waiting = result.short || result.queueOnly || daily && (result.canRetest === false || config.reviewHeld);
    const reviewNote = daily && !pending.length && result.nextReviewAt && !config.reviewHeld ?
      `<p class="art-quiz-meta">${waiting ? esc(result.nextReviewAt) + ' 开放正式复测' : '正式复测已开放'}，复测成绩更新灯色。当堂订正不计分。</p>` : '';
    targetBody(state).innerHTML = `<section class="art-quiz-summary" aria-label="本科过关结果">
      ${result.queueOnly ? '<strong>错题复测</strong>' : `<span class="art-quiz-light is-${light}">${lights[light]}</span>`}
      <p>${pending.length ? canSelfScore ? `${esc(pending.length)} ${config.unit}待核对` : '已交卷，待教师确认主观题，自评不计正确' : `正确率 ${esc(rate)}%`}
      · ${esc(counts.correct)} 正确 · ${esc(counts.wrong)} 错误 · 共 ${esc(counts.all)} ${config.unit}
      ${result.attemptCount ? ` · 第 ${esc(result.attemptCount)} 次尝试` : ''}</p>${blankSummary}
      ${daily && (counts.wrong || blank?.wrong) ? `<p class="art-quiz-meta">${config.course === '100d'
        ? '含错空的卡片会按科目加入错题复盘，即使该卡已达标。' : '已判错的题目会按科目加入错题复盘。'}</p>` : ''}
      ${result.queueOnly ? '<p class="art-quiz-meta">本次仅复测待消项，整科过关成绩保持不变。</p>' :
        result.short ? '<p class="art-quiz-meta">分段短练 · 按本次填写的空数核对。不替代整科闭卷，不会提前改变正式灯色。</p>' : reviewNote}</section><div class="art-quiz-actions art-quiz-filters" aria-label="筛选逐题结果">
      ${Object.keys(actions).map(key => button(`${actions[key]}（${counts[key]}）`, 'filter-' + key, { pressed: filter === key })).join('')}</div>
      ${entries.length ? `<ol class="art-quiz-list">${entries.map((item, index) => `
        <li class="art-quiz-item"><h3>第 ${esc(item.sequence ?? index + 1)} ${config.unit}
          <span class="art-quiz-result-flag ${item.graded === false ? '' : item.correct ? 'is-correct' : 'is-wrong'}">${item.graded === false ? '待核对' : !item.correct ? '错误' :
            config.course === '100d' && item.parts?.some(part => part.correct === false) ? '达标 · 有错空' : '正确'}</span>
          <small>${esc(item.chapter || item.module || '')} · ${esc(item.gradeSource || (result.reviewSource === 'student' ? '学生自评' : item.graded === false ? '待核对' : '自动核验'))}</small></h3>
          ${config.renderQuestion(item, index, false)}${answerMarkup(item, item.reviewInk || ink?.[item.id], scienceSubject.test(config.subjectKey))}${config.renderReference(item, result)}
          ${canSelfScore && item.graded === false ? selfControls(state, item) : ''}</li>`).join('')}</ol>` : '<p class="art-quiz-empty">' + (filter === 'wrong' ? '暂无错题。可切换到「全部明细」查看每题反馈。' : '此筛选下没有题目，试试「全部明细」。') + '</p>'}
      <footer class="art-quiz-actions art-quiz-footer">
        ${canSelfScore ? button('提交自评，待复核', 'self-score', { primary: true }) : pending.length ? '' :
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
    if (state.attempt || !result || result.items.some(item => item.graded === false)) return;
    const questions = result.items.filter(item => item.correct === false);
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

  async function onClick(state, event) {
    const control = event.target.closest('button');
    if (!control || state.busy || state.confirming) return;
    const action = control.dataset.quizAction;
    const row = control.closest('[data-quiz-question]');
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
    else if (action === 'return') returnToTask(state);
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

;
/* frontend/components/art-100d.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const escape = value => api().escapeHtml(value);
  const path = '/api/v1/art-100d';
  const cache = () => window.MingshiV2Components.StudentTaskCache;
  const review = () => window.MingshiV2Components.ArtReview;
  const views = new WeakMap();
  const lightLabels = { pending: '灰灯 · 未过关评估', green: '绿灯 · 已过关', yellow: '黄灯 · 待巩固', red: '红灯 · 需重默' };
  const modes = { type: '在线填空', pen: '平板手写', paper: '查看纸卷' };

  const request = (route, body) => api().requestJson(path + route, {
    ...(body ? { method: 'POST', body, timeoutMs: route === '/submit' ? 180000 : 60000 } : {}), upgradeOnLocked: false
  });
  const button = (label, attributes, primary = false) =>
    `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" ${attributes}>${label}</button>`;
  const icon = (name, size = 22) => window.MrxuIcons?.icon(name, size) || '';

  function eligible(state, session) {
    return session?.role === 'student' && Boolean(session.studentId) && !session.trial && !state?.scenePreview && (
      ['art', 'art_culture'].includes(session.gradeBand) || session.stage === 'art_culture' ||
      [session.user_scene, session.learnerCategory, state?.sceneCategory].includes('art_full') ||
      session.subscriptions?.some(subscription => subscription.allowedBand === 'art')
    );
  }

  function labelDay(slot) {
    if (slot?.dayIndex) return `第 ${slot.week} 周 · 课程日 Day ${slot.dayIndex}${slot.dayIndex > 100 ? ' · 高频复盘' : ''}`;
    if (slot?.finished) return '一轮知识卡排期已结束';
    if (slot?.rest) return `第 ${slot.week} 周 · 周一休息／自主复盘`;
    return '每周六天过关，周一休息／自主复盘';
  }

  function renderMath(target, attempts = 12) {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(target, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false, strict: false
      });
    } else if (attempts && target.isConnected) {
      setTimeout(() => { if (target.isConnected) renderMath(target, attempts - 1); }, 200);
    }
  }

  function mount(host, state, session, options = {}) {
    if (!host) return false;
    const previous = views.get(host);
    const allowed = eligible(state, session);
    if (allowed && previous?.owner === session.studentId) return true;
    previous?.dialog?.close();
    views.delete(host);
    host.replaceChildren();
    host.hidden = !allowed || options.compact;
    if (!allowed) return false;

    const view = { owner: session.studentId, host, calendar: null, error: '', loading: false, dialog: null, ...options };
    views.set(host, view);
    host.onclick = event => {
      const opener = event.target.closest('[data-art100d-open]');
      const action = opener?.dataset.art100dOpen;
      if (action === 'retry') void loadCalendar(view);
      else if (action && view.calendar) openDialog(view, action, opener);
    };
    void loadCalendar(view).then(() => resumeQuiz(view)).finally(() => view.onResumeChecked?.());
    if (!view.compact && new URLSearchParams(window.location.search).get('task') === 'art-100d') {
      requestAnimationFrame(() => { if (views.get(host) === view) host.scrollIntoView({ block: 'start' }); });
    }
    return true;
  }

  function renderCard(view) {
    if (views.get(view.host) !== view) return;
    if (view.compact) return view.onCalendar?.(view.calendar, view.error, view.errorStatus);
    const wasFocused = view.host.contains(document.activeElement) ? document.activeElement.dataset.art100dOpen : '';
    const calendar = view.calendar;
    const current = calendar?.current;
    const sealed = calendar?.calendar.filter(slot => slot.sealed).length || 0;
    const days = calendar?.calendar.filter(slot => slot.dayIndex).length || 120;
    const restDay = current?.dayIndex ? ` · 本周休息日 ${current.restDate || '周一'}` : '';
    const text = view.error || (view.loading ? '正在读取统一排期…' :
      `${labelDay(current)}${restDay} · 已点亮 ${sealed}/${days} 天`);
    const activeActions = current?.dayIndex && !current.rest
      ? `${button('今日背诵（老师版）', 'data-art100d-open="recite"')}${button('开始闭卷过关（学生版）', 'data-art100d-open="test"', true)}` : '';
    view.host.innerHTML = `<section class="art100d-card" aria-labelledby="art100d-title">
      <div><h2 id="art100d-title">① 知识背诵过关</h2><p role="status">${escape(text)}</p></div>
      <div class="art100d-actions">${view.error ? button('重试', 'data-art100d-open="retry"') : calendar ?
        `${activeActions}${button('过关日历', 'data-art100d-open="calendar"')}` : ''}</div>
    </section>`;
    if (wasFocused) view.host.querySelector(`[data-art100d-open="${wasFocused}"]`)?.focus({ preventScroll: true });
  }

  function loadCalendar(view) {
    if (view.loading) return view.loading;
    view.error = '';
    view.errorStatus = 0;
    view.loading = fetchCalendar(view);
    return view.loading;
  }

  async function fetchCalendar(view) {
    view.loading = true;
    if (!view.calendar) renderCard(view);
    try {
      view.calendar = await request('/enroll', {});
    } catch (error) {
      view.errorStatus = error.status;
      view.error = error.message || '排期暂时无法读取。';
    } finally {
      view.loading = false;
      renderCard(view);
    }
  }

  function openDialog(view, action, opener) {
    if (view.dialog?.open) return;
    // A native close event is queued. Never leave its title alongside the next card.
    view.dialog?.remove();
    const dialog = document.createElement('dialog');
    const ui = { view, dialog, pane: 'calendar', stage: action === 'recite' ? 'recite' : 'test',
      allowRecite: action === 'recite', mode: 'type', group: '', aids: 'highlight',
      selection: 0, data: null, drafts: new Map(), requestId: 0, study: null };
    const focusAction = opener?.dataset.art100dOpen;
    dialog.className = 'art100d-dialog art100d-knowledge-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'art100d-dialog-title');
    dialog.innerHTML = `<header class="art100d-dialog-header"><div><h2 id="art100d-dialog-title">知识背诵过关</h2>
      <p class="art100d-meta" data-art100d-caption></p><p class="art100d-dialog-status" data-art100d-status role="status"></p></div>${button('关闭', 'data-art100d-close')}</header>
      <div class="art100d-dialog-body" data-art100d-body></div>`;
    const finishClose = () => {
      if (ui.closed) return;
      ui.closed = true;
      dialog.remove();
      if (view.dialog !== dialog) return;
      view.dialog = null;
      if (opener?.isConnected) opener.focus();
      else if (focusAction && views.get(view.host) === view) view.host.querySelector(`[data-art100d-open="${focusAction}"]`)?.focus();
    };
    ui.close = () => {
      if (dialog.open) dialog.close();
      finishClose();
    };
    dialog.onclose = finishClose;
    dialog.oncancel = event => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      ui.close();
    };
    dialog.onclick = event => handleClick(ui, event);
    if (view.compact && action === 'recite') addStudySwipe(ui);
    document.body.append(dialog);
    view.dialog = dialog;
    dialog.showModal();
    if (action === 'calendar') renderDialog(ui);
    else if (action === 'review') void loadPanel(ui, 'review');
    else void loadPanel(ui, 'day', action, view.calendar.current.dayIndex);
  }

  function status(ui, message = '', error = false) {
    const target = ui.dialog.querySelector('[data-art100d-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', error);
  }

  async function loadPanel(ui, pane, stage = 'test', selection = ui.selection, keepGroup = false) {
    const previousGroup = keepGroup ? activeGroup(ui) : null;
    ui.study = null;
    ui.pane = pane;
    ui.stage = stage;
    ui.selection = selection;
    ui.group = '';
    const id = ++ui.requestId;
    const route = pane === 'day' ? `/day?day=${selection}&stage=${stage}` : '/review?queue=1&stage=recite';
    const shared = ui.view.compact && pane === 'day' && stage !== 'recite' ? cache() : null;
    ui.data = shared?.peek(path + route) || null;
    ui.pending = !ui.data;
    if (ui.pending) renderDialog(ui);
    try {
      const data = ui.data || await (shared ? shared.read(path + route) : request(route));
      if (!ui.dialog.open || id !== ui.requestId) return;
      ui.data = data;
      if (stage === 'recite' && ui.view.compact) ui.study = makeStudy(data.subjects);
      ui.pending = false;
      if (previousGroup) {
        const match = activeGroups(ui)?.findIndex(entry => (entry.subjectKey || entry.key) === (previousGroup.subjectKey || previousGroup.key) &&
          entry.dayIndex === previousGroup.dayIndex);
        if (match >= 0) ui.group = String(match);
      }
      status(ui);
      renderDialog(ui, true);
    } catch (error) {
      if (ui.dialog.open && id === ui.requestId) {
        ui.pending = false;
        renderDialog(ui);
        status(ui, error.message || '读取失败，请重试。', true);
      }
    }
  }

  function coverage(subjects = []) {
    const labels = subjects.map(item => item.label).filter(Boolean).join('、');
    return `<p class="art100d-meta">${labels ? '背诵范围为' + escape(labels) + '。' : '暂无可用的背诵科目。'}物理、化学、生物暂未提供背诵卡，不计入背诵通关。</p>`;
  }

  function calendarMarkup(calendar) {
    const weeks = new Map();
    for (const slot of calendar.calendar) {
      if (!weeks.has(slot.week)) weeks.set(slot.week, []);
      weeks.get(slot.week).push(slot);
    }
    const restNote = calendar.current?.rest ? ' 今天可在错题复盘中补消本周的红、黄灯。' : '';
    return `${coverage(calendar.subjects)}<p class="art100d-meta">前 100 个学习日学新卡，Day 101–120 复盘高频考点。周一休息与错题复盘。${restNote}</p>
      <div class="art100d-calendar">${[...weeks].map(([week, slots]) => `<section class="art100d-week"><h3>第 ${week} 周</h3>${slots.map(slot => {
        const isToday = slot.date === calendar.today;
        const date = escape(slot.date.slice(5));
        const current = isToday ? 'aria-current="date"' : '';
        if (slot.rest && !isToday) return `<span class="art100d-rest-label">周一休息<small>${date}</small></span>`;
        if (slot.rest) return `<button type="button" data-open-review ${current}>周一复盘<small>${date}</small></button>`;
        return `<button type="button" data-calendar-day="${slot.dayIndex}" data-sealed="${Boolean(slot.sealed)}" ${current} ${calendar.current?.rest ? 'disabled' : ''}
          aria-label="${escape(`${slot.date}，Day ${slot.dayIndex}${slot.sealed ? '，已点亮通关印章' : ''}`)}">Day ${slot.dayIndex}<small>${date}${slot.sealed ? ' ✓' : ''}</small></button>`;
      }).join('')}</section>`).join('')}</div>`;
  }

  function badge(progress = {}) {
    const light = Object.hasOwn(lightLabels, progress.light) ? progress.light : 'pending';
    const score = light === 'pending' || !progress.total ? '' : ` ${progress.correct}/${progress.total} 正确`;
    return `<span class="art100d-badge is-${light}">${lightLabels[light]}${escape(score)}</span>`;
  }

  function safeImage(value) {
    try {
      const url = new URL(value, window.location.origin);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function contentMarkup(item, format, draft = {}, printImages) {
    let blanks = 0;
    const rawContent = String(item.content || '');
    const fullLineBlanks = new Set();
    if (format === 'test' && printImages) {
      let offset = 0;
      for (const line of rawContent.split(/\r?\n/)) {
        if (/^(?:\*\*)?\{\{blank\}\}(?:\*\*)?$/.test(line.trim())) fullLineBlanks.add(offset);
        offset += (line.match(/\{\{blank\}\}/g) || []).length;
      }
    }
    const referenced = new Set();
    const image = index => {
      referenced.add(index);
      const url = safeImage(item.images?.[index]);
      const source = printImages?.get(url) || (format !== 'recite' && cache()?.image(item.images?.[index])) || url;
      return source ? `<img src="${escape(source)}" alt="原题插图 ${index + 1}" data-course-image="${escape(url)}">` : '';
    };
    const blank = () => {
      const index = blanks++;
      const label = `第 ${item.sequence} 卡第 ${index + 1} 空`;
      return format === 'typing'
        ? `<input type="text" class="v2-input art100d-blank-input" data-blank="${index}" aria-label="${escape(label)}"
            value="${escape(draft.answers?.[index])}" maxlength="4096" autocomplete="off" spellcheck="false">`
        : `<span class="art100d-blank${fullLineBlanks.has(index) ? ' art100d-blank-line' : ''}" aria-label="${escape(label)}">${
          format === 'quiz-pen' ? `<small class="art100d-quiz-blank-number">${index + 1}</small>` : '&nbsp;'
        }</span>`;
    };
    const highlight = new Set((item.highlights || []).filter(word => typeof word === 'string' && word && !word.includes('$')));
    const markPlain = segment => {
      if (!highlight.size) return escape(segment);
      const pattern = [...highlight].sort((a, b) => b.length - a.length).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      return segment.split(new RegExp(`(${pattern})`, 'gu')).map(part => highlight.has(part) ? `<mark>${escape(part)}</mark>` : escape(part)).join('');
    };
    const renderSource = (text, inMark = false) => text
      .split(/(\$\$[^]*?\$\$|\$[^$\n]+\$|\{\{blank\}\}|\{\{image:\d+\}\}|\*\*[^*\n]+\*\*)/g)
      .map((part, index) => {
        if (index % 2 === 0) return inMark ? escape(part) : markPlain(part);
        if (part === '{{blank}}') return blank();
        if (part.startsWith('{{image:')) return image(Number(part.slice(8, -2)) - 1);
        if (part.startsWith('**')) return `<mark>${renderSource(part.slice(2, -2), true)}</mark>`;
        return escape(part);
      }).join('');
    let content = renderSource(rawContent);
    while (blanks < (item.blankCount || 0) && ['typing', 'test'].includes(format)) content += ` ${blank()}`;
    const remaining = (item.images || []).map((_, index) => referenced.has(index) ? '' : image(index)).join('');
    return content + remaining;
  }

  function activeGroups(ui) {
    return ui.pane === 'review' ? review().reviewGroups(ui) : ui.data?.subjects;
  }

  function activeGroup(ui) {
    const groups = activeGroups(ui);
    return groups?.find((group, index) => String(index) === ui.group) || groups?.[0];
  }

  function draftFor(ui, item) {
    const key = `${ui.pane}/${item.id}`;
    if (!ui.drafts.has(key)) ui.drafts.set(key, { revealed: false });
    return ui.drafts.get(key);
  }

  function sourceLabel(item) {
    return [item.volume, item.chapter].filter(Boolean).join(' · ');
  }

  function itemMarkup(ui, item) {
    const draft = draftFor(ui, item);
    const recite = ui.pane === 'day' && ui.stage === 'recite';
    const content = contentMarkup(item, recite ? 'recite' : 'test');
    const covered = recite && ui.aids === 'mask' && !draft.revealed;
    const aids = covered ? (content.includes('<mark>') ? 'is-masked' : 'is-masked-all') : recite && ui.aids === 'highlight' ? 'is-highlighted' : '';
    return `<li class="art100d-item art100d-knowledge-card" data-item="${escape(item.id)}">
      <div class="art100d-item-index"><span>第 ${escape(item.sequence)} 卡</span><small>${escape(sourceLabel(item))}</small></div>
      <div class="art100d-content art100d-knowledge-content ${aids}" ${covered ? 'aria-hidden="true"' : ''}>${content}</div>
      ${recite && ui.aids === 'mask' ? button(draft.revealed ? '重新遮住' : '显示答案', 'data-reveal') : ''}
      ${recite && ui.data.canGrade ? review().markButton(ui, activeGroup(ui), item) : ''}</li>`;
  }

  function reviewCards(group, paper) {
    return `<ol class="art100d-item-list">${group.items.map(item => {
      const front = item.frontContent
        ? contentMarkup({ ...item, content: item.frontContent, images: item.frontImages, highlights: [] }, 'test')
        : escape(sourceLabel(item));
      return `<li class="art100d-item art100d-knowledge-card" data-item="${escape(item.id)}">
        <div class="art100d-item-index">第 ${escape(item.sequence)} 卡</div>
        <div class="art100d-content">${front}</div>
        ${paper ? '' : `<details><summary>核对原文与要点</summary>
          <div class="art100d-content is-highlighted">${contentMarkup(item, 'recite')}</div></details>`}</li>`;
    }).join('')}</ol>`;
  }

  // The all-subject queue and each subject share card state but keep separate cursors.
  function makeStudy(subjects) {
    const bySubject = subjects.filter(group => group.items.length).map(group => {
      const saved = new Set(group.learnedIds);
      const cards = group.items.map((item, index) => ({ group, item, index, learned: saved.has(item.id) }));
      return { key: group.key, label: group.label, cards };
    });
    const all = { key: 'all', label: '全部', cards: bySubject.flatMap(subject => subject.cards) };
    all.position = firstUnlearned(all);
    return { all, queues: [all, ...bySubject], active: all, back: false, navigation: 0 };
  }

  const firstUnlearned = queue => Math.max(0, queue.cards.findIndex(card => !card.learned));
  const learnedCount = queue => queue.cards.filter(card => card.learned).length;
  const currentCard = ui => ui.study?.active.cards[ui.study.active.position];

  function studyProgress(ui) {
    const { all, active, queues } = ui.study;
    const total = all.cards.length;
    const done = learnedCount(all);
    const { group, index } = currentCard(ui);
    const count = group.items.length;
    const learned = learnedCount(queues.find(queue => queue.key === group.key));
    const tabs = queues.map(queue => {
      const n = queue.cards.length;
      const marked = learnedCount(queue);
      return `<button type="button" data-study-subject="${escape(queue.key)}" aria-pressed="${active === queue}"
        aria-label="${escape(queue.label)} ${n} 张，已学 ${marked} 张">
        <b>${escape(queue.label)} ${n}</b><small>${marked === n ? icon('check', 14) + '已学完' : '已学 ' + marked}</small></button>`;
    }).join('');
    return `<div class="art100d-study-total"><span>今日已学 <strong>${done} / ${total}</strong> 张</span><span>还剩 ${total - done} 张</span></div>
      <progress aria-label="今日卡片学习进度" value="${done}" max="${total}"></progress>
      <div class="art100d-study-subjects" role="group" aria-label="今日科目">${tabs}</div>
      <div class="art100d-study-meta" role="status">
        <span><strong>${escape(group.label)}　${index + 1} / ${count}</strong>　该科已学 ${learned} 张</span>
        <span>${active === all ? `全部 · 第 ${active.position + 1} / ${total} 张` :
          learned === count ? '该科已学完' : `该科还剩 ${count - learned} 张`}</span>
      </div>`;
  }

  function studyAction(ui) {
    const { all, active, queues } = ui.study;
    const remaining = active.cards.length - learnedCount(active);
    if (!remaining) {
      const next = queues.find(queue => queue !== all && queue.cards.some(card => !card.learned));
      if (next) return button('继续学' + escape(next.label) + icon('chevron-right', 16), `data-study-next="${escape(next.key)}"`, true);
      return ui.data.canGrade ? button('我已学完，开始闭卷过关', 'data-study-test', true) : button('全部已学完', 'disabled');
    }
    const card = currentCard(ui);
    if (card.learned) return button('已学 · 继续未学卡', 'data-study-continue', true);
    if (card.saving) return button('正在保存…', 'disabled data-study-mark', true);
    return button(remaining === 1 ? '标记已学' : '已学，下一张', 'data-study-mark', true);
  }

  function loadOptions(ui,group) {
    const load=group?.workload;
    if (!load || ui.selection>100 || ui.pane!=='day') return '';
    const levels=load.levels.map((level,i)=>{
      const batch=Math.min(load.teacherLimit||3,3);
      const count=Math.ceil(level.count/batch);
      const buttons=Array.from({length:count},(_,index)=>button(
        count===1 ? '练习本组' : '第 '+(index+1)+' 组',`data-short="${i}" data-part="${index}"`)).join('');
      return level.count?`<details><summary>${escape(level.title)} · ${level.count} 段，${level.blanks} 空，约 ${level.minutes} 分钟</summary>
        <div class="art100d-actions">${buttons}</div></details>`:'';
    }).join('');
    const overview=window.ArtWorkload?.describe(ui.data.subjects.map(s=>s.key),ui.selection) || '';
    const queue=load.queue;
    const priority=queue ? `<div class="art100d-meta">
      ${queue.selected.map(item=>`<div>${escape(item.reason)} · 第 ${escape(item.dayIndex)} 天 · ${escape(item.title)} 第 ${escape(item.segment)} 段</div>`).join('')}
      ${queue.classicCount?`<div>古诗文已占用 ${escape(queue.classicCount)} 个必练名额</div>`:''}
      ${queue.carriedDone?'<div>今日已补练一段，计入本科限量。</div>':''}
      ${queue.unmatchedCount?'<div>部分已讲考点暂无对应卡，保留现有学习范围。</div>':''}
      ${queue.carry?button('补练第 '+escape(queue.carry.dayIndex)+' 天的一段',`data-short="carry" data-carry-day="${escape(queue.carry.dayIndex)}" data-part="${escape(queue.carry.page)}"`):''}
      </div>`:'';
    const assigned=queue?queue.currentCount:load.required.count;
    if (ui.study) {
      const short = load.short.count === 3 ? '3 卡短练' : '短练 ' + load.short.count + ' 段';
      return `<section class="art100d-study-practice" aria-label="背诵任务分级">
        <div><strong>${escape(group.label)}练习</strong>
          <small>${load.cards} 张原卡 · ${load.blanks} 空 · ${load.teacherLimit ? '老师已减量，' : ''}必练 ${load.required.count} 段，约 ${load.required.minutes} 分钟</small>
        </div>
        ${priority}<div class="art100d-actions">${load.short.count?button(short, 'data-short="starter"'):''}
          ${button('分组练习' + icon('chevron-down', 16), 'data-study-groups aria-expanded="false" aria-controls="art100d-study-groups"')}
          ${load.teacherLimit && assigned ? button('完成老师指定的 ' + assigned + ' 段', 'data-short="assigned"') : ''}</div>
        <div id="art100d-study-groups" hidden>
          <p>必练 ${load.required.count} 段，共 ${load.required.blanks} 空。每段最多 8 空，每组最多 3 段。</p>
          ${levels}<p>${escape(overview)}</p>
        </div>
      </section>`;
    }
    return `<section class="art-short-options" aria-label="背诵任务分级">
      <p>${escape(group.label)} · ${load.cards} 张原卡，${load.blanks} 空。${load.teacherLimit?'老师已减量，':''}必练 ${load.required.count} 段、${load.required.blanks} 空，约 ${load.required.minutes} 分钟。</p>
      ${priority}<div class="art100d-actions">${load.short.count?button(load.short.count===3?'3 卡短练':'短练 '+load.short.count+' 段','data-short="starter"',true):''}
        ${load.teacherLimit && assigned?button('完成老师指定的 '+assigned+' 段','data-short="assigned"'):''}</div>
      <details><summary>按层次分组练习 · 每段最多 8 空</summary>${levels}<p>${escape(overview)}</p></details></section>`;
  }

  const studyLandscape = `<svg class="art100d-study-landscape" aria-hidden="true" viewBox="0 0 720 142" preserveAspectRatio="none">
    <circle cx="624" cy="76" r="24" fill="#d9ab65" opacity=".5"/>
    <path d="M0 94Q66 61 94 65T154 84L198 91 Q234 89 290 107L385 99Q446 85 478 80L506 71 533 76 550 86Q572 103 611 73L639 56 673 50 710 32 720 38V142H0Z" fill="#acbfae" fill-opacity=".3"/>
    <path d="M0 56 26 71 47 74 85 92 112 93 149 107 199 116 231 118 390 128 470 118 491 108 530 95 578 99 608 90 635 85 666 65 720 53V142H0Z" fill="#89aaa1" fill-opacity=".27"/>
    <path d="M0 92 45 96 72 105 103 111 118 118 151 123 217 134 280 142H0ZM720 80 683 86 650 104 605 111 567 120 494 129 426 142H720Z" fill="#508275" fill-opacity=".25"/>
    <path transform="translate(65 10)" d="M510 52q5-2 10 3 2-6 8-7m-43 14q4-1 7 2 1-3 5-5m40-24q5-1 8 3 1-4 6-6" fill="none" stroke="#5b7b72" stroke-width="1.35"/>
    </svg>`;

  function studyMarkup(ui) {
    const card = currentCard(ui);
    if (!card) return '<p role="status">当天暂无可学习的卡片。</p>';
    const { group, item, index, learned } = card;
    const { active, back } = ui.study;
    const tags = [...new Set([item.chapter, item.volume].filter(Boolean))];
    const front = item.frontContent ? { ...item, content: item.frontContent, images: item.frontImages, highlights: [] } : null;
    const content = back ? contentMarkup(item, 'recite') : front ? contentMarkup(front, 'test') : escape(item.chapter || group.label);
    const verse = group.key === 'cn' && ((back ? item.content : item.frontContent) || '').length < 90 &&
      !(back ? item.images : item.frontImages)?.length;
    return `<section class="art100d-study" aria-label="逐张学习">
      <div data-study-progress>${studyProgress(ui)}</div>
      <article class="art100d-study-face" data-card-face aria-label="${escape(group.label)}第 ${index + 1} 张">
        ${verse ? studyLandscape : ''}
        <div class="art100d-study-side">
          <h3 tabindex="-1">${back ? '背面 · 完整要点' : '正面 · 语境提示'}</h3>
          <span data-study-badge>${learned ? '已学' : ''}</span>
          ${ui.data.canGrade ? review().markButton(ui, group, item) : ''}
        </div>
        <div class="art100d-study-copy">
          ${tags.length && (front || back) ? `<div class="art120d-knowledge-tags" aria-label="关联知识">${tags.map(tag => `<span class="art120d-knowledge-tag">${escape(tag)}</span>`).join('')}</div>` : ''}
          <div class="art100d-content ${back ? 'is-highlighted' : ''}">${content}</div>
        </div>
      </article>
      <div class="art100d-study-controls">
        <div class="art100d-study-nav" aria-label="卡片翻阅">
          ${button(icon('chevron-left', 16) + '上一张', `data-study-move="-1" ${active.position ? '' : 'disabled'}`)}
          ${button(back ? '翻回正面' : '翻到背面', 'data-study-flip')}
          ${button('下一张' + icon('chevron-right', 16), `data-study-move="1" ${active.position === active.cards.length - 1 ? 'disabled' : ''}`)}
        </div>
        <div class="art100d-study-footer">${studyAction(ui)}</div>
      </div>
      ${loadOptions(ui, group)}
      <small class="art100d-study-hint">切科保留位置，翻页与短练不计入已学。</small>
    </section>`;
  }

  function showStudyCard(ui, focus) {
    ui.study.navigation++;
    status(ui);
    renderDialog(ui);
    const target = ui.dialog.querySelector(focus) || ui.dialog.querySelector('[data-card-face] h3');
    target?.focus({ preventScroll: true });
    const face = ui.dialog.querySelector('[data-card-face]');
    // Keep the start of a long card visible, including after paging from its bottom.
    const header = ui.dialog.querySelector('.art100d-dialog-header');
    if (face && face.getBoundingClientRect().top < header.getBoundingClientRect().bottom) ui.dialog.scrollTop = 0;
  }

  function chooseStudySubject(ui, key, restart) {
    const queue = ui.study.queues.find(subject => subject.key === key);
    if (!queue) return;
    if (restart || queue.position == null) queue.position = firstUnlearned(queue);
    ui.study.active = queue;
    ui.study.back = false;
    showStudyCard(ui, '[data-study-subject][aria-pressed="true"]');
  }

  function continueStudy(ui) {
    const queue = ui.study.active;
    const next = queue.cards.findIndex((card, i) => i > queue.position && !card.learned);
    if (next >= 0) queue.position = next;
    else if (queue.cards.some(card => !card.learned)) queue.position = firstUnlearned(queue);
    else return showStudyCard(ui, '.art100d-study-footer button:enabled');
    ui.study.back = false;
    showStudyCard(ui, '.art100d-study-footer button:enabled');
  }

  // Update counts without replacing a newly selected card, quiz opener or expanded practice group.
  function refreshStudyCounts(ui) {
    const pill = document.activeElement?.dataset.studySubject;
    const actionFocused = document.activeElement?.closest('.art100d-study-footer');
    ui.dialog.querySelector('[data-study-progress]').innerHTML = studyProgress(ui);
    ui.dialog.querySelector('[data-study-badge]').textContent = currentCard(ui).learned ? '已学' : '';
    const footer = ui.dialog.querySelector('.art100d-study-footer');
    footer.innerHTML = studyAction(ui);
    if (pill) [...ui.dialog.querySelectorAll('[data-study-subject]')].find(el => el.dataset.studySubject === pill)?.focus({ preventScroll: true });
    if (actionFocused) footer.querySelector('button:enabled')?.focus({ preventScroll: true });
  }

  async function saveStudyCard(ui, target) {
    const card = currentCard(ui);
    if (!card || card.learned || card.saving) return;
    const { study } = ui;
    const { navigation } = study;
    const { group, item } = card;
    card.saving = true;
    target.disabled = true;
    target.textContent = '正在保存…';
    let failure = '';
    try {
      const saved = await request('/study-mark', { dayIndex: ui.selection, subjectKey: group.key, itemId: item.id, learned: true });
      if (saved?.itemId !== item.id || saved.learned !== true) throw new Error('学习进度未确认，请重试。');
    } catch (error) {
      failure = error.message || '学习进度未保存，请重试。';
    }
    card.saving = false;
    if (!ui.dialog.open || study !== ui.study || views.get(ui.view.host) !== ui.view) return;
    if (!failure) card.learned = true;
    if (failure || navigation !== study.navigation) {
      refreshStudyCounts(ui);
      if (failure) {
        status(ui, `${group.label}第 ${card.index + 1} 张未保存。${failure}`, true);
        if (navigation === study.navigation) ui.dialog.querySelector('[data-study-mark]')?.focus({ preventScroll: true });
      }
      return;
    }
    continueStudy(ui);
  }

  function addStudySwipe(ui) {
    let touch;
    ui.dialog.addEventListener('keydown', event => {
      if (!ui.study || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.closest('input,textarea,select,details,[contenteditable]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        moveStudyCard(ui, event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    ui.dialog.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 && event.target.closest('[data-card-face]') && !event.target.closest('button, .katex-display') ? event.touches[0] : null;
    }, { passive: true });
    ui.dialog.addEventListener('touchend', event => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 1.4 * Math.abs(dy)) moveStudyCard(ui, dx < 0 ? 1 : -1);
    }, { passive: true });
    ui.dialog.addEventListener('touchcancel', () => { touch = null; });
  }

  function moveStudyCard(ui, offset) {
    if (!currentCard(ui)) return;
    const queue = ui.study.active;
    const next = queue.position + offset;
    if (next < 0 || next >= queue.cards.length) return;
    queue.position = next;
    ui.study.back = false;
    showStudyCard(ui, '[data-study-move="' + offset + '"]:enabled');
  }

  function renderDialog(ui, focus = false) {
    const calendar = ui.view.calendar;
    const slot = ui.pane === 'day' ? calendar.calendar.find(row => row.dayIndex === ui.selection) : calendar.current;
    const day = ui.pane === 'day';
    const recite = day && ui.stage === 'recite';
    const label = day ? `${labelDay(slot)}${slot?.date ? ` · ${slot.date}` : ''}${slot?.restDate ? ` · 本周休息日 ${slot.restDate}` : ' · 本周休息日 周一'}` : labelDay(slot);
    ui.dialog.querySelector('[data-art100d-caption]').textContent =
      ui.pane === 'review' ? '错卡即时收录 · 当堂订正不计分，复测答对后消灯' : label;
    const body = ui.dialog.querySelector('[data-art100d-body]');
    if (ui.view.compact) ui.dialog.querySelector('h2').textContent =
      ui.pane === 'calendar' ? '过关日历' : recite ? '先学卡片' : day ? '闭卷检测' : '错卡复盘';
    if (recite && ui.view.compact) {
      ui.dialog.querySelector('[data-art100d-caption]').textContent = `Day ${ui.selection}`;
      body.innerHTML = ui.data ? studyMarkup(ui) : ui.pending
        ? '<div class="student-task-skeleton" role="status" aria-label="读取知识卡"><span></span><span></span></div>'
        : button('重新读取', 'data-retry-panel');
      renderMath(body);
      if (focus) body.querySelector('[data-card-face] h3')?.focus({ preventScroll: true });
      return;
    }
    const tabs = `<div class="art100d-actions" aria-label="过关任务导航">${button('过关日历', `data-open-calendar aria-pressed="${ui.pane === 'calendar'}"`)}
      ${recite ? '' : button('错题复盘', `data-open-review aria-pressed="${ui.pane === 'review'}"`)}</div>`;
    if (ui.pane === 'calendar') {
      body.innerHTML = tabs + calendarMarkup(calendar);
      window.MingshiV2Components.ArtStudyCycle?.addCalendarJump(body, '100 天背诵');
    }
    else if (!ui.data) body.innerHTML = tabs + (ui.pending
      ? '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>'
      : button('重新读取', 'data-retry-panel'));
    else {
      const groups = activeGroups(ui) || [];
      const group = activeGroup(ui);
      const subjectButtons = groups.map((entry, index) => button(`${day ? '' : `Day ${escape(entry.dayIndex)} · `}${escape(entry.label)} ${day ? '' : `待消 ${entry.items.length} 卡 · `}${badge(entry.progress)}`,
        `data-group="${index}" aria-pressed="${entry === group}"`)).join('');
      const print = day ? `<div class="art100d-actions">${recite ? button('打印老师版 A4 批改单', 'data-print="recite"') :
        button('打印学生版 A4 小纸条', 'data-print="test"')}</div>` : '';
      const legend = day ? `<div class="art100d-legend" aria-label="四色消灯规则">
        <span class="art100d-badge">灰灯 未测</span><span class="art100d-badge is-green">绿灯 ≥90%</span>
        <span class="art100d-badge is-yellow">黄灯 ≥80% 且 &lt;90%</span><span class="art100d-badge is-red">红灯 &lt;80%</span></div>` : '';
      const controls = recite ? ['highlight', 'mask'].map((value, index) => button(index ? '遮罩自查' : '重点词高亮', `data-aids="${value}" aria-pressed="${ui.aids === value}"`)).join('') :
        Object.entries(modes).map(([value, name]) => button(name, `data-mode="${value}" aria-pressed="${ui.mode === value}"`)).join('');
      const paper = !recite && ui.mode === 'paper' && group;
      const waiting = group?.progress?.canRetest === false || (!day && group?.canGrade === false);
      const guide = recite ? '按完整知识卡背诵，可遮住答案自查。' : !day && group?.holdReason ? escape(group.holdReason) : paper ?
        '可核对并打印纸卷，成绩由授课老师录入。' :
        waiting ? (group.progress.nextReviewAt ? `正式复测于 ${escape(group.progress.nextReviewAt)} 开放。当堂订正不计分、不改变灯色。` : '可先查看错卡，正式复测暂未开放。') :
        !day ? '可先回忆，再核对原文。闭卷复测答对后消除对应错卡，整科过关需完成整科闭卷。' :
        day && group?.progress?.light === 'pending' ? '建议先学卡片，也可以直接检测。交卷后查看结果。' :
        '正式复测计入成绩，按最新正确率更新灯色。';
      const quizMode = day ? (group?.progress?.light !== 'pending' ? 'full_retry' : 'initial') : 'wrong_only';
      const quizButtons = !recite && !paper && group ? `<div class="art100d-actions">
        ${!waiting && ui.data.canGrade && group.items.length ? button(day && quizMode === 'full_retry' ? '全科重新过关' :
          day ? '开始闭卷作答' : ui.view.compact ? '重测消灯' : '开始错题闭卷复测', `data-open-quiz="${quizMode}"`, true) : ''}
        ${day && group.progress?.light !== 'pending' ? button('查看过关结果', 'data-open-quiz="result"') : ''}
      </div>` : '';
      const groupMarkup = group ? `<section class="art100d-group"><h3>${day ? '' : `Day ${escape(group.dayIndex)} · `}${escape(group.label)}</h3>
        ${day?loadOptions(ui,group):''}<p class="art100d-meta">${guide}</p><div class="art100d-actions">${controls}</div>
        ${!day ? quizButtons + reviewCards(group, paper) : recite || paper ? `<ol class="art100d-item-list">${group.items.map(item => itemMarkup(ui, item)).join('')}</ol>` : quizButtons}
        ${!recite && day && (group.progress?.wrongIds?.length || ['red', 'yellow'].includes(group.progress?.light)) ? `<div class="art100d-actions">${button('进入错题复盘', 'data-open-review data-current-subject', true)}</div>` : ''}
        ${!recite && day && !ui.data.canGrade ? '<p class="art100d-meta">当天及之后的过关日可提交，周一安排错题复盘。</p>' : ''}</section>` : '';
      body.innerHTML = `${tabs}${day ? coverage(groups) : ''}${day && ui.data.sealed ? `<p class="art100d-badge is-green" role="status">今日 ${groups.length} 科全绿 · 通关印章已点亮</p>` : ''}${legend}${print}
        ${day ? '' : review().subjectFilter(ui, '卡')}
        ${groups.length ? `<div class="art100d-subjects" role="group" aria-label="${day ? '今日背诵科目' : '错卡学习日'}">${subjectButtons}</div>${groupMarkup}` : day ? '<p>当前选科暂无对应的背诵任务。</p>' : '<p>当前没有待复盘的错卡。</p>'}`;
      renderMath(body);
    }
    if (focus) body.querySelector('[data-group], [data-calendar-day], [data-open-calendar]')?.focus({ preventScroll: true });
  }

  async function handleClick(ui, event) {
    const target = event.target.closest('button');
    if (!target || target.disabled || !ui.dialog.contains(target)) return;
    if (target.hasAttribute('data-art100d-close')) return ui.close();
    if (target.hasAttribute('data-review-subject')) {
      ui.reviewSubject = target.dataset.reviewSubject;
      ui.group = '';
      renderDialog(ui);
      ui.dialog.querySelector('[data-review-subject][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (target.hasAttribute('data-unmastered')) {
      const group = ui.view.compact ? currentCard(ui)?.group : activeGroup(ui);
      return review().markUnmastered(ui, target, group, ui.selection, body => request('/study-mark', body), status);
    }
    if (target.hasAttribute('data-study-test')) {
      ui.dialog.querySelector('[data-art100d-body]').replaceChildren();
      return void loadPanel(ui, 'day', 'test');
    }
    if (target.dataset.studySubject) return chooseStudySubject(ui, target.dataset.studySubject, false);
    if (target.dataset.studyNext) return chooseStudySubject(ui, target.dataset.studyNext, true);
    if (target.dataset.studyMove) return moveStudyCard(ui, Number(target.dataset.studyMove));
    if (target.hasAttribute('data-study-flip')) {
      ui.study.back = !ui.study.back;
      return showStudyCard(ui, '[data-study-flip]');
    }
    if (target.hasAttribute('data-study-groups')) {
      const groups = ui.dialog.querySelector('#art100d-study-groups');
      groups.hidden = !groups.hidden;
      target.setAttribute('aria-expanded', String(!groups.hidden));
      return;
    }
    if (target.hasAttribute('data-study-continue')) return continueStudy(ui);
    if (target.hasAttribute('data-study-mark')) return saveStudyCard(ui, target);
    if (target.hasAttribute('data-open-calendar')) {
      ++ui.requestId;
      ui.pane = 'calendar';
      ui.data = null;
      status(ui);
      return renderDialog(ui, true);
    }
    if (target.hasAttribute('data-open-review')) {
      if (target.hasAttribute('data-current-subject')) ui.reviewSubject = activeGroup(ui)?.key;
      return void loadPanel(ui, 'review');
    }
    if (target.hasAttribute('data-retry-panel')) return void loadPanel(ui, ui.pane, ui.stage);
    if (target.dataset.calendarDay) return void loadPanel(ui, 'day', ui.allowRecite ? 'recite' : 'test', Number(target.dataset.calendarDay));
    if (target.dataset.print === ui.stage) return void printSheet(ui, target.dataset.print);
    if (target.hasAttribute('data-short')) {
      const current=ui.stage==='recite' && ui.view.compact?currentCard(ui)?.group:activeGroup(ui);
      if (!current) return;
      if (ui.study) ui.study.navigation++;
      return launchQuiz(ui.view,{dayIndex:Number(target.dataset.carryDay||ui.selection),subjectKey:current.key,subjectLabel:current.label,
        short:target.dataset.short,page:Number(target.dataset.part || 0)},{mode:'initial'},()=>{
          if (views.get(ui.view.host) !== ui.view) return;
          cache()?.invalidate(path + '/day?');
          if (target.dataset.carryDay && ui.dialog.open) return void loadPanel(ui,'day',ui.stage,ui.selection,true);
          if (ui.dialog.open) status(ui, '可继续下一组短练。');
        },target,ui.mode==='pen'?'pen':'type');
    }
    if (target.dataset.openQuiz) return openQuiz(ui, activeGroup(ui), target.dataset.openQuiz, target);
    if (target.hasAttribute('data-reveal')) {
      const entry = target.closest('[data-item]');
      const item = activeGroup(ui).items.find(row => row.id === entry.dataset.item);
      const draft = draftFor(ui, item);
      draft.revealed = !draft.revealed;
      const content = entry.querySelector('.art100d-content');
      content.classList.toggle(content.querySelector('mark') ? 'is-masked' : 'is-masked-all', !draft.revealed);
      if (draft.revealed) content.removeAttribute('aria-hidden');
      else content.setAttribute('aria-hidden', 'true');
      target.textContent = draft.revealed ? '重新遮住' : '显示答案';
      return;
    }
    for (const key of ['group', 'mode', 'aids']) {
      if (!target.hasAttribute(`data-${key}`)) continue;
      ui[key] = target.dataset[key];
      if (key === 'aids' && ui.aids === 'mask') for (const draft of ui.drafts.values()) draft.revealed = false;
      renderDialog(ui);
      ui.dialog.querySelector(`[data-${key}="${ui[key]}"]`)?.focus({ preventScroll: true });
      break;
    }
  }

  function launchQuiz(view, course, options, onReturn, opener, inputMode = 'type') {
    return window.MingshiV2Components.ArtQuiz?.open({
      course: '100d', owner: view.owner, title: '知识背诵闭卷过关', unit: '卡', submitInk: true,
      penGuide: '点选题干空位后书写，交卷时自动标号。', ...course, opener, inputMode, onReturn,
      request: (route, body) => request('/' + route, body), renderMath, onReviewChange: view.onReviewChange,
      renderQuestion: (item, index, canType, handwrite) => `<div class="art100d-knowledge-card">
        <div class="art100d-content">${contentMarkup(item, canType ? 'typing' : handwrite ? 'quiz-pen' : 'test')}</div></div>`,
      readAnswer: (element, item) => Array.from({ length: item.blankCount }, (_, index) =>
        element.querySelector(`[data-blank="${index}"]`)?.value ?? ''),
      renderReference: item => item.teacherContent ? `<details><summary>老师版原文与要点</summary>
        <div class="art100d-content art-quiz-reference">${contentMarkup({
          ...item, content: item.teacherContent, images: item.solutionImages
        }, 'recite')}</div></details>` : ''
    }, options);
  }

  function openQuiz(ui, group, action, opener) {
    if (!group) return;
    const fromReview = ui.pane === 'review';
    if (fromReview && (!ui.data.canGrade || group.canGrade === false || group.progress?.canRetest === false)) return;
    const dayIndex = fromReview ? group.dayIndex : ui.selection;
    const subjectKey = group.subjectKey || group.key;
    const opened = launchQuiz(ui.view, { dayIndex, subjectKey, subjectLabel: group.label },
      action === 'result' ? { result: true } : { mode: action }, async () => {
        if (views.get(ui.view.host) !== ui.view) return;
        if (ui.view.compact) cache()?.invalidate(path + '/day?');
        if (!ui.dialog.open) return;
        ui.marked?.clear();
        void loadCalendar(ui.view);
        await loadPanel(ui, fromReview ? 'review' : 'day', 'test', dayIndex, true);
      }, opener, ui.mode);
    if (opened && fromReview) ui.dialog.querySelector('[data-art100d-body]').replaceChildren();
    return opened;
  }

  async function resumeQuiz(view) {
    if (!view.calendar || views.get(view.host) !== view) return;
    try {
      const { activeQuiz } = await request('/quiz/active');
      if (!activeQuiz || views.get(view.host) !== view) return;
      const subjectLabel = view.calendar.subjects?.find(subject => subject.key === activeQuiz.subjectKey)?.label || activeQuiz.subjectKey;
      launchQuiz(view, { ...activeQuiz, subjectLabel }, { activeQuiz }, async () => {
        if (views.get(view.host) !== view) return;
        cache()?.invalidate(path + '/day?');
        await loadCalendar(view);
        if (views.get(view.host) !== view || view.dialog?.open) return;
        const opener = view.getOpener?.() || view.host.querySelector('[data-art100d-open="test"], [data-art100d-open="review"]');
        if (opener) openDialog(view, opener.dataset.art100dOpen || (view.calendar.current?.dayIndex ? 'test' : 'review'), opener);
      }, view.getOpener?.() || view.host.querySelector('[data-art100d-open="test"]'));
    } catch { /* A quiz can still be opened from the task center. */ }
  }

  async function embedPrintedImages(subjects) {
    const links = new Set(subjects.flatMap(group => group.items.flatMap(item => item.images || [])).map(safeImage).filter(Boolean));
    const images = new Map();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      await Promise.allSettled([...links].map(async link => {
        const response = await fetch(link, { credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) return;
        const blob = await response.blob();
        if (blob.type !== 'image/webp') return;
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        images.set(link, data);
      }));
    } finally {
      clearTimeout(timer);
    }
    return images;
  }

  async function printSheet(ui, stage) {
    const popup = window.open('', '_blank', 'popup,width=900,height=780');
    if (!popup) return status(ui, '请允许此站点打开打印弹窗，然后再次点击。', true);
    popup.opener = null;
    popup.document.body.textContent = '正在生成 A4 打印页…';
    const selection = ui.selection;
    try {
      const data = ui.data && ui.stage === stage ? ui.data : await request(`/day?day=${selection}&stage=${stage}`);
      if (popup.closed) return;
      const printImages = await embedPrintedImages(data.subjects);
      if (popup.closed) return;
      const student = stage === 'test';
      const title = `Day ${selection} · ${student ? '学生版知识卡默写单' : '教师版知识卡批改单'}`;
      const mathLink = document.querySelector('link[href*="katex.min.css"]');
      const mathCss = mathLink?.href || '';
      let mathRules = '';
      try {
        mathRules = Array.from(mathLink?.sheet?.cssRules || [], rule => rule.cssText).join('\n')
          .replace(/url\(["']?([^"'()]+)["']?\)/g, (_, file) => `url("${new URL(file, mathCss).href}")`);
      } catch { /* An unreadable stylesheet can still be applied through a stylesheet link. */ }
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${escape(title)}</title>
        ${mathCss && !mathRules ? `<link rel="stylesheet" href="${escape(mathCss)}" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}<style>
        @page{size:A4;margin:10mm}body{color:#142135;font:10pt/1.55 system-ui,"Microsoft YaHei",sans-serif;margin:0 auto;max-width:190mm;padding:8mm}
        h1{font-size:17pt;margin:0 0 2mm}h2{font-size:12pt;margin:4mm 0 2mm;break-after:avoid}p{margin:0 0 2mm}
        ol{list-style:none;padding:0}li{break-inside:avoid;border-bottom:1px dotted #7990a8;padding-bottom:2mm;margin-bottom:3mm}
        .art100d-print-card-title{display:flex;align-items:baseline;justify-content:space-between;gap:3mm;break-after:avoid}
        .art100d-print-card-title h3{font-size:10pt;margin:0 0 1mm}.art100d-print-card-title small{font-weight:400;color:#526174}
        .art100d-content{white-space:pre-wrap;overflow-wrap:anywhere}.art100d-blank{display:inline-block;min-width:22mm;border-bottom:1px solid;vertical-align:baseline}
        .art100d-blank-line{width:100%;height:12mm;box-sizing:border-box;position:relative;vertical-align:bottom;break-inside:avoid}
        .art100d-blank-line::after{content:"";position:absolute;inset:50% 0 auto;border-bottom:1px solid}
        img{display:block;max-width:100%;max-height:145mm;max-inline-size:100%;height:auto;margin:1mm auto;break-inside:avoid}mark{background:none;color:inherit}
        .art100d-print-check{color:#526174;white-space:nowrap}.katex-mathml{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
        @media print{body{max-width:none;padding:0}button{display:none}}</style>
        <button type="button" id="print" disabled>打印 / 保存 PDF</button><h1>${escape(title)}</h1>
        <p>${escape(data.scheduledDate)} · 姓名 __________________</p>
        ${!student ? '<p>任一空错误，整张卡标错一次。</p>' : ''}
        ${data.subjects.map(group => `<section><h2>${escape(group.label)}（${group.items.length} 张卡）</h2><ol>${group.items.map(item =>
          `<li><div class="art100d-print-card-title"><h3>第 ${escape(item.sequence)} 卡 <small>${escape(sourceLabel(item))}</small></h3>
            ${student ? '' : '<span class="art100d-print-check">□ 整卡有错</span>'}</div>
            <div class="art100d-content">${contentMarkup(item, stage, {}, printImages)}</div></li>`).join('')}</ol></section>`).join('')}
        </html>`);
      popup.document.close();
      if (mathRules) {
        const style = popup.document.createElement('style');
        style.textContent = mathRules;
        popup.document.head.append(style);
      }
      const control = popup.document.getElementById('print');
      control.onclick = () => popup.print();
      renderMath(popup.document.body, 0);
      const stylesheet = popup.document.querySelector('link[rel="stylesheet"]');
      const styleReady = !stylesheet || stylesheet.sheet ? Promise.resolve() : new Promise(resolve => {
        stylesheet.addEventListener('load', resolve, { once: true });
        stylesheet.addEventListener('error', resolve, { once: true });
      });
      const assets = Promise.allSettled([styleReady, ...Array.from(popup.document.images, image => image.decode())]);
      const ready = assets.then(() => popup.document.fonts?.ready);
      await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 5000))]);
      if (!popup.closed) { control.disabled = false; popup.focus(); popup.print(); }
    } catch (error) {
      if (!popup.closed) popup.document.body.textContent = error.message || '暂时无法生成打印页。';
    }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.Art100d = { mount, ready: (host, { fresh = false } = {}) => {
    const view = views.get(host);
    return view && (view.calendar && !fresh ? Promise.resolve() : loadCalendar(view));
  }, open(host, action, opener) {
    const view = views.get(host);
    if (!view?.calendar) return false;
    openDialog(view, !view.calendar.current?.dayIndex && ['recite', 'test'].includes(action) ? 'review' : action, opener);
    return true;
  }, openReview(host, opener) {
    const view = views.get(host);
    if (view?.calendar) openDialog(view, 'review', opener);
    return Boolean(view?.calendar);
  } };
})();

