// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 零依赖 LaTeX 数学公式保护、分词、截断防劈与自愈清洗公共工具模块

/**
 * 判断单美元符 `$` 之后是否更像英文货币金额（如 `$5`, `$12.50`）而非数学公式定界符
 */
function isLikelyCurrencyAt(src, dollarIdx) {
  const after = src.slice(dollarIdx + 1);
  if (!/^\s*\d/.test(after)) return false;
  // 若紧邻闭合 `$` 且内部全是简短数学式（如 `$2$` 或 `$2x$`），仍按数学处理
  const mCur = after.match(/^(\d+(?:,\d{3})*(?:\.\d+)?)(?=[\s.,;!?):）\]，。；！？]|$)/);
  if (!mCur) return false;
  // 只有当后面到段落结尾都没有未转义 `$`，或者到下一个 `$` 之间明显是一般英文/中文散文（不含数学命令或符号）时才判为货币
  let nextDollar = -1;
  for (let i = dollarIdx + 1; i < src.length; i++) {
    if (src[i] === '\n' && src[i + 1] === '\n') break;
    if (src[i] === '$' && !isEscapedAt(src, i)) {
      nextDollar = i;
      break;
    }
  }
  if (nextDollar === -1) return true;
  const between = src.slice(dollarIdx + 1, nextDollar);
  if (/[\\^_{}=<>+*/|]/.test(between)) return false;
  if (between.length > 24 && /\s+[A-Za-z\u4e00-\u9fff]/.test(between)) return true;
  return false;
}

export function isEscapedAt(src, idx) {
  let slashCount = 0;
  for (let i = idx - 1; i >= 0 && src[i] === '\\'; i--) {
    slashCount += 1;
  }
  return slashCount % 2 === 1;
}

/**
 * 将文本切分为 `{ text, isMath, open, close, start, end }` 序列。
 * 识别 `$$...$$`、`\[...\]`、`\( ... \)` 及单 `$ ... $` 完整闭合公式块作为不可分割原子单元。
 */
