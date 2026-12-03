# 艺考文化课六科知识卡

每科 60 张，绑定现有高中考点目录。语文、数学、英语与思想政治卡片在各科模块维护。历史与地理卡片从已发布模拟卷提取并核对时空、因果和选项错因，用独立标题标明掌握目标。英语使用现有的 16 个话题，教材坐标指向主题回读页，派生与辨析例句可用于拓展训练。地理自然过程保留纯内联图，生成时为每张图的箭头引用加上本卡编号。

## 本地生成和检查

```powershell
node scripts/art-kickoff-knowledge/build.mjs
node scripts/art-kickoff-knowledge/build.mjs --check
```

质量门禁检查册别与教材页标注、各科卡数、考点存在性、结构、标题与定义重复、定义字符数、术语和内联 SVG，并用内存 SQLite 重放迁移和写入。英语教材坐标为主题入口。地理与历史沿用题库的原版教材出处和印刷页，其他科目引用标明所用的印刷页或数字教材页。

## D1 文件顺序

1. `migrations/20261211_art_kickoff_knowledge.sql`
2. `scripts/art-kickoff-knowledge/release/knowledge-base.sql`

种子按 `kb_id` 更新卡片。内容相同的重复导入保留 `updated_at`。核验可按 `subject_key` 汇总 `knowledge_base` 的条目数，并用 `max(length(plain_definition))` 检查定义上限。题目、背诵条目和学员记录继续保存在原有表中。
