const SUPERSCRIPT = '⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ';
const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
const RELATION = /([=<>≤≥≠≈∈∉⊆⊊⊂→])/u;
const DELIMITER = /[\n,，、。;；?？:：]/u;
const CONCLUSION = /(?:因此|所以|综上(?:所述)?|最终(?:结果|答案)?|结论\s*[:：]|故(?:得|有)?(?=[\s$A-Za-z\d])|最后(?:求得|可得)?)/gu;
const BRIDGES = /(?:参考答案|标准答案|答案|求得|解得|算得|得到|可得|代入(?:计算)?|由题意|则有|可知|答|解)[:：]?/gu;
const CONTRADICTION = /不正确|不等于|不成立|不是|错误|不对|无解|不存在|\b(?:not|incorrect|wrong)\b/iu;
const DIRECTION = /向[东南西北内外上下左右]|(?:顺|逆)时针|(?:正|反)向/gu;
const SCIENCE_ATOM = /[\p{Script=Greek}A-Za-z0-9]/u;
const LABEL = /^∠?[A-Za-z\p{Script=Greek}][A-Za-z\p{Script=Greek}0-9_'′]*(?:\([\p{L}\d]+\))?$/u;
const UNITS = /^(?:mol|mg|kg|g|mm|cm|km|m|ms|s|min|h|N|Pa|kPa|J|kJ|W|kW|V|mV|A|mA|Ω|Hz|K|L|mL|℃|°C|°|rad|米|千米|厘米|毫米|秒|小时|分钟|牛顿|克|千克|焦耳|瓦特|伏特|安培|帕斯卡|升|毫升|摩尔)(?:\^[+-]?\d+)?$/u;
const UNIT_SYMBOLS = new Map([
  ['米', 'm'], ['千米', 'km'], ['厘米', 'cm'], ['毫米', 'mm'], ['秒', 's'], ['小时', 'h'],
  ['分钟', 'min'], ['牛顿', 'N'], ['克', 'g'], ['千克', 'kg'], ['焦耳', 'J'], ['瓦特', 'W'],
  ['伏特', 'V'], ['安培', 'A'], ['帕斯卡', 'Pa'], ['升', 'L'], ['毫升', 'mL'], ['摩尔', 'mol']
]);
const CHEMICAL_FORMULA = /^\d*[A-Z][a-z]?\d*(?:[A-Z][a-z]?\d*)*(?:\^\d+)?[+-]?$/u;
const BIOLOGICAL_FORMULA = /^(?:(\p{L})\1)+$/iu;

function chemistry(subject) {
  return /^(?:chem(?:istry)?|化学)$/iu.test(subject ?? '');
}

function math(subject) {
  return /^(?:math(?:ematics)?|数学)$/iu.test(subject ?? '');
}

function biology(subject) {
  return /^(?:bio(?:logy)?|生物)$/iu.test(subject ?? '');
}

function scienceSource(value, subject) {
  const formatIndices = (symbol, from, to) => [...symbol].map(char => to[from.indexOf(char)]).join('');
  const isChemistry = chemistry(subject);
  return String(value ?? '')
    // Recover exponent notation before NFKC maps the superscript in 2ⁿ to an ordinary n.
    .replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+/gu, index => '^{' + formatIndices(index, SUPERSCRIPT, '+-0123456789n') + '}')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]+/gu, index => (isChemistry ? '' : '_') + formatIndices(index, SUBSCRIPT, '0123456789'))
    .normalize('NFKC')
    .replace(/\\(?:left|right)\b|\\[()[\]]/gu, '')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/gu, (_, numerator, denominator) =>
      (/[+*/-]/u.test(numerator) && !/^[+-]?\d+(?:\.\d+)?$/u.test(numerator) ? '(' + numerator + ')' : numerator)
      + '/' + (/[+*/-]/u.test(denominator) && !/^[+-]?\d+(?:\.\d+)?$/u.test(denominator) ? '(' + denominator + ')' : denominator))
    .replace(/(?:\\sqrt\s*\{([^{}]+)\}|(?:sqrt|√)\s*\(([^()]+)\)|(?:根号|√)\s*(\d+(?:\.\d+)?|[a-z](?![\da-z_^])))/giu,
      (_, latex, grouped, bare) => '√(' + (latex ?? grouped ?? bare).trim() + ')')
    .replace(/\\(?:times)\b|[×✕]/gu, '*')
    .replace(/\\cdot\b|[·⋅∙]/gu, isChemistry ? '·' : '*')
    .replace(/\\div\b|[÷]/gu, '/')
    .replace(/\\leq?\b|<=/gu, '≤').replace(/\\geq?\b|>=/gu, '≥')
    .replace(/\\neq?\b|!=/gu, '≠').replace(/\\approx\b|~/gu, '≈')
    .replace(/\\notin\b/gu, '∉').replace(/\\in\b/gu, '∈')
    .replace(/\\subseteq\b/gu, '⊆').replace(/\\subsetneq\b/gu, '⊊').replace(/\\subset\b/gu, '⊂')
    .replace(/\\(?:to|rightarrow)\b|->/gu, '→')
    .replace(/\\(pi|Delta|delta|rho|mu|theta|omega|Omega|alpha|beta|gamma|varphi|phi|lambda|sigma|varepsilon)\b/gu,
      (_, name) => ({ pi: 'π', Delta: 'Δ', delta: 'δ', rho: 'ρ', mu: 'μ', theta: 'θ', omega: 'ω', Omega: 'Ω', alpha: 'α', beta: 'β', gamma: 'γ', varphi: 'φ', phi: 'φ', lambda: 'λ', sigma: 'σ', varepsilon: 'ε' })[name])
    .replace(/\\(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|log|ln|lg|exp|lim)\b/gu, '$1')
    .replace(/\\pm\b/gu, '±').replace(/\\mp\b/gu, '∓').replace(/\\infty\b/gu, '∞')
    .replace(/\\circ\b|\^°/gu, '°').replace(/\\%/gu, '%')
    .replace(/\\(?:mathrm|text|operatorname)\s*\{([^{}]*)\}/gu, '$1')
    .replace(/\\mathbb\s*\{([NZQR])\}/gu, '$1')
    .replace(/\\(cap|cup|mid)\b/gu, (_, name) => ({ cap: '∩', cup: '∪', mid: '|' })[name])
    .replace(/\\[,;!]|\\quad\b/gu, ' ').replace(/\\([{}])/gu, '$1')
    .replace(/\{\s*([\p{L}\d])\s*\}(?=\s*[_^])/gu, '$1')
    .replace(/([_^])\s*\{\s*([+-]?[\p{L}\d]+|\d*[+-]|\*)\s*\}/gu, '$1$2')
    .replace(/_(?=\d)/gu, isChemistry ? '' : '_')
    .replace(/[−–—]/gu, '-').replace(/(?<=[A-Za-z\p{Script=Greek}])['’]/gu, '′')
    .replace(/[\u200b\u2060\ufeff]/gu, ' ')
    .replace(/\r\n?/gu, '\n');
}

export function normalizeScienceAnswer(value, { subject } = {}) {
  const normalized = scienceSource(value, subject).replace(/^\s*(?:(?:参考|标准)?答案|答)\s*[:：]\s*/u, '')
    .replace(/\$/gu, '')
    .replace(/(?:\.(?=$|\s)|[“”"‘《》〈〉「」『』【】])/gu, '')
    .replace(/(?<=\p{Script=Han})[-*\s]+(?=\p{Script=Han})/gu, '')
    .replace(/(?<=[\p{Script=Han}])[,.!?;:、。；：！？]+|[,.?;:、。；：？]+(?=[\p{Script=Han}])|[,.?;:、。；：？]+$/gu, '')
    // Collapse optional space between trig/log function name and its Greek/single-letter argument (e.g. "sin α" -> "sinα").
    .replace(/\b(arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg)\s+(?=[αβγθφπa-z(])/giu, '$1')
    // A space inside a number or between adjacent variables is significant.
    .replace(/(?<=\d)\s+(?=\.?\d)|(?<=[A-Za-z])\s+(?=[A-Za-z])/gu, '\u001f')
    .replace(/(?<=[\d)\]}%°])\s+(?=[\p{Script=Greek}A-Za-z][\p{Script=Greek}A-Za-z0-9_′]*\s*[=<>≤≥≠≈])/gu, '\u001f')
    .replace(/\s/gu, '');
  return unwrapExpression(normalized);
}

const TRIG_COMPACT_EQ = /^(?:[+-]?(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg)\([^()]+\)|[+-]?(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc)[αβγθφa-z]|±?[01])$/iu;

export function canonicalizeMathKeyboard(value, reference) {
  const ref = String(reference ?? '');
  let out = String(value ?? '');
  // Only alias lowercase Latin keyboard fallbacks when the reference uses the
  // corresponding Greek letter and does NOT independently use that Latin letter.
  const refWithoutFuncs = ref.replace(/\b(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg|exp|lim)\b/giu, '');
  if (refWithoutFuncs.includes('α') && !/(?<![A-Za-z])a(?![A-Za-z])/u.test(refWithoutFuncs)) {
    out = out.replace(/(?<=(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg))a(?![A-Za-z])/giu, 'α');
    out = out.replace(/(?<![A-Za-z])a(?![A-Za-z])/gu, 'α');
  }
  if (refWithoutFuncs.includes('β') && !/(?<![A-Za-z])b(?![A-Za-z])/u.test(refWithoutFuncs)) {
    out = out.replace(/(?<=(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg))b(?![A-Za-z])/giu, 'β');
    out = out.replace(/(?<![A-Za-z])b(?![A-Za-z])/gu, 'β');
  }
  if (refWithoutFuncs.includes('π') && !/(?<![A-Za-z])pi(?![A-Za-z])/iu.test(refWithoutFuncs)) {
    out = out.replace(/(?<![A-Za-z])pi(?![A-Za-z])/giu, 'π');
  }
  if (refWithoutFuncs.includes('θ') && !/(?<![A-Za-z])theta(?![A-Za-z])/iu.test(refWithoutFuncs)) {
    out = out.replace(/(?<![A-Za-z])theta(?![A-Za-z])/giu, 'θ');
  }
  return out;
}

export function extractEquationPromptLhs(blankPrompt) {
  const raw = String(blankPrompt ?? '').replace(/\$/gu, ' ').trim();
  const match = /(?:^|[\n；;，,（(）)\d.、：:])\s*([A-Za-z\p{Script=Greek}\\][^=；;，,\n]{0,40})=\s*$/u.exec(raw);
  if (!match) return '';
  const lhs = normalizeScienceAnswer(match[1], { subject: 'math' });
  return /[A-Za-z\p{Script=Greek}]/u.test(lhs) ? lhs : '';
}

export function isTrigOrFunctionFormula(value) {
  const text = String(value ?? '');
  return /\b(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg)\b/iu.test(text)
    && TRIG_COMPACT_EQ.test(text.replace(/^[+-]?/, ''));
}

function formulaChunks(source) {
  const chunks = [];
  let start = 0;
  let depth = 0;
  let final = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if ('([{'.includes(char)) depth++;
    else if (')]}'.includes(char)) depth = Math.max(0, depth - 1);
    const decimalPoint = char === '.' && /\d/u.test(source[index + 1] ?? '');
    if (depth || !(char === '\u001e' || DELIMITER.test(char) || (char === '.' && !decimalPoint))) continue;
    chunks.push({ text: source.slice(start, index), final });
    start = index + 1;
    final ||= char === '\u001e';
  }
  chunks.push({ text: source.slice(start), final });
  return chunks;
}

function unwrapExpression(value) {
  const containsRelation = RELATION.test(value);
  const atom = /^\(+([^()]+)\)+$/u.exec(value)?.[1] ?? '';
  if (!containsRelation && !LABEL.test(atom) && !/^\(+[+\-√]?(?:\d|\.\d)[^,，]*\)$/u.test(value)) return value;
  let text = value;
  const wrapped = containsRelation ? /^(?:\(.*\)|\[.*\]|\{.*\})$/u : /^\(.*\)$/u;
  while (wrapped.test(text)) {
    let depth = 0;
    const endsEarly = [...text].some((char, index) => {
      if ('([{'.includes(char)) depth++;
      else if (')]}'.includes(char)) depth--;
      return depth === 0 && index < text.length - 1;
    });
    if (endsEarly) break;
    text = text.slice(1, -1);
  }
  return text;
}

function splitKnownAssignments(text, knownAssignments) {
  if (!knownAssignments.length || text.includes(' ')) return [text];
  const matches = [];
  let remaining = text;
  // A missing delimiter can be recovered only through a complete match of
  // named assignments already present in the reference or its worked steps.
  while (remaining) {
    const match = knownAssignments.find(assignment => remaining.startsWith(assignment));
    if (!match) return [text];
    matches.push(match);
    remaining = remaining.slice(match.length);
  }
  return matches.length > 1 ? matches : [text];
}

function expressions(value, subject, knownAssignments = []) {
  const source = scienceSource(value, subject).replace(/\(\d+(?:\.\d+)?分\)/gu, '')
    .replace(/(^|\n)\s*(?:\(\d+\)|第\d+[步题])\s*/gu, '$1')
    .replace(CONCLUSION, '\u001e')
    .replace(BRIDGES, ' ')
    .replace(/\$/gu, ' ')
    .replace(/[“”"‘《》〈〉「」『』【】]/gu, '')
    .replace(/(?<=\d)(?:平方|立方)?(?:千米|厘米|毫米|米|小时|分钟|秒|牛顿|千克|克|焦耳|瓦特|伏特|安培|帕斯卡|摩尔|毫升|升)/gu,
      unit => UNIT_SYMBOLS.get(unit) ?? (UNIT_SYMBOLS.get(unit.slice(2)) ?? unit) + (unit.startsWith('平方') ? '^2' : '^3'));
  const expressions = [];
  const prose = [];
  for (const { text, final } of formulaChunks(source)) {
    let context = '';
    for (const piece of text.split(/(\p{Script=Han}+)/gu)) {
      const part = piece.trim();
      if (!part) continue;
      if (/^\p{Script=Han}+$/u.test(part)) {
        if (!/^(?:并且|且|或者|或|和|为|是|用|由|取|计算|计算得|公式|代入公式|用公式|化简|化简得|有|得|记作|结论)$/u.test(part)) {
          context += part;
          prose.push({ text: part, final });
        }
        continue;
      }
      // Whitespace may substitute for punctuation between assignments, but keep the
      // spaces within a single expression (such as x = 2 m/s).
      const subparts = part.split(/(?<=[\d\p{L})\]}%°])\s+(?=(?:[\p{Script=Greek}A-Za-z][\p{Script=Greek}A-Za-z0-9_′]*\s*[=<>≤≥≠≈]|\d|\.\d))/gu);
      const normalized = subparts.map(entry => unwrapExpression(entry.trim().replace(/\s*([=<>≤≥≠≈∈∉⊆⊊⊂→^*/+()-])\s*/gu, '$1')
        .replace(/(?<=\d)\s+(?=[\p{L}°])/gu, '')));
      for (const text of normalized.flatMap(entry => splitKnownAssignments(entry, knownAssignments))) {
        if (!SCIENCE_ATOM.test(text)) {
          continue;
        }
        const parts = text.split(RELATION);
        if (/[\s\\]/u.test(text) || (parts.length > 1 && !parts.every(Boolean))) {
          if (parts.length > 1) expressions.push({ text, final, parts, context, invalid: true });
          else prose.push({ text, final });
          continue;
        }
        if ((parts.length > 1 && parts.every(Boolean)) || /^[+-]?(?:\d|\.\d)|^√|^[([{]\S+[,，∪∩]\S+[)\]}]$/u.test(text)
          || (chemistry(subject) && CHEMICAL_FORMULA.test(text))
          || (biology(subject) && (BIOLOGICAL_FORMULA.test(text) || (/\d/u.test(text) && CHEMICAL_FORMULA.test(text))))) {
          expressions.push({ text, final, parts, context });
          context = '';
        } else {
          prose.push({ text, final });
        }
      }
    }
  }
  return { expressions, prose };
}

