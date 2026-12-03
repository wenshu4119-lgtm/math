import assert from 'node:assert/strict';
import {
  series, parallel, heatingModes, bypass, solidFigures, waterComparison, pulley, lever,
} from './physics-svg.mjs';

export const n = value => String(Number(value.toFixed(4)));
export const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);
export const N = (chapter, item) => `junior_phys_c${chapter}_i${item}`;

export const explanation = (eye, model, steps, pitfall, transferA, transferB) => [
  `【① 破题眼】${eye}`,
  `【② 模型与公式】${model}`,
  '【③ 干练阶梯推导】',
  ...steps.map((step, i) => `Step ${i + 1}：${step}`),
  `【④ 致命雷区与复盘】${pitfall}`,
  `复盘1：${transferA}`,
  `复盘2：${transferB}`,
].join('\n');

export const stem = (text, asks) => [
  text,
  ...asks.map((ask, index) => `（${index + 1}）${ask}`),
].join('\n');

export function choice(index, text, expected, distractors) {
  const position = (index + 2) % 4;
  const options = distractors.slice();
  options.splice(position, 0, expected);
  assert.equal(new Set(options).size, 4, text);
  return { stem: `${text}\n下列结论只有一项正确，请选出该项。`, answer: 'ABCD'[position], options, questionType: 'choice' };
}

const question = (topic, nodeId, svg, type, exp, solutionSvg) => ({
  topic, nodeId, svg, ...type, explanation: exp, ...(solutionSvg ? { solutionSvg } : {}),
});

const dualRange = (params, i) => {
  const [scene, u, r, ai, vv, max] = params;
  const low = u / ai - r;
  const up = vv * r / (u - vv);
  const range = `${n(low)}～${n(up)} Ω`;
  near(u / (r + low), ai);
  near(u * up / (r + up), vv);
  assert.ok(up < max && low > 0);
  return question('串联动态电路与双表量程', N(28, 6),
    series('串联调阻与双表量程', { u: `${u} V`, left: `R₀＝${r} Ω`, right: `Rₚ 0～${max} Ω`, vOn: 'right', vText: `0～${vv} V`, aText: `0～${ai} A` }),
    choice(i, `${scene}的测试电路如图。电源电压恒为 ${u} V，定值电阻 R₀＝${r} Ω，滑动变阻器最大阻值 ${max} Ω。理想电流表量程为 0～${ai} A，理想电压表量程为 0～${vv} V 且跨接在滑动变阻器两端。闭合 S 后，要使两表都不超量程，滑动变阻器安全接入范围为多少？`, range, [`0～${n(up)} Ω`, `${n(low)}～${max} Ω`, `0～${max} Ω`]),
    explanation('同一次调阻使串联电流与滑动变阻器端电压反向变化，两只表限制的是不同端点。', '设接入值为 x。I＝U/(R₀＋x)，Uₚ＝Ux/(R₀＋x)。',
      [`I≤${ai} A 得 **x≥${n(low)} Ω**。`, `Uₚ≤${vv} V，化为 (${u}－${vv})x≤${vv}×${r}，得 **x≤${n(up)} Ω**。`, `与 0≤x≤${max} Ω 取交集，得到 **${range}**。`],
      '电压表跨接在 Rₚ 两端，写成 IR₀ 会把电压限制的方向反转。', '先读并联测量支路。', '安全范围是各限值区间的交集。'));
};

