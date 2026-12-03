import {n, point, chart, flow, matrix, gasRig, E, stages, setting} from './chemistry-common.mjs';

const row = (node, topic, stem, answer, explain, svg, equations) => ({
  nodeId:'junior_chem_'+node, topic, questionType:'solution', stem,answer,
  explanation:stages(...explain,equations),svg,equations,
});

export const solutionFamilies = [
  i => {
    const s=i+2,m=5-i,c=i+3,ba=i%2+1,oh=i+1,carb=i+2;
    const nSalt=2*(s+m+c+ba+carb)+oh;
    const acid=.365*(oh+2*carb);
    const equations=[E.baS,E.mgOH,E.caC,E.baC,E.neutral,E.carbAcid];
    return row('c9_i6','海水晒盐后粗盐除三种可溶杂质',
      '某粗盐溶液的可溶杂质为Na₂SO₄ '+n(1.42*s)+' g、MgCl₂ '+n(.95*m)+' g、CaCl₂ '+n(1.11*c)+' g。依次加BaCl₂、NaOH、Na₂CO₃，理想模型下对应杂质定量沉淀。除硫酸根后BaCl₂过量'+n(2.08*ba)+' g；除镁后NaOH过量'+n(.4*oh)+' g；Na₂CO₃将Ca²⁺、剩余Ba²⁺沉尽后自身剩'+n(1.06*carb)+' g。① 哪步产生沉淀需过滤，末步盐酸在何时加入？② 求恰好除去余碱、余碳酸盐所需纯HCl质量。③ 相比原粗盐，新生成NaCl质量是多少？',
      '① Na₂CO₃处理完成后过滤，向滤液加入适量盐酸。② '+n(acid)+' g。③ '+n(.585*nSalt)+' g。',
      ['过量BaCl₂就是后续两种碳酸盐的一个来源，过量NaOH和Na₂CO₃留到滤液末端。','Ba²⁺沉硫酸根，OH⁻沉镁，CO₃²⁻沉钙和余钡，过滤后HCl去除剩余OH⁻和CO₃²⁻。',
       'HCl按40∶36.5、106∶73分别为'+n(.365*oh)+' g与'+n(.73*carb)+' g，合计'+n(acid)+' g。以0.585 g为一份NaCl，各步新增份数依次为'+[2*s,2*m,2*c,2*ba,oh,2*carb].join('、')+'，合得'+n(.585*nSalt)+' g。','写“先过滤，再加适量稀盐酸”，否则盐酸会溶解碳酸盐沉淀。若需晶体，继续蒸发结晶。'],
      flow('粗盐除杂与母液处理',[['粗盐溶液','硫酸钠 '+n(1.42*s)+' g'],['加入 BaCl₂','硫酸钡沉淀'],['加入 NaOH','氢氧化镁沉淀'],['加入 Na₂CO₃','充分反应'],['过滤','分出固相'],['滤液加适量稀盐酸','再蒸发结晶']]),
      equations);
  },
  i => {
    const a=i+5, loss=i%3+1, useful=a-loss, brine=50+10*i;
    const liquor=8+3*i;
    const equations=[E.mgOH,E.mgAcid];
    return row('c6_i8','盐卤镁回收率与产品溶液配制',
      '取盐卤'+brine+' g，其中含MgCl₂ '+n(.95*a)+' g，其余可溶盐不和NaOH反应。加NaOH使Mg²⁺全部沉淀。过滤、洗涤时损失Mg(OH)₂ '+n(.58*loss)+' g。对剩余固体用'+liquor+'%稀盐酸恰好溶解，无其他损失。计算① 理论沉淀质量及镁回收率（百分数保留两位小数）；② 盐酸溶液用量；③ 所得再生MgCl₂溶液的溶质质量分数（百分数保留两位小数）。产品溶液只由剩余纯固体和已知稀盐酸形成。',
      '① '+n(.58*a)+' g、'+(useful/a*100).toFixed(2)+'%。② '+n(.73*useful*100/liquor)+' g。③ '+(.95/(.58+.73*100/liquor)*100).toFixed(2)+'%。',
      ['进料的MgCl₂量决定理论沉淀，第二反应以实际回收的固体为基准。','盐卤加碱、过滤洗涤、用盐酸溶解。产品种类回到MgCl₂，但镁元素不能超过实际回收量。',
       '95∶58给理论Mg(OH)₂ '+n(.58*a)+' g，实际'+n(.58*useful)+' g。58∶73∶95给出所需纯HCl '+n(.73*useful)+' g、生成MgCl₂ '+n(.95*useful)+' g。总液质量=实际纯固体质量+稀盐酸用量。','说明洗涤除去附着的可溶杂质；回收率用实际与理论的镁量同口径相除。'],
      flow('盐卤制高纯镁盐',[['盐卤样本','MgCl₂ '+n(.95*a)+' g'],['投加 NaOH 溶液','镁盐沉淀'],['过滤、洗涤','沉淀损失 '+n(.58*loss)+' g'],['加入 '+liquor+'% 稀盐酸','恰好溶解'],['再生 MgCl₂ 溶液','求质量分数']]),
      equations);
  },
  i => {
    const a=2*i+1,b=i+3,h=.365*(a+2*b),sample=29+6*i;
    const acidSol=h/.073;
    const finalInert=.585*(a+2*b);
    const closeMass=sample+acidSol-.44*b;
    const equations=[E.neutral,E.carbAcid,E.caC];
    return row('c8_i6','清洗液变质的平行样定量',
      '清洗液部分变质，溶质仅有NaOH、Na₂CO₃。取两份各'+sample+' g同质样品。甲加过量CaCl₂溶液，用量和实验浓度经过检验，在本题条件下只将碳酸根完全转化为白色沉淀，得到干燥固体'+b+' g。乙用7.3%盐酸滴至两种溶质恰好完全反应，消耗盐酸溶液'+n(acidSol)+' g。① 利用甲净沉淀计算每份Na₂CO₃质量。② 求每份NaOH质量。③ CO₂完全逸出后，乙的NaCl质量分数是多少（两位小数）？',
      '① '+n(1.06*b)+' g。② '+n(.4*a)+' g。③ '+(finalInert/closeMass*100).toFixed(2)+'%。',
      ['甲用固相单独定碳酸根，乙的总酸耗再减掉碳酸盐份额。','甲沉钙得到CaCO₃；乙的HCl分别属于碱与碳酸盐支路。',
       '100∶106给Na₂CO₃ '+n(1.06*b)+' g，其耗酸'+n(.73*b)+' g。乙纯酸为'+n(h)+' g，余酸'+n(.365*a)+' g，换算得NaOH '+n(.4*a)+' g。两支路共生成NaCl '+n(finalInert)+' g，扣掉逸出CO₂后乙液为'+n(closeMass)+' g。','要写“等质量、同质的两份样品”；浓度计算只用乙的反应体系。'],
      matrix('变质清洗液平行测定',['平行样','投料','测得数据'],[['甲',sample+' g 样品 + CaCl₂','CaCO₃ '+b+' g'],['乙',sample+' g 样品 + 7.3% 盐酸','盐酸 '+n(acidSol)+' g']],'甲过滤后称固体；乙气体完全逸出后计算浓度。'),
      equations);
  },
  i => {
    const a=i+4,inert=1.3+i*.5,solutionMass=10*a,gas=.44*a,calcium=1.11*a,initial=a+inert;
    const post=solutionMass+a-gas;
    const target=5+i;
    const added=calcium*100/target-post;
    const equations=[E.caAcid];
    return row('c3_i7','石灰石两相分离与产品稀释',
      '取石灰石粉'+n(initial)+' g（含CaCO₃和不溶且不反应的杂质），加7.3%稀盐酸。注入'+solutionMass+' g时恰好完全反应，共生成CO₂ '+n(gas)+' g，无水或盐酸逸出。① 求石灰石中CaCO₃的质量分数（两位小数）。② 过滤后，求滤液中CaCl₂质量（滤渣附液忽略）。③ 欲将全部滤液配成CaCl₂质量分数'+target+'%的溶液，需加水多少克（两位小数）？',
      '① '+(a/initial*100).toFixed(2)+'%。② '+n(calcium)+' g。③ '+added.toFixed(2)+' g。',
      ['反应后的质量既要扣气体，也不能把不溶物算进滤液。','先用CO₂获取CaCO₃有效反应质量，再从滤液守恒推出加水质量。',
       '由44∶100∶111得CaCO₃ '+a+' g、CaCl₂ '+n(calcium)+' g。滤液质量='+solutionMass+'+'+a+'−'+n(gas)+'='+n(post)+' g。目标液质量='+n(calcium)+'÷'+target+'%，差值'+added.toFixed(2)+' g。','质量分数的分母为处理后整份液相质量；加水前后溶质CaCl₂守恒。'],
      chart('石灰石加酸生成二氧化碳','累计盐酸溶液质量 / g','累计 CO₂ 质量 / g',[{label:'二氧化碳质量',points:[[0,0],[solutionMass,gas,'反应终点 '+point(solutionMass,gas)],[solutionMass+10,gas]]}]),
      equations);
  },
  i => {
    const a=i+4,b=i%3+1;
    const labels=[['A','B','C','D'],['D','A','B','C'],['C','D','A','B'],['B','C','D','A'],['C','A','D','B']][i];
    const [carbonate,oxide,lime,chloride]=labels;
    const equations=[E.calcine,E.hydration,E.lime,E.caAcid];
    return row('c5_i10','钙系闭环推断与回收损耗',
      '四物质'+labels.join('、')+'均含钙。'+carbonate+'为常见白色矿物的主要成分，高温变成'+oxide+'，并生成能使石灰水变浑浊的气体。'+oxide+'遇水放热变成'+lime+'。'+lime+'接触该气体可回到'+carbonate+'。'+carbonate+'遇足量稀盐酸得到'+chloride+'溶液。① 写各字母化学式及高温反应。② 投'+a+' g纯'+carbonate+'，完全煅烧及加水后，转移损失'+n(.74*b)+' g纯'+lime+'；其余在不过量的CO₂中恰好转回'+carbonate+'，求回收质量。③ 写一条检验气体的现象。',
      '① '+carbonate+'=CaCO₃，'+oxide+'=CaO，'+lime+'=Ca(OH)₂，'+chloride+'=CaCl₂；'+E.calcine.display+'。② '+(a-b)+' g。③ 通入澄清石灰水，出现白色浑浊。',
      ['“高温出气、遇水放热、遇气回矿物”三条同时指向钙循环。','碳酸钙高温生成氧化钙，氧化钙水化成氢氧化钙；氢氧化钙吸收适量CO₂恢复碳酸钙。',
       '理想全回收仍为'+a+' g CaCO₃。损失的'+n(.74*b)+' g Ca(OH)₂按74∶100对应'+b+' g CaCO₃，故回收'+(a-b)+' g。','CO₂检验写“通入澄清石灰水，出现白色浑浊”；避免持续过量通气使沉淀消失。'],
      flow('钙化合物的四个转化步骤',[[carbonate+' 白色矿物','高温生气'],[oxide+' 固体','加水时放热'],[lime+' 含钙物质','通适量生成的气体'],[carbonate+' 回收固相','遇足量稀盐酸'],[chloride+' 无色盐溶液','求化学式']],['含钙主线标在方框中，气体沿旁路回用。']),
      equations);
  },
  i => {
    const a=i+3,retained=a-1;
    const labels=[['X','Y','Z','W'],['W','X','Y','Z'],['Z','Y','W','X'],['Y','W','X','Z'],['Z','X','W','Y']][i];
    const [metal,oxide,salt,precip]=labels;
    const equations=[E.cuHeat,E.cuOAcid,E.cuSO4OH,E.cuOHHeat];
    return row('c16_i2','铜系颜色推断与氧化物回收',
      '按图完成色变实验。紫红色固体'+metal+'在空气中加热成黑色'+oxide+'。用稀硫酸将'+oxide+'完全溶解，得蓝色溶液'+salt+'。随后向'+salt+'滴加NaOH得蓝色沉淀'+precip+'，洗净后加热又得'+oxide+'。① 推断'+labels.join('、')+'对应物质。② 由'+n(.64*a)+' g纯'+metal+'开始，所得'+precip+'在转移中损失'+n(.98*(a-retained))+' g，因加热分解损失的水按理论值计。求最终回收'+oxide+'的质量、以及相对首次制得'+oxide+'的回收率（两位小数）。③ 说明洗涤蓝色沉淀的目的。',
      '① '+metal+'为Cu，'+oxide+'为CuO，'+salt+'为CuSO₄，'+precip+'为Cu(OH)₂。② '+n(.80*retained)+' g，'+(retained/a*100).toFixed(2)+'%。③ 除去沉淀表面吸附的可溶性盐及可能过量的碱。',
      ['用紫红色金属与蓝色沉淀锁定铜，用两次出现的黑色物连接加热支路。','铜氧化成CuO，CuO入酸成CuSO₄，铜盐遇碱沉淀，加热沉淀回CuO。',
       '64∶80给初次CuO '+n(.8*a)+' g。按98∶80，转移损失相当于CuO 0.8 g，最终CuO '+n(.8*retained)+' g。回收率用两次称量的CuO质量比。','过滤取沉淀；洗涤用少量水多次淋洗，去除表面可溶杂质后再加热。'],
      flow('铜化合物颜色变化路线',[[metal+' 紫红色固体','在空气中加热'],[oxide+' 黑色固体','加入稀硫酸'],[salt+' 蓝色溶液','滴加 NaOH'],[precip+' 蓝色沉淀','洗涤后加热'],[oxide+' 回收黑色固体','记录质量']]),
      equations);
  },
  i => {
    const a=i+3,residue=1.2+i*.57,m0=1.68*a+residue,m1=1.06*a+residue,gas=.44*a;
    const equations=[E.heatBic,E.lime,E.carbAcid];
    return row('c3_i6','碳酸氢钠热分解的气固双证据',
      '某NaHCO₃/NaCl样品在加热前为'+n(m0)+' g，干燥条件下恒重后为'+n(m1)+' g。把逸出气体冷却，导入足量澄清石灰水，经确认CO₂全部转成沉淀，称得白固体。① 求原样品NaHCO₃质量分数（两位小数）。② 求预计石灰水新增沉淀质量，用来交叉检查固体失重结果。③ 若将加热后原容器内全部固体溶解，加入稀盐酸至碳酸盐恰好反应完，求两次产生的CO₂总质量。',
      '① '+(1.68*a/m0*100).toFixed(2)+'%。② '+a+' g。③ '+n(2*gas)+' g。',
      ['加热失重同时含水和CO₂；用石灰水沉淀可单独读出CO₂。','加热气路与容器残留固体分开追踪；残留Na₂CO₃遇酸才能释放第二份气体。',
       '失重'+n(.62*a)+' g，由62∶168得NaHCO₃ '+n(1.68*a)+' g，热分解CO₂ '+n(gas)+' g。按44∶100得沉淀'+a+' g；容器剩余Na₂CO₃ '+n(1.06*a)+' g遇酸再放CO₂ '+n(gas)+' g。','写“过滤、洗涤、干燥至恒重”；冷却气体后再吸收，避免热气引入额外实验偏差。'],
      flow('同一份样品的气相测定与固相复验',[['加热样品','初质量 '+n(m0)+' g'],['气相冷却','通足量澄清石灰水'],['称气路沉淀','交叉复核'],['另取原容器固相','质量 '+n(m1)+' g'],['加适量稀盐酸','计量第二份气体']]),
      equations);
  },
  i => {
    const a=i+3,mass=a+1.7+i*.25,gas=.44*a, measured=(.89+i*.02)*gas,rate=measured/gas*100;
    const equations=[E.caAcid,E.lime];
    return row('c15_i7','气路气密性诊断与收集损失',
      '同一装置制CO₂。发生瓶中有'+n(mass)+' g样品（仅CaCO₃与不反应杂质），滴入足量稀盐酸，安全完成反应。按题设，发生瓶在反应前后用同一套称量附件称量，质量差'+n(gas)+' g仅由CO₂离开造成。气体经不吸收CO₂的干燥瓶进入预先排尽空气的收集袋，实际袋中CO₂质量为'+n(measured)+' g。① 求样品中CaCO₃质量分数（两位小数）。② 求CO₂收集率和未收集质量（百分数保留整数）。③ 若故障只可能在发生瓶出口到袋口之间，写开反应前检验通路气密性的做法和判据，并说明怎样确认收集的是CO₂。',
      '① '+(a/mass*100).toFixed(2)+'%。② '+rate.toFixed(0)+'%，'+n(gas-measured)+' g。③ 未加反应物时封闭末端，用气密注射器建立小压差并固定活塞，观察接上的压差计读数能否保持稳定；另取气体通入澄清石灰水应变浑浊。',
      ['发生瓶失重代表离开发生瓶的总CO₂，袋中称得的是实际收到的量。','气路单独进行气密性检验，发生、干燥与收集三个环节分开判断。',
       '按44∶100得CaCO₃ '+a+' g。收集率='+n(measured)+'÷'+n(gas)+'×100%='+rate.toFixed(0)+'%，损失'+n(gas-measured)+' g。','检漏限定在反应开始前，并写“封闭通路、轻推建立小压差并固定活塞、观察压差读数保持稳定”。取样检验后用石灰水吸收少量剩气。'],
      gasRig('CO₂ 发生、干燥与收集气路','发生瓶：'+n(mass)+' g 样品与稀盐酸','干燥瓶：不吸收 CO₂','收集：气袋质量回读'),
      equations);
  },
  i => {
    const a=i+3,b=6-i,na=.585*a,ca=1.11*b, sample=na+ca;
    const precip=1.435*(a+2*b), ag=1.7*(a+2*b),fraction=8+i*2;
    const equations=[E.agNaCl,E.agCaCl];
    return row('c9_i5','两种氯化物的总质量与银盐联立',
      '取'+n(sample)+' g无水NaCl和CaCl₂混合盐，全部溶解。用质量分数'+fraction+'%的AgNO₃溶液恰好沉尽所有氯离子，沉淀洗涤、干燥后为'+n(precip)+' g。① 写两种产生同一沉淀的方程式。② 求样品中两盐的质量。③ 求所用AgNO₃溶液质量（两位小数）。给定相对分子质量：NaCl 58.5、CaCl₂ 111、AgCl 143.5、AgNO₃ 170。',
      '① '+E.agNaCl.display+'；'+E.agCaCl.display+'。② NaCl '+n(na)+' g，CaCl₂ '+n(ca)+' g。③ '+(ag*100/fraction).toFixed(2)+' g。',
      ['两盐都给AgCl，关键是111 g CaCl₂给出的AgCl相当于两个143.5 g。','设两盐质量为x、y，建立样品总质量与AgCl干燥质量两方程。',
       '列 x+y='+n(sample)+'，143.5x÷58.5+287y÷111='+n(precip)+'。解得x='+n(na)+' g、y='+n(ca)+' g。AgCl与AgNO₃按143.5∶170，理论纯AgNO₃为'+n(ag)+' g，除以'+fraction+'%得溶液质量。','洗涤去可溶硝酸盐，过滤后干燥；CaCl₂中每式量含两个氯，比例式系数必须计入。'],
      flow('混合氯化物的银盐沉淀计量',[['干燥混合样',n(sample)+' g'],['加 '+fraction+'% AgNO₃','恰好完全反应'],['AgCl 沉淀','干燥 '+n(precip)+' g'],['追溯原盐质量','求 AgNO₃ 溶液用量']]),
      equations);
  },
  i => {
    const a=i+4,b=i%3+1,rest=a-b;
    const base=.8*b, more=.8*rest, solid=.98*b, stock=1.35*a;
    const divider=5+i;
    const equations=[E.cuClOH,E.cuHcl];
    return row('c16_i7','金属离子分批沉降与返溶',
      '有含CuCl₂、NaCl的混合废液，不含游离盐酸，CuCl₂质量为'+n(stock)+' g。第一次投入仅含'+n(base)+' g NaOH的溶液，充分反应过滤得蓝色沉淀甲。再给原滤液补加NaOH使铜离子恰好完全沉淀并过滤，得沉淀乙。两批沉淀均洗净，取甲用质量分数'+divider+'%盐酸恰好返溶。① 求甲、乙两批沉淀干燥质量。② 第一次滤液中溶质有哪些，第二批消耗NaOH多少克？③ 求用于返溶甲的盐酸溶液质量（两位小数）。设所有蓝色沉淀均以Cu(OH)₂计。',
      '① 甲 '+n(solid)+' g，乙 '+n(.98*rest)+' g。② NaCl、CuCl₂；'+n(more)+' g。③ '+(.73*b*100/divider).toFixed(2)+' g。',
      ['第一次滤液留有铜离子；两次NaOH错一份，就会错算回收与返溶总量。','第一次按投入的碱算甲，剩铜用物料差求乙，再只用甲算酸。',
       '按80∶135∶98，第一批消耗NaOH '+n(base)+' g对应CuCl₂ '+n(1.35*b)+' g，得甲'+n(solid)+' g；剩CuCl₂ '+n(1.35*rest)+' g得乙'+n(.98*rest)+' g。按98∶73，甲返溶耗纯HCl '+n(.73*b)+' g，再除以'+divider+'%。','把返溶限定为已洗涤的甲，滤液中的NaOH只在超过总需量时才可能存在。'],
      flow('含铜溶液的两次沉淀与支路返溶',[['含铜废液','CuCl₂ '+n(stock)+' g'],['限量加 NaOH','NaOH 有效质量 '+n(base)+' g'],['第一次过滤','甲与原滤液'],['滤液补加 NaOH','第二次过滤得乙'],['另取沉淀甲','用 '+divider+'% 盐酸返溶']]),
      equations);
  },
];

