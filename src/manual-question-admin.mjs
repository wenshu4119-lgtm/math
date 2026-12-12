import katex from '../public/vendor/katex-0.19.1/katex.min.js';
import { validateManualQuestion } from '../public/shared/manual-question.mjs';
import { mainCatalog, getMain, saveMain, deleteMain } from './manual-main-bank.mjs';
import { handoutCatalog, getHandout, saveHandout, deleteHandout } from './manual-handouts.mjs';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const types = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const maxImage = 3 * 1024 * 1024;
const slots = ['stem', 'analysis'];
const text = value => typeof value === 'string' ? value.trim() : '';
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };

function storeFor(env, data) {
  if (data?.target === 'handout') {
    return { db: env.SENIOR_MATH_HANDOUT_DB, bucket: env.SENIOR_MATH_HANDOUT_ASSETS, get: getHandout,
      catalog: handoutCatalog, save: saveHandout, remove: deleteHandout };
  }
  if (data?.target !== 'main') fail('请先选择入库目标。');
  return { db: env.DB, bucket: env.ART_QUIZ_ANSWERS, get: getMain, catalog: mainCatalog, save: saveMain, remove: deleteMain };
}

function imageRef({ target, runId, requestId }, slot, image) {
  if (!slots.includes(slot) || !Object.hasOwn(types, image?.mime) || !/^[a-f0-9]{64}$/.test(image?.sha256) ||
      !Number.isInteger(image.size) || image.size < 12 || image.size > maxImage) fail('配图信息无效，请重新上传。');
  const id = 'mq-' + requestId + '-' + slot + '-' + image.sha256;
  const prefix = target === 'handout' ? 'senior-math-jingjiang/' + runId + '/manual/' : 'manual-questions/';
  const key = prefix + 'manual_' + requestId + '/' + id + '.' + types[image.mime];
  return { id, key, mime: image.mime, size: image.size, sha256: image.sha256 };
}

function checkedImage(data, slot, input) {
  const image = imageRef(data, slot, input);
  if (image.key !== input.key || image.id !== input.id) fail('请使用本题对应的配图。');
  return image;
}

function decodePhoto(url) {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,/.exec(url);
  if (!match || url.length > 4 * maxImage / 3 + 64) fail('请使用不超过 3 MB 的 PNG、JPEG 或 WebP 图片。');
  let bytes;
  try { bytes = Uint8Array.from(atob(url.slice(match[0].length)), c => c.charCodeAt(0)); }
  catch { fail('图片数据损坏，请重新粘贴。'); }
  const start = (...values) => values.every((value, i) => bytes[i] === value);
  const mime = start(137,80,78,71,13,10,26,10) ? 'image/png' : start(255,216,255) ? 'image/jpeg'
    : start(82,73,70,70) && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP' ? 'image/webp' : '';
  if (mime !== match[1]) fail('图片格式与文件内容不符。');
  return { mime, bytes };
}

async function readImage(bucket, image) {
  if (!image) fail('该位置没有图片。', 404);
  const object = await bucket.get(image.key);
  if (!object || object.size !== image.size) fail('配图不存在或已损坏。', 404);
  const bytes = new Uint8Array(await object.arrayBuffer());
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 16384) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)));
  return { dataUrl: 'data:' + image.mime + ';base64,' + btoa(chunks.join('')) };
}

// Draft objects and published images have different names. A late "remove image"
// request from an editor can never delete a published image, even during a retry.
const temporary = image => 'manual-drafts/' + image.key;
async function promote(bucket, image) {
  if (await bucket.head(image.key)) return;
  const object = await bucket.get(temporary(image));
  if (!object || object.size !== image.size || object.customMetadata?.sha256 !== image.sha256) {
    // A concurrent retry may have committed and removed the temporary copy.
    if ((await bucket.head(image.key))?.size === image.size) return;
    fail('草稿图片已移除或已过期，请重新上传。', 409);
  }
  await bucket.put(image.key, object.body, { httpMetadata: { contentType: image.mime }, customMetadata: { sha256: image.sha256 } });
}

