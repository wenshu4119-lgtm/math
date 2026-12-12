(() => {
  'use strict';

  const source = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
  const delimiters = /\$\$|\\\(|\\\[|\$[^$\n]+\$/;
  let renderer;

  // KaTeX may arrive after the article, the local reader or the web font.
  // Only overflowing blocks enter the tab order.
  if (typeof ResizeObserver === 'function' && typeof MutationObserver === 'function') {
    const selector = '.katex-display';
    function measure(block) {
      if (!block.isConnected) return;
      const wide = block.clientWidth > 0 && block.scrollWidth > block.clientWidth + 2;
      if (wide && !block.hasAttribute('data-pan')) {
        block.dataset.pan = '';
        if (!block.hasAttribute('tabindex')) {
          block.tabIndex = 0;
          block.dataset.panFocus = '';
        }
      } else if (!wide && block.hasAttribute('data-pan')) {
        delete block.dataset.pan;
        if ('panFocus' in block.dataset) {
          block.removeAttribute('tabindex');
          delete block.dataset.panFocus;
        }
      }
    }
    const sizes = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const block = target.closest(selector);
        if (block) measure(block);
      }
    });
    function visit(node, added) {
      if (node.nodeType !== 1) return;
      const blocks = node.matches(selector) ? [node] : node.querySelectorAll(selector);
      for (const block of blocks) {
        for (const part of [block, block.firstElementChild]) {
          if (part) added ? sizes.observe(part) : sizes.unobserve(part);
        }
      }
    }
    const changes = new MutationObserver(records => {
      for (const record of records) {
        record.removedNodes.forEach(node => visit(node, false));
        record.addedNodes.forEach(node => visit(node, true));
      }
    });
    changes.observe(document.documentElement, { childList: true, subtree: true });
    visit(document.documentElement, true);
  }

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

