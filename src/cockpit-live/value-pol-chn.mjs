// Reference exercise priorities. No estimated points, score writes, dates or randomness.
export const VERSION='value-v1';
export const supportsValue=k=>k==='politics'||k==='cn';
const books=['必修 1','必修 2','必修 3','必修 4','国际','法律','逻辑'];
const zones=['阅读','语用','写作'];
const themes=['社会发展','市场运行','基层治理','实践与认识','国际合作','民事权益','逻辑推理'];
const axes=['设问主体','传导链','原理论证'],skills=['字形默写','信息提取','结构计字'];
function task(id,area,axis,phase,title,weight_c,minutes,reason,short=false){
 return {id,area,axis,phase,title,weight_c,minutes,reason,short};
}
const political=books.flatMap((area,i)=>[
 task('actor'+i,area,axes[0],1,themes[i]+' · 找主体',300,3,'圈主体，排掉偷换对象的选项'),
 task('chain'+i,area,axes[1],1,themes[i]+' · 补链条',300,4,'补中间环节，排除绝对化干扰词'),
 task('argue'+i,area,axes[2],2,themes[i]+' · 原理与材料',500,8,'把采分关键词写进材料论证'),
 task('pair'+i,area,axes[2],1,themes[i]+' · 原理配对',300,5,'把设问与教材原理配成一对',true)
]);
const chinese=[
 ['sound',1,0,1,'读准多音字',200,5,'先读语境，分清字音',true],
 ['glyph',1,0,1,'形近字自查',200,5,'盯住偏旁，排除形近字',true],
 ['verse',0,0,1,'《登高》情境默写',300,6,'按语境默写，逐字核对',true],
 ['info',0,1,2,'信息阅读 · 核对证据',300,4,'检查结论是否超出材料'],
 ['detail',0,1,2,'文学阅读 · 找到细节',300,5,'用原文细节验证判断'],
 ['classical',0,1,2,'文言阅读 · 判词义',300,4,'先定语境再辨实虚词'],
 ['poem',0,1,2,'古诗阅读 · 意象',300,5,'抓住景物与情绪的联系'],
 ['language',1,1,2,'语用 · 衔接与病句',300,4,'找主干，排除语病'],
 ['intent',2,2,3,'作文 · 审题立意',500,7,'圈出题中的关系，避免偏题'],
 ['outline',2,2,3,'作文 · 列提纲与计字',500,9,'列分论点，按段核对字数']
].map(([id,a,b,...rest])=>task(id,zones[a],skills[b],...rest));
export function valueScore(weight_c,gap_bp,minutes){
 if(!Number.isSafeInteger(weight_c)||weight_c<=0||weight_c>15000||
    !Number.isSafeInteger(gap_bp)||gap_bp<0||gap_bp>10000||
    !Number.isSafeInteger(minutes)||minutes<1||minutes>1440)throw new RangeError('invalid scoring input');
 return Math.round(weight_c*gap_bp/(100*minutes))/10000;
}
function evidenceKey(subject,r){
 const match=typeof r.node==='string'&&r.node.match(/^senior_(cn|politics)_c([1-9]\d*)_i[1-9]\d*$/);
 const n=match&&match[1]===subject?Number(match[2]):0;
 if(r.node&&!n)return null;
 const tag=String(r.topic||'');
 if(subject==='politics'){
   if(n)return books[[4,6,9,12,16,20,24].findIndex(end=>n<=end)];
   const hits=[/中国特色社会主义|必修第?一册|必修\s*1/,/经济与社会|必修第?二册|必修\s*2/,/政治与法治|必修第?三册|必修\s*3/,/哲学与文化|必修第?四册|必修\s*4/,/国际政治与经济|多极化|经济全球化/,/法律与生活|民事权利|家庭与婚姻|社会争议解决/,/逻辑与思维|逻辑思维规则|科学思维观念/];
   const clean=tag.replace(/选择性必修|选必/g,'选修');
   const ids=books.filter((_,i)=>hits[i].test(clean));
   return ids.length===1?ids[0]:null;
 }
 if(n)return n===17?'glyph':n===13?'verse':n===14?'info':n===15?'detail':n===16?'writing':n===12||n===18?'poem':n===10||n===11?'classical':n<=9?'language':null;
 const keys=[['verse',/名句|默写/],['glyph',/错别字|字形/],['sound',/字音|多音字/],['info',/信息类/],['detail',/文学类/],['classical',/文言/],['poem',/古代诗歌|诗歌鉴赏/],['language',/语病|语言文字运用/],['writing',/作文|写作/]].filter(([,re])=>re.test(tag));
 return keys.length===1?keys[0][0]:null;
}
const factors={red:10000,review:8500,yellow:6500,unknown:3500,green:0};
function evidence(subject,rows){
 const result=new Map();
 for(const r of rows){
   if(r.subject!==subject)continue;
   const key=evidenceKey(subject,r);
   if(!key)continue;
   const status=r.signal;
   if(!['red','yellow','green','review'].includes(status))continue;
   if(status!=='review'&&(!Number.isInteger(r.attempts)||r.attempts<=0||!Number.isInteger(r.correct)||r.correct<0||r.correct>r.attempts))continue;
   const raw=status==='review'?0:Math.round(10000*(r.attempts-r.correct)/r.attempts);
   // A lamp gives the band; the actual error ratio separates two nodes of the same colour.
   const gap=status==='green'?0:status==='review'?factors.review:Math.round((7*factors[status]+3*raw)/10);
   const prior=result.get(key);
   if(!prior||gap>prior.gap||(gap===prior.gap&&factors[status]>factors[prior.status]))result.set(key,{gap,status});
 }
 return result;
}
export function valuePlan(subject,signals=[]){
 if(!supportsValue(subject))return null;
 const byKey=evidence(subject,signals);
 const tasks=(subject==='politics'?political:chinese).map((r,index)=>{
   const key=subject==='politics'?r.area:r.area==='写作'?'writing':r.id;
   const {gap,status}=byKey.get(key)||{gap:factors.unknown,status:'unknown'};
   return {...r,index,signal:status,gap_bp:gap,value_score:valueScore(r.weight_c,gap,r.minutes)};
 }).sort((a,b)=>Number(!a.gap_bp)-Number(!b.gap_bp)||a.phase-b.phase||b.value_score-a.value_score||a.index-b.index);
 const normal=tasks.filter(x=>subject==='cn'||!x.short);
 const micro=tasks.filter(x=>x.short);
 return {version:VERSION,areas:subject==='politics'?books:zones,axes:subject==='politics'?axes:skills,
   tasks,top3:normal.slice(0,3).map(x=>x.id),micro:micro.slice(0,3).map(x=>x.id)};
}

