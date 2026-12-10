# 交接文档：platform-ui 与 Codex 真实后端（junior-learning-platform）接通说明

> 更新时间：2026-11-14  
> 工作区隔离边界：所有改动均限制在 `C:\Users\Administrator\Desktop\cloudflare-deploy\platform-ui\` 内；未修改 `cloudflare-deploy` 任何已跟踪文件（含旧 `math`），也未写入 `C:\Users\Administrator\Desktop\junior-learning-platform\`（Codex 正在活跃更新该仓库）。

---

## 1. 真实接通范围（`/api/v1` 实时联调与 46/46 OpenAPI 覆盖）

运行时入口 `platform-ui/index.html`、`platform-ui/services/dataService.js`（`window.EduPlatform.LiveService`）与 `platform-ui/js/app.js` 已完全移除角色切换器、Mock 数据回退与 `localStorage` 假持久化（启动及登出时自动执行 `clearLegacyPreviewStorage()` 清理遗留本地键），严格对齐 `junior-learning-platform/docs/ANTIGRAVITY-HANDOFF-ALIGNMENT.md` 与 `openapi.json`（共 46 个接口路径，已经在 `dataService.js` 中补全 46/46 方法覆盖）。

### 1.1 登录门户与会话 / 防串号机制
- **首页三步闭环与线上 / 线下双场景展示**（未登录态保留产品闭环结构与真实账号登录表单）。
- **认证、健康检查与防串号机制**：
  - `GET /api/v1/auth/session`、`POST /api/v1/auth/login`、`POST /api/v1/auth/logout`、`GET /api/v1/capabilities`。
  - `dataService.js` 同步补齐并导出 `getHealth()`（`GET /api/v1/health`）与 `changePassword(params)`（`POST /api/v1/auth/change-password`）SDK 方法；两者当前仅作为 `LiveService` 接口就绪并经过语法/模块检查，**尚未在 `app.js` 中新增独立修改密码表单弹窗或系统健康状态 UI 面板**。
  - 变更请求自动携带 `X-CSRF-Token` 与 `X-Actor-Id`，配合单调递增的 `identityEpoch` 阻断跨身份切号后的陈旧响应回写（实测登出切号后到达的迟到 HTTP `200` 响应会被 `STALE_IDENTITY_EPOCH` 拦截丢弃）。
  - 当后端会话接口不可用（5xx / 网络中断）时明确展示错误横幅，绝不降级回退 Mock 数据。

### 1.2 教师工作台（优先打通线下辅导 / 反馈、绑定权限与人工复核）
- **视图路由**：`t_overview`（学情与线下概况）、`t_dispatch`（辅导包·作业·纸卷）、`t_reviews`（内容审核与 OCR）。
- **已接通真实接口**：
  - 学生上下文、权限校验与学情循环：`GET /api/v1/students`、`GET /api/v1/students/{studentId}/learning-cycle`、`GET /api/v1/students/{studentId}/growth`、`GET /api/v1/knowledge`（教师对未绑定或已解绑学生访问 `/growth` 按后端契约返回 HTTP `404` 隐藏存在性；实测经过“未绑定 `404` → 绑定 `200` → 解绑 `404`”完整闭环）。
  - 通关辅导包审核与面批指引：`GET /api/v1/packs`、`POST /api/v1/packs`、`GET /api/v1/packs/{id}`、`PATCH /api/v1/packs/{id}`（传递 `expectedVersion`；遇到 `409 VERSION_CONFLICT` 或网络失败时保留未保存的知识点勾选与线下辅导备注草稿）。
  - 独立作业创建、发布与人工批改：`GET /api/v1/homework-catalog`、`GET /api/v1/homeworks`、`POST /api/v1/homeworks`、`GET /api/v1/homeworks/{id}`、`PATCH /api/v1/homeworks/{id}`、`POST /api/v1/homeworks/{id}/publish`、`POST /api/v1/homeworks/{id}/grade`、`GET /api/v1/homeworks/{id}/feedback`、`GET /api/v1/homeworks/{id}/sheet`（严格区分教师给学生的内部详细批改 `teacherFeedback` 与给家长的公开摘要 `familySummary`；批改提交失败保留草稿，重复批改提交由服务端返回 `409`）。
  - 线下纸卷评分与 0–3 能力观察：`GET /api/v1/papers`、`POST /api/v1/papers`、`GET /api/v1/papers/{id}`、`GET /api/v1/papers/{id}/report`、`PATCH /api/v1/papers/{id}`、`POST /api/v1/papers/{id}/confirm`（实际卷面分支持部分分如 `2.5 / 5`，0–3 能力观察独立分档保存，不与线上正确率或卷面分混淆相加；重复确认返回 `409`）。
  - 隔离内容审核、图片上传与 OCR / 公式人工复核队列：`GET /api/v1/content/review-queue`、`POST /api/v1/content/{id}/review`、`GET /api/v1/uploads`、`POST /api/v1/uploads`、`GET /api/v1/uploads/{id}`、`GET /api/v1/uploads/{id}/image`、`PATCH /api/v1/uploads/{id}/review`、`DELETE /api/v1/uploads/{id}`、`GET /api/v1/uploads/{uploadId}/ocr-runs`、`POST /api/v1/uploads/{uploadId}/recognize`、`GET /api/v1/ocr-runs/{id}`、`PATCH /api/v1/ocr-runs/{id}/review`（`dataService.js` 已补全 `getUpload(id)` 与 `getUploadImageUrl(id)`；支持上传 PNG 原图并在页面与 A4 打印中实际渲染图片，同时在无 `--ocr` 识别引擎时明确提示不可用并保留人工公式文本复核与提交）。

### 1.3 家长授权只读档案（权限隔离与三类独立汇总）
- **视图路由**：`p_overview`（成长总览（只读））、`p_records`（家校摘要档案）。
- **已接通真实接口**：严格只调用家长授权只读接口：
  - `GET /api/v1/students`
  - `GET /api/v1/students/{studentId}/growth?summary=true`
  - `GET /api/v1/students/{studentId}/paper-summaries`
  - `GET /api/v1/students/{studentId}/homework-summaries`
- **口径与隐私约束**：
  - 绝不请求学生作答正文 / 教师私密批改接口（如 `/homeworks/{id}/feedback`）或教师/学生上传原图明细；服务端对越权访问返回 HTTP `403`。
  - 未测评知识点留空不补零；同一学习包（`packId`）若仅有诊断、缺乏可比复测（`hasComparableRetest: false`）时不展示虚构进步百分比；仅当具备可比诊断与复测记录时才并列展示实际答对题数 / 总题数（如 `0/1 → 1/1`）。
  - 线下纸卷得分、0–3 能力观察档位分布、独立作业公开摘要 `familySummary` 分区展示。

### 1.4 学生闭环与管理员台
- **学生视图**：`s_home`（学习闭环首页）、`screening`（1. 诊断与上传）、`pack`（2. 错因学习包，含键盘可操作记背卡与自测练习，提交失败保留选择可重试）、`s_homeworks`（我的独立作业）、`retest`（3. 复测与档案）。对应接通 `diagnostic` / `practice` / `retest` 阶段作答接口（`GET/POST /api/v1/attempts`、`GET /api/v1/attempts/{id}`、`POST /api/v1/attempts/{id}/submit`、`GET /api/v1/packs/{id}/activity`、`GET /api/v1/packs/{id}/worksheet`、`POST /api/v1/homeworks/{id}/submit`）；重复提交测评由服务端返回 `409` 阻止。
- **管理员视图**：`a_overview`（账号关系与审计），接通 `GET/POST /api/v1/admin/users`、`PATCH /api/v1/admin/users/{id}`、`GET/POST /api/v1/admin/relationships`、`DELETE /api/v1/admin/relationships/{id}`、`GET /api/v1/admin/audit`；同时受服务端权限隔离约束，管理员尝试读取学生个人成长数据或导出时返回 `403` 并禁止导出。

### 1.5 受权限控制的导出（PDF / 打印 & CSV / JSON）
- 支持 Codex `export-registry.js` 全部导出类型（`/print.html?kind=...`），按 `EXPORT_PARAM_ORDER` 严格对齐参数命名（如 `content` 传 `id`、`ocr-runs` 传 `uploadId`、`upload` 传 `id`）。
- 实测公式排版：`junior-learning-platform/public/print.js` 与 `math-text.js` 将纯数字分数（如 `1/2`、`3/4`）转为 MathML `<mfrac>` 结构渲染，线性方程与根式（如 `2x+3=8`、`√16=4`）直接以纯文本呈现；上传图片通过 `upload` 导出嵌入 A4 PDF。
- 支持作业批改反馈 CSV（含 `safeCsvCell` 防公式注入）与 JSON 本地下载。

---

## 2. 仍未接通 / 显式不可用项、SDK 差异与 Codex 后端缺口清单

当前没有任何真实流程回退到伪造数据或 `localStorage` 持久化；以下项按真实状态明确区分：

1. **教师端显式不可用卡片（`.unavailable-panel`）—— 因后端 OpenAPI 尚无对应接口**：
   - **`classWeakDistribution`（全班薄弱点横向分布统计）**：目前教师端仅提供单学生视角接口（`/students/{id}/growth`、`learning-cycle`），缺少按授权教师/班级聚合薄弱知识点的接口。建议 Codex 补充 `GET /api/v1/analytics/class-weak-topics`（仅聚合真实已提交记录，返回覆盖人数与分布，不自动补零）。
   - **`offlineSlot`（线下辅导排课与到课签到）**：`junior-learning-platform` 尚未提供线下辅导时段预约、面批排期或签到表与 API。建议 Codex 补充 `GET/POST/PATCH /api/v1/offline-slots`。
2. **环境能力依赖项**：
   - **OCR 自动识别引擎（`POST /api/v1/uploads/{uploadId}/recognize`）**：取决于后端是否以 `--ocr` 启动及配置识别引擎；未配置时前端按能力探测明确提示“不可用 / 需人工复核文本”，可通过人工文本确认（`PATCH /api/v1/uploads/{id}/review`）继续。
3. **已就绪但暂未建独立页面 UI 的 SDK 方法**：
   - `LiveService.getHealth()`（`GET /api/v1/health`）与 `LiveService.changePassword(params)`（`POST /api/v1/auth/change-password`）已在 `platform-ui/services/dataService.js` 实现并与 OpenAPI 46 路径对齐；当前 `platform-ui/js/app.js` 尚未单独制作自助改密弹窗或系统健康卡片。
4. **遗留静态原型与模拟数据隔离**：
   - 原型目录 `platform-ui/prototype-archive/`（`index.html`、`js/app.js`、`services/dataService.js`）及 `platform-ui/mock/mockData.js` 已从实时入口彻底脱离；`platform-ui/scripts/dev-live.mjs` 对 `/prototype-archive/`、`/scripts/`、`/question-bank/`、`/test-results/`、`/output/`、`/codex-dropin/` 直接返回 HTTP `404`（已在端到端测试中验证）。

---

## 3. 可无冲突合入 Codex 仓库的独立模块（`platform-ui/codex-dropin/`）

为避免与 Codex 在 `junior-learning-platform/public/workspaces/` 的编辑冲突，以下三个无依赖原生 ES 模块按 Codex `ctx` 工作区规范单独存放在 `platform-ui/codex-dropin/`，并附带 `scripts/verify-dropin-modules.mjs` 单元测试：

| 文件 | 导出函数 / 数据 | 用途与合入建议 |
|---|---|---|
| `codex-dropin/teacher-coaching-workspace.js` | `validatePackDraft`, `validateHomeworkGradeDraft`, `summarizeCoachingStatus`, `renderTeacherCoachingWorkspace` | 教师线下辅导与独立作业批改工作区面板；校验通关包最少勾选 1 个知识点 / 拒绝为空提交，校对人工分值上限与 `familySummary` 公开范围后再发送 `PATCH`/`POST`。 |
| `codex-dropin/parent-archive-workspace.js` | `sanitizeParentArchiveData`, `describeParentComparability`, `renderParentArchiveWorkspace` | 家长只读档案面板；强制裁剪除安全摘要外的私有字段，按同一 `packId` 判断是否具备可比诊断+复测记录，分栏渲染成长记录、独立作业摘要与线下纸卷 / 0–3 观察摘要。 |
| `codex-dropin/sources-credits-workspace.js` | `SOURCES_AND_CREDITS_DATA`, `auditSensitiveExposure`, `renderSourcesCreditsWorkspace` | 关于本项目 / 代码来源与第三方致谢只读工作区模块；含自研协作分工、外部参考与隔离探测边界、第三方许可与 `NOTICE` 清单、待用户/权利人确认项，以及防敏感信息泄漏自检函数 `auditSensitiveExposure`（零凭据、零内网地址、零学生隐私）。 |

---

## 4. 隔离草稿题库现状（`platform-ui/question-bank/`）与 Codex 接口字段映射

- **规划与映射文档**：`platform-ui/question-bank/COVERAGE-PLAN.md`（含 **265 知识点**全覆盖矩阵、跨学制/教材版本差异对照、**5 题主动隔离清单**与 Codex 正式表及扩展接口映射）
- **分卷与隔离清单一览（严格满足交付卷单文件 `<= 300` 题、单文件 `<= 2MB`、单批 `<= 60` 题上限）**：
  - 卷一：`platform-ui/question-bank/draft-question-bank.json`（`bankVersion: "1.5.1-draft"`，Batch 1–6 共 **90 知识点 / 270 题**，`compatible_with_current_codex_draft_importer`）
  - 卷二：`platform-ui/question-bank/draft-question-bank-vol2.json`（`bankVersion: "1.6.1-draft-vol2"`，Batch 7 共 **18 知识点 / 54 题**，含 `continuesFrom` SHA-256 衔接校验，`compatible_with_current_codex_draft_importer`）
  - 卷三：`platform-ui/question-bank/draft-question-bank-vol3.json`（`bankVersion: "2.0.0-draft-vol3"`，Batch 8–10 共 **50 知识点 / 150 题**，`awaiting_codex_subject_extension`）
  - 卷四：`platform-ui/question-bank/draft-question-bank-vol4.json`（`bankVersion: "2.1.0-draft-vol4"`，Batch 11–14 共 **69 知识点 / 207 题**，`awaiting_codex_subject_extension`）
  - 卷五（中考综合复习单列）：`platform-ui/question-bank/draft-question-bank-vol5-zhongkao.json`（`bankVersion: "2.2.0-draft-vol5-zhongkao"`，Batch 15–17 共 **38 知识点 / 114 题**，`awaiting_codex_subject_extension`）
  - 主动隔离暂缓清单：`platform-ui/question-bank/quarantined-questions.json`（`quarantineVersion: "1.0.0-quarantine"`，共 **5 题**，`doNotImport: true`，因缺精确配图/自然度待定/版本异文或临界争议不计入交付总量、严禁导入）
- **题量、学段学科与难度场景分布（5 卷交付合计 265 知识点 / 795 题，均为原创单选 `single_choice`）**：
  - **学科分布（10 个科目枚举）**：数学 `162`（54 知识点）、英语 `162`（54 知识点）、语文 `54`（18 知识点）、物理 `54`（18 知识点）、化学 `42`（14 知识点）、生物 `48`（16 知识点）、历史 `57`（19 知识点）、地理 `48`（16 知识点）、道德与法治 `54`（18 知识点）、**中考综合复习 `zhongkao_review` `114`（38 知识点：含 8 年级生物/地理会考冲刺 `12` 题 + 9 年级全科及跨学科综合 `102` 题，每题均标注 `>= 2` 个 `relatedKnowledgeIds`）**。
  - **年级与学期实际学段适配（不强行跨学段排课）**：`7年级 210 题`（`7上 105 / 7下 105`，覆盖语数英生史地法）、`8年级 255 题`（`8上 123 / 8下 132`，新增物理与生地会考衔接）、`9年级 330 题`（`9上 114 / 9下 216`，按六三制为主覆盖化学，并标注五四制八年级起始及各省教材学期顺序差异；九年级不强行单设生/地新课）。
  - **难度（`difficultyTier`）与用途（`usageScene`）独立标注**：`基础: 227`、`巩固: 293`、`应用: 220`、`综合: 55`；`筛查: 227`、`练习: 227`、`复测: 227`、`中考综合: 114`；另含 **37 道带内联可缩放 SVG 矢量示意图**题目（`diagramRequired: true`，均通过 XML 合法性与防答案泄露检查）。
  - **选项均衡与 Stage 9 契约对齐**：全量 795 题 A/B/C/D 选项分布 **`[200, 198, 197, 200]`**（最大选项长度 `134` 字符，同科题干最高相似度 `0.6383`）；全部 265 知识点均附 `codexDraftSource`（SHA-256 `digest`）与主流教材版本对照（`textbookEditions`）。Vol 1–2（共 324 题）已兼容当前 [draft-import.mjs](file:///C:/Users/Administrator/Desktop/junior-learning-platform/src/draft-import.mjs) `isolatedBankGroups(raw, { batches })` 切片契约（`math|english`，`[1,2]/[3]/[4]/[5]/[6]` 与 `[7]` 均 `54 题 <= 60`）；Vol 3–5（共 471 题）因涉及新增学科枚举已标注 `awaiting_codex_subject_extension`。
  - **来源与授权**：5 卷全部 795 题与 265 知识点均为 `source: "original_authored_cc0"`、`license: "CC0-1.0"`（原创编写，未从外部版权题库/教辅复制；存在版权或版本异文隐患的候选题目已移入 `quarantined-questions.json`，不擅标 CC0）。
- **与 Codex 题库表 / 接口的映射及扩展前置条件**：
  - `topics[]` → `junior-learning-platform/migrations/0001_initial.sql` 的 `knowledge` 表（`id`、`subject`、`title`、`explanation`、`memory_card`、`version`、`source`；**注意 `0001_initial.sql` 当前含 `CHECK(is_example = 1)` 且 `knowledge.subject` 仅允许 `'math' | 'english'`，导入 Vol 3–5 全科与中考综合前须先由 Codex 新建迁移扩展 `subject` CHECK 约束与接口白名单**）。
  - `questions[]` → `questions` 表（`id`、`knowledge_id`、`phase`、`prompt`、`options_json`、`correct_option`、`rationale`、`verification`；严格满足每知识点 3 阶段唯一索引；新增 `usageScene`、`difficultyTier`、`gradeBand`、`regionAdaptability`、`textbookEditions`、`relatedKnowledgeIds`、`diagramSvg`、`diagramStatus`、`factualBasis`、`unitsChecked`、`teacherReviewStatus` 建议由 Codex 在迁移中落列或存入扩展元数据 JSON）。
  - 准入闸门：**所有 265 知识点 / 795 题均自带 `teacherReviewStatus: "unreviewed"` 与 `reviewStatus: "pending_human"`，无任何默认“老师已审核”状态；必须经教师登录调用 `POST /api/v1/content/{id}/review` 对精确 `version` 在 `content_reviews` 落库后，才可进入正式测评/作业选用**；严禁跳过人工审核。
- **人工审核、严格隔离与不可自动验证事项**：
  - 全量 795 题均为 `isolationStatus: "isolated_draft_only"`，未入正式库；其中 **549 题明确标记 `humanFactCheckRequired: true`**（Vol 1–2 英语 162 题 + Vol 3–5 文科/定性概念题 387 题）。
  - 不可自动验证事项（已按卷写入 `unverifiableByAutomation` 与 `COVERAGE-PLAN.md`）：① 教学适切性与 `基础/巩固/应用/综合` 体感难度；② 语文古诗文/名著、历史/道法最新统编权威定本口径核查；③ 英语日常交际语境地道性与多可接受答案排除；④ 干扰项真实学生错因效度；⑤ 37 幅 SVG 示意图在真机屏幕与 A4 PDF 分页中的文字防遮挡效果，及纯文字几何题是否仍需补充配图；⑥ 跨省区学制（五四/六三）与教材版本学期顺序对照。
  - `verify-draft-questions.mjs` 已校验运行期正式库 `junior-learning-platform/src/content.mjs` 仍仅含 `12` 题 / `4` 知识点（`isolatedFromRuntimeDb: true`），未污染正式库，未对真实学生开放。

---

## 5. 自动化测试与 A4 PDF 实测结果

> 说明：以下浏览器联调与 A4 PDF 实测均在**本地隔离内存 SQLite 后端**与**合成测试账号**（`IsolatedTestPass!2026`）上执行；移动端验证采用 Chromium `390x844` 设备视口模拟（未在真实手机浏览器物理设备上实测）。

| 检查脚本 | 命令 / 运行环境 | 实测结果摘要 | 审计报告文件 |
|---|---|---|---|
| Drop-in 模块单测 | `node.exe platform-ui/scripts/verify-dropin-modules.mjs` | `ok: true`，通过 `teacher-coaching-workspace.js`、`parent-archive-workspace.js` 与 `sources-credits-workspace.js` 3 个模块的校验 / 裁剪 / 防泄漏与渲染断言 | — |
| 隔离草稿题库核验（Node） | `node.exe platform-ui/scripts/verify-draft-questions.mjs` | `ok: true`，覆盖 5 卷交付草稿（`1.5.1-draft` 至 `2.2.0-draft-vol5-zhongkao`）与隔离清单：`totalTopics: 265`、`totalQuestions: 795`、`quarantinedCount: 5`（`doNotImport: true`）；分布涵盖语/数/英/物/化/生/史/地/道法及 `zhongkao_review`（`114` 题，含八年级生地会考 `12` 题）、7/8/9年级 `210 / 255 / 330` 题、6学期 `7上:105 / 7下:105 / 8上:123 / 8下:132 / 9上:114 / 9下:216`；`optionDistribution: [200, 198, 197, 200]`、`maxOptionLength: 134`、`svgDiagramCount: 37`、`autoVerifiedMathScienceCount: 246`、`humanFactCheckRequiredCount: 549`、`maxSameSubjectPromptSimilarity: 0.6383`；Vol 1–2（`324` 题）通过 Stage 9 `isolatedBankGroups` 切片与 SHA-256 摘要校验，Vol 3–5 明确标示 `awaiting_codex_subject_extension`；`allPendingHumanReview: true`、`allTeacherReviewUnreviewed: true`、`isolatedFromRuntimeDb: true`（`liveDbQuestionCountChecked: 12`、`liveDbKnowledgeCountChecked: 4`） | `test-results/draft-question-bank-audit.json` |
| 独立理科与规则复核（Python） | `python.exe platform-ui/scripts/verify-draft-questions-independent.py` | `ok: true`，独立计算校验共 `246` 题（Vol 1–2 数学 `162` 题 + Vol 3–5 理科与生地会考定量题 `84` 题）；逐题核验 Vol 1–2 英语语法 `162` 题（`uniqueGrammarRulesVol1_2: 162`）；核验 Vol 3–5 文科/定性概念题 `387` 题均显式标记 `humanFactCheckRequired: true` 与 `factualBasis`；通过 `xml.etree.ElementTree` 与防透漏规则检验全部 `37` 幅 SVG 配图，并核对 `5` 题隔离清单与交付库严格互斥 | `test-results/draft-question-bank-independent-audit.json` |
| 真实后端全链路 E2E | `node.exe platform-ui/scripts/live-integration-test.mjs` | Chromium 桌面 `1440x1000` + 手机视口 `390x844` 共 **31** 项检查全通过，0 控制台报错、0 页面未捕获异常、1 次下载（CSV `243` bytes）；涵盖静态路径 `404` 隔离、登录门户与“代码来源与致谢”页面及 `.md` HTTP `200` 链接校验（`linksCount: 15`、零敏感字符串泄漏）、后端宕机明确报错、教师不可用面板展示、隔离内容审核、PNG 上传与图片/公式人工复核、诊断零分/无复测不伪造进步、`409` 版本冲突草稿保留、重复提交拦截（测评/作业/纸卷均 `409`）、跨账号切号迟到响应阻断（`STALE_IDENTITY_EPOCH`）、师生绑定/解绑权限闭环（`404 -> 200 -> 404`）、家长隐私与 `403` 隔离、手机端 7 项（含未登录态与已登录教师抽屉打开来源页无横向溢出 `390/390`）、管理员审计（注：校验实时工作台、权限与致谢页，未渲染 Vol 3–5 草稿题库及 SVG 配图） | `test-results/live-e2e-summary.json` |
| A4 PDF 实体内容核验 | `python.exe platform-ui/scripts/verify-live-pdfs.py` | `ok: true`，`totalPdfs: 15`，全部尺寸 `595.92 x 842.88` pt（标准 A4）：`sources-and-credits.pdf`（5 页、`textLength: 4714`、零凭据/内网地址/PII 泄漏）；`teacher-upload-image.pdf` 含实体图片 `imageCount: 1` 及公式文本；跨页分页实测 `teacher-growth.pdf`（2 页）、`teacher-homework-feedback.pdf`（2 页）、`parent-growth.pdf`（2 页）、`admin-audit.pdf`（3 页）；`parent-*` 无 `teacherFeedback`/`workText` 泄漏；`empty-student-b-growth.pdf` 与 4 份越权导出 `unauth-*.pdf`（含 `unauth-parent-upload-image.pdf`，`imageCount: 0`）均 `printDisabled: true` 并阻止导出 | `test-results/pdf-audit.json` |

---

## 6. 给 Codex 的下一步衔接建议

1. **优先评审并按需合入 `codex-dropin/` 模块**：将 `teacher-coaching-workspace.js`、`parent-archive-workspace.js` 与 `sources-credits-workspace.js` 引入 `public/workspaces/`，复用草稿保留、分值上限、家长口径隔离与来源说明审计函数。
2. **补充缺失统计 / 排课 / 自助改密 UI 衔接**：
   - 如需启用教师概览中显式“暂不可用”的两张卡片，在后端实现 `GET /api/v1/analytics/class-weak-topics` 与 `/api/v1/offline-slots` 后接入 `platform-ui/services/dataService.js` 与 `js/app.js` 对应 `.unavailable-panel` 占位点。
   - `dataService.js` 已暴露 `changePassword(params)` 与 `getHealth()`，如需向师生/家长开放页面自助改密，可在顶部账号区补充对应表单调用 `S.changePassword(...)`。
3. **草稿题库扩展契约与人工审核入库前置条件**：
   - **Vol 1–2（数学/英语 324 题）**：已契合 Stage 9 `isolatedBankGroups` 切片校验（`<= 300/文件`、`<= 60/切片`），仍需 Codex 调整 `knowledge.is_example` 约束并建好教师逐题审校工作流。
   - **Vol 3–5（全科 + 中考综合 471 题，已标 `awaiting_codex_subject_extension`）**：须由 Codex 先在 `migrations/` 扩展 `knowledge.subject` CHECK 约束（增加 `chinese | physics | chemistry | biology | history | geography | ethics_and_law | zhongkao_review`）与 API 白名单，并在 `questions` 表补充 `usageScene`、`difficultyTier`、`gradeBand`、`regionAdaptability`、`textbookEditions`、`relatedKnowledgeIds`、`diagramSvg`、`diagramStatus`、`factualBasis`、`unitsChecked`、`teacherReviewStatus` 等列或元数据 JSON 存储。
   - **准入门禁**：全部 5 卷 795 题默认 `teacherReviewStatus: "unreviewed"` 与 `reviewStatus: "pending_human"`（另有 `quarantined-questions.json` 5 题 `doNotImport: true` 严禁导入）；只有教师在平台上对当前精确 `version` 签批写入 `content_reviews` 后方可上线，严禁将 `automatedCheckResult: "passed"` 冒充教师审核。

---

## 7. 代码来源与致谢、第三方许可文件及待确认事项交接

为满足项目源码溯源、开源许可合规与不越权发布要求，本轮在 `platform-ui/` 独立副本新增并验证了完整来源说明页面与交接文件（均未触及 `junior-learning-platform/` 主项目）：

### 7.1 需合入主项目的来源文档、许可文件与界面改动
1. **`platform-ui/SOURCES-AND-CREDITS.md`**：中文来源说明与协作分工文档，区分 Antigravity / Codex 自研代码、`WYJ0904/thewyj.uk` 设计参考、`HKUDS/DeepTutor`（Apache-2.0）仅本机隔离探测状态、`wenshu4119-lgtm/math` 只读留存，以及第三方开源组件清单与待确认边界。建议 Codex 评估并同步一份至 `junior-learning-platform/` 根目录或 `docs/`。
2. **`platform-ui/THIRD-PARTY-LICENSES.md`**：第三方开源许可证与归属摘要文件，保留 `Chart.js v4.4.1` / `@kurkle/color v0.3.2` 的 MIT 版权头、`Apache-2.0` 完整许可证正文（供 `Tesseract.js` / `tessdata_fast` 及 `DeepTutor` 参考归档）、DeepTutor 上游 `THIRD_PARTY_NOTICES.md` 引用提示与 `PyMuPDF`（AGPL-3.0/商业）依赖预警；**明确声明不将整个学习平台未经核实宣布为单一开源协议**。建议一并合入主仓库并随发布静态/部署产物保留。
3. **`platform-ui/codex-dropin/sources-credits-workspace.js`**：无依赖原生 ES 模块，供 Codex 直接引入 `public/` 工作区或公开“关于本项目 / 代码来源与致谢”页。
4. **`platform-ui/` 实时页面与打印导出接入（供主区参照合并）**：
   - `platform-ui/index.html`：顶栏新增 `#btn-open-credits`（`data-testid="btn-open-credits"`）。
   - `platform-ui/js/app.js`：登录门户新增 `[data-testid="login-open-credits"]`，全角色侧边栏新增“来源与致谢”入口（`sidebarOnly: true`），支持 `#credits` / `?view=credits` 路由，实现 `renderSourcesAndCreditsView()` 与“打印 / 导出 A4 PDF”按钮（`[data-testid="btn-print-credits"]`），并内链 `SOURCES-AND-CREDITS.md` 与 `THIRD-PARTY-LICENSES.md`。
   - `platform-ui/styles/live.css`：新增 `.credits-*` 卡片与表格样式、移动端 `body.authenticated #btn-open-credits { display: none; }` 防止手机顶栏溢出，以及 `@media print` A4 分页排版规则。
   - `platform-ui/scripts/dev-live.mjs`：静态服务 `MIME_TYPES` 增加 `.md`（`text/markdown; charset=utf-8`）与 `.txt`（`text/plain; charset=utf-8`），仅放行已允许白名单文件访问（`/SOURCES-AND-CREDITS.md`、`/THIRD-PARTY-LICENSES.md`）；若 Codex 主项目静态托管层尚未配置 `.md` MIME 与公开入口，建议同步补充。

