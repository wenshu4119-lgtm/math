import {art, frac, radical, pair, eq, sign, shifted, tagged as p, plot, topic, question} from './math-core.mjs';

const inverseArea = topic('junior_math_c27_i5','反比例函数面积与同支割线',[
  [2,4,1,6],[4,3,2,8],[3,5,3,9],[2,7,2,10],[6,5,3,9],[5,4,1,12],[3,7,3,15],[8,5,4,8],
],(s,m,n,y)=>{
  const a=s*n,b=s*m,k=a*y,by=n*y/m;
  const area=frac(y*s*(m*m-n*n),2*m);
  const curve=plot(x=>k/x,a*0.77,b*1.19);
  const A=[a,y], B=[b,by], O=[0,0], C=[a,0], D=[b,0];
  return question({
    stem:`反比例函数 y=k/x（k＞0）的图象上有 A、B 两点，横坐标分别为 ${a} 和 ${b}，均在第一象限。O 为原点，S△OAB=${area}。过 A、B 分别向 x 轴作垂线，垂足为 C、D。求 k 的值。`,
    answer:String(k),
    distractors:[String(2*k),frac(y*s*(m*m-n*n),m),frac(k*m,n)],
    eye:'同一支上两个矩形面积相同，斜三角形的有向面积可以只用 k 表示。',
    model:'设 A(a,k/a)、B(b,k/b)。用梯形 ACDB 和两侧直角三角形的面积差，或用坐标面积式。',
    steps:[
      `**OC·AC=OD·BD=k**，故 A 的纵坐标为 k/${a}，B 的纵坐标为 k/${b}。`,
      `2S△OAB=b·AC−a·BD=k(${frac(m,n)}−${frac(n,m)})。`,
      `代入 2S=${frac(y*s*(m*m-n*n),m)}，得 **k=${k}**；反代两点确在同一支。`,
    ],
    trap:'斜三角形面积不等于任一投影三角形面积；割线在两射线之间，需取面积差。',
    review:['同支两点先写纵坐标的反比。','已知横坐标之比时，面积只依赖比例与 k。'],
    diagram:art('反比例函数同支割线',{axes:true,scaleEqual:false,grid:false,points:[p(O,'O'),p(A,`A(${a}, m)`),p(B,`B(${b}, n)`)],paths:[curve,[A,O,B],[A,B]]},{
      points:[p(O,'O'),p(A,`A(${a}, ${frac(y)})`),p(B,`B(${b}, ${frac(n*y,m)})`),p(C,'C'),p(D,'D')],
      grid:true,guides:[[A,C],[B,D]],
    },'虚线为投影，两个原点矩形的面积同为 k。'),
  });
});

const rollingWindow=topic('junior_math_pep_c22_s1','动区间二次函数双端点极值',[
  [-2,4,5,4,1],[1,-3,6,5,-1],[3,1,8,6,1],[-1,5,7,5,-1],[4,-4,5,6,1],[2,0,9,6,-1],[-3,6,6,4,1],[5,2,11,7,-1],
],(h,k,L,r,a)=>{
  const l=h-r,u=h+r-L;
  const objective=a>0?'最大':'最小';
  const target=k+a*r*r;
  const f=x=>a*(x-h)**2+k;
  const curve=plot(f,Math.min(l,h-r)-1,Math.max(u+L,h+r)+1);
  const axis=[[h,Math.min(f(h),f(h+r))],[h,Math.max(f(h),f(h+r))]];
  return question({
    stem:`二次函数 y=${eq(a,h,k)}。对实数 t，记函数在闭区间 [t,t+${L}] 上的${objective}值为 M。若 M=${target}，求所有 t 的值。`,
    answer:`t=${l} 或 t=${u}`,
    distractors:[`仅 t=${l}`,`仅 t=${u}`,`全体 ${l}≤t≤${u}`],
    eye:`${objective}值来自离对称轴更远的端点。最远距离固定，两种端点都要讨论。`,
    model:'把条件改写为：两个端点距对称轴都不超过 r，且至少一个端点恰距轴 r。',
    steps:[
      `由 ${shifted('x',h)}²=${r*r} 得两条允许边界 x=${h-r}、x=${h+r}。`,
      `区间必须留在允许边界之间，因此 **${l}≤t≤${u}**。`,
      `左端贴左界得 t=${l}，右端贴右界得 t=${u}；因 ${L}＜${2*r}，两解不同且均成立。`,
    ],
    trap:'不能令两端同时距轴 r；那会把区间错误地强制为长 2r。',
    review:['把最值数量条件替换为端点的距离约束。','闭区间边界允许取等号。'],
    diagram:art('动区间的二次函数图象',{axes:true,scaleEqual:false,points:[p([h,k],`V${pair(h,k)}`)],paths:[curve]},{
      points:[p([h,k],`V${pair(h,k)}`),p([h-r,target],`L${pair(h-r,target)}`),p([h+r,target],`R${pair(h+r,target)}`)],
      guides:[axis,[[h-r,target],[h+r,target]]],
    },'离轴最远的端点落在 L 或 R 之一。'),
  });
});

