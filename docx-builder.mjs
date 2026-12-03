// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 零外部依赖纯 JS OpenXML (.docx) 二进制生成引擎
// 使用标准 ZIP STORE + CRC32 校验打包，原生兼容 Microsoft Word / WPS Office / LibreOffice / Google Docs。

const UTF8_ENCODER = new TextEncoder();

// 标准 IEEE 802.3 CRC32 查找表
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

export function stripInvalidXmlChars(str) {
  return String(str ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '');
}

export function escapeXml(str) {
  return stripInvalidXmlChars(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeDocxFileName(name, fallback = '铭师学习规划文档.docx') {
  const cleaned = stripInvalidXmlChars(String(name || ''))
    .replace(/[\\/:*?"<>|\r\n\t]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  let base = cleaned || fallback;
  if (!base.toLowerCase().endsWith('.docx')) base += '.docx';
  if (base.length > 120) {
    base = base.slice(0, 115) + '.docx';
  }
  return base;
}

// 将 LaTeX/KaTeX 数学公式清洗为 Word/WPS 中可直接清晰阅读的标准 Unicode 文本
export function formatMathToDocxText(raw) {
  let s = stripInvalidXmlChars(String(raw ?? ''));
  if (!s) return '';

  // 先处理常见 HTML 换行与空格实体
  s = s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');

  // 去掉 LaTeX 定界符 $$ / $ / \( \) / \[ \]
  s = s
    .replace(/\\\[([\s\S]*?)\\\]/g, '$1')
    .replace(/\\\(([\s\S]*?)\\\)/g, '$1')
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$\n]+?)\$/g, '$1')
    .replace(/\$/g, '');

  // 环境与间距清理
  s = s
    .replace(/\\begin\{aligned\*?\}|\\end\{aligned\*?\}/g, '')
    .replace(/\\begin\{array\}(\{[^}]*\})?|\\end\{array\}/g, '')
    .replace(/\\begin\{cases\}/g, '{ ')
    .replace(/\\end\{cases\}/g, ' }')
    .replace(/\\left\s*([(\[{|.])/g, (_, d) => (d === '.' ? '' : d))
    .replace(/\\right\s*([)\]}|.])/g, (_, d) => (d === '.' ? '' : d))
    .replace(/\\qquad/g, '  ')
    .replace(/\\quad/g, ' ')
    .replace(/\\[,;:!]/g, '')
    .replace(/\\\\/g, '\n');

  // 处理嵌套 \frac / \dfrac / \tfrac（多轮从内向外展开）
  for (let pass = 0; pass < 4; pass++) {
    const next = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num, den) => {
      const n = num.trim();
      const d = den.trim();
      const nSimple = /^[A-Za-z0-9α-ωπΔ]+$/.test(n);
      const dSimple = /^[A-Za-z0-9α-ωπΔ]+$/.test(d);
      if (nSimple && dSimple) return `${n}/${d}`;
      return `(${n})/(${d})`;
    });
    if (next === s) break;
    s = next;
  }

  // 处理根号 \sqrt[n]{x} 与 \sqrt{x}
  for (let pass = 0; pass < 3; pass++) {
    const next = s
      .replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, (_, deg, inner) => `${deg.trim()}次√(${inner.trim()})`)
      .replace(/\\sqrt\{([^{}]+)\}/g, (_, inner) => {
        const clean = inner.trim();
        return /^[A-Za-z0-9]$/.test(clean) ? `√${clean}` : `√(${clean})`;
      });
    if (next === s) break;
    s = next;
  }

  // 常见集合字母与文本包裹
  s = s
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\mathbb\{N\}/g, 'ℕ')
    .replace(/\\mathbb\{Z\}/g, 'ℤ')
    .replace(/\\mathbb\{Q\}/g, 'ℚ')
    .replace(/\\mathbb\{C\}/g, 'ℂ')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^{}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^{}]*)\}/g, '$1')
    .replace(/\\overrightarrow\{([^{}]*)\}/g, '向量$1')
    .replace(/\\vec\{([^{}]*)\}/g, '向量$1')
    .replace(/\\overline\{([^{}]*)\}/g, '$1̄')
    .replace(/\\bar\{([^{}]*)\}/g, '$1̄');

  // 数学符号与希腊字母映射
  const symbolPairs = [
    [/\\Leftrightarrow/g, '⇔'],
    [/\\Longleftrightarrow/g, '⇔'],
    [/\\iff\b/g, '⇔'],
    [/\\Rightarrow/g, '⇒'],
    [/\\Longrightarrow/g, '⇒'],
    [/\\implies\b/g, '⇒'],
    [/\\Leftarrow/g, '⇐'],
    [/\\impliedby\b/g, '⇐'],
    [/\\leftrightarrow/g, '↔'],
    [/\\rightarrow|\\to\b/g, '→'],
    [/\\leftarrow/g, '←'],
    [/\\mapsto/g, '↦'],
    [/\\cdots|\\ldots|\\dots/g, '…'],
    [/\\complement/g, '∁'],
    [/\\nsubseteq/g, '⊈'],
    [/\\land\b|\\wedge\b/g, '∧'],
    [/\\lor\b|\\vee\b/g, '∨'],
    [/\\neg\b|\\lnot\b/g, '¬'],
    [/\\mid\b/g, '|'],
    [/\\leq|\\le\b/g, '≤'],
    [/\\geq|\\ge\b/g, '≥'],
    [/\\neq|\\ne\b/g, '≠'],
    [/\\approx/g, '≈'],
    [/\\equiv/g, '≡'],
    [/\\sim/g, '∼'],
    [/\\cong/g, '≌'],
    [/\\pm/g, '±'],
    [/\\mp/g, '∓'],
    [/\\times/g, '×'],
    [/\\div/g, '÷'],
    [/\\cdot/g, '·'],
    [/\\bullet/g, '•'],
    [/\\circ/g, '°'],
    [/\\infty/g, '∞'],
    [/\\notin/g, '∉'],
    [/\\in\b/g, '∈'],
    [/\\subseteq/g, '⊆'],
    [/\\subset/g, '⊂'],
    [/\\supseteq/g, '⊇'],
    [/\\supset/g, '⊃'],
    [/\\cup/g, '∪'],
    [/\\cap/g, '∩'],
    [/\\varnothing|\\emptyset/g, '∅'],
    [/\\forall/g, '∀'],
    [/\\exists/g, '∃'],
    [/\\perp/g, '⊥'],
    [/\\parallel/g, '∥'],
    [/\\angle/g, '∠'],
    [/\\triangle/g, '△'],
    [/\\because/g, '∵'],
    [/\\therefore/g, '∴'],
    [/\\sum/g, '∑'],
    [/\\prod/g, '∏'],
    [/\\int/g, '∫'],
    [/\\partial/g, '∂'],
    [/\\Delta/g, 'Δ'],
    [/\\Sigma/g, 'Σ'],
    [/\\Omega/g, 'Ω'],
    [/\\Pi/g, 'Π'],
    [/\\alpha/g, 'α'],
    [/\\beta/g, 'β'],
    [/\\gamma/g, 'γ'],
    [/\\delta/g, 'δ'],
    [/\\varepsilon|\\epsilon/g, 'ε'],
    [/\\zeta/g, 'ζ'],
    [/\\eta/g, 'η'],
    [/\\theta|\\vartheta/g, 'θ'],
    [/\\lambda/g, 'λ'],
    [/\\mu/g, 'μ'],
    [/\\xi/g, 'ξ'],
    [/\\pi/g, 'π'],
    [/\\rho/g, 'ρ'],
    [/\\sigma/g, 'σ'],
    [/\\tau/g, 'τ'],
    [/\\varphi|\\phi/g, 'φ'],
    [/\\omega/g, 'ω'],
    [/\\\{/g, '{'],
    [/\\\}/g, '}'],
    [/\\%/g, '%'],
    [/\\&/g, '&'],
    [/\\_/g, '_']
  ];
  for (const [re, rep] of symbolPairs) {
    s = s.replace(re, rep);
  }

  // 初等函数名脱壳
  s = s.replace(/\\(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|ln|lg|log|lim|max|min|sup|inf|exp|det|gcd)\b/g, '$1');

  // 常见上下标 Unicode 化
  const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', 'n': 'ⁿ', 'i': 'ⁱ' };
  const SUB_MAP = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', 'n': 'ₙ', 'i': 'ᵢ', 'k': 'ₖ', 'm': 'ₘ', 'x': 'ₓ' };

  s = s
    .replace(/\^\{\s*°\s*\}|\^°/g, '°')
    .replace(/\^\{([0-9+\-ni]+)\}/g, (_, ex) => [...ex].map(c => SUP_MAP[c] || c).join(''))
    .replace(/\^([0-9n])/g, (_, c) => SUP_MAP[c] || `^${c}`)
    .replace(/\^\{([^{}]+)\}/g, (_, ex) => `^(${ex})`)
    .replace(/_\{([0-9+\-nikmx]+)\}/g, (_, sub) => [...sub].map(c => SUB_MAP[c] || c).join(''))
    .replace(/_([0-9n])/g, (_, c) => SUB_MAP[c] || `_${c}`)
    .replace(/_\{([^{}]+)\}/g, (_, sub) => `_${sub}`);

  // 清除残留的孤立花括号外壳（注意保留集合大括号）
  s = s
    .replace(/\\([A-Za-z]+)/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return s;
}

