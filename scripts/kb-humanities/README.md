# 高中文科与英语知识卡

五份 JSON 对应语文 50 张、英语 50 张、历史 50 张、思想政治 45 张和地理 45 张。每张卡包含教材印刷页、对应目录节点和成对的失分示例。教材的课例或章节可用来回读，答题框架与英语词族例句为原创教学材料。数码 PDF 的页序包含封面和目录，按卡片标注的印刷页核对。

教材链接指向所用版本。部分 PDF 直接访问会返回 403，可从智慧教育平台进入相应分册。语文页码见统编版教材目录。地理四册的版本与电子教材入口见高校教学资料索引。[国家中小学智慧教育平台教材](https://basic.smartedu.cn/tchMaterial) · [语文必修上册目录](https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf#page=3) · [语文必修下册目录](https://v3.ykt.cbern.com.cn/65/document/1d317aa68c434159aa1ae0e1f9889825/pdf.pdf#page=5) · [集宁师范学院地理教材索引](https://www.jnnu.edu.cn/dlxy/info/1143/3062.htm)

## 校验与远端写入

```powershell
node scripts/kb-humanities/sync.mjs --check
$env:HUMANITIES_WRANGLER_JS = 'C:/path/to/node_modules/wrangler/bin/wrangler.js'
node scripts/kb-humanities/sync.mjs --apply
node scripts/kb-humanities/sync.mjs --verify
```

需要支持 `node:sqlite` 的 Node.js 和已授权的 Wrangler。校验模式在内存 SQLite 检查两种表结构、可重复导入和目录关联。写入模式使用 `d1 execute --remote` 连接 `mingshi-planning-db`，检查远端目录后导入整批数据。核验模式从远端逐张比对内容并汇总本批及整表数量。参考 [Cloudflare D1 导入文档](https://developers.cloudflare.com/d1/best-practices/import-export-data/)。

远端已有表使用 `source_url` 记录教材链接。批次 ID 按各科 JSON 顺序固定为 `humanities_kb_<subject>_<序号>`，复用时保留现有卡片的顺序。同一 ID 的内容变更才会更新现有记录的时间戳。