const parallelRange = (params, i) => {
  const [scene, u, r, cap, min, max] = params;
  const i0 = u / r;
  const low = u / (cap - i0);
  const designHigh = u / (min - i0);
  const high = Math.min(max, designHigh);
  const p = u * u / high;
  near(i0 + u / low, cap);
  assert.ok(high > low && i0 + u / high >= min - 1e-8);
  const reply = `${n(low)}～${n(high)} Ω；${n(p)} W`;
  const questionText = `${scene}采用图示并联电路。电源为 ${u} V，R₀＝${r} Ω；调节支路允许 0＜x≤${max} Ω。闭合 S₁、S₂ 后，干路电流必须在 ${min}～${cap} A，且电流表读干路。求滑动变阻器的实际安全接入范围及该支路最小电功率。功率若除不尽，保留四位小数。`;
  return question('并联干路与调阻功率边界', N(28, 4),
    parallel('并联恒压与干路限流', { u: `${u} V`, first: `R₀＝${r} Ω`, second: `Rₚ 0～${max} Ω`, aText: `干路 ${min}～${cap} A` }),
    i % 2 ? { stem: `${questionText} 依次填两空。`, answer: reply, questionType: 'blank' }
      : choice(i, questionText, reply, [`0～${n(high)} Ω；${n(p)} W`, `${n(low)}～${n(high)} Ω；${n(u*u/low)} W`, `${n(low/2)}～${n(high)} Ω；${n(u*u/low)} W`]),
    explanation('定值支路电流恒定；从干路上下限中扣掉这个常量，才是调节支路的允许电流。', 'I总＝U/R₀＋U/x，Pₚ＝U²/x。',
      [`定值支路电流 I₀＝${u}/${r}＝${n(i0)} A。`, `由 ${min}≤I总≤${cap} 得 ${n(low)}≤x≤${n(designHigh)} Ω；并入器材上限后 **${n(low)}≤x≤${n(high)} Ω**。`, `此时 U 恒定，x 最大时 Pₚ 最小，Pₘᵢₙ＝${u}²/${n(high)}＝**${n(p)} W**。`],
      '干路表读两支路电流之和。调节支路的最大阻值可能先于控制器设定起作用。', '并联变阻支路先找恒流的旁支。', '恒压下，最大电阻对应最小功率。'));
};

const variablePeak = (params, i) => {
  const [scene, u, r, iRated, xMax] = params;
  const pRated = r * iRated ** 2;
  const xMin = Math.max(0, u / iRated - r);
  const xBest = Math.min(xMax, Math.max(xMin, r));
  const pBest = u ** 2 * xBest / (r + xBest) ** 2;
  near(Math.min(u / (r + xMin), iRated), u / (r + xMin));
  assert.ok(xMin < xMax);
  for (let k = 0; k <= 60; k++) {
    const x = xMin + (xMax - xMin) * k / 60;
    assert.ok(u ** 2 * x / (r + x) ** 2 <= pBest + 1e-8);
  }
  const prompt = `${scene}试验中，恒压电源为 ${u} V，保护电阻 R₀＝${r} Ω，其允许的最大电功率为 ${n(pRated)} W。滑动变阻器 Rₚ 的接入范围为 0～${xMax} Ω，理想电表不另作限制。R₀ 不超额定时，求 Rₚ 取最大电功率时的接入阻值和此最大电功率。非整数结果保留四位小数。`;
  return question('限功率条件下的变阻器峰值', N(28, 6),
    series('保护电阻与变阻器功率峰值', { u: `${u} V`, left: `R₀＝${r} Ω`, right: `Rₚ 0～${xMax} Ω`, footer: `R₀ 允许最大电功率 ${n(pRated)} W` }),
    { stem: prompt, answer: `${n(xBest)} Ω；${n(pBest)} W`, questionType: 'blank' },
    explanation('R₀ 限制安全电流。Rₚ 自身功率受端电压和电流同时影响，峰值可以在允许区间中间。', 'P₀＝I²R₀，Pₚ(x)＝U²x/(R₀＋x)²。由两值作差可知其符号取决于 (x₂－x₁)(R₀²－x₁x₂)。',
      [`由 I≤√(${n(pRated)}/${r})＝${iRated} A，得到安全接入区间 **${n(xMin)}～${xMax} Ω**。`, `Rₚ 功率在 x≤R₀ 时递增、在 x≥R₀ 时递减；把 ${r} Ω 与安全区间比较，取 **x＝${n(xBest)} Ω**。`, `代入 Pₚ＝${u}²×${n(xBest)}/(${r}＋${n(xBest)})²，得 **${n(pBest)} W**。`],
      '变阻器的最大功率不能直接用端电压最大或电流最大来判定。', '本路先求串联器件限流，后求目标元件功率。', '峰值点越界时，到允许区间中选离峰值最近的端点。'));
};

