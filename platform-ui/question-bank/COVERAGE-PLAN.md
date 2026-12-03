# 初中全科（含中考综合复习）隔离题库覆盖矩阵与交付核查计划

> **状态声明**：本目录全部题库草稿（5 卷共 **265 个知识点 / 795 道交付级草稿题**，另单列隔离 **5 道暂缓交付候选题**）均严格保存在 `platform-ui/question-bank/` 隔离区，默认 `reviewStatus: "pending_human"`、`teacherReviewStatus: "unreviewed"`，**未写入 `junior-learning-platform` 生产库、未开放给真实学生**。自动化校验只核验结构、数学/理科独立计算及已纳入校验的语法规则，**不得替代真人教师审校**。

## 1. 分卷规模与 Codex 导入契约总览

| 卷别 | 文件名 | 版本 | 批次范围 | 知识点数 | 题目数 | 文件字节 | Codex 契约状态 |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- |
| Volume 1 | `draft-question-bank.json` | `1.5.1-draft` | Batch 1–6 | 90 | 270 | 946,183 | `compatible_with_current_codex_draft_importer` |
| Volume 2 | `draft-question-bank-vol2.json` | `1.6.1-draft-vol2` | Batch 7 | 18 | 54 | 212,782 | `compatible_with_current_codex_draft_importer` |
| Volume 3 | `draft-question-bank-vol3.json` | `2.0.0-draft-vol3` | Batch 8–10 | 50 | 150 | 657,939 | `awaiting_codex_subject_extension` |
| Volume 4 | `draft-question-bank-vol4.json` | `2.1.0-draft-vol4` | Batch 11–14 | 69 | 207 | 1,166,584 | `awaiting_codex_subject_extension` |
| Volume 5 | `draft-question-bank-vol5-zhongkao.json` | `2.2.0-draft-vol5-zhongkao` | Batch 15–17 | 38 | 114 | 650,097 | `awaiting_codex_subject_extension` |
| **交付总计** | **5 个主卷 JSON** | — | **Batch 1–17** | **265** | **795** | — | **Vol 1–2 可立即对接；Vol 3–5 待 Codex 扩科/扩字段** |
| 隔离暂缓 | `quarantined-questions.json` | `1.0.0-quarantine` | — | — | **5** | — | `doNotImport: true`（严禁导入） |

## 2. 学段、学科分布与教材版本现实适配

### 2.1 按学科 × 年级题目数量（合计 795 题）

| 学科（`subject`） | 七年级（题数） | 八年级（题数） | 九年级（题数） | 合计（题数 / 知识点） | 学段与地区/教材适配要点 |
| :--- | ---: | ---: | ---: | ---: | :--- |
| 语文（`chinese`） | 18 | 18 | 18 | **54** / 18 | 统编版贯穿七至九年级；古诗文/名著异文与版本差异已标注需人文教研核验。 |
| 数学（`math`） | 54 | 54 | 54 | **162** / 54 | 通用课标核心主干（人教/北师大/沪科/华师等章节学期顺序差异已标注）。 |
| 英语（`english`） | 54 | 54 | 54 | **162** / 54 | 外研/人教/译林通用语法与语用核心；日常对话地道性须真人外语教师审阅。 |
| 物理（`physics`） | 0 | 30 | 24 | **54** / 18 | 八年级起始开设，覆盖八至九年级（苏科/沪科/人教在质量密度与热学学期上存在微差）。 |
| 化学（`chemistry`） | 0 | 0 | 42 | **42** / 14 | 按全国主流六三学制九年级起始设置（五四学制地区八年级起始开设，已注明适配）。 |
| 生物（`biology`） | 24 | 24 | 0 | **48** / 16 | 七至八年级开设主课并衔接八下生地会考；九年级不强行单设生物新课。 |
| 历史（`history`） | 18 | 21 | 18 | **57** / 19 | 部编版七年级中国古代史、八年级中国近现代史、九年级世界史全覆（八年级含21题覆盖关键转折）。 |
| 地理（`geography`） | 24 | 24 | 0 | **48** / 16 | 七年级地球/世界地理、八年级中国地理并衔接八下会考；九年级不强行单设地理新课。 |
| 道德与法治（`ethics_and_law`） | 18 | 18 | 18 | **54** / 18 | 部编版七年级成长与法治基础、八年级宪法与权利义务、九年级国情国策全覆。 |
| 中考综合复习（`zhongkao_review`） | 0 | 12 | 102 | **114** / 38 | 独立单列：`8年级(12题)` 为八下生物/地理会考冲刺专题，`9年级(102题)` 为全科及跨学科中考综合专题，每题均关联 `>= 2` 个 `relatedKnowledgeIds`。 |
| **全科合计** | **210** | **255** | **330** | **795** / 265 | 学期分布：`7上:105`、`7下:105`、`8上:123`、`8下:132`、`9上:114`、`9下:216` |

## 3. 难度梯度（`difficultyTier`）× 使用场景（`usageScene`）分布

| 难度层级 \ 使用场景 | 筛查 | 练习 | 复测 | 中考综合 | 合计 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **基础** | 227 | 0 | 0 | 0 | **227** |
| **巩固** | 0 | 227 | 28 | 38 | **293** |
| **应用** | 0 | 0 | 182 | 38 | **220** |
| **综合** | 0 | 0 | 17 | 38 | **55** |
| **场景合计** | **227** | **227** | **227** | **114** | **795** |

## 4. 自动化核验范围与待人工核查边界（来自最新审计报告）

- **结构、防泄漏与去重校验**（`verify-draft-questions.mjs`）：
  - 全量 `265` 个知识点 / `795` 道题通过主键唯一性、`continuesFrom` SHA-256 链、单卷 `<= 300` 题与 `< 2 MB`、单批 `<= 60` 题校验。
  - 四选一答案分布均衡：`A=200, B=198, C=197, D=200`；最长选项 `134` 字符；同科题干最高相似度 `0.6383`（`math`：`draft-math-g8-parallelogram-prac vs draft-math-g8-varignon-trapezoid-square-diag`）。
  - `liveDbQuestionCountChecked = 12`、`liveDbKnowledgeCountChecked = 4`：确认运行库保持纯示例基线，未混入草稿。
- **独立计算与规则核验**（`verify-draft-questions-independent.py`）：
  - 独立第一性原理计算校验共 **246 题**：包含 Vol 1–2 数学 `162` 题 + Vol 3–5 理科与生地会考定量题 `84` 题。
  - Vol 1–2 英语语法规则与选项唯一性逐题检查 `162` 题（`uniqueGrammarRulesVol1_2 = 162`）。
  - 内联矢量 SVG 配图共 **37 题** 均通过 XML 结构合法性与反泄露检查。
- **不能由自动脚本可靠验证、必须保留真人教师审校的事项**：
  - 显式标记 `humanFactCheckRequired: true` 共 **549 题**（其中 Vol 3–5 文科与概念定性题 `387` 题 + Vol 1–2 英语语用自然度与情景唯一性 `162` 题）；且**全部 `795` 题**均为 `teacherReviewStatus: "unreviewed"`。
  - 仍需教师实体审阅的项目：语文文学鉴赏主观表述与名著章节口径、历史/道法最新统编表述严谨性、地理/生物非计算型区域识图细节、英语日常交流地道性与多可接受答案、纯文字几何题对低年级学生的表征直观度、以及新增 SVG 配图在真机桌面/手机视口和 A4 PDF 打印分页中的视觉防遮挡效果。

## 5. 暂缓交付隔离清单（`quarantined-questions.json`，不计入 795 题）

以下 **5 题**因缺少关键配图、存在文本歧义、版本异文冲突或答案临界争议被主动隔离（`doNotImport: true`）：

| 隔离 ID | 学科 / 年级 | 原计划知识点 | 隔离原因摘要 | 处置状态 |
| :--- | :--- | :--- | :--- | :--- |
| `quarantine-math-g9-dynamic-locus-missing-diagram` | 数学 / 9年级 | `draft-math-g9-circle-pos-arc` | 涉及直角三角形绕定点旋转与动点P到直线最小距离构造，当点P分处圆弧优弧或劣弧两侧时存在两个合法分支解；若不配有带明确字母位置标注的 SVG 几何原图直接发题将造成图形歧义与答案分歧，故整题隔离暂缓交付。 | `quarantined` |
| `quarantine-en-g8-ambiguous-naturalness-review` | 英语 / 8年级 | `draft-en-g8-advice-modals` | 句末同时出现 "have to" 与 "must" 在当代英语口语或个别地市模拟试卷中存在可相互替代争议，虽然教材倾向根据“主观意愿 vs 客观迫不得已”硬区分，但无更强情景限定语下易引发非唯一解争议，已隔离等待教研审校扩充语境或重写。 | `quarantined` |
| `quarantine-phy-g8-regional-edition-border-optics` | 物理 / 8年级 | `draft-phy-g8-convex-lens-imaging` | 部分“五四制”地区将该光学内容编排于初二或初三跨学期，且少数省区教研题对于“当物距恰好 u = f 时到底表述为‘不成像’还是‘在无穷远处成虚像/平行光无像’”存在口径微差，未统一前暂行隔离以免产生地区批改冲突。 | `quarantined` |
| `quarantine-cn-g9-textbook-variant-classical-punctuation` | 语文 / 9年级 | `draft-cn-g9-classical-transfer-prose` | 拟用的一则明清笔记断句选文存在不同古籍版本异文（如一处虚词“乃/遂”及逗号断句各异），未核查统编定本配套文库校勘前存在文本出处与异文不严谨隐患；遵循“不确定来源与版本不硬用、不擅标CC0进入正式库”原则，先行隔离待查。 | `quarantined` |
| `quarantine-geo-g7-climate-answer-conflict` | 地理 / 7年级 | `draft-geo-g7-climate-plates` | 候选题原拟给出某亚热带季风 vs 温带季风临界城市气候柱状图，但未附配套清晰坐标刻度与 0℃ / 100 mm 参考虚线图例；同时冬季 1 月均温接近 0.2℃ 边界点极易受版别图例微差导致答案混淆，因此整题隔离退回重绘精确矢量图。 | `quarantined` |

## 6. 与 Codex (`junior-learning-platform`) 导入契约对照

- **当前已兼容导入（Vol 1–2，共 108 知识点 / 324 题）**：
  - 符合 `openApiVersion 1.6.0` 中 `['math', 'english']` 学科枚举与单文件 `<= 2MB` / `<= 300 题`、单批 `<= 60 题` 限制；仍须配合数据库新建迁移放开 `knowledge.is_example = 1` 约束后再导入草稿审核流。
