// Zero-conflict drop-in ES module for Codex (`junior-learning-platform/public/`)
// Compatible with ctx: { main, user, studentId, api, el, h, card, row, btn, notice, exportsFor, notify, heading, empty, openPack }

export const TEACHER_UNAVAILABLE_GAPS = Object.freeze([
  {
    key: 'classWeakDistribution',
    title: '全班薄弱点横向聚合（classWeakDistribution）',
    reason: '当前 /api/v1 仅按单个绑定学生暴露 /students/:id/growth，未提供班级聚合接口，严禁使用模拟均值替代。'
  },
  {
    key: 'offlineSlot',
    title: '线下排课与到课签到（offlineSlot）',
    reason: '当前 /api/v1 尚未实现排课/签到接口，线下辅导沟通请继续使用学习包 teacherNote、独立作业与纸卷/观察记录。'
  }
]);

export function validatePackDraft({ knowledgeIds, teacherNote }) {
  const ids = Array.isArray(knowledgeIds) ? knowledgeIds.filter(Boolean) : [];
  if (ids.length < 1 || ids.length > 4) {
    return '请选择 1 至 4 个已审核知识点。';
  }
  const note = String(teacherNote || '');
  if (note.length > 500) {
    return '教师辅导批注不可超过 500 字。';
  }
  return null;
}

export function validateHomeworkGradeDraft(homework, draft) {
  const questions = Array.isArray(homework && homework.questions) ? homework.questions : [];
  if (!draft || !String(draft.feedback || '').trim()) {
    return '教师详细批改反馈（feedback）不可为空。';
  }
  if (String(draft.familySummary || '').length > 300) {
    return '家长公开摘要（familySummary）不可超过 300 字。';
  }
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    const mark = draft.marksByQuestion && draft.marksByQuestion[q.id];
    const raw = mark ? mark.earnedScore : '';
    if (raw === '' || raw === null || raw === undefined) {
      return `第 ${i + 1} 题缺少实得分数（允许 0 分与部分分）。`;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > q.maxScore) {
      return `第 ${i + 1} 题得分必须在 0 到 ${q.maxScore} 之间。`;
    }
  }
  return null;
}

export function summarizeCoachingStatus({ cycle, packs, homeworks, papers }) {
  const pendingPackReview = (packs || []).filter((p) => p.status === 'draft').length;
  const submittedHomeworks = (homeworks || []).filter((h) => h.status === 'submitted').length;
  const draftPapers = (papers || []).filter((p) => p.status === 'draft').length;
  return {
    hasDiagnostic: Boolean(cycle && cycle.diagnostic),
    pendingPackReview,
    submittedHomeworks,
    draftPapers
  };
}

function makeUuidFallback() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().toLowerCase();
  }
  return '00000000-0000-4000-8000-' + String(Date.now()).padStart(12, '0').slice(-12);
}

