import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const uiRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const qbDir = join(uiRoot, 'question-bank');
const backendRoot = resolve(uiRoot, '..', '..', 'junior-learning-platform');

const { openDatabase, migrate } = await import(pathToFileURL(join(backendRoot, 'scripts', 'local-db.mjs')).href);
const { seedContent } = await import(pathToFileURL(join(backendRoot, 'src', 'content.mjs')).href);
const { fractionSegments } = await import(pathToFileURL(join(backendRoot, 'public', 'math-text.js')).href);
const { isolatedBankGroups } = await import(pathToFileURL(join(backendRoot, 'src', 'draft-import.mjs')).href);

function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

const VOLUME_SPECS = [
  {
    vol: 1,
    file: 'draft-question-bank.json',
    expectedTopics: 90,
    expectedQuestions: 270,
    expectedContractStatus: 'compatible_with_current_codex_draft_importer',
    shortSemester: true,
    maxOptionLength: 60
  },
  {
    vol: 2,
    file: 'draft-question-bank-vol2.json',
    expectedTopics: 18,
    expectedQuestions: 54,
    expectedContractStatus: 'compatible_with_current_codex_draft_importer',
    shortSemester: true,
    maxOptionLength: 60
  },
  {
    vol: 3,
    file: 'draft-question-bank-vol3.json',
    expectedTopics: 50,
    expectedQuestions: 150,
    expectedContractStatus: 'awaiting_codex_subject_extension',
    shortSemester: false,
    maxOptionLength: 140
  },
  {
    vol: 4,
    file: 'draft-question-bank-vol4.json',
    expectedTopics: 69,
    expectedQuestions: 207,
    expectedContractStatus: 'awaiting_codex_subject_extension',
    shortSemester: false,
    maxOptionLength: 140
  },
  {
    vol: 5,
    file: 'draft-question-bank-vol5-zhongkao.json',
    expectedTopics: 38,
    expectedQuestions: 114,
    expectedContractStatus: 'awaiting_codex_subject_extension',
    shortSemester: false,
    maxOptionLength: 140
  }
];

const VALID_SUBJECTS = new Set([
  'math',
  'english',
  'chinese',
  'physics',
  'chemistry',
  'biology',
  'geography',
  'history',
  'ethics_and_law',
  'zhongkao_review'
]);
const VALID_TIERS = new Set(['基础', '巩固', '应用', '综合']);
const VALID_SCENES = new Set(['筛查', '练习', '复测', '中考综合']);
const PHASE_TO_SCENE = { diagnostic: '筛查', practice: '练习', retest: '复测' };

const rawTexts = new Map();
const parsedBanks = [];
const allTopics = [];
const allQuestions = [];
const volumeFilesSummary = {};

let prevSpec = null;
let prevRaw = null;
let prevBank = null;
let prevCumTopics = 0;
let prevCumQuestions = 0;