// Only called with the authenticated student ID and already authorized subject keys.
export async function loadValuePlans(db,sid,keys,today){
 const wanted=keys.filter(supportsValue);
 if(!wanted.length)return {};
 if(!sid||sid==='*')throw Error('missing student');
 const rows=await db.prepare(`SELECT subject,node_id AS node,light AS signal,attempts,correct,NULL AS topic
   FROM user_qbank_node_progress
   WHERE user_id=?1 AND stage='senior' AND subject IN (SELECT value FROM json_each(?2)) AND attempts>0
   UNION ALL
   SELECT DISTINCT m.subject,NULL,'review',NULL,NULL,
     CASE WHEN m.kind='100d' AND m.subject='politics' THEN a.volume
          WHEN m.kind='100d' THEN a.chapter ELSE q.module END
   FROM art_mistakes m
   LEFT JOIN art_100d_items a ON m.kind='100d' AND a.subject_key=m.subject AND a.item_id=m.item
   LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.subject_key=m.subject AND q.question_id=m.item
   WHERE m.student_id=?1 AND m.subject IN (SELECT value FROM json_each(?2)) AND m.streak<2
     AND m.kind IN ('100d','120d')`).bind(sid,JSON.stringify(wanted)).all();
 const day=await scheduledRows(db,sid,JSON.stringify(wanted),today);
 return Object.fromEntries(wanted.map(k=>{
   const plan=valuePlan(k,rows.results);
   return [k,{...plan,day:today,scheduled:schedule(k,day,plan)}];
 }));
}

