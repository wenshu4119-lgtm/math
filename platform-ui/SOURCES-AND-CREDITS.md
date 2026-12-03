# 代码来源、协作分工与第三方致谢说明（SOURCES AND CREDITS）

> 更新时间：2026-11-14  
> 说明边界：本文件严格依据 `platform-ui/` 独立前端副本、`junior-learning-platform/` 后端主仓库及已保存源码审计报告的**直接可查证据**编写。  
> **核心原则**：  
> 1. **“参考设计/架构” ≠ “复制代码”**；**“在隔离目录做过模块探测” ≠ “已将外部服务完整接入学习平台运行时”**。  
> 2. 没有直接文件、Git 提交或包元数据证据的事项明确标注为 **“待核实 / 待确认”**。  
> 3. **不虚构**各协作方的代码行数比例或贡献百分比；**不将整个学习平台项目未经核实地宣布为某单一开源许可证**。  
> 4. 本说明及对应展示/打印页面**不包含任何账号、密码、API 密钥、内网或服务器地址、学生个人资料或私人授权沟通原文**。

---

## 1. 自研与协作分工（已核实）

| 主体 | 对应工作区与实际编写模块 | 跨工作区实际复制 / 复用证据 | 状态 |
|---|---|---|---|
| **Antigravity** | 位于独立副本目录 `cloudflare-deploy/platform-ui/`：<br>• 初始多角色原型（归档在 `prototype-archive/` 与 `mock/mockData.js`，已脱离实时入口）<br>• 实时 `/api/v1` 工作台：`index.html`、`services/dataService.js`（46/46 OpenAPI 路径封装）、`js/app.js`、`styles/live.css`、`utils/mathRenderer.js`、`utils/samplePaperGen.js`<br>• 无冲突可合入模块：`codex-dropin/teacher-coaching-workspace.js`、`parent-archive-workspace.js`、`sources-credits-workspace.js`<br>• 隔离联调与验收脚本：`scripts/dev-live.mjs`、`live-integration-test.mjs`、`verify-live-pdfs.py`、`verify-dropin-modules.mjs`<br>• 原创全科隔离草稿题库（5 卷共 **795 题 / 265 知识点**，另单列 **5 题主动隔离暂缓清单**，CC0-1.0，`pending_human`、`teacherReviewStatus: "unreviewed"`）：`question-bank/draft-question-bank.json`（270 题 / 90 知识点）、`draft-question-bank-vol2.json`（54 题 / 18 知识点）、`draft-question-bank-vol3.json`（150 题 / 50 知识点）、`draft-question-bank-vol4.json`（207 题 / 69 知识点）、`draft-question-bank-vol5-zhongkao.json`（114 题 / 38 知识点）、`quarantined-questions.json`（5 题隔离不交付）、`COVERAGE-PLAN.md`、`scripts/verify-draft-questions.mjs`、`scripts/verify-draft-questions-independent.py` | 无上游外部仓库代码复制到 `platform-ui/` 运行时；保留 `vendor/chart.min.js`（Chart.js v4.4.1 / MIT，仅 `prototype-archive/` 引用，实时 `index.html` 未加载） | **已核实** |
| **Codex** | 位于独立主项目 `junior-learning-platform/`：<br>• `/api/v1` 后端核心：`src/api.mjs`、`security.mjs`、`accounts.mjs`、`content.mjs`、`learning.mjs`、`assessment-scope.mjs`、`homeworks.mjs`、`papers.mjs`、`uploads.mjs`、`ocr.mjs`、`retrieval-contract.mjs` 及 Cloudflare Pages Functions 入口<br>• 数据库结构迁移：`migrations/0001_initial.sql`、`0002_manual_papers.sql`、`0003_ocr_runs.sql`、`0004_homeworks.sql`<br>• 受权限控制的 25 类统一打印导出页：`public/print.html`、`print.js`、`print-data.js`、`export-registry.js`、`math-text.js` 与工作区前端 `public/app.js`、`pack-workspace.js`、`homework-workspace.js`、`teacher-workspace.js`、`teacher-editors.js`<br>• 本机 OCR 子进程封装（`scripts/local-ocr.mjs`、`ocr-child.mjs`、`ocr-models.mjs`、`setup-ocr.mjs`）及外部项目只读审计/实验脚本（`scripts/experiments/*`、`docs/*`） | **已实际复制 3 份原型 CSS**：Codex 将 `platform-ui/styles/tokens.css`、`layout.css`、`components.css` 复制到 `junior-learning-platform/public/styles/prototype-tokens.css`、`prototype-layout.css`、`prototype-components.css`（SHA-256 校验记录于 `docs/ANTIGRAVITY-INTEGRATION.md` 与 `scripts/preserve-check.mjs`） | **已核实** |

