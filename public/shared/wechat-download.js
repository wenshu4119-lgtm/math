(() => {
  'use strict';

  const FILE = /\.(?:docx?|pdf)$/i;
  const DOCUMENT_PATH = /(?:^\/api\/public\/enrollment\/handout\/?$|^\/api\/v1\/downloads\/file\/|(?:^|\/|-)docx(?:\/|$))/i;
  const MESSAGE = '微信内置浏览器暂不支持直接保存文档，请点击右上角 ··· 选择「在默认浏览器中打开」即可一键保存打印';
  if (!/MicroMessenger/i.test(navigator.userAgent)) return;

  let dialog;
  function createDialog() {
    const element = document.createElement('dialog');
    element.className = 'wechat-doc-download';
    element.setAttribute('aria-labelledby', 'wechat-document-title');
    element.innerHTML = '<div class="wechat-doc-illustration" aria-hidden="true"><span>···</span><b>↗</b></div>' +
      '<h2 id="wechat-document-title">在默认浏览器中保存文档</h2>' +
      '<p>' + MESSAGE + '</p>' +
      '<ol><li><span>···</span> 打开右上角菜单</li><li><span>↗</span> 选择「在默认浏览器中打开」</li></ol>' +
      '<form method="dialog"><button type="submit" autofocus>我知道了</button></form>';
    document.body.append(element);
    return element;
  }

  function block() {
    if (!dialog) dialog = createDialog();
    if (!dialog.open) dialog.showModal();
    return true;
  }

  function isDocumentLink(link) {
    if (link.hasAttribute('data-document-download') || FILE.test(link.getAttribute('download') || '')) return true;
    try {
      const url = new URL(link.href, location.href);
      return FILE.test(url.pathname) || DOCUMENT_PATH.test(url.pathname) || /^(?:docx?|pdf)$/i.test(url.searchParams.get('format') || '');
    } catch {
      return false;
    }
  }

  document.addEventListener('click', event => {
    const control = event.target.closest?.('a[href], button[data-document-download]');
    if (!control || control.disabled || !isDocumentLink(control)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    block();
  }, true);
  window.MingshiWechatDownload = { block };
})();
