import {art, frac, radical, pair, eq, sign, shifted, tagged as p, plot, topic, question, midpoint} from './math-core.mjs';

const verticalArea=topic('junior_math_pep_c22_s3','铅垂面积与目标值双解',[
  [-2,4,1,1,3],[1,4,-1,-1,4],[3,6,2,1,-2],[-3,6,-2,2,5],[2,4,2,-1,6],[4,8,-1,2,-1],[-1,6,1,1,2],[1,8,1,-2,4],
],(h,r,a,m,n)=>{
  const g=x=>m*x+n;
  const f=x=>g(x)+a*((x-h)**2-r*r);
  const l=h-r,u=h+r,xv=h-m/(2*a);
  const a0=[l,g(l)],b0=[u,g(u)]; 
  const xc=h+1, C=[xc,f(xc)], P=[h,f(h)], H=[h,g(h)], V=[xv,f(xv)];
  const x1=h-r/2,x2=h+r/2, p1=[x1,f(x1)],p2=[x2,f(x2)];
  const S=Math.abs(a)*r**3;
  const gText=`${m===1?'':m===-1?'−':m}x${sign(n)}`;
  const fText=`${gText}${a<0?'−':'+'}${Math.abs(a)===1?'':Math.abs(a)}[${shifted('x',h)}²−${r*r}]`;
  const ds=[l-1.3,u+1.3];
  return question({
    stem:`一条抛物线经过 A${pair(...a0)}、B${pair(...b0)}、C${pair(...C)}。P 在抛物线 A、B 之间的弧上运动。\n（1）求抛物线解析式。\n（2）求 △ABP 面积最大值及对应点 P。\n（3）求面积恰为最大值的 3/4 时 P 的所有坐标。`,
    answer:`（1）y=${fText}。（2）${S}，P${pair(...P)}。（3）P${pair(...p1)} 或 ${pair(...p2)}。`,
    eye:'弦 AB 对应一次函数。把抛物线减去弦方程，两个端点直接成为零点。',
    model:'用 P 到弦线的铅垂差 Δy 代替斜高，面积等于 ½·横坐标跨度·|Δy|。',
    steps:[
      `弦 y=${gText}，设 f−g=a₀(x−(${l}))(x−(${u}))。代入 C 解得 a₀=${a}，整理为 **y=${fText}**。`,
      `面积 S=r|a₀|[r²−${shifted('x',h)}²]，轴为 x=${h}，故 **Smax=${S}，P=${pair(...P)}**。`,
      `令 S=3Smax/4，得 ${shifted('x',h)}²=${r*r/4}。两根 ${x1}、${x2} 均在弧内，代回得 **${pair(...p1)}、${pair(...p2)}**。`,
    ],
    trap:'当弦倾斜时，不可把弦实际长度直接乘铅垂差；要用横向跨度。',
    review:['先设 f−弦的交点式，代一个弧上点就能定系数。','面积函数绕弦中点横坐标对称，找等面积需保留两根。'],
    diagram:art('抛物线三点与弦 AB',{axes:true,scaleEqual:false,points:[p(a0,`A${pair(...a0)}`),p(b0,`B${pair(...b0)}`),p(C,`C${pair(...C)}`)],paths:[plot(f,...ds),[a0,b0]]},{
      points:[p(a0,'A'),p(b0,'B'),p(H,'H'),p(P,`P最大${pair(...P)}`),p(p1,'P₁'),p(p2,'P₂'),p(V,`顶点${pair(frac(2*a*h-m,2*a),frac(4*a*(m*h+n-a*r*r)-m*m,4*a))}`)],
      guides:[[P,H],[p1,[x1,g(x1)]],[p2,[x2,g(x2)]]],
    },'红虚线为同横坐标的铅垂差，极值点不必是抛物线顶点。'),
  });
});