const mirrorTwice=topic('junior_math_c16_i5','双边反射与将军饮马',[
  [8,3,4,5],[10,4,5,8],[7,2,4,7],[9,4,5,6],[12,3,7,7],[8,2,6,6],[13,5,5,8],[11,3,4,9],
],(a,u,b,v)=>{
  const A=[a,u], B=[b,v], O=[0,0], A0=[a,-u], B0=[-b,v];
  const pNum=a*v-u*b, px=pNum/(u+v), qy=pNum/(a+b);
  const P=[px,0], Q=[0,qy];
  const d=(a+b)**2+(u+v)**2;
  return question({
    stem:`在直角坐标系中，A${pair(a,u)}、B${pair(b,v)}。P 在 x 轴非负半轴，Q 在 y 轴非负半轴。依次走 A→P→Q→B。求最短路线长度，并写出取到时 P 的横坐标。`,
    answer:`${radical(d)}；${frac(pNum,u+v)}`,
    eye:'过两个不同反射边，要分别翻转首段和末段，并检查直线穿轴顺序。',
    model:'A 关于 x 轴对称到 A′，B 关于 y 轴对称到 B′。折线长等于 A′P+PQ+QB′。',
    steps:[
      `A′${pair(a,-u)}、B′${pair(-b,v)}，由三角不等式总长 **≥A′B′=${radical(d)}**。`,
      `A′B′ 与 x、y 轴的交点分别为 P${pair(frac(pNum,u+v),0)}、Q${pair(0,frac(pNum,a+b))}。`,
      `因 ${a}×${v}＞${u}×${b}，两个交点均在正半轴，且沿 A′→B′ 先遇 P。等号成立。`,
    ],
    trap:'仅算反射点距离还不够；直线穿越射线的顺序可能不满足路线要求。',
    review:['折线每换一条反射边，就重写一个端点。','取等条件要检查直线、顺序和半轴。'],
    diagram:art('两轴上的两次转折',{axes:true,points:[p(O,'O'),p(A,`A${pair(a,u)}`),p(B,`B${pair(b,v)}`)],paths:[[A,[a*0.57,0],[0,v*0.75],B]]},{
      points:[p(O,'O'),p(A,'A'),p(B,'B'),p(A0,'A′'),p(B0,'B′'),p(P,`P${pair(frac(pNum,u+v),0)}`),p(Q,'Q')],
      paths:[[A,P,Q,B]],
      guides:[[A,A0],[B,B0],[A0,B0]],
    },'反射后按 A′—P—Q—B′ 拉直，交点必须在指定半轴。'),
  });
});

