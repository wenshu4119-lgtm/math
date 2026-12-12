import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { SUBJECT_CN_ITEMS } from '../scripts/art-compendium/subject_cn.mjs';
import { buildEnglishItems } from '../scripts/art-compendium/english-items.mjs';
import { examSample } from './helpers/exam-samples.mjs';
import { SUBJECT_HIST_ITEMS } from '../scripts/art-compendium/subject_hist.mjs';
import { SUBJECT_POLITICS_ITEMS } from '../scripts/art-compendium/subject_politics.mjs';
import { SUBJECT_GEO_ITEMS } from '../scripts/art-compendium/subject_geo.mjs';
import {
  parseRichTokens,
  renderBlankText
} from '../scripts/art-compendium/compendium-docx.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SUBJECT_EN_ITEMS = buildEnglishItems([
  ...examSample('senior_english_full_bank.json'), ...examSample('senior_english_expansion_vocab.json')
]);

const ROOT = path.resolve(__dirname, '..');

function extractStoredZipEntries(buf) {
  // Parse ZIP local/central directory entries (STORE method=0 built by docx-builder.mjs)
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocdPos = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  assert.ok(eocdPos >= 0, 'EOCD signature missing');
  const cdOffset = view.getUint32(eocdPos + 16, true);
  const totalEntries = view.getUint16(eocdPos + 10, true);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map();
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    assert.equal(view.getUint32(pos, true), 0x02014b50, 'CD header mismatch');
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOff = view.getUint32(pos + 42, true);
    const name = decoder.decode(buf.subarray(pos + 46, pos + 46 + nameLen));
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    entries.set(name, decoder.decode(buf.subarray(dataStart, dataStart + compSize)));
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

test('五科核心必背合集 870 条结构、排除听力与零违规词校验', () => {
  assert.equal(SUBJECT_CN_ITEMS.length, 180);
  assert.equal(SUBJECT_EN_ITEMS.length, 220);
  assert.equal(SUBJECT_HIST_ITEMS.length, 160);
  assert.equal(SUBJECT_POLITICS_ITEMS.length, 160);
  assert.equal(SUBJECT_GEO_ITEMS.length, 150);

  const all = [
    ...SUBJECT_CN_ITEMS,
    ...SUBJECT_EN_ITEMS,
    ...SUBJECT_HIST_ITEMS,
    ...SUBJECT_POLITICS_ITEMS,
    ...SUBJECT_GEO_ITEMS
  ];
  assert.equal(all.length, 870);

  const codes = new Set();
  for (const it of all) {
    assert.ok(!codes.has(it.code), `duplicate code ${it.code}`);
    codes.add(it.code);
    assert.ok(it.textbookRef && it.memoryTip);
    const tokens = parseRichTokens(it.richText);
    assert.ok(tokens.some(t => t.bold && t.text.trim()), `${it.code} missing **...** highlight`);
    const blank = renderBlankText(it.richText);
    assert.equal(blank.includes('**'), false, `${it.code} residual ** in blank`);
    assert.ok(blank.includes('______'), `${it.code} missing underscore blank`);
    assert.equal(/\u517c\u804c/.test(JSON.stringify(it)), false, `${it.code} contains prohibited wording`);
    if (it.subjectKey === 'en') {
      assert.equal(/听力/.test(`${it.title}${it.richText}`), false, `${it.code} mentions listening`);
    }
  }
});

test('完整背诵版与挖空默写版 .docx 二进制结构、编号 1:1 对齐、页眉与勾选栏校验', () => {
  const fullPath = path.join(ROOT, 'tests', 'fixtures', 'word-exports', '艺考生五科核心必背合集（完整背诵版）.docx');
  const blankPath = path.join(ROOT, 'tests', 'fixtures', 'word-exports', '艺考生五科核心必背合集（挖空默写版）.docx');
  assert.ok(fs.existsSync(fullPath), 'full docx missing');
  assert.ok(fs.existsSync(blankPath), 'blank docx missing');

  const fullBuf = fs.readFileSync(fullPath);
  const blankBuf = fs.readFileSync(blankPath);
  assert.equal(fullBuf.subarray(0, 2).toString('ascii'), 'PK');
  assert.equal(blankBuf.subarray(0, 2).toString('ascii'), 'PK');

  const fullZip = extractStoredZipEntries(fullBuf);
  const blankZip = extractStoredZipEntries(blankBuf);

  assert.ok(fullZip.has('word/document.xml'));
  assert.ok(blankZip.has('word/document.xml'));
  assert.ok(blankZip.has('word/header1.xml'), 'blank docx missing running page header');

  const headerXml = blankZip.get('word/header1.xml');
  assert.ok(headerXml.includes('日期') && headerXml.includes('过关率') && headerXml.includes('签字'));
  assert.equal(/\u517c\u804c/.test(headerXml), false);

  const fullDocXml = fullZip.get('word/document.xml');
  const blankDocXml = blankZip.get('word/document.xml');
  assert.equal(/\u517c\u804c/.test(fullDocXml), false);
  assert.equal(/\u517c\u804c/.test(blankDocXml), false);
  assert.equal(blankDocXml.includes('**'), false, 'blank docx has unreplaced ** markers');

  // Verify exact 1:1 alignment of all 870 body entry codes across both editions
  const codeRe = /(?:语文|英语|历史|政治|地理)-\d{3}/g;
  const fullBodyCodes = (fullDocXml.match(codeRe) || []).slice(-870);
  const blankBodyCodes = (blankDocXml.match(codeRe) || []).slice(-870);
  assert.equal(new Set(fullBodyCodes).size, 870);
  assert.equal(new Set(blankBodyCodes).size, 870);
  assert.equal(fullBodyCodes.length, 870);
  assert.deepEqual(fullBodyCodes, blankBodyCodes);

  // Blank edition must include check boxes (1 in callout guide + 870 per-item rows = 871) and blanks for all items
  assert.equal((blankDocXml.match(/\[ \] 已过关/g) || []).length, 871);
  assert.equal((blankDocXml.match(/\[ \] 需重背/g) || []).length, 871);
  assert.ok(fullDocXml.includes('<w:b/>'));
  assert.ok(blankDocXml.includes('______'));
});
