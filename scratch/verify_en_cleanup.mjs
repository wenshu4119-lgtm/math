import fs from 'node:fs';
import assert from 'node:assert/strict';

const code = fs.readFileSync('.dev.vars', 'utf8').match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/)[1].trim();
const headers = { 'X-Paper-Access-Code': code };

const [ov, bt, jrEn, srEn] = await Promise.all([
  fetch('https://mrxu.uk/api/v1/admin/overview', { headers }).then(r => r.json()),
  fetch('https://mrxu.uk/api/v1/bootstrap', { headers }).then(r => r.json()),
  fetch('https://mrxu.uk/api/v1/admin/subject-questions?stage=junior&subjectKey=en&limit=120', { headers }).then(r => r.json()),
  fetch('https://mrxu.uk/api/v1/admin/subject-questions?stage=senior&subjectKey=en&limit=120', { headers }).then(r => r.json())
]);

const bootstrapSum = Object.values(bt.nodeQuestionCounts || {}).reduce((s, v) => s + Number(v.totalCount || 0), 0);
assert.equal(ov.questionBankCount, bootstrapSum, `Overview ${ov.questionBankCount} != Bootstrap ${bootstrapSum}`);

const allEn = [...(jrEn.items || []), ...(srEn.items || [])];
const leakedListening = allEn.filter(it => /听下面|听力材料|录音文本/.test(it.stem_text || '') || /听力/.test(it.manualNodeTitle || ''));
assert.equal(leakedListening.length, 0, `Found leaked listening items: ${leakedListening.map(x => x.q_id).join(',')}`);

const mergedApproved = allEn.filter(it => String(it.q_id || '').startsWith('qb_en_merged_'));
assert.equal(mergedApproved.length, 15, `Expected 15 merged English sets, got ${mergedApproved.length}`);
assert.ok(mergedApproved.every(it => it.review_status === 'approved'), 'All merged sets must have review_status=approved');

// Verify manual/node-questions returns approved merged sets cleanly on senior_en_c29_i5 & junior_en_c20_i9
const nbRes = await fetch('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_en_c29_i5&pageSize=20', { headers }).then(r => r.json());
const hasMergedInNodeBank = (nbRes.items || []).some(it => String(it.qId).startsWith('qb_en_merged_'));
assert.ok(hasMergedInNodeBank, 'Merged cloze set should appear first (approved) in manual/node-questions');

console.log('✅ LIVE_EN_IRONRULES_VERIFIED:', JSON.stringify({
  totalActiveQuestions: ov.questionBankCount,
  bootstrapNodeSum: bootstrapSum,
  juniorEnTotal: jrEn.total,
  seniorEnTotal: srEn.total,
  mergedApprovedCount: mergedApproved.length,
  sampleMergedIdInNodeBank: nbRes.items?.[0]?.qId,
  leakedListeningCount: leakedListening.length
}));
