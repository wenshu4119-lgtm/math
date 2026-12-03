# AI 接入、OpenAI 优先路由与预算运维说明

## 一、架构总览

本平台（Cloudflare Workers + D1）已升级为统一服务端 AI 服务层，所有生成类业务入口统一按以下优先级执行，**不引入大型外部路由平台，不改变站点前端交互契约，也不修改任何向量索引/Embedding 模型**：

1. **安全缓存（`ai_response_cache`）**：仅对可安全复用的公共非隐私、非图片请求（目前为未收录校名分数线估算 `cutoff_lookup`）生效；缓存键包含 `scope`、`taskType`、`model`、`promptVersion` 与输入哈希，绝不缓存学生个人错题、图片或隐私作答。
2. **OpenAI API 主用路径（`ai-service.mjs` -> Responses API `/v1/responses`）**：
   - 使用到账赠款组织下的独立 Project API Key（`OPENAI_API_KEY` + `OPENAI_ORG_ID` + `OPENAI_PROJECT_ID`），所有主用消耗直接归属该组织。
   - **OpenAI 预算可用且服务正常时，绝不按比例向 Cloudflare 分流**。
   - 默认按业务规则选择 `gpt-6-luna` 或 `gpt-6.2-sol`，绝不额外调用一次大模型做路由决策。
3. **Cloudflare Workers AI 备用路径（`env.AI`）**：
   - 仅在 OpenAI 预算不足、未核准（`site_allocated_budget_usd <= 0`）、赠款到期、确认额度耗尽/硬限额触顶、短暂故障熔断，或管理员开启紧急回滚开关（`routing_mode = 'cloudflare_only'`）时启用。
   - 严格校验模型能力：图片任务必须由具备视觉能力的 `@cf/mistralai/mistral-small-3.1-24b-instruct` 承接，绝不丢弃图片降级成纯文本；若备用模型不满足图片或工具能力，则保留任务并明确提示。
4. **双边均不可用**：将脱敏后的任务元数据写入 D1 `ai_pending_tasks` 表，返回 `503` 及 `taskPreserved: true`、`taskId` 与学生端友好提示（不泄露任何密钥、账单或堆栈）。

---

## 二、现有 AI 入口全清单