const rightTriangle=topic('junior_math_pep_c22_s2','抛物线上直角三角形存在性',[
  [3,4,5],[4,3,5],[5,12,13],[8,15,17],[12,5,13],[7,24,25],[20,21,29],[9,12,15],
],(s,t,r)=>{
  const f=x=>(x*x-r*r)/s;
  const A=[-r,0],B=[r,0], O=[0,0],V=[0,f(0)], P=[-t,-s],Q=[t,-s];
  return question({
    stem:`抛物线与 x 轴交于 A${pair(...A)}、B${pair(...B)}，顶点 V 的纵坐标为 ${frac(-r*r,s)}。P 在抛物线 A、B 之间的弧上。\n（1）求解析式。\n（2）是否存在 P，使 △ABP 是直角三角形？若存在，求全体 P。\n（3）此时 △ABP 面积是 P 在该弧上所成最大面积的几分之几？`,
    answer:`（1）y=(x²−${r*r})/${s}。（2）P${pair(...P)} 或 ${pair(...Q)}。（3）${frac(s*s,r*r)}。`,
    eye:'先筛直角所在顶点。直角在动点处等价于 P 在直径 AB 的圆上。',
    model:'A、B 到同一 x 轴，直角在端点要求 P 的横坐标等于端点，只有退化解。其余用 x²+y²=r²。',
    steps:[
      `设 y=a(x²−${r*r})，由顶点 y=${frac(-r*r,s)} 得 **a=1/${s}**。`,
      `令 q=${r*r}−x²＞0，则 y=−q/${s}。代入圆方程得 q²/${s*s}=q，故 q=${s*s}，**x=±${t}，y=−${s}**。`,
      `固定横底 AB，面积与高成正比。实际高 ${s}，最大高 ${frac(r*r,s)}，比值为 **${frac(s*s,r*r)}**。`,
    ],
    trap:'方程还有 q=0，它对应 P=A 或 B，不构成三角形。',
    review:['直径圆先把动点处的直角变成等式。','相同底边比面积时，只比较垂直高。'],
    diagram:art('抛物线上的动三角形',{axes:true,scaleEqual:false,points:[p(A,`A${pair(...A)}`),p(B,`B${pair(...B)}`),p(V,`V${pair(0,frac(-r*r,s))}`)],paths:[plot(f,-r-1,r+1),[A,B]]},{
      scaleEqual:true,
      points:[p(A,'A'),p(B,'B'),p(V,'V'),p(O,'O'),p(P,`P₁${pair(...P)}`),p(Q,`P₂${pair(...Q)}`)],
      paths:[plot(f,-r-1,r+1),[A,P,B,A],[A,Q,B]],
      guides:[[P,[P[0],0]],[Q,[Q[0],0]]],
      circles:[[0,0,r,true]],
    },'红虚线圆的直径为 AB；只保留抛物线弧内交点。'),
  });
});

