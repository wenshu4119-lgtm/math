(() => {
  'use strict';

  const NOTE = '/api/v1/content/pitfall-note';
  const REPORT = '/api/v1/content/errata';
  const QUEUE = '/api/admin/content-errata';
  const SUBJECTS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物',
    politics: '政治', hist: '历史', geo: '地理' };
  const ROLES = { student: '学员', teacher: '授课老师', parent: '家长' };
  const ISSUES = ['公式/排版异常', '答案或解析疑问', '图解显示问题', '其他建议'];
  const api = () => window.MingshiV2Api;

  async function requestJson(path, options = {}) {
    if (api()) return api().requestJson(path, options);
    const { method = 'GET', body } = options;
    const response = await fetch(path, { method, credentials: 'same-origin',
      signal: AbortSignal.timeout(12000),
      ...(body ? { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } } : {}) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || '服务暂不可用，请稍后重试。');
    return result;
  }

  function el(tag, text, classes) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (classes) element.className = classes;
    return element;
  }

  function button(text, type = 'button') {
    const control = el('button', text, 'content-feedback-button');
    control.type = type;
    return control;
  }

  function status() {
    const element = el('span', '', 'content-feedback-status');
    element.setAttribute('role', 'status');
    return element;
  }

  function label(title, input) {
    const element = el('label', title, 'content-feedback-field');
    element.append(input);
    return element;
  }

  function loginLink(message, href = 'https://mrxu.uk/login') {
    const link = el('a', message);
    link.href = href;
    return link;
  }

  async function mountNote(section, target, account) {
    const heading = el('h3', '📝 个人避坑微笔记');
    if (!account.premium) {
      const description = el('p');
      description.append(loginLink('激活学习权益后记录个人避坑笔记', '/student'));
      section.append(heading, description);
      return;
    }
    const note = el('textarea');
    note.rows = 3;
    note.maxLength = 2000;
    note.placeholder = '记录容易漏看的一条条件、一个口诀或解题提醒';
    note.setAttribute('aria-label', '个人避坑微笔记');
    note.disabled = true;
    const save = button('保存笔记');
    save.disabled = true;
    const message = status();
    message.textContent = '正在读取笔记…';
    const actions = el('div', '', 'content-feedback-row');
    actions.append(save, message);
    section.append(heading, note, actions);
    let saved = '';
    let saving = false;
    let pending;
    const owner = { ...target, ownerId: account.studentId };

    async function persist() {
      if (note.disabled) return;
      pending = note.value.trim();
      if (saving || pending === saved) return;
      saving = true;
      while (pending !== saved) {
        const noteText = pending;
        message.textContent = '正在保存…';
        try {
          const { note: result } = await requestJson(NOTE, { method: 'PUT', body: { ...owner, noteText } });
          saved = result?.text || '';
          if (pending === noteText) pending = saved;
          message.textContent = saved ? '已保存' : '已清空笔记';
        } catch (error) {
          message.textContent = error.message || '笔记保存失败，请重试。';
          break;
        }
      }
      saving = false;
    }

    save.addEventListener('click', persist);
    note.addEventListener('blur', persist);
    section.closest('dialog')?.addEventListener('close', persist, { once: true });
    try {
      const { note: original } = await requestJson(NOTE + '?' + new URLSearchParams(owner));
      saved = original?.text || '';
      note.value = saved;
      note.disabled = false;
      save.disabled = false;
      message.textContent = '';
    } catch (error) {
      message.textContent = error.message;
    }
  }

  function mountReport(section, target, account) {
    const details = el('details', '', 'content-feedback-report');
    details.append(el('summary', '⚑ 反馈/纠错'));
    section.append(details);
    if (!account || account.trial || !Object.hasOwn(ROLES, account.role)) {
      if (account?.role === 'admin') details.hidden = true;
      else details.append(loginLink('登录后提交内容反馈'));
      return;
    }
    const form = el('form', '', 'content-feedback-form');
    const issue = el('select');
    for (const value of ISSUES) issue.append(new Option(value, value));
    const description = el('textarea');
    description.rows = 2;
    description.maxLength = 1200;
    description.placeholder = '可补充具体位置和遇到的问题';
    const submit = button('提交反馈', 'submit');
    const message = status();
    const actions = el('div', '', 'content-feedback-row');
    actions.append(submit, message);
    form.append(label('问题类型', issue), label('补充说明', description), actions);
    details.append(form);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      message.textContent = '正在提交…';
      try {
        await requestJson(REPORT, { method: 'POST', body: {
          ...target, reporterAccountId: account.accountId, issueType: issue.value, description: description.value
        } });
        form.replaceChildren(message);
        message.textContent = '反馈已提交，教研会核对这条内容。';
      } catch (error) {
        message.textContent = error.message || '暂时无法提交，请重试。';
        submit.disabled = false;
      }
    });
  }

  function mount(container, { type, id }) {
    if (!container || !['card', 'question'].includes(type) || !id) return;
    const targetKey = `${type}/${id}`;
    const previous = container.querySelector(':scope > [data-content-feedback]');
    if (previous?.dataset.contentFeedback === targetKey) return;
    previous?.remove();
    const section = el('section', '', 'content-feedback');
    section.dataset.contentFeedback = targetKey;
    container.append(section);
    const target = { targetType: type, targetId: id };
    const draw = account => {
      if (!section.isConnected) return;
      if (account?.role === 'student' && !account.trial) void mountNote(section, target, account);
      mountReport(section, target, account);
    };
    const local = api()?.getSessionAuth();
    if (local) draw(local);
    else requestJson('/api/auth/session').then(draw, () => draw(null));
  }

  function mountExport(container, { studentId, subjects = Object.keys(SUBJECTS) } = {}) {
    const account = api()?.getSessionAuth();
    if (!container || !account || account.trial ||
        ((!studentId || account.role !== 'teacher') && (account.role !== 'student' || !account.premium))) return;
    const row = el('div', '', 'content-feedback-row');
    const select = el('select');
    select.append(new Option('全部学科', ''));
    for (const key of new Set(subjects)) {
      if (Object.hasOwn(SUBJECTS, key)) select.append(new Option(SUBJECTS[key], key));
    }
    select.setAttribute('aria-label', '避坑手册学科');
    const download = button('📥 导出《考前个人避坑手册》(.docx)');
    const message = status();
    row.append(select, download, message);
    container.replaceChildren(row);
    download.addEventListener('click', async () => {
      download.disabled = true;
      message.textContent = '正在生成手册…';
      const subjectKey = select.value;
      const path = studentId ? '/api/teacher/pitfall-handbook/docx' : '/api/v1/content/pitfall-handbook/docx';
      try {
        await api().downloadBinaryDocx(path, {
          method: 'POST', body: { subjectKey, ...(studentId ? { studentId } : {}) },
          fileName: `考前个人避坑手册${subjectKey ? '-' + SUBJECTS[subjectKey] : ''}.docx`
        });
        message.textContent = '手册已下载';
        window.dispatchEvent?.(new Event('mrxu-workbench-update'));
      } catch (error) {
        message.textContent = error.message || '手册导出失败，请重试。';
      } finally {
        download.disabled = false;
      }
    });
  }

  function mountAdmin(opener) {
    if (!opener || opener.dataset.errataMounted) return;
    opener.dataset.errataMounted = '1';
    const badge = opener.querySelector('span');
    api().requestJson(QUEUE + '?countOnly=1').then(({ pendingCount }) => {
      badge.textContent = pendingCount;
    }).catch(() => { badge.textContent = '—'; });
    opener.addEventListener('click', () => {
      const dialog = el('dialog', '', 'workbench-drawer content-feedback-queue');
      dialog.dataset.wyjDrawer = '';
      dialog.setAttribute('aria-label', '教研内容勘误待处理');
      const header = el('header', '', 'workbench-page-head');
      const close = button('关闭');
      close.autofocus = true;
      header.append(el('h2', '教研内容勘误待处理'), close);
      const content = el('div', '', 'content-feedback-queue-body');
      dialog.append(header, content);
      document.body.append(dialog);
      function closeDrawer() {
        if (window.WYJMotion) window.WYJMotion.closeDrawer(dialog);
        else dialog.close();
      }
      close.addEventListener('click', closeDrawer);
      dialog.addEventListener('close', () => dialog.remove(), { once: true });
      if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
      else dialog.showModal();

      async function load(nextOffset = 0) {
        const message = status();
        message.textContent = '正在读取待处理勘误…';
        content.replaceChildren(message);
        try {
          const { reports, pendingCount, offset, pageSize } = await api().requestJson(QUEUE + '?' + new URLSearchParams({ offset: nextOffset }));
          badge.textContent = pendingCount;
          if (!reports.length) {
            message.textContent = '当前没有待处理勘误。';
            return;
          }
          message.textContent = `待处理 ${pendingCount} 条`;
          for (const report of reports) {
            const card = el('article', '', 'content-feedback-queue-item');
            const kind = report.type === 'question' ? '题目' : '知识卡';
            const timestamp = new Date(report.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
            card.append(el('h3', `${kind} ${report.title || report.targetId}`),
              el('p', [report.issueType, ROLES[report.reporterRole], timestamp].join(' · ')));
            if (report.description) card.append(el('p', report.description, 'content-feedback-description'));
            const actions = el('div', '', 'content-feedback-row');
            const locate = button('打开对应内容');
            const resolve = button('标记已处理');
            const result = status();
            actions.append(locate, resolve, result);
            locate.addEventListener('click', () => {
              if (!window.CommandPalette) {
                const params = new URLSearchParams({ band: report.stage, sub: report.subjectKey || '', node: report.nodeId || '',
                  [report.type === 'question' ? 'qid' : 'card']: report.targetId });
                location.assign(`/${report.type === 'question' ? 'qbank' : 'knowledge'}?${params}`);
                return;
              }
              closeDrawer();
              window.CommandPalette.openDetail({ type: report.type, id: report.targetId, band: report.stage,
                subject: report.subjectKey, node: report.nodeId }, { sync: false });
            });
            resolve.addEventListener('click', async () => {
              resolve.disabled = true;
              try {
                await api().requestJson(QUEUE + '/resolve', { method: 'POST', body: { id: report.id } });
                void load(offset);
              } catch (error) {
                result.textContent = error.message;
                resolve.disabled = false;
              }
            });
            card.append(actions);
            content.append(card);
          }
          const next = button('下一页');
          const previous = button('上一页');
          next.disabled = offset + pageSize >= pendingCount;
          previous.disabled = offset === 0;
          next.addEventListener('click', () => load(offset + pageSize));
          previous.addEventListener('click', () => load(offset - pageSize));
          if (pendingCount > pageSize) {
            const pages = el('div', '', 'content-feedback-row');
            pages.append(previous, next);
            content.append(pages);
          }
        } catch (error) {
          message.textContent = error.message || '勘误队列暂时无法读取。';
        }
      }
      void load();
    });
  }

  window.ContentFeedback = { mount, mountExport, mountAdmin };
})();
