import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';

import { containsEnglishAudio } from '../src/english-written-scope.mjs';
import { normalizeKnowledgeSupplement } from '../knowledge-study-guide.mjs';

const SUBJECTS = ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'];
const JUNIOR_SUBJECTS = ['cn', 'math', 'en', 'phys', 'chem'];
const LANES = [...JUNIOR_SUBJECTS.map(subject => 'junior/' + subject), ...SUBJECTS.map(subject => 'senior/' + subject)];
const SCIENCE = new Set(['math', 'phys', 'chem', 'bio']);
const SAFE_ID = /^[a-zA-Z0-9_:-]{1,128}$/;
const PAGE_REF = /第\s*\d+\s*[页頁]|\bpp?\.?\s*\d+/iu;
const FORBIDDEN_COPY = /兼职|许老师|【\s*[0-9０-９零〇一二三四五六七八九十百千万两]+\s*大\s*题型\s*】|\uFFFD/u;
const CHECKPOINT = 'scratch/kb_jiaocaibang_complete_checkpoint.json';
const OUTPUT = '.wrangler/kb-jiaocaibang-batches';
const BATCH_SIZE = 20;
const execFileAsync = promisify(execFile);

function scope(stage, subject) {
  return stage + '/' + subject;
}

function group(rows, key) {
  const result = new Map();
  for (const row of rows) {
    const value = key(row);
    const items = result.get(value) || [];
    items.push(row);
    result.set(value, items);
  }
  return result;
}

function loadSnapshot(db) {
  const nodes = db.prepare("SELECT node_id,parent_id,stage,subject_key,node_level FROM manual_nodes").all();
  const cards = db.prepare("SELECT kb_id,node_id,subject_key,title,textbook_ref,source_url,svg_diagram FROM knowledge_base ORDER BY kb_id").all();
  return {
    nodes: new Map(nodes.map(row => [row.node_id, row])),
    cards: new Map(cards.map(row => [row.kb_id, row]))
  };
}

export function auditKnowledgeSnapshot(db, snapshot = loadSnapshot(db)) {
  const { nodes, cards } = snapshot;
  const cardsInLane = group(cards.values(), row => scope(nodes.get(row.node_id)?.stage, row.subject_key));
  const questionCounts = new Map(db.prepare("SELECT stage,subject_key,count(*) AS total FROM question_bank GROUP BY stage,subject_key").all()
    .map(row => [scope(row.stage, row.subject_key), row.total]));
  return {
    knowledgeCards: cards.size,
    bankQuestions: db.prepare("SELECT count(*) AS total FROM question_bank").get().total,
    existingLegacyMappings: [...cards.values()].filter(row => nodes.get(row.node_id)?.subject_key === row.subject_key).length,
    lanes: LANES.map(key => {
      const local = cardsInLane.get(key) || [];
      return {
        scope: key, cards: local.length, bankQuestions: questionCounts.get(key) || 0,
        legacyPageLabels: local.filter(row => PAGE_REF.test(row.textbook_ref)).length,
        legacyDiagramCount: local.filter(row => /^\s*<svg[\s>]/u.test(row.svg_diagram)).length
      };
    })
  };
}

function check(value, message) {
  if (!value) throw new TypeError(message);
}

function secureUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

function curriculumSections(manifest) {
  check(Array.isArray(manifest?.sections) && manifest.sections.length, '缺少教材章节清单');
  const sections = new Map();
  const definitions = new Map();
  const nonempty = value => typeof value === 'string' && value.trim() && !FORBIDDEN_COPY.test(value);
  for (const item of manifest.sections) {
    const lane = scope(item.stage, item.subjectKey);
    const sectionKey = [lane, item.bookId, item.sectionId].join('/');
    check(LANES.includes(lane)
      && [item.bookId, item.chapterId, item.sectionId].every(value => SAFE_ID.test(value || ''))
      && [item.edition, item.bookTitle, item.chapterTitle, item.title].every(nonempty)
      && (!item.sourceUrl || secureUrl(item.sourceUrl)) && (!item.bookSourceUrl || secureUrl(item.bookSourceUrl))
      && !sections.has(sectionKey), '教材目录范围或章节字段无效 ' + sectionKey);
    for (const [kind, id, definition] of [
      ['book', item.bookId, [lane, item.edition, item.bookTitle, item.bookSourceUrl || '', item.bookOrder || 0]],
      ['chapter', item.chapterId, [item.bookId, item.chapterTitle, item.chapterOrder || 0]],
      ['section', item.sectionId, [item.chapterId, item.title, item.sourceUrl || '', item.sortOrder || 0]]
    ]) {
      const key = kind + '/' + id;
      const value = JSON.stringify(definition);
      check(!definitions.has(key) || definitions.get(key) === value, '同一教材目录 ID 的内容发生冲突 ' + id);
      definitions.set(key, value);
    }
    sections.set(sectionKey, item);
  }
  return sections;
}

