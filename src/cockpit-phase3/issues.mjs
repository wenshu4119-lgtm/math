import {fingerprint as digest} from '../cockpit-phase1/d1.mjs';
import {check,text,uuid} from '../cockpit-phase2/base.mjs';
import {lessons,checkFilterScope} from './lessons.mjs';
import {stats} from '../cockpit-phase2/stats.mjs';
import {currentSql,reviewChecks} from './reports.mjs';

async function collect(c) {
  c.allow('admin','teacher');
  const issues=[];
  const remind=new Map((await c.all(`SELECT issue_key,max(sent_at) last FROM cockpit_reminder
    WHERE channel='mock' AND state='simulated' GROUP BY issue_key`)).map(r=>[r.issue_key,r.last]));
  const firstToday=Date.parse(c.config.today+'T00:00:00+08:00')/1000;
  async function add(row,kind,axis,recipientId,track,entity,version,since,round=1) {
    const audience=recipientId===row.teacherId?'teacher':'student';
    const issueKey=await digest([kind,entity,recipientId,round]);
    const lastSentAt=remind.get(issueKey)??null;
    issues.push({issueKey,sourceVersion:String(version),sid:row.sid,subject:row.subject,
      owner:row.teacherId,audience,recipientId,track,axis,kind,entity,since,
      overdueMinutes:Math.max(0,Math.floor((c.now-since)/60)),lastSentAt,
      sent:lastSentAt!==null && lastSentAt>=firstToday,
      target:audience==='teacher'?'/teachers/'+recipientId:'/students/'+row.sid});
  }

  const reports=new Map((await c.all(currentSql)).map(r=>[r.lesson_key,r]));
  for (const l of await lessons(c)) {
    if (!l.ownerValid || l.mappingRequired || c.now<l.endAt || (c.role==='teacher' && l.teacherId!==c.id)) continue;
    const r=reports.get(l.lessonKey);
    const deadline=l.endAt+12*3600;
    if (!r) {
      if (c.now>deadline) await add(l,'missing_report','quantity',l.teacherId,'lesson',l.lessonKey,l.bookingVersion,deadline);
      continue;
    }
    if (r.teacher_id!==l.teacherId || r.student_id!==l.sid || r.subject!==l.subject ||
        JSON.parse(r.booking_json).bookingVersion!==l.bookingVersion || r.status==='approved') continue;
    const reportIssue=(kind,axis='quality')=>add(l,kind,axis,l.teacherId,'lesson',r.report_id,
      r.version,r.reviewed_at??r.submitted_at,r.rev);
    if (r.status==='returned') {await reportIssue('returned','quantity');continue;}
    if (r.recommended_id && r.recommended_id!==r.actual_id) await reportIssue('off_target');
    const checks=await reviewChecks(c,r);
    if (!checks.hasVariants) await reportIssue('missing_variants');
    if (!checks.bound) await reportIssue('unbound_target');
    if (!checks.outsideLessons) await reportIssue('followup_invalid','quantity');
    if (await c.one('SELECT 1 FROM cockpit_report_wrong WHERE report_id=? AND rev=? AND cleared=0',r.report_id,r.rev))
      await reportIssue('uncleared','quantity');
  }

  const tasks=await c.all(`SELECT d.*,d.student_id sid,d.owner_id teacherId,u.id studentAccount,t.version,t.created_at
    FROM cockpit_v_daily d JOIN cockpit_task t USING(task_id)
    JOIN users u ON u.student_id=d.student_id AND u.status='active' AND u.role='student'
    WHERE d.day<=? AND u.id IS NOT NULL AND (?='admin' OR d.owner_id=?)
    AND d.owner_id=(SELECT CASE WHEN count(*)=1 THEN min(a.teacher_id) END FROM cp_assignment a
      WHERE a.student_id=d.student_id AND a.subject=d.subject)`,c.config.today,c.role,c.id);
  for (const t of tasks) {
    const taskIssue=(kind,recipient,since)=>add(t,kind,'quantity',recipient,t.track,t.task_id,
      t.version+':'+(t.last_round??0),since,t.last_round??0);
    if (t.first_at==null) {
      if (t.track==='system' && t.day===c.config.today) await taskIssue('daily_open',t.studentAccount,t.created_at);
      if (t.track==='teacher' && c.now>t.due_at) await taskIssue('homework_late',t.studentAccount,t.due_at);
      continue;
    }
    if (t.track==='teacher' && !t.latest_grade) {
      const deadline=t.latest_at+86400;
      if (c.now>deadline) await taskIssue(t.last_round>1?'recheck_backlog':'grade_backlog',t.teacherId,deadline);
      continue;
    }
    if (!t.cases_linked || t.cases_closed===t.cases_linked) continue;
    for (const row of await c.all(`SELECT x.* FROM cockpit_correction x JOIN cockpit_v_correction v
      ON x.case_id=v.case_id WHERE x.task_id=? AND v.closed=0`,t.task_id)) {
      const variants=await c.all('SELECT * FROM cockpit_variant WHERE case_id=?',row.case_id);
      for (const v of variants) {
        if (v.source==='teacher' && v.submitted_at!=null && !v.light && c.now>v.submitted_at+86400)
          await add(t,'variant_grade_backlog','quantity',t.teacherId,t.track,v.result_ref,v.result_ref,v.submitted_at+86400);
      }
      const version=[t.version,t.last_round,row.expected_qty,variants.map(v=>[v.result_ref,v.light])];
      if (row.corrected_at==null || variants.some(v=>v.submitted_at==null || ['red','yellow'].includes(v.light))) {
        await add(t,'red_unresolved','quality',t.studentAccount,t.track,row.case_id,await digest(version),row.red_at);
      }
      if (row.corrected_at!=null && variants.length<2)
        await add(t,'variants_needed','quality',t.teacherId,t.track,row.case_id,await digest(version),row.corrected_at);
    }
  }
  return issues.sort((a,b)=>a.since-b.since || a.issueKey.localeCompare(b.issueKey));
}

