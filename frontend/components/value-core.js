// Advice only. A paper slot is evidence, never a new mark or a lamp transition.
import {station} from './student-benches.js';
const stations=['背诵过关','基础训练','考点过关','错题复盘','周考验收'];
const lights={red:'红灯',yellow:'黄灯',gray:'灰灯',green:'绿灯'};
const byValue=(a,b)=>a.phase-b.phase || b.value_score-a.value_score || a.minutes-b.minutes || a.id.localeCompare(b.id,'en');

export function availability(d,k){
  const p=d.loop?.alignedSubjects?.find(x=>x.subject===k);
  const minutes=p?.minutes??0;
  const rest=!!d.loop?.isRestDay;
  const complete=!!p&&(p.done||p.count>0&&p.completed>=p.count);
  const reason=rest?'休息日':complete?'今日已完成':!minutes?'今日未排':k==='math'&&d.paused?'数学暂停新练':'';
  return {minutes,reason,optional:!!reason};
}

function mathChoices(d){
  const active=(d.items||[]).filter(t=>!t.done&&!t.other&&(!t.sub||t.sub==='math'));
  const candidates=[];
  const check='遮住解析，复述题目给出的条件，再写出第一步。';
  const verify='对照原题，核对适用条件、关键式和易错符号。';
  for(const l of d.metrics?.lights||[]){
    const slot=d.score?.slots?.find(x=>x.slot===l.slot);
    if(l.color!=='red'||!slot||slot.status==='passed')continue;
    const task=active.find(x=>x.slot===l.slot&&x.kind==='bank');
    const step=task?station(task):1;
    candidates.push({id:'slot-'+l.slot,focus:'红灯母题',points:slot.points,priority:task?100:95,minutes:task?.minutes||5,step,
      title:'第 '+l.slot+' 题 · '+slot.topic+'母题',reason:'红灯 · '+(l.stage||'复习')+' · '+(task?'有同题位任务':'对照原卷自查'),
      prompt:slot.topic+' · '+check,answer:verify});
  }
  for(const t of active){
    const step=station(t);
    const overdue=t.kind==='homework'&&t.color==='red';
    const priority=overdue?110:t.color==='red'?90:t.kind==='review'?83:t.color==='yellow'?74:65;
    const id=t.slot?'slot-'+t.slot:'task-'+t.key;
    candidates.push({id,step,focus:overdue?'逾期作业':t.kind==='review'?'错题':lights[t.color]||'日常练习',points:t.points,priority,minutes:t.minutes||3,title:t.topic||t.title||stations[step],
      reason:[lights[t.color],t.why||t.reason||'今日任务'].filter(Boolean).join(' · '),
      prompt:t.kind==='card'?'合上卡片，默写一个公式及其使用条件。':check,answer:verify});
  }
  const drills=[
    ['集合与交集','A = {1, 2}，B = {2, 3}。A ∩ B 是什么？','只有 2 同时属于两个集合，所以交集是 {2}。'],
    ['复数乘法','算一算 (1 + i)²。','用 i² = −1，展开得 1 + 2i − 1 = 2i。'],
    ['等差数列','首项 2，公差 3，第 5 项是多少？','2 + 4 × 3 = 14。注意只有 4 个间隔。']
  ];
  drills.forEach(([title,prompt,answer],step)=>candidates.push({id:'base-'+step,focus:'基础回忆',step,title,prompt,answer,
    priority:50-step,minutes:3,reason:'基础回忆 · 通用自查'}));
  return candidates
    .map(x=>({...x,axis:stations[x.step]}));
}

function englishChoices(meta){
  // Device repetition counts are not formal proficiency or exam frequency.
  const frequent=Object.entries(meta||{}).filter(([word,m])=>word.trim()&&Number.isSafeInteger(m?.count)&&m.count>1&&m.status!=='green')
    .sort((a,b)=>b[1].count-a[1].count||a[0].localeCompare(b[0],'en'))[0];
  const word=frequent?.[0].slice(0,40);
  return [
    {id:'chunks',focus:'高频词块',axis:'词汇与语料',step:'vocab',title:'高频词块'+(word?' · '+word:''),minutes:3,priority:word?94:84,
      reason:word?'本机收录 '+frequent[1].count+' 次 · 先复习重复词':'通用搭配 · 阅读与写作共用',
      prompt:word?'用 '+word+' 说出一个常见搭配，再造一个句子。':'补出固定搭配。We need to ___ measures to save water.',
      answer:word?'对照生词本的释义和搭配，核对语义与词性。':'take measures 表示“采取措施”。'},
    {id:'grammar',focus:'语法子灯',axis:'语法填空',step:'grammar',title:'语法子灯 · 谓语',minutes:4,priority:82,
      reason:'9 类规则 · 先辨时态与主谓一致',prompt:'She ___ (live) here since 2020. 她目前仍住在这里。',
      answer:'可填 has lived 或 has been living。注意 since 和第三人称单数。'},
    {id:'listen',focus:'听力预读',axis:'听力与周考',step:'listening',title:'听力 · 预读辨义',minutes:5,priority:80,
      reason:'先圈时间和转折 · 无音频也可预读',prompt:'读一遍再遮住原句。We planned to leave at six, but left at seven. 实际几点出发？',
      answer:'七点。but 后的信息修正了原计划。此处只练预读，不计听力成绩。'},
    {id:'read',focus:'信息定位',axis:'题型专项练',step:'practice',title:'阅读定位',minutes:8,priority:60,reason:'延伸练习',prompt:'阅读 The library opens at nine on weekdays. 找出限定日期的词。',answer:'on weekdays 把开放时间限定在工作日。'}
  ];
}

export function coreChoices(k,d,meta){
  const budget=availability(d,k);
  const candidates=k==='math'?mathChoices(d):englishChoices(meta);
  const scored=candidates.map(x=>{
    const points=x.points||({chunks:3,grammar:1.5,listen:1.5,read:2.5}[x.id]??3);
    const phase=k==='math'?(x.priority===110?0:x.priority>=95?1:x.priority>50?2:3):(x.id==='read'?2:1);
    const minutes=budget.optional?Math.min(3,x.minutes):x.minutes;
    const value_score=+(points*x.priority/10/x.minutes).toFixed(2);
    return {...x,subject:k,phase,minutes,value_score,optional:budget.optional,
      trace:(phase===0?'逾期优先':'顺位 '+phase)+' · 参考权重 '+points+' × '+x.priority+'% ÷ '+x.minutes+' 分钟 × 10'};
  }).sort(byValue);
  const seen=new Set();
  return scored.filter(x=>!seen.has(x.id)&&seen.add(x.id));
}

export function goalNote(goals){
  const map=new Map((goals?.subjects||[]).map(t=>[t.subject,t.goal]));
  const targets=['cn','math','en','hist','geo','politics'].map(k=>map.get(k));
  if(!targets.every(Number.isFinite))return (Number.isFinite(goals?.all)?'全科目标 '+goals.all+' 分。':'')+'六科目标尚未填齐，暂不合计。';
  const sum=targets.reduce((n,x)=>n+Math.round(x*100),0)/100;
  const total=goals?.all;
  if(!Number.isFinite(total))return '全科目标待设置，六科目标合计 '+sum+' 分，仅供分科规划参考。';
  if(total===sum)return '全科目标与六科目标合计一致，均为 '+sum+' 分。';
  return '全科目标 '+total+' 分用于计算总分差距。六科目标合计 '+sum+' 分，仅供分科规划参考。两者不一致，请与规划老师核对。';
}