function validateEntry(entry, snapshot, sections) {
  const id = entry?.kbId;
  const sectionKey = [scope(entry.stage, entry.subjectKey), entry.bookId, entry.sectionId].join('/');
  const section = sections.get(sectionKey);
  const original = snapshot.cards.get(id);
  check(SAFE_ID.test(id || '') && section, '章节定位或卡片标识有误');
  check(!original || (original.subject_key === entry.subjectKey
    && (!snapshot.nodes.get(original.node_id)?.stage || snapshot.nodes.get(original.node_id).stage === entry.stage)),
  '变更了存量卡的学段或学科');
  const review = entry.review;
  check(typeof review?.reviewedBy === 'string' && review.reviewedBy.trim() && Number.isFinite(Date.parse(review.reviewedAt))
    && review.textbookLocatorVerified === true && review.teachingContentVerified === true, '缺少教材位置与四维教学复核');
  const page = entry.verifiedPage;
  check(page == null || (Number.isInteger(page) && page > 0 && review.printPageVerified === true), '印刷页尚未核验');
  const textbookRef = [section.edition, section.bookTitle, section.chapterTitle, section.title,
    page == null ? '' : '印刷第' + page + '页'].filter(Boolean).join(' · ');
  const studyGuide = { ...entry.studyGuide, example: { ...entry.studyGuide?.example, origin: 'authored' } };
  const supplement = normalizeKnowledgeSupplement({
    kbId: id, textbookRef, sourceUrl: entry.sourceUrl || section.sourceUrl || section.bookSourceUrl || '',
    svgDiagram: entry.svgDiagram, studyGuide
  }, { subjectKey: entry.subjectKey });
  const { foundation, methods } = supplement.studyGuide;
  check(foundation.rules.length >= 3 && foundation.keywords?.length && methods.mnemonic
    && /<(?:text|tspan)\b[^>]*>[^<]*\p{Script=Han}/u.test(supplement.svgDiagram),
  '基础规律、方法口诀或图解中文标注不足');
  check(SCIENCE.has(entry.subjectKey) ? methods.applicationSteps.length === 3 : methods.answerTemplate,
    '缺少三步解题通法或可用的答题模板');
  const publicContent = JSON.stringify({ ...supplement, base: entry.base });
  check(!FORBIDDEN_COPY.test(publicContent), '出现禁用词、题型后缀或替换字符');
  check(entry.subjectKey !== 'en' || !containsEnglishAudio(publicContent), '英语示例必须是笔试内容');
  if (!original) {
    const { title, category } = entry.base || {};
    check(typeof title === 'string' && title.trim() && typeof category === 'string' && category.trim()
      && [...foundation.principle].length <= 150, '新增知识卡基础字段无效');
  }
  return { id, entry, sectionKey, section, original: Boolean(original), nodeId: original?.node_id ?? '', supplement };
}

export async function preflightKnowledgePack(db, pack, snapshot = loadSnapshot(db), { partial = false } = {}) {
  const errors = [];
  let sections;
  try { sections = curriculumSections(pack?.curriculum); }
  catch (error) { return { approved: false, complete: false, errors: [{ message: error.message }], entries: [], sections: [] }; }
  if (!Array.isArray(pack.entries)) return { approved: false, complete: false, errors: [{ message: '缺少卡片内容' }], entries: [], sections: [] };
  const entries = [];
  const taken = new Set();
  for (const entry of pack.entries) {
    const id = entry?.kbId || '';
    try {
      check(entry && !taken.has(id), '卡片 ID 重复或无法识别');
      taken.add(id);
      entries.push(validateEntry(entry, snapshot, sections));
    } catch (error) { errors.push({ id, message: error.message }); }
  }
  const verified = new Set(entries.map(row => row.id));
  const remainingCardIds = [...snapshot.cards.keys()].filter(id => !verified.has(id));
  const covered = new Set(entries.map(row => row.sectionKey));
  const remainingSections = [...sections.keys()].filter(id => !covered.has(id));
  const manifestLanes = new Set([...sections.values()].map(item => scope(item.stage, item.subjectKey)));
  const missingLanes = LANES.filter(lane => !manifestLanes.has(lane));
  const pending = [];
  if (remainingCardIds.length) pending.push({ message: '存量卡片尚未全部通过逐卡复核', count: remainingCardIds.length });
  if (remainingSections.length) pending.push({ message: '清单中的章节尚未全部具备已审核卡片', count: remainingSections.length });
  if (missingLanes.length) pending.push({ message: '教材清单缺少学科', count: missingLanes.length });
  if (pack.curriculum.review?.complete !== true) pending.push({ message: '教材目录尚未完成逐册复核' });
  if (!entries.some(row => !row.original)) pending.push({ message: '清单尚无可发布的新增教材知识卡' });
  return {
    approved: errors.length === 0 && entries.length > 0 && (partial || pending.length === 0),
    complete: errors.length === 0 && pending.length === 0,
    errors: partial ? errors : [...errors, ...pending], pending, entries, sections: [...sections.keys()],
    remainingCardIds, remainingSections, missingLanes
  };
}