for (const spec of VOLUME_SPECS) {
  const filePath = join(qbDir, spec.file);
  const raw = readFileSync(filePath, 'utf8');
  const byteLength = Buffer.byteLength(raw, 'utf8');
  assert(byteLength <= 2000000, `${spec.file} exceeds 2MB cap (${byteLength})`);
  const bank = JSON.parse(raw);

  assert.equal(bank.isolationStatus, 'isolated_draft_only', `${spec.file}: bad isolationStatus`);
  assert.equal(bank.reviewStatus, 'pending_human', `${spec.file}: bad reviewStatus`);
  assert(bank.codexSchemaMapping && bank.codexSchemaMapping.migrationTables, `${spec.file}: missing codexSchemaMapping`);
  assert(!JSON.stringify(bank.codexSchemaMapping).includes('independentVerified'), `${spec.file}: unsafe independentVerified claim in codexSchemaMapping`);
  const actualContract = bank.codexContractStatus || bank.codexSchemaMapping.codexContractStatus;
  assert.equal(actualContract, spec.expectedContractStatus, `${spec.file}: unexpected codexContractStatus ${actualContract}`);

  if (spec.vol === 1) {
    assert(Array.isArray(bank.unverifiableByAutomation) && bank.unverifiableByAutomation.length >= 4, 'Vol 1 missing unverifiableByAutomation');
  }
  if (prevBank) {
    assert(bank.continuesFrom, `${spec.file}: missing continuesFrom`);
    assert.equal(bank.continuesFrom.bankVersion, prevBank.bankVersion, `${spec.file}: continuesFrom.bankVersion mismatch`);
    if (bank.continuesFrom.sha256) {
      const prevShaRaw = sha256Hex(prevRaw);
      const prevShaLf = sha256Hex(prevRaw.replace(/\r\n/g, '\n'));
      assert(
        bank.continuesFrom.sha256 === prevShaRaw || bank.continuesFrom.sha256 === prevShaLf,
        `${spec.file}: continuesFrom.sha256 mismatch against ${prevSpec.file}`
      );
    }
    if (bank.continuesFrom.priorTopics !== undefined) {
      assert.equal(bank.continuesFrom.priorTopics, prevCumTopics, `${spec.file}: continuesFrom.priorTopics mismatch`);
      assert.equal(bank.continuesFrom.priorQuestions, prevCumQuestions, `${spec.file}: continuesFrom.priorQuestions mismatch`);
    } else if (bank.continuesFrom.topics !== undefined) {
      assert.equal(bank.continuesFrom.topics, prevBank.topics.length, `${spec.file}: continuesFrom.topics mismatch`);
      assert.equal(bank.continuesFrom.questions, prevBank.questions.length, `${spec.file}: continuesFrom.questions mismatch`);
    }
  }

  if (spec.vol === 5) {
    assert.equal(bank.sectionType, 'zhongkao_comprehensive_review_standalone');
  }

  assert(Array.isArray(bank.topics) && bank.topics.length === spec.expectedTopics, `${spec.file}: expected ${spec.expectedTopics} topics, got ${bank.topics?.length}`);
  assert(Array.isArray(bank.questions) && bank.questions.length === spec.expectedQuestions, `${spec.file}: expected ${spec.expectedQuestions} questions, got ${bank.questions?.length}`);
  assert(bank.questions.length <= 300, `${spec.file}: exceeds 300 questions/file importer cap`);

  rawTexts.set(spec.vol, raw);
  parsedBanks.push({ spec, bank, byteLength });
  for (const t of bank.topics) allTopics.push({ ...t, _volSpec: spec });
  for (const q of bank.questions) allQuestions.push({ ...q, _volSpec: spec });

  volumeFilesSummary[`volume${spec.vol}`] = {
    file: spec.file,
    version: bank.bankVersion,
    bytes: byteLength,
    topics: bank.topics.length,
    questions: bank.questions.length,
    codexContractStatus: actualContract
  };

  prevSpec = spec;
  prevRaw = raw;
  prevBank = bank;
  prevCumTopics += bank.topics.length;
  prevCumQuestions += bank.questions.length;
}

assert.equal(allTopics.length, 265, `Expected 265 cumulative deliverable topics, got ${allTopics.length}`);
assert.equal(allQuestions.length, 795, `Expected 795 cumulative deliverable questions, got ${allQuestions.length}`);

// Validate quarantined-questions.json strictly separated from deliverable banks
const quarantineRaw = readFileSync(join(qbDir, 'quarantined-questions.json'), 'utf8');
const quarantine = JSON.parse(quarantineRaw);
assert.equal(quarantine.isolationStatus, 'quarantined_do_not_deliver');
assert.equal(quarantine.teacherReviewStatus, 'unreviewed');
assert.equal(quarantine.doNotImport, true);
assert(Array.isArray(quarantine.items) && quarantine.items.length === quarantine.quarantinedCount && quarantine.items.length === 5);

const topicMap = new Map();
const priorTopicIdsVol1To4 = new Set();

