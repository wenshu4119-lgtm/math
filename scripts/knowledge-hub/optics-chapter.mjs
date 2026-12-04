import { physicsGuide } from './jiaocaibang-math-physics.mjs';
import { opticsApplicationModels } from './optics-application-models.mjs';

const bookId = 'kbbook_junior_phys_rj24_8a';
const chapterId = 'kbchapter_junior_phys_rj24_8a_4';
const edition = '人教版义务教育物理（2024 年修订）';
const pub = 'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240925_1995627.html';
const contents = 'https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250823.shtml';

function figure(title, description, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 272" role="img"><title>' + title + '</title><desc>' +
    description + '</desc><rect x="2" y="2" width="616" height="268" rx="12" fill="#f4f8fc"/>' + body + '</svg>';
}

const reflectionAlt = '水平镜面上标出入射点 O 和垂直法线。入射光从左上到 O，反射光从 O 向右上，i 与 r 均从法线量起。';
const reflection = {
  title:'反射定律、作图与镜面和漫反射',
  svgDiagram:figure('反射光路与量角基准',reflectionAlt,[
    '<path d="M71 186H548 M92 200l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14 m32 14l14-14" fill="none" stroke="#475d73" stroke-width="3"/>',
    '<path d="M310 42V188" fill="none" stroke="#516987" stroke-width="2" stroke-dasharray="7 5"/>',
    '<path d="M133 66L310 186L487 66 M226 118l16 22-25-6 M393 140l20-23-24 6" fill="none" stroke="#135d88" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M263 154A57 57 0 0 1 310 129 M310 129A57 57 0 0 1 357 154" fill="none" stroke="#aa462b" stroke-width="2"/>',
    '<circle cx="310" cy="186" r="4.5" fill="#192f44"/><g fill="#193855" font-size="20" text-anchor="middle">',
    '<text x="128" y="52">入射光线</text><text x="493" y="52">反射光线</text><text x="310" y="34">法线</text>',
    '<text x="283" y="131">i</text><text x="335" y="131">r</text><text x="310" y="226">入射点 O · 镜面</text>',
    '<text x="309" y="254" font-size="17">角度从法线量起</text></g>'
  ].join('')),
  studyGuide:{
    foundation:{principle:'光遇到物体表面返回原介质，称为光的反射。法线过入射点且垂直于表面，入射角和反射角都从法线量起。',
      keywords:['光的反射','法线','入射点','入射角','反射角'],rules:[
        {title:'共面与两侧',body:'反射光线、入射光线和法线在同一平面内，反射光线与入射光线分居法线两侧。正入射时反射沿来路返回。'},
        {title:'角度相等',body:'反射角 r 等于入射角 i，单位都是度。改变入射方向时，应在同一入射点重查法线。'},
        {title:'镜面与漫反射',body:'平滑面上平行光常反射为一束定向光；粗糙面各点的局部法线不同，反射光射向多个方向。每处仍满足 r=i。'},
        {title:'光路可逆',body:'让光沿原反射光路反向射向入射点，反射光将沿原入射光路返回。'}
      ]},
    methods:{explanation:'把镜面线当作基准时，镜面夹角 α 与入射角互余，所以 i=90°−α；再由 r=i 得到对应出射方向。白色纸板可显迹：沿法线折转观察板，只会改变能否在该板上看到光路。',
      diagramAlt:reflectionAlt,formula:'i+r=2i（从入射点分别沿来路方向和反射传播方向量两射线的张角）；r=i=90°−α。',
      mnemonic:'先过入射点画垂线，再量两侧的等角。',
      applicationSteps:[{title:'定点作法线',body:'找入射点 O，画过 O 的镜面垂线。'},{title:'先换算入射角',body:'若给镜面夹角，先用 90° 减；标清角从法线开始。'},
        {title:'作反射光或读角',body:'在法线另一侧作等角射线，箭头背离 O，并写明题目要求的两条边。'}]},
    example:{origin:'authored',stem:'一束光照向水平的亮面样板。来光与样板面的锐角为 27°。求入射角、反射角，以及从入射点沿来路方向和沿反射方向所画两射线的夹角。',
      steps:[{title:'读出角的参考边',body:'样板面与法线垂直，所以 i=90°−27°=63°。',comment:'27° 是对镜面量的角，写出与入射角互余。'},
        {title:'用反射定律',body:'反射光位于法线另一侧，r=i=63°。',comment:'既写角度相等，也写分居两侧。'},
        {title:'由图求张角',body:'两条指定射线张角 i+r=126°。',comment:'此处从 O 沿来路向外画射线，不能把入射传播箭头方向误用为角边。'}],
      answer:'入射角 63°，反射角 63°，题设两射线的夹角 126°。',scoring:'角的基准、反射定律、张角与单位逐项核对。'},
    pitfalls:[{trap:'题面给镜面夹角 27°，反射角也是 27°。',correct:'先得到入射角 63°，再用 r=i。'},
      {trap:'漫反射的各条光线不满足反射定律。',correct:'每条入射光相对于其入射点的局部法线仍遵循 r=i。'}],
    pitfallAnalysis:[{title:'角的基准换错',body:'镜面线和法线相互垂直，二者分别形成互余角。角标必须画在光线与法线间。'},
      {title:'把纸板遮光和离开测量面混淆',body:'折动承迹板后无光迹，只说明该板离开了反射光线所在平面。'}],
    pitfallMnemonic:'角找法线，箭头定向，粗糙面也各守等角。'
  }
};

