import assert from 'node:assert/strict';
import { N, n, near, explanation, stem } from './physics-short.mjs';
import {
  series, parallel, grid, graph, pulley, lever, waterComparison, energyFlow, experimentalHeating, inclinedMotor, pumpApparatus,
} from './physics-svg.mjs';

const q = (topic, nodeId, svg, prompt, answer, exp, questionType = 'solution', solutionSvg) => ({
  topic, nodeId, svg, stem: prompt, answer, explanation: exp, questionType, ...(solutionSvg ? { solutionSvg } : {}),
});
const round = value => n(value);
const decimal = '结果除不尽时保留四位小数，效率保留两位小数。';
const root = '取 g＝10 N/kg，水的密度 1.0×10³ kg/m³。';

const leverSensor = ([scene, a, b, g0, section, r0, slope, u, fixed, depth]) => {
  const buoy = section*depth/100;
  const t = g0-buoy;
  const force = t*a/b;
  const r = r0-slope*force;
  const current = u/(fixed+r);
  const dryForce = g0*a/b;
  const dryR = r0-slope*dryForce;
  assert.ok(t > 0 && dryR > 0);
  near((g0-(r0-r)/slope*b/a)*100/section, depth);
  const fig = lever('浸水吊物与压敏电阻联动', { arms:[`${a} cm`,`${b} cm`], leftTag:`柱体底面积 ${section} cm²`, rightTag:'传感器对杆向下的力', extra:`G＝${g0} N`, connected:'压敏传感器', partial:true, footer:'测得深度以柱体下底为基准；右端经上方压座加载。' });
  const circuit = series('压敏元件的电流测量回路', { u: `${u} V`, left: `R₀＝${fixed} Ω`, right: '压敏电阻 R', sensor: true, footer: `在标定表读到串联总电阻 ${n(fixed+r)} Ω` });
  return q('水位浮力—杠杆—压敏联动', N(28, 2), fig,
    stem(`${scene}中，轻杠杆左臂 ${a} cm、右臂 ${b} cm，左端竖直吊着重 ${g0} N、底面积 ${section} cm² 的竖直柱体。右端上方的压座对水平杠杆施加竖直向下的力，压敏元件的受力 F 与这个力大小相同。压敏阻值满足 R＝${r0}－${slope}F（R 用 Ω，F 用 N）。压敏电阻与 ${fixed} Ω 电阻串联，电源 ${u} V。一次测得回路总电阻 ${n(fixed+r)} Ω，柱体部分浸水且不触底。${root}${decimal}`,
      ['求此次测量的回路电流和右端受力 F。','求柱体的浮力和浸入深度。','若柱体完全离水且杠杆仍水平，回路电流比本次测量如何变化？结合电阻说明。']),
    `（1）${n(current)} A；${n(force)} N。（2）${n(buoy)} N；${depth} cm。（3）电流增大，压敏电阻降到 ${n(dryR)} Ω。`,
    explanation('先用回路总电阻拆出传感阻值，再沿“受力—力臂—浮力—体积”逆推液位。', 'I＝U/R总，F＝(R空－R)/k，Tℓ左＝Fℓ右，F浮＝G－T＝ρ水gSh。',
      [`回路电流 **I＝${u}/${n(fixed+r)}＝${n(current)} A**，R＝${n(r)} Ω，得 F＝${n(force)} N。`, `左侧 T＝${n(t)} N，F浮＝**${n(buoy)} N**；面积换 m² 后 h＝**${depth} cm**。`,
        `离水时 T＝G、F＝${n(dryForce)} N，R 降到 ${n(dryR)} Ω；电源恒压，电流增大。`],
      'F 是压敏元件压力，T 是吊线力，两者一般不相等。', '分段处理未浸、部分浸、全浸。', '按电阻的标定公式判断灵敏度与反馈方向。'), 'solution', circuit);
};