for (const t of allTopics) {
  assert(!topicMap.has(t.id), `Duplicate topic id: ${t.id}`);
  assert(VALID_SUBJECTS.has(t.subject), `${t.id}: invalid subject ${t.subject}`);
  assert(Number.isInteger(t.batch) && t.batch >= 1 && t.batch <= 17, `${t.id}: invalid batch ${t.batch}`);
  assert([7, 8, 9].includes(t.grade), `${t.id}: invalid grade ${t.grade}`);
  if (t._volSpec.shortSemester) {
    assert(['上', '下'].includes(t.semester), `${t.id}: invalid Vol1-2 semester ${t.semester}`);
  } else {
    assert(['7上', '7下', '8上', '8下', '9上', '9下'].includes(t.semester), `${t.id}: invalid semester ${t.semester}`);
    assert(t.semester.startsWith(String(t.grade)), `${t.id}: semester ${t.semester} does not match grade ${t.grade}`);
  }

  // Enforce realistic junior-high curriculum grade placement
  if (t.subject === 'physics') assert([8, 9].includes(t.grade), `${t.id}: physics cannot appear in grade ${t.grade}`);
  if (t.subject === 'chemistry') assert.equal(t.grade, 9, `${t.id}: chemistry regular courses only in grade 9`);
  if (t.subject === 'biology' || t.subject === 'geography') {
    assert([7, 8].includes(t.grade), `${t.id}: regular ${t.subject} cannot appear in grade ${t.grade}`);
  }
  if (t.subject === 'zhongkao_review') {
    assert(t.isZhongkaoComprehensive === true, `${t.id}: zhongkao_review topic must set isZhongkaoComprehensive=true`);
    assert(Array.isArray(t.relatedKnowledgeIds) && t.relatedKnowledgeIds.length >= 2, `${t.id}: zhongkao_review must reference >= 2 relatedKnowledgeIds`);
    if (t.grade === 8) {
      assert(typeof t.reviewCategory === 'string' && t.reviewCategory.includes('八年级'), `${t.id}: grade 8 zhongkao_review must be Huikao sprint`);
    }
  } else {
    assert.equal(t.grade >= 7 && t.grade <= 9, true);
  }

  assert(t.chapter && t.title, `${t.id}: missing chapter or title`);
  assert(typeof t.explanation === 'string' && t.explanation.length >= 25, `${t.id}: missing explanation`);
  assert(typeof t.memoryCard === 'string' && t.memoryCard.length >= 12, `${t.id}: missing memoryCard`);
  assert.equal(t.reviewStatus, 'pending_human', `${t.id}: topic must stay pending_human`);
  assert.equal(t.teacherReviewStatus, 'unreviewed', `${t.id}: topic must stay unreviewed`);
  assert.equal(t.isolationStatus, 'isolated_draft_only', `${t.id}: topic must stay isolated_draft_only`);
  assert(t.source === 'original_authored_cc0' && t.license === 'CC0-1.0', `${t.id}: unexpected topic source/license`);
  assert(t.codexDraftSource && typeof t.codexDraftSource === 'object', `${t.id}: missing codexDraftSource`);
  const expectedText = `${t.explanation}\n${t.memoryCard}`;
  assert.equal(t.codexDraftSource.text, expectedText, `${t.id}: codexDraftSource.text mismatch`);
  assert.equal(t.codexDraftSource.digest, sha256Hex(expectedText), `${t.id}: codexDraftSource.digest mismatch`);
  assert.equal(t.codexDraftSource.subject, t.subject, `${t.id}: codexDraftSource.subject mismatch`);
  assert.equal(t.codexDraftSource.licenseDeclaration, 'CC0-1.0');
  assert.equal(t.codexDraftSource.syntheticOnly, true);

  topicMap.set(t.id, t);
  if (t._volSpec.vol <= 4) {
    priorTopicIdsVol1To4.add(t.id);
  }
}

// Verify every zhongkao_review relatedKnowledgeId resolves cleanly in Vol 1-4
for (const t of allTopics) {
  if (t.subject === 'zhongkao_review') {
    for (const rid of t.relatedKnowledgeIds) {
      assert(priorTopicIdsVol1To4.has(rid), `${t.id}: unresolved relatedKnowledgeId "${rid}"`);
    }
  }
}

const ids = new Set();
const topicPhase = new Map();
const groupCounts = new Map();
const normalizedPrompts = new Set();
const promptsBySubject = new Map();
const optionCounts = [0, 0, 0, 0];
const batchCounts = new Map();
const subjectCounts = new Map();
const gradeCounts = new Map();
const semesterCounts = new Map();
const tierCounts = new Map();
const sceneCounts = new Map();
const subjectGradeCounts = new Map();
let maxOptionLength = 0;
let svgDiagramCount = 0;
let humanFactCheckTrueCount = 0;
let autoVerifiedMathScienceCount = 0;