// The daily ledger is independent of the optional practice bank. Never reallocate the original minutes.
const typeNames=['教师任务','背诵','基础练习','过关','周考','复测'];
function schedule(subject,rows,plan){
 return rows.filter(r=>r.subject===subject&&Number.isInteger(r.minutes)&&r.minutes>0&&r.minutes<=1440)
 .map((r,index)=>{
   const key=evidenceKey(subject,r);
   const same=plan.tasks.find(t=>subject==='politics'?t.area===key:key==='writing'?t.area==='写作':t.id===key);
   const signal=r.step===5?'review':same?.signal||'unknown';
   const gap_bp=r.step===5?factors.review:same?.gap_bp??factors.unknown;
   const weight_c=[300,200,300,300,500,300][r.step];
   const label=typeNames[r.step]+(r.seq?' · 第 '+r.seq+(r.step===1?' 张':' 题'):' · '+(r.pos+1));
   return {index,label,step:r.step,minutes:r.minutes,signal,gap_bp,weight_c,
     value_score:valueScore(weight_c,gap_bp,r.minutes)};
 }).sort((a,b)=>b.value_score-a.value_score||a.index-b.index);
}
async function scheduledRows(db,sid,subjects,today){
 const sql=`WITH daily AS (
    SELECT subject,step,refs,suggested,segments FROM cp_plan_item
    WHERE student_id=?1 AND subject IN (SELECT value FROM json_each(?2))
      AND day=?3 AND paused=0 AND suggested>0 AND step BETWEEN 1 AND 5
 ), blocks AS (
    SELECT subject,step,refs,min(suggested,json_array_length(refs)) qty,
      (SELECT sum(json_extract(j.value,'$[1]')-json_extract(j.value,'$[0]'))
       FROM json_each(segments) j WHERE json_extract(j.value,'$[0]')>=0
         AND json_extract(j.value,'$[1]')<=1440 AND json_extract(j.value,'$[1]')>json_extract(j.value,'$[0]')) total FROM daily
 )
 SELECT b.subject,b.step,r.key pos,b.total/b.qty minutes,
   coalesce(a.sequence,q.sequence) seq,CASE WHEN b.step=1 AND b.subject='politics'
     THEN a.volume WHEN b.step=1 THEN a.chapter ELSE q.module END topic
 FROM blocks b JOIN json_each(b.refs) r ON r.key<b.qty
 LEFT JOIN art_100d_items a ON b.step=1 AND a.item_id=r.value AND a.subject_key=b.subject
 LEFT JOIN art_120d_questions q ON b.step=2 AND q.question_id=r.value AND q.subject_key=b.subject
 WHERE b.qty>0 AND b.total%b.qty=0
 UNION ALL
 SELECT t.subject,0,row_number() OVER (PARTITION BY t.subject ORDER BY t.task_id)-1,
       sum(s.end_min-s.start_min),NULL,NULL
 FROM cockpit_task t JOIN cockpit_segment s ON t.task_id=s.task_id
 WHERE t.student_id=?1 AND t.subject IN (SELECT value FROM json_each(?2))
   AND t.day=?3 AND t.state='released' AND s.end_min>s.start_min
 GROUP BY t.subject,t.task_id ORDER BY 1,2,3`;
 return (await db.prepare(sql).bind(sid,subjects,today).all()).results;
}
