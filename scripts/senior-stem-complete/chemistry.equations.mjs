const elements = new Set('H C N O Na Mg Al Si S Cl K Ca Mn Fe Cu Zn Ag Ba Br I P Cr Li'.split(' '));
const subscripts = '₀₁₂₃₄₅₆₇₈₉';
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const conditionRules = Object.freeze({
  aqueous: { arrow: '→', condition: '水溶液', notation: 'aqueous' },
  acidic: { arrow: '→', condition: '酸性水溶液', notation: 'aqueous' },
  limitedAcid: { arrow: '→', condition: '按第一阶段控制酸量', notation: 'aqueous' },
  acidicGas: { arrow: '→', condition: '酸过量', notation: 'aqueous' },
  base: { arrow: '→', condition: '碱性水溶液', notation: 'aqueous' },
  oxygenFreeBase: { arrow: '→', condition: '加碱、隔绝空气', notation: 'aqueous' },
  excessBase: { arrow: '→', condition: '强碱过量', notation: 'aqueous' },
  roomWater: { arrow: '⇌', condition: '水中', notation: 'none' },
  solidDissolution: { arrow: '⇌', condition: '饱和水溶液', notation: 'states' },
  oxygen: { arrow: '→', condition: '点燃，氧气充足', notation: 'states' },
  peroxide: { arrow: '→', condition: 'MnO₂催化', notation: 'aqueous' },
  heating: { arrow: '→', condition: '加热', notation: 'states' },
  iodine: { arrow: '⇌', condition: '恒温气相', notation: 'states' },
  ironCatalyst: { arrow: '⇌', condition: '铁系催化剂、适宜温度和高压', notation: 'states' },
  sulfurCatalyst: { arrow: '⇌', condition: 'V₂O₅催化、适宜温度', notation: 'states' },
  electrode: { arrow: '→', condition: '电极界面', notation: 'none' },
  electrolysis: { arrow: '→', condition: '直流电、惰性电极', notation: 'aqueous' },
  hydrogenation: { arrow: '→', condition: '催化剂、加热', notation: 'none' },
  bromine: { arrow: '→', condition: '常温、避开强光', notation: 'none' },
  ester: { arrow: '⇌', condition: '浓硫酸、加热', notation: 'none' },
  saponification: { arrow: '→', condition: 'NaOH水溶液、加热', notation: 'none' },
  acidHydrolysis: { arrow: '⇌', condition: '稀酸、加热', notation: 'none' },
  alcoholicBase: { arrow: '→', condition: 'NaOH乙醇溶液、加热', notation: 'organicGas' },
  aqueousBase: { arrow: '→', condition: 'NaOH水溶液、加热', notation: 'none' },
  copperOxidation: { arrow: '→', condition: '铜作催化剂、加热', notation: 'none' },
  freeRadical: { arrow: '→', condition: '光照', notation: 'none' }
});