function measurement(text) {
  const unit = /^(.*?[\d)%])((?:[\p{L}°℃]+(?:\^[+-]?\d+)?)(?:[*/][\p{L}°℃]+(?:\^[+-]?\d+)?)*)$/u.exec(text);
  if (!unit || !unit[2].split(/[*/]/u).every(symbol => UNITS.test(symbol))) return { value: text, unit: '' };
  return { value: unit[1], unit: unit[2] };
}

function comparableUnit(unit) {
  const powers = new Map();
  for (const token of unit.matchAll(/([*/])?([\p{L}°℃]+)(?:\^([+-]?\d+))?/gu)) {
    const [, operation, symbol, exponent] = token;
    const power = (operation === '/' ? -1 : 1) * (exponent === undefined ? 1 : Number(exponent));
    powers.set(symbol, (powers.get(symbol) || 0) + power);
  }
  return [...powers].filter(([, power]) => power !== 0).sort().map(([symbol, power]) => symbol + '^' + power).join('*');
}

// Evaluate bounded numeric expressions only. This checks arithmetic in an
// unfamiliar intermediate step without executing author or student input.
function evaluate(text) {
  if (text.length > 100) return null;
  const tokens = text.match(/(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?|[()+*/^%√π-]/giu);
  if (!tokens || tokens.join('') !== text || tokens.some(token => token.replace(/\D/gu, '').length > 15
      || /e[+-]?\d{3,}$/iu.test(token))) return null;
  let position = 0;
  const next = () => tokens[position++];
  const look = () => tokens[position];
  function atom() {
    const token = next();
    if (token === '+' || token === '-') {
      const value = power();
      return token === '-' ? -value : value;
    }
    if (token === '√') return Math.sqrt(atom());
    if (token === 'π') return Math.PI;
    if (token === '(') {
      const value = sum();
      return next() === ')' ? value : NaN;
    }
    return token !== undefined ? Number(token) : NaN;
  }
  function power() {
    let value = atom();
    if (look() === '%') {
      next();
      value /= 100;
    }
    if (look() === '^') {
      next();
      const exponent = power();
      value = Math.abs(exponent) <= 100 ? value ** exponent : NaN;
    }
    return value;
  }
  function product() {
    let value = power();
    while (look() === '*' || look() === '/') {
      const op = next();
      const rhs = power();
      value = op === '*' ? value * rhs : value / rhs;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (look() === '+' || look() === '-') {
      const op = next();
      const rhs = product();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  }
  const value = sum();
  return position === tokens.length && Number.isFinite(value) ? value : null;
}

const DECIMAL = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/u;

function sameValue(given, expected, { numeric = true, allowUnitless = false } = {}) {
  if (given === expected) return true;
  if (!numeric) return false;
  const left = measurement(given);
  const right = measurement(expected);
  if (comparableUnit(left.unit) !== comparableUnit(right.unit)
    && !(allowUnitless && !left.unit && right.unit && !/°/u.test(right.unit))) return false;
  if (DECIMAL.test(left.value) && DECIMAL.test(right.value)) {
    const canonical = value => value.replace(/^\+/u, '').replace(/^(-?)0+(?=\d)/u, '$1')
      .replace(/^(-?)\./u, '$10.').replace(/(\.\d*?)0+$/u, '$1').replace(/\.$/u, '').replace(/^-0$/u, '0');
    return canonical(left.value) === canonical(right.value);
  }
  const a = evaluate(left.value);
  const b = evaluate(right.value);
  return a !== null && b !== null && Math.abs(a - b) <= 8 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b));
}

function points(items) {
  return items.flatMap(({ parts, text, final, context, invalid }) => {
    if (invalid) return [{ text, final, context, relation: true }];
    if (parts.length === 1) return [{ value: text, text, final, context }];
    if (parts.every((part, index) => index % 2 === 0 || part === '=')) {
      const [first] = parts;
      const label = LABEL.test(first) ? first : undefined;
      const values = parts.filter((_, index) => index % 2 === 0);
      if (!label && values.length === 2 && LABEL.test(values[1])) {
        return [{ label: values[1], value: first, text, final, context, terminal: true }];
      }
      if (label) {
        const amounts = values.slice(1);
        const arithmetic = amounts.length > 1 && amounts.every(value => evaluate(measurement(value).value) !== null) ? amounts : null;
        return amounts.map((value, index) =>
          ({ label, value, text: label + '=' + value, final, context, arithmetic, terminal: index === amounts.length - 1 }));
      }
      if (values.every(value => evaluate(measurement(value).value) !== null)) {
        return [{ value: values.at(-1), text, final, context, arithmetic: values }];
      }
    }
    const reversed = parts.length === 3 && evaluate(measurement(parts[0]).value) !== null && LABEL.test(parts[2]);
    const inversion = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '≠': '≠', '≈': '≈' };
    const related = reversed && inversion[parts[1]] ? parts[2] + inversion[parts[1]] + parts[0] : text;
    return [{ text, related, final, context, relation: true }];
  });
}