const buoyScaleSensor = ([scene, u, known, r0, slope, base, vol, weight, area]) => {
  const buoy = vol / 100;
  const rPre = r0 - slope*base;
  const rPost = r0 - slope*(base+buoy);
  const rt1 = rPre+known;
  const rt2 = rPost+known;
  assert.ok(weight > buoy && rPost > 0);
  const rise = vol/area;
  const density = weight*1e5/vol;
  near((rt1-rt2)/slope, buoy);
  return q('压敏量水台与排液反推密度', N(23, 3),
    waterComparison('容器秤台的悬浸前后对照', { leftTag:'入水前', rightTag:'物块全浸后', left:`R总＝${n(rt1)} Ω`, right:`R总＝${n(rt2)} Ω`, airLeft:true, footer:`同一水槽底面积 ${area} cm²；吊线支架与秤台相互独立。` }),
    stem(`${scene}的直壁水槽置于压敏秤台上，槽内底面积 ${area} cm²。压敏电阻与 ${known} Ω 的定值电阻串联，电源电压 ${u} V；台面压力 F 每增大 1 N，压敏电阻降低 ${slope} Ω，其他影响忽略。重 ${weight} N 的样品由秤台外支架吊住，入水前与完全浸没后的电路总电阻分别是 ${n(rt1)} Ω、${n(rt2)} Ω。样品不碰槽，不溢水。${root}${decimal}`,
      ['求全浸后电路电流及秤台压力增加值。','求样品体积、密度。','求水对槽底增加的压强。']),
    `（1）${n(u/rt2)} A；${n(buoy)} N。（2）${vol} cm³；${n(density)} kg/m³。（3）${n(rise*100)} Pa。`,
    explanation('吊线外接，秤台只新增物体对水的反作用力，其大小是浮力。', 'ΔR＝kΔF，F浮＝ρ水gV，Δp＝ρ水gV/S；m＝G/g。',
      [`I＝${u}/${n(rt2)}＝**${n(u/rt2)} A**；ΔF＝(${n(rt1)}－${n(rt2)})/${slope}＝**${n(buoy)} N**。`, `由 F浮＝ΔF，得 **V＝${vol} cm³**；m＝${n(weight/10)} kg，ρ＝**${n(density)} kg/m³**。`,
        `液面升高 ${vol}/${area}＝${n(rise)} cm，底部 Δp＝**${n(rise*100)} Pa**。`],
      '如果支架也由秤台支撑，压力增量才会按整件样品重力另算；本题支架外接。', '跟踪每一条受力传递路径。', '等截面静水容器用浮力增量除底面积也能验证 Δp。'), 'solution',
    series('压敏秤的电学读数回路', {u:`${u} V`,left:`R₀＝${known} Ω`,right:'秤台压力传感器',sensor:true,footer:`完全浸没后总电阻 ${n(rt2)} Ω`}));
};

const pumpLine = ([scene, u, current, wire, mass, height, time, extra]) => {
  const source = u*current;
  const lineHeat = current**2*wire;
  const motor = source-lineHeat;
  const useful = mass*10*height/time;
  assert.ok(motor > useful && useful > 0);
  const efficiency = useful/motor;
  const usefulCeil = efficiency*(source-current**2*extra);
  const rise = usefulCeil*time/mass/10;
  near(motor*efficiency, useful);
  return q('供电线损—水泵扬程—效率', N(26, 4),
    pumpApparatus('供电线路到提水端的装置图', {height,wire,u,current,footer:'线路电阻含往返两段；水泵效率按电机输入功率定义。'}),
    stem(`${scene}的低压水泵由恒压 ${u} V 电源供电。往返导线的总电阻为 ${wire} Ω，电流为 ${current} A。水泵在 ${time} s 内把 ${mass} kg 水送到高 ${height} m 处。取 g＝10 N/kg。将输电线换为总电阻 ${extra} Ω 的线路，电流和水泵效率经过控制均保持原值，单位时间供水质量也保持不变。${decimal}`,
      ['原线路的电源输出功率、导线热功率各为多少？','原水泵的机械输出功率和水泵效率各为多少？','改线后按理论计算可达的扬程。']),
    `（1）${n(source)} W；${n(lineHeat)} W。（2）${n(useful)} W；${n(+(efficiency*100).toFixed(2))}%。（3）${n(rise)} m。`,
    explanation('先把电源端与泵输入端拆开，再用水流做功计算有效机械输出。', 'P源＝UI，P线＝I²R线，P泵入＝P源－P线，P有＝mgh/t。',
      [`P源＝**${n(source)} W**，P线＝**${n(lineHeat)} W**，泵输入 ${n(motor)} W。`, `P有＝**${n(useful)} W**，η＝P有/P泵入＝**${n(+(efficiency*100).toFixed(2))}%**。`,
        `新线耗热 ${n(current**2*extra)} W，有效功率约 ${n(usefulCeil)} W，以 g＝10 N/kg 计算扬程 **${n(rise)} m**。`],
      '水泵效率的分母在泵输入端。若计算整机用电效率，分母才改为电源输出。', '能量沿传递路径逐级扣除各级损失。', '保持流量时，有效功率与扬程成正比。'));
};