const sources = {
  neutralization: ['H^+[aq] + OH^-[aq]', 'H2O[l]', 'aqueous', '强酸强碱中和'],
  acetate: ['CH3COOH[aq] + OH^-[aq]', 'CH3COO^-[aq] + H2O[l]', 'base', '醋酸被强碱中和'],
  carbonStep: ['CO3^2-[aq] + H^+[aq]', 'HCO3^-[aq]', 'limitedAcid', '碳酸根接受一个质子'],
  bicarbonate: ['HCO3^-[aq] + H^+[aq]', 'CO2[g]↑ + H2O[l]', 'acidicGas', '碳酸氢根遇过量酸'],
  carbonate: ['CO3^2-[aq] + 2H^+[aq]', 'CO2[g]↑ + H2O[l]', 'acidicGas', '碳酸根遇过量酸'],
  limestone: ['CaCO3[s] + 2H^+[aq]', 'Ca^2+[aq] + CO2[g]↑ + H2O[l]', 'acidicGas', '碳酸钙酸浸'],
  sulfate: ['Ba^2+[aq] + SO4^2-[aq]', 'BaSO4[s]↓', 'aqueous', '硫酸钡沉淀'],
  silver: ['Ag^+[aq] + Cl^-[aq]', 'AgCl[s]↓', 'aqueous', '氯化银沉淀'],
  calcite: ['Ca^2+[aq] + CO3^2-[aq]', 'CaCO3[s]↓', 'aqueous', '碳酸钙沉淀'],
  bariumCarbonate: ['Ba^2+[aq] + CO3^2-[aq]', 'BaCO3[s]↓', 'aqueous', '碳酸钡沉淀'],
  calciumDissolution: ['CaCO3[s]', 'Ca^2+[aq] + CO3^2-[aq]', 'solidDissolution', '碳酸钙溶解平衡'],
  silverDissolution: ['AgCl[s]', 'Ag^+[aq] + Cl^-[aq]', 'solidDissolution', '氯化银溶解平衡'],
  silverChromate: ['Ag2CrO4[s]', '2Ag^+[aq] + CrO4^2-[aq]', 'solidDissolution', '铬酸银溶解平衡'],
  magnesiumHydroxideDissolution: ['Mg(OH)2[s]', 'Mg^2+[aq] + 2OH^-[aq]', 'solidDissolution', '氢氧化镁溶解平衡'],
  copperHydroxide: ['Cu^2+[aq] + 2OH^-[aq]', 'Cu(OH)2[s]↓', 'base', '氢氧化铜沉淀'],
  ferricHydroxide: ['Fe^3+[aq] + 3OH^-[aq]', 'Fe(OH)3[s]↓', 'aqueous', '氢氧化铁沉淀'],
  ferrousHydroxide: ['Fe^2+[aq] + 2OH^-[aq]', 'Fe(OH)2[s]↓', 'oxygenFreeBase', '氢氧化亚铁沉淀'],
  aluminumHydroxide: ['Al^3+[aq] + 3OH^-[aq]', 'Al(OH)3[s]↓', 'aqueous', '氢氧化铝沉淀'],
  aluminumAcid: ['Al(OH)3[s] + 3H^+[aq]', 'Al^3+[aq] + 3H2O[l]', 'acidic', '氢氧化铝溶于酸'],
  aluminate: ['Al(OH)3[s] + OH^-[aq]', 'Al(OH)4^-[aq]', 'excessBase', '氢氧化铝溶于强碱'],
  zincDisplacement: ['Zn[s] + Cu^2+[aq]', 'Zn^2+[aq] + Cu[s]', 'aqueous', '锌置换铜'],
  ironDisplacement: ['Fe[s] + Cu^2+[aq]', 'Fe^2+[aq] + Cu[s]', 'aqueous', '铁置换铜'],
  ironComproportionation: ['2Fe^3+[aq] + Fe[s]', '3Fe^2+[aq]', 'aqueous', '三价铁与铁归中'],
  zincAcid: ['Zn[s] + 2H^+[aq]', 'Zn^2+[aq] + H2[g]↑', 'acidic', '锌与非氧化性稀酸'],
  magnesiumAcid: ['Mg[s] + 2H^+[aq]', 'Mg^2+[aq] + H2[g]↑', 'acidic', '镁与非氧化性稀酸'],
  permanganate: ['MnO4^-[aq] + 5Fe^2+[aq] + 8H^+[aq]', 'Mn^2+[aq] + 5Fe^3+[aq] + 4H2O[l]', 'acidic', '酸性高锰酸根氧化亚铁'],
  peroxide: ['2H2O2[aq]', '2H2O[l] + O2[g]↑', 'peroxide', '过氧化氢催化分解'],
  copperOxide: ['2Cu[s] + O2[g]', '2CuO[s]', 'heating', '铜在氧气中受热'],
  methane: ['CH4[g] + 2O2[g]', 'CO2[g] + 2H2O[l]', 'oxygen', '甲烷完全燃烧与产物冷却'],
  ethane: ['2C2H6[g] + 7O2[g]', '4CO2[g] + 6H2O[l]', 'oxygen', '乙烷完全燃烧与产物冷却'],
  ethene: ['C2H4[g] + 3O2[g]', '2CO2[g] + 2H2O[l]', 'oxygen', '乙烯完全燃烧与产物冷却'],
  carbon: ['C[s] + O2[g]', 'CO2[g]', 'oxygen', '碳完全燃烧'],
  hydrogen: ['2H2[g] + O2[g]', '2H2O[l]', 'oxygen', '氢气完全燃烧与产物冷却'],
  iodo: ['H2[g] + I2[g]', '2HI[g]', 'iodine', '气相碘化氢平衡'],
  ammonia: ['N2[g] + 3H2[g]', '2NH3[g]', 'ironCatalyst', '合成氨平衡'],
  sulfur: ['2SO2[g] + O2[g]', '2SO3[g]', 'sulfurCatalyst', '二氧化硫催化氧化'],
  water: ['2H2O[l]', 'H3O^+[aq] + OH^-[aq]', 'roomWater', '水的自偶电离'],
  aceticAcid: ['CH3COOH[aq]', 'CH3COO^-[aq] + H^+[aq]', 'roomWater', '醋酸电离'],
  acetateHydrolysis: ['CH3COO^-[aq] + H2O[l]', 'CH3COOH[aq] + OH^-[aq]', 'roomWater', '乙酸根水解'],
  ammoniumHydrolysis: ['NH4^+[aq] + H2O[l]', 'NH3·H2O[aq] + H^+[aq]', 'roomWater', '铵根水解'],
  carbonateHydrolysis: ['CO3^2-[aq] + H2O[l]', 'HCO3^-[aq] + OH^-[aq]', 'roomWater', '碳酸根首级水解'],
  sodium: ['NaCl[s]', 'Na^+[aq] + Cl^-[aq]', 'aqueous', '固体氯化钠溶解电离'],
  zincAnode: ['Zn[s]', 'Zn^2+[aq] + 2e^-', 'electrode', '锌氧化半反应'],
  ironAnode: ['Fe[s]', 'Fe^2+[aq] + 2e^-', 'electrode', '铁氧化半反应'],
  copperCathode: ['Cu^2+[aq] + 2e^-', 'Cu[s]', 'electrode', '铜离子还原半反应'],
  copperAnode: ['Cu[s]', 'Cu^2+[aq] + 2e^-', 'electrode', '铜氧化半反应'],
  silverCathode: ['Ag^+[aq] + e^-', 'Ag[s]', 'electrode', '银离子还原半反应'],
  oxygenCathode: ['O2[g] + 2H2O[l] + 4e^-', '4OH^-[aq]', 'electrode', '中性或碱性介质的吸氧腐蚀'],
  waterElectrolysis: ['2H2O[l]', '2H2[g]↑ + O2[g]↑', 'electrolysis', '惰性电极电解水总反应'],
  alkeneHydro: ['C2H4[g] + H2[g]', 'C2H6[g]', 'hydrogenation', '乙烯催化加氢'],
  alkeneBr: ['CH2CH2[g] + Br2[l]', 'CH2BrCH2Br[l]', 'bromine', '乙烯与溴加成'],
  ethylEster: ['CH3COOH[l] + CH3CH2OH[l]', 'CH3COOCH2CH3[l] + H2O[l]', 'ester', '乙酸与乙醇酯化'],
  propylEster: ['CH3COOH[l] + CH3CH2CH2OH[l]', 'CH3COOCH2CH2CH3[l] + H2O[l]', 'ester', '乙酸与正丙醇酯化'],
  ethylSaponification: ['CH3COOCH2CH3[l] + NaOH[aq]', 'CH3COONa[aq] + CH3CH2OH[l]', 'saponification', '乙酸乙酯碱性水解'],
  ethylHydrolysis: ['CH3COOCH2CH3[l] + H2O[l]', 'CH3COOH[aq] + CH3CH2OH[aq]', 'acidHydrolysis', '乙酸乙酯酸性水解'],
  glucoseHydrolysis: ['C12H22O11[aq] + H2O[l]', 'C6H12O6[aq] + C6H12O6[aq]', 'acidHydrolysis', '蔗糖水解的分子式守恒'],
  haloSub: ['CH3CH2Br[l] + NaOH[aq]', 'CH3CH2OH[aq] + NaBr[aq]', 'aqueousBase', '溴乙烷取代'],
  haloElim: ['CH3CH2Br[l] + NaOH[aq]', 'CH2CH2[g]↑ + NaBr[aq] + H2O[l]', 'alcoholicBase', '溴乙烷消去'],
  alcoholOx: ['2CH3CH2OH[l] + O2[g]', '2CH3CHO[l] + 2H2O[l]', 'copperOxidation', '乙醇催化氧化为乙醛'],
  methaneCl: ['CH4[g] + Cl2[g]', 'CH3Cl[g] + HCl[g]', 'freeRadical', '甲烷的一氯取代']
};

