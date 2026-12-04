const tocImages = {
  "junior_cn_tong24_7a": {
    "4": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8b9c7052-add4-4744-ab04-69d6c180d5d9.t/zh-CN/1787023080332/transcode/image/4.jpg",
    "5": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8b9c7052-add4-4744-ab04-69d6c180d5d9.t/zh-CN/1787023080332/transcode/image/5.jpg",
    "6": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8b9c7052-add4-4744-ab04-69d6c180d5d9.t/zh-CN/1787023080332/transcode/image/6.jpg",
    "7": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8b9c7052-add4-4744-ab04-69d6c180d5d9.t/zh-CN/1787023080332/transcode/image/7.jpg"
  },
  "junior_cn_tong24_7b": {
    "4": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6b3ec445-9f7b-430c-a246-fc1903ca38b2.t/zh-CN/1772437479926/transcode/image/4.jpg",
    "5": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6b3ec445-9f7b-430c-a246-fc1903ca38b2.t/zh-CN/1772437479926/transcode/image/5.jpg",
    "6": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6b3ec445-9f7b-430c-a246-fc1903ca38b2.t/zh-CN/1772437479926/transcode/image/6.jpg",
    "7": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/6b3ec445-9f7b-430c-a246-fc1903ca38b2.t/zh-CN/1772437479926/transcode/image/7.jpg"
  },
  "junior_cn_tong24_8a": {
    "4": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/4f64356a-8df7-4579-9400-e32c9a7f6718.t/zh-CN/1787023081439/transcode/image/4.jpg",
    "5": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/4f64356a-8df7-4579-9400-e32c9a7f6718.t/zh-CN/1787023081439/transcode/image/5.jpg",
    "6": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/4f64356a-8df7-4579-9400-e32c9a7f6718.t/zh-CN/1787023081439/transcode/image/6.jpg",
    "7": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/4f64356a-8df7-4579-9400-e32c9a7f6718.t/zh-CN/1787023081439/transcode/image/7.jpg"
  },
  "junior_cn_tong24_8b": {
    "4": "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8f907d12-14b5-44ba-b042-0ffbc46e085b.t/zh-CN/1772437481149/transcode/image/4.jpg",
    "5": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8f907d12-14b5-44ba-b042-0ffbc46e085b.t/zh-CN/1772437481149/transcode/image/5.jpg",
    "6": "https://r1-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8f907d12-14b5-44ba-b042-0ffbc46e085b.t/zh-CN/1772437481149/transcode/image/6.jpg",
    "7": "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/8f907d12-14b5-44ba-b042-0ffbc46e085b.t/zh-CN/1772437481149/transcode/image/7.jpg"
  },
  "junior_cn_tong24_9a": {
    "4": "https://r2-ndr.ykt.cbern.com.cn/edu_product/esp/assets/a8b13ab7-7eef-4dc7-a3c7-8009ba65ce11.t/zh-CN/1787023080892/transcode/image/4.jpg",
    "5": "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/a8b13ab7-7eef-4dc7-a3c7-8009ba65ce11.t/zh-CN/1787023080892/transcode/image/5.jpg",
    "6": "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/a8b13ab7-7eef-4dc7-a3c7-8009ba65ce11.t/zh-CN/1787023080892/transcode/image/6.jpg",
    "7": "https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets/a8b13ab7-7eef-4dc7-a3c7-8009ba65ce11.t/zh-CN/1787023080892/transcode/image/7.jpg"
  }
};