function samePoint(given, expected, { allowBare = false, allowLabel = false, ...valueOptions } = {}) {
  if (given.relation || expected.relation) return (given.related ?? given.text) === (expected.related ?? expected.text);
  if (given.label !== expected.label && !(allowBare && !given.label) && !(allowLabel && !expected.label)) return false;
  return sameValue(given.value, expected.value, valueOptions);
}

function trueArithmetic(point) {
  if (!point.arithmetic) return false;
  const values = point.arithmetic.map(value => measurement(value));
  return values.every(value => sameValue(value.value, values[0].value))
    && new Set(values.filter(value => value.unit).map(value => comparableUnit(value.unit))).size <= 1;
}

// Word exports often wrap a finite set in a one-column alignment environment.
// Keep delimiter type and use reduced rationals. No floating-point tolerance or eval.
function rangeNotation(value) {
  return String(value).normalize('NFKC').replace(/[−﹣]/gu,'-')
    .replace(/\\(?:left|right|displaystyle|textstyle)(?![a-z])/gu,'')
    .replace(/\\begin\s*\{array\}\s*\{[lcr]\}|\\end\s*\{array\}/gu,'')
    .replace(/\\(?:d|t)?frac\s*\{\s*([+-]?\d+)\s*\}\s*\{\s*([+-]?\d+)\s*\}/gu,'$1/$2')
    .replace(/\\(?:leqslant|leq|le)(?![a-z])|<=/gu,'≤').replace(/\\(?:geqslant|geq|ge)(?![a-z])|>=/gu,'≥')
    .replace(/\\lt(?![a-z])/gu,'<').replace(/\\gt(?![a-z])/gu,'>')
    .replace(/\\infty/gu,'∞').replace(/\\in(?![a-z])/gu,'∈').replace(/\\cup(?![a-z])/gu,'∪')
    .replace(/\\(?:varnothing|emptyset)/gu,'∅').replace(/\\([{}])/gu,'$1')
    .replace(/\\[(),!;]|[\s$]/gu,'').replace(/、/gu,',');
}

