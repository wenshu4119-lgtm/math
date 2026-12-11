(() => {
  const toast = document.querySelector('[data-contact-toast]');
  const touchDevice = matchMedia('(hover: none) and (pointer: coarse)');
  let hideToast;

  function copySelection(number) {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.className = 'contact-clipboard';
    field.value = number;
    field.readOnly = true;
    field.tabIndex = -1;
    document.body.append(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previousFocus?.focus({ preventScroll: true });
    }
  }

  async function copyNumber(number, dial) {
    // On touch devices, try to finish copying before the native dialer takes focus.
    if (dial && copySelection(number)) return true;
    try {
      await navigator.clipboard.writeText(number);
      return true;
    } catch {
      return !dial && copySelection(number);
    }
  }

  for (const link of document.querySelectorAll('a[data-contact-phone]')) {
    link.addEventListener('click', async event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const dial = event.pointerType === 'touch' || touchDevice.matches;
      if (!dial) event.preventDefault();
      const number = link.getAttribute('href').slice('tel:'.length);
      const copied = await copyNumber(number, dial);
      toast.textContent = copied
        ? `已复制号码 ${number}，可打开微信添加`
        : `无法自动复制，请手动复制号码 ${number}`;
      clearTimeout(hideToast);
      hideToast = setTimeout(() => { toast.textContent = ''; }, 4000);
    });
  }
})();
