(() => {
  'use strict';

  const fallback = '当前浏览器暂不支持网页语音，请点键盘麦克风口述';
  const messages = {
    'not-allowed': '请允许浏览器使用麦克风，或改用键盘麦克风口述。',
    'service-not-allowed': '浏览器未允许本机识别，请检查权限或改用键盘麦克风。',
    'audio-capture': '未找到可用麦克风，请检查设备和权限。',
    'no-speech': '没有听清，请靠近麦克风重试，或改用键盘麦克风。',
    network: '语音服务连接失败，请改用键盘麦克风口述。',
    'language-not-supported': '本机暂不支持中文识别，请点键盘麦克风口述。'
  };
  const retry = '语音录入未能启动，请重试或改用键盘麦克风。';
  const lang = 'zh-CN';
  let active = null;

  function finish(session, message = '', stop = true) {
    if (!session || session !== active) return;
    active = null;
    const { recognition, button, note } = session;
    clearTimeout(session.timeout);
    recognition.onstart = recognition.onresult = recognition.onend = recognition.onerror = null;
    button.textContent = '语音录入';
    button.setAttribute('aria-pressed', 'false');
    note.textContent = message;
    if (stop) {
      try { recognition.stop(); }
      catch { try { recognition.abort(); } catch { /* Already closed. */ } }
    }
  }

  function writeResult(session, event) {
    if (active !== session) return;
    const { dialog, field, prefix } = session;
    if (!dialog.open || !field.isConnected || field.disabled || field.value !== session.lastValue) {
      finish(session);
      return;
    }
    clearTimeout(session.timeout);
    // The Web Speech results list is cumulative. A final result replaces its
    // interim hypothesis, never the text already present at the first click.
    const speech = Array.from(event.results, part => part[0]?.transcript || '').join('');
    const room = field.maxLength < 0 ? Infinity : field.maxLength - prefix.length;
    const suffix = speech.slice(0, room).replace(/[\uD800-\uDBFF]$/, '');
    if (prefix + suffix !== session.lastValue) {
      field.setRangeText(suffix, prefix.length, field.value.length, 'end');
      session.lastValue = field.value;
      field.scrollTop = field.scrollHeight;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (speech.length >= room) finish(session, '已到字数上限，录入已停止，请核对答案。');
  }

  function configure(recognition) {
    // Some implementations send audio to a remote service by default.
    // Test the native capability BEFORE assignment to avoid creating an expando.
    if (!('processLocally' in recognition)) return false;
    recognition.processLocally = true;
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    return recognition.processLocally === true;
  }

  function mount(dialog) {
    const fields = dialog.querySelectorAll('textarea[data-voice-answer]');
    if (!fields.length) return;
    let Recognition, first;
    try {
      Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (Recognition) {
        const probe = new Recognition();
        if (configure(probe)) first = probe;
      }
    } catch { /* Some embedded browsers expose a blocked constructor. */ }
    if (!first) {
      for (const row of new Set([...fields].map(field => field.closest('.art-quiz-item')))) {
        const hint = row.querySelector('.art-quiz-voice-hint') || document.createElement('small');
        hint.className = 'art-quiz-voice-hint';
        hint.textContent = fallback;
        if (!hint.isConnected) row.querySelector('[data-voice-answer]').before(hint);
      }
      return;
    }

    const events = new AbortController();
    const options = { signal: events.signal };
    function stop() {
      if (active?.dialog === dialog) finish(active);
    }
    function toggle(field, button, note) {
      const same = active?.field === field;
      finish(active);
      if (same || !dialog.open || field.hidden || field.matches(':disabled')) return;
      if (field.maxLength >= 0 && field.value.length >= field.maxLength) {
        note.textContent = '已到字数上限，请先修改答案。';
        return;
      }
      let session;
      try {
        const recognition = first || new Recognition();
        first = null;
        if (!configure(recognition)) { note.textContent = fallback; return; }
        const prefix = field.value;
        session = { dialog, field, button, note, recognition, prefix, lastValue: prefix };
        active = session;
        button.textContent = '停止录入';
        button.setAttribute('aria-pressed', 'true');
        note.textContent = '正在开启麦克风…';
        session.timeout = setTimeout(() => finish(session, '麦克风未启动，请检查权限或改用键盘麦克风。'), 15000);
        recognition.onstart = () => {
          if (active !== session) return;
          clearTimeout(session.timeout);
          note.textContent = '录入中 · 本机识别';
        };
        recognition.onresult = event => writeResult(session, event);
        recognition.onerror = event => finish(session, messages[event.error] || retry);
        recognition.onend = () => finish(session, '', false);
        recognition.start();
      } catch (error) {
        const msg = error.name === 'NotAllowedError' ? messages['not-allowed'] : retry;
        if (session) finish(session, msg, false);
        else note.textContent = msg;
      }
    }

    fields.forEach((field, index) => {
      const bar = document.createElement('span');
      bar.className = 'art-voice-bar';
      bar.hidden = field.hidden;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v2-btn v2-btn-sm';
      button.dataset.voiceInput = '';
      button.textContent = '语音录入';
      button.setAttribute('aria-pressed', 'false');
      field.id ||= 'art-voice-answer-' + index;
      button.setAttribute('aria-controls', field.id);
      const note = document.createElement('small');
      note.setAttribute('role', 'status');
      bar.append(button, note);
      field.before(bar);
      button.addEventListener('click', event => {
        event.stopPropagation();
        toggle(field, button, note);
      }, options);
    });
    function changedTarget(event) {
      if (active && event.target !== active.field && !active.button.contains(event.target)) stop();
    }
    dialog.addEventListener('focusin', changedTarget, options);
    dialog.addEventListener('pointerdown', changedTarget, options);
    dialog.addEventListener('beforeinput', stop, options);
    dialog.addEventListener('input', event => {
      if (active && (event.target !== active.field || active.field.value !== active.lastValue)) stop();
    }, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, options);
    window.addEventListener('pagehide', stop, options);
    return { stop, destroy() { stop(); events.abort(); } };
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.VoiceInput = { mount };
})();
