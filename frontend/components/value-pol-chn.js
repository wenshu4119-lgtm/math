import {diagramFor,slices,sliceLabels,sourceLabel} from './supplement-humanities.js';

// Original, ungraded drills. No exam keys, private materials, or submitted answers.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Context, actor, causal link and principle each have an independent prompt.
const books=[
 ['改革开放推动生产关系调整，广大劳动者参与生产创新。',
  '谁是社会历史的主体？','人民群众','只有技术专家',
  '改革破除体制障碍后，为什么能促进生产发展？','生产活力得到释放','一切矛盾立即消失',
  '如何理解劳动者在改革中的作用？','人民群众是历史的创造者','社会发展只靠个别人推动','把劳动者参与创新与社会实践联系起来。'],
 ['央行实施降准。企业有合适的投资项目，并符合银行授信条件。',
  '谁实施降准？','中央银行','商业银行',
  '降准可能改善企业融资条件，中间环节是什么？','银行可贷资金可能增加','企业利润必然增长',
  '从宏观调控角度解释降准的作用。','运用货币政策调节经济','财政支出增加','从可贷资金和融资条件说明可能性，避免说成必然。'],
 ['社区居民委员会召开居民议事会，商量电梯加装方案。',
  '谁是材料中的基层群众性自治组织？','居民委员会','街道办事处',
  '协商为什么有助于形成共识？','不同诉求得到表达和协调','居民获得行政执法权',
  '从民主管理角度解释居民议事。','基层群众自治','政府依法行政','把居民协商、表达诉求与提高自治实效联系起来。'],
 ['农技人员根据试验结果修正播种方案，并在下一季验证。',
  '谁在材料中开展认识活动？','农技人员','播种方案',
  '从试验发现偏差到方案改进，需要哪一步？','根据实践反馈修正认识','只需坚持原有结论',
  '为什么要用田间试验检验方案？','实践是检验认识真理性的唯一标准','认识永远先于实践','将发现偏差、修正认识和再次验证串起来。'],
 ['两个国家共同治理跨境河流，通过协商明确各自的治理责任。',
  '承担协议义务的主体是谁？','签订协议的主权国家','所有国际组织',
  '双方能从分歧走向合作，关键条件是什么？','存在共同利益','国家利益完全相同',
  '从国家利益角度说明跨境合作的基础。','共同利益是国家合作的基础','国家之间已不存在竞争','指出共同的治理需求，保留利益差异。'],
 ['顾客购买台灯，商家按约交货，顾客按约付款。',
  '这份买卖合同的双方是谁？','商家与顾客','市场监管部门和顾客',
  '从合同成立生效到交易目的实现，需要什么？','双方按约全面履行义务','任何一方可随时单独改约',
  '从合同履行角度说明交货与付款。','当事人应按约全面履行义务','一方有权利就不承担义务','对应写出交付与支付价款两项义务。'],
 ['如果一个图形是正方形，那么它是矩形。图形甲是正方形。',
  '要判断的具体对象是什么？','图形甲','所有矩形',
  '由材料可推出哪一句？','图形甲是矩形','所有矩形都是正方形',
  '从推理结构看，为什么能推出结论？','充分条件假言推理的肯定前件式','肯定后件一定能肯定前件','先指出前件被肯定，再推出相应后件。']
];
const politics=books.flatMap((b,i)=>{
 const pick=(id,j)=>{const correct=(i+Math.floor(j/3))%2;return {id:id+i,context:b[0],ask:b[j],options:correct?[b[j+2],b[j+1]]:b.slice(j+1,j+3),correct,tip:b[j+1]+'。'}};
 return [pick('actor',1),pick('chain',4),pick('pair',7),
  {id:'argue'+i,context:b[0],ask:b[7],fields:['关键词与教材原理','对应材料与结论'],tip:b[8]+'。'+b[10]}];
});
const cn=[
 {id:'sound',context:'经过反复衡量，他重新调整了测量方法。',ask:'“衡量”和“测量”中的“量”分别怎么读？',options:['liáng、liáng','liàng、liáng'],correct:0,tip:'衡量、测量都读 liáng。表示数量时，如“重量”，读 liàng。'},
 {id:'glyph',context:'他把反复核对过的资料整理成册。',ask:'哪组词的字形都正确？',options:['再接再励、融会贯通','再接再厉、融会贯通'],correct:1,tip:'“再接再厉”用“厉”，“融会贯通”用“会”。'},
 {id:'verse',context:'《登高》中，落叶无边，江流不尽。',ask:'写出上句，补全“________，不尽长江滚滚来”。',fields:['上句 · 七个字'],answer:'无边落木萧萧下',tip:'无边落木萧萧下。写落叶声用草字头的“萧”。'},
 {id:'info',context:'新桥通车后，过河时间缩短了十分钟。沿岸商店尚未公布销售数据。',ask:'哪一项能由材料直接推出？',options:['过河用时缩短','沿岸收入必然上升'],correct:0,tip:'只给出了过河时间，不能把可能的经济影响说成事实。'},
 {id:'detail',context:'拆桥前，木匠在旧板上圈出几道刻痕，拿起软刷，一点点扫去木屑。',ask:'哪个细节最能看出木匠对刻痕的珍视？',options:['拆桥前','用软刷一点点清扫'],correct:1,tip:'动作和速度能支撑判断，时间背景本身不能。'},
 {id:'classical',context:'青，取之于蓝，而青于蓝。',ask:'两处“于”的意思分别是什么？',options:['从、比','比、从'],correct:0,tip:'前者引出来源，后者引出比较对象。'},
 {id:'poem',context:'万里悲秋常作客，百年多病独登台。',ask:'哪两个字直接强调长期漂泊和独自登临？',options:['万、百','常、独'],correct:1,tip:'“常”写经常作客，“独”写孤身登台。'},
 {id:'language',context:'通过这次修缮，使小桥恢复了通行。',ask:'哪种修改可以补回主语？',options:['删去“使”','把“这次”改为“本次”'],correct:0,tip:'删去“使”，让“小桥”成为主语。'},
 {id:'intent',context:'旧桥修复，有人主张全留，有人主张全换。请围绕留与换立论。',ask:'下面哪个立意直接回应了两者的关系？',options:['造桥应当越快越好','用安全划定更换底线，用见证价值判断保留范围'],correct:1,tip:'同时处理“留”和“换”，给出判断标准，不转谈速度。'},
 {id:'outline',context:'旧桥的木板已经开裂，却记录着小镇的水位变迁。',ask:'围绕“留与换”列提纲，写出判断标准、证据和解决办法。',fields:['中心论点','分论点与材料','回扣与结论'],tip:'可从通行安全和记忆价值立论。用裂缝和水位刻线举证，把旧板移到桥头展示。计字只核对篇幅，不判作文分。'}
];
const exercises=new Map([...politics,...cn].map(q=>[q.id,q]));
const signals={red:'相关考点有红灯',yellow:'相关考点有黄灯',review:'相关内容待复测',unknown:'待核定 · 建议起步',green:'相关考点已绿 · 可巩固'};
const count=arr=>Array.from(arr.join('').replace(/[\s\p{P}]/gu,'')).length;
const control=(action,label,extra='')=>'<button type="button" data-vp="'+action+'" '+extra+'>'+label+'</button>';
function group(title,arr,key,val){
 return `<div class="vp-filter"><b>${title}</b>${[-1,...arr.keys()].map(i=>control(key+':'+i,i<0?'全部':esc(arr[i]),'aria-pressed="'+(val===i)+'"')).join('')}</div>`;
}

