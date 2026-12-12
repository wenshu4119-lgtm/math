// Loaded only from the administrator's existing inventory tab.
const types = { single: '单选题', multiple: '多选题', blank: '填空题', solution: '解答题' };
const targetNames = { main: '主库题库', handout: '高中数学精品讲义' };
const labels = { stem: '题干正文', knowledge: '关联公式与核心知识点', guide: '破题思维引导',
  analysis: '零基础分步推导', pitfall: '易错点与避坑提醒' };
const letters = 'ABCDEF';
const shortcuts = [
  ['分数', '\\frac{}{}'], ['根号', '\\sqrt{}'], ['≤', '\\le '], ['≥', '\\ge '], ['≠', '\\neq '],
  ['∈', '\\in '], ['∪', '\\cup '], ['∩', '\\cap '], ['向量', '\\vec{}'], ['△', '\\triangle ']
];
const isChoice = type => type === 'single' || type === 'multiple';
const blanks = count => Array(count).fill('');

// Only split separators outside coordinates, intervals, sets and delimited formulae.
function splitBlankAnswers(answer) {
  const fields=[];
  let depth=0, quoted=false, start=0;
  for (let i=0;i<answer.length;i++) {
    const c=answer[i];
    if (c==='$' && answer[i-1]!=='\\') quoted=!quoted;
    if ('([{（【'.includes(c)) depth++;
    if (')]}）】'.includes(c)) depth=Math.max(0,depth-1);
    if (!depth && !quoted && /[,，;；\n]/.test(c)) {
      fields.push(answer.slice(start,i).trim()); start=i+1;
    }
  }
  fields.push(answer.slice(start).trim());
  return fields;
}

// Require sequential option labels. Decimal points and a lone Latin label in the stem are not options.
export function splitPastedQuestion(raw, fallbackType) {
  const text = raw.trim().replace(/\r\n?/g, '\n');
  const parts = text.split(/(?:【\s*(?:参考)?(答案|解析|详解)\s*】\s*[:：]?|(?:^|\n)\s*(?:参考)?(答案|解析|详解)\s*[:：])/g);
  const body = parts[0].trim();
  let analysis = '', answer = '';
  for (let i = 1; i < parts.length; i += 3) {
    if ((parts[i] || parts[i + 1]) === '答案') answer = parts[i + 2].trim();
    else analysis = [analysis, parts[i + 2].trim()].filter(Boolean).join('\n');
  }
  const markers = [];
  for (const marker of body.matchAll(/(?:^|[\s。？?）)】])([A-FＡ-Ｆ])[.．、:：)）]\s*/gu)) {
    const label = marker[1].normalize('NFKC');
    if (label === 'A' && markers.length === 1) markers.length = 0;
    if (label === letters[markers.length]) markers.push({ start: marker.index + (marker[0][0] === marker[1] ? 0 : 1),
      end: marker.index + marker[0].length });
  }
  const options = markers.length < 2 ? [] :
    markers.map((m, i) => body.slice(m.end, markers[i + 1]?.start).trim());
  const stem = (options.length ? body.slice(0, markers[0].start) : body).trim();
  if (options.length) {
    const key = answer.normalize('NFKC').toUpperCase().replace(/[\s,、;和及.。]+/g, '');
    const answers = /^[A-F]+$/.test(key) ? [...new Set(key)].sort() : [];
    return { stem, options, analysis, answers, type: answers.length > 1 || /多选|多项选择/.test(stem) ? 'multiple' : 'single' };
  }
  const type = /填空|_{2,}|＿{2,}/.test(stem) ? 'blank' : isChoice(fallbackType) ? 'solution' : fallbackType;
  return { type, stem, options, analysis, answers: type === 'blank' ? splitBlankAnswers(answer) : [answer] };
}

// Suggest first steps only. The administrator can amend all text before writing.
export function proposeTeachingNotes(stem, analysis) {
  const content = stem + '\n' + analysis;
  const topics = [
    [/分母|\\[dt]?frac|分式/, '分式的定义域与化简', '先列出分母不为零的条件，再通分或约分', '约分后仍要排除使原分母为零的值。'],
    [/\\sqrt|根式|根号/, '根式的定义域', '先检查偶次根号内的式子是否非负', '两边平方可能引入增根，须代回原式检验。'],
    [/不等式|\\(?:le|ge)|[<>≤≥]/, '不等式的基本性质', '按未知因子的正负分类，分别确定不等号的方向', '两边同乘或同除以负数时，不等号要反向。'],
    [/向量|\\vec/, '向量的坐标与运算', '把已知向量写在同一坐标系中，标清起点和终点', '检查向量方向，交换起点和终点会改变符号。'],
    [/导数|求导|切线/, '导数与函数的局部变化', '先确定函数的定义域，再求导并检查题设所给的点', '区分函数值与导数值，切点也要满足原函数关系。'],
    [/概率|随机|抽样/, '事件与概率', '先列出样本空间，再标出满足题设的结果', '用个数相除前，检查各个基本结果是否等可能。'],
    [/集合|\\(?:cup|cap|in)\b/, '集合及其运算', '把各集合的范围分别标在数轴上，对照所求关系', '逐个检查边界值是否属于集合。'],
    [/二次|[a-z]\^(?:2|\{2\})/, '二次式的变形与求解', '整理二次项、一次项和常数项，再观察能否配方或分解', '开平方时注意正负两支，并用题设范围筛选结果。']
  ];
  const priority = /集合|\\(?:cup|cap|in)\b/.test(stem) ? 6 : /导数|求导|切线/.test(stem) ? 4 : /概率|抽样/.test(stem) ? 5 : -1;
  const topic = topics[priority] || topics.find(([re]) => re.test(stem)) || topics.find(([re]) => re.test(analysis));
  const formulas = [...new Set(content.match(/\$\$[^$]+\$\$|\$[^$\n]+\$/g))].slice(0, 2);
  const first = analysis.trim().split(/[。；\n]/)[0].trim();
  const usableFirst = first && first.length <= 100 && (first.match(/\$/g) || []).length % 2 === 0 ? first : '';
  return {
    knowledge: [topic?.[1], ...formulas].filter(Boolean).join('\n') || usableFirst || '整理题设给出的已知量与所求量之间的关系。',
    guide: topic ? topic[2] + '。' : usableFirst ? '从这一步入手，找出它用到的题设条件。\n' + usableFirst : '先标出所求量，再从题干中找出能直接联系它的条件。',
    pitfall: topic?.[3] || '将结论逐项代回题设，检查是否满足全部限制，尤其注意取值范围和单位。'
  };
}