const tripleHeat = (params, i) => {
  const [scene, u, r1, r2, total, midTime, highTime] = params;
  const lowTime = total - midTime - highTime;
  const lowP = u * u / (r1 + r2);
  const midP = u * u / r1;
  const hiP = midP + u * u / r2;
  const q = lowP * lowTime + midP * midTime + hiP * highTime;
  assert.ok(lowTime > 0 && hiP > midP && midP > lowP);
  near(q, u * (u/(r1+r2)*lowTime + u/r1*midTime + (u/r1+u/r2)*highTime));
  const reply = `${n(q)} J；${n(hiP)} W`;
  return question('串并切换三档与分段电热', N(28, 6),
    heatingModes('三种接法对应三个加热挡位', { u: `${u} V`, r1, r2, footer: `运行总时长 ${total} s；中挡 ${midTime} s；高挡 ${highTime} s` }),
    choice(i, `${scene}使用恒定 ${u} V 的低压电源，发热电阻 R₁＝${r1} Ω、R₂＝${r2} Ω。调挡器能在串联、仅接 R₁、并联三种接法间切换。总运行 ${total} s，其中中挡 ${midTime} s、高挡 ${highTime} s，其余时段为低挡。求产生的总焦耳热和高挡功率。结果取四位小数。`,
      reply, [`${n(hiP*total)} J；${n(hiP)} W`, `${n(q)} J；${n(midP)} W`, `${n(lowP*total)} J；${n(lowP)} W`]),
    explanation('同电源下等效电阻越小，总发热功率越大；三挡需要分别计时。', 'P总＝U²/R总；纯电阻各阶段 Q＝Pt，相加得到总热量。',
      [`串联、仅 R₁、并联的总功率依次 **${n(lowP)} W、${n(midP)} W、${n(hiP)} W**。`, `低挡时长 ${total}－${midTime}－${highTime}＝${lowTime} s。`, `总焦耳热 Q＝P低×${lowTime}＋P中×${midTime}＋P高×${highTime}＝**${n(q)} J**。`],
      '标称高挡不等于一直用高挡；并联总功率等于两支路功率之和。', '先按等效电阻排挡，再代时长。', '联立无损纯电阻的电能和焦耳热。'));
};

const bypassHeat = (params, i) => {
  const [scene, u, r1, r2, low, high] = params;
  const il = u / (r1 + r2);
  const ih = u / r1;
  const energy = il * u * low + ih * u * high;
  const total = low + high;
  const q2 = il ** 2 * r2 * low;
  assert.ok(q2 > 0 && energy > q2);
  return question('电热旁路切换的时间反演', N(28, 8),
    bypass('闭合支路开关后的电热旁路', { u: `${u} V`, r1, r2, footer: `S₁ 全程闭合；S₂ 控制 R₂ 是否被旁路` }),
    { stem: `${scene}按图连接，电源保持 ${u} V，电阻 R₁＝${r1} Ω、R₂＝${r2} Ω。S₁ 全程闭合，S₂ 由断开切换至闭合且只切换一次。忽略开关切换时间及导线电阻，合计运行 ${total} s，共消耗电能 ${n(energy)} J。S₂ 闭合后的时长和全程 R₂ 放出的热量依次为多少？结果取四位小数。`,
      answer: `${high} s；${n(q2)} J`, questionType: 'blank' },
    explanation('S₂ 闭合时 R₂ 两端等电势，于是 R₂ 停止发热；总电能给出两阶段的时间方程。', 'S₂ 断开时 I低＝U/(R₁＋R₂)，闭合时 I高＝U/R₁；R₂ 只在前阶段产生 I低²R₂t 的热量。',
      [`P低＝${n(il*u)} W，P高＝${n(ih*u)} W。`, `设高挡 t s，解 P低×(${total}－t)＋P高×t＝${n(energy)}，得 **t＝${high} s**。`, `R₂ 只工作 ${low} s，Q₂＝${n(il)}²×${r2}×${low}≈**${n(q2)} J**。`],
      '支路闭合后，R₂ 电流为 0；不能用总电路的高挡电流计算 R₂ 热量。', '同一元件的功率只使用该元件电流。', '总时间和总电能常用于反求各挡时长。'));
};