const paraExists=topic('junior_math_pep_c18_s1','抛物线上平行四边形的三种对角线',[
  [1,3,2,3],[2,5,1,2],[1,4,-2,2],[3,5,4,1],[2,6,-1,4],[1,6,2,1],[4,7,3,2],[3,8,1,3],
],(a,b,h,c)=>{
  const f=x=>(x-h)**2+c;
  const A=[a,0],B=[b,0],V=[h,c];
  const xs=[a+b,a-b,b-a], ps=xs.map(x=>[x,f(x)]);
  const qs=ps.map(([_,y],i)=>[0,i===0?-y:y]);
  const Ss=ps.map(([,y])=>(b-a)*y);
  const maxS=Math.max(...Ss);
  const fmt=i=>`P${pair(...ps[i])}，Q${pair(...qs[i])}`;
  return question({
    stem:`已知 A${pair(...A)}、B${pair(...B)}。点 P 在抛物线 y=${eq(1,h,c)} 上，Q 在 y 轴上。\n（1）如果 A、B、P、Q 按某个顺序可成为平行四边形的四个顶点，求全部 (P,Q)。\n（2）比较这些四边形的面积，给出最大值。`,
    answer:`（1）${[0,1,2].map(fmt).join('；')}。（2）${maxS}。`,
    eye:'平行四边形的四个顶点顺序未指定。先列一共有几种对角线配对。',
    model:'用对角线中点相同转写为坐标和相同。面积统一用水平跨度乘 |yP|，AB 当对角线时改用两三角形面积和。',
    steps:[
      `三种配对为 AB/PQ、AP/BQ、AQ/BP。根据 Q 的横坐标为 0，分别得到 **xP=${xs.join('、')}**。`,
      `代入抛物线并比较纵坐标和，得到 **${[0,1,2].map(fmt).join('；')}**。因 yP＞0，各组均不退化。`,
      `AB 若为边，用底×高；若为对角线，取 △ABP 与 △ABQ 面积和。三组面积为 ${Ss.join('、')}，最大 **${maxS}**。`,
    ],
    trap:'不能预设 AB 是边。AB 为对角线时 Q 的纵坐标与 P 相反。',
    review:['四点成平行四边形，任取一个点先找三个可能对顶点。','已知底平行坐标轴，优先直接比较纵高。'],
    diagram:art('两定点与抛物线上的动点',{axes:true,scaleEqual:false,points:[p(A,`A${pair(...A)}`),p(B,`B${pair(...B)}`),p(V,`V${pair(...V)}`)],paths:[plot(f,Math.min(...xs)-1,Math.max(...xs)+1),[A,B]]},{
      points:[p(A,'A'),p(B,'B'),...ps.map((pt,i)=>p(pt,`P${i+1}`)),...qs.map((pt,i)=>p(pt,`Q${i+1}`))],
      guides:[[ps[0],qs[0]],[A,ps[1]],[B,qs[1]],[A,qs[2]],[B,ps[2]]],
    },'红虚线分别表示三种对角线配对，不能混用中点。'),
  });
});

const fixedAngle=topic('junior_math_c26_i5','平移后的角度定值与面积反求',[
  [2,1,3,4],[3,2,5,6],[4,1,5,8],[2,3,5,7],[5,1,4,9],[4,2,6,7],[3,1,7,9],[5,2,4,11],
],(r,a,s,m)=>{
  const yv=-a*r*r,S=a*r*r*m/2;
  const A=[s-r,0],B=[s+r,0],V=[s,yv], O=[0,0];
  const t1=m-r-s,t2=-m-r-s;
  const fShift=(x,ctr)=>a*(x-ctr)**2+yv;
  const V1=[s+t1,yv],V2=[s+t2,yv], R1=[m,0],R2=[-m,0];
  const tan=a*r;
  return question({
    stem:`顶点为 V₀${pair(...V)} 的抛物线与 x 轴交于 A₀${pair(...A)}、B₀${pair(...B)}。将它沿 x 轴平移 t 个单位（向右为正），新顶点为 V，左、右交点为 A、B。\n（1）写出平移后的抛物线解析式。\n（2）证明 ∠VAB 的大小不随 t 改变，并求其正切值。\n（3）若 △OVB 的面积为 ${S}，求 t 的所有值。`,
    answer:`（1）y=${a===1?'':a}(x−(${s}+t))²−${-yv}。（2）恒定，tan∠VAB=${tan}。（3）t=${t1} 或 t=${t2}。`,
    eye:'水平平移只改横坐标；点 V 到轴的距离及根到对称轴的距离都保持。',
    model:'由顶点给出顶点式，用交点定 a。对面积题把 OB 看作到原点的绝对距离。',
    steps:[
      `原式 y=a₀${shifted('x',s)}²−${-yv}，代 A₀ 得 a₀=${a}；平移后 **顶点 V=(${s}+t,${yv})，B=(${s+r}+t,0)**。`,
      `设 H 为 V 在 x 轴上的垂足，则 AH=${r}，VH=${-yv}，tan∠VAB=VH/AH=**${tan}**。两条直角边均固定，角度固定。`,
      `S△OVB=½·|${s+r}+t|·${-yv}=${S}，故 |${s+r}+t|=${m}，得 **t=${t1} 或 ${t2}**。`,
    ],
    trap:'右交点 B 的横坐标可能为负，求面积时线段 OB 必须取绝对值。',
    review:['水平方向平移只改变量 x 的参照位置。','以坐标原点为顶点求面积时注意底边两侧都可能取到。'],
    diagram:art('抛物线原顶点与两个根',{axes:true,scaleEqual:false,points:[p(A,`A₀${pair(...A)}`),p(B,`B₀${pair(...B)}`),p(V,`V₀${pair(...V)}`),p(O,'O')],paths:[plot(x=>fShift(x,s),s-r-1,s+r+1),[V,A]]},{
      points:[p(O,'O'),p(V1,`V₁${pair(...V1)}`),p(V2,`V₂${pair(...V2)}`),p(R1,`B₁${pair(...R1)}`),p(R2,`B₂${pair(...R2)}`)],
      paths:[plot(x=>fShift(x,s+t1),s+t1-r-1,s+t1+r+1),plot(x=>fShift(x,s+t2),s+t2-r-1,s+t2+r+1)],
      guides:[[V1,[V1[0],0]],[V2,[V2[0],0]],[V1,R1],[V2,R2]],
    },'两条新曲线到 x 轴的顶点距离相等，B 分列原点两侧。'),
  });
});

