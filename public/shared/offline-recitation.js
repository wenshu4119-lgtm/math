(() => {
  'use strict';

  const base = '/api/v1/art-sprint/recitation/offline/';
  const grading = () => import('/public/shared/grade-answer-smart.mjs');
  const accountKey = 'mxu_session_account';
  const tokenKey = 'mxu_session_access_code';
  const saltKey = 'mrxu-offline-recitation-salt';
  const cookieProfileKey = 'mrxu-offline-cookie-profile';
  const cookieEpochKey = 'mrxu-offline-cookie-epoch';
  const installedGrantKey = 'mrxu-offline-installed-grant';
  const retention = 7 * 86400 * 1000;
  const subjectNames = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治' };
  const encode = new TextEncoder();
  const decode = new TextDecoder();
  const shanghai = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
  const today = () => shanghai.format(new Date());
  const installed = () => Boolean(navigator.standalone || window.matchMedia('(display-mode: standalone)').matches);
  const fetching = new Map();
  const syncing = new Map();
  const retrying = new Map();
  let db;
  let cleanupStarted = false;
  const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('zh-CN')
    .replace(/[\s，。；、！？：,.!?;:'"“”‘’$\\]/g, '');

  function remember(account) {
    if (account?.sessionAccount !== true) return;
    if (account.role !== 'student' || !account.accountId || account.membershipStatus !== 'active') {
      forget();
      return;
    }
    try {
      const previous = JSON.parse(localStorage.getItem(cookieEpochKey));
      const epoch = previous?.accountId === account.accountId ? previous.epoch : crypto.randomUUID();
      if (previous?.epoch !== epoch) {
        localStorage.removeItem(installedGrantKey);
        localStorage.setItem(cookieEpochKey, JSON.stringify({ accountId: account.accountId, epoch }));
      }
      const profile = { accountId: account.accountId, role: 'student', epoch, expires: account.membershipExpiresAt };
      if (installed()) {
        const prior = JSON.parse(localStorage.getItem(installedGrantKey));
        profile.salt = prior?.epoch === epoch ? prior.salt : crypto.randomUUID();
        localStorage.setItem(installedGrantKey, JSON.stringify({ ...profile, date: today() }));
      }
      sessionStorage.setItem(cookieProfileKey, JSON.stringify(profile));
    } catch { /* 保留在线作答。 */ }
  }

  function currentSession() {
    try {
      const account = JSON.parse(sessionStorage.getItem(accountKey));
      const token = sessionStorage.getItem(tokenKey);
      const installedGrant = installed() ? JSON.parse(localStorage.getItem(installedGrantKey)) : null;
      const offline = JSON.parse(sessionStorage.getItem(cookieProfileKey)) || (installedGrant?.date === today() ? installedGrant : null);
      const current = JSON.parse(localStorage.getItem(cookieEpochKey));
      const cookieAccount = offline?.epoch && offline.epoch === current?.epoch && offline.accountId === current?.accountId ? offline : null;
      const active = cookieAccount || (token ? account : null);
      if (active?.role !== 'student' || !active.accountId || active.trial || active.premium === false) return null;
      const expires = active.membershipExpiresAt || active.expires;
      if (expires && Date.parse(expires) <= Date.now()) return null;
      let salt = active.salt || sessionStorage.getItem(saltKey);
      if (!salt) {
        salt = crypto.randomUUID();
        sessionStorage.setItem(saltKey, salt);
      }
      return { accountId: active.accountId, token: cookieAccount ? null : token, epoch: cookieAccount?.epoch || '', salt };
    } catch { return null; }
  }

  function isCurrent(context) {
    const session = currentSession();
    return session?.accountId === context.accountId && session?.token === context.token && session?.epoch === context.epoch && session?.salt === context.salt;
  }

  async function contextFor(session) {
    const payload = encode.encode(JSON.stringify(['mrxu-recitation-v1', session.accountId, session.token || session.epoch, session.salt]));
    const material = await crypto.subtle.digest('SHA-512', payload);
    const scope = Array.from(new Uint8Array(material, 32), byte => byte.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', material.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { ...session, key, scope };
  }

  function vault() {
    return db ||= new Promise((resolve, reject) => {
      const open = indexedDB.open('mrxu-offline-recitation-v1', 1);
      open.onupgradeneeded = () => {
        const records = open.result.createObjectStore('records', { keyPath: 'id' });
        records.createIndex('scope', 'scope');
        records.createIndex('expires', 'expires');
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    }).catch(error => { db = null; throw error; });
  }

  async function operate(mode, run) {
    const connection = await vault();
    return new Promise((resolve, reject) => {
      const transaction = connection.transaction('records', mode);
      const request = run(transaction.objectStore('records'));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  function removeRows(index, range) {
    return operate('readwrite', store => {
      const cursor = store.index(index).openCursor(range);
      cursor.onsuccess = () => {
        if (!cursor.result) return;
        cursor.result.delete();
        cursor.result.continue();
      };
    });
  }

  async function save(context, suffix, value) {
    const id = `${context.scope}:${suffix}`;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode.encode(id) }, context.key,
      encode.encode(JSON.stringify(value)));
    if (!isCurrent(context)) throw new Error('请重新打开挖空背诵。');
    await operate('readwrite', store => store.put({ id, scope: context.scope, iv, encrypted, expires: Date.now() + retention }));
  }

  async function read(context, row) {
    if (!row || row.expires < Date.now()) return null;
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv, additionalData: encode.encode(row.id) },
      context.key, row.encrypted);
    return JSON.parse(decode.decode(data));
  }

  const storedRecords = context => operate('readonly', store => store.index('scope').getAll(context.scope));

  async function request(context, path, body) {
    if (!isCurrent(context)) throw new Error('账号会话已切换。');
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
      headers: { 'X-Mrxu-Offline-Account': context.accountId, ...(context.token ? { 'X-Paper-Access-Code': context.token } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(body ? 6500 : 4000)
    });
    if (!response.ok) throw Object.assign(new Error('挖空背诵暂不可用。'), { status: response.status });
    return response.json();
  }

  function sync(context) {
    if (navigator.onLine === false || !isCurrent(context)) return Promise.resolve();
    if (syncing.has(context.scope)) return syncing.get(context.scope);
    const task = (async () => {
      const rows = await storedRecords(context);
      for (const row of rows.filter(row => row.id.includes(':result:'))) {
        if (!isCurrent(context)) break;
        const result = await read(context, row);
        if (!result || !result.pending) continue;
        try {
          await request(context, 'sync', { logId: result.logId, answers: result.answers });
          await save(context, `result:${result.logId}`, { logId: result.logId, pending: false, passed: true });
        } catch (error) {
          if ([401, 402, 403].includes(error.status)) { forget(context); break; }
          if (![400, 404, 409, 422].includes(error.status)) {
            if (!retrying.has(context.scope)) retrying.set(context.scope, setTimeout(() => {
              retrying.delete(context.scope);
              sync(context);
            }, 15000));
            break;
          }
          const reason = error.status === 404 ? '背诵条目已失效' : error.status === 409 ? '学习记录已更新' : '作答未通过核验';
          await save(context, `result:${result.logId}`, { logId: result.logId, pending: false, passed: false, reason });
        }
        if (isCurrent(context)) window.dispatchEvent(new Event('mrxu-offline-result'));
      }
    })().catch(() => {}).finally(() => syncing.delete(context.scope));
    syncing.set(context.scope, task);
    return task;
  }

  async function cachedPack(context, date) {
    const rows = await storedRecords(context).catch(() => []);
    const pack = await read(context, rows.find(row => row.id === `${context.scope}:pack`)).catch(() => null);
    if (!pack || pack.date !== date) return null;
    const results = await Promise.all(rows.filter(row => row.id.includes(':result:')).map(row => read(context, row).catch(() => null)));
    const outcomes = new Map(results.filter(Boolean).map(result => [result.logId, result]));
    return { ...pack, offlineReady:true, pendingCount:results.filter(result => result?.pending).length, items: pack.items.map(item => {
      const outcome = outcomes.get(item.logId);
      return { ...item, status: outcome?.passed ? 'passed' : item.status, pendingSync: Boolean(outcome?.pending),
        syncRejected: outcome?.passed === false && item.status !== 'passed', reason:outcome?.reason };
    }) };
  }

  async function load({ refresh = false, localOnly = false } = {}) {
    const session = currentSession();
    if (!session) return null;
    const context = await contextFor(session);
    const date = today();
    if (!cleanupStarted) {
      cleanupStarted = true;
      if (globalThis.IDBKeyRange) removeRows('expires', IDBKeyRange.upperBound(Date.now(), true)).catch(() => {});
    }
    const saved = await cachedPack(context, date);
    if ((saved && !refresh) || localOnly || navigator.onLine === false) {
      sync(context);
      return isCurrent(context) ? saved : null;
    }
    if (!fetching.has(context.scope)) {
      const task = request(context, 'pack').then(async pack => {
        if (!isCurrent(context)) return null;
        if (pack.date !== date || !Array.isArray(pack.items)) return saved;
        await save(context, 'pack', { ...pack, syncedAt:Date.now() }).catch(() => {});
        sync(context);
        return await cachedPack(context, pack.date) || pack;
      }).catch(error => {
        if ([401, 402, 403].includes(error.status)) {
          forget(context);
          return null;
        }
        return saved;
      }).finally(() => fetching.delete(context.scope));
      fetching.set(context.scope, task);
    }
    return fetching.get(context.scope);
  }

  function forget(session = currentSession()) {
    if (!session || isCurrent(session)) {
      try {
        sessionStorage.removeItem(saltKey);
        sessionStorage.removeItem(cookieProfileKey);
        if (!session || session.epoch) {
          localStorage.removeItem(cookieEpochKey);
          localStorage.removeItem(installedGrantKey);
        }
      } catch { /* 浏览器不允许清理其独立存储。 */ }
    }
    if (!session) return;
    contextFor(session).then(context => removeRows('scope', IDBKeyRange.only(context.scope))).catch(() => {});
  }

  function element(tag, content) {
    const node = document.createElement(tag);
    if (content) node.textContent = content;
    return node;
  }

  function choicesFor(field, pool) {
    const answer = normalize(field.answer);
    const distractors = [...new Map(pool.filter(value => normalize(value) !== answer)
      .map(value => [normalize(value), value])).values()]
      .sort((a, b) => Math.abs(a.length - field.answer.length) - Math.abs(b.length - field.answer.length)).slice(0, 3);
    if (!distractors.length) return [];
    distractors.splice(crypto.getRandomValues(new Uint8Array(1))[0] % (distractors.length + 1), 0, field.answer);
    return distractors;
  }

  function drawCard(item, answersPool, session, notify) {
    const card = element('details');
    card.className = 'offline-recitation-card';
    const summary = element('summary');
    function setStatus(passed) {
      card.toggleAttribute('data-passed', passed);
      summary.textContent = `${subjectNames[item.subjectKey] || ''} · ${item.title}${passed ? ' · 已过关' : ''}`;
    }
    setStatus(item.status === 'passed');
    card.append(summary, element('p', item.prompt));
    const status = element('p', item.pendingSync ? '记录已保存，联网后自动同步。' :
      item.syncRejected ? (item.reason || '同步未通过') + '，请联网更新或重新完成本条背诵。' : '');
    status.setAttribute('role', 'status');
    if (item.status === 'pending') {
      const form = element('form');
      for (const [index, field] of item.answers.entries()) {
        const group = element('fieldset');
        group.append(element('legend', `第 ${index + 1} 空${field.label ? ' · ' + field.label : ''}`));
        const choices = choicesFor(field, answersPool);
        for (const value of choices.length ? choices : ['']) {
          const label = element('label');
          const input = element('input');
          input.name = `blank-${index}`;
          input.required = true;
          input.autocomplete = 'off';
          if (choices.length) { input.type = 'radio'; input.value = value; }
          label.append(input, element('span', value));
          group.append(label);
        }
        form.append(group);
      }
      const submit = element('button', '核验挖空答案');
      submit.type = 'submit';
      form.append(submit);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const formData = new FormData(form);
        const answers = item.answers.map((_, index) => String(formData.get(`blank-${index}`) || ''));
        let grade;
        try {
          const { gradeSmartFields } = await grading();
          grade = gradeSmartFields(answers, item.answers, { subject: item.subjectKey, questionType: '填空', prompt: item.prompt });
        } catch {
          status.textContent = '核验暂不可用，请联网重新打开当日背诵。';
          return;
        }
        if (!grade.correct) {
          status.textContent = grade.feedback;
          return;
        }
        if (!isCurrent(session)) {
          status.textContent = '账号会话已切换，请重新打开背诵。';
          return;
        }
        submit.disabled = true;
        try {
          const context = await contextFor(session);
          let queued = true;
          try { await save(context, `result:${item.logId}`, { logId: item.logId, answers, pending: true, passed: true }); }
          catch { await request(context, 'sync', { logId: item.logId, answers }); queued = false; }
          if (!isCurrent(context) || !card.isConnected) return;
          setStatus(true);
          form.remove();
          status.textContent = [queued ? '已过关。联网后自动同步。' : '已过关 · 绿灯',
            grade.method === 'normalized' ? grade.feedback : ''].filter(Boolean).join(' ');
          notify?.();
          if (queued) await (syncing.get(context.scope) || Promise.resolve()).then(() => sync(context));
        } catch { status.textContent = '这次未能保存，请保持页面打开并稍后重试。'; }
        finally { submit.disabled = false; }
      });
      card.append(form);
    }
    card.append(status);
    return card;
  }

  async function mount(host, { onVerified, localOnly = false } = {}) {
    const session = currentSession();
    host.classList.add('offline-recitation');
    host.replaceChildren(element('h2', localOnly ? '离线挖空背诵' : '今日挖空背诵'), element('p', '正在读取今日背诵…'));
    host.setAttribute('aria-busy', 'true');
    const pack = await load({ localOnly }).catch(() => null);
    if (!host.isConnected) return;
    host.removeAttribute('aria-busy');
    host.lastChild.remove();
    const print = localOnly && document.querySelector('[data-offline-print]');
    if (print) print.hidden = true;
    if (!session || !isCurrent(session) || !pack?.items.length) {
      host.append(element('p', localOnly ? '暂无今日离线包。请联网返回学习台，在今日任务中更新背诵包。' : '暂无今日挖空条目，可从学科背诵题库开始。'));
      if (localOnly) {
        const retry = element('button', '重新读取本机缓存');
        retry.type = 'button';
        retry.onclick = () => mount(host, { localOnly: true });
        host.append(retry);
      }
      return;
    }
    if (print) print.hidden = false;
    const answersPool = pack.items.flatMap(item => item.answers.map(field => field.answer));
    host.append(...pack.items.map(item => drawCard(item, answersPool, session, onVerified)));
  }

  async function resume() {
    const session = currentSession();
    if (session) await sync(await contextFor(session));
  }

  window.MingshiOfflineRecitation = { load, mount, remember, forget };
  window.addEventListener('online', () => resume().catch(() => {}));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') resume().catch(() => {});
  });
  const offlinePage = document.querySelector('[data-offline-recitation-page]');
  if (offlinePage) {
    const network = document.querySelector('[data-offline-network]');
    const updateNetwork = () => {
      if (!network) return;
      network.textContent = navigator.onLine ? '已联网 · 读取本机背诵包' : '当前离线 · 联网后自动同步';
      network.toggleAttribute('data-offline', !navigator.onLine);
    };
    updateNetwork();
    window.addEventListener('offline', updateNetwork);
    window.addEventListener('online', updateNetwork);
    document.querySelector('[data-offline-print]')?.addEventListener('click', () => window.print());
    window.addEventListener('beforeprint', () => {
      for (const card of offlinePage.querySelectorAll('details:not([open])')) {
        card.dataset.openForPrint = '';
        card.open = true;
      }
    });
    window.addEventListener('afterprint', () => {
      for (const card of offlinePage.querySelectorAll('[data-open-for-print]')) {
        card.open = false;
        delete card.dataset.openForPrint;
      }
    });
    window.addEventListener('storage', event => {
      if (event.key === cookieEpochKey) mount(offlinePage, { localOnly: true });
    });
    mount(offlinePage, { localOnly: true });
  }
})();
