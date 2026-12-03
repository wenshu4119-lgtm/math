import { en1, en3, english } from './languages-common.mjs';

const scanning = en1(63, 'Unit 5 · Reading and Thinking: Scan for Specific Information');
const gaps = en3(40, 'Unit 4 · Reading and Thinking: Sentence Completion');
const argument = en3(44, 'Unit 4 · Reading for Writing: Logical Transitions');
const vocabulary = {
  appreciation: ['appreciation', 'n. 欣赏；理解和重视', 'appreciate v. 欣赏；appreciative adj. 表示赞赏的', scanning],
  carve: ['carve', 'v. 刻画；雕刻', 'carving n. 雕刻；carver n. 雕刻者', scanning],
  symbol: ['symbol', 'n. 符号；象征', 'symbolise v. 象征；symbolic adj. 象征性的', scanning],
  survive: ['survive', 'v. 保存下来；幸存', 'survival n. 存续；survivor n. 幸存者', scanning],
  unify: ['unify', 'v. 使统一', 'unified adj. 统一的；unification n. 统一', scanning],
  explore: ['explore', 'v. 探索；探究', 'exploration n. 探索；explorer n. 探索者', gaps],
  determine: ['determined', 'adj. 下定决心的', 'determine v. 决定；determination n. 决心', gaps],
  discover: ['discover', 'v. 发现', 'discovery n. 发现；discoverer n. 发现者', gaps],
  transmit: ['transmit', 'v. 传送；传输', 'transmission n. 传送；transmitter n. 发射机', gaps],
  promote: ['promote', 'v. 促进；推广', 'promotion n. 促进、推广；promotional adj. 宣传的', argument],
  limited: ['limited', 'adj. 有限的', 'limit v. 限制 / n. 限度；limitation n. 局限', argument],
  analyse: ['analysis', 'n. 分析', 'analyse v. 分析；analytical adj. 善于分析的', argument],
  technology: ['technology', 'n. 技术', 'technological adj. 技术的；technologist n. 技术专家', argument]
};

function detail(difficulty, sentences, lex, syntax, ask, options, answer, reasoning, reasons) {
  return english({ id: 'c27_i1', difficulty, textbook: scanning, sentences, vocabulary: lex.map(key => vocabulary[key]), syntax, ask, options, answer, reasoning, reasons });
}

function logic(difficulty, sentences, mask, lex, syntax, options, answer, reasoning, reasons, textbook = gaps) {
  return english({ id: 'c28_i4', difficulty, textbook, context: '根据上下文的逻辑关系，选择一句话补全短文。',
    sentences, mask, vocabulary: lex.map(key => vocabulary[key]), syntax, ask: 'Which sentence best fits the gap?', options, answer, reasoning, reasons, type: '选择' });
}