const motorBrakeHeat = ([scene, load, height, slopeLen, pull, u, current, time, waterMass, capture]) => {
  const all = u*current*time;
  const mech = pull*slopeLen;
  const useful = load*10*height;
  const loss = mech-useful;
  assert.ok(all > mech && mech > useful);
  const efficiency = useful/all*100;
  const deltaT = loss*capture/(4200*waterMass);
  near(all-mech+loss, all-useful);
  return q('电动牵引斜面与制动热回收', N(25, 3),
    inclinedMotor('小车斜面牵引与受力', {height,slopeLen,load,pull,footer:`工作 ${time} s；试验槽水质量 ${waterMass} kg。`}),
    stem(`${scene}用恒压驱动器匀速拉一质量 ${load} kg 的小车沿长 ${slopeLen} m 的斜面上升 ${height} m。牵引力平行斜面，恒为 ${pull} N；电动机输入电压 ${u} V、电流 ${current} A，运动持续 ${time} s。斜面摩擦所转化的内能有 ${capture*100}% 被水槽吸收，水质量 ${waterMass} kg，c水＝4.2×10³ J/(kg·℃)，g＝10 N/kg。${decimal}`,
      ['求输入电能和电动机传给小车的机械能。','求电源输入到小车重力势能的总效率。','求沿斜面摩擦力和水温升高量。']),
    `（1）${n(all)} J；${n(mech)} J。（2）${n(+efficiency.toFixed(2))}%。（3）${n(loss/slopeLen)} N；${n(deltaT)} ℃。`,
    explanation('有两处损耗，电动机的电损与斜面的机械摩擦要沿能量转化分段。', 'W电＝UIt，W牵＝Fs，W有＝mgh；W摩＝W牵－W有，Q水＝κW摩。',
      [`电能 **${n(all)} J**；牵引机械功 **${n(mech)} J**。`, `有用势能增加 ${n(useful)} J，总效率 **${n(+efficiency.toFixed(2))}%**。`,
        `W摩＝${n(loss)} J，f＝${n(loss/slopeLen)} N；将其中 ${capture*100}% 代入 Q＝cmΔT，得 **ΔT＝${n(deltaT)} ℃**。`],
      '斜面摩擦力乘的是斜长；重力做功取竖直高度；电机损耗不计入水槽回收。', '中间环节有输入又有输出，损失等于二者之差。', '区分斜面效率、电动机效率与全链路总效率。'));
};

const kettleTwoStage = ([scene, u, power, mass, tHigh, init, end, tKeep]) => {
  const absorbed = 4200*mass*(end-init);
  const inputHigh = power*tHigh;
  const loss = (inputHigh-absorbed)/tHigh;
  assert.ok(loss > 0 && power > loss);
  const totalJ = inputHigh+loss*tKeep;
  const electricMeter = totalJ/3.6e6;
  const rHigh = u*u/power;
  const rKeep = u*u/loss;
  near(absorbed/tHigh+loss,power);
  return q('电热两阶段的保温功率反演', N(26, 3),
    energyFlow('加热段到恒温段', {names:['开始加热','升至目标','稳态保温'],details:[`${init} ℃；${mass} kg`,`经过 ${tHigh} s 到 ${end} ℃`,`再持续 ${tKeep} s`],notes:['输入为铭牌功率','水吸热并向外散热','此段水的内能不变'],footer:`电压 ${u} V；加热挡恒功率 ${power} W。`}),
    stem(`${scene}作纯电热模型测量。电压 ${u} V，高挡功率 ${power} W。在 ${tHigh} s 内将 ${mass} kg 的水由 ${init} ℃加热到 ${end} ℃，再以连续低挡保温 ${tKeep} s。假设高挡和保温挡单位时间散热相同，容器吸热忽略，c水＝4.2×10³ J/(kg·℃)。${decimal}`,
      ['求高挡的水吸热量、加热效率。','求低挡稳定保温的功率及等效电阻。','求全程的电能消耗（单位 kWh）和高挡等效电阻。']),
    `（1）${n(absorbed)} J；${n(+(absorbed/inputHigh*100).toFixed(2))}%。（2）${n(loss)} W；${n(rKeep)} Ω。（3）${n(electricMeter)} kWh；${n(rHigh)} Ω。`,
    explanation('稳态保温时水温不变，低挡供热率等于散热率。高挡实验可先反求这个散热率。', 'Q水＝cmΔT，P散＝(P高t高－Q水)/t高，P低＝P散，R＝U²/P。',
      [`高挡水吸热 **${n(absorbed)} J**，效率 **${n(+(absorbed/inputHigh*100).toFixed(2))}%**。`,
        `诊断散热率 **${n(loss)} W**，低挡等效电阻 **${n(rKeep)} Ω**。`,
        `加上低挡段能耗得 ${n(totalJ)} J＝**${n(electricMeter)} kWh**，高挡等效电阻 **${n(rHigh)} Ω**。`],
      '已明确热损率不变；一般情况下水温不同，散热率未必恒定。', '恒温只表示水内能恒定，电热仍在持续补偿散热。', '总用电量一律分段求和后再换 kWh。'));
};

