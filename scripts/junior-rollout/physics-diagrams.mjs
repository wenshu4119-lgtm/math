const hide=text=>String(text).replace(/[&<>\"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
const line=(x1,y1,x2,y2,color='#284953',width=2)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'"/>';
const text=(x,y,content,size=12)=>'<text x="'+x+'" y="'+y+'" fill="#15343b" font-size="'+size+'" font-family="sans-serif">'+hide(content)+'</text>';
const rect=(x,y,w,h,fill='#edf6f4')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#254653" stroke-width="2"/>';
const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff" stroke="#254653" stroke-width="2"/>';
const svg=(width,height,title,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+hide(title)+'"><title>'+hide(title)+'</title>'+body+'</svg>';
function arrow(x1,y1,x2,y2,color='#ad4e29'){
 const length=Math.hypot(x2-x1,y2-y1);
 const dx=(x2-x1)/length,dy=(y2-y1)/length;
 const bx=x2-7*dx,by=y2-7*dy;
 return line(x1,y1,x2,y2,color,2.5)+'<polygon fill="'+color+'" points="'+x2+','+y2+' '+(bx-4*dy)+','+(by+4*dx)+' '+(bx+4*dy)+','+(by-4*dx)+'"/>';
}

function cell(y,left=163){
 return line(34,y,left,y)+line(left+13,y,318,y)+line(left,y-15,left,y+15)+line(left+13,y-8,left+13,y+8)+text(left-9,y+27,'＋   －');
}
function resistor(start,end,y,label){
 return rect(start,y-9,end-start,18,'#f6fbfb')+text(start+11,y+4,label);
}
export function seriesSvg(first='R₁',second='R₂'){
 const y=56;
 return svg(360,205,'两电阻串联示意图',
   line(34,y,75,y)+resistor(75,133,y,first)+line(133,y,210,y)+resistor(210,268,y,second)+line(268,y,318,y)+
   line(34,y,34,151)+line(318,y,318,151)+cell(151)+text(129,22,'只有一条闭合电流路径'));
}
export function parallelSvg(first='R₁',second='R₂'){
 const top=48,bottom=107;
 return svg(360,204,'两电阻并联示意图',
   line(34,top,142,top)+resistor(142,210,top,first)+line(210,top,318,top)+
   line(34,bottom,142,bottom)+resistor(142,210,bottom,second)+line(210,bottom,318,bottom)+
   line(34,top,34,153)+line(318,top,318,153)+cell(153)+
   '<circle cx="34" cy="107" r="4" fill="#254653"/><circle cx="318" cy="107" r="4" fill="#254653"/>'+text(229,92,'支路接在同一对节点'));
}
export function meterSvg(){
 return svg(360,219,'伏安法测定电阻实验电路',
   line(34,82,132,82)+resistor(132,214,82,'R')+line(214,82,318,82)+line(34,82,34,115)+circle(34,130,15)+text(29,135,'A')+
   line(34,145,34,174)+line(318,82,318,174)+cell(174)+
   line(132,82,132,36)+line(132,36,158,36)+circle(173,36,15)+text(168,41,'V')+line(188,36,214,36)+line(214,36,214,82)+
   '<circle cx="132" cy="82" r="3" fill="#254653"/><circle cx="214" cy="82" r="3" fill="#254653"/>');
}
export function forceSvg(label='物块', direction='右'){
 const right=direction==='右';
 return svg(380,220,'水平支持面上的研究对象受力示意，箭头仅示方向',
   line(25,147,350,147)+rect(155,99,66,48)+text(170,126,label)+
   arrow(188,97,188,29,'#286e85')+text(197,43,'支持力 N')+
   arrow(188,148,188,199)+text(199,190,'重力 G')+
   arrow(right?224:152,115,right?317:62,115)+text(right?272:42,100,'拉力 F')+
   arrow(right?152:224,133,right?65:314,133,'#286e85')+text(right?30:260,158,'滑动摩擦力 f'));
}
export function immersionSvg(label='试件'){
 return svg(380,239,'弹簧测力计悬挂试件浸没在液体中的装置',
   '<path d="M60 82V204H289V82" fill="none" stroke="#315865" stroke-width="3"/>'+
   '<rect x="62" y="115" width="225" height="87" fill="#c4e6ef"/>'+line(62,115,287,115,'#31849d',2)+
   rect(159,18,30,56,'#fff')+line(174,74,174,137)+rect(145,137,58,35,'#ece5ca')+
   text(198,62,'弹簧测力计')+text(155,158,label)+text(232,136,'液体')+text(65,225,'悬挂，不接触杯底和杯壁'));
}
export function leverSvg(){
 return svg(380,194,'水平轻杆实验装置，两端作用力均竖直向下',
   rect(50,76,280,11,'#e3ebee')+'<polygon points="189,87 173,129 205,129" fill="#afc7c5" stroke="#284953" stroke-width="2"/>'+
   line(174,131,204,131)+text(185,69,'O')+
   arrow(79,88,79,150)+arrow(299,88,299,150,'#286e85')+
   text(50,168,'阻力作用点')+text(268,168,'动力作用点')+text(113,28,'支点至两力作用线的水平距离分别作力臂'));
}
export function reflectionSvg(){
 return svg(370,195,'测入射角的实验布置，虚线为法线',
   line(49,153,325,153)+line(49,159,325,159)+
   '<line x1="188" y1="24" x2="188" y2="153" stroke="#687b83" stroke-width="2" stroke-dasharray="6 4"/>'+
   arrow(77,58,188,153)+text(75,47,'入射光')+text(197,36,'法线')+text(283,180,'平面镜')+text(194,144,'O'));
}

