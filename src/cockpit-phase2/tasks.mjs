import {composeTaskNote} from '../cockpit-live/task-note.mjs';
import {check,text,timeAt,tomorrow,uuid} from './base.mjs';
import {arrange,dayScope,saveSegments} from './schedule.mjs';

function rules(input) {
  check(Array.isArray(input),422,'INVALID_RULES');
  return input.map(r=>{
    check(r && text(r.key)&&text(r.topic)&&typeof r.answer==='string' &&
      Array.isArray(r.points)&&r.points.every(text),422,'INVALID_RULES');
    return {key:r.key,topic:r.topic,answer:r.answer,points:r.points};
  });
}
export async function material(c,id,write=false) {
  const row=await c.one(`SELECT v.title,v.body,v.subject_key subject,v.teacher_id owner,d.student_id sid,
    d.sent_at,m.* FROM cockpit_material_meta m JOIN art_material_versions v ON v.id=m.material_id
    JOIN art_material_deliveries d ON d.material_id=m.material_id WHERE m.material_id=?`,id);
  check(row,404,'NOT_FOUND');
  if (c.role==='student') {
    check(!write && row.sid===c.studentId && row.sent_at && await c.one(`SELECT 1 FROM cockpit_task WHERE
      material_id=? AND student_id=? AND state='released'`,id,row.sid),403,'PRIVATE_DRAFT');
  } else {
    c.allow('teacher');
    // A transferred, published assignment can be read by the new owner. The
    // original author retains authorship; unpublished personal drafts never move.
    const handedOver=!write && await c.one(`SELECT 1 FROM cockpit_task WHERE material_id=?
      AND owner_id=? AND student_id=? AND subject=? AND state IN ('planned','released')`,id,c.id,row.sid,row.subject);
    check((row.owner===c.id||handedOver) && await c.scope(row.sid,row.subject)===c.id,403,'PRIVATE_DRAFT');
  }
  await c.enabled(row.sid,row.subject);
  if (write) check(!row.sent_at,409,'MATERIAL_LOCKED');
  return {materialId:id,sid:row.sid,subject:row.subject,kind:row.kind,title:row.title,body:row.body,
    link:row.link,version:row.version,state:row.sent_at?'delivered':'draft',
    ...(c.role==='teacher'?{rules:JSON.parse(row.rules_json)}:{})};
}

export async function writeMaterial(c,b,id) {
  c.allow('teacher');
  let saved;
  if (id) {
    const prior=await material(c,id,true);
    check(prior.version===b.version,409,'STALE_VERSION');
    saved={...prior,rules:rules(b.rules),version:prior.version+1};
    c.change('UPDATE cockpit_material_meta SET rules_json=?,version=version+1 WHERE material_id=? AND version=?',
      JSON.stringify(saved.rules),id,b.version);
  } else {
    const {sid,subject,title,body='',kind='text',link=null}=b;
    await c.scope(sid,subject);
    check(text(title)&&typeof body==='string'&&body.length<=12000 &&
      ((kind==='text'&&text(body)&&link===null)||(kind==='link'&&text(link)&&link.startsWith('https://')&&link.length<=2048)),
      422,'INVALID_MATERIAL');
    id=uuid();
    saved={materialId:id,sid,subject,kind,title,body,link,version:1,state:'draft',rules:rules(b.rules??[])};
    c.change(`INSERT INTO art_material_versions(id,teacher_id,subject_key,lesson_date,point_id,title,body,homework,
      request_id,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,'',?,?,?)`,
      id,c.id,subject,c.config.today,b.slotId??'',title,body,id,id,new Date(c.now*1000).toISOString());
    c.change("INSERT INTO art_material_deliveries(material_id,student_id) VALUES(?,?)",id,sid);
    c.change(`INSERT INTO cockpit_material_meta(material_id,kind,link,scan,created_at,rules_json)
      VALUES(?,?,?,'na',?,?)`,id,kind,link,c.now,JSON.stringify(rules(b.rules??[])));
  }
  return saved;
}

