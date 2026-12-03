import { paper, cloze, reading, restoration, grammar, writing, supplement } from './english-format.mjs';

const n=3;
export const paper03=paper(n,'与同伴协作和识别信息',[
cloze(n,'The First Quiet Corner','目标是让缺少合适环境的人读书。旧方案忽略光线，后续通过访谈和晚间复查改变布局。',`
Our reading club hoped to [build/sell/close/lose/目标是设立阅读角，用 build] a quiet corner for people who did not have a place to [read/cook/drive/fly/reading club 指向阅读目标] at home.|读书社希望为家里没有阅读场所的人建安静角。|who 引限定定从；to read 作 place 的后置修饰。
At first we [chose/missed/forgot/filled/为阅读角选址，用 chose] a space behind a big shelf because a classmate said it was the [quietest/tallest/roundest/fastest/以噪声选择地点，比较安静程度] part of the room.|起初选大架背后的地方，同学说那里最安静。|because 说明选址理由；said 后接宾从。
Only one person used it that evening, and she had to [move/cry/rush/hide/文末挪到有灯处，move 表改变位置] because it was hard to see the page.|当晚仅来一人，因难看清书页而换了位置。
To understand the [problem/floor/season/gift/人少且阅读受限，需要诊断问题] better, the team asked visitors where they preferred to sit and what they [needed/washed/threw/lent/问为何不来且看不清，应询问实际需求].|为更好理解问题，小组问访客想坐哪、需要什么。
One student wanted more [light/music/sugar/money/读清文字需要光线] to read, while another needed a seat near the [door/star/train/boat/第二人想方便离开，需要靠出口].|一位要更多光看书，另一位要靠门就坐。
Instead of adding [chairs/bottles/stamps/shoes/要调座位布局而非再加椅子], we moved six seats and put a lamp on each [table/river/tree/bag/台灯要让读者使用，摆在桌上].|我们没有加椅，把六席挪动、桌桌放灯。
The next evening we kept a [list/coat/box/rope/记下人选的位置需清单] of the places people chose and [noticed/washed/missed/sold/观察后注意到人待更久，用 noticed] that they stayed longer.|次日晚记人选的位置，发现停留更久。
It was an important [lesson/wallet/ticket/shelf/上文提供一项可吸取的课或教训] for our team: a quiet place cannot [help/shake/shine/run/help 人解决实际阅读问题，其余不合语境] unless people can use it comfortably.|对小组是教训：安静处要人用着舒适方有益。`),
reading(n,2,'The First Job at the Museum','依叙事顺序区分新成员的旧想象、听取需求和修改导览图。',`
When Lin joined the museum club, she thought her job would be to show people the largest objects in the room.|林加入博物馆社团时，以为工作是展示厅内最大物件。|when 时间；thought 的宾从中 to show 作表语。
Her first job, however, was to stand near the door and help visitors choose a route map that met their needs.|不过首个任务是站门边，帮访客选合适导览图。|however 转折，that 定从限定 map。
One family could spend only thirty minutes there, so Lin gave them a map with three stops.|一家人只能待半小时，林给三站地图。
An older visitor needed a seat between stops, and Lin marked two places where people could rest quietly.|老人两站间要坐，林标两处可静休的位置。
She found that an object was important for different reasons to different people.|发现对不同人，重要原因各不相同。
She shared this idea with her team, and they added a place for notes to the back of each map.|同小组分享，于每张图背面加笔记栏。`, `
What did Lin think she would do at first?|Sell tickets.|Show the biggest objects.|Change the light.|Close the door.|B|首句 thought...show people the largest objects。
Where was her first job?|Near the door.|Behind a bus.|In the kitchen.|At the garden gate.|A|第二句 stand near the door。
Which map did she give the family?|A map with no rooms.|A map for tomorrow.|The route with three stops.|A longer city map.|C|第三句用可停留时长决定三站。
Why did she mark two quiet places?|To display objects.|To show exits for runners.|To finish a drawing.|To help an older visitor rest.|D|第四句老人 need a seat。
What did the team add to the maps?|A place for notes.|A new ticket price.|The student's age.|Five extra stops.|A|末句 notes on back。`),
reading(n,3,'A Bridge with a Clear Rule','纸桥载荷测试：材料相同仍需统一硬币位置，并且在指定的弯曲时点计数。',`
Before our class could choose one bridge for the school show, each team had to build a paper bridge and test it by the library door.|选展出的一座桥前，各队得制作并在馆门测试纸桥。|before 时间，had to 表要求，build 与 test 并列。
There was one rule: write down the number of coins the bridge carried before it first began to bend.|规则是记纸桥初开始弯曲前承币数。|the bridge carried 省关系代词的定从，before 明确测量截点。
Our teammate Hao put coins in the middle, and I watched for the first change in shape.|浩把币放中间，我观察最早形变。
Another group used the same paper but put the coins near one end of its bridge.|另一组用同纸却把币放一端附近。
When they tried our method, their result was better even though they had not made a new bridge.|改我们的办法后结果更好，尽管未重造桥。|when 时间；even though 让步；had not made 为过去完成否定。
We agreed to use the same coin position for every group in the final test.|同意终测各队统一放币位置。`, `
What did each group build?|A table.|A paper bridge.|A library door.|A school map.|B|首句 build a paper bridge。
What were students to count?|Coins carried before the bend.|Pages used by each team.|People visiting the show.|Holes in the floor.|A|第二句 number of coins...before it begins to bend。
Where did Hao put the coins?|On one end.|Under it.|In the middle.|On the floor.|C|第三句 in the middle。
What did the other group change when it tried Hao's way?|The material.|Its team name.|The paper colour.|The position of the coins.|D|第四句 near one end 和五句 our method 对照，改摆币位置。
Why do the groups agree on the same coin position?|It means they need not test.|It helps them compare results fairly.|It makes all bridges equal.|It saves the coins from the floor.|B|终测控制位置让其他条件相同。`),
reading(n,4,'Reading Buddies: Tuesday Plan','分清老生早到、新生带书、第一次会面、三周回访和缺席通知这五项活动要求。',`
If you are a first-year student who wants a reading buddy, put your name on the list in the library on Monday.|一年级想找阅读伙伴的同学请周一在图书馆清单签名。|if 条件；who 限定学生。
Older students who join the club should arrive ten minutes early to show new members a safe place to sit.|加入社团的高年级需提前十分钟，带新人去安全的座位。|who 修饰 Older students；两个不同用途的不定式。
Each pair will meet beside the main door at four on Tuesday for the first visit.|伙伴周二四点在主门旁首次会合。
Bring one book you can read aloud for a few minutes, but leave your food at home.|带一本可朗读几分钟的书，食物留家。
We will keep the same buddies for three weeks and then ask what helped them read more clearly.|保持同一搭档三周再询问何种方法让阅读更清楚。
If you cannot come, tell your class teacher before Tuesday lunch so that we can help your partner find another seat.|不能来请周二午饭前告知班主任，我们帮搭档另找座。|if 条件；so that 表目的。`, `
Who should sign on Monday?|Only teachers.|New students who want a reading buddy.|Only older students.|Anyone bringing food.|B|首句限定 first-year 及需要伙伴。
How early should older helpers arrive?|Ten minutes early.|One hour early.|One week early.|At four exactly.|A|第二句 ten minutes early。
Where will pairs first meet?|On the farm.|On the playground.|Beside the main door.|Inside an office.|C|第三句 beside the main door。
When will feedback be collected?|After one day.|After one lunch break.|After two weeks.|After three weeks.|D|第五句 for three weeks and then ask。
Who should an absent student inform?|The bus driver.|The class teacher.|An old visitor.|Nobody.|B|末句 tell your class teacher。`),
restoration(n,'A Safe Route on a Busy Day','五空对应初版、两组汇合的失败位置、共同约束、实际试走和后来交接。',`
Our group drew a map to show people how they could enter the book show without blocking the main door.|小组画图说明如何进书展而不堵主门。|to show 表目的；how 间接疑问；without 加动名词。
*At first we drew just one line, because we thought everyone would come from the library.|最开始以为都从馆来而只画一线。||At first 引初案，everyone 会被下文实际情况否定。
When the first bus arrived, people also came from the west gate, and the two groups met at a narrow place.|首车到后也有人从西门来，两组在窄处相碰。|when 时间，同时交代来源变化和问题场景。
*This was the place where our single line was not enough.|这个地方单线不足。||This 回指上句汇合窄口，where 限定 place。
We asked a teacher and used different colours for the two routes.|问老师后给两路标不同色。
*However, both routes still needed to leave enough room for a wheelchair.|不过两路线仍须留足轮椅空间。||both routes 与两色呼应；However 转入共同安全约束。
While the room was empty, we tried the route with a wide chair and noticed a safer entrance.|空场时用宽椅试路，找到更安全入口。
*After that check, our classmate moved the entrance sign nearer the wide part of the path.|检查后同学把入口牌挪到宽处。||That check 回指宽椅实测，入口修改回应安全通行。
We wrote the change on the back of the new map.|把改法记图背。
*The next team can use this note instead of making the same mistake.|下组可读这条说明，免重犯。||This note 回指新图背记录，完成反馈交接。`, 'The town museum first opened fifty years ago.', '馆龄与路线宽窄和入口更改没有上下文承接。'),
grammar(n,'The Empty Seat by the Window','观察新座位无人使用，再由阳光、爬楼休息需要和换位记录来找原因。',`
Two weeks ago we [put/put/two weeks ago 表一般过去，put 同形] a new seat by the library window, [but//座位安好与很少人使用正相反] almost nobody used it.|两周前馆窗旁装座却几乎没人用。|but 并列转折，ago 限定过去。
A classmate asked visitors [why//问原因，间接问句用 why] they did not sit there and [wrote/write/和 asked 并列的过去动作，用 wrote] down three replies.|同学问访客为什么不坐，记三条回复。|why 为询问内容，后用陈述语序。
Two visitors [said/say/已说过的事件用过去式 said] that the sun was too strong, while another person needed a place to [rest/rest/to 后用动词原形，rest 表休息].|两个说太阳太强，另一人需要休息地。|while 对照需要；that 宾从。
We [moved/move/叙述过去的移位，用 moved] the seat near the door rather than [buy/buy/与移动作为二选一行动，rather than 后 buy 原形] another one.|挪座到门边，而不再买一把。
The new place was [better/good/新旧位置比较，better] for the visitors, [and//连接同向的两个结果] someone used it the next day.|新处更好，次日有人使用。`),
writing(n,'Invite a New Reader','邀请信息须可执行，涵盖时间地点、要带什么和真实用途。',
'You are Yuan. Invite a classmate to a reading buddies project. Say when and where to meet, explain one thing to bring, and give one reason the project is useful.',`
Hi, I hope you can join our reading buddies project next Tuesday.|你好，希望你下周二参加阅读伙伴计划。
Please meet our team at four by the library door, where a classmate will give you a small route map.|请四点到馆门见小组，同学会给你路线图。|where 作非限定定从补充门口发生的动作。
Bring a short book that you can read aloud, because we will take turns sharing one page at a time.|带可朗读的短书，因为我们轮流逐页分享。|that 限定 book；because 根据信息给出目的。
If you find a word hard to say, your partner can help you find a better way to read the sentence.|如果某词难读，搭档能帮你找到较好的读句方法。|If 主句情态；find + 宾语 + 补足语。
Tell me before Monday afternoon if you would like to try it.|想试请周一下午前告诉我。`,['时间地点3分，带书及缘由2分，明确项目作用3分。','语气自然，时态和地点介词正确。','会面到准备再到益处有顺序。']),
supplement(n,8,'The Book Club Notice Mistake','现时通知更正，需要更准确地将时间、地点和可供交流的材料写给伙伴。',`
The notice near the door said five, but people who join today's book club should meet the team at four by the library shelf.|门旁通知说五点，今天参加的应四点在馆架边见小组。|but 连接旧新时间；who 定从限定参加者。
If a classmate has read the old notice, ask the classmate to write the new time on the list before leaving the lesson.|若同学读过旧通知，请他下课前把新时间写在表上。|if 条件；ask sb to do；before 加动名词。
Bring a book to share and keep the path clear for people leaving.|带共享书，给离开的同学留路。`, `
Which detail on the old notice is explicitly wrong?|The meeting time.|2|写会议时间或五点为旧时点均得2分。
Write a correction including the new time, place and what to bring.|We meet at four by the library shelf. Bring a book to share.|3|四点、馆架、共享书各1分。`),
supplement(n,9,'Changing a Table after the Trial','复述试用安排和评估条件，不能把还待检验的做法写成成功结论。',`
Lan: People think we should move the table, because it is hard to use when two classes arrive together.|兰：人们说应搬桌，因为两班一起到就很难用。|because 原因；when 指发生拥挤的条件。
Jing: We can try a smaller table by the same door if we keep enough room for people who need to turn there.|静：可在同一门试小桌，只要给需转身的人留足空间。|if 条件；who 限定转身的人。
Lan: I will write what happens before and after we change it.|兰：我写改前与改后的观察。
Jing: Ask a classmate to observe for ten minutes each time.|静：每次请一位同学观察十分钟。`, `
Why is the original table hard to use?|Two classes arrive together and there is little room.|2|同时到1分，空间不够1分。
Send a two-sentence plan naming the table, where to put it and what to check.|Try a smaller table by the same door. Watch the area before and after moving it.|3|小桌、同门、前后对照各1分。`)
]);