// The reaction row identifies each compound's state before symbol rules are applied.
// Atomic counts in condensed structural notation may contain several occurrences of an element.
function compoundAtoms(formula) {
  const tokens = formula.match(/[A-Z][a-z]?|[1-9]\d*|[()]/g) ?? [];
  if (tokens.join('') !== formula) throw new Error(`无法解析化学式 ${formula}`);
  const add = (into, atoms, multiplier) => {
    for (const [element, count] of atoms) into.set(element, (into.get(element) ?? 0) + multiplier * count);
  };
  let position = 0;
  function readGroup() {
    const atoms = new Map();
    while (position < tokens.length && tokens[position] !== ')') {
      const token = tokens[position++];
      let component;
      if (token === '(') {
        component = readGroup();
        if (tokens[position++] !== ')') throw new Error(`化学式括号错误 ${formula}`);
      } else {
        if (!elements.has(token)) throw new Error(`非法元素符号 ${token} in ${formula}`);
        component = new Map([[token, 1]]);
      }
      const multiplier = /^\d+$/.test(tokens[position] ?? '') ? Number(tokens[position++]) : 1;
      add(atoms, component, multiplier);
    }
    if (!atoms.size) throw new Error(`化学式空组 ${formula}`);
    return atoms;
  }
  const atoms = readGroup();
  if (position !== tokens.length) throw new Error(`化学式括号未闭合 ${formula}`);
  return atoms;
}

