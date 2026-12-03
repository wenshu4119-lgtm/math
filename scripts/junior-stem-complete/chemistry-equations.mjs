import assert from 'node:assert/strict';

const reactions = {
  phosphorus: ['4P + 5O2', '2P2O5', '点燃', '红磷燃烧产生大量白烟'],
  carbon: ['C + O2', 'CO2', '点燃（氧气充足）', '木炭在氧气中剧烈燃烧，发出白光'],
  ironOxygen: ['3Fe + 2O2', 'Fe3O4', '点燃', '铁丝在氧气中火星四射，生成黑色固体'],
  sulfur: ['S + O2', 'SO2', '点燃', '硫在氧气中发出明亮的蓝紫色火焰'],
  magnesium: ['2Mg + O2', '2MgO', '点燃', '镁条发出耀眼的白光，生成白色固体'],
  peroxide: ['2H2O2', '2H2O + O2↑', 'MnO₂催化', '反应液有气泡，所得气体使带火星的木条复燃'],
  permanganate: ['2KMnO4', 'K2MnO4 + MnO2 + O2↑', '加热', '逸出的气体可使带火星的木条复燃'],
  electrolysis: ['2H2O', '2H2↑ + O2↑', '通电', '正、负极均有气泡，负极气体约为正极的两倍'],
  hydrogen: ['2H2 + O2', '2H2O', '点燃', '氢气燃烧呈淡蓝色火焰，冷而干燥的烧杯内壁有水珠'],
  copperOxide: ['2Cu + O2', '2CuO', '加热', '红色铜表面逐渐变黑'],
  carbonCopper: ['C + 2CuO', '2Cu + CO2↑', '高温', '黑色固体中出现红色固体，产物气体使澄清石灰水变浑浊'],
  carbonMonoxide: ['2CO + O2', '2CO2', '点燃', '一氧化碳燃烧呈蓝色火焰'],
  monoxideCopper: ['CO + CuO', 'Cu + CO2', '加热', '黑色粉末中出现红色固体，反应后的气体可使澄清石灰水变浑浊'],
  carbonateAcid: ['CaCO3 + 2HCl', 'CaCl2 + H2O + CO2↑', '', '固体逐渐减少，产生气泡'],
  limewater: ['CO2 + Ca(OH)2', 'CaCO3↓ + H2O', '', '澄清石灰水变浑浊'],
  carbonic: ['CO2 + H2O', 'H2CO3', '', '二氧化碳通入滴有紫色石蕊试液的水后，液体变红'],
  calcination: ['CaCO3', 'CaO + CO2↑', '高温', '产生能使澄清石灰水变浑浊的气体'],
  quicklime: ['CaO + H2O', 'Ca(OH)2', '', '混合物温度升高'],
  methane: ['CH4 + 2O2', 'CO2 + 2H2O', '点燃（完全燃烧）', '燃烧产物含水和二氧化碳'],
  ironCopper: ['Fe + CuSO4', 'FeSO4 + Cu', '', '铁表面出现红色固体，溶液蓝色变浅'],
  copperSilver: ['Cu + 2AgNO3', 'Cu(NO3)2 + 2Ag', '', '铜表面出现银白色固体，溶液由无色逐渐变蓝'],
  zincAcid: ['Zn + 2HCl', 'ZnCl2 + H2↑', '', '锌粒表面有气泡'],
  ironAcid: ['Fe + 2HCl', 'FeCl2 + H2↑', '', '铁表面有气泡，溶液呈浅绿色'],
  magnesiumAcid: ['Mg + 2HCl', 'MgCl2 + H2↑', '', '镁表面有气泡，固体逐渐减少'],
  ironOre: ['Fe2O3 + 3CO', '2Fe + 3CO2', '高温', '红棕色固体逐渐变黑，生成的气体可使澄清石灰水变浑浊'],
  rustAcid: ['Fe2O3 + 6HCl', '2FeCl3 + 3H2O', '', '红棕色固体逐渐减少，溶液呈黄色'],
  copperAcid: ['CuO + 2HCl', 'CuCl2 + H2O', '', '黑色固体逐渐减少，溶液呈蓝绿色'],
  neutral: ['HCl + NaOH', 'NaCl + H2O', '', '用酚酞指示时，滴酸可使原来的红色逐渐褪去'],
  sulfateNeutral: ['H2SO4 + 2NaOH', 'Na2SO4 + 2H2O', '', '用适当指示剂可观察到颜色变化'],
  copperBase: ['CuSO4 + 2NaOH', 'Cu(OH)2↓ + Na2SO4', '', '生成蓝色沉淀'],
  ironBase: ['FeCl3 + 3NaOH', 'Fe(OH)3↓ + 3NaCl', '', '生成红褐色沉淀'],
  calciumCarbonate: ['Na2CO3 + CaCl2', 'CaCO3↓ + 2NaCl', '', '生成白色沉淀'],
  sodiumCarbonateAcid: ['Na2CO3 + 2HCl', '2NaCl + H2O + CO2↑', '', '加入足量稀盐酸，产生气泡'],
  bicarbonateAcid: ['NaHCO3 + HCl', 'NaCl + H2O + CO2↑', '', '加入稀盐酸，产生气泡'],
  sodiumCarbonation: ['2NaOH + CO2', 'Na2CO3 + H2O', '', '反应本身通常无明显现象'],
  silverChloride: ['AgNO3 + NaCl', 'AgCl↓ + NaNO3', '', '产生白色沉淀，沉淀加稀硝酸不溶'],
  bariumSulfate: ['BaCl2 + Na2SO4', 'BaSO4↓ + 2NaCl', '', '产生白色沉淀，沉淀加稀盐酸不溶'],
  bariumCarbonate: ['BaCl2 + Na2CO3', 'BaCO3↓ + 2NaCl', '', '产生白色沉淀，加稀盐酸沉淀溶解且有气泡'],
  magnesiumBase: ['MgCl2 + 2NaOH', 'Mg(OH)2↓ + 2NaCl', '', '产生白色沉淀'],
  hydroxideAcid: ['Cu(OH)2 + 2HCl', 'CuCl2 + 2H2O', '', '蓝色沉淀逐渐消失'],
  carbonateLime: ['Na2CO3 + Ca(OH)2', 'CaCO3↓ + 2NaOH', '', '生成白色沉淀'],
  ammonia: ['2NH4Cl + Ca(OH)2', 'CaCl2 + 2NH3↑ + 2H2O', '混合固体加热', '产生可使湿润红色石蕊试纸变蓝的气体'],
};

