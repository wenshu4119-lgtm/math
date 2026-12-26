(() => {
  'use strict';
  if (window.MrxuFigures) return;
  const media = [
    '#handout-content :is(svg,img)', '.kb-guide-diagram svg', '.kb-diagram svg', '.kb-lesson svg',
    '.sh-question img', '.qb-list img', '.qb-result img', '.art100d-dialog-body img',
    '.art-quiz-item img', '.trial-topic img', '.teacher-subject img', '.qb-diagram svg'
  ].join(',');
  const attached = new WeakSet();
  function open(original,trigger) {
    if (!original?.isConnected || document.querySelector('dialog[data-figure-reader]')) return;
    const x=scrollX,y=scrollY;
    const parent=original.closest('dialog');
    const top=parent?.scrollTop;
    const dialog=document.createElement('dialog');
    dialog.dataset.figureReader='';
    dialog.setAttribute('aria-label','原图查看器');
    dialog.innerHTML=`<header><div role="group" aria-label="缩放与旋转">
      <button data-less aria-label="缩小">−</button><button data-reset aria-label="恢复原始大小">100%</button>
      <button data-more aria-label="放大">＋</button><button data-turn aria-label="横屏旋转">旋转</button></div>
      <button data-close-reader autofocus>返回原题</button></header>
      <div class="figure-viewport" tabindex="0" aria-label="可拖动、滚轮或双指缩放。方向键平移。"><img alt="" draggable="false"></div>`;
    const stage=dialog.querySelector('.figure-viewport');
    const image=stage.querySelector('img');
    const reset=dialog.querySelector('[data-reset]');
    let objectUrl;
    if (original.localName==='svg') {
      const svg=original.cloneNode(true);
      svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
      for (const bad of svg.querySelectorAll('script,foreignObject,iframe')) bad.remove();
      if (!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox',`0 0 ${original.clientWidth || 600} ${original.clientHeight || 400}`);
      const box=svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
      if (box[2]>0 && box[3]>0) {svg.setAttribute('width',String(box[2]));svg.setAttribute('height',String(box[3]));}
      objectUrl=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
    }
    image.alt=original.alt || original.querySelector('title')?.textContent || '题目图解';
    const points=new Map();
    let zoom=1,dx=0,dy=0,angle=0,spread=0;
    function draw() {
      const w=stage.clientWidth,h=stage.clientHeight;
      const rotated=angle%180!==0;
      const nw=image.naturalWidth||original.clientWidth||1, nh=image.naturalHeight||original.clientHeight||1;
      const fit=Math.min((rotated?h:w)/nw,(rotated?w:h)/nh);
      image.style.width=nw*fit+'px';image.style.height=nh*fit+'px';
      const maxX=Math.max(0,((rotated?nh:nw)*fit*zoom-w)/2);
      const maxY=Math.max(0,((rotated?nw:nh)*fit*zoom-h)/2);
      dx=Math.max(-maxX,Math.min(maxX,dx));dy=Math.max(-maxY,Math.min(maxY,dy));
      image.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${angle}deg) scale(${zoom})`;
      reset.textContent=Math.round(zoom*100)+'%';
    }
    function scale(factor) {zoom=Math.max(1,Math.min(10,zoom*factor));draw();}
    const gap=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    stage.onpointerdown=e=>{
      stage.setPointerCapture(e.pointerId);
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});spread=gap();
    };
    stage.onpointermove=e=>{
      const prior=points.get(e.pointerId);if(!prior)return;
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(points.size===1){dx+=e.clientX-prior.x;dy+=e.clientY-prior.y;draw();}
      else {const next=gap();if(spread && next) scale(next/spread);spread=next;}
    };
    stage.onpointercancel=stage.onlostpointercapture=stage.onpointerup=e=>{points.delete(e.pointerId);spread=gap();};
    stage.addEventListener('wheel',e=>{e.preventDefault();scale(e.deltaY<0?1.18:1/1.18);},{passive:false});
    dialog.querySelector('[data-more]').onclick=()=>scale(1.5);
    dialog.querySelector('[data-less]').onclick=()=>scale(1/1.5);
    reset.onclick=()=>{zoom=1;angle=dx=dy=0;draw();};
    dialog.querySelector('[data-turn]').onclick=()=>{angle=(angle+90)%360;dx=dy=0;draw();};
    dialog.querySelector('[data-close-reader]').onclick=()=>dialog.close();
    dialog.onkeydown=e=>{
      if(e.key==='+'||e.key==='=')scale(1.5);
      else if(e.key==='-')scale(1/1.5);
      else if(e.key.startsWith('Arrow')){
        e.preventDefault(); dx+=e.key==='ArrowRight'?-36:e.key==='ArrowLeft'?36:0;
        dy+=e.key==='ArrowDown'?-36:e.key==='ArrowUp'?36:0; draw();
      }
      e.stopPropagation();
    };
    const observer=new ResizeObserver(draw);
    dialog.onclose=()=>{
      observer.disconnect();if(objectUrl)URL.revokeObjectURL(objectUrl);
      dialog.remove();
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
      if(parent && parent.open)parent.scrollTop=top;
      window.scrollTo({left:x,top:y,behavior:'instant'});
    };
    image.onload=draw;
    image.src=objectUrl||original.currentSrc||original.src;
    document.body.append(dialog);dialog.showModal();observer.observe(stage);
  }

  function enhance(root) {
    if (root.nodeType!==1 && root!==document) return;
    const targets=root.matches?.(media)?[root]:[...root.querySelectorAll(media)];
    for (const el of targets) {
      if (!el.isConnected || attached.has(el) || el.closest('button,a,.katex,svg svg,[data-figure-reader],.site-icon,[aria-hidden=true]')) continue;
      const inRecitation = Boolean(el.closest('.art100d-content, .art-quiz-reference'));
      if (el.localName==='img' && !inRecitation && (el.classList.contains('inline') || el.width>0 && el.width<48 && el.height<48)) continue;
      attached.add(el);
      if (el.localName==='img') {
        el.style.cursor='zoom-in';
        el.addEventListener('click',e=>{e.stopPropagation();open(el,el);});
      }
      const button=document.createElement('button');
      button.type='button';button.className='figure-expand no-print';
      button.textContent='全屏看图';button.setAttribute('aria-haspopup','dialog');
      button.addEventListener('click',e=>{e.stopPropagation();open(el,button);});
      el.after(button);
    }
  }
  new MutationObserver(list=>{for (const row of list) for (const node of row.addedNodes) enhance(node);})
    .observe(document.documentElement,{childList:true,subtree:true});
  enhance(document);
  window.MrxuFigures={open};
})();
