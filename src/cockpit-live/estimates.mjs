import {check,text} from '../cockpit-phase2/base.mjs';
import {previous,commitOnce,command,fingerprint} from '../cockpit-phase1/d1.mjs';
import {loadMockPaper,publicPaper} from '../art-mock-data.mjs';
import {subjectFull} from './score-sources.mjs';

export async function saveEstimates(c,req){
  c.allow('admin');
  check(req.headers.get('origin')===new URL(req.url).origin&&req.headers.get('sec-fetch-site')!=='cross-site',403,'ORIGIN_DENIED');
  check(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'JSON_REQUIRED');
  const raw=await req.text();
  check(raw.length<=24000,413,'BODY_TOO_LARGE');
  const body=JSON.parse(raw);
  const {sid,subject,version,changes}=body??{};
  check(text(sid)&&text(subject)&&Number.isSafeInteger(version)&&version>=0&&Array.isArray(changes)
    &&changes.length>0&&changes.length<=27,422,'INVALID_ESTIMATE');
  await c.enabled(sid,subject);
  const key=req.headers.get('idempotency-key');
  check(text(key)&&key.length<=128&&!key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
  const signature=await fingerprint(['estimate',body]),prior=await previous(c,c.id,key,signature);
  if(prior)return prior.data;
  const math=subject==='math',paper=math?'math-v1':'total';
  const slots=math?await c.all("SELECT slot_id id,section,points FROM cockpit_slot WHERE subject='math' AND paper='math-v1'"):
    [{id:'@total',points:subjectFull(subject),section:'total'}];
  if(math)check(slots.length===27,409,'SLOTS_REQUIRED');
  const rows=await c.all(`SELECT * FROM (SELECT e.*,row_number() OVER (PARTITION BY slot_id ORDER BY version DESC) rn
    FROM cockpit_score_estimate e WHERE student_id=? AND subject=?) WHERE rn=1`,sid,subject);
  check(version===Math.max(0,...rows.map(x=>x.version)),409,'STALE_VERSION');
  c.assertSQL('(SELECT coalesce(max(version),0) FROM cockpit_score_estimate WHERE student_id=? AND subject=?)=?',sid,subject,version);
  const seen=new Set(),edits=[];
  for(const v of changes){
    const slot=slots.find(s=>s.id===v?.slotId),points=v?.manual;
    check(slot&&!seen.has(slot.id)&&typeof v.locked==='boolean',422,'INVALID_ESTIMATE');
    seen.add(slot.id);
    const old=rows.find(r=>r.slot_id===slot.id);
    if(points===null)check(!v.locked&&body.confirmClear===true,409,'CLEAR_CONFIRM_REQUIRED');
    else {
      check(Number.isInteger(points)&&points>=0&&points<=slot.points,422,'INVALID_ESTIMATE');
      if(['single','fill'].includes(slot.section))check([0,slot.points].includes(points),422,'INVALID_ESTIMATE');
      if(slot.section==='multi')check([0,2,3,4,6].includes(points),422,'INVALID_ESTIMATE');
    }
    const reason=typeof v.reason==='string'?v.reason.trim():'';
    check(reason.length<=300&&(!v.locked||reason.length>0),422,'LOCK_REASON_REQUIRED');
    const action=points===null?'clear':v.locked?'lock':old?.use_manual?'unlock':'set';
    edits.push({slot:slot.id,points,locked:Number(v.locked),action,reason});
  }
  // One statement for the entire sheet, including a clear. No intermediate state is readable.
  c.queue(`INSERT INTO cockpit_score_estimate(student_id,subject,paper,slot_id,manual_points,use_manual,
    action,reason,version,actor_id,recorded_at)
    SELECT ?,?,?,value->>'$.slot',value->>'$.points',value->>'$.locked',value->>'$.action',value->>'$.reason',
      ?,?,? FROM json_each(?)`,sid,subject,paper,version+1,c.id,c.now,JSON.stringify(edits));
  c.assertSQL('changes()=?',edits.length);
  const result={data:{version:version+1,saved:edits.length}};
  command(c,c.id,key,'score-estimate',signature,JSON.stringify([sid,subject]),version+1,result,c.now);
  return (await commitOnce(c,c.id,key,signature,result)).data;
}

export async function placement(c,db,p){
  c.allow('admin','student');
  const learner=c.role==='student',sid=learner?c.studentId:p.sid;
  check(text(sid)&&text(p.subject)&&(!learner||!p.sid),403,'SCOPE_DENIED');
  await c.enabled(sid,p.subject);
  const nonce=(await c.one('SELECT preview_nonce FROM cp_write_clock WHERE id=1')).preview_nonce;
  const proof=id=>fingerprint(['placement',nonce,sid,p.subject,id]);
  if(learner)check(text(p.paperId)&&p.ref===await proof(p.paperId),403,'SCOPE_DENIED');
  // No attempt is created here. The student's existing exam API remains the authority
  // for course entitlements, scene, schedule, clock, and attempt ownership.
  const papers=await c.all(`SELECT p.paper_id id,p.title,p.total_points AS "full",p.duration_minutes minutes
    FROM art_mock_papers p WHERE p.subject_key=? AND p.published=1 AND p.duration_minutes>0
      AND EXISTS(SELECT 1 FROM art_mock_paper_questions q WHERE q.paper_id=p.paper_id AND q.kind<>'group')
      AND NOT EXISTS(SELECT 1 FROM art_mock_assignments a JOIN art_mock_assignment_students s USING(assignment_id)
        WHERE a.paper_id=p.paper_id AND s.student_id=? AND a.scheduled_date>=?)
    ORDER BY p.year DESC,p.region,p.paper_id`,p.subject,sid,c.config.today);
  const paper=p.paperId?papers.find(r=>r.id===p.paperId):papers[0];
  if(p.paperId)check(paper,404,'PAPER_NOT_FOUND');
  if(learner)return paper;
  if(!paper)return {papers:[]};
  const link='/student?'+new URLSearchParams({view:'resources',cpSubject:p.subject,cpExam:paper.id,cpRef:await proof(paper.id)});
  const preview=p.preview==='1'?publicPaper(await loadMockPaper(db,paper.id),{content:true}):undefined;
  return {papers,paper,link,preview};
}
