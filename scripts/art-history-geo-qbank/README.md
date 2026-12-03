# 湖北新高考风格原创模拟卷 · 高中历史与高中地理

本批次面向艺考文化课的史地教学和阶段检测。历史每套 16 道选择题与 4 道材料题，地理每套 15 道选择题与 3 道综合题。各套满分 100 分，题目均按原创模拟题归档。

| 文件 | 用途 |
| --- | --- |
| `release/history.json` | 历史套卷、逐项排错、时序、采分与挖空默写 |
| `release/geography.json` | 地理套卷、要素链、采分与挖空默写，含过程 SVG |
| `release/history.sql`、`release/geography.sql` | 写入现有 D1 题库、默写库与地理过程图资料 |
| `release/coverage.json` | 按现有目录测得的套数、题量、页码覆盖和专题／叶子考点覆盖 |
| `audit-legacy-geography.sql` | 仅查询旧地理题的结构缺陷、完全重复和待复判的近重复 |

教材页码为所列版次的印刷课首或节首。JSON 保留版次、卷册、单元、课节、印刷页与来源地址。历史册别依[普通高中历史教材编写组说明](https://www.pep.com.cn/xw/zt/hd/sktbjc/zcjd/201908/t20190828_1944668.html)。地理教材 PDF 入口见[集宁师范学院教材索引](https://www.jnnu.edu.cn/dlxy/info/1143/3062.htm)。湖北考试科目和卷面满分见[湖北省教育考试院报名须知](https://www.hbea.edu.cn/html/2024-10/14542.html)。

## 重建与验证

```powershell
node scripts/art-history-geo-qbank/build.mjs
node scripts/art-history-geo-qbank/validate.mjs
```

需要支持 `node:sqlite` 的 Node.js。构建通过既有史地题库门禁后，以当前 `schema.sql` 在内存 SQLite 中连续导入两次，并逐字段比对题目、默写条和地理解析 SVG。校验检查每套题量与分值、逐项诊断、材料证据、采分点、教材坐标、结构性重复和题干近似。覆盖率区分教材专题与系统的细粒度节点。

## D1 导入

```powershell
npx wrangler d1 execute mingshi-planning-db --remote --file scripts/art-history-geo-qbank/release/history.sql
npx wrangler d1 execute mingshi-planning-db --remote --file scripts/art-history-geo-qbank/release/geography.sql
```

SQL 使用独立批次 ID 和学段学科条件。已有同题干指纹或跨批次同 ID 时跳过，并在最后给出实际题量。过程 SVG 与解析在 JSON 对应题目下，同时写入现有 `knowledge_base_docs`，对应键 `kb_<题目ID>_svg`。题面图使用 `question_bank.diagram_svg`。前端另行接入解析图资料后可直接在解析页展示完整过程。

旧题清洗可先运行 `audit-legacy-geography.sql`。完全相同指纹按审核状态和解析完整度排序。相同语义签名可能是有教学价值的变式，保留供学科复判。
