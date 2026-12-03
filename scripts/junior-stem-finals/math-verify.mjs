import assert from 'node:assert/strict';
import {xfMath} from './math-xf.mjs';
import {bigMath} from './math-big.mjs';
import {generateMath} from './math.mjs';

const close=(actual,expected,tolerance=1e-7)=>{
  assert.ok(Math.abs(actual-expected)<tolerance,`${actual} does not match ${expected}`);
};
const sample=(f,lo,hi,n=2400)=>Array.from({length:n+1},(_,i)=>f(lo+(hi-lo)*i/n));
const coords=text=>[...text.matchAll(/\(([^(),]+), *([^(),]+)\)/g)].map(([,x,y])=>[read(x),read(y)]);
const scalars=text=>text.split(/；|，| 或 /).map(read);
function read(text) {
  const s=text.trim().replaceAll('−','-').replaceAll(' ','');
  const atom='(?:\\d+(?:\\.\\d+)?(?:√\\d+)?|√\\d+)';
  const simple=new RegExp(`^-?${atom}$`);
  const add=s.slice(1).search(/[+-]/);
  if (add>=0) return read(s.slice(0,add+1))+Number(s[add+1]==='+'?1:-1)*read(s.slice(add+2));
  if (s.includes('/')) {
    const [a,b,...rest]=s.split('/');
    assert.equal(rest.length,0);
    return read(a)/read(b);
  }
  assert.match(s,simple);
  if (!s.includes('√')) return Number(s);
  const [a,b]=s.split('√');
  return (a==='-'?-1:a?Number(a):1)*Math.sqrt(Number(b));
}
const checkNumbers=(actual,expected)=>{ assert.equal(actual.length,expected.length); actual.forEach((x,i)=>close(x,expected[i])); };
const determinant=([x,y],[u,v])=>x*v-u*y;
const minus=([x,y],[u,v])=>[x-u,y-v];
const distance=(a,b)=>Math.hypot(...minus(a,b));

const xfChecks=[
  (q,[s,m,n])=>{
    const k=read(q.answer), a=s*n,b=s*m;
    const area=read(q.stem.match(/S△OAB=([^。]+)。/)[1]);
    close(Math.abs(determinant([a,k/a],[b,k/b]))/2,area);
  },
  (q,[h,k,L,r,a])=>{
    const answers=[...q.answer.matchAll(/t=(-?\d+)/g)].map(x=>Number(x[1]));
    assert.equal(answers.length,2);
    const f=x=>a*(x-h)**2+k;
    for(const t of answers){
      const vals=sample(f,t,t+L);
      close((a>0?Math.max:Math.min)(...vals),f(h+r));
    }
    const vals=sample(f,(answers[0]+answers[1])/2,(answers[0]+answers[1])/2+L);
    assert.ok(Math.abs((a>0?Math.max:Math.min)(...vals)-f(h+r))>0.01);
  },
  (q,[a,u,b,v])=>{
    const [length,px]=scalars(q.answer);
    const y=(a*v-b*u)/(a+b);
    const A=[a,u],B=[b,v],P=[px,0],Q=[0,y];
    close(distance(A,P)+distance(P,Q)+distance(Q,B),length);
    const bounds=[px,y,a,b,u,v].map(Number);
    assert.ok(bounds.every(x=>x>0));
    const deviations=[-0.37,-0.1,0,0.1,0.37];
    for (const d of deviations) for(const e of deviations) {
      const R=[px*(1+d),0],S=[0,y*(1+e)];
      assert.ok(distance(A,R)+distance(R,S)+distance(S,B)>=length-1e-8);
    }
  },
  (q,[m,n,d,a,b])=>{
    const [value,point]=q.answer.split('；');
    const [[px,py]]=coords(point);
    close(py,0);
    assert.ok(px>=0&&px<=a);
    const f=x=>Math.hypot(a-x,b)+n*x/d;
    close(read(value),f(px));
    assert.ok(Math.min(...sample(f,0,a))+1e-8>=f(px));
  },
  (q,[r,s,u,v])=>{
    const center=r*r*s, R=r*s, B=[(r*r-1)*s,0], C=[center+u,v];
    const distances=sample(theta=>{
      const P=[center+R*Math.cos(theta),R*Math.sin(theta)];
      close(Math.hypot(...P),r*distance(P,B));
      return distance(P,C);
    },0,2*Math.PI);
    const [lo,hi]=scalars(q.answer);
    close(Math.min(...distances),lo,0.001);
    close(Math.max(...distances),hi,0.001);
  },
  (q,[u,l,r,k,c,d])=>{
    const [answer, point]=q.answer.split('；');
    const [[x,y]]=coords(point);
    assert.ok(l<=-x/k&&-x/k<=r);
    close(y,k*u);
    close(read(answer),distance([x,y],[c,d]));
    assert.ok(Math.min(...sample(t=>distance([-k*t,k*u],[c,d]),l,r))+1e-8>=read(answer));
  },
  (q,[a,s])=>{
    const range=sample(theta=>{
      const P=[Math.SQRT2*a*Math.cos(theta),a+Math.SQRT2*a*Math.sin(theta)];
      const AP=minus([-a,0],P), BP=minus([a,0],P);
      close((AP[0]*BP[0]+AP[1]*BP[1])/(Math.hypot(...AP)*Math.hypot(...BP)),Math.SQRT1_2);
      return distance(P,[3*s,a+4*s]);
    },-Math.PI/4+0.00001,5*Math.PI/4-0.00001);
    close(Math.min(...range),read(q.answer),0.002);
  },
  (q,[s,m])=>{
    const start=Math.atan2(4,3), theta=Math.acos(m/(5*s));
    const xs=[theta,-theta].map(t=>6*s*Math.cos(t-start));
    checkNumbers(scalars(q.answer),xs);
  },
  (q,[w,d,e,h])=>{
    const [points,lengths]=q.answer.split('；CP=');
    const actual=coords(points);
    const expected=[e-d,e+d].filter(y=>y>=0&&y<=h);
    assert.equal(actual.length,expected.length);
    actual.forEach(([x,y],i)=>{close(x,w); close(y,expected[i]); close(distance([x,y],[0,e]),e);});
    checkNumbers(scalars(lengths),expected.map(y=>h-y));
  },
  (q,[r,l,u])=>{
    const [low,high]=q.answer.split(/＜t≤/).map(read);
    close(low,r);
    const roots=t=>[t-Math.sqrt(t*t-r*r),t+Math.sqrt(t*t-r*r)];
    const all=t=>roots(t).every(x=>x>=l-1e-8&&x<=u+1e-8);
    assert.ok(!all(r-0.01)&&all((low+high)/2)&&all(high)&&!all(high+0.01));
  },
];

