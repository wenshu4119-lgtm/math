// Only the regular versioned application is eligible. Local development,
// incomplete builds and unexpected markup retain the ordinary entry point.
export function deferSignedOutModules(html, {noCookie=false}={}) {
  if (!html.includes('data-workspace-packs="1"') || html.includes('id="workspace-after-auth"')) return html;
  const start = html.indexOf('<script src="/public/js/wyj-home.js?v=sha256-');
  const end = html.indexOf('<script src="/frontend/main.js?v=sha256-');
  if (start < 0 || end <= start) return html;
  const body = html.slice(start, end);
  const script = /<script src="\/(?:public|frontend)\/[\w./-]+\.js\?v=sha256-[a-f0-9]{20}" defer><\/script>/g;
  // Do not relocate inline code, forms, stylesheets or modules. A change to
  // the document shape should fail open to the regular, fully loaded UI.
  if (!body.includes('/frontend/modules/module-knowledge.js?') ||
      !body.includes('/frontend/components/student-handouts.js?') ||
      body.replace(script, '').replace(/<!--[\s\S]*?-->/g, '').trim()) return html;
  const entry = noCookie ? '<template id="workspace-after-auth" data-no-session>' : '<template id="workspace-after-auth">';
  return html.slice(0, start) + entry + body + '</template>\n  ' + html.slice(end);
}
