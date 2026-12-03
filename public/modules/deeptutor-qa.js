const BASE = '/api/v1/deeptutor';
const OCR_ENDPOINT = '/api/v1/vision/ocr';
const PHOTO_TYPES = 'image/jpeg,image/png,image/webp';
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_ORIGINAL_PHOTO_BYTES = 20 * 1024 * 1024;
const HISTORY_PAGE_SIZE = 40;
const STAGES = { senior: '高中全脱产', junior: '初中关联知识补充' };
const SUBJECTS = {
  senior: ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'],
  junior: ['cn', 'math', 'en', 'phys', 'chem', 'politics', 'hist']
};
const LABELS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };
const PROMPTS = {
  cn: ['逐字拆解这段文言文', '这道阅读题如何找采分点？', '总结此类题的答题模板'],
  math: ['用大白话讲透这个考点', '这道题的突破口在哪？', '总结此类题的解题模板'],
  en: ['拆解这句英语长难句', '这道阅读题如何定位依据？', '整理此类题的答题步骤'],
  phys: ['画出这道题的受力思路', '公式怎么选？', '总结此类题的推导步骤'],
  chem: ['讲清这个反应的原理', '这道题的设问陷阱在哪？', '总结此类题的实验答题模板'],
  bio: ['用大白话讲清这个过程', '如何从图表提取证据？', '归纳此类题的答题模板'],
  politics: ['讲清材料对应的原理', '这道题的采分点在哪？', '总结材料题的答题模板'],
  hist: ['把这段史实串成时间线', '如何从材料归纳证据？', '总结此类题的史料分析步骤'],
  geo: ['梳理这个地理过程的因果链', '这道题的图文突破口在哪？', '总结此类题的采分模板']
};
let nextLabelId = 0;

function node(tag, className = '', text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function button(text, style = 'secondary') {
  const element = node('button', `dtqa-button dtqa-button--${style}`, text);
  element.type = 'button';
  element.setAttribute('data-wyj-press', '');
  return element;
}

function status(element, message = '', kind = '') {
  element.textContent = message;
  element.dataset.kind = kind;
}

function safeWebUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, location.href);
    if (url.protocol === 'https:' || (url.origin === location.origin && url.protocol === 'http:')) return url.href;
  } catch { /* Ignore invalid media and links. */ }
  return '';
}

const INLINE_MARKDOWN = /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w)|~~[^~\n]+~~|\[[^\]\n]+\]\([^\s)]+\))/g;
const MATH_SPAN = /(\$\$[\s\S]+?\$\$|(?<!\\)\$[^$\n]+?(?<!\\)\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;

function appendInline(element, source) {
  const parts = globalThis.MingshiExplanation?.splitExplanationMath?.(source) || source.split(MATH_SPAN).map((text, index) => ({ text, isMath: index % 2 === 1 }));
  let marker = '\uE000';
  while (source.includes(marker)) marker += '\uE000';
  const math = [];
  const inline = parts.map(({ text, isMath }) => isMath ? `${marker}${math.push(text) - 1}${marker}` : text).join('');
  const mathMarker = new RegExp(`${marker}(\\d+)${marker}`, 'g');
  const restoreMath = text => text.replace(mathMarker, (_, index) => math[index]);
  for (const [index, token] of inline.split(INLINE_MARKDOWN).entries()) {
    if (index % 2 === 0) {
      element.append(restoreMath(token));
    } else if (token.startsWith('[')) {
      const divider = token.lastIndexOf('](');
      const title = restoreMath(token.slice(1, divider));
      const href = safeWebUrl(restoreMath(token.slice(divider + 2, -1)));
      if (!href) { element.append(title); continue; }
      const link = node('a', '', title);
      link.href = href;
      link.rel = 'noopener noreferrer';
      element.append(link);
    } else {
      const mark = token.slice(0, 2);
      const format = { '**': 'strong', '__': 'strong', '~~': 'del' }[mark];
      element.append(node(format || (token.startsWith('`') ? 'code' : 'em'), '', restoreMath(token.slice(format ? 2 : 1, format ? -2 : -1))));
    }
  }
}

const LIST_LINE = /^\s*([-+*]|\d+[.)])\s+(.+)$/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function appendRow(table, line, tag) {
  const tr = node('tr');
  for (const value of line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/)) {
    const cell = node(tag);
    if (tag === 'th') cell.scope = 'col';
    appendInline(cell, value.replace(/\\\|/g, '|').trim());
    tr.append(cell);
  }
  table.append(tr);
}

