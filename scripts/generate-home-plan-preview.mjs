import { writeFileSync } from 'node:fs';
import { buildDynamicPlan } from '../dynamic-plan-engine.mjs';

const cases = {
  art: { subject: 'all', startScore: 300, min: 300, max: 480 },
  chinese: { subject: 'cn', startScore: 75, min: 90, max: 125 }
};
const step = 5;
const entries = Object.entries(cases).map(([key, { subject, startScore, min, max }]) => {
  const rows = [];
  let days;
  for (let targetScore = min; targetScore <= max; targetScore += step) {
    const { delivery } = buildDynamicPlan({ delivery: true, stage: 'art_culture', studyMode: 'full_time',
      startDate: '2026-12-07', examDate: '2027-05-24', subject, startScore, targetScore });
    days = delivery.effectiveDays;
    rows.push([delivery.lessonCount, delivery.requiredDailyMinutes]);
  }
  return [key, { startScore, min, max, days, step, rows }];
});

const generated = entries.map(([key, value]) => `  ${key}: ${JSON.stringify(value)}`).join(',\n');
writeFileSync(new URL('../public/js/wyj-home-plan.js', import.meta.url),
  `// Run node scripts/generate-home-plan-preview.mjs after a score engine change.\nwindow.WYJHomePlan = {\n${generated}\n};\n`);
