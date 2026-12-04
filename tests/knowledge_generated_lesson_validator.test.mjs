import assert from 'node:assert/strict';
import test from 'node:test';
import { validateGeneratedLesson } from '../scripts/knowledge-hub/validate-generated-lesson.mjs';
import { opticsBook, opticsChapter, opticsLessons } from '../scripts/knowledge-hub/optics-chapter.mjs';

const reflection = opticsLessons[1];
const reviewed = {
  sectionId: reflection.id, stage: opticsBook.stage, subjectKey: opticsBook.subjectKey,
  edition: opticsBook.edition, bookTitle: opticsBook.title, chapterTitle: opticsChapter.title,
  sectionTitle: reflection.title, sourceUrl: reflection.sourceUrl
};

function proposal(expected = reviewed) {
  const { sectionId, edition, bookTitle, chapterTitle, sectionTitle, sourceUrl } = expected;
  const lessonGuide = structuredClone(reflection.lessonGuide);
  lessonGuide.topics[0].studyGuide.methods.answerTemplate = '先从镜面夹角换算到法线，写出入射角。再根据反射定律写出反射角。';
  return { sectionId, locator: { edition, bookTitle, chapterTitle, sectionTitle, sourceUrl }, lessonGuide };
}

const authoredExercise = {
  id: 'reflection_new_numbers', title: '改用法线量角', origin: 'authored',
  stem: '入射光线与镜面的夹角为39°，求反射角。',
  steps: [
    { title: '判断题给的基准', body: '39°以镜面为基准。法线垂直于镜面，入射角为90°−39°=51°。' },
    { title: '应用反射定律', body: '反射角等于入射角，因此是51°。', comment: '反射角同样从法线量起。' }
  ],
  answer: '反射角为51°。', scoring: '换基准与写对反射角各1分。'
};

test('批量生成课节可按已经核验的同一教材定位规范化，保留五栏与原创例题', () => {
  const output = validateGeneratedLesson(proposal(), reviewed);
  assert.deepEqual(Object.keys(output), ['sectionId', 'textbookRef', 'sourceUrl', 'lessonGuide']);
  assert.equal(output.sectionId, reviewed.sectionId);
  assert.equal(output.sourceUrl, reviewed.sourceUrl);
  assert.equal(output.textbookRef, [reviewed.edition, reviewed.bookTitle, reviewed.chapterTitle, reviewed.sectionTitle].join(' · '));
  assert.equal(output.lessonGuide.topics[0].studyGuide.example.origin, 'authored');
  assert.equal(output.lessonGuide.models.length, 3);
  assert.ok(output.lessonGuide.models.every(model => model.svgDiagram.includes('<text')));
});

test('生成内容必须逐项回传核验过的节号、教材定位与来源 URL', () => {
  const wrongSection = proposal();
  wrongSection.sectionId = 'wrong-section';
  assert.throws(() => validateGeneratedLesson(wrongSection, reviewed), /sectionId must match/);
  for (const key of Object.keys(proposal().locator)) {
    const changed = proposal();
    changed.locator[key] += '替换';
    assert.throws(() => validateGeneratedLesson(changed, reviewed), new RegExp('locator\\.' + key));
  }
  const guessedPage = proposal();
  guessedPage.locator.verifiedPage = 999;
  assert.throws(() => validateGeneratedLesson(guessedPage, reviewed), /locator\.verifiedPage is not an authorable field/);
});

