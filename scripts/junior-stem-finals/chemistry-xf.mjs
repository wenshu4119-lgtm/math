import {n, point, chart, flow, matrix, E, stages, setting} from './chemistry-common.mjs';

function choice(index, correct, wrong) {
  const slot=index%4;
  const options=[...wrong];
  options.splice(slot,0,correct);
  if (new Set(options).size!==4) throw new Error('选项重复 '+options.join('|'));
  return {questionType:'choice',options,answer:'ABCD'[slot]};
}

const row = (node, topic, stem, explain, svg, equations, attributes = {}) => ({
  nodeId:'junior_chem_'+node, topic, stem, explanation:stages(...explain,equations),svg,equations,
  questionType:'blank',...attributes,
});

export const choiceFamilies = [
  i => {
    const a= i+1, b= i+3;
    const start=5*(a+b), finish=5*(a+2*b), gas=0.44*b;
    const answer=n(.4*a)+' g，'+n(1.06*b)+' g';
    const equations=[E.neutral,E.carbon1,E.carbon2];
    return row('c8_i6','酸碱混合滴定与气体拐点',
      setting(i)+'往含NaOH和Na₂CO₃的溶液中滴加质量分数7.3%的盐酸，每次加完充分反应。按图示分步模型，先发生中和，再把Na₂CO₃全部转成NaHCO₃，最后才释放CO₂。忽略CO₂溶解。初液中NaOH与Na₂CO₃的质量分别为多少？',
      ['气体起点前消耗的酸有两处去向，起点至平台的耗酸量恰对应NaHCO₃。','先用第二段求Na₂CO₃，再从第一段扣回同量HCl，余量归NaOH。',
       '第二段纯HCl为'+n((finish-start)*.073)+' g。取相对质量36.5∶106，得Na₂CO₃ '+n(1.06*b)+' g。第一段再扣同量HCl，纯HCl余'+n(.365*a)+' g，按36.5∶40得NaOH '+n(.4*a)+' g。','标出两段酸的用途，并强调起气点并非Na₂CO₃开始反应。'],
      chart('混合碱滴加盐酸','累计盐酸溶液质量 / g','累计 CO₂ 质量 / g',[{label:'CO₂ 质量',points:[[0,0],[start,0,'起气 '+point(start,0)],[finish,gas,'终点 '+point(finish,gas)],[finish+15,gas]]}]),
      equations, choice(i,answer,[n(.4*(a+b))+' g，'+n(1.06*b)+' g',n(.4*a)+' g，'+n(.53*b)+' g',n(.4*b)+' g，'+n(1.06*a)+' g']));
  },
  i => {
    const a= i+2, b=2*i+3;
    const x=.4*a,y=x+.8*b,precip=.58*b, salt=.95*b;
    const equations=[E.neutral,E.mgOH];
    return row('c3_i7','先中和后沉淀的双拐点',
      setting(i)+'取含HCl和MgCl₂的废液样品，逐次加入NaOH溶液。横轴已换算为累计加入的纯NaOH质量。按HCl完全反应后产生沉淀的模型，问样品中HCl与MgCl₂的质量各是多少（按此顺序填空）？',
      ['第一拐点只锁定游离酸，第二段NaOH才沉淀Mg²⁺。','读第一拐点x₁、中和后增量x₂−x₁，分段代入不同质量比。',
       '中和耗NaOH '+n(x)+' g，对应HCl '+n(.365*a)+' g。沉淀耗NaOH '+n(y-x)+' g，按80∶95得MgCl₂ '+n(salt)+' g。用沉淀质量'+n(precip)+' g按58∶95也可复核。','写“当酸恰好完全反应时才进入沉淀增长段”，计算用横轴差值。'],
      chart('酸性 MgCl₂ 溶液加碱','累计纯 NaOH 质量 / g','Mg(OH)₂ 质量 / g',[{label:'沉淀质量',points:[[0,0],[x,0,'A '+point(x,0)],[y,precip,'B '+point(y,precip)],[y+1.3,precip]]}]),
      equations,{answer:n(.365*a)+' g，'+n(salt)+' g'});
  },
  i => {
    const a=i+1, b=i+2, fe=5.6*a, zn=6.5*b, hFe=.2*a,hZn=.2*b, acidFe=7.3*a,acidZn=7.3*b;
    const x=(acidFe+acidZn)/2;
    const hAt=.2*(a+b)/2;
    const equations=[E.fh,E.zh];
    return row('c7_i3','金属与酸反应分段限量',
      '图示两份粉末各自与逐步加入的盐酸充分反应。A为'+n(fe)+' g Fe，B为'+n(zn)+' g Zn，横轴用累计纯HCl质量表示；两份分别加到'+n(x)+' g纯HCl时，各自放出H₂质量是多少？',
      ['横轴是投酸量，每一份须分别判酸限量还是金属限量。','两条曲线在酸不足时重合，Fe先进入平台，Zn仍处于上升段。',
       'Fe整份最多生成'+n(hFe)+' g H₂，投酸已达到其拐点；Zn未到拐点，按73 g HCl对应2 g H₂，得'+n(hAt)+' g。','说明纵轴是累计生成氢气，不能用金属活动性直接判气体质量。'],
      chart('铁、锌用酸量与放氢曲线','累计纯 HCl 质量 / g','累计 H₂ 质量 / g',[{label:'A 铁粉',points:[[0,0],[acidFe,hFe,'A '+point(acidFe,hFe),27],[acidZn+4,hFe]]},{label:'B 锌粉',points:[[0,0],[acidZn,hZn,'B '+point(acidZn,hZn),-13],[acidZn+4,hZn]]}],{ticks:[acidFe,acidZn]}),
      equations,choice(i,n(hFe)+' g，'+n(hAt)+' g',[n(hFe)+' g，'+n(hZn)+' g',n(hAt)+' g，'+n(hAt)+' g',n(hAt)+' g，'+n(hFe)+' g']));
  },
  i => {
    const ag=i+2,cu=4,feVal=ag+[-1,0,1,4,5][i];
    const fe=2.8*feVal, agMass=10.8*ag,cuMass=3.2*cu;
    const producedAg=10.8*Math.min(ag,feVal), producedCu=3.2*Math.min(cu,Math.max(0,feVal-ag)), leftFe=2.8*Math.max(0,feVal-ag-cu);
    const status=feVal<ag ? ['Ag','AgNO₃、Cu(NO₃)₂、Fe(NO₃)₂'] :
      feVal===ag ? ['Ag','Cu(NO₃)₂、Fe(NO₃)₂'] : feVal<ag+cu ? ['Ag、Cu','Cu(NO₃)₂、Fe(NO₃)₂'] :
      feVal===ag+cu ? ['Ag、Cu','Fe(NO₃)₂'] : ['Ag、Cu、Fe','Fe(NO₃)₂'];
    const equations=feVal<=ag?[E.feAg]:[E.feAg,E.feCu];
    return row('c7_i5','混合银盐铜盐与五种投铁临界状态',
      '由AgNO₃、Cu(NO₃)₂配成混合液。Ag⁺若全部转为Ag可得'+n(agMass)+' g，Cu²⁺若全部转为Cu可得'+n(cuMass)+' g。加入'+n(fe)+' g铁粉，题设按Ag⁺先完全反应再轮到Cu²⁺、铁的溶液产物均为亚铁盐计。过滤后，求滤渣总质量并依次写出滤渣、滤液中的物质（滤液只列溶质）。',
      ['滤渣是否有铁取决于两种离子是否都置换完；恰好用完和铁过量是不同状态。','铁先与Ag⁺反应，Fe∶Ag=56∶216；余铁再与Cu²⁺反应，Fe∶Cu=56∶64。',
       '实际析出Ag '+n(producedAg)+' g、Cu '+n(producedCu)+' g，余Fe '+n(leftFe)+' g，滤渣总质量'+n(producedAg+producedCu+leftFe)+' g。滤渣为'+status[0]+'，滤液为'+status[1]+'。','铁开始取代后一种离子前先标出前一种是否到零，恰好耗完的铁没有剩余滤渣。'],
      flow('分段加铁与过滤',[['混合液','可析 Ag '+n(agMass)+' g'],['加入铁粉',n(fe)+' g'],['充分反应后过滤','另有可析 Cu '+n(cuMass)+' g']]),
      equations,{answer:n(producedAg+producedCu+leftFe)+' g；滤渣'+status[0]+'；滤液'+status[1]});
  },
  i => {
    const a=2+i,b=3,val=a+[0,1,3,4,-1][i];
    const cu=Math.min(val,a), fe=Math.min(Math.max(0,val-a),b), zinc=Math.max(0,val-a-b);
    const residue=[cu&&'Cu',fe&&'Fe',zinc&&'Zn'].filter(Boolean).join('、');
    const solution=['ZnSO₄',val<a&&'CuSO₄',val<a+b&&'FeSO₄'].filter(Boolean).join('、');
    const acidH=.02*(fe+zinc);
    const equations=[E.znCu,...(fe?[E.znFe,E.fh]:[]),...(zinc?[E.zh]:[])];
    return row('c7_i5','锌逐段置换与滤渣二次检验',
      '混合液含CuSO₄ '+n(a*1.60)+' g、FeSO₄ '+n(b*1.52)+' g。加入Zn粉'+n(val*.65)+' g，按Cu²⁺优先且完全反应后才置换Fe²⁺计。过滤，给滤渣加足量稀盐酸。求理论放出的H₂质量和原滤液中溶质种类。',
      ['能与盐酸放氢的是滤渣里的Fe和剩余Zn，已置换出的Cu不放氢。','先分配Zn给Cu²⁺，再给Fe²⁺，最后判断余Zn；根据未置换量追踪滤液。',
       '按65∶160及65∶152依次分配锌粉。实际滤渣为'+residue+'，Fe '+n(fe*.56)+' g、Zn '+n(zinc*.65)+' g分别按56∶2和65∶2求氢，合计'+n(acidH)+' g。原滤液溶质为'+solution+'。','“滤渣加酸无气体”是本题某些条件下合理的零值；前后两次的滤液必须分清。'],
      flow('两次操作的物料关系',[['CuSO₄ 与 FeSO₄','混合溶液'],['投加 Zn 粉',n(val*.65)+' g'],['过滤','保留原滤液'],['滤渣加稀盐酸','记录 H₂ 质量']]),
      equations,{answer:n(acidH)+' g；'+solution});
  },
  i => {
    const s=i+2, c=6-i;
    const total=2.33*s+1.97*c, residue=2.33*s, gas=.44*c;
    const trueAnswer=n(1.42*s)+' g，'+n(1.06*c)+' g';
    const equations=[E.baS,E.baC,E.baAcid];
    return row('c16_i6','混合盐的沉淀酸洗反推',
      setting(i)+'将Na₂SO₄和Na₂CO₃混合物全部溶于水，加足量BaCl₂，过滤、洗涤、干燥后得'+n(total)+' g沉淀。用足量稀盐酸处理，取不溶固体洗涤、干燥后称量为'+n(residue)+' g。原有Na₂SO₄、Na₂CO₃质量各多少？',
      ['白色沉淀颜色相同；酸洗残渣和失重分别对应硫酸钡及碳酸钡。','BaSO₄耐稀盐酸，BaCO₃遇酸转入液相并放出CO₂。',
       '按233∶142，Na₂SO₄为'+n(1.42*s)+' g；按197∶106，由酸洗损失的'+n(1.97*c)+' g BaCO₃得Na₂CO₃ '+n(1.06*c)+' g，二次处理理论放出CO₂ '+n(gas)+' g。','过滤洗涤后须干燥至恒重；沉淀质量差含整份BaCO₃，气体质量只是其中一部分。'],
      flow('选择性酸洗图区',[['混合盐','完全溶解'],['足量 BaCl₂','沉淀 '+n(total)+' g'],['稀盐酸足量','过滤后称量'],['不溶固体',n(residue)+' g']]),
      equations,choice(i,trueAnswer,[n(1.42*s)+' g，'+n(1.97*c)+' g',n(2.33*s)+' g，'+n(1.06*c)+' g',n(1.42*(s+c))+' g，'+n(1.06*c)+' g']));
  },
  i => {
    const a=i+1,b=i+3, acidMass=.73*b;
    const equations=[E.baS,E.baC,E.carbAcid];
    return row('c16_i7','除硫酸根后清除过量钡与碳酸根',
      '某NaCl溶液混有Na₂SO₄及Na₂CO₃。按图先加过量BaCl₂，过滤，再向滤液加过量Na₂CO₃。第一次除杂前BaCl₂超出两种杂质总需量'+n(2.08*a)+' g；第二次补加Na₂CO₃后恰剩'+n(1.06*b)+' g可溶Na₂CO₃。若最终只保留NaCl，图中末两步与HCl质量选择何者？',
      ['BaCl₂过量由Na₂CO₃捕获，剩余可溶Na₂CO₃最终用盐酸除去。','钡沉淀先过滤，最后滴盐酸；否则酸会使BaCO₃沉淀溶解。',
       '与过量的'+n(1.06*b)+' g Na₂CO₃反应，按106∶73计算纯HCl为'+n(acidMass)+' g。BaCl₂的超量只影响前面的沉淀量。','写明“过滤后向滤液滴加适量稀盐酸”，气体逸尽后再处理溶液。'],
      flow('两步除盐杂的先后关系',[['混合溶液','NaCl 为目标物'],['过量 BaCl₂','充分反应'],['第一次过滤','取滤液'],['过量 Na₂CO₃','生成钡的沉淀'],['操作甲','填操作及去向'],['操作乙','填试剂及质量']],['第二次加料后剩余 Na₂CO₃ '+n(1.06*b)+' g']),
      equations,choice(i,'先过滤，再加含'+n(acidMass)+' g HCl的盐酸',['先加含'+n(acidMass)+' g HCl的盐酸，再过滤','先过滤，再加含'+n(acidMass/2)+' g HCl的盐酸','直接蒸发，随后加含'+n(acidMass)+' g HCl的盐酸']));
  },
  i => {
    const species = ['Na₂CO₃','HCl','CaCl₂','NaCl'];
    const orders=[[0,1,2,3],[2,3,0,1],[1,0,3,2],[3,2,1,0],[3,1,0,2]];
    const prep=orders[i], labels=['A','B','C','D'];
    const records=[];
    for(let a=0;a<4;a++) for(let b=a+1;b<4;b++){
      const pair=[prep[a],prep[b]].sort().join();
      records.push([labels[a]+' 与 '+labels[b],pair==='0,1'?'产生气泡':pair==='0,2'?'白色沉淀':'无明显现象']);
    }
    const target=[[1,2],[0,3],[2,0],[3,1],[0,1]][i];
    const correct=target.map(k=>species[prep[k]]).join('、');
    const wrong=target.map(k=>species[prep[(k+1)%4]]).join('、');
    const wrong2=target.map(k=>species[prep[(k+2)%4]]).join('、');
    const wrong3=target.map(k=>species[prep[(k+3)%4]]).join('、');
    const equations=[E.carbAcid,E.caC];
    const indexOf = k=>labels[prep.indexOf(k)];
    return row('c16_i4','无外加试剂的四瓶反应网络',
      '四瓶透明溶液为NaCl、Na₂CO₃、CaCl₂、HCl，每种恰一瓶，编号A、B、C、D。配对时均从原瓶新取足量试样，现象见图表。'+labels[target[0]]+'、'+labels[target[1]]+'两瓶依次为哪两种？',
      ['同一瓶既出现在冒气配对，又出现在沉淀配对，此瓶必为碳酸钠。','用共同参与的瓶号定核心，再由现象分出盐酸与氯化钙，最后确定食盐。',
       '两组都出现的是'+indexOf(0)+'（Na₂CO₃）；与之出气的'+indexOf(1)+'是HCl，出白色沉淀的'+indexOf(2)+'是CaCl₂，'+indexOf(3)+'为NaCl。','每次另取少量原溶液，避免把前次生成的盐当成原瓶组分。'],
      matrix('试剂两两混合记录',['取样组合','充分混合的实验现象'],records),equations,choice(i,correct,[wrong,wrong2,wrong3]));
  },
  i => {
    const a=i+2, p=a*1.0, begin=.44*a, end=2*begin, sample=1100+500*i;
    const equations=[E.lime,E.extraCO2];
    return row('c5_i7','二氧化碳过量使碳酸钙消失',
      '取'+sample+' g澄清石灰水，缓慢持续通入干燥CO₂，忽略物理溶解，按图含一升一降两段。若图中第二个回到横轴的点为B，求B处累计吸收CO₂的质量，并求原石灰水中Ca(OH)₂质量分数（保留两位小数）。',
      ['沉淀最大处先定Ca(OH)₂总量，回到横轴时每份沉淀又额外消耗一份CO₂。','石灰水与CO₂先生成CaCO₃；继续通入CO₂，沉淀转为可溶Ca(HCO₃)₂。',
       '由峰值'+n(p)+' g和100∶74得Ca(OH)₂ '+n(.74*a)+' g，配分数'+n(.74*a)+'÷'+sample+'×100%='+(.74*a/sample*100).toFixed(2)+'%。生成和消除沉淀各耗CO₂ '+n(begin)+' g，B为'+n(end)+' g。','两段均有CO₂参与反应；“恰好清澈”指固体转化完成，溶液仍含钙盐。'],
      chart('石灰水沉淀先增后减','累计吸收 CO₂ 质量 / g','CaCO₃ 质量 / g',[{label:'白色沉淀质量',points:[[0,0],[begin,p,'峰值 '+n(p)+' g'],[end,0,'B']]}],{ticks:[]}),
      equations,{
        answer:n(end)+' g；'+(.74*a/sample*100).toFixed(2)+'%',
        solutionSvg:chart('石灰水反应的两个计量拐点','累计吸收 CO₂ 质量 / g','CaCO₃ 质量 / g',[
          {label:'白色沉淀质量',points:[[0,0],[begin,p,'峰值 '+point(begin,p)],[end,0,'B '+point(end,0)]]}
        ]),
      });
  },
  i => {
    const b=i+2, s=2.3-.16*i;
    const solid=1.06*b+s, origin=1.68*b+s, loss=.62*b;
    const hcl=.73*b, gas=.44*b;
    const equations=[E.heatBic,E.carbAcid];
    return row('c3_i6','碳酸氢盐加热失重再滴酸',
      '把干燥的NaHCO₃、NaCl固体混合物加热至恒重，固体由'+n(origin)+' g变为'+n(solid)+' g，NaCl质量不变；冷却后将固体全部溶于水。加7.3%盐酸至其中Na₂CO₃完全反应，求至少需盐酸溶液多少克，以及第二阶段生成CO₂多少克。',
      ['第一次失重是H₂O和CO₂合计，先据62这一质量差找加热产物。','加热NaHCO₃得到Na₂CO₃；再按碳酸盐与HCl反应的比例核算。',
       '失重'+n(loss)+' g。由62∶106得Na₂CO₃ '+n(1.06*b)+' g；有效HCl '+n(hcl)+' g，折合7.3%盐酸'+n(hcl/.073)+' g；第二阶段CO₂ '+n(gas)+' g。','“加热至恒重”对应完全分解。“加盐酸至少”对应恰好计量，按有效HCl换成溶液质量。'],
      flow('加热与滴酸的两阶段',[['原混合固体',n(origin)+' g'],['加热至恒重','冷却至室温'],['剩余固体',n(solid)+' g'],['溶解、滴加盐酸','盐酸质量分数 7.3%']]),
      equations,{answer:n(hcl/.073)+' g；'+n(gas)+' g'});
  },
];


