import {requireOk} from './auth.mjs'
export const slots=[['listening','听力',30],['reading','阅读理解',37.5],['sevenFive','七选五',12.5],['cloze','完形填空',15],['grammar','语法填空',15],['applied','应用文',15],['continuation','读后续写',25]]
export const intervals=[1,3,7,14,30]
export const localDay=(ms=Date.now())=>new Date(ms+8*3600000).toISOString().slice(0,10)
export const plus=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10)
export const lamp=(a,b)=>!Number.isFinite(a)||!Number.isFinite(b)||b<=0||a<0||a>b?'gray':a*10>=9*b?'green':a*10>=8*b?'yellow':'red'
export function score(x){
 const {value,max,basis}=x
 requireOk(Number.isFinite(value)&&Number.isFinite(max)&&value>=0&&max>0&&value<=max,422)
 const labels={written120:'笔试原分',written_scaled150:'笔试折算',full150_v1:'含听力全卷',partial:'专项',unknown:'口径待核'}
 requireOk(Object.hasOwn(labels,basis),422)
 const full=basis==='full150_v1'
 if(basis==='written120')requireOk(max===120,422)
 if(full||basis==='written_scaled150')requireOk(max===150,422)
 const parts={}
 if(full && x.parts){
   let sum=0
   for(const [key,,n] of slots){
    const a=x.parts[key];requireOk(Number.isSafeInteger(a)&&a>=0&&a<=n*1000,422)
    sum+=a;parts[key]={value:a/1000,light:lamp(a,n*1000)}
   }
   requireOk(sum===Math.round(value*1000),422)
 }
 return {title:x.title,day:x.day,basis,label:labels[basis],value,max,parts,
   reference:basis==='written120'?value*1.25:null,confirmed:!!x.confirmed,correct:x.correct??null,wrong:x.wrong??null}
}
export function schedule(prev,answer,day){
 const p=prev||{level:0,lapses:0,streak:0,exempt:0}
 if(answer==='slash'||answer==='undo'){
   requireOk(Boolean(p.exempt)===(answer==='undo'),409,'免测状态已改变')
   return {...p,last_day:p.last_day||day,next_day:answer==='undo'?day:p.next_day||day,exempt:+(answer==='slash')}
 }
 requireOk(['forget','fuzzy','known'].includes(answer)&&!p.exempt,422)
 const mistake=answer==='forget',fuzzy=answer==='fuzzy'
 // A same-day recovery cannot lengthen the next interval.
 if(!mistake&&!fuzzy&&p.last_day===day&&p.next_day>day)return p
 const level=mistake?0:fuzzy?Math.max(0,p.level-1):Math.min(5,p.level+1)
 return {level,streak:mistake||fuzzy?0:p.streak+1,lapses:p.lapses+Number(mistake),
   last_day:day,next_day:plus(day,mistake||fuzzy?1:intervals[level-1]),exempt:0}
}
export const pairs=[['access','assess'],['adapt','adjust'],['anxious','anxiety'],['apply','application'],['attach','attachment']]
export const spell=[['adapt','使适应，改编'],['access','进入或使用的途径'],['assess','评估（动词）'],['assessment','assess 的名词'],['adjustment','adjust 的名词'],['anxious','anxiety 的形容词'],['attachment','attach 的名词'],['application','apply 的名词'],['appreciation','appreciate 的名词'],['opportunity','机会']]
export function exercises(deck,day){
 const words=deck.filter(x=>x.kind==='word'), sentences=deck.filter(x=>x.kind==='writing'),phrases=deck.filter(x=>x.kind==='phrase')
 const result=[]
 const add=(track,w,prompt,answer,choices,ref='')=>result.push({track,id:w.id,prompt,answer,choices,ref})
 const get=w=>words.find(x=>x.word===w)
 for(const [i,pair] of pairs.entries()){
  const w=get(pair[(i+Math.floor(Date.parse(day)/86400000))%2])
  if(w&&pair.every(v=>get(v)))add('pair',w,w.meaning.replace(/^\/[^/]+\/\s*/,''),w.word,pair)
 }
 for(const [word,prompt] of spell)if(get(word))add('spell',get(word),prompt,word)
 const hide=(x,word)=>x.replace(new RegExp('\\b'+word+'\\b','i'),'_____')
 const questions=[['access','途径','assess'],['adapt','改编','admission']]
 for(const [key,tip,other] of questions){
  const w=get(key)
  if(w?.context)add('sentence',w,hide(w.context.text,key),key,[other,key],w.context.ref)
 }
 const w=sentences.find(x=>x.word.includes('inquire about'))
 if(w)add('sentence',w,hide(w.word,'inquire'),'inquire',['inquire','involve'],w.sources[0])
 const meanings={'account for':'解释原因','in bulk':'成批地','make a difference':'产生影响'}
 for(const item of phrases)if(meanings[item.word])add('phrase',item,meanings[item.word],item.word,Object.keys(meanings))
 return result
}
export function plan(deck,srs,pool,events,day){
 const words=deck.filter(x=>x.kind==='word')
 const flash=srs.filter(s=>s.track==='flash'), by=new Map(flash.map(v=>[v.entry_id,v]))
 const done=new Set()
 for(const e of events.filter(x=>x.kind==='flash'))e.result.answer==='undo'?done.delete(e.item_ref):done.add(e.item_ref)
 const inPool=new Set(pool.filter(x=>x.state==='open'&&(!x.hits||x.last_day!==day)).map(x=>x.entry_id))
 const due=words.filter(x=>{const s=by.get(x.id);return s&&!s.exempt&&s.next_day<=day})
 .sort((a,b)=>by.get(a.id).next_day.localeCompare(by.get(b.id).next_day)||by.get(b.id).lapses-by.get(a.id).lapses)
 const unseen=words.filter(x=>!by.has(x.id))
 const repeat=new Map()
 for(const e of events.filter(e=>e.kind==='flash')){
   repeat.delete(e.item_ref)
   if(e.result.answer==='forget')repeat.set(e.item_ref,true)
 }
 const todo=[...new Set([...due,...unseen].filter(x=>inPool.has(x.id)).concat(due,unseen).map(x=>x.id))]
 const next=todo.filter(x=>!repeat.has(x))
 next.splice(Math.max(0,10-done.size),0,...repeat.keys())
 const valid=words.filter(w=>!by.get(w.id)?.exempt)
 const dayCount=words.filter(x=>by.get(x.id)?.last_day===day&&done.has(x.id)).length
 const total=Math.min(10,dayCount+todo.length)
 const daily={}
 for(const track of ['sentence','phrase','pair']){
   const items=exercises(deck,day).filter(x=>x.track===track)
   const passed=new Set(events.filter(e=>e.track===track&&e.result.ok).map(e=>e.item_ref))
   daily[track]={count:items.filter(x=>passed.has(x.id)).length,total:track==='pair'?1:3}
 }
 daily.flash={count:Math.min(dayCount,total),total}
 const met=k=>daily[k].count>=daily[k].total
 const current=pool.filter(x=>x.state==='open'&&(!x.hits||x.last_day!==day))
 const completed={vocab:!!words.length&&met('flash')&&!repeat.size&&met('pair'),sentence:met('sentence'),phrase:met('phrase'),
   pool:current.length===0&&events.some(e=>e.kind==='poolCheck'||e.kind==='poolQuiz'&&e.result.ok)}
 return {next,daily,completed,current:current.map(p=>p.entry_id),remaining:valid.length,queue:repeat.size,
  due:due.length,known:flash.filter(s=>s.streak>0&&!s.exempt).length,exempt:flash.filter(s=>s.exempt).map(s=>s.entry_id)}
}