const cutAndTurn = (params, i) => {
  const [scene, a, b, c, cutH, cutW, density, areaMax] = params;
  const dimensions = [a-cutW,b,c-cutH];
  const possible = dimensions.map((height, k) => ({ height, area: dimensions.filter((_, j) => j !== k).reduce((x,y) => x*y, 1) }));
  const chosen = possible.filter(item => item.area <= areaMax).sort((x,y) => x.height - y.height)[0];
  const finalPressure = density * 10 * chosen.height / 100;
  const drop = density * 10 * c / 100 - finalPressure;
  assert.ok(drop > 0 && possible.some(item => item.area > areaMax));
  const [aa, bb, cc] = dimensions;
  return question('切割与翻转的固体压强最值', N(22, 1),
    solidFigures('切割后按底面限制重新放置', { titleLeft: '切割前', titleRight: '切割后换面', left: `高 ${c} cm，原底 ${a}×${b} cm²`, right: `余块 ${aa}×${bb}×${cc} cm`, footer: `可选底面面积不超过 ${areaMax} cm²，三种朝向均可试放。` }),
    choice(i, `${scene}有均匀实心长方体，长、宽、高分别是 ${a} cm、${b} cm、${c} cm，密度 ${density} kg/m³，原本以长×宽面水平放置。先从顶部水平去掉 ${cutH} cm 厚一层，再竖直切去沿长方向 ${cutW} cm 厚的一侧，所得余块可转动。试验底座只允许接触面积不超过 ${areaMax} cm² 的面完全贴合。取 g＝10 N/kg，余块最小压强比原压强降低多少？`,
      `${n(drop)} Pa`, [`${n(finalPressure)} Pa`, `${n(drop+density)} Pa`, `${n(drop/2)} Pa`].map((v,j)=>v===`${n(drop)} Pa` ? `${n(drop+(j+2)*10)} Pa` : v)),
    explanation('重新换面后压强取决于新的竖直高度。先用底座面积筛朝向，不能只看最矮边。', '均匀实心柱体平放时 p＝ρgh；受力面积是接触的整个底面。',
      [`余块三边 **${aa} cm、${bb} cm、${cc} cm**，候选底面为 ${possible.map(x=>x.area).join('、')} cm²。`, `保留面积≤${areaMax} cm² 的方案，其中最小竖高 **${chosen.height} cm**，故 pₘᵢₙ＝${n(finalPressure)} Pa。`, `切割前 p₀＝${n(density*10*c/100)} Pa，故 Δp＝**${n(drop)} Pa**。`],
      '竖直切削不直接改变原朝向的柱高；换面后必须重算。', '重力除以新底面积，可约化为 ρgh。', '设有底座面积限制时，先列三面数据再取最值。'));
};

const stackLiquid = (params, i) => {
  const [scene, a, b, h, thickness, rho, bottom, load] = params;
  const cutV = a*b*thickness;
  const surface = a*b;
  const area = surface / 1e4;
  const weight = rho * a*b*(h-thickness) / 1e6 * 10 + load;
  const supportP = weight / area;
  const deltaP = 10000 * (cutV / bottom) / 100;
  assert.ok(rho > 1000 && cutV > 0);
  near(deltaP * (bottom/1e4), 1000 * 10 * cutV / 1e6);
  const prompt = `${scene}将底面 ${a} cm×${b} cm、高 ${h} cm 的均匀长方块（密度 ${rho} kg/m³）水平切去厚 ${thickness} cm 的顶层。余块放在水平台面上，其上再叠放重 ${load} N 的小砝码。切块用另一个独立支架悬挂，完全浸没在底面积 ${bottom} cm² 的直壁容器内，不接触容器且不溢水。取 g＝10 N/kg，水的密度 1.0×10³ kg/m³。求叠放后台面所受压强及水对容器底部增加的压强。`;
  return question('固体叠放与切块入水的双压强', N(22, 2),
    solidFigures('余块叠放与切块排水分开', { titleLeft: '余块与小砝码', titleRight: '切块悬浸', left: `竖高 ${h-thickness} cm；顶载 ${load} N`, right: `容器底面积 ${bottom} cm²`, orientation: 'liquid', stacked: true, footer: '两个支撑系统独立；虚线与实线示意浸入前后液面' }),
    { stem: prompt, answer: `${n(supportP)} Pa；${n(deltaP)} Pa`, questionType: 'blank' },
    explanation('固体台面用实际总压力；容器底只看液面新增深度。独立支架使两组受力分开。', 'p固＝(G余＋G载)/S接，Δh＝V切/S容，Δp液＝ρ水gΔh。',
      [`余块与砝码合计压力 **${n(weight)} N**，接触面积 ${surface} cm²＝${n(area)} m²。`, `叠放后 p固＝${n(weight)}/${n(area)}＝**${n(supportP)} Pa**。`, `切块体积 ${cutV} cm³，液面升高 ${n(cutV/bottom)} cm，Δp液＝**${n(deltaP)} Pa**。`],
      '切块悬浸传给液体的是浮力；底面变化用液位去算，不能直接把切块自身重力代入。', '压强公式选择取决于受压面上的压强来源。', '直壁等截面容器中，排水体积除以容器内底面得到液面升高。'));
};