const weightedBend=topic('junior_math_c22_i5','胡不归加权线段化距离',[
  [4,3,5,7,4],[3,4,5,8,3],[12,5,13,10,4],[5,12,13,13,4],[8,15,17,15,5],[15,8,17,12,9],[24,7,25,11,8],[7,24,25,18,4],
],(m,n,hyp,a,b)=>{
  const A=[a,b], B=[0,0];
  const wp=a-b*n/m;
  const dot=(n*a+m*b)/(hyp*hyp);
  const F=[a-dot*n,b-dot*m];
  const min=frac(n*a+m*b,hyp);
  const P=[wp,0];
  return question({
    stem:`在直角坐标系中，B 为原点，A${pair(a,b)}。动点 P 在 x 轴上，横坐标范围为 0≤x≤${a} 部分上。设 L=AP+${frac(n,hyp)}BP，求 L 的最小值及对应的 P 坐标。`,
    answer:`${min}；${pair(frac(m*a-b*n,m),0)}`,
    eye:'把带系数的 BP 变成点到斜线的垂距，两个长度便能用直线距离统一比较。',
    model:`过 B 作辅助线 ℓ，取它相对水平正向向下倾斜，tanα=${frac(n,m)}，sinα=${frac(n,hyp)}。过 P 作 PQ⊥ℓ。`,
    steps:[
      `**PQ=BP·sinα=${frac(n,hyp)}BP**，故 L=AP+PQ≥AQ≥A 到 ℓ 的垂距。`,
      `ℓ 的法向是 (${n},${m})。从 A 向 ℓ 作垂线，交 x 轴于 x=${a}−${b}×${frac(n,m)}=${frac(m*a-b*n,m)}。`,
      `交点在允许运动范围内，故取等；斜线法向投影给出 **Lmin=(${n}×${a}+${m}×${b})/${hyp}=${min}**。`,
    ],
    trap:'辅助线要向下作，使 A 的垂线先交可动线段再到斜线。',
    review:['权重小于 1 时优先尝试正弦投影。','最优垂足是否可达，要用横坐标验范围。'],
    diagram:art('加权折线的最短路线',{axes:true,points:[p(B,'B'),p(A,`A${pair(a,b)}`)],paths:[[A,[a*0.68,0]],[[0,0],[a,0]]]},{
      points:[p(B,'B'),p(A,'A'),p(P,`P${pair(frac(m*a-b*n,m),0)}`),p(F,'Q')],
      paths:[[A,P]],
      guides:[[[0,0],[Math.max(a,F[0])*1.16,-Math.max(a,F[0])*1.16*n/m]],[P,F]],
    },'虚线 PQ 是加权项，A、P、Q 共线时取等。'),
  });
});

const apollonius=topic('junior_math_c21_i11','阿氏圆与双向径向极值',[
  [2,2,6,8],[3,1,0,2],[2,3,3,4],[3,2,9,12],[4,1,3,4],[2,4,5,12],[3,3,4,3],[4,2,8,15],
],(r,s,u,v)=>{
  const b=(r*r-1)*s,h=r*r*s,R=r*s;
  const A=[0,0], B=[b,0], C=[h+u,v], H=[h,0], d=Math.hypot(u,v);
  const nearest=[h+u*R/d,v*R/d], furthest=[h-u*R/d,-v*R/d];
  const answer=`${Math.abs(d-R)}，${d+R}`;
  return question({
    stem:`在坐标平面内，A(0,0)、B${pair(b,0)}、C${pair(h+u,v)}。动点 P 满足 PA=${r}PB。PC 的最小值、最大值依次是多少？`,
    answer,
    distractors:[`${d+R}，${Math.abs(d-R)}`,`${Math.min(d,R)}，${Math.max(d,R)}`,`${Math.abs(d-R)}，${d+2*R}`],
    eye:'距离比固定先求轨迹圆，再比较定点在圆内还是圆外。',
    model:'令 P(x,y)，平方距离比并配方得到阿氏圆。定点到圆上的最近、最远点与圆心共线。',
    steps:[
      `方程 x²+y²=${r*r}[${shifted('x',b)}²+y²]，整理得 **${shifted('x',h)}²+y²=${R*R}**。`,
      `圆心 H${pair(h,0)}，半径 ${R}；由 C 的坐标得 HC=√(${u}²+${v}²)=${d}。`,
      `近点和远点分别取 HC 同向、反向的圆周端点，故最小 **|${d}−${R}|=${Math.abs(d-R)}**，最大 **${d}+${R}=${d+R}**。`,
    ],
    trap:'圆内的最短距离为半径减中心距，不能直接写 HC−R。',
    review:['距离比先平方，保留两个距离项。','圆上距离取极值时先找心连线，再做和差。'],
    diagram:art('定点与距离比条件',{axes:true,points:[p(A,'A(0, 0)'),p(B,`B${pair(b,0)}`),p(C,`C${pair(h+u,v)}`)],paths:[[A,B]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(H,`H${pair(h,0)}`),p(nearest,'P近'),p(furthest,'P远')],
      guides:[[furthest,H,nearest,C]],
      circles:[[h,0,R,true]],
    },'虚线圆为轨迹，径向两端给出距离上下界。'),
  });
});

