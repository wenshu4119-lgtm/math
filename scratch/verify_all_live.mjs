import fs from 'node:fs';
import assert from 'node:assert/strict';

function readAdminCode() {
  const txt = fs.readFileSync('.dev.vars', 'utf8');
  const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
  return m ? m[1].trim() : '';
}

const headers = { 'X-Paper-Access-Code': readAdminCode(), 'Content-Type': 'application/json' };

// 1. Static HTML contains all new Phase 2 UI elements
const homeRes = await fetch('https://mrxu.uk/');
assert.equal(homeRes.status, 200);
const html = await homeRes.text();
for (const id of ['examChoiceCountInput', 'examBlankCountInput', 'examFreeCountInput', 'nodeBankDrawerBackdrop', 'kbShowcaseCard', 'shareRewardPopupBackdrop', 'redeemMilkTeaBtn']) {
  assert.ok(html.includes(id), `Missing UI element in index.html: ${id}`);
}

// 2. Bootstrap catalog has 31 Zhongkao & 31 Gaokao provinces
const bootRes = await fetch('https://mrxu.uk/api/v1/bootstrap', { headers });
assert.equal(bootRes.status, 200);
const boot = await bootRes.json();
const zkProvCount = Object.keys(boot.regions?.zhongkao || {}).length;
const gkProvCount = Object.keys(boot.regions?.gaokaoProvinces || {}).length;
assert.equal(zkProvCount, 31, `Expected 31 zk provinces, got ${zkProvCount}`);
assert.equal(gkProvCount, 31, `Expected 31 gk provinces, got ${gkProvCount}`);

// 3. Admin overview clean baseline
const ovRes = await fetch('https://mrxu.uk/api/v1/admin/overview', { headers });
assert.equal(ovRes.status, 200);
const ov = await ovRes.json();

// 4. Manual node -> question bank endpoint
const nbRes = await fetch('https://mrxu.uk/api/v1/manual/node-questions?nodeId=senior_math_c67_i9&limit=20', { headers });
assert.equal(nbRes.status, 200);
const nb = await nbRes.json();
assert.equal(nb.node?.nodeId, 'senior_math_c67_i9');

// 5. Knowledge showcase reverse lookup
const kbRes = await fetch('https://mrxu.uk/api/v1/knowledge/showcase?keyword=' + encodeURIComponent('全等三角形') + '&autoApply=1', { headers });
assert.equal(kbRes.status, 200);
const kb = await kbRes.json();
assert.equal(kb.reverseMatch?.stage, 'junior');
assert.equal(kb.reverseMatch?.subjectKey, 'math');

// 6. Smart exam assembly with explicit typeCounts
const exRes = await fetch('https://mrxu.uk/api/v1/exams/assemble-manual', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    stage: 'senior',
    subjectKey: 'math',
    examTitle: 'Live Full Check',
    counts: { basic: 2, medium: 2, hard: 1 },
    typeCounts: { choice: 2, blank: 1, free: 2 }
  })
});
assert.equal(exRes.status, 200);
const ex = await exRes.json();
assert.equal(ex.exam.questions.length, 5);

// 7. If nodeBank has real questions, verify assemble-manual exactSelectedOnly with real question ID
let exactNodeCheck = 'skipped_no_real_questions_on_sample_node';
if (nb.items && nb.items.length > 0) {
  const sampleQid = nb.items[0].qId;
  const ex2Res = await fetch('https://mrxu.uk/api/v1/exams/assemble-manual', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      stage: nb.node.stage,
      subjectKey: nb.node.subjectKey,
      selectedNodeIds: [nb.node.nodeId],
      selectedQuestionIds: [sampleQid],
      exactSelectedOnly: true
    })
  });
  assert.equal(ex2Res.status, 200);
  const ex2 = await ex2Res.json();
  assert.equal(ex2.exam.questions.length, 1);
  assert.equal(ex2.exam.questions[0].qId, sampleQid);
  exactNodeCheck = `verified(${sampleQid})`;
}

console.log('✅ LIVE_VERIFY_ALL_PASSED:', JSON.stringify({
  questionBankCount: ov.questionBankCount,
  knowledgeDocCount: ov.knowledgeDocCount,
  zkProvinces: zkProvCount,
  gkProvinces: gkProvCount,
  nodeBankSampleCount: nb.total,
  exactNodeAssemble: exactNodeCheck,
  reverseLookupMatch: `${kb.reverseMatch?.gradeLabel}/${kb.reverseMatch?.subjectLabel}`,
  examSections: ex.exam.sections.map(s => `${s.title}:${s.questionNos.length}`)
}));
