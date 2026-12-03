const subs = Object.freeze(Object.fromEntries([...'₀₁₂₃₄₅₆₇₈₉'].map((value,index)=>[value,index])));
const elements=new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '));

function merge(into,from,factor) {
  for (const [atom,amount] of from) into.set(atom,(into.get(atom)||0)+amount*factor);
}

function atoms(value) {
  const stack=[new Map()];
  const tokens=[...value.matchAll(/([A-Z][a-z]?|[()])(\d*)/g)];
  if(tokens.map(token=>token[0]).join('')!==value) return null;
  for(const [,token,amount] of tokens){
    const times=amount ? Number(amount) : 1;
    if(times<1)return null;
    if(token==='('){if(amount)return null;stack.push(new Map());}
    else if(token===')'){
      if(stack.length<2)return null;
      const grouped=stack.pop();
      if(!grouped.size)return null;
      merge(stack.at(-1),grouped,times);
    }else{if(!elements.has(token))return null;merge(stack.at(-1),[[token,1]],times);}
  }
  return stack.length===1 && stack[0].size ? stack[0] : null;
}

function side(value){
  const output=new Map();
  for(const item of value.split('+')){
    const parts=item.replace(/[\s↑↓]/g,'').match(/^(\d*)([A-Z][A-Za-z0-9()]*)$/);
    if(!parts)return null;
    const count=parts[1]?Number(parts[1]):1;
    const group=atoms(parts[2]);
    if(!group || count<1)return null;
    merge(output,group,count);
  }
  return output;
}

export function countBalancedEquations(text){
  const value=String(text).replace(/[₀-₉]/g,number=>subs[number]).replace(/＋/g,'+');
  const term=String.raw`\d*\s*[A-Z][a-zA-Z0-9()]*[↑↓]?`;
  const group=`${term}(?:\\s*\\+\\s*${term})*`;
  const pattern=new RegExp(`(${group})\\s*(?:→|＝)\\s*(${group})(?![a-zA-Z0-9()⁺⁻])`,'g');
  let checked=0;
  for(const match of value.matchAll(pattern)){
    if(/[⁺⁻]/.test(value.slice(Math.max(0,match.index-3),match.index+match[0].length+2)))continue;
    const reactants=side(match[1]);
    const products=side(match[2]);
    if(!reactants || !products)continue;
    if(new Set([...reactants.keys(),...products.keys()]).size<2 && !match[0].includes('+'))continue;
    if([...new Set([...reactants.keys(),...products.keys()])].some(atom=>reactants.get(atom)!==products.get(atom))) {
      throw new Error('方程式未通过原子守恒 '+match[0]);
    }
    checked++;
  }
  return checked;
}
