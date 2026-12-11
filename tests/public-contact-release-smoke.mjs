import assert from 'node:assert/strict';

const websites = ['https://mrxu.uk/', 'https://art.mrxu.uk/'];
const contact = /武汉百步亭[\s\S]{0,1050}?href="tel:18986280310" data-contact-phone[\s\S]{0,1050}?许老师，18986280310（微信同号）/u;
const contactScript = /<script src="(\/public\/js\/site-contact\.js\?v=sha256-[0-9a-f]+)" defer>/u;

for (const website of websites) {
  const htmlResponse = await fetch(website, { signal: AbortSignal.timeout(15_000) });
  assert.equal(htmlResponse.status, 200, `${website} front door`);
  assert.equal(htmlResponse.url, website, `${website} unexpectedly redirected`);
  const html = await htmlResponse.text();
  assert.ok(contact.test(html), `${website} contact title, label or telephone link missing`);
  assert.ok(/data-contact-toast role="status"/u.test(html), `${website} has no copy status`);

  if (new URL(website).hostname === 'art.mrxu.uk') {
    assert.ok(/<title>艺考生文化课消灯过关<\/title>/u.test(html), `${website} guest front door missing`);
    assert.ok(/href="\/admissions#trial"[\s\S]*?单项免费体验/u.test(html), `${website} single-item trial link missing`);
    for (const pathname of ['/frontend/services/api-bridge.js', '/frontend/components/art-study-cycle.js', '/frontend/components/student-today.js']) {
      const asset = await fetch(new URL(pathname, website), { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
      assert.equal(asset.status, 200, `${website} guest script must be served on the same origin: ${pathname}`);
      await asset.body?.cancel();
    }
  }

  const script = html.match(contactScript)?.[1];
  assert.ok(script, `${website} has no versioned copy script`);
  const scriptResponse = await fetch(new URL(script, website), { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
  assert.equal(scriptResponse.status, 200, `${website} copy script`);
  assert.match(scriptResponse.headers.get('content-type') || '', /javascript/u, `${website} copy script content type`);
  await scriptResponse.body?.cancel();
  console.log(`${website} contact OK`);
}