### 7.2 核查依据目录（可直接复核的仓库内证据）
- Antigravity ↔ Codex 分工与 CSS SHA-256 固定：`junior-learning-platform/docs/ANTIGRAVITY-INTEGRATION.md`、`junior-learning-platform/scripts/preserve-check.mjs`。
- `WYJ0904/thewyj.uk`（提交 `4fc025a044e5e39d742166df9510d488413f7043`）：`junior-learning-platform/docs/THEWYJ-AUDIT.md`、`docs/ARCHITECTURE.md`、`scripts/experiments/thewyj-audit.mjs`、`.local/references/thewyj/THIRD_PARTY_NOTICES.md`。
- `HKUDS/DeepTutor`（提交 `60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db` / `v1.7.2`）：`junior-learning-platform/docs/DEEPTUTOR-AUDIT.md`、`docs/RAG-LOCAL-EVALUATION.md`、`docs/STAGE3-OCR-RAG.md`、`.local/references/deeptutor/LICENSE`、`THIRD_PARTY_NOTICES.md`、`requirements/modules/parsing.txt` 及 `GET /api/v1/capabilities`。
- `wenshu4119-lgtm/math`（提交 `e56614db680fa83ac68210bec69f8d164e7c8fd0`）：`junior-learning-platform/docs/MATH-MIGRATION.md`、`cloudflare-deploy/chart.min.js`、`platform-ui/vendor/chart.min.js`。
- OCR 与工具链依赖：`junior-learning-platform/package.json`、`scripts/ocr-models.mjs`、`scripts/setup-ocr.mjs`、`src/ocr.mjs`、`src/retrieval-contract.mjs`。

