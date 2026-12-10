import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeKnowledgeLesson } from '../knowledge-lesson-guides.mjs';
import { containsEnglishAudio } from '../src/english-written-scope.mjs';
import { textbookBooks, textbookSections } from '../scripts/knowledge-hub/textbook-bookshelf.mjs';
import { opticsLessons, opticsChapter, reflectionPreviewQuestion } from '../scripts/knowledge-hub/optics-chapter.mjs';

test('教材书架包含目标十四科的 73 个指定分册，英语目录只收笔试相关内容', () => {
  const count = new Map();
  for (const book of textbookBooks) {
    const key = book.stage + '/' + book.subjectKey;
    count.set(key,(count.get(key) || 0)+1);
    assert.doesNotMatch(book.title,/大\s*题型[】\]]/u);
    assert.match(book.sourceUrl,/^https:\/\//u);
  }
  const expected = {'junior/cn':6,'junior/math':6,'junior/en':6,'junior/phys':3,'junior/chem':2,
    'senior/cn':5,'senior/math':5,'senior/en':7,'senior/phys':6,'senior/chem':5,'senior/bio':5,
    'senior/politics':7,'senior/hist':5,'senior/geo':5};
  assert.deepEqual(Object.fromEntries(count),expected);
  assert.ok(textbookSections.filter(item=>/^kbsection_(junior|senior)_en_/u.test(item.sectionId))
    .every(item=>!containsEnglishAudio(item.title)));
});

test('第四章五节均给出经过核对的原创例题、中文图解和唯一映射', () => {
  assert.equal(opticsChapter.title,'第四章 光现象');
  assert.deepEqual(opticsLessons.map(item=>item.title),[
    '4.1 光的直线传播','4.2 光的反射','4.3 平面镜成像','4.4 光的折射','4.5 光的色散'
  ]);
  const answers = [/9 cm.*倒立.*实像/u,/63°.*126°/u,/18 cm.*36 cm.*接不到/u,/37°.*52°/u,/红光偏折较小.*仍折射/u];
  const nodes = new Set();
  for (const [index,lesson] of opticsLessons.entries()) {
    const normalized = normalizeKnowledgeLesson(lesson.lessonGuide,{subjectKey:'phys',textbookRef:lesson.textbookRef,sourceUrl:lesson.sourceUrl});
    assert.equal(normalized.topics.length,1);
    const [topic] = normalized.topics;
    assert.match(topic.svgDiagram,/<text\b[^>]*>[^<]*\p{Script=Han}/u);
    assert.equal(topic.studyGuide.example.origin,'authored');
    assert.match(topic.studyGuide.example.answer,answers[index]);
    assert.ok(topic.studyGuide.foundation.keywords.length);
    assert.ok(topic.studyGuide.example.steps.every(step => step.body && step.comment));
    for (const link of lesson.links) {
      assert.equal(link.topicId,topic.id);
      assert.ok(!nodes.has(link.nodeId));
      nodes.add(link.nodeId);
    }
  }
  assert.equal(nodes.size,41);
  assert.equal(reflectionPreviewQuestion,'art_hubei_jun_v1_stem_complete_v1_phys_q_14a');
});
