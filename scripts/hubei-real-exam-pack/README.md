# 湖北真题同源母题库

本批包含高中数学、英语、语文、历史、思想政治、地理各 50 条，共 300 条。题型与能力要求参照 2024–2026 年湖北使用的全国新高考Ⅰ卷、湖北选择性考试和武汉市高中调研试卷。材料、设问与参考答案为本批编写；语文的课内古诗文保留原句，地理情境中的教学观测数据按题设使用。

## 批次定位

- 远端数据库为 `mingshi-planning-db`，题库为 `question_bank`。本批题号前缀是 `hubei_real_homologous_v1_`。
- 每条记录的 `source_label` 为 `湖北新高考/武汉调考同源母题`，`tags` JSON 数组包含 `hubei_real_homologous`。`manual_node_id` 指向 `manual_nodes` 中同学段、同学科的三级节点。
- 数学分别存储单选 5 分、多选 6 分、填空 5 分。多选全对得 6 分，只选正确项时按正确项数量给分，错选或空选得 0 分。四步解题、两条复盘提示及详细解题图在数学解析中，题面图在 `diagram_svg`。
- 英语以题库条目计数，含可独立作答的短材料题、带真实小问的整组语篇题和写作题。学习解析保留全篇材料、六维词网、主题辐射词汇、长难句及每日词句练习。
- 语文含信息类与文学类阅读、文言文、诗歌、名篇名句、语言文字运用和作文。文言文按句给出直译，作文提供基础和进阶两篇范文。
- 史政地按所链接电子教材的纸书页码注明册别与页段，链接通往对应 PDF 页序或该册电子目录。地理题面附材料顺序图。简答题按独立采分点给参考分。
- 现有《阶段全真模考》依据阶段节点选题，并按整卷 100 分均摊题分。题库分值和标签已存储，现有模考读取逻辑仍按原有规则运行。

## 校验与操作

使用 Node.js 24 和已认证的 Wrangler。脚本从本工作区及相邻的现有安装查找 Wrangler，也支持用 `HUBEI_PACK_WRANGLER` 指定其 `bin/wrangler.js` 安装路径。

```powershell
node scripts/hubei-real-exam-pack/d1.mjs --check
node scripts/hubei-real-exam-pack/d1.mjs --apply
node scripts/hubei-real-exam-pack/d1.mjs --verify
```

`--check` 校验本地内容、远端目录与现有题库冲突，并使用远端表结构在内存数据库演练。首次 `--apply` 生成带导入前断言的 `import.sql`，写入并逐题回读。再次运行时，已有完整批次会进入逐题核验。 `--verify` 回读字段并汇总题量、分值、节点、标签、SVG 和听力字段。查重覆盖题号、题干指纹、标准化题干及本批语义签名；同一材料组可共享材料，设问各自独立。

## 命题参照

| 范围 | 核对材料 |
| --- | --- |
| 2024 全国卷 | [教育考试院语文试题评析](https://dxs.moe.gov.cn/zx/a/jj/240611/1888175.shtml) · [英语适应性测试题型与样卷](https://www.neea.edu.cn/html1/report/2401/499-1.htm) |
| 2025 全国一卷 | [数学试题评析](https://www.zjzs.net/art/2025/6/7/art_31_11264.html) · [英语试题评析](https://www.zjzs.net/art/2025/6/9/art_31_11269.html) |
| 2026 全国卷 | [教育部高考命题专家评析](https://www.moe.gov.cn/jyb_xwfb/xw_zt/moe_357/2026/2026_zt08/mtbd/202606/t20260610_1440059.html) |
| 湖北选择性考试 | [2024 历史原卷及评分参考](https://cdn.gaokzx.com/17187691980422024%E6%B9%96%E5%8C%97%E9%AB%98%E8%80%83%E7%9C%9F%E9%A2%98%E5%8E%86%E5%8F%B2%E8%AF%95%E9%A2%98%E5%8F%8A%E7%AD%94%E6%A1%88.pdf) · [2024 思想政治试卷](https://cdn.gaokzx.com/17183291444782024%E6%B9%96%E5%8C%97%E9%AB%98%E8%80%83%E6%94%BF%E6%B2%BB%E8%AF%95%E9%A2%98%E5%8F%8A%E7%AD%94%E6%A1%88.pdf) · [2024 地理卷转录](https://imgs.app.gaokaozhitongche.com/resource/pdf/paper/202406/20240612034747_Mhq9Fp.pdf) · [2025 思想政治原卷](https://img.gaokaozhitongche.com/resource/pdf/paper/202510/20251029065927_P4YTS9.pdf) · [2026 地理卷转录](https://zy.21cnjy.com/26027306) |
| 武汉调研 | [武汉市教育科学研究院调考工作报告](https://jyj.wuhan.gov.cn/zfxxgk/fdzdgknr/czzj/bmyjsjsgjf/202410/P020250102541156583841.pdf#page=38) · [2024 二月调研语文原卷](https://imgs.app.gaokaozhitongche.com/resource/pdf/paper/202403/20240306070142_K7ZN0L.pdf) · [2024 四月调研数学原卷](https://imgs.app.gaokaozhitongche.com/resource/pdf/paper/202404/20240424085436_BgXRV3.pdf) · [2025 早春调研地理原卷](https://imgs.app.gaokaozhitongche.com/resource/pdf/paper/202502/20250228041409_rOk97f.pdf) · [2025 四月调研全科试卷目录](https://www.zktiku.com.cn/document/detail?fileId=1912703824737787905) · [2026 三月调研历史卷扫描](https://zy.21cnjy.com/25254104) · [2026 四月供题全科试卷目录](https://www.zktiku.com.cn/document/detail?fileId=2048968150675218433) |

部分俗称“二调”的早春试卷在卷面标作“三月调研考试”。2026 年武汉四月卷卷面使用“四月供题”。上述名称按相应试卷标题记录。