function inc(map, key) {
  map.set(key, (map.get(key) || 0) + 1);
}

function checkBalancedBrackets(text, context) {
  assert(!/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/.test(text), `${context}: control or replacement char found`);
  assert(!/(?<!https?:\/\/)\b\d+\/\d+[a-zA-Z]/.test(text), `${context}: glued fraction and letter`);
  const pairs = { '(': ')', '[': ']', '{': '}' };
  const closeToOpen = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of text) {
    if (pairs[ch]) stack.push(ch);
    else if (closeToOpen[ch]) {
      assert(stack.length > 0 && stack[stack.length - 1] === closeToOpen[ch], `${context}: unmatched bracket ${ch} in "${text}"`);
      stack.pop();
    }
  }
  assert.equal(stack.length, 0, `${context}: unclosed bracket in "${text}"`);
  const segs = fractionSegments(text);
  const reconstructed = segs.map((s) => (s.text !== undefined ? s.text : `${s.numerator}/${s.denominator}`)).join('');
  assert.equal(reconstructed, text, `${context}: fractionSegments loss detected`);
}

function bigrams(str) {
  const clean = str.toLowerCase().replace(/\s+/g, '');
  const set = new Set();
  for (let i = 0; i < clean.length - 1; i += 1) {
    set.add(clean.slice(i, i + 2));
  }
  return set;
}

function jaccardSimilarity(a, b) {
  const sa = bigrams(a);
  const sb = bigrams(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const g of sa) {
    if (sb.has(g)) inter += 1;
  }
  return inter / (sa.size + sb.size - inter);
}

function runVol12AutomatedCheck(q) {
  const chk = q.automatedCheck;
  assert(chk && typeof chk === 'object', `Missing automatedCheck for ${q.id}`);
  const correctOptText = q.options[q.correctOption];

  if (chk.type === 'math_eval') {
    const val = Function(`"use strict"; return (${chk.expr});`)();
    assert(Math.abs(val - chk.expectedNumber) < 1e-9, `${q.id}: eval ${val} != ${chk.expectedNumber}`);
    const expectedText = chk.expectedOptionText !== undefined ? chk.expectedOptionText : String(chk.expectedNumber);
    assert.equal(correctOptText, expectedText, `${q.id}: option[${q.correctOption}]="${correctOptText}" != "${expectedText}"`);
    return { verified: true, value: val };
  }
  if (chk.type === 'linear_ineq') {
    assert(chk.testValues.every((v) => v > chk.expectedSatisfyGreaterThan), `${q.id}: linear_ineq`);
    assert.equal(correctOptText, `x > ${chk.expectedSatisfyGreaterThan}`);
    return { verified: true };
  }
  if (chk.type === 'min_int_satisfy') {
    const valid = [];
    for (let x = chk.range[0]; x <= chk.range[1]; x += 1) {
      if (Function('x', `"use strict"; return (${chk.expr});`)(x)) valid.push(x);
    }
    assert.equal(Math.min(...valid), chk.expectedNumber, `${q.id}: min_int_satisfy`);
    assert.equal(correctOptText, String(chk.expectedNumber));
    return { verified: true };
  }
  if (chk.type === 'integer_count_interval') {
    const ints = [];
    for (let x = chk.lowerExclusive + 1; x < chk.upperExclusiveExpected; x += 1) ints.push(x);
    assert.equal(ints.length, chk.expectedCount, `${q.id}: interval count`);
    assert.equal(correctOptText, String(chk.upperExclusiveExpected));
    return { verified: true };
  }
  if (chk.type === 'geometry_criterion') {
    assert.equal(correctOptText, chk.expectedOptionText);
    return { verified: true };
  }
  if (chk.type === 'grammar_rule') {
    assert.equal(correctOptText, chk.expectedToken, `${q.id}: expected ${chk.expectedToken}`);
    return { verified: true };
  }
  throw new Error(`Unknown Vol 1-2 automatedCheck type: ${chk.type}`);
}

