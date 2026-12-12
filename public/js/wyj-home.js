(() => {
  'use strict';

  const segments = [
    ['junior', '初中', '同步练习与章节诊断', 'junior.mrxu.uk'],
    ['senior', '高中', '选科讲义与母题精读', 'senior.mrxu.uk'],
    ['art_culture', '艺考文化课', '目标分与消灯进度', 'art.mrxu.uk']
  ];
  const lights = [
    ['gray', '灰灯', '待摸底'],
    ['red', '红灯', '需攻克'],
    ['yellow', '黄灯', '待复测'],
    ['green', '绿灯', '已过关']
  ];
  const topics = [
    ['red', '数学', '一元二次方程的根与判别式', '模拟完成母题'],
    ['yellow', '英语', '阅读理解 · 推断判断', '已练习，等待闭卷复测'],
    ['green', '语文', '古诗文理解性默写', '已通过验收']
  ];
  const planModes = [
    ['art', '艺考文化课总分', 420],
    ['chinese', '语文单科', 90]
  ];
  const anchors = ['learning-logic', 'open-source', 'catalog-preview', 'enrollment', 'contact'];
  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  const plainClick = event => !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  const numberMotion = new WeakMap();

  function showNumber(element, value) {
    const text = String(value);
    if (element.textContent === text) return;
    element.textContent = text;
    if (!element.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    numberMotion.get(element)?.cancel();
    numberMotion.set(element, element.animate([{ opacity: .78, translate: '0 3px' }, { opacity: 1, translate: '0 0' }], {
      duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
    }));
  }

  function topicContent(color, subject, topic, hint) {
    const [, label] = lights.find(([key]) => key === color);
    return `<span class="wyj-demo-topic"><span>${subject}</span><strong>${topic}</strong><small>${hint}</small></span>
      <span class="wyj-lamp" data-light="${color}">${label}</span>`;
  }

  function demoTopic([color, subject, topic, hint]) {
    const contents = topicContent(color, subject, topic, hint);
    if (color === 'red') return `<li><button type="button" class="wyj-demo-row" data-home-clear>${contents}</button></li>`;
    return `<li><div class="wyj-demo-row">${contents}</div></li>`;
  }

  function enrollmentLinks() {
    return segments.map(([, label, title, domain]) => `<a href="https://${domain}">
      <strong>${label}</strong><small>${title}</small><span aria-hidden="true">→</span></a>`).join('');
  }

  function registrationControl(account) {
    if (!account) return '<button type="button" class="wyj-home-button primary" data-home-register>创建免费账号</button>';
    const route = { student: '/student', teacher: '/teacher', admin: '/admin', parent: '/parent' }[account.role];
    return `<a class="wyj-home-button primary" href="${route || '/student'}">进入工作台</a>`;
  }

  function homeMarkup(account, sceneMarkup) {
    return `<section class="wyj-home-hero" id="learning-logic" aria-labelledby="v2LandingTeachingTitle">
      <div class="wyj-home-intro">
        <h1 id="v2LandingTeachingTitle">选择学习路径</h1>
        <nav class="wyj-home-enrollment" id="enrollment" aria-label="分学段招生诊断">${enrollmentLinks()}</nav>
        <div class="wyj-home-actions">${registrationControl(account)}<a href="/qbank" class="wyj-home-button" id="v2PublicQbankBtn">浏览全科题库</a></div>
        <div class="wyj-home-actions wyj-home-diagnosis" aria-label="入学诊断">
          <a href="/exam-photo-diagnosis">拍卷诊断</a>
          <a href="/exam-photo-diagnosis?quick=1">3 分钟五题摸底</a>
        </div>
      </div>
      <section class="wyj-card wyj-home-card wyj-home-demo" aria-labelledby="v2LandingLightDemo">
        <header class="wyj-home-panel-head"><div><h2 id="v2LandingLightDemo">四色消灯沙盘</h2><p>排课、摸底、训练与复测进度</p></div>
          <span class="wyj-home-demo-mark">互动演示</span></header>
        <div class="wyj-demo-score">
          <div><span>预计得分</span><strong data-home-demo-score>412</strong><span> / 480 分</span></div>
          <div class="wyj-demo-progress" data-home-demo-progress role="progressbar" aria-label="演示目标分进度" aria-valuenow="412" aria-valuemax="480"><span data-wyj-progress style="width:85.8333%"></span></div>
        </div>
        <ul class="wyj-demo-topics">${topics.map(demoTopic).join('')}</ul>
        <div class="wyj-demo-legend" aria-label="状态灯含义">${lights.map(([key, label, description]) =>
          `<span class="wyj-lamp" data-light="${key}" title="${label}">${description}</span>`).join('')}</div>
        <div class="wyj-demo-feedback"><p data-home-demo-status role="status">点击第一条红灯，模拟完成一次母题练习。</p>
          <button type="button" class="wyj-home-text-button" data-home-reset hidden>重置演示</button></div>
      </section>
    </section>
    <section class="wyj-home-section" aria-labelledby="wyjHomePlanTitle">
      <header class="wyj-home-section-head"><div><p class="wyj-home-eyebrow">学习规划</p><h2 id="wyjHomePlanTitle">按目标分估算课时</h2></div>
        <p>每节面授课按 2 小时计算。</p></header>
      <div class="wyj-home-bento">
        <section class="wyj-card wyj-home-card wyj-home-plan" aria-label="目标分精算示例">
          <div class="wyj-home-switch" data-wyj-pill role="group" aria-label="选择测算场景">${planModes.map(([key, title]) =>
            `<button type="button" data-home-plan-mode="${key}" aria-pressed="${key === 'art'}">${title}</button>`).join('')}</div>
          <div class="wyj-plan-target"><label for="wyjHomeTarget">目标分</label><strong data-home-target>420</strong><span>分</span></div>
          <input id="wyjHomeTarget" class="wyj-home-range" data-home-range type="range" min="300" max="480" step="5" value="420" aria-describedby="wyjHomePlanBasis">
          <div class="wyj-plan-range-labels"><span data-home-range-min>300 分</span><span data-home-range-max>480 分</span></div>
          <dl class="wyj-home-estimates"><div><dt>面授课次</dt><dd><strong data-home-lessons>—</strong> 节</dd></div>
            <div><dt>每日净学时</dt><dd><strong data-home-hours>—</strong> 小时</dd></div></dl>
          <p id="wyjHomePlanBasis" class="wyj-home-note"></p>
        </section>
        <a class="wyj-card wyj-home-card wyj-stat" href="/qbank"><span>题库</span><strong>14,969<small> 道</small></strong><p>在相同考点下反复验证解法。</p></a>
        <div class="wyj-card wyj-home-card wyj-stat"><span>SVG 过程图</span><strong>2,665+<small> 幅</small></strong><p>用过程图看清推导和解题步骤。</p></div>
        <a class="wyj-card wyj-home-card wyj-stat knowledge" href="/knowledge"><span>知识库</span><strong>2,020<small> 张</small></strong><p><b>416 / 416</b> 个章节全覆盖</p></a>
      </div>
    </section>
    <section class="wyj-home-section" id="catalog-preview" aria-labelledby="wyjCatalogTitle">
      <header class="wyj-home-section-head"><div><p class="wyj-home-eyebrow">按学段查阅</p><h2 id="wyjCatalogTitle">高频考点目录</h2></div>
        <a href="/qbank" class="wyj-home-button">查看完整题库</a></header>
      <div class="wyj-card wyj-home-card wyj-home-catalog">
        <div class="wyj-home-switch" data-wyj-pill role="group" aria-label="选择目录学段">${segments.map(([key, label]) =>
          `<button type="button" data-home-stage="${key}" aria-pressed="${key === 'junior'}">${label}</button>`).join('')}</div>
        <div class="wyj-home-table-wrap" tabindex="0" aria-label="考点预览表格"><table class="wyj-home-table">
          <thead><tr><th scope="col">学科</th><th scope="col">章节</th><th scope="col">代表考点</th><th scope="col">题库</th></tr></thead>
          <tbody data-home-catalog><tr><td colspan="4">正在读取考点目录…</td></tr></tbody>
        </table></div>
      </div>
    </section>
    <section class="wyj-home-section wyj-home-contact wyj-card wyj-home-card" id="contact" aria-labelledby="wyjContactTitle">
      <div><p class="wyj-home-eyebrow">武汉 · 线下服务中心</p><h2 id="wyjContactTitle">线下学习咨询</h2>
        <p>授课老师和家长一起核对薄弱考点、目标分及可用时间。</p><address>百步亭现代城一区商铺 · <a href="tel:18986280310">18986280310</a></address>
        <div class="wyj-home-actions"><a href="/#contact" class="wyj-home-button primary" data-offline-enrollment>联系线下报名</a>
          <a href="/#/guest_landing/quick-test" class="wyj-home-button" data-v2-home-quick>规划定级测验</a></div>
      </div>
      <details class="wyj-home-scenes"><summary>浏览五类教学安排</summary><div>${sceneMarkup}</div></details>
    </section>
    <section class="wyj-home-section wyj-open-source" id="open-source" aria-labelledby="wyjOpenSourceTitle">
      <details><summary>项目开源说明与源码</summary><div class="wyj-open-source-card">
        <div class="wyj-open-source-copy">
          <p class="wyj-home-eyebrow"><svg aria-hidden="true" focusable="false" class="site-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>开源共建 · 透明可查</p>
          <h2 id="wyjOpenSourceTitle">核心学习规划与前端架构代码已对外开源</h2>
          <p class="wyj-open-source-desc">本网站的核心学习规划逻辑与前端架构代码均已在 GitHub 公开托管，逻辑透明可查，欢迎学生、家长与开发者共同审阅、提出建议与技术交流。</p>
        </div>
        <a class="wyj-open-source-repo" href="https://github.com/wenshu4119-lgtm/math" target="_blank" rel="noopener noreferrer">
          <span class="wyj-open-source-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg></span>
          <span class="wyj-open-source-meta"><small>GitHub 公开仓库</small><strong>wenshu4119-lgtm/math</strong></span>
          <span class="wyj-open-source-cta">查看源码 →</span>
        </a>
      </div>
      </details>
    </section>`;
  }

  function setDemo(root, cleared) {
    const score = cleared ? 424 : 412;
    const clear = root.querySelector('[data-home-clear]');
    const badge = clear.querySelector('.wyj-lamp');
    badge.dataset.light = cleared ? 'green' : 'red';
    badge.textContent = cleared ? '绿灯' : '红灯';
    clear.querySelector('small').textContent = cleared ? '母题练习已完成' : topics[0][3];
    clear.dataset.cleared = String(cleared);
    clear.setAttribute('aria-disabled', String(cleared));
    showNumber(root.querySelector('[data-home-demo-score]'), score);
    const progress = root.querySelector('[data-home-demo-progress]');
    progress.setAttribute('aria-valuenow', score);
    progress.firstElementChild.style.width = `${score / 480 * 100}%`;
    root.querySelector('[data-home-demo-status]').textContent = cleared
      ? '已模拟完成练习，红灯变绿。预计得分增加 12 分。'
      : '点击第一条红灯，模拟完成一次母题练习。';
    const reset = root.querySelector('[data-home-reset]');
    reset.hidden = !cleared;
    if (cleared) window.WYJMotion?.green(badge);
    else clear.focus({ preventScroll: true });
  }

  function scorePreview(mode, score) {
    const plan = window.WYJHomePlan?.[mode];
    const index = (score - plan?.min) / plan?.step;
    const metrics = plan?.rows[index];
    return metrics ? { lessons: metrics[0], minutes: metrics[1] } : null;
  }

  function showTarget(root, mode) {
    const plan = window.WYJHomePlan?.[mode];
    if (!plan) return;
    const range = root.querySelector('[data-home-range]');
    const score = Number(range.value);
    const metrics = scorePreview(mode, score);
    if (!metrics) return;
    range.style.setProperty('--wyj-range-fill', `${100 * (score - plan.min) / (plan.max - plan.min)}%`);
    range.setAttribute('aria-valuetext', `${score} 分`);
    showNumber(root.querySelector('[data-home-target]'), score);
    showNumber(root.querySelector('[data-home-lessons]'), metrics.lessons);
    showNumber(root.querySelector('[data-home-hours]'), number.format(metrics.minutes / 60));
  }

  function setPlan(root, mode, startValue) {
    const plan = window.WYJHomePlan?.[mode];
    if (!plan) return;
    root.dataset.planMode = mode;
    const range = root.querySelector('[data-home-range]');
    range.min = plan.min;
    range.max = plan.max;
    range.step = plan.step;
    range.value = startValue;
    root.querySelector('[data-home-range-min]').textContent = mode === 'chinese' ? '90 分保底' : `${plan.min} 分`;
    root.querySelector('[data-home-range-max]').textContent = mode === 'chinese' ? '120+ 拔尖' : `${plan.max} 分`;
    root.querySelector('#wyjHomePlanBasis').textContent = `测算示例 · 起步 ${plan.startScore} 分 · ${plan.days} 个学习日 · 实际安排以摸底结果为准`;
    showTarget(root, mode);
  }

  function refreshDirectory(root) {
    const body = root.querySelector('[data-home-catalog]');
    const stage = root.dataset.stage || 'junior';
    const store = window.MingshiV2Store;
    if (!body || !store?.getAllNodesForStage) return;
    const catalog = store.getCatalog();
    if (root.wyjCatalog === catalog && root.dataset.renderedStage === stage) return;
    root.wyjCatalog = catalog;
    root.dataset.renderedStage = stage;
    const representative = new Map();
    const frequency = node => (store.getNodeQuestionCount(node.nodeId) || 0) * 2 + Number(/高频|常考/.test(node.title));
    for (const node of store.getAllNodesForStage(stage)) {
      if (node.subjectKey === 'en' && /听力|听说考试|\blistening\b/i.test(`${node.title} ${node.chapterTitle}`)) continue;
      const current = representative.get(node.subjectKey);
      if (!current || frequency(node) > frequency(current)) representative.set(node.subjectKey, node);
    }
    const rows = [...representative.values()];
    body.innerHTML = rows.length ? rows.map(node => {
      const query = new URLSearchParams({ preview: '1', stage, subject: node.subjectKey });
      return `<tr><th scope="row">${esc(node.subjectLabel)}</th><td>${esc(node.chapterTitle)}</td><td>${esc(node.title)}</td>
        <td><a href="/qbank?${esc(query.toString())}" aria-label="浏览${esc(node.subjectLabel)}题库">浏览题库</a></td></tr>`;
    }).join('') : '<tr><td colspan="4">暂无该学段目录，可从完整题库查阅。</td></tr>';
  }

  function setPressed(button) {
    button.parentElement.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  }

  function mount(root, account, sceneMarkup, app) {
    root.innerHTML = homeMarkup(account, sceneMarkup);
    root.querySelector('[data-home-register]')?.addEventListener('click', () => (app.openRegistration || app.openLogin)());
    root.querySelector('[data-home-clear]')?.addEventListener('click', event => {
      if (event.currentTarget.dataset.cleared !== 'true') setDemo(root, true);
    });
    root.querySelector('[data-home-reset]')?.addEventListener('click', async event => {
      if (await window.MrxuDialogs.confirmReset(event.currentTarget, 'example')) setDemo(root, false);
    });
    root.querySelector('[data-v2-home-quick]')?.addEventListener('click', event => {
      if (!plainClick(event)) return;
      event.preventDefault();
      app.openQuickTest();
    });
    const range = root.querySelector('[data-home-range]');
    const scores = Object.fromEntries(planModes.map(([key, , score]) => [key, score]));
    range?.addEventListener('input', () => {
      scores[root.dataset.planMode] = Number(range.value);
      showTarget(root, root.dataset.planMode);
    });
    root.querySelectorAll('[data-home-plan-mode]').forEach(button => button.addEventListener('click', () => {
      setPressed(button);
      setPlan(root, button.dataset.homePlanMode, scores[button.dataset.homePlanMode]);
    }));
    if (range) setPlan(root, 'art', scores.art);
    root.querySelectorAll('[data-home-stage]').forEach(button => button.addEventListener('click', () => {
      setPressed(button);
      root.dataset.stage = button.dataset.homeStage;
      refreshDirectory(root);
    }));
    refreshDirectory(root);
  }

  function focusAnchor(name) {
    const target = anchors.includes(name) && document.getElementById(name);
    if (!target) return false;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView();
    const nav = document.getElementById('wyjPublicNav');
    nav?.querySelectorAll('[data-home-anchor]').forEach(link => {
      if (link.dataset.homeAnchor === name) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    return true;
  }

  window.WYJHome = { mount, refreshDirectory, focusAnchor, anchors, scorePreview };
})();
