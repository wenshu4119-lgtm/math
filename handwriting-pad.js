// 默认手写笔防误触。用户主动切换到手指模式才启用单指书写，鼠标可在两种模式使用。
(() => {
  'use strict';

  const ALLOWED_POINTER_TYPES = new Set(['pen', 'mouse']);
  const DEFAULT_INK = '#0F172A';
  const DEFAULT_BG = '#FFFFFF';

  function isAllowedPointer(ev) {
    return Boolean(ev && ALLOWED_POINTER_TYPES.has(String(ev.pointerType || '').toLowerCase()));
  }

  function strokeWidthForEvent(ev, baseWidth) {
    const pt = String(ev?.pointerType || '').toLowerCase();
    const pressure = Number(ev?.pressure);
    if (pt === 'pen' && Number.isFinite(pressure) && pressure > 0) {
      return Math.max(2.0, Math.min(4.6, baseWidth * (0.7 + pressure * 0.85)));
    }
    return baseWidth;
  }

  function paintStrokes(ctx, width, height, strokes, { inkColor = DEFAULT_INK, bgColor = DEFAULT_BG } = {}) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkColor;
    ctx.fillStyle = inkColor;

    for (const stroke of strokes) {
      const pts = stroke?.points || [];
      if (!pts.length) continue;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, Math.max(1.2, (pts[0].w || 3) * 0.55), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        ctx.beginPath();
        ctx.lineWidth = p1.w || 3;
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The grader expects one numbered sheet per card. Only draw ink vectors,
  // never the screen, so controls and hidden text cannot enter recognition.
  function numberedImage(groups) {
    const sheet = document.createElement('canvas');
    const columns = Math.ceil(groups.length / 32);
    const cellWidth = Math.floor(990 / columns);
    const rows = Math.ceil(groups.length / columns);
    const cellHeight = Math.min(180, Math.floor(4032 / rows));
    sheet.width = columns * cellWidth;
    sheet.height = cellHeight * rows;
    const ctx = sheet.getContext('2d');
    if (!ctx || cellWidth < 100) throw new Error('暂时无法生成手写答卷，笔迹已保留。');
    ctx.fillStyle = DEFAULT_BG;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.font = 'bold 24px sans-serif';
    ctx.textBaseline = 'middle';
    groups.forEach(({ lines }, index) => {
      const left = (index % columns) * cellWidth;
      const top = Math.floor(index / columns) * cellHeight;
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(left + .5, top + .5, cellWidth - 1, cellHeight - 1);
      ctx.fillStyle = DEFAULT_INK;
      ctx.fillText((index + 1) + '.', left + 10, top + cellHeight / 2);
      if (!lines.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const line of lines) for (const { x, y } of line.points) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      const width = x1 - x0 + 10, height = y1 - y0 + 10;
      const scale = Math.min(2, (cellWidth - 78) / width, (cellHeight - 16) / height);
      ctx.save();
      ctx.translate(left + 62, top + (cellHeight - height * scale) / 2);
      ctx.scale(scale, scale);
      ctx.translate(5 - x0, 5 - y0);
      paintStrokes(ctx, 0, 0, lines);
      ctx.restore();
    });
    const png = sheet.toDataURL('image/png');
    if (!png.startsWith('data:image/png;base64,')) throw new Error('手写答卷生成失败，笔迹已保留。');
    return png;
  }

  function mount(canvasEl, options = {}) {
    if (!canvasEl) return null;
    if (canvasEl.__hwController && typeof canvasEl.__hwController.destroy === 'function') {
      canvasEl.__hwController.destroy();
    }

    const baseWidth = Math.max(1.5, Number(options.lineWidth || 3));
    const inkColor = options.inkColor || DEFAULT_INK;
    const bgColor = options.bgColor || DEFAULT_BG;
    const wrapEl = canvasEl.closest?.('[data-hw-wrap]') || canvasEl.parentElement || null;
    const strokes = [];
    let inputMode=options.inputMode==='touch'?'touch':'pen';
    const accepts=ev=>inputMode==='touch'?
      ev?.pointerType==='mouse'||(ev?.pointerType==='touch'&&ev.isPrimary!==false):isAllowedPointer(ev);
    const syncMode=()=>{
      if(canvasEl.dataset)canvasEl.dataset.inkMode=inputMode;
      if(canvasEl.style)canvasEl.style.touchAction=inputMode==='touch'?'none':'pan-y';
      for(const btn of modeBar?.querySelectorAll('button')||[])
        btn.setAttribute('aria-pressed',String(btn.dataset.inkPick===inputMode));
    };
    let modeBar;
    let activeStroke = null;
    let activePointerId = null;
    let cssW = Math.max(1, Number(canvasEl.clientWidth || canvasEl.width || 320));
    let cssH = Math.max(1, Number(canvasEl.clientHeight || canvasEl.height || 100));
    let dpr = Math.min(2, Math.max(1, Number((typeof window !== 'undefined' && window.devicePixelRatio) || 1)));

    const syncPlaceholderState = () => {
      if (wrapEl?.setAttribute) {
        wrapEl.setAttribute('data-hw-empty', strokes.length === 0 ? '1' : '0');
      }
    };

    const getCtx = () => (typeof canvasEl.getContext === 'function' ? canvasEl.getContext('2d') : null);

    const redraw = () => {
      const ctx = getCtx();
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintStrokes(ctx, cssW, cssH, strokes, { inkColor, bgColor });
      syncPlaceholderState();
    };

    const resize = () => {
      const rect = typeof canvasEl.getBoundingClientRect === 'function'
        ? canvasEl.getBoundingClientRect()
        : { width: cssW, height: cssH };
      const nextW = Math.round(rect.width || canvasEl.clientWidth || 0);
      const nextH = Math.round(rect.height || canvasEl.clientHeight || 0);
      if (nextW > 10 && nextH > 10) {
        if(cssW>10&&cssH>10&&strokes.length&&(cssW!==nextW||cssH!==nextH)){
          for(const line of strokes)for(const point of line.points){
            point.x=point.x*nextW/cssW;point.y=point.y*nextH/cssH;
          }
        }
        cssW = nextW;
        cssH = nextH;
      }
      dpr = Math.min(2, Math.max(1, Number((typeof window !== 'undefined' && window.devicePixelRatio) || 1)));
      const targetPixelW = Math.max(1, Math.round(cssW * dpr));
      const targetPixelH = Math.max(1, Math.round(cssH * dpr));
      if (canvasEl.width !== targetPixelW || canvasEl.height !== targetPixelH) {
        canvasEl.width = targetPixelW;
        canvasEl.height = targetPixelH;
      }
      redraw();
    };

    const getLocalPoint = (ev) => {
      const rect = typeof canvasEl.getBoundingClientRect === 'function'
        ? canvasEl.getBoundingClientRect()
        : { left: 0, top: 0, width: cssW, height: cssH };
      return {
        x: Math.max(0, Math.min(rect.width || cssW, Number(ev.clientX || 0) - Number(rect.left || 0))),
        y: Math.max(0, Math.min(rect.height || cssH, Number(ev.clientY || 0) - Number(rect.top || 0))),
        w: strokeWidthForEvent(ev, baseWidth)
      };
    };

    const onPointerDown = (ev) => {
      if (activePointerId!==null||!accepts(ev)||canvasEl.matches?.('fieldset:disabled canvas')) return;
      if (ev.pointerType === 'mouse' && typeof ev.button === 'number' && ev.button !== 0) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      if (cssW <= 10 || cssH <= 10) resize();
      activePointerId = ev.pointerId ?? 'mouse';
      try {
        if (typeof canvasEl.setPointerCapture === 'function' && ev.pointerId !== undefined) {
          canvasEl.setPointerCapture(ev.pointerId);
        }
      } catch (_) {}
      const pt = getLocalPoint(ev);
      activeStroke = { points: [pt] };
      strokes.push(activeStroke);
      redraw();
      if (typeof options.onChange === 'function') options.onChange(strokes.length);
    };

    const onPointerMove = (ev) => {
      if (!activeStroke || !accepts(ev)) return;
      if (activePointerId !== null && ev.pointerId !== undefined && ev.pointerId !== activePointerId) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      const pt = getLocalPoint(ev);
      const pts = activeStroke.points;
      const last = pts[pts.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.1) return;
      pts.push(pt);
      const ctx = getCtx();
      if (ctx && last) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = pt.w;
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        ctx.restore();
      } else {
        redraw();
      }
    };

    const finishStroke = (ev) => {
      if (!activeStroke) return;
      if (activePointerId !== null && ev?.pointerId !== undefined && ev.pointerId !== activePointerId) return;
      try {
        if (typeof canvasEl.releasePointerCapture === 'function' && ev?.pointerId !== undefined) {
          canvasEl.releasePointerCapture(ev.pointerId);
        }
      } catch (_) {}
      activeStroke = null;
      activePointerId = null;
      syncPlaceholderState();
    };

    canvasEl.addEventListener?.('pointerdown', onPointerDown, { passive: false });
    canvasEl.addEventListener?.('pointermove', onPointerMove, { passive: false });
    canvasEl.addEventListener?.('pointerup', finishStroke);
    canvasEl.addEventListener?.('pointercancel', finishStroke);

    let resizeObserver = null;
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(canvasEl);
    }

    resize();

    const controller = {
      getInputMode(){return inputMode;},
      setInputMode(mode){
        if(mode!=='touch'&&mode!=='pen')return false;
        if(activePointerId!==null)finishStroke({pointerId:activePointerId});
        inputMode=mode;syncMode();return true;
      },
      undo() {
        if (!strokes.length) return false;
        strokes.pop();
        activeStroke = null;
        activePointerId = null;
        redraw();
        if (typeof options.onChange === 'function') options.onChange(strokes.length);
        return true;
      },
      clear() {
        strokes.length = 0;
        activeStroke = null;
        activePointerId = null;
        redraw();
        if (typeof options.onChange === 'function') options.onChange(0);
      },
      isEmpty() {
        return strokes.length === 0;
      },
      getStrokeCount() {
        return strokes.length;
      },
      getStrokes() {
        return strokes.map(s => ({ points: (s.points || []).map(p => ({ ...p })) }));
      },
      getSize(){ return [Math.round(cssW),Math.round(cssH)]; },
      setStrokes(saved = [],size) {
        if(Array.isArray(size)&&size.length===2&&size.every(n=>Number.isFinite(n)&&n>0)){
          cssW=size[0];cssH=size[1];
        }
        strokes.length = 0;
        if (Array.isArray(saved)) {
          for (const s of saved) {
            if (Array.isArray(s?.points) && s.points.length) {
              strokes.push({ points: s.points.map(p => ({ x: Number(p.x || 0), y: Number(p.y || 0), w: Number(p.w || baseWidth) })) });
            }
          }
        }
        activeStroke = null;
        activePointerId = null;
        resize();
      },
      resize,
      toDataURL(exportOpts = {}) {
        const mimeType = exportOpts.mimeType || 'image/png';
        const quality = Number(exportOpts.quality ?? 0.88);
        const maxWidth = Math.max(320, Number(exportOpts.maxWidth || 1100));
        const scale = cssW > maxWidth ? (maxWidth / cssW) : 1;
        const outW = Math.max(1, Math.round(cssW * scale));
        const outH = Math.max(1, Math.round(cssH * scale));
        if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
          const off = document.createElement('canvas');
          off.width = outW;
          off.height = outH;
          const octx = off.getContext?.('2d');
          if (octx) {
            octx.scale(scale, scale);
            paintStrokes(octx, cssW, cssH, strokes, { inkColor, bgColor: DEFAULT_BG });
            return typeof off.toDataURL === 'function' ? off.toDataURL(mimeType, quality) : '';
          }
        }
        return typeof canvasEl.toDataURL === 'function' ? canvasEl.toDataURL(mimeType, quality) : '';
      },
      destroy() {
        canvasEl.removeEventListener?.('pointerdown', onPointerDown);
        canvasEl.removeEventListener?.('pointermove', onPointerMove);
        canvasEl.removeEventListener?.('pointerup', finishStroke);
        canvasEl.removeEventListener?.('pointercancel', finishStroke);
        resizeObserver?.disconnect?.();
        modeBar?.remove();
        if (canvasEl.__hwController === controller) delete canvasEl.__hwController;
      }
    };

    if(options.modeBar!==false&&canvasEl.ownerDocument&&canvasEl.before){
      modeBar=canvasEl.ownerDocument.createElement('div');
      modeBar.className='hw-mode-picker';
      modeBar.setAttribute('role','group');modeBar.setAttribute('aria-label','选择书写工具');
      for(const [key,label] of [['touch','手指触控'],['pen','手写笔']]){
        const button=canvasEl.ownerDocument.createElement('button');
        button.type='button';button.dataset.inkPick=key;button.textContent=label;
        button.onclick=()=>controller.setInputMode(key);
        modeBar.append(button);
      }
      canvasEl.before(modeBar);
    }
    syncMode();
    canvasEl.__hwController = controller;
    return controller;
  }

  function mountAllIn(containerEl) {
    if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return [];
    const list = [];
    containerEl.querySelectorAll('canvas[data-hw-canvas]').forEach(canvasEl => {
      const lineWidth = Number(canvasEl.dataset.hwWidth || 3);
      list.push(mount(canvasEl, { lineWidth }));
    });
    containerEl.querySelectorAll('details.art-hw-scratch-wrap').forEach(detEl => {
      if (detEl.__hwToggleBound) return;
      detEl.__hwToggleBound = true;
      detEl.addEventListener('toggle', () => {
        if (!detEl.open) return;
        detEl.querySelectorAll('canvas[data-hw-canvas]').forEach(c => {
          c.__hwController?.resize?.();
        });
      });
    });
    return list;
  }

  function getController(canvasEl) {
    return canvasEl?.__hwController || null;
  }

  const api = {
    ALLOWED_POINTER_TYPES,
    isAllowedPointer,
    numberedImage,
    mount,
    mountAllIn,
    getController
  };

  if (typeof globalThis !== 'undefined') {
    globalThis.MingshiHandwritingPad = api;
  }
  if (typeof window !== 'undefined') {
    window.MingshiHandwritingPad = api;
  }
})();
