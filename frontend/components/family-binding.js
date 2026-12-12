(() => {
  'use strict';

  const reportOrigin = 'https://mrxu.uk';
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(String(value ?? ''));
  const codeOf = value => {
    const code = value?.familyBindCode || value?.bindCode || value;
    return typeof code === 'string' && /^[A-Z0-9]{6}$/.test(code) ? code : '';
  };
  const reportLink = code => reportOrigin + '/parent?code=' + encodeURIComponent(code);
  const copyButton = (label, attribute, primary = false) =>
    ' <button type="button" class="v2-btn v2-btn-sm' + (primary ? ' v2-btn-primary' : '') + '" ' + attribute + '>' + label + '</button>';

  function parentText(student) {
    const code = codeOf(student);
    return [
      (student.displayName || student.displayAlias || '学员') + '的家长您好，可以在这里查看每日学习任务、周考成绩和日周报。',
      '家长专属战报链接 ' + reportLink(code),
      '家庭绑定码 ' + code
    ].join('\n');
  }

  async function copy(text, scope, success) {
    const status = scope.querySelector('[data-family-copy-status]');
    scope.querySelector('[data-family-copy-fallback]')?.remove();
    try {
      await navigator.clipboard.writeText(text);
      if (status) status.textContent = success;
    } catch {
      if (!scope.isConnected) return;
      const field = document.createElement('textarea');
      field.className = 'v2-input family-bind-manual';
      field.setAttribute('aria-label', '请手动复制以下信息');
      field.setAttribute('data-family-copy-fallback', '');
      field.readOnly = true;
      field.value = text;
      scope.append(field);
      field.focus();
      field.select();
      field.setSelectionRange(0, field.value.length);
      if (status) status.textContent = '请复制已选中的内容。';
    }
  }

  function parentDetails(student, { sharedMessage = false } = {}) {
    const code = codeOf(student);
    if (!code) return '<p>暂未生成家庭绑定码。可在管理员学员列表生成。</p>';
    const href = reportLink(code);
    return '<p class="family-bind-guidance" role="note">仅分享给监护人。持码人可查看孩子的姓名、任务、日周报和周考成绩。登录绑定后还可查看作答、讲义和签收记录。免登录家长可用“切换绑定”退出本机；已绑定账号可联系教务解除关联。码泄露请联系教务重置。</p>' +
      '<p class="family-bind-code"><code>' + code + '</code></p>' +
      '<a class="family-bind-url" href="' + href + '" target="_blank" rel="noopener noreferrer">' + href + '</a>' +
      '<div class="family-bind-actions">' + copyButton('复制绑定码','data-family-copy-code') +
      copyButton('复制家长链接','data-family-copy-link') +
      (sharedMessage ? copyButton('一键复制发给家长','data-family-copy-parent',true) : '') +
      '</div><p class="family-bind-status" role="status" data-family-copy-status></p>';
  }

  function bindCopies(scope, student) {
    const code = codeOf(student);
    if (!code) return;
    scope.querySelector('[data-family-copy-code]')?.addEventListener('click', () => void copy(code,scope,'绑定码已复制。'));
    scope.querySelector('[data-family-copy-link]')?.addEventListener('click', () => void copy(reportLink(code),scope,'家长链接已复制。'));
    scope.querySelector('[data-family-copy-parent]')?.addEventListener('click', () => void copy(parentText(student),scope,'家长微信通知已复制。'));
  }

  function refreshReceipt(host, student) {
    const panel = host.querySelector('[data-family-receipt-parent]');
    if (!panel || panel.dataset.accountId !== (student.accountId || student.id || '')) return;
    panel.innerHTML = '<h4>家长专属战报链接</h4>' + parentDetails(student, { sharedMessage:true });
    bindCopies(panel,student);
  }

  function renderReceipt(host, student, password, { permissions, expiry, dismissible = false, passwordReset = false } = {}) {
    if (!host) return;
    const login = reportOrigin + '/login';
    const username = student.username || student.loginName || '';
    const accountId = student.accountId || student.id || '';
    const passwordLabel = passwordReset ? '新密码' : '初始密码';
    const title = passwordReset ? '学员密码已重置' : '账号创建成功回执';
    const parts = ['登录网址 ' + login, '登录账号 ' + username, passwordLabel + ' ' + password];
    if (permissions) parts.push('已开通 ' + permissions);
    if (expiry) parts.push('有效期至 ' + expiry);
    const studentText = [(student.displayName || '学员') + '你好，' + (passwordReset ? '账号密码已更新。' : '考点消灯账号已开通。'), ...parts].join('\n');
    host.innerHTML = '<section class="family-bind-receipt" aria-label="' + title + '"><h3>' + title + '</h3>' +
      '<div class="family-bind-receipt-grid"><section class="family-bind-receipt-panel" data-family-receipt-login><h4>学员登录信息</h4>' +
      '<dl><dt>登录网址</dt><dd><a href="' + login + '">打开学员登录页</a></dd>' +
      '<dt>登录账号</dt><dd>' + esc(username) + '</dd><dt>' + passwordLabel + '</dt><dd><code>' + esc(password) + '</code></dd>' +
      (permissions ? '<dt>已开通权限与学科</dt><dd>' + esc(permissions) + '</dd>' : '') +
      (expiry ? '<dt>有效期至</dt><dd>' + esc(expiry) + '</dd>' : '') + '</dl>' +
      copyButton('一键复制发给学员','data-copy-direct',true) +
      '<p class="family-bind-status" role="status" data-family-copy-status></p></section>' +
      '<section class="family-bind-receipt-panel" data-family-receipt-parent data-account-id="' + esc(accountId) + '"></section></div>' +
      (dismissible ? copyButton('关闭凭证','data-dismiss-direct') : '') + '</section>';
    const loginPanel = host.querySelector('[data-family-receipt-login]');
    loginPanel.querySelector('[data-copy-direct]').addEventListener('click', () => void copy(studentText,loginPanel,'学员微信通知已复制。'));
    refreshReceipt(host, student);
    host.querySelector('[data-dismiss-direct]')?.addEventListener('click', () => host.replaceChildren());
  }

  function renderRow(scope, student, onReset) {
    if (!scope) return;
    const accountId = student.accountId || student.id;
    const code = codeOf(student);
    scope.innerHTML = '<div class="family-bind-row"><div>' + (code ? '<code>' + code + '</code>' : '未生成') + '</div>' +
      (code ? copyButton('复制家长链接','data-family-copy-link') : '') +
      (accountId ? copyButton(code ? '重置绑定码' : '生成绑定码','data-family-reset') : '') +
      '<p class="family-bind-status" role="status" data-family-copy-status></p></div>';
    bindCopies(scope,student);
    scope.querySelector('[data-family-reset]')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      if (code && !await window.MrxuDialogs.ask({ title: '重置家庭绑定码？',
        detail: `${student.displayName || student.name || accountId} 的原绑定码 ${code}、家长链接和免登记家长绑定将失效。请将新码发给家长。`,
        accept: '重置绑定码', destructive: true })) return;
      if (!button.isConnected || code !== codeOf(student)) return;
      button.disabled = true;
      try {
        const result = await api().requestJson('/api/admin/accounts/reset-family-bind-code', {
          method:'POST', body:{ accountId, expectedFamilyBindCode:code || null }, upgradeOnLocked:false
        });
        const next = codeOf(result);
        if (!next) throw new Error('未取得新绑定码，请刷新列表后重试。');
        student.familyBindCode = next;
        if (!scope.isConnected) return;
        renderRow(scope,student,onReset);
        scope.querySelector('[data-family-copy-status]').textContent = code ? '已重置。' : '已生成。';
        scope.querySelector('[data-family-copy-link]')?.focus();
        onReset?.(student);
      } catch (error) {
        scope.querySelector('[data-family-copy-status]').textContent = error.message || '暂时无法更新绑定码。';
        button.disabled = false;
      }
    });
  }

  async function drawQr(target, code) {
    try {
      const { qrcode } = await import('/public/membership/qrcode.js');
      const qr = qrcode(0,'M');
      qr.addData(reportLink(code));
      qr.make();
      target.innerHTML = qr.createSvgTag({ cellSize:6, margin:24, scalable:true,
        title:{ text:'家长战报二维码',id:'family-bind-qr-title' } });
    } catch {
      target.textContent = '二维码暂不可用，请复制家长链接。';
    }
  }

  async function openStudent(opener) {
    if (opener.disabled) return;
    opener.disabled = true;
    try {
      const data = await api().requestJson('/api/student/bind-code', { upgradeOnLocked:false });
      if (!opener.isConnected) return;
      const code = codeOf(data);
      if (!code) throw new Error('暂未取得家庭绑定码，请联系教务。');
      const dialog = document.createElement('dialog');
      dialog.className = 'account-dialog family-bind-dialog no-print';
      dialog.setAttribute('aria-label','家庭绑定码');
      dialog.innerHTML = '<header class="account-dialog-head"><h2>家庭绑定码</h2><button type="button" class="account-dismiss" aria-label="关闭">×</button></header>' +
        '<p class="family-bind-guidance">请家长用手机扫码，或转发专属链接查看日报和周报。</p>' +
        '<div class="family-bind-qr" data-family-qr>正在生成二维码…</div>' + parentDetails(data);
      dialog.querySelector('.account-dismiss').onclick = () => dialog.close();
      dialog.addEventListener('close', () => { dialog.remove(); if (opener.isConnected) opener.focus(); }, { once:true });
      bindCopies(dialog,data);
      document.body.append(dialog);
      dialog.showModal();
      void drawQr(dialog.querySelector('[data-family-qr]'),code);
    } catch (error) {
      window.MingshiV2App?.toast?.(error.message || '暂时无法读取绑定码。','warn');
    } finally { opener.disabled = false; }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.FamilyBinding = { codeOf, renderReceipt, refreshReceipt, renderRow, openStudent };
})();
