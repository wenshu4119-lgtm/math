// Keep the deadline active until the response body is read. Never replay a write automatically.
(() => {
  'use strict';
  async function fetchJson(url, options = {}, timeoutMs = 20000) {
    const controller = new AbortController();
    const stop = () => controller.abort();
    const signal = options.signal;
    if (signal?.aborted) stop();
    else signal?.addEventListener('abort', stop, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; stop(); }, timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      let data;
      try {
        data = await response.json();
      } catch (error) {
        if (controller.signal.aborted || response.ok) throw error;
        data = {};
      }
      if (!data || typeof data !== 'object') throw new SyntaxError();
      return { response, data };
    } catch (error) {
      if (signal?.aborted) throw error;
      if (timedOut) throw Object.assign(new Error('请求超时，已保留当前输入，请重试。'), { code: 'request_timeout' });
      throw Object.assign(new Error('网络连接中断或返回内容不完整，请重试。'), { code: 'request_failed' });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
    }
  }
  window.MrxuRequest = { fetchJson };
})();