const linkedCongruence=topic('junior_math_c15_i12','手拉手全等与中点面积',[
  [7,3,4],[9,4,6],[8,2,5],[10,7,4],[11,5,8],[12,4,7],[13,6,9],[9,2,7],
],(a,u,v)=>{
  const O=[0,0],A=[a,0],B=[0,a],C=[u,v],D=[-v,u],F=[u,0];
  const M=midpoint(A,C), N=midpoint(B,D);
  const d=radical((a-u)**2+v*v);
  const S=frac((a+u)**2+v*v,8);
  return question({
    stem:`以 O 为顶点作两组直角边。OA=OB=${a}，射线 OB 由 OA 逆时针旋转 90° 得到；OC=OD，射线 OD 由 OC 同方向旋转 90° 得到。C 在 ∠AOB 内，F 为 C 到 OA 的垂足，OF=${u}、CF=${v}。M、N 分别为 AC、BD 中点。\n（1）证明 AC=BD，且其所在直线互相垂直。\n（2）求 AC 与 △OMN 的面积。`,
    answer:`（1）△AOC 绕 O 逆时针 90° 与 △BOD 重合。（2）AC=${d}，S△OMN=${S}。`,
    eye:'两组等长边都围绕同一顶点同方向转 90°，整个三角形与其中点同时转动。',
    model:'先由夹角或旋转得全等。沿 OA、OB 建直角坐标系，再用勾股和中点关系。',
    steps:[
      `该旋转把 A 映到 B、C 映到 D，故 **AC=BD，AC⊥BD**。M 的像为 N，∠MON=90° 且 OM=ON。`,
      `由 A=(${a},0)、C=(${u},${v})，**AC=√[(${a}−${u})²+${v}²]=${d}**，且 M=${pair(frac(a+u,2),frac(v,2))}。`,
      `S△OMN=OM²/2=[(${a}+${u})²+${v}²]/8=**${S}**。`,
    ],
    trap:'原图中两条动连线不必在线段内部相交。结论说的是所在直线垂直。',
    review:['两对端点同角等距时先找整体旋转。','旋转同时携带中点，面积常可化为半个边长平方。'],
    diagram:art('共顶点的两组直角边',{points:[p(O,'O'),p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(F,'F')],paths:[[A,O,B],[C,O,D],[C,F],[A,C],[B,D]]},{
      points:[p(O,'O'),p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(F,'F'),p(M,'M'),p(N,'N')],
      guides:[[M,O,N],[M,N]],
    },'虚线 OM 与 ON 是同一旋转的对应半径。'),
  });
});