const liquidDensity = (params, i) => {
  const [scene, weight, vwCm3, r, f] = params;
  const v = vwCm3/1e6;
  const b1 = 10000*v;
  const b2 = 10*r*v*f;
  const tw = weight-b1;
  const tf = weight-b2;
  assert.ok(tf > 0 && tw > 0);
  near((weight-tf)/10/(f*v), r);
  const prompt = `${scene}用同一个实心样块检验两种液体。样块在空气中的测力计示数 ${weight} N，完全浸没在水中时示数 ${n(tw)} N，在待测液中浸入自身体积的 ${f*100}% 时示数 ${n(tf)} N，各次均不触底。取 g＝10 N/kg，ρ水＝1.0×10³ kg/m³。样块体积和待测液体密度各为多少？`;
  return question('两液称重和部分浸没的密度反演', N(23, 1),
    waterComparison('同一物块的全浸与部分浸入', { leftTag: '水中全浸', rightTag: '待测液部分浸入', left: `测力计  ${n(tw)} N`, right: `测力计 ${n(tf)} N`, rightPartial: true, footer: `空气中示数  ${weight} N；右图浸入比例 ${f*100}%` }),
    choice(i, prompt, `${vwCm3} cm³；${r} kg/m³`, [`${vwCm3} cm³；${n(r*f)} kg/m³`, `${n(vwCm3*f)} cm³；${r} kg/m³`, `${vwCm3} cm³；${n(r/f)} kg/m³`]),
    explanation('水中的全浸测力先定总体积；右图只用实际浸入的那部分体积。', '平衡时 F浮＝G－T，且 F浮＝ρ液gV排。',
      [`水中浮力＝${weight}－${n(tw)}＝${n(b1)} N，得 **V＝${vwCm3} cm³**。`, `待测液中 F浮＝${weight}－${n(tf)}＝${n(b2)} N，排液体积为 **${n(f*vwCm3)} cm³**。`, `以 F浮 除以 gV排，得 **ρ＝${r} kg/m³**。`],
      '用右图的全部物体体积计算密度会得到真实值的浸入比例倍。', '称重法的重力基准要保持同一个样块。', '计算密度前用 m³ 统一排液体积。'));
};

const floatThenOverflow = (params, i) => {
  const [scene, v, mass, container, clearance] = params;
  const displaced = mass*1000;
  const cargoAtSink = v/1000-mass;
  const cargoAtOverflow = clearance*container/1000;
  const maxCargo = Math.min(cargoAtSink, cargoAtOverflow);
  const waterRise = maxCargo*1000/container;
  assert.ok(maxCargo > 0 && cargoAtSink !== cargoAtOverflow);
  const prompt = `${scene}用硬质封闭平底浮盒承载配重，盒总体积 ${v} cm³、质量 ${mass} kg，本身已在直壁水槽中漂浮。水槽内底面积 ${container} cm²，此时水面距溢口 ${clearance} cm。逐渐加放质量可视为集中在盒内的配重，配重不碰水，不改变盒外体积。要求盒仍漂浮（允许恰好全浸时悬浮），水也不溢出。最大新增配重和水面上升高度各为多少？ρ水＝1.0×10³ kg/m³。`;
  return question('浮体载荷与溢流双重上限', N(23, 3),
    waterComparison('浮盒加配重前后液面', {leftTag:'初始漂浮',rightTag:'逐步加配重',left: `V盒＝${v} cm³`, right: `水槽底面积 ${container} cm²`, leftFloating: true, rightFloating: true, footer: `初始水面离溢口 ${clearance} cm；槽底水平且等截面。` }),
    { stem: prompt, answer: `${n(maxCargo)} kg；${n(waterRise)} cm`, questionType: 'blank' },
    explanation('无论最先到达全浸还是溢口，增量排水质量都等于新增载荷质量。', '漂浮时 m总＝ρ水V排，水位增量 Δh＝ΔV排/S槽。',
      [`初始排水 ${n(displaced)} cm³；盒全浸前还可增加配重 **${n(cargoAtSink)} kg**。`, `槽口前可多容纳 ${container}×${clearance} cm³ 的排水增量，对应 **${n(cargoAtOverflow)} kg**。`,
        `两上限取小，最大配重 **${n(maxCargo)} kg**；水位升高 **${n(waterRise)} cm**。`],
      '给出的自由高度以已经漂浮的液面为起点，勿重复减去初始排水量。', '判断溢口与全浸谁先到达。', '加荷前后用排水增量，不重复计算初态。'));
};