const seedTransform=topic('junior_math_c21_i12','瓜豆原理与线段裁剪',[
  [3,2,6,2,-7,9],[5,1,5,3,-9,17],[4,2,7,2,-2,12],[2,2,5,2,-13,7],[5,3,8,2,-10,3],[3,-2,4,3,1,10],[6,1,6,2,-7,5],
],(u,l,r,k,c,d)=>{
  const A=[0,0], L=[u,l], R=[u,r], C=[c,d];
  const left=-k*r,right=-k*l, y=k*u;
  const xl=Math.max(left,Math.min(c,right));
  const Q=[xl,y],P=[u,-xl/k];
  const dist=radical((c-xl)**2+(d-y)**2);
  const M=[u,(2*l+r)/3], N=[-k*M[1],y];
  return question({
    stem:`平面直角坐标系中，O 为原点。P 在线段 A${pair(u,l)}B${pair(u,r)} 上运动。将射线 OP 绕 O 逆时针旋转 90°，在新射线上取 Q，使 OQ=${k}OP。给定 C${pair(c,d)}，求 CQ 的最小值及对应的 Q 坐标。`,
    answer:`${dist}；${pair(xl,y)}`,
    eye:'整个线段随同一个旋转相似变换到另一条线段，先定两端再投影。',
    model:'若 P=(u,t)，逆时针 90° 后坐标为 (−t,u)，再乘比例 k。',
    steps:[
      `令 l≤t≤r，则 **Q=(−${k}t,${y})**，可达区间是 ${left}≤x_Q≤${right}。`,
      `C 到水平线的垂足横坐标为 ${c}。${c===xl?'垂足在线段内，直接可取。':`垂足在线段外，向允许区间取最近端点 x=${xl}。`}`,
      `代入勾股关系，CQmin=√[(${c}−(${xl}))²+(${d}−${y})²]=**${dist}**，在 Q${pair(xl,y)} 处取得。`,
    ],
    trap:'瓜豆线段只有原线段的像，不能擅自把轨迹延长。',
    review:['逐一变换两端点，比追踪所有动点更快。','连续轨迹求最值，线段投影必须验端点。'],
    diagram:art('旋转伸缩下的动点',{axes:true,points:[p(A,'O'),p(L,`A${pair(u,l)}`),p(R,`B${pair(u,r)}`),p(M,'P'),p(N,'Q'),p(C,`C${pair(c,d)}`)],paths:[[L,R],[M,A,N]]},{
      points:[p(A,'O'),p(P,'P'),p(Q,`Q${pair(xl,y)}`),p(C,'C')],
      paths:[[L,R],[P,A,Q]],
      guides:[[[left,y],[right,y]],[C,Q]],
    },'虚线为 Q 的有限轨迹和取最短距离的连线。'),
  });
});

const hiddenCircle=topic('junior_math_c20_i9','隐圆定弦定角与径向最近点',[
  [2,1],[3,1],[4,2],[5,1],[6,2],[7,1],[8,3],
],(a,s)=>{
  const A=[-a,0], B=[a,0], H=[0,a], R=a*Math.sqrt(2), C=[3*s,a+4*s];
  const P=[R*3/5,a+R*4/5], t=[a/2,a+Math.sqrt(7)*a/2];
  const inside=25*s*s<2*a*a;
  const value=inside?`${a}√2−${5*s}`:`${5*s}−${a}√2`;
  return question({
    stem:`A${pair(-a,0)}、B${pair(a,0)}、C${pair(C[0],C[1])} 为定点。P 位于 x 轴上方且 ∠APB=45°。求 CP 的最小值。`,
    answer:value,
    eye:'定弦 AB 对应定圆周角，P 的轨迹在一段圆弧上。先辨圆心在哪一侧。',
    model:'取上方的 45° 圆周角对应 90° 小圆心角。弦的中垂线过圆心。',
    steps:[
      `弦半长 ${a}，推出圆心 **H(0,${a})**，半径 **${a}√2**；允许的是 AB 上方的大弧。`,
      `HC=√(${C[0]}²+${4*s}²)=${5*s}。圆上到 C 的最近点在从 H 指向 C 的射线上。`,
      `该点纵坐标大于 ${a}，在允许大弧上，故 **CPmin=|${5*s}−${a}√2|=${value}**。`,
    ],
    trap:'圆心也可能因另一侧形成另一个整圆；须结合 P 在上方且所对小弧为 90° 选弧。',
    review:['定角决定圆心角，半弦和中垂线定位圆心。','径向最优点要检验是否在允许的弧段。'],
    diagram:art('弦 AB 所对的定角',{axes:true,points:[p(A,`A${pair(-a,0)}`),p(B,`B${pair(a,0)}`),p(C,`C${pair(C[0],C[1])}`),p(t,'P')],paths:[[A,t,B,A]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(H,'H'),p(P,'P近')],
      paths:[[A,P,B,A]],
      guides:[[A,H,B],[H,P,C]],
      circles:[[0,a,R,true]],
    },'虚线为定弦定角所确定的圆及圆心到 C 的方向。'),
  });
});