const sub = value => value.replace(/\d/g, digit => subscripts[Number(digit)]);
const superScript = value => value.replace(/\d/g, digit => superscripts[Number(digit)]);

function terms(source) {
  return source.split(' + ').map(raw => {
    const match = /^([1-9]\d*)?([A-Z][A-Za-z\d()·]*|e)(?:\^([1-9]\d*)?([+-]))?(?:\[(s|l|g|aq)\])?([↑↓])?$/.exec(raw);
    if (!match) throw new Error(`非法方程式物种 ${raw}`);
    const [, coefficient = '', formula, magnitude = '', sign, state, marker = ''] = match;
    if (formula === 'e' && (state || sign !== '-' || magnitude)) throw new Error(`非法电子写法 ${raw}`);
    if (formula !== 'e' && !state) throw new Error(`物种缺少状态 ${raw}`);
    const atoms = new Map();
    if (formula !== 'e') {
      for (const segment of formula.split('·')) {
        for (const [element, count] of compoundAtoms(segment)) atoms.set(element, (atoms.get(element) ?? 0) + count);
      }
    }
    const charge = sign ? Number(magnitude || 1) * (sign === '+' ? 1 : -1) : 0;
    const ion = sign ? superScript(magnitude) + (sign === '+' ? '⁺' : '⁻') : '';
    const structure = formula === 'CH2CH2' ? 'CH₂=CH₂' : sub(formula);
    return { formula, coefficient: Number(coefficient || 1), charge, atoms, state, marker, compact: coefficient + structure + ion };
  });
}

