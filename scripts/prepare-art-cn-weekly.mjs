import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { cnSupplementSlots } from '../src/art-gaokao-weekly-pool.mjs';

const [destination, catalogPath, ...inputFiles] = process.argv.slice(2);
if (!destination || !catalogPath || !inputFiles.length) {
  throw new Error('Usage: node scripts/prepare-art-cn-weekly.mjs OUTPUT_DIR MANUAL_NODES_JSON SOURCE_JSON...');
}

const readJson = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const digest = value => createHash('sha256').update(value).digest('hex');
const quoted = value => "'" + String(value).replaceAll("'", "''") + "'";
const tuple = entries => '(' + entries.map(quoted).join(',') + ')';
const sectionKeys = ['cn-classical', 'cn-language'];
const catalog = await readJson(catalogPath);
const rows = catalog[0]?.results || catalog;
const nodes = new Map(rows.map(row => [row.node_id, row]));
const groups = new Map();
const pictures = new Map();

function text(value, label) {
  if (typeof value !== 'string' || !value.trim() || /(?:^|\n)\s*(?:【(?:参考)?答案】|(?:标准|参考)?答案\s*[：:]|【(?:答案)?解析】|(?:答案)?解析\s*[：:])/.test(value) && label !== 'explanation') {
    throw new Error('Missing or mixed source field ' + label);
  }
  return value.trim();
}

async function imageReferences(images, sourceFile) {
  const output = [];
  for (const image of images || []) {
    const path = resolve(dirname(sourceFile), typeof image === 'string' ? image : image.path);
    const bytes = await readFile(path);
    if (bytes.length < 20 || bytes.length > 1_000_000 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('Invalid or oversized WebP ' + path);
    }
    const hash = digest(bytes);
    if (typeof image === 'object' && image.sha256 && image.sha256 !== hash) throw new Error('Image fingerprint changed ' + path);
    const key = 'art-cn-weekly/' + hash + '.webp';
    pictures.set(key, path);
    output.push(key);
  }
  return output;
}

async function normalizeGroup(group, sourceFile) {
  const edition = group.edition || 'national-i-format';
  const slots = cnSupplementSlots(group.section, edition);
  const source = typeof group.source === 'string' ? { label:group.source, files:group.sourceFiles } : group.source;
  if (!slots || !Array.isArray(group.questions) || group.questions.length !== slots.length ||
      !source || typeof source !== 'object' || Array.isArray(source) || !Object.keys(source).length) {
    throw new Error('Unrecognized edition, incomplete question group, or missing provenance');
  }
  const material = text(group.material, 'material');
  const sourceImages = await imageReferences(group.materialImages, sourceFile);
  const indexed = new Set();
  const items = await Promise.all(group.questions.map(async (question, index) => {
    const { kind } = slots[index];
    const nodeIds = Array.isArray(question.nodeIds) ? [...new Set(question.nodeIds)] : [];
    if (!nodeIds.length || nodeIds.some(id => !nodes.has(id)) || question.kind !== kind) throw new Error(`Invalid subject, node, or kind in item ${index + 1}`);
    const stem = text(question.stem, 'stem');
    let explanation = text(question.explanation, 'explanation');
    const originalPoints = question.points ?? question.sourcePoints ?? source.sourcePoints?.[index];
    if (typeof originalPoints === 'number' && originalPoints !== slots[index].points) {
      if (group.section !== 'cn-classical' || index !== 4 || originalPoints !== 3 || slots[index].points !== 5) {
        throw new Error(`Item ${index + 1} does not match the declared scoring format`);
      }
      explanation += '\n本小题原卷为 3 分，周考按 5 分折算。对照原评分细则核分后，按同一得分比例换算。';
    }
    const answer = text(Array.isArray(question.answer) ? question.answer.join(kind === 'subjective' ? '\n' : '') : question.answer, 'answer');
    const choices = (question.choices || []).map(choice => {
      const labeled = typeof choice === 'string' ? /^\s*([A-Z])[.．、]\s*(.+)$/s.exec(choice) : null;
      return { key:text(labeled?.[1] || choice.key, 'choice key'), text:text(labeled?.[2] || choice.text, 'choice text') };
    });
    if (kind === 'single' || kind === 'multiple') {
      const keys = new Set(choices.map(choice => choice.key));
      const expected = kind === 'multiple' ? 3 : 1;
      if (keys.size < (kind === 'multiple' ? 4 : 2) || keys.size !== choices.length ||
          choices.some(choice => !/^[A-Z]$/.test(choice.key)) || new Set(answer).size !== expected ||
          answer.length !== expected || [...answer].some(key => !keys.has(key))) throw new Error(`Invalid options or answer for item ${index + 1}`);
    } else if (choices.length) throw new Error(`Unexpected options on written item ${index + 1}`);
    const imageIndexes = question.imageIndexes || [];
    if (!Array.isArray(imageIndexes) || imageIndexes.some(i => !Number.isInteger(i) || !sourceImages[i])) throw new Error('Invalid question illustration reference');
    imageIndexes.forEach(i => indexed.add(i));
    const images = [...imageIndexes.map(i=>sourceImages[i]), ...await imageReferences(question.images, sourceFile)];
    return { number:String(question.originalNumber || question.number || index + 1), kind, stem, choices, answer, explanation, images, nodeIds,
      ...(typeof originalPoints === 'number' ? { sourcePoints:originalPoints } : {}) };
  }));
  const materialImages = sourceImages.filter((_, index) => !indexed.has(index));
  const fingerprint = digest(JSON.stringify({ section:group.section, material, materialImages,
    items:items.map(({ kind, stem, choices, answer, images }) => ({ kind, stem, choices, answer, images })) }));
  return { groupId:'cnw_' + fingerprint.slice(0,24), section:group.section, edition, fingerprint,
    source, material, materialImages, items,
    order:Math.min(...items.flatMap(item=>item.nodeIds.map(id=>Number(nodes.get(id).sort_order) || 0))) };
}

