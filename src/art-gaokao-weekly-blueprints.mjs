const single = points => ({ kind: 'single', points });
const multiple = (points, grading) => ({ kind: 'multiple', points, grading });
const fill = (points, grading) => ({ kind: 'fill', points, grading });
const written = points => ({ kind: 'subjective', points });
const series = (count, slot) => Array.from({ length: count }, () => slot);
const section = (key, label, slots, { tagged = false, shared = false } = {}) =>
  ({ key, label, slots, tagged, shared });

const hubei = '2025 湖北选择性考试';
const national = '2025 新高考全国一卷';

function blueprint(title, region, durationMinutes, sections, note = '') {
  const slots = sections.flatMap(entry => entry.slots);
  const totalPoints = slots.reduce((total, slot) => total + slot.points, 0);
  return Object.freeze({ title, region, durationMinutes, sections, totalPoints, questionCount: slots.length, note });
}

const objective = (count, points) => section('single', '单项选择题', series(count, single(points)));
const subjective = (points, label = '非选择题') => section('written', label, points.map(written));
const reading = (key, label, slots) => section(key, label, slots, { tagged: true, shared: true });
const keyed = (key, label, slots) => section(key, label, slots, { tagged: true });
const writtenConversion = '英语采用全国一卷笔试结构，不含听力。笔试原始满分 120 分，按 1.25 倍折算为 150 分。';

export const GAOKAO_WEEKLY_BLUEPRINTS = Object.freeze({
  cn: blueprint('语文', '新高考全国卷语文标准', 150, [
    reading('cn-info', '信息类文本阅读', [single(3), single(3), single(3), written(4), written(6)]),
    reading('cn-literature', '文学类文本阅读', [single(3), single(3), written(4), written(6)]),
    reading('cn-classical', '文言文阅读', [
      multiple(3, { maxSelections:3, pointsPerCorrectSelection:1 }), single(3), single(3), written(8), written(5)
    ]),
    reading('cn-poetry', '古代诗歌阅读', [single(3), written(6)]),
    keyed('cn-memory', '名篇名句默写', [fill(6, { manual: true })]),
    reading('cn-language', '语言文字运用', [written(4), single(3), single(3), written(4), written(4)]),
    keyed('cn-composition', '写作', [written(60)])
  ], '本卷共 23 题，满分 150 分。语言文字运用题组按同为 18 分的全国Ⅰ卷或Ⅱ卷结构计分。'),
  math: blueprint('数学', national, 120, [
    objective(8, 5),
    section('multiple', '多项选择题', series(3, multiple(6, { nationalMath: true }))),
    section('fill', '填空题', series(3, fill(5))),
    subjective([13, 15, 15, 17, 17], '解答题')
  ]),
  en: blueprint('英语', national, 120, [
    ...[3, 4, 4, 4].map((count, index) => {
      const letter = String.fromCharCode(65 + index);
      return reading('en-reading-' + letter.toLowerCase(), '阅读理解 ' + letter, series(count, single(3.125)));
    }),
    reading('en-gap', '阅读七选五', series(5, single(3.125))),
    reading('en-cloze', '完形填空', series(15, single(1.25))),
    reading('en-grammar', '语法填空', series(10, fill(1.875))),
    keyed('en-letter', '应用文写作', [written(18.75)]),
    keyed('en-continuation', '读后续写', [written(31.25)])
  ], writtenConversion),
  phys: blueprint('物理', hubei, 75, [
    objective(7, 4),
    section('multiple', '多项选择题', series(3, multiple(4, { subsetPoints: 2 }))),
    subjective([8, 9, 10, 15, 18])
  ]),
  hist: blueprint('历史', hubei, 75, [
    objective(15, 3), subjective([14, 15, 14, 12], '材料分析题')
  ]),
  politics: blueprint('政治', hubei, 75, [
    objective(16, 3), subjective([9, 18, 10, 15], '材料分析题')
  ]),
  geo: blueprint('地理', hubei, 75, [
    objective(15, 3), subjective([18, 17, 20], '综合题')
  ]),
  chem: blueprint('化学', hubei, 75, [
    objective(15, 3), subjective([14, 13, 14, 14])
  ]),
  bio: blueprint('生物', hubei, 75, [
    objective(18, 2), subjective([16, 16, 16, 16])
  ], '客观题数量与分值、主观题数量与合计按湖北卷。各主观题分值采用校内卷面分配。')
});

export const GAOKAO_WEEKLY_CORE = ['cn', 'math', 'en'];
const DEFAULT_ELECTIVES = ['hist', 'geo', 'politics'];
const SUBJECT_ALIASES = {
  chinese: 'cn', 语文: 'cn', 数学: 'math', english: 'en', 英语: 'en', history: 'hist', 历史: 'hist',
  geography: 'geo', 地理: 'geo', politics: 'politics', 思想政治: 'politics', 政治: 'politics',
  physics: 'phys', 物理: 'phys', chemistry: 'chem', 化学: 'chem', biology: 'bio', 生物: 'bio'
};

export function weeklySubject(value) {
  const subject = typeof value === 'string' ? value : value?.key ?? value?.subjectKey;
  const normalized = SUBJECT_ALIASES[subject] || subject;
  return Object.hasOwn(GAOKAO_WEEKLY_BLUEPRINTS, normalized) ? normalized : '';
}

export function selectGaokaoWeeklySubjects(...sources) {
  for (const source of sources) {
    let entries;
    try { entries = typeof source === 'string' ? JSON.parse(source) : source; } catch { continue; }
    if (!Array.isArray(entries)) continue;
    const electives = [...new Set(entries.map(weeklySubject))]
      .filter(subject => subject && !GAOKAO_WEEKLY_CORE.includes(subject));
    if (!electives.length && !entries.some(weeklySubject)) continue;
    const configured = electives.length === 3;
    return { subjectKeys: [...GAOKAO_WEEKLY_CORE, ...electives], configured };
  }
  return { subjectKeys: [...GAOKAO_WEEKLY_CORE, ...DEFAULT_ELECTIVES], configured: true };
}