const rotatingMidpoint=topic('junior_math_c19_i1','旋转中点轨迹与双交点',[
  [1,3],[2,-6],[3,12],[4,-16],[5,15],[6,0],[7,21],
],(s,m)=>{
  const x=m,y=Math.sqrt(25*s*s-m*m);
  const O=[0,0], M1=[x,y], M2=[x,-y];
  const inv=(u,v)=>[(18*u+24*v)/25,(-24*u+18*v)/25];
  const A1=inv(x,y),A2=inv(x,-y);
  const rot=([u,v])=>[-4*v/3,4*u/3];
  const A0=[6*s,0],B0=[0,8*s],D=[3*s,4*s];
  const plus=frac(18*x+24*y,25), minus=frac(18*x-24*y,25);
  const answer=`${plus} 或 ${minus}`;
  const yText=radical(25*s*s-m*m);
  return question({
    stem:`OA=${6*s}、OB=${8*s}，射线 OA 逆时针转 90° 得射线 OB。将 △OAB 绕原点 O 任意旋转，记 AB 中点为 M。若旋转后 M 落在直线 x=${m} 上，求此时 A 的所有可能横坐标。`,
    answer,
    distractors:[`仅 ${plus}`,`仅 ${minus}`,`${x} 或 ${y}`],
    eye:'中点半径固定，竖线与轨迹圆有两个交点。找到中点后还要反求顶点。',
    model:'若 A=(u,v)，则 B=(−4v/3,4u/3)。用中点公式反解 u，不依赖具体转角。',
    steps:[
      `Rt△OAB 的斜边中线 **OM=AB/2=${5*s}**，故 M 的纵坐标为 ±${yText}。`,
      `由 2x_M=u−4v/3，2y_M=v+4u/3，消去 v 得 **u=(18x_M+24y_M)/25**。`,
      `分别代入 M${pair(x,yText)}、M${pair(x,`−${yText}`)}，得到 **${answer}**。两点都能由完整旋转到达。`,
    ],
    trap:'M 的上下两个位置都有效，不能据示意图只取 y_M＞0。',
    review:['直角三角形斜边中点与旋转中心的距离不变。','用线性坐标关系从像的位置反推原点。'],
    diagram:art('直角三角形整体旋转',{axes:true,points:[p(O,'O'),p(A0,'A'),p(B0,'B'),p(D,'M')],paths:[[O,A0,B0,O],[[m,-6*s],[m,7*s]]]},{
      points:[p(O,'O'),p(M1,'M₁'),p(M2,'M₂'),p(A1,'A₁'),p(A2,'A₂')],
      paths:[[O,A1,rot(A1),O],[O,A2,rot(A2),O],[[m,-6*s],[m,7*s]]],
      guides:[[O,M1],[O,M2]],
      circles:[[0,0,5*s,true]],
    },'两处 M 对应两组顶点位置，虚线圆的半径固定。'),
  });
});

const foldTwo=topic('junior_math_c17_i10','矩形翻折与像点分类',[
  [3,4,5,11],[4,3,5,7],[5,12,13,28],[8,6,10,14],[12,5,13,18],[7,24,25,51],[15,8,17,27],
],(w,d,e,h)=>{
  const A=[0,0], B=[w,0], C=[w,h], D=[0,h], E=[0,e];
  const candidates=[e-d,e+d].filter(y=>0<y&&y<=h);
  const pts=candidates.map(y=>[w,y]);
  const pairs=candidates.map(y=>pair(w,y)).join('、');
  const lengths=candidates.map(y=>h-y).join(' 或 ');
  const bisectors=pts.map(pt=>{const yRight=e-w*w/pt[1];return [E,[w,yRight]];});
  return question({
    stem:`矩形 ABCD 的顶点依次是 A(0,0)、B${pair(w,0)}、C${pair(w,h)}、D${pair(0,h)}，E${pair(0,e)} 在边 AD 上。沿经过 E 的直线翻折，使 A 落在边 BC 上的 P 处。求 P 的所有坐标及对应的 CP 长。`,
    answer:`${pairs}；CP=${lengths}`,
    eye:'翻折轴经过 E，故 P 一定在以 E 为圆心、EA 为半径的圆上。矩形边还有限制。',
    model:'用 EP=EA 定像点，折痕取 AP 的垂直平分线；再按 0≤y≤CD 对边的高筛解。',
    steps:[
      `令 P=(${w},y)，由 EP²=EA² 得 ${w}²+(y−${e})²=${e}²，故 y=${e}±${d}。`,
      `用 **0≤y≤${h}** 筛根，得到 **P 为 ${pairs}**。每个保留点的 AP 的垂直平分线均过 E。`,
      `CP=${h}−y，故可能长度为 **${lengths}**，与上述 P 的顺序对应。`,
    ],
    trap:'圆和 BC 所在直线相交，不等于两个交点都在线段上。要逐一代入边长范围。',
    review:['翻折点的等距对象是折痕上的点。','像点存在性与折线构造可以相互验证。'],
    diagram:art('折痕经过边上固定点',{axes:false,points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(E,'E')],paths:[[A,B,C,D,A]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(E,'E'),...pts.map((x,i)=>p(x,`P${i+1}`))],
      paths:[[A,B,C,D,A],...pts.map(x=>[E,x])],
      guides:bisectors,
      circles:[[0,e,e,true]],
    },'虚线圆确定像点，过 E 的虚线为相应折痕。'),
  });
});