const pulleyInWater = (params, i) => {
  const [scene, num, weight, volLitres, movable, speed] = params;
  const buoy = 10*volLitres;
  const working = weight-buoy;
  const force = (working+movable)/num;
  const input = force*num*speed;
  const efficiency = working/(working+movable)*100;
  assert.ok(working > 0);
  near(input*efficiency/100, working*speed);
  const prompt = `${scene}用图中滑轮组竖直匀速提升水中的重物，在所考查路段内重物保持完全浸没，动滑轮保持在水面以上。重物重 ${weight} N，体积 ${volLitres} L；动滑轮重 ${movable} N，承重绳段 ${num} 股，重物上升速度 ${speed} m/s。不计绳重、摩擦及流体阻力，ρ水＝1.0×10³ kg/m³，g＝10 N/kg。以克服重物有效向下合力所做的功为有用功，求输入功率和机械效率（效率保留两位小数）。`;
  return question('水中滑轮组动载与机械效率', N(25, 3),
    pulley('全浸重物的滑轮提升', { n: num, weight: `重物重 ${weight} N`, submerged: true, waterTag: '水面', ropeTag: `动滑轮重 ${movable} N`, footer: `重物上升 ${speed} m/s；动滑轮始终不入水。`}),
    choice(i, prompt, `${n(input)} W；${n(+efficiency.toFixed(2))}%`, [`${n(input)} W；${n(+(weight/(weight+movable)*100).toFixed(2))}%`, `${n(input/num)} W；${n(+efficiency.toFixed(2))}%`, `${n((weight+movable)*speed)} W；${n(+efficiency.toFixed(2))}%`]),
    explanation('整套水中提升中，浮力减轻的是重物的有效向下合力；动滑轮在水外，仍计全部自重。', 'T＝(G－F浮＋G动)/n，v绳＝nv物，η＝(G－F浮)/(G－F浮＋G动)。',
      [`${volLitres} L＝${n(volLitres/1000)} m³，F浮＝${buoy} N，有效载荷 **${working} N**。`, `T＝${n(force)} N，v绳＝${n(num*speed)} m/s，输入功率 **${n(input)} W**。`, `η＝${working}/(${working}＋${movable})×100%＝**${n(+efficiency.toFixed(2))}%**。`],
      '拉力乘以绳速才是输入功率；效率必须按题目指定的有用功口径。', '先对重物画出重力和浮力再传递到绳上。', '效率计算可以把同一提升高度约掉。'));
};

const leverBoundary = (params, i) => {
  const [scene, a, b, g0, vFull, f] = params;
  const buoy = 10000*vFull*f/1e6;
  const limit = (g0-buoy)*a/b;
  const support = g0-buoy-(limit/2)*b/a;
  assert.ok(limit > 0 && support > 0);
  near(support, (g0-buoy)/2);
  return question('杠杆联动与支持力临界', N(25, 1),
    lever('杠杆吊线、液面与底面支持', {arms:[`${a} cm`,`${b} cm`], rightTag:'右端拉力 F', leftTag:`重物 G＝${g0} N，排液比例 ${f*100}%`, extra:'左端吊线始终竖直', resting:true, footer:'物体下方为窄支架，尚未提离时支架有支持力。'}),
    { stem: `${scene}水平轻杠杆以 O 为支点，左端力臂为 ${a} cm，右端力臂为 ${b} cm。左端竖直轻线吊一重 ${g0} N、总体积 ${vFull} cm³ 的物体，物体底部原与水中细支架接触。物体仍在原高度时，有 ${f*100}% 的体积在水中且水能到达物体底面。右端施加竖直向下的力 F，忽略杠杆和细线质量，取 ρ水＝1.0×10³ kg/m³、g＝10 N/kg。求恰好提离支架所需 F，以及 F 为这个值一半时的支持力。`,
      answer: `${n(limit)} N；${n(support)} N`, questionType: 'blank' },
    explanation('细线拉力先由杠杆平衡求出；即将提离的临界条件是支持力恰为零。', 'Tℓ左＝Fℓ右；接触支架时 N＋T＋F浮＝G。',
      [`F浮＝ρ水g×${vFull}×${f}×10⁻⁶＝**${n(buoy)} N**。`, `提离临界 T＝${g0}－${n(buoy)} N，所以 F临＝**${n(limit)} N**。`, `F＝F临/2 时 T 也减半，支持力 N＝G－F浮－T＝**${n(support)} N**。`],
      '提离前不存在固定的二力平衡：底面的支持力随 F 改变。', '临界问题先让恰好消失的力等于零。', '以支点到力的作用线的垂距计算力臂。'));
};

