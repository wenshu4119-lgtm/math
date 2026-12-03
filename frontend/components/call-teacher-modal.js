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
              <span class="v2-badge red">🙋 待面授攻坚红灯 · 呼叫老师讲解</span>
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
            <button type="button" class="v2-btn v2-btn-primary" id="v2CallTeacherSubmitBtn">🙋 确认呼叫老师讲解</button>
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