function markdown(value) {
  const output = node('div', 'dtqa-markdown');
  const lines = String(value ?? '').replace(/\r\n?/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      const fence = line.trim()[0];
      const code = [];
      for (index += 1; index < lines.length && !lines[index].trim().startsWith(fence.repeat(3)); index += 1) code.push(lines[index]);
      const pre = node('pre');
      pre.append(node('code', '', code.join('\n')));
      output.append(pre);
      continue;
    }
    const delimiter = /^(\$\$|\\\[)/.exec(line.trim());
    if (delimiter) {
      const closer = delimiter[0] === '$$' ? '$$' : '\\]';
      const formula = [line];
      if (!line.trim().slice(delimiter[0].length).includes(closer)) {
        for (index += 1; index < lines.length; index += 1) {
          formula.push(lines[index]);
          if (lines[index].includes(closer)) break;
        }
      }
      output.append(node('div', 'dtqa-formula', formula.join('\n')));
      continue;
    }
    if (line.includes('|') && TABLE_DIVIDER.test(lines[index + 1] || '')) {
      const wrap = node('div', 'dtqa-table');
      const table = node('table');
      const head = node('thead');
      const body = node('tbody');
      appendRow(head, line, 'th');
      for (index += 2; index < lines.length && lines[index].includes('|') && lines[index].trim(); index += 1) appendRow(body, lines[index], 'td');
      index -= 1;
      table.append(head, body);
      wrap.append(table);
      output.append(wrap);
      continue;
    }
    const item = line.match(LIST_LINE);
    if (item) {
      const ordered = /^\d/.test(item[1]);
      const list = node(ordered ? 'ol' : 'ul');
      if (ordered) list.start = parseInt(item[1], 10);
      while (index < lines.length) {
        const entry = lines[index].match(LIST_LINE);
        if (!entry || /^\d/.test(entry[1]) !== ordered) break;
        const li = node('li');
        appendInline(li, entry[2]);
        list.append(li);
        index += 1;
      }
      index -= 1;
      output.append(list);
      continue;
    }
    const heading = line.match(/^\s{0,3}#{1,6}\s+(.+)$/);
    const quote = line.match(/^\s*>\s?(.*)$/);
    const paragraph = node(heading ? 'h4' : quote ? 'blockquote' : 'p');
    appendInline(paragraph, heading?.[1] ?? quote?.[1] ?? line);
    output.append(paragraph);
  }
  return output;
}

let chemistryExtension;
function loadChemistry() {
  if (!chemistryExtension) {
    chemistryExtension = new Promise(resolve => {
      const script = node('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/contrib/mhchem.min.js';
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.onload = script.onerror = () => resolve();
      document.head.append(script);
    });
  }
  return chemistryExtension;
}

async function renderMath(element) {
  for (let attempt = 0; !globalThis.renderMathInElement && element.isConnected && attempt < 12; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (!element.isConnected || !globalThis.renderMathInElement) return;
  if (/\\(?:ce|pu)\s*\{/.test(element.textContent)) await loadChemistry();
  if (element.isConnected) {
    globalThis.renderMathInElement(element, {
      delimiters: [
        { left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }
      ],
      throwOnError: false, trust: false, strict: 'ignore', maxExpand: 500, maxSize: 25
    });
  }
}

function historyTitle(session) {
  return session.title || '答疑会话';
}

function sessionMeta(session) {
  const metadata = node('span', 'dtqa-meta');
  metadata.append(node('span', 'dtqa-label', LABELS[session.subjectKey] || session.subjectKey));
  if (session.isStuckHotspot) metadata.append(node('span', 'dtqa-label dtqa-label--hotspot', '高频卡壳'));
  const date = new Date(session.updatedAt);
  if (session.updatedAt && !Number.isNaN(date.getTime())) {
    const stamp = node('time', '', new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeZone: 'Asia/Shanghai' }).format(date));
    stamp.dateTime = date.toISOString();
    metadata.append(stamp);
  }
  return metadata;
}

function choiceKey(value) {
  return String(value || '').normalize('NFKC').trim()
    .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-L](?:[、,，\s]*[A-L])*)(?![A-Z])/i)?.[1]
    ?.toUpperCase().match(/[A-L]/g)?.sort().join('') || '';
}