function rational(value) {
  if (/^[+-]?∞$/u.test(value)) return value.startsWith('-') ? '-∞' : '+∞';
  if (!/^[+-]?(?:\d{1,40}(?:\.\d{1,40})?|\.\d{1,40}|\d{1,40}\/[+-]?\d{1,40})$/u.test(value)) return null;
  const [whole, frac=''] = value.split('.');
  const [num,den='1'] = value.split('/');
  let n = BigInt(frac ? whole+frac : num);
  let d = frac ? 10n ** BigInt(frac.length) : BigInt(den);
  if (!d) return null;
  if (d < 0n) { d = -d; n = -n; }
  let a = n < 0n ? -n : n, b = d;
  while (b) [a,b] = [b,a%b];
  return String(n/a) + '/' + String(d/a);
}

function interval(value) {
  const literal = value.match(/^([[(])([^,]+),([^,]+)([\])])$/u);
  let low, high, left, right, variable;
  if (literal) [,left,low,high,right] = literal;
  else {
    const cmp = value.match(/^([^<>≥≤]+)([<≤>≥])([A-Za-z])([<≤>≥])([^<>≥≤]+)$/u);
    if (!cmp) return null;
    const [,a,op,v,op2,b] = cmp;
    variable = v;
    const forward = '<≤'.includes(op);
    if (forward !== '<≤'.includes(op2)) return null;
    [low,high] = forward ? [a,b] : [b,a];
    left = '≤≥'.includes(forward ? op : op2) ? '[' : '(';
    right = '≤≥'.includes(forward ? op2 : op) ? ']' : ')';
  }
  const x = rational(low), y = rational(high);
  if (!x || !y || x === '+∞' || y === '-∞' || (x==='-∞' && left==='[') || (y==='+∞' && right===']')) return null;
  return { variable, canonical:left+x+','+y+right };
}