function sqlText(value) {
  check(!String(value).includes('\0'), 'SQL 字段含零字符');
  return "'" + String(value).replaceAll("'", "''") + "'";
}

function insert(table, columns, values, id) {
  return 'INSERT INTO ' + table + ' (' + columns.join(',') + ') VALUES (' + values.map(sqlText).join(',') +
    ') ON CONFLICT(' + id + ') DO NOTHING;';
}

export function buildInsertBatch(rows) {
  const statements = new Set();
  for (const { id, entry, section, original, nodeId, supplement } of rows) {
    const { studyGuide, svgDiagram, textbookRef, sourceUrl } = supplement;
    statements.add(insert('knowledge_textbook_books', ['book_id','stage','subject_key','edition','title','sort_order','source_url'],
      [section.bookId,entry.stage,entry.subjectKey,section.edition,section.bookTitle,section.bookOrder || 0,section.bookSourceUrl || ''], 'book_id'));
    statements.add(insert('knowledge_textbook_chapters', ['chapter_id','book_id','title','sort_order'],
      [section.chapterId,section.bookId,section.chapterTitle,section.chapterOrder || 0], 'chapter_id'));
    statements.add(insert('knowledge_textbook_sections', ['section_id','chapter_id','title','sort_order','source_url'],
      [section.sectionId,section.chapterId,section.title,section.sortOrder || 0,section.sourceUrl || ''], 'section_id'));
    if (!original) {
      statements.add(insert('knowledge_base',
        ['kb_id','subject_key','node_id','category','title','plain_definition','textbook_ref','formula_or_template','trap_comparison','svg_diagram','source_url'],
        [id,entry.subjectKey,nodeId,entry.base.category,entry.base.title,studyGuide.foundation.principle,textbookRef,
          studyGuide.methods.formula || studyGuide.methods.explanation,JSON.stringify(studyGuide.pitfalls),svgDiagram,sourceUrl], 'kb_id'));
    }
    statements.add(insert('knowledge_card_supplements',
      ['kb_id','textbook_ref','source_url','svg_diagram','study_guide_json','review_status','reviewed_by','reviewed_at'],
      [id,textbookRef,sourceUrl,svgDiagram,JSON.stringify(studyGuide),'approved',entry.review.reviewedBy,
        new Date(entry.review.reviewedAt).toISOString()], 'kb_id'));
    statements.add(insert('knowledge_card_placements', ['kb_id','section_id','sort_order'],
      [id,section.sectionId,entry.sortOrder || 0], 'kb_id'));
  }
  return [...statements].join('\n') + '\n';
}

async function atomicWrite(path, value) {
  await mkdir(dirname(path), { recursive: true });
  const temp = path + '.' + randomUUID() + '.tmp';
  await writeFile(temp, value, { encoding: 'utf8', flag: 'wx' });
  await rename(temp, path);
}

const sha256 = value => createHash('sha256').update(value).digest('hex');

