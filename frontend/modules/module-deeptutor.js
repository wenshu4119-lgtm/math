(function () {
  'use strict';

  const app = () => window.MingshiV2App;
  const api = () => window.MingshiV2Api;
  const account = () => app()?.getSession();
  const assets = '/public/modules/deeptutor-qa.js?v=sha256-e4dac8598b8b5d2170bc';
  const staffMounts = new WeakMap();
  let workspace = null;
  let nextContext;

  function isStudent() {
    return account()?.role === 'student';
  }

  function open(context) {
    if (account() && !isStudent()) return app()?.toast('深度答疑由学员发起。', 'warn');
    if (context) {
      const { stage, questionText, questionOptions, ...location } = context;
      const options = (Array.isArray(questionOptions) ? questionOptions : []).flatMap((option, index) => {
        if (typeof option !== 'string' || !option.trim()) return [];
        const label = String.fromCharCode(65 + index);
        return [/^[A-Z][.．、:：)）\s]/u.test(option) ? option : label + '. ' + option];
      });
      nextContext = { ...location, stage: stage === 'art_culture' ? 'senior' : stage,
        ...(stage === 'art_culture' ? { paperTrack: 'art' } : {}),
        questionText: [questionText, ...options].filter(Boolean).join('\n') };
    }
    app()?.navigateModule('deeptutor', { focusQuestion: Boolean(context) });
  }

  function unmount() {
    const current = workspace;
    workspace = null;
    current?.view?.destroy();
    current?.host.remove();
  }

  async function syncProgress(current, session, turn, result) {
    const store = window.MingshiV2Store;
    if (account()?.studentId !== current.owner) return;
    const stage = turn.practice?.stage || session.stage;
    try {
      const stats = result.progress || await api().requestJson('/api/qbank/stats?' + new URLSearchParams({ stage }));
      if (account()?.studentId === current.owner) store.syncQbankProgress(stats);
    } catch {
      // The practice result was already saved. The next progress refresh will read it from D1.
    }
  }

  function render(root, state) {
    const context = nextContext;
    nextContext = undefined;
    const owner = account()?.studentId;
    const access = account()?.membershipStatus;
    if (workspace?.root === root && workspace.owner === owner && workspace.access === access) {
      if (context) {
        workspace.context = context;
        workspace.focusQuestion = true;
        workspace.view?.setContext(context);
      }
      return;
    }
    unmount();
    const host = document.createElement('div');
    root.replaceChildren(host);
    host.textContent = '正在打开深度答疑…';
    const current = {
      root, host, owner, access, focusQuestion: Boolean(context), context: context || {
        stage: state.stage === 'junior' ? 'junior' : 'senior',
        subjectKey: state.selectedSubject,
        ...(state.stage === 'art_culture' ? { paperTrack: 'art' } : {})
      }
    };
    workspace = current;
    import(assets).then(({ mountDeepTutorQA }) => {
      if (workspace !== current || !host.isConnected || (account() && !isStudent())) return;
      current.view = mountDeepTutorQA(host, { context: current.context, api: api(),
        onLogin: () => app()?.openLogin(),
        onUpgrade: data => app()?.openMembership({ feature: 'DeepTutor 深度答疑', message: data.message,
          trackBand: data.upgrade?.trackBand }),
        onProgress: ({ session, turn, result }) => syncProgress(current, session, turn, result) });
      if (current.focusQuestion) host.querySelector('textarea')?.focus({ preventScroll: true });
    }).catch(() => {
      if (workspace === current) host.textContent = '深度答疑暂时无法打开，请刷新后重试。';
    });
  }

  function renderHotspots(root, studentId) {
    const actor = account();
    if (!root || !studentId || !['teacher', 'admin'].includes(actor?.role)) return;
    const owner = actor.accountId || actor.studentId;
    const previous = staffMounts.get(root);
    if (previous?.studentId === studentId && previous.owner === owner) return;
    previous?.view?.destroy();
    const current = { studentId, owner };
    staffMounts.set(root, current);
    import(assets).then(({ mountDeepTutorHotspots }) => {
      const active = account();
      if (staffMounts.get(root) !== current || !root.isConnected || (active?.accountId || active?.studentId) !== owner) return;
      current.view = mountDeepTutorHotspots(root, { studentId, api: api() });
    }).catch(() => {
      if (staffMounts.get(root) === current && root.isConnected) root.textContent = '卡壳提问暂时无法读取。';
    });
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleDeepTutor = { isStudent, open, render, unmount, renderHotspots };
})();