function writeU16LE(buf, offset, val) {
  buf[offset] = val & 0xFF;
  buf[offset + 1] = (val >>> 8) & 0xFF;
}

function writeU32LE(buf, offset, val) {
  buf[offset] = val & 0xFF;
  buf[offset + 1] = (val >>> 8) & 0xFF;
  buf[offset + 2] = (val >>> 16) & 0xFF;
  buf[offset + 3] = (val >>> 24) & 0xFF;
}

// 生成零依赖标准 ZIP（STORE 方法），返回 Uint8Array
export function buildZipStore(entries = []) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  // 固定有效 DOS 时间/日期（2026-11-25 12:00:00）
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 25;

  for (const entry of entries) {
    const nameBytes = UTF8_ENCODER.encode(String(entry.name || 'file'));
    const dataBytes = entry.data instanceof Uint8Array
      ? entry.data
      : UTF8_ENCODER.encode(String(entry.data ?? ''));
    const crc = computeCrc32(dataBytes);
    const size = dataBytes.byteLength;
    const nLen = nameBytes.byteLength;

    // Local file header (30 bytes + name)
    const lfh = new Uint8Array(30 + nLen);
    writeU32LE(lfh, 0, 0x04034B50);
    writeU16LE(lfh, 4, 20);      // version needed
    writeU16LE(lfh, 6, 0x0800);  // UTF-8 filename flag
    writeU16LE(lfh, 8, 0);       // compression = STORE (0)
    writeU16LE(lfh, 10, dosTime);
    writeU16LE(lfh, 12, dosDate);
    writeU32LE(lfh, 14, crc);
    writeU32LE(lfh, 18, size);
    writeU32LE(lfh, 22, size);
    writeU16LE(lfh, 26, nLen);
    writeU16LE(lfh, 28, 0);      // extra len
    lfh.set(nameBytes, 30);

    localParts.push(lfh, dataBytes);

    // Central directory header (46 bytes + name)
    const cdh = new Uint8Array(46 + nLen);
    writeU32LE(cdh, 0, 0x02014B50);
    writeU16LE(cdh, 4, 20);      // version made by
    writeU16LE(cdh, 6, 20);      // version needed
    writeU16LE(cdh, 8, 0x0800);  // UTF-8 filename flag
    writeU16LE(cdh, 10, 0);      // compression = STORE
    writeU16LE(cdh, 12, dosTime);
    writeU16LE(cdh, 14, dosDate);
    writeU32LE(cdh, 16, crc);
    writeU32LE(cdh, 20, size);
    writeU32LE(cdh, 24, size);
    writeU16LE(cdh, 28, nLen);
    writeU16LE(cdh, 30, 0);      // extra len
    writeU16LE(cdh, 32, 0);      // comment len
    writeU16LE(cdh, 34, 0);      // disk start
    writeU16LE(cdh, 36, 0);      // internal attr
    writeU32LE(cdh, 38, 0);      // external attr
    writeU32LE(cdh, 42, offset); // relative offset of local header
    cdh.set(nameBytes, 46);

    centralParts.push(cdh);
    offset += lfh.byteLength + dataBytes.byteLength;
  }

  let cdSize = 0;
  for (const part of centralParts) cdSize += part.byteLength;

  // End of central directory (22 bytes)
  const eocd = new Uint8Array(22);
  writeU32LE(eocd, 0, 0x06054B50);
  writeU16LE(eocd, 4, 0);
  writeU16LE(eocd, 6, 0);
  writeU16LE(eocd, 8, entries.length);
  writeU16LE(eocd, 10, entries.length);
  writeU32LE(eocd, 12, cdSize);
  writeU32LE(eocd, 16, offset);
  writeU16LE(eocd, 20, 0);

  const totalBytes = offset + cdSize + eocd.byteLength;
  const out = new Uint8Array(totalBytes);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.byteLength;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.byteLength;
  }
  out.set(eocd, pos);
  return out;
}

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const DOCUMENT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:eastAsia="Microsoft YaHei" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:color w:val="1E293B"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="100" w:line="320" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:keepNext/><w:spacing w:after="140"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="000000"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="220" w:after="100" w:line="300" w:lineRule="auto"/>
      <w:pBdr>
        <w:bottom w:val="single" w:sz="8" w:space="4" w:color="1B365D"/>
      </w:pBdr>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="1B365D"/>
      <w:sz w:val="28"/>
      <w:szCs w:val="28"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="180" w:after="80" w:line="280" w:lineRule="auto"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="1E3A8A"/>
      <w:sz w:val="24"/>
      <w:szCs w:val="24"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="120" w:after="60" w:line="260" w:lineRule="auto"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="0F766E"/>
      <w:sz w:val="22"/>
      <w:szCs w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>`;

// A4 宽度 11906 twips，左右边距各 1247 twips，正文可用宽 9412 twips
const A4_CONTENT_WIDTH_TWIPS = 9412;

function buildRunXml(text, opts = {}) {
  const cleaned = opts.literalText ? stripInvalidXmlChars(text) : formatMathToDocxText(text);
  const parts = cleaned.split('\n');
  const rPrParts = ['<w:rFonts w:ascii="Calibri" w:eastAsia="Microsoft YaHei" w:hAnsi="Calibri" w:cs="Calibri"/>'];
  if (opts.bold) rPrParts.push('<w:b/>');
  if (opts.italic) rPrParts.push('<w:i/>');
  if (opts.underline) rPrParts.push('<w:u w:val="single"/>');
  if (opts.color) rPrParts.push(`<w:color w:val="${opts.color.replace('#', '')}"/>`);
  if (opts.sizeHalfPt) {
    const sz = Math.max(14, Math.min(72, Math.round(Number(opts.sizeHalfPt))));
    rPrParts.push(`<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`);
  }
  const rPr = `<w:rPr>${rPrParts.join('')}</w:rPr>`;
  const segs = [];
  parts.forEach((line, idx) => {
    if (idx > 0) segs.push('<w:br/>');
    segs.push(`<w:t xml:space="preserve">${escapeXml(line)}</w:t>`);
  });
  return `<w:r>${rPr}${segs.join('')}</w:r>`;
}

function buildParagraphXml(runs = [], opts = {}) {
  const pPrParts = [];
  if (opts.styleId) pPrParts.push(`<w:pStyle w:val="${opts.styleId}"/>`);
  if (opts.keepNext) pPrParts.push('<w:keepNext/>');
  if (opts.keepLines) pPrParts.push('<w:keepLines/>');
  if (opts.align && ['left', 'center', 'right', 'both'].includes(opts.align)) {
    pPrParts.push(`<w:jc w:val="${opts.align}"/>`);
  }
  if (opts.spaceBefore !== undefined || opts.spaceAfter !== undefined || opts.line !== undefined) {
    const sb = opts.spaceBefore !== undefined ? ` w:before="${Math.max(0, Math.round(opts.spaceBefore))}"` : '';
    const sa = opts.spaceAfter !== undefined ? ` w:after="${Math.max(0, Math.round(opts.spaceAfter))}"` : '';
    const ln = opts.line !== undefined ? ` w:line="${Math.max(200, Math.round(opts.line))}" w:lineRule="auto"` : '';
    pPrParts.push(`<w:spacing${sb}${sa}${ln}/>`);
  }
  if (opts.indentLeft) {
    pPrParts.push(`<w:ind w:left="${Math.round(opts.indentLeft)}"/>`);
  }
  if (opts.bottomBorderColor) {
    const sz = opts.bottomBorderSz || 6;
    pPrParts.push(`<w:pBdr><w:bottom w:val="single" w:sz="${sz}" w:space="4" w:color="${opts.bottomBorderColor.replace('#', '')}"/></w:pBdr>`);
  }
  if (opts.shadingFill) {
    pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shadingFill.replace('#', '')}"/>`);
  }
  const pPr = pPrParts.length ? `<w:pPr>${pPrParts.join('')}</w:pPr>` : '';
  const runsXml = runs.map(r => (typeof r === 'string' ? buildRunXml(r) : buildRunXml(r.text ?? '', r))).join('');
  return `<w:p>${pPr}${runsXml}</w:p>`;
}