const mirrorAlt='物体与正立虚像位于平面镜两侧，竖直等高。图中垂线标出物距 d 和像距 d，虚像用虚线。';
const mirror = {
  title:'平面镜成像特点、位置作图与实验',
  svgDiagram:figure('镜面对称与两侧距离',mirrorAlt,[
    '<path d="M309 49V239 M310 62l15-12 M310 83l15-12 M310 104l15-12 M310 125l15-12 M310 146l15-12 M310 167l15-12 M310 188l15-12 M310 209l15-12" fill="none" stroke="#4b6077" stroke-width="3"/>',
    '<path d="M132 165V80 m-12 16 12-16 12 16" fill="none" stroke="#116789" stroke-width="5"/>',
    '<path d="M488 165V80 m-12 16 12-16 12 16" fill="none" stroke="#9d4631" stroke-width="4" stroke-dasharray="8 5"/>',
    '<path d="M132 127H488 M132 167V219 M488 167V219 M133 210H308 M312 210H487 M134 210l10-5 m-10 5 10 5 M487 210l-10-5 m10 5-10 5" fill="none" stroke="#55718b" stroke-width="2" stroke-dasharray="5 4"/>',
    '<g fill="#193855" text-anchor="middle" font-size="20"><text x="132" y="61">物体 AB</text><text x="488" y="61">虚像 A′B′</text><text x="310" y="37">平面镜</text>',
    '<text x="219" y="247">物距 d</text><text x="402" y="247">像距 d</text></g>'
  ].join('')),
  studyGuide:{
    foundation:{principle:'平面镜所成的像是正立、等大的虚像。物与像关于镜面对称，各点连线垂直于镜面，对应点到镜面的垂直距离相等。',
      keywords:['正立','等大','虚像','镜面对称'],rules:[
        {title:'像的位置',body:'像在镜面后方，物距与像距都按到镜面的垂直距离量。镜面静止时，两者距离同增同减。'},
        {title:'虚像与实像',body:'眼睛把进入眼中的反射光反向延长，交点是视见位置。镜后并无实际光线汇聚，光屏承接不到这个像。'},
        {title:'等效替代探究',body:'采用透明玻璃板和两个相同的物体，移动玻璃后未点亮的替代物直到与前方物体的像重合，据此比较位置与大小。玻璃要竖直，减少重影时宜用薄玻璃。'},
        {title:'等大与视角',body:'物体远近会影响观察者所见的视角。镜中像的实际物理尺寸依旧与物体等大。'}
      ]},
    methods:{explanation:'对物体各端点分别以镜面作垂直线，在镜后截取等距点就得到像。若镜不动，物沿法线靠近 Δd，像也向镜靠近 Δd，物像间距减少 2Δd。',
      diagramAlt:mirrorAlt,formula:'d像=d物；物像间距 L=d物+d像=2d物。',
      mnemonic:'垂直找对称，等距等大是虚像。',
      applicationSteps:[{title:'找镜与物距',body:'在镜面法线上标出物体距离，注意题给的是物距还是物像距。'},
        {title:'作镜后对称',body:'从物体每一端点向镜面作垂线，在镜后取等距点，用虚线画像。'},
        {title:'按新状态求量',body:'镜不动时先算新的物距，再求两倍。涉及是否能承接时答虚像。'}]},
    example:{origin:'authored',stem:'展台上的模型距固定平面镜 24 cm。沿垂直镜面的方向向镜移动 6 cm。求此时像到镜的距离、物像间距，并说明能否用镜后光屏接到像。',
      steps:[{title:'求新的物距',body:'物距变为 24−6=18 cm。',comment:'变化量是沿镜面法线的 6 cm。'},
        {title:'用镜面对称',body:'镜后像距为 18 cm，物像相距 18+18=36 cm。',comment:'两个距离从同一镜面量起，物像距离要相加。'},
        {title:'说明实虚',body:'平面镜反射光的反向延长线在镜后相交，光屏接不到虚像。',comment:'解释实际光线是否汇聚，不能只写“在镜面后”。'}],
      answer:'像到镜 18 cm，物像相距 36 cm，镜后光屏接不到像。',scoring:'物距换算、对称位置与双倍间距、虚像理由分别核对。'},
    pitfalls:[{trap:'把模型靠近镜，像会变小。',correct:'像的尺寸与物体等大，变化的是像的位置和观察视角。'},
      {trap:'像距等于物像间距。',correct:'像距从镜量，物像之间跨过镜面，两侧距离相加。'}],
    pitfallAnalysis:[{title:'混用两种距离',body:'标记每个给定距离的起止点，才能辨别物距、像距和物像间距。'},
      {title:'把看见像当作实际光在镜后汇聚',body:'真正到眼的是镜前反射光，镜后交点只在反向延长线上。'}],
    pitfallMnemonic:'镜面在中间，物像各量一边。'
  }
};