- **等待 Codex 扩展学科枚举与元数据列（Vol 3–5，共 157 知识点 / 471 题）**：
  - **学科扩展**：需将 `knowledge.subject` CHECK 约束与接口校验从 `math | english` 扩展为包含 `chinese | physics | chemistry | biology | history | geography | ethics_and_law | zhongkao_review`。
  - **新增题库元数据字段**：建议在 `questions` 表或扩展 JSON 列支持保存 `usageScene`、`difficultyTier`、`gradeBand`、`regionAdaptability`、`textbookEditions`、`relatedKnowledgeIds`（中考综合 `>= 2` 关联知识点）、`diagramSvg`、`diagramStatus`、`factualBasis`、`unitsChecked` 与 `teacherReviewStatus`。
  - **教师审核门禁**：导入后仅允许教师实名调用 `POST /api/v1/content/{id}/review` 对精确 `version` 写入 `content_reviews` 后方可面向真实学生发布。

## 7. 265 个知识点全覆盖明细矩阵

### 7.1 Volume 1（`draft-question-bank.json` — 90 知识点 / 270 题）

| 批次 | 知识点 ID | 学科 / 年级 / 学期 | 章节与标题 | 题型与难度分布 | 配图 / 关联知识点（中考） | 审核状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| B1 | `draft-math-g7-rational` | 数学 · 7年级 · 上 | 第1章 有理数 — **有理数混合运算与绝对值非负性** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g7-rational` | `pending_human` / `unreviewed` |
| B1 | `draft-math-g7-linear-ineq` | 数学 · 7年级 · 下 | 第9章 不等式与不等式组 — **一元一次不等式（组）解法与整数解** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g7-linear-ineq` | `pending_human` / `unreviewed` |
| B1 | `draft-math-g8-congruence` | 数学 · 8年级 · 上 | 第12章 全等三角形 — **全等三角形判定（SSS / SAS / ASA / AAS）** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g8-congruence` | `pending_human` / `unreviewed` |
| B1 | `draft-math-g8-linear-func` | 数学 · 8年级 · 下 | 第19章 一次函数 — **一次函数图像交点与平移** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g8-linear-func` | `pending_human` / `unreviewed` |
| B1 | `draft-math-g9-quadratic-eq` | 数学 · 9年级 · 上 | 第21章 一元二次方程 — **一元二次方程根的判别式与韦达定理** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-quadratic-eq` | `pending_human` / `unreviewed` |
| B1 | `draft-math-g9-trig` | 数学 · 9年级 · 下 | 第28章 锐角三角函数 — **锐角三角函数与直角三角形边角计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-trig` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g7-simple-present-be` | 英语 · 7年级 · 上 | Unit 3 Habit & School Life — **一般现在时第三人称单数与就近一致原则** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-simple-present-be` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g7-present-continuous-past` | 英语 · 7年级 · 下 | Unit 6 Time Markers & Tenses — **现在进行时与一般过去时时态标志辨析** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-present-continuous-past` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g8-comparative-adverbs` | 英语 · 8年级 · 上 | Unit 4 Comparisons & Adverbs — **形容词与副词比较级、最高级及句型搭配** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g8-comparative-adverbs` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g8-present-perfect` | 英语 · 8年级 · 下 | Unit 8 Experiences & Duration — **现在完成时与延续性动词用法** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-present-perfect` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g9-passive-voice` | 英语 · 9年级 · 上 | Unit 5 Passive Structures — **一般过去时、情态动词被动语态及分词定语** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-passive-voice` | `pending_human` / `unreviewed` |
| B1 | `draft-en-g9-object-relative-clauses` | 英语 · 9年级 · 下 | Unit 9 Complex Clauses — **宾语从句陈述语序与定语从句关系代词** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-object-relative-clauses` | `pending_human` / `unreviewed` |
| B2 | `draft-math-g7-polynomials` | 数学 · 7年级 · 上 | 第2章 整式的加减 — **整式的加减与同类项合并** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-polynomials` | `pending_human` / `unreviewed` |
| B2 | `draft-math-g8-isosceles` | 数学 · 8年级 · 上 | 第13章 轴对称 — **轴对称与等腰三角形性质** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g8-isosceles` | `pending_human` / `unreviewed` |
| B2 | `draft-math-g9-quadratic-func` | 数学 · 9年级 · 上 | 第22章 二次函数 — **二次函数顶点、对称轴与最值** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-quadratic-func` | `pending_human` / `unreviewed` |
| B2 | `draft-en-g7-pronouns-possessive` | 英语 · 7年级 · 上 | Unit 2 Pronouns & Possessives — **人称、物主、反身代词与名词所有格** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-pronouns-possessive` | `pending_human` / `unreviewed` |
| B2 | `draft-en-g8-adverbial-clauses` | 英语 · 8年级 · 下 | Unit 7 Adverbial Clauses — **条件、时间与让步状语从句时态搭配** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g8-adverbial-clauses` | `pending_human` / `unreviewed` |
| B2 | `draft-en-g9-nonfinite-verbs` | 英语 · 9年级 · 上 | Unit 10 Non-finite Verbs — **动词不定式与动名词搭配** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-nonfinite-verbs` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g7-linear-eq-app` | 数学 · 7年级 · 上 | 第3章 一元一次方程 — **一元一次方程去分母解法与实际应用** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g7-linear-eq-app` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g7-parallel-lines` | 数学 · 7年级 · 下 | 第5章 相交线与平行线 — **平行线的性质与判定计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:2题；关联1点: `draft-math-g7-parallel-lines` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g7-linear-sys` | 数学 · 7年级 · 下 | 第8章 二元一次方程组 — **二元一次方程组解法与含参求解** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-linear-sys` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g8-fractions-eq` | 数学 · 8年级 · 上 | 第15章 分式 — **分式有意义条件、化简与分式方程增根** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-fractions-eq` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g8-pythagoras` | 数学 · 8年级 · 下 | 第17章 勾股定理 — **勾股定理与直角三角形边长计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g8-pythagoras` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g8-parallelogram` | 数学 · 8年级 · 下 | 第18章 平行四边形 — **平行四边形、矩形与菱形的性质计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-parallelogram` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g9-circle` | 数学 · 9年级 · 上 | 第24章 圆 — **垂径定理、圆周角定理与扇形计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g9-circle` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g9-inverse-prop` | 数学 · 9年级 · 下 | 第26章 反比例函数 — **反比例函数性质与 k 的几何意义** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-inverse-prop` | `pending_human` / `unreviewed` |
| B3 | `draft-math-g9-similarity` | 数学 · 9年级 · 下 | 第27章 相似 — **相似三角形判定与周长面积比性质** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g9-similarity` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g7-nouns-articles-prep` | 英语 · 7年级 · 上 | Unit 4 Nouns, Articles & Prepositions — **可数与不可数名词、冠词及时间介词搭配** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-nouns-articles-prep` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g7-modals-imperatives` | 英语 · 7年级 · 下 | Unit 4 Rules & Modal Verbs — **情态动词辨析与祈使句规则表达** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-modals-imperatives` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g7-quantifiers-there-future` | 英语 · 7年级 · 下 | Unit 8 Quantifiers & Future Plans — **数量词辨析与一般将来时结构** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-quantifiers-there-future` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g8-indefinite-pronouns-freq` | 英语 · 8年级 · 上 | Unit 1 Indefinite Pronouns & Frequency — **复合不定代词与频度副词辨析** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g8-indefinite-pronouns-freq` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g8-future-predictions-if` | 英语 · 8年级 · 上 | Unit 7 Future Predictions & Quantities — **数量比较级（more/less/fewer）与感官系动词搭配** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g8-future-predictions-if` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g8-past-continuous-when-while` | 英语 · 8年级 · 下 | Unit 5 Past Continuous & Narratives — **过去进行时与 when/while 时间状语从句** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-past-continuous-when-while` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g9-exclamations-modals-deduction` | 英语 · 9年级 · 上 | Unit 8 Exclamatory Sentences & Modal Deduction — **感叹句（What/How）与情态动词表推测** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-exclamations-modals-deduction` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g9-relative-clauses-whose-prep` | 英语 · 9年级 · 下 | Unit 11 Relative Clauses Advanced — **定语从句关系词（that/which/whose/where）辨析** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-relative-clauses-whose-prep` | `pending_human` / `unreviewed` |
| B3 | `draft-en-g9-past-perfect-reported-speech` | 英语 · 9年级 · 下 | Unit 12 Past Perfect & Sequence of Tenses — **过去完成时与宾语从句时态呼应** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-past-perfect-reported-speech` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g7-sci-notation` | 数学 · 7年级 · 上 | 第1章 有理数 — **科学记数法、近似数与有理数乘方** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g7-sci-notation` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g7-angles-segments` | 数学 · 7年级 · 上 | 第4章 几何图形初步 — **线段中点、余角补角与角度换算** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g7-angles-segments` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g7-real-roots` | 数学 · 7年级 · 下 | 第6章 实数 — **平方根、算术平方根与立方根运算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-real-roots` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g7-coord-plane` | 数学 · 7年级 · 下 | 第7章 平面直角坐标系 — **象限坐标特征、点到坐标轴距离与平移** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-coord-plane` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g8-polygon-angles` | 数学 · 8年级 · 上 | 第11章 三角形 — **三角形三边关系、外角定理与多边形内角和** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-polygon-angles` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g8-factoring-formulas` | 数学 · 8年级 · 上 | 第14章 整式的乘法与因式分解 — **幂的运算、乘法公式与因式分解求值** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-factoring-formulas` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g8-radicals` | 数学 · 8年级 · 下 | 第16章 二次根式 — **二次根式有意义条件、化简与混合运算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-radicals` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g8-statistics-variance` | 数学 · 8年级 · 下 | 第20章 数据的分析 — **加权平均数、中位数、众数与方差** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g8-statistics-variance` | `pending_human` / `unreviewed` |
| B4 | `draft-math-g9-probability` | 数学 · 9年级 · 上 | 第25章 概率初步 — **古典概型、两步骰子与不放回抽样概率** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-probability` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g7-numbers-dates-time` | 英语 · 7年级 · 上 | Unit 5 Numbers, Dates & Time — **基数词、序数词、大数表达与年龄阶段** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-numbers-dates-time` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g7-wh-questions-price` | 英语 · 7年级 · 上 | Unit 7 Shopping & Wh-Questions — **特殊疑问词（价格/距离/建议）与购物交际** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-wh-questions-price` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g7-transport-spend-take` | 英语 · 7年级 · 下 | Unit 3 Transportation & Cost Verbs — **花费动词辨析（take / spend）与交通方式介词** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-transport-spend-take` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g7-ed-ing-adjectives` | 英语 · 7年级 · 下 | Unit 9 Feelings & Cause Conjunctions — **情感形容词（-ed / -ing）与原因表达（because / because of）** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-ed-ing-adjectives` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g8-too-to-so-that` | 英语 · 8年级 · 上 | Unit 6 Result & Purpose Structures — **结果与程度句型（too...to / enough to / such...that）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-too-to-so-that` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g8-advice-modals` | 英语 · 8年级 · 上 | Unit 10 Giving Advice & Warnings — **委婉建议与劝告句型（had better / Why not / Would you mind）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-advice-modals` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g8-phrasal-verbs-pronoun` | 英语 · 8年级 · 下 | Unit 2 Volunteering & Phrasal Verbs — **动副短语代词位置、alone/lonely 辨析与 used to 句型** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-phrasal-verbs-pronoun` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g8-fractions-one-of-superlative` | 英语 · 8年级 · 下 | Unit 7 Geography & Subject-Verb Agreement — **one of 最高级复数、分数表达与 the number of 主谓一致** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-fractions-one-of-superlative` | `pending_human` / `unreviewed` |
| B4 | `draft-en-g9-by-doing-it-adj-to-do` | 英语 · 9年级 · 上 | Unit 1 How We Learn & Formal It — **by + 动名词方式与形式宾语/主语 it 句型** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-by-doing-it-adj-to-do` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g7-profit-billing` | 数学 · 7年级 · 上 | 第3章 一元一次方程 — **商品打折利润、阶梯水费与双件盈亏方程应用** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-profit-billing` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g7-data-sampling` | 数学 · 7年级 · 下 | 第10章 数据的收集、整理与描述 — **频数频率、扇形圆心角与样本估计总体** | 筛查(基础) / 练习(巩固) / 复测(巩固) | SVG:1题；关联1点: `draft-math-g7-data-sampling` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g8-fraction-apps` | 数学 · 8年级 · 上 | 第15章 分式 — **分式化简求值、工程分式方程与整体代入** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-fraction-apps` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g8-midsegment-square` | 数学 · 8年级 · 下 | 第18章 平行四边形 — **三角形中位线、斜边中线与正方形最短路径** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:2题；关联1点: `draft-math-g8-midsegment-square` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g9-rotation-symmetry` | 数学 · 9年级 · 上 | 第23章 旋转 — **中心对称坐标、旋转角性质与扫过面积** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-rotation-symmetry` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g9-quadratic-apps` | 数学 · 9年级 · 上 | 第21章 一元二次方程 — **增长率模型、单循环赛场次与限墙矩形面积** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-quadratic-apps` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g9-quadratic-intersections` | 数学 · 9年级 · 下 | 第22章 二次函数 — **抛物线与 x 轴交点、平移规律与判别式范围** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-math-g9-quadratic-intersections` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g9-circle-tangent` | 数学 · 9年级 · 下 | 第24章 圆 — **圆内接四边形、切线长定理与直角三角形内切圆半径** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:1题；关联1点: `draft-math-g9-circle-tangent` | `pending_human` / `unreviewed` |
| B5 | `draft-math-g9-projections-views` | 数学 · 9年级 · 下 | 第29章 投影与视图 — **三视图尺寸还原、圆锥展开圆心角与平行投影** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-math-g9-projections-views` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g7-demonstratives-locations` | 英语 · 7年级 · 上 | Unit 4 Demonstratives & Prepositions of Place — **指示代词（this/that/these/those）与方位介词** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-demonstratives-locations` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g7-weather-irregular-past` | 英语 · 7年级 · 下 | Unit 7 Weather & Past Experiences — **天气提问句型与不规则动词一般过去式** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g7-weather-irregular-past` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g8-unless-as-long-as` | 英语 · 8年级 · 上 | Unit 10 Conditional Conjunctions & Imperatives — **条件连词（unless / as long as）与“祈使句 + or”结构** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-unless-as-long-as` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g8-perfect-adverbs-yet-already` | 英语 · 8年级 · 下 | Unit 8 Present Perfect Adverbs — **现在完成时副词与连词（yet / already / since / ever / never）** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-en-g8-perfect-adverbs-yet-already` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g9-correlative-conjunctions` | 英语 · 9年级 · 上 | Unit 3 Conjunctions & Proximity Agreement — **并列连词搭配与主谓一致（both / neither of / not only...but also）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-correlative-conjunctions` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g9-present-future-passive` | 英语 · 9年级 · 上 | Unit 6 Passive Voice Across Tenses — **一般现在/将来时被动语态与 need doing 主动表被动** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-present-future-passive` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g9-prefer-causative-make` | 英语 · 9年级 · 下 | Unit 9 Preferences & Causative Verbs — **使役动词 make 主动/被动用法与 prefer doing to doing** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-prefer-causative-make` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g9-whether-vs-if-wh-infinitive` | 英语 · 9年级 · 下 | Unit 11 Embedded Questions & Wh-Infinitives — **whether 禁用 if 场景与“疑问词 + 不定式”作宾语** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-whether-vs-if-wh-infinitive` | `pending_human` / `unreviewed` |
| B5 | `draft-en-g9-word-formation-affixes` | 英语 · 9年级 · 下 | Unit 13 Word Formation & Part-of-Speech — **派生构词法（前缀 im- 与后缀 -less / -tion）与词性转换** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-word-formation-affixes` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g7-numberline-sym` | 数学 · 7年级 · 上 | 第1章 有理数 — **数轴动点折叠、绝对值几何距离与相反数** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-numberline-sym` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g7-ray-clock-bisector` | 数学 · 7年级 · 上 | 第4章 几何图形初步 — **直线线段计数、钟面夹角与双角平分线模型** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-ray-clock-bisector` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g7-system-word-apps` | 数学 · 7年级 · 下 | 第8章 二元一次方程组 — **二元一次方程组实际应用（配套、行程与方案决策）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-system-word-apps` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g8-bisector-hl` | 数学 · 8年级 · 上 | 第12章 全等三角形 — **角平分线性质/判定、HL 直角全等与辅助线作法** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-bisector-hl` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g8-perp-bisector-equilateral` | 数学 · 8年级 · 上 | 第13章 轴对称 — **线段垂直平分线定理与等边三角形“30°角直角边”性质** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g8-perp-bisector-equilateral` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g8-linear-ineq-cost` | 数学 · 8年级 · 下 | 第19章 一次函数 — **一次函数象限符号、函数与不等式交点及阶梯最值** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g8-linear-ineq-cost` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g9-quadratic-methods` | 数学 · 9年级 · 上 | 第21章 一元二次方程 — **配方法、因式分解法解一元二次方程与换元整体根** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-quadratic-methods` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g9-circle-pos-arc` | 数学 · 9年级 · 上 | 第24章 圆 — **直线与圆位置关系、弧长公式与圆内接正多边形** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-circle-pos-arc` | `pending_human` / `unreviewed` |
| B6 | `draft-math-g9-trig-bearing-apps` | 数学 · 9年级 · 下 | 第28章 锐角三角函数 — **解直角三角形实际应用（仰角俯角、斜坡坡度与方位角）** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g9-trig-bearing-apps` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g7-plural-rules-can` | 英语 · 7年级 · 上 | Unit 4 School Objects & Abilities — **名词特殊与不规则复数及情态动词 can 表达能力** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-plural-rules-can` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g7-do-does-freq-order` | 英语 · 7年级 · 上 | Unit 5 Daily Routines & Adverbs of Frequency — **一般现在时助动词 do/does 转换与频度副词词序** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-do-does-freq-order` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g7-gerund-subj-double-obj` | 英语 · 7年级 · 下 | Unit 4 Activities & Giving Objects — **动名词作主语单数谓语与双宾语介词转换** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-gerund-subj-double-obj` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g8-as-as-comparative-and` | 英语 · 8年级 · 上 | Unit 3 Comparisons & Gradual Change — **同级比较（as...as）与双比较级表达“越来越……”** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-as-as-comparative-and` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g8-verb-infinitive-vs-gerund` | 英语 · 8年级 · 上 | Unit 5 Verb Patterns (to do vs. V-ing) — **高频动词后接不定式（to do）与动名词（doing）搭配辨析** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-verb-infinitive-vs-gerund` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g8-been-vs-gone-in-duration` | 英语 · 8年级 · 下 | Unit 9 Experience & Perfect Tense Nuances — **have been to / have gone to / have been in 辨析与延续性转换** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-been-vs-gone-in-duration` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g9-zero-passive-phrasal-passive` | 英语 · 9年级 · 上 | Unit 6 Special Passive Constructions — **主动表被动的无被动动词与短语动词被动保留介词** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-zero-passive-phrasal-passive` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g9-daily-responses-politeness` | 英语 · 9年级 · 上 | Unit 7 Social Etiquette & Situational Responses — **情景交际高频应答（致谢、请求允许与电话用语）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-daily-responses-politeness` | `pending_human` / `unreviewed` |
| B6 | `draft-en-g9-collective-time-agreement` | 英语 · 9年级 · 下 | Unit 12 Advanced Subject-Verb Agreement — **主谓一致高阶专题（a number of、时间距离整体与 each of）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-collective-time-agreement` | `pending_human` / `unreviewed` |

### 7.2 Volume 2（`draft-question-bank-vol2.json` — 18 知识点 / 54 题）

| 批次 | 知识点 ID | 学科 / 年级 / 学期 | 章节与标题 | 题型与难度分布 | 配图 / 关联知识点（中考） | 审核状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| B7 | `draft-math-g7-monomial-missing-term` | 数学 · 7年级 · 上 | 第2章 整式的加减 — **单项式系数次数、多项式项数及不含某项求参** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-monomial-missing-term` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g7-irrational-estimation` | 数学 · 7年级 · 下 | 第6章 实数 — **无理数概念辨析、无理数大小比较与整数/小数部分** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-irrational-estimation` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g7-ineq-apps-region` | 数学 · 7年级 · 下 | 第9章 不等式与不等式组 — **不等式组含参边界、整数解计数与预算采购上限** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g7-ineq-apps-region` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g8-triangle-altitudes-medians` | 数学 · 8年级 · 上 | 第11章 三角形 — **三角形中线等积分割、高线双解分类与凹四边形角模型** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-math-g8-triangle-altitudes-medians` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g8-pythagoras-converse-3d` | 数学 · 8年级 · 下 | 第17章 勾股定理 — **勾股逆定理判直角、矩形翻折方程与长方体最短表面路径** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:2题；关联1点: `draft-math-g8-pythagoras-converse-3d` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g8-varignon-trapezoid-square` | 数学 · 8年级 · 下 | 第18章 平行四边形 — **菱形对角线面积公式、中点四边形判定与正方形旋转全等** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:1题；关联1点: `draft-math-g8-varignon-trapezoid-square` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g9-frequency-tree-prob` | 数学 · 9年级 · 上 | 第25章 概率初步 — **大量试验频率估计概率、有/无放回抽取与函数点概率** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-math-g9-frequency-tree-prob` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g9-inverse-linear-combine` | 数学 · 9年级 · 下 | 第26章 反比例函数 — **正/一次函数与反比例交点对称、读图解不等式及 △AOB 面积** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-math-g9-inverse-linear-combine` | `pending_human` / `unreviewed` |
| B7 | `draft-math-g9-similarity-homothety` | 数学 · 9年级 · 下 | 第27章 相似 — **平行线分线段成比例、一线三直角相似与位似坐标变换** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:1题；关联1点: `draft-math-g9-similarity-homothety` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g7-be-subject-prep-basics` | 英语 · 7年级 · 上 | Unit 2 Possessives & Basic Questions — **易混缩略与物主代词（it’s/its、who’s/whose）及简略回答** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-be-subject-prep-basics` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g7-other-another-pronouns` | 英语 · 7年级 · 下 | Unit 6 Pronouns for Choice & Alternatives — **替代词 one/ones 与 other/the other/another 精确辨析** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-other-another-pronouns` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g7-sensory-conjunctions-logic` | 英语 · 7年级 · 下 | Unit 8 Daily Descriptions & Clause Connectors — **感官系动词后接形容词与并列连词（and/but/or/so）逻辑** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g7-sensory-conjunctions-logic` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g8-invitations-modals-refusal` | 英语 · 8年级 · 上 | Unit 9 Invitations, Obligations & Polite Refusals — **邀请委婉拒绝应答、客观义务 have to 过去式及可能推测 might** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-invitations-modals-refusal` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g8-until-so-that-no-matter` | 英语 · 8年级 · 下 | Unit 4 Advanced Adverbial Clauses — **状语从句进阶（not...until、so that 与 no matter how）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-until-so-that-no-matter` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g8-rise-raise-borrow-lend-pairs` | 英语 · 8年级 · 下 | Unit 5-6 Easily Confused Verb Pairs — **核心易混动词辨析（rise/raise、borrow/lend/keep 延续替换）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g8-rise-raise-borrow-lend-pairs` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g9-prep-which-whom-special-that` | 英语 · 9年级 · 上 | Unit 9 Attributive Clauses (Preposition + Relative Pronoun) — **“介词 + which/whom”定语从句与不定代词先行词只用 that** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-prep-which-whom-special-that` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g9-phrasal-verbs-context` | 英语 · 9年级 · 下 | Unit 11 Phrasal Verbs & Idiomatic Context — **中考核心动词短语语境辨析（look up / put off / turn down）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-phrasal-verbs-context` | `pending_human` / `unreviewed` |
| B7 | `draft-en-g9-so-neither-inversion-responses` | 英语 · 9年级 · 下 | Unit 14 Inversion & Emphatic Agreement — **“So/Neither + 助动词 + 主语”部分倒装与“So + 主语 + 助动词”** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-en-g9-so-neither-inversion-responses` | `pending_human` / `unreviewed` |

### 7.3 Volume 3（`draft-question-bank-vol3.json` — 50 知识点 / 150 题）

| 批次 | 知识点 ID | 学科 / 年级 / 学期 | 章节与标题 | 题型与难度分布 | 配图 / 关联知识点（中考） | 审核状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| B8 | `draft-cn-g7-pinyin-characters` | 语文 · 7年级 · 7上 | 基础积累 · 字音字形专题 — **常用多音字读音与易错形近字辨析** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-cn-g7-pinyin-characters` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g7-idioms-semantics` | 语文 · 7年级 · 7上 | 基础积累 · 词语与成语运用 — **词语感彩、语境辨析与高频成语误用防范** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g7-idioms-semantics` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g7-rhetoric-sentences` | 语文 · 7年级 · 7上 | 语言运用 · 修辞与病句修改 — **比喻拟人辨析与常见成分残缺/搭配不当修改** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g7-rhetoric-sentences` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g7-classical-particles` | 语文 · 7年级 · 7下 | 文言基础 · 常见虚词与通假字 — **文言虚词“之/而/以”基本用法与常见通假字** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g7-classical-particles` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g7-parallelism-coherence` | 语文 · 7年级 · 7下 | 语言运用 · 句式修辞与语句衔接 — **排比与对比作用及语段排序衔接连贯** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g7-parallelism-coherence` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g7-classics-reading` | 语文 · 7年级 · 7下 | 名著导读 · 经典必读著作常识 — **《朝花夕拾》《西游记》《骆驼祥子》核心常识辨析** | 筛查(基础) / 练习(巩固) / 复测(巩固) | 纯文；关联1点: `draft-cn-g7-classics-reading` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-news-elements` | 语文 · 8年级 · 8上 | 实用文体 · 新闻阅读与采写基础 — **消息六要素、新闻结构与标题导语压缩概括** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-news-elements` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-polysemy-ancient-modern` | 语文 · 8年级 · 8上 | 文言积累 · 一词多义与古今异义 — **文言实词一词多义语境区分与古今异义辨析** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-polysemy-ancient-modern` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-expository-methods` | 语文 · 8年级 · 8上 | 现代文阅读 · 事物与事理说明文 — **说明顺序与常见说明方法辨析及其表达效果** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-expository-methods` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-noncontinuous-text` | 语文 · 8年级 · 8下 | 实用阅读 · 非连续性文本信息筛选 — **多则材料对比提取、数值口径校准与客观推断** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-noncontinuous-text` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-couplets-calligraphy` | 语文 · 8年级 · 8下 | 传统文化 · 对联平仄与书法字体 — **对联词性结构对仗与仄起平收规则、汉字书法五体辨识** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-couplets-calligraphy` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g8-travelogue-prose` | 语文 · 8年级 · 8下 | 游记散文 · 写景线索与五种表达方式 — **游记“所至—所见—所感”线索梳理与五种表达方式准确辨别** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g8-travelogue-prose` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-argumentative-reading` | 语文 · 9年级 · 9上 | 议论文阅读 · 三要素与论证方法 — **议论文中心论点提取、事实/道理论据与常用论证方法辨析** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g9-argumentative-reading` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-fiction-elements` | 语文 · 9年级 · 9上 | 小说阅读 · 人物、环境与情节 — **小说三要素分析：自然环境描写作用与人物描写手法辨识** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g9-fiction-elements` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-poetry-imagery` | 语文 · 9年级 · 9上 | 古诗词鉴赏 · 意象与炼字 — **古诗词典型意象文化内涵与“诗眼/炼字”赏析思路** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-cn-g9-poetry-imagery` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-classical-syntax` | 语文 · 9年级 · 9下 | 文言进阶 · 特殊句式与词类活用 — **判断句、倒装句（宾语前置/状语后置）与常见词类活用** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-cn-g9-classical-syntax` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-classical-transfer-prose` | 语文 · 9年级 · 9下 | 迁移阅读 · 实词迁移与主旨关键句 — **课内外文言常见实词（顾/间/遗/信/诚）迁移推断与散文主旨句抓取** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-cn-g9-classical-transfer-prose` | `pending_human` / `unreviewed` |
| B8 | `draft-cn-g9-communication-punctuation` | 语文 · 9年级 · 9下 | 语言规范 · 谦敬得体与标点符号 — **社交谦敬辞准确使用及顿号、分号、引号末端点号规范** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-cn-g9-communication-punctuation` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-motion-speed` | 物理 · 8年级 · 8上 | 第1章 机械运动 — **参照物相对性、单位换算（m/s ↔ km/h）与平均速度计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-motion-speed` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-sound-properties` | 物理 · 8年级 · 8上 | 第2章 声现象 — **声音产生传播条件、三特性辨析（音调/响度/音色）与噪声控制** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-sound-properties` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-phase-changes` | 物理 · 8年级 · 8上 | 第3章 物态变化 — **六种物态变化吸放热判别及晶体熔化/水沸腾温度曲线** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-phase-changes` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-optics-reflection-refraction` | 物理 · 8年级 · 8上 | 第4章 光现象 — **光的直线传播、反射角计算、平面镜等大虚像及光的折射** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-optics-reflection-refraction` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-convex-lens-imaging` | 物理 · 8年级 · 8上 | 第5章 透镜及其应用 — **凸透镜三段成像规律（照相机/投影仪/放大镜）与近远视矫正** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-phy-g8-convex-lens-imaging` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-density-measurement` | 物理 · 8年级 · 8下 | 第6章 质量与密度 — **质量属性、密度定义式 ρ = m / V 单位换算与空心体积判定** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-density-measurement` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-inertia-equilibrium` | 物理 · 8年级 · 8下 | 第7-8章 力、运动与平衡 — **牛顿第一定律、惯性大小唯一决定因素及二力平衡与滑动摩擦力** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-inertia-equilibrium` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-pressure-liquid` | 物理 · 8年级 · 8下 | 第9章 压强 — **固体压强 p = F / S、液体压强 p = ρgh 计算与连通器应用** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-pressure-liquid` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-buoyancy-archimedes` | 物理 · 8年级 · 8下 | 第10章 浮力 — **称重法、阿基米德原理 F_浮 = ρ_液 g V_排 与漂浮/悬浮判定** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g8-buoyancy-archimedes` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g8-work-power-pulley` | 物理 · 8年级 · 8下 | 第11-12章 功、功率与简单机械 — **做功两要素、功率计算 P = W / t 及滑轮组机械效率计算** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:1题；关联1点: `draft-phy-g8-work-power-pulley` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-heat-specific-capacity` | 物理 · 9年级 · 9上 | 第13-14章 内能与比热容 — **改变内能两种方式、比热容物理意义与吸放热公式 Q = cmΔt** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g9-heat-specific-capacity` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-circuits-meters` | 物理 · 9年级 · 9上 | 第15-16章 电流电路与电压电阻 — **串并联电路识别、电流电压规律及电表“去表法/短路判定”** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:2题；关联1点: `draft-phy-g9-circuits-meters` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-ohm-dynamic-circuit` | 物理 · 9年级 · 9上 | 第17章 欧姆定律 — **欧姆定律 I = U / R 计算与串联/并联滑动变阻器动态分析** | 筛查(基础) / 练习(巩固) / 复测(综合) | SVG:2题；关联1点: `draft-phy-g9-ohm-dynamic-circuit` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-household-safety` | 物理 · 9年级 · 9上 | 第19章 生活用电 — **家庭电路连接顺序、开关与三孔插座规范及安全用电原则** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-phy-g9-household-safety` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-electric-power-joule` | 物理 · 9年级 · 9下 | 第18章 电功率 — **电功单位 kW·h ↔ J 换算、电功率 P = UI 与焦耳定律 Q = I²Rt** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-phy-g9-electric-power-joule` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-rated-actual-power` | 物理 · 9年级 · 9下 | 第18章 额定功率与多挡位电路 — **实际功率对比（U²/R 与 I²R 选式技巧）及电热器高/低温挡识别** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-phy-g9-rated-actual-power` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-electromagnetism` | 物理 · 9年级 · 9下 | 第20章 电与磁 — **电流磁效应（奥斯特）、右手螺旋定则（安培定则）与电/发电机原理** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-phy-g9-electromagnetism` | `pending_human` / `unreviewed` |
| B9 | `draft-phy-g9-energy-conservation` | 物理 · 9年级 · 9下 | 第21-22章 信息与能源 — **能源分类（可再生/不可再生、一/二次能源）、电磁波波速公式及能量守恒** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-phy-g9-energy-conservation` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-changes-properties` | 化学 · 9年级 · 9上 | 第1单元 走进化学世界 — **物理变化与化学变化本质区别及物质性质表述区分** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-changes-properties` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-lab-operations` | 化学 · 9年级 · 9上 | 第1单元 化学实验基本技能 — **量筒仰俯读数误差、酒精灯熄灭、浓硫酸稀释与固液取用规范** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-lab-operations` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-air-oxygen` | 化学 · 9年级 · 9上 | 第2单元 我们周围的空气 — **空气组成体积分数、氧气助燃检验与催化剂“一变二不变”特性** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-air-oxygen` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-atoms-periodic-table` | 化学 · 9年级 · 9上 | 第3单元 物质构成的奥秘 — **原子核结构等式、离子得失电子与元素周期表单元格信息计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-atoms-periodic-table` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-formula-valence` | 化学 · 9年级 · 9上 | 第4单元 自然界的水 · 化学式与化合价 — **单质/氧化物分类、化合价代数和为零计算及化学式质量分数** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-formula-valence` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-mass-conservation` | 化学 · 9年级 · 9上 | 第5单元 化学方程式 — **质量守恒定律“六个不变”、密闭反应表分析与过量计算** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-chem-g9-mass-conservation` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-carbon-combustion` | 化学 · 9年级 · 9上 | 第6-7单元 碳、二氧化碳与燃烧灭火 — **碳单质物理差异微因、CO₂ 制取验满收集装置及燃烧灭火条件** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-chem-g9-carbon-combustion` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-metal-activity` | 化学 · 9年级 · 9下 | 第8单元 金属和金属材料 — **金属活动性顺序、Fe 与 CuSO₄ 置换增减重及混合盐滤液滤渣顺序判断** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-chem-g9-metal-activity` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-solubility-curve` | 化学 · 9年级 · 9下 | 第9单元 溶液与溶解度 — **饱和溶液判别转化、溶解度数值换算（100g 溶剂）与溶解度曲线读图** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-chem-g9-solubility-curve` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-solution-concentration` | 化学 · 9年级 · 9下 | 第9单元 溶质质量分数 — **饱和溶液质量分数转换 w = S/(100+S) 与溶液稀释守恒计算** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-solution-concentration` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-acids-bases-ph` | 化学 · 9年级 · 9下 | 第10单元 常见的酸和碱 — **浓盐酸挥发与浓硫酸吸水敞口变化、NaOH 变质及 pH 试纸测法** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-acids-bases-ph` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-neutralization-metathesis` | 化学 · 9年级 · 9下 | 第10-11单元 中和反应与复分解 — **酸碱中和微观实质（H⁺ + OH⁻ = H₂O）与复分解反应及离子共存判据** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-chem-g9-neutralization-metathesis` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-fertilizers-materials` | 化学 · 9年级 · 9下 | 第11-12单元 化学肥料与化学材料 — **化肥识别（复合肥、铵态氮肥忌碱性）与合成高分子/天然/复合材料区分** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-chem-g9-fertilizers-materials` | `pending_human` / `unreviewed` |
| B10 | `draft-chem-g9-separation-identification` | 化学 · 9年级 · 9下 | 专项突破 · 物质检验、鉴别与除杂 — **除杂“不增不减易分离”三原则及常见气体/溶液典型提纯策略** | 筛查(基础) / 练习(巩固) / 复测(综合) | 纯文；关联1点: `draft-chem-g9-separation-identification` | `pending_human` / `unreviewed` |

