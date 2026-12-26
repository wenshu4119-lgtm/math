import {tagPicker} from './supplement-review.js';
import {mathGuide} from './supplement-math.js';
import {availability,coreChoices} from './value-core.js';
import {labels} from './six-content.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const score=x=>Number(x.value_score.toFixed(4));
const signal={red:'红灯',yellow:'黄灯',green:'绿灯',review:'待复习',unknown:'暂无个人依据'};
  // Short cards are linked by skill, never by position in the sorted targets.
export const microLinks={hist_mc_timeline:'hist_t1',hist_mc_qualifier:'hist_t2',hist_mc_essay:'hist_t7',
    geo_mc_contour:'geo_t1',geo_mc_chain:'geo_t6',geo_mc_attr:'geo_t7'};
function choices(row,d,meta){
  const k=row.subject, {optional}=availability(d,k);
  if(k==='math'||k==='en')return coreChoices(k,d,meta);
  const plan=row.value_plan;
  if(plan){
    return (optional?plan.micro:plan.top3).map(id=>plan.tasks.find(x=>x.id===id)).filter(Boolean).map(t=>({
      subject:k,id:t.id,title:t.title,minutes:t.minutes,axis:t.area+' × '+t.axis,optional,
      reason:signal[t.signal]+' · '+t.reason,phase:t.phase,value_score:+(t.value_score*10).toFixed(4),
      trace:'顺位 '+t.phase+' · '+t.weight_c/100+' × '+t.gap_bp/100+'% ÷ '+t.minutes+' 分钟 × 10'
    }));
  }
  const engine=row.value_engine;
  if(!engine)return [];
  const targets=optional?engine.targets.filter(t=>engine.micro_cards.some(m=>microLinks[m.card_id]===t.target_id)):engine.targets;
  return targets.slice(0,3).map(t=>{
    const micro=optional?engine.micro_cards.find(m=>microLinks[m.card_id]===t.target_id):null;
    return {subject:k,id:micro?.card_id||t.target_id,optional,skill:t.skill_index,step:t.recommended_step,
      title:micro?.tag||t.name,axis:t.axis1_labels.join('/')+' × '+t.axis2_label,minutes:micro?.est_minutes||t.est_minutes,
      reason:micro?.title||t.clearing_action,phase:t.stage_rank,value_score:t.value_score,
      trace:(micro?'按原靶点「'+t.name+'」排序 · ':'')+t.max_points_c/100+' × '+Math.round(t.effective_chance*100)+'% ÷ '+t.est_minutes+' 分钟 × '+t.priority_weight+' × 10'};
  });
}

// Only compare subject heads. Never reorder a subject's native prerequisites.
export function buildQueue(rows,d,meta={}){
  const pools=Object.fromEntries(rows.map(row=>[row.subject,choices(row,d,meta)]));
  const bySubject=Object.fromEntries(Object.entries(pools).map(([k,xs])=>[k,xs.slice(0,3)]));
  const order=Object.keys(labels);
  const sorted=Object.values(bySubject).map(items=>items[0]).filter(Boolean).sort((a,b)=>
    Number(a.optional)-Number(b.optional) || Number(b.phase===0)-Number(a.phase===0) ||
    b.value_score-a.value_score || a.minutes-b.minutes || order.indexOf(a.subject)-order.indexOf(b.subject));
  return {bySubject,pools,sorted,rest:!!d.loop?.isRestDay};
}

