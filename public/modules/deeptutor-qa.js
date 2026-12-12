const BASE = '/api/v1/deeptutor';
const OCR_ENDPOINT = '/api/v1/vision/ocr';
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const HISTORY_PAGE_SIZE = 40;
const STAGES = { senior: '高中全脱产', junior: '初中关联知识补充' };
const SUBJECTS = {
  senior: ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'],
  junior: ['cn', 'math', 'en', 'phys', 'chem', 'politics', 'hist']
};
const LABELS = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };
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
  card.append(node('h4', '', '举一反三随堂自测题'));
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

function setOptions(control, values, labels, selected) {
  control.replaceChildren(...values.map(value => new Option(labels[value] || value, value)));
  if (values.includes(selected)) control.value = selected;
}

function errorText(error, fallback) {
  if (error?.code === 'english_scope') return '英语答疑支持阅读、语法、词汇和写作等笔试题型。';
  if (error?.status === 403) return error.message || '当前账号没有查看或操作权限。';
  if (error?.status === 401) return '请登录后继续。';
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') return '处理超时，请稍后重试。';
  return error?.message || fallback;
}


const ATTACHMENTS = {
  jpg: { kind: 'image', mimeType: 'image/jpeg' },
  jpeg: { kind: 'image', mimeType: 'image/jpeg' },
  png: { kind: 'image', mimeType: 'image/png' },
  webp: { kind: 'image', mimeType: 'image/webp' },
  pdf: { kind: 'pdf', mimeType: 'application/pdf' },
  docx: { kind: 'docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  pptx: { kind: 'pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }
};
const FILE_LABELS = { image: 'IMG', pdf: 'PDF', docx: 'DOCX', pptx: 'PPTX' };
const EXAMPLES = [
  { photo: true, label: '拍照传题，拆解破题第一步', accept: '.jpg,.jpeg,.png,.webp', prompt: '请识别图片中的题目，先讲清破题第一步。' },
  { label: '上传试卷 PDF，逐题精讲', accept: '.pdf', prompt: '请按题号逐题讲解这份试卷，说明每题的破题关键。' },
  { label: '上传课件 PPTX，提炼核心考点', accept: '.pptx', prompt: '请提炼这份课件的核心考点，结合例题讲清应用方法。' },
  { label: '换一种基础通俗的讲法', prompt: '请从基础开始，用通俗的例子讲解这道题。' }
];
const CN_DAYS = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeZone: 'Asia/Shanghai' });
const JPEG_THUMBNAIL = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

function groupHistory(updatedAt, now = Date.now()) {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return '更早';
  if (CN_DAYS.format(date) === CN_DAYS.format(now)) return '今天';
  return date.getTime() >= now - 7 * 86400000 ? '近 7 天' : '更早';
}

function attachmentCaption(file) {
  if (!Number.isInteger(file.pageCount) || file.pageCount < 1) return '';
  return file.kind === 'pptx' ? file.pageCount + ' 张幻灯片' : file.pageCount + ' 页';
}

function attachmentCard(file, { description, remove } = {}) {
  const card = node('div', 'dtqa-file');
  const thumbnail = file.thumbnail;
  if (typeof thumbnail === 'string' && thumbnail.length <= 12 * 1024 && JPEG_THUMBNAIL.test(thumbnail)) {
    const image = node('img', 'dtqa-file-thumb');
    image.src = thumbnail;
    image.alt = 'IMG 图片预览';
    card.append(image);
  } else {
    card.append(node('span', 'dtqa-file-kind', FILE_LABELS[file.kind] || '文件'));
  }
  const details = node('div', 'dtqa-file-details');
  const name = node('strong', '', file.name);
  name.title = file.name;
  details.append(name);
  const caption = description ?? attachmentCaption(file);
  if (caption) details.append(node('small', '', caption));
  card.append(details);
  if (remove) {
    const action = button('×', 'plain');
    action.title = '移除 ' + file.name;
    action.setAttribute('aria-label', action.title);
    action.addEventListener('click', async () => {
      const detail = '将从本次提问移除附件「' + file.name + '」，本机原文件不受影响。';
      const approved = window.MrxuDialogs ? await window.MrxuDialogs.ask({
        title: '移除附件？', detail, accept: '移除附件', destructive: true
      }) : window.confirm(detail) && window.confirm('确认移除本次提问中的这个附件？');
      if (approved && action.isConnected) remove();
    });
    card.append(action);
  }
  return card;
}

function questionBubble(turn) {
  const header = node('div', 'dtqa-question-bubble');
  const prompt = turn.studentPrompt ?? turn.questionText;
  if (prompt) header.append(markdown(prompt));
  if (turn.attachments?.length) {
    const files = node('div', 'dtqa-files');
    files.append(...turn.attachments.map(file => attachmentCard(file)));
    header.append(files);
  }
  return header;
}

