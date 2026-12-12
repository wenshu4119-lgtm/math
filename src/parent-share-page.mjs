const clientScript = String.raw`
'use strict';
{
  const endpoint = '/api/parent/shared-report';
  const query = new URLSearchParams(location.search);
  const token = query.get('token') || history.state?.parentReportToken || '';
  if (query.has('token')) history.replaceState({ parentReportToken: token }, '', '/parent?shared=1');

  const $ = id => document.getElementById(id);
  const subjects = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物',
    politics: '政治', hist: '历史', geo: '地理' };
  const lights = { green: '绿灯', yellow: '黄灯', red: '红灯', gray: '灰锁' };
  const date = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric' });
  const formatDate = value => date.format(new Date(value));
  const expired = '家长链接无效或已过期，请联系教务获取新链接。';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function read(path) {
    const response = await fetch(endpoint + path, { method: 'GET', credentials: 'omit', cache: 'no-store',
      referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + token } });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || '暂时无法读取，请稍后重试。');
    }
    return response;
  }

  function showReport(report) {
    $('report-meta').textContent = report.alias + ' · ' + report.week.start + ' 至 ' + report.week.end;
    const weekly = report.weekly;
    const text = weekly.summary ? [weekly.summary] : [];
    if (weekly.hasLearningData) {
      if (weekly.planned || weekly.completed) text.push('截至今天，完成了 ' + weekly.completed + ' 项学习任务，计划共 ' + weekly.planned + ' 项。');
      if (weekly.lessons) text.push('这周上了 ' + weekly.lessons + ' 次面授课。');
    }
    $('report-week').textContent = text.join('') || '本周还没有练习或上课记录。';

    $('empty-lights').hidden = report.lights.length > 0;
    for (const subject of report.lights) {
      const item = element('li', undefined, 'light-subject');
      const counts = element('div', undefined, 'light-counts');
      for (const [key, label] of Object.entries(lights)) counts.append(element('span', label + ' ' + subject.counts[key], key));
      counts.append(element('span', '未学 ' + subject.counts.unstarted));
      item.append(element('strong', subject.label), counts);
      $('report-lights').append(item);
    }

    $('empty-comments').hidden = report.comments.length > 0;
    for (const comment of report.comments) {
      const item = element('li', undefined, 'comment');
      item.append(element('strong', (subjects[comment.subject] || comment.subject || '课程') + ' · ' + formatDate(comment.createdAt)),
        element('p', comment.text));
      $('report-comments').append(item);
    }
    $('report-content').hidden = false;
    $('report-status').textContent = '';
  }

  async function download(file, button) {
    const status = $('file-status');
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      status.textContent = '请回到微信聊天，复制教务发来的原始邀请链接，在系统浏览器粘贴打开后再下载。';
      return;
    }
    button.disabled = true;
    try {
      const response = await read('/files/' + encodeURIComponent(file.id));
      const object = URL.createObjectURL(await response.blob());
      const link = element('a');
      const suffix = '.' + file.fileExt;
      const title = file.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
      link.href = object;
      link.download = title.toLowerCase().endsWith(suffix) ? title : title + suffix;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(object), 30000);
      status.textContent = '已开始下载。';
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  let nextOffset = 0;
  async function loadFiles() {
    const status = $('file-status');
    const more = $('more-files');
    more.disabled = true;
    status.textContent = '正在读取讲义…';
    try {
      const result = await (await read('/files?offset=' + nextOffset)).json();
      for (const file of result.files) {
        const item = element('li', undefined, 'handout');
        const description = element('div');
        const button = element('button', '下载讲义');
        button.type = 'button';
        button.setAttribute('aria-label', '下载讲义 ' + file.title);
        button.addEventListener('click', () => void download(file, button));
        description.append(element('strong', file.title),
          element('small', (subjects[file.subject] || '综合') + ' · ' + formatDate(file.createdAt)));
        item.append(description, button);
        $('report-files').append(item);
      }
      nextOffset = result.nextOffset;
      more.hidden = nextOffset == null;
      status.textContent = $('report-files').children.length ? '' : '档案柜暂无可查看的讲义。';
    } catch (error) {
      status.textContent = error.message;
      more.hidden = false;
      more.textContent = '重试读取讲义';
      return;
    } finally {
      more.disabled = false;
    }
    more.textContent = '更多讲义';
  }

  $('more-files').addEventListener('click', () => void loadFiles());
  async function start() {
    if (!token) {
      $('report-status').textContent = expired;
      return;
    }
    try {
      showReport((await (await read('')).json()).report);
      await loadFiles();
    } catch (error) {
      $('report-status').textContent = error.message || '暂时无法读取家长战报。';
    }
  }
  void start();
}
`;

