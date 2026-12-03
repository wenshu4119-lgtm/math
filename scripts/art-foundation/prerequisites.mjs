// Each line is an independent single-choice item. Drafts keep the usual textbook skill as the topic.
const english = [
 'c3_i1|按读音选冠词|Mina has ____ orange notebook for her field notes. 选择适当的冠词。|a~an~the~some|1|orange 以元音音素开头，第一次提及一个可数名词 notebook，应填 an。|a/an 看紧接着的读音，不看首字母本身。the 往往要求明确特指，some 不用于这里的单数可数名词。',
 'c1_i1|可数名词复数|A box contains one key and three ____ (clock). 选择正确形式。|clock~clockes~clocks~clocked|2|three 后需要可数名词复数。clock 没有特殊复数形式，直接加 -s 得 clocks。|不要在普通词尾随意加 -es，也不要把动词过去式 -ed 当作名词复数。',
 'c1_i2|不可数名词数量表达|Please give me two ____ of paper for the school notice. 选择空处合适的词。|piece~papers~sheet~pieces|3|paper 在表示写字用纸时通常不可数。two 修饰量词 piece，量词要用复数 pieces。|不能把 two 直接放在不可数的 paper 前面，也不能让 piece 在 two 后仍为单数。',
 'c2_i1|人称代词作宾语|Ms Wu gave Leo and ____ a map before the trip. 选择正确代词。|I~me~my~mine|1|gave 的间接宾语是 Leo and me，代词作宾语要用宾格 me。|先去掉并列的 Leo and，看到 gave me a map 就能判断。my 后须接名词，mine 是名词性物主代词。',
 'c2_i2|形容词性物主代词|This umbrella belongs to Eva. It has ____ name on the handle. 选择正确代词。|she~hers~her~herself|2|空后是名词 name，需要形容词性物主代词 her 作定语。|hers 可以单独表示“她的东西”，但不能再与 name 连用。',
 'c5_i2|具体日期介词|The class will visit the museum ____ Friday morning. 选择正确介词。|on~at~in~of|0|Friday morning 是具体某一天的上午，时间介词用 on。|单说 in the morning 用 in；morning 有 Friday 限定时用 on。',
 'c8_i2|系动词后用形容词|The soup smells ____ after Mum adds some fresh herbs. 选择合适的词。|nicely~nice~niceness~nicerly|1|smells 在这里是系动词。用形容词 nice 描述汤闻起来的状态。|nicely 是副词，常修饰动作的方式；本句描述主语 soup 的性质，不是描述动作做得怎样。',
 'c6_i1|并列连词表达转折|I wanted to take the bus, ____ the last one had already left. 选择合适的连词。|or~so~and~but|3|前半句说想坐车，后半句交代末班车已开走。愿望与现实形成转折，应用 but。|so 表示结果，不能把末班车已经开走理解为“我想坐车”造成的结果。',
 'c8_i3|一般过去时否定|We did not ____ the gate until the guard came back. 选择正确形式。|open~opened~opens~opening|0|过去时已经由助动词 did 表示，did not 后实义动词回到原形 open。|避免 did 和 opened 同时标两次过去时。',
 'c9_i2|时间标志与进行时|Look! Two children ____ a paper bridge at the front of the room. 选择合适的谓语。|build~built~are building~is building|2|Look 引出眼下正在发生的动作，用现在进行时。主语 Two children 是复数，选 are building。|先用时间信号定时态，再由主语决定 be 的形式。',
 'c9_i3|一般过去时被动语态|Our class poster ____ by three students yesterday afternoon. 选择最合适的形式。|made~was made~is making~were making|1|poster 是 make 的承受者，yesterday afternoon 表示过去；单数主语配 was made。|过去时被动是 was/were 加过去分词。by 后的 three students 不是谓语主语。',
 'c10_i1|目的不定式|Nora stayed after class ____ the new student find his desk. 选择表示目的的形式。|helps~helped~help~to help|3|留在课后是为了帮助新同学，to help 表示目的。|句子已有谓语 stayed，不能再直接放作谓语的 helped。',
 'c10_i2|enjoy 后用动名词|My cousin enjoys ____ little stories in English. 选择正确形式。|writing~to write~written~writes|0|enjoy 后接动名词作宾语，write 去 e 加 -ing 得 writing。|不能套用 want to do 的结构到 enjoy 后。',
 'c12_i1|主语名词决定谓语|The box of coloured pencils ____ near the window now. 选择正确形式。|are~were~is~have|2|主语的核心词是单数 box；of coloured pencils 修饰 box，现在的状态用 is。|不能让最靠近空格的复数 pencils 决定谓语。',
 'c14_i3|宾语从句语序|Could you tell me ____? 选择合适的补全。|where does the art room open~where the art room is~where is the art room~the art room is where does|1|tell me 后接宾语从句，疑问词 where 保留，但从句按“主语＋谓语”的陈述顺序组织。|不要把直接问句的 is the art room 移进宾语从句。',
 'c15_i2|if 条件句安排|If the rain ____ this evening, we will play outdoors tomorrow. 选择合适的形式。|stop~will stop~stopped~stops|3|本句 if 引导真实条件状语从句，表示以后可实现的条件，常用一般现在时。the rain 是单数，填 stops。|不要因主句有 will 就给条件从句也加 will。',
 'c20_i4|短阅读找送达地点|Read: Ben left a clean jar by the classroom door. His card said, "Please put used batteries in the small bin beside the jar." Where should students put used batteries?|In the school bag.~In the bin beside the jar.~In the jar itself.~By the window.|1|原句 put used batteries in the small bin beside the jar 明确写了位置。beside the jar 修饰 bin。|定位动作 put 的宾语和地点，不要因 jar 出现两次就选罐子内部。',
 'c20_i5|短阅读辨时间更新|Read: The meeting was first planned for 2 p.m. The teacher moved it to 3 p.m. because the gym was busy. At what time will the meeting now begin?|At 3 p.m.~At 2 p.m.~At 1 p.m.~The time is unknown.|0|moved it to 3 p.m. 给了更改后的时间；now 问现行安排。|原先 2 p.m. 是容易误选的数字，不能跳过 moved it to。',
 'c19_i2|从上下文理解动作|Read: After she finished the poster, Lily rolled it up so it would fit in her bag. What did Lily do to the poster?|She cut it into pieces.~She forgot to make it.~She made it into a roll.~She put it flat on the floor.|2|rolled it up 表示把海报卷起来，so it would fit 指出卷的目的是装进包。|finished 表示此前已做完海报，与忘了做不符。',
 'c20_i6|用短文证据概括主旨|Read: A book swap saves money. It also helps readers find books they might not buy in a shop. Bring a book you have finished and choose another from the table. What is the main idea?|How to pay for a new book online.~How to keep all books at home.~Why tables in shops are expensive.~Why joining a book swap can help readers.|3|两条好处加一条参加方式，围绕 book swap 展开。D 同时说了活动和帮助读者的要点。|个别句子中的 money 或 table 不能脱离文章主对象。'
];