const bigChecks=[
  (q,[h,r,a,m,n])=>{
    const f=x=>m*x+n+a*((x-h)**2-r*r);
    const [A,B,C]=coords(q.stem);
    [A,B,C].forEach(([x,y])=>close(y,f(x)));
    const area=P=>Math.abs(determinant(minus(B,A),minus(P,A)))/2;
    const expected=read(q.answer.match(/（2）([^，]+)/)[1]);
    const curves=sample(x=>area([x,f(x)]),h-r,h+r);
    close(Math.max(...curves),expected);
    const [max,...others]=coords(q.answer);
    close(area(max),expected);
    assert.equal(others.length,2);
    others.forEach(P=>close(area(P),0.75*expected));
  },
  (q,[s,t,r])=>{
    const A=[-r,0],B=[r,0],points=coords(q.answer);
    assert.equal(points.length,2);
    for (const [x,y] of points) {
      close(y,(x*x-r*r)/s);
      close((A[0]-x)*(B[0]-x)+y*y,0);
      close(Math.abs(y)/(r*r/s), read(q.answer.match(/（3）([^。]+)/)[1]));
    }
  },
  (q,[a,b,h,c])=>{
    const [parts,area]=q.answer.split('。（2）');
    const P=coords(parts), seen=new Set();
    assert.equal(P.length,6);
    const areas=[];
    for(let i=0;i<6;i+=2){
      const p=P[i], z=P[i+1];
      close(p[1],(p[0]-h)**2+c);
      close(z[0],0);
      seen.add(p[0]);
      assert.ok([a+b===p[0]&&p[1]+z[1]===0,a+p[0]===b&&p[1]===z[1],a===b+p[0]&&p[1]===z[1]].some(Boolean));
      areas.push(Math.abs(determinant([b-a,0],minus(p,[a,0]))));
    }
    assert.equal(seen.size,3);
    close(read(area.replace('。','')),Math.max(...areas));
  },
  (q,[r,a,s,m])=>{
    const ts=[...q.answer.matchAll(/t=(-?\d+)/g)].map(x=>Number(x[1]));
    assert.equal(ts.length,2);
    const expected=Number(q.stem.match(/面积为 ([\d.]+)/)[1]);
    ts.forEach(t=>close(Math.abs(determinant([s+t,-a*r*r],[s+t+r,0]))/2,expected));
    close(a*r,Number(q.answer.match(/tan∠VAB=(\d+)/)[1]));
  },
  (q,[a,u,v])=>{
    const [length,area]=[...q.answer.matchAll(/(?:AC|S△OMN)=([^，。]+)/g)].map(x=>read(x[1]));
    const M=[(a+u)/2,v/2],N=[-v/2,(a+u)/2];
    close(length,distance([a,0],[u,v]));
    close(area,Math.abs(determinant(M,N))/2);
  },
  (q,[a,b,c,d])=>{
    close(a*b,c*d);
    const [ac,bd]=[...q.answer.matchAll(/(?:AC|BD)=([^，。]+)/g)].map(x=>read(x[1]));
    close(ac,distance([a,0],[3*c/5,4*c/5]));
    close(bd,distance([b,0],[3*d/5,4*d/5]));
    close(ac/bd,a/d);
  },
  (q,[n,e])=>{
    const [f,length,area]=[...q.answer.matchAll(/(?:DF|EF|S△ECF)=([^，。]+)/g)].map(x=>read(x[1]));
    close((n*n-e*f)/(n*f+n*e),1);
    close(length,distance([f,n],[n,e]));
    close(area,(n-e)*(n-f)/2);
  },
  (q,[m,u,t])=>{
    const a=2*m*u, A=[0,2*u],B=[-a,0],D=[a,0];
    const y=read(q.answer.match(/y_C=([^，]+)/)[1]), C=[t,y];
    const cos=(end,joint,last)=>{
      const [v1,v2]=[minus(end,joint),minus(last,joint)];
      return (v1[0]*v2[0]+v1[1]*v2[1])/(Math.hypot(...v1)*Math.hypot(...v2));
    };
    close(cos(B,C,D),-cos(B,A,D));
    close(cos(B,C,A),cos(A,C,D));
    assert.ok(y<0 && a*Math.abs(y)>0);
  },
  (q,[w,h,k])=>{
    const total=Math.min(w,h/k), f=t=>t*t+(h-k*t)**2;
    const target=read(q.stem.match(/PQ²=([^ ]+) 时/)[1]);
    const best=read(q.answer.match(/（2）t=([^，]+)/)[1]);
    const roots=scalars(q.answer.match(/（3）t=([^。]+)/)[1]);
    assert.equal(roots.length,2);
    assert.ok(best>=0&&best<=total);
    const d=read(q.answer.match(/PQmin=([^。]+)/)[1]);
    close(f(best),d*d);
    assert.ok(Math.min(...sample(f,0,total))+1e-8>=d*d);
    roots.forEach(x=>{assert.ok(x>=0&&x<=total); close(f(x),target);});
  },
  (q,[w,c,h])=>{
    const vals=[...q.answer.matchAll(/λ=([^。]+)/g)].map(x=>x[1]);
    const best=read(vals[0]), roots=scalars(vals[1]);
    const target=read(q.stem.match(/若 PA²\+PB²=([^，]+)，求全部/)[1]);
    const f=t=>{
      const P=[w+(c-w)*t,h*t];
      return distance(P,[0,0])**2+distance(P,[w,0])**2;
    };
    close(f(best),read(q.answer.match(/最小值 ([^，]+)/)[1]));
    assert.ok(Math.min(...sample(f,0,1))+1e-8>=f(best));
    const reflected=2*best-1/3;
    assert.equal(roots.length,reflected>0&&reflected<1&&Math.abs(reflected-1/3)>1e-8?2:1);
    roots.forEach(t=>{assert.ok(t>0&&t<1); close(f(t),target);});
  },
];