for (const q of allQuestions) {
  assert(!ids.has(q.id), `Duplicate id: ${q.id}`);
  ids.add(q.id);
  const topic = topicMap.get(q.knowledgeId);
  assert(topic, `${q.id}: missing corresponding topic ${q.knowledgeId}`);
  assert.equal(q.knowledgeTitle, topic.title, `${q.id}: title mismatch with topic`);
  assert.equal(q.subject, topic.subject, `${q.id}: subject mismatch with topic`);
  assert.equal(q.grade, topic.grade, `${q.id}: grade mismatch with topic`);
  assert.equal(q.semester, topic.semester, `${q.id}: semester mismatch with topic`);
  assert.equal(q.chapter, topic.chapter, `${q.id}: chapter mismatch with topic`);
  assert.equal(q.batch, topic.batch, `${q.id}: batch mismatch with topic`);
  assert.equal(q.questionType, 'single_choice', `${q.id}: expected single_choice`);

  assert(VALID_TIERS.has(q.difficultyTier), `${q.id}: invalid difficultyTier ${q.difficultyTier}`);
  assert(VALID_SCENES.has(q.usageScene), `${q.id}: invalid usageScene ${q.usageScene}`);
  assert(['diagnostic', 'practice', 'retest'].includes(q.phase), `${q.id}: invalid phase ${q.phase}`);
  if (q.subject === 'zhongkao_review') {
    assert.equal(q.usageScene, '中考综合', `${q.id}: zhongkao_review must use usageScene=中考综合`);
    assert.equal(q.isZhongkaoComprehensive, true);
    assert(Array.isArray(q.relatedKnowledgeIds) && q.relatedKnowledgeIds.length >= 2);
  } else {
    assert.equal(q.usageScene, PHASE_TO_SCENE[q.phase], `${q.id}: usageScene mismatch with phase ${q.phase}`);
  }

  assert(q.codexCitation && typeof q.codexCitation === 'object', `${q.id}: missing codexCitation`);
  assert.equal(q.codexCitation.sourceKey, topic.id, `${q.id}: codexCitation.sourceKey mismatch`);
  assert.equal(q.codexCitation.sourceVersion, 1);
  assert.equal(q.codexCitation.digest, topic.codexDraftSource.digest);
  assert.equal(q.codexCitation.lineStart, 1);
  assert.equal(q.codexCitation.lineEnd, 2);
  assert.equal(q.codexCitation.text, topic.codexDraftSource.text);

  inc(batchCounts, q.batch);
  inc(subjectCounts, q.subject);
  inc(gradeCounts, q.grade);
  inc(tierCounts, q.difficultyTier);
  inc(sceneCounts, q.usageScene);
  inc(subjectGradeCounts, `${q.grade}-${q.subject}`);
  const normSem = q._volSpec.shortSemester ? `${q.grade}${q.semester}` : q.semester;
  inc(semesterCounts, normSem);
  inc(groupCounts, `${q.subject}:${q.knowledgeId}`);

  if (!promptsBySubject.has(q.subject)) promptsBySubject.set(q.subject, []);
  promptsBySubject.get(q.subject).push({ id: q.id, prompt: q.prompt });

  assert(typeof q.prompt === 'string' && q.prompt.length >= 12, `${q.id}: prompt too short`);
  const normPrompt = q.prompt.toLowerCase().replace(/\s+/g, ' ').trim();
  assert(!normalizedPrompts.has(normPrompt), `${q.id}: duplicate normalized prompt`);
  normalizedPrompts.add(normPrompt);
  assert(!/(正确答案[是为：:]|答案[是为：:]\s*[ABCD]|选\s*[ABCD]\b|正确选项[是为：:]\s*[ABCD])/.test(q.prompt), `${q.id}: answer hint in prompt`);

  assert(Array.isArray(q.options) && q.options.length === 4, `${q.id}: must have 4 options`);
  assert.equal(new Set(q.options).size, 4, `${q.id}: duplicate option text`);
  for (const opt of q.options) {
    assert(
      typeof opt === 'string' && opt.length > 0 && opt.length <= q._volSpec.maxOptionLength,
      `${q.id}: option length out of range (1..${q._volSpec.maxOptionLength}): ${opt.length}`
    );
    maxOptionLength = Math.max(maxOptionLength, opt.length);
    assert(!/(\(正确\)|（正确）|正确选项|正确答案|✓|\*\*|注：|本选项|仔细看)/.test(opt), `${q.id}: leak/note/markdown marker in option "${opt}"`);
    checkBalancedBrackets(opt, `${q.id} option`);
  }
  checkBalancedBrackets(q.prompt, `${q.id} prompt`);
  checkBalancedBrackets(q.rationale, `${q.id} rationale`);

  assert(Number.isInteger(q.correctOption) && q.correctOption >= 0 && q.correctOption <= 3);
  optionCounts[q.correctOption] += 1;
  assert(q.rationale && q.rationale.length > 12, `${q.id}: rationale too short`);
  assert(!/正确选\s*[ABCD]/.test(q.rationale), `${q.id}: '正确选 X' leaked in rationale`);

  if (q.diagramRequired) {
    assert.equal(q.diagramStatus, 'svg_attached', `${q.id}: diagramRequired=true must have diagramStatus=svg_attached`);
    assert(typeof q.diagramSvg === 'string' && q.diagramSvg.includes('<svg') && q.diagramSvg.includes('</svg>'), `${q.id}: missing valid diagramSvg`);
  }
  if (q.diagramSvg) {
    svgDiagramCount += 1;
    assert(!/(向‘同向|左零.*右火.*上地|选[ABCD])/.test(q.diagramSvg), `${q.id}: SVG label answer leak`);
  }

  if (q.verificationScope === 'structural_fact_key_and_terminology_only') {
    assert.equal(q.humanFactCheckRequired, true, `${q.id}: conceptual question must mark humanFactCheckRequired=true`);
  }
  if (q.humanFactCheckRequired) humanFactCheckTrueCount += 1;
  else autoVerifiedMathScienceCount += 1;

  assert.equal(q.reviewStatus, 'pending_human', `${q.id} MUST stay pending_human`);
  assert.equal(q.teacherReviewStatus, 'unreviewed', `${q.id} MUST stay unreviewed`);
  assert.equal(q.isolationStatus, 'isolated_draft_only', `${q.id} MUST stay isolated_draft_only`);
  assert.equal(q.automatedCheckResult, 'passed');
  assert(q.source === 'original_authored_cc0' && q.license === 'CC0-1.0', `${q.id}: unexpected source/license`);

  if (!topicPhase.has(q.knowledgeId)) topicPhase.set(q.knowledgeId, new Set());
  assert(!topicPhase.get(q.knowledgeId).has(q.phase), `${q.id}: duplicate phase ${q.phase} for ${q.knowledgeId}`);
  topicPhase.get(q.knowledgeId).add(q.phase);

  if (q._volSpec.vol <= 2) {
    runVol12AutomatedCheck(q);
  } else {
    assert(q.automatedCheck && typeof q.automatedCheck.type === 'string', `${q.id}: missing automatedCheck.type`);
  }
}