// Reviewed against the official National Smart Education textbook previews.
// Each chapter keeps the printed unit order and each numbered lesson keeps its book-wide lesson number.
const chaptersByVolume = {
  '7a': [
    [4, '第一单元', 1, ['春', '济南的冬天', '雨的四季', '古代诗歌四首'], [
      '写作 热爱写作，学会观察'
    ]],
    [4, '第二单元', 5, ['秋天的怀念', '散步', '散文诗二首', '《世说新语》二则'], [
      [5, '写作 学会记事'], [5, '专题学习活动 有朋自远方来']
    ]],
    [5, '第三单元', 9, ['从百草园到三味书屋', '往事依依', '再塑生命的人', '《论语》十二章'], [
      '写作 如何突出中心', '整本书阅读 《朝花夕拾》精读、略读、浏览'
    ]],
    [5, '第四单元', 13, ['纪念白求恩', '回忆我的母亲', '梅岭三章', '诫子书'], [
      [6, '写作 思路要清晰'], [6, '专题学习活动 少年正是读书时']
    ]],
    [6, '第五单元 活动·探究', 17, ['猫', '我的白鸽', '大雁归来', '狼'], [
      '任务一 体会人与动物的关系', '任务二 亲近动物，丰富生命体验', '任务三 记叙与动物的相处'
    ]],
    [6, '第六单元', 21, ['小圣施威降大圣', '皇帝的新装', '女娲造人', '寓言四则'], [
      '写作 发挥联想和想象', '整本书阅读 《西游记》'
    ]]
  ],
  '7b': [
    [4, '第一单元', 1, ['邓稼先', '说和做——记闻一多先生言行片段', '列夫·托尔斯泰', '孙权劝学'], [
      '写作 写出人物特点'
    ]],
    [4, '第二单元', 5, ['黄河颂', '老山界', '谁是最可爱的人', '土地的誓言', '木兰诗'], [
      '写作 学习抒情', '专题学习活动 我的语文生活'
    ]],
    [5, '第三单元', 10, ['阿长与《山海经》', '山地回忆', '台阶', '卖油翁'], [
      '写作 抓住细节', '整本书阅读 《骆驼祥子》圈点、批注、做笔记'
    ]],
    [5, '第四单元', 14, ['驿路梨花', '青春之光', '有为有不为', '短文两篇'], [
      '写作 怎样选材', '专题学习活动 孝亲敬老，传承家风'
    ]],
    [6, '第五单元', 18, ['井冈翠竹', '紫藤萝瀑布', '外国诗二首', '古代诗歌五首'], [
      '写作 语言要简明', '整本书阅读 《钢铁是怎样炼成的》'
    ]],
    [6, '第六单元 活动·探究', 22, ['太空一日', '“蛟龙”探海', '带上她的眼睛', '活板'], [
      '任务一 阅读与探讨', '任务二 搜集与整理', '任务三 表达与呈现'
    ]]
  ],
  '8a': [
    [4, '第一单元 活动·探究', 1, [
      '消息二则', '中国人首次进入自己的空间站', '首届诺贝尔奖颁发', '“飞天”凌空——跳水姑娘吕伟夺魁记',
      '一着惊海天——目击我国航母舰载战斗机首架次成功着舰', '国行公祭，为佑世界和平'
    ], ['任务一 新闻阅读', '任务二 新闻采访', '任务三 新闻写作']],
    [4, '第二单元', 7, ['藤野先生', '回忆鲁迅先生（节选）', '天上有颗“南仁东星”', [5, '美丽的颜色']], [
      [5, '写作 学写传记'], [5, '整本书阅读 《红星照耀中国》怎样读红色经典作品']
    ]],
    [5, '第三单元', 11, ['三峡', '短文二篇', '与朱元思书', '唐诗五首'], [
      '写作 学习描写景物', '专题学习活动 人无信不立'
    ]],
    [6, '第四单元', 15, ['背影', '白杨礼赞', '散文二篇', '昆明的雨'], [
      '写作 语言要连贯', '整本书阅读 《红岩》'
    ]],
    [6, '第五单元', 19, ['中国石拱桥', '苏州园林', '人民英雄永垂不朽——瞻仰首都人民英雄纪念碑', '梦回繁华'], [
      '写作 说明事物要抓住特征', '专题学习活动 身边的文化遗产'
    ]],
    [7, '第六单元', 23, ['《孟子》三章', '愚公移山', '周亚夫军细柳', '诗词五首'], [
      '写作 表达要得体'
    ]]
  ],
  '8b': [
    [4, '第一单元', 1, ['社戏', '回延安', '安塞腰鼓', '灯笼'], ['写作 考虑目的和对象']],
    [4, '第二单元', 5, ['大自然的语言', '阿西莫夫短文两篇', '月亮是从哪里来的', '时间的脚印'], [
      '写作 说明的顺序', '专题学习活动 绿水青山，低碳生活'
    ]],
    [5, '第三单元', 9, ['桃花源记', '小石潭记', '核舟记', '《诗经》二首'], [
      '写作 学写读后感', '整本书阅读 《经典常谈》怎样读知识性作品'
    ]],
    [5, '第四单元 活动·探究', 13, ['最后一次讲演', '敬业与乐业', '应有格物致知精神', '我一生中的重要抉择'], [
      '任务一 学习演讲词', '任务二 撰写演讲稿', '任务三 举办演讲比赛'
    ]],
    [6, '第五单元', 17, ['壶口瀑布', '在长江源头各拉丹冬', '登勃朗峰', '一滴水经过丽江'], [
      '写作 学写游记', '整本书阅读 《昆虫记》'
    ]],
    [6, '第六单元', 21, ['《庄子》二则', '《礼记》二则', '马说', '唐诗三首'], [
      '写作 负责任地表达', [7, '专题学习活动 以和为贵']
    ]]
  ],
  '9a': [
    [4, '第一单元 活动·探究', 1, ['沁园春·雪', '周总理，你在哪里', '我爱这土地', '乡愁', '你是人间的四月天——一句爱的赞颂', '我看'], [
      '任务一 学习鉴赏', '任务二 诗歌朗诵', '任务三 尝试创作'
    ]],
    [4, '第二单元', 7, ['培养德智体美劳全面发展的社会主义建设者和接班人', '中国人失掉自信力了吗', '谈骨气', '创造宣言'], [
      '写作 观点要明确', [5, '专题学习活动 君子自强不息']
    ]],
    [5, '第三单元', 11, ['岳阳楼记', '醉翁亭记', '湖心亭看雪', '诗词三首'], ['写作 议论要言之有据']],
    [5, '第四单元', 15, ['故乡', '我的叔叔于勒', '孤独之旅', '蒲柳人家（节选）'], [
      '写作 学写小小说', [6, '整本书阅读 《简·爱》怎样读外国小说']
    ]],
    [6, '第五单元', 19, ['想和做', '怀疑与学问', '就英法联军远征中国致巴特勒上尉的信', '精神的三间小屋'], [
      '写作 论证要合理', '专题学习活动 我们的数字时代'
    ]],
    [6, '第六单元', 23, ['曹刿论战', '邹忌讽齐王纳谏', '陈涉世家', '出师表', '诗词曲五首'], [
      '写作 学会深入思考', [7, '整本书阅读 《唐诗三百首》']
    ]]
  ]
};