const refractionAlt='空气位于界面上方，水在下方；光从左上进入，遇到界面后在法线右边继续传播，折射方向更靠近法线。';
const refraction = {
  title:'光的折射、光路可逆与浅水虚像',
  svgDiagram:figure('空气斜射入水',refractionAlt,[
    '<rect x="12" y="136" width="596" height="123" rx="10" fill="#d9f2fb"/><path d="M21 136H599 M310 27V245" fill="none" stroke="#4b6981" stroke-width="2" stroke-dasharray="7 5"/>',
    '<path d="M133 62L310 136 L389 232 M220 90l18 15-25-1 M347 171l11 24-22-12" fill="none" stroke="#165b88" stroke-width="3.5" stroke-linecap="round"/>',
    '<circle cx="310" cy="136" r="4.5" fill="#172f48"/><g fill="#203950" font-size="20" text-anchor="middle">',
    '<text x="487" y="77">空气</text><text x="488" y="213">水</text><text x="310" y="22">法线</text>',
    '<text x="188" y="51">入射光</text><text x="426" y="245">折射光</text><text x="262" y="105">i</text><text x="332" y="187">r</text></g>'
  ].join('')),
  studyGuide:{
    foundation:{principle:'光从一种透明介质斜射入另一种透明介质时，在交界面改变传播方向，这叫光的折射。入射角、折射角分别由所在介质中的光线与法线决定。',
      keywords:['光的折射','交界面','折射角','法线'],rules:[
        {title:'分清折射与反射',body:'折射光进入另一介质，反射光返回原介质；两者都可能同时出现。'},
        {title:'常见介质的偏转',body:'光从空气斜入水或普通玻璃，折射光向法线偏，折射角小于入射角。沿可出射的路径从水或玻璃斜入空气，折射光远离法线。'},
        {title:'垂直入射和反向传播',body:'沿法线入射时方向不变。沿原折射光路反向照回界面，入射角与原折射角相等，出射角与原入射角相等。'},
        {title:'浅水虚像',body:'水中物体发出的光在水面折射后进入空气。按眼睛把入眼光沿直线反推的位置，物体通常看起来比实际浅。'}
      ]},
    methods:{explanation:'空气到水时新光路向法线偏。若在水中倒放箭头沿同一路径照回，同一段光路从“折射光”换为“入射光”，两段与法线的夹角互换。看水底时实际光从水走向空气。',
      formula:'空气斜入水时 r<i。沿原路反向射入时 i反=r原，r反=i原。',
      diagramAlt:refractionAlt,mnemonic:'先认介质和法线，倒着走就对调两角。',
      applicationSteps:[{title:'沿箭头找两介质',body:'标入射点、界面和过入射点的垂直法线。'},
        {title:'在另一侧找折射光',body:'辨是靠近还是偏离法线，不把原介质中的反射光算成折射光。'},
        {title:'反向或反推时标箭头',body:'原路倒走时保留光路只改箭头。判断视见位置时延长出射光的反向虚线。'}]},
    example:{origin:'authored',stem:'光从空气斜射入水，测得入射角 52°、水中折射角 37°。另用光源在水中沿原折射光路反向照到同一点，求反向入射角和空气中的出射角。',
      steps:[{title:'认出反向的入射段',body:'反向传播中，原水中折射线成为入射线，入射角为 37°。',comment:'角对应原来那段与法线的夹角，不能保持原入射角 52°。'},
        {title:'用光路可逆判断出射',body:'空气中出射光沿原空气入射段反向传播，出射角为 52°。',comment:'光路相同只有箭头方向相反。'},
        {title:'查角的大小',body:'52° 大于 37°，与水斜入空气并能出射时偏离法线相符。',comment:'用传播方向和偏转规律核验。'}],
      answer:'反向入射角 37°，空气中出射角 52°。',scoring:'准确标明光线段、使用可逆性、两角单位齐全。'},
    pitfalls:[{trap:'从水底射出到空气的光向法线偏。',correct:'常见水到空气能斜出射时，折射光远离法线。'},
      {trap:'空气中看水底，眼睛把光路向折转处再折一次。',correct:'成像判断是对入眼直线沿反方向延长，得到浅一些的视见位置。'}],
    pitfallAnalysis:[{title:'先入为主看错传播方向',body:'看池底时光从物体出发，经水到空气，再进入眼睛。叙述时从物体写起。'},
      {title:'把折射角量成与水面夹角',body:'折射角参考法线。给界面夹角时先用互余换算。'}],
    pitfallMnemonic:'出水弯离线，看底反延长；原路倒着走，角度互换。'
  }
};

