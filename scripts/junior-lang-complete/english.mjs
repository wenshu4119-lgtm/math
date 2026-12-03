import { readingA } from './english-reading-a.mjs';
import { readingB } from './english-reading-b.mjs';
import { readingC } from './english-reading-c.mjs';
import { extraReadingA } from './english-reading-extra-a.mjs';
import { extraReadingB } from './english-reading-extra-b.mjs';
import { extraReadingC } from './english-reading-extra-c.mjs';
import { clozeA } from './english-cloze-a.mjs';
import { clozeB } from './english-cloze-b.mjs';
import { clozeC } from './english-cloze-c.mjs';
import { restoreA } from './english-restore-a.mjs';
import { restoreB } from './english-restore-b.mjs';
import { restoreC } from './english-restore-c.mjs';
import { grammarA } from './english-grammar-a.mjs';
import { grammarB } from './english-grammar-b.mjs';
import { writingA } from './english-writing-a.mjs';
import { writingB } from './english-writing-b.mjs';

export function buildEnglish() {
  return [
    ...clozeA(), ...clozeB(), ...clozeC(),
    ...readingA(), ...extraReadingA,
    ...readingB(), ...extraReadingB,
    ...readingC(), ...extraReadingC,
    ...restoreA(), ...restoreB(), ...restoreC(),
    ...grammarA(), ...grammarB,
    ...writingA, ...writingB
  ];
}