function buildDraft(input) {
  const { requestId, target, type } = input;
  const choice = type === 'single' || type === 'multiple';
  const draft = {
    id: 'manual_' + requestId, requestId, target, type, stem: text(input.stem),
    options: choice && Array.isArray(input.options) ? input.options.map(text) : [],
    answers: Array.isArray(input.answers) ? input.answers.map(text) : [],
    answerMode: type === 'blank' ? input.answerMode : 'ordered', analysis: text(input.analysis), pitfall: text(input.pitfall),
    images: {}
  };
  if (target === 'main') {
    const { stage, subjectKey, nodeId, isMother } = input;
    if (!['junior','senior','art_culture'].includes(stage) || !text(subjectKey) || !text(nodeId) || typeof isMother !== 'boolean') {
      fail('请选择学段、学科、考点和同源母题标志。');
    }
    Object.assign(draft, { stage, subjectKey, nodeId, isMother });
  } else {
    if (!text(input.docId)) fail('请选择讲义。');
    Object.assign(draft, { runId: input.runId, docId: input.docId, afterId: text(input.afterId),
      knowledge: text(input.knowledge), guide: text(input.guide) });
  }
  const errors = validateManualQuestion(draft, katex);
  if (errors.length) fail(errors[0].message);
  for (const slot of slots) {
    if (input.images?.[slot]) draft.images[slot] = checkedImage(input, slot, input.images[slot]);
  }
  return draft;
}

export async function manualQuestionAction(env, action, data) {
  const { db, bucket, catalog, get, save, remove } = storeFor(env, data);
  if (!db) fail('题库暂不可用。', 503);
  const { target, runId, id, slot, requestId } = data;
  if (action === 'catalog') return catalog(db, data);
  if (target === 'handout' && (!/^[\w.-]{1,120}$/.test(text(runId)) || runId.includes('..'))) fail('请重新选择讲义批次。');
  if (['get','readImage','delete'].includes(action)) {
    if (typeof id !== 'string' || !id.startsWith('manual_') || !uuid.test(id.slice(7))) fail('只能操作手动录入的题目。');
    if (action === 'delete') {
      if (data.confirm !== true || data.confirmId !== id) fail('请再次确认需要删除的题目编号。');
      const record = await remove(db, { id, runId });
      if (!record) fail('未找到手动录入的题目。', 404);
      await Promise.all(Object.values(record.images || {}).map(img => bucket.delete(img.key)));
      return { id, target, deleted: true };
    }
    const record = await get(db, { id, runId });
    if (!record) fail('未找到手动录入的题目。', 404);
    if (action === 'readImage') {
      if (!slots.includes(slot)) fail('请选择需要查看的配图。');
      return readImage(bucket, record.images?.[slot]);
    }
    return { ...record, target };
  }
  if (typeof requestId !== 'string' || !uuid.test(requestId)) fail('请求编号无效，请重新打开录入面板。');
  if (action === 'upload') {
    const { mime, bytes } = decodePhoto(data.dataUrl);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    const image = imageRef(data, slot, { mime, size: bytes.byteLength, sha256 });
    await bucket.put(temporary(image), bytes, { httpMetadata: { contentType: mime }, customMetadata: { sha256 } });
    return { image };
  }
  if (action === 'removeImage') {
    const image = checkedImage(data, slot, data.image);
    await bucket.delete(temporary(image));
    return { removed: true };
  }
  if (action !== 'save') fail('未知的录入操作。');
  const draft = buildDraft(data);
  const images = Object.values(draft.images);
  await Promise.all(images.map(img => promote(bucket, img)));
  const result = await save(db, draft);
  await Promise.allSettled(images.map(img => bucket.delete(temporary(img))));
  return { id: result.id, label: result.label, target, replayed: !!result.replayed,
    ...(target === 'handout' ? { runId, docId: draft.docId, ordinal: result.ordinal } : {}) };
}