const heatReclaim = ([scene, mHot, tHot, tOut, mCold, tCold, capture, target, power, heater]) => {
  const recovered = 4200*mHot*(tHot-tOut)*capture;
  const tRaised = tCold+recovered/(4200*mCold);
  const remain = 4200*mCold*(target-tRaised);
  const elapsed = remain/(power*heater);
  const saved = recovered/heater/3.6e6;
  assert.ok(tRaised < target && tRaised < tOut && elapsed > 0);
  near(4200*mCold*(tRaised-tCold),recovered);
  return q('换热—电补热—耗电差比较', N(26, 3),
    energyFlow('两级预热和补热流程', {names:['热水放热','冷水先预热','电热补足'],details:[`${tHot} ℃ → ${tOut} ℃`,`${mCold} kg；初温 ${tCold} ℃`,`额定 ${power} W 到 ${target} ℃`],notes:['放热水流','预热水流','用电端'],footer:`换热利用率 ${capture*100}%；电热有效率 ${heater*100}%。`}),
    stem(`${scene}建立余热回收模型。${mHot} kg 的温水由 ${tHot} ℃降到 ${tOut} ℃，其放出的热量有 ${capture*100}% 被另一侧 ${mCold} kg、初温 ${tCold} ℃ 的冷水吸收，两股水不混合。再用 ${power} W 的电热元件把预热水加热到 ${target} ℃，该电热阶段有效率 ${heater*100}%。c水＝4.2×10³ J/(kg·℃)。${decimal}`,
      ['求冷水吸收的回收热量与预热后温度。','求电热补热所需时间。','与直接用同一电热元件把同批冷水从初温加热到目标温度相比，节约多少 kWh？']),
    `（1）${n(recovered)} J；${n(tRaised)} ℃。（2）${n(elapsed)} s。（3）${n(saved)} kWh。`,
    explanation('热水放热、预热水吸热和供电输入不是同一个能量值，各自通过效率连接。', 'Q回收＝κc m热ΔT热，T预＝T初＋Q回收/(c m冷)，阶段供电＝水吸热/电热效率。',
      [`热水放热 ${n(4200*mHot*(tHot-tOut))} J，回收 **${n(recovered)} J**，预热到 **${n(tRaised)} ℃**。`,
        `还需吸热 ${n(remain)} J，元件有效功率 ${n(power*heater)} W，时间 **${n(elapsed)} s**。`,
        `少用的输入电能是 ${n(recovered/heater)} J，即 **${n(saved)} kWh**。`],
      '换热装置不把两股水混在一起；结合给定效率求吸收热量，不能直接取质量加权平均终温。', '先求水侧能量再除电热效率。', '相同终点比较时，节电量可直接由预热吸热量换算。'));
};

