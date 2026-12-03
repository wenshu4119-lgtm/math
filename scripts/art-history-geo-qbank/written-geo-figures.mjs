const ink = '#183b4b';
const ocean = '#d8edf7';
const land = '#ead8b6';
const warm = '#ae472c';
const cool = '#246887';

const label = (x,y,text,fill=ink) => `<text x="${x}" y="${y}" fill="${fill}">${text}</text>`;
const arrow = (path,colour=cool) => `<path d="${path}" fill="none" stroke="${colour}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#${colour===warm?'warmArrow':'blueArrow'})"/>`;
const surface = (path,fill) => `<path d="${path}" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;

const drawings = {
  'sea-breeze': [ '14时弱背景风下的海风环流剖面',
    `<rect x="23" y="173" width="277" height="37" fill="${ocean}"/><rect x="300" y="173" width="277" height="37" fill="${land}"/>
     ${arrow('M119 149H460')}${arrow('M490 144V58',warm)}${arrow('M471 43H117')}${arrow('M101 54V130')}
     ${label(194,33,'高空补偿气流由陆侧回到海侧')}${label(204,140,'海风：近地面由海向陆')}
     ${label(50,100,'下沉')}${label(502,98,'上升',warm)}${label(67,197,'海面 25℃｜近地面较高气压')}${label(330,197,'陆面 31℃｜近地面较低气压')}` ],
  'cold-front': [ '冷气团推进、暖湿空气抬升示意',
    `${surface('M31 70L300 157L461 179H31Z',ocean)}<path d="M31 57L301 143L461 179H566V31H31Z" fill="#fdeceb"/>
     <path d="M31 70L300 157L461 179" fill="none" stroke="${ink}" stroke-width="3"/>
     ${arrow('M77 158H286')}${arrow('M445 151Q385 142 295 105L231 71',warm)}
     <path d="M236 83l-11 20m31-10l-11 25m33-16l-12 25m30-13l-12 25m29-14l-10 22" stroke="#387cac" stroke-width="3"/>
     ${label(55,118,'冷空气主动推进')}${label(343,83,'暖湿空气沿锋面抬升',warm)}${label(164,59,'凝结成云雨')}${label(343,203,'近地面锋线位于冷、暖气团交界')}` ],
  'alluvial-fan': [ '山口冲积扇的沉积粒径分选',
    `${surface('M222 15H378L333 61H267Z','#c7b596')}${surface('M300 62Q213 82 108 193Q300 230 492 193Q389 86 300 62Z',land)}
     <path d="M295 17L300 62Q302 110 362 165Q412 187 457 193M300 62Q266 89 231 125L178 193M300 64Q298 134 281 203" stroke="${cool}" stroke-width="3" fill="none"/>
     <g fill="#856447"><circle cx="271" cy="84" r="9"/><circle cx="321" cy="91" r="7"/><circle cx="302" cy="110" r="6"/><circle cx="264" cy="122" r="5"/><circle cx="343" cy="122" r="5"/><circle cx="224" cy="166" r="3"/><circle cx="266" cy="179" r="2"/><circle cx="318" cy="181" r="3"/><circle cx="404" cy="192" r="2"/><circle cx="361" cy="196" r="2"/></g>
     ${label(391,40,'山谷狭窄陡峻')}${label(382,92,'谷口｜扇顶较粗')}${label(18,173,'扇缘颗粒较细')}${label(17,207,'坡降减小，流水分散')}` ],
  'coastal-upwelling': [ '秘鲁沿岸表层离岸和深水上升补偿',
    `<rect x="93" y="91" width="484" height="114" fill="${ocean}"/>${surface('M23 201V71L78 70L131 91L180 142L268 206Z',land)}
     ${arrow('M175 108H484')}${arrow('M357 180H251Q174 176 163 123')}
     ${label(196,84,'表层水离岸 →')}${label(265,153,'沿岸上升流携带深层营养盐')}${label(27,51,'秘鲁西岸')}
     ${label(179,127,'近岸 20℃')}${label(473,127,'外海 25℃')}${label(391,191,'较冷深层水补偿')}` ],
  'fold-profile': [ '岩层构造判读与地形倒置剖面',
    `<rect x="25" y="43" width="265" height="144" fill="#f3e1c8" stroke="${ink}"/><rect x="309" y="43" width="265" height="144" fill="#f3e1c8" stroke="${ink}"/>
     <path d="M27 103Q157 2 288 103M27 132Q157 31 288 132M27 161Q157 60 288 161M311 69Q442 171 572 69M311 99Q442 201 572 99M311 128Q442 230 572 128" fill="none" stroke="#865926" stroke-width="3"/>
     <path d="M29 78L105 69L157 126L215 69L287 78M311 102L386 102L443 53L512 102L572 102" fill="none" stroke="#247a59" stroke-width="4"/>
     ${label(38,34,'甲 背斜岩层上拱，中心较老')}${label(320,34,'乙 向斜岩层下弯，中心较新')}
     ${label(38,208,'绿线为地表｜甲成谷')}${label(320,208,'乙中心岩层较坚实，保留为岭')}` ],
  'urban-runoff': [ '硬化停车场与透水铺装的产流过程对照',
    `<rect x="24" y="94" width="258" height="75" fill="#e0dcda" stroke="${ink}"/><rect x="318" y="94" width="258" height="75" fill="#dce9cf" stroke="${ink}"/>
     <path d="M26 94H279M320 94h72q28 56 56 0h125" stroke="${ink}" stroke-width="3" fill="none"/>
     ${arrow('M67 54V82')}${arrow('M138 52V82')}${arrow('M54 101H237')}${arrow('M349 52V82')}${arrow('M439 54V114')}${arrow('M422 125V158')}${arrow('M493 55V82')}
     ${label(40,37,'改造前：不透水停车区')}${label(330,37,'改造后：透水铺装和下凹绿地')}
     ${label(117,141,'快速地表汇流')}${label(415,184,'下渗、暂蓄及缓排')}${label(40,204,'洪峰距雨起 40 分钟')}${label(330,204,'洪峰距雨起 65 分钟')}` ],
  'delta-sediment': [ '入海泥沙减少后河口三角洲岸线后退',
    `<rect x="25" y="35" width="550" height="152" fill="${ocean}"/>${surface('M25 35H191L209 68L250 119L205 153L194 187H25Z',land)}
     <path d="M36 88H135Q172 88 209 118M36 111H130Q166 109 196 140" fill="none" stroke="${cool}" stroke-width="5"/>
     <path d="M224 44Q272 90 283 120Q265 146 227 171" stroke="#865926" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
     ${arrow('M117 104H173')}${arrow('M395 117L273 117',warm)}${arrow('M397 161L278 145',warm)}
     ${label(33,71,'河流来沙减少')}${label(305,74,'虚线为原岸线')}${label(408,111,'海洋动力占优',warm)}${label(52,211,'泥沙补给减少 → 侵蚀占优时岸线向陆侧退缩')}` ],
  'cyclone': [ '北半球低压的逆时针辐合与上升气流',
    `<circle cx="224" cy="114" r="81" fill="none" stroke="#88a5ad"/><circle cx="224" cy="114" r="57" fill="none" stroke="#88a5ad"/>
     <circle cx="224" cy="114" r="22" fill="${ocean}" stroke="${ink}"/>
     ${arrow('M251 44Q200 34 177 69')}${arrow('M295 136Q305 82 268 66')}${arrow('M195 184Q247 195 270 159')}${arrow('M153 92Q143 144 180 168')}
     ${label(216,120,'低')}${arrow('M386 161V78',warm)}${label(402,104,'气流上升冷却',warm)}
     ${label(372,54,'中心气压 996 hPa')}${label(373,185,'外围气压 1008 hPa')}${label(116,214,'逆时针辐合')}` ]
};

export function writtenGeographyFigure(key) {
  const [title,content] = drawings[key] || [];
  if (!title) throw new Error(`Missing written geography process figure ${key}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 223" width="600" height="223" role="img" aria-label="${title}">
  <title>${title}</title><rect width="600" height="223" rx="10" fill="#f8fbfb"/>
  <defs><marker id="blueArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${cool}"/></marker>
  <marker id="warmArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L8 4L0 8Z" fill="${warm}"/></marker></defs>
  <g font-size="14" font-family="sans-serif">${content}</g></svg>`;
}
