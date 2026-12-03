import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function boot() {
  let document;
  class Element {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.attributes = new Map();
      this.listeners = new Map();
      this.dataset = {};
      this.textContent = '';
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    hasAttribute(key) { return this.attributes.has(key); }
    getAttribute(key) { return this.attributes.get(key) ?? this[key] ?? null; }
    setAttribute(key, value) { this.attributes.set(key, value); }
    addEventListener(event, listener) { this.listeners.set(event, listener); }
    showModal() { this.open = true; }
    close() { this.open = false; this.listeners.get('close')?.(); }
    focus() { document.activeElement = this; }
    closest() { return this; }
    matches() { return false; }
    nodes() { return [this, ...this.children.flatMap(child => child.nodes())]; }
  }
  document = Object.assign(new Element('document'), {
    createElement: tag => new Element(tag), body: new Element('body'), head: new Element('head')
  });
  const window = {};
  vm.runInNewContext(readFileSync(new URL('../public/shared/conversion-modals.js', import.meta.url), 'utf8'), { window, document, URL });
  return { window, document, Element };
}

test('联系线下报名点击打开可关闭弹窗，并展示实体二维码、联系电话和线下地址', () => {
  const { document, Element } = boot();
  const trigger = new Element('a');
  trigger.setAttribute('data-offline-enrollment', '');
  trigger.focus();
  let prevented = false;
  let stopped = false;
  document.listeners.get('click')({
    target: trigger, preventDefault() { prevented = true; }, stopImmediatePropagation() { stopped = true; }
  });
  assert.ok(prevented && stopped);
  const [dialog] = document.body.children;
  assert.equal(dialog.open, true);
  const nodes = dialog.nodes();
  assert.ok(nodes.some(node => node.tag === 'dd' && node.textContent === '18986280310'));
  assert.ok(nodes.some(node => node.tag === 'dd' && node.textContent === '百步亭现代城一区商铺'));
  assert.ok(nodes.some(node => node.tag === 'a' && node.href === 'tel:18986280310'));
  const image = nodes.find(node => node.tag === 'img');
  assert.match(image.alt, /微信.*二维码/);
  assert.equal(image.src, '/public/shared/assets/wechat-contact-qr.png');
  const qr = readFileSync(new URL(`..${image.src}`, import.meta.url));
  assert.deepEqual([...qr.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(qr.readUInt32BE(16) >= 384 && qr.readUInt32BE(20) >= 384);
  nodes.find(node => node.getAttribute('aria-label') === '关闭弹窗').listeners.get('click')();
  assert.equal(dialog.open, false);
  assert.equal(document.activeElement, trigger);
});

test('共享锁权守卫弹出注册入口，并使用平台提供的权益核验', () => {
  const { window, document } = boot();
  assert.equal(window.guardPaidFeature('题库解析'), false);
  const [dialog] = document.body.children;
  assert.ok(dialog.nodes().some(node => node.textContent.includes('题库解析')));
  const register = new URL(dialog.nodes().find(node => node.textContent === '前往主站注册').href);
  assert.equal(register.origin, 'https://mrxu.uk');
  assert.equal(register.searchParams.get('mode'), 'register');
  window.EnrollmentConversion.setPaidFeatureCheck(feature => feature === '题库解析');
  assert.equal(window.guardPaidFeature('题库解析'), true);
  assert.equal(window.guardPaidFeature('下载讲义'), false);
});
