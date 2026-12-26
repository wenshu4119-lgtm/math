import {taskMode} from './task-note.mjs';
import {ApiError} from '../cockpit-phase1/config.mjs';
import {check} from '../cockpit-phase2/base.mjs';
import {mathRule,MATH_MAP_VERSION,MATH_SLOTS,cardVolume} from './math-slot-map.mjs';

const json=JSON.stringify;
function resolve(slot,mode){
  const r=mathRule(slot);
  check(r,422,'INVALID_SLOT');
  check(mode==='same'||mode==='other',422,'INVALID_CATALOG_MODE');
  return r;
}

// All query fragments are fixed. Only bound parameters carry curriculum data.
// The same predicates drive inventory, selection and server-side validation.
function pool(r,source,mode){
  if(source==='recite')return {
    from:'art_100d_items a',id:'a.item_id',sort:'a.sequence',label:"'卡 '||a.sequence||' · '||a.chapter",
    where:`a.subject_key='math' AND (a.sequence,a.volume) IN
      (SELECT CAST(key AS INTEGER),value FROM json_each(?))`,
    args:[json(Object.fromEntries(r.cards.map(n=>[n,cardVolume(n)])))]
  };
  if(source==='foundation')return {
    from:'art_120d_questions a',id:'a.question_id',sort:'a.sequence',label:"'题 '||a.sequence||' · '||a.module",
    where:"a.subject_key='math' AND a.module IN (SELECT value FROM json_each(?))",args:[json(r.modules)]
  };
  const terms=r.terms?.length;
  return {from:'question_bank a',id:'a.q_id',sort:'a.q_id',label:"a.question_type||' · '||substr(a.stem_text,1,640)",
    where:`a.stage='senior' AND a.subject_key='math' AND a.review_status IN ('approved','verified')
      AND length(trim(a.stem_text))>0 AND a.manual_node_id IN (SELECT value FROM json_each(?))
      AND a.question_type IN ('选择','多选','填空','解答')
      ${terms?'AND EXISTS(SELECT 1 FROM json_each(?) j WHERE instr(a.stem_text,j.value)>0)':''}
      ${r.proof?"AND (instr(a.stem_text,'证明') OR instr(a.stem_text,'求证') OR instr(a.stem_text,'证：') OR instr(a.stem_text,'证:'))":''}
      ${r.exclude?'AND a.q_id NOT IN (SELECT value FROM json_each(?))':''}
      ${mode?'AND a.question_type'+(mode==='other'?'<>':'=')+'?':''}`,
    args:[json(r.nodes),...(terms?[json(r.terms)]:[]),...(r.exclude?[json(r.exclude)]:[]),...(mode?[r.type]:[])]};
}
export async function mathStock(c,slot){
  const r=resolve(slot,'same');
  const summary={version:MATH_MAP_VERSION,blocked:!!r.blocked};
  if(r.blocked)return {...summary,cards:0,foundation:0,bank:0,same:0,other:0};
  const [a,b,q]=['recite','foundation','assignment'].map(s=>pool(r,s));
  const data=await c.one(`SELECT
    (SELECT count(*) FROM ${a.from} WHERE ${a.where}) cards,
    (SELECT count(*) FROM ${b.from} WHERE ${b.where}) foundation,
    count(*) bank, count(*) FILTER(WHERE a.question_type=?) same
    FROM ${q.from} WHERE ${q.where}`,...a.args,...b.args,r.type,...q.args);
  return {...summary,...data,other:data.bank-data.same};
}

