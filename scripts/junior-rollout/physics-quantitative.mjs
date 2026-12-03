import {choice,fill,recap,fmt,expect} from './physics-format.mjs';
import {seriesSvg,immersionSvg} from './physics-diagrams.mjs';

const scenes=[
 {title:'校园科技节',travel:['巡检小车',60,20,20,5,15],pressure:['周转木箱',360,120,6],circuit:['展板限流',9,12,18],heat:['手洗用水',0.4,16,26],echo:['池边声测',340,0.24],mirror:['舞台演员',1.9,0.3],depth:['景观水池',1000,0.24,0.64],float:['金属块',6,200],watt:['提示灯',6,0.3]},
 {title:'桥边观察站',travel:['河岸搬运车',90,30,30,5,5],pressure:['称量货柜',840,200,3],circuit:['水位监测面板',12,25,15],heat:['温水试杯',0.25,18,38],echo:['桥下测距',340,0.3],mirror:['展面指示牌',2.4,0.9],depth:['水簸箕实验',1000,0.08,0.32],float:['玻璃试件',5,150],watt:['桌灯',8,0.5]},
 {title:'体育训练营',travel:['场地移动台',84,21,42,7,14],pressure:['训练移动架',1000,160,5],circuit:['发令辅助器',10,30,20],heat:['洗手水样',0.6,20,35],echo:['空廊回声',340,0.16],mirror:['室内体操镜',1.5,0.4],depth:['分层水筒',1000,0.14,0.58],float:['球形样件',7,300],watt:['计时器',5,0.4]},
 {title:'图书馆改造',travel:['搬书车',120,40,40,10,30],pressure:['双箱装车',630,150,7],circuit:['阅览台模块',6,9,21],heat:['清洗器皿',0.5,20,32],echo:['大厅反射声',340,0.18],mirror:['展示柜铭牌',2.7,0.8],depth:['冷却液槽',800,0.10,0.45],float:['实心铜件',9,480],watt:['指示器',9,0.2]},
 {title:'乡村实验教室',travel:['地面输送车',70,14,30,6,30],pressure:['组合器具箱',480,80,5],circuit:['演示面板',8,12,28],heat:['生活用热水',0.75,15,27],echo:['河湾回波',340,0.26],mirror:['实验站标牌',2.0,0.7],depth:['油层实验桶',800,0.18,0.38],float:['沉入样件',8,350],watt:['线圈显示灯',12,0.25]},
 {title:'雨后道路实验',travel:['坡道取样车',100,25,20,10,5],pressure:['活动仪器柜',540,120,5],circuit:['警示电路',15,30,20],heat:['烧杯水样',0.35,20,40],echo:['楼道回声',340,0.32],mirror:['仪器标尺',3.1,1.2],depth:['玻璃量杯',1000,0.12,0.37],float:['圆柱形样件',7,230],watt:['状态指示灯',4,0.3]},
 {title:'山地安全调查',travel:['记录设备拖车',108,27,36,9,12],pressure:['气象箱',720,150,6],circuit:['电阻传感阵列',12,32,16],heat:['保温桶水样',0.8,17,32],echo:['崖面反射',340,0.4],mirror:['观测台镜面',3.6,1.5],depth:['测量液体试验',1200,0.05,0.25],float:['下沉探头',12,620],watt:['遥测台小灯',6,0.45]},
 {title:'社区节能小站',travel:['低速清扫车',50,10,70,14,16],pressure:['移动能源箱',980,100,7],circuit:['节能模块',10,32,18],heat:['储水器样品',1.2,22,32],echo:['挡音墙测距',340,0.22],mirror:['社区签到牌',2.2,0.6],depth:['深液面实验',900,0.14,0.54],float:['悬挂砝码',10,420],watt:['柜内照明',8,0.35]}
];
export const contexts=scenes;
const G='本题重力加速度取10 N/kg。';
const firstThree=(correct,wrong)=>[...new Set(wrong)].filter(item=>item!==correct).slice(0,3);
const val=(number,unit)=>fmt(number)+' '+unit;

