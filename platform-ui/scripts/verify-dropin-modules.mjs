import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const uiRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

const teacherMod = await import(pathToFileURL(join(uiRoot, 'codex-dropin', 'teacher-coaching-workspace.js')).href);
const parentMod = await import(pathToFileURL(join(uiRoot, 'codex-dropin', 'parent-archive-workspace.js')).href);
const creditsMod = await import(pathToFileURL(join(uiRoot, 'codex-dropin', 'sources-credits-workspace.js')).href);

// 1. Validate pure helpers on teacher coaching module
assert.equal(teacherMod.validatePackDraft({ knowledgeIds: [], teacherNote: 'ok' }), '请选择 1 至 4 个已审核知识点。');
assert.equal(teacherMod.validatePackDraft({ knowledgeIds: ['a', 'b', 'c', 'd', 'e'], teacherNote: 'ok' }), '请选择 1 至 4 个已审核知识点。');
assert.equal(teacherMod.validatePackDraft({ knowledgeIds: ['a'], teacherNote: 'x'.repeat(501) }), '教师辅导批注不可超过 500 字。');
assert.equal(teacherMod.validatePackDraft({ knowledgeIds: ['a', 'b'], teacherNote: '面批重点：先看符号' }), null);

const sampleHw = {
  questions: [
    { id: 'q1', maxScore: 4 },
    { id: 'q2', maxScore: 6 }
  ]
};
assert.equal(
  teacherMod.validateHomeworkGradeDraft(sampleHw, { feedback: '', familySummary: '', marksByQuestion: {} }),
  '教师详细批改反馈（feedback）不可为空。'
);
assert.equal(
  teacherMod.validateHomeworkGradeDraft(sampleHw, {
    feedback: '步骤规范，注意验算。',
    familySummary: '完成良好。',
    marksByQuestion: { q1: { earnedScore: 0 }, q2: { earnedScore: 4.5 } }
  }),
  null
);
assert(teacherMod.TEACHER_UNAVAILABLE_GAPS.some((g) => g.key === 'classWeakDistribution'));
assert(teacherMod.TEACHER_UNAVAILABLE_GAPS.some((g) => g.key === 'offlineSlot'));

// 2. Validate parent sanitizer removes forbidden private fields recursively
const dirtyParentPayload = [
  {
    id: 'hw1',
    title: '周末巩固',
    familySummary: '已认真完成，鼓励继续',
    feedback: 'SECRET_TEACHER_PRIVATE_FEEDBACK',
    workText: 'SECRET_STUDENT_WORKTEXT',
    correctOption: 2,
    rationale: 'SECRET_RATIONALE',
    nested: { teacherNote: 'SECRET_NOTE', score: { earned: 8, max: 10, percent: 80 } }
  }
];
const cleaned = parentMod.sanitizeParentArchiveData(dirtyParentPayload);
const cleanedJson = JSON.stringify(cleaned);
assert(cleanedJson.includes('已认真完成，鼓励继续'));
assert(!cleanedJson.includes('SECRET_TEACHER_PRIVATE_FEEDBACK'));
assert(!cleanedJson.includes('SECRET_STUDENT_WORKTEXT'));
assert(!cleanedJson.includes('SECRET_RATIONALE'));
assert(!cleanedJson.includes('SECRET_NOTE'));

const noCmp = parentMod.describeParentComparability({ comparisons: [] });
assert.equal(noCmp.comparable, false);
assert(noCmp.message.includes('不展示虚构进步幅度'));

const hasCmp = parentMod.describeParentComparability({ comparisons: [{ packId: 'p1' }] });
assert.equal(hasCmp.comparable, true);

// 3. Validate Sources & Credits drop-in module & zero sensitive data exposure
assert(Array.isArray(creditsMod.SOURCES_AND_CREDITS_DATA.collaborators));
assert(creditsMod.SOURCES_AND_CREDITS_DATA.externalReferences.some((r) => r.id === 'thewyj' && r.pinnedCommit === '4fc025a044e5e39d742166df9510d488413f7043'));
assert(creditsMod.SOURCES_AND_CREDITS_DATA.externalReferences.some((r) => r.id === 'deeptutor' && r.pinnedCommit === '60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db'));
assert(creditsMod.SOURCES_AND_CREDITS_DATA.externalReferences.some((r) => r.id === 'legacy-math' && r.pinnedCommit === 'e56614db680fa83ac68210bec69f8d164e7c8fd0'));
assert(creditsMod.SOURCES_AND_CREDITS_DATA.thirdPartyComponents.some((c) => c.name === 'Chart.js' && c.license === 'MIT License'));
const serializedCredits = JSON.stringify(creditsMod.SOURCES_AND_CREDITS_DATA);
const exposureCheck = creditsMod.auditSensitiveExposure(serializedCredits);
assert.equal(exposureCheck.safe, true, `Unexpected sensitive exposure: ${exposureCheck.hits.join(', ')}`);
assert.equal(creditsMod.auditSensitiveExposure('127.0.0.1').safe, false);

console.log(JSON.stringify({ ok: true, checked: ['teacher-coaching-workspace.js', 'parent-archive-workspace.js', 'sources-credits-workspace.js'] }, null, 2));