const buoyExperiment = ([scene, weight, vol, relative, density, faulty]) => {
  const b1 = vol/100;
  const b2 = b1*relative;
  const b3 = density*vol/1e5;
  const rows = [
    ['甲','水','部分浸入',n(weight-b2),n(b2)],
    ['乙','水','完全浸没',n(weight-b1),n(b1)],
    ['丙','盐水','完全浸没',n(weight-b3+faulty),n(b3)],
  ];
  const corrected = weight-b3;
  assert.ok(corrected > 0 && corrected+faulty < weight);
  near(1000*b3/b1,density);
  return q('浮力排液探究与异常数据交叉核对', N(23, 2),
    waterComparison('悬浸称重与液体对照', { leftTag:'甲：水中部分浸入',rightTag:'乙：水中全浸',left:`甲测力计 ${rows[0][3]} N`,right:`乙测力计 ${rows[1][3]} N`,leftPartial:true,overflow:true,footer:`同一物体空中重 ${weight} N，丙另用盐水。`}),
    stem(`${scene}比较浮力的影响因素，先测出同一物块所受重力为 ${weight} N。溢水杯每次实验前都加液至刚开始溢出，再用接液杯测净排液重力。按“浸入方式：测力计示数 T／净排液重力”记录：甲水中部分浸入 ${rows[0][3]} N／${rows[0][4]} N；乙水中全浸 ${rows[1][3]} N／${rows[1][4]} N；丙盐水中全浸 ${rows[2][3]} N／${rows[2][4]} N。物体均不与杯接触，丙的排液重力经复核可靠。${root}${decimal}`,
      ['探究浮力与排液体积的关系，选哪两次？写出受控变量和本组结论。','指出异常记录，求被误记的示数应为多少。','由复核后的数据求盐水密度。若不倒净接液杯就称丙的净排液重力，会怎样影响按同样方法得到的密度？']),
    `（1）甲、乙，控制液体密度；同液中排液体积增大，浮力增大。（2）丙的测力计读数异常，应为 ${n(corrected)} N。（3）${density} kg/m³；未扣净残液会使结果偏大。`,
    explanation('悬浸称重与净溢液称重是两条独立证据。同次两结果不一致时，用已复核的排液结果反校。', '称重法 F浮＝G－T，排液法 F浮＝G排；全浸同一物体时 V排相同。',
      [`甲、乙同用水，排液体积从 ${n(relative*vol)} 增至 ${vol} cm³，浮力由 ${n(b2)} 增至 ${n(b1)} N。`,
        `丙称重法给 ${n(b3-faulty)} N，但净排液重 ${n(b3)} N 可靠，应改为 **T＝${n(corrected)} N**。`,
        `乙、丙均全浸，ρ盐＝ρ水×${n(b3)}/${n(b1)}＝**${density} kg/m³**；残液未扣净会使分子偏大。`],
      '仅给出“浮力与排液体积有关”不够，需加同种液体及变化方向。', '控制液体密度，改变进入液面的体积。', '取同体积比值求密度，过滤掉体积估计误差。'), 'experiment',
    grid('三组称重记录的对照', {headers:['组次','液体','浸入方式','T / N','G排 / N'],rows,footer:'T 与 G排 分别测量；用相同样品比较。'}));
};

const ohmInvestigation = ([scene, u, vTarget, sliderMax, testR, swapR, maxI]) => {
  const ratio = u/vTarget-1;
  const rup = sliderMax/ratio;
  const rlow = vTarget/maxI;
  const t1 = ratio*testR;
  const iWanted = vTarget/testR;
  const failedVoltage = u*swapR/(swapR+sliderMax);
  assert.ok(t1 <= sliderMax && testR >= rlow && swapR>rup);
  near(u*rup/(rup+sliderMax),vTarget);
  return q('欧姆实验的控制变量、量程与故障', N(28, 4),
    series('定阻电压控制与滑片调节', {u:`${u} V`,left:'待替换定值电阻',right:`Rₚ 0～${sliderMax} Ω`,vOn:'left',vText:`目标 ${vTarget} V`,aText:`0～${maxI} A`,footer:'电压表跨定值电阻；电流表读主回路。'}),
    stem(`${scene}用图探究电流与电阻关系。恒定电源 ${u} V，定值电阻两端每次控制为 ${vTarget} V。滑动变阻器最大 ${sliderMax} Ω，电流表量程 0～${maxI} A，电表理想。先用 ${testR} Ω 定值电阻，再换为 ${swapR} Ω。${decimal}`,
      [`先接 ${testR} Ω 时应把变阻器调到多少，期望电流为多少？`,'给出定值电阻可以选取的完整范围。换用后一只电阻时电压表最低能调到多少？','另一次检测只允许有一处故障，闭合开关后电流表读零、电压表读电源电压，判断最可能的故障及依据。']),
    `（1）${n(t1)} Ω；${n(iWanted)} A。（2）${n(rlow)}～${n(rup)} Ω；${n(failedVoltage)} V。（3）定值电阻开路，主回路断开，电压表跨在断口两端。`,
    explanation('保持跨定值电阻的电压不变，器材选择同时受电流上限与变阻器分压上限约束。', 'I＝U定/R，Rₚ＝(U源/U定－1)R；开路时直流理想电压表无显著电流。',
      [`先接 ${testR} Ω 时 I＝${n(iWanted)} A，Rₚ＝**${n(t1)} Ω**。`,
        `由 I≤${maxI} A 得 R≥${n(rlow)} Ω，由 Rₚ≤${sliderMax} Ω 得 R≤${n(rup)} Ω；替换后最低 U定＝**${n(failedVoltage)} V**。`,
        `电流为零说明主回路开路，V 读整电源而又跨定阻，定位到 **定值电阻开路**。`],
      '换电阻之后必须恢复原定的电压，不能沿用前一组滑片位置。', '控制的是被测电阻的电压，不是电源铭牌值。', '处理故障时分别追踪电流通路和电压表两端电势。'), 'experiment');
};