const PICTURE_TYPES = {
  png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml'
};

function rasterSize(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    return { format: 'png', width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let offset = 2;
    while (offset + 8 < bytes.length) {
      if (bytes[offset] !== 255) return null;
      while (bytes[offset] === 255) offset += 1;
      const marker = bytes[offset++];
      if (marker === 0xd9 || marker === 0xda || offset + 7 >= bytes.length) return null;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > bytes.length) return null;
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7)
        || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
        return length >= 7
          ? { format: 'jpeg', width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) } : null;
      }
      offset += length;
    }
    return null;
  }
  if (bytes.length < 30 || view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57454250) return null;
  const chunk = view.getUint32(12);
  if (chunk === 0x56503858) {
    return { format: 'webp', width: (view.getUint32(24, true) & 0xffffff) + 1,
      height: (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) + 1 };
  }
  if (chunk === 0x5650384c && bytes[20] === 0x2f) {
    const packed = view.getUint32(21, true);
    return { format: 'webp', width: (packed & 0x3fff) + 1, height: ((packed >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 0x56503820 && bytes[23] === 0x9d && bytes[24] === 1 && bytes[25] === 0x2a) {
    return { format: 'webp', width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
  }
  return null;
}

function safePictureSvg(svg) {
  const value = String(svg || '').trim();
  // Generated arrows refer to a marker in their own SVG. Other CSS references stay prohibited.
  const checked = value.replace(/\bmarker-(?:start|mid|end)\s*=\s*(["'])url\(\s*#[A-Za-z_][\w.-]*\s*\)\1/gi, '');
  return value.length < 100000 && /^<svg\b[\s\S]*<\/svg>$/.test(value)
    && !/<(?:script|foreignObject|image|use|iframe|animate|set|style)\b|<!DOCTYPE|<!ENTITY|\bon[a-z]+\s*=|\bhref\s*=|\burl\s*\(/i.test(checked)
    ? value : '';
}

export class DocxDocument {
  constructor(options = {}) {
    this.blocks = [];
    this.images = [];
    this.pageHeaderText = String(options?.pageHeaderText || '').trim();
  }

  addDiagramImage({ png, svg, description = '几何示意图', keepNext = false } = {}) {
    if (typeof png !== 'string' || !/^[A-Za-z0-9+/=]{40,200000}$/.test(png)) return false;
    let raster;
    try { raster = Uint8Array.from(atob(png), char => char.charCodeAt(0)); }
    catch { return false; }
    const dimensions = rasterSize(raster);
    if (dimensions?.format !== 'png' || dimensions.width > 4000 || dimensions.height > 4000) return false;
    const svgText = String(svg || '').length < 40000 ? safePictureSvg(svg) : '';
    return this.embedPicture(raster, dimensions, description, svgText, keepNext);
  }

  addQuestionImage({ png, bytes, svg, description = '试题配图', keepNext = false } = {}) {
    if (png && this.addDiagramImage({ png, svg, description, keepNext })) return true;
    const raster = rasterSize(bytes);
    if (raster && this.embedPicture(bytes, raster, description, safePictureSvg(svg), keepNext)) return true;
    const vector = safePictureSvg(svg || (bytes ? new TextDecoder().decode(bytes) : ''));
    if (!vector) return false;
    const viewBox = vector.match(/\bviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i);
    const view = vector.slice(0, vector.indexOf('>') + 1);
    const width = Number(viewBox?.[1] || view.match(/\bwidth\s*=\s*["']([\d.]+)/i)?.[1]) || 640;
    const height = Number(viewBox?.[2] || view.match(/\bheight\s*=\s*["']([\d.]+)/i)?.[1]) || 384;
    return this.embedPicture(vector, { format: 'svg', width, height }, description, '', keepNext);
  }

  embedPicture(data, { format, width, height }, description, svgText = '', keepNext = false) {
    if (!width || !height || width > 6000 || height > 6000) return false;
    const imageNo = this.images.length + 1;
    const rasterId = `rIdFigure${imageNo}${format === 'png' ? 'Png' : 'Main'}`;
    const svgId = `rIdFigure${imageNo}Svg`;
    const emuWidth = Math.min(4200000, Math.round(2800000 * width / height));
    const emuHeight = Math.round(emuWidth * height / width);
    this.images.push({ id: rasterId, name: `figure-${imageNo}.${format}`, data });
    if (svgText) this.images.push({ id: svgId, name: `figure-${imageNo}.svg`, data: svgText });
    const alt = escapeXml(description);
    this.blocks.push(`<w:p><w:pPr>${keepNext ? '<w:keepNext/>' : ''}<w:jc w:val="center"/></w:pPr><w:r><w:drawing>
      <wp:inline><wp:extent cx="${emuWidth}" cy="${emuHeight}"/><wp:docPr id="${imageNo}" name="图 ${imageNo}" descr="${alt}"/>
        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>
          <pic:nvPicPr><pic:cNvPr id="${imageNo}" name="图 ${imageNo}"/><pic:cNvPicPr/></pic:nvPicPr>
          <pic:blipFill><a:blip r:embed="${rasterId}">${svgText || format === 'svg' ? `<a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip r:embed="${svgText ? svgId : rasterId}"/></a:ext></a:extLst>` : ''}</a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
          <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emuWidth}" cy="${emuHeight}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
        </pic:pic></a:graphicData></a:graphic>
      </wp:inline></w:drawing></w:r></w:p>`);
    return true;
  }

  addCoverBanner({ kicker = '', title = '', metaLine = '' } = {}) {
    if (kicker) {
      this.blocks.push(buildParagraphXml([{
        text: kicker,
        bold: true,
        color: 'B45309',
        sizeHalfPt: 19
      }], { align: 'center', spaceBefore: 20, spaceAfter: 60 }));
    }
    if (title) {
      this.blocks.push(buildParagraphXml([{
        text: title,
        bold: true,
        color: '1B365D',
        sizeHalfPt: 34
      }], {
        align: 'center',
        spaceBefore: 20,
        spaceAfter: 80,
        bottomBorderColor: metaLine ? '' : '1B365D',
        bottomBorderSz: 12
      }));
    }
    if (metaLine) {
      this.blocks.push(buildParagraphXml([{
        text: metaLine,
        color: '475569',
        sizeHalfPt: 19
      }], {
        align: 'center',
        spaceBefore: 20,
        spaceAfter: 140,
        bottomBorderColor: '1B365D',
        bottomBorderSz: 12
      }));
    }
    return this;
  }

  addHeading(level = 1, text = '') {
    const lvl = level === 3 ? 'Heading3' : (level === 2 ? 'Heading2' : 'Heading1');
    this.blocks.push(buildParagraphXml([{ text: String(text || '') }], { styleId: lvl }));
    return this;
  }

  addParagraph(text = '', opts = {}) {
    this.blocks.push(buildParagraphXml([{ text: String(text || ''), ...opts }], opts));
    return this;
  }

  addRichParagraph(runs = [], opts = {}) {
    this.blocks.push(buildParagraphXml(runs, opts));
    return this;
  }

  addCallout(title = '', bodyLines = [], { fill = 'F8FAFC', borderColor = '1B365D', titleColor = '1B365D' } = {}) {
    const cleanLines = (Array.isArray(bodyLines) ? bodyLines : [bodyLines])
      .map(x => String(x || '').trim())
      .filter(Boolean);
    const cellParagraphs = [];
    if (title) {
      cellParagraphs.push(buildParagraphXml([{
        text: title,
        bold: true,
        color: titleColor,
        sizeHalfPt: 22
      }], { spaceBefore: 20, spaceAfter: 60, keepNext: cleanLines.length > 0 }));
    }
    cleanLines.forEach((line, idx) => {
      cellParagraphs.push(buildParagraphXml([{
        text: line,
        color: '334155',
        sizeHalfPt: 20
      }], { spaceBefore: 0, spaceAfter: idx === cleanLines.length - 1 ? 20 : 50, line: 300 }));
    });
    if (!cellParagraphs.length) {
      cellParagraphs.push(buildParagraphXml([{ text: '' }]));
    }

    const bc = borderColor.replace('#', '');
    const bg = fill.replace('#', '');
    const tblXml = `
      <w:tbl>
        <w:tblPr>
          <w:tblW w:w="${A4_CONTENT_WIDTH_TWIPS}" w:type="dxa"/>
          <w:tblBorders>
            <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
            <w:left w:val="single" w:sz="24" w:space="0" w:color="${bc}"/>
            <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
            <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
          </w:tblBorders>
          <w:tblCellMar>
            <w:top w:w="100" w:type="dxa"/>
            <w:left w:w="160" w:type="dxa"/>
            <w:bottom w:w="100" w:type="dxa"/>
            <w:right w:w="160" w:type="dxa"/>
          </w:tblCellMar>
        </w:tblPr>
        <w:tblGrid><w:gridCol w:w="${A4_CONTENT_WIDTH_TWIPS}"/></w:tblGrid>
        <w:tr>
          <w:trPr><w:cantSplit/></w:trPr>
          <w:tc>
            <w:tcPr>
              <w:tcW w:w="${A4_CONTENT_WIDTH_TWIPS}" w:type="dxa"/>
              <w:shd w:val="clear" w:color="auto" w:fill="${bg}"/>
            </w:tcPr>
            ${cellParagraphs.join('')}
          </w:tc>
        </w:tr>
      </w:tbl>`;
    this.blocks.push(tblXml);
    this.blocks.push(buildParagraphXml([{ text: '' }], { spaceBefore: 0, spaceAfter: 60 }));
    return this;
  }

  addDiagramBox(caption = '【题干附图/几何示意区】（请结合平台高清原图对照作答）', hints = []) {
    const lines = [caption, ...(Array.isArray(hints) ? hints : []).filter(Boolean)];
    return this.addCallout('', lines, { fill: 'F1F5F9', borderColor: '64748B', titleColor: '334155' });
  }

  addTable({
    headers = [], rows = [], colWidthsPct = [], headerFill = '1B365D',
    headerColor = 'FFFFFF', cellSizeHalfPt = 19, stripeFill = 'F8FAFC'
  } = {}) {
    const colCount = Math.max(
      Array.isArray(headers) ? headers.length : 0,
      ...(Array.isArray(rows) ? rows.map(r => (Array.isArray(r) ? r.length : 0)) : [0]),
      1
    );

    const colWidths = [];
    let usedWidth = 0;
    const pctSum = (colWidthsPct || []).slice(0, colCount).reduce((s, n) => s + Math.max(0, Number(n || 0)), 0);
    for (let i = 0; i < colCount; i++) {
      if (i === colCount - 1) {
        colWidths.push(Math.max(400, A4_CONTENT_WIDTH_TWIPS - usedWidth));
      } else {
        const pct = pctSum > 0
          ? Number(colWidthsPct[i] || 0) / pctSum
          : (1 / colCount);
        const w = Math.max(400, Math.round(A4_CONTENT_WIDTH_TWIPS * pct));
        colWidths.push(w);
        usedWidth += w;
      }
    }

    const gridCols = colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
    const hFill = headerFill.replace('#', '');
    const trList = [];

    if (Array.isArray(headers) && headers.length) {
      const thCells = Array.from({ length: colCount }, (_, idx) => {
        const cellText = String(headers[idx] ?? '');
        const pXml = buildParagraphXml([{
          text: cellText,
          bold: true,
          color: headerColor,
          sizeHalfPt: cellSizeHalfPt
        }], { spaceBefore: 20, spaceAfter: 20, line: 260 });
        return `<w:tc><w:tcPr><w:tcW w:w="${colWidths[idx]}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${hFill}"/><w:vAlign w:val="center"/></w:tcPr>${pXml}</w:tc>`;
      }).join('');
      trList.push(`<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${thCells}</w:tr>`);
    }

    (rows || []).forEach((row, rIdx) => {
      const cellsArr = Array.isArray(row) ? row : [];
      const rowFill = rIdx % 2 === 1 ? stripeFill : 'FFFFFF';
      const tdCells = Array.from({ length: colCount }, (_, cIdx) => {
        const val = cellsArr[cIdx];
        let pXml = '';
        if (val && typeof val === 'object' && Array.isArray(val.runs)) {
          pXml = buildParagraphXml(val.runs, { spaceBefore: 20, spaceAfter: 20, line: 270 });
        } else {
          const textVal = (val && typeof val === 'object') ? String(val.text ?? '') : String(val ?? '');
          const bold = Boolean(val && typeof val === 'object' && val.bold);
          const color = (val && typeof val === 'object' && val.color) ? val.color : '1E293B';
          pXml = buildParagraphXml([{ text: textVal, bold, color, sizeHalfPt: cellSizeHalfPt }], { spaceBefore: 20, spaceAfter: 20, line: 270 });
        }
        return `<w:tc><w:tcPr><w:tcW w:w="${colWidths[cIdx]}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${rowFill}"/><w:vAlign w:val="center"/></w:tcPr>${pXml}</w:tc>`;
      }).join('');
      trList.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${tdCells}</w:tr>`);
    });

    const tblXml = `
      <w:tbl>
        <w:tblPr>
          <w:tblW w:w="${A4_CONTENT_WIDTH_TWIPS}" w:type="dxa"/>
          <w:tblBorders>
            <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
            <w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
            <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
            <w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
            <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
            <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
          </w:tblBorders>
          <w:tblCellMar>
            <w:top w:w="70" w:type="dxa"/>
            <w:left w:w="100" w:type="dxa"/>
            <w:bottom w:w="70" w:type="dxa"/>
            <w:right w:w="100" w:type="dxa"/>
          </w:tblCellMar>
        </w:tblPr>
        <w:tblGrid>${gridCols}</w:tblGrid>
        ${trList.join('')}
      </w:tbl>`;
    this.blocks.push(tblXml);
    this.blocks.push(buildParagraphXml([{ text: '' }], { spaceBefore: 0, spaceAfter: 60 }));
    return this;
  }

  addAnswerSpace(linesCount = 2, label = '作答区：') {
    const cnt = Math.max(1, Math.min(10, Math.round(Number(linesCount || 2))));
    if (label) {
      this.blocks.push(buildParagraphXml([{
        text: `${label}  ____________________________________________________________________`,
        color: '64748B',
        sizeHalfPt: 18
      }], { indentLeft: 220, spaceBefore: 20, spaceAfter: 40 }));
    }
    for (let i = label ? 1 : 0; i < cnt; i++) {
      this.blocks.push(buildParagraphXml([{
        text: '___________________________________________________________________________',
        color: '94A3B8',
        sizeHalfPt: 18
      }], { indentLeft: 220, spaceBefore: 20, spaceAfter: i === cnt - 1 ? 100 : 40 }));
    }
    return this;
  }

  addSignatureRow(boxes = []) {
    if (!Array.isArray(boxes) || !boxes.length) return this;
    const cols = boxes.length;
    const colW = Math.floor(A4_CONTENT_WIDTH_TWIPS / cols);
    const tds = boxes.map((b, idx) => {
      const w = idx === cols - 1 ? A4_CONTENT_WIDTH_TWIPS - colW * (cols - 1) : colW;
      const p1 = buildParagraphXml([{ text: b.title || '', bold: true, color: '1B365D', sizeHalfPt: 20 }], { spaceAfter: 180 });
      const p2 = buildParagraphXml([{ text: b.line || '签字：________________', color: '334155', sizeHalfPt: 19 }], { spaceAfter: 20 });
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${p1}${p2}</w:tc>`;
    }).join('');
    const grid = boxes.map((_, idx) => {
      const w = idx === cols - 1 ? A4_CONTENT_WIDTH_TWIPS - colW * (cols - 1) : colW;
      return `<w:gridCol w:w="${w}"/>`;
    }).join('');

    this.blocks.push(`
      <w:tbl>
        <w:tblPr>
          <w:tblW w:w="${A4_CONTENT_WIDTH_TWIPS}" w:type="dxa"/>
          <w:tblBorders>
            <w:top w:val="dashed" w:sz="6" w:space="0" w:color="94A3B8"/>
            <w:left w:val="dashed" w:sz="6" w:space="0" w:color="94A3B8"/>
            <w:bottom w:val="dashed" w:sz="6" w:space="0" w:color="94A3B8"/>
            <w:right w:val="dashed" w:sz="6" w:space="0" w:color="94A3B8"/>
            <w:insideV w:val="dashed" w:sz="6" w:space="0" w:color="94A3B8"/>
          </w:tblBorders>
          <w:tblCellMar>
            <w:top w:w="100" w:type="dxa"/><w:left w:w="120" w:type="dxa"/>
            <w:bottom w:w="100" w:type="dxa"/><w:right w:w="120" w:type="dxa"/>
          </w:tblCellMar>
        </w:tblPr>
        <w:tblGrid>${grid}</w:tblGrid>
        <w:tr><w:trPr><w:cantSplit/></w:trPr>${tds}</w:tr>
      </w:tbl>`);
    return this;
  }

  addPageBreak() {
    this.blocks.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    return this;
  }

  toHeaderXml() {
    const pXml = buildParagraphXml([{
      text: this.pageHeaderText,
      bold: true,
      color: '334155',
      sizeHalfPt: 17
    }], { align: 'right', spaceBefore: 0, spaceAfter: 40, bottomBorderColor: '94A3B8', bottomBorderSz: 6 });
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${pXml}
</w:hdr>`;
  }

  toDocumentXml() {
    const bodyXml = this.blocks.length
      ? this.blocks.join('\n')
      : buildParagraphXml([{ text: '考点消灯｜自主提分规划与学习效果检测系统' }]);
    const hdrRef = this.pageHeaderText ? '<w:headerReference w:type="default" r:id="rIdHeader1"/>' : '';

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      ${hdrRef}
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1247" w:bottom="1134" w:left="1247" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;
  }

  toUint8Array() {
    const extensions = [...new Set(this.images.map(({ name }) => name.split('.').at(-1)))];
    const imageTypes = extensions.map(type => `<Default Extension="${type}" ContentType="${PICTURE_TYPES[type]}"/>`).join('');
    const headerType = this.pageHeaderText
      ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>'
      : '';
    const contentTypes = CONTENT_TYPES_XML.replace('</Types>', headerType + imageTypes + '</Types>');
    const imageRels = this.images.map(({ id, name }) =>
      `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`).join('');
    const headerRel = this.pageHeaderText
      ? '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>'
      : '';
    const entries = [
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: ROOT_RELS_XML },
      { name: 'word/_rels/document.xml.rels', data: DOCUMENT_RELS_XML.replace('</Relationships>', headerRel + imageRels + '</Relationships>') },
      { name: 'word/styles.xml', data: STYLES_XML },
      { name: 'word/document.xml', data: this.toDocumentXml() },
      ...(this.pageHeaderText ? [{ name: 'word/header1.xml', data: this.toHeaderXml() }] : []),
      ...this.images.map(({ name, data }) => ({ name: `word/media/${name}`, data }))
    ];
    return buildZipStore(entries);
  }
}