const elements = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '));
const subscripts = '₀₁₂₃₄₅₆₇₈₉';
const subscript = formula => formula.replace(/\d/g, digit => subscripts[Number(digit)]);

function addAtoms(total, source, multiplier) {
  for (const [element, amount] of Object.entries(source)) {
    total[element] = (total[element] ?? 0) + amount * multiplier;
  }
}

function formulaAtoms(formula) {
  const tokens = formula.match(/[A-Z][a-z]?|[1-9]\d*|[()]/g) ?? [];
  assert.equal(tokens.join(''), formula, `无效化学式 ${formula}`);
  let cursor = 0;
  function group() {
    const atoms = {};
    while (cursor < tokens.length && tokens[cursor] !== ')') {
      const token = tokens[cursor++];
      let next;
      if (token === '(') {
        next = group();
        assert.equal(tokens[cursor++], ')', `括号无效 ${formula}`);
      } else {
        assert.ok(elements.has(token), `无效元素 ${token}`);
        next = { [token]: 1 };
      }
      const multiplier = /^\d+$/.test(tokens[cursor] ?? '') ? Number(tokens[cursor++]) : 1;
      addAtoms(atoms, next, multiplier);
    }
    assert.ok(Object.keys(atoms).length, `空化学式 ${formula}`);
    return atoms;
  }
  const count = group();
  assert.equal(cursor, tokens.length, `括号未闭合 ${formula}`);
  return count;
}

function equationSide(side) {
  const atoms = {};
  const terms = side.split(' + ').map(term => {
    const match = /^(?:([1-9]\d*))?([A-Z][A-Za-z\d()]*)([↑↓])?$/.exec(term);
    assert.ok(match, `无效物种 ${term}`);
    const [, coefficient = '', formula, phase = ''] = match;
    addAtoms(atoms, formulaAtoms(formula), Number(coefficient || 1));
    return `${coefficient}${subscript(formula)}${phase}`;
  });
  return { atoms, terms };
}

export function assertBalancedReaction(left, right) {
  const reactants = equationSide(left);
  const products = equationSide(right);
  assert.deepEqual(reactants.atoms, products.atoms, `原子守恒失败 ${left} → ${right}`);
  return { reactants, products };
}

export const equations = Object.fromEntries(Object.entries(reactions).map(([key, [left, right, condition, phenomenon]]) => {
  const { reactants, products } = assertBalancedReaction(left, right);
  const lhs = reactants.terms.join(' + ');
  const rhs = products.terms.join(' + ');
  const arrow = condition ? `─（${condition}）→` : '→';
  return [key, {
    lhs, rhs, arrow, phenomenon,
    text: `${lhs} ${arrow} ${rhs}`,
    atomCounts: Object.entries(reactants.atoms).sort(([a], [b]) => a.localeCompare(b))
      .map(([element, count]) => `${element} ${count}`).join('、'),
  }];
}));

export function validateChemistryEquations() {
  for (const [left, right] of Object.values(reactions)) assertBalancedReaction(left, right);
  assert.throws(() => assertBalancedReaction('H2 + O2', 'H2O'), /原子守恒/);
  assert.throws(() => assertBalancedReaction('Xx', 'Xx'), /无效元素/);
  assert.throws(() => assertBalancedReaction('Cu(OH2', 'Cu(OH2'), /括号无效/);
  return Object.keys(equations).length;
}
