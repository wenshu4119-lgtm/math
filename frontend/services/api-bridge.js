// 考点消灯学习平台 (mrxu.uk) · 后端接口桥接与离线优雅降级层
(() => {
  'use strict';

  const SESSION_CODE_KEY = 'mxu_session_access_code';
  const SESSION_ROLE_KEY = 'mxu_session_role';
  const SESSION_ACCOUNT_KEY = 'mxu_session_account';

  function getAccessCode() {
    try {
      return String(sessionStorage.getItem(SESSION_CODE_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function getAdminAccessCode() {
    try {
      return sessionStorage.getItem(SESSION_ROLE_KEY) === 'admin' ? getAccessCode() : '';
    } catch (_) {
      return '';
    }
  }

  const roleRoutes = Object.freeze({ market:'/content-library', admin: '/admin', teacher: '/teacher', student: '/student', parent: '/parent' });
  const artSubjectOrder = ['cn', 'math', 'en', 'hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
  const subjectAliases = Object.freeze({ physics: 'phys', chemistry: 'chem', biology: 'bio' });
  let accountSession = null;

  function getRole() {
    return accountSession?.role || 'student';
  }

  function getSessionAuth() {
    return accountSession;
  }

  function setSessionAuth(code, role = 'student', account = null) {
    accountSession = code && account?.verified ? acceptSession({ ...account, role }) : null;
    try {
      if (code) sessionStorage.setItem(SESSION_CODE_KEY, code);
      else sessionStorage.removeItem(SESSION_CODE_KEY);
      sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
      if (code && role === 'admin' && accountSession) sessionStorage.setItem(SESSION_ROLE_KEY, role);
      else sessionStorage.removeItem(SESSION_ROLE_KEY);
    } catch (_) {}
  }

  function isLoggedIn() {
    return Boolean(accountSession?.verified);
  }

  function hasPremiumAccess(account = accountSession) {
    return Boolean(account && (['admin', 'teacher'].includes(account.role) || account.membershipStatus === 'active'));
  }

  function subjectKey(value) {
    const key = String(value ?? '').trim().toLowerCase();
    return Object.hasOwn(subjectAliases, key) ? subjectAliases[key] : key;
  }

  function getArtLearningScope(account = accountSession) {
    if (account?.role !== 'student' || account.trial) return null;
    const scenes = [account.user_scene, account.userScene, account.learnerCategory];
    const artBand = ['art', 'art_culture'].includes(account.gradeBand) || ['art', 'art_culture'].includes(account.stage);
    const fullTimeScene = scenes.includes('art_full') || (artBand && scenes.includes('full_time'));
    const isArt = artBand || fullTimeScene;
    const now = Date.now();
    const grants = (Array.isArray(account.subscriptions) ? account.subscriptions : []).filter(grant => {
      if (!grant || grant.active === false || !['single_subject', 'all_subjects', 'full_sprint'].includes(grant.scopeType)) return false;
      const band = grant.allowedBand;
      if (!['art', 'art_culture'].includes(band) && !(band === 'all' && isArt)) return false;
      return grant.expiresAt ? Date.parse(grant.expiresAt) > now : grant.active === true;
    });
    if (!fullTimeScene && !grants.length) return null;

    const preferences = [account.enrolledSubjects, account.subjectKeys, account.allowedSubjectKeys];
    const preferred = preferences.find(keys => Array.isArray(keys) && keys.some(key => artSubjectOrder.includes(subjectKey(key)))) || [];
    const preferredKeys = preferred.map(subjectKey).filter(key => artSubjectOrder.includes(key));
    const unrestricted = grants.some(grant => grant.scopeType !== 'single_subject' && grant.allowedSubject == null);
    const granted = new Set(grants.map(grant => subjectKey(grant.allowedSubject)).filter(key => artSubjectOrder.includes(key)));
    const keys = grants.length && !unrestricted
      ? [...preferredKeys.filter(key => granted.has(key)), ...artSubjectOrder.filter(key => granted.has(key))]
      : preferredKeys;
    return { subjectKeys: Array.from(new Set(keys)), internal: fullTimeScene || grants.some(grant => grant.scopeType === 'full_sprint') };
  }

  function acceptSession(result) {
    const account = { ...result, ...result?.account, ...result?.session };
    if (!Object.hasOwn(roleRoutes, account.role)) return null;
    accountSession = {
      verified: true,
      role: account.role,
      sessionAccount: account.sessionAccount === true,
      accessRole: account.role,
      redirectTo: roleRoutes[account.role],
      membershipStatus: account.membershipStatus || 'free',
      membershipExpiresAt: account.membershipExpiresAt || '',
      subscriptions: Array.isArray(account.subscriptions) ? account.subscriptions : [],
      scopedMembership: account.scopedMembership === true || account.premium === true && account.unrestricted === false,
      premium: account.membershipStatus === 'active' || ['admin', 'teacher'].includes(account.role),
      accountId: account.accountId || account.id || '',
      loginName: account.loginName || account.username || '',
      displayName: account.displayName || '',
      studentId: account.studentId || (account.role === 'student' ? account.id : '') || '',
      studentAlias: account.studentAlias || account.displayName || '',
      gradeBand: account.gradeBand || '',
      stage: account.stage || (account.gradeBand === 'art' ? 'art_culture' : account.gradeBand) || '',
      user_scene: account.user_scene || account.userScene || 'online_member',
      learnerCategory: account.learnerCategory || '',
      lockedTargetScore: Number(account.lockedTargetScore) || null,
      subjectKeys: Array.isArray(account.subjectKeys) ? account.subjectKeys : [],
      enrolledSubjects: Array.isArray(account.enrolledSubjects) ? account.enrolledSubjects : null,
      allowedSubjectKeys: Array.isArray(account.allowedSubjectKeys) ? account.allowedSubjectKeys : [],
      trial: Boolean(account.trial)
    };
    window.MingshiOfflineRecitation?.remember(account);
    return accountSession;
  }

  function buildHeaders(extra = {}) {
    const headers = { 'Content-Type': 'application/json', ...extra };
    const code = getAccessCode();
    if (code) headers['X-Paper-Access-Code'] = code;
    return headers;
  }

  function openMembershipForError(data, { includeFree = false, feature } = {}) {
    if (getArtLearningScope()) return false;
    const locked = ['membership_subject_required', 'membership_subject_locked', 'membership_scope_required'].includes(data?.error);
    if (!locked && !(includeFree && data?.error === 'membership_required')) return false;
    window.MingshiV2App?.openMembership({ message: data.message, feature, trackBand: data.trackBand || data.allowedBand || data.band });
    return true;
  }

  let checkingSession;
  async function recheckSession(owner) {
    if (checkingSession?.owner === owner) return checkingSession.promise;
    const code = getAdminAccessCode();
    const probe = code
      ? requestJson('/api/v1/auth/status', { credentials: 'omit', timeoutMs: 8000 })
      : requestJson('/api/auth/session', { publicPreview: true, timeoutMs: 8000 });
    const promise = probe.then(data => code ? data.verified === false : data.authenticated === false,
      error => error.status === 401).then(expired => {
      if (!expired || owner !== accountSession || code !== getAdminAccessCode()) return;
      window.MingshiOfflineRecitation?.forget();
      setSessionAuth('');
      window.dispatchEvent(new CustomEvent('mrxu-session-expired', { detail: { role: owner.role } }));
    }).finally(() => { if (checkingSession?.owner === owner) checkingSession = null; });
    checkingSession = { owner, promise };
    return promise;
  }

  // Re-submit only the blocked action's identity. The server records an application
  // or purchase intent instead of executing the export, then checks the original route again.
  window.MrxuExportPermission = function (data,url,opts={}) {
    if(data?.error!=='library_download_required'||new URL(url,location.href).origin!==location.origin)return false;
    const dialog=document.createElement('dialog');
    dialog.style.cssText='max-width:min(92vw,440px);border:1px solid #d6e6e1;border-radius:16px;padding:24px;color:#20443b';
    const message=document.createElement('p');
    const eligible=['locked','revoked','cancelled','declined'].includes(data.state);
    message.textContent=eligible?'下载本项教学资料需单独申请权限或购买使用。':'本项已提交，请到「我的下载」查看处理状态。';
    const status=document.createElement('p');status.setAttribute('role','status');
    const add=(label,action)=>{const btn=document.createElement('button');btn.className='v2-btn';btn.textContent=label;btn.type='button';btn.style.margin='8px 6px 0 0';btn.onclick=action;dialog.append(btn)};
    dialog.append(message,status);
    if(eligible)for(const [label,intent] of [['单独申请权限','apply'],['购买使用','buy']])add(label,async()=>{
      const body=opts.body;
      const controls=Array.from(dialog.querySelectorAll('button'));
      controls.forEach(b=>b.disabled=true);
      try{
        const r=await fetch(url,{method:'POST',headers:buildHeaders({'Content-Type':'application/json','X-Library-Intent':intent,'X-Library-Original':opts.method||'GET'}),
          body:body?(typeof body==='string'?body:JSON.stringify(body)):'{}'});
        const result=await r.json();if(!r.ok||!result.ok)throw Error(result.message||'操作未完成');
        status.textContent='已提交。请在总览中查看进度，开通后回到原入口下载。';
        controls.slice(0,2).forEach(b=>b.hidden=true);
      }catch(e){status.textContent=e.message}finally{controls.forEach(b=>b.disabled=false)}
    });
    add('查看我的下载',()=>window.open('/content-library#downloads','_blank','noopener'));
    add('关闭',()=>dialog.close());dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
    return true;
  };
  // The frozen pilot form expects a formal mockExam. Present its pending receipt separately
  // until that client understands HTTP 202. Never synthesize a formal mock ID.
  if (typeof document !== 'undefined') document.addEventListener?.('toggle', event => {
    if (!event.target.matches?.('dialog[open]')) return;
    const form=event.target.querySelector('form.wb-score');
    if (!form) return;
    const hint=form.querySelector('p:first-child');
    if (hint) hint.textContent='只登记本人自报成绩，待人工复核。不会改变预测分和灯色。';
  },true);

  async function requestJson(url, opts = {}) {
    const scoreForm=url==='/api/v1/art-sprint/mocks/external-record' && opts.method==='POST' &&
      typeof document!=='undefined' && document.querySelector?.('dialog[open] form.wb-score');
    const owner = accountSession;
    const timeoutMs = Number(opts.timeoutMs || 15000);
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const signal = opts.signal && controller ? AbortSignal.any([opts.signal, controller.signal]) : opts.signal || controller?.signal;
    try {
      const formBody = typeof FormData === 'function' && opts.body instanceof FormData;
      const headers = opts.publicPreview ? { 'Content-Type': 'application/json', ...opts.headers } : buildHeaders(opts.headers || {});
      if (formBody) delete headers['Content-Type'];
      const res = await fetch(url, {
        method: opts.method || 'GET',
        credentials: opts.credentials || (!opts.publicPreview && getAdminAccessCode() ? 'omit' : 'same-origin'),
        ...(opts.cache ? { cache: opts.cache } : {}),
        headers,
        ...(opts.body ? { body: formBody ? opts.body : JSON.stringify(opts.body) } : {}),
        ...(signal ? { signal } : {})
      });
      const data = await res.json().catch(error => {
        if (res.ok && (signal?.aborted || ['/api/auth/session', '/api/v1/auth/status'].includes(url))) throw error;
        return {};
      });
      if (!res.ok) {
        if(data?.error==='library_download_required')window.MrxuExportPermission(data,url,opts);
        if (/^\/api\/(?:v1\/knowledge|qbank|v1\/questions)(?:\/|\?|$)/.test(url) &&
            (res.status>=500 || /D1_ERROR|SQLITE_|no such table|database is locked|constraint failed|SELECT .+ FROM/i.test([data.message,data.error].join(' ')))) {
          throw Object.assign(new Error('学习资料暂时无法读取，筛选条件已保留。请重试。'),{status:res.status,code:'library_unavailable'});
        }
        if (res.status===503 && ['account_access_unavailable','database_temporarily_unavailable','service_temporarily_unavailable'].includes(data.error)) {
          throw Object.assign(new Error('服务暂时繁忙，请稍后重试，无需重复登录。'),{
            code:data.error==='database_temporarily_unavailable'?data.error:'service_temporarily_unavailable',
            status:503,data,retryAfter:Number(res.headers.get('Retry-After'))||5});
        }
        const err = new Error(data.message || (data.code === 'TRIAL_EXHAUSTED'
          ? window.MrxuTrialAccess?.notice(data.subject, data.module) : data.error) || `请求失败 (${res.status})`);
        err.status = res.status;
        err.code = data.code || data.error || '';
        err.data = data;
        if (res.status === 401 && owner && owner === accountSession && !opts.publicPreview &&
            !/^\/api\/(?:v1\/)?auth\//.test(url) && url !== '/api/admin/password') {
          void recheckSession(owner);
        }
        if (res.status === 403 && !['TRIAL_EXHAUSTED','role_not_allowed','account_disabled','SCOPE_DENIED'].includes(err.code) && opts.upgradeOnLocked !== false) {
          openMembershipForError(data, { includeFree: opts.upgradeOnLocked === true });
        }
        throw err;
      }
      if (scoreForm?.isConnected && owner===accountSession && res.status===202 && data.pendingReview &&
          scoreForm.closest('dialog[open]') && scoreForm.querySelector('button[type=submit]:disabled')) {
        const receipt=document.createElement('p');
        receipt.setAttribute('role','status');
        receipt.textContent=data.message;
        const close=document.createElement('button');
        close.type='button';
        close.textContent='关闭';
        close.onclick=()=>scoreForm.closest('dialog')?.close();
        scoreForm.replaceChildren(receipt,close);
      }
      if (res.headers?.get('X-Mrxu-Trial') === '1') data.trial = true;
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function authenticate(route, body) {
    const result = await requestJson('/api/auth/' + route, { method: 'POST', body, publicPreview: true });
    setSessionAuth('');
    if (!result.ok || !acceptSession(result)) throw new Error('账号认证未完成，请重试。');
    if (!accountSession.accountId) await restoreSessionAuth();
    return result;
  }

  async function verifyAdminAccessCode(value) {
    const code = String(value || '').trim();
    const result = await requestJson('/api/v1/auth/verify', {
      method: 'POST', body: { accessCode: code, role: 'admin' }, publicPreview: true, credentials: 'omit'
    });
    if (result.verified !== true || result.role !== 'admin') throw new Error('请核对管理员访问码后重试。');
    await requestJson('/api/auth/logout', { method: 'POST', publicPreview: true });
    window.MingshiOfflineRecitation?.forget();
    setSessionAuth(code, 'admin', result);
    return getSessionAuth();
  }

  async function restoreSessionAuth({anonymousEntry=false}={}) {
    const code = getAdminAccessCode();
    // The private, uncached login document was served without a session cookie.
    // A tab's admin code and all authenticated opens still need live validation.
    if (anonymousEntry && !code && !accountSession) {
      window.MingshiOfflineRecitation?.forget();
      return null;
    }
    if (code) {
      const result = await requestJson('/api/v1/auth/status', { credentials: 'omit', timeoutMs: 8000 });
      if (code !== getAdminAccessCode()) return getSessionAuth();
      if (result.verified === true && result.role === 'admin') return acceptSession(result);
      setSessionAuth('');
    }
    try {
      const result = await requestJson('/api/auth/session', { publicPreview: true, timeoutMs: 8000,
        headers: { 'X-Mrxu-Session-Probe':'1' } });
      if (result.authenticated !== false) {
        const restored = result.ok && acceptSession(result);
        if (!restored) throw new Error('无法确认账号身份，请重新连接。');
        return restored;
      }
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    window.MingshiOfflineRecitation?.forget();
    return accountSession = null;
  }

  async function logout() {
    if (!getAdminAccessCode()) await requestJson('/api/auth/logout', { method: 'POST', publicPreview: true });
    window.MingshiOfflineRecitation?.forget();
    setSessionAuth('');
  }

  function cloneFallbackCatalog() {
    const fb = window.MingshiV2Data?.FALLBACK_CATALOG || { junior: {}, senior: {} };
    return JSON.parse(JSON.stringify(fb));
  }

  async function loadBootstrapCatalog() {
    const fallback = cloneFallbackCatalog();
    const subjectOrder = JSON.parse(JSON.stringify(window.MingshiV2Data?.SUBJECT_ORDER || { junior: [], senior: [] }));

    if (isLoggedIn()) {
      try {
        const boot = await requestJson('/api/v1/bootstrap', { timeoutMs: 8000 });
        if (boot?.catalog && (boot.catalog.junior || boot.catalog.senior)) {
          const courseOrder = { ...subjectOrder };
          for (const [stage, rows] of Object.entries(boot.subjectOrder || {})) {
            if (!Array.isArray(rows)) continue;
            const scoring = new Map((subjectOrder[stage] || []).map(row => [row.key, row.maxScore]));
            courseOrder[stage] = rows.map(row => ({ ...row, maxScore: row.maxScore ?? scoring.get(row.key) }));
          }
          return {
            source: 'd1_bootstrap',
            catalog: boot.catalog,
            subjectOrder: courseOrder,
            nodeQuestionCounts: boot.nodeQuestionCounts || {}
          };
        }
      } catch (_) {}
    }

    const [treeRes, juniorMath] = await Promise.all([
      requestJson('/api/v1/art-sprint/catalog-tree', { timeoutMs: 5000 }).catch(() => null),
      requestJson('/api/v1/combat/guest/junior-math-catalog', { timeoutMs: 5000 }).catch(() => null)
    ]);
    if (treeRes?.ok && Array.isArray(treeRes.subjects) && treeRes.subjects.length) {
      for (const s of treeRes.subjects) {
        if (s?.subjectKey && Array.isArray(s.chapters) && s.chapters.length) {
          fallback.senior[s.subjectKey] = {
            stage: 'senior',
            subjectKey: s.subjectKey,
            label: s.label || fallback.senior[s.subjectKey]?.label || s.subjectKey,
            totalNodes: s.chapters.reduce((sum, ch) => sum + (ch.items?.length || 0), 0),
            chapters: s.chapters
          };
        }
      }
    }
    if (juniorMath?.catalog?.chapters?.length) fallback.junior.math = juniorMath.catalog;

    return {
      source: 'fallback_local',
      catalog: fallback,
      subjectOrder,
      nodeQuestionCounts: juniorMath?.nodeQuestionCounts || {}
    };
  }

  async function fetchNodeQuestions(stage, subjectKey, nodeId, nodeTitle, limit = 3) {
    const textbookNode = stage === 'junior' && subjectKey === 'math' && /^junior_math_pep_/.test(nodeId);
    if (isLoggedIn()) {
      try {
        const data = await requestJson(
          `/api/v1/manual/node-questions?nodeId=${encodeURIComponent(nodeId)}&trainingOnly=1&page=1&pageSize=${Math.max(3, limit)}`,
          { timeoutMs: 7000 }
        );
        const rows = Array.isArray(data?.questions) ? data.questions : (Array.isArray(data?.items) ? data.items : []);
        if (rows.length > 0) {
          return rows.filter(q => (q.qId || q.q_id) && !q.isFallback && !q.needsBankReplenish &&
            (q.manualNodeId || q.manual_node_id) === nodeId && (q.subjectKey || q.subject_key || subjectKey) === subjectKey &&
            (!q.stage || q.stage === toBackendStage(stage))).slice(0, limit).map(q => ({
            qId: q.qId || q.q_id,
            stage,
            subjectKey,
            manualNodeId: q.manualNodeId || q.manual_node_id || nodeId,
            manualNodeTitle: nodeTitle || q.manualNodeTitle || nodeId,
            questionType: q.questionType || q.question_type || '综合',
            difficulty: q.difficulty || '中等',
            stem: q.stem || q.stem_text || '',
            options: Array.isArray(q.options) ? q.options : [],
            diagramSvg: q.diagramSvg || q.diagram_svg || '',
            imageUrl: q.imageUrl || q.image_url || '',
            sourceRef: q.sourceRef || q.source_ref || '',
            deepStudy: q.deepStudy,
            isVariant: Boolean(q.isVariant || q.is_variant),
            variantOfId: q.variantOfId || q.variant_of_id || '',
            answer: q.answer || q.answer_text || '略',
            analysis: q.analysis || q.analysis_text || '结合核心考点步骤作答。',
            isFallback: false
          }));
        }
      } catch (_) {}
    }

    if (textbookNode || isLoggedIn()) return [];
    if (window.MingshiV2Data?.getQuestionsForNode) {
      return window.MingshiV2Data.getQuestionsForNode(stage, subjectKey, nodeId, nodeTitle, limit);
    }
    return [];
  }

  async function verifyHandwriting({ taskType = 'practice_general', itemId, imageBase64, profileId, sourceTaskId, context }) {
    if (getRole() !== 'admin') return {fallbackRequired:true, reason:'未启用手写初评。请保留笔迹，改用键入或提交自评待核。'};
    if (!isLoggedIn()) {
      return {
        fallbackRequired: true,
        reason: '当前处于本地/访客体验模式，未连接手写 AI 批改服务，请对照标准答案自行核验对错。'
      };
    }
    try {
      const res = await requestJson('/api/verify-handwriting', {
        method: 'POST',
        timeoutMs: 30000,
        body: {
          taskType,
          itemId: String(itemId || 'q_hw'),
          imageBase64,
          ...(profileId ? { profileId } : {}),
          ...(sourceTaskId ? { sourceTaskId } : {}),
          ...(context ? { context } : {})
        }
      });
      return { ...res, passed:null, fallbackRequired:true, reason:res.feedback || '手写结果待人工核对。' };
    } catch (err) {
      return {
        fallbackRequired: true,
        reason: err.message || '手写 AI 核验服务暂不可用，请对照标准答案手动核对。'
      };
    }
  }

  function toBackendStage(stage) {
    return stage === 'junior' ? 'junior' : 'senior';
  }

  async function analyzeSchoolPaper({ imageDataUrl, stage = 'senior', subjectHint = 'auto', consent = true }) {
    if (!isLoggedIn()) {
      const err = new Error('校内试卷 AI 识图需要登录正式学员账号后使用；您可点击“载入校内试卷样例”直接体验完整流程。');
      err.code = 'guest_ai_blocked';
      throw err;
    }
    if (getRole() !== 'admin') throw new Error('未启用试卷识别，请手动录题或使用离线结构导入。');
    return await requestJson('/api/paper/analyze', {
      method: 'POST',
      timeoutMs: 90000,
      body: {
        image: imageDataUrl,
        stage: toBackendStage(stage),
        subjectHint,
        consent: Boolean(consent)
      }
    });
  }

  async function assembleTargetedExam({ stage = 'senior', subjectKey = 'math', nodeIds = [], wrongIds = [], count = 8, examTitle = '' }) {
    if (isLoggedIn()) {
      try {
        const res = await requestJson('/api/v1/exams/assemble-manual', {
          method: 'POST',
          timeoutMs: 12000,
          body: {
            stage: toBackendStage(stage),
            subjectKey,
            selectedNodeIds: nodeIds,
            selectedQuestionIds: wrongIds,
            trainingOnly: true,
            counts: {
              basic: Math.max(2, Math.round(count * 0.4)),
              medium: Math.max(2, Math.round(count * 0.4)),
              hard: Math.max(1, count - Math.round(count * 0.4) * 2)
            },
            examTitle
          }
        });
        if (res?.exam?.questions?.length) {
          return res.exam;
        }
      } catch (_) {}
    }
    return null;
  }

  function downloadClientWordHtml({ title, subtitle = '', sections = [], fileName = '学习讲义.doc' }) {
    if (window.MingshiWechatDownload?.block()) return { ok: false, blocked: true, downloadGuided: true };
    const secHtml = sections.map(sec => {
      const items = Array.isArray(sec.items) ? sec.items : [];
      const bodyText = sec.body ? `<p>${escapeHtml(sec.body)}</p>` : '';
      const listHtml = items.length
        ? `<ol>${items.map(it => `<li style="margin-bottom:10px;">${escapeHtml(it).replace(/\n/g, '<br>')}</li>`).join('')}</ol>`
        : '';
      return `<h2 style="font-size:15pt;color:#1D4ED8;border-bottom:1px solid #CBD5E1;padding-bottom:4px;">${escapeHtml(sec.heading || '')}</h2>${bodyText}${listHtml}`;
    }).join('');

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="zh-CN">
<head><meta charset="UTF-8"><title>${escapeHtml(title)}</title></head>
<body style="font-family:'Microsoft YaHei',SimSun,sans-serif;line-height:1.7;color:#0F172A;">
  <h1 style="font-size:18pt;text-align:center;margin-bottom:4px;">${escapeHtml(title)}</h1>
  ${subtitle ? `<p style="text-align:center;color:#475569;font-size:10.5pt;margin-top:0;">${escapeHtml(subtitle)}</p>` : ''}
  ${secHtml}
</body>
</html>`;

    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.doc') || fileName.endsWith('.docx') ? fileName : `${fileName}.doc`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 1000);
    return { ok: true, mode: 'client_word' };
  }

  async function exportPrintableWord({ title, subtitle = '', sections = [], fileName = '靶向练习讲义', stage, subjectKey }) {
    if (isLoggedIn() && !hasPremiumAccess()) {
      window.MingshiV2App?.openMembership({ feature: '下载 Word 讲义' });
      return { ok: false, membershipRequired: true };
    }
    if (isLoggedIn() && window.MingshiDownloads && typeof window.MingshiDownloads.exportDocx === 'function') {
      try {
        return await window.MingshiDownloads.exportDocx({
          docType: 'generic_doc',
          stage,
          subjectKey,
          genericPayload: {
            title,
            subtitle,
            fileName: fileName.endsWith('.docx') ? fileName : `${fileName}.docx`,
            sections: sections.map(s => ({
              heading: s.heading,
              paragraphs: [
                ...(s.body ? [s.body] : []),
                ...((s.items || []).map((x, idx) => `${idx + 1}. ${x}`))
              ]
            }))
          }
        });
      } catch (error) {
        if (error.membershipLocked) return { ok: false, membershipRequired: true };
        if (accountSession?.scopedMembership) return { ok: false };
      }
    }
    if (accountSession?.scopedMembership) return { ok: false };
    return downloadClientWordHtml({ title, subtitle, sections, fileName: `${fileName}.doc` });
  }

  function printHtmlDocument({ title, subtitle = '', htmlBody = '' }) {
    const sheet = document.getElementById('v2PrintSheet');
    if (!sheet) {
      window.print();
      return;
    }
    sheet.innerHTML = `
      <div style="border-bottom:2px solid #0F172A;padding-bottom:8px;margin-bottom:16px;">
        <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(title)}</h1>
        ${subtitle ? `<div style="font-size:13px;color:#475569;">${escapeHtml(subtitle)}</div>` : ''}
      </div>
      <div>${htmlBody}</div>
    `;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(sheet, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (_) {}
    }
    setTimeout(() => window.print(), 120);
  }

  async function submitTrainingResult(attempt) {
    if (!isLoggedIn() || getRole() !== 'student' || getSessionAuth()?.studentId !== attempt.studentId) {
      throw new Error('账号已切换，请使用原账号重试。');
    }
    return requestJson('/api/v1/exams/training-result', { method:'POST', body:attempt, timeoutMs:15000 });
  }

  async function syncToCloudD1(snapshot) {
    if (!isLoggedIn()) return { skipped: true };
    if (getRole() !== 'admin') return { error:true, skipped:true };
    snapshot = window.MingshiV2Store?.durableLearningState?.(snapshot) || snapshot;
    try {
      const studentId = snapshot.studentId || 'stu_v2_default';
      return await requestJson('/api/v1/cloud/student/save', {
        method: 'POST',
        timeoutMs: 8000,
        body: {
          studentId,
          workspace: {
            studentId,
            role: getRole(),
            manualStage: toBackendStage(snapshot.stage),
            manualSubject: snapshot.selectedSubject,
            thresholds: {
              redErrorRate: (100 - snapshot.thresholds.yellowMin) / 100,
              yellowErrorRate: (100 - snapshot.thresholds.greenMin) / 100,
              redConsecutiveWrong: 2
            },
            profile: {
              studentName: snapshot.studentAlias || '学员01',
              stage: toBackendStage(snapshot.stage),
              grade: snapshot.stage === 'junior' ? '九年级（初三冲刺）' : (snapshot.stage === 'art_culture' ? '高三艺考文化课冲刺' : '高三文化课冲刺'),
              enrollmentCategory: 'graduation_sprint',
              sprintSubType: snapshot.stage === 'art_culture' ? 'gaokao_art' : (snapshot.stage === 'junior' ? 'zhongkao' : 'gaokao_culture'),
              province: '湖北省',
              studyRhythm: snapshot.studyMode || 'part_time'
            },
            v2State: {
              stage: snapshot.stage,
              targetScoreTier: snapshot.targetScoreTier || 400,
              goalPlanning: snapshot.goalPlanning || null,
              studyMode: snapshot.studyMode || 'full_time',
              lastRuminationDate: snapshot.lastRuminationDate || '',
              thresholds: snapshot.thresholds,
              nodeStats: snapshot.nodeStats,
              teacherHelpMap: snapshot.teacherHelpMap || {},
              dailyTasks: snapshot.dailyTasks,
              wrongBank: snapshot.wrongBank,
              examReports: (snapshot.examReports || []).slice(0, 10),
              externalMockScores: (snapshot.externalMockScores || []).slice(0, 24),
              subjectBaselines: snapshot.subjectBaselines || {},
              coldStartSubjectAssessments: snapshot.coldStartSubjectAssessments || {},
              battleReports: (snapshot.battleReports || []).slice(0, 10)
            }
          }
        }
      });
    } catch (_) {
      return { error: true };
    }
  }

  async function loadCloudSceneProfile(studentId) {
    return requestJson(`/api/v1/cloud/student?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 8000, cache:'no-store' });
  }

  async function downloadBinaryFile(url, { method = 'GET', body = null, fileName = '学习讲义.docx', feature = '下载 Word 讲义' } = {}) {
    if (/\.(?:docx?|pdf)$/i.test(fileName) && window.MingshiWechatDownload?.block()) return { ok: false, blocked: true, downloadGuided: true };
    const res = await fetch(url, {
      method,
      headers: buildHeaders(),
      credentials: getAdminAccessCode() ? 'omit' : 'same-origin',
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      if (errData?.error==='library_download_required')window.MrxuExportPermission(errData,url,{method,body});
      else if (res.status === 403) openMembershipForError(errData, { includeFree: true, feature });
      throw new Error(errData.message || errData.error || `导出失败 (${res.status})`);
    }
    if (window.MingshiDownloads?.showWechatDownloadGuide?.()) {
      void res.body?.cancel().catch(() => {});
      return { ok: true, downloadGuided: true };
    }
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(objUrl);
      a.remove();
    }, 1500);
    return { ok: true };
  }

  // ==================== 实战四大场景增量 API ====================

  async function fetchGuestQuickTest(subjectKey = 'math', count = 6, stage = 'senior', targetScore = 400) {
    const params = new URLSearchParams({ subjectKey, count, stage, targetScore });
    return requestJson(`/api/v1/combat/guest/quick-test?${params}`, { timeoutMs: 12000 });
  }

  async function fetchGuestSampleHandout(subjectKey = 'math', stage = 'senior', targetScoreTier = 400) {
    return await requestJson('/api/v1/combat/guest/sample-handout', {
      method: 'POST',
      timeoutMs: 12000,
      body: { subjectKey, stage, targetScoreTier }
    });
  }

  async function downloadGuestSampleDocx(subjectKey = 'math', stage = 'senior', targetScoreTier = 400) {
    return await downloadBinaryFile('/api/v1/combat/guest/sample-handout-docx', {
      method: 'POST',
      body: { subjectKey, stage, targetScoreTier },
      fileName: `示例九维母题讲义_${subjectKey}.docx`
    });
  }

  async function bindGuestProfile(payload) {
    return requestJson('/api/v1/combat/guest/bind', { method: 'POST', body: payload, timeoutMs: 12000 });
  }

  async function fetchRecitationPack(subjectKey = 'all', studentId = '', limit = 15) {
    return await requestJson(`/api/v1/combat/recitation/pack?subjectKey=${encodeURIComponent(subjectKey)}&studentId=${encodeURIComponent(studentId)}&limit=${encodeURIComponent(limit)}`, { timeoutMs: 10000 });
  }

  async function fetchMemberStatus(studentId = '') {
    return await requestJson(`/api/v1/combat/member/status?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 8000 });
  }

  async function redeemMemberCode({ code, studentId = '', allowedSubject = '', allowedSubjects = [] }) {
    const path = code.startsWith('KDXD-') ? '/api/v1/membership/redeem' : '/api/membership/activate';
    const data = await requestJson(path, {
      method: 'POST',
      timeoutMs: 10000,
      body: { code, ...(studentId ? { studentId } : {}), ...(allowedSubjects.length ? { allowed_subjects: allowedSubjects }
        : allowedSubject ? { allowedSubject } : {}) }
    });
    await restoreSessionAuth();
    return data;
  }

  async function submitHelpRequest(payload) {
    return await requestJson('/api/v1/combat/help-request', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  async function fetchMyHelpAndDispatches(studentId = '') {
    return await requestJson(`/api/v1/combat/help-requests/my?studentId=${encodeURIComponent(studentId)}`, { timeoutMs: 10000 });
  }

  async function fetchDispatchHandout(dispatchId) {
    return await requestJson(`/api/v1/combat/dispatch-handout/${encodeURIComponent(dispatchId)}`, { timeoutMs: 10000 });
  }

  async function downloadDispatchDocx(dispatchId, fileName = '面授攻坚讲义.docx') {
    return await downloadBinaryFile(`/api/v1/combat/dispatch-handout/${encodeURIComponent(dispatchId)}/docx`, {
      method: 'GET',
      fileName
    });
  }

  async function submitDispatchAcceptance(payload) {
    return await requestJson('/api/v1/combat/dispatch-acceptance/submit', {
      method: 'POST',
      timeoutMs: 12000,
      body: payload
    });
  }

  async function syncTargetScoreTier({ studentId = '', profileId = '', targetScoreTier = 400, targetScore, goalPlanning }) {
    return await requestJson('/api/v1/combat/target-tier', {
      method: 'POST',
      timeoutMs: 10000,
      body: { studentId, profileId, targetScoreTier, targetScore, goalPlanning }
    });
  }

  async function fetchRuminationStatus(studentId = '', studyMode = 'full_time') {
    return await requestJson(`/api/v1/combat/rumination/status?studentId=${encodeURIComponent(studentId)}&studyMode=${encodeURIComponent(studyMode)}`, { timeoutMs: 10000 });
  }

  async function completeRumination(payload) {
    return await requestJson('/api/v1/combat/rumination/complete', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  async function generateBattleReport(payload) {
    return await requestJson('/api/v1/combat/battle-report/generate', {
      method: 'POST',
      timeoutMs: 10000,
      body: payload
    });
  }

  function manualQuestion(action, data) {
    return requestJson('/api/v1/admin/ingest-commit?manual=' + encodeURIComponent(action), {
      method: 'POST', body: data, timeoutMs: 45000, cache: 'no-store'
    });
  }

  async function fetchAdminDispatchBoard(subjectKey = 'all', status = 'all', category = 'all') {
    const params = new URLSearchParams({ subjectKey, status, category });
    return requestJson(`/api/v1/combat/admin/dispatch-board?${params}`, { timeoutMs: 12000 });
  }

  async function createAdminDispatchHandout(payload) {
    return await requestJson('/api/v1/combat/admin/dispatch-handout', {
      method: 'POST',
      timeoutMs: 20000,
      body: payload
    });
  }

  function fetchAdminUsers(q = '', offset = 0) {
    const params = new URLSearchParams({ q, offset: String(offset) });
    return requestJson(`/api/v1/combat/admin/users?${params}`);
  }

  function updateAdminUser(payload) {
    return requestJson('/api/v1/combat/admin/users/update', { method: 'POST', body: payload });
  }

  function fetchAdminLessonBoard(studentId) {
    return requestJson(`/api/v1/combat/admin/lesson-board?${new URLSearchParams({ studentId })}`, { timeoutMs: 15000 });
  }

  function previewAdminLessonHandout(payload) {
    return requestJson('/api/v1/combat/admin/lesson-handout/preview', { method: 'POST', body: payload, timeoutMs: 20000 });
  }

  function completeAdminLesson(payload) {
    return requestJson('/api/v1/combat/admin/lesson-complete', { method: 'POST', body: payload, timeoutMs: 15000 });
  }

  async function downloadLessonDocument(path, payload, fileName) {
    const result = await downloadBinaryFile(path, { method: 'POST', body: payload, fileName });
    window.MingshiDownloads?.refreshList?.({ silent: true });
    return result;
  }

  function downloadAdminLessonDocx(payload, fileName = '面授讲义.docx') {
    return downloadLessonDocument('/api/v1/combat/admin/lesson-handout/docx', payload, fileName);
  }

  function downloadPlanLessonDocx(payload, fileName = '面授讲义.docx') {
    return downloadLessonDocument('/api/plan/lesson-handout/docx', payload, fileName);
  }

  function downloadFamilyReport(payload, fileName = '家长学情周报.docx') {
    return downloadLessonDocument('/api/v1/combat/family-report/docx', payload, fileName);
  }

  async function downloadSceneHandout(payload, fileName) {
    const result = await downloadBinaryFile('/api/v1/combat/scene-handout/docx', {
      method: 'POST',
      body: payload,
      fileName
    });
    window.MingshiDownloads?.refreshList?.({ silent: true });
    return result;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.MingshiV2Api = {
    getAccessCode,
    getRole,
    getSessionAuth,
    setSessionAuth,
    isLoggedIn,
    hasPremiumAccess,
    getArtLearningScope,
    login: credentials => authenticate('login', credentials),
    register: details => authenticate('register', details),
    verifyAdminAccessCode,
    restoreSessionAuth,
    logout,
    requestJson,
    openMembershipForError,
    downloadBinaryDocx: downloadBinaryFile,
    downloadBinaryFile,
    loadBootstrapCatalog,
    fetchNodeQuestions,
    verifyHandwriting,
    analyzeSchoolPaper,
    assembleTargetedExam,
    exportPrintableWord,
    printHtmlDocument,
    syncToCloudD1,
    submitTrainingResult,
    loadCloudSceneProfile,
    fetchGuestQuickTest,
    fetchGuestSampleHandout,
    downloadGuestSampleDocx,
    bindGuestProfile,
    fetchRecitationPack,
    fetchMemberStatus,
    redeemMemberCode,
    submitHelpRequest,
    fetchMyHelpAndDispatches,
    fetchDispatchHandout,
    downloadDispatchDocx,
    submitDispatchAcceptance,
    syncTargetScoreTier,
    fetchRuminationStatus,
    completeRumination,
    generateBattleReport,
    fetchAdminDispatchBoard,
    manualQuestion,
    createAdminDispatchHandout,
    downloadSceneHandout,
    fetchAdminUsers,
    updateAdminUser,
    fetchAdminLessonBoard,
    previewAdminLessonHandout,
    completeAdminLesson,
    downloadAdminLessonDocx,
    downloadPlanLessonDocx,
    downloadFamilyReport,
    escapeHtml
  };
})();
