import fs from 'node:fs';
import assert from 'node:assert/strict';

const code = fs.readFileSync('.dev.vars', 'utf8').match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/)[1].trim();
const headers = { 'X-Paper-Access-Code': code };

const [ov, bt, enList] = await Promise.all([
  fetch('https://mrxu.uk/api/v1/admin/overview', { headers }).then(r => r.json()),
  fetch('https://mrxu.uk/api/v1/bootstrap', { headers }).then(r => r.json()),
  fetch('https://mrxu.uk/api/v1/admin/subject-questions?stage=senior&subjectKey=en&limit=100', { headers }).then(r => r.json())
]);

const bootstrapSum = Object.values(bt.nodeQuestionCounts || {}).reduce((s, v) => s + Number(v.totalCount || 0), 0);
assert.equal(ov.questionBankCount, 3125, `Expected 3125 active questions, got ${ov.questionBankCount}`);
assert.equal(bootstrapSum, 3125, `Expected bootstrap sum 3125, got ${bootstrapSum}`);

// Confirm none of the returned senior/en questions contain multi-blank single-ask or 句意同上
const pollutedLeft = (enList.items || []).filter(it => /句意同上|解析同上|请写出第\s*\d+\s*空/.test(`${it.stem} ${it.analysis}`));
assert.equal(pollutedLeft.length, 0, `Found leftover polluted items: ${pollutedLeft.map(x => x.qId).join(',')}`);

console.log('✅ LIVE_STEP12_VERIFIED:', JSON.stringify({
  questionBankCount: ov.questionBankCount,
  bootstrapNodeSum: bootstrapSum,
  distinctNodes: Object.keys(bt.nodeQuestionCounts || {}).length,
  seniorEnTotal: enList.total,
  pollutedLeftInSeniorEnSample: pollutedLeft.length
}));
