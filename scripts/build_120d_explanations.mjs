import { createHash, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { appendFile, mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify, parseArgs } from 'node:util';
import { resolveWranglerBin } from './lib/wrangler-bin.mjs';
import { art120dCorpusCandidates, normalizeArt120dSubject, prepareArt120dKnowledge, selectArt120dLinks } from '../src/art-120d-knowledge.mjs';
import { validateArt120dDetail, validateGeneratedArt120dDetail } from '../src/art-120d-explanations.mjs';
import { ART_120D_EXPLANATION_BUILD_LAST_DAY, ART_120D_EXPLANATION_BUILD_PATH } from '../src/art-120d-explanation-build.mjs';

const database = 'mingshi-planning-db';
const project = fileURLToPath(new URL('../', import.meta.url));
const corpusFile = 'art120d-corpus-actual.json';
const linksFile = 'art120d-link-upserts.sql';
const journalFile = 'art120d-generation.ndjson';
const productionBuildUrl = 'https://mrxu.uk' + ART_120D_EXPLANATION_BUILD_PATH;
const validQuestionId = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,150}$/u.test(value);
const generationStatuses = new Set(['ready', 'pending', 'unavailable']);
const circuitErrors = /auth|permission|quota|insufficient|budget|billing|rate_limit|provider_unavailable|service_unavailable|invalid_build_grant/iu;
const retryableD1Error = /7429|overloaded|gateway timeout|service unavailable|ECONNRESET|ETIMEDOUT/iu;
const retryableBuildError = new Set(['build_unavailable', 'build_transport_failed']);
const query = promisify(execFile);
const sourceQueries = {
  questions: 'SELECT question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,images,solution_images,grading_mode,source FROM art_120d_questions ORDER BY question_id',
  artCards: 'SELECT item_id,subject_key,day_index,sequence,volume,chapter,teacher_recite_content FROM art_100d_items ORDER BY item_id',
  legacyCards: 'SELECT kb_id,subject_key,node_id,title,plain_definition,formula_or_template FROM knowledge_base ORDER BY kb_id',
  guides: `SELECT g.section_id,b.stage,b.subject_key,b.title AS book,c.title AS chapter,s.title,g.review_status,
    json_extract(g.lesson_json,'$.overview') AS overview,
    (SELECT group_concat(json_extract(topic.value,'$.title'),' | ') FROM json_each(g.lesson_json,'$.topics') topic) AS topics
    FROM knowledge_textbook_lesson_guides g JOIN knowledge_textbook_sections s USING(section_id)
    JOIN knowledge_textbook_chapters c USING(chapter_id) JOIN knowledge_textbook_books b USING(book_id)
    ORDER BY g.section_id`
};
const sourceCounts = `SELECT (SELECT count(*) FROM art_120d_questions) AS questions,
  (SELECT count(*) FROM art_100d_items) AS artCards, (SELECT count(*) FROM knowledge_base) AS legacyCards,
  (SELECT count(*) FROM knowledge_textbook_lesson_guides) AS guides`;

async function runD1Command(sql, action, retry = false) {
  const args = [resolveWranglerBin(project), 'd1', 'execute', database, '--remote', '--json', '--command', sql];
  const delays = retry ? [0, 4000, 12000] : [0];
  for (const [attempt, delay] of delays.entries()) {
    if (delay) await sleep(delay);
    let stdout;
    try {
      ({ stdout } = await query(process.execPath,args,{ cwd: project, maxBuffer: 32 * 1024 * 1024 }));
    } catch (error) {
      const diagnostic = [error.code, error.stdout, error.stderr].join(' ');
      if (attempt + 1 < delays.length && retryableD1Error.test(diagnostic)) continue;
      throw new Error('Wrangler production ' + action + ' failed (' + error.code + '). Check Wrangler login and D1 access.');
    }
    const [response] = JSON.parse(stdout);
    if (!response?.success || !Array.isArray(response.results)) throw new Error('Invalid D1 ' + action + ' receipt');
    return response;
  }
}

async function d1Select(sql) {
  const response = await runD1Command(sql, 'read', true);
  if (response.meta?.changed_db) throw new Error('The corpus export must be read-only');
  return response.results;
}

