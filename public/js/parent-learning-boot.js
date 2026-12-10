(() => {
  'use strict';
  const url = new URL(window.location.href);
  const codes = url.searchParams.getAll('code');
  const linkCode = codes.length === 1 ? codes[0].trim().toUpperCase() : '';
  if (codes.length) {
    url.searchParams.delete('code');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }
  const root = document.getElementById('parentStudyRoot');
  const reports = window.MingshiV2Components?.ParentStudyReport;
  if (root && reports) reports.mount(root, { compact: true, ...(codes.length ? { linkCode } : {}) });
})();