function practiceCard(turn, submitPractice) {
  const { practice, practiceResult } = turn;
  const card = node('div', 'dtqa-practice');
  card.append(node('h4', '', '🎯 举一反三随堂自测题'));
  if (!practice) {
    card.append(node('p', 'dtqa-muted', '这个考点暂无可自动判分的同源基础题或中档题。'));
    return card;
  }
  card.append(markdown(practice.stemText));
  const pictureUrl = safeWebUrl(practice.imageUrl);
  const diagram = String(practice.diagramSvg || '').trim();
  if (pictureUrl || /^<svg[\s>]/i.test(diagram)) {
    const picture = node('img', 'dtqa-image');
    picture.alt = '自测题配图';
    picture.loading = 'lazy';
    picture.referrerPolicy = 'no-referrer';
    picture.src = pictureUrl || `data:image/svg+xml,${encodeURIComponent(diagram)}`;
    card.append(picture);
  }
  if (practice.options?.length) {
    const choices = node('div', 'dtqa-options');
    choices.setAttribute('aria-label', '自测题选项');
    const selected = new Set();
    const confirm = practice.multiple && submitPractice ? button('提交选项', 'primary') : null;
    async function grade(answer) {
      const buttons = choices.querySelectorAll('button');
      buttons.forEach(control => { control.disabled = true; });
      if (confirm) confirm.disabled = true;
      try { await submitPractice(turn, answer); }
      finally {
        buttons.forEach(control => { control.disabled = Boolean(practiceResult); });
        if (confirm) confirm.disabled = Boolean(practiceResult) || !selected.size;
      }
    }
    practice.options.forEach((choice, index) => {
      const label = typeof choice === 'object' ? choice.label || String.fromCharCode(65 + index) : String.fromCharCode(65 + index);
      const text = typeof choice === 'object' ? choice.text : String(choice).replace(new RegExp(`^${label}[.．、)）]\\s*`, 'i'), '');
      const action = submitPractice ? button('', 'option') : node('div', 'dtqa-choice');
      action.append(node('span', 'dtqa-option-label', label));
      const content = node('span');
      appendInline(content, text || '');
      action.append(content);
      if (submitPractice) {
        action.disabled = Boolean(practiceResult);
        if (confirm) action.setAttribute('aria-pressed', 'false');
        action.addEventListener('click', () => {
          if (!confirm) { void grade(label); return; }
          if (selected.has(label)) selected.delete(label);
          else selected.add(label);
          action.setAttribute('aria-pressed', String(selected.has(label)));
          confirm.disabled = !selected.size;
        });
      }
      choices.append(action);
    });
    card.append(choices);
    if (confirm && !practiceResult) {
      confirm.disabled = true;
      confirm.addEventListener('click', () => grade([...selected].sort().join('')));
      card.append(confirm);
    }
  }
  if (practiceResult) {
    const mark = node('div', `dtqa-result ${practiceResult.correct ? 'is-correct' : 'is-incorrect'}`);
    mark.setAttribute('role', 'status');
    mark.tabIndex = -1;
    mark.append(node('strong', '', practiceResult.correct ? '作答正确' : '本次作答有误'));
    if (practiceResult.progressUpdated) mark.append(node('span', '', '消灯进度已同步'));
    if (practiceResult.correctAnswer) mark.append(node('span', '', `参考答案 ${practiceResult.correctAnswer}`));
    if (practiceResult.analysisText) mark.append(markdown(practiceResult.analysisText));
    const retryAnswer = practiceResult.correct && !practiceResult.progressUpdated ? choiceKey(practiceResult.correctAnswer) : '';
    if (retryAnswer && submitPractice) {
      const retry = button('重新同步消灯进度');
      retry.addEventListener('click', async () => {
        retry.disabled = true;
        try { await submitPractice(turn, retryAnswer); }
        finally { retry.disabled = false; }
      });
      mark.append(retry);
    }
    card.append(mark);
  }
  return card;
}

function turnCard(turn, submitPractice) {
  const article = node('article', 'dtqa-card wyj-card dtqa-answer');
  article.dataset.turnId = turn.turnId || '';
  const header = node('div', 'dtqa-question');
  header.append(node('h3', '', '本轮提问'), markdown(turn.questionText));
  article.append(header);
  for (const section of turn.sections || []) {
    const block = node('section', 'dtqa-answer-section');
    block.append(node('h3', '', section.title), markdown(section.markdown));
    article.append(block);
  }
  article.append(practiceCard(turn, submitPractice));
  return article;
}