const linkedSimilarity=topic('junior_math_c21_i9','交叉手拉手相似与四点共圆',[
  [2,6,3,4],[2,12,4,6],[3,10,5,6],[4,15,6,10],[4,21,7,12],[5,18,9,10],[6,14,7,12],
],(a,b,c,d)=>{
  const O=[0,0],A=[a,0],B=[b,0],C=[3*c/5,4*c/5],D=[3*d/5,4*d/5];
  const ac5=radical((5*a-3*c)**2+16*c*c);
  const bd5=radical((5*b-3*d)**2+16*d*d);
  const ac=ac5.includes('√')?`${ac5}/5`:frac(Number(ac5),5);
  const bd=bd5.includes('√')?`${bd5}/5`:frac(Number(bd5),5);
  const xH=(a+b)/2,yH=(5*(c*c+a*b)-3*c*(a+b))/(8*c),R=Math.hypot(xH-a,yH);
  const ratio=frac(d,a);
  return question({
    stem:`从 O 引出两条射线。A、B 依次在第一条射线上，OA=${a}、OB=${b}；C、D 依次在第二条射线上，OC=${c}、OD=${d}。夹角为锐角，余弦为 3/5。\n（1）证明 △AOC∽△DOB。\n（2）证明 A、B、C、D 共圆。\n（3）求 AC 和 BD 的长度。`,
    answer:`（1）两边成比例且夹角相等。（2）∠BAC+∠CDB=180°。（3）AC=${ac}，BD=${bd}。`,
    eye:'从共同顶点 O 看交叉两对半径，乘积相等意味着交叉比相等。',
    model:'用 OA/OD=OC/OB 和同一夹角判相似；将相似角转成四边形的一对对角。',
    steps:[
      `OA·OB=${a}×${b}=${a*b}，OC·OD=${c}×${d}=${c*d}，故两边成比例；∠AOC=∠DOB，**△AOC∽△DOB**。`,
      `∠OAC=∠ODB。由于 O、A、B 及 O、C、D 各自依次共线，∠BAC=180°−∠OAC，∠CDB=∠ODB，故 **A、B、C、D 共圆**。`,
      `过 C 向第一条射线作高，水平投影 ${frac(3*c,5)}、高 ${frac(4*c,5)}。勾股得 **AC=${ac}**，由相似比 BD/AC=${ratio} 得 **BD=${bd}**。`,
    ],
    trap:'两相似三角形是 A↔D、C↔B 的交叉对应，不能按两条射线上先后位置对齐。',
    review:['同角配比可用交叉乘积快速确认。','同点发出两条割线时，从相似角可推共圆。'],
    diagram:art('同一锐角的两对点',{points:[p(O,'O'),p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D')],paths:[[B,O,D],[A,C],[B,D]]},{
      points:[p(O,'O'),p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p([xH,yH],'圆心')],
      guides:[[C,[C[0],0]],[[xH,yH],A]],
      circles:[[xH,yH,R,true]],
    },'红虚线圆经过四点；C 的垂足把长度化为直角边。'),
  });
});

const halfAngle=topic('junior_math_c15_i16','正方形半角旋转与面积',[
  [6,2],[8,4],[9,3],[10,6],[12,4],[15,5],[14,7],
],(n,e)=>{
  const fn=n*(n-e),fd=n+e,f=fn/fd;
  const A=[0,0],B=[n,0],C=[n,n],D=[0,n],E=[n,e],F=[f,n],U=[n,-f];
  const len=frac(e*fd+fn,fd);
  const area=frac((n-e)*(n*fd-fn),2*fd);
  return question({
    stem:`正方形 ABCD 边长 ${n}。E 在 BC 上，BE=${e}；F 在 CD 上，且 ∠EAF=45°。\n（1）证明 EF=BE+DF。\n（2）求 DF、EF 以及 △ECF 的面积。`,
    answer:`（1）将 F 绕 A 顺时针旋转 90°，用全等证明。（2）DF=${frac(fn,fd)}，EF=${len}，S△ECF=${area}。`,
    eye:'把 90° 分成两段 45°。转走一个边上的点，就能把两条边长放进同一条直线。',
    model:'将 F 绕 A 顺时针转 90° 到 F′。F′ 位于 CB 的延长线上，BF′=DF。',
    steps:[
      `AF′=AF，∠EAF′=90°−∠EAF=45°。由 SAS 得 △EAF′≅△EAF，故 **EF=EF′=BE+DF**。`,
      `设 DF=x。由 Rt△ECF 得 (${n}−x)²+(${n}−${e})²=(${e}+x)²；二次项消去，**x=${frac(fn,fd)}**。`,
      `于是 **EF=${len}**，S△ECF=½·(${n}−${e})·(${n}−${frac(fn,fd)})=**${area}**。`,
    ],
    trap:'顺时针旋转后的 F′ 在 B 的外侧延长线上，EF′ 是两段之和。',
    review:['正方形内出现半直角，试把一条边翻到相邻直线。','得到等长关系后用勾股平方，常有 x² 抵消。'],
    diagram:art('正方形内部的半角',{points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(E,'E'),p(F,'F')],paths:[[A,B,C,D,A],[E,A,F],[E,F]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(E,'E'),p(F,'F'),p(U,'F′')],
      paths:[[A,B,C,D,A],[E,A,F],[E,F]],
      guides:[[A,U],[B,U]],
    },'虚线把 F 的旋转像放到 CB 延长线，EF′ 与 EF 等长。'),
  });
});