function parseRange(raw) {
  const value = raw.replace(/^[A-Za-z](?:=|∈)(?=[{[(∅])/u, '');
  if (value==='∅' || value==='{}') return { kind:'set', canonical:'{}' };
  const set = value.match(/^\{([^{}]+)\}$/u);
  if (set) {
    const values = set[1].split(',').map(rational);
    if (values.some(x => x == null || x.includes('∞'))) return null;
    return { kind:'set', canonical:[...new Set(values)].sort().join(',') };
  }
  const parts = value.split('∪').map(interval);
  if (parts.some(part => !part)) return null;
  const variables = [...new Set(parts.map(part => part.variable).filter(Boolean))];
  if (variables.length>1) return null;
  return { kind:'interval', variable:variables[0], canonical:parts.map(p=>p.canonical).sort().join('∪') };
}

export function pendingFormulaGrade(message='暂时无法核验这种公式写法，请提交老师复核。') {
  return { correct:false, pendingReview:true, conclusionCorrect:false, method:'formula_pending', missingPoints:[], feedback:message };
}

export function compareMathNotation(answer, reference, prompt='') {
  if (String(reference).length>1000 || String(answer).length>1000) return null;
  const key = rangeNotation(reference), actual = rangeNotation(answer);
  const expected = parseRange(key);
  if (!expected) {
    if (/(?:^|=|∈)\{[^{}]+,[^{}]+\}$|^[[()].*,.*[\])]$/.test(key) &&
        !/坐标|数对|向量/.test(prompt)) return pendingFormulaGrade();
    return null;
  }
  const given = parseRange(actual);
  if (!given) {
    if (/^[+\d./,≤≥<>-]+$/.test(actual)) return {correct:false};
    return pendingFormulaGrade();
  }
  if (/坐标|数对|向量/.test(prompt) && (expected.variable || given.variable)) return {correct:false};
  return { correct:given.kind===expected.kind && given.canonical===expected.canonical &&
    !(given.variable && expected.variable && given.variable!==expected.variable) };
}

export function pendingProcessGrade(missingPoints = []) {
  return { correct: false, conclusionCorrect: true, pendingReview: true, method: 'process_pending',
    missingPoints, feedback: '结论正确、过程待评' + (missingPoints.length ? '，请核对' + missingPoints.join('、') : '，请补充可核验的关键步骤。') };
}

export function gradeScienceAnswer(answer, expected, { subject, stepByStep, allowUnitless = false, requireSteps = false } = {}) {
  const reference = expressions(expected, subject);
  if (!reference.expressions.length) return null;
  const referencePoints = points(reference.expressions);
  const stepExplanations = (Array.isArray(stepByStep) ? stepByStep.slice(0, 24) : []).map(step =>
    expressions(typeof step === 'string' ? step : step?.action ?? step?.expression ?? step?.result, subject));
  const knownExpressions = [...reference.expressions, ...stepExplanations.flatMap(step => step.expressions)];
  const knownAssignments = [...new Set(knownExpressions.filter(expression =>
    !expression.invalid && expression.parts.length > 2 && LABEL.test(expression.parts[0])).map(expression => expression.text))]
    .sort((left, right) => right.length - left.length);
  const stepPoints = stepExplanations.flatMap(step => points(step.expressions));
  const allRequired = referencePoints.filter(point => !point.label || point.terminal);
  const afterConclusion = allRequired.filter(point => point.final);
  const finalPoints = afterConclusion.length ? afterConclusion : allRequired;
  const required = finalPoints.filter(point => !point.label || !finalPoints.some(other =>
    other.label === point.label && other !== point && evaluate(measurement(point.value).value) === null
      && evaluate(measurement(other.value).value) !== null));
  const submission = expressions(answer, subject, knownAssignments);
  const submitted = points(submission.expressions);
  const allowBare = required.length === 1;
  const options = { numeric: !chemistry(subject), allowUnitless: allowUnitless && allowBare && math(subject) };
  const finalOptions = { ...options, allowBare, allowLabel: allowBare };
  const unmatched = submitted.slice();
  const missingPoints = required.flatMap(target => {
    const uniqueLabel = target.label && required.filter(point => point.label === target.label).length === 1;
    const latest = uniqueLabel && submitted.findLast(point => point.label === target.label && point.terminal);
    if (latest && !samePoint(latest, target, finalOptions)) return [target.text];
    const match = unmatched.findIndex(point => samePoint(point, target, finalOptions)
      && (allowBare || target.label || !target.context || point.context === target.context));
    if (match === -1) return [target.text];
    unmatched.splice(match, 1);
    return [];
  });
  const flattenProse = parts => normalizeScienceAnswer(parts.map(part => part.text).join(''), { subject });
  const actualProse = flattenProse(submission.prose);
  const requiredProse = afterConclusion.length ? reference.prose.filter(part => part.final) : reference.prose;
  const simpleCount = options.allowUnitless && /^[+-]?\s*\d+(?:\.\d+)?\s*(?:次|件|个|袋|人|元)[。.!]?$/u.test(expected);
  const missingProse = simpleCount ? [] : requiredProse.filter(part => !actualProse.includes(flattenProse([part]))).map(part => part.text);
  missingPoints.push(...missingProse);
  const known = [...referencePoints, ...stepPoints];
  const intermediate = requireSteps ? known.filter(point =>
    (point.label || point.relation || point.arithmetic) && !required.some(target => samePoint(point, target, finalOptions))) : [];
  // A bare result cannot establish a derivation. An arithmetic chain has to
  // lead to the required value, not merely be true somewhere in the answer.
  const verifiedStep = !requireSteps || submitted.some(point =>
    intermediate.some(step => samePoint(point, step, options)) ||
    (!intermediate.length && trueArithmetic(point) && new Set(point.arithmetic).size > 1
      && required.some(target => samePoint(point, target, finalOptions))));
  const conflict = submitted.find(point => {
    if (point.arithmetic && !trueArithmetic(point)) return true;
    if (known.some(target => samePoint(point, target, { ...options, allowBare: !point.label }))) return false;
    if (point.arithmetic && (!point.label || submitted.some(other => other.label === point.label
      && other.arithmetic === point.arithmetic && known.some(target => samePoint(other, target, options))))) return false;
    // An unlabelled result in the key can be written as a single assignment.
    if (allowBare && required[0]?.label === undefined && samePoint(point, required[0], { ...options, allowLabel: true })
      && submitted.filter(entry => entry.label).length === 1) return false;
    return true;
  });
  if (conflict && !missingPoints.length) {
    missingPoints.push(...required.map(point => point.text));
  }
  const directions = [...String(expected).matchAll(DIRECTION)].map(match => match[0]);
  const wrongDirection = directions.length > 0 && [...String(answer).matchAll(DIRECTION)].some(match => !directions.includes(match[0]));
  const negative = (CONTRADICTION.test(answer) && !CONTRADICTION.test(expected)) || wrongDirection;
  if (negative && !missingPoints.length) missingPoints.push(...required.map(point => point.text));
  if (!intermediate.length && missingPoints.length && stepPoints.length && !missingProse.length) {
    const missingStep = stepPoints.find(step => !submitted.some(point => samePoint(point, step, options)));
    if (missingStep) missingPoints.push(missingStep.text);
  }
  if (!missingPoints.length && !verifiedStep) {
    return pendingProcessGrade(intermediate.length ? ['关键步骤 ' + intermediate[0].text] : []);
  }
  const missing = [...new Set(missingPoints)].slice(0, 6);
  const feedback = conflict && !negative ? '请订正这一步：' + conflict.text.slice(0, 90) + (missing.length ? '。请核对：' + missing.join('；') : '') : '';
  return { correct: !missing.length, missingPoints: missing, method: 'science', feedback };
}