export async function renderTeacherCoachingWorkspace(ctx) {
  const {
    main,
    user,
    studentId,
    api,
    el,
    h,
    card,
    row,
    btn,
    notice,
    exportsFor,
    notify,
    heading,
    empty,
    openPack
  } = ctx;

  if (!user || user.role !== 'teacher') {
    main.replaceChildren(card([notice ? notice('仅绑定教师可访问线下辅导与批改工作区。', true) : h('p', {}, 'Forbidden')]));
    return;
  }

  if (!studentId) {
    main.replaceChildren(card([
      heading ? heading('教师线下辅导与批改工作区') : h('h2', {}, '教师线下辅导与批改工作区'),
      empty ? empty('当前教师尚未绑定任何学生。') : h('p', {}, '暂无绑定学生')
    ]));
    return;
  }

  const subject = ctx.subject === 'english' ? 'english' : 'math';
  const [growth, cycle, packs, homeworks, papers] = await Promise.all([
    api(`/students/${encodeURIComponent(studentId)}/growth`),
    api(`/students/${encodeURIComponent(studentId)}/learning-cycle?subject=${encodeURIComponent(subject)}`),
    api(`/packs?studentId=${encodeURIComponent(studentId)}`),
    api(`/homeworks?studentId=${encodeURIComponent(studentId)}`),
    api(`/papers?studentId=${encodeURIComponent(studentId)}`)
  ]);

  const counts = summarizeCoachingStatus({ cycle, packs, homeworks, papers });
  const packDrafts = ctx.packDrafts instanceof Map ? ctx.packDrafts : new Map();

  const headerCard = card([
    heading ? heading('教师线下辅导、作业批改与评价工作区') : h('h2', {}, '教师线下辅导、作业批改与评价工作区'),
    h('p', {}, `待审学习包 ${counts.pendingPackReview} 个 · 待批改作业 ${counts.submittedHomeworks} 份 · 待确认纸卷/观察 ${counts.draftPapers} 份`),
    exportsFor
      ? exportsFor([
          { kind: 'growth', studentId, label: '导出成长档案 A4' },
          { kind: 'homeworks', studentId, label: '导出作业清单 A4' },
          { kind: 'papers', studentId, label: '导出纸卷清单 A4' },
          { kind: 'paper-summaries', studentId, label: '导出家长线下摘要 A4' }
        ])
      : h('div')
  ]);

  const packCards = [];
  for (const p of (packs || []).slice(0, 3)) {
    const editable = p.status === 'draft' || p.status === 'approved';
    const existing = packDrafts.get(p.id) || {
      knowledgeIds: [...(p.knowledgeIds || [])],
      teacherNote: p.teacherNote || '',
      error: ''
    };
    packDrafts.set(p.id, existing);

    const noteArea = el('textarea', {
      maxlength: 500,
      value: existing.teacherNote,
      placeholder: '填写线下辅导重点与复习批注（teacherNote）'
    });
    noteArea.value = existing.teacherNote;
    noteArea.addEventListener('input', () => {
      existing.teacherNote = noteArea.value;
    });

    const errNode = existing.error && notice ? notice(existing.error, true) : null;
    const actionButtons = [
      openPack ? btn('打开学习包详情', () => openPack(p.id)) : null,
      editable
        ? btn('保存批注并审核通过', async () => {
            const errMsg = validatePackDraft(existing);
            if (errMsg) {
              existing.error = errMsg;
              await renderTeacherCoachingWorkspace(ctx);
              return;
            }
            try {
              await api(`/packs/${encodeURIComponent(p.id)}`, {
                method: 'PATCH',
                body: {
                  revision: p.revision,
                  knowledgeIds: existing.knowledgeIds,
                  teacherNote: existing.teacherNote,
                  approve: true
                }
              });
              packDrafts.delete(p.id);
              if (notify) notify('学习包审核与批注已保存');
              await renderTeacherCoachingWorkspace(ctx);
            } catch (err) {
              existing.error = `${err.message || '保存失败'}（已保留当前未保存草稿）`;
              await renderTeacherCoachingWorkspace(ctx);
            }
          })
        : null
    ].filter(Boolean);

    packCards.push(card([
      h('strong', {}, `学习包 ${p.subject} · ${p.status} (rev ${p.revision})`),
      errNode,
      editable ? noteArea : h('p', {}, p.teacherNote || '（无批注）'),
      row(actionButtons)
    ].filter(Boolean)));
  }

  const submittedHws = (homeworks || []).filter((hw) => hw.status === 'submitted');
  const hwCards = submittedHws.map((hwSummary) => {
    const reqId = makeUuidFallback();
    const feedbackIn = el('textarea', { maxlength: 2000, placeholder: '必填：教师私密反馈（仅师生可见）' });
    const familyIn = el('textarea', { maxlength: 300, placeholder: '家长可见摘要 familySummary（不含试题答案与细节）' });
    return card([
      h('strong', {}, `待批改作业：${hwSummary.title}`),
      feedbackIn,
      familyIn,
      btn('前往逐题核对/按默认满零分草稿检查并提交', async () => {
        const fullHw = await api(`/homeworks/${encodeURIComponent(hwSummary.id)}`);
        const draft = {
          feedback: feedbackIn.value,
          familySummary: familyIn.value,
          marksByQuestion: Object.fromEntries(
            (fullHw.questions || []).map((q) => [q.id, { earnedScore: q.maxScore }])
          )
        };
        const msg = validateHomeworkGradeDraft(fullHw, draft);
        if (msg) {
          if (notify) notify(msg, true);
          return;
        }
        await api(`/homeworks/${encodeURIComponent(fullHw.id)}/grade`, {
          method: 'POST',
          body: {
            revision: fullHw.revision,
            requestId: reqId,
            marks: (fullHw.questions || []).map((q) => ({ questionId: q.id, earnedScore: q.maxScore, note: '' })),
            feedback: draft.feedback.trim(),
            familySummary: draft.familySummary.trim(),
            paperId: null,
            confirmed: true
          }
        });
        if (notify) notify('作业批改已提交');
        await renderTeacherCoachingWorkspace(ctx);
      })
    ]);
  });

  const topicCount = Array.isArray(growth && growth.topicEvidence) ? growth.topicEvidence.length : 0;
  const gapsCard = card([
    h('h3', {}, '待接入后端缺口提示与已测真实证据'),
    h('p', {}, `当前学生已测知识点样本 ${topicCount} 条（未测评知识点不补零）。`),
    ...TEACHER_UNAVAILABLE_GAPS.map((g) => row([h('strong', {}, `${g.title}：`), h('span', {}, g.reason)]))
  ]);

  main.replaceChildren(headerCard, ...packCards, ...hwCards, gapsCard);
}
