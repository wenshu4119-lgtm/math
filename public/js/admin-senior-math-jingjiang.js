const apiRoot = '/api/admin/senior-math-jingjiang';
const mathRoot = '/public/vendor/katex-0.19.1';
const pageSize = 48;
const exerciseTypes = { single: '单项选择题', multiple: '多项选择题', fill: '填空题', subjective: '解答题', judge: '判断题' };
let mathReady;
let stylesReady;

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) node.setAttribute(key, String(value));
  }
  node.append(...children.flat());
  return node;
}

function style(href) {
  return new Promise((resolve, reject) => {
    const link = element('link', { rel: 'stylesheet', href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => { link.remove(); reject(new Error('样式加载失败')); }, { once: true });
    document.head.append(link);
  });
}

function loadMath() {
  mathReady ||= Promise.all([style(`${mathRoot}/katex.min.css`), import(`${mathRoot}/katex.min.js`)])
    .then(([, katex]) => katex.default).catch(error => { mathReady = null; throw error; });
  return mathReady;
}

function button(label, action, options = {}) {
  const node = element('button', { type: 'button', ...options }, label);
  if (action) node.addEventListener('click', action);
  return node;
}

function progressStatus(progress) {
  if (progress?.lastCorrect === false || progress?.lastCorrect === 0) return ['wrong', '待重练'];
  if (progress?.lastCorrect === true || progress?.lastCorrect === 1) return ['correct', '已答对'];
  if (Number(progress?.attemptCount) > 0) return ['attempted', '已作答'];
  return ['fresh', '未作答'];
}

function answerKind(type, options) {
  const value = String(type || '').toLowerCase();
  if (value.includes('多选') || /multiple|multiple_choice|multiple-choice|multi/.test(value)) return 'multiple';
  if (value.includes('判断') || /judge|true_false|boolean/.test(value)) return 'judge';
  if (Array.isArray(options) && options.length) return 'single';
  if (value.includes('填空') || /fill|blank/.test(value)) return 'fill';
  return 'subjective';
}

function formulaSource(value) {
  const text = String(value ?? '').trim();
  for (const [open, close] of [['$$', '$$'], ['\\[', '\\]'], ['\\(', '\\)'], ['$', '$']]) {
    if (text.startsWith(open) && text.endsWith(close) && text.length >= open.length + close.length) {
      return { latex: text.slice(open.length, -close.length), display: open === '$$' || open === '\\[' };
    }
  }
  return { latex: text, display: false };
}

function appShell(close) {
  const documentList = element('div', { class: 'jm-document-list' });
  const documentSearch = element('input', { type: 'search', placeholder: '搜索讲义原名', 'aria-label': '搜索讲义原名' });
  const browser = element('section', { class: 'jm-browser', 'aria-label': '讲义目录' },
    element('div', { class: 'jm-browser-header' }, element('h2', {}, '讲义目录'), documentSearch), documentList);
  const exercise = element('section', { class: 'jm-exercise', 'aria-label': '题目与讲解' });
  const pager = element('div', { class: 'jm-pager', 'aria-label': '题目分页' });
  const questionList = element('div', { class: 'jm-questions' });
  const topic = element('h2', { class: 'jm-topic' }, '题目');
  const wrongToggle = button('我的错题', null, { class: 'jm-secondary', 'aria-pressed': 'false' });
  const questionBrowser = element('section', { class: 'jm-question-browser', 'aria-label': '题目导航' },
    element('div', { class: 'jm-question-header' }, topic, wrongToggle), questionList, pager);
  const error = element('p', { class: 'jm-error', role: 'alert', hidden: '' });
  const page = element('div', { class: 'jm-workspace' },
    element('header', { class: 'jm-title' }, element('div', {}, element('p', { class: 'jm-crumb' }, '教务工作台 / 高中数学'), element('h1', {}, '高中数学精品 · 内容预览')),
      button('返回教务工作台', close, { class: 'jm-secondary' })), error,
    element('div', { class: 'jm-layout' }, browser,
      element('div', { class: 'jm-main' }, questionBrowser, exercise)));
  return { documentList, documentSearch, exercise, pager, questionList, topic, wrongToggle, error, page };
}

export function mountSeniorMathJingjiang(host, { api, close, addAfter }) {
  const ui = appShell(close);
  const lifecycle = new AbortController();
  let listing, reading;
  let documents = [];
  let runId = '';
  let documentId = '';
  let questions = [];
  let question = null;
  let courseMode = 'student';
  let wrongOnly = false;
  let currentPage = 1;
  let total = 0;
  let isSubmitting = false;
  let submission;
  let lastAnswer;
  let renderedAssets = new Set();
  let renderedAssetEpoch = 0;
  host.replaceChildren(ui.page);

  function live() {
    return host.isConnected && !lifecycle.signal.aborted && api.isLoggedIn() && api.getRole() === 'admin';
  }

  function request(path, options = {}) {
    return api.requestJson(apiRoot + path, {
      cache: 'no-store', upgradeOnLocked: false, signal: lifecycle.signal, ...options
    });
  }

  function clearAssets() {
    renderedAssetEpoch++;
    for (const url of renderedAssets) URL.revokeObjectURL(url);
    renderedAssets.clear();
  }

  function errorMessage(error, fallback) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    ui.error.hidden = false;
    ui.error.textContent = error?.status === 401 || error?.status === 403
      ? '当前管理员会话不可用，请返回教务工作台重新登录。'
      : error?.message || fallback;
  }

  function resetError() {
    ui.error.hidden = true;
    ui.error.textContent = '';
  }

  function addFormula(parent, source, display, katex) {
    const { latex, display: wrappedDisplay } = formulaSource(source);
    if (!latex) return;
    const formula = element('span', { class: display || wrappedDisplay ? 'jm-math jm-math-display' : 'jm-math' });
    try {
      if (!katex) throw new Error('KaTeX unavailable');
      katex.render(latex, formula, { displayMode: Boolean(display || wrappedDisplay), throwOnError: true, trust: false, maxExpand: 500 });
    } catch {
      formula.classList.add('jm-formula-unrendered');
      formula.textContent = latex;
      formula.title = '保留原公式';
    }
    parent.append(formula);
  }

  function addText(parent, value, katex) {
    const text = String(value ?? '');
    const pieces = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|(?<!\\)\$[^$\n]+?(?<!\\)\$)/u);
    pieces.forEach((part, index) => {
      if (index % 2) addFormula(parent, part, false, katex);
      else if (part) parent.append(document.createTextNode(part));
    });
  }

  function addImage(parent, run, signal) {
    const epoch = renderedAssetEpoch;
    const wrapper = element('span', { class: run.inline ? 'jm-source-image jm-source-image-inline' : 'jm-source-image' });
    const image = element('img', { alt: run.alt || '原题配图或公式', decoding: 'async' });
    const message = element('span', { class: 'jm-small' }, '正在载入原图…');
    wrapper.append(message);
    parent.append(wrapper);
    let url;
    try { url = new URL(run.url, window.location.origin); } catch { /* invalid source */ }
    if (!url || url.origin !== window.location.origin || !url.pathname.startsWith(`${apiRoot}/assets/`)) {
      message.textContent = '原图待核对';
      return;
    }
    const code = api.getAccessCode?.();
    const headers = code ? { 'X-Paper-Access-Code': code } : undefined;
    const retry = element('button', { type:'button', class:'v2-btn v2-btn-sm' }, '重新加载原图');
    function load() {
      wrapper.replaceChildren(message);
      message.textContent = '正在载入原图…';
      const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(15000)]);
      fetch(url, { headers, credentials: code ? 'omit' : 'same-origin', redirect: 'error', cache: 'no-store', signal:requestSignal })
      .then(response => {
        if (!response.ok || !/^image\/(?:png|jpeg|gif|webp|bmp)(?:;|$)/iu.test(response.headers.get('Content-Type') || '')) {
          throw Object.assign(new Error('Invalid image'), { status:response.status });
        }
        return response.blob();
      }).then(async blob => {
        if (!live() || signal.aborted || epoch !== renderedAssetEpoch || !wrapper.isConnected) return;
        const objectUrl = URL.createObjectURL(blob);
        renderedAssets.add(objectUrl);
        image.src = objectUrl;
        try { await image.decode(); }
        catch (error) {
          renderedAssets.delete(objectUrl);
          URL.revokeObjectURL(objectUrl);
          throw error;
        }
        if (!live() || signal.aborted || epoch !== renderedAssetEpoch || !wrapper.isConnected) return;
        if (Number(run.width) > 0) image.width = Math.min(1000, Number(run.width));
        wrapper.replaceChildren(image);
      }).catch(error => {
        if (!live() || signal.aborted || epoch !== renderedAssetEpoch || !wrapper.isConnected) return;
        message.textContent = error.status === 404 ? '原图不存在' : [401,403].includes(error.status) ? '请核对登录及权限' :
          requestSignal.aborted ? '原图载入超时' : error.name === 'EncodingError' ? '原图无法解码' : '原图暂时无法载入';
        wrapper.replaceChildren(message, retry);
      });
    }
    retry.addEventListener('click', load);
    load();
  }

  function addTable(parent, run, katex, signal) {
    if (!Array.isArray(run.rows) || !run.rows.length) return;
    const wrapper = element('div', { class: 'jm-source-table', tabindex: '0', role: 'region', 'aria-label': '原文表格' });
    const table = element('table');
    const body = element('tbody');
    table.append(body);
    wrapper.append(table);
    parent.append(wrapper);
    let previousMerges = new Map();
    for (const sourceRow of run.rows) {
      const cells = Array.isArray(sourceRow) ? sourceRow : sourceRow?.cells;
      if (!Array.isArray(cells)) continue;
      const row = element('tr');
      const currentMerges = new Map();
      let column = 0;
      for (const sourceCell of cells) {
        const cell = sourceCell || {};
        const span = Math.min(200, Math.max(1, Math.trunc(Number(cell.colspan) || 1)));
        const content = cell.runs ?? cell.content;
        const above = previousMerges.get(column);
        if (cell.vmerge === 'continue' && above?.colSpan === span) {
          above.rowSpan++;
          const continuation = element('span', { class: 'jm-table-continuation' });
          addRich(continuation, content, katex, signal);
          if (continuation.childNodes.length) above.append(continuation);
          currentMerges.set(column, above);
        } else {
          const entry = element('td', span > 1 ? { colspan: span } : {});
          row.append(entry);
          addRich(entry, content, katex, signal);
          if (cell.vmerge === 'restart' || cell.vmerge === 'continue') currentMerges.set(column, entry);
        }
        column += span;
      }
      body.append(row);
      previousMerges = currentMerges;
    }
  }

  function addRich(parent, runs, katex, signal) {
    if (typeof runs === 'string' || typeof runs === 'number') return addText(parent, runs, katex);
    if (!Array.isArray(runs)) runs = runs ? [runs] : [];
    for (const run of runs) {
      const type = run?.type || run?.kind;
      if (typeof run === 'string') addText(parent, run, katex);
      else if (['break', 'line_break', 'paragraph'].includes(type)) parent.append(document.createElement('br'));
      else if (type === 'latex' || run?.latex) addFormula(parent, run.latex || run.text, run.display, katex);
      else if (type === 'image') addImage(parent, run, signal);
      else if (type === 'table') addTable(parent, run, katex, signal);
      else if (run?.text) addText(parent, run.text, katex);
    }
  }

  function drawDocuments() {
    const query = ui.documentSearch.value.trim().toLowerCase();
    const nodes = [];
    let chapter;
    for (const source of documents) {
      const terms=/集合的基本运算/.test(source.title)?'交并补 容斥原理 韦恩图 交集 并集 补集':'';
      if (query && !`${source.title} ${source.chapter || ''} ${terms}`.toLowerCase().includes(query)) continue;
      if (source.chapter !== chapter && source.chapter) {
        nodes.push(element('h3', { class: 'jm-chapter' }, source.chapter));
      }
      chapter = source.chapter;
      const active = String(source.id) === documentId && !wrongOnly;
      const node = button(String(source.title || source.filename), () => void openList(String(source.id), false), {
        class: 'jm-document', 'aria-current': active ? 'true' : undefined,
        title: String(source.title || source.filename)
      });
      if (Number(source.questionCount) > 0) node.append(element('span', { class: 'jm-document-count' }, `${source.questionCount} 题`));
      nodes.push(node);
    }
    ui.documentList.replaceChildren(...(nodes.length ? nodes : [element('p', { class: 'jm-empty' }, query ? '没有匹配的讲义。' : '暂无讲义。')]));
  }

  function drawQuestionList() {
    const title = documents.find(item => String(item.id) === documentId)?.title;
    ui.topic.textContent = wrongOnly ? '我的错题' : title || '题目';
    ui.wrongToggle.setAttribute('aria-pressed', String(wrongOnly));
    ui.wrongToggle.textContent = wrongOnly ? '返回讲义题目' : '我的错题';
    ui.questionList.replaceChildren(...questions.map(row => {
      const [state, status] = progressStatus(row.progress);
      const kind = answerKind(row.type, row.options);
      const identifier = `第 ${row.ordinal ?? '—'} 题`;
      const label = wrongOnly ? `${documents.find(doc => String(doc.id) === String(row.documentId))?.title || ''} ${identifier}`.trim() : identifier;
      return button(label, () => void openQuestion(row.id, 'student'), {
        class: `jm-number jm-${state}`, 'aria-label': `${label}，${exerciseTypes[kind]}，${status}`,
        'aria-current': String(row.id) === String(question?.id) ? 'true' : undefined,
        title: `${label} · ${status}`
      });
    }));
    if (!questions.length) ui.questionList.append(element('p', { class: 'jm-empty' }, wrongOnly ? '当前没有待重练的错题。' : '这份讲义暂无题目。'));
    ui.pager.hidden = total <= pageSize;
    ui.pager.replaceChildren(button('上一页', () => void openList(documentId, wrongOnly, currentPage - 1), { class: 'jm-secondary', disabled: currentPage <= 1 ? '' : undefined }),
      element('span', { class: 'jm-small', role: 'status' }, `第 ${currentPage} / ${Math.max(1, Math.ceil(total / pageSize))} 页`),
      button('下一页', () => void openList(documentId, wrongOnly, currentPage + 1), { class: 'jm-secondary', disabled: currentPage * pageSize >= total ? '' : undefined }));
  }

  async function openList(id, wrong, page = 1) {
    if (!live() || page < 1) return;
    listing?.abort();
    reading?.abort();
    const requestSignal = new AbortController();
    listing = requestSignal;
    documentId = id;
    questions = [];
    question = null;
    wrongOnly = wrong;
    currentPage = page;
    total = 0;
    lastAnswer = null;
    clearAssets();
    resetError();
    drawDocuments();
    drawQuestionList();
    ui.exercise.replaceChildren(element('p', { class: 'jm-empty', role: 'status' }, '正在读取题目…'));
    const filter = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (runId) filter.set('runId', runId);
    filter.set(wrong ? 'wrongOnly' : 'documentId', wrong ? '1' : id);
    try {
      const data = await request(`${wrong ? '/progress' : '/questions'}?${filter}`, { signal: requestSignal.signal });
      if (!live() || listing !== requestSignal) return;
      questions = Array.isArray(data.questions) ? data.questions : [];
      total = Number(data.total) || questions.length;
      drawQuestionList();
      if (questions[0]) void openQuestion(questions[0].id, 'student');
      else ui.exercise.replaceChildren(element('p', { class: 'jm-empty' }, wrongOnly ? '当前没有待重练的错题。' : '这份讲义暂无题目。'));
    } catch (error) {
      if (live() && listing === requestSignal) { ui.exercise.replaceChildren(); errorMessage(error, '读取题目失败。'); }
    }
  }

  function drawExercise(katex, signal) {
    clearAssets();
    const current = question;
    const kind = answerKind(current.type, current.options);
    const docTitle = documents.find(doc => String(doc.id) === String(current.documentId))?.title;
    const heading = element('h2', {}, `第 ${current.ordinal ?? '—'} 题`);
    const modeBar = element('div', { class: 'jm-modes', role: 'group', 'aria-label': '题目阅读模式' },
      ...[['student', '学生版'], ['teacher', '老师版（零基础精讲）']].map(([mode, label]) => button(label,
        () => { if (mode !== courseMode) void openQuestion(current.id, mode, true); },
        { class: 'jm-mode', 'aria-pressed': String(courseMode === mode) })));
    const stem = element('div', { class: 'jm-rich jm-stem' });
    const result = element('p', { class: 'jm-feedback', role: 'status' });
    if (lastAnswer?.id === current.id) drawFeedback(result, lastAnswer);
    const body = element('div', { class: 'jm-exercise-card' },
      element('header', { class: 'jm-exercise-head' }, element('p', { class: 'jm-crumb' }, docTitle || ''),
        element('div', { class: 'jm-title-row' }, heading, element('span', { class: 'jm-question-type' }, exerciseTypes[kind]))), modeBar, stem);
    ui.exercise.replaceChildren(body);
    if(addAfter)modeBar.after(button('在本题后新增题目',()=>addAfter({runId,docId:current.documentId,id:current.id,ordinal:current.ordinal}),
      {class:'v2-btn v2-btn-sm','data-insert-after':current.id}));
    addRich(stem, current.stem, katex, signal);
    if (!katex) {
      const retry = button('公式暂以原文显示，重新加载公式', async () => {
        retry.disabled = true;
        const loaded = await loadMath().catch(() => null);
        if (!body.isConnected || signal.aborted) return;
        if (!loaded) { retry.disabled = false; return; }
        for (const node of body.querySelectorAll('.jm-formula-unrendered')) {
          const target = document.createDocumentFragment();
          addFormula(target, node.textContent, node.classList.contains('jm-math-display'), loaded);
          node.replaceWith(target);
        }
        retry.remove();
      }, { class: 'v2-btn v2-btn-sm' });
      modeBar.after(retry);
    }

    const options = Array.isArray(current.options) ? current.options : [];
    if (courseMode === 'teacher') {
      const key = element('p', { class: 'jm-answer-key jm-rich' }, element('strong', {}, '参考答案 '));
      addRich(key, current.answerText ?? current.answer, katex, signal);
      body.append(key);
      for (const panel of current.explanation || []) {
        const content = element('div', { class: 'jm-rich' });
        const section = element('section', { class: 'jm-teacher-section' }, element('h3', {}, panel.title || '讲解'), content);
        body.append(section);
        addRich(content, panel.runs, katex, signal);
      }
    }

    if (courseMode === 'teacher') {
      if (!options.length) return;
      const sourceOptions = element('ol', { class: 'jm-static-options', 'aria-label': '原题选项' });
      stem.after(sourceOptions);
      for (const option of options) {
        const text = element('span', { class: 'jm-rich' });
        const row = element('li', {}, element('strong', {}, `${option.label}．`), text);
        sourceOptions.append(row);
        addRich(text, option.runs, katex, signal);
      }
      return;
    }

    const form = element('form', { class: 'jm-form' });
    body.append(form);
    if (options.length || kind === 'judge') {
      const fieldset = element('fieldset', { class: 'jm-options' }, element('legend', {}, '选择答案'));
      form.append(fieldset);
      const choices = options.length ? options : [{ label: '正确', runs: [] }, { label: '错误', runs: [] }];
      for (const option of choices) {
        const input = element('input', { name: 'answer', value: option.label, type: kind === 'multiple' ? 'checkbox' : 'radio' });
        const text = element('span', { class: 'jm-rich' });
        const row = element('label', { class: 'jm-option' }, input, element('strong', {}, options.length ? `${option.label}．` : option.label), text);
        fieldset.append(row);
        addRich(text, option.runs, katex, signal);
      }
    } else {
      const label = element('label', { for: 'jm-answer' }, kind === 'fill' ? '填写答案，多空用分号分隔' : '作答与推导');
      const input = kind === 'fill' ? element('input', { id: 'jm-answer', name: 'answer', autocomplete: 'off' })
        : element('textarea', { id: 'jm-answer', name: 'answer', rows: '5', spellcheck: 'false' });
      form.append(label, input);
    }
    const submit = element('button', { class: 'jm-primary', type: 'submit' }, '提交作答');
    form.append(element('div', { class: 'jm-attempt' }, submit, result));
    submit.disabled = isSubmitting;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(form).getAll('answer').map(value => String(value).trim()).filter(Boolean);
      if (!values.length) { result.textContent = '请先完成作答。'; return; }
      void submitCurrent(current, kind === 'multiple' ? values : values[0], submit, result);
    });
  }

  function drawFeedback(target, { correct, pendingReview, feedback }) {
    if (pendingReview) {
      target.dataset.result = 'pending';
      target.textContent = feedback + ' 暂不计分，请补充步骤后再试。';
      return;
    }
    target.dataset.result = correct ? 'correct' : 'wrong';
    target.textContent = correct ? '作答正确，已同步到云端。' : '作答有误，已同步到云端并记为错题。';
  }

  async function openQuestion(id, mode, redrawFocus) {
    if (!live() || !id) return;
    reading?.abort();
    const controller = new AbortController();
    reading = controller;
    clearAssets();
    resetError();
    question = { id };
    courseMode = mode;
    drawQuestionList();
    ui.exercise.replaceChildren(element('p', { class: 'jm-empty', role: 'status' }, mode === 'teacher' ? '正在读取老师版…' : '正在读取题目…'));
    const params = new URLSearchParams({ id });
    if (runId) params.set('runId', runId);
    if (mode === 'teacher') params.set('view', 'teacher');
    try {
      const [data, katex] = await Promise.all([
        request(`/question?${params}`, { signal: controller.signal }), loadMath().catch(() => null)
      ]);
      if (!live() || reading !== controller) return;
      const next = data.question || data;
      if (!next.id) throw new Error('题目暂不可用。');
      question = next;
      drawQuestionList();
      drawExercise(katex, controller.signal);
      if (redrawFocus) ui.exercise.querySelector('.jm-mode[aria-pressed="true"]')?.focus({ preventScroll: true });
    } catch (error) {
      if (live() && reading === controller) { ui.exercise.replaceChildren(); errorMessage(error, '读取题目失败。'); }
    }
  }

  async function submitCurrent(current, answer, submit, result) {
    if (!live() || isSubmitting || courseMode !== 'student' || question?.id !== current.id) return;
    const key = JSON.stringify([current.id, answer]);
    if (submission?.key !== key) submission = { key, id: `jingjiang_${crypto.randomUUID()}` };
    isSubmitting = true;
    submit.disabled = true;
    result.textContent = '正在批改并同步…';
    resetError();
    try {
      const data = await request('/submit', { method: 'POST', body: { id: current.id, answer, submissionId: submission.id, runId } });
      if (!live()) return;
      submission = null;
      lastAnswer = { id: current.id, correct: data.correct === true, pendingReview: data.pendingReview, feedback: data.feedback };
      const row = questions.find(item => String(item.id) === String(current.id));
      if (row && data.progress) row.progress = data.progress;
      if (question?.id === current.id && data.progress) question.progress = data.progress;
      if (result.isConnected) drawFeedback(result, lastAnswer);
      drawQuestionList();
    } catch (error) {
      if (live() && result.isConnected) {
        result.textContent = '作答尚未同步，可重试。';
        errorMessage(error, '提交作答失败。');
      }
    } finally {
      isSubmitting = false;
      if (submit.isConnected) submit.disabled = false;
      else ui.exercise.querySelector('button[type="submit"]')?.removeAttribute('disabled');
    }
  }

  ui.documentSearch.addEventListener('input', drawDocuments);
  ui.wrongToggle.addEventListener('click', () => void openList(documentId, !wrongOnly));
  ui.wrongToggle.disabled = true;
  ui.exercise.replaceChildren(element('p', { class: 'jm-empty', role: 'status' }, '正在读取讲义目录…'));
  stylesReady ||= style('/public/styles/admin-senior-math-jingjiang.css?v=sha256-c29e0124748c963a97c6').catch(() => { stylesReady = null; });
  void request('/documents').then(data => {
    if (!live()) return;
    runId = String(data.runId || '');
    documents = Array.isArray(data.documents) ? data.documents : [];
    drawDocuments();
    ui.wrongToggle.disabled = !documents.length;
    if (documents[0]) return openList(String(documents[0].id), false);
    ui.exercise.replaceChildren(element('p', { class: 'jm-empty' }, '暂无可读讲义。'));
  }).catch(error => {
    if (live()) { ui.exercise.replaceChildren(); errorMessage(error, '读取讲义目录失败。'); }
  });

  return () => {
    lifecycle.abort();
    listing?.abort();
    reading?.abort();
    clearAssets();
  };
}