async function atomicWrite(path, bytes) {
  const temporary = path + '.pending-' + process.pid;
  await writeFile(temporary, bytes, { encoding: 'utf8', flag: 'wx' });
  try {
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

async function exportCorpus(workDir) {
  const [before] = await d1Select(sourceCounts);
  const output = {};
  const pageSize = 320;
  for (const [table, sql] of Object.entries(sourceQueries)) {
    output[table] = [];
    for (let skip = 0; skip < before[table]; skip += pageSize * 4) {
      const offsets = Array.from({ length: 4 }, (_, i) => skip + i * pageSize).filter(offset => offset < before[table]);
      const pages = await Promise.all(offsets.map(offset => d1Select(sql + ' LIMIT ' + pageSize + ' OFFSET ' + offset)));
      output[table].push(...pages.flat());
    }
    if (output[table].length !== before[table]) throw new Error('Corpus changed mid-export: ' + table);
    console.log(JSON.stringify({ source: table, count: output[table].length }));
  }
  const [after] = await d1Select(sourceCounts);
  if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Corpus counts changed during export; please rerun');
  await atomicWrite(join(workDir,corpusFile),JSON.stringify(output));
}

const quote = value => "'" + String(value).replaceAll("'","''") + "'";
const selectedHash = ids => createHash('sha256').update(ids.join('\n')).digest('hex');

export function buildArt120dLinkSql(corpus) {
  const prepared = prepareArt120dKnowledge(art120dCorpusCandidates(corpus));
  const stats = {};
  const known = new Set();
  const statements = [];
  for (const q of corpus.questions) {
    if (!validQuestionId(q.question_id) || known.has(q.question_id)) throw new Error('Malformed or duplicate export question ID');
    known.add(q.question_id);
    const counts = stats[q.subject_key] ??= { questions: 0, cardMatches: 0, guideMatches: 0 };
    const {linked_cards,linked_guides} = selectArt120dLinks(q,prepared);
    counts.questions++;
    if (linked_cards.length) counts.cardMatches++;
    if (linked_guides.length) counts.guideMatches++;
    statements.push('INSERT INTO art_120d_explanations (question_id,linked_cards_json,linked_guides_json) VALUES (' +
      [q.question_id,JSON.stringify(linked_cards),JSON.stringify(linked_guides)].map(quote).join(',') + ') ' +
      'ON CONFLICT(question_id) DO UPDATE SET linked_cards_json=excluded.linked_cards_json,linked_guides_json=excluded.linked_guides_json;');
  }
  return { stats, statements, questionDigest: selectedHash([...known].sort()) };
}

async function loadCorpus(workDir) {
  const source = JSON.parse(await readFile(join(workDir,corpusFile),'utf8'));
  if (!['questions','artCards','legacyCards','guides'].every(key => Array.isArray(source[key])) || !source.questions.length) {
    throw new Error('Corpus file is incomplete; run export');
  }
  return source;
}

function regionWords(lines, box) {
  const [left,top,right,bottom] = box;
  return (Array.isArray(lines) ? lines : []).map(line => {
    const words = Array.isArray(line) ? line : [];
    const inside = words.filter(word => Array.isArray(word) && typeof word[4] === 'string' &&
      (word[0] + word[2])/2 >= left && (word[0] + word[2])/2 <= right &&
      (word[1] + word[3])/2 >= top && (word[1] + word[3])/2 <= bottom);
    return inside.map(word => word[4]).join(' ').replace(/(?<=\p{Script=Han}) (?=\p{Script=Han})/gu,'');
  }).filter(Boolean).join('\n');
}

async function enrichMatchedQuestionText(corpus) {
  const pages = new Map();
  const root = join(project,'parsed_output');
  const loadPage = (subject,page) => {
    const key = subject + '/' + page;
    if (!pages.has(key)) {
      const suffix = String(page).padStart(4,'0') + '.json';
      const path = subject === 'geo' ? join(root,'geo_120d_ocr','geo-' + suffix) :
        join(root,'art_120d_windows_ocr',subject + '-question-' + suffix);
      pages.set(key,readFile(path,'utf8').then(raw => JSON.parse(raw.replace(/^\uFEFF/u,''))).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      }));
    }
    return pages.get(key);
  };
  let usedOcr = 0;
  for (const q of corpus.questions) {
    const source = typeof q.source === 'string' ? JSON.parse(q.source) : q.source ?? {};
    const file = source.file ?? source.pdf;
    if (!/^(?:biology|chemistry|cn|en|geo|hist|math|physics|politics)$/u.test(q.subject_key) || !file) continue;
    const coords = source.question_regions ?? source.question_regions_normalized?.map(([page,...box]) => ({page,box}));
    if (!Array.isArray(coords)) continue;
    const chunks = [];
    for (const region of coords.slice(0,8)) {
      if (!Number.isInteger(region.page) || region.page < 1 || region.page > 999 ||
        !Array.isArray(region.box) || region.box.length !== 4 || !region.box.every(value => Number.isFinite(value) && value >= 0 && value <= 1)) continue;
      const page = await loadPage(q.subject_key,region.page);
      if (page?.file?.normalize('NFC') !== file.normalize('NFC')) continue;
      chunks.push(regionWords(page.words,region.box));
    }
    const text = chunks.join('\n').trim();
    if (text) {
      usedOcr++;
      q.sourceReviewText = text.slice(0,2200);
    }
  }
  return usedOcr;
}

