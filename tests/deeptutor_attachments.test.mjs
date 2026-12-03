import assert from 'node:assert/strict';
import test from 'node:test';
import { zipSync } from '../src/vendor/fflate.mjs';
import { DEEPTUTOR_LISTENING_NOTICE, filterEnglishListening, parseDeepTutorAttachment } from '../src/deeptutor-attachments.mjs';

const encoder = new TextEncoder();

function office(name, entries) {
  const bytes = zipSync(Object.fromEntries(Object.entries(entries).map(([path, text]) => [path, encoder.encode(text)])));
  return new File([bytes], name);
}

function pdf(contents, font = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>') {
  const pageRefs = contents.map((_, index) => `${4 + index * 2} 0 R`);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${contents.length} >>`,
    font,
    ...contents.flatMap((content, index) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]),
  ];
  let source = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = source.length;
    source += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = source.length;
  source += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new File([source], '题目.pdf');
}

test('DOCX preserves deflated paragraphs, entities, equations and table cells', async () => {
  const document = office('试题.docx', {
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>
      <w:p><w:r><w:t>已知 </w:t></w:r><m:r><m:t>x &lt; 3</m:t></m:r><w:r><w:t>，求值。</w:t><w:br/></w:r></w:p>
      <w:tbl><w:tr><w:tc><w:p><w:r><w:t>条件 A</w:t></w:r></w:p></w:tc>
      <w:tc><w:p><w:r><w:t>条件 B &#xFF1A; x=1</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
      <!-- <w:t>不应提取</w:t> -->
    </w:body></w:document>`,
    'docProps/app.xml': '<Properties><Pages>2</Pages></Properties>',
  });
  const result = await parseDeepTutorAttachment(document);
  assert.equal(result.kind, 'docx');
  assert.equal(result.pageCount, 2);
  assert.match(result.text, /已知 x < 3，求值。/);
  assert.match(result.text, /条件 A\t条件 B ： x=1/);
  assert.doesNotMatch(result.text, /不应提取/);
});

test('PPTX sorts numeric slide names and resolves linked speaker notes', async () => {
  const slide = (text) => `<p:sld><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sld>`;
  const presentation = office('课件.pptx', {
    'ppt/slides/slide10.xml': slide('第二张幻灯片'),
    'ppt/slides/slide2.xml': slide('第一张幻灯片'),
    'ppt/slides/_rels/slide2.xml.rels': '<Relationships><Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide9.xml"/></Relationships>',
    'ppt/notesSlides/notesSlide9.xml': '<p:notes><p:sp><p:ph type="body"/><a:p><a:r><a:t>讲解备注</a:t></a:r></a:p></p:sp><p:sp><p:ph type="sldNum"/><a:p><a:r><a:t>页脚杂项</a:t></a:r></a:p></p:sp></p:notes>',
  });
  const result = await parseDeepTutorAttachment(presentation);
  assert.equal(result.pageCount, 2);
  assert.match(result.text, /\[第 1 张幻灯片\]\n第一张幻灯片\n备注\n讲解备注[\s\S]+\[第 2 张幻灯片\]\n第二张幻灯片/);
  assert.doesNotMatch(result.text, /页脚杂项/);
});

test('PDF extracts successive pages and returns a friendly notice for a scan', async () => {
  const result = await parseDeepTutorAttachment(pdf([
    'BT /F1 12 Tf 30 780 Td (First page: solve for x in x + 3 = 8.) Tj ET',
    'BT /F1 12 Tf 30 780 Td (Second page: solve for y in 2y = 10.) Tj ET',
  ]));
  assert.equal(result.pageCount, 2);
  assert.match(result.text, /\[第 1 页\]\nFirst page: solve for x[\s\S]+\[第 2 页\]\nSecond page: solve for y/);
  assert.equal(result.warning, '');

  const scan = await parseDeepTutorAttachment(pdf(['0 0 30 30 re f']));
  assert.equal(scan.pageCount, 1);
  assert.equal(scan.text, '');
  assert.match(scan.warning, /扫描件.*截图/);
});

test('Chinese PDF with a predefined GB mapping can be parsed without network access', async () => {
  const question = '已知二次函数的图像，求顶点坐标。';
  const hex = [...question].map((character) => character.codePointAt(0).toString(16).padStart(4, '0')).join('');
  const font = '<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H '
    + '/DescendantFonts [<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light '
    + '/CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /DW 1000 '
    + '/FontDescriptor << /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [-25 -254 1000 880] '
    + '/Ascent 880 /Descent -254 /CapHeight 880 /StemV 93 /ItalicAngle 0 >> >>] >>';
  const result = await parseDeepTutorAttachment(pdf([`BT /F1 12 Tf 30 780 Td <${hex}> Tj ET`], font));
  assert.ok(result.text.includes(question), result.text || result.warning);
});

test('English listening suppression carries across pages and preserves written headings', async () => {
  const text = '英语试卷\n第一部分　听力（共两节）\n第1题\n[第 2 页]\nReading the transcript sounds easy.\nPart II Reading Comprehension\n笔试的阅读文章\n附录：';
  assert.deepEqual(filterEnglishListening(text), {
    listeningSkipped: true,
    text: '英语试卷\nPart II Reading Comprehension\n笔试的阅读文章\n附录：',
  });
  const englishWord = office('英语.docx', {
    'word/document.xml': '<w:body><w:p><w:t>Listening Comprehension</w:t></w:p><w:p><w:t>听力题目</w:t></w:p><w:p><w:t>第二部分 阅读理解</w:t></w:p><w:p><w:t>笔试题目</w:t></w:p></w:body>',
  });
  const result = await parseDeepTutorAttachment(englishWord);
  assert.equal(result.warning, DEEPTUTOR_LISTENING_NOTICE);
  assert.equal(result.text, '第二部分 阅读理解\n笔试题目');
});

test('rejects outdated formats, bad signatures and excessive expanded document data', async () => {
  for (const [name, errorCode] of [['旧文件.doc', 'legacy_office_attachment'], ['旧文件.ppt', 'legacy_office_attachment'], ['假.png', 'invalid_image'], ['坏.pdf', 'invalid_attachment']]) {
    await assert.rejects(parseDeepTutorAttachment(new File(['invalid'], name)), { code: errorCode });
  }
  await assert.rejects(parseDeepTutorAttachment(office('压缩包.docx', { 'word/document.xml': 'x'.repeat(3 * 1024 * 1024 + 1) })), { code: 'attachment_content_too_large' });
});
