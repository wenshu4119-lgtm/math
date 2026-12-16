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
