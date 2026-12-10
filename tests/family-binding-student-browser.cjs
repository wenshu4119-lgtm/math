const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath:process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true });
    const requests = [];
    const errors = [];
    page.on('request',request=>requests.push(request.url()));
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://fixture.example/student', route=>route.fulfill({
      contentType:'text/html; charset=utf-8',
      body:'<!doctype html><html lang="zh-CN"><meta name="viewport" content="width=device-width, initial-scale=1"><main></main></html>'
    }));
    await page.route('https://fixture.example/public/membership/qrcode.js', route=>route.fulfill({
      contentType:'text/javascript; charset=utf-8', path:resolve(__dirname,'../public/membership/qrcode.js')
    }));
    await page.goto('https://fixture.example/student');
    await page.evaluate(()=>{
      window.MingshiV2Api = {
        requestJson:async path=>path === '/api/student/bind-code' ? { familyBindCode:'P83921' } : {},
        hasPremiumAccess:()=>true,
        escapeHtml:value=>String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
      };
      window.MingshiV2App = { scenes:{}, getSession:()=>({ accountId:'fixture',role:'student' }) };
      window.MingshiV2Store = {
        todayShanghaiIso:()=> '2026-12-10', getStageOverviewStats:()=>({ gray:0,lockedGray:0,red:0,yellow:0,green:0 }),
        isRuminationRequiredNow:()=>false, getAllNodesForStage:()=>[], getSubjectsForStage:()=>[]
      };
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{ window.studentCopied=value; }}});
    });
    await page.addStyleTag({ path:resolve(__dirname,'../frontend/styles/role-accounts.css') });
    await page.addStyleTag({ path:resolve(__dirname,'../frontend/styles/family-binding.css') });
    await page.addScriptTag({ path:resolve(__dirname,'../frontend/components/family-binding.js') });
    await page.addScriptTag({ path:resolve(__dirname,'../frontend/modules/module-student-dashboard.js') });
    await page.evaluate(()=>MingshiV2Modules.ModuleStudentDashboard.render(document.querySelector('main'),{
      studentId:'fixture',stage:'art_culture'
    }));
    const entry = page.getByRole('button',{name:'查看家庭绑定码'});
    await entry.click();
    const dialog = page.getByRole('dialog',{name:'家庭绑定码'});
    await dialog.getByText('P83921',{exact:true}).waitFor();
    const link = 'https://mrxu.uk/parent?code=P83921';
    assert.equal(await dialog.getByRole('link',{name:link}).getAttribute('href'),link);
    const qr = dialog.getByRole('img',{name:'家长战报二维码'});
    await qr.waitFor();
    assert.ok((await qr.locator('path').getAttribute('d')).length > 1_000);
    if (process.env.FAMILY_QR_SCREENSHOT) await qr.screenshot({ path:process.env.FAMILY_QR_SCREENSHOT });
    await dialog.getByRole('button',{name:'复制家长链接'}).click();
    assert.equal(await page.evaluate(()=>window.studentCopied),link);
    await dialog.getByRole('button',{name:'复制绑定码'}).click();
    assert.equal(await page.evaluate(()=>window.studentCopied),'P83921');
    await dialog.getByRole('button',{name:'关闭'}).click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(requests.filter(url=>!url.startsWith('https://fixture.example/')),[]);
    assert.deepEqual(errors,[]);
    console.log('Student header, family code, local QR and copy actions passed.');
  } finally { await browser.close(); }
}

main().catch(error=>{ console.error(error); process.exitCode=1; });