export const english02 = [
  detail('中等', [
    ['The Riverside Museum runs two workshops on Saturday, one at 10:00 and the other at 14:30.', '河畔博物馆星期六开设两场工作坊，一场10点，一场14点30分。'],
    ['In the morning, beginners learn to carve a simple symbol into soft clay with a wooden tool.', '上午，初学者学习用木制工具在软陶上刻一个简单的符号。'],
    ['The afternoon class is a paper-printing workshop, although anyone who misses the morning can watch a carving demonstration in the hall after 15:00.', '下午那场是纸上印刷工作坊，不过错过上午活动的人都能在15点以后到大厅观看雕刻演示。'],
    ['Every visitor needs a ticket for a workshop, but no extra ticket is needed for the demonstration.', '参加工作坊的访客都需要门票，但看演示无需另购票。']
  ], ['carve', 'symbol'], [[2, 'The afternoon class is a paper-printing workshop.', 'although 引导让步从句；who misses the morning 修饰 anyone；after 15:00 修饰 watch', '区分 workshop 实操与 demonstration 观看，在 although 后寻找题目条件的替代途径']],
  'What can a visitor do to see carving without buying a workshop ticket?', ['Attend the 10:00 class.', 'Join the 14:30 class.', 'Watch in the hall after 15:00.', 'Use the tools in the hall before noon.'], 'C',
  '先定位 carving，再用 without buying 筛去两场工作坊。第三句交代大厅及时间，第四句说明演示不另收费。', ['10点是需票的实操课。', '14点30分学纸上印刷且需票。', '15点后大厅有雕刻演示，最后一句明说不需要额外门票。', '文中没有上午大厅工具实操。']),
  detail('中等', [
    ['To promote appreciation of local writing, the library has put photographs of old signs on display.', '为了增进人们对本地文字的欣赏，图书馆展出了老招牌的照片。'],
    ['If an original sign has survived, it stays with its owner; the project borrows only a photograph of it.', '如果某块原招牌保存至今，它仍留在所有者那里；项目只借用它的照片。'],
    ['Visitors who can name the street shown in a picture may add a note below it, while guesses about the age of the sign belong in a separate notebook.', '认得照片中街道的访客可以在照片下加注，而对招牌年代的猜测要写进另一本记录册。']
  ], ['appreciation', 'survive'], [[2, 'Visitors may add a note, while guesses belong in a separate notebook.', 'who can name…限定 Visitors；shown in a picture 后置修饰 the street；while 对比分处记录的两类信息', '区分图片下方的确定街名和另册里的年代猜测']],
  'Where should a visitor record a guess about how old a sign is?', ['Below the photograph.', 'On the original sign.', 'In the owner’s notebook.', 'In a separate notebook.'], 'D',
  'guess about how old a sign is 对应 guesses about the age of the sign。while 后的 separate notebook 是唯一提交处。', ['照片下方用于已知街名。', '实物留在所有者处。', '原主只保管招牌，记录册属于展览安排。', 'while 后半句直接指定另一本记录册。']),
  detail('中等', [
    ['A writing club unified the labels on its public map so that anyone could identify the same stops.', '一个写作社团统一了公开地图上的标签，让任何人都能辨认同一批地点。'],
    ['The printed map spells each stop using its official name, while the online version shows local nicknames when readers click on a stop.', '印刷地图用官方名称标示每一个地点；在线版在读者点击地点时显示当地俗名。'],
    ['Students who want to suggest a symbol for a new stop should use the online form on the map’s home page.', '想给新地点提议一个符号的学生，应使用地图首页的在线表单。']
  ], ['unify', 'symbol'], [[1, 'The printed map spells each stop, while the online version shows local nicknames.', 'using its official name 交代印刷版的标示方式；when readers click on a stop 说明俗名的显示条件', '同一对象在两种载体上的信息不能相混']],
  'What must a reader do to see a local nickname?', ['Click on a stop on the online map.', 'Submit a new symbol using the form.', 'Look up the official name on paper.', 'Ask the writing club to unify a label.'], 'A',
  '名词 nickname 可将定位限制在第二句的在线版，when 紧接着给出操作条件：点击地点。', ['点击在线版地点后显示当地俗名。', '在线表单用于提交新符号。', '印刷版标的是官方名。', '统一标签是社团已做的事，并非访客操作。']),
  detail('中等', [
    ['At the calligraphy fair, visitors receive a plain card and follow a guide to three tables to explore how forms of writing change.', '在书法展会上，访客领取一张空白卡，跟着导览员走访三张展桌，探索书写形态怎样变化。'],
    ['The first table shows how symbols are carved; the second gives each visitor a stamp representing an imagined place.', '第一桌演示如何雕刻符号；第二桌给每位访客盖一个代表虚构地名的章。'],
    ['At the last table, visitors may exchange the stamped card for a printed guide, or keep the card and download the same guide from a code beside the door.', '在最后一桌，访客可以用盖过章的卡片换取印刷指南，也可保留卡片，通过门边的码下载同一份指南。']
  ], ['symbol', 'carve'], [[2, 'Visitors may exchange the card or keep the card and download the guide.', 'stamped 是 card 的前置定语；from a code beside the door 说明获取渠道；beside the door 限定 code', 'or 分开两条路线，and 连接保留卡片时的两个动作']],
  'How can a visitor get the guide and still keep the card?', ['Show the stamp at the first table.', 'Ask the guide to print a second copy.', 'Scan the code beside the door.', 'Trade the card at the last table.'], 'C',
  '同时满足 get the guide 和 keep the card，要选末句 or 后的路径。代码是数字指南的下载入口。', ['第一桌只演示雕刻。', '没有请导览员加印的安排。', '用门边的码下载，卡继续留在手里。', '换纸质指南会失去卡片。']),
  detail('压轴', [
    ['To help a rare way of carving survive, the East Quay archive lends practice tools in two sessions.', '为使一种少见的雕刻方式延续下去，东码头档案馆分两场出借练习工具。'],
    ['Those who registered by Thursday can borrow tools on Friday, but anyone registering after Thursday may borrow only on Saturday.', '星期四及以前登记的人星期五可以借用工具，星期四之后登记的人只能在星期六借用。'],
    ['On Saturday, tools are collected before noon at the main desk unless a visitor has booked a five-minute introduction; in that case the instructor hands out the tools at the workshop door after the introduction.', '星期六中午前在总服务台取工具；但如果预约了五分钟入门讲解，就改由指导老师在讲解后到工作坊门口发放。'],
    ['All Saturday tools must be returned to the main desk no later than 16:00, wherever they were collected.', '星期六的工具不论在哪里领取，都必须最迟在16点归还总服务台。']
  ], ['carve', 'survive'], [[2, 'Tools are collected before noon at the main desk …; the instructor hands out the tools …', 'unless 条件引出例外；in that case 回指已预约入门讲解的情形；after the introduction 限定发放时点', '取用的例外条件不影响下一句的统一归还规则']],
  'Where should someone who registered on Friday and booked the introduction collect and return the tools?', ['Collect and return them at the main desk.', 'Collect and return them at the workshop door.', 'Collect them at the main desk and return them to the workshop door.', 'Collect them at the workshop door and return them to the main desk.'], 'D',
  '先用 registered on Friday 排除星期五借用，再确认周六领取例外。最后一句的 wherever they were collected 明说归还不受领取地点影响。', ['预约讲解改变领取地点。', '领取地点的例外不适用于归还。', '领取和归还的位置恰好颠倒。', '预约者在工作坊门口领取，所有周六工具归还总服务台。']),
  logic('中等', [
    ['At first the class agreed to transmit the garden readings to a public website every evening.', '全班最初同意每晚把花园观测数据传到一个公开网站。'],
    ['However, the signal in the garden proved too weak to send the files reliably.', '可是，花园里的信号经验证太弱，无法可靠地发出文件。'],
    ['To solve this problem, the students began saving the readings on a memory card and uploading them from the library.', '为解决这个问题，学生开始把数据存到存储卡中，再从图书馆上传。'],
    ['Visitors to the website still received a new set of readings each evening.', '网站访客每晚仍能收到一组新数据。']
  ], 1, ['transmit'], [[2, 'The students began saving the readings and uploading them.', 'To solve this problem 作目的状语；on a memory card 与 from the library 分别写存储介质和上传地点', 'this problem 指前句不能可靠发送，下一句 still 表明目标未变']],
  ['However, the signal in the garden proved too weak to send the files reliably.', 'As a result, the website was permanently closed before the first upload.', 'In the same way, the library also stopped storing visitors’ books.', 'For example, the readings were already online before anyone collected them.'], 'A',
  '前句给目标，后句以 this problem 引出解决方案。弱信号可解释从图书馆上传，也与末句“网站照常更新”同时成立。', ['However 把计划转到受阻的真实情况，提供 this problem 所指。', '网站永久关闭与最后仍更新冲突。', '停借走题，无从引出存储卡上传。', '未采集即已上线不能成为后文要解决的传输障碍。']),
  logic('中等', [
    ['The group had only one tablet and was determined to let every member practise analysing the measurements.', '小组只有一台平板，但决心让每名成员都能练习分析测量数据。'],
    ['Instead of having everyone crowd around the screen, the leader printed the graphs and gave each pair a copy.', '组长没有让所有人挤在屏幕前，而是印出图表，给每两人发一份。'],
    ['As a result, several pairs could compare the results at the same time.', '这样一来，几对同学能同时比较结果。'],
    ['The group used the tablet again only when it needed to submit its final report.', '小组只在需要提交最终报告时才再次使用平板。']
  ], 2, ['determine', 'analyse'], [[1, 'The leader printed the graphs and gave each pair a copy.', 'Instead of + -ing 对比被弃用的操作；gave 后 each pair 是间宾，a copy 是直宾', '找替代行为带来的直接结果，避免把时间先后当作因果']],
  ['As a result, several pairs could compare the results at the same time.', 'By contrast, nobody was allowed to look at the graphs.', 'In addition, the tablet was lent to each pair for the whole period.', 'For instance, the report was submitted before the pairs saw any results.'], 'A',
  '打印多份把一屏变成多组并行，As a result 正好把纸质分发与同时比较连起来。', ['每对各有纸本，因此可并行比较。', '图表已发给每对，不能推出禁止查看。', '只有一台平板且留到提交时才再用。', '先交后看与分析再提交的行文不合。'], argument),
  logic('中等', [
    ['Early drawings led volunteers to expect three paths to the observation point.', '早期图纸让志愿者以为有三条路通往观察点。'],
    ['When they explored the site, they could discover only two paths, both on the west side.', '他们实地查看时，只找到两条路，都在西侧。'],
    ['The eastern line on the drawings, it turned out, represented a narrow stream rather than a path.', '原来，图纸东边那条线代表一条窄溪，而非道路。'],
    ['The group therefore added a water symbol to the new map to prevent the same mistake.', '因此，小组给新地图加了一个水域符号，防止同一错误再发生。']
  ], 2, ['explore', 'discover', 'symbol'], [[2, 'The eastern line represented a narrow stream.', 'on the drawings 修饰 line；it turned out 为插入语；rather than a path 排除原解释', '插入语提示核验后改判，后文 therefore 的依据是原图线条易误识']],
  ['The eastern line on the drawings, it turned out, represented a narrow stream rather than a path.', 'As a result, volunteers still used three routes from the west side.', 'Similarly, the new map removed every mark for water.', 'The detail that mattered most was the date written below the title.'], 'A',
  '空前给出“三条预期对两条实见”的差额，空后用水域符号防错。缺失句须解释原图为什么多算一条路，并引入水域。', ['把第三条线解释为窄溪，承前启后。', '实地只找到两条且均在西，不存在三条西路。', '后文明确新增水域符号。', '日期不能解释为什么加水域标志。']),
  logic('中等', [
    ['The committee hoped that new technology would promote participation at the exhibition.', '委员会希望通过新技术提升展览的参与度。'],
    ['Visitors could follow an interactive tour on their phones, but some groups had limited access to mobile data.', '访客可以用手机跟随互动导览，但有些团体的移动数据接入有限。'],
    ['To make sure those groups could follow the tour as well, volunteers placed a set of printed maps beside the entrance.', '为确保这些团体也能跟随导览，志愿者在入口摆放了一套印刷地图。'],
    ['The two versions used the same stop numbers, so mixed groups could stay together.', '两个版本使用相同的展点编号，因此使用不同版本的人也能一起参观。']
  ], 2, ['technology', 'promote', 'limited'], [[2, 'Volunteers placed a set of printed maps.', 'To make sure… 为目的；those groups 回指数据接入有限的团体；beside the entrance 给出取用位置', 'as well 表示让前述有障碍的群体也能参与，和 two versions 共同锁定纸质补充']],
  ['Consequently, all visitors were asked to pay for extra mobile data.', 'To make sure those groups could follow the tour as well, volunteers placed a set of printed maps beside the entrance.', 'For this reason, the committee removed all stop numbers from the exhibition.', 'On the other hand, the organisers replaced the phones with faster phones for one group only.'], 'B',
  '空前指出手机路线的接入限制，空后称 two versions，缺句必须引出手机版以外的等效途径。', ['让所有人付费不等于出现第二套导览版本。', '印刷版补足接入限制，也恰好是第二版本。', '删除编号与最后一句的共同编号冲突。', '换手机不直接解决移动数据缺失，也仍是同一个版本。'], argument),
  logic('压轴', [
    ['A class tested whether pictures from two sites could help it discover which shoreline had changed more quickly.', '一个班级检验两处地点的照片能否帮助判断哪一段海岸变化得更快。'],
    ['Its first analysis pointed to the northern site, because the edge of the beach lay farther from a path in the second picture.', '第一次分析指向北侧地点，因为第二张照片中沙滩边缘离小路更远。'],
    ['Yet the two northern pictures had been taken at different heights, so the apparent shift was not enough to establish a rate of change.', '然而，北侧两张照片是在不同高度拍摄的，所以表面上的位移还不足以确定变化速度。'],
    ['The class therefore repeated its measurements using pictures taken from the same height before drawing a conclusion.', '因此，全班用从同一高度拍摄的照片重新测量，再下结论。']
  ], 2, ['analyse', 'discover'], [[2, 'The two northern pictures had been taken at different heights, so the apparent shift was not enough.', 'to establish a rate of change 补充 enough 的判据；so 引出证据不足，Yet 则对前句初步判断构成转折', '识别判断、证据缺陷和控制变量后的复核这三个层次']],
  ['Thus the first comparison gave a final answer about both sites.', 'Yet the two northern pictures had been taken at different heights, so the apparent shift was not enough to establish a rate of change.', 'In particular, the students decided that all pictures should be taken at different heights.', 'Nevertheless, the pictures were clear enough to show the names of the two paths.'], 'B',
  '缺句不能重复或确认北侧结论，必须说明为什么末句要控制同一高度再测。不同高度引入拍摄条件差异，使表观位移不能单独证明速率。', ['声称已有最终答案与末句的复测矛盾。', '先用 Yet 转折，再说缺陷不足以支持速率，精确引出同高复测。', '提倡不同高度与实际控制方法相反。', '路径名称可见并不解释为何需要同高照片。'], argument)
];
