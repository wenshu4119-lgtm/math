# 高中理科知识卡

| 学科 | 数据文件 | 张数 | D1 学科键 |
| --- | --- | ---: | --- |
| 高中数学 | `math.json` | 90 | `math` |
| 高中物理 | `physics.json` | 60 | `phys` |
| 高中化学 | `chemistry.json` | 50 | `chem` |
| 高中生物 | `biology.json` | 40 | `bio` |

编号使用 `kb_stem_v1_` 前缀，按科内条目顺序分配。修订已有卡片时保留条目顺序。教材坐标采用人教版纸质页码，`source_url` 指向相关册次。物理卡的 SVG 随数据保存。其余卡片也有非空图解字段，缺少专题图时脚本会生成内联解题模型。

从项目根目录运行，使用 Node.js 22.13 或更新版本及已登录的 Wrangler。Windows 下设置 `KB_STEM_WRANGLER_JS` 为本机 Wrangler 的 `bin/wrangler.js` 完整路径。

```powershell
node scripts/kb-stem/import.mjs check
node scripts/kb-stem/import.mjs apply
node scripts/kb-stem/import.mjs verify
```

- `check` 读取远端目录和表结构，校验四科源文件并在内存中演练导入和重跑。
- `apply` 写入远端 `mingshi-planning-db` 并回读核验。如果仍是旧学科约束，导入前会扩展允许的学科，并核实旧表内容与副本逐字段一致。
- `verify` 逐字段比较远端卡片并检查学科、目录节点和禁用词，输出批次和整表统计。