async function saveLinks(workDir,corpus) {
  const supportedByCropOcr = await enrichMatchedQuestionText(corpus);
  const {stats,statements,questionDigest} = buildArt120dLinkSql(corpus);
  const sql = join(workDir,linksFile);
  await atomicWrite(sql,statements.join('\n') + '\n');
  const receipt = { total: statements.length, questionDigest, supportedByCropOcr, stats, sql };
  await atomicWrite(join(workDir,'art120d-link-receipt.json'),JSON.stringify(receipt,null,2) + '\n');
  console.log(JSON.stringify(receipt));
}

export function parseArt120dCheckpoint(raw) {
  const prior = new Map();
  const lines = raw.split('\n');
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;
    let entry;
    try { entry = JSON.parse(line); }
    catch (error) {
      if (index === lines.length - 1) break;
      throw error;
    }
    if (!validQuestionId(entry?.questionId) || !generationStatuses.has(entry?.status)) throw new Error('Malformed generation checkpoint');
    prior.set(entry.questionId,entry);
  }
  return prior;
}

async function loadCheckpoint(path) {
  try {
    const original = await readFile(path,'utf8');
    const parsed = parseArt120dCheckpoint(original);
    if (original && !original.endsWith('\n')) {
      await atomicWrite(path,[...parsed.values()].map(entry => JSON.stringify(entry) + '\n').join(''));
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') return new Map();
    throw error;
  }
}

function positiveInteger(value,fallback,min,max,label) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new Error(label + ' must be an integer from ' + min + ' to ' + max);
  return number;
}

export function chooseArt120dGeneration(corpus, {dayStart=1, dayEnd=15, subject=[], questionIds=[]} = {}) {
  const wanted = new Set(questionIds);
  const subjects = new Set(subject.map(normalizeArt120dSubject));
  const eligible = corpus.questions.filter(q => (!wanted.size || wanted.has(q.question_id)) &&
    (!subjects.size || subjects.has(normalizeArt120dSubject(q.subject_key))) && q.day_index >= dayStart && q.day_index <= dayEnd);
  if (wanted.size && eligible.length !== wanted.size) throw new Error('Requested question(s) not found within the selected subjects/days');
  return eligible.sort((left,right) => left.day_index-right.day_index || left.sequence-right.sequence ||
    (left.question_id < right.question_id ? -1 : left.question_id > right.question_id ? 1 : 0)).map(q => q.question_id);
}

