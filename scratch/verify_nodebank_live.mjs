import fs from 'node:fs';
import assert from 'node:assert/strict';

function readAdminCode() {
  const txt = fs.readFileSync('.dev.vars', 'utf8');
  const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
  return m ? m[1].trim() : '';
}

const headers = { 'X-Paper-Access-Code': readAdminCode(), 'Content-Type': 'application/json' };

// 1. Static assets contain new drawer filters + count pill classes
const [htmlRes, cssRes] = await Promise.all([
  fetch('https://mrxu.uk/'),
  fetch('https://mrxu.uk/style.css')
]);
assert.equal(htmlRes.status, 200);
assert.equal(cssRes.status, 200);
const html = await htmlRes.text();
const css = await cssRes.text();
for (const token of ['nodeBankDiffFilter', 'nodeBankTypeFilter', 'nodeBankToggleAllAnswersBtn', 'nodeBankSmartAssembleBtn', 'nodeBankPaginationBar', 'slide-right-panel']) {
  assert.ok(html.includes(token), `Missing token in HTML: ${token}`);
}
assert.ok(css.includes('.node-qcount-badge.has-items'), 'Missing .node-qcount-badge.has-items in style.css');
assert.ok(css.includes('.slide-right-panel'), 'Missing .slide-right-panel in style.css');

// 2. Bootstrap contains nodeQuestionCounts aggregating all valid D1 questions
const bootRes = await fetch('https://mrxu.uk/api/v1/bootstrap', { headers });
assert.equal(bootRes.status, 200);
const boot = await bootRes.json();
const countsMap = boot.nodeQuestionCounts || {};
const nodeKeys = Object.keys(countsMap);
const sumTotal = Object.values(countsMap).reduce((s, v) => s + Number(v.totalCount || 0), 0);
assert.ok(nodeKeys.length > 1000, `Expected >1000 populated nodes, got ${nodeKeys.length}`);
assert.equal(sumTotal, 3213, `Expected 3213 total active questions across nodeQuestionCounts, got ${sumTotal}`);

// 3. Dedicated node-counts endpoint works with stage/subject filter
const ncRes = await fetch('https://mrxu.uk/api/v1/manual/node-counts?stage=junior&subjectKey=math', { headers });
assert.equal(ncRes.status, 200);
const nc = await ncRes.json();
const jrMathTotal = Object.values(nc.nodeQuestionCounts || {}).reduce((s, v) => s + Number(v.totalCount || 0), 0);
assert.equal(jrMathTotal, 770, `Expected 770 junior math questions, got ${jrMathTotal}`);

// 4. Node questions pagination + difficulty/qtype filters on populated node senior_en_c26_i1 (50 items)
const p1Res = await fetch('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_en_c26_i1&difficulty=all&qtype=all&page=1&pageSize=20', { headers });
assert.equal(p1Res.status, 200);
const p1 = await p1Res.json();
assert.equal(p1.overallTotal, 50);
assert.equal(p1.items.length, 20);
assert.equal(p1.totalPages, 3);
assert.equal(p1.hasMore, true);

const p3Res = await fetch('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_en_c26_i1&page=3&pageSize=20', { headers });
const p3 = await p3Res.json();
assert.equal(p3.items.length, 10);
assert.equal(p3.hasMore, false);

// Verify type filter on senior_en_c26_i1
const diffCountSum = Object.values(p1.countsByDiff || {}).reduce((a, b) => a + b, 0);
const typeCountSum = Object.values(p1.countsByType || {}).reduce((a, b) => a + b, 0);
assert.equal(diffCountSum, 50);
assert.equal(typeCountSum, 50);

const freeFilterRes = await fetch('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_math_c67_i9&qtype=' + encodeURIComponent('选择'), { headers });
assert.equal(freeFilterRes.status, 200);
const ff = await freeFilterRes.json();

console.log('✅ LIVE_NODEBANK_UI_BACKEND_VERIFIED:', JSON.stringify({
  populatedNodes: nodeKeys.length,
  sumActiveQuestions: sumTotal,
  juniorMathTotal: jrMathTotal,
  sampleNodeEnTotal: p1.overallTotal,
  p1Items: p1.items.length,
  p3Items: p3.items.length,
  countsByDiff: p1.countsByDiff,
  countsByType: p1.countsByType,
  choiceFilterSampleTotal: ff.total
}));