const supplementary=topic('junior_math_c15_i15','等邻边对角互补与定弦交点',[
  [2,1,2],[3,1,-2],[2,2,5],[4,1,3],[3,2,-5],[5,1,7],[4,2,-6],
],(m,u,t)=>{
  const a=2*m*u,v=2*u, h=u*(1-m*m), R=u*(1+m*m);
  const sy=R*R-t*t, y=h-Math.sqrt(sy);
  const rr=radical(sy), yy=`${h}−${rr}`;
  const area=`${a}(${Math.abs(h)}+${rr})`;
  const A=[0,v], B=[-a,0], D=[a,0], C=[t,y], H=[0,h];
  return question({
    stem:`凸四边形 ABCD 中，A${pair(...A)}、B${pair(...B)}、D${pair(...D)}，C 位于 x 轴下方且横坐标为 ${t}。已知 ∠BAD+∠BCD=180°。\n（1）证明 AC 平分 ∠BCD。\n（2）求 C 的纵坐标和 △BCD 的面积。`,
    answer:`（1）四点共圆且 AB=AD，对应圆周角相等。（2）y_C=${yy}，S△BCD=${area}。`,
    eye:'一对对角互补定下外接圆；相邻两边相等，转化为对应圆弧等长。',
    model:'先用圆内接四边形判定与同圆等弦。再在 BD 的垂直平分线上定圆心。',
    steps:[
      `∠BAD+∠BCD=180°，故 A、B、C、D 共圆。AB=AD，从 C 所见两弧 AB、AD 等大，**∠BCA=∠ACD**。`,
      `设圆心 H=(0,h₀)，令 HA²=HB²：(${v}−h₀)²=${a}²+h₀²，解得 **h₀=${h}，R=${R}**。`,
      `(${t})²+(y−(${h}))²=${R*R}；因 |${t}|＜${a}，上交点在 x 轴上方，只取 **y=${yy}**。面积=½·${2*a}·(−y)=**${area}**。`,
    ],
    trap:'不能单凭弧等长写角相等，须确认 C 在相应弧外；C 在 BD 下方使 AC 落在所求角内。',
    review:['对角互补用于定圆，等弦用于判圆周角。','圆与竖线联立后，按点实际所在半平面取根。'],
    diagram:art('等邻边的凸四边形',{axes:true,points:[p(A,`A${pair(...A)}`),p(B,`B${pair(...B)}`),p(D,`D${pair(...D)}`),p(C,`C(${t}, y)`)],paths:[[A,B,C,D,A]],grid:false},{
      points:[p(A,'A'),p(B,'B'),p(D,'D'),p(C,'C'),p(H,`H${pair(...H)}`)],
      paths:[[A,B,C,D,A],[A,C]],
      guides:[[H,C],[B,D],[[t,0],C]],
      circles:[[0,h,R,true]],
    },'红虚线为外接圆、圆心到 C 的半径及 C 的纵向高度。'),
  });
});

