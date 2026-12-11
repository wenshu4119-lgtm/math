(() => {
  'use strict';

  const routes = { card: '/api/v1/art-100d/trial', guide: '/api/v1/art-120d/trial-guide' };
  const trial = window.MrxuTrialAccess;
  const list = value => Array.isArray(value) ? value : [];

  function element(tag, content) {
    const node = document.createElement(tag);
    if (content != null) node.textContent = content;
    return node;
  }

  function source(value, images = [], label = '原文插图') {
    const body = element('div');
    body.className = 'art-trial-prose';
    const used = new Set();
    function appendImage(index) {
      const path = images[index];
      if (!/^\/api\/v1\/art-(?:100d\/trial|120d\/trial-guide)\/images\/[a-f0-9]{64}\.webp\?/.test(path || '')) return;
      const image = element('img');
      image.src = path;
      image.alt = `${label} ${index + 1}`;
      image.loading = 'lazy';
      body.append(image);
      used.add(index);
    }
    for (const part of String(Array.isArray(value) ? value.join('\n') : value ?? '').split(/(\{\{(?:image:\d+|blank)\}\}|\*\*[^*\n]+\*\*)/)) {
      if (part === '{{blank}}') body.append(' ______ ');
      else if (part.startsWith('{{image:')) appendImage(Number(part.slice(8, -2)) - 1);
      else if (part.startsWith('**')) body.append(element('mark', part.slice(2, -2)));
      else body.append(part);
    }
    images.forEach((_, index) => { if (!used.has(index)) appendImage(index); });
    return body;
  }

  function section(parent, title, value, images) {
    if (!value && !images?.length) return;
    const block = element('section');
    block.append(element('h4', title), source(value, images, title));
    parent.append(block);
    return block;
  }

  function renderCard(output, item) {
    section(output, '完整背诵内容', item.content, item.images);
    const quiz = element('details');
    const answer = element('details');
    answer.append(element('summary', '展开核对答案'), source(item.content, item.images));
    quiz.append(element('summary', '开始自测'),
      source(item.frontContent || '试着背出这张知识卡的要点。', item.frontImages), answer);
    output.append(quiz);
  }

  function renderGuide(output, item) {
    const material = item.studyGuide;
    const example = item.example || item;
    section(output, material?.title || '知识要点', material?.content);
    section(output, '例题', example.stem, example.images);
    if (example.options?.length) {
      const options = element('ul');
      for (const option of example.options) options.append(element('li', option?.text || option?.label || option));
      output.append(options);
    }
    section(output, '参考答案', item.answer, item.solutionImages);
    section(output, '教师解析', item.analysis);
    const detail = item.detail_analysis_json;
    if (!detail) return;
    section(output, '一句话破题', detail.hook_line);
    section(output, '公式、模型与答题模板', detail.formula_or_model);
    const steps = list(detail.step_by_step).map(step => [step.step_title, step.action, step.pitfall && `易错点 ${step.pitfall}`].filter(Boolean).join('\n'));
    section(output, '逐步拆解', steps.length ? steps.join('\n\n') : '');
    section(output, '前置基础补漏', list(detail.prerequisite_basics).join('\n'));
  }

  async function request(route, parameters = {}) {
    const query = new URLSearchParams(parameters);
    const response = await fetch(`${route}${query.size ? '?' + query : ''}`, { credentials: 'same-origin' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.code === 'TRIAL_EXHAUSTED' ? trial?.notice(data.subject) : data.message;
      throw Object.assign(new Error(message || '课程内容暂时无法读取。'), { status: response.status, code: data.code || data.error, data });
    }
    if (response.headers.get('X-Mrxu-Trial') === '1') data.trial = true;
    return data;
  }

  for (const panel of document.querySelectorAll('[data-art-trial-library]')) {
    const kind = panel.dataset.artTrialLibrary;
    const route = routes[kind];
    const form = panel.querySelector('form');
    const subject = form.elements.subject;
    const item = form.elements.namedItem('item');
    const submit = form.querySelector('button');
    const status = panel.querySelector('[role="status"]');
    const output = panel.querySelector('[data-art-library-content]');
    let loadingSubjects = false;
    let revision = 0;
    let submitting = false;
    submit.disabled = true;

    async function loadItems() {
      const version = ++revision;
      output.replaceChildren();
      item.replaceChildren();
      submit.disabled = true;
      if (!subject.value) return;
      status.textContent = '正在读取目录…';
      try {
        const { items } = await request(route, { subject: subject.value });
        if (version !== revision) return;
        item.replaceChildren(...list(items).map(row => new Option(row.title, row.id)));
        submit.disabled = !item.value;
        status.textContent = item.value ? '' : '本学科暂无可读项目。';
      } catch (error) {
        if (version === revision) status.textContent = error.message;
      }
    }

    panel.addEventListener('toggle', async () => {
      if (!panel.open || loadingSubjects || subject.options.length) return;
      loadingSubjects = true;
      status.textContent = '正在读取学科…';
      try {
        const { subjects } = await request(route);
        subject.replaceChildren(...list(subjects).map(row => new Option(row.label, row.key)));
        await loadItems();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        loadingSubjects = false;
      }
    });
    subject.addEventListener('change', () => { void loadItems(); });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting || !item.value) return;
      submitting = subject.disabled = item.disabled = submit.disabled = true;
      output.replaceChildren();
      status.textContent = '正在读取完整内容…';
      try {
        const data = await request(route, { subject: subject.value, id: item.value });
        if (!data.item) throw new Error('课程项目暂时无法读取。');
        if (data.trial && trial) output.insertAdjacentHTML('afterbegin', trial.badge(true));
        output.append(element('h3', data.item.title || item.selectedOptions[0]?.textContent));
        const render = kind === 'card' ? renderCard : renderGuide;
        render(output, data.item);
        output.dispatchEvent(new Event('art:render-math', { bubbles: true }));
        status.textContent = '';
      } catch (error) {
        if (panel.open) trial?.openForError(error, { trackBand: 'art' });
        status.textContent = error.message;
      } finally {
        submitting = subject.disabled = item.disabled = submit.disabled = false;
      }
    });
  }
})();