const dispersionAlt='白光进入三棱镜，出射光向棱镜底边偏转，在右侧屏分成色带，红光偏折较小，紫光偏折较大。';
const dispersion = {
  title:'白光色散、色光合成与物体颜色',
  svgDiagram:figure('棱镜把白光展开成光谱',dispersionAlt,[
    '<path d="M225 58L155 201H306Z" fill="#dce9ff" stroke="#37628d" stroke-width="3"/><path d="M43 120H193m-16-7l16 7-16 7" fill="none" stroke="#4c5966" stroke-width="3"/>',
    '<path d="M192 120L270 134" fill="none" stroke="#7b8ea3" stroke-width="3"/>',
    '<path d="M269 134L482 153" fill="none" stroke="#ae342b" stroke-width="4"/><path d="M269 135L482 174" fill="none" stroke="#ab6427" stroke-width="3"/>',
    '<path d="M270 137L482 193" fill="none" stroke="#30835b" stroke-width="3"/><path d="M271 139L482 212" fill="none" stroke="#1c6f9f" stroke-width="3"/>',
    '<path d="M273 141L482 235" fill="none" stroke="#704e9d" stroke-width="4"/><path d="M488 124V246" fill="none" stroke="#536a7d" stroke-width="3"/>',
    '<g fill="#203950" font-size="20"><text x="57" y="106">窄白光</text><text x="185" y="225">三棱镜</text><text x="468" y="110">光屏</text>',
    '<text x="501" y="158" fill="#a22c29">红偏折小</text><text x="501" y="237" fill="#694b93">紫偏折大</text><text x="306" y="263" text-anchor="middle" font-size="17">示意色带 · 未逐色展开</text></g>'
  ].join('')),
  studyGuide:{
    foundation:{principle:'白光是由多种色光组成的复色光。穿过三棱镜时，各色光的偏折程度不同，白光分开为色带，称为光的色散。',
      keywords:['复色光','偏折程度','光的色散'],rules:[
        {title:'色散是分开原有成分',body:'对普通玻璃棱镜，在同一入射条件下红光偏折较小、紫光偏折较大。近似单色光仍会折射，通常只出现同色光斑。'},
        {title:'色光叠加',body:'红、绿、蓝是常用色光三原色。合适比例叠加可得到白光，屏幕的显色与颜料混合的规律不同。'},
        {title:'物体怎样显色',body:'透明物体主要由所透过的色光决定颜色，不透明物体主要由反射入眼的色光决定。照明颜色变了，能反射或透过的色光也可能变少。'},
        {title:'不可见的光',body:'红外线在红光之外，紫外线在紫光之外。热像与荧光现象可用于认识两者，不能把不可见光当作可见光带上的其他颜色。'}
      ]},
    methods:{explanation:'判题先区分在做色散、色光叠加，还是用带颜色的材料筛选光。棱镜靠各色折射方向不同使色光分开。物体显色要逐项追踪“照到什么光、材料能反射或透过什么、眼睛收到什么”。',
      diagramAlt:dispersionAlt,mnemonic:'分看偏折，合看叠加，显色看入眼。',
      applicationSteps:[{title:'写清入射色光',body:'先判白光包含多色，还是只输入近似一种色光。'},
        {title:'判断经历的过程',body:'棱镜导致偏折，滤片选择透过，表面选择反射，各用对应原理。'},
        {title:'确定观察结果',body:'用屏或眼实际接收的光说明颜色与亮暗，避免从物体白光下的颜色倒推照明颜色。'}]},
    example:{origin:'authored',stem:'先用窄白光照射三棱镜，在白屏上找到红端和紫端。再保持装置不变，改用同方向的近似红单色光。比较第一次红、紫光的偏折程度，判断第二次屏上的颜色，并说明理由。',
      steps:[{title:'读白光光谱的两端',body:'普通玻璃棱镜中，红光偏折较小，紫光偏折较大。',comment:'同一装置条件下比较的是偏折程度，不能只用图中的上下位置背结论。'},
        {title:'分析红单色光的入射',body:'红光经过棱镜仍发生折射，在屏上主要形成红色光斑。',comment:'“不形成多色色带”不等于“不发生折射”。'},
        {title:'解释对照结果',body:'白光中的多种色光因偏折程度不同而分开，红单色光没有多种成分可分开。',comment:'明确棱镜分开原来已有的成分。'}],
      answer:'第一次红光偏折较小、紫光较大。第二次屏上主要为红色光斑，红光仍折射。',scoring:'红紫偏折、红光仍折射、色散原因逐项核对。'},
    pitfalls:[{trap:'三棱镜把红色单色光变成七色。',correct:'近似单色光经过普通透明棱镜仍近似原色，方向可以改变。'},
      {trap:'红纸在任意光下都呈红色。',correct:'理想红纸主要反射红光。只有绿光照明时缺少可反射的红光，红纸看起来很暗。'}],
    pitfallAnalysis:[{title:'把色散理解成重新着色',body:'若棱镜产生新颜色，红单色光也应出现多色色带；对照现象不支持这种判断。'},
      {title:'忽略照明为显色提供了哪些成分',body:'只有照到物体后又能到达眼中的色光才参与其显色，白光条件下的物体颜色不可直接照搬。'}],
    pitfallMnemonic:'棱镜只分原来色，显色先问有哪束光。'
  }
};

