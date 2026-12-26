// Read before building a mutation plan. Only commit() executes writes.
// The single revision serializes changes for this small opt-in cohort, including
// changes made through legacy booking/assignment paths (see cp_watch_*).
export async function planner(db) {
  const stmt=(sql,args=[])=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
  const one=(sql,...args)=>stmt(sql,args).first();
  const all=async(sql,...args)=>(await stmt(sql,args).all()).results;
  const {revision,preview_nonce}=await one("SELECT revision,preview_nonce FROM cp_write_clock WHERE id=1");
  async function ticket(payload,now,token=null) {
    const expiry=token?Number(String(token).split('.')[0]):now+300;
    if (!Number.isInteger(expiry)||expiry<now||expiry>now+300) return false;
    const signature=await fingerprint([preview_nonce,revision,expiry,payload]);
    const issued=expiry+'.'+signature;
    return token?issued===token:issued;
  }
  const writes=[];
  function queue(sql,...args) {writes.push(stmt(sql,args));}
  function assertSQL(expr,...args) {
    queue('INSERT INTO cp_write_clock(id,revision) SELECT 0,0 WHERE NOT coalesce(('+expr+'),0)',...args);
  }
  function change(sql,...args) {
    queue(sql,...args);
    assertSQL('changes()=1');
  }
  async function commit(){
    if (!writes.length) return;
    // Do not inspect meta.changes after commit for a required CAS. An assertion
    // failure raises ABORT in this very batch, including its command receipt.
    await db.batch([
      stmt('UPDATE cp_write_clock SET revision=revision+1 WHERE id=1 AND revision=?',[revision]),
      stmt('INSERT INTO cp_write_clock(id,revision) SELECT 0,0 WHERE changes()<>1'),
      ...writes
    ]);
  }
  return {ticket,one,all,queue,change,assertSQL,commit,revision};
}

export async function fingerprint(value) {
  const sort=x=>Array.isArray(x)?x.map(sort):x && typeof x==='object'?
    Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
  const bytes=new TextEncoder().encode(JSON.stringify(sort(value)));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

export const session=db=>db.withSession?.('first-primary')??db;

export function command(tx,actor,key,op,signature,entity,version,summary,now) {
  tx.change(`INSERT INTO cockpit_command(actor_id,request_key,operation,fingerprint,entity_key,
    result_version,summary_json,created_at) VALUES(?,?,?,?,?,?,?,?)`,
    actor,key,op,signature,entity,version,JSON.stringify(summary),now);
}

export async function previous(tx,actor,key,signature) {
  const row=await tx.one('SELECT fingerprint,summary_json FROM cockpit_command WHERE actor_id=? AND request_key=?',actor,key);
  if (!row) return null;
  if (row.fingerprint!==signature) throw new Error('IDEMPOTENCY_CONFLICT');
  return JSON.parse(row.summary_json);
}

export async function commitOnce(tx,actor,key,signature,data) {
  try {await tx.commit();return data;}
  catch (e) {
    const replay=await previous(tx,actor,key,signature);
    if (replay) return replay;
    throw e;
  }
}
