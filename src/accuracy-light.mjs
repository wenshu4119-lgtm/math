import '../public/shared/accuracy-light.js';
const { accuracyLight, scale, green, yellow } = globalThis.MrxuAccuracy;
export { accuracyLight };

// The qbank upsert has to aggregate latest answers and determine the light
// inside a single D1 transaction. Only fixed SQL field names are used here.
export const masteryLightSql = `CASE
  WHEN graded IS NULL OR graded<=0 OR mastered IS NULL OR mastered<0 OR mastered>graded THEN 'gray'
  WHEN mastered * ${scale} >= graded * ${green} THEN 'green'
  WHEN mastered * ${scale} >= graded * ${yellow} THEN 'yellow' ELSE 'red' END`;

export function practiceLight(record) {
  return accuracyLight(Number(record?.correct || 0), Math.max(0,Number(record?.attempts || 0)-Number(record?.pending || 0)));
}
