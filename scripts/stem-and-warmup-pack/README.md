# 跨学科前置唤醒与高中理科基础题库

| 题包 | 英语 | 地理 | 物理 | 化学 | 生物 | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 初中关联知识前置唤醒 | 40 | 30 | 15 | 15 | 0 | 100 |
| 高中 60～75 分基础抢分 | 0 | 0 | 80 | 80 | 80 | 240 |

题目使用 `question_bank` 的高中学段、正式目录节点和 `approved` 审核状态。前置题的 `junior_study_json.tags` 包含 `warmup_prerequisite`，其中 `prerequisiteStage` 记为 `junior`。基础抢分题带有 `stem_foundation_60_75`、`senior_full` 和 `senior_burst` 的数据标识。

物理 4+2 文字解析采用题库常规解析字段。解题过程 SVG 保存在 `junior_study_json.figures`，题面示意图使用 `diagram_svg`。化学方程式的原子数与电荷校验、生物教材卷册与印刷页码都随题保存。化学和生物的挖空与答案同时保存到题目解析及 `recitation_items`，由 `art_recitation_bank.source_q_id` 关联原题。`release/manifest.json` 列出各分组及每条题号、节点和指纹。

现有高中题库可读取物理的普通解析和 `diagram_svg` 题面图。结构化解题过程 SVG 由本批 D1 数据提供，当前高中解析组件暂无对应展示入口。

在项目根目录运行构建。`remote.mjs` 接收已安装 Wrangler 的 `bin/wrangler.js` 路径。

```powershell
node scripts/stem-and-warmup-pack/build.mjs
node scripts/stem-and-warmup-pack/remote.mjs check $wranglerPath
node scripts/stem-and-warmup-pack/remote.mjs apply $wranglerPath
node scripts/stem-and-warmup-pack/remote.mjs verify $wranglerPath
```

`check` 核对远端目录、题号、指纹、相似题和挖空条。`apply` 复核后将构建的 SQL 写入远端 `mingshi-planning-db`，并逐行校对三张表。相同内容可重复执行，题号或内容冲突会报错。`verify` 单独回查批次，回执保存于 `release/remote-receipt.json`。