---

## 2. 外部参考仓库核查与致谢

### 2.1 `WYJ0904/thewyj.uk`（架构参考与隔离只读实验；未复制进运行时）

- **公开项目地址**：https://github.com/WYJ0904/thewyj.uk
- **固定核查提交**：[`4fc025a044e5e39d742166df9510d488413f7043`](https://github.com/WYJ0904/thewyj.uk/tree/4fc025a044e5e39d742166df9510d488413f7043)
- **审计证据位置**：`junior-learning-platform/docs/THEWYJ-AUDIT.md`、`docs/ARCHITECTURE.md`、`scripts/experiments/thewyj-audit.mjs`、`scripts/experiments/thewyj-pdf-probe.mjs`
- **实际使用方式（区分“设计参考”与“代码复制”）**：
  - **学习平台运行时（`src/`、`public/`、`platform-ui/`）**：**未复制上游源码文件，仅参考工程架构与并发安全边界**。具体借鉴并独立重新实现的设计包括：
    1. 不透明随机令牌只存服务端摘要与并发状态校验（借鉴 `task12` 思路，但将 Web 端 `localStorage` 令牌改为 `HttpOnly Cookie + CSRF`，将自定义四段 PBKDF2 改为标准 `scrypt`）；
    2. 服务端题票快照、禁止浏览器提交答案 key、重复提交 `409` 幂等保护与版本冲突控制（借鉴 `task26`）；
    3. 私有对象上传预留、大小/格式校验与失败补偿删除思路（借鉴 `task14`，并严格限制为机构/师生归属私有访问，不沿用公共临时分享链）；
    4. 敏感管理操作审计及跨账号切换后丢弃迟到异步响应（借鉴 `task18` 与 `js/core/api.js` 思路；`platform-ui/services/dataService.js` 独立实现为 `identityEpoch` 防串号守卫）；
    5. 公共静态壳白名单思维（借鉴 `sw.js` 思路，严禁缓存学生数据/原图/打印预览）。
    - 明确**未采用**：上游会员权益体系、全站管理员读取学习数据模型、以及 Canvas 绘制文字转 JPEG 栅格化 PDF 方案（本平台改用原生 HTML/MathML + 浏览器 A4 排版打印）。
  - **本地隔离研究缓存**：在被 `.gitignore` 忽略的 `junior-learning-platform/.local/references/thewyj/` 中保存了 50 个固定版本文件用于 Git blob 校验及离线纯函数探测。
- **授权背景与待确认事项**：
  - **已记录背景**：用户在本项目中说明其认识 `thewyj.uk` 仓库所有者，并已获仓库所有者允许使用相关内容。
  - **待核实 / 待书面确认**：核查该固定提交根目录**未见项目级 `LICENSE` 或 `COPYING` 文件**（仅 `THIRD_PARTY_NOTICES.md` 列出了其引用的 `qrcode-generator` 与 `OpenCC`），且工作区未保存书面授权文本。因此，**商业运营、公开部署、衍生作品再分发范围、再授权条件及第三方素材权属**仍标注为 **“待用户与权利人书面确认”**，平台开发者不自行替仓库所有者拟定许可条款。

### 2.2 `HKUDS/DeepTutor`（Apache-2.0；仅本机隔离模块探测，尚未接入学习平台运行时）

- **公开项目地址**：https://github.com/HKUDS/DeepTutor
- **固定核查提交**：[`60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db`](https://github.com/HKUDS/DeepTutor/tree/60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db)（v1.7.2）
- **上游许可证与版权**：**Apache License 2.0**（[`LICENSE`](https://github.com/HKUDS/DeepTutor/blob/60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db/LICENSE)），`Copyright 2025 Data Intelligence Lab, The University of Hong Kong`。
- **审计证据位置**：`junior-learning-platform/docs/DEEPTUTOR-AUDIT.md`、`docs/RAG-LOCAL-EVALUATION.md`、`docs/STAGE3-OCR-RAG.md`、`scripts/experiments/deeptutor-module-probe.py`、`scripts/experiments/rag-local-evaluation.py`
- **实际集成状态（严禁把隔离探测说成“已完整接入”）**：
  - **学习平台运行时（`src/`、`public/`、`platform-ui/`）**：**尚未接入 DeepTutor 正式服务、RAG 检索管线或出题模型**。平台运行接口 `GET /api/v1/capabilities` 明确返回 `rag.available = false`（原因 `DEEPTUTOR_RUNTIME_NOT_CONNECTED`）与 `questionGeneration.available = false`（原因 `GENERATION_NOT_CONNECTED`）。平台自研的 `src/retrieval-contract.mjs` 仅定义内部适配拒绝与来源校验边界，未调用 DeepTutor。
  - **本机隔离实验**：仅在被忽略目录 `.local/references/deeptutor/` 中缓存固定 commit 的未修改参考源码文件及 `LICENSE` / `THIRD_PARTY_NOTICES.md`，按 SHA-256 校验后在本地回环脚本中测试过 8 个原始 Python 模块（`naming.py`、`staging.py`、`grading.py`、`mastery.py`、`exercise_lookup.py`、`errors.py`、`parsing/cache.py`、`file_io.py`）。实验发现其 `grading.py` 存在字符相似度误判与否定句误判反例，因此**明确不复用其通用自动判分**；上游 FastAPI / WebSocket 服务、向量库与 LLM 均未启动或联调。
- **Apache-2.0 归属与上游 `NOTICE` / 依赖核查**：
  - 上游 `THIRD_PARTY_NOTICES.md` 列明三项 MIT 组件归属：`CSSwitch`（`Copyright (c) 2026 shanjunjie`）、`Hermes Agent`（`Copyright (c) 2025 Nous Research`）、`thinking-orbs`（`Copyright (c) 2026 Jakub Antalik`）。上述三项组件均未在本平台或隔离探测中使用。
  - **关键依赖提示（`PyMuPDF`）**：DeepTutor 的 `requirements/modules/parsing.txt` 声明依赖 `PyMuPDF>=1.26.0`，其官方采用 **AGPL-3.0 与商业双重许可**（https://pymupdf.readthedocs.io/en/latest/about.html#license-and-copyright）。本平台**未安装、未引入也未运行** `PyMuPDF`；若后续启用 DeepTutor 解析管线，必须单独评估 AGPL-3.0 合规或替换解析器。
  - 按 Apache-2.0 第 4 条，若后续将 DeepTutor 模块实际复制到平台源码或发布物中，必须保留完整的 Apache-2.0 许可证文本、版权声明、修改文件显式变更说明及适用 `NOTICE`（相关文本已预先归档于 [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)）。

### 2.3 `wenshu4119-lgtm/math`（旧版数学筛查与阅卷原型；只读保留与业务参考）

- **公开项目地址**：https://github.com/wenshu4119-lgtm/math
- **固定核查提交**：[`e56614db680fa83ac68210bec69f8d164e7c8fd0`](https://github.com/wenshu4119-lgtm/math/tree/e56614db680fa83ac68210bec69f8d164e7c8fd0)
- **审计证据位置**：`junior-learning-platform/docs/MATH-MIGRATION.md`、`docs/STAGE6-ANTIGRAVITY-PACK.md`、`scripts/experiments/math-inventory.mjs`
- **实际使用方式与授权状态**：
  - 位于 `cloudflare-deploy/` 根目录的原文件保持原样只读留存（`git diff --stat` 为空），未将旧版 `app.js` 或 `paper-worker.mjs` 直接复制到新平台运行时。
  - 新平台参考了其科目/年级/学期范围筛选交互、0–3 人工观察量表、逐题部分分与“只提取试卷结构、丢弃模型自判答案/分数（`normalizeResult`）”的业务边界，并修正了旧版全范围抽样 45 槽截断问题。
  - 原仓库根目录未包含独立 `LICENSE` 文件；其 71 个数学知识点目录名称目前仅作为未导入正式库的规划参考，**对外商业再分发前需由仓库所有者确认教研目录与品牌归属**。

---

## 3. 第三方开源组件、依赖与工具链清单

| 组件名称 | 版本 / 固定提交 | 公开项目链接 | 实际使用范围（严格区分运行时 / 工具链 / 隔离缓存） | 用途说明 | 许可证与版权 / NOTICE 摘要 | 状态 |
|---|---|---|---|---|---|---|
| **Chart.js** | `v4.4.1` | https://www.chartjs.org | 随文件存于 `cloudflare-deploy/chart.min.js` 及 `platform-ui/vendor/chart.min.js`；**仅旧版 `math` 与 `prototype-archive/` 使用，实时 `platform-ui/index.html` 未加载** | 前端统计图表渲染 | **MIT License** · `(c) 2023 Chart.js Contributors`（文件头已保留；完整声明见 `THIRD-PARTY-LICENSES.md`） | **已核实** |
| **@kurkle/color** | `v0.3.2` | https://github.com/kurkle/color | 内嵌于 `platform-ui/vendor/chart.min.js` 构建产物中 | Chart.js 内部颜色解析与换算辅助库 | **MIT License** · `(c) 2023 Jukka Kurkela`（文件头已保留；完整声明见 `THIRD-PARTY-LICENSES.md`） | **已核实** |
| **Tesseract.js & tessdata_fast** | `7.0.0` / commit `87416418...` | https://github.com/naptha/tesseract.js <br> https://github.com/tesseract-ocr/tessdata_fast | 仅在 `junior-learning-platform` 启用 `--ocr` 时由本机 Node 子进程调用；语言文件保存在 `.local/ocr-models/`（`eng` + `chi_sim`），**未打包进 `public/`**，Cloudflare Pages 默认不可用 | 本机离线印刷体中英文 OCR 文字提取 | **Apache License 2.0**（模型目录同时校验 `LICENSE` 文件 SHA-256；分发须保留许可证） | **已核实** |
| **Cloudflare Wrangler（含 miniflare / workerd）** | `4.160.1` | https://github.com/cloudflare/workers-sdk | 列于 `junior-learning-platform/package.json` `devDependencies`（仅本地开发与模拟验证） | Cloudflare Pages / D1 / R2 本地模拟运行时与部署 CLI | Wrangler 声明为 **MIT OR Apache-2.0**；`miniflare` 为 **MIT**；`workerd` 为 **Apache-2.0** | **已核实** |
| **Node.js & SQLite (FTS5)** | Node `>=24.0.0`（实测 `v24.22.1`）/ SQLite `3.53.1` | https://nodejs.org <br> https://www.sqlite.org | 本地开发服务器运行时、`node:sqlite`、测试运行器及独立词面检索基线实验 | HTTP 服务、本地数据库与回归测试 | Node.js 核心为 **MIT License**；SQLite 核心官方声明为 **Public Domain（公有领域）** | **已核实** |
| **Playwright & pdfplumber / pypdf** | Playwright `1.62.1` / pdfplumber `0.11.9` / pypdf `6.21.4` | https://github.com/microsoft/playwright <br> https://github.com/jsvine/pdfplumber <br> https://github.com/py-pdf/pypdf | **仅本地测试验收脚本使用**（`live-integration-test.mjs`、`verify-live-pdfs.py` 等），非平台运行依赖或前端静态资源 | 无头浏览器端到端回归测试与 A4 PDF 尺寸/文本/图片审计 | Playwright：**Apache-2.0**；pdfplumber：**MIT**；pypdf：**BSD-3-Clause** | **已核实** |
| **qrcode-generator & OpenCC 字符词典** | `2.0.4` / `1.4.1` | https://github.com/kazuhikoarase/qrcode-generator <br> https://github.com/BYVoid/OpenCC | **仅存在于 `.local/references/thewyj/` 忽略缓存目录内**；`platform-ui` 与新平台运行时均**未引入、未使用** | 上游 `thewyj.uk` 仓库自带的第三方组件 | `qrcode-generator`：**MIT**（`Copyright Kazuhiko Arase`）；`OpenCC`：**Apache-2.0** | **已核实（未使用）** |

---

## 4. 已核实 vs 待核实与待确认事项汇总

| 分类 | 具体事项 | 当前状态 | 后续要求 / 证据依据 |
|---|---|---|---|
| **已核实** | `platform-ui` 实时工作台（`index.html`、`services/dataService.js`、`js/app.js`、`styles/live.css`）由 Antigravity 编写，零 Mock 回退、零 `localStorage` 伪持久化；Codex 编写 `/api/v1` 后端、D1 迁移、25 类受控导出与主区工作台，且实际复制保留了 Antigravity 的 3 份 CSS（SHA-256 固定校验）。 | **已核实** | `junior-learning-platform/docs/ANTIGRAVITY-INTEGRATION.md`、`scripts/preserve-check.mjs` |
| **已核实** | `DeepTutor` 当前**仅在本机 `.local/references/deeptutor/` 进行过 8 个原始 Python 模块的隔离探测**，未接入平台运行时、未启动 RAG/LLM/FastAPI 服务。 | **已核实** | `docs/DEEPTUTOR-AUDIT.md`、`docs/RAG-LOCAL-EVALUATION.md`、`GET /api/v1/capabilities` |
| **已核实** | 原创全科草稿题库（5 卷合计 795 题 / 265 知识点，另 `quarantined-questions.json` 隔离 5 题暂缓交付：`draft-question-bank.json` 270 题、`draft-question-bank-vol2.json` 54 题、`draft-question-bank-vol3.json` 150 题、`draft-question-bank-vol4.json` 207 题、`draft-question-bank-vol5-zhongkao.json` 114 题）均声明为 `CC0-1.0`，全部标记 `pending_human` 与 `teacherReviewStatus: "unreviewed"`，并与正式测评库（12 题）严格隔离。 | **已核实** | `platform-ui/scripts/verify-draft-questions.mjs`、`verify-draft-questions-independent.py` |
| **待确认** | `WYJ0904/thewyj.uk` 的**正式书面授权条款**（商业用途、公开分发、衍生代码再授权边界及上游素材权属）。 | **待用户与仓库所有者书面确认** | 固定提交 `4fc025a0...` 根目录无 `LICENSE`；`docs/THEWYJ-AUDIT.md` |
| **待确认** | 平台整体对外发布时的**项目级总许可证与版权署名**（不未经核实将自研与多方材料一并宣布为单一开源协议）。 | **待项目所有者确定** | 无项目根级 `LICENSE` 文件 |
| **待确认** | 未来若正式集成 `DeepTutor` 文档解析或打包分发生态依赖时，对 **`PyMuPDF`（AGPL-3.0 / 商业双许可）** 及全量传递依赖生成 SBOM 审计。 | **待后续集成阶段处理** | `requirements/modules/parsing.txt`、`docs/DEEPTUTOR-AUDIT.md` 第 6 节 |
| **待确认** | 5 卷合计 **795 道交付草稿题（265 知识点）**、**5 题主动隔离暂缓清单**与参考自旧 `math` 的 71 个知识点目录，须由真人教师与教研逐题核验（含 Vol 3–5 跨学科口径、37 幅 SVG 视觉渲染及 `humanFactCheckRequired: 549` 题）并由 Codex 扩展多学科接口后方可用于正式测评。 | **待人工教研审核** | `platform-ui/question-bank/COVERAGE-PLAN.md`、`quarantined-questions.json`、`docs/MATH-MIGRATION.md` |
