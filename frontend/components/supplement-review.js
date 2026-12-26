// Drill notes belong to the mounted subject state, never the official mistake records.
export const tags={
 hist:['时空错位','限定词漏读','因果混淆','论据不足'],
 geo:['图例误读','单位换算','过程缺环','术语混用'],
 en:['词块搭配','时态或主谓','时间听辨','转折漏读','范围遗漏']
};
export function tagPicker(k,id,s,esc){
 if(!tags[k])return '';
 const selected=s.errors?.get(id)?.selected;
 return `<div class="su-picker" role="group" aria-label="标记本题失分原因">
 <strong>哪里容易错？</strong><small>点选后可在本页错因单重练 · 自练不改灯</small>
 <div>${tags[k].map((name,i)=>`<button type="button" data-note-for="${esc(id)}" data-loss="${i}" aria-pressed="${!!selected?.has(i)}">${name}</button>`).join('')}</div></div>`;
}
export function recordTag(k,s,card,index){
 if(!card||!tags[k]?.[index])return;
 s.errors??=new Map();
 const mark=s.errors.get(card.id)||{...card,selected:new Set()};
 if(mark.selected.has(index))mark.selected.delete(index);else mark.selected.add(index);
 if(mark.selected.size)s.errors.set(card.id,mark);else s.errors.delete(card.id);
}
export function retryList(k,s,esc){
 if(!tags[k]||!s.errors?.size)return '';
 return `<section class="su-retry"><strong>本页错因单 · ${s.errors.size} 题</strong>
   <small>刷新后清除，不写入正式错题本</small>
   ${[...s.errors.values()].map(x=>`<button type="button" data-revisit="${esc(x.id)}"><span>${esc(x.title)}<small>${esc(x.axes)}　·　${[...x.selected].map(i=>tags[k][i]).join('、')}</small></span><b>重练 →</b></button>`).join('')}</section>`;
}

