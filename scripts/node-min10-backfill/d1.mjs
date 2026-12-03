import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const directory = fileURLToPath(new URL('./', import.meta.url));
const workspace = fileURLToPath(new URL('../../', import.meta.url));
export const database = 'mingshi-planning-db';
export const subjects = {
  senior_math: 'math', senior_english: 'en', senior_chinese: 'cn',
  senior_history: 'hist', senior_politics: 'politics', senior_geography: 'geo',
  senior_physics: 'phys', senior_chemistry: 'chem', senior_biology: 'bio'
};
export const quote = value => value == null ? 'NULL' :
  typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "''")}'`;
export const namespace = 'min10_bf_';

function wranglerEntry() {
  if (process.env.MIN10_WRANGLER_JS) return process.env.MIN10_WRANGLER_JS;
  const local = join(workspace, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  if (existsSync(local)) return local;
  if (process.env.LOCALAPPDATA) {
    const cache = join(process.env.LOCALAPPDATA, 'npm-cache', '_npx');
    if (existsSync(cache)) {
      const cached = readdirSync(cache).map(key => join(cache, key, 'node_modules', 'wrangler', 'bin', 'wrangler.js'))
        .find(existsSync);
      if (cached) return cached;
    }
  }
  throw new Error('Set MIN10_WRANGLER_JS to the Wrangler CLI entry point.');
}

export function remote(flag, input) {
  if (!['--command', '--file'].includes(flag)) throw new Error('Invalid D1 execution argument');
  const command = [wranglerEntry(), 'd1', 'execute', database, '--remote', '--json', flag, input];
  let output;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      output = execFileSync(process.execPath, command, {
        cwd: workspace, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 180_000,
        env: { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' }
      });
      break;
    } catch (error) {
      const serverOutput = `${error.stdout ?? ''}\n${error.stderr ?? ''}`;
      if (attempt === 2 || !/D1 DB is overloaded|\[code: 7429\]/i.test(serverOutput)) throw error;
      const delay = 12_000 + 6_000 * attempt;
      console.warn(`D1 overload, retrying in ${delay / 1000} seconds`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,delay);
    }
  }
  const jsonStart = output.search(/^\s*\[\s*\{/m);
  if (jsonStart < 0) throw new Error('Wrangler did not return JSON');
  const result = JSON.parse(output.slice(jsonStart));
  if (!Array.isArray(result) || !result.length || result.some(item => item.success !== true)) {
    throw new Error('D1 returned an unsuccessful result');
  }
  return result;
}

const isPresent = column => `length(trim(COALESCE(${column},''), char(9)||char(10)||char(13)||' ')) > 0`;

export function usable(alias = 'q') {
  return `COALESCE(${alias}.review_status,'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
    AND (${alias}.subject_key <> 'politics' OR ${alias}.review_status = 'approved')
    AND ${isPresent(`${alias}.stem_text`)} AND ${isPresent(`${alias}.answer_text`)} AND ${isPresent(`${alias}.analysis_text`)}
    AND NOT (${alias}.subject_key = 'en' AND (${listening(alias)}))`;
}

export function listening(alias) {
  return `${alias}.question_type LIKE '%听力%' OR lower(${alias}.question_type) LIKE '%listening%'
    OR COALESCE(${alias}.manual_node_id,'') GLOB 'senior_en_c26*'
    OR ${isPresent(`${alias}.listening_audio_url`)} OR ${isPresent(`${alias}.listening_script`)}`;
}

export function terminal(alias = 'n') {
  // Some production catalogs store only the leaf rows, with virtual parent IDs.
  return `NOT EXISTS (SELECT 1 FROM manual_nodes child
    WHERE child.stage = ${alias}.stage AND child.subject_key = ${alias}.subject_key AND child.parent_id = ${alias}.node_id)`;
}

export function writtenNode(alias = 'n') {
  return `NOT (${alias}.subject_key = 'en' AND (${alias}.node_id GLOB 'senior_en_c26*' OR ${alias}.title LIKE '%听力%'))`;
}

export function banned(alias = 'q') {
  const fields = ['stem_text','options_json','answer_text','analysis_text','diagram_svg','source_file_name',
    'en_study_json','cn_study_json','hist_study_json','politics_study_json','math_study_json','junior_study_json',
    'image_url','listening_audio_url','listening_script','paper_year','paper_region'];
  return `instr(${fields.map(field => `COALESCE(${alias}.${field},'')`).join(" || char(10) || ")}, char(20860,32844)) > 0`;
}

export function blankAnalysis(alias = 'q') {
  return `NOT (${isPresent(`${alias}.analysis_text`)})`;
}
