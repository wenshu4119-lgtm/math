// No camera, user photos, or external network. Exercise both production upload modes.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const code=readFileSync(join(__dirname,'../public/shared/photo-upload.mjs'),'utf8');
const origin='https://upload.local';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{
    for(const width of [390,1440]){
      const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width<600,serviceWorkers:'block'});
      const forbidden=[];
      await page.route('**/*',r=>{
        const q=r.request();
        if(q.method()!=='GET'||!q.url().startsWith(origin+'/')){forbidden.push(q.method());return r.abort();}
        if(q.url()===origin+'/prepare.mjs')return r.fulfill({contentType:'text/javascript',body:code});
        return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-CN"><title>Fixture</title>'});
      });
      await page.goto(origin+'/');
      const result=await page.evaluate(async()=>{
        const {prepareUploadPhoto,readImageData}=await import('/prepare.mjs');
        const output=[];
        for(const [w,h,preview] of [[3072,2304,false],[2304,3072,true],[640,480,true]]){
          const canvas=document.createElement('canvas');
          canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
          const pixels=new Uint32Array(img.data.buffer);
          let seed=23;
          for(let i=0;i<pixels.length;i++){
            seed=(Math.imul(seed,1664525)+1013904223)>>>0;
            pixels[i]=(seed|0xff000000)>>>0;
          }
          ctx.putImageData(img,0,0);
          const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.97));
          const file=new File([blob],'paper-page.jpeg',{type:'image/jpeg'});
          const {upload,thumbnail}=await prepareUploadPhoto(file,{thumbnail:preview});
          const bitmap=await createImageBitmap(upload);
          const payload=await readImageData(upload);
          output.push({source:blob.size,mode:preview?'qa':'paper',bytes:upload.size,w:bitmap.width,h:bitmap.height,
            thumb:thumbnail?.length||0,valid:upload.type==='image/jpeg'&&payload.startsWith('data:image/jpeg;base64,')});
          canvas.width=canvas.height=1;bitmap.close();
        }
        let invalid='';
        try{await prepareUploadPhoto(new File(['invalid'],'invalid.png',{type:'image/png'}));}catch(e){invalid=e.code;}
        return {output,invalid};
      });
      const [landscape,portrait,small]=result.output;
      assert.equal(result.invalid,'unreadable_image');
      assert.ok(result.output.every(x=>x.valid&&x.bytes<=2097152&&Math.max(x.w,x.h)<=2200&&x.thumb<=12288));
      assert.ok(landscape.source>2097152&&portrait.source>2097152);
      assert.ok(landscape.w>landscape.h&&portrait.w<portrait.h);
      assert.deepEqual([small.w,small.h],[640,480]);
      assert.deepEqual(forbidden,[]);
      console.log('PASS',width,JSON.stringify(result.output));
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});