export function tokenizeMathSegments(value) {
  const source = String(value ?? '');
  if (!source) return [];

  const parts = [];
  const openers = /\$\$?|\\\(|\\\[/g;
  const closers = { '$$': '$$', '$': '$', '\\(': '\\)', '\\[': '\\]' };
  let cursor = 0;

  for (let match; (match = openers.exec(source));) {
    if (match.index < cursor) {
      openers.lastIndex = cursor;
      continue;
    }
    if (isEscapedAt(source, match.index)) continue;

    const open = match[0];
    if (open === '$' && isLikelyCurrencyAt(source, match.index)) continue;

    const close = closers[open];
    const bodyStart = match.index + open.length;
    let depth = 0;
    let matchedEnd = -1;

    for (let i = bodyStart; i < source.length; i++) {
      // 行内单 `$` 不跨越双空行，防止错误串联整段文本
      if (open === '$' && source[i] === '\n' && source[i + 1] === '\n') {
        break;
      }
      if (!depth && source.startsWith(close, i)) {
        if (close === '$' && isEscapedAt(source, i)) continue;
        // 确保 `$...$` 内部非空
        if (i > bodyStart) {
          matchedEnd = i + close.length;
        }
        break;
      }
      if (source[i] === '\\') {
        i += 1;
      } else if (source[i] === '{') {
        depth += 1;
      } else if (source[i] === '}' && depth > 0) {
        depth -= 1;
      }
    }

    if (matchedEnd !== -1) {
      if (cursor < match.index) {
        parts.push({
          text: source.slice(cursor, match.index),
          isMath: false,
          open: '',
          close: '',
          start: cursor,
          end: match.index
        });
      }
      parts.push({
        text: source.slice(match.index, matchedEnd),
        isMath: true,
        open,
        close,
        start: match.index,
        end: matchedEnd
      });
      cursor = matchedEnd;
      openers.lastIndex = matchedEnd;
    }
  }

  if (cursor < source.length) {
    parts.push({
      text: source.slice(cursor),
      isMath: false,
      open: '',
      close: '',
      start: cursor,
      end: source.length
    });
  }

  return parts;
}

/**
 * 将所有完整数学块替换为不含任何标点与美元符的原子占位符 `@@MATH_k@@`
 */
export function protectMathBlocks(text) {
  const src = String(text ?? '');
  const segs = tokenizeMathSegments(src);
  const blocks = [];
  const protectedText = segs.map(seg => {
    if (!seg.isMath) return seg.text;
    const idx = blocks.length;
    blocks.push(seg.text);
    return `@@MATH_${idx}@@`;
  }).join('');
  return { protectedText, blocks, segments: segs };
}

export function restoreMathBlocks(text, blocks = []) {
  const src = String(text ?? '');
  if (!Array.isArray(blocks) || !blocks.length) return src;
  return src.replace(/@@MATH_(\d+)@@/g, (full, idxStr) => {
    const idx = Number(idxStr);
    return (idx >= 0 && idx < blocks.length) ? blocks[idx] : full;
  });
}

/**
 * 安全按最大长度截断文本，绝不从任意 `$ ... $`、`$$ ... $$`、`\( ... \)`、`\[ ... \]` 内部劈断。
 */
export function safeSlicePreservingMath(text, maxLen = 180, suffix = '') {
  const src = String(text ?? '');
  const limit = Math.max(0, Number(maxLen || 0));
  if (!src || src.length <= limit) return src;

  const segs = tokenizeMathSegments(src);
  let out = '';
  let truncated = false;

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (out.length + seg.text.length <= limit) {
      out += seg.text;
      continue;
    }
    if (seg.isMath) {
      // 若第一个有效公式段本身略超一点仍允许保留，避免返回空串；否则直接在本公式前截断
      if (!out.trim() && seg.text.length <= limit + 32) {
        out += seg.text;
      } else {
        truncated = true;
        break;
      }
    } else {
      const remain = Math.max(0, limit - out.length);
      if (remain > 0) {
        out += seg.text.slice(0, remain);
      }
      truncated = true;
      break;
    }
  }

  if (!truncated && out.length >= src.length) return src;
  const cleaned = out.replace(/\\+$/, '').trimEnd();
  return suffix ? `${cleaned}${suffix}` : cleaned;
}

/**
 * 在保护完整公式块的条件下按分隔符切分文本，防止公式内部逗号/冒号/分号拆散公式。
 */
export function splitOutsideMath(text, delimiterRe = /([：:，,。；;\n])/) {
  const { protectedText, blocks } = protectMathBlocks(text);
  const parts = protectedText.split(delimiterRe).filter(Boolean);
  return parts.map(p => restoreMathBlocks(p, blocks));
}

export function splitFirstColonOutsideMath(text) {
  const { protectedText, blocks } = protectMathBlocks(text);
  const m = protectedText.match(/^([\s\S]*?)([：:])([\s\S]*)$/);
  if (!m) return { head: String(text ?? ''), body: '' };
  return {
    head: restoreMathBlocks(m[1], blocks).trim(),
    body: restoreMathBlocks(m[3], blocks).trim()
  };
}

const EXPOSED_LATEX_CMD_RE = /\\(?:iff\b|implies\b|impliedby\b|frac\b|dfrac\b|tfrac\b|sqrt\b|text\s*\{|mathrm\s*\{|mathbf\s*\{|mathbb\s*\{|leq\b|le\b|geq\b|ge\b|neq\b|ne\b|notin\b|in\b|nsubseteq\b|subseteq\b|subset\b|supseteq\b|supset\b|cup\b|cap\b|complement\b|varnothing\b|emptyset\b|cdot\b|times\b|div\b|pm\b|mp\b|infty\b|forall\b|exists\b|Rightarrow\b|Leftrightarrow\b|Longrightarrow\b|Longleftrightarrow\b|to\b|rightarrow\b|leftarrow\b|mapsto\b|alpha\b|beta\b|gamma\b|delta\b|theta\b|lambda\b|mu\b|pi\b|sigma\b|varphi\b|phi\b|omega\b|Delta\b|Sigma\b|Omega\b|sum\b|prod\b|int\b|left\b|right\b|mid\b|quad\b|qquad\b|circ\b|perp\b|parallel\b|angle\b|triangle\b|sin\b|cos\b|tan\b|ln\b|lg\b|log\b|\{|\})/;

function stripBenignCurrencyInNonMath(segText) {
  let out = String(segText || '').replace(/\\\$/g, '');
  // 若片段内不含 LaTeX 反斜杠命令/花括号，把 `$5`、`$12.50` 等合法美元价格排除出异常检查
  out = out.replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)(?=[^\\^_{}=<>+*/|A-Za-z]|$)/g, '$1');
  return out;
}

/**
 * 检测文本在完整数学定界符之外是否仍存在：
 * 1) 奇数/孤立的未转义 `$` 符号（排除纯货币 `$5`）；
 * 2) 暴露在 `$ ... $` 外部的 LaTeX 命令（如 `\iff`、`\frac`、`\text{`、`\le`、`\{`、`\}$`）。
 */
export function hasBrokenLatexOrOddDollar(text) {
  const src = String(text ?? '');
  if (!src) return false;
  const segs = tokenizeMathSegments(src);
  for (const seg of segs) {
    if (seg.isMath) continue;
    const cleaned = stripBenignCurrencyInNonMath(seg.text);
    if (cleaned.includes('$')) return true;
    if (EXPOSED_LATEX_CMD_RE.test(cleaned)) return true;
  }
  return false;
}

function hasBalancedBraces(s) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && (s[i + 1] === '{' || s[i + 1] === '}')) {
      i += 1;
      continue;
    }
    if (s[i] === '{') depth += 1;
    else if (s[i] === '}') {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * 清理与自愈文本中的残缺 LaTeX 半截公式、奇数 `$` 及公式外裸露 LaTeX 命令。
 * @param {string} text
 * @param {{ mode?: 'display'|'cloze' }} options
 */
export function sanitizeBrokenLatexText(text, { mode = 'display' } = {}) {
  let s = String(text ?? '');
  if (!s) return '';

  // Pass 0：修复“挖空横线紧邻半截公式残留”的典型截断场景
  // 1) 横线后残留 `, q\}\iff p\in A, q\in A$` 等半截公式尾（一直吃到下一个非转义 `$`）
  s = s.replace(/(（\d+）_{4,}|_{4,})([^\n（$]{1,160}?)\$/g, (full, blank, tail, offset, whole) => {
    const isEsc = offset + blank.length + tail.length > 0 && isEscapedAt(whole, offset + blank.length + tail.length);
    if (isEsc) return full;
    const hasCjkProse = /[\u4e00-\u9fff]{2,}/.test(tail.replace(/\\text\{[^}]*\}/g, ''));
    const hasBrokenToken = /\\|\{|\}|[=<>+\-*/^_]|^\s*[,，})\]]/.test(tail);
    if (!hasCjkProse && hasBrokenToken) {
      return blank;
    }
    return full;
  });

  // 2) 横线前残留 `$A=\{p` 等半截公式头
  s = s.replace(/\$([^\n$]{1,140}?)(（\d+）_{4,}|_{4,})/g, (full, head, blank, offset, whole) => {
    if (isEscapedAt(whole, offset)) return full;
    const hasCjkProse = /[\u4e00-\u9fff]{2,}/.test(head.replace(/\\text\{[^}]*\}/g, ''));
    const hasBrokenToken = /\\|\{|\}|[=<>+\-*/^_]/.test(head);
    if (!hasCjkProse && hasBrokenToken) {
      return blank;
    }
    return full;
  });

  // Pass 1：仅针对完整数学块之外的非公式片段做定界符校验与自愈
  const segs = tokenizeMathSegments(s);
  const healed = segs.map(seg => {
    if (seg.isMath) return seg.text;
    let t = seg.text;
    if (!t) return t;

    // 1) 修复末尾被截断的未闭合 `$` 尾巴，例如 `－4$\s` 或 `x+1$\fr`
    t = t.replace(/\$(?:\\?[A-Za-z0-9{}_^]{0,8})?$/g, (m, off, str) => {
      if (isEscapedAt(str, off)) return m;
      if (/^\$\d+(?:\.\d+)?$/.test(m) && !/[\\{}]/.test(m)) return m;
      return mode === 'cloze' ? '__________' : '';
    });

    // 2) 若仍存在孤立 `$`（非货币），判断其两侧是否是完整或半截公式
    t = t.replace(/(^|[\s：:，,；;（(\u4e00-\u9fff])\$([^\n$]+)$/, (full, pre, body) => {
      if (/^\d+(?:[.,]\d+)?(?:\s|$|[.,;!?)])/.test(body) && !EXPOSED_LATEX_CMD_RE.test(body)) return full;
      const trimmed = body.replace(/[，。；！？、]+$/, '');
      const trailPunct = body.slice(trimmed.length);
      if (trimmed && hasBalancedBraces(trimmed) && !/^\s*[,，]/.test(trimmed)) {
        return `${pre}$${trimmed}$${trailPunct}`;
      }
      return mode === 'cloze' ? `${pre}__________${trailPunct}` : `${pre}${trimmed.replace(/^\s*[,，]+\s*/, '')}${trailPunct}`;
    });

    // 结尾孤立 `$` 向前补齐或整体替换（例如 `A=\{p,q\}\iff p\in A$` 或 `,q\}\iff p\in A$`）
    t = t.replace(/([^\n$]{1,160})\$(?=$|[\s，。；！？、）)\n])/g, (full, body, offset, str) => {
      if (isEscapedAt(str, offset + body.length)) return full;
      if (/^\d/.test(body) && !EXPOSED_LATEX_CMD_RE.test(body)) return full;
      const mLead = body.match(/^([\s\S]*?[\u4e00-\u9fff：:。；！？（(]\s*)?([^\u4e00-\u9fff\n：:。；！？（$]+)$/);
      const prefix = mLead && mLead[1] ? mLead[1] : '';
      const expr = (mLead && mLead[2] ? mLead[2] : body).trim();
      if (!expr) return prefix;
      if (EXPOSED_LATEX_CMD_RE.test(expr) || /[=<>^_{}]/.test(expr)) {
        if (hasBalancedBraces(expr) && !/^[,，}\]]/.test(expr)) {
          return `${prefix}$${expr}$`;
        }
        return mode === 'cloze' ? `${prefix}__________` : `${prefix}${expr.replace(/^[,，}\]\s]+/, '')}`;
      }
      return `${prefix}${expr}`;
    });

    // 清除非货币的零星残留孤立 `$`
    t = t.replace(/\$(?!\d)/g, (m, off, str) => (isEscapedAt(str, off) ? m : ''));

    // 3) 若仍有裸露在 `$ ... $` 之外的明确 LaTeX 命令表达式，自动包裹成对 `$ ... $`
    if (EXPOSED_LATEX_CMD_RE.test(t)) {
      t = wrapExposedLatexSpans(t);
    }
    return t;
  });

  return healed.join('');
}

