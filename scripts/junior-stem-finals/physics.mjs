import assert from 'node:assert/strict';
import { makeShortPhysics } from './physics-short.mjs';
import { makeBigPhysics } from './physics-big.mjs';

export function generatePhysics() {
  const questions = [];
  for (const [kind, items] of [['xf', makeShortPhysics()], ['big', makeBigPhysics()]]) {
    assert.equal(items.length, 55);
    for (const [position, item] of items.entries()) {
      const suffix = String(position + 1).padStart(3, '0');
      questions.push({ id: `zk_final_phys_${kind}_${suffix}`, subject: 'phys', kind, ...item });
    }
  }
  assert.equal(new Set(questions.map(item => item.stem)).size, 110);
  assert.equal(new Set(questions.map(item => item.svg)).size, 110);
  return questions;
}