function workbenchTurn(turn, { copy, redLight, simplify, grade }) {
  const article = node('article', 'dtqa-chat-turn');
  article.dataset.turnId = turn.turnId || '';
  const answer = node('div', 'dtqa-chat-answer');
  const insight = turn.insight;
  if (insight && Object.values(insight).some(Boolean)) {
    const outline = node('details', 'dtqa-insight');
    outline.open = true;
    outline.append(node('summary', '', '已深度思考 · 考点定位与破题路径'));
    const fields = node('dl');
    for (const [key, label] of [['chapter', '教材章节'], ['model', '考查模型'], ['conversion', '条件转化'], ['pitfall', '常见失分']]) {
      if (insight[key]) fields.append(node('dt', '', label), insightItem(insight[key]));
    }
    outline.append(fields);
    answer.append(outline);
  }
  if (turn.attachmentNotice) answer.append(node('p', 'dtqa-attachment-notice', turn.attachmentNotice));
  for (const section of turn.sections || []) {
    const block = node('section', 'dtqa-chat-section');
    block.append(node('h3', '', section.title), markdown(section.markdown));
    answer.append(block);
  }
  if (turn.practice) answer.append(practiceCard(turn, grade));
  const actions = node('div', 'dtqa-actions');
  function add(label, action) {
    const control = button(label, 'plain');
    control.addEventListener('click', () => action(turn, control));
    actions.append(control);
    return control;
  }
  add('复制解析', copy);
  if (turn.canAddRedLight || turn.redLightAdded) {
    add(turn.redLightAdded ? '✓ 已标记待复习' : '标记为待复习', redLight).disabled = Boolean(turn.redLightAdded);
  }
  add('讲得再通俗基础一点', simplify);
  answer.append(actions);
  article.append(questionBubble(turn), answer);
  return article;
}

function insightItem(text) {
  const cell = node('dd');
  cell.append(markdown(text));
  return cell;
}

function requestError(data, status) {
  const error = new Error(data.message || data.error || ('请求失败 (' + status + ')'));
  error.status = status;
  error.code = data.error || '';
  error.data = data;
  return error;
}

async function prepareImage(file, type) {
  if (file.size > 20 * 1024 * 1024) throw new Error('请将图片裁剪为 20 MB 以内。');
  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error('无法读取图片，请重新拍摄或选择其他图片。');
  }
  const canvas = node('canvas');
  function draw(maxSize) {
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  }

  try {
    let upload = file.type === type ? file : new File([file], file.name, { type });
    if (file.size > MAX_PHOTO_BYTES || Math.max(image.width, image.height) > 2200) {
      draw(2200);
      upload = null;
      for (const quality of [0.88, 0.7, 0.5]) {
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (jpeg && jpeg.size <= MAX_PHOTO_BYTES) {
          upload = new File([jpeg], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
          break;
        }
      }
      if (!upload) throw new Error('图片过大，请裁剪到单道题后重新上传。');
    }
    draw(144);
    const thumbnail = canvas.toDataURL('image/jpeg', 0.55);
    return { upload, thumbnail: thumbnail.length <= 12 * 1024 ? thumbnail : '' };
  } finally {
    image.close();
  }
}

async function readImageData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('无法读取图片，请重新选择。'));
    reader.readAsDataURL(file);
  });
}

function multipart(fields, entries, includeThumbnails = false) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, String(value));
  for (const entry of entries) {
    body.append('attachments', entry.upload);
    if (includeThumbnails) body.append('thumbnails', entry.thumbnail || '');
  }
  return body;
}

async function askQuestion(api, fields, entries, signal, onProgress) {
  const body = entries.length ? multipart(fields, entries, true) : fields;
  if (typeof api.getAccessCode !== 'function') {
    return api.requestJson(BASE + '/ask', { method: 'POST', body, timeoutMs: 90000, signal, upgradeOnLocked: false });
  }
  const code = api.getAccessCode();
  const headers = { Accept: 'text/event-stream' };
  if (!entries.length) headers['Content-Type'] = 'application/json';
  if (code) headers['X-Paper-Access-Code'] = code;
  const response = await fetch(BASE + '/ask', {
    method: 'POST', headers, credentials: 'same-origin', signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
    body: entries.length ? body : JSON.stringify(body)
  });
  if (!response.ok) throw requestError(await response.json().catch(() => ({})), response.status);
  if (!response.headers.get('content-type')?.includes('text/event-stream')) return response.json();
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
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
        if (event === 'progress') onProgress(data.message);
        if (event === 'delta') onProgress('正在编排分步讲解…');
        if (event === 'done') return data;
        if (event === 'error') throw requestError(data, data.status);
      }
    }
    throw new Error('解答连接提前中断，请稍后重试。');
  } finally {
    await reader.cancel().catch(() => {});
  }
}


