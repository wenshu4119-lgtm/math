// Move the existing controls without cloning their IDs, listeners or state.
(() => {
  const header = document.querySelector('header[data-compact-at]');
  const controls = header?.querySelector('[data-secondary-row]');
  if (!controls || document.documentElement.dataset.enrollmentView === 'diagnosis') return;
  const anchor = document.createComment('secondary navigation');
  controls.before(anchor);
  const compact = matchMedia('(max-width: ' + header.dataset.compactAt + ')');
  function positionControls() {
    const focus = controls.contains(document.activeElement) && document.activeElement;
    if (compact.matches) header.after(controls);
    else anchor.after(controls);
    if (focus) focus.focus({ preventScroll: true });
  }
  compact.addEventListener('change', positionControls);
  positionControls();
})();
