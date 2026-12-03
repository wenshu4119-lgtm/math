import { englishWarmups } from './warmup-english.mjs';
import { geographyWarmups } from './warmup-geography.mjs';
import { chemistryWarmups, physicsWarmups } from './warmup-science.mjs';

const targets = {
  en: {
    plural: 'c1_i2', uncountable: 'c1_i3', genitive: 'c1_i7', reflexive: 'c5_i3', pronoun: 'c5_i2',
    article: 'c9_i1', definite: 'c9_i2', adjective: 'c3_i3', adverb: 'c4_i3', comparison: 'c3_i2',
    preposition: 'c7_i4', conjunction: 'c8_i1', auxiliary: 'c2_i5', sentence: 'c15_i1',
    present: 'c16_i2', past: 'c16_i3', future: 'c16_i4', progressive: 'c16_i5',
    pastProgressive: 'c16_i6', perfect: 'c16_i7',
  },
  geo: { coordinate: 'c1_i3', ocean: 'c28_i1', continent: 'c28_i1', boundary: 'c28_i1', climate: 'c28_i3' },
  phys: {
    speed: 'c1_i11', motion: 'c1_i3', displacement: 'c1_i6', gravity: 'c3_i1', inertia: 'c4_i3',
    friction: 'c3_i8', balance: 'c3_i24', reaction: 'c3_i10', series: 'c11_i12', parallel: 'c11_i12',
    ohm: 'c11_i3', meter: 'c11_i15', work: 'c8_i1',
  },
  chem: {
    classification: 'c1_i1', change: 'c1_i2', formula: 'c1_i1', atom: 'c25_i1', ion: 'c2_i1',
    balance: 'c3_i4', periodic: 'c25_i3', separation: 'c29_i1', indicator: 'c28_i2', lab: 'c28_i2',
  },
};

export const warmupQuestions = Object.entries({
  en: englishWarmups, geo: geographyWarmups, phys: physicsWarmups, chem: chemistryWarmups,
}).flatMap(([subject, items]) => items.map(([key, topic, stem, choices, answer, analysis]) => {
  const target = targets[subject][key];
  if (!target) throw new Error(`Unknown warmup target ${subject}/${key}`);
  return { subject, nodeId: `senior_${subject}_${target}`, topic, stem, options: choices.split('|'), answer, analysis };
}));