const restrictedRoots=topic('junior_math_c26_i12','抛物线割线双交点的区间约束',[
  [3,1,7,4],[4,2,7,-2],[5,2,12,1],[6,3,10,5],[7,3,14,2],[8,4,16,-3],[9,4,15,0],
],(r,l,u,c)=>{
  const f=x=>x*x+c;
  const at=x=>(x*x+r*r)/(2*x);
  const useLeft=at(l)<=at(u);
  const e=useLeft?l:u;
  const bound=frac(e*e+r*r,2*e);
  const sample=(r+at(e))/2;
  const line=x=>2*sample*x+c-r*r;
  const a=sample-Math.sqrt(sample**2-r**2), b=sample+Math.sqrt(sample**2-r**2);
  return question({
    stem:`直线 y=2tx${sign(c-r*r)} 与抛物线 y=x²${sign(c)} 有两个不同交点，且两个交点的横坐标都在 [${l},${u}] 内。求实数 t 的取值范围。`,
    answer:`${r}＜t≤${bound}`,
    distractors:[`${r}≤t≤${bound}`,`${r}＜t＜${bound}`,`t＞${r}`],
    eye:'两个交点都要被限制在区间内。把交点条件看作横坐标到参数 t 的映射。',
    model:`联立得 x²−2tx+${r*r}=0，x＞0 时等价于 t=T(x)，其中 T(x)=(x+${r*r}/x)/2；它在 x=${r} 左右先减后增。`,
    steps:[
      `由 (x−${r})²/x≥0，得 x+${r*r}/x≥${2*r}，在 x=${r} 处取等。若 **t=${r}** 只有重根，必须排除。`,
      `对 0<x₁<x₂，有 T(x₂)−T(x₁)=(x₂−x₁)(1−${r*r}/(x₁x₂))/2，故在 [${l},${r}] 递减、[${r},${u}] 递增。`,
      `两侧各有交点要求 t 同时 ≤${frac(l*l+r*r,2*l)}、≤${frac(u*u+r*r,2*u)}。闭端点可取，故 **${r}＜t≤${bound}**。`,
    ],
    trap:'判别式大于零只保证相交两次，仍须限制左右两个根。',
    review:['根限制先分对称位置两侧。','求参数取值取两支值域的交集。'],
    diagram:art('抛物线与直线的区域交点',{axes:true,scaleEqual:false,points:[p([l,0],String(l)),p([u,0],String(u)),p([0,c],`V${pair(0,c)}`)],paths:[plot(f,-l*0.25,u*1.07),plot(line,0,u*1.07,2)]},{
      points:[p([l,0],String(l)),p([u,0],String(u)),p([a,f(a)],'交点一'),p([b,f(b)],'交点二')],
      guides:[[[l,0],[l,f(l)]],[[u,0],[u,f(u)]],[[a,0],[a,f(a)]],[[b,0],[b,f(b)]]],
    },'直线为示意，两个交点的投影都要落进闭区间。'),
  });
});
export const xfMath = [inverseArea, rollingWindow, mirrorTwice, weightedBend, apollonius, seedTransform, hiddenCircle, rotatingMidpoint, foldTwo, restrictedRoots];
