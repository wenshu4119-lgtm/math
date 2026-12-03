# 艺考文化课前三周基础题专项训练包

面向文化课摸底 280～420 分、刚返校的高中艺考生。360 道原创母题按三周编排，训练单步判断、直接定位、基础运算和材料得分句。数学每题提供六段 4+2 解析和过程 SVG，地理每题提供材料线索、地理原理、得分结论流程图。

## D1 数据结构

正式题库 `question_bank` 保存题面、答案、解析、指纹和 `difficulty = 'foundation'`。独立明细表 `art_foundation_pack_items` 保存 `tags = ["art_foundation_pack"]`、`week`、真实的三级 `node_id` 和 `process_svg`，通过 `q_id` 与正式题库关联。解析 SVG 包含解题线索，保存在明细表的解析字段中。

```sql
SELECT q.q_id, q.subject_key, p.week, p.node_id, p.topic, q.question_type, q.stem_text
FROM art_foundation_pack_items p
JOIN question_bank q USING (q_id)
WHERE q.difficulty = 'foundation'
  AND EXISTS (SELECT 1 FROM json_each(p.tags) WHERE value = 'art_foundation_pack')
ORDER BY p.week, q.subject_key, q.q_id;
```

## 构建与远端核对

在工作区根目录运行。若项目未安装可由 Node 解析的 Wrangler，将 `ART_PACK_WRANGLER_JS` 指向现有 Wrangler 安装的 `bin/wrangler.js`。远端命令使用 Wrangler 当前已登录的 Cloudflare 账户。

```powershell
node scripts/art-foundation-pack/build.mjs
node scripts/art-foundation-pack/remote.mjs preflight
node scripts/art-foundation-pack/remote.mjs write
node scripts/art-foundation-pack/remote.mjs verify
```

`build` 调用仓库题目质量门禁，并在内存 SQLite 中演练重放与冲突回滚。`preflight` 只读核对远端目录、ID、精准指纹及语义签名。`write` 先构建并重新预检，再对 `mingshi-planning-db` 执行远端 D1 文件导入，最后逐字段回读。`verify` 单独执行同样的远端回读。构建 SQL、校验汇总和远端回读结果存放在 `release/`。
