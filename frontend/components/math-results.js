export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pct=(a,b)=>b?Math.floor(1000*a/b)/10+'%':'待测评';
export const phase=p=>({initial:'初评 / 待复核',reviewed:'已复核',pending:'待初评'})[p];
export const lamp=l=>`<span class="mlLamp"><i class="dot ${l}"></i>${({green:'绿灯',yellow:'黄灯',red:'红灯',gray:'待测评'})[l]}</span>`;
export const summary=g=>`<div class="mlSummary">${lamp(g.light)} <b>${esc(g.name)}</b> · ${g.ok} / ${g.n} · ${pct(g.ok,g.n)}<small>${g.tags.map(esc).join('　')}</small></div>`;
export function tables(s){
 const table=(heads,rows)=>`<div class="mlTable"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((v,i)=>'<td data-name="'+heads[i]+'">'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 return `<section class="panel mlResults"><h2>逐点数量与正确率统计</h2>
 <p>按单练正确率从低到高排列。题量和比率累计计算，灯色按最近一轮判定。综合题涉及的错误单独列出。</p>
 <h3>单点过关</h3>${s.singles.length?table(['知识点','单练题数','正确数','单练正确率','当前灯色','综合题涉及出错次数'],s.singles.map(k=>[esc(k.name),k.count+' 题',k.correct+' 题',pct(k.correct,k.count),lamp(k.light),k.errors+' 次'])):'<p>待测评</p>'}
 <h3>得分靶点 · 25 项</h3>${table(['题位','综合题数','得分率','当前灯色','高频卡壳子单点'],s.targets.map(x=>[x.id+' · '+esc(x.name),x.count+' 题',pct(x.earned,x.total),lamp(x.light),x.stuck.map(esc).join('、')||'—']))}</section>`
}
export function daily(s,admin){
 const d=s.stats,t=d.times.reduce((a,b)=>a+b,0);
 const panel=(label,v)=>`<div><b>${label}</b><strong>${pct(v.correct,v.count)}</strong><small>${v.groups} 项 · ${v.count} 题　${[v.initial?'初评 / 待复核':'',v.reviewed?'已复核':''].filter(Boolean).join(' · ')||'待测评'}</small></div>`;
 return `<section class="panel mlResults" id="results"><div class="line"><h2>当日统计结果</h2><div class="inline">
 <button data-do="points">逐点统计 ↗</button>${admin?'':'<button class="primary" data-do="photo">拍照评改</button>'}</div></div>
 <div class="mlDaily">${panel('得分靶点过关',d.target)}${panel('单点过关',d.single)}
 <div><b>今日战果</b><strong>${d.target.count+d.single.count?d.passed+' 项过关':'待测评'}</strong><small>清错题 ${d.cleared} 题 · 待老师复核 ${d.pending} 份</small></div></div>
 <div class="mlTime">${['学知识','基础','真题'].map((name,i)=>`<span>${name} ${d.times[i]} 分钟</span>`).join('')}
 <div>${d.times.map(n=>`<i style="width:${t?n*100/t:0}%"></i>`).join('')}</div></div>
 ${d.queue.filter(q=>q.day>s.today).map(q=>`<p>${esc(q.day)} · 错题/不会　${esc(q.title)} ${q.point&&!admin?`<button data-do="drill:${esc(q.point)}">提前巩固 →</button>`:'优先补练关联单点'}</p>`).join('')}
 ${d.receipts.length?`<details class="mlHistory"><summary>评改记录 · ${phase(d.receipts[0].phase)}　${d.receipts[0].summary.map(g=>lamp(g.light)+' '+pct(g.ok,g.n)).join('　')}</summary>
 ${d.receipts.map(r=>`<article><b>${r.day} · ${({photo:'拍照作业',lesson:'靶点训练',drill:'单点练习'})[r.source]} · ${phase(r.phase)}</b>
 ${r.phase==='pending'&&!admin?`<button data-do="retry:${r.receipt}">重新识别</button>`:''}
 ${r.summary.map(summary).join('')}<p>${r.questions.map(q=>esc(q.label)+' '+(q.correct?'✓':'✗')+' '+q.score+'/'+q.max).join('　')}</p></article>`).join('')}</details>`:''}</section>`
}
export async function mark(url,body){
 const form=body instanceof FormData;
 const r=await fetch('/api/v1/math-mark'+url,{cache:'no-store',...(body?{method:'POST',headers:form?{}:{'Content-Type':'application/json'},body:form?body:JSON.stringify(body)}:{})});
 const data=await r.json();if(!r.ok)throw Error(data.message||'保存失败，请核对后重试。');return data;
}
