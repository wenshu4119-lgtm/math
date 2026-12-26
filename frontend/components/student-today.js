(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const icon = (name, size) => window.MrxuIcons?.icon(name, size) || '';
  const expiry = 60000;
  const imageLimit = 12;
  const imageSize = 1024 * 1024;
  const packets = new Map();
  const images = new Map();
  // Bound background fan-out only. Explicit study actions never wait behind prefetches.
  const backgroundQueue=[];
  let running=0;
  function drain(){
    while(running<2 && backgroundQueue.length){
      const job=backgroundQueue.shift();
      if(job.owner!==cacheOwner){job.resolve();continue;}
      running++;
      Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{running--;drain();});
    }
  }
  function background(run){
    return new Promise((resolve,reject)=>{
      backgroundQueue.push({run,resolve,reject,owner:cacheOwner});
      drain();
    });
  }
  let cacheOwner = '';
  let home;

  function owner(account) {
    return account?.role === 'student' && account.studentId ? `${account.accountId || ''}:${account.studentId}` : '';
  }

  function clearImages() {
    for (const entry of images.values()) {
      entry.controller.abort();
      if (entry.url) URL.revokeObjectURL(entry.url);
    }
    images.clear();
  }

  function sync(account) {
    const next = owner(account);
    if (cacheOwner === next) return;
    cacheOwner = next;
    for (const entry of packets.values()) entry.controller.abort();
    packets.clear();
    clearImages();
  }

  function entryFor(path) {
    const entry = packets.get(path);
    return entry && (!entry.completed || performance.now() - entry.completed < expiry) ? entry : null;
  }

  function read(path, { fresh = false } = {}) {
    const options = { upgradeOnLocked: false };
    if (!cacheOwner || cacheOwner !== owner(api().getSessionAuth())) return api().requestJson(path, options);
    const previous = entryFor(path);
    if (previous && (!fresh || !previous.completed)) return previous.promise;
    if (packets.size >= 16) {
      for(const [key,record] of packets)if(record.completed){packets.delete(key);break;}
    }
    const entry = { controller: new AbortController(), data: undefined, completed: 0 };
    entry.promise = api().requestJson(path, { ...options, signal: entry.controller.signal }).then(data => {
      entry.data = data;
      entry.completed = performance.now();
      return data;
    }).catch(error => {
      if (packets.get(path) === entry) packets.delete(path);
      throw error;
    });
    packets.set(path, entry);
    return entry.promise;
  }

  function peek(path) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? entryFor(path)?.data : undefined;
  }

  function idle(action) {
    const currentOwner = cacheOwner;
    const run = () => {
      if (currentOwner && cacheOwner === currentOwner) action();
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 50);
  }

  function warmImages(...items) {
    if (navigator.connection?.saveData) return;
    const links = [...new Set(items.slice(0, 3).flatMap(item => item?.images || []))].slice(0, 4);
    for (const path of links) {
      if (typeof path !== 'string' || !/^\/api(?:\/art\/guest-trial\/course)?\/v1\/art-(?:100d|120d)\/images\/[a-f\d]{64}\.webp$/.test(path) ||
          !cacheOwner || cacheOwner !== owner(api().getSessionAuth()) || images.has(path)) continue;
      if (images.size >= imageLimit) break;
      const entry = { controller: new AbortController(), url: '' };
      images.set(path, entry);
      void fetch(path, { credentials: 'same-origin', priority: 'low', signal: entry.controller.signal }).then(async response => {
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/') ||
            Number(response.headers.get('Content-Length')) > imageSize) {
          await response.body?.cancel();
          throw new Error('image unavailable');
        }
        const image = await response.blob();
        if (images.get(path) !== entry || image.size > imageSize) throw new Error('image unavailable');
        entry.url = URL.createObjectURL(image);
      }).catch(() => {
        if (images.get(path) === entry) images.delete(path);
      });
    }
  }

  function image(url) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? images.get(url)?.url : undefined;
  }

  // Retry only the failed image. Do not recreate a question or discard typed answers.
  document.addEventListener('error', event => {
    const image = event.target;
    if (!image?.matches?.('img[data-course-image]') || !image.isConnected || image.dataset.retrying) return;
    image.dataset.retrying = 'true';
    const original = new URL(image.dataset.courseImage, location.href);
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'v2-btn v2-btn-sm';
    retry.textContent = '图片加载失败，重新加载';
    image.after(retry);
    retry.onclick = async event => {
      event.stopPropagation();
      if (retry.disabled) return;
      retry.disabled = true;
      retry.textContent = '正在重新加载…';
      let blobUrl;
      try {
        if (original.origin === location.origin) {
          const response = await fetch(original, { cache:'no-store', signal:AbortSignal.timeout(15000) });
          if (!response.ok) throw Object.assign(new Error(), { status:response.status });
          blobUrl = URL.createObjectURL(await response.blob());
        }
        if (!image.isConnected) return;
        image.src = blobUrl || original.href;
        await image.decode();
        delete image.dataset.retrying;
        retry.remove();
      } catch (error) {
        const reason = error.status === 404 ? '找不到图片' : [401,403].includes(error.status) ? '请核对登录及权限' :
          error.name === 'TimeoutError' ? '图片加载超时' : error.name === 'EncodingError' ? '图片无法解码' : '图片加载失败';
        retry.textContent = reason + '，重试';
      } finally {
        retry.disabled = false;
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      }
    };
  }, true);

  function invalidate(prefix) {
    for (const [path, entry] of packets) {
      if (path.startsWith(prefix)) {
        entry.controller.abort();
        packets.delete(path);
      }
    }
  }

  const lights = [['gray','未开始'], ['red','薄弱待消'], ['yellow','待巩固'], ['green','已过关']];
  const lightSubject = state => state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all';

  function lightSummary(enrolled, anonymous) {
    const items = lights.map(([color, label]) => {
      const content = `<i aria-hidden="true"></i><span>${label}</span><strong data-light-count="${color}">—</strong>`;
      return `<li data-tone="${color}">${enrolled ? `<button type="button" data-light-filter="${color}"
        aria-controls="studentLightResults" aria-expanded="false">${content}${icon('chevron-down', 16)}</button>` : content}</li>`;
    });
    return `<ul class="student-today-lights" aria-label="${anonymous ? '科目任务进度' : '四色消灯'}">${items.join('')}</ul>
      ${anonymous ? '<small>按课程日历统计，每科每天的背诵或基础训练各计一项。</small>' : '<small data-strategic-count hidden></small>'}
      ${enrolled ? `<section id="studentLightResults" aria-labelledby="studentLightHeading" hidden>
        <header><h2 id="studentLightHeading"></h2>
          <input type="search" data-light-search aria-label="搜索筛选结果" placeholder="搜索学科、章节或考点">
          <button type="button" data-light-close>收起</button>
        </header>
        <div data-light-list></div>
        <footer><button type="button" data-light-page="-1">上一页</button>
          <span data-light-position role="status"></span><button type="button" data-light-page="1">下一页</button>
        </footer>
      </section>` : ''}`;
  }

  function renderLightPage(ui) {
    const panel = ui.root.querySelector('#studentLightResults');
    const input = panel.querySelector('[data-light-search]');
    const term = input.value.trim().toLowerCase();
    const matches = term ? ui.points.filter(point => point.text.includes(term)) : ui.points;
    const size = 8;
    const pages = Math.ceil(matches.length / size);
    ui.page = Math.max(0, Math.min(ui.page || 0, pages - 1));
    const start = ui.page * size;
    const label = lights.find(([key]) => key === ui.light)[1];
    panel.querySelector('h2').textContent = `${label} · ${matches.length} 个考点`;
    const esc = api().escapeHtml;
    const list = panel.querySelector('[data-light-list]');
    list.innerHTML = matches.length
      ? matches.slice(start, start + size).map(point => `<div><small>${esc(point.group)}</small>
        <strong>${esc(point.title)}</strong>${point.baseline ? '<small>已登记基线评估</small>' : ''}</div>`).join('')
      : `<p>${term ? '没有匹配的考点，试试其他关键词。' : '此状态下暂无考点。'}</p>`;
    panel.querySelector('footer').hidden = pages < 2;
    panel.querySelector('[data-light-position]').textContent = pages ? `${ui.page + 1} / ${pages}` : '';
    panel.querySelector('[data-light-page="-1"]').disabled = ui.page === 0;
    panel.querySelector('[data-light-page="1"]').disabled = ui.page + 1 >= pages;
  }

  function filterLights(ui, color) {
    const panel = ui.root.querySelector('#studentLightResults');
    const input = panel.querySelector('[data-light-search]');
    if (ui.light !== color) {
      input.value = '';
      ui.page = 0;
      ui.light = color;
    }
    for (const button of ui.root.querySelectorAll('[data-light-filter]')) {
      button.setAttribute('aria-expanded', String(button.dataset.lightFilter === color));
    }
    panel.hidden = !color;
    if (!color) {
      input.oninput = null;
      ui.points = null;
      return;
    }
    // Match the overview's subject scope and exclude strategically deferred points.
    ui.points = [];
    const { state } = ui;
    store().getAllNodesForStage(state.stage, lightSubject(state)).forEach((point, sortOrder) => {
      const { light, lockedGray, baseline } = store().getNodeLightInfo(point.nodeId, { ...point, sortOrder });

      if (lockedGray || light !== color) return;
      const group = [point.subjectLabel, point.chapterTitle].filter(Boolean).join(' · ');
      const title = point.title || point.nodeId;
      ui.points.push({ group, title, baseline, text: `${group} ${title}`.toLowerCase() });
    });
    input.oninput = () => { ui.page = 0; renderLightPage(ui); };
    renderLightPage(ui);
  }
  const cards = [
    ['recitation', '背诵过关', 'book-open', 'green', '已过关'],
    ['practice', '基础训练', 'pencil', 'yellow', '进度'],
    ['review', '错题复盘', 'rotate-ccw', 'red', '待消']
  ];
  function lightsCard() {
    return `<article class="student-today-card student-lights-card" data-tone="green" data-lights-card aria-labelledby="student-lights-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon('list-checks', 24)}</span>
        <div class="student-lights-copy">
          <h2 id="student-lights-title">考点过关</h2>
          <small class="student-lights-sub">按章节逐个过关消灯 · 灰未做 / 红&lt;80% / 黄80-89% / 绿≥90%</small>
        </div>
        <div class="student-lights-stats" data-lights-card-stats role="status">
          <strong data-lights-card-ratio>读取中</strong>
          <div class="student-lights-pills" data-lights-card-breakdown></div>
        </div>
        <div class="student-today-card-actions">
          <button type="button" class="student-today-action" data-primary-action data-today-step="lights">进入考点过关</button>
        </div>
      </div>
    </article>`;
  }
  // The card names all 366 source files. The catalog shows its actual lesson count after pairing editions.
  const handouts = ['handouts', '高中数学精品', 'library-big', 'indigo', '已作答'];
  const handoutEntries = {
    handouts: 'browse', 'handouts-practice': 'practice',
    'handouts-catalog': 'catalog', 'handouts-wrong': 'wrong'
  };

  const artActions = {
    recitation: [['read', '先学卡片', 'book-open'], ['recitation', '直接检测', 'play']],
    practice: [['study', '先学详解', 'book-open'], ['practice', '直接检测', 'play']],
    review: [['review', '错题复盘', 'rotate-ccw']]
  };

  function card([key, title, glyph, color, metric], art, enrolled) {
    // 183 lessons. The student and teacher editions count as a single lesson.
    const math = key === 'handouts';
    const ordinary = { recitation: '开始背诵', practice: '开始训练', review: '复盘错题' };
    if (!art && key === 'practice') metric = '题 · 今日已练';
    const actions = math ? [['handouts', '选学精讲', 'book-open'], ['handouts-practice', '开始自测', 'play']]
      : art ? artActions[key] : [[key, ordinary[key], 'play']];
    const tools = math ? toolButton('handouts-catalog', '讲义目录', 'folder-open') +
      toolButton('handouts-wrong', '精讲错题', 'rotate-ccw') : '';
    return `<article class="student-today-card" data-tone="${color}" ${art && !enrolled ? 'data-art-task' : ''} aria-labelledby="student-${key}-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon(glyph, 32)}</span>
        ${math ? '<div class="student-handout-heading">' : ''}<h2 id="student-${key}-title">${title}</h2>
        ${math ? `<small class="student-lesson-subtitle">高中数学 · 183讲</small></div>
          <details class="student-handout-count"><summary class="student-handout-subtitle" title="高中数学 · 366份精讲（含教师版和学生版）">高中数学 · 366份精讲</summary>
          <div><strong>学生目录 · 183讲</strong><p data-handout-breakdown aria-live="polite"></p>
          <p>正式学生账号均可选学，高中数学以外的学段和科目无需完成。</p>
          <p>183 讲 × 师生双版＝366 份。每讲含学生版和教师版各一份，目录按讲次合并展示。已作答包含错题，精讲错题按最后一次结果单独统计。</p></div></details>` : ''}
        <span class="student-today-metric" id="student-${key}-metric" data-today-metric="${key}" data-pending title="${metric}" role="status">读取中</span>
        <div class="student-today-card-actions">${actions.map(([action, label, symbol], index) => `
          <button type="button" class="student-today-action" ${index === 0 ? 'data-primary-action' : ''} data-today-step="${action}"
            ${art || math ? '' : `aria-labelledby="student-${key}-title student-${key}-action"`}
            aria-describedby="student-${key}-metric" aria-haspopup="dialog">${icon(symbol, 22)}<span id="student-${key}-action${index || ''}">${label}</span></button>`).join('')}</div>
      </div><div class="student-today-card-tools" data-today-tools="${key}" ${tools ? '' : 'hidden'}>${tools}</div>
    </article>`;
  }

  function setMetric(root, key, value) {
    const element = root.querySelector(`[data-today-metric="${key}"]`);
    if (!element) return;
    element.dataset.metricTitle ??= element.title;
    element.title = typeof value === 'string' && /[\u3400-\u9fff]/.test(value) ? '' : element.dataset.metricTitle;
    const next = value == null ? '读取中' : String(value);
    if (key === 'handouts' && !/^\d+\/\d+$/.test(next)) delete element.dataset.brief;
    if (element.textContent !== next) element.textContent = next;
    element.toggleAttribute('data-pending', value == null);
  }

  function metricRetry(ui, key, action) {
    if (ui.root.querySelector(`[data-today-metric="${key}"] button`)) return;
    setMetric(ui.root, key, '');
    const target = ui.root.querySelector(`[data-today-metric="${key}"]`);
    if (!target) return;
    target.title = '';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'v2-btn v2-btn-sm';
    retry.textContent = '读取失败，重试';
    retry.onclick = async () => {
      if ((!action && ui!==home)||retry.disabled) return;
      retry.disabled=true;
      setMetric(ui.root,key,null);
      if(action)return action();
      if(key==='handouts')return refreshHandouts(ui);
      if(key==='recitation')return readRecitationCount(ui,store().todayShanghaiIso(),true);
    };
    target.replaceChildren(retry);
  }

  function toolButton(key, label, glyph) {
    return `<button type="button" data-today-tool="${key}" class="student-today-tool" aria-haspopup="dialog">${icon(glyph, 24)}${label}</button>`;
  }

  window.addEventListener('mrxu-handout-scored', () => {
    if (home?.root?.isConnected && home.root.querySelector('[data-handout-breakdown]')) void refreshHandouts(home);
  });

  function writeHandoutReport(ui, data) {
    const host=ui.root.querySelector('[data-handout-report]');
    if(!host || home!==ui)return;
    const esc=api().escapeHtml;
    if(data.error){
      host.innerHTML='<h2>高中数学精品</h2><p>暂时未能读取精讲记录。请稍后重试。</p><button type="button" class="v2-btn" data-refresh-handout-report>重新读取</button>';
      host.querySelector('button').onclick=()=>{if(home===ui)void refreshHandouts(ui);};
      return;
    }
    const {documents,completed,correct,wrong,held,practiceId}=data;
    if(!documents.length){host.hidden=true;return;}
    host.hidden=false;
    const latest=documents.filter(d=>d.lastAttemptAt).sort((a,b)=>b.lastAttemptAt.localeCompare(a.lastAttemptAt))[0];
    const observed=completed+held;
    const pending=documents.reduce((n,d)=>n+Number(d.awaitingCount??d.pendingCount??0),0);
    const recentLesson=latest?.title?.replace(/（学生版）(?:\s*-.*)?$/u,'');
    const stamp=latest && new Date(latest.lastAttemptAt).toLocaleString('zh-CN',
      {timeZone:'Asia/Shanghai',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
    host.innerHTML=`<h2>高中数学精品</h2>
      ${observed ? `<p class="study-memo">已作答 ${observed} 题，最近答对 ${correct} 题，精讲错题 ${wrong} 题。</p>
        ${pending?`<p>待教师复核 ${pending} 题。自评不计正确，尚在核对的重做题沿用上次核验结果。</p>`:''}
        ${latest?`<p>最近作答　${esc(stamp)}（北京时间）<br>${esc(recentLesson||latest.title)}</p>`:''}
        <p>按每题最近一次核验统计。此处只计精讲自测，与基础训练、隔日复测分别记录。</p>` :
        '<p>选一讲进入自测，提交第一题后，这里会列出已作答、答对和待复核的题数。</p>'}
      <div class="handout-report-actions">
        ${wrong?`<button type="button" class="v2-btn v2-btn-primary" data-report-handouts="wrong">复习 ${wrong} 道精讲错题</button>`:''}
        <button type="button" class="v2-btn" data-report-handouts="browse">${practiceId?'继续本轮自测':observed?'回到精讲':'选学一讲'}</button>
      </div>`;
  }

  async function refreshHandouts(ui) {
    ui.handoutRequest?.abort();
    const request = ui.handoutRequest = new AbortController();
    try {
      const fetchSummary=async()=>{
        const data=await api().requestJson('/api/student/senior-math-jingjiang/documents',{
          signal:request.signal,upgradeOnLocked:false,cache:'no-store'
        });
        if(!Array.isArray(data?.documents))throw new Error('精讲记录返回不完整');
        return data;
      };
      const {documents,practiceId}=await fetchSummary();
      if (home !== ui || ui.handoutRequest !== request) return;
      const readAction = ui.root.querySelector('#student-handouts-action');
      const quizAction = ui.root.querySelector('#student-handouts-action1');
      if (readAction) readAction.textContent = practiceId ? '返回本轮' : '选学精讲';
      if (quizAction) quizAction.textContent = practiceId ? '继续自测' : '开始自测';
      const catalog = ui.root.querySelector('[data-today-tool="handouts-catalog"]');
      if (catalog && documents.length) {
        const label = catalog.querySelector('[data-lesson-count]') || document.createElement('span');
        label.dataset.lessonCount = '';
        label.textContent = '（' + documents.length + '讲）';
        catalog.append(label);
      }
      let completed = 0, total = 0, wrong = 0, correct = 0, held=0;
      for (const doc of documents) {
        completed += doc.completedCount;
        held += Number(doc.pendingCount || 0);
        wrong += doc.wrongCount || 0;
        correct += doc.correctCount || 0;
        total += doc.questionCount;
      }
      writeHandoutReport(ui,{documents,completed,correct,wrong,held,practiceId});
      const link = ui.root.querySelector('[data-today-tool="handouts-wrong"]');
      if (link) {
        const label = link.querySelector('[data-wrong-count]') || document.createElement('span');
        label.dataset.wrongCount = '';
        label.textContent = wrong ? '（' + wrong + '）' : '';
        link.append(label);
      }
      const metric = ui.root.querySelector('[data-today-metric="handouts"]');
      if (metric) {
        const summary = '本版已作答 ' + (completed+held) + ' 题，最近答对 ' + correct + ' 题，精讲错题 ' + wrong + ' 题。'+(held?'另有 '+held+' 题待教师复核，自评未计正确。':'')+'换版仅沿用题目与判分依据均一致的文本题记录。';
        metric.dataset.metricTitle = summary;
        if (total) metric.dataset.brief = '已作答';
        else delete metric.dataset.brief;
        const breakdown = ui.root.querySelector('[data-handout-breakdown]');
        if (breakdown) breakdown.textContent = total ? summary : '';
      }
      setMetric(ui.root, 'handouts', total ? `${completed+held}/${total}` : '暂无内容');
    } catch (error) {
      if (home !== ui || ui.handoutRequest !== request || request.signal.aborted) return;
      const report=ui.root.querySelector('[data-handout-report]');
      if(report){
        if([402,403].includes(error.status))report.hidden=true;
        else writeHandoutReport(ui,{error:true});
      }
      if ([402,403].includes(error.status)) setMetric(ui.root, 'handouts', '未开通');
      else metricRetry(ui, 'handouts');
    }
  }

  function openHandouts(ui, entry, opener,shortCount=0) {
    const reader = ui.dialog = components.StudentHandouts.open({ entry, opener,shortCount, onClose() {
      if (home !== ui || ui.dialog !== reader) return;
      ui.dialog = null;
      ui.restoreNav = null;
      if (ui.state.studentView === 'handouts') {
        history.replaceState(history.state, '', ui.source?'/student?view='+ui.source:'/student');
        window.MingshiV2App.renderApp();
      }
      if(home===ui && !ui.root.querySelector("[data-art-grid]"))void refreshHandouts(ui);
      else if(ui.source==='report')home?.root?.querySelector('[data-handout-report]')?.focus({preventScroll:true});
      else if(ui.source)home?.root?.querySelector(ui.source==='resources'?'[data-resource=handouts]':'[data-from-handouts]')?.focus({preventScroll:true});
    } });
    // The native modal makes everything outside it inert. Keep the existing navigation
    // reachable and restore the same DOM node before the reader removes itself.
    const nav = document.getElementById('v2TopNavRoot');
    if (nav && nav.childElementCount) {
      const slot = document.createComment('student navigation');
      nav.before(slot);
      reader.prepend(nav);
      ui.restoreNav = () => {
        if (nav.parentElement === reader) slot.replaceWith(nav);
      };
      reader.addEventListener('close', ui.restoreNav, { capture: true, once: true });
    }
  }

  const recitationQueue = date => `/api/v1/art-sprint/recitation/offline/summary?${new URLSearchParams({ date })}`;

  function openOrdinary(ui, key, opener) {
    const modules = window.MingshiV2Modules;
    const { state } = ui;
    const dialog = document.createElement('dialog');
    const title = cards.find(card => card[0] === key)[1];
    dialog.className = 'student-today-dialog';
    dialog.setAttribute('aria-labelledby', 'student-task-title');
    dialog.innerHTML = `<header><h2 id="student-task-title">${title}</h2><button type="button" data-task-close>${icon('chevron-left', 24)}返回</button></header><div data-task-content></div>`;
    const target = dialog.querySelector('[data-task-content]');
    dialog.querySelector('[data-task-close]').onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      if (home !== ui) return;
      opener.focus({ preventScroll: true });
      if (key === 'practice' || key === 'recitation') refreshOrdinary(ui, true);
    };
    document.body.append(dialog);
    ui.dialog = dialog;
    dialog.showModal();
    if (key === 'recitation') {
      modules.ModuleSceneStudy.renderTodayRecitation(target, state, {
        subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined,
        compact: true,
        onVerified: () => refreshOrdinary(ui, true)
      });
    } else if (key === 'practice') modules.Module4Exam.render(target, state, { view: 'targeted' });
    else if(window.StudentBlindPractice?.mountCycles) reviewHub(ui,target,opener);
    else modules.ModuleSceneStudy.renderTodayReview(target, state, { compact: true });
  }

  function reviewHub(ui,host,opener) {
    const account=api().getSessionAuth();
    const paid=api().hasPremiumAccess?.();
    const wrong=ui.root.querySelector('[data-wrong-count]')?.textContent||'';
    const grouped=ui.art && !ui.art.freeArt && components.ArtLearning;
    host.innerHTML=`<section class="review-hub" data-review-hub>
      ${grouped?'<div data-art-reviews></div><h2>其他复盘与专项训练</h2>':''}
      <div class="scene-actions" role="group" aria-label="切换错题来源">
        ${ui.art&&!grouped?'<button class="v2-btn" type="button" data-from-art="recitation-review">背诵错卡</button><button class="v2-btn" type="button" data-from-art="practice-review">基础错题</button>':''}
        <button class="v2-btn" type="button" data-from-ordinary>普通复盘</button>
        <button class="v2-btn" type="button" data-from-handouts>精品错题${api().escapeHtml(wrong)}</button>
      </div>
      ${paid?'<div data-variant-queue></div>':'<p>免费摸底的隔日与第七天复测，可在今日学习的首练记录中继续。</p>'}
      <div data-ordinary-errors></div></section>`;
    if(grouped) grouped.review(host.querySelector('[data-art-reviews]'),ui.art);
    const ordinary=host.querySelector('[data-ordinary-errors]');
    const openOrdinaryReview=()=>{
      if(!paid){
        ordinary.innerHTML='<p class="study-memo">正式复盘会在完成课程训练后开放。免费练习可回到今日学习查看首练记录，继续隔日复测。</p><a class="v2-btn" href="/student">查看今日学习</a>';
        return;
      }
      if (!ordinary.childElementCount)window.MingshiV2Modules.ModuleSceneStudy.renderTodayReview(ordinary, ui.state, {compact:true});
      ordinary.tabIndex=-1;
      ordinary.focus({preventScroll:true});
    };
    host.querySelector('[data-from-ordinary]').onclick=()=>{openOrdinaryReview();ordinary.scrollIntoView({block:'nearest'});};
    if (!ui.art&&paid) openOrdinaryReview();
    const go=callback=>{
      const current=host.closest('dialog');
      if(current){current.addEventListener('close',()=>{if(home===ui)callback();},{once:true});current.close();}
      else callback();
    };
    host.querySelectorAll('[data-from-art]').forEach(btn=>btn.onclick=()=>go(()=>ui.art.open(btn.dataset.fromArt,opener)));
    host.querySelector('[data-from-handouts]').onclick=()=>go(()=>{
      ui.handoutEntry={entry:'wrong',opener};
      window.MingshiV2App.navigateStudentView('handouts');
    });
    if(paid&&account?.studentId) void window.StudentBlindPractice?.mountCycles(host.querySelector('[data-variant-queue]'));
  }

  async function prepareOffline(ui, fresh, localOnly = false) {
    const host = ui.root.querySelector('[data-today-tools="recitation"]');
    const offline = window.MingshiOfflineRecitation;
    if (!host || !offline || ui.state.scenePreview || !api().hasPremiumAccess?.()) return;
    const revision = ui.offlineRevision = (ui.offlineRevision || 0) + 1;
    let details = host.querySelector('[data-offline-status]');
    if (!details) {
      details = document.createElement('details');
      details.dataset.offlineStatus = '';
      details.innerHTML = '<summary>准备离线包…</summary><p role="status"></p>' +
        '<a class="student-today-tool" href="/public/offline-recitation.html">打开离线背诵</a>' +
        '<button class="student-today-tool" type="button">更新背诵包</button>';
      details.querySelector('button').onclick = () => refreshOrdinary(ui, true);
      host.replaceChildren(details);
      host.hidden = false;
    }
    const refresh = details.querySelector('button');
    refresh.disabled = true;
    const pack = await offline.load({ refresh:fresh, localOnly }).catch(() => null);
    if (home !== ui || revision !== ui.offlineRevision) return;
    const ready = pack?.offlineReady && pack.date === store().todayShanghaiIso();
    const count = ready ? pack.items.length : 0;
    const pending = ready ? pack.pendingCount : 0;
    const rejected = ready && pack.items.find(item => item.syncRejected);
    details.querySelector('summary').textContent = !ready ? '离线包未就绪' : !count ? '暂无离线内容' :
      pending ? '待同步 ' + pending + ' 条' : rejected ? '有记录未通过' : '可离线背诵 · ' + count + ' 条';
    const synced = pack?.syncedAt ? '最近更新 ' + new Date(pack.syncedAt).toLocaleTimeString('zh-CN', { timeZone:'Asia/Shanghai' }) : '';
    details.querySelector('p').textContent = ready
      ? [synced, '待同步 ' + pending + ' 条', rejected && (rejected.reason || '同步未通过') + '，请重新核对'].filter(Boolean).join(' · ')
      : '请检查网络与本机存储后重试。';
    details.querySelector('a').hidden = !count;
    refresh.disabled = false;
  }

  window.addEventListener?.('mrxu-offline-result', () => {
    if (home && !home.art) void prepareOffline(home, false, true);
  });

  async function readRecitationCount(ui,date,fresh){
    const revision=ui.countRevision=(ui.countRevision||0)+1;
    const current=()=>home===ui && ui.countRevision===revision;
    try{
      const data=await read(recitationQueue(date),{fresh});
      if(!current())return;
      if(!data?.ok||!Number.isInteger(data.total))return metricRetry(ui,'recitation');
      setMetric(ui.root,'recitation',data.total?`${data.passed}/${data.total}`:'暂无内容');
    }catch(error){
      if(!current())return;
      if([402,403].includes(error.status))setMetric(ui.root,'recitation','未开通');
      else metricRetry(ui,'recitation');
    }
  }

  function refreshOrdinary(ui, fresh = false) {
    const { state, root } = ui;
    const date = store().todayShanghaiIso();
    const account = api().getSessionAuth();
    const free = !(api().hasPremiumAccess?.(account) || api().getArtLearningScope?.(account)?.internal);
    // Count submitted targeted exams, including server-synced revisions only once.
    const shanghai = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' });
    const attempts = new Map();
    for (const report of state.examReports || []) {
      if (report.stage !== state.stage || report.type !== 'targeted' || report.isArtDemoReport ||
          (state.activeScene === 'weekend_burst' && report.subjectKey !== state.selectedSubject)) continue;
      const time = Date.parse(report.createdAt);
      if (Number.isFinite(time) && shanghai.format(time) === date) {
        attempts.set(report.attemptId || report.reportId, Number(report.totalQuestions) || 0);
      }
    }
    setMetric(root, 'practice', free ? '诊断体验' : [...attempts.values()].reduce((sum, n) => sum + n, 0));
    if (ui.metricsDate === date && !fresh) return;
    ui.metricsDate = date;
    idle(async () => {
      if (home !== ui) return;
      const revision = ui.metricsRevision = (ui.metricsRevision || 0) + 1;
      const current = () => home === ui && ui.metricsRevision === revision;
      if (free) setMetric(root, 'recitation', '体验');
      else {
        // Preparing a first pack can assign today's material. Read the total afterwards.
        await prepareOffline(ui, fresh);
        if (!current()) return;
        void readRecitationCount(ui,date,fresh);
      }
      if (!navigator.connection?.saveData) {
        void window.MingshiV2Modules.ModuleSceneStudy?.prefetchTodayRecitation(ui.state, {
          subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined
        });
      }
    });
  }

  function bindPriority(ui,account) {
    const root=ui.root.querySelector('[data-priority]');
    if (!root) return;
    const esc=api().escapeHtml;
    const student=account.studentId;
    const weak=ui.state.wrongBank?.find(item=>!item.resolved && (!item.stage || item.stage===ui.state.stage));
    const secondary=ui.state.stage!=='junior';
    let minutes=5;
    const key='mrxu.today.minutes.'+student;
    try {const last=Number(sessionStorage.getItem(key)); if ([5,15,30].includes(last)) minutes=last;}catch{}
    function update() {
      const shortCount=({5:2,15:5,30:10})[minutes];
      const subject=weak?.subjectKey || account.enrolledSubjects?.[0] || account.subscriptions?.find(s=>s.allowedSubject)?.allowedSubject ||
        (ui.state.selectedSubject!=='all' && ui.state.selectedSubject) || 'math';
      const art=!!ui.art;
      const repeat=!art && account.membershipStatus==='free' && ui.signedPractice && minutes!==30;
      const handout=secondary && !art && account.membershipStatus==='free' && minutes!==5 && !repeat;
      const sample=!secondary && !art && account.membershipStatus==='free' && minutes===30;
      const free=account.membershipStatus==='free';
      const title=repeat ? (minutes===5?'重做首练 · '+ui.signedPractice.topic:'回看摸底原卷') : art ? (minutes===5?'先学三张卡':minutes===15?'读例题，再练同类题':'完成一组闭卷训练') :
        handout?'高中数学精品自测':sample?'读样卷，独立重做一题':free?(minutes===15?'五题摸底后再做针对练习':'做五题摸底，找到第一处失分'):
          weak?'先补最早未订正的考点':'完成一组基础练习';
      const condition=repeat ? (minutes===5?'独立重做一题，核对第一步。重练不改成绩和复测时间。':'重答已做过的摸底题，核对每题错因。不占用新额度。') : art ? (minutes===5?'翻卡后做 3 卡短练，按空核对。':minutes===15?'学完一个考点，独立练一题。':'完成当科训练，正确率达到 90% 亮绿灯。') :
        handout?`先做 ${shortCount} 题，核验后订正错项。` : sample?'读一份样卷讲义，遮住答案写出关键步骤，再核对错因。':
          free ? (minutes===15?'提交 5 题，再练报告推荐的薄弱项，写出错因。':'答完 5 题并找出最需要补的考点。') :
        `最多 ${shortCount} 题，独立作答后核对过程，正确率达到 90% 亮绿灯。`;
      root.innerHTML=`<div class="priority-copy"><span>今日优先 · 约 ${minutes} 分钟</span>
        <h2>${esc(title)}</h2><p>${esc(condition)}</p></div>
        <div class="priority-actions"><div role="group" aria-label="选择练习时长">${[5,15,30].map(n=>`<button type="button"
          aria-pressed="${minutes===n}" data-duration="${n}">${n} 分钟</button>`).join('')}</div>
        <button type="button" data-priority-start>${art && ui.art.freeArt?'进入免费体验':'开始这项任务'}</button></div>`;
      for (const choice of root.querySelectorAll('[data-duration]')) choice.onclick=()=>{
        if (home!==ui || api().getSessionAuth()?.studentId!==student) return;
        minutes=Number(choice.dataset.duration);
        window.MrxuPreferences?.choose('practiceMinutes',String(minutes),root);
        try{sessionStorage.setItem(key,String(minutes));}catch{}
        update();root.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      };
      const begin=root.querySelector('[data-priority-start]');
      begin.onclick=()=>{
        if (home!==ui || api().getSessionAuth()?.studentId!==student) return;
        if (repeat) return location.assign('/exam-photo-diagnosis?'+new URLSearchParams({
          track:ui.signedPractice.track,resumePractice:'1',repeat:minutes===5?'first':'screen'}));
        if (art) return ui.art.open(minutes===5?'read':minutes===15?'study':'practice',begin);
        if (handout) {
          ui.handoutEntry={entry:'practice',opener:begin,shortCount};
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (!free && window.MingshiV2Modules.ModuleQbank?.openScope?.({stage:ui.state.stage,subjectKey:subject,
          nodeId:weak?.nodeId||'',shortCount,scopeLabel:minutes+' 分钟短练'})) return;
        location.assign('/exam-photo-diagnosis?'+new URLSearchParams({
          ...(sample?{sample:subject}:{quick:'1',minutes}),track:secondary?'senior':'junior',subject}));
      };
    }
    ui.refreshPriority=update;
    update();
    if(!ui.state.scenePreview)window.MrxuPreferences?.watch('practiceMinutes',root,value=>{
      if (home!==ui || api().getSessionAuth()?.studentId!==student || minutes===Number(value)) return;
      if (root.contains(document.activeElement)) return false;
      minutes=Number(value);
      try{sessionStorage.setItem(key,value);}catch{}
      update();
    });
  }

  async function resumeScreening(ui,claim=false) {
    const box=ui.root.querySelector('[data-first-practice]');
    if (!box) return;
    const query=new URLSearchParams(location.search);
    const intent=query.get('task')==='first-practice';
    try {
      const data=await api().requestJson('/api/public/enrollment/quick-progress',{method:'POST',body:{claim},upgradeOnLocked:false});
      if (home!==ui || !box.isConnected || !data?.practice) return;
      const {saved,topic,nextOn,completed,label,steps,track}=data.practice;
      const recommended=ui.root.querySelector('[data-priority]');
      const due = nextOn && nextOn<=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
      const text=completed?'已完成三轮练习':due?'今天可做，约 3 分钟':nextOn+' 开放';
      if(recommended){
        ui.signedPractice=saved && steps>0 ? data.practice : null;
        recommended.hidden=Boolean(due || !saved);
        if(!recommended.hidden && ui.signedPractice)ui.refreshPriority?.();
      }
      const safe=api().escapeHtml;
      box.innerHTML=`<div class="student-practice-progress"><div><strong>${safe(label)} · ${safe(topic)}</strong>
        <p>${safe(text)}　进度 ${steps}/3</p></div>
        ${saved?'':'<button type="button" class="v2-btn v2-btn-primary" data-practice-bind>保存到当前账号</button>'}
        ${due?`<a class="v2-btn v2-btn-primary" href="/exam-photo-diagnosis?track=${encodeURIComponent(track)}&amp;resumePractice=1">继续练习</a>`:''}</div>`;
      box.hidden=false;
      const btn=box.querySelector('[data-practice-bind]');
      if (btn) btn.onclick=async()=>{btn.disabled=true;await resumeScreening(ui,true);btn.disabled=false;};
      if (intent) {
        query.delete('task');
        history.replaceState(history.state,'',location.pathname+(query.size?'?'+query:'')+location.hash);
        if (btn) btn.focus();
      }
    } catch (error) {
      if (home!==ui || !box.isConnected || !(claim || intent)) return;
      box.hidden=false;
      box.innerHTML='<p>首练记录暂未同步，请在原设备检查登录账号。</p><button class="v2-btn" type="button">重新读取进度</button>';
      box.querySelector('button').onclick=()=>resumeScreening(ui);
    }
  }

  function openPhase(ui,opener) {
    const d=document.createElement('dialog');
    d.className='student-today-dialog phase-study';
    d.setAttribute('aria-label','面授阶段检测');
    d.innerHTML='<header><h2>面授阶段检测</h2><button type="button" data-task-close>返回</button></header><div data-phase-host></div>';
    d.querySelector('[data-task-close]').onclick=()=>d.close();
    ui.dialog=d;
    d.addEventListener('close',()=>{if(ui.dialog===d)ui.dialog=null;d.remove();if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
    document.body.append(d);d.showModal();
    window.MingshiV2Modules.ModuleFamilyReport.renderPhaseMocks(d.querySelector('[data-phase-host]'),ui.state);
  }

  function learningHub(root,state,account,art,view) {
    const key=cacheOwner+'/hub/'+view+'/'+state.stage+'/'+account.membershipStatus;
    if(home?.key===key&&home.root===root&&root.querySelector('[data-learning-hub]')){
      home.state=state;home.art=art;return;
    }
    close();
    const review=view==='review';
    const track=art?'art':state.stage==='junior'?'junior':'senior';
    const quick='/exam-photo-diagnosis?quick=1&amp;track='+track;
    const link=(route,title,desc,symbol,url)=>'<a class="study-source" href="'+url+'" '+
      (route?'data-resource="'+route+'"':'')+'>'+icon(symbol,22)+'<span><strong>'+title+'</strong><small>'+desc+'</small></span>'+icon('chevron-right',18)+'</a>';
    const resources=[
      link('knowledge','知识库','按教材和章节查概念、例题与方法。','book-open','/knowledge'),
      link('','资料目录（全部资料 / 72篇古诗文）','查看全部整套资料、必背古诗文（72篇）原文与默写，点击即可在线阅读。','library-big','/content-library'),
      link('','必背古诗文（72篇）','直达《劝学》《师说》等 72 篇必背古诗文全文与默写。','book-open','/content-library?q=72%E7%AF%87%E5%BF%85%E8%83%8C%E5%8F%A4%E8%AF%97%E6%96%87'),
      link('qbank','题库','选学科和考点，按题型完成练习。','library-big','/qbank'),
      link('handouts','高中数学精品','183 讲，每讲含学生版和教师版，共 366 份。','book-open','/student?view=handouts'),
      link('deeptutor','答疑','带着题目或步骤提问，查看之前的解答。','circle-help','/deeptutor')
    ].join('');
    const mock=art&&!art.freeArt?'<button type="button" class="study-source" data-placement>'+icon('shield-check',22)+
      '<span><strong>艺考全脱产摸底卷</strong><small>已开通全脱产课程的学员按科计时作答，用于入学定级。</small></span>'+icon('chevron-right',18)+'</button>':
      art?'<p class="study-memo">全脱产摸底卷用于入学定级，需开通艺考全脱产课程。当前可先完成三分钟快测。</p>':'';
    root.innerHTML='<section class="student-today student-learning-hub" data-learning-hub="'+view+'" aria-labelledby="v2WorkspaceTitle">'+
      '<h1 id="v2WorkspaceTitle" tabindex="-1">'+(review?'错题复盘':'学习资料')+'</h1><section hidden data-first-practice aria-label="已有快测与复测进度"></section>'+
      (review?'<div data-review-home></div>':'<div class="study-sources">'+resources+'</div><h2>诊断与测评</h2><div class="study-sources">'+
        link('','三分钟快测 · 免费 5 题','初步找出薄弱点，完成后可针对练习。','clock',quick)+
        link('','拍卷诊断','上传已做试卷，查看失分位置。','file-pen-line','/exam-photo-diagnosis?track='+track)+mock+
        (api().hasPremiumAccess?.(account)?'<button type="button" class="study-source" data-stage-exam>'+icon('clipboard-list',22)+
          '<span><strong>面授阶段检测</strong><small>每完成 4 次两小时面授，按已学考点开卷。回填后请教师核验原卷。</small></span>'+icon('chevron-right',18)+'</button>':'')+'</div>')+
      '</section>';
    home={root,key,state,art,hub:view,owner:cacheOwner};
    void resumeScreening(home);
    if(review){
      reviewHub(home,root.querySelector('[data-review-home]'),root.querySelector('h1'));
    }else{
      for(const a of root.querySelectorAll('[data-resource]'))a.onclick=e=>{
        if(e.metaKey||e.altKey||e.shiftKey||e.ctrlKey||home?.key!==key)return;
        e.preventDefault();
        if(a.dataset.resource==='handouts')home.handoutEntry={entry:'browse',opener:a};
        if(a.dataset.resource==='deeptutor')window.MingshiV2App.navigateModule('deeptutor');
        else window.MingshiV2App.navigateStudentView(a.dataset.resource);
      };
      root.querySelector('[data-placement]')?.addEventListener('click',event=>components.ArtMock?.openStudent(event.currentTarget,'placement'));
      root.querySelector('[data-stage-exam]')?.addEventListener('click',event=>openPhase(home,event.currentTarget));
    }
  }

  function renderLightsScene(root, state) {
    const key = `${cacheOwner}/lights/${state.stage}`;
    const stats = store().getStageOverviewStats(state.stage, lightSubject(state));
    const summaryText = `已绿 ${Number(stats.green) || 0} / ${Number(stats.total) || 0} · 红 ${Number(stats.red) || 0} · 黄 ${Number(stats.yellow) || 0} · 灰 ${Number(stats.gray) || 0}${stats.lockedGray ? ` · 战略暂缓 ${stats.lockedGray}` : ''}`;
    if (home?.key !== key || home.root !== root || !root.querySelector('[data-student-lights-view]')) {
      close();
      root.innerHTML = `<section class="student-today student-lights-scene" data-student-lights-view aria-labelledby="v2WorkspaceTitle">
        <header class="student-lights-scene-head">
          <div class="student-lights-scene-nav">
            <button type="button" class="v2-btn v2-btn-sm" data-lights-back>${icon('chevron-left', 18)}返回今日学习</button>
            <h1 id="v2WorkspaceTitle" tabindex="-1">考点过关</h1>
          </div>
          <div class="student-lights-scene-summary" data-lights-scene-summary role="status"></div>
        </header>
        <div data-student-lights-host></div>
      </section>`;
      home = { root, key, state, hub: 'lights', owner: cacheOwner };
      root.querySelector('[data-lights-back]')?.addEventListener('click', () => {
        window.MingshiV2App.navigateStudentView('today');
      });
    }
    home.state = state;
    const summaryEl = root.querySelector('[data-lights-scene-summary]');
    if (summaryEl && summaryEl.textContent !== summaryText) summaryEl.textContent = summaryText;
    const host = root.querySelector('[data-student-lights-host]');
    if (host) window.MingshiV2Modules?.Module1Lights?.render(host, state, { studentPassMode: true });
  }

  function render(root, state, account, art) {
    sync(account);
    if (!root) return;
    const enrolled = Boolean(cacheOwner && account.accountId && !account.trial && !account.anonymousCourse);
    if(enrolled&&state.studentView==='lights')return renderLightsScene(root,state);
    if(enrolled&&['resources','review'].includes(state.studentView))return learningHub(root,state,account,art,state.studentView);
    const source=home?.owner===cacheOwner&&state.studentView==='handouts'?home.hub:null;
    const transfer=source?home.handoutEntry:null;
    const report = enrolled && state.studentView === 'report';
    const artGrid = enrolled && art && !art.freeArt && !report && components.ArtLearning;
    const showWeekly = !artGrid && Boolean(art && !art.freeArt && !report);
    const key = `${cacheOwner}/${state.stage}/${Boolean(art)}/${enrolled}/${report}/${account.membershipStatus}/${showWeekly}`;
    if (home?.key !== key || home.root !== root || !root.querySelector('[data-student-today]')) {
      close();
      root.innerHTML = `<section class="student-today" data-student-today data-study-stage="${art ? 'art' : api().escapeHtml(state.stage || '')}" aria-labelledby="v2WorkspaceTitle">
        ${enrolled && !report ? '<section data-priority class="student-priority" aria-label="今日优先任务"></section>':''}
        ${lightSummary(enrolled, account.anonymousCourse)}
        <div class="student-today-head"><h1 id="v2WorkspaceTitle" tabindex="-1">${report ? '学习报告' : enrolled?'今日学习':'今日任务'}</h1>
          ${enrolled || account.anonymousCourse ? '' : `<button type="button" class="student-today-signout" data-today-signout aria-label="退出登录" title="退出登录">${icon('log-out', 24)}</button>`}</div>
        ${enrolled ? '<section hidden data-first-practice aria-label="摸底后的首练与复测"></section>' : ''}
        ${art?.freeArt && !report ? '<div class="scene-actions"><span>进入体验后主动开始，计时 72 小时。</span><a href="/student?redeem=1">开通正式课程</a></div>' : ''}
        ${enrolled ? '<div data-training-pending></div>' : ''}
        ${report && state.stage!=='junior' ? '<section class="workbench-card handout-report" data-handout-report aria-label="精品作答记录" tabindex="-1" aria-live="polite"><h2>高中数学精品</h2><p>正在读取精讲记录…</p></section>':''}
        ${report ? '<section data-student-reports></section><section data-student-daily></section>' : ''}
        ${!report && account.membershipStatus === 'free' && !art ? `<nav class="scene-actions" aria-label="免费体验">
          <a class="v2-btn" href="/qbank">题库</a><a class="v2-btn" href="/knowledge">知识库</a>
          <a class="v2-btn" href="/exam-photo-diagnosis?track=${state.stage === 'art_culture' ? 'art' : state.stage === 'junior' ? 'junior' : 'senior'}">靶向检测与拍卷诊断</a>
        </nav>` : ''}
        ${showWeekly ? `<button type="button" class="student-weekly-entry" data-today-tool="art-weekly" aria-haspopup="dialog"
          aria-labelledby="student-weekly-title student-weekly-start" aria-describedby="student-weekly-scope">
          <span class="student-weekly-icon">${icon('clipboard-list', 24)}</span>
          <span><strong id="student-weekly-title">每周所学检测</strong>
            <small id="student-weekly-scope">随时练习本周的背诵卡和基础题</small></span>
          <span id="student-weekly-start">选择科目 ${icon('chevron-right', 18)}</span>
        </button>` : ''}
        <div class="student-today-grid" ${artGrid?'data-art-grid':''} ${report ? 'hidden' : ''} ${enrolled ? 'data-modules' : ''}>${artGrid ? cards.slice(0,2).map(entry=>card(entry,true,true)).join('')+artGrid.cards()+lightsCard() : (enrolled ? [...cards, handouts].map(entry => card(entry, Boolean(art), enrolled)).join('') + lightsCard() : cards.map(entry => card(entry, Boolean(art), enrolled)).join(''))}</div>
        ${enrolled ? `<div class="student-personal-actions">
          <button type="button" class="student-today-tool" data-student-bind-code aria-haspopup="dialog">
            ${icon('user-round', 18)}<span>家庭绑定码<small>（供家长绑定查看学情）</small></span></button>
          <button type="button" class="student-today-tool" data-student-records aria-expanded="false" aria-controls="studentRecords">
            ${icon('folder-open', 18)}我的学习档案/通知</button>
        </div><section id="studentRecords" class="workbench-page" aria-label="我的学习档案与通知" hidden></section>` : ''}
        ${!account.anonymousCourse && !document.getElementById('v2WorkspaceLegalFooter') && window.MrxuLegal?.footerMarkup
          ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : ''}</section>`;
      home = { root, key, state, art,source,handoutEntry:transfer,owner:cacheOwner,hub:report?'report':null };
      if (artGrid) artGrid.mount(root.querySelector('[data-art-grid]'),art);
      if (enrolled && !report) bindPriority(home,account);
      if (enrolled && !account.trial) void resumeScreening(home);
      if (enrolled && !artGrid && (!report || state.stage!=='junior')) void refreshHandouts(home);
      root.querySelector('[data-student-today]').onclick = event => {
        const control = event.target.closest('button');
        if (!control) return;
        if (enrolled && control.dataset.lightFilter) {
          const color = control.dataset.lightFilter;
          return filterLights(home, home.light === color ? '' : color);
        }
        if (enrolled && control.hasAttribute('data-light-close')) {
          root.querySelector('[data-light-filter][aria-expanded="true"]')?.focus();
          return filterLights(home, '');
        }
        if (enrolled && control.dataset.lightPage) {
          home.page += Number(control.dataset.lightPage);
          root.querySelector('[data-light-list]').scrollTop = 0;
          return renderLightPage(home);
        }
        if (enrolled && control.hasAttribute('data-student-bind-code')) return components.FamilyBinding.openStudent(control);
        if (enrolled && control.hasAttribute('data-student-records')) {
          const panel = root.querySelector('#studentRecords');
          panel.hidden = !panel.hidden;
          control.setAttribute('aria-expanded', String(!panel.hidden));
          if (!panel.hidden) {
            window.MingshiV2Modules.ModuleStudentDashboard.mountPersonal(panel, home.state);
            panel.scrollIntoView({ block: 'nearest' });
          }
          return;
        }
        if (control.hasAttribute('data-today-signout')) return window.MingshiV2App.signOut();
        if (report && control.dataset.reportHandouts) {
          home.handoutEntry={entry:control.dataset.reportHandouts,opener:control};
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (enrolled && control.dataset.lightsJump) {
          store().setLightFilter(control.dataset.lightsJump);
          return window.MingshiV2App.navigateStudentView('lights');
        }
        const task = control.dataset.todayStep || control.dataset.todayTool;
        if (!task) return;
        if (enrolled && Object.hasOwn(handoutEntries, task)) {
          home.handoutEntry = { entry: handoutEntries[task], opener: control };
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (enrolled && task === 'lights') {
          store().setLightFilter('all');
          return window.MingshiV2App.navigateStudentView('lights');
        }
        if(task==='review'&&enrolled&&window.StudentBlindPractice?.mountCycles)return openOrdinary(home,task,control);
        if (home.art) home.art.open(task, control);
        else openOrdinary(home, task, control);
      };
    }
    home.state = state;
    home.art = art;
    if (enrolled && state.studentView === 'handouts' && !home.dialog?.open) {
      const { entry = 'browse', opener,shortCount } = home.handoutEntry || {};
      home.handoutEntry = null;
      openHandouts(home,entry,opener || root.querySelector('[data-today-step="handouts"]') || root.querySelector('h1'),shortCount);
    } else if (state.studentView !== 'handouts' && home.dialog?.matches('[data-handouts][open]')) {
      home.restoreNav?.();
      home.dialog.close();
    }
    if (!account.anonymousCourse) {
      const stats = store().getStageOverviewStats(state.stage, lightSubject(state));
      for (const [color] of lights) {
        const control = root.querySelector(`[data-light-count="${color}"]`);
        const count = Number(stats[color]) || 0;
        if (control.textContent !== String(count)) control.textContent = count;
      }
      const deferred = root.querySelector('[data-strategic-count]');
      if (deferred) {
        deferred.hidden = !stats.lockedGray;
        deferred.textContent = stats.lockedGray ? `战略暂缓 ${stats.lockedGray} 个，未计入四色统计` : '';
      }
      const ratioEl = root.querySelector('[data-lights-card-ratio]');
      if (ratioEl) ratioEl.textContent = `已绿 ${Number(stats.green) || 0} / ${Number(stats.total) || 0}`;
      const breakdownEl = root.querySelector('[data-lights-card-breakdown]');
      if (breakdownEl) {
        const pills = [['red', '红', stats.red], ['yellow', '黄', stats.yellow], ['gray', '灰', stats.gray]]
          .map(([tone, label, count]) => `<button type="button" class="student-lights-pill" data-tone="${tone}" data-lights-jump="${tone}">${label} <b>${Number(count) || 0}</b></button>`)
          .join('');
        const deferredChip = stats.lockedGray ? `<small class="student-lights-deferred">战略暂缓 ${Number(stats.lockedGray)}</small>` : '';
        const nextHtml = pills + deferredChip;
        if (breakdownEl.innerHTML !== nextHtml) breakdownEl.innerHTML = nextHtml;
      }
      if (home.light) filterLights(home, home.light);
    }
    if (enrolled) {
      const retry = root.querySelector('[data-training-pending]');
      retry.replaceChildren();
      store().mountTrainingRetry?.(retry, window.MingshiV2App.renderApp);
    }
    if (report) {
      const panel = root.querySelector('[data-student-reports]');
      const reports = (state.examReports || []).filter(row => !row.isArtDemoReport);
      if (reports.length) window.MingshiV2Modules.Module4Exam.renderDiagnosticReport(panel, state);
      else panel.innerHTML = '<div class="workbench-card"><h2>基础训练</h2><p>提交首组基础训练后，这里会显示本组成绩和错题分析。</p><a class="v2-btn" href="/student">查看今日任务</a></div>';
      const daily = (state.dailyTasks || []).filter(task => task.attemptId && task.revision && task.status === 'completed' && task.result);
      const esc = api().escapeHtml;
      root.querySelector('[data-student-daily]').innerHTML = daily.length ? `<div class="workbench-card">
        <h2>日常训练 · 已同步云端</h2>
        <ul>${daily.map(task => `<li>${esc(String(task.completedAt || '').slice(0, 10))} · ${esc(task.nodeTitle || '训练')}
          · ${task.result.pendingCount?`学生自评待复核 ${task.result.pendingCount} 题`:`正确率 ${Number(task.result.accuracy)}%`} · 错 ${Number(task.result.wrongCount)} / ${Number(task.result.total)} 题</li>`).join('')}</ul>
      </div>` : '';
      return;
    }
    if (art) art.draw(root);
    else {
      const wrong = (state.wrongBank || []).filter(row => !row.resolved && (!row.stage || row.stage === state.stage));
      setMetric(root, 'review', wrong.length);
      refreshOrdinary(home);
    }
  }

  function close() {
    home?.handoutRequest?.abort();
    home?.restoreNav?.();
    if (home?.dialog?.open) home.dialog.close();
    home = null;
  }

  components.StudentToday = { render, close, setMetric, metricRetry, toolButton };
  components.StudentTaskCache = { sync, read, peek, idle, background, warmImages, image, invalidate };
})();