export function renderParentSharePage(method, headers) {
  const nonce = crypto.randomUUID().replaceAll('-', '');
  const page = '<!doctype html>' + `
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>家长学情战报 · 考点消灯</title>
<style nonce="${nonce}">
:root { color-scheme: light; font: 16px/1.6 "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; color: #0f172a; background: #faf9f6; font-variant-numeric: tabular-nums; }
* { box-sizing: border-box; }
body { margin: 0; }
main { width: min(100% - 28px, 760px); margin: 28px auto 48px; }
header, section { margin-bottom: 14px; padding: clamp(18px, 4vw, 30px); border-radius: 8px; background: #fff; border: 1px solid #dce0e4; }
header { padding-inline: 0; background: transparent; border: 0; border-bottom: 1px solid #bfc7cf; border-radius: 0; }
h1, h2, p { margin: 0; }
h1 { font-size: clamp(24px, 7vw, 36px); }
h2 { font-size: 19px; margin-bottom: 12px; }
header p { color: #566174; margin-top: 5px; }
ul { list-style: none; padding: 0; margin: 0; }
li + li { border-top: 1px solid #e4ebee; }
li { padding: 10px 0; }
li:last-child { padding-bottom: 0; }
.light-counts { display: flex; flex-wrap: wrap; gap: 5px 8px; margin-top: 5px; }
.light-counts span { padding: 2px 7px; border-radius: 5px; font-size: .85rem; background: #eef1f4; }
.light-counts .green { background: #e7f3ed; color: #19694f; }
.light-counts .yellow { background: #fdf1d6; color: #895309; }
.light-counts .red { background: #fbece9; color: #a13e39; }
.light-counts .gray { background: #eff1f3; color: #566273; }
.handout { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between; }
.handout strong, .comment p { overflow-wrap: anywhere; }
.comment p { white-space: pre-wrap; margin-top: 3px; }
small { color: #49616b; display: block; }
button { border: 1px solid #cedeeb; border-radius: 8px; color: #143e49; background: #f3f7f8; font: inherit; font-size: .875rem; padding: 7px 12px; flex: none; }
button:focus-visible { outline: 2px solid #087f8c; outline-offset: 2px; }
button:disabled { opacity: .65; }
#more-files { margin-top: 12px; }
#report-status:not(:empty), #file-status:not(:empty) { padding: 6px 0; }
[hidden] { display: none !important; }
</style>
</head>
<body><main>
<header><h1>家长学情战报</h1><p id="report-meta">只读查看</p></header>
<p id="report-status" role="status">正在读取学情…</p>
<noscript><p>请启用 JavaScript 以查看学情战报。</p></noscript>
<div id="report-content" hidden>
  <section aria-labelledby="week-title"><h2 id="week-title">本周大白话提分战报</h2><p id="report-week"></p></section>
  <section aria-labelledby="lights-title"><h2 id="lights-title">各科四色灯盘</h2><ul id="report-lights"></ul><p id="empty-lights">当前暂无可查看的灯盘。</p></section>
  <section aria-labelledby="comments-title"><h2 id="comments-title">老师课后简评</h2><ul id="report-comments"></ul><p id="empty-comments">暂无课后简评。</p></section>
  <section aria-labelledby="files-title"><h2 id="files-title">档案柜讲义</h2><ul id="report-files"></ul>
    <p id="file-status" role="status"></p><button type="button" id="more-files" hidden>更多讲义</button>
  </section>
</div>
</main><script nonce="${nonce}">${clientScript}</script></body></html>`;
  return new Response(method === 'HEAD' ? null : page, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; " +
      "script-src 'nonce-" + nonce + "'; style-src 'nonce-" + nonce + "'",
    'X-Content-Type-Options': 'nosniff' } });
}