function ensureDay(c,sid,day,subject) {
  c.queue(`INSERT OR IGNORE INTO cockpit_day(student_id,day,subject,owner_id,config_version,day_type,audit)
    VALUES(?,?,?,?,?,'study','pending')`,sid,day,subject,c.id,c.config.configVersion);
}
export async function unlocked(c,t) {
  check(t.state!=='cancelled' && !await c.one('SELECT 1 FROM cockpit_submission WHERE task_id=?',t.task_id),
    409,'TASK_LOCKED');
  const start=(await c.one('SELECT min(start_min) m FROM cockpit_segment WHERE task_id=?',t.task_id)).m;
  check(start==null||timeAt(t.day,start)>c.now,409,'TASK_LOCKED');
}

async function defer(c,id,day,subject,sid) {
  const t=await c.task(id,true);
  check(day===c.config.today && t.day===day && t.subject===subject && t.student_id===sid &&
    t.track==='system' && ['planned','released'].includes(t.state),409,'REPLACE_UNAVAILABLE');
  await unlocked(c,t);
  const next=tomorrow(day);
  ensureDay(c,sid,next,subject);
  const plan=await arrange(c,{...t,day:next},{mode:'replace'});
  c.queue('DELETE FROM cockpit_segment WHERE task_id=?',id);
  c.change('UPDATE cockpit_task SET day=?,due_at=?,version=version+1,updated_at=? WHERE task_id=? AND version=?',next,plan.dueAt,c.now,id,t.version);
  c.placements.set(id,{sid,day:next,parts:plan.parts});
  saveSegments(c,id,plan);
  if (t.state==='released') releaseDay(c,sid,next,subject);
  return {taskId:id,day:next,dueAt:plan.dueAt};
}
function releaseDay(c,sid,day,subject) {
  c.queue(`UPDATE cockpit_day SET audit='adjusted',owner_id=?,decided_by=?,decided_at=?,version=version+1
    WHERE student_id=? AND day=? AND subject=? AND NOT EXISTS(SELECT 1 FROM cockpit_task WHERE student_id=? AND day=? AND subject=? AND state='planned')`,c.id,c.id,c.now,sid,day,subject,sid,day,subject);
}

// Recheck every assignment inside the same transaction as its release.
export async function releaseBatch(c,b) {
  c.allow('teacher');
  check(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=100,422,'INVALID_BATCH');
  const out=[];
  for(const {sid,date,subject,version} of b.items){
    await c.scope(sid,subject);
    const day=await c.one(`SELECT * FROM cockpit_day WHERE student_id=? AND day=? AND subject=?`,sid,date,subject);
    check(day && day.owner_id===c.id && day.audit==='pending' && version===day.version,409,'STALE_VERSION');
    const planned=await c.all(`SELECT task_id,version FROM cockpit_task WHERE student_id=? AND day=? AND subject=?
      AND state='planned'`,sid,date,subject);
    check(planned.length,409,'NO_PLANNED_TASKS');
    const released=[];
    for (const r of planned) released.push(await writeTask(c,{version:r.version},r.task_id,true));
    c.change(`UPDATE cockpit_day SET audit='released' WHERE student_id=? AND day=? AND subject=?`,sid,date,subject);
    out.push({sid,date,subject,released});
  }
  return out;
}

