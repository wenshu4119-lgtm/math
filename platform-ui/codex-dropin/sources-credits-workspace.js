// Zero-conflict drop-in ES module for Codex (`junior-learning-platform/public/`)
// Provides verified code provenance, external references, third-party license notices,
// and pending confirmation items with zero secrets, API keys, server addresses, or PII.

export const SOURCES_AND_CREDITS_DATA = Object.freeze({
  updatedAt: '2026-11-14',
  principles: Object.freeze([
    '“参考设计/架构”不等于“复制代码”；“在隔离环境做过模块探测”不等于“已将外部服务完整接入学习平台运行时”。',
    '所有结论严格依据本地源码、Git 提交哈希与许可证文件；没有直接证据的事项标注为“待核实 / 待确认”，不虚构贡献比例或整站开源协议。',
    '页面与导出文本不包含任何账号凭据、API 密钥、服务器 IP/端口、学生资料或私人授权材料。'
  ]),
  collaborators: Object.freeze([
    {
      actor: 'Antigravity',
      scope: 'cloudflare-deploy/platform-ui/',
      summary: '编写多角色 UI 原型与 3 份基础样式（tokens/layout/components）、实时 /api/v1 工作台、46/46 OpenAPI SDK 封装、防串号 identityEpoch、独立可合入工作区模块、端到端与 PDF 审计脚本及 5 卷全科（含中考综合）795 道 CC0-1.0 隔离草稿题库（另 5 题暂缓隔离）。',
      copiedCrossRepo: '无外部第三方业务源码复制到实时运行代码；prototype-archive 留存 Chart.js v4.4.1（MIT）。',
      status: '已核实'
    },
    {
      actor: 'Codex',
      scope: 'junior-learning-platform/',
      summary: '编写 /api/v1 后端路由与权限隔离逻辑、D1/SQLite 4 个结构迁移、25 类受权打印导出框架、主区工作台、本机 Tesseract OCR 子进程封装及外部项目只读源码审计与实验脚本。',
      copiedCrossRepo: '已将 Antigravity 初始原型 3 份 CSS 文件复制固定为 public/styles/prototype-{tokens,layout,components}.css 并做 SHA-256 一致性校验（见 docs/ANTIGRAVITY-INTEGRATION.md）。',
      status: '已核实'
    }
  ]),
  externalReferences: Object.freeze([
    {
      id: 'thewyj',
      name: 'WYJ0904/thewyj.uk',
      repoUrl: 'https://github.com/WYJ0904/thewyj.uk',
      pinnedCommit: '4fc025a044e5e39d742166df9510d488413f7043',
      pinnedUrl: 'https://github.com/WYJ0904/thewyj.uk/tree/4fc025a044e5e39d742166df9510d488413f7043',
      licenseStatus: '根目录未见 LICENSE / COPYING 文件（仅 THIRD_PARTY_NOTICES.md 列有内置第三方组件）',
      relation: '工程设计与安全边界参考 + 隔离目录 50 文件只读验证；零源码复制到学习平台运行时',
      runtimeStatus: '仅借鉴思想并由本平台独立重构实现；未沿用会员体系、管理员全站读取、localStorage 令牌及 JPEG 栅格 PDF',
      verifiedFacts: [
        '参考服务端不透明会话摘要、并发状态校验、题票快照与 409 幂等提交、私有对象失败补偿清理与切换账号丢弃陈旧响应设计。',
        '用户表示认识该仓库所有者并已获允许使用；已在文档中如实记录该背景。'
      ],
      pendingConfirmation: '待用户与仓库所有者补充正式书面授权条款（商业使用、公开部署、衍生再分发及第三方素材权利），本说明不自行推定许可范围。',
      statusBadge: '背景已记录 · 条款待确认'
    },
    {
      id: 'deeptutor',
      name: 'HKUDS/DeepTutor',
      repoUrl: 'https://github.com/HKUDS/DeepTutor',
      pinnedCommit: '60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db',
      pinnedUrl: 'https://github.com/HKUDS/DeepTutor/tree/60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db',
      licenseStatus: 'Apache License 2.0（Copyright 2025 Data Intelligence Lab, The University of Hong Kong）',
      relation: 'Apache-2.0 隔离参考目录（.local/references/deeptutor/）8 个未修改 Python 模块探测；未复制进 src/、public/ 或 platform-ui/',
      runtimeStatus: '尚未接入学习平台运行时（GET /api/v1/capabilities 返回 rag/questionGeneration 均不可用；未运行官方 FastAPI/WS、向量库或 LLM）',
      verifiedFacts: [
        '已完成命名、去重暂存、判分反例、证据分数与合成替身题号检索的回环断言实验。',
        '上游 THIRD_PARTY_NOTICES.md 所列 CSSwitch / Hermes Agent / thinking-orbs 均未在本平台使用。',
        '单独警示：上游 parsing.txt 含 PyMuPDF>=1.26.0（AGPL-3.0 / 商业双许可），本平台未安装亦未使用 PyMuPDF。'
      ],
      pendingConfirmation: '若后续实际 vendoring 或连接 DeepTutor 解析/RAG 服务，须按 Apache-2.0 第 4 条随包保留完整 LICENSE/NOTICE/修改声明，并另行解决 PyMuPDF 的 AGPL 许可。',
      statusBadge: 'Apache-2.0 · 运行时未接入'
    },
    {
      id: 'legacy-math',
      name: 'wenshu4119-lgtm/math（旧版数学筛查原型）',
      repoUrl: 'https://github.com/wenshu4119-lgtm/math',
      pinnedCommit: 'e56614db680fa83ac68210bec69f8d164e7c8fd0',
      pinnedUrl: 'https://github.com/wenshu4119-lgtm/math/tree/e56614db680fa83ac68210bec69f8d164e7c8fd0',
      licenseStatus: '根目录未设独立 LICENSE（用户既有项目成果，只读完整保留于 cloudflare-deploy/ 根目录）',
      relation: '原文件无改动保留；参考业务流程经验与只读函数实验，未将旧代码直接迁入新平台运行时',
      runtimeStatus: '已修复全范围 45 槽截断，保留 0–3 人工观察、部分分与仅抽结构不信模型判分（normalizeResult）思想；71 个数学目录待教研审校后迁入',
      verifiedFacts: [
        '已跟踪文件 git diff --stat 为空，旧网站未被覆写。'
      ],
      pendingConfirmation: '对外分发前需确认既有品牌文案与教研目录权属。',
      statusBadge: '已完整保留 · 待目录审校'
    }
  ]),
  thirdPartyComponents: Object.freeze([
    {
      name: 'Chart.js',
      version: '4.4.1',
      url: 'https://www.chartjs.org',
      scope: 'platform-ui/vendor/chart.min.js（仅 prototype-archive/ 使用；实时页未加载）',
      purpose: '浏览器图表绘制',
      license: 'MIT License',
      notice: '(c) 2023 Chart.js Contributors',
      status: '已核实'
    },
    {
      name: '@kurkle/color',
      version: '0.3.2',
      url: 'https://github.com/kurkle/color',
      scope: '内嵌于 platform-ui/vendor/chart.min.js',
      purpose: 'Chart.js 内部颜色工具依赖',
      license: 'MIT License',
      notice: '(c) 2023 Jukka Kurkela',
      status: '已核实'
    },
    {
      name: 'Tesseract.js & tessdata_fast',
      version: '7.0.0 / 87416418...',
      url: 'https://github.com/naptha/tesseract.js',
      scope: 'junior-learning-platform --ocr 本机子进程（未打包进 public/）',
      purpose: '离线印刷体中英文 OCR 文字提取',
      license: 'Apache License 2.0',
      notice: '随 .local/ocr-models/ 校验固定 SHA-256 与 LICENSE',
      status: '已核实'
    },
    {
      name: 'Cloudflare Wrangler (含 miniflare / workerd)',
      version: '4.160.1',
      url: 'https://github.com/cloudflare/workers-sdk',
      scope: 'junior-learning-platform devDependencies（开发测试工具链）',
      purpose: '本地 Pages/D1/R2 模拟与迁移测试',
      license: 'MIT OR Apache-2.0（miniflare MIT / workerd Apache-2.0）',
      notice: '非浏览器端分发包',
      status: '已核实'
    },
    {
      name: 'Node.js & SQLite (FTS5)',
      version: '>=24.0.0 / 3.53.1',
      url: 'https://nodejs.org',
      scope: '本地联调后端运行时、node:sqlite 与检索基线实验',
      purpose: '本地服务与数据持久化',
      license: 'Node.js: MIT · SQLite: Public Domain',
      notice: 'SQLite 核心官方声明为公有领域',
      status: '已核实'
    },
    {
      name: 'Playwright / pdfplumber / pypdf',
      version: '1.62.1 / 0.11.9 / 6.21.4',
      url: 'https://github.com/microsoft/playwright',
      scope: '仅自动化测试与 A4 PDF 审计脚本使用（非运行时依赖）',
      purpose: '无头浏览器 E2E 与 PDF 内容/尺寸校验',
      license: 'Playwright: Apache-2.0 · pdfplumber: MIT · pypdf: BSD-3-Clause',
      notice: '不随前端资产分发',
      status: '已核实'
    },
    {
      name: 'qrcode-generator & OpenCC 词典',
      version: '2.0.4 / 1.4.1',
      url: 'https://github.com/kazuhikoarase/qrcode-generator',
      scope: '仅存在于 .local/references/thewyj/ 缓存目录（本平台未使用）',
      purpose: '上游 thewyj.uk 第三方通知记录组件',
      license: 'qrcode-generator: MIT · OpenCC: Apache-2.0',
      notice: '若未来复用需保留 Kazuhiko Arase 及 BYVoid/OpenCC 声明',
      status: '已核实（未使用）'
    }
  ]),
  pendingConfirmations: Object.freeze([
    {
      item: 'thewyj.uk 书面授权范围',
      detail: '用户表示认识所有者并获允许，但仓库无项目级 LICENSE；商业部署、公开再分发及子授权范围待权利人书面确认。'
    },
    {
      item: '平台项目级总许可证与版权归属',
      detail: '当前仓库未声明统一根级开源许可证；正式发布前须由项目所有者明确自研部分授权方式，绝不擅自套用单个开源协议覆盖全项目。'
    },
    {
      item: 'PyMuPDF (AGPL-3.0) 与后续 DeepTutor 传递依赖',
      detail: '若未来启用 DeepTutor 完整解析链路，须先解决 PyMuPDF AGPL-3.0 限制或改用替代解析库，并对真实安装环境执行完整 SBOM 核查。'
    },
    {
      item: '5 卷 795 道全科草稿题库（另 5 题隔离）与 71 个历史数学目录的人工教研审核',
      detail: 'platform-ui/question-bank/ 下 Vol 1–5 共 795 题（265 知识点）及 quarantined-questions.json 中 5 题当前均处于 pending_human / unreviewed 隔离态，须真人教师逐题审核并待 Codex 扩展多学科契约后方可入正式库。'
    }
  ])
});