const straight = {
  title:'光源、直线传播与小孔成像',
  svgDiagram:physicsGuide.svgDiagram,
  studyGuide:{
    ...physicsGuide.studyGuide,
    foundation:{
      ...physicsGuide.studyGuide.foundation,
      referenceNote:'',
      keywords:['同种均匀','光源','直线传播','足够小','倒立的实像'],
      rules:[
        {title:'光源能自行发光',body:'太阳、亮着的灯是光源。月球主要反射太阳光，不能仅因看起来亮就判断为光源。'},
        {title:'直线传播需满足条件',body:'光在同种均匀介质中沿直线传播。用有方向的光线示意传播路线。影子、日食和月食可由遮挡与直线传播解释。'},
        ...physicsGuide.studyGuide.foundation.rules,
        {title:'光速与光年的单位',body:'光在真空中速度约为 3.0×10⁸ m/s，光速远大于空气中的声速。光年是光在真空中一年走过的距离，属于长度单位。'}
      ]
    },
    methods:{
      ...physicsGuide.studyGuide.methods,
      explanation:'用两条边缘光线追踪成像。AB 与 A′B′ 平行，两光线在 O 相交，△ABO 与 △A′B′O 相似，对应边与对应高成比例。O 到两底边的高分别是 u、v，所以 h像/h物=v/u。影子则来自照明光被不透明物遮挡。',
      formula:'真空光速 c≈3.0×10⁸ m/s；理想小孔中 h像/h物=v/u。h像、h物、v、u 比值计算时单位先统一。'
    },
    example:{...physicsGuide.studyGuide.example,origin:'authored'}
  }
};

