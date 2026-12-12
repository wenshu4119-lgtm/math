// Issuance provenance only. Neither plaintext codes nor their digests enter this table.
export const issuanceSchema=`CREATE TABLE IF NOT EXISTS activation_issue_batches (
  code_id TEXT PRIMARY KEY NOT NULL, batch_id TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
)`;

export function issueNote(note=''){
  note=String(note||'').trim();
  if([...note].length>80||/[\u0000-\u001f]|(?:KDXD|MXU|MX)-[a-z0-9]{4}/i.test(note))
    throw Object.assign(Error('批次备注限 80 字，请勿填写激活码。'),{status:400,code:'invalid_batch_note'});
  return note;
}

export async function issueBatch(db,codeIds,note){
  const batchId='B'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
  const label=issueNote(note);
  await db.prepare(issuanceSchema).run();
  const statement=db.prepare(`INSERT INTO activation_issue_batches(code_id,batch_id,note)
    SELECT value,?,? FROM json_each(?)`).bind(batchId,label,JSON.stringify(codeIds));
  return {batchId,statement};
}
