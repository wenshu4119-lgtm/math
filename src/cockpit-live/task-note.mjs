import {check} from '../cockpit-phase2/base.mjs';
import {MATH_MAP_VERSION} from './math-slot-map.mjs';

// Only the server constructs this header. Keep the legacy single-line other
// marker readable. Missing, stale or damaged headers never confer score rights.
const header=mode=>'math:'+mode+':'+MATH_MAP_VERSION;
const reserved=s=>/math:(?:other|same|unverified):/i.test(s.normalize('NFKC').replace(/[\s\p{Cf}]/gu,''));
function human(value){
  check(typeof value==='string'&&!value.includes('\0')&&!reserved(value),422,'INVALID_TASK_NOTE');
  return value.trim();
}
function parse(t){
  const raw=typeof t?.note==='string'?t.note:'';
  const bound=t?.subject==='math'&&!!(t.slot_id??t.slotId);
  const empty={mode:bound?'unverified':'same',note:'',reason:''};
  if(!reserved(raw)){
    return {...empty,...(t?.state==='cancelled'?{reason:raw}:{note:raw})};
  }
  const [tag,body,...extra]=raw.split('\n');
  if(!bound)return empty;
  const other=tag.startsWith('math:other:');
  const fallback=other?{...empty,mode:'other'}:empty;
  if(!body||extra.length||(!other&&tag!==header('same')&&tag!==header('unverified')))return fallback;
  let fields;
  try{fields=JSON.parse(body);}catch{return fallback;}
  if(typeof fields?.note!=='string'||typeof fields.reason!=='string'||reserved(fields.note)||reserved(fields.reason)||
    JSON.stringify({note:fields.note,reason:fields.reason})!==body)return fallback;
  return {mode:other?'other':tag===header('same')?'same':'unverified',note:fields.note,reason:fields.reason};
}
export const taskMode=t=>parse(t).mode;

// The task list, report snapshots and students need only the public mode.
// Only authorized staff reading a task detail receive the human strings.
export function publicTaskNote(t,staff=false){
  const {mode,note,reason}=parse(t);
  return {matchMode:mode,...(staff&&note?{note}:{}),...(staff&&reason?{withdrawReason:reason}:{})};
}

export function composeTaskNote(prev,{subject,slot,requested,note,reason}){
  const old=parse(prev);
  const bound=subject==='math'&&!!slot;
  if(old.mode==='other'){
    check(bound&&(requested===undefined||requested==='other'),409,'MATH_MODE_LOCKED');
  }
  const mode=requested===undefined?(old.mode==='other'?'other':'same'):requested;
  check(mode==='same'||mode==='other',422,'INVALID_CATALOG_MODE');
  const fields={
    note:note===undefined?old.note:human(note),
    reason:reason===undefined?old.reason:human(reason)
  };
  // Preserve the original plain-text convention on unbound/non-math tasks.
  if(!bound)return {mode,value:(fields.reason||fields.note)||null};
  const stored=old.mode==='unverified'&&mode==='same'?'unverified':mode;
  return {mode,value:header(stored)+'\n'+JSON.stringify(fields)};
}
