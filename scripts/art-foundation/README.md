# 艺考低起点基础题包

高中语文、数学、英语、历史、地理、政治各 60 道，初中英语与地理关联知识各 20 道。共 400 个不同题目索引，包含 100 道原创题与 300 道已审核原题。

- 高中语文取十套已发布试卷。每套选原文定位、情节理解、文言义项、诗句理解、名句默写、语用各一条，保留完整语篇与原有难度标签。
- 高中数学、历史、地理和政治复用已审核的基础母题，各覆盖 60 个不同目录节点。
- 高中英语补齐 60 道独立短题，均自带语境及详解，覆盖定向语法、动词、短阅读、衔接、语境完形和词汇。已发布的整篇英语阅读继续按原组合使用。
- 初中英语、地理各 20 道单选微题，均提供答案、推理和易错提醒。初中地理暂无独立目录，供首课讲义按题目主题读取。

## 生成和校验

```powershell
node scripts/art-foundation/build.mjs
```

按当前 `schema.sql` 在 SQLite 内执行迁移与同一批 SQL 两次，核对正式题库索引数量、题目归属和指纹，并复核已存在行的完整字段。测试还模拟同科同学段题干冲突，确认本次导入失败时能回滚原有数据。新题全部通过项目题目质量门禁。

`selected-existing.json` 固定已经过筛选的生产题 ID 和指纹。若需要重新挑选，以只读的已审核快照创建输入，由 `select-existing.mjs <快照目录>` 按节点分散取题。重建发行包使用固定索引即可。

## 分批导入

```powershell
npx wrangler d1 execute mingshi-planning-db --remote --file migrations/20261211_art_foundation_items.sql
npx wrangler d1 execute mingshi-planning-db --remote --file scripts/art-foundation/release/art-foundation.sql
npx wrangler d1 execute mingshi-planning-db --remote --file scripts/art-foundation/verify.sql
```

导入采用新增索引及原创题的方式，已有题目按题号、学段、学科、考点、指纹和审核状态进行绑定。预期 8 行分组统计，高中六科各 60，初中英语和地理各 20；`missing_questions` 应均为 0。