const lampCalibration = ([scene, u, target, indicated, setI, reference, refI, correction]) => {
  const actualRef = reference*refI;
  const ratio = correction;
  const displayRef = actualRef*ratio;
  const actual = indicated/ratio;
  const ratedPower = target*setI;
  assert.ok(Math.abs(indicated-target*ratio)<1e-9 && actualRef < u && target < u);
  const hotResistance = actual/setI;
  near(displayRef/actualRef,ratio);
  const uSlider = u-target;
  return q('小灯泡伏安法与表头倍率校准', N(28, 7),
    series('小灯泡额定功率的两阶段测量', {u:`${u} V`,left:`L 额定 ${target} V`,right:'保护变阻器 Rₚ',vOn:'left',vText:'待校准电压表',aText:'标准电流表',lamp:true,footer:'初次用标准定值电阻替代图中的灯泡。'}),
    stem(`${scene}用图示测额定电压 ${target} V 的灯泡。电压表存在固定倍率误差（显示值＝常数 k×实际值），电流表读数准确。先把灯换成标准 ${reference} Ω 电阻，调节至电流 ${refI} A，电压表显示 ${n(displayRef)} V。再装回灯泡，调至电压表显示 ${indicated} V，电流表示数 ${setI} A，电源恒为 ${u} V。${decimal}`,
      ['求电压表的倍率 k 和此时灯泡实际电压。','求灯泡的额定功率及额定状态电阻。','合上开关前怎样放置滑片？若在额定状态下逐渐减小接入电阻，给出保护灯泡的操作要求。']),
    `（1）k＝${n(ratio)}；${n(actual)} V。（2）${n(ratedPower)} W；${n(hotResistance)} Ω。（3）合开关前置最大阻值；看到校准后的额定电压即停止减阻。额定状态变阻器压降 ${n(uSlider)} V。`,
    explanation('标准定阻的电流可反推出真实电压；校表之后才知道灯泡有没有达到额定点。', 'U真＝IR标，k＝U示/U真；灯泡功率 P＝U真I，额定态电阻 R＝U真/I。',
      [`标准电阻压降 ${n(actualRef)} V，对照示数 ${n(displayRef)} V，得 **k＝${n(ratio)}**。`,
        `灯的真实电压＝${indicated}/${n(ratio)}＝**${target} V**，P额＝**${n(ratedPower)} W**，R额＝${n(hotResistance)} Ω。`,
        `先置最大阻值，再慢慢减小并监看经过校准的电压，到额定点即停止减阻。`],
      '灯丝电阻随温度变化，额定态阻值不能用于任意亮度。', '量程校验读表与保护元件分开做。', '仪表显示经倍率校准后再代进计算。'), 'experiment');
};

const jouleExperiment = ([scene, r1, r2, i1, high, t1, t2]) => {
  const qA = i1**2*r1*t1+high**2*r1*t2;
  const qB = i1**2*r2*t1+high**2*r2*t2;
  const ratio = r2/r1;
  near(qB/qA,ratio);
  assert.ok(high > i1 && r2>r1);
  return q('焦耳热两阶段记录与控制变量设计', N(28, 8),
    experimentalHeating('受热气体与 U 形管比较焦耳热', {r1,r2,i1,high,footer:`第一段 ${t1} s，第二段 ${t2} s；气密容器初态一致。`}),
    stem(`${scene}用两只气密容器探究电流的热效应。每只容器装有等量空气并接相同 U 形管，初始两侧液面相平；两只纯电阻 ${r1} Ω、${r2} Ω 串联，先以 ${i1} A 通电 ${t1} s，再把串联电路电流调到 ${high} A，继续 ${t2} s。忽略向外散热和两电阻自身热容，U 形管液面高度差越大表示该容器中气体吸热越多。${decimal}`,
      ['求两个容器各获得的热量及后者与前者的热量比。','若实际装置中右管液面仍无变化，确认右电阻电流与阻值都正确，提出能够单独检验右容器漏气的办法。','为进一步探究电热与电流的关系，怎样选两电阻与接法，必须控制哪些量？']),
    `（1）${n(qA)} J；${n(qB)} J；比值 ${n(ratio)}。（2）断电冷却，用注射器给右侧密封腔微量加压，夹紧接口并观察液面差是否回落。（3）两个等值电阻分放两容器，可用一只与旁路电阻并联后与另一只串联，保证两个被测电阻通过不同电流；控制通电时间、被测电阻及两装置初始条件相同。`,
    explanation('初次串联确保电流随时间变化时两电阻始终同步；复测电流效应必须让两个实测电阻等值且电流不同。', '每段 Q＝I²Rt。相同电流历程下 Q₂/Q₁＝R₂/R₁。',
      [`同一电流积分量为 ${n(i1**2*t1+high**2*t2)} A²·s；乘各阻值，得 **${n(qA)} J、${n(qB)} J**，比值 **${n(ratio)}**。`,
        '冷却断电后人为建立微小压差，隔离外界通路；若液面差回落，再检查接头、软管及容器气密性。',
        '取两个等值电阻，旁路分流让其中一个通过较小电流；等时间、等初态对照其液面差。'],
      'U 形管比较的是气体状态的反映，漏气时液面差无法代表吸热；更不能把液面差普遍当焦耳热的线性标尺。', '研究某因素时让其它主要变量配对相同。', '另做气密试验，隔离电路故障和测量故障。'), 'experiment');
};