const items=generateMath();
assert.equal(items.length,150);
assert.equal(new Set(items.map(q=>q.id)).size,150);
assert.equal(new Set(items.map(q=>q.stem)).size,150);
assert.equal(items.filter(q=>q.questionType==='choice').length,38);
assert.equal(items.filter(q=>q.questionType==='blank').length,37);
assert.equal(items.filter(q=>q.questionType==='solution').length,75);
const models=[[xfMath,xfChecks,'xf'],[bigMath,bigChecks,'big']];
for(const [families,checks,kind] of models){
  families.forEach((f,fi)=>{
    const questions=items.filter(q=>q.kind===kind&&q.topic===f.name);
    assert.equal(questions.length,f.variants.length);
    questions.forEach((q,qi)=>{
      try {
        assert.match(q.explanation,/Step 1[\s\S]*Step 2[\s\S]*Step 3[\s\S]*复盘 1[\s\S]*复盘 2/u);
        assert.match(q.solutionSvg,/stroke="#dc2626" stroke-dasharray="5,4"/);
        assert.notEqual(q.svg,q.solutionSvg);
        checks[fi](q,f.variants[qi]);
      } catch(error) {
        throw new Error(`${q.id} ${f.name}: ${error.message}`,{cause:error});
      }
    });
  });
}
console.log(JSON.stringify({questions:items.length, numericallyChecked:items.length, mechanisms:20, svgFigures:items.length*2}));

