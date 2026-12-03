import { paper, cloze, reading, restoration, grammar, writing, supplement } from './english-format.mjs';

const n = 7;
export const paper07 = paper(n, '公共提示、记录核对与改进办法', [
  cloze(n, 'A Small Repair Kit', '以共享修补盒为主线，把起初的借出和未归还、两种原因及记录办法按时间串联。正确答案须同时符合局部词义和后续因果。', `
Our school club decided to [make/hide/empty/carry/make a kit 指从材料制作盒子，后文确实装入工具] a small kit for people who needed to repair the covers of their books.|学校社团决定做个小修补盒，给需要修书皮的人用。|decide to do 表决定；who 从句限定需要服务的 people。
Each classmate could [take/sell/draw/forget/从共享盒暂取物，用 take；后文回盒说明不是交易] one tool at a time and put it back in the same place after use.|每名同学一次可取用一件工具，用后放回原处。|could 后接两组并列动词；at a time 限定一次数量。
On Tuesday we [noticed/denied/threw/planned/在库存中发现不同，用 noticed] that two tools were missing, even though the box was still [full/slow/quiet/heavy/仍有不少物件，full 描述盒内状态] of paper and tape.|周二我们发现少了两件工具，虽然盒里仍装着纸和胶带。|that 引宾语从句；even though 引让步。
I wanted to close the box, but my classmate said we should first [find/cut/drop/fold/find out 表弄清缘由] out why people had not [returned/chosen/bought/collected/物件消失需要查是否归还] the tools.|我想把盒收起来，同学却说应先查清为何没归还工具。|why 是间接疑问；had not returned 先于查明原因。
One student had left a tool in a [different/smaller/older/cleaner/不是原教室才找不到，different 表位置有变化] room because she forgot the box number.|一名同学忘记盒号，把工具留在另一间教室。|because 补充忘记与放错的因果关系。
Another needed the tool for a second day and had no [way/ticket/rule/tape/no way to leave a note 表没有给社团留言的途径] to leave a note for us.|另一名要再用一天，却没有办法给我们留条。|for a second day 表再用一天；不定式限定 way。
We put a short [list/floor/line/ticket/供登记物件和日期用的是清单] beside the box so that a learner could [write/send/read/draw/记录借用项目和时点用 write down] down a name, a tool and a return time.|我们在盒旁放了短清单，好登记姓名、工具和归还时间。|so that 引目的从句，could 后接短语 write down。
The next week we had [fewer/larger/longer/deeper/缺失物件可数，减少数量用 fewer] missing tools, and more people could [finish/move/repeat/close/完成修理任务与本段改进相符] their repairs before class.|下一周少丢了工具，多些人上课前就修好了书。|比较级分别描述丢失减少和完成任务人数增多。
Our club did not solve the problem by making a longer [rule/seat/tape/door/规则用于约束借用，和下句减少障碍构成对照].|社团解决问题靠的不是写更长的规定。|by doing 强调何种方式解决。
We changed the system so that it was [easier/louder/later/richer/easier to do 表归还过程更省事] for people to keep their [promise/drawing/lesson/wallet/keep a promise 表遵守借用归还的承诺].|我们调整了办法，让大家更容易按承诺归还。|it 为形式主语，to keep their promise 表真正内容。`),
  reading(n,2,'Notice for the Rain Garden Open Day','通知题需区分入口、两类到达时段、条件变化与安全关闭范围。熟悉的活动并不代表上一期的规则仍有效。', `
Our science club will hold an open day in the small rain garden behind the town library on Saturday.|科学社将在周六开放镇图书馆后的小雨水花园。|will hold 表将来安排，behind the town library 限定地点。
There is only one safe entrance, and people who arrive by the front door should follow the blue signs round the building.|安全入口只有一个，从正门到的人要沿蓝牌绕过建筑。|who 定从限定正门来的访客，should 后接行动。
The first tour starts at nine fifteen; eleven students have already joined it, so there are only four places left.|第一场九点十五开始，已有十一位学生报名，只余四席。|have joined 表已完成且影响当前名额；left 作后置定语。
Families with small children may choose the shorter tour at ten thirty, when a classmate will show them the lower path.|带小孩的家庭可选十点半的短场，届时同班同学会带他们走较低的路。|when 引非限定时间定从，补充所选时段的信息。
If a heavy rain closes the lower path, the second tour will start in the club room instead, where it is possible to see a small model.|如大雨导致较低道路关闭，第二场改在社团室开始，可在那里看模型。|if 引变更条件，where 说明替代地点的活动。
Visitors who need a dry place to leave a bag should ask at the library desk before they follow the signs outside.|需找干燥处放包的人应在出门前先询问图书馆服务台。|who 限定对象，before 表先后顺序。
We will ask each group to write down one thing it learned; the notes will help us improve the next open day.|每组写下一条所学，记录有助改进下一期。|定从 it learned 省略关系代词。`, `
What should a visitor at the library's front door do first to get to the garden?|Ask a child to show the lower path.|Go straight through the library's reading room.|Follow the blue signs round the building.|Take the tour guide's place.|C|第二句给出正门访客须执行的路线，不混同第二场的较低路径。
How many places are there in the first tour in total?|Four.|Eleven.|Fifteen.|Twenty-six.|C|已报名11席，剩4席，合计15席。
Which tour is suggested for a family with small children?|The tour at ten thirty.|The tour at nine fifteen.|A private tour in the evening.|The trip to the library desk.|A|第四句直接定位带小孩的家庭与十点半短场。
What will happen if heavy rain closes the lower path?|The guides will enter through the front door only.|The model will be moved outside.|The first tour will start two hours later.|The second tour will start in the club room.|D|条件句只修改第二场的起点。
Why are visitors asked to leave a note about what they learned?|To book a place on a later tour.|To help improve the next open day.|To show they have paid.|To remind families to take a bag.|B|末句明确笔记用于改进下次活动。`),
  reading(n,3,'Colours Are Not Enough','先看校展标牌识别不清的成因，再定位两阶段试读结果并判断怎样对照更可信。', `
When we made a map for the school art show, our group used green for pictures and red for models.|制作校艺展地图时，小组用绿表示画作、红表示模型。|when 引时间从句；used A for B 表用 A 代表 B。
We thought the different colours would be easy to notice, so we put no words next to the circles on the map.|不同色看起来容易认，我们便没在图上圆点旁写字。|thought 带宾语从句；so 引结果。
Before the show opened, a classmate who had difficulty telling some colours apart tried our map and went to the wrong room.|开幕前，一位较难区分某些颜色的同学试用后走错了房间。|定从 who 限定同学，and 并列过去时动作。
At first someone suggested choosing brighter colours, but she told us that on a black-and-white copy the same problem would remain.|有人建议换更亮的色，但她指出黑白复印后问题仍在。|but 转折，引出描色无法覆盖的另一种场景。
Our team decided to keep the colours and write short names, and a second classmate could use the new map without asking for help.|小组保留颜色并加短名，第二名同学无须求助就能用图。|decided to 后并列 keep 与 write；without doing。
We recorded each trial, although two people were not enough to prove that the map would work for everyone.|我们记下试读，虽然两个人仍不足以证明地图人人都能用。|although 引让步，that 引 prove 的内容。
The map now has a place for notes so that visitors can tell us which marks still need to change.|图上增留言处，让访客指出仍要改的标记。|so that 引目的，which marks 作间接问句。`, `
What did the group's original map use to show pictures?|Room names.|Green circles.|Red circles.|Letters near the door.|B|首两句合看：绿代表画作，地图用有色圆点。
Why did the first classmate visit the wrong room?|The show started earlier than expected.|She was not given any map.|She could not distinguish some of the map's colours easily.|She wanted to see the models first.|C|第三句把难辨颜色和走错房间连起来。
What drawback of using brighter colours did she explain?|New colours would be more expensive.|The names would become too long.|A copy without colour would still be difficult to read.|Models would need their own building.|C|第四句指向黑白复印件仍无法依靠色彩。
How was the design improved?|Short names were added and colours were kept.|All the circles were removed.|Short names were used in place of the room map.|The team gave everyone a different guide.|A|第五句 keep the colours and write short names。
What lesson does the text best support?|Test a sign under different user conditions before making broad claims.|Making signs bright is the only way to help visitors.|One successful user proves a guide works for everyone.|Try to avoid taking any notes during a trial.|A|两类阅读限制加结尾继续征集反馈，共同支持多场景试读。`),
  reading(n,4,'What Did the Paper Count Really Show?', '同一次统计可能包含重复报数。先明确统计对象，再计算独立纸张，最后区分可观察变化与因果证明。', `
Our class started a project to save paper because we noticed large piles beside the classroom printer.|班级看到打印机旁高高的纸堆，便开始节约用纸项目。|because 给出做项目的起因；beside 限定所见位置。
The first report showed sixty sheets in one morning, but our teacher asked whether each group had used the same way to count.|首份报告显示一早六十张，老师询问各组计数方法是否一致。|whether 引间接问句；过去完成时 had used 先于老师询问。
It turned out that two teams both counted the same twenty sheets after the top tray was moved from one table to another.|原来上面的托盘挪桌后，两队把同二十张都算了一次。|that 从句给出发现内容，after 内用了被动。
We made a list of the separate trays and asked one person to write a mark beside each tray after counting it.|我们列各托盘，让一人每数完一个便在它旁边标记。|ask sb to do；after counting 动名词时间结构。
The next morning the total was thirty-five sheets, and the record showed which trays had already been counted.|次日早上总数三十五张，记录能显示哪些托盘已数过。|which 引间接问句，had been counted 为过去完成时被动。
My classmate wanted to call it a twenty-five-sheet saving, but the corrected number for the first morning was forty.|同学想说节纸二十五张，可第一早修正后其实是四十张。|but 反转错误的计算起点。
We did use fewer sheets on the second day, but the two mornings had different printing tasks, so we needed more days of data.|次日确实少，但两天的打印任务不同，因此还需更多天的数据。|did 强调确实；but 与 so 分别限定结论和引出后续。`, `
Why did the class start this project?|To sell old printers.|To reduce paper use.|To move tables together.|To learn how to repair computers.|B|首句 save paper 是可引用的项目目的。
What was the problem with the sixty-sheet result?|The projector used the wrong units.|One group forgot a whole classroom.|The teams wrote down the same number at the wrong time.|Twenty sheets were counted twice.|D|第三句明确同二十张被两队各数一次。
What is the corrected number for the first morning?|Twenty.|Thirty-five.|Forty.|Sixty.|C|60扣除额外重复计入的20得40，倒数第二句也直接给出。
How many fewer sheets were used on the second morning compared with the corrected first result?|Five.|Twenty.|Twenty-five.|Thirty-five.|A|用更正的40减次日35。
Why did the class need more days of records before deciding whether its plan worked?|The printer had stopped working.|The groups had used different printing tasks on the two mornings.|The list did not show where the trays were kept.|All the results were exactly the same.|B|末句指出不同打印任务破坏了因果比较。`),
  restoration(n,'Packing a Welcome Lunch','活动指导按备料、现场分区、反馈更正、冷藏与当日收尾推进。先定 Food 配料指向，再用 leftovers/that point 保证每处衔接唯一。', `
Our club planned a welcome lunch, which had to offer a clear choice to people who could not eat certain foods.|社团策划迎新午餐，须让有饮食禁忌者明确选择。|which 非限定定从补充活动要求，who 限定供餐对象。
*Before opening the hall, we asked each group to write down what was in its dishes.|开门前请各组写下自己菜品的配料。||Before 定位开门以前，“what was in”恰好为下一行 ingredient lists 引入已准备资料。
Two of those ingredient lists were too small to read from the front of the table.|有两份配料清单在桌子正前方看不清。|those 回承配料单；too...to... 表太……而不能。
*We made larger copies of those two lists and put them where people could see them before taking food.|把这两张放大，摆到取食物前可见处。||those two lists 唯一指前句不易读的两份，larger copies 解决所列问题。
A classmate noticed one label had the same name as another dish but mentioned a different kind of milk.|同学发现一个标签与另一菜同名，却列了不同的奶类。|but 引出同名和配方不同的反差。
*To prevent a mistake at that point, we moved that dish away and checked its own list.|为免此处出错，先暂移该菜并核对其自己的清单。||that point 指发现同名异配料情境，that dish 回指涉及的餐品。
After lunch there were a few closed packs left, and a teacher said that they needed a cool place until collection.|餐后剩少量密封盒，老师要求领取前存于凉处。|after 确定餐后，that 引老师要求。
*We marked those leftovers and took them to the cool room at once.|我们贴签立即把剩余盒送凉室。||those leftovers 只可能对应上一行的餐后密封余盒，cool room落实冷存。
Our last job was to fold the signs and count the empty trays.|最终任务是收起标牌并数好空托盘。|was to 后列两项收尾工作。
*Now the next group can read our notes about labels, leftovers and the final clean-up.|下组可从我们的记录了解标签、余盒和收尾。||Now 表交接，labels/leftovers/final clean-up 综合全文，只适合终点。`,
  'The first train will leave from a different station on Monday.', '火车换站与配料、余盒和交接没有联系。'),
  grammar(n,'Who Needed the Gym Reminder?', '记住旧提醒和新提醒在目标对象上的变化。时态依上下文实发时间，言语性动词与后接不定式分别判定。', `
Our team [put/put/Yesterday evening 明确一般过去时，put 的过去式与原形同形] a short notice by the gym door yesterday evening.|昨晚我们在操场馆门旁放了短通知。|yesterday evening 锚定过去时间；by the gym door 表地点。
It was useful for those who had the same lesson, [but//有固定课者受益与其他人没看到存在转折关系，用 but] two classes in a different room did not see it.|同一课室者用得上，但另一教室的两班没看到。|who 限定那些人；but 把受益与未见对照。
Today I asked a classmate [why//和 did not see 对应追问原因，用间接问句引导词 why] she missed the notice and [wrote/write/asked 和 wrote 为过去时并列动作，write 的过去式为 wrote] down her reason.|今天问同学为何漏看并记下理由。|why 引宾语问句，用陈述语序；and 串接问和记。
She [said/say/叙事一连串已经完成的动作，say 过去式 said] it was hard for people in her room [to find/find/It is hard for sb to do 是形式主语结构，需不定式] the message before lunch.|她说她教室的人午饭前很难看到消息。|it 作形式主语，to find the message 为真正主语。
We [chose/choose/当时完成了决定，choose 的一般过去式为 chose] to put a smaller copy on the class list, [which//逗号加非限定定从补充说明 the class list，which 指物] the teacher put beside the timetable.|我们决定把小副本放班级清单上，老师把清单放于时刻表旁。|to put 作 chose 的宾语；which 指 the class list。
Then she could share the new time [with//share sth with sb 表与某人分享，故用 with] her group, and people who needed the information [sent/send/后续为已经完成的过去动作，用 send 的过去式 sent] a reply.|随后她给组里分享新时间，需要信息的人发回了回复。|相同句中两类成分，who 定从限定回复的人。`),
  writing(n,'An Honest Progress Message','给没来的组员写项目进度：已完成、仍未完成、需要什么帮助三个要求写清。实际证据要具体，把下一步写成计划。',
  'You are Xia Lin. Write an English message to a group member who could not come to the school display project. Explain one thing the group finished, one thing that still needs checking, and how the member can help tomorrow.', `
Hi, I want to tell you what our group finished this afternoon and what we still need to do.|你好，我想说说小组今天下午完成的事和仍需做的事。|tell 后接两个并列 what 宾语从句。
We put the picture list by the door and made a short map that people can read before the show starts.|我们把画作清单贴门边并做了观众开场前可看的短地图。|that 引限定定语从句，before 引时间状语从句。
However, we have not checked whether a new visitor can follow the last two signs without help.|但我们尚未核对初来的人能否独自看懂最后两个标牌。|现在完成时表截止当前未做，whether 引待验证内容。
Could you arrive ten minutes early tomorrow and try the route without reading our notes first?|明天能早十分钟来，先别看笔记试走路线吗？|Could 表礼貌请求，without 后用 -ing。
Please write down the place where you stop so that we can improve the map together.|请记下停住的位置，我们好一起改进地图。|where 定从限定 place，so that 引目的。`,[
    '完成清单或短图3分，能否独立跟随标牌待验证2分，明天试走、记录问题等实际帮助3分。',
    '已完成的动作、尚未核验事项和礼貌请求表达清楚，时态和主要搭配准确。',
    '按进度、缺口、可执行的请求组织，因果和代词指向明确。'
  ]),
  supplement(n,8,'The Poster Table Is Full','提示到达后先确认给同伴的具体变更，避免把重新分配写成取消。采分分已满对象和新地点。', `
Our classmate needs to show two pictures at the school event, but the long table by the door is already full.|同班同学要展两张图，可门边长桌满了。|but 连缀需求和容量冲突。
A teacher put a short notice on the list to show that a small space was free near the library shelf.|老师在清单写短通知，表明图书架旁还有小处。|to show 表目的，that 引通知内容。
If our team can move the two pictures there before the first group starts, the classmate can still join the event.|首组开始前若把两张图移去，同学仍能参加。|if 条件，before 截止时间。`, `
Why can the classmate not use the original space?|The long table by the door is already full.|2|找准门边长桌1分，满了1分。
Write a short update giving the new place, what to move and when.|Move the two pictures near the library shelf before the first group starts.|3|图书架旁、两张图、首组开始以前各1分。`),
  supplement(n,9,'Two Readers Try the Photo Labels','短任务要求把具体适用性意见写成可检验调整。只根据已有反馈下结论，不替两种对象作笼统概括。', `
Our group put a title beside each old class photo, and one person could find his own year with the list.|小组在老合照旁放标题，一位参与者能靠清单找到自己的照片年份。|and 并列行动与其中一项反馈，with 说明工具。
Another classmate could not read the numbers when she stood in the same place, although she knew which picture to choose.|另一同学站同处虽知道选哪张，却看不清数字。|although 让步，when 限定观看位置。
We asked her to show us where she stopped, so the team could change the size and try the label again.|我们请她指出停住的位置，好让小组调字号并重试。|ask sb to do；where 引宾语从句；and 并列改变和重试。`, `
What was one difficulty for the second reader?|She could not read the numbers from the same place.|2|读不清数字1分，指明从原测试位置看1分。
Write a next step telling the team where to check, what to change and what to test again.|Check the place where she stopped, make the numbers bigger and test the label again from there.|3|原停住位置、调整数字字号、同点再次试读各1分。`)
]);
