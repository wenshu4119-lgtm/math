import { DatabaseSync } from 'node:sqlite';
import senior from './senior-math-d1.cjs';

export function cleanupFixtures(t) {
  const math = new DatabaseSync(':memory:');
  t.after(() => math.close());
  const SENIOR_MATH_HANDOUT_DB = senior.d1(math, ['migrations/20270101_senior_math_handouts.sql',
    'migrations/20270102_senior_math_handout_students.sql']);
  senior.loadQuestions(math);
  const objects = new Map();
  const DOWNLOADS_BUCKET = {
    async delete(keys) {
      for (const key of [keys].flat()) objects.delete(key);
    },
    async list({ prefix, include, cursor }) {
      if (!include.includes('customMetadata')) throw new Error('missing custom metadata');
      const entries = [...objects].filter(([key]) => key.startsWith(prefix) && (!cursor || key > cursor)).sort();
      return { objects: entries.slice(0, 1).map(([key, studentId]) => ({ key, customMetadata: { studentId } })),
        truncated: entries.length > 1, cursor: entries[0]?.[0] };
    }
  };
  return { env: { SENIOR_MATH_HANDOUT_DB, DOWNLOADS_BUCKET }, math, objects };
}
