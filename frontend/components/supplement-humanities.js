// Teaching schematics only. Each row belongs to one module, not a student's score.
export const flows=[
 ['人民群众','参与创新','活力提升','社会实践'],
 ['中央银行','调降准备金率','融资条件改善','货币政策'],
 ['居民委员会','居民协商','形成共识','基层自治'],
 ['农技人员','田间试验','修正方案','实践检验'],
 ['主权国家','寻找共同利益','跨境合作','国家利益'],
 ['买卖双方','交货与付款','实现交易目的','履行义务'],
 ['图形甲','满足前件','推出后件','假言推理']
];
const verbs=['识别主体','补全传导','匹配原理','材料论证'];
const promptWords=['谁参与','哪一步','用何原理','如何解释'];
const links=[
 ['改革推进','释放生产活力','生产发展'],
 ['实施降准','可贷资金增加','融资有望改善'],
 ['议事协商','协调不同诉求','更易形成共识'],
 ['试验发现偏差','修正认识','再次验证'],
 ['存在分歧','找到共同利益','达成合作'],
 ['合同生效','双方按约履行','实现交易目的'],
 ['正方形是矩形','甲是正方形','甲是矩形']
];
export function diagramFor(id,shown=false){
 const m=/^(actor|chain|pair|argue)([0-6])$/.exec(id);
 if(!m)return '';
 const i=+m[2],j=['actor','chain','pair','argue'].indexOf(m[1]);
 const [actor,act,result,principle]=flows[i];
 const values=j===0?[actor,act,result]:j===1?[...links[i]]:[act,result,principle];
 const gap=Math.min(j,2);
 if(!shown)values[gap]=promptWords[j]+'？';
 const nodes=values.map((word,n)=>{
   const x=n*128+3,focus=gap===n;
   return `<g transform="translate(${x} 5)">
     <rect width="104" height="55" rx="11" fill="${focus?'#d9f1e9':'#fff'}" stroke="${focus?'#268576':'#b8d3d5'}" ${focus&&!shown?'stroke-dasharray="4 3"':''}/>
     <text x="52" y="19" fill="#507483" font-size="11">0${n+1} · ${(j===0?['主体','行动','影响']:j===1?['条件','环节','结果']:['材料','联系','原理'])[n]}</text>
     <text x="52" y="40" font-size="13" font-weight="bold" fill="#113e4a">${word}</text></g>`;
 }).join('');
 return `<figure class="su-flow" data-flow="${id}"><figcaption>${verbs[j]} · ${shown?'对照示意图':'先想一想虚线框里填什么'}</figcaption>
   <svg role="img" aria-label="${values.join(' → ')}" viewBox="0 0 366 65" text-anchor="middle">
    ${nodes}<path d="M111 32h16m-6-5 6 5-6 5M239 32h16m-6-5 6 5-6 5" fill="none" stroke="#35887f" stroke-width="2" stroke-linecap="round"/></svg></figure>`;
}

// The canonical id remains the ranking target. More practice has its own draft per slice.
export const slices={
 verse:[
  {source:'李白《行路难·其一》',context:'诗人以扬帆远航寄托理想。',ask:'补出“长风破浪会有时”的下一句。',fields:['下句 · 七个字'],answer:'直挂云帆济沧海',tip:'直挂云帆济沧海。渡海用“济”，沧海用“沧”。'},
  {source:'杜甫《望岳》',context:'诗人想象登临泰山绝顶的景象。',ask:'补出“会当凌绝顶”的下一句。',fields:['下句 · 五个字'],answer:'一览众山小',tip:'一览众山小。“览”意为看，别写成“揽”。'},
  {source:'苏轼《赤壁赋》',context:'用蜉蝣和谷粒作比，感叹人的渺小。',ask:'补出“寄蜉蝣于天地”的下一句。',fields:['下句 · 六个字'],answer:'渺沧海之一粟',tip:'渺沧海之一粟。“粟”指谷粒，不是“栗”。'}
 ],
 language:[
  {source:'原创语用 · 衔接',context:'雨停了，石阶上还积着水。____，我们决定从平路绕行。',ask:'哪一项能自然交代绕行的原因？',options:['为了避免滑倒','为了等雨停'],correct:0,tip:'前句已经说雨停，积水导致路滑，绕行可以降低滑倒的风险。'},
  {source:'原创语用 · 搭配',context:'志愿者们在书架旁贴上了分类标签。',ask:'补上结果，哪一句搭配恰当？',options:['从而提高了找书的时间','从而缩短了找书的时间'],correct:1,tip:'时间可以缩短，效率可以提高。先找动宾搭配，再看句意。'},
  {source:'原创语用 · 指代',context:'小林把笔记递给小周，说他明天要用。',ask:'如果明天用笔记的是小林，哪一项改得更清楚？',options:['小林把笔记递给小周，说：“我明天要用。”','他把笔记递给小周，说他明天要用。'],correct:0,tip:'直接引语中的“我”指说话人小林，消除了两个“他”的歧义。'}
 ],
 info:[
  {source:'原创短阅读 · 范围',context:'学校在两个班试行午间阅读。四周后，两班图书借阅量比试行前增加。其他班仍按原计划活动。',ask:'材料支持哪项结论？',options:['全校阅读水平显著提高','试行班级的借阅量增加'],correct:1,tip:'证据只覆盖两个班，指标是借阅量。不能换成全校阅读水平。'},
  {source:'原创短阅读 · 因果',context:'街角新开了一间修伞铺。那个月雨天很多，附近商店的雨伞销量也上升了。',ask:'能否据此断定修伞铺开业带动了雨伞销售？',options:['可以，时间相同就足够','不能，还存在降雨等因素'],correct:1,tip:'同时出现只说明时间相关。雨天增多也可能影响销量。'},
  {source:'原创短阅读 · 转折',context:'码头停航后，候船厅一度空置。如今船没有回来，厅里却又挤满了人。每到周末，村民就来这里上木工课。',ask:'“却”强调的变化是什么？',options:['候船厅有了新用途，又热闹起来','周末的客船班次增加'],correct:0,tip:'“船没有回来”排除了恢复通航。末句点明人们来上木工课。'}
 ]
};
export const sourceLabel={verse:'杜甫《登高》',language:'原创语用 · 病句',info:'原创短阅读 · 证据'};
export const sliceLabels={verse:'情境默写',language:'语用辨析',info:'短阅读'};

