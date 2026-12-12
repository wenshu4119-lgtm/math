// Two presentations of the same evidence. The case export is built from an
// allowlist of numeric aggregates; it never clones or redacts the live page.
(() => {
  'use strict';
  const subjects={math:'数学',cn:'语文',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=value=>Number.isFinite(value)?String(Math.round(value*10)/10):'—';
  const rate=(n,d)=>d?num(100*n/d)+'%':'暂无数据';
  const change=n=>n===0?'持平':Number.isFinite(n)?(n>0?'上升 ':'下降 ')+num(Math.abs(n))+' 个百分点':'缺少可比数据';
  function chart(before,after){
    return `<div class="growth-chart" aria-label="同难度阶段卷得分率" role="group">${[['上一次',before],['本次',after]].map(([name,grade])=>`
      <div><span>${name}</span><progress aria-label="${name}同难度阶段卷得分率" value="${num(grade.rate)}" max="100"></progress>
      <strong>${num(grade.rate)}%</strong></div>`).join('')}</div>`;
  }
  function renderSubject(row){
    const {latest,comparison:pair,projected:project}=row;
    const days=row.independent||[];
    const detail=grade=>`${escape(grade.date)} · ${escape(grade.kind)} · ${escape(grade.source)}${grade.minutes?' · 限时 '+num(grade.minutes)+' 分钟':''}`;
    const topics=grade=>grade.topics?.length?'覆盖 '+grade.topics.map(escape).join('、'):'';
    const previous=days.at(-2),current=days.at(-1);
    const describe=d=>escape(d.date)+'　'+num(d.correct)+' / '+num(d.total)+' 题 · '+rate(d.correct,d.total);
    return `<article class="growth-subject" data-growth-subject="${escape(row.key)}">
      <h3>${escape(subjects[row.key]||row.label)}</h3>
      <div class="growth-figures">
        <section><h4>当前实测 · 本次卷面</h4>${latest?`<strong>${num(latest.score)} / ${num(latest.max)} 分</strong>
          <p>${detail(latest)}</p><p>${escape(latest.label)}${latest.count?' · 本卷共 '+num(latest.count)+' 题，仅代表本次样本。':''}</p>`:'<p>暂无已核验试卷。完成限时卷并由教师核对原卷后显示。</p>'}
          ${row.pending?`<p>学生回填 ${num(row.pending)} 份待核对，不计入实测。</p>`:''}</section>
        <section><h4>预计提升空间</h4>${project?`<strong>距规划目标约 ${num(project.gap)} 分</strong>
          <p>${project.max?'按 '+num(project.max)+' 分制，':''}规划估计 ${num(project.estimate)} 分，目标 ${num(project.target)} 分。差距按整科计划估计，实际变化以复测为准。</p>`:
          '<p>暂无同周期规划估计。设定目标并更新学习进度后显示。</p>'}</section>
      </div>
      <section class="growth-series"><h4>同难度阶段卷</h4>
      ${pair?`<strong>${change(pair.delta)}</strong>
        ${chart(pair.before,pair.after)}
        <p>${escape(pair.before.date)} 与 ${escape(pair.after.date)} · 每卷 ${num(pair.after.count)} 题 · 限时 ${num(pair.after.minutes)} 分钟 · ${escape(pair.after.label)}</p>
        <details><summary>核对试卷范围与可比条件</summary>
          <p>前卷 · ${topics(pair.before)||'暂无考点名称'}</p><p>后卷 · ${topics(pair.after)||'暂无考点名称'}</p>
          <p>按题库难度标签、题型组合、题量、满分和限时匹配，排除重复题和同日重做。各卷考点可能不同，结果只反映两次卷面得分率变化。</p></details>`:
        '<p>还没有两份可比阶段卷。同科需有两次独立限时核验，每卷至少两题，题量、题型与难度组合、满分、限时相同，并排除重题。</p>'}
      </section>
      <section class="growth-series"><h4>隔日独立新题</h4>
      ${current?`<strong>${num(row.independentCorrect)} / ${num(row.independentTotal)} 题 · ${rate(row.independentCorrect,row.independentTotal)}</strong>
        <p>最近一次　${describe(current)}</p>${previous?`<p>上一次　${describe(previous)}</p>`:''}
        <p>按近期复测记录去重，排除当天练习、重复题、不确定作答和未核验自评。单题正确不足以认定稳定掌握。</p>
        ${days.length>2?`<details><summary>查看最近 ${days.length} 个复测日</summary><ol>${[...days].reverse().map(d=>`<li>${describe(d)}</li>`).join('')}</ol></details>`:''}`:
        '<p>尚无可核验的隔日新题。完成首练或收到变式任务后，在下一个复测日独立作答。</p>'}
      </section></article>`;
  }

  function render(report,{allowExport=false}={}){
    const data=report.growth||{},rows=data.subjects||[];
    const enough=rows.some(row=>row.latest||row.independentTotal);
    return `<section class="workbench-card growth-archive" data-growth-archive aria-labelledby="growth-heading" tabindex="-1">
      <header><div><h2 id="growth-heading">阶段成长档案</h2><p>${escape(report.alias||'学员')}${data.through?' · 截至 '+escape(data.through):''}</p></div>
        ${allowExport?`<button type="button" data-growth-export class="v2-btn" ${enough?'':'disabled'}>导出脱敏案例</button>`:''}</header>
      <p role="status" data-export-notice>${allowExport?(enough?'本机生成，只含学科和汇总结果。对外展示前请取得学生及监护人同意。':'有已核验的卷面或隔日新题后可导出。'):''}</p>
      <div class="growth-layout">${rows.map(renderSubject).join('')||'<p>暂无可比较的记录。完成一次独立复测或提交阶段卷供老师核对后，在这里查看变化。</p>'}</div>
    </section>`;
  }

  function anonymized(growth) {
    const items=[];
    for(const row of growth?.subjects||[]){
      if(!Object.hasOwn(subjects,row.key)||!(row.latest||row.independentTotal))continue;
      const current=row.latest,pair=row.comparison;
      items.push(`<section><h2>${subjects[row.key]}</h2>
        <h3>最近实测</h3><p>${current?num(current.score)+' / '+num(current.max)+' 分，得分率 '+num(current.rate)+'%':'暂无已核验试卷'}</p>
        <h3>同难度阶段卷</h3>${pair?`<p>前卷 ${num(pair.before.rate)}%　后卷 ${num(pair.after.rate)}%　${change(pair.delta)}</p>
          ${chart(pair.before,pair.after)}<p>每卷 ${num(pair.after.count)} 题，限时 ${num(pair.after.minutes)} 分钟。</p>`:'<p>样本尚不可比。</p>'}
        <h3>隔日独立新题</h3><p>${row.independentTotal?num(row.independentCorrect)+' / '+num(row.independentTotal)+' 题，正确率 '+rate(row.independentCorrect,row.independentTotal):'尚无隔日独立新题记录。'}</p>
        <h3>预计提升空间</h3><p>${row.projected?'规划估计距目标约 '+num(row.projected.gap)+' 分。此项为规划差距，不能作为已经提高的分数。':'未纳入预测。'}</p></section>`);
    }
    if(!items.length)return '';
    return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
      <title>阶段学习案例</title><style>
      *{box-sizing:border-box}body{background:#faf9f6;color:#172c3c;font:16px/1.65 system-ui,sans-serif;margin:32px auto;max-width:800px;padding:0 18px}
      h1{font-size:26px}h2{font-size:21px;color:#174d45;margin:0}h3{font-size:16px;margin:14px 0 0}p{margin:4px 0}
      section{padding:22px;margin:18px 0;background:white;border-top:2px solid #174d45;break-inside:avoid}
      .growth-chart>div{display:grid;grid-template-columns:62px 1fr 63px;align-items:center;gap:9px}progress{width:100%;accent-color:#174d45}
      @page{size:A4;margin:18mm}@media print{body{background:white;margin:0;padding:0}section{padding:12px 0}}
      </style><body><h1>阶段学习案例</h1><p>只纳入已核验的成绩。阶段卷按题量、题型、难度标签、满分和限时匹配，排除同日与重复题。</p>
      ${items.join('')}<p>统计反映本次练习样本，不能据此推断升学考试分数。对外展示前须取得学生及监护人同意。</p></body></html>`;
  }

  function download(growth){
    const html=anonymized(growth);
    if(!html)throw Error('暂无可导出的实测样本。');
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='阶段学习案例-脱敏版.html';a.hidden=true;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  window.MrxuGrowth={render,anonymized,download};
})();