### 7.4 Volume 4（`draft-question-bank-vol4.json` — 69 知识点 / 207 题）

| 批次 | 知识点 ID | 学科 / 年级 / 学期 | 章节与标题 | 题型与难度分布 | 配图 / 关联知识点（中考） | 审核状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| B11 | `draft-bio-g7-ecosystem-food-chain` | 生物 · 7年级 · 7上 | 第一单元 生物和生物圈 — **生物与环境、生态系统组成与食物链书写规范及能量传递** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-ecosystem-food-chain` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-microscope-cells` | 生物 · 7年级 · 7上 | 第二单元 生物体的结构层次 — **光学显微镜放大倍数、成像特点（倒像与同向移片）及动植物细胞结构** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-bio-g7-microscope-cells` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-cell-division-differentiation` | 生物 · 7年级 · 7上 | 第二单元 细胞怎样构成生物体 — **细胞分裂（染色体复制与均分）、细胞分化形成组织及动植物结构层次差异** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-cell-division-differentiation` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-photosynthesis-respiration` | 生物 · 7年级 · 7上 | 第三单元 生物圈中的绿色植物 — **绿色植物光合作用、呼吸作用与蒸腾作用的原料、产物及农业应用** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-photosynthesis-respiration` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-digestion-absorption` | 生物 · 7年级 · 7下 | 第四单元 生物圈中的人 · 人体的营养 — **三大营养物质（淀粉/蛋白质/脂肪）消化部位与酶、小肠吸收适应特点** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-digestion-absorption` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-respiration-circulation` | 生物 · 7年级 · 7下 | 人体的呼吸与体内物质的运输 — **肺与外界气体交换（膈肌收缩吸气）、血液循环双路径（体循环/肺循环）与心脏瓣膜** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-bio-g7-respiration-circulation` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-urine-formation` | 生物 · 7年级 · 7下 | 第五章 人体内废物的排出 — **肾单位结构（肾小球、肾小囊、肾小管）及原尿与终尿（过滤+重吸收）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-urine-formation` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g7-nervous-hormone-regulation` | 生物 · 7年级 · 7下 | 第六章 人体生命活动的调节 — **反射弧五环节与简单/复杂反射、近视成因（晶状体曲度过大）及胰岛素等激素调节** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g7-nervous-hormone-regulation` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-animal-groups-locomotion` | 生物 · 8年级 · 8上 | 第五单元 生物圈中的其他生物 — **脊椎动物（鱼/两栖/爬行/鸟/哺乳）特征与无脊椎动物代表、运动系统（骨-关节-肌肉）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-animal-groups-locomotion` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-animal-behavior-ecology` | 生物 · 8年级 · 8上 | 动物的运动和行为 · 在生物圈中的作用 — **先天性行为与学习行为区分、社会行为分工及动物在物质循环与传粉中的作用** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-animal-behavior-ecology` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-microbes-bacteria-fungi-virus` | 生物 · 8年级 · 8上 | 第四章 细菌和真菌 · 第五章 病毒 — **细菌、真菌（酵母菌/青霉）与病毒结构对比，发酵应用与人类生活关系** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-microbes-bacteria-fungi-virus` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-biodiversity-classification` | 生物 · 8年级 · 8上 | 第六单元 生物的多样性及其保护 — **生物分类七级阶元（界门纲目科属种）、多样性三层次与就地保护核心措施** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-biodiversity-classification` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-reproduction-development` | 生物 · 8年级 · 8下 | 第七单元 第一章 生物的生殖和发育 — **有性/无性生殖（嫁接成活关键与果实性状归属）及昆虫完全与不完全变态发育** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-reproduction-development` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-genetics-probability` | 生物 · 8年级 · 8下 | 第二章 生物的遗传和变异 — **基因-DNA-染色体层次关系、孟德尔单基因显隐性分离比及伴性生殖性别概率** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-genetics-probability` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-evolution-natural-selection` | 生物 · 8年级 · 8下 | 第三章 生命起源和生物进化 — **生物进化总趋势（化石证据）与达尔文自然选择学说（解释抗药性/长颈鹿）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-evolution-natural-selection` | `pending_human` / `unreviewed` |
| B11 | `draft-bio-g8-immunity-infectious-health` | 生物 · 8年级 · 8下 | 第八单元 健康地生活 — **传染病三环节及预防措施，特异性/非特异性免疫（抗原/抗体）与安全用药急救** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-bio-g8-immunity-infectious-health` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-lat-lon-hemisphere` | 地理 · 7年级 · 7上 | 第一章 地球和地图 · 经纬网 — **经纬度判读（东增东经/北增北纬）及东西半球分界线（20°W 与 160°E）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-lat-lon-hemisphere` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-earth-rotation-revolution` | 地理 · 7年级 · 7上 | 地球的运动 — **地球自转（昼夜更替与时差）与公转（二分二至、太阳直射点与昼夜长短）** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-geo-g7-earth-rotation-revolution` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-maps-contour-terrain` | 地理 · 7年级 · 7上 | 地图的阅读与地形图判读 — **比例尺计算与详略对比、等高线地形部位（山脊/山谷/陡崖）与海拔相对高度** | 筛查(基础) / 练习(巩固) / 复测(应用) | SVG:1题；关联1点: `draft-geo-g7-maps-contour-terrain` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-climate-plates` | 地理 · 7年级 · 7上 | 陆地海洋与世界的气候 — **板块构造学说（环太平洋与地中海-喜马拉雅带）与气温垂直递减计算（每升高100m降0.6℃）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-climate-plates` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-asia-japan-sea` | 地理 · 7年级 · 7下 | 认识大洲与邻近地区（亚洲·日本·东南亚） — **亚洲地势与放射状水系及季风气候特点；日本工业沿海分布与东南亚（马六甲海峡）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-asia-japan-sea` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-india-russia-mideast-eu` | 地理 · 7年级 · 7下 | 印度·俄罗斯·中东·欧洲西部 — **印度水旱灾害（西南季风）、俄罗斯交通铁路分布、中东石油与水匮乏及欧洲西部畜牧业** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-india-russia-mideast-eu` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-africa-australia-usa-brazil` | 地理 · 7年级 · 7下 | 东半球其他地区与西半球（撒哈拉以南非洲·澳大利亚·美国·巴西） — **非洲“人地粮”问题与澳大利亚三大美称、美国农业带专业化、巴西热带雨林保护** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-africa-australia-usa-brazil` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g7-polar-regions` | 地理 · 7年级 · 7下 | 第十章 极地地区 — **南极与北极自然环境差异、代表动物（企鹅/北极熊）及极地科考最佳月份与环保公约** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g7-polar-regions` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-china-territory-population` | 地理 · 8年级 · 8上 | 第一单元 从世界看中国 — **中国地理位置、邻国与濒临四海（渤/黄/东/南）及人口界线（黑河-腾冲一线）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-china-territory-population` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-china-terrain-climate-rivers` | 地理 · 8年级 · 8上 | 第二章 中国的自然环境 — **三级阶梯地形地势（西高东低影响）及气候特点，长江“水能宝库/黄金水道”与黄河治理** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-china-terrain-climate-rivers` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-china-resources-disasters` | 地理 · 8年级 · 8上 | 第三章 中国的自然资源与气象灾害 — **自然资源“总量大、人均少”特征、南水北调（解决空间不均）与耕地红线保护** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-china-resources-disasters` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-china-agriculture-industry-transport` | 地理 · 8年级 · 8上 | 第四章 中国的经济发展 — **“因地制宜”发展农业、高新技术产业主导因素（科技人才）及五种现代交通运输选择** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-china-agriculture-industry-transport` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-four-regions-north-south` | 地理 · 8年级 · 8下 | 第五—七章 中国地理差异 · 北方与南方地区 — **四大地理区域界线及主导因素；北方（黑/黄土地、华北春旱）与南方（湿热红壤、水乡长三角/港澳台）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-four-regions-north-south` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-northwest-arid-oasis` | 地理 · 8年级 · 8下 | 第八章 西北地区 — **西北“干旱”特征（由东向西植被递变）、塔里木盆地绿洲农业（坎儿井与瓜果甜）与西气东输** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-northwest-arid-oasis` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-qinghai-tibet-river-valley` | 地理 · 8年级 · 8下 | 第九章 青藏地区 — **青藏“高寒”特征与河谷农业（雅鲁藏布江/湟水谷地）、三江源生态涵养与珍稀动物保护** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-qinghai-tibet-river-valley` | `pending_human` / `unreviewed` |
| B12 | `draft-geo-g8-china-in-world-sustainable` | 地理 · 8年级 · 8下 | 第十章 中国在世界中 — **区域协调（生态安全与碳中和绿色发展）及世界重要合作组织（一带一路/人类命运共同体）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-geo-g8-china-in-world-sustainable` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-shangyang-dujiangyan` | 历史 · 7年级 · 7上 | 第二单元 夏商周时期 · 战国时期的社会变化 — **商鞅变法核心举措及历史影响，战国水利工程都江堰（李冰）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-shangyang-dujiangyan` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-hundred-schools` | 历史 · 7年级 · 7上 | 百家争鸣 · 东周思想文化繁荣 — **春秋战国儒、道、墨、法四大学派代表人物及其核心治国/处世主张** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-hundred-schools` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-qin-han-unification` | 历史 · 7年级 · 7上 | 第三单元 秦汉时期：统一多民族国家的建立和巩固 — **秦始皇中央集权制与统一度量衡文字、汉武帝“推恩令”大一统与丝绸之路（西域都护）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-qin-han-unification` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-sui-tang-keju` | 历史 · 7年级 · 7下 | 第一单元 隋唐时期：繁荣与开放的时代 — **科举制确立完善及影响、大运河枢纽、唐太宗“贞观之治”与玄奘/鉴真文化交流** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-sui-tang-keju` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-song-yuan-economy-tech` | 历史 · 7年级 · 7下 | 第二单元 辽宋夏金元时期：民族关系发展和社会变化 — **经济重心南移完成（南宋）、纸币交子、都市坊市打破、元朝行省制与四大发明外传** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-song-yuan-economy-tech` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g7-ming-qing-consolidation-closed-door` | 历史 · 7年级 · 7下 | 第三单元 明清时期：统一多民族国家的巩固与发展 — **郑和下西洋与戚继光抗倭、郑成功收复台湾与清朝管辖新疆西藏，以及清“闭关锁国”后果** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g7-ming-qing-consolidation-closed-door` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-unequal-treaties-semi-colonial` | 历史 · 8年级 · 8上 | 第一—二单元 中国开始沦为半殖民地半封建社会与列强侵华加剧 — **《南京条约》(1842)、《马关条约》(1895)与《辛丑条约》(1901)对中国社会性质的三步沉沦** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-unequal-treaties-semi-colonial` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-modernization-four-stages` | 历史 · 8年级 · 8上 | 第二—四单元 近代化的早期探索 — **洋务运动（器物）、戊戌变法/辛亥革命（制度）、新文化运动（思想）探索演进** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-modernization-four-stages` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-may4th-cpc-longmarch` | 历史 · 8年级 · 8上 | 第四—五单元 新民主主义革命的开始与国共合作对峙 — **五四运动、中共一大诞生(1921)、井冈山道路与长征遵义会议(1935)** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-may4th-cpc-longmarch` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-war-of-resistance-liberation` | 历史 · 8年级 · 8上 | 第六—七单元 中华民族的抗日战争与人民解放战争 — **九一八、西安事变、七七全民族抗战与抗战胜利伟大意义；渡江战役解放南京** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-war-of-resistance-liberation` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-prc-founding-first-five-year` | 历史 · 8年级 · 8下 | 第一—二单元 中华人民共和国的成立、巩固与社会主义制度建立 — **开国大典(1949)、土地改革与抗美援朝、“一五计划”工业化与第一部宪法(1954)、三大改造** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-prc-founding-first-five-year` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-reform-opening-special-zones` | 历史 · 8年级 · 8下 | 第三单元 中国特色社会主义道路 — **中共十一届三中全会(1978)伟大转折、家庭联产承包责任制、四大经济特区(1980)与市场经济体制** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-reform-opening-special-zones` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g8-ethnic-one-country-diplomacy` | 历史 · 8年级 · 8下 | 第四—五单元 民族团结、祖国统一与国防外交 — **民族区域自治制度与一国两制港澳回归(1997/1999)；和平共处五项原则与1971重返联合国** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g8-ethnic-one-country-diplomacy` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-ancient-civilizations-law` | 历史 · 9年级 · 9上 | 第一—二单元 古代亚非文明与古代欧洲文明 — **金字塔、《汉谟拉比法典》与种姓制度；雅典奴隶制民主政治局限性及《十二铜表法》** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-ancient-civilizations-law` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-renaissance-voyages-revolutions` | 历史 · 9年级 · 9上 | 第五—六单元 走向近代与资本主义制度的初步确立 — **文艺复兴（人文主义）、新航路开辟（哥伦布/麦哲伦）及英美法早期宪政文献** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-renaissance-voyages-revolutions` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-first-ind-rev-marxism` | 历史 · 9年级 · 9上 | 第七单元 工业革命和国际共产主义运动的兴起 — **英国工业革命（哈格里夫斯/瓦特蒸汽机/斯蒂芬森）“蒸汽时代”与《共产党宣言》(1848)** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-first-ind-rev-marxism` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-second-ind-rev-wwi-newdeal` | 历史 · 9年级 · 9下 | 第二—四单元 第二次工业革命、一战后体系与大危机应对 — **第二次工业革命（美德领先“电气时代”）与一战后“凡尔赛-华盛顿体系”、十月革命及罗斯福新政** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-second-ind-rev-wwi-newdeal` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-wwii-united-front` | 历史 · 9年级 · 9下 | 第四单元 经济大危机和第二次世界大战 — **《联合国家宣言》(1942)、斯大林格勒保卫战转折(1942-43)、诺曼底登陆与雅尔塔格局** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-wwii-united-front` | `pending_human` / `unreviewed` |
| B13 | `draft-hist-g9-cold-war-multipolar` | 历史 · 9年级 · 9下 | 第五—六单元 二战后的世界变化与走向和平发展的世界 — **冷战（杜鲁门主义、马歇尔计划、北约华约两极格局）、欧洲联合、1991苏联解体与多极化/全球化** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-hist-g9-cold-war-multipolar` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-dream-learning-self` | 道德与法治 · 7年级 · 7上 | 第一单元 成长的节拍（少年有梦·学习·认识自己） — **少年梦想与时代脉搏、学会科学学习及全面客观认识与接纳自己** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-dream-learning-self` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-friendship-teachers-family` | 道德与法治 · 7年级 · 7上 | 第二—三单元 友谊、师长情谊与亲情 — **交友原则与网络交往保护、尊重风格不同老师及正确面对批评、孝亲敬长与亲子沟通** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-friendship-teachers-family` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-life-safety-resilience` | 道德与法治 · 7年级 · 7上 | 第四单元 生命的思考 — **生命敬畏与养护身体安全自救、抗击挫折增强韧性，在平凡创造中书写生命价值** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-life-safety-resilience` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-emotions-collective` | 道德与法治 · 7年级 · 7下 | 第一—三单元 青春情绪调控与在集体中成长 — **情绪调控四大合理方法（改变认知评价等）与个人利益、集体共同愿景及角色冲突应对** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-emotions-collective` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-law-features-minor-protection` | 道德与法治 · 7年级 · 7下 | 第四单元 走进法治天地 — **法律三大特征（区别于道德与校规）及《未成年人保护法》“六大保护”防线识别** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-law-features-minor-protection` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g7-rule-of-law-citizen-action` | 道德与法治 · 7年级 · 7下 | 第四单元 走进法治天地 · 依法办事 — **建设法治中国总前提与依法办事（学会尊法、学法、守法、用法），法律既规范又保护人们生活** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g7-rule-of-law-citizen-action` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-internet-rules-freedom-honesty` | 道德与法治 · 8年级 · 8上 | 第一—二单元 走进社会生活（合理利用网络·社会规则·以礼待人·诚实守信） — **网络两面性与媒介素养（不信谣不传谣）、社会规则划定自由边界、诚信是安身立命之本** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-internet-rules-freedom-honesty` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-violation-vs-crime-rights-defense` | 道德与法治 · 8年级 · 8上 | 第二单元 第五课 做守法的公民 — **民事/行政一般违法与刑事犯罪三大本质特征区别、诉讼途径区分及见义勇为善用法律维权** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-violation-vs-crime-rights-defense` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-responsibility-national-security` | 道德与法治 · 8年级 · 8上 | 第三—四单元 勇担社会责任与维护国家利益 — **责任与角色、关爱服务社会价值、坚持国家利益至上及总体国家安全观** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-responsibility-national-security` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-constitution-supremacy` | 道德与法治 · 8年级 · 8下 | 第一单元 坚持宪法至上 — **宪法核心原则（一切权力属于人民、尊重保障人权）、宪法是根本法具有最高效力、权力规范运行** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-constitution-supremacy` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-rights-duties-unity` | 道德与法治 · 8年级 · 8下 | 第二单元 理解权利义务 — **选举权与被选举权(年满18周岁基本政治权利)、劳动/受教育(既是权利又是义务)、权利义务相统一** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-rights-duties-unity` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g8-state-institutions-system` | 道德与法治 · 8年级 · 8下 | 第三—四单元 我国国家制度与国家机构、公平正义 — **人民代表大会(根本)与三大基本政治制度、国家机构职权精准区分（人大/政府/监委/法院/检察院）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g8-state-institutions-system` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-reform-innovation-people` | 道德与法治 · 9年级 · 9上 | 第一单元 富强与创新 — **以人民为中心/共同富裕（非同时同步）及科教兴国战略（科技第一生产力/人才第一资源/创新第一动力/教育基石）** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-reform-innovation-people` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-democracy-rule-of-law` | 道德与法治 · 9年级 · 9上 | 第二单元 民主与法治 — **全过程人民民主特点（最广泛/最真实/最管用）及公民参与途径、依法行政核心与厉行法治十六字** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-democracy-rule-of-law` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-culture-values-green-earth` | 道德与法治 · 9年级 · 9上 | 第三单元 文明与家园 — **中华文化创造性转化创新性发展与民族精神、人口老龄化新特征及“绿水青山”生态国策** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-culture-values-green-earth` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-global-shared-future` | 道德与法治 · 9年级 · 9下 | 第一单元 我们共同的世界 — **经济全球化与文化多样性（尊重差异平等交流）、人类命运共同体中国方案与和平发展主题** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-global-shared-future` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-china-responsibility-domestic-circulation` | 道德与法治 · 9年级 · 9下 | 第二单元 世界舞台上的中国 — **中国担当不推诿（兼济天下+国际影响领导力定位准确）、双循环新发展格局与高质量发展首要任务** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-china-responsibility-domestic-circulation` | `pending_human` / `unreviewed` |
| B14 | `draft-ethics-g9-youth-career-future-lifelong` | 道德与法治 · 9年级 · 9下 | 第三单元 走向未来的少年 — **升学职业规划（兴趣/能力/国家需求与职业无贵贱）、敬业精神与终身学习意识** | 筛查(基础) / 练习(巩固) / 复测(应用) | 纯文；关联1点: `draft-ethics-g9-youth-career-future-lifelong` | `pending_human` / `unreviewed` |

### 7.5 Volume 5（`draft-question-bank-vol5-zhongkao.json` — 38 知识点 / 114 题）

| 批次 | 知识点 ID | 学科 / 年级 / 学期 | 章节与标题 | 题型与难度分布 | 配图 / 关联知识点（中考） | 审核状态 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| B15 | `draft-zk-math-quadratic-geometry` | 中考综合复习 · 9年级 · 9下 | 中考专题一 · 二次函数与几何动点面积/存在性综合 — **抛物线交点、竖直“铅垂法”求斜三角形最值及等腰存在性综合** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:1题；关联3点: `draft-math-g9-quadratic-func`, `draft-math-g9-quadratic-intersections`, `draft-math-g7-coord-plane` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-math-circle-similarity-trig` | 中考综合复习 · 9年级 · 9下 | 中考专题二 · 圆、切线、相似与锐角三角函数融合 — **直径所对圆周角 + 切线垂半径构造直角与相似三角函数求线段长** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:1题；关联4点: `draft-math-g9-circle`, `draft-math-g9-circle-tangent`, `draft-math-g9-similarity`, `draft-math-g9-trig` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-math-statistics-system-modeling` | 中考综合复习 · 9年级 · 9下 | 中考专题三 · 方程/不等式方案优化、一次函数与统计决策综合 — **二元方程求单价、不等式定方案边界、一次函数求最省费用及样本统计分析** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-math-g7-system-word-apps`, `draft-math-g8-linear-func`, `draft-math-g8-linear-ineq-cost`, `draft-math-g8-statistics-variance` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-math-transformation-extremum` | 中考综合复习 · 9年级 · 9下 | 中考专题四 · 三大几何变换（平移、对称最值、旋转手拉手） — **将军饮马对称最值、旋转手拉手全等与矩形折叠方程建模** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-math-g8-pythagoras`, `draft-math-g8-midsegment-square`, `draft-math-g9-rotation-symmetry`, `draft-math-g8-congruence` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-phy-mechanics-buoyancy-efficiency` | 中考综合复习 · 9年级 · 9下 | 中考专题五 · 压强、浮力与机械效率大综合 — **液体压强计算 + 浮沉平衡推导及滑轮组打捞水下物体机械效率转换** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-phy-g8-pressure-liquid`, `draft-phy-g8-buoyancy-archimedes`, `draft-phy-g8-work-power-pulley` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-phy-electricity-dynamic-heater` | 中考综合复习 · 9年级 · 9下 | 中考专题六 · 动态电路极值范围与多档位电热器 — **电热器高低温档转换计算、动态电路电流表/电压表安全极值区间及电热效率** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:1题；关联4点: `draft-phy-g9-circuits-meters`, `draft-phy-g9-ohm-dynamic-circuit`, `draft-phy-g9-electric-power-joule`, `draft-phy-g9-rated-actual-power` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-phy-optics-heat-calorimetry` | 中考综合复习 · 9年级 · 9下 | 中考专题七 · 热值热效率、物态变化与凸透镜动态规律 — **燃料热值与热机效率计算、物态吸放热调控及凸透镜“物近像远像变大”规律** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-phy-g8-phase-changes`, `draft-phy-g8-convex-lens-imaging`, `draft-phy-g9-heat-specific-capacity` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-phy-experiment-inquiry-design` | 中考综合复习 · 9年级 · 9下 | 中考专题八 · 电学与力学中考常考实验故障及误差剖析 — **伏安法故障判别（断路/短路）、密度测量顺序误差分析及多次测量目的区别** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-phy-g8-density-measurement`, `draft-phy-g9-ohm-dynamic-circuit`, `draft-phy-g9-rated-actual-power` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-chem-gas-prep-purification` | 中考综合复习 · 9年级 · 9下 | 中考专题九 · 气体的综合制取、除杂洗气与万能瓶分析 — **多功能“万能瓶”进出气判断、洗气除杂顺序（先除杂后干燥）及可燃性气体产物检验** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:1题；关联3点: `draft-chem-g9-air-oxygen`, `draft-chem-g9-carbon-combustion`, `draft-chem-g9-separation-identification` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-chem-metals-solution-flow` | 中考综合复习 · 9年级 · 9下 | 中考专题十 · 金属活动性与溶解度曲线工业流程综合 — **金属置换“优先反应顺序”判断滤渣滤液成分与溶解度降温析晶定量计算** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-chem-g9-metal-activity`, `draft-chem-g9-solubility-curve`, `draft-chem-g9-solution-concentration` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-chem-acid-base-salt-inference` | 中考综合复习 · 9年级 · 9下 | 中考专题十一 · 酸碱盐转化框图推断、离子共存与中和 pH 曲线 — **石灰石-生石灰-熟石灰-烧碱三角转换、无色强碱/强酸离子共存与 pH 曲线分析** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-chem-g9-acids-bases-ph`, `draft-chem-g9-neutralization-metathesis`, `draft-chem-g9-separation-identification` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-chem-stoichiometry-mixed-sample` | 中考综合复习 · 9年级 · 9下 | 中考专题十二 · 化学方程式与质量守恒差量法综合计算 — **质量守恒气体差量法推算杂质纯度、产气量推算原溶液质量分数及纯度判断** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-chem-g9-mass-conservation`, `draft-chem-g9-solution-concentration`, `draft-chem-g9-formula-valence` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-stem-photosynthesis-carbon-neutral` | 中考综合复习 · 9年级 · 9下 | 中考跨学科专题一 · “碳达峰·碳中和”生物+化学+地理/能源综合 — **自然碳汇光合固定 + 化学碳捕集转化（加氢制甲醇）及氢能清洁热量计算** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-bio-g7-photosynthesis-respiration`, `draft-chem-g9-carbon-combustion`, `draft-geo-g8-china-in-world-sustainable` | `pending_human` / `unreviewed` |
| B15 | `draft-zk-stem-measurement-sensor-circuits` | 中考综合复习 · 9年级 · 9下 | 中考跨学科专题二 · 物理传感器电路与数学函数建模综合 — **压敏电阻安全监测：保护电阻作用 + 数学一次/反比例函数求解物理安全极限** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-phy-g9-ohm-dynamic-circuit`, `draft-math-g8-linear-func`, `draft-math-g9-inverse-prop` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-literary-reading-craft` | 中考综合复习 · 9年级 · 9下 | 中考语文专题一 · 文学类阅读（小说/散文赏析与主旨深度把握） — **环境描写多层作用、关键语句/标题双关意蕴及写作人称叙述视角** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联2点: `draft-cn-g8-travelogue-prose`, `draft-cn-g9-fiction-elements` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-classical-contrast-reading` | 中考综合复习 · 9年级 · 9下 | 中考语文专题二 · 课内外文言文比较阅读迁移 — **课内已知文言实虚词迁移推理课外文本、一词多义辨析及忠于字面“直译为主”翻译准则** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-cn-g7-classical-particles`, `draft-cn-g8-polysemy-ancient-modern`, `draft-cn-g9-classical-syntax`, `draft-cn-g9-classical-transfer-prose` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-poetry-appreciation-allusion` | 中考综合复习 · 9年级 · 9下 | 中考语文专题三 · 古诗词炼字、意象组合、用典与情感主旨辨伪 — **边塞/送别/山水/羁旅诗词常用意象、动静结合/以乐衬哀手法及选择题常见“过度拔高/情感贴错”排雷** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联2点: `draft-cn-g7-rhetoric-sentences`, `draft-cn-g9-poetry-imagery` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-noncontinuous-applied-writing` | 中考综合复习 · 9年级 · 9下 | 中考语文专题四 · 非连续性文本比对、图表转述与实用交际得体 — **多材料信息精确比对（已然/未然、绝对词陷阱）、数据图表归纳及活动开场/倡议书得体拟写** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-cn-g8-noncontinuous-text`, `draft-cn-g8-news-elements`, `draft-cn-g9-communication-punctuation` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-rhetoric-syntax-correction` | 中考综合复习 · 9年级 · 9下 | 中考语文专题五 · 病句辨析、成语误用、标点易混与句式衔接 — **高频病句六大症结（两面配一面/主语残缺/否定失当）+ 标点易错“约数顿号/问号/引号内外句号”总排查** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联5点: `draft-cn-g7-pinyin-characters`, `draft-cn-g7-idioms-semantics`, `draft-cn-g7-rhetoric-sentences`, `draft-cn-g7-parallelism-coherence`, `draft-cn-g9-communication-punctuation` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-cn-classics-synthesis-theme` | 中考综合复习 · 9年级 · 9下 | 中考语文专题六 · 统编必读名著跨书主题比较与人物成长线 — **《朝花夕拾》《西游记》《骆驼祥子》《水浒传》《钢铁是怎样炼成的》人物结局与反抗成长专题** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联2点: `draft-cn-g7-classics-reading`, `draft-cn-g9-fiction-elements` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-tense-voice-clause-synthesis` | 中考综合复习 · 9年级 · 9下 | 中考英语专题七 · 时态语态与三大从句综合嵌套辨析 — **主将从现 + 宾语从句“陈述语序/时态呼应” + 被动语态与定语从句关系词综合判断** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联5点: `draft-en-g8-present-perfect`, `draft-en-g8-adverbial-clauses`, `draft-en-g9-passive-voice`, `draft-en-g9-object-relative-clauses`, `draft-en-g9-relative-clauses-whose-prep` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-cloze-context-cohesion` | 中考综合复习 · 9年级 · 9下 | 中考英语专题八 · 完形填空上下文语境衔接、转折逻辑与短语地道搭配 — **跨越单句直看下文的“复现/反义照应”原则及高频动词短语/连词辨析** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-en-g7-sensory-conjunctions-logic`, `draft-en-g8-phrasal-verbs-pronoun`, `draft-en-g9-phrasal-verbs-context` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-reading-inference-structure` | 中考综合复习 · 9年级 · 9下 | 中考英语专题九 · 阅读理解生词猜测、作者意图推断、段落结构与主旨标题归纳 — **构词+上下文同位语/反义猜生词，精准锁定最佳标题（不大不小全覆盖）与主旨意图推断** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联2点: `draft-en-g8-too-to-so-that`, `draft-en-g9-word-formation-affixes` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-task-reading-error-proof` | 中考综合复习 · 9年级 · 9下 | 中考英语专题十 · 语法填空（非谓语、主谓一致、词性转化与代词回指） — **无提示词填冠介连代 vs 有提示词填名词复数、非谓语(-ing/-ed/to do)、形容词副词级别与主谓一致** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-en-g7-plural-rules-can`, `draft-en-g8-verb-infinitive-vs-gerund`, `draft-en-g9-nonfinite-verbs`, `draft-en-g9-collective-time-agreement` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-situational-cultural-appropriateness` | 中考综合复习 · 9年级 · 9下 | 中考英语专题十一 · 情景交际地道回应、中西礼仪差异及倒装/反意简答 — **致谢/道歉/请求许可/祝贺标准应答及否定前缀、So/Neither 倒装与中式英语纠偏** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-en-g8-invitations-modals-refusal`, `draft-en-g9-daily-responses-politeness`, `draft-en-g9-so-neither-inversion-responses` | `pending_human` / `unreviewed` |
| B16 | `draft-zk-en-writing-review-rubric` | 中考综合复习 · 9年级 · 9下 | 中考英语专题十二 · 书面表达时态定调、要点完整与中式英语升格纠偏 — **四大核心高频中式病句（there be have 混用、because/so 同现、very 修饰动词、名词单数裸奔）排雷与高级句型升格** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-en-g7-quantifiers-there-future`, `draft-en-g8-too-to-so-that`, `draft-en-g9-by-doing-it-adj-to-do`, `draft-en-g9-object-relative-clauses` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-hist-modernization-vs-cpc-path` | 中考综合复习 · 9年级 · 9下 | 中考历史专题一 · 中国近现代探索对比（地主/资产阶级探索 vs 中国共产党道路） — **近代化救亡探索（洋务/戊戌/辛亥/新文化）局限性 vs 井冈山至新中国“独立自主走自己的路”** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-hist-g8-unequal-treaties-semi-colonial`, `draft-hist-g8-modernization-four-stages`, `draft-hist-g8-may4th-cpc-longmarch`, `draft-hist-g8-war-of-resistance-liberation` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-hist-reform-china-and-world` | 中考综合复习 · 9年级 · 9下 | 中考历史专题二 · 古今中外重大改革与制度创新比较 — **商鞅变法、十一届三中全会与 1933 罗斯福新政的国情适配性、本质属性与历史启示对比** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-hist-g7-shangyang-dujiangyan`, `draft-hist-g8-reform-opening-special-zones`, `draft-hist-g9-second-ind-rev-wwi-newdeal` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-hist-global-pattern-and-china` | 中考综合复习 · 9年级 · 9下 | 中考历史专题三 · 二十世纪世界格局三次演变与中国国际地位跃升 — **凡尔赛-华盛顿体系→两极格局→多极化趋势演进脉络 & 中国从弱国无外交(1919)到恢复联大席位(1971)跨越** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-hist-g8-ethnic-one-country-diplomacy`, `draft-hist-g9-second-ind-rev-wwi-newdeal`, `draft-hist-g9-wwii-united-front`, `draft-hist-g9-cold-war-multipolar` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-hist-science-tech-revolutions-china` | 中考综合复习 · 9年级 · 9下 | 中考历史专题四 · 世界三次科技浪潮演进与古代/现代中国科技崛起 — **宋元四大发明外传→蒸汽时代(煤/铁路)→电气时代(电/石油/内燃机)→现代信息新能源与双刃剑思考** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-hist-g7-song-yuan-economy-tech`, `draft-hist-g9-first-ind-rev-marxism`, `draft-hist-g9-second-ind-rev-wwi-newdeal` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-ethics-constitution-law-system` | 中考综合复习 · 9年级 · 9下 | 中考道法专题一 · 宪法权威、未成年六大保护、一般违法与犯罪及国家机构权责联动 — **打通七下—八上—八下全套法治链条：宪法母法根基、违法边界、机构各司其职与未保联动** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-ethics-g7-law-features-minor-protection`, `draft-ethics-g8-violation-vs-crime-rights-defense`, `draft-ethics-g8-constitution-supremacy`, `draft-ethics-g8-state-institutions-system` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-ethics-democracy-rights-duties-action` | 中考综合复习 · 9年级 · 9下 | 中考道法专题二 · 全过程人民民主、依法行政与公民权利义务统一体 — **公民如何合法有序参与公共民主生活（决策/监督/社区自治）× 法治政府建设 × 权利义务边界** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-ethics-g7-rule-of-law-citizen-action`, `draft-ethics-g8-rights-duties-unity`, `draft-ethics-g9-democracy-rule-of-law` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-ethics-national-strategy-innovation-green` | 中考综合复习 · 9年级 · 9下 | 中考道法专题三 · 中国式现代化综合图景（自主创新·文化两创·绿色双碳·共富与人类命运共同体） — **五位一体融合解析中国高新制造突破、非遗与绿色转型及一带一路共享繁荣中国智慧** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-ethics-g9-reform-innovation-people`, `draft-ethics-g9-culture-values-green-earth`, `draft-ethics-g9-global-shared-future`, `draft-ethics-g9-china-responsibility-domestic-circulation` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-ethics-youth-growth-national-security` | 中考综合复习 · 9年级 · 9下 | 中考道法专题四 · 青春成长、生命挫折、规则诚信与青少年家国安全担当 — **跨七八九年级成长与安全大闭环：安全自护(不传谣/12339国安/抗挫) + 诚实守信规则 + 生涯规划报国** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联4点: `draft-ethics-g7-life-safety-resilience`, `draft-ethics-g8-internet-rules-freedom-honesty`, `draft-ethics-g8-responsibility-national-security`, `draft-ethics-g9-youth-career-future-lifelong` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-huikao-bio-physiology-loop` | 中考综合复习 · 8年级 · 8下 | 会考生物专题一 · 人体新陈代谢四大系统（消化·呼吸·循环·泌尿）协同图解大题 — **营养吸收→氧入血→左心室出发体循环供应组织细胞→废料经肾小球过滤与肾小管重吸收全链路** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:1题；关联3点: `draft-bio-g7-digestion-absorption`, `draft-bio-g7-respiration-circulation`, `draft-bio-g7-urine-formation` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-huikao-bio-plant-ecosystem-genetics` | 中考综合复习 · 8年级 · 8下 | 会考生物专题二 · 生态系统碳循环、植物三大作用曲线与孟德尔遗传概率综合 — **生物圈食物网 + CO₂/O₂昼夜平衡曲线解读 + 杂交亲本显隐性推理与子代概率计算** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联3点: `draft-bio-g7-ecosystem-food-chain`, `draft-bio-g7-photosynthesis-respiration`, `draft-bio-g8-genetics-probability` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-huikao-geo-map-climate-orbit` | 中考综合复习 · 8年级 · 8下 | 会考地理专题一 · 地球公转二分二至日 × 等高线海拔降温与地形雨判读综合 — **公转轨道日照正午太阳高度（楼间距/正午影子长短）与山地迎风坡地形雨/气温垂直计算** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | SVG:2题；关联4点: `draft-geo-g7-lat-lon-hemisphere`, `draft-geo-g7-earth-rotation-revolution`, `draft-geo-g7-maps-contour-terrain`, `draft-geo-g7-climate-plates` | `pending_human` / `unreviewed` |
| B17 | `draft-zk-huikao-geo-china-regions-water-coord` | 中考综合复习 · 8年级 · 8下 | 会考地理专题二 · 中国四大地理区域特征、黄土/东北/西南生态与跨区域资源调配 — **四大分区自然-人文特征横向对比（秦淮线·春旱·黑土·干旱绿洲·高寒河谷）及南水北调/西气东输联动** | 中考综合(巩固) / 中考综合(应用) / 中考综合(综合) | 纯文；关联5点: `draft-geo-g8-china-terrain-climate-rivers`, `draft-geo-g8-china-resources-disasters`, `draft-geo-g8-four-regions-north-south`, `draft-geo-g8-northwest-arid-oasis`, `draft-geo-g8-qinghai-tibet-river-valley` | `pending_human` / `unreviewed` |
