// Projection only. Inputs are the same authenticated student's rows and receipts
// already read by boardFor. Never serialize raw events, keys, notes or solutions.
import {lightState} from './roi-engine.mjs';

const valid=(item,max)=>item && item.full===max && Number.isFinite(item.earned)
  && item.earned>=0 && item.earned<=max;
const tiers=['green','yellow','red'];
const reasonNames=['盲区丢分','回生丢分','执行损耗','策略损耗'];

export function studentScore(rows,actions,weeks,day,week,policy,items){
  const reports=weeks.filter(w=>w.kind==='weekly'&&w.week<=week&&Array.isArray(w.items));
  const report=reports.at(-1), previous=reports.at(-2);
  const current=report?.week===week;
  const targetRows=rows.filter(r=>!r.blocked&&r.number!==19);
  const slots=targetRows.map(r=>{
    const slot=r.key, points=r.points;
    const mark=report?.items.find(x=>x.slotId===slot), old=previous?.items.find(x=>x.slotId===slot);
    const history=actions.filter(x=>x.focus===slot&&x.kind==='start'&&x.submitted&&x.day<=day);
    const last=history.at(-1);
    const checked=last?.ok!=null&&!r.state.pending;
    const at=last?Math.floor(Date.parse(last.answered)/1000):0;
    const status=r.state.pending?'pending':r.state.color==='green'&&r.state.passedAt?'passed':
      r.state.first&&checked?'observing':r.state.color==='red'?'practice':'unverified';
    const q=valid(mark,points)?mark:null;
    const from=q&&valid(old,points)?old.earned:null;
    const change=from==null?null:q.earned-from;
    // Separate a loss of actual paper marks from a fall in verified mastery.
    const loss=q&&q.earned<points&&(change<0||q.color==='green'||q.reason==='回生丢分');
    const recovered=status==='passed'&&r.state.passedAt>(report?.confirmed||0);
    const weekLoss=Boolean(loss&&!recovered);
    let failed=false;
    if(last?.ok===false){
      let i=history.length-1;
      while(i>0&&history[i-1].ok===false)i--;
      failed=lightState(history.slice(0,i),day,policy,r.cost,r.light).color==='green';
    }
    const retry=items.find(t=>!t.done&&!t.other&&t.slot===slot&&t.kind==='bank')
      ||items.find(t=>!t.done&&!t.other&&t.slot===slot&&t.kind==='card');
    return {
      slot, topic:r.topic, points, status, passedAt:status==='passed'?r.state.passedAt:null,
      attempt:checked&&Number.isFinite(at)?at:null,
      firstCorrect:!!(checked&&last.ok&&r.state.first===last.item&&r.state.since===last.day&&!r.state.second),
      rework:weekLoss?'weekly':failed?'retest':null,
      retryKey:retry?.key??null,
      weekly:q?{week:report.week,version:report.version,from,earned:q.earned,change,
        reason:reasonNames.includes(q.reason)?q.reason:null}:null
    };
  });
  // A weekly ledger balances to the paper maximum, never to a personal goal.
  // Do not manufacture a split by subtracting earned scores from the goal.
  let ledger=null;
  if(current&&report.items.length&&report.items.every(x=>valid(x,x.full)&&Number.isFinite(x.full)&&
    tiers.every(k=>Number.isFinite(x[k])&&x[k]>=0)&&x.green+x.yellow+x.red===x.full)){
    const sum=k=>report.items.reduce((n,x)=>n+x[k],0);
    ledger={full:sum('full'),stable:sum('green'),unsteady:sum('yellow'),remaining:sum('red')};
  }
  return {slots,ledger,source:current?'weekly':'practice'};
}
