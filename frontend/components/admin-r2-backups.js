export function createR2BackupCard() {
  const card = document.createElement('section');
  card.className = 'workbench-card';
  card.innerHTML = `
    <div class="staff-section-head"><h3>业务数据备份</h3>
    <button type="button" class="v2-btn" data-r2-backups-load data-staff-icon="archive">查看备份</button></div>
    <details class="staff-definitions"><summary>备份时间</summary><p>每周一 03:00（北京时间）</p></details>
    <p role="status" data-r2-backups-status hidden></p>
    <ul data-r2-backups-list hidden></ul>`;
  const load = card.querySelector('[data-r2-backups-load]');
  const status = card.querySelector('[data-r2-backups-status]');
  const list = card.querySelector('[data-r2-backups-list]');
  let nextCursor;

  load.addEventListener('click', async () => {
    load.disabled = true;
    status.hidden = false;
    status.textContent = '正在读取备份…';
    if (!nextCursor) list.replaceChildren();
    try {
      const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : '';
      const response = await fetch(`/api/admin/backups${query}`, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error('Backup list is unavailable.');
      const result = await response.json();
      nextCursor = result.nextCursor;
      for (const backup of result.backups) {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = backup.downloadUrl;
        link.download = backup.fileName;
        link.textContent = new Date(backup.uploadedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) + ' 下载 JSON';
        row.append(link);
        list.append(row);
      }
      list.hidden = !list.childElementCount;
      status.textContent = list.hidden ? '暂无已生成的备份。' : `已显示 ${list.childElementCount} 份备份。`;
      load.textContent = nextCursor ? '加载更多' : '刷新列表';
    } catch (_) {
      status.textContent = '备份暂时无法读取，请稍后重试。';
    } finally {
      load.disabled = false;
    }
  });

  return card;
}