export function auditArt120dCoverage(corpus, selected, rows) {
  const questions = new Map(corpus.questions.map(question => [question.question_id, question]));
  const details = new Map(rows.map(row => [row.question_id, row]));
  const candidates = art120dCorpusCandidates(corpus);
  const linksByType = Object.fromEntries(Object.entries(candidates).map(([type, links]) =>
    [type, new Map(links.map(link => [link.id, normalizeArt120dSubject(link.subject)]))]));
  const counts = () => ({questions:0, ready:0, cardMatches:0, artCardMatches:0, legacyCardMatches:0, guideMatches:0});
  const totals = counts();
  const subjects = {};
  const days = {};
  const missing = [];
  const flags = [];
  for (const id of selected) {
    const question = questions.get(id);
    const row = details.get(id);
    const subject = normalizeArt120dSubject(question.subject_key);
    const scope = [totals, subjects[question.subject_key] ??= counts(),
      days[question.day_index] ??= counts()];
    const validation = row?.detail_analysis_json ? validateArt120dDetail(row.detail_analysis_json) : null;
    if (!validation?.ok) missing.push(id);
    if (validation?.ok) {
      const strict = validateGeneratedArt120dDetail(validation.value, question);
      if (!strict.ok) flags.push({id, reasons:strict.reasons});
    } else if (validation) {
      flags.push({id, reasons:validation.reasons});
    }
    for (const target of scope) {
      target.questions++;
      target.ready += Number(validation?.ok === true);
    }
    for (const [type, field, stat] of [['cards','linked_cards_json','cardMatches'],['guides','linked_guides_json','guideMatches']]) {
      let links;
      try { links = JSON.parse(row?.[field] ?? '[]'); } catch { links = null; }
      if (!Array.isArray(links) || links.length > 2 || links.some(link => typeof link?.title !== 'string' ||
        !link.title.trim() || linksByType[type].get(link.id) !== subject) ||
        new Set(links.map(link => link.id)).size !== links.length) {
        flags.push({id, reasons:['invalid_' + field]});
      } else if (links.length) {
        for (const target of scope) {
          target[stat]++;
          if (type === 'cards') {
            target.artCardMatches += Number(links.some(link => link.id.startsWith('art-100d:')));
            target.legacyCardMatches += Number(links.some(link => link.id.startsWith('legacy:')));
          }
        }
      }
    }
  }
  return {totals, subjects, days, missing, flags};
}

async function auditProductionCoverage(workDir, corpus, values) {
  const dayStart = positiveInteger(values['day-start'],1,1,120,'--day-start');
  const dayEnd = positiveInteger(values['day-end'],Math.max(15,dayStart),dayStart,120,'--day-end');
  const selected = chooseArt120dGeneration(corpus, {dayStart, dayEnd, subject:values.subject, questionIds:values['question-id']});
  if (!selected.length) throw new Error('No questions match the selection');
  const rows = [];
  for (let index = 0; index < selected.length; index += 100) {
    rows.push(...await d1Select(`SELECT question_id,detail_analysis_json,linked_cards_json,linked_guides_json
      FROM art_120d_explanations WHERE question_id IN (${selected.slice(index,index+100).map(quote).join(',')})`));
  }
  const receipt = auditArt120dCoverage(corpus, selected, rows);
  await atomicWrite(join(workDir, 'art120d-coverage-audit.json'), JSON.stringify(receipt,null,2) + '\n');
  const {totals, subjects, days, missing, flags} = receipt;
  console.log(JSON.stringify({totals, subjects, days, missing:missing.length, flagged:flags.length}));
  if (missing.length || flags.length) process.exitCode = 2;
}

const SAFE_ERROR = /^[a-z][a-z0-9_-]{1,70}$/i;
const errorCode = value => typeof value === 'string' && SAFE_ERROR.test(value) ? value : undefined;

async function sendBuild(url,token,questionIds) {
  let response;
  try {
    response = await fetch(url, { method:'POST', headers: {'content-type':'application/json',authorization:'Bearer ' + token},
      body:JSON.stringify({questionIds}),redirect:'error',signal:AbortSignal.timeout(150_000) });
  } catch {
    return { circuit:'build_transport_failed', results:questionIds.map(questionId => ({questionId,status:'pending',error:'build_transport_failed'})) };
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = errorCode(body.error) ?? `build_http_${response.status}`;
    const breaker = [401,403,429,503].includes(response.status) || circuitErrors.test(error);
    return { circuit:breaker ? error : null, results:questionIds.map(questionId => ({questionId,status:'pending',error})) };
  }
  const received = new Map(Array.isArray(body.results) ? body.results.map(entry => [entry.questionId,entry]) : []);
  const results = questionIds.map(questionId => {
    const entry = received.get(questionId);
    const valid = generationStatuses.has(entry?.status);
    return { questionId,status:valid ? entry.status : 'pending',error:valid ? errorCode(entry.error) : 'invalid_build_response' };
  });
  return { circuit:results.find(result => circuitErrors.test(result.error ?? ''))?.error ?? null, results };
}

