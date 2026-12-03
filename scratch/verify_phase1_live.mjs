import fs from 'node:fs';

function readAdminCode() {
  const txt = fs.readFileSync('.dev.vars', 'utf8');
  const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
  return m ? m[1].trim() : '';
}

const adminCode = readAdminCode();
const headers = adminCode ? { 'X-Paper-Access-Code': adminCode } : {};

async function check(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: res.status, json, len: text.length, preview: text.slice(0, 120) };
}

const home = await check('https://mrxu.uk/');
const overview = await check('https://mrxu.uk/api/v1/admin/overview', { headers });
const enSubj = await check('https://mrxu.uk/api/v1/admin/subject-questions?stage=senior&subjectKey=en&limit=10', { headers });
const geoSubj = await check('https://mrxu.uk/api/v1/admin/subject-questions?stage=senior&subjectKey=geo&limit=5', { headers });
const assemble = await check('https://mrxu.uk/api/v1/exams/assemble-manual', {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    stage: 'senior',
    subjectKey: 'math',
    examTitle: 'Phase1 Live Check',
    counts: { basic: 2, medium: 2, hard: 1 }
  })
});

console.log('HOME:', home.status, 'len=', home.len);
console.log('OVERVIEW:', overview.status, JSON.stringify({
  questionBankCount: overview.json?.questionBankCount,
  knowledgeDocCount: overview.json?.knowledgeDocCount,
  manualNodeCount: overview.json?.manualNodeCount,
  subjectBreakdownCount: (overview.json?.subjectBreakdown || []).reduce((s, x) => s + Number(x.cnt || 0), 0),
  d1UsedMB: overview.json?.d1Storage?.usedMB ?? overview.json?.d1UsedMB
}));
console.log('EN_SUBJ:', enSubj.status, 'total=', enSubj.json?.total, 'items=', enSubj.json?.items?.length, 'statuses=', [...new Set((enSubj.json?.items || []).map(x => x.teacherReviewStatus || x.review_status))]);
console.log('GEO_SUBJ:', geoSubj.status, 'total=', geoSubj.json?.total, 'items=', geoSubj.json?.items?.length);
console.log('ASSEMBLE:', assemble.status, 'questions=', assemble.json?.exam?.questions?.length, 'firstReview=', assemble.json?.exam?.questions?.[0]?.manualNodeTitle?.slice(0, 20));
