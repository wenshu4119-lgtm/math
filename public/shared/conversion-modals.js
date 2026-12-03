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
    showModal('📍 联系线下报名', [qr, details, status]);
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
