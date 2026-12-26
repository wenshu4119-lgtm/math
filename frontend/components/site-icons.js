/*
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  'use strict';

  const paths = {
    "activity": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\" />",
    "archive": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /><path d=\"M10 12h4\" />",
    "arrow-down": "<path d=\"M12 5v14\" /><path d=\"m19 12-7 7-7-7\" />",
    "arrow-right": "<path d=\"M5 12h14\" /><path d=\"m12 5 7 7-7 7\" />",
    "book-open": "<path d=\"M12 5v16\" /><path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
    "calendar-check": "<path d=\"M8 2v3\" /><path d=\"M16 2v3\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /><path d=\"M3 9h18\" /><path d=\"m9 15 2 2 4-4\" />",
    "calendar-days": "<path d=\"M8 2v3\" /><path d=\"M16 2v3\" /><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /><path d=\"M3 9h18\" /><path d=\"M8 13h.01\" /><path d=\"M12 13h.01\" /><path d=\"M16 13h.01\" /><path d=\"M8 17h.01\" /><path d=\"M12 17h.01\" /><path d=\"M16 17h.01\" />",
    "camera": "<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /><circle cx=\"12\" cy=\"13\" r=\"3\" />",
    "check": "<path d=\"M20 6 9 17l-5-5\" />",
    "chart-column": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /><path d=\"M18 17V9\" /><path d=\"M13 17V5\" /><path d=\"M8 17v-3\" />",
    "chart-no-axes-column-increasing": "<path d=\"M5 21v-6\" /><path d=\"M12 21V9\" /><path d=\"M19 21V3\" />",
    "chevron-down": "<path d=\"m6 9 6 6 6-6\" />",
    "chevron-left": "<path d=\"m15 18-6-6 6-6\" />",
    "chevron-right": "<path d=\"m9 18 6-6-6-6\" />",
    "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"m16 9-5.5 5.5L8 12\" />",
    "circle-help": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5\" /><path d=\"M12 17h.01\" />",
    "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>",
    "clipboard-list": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /><path d=\"M12 11h4\" /><path d=\"M12 16h4\" /><path d=\"M8 11h.01\" /><path d=\"M8 16h.01\" />",
    "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />",
    "download": "<path d=\"M12 15V3\" /><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /><path d=\"m7 10 5 5 5-5\" />",
    "external-link": "<path d=\"M15 3h6v6\" /><path d=\"M10 14 21 3\" /><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" />",
    "file-down": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M12 18v-6\" /><path d=\"m9 15 3 3 3-3\" />",
    "file-pen-line": "<path d=\"M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z\" /><path d=\"M14.487 7.858A1 1 0 0 1 14 7V2\" /><path d=\"M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516\" /><path d=\"M8 18h1\" />",
    "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /><path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /><path d=\"M10 9H8\" /><path d=\"M16 13H8\" /><path d=\"M16 17H8\" />",
    "filter": "<path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\" />",
    "folder-open": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\" />",
    "git-branch": "<line x1=\"6\" x2=\"6\" y1=\"3\" y2=\"15\" /><circle cx=\"18\" cy=\"6\" r=\"3\" /><circle cx=\"6\" cy=\"18\" r=\"3\" /><path d=\"M18 9a9 9 0 0 1-9 9\" />",
    "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /><path d=\"M2 12h20\" />",
    "graduation-cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /><path d=\"M22 10v6\" /><path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />",
    "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />",
    "layout-dashboard": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />",
    "library-big": "<rect width=\"8\" height=\"18\" x=\"3\" y=\"3\" rx=\"1\" /><path d=\"M7 3v18\" /><path d=\"M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z\" />",
    "list-checks": "<path d=\"M13 5h8\" /><path d=\"M13 12h8\" /><path d=\"M13 19h8\" /><path d=\"m3 17 2 2 4-4\" /><path d=\"m3 7 2 2 4-4\" />",
    "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /><path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />",
    "lock-keyhole": "<circle cx=\"12\" cy=\"16\" r=\"1\" /><rect x=\"3\" y=\"10\" width=\"18\" height=\"12\" rx=\"2\" /><path d=\"M7 10V7a5 5 0 0 1 10 0v3\" />",
    "log-in": "<path d=\"m10 17 5-5-5-5\" /><path d=\"M15 12H3\" /><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\" />",
    "log-out": "<path d=\"m16 17 5-5-5-5\" /><path d=\"M21 12H9\" /><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />",
    "map-pin": "<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" /><circle cx=\"12\" cy=\"10\" r=\"3\" />",
    "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />",
    "phone": "<path d=\"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384\" />",
    "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />",
    "plus": "<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />",
    "printer": "<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" /><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" /><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" />",
    "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /><path d=\"M21 3v5h-5\" /><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /><path d=\"M8 16H3v5\" />",
    "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /><path d=\"M3 3v5h5\" />",
    "scan-line": "<path d=\"M3 7V5a2 2 0 0 1 2-2h2\" /><path d=\"M17 3h2a2 2 0 0 1 2 2v2\" /><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" /><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" /><path d=\"M7 12h10\" />",
    "search": "<path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" />",
    "send": "<path d=\"M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z\" /><path d=\"M20.7 3.3 9.34 14.66\" />",
    "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /><path d=\"m9 12 2 2 4-4\" />",
    "target": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><circle cx=\"12\" cy=\"12\" r=\"6\" /><circle cx=\"12\" cy=\"12\" r=\"2\" />",
    "ticket": "<path d=\"M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z\" /><path d=\"M13 5v2\" /><path d=\"M13 17v2\" /><path d=\"M13 11v2\" />",
    "trash-2": "<path d=\"M10 11v6\" /><path d=\"M14 11v6\" /><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /><path d=\"M3 6h18\" /><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />",
    "trophy": "<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\" /><path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\" /><path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\" /><path d=\"M4 22h16\" /><path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\" /><path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\" />",
    "user-round": "<circle cx=\"12\" cy=\"8\" r=\"5\" /><path d=\"M20 21a8 8 0 0 0-16 0\" />",
    "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><circle cx=\"9\" cy=\"7\" r=\"4\" />",
    "x": "<path d=\"M18 6 6 18\" /><path d=\"m6 6 12 12\" />",
    "zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\" />"
  };

  function icon(name, size = 24) {
    const path = Object.hasOwn(paths, name) && paths[name];
    if (!path) return '';
    const dimension = Number.isFinite(size) ? size : 24;
    return `<svg aria-hidden="true" focusable="false" class="site-icon" width="${dimension}" height="${dimension}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }

  window.MrxuIcons = Object.freeze({ icon });
})();

// Shared dialog primitive for pages using this UI bundle, including the standalone course.
(() => {
  'use strict';
  let openPrompt = false;

  function showStep({ title, detail, accept, cancel, destructive, final }) {
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return Promise.resolve(window.confirm(title + '\n' + detail));
    dialog.className = 'site-confirm';
    dialog.setAttribute('aria-labelledby', 'site-confirm-heading');
    dialog.setAttribute('aria-describedby', 'site-confirm-detail');
    dialog.innerHTML = '<h2 id="site-confirm-heading"></h2><p id="site-confirm-detail"></p>' +
      '<footer><button type="button" autofocus data-cancel></button><button type="button" data-accept></button></footer>';
    const stop = dialog.querySelector('[data-cancel]');
    const proceed = dialog.querySelector('[data-accept]');
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('p').textContent = detail;
    stop.textContent = cancel;
    proceed.textContent = accept;
    dialog.toggleAttribute('data-destructive', destructive);
    dialog.toggleAttribute('data-final', Boolean(final));
    return new Promise(resolve => {
      // The native close event runs in a later task. Complete this step before the next
      // keystroke so a quick Escape always reaches the active confirmation.
      let settled = false;
      function finish(approved) {
        if (settled) return;
        settled = true;
        if (dialog.open) dialog.close(approved ? 'approved' : '');
        dialog.remove();
        resolve(approved);
      }
      stop.onclick = () => finish(false);
      proceed.onclick = () => { if (!proceed.disabled) finish(true); };
      dialog.onclose = () => finish(false);
      const dismiss = event => {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      };
      dialog.oncancel = dismiss;
      dialog.onkeydown = event => { if (event.key === 'Escape') dismiss(event); };
      document.body.append(dialog);
      dialog.showModal();
      if (final) {
        // Double-clicking the first confirmation must not accept the second.
        proceed.disabled = true;
        setTimeout(() => { if (dialog.open) proceed.disabled = false; }, 400);
      }
    });
  }

  async function confirmAccount({name,identifier,detail,impact=[],accept,destructive},opener) {
    if (!destructive || openPrompt) return false;
    openPrompt=true;
    const dialog=document.createElement('dialog');
    dialog.className='site-confirm account-risk-dialog';
    dialog.setAttribute('aria-labelledby','account-risk-title');
    dialog.dataset.destructive='';
    dialog.innerHTML='<header><h2 id="account-risk-title">停用账号？</h2><strong></strong><code></code></header>'+
      '<p data-impact-text></p><details><summary></summary><ul></ul></details>'+
      '<section hidden><label>停用原因<select class="v2-select" required><option value="">请选择</option>'+
      '<option value="withdrawn">课程结束</option><option value="request">本人申请</option>'+
      '<option value="security">账号安全</option><option value="transfer">调岗或转班</option></select></label>'+
      '<label>输入姓名确认<input class="v2-input" autocomplete="off" required></label></section>'+
      '<footer><button type="button" data-cancel autofocus>取消</button><button type="button" data-accept>继续确认</button></footer>';
    const find=s=>dialog.querySelector(s);
    find('strong').textContent=name;
    find('code').textContent='编号 '+identifier;
    find('[data-impact-text]').textContent=detail;
    find('summary').textContent='受影响的课次（'+impact.length+'）';
    find('details').open=impact.length>0;
    for(const text of impact) {
      const li=document.createElement('li');li.textContent=text;find('ul').append(li);
    }
    const value=find('input'),reason=find('select'),proceed=find('[data-accept]');
    const ready=()=>value.value.trim()===name && !!name && reason.value;
    const check=()=>{proceed.disabled=!ready();};
    try {
      return await new Promise(resolve=>{
        find('[data-cancel]').onclick=()=>dialog.close();
        proceed.onclick=()=>{
          if (!dialog.hasAttribute('data-final')) {
            dialog.dataset.final='';
            find('h2').textContent='最终确认 · '+accept;
            find('section').hidden=false;
            proceed.textContent=accept;
            value.oninput=reason.onchange=check;
            check();reason.focus();
            return;
          }
          if (ready()) dialog.close('approved');
        };
        dialog.onclose=()=>{
          const decision=dialog.returnValue==='approved' && ready()?
            {confirmed:true,reason:reason.value,confirm_name:value.value.trim()}:false;
          dialog.remove();resolve(decision);
        };
        document.body.append(dialog);
        dialog.showModal();
      });
    } finally {
      openPrompt=false;
      if (opener?.isConnected) opener.focus({preventScroll:true});
    }
  }

  async function ask({ title, detail, accept = '确认', cancel = '取消', destructive = false, final = false }) {
    if (openPrompt) return false;
    openPrompt = true;
    const trigger = document.activeElement;
    try {
      if (destructive && !await showStep({ title, detail, accept: '继续确认', cancel, destructive })) return false;
      return await showStep({ title: destructive ? '最终确认 · ' + accept : title,
        detail, accept, cancel, destructive: destructive || final, final: destructive || final });
    } finally {
      openPrompt = false;
      // The native dialog already restores focus. Never steal it back from a new draft.
      if (trigger?.isConnected && (!document.activeElement || document.activeElement === document.body)) {
        trigger.focus({ preventScroll: true });
      }
    }
  }

  function revokeCode(label) {
    return ask({ title: '作废激活码？', detail: '激活码 ' + label + ' 将失效，之后无法再用它兑换权益。',
      accept: '作废激活码', destructive: true });
  }

  function replaceSchedule(owner, lessons, scope = 'total') {
    const pending = (lessons || []).filter(row => row.status !== 'done' && row.status !== 'cancelled' &&
      !row.completedAt && (scope === 'total' || !(row.subjectKey || row.subject) || (row.subjectKey || row.subject) === scope));
    if (!pending.length) return true;
    const examples = pending.slice(0, 3).map(row => [row.date || '待定', row.subjectLabel || row.subjectKey || row.subject,
      row.lessonNumber ? '第 ' + row.lessonNumber + ' 节' : row.lessonId].filter(Boolean).join(' ')).join('、');
    return ask({ title: '确认调整已保存的排课？', destructive: true, accept: '确认更新排课',
      detail: `${owner} 的 ${pending.length} 节待授课安排将重新计算（${examples}${pending.length > 3 ? '等' : ''}）。新计划未保留的课次将取消，关联任务会更新。已上课记录保留。` });
  }

  // Explicit resets also cover filters and unsaved demos. Each mounted control calls this once.
  const resetScopes = new Map([
    ['lights', ['重置灯盘筛选', '将恢复全部灯色并清除搜索词，不会更改考点灯色或学习进度。']],
    ['knowledge', ['清除知识库筛选', '将移除当前搜索词和教材范围，保留已学记录和个人笔记。']],
    ['example', ['重置学情演示', '将恢复示例题原来的红灯和示例得分，真实成绩不受影响。']],
    ['plan', ['清空演示规划', '将退出当前演示，清空这次模拟的学情与任务。保留当前学段，随后进入个人规划。']]
  ]);
  async function confirmReset(control, operation) {
    const reset = resetScopes.get(operation);
    if (!reset || !control?.isConnected || control.disabled) return false;
    const [accept, detail] = reset;
    const confirmed = await ask({ title: accept + '？', detail, accept, destructive: true });
    return confirmed && control.isConnected && !control.disabled;
  }
  window.MrxuDialogs = { ask, revokeCode, replaceSchedule, confirmReset, confirmAccount };
})();

// Shared compliance footer and structured reader dialog for student and parent views.
(() => {
  'use strict';

  const icon = (name, size = 16) => window.MrxuIcons?.icon?.(name, size) || '';

  const docs = Object.freeze({
    privacy: {
      key: 'privacy',
      label: '隐私处理',
      icon: 'shield-check',
      badge: '数据保护 · 最小必要原则',
      title: '隐私处理说明',
      subtitle: '最小必要收集、按角色隔离权限、绝不向无关第三方出售或泄露',
      html: `
        <h3>一、最小必要信息收集范围</h3>
        <p>为支持学习规划、错题本整理、批改记录及家校绑定功能，平台仅收集完成学习服务所需的最小必要信息：</p>
        <ul>
          <li><strong>基础建档与学习设置</strong>：学员昵称或代号、所在学段与年级、选科组合，用于匹配教材目录与考点规划。</li>
          <li><strong>学习过程与错题记录</strong>：四色消灯状态、背诵与训练作答记录、批改结果、错题订正及阶段测验成绩，用于生成每日任务与学情反馈。</li>
          <li><strong>家校绑定关系</strong>：六位家庭绑定码与家长绑定关系，仅用于将绑定家长关联至对应学员的学习报告。</li>
          <li><strong>拍照上传遮挡提示</strong>：上传试卷照片前，请务必物理遮挡姓名、考号与学校印记；平台绝不强制收集身份证号、家庭住址等无关敏感信息。</li>
        </ul>
        <h3>二、数据权限隔离与安全保障</h3>
        <ul>
          <li><strong>严格分角色隔离</strong>：学生作答数据、家庭绑定码、教师简评与学习报告均实行最小权限控制，仅对本人、授权教师及已绑定的家长账户可见。</li>
          <li><strong>只读链接脱敏保护</strong>：家长分享页在浏览器端自动隐藏地址栏凭证并限制引用来源，防止学习数据在转发链路中被无关方截获。</li>
          <li><strong>绝不出售或泄露</strong>：平台绝不向无关第三方出售、出租或非法提供任何学生与家长的个人学习数据。</li>
        </ul>
        <h3>三、查阅、更正与删除权</h3>
        <p>学生与家长可在工作台内查阅或更新个人学习档案；如需注销账号或清除相关学习记录，可联系教务支持 <code>18986280310</code> 协助处理。</p>
      `
    },
    terms: {
      key: 'terms',
      label: '用户协议',
      icon: 'file-text',
      badge: '服务规则 · 知识产权与权益边界',
      title: '用户使用协议',
      subtitle: '账号规范、自主闭卷规则、教研版权与服务边界',
      html: `
        <h3>一、账号注册与使用规范</h3>
        <ul>
          <li>注册及使用平台账号应遵循真实、合理原则，妥善保管登录密码与六位家庭绑定码，不得将账号转借或用于未经授权的批量抓取与接口探测。</li>
          <li>未成年学员应在监护人知情与同意下使用本平台，家长可通过绑定关系同步查看孩子学习进度。</li>
        </ul>
        <h3>二、自主学习与闭卷自测规则</h3>
        <ul>
          <li>平台围绕“先学知识卡与详解 → 独立闭卷检测 → 错题复盘消灯”组织学习流；闭卷自测阶段请由学生独立完成，以确保灯色评估真实有效。</li>
          <li>页面中的目标分测算、课时估算与提分参考基于阶段规律生成，仅供学习规划使用，各地招考政策与录取标准以官方教育考试院发布为准。</li>
        </ul>
        <h3>三、讲义与题库知识产权保护</h3>
        <ul>
          <li>平台展示的《考点过关手册》知识树、讲义、题库解析、过程图解及排版内容均受著作权与相关法律法规保护，仅限已授权学员本人及课堂教学使用。</li>
          <li>未经书面许可，禁止通过爬虫抓取、批量下载转卖或公开镜像分发平台题库与讲义资料。</li>
        </ul>
        <h3>四、体验与授权服务边界</h3>
        <p>平台面向访客提供基础目录浏览与限时体验入口；完整题解、云端文档归档、动态排期与面授伴学等权益按对应账号授权及有效期限开放。</p>
      `
    },
    credits: {
      key: 'credits',
      label: '公开致谢',
      icon: 'git-branch',
      badge: '开源致谢 · 技术生态',
      title: '公开致谢与开源参考',
      subtitle: '向开源项目 thewyj.uk 及其生态探索表达诚挚谢意',
      html: `
        <h3>一、向开源项目 thewyj.uk 致谢</h3>
        <p>本平台在轻量级边缘部署模式、无构建极简前端组织及部分学习工作流设计理念上，受开源项目 <strong><code>thewyj.uk</code></strong> 及其开源生态探索的启发，并在此基础上结合实际教学与备考场景独立演进开发。</p>
        <p>原项目 Aeris（仅设计参考） · Copyright (c) 2025–2026 WYJ0904 · 原作者有权授权的原创程序代码采用 AGPL-3.0-only。</p>
        <div class="site-legal-card-grid">
          <a class="site-legal-link-card" href="https://www.thewyj.uk" target="_blank" rel="noopener noreferrer">
            <span class="site-legal-link-card-icon" aria-hidden="true">${icon('globe', 18)}</span>
            <span class="site-legal-link-card-copy">
              <strong>原作者 WYJ0904 的项目主页</strong>
              <small>https://www.thewyj.uk</small>
            </span>
            <span class="site-legal-link-card-arrow" aria-hidden="true">${icon('external-link', 16)}</span>
          </a>
          <a class="site-legal-link-card" href="https://github.com/WYJ0904/thewyj.uk" target="_blank" rel="noopener noreferrer">
            <span class="site-legal-link-card-icon" aria-hidden="true">${icon('git-branch', 18)}</span>
            <span class="site-legal-link-card-copy">
              <strong>访问 thewyj.uk GitHub 仓库</strong>
              <small>WYJ0904/thewyj.uk</small>
            </span>
            <span class="site-legal-link-card-arrow" aria-hidden="true">${icon('external-link', 16)}</span>
          </a>
        </div>
        <h3>二、其他开源基础组件</h3>
        <ul>
          <li><strong>KaTeX</strong>（MIT License）：用于数学公式与符号的清晰排版渲染。</li>
          <li><strong>Chart.js</strong>（MIT License）：用于学情趋势与分数变化图表展示。</li>
          <li><strong>Lucide Icons</strong>（ISC License）：提供克制统一的线性界面图标。</li>
        </ul>
      `
    }
  });

  const order = ['privacy', 'terms', 'credits'];
  let activeDialog = null;

  function footerMarkup() {
    const items = order.map(key => {
      const doc = docs[key];
      return `<button type="button" class="site-legal-trigger" data-site-legal-doc="${key}" aria-haspopup="dialog">${icon(doc.icon, 15)}<span>${doc.label}</span></button>`;
    }).join('<span class="site-legal-sep" aria-hidden="true"></span>');
    return `<div class="site-legal-bar"><span class="site-legal-brand">考点消灯 · mrxu.uk</span><div class="site-legal-links" role="group" aria-label="隐私协议与公开致谢">${items}</div></div>`;
  }

  function hydrate(root = document) {
    const targets = root.matches?.('[data-site-legal-footer]') ? [root]
      : [...(root.querySelectorAll?.('[data-site-legal-footer]') || [])];
    for (const target of targets) {
      if (!target.firstElementChild) target.innerHTML = footerMarkup();
    }
  }

  function applyDoc(dialog, docKey) {
    const doc = Object.hasOwn(docs, docKey) ? docs[docKey] : docs.privacy;
    dialog.dataset.activeDoc = doc.key;
    dialog.querySelector('[data-site-legal-badge]').textContent = doc.badge;
    dialog.querySelector('[data-site-legal-title]').textContent = doc.title;
    dialog.querySelector('[data-site-legal-subtitle]').textContent = doc.subtitle;
    const body = dialog.querySelector('[data-site-legal-body]');
    body.setAttribute('aria-labelledby','site-doc-'+doc.key);
    body.innerHTML=doc.html;
    body.scrollTop = 0;
    for (const tab of dialog.querySelectorAll('[data-site-legal-tab]')) {
      const selected = tab.dataset.siteLegalTab === doc.key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  function close() {
    if (activeDialog?.open) activeDialog.close();
  }

  function open(docKey = 'privacy', opener = document.activeElement) {
    if (activeDialog?.open) {
      applyDoc(activeDialog, docKey);
      return activeDialog;
    }
    const dialog = document.createElement('dialog');
    dialog.className = 'site-legal-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'site-legal-dialog-title');
    dialog.innerHTML = `<div class="site-legal-dialog-shell">
      <header class="site-legal-dialog-head">
        <div>
          <span class="site-legal-badge" data-site-legal-badge></span>
          <h2 id="site-legal-dialog-title" data-site-legal-title></h2>
          <p class="site-legal-subtitle" data-site-legal-subtitle></p>
        </div>
        <button type="button" class="site-legal-close" data-site-legal-close aria-label="关闭弹窗">${icon('x', 18)}</button>
      </header>
      <div class="site-legal-dialog-tabs" role="tablist" aria-label="合规与致谢内容切换">
        ${order.map(key => `<button type="button" role="tab" class="site-legal-tab" id="site-doc-${key}" aria-controls="site-legal-content" data-site-legal-tab="${key}">${icon(docs[key].icon, 14)}<span>${docs[key].label}</span></button>`).join('')}
      </div>
      <div class="site-legal-dialog-body" data-site-legal-body id="site-legal-content" role="tabpanel" tabindex="0"></div>
    </div>`;
    applyDoc(dialog, docKey);
    dialog.addEventListener('keydown',event=>{
      const tab=event.target.closest('[data-site-legal-tab]');
      if(!tab||event.altKey||event.ctrlKey||event.metaKey||event.isComposing)return;
      const i=order.indexOf(tab.dataset.siteLegalTab);
      const last=order.length-1;
      const to={ArrowRight:(i+1)%order.length,ArrowDown:(i+1)%order.length,ArrowLeft:(i+last)%order.length,
        ArrowUp:(i+last)%order.length,Home:0,End:last}[event.key];
      if(!Number.isInteger(to))return;
      event.preventDefault();
      applyDoc(dialog,order[to]);
      dialog.querySelector('[aria-selected="true"]')?.focus();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        dialog.close();
        return;
      }
      if (event.target.closest('[data-site-legal-close]')) {
        dialog.close();
        return;
      }
      const tab = event.target.closest('[data-site-legal-tab]');
      if (tab) applyDoc(dialog, tab.dataset.siteLegalTab);
    });
    dialog.addEventListener('close', () => {
      if (activeDialog === dialog) activeDialog = null;
      dialog.remove();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }, { once: true });
    document.body.append(dialog);
    activeDialog = dialog;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
    return dialog;
  }

  document.addEventListener('keydown',event=>{
    const trigger=event.target?.closest?.('[data-site-legal-doc]');
    if(!trigger||event.altKey||event.ctrlKey||event.metaKey)return;
    const links=[...trigger.parentElement.querySelectorAll('[data-site-legal-doc]')];
    const i=links.indexOf(trigger);
    const to={ArrowRight:(i+1)%links.length,ArrowDown:(i+1)%links.length,ArrowLeft:(i+links.length-1)%links.length,
      ArrowUp:(i+links.length-1)%links.length,Home:0,End:links.length-1}[event.key];
    if(Number.isInteger(to)){event.preventDefault();links[to]?.focus();}
  });

  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-site-legal-doc]');
    if (!trigger) return;
    event.preventDefault();
    open(trigger.dataset.siteLegalDoc, trigger);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => hydrate(document));
  } else {
    hydrate(document);
  }

  window.MrxuLegal = Object.freeze({ docs, footerMarkup, hydrate, open, close });
})();