const filters=['sid','subject','audience','axis','kind','track','sent','date'];
async function filtered(c,rows,filter) {
  check(filter && typeof filter==='object' && !Array.isArray(filter) &&
    Object.keys(filter).every(k=>filters.includes(k)),400,'INVALID_FILTER');
  await checkFilterScope(c,filter);
  return rows.filter(i=>Object.entries(filter).every(([k,value])=>{
    if (value==='all') return true;
    if (k==='date') return new Date((i.since+28800)*1000).toISOString().slice(0,10)===value;
    return String(i[k])===String(value);
  }));
}
const snapshot=rows=>digest(rows.map(x=>[x.issueKey,x.sourceVersion]));
export async function listIssues(c,filter) {
  const items=await filtered(c,await collect(c),filter);
  const sent=items.filter(x=>x.sent).length;
  return {items,count:items.length,sent,unsent:items.length-sent,snapshot:await snapshot(items)};
}

export async function overview(c,base,date=c.config.today) {
  c.allow('admin');
  const current=await collect(c);
  const missing=new Set(current.filter(x=>x.kind==='missing_report').map(x=>x.entity));
  const scheduled=(await lessons(c)).filter(l=>l.day===date);
  const reports=await c.all(currentSql+' WHERE r.lesson_date=?',date);
  const totals=await stats(c,{date});
  return {...base,missingReports:scheduled.filter(l=>missing.has(l.lessonKey)).length,
    mappingRequired:scheduled.filter(l=>l.mappingRequired).length,
    pendingVerification:reports.filter(r=>r.status==='pending').length,
    offTarget:reports.filter(r=>r.status!=='returned' && r.recommended_id && r.actual_id!==r.recommended_id).length,
    daily:totals.daily,homework:totals.homework,overdue:totals.late,pendingGrades:totals.pending,
    unresolvedIssues:current.length,unsentIssues:current.filter(x=>!x.sent).length};
}

export async function remind(c,b) {
  c.allow('admin','teacher');
  check(b.channel===undefined||b.channel==='mock',422,'MOCK_ONLY');
  const all=await collect(c),index=new Map(all.map(x=>[x.issueKey,x]));
  let requested;
  if (b.issues || b.issueKey) {
    requested=b.issues??[b];
    check(Array.isArray(requested) && requested.length>0 && requested.length<=500 &&
      requested.every(x=>text(x?.issueKey) && text(x?.sourceVersion)),400,'INVALID_ISSUES');
  } else {
    check(text(b.snapshot),428,'SNAPSHOT_REQUIRED');
    requested=await filtered(c,all,b.filter??{});
    check(await snapshot(requested)===b.snapshot,409,'STALE_SNAPSHOT');
    if (c.role==='teacher') requested=requested.filter(x=>x.audience==='student');
  }
  const batchId=uuid(),results=[],scopes=[],pending=[],sent=new Set();
  for (const item of requested) {
    const i=index.get(item.issueKey);
    if (c.role==='teacher') check(i?.audience==='student' && i.owner===c.id,403,'SCOPE_DENIED');
    if (!i || i.sourceVersion!==item.sourceVersion) {
      results.push({issueKey:item.issueKey,state:i?'stale':'resolved'});continue;
    }
    scopes.push({sid:i.sid,subject:i.subject});
    const already=i.sent||sent.has(i.issueKey);
    sent.add(i.issueKey);
    if(!already)pending.push(i);
    results.push({issueKey:i.issueKey,state:already?'already_reminded':'simulated'});
  }
  const simulated=pending.length;
  if(simulated){
    c.queue(`INSERT INTO cockpit_reminder(delivery_key,batch_id,issue_key,source_version,
      kind,student_id,subject,actor_id,recipient_id,audience,axis,track,channel,day,requested_at,state,sent_at)
      SELECT lower(hex(randomblob(16))),?,value->>'$.issueKey',value->>'$.sourceVersion',
        value->>'$.kind',value->>'$.sid',value->>'$.subject',?,value->>'$.recipientId',
        value->>'$.audience',value->>'$.axis',value->>'$.track','mock',?,?,'simulated',?
      FROM json_each(?)`,batchId,c.id,c.config.today,c.now,c.now,JSON.stringify(pending));
    c.assertSQL('changes()=?',simulated);
  }
  return {batchId,results,scopes,simulated,skipped:results.length-simulated};
}
