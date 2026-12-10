function normalize(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/\\(?:left|right)\b|\\[()[\]]|[$\s]/g, '')
    .replace(/\\(?:d|t)?frac\{([+-]?\d+)\}\{([+-]?\d+)\}/g, '$1/$2')
    .replace(/\\sqrt\{(\d+)\}|根号(\d+)|sqrt\((\d+)\)/g, (_, latex, chinese, ascii) => '√' + (latex || chinese || ascii))
    .replace(/\\(?:times|cdot)\b|[×·]/g, '*')
    .replace(/\\pi\b|π/g, 'π').replace(/\\circ\b/g, '°')
    .replace(/(?:\^)?°/g, '°').replace(/\\%/g, '%')
    .replace(/[−–—]/g, '-').replace(/[。；;]/g, ',').replace(/[,，。]$/, '')
    .replace(/^(?:参考)?答案[：:]?/, '');
}

const UNITS = /(?:平方厘米|平方米|立方厘米|立方米|厘米|毫米|千米|米|千克|克|小时|分钟|秒|次|件|个|袋|人|元|°)$/;

function rational(value) {
  if (value.endsWith('%')) {
    const percent = rational(value.slice(0, -1));
    return percent ? [percent[0], 100n * percent[1]] : null;
  }
  if (!/^[+-]?(?:\d{1,24}(?:\.\d{1,18})?|\.\d{1,18}|\d{1,24}\/[+-]?\d{1,24})$/.test(value)) return null;
  if (value.includes('/')) {
    const [a, b] = value.split('/').map(BigInt);
    return b === 0n ? null : [a, b];
  }
  const [integer, fraction = ''] = value.replace(/^[+-]/, '').split('.');
  const numerator = BigInt((integer || '0') + fraction) * (value.startsWith('-') ? -1n : 1n);
  return [numerator, 10n ** BigInt(fraction.length)];
}

export function matchesJuniorMathAnswer(input, expected) {
  let given = normalize(input);
  let key = normalize(expected);
  if (!given || !key) return false;
  if (given === key) return true;
  // When the stem already fixes a single unknown, allow the value without
  // repeating that variable. A different variable or an incomplete list fails.
  const assigned = key.match(/^([a-z])=(.+)$/);
  if (assigned && !assigned[2].includes('=') && !/[，,或∪]/.test(assigned[2])) {
    key = assigned[2];
    if (given.startsWith(assigned[1] + '=')) given = given.slice(2);
  }
  const unit = key.match(UNITS)?.[0];
  if (unit) {
    key = key.slice(0, -unit.length);
    if (given.endsWith(unit)) given = given.slice(0, -unit.length);
  }
  if (given === key) return true;
  const givenValue = rational(given);
  const keyValue = rational(key);
  return Boolean(givenValue && keyValue && givenValue[0] * keyValue[1] === keyValue[0] * givenValue[1]);
}

if (typeof window !== 'undefined') window.matchesJuniorMathAnswer = matchesJuniorMathAnswer;