function selectField(text, control) {
  const field = node('label', 'dtqa-field');
  const name = node('span', '', text);
  name.id = `dtqa-field-${++nextLabelId}`;
  control.setAttribute('aria-labelledby', name.id);
  field.append(name, control);
  return field;
}

function setOptions(control, values, labels, selected) {
  control.replaceChildren(...values.map(value => new Option(labels[value] || value, value)));
  if (values.includes(selected)) control.value = selected;
}

function errorText(error, fallback) {
  if (error?.code === 'english_scope') return '英语答疑支持阅读、语法、词汇和写作等笔试题型。';
  if (error?.status === 403) return '当前账号没有查看或操作权限。';
  if (error?.status === 401) return '请登录后继续。';
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') return '处理超时，请稍后重试。';
  return error?.message || fallback;
}

function requestError(data, status) {
  const error = new Error(data.message || data.error || `请求失败 (${status})`);
  error.status = status;
  error.code = data.error || '';
  return error;
}

async function encodeQuestionPhoto(file) {
  if (!file?.size || !PHOTO_TYPES.split(',').includes(file.type)) {
    throw new Error('请选择 JPG、PNG 或 WebP 格式的单题照片。');
  }
  if (file.size > MAX_ORIGINAL_PHOTO_BYTES) throw new Error('请把照片裁剪为一道题，大小控制在 20 MB 以内。');
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('无法读取照片，请重新拍摄或选择其他照片。');
  });
  const canvas = node('canvas');
  try {
    const scale = Math.min(1, 2200 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    image.close();
  }
  for (const quality of [0.88, 0.7, 0.5]) {
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (jpeg && jpeg.size <= MAX_PHOTO_BYTES) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('无法读取照片，请重新选择。'));
        reader.readAsDataURL(jpeg);
      });
    }
  }
  throw new Error('照片过大，请裁剪到单道题后重新上传。');
}

async function recognizeQuestionPhoto(api, file, { stage, subjectKey, nodeId, signal }) {
  const imageDataUrl = await encodeQuestionPhoto(file);
  signal?.throwIfAborted();
  const result = await api.requestJson(OCR_ENDPOINT, {
    method: 'POST', body: { imageDataUrl, stage, subjectKey, ...(nodeId ? { nodeId } : {}) }, timeoutMs: 90000, signal
  });
  const questionText = typeof result?.questionText === 'string' ? result.questionText.trim() : '';
  if (!questionText) throw new Error('没有识别到清晰题干，请拍清题干与配图后重试。');
  return { questionText, needsReview: result.needsReview === true };
}

