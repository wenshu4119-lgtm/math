(function (global) {
  'use strict';

  const LEGACY_STORAGE_KEYS = ['edu_platform_ui_preview_v1'];

  const EXPORT_KINDS = Object.freeze([
    'growth',
    'attempts',
    'attempt',
    'packs',
    'pack',
    'assignment',
    'homeworks',
    'homework-sheet',
    'homework',
    'homework-feedback',
    'homework-summaries',
    'content',
    'knowledge',
    'uploads',
    'upload',
    'ocr-runs',
    'ocr-run',
    'roster',
    'papers',
    'paper',
    'paper-report',
    'paper-summaries',
    'admin-users',
    'admin-relationships',
    'admin-audit'
  ]);

  const EXPORT_PARAM_ORDER = Object.freeze({
    growth: ['studentId'],
    attempts: ['studentId'],
    attempt: ['id'],
    packs: ['studentId'],
    pack: ['id'],
    assignment: ['id'],
    homeworks: ['studentId'],
    'homework-sheet': ['id'],
    homework: ['id'],
    'homework-feedback': ['id'],
    'homework-summaries': ['studentId'],
    content: ['id'],
    knowledge: ['subject'],
    uploads: ['studentId'],
    upload: ['id'],
    'ocr-runs': ['uploadId'],
    'ocr-run': ['id'],
    roster: [],
    papers: ['studentId'],
    paper: ['id'],
    'paper-report': ['id'],
    'paper-summaries': ['studentId'],
    'admin-users': [],
    'admin-relationships': [],
    'admin-audit': []
  });

  const authState = {
    user: null,
    csrfToken: '',
    identityEpoch: 0
  };

  const authListeners = new Set();

  function clearLegacyPreviewStorage() {
    try {
      if (typeof global.localStorage !== 'undefined') {
        LEGACY_STORAGE_KEYS.forEach((key) => {
          global.localStorage.removeItem(key);
        });
      }
    } catch (_err) {
      // Ignore storage access errors under strict privacy contexts.
    }
  }

  function makeUuid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID().toLowerCase();
    }
    const bytes = new Uint8Array(16);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32)
    ].join('-');
  }

  function buildError(status, code, message, payload) {
    const err = new Error(message || code || 'Request failed');
    err.status = status;
    err.code = code || 'REQUEST_FAILED';
    err.payload = payload || null;
    return err;
  }

  function notifyAuthInvalidated(detail) {
    authListeners.forEach((listener) => {
      try {
        listener(detail);
      } catch (_err) {
        // Keep other listeners running.
      }
    });
  }

  function subscribeAuthInvalidated(listener) {
    authListeners.add(listener);
    return () => authListeners.delete(listener);
  }

  function invalidateAuth(reason, status) {
    authState.user = null;
    authState.csrfToken = '';
    authState.identityEpoch += 1;
    notifyAuthInvalidated({ reason, status, identityEpoch: authState.identityEpoch });
  }

  function getAuthState() {
    return {
      user: authState.user ? { ...authState.user } : null,
      csrfToken: authState.csrfToken,
      identityEpoch: authState.identityEpoch
    };
  }

  function encodeSegment(value) {
    return encodeURIComponent(String(value ?? ''));
  }

  function withQuery(basePath, params) {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  async function api(path, opts) {
    const options = opts || {};
    const url = path.startsWith('/api/v1') ? path : `/api/v1${path.startsWith('/') ? path : `/${path}`}`;
    const method = (options.method || 'GET').toUpperCase();
    const requestEpoch = authState.identityEpoch;
    const expectedActorId = options.expectedActorId !== undefined
      ? options.expectedActorId
      : (authState.user ? authState.user.id : null);

    const headers = new Headers(options.headers || {});
    headers.set('Accept', options.accept || 'application/json');

    let bodyToSend;
    if (options.rawBody !== undefined) {
      bodyToSend = options.rawBody;
      if (options.contentType && !headers.has('Content-Type')) {
        headers.set('Content-Type', options.contentType);
      }
    } else if (options.body !== undefined) {
      bodyToSend = JSON.stringify(options.body);
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
    }

    if (method !== 'GET' && method !== 'HEAD' && authState.csrfToken && !options.omitCsrf) {
      headers.set('X-CSRF-Token', authState.csrfToken);
    }

    let response;
    try {
      response = await global.fetch(url, {
        method,
        headers,
        body: bodyToSend,
        credentials: 'same-origin',
        cache: 'no-store'
      });
    } catch (networkErr) {
      throw buildError(0, 'NETWORK_ERROR', networkErr && networkErr.message ? networkErr.message : '网络请求失败，请检查服务是否在线', null);
    }

    const headerActorId = response.headers.get('X-Actor-Id');
    if (expectedActorId && headerActorId && headerActorId !== expectedActorId) {
      invalidateAuth('ACTOR_MISMATCH', response.status || 401);
      throw buildError(409, 'ACTOR_MISMATCH', '当前登录身份已变更，请重新确认账户', { expectedActorId, actualActorId: headerActorId });
    }

    if (!options.ignoreEpoch && requestEpoch !== authState.identityEpoch) {
      throw buildError(409, 'STALE_IDENTITY_EPOCH', '账户会话已切换，已丢弃过期响应', null);
    }

    if (options.responseType === 'blob') {
      if (!response.ok) {
        if (response.status === 401 && !options.allowUnauth) {
          invalidateAuth('UNAUTHORIZED', 401);
        }
        throw buildError(response.status, 'HTTP_ERROR', `请求失败 (${response.status})`, null);
      }
      return response.blob();
    }

    const rawText = await response.text();
    let payload = null;
    if (rawText) {
      try {
        payload = JSON.parse(rawText);
      } catch (_parseErr) {
        payload = { rawText };
      }
    }

    if (!response.ok) {
      const errObj = payload && typeof payload.error === 'object' ? payload.error : null;
      const code = (errObj && errObj.code) || (payload && payload.code) || (response.status === 409 ? 'VERSION_CONFLICT' : `HTTP_${response.status}`);
      const message = (errObj && errObj.message)
        || (typeof (payload && payload.error) === 'string' ? payload.error : '')
        || (payload && payload.message)
        || `请求失败 (${response.status})`;

      if (response.status === 401 && !options.allowUnauth) {
        invalidateAuth('UNAUTHORIZED', 401);
      }
      throw buildError(response.status, code, message, payload);
    }

    if (payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'data')) {
      return payload.data;
    }
    return payload;
  }

  async function getSession() {
    try {
      const data = await api('/auth/session', { allowUnauth: true, expectedActorId: null, ignoreEpoch: true });
      authState.user = data && data.user ? data.user : null;
      authState.csrfToken = data && data.csrfToken ? data.csrfToken : '';
      return data;
    } catch (err) {
      if (err.status === 401) {
        authState.user = null;
        authState.csrfToken = '';
        return { user: null, csrfToken: '', unauthenticated: true };
      }
      throw err;
    }
  }

  async function login(username, password) {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { username, password },
      allowUnauth: true,
      expectedActorId: null,
      ignoreEpoch: true,
      omitCsrf: true
    });
    authState.identityEpoch += 1;
    authState.user = data && data.user ? data.user : null;
    authState.csrfToken = data && data.csrfToken ? data.csrfToken : '';
    return data;
  }

  async function logout() {
    try {
      await api('/auth/logout', {
        method: 'POST',
        body: {},
        allowUnauth: true,
        ignoreEpoch: true
      });
    } finally {
      authState.user = null;
      authState.csrfToken = '';
      authState.identityEpoch += 1;
    }
  }

  async function changePassword(params) {
    const res = await api('/auth/password', {
      method: 'POST',
      body: {
        currentPassword: params.currentPassword,
        newPassword: params.newPassword
      }
    });
    authState.user = null;
    authState.csrfToken = '';
    authState.identityEpoch += 1;
    return res;
  }

  function getHealth() {
    return api('/health', { allowUnauth: true, expectedActorId: null, ignoreEpoch: true });
  }

  function getStudents() {
    return api('/students');
  }

  function getCapabilities() {
    return api('/capabilities', { allowUnauth: true, expectedActorId: null, ignoreEpoch: true });
  }

  function getKnowledge(subject) {
    return api(withQuery('/knowledge', { subject }));
  }

  function getReviewQueue() {
    return api('/content/review-queue');
  }

  function confirmContentReview(id, version) {
    return api(`/content/${encodeSegment(id)}/review`, {
      method: 'POST',
      body: { version, confirmed: true }
    });
  }

  function getLearningCycle(studentId, subject) {
    return api(withQuery(`/students/${encodeSegment(studentId)}/learning-cycle`, { subject }));
  }

  function getPackActivity(packId) {
    return api(`/packs/${encodeSegment(packId)}/activity`);
  }

  function listAttempts(studentId) {
    return api(withQuery('/attempts', { studentId }));
  }

  function createAttempt(params) {
    const body = {
      studentId: params.studentId,
      subject: params.subject,
      phase: params.phase
    };
    if (params.packId) {
      body.packId = params.packId;
    }
    if (Array.isArray(params.knowledgeIds) && params.knowledgeIds.length > 0) {
      body.knowledgeIds = params.knowledgeIds;
    }
    return api('/attempts', { method: 'POST', body });
  }

  function getAttempt(id) {
    return api(`/attempts/${encodeSegment(id)}`);
  }

  function submitAttempt(id, answers) {
    return api(`/attempts/${encodeSegment(id)}/submit`, {
      method: 'POST',
      body: { answers }
    });
  }

  function listPacks(studentId) {
    return api(withQuery('/packs', { studentId }));
  }

  function getPack(id) {
    return api(`/packs/${encodeSegment(id)}`);
  }

  function getPackWorksheet(id) {
    return api(`/packs/${encodeSegment(id)}/worksheet`);
  }

  function createPack(diagnosticId) {
    return api('/packs', {
      method: 'POST',
      body: { diagnosticId }
    });
  }

  function patchPack(id, params) {
    return api(`/packs/${encodeSegment(id)}`, {
      method: 'PATCH',
      body: {
        revision: params.revision,
        knowledgeIds: params.knowledgeIds,
        teacherNote: params.teacherNote ?? '',
        approve: Boolean(params.approve)
      }
    });
  }

  function getGrowth(studentId, opts) {
    const options = opts || {};
    return api(withQuery(`/students/${encodeSegment(studentId)}/growth`, {
      summary: options.summary ? 'true' : undefined
    }));
  }

  function getHomeworkCatalog(subject) {
    return api(withQuery('/homework-catalog', { subject }));
  }

  function getHomeworkSummaries(studentId) {
    return api(`/students/${encodeSegment(studentId)}/homework-summaries`);
  }

  function listHomeworks(studentId) {
    return api(withQuery('/homeworks', { studentId }));
  }

  function createHomework(params) {
    return api('/homeworks', {
      method: 'POST',
      body: {
        studentId: params.studentId,
        subject: params.subject,
        title: params.title,
        instructions: params.instructions ?? '',
        dueAt: params.dueAt ? params.dueAt : null,
        items: params.items || [],
        sourcePackId: params.sourcePackId || null,
        requestId: (params.requestId || makeUuid()).toLowerCase()
      }
    });
  }

  function getHomework(id) {
    return api(`/homeworks/${encodeSegment(id)}`);
  }

  function getHomeworkSheet(id) {
    return api(`/homeworks/${encodeSegment(id)}/sheet`);
  }

  function getHomeworkFeedback(id) {
    return api(`/homeworks/${encodeSegment(id)}/feedback`);
  }

  function patchHomework(id, params) {
    return api(`/homeworks/${encodeSegment(id)}`, {
      method: 'PATCH',
      body: {
        revision: params.revision,
        title: params.title,
        instructions: params.instructions ?? '',
        dueAt: params.dueAt ? params.dueAt : null,
        items: params.items || [],
        sourcePackId: params.sourcePackId || null
      }
    });
  }

  function publishHomework(id, revision) {
    return api(`/homeworks/${encodeSegment(id)}/publish`, {
      method: 'POST',
      body: { revision, confirmed: true }
    });
  }

  function submitHomework(id, params) {
    return api(`/homeworks/${encodeSegment(id)}/submit`, {
      method: 'POST',
      body: {
        revision: params.revision,
        requestId: (params.requestId || makeUuid()).toLowerCase(),
        answers: params.answers || []
      }
    });
  }

  function gradeHomework(id, params) {
    return api(`/homeworks/${encodeSegment(id)}/grade`, {
      method: 'POST',
      body: {
        revision: params.revision,
        requestId: (params.requestId || makeUuid()).toLowerCase(),
        marks: params.marks || [],
        feedback: params.feedback ?? '',
        familySummary: params.familySummary ?? '',
        paperId: params.paperId || null,
        confirmed: params.confirmed !== false
      }
    });
  }

  function getPaperSummaries(studentId) {
    return api(`/students/${encodeSegment(studentId)}/paper-summaries`);
  }

  function listPapers(studentId) {
    return api(withQuery('/papers', { studentId }));
  }

  function getPaper(id) {
    return api(`/papers/${encodeSegment(id)}`);
  }

  function getPaperReport(id) {
    return api(`/papers/${encodeSegment(id)}/report`);
  }

  function createPaper(params) {
    return api('/papers', {
      method: 'POST',
      body: {
        studentId: params.studentId,
        subject: params.subject,
        title: params.title,
        kind: params.kind,
        requestId: (params.requestId || makeUuid()).toLowerCase(),
        uploadId: params.uploadId || null,
        ocrRunId: params.ocrRunId || null
      }
    });
  }

  function patchPaper(id, params) {
    return api(`/papers/${encodeSegment(id)}`, {
      method: 'PATCH',
      body: {
        revision: params.revision,
        title: params.title,
        items: params.items || []
      }
    });
  }

  function confirmPaper(id, revision) {
    return api(`/papers/${encodeSegment(id)}/confirm`, {
      method: 'POST',
      body: { revision, confirmed: true }
    });
  }

  function listUploads(studentId) {
    return api(withQuery('/uploads', { studentId }));
  }

  function getUpload(id) {
    return api(`/uploads/${encodeSegment(id)}`);
  }

  function getUploadImageUrl(id) {
    return `/api/v1/uploads/${encodeSegment(id)}/image`;
  }

  function uploadImage(studentId, rawBody, contentType) {
    return api(withQuery('/uploads', { studentId }), {
      method: 'POST',
      rawBody,
      contentType: contentType || 'image/png'
    });
  }

  function reviewUpload(id, params) {
    return api(`/uploads/${encodeSegment(id)}/review`, {
      method: 'PATCH',
      body: {
        revision: params.revision,
        text: params.text ?? '',
        confirmed: params.confirmed !== false
      }
    });
  }

  function deleteUpload(id) {
    return api(`/uploads/${encodeSegment(id)}`, {
      method: 'DELETE'
    });
  }

  function listOcrRuns(uploadId) {
    return api(`/uploads/${encodeSegment(uploadId)}/ocr-runs`);
  }

  function recognizeUpload(uploadId, params) {
    const options = params || {};
    return api(`/uploads/${encodeSegment(uploadId)}/recognize`, {
      method: 'POST',
      body: {
        requestId: (options.requestId || makeUuid()).toLowerCase(),
        language: options.language || 'chi_sim+eng'
      }
    });
  }

  function getOcrRun(id) {
    return api(`/ocr-runs/${encodeSegment(id)}`);
  }

  function reviewOcrRun(id, params) {
    return api(`/ocr-runs/${encodeSegment(id)}/review`, {
      method: 'PATCH',
      body: {
        revision: params.revision,
        text: params.text ?? '',
        confirmed: params.confirmed !== false
      }
    });
  }

  function listAdminUsers() {
    return api('/admin/users');
  }

  function createAdminUser(body) {
    return api('/admin/users', {
      method: 'POST',
      body: {
        username: body.username,
        displayName: body.displayName,
        role: body.role
      }
    });
  }

  function toggleAdminUser(id, active) {
    return api(`/admin/users/${encodeSegment(id)}`, {
      method: 'PATCH',
      body: { active: Boolean(active) }
    });
  }

  function listAdminRelationships() {
    return api('/admin/relationships');
  }

  function createAdminRelationship(body) {
    return api('/admin/relationships', {
      method: 'POST',
      body: {
        adultId: body.adultId,
        studentId: body.studentId
      }
    });
  }

  function deleteAdminRelationship(id) {
    return api(`/admin/relationships/${encodeSegment(id)}`, { method: 'DELETE' });
  }

  function listAdminAudit() {
    return api('/admin/audit');
  }

  function exportUrl(kind, params) {
    if (!EXPORT_KINDS.includes(kind)) {
      throw new Error(`Unsupported export kind: ${kind}`);
    }
    const query = new URLSearchParams();
    query.set('kind', kind);
    const paramNames = EXPORT_PARAM_ORDER[kind] || [];
    const input = params || {};
    paramNames.forEach((key) => {
      if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
        query.set(key, String(input[key]));
      }
    });
    return `/print.html?${query.toString()}`;
  }

  function safeCsvCell(value) {
    let text = value === undefined || value === null ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }
    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }

  function triggerBlobDownload(filename, blob) {
    const url = global.URL.createObjectURL(blob);
    const link = global.document.createElement('a');
    link.href = url;
    link.download = filename;
    global.document.body.appendChild(link);
    link.click();
    link.remove();
    global.setTimeout(() => global.URL.revokeObjectURL(url), 1000);
  }

  function downloadCsv(filename, rows) {
    const lines = (rows || []).map((row) => (Array.isArray(row) ? row.map(safeCsvCell).join(',') : ''));
    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(filename, blob);
  }

  function downloadJson(filename, data) {
    const jsonText = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(filename, blob);
  }

  function subjectLabel(subject) {
    if (subject === 'math') return '数学';
    if (subject === 'english') return '英语';
    return subject || '未指定学科';
  }

  function phaseLabel(phase) {
    if (phase === 'diagnostic') return '诊断测评';
    if (phase === 'practice') return '专项练习';
    if (phase === 'retest') return '阶段复测';
    return phase || '未知阶段';
  }

  function roleLabel(role) {
    if (role === 'student') return '学生';
    if (role === 'teacher') return '教师';
    if (role === 'parent') return '家长';
    if (role === 'admin') return '管理员';
    return role || '访客';
  }

  function formatTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
  }

  function scopeDescription(scope) {
    if (!scope || typeof scope !== 'object') {
      return '未声明范围（不跨范围比较）';
    }
    const modeNames = {
      subject_examples: '学科示例诊断范围',
      selected_topics: '定向自选范围',
      pack_topics: '学习包关联范围',
      legacy: '历史范围（不跨范围比较）'
    };
    const modeLabel = modeNames[scope.mode] || scope.mode || '标准范围';
    const topics = Array.isArray(scope.topics) ? scope.topics : [];
    return topics.length > 0 ? `${modeLabel}（${topics.length} 个知识点）` : modeLabel;
  }

  function formatScoreObj(score) {
    if (!score || typeof score !== 'object') return '—';
    const earned = score.earned ?? 0;
    const max = score.max ?? 0;
    const percent = score.percent !== undefined && score.percent !== null ? `${score.percent}%` : '—';
    return `${earned} / ${max}（${percent}）`;
  }

  function learningCycleStatus(cycle) {
    const data = cycle || {};
    const diag = data.diagnostic || null;
    const pack = data.pack || null;
    const practice = data.practice || null;
    const retest = data.retest || null;

    const diagSubmitted = Boolean(diag && diag.status === 'submitted');
    const packReady = Boolean(pack && ['approved', 'in_progress', 'completed'].includes(pack.status));
    const practiceSubmitted = Boolean(practice && practice.status === 'submitted');
    const retestSubmitted = Boolean(retest && retest.status === 'submitted');

    let nextAction = 'diagnostic';
    let summary = '先完成第 1 步诊断测评，定位本阶段薄弱知识点。';
    if (diag && diag.status === 'open') {
      nextAction = 'resume_diagnostic';
      summary = '第 1 步诊断测评进行中，请继续作答并提交。';
    } else if (diagSubmitted && !pack) {
      nextAction = 'create_pack';
      summary = '诊断已提交，请先生成学习包进入第 2 步训练。';
    } else if (pack && !packReady) {
      nextAction = 'wait_pack_approval';
      summary = '学习包待教师审核确认（draft），审核前仅展示说明，不可正式开展闭环练习。';
    } else if (packReady && (!practice || practice.status !== 'submitted')) {
      nextAction = 'practice';
      summary = '学习包已审阅通过，请推进第 2 步专项练习并保留做题痕迹。';
    } else if (practiceSubmitted && (!retest || retest.status !== 'submitted')) {
      nextAction = 'retest';
      summary = '专项练习已提交，可进行第 3 步同范围复测以验证变化。';
    } else if (retestSubmitted) {
      nextAction = 'growth';
      summary = '本轮三步闭环已提交完成，请核对复测与诊断证据。';
    }

    return {
      diagnostic: diag,
      pack,
      practice,
      retest,
      diagSubmitted,
      packReady,
      practiceSubmitted,
      retestSubmitted,
      nextAction,
      summary
    };
  }

  global.EduPlatform = global.EduPlatform || {};
  global.EduPlatform.LiveService = Object.freeze({
    EXPORT_KINDS,
    clearLegacyPreviewStorage,
    makeUuid,
    subscribeAuthInvalidated,
    getAuthState,
    api,
    getSession,
    login,
    logout,
    changePassword,
    getHealth,
    getStudents,
    getCapabilities,
    getKnowledge,
    getReviewQueue,
    confirmContentReview,
    getLearningCycle,
    getPackActivity,
    listAttempts,
    createAttempt,
    getAttempt,
    submitAttempt,
    listPacks,
    getPack,
    getPackWorksheet,
    createPack,
    patchPack,
    getGrowth,
    getHomeworkCatalog,
    getHomeworkSummaries,
    listHomeworks,
    createHomework,
    getHomework,
    getHomeworkSheet,
    getHomeworkFeedback,
    patchHomework,
    publishHomework,
    submitHomework,
    gradeHomework,
    getPaperSummaries,
    listPapers,
    getPaper,
    getPaperReport,
    createPaper,
    patchPaper,
    confirmPaper,
    listUploads,
    getUpload,
    getUploadImageUrl,
    uploadImage,
    reviewUpload,
    deleteUpload,
    listOcrRuns,
    recognizeUpload,
    getOcrRun,
    reviewOcrRun,
    listAdminUsers,
    createAdminUser,
    toggleAdminUser,
    listAdminRelationships,
    createAdminRelationship,
    deleteAdminRelationship,
    listAdminAudit,
    exportUrl,
    safeCsvCell,
    downloadCsv,
    downloadJson,
    subjectLabel,
    phaseLabel,
    roleLabel,
    formatTime,
    scopeDescription,
    formatScoreObj,
    learningCycleStatus
  });
})(window);