export async function prepareKnowledgeBatches(plan, { checksum, checkpointFile = CHECKPOINT, outputDirectory = OUTPUT } = {}) {
  check(plan.approved && /^[a-f0-9]{64}$/u.test(checksum), '全量门禁未通过或清单校验码无效');
  const previous = await readCheckpoint(checkpointFile);
  check(!previous?.appliedBatches?.length || previous.checksum === checksum, '已有生产批次使用了不同的审核清单');
  const sorted = [...plan.entries].sort((a, b) => a.sectionKey.localeCompare(b.sectionKey) || a.id.localeCompare(b.id));
  const packDirectory = join(outputDirectory, checksum);
  const sectionCardIds = Object.fromEntries([...group(sorted, row => row.sectionKey)]
    .map(([key, rows]) => [key, rows.map(row => row.id)]));
  const page = { status: 'preparing', checksum, readyForProduction: plan.complete,
    remainingExistingCardIds: plan.remainingCardIds, uncoveredManifestSections: plan.remainingSections,
    missingSubjectScopes: plan.missingLanes, pendingChecks: plan.pending,
    preparedCardIds: [], preparedSections: [], batches: [], sectionCardIds,
    appliedBatches: previous?.checksum === checksum ? previous.appliedBatches || [] : [],
    appliedCardIds: previous?.checksum === checksum ? previous.appliedCardIds || [] : [],
    appliedSections: previous?.checksum === checksum ? previous.appliedSections || [] : [] };
  const remaining = new Map([...group(sorted, row => row.sectionKey)].map(([key, rows]) => [key, rows.length]));
  for (let cursor = 0; cursor < sorted.length; cursor += BATCH_SIZE) {
    const rows = sorted.slice(cursor, cursor + BATCH_SIZE);
    const batch = buildInsertBatch(rows);
    const filename = String(cursor / BATCH_SIZE + 1).padStart(5, '0') + '.sql';
    const target = join(packDirectory, filename);
    const fingerprint = sha256(batch);
    const existing = await readFile(target).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    check(!existing || sha256(existing) === fingerprint, '已有批次文件与清单不一致 ' + filename);
    if (!existing) await atomicWrite(target, batch);
    page.batches.push({ filename, sha256: fingerprint, cardIds: rows.map(row => row.id) });
    for (const row of rows) {
      page.preparedCardIds.push(row.id);
      const left = remaining.get(row.sectionKey) - 1;
      remaining.set(row.sectionKey, left);
      if (!left) page.preparedSections.push(row.sectionKey);
    }
    await atomicWrite(checkpointFile, JSON.stringify(page, null, 2) + '\n');
  }
  page.status = 'prepared';
  await atomicWrite(checkpointFile, JSON.stringify(page, null, 2) + '\n');
  return page;
}