async function askQuestion(api, body, lifetime, onDelta) {
  if (typeof api.getAccessCode !== 'function') return api.requestJson(`${BASE}/ask`, { method: 'POST', body, timeoutMs: 90000 });
  const code = api.getAccessCode();
  const response = await fetch(`${BASE}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...(code ? { 'X-Paper-Access-Code': code } : {}) },
    signal: AbortSignal.any([lifetime, AbortSignal.timeout(90000)]),
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 403) api.openMembershipForError?.(error, { includeFree: true, feature: 'DeepTutor 深度答疑' });
    throw requestError(error, response.status);
  }
  if (!response.headers.get('content-type')?.includes('text/event-stream')) return response.json();
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let completed = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let boundary;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        const packet = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const lines = packet.split(/\r?\n/);
        const event = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
        const payload = lines.filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
        if (!payload) continue;
        const data = JSON.parse(payload);
        if (event === 'delta') onDelta(data.text);
        if (event === 'done') {
          completed = true;
          return data;
        }
        if (event === 'error') throw requestError(data, data.status);
      }
    }
    throw new Error('解答连接提前中断，请稍后重试。');
  } finally {
    if (completed) reader.releaseLock();
    else await reader.cancel().catch(() => {});
  }
}

export function mountDeepTutorQA(root, { context, onProgress, api = globalThis.MingshiV2Api } = {}) {
  root.classList.add('dtqa');
  const header = node('header', 'dtqa-header');
  const exportAction = button('📄 导出本次深度答疑笔记 (.docx)');
  header.append(node('h1', '', '深度学习|疑问解答'), exportAction);

  const layout = node('div', 'dtqa-layout');
  const history = node('aside', 'dtqa-card wyj-card dtqa-history');
  history.setAttribute('aria-label', '历史答疑');
  const historyHeader = node('div', 'dtqa-history-header');
  const create = button('新建提问');
  const historyList = node('ul', 'dtqa-history-list');
  const loadMore = button('更多历史答疑');
  loadMore.hidden = true;
  const historyStatus = node('p', 'dtqa-status');
  historyStatus.setAttribute('role', 'status');
  historyHeader.append(node('h2', '', '历史答疑'), create);
  history.append(historyHeader, historyStatus, historyList, loadMore);

  const workspace = node('div', 'dtqa-workspace');
  const form = node('form', 'dtqa-card wyj-card dtqa-form');
  const fields = node('div', 'dtqa-fields');
  const stage = node('select');
  const subject = node('select');
  fields.append(selectField('学段', stage), selectField('学科', subject));
  const upload = node('input');
  upload.type = 'file';
  upload.accept = PHOTO_TYPES;
  upload.setAttribute('capture', 'environment');
  upload.hidden = true;
  const photoButton = button('📷 拍照传题');
  const paperButton = button('📄 完整试卷诊断');
  paperButton.setAttribute('aria-haspopup', 'dialog');
  const paperDialog = node('dialog', 'dtqa-paper-dialog');
  paperDialog.setAttribute('aria-label', '完整试卷诊断');
  const closePaper = button('关闭试卷诊断');
  const paperFrame = node('iframe');
  paperFrame.title = '完整试卷上传、四色诊断与试用讲义';
  paperDialog.append(closePaper, paperFrame);
  const photoField = node('div', 'dtqa-photo-field');
  const photoHint = node('p', 'dtqa-muted', '建议拍清题干与图形，避开姓名等个人信息。识别后可修改题干和公式，再确认解答。');
  photoHint.id = `dtqa-photo-hint-${++nextLabelId}`;
  photoButton.setAttribute('aria-describedby', photoHint.id);
  photoField.append(photoButton, paperButton, upload);
  fields.append(photoField);
  const question = node('textarea', 'dtqa-input');
  question.rows = 5;
  question.maxLength = 8000;
  question.required = true;
  question.placeholder = '输入你的疑问，或粘贴题干和选项。';
  const questionLabel = selectField('提问或粘贴原题', question);
  const currentNode = node('p', 'dtqa-context');
  const chips = node('div', 'dtqa-chips');
  chips.setAttribute('aria-label', '提问示例');
  const formFooter = node('div', 'dtqa-form-footer');
  const feedback = node('p', 'dtqa-status');
  feedback.setAttribute('role', 'status');
  const submit = button('开始深度解答', 'primary');
  submit.type = 'submit';
  formFooter.append(feedback, submit);
  form.append(fields, photoHint, currentNode, questionLabel, chips, formFooter);

  const answers = node('div', 'dtqa-answers');
  answers.setAttribute('data-wyj-reveal', '');
  const followup = button('继续追问');
  followup.addEventListener('click', () => question.focus());
  workspace.append(form, answers, followup);
  layout.append(history, workspace);
  root.replaceChildren(header, layout, paperDialog);

  const controllers = new AbortController();
  const auth = api?.getSessionAuth?.();
  const initialStage = auth?.stage === 'junior' ? 'junior' : 'senior';
  let selectedContext = {};
  let session = null;
  let sessions = [];
  let busy = false;
  let historyRequest = 0;
  let historyOffset = 0;
  let draftVersion = 0;
  let photoReady = false;

  function refreshOptions(stageValue, subjectValue) {
    setOptions(stage, Object.keys(STAGES), STAGES, stageValue);
    const allowed = SUBJECTS[stage.value];
    setOptions(subject, allowed, LABELS, allowed.includes(subjectValue) ? subjectValue : 'math');
    chips.replaceChildren(...PROMPTS[subject.value].map(prompt => {
      const chip = button(prompt, 'chip');
      chip.addEventListener('click', () => {
        if (!question.value.includes(prompt)) question.value = [question.value.trim(), prompt].filter(Boolean).join('\n\n').slice(0, question.maxLength);
        question.focus();
      });
      return chip;
    }));
  }

  function updateControls() {
    question.disabled = busy;
    stage.disabled = busy || Boolean(session);
    subject.disabled = stage.disabled;
    create.disabled = busy;
    chips.querySelectorAll('button').forEach(chip => { chip.disabled = busy; });
    photoButton.disabled = paperButton.disabled = upload.disabled = busy;
    submit.disabled = busy;
    submit.textContent = photoReady ? '确认题干并解答' : session ? '提交追问' : '开始深度解答';
    questionLabel.firstChild.textContent = photoReady ? '识别题干 · 可修改' : session ? '继续追问' : '提问或粘贴原题';
    exportAction.disabled = busy || !session;
    followup.hidden = !session;
    followup.disabled = busy;
  }

  function updateContext() {
    const detail = selectedContext.nodeTitle || selectedContext.nodeId;
    currentNode.hidden = !detail;
    currentNode.textContent = detail ? `关联考点 ${detail}` : '';
  }

  function renderHistory() {
    historyList.replaceChildren(...sessions.map(item => {
      const li = node('li');
      const open = button('', 'history');
      open.setAttribute('aria-current', item.sessionId === session?.sessionId ? 'true' : 'false');
      open.append(node('span', 'dtqa-history-title', historyTitle(item)), sessionMeta(item));
      open.addEventListener('click', () => openSession(item.sessionId));
      li.append(open);
      return li;
    }));
  }

  async function refreshHistory(append = false) {
    const revision = ++historyRequest;
    loadMore.disabled = true;
    status(historyStatus, sessions.length ? '' : '正在读取历史答疑…');
    try {
      const data = await api.requestJson(`${BASE}/sessions${append ? `?limit=${HISTORY_PAGE_SIZE}&offset=${historyOffset}` : ''}`);
      if (controllers.signal.aborted || revision !== historyRequest) return;
      const rows = data.sessions || [];
      historyOffset = (append ? historyOffset : 0) + rows.length;
      const existing = new Set(append ? sessions.map(item => item.sessionId) : []);
      sessions = append ? [...sessions, ...rows.filter(item => !existing.has(item.sessionId))] : rows;
      loadMore.hidden = !data.hasMore;
      status(historyStatus, sessions.length ? '' : '完成提问后，会话会显示在这里。');
      renderHistory();
    } catch (error) {
      if (!controllers.signal.aborted && revision === historyRequest) status(historyStatus, errorText(error, '历史答疑加载失败。'), 'error');
    } finally {
      if (revision === historyRequest) loadMore.disabled = false;
    }
  }

  function showSession(detail, scroll = false) {
    session = detail;
    selectedContext = { stage: detail.stage, subjectKey: detail.subjectKey, nodeId: detail.nodeId, nodeTitle: detail.nodeTitle || selectedContext.nodeTitle };
    refreshOptions(detail.stage, detail.subjectKey);
    updateContext();
    const cards = (detail.messages || []).map(turn => turnCard(turn, submitPractice));
    answers.replaceChildren(...cards);
    cards.forEach(card => { void renderMath(card); });
    updateControls();
    renderHistory();
    if (scroll) answers.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }

  async function openSession(id) {
    if (busy || id === session?.sessionId) return;
    const version = ++draftVersion;
    status(feedback, '正在打开会话…');
    try {
      const data = await api.requestJson(`${BASE}/session/${encodeURIComponent(id)}`);
      if (controllers.signal.aborted || version !== draftVersion) return;
      question.value = '';
      photoReady = false;
      selectedContext = {};
      showSession(data.session);
      status(feedback);
    } catch (error) {
      if (!controllers.signal.aborted && version === draftVersion) status(feedback, errorText(error, '会话加载失败。'), 'error');
    }
  }

  function setContext(next = {}, { focus = false } = {}) {
    if (controllers.signal.aborted) return;
    draftVersion += 1;
    session = null;
    selectedContext = next || {};
    refreshOptions(selectedContext.stage || initialStage, selectedContext.subjectKey || auth?.subjectKeys?.[0]);
    question.value = String(selectedContext.questionText || (selectedContext.nodeTitle ? `请讲解考点「${selectedContext.nodeTitle}」` : '')).slice(0, question.maxLength);
    photoReady = false;
    answers.replaceChildren();
    status(feedback);
    updateContext();
    updateControls();
    renderHistory();
    if (focus) question.focus();
  }

  function changeSubject() {
    draftVersion += 1;
    selectedContext = {};
    refreshOptions(stage.value, subject.value);
    updateContext();
    updateControls();
  }

  async function submitPractice(turn, answer) {
    if (busy || !session) return;
    const version = draftVersion;
    busy = true;
    updateControls();
    status(feedback, '正在判分…');
    try {
      const data = await api.requestJson(`${BASE}/practice`, { method: 'POST', body: { sessionId: session.sessionId, turnId: turn.turnId, answer } });
      if (controllers.signal.aborted || version !== draftVersion) return;
      showSession(data.session);
      status(feedback);
      [...answers.children].find(card => card.dataset.turnId === turn.turnId)?.querySelector('.dtqa-result')?.focus();
      if (data.practiceResult?.progressUpdated) onProgress?.({ session: data.session, turn, practiceResult: data.practiceResult });
    } catch (error) {
      if (!controllers.signal.aborted && version === draftVersion) status(feedback, errorText(error, '判分失败，请重试。'), 'error');
    } finally {
      busy = false;
      if (!controllers.signal.aborted) updateControls();
    }
  }

  stage.addEventListener('change', changeSubject);
  subject.addEventListener('change', changeSubject);
  loadMore.addEventListener('click', () => refreshHistory(true));
  create.addEventListener('click', () => setContext({ stage: stage.value, subjectKey: subject.value }, { focus: true }));
  photoButton.addEventListener('click', () => upload.click());
  paperButton.addEventListener('click', () => {
    const useArt = (selectedContext.paperTrack || context?.paperTrack) === 'art' &&
      ['cn', 'math', 'en', 'hist', 'politics', 'geo'].includes(subject.value);
    const track = stage.value === 'junior' ? 'junior' : useArt ? 'art' : 'senior';
    const source = '/exam-photo-diagnosis?' + new URLSearchParams({ track, subject: subject.value });
    if (paperFrame.getAttribute('src') !== source) paperFrame.setAttribute('src', source);
    paperDialog.showModal();
  });
  closePaper.addEventListener('click', () => paperDialog.close());
  upload.addEventListener('change', () => {
    const file = upload.files?.[0];
    upload.value = '';
    if (file) void readQuestionPhoto(file);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    void submitQuestion();
  });

  async function readQuestionPhoto(file) {
    if (busy) return;
    const typedQuestion = question.value.trim();
    const version = ++draftVersion;
    busy = true;
    updateControls();
    status(feedback, '正在识别题干与配图…');
    const isCurrent = () => !controllers.signal.aborted && version === draftVersion;
    try {
      const recognizedPhoto = await recognizeQuestionPhoto(api, file, {
        stage: stage.value, subjectKey: subject.value, nodeId: selectedContext.nodeId, signal: controllers.signal
      });
      if (!isCurrent()) return;
      const { questionText: recognized, needsReview } = recognizedPhoto;
      const extraQuestion = typedQuestion && typedQuestion !== selectedContext.questionText && !recognized.includes(typedQuestion);
      question.value = extraQuestion ? `${recognized}\n\n补充疑问：${typedQuestion}` : recognized;
      photoReady = true;
      status(feedback, needsReview ? '有些题干或公式需要复核。请核对后提交。' : '请核对题干、公式和图中标记，确认后提交。');
    } catch (error) {
      if (isCurrent()) status(feedback, errorText(error, '识图失败，请重新拍摄。'), 'error');
    } finally {
      busy = false;
      if (!controllers.signal.aborted) updateControls();
    }
    if (photoReady && isCurrent()) question.focus?.({ preventScroll: true });
  }

  async function submitQuestion() {
    const typedQuestion = question.value.trim();
    if (busy || !typedQuestion) return;
    const version = ++draftVersion;
    const body = { stage: stage.value, subjectKey: subject.value, questionText: typedQuestion };
    if (selectedContext.nodeId) body.nodeId = selectedContext.nodeId;
    if (!photoReady && selectedContext.sourceQuestionId && !session) body.sourceQuestionId = selectedContext.sourceQuestionId;
    if (session) body.sessionId = session.sessionId;
    busy = true;
    updateControls();
    const isCurrent = () => !controllers.signal.aborted && version === draftVersion;
    const draft = node('article', 'dtqa-card dtqa-stream');
    const streaming = node('div', 'dtqa-stream-content');
    draft.hidden = true;
    draft.append(node('h3', '', '正在生成解答'), streaming);
    try {
      if (body.questionText.length > question.maxLength) {
        throw new Error('题干和疑问超过提问长度上限，请精简后提交。');
      }
      status(feedback, '正在查找考点资料并生成解答…');
      answers.append(draft);
      const data = await askQuestion(api, body, controllers.signal, delta => {
        if (!isCurrent() || !delta) return;
        if (draft.hidden) {
          draft.hidden = false;
          status(feedback, '正在生成解答…');
        }
        streaming.append(delta);
      });
      if (controllers.signal.aborted) return;
      if (isCurrent()) {
        question.value = '';
        photoReady = false;
        showSession(data.session, true);
        status(feedback);
      }
      void refreshHistory();
    } catch (error) {
      if (isCurrent()) status(feedback, errorText(error, '解答失败，请稍后重试。'), 'error');
    } finally {
      draft.remove();
      busy = false;
      if (!controllers.signal.aborted) updateControls();
    }
  }

  exportAction.addEventListener('click', async () => {
    if (busy || !session) return;
    const version = draftVersion;
    exportAction.disabled = true;
    try {
      const fileName = `${historyTitle(session).slice(0, 45).replace(/[\\/:*?"<>|]/g, '_')}-深度答疑笔记.docx`;
      await api.downloadBinaryDocx(`${BASE}/session/${encodeURIComponent(session.sessionId)}/export`, { fileName });
    } catch (error) {
      if (!controllers.signal.aborted && version === draftVersion) status(feedback, errorText(error, '笔记导出失败。'), 'error');
    } finally {
      if (!controllers.signal.aborted) updateControls();
    }
  });

  setContext(context);
  void refreshHistory();
  return {
    setContext(next) { setContext(next, { focus: true }); },
    destroy() { controllers.abort(); if (paperDialog.open) paperDialog.close(); root.replaceChildren(); root.classList.remove('dtqa'); }
  };
}

export function mountDeepTutorHotspots(root, { studentId, api = globalThis.MingshiV2Api } = {}) {
  root.classList.add('dtqa');
  const panel = node('section', 'dtqa-card wyj-card dtqa-hotspots');
  const message = node('p', 'dtqa-status');
  message.setAttribute('role', 'status');
  const list = node('div', 'dtqa-hotspot-list');
  panel.append(node('h3', '', '近期 DeepTutor 卡壳提问追踪'), message, list);
  root.replaceChildren(panel);
  let disposed = false;
  const query = new URLSearchParams({ studentId: studentId || '' });

  async function loadDetail(item, detail) {
    const data = await api.requestJson(`${BASE}/session/${encodeURIComponent(item.sessionId)}?${query}`);
    if (disposed) return;
    detail.replaceChildren(node('p', 'dtqa-muted', `同一考点追问 ${data.session.followupCount} 次`), ...(data.session.messages || []).map(turn => turnCard(turn)));
    void renderMath(detail);
  }

  async function load() {
    if (!studentId) { status(message, '选中学员后查看卡壳提问。'); return; }
    status(message, '正在读取卡壳提问…');
    try {
      const data = await api.requestJson(`${BASE}/sessions?${query}`);
      if (disposed) return;
      const hotspots = (data.sessions || []).filter(item => item.isStuckHotspot);
      status(message, hotspots.length ? '' : '这位学员暂无高频卡壳提问。');
      for (const item of hotspots) {
        const record = node('details', 'dtqa-hotspot-record');
        const summary = node('summary');
        summary.append(node('strong', '', historyTitle(item)), sessionMeta(item));
        const detail = node('div', 'dtqa-hotspot-detail');
        let loaded = false;
        record.addEventListener('toggle', async () => {
          if (!record.open || loaded || disposed) return;
          loaded = true;
          detail.textContent = '正在打开会话…';
          try { await loadDetail(item, detail); }
          catch (error) {
            if (!disposed) detail.textContent = errorText(error, '会话加载失败。关闭后可重新打开。');
            loaded = false;
          }
        });
        record.append(summary, detail);
        list.append(record);
      }
    } catch (error) {
      if (!disposed) status(message, errorText(error, '卡壳提问加载失败。'), 'error');
    }
  }

  void load();
  return { destroy() { disposed = true; root.replaceChildren(); root.classList.remove('dtqa'); } };
}
