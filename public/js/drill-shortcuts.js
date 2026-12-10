(() => {
  'use strict';

  const bindings = new WeakMap();
  const editable = 'input:not([type="radio"]):not([type="checkbox"]):not([type="button"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';
  const hint = `<p class="drill-key-hint" aria-hidden="true"><kbd>1–4 / A–D</kbd> 选答案 · <kbd>Enter</kbd> 提交 · <kbd>Space</kbd> 展开解析 · <kbd>→</kbd> 下一题</p>`;

  function mount(root, controls) {
    const host = root.closest('dialog') || root;
    const previous = bindings.get(host);
    bindings.set(host, { root, controls, index: previous?.index ?? 0 });
  }

  function activeBinding(target) {
    if (!target?.closest) return;
    const dialog = target.closest('dialog');
    if (dialog) return bindings.get(dialog);
    for (let element = target; element; element = element.parentElement) {
      if (bindings.has(element)) return bindings.get(element);
    }
  }

  function getCards(binding) {
    return [...binding.root.querySelectorAll(binding.controls.cards)];
  }

  function setActive(binding, card, cards) {
    binding.index = cards.indexOf(card);
    for (const item of cards) item.toggleAttribute('data-drill-current', item === card);
  }

  function jump(card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  document.addEventListener('focusin', event => {
    const binding = activeBinding(event.target);
    if (!binding) return;
    const cards = getCards(binding);
    const card = event.target.closest(binding.controls.cards);
    if (cards.includes(card)) setActive(binding, card, cards);
  });

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
      || event.target.closest?.(editable) || document.fullscreenElement) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest?.('a, summary, button')?.matches(':focus-visible')
      && !event.target.closest('[data-drill-option], [data-drill-default]')) return;
    const binding = activeBinding(event.target);
    if (!binding) return;
    const cards = getCards(binding);
    const card = cards[binding.index] || cards[0];
    if (!card) return;
    const controls = binding.controls;
    const key = event.key.toUpperCase();
    const answer = /^[1-4]$/.test(key) ? 'ABCD'[Number(key) - 1] : /^[A-D]$/.test(key) ? key : '';
    const option = answer ? card.querySelector(`[data-drill-option="${answer}"]`) : null;
    if (option?.matches(':enabled')) {
      event.preventDefault();
      option.click();
      if (!card.isConnected) getCards(binding)[binding.index]?.focus({ preventScroll: true });
    } else if (event.key === 'Enter' && controls.submit?.(card)) {
      event.preventDefault();
    } else if ((event.key === ' ' || event.code === 'Space') && controls.explain?.(card)) {
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      const next = cards[cards.indexOf(card) + 1];
      if (next) {
        event.preventDefault();
        setActive(binding, next, cards);
        jump(next);
      } else if (controls.next?.(card)) event.preventDefault();
    }
  });

  window.MingshiDrillShortcuts = { mount, hint };
})();