export function insertSymbol(value, start, end, command) {
  const selected = value.slice(start, end);
  const dollars = value.slice(0, start).match(/(?<!\\)\${1,2}/g) || [];
  const wrap = dollars.length % 2 ? '' : '$';
  const hole = command.indexOf('{}');
  const source = hole < 0 ? selected + command : command.replace('{}', () => '{' + selected + '}');
  const pos = hole < 0 ? source.length : hole + 1 + selected.length + (selected && command === '\\frac{}{}' ? 2 : 0);
  return { text: value.slice(0, start) + wrap + source + wrap + value.slice(end), cursor: start + wrap.length + pos };
}

function freshDraft(target) {
  return { requestId: crypto.randomUUID(), target, stage: target === 'main' ? '' : 'senior',
    subjectKey: target === 'main' ? '' : 'math', nodeId: '', isMother: false, runId: '', docId: '', afterId: '',
    type: 'single', stem: '', options: blanks(4), answers: [], answerMode: 'ordered',
    analysis: '', pitfall: '', knowledge: '', guide: '', images: {} };
}

let mathReady;
function loadMath() {
  const base = '/public/vendor/katex-0.19.1';
  mathReady ||= Promise.all([
    import(`${base}/katex.min.js`),
    new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${base}/katex.min.css`;
      link.onload = resolve;
      link.onerror = () => { link.remove(); reject(new Error('公式样式加载失败。')); };
      document.head.append(link);
    })
  ]).then(([module]) => module.default).catch(error => { mathReady = null; throw error; });
  return mathReady;
}

const button = (action, text, extra = '') =>
  `<button type="button" class="v2-btn v2-btn-sm ${extra}" data-mq-action="${action}">${text}</button>`;

// Each destination already enforces requestId uniqueness in its own D1.
// Keep a separate receipt so a slow or unavailable second database can be
// retried without touching the accepted submission or its R2 objects.
export async function commitPair(api,draft,urls,state) {
  const targets=['main','handout'];
  const attempt=async target=>{
    if(state[target]?.saved)return;
    const payload={...draft,target,images:{...draft.images}};
    try{
      if(target==='handout'){
        payload.images={};
        for(const slot of Object.keys(draft.images)){
          if(!urls[slot])throw new Error('配图不可用，请重新上传。');
          const response=await api.manualQuestion('upload',{slot,runId:draft.runId,target,
            requestId:draft.requestId,dataUrl:urls[slot]});
          payload.images[slot]=response.image;
        }
      }
      const result=await api.manualQuestion('save',payload);
      if(!result.id||result.target!==target||result.id!=='manual_'+draft.requestId)throw new Error('未取得正确的入库回执。');
      state[target]={saved:result};
    }catch(error){
      state[target]={error:error.status>=400&&error.status<500?error.message:'未确认写入，请重试此目标。'};
    }
  };
  await Promise.all(targets.map(attempt));
  return state;
}

export async function mountManualQuestion(host, api, onChanged) {
  const [shared, katex] = await Promise.all([import('/public/shared/manual-question.mjs?v=sha256-26b6adb53ed2aa0d8679'), loadMath()]);
  host.className = 'mq-space';
  host.innerHTML = `<section class="mq-card mq-head"><h2>手动加入题目</h2>
    <div class="mq-switch" role="group" aria-label="选择入库目标">${Object.entries(targetNames).map(([id, label]) =>
      `<button type="button" data-mq-target="${id}" aria-pressed="false">${label}</button>`).join('')}</div>
    <span data-mq-hint>请先选择入库目标</span></section><div data-mq-work></div>`;
  const sessions = new Map();
  host.openAt=async anchor=>{
    const tab=host.querySelector('[data-mq-target=handout]');
    tab.click();
    const editor=sessions.get('handout');
    await editor?.locate?.(anchor);
  };

  for (const btn of host.querySelectorAll('[data-mq-target]')) btn.onclick = () => {
    const target = btn.dataset.mqTarget;
    host.querySelector('[data-mq-hint]').textContent = target === 'main' ? '按教材章节或考点归档' : '学生题面与教师精讲同步入库';
    for (const item of host.querySelectorAll('[data-mq-target]')) item.setAttribute('aria-pressed', String(item === btn));
    // Each target retains its own draft, including the original request ID and image references.
    if (!sessions.has(target)) sessions.set(target, createEditor(target, api, onChanged, shared, katex));
    host.querySelector('[data-mq-work]').replaceChildren(sessions.get(target));
  };
}

function createEditor(target, api, onChanged, { gradeManualAnswer, splitManualMath, manualMathOptions, validateManualQuestion }, katex) {
  const handout = target === 'handout';
  const esc = value => api.escapeHtml(String(value ?? ''));
  const root = document.createElement('div');
  const find = selector => root.querySelector(selector);
  const field = name => find(`[name="${name}"]`);
  const panel = id => find(`[data-mq-${id}]`);
  const title = name => !handout && name === 'analysis' ? '核心解析' : !handout && name === 'pitfall' ? '易错点' : labels[name];
  const cols = handout ? ['knowledge', 'guide', 'analysis', 'pitfall'] : ['analysis', 'pitfall'];
  let draft = freshDraft(target);
  let paired=false,receipts={},extras=[],positions=[];
  const pairedFields=['knowledge','guide'];

  let catalog = {}, questions = [], urls = {}, mode = 'student', busy = false, receipt;
  const selection = (name, label, list, prompt = '') => `<label>${label}<select class="v2-select" name="${name}">
    ${prompt ? `<option value="">${prompt}</option>` : ''}${list.map(([id, value]) =>
      `<option value="${esc(id)}"${String(draft[name]) === String(id) ? ' selected' : ''}>${esc(value)}</option>`).join('')}
    </select></label>`;
  const area = (name, placeholder, rows = 3) => `<label>${title(name)}<textarea rows="${rows}" name="${name}"
    placeholder="${esc(placeholder)}">${esc(draft[name])}</textarea></label>`;
  const imageBox = slot => `<div class="mq-image" data-mq-image="${slot}">
    <label class="mq-file">${slot === 'stem' ? '题目配图' : '解析配图'}<span>点击上传或在此粘贴截图</span>
      <input type="file" name="${slot}Image" accept="image/png,image/jpeg,image/webp" aria-label="上传${slot === 'stem' ? '题目' : '解析'}配图"></label>
    <div data-mq-file="${slot}"></div></div>`;

  function layout() {
    root.innerHTML = `<fieldset class="mq-shell">
      <div class="mq-card mq-target">
        <div data-mq-catalog></div>
        ${handout?'':`<div class="mq-both" data-mq-both hidden>
          <label><input type="checkbox" name="pair" ${paired?'checked':''}> 同时写入高中数学精品讲义</label>
          <div data-mq-extra hidden></div></div>`}
        ${selection('type', '题型', Object.entries(types))}
        ${handout ? '' : selection('isMother', '同源母题', [[false, '否'], [true, '是']])}
      </div>
      <div class="mq-grid">
        <section class="mq-card mq-fields">
          <details><summary>粘贴整题文本自动拆分</summary>
            <textarea name="raw" aria-label="整题文本" rows="5" placeholder="粘贴题干、A. B. C. D. 选项、【答案】和【解析】"></textarea>
            ${button('fill', '智能识别填充')}</details>
          ${area('stem', '输入题干。行内公式用 $...$，独立公式用 $$...$$。', 4)}
          <div class="mq-symbols" role="group" aria-label="向题干插入公式">${shortcuts.map(([text, code], index) =>
            `<button type="button" data-mq-symbol="${index}" title="${esc(code)}">${text}</button>`).join('')}</div>
          ${imageBox('stem')}
          <div data-mq-answers></div>
          ${handout ? `<div class="mq-row"><h3>四栏精讲</h3>${button('draft', '按题干与解析自动草拟初稿')}</div>` : ''}
          ${cols.map(name => area(name, name === 'analysis' ? '写出关键依据和每一步推导' : handout ? '可手动录入或先草拟，再核对修改' : '记录常见错误及检查方法',
            name === 'analysis' ? 4 : 2)).join('')}
          ${imageBox('analysis')}
        </section>
        <aside class="mq-card mq-preview">
          <div class="mq-row"><h3>实时预览</h3>
            <div class="mq-switch" role="group" aria-label="预览视角">${button('student', '学生做题视角')}${button('teacher', '教师 / 精讲解析视角')}</div></div>
          <div data-mq-errors role="alert"></div>
          <div class="mq-paper" data-mq-paper></div>
          <section class="mq-test">
            <h3>模拟批改测试</h3>
            <div class="mq-row"><input type="text" name="trial" aria-label="模拟学生答案">${button('grade', '测试判分')}</div>
            <output data-mq-result></output>
          </section>
        </aside>
      </div>
      <div class="mq-card mq-submit"><span>上传图片支持 PNG、JPEG、WebP，每张不超过 3 MB。</span>
        <strong role="status" data-mq-location></strong>
        ${button('save', '确认写入题库', 'v2-btn-primary')}</div>
    </fieldset>
    <div class="mq-notice" data-mq-notice role="status"></div>
    <section class="mq-notice" data-mq-receipts role="status" hidden></section>`;
    drawCatalog();
    drawAnswers();
    preview();
  }

  function showTarget(){
    if(!panel('location'))return;
    if(!handout){
      panel('both').hidden=!(draft.stage==='senior'&&draft.subjectKey==='math');
      if(panel('both').hidden&&paired){paired=false;field('pair').checked=false;panel('extra').hidden=true;}
    }
    const name=field(handout?'docId':'nodeId')?.selectedOptions[0]?.textContent;
    const valid=!!draft[handout?'docId':'nodeId'];
    panel('location').textContent=(handout?'精品讲义':paired?'主库和精品讲义':'主库')+' · '+
      (valid?name:'请选择位置')+(paired?' · '+(draft.docId?field('docId')?.selectedOptions[0]?.textContent:'请选择讲次'):'');
    if(!Object.values(receipts).some(r=>r.saved)){
      find('[data-mq-action=save]').textContent=paired?'确认写入两库':handout?'确认写入讲义':'确认写入题库';
    }
  }
  function drawExtra() {
    const box=panel('extra');
    if(!box)return;
    box.hidden=!paired;
    if(!paired)return;
    box.innerHTML=selection('docId','精品讲次',extras.map(d=>[d.id,d.chapter+' · '+d.title]),'选择讲次')+
      selection('afterId','精品插入位置',positions.map(q=>[q.id,'第 '+q.ordinal+' 题后 · '+q.stem.slice(0,34)]),'追加到本讲末尾')+
      pairedFields.map(k=>area(k,'学生版只显示题面，教师版收录此栏',2)).join('')+
      button('draft','根据本题草拟精讲')+'<p>两库共用当前题干、选项、答案和图片。两份回执分别记录，失败时只重试未确认的一端。</p>';
    if(receipts.main?.saved)box.querySelector('[data-mq-action=draft]').disabled=true;
    showTarget();
  }
  async function locateExtra(){
    const {runId,docId}=draft;
    const result=await api.manualQuestion('catalog',{target:'handout',runId,docId});
    if(docId)positions=result.questions||[];
    else {extras=result.documents||[];draft.runId=result.runId;positions=[];}
    drawExtra();
  }

  function drawCatalog(query = '') {
    const stageRows = [['junior', '初中'], ['senior', '高中'], ['art_culture', '艺考']];
    panel('catalog').innerHTML = `${handout ? '' :
      selection('stage', '学段', stageRows, '选择学段') +
      selection('subjectKey', '学科', (catalog.subjects || []).map(item => [item.id, item.title]), '选择学科')}
      <label class="mq-search">${handout ? '搜索讲义' : '搜索章节或考点'}
        <input type="search" name="search" value="${esc(query)}" placeholder="${handout ? '册别、讲次或编号' : '教材章节、考点或编号'}"></label>
      <div class="mq-node" data-mq-node></div>
      ${handout ? selection('afterId', '插入位置', questions.map(item =>
        [item.id, `第 ${item.ordinal} 题之后 · ${String(item.stem).slice(0, 40)}`]), '追加到本讲末尾') : ''}`;
    drawNodes();
  }

  function drawNodes() {
    const id = handout ? 'docId' : 'nodeId';
    const input = field('search').value.trim().toLowerCase().split(/\s+/);
    const matches = (handout ? catalog.documents || [] : catalog.nodes || []).map(item =>
      [item.id, [item.chapter, handout && item.ordinal && `第 ${item.ordinal} 讲`, item.title, item.id].filter(Boolean).join(' · ')])
      .filter(([, label]) => input.every(term => label.toLowerCase().includes(term)));
    if (draft[id] && !matches.some(([key]) => key === draft[id])) {
      draft[id] = '';
      if (handout) { questions = []; draft.afterId = ''; field('afterId').length = 1; }
    }
    panel('node').innerHTML = selection(id, handout ? '具体讲义' : '教材章节 / 考点节点', matches,
      matches.length ? `请选择（${matches.length}）` : field('search').value.trim() ? '没有匹配结果' : handout ? '请选择讲义' : '请先选择学科');
    showTarget();
  }

  async function loadCatalog() {
    const { stage, subjectKey, runId, docId } = draft;
    const result = await api.manualQuestion('catalog', { target, stage, subjectKey, runId, docId });
    if (handout&&docId!==draft.docId) return;
    if (handout) {
      draft.runId = result.runId;
      if (docId) questions = result.questions;
      else catalog = result;
    } else catalog = { ...catalog, ...result };
    drawCatalog(field('search').value);
  }

  function drawAnswers() {
    const { type, options, answers, answerMode } = draft;
    if (isChoice(type)) {
      panel('answers').innerHTML = `<h3>选项与标准答案</h3><p>勾选${type === 'single' ? '一个' : '所有'}正确选项</p>
        ${options.map((value, i) => `<div class="mq-choice"><label><input type="${type === 'single' ? 'radio' : 'checkbox'}"
          name="choice" value="${letters[i]}"${answers.includes(letters[i]) ? ' checked' : ''}>${letters[i]}</label>
          <input type="text" name="options.${i}" aria-label="选项 ${letters[i]}" value="${esc(value)}"></div>`).join('')}
        <div class="mq-row">${options.length < 6 ? button('add', '添加选项 ' + letters[options.length]) : ''}
        ${options.length > 4 ? button('drop', '移除选项 ' + letters[options.length - 1]) : ''}</div>`;
    } else if (type === 'blank') {
      const ordered = answerMode === 'ordered';
      panel('answers').innerHTML = `${selection('answerMode', '填空判分方式',
        [['ordered', '单空 / 多空按序匹配'], ['alternatives', '单空 · 等价备选答案']])}
        <p>${ordered ? '每行对应一空，按顺序逐空核对。' : '同一个空可接受多种写法，命中任一行即可。'}</p>
        ${answers.map((value, i) => `<label class="mq-answer">${ordered ? `第 ${i + 1} 空` : `备选 ${i + 1}`}
          <input type="text" name="answers.${i}" value="${esc(value)}"></label>`).join('')}
        <div class="mq-row">${answers.length < 20 ? button('add', ordered ? '添加一空' : '添加备选答案') : ''}
          ${answers.length > 1 ? button('drop', '移除最后一行') : ''}</div>`;
    } else panel('answers').innerHTML = `<label>标准答案<textarea name="answers.0" rows="3">${esc(answers[0])}</textarea></label>`;
    field('trial').placeholder = type === 'blank' && answers.length > 1 && answerMode === 'ordered' ?
      '按顺序输入多空答案，用分号分隔' : type === 'multiple' ? '输入学生答案，例如 CA' : '输入学生可能填写的答案';
    field('trial').value = '';
  }

  function renderPaper(question, images, teacher, errors = []) {
    let mathCount = 0;
    const render = (value, label) => splitManualMath(value || '').map(part => {
      if (!part.math && !part.error) return esc(part.text);
      try {
        if (part.error) throw new Error(part.error);
        if (++mathCount > 160 || part.text.length > 2000) throw new Error('公式过多或过长');
        return katex.renderToString(part.text, { ...manualMathOptions, displayMode: part.display });
      } catch (error) {
        if (errors.length < 5) errors.push(`${label} · ${error.message.slice(0, 170)}`);
        return `<code class="mq-invalid">${esc(part.text)}</code>`;
      }
    }).join('');
    const img = slot => images[slot] ? `<img alt="${slot === 'stem' ? '题目' : '解析'}配图" data-mq-figure="${slot}">` : '';
    const stem = render(question.stem, labels.stem);
    const options = question.options.map((v, i) => `<div class="mq-option"><b>${letters[i]}</b>
      <div>${render(v, '选项 ' + letters[i])}</div></div>`).join('');
    const key = question.answers.map((v, i) => render(v, `标准答案 ${i + 1}`)).join(
      isChoice(question.type) ? '' : question.answerMode === 'alternatives' ? ' 或 ' : '；');
    const notes = cols.map(name => `<h4>${title(name)}</h4><div>${render(question[name], title(name)) || '待填写'}</div>
      ${name === 'analysis' ? img('analysis') : ''}`).join('');
    return `<span class="mq-tag">${types[question.type]}</span>
      <div class="mq-stem">${stem || '<span>输入题干后在这里查看排版</span>'}</div>${img('stem')}${options}
      ${teacher ? `<div class="mq-notes"><h4>标准答案</h4><div>${key || '待填写'}</div>${notes}</div>` : ''}`;
  }

  function showFigures(container, images) {
    for (const img of container.querySelectorAll('[data-mq-figure]')) img.src = images[img.dataset.mqFigure];
  }

  function preview() {
    const errors = [];
    for (const choice of ['student', 'teacher']) find(`[data-mq-action="${choice}"]`).setAttribute('aria-pressed', String(choice === mode));
    panel('paper').innerHTML = renderPaper(draft, urls, mode === 'teacher', errors);
    showFigures(panel('paper'), urls);
    panel('errors').textContent = errors.length ? '请修正公式\n' + errors.join('\n') : '';
    panel('result').textContent = '';
  }

  function validate(forSave) {
    const errors = validateManualQuestion(draft, katex);
    if(paired&&forSave){
      if(!draft.docId||!draft.runId)errors.unshift({field:'docId',message:'请先选定精品讲次。'});
      errors.push(...validateManualQuestion({...draft,target:'handout'},katex));
    }
    if (forSave) {
      const missing = handout ? [['docId', '请选择具体讲义。']] :
        [['stage', '请选择学段。'], ['subjectKey', '请选择学科。'], ['nodeId', '请选择教材章节或考点节点。']];
      const error = missing.find(([name]) => !draft[name]);
      if (error) errors.unshift({ field: error[0], message: error[1] });
    }
    const issue = forSave ? errors[0] : errors.find(item => /^(?:answers|options|stem|type|answerMode)/.test(item.field));
    if (issue) {
      (field(issue.field) || (issue.field === 'answers' ? field('choice') : null))?.focus();
      throw new Error(issue.message);
    }
    if (forSave && panel('errors').textContent) throw new Error('请修正预览区内的公式错误后再写入。');
  }

  function showNotice(message = '', error = false) {
    panel('notice').textContent = message;
    panel('notice').classList.toggle('mq-error', error);
  }

  async function run(operation, message = '') {
    if (busy) return;
    busy = true;
    const lock = find('fieldset');
    lock.disabled = true;
    showNotice(message);
    try {
      await operation();
      if (message && panel('notice').textContent === message) showNotice();
    } catch (error) {
      const retry = message === '正在读取目录…';
      showNotice(error.name === 'AbortError' ? '请求超时。请重试，重复提交不会新增第二题。' : error.message || '操作未完成，请重试。', true);
      if (retry) panel('notice').insertAdjacentHTML('beforeend', button('reload', '重新读取目录'));
    } finally {
      lock.disabled = false;
      busy = false;
    }
  }

  function refreshCatalog() {
    return run(loadCatalog, '正在读取目录…');
  }

  function displayImage(slot) {
    find(`[data-mq-file="${slot}"]`).innerHTML = urls[slot] ?
      `<img alt="已上传" src="${esc(urls[slot])}">${button('remove', '删除重传')}` : '';
    field(slot + 'Image').disabled = !!urls[slot];
    preview();
  }

  function upload(slot, file) {
    if (!file || busy || receipt) return;
    if (urls[slot]) return showNotice('请先删除已有配图，再上传新图。', true);
    if(Object.values(receipts).some(r=>r.saved))return;
    if (handout && !draft.runId) return showNotice('请先加载讲义目录。', true);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)
      return showNotice('请上传 3 MB 以内的 PNG、JPEG 或 WebP 图片。', true);
    void run(async () => {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('图片读取失败，请重新上传。'));
        reader.readAsDataURL(file);
      });
      const { image } = await api.manualQuestion('upload', { target, requestId: draft.requestId, runId: draft.runId, slot, dataUrl });
      draft.images[slot] = image;
      urls[slot] = dataUrl;
      displayImage(slot);
      showNotice('配图已上传。');
    }, '正在上传配图…');
  }

  async function removeImage(slot) {
    const image = draft.images[slot];
    if (!image || !await window.MrxuDialogs.ask({
      title: '删除这张配图？', destructive: true, accept: '删除配图',
      detail: '将移除当前草稿的' + (slot === 'stem' ? '题目' : '解析') + '配图。其他图片和本机原图不受影响，恢复需要重新上传。'
    }) || !root.isConnected || draft.images[slot] !== image) return;
    await api.manualQuestion('removeImage', { target, requestId: draft.requestId, runId: draft.runId, slot, image: draft.images[slot] });
    delete draft.images[slot];
    delete urls[slot];
    displayImage(slot);
  }

  async function pasteQuestion() {
    const raw = field('raw').value.trim();
    if (!raw) throw new Error('请先粘贴整题文本。');
    const parsed = splitPastedQuestion(raw, draft.type);
    if (!parsed.stem) throw new Error('未找到题干，请检查粘贴内容。');
    if (isChoice(parsed.type)) while (parsed.options.length < 4) parsed.options.push('');
    const changed = draft.stem.trim() && draft.stem.trim() !== parsed.stem;
    if (changed) {
      const old=draft;
      if (!await window.MrxuDialogs.ask({title:'换成新题？',accept:'换题并重新核对',destructive:true,
        detail:'新题将重新识别知识点和解析，移除原题答案、旧配图与插入位置。原题不会被修改。'}) ||
        !root.isConnected || draft!==old || busy) return;
      for (const slot of Object.keys(draft.images)) {
        await api.manualQuestion('removeImage',{target,requestId:draft.requestId,runId:draft.runId,slot,image:draft.images[slot]});
        delete draft.images[slot];
        delete urls[slot];
        displayImage(slot);
      }
      const {stage,subjectKey,runId,docId}=draft;
      draft={...freshDraft(target),stage,subjectKey,runId,docId};
      if(paired){draft.docId='';positions=[];drawExtra();}
      showTarget();
      for (const name of ['nodeId','afterId','search','trial']) if(field(name)) field(name).value='';
      if(field('isMother')) field('isMother').value='false';
      panel('result').textContent='';
      for (const name of cols) field(name).value='';
    }
    Object.assign(draft, parsed, { answerMode: 'ordered' });
    for (const name of ['type', 'stem', 'analysis']) field(name).value = draft[name];
    drawAnswers();
    preview();
    find('details').open = false;
    showNotice(changed ? '已切换新题。请重新核对考点、插入位置、配图和解析后入库。' : '已拆分，请核对题型、选项和答案。多空答案请逐行检查。');
  }

  async function savePair() {
    const state=await commitPair(api,structuredClone(draft),urls,receipts);
    const complete=Boolean(state.main.saved&&state.handout.saved);
    const partial=!!(state.main.saved||state.handout.saved);
    const result=['main','handout'].map(key=>{
      const {saved,error}=state[key];
      return `<p><strong>${targetNames[key]}</strong>　${saved?`已写入 · ${esc(saved.label)} · ${esc(saved.id)}${saved.replayed?'（原回执）':''}`:esc(error)}</p>`;
    }).join('');
    if(partial)onChanged();
    const output=panel('receipts');
    output.hidden=false;
    output.innerHTML=result+(partial?button('next','继续录入下一题'):'');
    if(partial){
      const keep=['trial',...(complete?[]:state.main.saved?['knowledge','guide','docId','afterId']:['nodeId','search','isMother'])];
      for(const ctl of root.querySelectorAll('fieldset input,fieldset select,fieldset textarea,fieldset button')){
        if(keep.includes(ctl.name)||['save','teacher','student','grade'].includes(ctl.dataset.mqAction)) continue;
        ctl.disabled=true;
      }
    }
    const action=find('[data-mq-action=save]');
    action.disabled=complete;
    action.textContent=complete?'两库已写入':partial?'只重试未确认目标':'重试两库写入';
    output.scrollIntoView({block:'nearest'});
  }

  async function save() {
    const saved = await api.manualQuestion('save', draft);
    if (!saved.id) throw new Error('未收到题目编号，请重试。');
    receipt = saved;
    root.innerHTML = `<fieldset class="mq-shell">
      <dialog class="mq-receipt" aria-label="写入回执"><article class="mq-card">
        <h2>题目已写入${targetNames[target]}</h2><p>${esc(saved.label)}</p>
        <p>题目 ID <strong>${esc(saved.id)}</strong></p>
        <div class="mq-row">${button('next', '继续录入下一题', 'v2-btn-primary')}
          ${button('view', handout ? '在讲义中查看本题' : '在题库中查看本题')}
          ${button('delete', '删除刚录入的题目', 'mq-danger')}</div></article></dialog>
      <div data-mq-view></div>
      </fieldset><div class="mq-notice" data-mq-notice role="status"></div>`;
    const dialog = find('dialog');
    const inline = () => dialog.replaceWith(dialog.querySelector('article'));
    dialog.onclose = inline;
    if (root.isConnected) dialog.showModal();
    else inline();
    onChanged();
  }

  function closeReceipt() {
    const dialog = find('dialog');
    if (dialog?.open) dialog.close();
  }

  async function view() {
    closeReceipt();
    const { id, runId } = receipt;
    const { draft: saved } = await api.manualQuestion('get', { id, runId, target, docId: draft.docId });
    const images = {};
    await Promise.all(Object.keys(saved.images || {}).map(async slot => {
      const result = await api.manualQuestion('readImage', { id, runId, target, slot });
      images[slot] = result.dataUrl;
    }));
    panel('view').innerHTML = `<article class="mq-card mq-paper"><h3>${esc(receipt.label)}</h3>${renderPaper(saved, images, true)}</article>`;
    showFigures(panel('view'), images);
  }

  async function next() {
    closeReceipt();
    if(paired&&(receipts.main?.saved||receipts.handout?.saved)&&!(receipts.main?.saved&&receipts.handout?.saved)){
      if(!await window.MrxuDialogs.ask({title:'离开未完成的双库录入？',detail:'已成功目标会保留，未确认目标将停止重试。',accept:'开始下一题',destructive:true}))return;
    }
    receipts={};
    const { stage, subjectKey, nodeId, isMother, docId, runId } = draft;
    draft = { ...freshDraft(target), stage, subjectKey, nodeId, isMother, docId, runId };
    urls = {};
    mode = 'student';
    receipt = null;
    questions = [];
    layout();
    if (handout) await loadCatalog();
    field('stem').focus();
    if(paired)drawExtra();
  }

  async function remove() {
    closeReceipt();
    const { id, runId, label } = receipt;
    const approved = await window.MrxuDialogs.ask({ title: '删除刚录入的题目？', destructive: true, accept: '删除题目',
      detail: `${label} · ${id}。将删除本题及其配图，操作无法撤销。已有学生作答的题目不能删除。` });
    if (!approved || !root.isConnected) return;
    await api.manualQuestion('delete', { id, runId, target, confirm: true, confirmId: id });
    onChanged();
    await next();
    showNotice('已删除该题。');
  }

  root.addEventListener('input', ({ target: control }) => {
    if (busy || control.matches('select, [type="file"], [type="checkbox"], [type="radio"]')) return;
    if(!Object.values(receipts).some(row=>row.saved)) showNotice();
    const [name, index] = control.name.split('.');
    if (name === 'search') return drawNodes();
    if (name === 'trial') { panel('result').textContent = ''; return; }
    if (name === 'raw') return;
    if (index == null) draft[name] = control.value;
    else draft[name][Number(index)] = control.value;
    preview();
  });

  root.addEventListener('change', ({ target: control }) => {
    if (busy) return;
    const { name, value } = control;
    if (control.type === 'file') {
      const file = control.files[0];
      control.value = '';
      return upload(control.closest('[data-mq-image]').dataset.mqImage, file);
    }
    if(name==='pair'){
      paired=control.checked;panel('extra').hidden=!paired;
      if(paired){draft.docId='';draft.afterId='';void run(locateExtra,'正在读取精品目录…');}
      else showTarget();
      return;
    }
    if(paired&&name==='docId'){
      draft.docId=value;draft.afterId='';positions=[];
      if(value)void run(locateExtra,'正在读取插入位置…');else drawExtra();
      return;
    }
    if (name === 'choice') {
      draft.answers = [...root.querySelectorAll('[name="choice"]:checked')].map(item => item.value);
      preview();
      return;
    }
    if (!control.matches('select')) return;
    const former = draft[name];
    draft[name] = name === 'isMother' ? value === 'true' : value;
    showNotice();
    if (['stage', 'subjectKey', 'docId'].includes(name)) {
      if (name === 'stage') { draft.subjectKey = ''; catalog = {}; }
      draft.nodeId = draft.afterId = '';
      questions = [];
      catalog.nodes = [];
      drawCatalog(handout ? field('search').value : '');
      if (value) void refreshCatalog();
    }
    showTarget();
    if (name === 'type') {
      draft.answerMode = 'ordered';
      if (isChoice(value) && isChoice(former)) {
        if (value === 'single') draft.answers = draft.answers.slice(0, 1);
      } else {
        draft.options = isChoice(value) ? blanks(4) : [];
        draft.answers = isChoice(value) ? [] : [''];
      }
    }
    if (name === 'type' || name === 'answerMode') drawAnswers();
    preview();
  });

  root.addEventListener('paste', event => {
    const file = [...(event.clipboardData?.files || [])].find(file => file.type.startsWith('image/'));
    if (!file || receipt) return;
    event.preventDefault();
    const slot = event.target.closest('[data-mq-image]')?.dataset.mqImage || (cols.includes(event.target.name) ? 'analysis' : 'stem');
    upload(slot, file);
  });

  root.addEventListener('click', async event => {
    const btn = event.target.closest('button');
    if (!btn || busy) return;
    const { mqAction: action, mqSymbol: symbol } = btn.dataset;
    if(!Object.values(receipts).some(row=>row.saved))showNotice();
    try {
      if (symbol != null) {
        const stem = field('stem');
        const { text, cursor } = insertSymbol(stem.value, stem.selectionStart, stem.selectionEnd, shortcuts[symbol][1]);
        draft.stem = stem.value = text;
        stem.focus();
        stem.setSelectionRange(cursor, cursor);
        preview();
      } else if (['student', 'teacher'].includes(action)) {
        mode = action;
        preview();
      } else if (action === 'reload') void refreshCatalog();
      else if (action === 'remove') void run(() => removeImage(btn.closest('[data-mq-image]').dataset.mqImage));
      else if (action === 'fill') await pasteQuestion();
      else if (action === 'add' || action === 'drop') {
        const list = isChoice(draft.type) ? draft.options : draft.answers;
        if (action === 'add') list.push('');
        else {
          const choice = isChoice(draft.type);
          const label = choice ? '选项 ' + letters[list.length - 1] : '第 ' + list.length + ' 行答案';
          if (!await window.MrxuDialogs.ask({
            title: '移除' + label + '？', accept: '确认移除', destructive: true,
            detail: '将从当前草稿移除' + label + (choice ? '及对应的正确答案标记。' : '。') + '其他内容不变。'
          }) || !btn.isConnected || busy || list !== (isChoice(draft.type) ? draft.options : draft.answers)) return;
          list.pop();
          if (isChoice(draft.type)) draft.answers = draft.answers.filter(key => letters.indexOf(key) < list.length);
        }
        drawAnswers();
        preview();
        field(`${isChoice(draft.type) ? 'options' : 'answers'}.${list.length - 1}`)?.focus();
      } else if (action === 'draft') {
        if (!draft.stem.trim() || !draft.analysis.trim()) throw new Error('先填写题干与零基础分步推导，再草拟其余三栏。');
        const notes = proposeTeachingNotes(draft.stem, draft.analysis);
        for (const [key, text] of Object.entries(notes)) if (!draft[key].trim()) draft[key] = field(key).value = text;
        preview();
        showNotice('已为留空的栏目草拟初稿，请逐栏核对。');
      } else if (action === 'grade') {
        validate(false);
        const grade = gradeManualAnswer(draft, field('trial').value);
        panel('result').classList.toggle('mq-error', !grade.correct);
        panel('result').textContent = (grade.correct ? '判定正确' : '判定错误') + (grade.feedback ? ' · ' + grade.feedback : '');
      } else if (action === 'save') {
        validate(true);
        void run(paired?savePair:save, '正在写入，请稍候…');
      } else if (action === 'view') void run(view, '正在读取已入库题目…');
      else if (action === 'next') void run(next, '正在读取目录…');
      else if (action === 'delete') void run(remove);
    } catch (error) { showNotice(error.message, true); }
  });

  if(handout)root.locate=async anchor=>{
    if(receipt||['stem','analysis','guide','knowledge','pitfall'].some(k=>draft[k].trim())||draft.answers.some(Boolean)||draft.options.some(Boolean)||field('raw').value.trim()||Object.keys(draft.images).length){
      showNotice('这份录入草稿还没有处理完。已保留原稿，请先保存，随后再从预览定位。',true);return;
    }
    const request=draft.requestId;
    try{
      const results=await api.manualQuestion('catalog',{target:'handout',runId:anchor.runId});
      if(request!==draft.requestId||draft.stem.trim())return;
      const doc=results.documents.find(d=>d.id===anchor.docId||d.teacherId===anchor.docId);
      if(!doc)throw Error('讲次已更新，请从目录重新选择。');
      const list=await api.manualQuestion('catalog',{target:'handout',runId:results.runId,docId:doc.id});
      if(request!==draft.requestId||draft.stem.trim())return;
      const pos=list.questions.find(q=>q.id===anchor.id)||list.questions.find(q=>String(q.ordinal)===String(anchor.ordinal));
      if(!pos)throw Error('找不到原题位置，请核对版本后重试。');
      catalog=results;questions=list.questions;
      Object.assign(draft,{runId:results.runId,docId:doc.id,afterId:pos.id});
      drawCatalog();showNotice('已定位到'+doc.title+'第 '+pos.ordinal+' 题之后。');
      field('stem').focus();
    }catch(error){showNotice(error.message||'插入位置暂时无法读取。',true);}
  };
  layout();
  if (handout) void refreshCatalog();
  return root;
}
