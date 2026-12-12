// Older deployments guard guest_trial_sessions.account_id until expiry.
// Explicit early claims are additional, one-to-one, and retain the original clock.
export const ownershipSchema = `CREATE TABLE IF NOT EXISTS guest_trial_claims (
  trial_id TEXT PRIMARY KEY NOT NULL REFERENCES guest_trial_sessions(trial_id) ON DELETE CASCADE,
  account_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  claimed_at INTEGER NOT NULL
)`;

export async function trialFor(db, column, key) {
  if (!key || !['account_id','trial_id','recovery_hash'].includes(column)) return null;
  try {
    const row=await db.prepare(`SELECT s.*,c.account_id AS linked_account,c.claimed_at AS claimed_at
      FROM guest_trial_sessions s LEFT JOIN guest_trial_claims c ON s.trial_id=c.trial_id
      WHERE ${column==='account_id' ? 'COALESCE(s.account_id,c.account_id)' : 's.'+column}=?`).bind(key).first();
    return row && row.linked_account ? {...row,account_id:row.linked_account,registered_at:row.claimed_at} : row;
  } catch (error) {
    if (!/no such table: (?:main\.)?guest_trial_claims/i.test(error.message)) throw error;
    return db.prepare(`SELECT * FROM guest_trial_sessions WHERE ${column}=?`).bind(key).first();
  }
}

export function linkTrialStatements(db,artTrial,accountId) {
  // A failed guard yields a NOT NULL violation in the same transaction as registration.
  const {trialId,now,selectedSubjects}=artTrial;
  return [
    db.prepare(`INSERT INTO guest_trial_claims(trial_id,account_id,claimed_at)
      VALUES ((SELECT trial_id FROM guest_trial_sessions WHERE trial_id=? AND account_id IS NULL AND
        NOT EXISTS (SELECT 1 FROM guest_trial_sessions WHERE account_id=?)),?,?)`)
      .bind(trialId,accountId,accountId,now),
    db.prepare(`UPDATE guest_trial_sessions SET selected_subjects=?,registered_at=?,revision=revision+1,
      progress_json=json_set(progress_json,'$.registeredDay',COALESCE(json_extract(progress_json,'$.lastDay'),1))
      WHERE trial_id=? AND account_id IS NULL`).bind(JSON.stringify(selectedSubjects),now,trialId)
  ];
}
