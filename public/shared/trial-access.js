(() => {
  'use strict';

  const phone = '18986280310';
  const caption = '免费体验名额 · 各学段、各学科的每个模块均可完整体验首项';
  const icon = name => window.MrxuIcons?.icon(name, 17) || '';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function badge(trial) {
    return trial ? `<p class="trial-access-badge" data-trial-access-badge>${icon('circle-check')}${caption}</p>` : '';
  }

  const moduleNames = Object.freeze({
    question_analysis: '题目解析', knowledge_card: '知识卡', study_guide: '学习讲义', exam_diagnose: '试卷诊断', quick_assessment: '五题摸底'
  });
  function notice(subject, module) {
    const name = Object.hasOwn(moduleNames, module) ? '「' + moduleNames[module] + '」' : '本模块';
    return `您已完成【${subject || '本学科'}】免费体验中的${name}首项。原内容可再次查看，其他模块的体验名额独立计算。艺考 3 天课程试学另计。`;
  }

  function actions(subject, signedIn = false, trialModule) {
    return `<p class="trial-upgrade-notice" role="status">${icon('lock-keyhole')}<span>${escape(notice(subject, trialModule))}</span></p>
      <div class="trial-upgrade-actions" role="group" aria-label="开通学习权益">
        ${signedIn ? '' : `<button type="button" data-trial-login>${icon('log-in')}登录 / 免费注册</button>`}
        <button type="button" data-trial-redeem>${icon('key-round')}兑换激活码</button>
        <button type="button" class="trial-contact" data-trial-copy aria-label="复制许老师联系方式">${icon('phone')}<span>许老师，${phone}（微信同号）</span>${icon('copy')}</button>
      </div><p class="trial-copy-status" data-trial-copy-status role="status"></p>`;
  }

  function bind(root, { onLogin, onRedeem }) {
    root.querySelector('[data-trial-login]')?.addEventListener('click', onLogin);
    root.querySelector('[data-trial-redeem]').addEventListener('click', onRedeem);
    const status = root.querySelector('[data-trial-copy-status]');
    root.querySelector('[data-trial-copy]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(phone);
        status.textContent = '已复制许老师的联系方式。';
      } catch {
        const field = document.createElement('textarea');
        field.value = phone;
        field.setAttribute('aria-label', '许老师的手机号码');
        field.readOnly = true;
        status.replaceChildren(field);
        field.select();
        if (document.execCommand?.('copy')) status.textContent = '已复制许老师的联系方式。';
      }
    });
  }

  function exhausted(error) {
    return error?.status === 403 && (error.code || error.data?.code) === 'TRIAL_EXHAUSTED';
  }

  function open(trialSubject, { trackBand, trialModule, signedIn = false, onLogin, onRedeem } = {}) {
    if (document.querySelector('dialog.trial-upgrade-dialog[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'trial-upgrade-dialog';
    dialog.dataset.membershipDialog = '';
    dialog.setAttribute('aria-labelledby', 'trialUpgradeTitle');
    dialog.innerHTML = `<header class="trial-upgrade-head"><h2 id="trialUpgradeTitle">会员套餐与开通</h2>
      <button type="button" data-membership-close aria-label="关闭会员窗口">${icon('x') || '×'}</button></header>${actions(trialSubject, signedIn, trialModule)}`;
    dialog.querySelector('[data-membership-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    const access = (redeem, callback) => {
      dialog.close();
      if (callback) return callback();
      const url = new URL('https://mrxu.uk/?mode=login');
      if (redeem) url.searchParams.set('redeem', '1');
      if (trackBand) url.searchParams.set('track', trackBand);
      window.top.location.href = url.href;
    };
    bind(dialog, { onLogin: () => access(false, onLogin), onRedeem: () => access(true, onRedeem) });
    document.body.append(dialog);
    dialog.showModal();
  }

  function openForError(error, { trackBand, subject } = {}) {
    if (!exhausted(error)) return false;
    const trialSubject = error.data?.subject || subject || '本学科';
    const band = trackBand === 'art_culture' ? 'art' : trackBand;
    const options = { trialSubject, trackBand: band, trialModule: error.data?.module };
    if (window.MingshiV2App?.openMembership) window.MingshiV2App.openMembership(options);
    else open(trialSubject, options);
    return true;
  }

  window.MrxuTrialAccess = Object.freeze({ actions, badge, notice, open, openForError, exhausted });
})();
