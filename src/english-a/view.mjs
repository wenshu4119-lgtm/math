export const studentPage=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>高考英语 · 提分账本</title><link rel="stylesheet" href="/frontend/english-a/app.css?v=ea1"></head>
<body><header><nav><a class="logo" href="/student/cockpit?subject=en"><svg viewBox="0 0 34 34" width="36" height="36"><rect width="34" height="34" rx="10" fill="#135c53"/><path d="M6 9q5-1 11 3 6-4 11-3v15q-5-1-11 2-6-3-11-2Z M17 12v14" fill="none" stroke="white" stroke-width="1.8" stroke-linejoin="round"/><path d="M21 6h4v10l-2-2-2 2Z" fill="#efbd6b"/></svg><strong>考点消灯</strong></a>
<div class="tabs"><a href="/student/english-ledger">提分账本</a><a href="/student/english-vocab">核心词汇舱</a></div>
<a class="old" href="/student/cockpit?subject=en">英语驾驶舱 ↗</a></nav></header>
<main id="app" aria-live="polite">正在读取学习记录…</main><div id="note" role="status"></div>
<footer>MRXU　 /　 高考英语　 ·　 <span id="mode"></span></footer>
<script type="module" src="/frontend/english-a/app.js?v=ea1"></script></body></html>`
export const staffPage=admin=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>新版英语 · ${admin?'逐人授权':'学生进度'}</title><link rel="stylesheet" href="/frontend/english-a/app.css?v=ea1">
<header><nav><a href="/${admin?'admin':'teacher'}/cockpit">← 返回指挥舱</a><strong>高考英语 · 150 分</strong></nav></header>
<main><h1>${admin?'新版英语逐人授权':'已授权学生'}</h1>
<p class="muted">${admin?'学生开通后，可单独授权唯一在任的英语老师。撤回不清除学习记录。':'仅显示授课关系唯一且已获授权的学生。'}</p>
<section class="card" style="margin-top:20px"><p id="message" role="status">正在核对授权…</p><div id="people"></div></section>
<dialog id="confirm" class="card"><h2>确认变更</h2><p id="summary"></p><form method="dialog" class="actions" style="margin-top:16px"><button value="cancel">取消</button><button class="primary" value="yes">确认</button></form></dialog>
</main><script type="module" src="/frontend/english-a/staff.js?v=ea1"></script></html>`
