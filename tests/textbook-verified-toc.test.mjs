import assert from 'node:assert/strict';
import test from 'node:test';
import {
  textbookBooks,
  textbookChapters,
  textbookSections,
  textbookVerifiedCompleteBookIds
} from '../scripts/knowledge-hub/textbook-bookshelf.mjs';

test('verified print TOCs have unique identifiers, valid parents and publisher evidence', () => {
  const books = new Map(textbookBooks.map(item => [item.bookId, item]));
  const chapters = new Map(textbookChapters.map(item => [item.chapterId, item]));
  const sectionIds = new Set(textbookSections.map(item => item.sectionId));
  const verifiedBooks = new Set(textbookVerifiedCompleteBookIds);
  const publishedOrders = new Set();
  assert.equal(books.size, 73);
  assert.equal(chapters.size, textbookChapters.length);
  assert.equal(sectionIds.size, textbookSections.length);
  assert.equal(verifiedBooks.size, textbookVerifiedCompleteBookIds.length);
  assert.ok([...verifiedBooks].every(bookId => books.has(bookId)));
  const outstandingEditions = new Set([
    'kbbook_junior_cn_tong24_9b',
    'kbbook_junior_math_rj24_9b',
    'kbbook_junior_en_rj24_9b'
  ]);
  assert.ok([...books.keys()].every(bookId => verifiedBooks.has(bookId) || outstandingEditions.has(bookId)));
  const officialSource = /^https:\/\/(?:[^/]+\.)?(?:ykt\.cbern\.com\.cn|pep\.com\.cn|moe\.gov\.cn|gdedu\.gov\.cn)\//u;
  for (const chapter of chapters.values()) {
    assert.ok(books.has(chapter.bookId), chapter.chapterId);
    assert.match(chapter.sourceUrl, officialSource);
  }
  for (const section of textbookSections) {
    assert.ok(chapters.has(section.chapterId), section.sectionId);
    assert.match(section.sourceUrl, officialSource);
    const orderKey = `${section.chapterId}:${section.sortOrder}`;
    assert.ok(!publishedOrders.has(orderKey), orderKey);
    publishedOrders.add(orderKey);
  }
});

test('print TOC completion preserves representative lesson identifiers', () => {
  const sections = new Map(textbookSections.map(item => [item.sectionId, item]));
  const complete = chapterId => textbookSections.filter(item => item.chapterId === chapterId);
  const chemistryChapter = 'kbchapter_junior_chem_rj24_9a_5';
  assert.deepEqual(textbookChapters.filter(item => item.bookId === 'kbbook_junior_math_rj24_9b').map(item => item.sortOrder), [31, 32, 33, 34]);
  assert.ok(!textbookVerifiedCompleteBookIds.includes('kbbook_junior_math_rj24_9b'));
  assert.deepEqual(complete(chemistryChapter).map(item => item.title), [
    '课题1 质量守恒定律',
    '课题2 化学方程式'
  ]);
  assert.equal(sections.get('kbsection_junior_cn_tong24_7a_1_5').title, '写作 热爱写作，学会观察');
  assert.equal(sections.get('kbsection_senior_en_rj19_required1_1_5').title, 'Reading for Writing · Write a letter of advice');
  assert.equal(sections.get('kbsection_senior_math_rja19_required1_1_1').sortOrder, 4);
  assert.equal(sections.get('kbsection_senior_math_rja19_required1_1_print_1').title, '1.1 集合的概念');
});
