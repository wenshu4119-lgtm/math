import { unzipSync } from './vendor/fflate.mjs';

export const DEEPTUTOR_MAX_ATTACHMENTS = 5;
export const DEEPTUTOR_MAX_FILE_BYTES = 8 * 1024 * 1024;
export const DEEPTUTOR_MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const DEEPTUTOR_MAX_HARD_PAGES = 80;
export const DEEPTUTOR_LISTENING_NOTICE = '已按规范自动跳过听力部分，为您讲解笔试题目';

const MAX_DOCUMENT_PAGES = 60;
const MAX_DOCUMENT_CHARS = 60_000;
const MAX_OFFICE_ENTRIES = 2_000;
const MAX_OFFICE_XML = 6 * 1024 * 1024;
const MAX_OFFICE_PART = 3 * 1024 * 1024;
const IMAGE_TYPES = Object.freeze({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' });
const DOCUMENT_TYPES = Object.freeze({
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
});
const OFFICE_PART = /^(?:word\/document\.xml|docProps\/app\.xml|ppt\/(?:slides\/slide\d+\.xml|slides\/_rels\/slide\d+\.xml\.rels|notesSlides\/notesSlide\d+\.xml))$/;
const PDF_SCAN_NOTICE = '这份 PDF 可提取的文字过少，可能是扫描件或图片版。请将对应题目截图后上传。';
const TEXT_LIMIT_NOTICE = '附件内容较长，已提取前 60 页或前 6 万字。可将后续题目分段上传。';
const utf8 = new TextDecoder('utf-8', { fatal: true });
const textDecoder = new TextDecoder();

export class DeepTutorAttachmentError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'DeepTutorAttachmentError';
    this.status = status;
    this.code = code;
  }
}

function invalidDocument(kind) {
  return new DeepTutorAttachmentError(422, 'invalid_attachment', `无法读取这份 ${kind.toUpperCase()} 文件。请确认文件可以正常打开，再另存一份或截图上传。`);
}

function officeEntries(bytes, kind) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const endMin = Math.max(0, bytes.length - 65_557);
  let end = bytes.length - 22;
  for (; end >= endMin; end--) {
    if (view.getUint32(end, true) === 0x06054b50 && end + 22 + view.getUint16(end + 20, true) === bytes.length) break;
  }
  if (end < endMin || view.getUint32(end + 4, true) !== 0 || (end >= 20 && view.getUint32(end - 20, true) === 0x07064b50)) {
    throw invalidDocument(kind);
  }

  const count = view.getUint16(end + 10, true);
  const centralLength = view.getUint32(end + 12, true);
  let cursor = view.getUint32(end + 16, true);
  if (count > MAX_OFFICE_ENTRIES || count !== view.getUint16(end + 8, true) || cursor + centralLength !== end) {
    throw invalidDocument(kind);
  }

  const selected = new Map();
  let selectedBytes = 0;
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50) throw invalidDocument(kind);
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const packedSize = view.getUint32(cursor + 20, true);
    const size = view.getUint32(cursor + 24, true);
    const nameSize = view.getUint16(cursor + 28, true);
    const extraSize = view.getUint16(cursor + 30, true);
    const commentSize = view.getUint16(cursor + 32, true);
    const local = view.getUint32(cursor + 42, true);
    const nameStart = cursor + 46;
    cursor = nameStart + nameSize + extraSize + commentSize;
    if (cursor > end) throw invalidDocument(kind);
    const name = textDecoder.decode(bytes.subarray(nameStart, nameStart + nameSize));
    if (!OFFICE_PART.test(name)) continue;
    if (selected.has(name) || (flags & 1) || ![0, 8].includes(method) || local + 30 > end || view.getUint32(local, true) !== 0x04034b50) {
      throw invalidDocument(kind);
    }
    const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (dataStart + packedSize > end || (method === 0 && packedSize !== size) || view.getUint16(local + 8, true) !== method) {
      throw invalidDocument(kind);
    }
    selectedBytes += size;
    if (size > MAX_OFFICE_PART || selectedBytes > MAX_OFFICE_XML) {
      throw new DeepTutorAttachmentError(413, 'attachment_content_too_large', '附件解压后的文字内容太大。请拆分文件后重新上传。');
    }
    selected.set(name, { size, packedSize, method });
  }
  if (cursor !== end) throw invalidDocument(kind);

  const extracted = unzipSync(bytes.subarray(0, end + 22), { filter: ({ name, size, originalSize, compression }) => {
    const entry = selected.get(name);
    return entry?.size === originalSize && entry.packedSize === size && entry.method === compression;
  } });
  const entries = new Map();
  for (const [name, { size }] of selected) {
    if (extracted[name]?.byteLength !== size) throw invalidDocument(kind);
    entries.set(name, utf8.decode(extracted[name]));
  }
  return entries;
}