async function lockJournal(workDir) {
  const lockPath = join(workDir,journalFile + '.lock');
  for (let pass=0;pass<2;pass++) {
    try {
      const lock = await open(lockPath,'wx');
      await lock.writeFile(String(process.pid));
      await lock.close();
      return () => rm(lockPath,{force:true});
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const pid = Number(await readFile(lockPath,'utf8'));
      if (!Number.isInteger(pid) || pid <= 0) throw new Error('Generation checkpoint is in use');
      try { process.kill(pid,0); }
      catch (probeError) {
        if (probeError.code === 'ESRCH') {
          await rm(lockPath,{force:true});
          continue;
        }
      }
      throw new Error('Generation checkpoint is in use');
    }
  }
  throw new Error('Generation checkpoint is in use');
}

async function provisionBuildGrant() {
  const token = randomBytes(32).toString('base64url');
  const digest = createHash('sha256').update(token).digest('hex');
  const release = async () => {
    await runD1Command('DELETE FROM art_120d_explanation_build_grant WHERE id=1 AND token_sha256=' + quote(digest), 'grant revocation', true);
  };
  try {
    const grant = await runD1Command(`INSERT INTO art_120d_explanation_build_grant (id,token_sha256,expires_at)
      VALUES (1,${quote(digest)},unixepoch()+7200)
      ON CONFLICT(id) DO UPDATE SET token_sha256=excluded.token_sha256,expires_at=excluded.expires_at
      WHERE art_120d_explanation_build_grant.expires_at<=unixepoch()`, 'grant creation');
    if (grant.meta?.changes !== 1) throw new Error('Another 120-day production build grant is active');
    return { token, release };
  } catch (error) {
    await release().catch(() => {});
    throw error;
  }
}

