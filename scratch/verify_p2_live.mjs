import fs from 'node:fs';
import assert from 'node:assert/strict';

function readAdminCode() {
  const txt = fs.readFileSync('.dev.vars', 'utf8');
  const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
  return m ? m[1].trim() : '';
}

const headers = { 'X-Paper-Access-Code': readAdminCode(), 'Content-Type': 'application/json' };

const res = await fetch('https://mrxu.uk/api/v1/exams/assemble-manual', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    stage: 'senior',
    subjectKey: 'math',
    examTitle: 'Live TypeCounts Smoke Test',
    counts: { basic: 2, medium: 2, hard: 2 },
    typeCounts: { choice: 3, blank: 1, free: 2 }
  })
});
const data = await res.json();
assert.equal(res.status, 200);
assert.equal(data.exam.questions.length, 6);
const sectionsSummary = data.exam.sections.map(s => `${s.title}:${s.questionNos.length}`);
console.log('✅ Live /api/v1/exams/assemble-manual passed:', sectionsSummary);