export async function writeTask(c,b,id,publish=false,lessonKey=null) {
  c.allow('teacher');
  const prev=id?await c.task(id,true):null;
  if (prev) {
    check(prev.version===b.version,409,'STALE_VERSION');
    if (!(lessonKey && b.reissue===true && prev.state==='cancelled')) await unlocked(c,prev);
    check(!publish || ['planned','draft'].includes(prev.state),409,'TASK_LOCKED');
    for (const [key,column] of [['sid','student_id'],['subject','subject'],['source','source'],['materialId','material_id']])
      check(b[key]===undefined||b[key]===prev[column],409,'TASK_LOCKED');
  }
  const sid=prev?.student_id??b.sid,subject=prev?.subject??b.subject;
  await c.scope(sid,subject);
  const mid=prev?.material_id??b.materialId??null;
  let source=prev?.source??b.source,materialInfo;
  if (mid) {
    materialInfo=await material(c,mid);
    check(materialInfo.sid===sid && materialInfo.subject===subject,403,'SCOPE_DENIED');
    if (!prev) {
      check(materialInfo.state==='draft' && ['recite','practice'].includes(b.conversion),422,'INVALID_CONVERSION');
      source=b.conversion==='recite'?'recite':'material';
    }
  }
  if (source==='followup' || String(b.originKey??'').startsWith('followup:')) {
    check(lessonKey && b.originKey==='followup:'+lessonKey && !mid,403,'REPORT_REQUIRED');
  }
  check(['assignment','material','recite','review','foundation','followup'].includes(source) &&
    (source!=='material'||mid),422,'INVALID_SOURCE');
  const track=['assignment','material','followup'].includes(source)?'teacher':'system';
  check(b.track===undefined||b.track===track,409,'TRACK_MISMATCH');
  const card=source==='review'?'review':source==='recite'?'recite':'practice';
  check(b.mode===undefined||['add','replace'].includes(b.mode),422,'INVALID_MODE');
  const draft=!publish && (b.draft??(prev?.state==='draft'));
  const state=draft?'draft':publish?'released':b.planned?'planned':'released';
  check(!prev || prev.state==='draft'||(state!=='draft'&&(prev.state!=='released'||state==='released')),409,'TASK_LOCKED');
  const day=b.day??prev?.day??c.config.today,title=b.title??prev?.title??materialInfo?.title;
  const minutes=b.minutes??prev?.minutes;
  const cards=mid&&source==='recite'?materialInfo.rules:null;
  const keys=cards?cards.map(r=>r.key):b.itemKeys??JSON.parse(prev?.item_keys??'[]');
  const qty=b.qty??prev?.qty??keys?.length;
  check(text(title)&&Number.isInteger(qty)&&qty>0&&qty<=500&&Number.isInteger(minutes)&&minutes>0,422,'INVALID_TASK');
  check(Array.isArray(keys)&&keys.every(text)&&new Set(keys).size===keys.length,422,'INVALID_ITEMS');
  const slot=b.slotId===undefined?prev?.slot_id??null:b.slotId;
  if(slot!==null)check(text(slot)&&await c.one('SELECT 1 FROM cockpit_slot WHERE slot_id=? AND subject=?',slot,subject),422,'INVALID_SLOT');
  const {mode,value:note}=composeTaskNote(prev,{subject,slot,requested:b.matchMode,note:b.note});
  const targeted=c.live&&subject==='math'&&slot!==null;
  check(mode==='same'||(mode==='other'&&targeted&&track==='teacher'),422,'INVALID_CATALOG_MODE');
  if(targeted)await c.live.validateMath(c,sid,slot,source,keys,mode,!!cards);
  let catalogRows;
  if (!draft) {
    if (cards) check(cards.length===qty&&cards.every(r=>text(r.answer)&&r.points.length>0 &&
      r.points.every(p=>/[\p{L}\p{N}]/u.test(p)) && /[\p{L}\p{N}]/u.test(r.answer)),422,'CARD_RULE_REQUIRED');
    check(keys.length===qty,422,'ITEM_COUNT_MISMATCH');
    if (!cards && c.live) catalogRows=await c.live.validate(c,sid,subject,keys,source);
    else if (!cards) for (const k of keys) {
      const item=c.question(k,subject);
      if (track==='system') check(text(item.answer),422,'CARD_RULE_REQUIRED');
    }
    await dayScope(c,sid,day);
  }
  ensureDay(c,sid,day,subject);
  const taskId=id??uuid();
  const moves=[];
  if (b.replaceTaskIds?.length) {
    check(!draft && b.mode!=='add' && Array.isArray(b.replaceTaskIds) && !b.replaceTaskIds.includes(taskId),409,'REPLACE_UNAVAILABLE');
    for (const old of b.replaceTaskIds) moves.push(await defer(c,old,day,subject,sid));
  } else check(b.mode!=='replace',409,'REPLACE_UNAVAILABLE');
  const t={task_id:taskId,student_id:sid,day,minutes,track};
  const request={...b};
  if (prev?.state==='planned' && publish && !b.segments && b.start===undefined && !b.windowKey) {
    request.segments=await c.all('SELECT start_min start,end_min-start_min minutes,due_min dueMinute FROM cockpit_segment WHERE task_id=?',taskId);
  }
  const plan=draft?null:await arrange(c,t,request);
  if (prev) {
    c.queue('DELETE FROM cockpit_segment WHERE task_id=?',taskId);
    c.queue('DELETE FROM cockpit_evidence WHERE task_id=?',taskId);
    c.change(`UPDATE cockpit_task SET title=?,day=?,qty=?,minutes=?,item_keys=?,slot_id=?,note=?,due_at=?,state=?,
      version=version+1,updated_at=? WHERE task_id=? AND version=?`,title,day,qty,minutes,JSON.stringify(keys),slot,note,
      plan?.dueAt??null,state,c.now,taskId,prev.version);
  } else {
    c.change(`INSERT INTO cockpit_task(task_id,student_id,subject,day,owner_id,created_by,origin_key,title,
      track,source,card,qty,minutes,item_keys,due_at,slot_id,material_id,state,created_at,updated_at,is_variant,note)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,taskId,sid,subject,day,c.id,c.author??c.id,b.originKey??taskId,
      title,track,source,card,qty,minutes,JSON.stringify(keys),plan?.dueAt??null,slot,mid,state,c.now,c.now,Number(b.isVariant===true),note);
  }
  if (plan) {
    c.placements.set(taskId,{sid,day,parts:plan.parts});
    saveSegments(c,taskId,plan);
    if (track==='system') {
      const provider=mid?'card':({recite:'100d',foundation:'120d',review:'mistake'})[source];
      check(!await c.one(`SELECT 1 FROM cockpit_evidence e JOIN cockpit_task t USING(task_id)
        WHERE t.student_id=? AND t.subject=? AND e.provider=? AND t.task_id<>?
        AND e.item_key IN (SELECT value FROM json_each(?)) AND e.round_no=1
        AND t.state IN ('planned','released') AND e.outcome IS NULL`,sid,subject,provider,taskId,JSON.stringify(keys)),409,'DUPLICATE_ITEM');
      const versions=new Map(catalogRows?.map(r=>[r.key,r.version]));
      const items=keys.map(k=>({key:k,version:versions.get(k)??null}));
      c.queue(`INSERT INTO cockpit_evidence(task_id,provider,item_key,round_no,slot_id,source_version)
        SELECT ?,?,value->>'$.key',1,?,value->>'$.version' FROM json_each(?)`,taskId,provider,slot,JSON.stringify(items));
      c.assertSQL('changes()=?',keys.length);
    }
  }
  if (state==='planned') {
    c.change(`UPDATE cockpit_day SET audit='pending',owner_id=?,decided_by=NULL,decided_at=NULL,
      version=version+1 WHERE student_id=? AND day=? AND subject=?`,c.id,sid,day,subject);
  }
  if (state==='released') {
    releaseDay(c,sid,day,subject);
    if (mid) c.change('UPDATE art_material_deliveries SET sent_at=? WHERE material_id=? AND student_id=?',
      new Date(c.now*1000).toISOString(),mid,sid);
  }
  const dayRow=await c.one('SELECT version FROM cockpit_day WHERE student_id=? AND day=? AND subject=?',sid,day,subject);
  const dayVersion=(dayRow?.version??1)+(draft?0:1);
  return {taskId,version:(prev?.version??0)+1,state,track,day,dayVersion,qty,minutes,...plan,moves};
}

export async function withdraw(c,id,b) {
  c.allow('admin','teacher');
  const t=await c.task(id,true);
  check(t.version===b.version && text(b.reason),409,'STALE_VERSION');
  await unlocked(c,t);
  const {value:note}=composeTaskNote(t,{subject:t.subject,slot:t.slot_id,reason:b.reason});
  c.change("UPDATE cockpit_task SET state='cancelled',note=?,version=version+1,updated_at=? WHERE task_id=? AND version=?",note,c.now,id,t.version);
  c.queue('DELETE FROM cockpit_segment WHERE task_id=?',id);
  if (t.material_id) c.change("UPDATE art_material_deliveries SET sent_at='' WHERE material_id=? AND student_id=?",t.material_id,t.student_id);
  return {taskId:id,state:'cancelled',version:t.version+1};
}
