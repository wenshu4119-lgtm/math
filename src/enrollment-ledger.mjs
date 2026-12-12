// Enrollment activity is a separate journal. Grants, quotes and payments
// are different events; a zero-value manual grant is never a cash receipt.
const events=['contact','quote','paid','renewal','gift'];
const fail=(status,message)=>{throw Object.assign(new Error(message),{status,code:'enrollment_journal_invalid'});};
export const journalSchema=`CREATE TABLE IF NOT EXISTS enrollment_journal(
 id TEXT PRIMARY KEY,person_key TEXT NOT NULL,student_id TEXT,action TEXT NOT NULL
 CHECK(action IN ('contact','quote','paid','renewal','gift')),amount_cents INTEGER NOT NULL DEFAULT 0 CHECK(amount_cents>=0),
 receipt_ref TEXT UNIQUE,gift_hours INTEGER NOT NULL DEFAULT 0,operator_id TEXT NOT NULL,
 note TEXT NOT NULL,recorded_at TEXT NOT NULL)`;
const tables=async db=>new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r=>r.name));
const signed=actor=>{if(!actor?.sessionAccount||actor.role!=='admin'||!actor.accountId)fail(403,'请使用教务账号。');};
async function person(db,key) {
  const colon=String(key).indexOf(':');
  const kind=key.slice(0,colon),id=key.slice(colon+1);
  if (colon<1||!/^[\w:-]{1,180}$/.test(id))fail(422,'请选择已登记的线索或学员。');
  const lookup={
    student:"SELECT student_id FROM users WHERE student_id=? AND role='student' AND status='active'",
    quick:"SELECT NULL AS student_id FROM enrollment_quick_assessments WHERE assessment_id=? AND booked_at IS NOT NULL",
    art:"SELECT NULL AS student_id FROM referral_leads WHERE id=?"
  };
  if(!Object.hasOwn(lookup,kind))fail(422,'无法确认记录来源。');
  const record=await db.prepare(lookup[kind]).bind(id).first();
  if(!record)fail(404,'该学员或线索不可用，请刷新。');
  return record.student_id;
}
export async function recordEnrollment(db,actor,body,now=Date.now()) {
  signed(actor);
  const {action,id}=body;
  const key=String(body.key||'');
  if(!events.includes(action)||!/^[\w-]{12,96}$/.test(id||''))fail(422,'请选择要记录的进展。');
  const amount=body.amountCents??0;
  const gift=body.giftHours??0;
  const money=action==='paid'||action==='renewal';
  const ref=String(body.receiptRef||'').trim();
  if(!Number.isSafeInteger(amount)||amount<0||amount>1e9||((money||action==='quote')?amount<=0:amount!==0)||
    !Number.isInteger(gift)||(action==='gift'?gift<1||gift>1000:gift!==0)||
    (money?!/^[\w.-]{3,80}$/.test(ref)||body.confirmed!==true:!!ref))fail(422,'金额、赠送课时或收款凭据不符合当前事项。');
  const studentId=await person(db,key);
  if((money||action==='gift')&&!studentId)fail(422,'请先将线索建档，再按学员登记收款或赠课。');
  if(money&&await db.prepare("SELECT 1 FROM membership_opening_requests WHERE status='approved' AND provider_event_id=?").bind(ref).first())
    fail(409,'该笔线上付款已有回执，请勿再次登记。');
  const note=String(body.note||'').trim().slice(0,140);
  await db.prepare(journalSchema).run();
  await db.prepare(`INSERT OR IGNORE INTO enrollment_journal
    (id,person_key,student_id,action,amount_cents,receipt_ref,gift_hours,operator_id,note,recorded_at)
    VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id,key,studentId||null,action,amount,ref||null,gift,actor.accountId,note,new Date(now).toISOString()).run();
  const saved=await db.prepare(`SELECT id,recorded_at AS recordedAt FROM enrollment_journal WHERE id=? AND person_key=?
    AND action=? AND operator_id=? AND amount_cents=? AND gift_hours=? AND coalesce(receipt_ref,'')=? AND note=?`)
    .bind(id,key,action,actor.accountId,amount,gift,ref,note).first();
  if(!saved)fail(409,'本次记录或收款凭据已有回执，请核对后再操作。');
  return {ok:true,...saved};
}

export async function enrollmentPeople(db,actor,{query='',key=''}={}) {
  signed(actor);
  const available=await tables(db);
  const scopes=[`SELECT 'student:'||u.student_id AS key,u.display_name AS name,substr(u.student_id,-6) AS suffix,
    '正式档案' AS type,u.created_at AS at FROM users u WHERE role='student' AND u.status='active'`];
  if (available.has('referral_leads'))scopes.push(`SELECT 'art:'||id,student_name,substr(parent_phone,-4),'艺考线索',created_at FROM referral_leads`);
  if (available.has('enrollment_quick_assessments'))scopes.push(`SELECT 'quick:'||assessment_id,contact_name,substr(contact_phone,-4),'摸底预约',booked_at
    FROM enrollment_quick_assessments WHERE booked_at IS NOT NULL`);
  const people=(await db.prepare(`SELECT * FROM (${scopes.join(' UNION ALL ')})
    WHERE instr(lower(name||' '||suffix),lower(?))>0 ORDER BY at DESC,key LIMIT 60`).bind(String(query).trim().slice(0,60)).all()).results;
  const history=key&&available.has('enrollment_journal')?(await db.prepare(`SELECT j.action,j.amount_cents amountCents,
    j.gift_hours giftHours,j.note,j.recorded_at at,u.display_name operator,substr(j.receipt_ref,-4) receiptSuffix
    FROM enrollment_journal j LEFT JOIN users u ON u.id=j.operator_id WHERE j.person_key=? ORDER BY j.recorded_at DESC LIMIT 50`).bind(key).all()).results:[];
  return {ok:true,people,history};
}

export async function periodOperations(db,since,until,available) {
  const sources=available||await tables(db);
  const parts=[];
  if(sources.has('exam_photo_diagnoses'))parts.push(`SELECT 'diagnostic' action,diag_id person,created_at stamp,0 cents,0 hours
    FROM exam_photo_diagnoses WHERE json_array_length(image_keys_json)>0 AND json_array_length(recognized_items_json)>0`);
  if(sources.has('enrollment_quick_assessments'))parts.push(`SELECT 'diagnostic' action,assessment_id person,submitted_at stamp,0 cents,0 hours
    FROM enrollment_quick_assessments WHERE json_valid(report_json) AND json_extract(report_json,'$.questionCount')=5
    AND EXISTS (SELECT 1 FROM json_each(report_json,'$.evidence') WHERE length(trim(value->>'$.given'))>0)`);
  if(sources.has('enrollment_journal'))parts.push(`SELECT action,person_key person,recorded_at stamp,amount_cents cents,gift_hours hours FROM enrollment_journal`);
  if(sources.has('membership_opening_requests')) {
    parts.push(`SELECT 'paid' action, 'student:'||u.student_id person,r.completed_at stamp,r.amount_cents cents,0 hours
      FROM membership_opening_requests r JOIN users u ON u.id=r.account_id AND u.role='student'
      WHERE r.status='approved' AND r.channel='online' AND r.provider_event_id IS NOT NULL AND r.amount_cents>0
      ${sources.has('enrollment_journal')?'AND NOT EXISTS(SELECT 1 FROM enrollment_journal j WHERE j.receipt_ref=r.provider_event_id)':''}`);
    parts.push(`SELECT 'manual' action,account_id person,completed_at stamp,0 cents,0 hours
      FROM membership_opening_requests WHERE status='approved' AND channel='offline'`);
  }
  if(sources.has('user_subscriptions'))parts.push(`SELECT 'opened' action,account_id person,min(granted_at) stamp,0 cents,0 hours
    FROM user_subscriptions WHERE coalesce(plan_code,plan_id) NOT IN ('free','trial') GROUP BY account_id`);
  if(sources.has('user_lesson_plans'))parts.push(`SELECT 'firstLesson' action,user_id person,min(completed_at) stamp,0 cents,0 hours
    FROM user_lesson_plans WHERE status='done' AND completed_at IS NOT NULL GROUP BY user_id`);
  const result={};
  for (const action of [...events,'diagnostic','opened','firstLesson','manual'])result[action]={people:0,records:0,cents:0,hours:0};
  if(!parts.length)return result;
  const {results}=await db.prepare(`SELECT action,COUNT(DISTINCT person) people,COUNT(*) records,SUM(cents) cents,SUM(hours) hours FROM (
      ${parts.join(' UNION ALL ')}) WHERE julianday(stamp) BETWEEN julianday(?) AND julianday(?) GROUP BY action`).bind(since,until).all();
  for(const {action,...counts} of results)result[action]=counts;
  return result;
}
