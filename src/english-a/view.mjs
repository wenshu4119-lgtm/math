export const studentPage=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>高考英语 · 提分账本</title>
<link rel="stylesheet" href="/frontend/styles/math-ledger.css?v=mark30b"><link rel="stylesheet" href="/public/vendor/katex-0.19.1/katex.min.css">
<link rel="preload" as="style" href="/frontend/english-a/app.css?v=nav1">
<link rel="modulepreload" href="/frontend/english-a/app.js?v=nav2">
<script type="module" src="/frontend/english-a/shared.js?v=nav2"></script></head>
<body class="ledger"><div id="app" hidden aria-live="polite">正在读取数学账本…</div><dialog></dialog><div role="status" id="notice" hidden></div></body></html>`
export const staffPage=admin=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>新版英语 · ${admin?'逐人授权':'学生进度'}</title><link rel="stylesheet" href="/frontend/english-a/app.css?v=ea1">
<header><nav><a href="/${admin?'admin':'teacher'}/cockpit">← 返回指挥舱</a><strong>高考英语 · 150 分</strong></nav></header>
<main><h1>${admin?'新版英语逐人授权':'已授权学生'}</h1>
<p class="muted">${admin?'学生开通后，可单独授权唯一在任的英语老师。撤回不清除学习记录。':'仅显示授课关系唯一且已获授权的学生。'}</p>
<section class="card" style="margin-top:20px"><p id="message" role="status">正在核对授权…</p><div id="people"></div></section>
<dialog id="confirm" class="card"><h2>确认变更</h2><p id="summary"></p><form method="dialog" class="actions" style="margin-top:16px"><button value="cancel">取消</button><button class="primary" value="yes">确认</button></form></dialog>
</main><script type="module" src="/frontend/english-a/staff.js?v=ea1"></script></html>`
