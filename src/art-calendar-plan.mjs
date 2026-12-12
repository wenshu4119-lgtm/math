const levelNames = ['保底','主攻','冲刺'];
const actions = {
  foundation: ['先找定义和必要条件，读一道例题，遮住过程重做。','把同一考点换个条件再做，解释上次错在哪。','做一次限时基础小卷，隔天用两道新题复核。'],
  methods: ['逐步写出已知、关系和结论，核对每一步的依据。','练两道中档变式，比较条件变化后该换哪条方法。','用学过的两个模块做一次混合限时训练，复查漏步。'],
  time: ['给基础题分配时间，超过上限先跳过，末尾再检查。','限时做题并记录超时步骤，单练最耗时的一步。','按试卷顺序做限时混合训练，复查取舍与填涂。']
};
const thresholds = ['两道基础新题都能独立写出关键步骤，再进入变式。','隔天做两道同类新题，能说清错因并独立完成后再加量。','按时完成已学范围的小卷，错项订正后留到次日独立复测。'];

function split(total,weights) {
  const sum=weights.reduce((a,b)=>a+b,0);
  const exact=weights.map(n=>n*total/sum);
  const slots=exact.map(Math.floor);
  const left=total-slots.reduce((a,b)=>a+b,0);
  const order=slots.map((n,i)=>[i,exact[i]-n]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  for (let i=0;i<left;i++) slots[order[i][0]]++;
  return slots;
}

// A natural week reserves one rest day. The short final week is discounted,
// so even a partial timetable never relies on using all seven days.
export function artCalendarPlan(input,fail) {
  const {currentScore,targetScore,subjects,remainingDays=120,dailyMinutes=90,lossSubject='math',
    lossType='foundation',losses={}}=input;
  const scope=['cn','math','en',...subjects];
  if (!Number.isInteger(remainingDays)||remainingDays<60||remainingDays>150)
    return fail(400,'invalid_days','请填写 60 至 150 个剩余自然日。');
  if (!Number.isInteger(dailyMinutes)||dailyMinutes<30||dailyMinutes>300)
    return fail(400,'invalid_minutes','每天可用时间须为 30 至 300 分钟。');
  if (!scope.includes(lossSubject)||!Object.hasOwn(actions,lossType)||typeof lossType!=='string'||
      !losses||typeof losses!=='object'||Array.isArray(losses)||
      Object.entries(losses).some(([key,v])=>!scope.includes(key)||!Number.isInteger(v)||v<0||v>(scope.indexOf(key)<3?150:100)))
    return fail(400,'invalid_losses','请核对所选学科、失分类型及分值。');
  const given=Object.keys(losses);
  const known=Object.values(losses).reduce((a,b)=>a+b,0);
  const open=scope.filter(k=>!given.includes(k));
  const possible=open.reduce((n,k)=>n+(scope.indexOf(k)<3?150:100),0);
  if (known>750-currentScore || possible+known<750-currentScore)
    return fail(400,'inconsistent_losses','各科失分与当前总分不符，请按同一份试卷填写，缺少的数据可留空。');
  const normalized=scope.map((key,i)=>({key,loss:losses[key]??null,
    ratio:given.includes(key)?losses[key]/(i<3?150:100):key===lossSubject?1:0.18}));
  normalized.sort((a,b)=>b.ratio-a.ratio || Number(b.key===lossSubject)-Number(a.key===lossSubject));
  const focus=normalized[0].key;
  const band=remainingDays<90?0:remainingDays<120?1:2;
  const trainingDays=Math.floor(remainingDays*6/7);
  const base=currentScore<360||lossType==='foundation';
  const tiers=levelNames.map((name,index)=>{
    const minutes=Math.max(25,Math.round(dailyMinutes*[0.65,0.85,1][index]));
    const distribution=[[64,24,12],[48,32,20],[38,36,26]][band].slice();
    const adjust=(base?6:0)+(1-index)*8;
    distribution[0]+=adjust;
    distribution[1]-=Math.ceil(adjust/2);
    distribution[2]-=Math.floor(adjust/2);
    const phases=split(trainingDays,distribution);
    const order=normalized.map((item,i)=>item.ratio*(i===0?2:1)+(index+1)*.15);
    const extra=split(6,order);
    const week=normalized.map(({key,loss},i)=>({key,loss,periods:extra[i]+1}));
    const queue=week.map(({key,periods})=>({key,count:periods}));
    const days=[];
    for (let d=0;d<6;d++) {
      queue.sort((a,b)=>b.count-a.count);
      const a=queue[0];
      a.count--;
      const b=queue.find(item=>item!==a&&item.count>0) || a;
      b.count--;
      days.push([a.key,b.key]);
    }
    return {name,minutes,phases,week,days,action:actions[lossType][index],pass:thresholds[index]};
  });
  const gap=targetScore-currentScore;
  const recommended=base?0:currentScore>=490&&lossType==='time'&&dailyMinutes>=90?2:1;
  const labels=['高频基础与限时小练','中档变式与分段限时','专题串联与阶段模考'];
  const rounds=tiers[recommended].phases.map((days,i)=>({days,goal:['补前置与高频基础',labels[band],'独立复测与错因复查'][i]}));
  return {subjects,currentScore,targetScore,gap,remainingDays,trainingDays,restDays:remainingDays-trainingDays,
    dailyMinutes,focus,lossType,foundation:base,band:['60–89','90–119','120–150'][band],
    emphasis:labels[band],recommended,tiers,rounds,reassessOn:14};
}