test('每节要求两到四个不同模型和可用模板，例题不得冒充来源题', () => {
  for (const size of [0, 1, 5]) {
    const raw = proposal();
    while (raw.lessonGuide.models.length < size) raw.lessonGuide.models.push(structuredClone(raw.lessonGuide.models[0]));
    raw.lessonGuide.models.length = size;
    assert.throws(() => validateGeneratedLesson(raw, reviewed), /two to four/);
  }
  const duplicateModel = proposal();
  duplicateModel.lessonGuide.models[1].title = duplicateModel.lessonGuide.models[0].title;
  assert.throws(() => validateGeneratedLesson(duplicateModel, reviewed), /lessonGuide\.models\.title/);
  const sourceQuestion = proposal();
  sourceQuestion.lessonGuide.topics[0].studyGuide.example.origin = 'past_exam';
  assert.throws(() => validateGeneratedLesson(sourceQuestion, reviewed), /example\.origin must explicitly be authored/);
  const missingTemplate = proposal();
  delete missingTemplate.lessonGuide.topics[0].studyGuide.methods.answerTemplate;
  assert.throws(() => validateGeneratedLesson(missingTemplate, reviewed), /answerTemplate must contain/);
});

test('模型示意图须为可独立显示的安全 SVG，并包含中文可见标注', () => {
  const diagram = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100"><title>中文只在标题</title><path d="M0 0H50"/><text x="12" y="42">English only</text></svg>';
  for (const [svg, message] of [
    [diagram, /visible Chinese text labels/],
    [diagram.replace('English only', '不可见').replace('<text', '<text opacity="0"'), /must not hide diagram labels/],
    [diagram.replace('viewBox="0 0 150 100"', 'viewBox="0 0 0 100"'), /needs a positive SVG viewBox/],
    [diagram.replace('</text>', '</g>'), /mismatched SVG markup/],
    [diagram.replace('</svg>', '<script>alert(1)</script></svg>'), /Invalid lesson model diagram/]
  ]) {
    const raw = proposal();
    raw.lessonGuide.models[0].svgDiagram = svg;
    assert.throws(() => validateGeneratedLesson(raw, reviewed), message);
  }
});

test('生成的讲解、模型或题干拒绝自报印刷页码、仿冒来源、禁用称呼和英语听力', () => {
  for (const [description, rule] of [
    ['见教材第8—10页。', /author-supplied printed page/],
    ['教材Ｐ８８，使用图中角度。', /author-supplied printed page/],
    ['本题为2024年高考真题。', /unverified or copied provenance/],
    ['按曲一线官方解析解释。', /unverified or copied provenance/],
    ['许老师的解法。', /prohibited public wording/]
  ]) {
    const raw = proposal();
    raw.lessonGuide.topics[0].studyGuide.example.stem = description;
    assert.throws(() => validateGeneratedLesson(raw, reviewed), rule);
  }
  const english = { ...reviewed, stage: 'senior', subjectKey: 'en', sectionId: 'english-fixture', sectionTitle: 'Reading for Writing' };
  for (const cue of ['Listen to the following dialogue and answer the question.', '听录音后选择答案。', 'Listening & Speaking']) {
    const raw = proposal(english);
    raw.lessonGuide.models[0].triggers.push(cue);
    assert.throws(() => validateGeneratedLesson(raw, english), /English audio component/);
  }
});

test('站内原创模型练习由运行时标注来源，禁止模型自报题库关联和卷源', () => {
  const raw = proposal();
  raw.lessonGuide.models[0].authoredPractice = [structuredClone(authoredExercise)];
  const output = validateGeneratedLesson(raw, reviewed).lessonGuide.models[0].authoredPractice[0];
  assert.equal(output.origin, 'authored');
  assert.equal(output.sourceKind, 'original_practice');
  assert.equal(output.sourceLabel, '站内原创练习');
  assert.equal(output.answer, authoredExercise.answer);

  for (const field of ['questionId', 'paperYear', 'sourceKind', 'sourceLabel']) {
    const lying = structuredClone(raw);
    lying.lessonGuide.models[0].authoredPractice[0][field] = 'malformed-source';
    assert.throws(() => validateGeneratedLesson(lying, reviewed), new RegExp(field + ' is not an authorable field'));
  }
  const copied = structuredClone(raw);
  copied.lessonGuide.models[1].authoredPractice = [structuredClone(authoredExercise)];
  assert.throws(() => validateGeneratedLesson(copied, reviewed), /id must be unique in the lesson/);
});
