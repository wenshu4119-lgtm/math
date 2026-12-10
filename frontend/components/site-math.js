(() => {
  'use strict';

  const source = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
  const delimiters = /\$\$|\\\(|\\\[|\$[^$\n]+\$/;
  let renderer;

  function load(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = source + path;
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', () => {
        script.remove();
        reject(new Error('KaTeX unavailable'));
      }, { once: true });
      document.head.append(script);
    });
  }

  function loadRenderer() {
    renderer ||= (window.katex ? Promise.resolve() : load('katex.min.js'))
      .then(() => load('contrib/auto-render.min.js'))
      .then(() => window.renderMathInElement)
      .catch(error => {
        renderer = null;
        throw error;
      });
    return renderer;
  }

  window.renderMathInElement ||= (element, options) => {
    if (!element || !delimiters.test(element.textContent || '')) return;
    void loadRenderer().then(render => {
      if (element.isConnected && typeof render === 'function') render(element, options);
    }).catch(() => { /* Keep the source formula readable if the CDN is unavailable. */ });
  };
})();