const recitationByVolume = {
  '7a': [
    [5, ['峨眉山月歌', '江南逢李龟年', '行军九日思长安故园', '夜上受降城闻笛']],
    [7, ['秋词（其一）', '夜雨寄北', '十一月四日风雨大作（其二）', '潼关']]
  ],
  '7b': [
    [5, ['竹里馆', '春夜洛城闻笛', '逢入京使', '晚春']],
    [7, ['泊秦淮', '贾生', '过松源晨炊漆公店（其五）', '约客']]
  ],
  '8a': [
    [5, ['庭中有奇树', '龟虽寿', '赠从弟（其二）', [6, '梁甫行']]],
    [7, ['浣溪沙（一曲新词酒一杯）', '采桑子（轻舟短棹西湖好）', '相见欢（金陵城上西楼）', '如梦令（常记溪亭日暮）']]
  ],
  '8b': [
    [5, ['式微', '子衿', '送杜少府之任蜀州', '望洞庭湖上张丞相']],
    [7, ['题破山寺后禅院', '送友人', '卜算子·黄州定慧院寓居作', '卜算子·咏梅']]
  ],
  '9a': [
    [5, ['月夜忆舍弟', '长沙过贾谊宅', '左迁至蓝关示侄孙湘', '商山早行']],
    [7, ['咸阳城东楼', '无题', '浣溪沙（漠漠轻寒上小楼）', '丑奴儿·书博山道中壁']]
  ]
};

function toSections(chapterSlide, book, firstLesson, lessons, namedTasks) {
  const toRow = (entry, position, lessonNumber) => {
    const [slide, title] = Array.isArray(entry) ? entry : [chapterSlide, entry];
    return [position, lessonNumber ? '第' + lessonNumber + '课 ' + title : title, tocImages[book][slide]];
  };
  return [
    ...lessons.map((entry, index) => toRow(entry, index + 1, firstLesson + index)),
    ...namedTasks.map((entry, index) => toRow(entry, lessons.length + index + 1))
  ];
}

const bookId = volume => 'junior_cn_tong24_' + volume;

export const publisherJuniorChineseCompleteBookIds = Object.keys(chaptersByVolume).map(bookId);

export const publisherJuniorChineseToc = Object.entries(chaptersByVolume).flatMap(([volume, chapters]) => {
  const book = bookId(volume);
  const primary = chapters.map(([slide, title, first, lessons, tasks], index) => [
    book, index + 1, title, tocImages[book][slide], toSections(slide, book, first, lessons, tasks)
  ]);
  const recitation = recitationByVolume[volume].map(([slide, poems], index) => [
    book, 90 + index, '课外古诗词诵读', tocImages[book][slide], toSections(slide, book, 0, [], poems)
  ]);
  return [...primary, ...recitation];
});
