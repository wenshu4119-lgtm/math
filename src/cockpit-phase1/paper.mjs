import {scoreSources,sourceKey,nextMidnight,itemMeasurement,itemAlert,round} from '../cockpit-live/score-sources.mjs';
import {requireThat} from './config.mjs';
import {mathLayout} from '../cockpit-live/map.mjs';

export const MATH_PAPER = 'math-v1';
const sum = (rows,key) => rows.reduce((n,x)=>n+x[key],0);

function score(slot,events) {
  // The latest effective observation wins, even if older data arrived later.
  const latest = events.find(e=>e.action==='evidence');
  const blank = {light:'gray',expected:null,standard:null,gain:null,adjusted:false};
  if (!latest?.evidence_key?.trim() || latest.light==='gray') return blank;
  const {light,standard} = latest;
  const full = slot.points;
  const valid = light==='green' ? standard===full : light==='red' ? standard===0 :
    slot.section==='multi' ? [2,3].includes(standard) :
    standard===(slot.section==='written' ? Math.floor(full/2) : 2);
  if (!valid || standard>full || latest.expected!==standard) return blank;
  const edit=events.find(e=>e.action!=='evidence' && e.basis_version===latest.basis_version &&
    e.evidence_key===latest.evidence_key && e.light===light && e.standard===standard &&
    e.occurred_at>=latest.occurred_at && e.seq>latest.seq);
  const adjusted=edit?.action==='adjust' && Number.isInteger(edit.expected) && edit.expected>=0 && edit.expected<=full;
  const expected=adjusted ? edit.expected : standard;
  return {light,standard,expected,gain:full-expected,adjusted};
}

function summary(slots) {
  const known=slots.filter(s=>s.expected!==null);
  const expected=known.length ? round(sum(known,'expected')) : null;
  const measured=sum(known,'points');
  const spread=known.filter(s=>s.light==='yellow' && !s.adjusted).length;
  const split=color=>known.length ? sum(known.filter(s=>s.light===color),'expected') : null;
  return {full:sum(slots,'points'),measured,expected,stable:split('green'),contest:split('yellow'),
    redAdjustment:split('red'),gain:known.length ? measured-expected : null,
    range:known.length ? [Math.max(0,expected-spread),Math.min(measured,expected+spread)] : null,
    lights:Object.fromEntries(['gray','red','yellow','green'].map(c=>[c,slots.filter(s=>s.light===c).length]))};
}

export async function mathPaper(db,studentId,date,paper=MATH_PAPER,sources=null) {
  const end=nextMidnight(date);
  const state=(sources??await scoreSources(db,studentId,end)).get(sourceKey(studentId,'math'));
  const {results}=await db.prepare(`SELECT s.slot_id,s.question_no,s.part,s.section,s.topic,s.skill,s.tier,s.points,
    e.seq,e.action,e.light,e.basis_version,e.evidence_key,e.occurred_at,e.standard,e.expected
    FROM cockpit_slot s LEFT JOIN cockpit_score_event e ON e.slot_id=s.slot_id
      AND e.student_id=? AND e.occurred_at<? AND e.recorded_at<?
    WHERE s.subject='math' AND s.paper=?
    ORDER BY s.question_no,s.part,e.occurred_at DESC,e.seq DESC`).bind(studentId,end,end,paper).all();
  if (!results.length && paper===MATH_PAPER) return {...summarizePaper(mathLayout,paper,state),unpublished:true};
  requireThat(results.length,404,'PAPER_NOT_FOUND');
  return summarizePaper(results,paper,state);
}

function applyScore(s,state){
  const edit=state?.manual.get(s.slotId),manual=edit?.manual??null,actual=itemMeasurement(state,s);
  const locked=edit?.locked??false;
  // Official totals can be reliable even when the sub-question mapping is not.
  // Do not add a guessed share for an unmapped part to an observed paper score.
  const useLock=locked&&(!state?.exam||actual!==null);
  const source=useLock?'locked':state?.exam?(actual===null?null:state.exam.purpose):
    manual!==null?'manual':s.expected!==null?'practice':null;
  const expected=useLock?manual:state?.exam?actual:manual??s.expected;
  return {...s,manual,actual,locked,reason:edit?.reason??'',expected,source,
    gain:expected===null?null:round(s.points-expected),alert:itemAlert(manual,actual,s.points)};
}

export function summarizePaper(results,paper,state) {
  const groups=new Map();
  for (const r of results) {
    if (!groups.has(r.slot_id)) groups.set(r.slot_id,[]);
    groups.get(r.slot_id).push(r);
  }
  const slots=Array.from(groups.values(),events=>{
    const s=events[0];
    return applyScore({slotId:s.slot_id,number:s.question_no,part:s.part,section:s.section,topic:s.topic,
      skill:s.skill,tier:s.tier,points:s.points,...score(s,events)},state);
  });
  const breakdown=key=>Object.fromEntries([...new Set(slots.map(s=>s[key]))]
    .map(v=>[v,summary(slots.filter(s=>s[key]===v))]));
  const targets=slots.filter(s=>s.gain>0)
    .sort((a,b)=>a.tier-b.tier || b.gain-a.gain || Number(b.light==='yellow')-Number(a.light==='yellow') || a.number-b.number || a.part-b.part)
    .slice(0,2).map(s=>({...s,cards:Math.min(4,Math.ceil(s.gain/2)),questions:Math.min(8,s.gain+1)}));
  const entered=slots.filter(s=>s.manual!==null),locked=slots.filter(s=>s.locked);
  const manual=entered.length?sum(entered,'manual'):null;
  const totals=summary(slots),exam=state?.exam;
  if(exam){
    const delta=locked.reduce((n,s)=>n+(s.actual===null?0:s.manual-s.actual),0);
    totals.expected=round(150*exam.points/exam.full+delta);
    totals.gain=round(totals.full-totals.expected);
    totals.range=null;
  }
  const source=locked.some(s=>!exam||s.actual!==null)?'locked':exam?.purpose??
    (entered.length?slots.some(s=>s.source==='practice')?'mixed':'manual':totals.expected!==null?'practice':null);
  return {paper,subject:'math',...totals,version:state?.version??0,manual,manualCount:entered.length,
    manualComplete:entered.length===slots.length,source,exam:exam??null,mapped:slots.filter(s=>s.actual!==null).length,
    sections:breakdown('section'),tiers:breakdown('tier'),
    questions:breakdown('number'),targets,slots};
}
