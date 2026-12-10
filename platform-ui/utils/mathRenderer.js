/* ==========================================================================
   Offline Math Formula Renderer (Zero external CDN dependency)
   Supports $$...$$ display equations and $...$ inline formulas:
   - Fractions: \frac{a}{b}
   - Roots: \sqrt{x}
   - Superscripts & Subscripts: x^2, x^{2n}, a_1, x_{1,2}
   - Junior-high geometry & algebra symbols: \triangle, \angle, \perp, \parallel,
     \cong, \sim, \pm, \times, \div, \cdot, \leq, \geq, \neq, \approx, \pi, \Delta, etc.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = global.EduPlatform = global.EduPlatform || {};

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var SYMBOLS = {
    '\\pm': '±',
    '\\mp': '∓',
    '\\times': '×',
    '\\div': '÷',
    '\\cdot': '·',
    '\\leq': '≤',
    '\\le': '≤',
    '\\geq': '≥',
    '\\ge': '≥',
    '\\neq': '≠',
    '\\ne': '≠',
    '\\approx': '≈',
    '\\equiv': '≡',
    '\\triangle': '△',
    '\\angle': '∠',
    '\\perp': '⊥',
    '\\parallel': '∥',
    '\\cong': '≅',
    '\\sim': '∼',
    '\\degree': '°',
    '\\circ': '°',
    '\\pi': 'π',
    '\\alpha': 'α',
    '\\beta': 'β',
    '\\gamma': 'γ',
    '\\theta': 'θ',
    '\\Delta': 'Δ',
    '\\because': '∵',
    '\\therefore': '∴',
    '\\implies': '⇒',
    '\\Rightarrow': '⇒',
    '\\iff': '⇔',
    '\\rightarrow': '→',
    '\\to': '→',
    '\\in': '∈',
    '\\notin': '∉',
    '\\emptyset': '∅',
    '\\infty': '∞',
    '\\cup': '∪',
    '\\cap': '∩',
    '\\ldots': '…',
    '\\cdots': '⋯',
    '\\quad': '\u2003',
    '\\qquad': '\u2003\u2003',
    '\\,': '\u2009',
    '\\;': '\u2005'
  };

  function readGroup(src, idx) {
    while (idx < src.length && src[idx] === ' ') idx++;
    if (idx >= src.length) return { content: '', next: idx };
    if (src[idx] === '{') {
      var depth = 0;
      var start = idx + 1;
      for (var i = idx; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') {
          depth--;
          if (depth === 0) {
            return { content: src.slice(start, i), next: i + 1 };
          }
        }
      }
      return { content: src.slice(start), next: src.length };
    }
    return { content: src[idx], next: idx + 1 };
  }

  function parseTexExpr(tex) {
    var out = '';
    var i = 0;
    while (i < tex.length) {
      var ch = tex[i];

      if (ch === '\\') {
        if (tex.slice(i, i + 5) === '\\frac') {
          var num = readGroup(tex, i + 5);
          var den = readGroup(tex, num.next);
          out += '<span class="math-frac">'
            + '<span class="math-frac-num">' + parseTexExpr(num.content) + '</span>'
            + '<span class="math-frac-den">' + parseTexExpr(den.content) + '</span>'
            + '</span>';
          i = den.next;
          continue;
        }
        if (tex.slice(i, i + 5) === '\\sqrt') {
          var rad = readGroup(tex, i + 5);
          out += '<span class="math-sqrt">'
            + '<span class="math-sqrt-sign" aria-hidden="true">√</span>'
            + '<span class="math-sqrt-body">' + parseTexExpr(rad.content) + '</span>'
            + '</span>';
          i = rad.next;
          continue;
        }
        if (tex.slice(i, i + 5) === '\\text') {
          var txt = readGroup(tex, i + 5);
          out += '<span>' + escapeHtml(txt.content) + '</span>';
          i = txt.next;
          continue;
        }
        var cmdMatch = tex.slice(i).match(/^\\[A-Za-z]+/);
        if (cmdMatch) {
          var cmd = cmdMatch[0];
          if (SYMBOLS[cmd]) {
            out += '<span>' + SYMBOLS[cmd] + '</span>';
          } else {
            out += '<span>' + escapeHtml(cmd.slice(1)) + '</span>';
          }
          i += cmd.length;
          continue;
        }
        out += escapeHtml(tex[i + 1] || '');
        i += 2;
        continue;
      }

      if (ch === '^' || ch === '_') {
        var grp = readGroup(tex, i + 1);
        var cls = ch === '^' ? 'math-sup' : 'math-sub';
        out += '<span class="' + cls + '">' + parseTexExpr(grp.content) + '</span>';
        i = grp.next;
        continue;
      }

      if (ch === '{' || ch === '}') {
        i++;
        continue;
      }

      if (/[A-Za-z]/.test(ch)) {
        out += '<span class="math-var">' + ch + '</span>';
        i++;
        continue;
      }

      if (ch === ' ') {
        out += ' ';
        i++;
        continue;
      }

      if (ch === '-' && (i === 0 || /[=(+\-,]/.test(tex[i - 1]))) {
        out += '−';
        i++;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  function renderMathText(raw) {
    var input = String(raw == null ? '' : raw);
    var parts = [];
    var regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    var last = 0;
    var m;

    while ((m = regex.exec(input)) !== null) {
      if (m.index > last) {
        parts.push(escapeHtml(input.slice(last, m.index)));
      }
      var token = m[0];
      var isBlock = token.slice(0, 2) === '$$';
      var tex = isBlock ? token.slice(2, -2).trim() : token.slice(1, -1).trim();
      var html = parseTexExpr(tex);
      var tag = isBlock ? 'div' : 'span';
      var cls = isBlock ? 'math-block' : 'math-inline';
      parts.push('<' + tag + ' class="' + cls + '" role="math" aria-label="' + escapeHtml(tex) + '">' + html + '</' + tag + '>');
      last = regex.lastIndex;
    }

    if (last < input.length) {
      parts.push(escapeHtml(input.slice(last)));
    }
    return parts.join('');
  }

  NS.MathRenderer = {
    escapeHtml: escapeHtml,
    render: renderMathText
  };
})(window);