for (const [b, cnt] of batchCounts.entries()) {
  assert(cnt <= 60, `Batch ${b} has ${cnt} questions (> 60 Codex batch cap)`);
}
for (const [g, cnt] of groupCounts.entries()) {
  assert(cnt <= 3, `Group ${g} has ${cnt} questions (> 3 Codex group cap)`);
}
assert.equal(topicPhase.size, 265);
for (const [kid, phases] of topicPhase.entries()) {
  assert.deepEqual([...phases].sort(), ['diagnostic', 'practice', 'retest'], `${kid} missing phases`);
}

// Quarantine disjointness check
const qPrompts = new Set(allQuestions.map((q) => q.prompt.toLowerCase().replace(/\s+/g, ' ').trim()));
for (const qi of quarantine.items) {
  assert(typeof qi.id === 'string' && qi.id.startsWith('quarantine-'), `${qi.id}: quarantine id prefix required`);
  assert(!ids.has(qi.id) && !topicMap.has(qi.id), `${qi.id}: quarantine id collided with deliverable bank`);
  const qp = String(qi.draftPrompt || '').toLowerCase().replace(/\s+/g, ' ').trim();
  assert(!qPrompts.has(qp), `${qi.id}: quarantine prompt leaked into deliverable bank`);
}

// Check pairwise 2-gram Jaccard similarity within each subject
let maxSimilarity = { subject: null, pair: null, score: 0 };
const maxSimBySubject = {};
for (const [subject, list] of promptsBySubject.entries()) {
  let subjMax = { pair: null, score: 0 };
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const score = jaccardSimilarity(list[i].prompt, list[j].prompt);
      if (score > subjMax.score) subjMax = { pair: [list[i].id, list[j].id], score: Number(score.toFixed(4)) };
      if (score > maxSimilarity.score) maxSimilarity = { subject, pair: [list[i].id, list[j].id], score: Number(score.toFixed(4)) };
      assert(score < 0.72, `High prompt similarity (${score.toFixed(3)}) in ${subject} between ${list[i].id} and ${list[j].id}`);
    }
  }
  maxSimBySubject[subject] = subjMax;
}