const geography = [
 '|纬度与南北方向|地理活动卡上，甲标在北纬20°、东经110°，乙标在北纬35°、东经110°。地图规定经线正方向向北。乙在甲的哪个方向？|正东~正北~西南~正南|1|两地经度相同，位于同一条经线上。北纬35°比北纬20°更向北，所以乙在甲的正北方向。|不能仅看数字大就判东。经度确定经线，纬度才指明沿经线的南北位置。',
 '|本初子午线与东西经|海图标记 F 位于北纬40°、东经8°，G 位于北纬40°、东经2°。两点在同一条纬线，沿较短的纬线弧从 G 到 F，方向是什么？|向北~向西~向东~向南|2|同为东经且没有跨越180°，沿较短弧从东经2°到东经8°，经度向东方增大，方向是向东。|纬度相同不能说向北。东西方向要先判断跨不跨180°。',
 '|经纬网定位南半球|野外记录卡写“23°S，46°W”。只依据纬度标记，可确定记录点位于哪个半球？|南半球~北半球~北、南半球交界~只可判断处在西半球|0|S 在纬度后表示南纬。南纬在赤道以南，因此一定在南半球。|W 属于经度标记，不用来判南北半球。23°S 不是赤道。',
 '|比例尺换算|一份纸质校园周边地图注明比例尺 1∶10000。直路在图上量得3厘米。它的实地直线距离是多少？|30米~3000米~10000米~300米|3|比例尺表示图上1厘米对应实地10000厘米，即100米。图上3厘米对应300米。|不能直接把实地的30000厘米写成30000米。厘米除以100才是米。',
 '|比例尺与详略|一张公园平面图为 1∶5000，一张同幅面的区划图为 1∶100000。条件相近时，哪一张更适合表示步道上的长椅位置？|区划图，因为分母更大~公园图，因为比例尺较大~二者必定一样~无法比较，因为纸一样大|1|1/5000 大于 1/100000。相同图幅时，比例尺较大的图覆盖实地较小，可以把近处设施画得更详细。|比例尺大小比较的是比值，分母大不代表比例尺大。',
 '|地图方向标|活动图在右上角用指向标明确给出图上向上的方向为北。出发点在图中央，观测站在出发点左边，二者横向排在同一高度。观测站在出发点的哪个方向？|正北~东北~正西~西南|2|由指向标定上北、下南，随之可得左西、右东。同一高度说明没有北方或南方分量，图左为正西。|有指向标先按标定方向判断；本题不是所有地图都默认上北。',
 '|海拔与相对高度|中考读图训练中，山顶海拔580米，路线起点的海拔为220米。起点与山顶的相对高度是多少？|360米~800米~580米~220米|0|相对高度为两个地点的海拔差。580−220=360米。|海拔580米是山顶到海拔基准面的高度，不是相对于起点的高度。',
 '|等高线疏密与坡度|同一张等高距固定的山区地图上，甲坡等高线间距小，乙坡相邻等高线间距大。比较两坡坡度，哪个说法正确？|甲坡缓，乙坡陡~两坡都不能比较~等高线疏密只表示雨量~甲坡较陡，乙坡较缓|3|同图等高距一致，等高线疏密表示等量高度变化所需的水平距离。水平距离短的甲坡坡度较陡。|只有图幅比例尺、等高距可比较时，才能用这一办法直接比坡度；本题给了同一图。',
 '|地表水沿坡流向|一条小溪沿连续下坡的河床从 A 处流向 B 处，A 海拔340米，B 海拔230米。C 处海拔400米、与河床不连通。下列判断正确的是？|水应由 B 倒流上 A~溪水沿河床由 A 向 B 流~只看 C 的海拔高，溪水必先流向 C~溪水一定横跨断开的山体流向 C|1|在题设河床连续下坡且没有外部施压时，水沿连通沟道从高处流向低处，A 高于 B。|不能忽略沟道连通条件，把邻近高点的高程当成河流必经路线。',
 '|等高线识别山脊|一组弯曲的等高线从高处向低处凸出，凸出部分两侧地面都逐渐降低。该地形部位通常属于哪一类？|山谷~河口三角洲~山脊~海沟|2|在给定条件下，弯向低海拔的一侧形成分水凸起，两侧低，符合山脊。|山谷的等高线通常向较高海拔凸；应先看标注数值递增方向，再判凸出位置。',
 '|天气与气候的时间尺度|日记写“今天午后突降雷雨”。多年记录写“某地夏季常温暖多雨”。哪一条描述该地气候特征？|多年记录的夏季特征~当天午后的雷雨~两条都只描述一次天气~两条都只讲一个时刻|0|气候概括长时期的常见天气特征。多年夏季一般温暖多雨属于气候，某天雷雨是短时天气。|不要按“降水”这个词判断，应看描述覆盖的时间尺度。',
 '|年降水量读简单表|观测站报告全年只有四个季节的累计降水量，依次为40毫米、260毫米、120毫米、30毫米，统计口径一致。全年累计降水量是多少？|420毫米~400毫米~490毫米~450毫米|3|全年总量是四季累计量相加：40+260+120+30=450毫米。|不能只把春夏秋相加，也不要把四季平均量当作全年总量。',
 '|地球运动与昼夜交替|一束平行光照向球形地球模型，光线方向与地轴垂直。模型绕地轴缓慢转动，始终有半面受光。赤道上一个地点依次经过照明区和暗区的直接原因是什么？|地球公转沿轨道一周~地球自转~月亮绕地球转~模型外的灯只能早上开启|1|模型绕地轴自转，赤道上固定的位置随地球从面光侧转到背光侧。对应地球上通常的昼夜交替。|地球公转与季节和昼长的年内变化相关，不能当成一次昼夜交替的直接原因。',
 '|日照时差入门|不讨论行政时区。假定甲乙同纬度，甲在东经105°，乙在东经120°。晴朗的一天，两地的当地太阳正午哪个更早到来？|甲较早~同时到来~乙较早~不由经度决定|2|地球自西向东自转，同一区域较东地点在一天中较早进入太阳过当地子午线的状态。乙更靠东。|太阳正午与钟表统一时区是两码事。本题比较当地太阳时，不用北京时间倒推。',
 '|南北半球季节对照|纪录片对照两处温带学校。北半球 A 校正值当地夏季，南半球 B 校位于相近的绝对纬度。就常规季节而言，B 校此时最可能处在哪个季节？|冬季~夏季~必定同 A 校~两校所在半球对季节没有影响|0|地轴倾斜并随地球公转，使南北半球季节大体相反。北半球夏季时，南半球通常为冬季。|不能将局部某一天冷暖当成季节。比较的是温带常规季节，不要求两个城市的气温刚好相反。',
 '|河流与流域|资料图说明支流 P 汇入干流；山脊另一侧的小溪 Q 流向别的水系。题目把最终汇入这条干流的集水范围叫作该干流的流域。P 与 Q 哪一条属于该流域？|P 和 Q 都必定属于~两条都不属于~只有 Q 属于~只有 P 属于|3|流域按水最终汇入哪里来划分。P 汇入题给干流，Q 越过山脊另一侧流向别的水系。|不同支流是否同属流域取决于汇入关系，不看两条小溪在示意图上靠不靠近。',
 '|经纬网和海陆位置|某港口在大陆东岸，地图给出海洋位于港口正东，内陆山脉位于港口正西。船只从港口向海洋近岸测线出发的总体方向是什么？|向西~向东~向北~向南|1|由题干明确海洋在正东，港外近岸测线在海洋侧，方向向东。|不需要知道具体港口名字。先抓相对方位，再判断从何处向何处移动。',
 '|地图数据与实地调查|项目组要比较一条城市街道左右步道的遮阴状况。哪一种采样方法最能避免太阳高度和天气干扰？|左侧夏天晴天下午测，右侧冬天阴天测~左侧测温，右侧只数店铺，不记录遮阴~在同一天相近时段、相似云量下用同一方法记录两侧同长度步道的遮阴比例~只询问一位居民个人偏好|2|要比较街道两侧，尽量保持太阳位置、云量、采样长度和测量方法一致，只改观测侧。|两次采样条件差异大时，结果不能用于判断遮阴位置本身带来的差别。',
 '|地区资源与可持续利用|海岛居民点夏季用水增加，水库降水补给同期减少。以下哪项安排最有利于降低生活用水压力且可以快速实施？|查找漏损并推广节水器具与分时用水管理~加快把可用淡水未经处理排入海洋~取消统计所有居民用水~让所有人在同一小时集中取水|0|家庭及管网减少损耗能直接降低需求，分时管理还可减小同时用水的峰值。|水源不足时既可看供给也可看需求，但无计划排水或集中取水会加重压力。',
 '|观察样本与归纳|学校分别在有树荫和无遮挡路面记录午后温度。一次观测树荫处较低。为了支持“同等天气条件下树荫路面通常较凉”，最合适的下一步是什么？|直接据一次观测推广到全国所有地区~把温度计改放水箱内，不再比路面~把两个记录中的较低值都删除~在同一时段用同仪器对多个成对样点和多个晴天重复测量温度|3|成对样点控制环境差异，多地点、多天重复测量能降低偶然现象的影响。结论仍应带“同等天气条件”的限定。|先比较配对条件，别把一次调查或局地区域特性扩大成任何天气下的必然规律。'
];

const split=(rows,subject)=>rows.map((row,index)=>{
 const cols=row.split('|');
 if(cols.length!==7)throw Error('invalid prerequisite columns '+subject+': '+(index+1));
 const [node,topic,stem,options,correct,proof,trap]=cols;
 return {subject,stage:'junior',nodeId:node&&'junior_'+subject+'_'+node,topic,stem,
  options:options.split('~'),answerIndex:Number(correct),proof,trap};
});
export const juniorPrerequisites=[...split(english,'en'),...split(geography,'geo')];