const mobileTrack=topic('junior_math_c16_i7','邻边同步动点的最短距离与往返时刻',[
  [12,15,2,2],[10,12,1,2],[16,20,3,1],[9,15,2,1],[13,18,2,2],[11,16,1,2],[8,12,3,1],
],(w,h,k,j)=>{
  const u=1+k*k;
  const t0=k*h/u, T=Math.min(w,h/k);
  const D0=radical(u);
  const t1=frac(k*h-j,u),t2=frac(k*h+j,u);
  const Sfrac=frac(h*h+j*j,u);
  const ansD=D0.includes('√')?`${h}/${D0}`:frac(h,Number(D0));
  const A=[0,0],B=[w,0],C=[w,h],D=[0,h], P=[w-t0,0],Q=[w,h-k*t0];
  const P0=[w-T*0.29,0],Q0=[w,h-k*T*0.29];
  return question({
    stem:`矩形 ABCD 中，AB=${w}、BC=${h}。P 从 B 出发沿 BA 以每秒 1 单位运动，Q 同时从 C 沿 CB 以每秒 ${k} 单位运动。有一点到达终点，两点即停。\n（1）设运动时间为 t，写出 PQ² 与 t 的关系和 t 范围。\n（2）求 PQ 最短时刻与长度。\n（3）求 PQ²=${Sfrac} 时的全部时刻。`,
    answer:`（1）PQ²=t²+(${h}−${k}t)²，0≤t≤${frac(Math.min(w*k,h),k)}。（2）t=${frac(k*h,u)}，PQmin=${ansD}。（3）t=${t1} 或 ${t2}。`,
    eye:'PB 变长而 QB 变短，PQ² 是同一时钟下两条直角边的平方和。',
    model:'利用 ∠PBQ=90° 写勾股等式，配方找顶点，最后把求出的时刻代回停表范围。',
    steps:[
      `PB=t，BQ=${h}−${k}t，故 PQ²=t²+(${h}−${k}t)²，**0≤t≤${frac(Math.min(w*k,h),k)}**。`,
      `配方 PQ²=${u}(t−${frac(k*h,u)})²+${frac(h*h,u)}。顶点时刻在运动区间内，故 **t=${frac(k*h,u)}，PQmin=${ansD}**。`,
      `代入目标值后 (t−${frac(k*h,u)})²=${frac(j*j,u*u)}，两解 **${t1}、${t2}** 均在区间内。`,
    ],
    trap:'同一时刻到达终点的限制取两个用时的较小值。求的是 PQ，开平方不可省略。',
    review:['同一运动量连接垂直方向时，先求距离平方。','已知同一长度出现在不同时间，配方可直接找到时间对称点。'],
    diagram:art('矩形两条邻边的同步运动',{points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(P0,'P'),p(Q0,'Q')],paths:[[A,B,C,D,A],[P0,Q0]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(D,'D'),p(P,'P最短'),p(Q,'Q最短')],
      paths:[[A,B,C,D,A],[P,Q]],
      guides:[[P,B,Q]],
    },'红虚线构成直角两边，平方和为 PQ²。'),
  });
});