async function runGeneration(workDir, corpus, values) {
  const target = values['generate-url'] ?? (values['grant-remote'] ? productionBuildUrl : null);
  if (!target) throw new Error('Supply --generate-url or use --grant-remote for production');
  const url = new URL(target);
  const loopback = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password ||
    url.search || url.hash || !url.pathname.endsWith('/explanation-build')) throw new Error('Use the HTTPS explanation-build endpoint');
  let token = process.env.ART_120D_BUILD_TOKEN?.trim();
  if (values['grant-remote'] && (url.href !== productionBuildUrl || token)) {
    throw new Error('--grant-remote is for the production endpoint and cannot be combined with a supplied grant');
  }
  if (!token && !values['grant-remote']) throw new Error('Supply ART_120D_BUILD_TOKEN or use --grant-remote for production');
  const dayStart = positiveInteger(values['day-start'],1,1,120,'--day-start');
  const dayEnd = positiveInteger(values['day-end'],Math.max(15,dayStart),dayStart,120,'--day-end');
  if (url.href === productionBuildUrl && dayEnd > ART_120D_EXPLANATION_BUILD_LAST_DAY) {
    throw new Error('The production build grant is scoped to Day 1–' + ART_120D_EXPLANATION_BUILD_LAST_DAY);
  }
  const concurrency = positiveInteger(values.concurrency,5,1,12,'--concurrency');
  const batchSize = positiveInteger(values['batch-size'],1,1,3,'--batch-size');
  const limit = positiveInteger(values.limit,Infinity,1,4500,'--limit');
  const maxRequests = positiveInteger(values['max-requests'],Infinity,1,4500,'--max-requests');
  const selected = chooseArt120dGeneration(corpus, { dayStart,dayEnd,subject:values.subject,questionIds:values['question-id'] });
  if (!selected.length) throw new Error('No questions match the selection');
  const releaseLock = await lockJournal(workDir);
  let grant;
  try {
    const journal = join(workDir,journalFile);
    const prior = await loadCheckpoint(journal);
    if (values['grant-remote']) {
      const cached = new Set((await d1Select(`SELECT q.question_id FROM art_120d_questions q
        JOIN art_120d_explanations e USING(question_id)
        WHERE q.day_index BETWEEN ${dayStart} AND ${dayEnd} AND e.detail_analysis_json IS NOT NULL`))
        .map(row => row.question_id));
      for (const questionId of selected) {
        if (cached.has(questionId)) prior.set(questionId, { questionId, status: 'ready' });
        else if (prior.get(questionId)?.status === 'ready') prior.delete(questionId);
      }
    }
    const pending = selected.filter(id => prior.get(id)?.status !== 'ready' &&
      (values['retry-unavailable'] || prior.get(id)?.status !== 'unavailable')).slice(0,limit);
    const requests = Array.from({length:Math.ceil(pending.length / batchSize)},(_,index) => pending.slice(index * batchSize,(index+1)*batchSize)).slice(0,maxRequests);
    if (requests.length && values['grant-remote']) {
      grant = await provisionBuildGrant();
      token = grant.token;
    }
    let cursor = 0;
    let attempts = 0;
    let stopped = null;
    let recentFailures = 0;
    let append = Promise.resolve();
    console.log(JSON.stringify({ selected:selected.length, ready:selected.length - selected.filter(id => prior.get(id)?.status !== 'ready').length,
      queued:requests.flat().length, requestCount:requests.length, concurrency, batchSize, selectionDigest:selectedHash(selected) }));
    async function work() {
      while (!stopped && cursor < requests.length) {
        const ids = requests[cursor++];
        let response = await sendBuild(url,token,ids);
        for (const delay of [5000, 12000]) {
          if (stopped || !retryableBuildError.has(response.circuit)) break;
          await sleep(delay);
          if (stopped) break;
          response = await sendBuild(url,token,ids);
        }
        const { results, circuit } = response;
        const now = new Date().toISOString();
        if (circuit && !stopped) stopped = circuit;
        recentFailures = results.some(result => result.status === 'ready') ? 0 : recentFailures + 1;
        if (recentFailures >= Math.max(6,concurrency*2) && !stopped) stopped = 'repeated_unresolved_results';
        for (const result of results) prior.set(result.questionId,result);
        append = append.then(() => appendFile(journal,results.map(row => JSON.stringify({ ...row,at:now }) + '\n').join(''),'utf8'));
        await append;
        attempts++;
        if (attempts % 10 === 0) console.log(JSON.stringify({requestsCompleted:attempts,ready:selected.filter(id => prior.get(id)?.status === 'ready').length}));
      }
    }
    await Promise.all(Array.from({length:Math.min(concurrency,requests.length)},work));
    const statusCounts = { ready:0, pending:0, unavailable:0, unattempted:0 };
    for (const id of selected) statusCounts[prior.get(id)?.status ?? 'unattempted']++;
    const receipt = { selected:selected.length, requestsCompleted:attempts, statusCounts, stopped };
    await atomicWrite(join(workDir,'art120d-generation-receipt.json'),JSON.stringify(receipt,null,2) + '\n');
    console.log(JSON.stringify(receipt));
    if (stopped) process.exitCode = 2;
  } finally {
    try {
      await grant?.release();
    } finally {
      await releaseLock();
    }
  }
}

const options = {
  'work-dir': { type:'string' }, 'generate-url': { type:'string' },
  'grant-remote': { type:'boolean' },
  'day-start': { type:'string' }, 'day-end': { type:'string' }, subject: { type:'string',multiple:true },
  'question-id': { type:'string',multiple:true }, limit: { type:'string' },
  'max-requests': { type:'string' }, concurrency: { type:'string' }, 'batch-size': { type:'string' },
  'retry-unavailable': { type:'boolean' },
};
async function main(args) {
  const {values,positionals} = parseArgs({args,options,strict:true,allowPositionals:true});
  const [action] = positionals;
  if (positionals.length !== 1 || !['export','match','generate','audit'].includes(action) || !values['work-dir']) {
    throw new Error('Usage: node scripts/build_120d_explanations.mjs export|match|generate|audit --work-dir <private working directory>');
  }
  const workDir = resolve(values['work-dir']);
  await mkdir(workDir,{recursive:true});
  if (action === 'export') return exportCorpus(workDir);
  const corpus = await loadCorpus(workDir);
  if (action === 'audit') return auditProductionCoverage(workDir, corpus, values);
  return action === 'match' ? saveLinks(workDir,corpus) : runGeneration(workDir,corpus,values);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
