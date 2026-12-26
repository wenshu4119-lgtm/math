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
      const failure = new Error(data.message || '暂时无法读取，请稍后重试。');
      failure.temporary = response.status >= 500 || response.status === 429;
      throw failure;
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
    $('print-report').hidden = false;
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
  $('print-report').addEventListener('click', () => window.print());
  const retry = $('retry-report');
  retry.addEventListener('click', () => void start());

  const legalDocs = {
    privacy: {
      badge: '数据保护 · 最小必要原则',
      title: '隐私处理说明',
      subtitle: '最小必要收集、按角色隔离权限、绝不向无关第三方出售或泄露',
      sections: [
        {
          heading: '一、最小必要信息收集范围',
          paragraphs: ['为支持学习规划、错题本整理、批改记录及家校绑定功能，平台仅收集完成学习服务所需的最小必要信息：'],
          items: [
            '基础建档与学习设置：学员昵称或代号、所在学段与年级、选科组合，用于匹配教材目录与考点规划。',
            '学习过程与错题记录：四色消灯状态、背诵与训练作答记录、批改结果、错题订正及阶段测验成绩。',
            '家校绑定关系：六位家庭绑定码与家长绑定关系，仅用于将绑定家长关联至对应学员的学习报告。',
            '拍照上传遮挡提示：上传试卷照片前请物理遮挡姓名、考号与学校印记；平台不收集身份证号、家庭住址等无关敏感信息。'
          ]
        },
        {
          heading: '二、数据权限隔离与安全保障',
          items: [
            '严格分角色隔离：学生作答数据、家庭绑定码、教师简评与学习报告仅对本人、授权教师及绑定家长可见。',
            '只读链接脱敏保护：家长分享页自动隐藏地址栏凭证并限制引用来源，防止学习数据在转发链路中被无关方截获。',
            '绝不出售或泄露：平台绝不向无关第三方出售、出租或非法提供任何学生与家长的个人学习数据。'
          ]
        }
      ]
    },
    terms: {
      badge: '服务规则 · 知识产权与权益边界',
      title: '用户使用协议',
      subtitle: '账号规范、自主闭卷规则、教研版权与服务边界',
      sections: [
        {
          heading: '一、账号注册与使用规范',
          items: [
            '注册及使用平台账号应遵循真实、合理原则，妥善保管登录密码与六位家庭绑定码，不得将账号转借或用于批量抓取与接口探测。',
            '未成年学员应在监护人知情与同意下使用本平台。'
          ]
        },
        {
          heading: '二、自主学习与闭卷自测规则',
          items: [
            '平台围绕“先学知识卡与详解 → 独立闭卷检测 → 错题复盘消灯”组织学习流；闭卷自测阶段请独立完成。',
            '目标分测算与课时估算仅供学习规划参考，各地招考政策以官方教育考试院发布为准。'
          ]
        },
        {
          heading: '三、讲义与题库知识产权保护',
          items: [
            '平台展示的《考点过关手册》知识树、讲义、题库解析与过程图解仅限已授权学员本人及课堂教学使用，禁止未经许可抓取或传播。',
            '体验与授权边界：公开体验页开放基础目录与限时体验，完整题解、云端归档与动态排期按对应账号授权及有效期限开放。'
          ]
        }
      ]
    },
    credits: {
      badge: '开源致谢 · 技术生态',
      title: '公开致谢与开源参考',
      subtitle: '向开源项目 thewyj.uk 及其生态探索表达诚挚谢意',
      sections: [
        {
          heading: '一、向开源项目 thewyj.uk 致谢',
          paragraphs: [
            '本平台在轻量级边缘部署模式、无构建极简前端组织及部分学习工作流设计理念上，受开源项目 thewyj.uk 及其开源生态探索的启发，并在此基础上独立演进开发。',
            '原项目 Aeris（仅设计参考） · Copyright (c) 2025–2026 WYJ0904 · 原作者有权授权的原创程序代码采用 AGPL-3.0-only。'
          ]
        }
      ],
      links: [
        { title: '原作者 WYJ0904 的项目主页', url: 'https://www.thewyj.uk', desc: 'https://www.thewyj.uk' },
        { title: '访问 thewyj.uk GitHub 仓库', url: 'https://github.com/WYJ0904/thewyj.uk', desc: 'WYJ0904/thewyj.uk' }
      ]
    }
  };

  function renderLegalModal(docKey) {
    const dialog = $('share-legal-dialog');
    if (!dialog) return;
    const key = Object.hasOwn(legalDocs, docKey) ? docKey : 'privacy';
    const doc = legalDocs[key];
    $('share-legal-badge').textContent = doc.badge;
    $('share-legal-title').textContent = doc.title;
    $('share-legal-subtitle').textContent = doc.subtitle;
    for (const tab of dialog.querySelectorAll('[data-legal-tab]')) {
      const selected = tab.dataset.legalTab === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    const body = $('share-legal-body');
    body.replaceChildren();
    for (const sec of doc.sections) {
      body.append(element('h3', sec.heading));
      for (const p of sec.paragraphs || []) body.append(element('p', p));
      if (sec.items?.length) {
        const ul = element('ul');
        for (const text of sec.items) ul.append(element('li', text));
        body.append(ul);
      }
    }
    if (doc.links?.length) {
      const grid = element('div', undefined, 'share-legal-card-grid');
      for (const item of doc.links) {
        const anchor = element('a', undefined, 'share-legal-link-card');
        anchor.href = item.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        const copy = element('span', undefined, 'share-legal-link-copy');
        copy.append(element('strong', item.title), element('small', item.desc));
        anchor.append(copy, element('span', '↗', 'share-legal-link-arrow'));
        grid.append(anchor);
      }
      body.append(grid);
    }
    body.scrollTop = 0;
  }

  let legalOpener = null;
  function openLegalModal(docKey, opener) {
    const dialog = $('share-legal-dialog');
    if (!dialog) return;
    legalOpener = opener || document.activeElement;
    renderLegalModal(docKey);
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    $('share-legal-close')?.focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-legal-doc]');
    if (!trigger) return;
    event.preventDefault();
    openLegalModal(trigger.dataset.legalDoc, trigger);
  });

  const shareLegalDialog = $('share-legal-dialog');
  if (shareLegalDialog) {
    shareLegalDialog.addEventListener('click', event => {
      if (event.target === shareLegalDialog || event.target.closest('#share-legal-close')) {
        shareLegalDialog.close();
        return;
      }
      const tab = event.target.closest('[data-legal-tab]');
      if (tab) renderLegalModal(tab.dataset.legalTab);
    });
    shareLegalDialog.addEventListener('close', () => {
      if (legalOpener?.isConnected) legalOpener.focus({ preventScroll: true });
      legalOpener = null;
    });
  }
  async function start() {
    if (retry.disabled) return;
    if (!token) {
      $('report-status').textContent = '这个地址不含查看凭证。请在当前浏览器打开教务发来的原始链接，或联系教务重新获取。';
      return;
    }
    retry.disabled = true;
    retry.hidden = true;
    $('report-status').textContent = '正在读取学情…';
    $('report-status').setAttribute('aria-busy', 'true');
    try {
      const payload = await (await read('')).json();
      $('report-lights').replaceChildren();
      $('report-comments').replaceChildren();
      showReport(payload.report);
      await loadFiles();
    } catch (error) {
      const temporary = error.temporary || error instanceof TypeError;
      $('report-status').textContent = temporary ? '暂时无法读取家长战报，请检查网络后重试。' : error.message || expired;
      retry.hidden = !temporary;
    } finally {
      retry.disabled = false;
      $('report-status').removeAttribute('aria-busy');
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
#sharing-help { color: #49616b; font-size: .9rem; margin: 0 0 12px; }
#sharing-help a { color: #155d83; display: inline-block; padding: 8px 0; }
#sharing-help a + a { margin-left: 20px; }
#report-status:not(:empty), #file-status:not(:empty) { padding: 6px 0; }
[hidden] { display: none !important; }

header { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items: center; padding-block: 10px 18px; }
header div, .handout > div { min-width: 0; overflow-wrap: anywhere; }
button { font-variant-numeric: tabular-nums; cursor: pointer; min-height: 44px; background: white; color: #193556; border-color: #bfc7cf; border-radius: 6px; transition: background-color 140ms; }
button:hover { background: #edf2f7; }
button:active { background: #dce5ee; }
button:disabled { cursor: wait; }
#report-week, .comment p { line-height: 1.85; text-wrap: pretty; overflow-wrap: anywhere; }
#report-status[aria-busy]::after { content: ""; display: block; background: #e8ebee; margin: 18px 0; width: 82%; height: 12px; }
#report-status:not(:empty) { color: #46546a; }
.light-counts { display: grid; grid-template-columns: repeat(5, minmax(0,1fr)); gap: 6px; margin-top: 8px; }
.light-counts span { border-radius: 3px; padding: 6px 4px; text-align: center; font-variant-numeric: tabular-nums; }
#report-lights li + li { margin-top: 4px; }
.handout > div { flex: 1 1 16rem; }
.comment p { margin-top: 8px; }
@media (max-width: 500px) {
  main { margin-top: 12px; }
  header { align-items: start; gap: 7px; }
  header div { display: contents; }
  header p { order: 2; width: 100%; font-size: .875rem; }
  h1 { align-self: center; font-size: 1.45rem; }
  h2 { font-size: 1.1rem; }
  section { padding: 16px 13px; }
  .light-counts { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .light-counts span { font-size: .8125rem; }
  .handout button { width: 100%; }
}
@media (prefers-reduced-motion: reduce) { button { transition: none; } }
@page { size: A4; margin: 14mm; }
@media print {
  :root { background: white; color: black; font-size: 11pt; }
  main { margin: 0; width: 100%; }
  button, #file-status, #report-status:empty, #sharing-help, .share-legal-footer, #share-legal-dialog { display: none !important; }
  h1 { font-size: 20pt; }
  h2 { font-size: 14pt; break-after: avoid; }
  section { padding: 12pt 0; margin: 0; border: none; border-radius: 0; border-bottom: 1px solid #999; }
  li, header { break-inside: avoid; }
  .light-counts span { color: black !important; border: 1px solid #aaa; }
}
.share-legal-footer {
  margin-top: 24px;
  padding: 12px 0 6px;
  border-top: 1px solid #dce0e4;
  color: #566174;
  font-size: .8125rem;
}
.share-legal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 14px;
}
.share-legal-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px 4px;
}
.share-legal-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 44px;
  padding: 6px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #303b4c;
  font-size: .875rem;
  font-weight: 550;
}
.share-legal-trigger:hover { background: #edf2f7; color: #193556; }
.share-legal-sep { color: #bfc7cf; user-select: none; }
.share-legal-dialog[open] {
  display: flex;
  flex-direction: column;
  width: min(620px, calc(100vw - 24px));
  max-height: min(84dvh, 680px);
  padding: 0;
  margin: auto;
  overflow: hidden;
  border: 1px solid #dce0e4;
  border-radius: 8px;
  background: #fff;
  color: #0f172a;
}
.share-legal-dialog::backdrop { background: rgb(15 23 42 / 38%); }
.share-legal-shell { display: flex; flex-direction: column; width: 100%; min-height: 0; max-height: inherit; }
.share-legal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px 14px;
  background: #faf9f6;
  border-bottom: 1px solid #dce0e4;
}
.share-legal-badge {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #dce0e4;
  border-radius: 6px;
  background: #fff;
  color: #193556;
  font-size: .8125rem;
  font-weight: 600;
}
.share-legal-head h2 { margin: 8px 0 3px; font-size: 1.125rem; }
.share-legal-subtitle { color: #566174; font-size: .8125rem; }
.share-legal-close {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid #dce0e4;
  border-radius: 6px;
  background: #fff;
  color: #303b4c;
}
.share-legal-tabs {
  display: flex;
  gap: 6px;
  padding: 10px 20px;
  background: #faf9f6;
  border-bottom: 1px solid #dce0e4;
  overflow-x: auto;
}
.share-legal-tab {
  min-height: 36px;
  padding: 5px 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #566174;
  font-size: .875rem;
  font-weight: 600;
}
.share-legal-tab[aria-selected="true"] { background: #fff; border-color: #bfc7cf; color: #193556; }
.share-legal-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
  color: #303b4c;
  font-size: .9375rem;
  line-height: 1.7;
}
.share-legal-body h3 { margin: 16px 0 8px; color: #0f172a; font-size: 1rem; }
.share-legal-body h3:first-child { margin-top: 0; }
.share-legal-body p { margin: 0 0 10px; }
.share-legal-body ul { list-style: disc; margin: 0 0 12px; padding-left: 1.25rem; }
.share-legal-body li { padding: 3px 0; border-top: 0; }
.share-legal-card-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
.share-legal-link-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #dce0e4;
  border-radius: 8px;
  background: #faf9f6;
  color: #0f172a;
  text-decoration: none;
}
.share-legal-link-card:hover { background: #edf2f7; border-color: #193556; }
.share-legal-link-copy { min-width: 0; }
.share-legal-link-copy strong { display: block; font-size: .875rem; }
.share-legal-link-copy small { color: #566174; font-size: .8125rem; overflow-wrap: anywhere; }
.share-legal-link-arrow { flex: none; color: #566174; }
@media (max-width: 500px) {
  .share-legal-bar { justify-content: center; text-align: center; }
  .share-legal-brand { width: 100%; }
  .share-legal-links { width: 100%; justify-content: center; }
  .share-legal-card-grid { grid-template-columns: 1fr; }
}
</style>
</head>
<body><main>
<header><div><h1>家长学情战报</h1><p id="report-meta">只读查看</p></div>
  <button id="print-report" type="button" hidden>打印报告</button></header>
<p id="report-status" role="status">正在读取学情…</p>
<aside id="sharing-help" aria-label="家长链接使用说明">
  <p>这是只读战报。为保护孩子的隐私，地址栏已隐藏查看凭证。换设备时请使用教务发来的原始链接，请勿转发给他人。</p>
  <a href="/parent">返回家长入口</a><a href="tel:18986280310">联系教务</a>
</aside>
<button id="retry-report" type="button" hidden>重新读取</button>
<noscript><p>请启用 JavaScript 以查看学情战报。</p></noscript>
<div id="report-content" hidden>
  <section aria-labelledby="week-title"><h2 id="week-title">本周大白话提分战报</h2><p id="report-week"></p></section>
  <section aria-labelledby="lights-title"><h2 id="lights-title">各科四色灯盘</h2><ul id="report-lights"></ul><p id="empty-lights">当前暂无可查看的灯盘。</p></section>
  <section aria-labelledby="comments-title"><h2 id="comments-title">老师课后简评</h2><ul id="report-comments"></ul><p id="empty-comments">暂无课后简评。</p></section>
  <section aria-labelledby="files-title"><h2 id="files-title">档案柜讲义</h2><ul id="report-files"></ul>
    <p id="file-status" role="status"></p><button type="button" id="more-files" hidden>更多讲义</button>
  </section>
</div>
<footer class="share-legal-footer" aria-label="合规与公开致谢">
  <div class="share-legal-bar">
    <span class="share-legal-brand">考点消灯 · mrxu.uk</span>
    <nav class="share-legal-links" aria-label="隐私协议与公开致谢">
      <button type="button" class="share-legal-trigger" data-legal-doc="privacy" aria-haspopup="dialog"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg><span>隐私处理</span></button>
      <span class="share-legal-sep" aria-hidden="true">·</span>
      <button type="button" class="share-legal-trigger" data-legal-doc="terms" aria-haspopup="dialog"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg><span>用户协议</span></button>
      <span class="share-legal-sep" aria-hidden="true">·</span>
      <button type="button" class="share-legal-trigger" data-legal-doc="credits" aria-haspopup="dialog"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg><span>公开致谢</span></button>
    </nav>
  </div>
</footer>
<dialog id="share-legal-dialog" class="share-legal-dialog" aria-labelledby="share-legal-title">
  <div class="share-legal-shell">
    <header class="share-legal-head">
      <div>
        <span class="share-legal-badge" id="share-legal-badge"></span>
        <h2 id="share-legal-title"></h2>
        <p class="share-legal-subtitle" id="share-legal-subtitle"></p>
      </div>
      <button type="button" class="share-legal-close" id="share-legal-close" aria-label="关闭弹窗"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
    </header>
    <div class="share-legal-tabs" role="tablist" aria-label="合规与致谢内容切换">
      <button type="button" role="tab" class="share-legal-tab" data-legal-tab="privacy">隐私处理</button>
      <button type="button" role="tab" class="share-legal-tab" data-legal-tab="terms">用户协议</button>
      <button type="button" role="tab" class="share-legal-tab" data-legal-tab="credits">公开致谢</button>
    </div>
    <div class="share-legal-body" id="share-legal-body" tabindex="0"></div>
  </div>
</dialog>
</main><script nonce="${nonce}">${clientScript}</script></body></html>`;
  return new Response(method === 'HEAD' ? null : page, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; " +
      "script-src 'nonce-" + nonce + "'; style-src 'nonce-" + nonce + "'",
    'X-Content-Type-Options': 'nosniff' } });
}
