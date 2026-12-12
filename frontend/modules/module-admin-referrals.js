(() => {
  'use strict';

  const endpoint = '/api/admin/referrals';
  const statuses = { pending: '待跟进', visited: '已到访', enrolled: '已报名' };
  const tones = { pending: 'gray', visited: 'yellow', enrolled: 'green' };
  const subjectLabels = { hist: '历史', phys: '物理', geo: '地理', politics: '政治', chem: '化学', bio: '生物' };
  const metrics = [
    ['visit', '访问'], ['diagnose', '完成测算'], ['trial_card', '试背卡片'], ['trial_question', '试做题目'],
    ['share_click', '点击分享'], ['secondary', '二次传播'], ['lead_submit', '提交线索'], ['enrolled', '已报名'],
    ['trial_3d_visit', '三天体验访问'], ['trial_3d_secondary', '体验二次转发'], ['trial_3d_register', '体验注册']
  ];
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value ?? '');
  const date = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23'
  });

  function formattedDate(value) {
    const input = String(value ?? '').replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)$/, '$1T$2Z');
    const time = Date.parse(input);
    return Number.isFinite(time) ? date.format(time) : '—';
  }

  function sessionOwner() {
    const session = api().getSessionAuth();
    return session?.role === 'admin' ? session.accountId || session.studentId : '';
  }

  const current = view => view.host.isConnected && view.owner === sessionOwner();
  const value = (stats, key) => Number(stats?.[key]) || 0;
  const channelName = channel => channel.teacherName || channel.orgName || channel.code;
  const direct = channel => channel.isDirect || channel.code === 'DIRECT';
  const publicUrl = code => new URL('/?ref=' + encodeURIComponent(code), 'https://art.mrxu.uk').href;
  const request = (path = endpoint, options) => api().requestJson(path, { ...options, upgradeOnLocked: false });

  function skeleton(label) {
    return window.MrxuStaffConsole?.skeleton(label) || `<p role="status">${label}</p>`;
  }

  function action(label, icon, attributes, compact = false) {
    return `<button type="button" class="v2-btn v2-btn-sm" data-staff-icon="${icon}"
      ${compact ? 'data-staff-tool' : ''} ${attributes}>${label}</button>`;
  }

  const channelActions = (channel, { details = true } = {}) => !details && direct(channel) ? '' : `<div class="staff-tools referral-actions"
      role="group" aria-label="${esc(channelName(channel))}渠道操作">
    ${details ? action('查看渠道详情', 'folder-open', `data-referral-open="${esc(channel.code)}"`, true) : ''}
    ${direct(channel) ? '' : action('复制专属链接', 'copy', `data-referral-copy="${esc(channel.code)}"`, details) +
      action('生成二维码海报', 'file-down', `data-referral-poster="${esc(channel.code)}"`, details)}</div>`;

  function channelTable(view) {
    return `<div class="workbench-table-wrap referral-table-wrap" role="region" tabindex="0" aria-label="渠道漏斗表" data-referral-focus>
      <table class="workbench-table referral-table"><caption class="referral-sr-only">渠道转化与二次传播</caption>
      <thead><tr><th scope="col">渠道</th>${metrics.map(([, label]) => `<th scope="col">${label}</th>`).join('')}
        <th scope="col">操作</th></tr></thead><tbody>
      ${view.channels.map(channel => `<tr>
        <th scope="row"><strong>${esc(channelName(channel))}</strong>
          ${channel.teacherName && channel.orgName ? `<span class="referral-secondary">${esc(channel.orgName)}</span>` : ''}
          ${direct(channel) ? '' : `<code>${esc(channel.code)}</code>`}
          ${channel.remark ? `<span class="referral-secondary">${esc(channel.remark)}</span>` : ''}</th>
        ${metrics.map(([key]) => `<td class="referral-count">${value(channel.stats, key)}</td>`).join('')}
        <td>${channelActions(channel)}</td>
      </tr>`).join('') || `<tr><td colspan="${metrics.length + 2}">暂无招生渠道。</td></tr>`}</tbody></table></div>`;
  }

  function referralChain(channel, lead) {
    const via = lead.chain?.length ? lead.chain : lead.viaVisitorId ? [{ name: lead.viaName }] : [];
    const chain = [direct(channel) ? '自然到访' : channelName(channel), ...via.map(hop => hop.name || '访客'),
      lead.studentName || '学员'];
    return `<ol class="referral-chain" aria-label="转介绍路径">${chain.map(name => `<li>${esc(name)}</li>`).join('')}</ol>
      ${lead.viaSequence ? `<span class="referral-secondary">第 ${Number(lead.viaSequence)} 层传播</span>` : ''}`;
  }

  function leadRow(channel, lead) {
    const selected = Object.hasOwn(statuses, lead.status) ? lead.status : 'pending';
    const phone = String(lead.parentPhone || '').trim();
    const call = /^(\+)?[0-9() -]{5,25}$/.test(phone) ? `<a href="tel:${esc(phone.replace(/[() -]/g, ''))}">${esc(phone)}</a>` : esc(phone);
    const subjects = Array.isArray(lead.subjects) ? lead.subjects.map(key => subjectLabels[key] || key).join('、') : '';
    return `<tr data-referral-lead="${esc(lead.id)}">
      <th scope="row"><strong>${esc(lead.studentName || '学员')}</strong><time class="referral-secondary">${formattedDate(lead.createdAt)}</time></th>
      <td>${esc(subjects || '—')}<span class="referral-secondary">${esc(lead.currentScore ?? '—')} → ${esc(lead.targetScore ?? '—')}</span></td>
      <td>${call || '—'}</td>
      <td>${referralChain(channel, lead)}</td>
      <td><div class="staff-tools referral-actions">
        <select class="v2-select" data-referral-status aria-label="${esc(lead.studentName || '学员')}的线索状态">
          ${Object.entries(statuses).map(([key, label]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
        ${action('带入建档','user-round','data-intake-source="art:'+esc(lead.id)+'"',true)}
        ${action('保存线索状态', 'check', 'data-referral-save data-staff-tone="success"', true)}
        <span class="v2-badge ${tones[selected]}" data-referral-status-badge>${statuses[selected]}</span>
      </div></td>
    </tr>`;
  }

  function metricMarkup(channel) {
    return metrics.map(([key, label]) => `<div><dt>${label}</dt><dd>${value(channel.stats, key)}</dd></div>`).join('');
  }

  function channelDetail(view) {
    const channel = view.channel;
    return `<div class="staff-section-head referral-detail-head">
      <div><h3 data-referral-focus tabindex="-1">${esc(channelName(channel))}</h3>
        ${direct(channel) ? '' : `<code>${esc(channel.code)}</code>`}
        ${channel.teacherName && channel.orgName ? `<span>${esc(channel.orgName)}</span>` : ''}</div>
      <div class="staff-tools">${channelActions(channel, { details: false })}
        ${action('返回全部渠道', 'layout-dashboard', 'data-referral-back')}</div>
    </div>
    <dl class="referral-metrics" aria-label="渠道转化" data-referral-metrics>${metricMarkup(channel)}</dl>
    <h3>转介绍线索</h3>
    <div class="workbench-table-wrap referral-table-wrap" role="region" tabindex="0" aria-label="线索列表">
      <table class="workbench-table referral-table" data-referral-leads>
        <thead><tr><th scope="col">学员</th><th scope="col">选科与分数</th><th scope="col">家长电话</th>
          <th scope="col">转介绍路径</th><th scope="col">跟进状态</th></tr></thead>
        <tbody>${view.leads.map(lead => leadRow(channel, lead)).join('') || '<tr><td colspan="5">该渠道暂无线索。</td></tr>'}</tbody>
      </table>
    </div>
    ${view.hasMore ? action('加载更多线索', 'plus', 'data-referral-more') : ''}`;
  }

  async function load(view, code, { append = false, focus = false } = {}) {
    if (append && (!view.hasMore || view.loading)) return;
    const sequence = ++view.sequence;
    view.loading = true;
    view.status.textContent = '';
    const area = view.content;
    const opening = !view.loaded || (code || '') !== (view.channel?.code || '');
    if (opening) area.innerHTML = skeleton('正在读取招生渠道');
    area.setAttribute('aria-busy', 'true');
    const more = area.querySelector('[data-referral-more]');
    if (more) more.disabled = true;
    try {
      const query = code ? '?' + new URLSearchParams({ channel: code, offset: append ? view.leads.length : 0 }) : '';
      const data = await request(endpoint + query);
      if (!current(view) || sequence !== view.sequence) return;
      if (code && !data.channel) throw new Error('没有找到此渠道。');
      view.channels = data.channels || [];
      view.channel = data.channel || null;
      const firstNewRow = view.leads.length + 1;
      const newLeads = data.leads || [];
      view.leads = append ? view.leads.concat(newLeads) : newLeads;
      view.hasMore = Boolean(data.hasMore);
      view.loaded = true;
      area.innerHTML = view.channel ? channelDetail(view) : channelTable(view);
      if (append) view.status.textContent = `当前显示 ${view.leads.length} 条线索。`;
      if (focus) area.querySelector('[data-referral-focus]')?.focus();
      else if (append) area.querySelector(`[data-referral-leads] tbody tr:nth-child(${firstNewRow}) select`)?.focus();
    } catch (error) {
      if (current(view) && sequence === view.sequence) {
        if (opening) {
          area.replaceChildren();
          if (code) area.innerHTML = action('返回全部渠道', 'layout-dashboard', 'data-referral-back');
        }
        view.status.textContent = error.message || '暂时无法读取招生渠道。';
      }
    } finally {
      if (current(view) && sequence === view.sequence) {
        view.loading = false;
        area.removeAttribute('aria-busy');
        if (more?.isConnected) more.disabled = false;
      }
    }
  }

  function drawPoster(canvas, channel, qr) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('二维码海报暂时无法生成。');
    const family = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, 900, 1200);
    ctx.strokeStyle = '#DFDBD2';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 832, 1132);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1D1D1F';
    ctx.font = '700 62px ' + family;
    ctx.fillText('艺考 180 天消灯体验', 450, 222, 765);
    ctx.fillStyle = '#575650';
    ctx.font = '500 36px ' + family;
    ctx.fillText('扫码测算 · 试做 3 道题', 450, 299, 755);

    const modules = qr.getModuleCount();
    const unit = Math.floor(474 / (modules + 8));
    const span = unit * (modules + 8);
    const x = Math.floor((900 - span) / 2);
    const y = 410;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, span, span);
    ctx.strokeStyle = '#DFDBD2';
    ctx.strokeRect(x - 1, y - 1, span + 2, span + 2);
    ctx.fillStyle = '#1D1D1F';
    for (let row = 0; row < modules; row += 1) {
      for (let column = 0; column < modules; column += 1) {
        if (qr.isDark(row, column)) ctx.fillRect(x + (column + 4) * unit, y + (row + 4) * unit, unit, unit);
      }
    }

    ctx.fillStyle = '#575650';
    ctx.font = '500 34px ' + family;
    ctx.fillText('渠道码 ' + channel.code, 450, 989, 710);
    ctx.font = '500 28px ' + family;
    ctx.fillText('art.mrxu.uk', 450, 1064);
  }

  async function poster(view, channel, opener) {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog referral-poster';
    dialog.setAttribute('aria-label', '渠道二维码海报');
    dialog.innerHTML = `<header class="staff-section-head"><h3>渠道二维码海报</h3>
        ${action('关闭', 'x', 'data-referral-close autofocus', true)}</header>
      <canvas width="900" height="1200" hidden role="img" aria-label="艺考 180 天消灯体验，渠道码 ${esc(channel.code)}"></canvas>
      <p role="status" data-poster-status>正在生成海报…</p>
      <div class="staff-tools">${action('下载 PNG 海报', 'download', 'data-referral-download disabled')}
        ${action('复制专属链接', 'copy', 'data-poster-copy')}</div>`;
    view.host.append(dialog);
    const close = dialog.querySelector('[data-referral-close]');
    const download = dialog.querySelector('[data-referral-download]');
    const posterStatus = dialog.querySelector('[data-poster-status]');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener.isConnected) opener.focus();
    }, { once: true });
    dialog.querySelector('[data-poster-copy]').addEventListener('click', () => void copy(channel.code, posterStatus));
    dialog.showModal();

    try {
      const { qrcode } = await import('/public/membership/qrcode.js');
      if (!current(view) || !dialog.open) return;
      const qr = qrcode(0, 'M');
      qr.addData(publicUrl(channel.code), 'Byte');
      qr.make();
      const canvas = dialog.querySelector('canvas');
      drawPoster(canvas, channel, qr);
      canvas.hidden = false;
      posterStatus.textContent = '';
      download.disabled = false;
      download.addEventListener('click', () => canvas.toBlob(blob => {
        if (!blob) {
          posterStatus.textContent = '海报文件未能生成，请重试。';
          return;
        }
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = '艺考消灯体验-' + channel.code + '.png';
        view.host.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 3000);
      }, 'image/png'));
    } catch {
      if (dialog.open) posterStatus.textContent = '暂时无法生成二维码，可复制专属链接。';
    }
  }

  async function copy(code, status) {
    try {
      await navigator.clipboard.writeText(publicUrl(code));
      status.textContent = '专属链接已复制。';
    } catch {
      status.textContent = '请复制链接：' + publicUrl(code);
    }
  }

  async function refreshMetrics(view, code) {
    const requestNumber = ++view.metricSequence;
    const sequence = view.sequence;
    try {
      const data = await request(endpoint + '?' + new URLSearchParams({ channel: code, offset: 0 }));
      if (!current(view) || sequence !== view.sequence || requestNumber !== view.metricSequence || view.channel?.code !== code || !data.channel) return;
      view.channel = data.channel;
      const target = view.content.querySelector('[data-referral-metrics]');
      if (target) target.innerHTML = metricMarkup(view.channel);
    } catch {
      // The saved lead status remains visible if refreshed totals are temporarily unavailable.
    }
  }

  async function saveStatus(view, button) {
    const row = button.closest('[data-referral-lead]');
    const select = row.querySelector('[data-referral-status]');
    const lead = view.leads.find(item => String(item.id) === row.dataset.referralLead);
    const code = view.channel?.code;
    const status = select.value;
    if (!lead || status === lead.status || !Object.hasOwn(statuses, status) || button.disabled) return;
    select.disabled = button.disabled = true;
    view.status.textContent = '';
    try {
      const saved = await request(endpoint + '/leads/' + encodeURIComponent(lead.id), { method: 'PATCH', body: { status } });
      if (!current(view) || view.channel?.code !== code) return;
      const next = Object.hasOwn(statuses, saved.status) ? saved.status : status;
      lead.status = next;
      const record = [...view.content.querySelectorAll('[data-referral-lead]')].find(item => item.dataset.referralLead === row.dataset.referralLead);
      const badge = record?.querySelector('[data-referral-status-badge]');
      if (badge) {
        record.querySelector('[data-referral-status]').value = next;
        badge.className = 'v2-badge ' + tones[next];
        badge.textContent = statuses[next];
      }
      view.status.textContent = '线索状态已保存。';
      void refreshMetrics(view, code);
    } catch (error) {
      if (current(view)) view.status.textContent = error.message || '状态保存失败，请重试。';
    } finally {
      select.disabled = button.disabled = false;
    }
  }

  function render(host) {
    const owner = sessionOwner();
    if (!host || !owner) return;
    host.innerHTML = `<section class="workbench-card staff-referrals" aria-labelledby="adminReferralsTitle">
      <div class="staff-section-head"><h2 id="adminReferralsTitle">招生渠道与裂变追踪</h2>
        ${action('刷新渠道', 'refresh-cw', 'data-referral-refresh', true)}</div>
      <form class="referral-create" aria-label="新建招生渠道">
        <label>老师姓名<input class="v2-input" name="teacherName" maxlength="32" autocomplete="off" required></label>
        <label>学校或画室名<input class="v2-input" name="orgName" maxlength="64" autocomplete="off" required></label>
        <label>备注<input class="v2-input" name="remark" maxlength="180" autocomplete="off"></label>
        <button class="v2-btn v2-btn-primary" type="submit" data-staff-icon="plus">生成渠道码</button>
      </form>
      <p class="referral-status" role="status" aria-live="polite" data-referral-message></p>
      <div data-referral-content></div>
    </section>`;
    const view = { host, owner, sequence: 0, metricSequence: 0, channels: [], leads: [],
      content: host.querySelector('[data-referral-content]'), status: host.querySelector('[data-referral-message]') };
    const form = host.querySelector('form');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      if (submit.disabled) return;
      const payload = Object.fromEntries(Array.from(new FormData(form), ([key, text]) => [key, text.trim()]));
      if (!payload.teacherName || !payload.orgName) {
        view.status.textContent = '请填写老师姓名和学校或画室名。';
        form.elements[payload.teacherName ? 'orgName' : 'teacherName'].focus();
        return;
      }
      submit.disabled = true;
      view.status.textContent = '';
      try {
        const result = await request(endpoint, { method: 'POST', body: payload });
        if (!current(view)) return;
        if (!result.channel?.code) throw new Error('没有取得渠道码，请刷新渠道列表。');
        form.reset();
        await load(view, result.channel.code, { focus: true });
      } catch (error) {
        if (current(view)) view.status.textContent = error.message || '渠道生成失败，请重试。';
      } finally {
        submit.disabled = false;
      }
    });
    host.onclick = event => {
      const button = event.target.closest('button');
      if (!button || !current(view)) return;
      const { referralOpen, referralCopy, referralPoster } = button.dataset;
      const channel = view.channels.find(item => item.code === referralPoster) || view.channel;
      if (referralOpen) void load(view, referralOpen, { focus: true });
      else if (referralCopy) void copy(referralCopy, view.status);
      else if (referralPoster && channel && !direct(channel)) void poster(view, channel, button);
      else if (button.hasAttribute('data-referral-back')) void load(view, '', { focus: true });
      else if (button.hasAttribute('data-referral-refresh')) void load(view, view.channel?.code);
      else if (button.hasAttribute('data-referral-more')) void load(view, view.channel?.code, { append: true });
      else if (button.hasAttribute('data-referral-save')) void saveStatus(view, button);
    };
    void load(view);
  }

  window.MingshiV2Modules ||= {};
  window.MingshiV2Modules.ModuleAdminReferrals = { render };
})();