// Verify Codex Stage 9 isolatedBankGroups compatibility for presently supported Vol 1 & Vol 2
const stage9Vol1Batches = [[1, 2], [3], [4], [5], [6]].map((batches) => {
  const res = isolatedBankGroups(rawTexts.get(1), { batches });
  assert.equal(res.questionCount, 54, `vol1 isolatedBankGroups(${JSON.stringify(batches)}) expected 54`);
  return { volume: 1, batches, questionCount: res.questionCount, groupCount: res.groups.length };
});
const stage9Vol2Batch7 = isolatedBankGroups(rawTexts.get(2), { batches: [7] });
assert.equal(stage9Vol2Batch7.questionCount, 54, 'vol2 isolatedBankGroups([7]) expected 54');
const stage9Batches = [...stage9Vol1Batches, { volume: 2, batches: [7], questionCount: stage9Vol2Batch7.questionCount, groupCount: stage9Vol2Batch7.groups.length }];

// Verify strict isolation against live backend seeded SQLite database across ALL 5 volumes
const db = openDatabase();
migrate(db);
await seedContent(db);
const liveQuestionIds = new Set(db.sqlite.prepare('SELECT id FROM questions').all().map((r) => r.id));
const liveKnowledgeIds = new Set(db.sqlite.prepare('SELECT id FROM knowledge').all().map((r) => r.id));
for (const q of allQuestions) {
  assert(!liveQuestionIds.has(q.id), `Draft question ${q.id} leaked into live DB!`);
  assert(!liveKnowledgeIds.has(q.knowledgeId), `Draft knowledge ${q.knowledgeId} leaked into live DB!`);
}
db.sqlite.close();

mkdirSync(join(uiRoot, 'test-results'), { recursive: true });
const report = {
  verifiedAt: new Date().toISOString(),
  bankVersion: parsedBanks.map((b) => b.bank.bankVersion).join(' + '),
  volumeFiles: volumeFilesSummary,
  totalTopics: allTopics.length,
  totalQuestions: allQuestions.length,
  quarantinedCount: quarantine.items.length,
  quarantinedFile: 'quarantined-questions.json',
  subjectDistribution: Object.fromEntries([...subjectCounts.entries()].sort()),
  gradeDistribution: Object.fromEntries([...gradeCounts.entries()].sort()),
  subjectGradeDistribution: Object.fromEntries([...subjectGradeCounts.entries()].sort()),
  semesterDistribution: Object.fromEntries([...semesterCounts.entries()].sort()),
  batchDistribution: Object.fromEntries([...batchCounts.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))),
  difficultyTierDistribution: Object.fromEntries(tierCounts.entries()),
  usageSceneDistribution: Object.fromEntries(sceneCounts.entries()),
  optionDistribution: optionCounts,
  maxOptionLength,
  svgDiagramCount,
  humanFactCheckRequiredCount: humanFactCheckTrueCount,
  autoVerifiedMathScienceCount,
  maxSameSubjectPromptSimilarity: maxSimilarity,
  maxSimilarityBySubject: maxSimBySubject,
  stage9ImporterChecksCurrentlyCompatible: stage9Batches,
  awaitingCodexSubjectExtensionVolumes: [3, 4, 5],
  allPendingHumanReview: true,
  allTeacherReviewUnreviewed: true,
  isolatedFromRuntimeDb: true,
  liveDbQuestionCountChecked: liveQuestionIds.size,
  liveDbKnowledgeCountChecked: liveKnowledgeIds.size
};
writeFileSync(join(uiRoot, 'test-results', 'draft-question-bank-audit.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, ...report }, null, 2));
