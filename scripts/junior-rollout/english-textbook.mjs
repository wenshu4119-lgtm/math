// Page values are printed pages in the end-of-book vocabulary lists, checked
// against the corresponding People’s Education Press electronic editions.
const books = {
  '7a': ['七年级上册', '33f98190-ed21-f303-9657-d29d792f27a9'],
  '7b': ['七年级下册', '5f12c902-f141-4ae2-9dcb-e2c504a7783b'],
  '9a': ['九年级上册', '7055a895-2dbd-8b3d-4988-6c357fe5dae1']
};

const raw = `
classmate|n.|同班同学|classmates 同班同学们；class 班级|teammate 是队友，不一定同班|7a|106
mistake|n.|错误；失误|mistakes；mistaken 弄错的|fault 侧重过失责任；make a mistake 犯错|7a|107
same|adj.|相同的|the same as 和……一样|similar 是相似，不必完全一致|7a|107
different|adj.|不同的|difference 差异；differ 不同|different from，不用 different as|7a|107
need|v./n.|需要|needed；needs；in need 有困难|want 表想要；need 强调需要|7a|107
together|adv.|一同；共同|work together 合作；get together 相聚|altogether 是总共或完全，不是一起|7a|107
important|adj.|重要的|importance 重要性；unimportant 不重要的|important 与 necessary 不总等同；后者强调不可少|7a|108
change|v./n.|改变；变化|changed；changing；changeable 易变的|exchange 强调相互交换|7a|108
notice|n./v.|通知；注意到|noticed；noticeable 显眼的|notice 作动词是注意到；observe 常指有意识观察|7a|108
club|n.|社团；俱乐部|clubs；club member 社团成员|team 是共同完成任务的队，不一定是社团|7a|109
problem|n.|问题；难题|problems；problem-solving 解决问题的|question 不一定是难题；问题请用 solve a problem|7a|109
remember|v.|记住；回想|remembered；remembrance 回忆|remember doing 记得做过；remember to do 记得要做|7a|109
reason|n.|原因；理由|reasonable 合理的；reasoning 推理|result 表结果而非理由|7a|109
send|v.|送出；发送|sent；sender 发送者|receive 指接收，动作方向相反|7a|109
join|v.|参加；加入|joined；join in 参与某活动|join a club 加入社团；attend a meeting 出席会议|7a|110
choose|v.|选择|chose；chosen；choice 选择|choose 是动词，choice 是名词|7a|110
ability|n.|能力|able 有能力的；abilities 多种能力|skill 是具体习得的技能，ability 概念较广|7a|110
collect|v.|收集；集中|collected；collection 收藏品；collector 收藏者|pick up 可能只拾起一件，collect 指有目的收集|7a|110
even|adv.|甚至|even if 即使；even more 更加|ever 常用于是否曾经，不等于 even|7a|110
mind|n./v.|头脑；介意|minds；mindful 留心的|mind doing 介意做，不用 mind to do 表此义|7a|110
example|n.|例子；示例|examples；for example 例如|example 说明某点；sample 可指具体样本|7a|111
finish|v.|完成；结束|finished；finishing|finish doing，注意与 end 的搭配不同|7a|111
list|n./v.|清单；列出|listed；listing；lists|list 列出条目，describe 还需具体描述|7a|111
meet|v.|见面；遇到|met；meeting 会议|meet 指当面遇见，see 可指看见而不交谈|7a|119
time|n.|时间；次数|times；timing 时机|time 时间不可数，次数通常可数|7a|119
people|n.|人们|person 一个人；people 复数|表示多人用 many people，而非 many person|7a|119
find|v.|找到；发现|found；finding 发现的结果|find 指找到，look for 指寻找动作|7a|120
put|v.|放；放置|put 原形及过去式；putting|put 放置；wear 表持续穿戴|7a|120
keep|v.|保持；保留|kept；keeper 保管者|keep doing 持续做；keep from doing 阻止做|7a|120
make|v.|制作；使成为|made；making；maker 制作者|make sth 制作某物；do a task 完成任务|7a|121
last|adj./v.|最后的；持续|lasted；lasting 持久的|latest 表最新；last 在时间语境里还可指上一个|7a|121
small|adj.|小的；规模不大的|smaller；smallest|little 有时带亲昵色彩；small 多述尺度|7a|121
read|v.|阅读|read /red/ 过去式；reader 读者|look at 只是看，read 读懂文字|7a|122
place|n./v.|地方；放置|places；placement 放置|place 地点一般概念；position 侧重具体位置|7a|122
after|prep./conj.|在……之后|afterwards 后来；after class 课后|after 可带过去时点；in ten minutes 常表示从现在起十分钟后|7a|122
help|v./n.|帮助|helpful 有帮助的；helpless 无助的|help sb do 可省 to；help with sth 后接名词|7a|123
think|v.|思考；认为|thought；thinking 思考|think of 想起；think over 仔细考虑|7a|123
tell|v.|告诉；叙述|told；teller 讲述者|tell sb sth；say sth to sb，不混搭|7a|123
library|n.|图书馆|libraries；librarian 图书管理员|library 借书；bookshop 买书|7a|123
clean|adj./v.|干净的；清洁|cleaned；cleaner 清洁员|clean 去掉污垢；clear 可指移去杂物或清楚|7a|123
idea|n.|主意；想法|ideas；ideal 理想的|idea 可只是想法，plan 含计划安排|7a|124
write|v.|写|wrote；written；writer 作家|write 写，与 right 正确的同音|7a|124
share|v.|分享；共用|shared；sharing；shareable 可分享的|share with sb；divide into 是划分成若干部分|7a|124
before|prep./conj.|在……以前|beforehand 预先；before class 上课前|ago 表距现在过去多久，before 需要参照点或泛指以前|7a|124
early|adj./adv.|早的；提前|earlier；earliest|early 提前；late 迟，later 后来|7a|124
work|v./n.|工作；起作用|worked；worker 工作者|work 多为不可数；job 通常可数|7a|124
learn|v.|学习；得知|learned/learnt；learner 学习者|study 侧重持续研学，learn 可指获得知识技能|7a|124
use|v./n.|使用；用途|used；useful 有用的；useless 无用的|used to do 曾经；be used to doing 习惯做|7a|124
take|v.|拿；取；带走|took；taken；taking|take 向远处带走；bring 向说话或目标处带来|7a|124
give|v.|给；送|gave；given；giving|give sb sth 或 give sth to sb|7a|124
ask|v.|询问；请求|asked；asking；ask for 请求|ask sb a question；question 需作名词时不可同 ask 直接对换|7a|125
door|n.|门|doors；doorway 门口|door 是门扇或入口；gate 常指围墙大门|7a|125
minute|n.|分钟|minutes；minute hand 分针|minute 较 hour 短；moment 指片刻|7a|125
lesson|n.|一课；教训|lessons；learn a lesson 吸取教训|lesson 可指一节；class 常指上课时段或班级|7a|125
first|num./adv.|第一；首先|firstly 首先；first-time 首次的|first 起首；at first 起初，暗示后来可能变化|7a|126
person|n.|个人|persons/people；personal 个人的|person 单个可数；people 多人|7b|98
leave|v.|离开；留下|left；leaving|leave for 动身去；leave sth behind 把某物留下|7b|98
arrive|v.|到达|arrived；arrival 到达|arrive at 小地点，arrive in 较大地点；reach 直接带宾语|7b|98
build|v.|建；建立|built；building 建筑物；builder 建造者|build 重视逐步搭建；made of 强调成品材料|7b|98
better|adj./adv.|更好；更好的|good/well；best 最好|better 为比较级，前面不能直接加 more|7b|98
excuse|v./n.|原谅；借口|excused；excuse me 劳驾|excuse 可为借口，reason 不一定是托词|7b|99
practice|n.|练习；实践|practise (英式动词)；practiced (美式)|英式 practice 名词、practise 动词；美式 practice 可兼两用|7b|99
team|n.|队；组|teams；teammate 队友；teamwork 协作|team 强调共同目标；group 是一般的一组|7b|99
goal|n.|目标；目的|goals；goalkeeper 守门员|goal 强调结果；method 指方法|7b|99
group|n./v.|组；分组|groups；grouping 分组|group 是一般集合；team 往往有共同任务|7b|99
enough|adj./adv.|足够的；足够地|enough time；well enough|enough + 名词；形容词 + enough|7b|100
improve|v.|改进；改善|improved；improvement 改进|develop 可从无到有；improve 在已有基础上变好|7b|100
hope|v./n.|希望|hopeful 有希望的；hoped|hope to do；wish sb to do，不用 hope sb to do|7b|101
drop|v./n.|落下；一滴|dropped；dropping|fall 常为不及物；drop 可以带宾语，意为使落下|7b|101
experience|n./v.|经历；经验|experienced 有经验的|具体经历可数；经验常不可数|7b|102
promise|v./n.|承诺；保证|promised；promising 有前途的|promise to do 是承诺做；agree to do 表同意做|7b|104
agree|v.|同意|agreed；agreement 协议|agree with 人或看法；agree on 事项；agree to 提议|7b|104
decide|v.|决定|decided；decision 决定|decide to do；choose 侧重从多个选项挑选|7b|104
carry|v.|搬运；携带|carried；carrier 搬运者|carry 不突出方向，bring 表带来，take 表带走|7b|107
follow|v.|跟随；遵循|followed；following 下列的|follow steps 遵循步骤；obey 常指服从规定|7b|108
rule|n.|规则|rules；ruler 尺子、统治者|rule 约束性规则；tip 通常是建议|7b|111
save|v.|节省；保存；救助|saved；saving 节省|save time 节省时间；spend time 花时间|7b|111
late|adj./adv.|迟的；迟地|later 后来；lately 近来；latest 最新|late 指(时间上)迟；lately 指近来|7b|115
bring|v.|带来|brought；bringing|bring 朝目标方向带来；take 朝另一处带走|7b|115
safe|adj.|安全的|safety 安全；safely 安全地；unsafe 不安全的|safe 形容；safety 是名词|7b|115
show|v./n.|展示；演出|showed；shown；showing|show 让人看到；tell 把信息说给他人|7b|115
again|adv.|再次|again and again 一再|again 重复；still 表持续|7b|116
move|v.|移；搬|moved；moving；movement 运动|move 指改变位置；remove 侧重移走、除去|7b|116
try|v./n.|尝试|tried；trying；tryout 试演|try doing 试用某办法；try to do 努力做成|7b|116
light|n./adj.|光；灯；轻的|lighting 照明；lighted/lit 点亮|light 与 night 只差首字母，light 可表灯光|7b|116
discussion|n.|讨论|discuss 讨论；discussions|discussion 可与 have a 搭配；discuss 通常直接带话题|9a|108
spread|n./v.|传播；散布|spread 原形及过去式；spreading|spread 侧重范围扩大；send 只是发给某人或某处|9a|108
method|n.|方法|methods；methodical 有条理的|method 常指系统步骤；way 范围较广|9a|110
discuss|v.|互相讨论|discussed；discussion 讨论|discuss the plan 直接跟宾语，不用 discuss about the plan|9a|111
`;

export const verifiedVocabulary = raw.trim().split('\n').map(line => {
  const [word,pos,meaning,wordFamily,confusable,book,page]=line.split('|');
  const [edition,uuid]=books[book];
  return { word,pos,meaning,wordFamily,confusable,
    textbookRef:`人教版《义务教育教科书 英语》${edition} P${page}（印刷页·册后词汇表）`,
    sourceUrl:`https://basic.smartedu.cn/tchMaterial/detail?catalogType=tchMaterial&contentId=${uuid}&contentType=assets_document&subCatalog=dzjc` };
});