const pulleyCalibration = ([scene, num, g1, g2, k, overhead, goal, vol, s]) => {
  const t1 = (k*g1+overhead)/num;
  const t2 = (k*g2+overhead)/num;
  const effective = goal-vol/100;
  const tension = (k*effective+overhead)/num;
  const output = effective*s;
  const work = tension*num*s;
  assert.ok(effective > 0 && k>1);
  near(num*(t2-t1)/(g2-g1),k);
  return q('滑轮测量拟合与浮力降载', N(25, 3),
    pulley('滑轮组的两次标定与水下加载', {n:num,weight:`水下重物 G＝${goal} N`,ropeTag:'测自由端拉力 F',waterTag:'液面',submerged:true,footer:`标定载荷 ${g1} N、${g2} N；水下重物体积 ${vol} cm³。`}),
    stem(`${scene}对承重绳段为 ${num} 股的滑轮组做两次空气标定，匀速提升载荷 ${g1} N 和 ${g2} N 时，自由端拉力依次 ${n(t1)} N 和 ${n(t2)} N。同一速度下输入等效力与有效载荷 L 满足 nF＝aL＋b，a、b 在本题各阶段均不变。现在匀速提升重 ${goal} N、体积 ${vol} cm³ 的水下物体 ${s} m，物体一直全浸且滑轮始终在水面以上，忽略流体阻力。${root}${decimal}`,
      ['求 a、b 的值，并解释 b 表示哪部分等效力。','求水下自由端拉力和输入功。','以克服水下有效载荷所做功为有用功，求效率。标定时为什么不能在物体加速阶段读数？']),
    `（1）a＝${n(k)}，b＝${overhead} N，b 是零有效载荷时仍有的等效负载。（2）${n(tension)} N；${n(work)} J。（3）${n(+(output/work*100).toFixed(2))}%；匀速才能隔离加速所需的附加力。`,
    explanation('先从两组标定读出斜率和截距，再把水中的浮力扣在有效载荷上。', 'nF＝aL＋b，水下 L＝G－ρ液gV排，W入＝Fnh，η＝Lh/W入。',
      [`两式相减得 **a＝${n(k)}**，代回得 **b＝${overhead} N**，表示零载荷时的等效负载。`,
        `浮力＝${n(vol/100)} N，L＝${n(effective)} N，得 **F＝${n(tension)} N，W入＝${n(work)} J**。`,
        `有用功 ${n(output)} J，效率 **${n(+(output/work*100).toFixed(2))}%**。标定匀速能避免把加速所需力算成系统损耗。`],
      '动滑轮不在水中，b 保持原标定值。水下 L 应扣浮力，不能把空气中的 G 直接套入。', '先做零载荷外推，再用标定关系预测。', '自由端位移等于承重绳段数乘重物位移。'), 'experiment',
    graph('输入等效力的标定线', {xMax:Math.max(g2,effective)*1.3,yMax:(k*Math.max(g2,effective)+overhead)*1.25,xName:'有效载荷 L / N',yName:'nF / N',
      traces:[{points:[[0,overhead,`b＝${overhead}`],[g1,k*g1+overhead,`(${g1}, ${n(k*g1+overhead)})`],[g2,k*g2+overhead,`(${g2}, ${n(k*g2+overhead)})`,8,-12]]}],footer:'横轴适用于空气重量或水下有效载荷，不混用两者。'}));
};