| 业务入口（Worker 路由 / 引擎） | 任务类型 (`taskType`) | 默认 OpenAI 模型 | 升级路径 | Cloudflare 备用模型 | 备注 |
|---|---|---|---|---|---|
| `POST /api/paper/analyze` & `/api/v1/papers/analyze` | `paper_structure_ocr` + `node_classification` | `gpt-6-luna` (含图片) | Schema 校验失败升级 `gpt-6.2-sol` | `@cf/mistralai/mistral-small-3.1-24b-instruct` (阶段1) + `llama-3.3-70b` (阶段2) | 保留图片、严禁批改，强制 `needsReview: true` |
| `POST /api/v1/ai/cutoff-lookup` | `cutoff_lookup` | `gpt-6-luna` (`effort: none`) | 无 | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 唯一启用 `public` 安全缓存（24h） |
| `POST /api/v1/exams/assemble-ai` (`exam-engine.mjs`) | `exam_nl_blueprint` | `gpt-6-luna` | 无 | `@cf/meta/llama-3.1-8b-instruct` | 失败不阻塞，自动回退确定性组卷规则 |
| `POST /api/v1/admin/ingest-preview` (`question-ingestor.mjs`) | `question_split` + `node_classification` | `gpt-6-luna` | 切题失败可升 `gpt-6.2-sol` | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 一二级查重 + Top-15 节点精选 |
| `POST /api/v1/admin/match-nodes-ai` (`question-ingestor.mjs`) | `node_classification` | `gpt-6-luna` | 无 | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` / `llama-3.1-8b-fp8` | 批量题型对齐 |
| `POST /api/v1/admin/ocr-formula-sheet` | `formula_ocr` | `gpt-6-luna` (含图片) | JSON 校验失败升 `gpt-6.2-sol` | `@cf/mistralai/mistral-small-3.1-24b-instruct` | 图片公式转 KaTeX LaTeX |
| `POST /api/v1/admin/solve-questions-ai` | `question_solve_complex` | `gpt-6.2-sol` | 无（Astra 默认关闭） | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 复杂理科/多步求解直走 Sol |
| `POST /api/v1/admin/merge-solve-passage` | `english_passage_solve` | `gpt-6.2-sol` | 无 | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 英语完整语篇套题精解 |
| `POST /api/v1/english/enrich-question` | `english_enrich_simple` / `english_enrich_complex` | 单选/短填空走 `gpt-6-luna`；长语篇/完形/写作直走 `gpt-6.2-sol` | 简单题未达门禁升 `gpt-6.2-sol` | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 支持 `X-Idempotency-Key` / `requestId` 写库幂等 |
| `POST /api/v1/english/generate-3d9m` | `english_3d9m_section` + `english_vocab_json` | 1~3 模块走 `gpt-6.2-sol`；词汇 JSON 抽取走 `gpt-6-luna` | 词汇 JSON 失败升 `gpt-6.2-sol`；Astra 须显式授权 | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 保留 ≥2200 字与六大标题防偷懒门禁 |
| `POST /api/v1/history/generate-study` & `/api/v1/history/enrich-question` | `history_study_complex` | `gpt-6.2-sol` | 仅在显式授权时可升 Astra | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 保留六维一体与 ≥600/650 字熔断门禁 |
| `POST /api/v1/politics/generate-study` & `/api/v1/politics/enrich-question` | `politics_study_complex` | `gpt-6.2-sol` | 仅在显式授权时可升 Astra | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 保留五模块四维旗舰解析门禁 |
| `POST /api/v1/ai/stream` | 统一流式 SSE 入口 | 按任务规则 | 仅未输出前允许切换 | 同任务备用模型 | 已输出部分正文后断流严禁拼接另一模型输出 |

> **说明**：仓库中的离线批处理脚本（如 `scripts/geo_workers_ai.py`、`scripts/enrich_history_explanations.mjs` 等）为本地运维脚本，其中调用线上 `/api/v1/*` 的脚本会自动继承本次 Worker 改造；直连 Cloudflare API 的 `geo_workers_ai.py` 与直连 OpenAI/DeepSeek 的 `enrich_history_explanations.mjs` 仍保留原脚本逻辑，未做改动。

---

## 三、真实扣费路径、硬消费限额与预算估算边界

### 1. OpenAI 赠款与硬消费限额
- **共享组织预算**：同一 OpenAI Organization 下的所有项目共享这笔标称 200 美元赠款；即使本网站使用独立 Project Key（`OPENAI_PROJECT_ID`），也**不能**物理隔离组织内的其他项目。
- **不把 200 美元写死**：`ai_policy_state` 持久化存储 `budget_version`、`site_allocated_budget_usd`、`grant_verified_remaining_usd`、`other_projects_spend_usd`、`reserve_buffer_usd`（默认 \$5）与 `grant_expires_at`。**若 `site_allocated_budget_usd <= 0`（默认未核对状态），系统会安全降级走 Cloudflare，绝不假设存在可用 \$200**。
- **重启与跨月不自动恢复余额**：Worker 重启或自然月 1 日不会重置 `site_spent_usd`；只有管理员在确认新赠款到账后更新 `budgetVersion`（管理台保存或更新环境变量 `OPENAI_BUDGET_VERSION`）才开启新周期并恢复 OpenAI 优先。
- **关于硬限额（Hard Spend Limits）与账单接口**：
  - OpenAI **Spend Alerts** 仅发邮件提醒，不阻断扣费；必须在 OpenAI 控制台 **Settings → Organization → Limits**（以及 Project Limits）设置 **Hard Spend Limit**，才能在触顶后返回 `organization_spend_limit_exceeded` / `project_spend_limit_exceeded` 并由本系统立即切换 Cloudflare。
  - 若组织内同时存在自购余额（Prepaid Credits），赠款耗尽后 OpenAI 可能继续从自购余额扣费，且平台硬限额通常有数分钟执行延迟。因此本系统强制应用侧 **D1 原子预留 + 保守安全余量（`reserve_buffer_usd`）**；但仍需如实说明：应用侧预算控制无法做到“精确花到最后一分钱且绝对 0 误差”，尤其是同一组织下还有其他未接入本站台账的外部程序时，需通过管理台的「他项目消耗」定期核减。
  - **Costs 接口权限**：普通 Project Key 无权调用 `/v1/organization/costs`（系统绝不调用未公开网页接口或索取 Cookie）。只有配置了可选 `OPENAI_ADMIN_KEY` 时，管理台点击「对账 OpenAI Costs」才会拉取组织账单消费并标记为 `openai_costs_api_reconciled`；否则明确标注为「本站台账估算 / 人工核对」。
- **超时与断流费用处理**：请求超时、客户端取消或流式中断时，已预留费用转入 `site_unconfirmed_usd`（挂账待核销），**绝不立即按 \$0 释放**，防止并发请求穿透预算。

### 2. Cloudflare 备用额度（三桶分开统计）
- **Workers AI 每日免费配额**：所有套餐包含每日 `10,000 Neurons` 免费额度，系统严格按 **UTC 日期（`00:00 UTC`）** 统计与重置，管理后台统一换算为 `Asia/Shanghai` 展示，绝不按浏览器本地日期随意清零。
- **Workers Paid 超额计费**：免费配额耗尽后，仅当 `cf_plan_type = 'paid'` 且 `cf_paid_monthly_budget_usd > 0` 时，才按官方 `$0.011 / 1,000 Neurons` 在分配预算内放行；Paid 套餐同样受预算封顶保护，不允许无限超额。
- **AI Gateway 预付额度与 BYOK**：`cf_gateway_prepaid_budget_usd` 单独核算，不与 Workers AI 免费 Neurons 混算。若将 `OPENAI_BASE_URL` 指向 Cloudflare AI Gateway，服务端强制校验 `OPENAI_API_KEY` 非空并放在 `Authorization: Bearer ...` 请求头中，防止缺 Key 时静默回退到 Cloudflare Unified Billing 提前扣减 Cloudflare 余额。

---

## 四、本地运行、测试与部署

### 1. 本地运行测试
```powershell
# 确认 Node.js >= 22（若未在默认 PATH，可前置本机 Node 22 目录）
$env:PATH = "C:\Users\Administrator\.workbuddy-ai\binaries\node\versions\22.22.2-6;$env:PATH"

# 语法检查
node --check ai-config.mjs
node --check ai-budget-store.mjs
node --check ai-service.mjs
node --check paper-worker.mjs
node --check exam-engine.mjs
node --check question-ingestor.mjs
node --check app.js

# 运行全量单元测试与 E2E 路由/预算/并发/流式测试
node --test tests\*.test.mjs
```

### 2. 本地模拟启动 Worker（Wrangler）
```powershell
# 1. 复制配置模板并填入真实访问码与测试密钥
Copy-Item .dev.vars.example .dev.vars

# 2. 本地初始化 D1 表结构（首次或更新 schema 后）
npx wrangler d1 execute mingshi-planning-db --local --file=schema.sql

# 3. 启动本地 Worker 预览
npx wrangler dev
```

### 3. 生产环境部署步骤（需确认密钥与预算后执行）
```powershell
# 1. 更新线上 D1 数据库结构（新增 ai_* 表）
npx wrangler d1 execute mingshi-planning-db --remote --file=schema.sql

# 2. 通过 Wrangler Secrets 写入敏感密钥（切勿写入 wrangler.jsonc 或代码仓库）
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put OPENAI_ORG_ID
npx wrangler secret put OPENAI_PROJECT_ID
# 可选（如有组织 Admin Key 用于对账）：
# npx wrangler secret put OPENAI_ADMIN_KEY

# 3. 部署 Worker
npx wrangler deploy
```

### 4. 一键回滚办法
1. **管理台在线秒级回滚（推荐）**：管理员登录总控台 → 「AI 路由与预算控制台」→ 将「路由策略开关」切换为 **`仅 Cloudflare（紧急回滚）`** 或 **`暂停全部生成 AI`** → 点击「保存预算核对并生效」，即时生效，无需重新部署代码。
2. **命令行变量回滚**：将 `wrangler.jsonc` 中 `"AI_ROUTING_MODE"` 改为 `"cloudflare_only"` 后执行 `npx wrangler deploy`，即可恢复此前完全使用 Cloudflare Workers AI 的运行路径。