const xmlEntities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function xmlText(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, key) => {
    if (Object.hasOwn(xmlEntities, key)) return xmlEntities[key];
    const point = key[1]?.toLowerCase() === 'x' ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
    return point >= 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : entity;
  });
}

function cleanDocumentText(value) {
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function officeText(xml) {
  if (/<!DOCTYPE\b/i.test(xml)) return '';
  const pieces = [];
  let inText = false;
  for (const [token, closing, name, selfClosing] of xml.matchAll(/<!--[\s\S]*?-->|<\?[^>]*\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)(?:[\w.-]+:)?([\w.-]+)\b(?:"[^"]*"|'[^']*'|[^>"'])*?(\/?)>|[^<]+/g)) {
    // The text-run tags are common to WordprocessingML and DrawingML.
    if (token.startsWith('<!--') || token.startsWith('<?')) continue;
    if (token.startsWith('<![CDATA[')) {
      if (inText) pieces.push(token.slice(9, -3));
      continue;
    }
    if (!token.startsWith('<')) {
      if (inText) pieces.push(xmlText(token));
      continue;
    }
    if (name === 't') inText = !closing && !selfClosing;
    if (!closing && name === 'tab') pieces.push('\t');
    if ((!closing && ['br', 'lastRenderedPageBreak'].includes(name)) || (closing && name === 'tr')) pieces.push('\n');
    if (closing && name === 'p') pieces.push('\n');
    if (closing && name === 'tc') {
      if (pieces.at(-1) === '\n') pieces.pop();
      pieces.push('\t');
    }
  }
  return cleanDocumentText(pieces.join(''));
}

function docxDocument(entries) {
  const document = entries.get('word/document.xml');
  if (!document) throw invalidDocument('docx');
  const metadata = entries.get('docProps/app.xml') || '';
  const metadataCount = Number(metadata.match(/<(?:[\w.-]+:)?Pages\s*>(\d+)<\//)?.[1]);
  const breaks = document.match(/<(?:[\w.-]+:)?br\b[^>]*\btype\s*=\s*["']page["'][^>]*\/>/g)?.length || 0;
  // DOCX flows across pages at render time. Stored metadata or explicit breaks give an estimate.
  return { text: officeText(document), pageCount: metadataCount || (breaks ? breaks + 1 : null) };
}

function notesForSlide(entries, slide) {
  const relationships = entries.get(`ppt/slides/_rels/slide${slide}.xml.rels`);
  let notesPath = `ppt/notesSlides/notesSlide${slide}.xml`;
  if (relationships !== undefined) {
    notesPath = '';
    for (const [relationship] of relationships.matchAll(/<(?:[\w.-]+:)?Relationship\b[^>]*>/g)) {
      if (!/\bType\s*=\s*["'][^"']+\/notesSlide["']/.test(relationship)) continue;
      if (/\bTargetMode\s*=\s*["']External["']/i.test(relationship)) continue;
      const number = relationship.match(/\bTarget\s*=\s*["'](?:\.\.\/|\/ppt\/)notesSlides\/notesSlide(\d+)\.xml["']/)?.[1];
      if (number) notesPath = `ppt/notesSlides/notesSlide${number}.xml`;
      break;
    }
  }
  const notes = entries.get(notesPath) || '';
  const shapes = [...notes.matchAll(/<(?:[\w.-]+:)?sp\b[\s\S]*?<\/(?:[\w.-]+:)?sp\s*>/g)].map(([shape]) => shape);
  return shapes.length ? shapes.filter((shape) => {
    const placeholder = shape.match(/<(?:[\w.-]+:)?ph\b[^>]*\btype\s*=\s*["']([^"']+)["']/)?.[1];
    return !placeholder || placeholder === 'body';
  }).map(officeText).filter(Boolean).join('\n') : officeText(notes);
}

function pptxDocument(entries) {
  const slides = [...entries.keys()].map((name) => name.match(/^ppt\/slides\/slide(\d+)\.xml$/))
    .filter(Boolean).sort((first, second) => Number(first[1]) - Number(second[1]));
  if (!slides.length) throw invalidDocument('pptx');
  if (slides.length > DEEPTUTOR_MAX_HARD_PAGES) {
    throw new DeepTutorAttachmentError(413, 'attachment_pages_too_many', `单个 PPTX 文档最多 ${DEEPTUTOR_MAX_HARD_PAGES} 页，请拆分后上传。`);
  }
  const text = slides.slice(0, MAX_DOCUMENT_PAGES).map(([name, number], index) => {
    const content = officeText(entries.get(name));
    const notes = notesForSlide(entries, number);
    return content || notes ? [`[第 ${index + 1} 张幻灯片]`, content, notes && `备注\n${notes}`].filter(Boolean).join('\n') : '';
  }).filter(Boolean).join('\n\n');
  return { text, pageCount: slides.length };
}

async function pdfPageText(page) {
  const reader = page.streamTextContent().getReader();
  const output = [];
  let previous;
  let length = 0;
  try {
    while (length < MAX_DOCUMENT_CHARS) {
      const { done, value } = await reader.read();
      if (done) return cleanDocumentText(output.join(''));
      for (const item of value.items) {
        if (typeof item.str !== 'string') continue;
        const y = item.transform?.[5];
        if (previous !== undefined && Math.abs(previous - y) > Math.max(2, (item.height || 0) / 2)) output.push('\n');
        output.push(item.str + (item.hasEOL ? '\n' : ''));
        length += item.str.length + 1;
        previous = item.hasEOL ? undefined : y;
        if (length >= MAX_DOCUMENT_CHARS) break;
      }
    }
    await reader.cancel();
    return cleanDocumentText(output.join(''));
  } finally {
    reader.releaseLock();
  }
}

class BundledCMapReader {
  async fetch({ name }) {
    const { pdfCMaps } = await import('./vendor/pdfjs-cmaps.mjs');
    if (!Object.hasOwn(pdfCMaps, name)) throw new Error('Unsupported built-in PDF character map.');
    return { cMapData: Uint8Array.from(atob(pdfCMaps[name]), (character) => character.charCodeAt(0)), isCompressed: true };
  }
}

async function pdfDocument(bytes) {
  const { getDocument } = await import('./vendor/unpdf-pdfjs.mjs');
  const reading = getDocument({
    data: bytes,
    CMapReaderFactory: BundledCMapReader,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    useWasm: false,
    maxImageSize: 16_777_216,
    stopAtErrors: true,
    verbosity: 0,
  });
  try {
    const pdf = await reading.promise;
    if (pdf.numPages > DEEPTUTOR_MAX_HARD_PAGES) {
      throw new DeepTutorAttachmentError(413, 'attachment_pages_too_many', `单个 PDF 文档最多 ${DEEPTUTOR_MAX_HARD_PAGES} 页，请拆分后上传。`);
    }
    const pages = [];
    let characters = 0;
    let emptyPages = 0;
    let extractedPages = 0;
    for (let number = 1; number <= Math.min(pdf.numPages, MAX_DOCUMENT_PAGES) && characters < MAX_DOCUMENT_CHARS; number++) {
      const page = await pdf.getPage(number);
      const content = await pdfPageText(page);
      page.cleanup();
      extractedPages++;
      characters += content.replace(/\s/g, '').length;
      if (content) pages.push(`[第 ${number} 页]\n${content}`);
      else emptyPages++;
    }
    if (characters < 8 || (characters < 24 && emptyPages > 0)) {
      return { pageCount: pdf.numPages, text: '', warning: PDF_SCAN_NOTICE };
    }
    return {
      pageCount: pdf.numPages,
      text: pages.join('\n\n'),
      warning: emptyPages ? `有 ${emptyPages} 页未提取到文字。请将这些页的对应题目截图后上传。` : '',
      truncated: extractedPages < pdf.numPages || characters >= MAX_DOCUMENT_CHARS,
    };
  } catch (error) {
    if (error?.name === 'PasswordException') throw new DeepTutorAttachmentError(422, 'protected_pdf', '这份 PDF 有密码保护。请上传已解锁的副本或题目截图。');
    throw error;
  } finally {
    await reading.destroy();
  }
}

const SECTION_PREFIX = /^(?:[（(【\[]\s*)?(?:(?:第\s*(?:[一二三四五六七八九十ivx\d]+)\s*(?:部分|大题|节|章|单元)\s*[:：.．、-]?|[一二三四五六七八九十ivx\d]+\s*[.．、:：)]|(?:part|section|unit)\s+(?:[ivxlcdm]+|\d+|[a-z])(?=\s|[:：.．、-])\s*[:：.．、-]?)\s*)?(?:[（(【\[]\s*)?/iu;
const LISTENING_HEADER = /^(?:英语\s*)?听\s*力(?:理解|测试|试题|部分|原文|材料|录音|答题|练习|答案)?(?:$|\s|[（(【\[）)】\]、.．。:：，,（(共题满])|^listening(?:\s+comprehension|\s+test|\s+section|\s+skills|\s+questions?|\s+transcripts?|\s+texts?|\s+materials?|\s+practice)?(?:$|\s|[（(【\[）)】\].．:：-])/iu;
const LISTENING_PROMPT = /^(?:听下面|听录音|听对话|听短文|根据录音|listen\s+to\s+(?:the|each)|you\s+(?:will|are going to)\s+hear\b|for\s+the\s+listening\s+section\b)/iu;
const WRITTEN_HEADER = /^(?:阅\s*读(?:理解|填空|表达)?|语言(?:知识|运用)|英语知识运用|完形填空|语法填空|词汇(?:运用|填空)?|书面表达|写作|短文改错|七选五|翻译|reading(?:\s+comprehension)?|use\s+of\s+english|language\s+use|grammar(?:\s+and\s+vocabulary)?|cloze(?:\s+test)?|writing|translation|error\s+correction)\s*(?:$|[（(【\[）)】\]、.．。:：，,-]|共\s*\d)/iu;

export function filterEnglishListening(value, { english = false } = {}) {
  const lines = String(value || '').replace(/\r\n?/g, '\n').split('\n');
  let skip = false;
  let listeningSkipped = false;
  const output = [];
  for (const line of lines) {
    const normalized = line.normalize('NFKC').trim().replace(SECTION_PREFIX, '');
    if ((normalized.length < 160 && LISTENING_HEADER.test(normalized)) || (english && LISTENING_PROMPT.test(normalized))) {
      listeningSkipped = skip = true;
      continue;
    }
    if (skip && normalized.length < 100 && WRITTEN_HEADER.test(normalized)) skip = false;
    if (!skip) output.push(line);
  }
  const filtered = output.join('\n').replace(/(^|\n)\[第 \d+ (?:页|张幻灯片)\]\s*(?=\[第 \d+ |$)/g, '$1');
  return { text: cleanDocumentText(filtered), listeningSkipped };
}

function validImage(bytes, mimeType) {
  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === 'image/png') return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
  const header = textDecoder.decode(bytes.subarray(0, 12));
  return header.startsWith('RIFF') && header.endsWith('WEBP');
}

export async function parseDeepTutorAttachment(file, { english = false } = {}) {
  const name = String(file?.name || '').split(/[/\\]/).pop().replace(/[\u0000-\u001f\u007f]/g, '').trim();
  const extension = name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (extension === 'doc' || extension === 'ppt') {
    throw new DeepTutorAttachmentError(415, 'legacy_office_attachment', `请将旧版 .${extension} 文件另存为 .${extension}x 后上传，也可以直接上传题目截图。`);
  }
  const imageMime = IMAGE_TYPES[extension];
  const mimeType = imageMime || DOCUMENT_TYPES[extension];
  const kind = imageMime ? 'image' : extension;
  if (!mimeType || typeof file?.arrayBuffer !== 'function' || !(file.size > 0)) {
    throw new DeepTutorAttachmentError(415, 'unsupported_attachment', '请选择 JPG、PNG、WebP 图片，或 PDF、DOCX、PPTX 文档。');
  }
  if (file.size > DEEPTUTOR_MAX_FILE_BYTES) throw new DeepTutorAttachmentError(413, 'attachment_too_large', '单个文件最多 8 MB。请压缩或拆分后上传。');
  const meta = { kind, name: name.slice(0, 180), mimeType, size: file.size, pageCount: null, text: '', warning: '', listeningSkipped: false };
  if (imageMime) {
    if (file.size > DEEPTUTOR_MAX_IMAGE_BYTES) throw new DeepTutorAttachmentError(413, 'attachment_too_large', '单张图片最多 4 MB。请压缩后上传。');
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!validImage(header, mimeType)) throw new DeepTutorAttachmentError(422, 'invalid_image', '图片内容与文件格式不符。请重新导出为 JPG、PNG 或 WebP 后上传。');
    return meta;
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let document;
    if (kind === 'pdf') {
      if (!textDecoder.decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw invalidDocument(kind);
      document = await pdfDocument(bytes);
    } else {
      const entries = officeEntries(bytes, kind);
      document = kind === 'docx' ? docxDocument(entries) : pptxDocument(entries);
    }
    const { text, listeningSkipped } = filterEnglishListening(document.text, { english });
    const longDocument = document.truncated || (kind === 'pptx' && document.pageCount > MAX_DOCUMENT_PAGES) || text.length > MAX_DOCUMENT_CHARS;
    return {
      ...meta,
      pageCount: document.pageCount,
      text: text.slice(0, MAX_DOCUMENT_CHARS),
      warning: [document.warning, longDocument && TEXT_LIMIT_NOTICE, listeningSkipped && DEEPTUTOR_LISTENING_NOTICE,
        !document.text && !document.warning && '附件未提取到可讲解的文字。请上传对应题目的截图。'].filter(Boolean).join(' '),
      listeningSkipped,
    };
  } catch (error) {
    if (error instanceof DeepTutorAttachmentError) throw error;
    throw invalidDocument(kind);
  }
}