for (const sourceFile of inputFiles) {
  const data = await readJson(sourceFile);
  if (!Array.isArray(data.groups) || !data.groups.length) throw new Error('Empty source input ' + sourceFile);
  for (const entry of data.groups) {
    try {
      const group = await normalizeGroup(entry, sourceFile);
      if (groups.has(group.groupId)) throw new Error('Duplicate material/question group');
      groups.set(group.groupId, group);
    } catch (error) {
      throw new Error(`${sourceFile} (${entry.section}): ${error.message}`, { cause:error });
    }
  }
}

const sorted = [...groups.values()].sort((a, b) => a.order - b.order || a.groupId.localeCompare(b.groupId));
const classicalCount = sorted.filter(group => group.section === 'cn-classical').length;
const weeks = [];
for (let week = 1; week <= 20; week++) {
  const sections = Object.fromEntries(sectionKeys.map(section => {
    const available = sorted.filter(group => group.section === section);
    if (!available.length) throw new Error('No verified source for ' + section);
    const block = section === 'cn-language' ? Math.floor((week - 1) / Math.max(1, classicalCount)) : 0;
    const start = (week - 1 + block) % available.length;
    return [section, available.slice(start).concat(available.slice(0,start)).map(group=>group.groupId)];
  }));
  weeks.push({ week, sections });
}

const groupRows = sorted.map(group => tuple([group.groupId, group.section, group.edition, group.fingerprint, JSON.stringify(group.source),
  group.material, JSON.stringify(group.materialImages), JSON.stringify(group.items)]));
const scheduleRows = weeks.flatMap(({ week, sections }) => sectionKeys.flatMap(section =>
  sections[section].map((id, priority) => tuple([week, id, priority]))));
const commands = `INSERT INTO art_cn_weekly_groups(group_id,section_key,edition,content_sha256,source_json,material,material_images_json,items_json) VALUES\n${groupRows.join(',\n')}\nON CONFLICT(group_id) DO NOTHING;\n` +
  `INSERT INTO art_cn_weekly_schedule(week_index,group_id,priority) VALUES\n${scheduleRows.join(',\n')}\nON CONFLICT(week_index,group_id) DO UPDATE SET priority=excluded.priority;\n`;
const evidence = { groups:sorted.map(({ groupId, section, edition, source, items }) => ({ groupId, section, edition, source,
  itemCount:items.length, nodeIds:[...new Set(items.flatMap(item=>item.nodeIds))] })), weeks,
  assets:[...pictures].map(([key,path])=>({ key,path })) };
await mkdir(destination, { recursive:true });
await Promise.all([
  writeFile(join(destination,'art_cn_weekly_import.sql'),commands),
  writeFile(join(destination,'art_cn_weekly_plan.json'),JSON.stringify(evidence,null,2)+'\n')
]);
console.log(`Prepared ${groups.size} distinct question groups, ${weeks.length} weeks, and ${pictures.size} illustrations.`);