function transport(paper,row,title){
 const [device,s1,t1,s2,t2,wait]=row;
 const d=s1+s2,t=t1+t2+wait,v=d/t;
 const stem=title+'中，'+device+'第1段经过'+s1+' m用'+t1+' s；在标志处静止等待'+wait+' s；第2段再经过'+s2+' m用'+t2+' s。由出发到最终停止的平均速度是多少？';
 const answer=val(v,'m/s');
 const alternatives=firstThree(answer,[val(d/(t1+t2),'m/s'),val((s1/t1+s2/t2)/2,'m/s'),val(s1/t1,'m/s'),val(s2/t2,'m/s'),val(s1/t,'m/s'),val(d/wait,'m/s')]);
 const steps='全程总路程='+s1+'+'+s2+'='+d+' m；经历时间='+t1+'+'+wait+'+'+t2+'='+t+' s，所以v='+d+'÷'+t+'='+answer+'。';
 return {question:choice(7,paper,'average','分段运动中停歇的平均速度',stem,answer,alternatives,'从“由出发到停止”锁定时间口径；停车时路程为0，经历时间不为0。',steps,
   '先去掉等待时间再除，求的是行驶期间的平均速率。各段速度的简单平均要满足等时等口径，不能随意套。','若将等待时间再增5 s而行驶不变，平均速度改为'+d+'÷'+(t+5)+'，可直接判定小于原来。','平均速度只跟指定阶段的总路程和总时间有关。'),
 memory:recap('average',device+'分段运动考全程平均速度：物体途中停着，也要把等待时间计入________。','总时间','速度口径')};
}
function pressure(paper,row,title){
 const [device,F,S,n]=row;
 const total=S*n*0.0001,p=F/total;
 const stem=title+'准备移动一只'+device+'。放在同一台面匀速水平移动时其对台面竖直压力可视为'+F+' N，'+n+'个支脚均与台面完全接触，每个支脚接触面积'+S+' cm²。平均压强为多少？';
 const answer=val(p,'Pa');
 const alts=[val(F/(S*0.0001),'Pa'),val(F/(S*n),'Pa'),val(F*n/(S*0.0001),'Pa')];
 return {question:choice(8,paper,'pressure','接触面积叠加与平均压强',stem,answer,alts,
  '题求整体平均压强。先用n乘每个支脚的接触面积，用平方米作统一单位。',
  '总面积='+S+'×'+n+' cm²='+fmt(total)+' m²，p=F/S='+F+'÷'+fmt(total)+'='+answer+'。',
  '算平均压强不能只用一个脚的面积而把整体压力全放上去。1 cm²=0.0001 m²。',
  '若支脚接触面积均增大为原来的二倍且总压力不变，则平均压强为原来的一半。',
  '平均压强用总压力除真实接触面积，平方单位换算不能少两个0。'),
 memory:recap('pressure',device+'有多个支脚同时接触地面，求平均压强时面积填各脚接触面积的________。','总和','地面压强')};
}
function series(paper,row,title){
 const [device,U,R1,R2]=row;
 const R=R1+R2,I=U/R;
 const text=title+'的'+device+'线路如图，电源电压'+U+' V保持不变，两电阻标定为'+R1+' Ω与'+R2+' Ω，导线电阻忽略。电路接通后通过R₁的电流是多少？';
 const answer=val(I,'A');
 return {question:choice(9,paper,'network','串联总电阻与干路电流',text,answer,firstThree(answer,[val(U/R1,'A'),val(U/R2,'A'),val(2*U/R,'A'),val(I/2,'A')]),
  '两个电阻在唯一电流路径，先求同一路上的等效电阻，再用全电源电压求电流。',
  '串联R总='+R1+'+'+R2+'='+R+' Ω；I总=U/R总='+U+'÷'+R+'='+answer+'。串联两处电流相同，I₁=I总。',
  '直接写U/R₁把全电压当成R₁的端电压。用一段电阻计算必须配那一段两端的实际电压。',
  '断开R₂后如果留下空接头，不是把R₂的电阻当0，而是整个回路断开。连接完好的新电阻才可代入计算。',
  '串联R加，I同，U分；全路数据配全路。',seriesSvg('R₁','R₂')),
 memory:recap('network',device+'中串联两个电阻，按全电源电压求电流前，需要将两个电阻值________。','相加','串联电路')};
}
function heat(paper,row,title){
 const [item,m,T1,T2]=row;
 const delta=T2-T1,Q=4200*m*delta;
 const stem=title+'测算'+item+'的吸热量：质量'+m+' kg的水从'+T1+' ℃升到'+T2+' ℃。取水的比热容4.2×10³ J/(kg·℃)，水没有沸腾，也没有质量损失。水吸热多少？';
 const answer=val(Q,'J');
 return {question:choice(10,paper,'heat','水吸热量与温升',stem,answer,firstThree(answer,[val(4200*m*T2,'J'),val(4200*delta,'J'),val(Q/10,'J'),val(Q*10,'J')]),
  '求水本身吸热。先读出质量与初、末温，再用ΔT=末温−初温。',
  'ΔT='+T2+'−'+T1+'='+delta+' ℃。Q=cmΔT=4200×'+m+'×'+delta+' J='+answer+'。',
  '把末温直接当温升多计了从0 ℃到初温的热量。也不能遗漏质量或用时间代替温升。',
  '水量不变且终温增加2 ℃，所需额外热量为4200×'+m+'×2 J。',
  'Q=cmΔT要求水不发生物态变化，ΔT不是某个时刻温度。'),
 memory:recap('heat',item+'从'+T1+' ℃到'+T2+' ℃，代入Q=cmΔT的ΔT数值是________ ℃。',fmt(delta),'水的温升')};
}
function echoFill(row,title){
 const [caseName,v,t]=row; const d=v*t/2;
 return fill(11,'echo','回波时间换算单程测距',title+'用传感器进行'+caseName+'。在可认为介质均匀、目标墙静止的条件下，声速取'+v+' m/s；从发出脉冲到收到该墙反射回波间隔'+t+' s。传感器离墙____ m。',fmt(d),
   '发射点也是接收点，回波时钟覆盖“去+回”。',
   '发射到接收的总距离s总=vt='+v+'×'+t+'='+fmt(v*t)+' m；单程d=s总/2='+fmt(d)+' m。',
   '不除以2会把往返距离当成墙距。如果收发分开则要另画路径。',
   '若墙距增大为原来的二倍且声速不变，记录到的回波等待时间也变成原来的二倍。',
   '单探头取声速乘往返时间再除二。');
}
function mirrorFill(row,title){
 const [name,d,s]=row; const now=d-s;const span=2*now;
 return fill(12,'mirror','移动后像到物的间距',title+'让'+name+'面对竖直平面镜，最初距镜'+d+' m再沿镜面法线朝镜移动'+s+' m，最后仍未到镜前贴面。此时物与自己的平面镜像相距____ m。',fmt(span),
  '先算物到镜的现距离，再对镜面对称，题目最后求物像间距。',
  '新物距d='+d+'−'+s+'='+fmt(now)+' m，像距镜也是'+fmt(now)+' m，在镜后；物像间距2d='+fmt(span)+' m。',
  '若题目改问像距镜面，不能再乘2；物像相在镜的两边而非同一侧做差。',
  '若镜面不动而物体再后退0.1 m，物像间距将多0.2 m。',
  '移近物体镜面两侧各近同量，间距改变量成倍。');
}
function depthFill(row,title){
 const [name,rho,h1,h2]=row;
 const diff=h2-h1,P=rho*10*diff;
 return fill(13,'hydro','同种液体中的两深度压强差',title+'把相同的传感头分别放入'+name+'液面下'+h1+' m与'+h2+' m处。容器开口、液体静止且密度'+rho+' kg/m³，两次表面气压相同。'+G+'深处比浅处的液体压强大____ Pa。',fmt(P),
  '两处同液体同表面大气压，计算液面以下的深度差。',
  'Δh='+h2+'−'+h1+'='+fmt(diff)+' m；Δp=ρgΔh='+rho+'×10×'+fmt(diff)+' Pa='+fmt(P)+' Pa。',
  '深度从自由液面向下量，不从杯底量。即使测绝对压强，两次表面气压在差值中也消掉。',
  '换成更密的静止液体且深度差不变，压强差会增大。',
  '均匀静液同一自由液面，Δp=ρgΔh。');
}
function floatFill(row,title){
 const [name,G0,V]=row;
 const F=1000*10*V*1e-6,reading=G0-F;
 expect(reading>0,'Fully immersed object for upward hanging must be denser than liquid');
 return fill(14,'archimedes','完全浸没时测力计读数',title+'中，'+name+'在空气中重力为'+G0+' N，外体积'+V+' cm³。装置如图，把它用弹簧测力计悬挂并完全浸没在水中，静止，不接触容器；物体表面无气泡，不吸水。水的密度取1.0×10³ kg/m³。'+G+'浸没时弹簧测力计示数____ N。',fmt(reading),
  '先用浸没条件求排水体积，再按向上浮力和拉力共同平衡重力。',
  'V排='+V+' cm³='+fmt(V/1000000)+' m³（等于外体积）；F浮=ρ水gV排='+fmt(F)+' N；T=G−F浮='+fmt(reading)+' N。',
  '用1 cm³=10⁻⁶ m³不要换成10⁻³。示数并不是浮力，浮力是空气和浸水示数的差。',
  '换成密度小于水的液体而仍浸没且能悬挂，向上浮力变小，测力计的示数变大。',
  '悬挂静止且完全浸没：V排=V物；T+F浮=G。',immersionSvg('试件'));
}
function powerFill(row,title){
 const [name,U,I]=row,P=U*I;
 return fill(15,'electricalPower','直流设备的实际功率',title+'的一只'+name+'在低压电路中稳定工作。电压表正确并联在灯两端，读'+U+' V；电流表正确串联在线路中，测得通过它的电流'+I+' A。灯当时的实际电功率____ W。',fmt(P),
  '明确电压和电流同属于一只用电器的同一时刻。',
  'P=UI='+U+' V×'+I+' A='+fmt(P)+' W。',
  '题目给的是实际工作读数，不能用没有给出的额定值。W是瓦，不是焦；若求电能还要乘时间。',
  '若条件短时保持30 s，电能W=Pt='+fmt(P*30)+' J。请用“电能”而不是“功率”表述。',
  '同一器件同一状态P=UI；电能要再乘时间。');
}
export function quantitativeQuestions(paper){
 const scene=scenes[paper-1],title=scene.title;
 return {
  choices:[transport(paper,scene.travel,title),pressure(paper,scene.pressure,title),series(paper,scene.circuit,title),heat(paper,scene.heat,title)],
  fills:[echoFill(scene.echo,title),mirrorFill(scene.mirror,title),depthFill(scene.depth,title),floatFill(scene.float,title),powerFill(scene.watt,title)]
 };
}