export function renderNext({sorted,rest}){
  const x=sorted[0];
  if(!x)return '<section class="hub-next">暂无可用推荐</section>';
  return `<section class="hub-next v-next" aria-label="下一步整块行动">
    <div class="v-lead"><div class="hub-kicker">${rest?'休息日 · 自愿复习':'现在就做这一块'} · ${x.optional?'碎片自练':'今日优先'}</div>
    <div class="hub-next-title">${labels[x.subject]} · ${esc(x.title)}　约 ${x.minutes} 分钟</div>
    <div class="v-why">最值 ${score(x)}　${esc(x.reason)}</div></div>
    <button type="button" class="hub-btn hub-btn-primary" data-value-go="${x.subject}" data-head="${esc(x.id)}">去${labels[x.subject]}${x.optional?'自练':'学习'} →</button>
    <details><summary>查看排单依据 · ${sorted.length} 科</summary>
    <p>每科取首选。先排今日未完成的科目，逾期作业优先，再按最值从高到低、用时从短到长，同值同用时按导航顺序。碎片自练不追加课时。最值只用于排序，不代表预计提分。</p>
    ${sorted.map((t,i)=>`<button type="button" class="v-line" data-value-go="${t.subject}" data-head="${esc(t.id)}"><b>${i+1}　${labels[t.subject]}</b><span>${esc(t.title)} · ${t.optional?'碎片':'已排科目'} · ${t.minutes} 分钟<small>${esc(t.trace)}</small></span><b>${score(t)} ›</b></button>`).join('')}
    </details></section>`;
}
export function topCards(list,budget,selected,pool,s={}){
  if(!list?.length)return '';
  const k=list[0].subject;
  const core=k==='math'||k==='en';
  const active=pool.find(x=>x.id===selected);
  const guide=k==='math'&&active?mathGuide(active.id,esc):'';
  const rule=k==='math'?'逾期作业、红灯母题、其余任务、基础回忆依次优先。':k==='en'?'先练高频词块、语法子灯与听力预读。重复词按本机收录次数选取。':'';
  const filters=core?`<details class="v-filters"><summary>按${k==='math'?'五站':'学习环节'}与靶点选练</summary>
    <div>${['axis','focus'].map(field=>`<label>${field==='axis'?(k==='math'?'五站':'学习环节'):'训练靶点'}<select data-axis="${field}"><option value="">全部</option>${[...new Set(pool.map(t=>t[field]))].map(label=>`<option>${esc(label)}</option>`).join('')}</select></label>`).join('')}</div>
    ${pool.map((x,i)=>`<button type="button" data-pool="${i}">${esc(x.axis)} · ${esc(x.focus)}　${esc(x.title)} →</button>`).join('')}<p hidden>没有匹配的自练，可切换筛选条件。</p></details>`:'';
  return `<section class="v-top" aria-label="${labels[k]}最值分 Top 3">
    <div class="v-title"><strong>${labels[k]}最值分 · Top 3</strong><span>${budget.optional?budget.reason+' · 可选碎片自练':'今日安排 '+budget.minutes+' 分钟'}</span></div>
    <div class="v-cards">${list.map((x,i)=>`<button type="button" data-value-pick="${i}" data-value-id="${esc(x.id)}" aria-pressed="${x===active}">
      <span><b>0${i+1}</b> ${esc(x.axis)}${x.focus?' × '+esc(x.focus):''}　· ${x.minutes} 分钟</span>
      <strong>${esc(x.title)}</strong><small>${esc(x.reason)}</small>
      <span class="v-mark">最值 ${score(x)}　→</span></button>`).join('')}</div>
    <details><summary>排序依据与用时</summary><p>${rule}最值仅供选练，不是实测成绩。碎片卡沿用对应靶点的排序，不增加今日任务。</p>
      ${list.map((x,i)=>`<p>${i+1}　${esc(x.trace)} ≈ ${score(x)}</p>`).join('')}</details>
    ${filters}
    ${core&&active?`<div class="v-recall" tabindex="-1"><strong>自练 · 不计分、不改灯</strong>${guide||`<p>${esc(active.prompt)}</p><details><summary>核对思路</summary>${esc(active.answer)}</details>`}
      ${k==='en'?tagPicker(k,active.id,s,esc):''}
      <button type="button" class="hub-btn" data-value-work>打开${esc(active.axis)} →</button></div>`:''}
  </section>`;
}