export function mountDeepTutorQA(root, { context, onProgress, onLogin, onUpgrade, api = globalThis.MingshiV2Api } = {}) {
  root.classList.add('dtqa', 'dtqa-chat');
  const lifetime = new AbortController();
  const auth = api?.getSessionAuth?.();
  const initialStage = auth?.stage === 'junior' ? 'junior' : 'senior';
  const narrow = matchMedia('(max-width: 720px)');
  let sidebarOpen = !narrow.matches;
  let trial = !auth || auth.trial || auth.membershipStatus !== 'active';
  let topics = [];
  let selectedContext = {};
  let session = null;
  let sessions = [];
  let entries = [];
  let askController;
  let actionPending = false;
  let historyRequest = 0;
  let historyOffset = 0;
  let viewVersion = 0;
  const isBusy = () => Boolean(askController || actionPending);

  const layout = node('div', 'dtqa-chat-layout');
  const sidebar = node('aside', 'dtqa-chat-sidebar');
  sidebar.id = 'dtqa-history-' + (++nextLabelId);
  sidebar.setAttribute('aria-label', '历史答疑');
  const brand = node('div', 'dtqa-chat-brand');
  const brandMark = node('span', 'dtqa-brand-mark', 'D');
  brandMark.setAttribute('aria-hidden', 'true');
  brand.append(brandMark, node('strong', '', 'DeepTutor'));
  const closeSidebar = button('‹', 'plain');
  closeSidebar.setAttribute('aria-label', '收起历史答疑');
  closeSidebar.title = '收起历史答疑';
  const sideTop = node('div', 'dtqa-sidebar-top');
  sideTop.append(brand, closeSidebar);
  const create = button('+ 开启新解题对话', 'new-chat');
  const history = node('div', 'dtqa-chat-history');
  const historyStatus = node('p', 'dtqa-status');
  historyStatus.setAttribute('role', 'status');
  const historyList = node('div', 'dtqa-chat-history-list');
  const loadMore = button('加载更多', 'plain');
  loadMore.hidden = true;
  history.append(historyStatus, historyList, loadMore);
  const entitlements = node('div', 'dtqa-entitlements');
  entitlements.setAttribute('aria-label', '学科权益');
  sidebar.append(sideTop, create, history, entitlements);
  const backdrop = button('', 'sidebar-backdrop');
  backdrop.tabIndex = -1;
  backdrop.setAttribute('aria-label', '关闭历史答疑');

  const workspace = node('div', 'dtqa-chat-workspace');
  const top = node('header', 'dtqa-chat-top');
  const sidebarToggle = button('☰', 'plain');
  sidebarToggle.title = '展开历史答疑';
  sidebarToggle.setAttribute('aria-label', sidebarToggle.title);
  sidebarToggle.setAttribute('aria-controls', sidebar.id);
  const title = node('h1', '', 'DeepTutor 答疑');
  const exportAction = button('导出笔记', 'plain');
  const topGroup = node('div', 'dtqa-top-group');
  topGroup.append(sidebarToggle, title);
  top.append(topGroup, exportAction);

  const transcript = node('div', 'dtqa-transcript');
  transcript.setAttribute('aria-label', '答疑记录');
  const welcome = node('div', 'dtqa-welcome');
  const welcomeMark = node('span', 'dtqa-brand-mark dtqa-welcome-mark', 'D');
  welcomeMark.setAttribute('aria-hidden', 'true');
  const examples = node('div', 'dtqa-examples');
  examples.setAttribute('aria-label', '提问示例');
  welcome.append(welcomeMark, node('h2', '', '今天想解哪道题？'), node('p', '', '输入题目或上传文件，和 DeepTutor 一步步解题。'), examples);
  const answers = node('div', 'dtqa-chat-answers');
  transcript.append(welcome, answers);

  const composerArea = node('div', 'dtqa-composer-area');
  const form = node('form', 'dtqa-composer');
  const feedback = node('p', 'dtqa-status dtqa-composer-status');
  feedback.setAttribute('role', 'status');
  const notice = node('div', 'dtqa-composer-notice');
  notice.hidden = true;
  const currentNode = node('p', 'dtqa-context');
  const queue = node('div', 'dtqa-files dtqa-file-queue');
  queue.setAttribute('aria-label', '待发送附件');
  queue.setAttribute('aria-live', 'polite');
  const question = node('textarea', 'dtqa-chat-input');
  question.rows = 3;
  question.maxLength = 8000;
  question.setAttribute('aria-label', '提问或粘贴题目');
  const upload = node('input');
  upload.type = 'file';
  upload.multiple = true;
  upload.accept = Object.keys(ATTACHMENTS).map(ext => '.' + ext).join(',') + ',.doc,.ppt';
  upload.hidden = true;
  const allFormats = upload.accept;
  const photoUpload = node('input');
  photoUpload.type = 'file';
  photoUpload.setAttribute('capture', 'environment');
  photoUpload.accept = 'image/jpeg,image/png,image/webp';
  photoUpload.hidden = true;
  const attach = button('上传图片 / PDF / Word / PPTX', 'tool');
  const stage = node('select');
  stage.setAttribute('aria-label', '学段');
  const subject = node('select');
  subject.setAttribute('aria-label', '学科');
  const deep = button('深度思考', 'tool');
  deep.setAttribute('aria-pressed', 'true');
  const paper = button('完整试卷诊断', 'tool');
  paper.setAttribute('aria-haspopup', 'dialog');
  const submit = button('↑', 'send');
  submit.type = 'submit';
  const tools = node('div', 'dtqa-composer-tools');
  tools.append(attach, stage, subject, deep, paper, submit);
  form.append(currentNode, queue, question, photoUpload, upload, tools);
  composerArea.append(notice, feedback, form);
  workspace.append(top, transcript, composerArea);
  layout.append(sidebar, backdrop, workspace);

  const paperDialog = node('dialog', 'dtqa-paper-dialog');
  paperDialog.setAttribute('aria-label', '完整试卷诊断');
  const closePaper = button('关闭试卷诊断');
  const paperFrame = node('iframe');
  paperFrame.title = '完整试卷上传、四色诊断与试用讲义';
  paperDialog.append(closePaper, paperFrame);
  const editDialog = node('dialog', 'dtqa-edit-dialog');
  const editForm = node('form');
  editForm.method = 'dialog';
  const editHeading = node('h2');
  editHeading.id = 'dtqa-edit-title-' + (++nextLabelId);
  editDialog.setAttribute('aria-labelledby', editHeading.id);
  const editInput = node('input');
  editInput.maxLength = 80;
  editInput.setAttribute('aria-label', '会话标题');
  const editMessage = node('p');
  const editActions = node('div', 'dtqa-dialog-actions');
  const editCancel = button('取消');
  const editConfirm = button('保存', 'primary');
  editConfirm.type = 'submit';
  editActions.append(editCancel, editConfirm);
  editForm.append(editHeading, editInput, editMessage, editActions);
  editDialog.append(editForm);
  root.replaceChildren(layout, paperDialog, editDialog);

  function setSidebar(open) {
    sidebarOpen = open;
    sidebar.hidden = !open;
    backdrop.hidden = !open || !narrow.matches;
    workspace.inert = open && narrow.matches;
    layout.classList.toggle('is-collapsed', !open);
    sidebarToggle.hidden = open;
    sidebarToggle.setAttribute('aria-expanded', String(open));
  }

  function selectTopic(stageValue, subjectValue) {
    const validStage = Object.hasOwn(SUBJECTS, stageValue) ? stageValue : initialStage;
    setOptions(stage, Object.keys(STAGES), STAGES, validStage);
    const allowed = new Set(topics.filter(topic => topic.stage === stage.value).map(topic => topic.subjectKey));
    const subjects = SUBJECTS[stage.value];
    const ordered = [...subjects.filter(key => allowed.has(key)), ...subjects.filter(key => !allowed.has(key))];
    const preferred = ordered.includes(subjectValue) ? subjectValue : allowed.size ? ordered[0] : 'math';
    const labels = Object.fromEntries(subjects.map(key =>
      [key, LABELS[key] + (!trial && topics.length && !allowed.has(key) ? ' · 需开通' : '')]));
    setOptions(subject, ordered, labels, preferred);
  }

  function updateContext() {
    const detail = selectedContext.nodeTitle || selectedContext.nodeId;
    currentNode.hidden = !detail;
    currentNode.textContent = detail ? '关联考点 ' + detail : '';
  }

  function updateControls() {
    const busy = isBusy();
    const parsing = entries.some(entry => entry.state === 'pending');
    photoUpload.disabled = busy || entries.some(entry => entry.review && entry.state === 'pending');
    stage.disabled = subject.disabled = busy || Boolean(session);
    question.readOnly = busy;
    create.disabled = attach.disabled = deep.disabled = paper.disabled = busy;
    examples.querySelectorAll('button').forEach(chip => { chip.disabled = busy; });
    historyList.querySelectorAll('button').forEach(control => { control.disabled = busy; });
    exportAction.hidden = trial || !session;
    exportAction.disabled = busy;
    submit.disabled = !askController && (busy || parsing || entries.some(entry => entry.state === 'failed') ||
      (!question.value.trim() && !entries.some(entry => entry.state === 'ready')));
    submit.textContent = askController ? '■' : '↑';
    submit.title = askController ? '停止生成' : entries.some(entry => entry.review && entry.state === 'ready') ? '确认题干并解答' : '发送';
    submit.setAttribute('aria-label', submit.title);
    question.placeholder = session ? '继续追问这道题…' : '输入疑问，或拖拽、粘贴题目文件';
  }

  function clearNotice() {
    notice.replaceChildren();
    notice.hidden = true;
  }

  function renderError(error, fallback) {
    if (['deeptutor_scope_upgrade', 'deeptutor_trial_quota'].includes(error?.code)) {
      const { insight, upgrade } = error.data || {};
      const details = [insight?.chapter, insight?.model].filter(Boolean).join(' · ');
      notice.replaceChildren(node('strong', '', error.message), ...(details ? [node('p', '', details)] : []));
      const action = button(upgrade?.label || '查看学科权益', 'tool');
      action.addEventListener('click', () => !auth && error.code === 'deeptutor_trial_quota' ? onLogin?.() : onUpgrade?.(error.data));
      notice.append(action);
      notice.hidden = false;
      status(feedback);
      return;
    }
    status(feedback, errorText(error, fallback), 'error');
  }

  function renderQueue() {
    queue.hidden = !entries.length;
    queue.replaceChildren(...entries.map(entry => attachmentCard(entry, {
      description: entry.state === 'pending' ? '解析中…' : entry.error || entry.warning ||
        (attachmentCaption(entry) ? '已解析 ' + attachmentCaption(entry) : '已就绪'),
      remove: () => {
        if (isBusy()) return;
        entry.controller?.abort();
        entries = entries.filter(item => item !== entry);
        renderQueue();
      }
    })));
    updateControls();
  }

  async function parseEntry(entry) {
    const controller = new AbortController();
    entry.controller?.abort();
    entry.controller = controller;
    entry.state = 'pending';
    entry.error = '';
    entry.warning = '';
    const signal = AbortSignal.any([lifetime.signal, controller.signal]);
    try {
      entry.upload ||= entry.file;
      if (entry.kind === 'image' && !entry.prepared) {
        Object.assign(entry, await prepareImage(entry.file, entry.mimeType));
        entry.prepared = true;
      }
      if (signal.aborted) return;
      renderQueue();
      const fields = { stage: stage.value, subjectKey: subject.value };
      if (entry.review) {
        const imageDataUrl = await readImageData(entry.upload);
        signal.throwIfAborted();
        const result = await api.requestJson(OCR_ENDPOINT, {
          method: 'POST', body: { ...fields, imageDataUrl, ...(selectedContext.nodeId ? { nodeId: selectedContext.nodeId } : {}) },
          timeoutMs: 90000, signal, upgradeOnLocked: false
        });
        if (signal.aborted) return;
        const found = typeof result.questionText === 'string' ? result.questionText.trim() : '';
        if (!found) throw new Error('没有识别到清晰题干，请拍清题干与配图后重试。');
        const typed = question.value.trim();
        const note = typed && typed !== selectedContext.questionText && !found.includes(typed);
        question.value = (note ? found + '\n\n补充疑问：' + typed : found).slice(0, question.maxLength);
        entry.state = 'ready';
        status(feedback, result.needsReview
          ? '有些题干或公式需要复核。修改后可确认题干并解答。'
          : '请核对题干、公式和图中标记，再确认题干并解答。');
        question.focus({ preventScroll: true });
        return;
      }
      const data = await api.requestJson(BASE + '/attachments', {
        method: 'POST', body: multipart(fields, [entry]), timeoutMs: 60000, signal, upgradeOnLocked: false
      });
      if (signal.aborted) return;
      const parsed = data.attachments?.[0];
      if (!parsed) throw new Error('文件解析未完成，请移除后重新上传。');
      entry.pageCount = parsed.pageCount;
      entry.warning = parsed.warning || '';
      entry.state = 'ready';
      if (data.notice) status(feedback, data.notice);
    } catch (error) {
      if (signal.aborted) return;
      entry.error = errorText(error, '文件解析失败。');
      entry.state = 'failed';
      if (error?.code === 'deeptutor_scope_upgrade') renderError(error, '文件解析失败。');
    } finally {
      if (!signal.aborted) renderQueue();
    }
  }

  function addFiles(files, { review = false } = {}) {
    if (isBusy() || (review && photoUpload.disabled)) return;
    if (review) {
      entries = entries.filter(entry => !entry.review || entry.state !== 'failed');
    }
    clearNotice();
    const started = [];
    let warning = '';
    for (const file of files) {
      if (entries.length >= 5) {
        warning = '每次最多发送 5 个文件。';
        break;
      }
      const extension = file.name.split('.').pop().toLowerCase();
      const kind = ATTACHMENTS[extension] || (!file.name.includes('.') && Object.values(ATTACHMENTS).find(item =>
        item.kind === 'image' && item.mimeType === file.type));
      if (!kind || !file.size || (review && (kind.kind !== 'image' || (file.type && file.type !== kind.mimeType)))) {
        warning = ['doc', 'ppt'].includes(extension)
          ? '请将旧版 Word 或 PowerPoint 文件另存为 .docx 或 .pptx，也可以截图上传。'
          : '请选择非空的 JPG、PNG、WebP、PDF、DOCX 或 PPTX 文件。';
        continue;
      }
      if (entries.some(entry => entry.file.name === file.name && entry.file.size === file.size && entry.file.lastModified === file.lastModified)) continue;
      const size = entries.reduce((total, item) => total + (item.upload?.size ?? (item.kind === 'image' ? Math.min(item.file.size, MAX_PHOTO_BYTES) : item.file.size)), 0);
      const estimatedSize = kind.kind === 'image' ? Math.min(file.size, MAX_PHOTO_BYTES) : file.size;
      if (kind.kind !== 'image' && file.size > 8 * 1024 * 1024) {
        warning = '单个文档最大 8 MB，请裁剪后重试。';
        continue;
      }
      if (size + estimatedSize > 24 * 1024 * 1024) {
        warning = '本次附件合计不得超过 24 MB。';
        continue;
      }
      const entry = { ...kind, file, name: file.name, state: 'pending', review };
      entries.push(entry);
      started.push(entry);
    }
    renderQueue();
    status(feedback, warning, warning ? 'error' : '');
    for (const entry of started) void parseEntry(entry);
  }

  function resetEntries() {
    entries.forEach(entry => entry.controller?.abort());
    entries = [];
    renderQueue();
  }

  function renderEntitlements(access = {}) {
    const labels = Array.from(new Set([access.label, ...(!trial ? topics.map(topic => topic.label) : [])].filter(Boolean)));
    entitlements.replaceChildren(node('h2', '', '学科权益'));
    if (labels.length) {
      const chips = node('div', 'dtqa-entitlement-list');
      chips.replaceChildren(...labels.map(label => node('span', '', label)));
      entitlements.append(chips);
    } else if (trial) {
      entitlements.append(node('p', '', '基础试用'));
    }
    if (trial) {
      const action = button(auth ? '查看会员权益' : '登录保存对话', 'plain');
      action.addEventListener('click', () => auth ? onUpgrade?.({}) : onLogin?.());
      entitlements.append(action);
    }
  }

  async function loadAccess() {
    const version = viewVersion;
    try {
      const access = await api.requestJson(BASE + '/access', { signal: lifetime.signal, upgradeOnLocked: false });
      if (lifetime.signal.aborted) return;
      trial = access.trial === true;
      topics = Array.isArray(access.topics) ? access.topics : [];
      const hasQuestionContext = Boolean(selectedContext.nodeId || selectedContext.questionText || selectedContext.sourceQuestionId);
      if (!session && !hasQuestionContext && version === viewVersion) {
        const preferred = topics.find(topic => topic.stage === stage.value && topic.subjectKey === subject.value)
          || topics.find(topic => topic.stage === stage.value) || topics[0];
        selectTopic(preferred?.stage || stage.value, preferred?.subjectKey || subject.value);
      } else {
        selectTopic(stage.value, subject.value);
      }
      renderEntitlements(access);
      updateControls();
    } catch {
      if (lifetime.signal.aborted) return;
      renderEntitlements();
    }
    if (!trial) void refreshHistory();
  }

  function renderHistory() {
    historyList.replaceChildren();
    const groups = new Map(['今天', '近 7 天', '更早'].map(label => [label, []]));
    for (const item of sessions) groups.get(groupHistory(item.updatedAt)).push(item);
    for (const [label, items] of groups) {
      if (!items.length) continue;
      const section = node('section', 'dtqa-history-group');
      const list = node('ul');
      section.append(node('h2', '', label), list);
      for (const item of items) {
        const text = historyTitle(item);
        const row = node('li', 'dtqa-history-row');
        const open = button(text, 'history-link');
        open.title = text;
        open.setAttribute('aria-current', item.sessionId === session?.sessionId ? 'true' : 'false');
        open.addEventListener('click', () => { void openSession(item.sessionId); });
        const menu = node('details', 'dtqa-history-menu');
        const toggle = node('summary', '', '⋯');
        toggle.setAttribute('aria-label', '管理会话 ' + text);
        const controls = node('div');
        for (const [mode, label] of [['rename', '重命名'], ['delete', '删除']]) {
          const action = button(label, 'plain');
          action.addEventListener('click', () => {
            menu.open = false;
            manageSession(item, mode);
          });
          controls.append(action);
        }
        menu.append(toggle, controls);
        row.append(open, menu);
        list.append(row);
      }
      historyList.append(section);
    }
    updateControls();
  }

  async function refreshHistory(append = false) {
    if (trial || lifetime.signal.aborted) return;
    const revision = ++historyRequest;
    loadMore.disabled = true;
    status(historyStatus, sessions.length ? '' : '正在读取历史答疑…');
    try {
      const query = new URLSearchParams({ limit: HISTORY_PAGE_SIZE, offset: append ? historyOffset : 0 });
      const data = await api.requestJson(BASE + '/sessions?' + query, { signal: lifetime.signal, upgradeOnLocked: false });
      if (lifetime.signal.aborted || revision !== historyRequest) return;
      const rows = data.sessions || [];
      historyOffset = (append ? historyOffset : 0) + rows.length;
      const existing = new Set(append ? sessions.map(item => item.sessionId) : []);
      sessions = append ? [...sessions, ...rows.filter(item => !existing.has(item.sessionId))] : rows;
      loadMore.hidden = !data.hasMore;
      status(historyStatus, sessions.length ? '' : '完成提问后，会话会显示在这里。');
      renderHistory();
    } catch (error) {
      if (!lifetime.signal.aborted && revision === historyRequest) status(historyStatus, errorText(error, '历史答疑加载失败。'), 'error');
    } finally {
      if (revision === historyRequest) loadMore.disabled = false;
    }
  }

  function showSession(detail, { scrollToTurn = false } = {}) {
    session = detail;
    selectedContext = { ...selectedContext, stage: detail.stage, subjectKey: detail.subjectKey, nodeId: detail.nodeId };
    selectTopic(detail.stage, detail.subjectKey);
    updateContext();
    welcome.hidden = true;
    const cards = (detail.messages || []).map(turn => workbenchTurn(turn, {
      copy: copyAnalysis,
      redLight: addRedLight,
      simplify: simplifyTurn,
      grade: trial ? undefined : submitPractice
    }));
    answers.replaceChildren(...cards);
    cards.forEach(card => { void renderMath(card); });
    renderHistory();
    if (scrollToTurn && answers.lastElementChild) transcript.scrollTop = answers.lastElementChild.offsetTop - 16;
  }

  async function openSession(id) {
    if (isBusy()) return;
    if (id === session?.sessionId) {
      if (narrow.matches) setSidebar(false);
      return;
    }
    const version = ++viewVersion;
    clearNotice();
    status(feedback, '正在打开会话…');
    try {
      const data = await api.requestJson(BASE + '/session/' + encodeURIComponent(id), { signal: lifetime.signal, upgradeOnLocked: false });
      if (lifetime.signal.aborted || version !== viewVersion) return;
      resetEntries();
      question.value = '';
      selectedContext = {};
      showSession(data.session);
      transcript.scrollTop = 0;
      if (narrow.matches) setSidebar(false);
      status(feedback);
    } catch (error) {
      if (!lifetime.signal.aborted && version === viewVersion) renderError(error, '会话加载失败。');
    }
  }

  let editTarget;
  function manageSession(item, mode) {
    if (isBusy()) return;
    editTarget = { item, mode };
    const rename = mode === 'rename';
    editHeading.textContent = rename ? '重命名会话' : '删除会话';
    editInput.hidden = !rename;
    editInput.required = rename;
    editInput.value = rename ? historyTitle(item) : '';
    editMessage.hidden = rename;
    editMessage.textContent = rename ? '' : '删除“' + historyTitle(item) + '”及其中的答疑记录？';
    editConfirm.textContent = rename ? '保存' : '继续确认';
    editDialog.showModal();
    (rename ? editInput : editCancel).focus();
    if (rename) editInput.select();
  }

  async function editSession() {
    if (isBusy() || !editTarget) return;
    const { item, mode } = editTarget;
    const title = editInput.value.trim();
    if (mode === 'rename' && !title) return;
    editDialog.close();
    if (mode !== 'rename' && !await window.MrxuDialogs.ask({ title: '最终确认 · 删除会话',
      detail: `将永久删除「${historyTitle(item)}」及该会话内的全部答疑记录。`,
      accept: '删除会话', final: true })) return;
    if (lifetime.signal.aborted || isBusy()) return;
    actionPending = true;
    updateControls();
    status(feedback, mode === 'rename' ? '正在保存会话名称…' : '正在删除会话…');
    try {
      const url = BASE + '/session/' + encodeURIComponent(item.sessionId);
      await api.requestJson(url, {
        method: mode === 'rename' ? 'PATCH' : 'DELETE',
        ...(mode === 'rename' ? { body: { title } } : {}),
        signal: lifetime.signal,
        upgradeOnLocked: false
      });
      if (lifetime.signal.aborted) return;
      if (session?.sessionId === item.sessionId) {
        if (mode === 'rename') session = { ...session, title };
        else setContext({ stage: stage.value, subjectKey: subject.value });
      }
      status(feedback, mode === 'rename' ? '已重命名会话。' : '已删除会话。');
      void refreshHistory();
    } catch (error) {
      if (!lifetime.signal.aborted) renderError(error, '会话更新失败。');
    } finally {
      actionPending = false;
      if (!lifetime.signal.aborted) updateControls();
    }
  }

  function setContext(next = {}, { focus = false } = {}) {
    if (lifetime.signal.aborted) return;
    askController?.abort();
    viewVersion += 1;
    session = null;
    selectedContext = next || {};
    selectTopic(selectedContext.stage || initialStage, selectedContext.subjectKey || auth?.subjectKeys?.[0]);
    question.value = String(selectedContext.questionText ||
      (selectedContext.nodeTitle ? '请讲解考点「' + selectedContext.nodeTitle + '」' : '')).slice(0, question.maxLength);
    resetEntries();
    answers.replaceChildren();
    welcome.hidden = false;
    transcript.scrollTop = 0;
    status(feedback);
    clearNotice();
    updateContext();
    renderHistory();
    if (focus) question.focus();
  }

  function changeSubject() {
    viewVersion += 1;
    selectedContext = {};
    selectTopic(stage.value, subject.value);
    clearNotice();
    updateContext();
    for (const entry of entries) if (!entry.review) void parseEntry(entry);
    updateControls();
  }

  async function copyAnalysis(turn, control) {
    const text = (turn.sections || []).map(item => item.title + '\n' + item.markdown).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      control.textContent = '✓ 已复制';
      setTimeout(() => { control.textContent = '复制解析'; }, 1600);
    } catch {
      status(feedback, '无法访问剪贴板，请选中解析后复制。', 'error');
    }
  }

  async function updateTurn(path, turn, fields, progress, success, fallback) {
    if (isBusy() || !session) return;
    const revision = viewVersion;
    actionPending = true;
    updateControls();
    status(feedback, progress);
    try {
      const data = await api.requestJson(BASE + path, {
        method: 'POST', body: { sessionId: session.sessionId, turnId: turn.turnId, ...fields },
        signal: lifetime.signal, upgradeOnLocked: false
      });
      if (lifetime.signal.aborted || revision !== viewVersion) return;
      showSession(data.session);
      status(feedback, success);
      return data;
    } catch (error) {
      if (!lifetime.signal.aborted && revision === viewVersion) renderError(error, fallback);
    } finally {
      actionPending = false;
      if (!lifetime.signal.aborted) updateControls();
    }
  }

  async function submitPractice(turn, answer) {
    const data = await updateTurn('/practice', turn, { answer }, '正在判分…', '', '判分失败，请重试。');
    if (!data) return;
    [...answers.children].find(card => card.dataset.turnId === turn.turnId)?.querySelector('.dtqa-result')?.focus();
    if (data.practiceResult?.progressUpdated) onProgress?.({ session: data.session, turn, result: data.practiceResult });
  }

  async function addRedLight(turn) {
    await updateTurn('/red-light', turn, {}, '正在保存复习标记…', '已标记本条答疑，练习灯色不变。', '复习标记保存失败，请重试。');
  }

  function simplifyTurn(turn) {
    void submitQuestion({ simplify: true, sourceTurnId: turn.turnId });
  }

  async function submitQuestion({ simplify = false, sourceTurnId } = {}) {
    if (isBusy()) return;
    const prompt = simplify ? '请用更基础的语言和一个简单例子重讲这条回复。' : question.value.trim();
    const submitted = simplify ? [] : entries.filter(entry => entry.state === 'ready');
    if (!simplify && entries.some(entry => entry.state !== 'ready')) {
      status(feedback, '请等待文件解析完成，或移除解析失败的附件。', 'error');
      return;
    }
    if (!prompt && !submitted.length) return;
    const version = ++viewVersion;
    const fields = { stage: stage.value, subjectKey: subject.value, questionText: prompt,
      workbench: true, deepThink: deep.getAttribute('aria-pressed') === 'true', simplify };
    if (selectedContext.nodeId) fields.nodeId = selectedContext.nodeId;
    if (selectedContext.sourceQuestionId && !session && !submitted.length) fields.sourceQuestionId = selectedContext.sourceQuestionId;
    if (session) fields.sessionId = session.sessionId;
    if (sourceTurnId) fields.sourceTurnId = sourceTurnId;
    const controller = new AbortController();
    askController = controller;
    const signal = AbortSignal.any([lifetime.signal, controller.signal]);
    const isCurrent = () => !lifetime.signal.aborted && version === viewVersion;
    const draft = node('article', 'dtqa-chat-turn');
    const progress = node('p', 'dtqa-generating', '正在定位考点…');
    progress.setAttribute('role', 'status');
    draft.append(questionBubble({ studentPrompt: prompt, attachments: submitted }), progress);
    welcome.hidden = true;
    answers.append(draft);
    transcript.scrollTop = draft.offsetTop - 16;
    status(feedback);
    clearNotice();
    updateControls();
    try {
      const data = await askQuestion(api, fields, submitted, signal, message => {
        if (isCurrent() && message && progress.textContent !== message) progress.textContent = message;
      });
      if (isCurrent()) {
        if (!simplify) {
          question.value = '';
          resetEntries();
        }
        const result = data.session;
        if (trial && result.sessionId === session?.sessionId) {
          const prior = new Set(session.messages.map(turn => turn.turnId));
          result.messages = [...session.messages, ...result.messages.filter(turn => !prior.has(turn.turnId))];
        }
        showSession(result, { scrollToTurn: true });
        void refreshHistory();
      }
    } catch (error) {
      if (isCurrent()) {
        if (controller.signal.aborted) {
          status(feedback, '已停止生成。');
          void refreshHistory();
        } else {
          renderError(error, '解答失败，请稍后重试。');
        }
      }
    } finally {
      draft.remove();
      if (askController === controller) askController = undefined;
      if (!lifetime.signal.aborted) {
        welcome.hidden = Boolean(session);
        updateControls();
      }
    }
  }

  function chooseFile(accept = allFormats) {
    upload.accept = accept;
    upload.value = '';
    upload.click();
  }

  for (const example of EXAMPLES) {
    const chip = button(example.label, 'chip');
    chip.addEventListener('click', () => {
      if (example.photo && !trial) {
        photoUpload.value = '';
        photoUpload.click();
        return;
      }
      question.value ||= example.prompt;
      updateControls();
      if (example.accept) chooseFile(example.accept);
      else question.focus();
    });
    examples.append(chip);
  }

  function moveSidebar(open) {
    setSidebar(open);
    (open ? closeSidebar : sidebarToggle).focus();
  }
  sidebarToggle.addEventListener('click', () => moveSidebar(true));
  closeSidebar.addEventListener('click', () => moveSidebar(false));
  backdrop.addEventListener('click', () => moveSidebar(false));
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && sidebarOpen && !paperDialog.open && !editDialog.open) moveSidebar(false);
  }, { signal: lifetime.signal });
  narrow.addEventListener('change', event => setSidebar(!event.matches), { signal: lifetime.signal });
  setSidebar(sidebarOpen);

  loadMore.addEventListener('click', () => refreshHistory(true));
  create.addEventListener('click', () => {
    if (narrow.matches) setSidebar(false);
    setContext({ stage: stage.value, subjectKey: subject.value }, { focus: true });
  });
  stage.addEventListener('change', changeSubject);
  subject.addEventListener('change', changeSubject);
  deep.addEventListener('click', () => deep.setAttribute('aria-pressed', String(deep.getAttribute('aria-pressed') !== 'true')));
  attach.addEventListener('click', () => chooseFile());
  upload.addEventListener('change', () => addFiles(Array.from(upload.files || [])));
  photoUpload.addEventListener('change', () => addFiles(Array.from(photoUpload.files || []), { review: true }));
  question.addEventListener('input', updateControls);
  question.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || narrow.matches && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    if (!submit.disabled && !askController) form.requestSubmit();
  });
  form.addEventListener('paste', event => {
    const files = Array.from(event.clipboardData?.files || []);
    if (!files.length) return;
    event.preventDefault();
    addFiles(files);
  });
  form.addEventListener('dragover', event => {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = isBusy() ? 'none' : 'copy';
    form.classList.toggle('is-dropping', !isBusy());
  });
  form.addEventListener('dragleave', event => {
    if (!form.contains(event.relatedTarget)) form.classList.remove('is-dropping');
  });
  form.addEventListener('drop', event => {
    event.preventDefault();
    form.classList.remove('is-dropping');
    addFiles(Array.from(event.dataTransfer?.files || []));
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (askController) askController.abort();
    else void submitQuestion();
  });
  editCancel.addEventListener('click', () => editDialog.close());
  editForm.addEventListener('submit', event => {
    event.preventDefault();
    void editSession();
  });

  paper.addEventListener('click', () => {
    const useArt = (selectedContext.paperTrack || context?.paperTrack) === 'art' &&
      ['cn', 'math', 'en', 'hist', 'politics', 'geo'].includes(subject.value);
    const track = stage.value === 'junior' ? 'junior' : useArt ? 'art' : 'senior';
    const source = '/exam-photo-diagnosis?' + new URLSearchParams({ track, subject: subject.value });
    if (paperFrame.getAttribute('src') !== source) paperFrame.setAttribute('src', source);
    paperDialog.showModal();
  });
  closePaper.addEventListener('click', () => paperDialog.close());

  exportAction.addEventListener('click', async () => {
    if (isBusy() || !session) return;
    exportAction.disabled = true;
    try {
      const fileName = historyTitle(session).slice(0, 45).replace(/[\\/:*?"<>|]/g, '_') + '-深度答疑笔记.docx';
      await api.downloadBinaryDocx(BASE + '/session/' + encodeURIComponent(session.sessionId) + '/export', { fileName });
    } catch (error) {
      if (!lifetime.signal.aborted) renderError(error, '笔记导出失败。');
    } finally {
      if (!lifetime.signal.aborted) updateControls();
    }
  });

  setContext(context);
  renderEntitlements();
  void loadAccess();
  return {
    setContext(next) { setContext(next, { focus: true }); },
    destroy() {
      lifetime.abort();
      askController?.abort();
      for (const dialog of [paperDialog, editDialog]) if (dialog.open) dialog.close();
      root.replaceChildren();
      root.classList.remove('dtqa', 'dtqa-chat');
    }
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