const layouts = [
  [1,'光的直线传播','straight_line',straight,13,9,'用光线模型解释传播条件、影子和小孔实像。'],
  [2,'光的反射','reflection',reflection,14,9,'从入射点与法线出发，解释量角、作图与反射实验。'],
  [3,'平面镜成像','plane_mirror',mirror,15,5,'按镜面对称求位置与距离，用光路判断虚像。'],
  [4,'光的折射','refraction',refraction,16,11,'先判传播方向，再判断偏转、可逆光路和浅水像。'],
  [5,'光的色散','dispersion',dispersion,17,7,'区分棱镜分光、色光叠加与物体选择性反射。']
];

export const opticsBook = { id:bookId,stage:'junior',subjectKey:'phys',title:'八年级上册',edition,sourceUrl:pub,sortOrder:1 };
export const opticsChapter = { id:chapterId,bookId,title:'第四章 光现象',sourceUrl:contents,sortOrder:4 };
export const opticsLessons = layouts.map(([number,name,id,data,legacyChapter,nodes,overview]) => {
  const { models, modelLinks } = opticsApplicationModels(number);
  return {
    id:'kbsection_junior_phys_rj24_8a_4_' + number,
    chapterId,title:'4.' + number + ' ' + name,sourceUrl:contents,sortOrder:number,
    textbookRef:[edition,'八年级上册',opticsChapter.title,'4.' + number + ' ' + name].join(' · '),
    lessonGuide:{overview,topics:[{id,...data}],models},
    links:Array.from({length:nodes},(_,index) => ({nodeId:'junior_phys_c' + legacyChapter + '_i' + (index + 1),topicId:id,sortOrder:index + 1})),
    modelLinks
  };
});
export const reflectionPreviewQuestion = 'art_hubei_jun_v1_stem_complete_v1_phys_q_14a';