async function readCheckpoint(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

export async function runKnowledgeBatches(state, {
  checkpointFile = CHECKPOINT, writeBatch, verifyBatch, wait = delay
} = {}) {
  check(['prepared', 'applying', 'applied'].includes(state.status), '批次尚未通过预检');
  const finished = new Set(state.appliedBatches || []);
  for (const batch of state.batches) {
    for (let attempt = 0; ; attempt++) {
      try {
        const exists = await verifyBatch(batch);
        if (!exists) {
          check(!finished.has(batch.filename), '已完成批次与生产内容不一致 ' + batch.filename);
          await writeBatch(batch);
          check(await verifyBatch(batch), '生产内容与批次不一致 ' + batch.filename);
        }
        break;
      } catch (error) {
        if (!error.retryable || attempt === 4) throw error;
        await wait(1000 * 2 ** attempt);
      }
    }
    finished.add(batch.filename);
    state.appliedBatches = [...finished];
    state.appliedCardIds = state.batches.filter(item => finished.has(item.filename)).flatMap(item => item.cardIds);
    const applied = new Set(state.appliedCardIds);
    state.appliedSections = state.preparedSections.filter(section =>
      state.sectionCardIds[section].every(id => applied.has(id)));
    state.status = 'applying';
    await atomicWrite(checkpointFile, JSON.stringify(state, null, 2) + '\n');
  }
  state.status = 'applied';
  await atomicWrite(checkpointFile, JSON.stringify(state, null, 2) + '\n');
  return state;
}

function transient(error) {
  return /ECONNRESET|ETIMEDOUT|EAI_AGAIN|fetch failed|rate limit|(?:^|\D)(?:429|502|503|504)(?:\D|$)/iu
    .test([error.code, error.message, error.stderr, error.stdout].filter(Boolean).join(' '));
}

async function wranglerD1(runner, args) {
  try {
    return (await execFileAsync(process.execPath,
      [runner, 'd1', 'execute', 'mingshi-planning-db', '--remote', ...args],
      { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 180_000 })).stdout;
  } catch (error) {
    throw Object.assign(new Error('Wrangler D1 执行失败'), { retryable: transient(error) });
  }
}

async function retryRemote(work) {
  for (let attempt = 0; ; attempt++) {
    try { return await work(); }
    catch (error) {
      if (!error.retryable || attempt === 4) throw error;
      await delay(1000 * 2 ** attempt);
    }
  }
}

async function sqlRows(runner, command) {
  const output = await wranglerD1(runner, ['--command', command, '--json']);
  const result = JSON.parse(output);
  check(result.length === 1 && result[0].success && Array.isArray(result[0].results), 'D1 校验查询未成功');
  return result[0].results;
}

const identity = {
  knowledge_base: ['kb_id', 'node_id', 'subject_key'],
  question_bank: ['q_id', 'manual_node_id', 'stage', 'subject_key']
};

function identityDigest(rows, columns) {
  return sha256(rows.map(row => JSON.stringify(columns.map(column => row[column])) + '\n').join(''));
}

function verifyBackupProof(db, proof) {
  for (const [table, columns] of Object.entries(identity)) {
    const rows = db.prepare('SELECT ' + columns.join(',') + ' FROM ' + table + ' ORDER BY 1').all();
    check(identityDigest(rows, columns) === proof.identity_relation_sha256?.[table], '快照标识与恢复证明不符 ' + table);
  }
}

async function verifyRemoteIdentity(runner, proof, originalIds, expectedNew, requireAllAdditions = false) {
  for (const [table, columns] of Object.entries(identity)) {
    const id = columns[0];
    const rows = [];
    let after = '';
    for (;;) {
      const selection = 'SELECT ' + columns.join(',') + ' FROM ' + table +
        ' WHERE ' + id + ' > ' + sqlText(after) + ' ORDER BY ' + id + ' LIMIT 2000';
      const chunk = await retryRemote(() => sqlRows(runner, selection));
      rows.push(...chunk);
      if (chunk.length < 2000) break;
      after = chunk.at(-1)[id];
    }
    const base = table === 'knowledge_base' ? rows.filter(row => originalIds.has(row.kb_id)) : rows;
    check(identityDigest(base, columns) === proof.identity_relation_sha256[table], '生产既有 ID 或关联发生变化 ' + table);
    if (table === 'knowledge_base') {
      const additions = rows.filter(row => !originalIds.has(row.kb_id));
      check(additions.every(row => {
        const expected = expectedNew.get(row.kb_id);
        return expected?.nodeId === row.node_id && expected.subjectKey === row.subject_key;
      }), '生产存在清单之外的新增卡或关联');
      if (requireAllAdditions) check(additions.length === expectedNew.size, '生产新增卡数未完成');
    }
  }
}

async function publishKnowledgeBatches(state, plan, snapshot, proof, runner) {
  check(plan.complete, '仅可生产写入已通过全量复核的教材和卡片');
  check(runner, '指定本地已安装 Wrangler 的 JavaScript 入口 KB_WRANGLER_ENTRY');
  const originalIds = new Set(snapshot.cards.keys());
  const additions = new Map(plan.entries.filter(row => !row.original).map(row => [row.id, { ...row.entry, nodeId: row.nodeId }]));
  const expected = new Map(plan.entries.map(row => [row.id, row]));
  await verifyRemoteIdentity(runner, proof, originalIds, additions);
  for (const migration of ['20261223_knowledge_textbook_tree.sql', '20261223_knowledge_card_supplements.sql']) {
    await retryRemote(() => wranglerD1(runner, ['--file', 'migrations/' + migration, '--yes']));
  }
  await runKnowledgeBatches(state, {
    async writeBatch(batch) {
      const path = join(OUTPUT, state.checksum, batch.filename);
      check(sha256(await readFile(path)) === batch.sha256, 'SQL 批次校验码不一致');
      await wranglerD1(runner, ['--file', path, '--yes']);
    },
    async verifyBatch(batch) {
      const rows = await sqlRows(runner,
        'SELECT s.kb_id,s.textbook_ref,s.source_url,s.svg_diagram,s.study_guide_json,s.review_status,s.mother_q_id,' +
        'k.subject_key,k.node_id,p.section_id,sec.title AS section_title,c.chapter_id,c.title AS chapter_title,' +
        'b.book_id,b.title AS book_title,b.edition,b.stage FROM knowledge_card_supplements s ' +
        'JOIN knowledge_base k USING(kb_id) JOIN knowledge_card_placements p USING(kb_id) ' +
        'JOIN knowledge_textbook_sections sec USING(section_id) JOIN knowledge_textbook_chapters c USING(chapter_id) ' +
        'JOIN knowledge_textbook_books b USING(book_id) WHERE s.kb_id IN (' + batch.cardIds.map(sqlText).join(',') + ')');
      for (const row of rows) {
        const match = expected.get(row.kb_id);
        const { section } = match;
        check(row.stage === match.entry.stage && row.subject_key === match.entry.subjectKey && row.node_id === match.nodeId
          && row.section_id === section.sectionId && row.section_title === section.title
          && row.chapter_id === section.chapterId && row.chapter_title === section.chapterTitle
          && row.book_id === section.bookId && row.book_title === section.bookTitle && row.edition === section.edition
          && row.textbook_ref === match.supplement.textbookRef && row.source_url === match.supplement.sourceUrl
          && row.svg_diagram === match.supplement.svgDiagram && row.study_guide_json === JSON.stringify(match.supplement.studyGuide)
          && !row.mother_q_id && row.review_status === 'approved', '生产已存在不同的教材卡片内容 ' + row.kb_id);
      }
      return rows.length === batch.cardIds.length;
    }
  });
  await verifyRemoteIdentity(runner, proof, originalIds, additions, true);
}

async function main() {
  const [snapshotPath, packPath, backupVerification, mode] = process.argv.slice(2);
  check(!mode || ['--apply','--prepare-partial'].includes(mode), '未知批处理模式');
  if (!snapshotPath) throw new TypeError('Usage: node scripts/kb-jiaocaibang-complete.mjs <restored.sqlite> [reviewed-pack.json restore-verification.json [--apply|--prepare-partial]]');
  const db = new DatabaseSync(resolve(snapshotPath), { readOnly: true });
  try {
    const snapshot = loadSnapshot(db);
    const audit = auditKnowledgeSnapshot(db, snapshot);
    await atomicWrite('.wrangler/kb-jiaocaibang-audit.json', JSON.stringify(audit, null, 2) + '\n');
    if (!packPath) {
      const saved = await readCheckpoint(CHECKPOINT);
      if (!saved || saved.status === 'awaiting_authored_curriculum') await atomicWrite(CHECKPOINT, JSON.stringify({ status: 'awaiting_authored_curriculum', auditedCardCount: audit.knowledgeCards,
        preparedCardIds: [], preparedSections: [], appliedCardIds: [], appliedSections: [], audit }, null, 2) + '\n');
      console.log(JSON.stringify(audit, null, 2));
      return;
    }
    check(Boolean(backupVerification), '准备批次前须提供完成恢复校验的备份记录');
    const proof = JSON.parse(await readFile(backupVerification, 'utf8'));
    check(proof.quick_check === 'ok' && proof.foreign_key_errors === 0
      && proof.restored_counts?.question_bank === audit.bankQuestions && proof.restored_counts?.knowledge_base === audit.knowledgeCards,
    '备份恢复校验与当前快照不一致');
    verifyBackupProof(db, proof);
    const raw = await readFile(packPath, 'utf8');
    const pack = JSON.parse(raw);
    const plan = await preflightKnowledgePack(db, pack, snapshot, { partial: mode === '--prepare-partial' });
    if (!plan.approved) {
      const previous = await readCheckpoint(CHECKPOINT);
      check(!previous?.appliedBatches?.length, '有已运行的生产批次，请使用原审核清单继续');
      await atomicWrite(CHECKPOINT, JSON.stringify({ status: 'quality_gate_blocked', preparedCardIds: [], preparedSections: [],
        appliedCardIds: [], appliedSections: [], errors: plan.errors, remainingCardIds: plan.remainingCardIds,
        remainingSections: plan.remainingSections }, null, 2) + '\n');
      console.log(JSON.stringify({ approved: false, errorCount: plan.errors.length, errors: plan.errors.slice(0, 20) }, null, 2));
      process.exitCode = 2;
      return;
    }
    const state = await prepareKnowledgeBatches(plan, { checksum: sha256(raw) });
    if (mode === '--apply') await publishKnowledgeBatches(state, plan, snapshot, proof, process.env.KB_WRANGLER_ENTRY);
    console.log(JSON.stringify({ approved: true, preparedCardCount: state.preparedCardIds.length,
      complete: plan.complete, remainingCardCount: plan.remainingCardIds.length, missingLanes: plan.missingLanes,
      preparedSectionCount: state.preparedSections.length, batches: state.batches.length }));
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
