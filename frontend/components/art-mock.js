(() => {
  'use strict';

  const title = '真题模拟考场（21–25金考卷）';
  const subjects = {
    cn: '语文', math: '数学', en: '英语', hist: '历史', geo: '地理',
    politics: '政治', phys: '物理', chem: '化学', bio: '生物'
  };
  const aliases = { physics: 'phys', chemistry: 'chem', biology: 'bio' };
  const defaultSubjects = Object.keys(subjects).slice(0, 6);
  const kinds = { single: '单选题', multiple: '多选题', fill: '填空题', subjective: '主观题', group: '共用材料' };
  const api = () => window.MingshiV2Api;
  const session = () => api().getSessionAuth();
  const esc = text => api().escapeHtml(text);
  const subjectKey = value => aliases[value] || value;
  const subjectName = value => subjects[subjectKey(value)] || value;
  const fmt = value => value != null && Number.isFinite(Number(value)) ? Number(Number(value).toFixed(2)) : '—';
  const choice = q => q.kind === 'single' || q.kind === 'multiple';
  const autoScore = q => q.autoGraded ?? (choice(q) || (q.kind === 'fill' && q.requiresSelfScore !== true));
  const questionNo = q => q.parentNumber && !String(q.number).startsWith(String(q.parentNumber) + '(')
    && !String(q.number).startsWith(String(q.parentNumber) + '（') ? `${q.parentNumber}（${q.number}）` : q.number;
  const values = list => Array.isArray(list) ? list : (list ? [list] : []);
  const scoreable = paper => (paper.questions || []).filter(q => q.kind !== 'group');
  const math = root => window.MingshiV2App?.renderMath(root);
  const request = (path, { staff = false, body, signal } = {}) => api().requestJson(
    `/api/v1/${staff ? 'admin/' : ''}art-mock/${path}`, {
      signal, ...(body === undefined ? {} : { method: 'POST', body, timeoutMs: 45000 }), upgradeOnLocked: false
    });

  function artStudent(state, account = session()) {
    return account?.role === 'student' && Boolean(account.studentId) && !account.trial && !state?.scenePreview &&
      (['art', 'art_culture'].includes(account.gradeBand) || account.stage === 'art_culture' ||
        [account.user_scene, account.userScene, account.learnerCategory, state?.sceneCategory].includes('art_full') ||
        account.subscriptions?.some(grant => grant.allowedBand === 'art'));
  }

  function button(label, attributes = '', primary = false) {
    return `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" ${attributes}>${esc(label)}</button>`;
  }

  function options(question) {
    if (Array.isArray(question.choices)) return question.choices.map((value, index) => {
      const letter = String.fromCharCode(65 + index);
      if (typeof value === 'string') return [letter, value.replace(new RegExp('^' + letter + '[.．、]\\s*'), '')];
      return [value.key || value.label || value.id || letter, value.text ?? value.content ?? value.value ?? ''];
    });
    return Object.entries(question.choices || {});
  }

  function assetUrl(image) {
    const value = typeof image === 'string' ? image : (image?.url || image?.key || image?.path || '');
    const object = /^jinkaojuan\/[\da-f]{64}\.webp$/.exec(value);
    if (object) {
      const path = '/api/v1/art-mock/images/' + object[0];
      return api().courseAssetPath?.(path) || path;
    }
    if (!value) return '';
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin === window.location.origin &&
          /^\/api(?:\/art\/guest-trial\/course)?\/v1\/(?:admin\/)?(?:art-mock\/(?:images|assets)\/|art-gaokao-weekly\/images$)/.test(url.pathname)) {
        return url.pathname + url.search;
      }
    } catch (_) {}
    return '';
  }

  function images(collection, label) {
    const headerAuth = Boolean(api().getAccessCode());
    return values(collection).map((image, index) => {
      const src = assetUrl(image);
      return src ? `<figure class="art-mock-figure"><img ${headerAuth ? 'data-mock-asset' : 'src'}="${esc(src)}"
        alt="${esc(image?.alt || `${label} ${index + 1}`)}"></figure>` : '';
    }).join('');
  }

  async function authenticateImages(root, objectUrls) {
    const code = api().getAccessCode();
    const credentials = api().getRole() === 'admin' ? 'omit' : 'same-origin';
    const assets = new Map();
    const results = await Promise.allSettled([...root.querySelectorAll('img[data-mock-asset]')].map(async image => {
      const path = image.dataset.mockAsset;
      if (!assets.has(path)) assets.set(path, fetch(path, {
        headers: { 'X-Paper-Access-Code': code }, credentials
      }).then(async response => {
        if (!response.ok) throw new Error('无法读取附图。');
        const objectUrl = URL.createObjectURL(await response.blob());
        objectUrls.push(objectUrl);
        return objectUrl;
      }));
      image.src = await assets.get(path);
    }));
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
  }

  function questionContent(q, { showOptions = true, repeats = new Set() } = {}) {
    const media = values(q.images).filter(image => {
      const id = assetUrl(image);
      if (!id || repeats.has(id)) return false;
      repeats.add(id);
      return true;
    });
    return `<div class="art-mock-text">${esc(q.stem)}</div>${images(media, `第 ${questionNo(q)} 题插图`)}
      ${showOptions && options(q).length ? `<ul class="art-mock-options">${options(q).map(([key, value]) =>
        `<li><strong>${esc(key)}.</strong> ${esc(value)}</li>`).join('')}</ul>` : ''}`;
  }

  function sharedMaterial(paper, q) {
    const parent = q.parentNumber && paper.questions.find(item => item.kind === 'group' && item.number === q.parentNumber);
    return parent ? `<section class="art-mock-shared"><h4>第 ${esc(parent.number)} 题共用材料</h4>${questionContent(parent)}</section>` : '';
  }

  function answerText(answer) {
    if (Array.isArray(answer)) return answer.map(answerText).join('、');
    if (answer && typeof answer === 'object') return Object.values(answer).map(answerText).join('；');
    return String(answer ?? '');
  }

  function solution(q, repeats = new Set()) {
    const media = values(q.solutionImages || q.answerImages).filter(image => {
      const id = assetUrl(image);
      if (!id || repeats.has(id)) return false;
      repeats.add(id);
      return true;
    });
    return `<div class="art-mock-solution">${q.answer != null ? `<p class="art-mock-text"><strong>参考答案</strong> ${esc(answerText(q.answer))}</p>` : ''}
      ${q.explanation ? `<p class="art-mock-text"><strong>解析</strong> ${esc(q.explanation)}</p>` : ''}${images(media, `第 ${questionNo(q)} 题答案解析图`)}</div>`;
  }

  let currentDialog;
  function dialog(heading, opener) {
    if (currentDialog?.element.open) return null;
    const element = document.createElement('dialog');
    element.className = 'art-mock-dialog no-print';
    element.setAttribute('aria-labelledby', 'artMockDialogHeading');
    element.innerHTML = `<header class="art-mock-dialog-header"><div><h2 id="artMockDialogHeading">${esc(heading)}</h2>
      <p class="art-mock-message" data-mock-message role="status"></p></div>${button('关闭', 'data-mock-close')}</header>
      <div class="art-mock-dialog-body" data-mock-body></div>`;
    const ui = {
      element, body: element.querySelector('[data-mock-body]'),
      status(message = '', error = false) {
        const target = element.querySelector('[data-mock-message]');
        target.textContent = message;
        target.toggleAttribute('data-error', error);
      }
    };
    currentDialog = ui;
    element.querySelector('[data-mock-close]').onclick = () => element.close();
    element.onclose = () => {
      ui.dispose?.();
      element.remove();
      if (currentDialog === ui) currentDialog = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    document.body.append(element);
    element.showModal();
    return ui;
  }

  function selectOptions(entries, current) {
    return entries.map(([key, label]) =>
      `<option value="${esc(key)}"${String(key) === String(current) ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }

  function catalogFilters(filters, allowed) {
    const choices = Object.entries(subjects).filter(([key]) => !allowed || allowed.has(key));
    return `<form class="art-mock-row" data-mock-filters>
      <label>科目 <select class="v2-select" name="subject">${selectOptions([['', '全部科目'], ...choices], filters.subject)}</select></label>
      <label>年份 <select class="v2-select" name="year">${selectOptions([['', '全部年份'], ...[2025, 2024, 2023, 2022, 2021].map(year => [year, year])], filters.year)}</select></label>
      <label>卷区 <input class="v2-input" name="region" value="${esc(filters.region)}" maxlength="40" placeholder="如新课标Ⅰ卷"></label>
      <button class="v2-btn v2-btn-sm" type="submit">筛选</button></form>`;
  }

  function paperMeta(paper) {
    return [paper.year, subjectName(paper.subject), paper.region, paper.totalPoints > 0 ? `满分 ${fmt(paper.totalPoints)} 分` : '',
      paper.durationMinutes > 0 ? `${fmt(paper.durationMinutes)} 分钟` : ''].filter(Boolean).join(' · ');
  }

  function paperList(papers, label, idAttr = 'data-mock-paper') {
    if (!papers.length) return '<p>当前筛选范围暂无试卷。</p>';
    return `<ul class="art-mock-list">${papers.map(paper => `<li><div><strong>${esc(paper.title)}</strong>
      <span>${esc(paperMeta(paper))}${paper.published === false ? ' · 待核验或未开放' : ''}</span></div>
      ${button(label, `${idAttr}="${esc(paper.id)}"`)}</li>`).join('')}</ul>`;
  }

  function formObject(form) {
    return Object.fromEntries(new FormData(form));
  }

  function authKey() {
    const account = session();
    return account ? [account.role, account.accountId, account.studentId].join('/') : '';
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ArtMock = { title, subjects, defaultSubjects, kinds, api, session, esc, subjectKey, subjectName, fmt,
    choice, autoScore, questionNo, values, scoreable, math, request, artStudent, button, options, images, questionContent, sharedMaterial,
    answerText, solution, dialog, selectOptions, catalogFilters, paperMeta, paperList, formObject, authKey,
    assetUrl, authenticateImages };
})();