const families = [
  [leverSensor, [
    ['社区水位报警器',30,45,28,50,65,3,18,12,16],
    ['湿地水槽联动台',24,36,24,60,70,2.5,20,10,15],
    ['校内沉箱探针',32,40,30,40,68,2,16,8,20],
    ['种植试验溢水灯',25,50,36,75,58,2.4,24,15,12],
    ['水槽稳流样机',20,30,32,80,72,2,12,10,15],
  ]],
  [buoyScaleSensor, [
    ['水池检修称量台',18,20,95,2,20,500,14,250],
    ['展馆浮力互动秤',12,12,85,2.5,16,400,12,200],
    ['池塘样品校准台',20,15,90,1.2,25,750,18,300],
    ['泡沫模型取样台',15,10,76,2,18,350,10,175],
    ['河道观测试样架',16,8,88,1.5,30,900,22,450],
  ]],
  [pumpLine, [
    ['屋顶微灌模型',24,2,1.5,24,5,60,0.5],
    ['跨池补水模型',36,2,2.5,35,8,70,1],
    ['喷泉回流水路',24,3,1,36,6,72,0.5],
    ['高位蓄水控制台',30,2.5,2,45,6,90,1],
    ['楼梯提水示范',18,2,1.8,20,5,50,0.8],
  ]],
  [motorBrakeHeat, [
    ['治具小车热回收模型',30,1.2,5,102,24,3,10,0.04,0.6],
    ['坡道吊运能量台',40,1.4,6,125,36,4,8,0.05,0.5],
    ['料箱自动上料台',45,1.2,5,132,30,3,10,0.06,0.7],
    ['桥面坡摆测试台',35,1.25,5,110,24,4,8,0.04,0.8],
    ['升降道分段测功计',50,1.5,6,165,36,4,9,0.08,0.65],
  ]],
  [kettleTwoStage, [
    ['食堂恒温水槽模型',24,120,0.55,360,20,35,260],
    ['科学馆保温杯试验台',36,180,0.8,400,15,30,240],
    ['工坊定温水路',24,144,0.9,500,20,35,320],
    ['试件预热恒温箱',48,192,1.15,500,19,33,300],
    ['显色样品温水平台',36,150,0.72,420,22,36,280],
  ]],
  [heatReclaim, [
    ['恒温槽余热模型',1.2,65,42,1.8,18,0.7,49,240,0.9],
    ['食堂末端余热验算',2.0,68,39,2.5,16,0.72,51,360,0.88],
    ['水浴装置简易换热',1.8,61,38,2.2,18,0.68,46,310,0.82],
    ['温水循环回收平台',1.45,66,40,1.7,17,0.75,52,280,0.8],
    ['保温杯废水再利用',1.6,64,43,2.0,20,0.65,50,260,0.85],
  ]],
  [buoyExperiment, [
    ['校内溢水杯实验',12,600,0.5,1200,0.8],
    ['浮力体验站',13,720,0.5,1250,0.6],
    ['盐水标定物理课',16,800,0.75,1125,-0.7],
    ['密度比较探究小组',14,640,0.625,1250,0.5],
    ['学校科展排水实验',16,750,0.6,1280,-0.4],
  ]],
  [ohmInvestigation, [
    ['定值电阻研究台',12,4,30,10,18,0.5],
    ['伏安特性展台',9,3,30,10,20,0.5],
    ['电工入门示教盒',15,5,40,16,24,0.5],
    ['桥梁信号课测阻台',18,6,48,20,27,0.6],
    ['科技节电阻实验台',16,4,48,12,20,0.4],
  ]],
  [lampCalibration, [
    ['旧灯泡标定工位',6,3,3.3,0.28,10,0.3,1.1],
    ['低压小灯功率实验',9,4.5,3.6,0.32,15,0.3,0.8],
    ['童趣灯箱小灯测试',8,4,4.6,0.25,10,0.4,1.15],
    ['模型信号灯试验台',12,6,6.3,0.3,20,0.3,1.05],
    ['电路墙中的灯丝测量',10,5,4.5,0.34,20,0.25,0.9],
  ]],
  [jouleExperiment, [
    ['U 形管横向对照台',6,12,0.4,0.6,60,90],
    ['双腔空气热效应试验',8,20,0.3,0.55,70,120],
    ['变电流升温演示盒',5,15,0.5,0.7,80,95],
    ['焦耳热分段记录课堂',10,15,0.4,0.65,110,85],
    ['热效应模型测量站',12,18,0.35,0.5,75,125],
  ]],
  [pulleyCalibration, [
    ['桥桩模型清理试验',2,80,160,1.2,20,220,8000,1.1],
    ['水池滑轮拉力标定',3,100,200,1.25,30,260,10000,1.25],
    ['青少年科普水下起重架',2,60,130,1.2,36,180,4800,0.8],
    ['船闸起吊缩尺演示',3,90,150,1.4,24,250,6000,1.2],
    ['河岸样品上运教学架',2,100,180,1.1,25,240,8200,1.4],
  ]],
];

export const makeBigPhysics = () => families.flatMap(([build, rows]) => rows.map(build));