/**
 * 将纯非公式文本段中裸露的 LaTeX 公式片段安全包裹为 `$ ... $`
 */
function wrapExposedLatexSpans(text) {
  // 按空白/中文边界切片太碎，改为扫描含 `\cmd` 的连续公式跨度（保留 `\text{...}` 内的中文）
  const src = String(text || '');
  let out = '';
  let i = 0;

  while (i < src.length) {
    // 跳过 `（n）____` 挖空横线本身
    const blankM = src.slice(i).match(/^(?:（\d+）_{4,}|_{4,})/);
    if (blankM) {
      out += blankM[0];
      i += blankM[0].length;
      continue;
    }
    // 找到下一个显式 LaTeX 命令起始位置
    const sub = src.slice(i);
    const cmdM = sub.match(EXPOSED_LATEX_CMD_RE);
    if (!cmdM) {
      out += sub;
      break;
    }
    const cmdPos = i + cmdM.index;

    // 从 cmdPos 向左回溯属于同一公式的 ASCII/数学符号前缀
    let spanStart = cmdPos;
    let bDepth = 0;
    while (spanStart > i) {
      const ch = src[spanStart - 1];
      if (ch === '\n' || /[：:。；！？【】（()\u4e00-\u9fff]/.test(ch)) {
        // 允许左括号 `(` 如果前面也是数学字母/数字
        if (ch === '(' && spanStart - 2 >= i && /[A-Za-z0-9\s]/.test(src[spanStart - 2])) {
          spanStart -= 1;
          continue;
        }
        break;
      }
      if (ch === '}') bDepth += 1;
      else if (ch === '{') {
        if (bDepth > 0) bDepth -= 1;
      }
      if (bDepth === 0 && /[，,;；]/.test(ch)) break;
      // 不要吞掉已经写入 `out` 的空格前中文引导词
      spanStart -= 1;
    }
    // 去掉前缀空白
    while (spanStart < cmdPos && /\s/.test(src[spanStart])) spanStart += 1;

    // 避免跨越已经消费或挖空区
    if (spanStart < i) spanStart = i;
    out += src.slice(i, spanStart);

    // 从 cmdPos 向右扩展直到遇到非 `\text{...}` 的中文字符、换行、空白后的中文或 `（n）____`
    let spanEnd = cmdPos;
    let braceDepth = 0;
    while (spanEnd < src.length) {
      if (braceDepth === 0 && /^(?:（\d+）_{4,}|_{4,})/.test(src.slice(spanEnd))) break;
      const ch = src[spanEnd];
      if (ch === '\\') {
        spanEnd += 1;
        if (spanEnd < src.length) spanEnd += 1;
        continue;
      }
      if (ch === '{') {
        braceDepth += 1;
        spanEnd += 1;
        continue;
      }
      if (ch === '}' && braceDepth > 0) {
        braceDepth -= 1;
        spanEnd += 1;
        continue;
      }
      if (braceDepth === 0) {
        if (ch === '\n' || /[。；！？【】\u4e00-\u9fff]/.test(ch)) break;
        if ((ch === '，' || ch === '；') && spanEnd + 1 < src.length && /[\u4e00-\u9fff]/.test(src[spanEnd + 1])) break;
      }
      spanEnd += 1;
    }
    while (spanEnd > spanStart && /[\s,，]/.test(src[spanEnd - 1])) spanEnd -= 1;

    const expr = src.slice(spanStart, spanEnd).trim();
    if (expr) {
      out += `$${expr}$`;
    }
    i = spanEnd;
  }

  return out;
}