const currentKey=v=>v.slice>0?v.active+'@'+v.slice:v.active;
function ensureAttempt(v){
 const key=currentKey(v);
 if(!v.attempts.has(key))v.attempts.set(key,{choice:null,fields:[],shown:false});
}
function recommendations(k,row,minutes,s,queue){
 const plan=row?.value_plan;
 if(plan?.version!=='value-v1'||!['politics','cn'].includes(k))return '';
 const v=s.value??={area:-1,axis:-1,attempts:new Map(),active:null,more:false};
 const micro=minutes===0;
 const ids=queue.map(x=>x.id);
 const top=ids.map(id=>plan.tasks.find(t=>t.id===id)).filter(Boolean);
 const list=plan.tasks.filter(t=>(v.area<0||plan.areas[v.area]===t.area)&&(v.axis<0||plan.axes[v.axis]===t.axis));
 const chip=t=>`<span class="vp-label">${esc(t.area)}</span><span class="vp-axis">${esc(t.axis)}</span>`;
 const board=top.map((t,i)=>`<button type="button" class="vp-card" data-value-id="${esc(t.id)}" data-vp="open:${esc(t.id)}" aria-pressed="${t.id===v.active}">
  <span class="vp-meta"><span class="vp-no">0${i+1}</span>${chip(t)}<strong>${t.minutes} 分钟</strong></span>
  <span class="vp-main">${esc(t.title)} <span aria-hidden="true">→</span></span>
  <span class="vp-reason">${esc(t.reason)}</span>
  <span class="vp-bottom"><b class="vp-${t.signal}">${signals[t.signal]}</b><span>最值 ${+(t.value_score*10).toFixed(4)}</span></span></button>`).join('');
 const choice=plan.tasks.find(t=>t.id===v.active);
 const browse=v.more?`<div class="vp-browser">
    ${group(k==='cn'?'卷面分区':'教材模块',plan.areas,'area',v.area)}
    ${group('能力靶点',plan.axes,'axis',v.axis)}
    <div class="vp-list">${list.map(t=>control('open:'+t.id,`<span>${chip(t)}</span><b>${esc(t.title)}</b><small>${t.minutes} 分钟 · 最值 ${+(t.value_score*10).toFixed(4)}</small>`,'aria-pressed="'+(t.id===v.active)+'"')).join('')||'<p>本组合没有对应自练。'+control('reset','查看全部组合')+'</p>'}</div></div>`:'';
 return `<section class="vp" aria-label="最值分建议">
 <div class="vp-head"><h3>当前最值分 Top 3 建议</h3>${micro?'<b class="vp-short">5–10 分钟碎片补漏卡 · 任选一张</b>':''}
 ${control('browse',v.more?'收起筛选 ↑':'按'+(k==='cn'?'分区':'模块')+'和能力选练 ↓','aria-expanded="'+v.more+'"')}</div>
 <div class="vp-cards">${board}</div>
 <div class="vp-foot">${micro?'碎片自练不占正式排程。':''}自练不改灯、不计正式分。最值只用于排序。
 <details><summary>排序依据</summary><p>${k==='cn'?'先字音字形和默写，再客观阅读与语用，最后审题列纲。':'先核对选择题主体、干扰词与传导链，再练大题关键词和原理。'}已绿项后置。同档按参考权重 × 补漏系数 ÷ 分钟 × 10 排序，缺记录时用起步权重。</p>${queue.map((x,i)=>`<p>${i+1}　${esc(x.trace)} ≈ ${x.value_score}</p>`).join('')}</details></div>
 ${k==='cn'?`<div class="su-shelf"><div><strong>语文短练 · 首批 12 题</strong><small>自练不改灯 · ${row.score_c==null?'真卷成绩待核定':'短练不计入卷面'}</small></div>
 ${Object.entries(sliceLabels).map(([id,title])=>control('open:'+id,title+' · 4','aria-pressed="'+(id===v.active)+'"')).join('')}</div>`:''}
 ${choice?practice(choice,v):''}${browse}
 ${!micro&&plan.scheduled?.length&&plan.scheduled.reduce((n,t)=>n+t.minutes,0)===minutes?
   '<details class="vp-today"><summary>今日已排任务 · 逐项查看最值（'+plan.scheduled.length+' 项）</summary>'+
   plan.scheduled.map(t=>'<p>'+esc(t.label)+' · '+t.minutes+' 分钟 · '+signals[t.signal]+' · 最值 '+(t.value_score*10).toFixed(4)+'</p>').join('')+'</details>':''}</section>`;
}
function practice(t,v){
 const batch=slices[t.id],part=v.slice||0;
 const q=part?batch?.[part-1]:exercises.get(t.id),a=v.attempts.get(currentKey(v))||{fields:[],choice:null};
 if(!q)return '';
 const hint=a.shown?`<p role="status" class="vp-hint">${q.options?(a.choice===q.correct?'自查相符。':'再辨一遍。'):q.answer?(a.fields[0]?.replace(/[\s，。]/g,'')===q.answer?'字形相符。':'请逐字核对。'):'对照提纲。'}${esc(q.tip)}</p>`:'';
 return `<article class="vp-drill" tabindex="-1"><div class="vp-head"><h3>${esc(part?sliceLabels[t.id]:t.title)} · ${t.minutes} 分钟</h3>${control('close','收起自练')}</div>
 <div class="su-caption">${esc(t.area)} × ${esc(t.axis)}　·　自练不改灯</div>
 ${diagramFor(t.id,a.shown)}
 ${batch?`<div class="su-tabs"><b>${esc(q.source||sourceLabel[t.id])}</b><div>${[0,1,2,3].map(n=>control('slice:'+n,String(n+1),'aria-label="第 '+(n+1)+' 题" aria-pressed="'+(part===n)+'"')).join('')}</div></div>`:''}
 <p>${esc(q.context)}</p><p><b>${esc(q.ask)}</b></p>
 ${q.options?`<div class="vp-pick">${[...q.options,'不确定'].map((x,i)=>control('pick:'+i,esc(x),'aria-pressed="'+(a.choice===i)+'"')).join('')}</div>`:
 q.fields.map((x,i)=>`<label>${esc(x)}<textarea data-vp-field="${i}" rows="${q.answer?1:2}" maxlength="1000">${esc(a.fields[i])}</textarea></label>`).join('')+
 `<div class="vp-head">${control('check','核对参考')}<small><span data-vp-count>${count(a.fields)}</span> 字 · 仅本页保留</small></div>`}
 ${hint}<small>参考权重 ${t.weight_c/100} × 补漏系数 ${t.gap_bp/10000} ÷ ${t.minutes} 分钟 × 10 ≈ ${+(t.value_score*10).toFixed(4)}　·　自练不改灯</small></article>`;
}
function valueClick(s,token){
 const v=s.value;if(!v)return;
 const [action,id]=token.split(':');
 if(action==='browse')v.more=!v.more;
 if(action==='reset')v.area=v.axis=-1;
 if(action==='area'||action==='axis'){v[action]=Number(id);v.active=null}
 if(action==='close')v.active=null;
 if(action==='open'&&exercises.has(id)){
   v.active=id;v.slice=0;ensureAttempt(v);
 }
 if(action==='slice'&&slices[v.active]&&/^[0123]$/.test(id)){v.slice=+id;ensureAttempt(v)}
 const a=v.attempts.get(currentKey(v));
 if(a&&action==='pick'){a.choice=Number(id);a.shown=true}
 if(a&&action==='check')a.shown=true;
}
function valueInput(s,el){
 const a=s.value?.attempts.get(currentKey(s.value));
 if(!a)return;
 a.fields[+el.dataset.vpField]=el.value;a.shown=false;
 const block=el.closest('.vp-drill');
 block.querySelector('.vp-hint')?.remove();
 block.querySelector('[data-vp-count]').textContent=count(a.fields);
}

export {recommendations,valueClick,valueInput};