const cevianMin=topic('junior_math_c16_i7','动点两段平方和与中线投影',[
  [8,2,4],[10,4,5],[7,3,6],[14,1,5],[12,6,4],[6,1,8],[15,5,5],
],(w,c,h)=>{
  const a=w-c, d=a*a+h*h, b=w*a, t0=b/(2*d);
  const threeT2Numer=3*b-d, threeT2Denom=3*d;
  const t2=threeT2Numer/threeT2Denom;
  const A=[0,0],B=[w,0],C=[c,h],M=[w/2,0], H=[w-a*t0,h*t0];
  const P1=[w-a/3,h/3],P2=[w-a*t2,h*t2];
  const Fnum=2*d-6*b+9*w*w, goal=frac(Fnum,9);
  const min=frac(2*d*w*w-b*b,2*d);
  const all=t2>0&&t2<1&&Math.abs(t2-1/3)>1e-8?true:false;
  return question({
    stem:`△ABC 中，A(0,0)、B${pair(...B)}、C${pair(...C)}，点 P 在线段 BC 内部，记 λ=BP/BC，M 为 AB 的中点。\n（1）证明 PA²+PB²=2PM²+AB²/2。\n（2）求 PA²+PB² 的最小值及此时 λ。\n（3）若 PA²+PB²=${goal}，求全部 λ。`,
    answer:`（1）用中点与投影得式。（2）最小值 ${min}，λ=${frac(b,2*d)}。（3）λ=1/3${all?` 或 ${frac(threeT2Numer,threeT2Denom)}`:''}。`,
    eye:'两段平方和可以改写为到中点的一个平方，动点最值是端点—投影问题。',
    model:'令 P=(x,y)。水平方向以 AB 中点为中心配方，再用 BC 上的同一分点比表示横、纵移动。',
    steps:[
      `PA²+PB²=x²+y²+(x−${w})²+y²=**2[(x−${frac(w,2)})²+y²]+${frac(w*w,2)}**，得中线公式。`,
      `P=(${w}−${a}λ,${h}λ)，代入后得到 ${2*d}λ²−${2*b}λ+${w*w}。配方的顶点为 **λ=${frac(b,2*d)}**，在 (0,1) 内，最小值 **${min}**。`,
      `代入 λ=1/3 可得目标值 ${goal}；另一根关于轴对称，为 ${frac(threeT2Numer,threeT2Denom)}。${all?'它也在 (0,1) 内。':'它不在开区间内，或与第一根重合，只保留 λ=1/3。'}`,
    ],
    trap:'题设 P 在线段内部，根需要严格满足 0＜λ＜1。',
    review:['两端距离平方和常用中线公式压成一个距离。','二次式已知一根时，另一根可直接由两根和求出。'],
    diagram:art('边 BC 上的动点与中点',{axes:true,points:[p(A,'A'),p(B,`B${pair(...B)}`),p(C,`C${pair(...C)}`),p(M,'M'),p(P1,'P')],paths:[[A,B,C,A],[A,P1]]},{
      points:[p(A,'A'),p(B,'B'),p(C,'C'),p(M,'M'),p(H,'垂足 H'),p(P1,'P₁'),...(all?[p(P2,'P₂')]:[])],
      paths:[[A,B,C,A]],
      guides:[[M,H],...(all?[[P1,H,P2]]:[])],
    },'MH 垂直 BC；同一距离对应的两个分点位于 H 两侧。'),
  });
});

export const bigMath=[verticalArea,rightTriangle,paraExists,fixedAngle,linkedCongruence,linkedSimilarity,halfAngle,supplementary,mobileTrack,cevianMin];