function total(side) {
  const atoms = new Map();
  let charge = 0;
  for (const species of side) {
    charge += species.coefficient * species.charge;
    for (const [element, count] of species.atoms) atoms.set(element, (atoms.get(element) ?? 0) + species.coefficient * count);
  }
  return { atoms, charge };
}

const precipitates = new Set(['BaCO3', 'BaSO4', 'AgCl', 'CaCO3', 'Cu(OH)2', 'Fe(OH)2', 'Fe(OH)3', 'Al(OH)3']);
const liberatedGases = new Set(['H2', 'CO2', 'O2', 'C2H4', 'CH2CH2']);

function verifySymbols(left, right, notation, key) {
  const hasGas = left.some(species => species.state === 'g');
  const hasSolid = left.some(species => species.state === 's');
  if (left.some(species => species.marker)) throw new Error(`反应物带有气体或沉淀符号 ${key}`);
  for (const species of right) {
    let expected = '';
    const gasGenerated = ['aqueous', 'organicGas'].includes(notation) && !hasGas && liberatedGases.has(species.formula);
    const solidGenerated = notation === 'aqueous' && !hasSolid && precipitates.has(species.formula);
    if (gasGenerated && species.state !== 'g') throw new Error(`生成气体相态错误 ${key} ${species.compact}`);
    if (solidGenerated && species.state !== 's') throw new Error(`生成沉淀相态错误 ${key} ${species.compact}`);
    if (gasGenerated || notation === 'aqueous' && species.state === 'g' && !hasGas) expected = '↑';
    if (solidGenerated || notation === 'aqueous' && species.state === 's' && !hasSolid) expected = '↓';
    if (species.marker !== expected) throw new Error(`方程式气体或沉淀符号错误 ${key} ${species.compact}`);
  }
}

export function verifyEquationRegistry(registry = sources) {
  return Object.fromEntries(Object.entries(registry).map(([key, [leftRaw, rightRaw, rule, title]]) => {
    const metadata = conditionRules[rule];
    if (!metadata || !title?.trim() || !metadata.condition.trim() || (sources[key] && rule !== sources[key][2])) {
      throw new Error(`方程式条件未授权或缺失 ${key}`);
    }
    const { arrow, condition, notation } = metadata;
    const left = terms(leftRaw);
    const right = terms(rightRaw);
    const first = total(left);
    const second = total(right);
    if (first.charge !== second.charge ||
        [...new Set([...first.atoms.keys(), ...second.atoms.keys()])].some(atom => first.atoms.get(atom) !== second.atoms.get(atom))) {
      throw new Error(`方程式原子或电荷不守恒 ${key}`);
    }
    verifySymbols(left, right, notation, key);
    const render = side => side.map(species => species.compact + (notation === 'states' && species.state ? `(${species.state})` : species.marker));
    const reactants = render(left).join(' + ');
    const products = render(right);
    if (key === 'glucoseHydrolysis') {
      products[0] += '（葡萄糖）';
      products[1] += '（果糖）';
    }
    const text = `${reactants} ──[${condition}] ${arrow} ${products.join(' + ')}`;
    const blank = `${reactants} ──[____] ${arrow} ${products.map(() => '____').join(' + ')}`;
    return [key, { title, text, blank, answers: [condition, ...products], atoms: Object.fromEntries(first.atoms), charge: first.charge }];
  }));
}

export const chemistryEquations = Object.freeze(verifyEquationRegistry());