const families = [
  [dualRange, [['桥下水位屏',12,10,0.6,8,40],['科学馆示教盒',18,12,0.75,12,40],['薄膜测量架',15,10,0.6,10,40],['园艺调风板',16,8,0.8,12,45],['校车照明样机',20,10,0.8,15,45]]],
  [parallelRange, [['景观灯台',12,24,1.1,0.8,60],['展柜光源',9,18,1.1,0.8,40],['接驳站灯箱',18,30,1.2,0.9,55],['校徽示教板',15,25,1.1,0.9,60],['展厅地图灯',16,40,1.2,0.8,45]]],
  [variablePeak, [['低压调温板',12,6,1.2,22],['护角发热架',18,9,0.6,40],['灯下烘片盒',15,15,1,10],['恒温夹具',18,12,0.75,35],['样本干燥小台',24,20,0.8,35]]],
  [tripleHeat, [['温敷样机',12,12,24,100,25,40],['钥匙烘干座',18,18,36,120,35,40],['演示热盘',24,24,48,150,50,35],['低压保温板',15,15,30,90,35,25],['湿片暖夹',16,16,32,110,30,50]]],
  [bypassHeat, [['热缩管教学架',12,6,6,75,30],['简易除雾板样机',18,9,9,60,45],['学具干燥盒',15,5,10,80,25],['零件预热台',24,8,16,90,20],['样本保温条',20,10,15,75,40]]],
  [cutAndTurn, [['材料加工课',10,13,25,6,2,1800,180],['模型底座工位',11,14,26,6,2,2200,180],['古桥缩尺模型台',12,15,27,5,2,1600,155],['模具质检台',13,16,30,7,2,2500,265],['创新课支架台',10,12,22,4,3,2100,145]]],
  [stackLiquid, [['双台压力演示',10,10,15,4,2500,200,5],['工程社配重实验',10,15,16,4,2000,300,6],['材料浮沉联测',15,20,17,5,1800,500,9],['科技节压力站',10,20,18,5,2400,400,7],['科学馆组合秤台',20,20,19,6,1500,600,8]]],
  [liquidDensity, [['透明样块检验',8,400,1200,0.5],['配液站日检',9,500,1250,0.8],['校内浮力实验',10,600,1500,0.5],['溶液标签复核',9,450,1600,0.75],['标定瓶对照',12,800,900,0.75]]],
  [floatThenOverflow, [['载重船模',1600,0.7,600,1.0],['漂浮采样盒',1800,0.6,500,2.5],['水上浮标模型',1500,0.5,700,1.0],['生态盆浮托',2600,1.0,800,2.1],['救援浮板模型',1900,0.7,450,2.4]]],
  [pulleyInWater, [['池边零件搬运',2,180,8,25,0.2],['浮力教学吊架',3,210,9,30,0.25],['校内水箱检修',2,156,6,24,0.3],['滑道池负载测试',3,280,12,40,0.12],['水下模型起吊',2,196,7,18,0.15]]],
  [leverBoundary, [['浅水泥沙样盒',30,40,18,1200,0.5],['浮力站起吊模型',24,36,20,1400,0.5],['景观池打捞演示',35,50,27,1800,0.75],['近岸水体取样架',20,30,16,1200,0.6],['组合杠杆测力台',40,25,28,2000,0.65]]],
];

export const makeShortPhysics = () => families.flatMap(([build, rows]) => rows.map(build));