const prefixes={recite:'card:',foundation:'base:',review:'mistake:',assignment:'bank:'};
export async function mathChoices(c,{sid,slotId,source,matchMode='same',q='',node,exclude,caseId,offset=0},keys=null,scoring=false){
  const r=resolve(slotId,matchMode);
  if(r.blocked)return [];
  check(Object.hasOwn(prefixes,source),422,'INVALID_SOURCE');
  check(source==='assignment'||matchMode==='same',422,'INVALID_CATALOG_MODE');
  let p;
  if(source==='review'){
    const filters=['recite','foundation','assignment'].map(s=>pool(r,s,'same'));
    // A completed review is no longer due. Check its original ownership,
    // resource and topic without applying today's assignment queue filter.
    const due=scoring?'':"AND m.streak<2 AND m.pending_answer IS NULL AND max(m.last_on,coalesce(m.checked_on,''))<?";
    p={from:'art_mistakes m',id:'CAST(m.id AS TEXT)',sort:'m.last_on,m.id',label:'m.source',
      where:`m.student_id=? AND m.subject='math' ${due} AND (${filters.map((f,i)=>
          "(m.kind='"+['100d','120d','qbank'][i]+"' AND m.item IN (SELECT "+f.id+" FROM "+f.from+" WHERE "+f.where+"))").join(' OR ')})`,
      args:[sid,...(scoring?[]:[c.config.today]),...filters.flatMap(f=>f.args)]};
  }else p=pool(r,source,matchMode);
  if(node){
    p.where+=" AND a.manual_node_id=? AND 'bank:'||a.q_id<>? AND NOT EXISTS(SELECT 1 FROM cockpit_variant v WHERE v.case_id=? AND v.question_key='bank:'||a.q_id)";
    p.args.push(node,exclude,caseId);
  }
  if(q&&source==='assignment'){p.where+=' AND instr(a.stem_text,?)>0';p.args.push(q.slice(0,60));}
  const prefix=prefixes[source];
  if(keys){
    p.where+=' AND '+p.id+' IN (SELECT value FROM json_each(?))';
    p.args.push(json(keys.map(k=>k.slice(prefix.length))));
  }
  if(!keys){
    check(Number.isSafeInteger(+offset)&&+offset>=0&&+offset<=100000,422,'INVALID_OFFSET');
    p.args.push(+offset);
  }
  const rows=await c.all(`SELECT ${p.id} id${keys?'':','+p.label+' label'} FROM ${p.from}
    WHERE ${p.where}${keys?'':' ORDER BY '+p.sort+' LIMIT 80 OFFSET ?'}`,...p.args);
  return rows.map((row,i)=>({key:prefix+row.id,...(keys?{}:{label:(+offset+i+1)+' · '+row.label})}));
}

export async function validateMath(c,sid,slotId,source,keys,matchMode='same',custom=false){
  const rule=resolve(slotId,matchMode);
  check(!rule.blocked,422,'MATH_UNREVIEWED');
  check(!custom,422,'MATH_UNMAPPED_MATERIAL');
  if(source==='material'||source==='followup')source='assignment';
  const approved=await mathChoices(c,{sid,slotId,source,matchMode},keys);
  const allowed=new Set(approved.map(r=>r.key));
  const bad=keys.find(k=>!allowed.has(k));
  if(!bad)return;
  let label='';
  if(bad.startsWith('bank:')){
    const row=await c.one(`SELECT manual_node_id node,question_type kind FROM question_bank
      WHERE q_id=? AND subject_key='math' AND stage='senior' AND review_status IN ('approved','verified')`,bad.slice(5));
    if(row){
      const match=Object.values(MATH_SLOTS).find(k=>k.nodes.includes(row.node));
      if(match)label='「'+match.topic+' · '+row.kind+'」';
    }
  }
  const err=new ApiError(422,'MATH_SLOT_MISMATCH');
  err.details={message:'当前选择的题目'+(label?'属于'+label:'或卡片')+'，与绑定落点「'+slotId+' '+rule.topic+'」的'+
    (matchMode==='other'?'同模块其他题型':'专项范围')+'不一致，请重新选择。'};
  throw err;
}

// Reuse the exact current publication predicates. Bad metadata is not a
// grading failure. Database errors still propagate to the transaction.
export async function matchesScoringItems(c,t,keys,source=t.source,matchMode='same'){
  if(source==='material'||source==='followup')source='assignment';
  if(!Object.hasOwn(prefixes,source)||!Array.isArray(keys)||!keys.length||
    new Set(keys).size!==keys.length||!keys.every(k=>typeof k==='string'&&k.startsWith(prefixes[source])))return false;
  const rows=await mathChoices(c,{sid:t.student_id,slotId:t.slot_id,source,matchMode},keys,true);
  const accepted=new Set(rows.map(row=>row.key));
  return keys.every(k=>accepted.has(k));
}

// An old unmarked task can still be corrected. Infer only the candidate
// filter from its original items, never a persisted or score-bearing mode.
export async function variantMode(c,t){
  const mode=taskMode(t);
  if(mode!=='unverified')return mode;
  const keys=JSON.parse(t.item_keys);
  if(!mathRule(t.slot_id)||!keys.length||keys.length!==t.qty)return null;
  if(await matchesScoringItems(c,t,keys))return 'same';
  if(t.track==='teacher'&&await matchesScoringItems(c,t,keys,t.source,'other'))return 'other';
  return null;
}