const FORBIDDEN_EXPOSURE_PATTERNS = [
  /IsolatedTestPass/i,
  /127\.0\.0\.1/,
  /localhost:\d+/,
  /SESSION_SECRET/i,
  /CF_API_TOKEN/i,
  /OPENAI_API_KEY/i
];

export function auditSensitiveExposure(text) {
  const value = String(text || '');
  const hits = [];
  for (const pat of FORBIDDEN_EXPOSURE_PATTERNS) {
    if (pat.test(value)) {
      hits.push(pat.source);
    }
  }
  return {
    safe: hits.length === 0,
    hits
  };
}

export function renderSourcesCreditsWorkspace(ctx) {
  const { h, card, row, btn, notice, heading, main } = ctx;
  if (!main) {
    throw new Error('ctx.main is required');
  }
  const nodes = [
    heading('关于本项目 · 代码来源与第三方致谢', '严格区分自研实现、设计参考、隔离探测与第三方开源许可（仅展示公开可核实信息）'),
    ...SOURCES_AND_CREDITS_DATA.principles.map((p) => notice(p)),
    card(
      h('h2', '核心协作分工（Antigravity & Codex）'),
      ...SOURCES_AND_CREDITS_DATA.collaborators.map((c) => row(
        h('strong', `${c.actor}（${c.scope}）· ${c.status}`),
        h('p', c.summary),
        h('small', `跨仓库复用事实：${c.copiedCrossRepo}`)
      ))
    ),
    card(
      h('h2', '外部参考仓库与授权边界核查'),
      ...SOURCES_AND_CREDITS_DATA.externalReferences.map((ref) => row(
        h('strong', `${ref.name} · ${ref.statusBadge}`),
        h('p', `公开链接：${ref.repoUrl} | 固定提交：${ref.pinnedCommit}`),
        h('p', `许可证状态：${ref.licenseStatus}`),
        h('p', `实际关系：${ref.relation}`),
        h('p', `平台运行时状态：${ref.runtimeStatus}`),
        ...ref.verifiedFacts.map((f) => h('small', `已核实：${f}`)),
        h('small', `待确认：${ref.pendingConfirmation}`)
      ))
    ),
    card(
      h('h2', '第三方开源组件与 NOTICE 清单'),
      ...SOURCES_AND_CREDITS_DATA.thirdPartyComponents.map((pkg) => row(
        h('strong', `${pkg.name} ${pkg.version}（${pkg.license}）· ${pkg.status}`),
        h('p', `作用：${pkg.purpose} | 使用范围：${pkg.scope}`),
        h('small', `声明：${pkg.notice} | 主页：${pkg.url}`)
      ))
    ),
    card(
      h('h2', '待用户与权利人确认事项'),
      ...SOURCES_AND_CREDITS_DATA.pendingConfirmations.map((p) => row(
        h('strong', `待核实 / 待确认：${p.item}`),
        h('p', p.detail)
      ))
    )
  ];
  if (typeof ctx.onBack === 'function' && btn) {
    nodes.push(btn('返回工作台', ctx.onBack, 'secondary'));
  }
  main.replaceChildren(...nodes);
}