### 7.3 仍待用户 / 权利人或后续集成阶段确认事项
1. **`WYJ0904/thewyj.uk` 书面许可条款**：虽已记录用户表示认识仓库所有者并获允许使用，但固定提交根目录缺少 `LICENSE` / `COPYING`，工作区亦无书面授权文件；商业运营、公开部署、衍生再分发与上游素材权利须由用户与仓库所有者书面明确。
2. **整站项目级总许可证与版权署名**：正式对外发布前，由项目所有者决定 `junior-learning-platform` 与 `platform-ui` 自研源码的总许可方式，不擅自宣布单一开源协议覆盖全部代码。
3. **`PyMuPDF`（AGPL-3.0 / 商业）合规边界**：当前未安装也未启用；若后续接入 DeepTutor 文档解析模块，须先由法律/技术负责人确认 AGPL-3.0 义务或替换为 MIT/Apache/BSD 解析器并补全传递依赖 SBOM。
4. **全科草稿题库（5 卷 + 隔离清单）与历史数学目录审核**：`platform-ui/question-bank/` 下 5 卷共计 **795 题 / 265 知识点**交付草稿（`draft-question-bank.json` 270/90、`draft-question-bank-vol2.json` 54/18、`draft-question-bank-vol3.json` 150/50、`draft-question-bank-vol4.json` 207/69、`draft-question-bank-vol5-zhongkao.json` 114/38）与 `quarantined-questions.json` 中 **5 题主动隔离暂缓清单**（全部 `pending_human` / `teacherReviewStatus: "unreviewed"`，含 `humanFactCheckRequired: 549`、37 幅内联 SVG 渲染与跨学制/教材版本差异人工核查清单），连同参考自旧 `math` 的 71 个知识点目录，均须真人教师与教研审核后方能进入正式库。
