import assert from 'node:assert/strict';
import test from 'node:test';
import { mountDeepTutorQA } from '../public/modules/deeptutor-qa.js';

const OCR = '/api/v1/vision/ocr';
const ASK = '/api/v1/deeptutor/ask';
const STEM = '如图，已知两个集合 A 和 B，求其交集。\n\n【图中可见特征】\n区域 A 与 B 有交叠。';
const JPEG = 'data:image/jpeg;base64,c2luZ2xlLXF1ZXN0aW9u';

class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = new Map();
    this.className = '';
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.value = '';
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = items; }
  get firstChild() { return this.children[0]; }
  get lastElementChild() { return this.children.at(-1); }
  set textContent(value) { this.replaceChildren(value); }
  get textContent() {
    return this.children.map(item => typeof item === 'string' ? item : item.textContent).join('');
  }
  setAttribute(name, value) { this.attributes.set(name, value); }
  getAttribute(name) { return this.attributes.get(name); }
  focus() {}
  remove() {}
  scrollIntoView() {}
  querySelectorAll(selector) {
    const matches = element => selector.startsWith('.')
      ? element.className.split(' ').includes(selector.slice(1)) : element.tag === selector;
    return this.children.filter(child => child instanceof Element)
      .flatMap(child => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
}

function mount(t, requestJson) {
  const root = new Element('main');
  const drawing = { fillRect() {}, drawImage() {} };
  const globals = {
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    document: {
      createElement: tag => tag === 'canvas' ? {
        getContext: () => drawing,
        toDataURL: () => JPEG,
        toBlob: callback => callback(new Blob(['single-question'], { type: 'image/jpeg' }))
      } : new Element(tag)
    },
    Option: class {
      constructor(text, value) { this.textContent = text; this.value = value; }
    },
    createImageBitmap: async () => ({ width: 3000, height: 2000, close() {} }),
    FileReader: class {
      readAsDataURL() { this.result = JPEG; this.onload(); }
    }
  };
  for (const [name, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]);
  }
  const view = mountDeepTutorQA(root, {
    context: { stage: 'senior', subjectKey: 'math' },
    api: {
      getSessionAuth: () => ({ role: 'student', stage: 'senior', membershipStatus: 'active' }),
      requestJson: (path, options) => {
        if (path.endsWith('/access')) return Promise.resolve({ trial: false, topics: [] });
        if (path.includes('/sessions?')) return Promise.resolve({ sessions: [] });
        return requestJson(path, options);
      }
    }
  });
  const [upload] = root.querySelectorAll('input');
  const [question] = root.querySelectorAll('textarea');
  return {
    root, view, upload, question,
    choosePhoto(type = 'image/png') {
      upload.files = [new File(['test'], 'question.png', { type })];
      upload.dispatchEvent(new Event('change'));
    }
  };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('DeepTutor 待复核识图等待编辑确认，再生成四段讲解和同源随堂题', async t => {
  const calls = [];
  let completeOcr;
  const ocr = new Promise(resolve => { completeOcr = resolve; });
  const headings = ['题眼诊断与教材溯源', '分步深度拆解', '考场答题模板', '举一反三随堂检验'];
  const { root, view, upload, question, choosePhoto } = mount(t, async (path, options) => {
    calls.push([path, options]);
    if (path === OCR) return ocr;
    assert.equal(path, ASK);
    return {
      session: {
        sessionId: 'photo_session', stage: 'senior', subjectKey: 'math',
        messages: [{
          questionText: options.body.get('questionText'), sections: headings.map(title => ({ title, markdown: '示例讲解' })),
          practice: { stemText: '另求下列两集合的交集。' }
        }]
      }
    };
  });
  assert.match(root.textContent, /拍照传题/);
  assert.equal(upload.attributes.get('capture'), 'environment');
  question.value = '为什么交叠部分就是答案？';
  choosePhoto();
  choosePhoto();
  await settle();
  assert.equal(upload.disabled, true);
  assert.deepEqual(calls.map(([path]) => path), [OCR]);
  assert.deepEqual(calls[0][1].body, { imageDataUrl: JPEG, stage: 'senior', subjectKey: 'math' });
  completeOcr({ questionText: STEM, needsReview: true });
  await settle();
  assert.deepEqual(calls.map(([path]) => path), [OCR]);
  assert.match(root.textContent, /确认题干并解答/);
  assert.equal(question.value, `${STEM}\n\n补充疑问：为什么交叠部分就是答案？`);
  question.value = question.value.replace('交集。', '交集 A ∩ B。');
  root.querySelectorAll('form')[0].dispatchEvent(new Event('submit', { cancelable: true }));
  await settle();
  assert.deepEqual(calls.map(([path]) => path), [OCR, ASK]);
  const sent = calls[1][1].body;
  assert.equal(sent.get('attachments').name, 'question.jpg');
  assert.equal(sent.get('thumbnails'), JPEG);
  assert.deepEqual(Object.fromEntries(['stage', 'subjectKey', 'questionText'].map(key => [key, sent.get(key)])), {
    stage: 'senior', subjectKey: 'math', questionText: `${STEM.replace('交集。', '交集 A ∩ B。')}\n\n补充疑问：为什么交叠部分就是答案？`
  });
  assert.deepEqual(root.querySelectorAll('.dtqa-chat-section').map(section => section.firstChild.textContent), headings);
  assert.match(root.textContent, /另求下列两集合的交集/);
  assert.equal(question.value, '');
  assert.equal(upload.disabled, false);
  view.destroy();
});

for (const needsReview of [false, undefined]) {
  const description = needsReview === false ? '明确识别清晰' : '没有待复核标记';
  test(`DeepTutor ${description}时也允许核对并确认后提交`, async t => {
    const calls = [];
    const { root, view, question, upload, choosePhoto } = mount(t, async (path, options) => {
      const sent = options.body;
      calls.push([path, sent instanceof FormData
        ? Object.fromEntries(['questionText', 'stage', 'subjectKey'].map(key => [key, sent.get(key)]))
        : sent]);
      if (path === OCR) {
        return { questionText: STEM, ...(needsReview === false ? { needsReview } : {}) };
      }
      return { session: { sessionId: 'photo_session', stage: 'senior', subjectKey: 'math', messages: [] } };
    });
    choosePhoto();
    await settle();
    assert.deepEqual(calls, [[OCR, { imageDataUrl: JPEG, stage: 'senior', subjectKey: 'math' }]]);
    assert.equal(question.value, STEM);
    assert.match(root.textContent, /确认题干并解答/);
    root.querySelectorAll('form')[0].dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    assert.deepEqual(calls, [
      [OCR, { imageDataUrl: JPEG, stage: 'senior', subjectKey: 'math' }],
      [ASK, { questionText: STEM, stage: 'senior', subjectKey: 'math' }]
    ]);
    assert.equal(question.value, '');
    assert.equal(upload.disabled, false);
    view.destroy();
  });
}

test('DeepTutor 识图失败保留原草稿并允许再次拍摄', async t => {
  const calls = [];
  const { root, view, upload, question, choosePhoto } = mount(t, async path => {
    calls.push(path);
    return { questionText: '' };
  });
  question.value = '这里应该用哪个公式？';
  choosePhoto('application/pdf');
  await settle();
  assert.deepEqual(calls, []);
  choosePhoto();
  await settle();
  assert.deepEqual(calls, [OCR]);
  assert.equal(question.value, '这里应该用哪个公式？');
  assert.match(root.textContent, /没有识别到清晰题干/);
  assert.equal(upload.disabled, false);
  view.destroy();
});

test('DeepTutor 离开答疑会中止正在识图的上传', async t => {
  const calls = [];
  const { view, choosePhoto } = mount(t, async (path, { signal }) => {
    calls.push(path);
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  });
  choosePhoto();
  await settle();
  view.destroy();
  await settle();
  assert.deepEqual(calls, [OCR]);
});
