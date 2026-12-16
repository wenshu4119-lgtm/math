// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 全局 Word (.docx) 导出引擎调度器与右上角【我的下载文件】归档中心控制器

(() => {
  'use strict';

  const GUEST_ID_KEY = 'mxu_art_guest_id';
  const WORKSPACE_STATE_KEY = 'mxu_workspace_state_v1';
  const SESSION_CODE_KEY = 'mxu_session_access_code';
  const SEEN_FILES_KEY = 'mxu_downloads_seen';
  const KICKOFF_TYPE = 'art_lesson1_kickoff';
  const GUEST_EXPORT_LOCK_MSG = '访客体验模式暂不支持导出，请联系百步亭现代城一区商铺 授课老师 18986280310 解锁完整学员权限';

  function isGuestMode() {
    if (window.MingshiV2Api) return !window.MingshiV2Api.isLoggedIn();
    try {
      return !String(sessionStorage.getItem(SESSION_CODE_KEY) || '').trim();
    } catch (_) {
      return true;
    }
  }

  function showGuestLockModal(customMsg = '') {
    const msg = customMsg || GUEST_EXPORT_LOCK_MSG;
    const backdrop = $('guestLockModalBackdrop');
    const msgEl = $('guestLockModalMessage');
    if (backdrop && msgEl) {
      msgEl.textContent = msg;
      backdrop.classList.remove('hidden');
      return;
    }
    if (typeof window.alert === 'function') {
      window.alert(msg);
    }
  }

  function closeGuestLockModal() {
    $('guestLockModalBackdrop')?.classList.add('hidden');
  }

  function guardGuestExport(customMsg = '') {
    const api = window.MingshiV2Api;
    if (api?.isLoggedIn() && !api.hasPremiumAccess()) {
      window.MingshiV2App?.openMembership({ feature: '下载 Word 讲义' });
      return true;
    }
    if (!isGuestMode()) return false;
    showGuestLockModal(customMsg || GUEST_EXPORT_LOCK_MSG);
    return true;
  }

  const FILE_TYPE_META = {
    proposal: { label: '冲刺计划书', badgeClass: 'badge-gold' },
    task_packet: { label: '双清任务包', badgeClass: 'badge-navy' },
    slot_task: { label: '单时段任务', badgeClass: 'badge-green' },
    recitation_sheet: { label: '背诵/默写卷', badgeClass: 'badge-navy' },
    mock_exam: { label: '全真模考卷', badgeClass: 'badge-gold' },
    mock_report: { label: '分数诊断报告', badgeClass: 'badge-green' },
    study_report: { label: '升学规划报告', badgeClass: 'badge-gold' },
    family_weekly_report: { label: '家长学情周报', badgeClass: 'badge-green' },
    exam_paper: { label: '智能组卷', badgeClass: 'badge-navy' },
    qbank_paper: { label: '九维题库练习卷', badgeClass: 'badge-navy' },
    study_notes: { label: '学习笔记讲义', badgeClass: 'badge-green' },
    targeted_handout_student: { label: '靶向讲义(学生版)', badgeClass: 'badge-navy' },
    targeted_handout_teacher: { label: '靶向讲义(老师版)', badgeClass: 'badge-green' },
    teacher_dispatch_handout: { label: '面授攻坚讲义', badgeClass: 'badge-gold' },
    [KICKOFF_TYPE]: { label: '艺考首课讲义', badgeClass: 'badge-gold' },
    light_progress_report: { label: '消灯进步档案', badgeClass: 'badge-gold' },
    light_category_list: { label: '分类考点清单', badgeClass: 'badge-navy' },
    node_study_handout: { label: '考点精讲讲义', badgeClass: 'badge-green' },
    kb_chapter_manual: { label: '知识库精讲手册', badgeClass: 'badge-green' },
    kb_chapter_manual: { label: '全科知识库精讲', badgeClass: 'badge-navy' },
    art_compendium_full: { label: '五科必背完整版', badgeClass: 'badge-navy' },
    art_compendium_blank: { label: '五科挖空默写版', badgeClass: 'badge-gold' },
    generic_doc: { label: '定制 Word', badgeClass: 'badge-navy' }
  };

  const dlState = {
    files: [],
    userId: '',
    filter: 'all',
    bannerTimer: null,
    loading: false
  };

  const $ = id => document.getElementById(id);

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveCurrentUserId() {
    if (!isGuestMode()) {
      const studentId = window.MingshiV2Api?.getSessionAuth?.()?.studentId;
      if (studentId) return studentId;
    }
    try {
      const wsRaw = localStorage.getItem(WORKSPACE_STATE_KEY);
      if (wsRaw) {
        const ws = JSON.parse(wsRaw);
        const sid = String(ws?.studentId || '').trim();
        if (sid) return sid;
        if (ws?.role === 'admin') return 'admin';
      }
    } catch (_) {}

    let gid = '';
    try { gid = localStorage.getItem(GUEST_ID_KEY) || ''; } catch (_) {}
    if (!gid) {
      gid = 'art_guest_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      try { localStorage.setItem(GUEST_ID_KEY, gid); } catch (_) {}
    }
    return gid;
  }

  function getAuthHeaders() {
    const code = sessionStorage.getItem(SESSION_CODE_KEY) || '';
    const headers = { 'Content-Type': 'application/json' };
    if (code) headers['X-Paper-Access-Code'] = code;
    return headers;
  }

  async function apiJson(url, opts = {}) {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers: getAuthHeaders(),
      ...(opts.body ? { body: JSON.stringify(opts.body) } : {})
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if(data.error==='library_download_required')window.MrxuExportPermission?.(data,url,opts);
      const membershipLocked = data.error!=='library_download_required' && res.status === 403 && opts.upgradeOnLocked &&
        window.MingshiV2Api?.openMembershipForError(data, { includeFree: true, feature: '下载 Word 讲义' });
      throw Object.assign(new Error(data.message || data.error || `请求失败 (${res.status})`), { membershipLocked });
    }
    return data;
  }

  function formatFileSize(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 102.4) / 10)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function updateHeaderBadge() {
    const badge = $('globalDownloadsCountBadge');
    if (!badge) return;
    const currentUserId = resolveCurrentUserId();
    const seen = getSeenFiles(currentUserId);
    const cnt = currentUserId === dlState.userId
      ? dlState.files.filter(file => !seen.has(file.fileId)).length : 0;
    badge.textContent = String(cnt);
    badge.setAttribute('aria-label', `${cnt} 份新文件`);
    badge.classList.toggle('hidden', cnt <= 0);
  }

  function getSeenFiles(userId) {
    try {
      return new Set(JSON.parse(localStorage.getItem(`${SEEN_FILES_KEY}:${userId}`) || '[]'));
    } catch (_) {
      return new Set();
    }
  }

  function markDownloadsSeen() {
    try {
      const fileIds = dlState.files.map(file => file.fileId);
      localStorage.setItem(`${SEEN_FILES_KEY}:${dlState.userId}`, JSON.stringify(fileIds));
    } catch (_) {}
    updateHeaderBadge();
  }

  function isWechatBrowser() {
    return /MicroMessenger/i.test(window.navigator?.userAgent || '');
  }

  function showWechatDownloadGuide() {
    if (!isWechatBrowser()) return false;
    if (window.MingshiWechatDownload?.block()) return true;
    if ($('wechatDownloadGuide')?.open) return true;
    const dialog = document.createElement('dialog');
    dialog.id = 'wechatDownloadGuide';
    dialog.className = 'account-dialog';
    dialog.setAttribute('aria-labelledby', 'wechatDownloadGuideTitle');
    dialog.innerHTML = `<h2 id="wechatDownloadGuideTitle">在浏览器中下载</h2>
      <p>点击微信右上角的「···」，选择「在浏览器打开」，回到此页面后再点下载。</p>
      <p>如果浏览器要求登录，请使用同一个账号。</p>
      <form method="dialog"><button type="submit" class="v2-btn v2-btn-primary">知道了</button></form>`;
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
    return true;
  }

  async function triggerBrowserDownload(downloadUrl, fileName = 'document.docx') {
    if (!downloadUrl || showWechatDownloadGuide()) return false;
    const url = new URL(downloadUrl, window.location.origin);
    let objectUrl;
    if (url.origin === window.location.origin && url.pathname.startsWith('/api/v1/downloads/file/')) {
      const response = await fetch(url.href, { headers: getAuthHeaders() });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        if(failure.error==='library_download_required')window.MrxuExportPermission?.(failure,url.href);
        const membershipLocked = failure.error!=='library_download_required' && response.status === 403 &&
          window.MingshiV2Api?.openMembershipForError(failure, { includeFree: true, feature: '下载 Word 讲义' });
        throw Object.assign(new Error(failure.message || `下载失败 (${response.status})`), { membershipLocked });
      }
      objectUrl = URL.createObjectURL(await response.blob());
    }
    const a = document.createElement('a');
    a.href = objectUrl || url.href;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }, 1200);
    return true;
  }

  function showDownloadSuccessBanner(file) {
    const banner = $('globalDownloadBanner');
    const txtEl = $('globalDownloadBannerText');
    if (!banner || !txtEl) return;
    const fname = file?.fileName || 'Word 文档.docx';
    txtEl.textContent = `已生成《${fname}》，正在下载，也可在右上角【我的下载文件】随时查看`;
    banner.classList.remove('hidden');
    clearTimeout(dlState.bannerTimer);
    dlState.bannerTimer = setTimeout(() => {
      banner.classList.add('hidden');
    }, 9000);
  }

  function matchesFilter(fileType, filter) {
    if (filter === 'all') return true;
    if (filter === 'mock') return fileType === 'mock_exam' || fileType === 'mock_report';
    return fileType === filter;
  }

  function renderDownloadsList() {
    const body = $('downloadsCenterListBody');
    const ownerMeta = $('downloadsCenterOwnerMeta');
    const countLabel = $('downloadsCenterCountLabel');
    const uid = resolveCurrentUserId();
    const role = window.MingshiV2Api?.getSessionAuth?.()?.role;
    const canDelete = !['teacher', 'parent'].includes(role);
    if (ownerMeta) {
      const roleDesc = { admin: '教务管理员归档', teacher: '授课老师归档', parent: '家长归档' }[role]
        || (uid.startsWith('art_guest_') ? '访客会话' : '学员归档');
      ownerMeta.textContent = `${roleDesc} ｜ ${canDelete ? '可重新下载或清理旧文件' : '可重新下载 Word 文件'}`;
    }

    document.querySelectorAll('[data-dl-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dlFilter === dlState.filter);
    });

    const filtered = dlState.files.filter(f => matchesFilter(f.fileType, dlState.filter));
    if (countLabel) {
      countLabel.textContent = dlState.filter === 'all'
        ? `共 ${dlState.files.length} 份已归档 Word 文档`
        : `筛选显示 ${filtered.length} / 共 ${dlState.files.length} 份文档`;
    }

    if (!body) return;
    if (!filtered.length) {
      body.innerHTML = `<div class="notice-box" style="margin:0;">
        ${dlState.files.length
          ? '当前筛选类别下暂无文件，点击左侧“全部文件”查看全部归档。'
          : '暂无已生成的 Word (.docx) 文档。在冲刺工作台点击任意【导出 Word (.docx)】按钮后，系统会自动将文件归档在此处并立即下载！'}
      </div>`;
      return;
    }

    body.innerHTML = filtered.map(f => {
      const meta = FILE_TYPE_META[f.fileType] || FILE_TYPE_META.generic_doc;
      const safeUrl = f.downloadUrl || `/api/v1/downloads/file/${encodeURIComponent(f.fileId)}?userId=${encodeURIComponent(uid)}`;
      return `
        <div class="dl-center-card" data-dl-file-row="${escHtml(f.fileId)}">
          <div style="flex:1; min-width:240px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="badge ${meta.badgeClass}">${escHtml(meta.label)}</span>
              <strong style="color:var(--primary); font-size:13.8px; word-break:break-all;">${escHtml(f.fileName)}</strong>
            </div>
            <div class="dl-center-meta">
              ${f.profileName ? `<span>学员/档案：${escHtml(f.profileName)}</span>` : ''}
              <span>大小：${formatFileSize(f.fileSize)}</span>
              <span>生成时间：${escHtml(String(f.createdAt || '').replace('T', ' ').slice(0, 19))}</span>
            </div>
          </div>
          <div class="dl-center-actions">
            ${f.requiresGrant?`<button type="button" data-dl-request="${escHtml(f.fileId)}" class="btn btn-primary btn-sm">核对下载权限</button>`:`<a href="${escHtml(safeUrl)}" download="${escHtml(f.fileName)}" data-dl-download class="btn btn-primary btn-sm" style="text-decoration:none;">重新下载</a>`}
            ${canDelete ? `<button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#FCA5A5;" data-dl-delete="${escHtml(f.fileId)}">删除</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  async function refreshList({ silent = true } = {}) {
    if (isGuestMode() || window.MingshiV2Api?.getSessionAuth?.()?.role === 'parent') {
      dlState.files = [];
      dlState.userId = '';
      updateHeaderBadge();
      return [];
    }
    const uid = resolveCurrentUserId();
    try {
      const data = await apiJson(`/api/v1/downloads/list?userId=${encodeURIComponent(uid)}`);
      if (isGuestMode() || uid !== resolveCurrentUserId()) return [];
      dlState.userId = uid;
      dlState.files = Array.isArray(data.files) ? data.files : [];
      if (!$('downloadsCenterModalBackdrop')?.classList.contains('hidden')) {
        markDownloadsSeen();
        renderDownloadsList();
      } else {
        updateHeaderBadge();
      }
      return dlState.files;
    } catch (err) {
      if (!silent) {
        const body = $('downloadsCenterListBody');
        if (body) body.innerHTML = `<div class="notice-box warn">读取下载列表失败：${escHtml(err.message)}</div>`;
      }
      return [];
    }
  }

  let kickoffOptions = [];
  let kickoffLoadSequence = 0;

  async function loadKickoffOptions() {
    const form = $('downloadsKickoffForm');
    if (!form) return;
    const role = window.MingshiV2Api?.getSessionAuth?.()?.role;
    const isAvailable = role === 'admin' || role === 'teacher';
    form.hidden = !isAvailable;
    const sequence = ++kickoffLoadSequence;
    kickoffOptions = [];
    if (!isAvailable) return;

    const select = $('downloadsKickoffLesson');
    const submit = $('downloadsKickoffExport');
    const status = $('downloadsKickoffStatus');
    select.replaceChildren();
    select.dataset.owner = '';
    select.disabled = submit.disabled = true;
    status.textContent = '正在加载已排期的首课…';
    const uid = resolveCurrentUserId();
    const isCurrent = () => sequence === kickoffLoadSequence && uid === resolveCurrentUserId() && !isGuestMode();
    try {
      const { lessons } = await apiJson('/api/v1/downloads/kickoff-options');
      if (!isCurrent()) return;
      kickoffOptions = Array.isArray(lessons) ? lessons : [];
      select.replaceChildren(...kickoffOptions.map((lesson, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = [lesson.studentAlias || lesson.studentId, lesson.subjectLabel, lesson.lessonDate].join(' · ');
        return option;
      }));
      select.dataset.owner = uid;
      select.disabled = submit.disabled = !kickoffOptions.length;
      status.textContent = kickoffOptions.length ? '' : '暂无可导出的艺考首课。保存学员计划与首课排期后可导出。';
    } catch (error) {
      if (isCurrent()) status.textContent = `加载首课失败。${error.message}`;
    }
  }

  async function openModal() {
    if (guardGuestExport()) return;
    $('downloadsCenterModalBackdrop')?.classList.remove('hidden');
    if ($('downloadsCenterListBody')) {
      $('downloadsCenterListBody').innerHTML = '<div class="notice-box">正在从 D1 & R2 加载您的已生成 Word (.docx) 文件...</div>';
    }
    await Promise.all([refreshList({ silent: false }), loadKickoffOptions()]);
    renderDownloadsList();
  }

  function closeModal() {
    $('downloadsCenterModalBackdrop')?.classList.add('hidden');
  }

  async function deleteFile(fileId, triggerBtn = null) {
    if (!fileId) return;
    const uid = resolveCurrentUserId();
    const file = dlState.files.find(row => row.fileId === fileId);
    if (!file || !await window.MrxuDialogs.ask({ title: '删除云端 Word 归档？',
      detail: `《${file.fileName}》（编号 ${fileId}）的云端文件和下载记录将被删除，已下载到本机的副本不受影响。`,
      accept: '删除云端文件', destructive: true }) || uid !== resolveCurrentUserId() || !dlState.files.includes(file)) return;
    if (triggerBtn) { triggerBtn.disabled = true; triggerBtn.textContent = '删除中...'; }
    try {
      await apiJson(`/api/v1/downloads/file/${encodeURIComponent(fileId)}?userId=${encodeURIComponent(uid)}`, {
        method: 'DELETE',
        body: { userId: uid }
      });
      dlState.files = dlState.files.filter(f => f.fileId !== fileId);
      updateHeaderBadge();
      renderDownloadsList();
    } catch (err) {
      alert(`删除文件失败：${err.message}`);
      if (triggerBtn) { triggerBtn.disabled = false; triggerBtn.textContent = '删除'; }
    }
  }

  async function exportDocx(payload = {}, { triggerBtn = null, loadingText = '正在生成 Word...' } = {}) {
    if (guardGuestExport()) {
      return { ok: false, blocked: true, message: GUEST_EXPORT_LOCK_MSG };
    }
    if (showWechatDownloadGuide()) return { ok: false, blocked: true };
    const uid = resolveCurrentUserId();
    const origText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = loadingText;
    }
    try {
      const data = await apiJson('/api/v1/downloads/generate', {
        method: 'POST',
        upgradeOnLocked: true,
        body: {
          userId: uid,
          ...payload
        }
      });
      const file = data.file;
      if (file && uid === resolveCurrentUserId() && !isGuestMode()) {
        if (dlState.userId !== uid) dlState.files = [];
        dlState.userId = uid;
        dlState.files = [file, ...dlState.files.filter(x => x.fileId !== file.fileId)];
        updateHeaderBadge();
        if (await triggerBrowserDownload(file.downloadUrl, file.fileName)) showDownloadSuccessBanner(file);
        if (!$('downloadsCenterModalBackdrop')?.classList.contains('hidden')) {
          markDownloadsSeen();
          renderDownloadsList();
        }
      }
      return data;
    } catch (err) {
      if (!err.membershipLocked) alert(`生成 Word (.docx) 失败：${err.message}`);
      throw err;
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origText;
      }
    }
  }

  function bindGlobalUi() {
    $('globalDownloadsCenterBtn')?.addEventListener('click', openModal);
    $('downloadsCenterCloseBtn')?.addEventListener('click', closeModal);
    $('guestLockCloseBtn')?.addEventListener('click', closeGuestLockModal);
    $('guestLockConfirmBtn')?.addEventListener('click', closeGuestLockModal);
    $('guestLockOpenAuthBtn')?.addEventListener('click', () => {
      closeGuestLockModal();
      window.MingshiV2App?.openLogin();
    });
    $('guestLockModalBackdrop')?.addEventListener('click', ev => {
      if (ev.target && ev.target.id === 'guestLockModalBackdrop') closeGuestLockModal();
    });
    $('downloadsCenterRefreshBtn')?.addEventListener('click', () => {
      refreshList({ silent: false }).then(renderDownloadsList);
      loadKickoffOptions();
    });
    $('downloadsKickoffForm')?.addEventListener('submit', event => {
      event.preventDefault();
      const select = $('downloadsKickoffLesson');
      const selection = select.dataset.owner === resolveCurrentUserId() ? kickoffOptions[select.value] : null;
      if (!selection || $('downloadsKickoffExport').disabled) return;
      const { studentId, subjectKey, lessonId } = selection;
      exportDocx({ docType: KICKOFF_TYPE, studentId, subjectKey, lessonId }, {
        triggerBtn: $('downloadsKickoffExport')
      }).catch(() => {});
    });
    $('globalDownloadBannerOpenBtn')?.addEventListener('click', () => {
      $('globalDownloadBanner')?.classList.add('hidden');
      openModal();
    });
    $('globalDownloadBannerCloseBtn')?.addEventListener('click', () => {
      $('globalDownloadBanner')?.classList.add('hidden');
    });

    $('downloadsCenterModalBackdrop')?.addEventListener('click', ev => {
      if (ev.target.id === 'downloadsCenterModalBackdrop') {
        closeModal();
        return;
      }
      const filterBtn = ev.target.closest('[data-dl-filter]');
      if (filterBtn) {
        dlState.filter = filterBtn.dataset.dlFilter || 'all';
        renderDownloadsList();
        return;
      }
      const compBtn = ev.target.closest('[data-dl-compendium]');
      if (compBtn) {
        const docType = compBtn.dataset.dlCompendium;
        if (docType) {
          exportDocx({ docType }, { triggerBtn: compBtn, loadingText: '正在导出...' }).catch(() => {});
        }
        return;
      }
      const delBtn = ev.target.closest('[data-dl-delete]');
      if (delBtn) {
        deleteFile(delBtn.dataset.dlDelete, delBtn);
      }
      const locked=ev.target.closest('[data-dl-request]');
      if(locked){
        const f=dlState.files.find(f=>f.fileId===locked.dataset.dlRequest);
        if(f)triggerBrowserDownload('/api/v1/downloads/file/'+encodeURIComponent(f.fileId),f.fileName).catch(err=>window.MingshiV2App?.toast?.(err.message,'warn'));
        return;
      }
      const link = ev.target.closest('[data-dl-download]');
      if (link) {
        ev.preventDefault();
        triggerBrowserDownload(link.href, link.download).catch(error => {
          if (window.MingshiV2App?.toast) window.MingshiV2App.toast(error.message, 'warn');
          else alert(error.message);
        });
      }
    });

    refreshList({ silent: true });
  }

  window.MingshiDownloads = {
    resolveCurrentUserId,
    isGuestMode,
    guardGuestExport,
    showGuestLockModal,
    closeGuestLockModal,
    GUEST_EXPORT_LOCK_MSG,
    refreshList,
    updateHeaderBadge,
    openModal,
    closeModal,
    exportDocx,
    triggerBrowserDownload,
    isWechatBrowser,
    showWechatDownloadGuide,
    showDownloadSuccessBanner
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalUi);
  } else {
    bindGlobalUi();
  }
})();
