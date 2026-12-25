/* PrismaDroid dex - Calculator: basic + scientific mode, own safe expression parser (no eval), history, memory, keyboard. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };

  /* ---- expression evaluator (recursive descent, never uses eval / Function) ------------------ */
  var FUNCS = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'sqrt', 'cbrt', 'abs', 'exp'];

  function evaluate(src, deg) {
    var s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt');
    var toks = [], i = 0, m, c;
    while (i < s.length) {
      c = s.charAt(i);
      if (c === ' ') { i++; continue; }
      if (/[0-9.]/.test(c)) {
        m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
        if (!m) throw new Error(t('Invalid input'));
        toks.push({ n: parseFloat(m[1]) }); i += m[1].length; continue;
      }
      if (/[a-z]/i.test(c)) { m = /^[a-z]+/i.exec(s.slice(i)); toks.push({ id: m[0].toLowerCase() }); i += m[0].length; continue; }
      if ('+-*/^()!%'.indexOf(c) >= 0) { toks.push({ op: c }); i++; continue; }
      throw new Error(t('Invalid input'));
    }
    var open = 0;
    toks.forEach(function (k) { if (k.op === '(') open++; else if (k.op === ')') open--; });
    if (open < 0) throw new Error(t('Invalid input'));
    while (open-- > 0) toks.push({ op: ')' });
    if (!toks.length) throw new Error(t('Invalid input'));

    var pos = 0;
    function peek() { return toks[pos]; }
    function isOp(o) { var k = toks[pos]; return k && k.op === o; }
    function fail() { throw new Error(t('Invalid input')); }

    function expr() {
      var v = term();
      while (isOp('+') || isOp('-')) { var o = toks[pos++].op, r = term(); v = o === '+' ? v + r : v - r; }
      return v;
    }
    function term() {
      var v = unary();
      for (;;) {
        var k = peek();
        if (!k) break;
        if (k.op === '*' || k.op === '/') {
          pos++;
          var r = unary();
          if (k.op === '/') { if (r === 0) throw new Error(t('Cannot divide by zero')); v = v / r; } else v = v * r;
        } else if (k.n !== undefined || k.id || k.op === '(') { v = v * unary(); }
        else break;
      }
      return v;
    }
    function unary() {
      if (isOp('-')) { pos++; return -unary(); }
      if (isOp('+')) { pos++; return unary(); }
      return power();
    }
    function power() {
      var b = postfix();
      if (isOp('^')) { pos++; var e = unary(); var r = Math.pow(b, e); if (isNaN(r)) throw new Error(t('Invalid input')); return r; }
      return b;
    }
    function fact(n) {
      if (n < 0 || Math.floor(n) !== n || n > 170) throw new Error(t('Invalid input'));
      var r = 1; for (var q = 2; q <= n; q++) r *= q; return r;
    }
    function postfix() {
      var v = primary();
      while (isOp('!') || isOp('%')) { var o = toks[pos++].op; v = o === '!' ? fact(v) : v / 100; }
      return v;
    }
    function toRad(x) { return deg ? x * Math.PI / 180 : x; }
    function fromRad(x) { return deg ? x * 180 / Math.PI : x; }
    function primary() {
      var k = toks[pos++];
      if (!k) fail();
      if (k.n !== undefined) return k.n;
      if (k.op === '(') { var v = expr(); if (!isOp(')')) fail(); pos++; return v; }
      if (k.id === 'pi') return Math.PI;
      if (k.id === 'e') return Math.E;
      if (FUNCS.indexOf(k.id) >= 0) {
        if (!isOp('(')) fail();
        pos++; var a = expr(); if (!isOp(')')) fail(); pos++;
        switch (k.id) {
          case 'sin': return Math.sin(toRad(a));
          case 'cos': return Math.cos(toRad(a));
          case 'tan': if (Math.abs(Math.cos(toRad(a))) < 1e-14) throw new Error(t('Undefined')); return Math.tan(toRad(a));
          case 'asin': if (a < -1 || a > 1) fail(); return fromRad(Math.asin(a));
          case 'acos': if (a < -1 || a > 1) fail(); return fromRad(Math.acos(a));
          case 'atan': return fromRad(Math.atan(a));
          case 'ln': if (a <= 0) fail(); return Math.log(a);
          case 'log': if (a <= 0) fail(); return Math.log(a) / Math.LN10;
          case 'sqrt': if (a < 0) fail(); return Math.sqrt(a);
          case 'cbrt': return a < 0 ? -Math.pow(-a, 1 / 3) : Math.pow(a, 1 / 3);
          case 'abs': return Math.abs(a);
          case 'exp': return Math.exp(a);
        }
      }
      return fail();
    }
    var res = expr();
    if (pos !== toks.length) fail();
    if (!isFinite(res)) throw new Error(t('Math error'));
    return res;
  }

  function fmtNum(v) {
    if (Math.abs(v) < 1e-12) v = 0;
    var r = parseFloat(v.toPrecision(12));
    return String(r).replace('e+', 'e');
  }

  function copyText(text) {
    var done = function () { PD.ui.toast(t('Copied')); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () { legacy(); }); return; }
    } catch (e) { /* fall through */ }
    legacy();
    function legacy() {
      var ta = h('textarea', { style: 'position:fixed;left:-999px;top:0' }); ta.value = text;
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done(); else PD.ui.toast(t('Could not copy'), 'error');
    }
  }

  /* ---- app ----------------------------------------------------------------------------------- */
  var OPS = { '+': 1, '−': 1, '×': 1, '÷': 1, '^': 1 };
  var FN_END = /(sin|cos|tan|asin|acos|atan|ln|log|sqrt|cbrt|abs|exp)\($/;

  function mount(win) {
    var S = { expr: '', sub: '', err: '', fresh: false, deg: PD.get('calc_angle', 'deg') === 'deg', sci: PD.getBool('calc_sci', false), mem: null, hist: PD.getJSON('calc_history', []), showHist: false };
    if (!Array.isArray(S.hist)) S.hist = [];
    var disp = h('div', { class: 'calc-main', 'aria-live': 'polite' });
    var subEl = h('div', { class: 'calc-sub' });
    var memEl = h('span', { class: 'calc-mem', text: 'M' });
    var angleBtn = h('button', { class: 'calc-chip', onclick: function () { S.deg = !S.deg; PD.put('calc_angle', S.deg ? 'deg' : 'rad'); refresh(); } });
    var head = h('div', { class: 'calc-head' },
      h('button', { class: 'ibtn', title: t('Scientific'), 'aria-label': t('Scientific'), html: PD.ic('sliders'), onclick: function () { setSci(!S.sci); } }),
      h('div', { class: 'calc-title', text: '' }),
      memEl,
      h('button', { class: 'ibtn', title: t('Copy result'), 'aria-label': t('Copy result'), html: PD.ic('copy'), onclick: function () { copyText(resultText()); } }),
      h('button', { class: 'ibtn', title: t('History'), 'aria-label': t('History'), html: PD.ic('history'), onclick: function () { S.showHist = !S.showHist; refresh(); } }));
    var screen = h('div', { class: 'calc-screen' }, subEl, disp);
    var pad = h('div', { class: 'calc-pad' });
    var histEl = h('div', { class: 'calc-hist' });
    var root = h('div', { class: 'calc' }, head, screen, pad, histEl);
    win.body.appendChild(root);

    function btn(label, cls, fn, title) {
      return h('button', { class: 'calc-key ' + (cls || ''), text: label, title: title || '', onclick: fn, 'aria-label': title || label });
    }
    function buildPad() {
      PD.clear(pad);
      pad.className = 'calc-pad' + (S.sci ? ' sci' : '');
      var mem = h('div', { class: 'calc-memrow' }, ['MC', 'MR', 'M+', 'M−'].map(function (m) {
        return btn(m, 'mem', function () { memory(m); });
      }));
      var main = h('div', { class: 'calc-grid' });
      [['C', 'fn', 'clear'], ['⌫', 'fn', 'back'], ['%', 'fn', 'pct'], ['÷', 'op', '÷'],
       ['7', 'num', '7'], ['8', 'num', '8'], ['9', 'num', '9'], ['×', 'op', '×'],
       ['4', 'num', '4'], ['5', 'num', '5'], ['6', 'num', '6'], ['−', 'op', '−'],
       ['1', 'num', '1'], ['2', 'num', '2'], ['3', 'num', '3'], ['+', 'op', '+'],
       ['±', 'num', 'neg'], ['0', 'num', '0'], ['.', 'num', '.'], ['=', 'eq', 'eq']].forEach(function (k) {
        main.appendChild(btn(k[0], k[1], function () { press(k[2]); }));
      });
      pad.appendChild(mem);
      if (S.sci) {
        var sci = h('div', { class: 'calc-sci' });
        sci.appendChild(angleBtn);
        var grid = h('div', { class: 'calc-grid sci-grid' });
        [['(', '('], [')', ')'], ['n!', '!'], ['xʸ', '^'],
         ['sin', 'f:sin('], ['cos', 'f:cos('], ['tan', 'f:tan('], ['π', 'π'],
         ['asin', 'f:asin('], ['acos', 'f:acos('], ['atan', 'f:atan('], ['e', 'e'],
         ['ln', 'f:ln('], ['log', 'f:log('], ['√', 'f:sqrt('], ['x²', 'sq'],
         ['1/x', 'inv'], ['|x|', 'f:abs('], ['exp', 'f:exp('], ['∛', 'f:cbrt(']].forEach(function (k) {
          grid.appendChild(btn(k[0], 'sc', function () { press(k[1]); }));
        });
        sci.appendChild(grid);
        var wrap = h('div', { class: 'calc-body' }, sci, main);
        pad.appendChild(wrap);
      } else pad.appendChild(h('div', { class: 'calc-body' }, main));
    }

    function setSci(on) {
      S.sci = !!on; PD.put('calc_sci', S.sci);
      var wm = PD.wm;
      if (S.sci && !win.max && !win.snap && win.w < 520) {
        var A = wm.area();
        win.w = 520; win.x = Math.max(0, Math.min(win.x, A.w - win.w)); wm.apply(win);
      }
      buildPad(); refresh();
    }

    function resultText() {
      if (S.err) return S.expr;
      var v = currentValue();
      return v === null ? (S.expr || '0') : fmtNum(v);
    }
    function currentValue() {
      if (!S.expr) return null;
      try { return evaluate(S.expr, S.deg); } catch (e) { return null; }
    }
    function lastNumber() { var m = /(\d*\.?\d*)$/.exec(S.expr); return m ? m[1] : ''; }
    function openCount() { var o = 0; for (var i = 0; i < S.expr.length; i++) { if (S.expr[i] === '(') o++; else if (S.expr[i] === ')') o--; } return o; }

    function append(str) { if (S.fresh) { S.expr = ''; S.sub = ''; S.fresh = false; } S.err = ''; S.expr += str; }

    function press(k) {
      var last = S.expr.slice(-1);
      if (/^[0-9]$/.test(k)) { append(k); }
      else if (k === '.') {
        if (S.fresh) { S.expr = ''; S.sub = ''; S.fresh = false; }
        S.err = '';
        if (/[0-9]/.test(last) && lastNumber().indexOf('.') >= 0) { /* already has a dot */ }
        else if (/[0-9]/.test(last) || last === '.') S.expr += '.';
        else S.expr += '0.';
      }
      else if (OPS[k]) {
        S.err = ''; S.fresh = false;
        if (!S.expr) { if (k === '−') S.expr = '−'; }
        else if (OPS[last] || last === '−') {
          if (k === '−' && (last === '×' || last === '÷' || last === '^')) S.expr += k;
          else S.expr = S.expr.slice(0, -1) + k;
        } else if (last === '(') { if (k === '−') S.expr += k; }
        else S.expr += k;
      }
      else if (k === '(') { append('('); }
      else if (k === ')') { if (openCount() > 0 && last !== '(' && !OPS[last]) { S.err = ''; S.fresh = false; S.expr += ')'; } }
      else if (k.indexOf('f:') === 0) { append(k.slice(2)); }
      else if (k === 'π' || k === 'e') { append(k); }
      else if (k === '!') { if (S.expr && /[0-9)πe]/.test(last)) { S.fresh = false; S.expr += '!'; } }
      else if (k === 'pct') { if (S.expr && /[0-9)πe!]/.test(last)) { S.fresh = false; S.expr += '%'; } }
      else if (k === '^') { handleCaret(); }
      else if (k === 'sq') { if (S.expr) { S.fresh = false; S.expr += '^2'; } }
      else if (k === 'inv') { if (S.expr) { S.expr = '1÷(' + S.expr + ')'; S.fresh = false; S.err = ''; } }
      else if (k === 'neg') {
        if (!S.expr) { S.expr = '−'; }
        else if (/^−?[0-9.]+$/.test(S.expr)) S.expr = S.expr.charAt(0) === '−' ? S.expr.slice(1) : '−' + S.expr;
        else S.expr = '−(' + S.expr + ')';
        S.fresh = false; S.err = '';
      }
      else if (k === 'back') {
        if (S.fresh) { S.expr = ''; S.sub = ''; S.fresh = false; }
        else { var m = FN_END.exec(S.expr); S.expr = m ? S.expr.slice(0, S.expr.length - m[0].length) : S.expr.slice(0, -1); }
        S.err = '';
      }
      else if (k === 'clear') { S.expr = ''; S.sub = ''; S.err = ''; S.fresh = false; }
      else if (k === 'eq') { equals(); }
      refresh();
    }
    function handleCaret() {
      var last = S.expr.slice(-1);
      S.err = ''; S.fresh = false;
      if (!S.expr || last === '(') return;
      if (OPS[last] || last === '−') { S.expr = S.expr.slice(0, -1) + '^'; return; }
      S.expr += '^';
    }

    function equals() {
      if (!S.expr) return;
      try {
        var v = evaluate(S.expr, S.deg), r = fmtNum(v);
        var shown = S.expr + (openCount() > 0 ? new Array(openCount() + 1).join(')') : '');
        S.hist.unshift({ e: shown, r: r, ts: Date.now() });
        if (S.hist.length > 50) S.hist.length = 50;
        PD.put('calc_history', S.hist);
        S.sub = shown + ' ='; S.expr = r.replace('-', '−'); S.fresh = true; S.err = '';
      } catch (e) { S.err = e.message || t('Invalid input'); }
    }

    function memory(m) {
      var v = currentValue();
      if (m === 'MC') S.mem = null;
      else if (m === 'MR') { if (S.mem !== null) { append(S.mem < 0 ? '(−' + fmtNum(-S.mem) + ')' : fmtNum(S.mem)); } }
      else {
        if (v === null) { PD.ui.toast(t('Enter a valid number first'), 'error'); return; }
        S.mem = (S.mem || 0) + (m === 'M+' ? v : -v);
      }
      refresh();
    }

    function refresh() {
      angleBtn.textContent = S.deg ? 'DEG' : 'RAD';
      angleBtn.className = 'calc-chip';
      memEl.style.visibility = S.mem === null ? 'hidden' : 'visible';
      memEl.title = S.mem === null ? '' : 'M = ' + fmtNum(S.mem);
      var text = S.expr || '0';
      disp.textContent = text;
      var len = text.length;
      disp.style.fontSize = len > 22 ? '1.15rem' : len > 14 ? '1.6rem' : len > 9 ? '2.1rem' : '2.7rem';
      disp.classList.toggle('err', !!S.err);
      if (S.err) subEl.textContent = S.err;
      else if (S.fresh) subEl.textContent = S.sub;
      else {
        var v = /[+−×÷^!%(a-zπ]/.test(S.expr.slice(1)) ? currentValue() : null;
        subEl.textContent = v === null ? '' : '= ' + fmtNum(v);
      }
      subEl.classList.toggle('err', !!S.err);
      root.classList.toggle('hist-open', S.showHist);
      renderHist();
    }

    function renderHist() {
      PD.clear(histEl);
      histEl.appendChild(h('div', { class: 'calc-hist-head' }, h('span', { text: t('History') }),
        h('button', { class: 'btn sm ghost', disabled: S.hist.length ? null : true, text: t('Clear'), onclick: function () { S.hist = []; PD.put('calc_history', []); refresh(); } }),
        h('button', { class: 'ibtn', title: t('Close'), 'aria-label': t('Close'), html: PD.ic('close'), onclick: function () { S.showHist = false; refresh(); } })));
      var list = h('div', { class: 'calc-hist-list' });
      if (!S.hist.length) list.appendChild(PD.ui.empty('history', t('No history yet'), t('Your calculations appear here.')));
      S.hist.forEach(function (it) {
        list.appendChild(h('button', { class: 'calc-hist-item', title: t('Use this result'), onclick: function () {
          S.expr = it.r.replace('-', '−'); S.sub = it.e + ' ='; S.fresh = true; S.err = ''; S.showHist = false; refresh();
        } }, h('span', { class: 'e', text: it.e + ' =' }), h('span', { class: 'r', text: it.r })));
      });
      histEl.appendChild(list);
    }

    /* hardware keyboard */
    function onKey(e) {
      if (!win.el.classList.contains('active') || win.min) return;
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { copyText(resultText()); e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key, map = { '*': '×', '/': '÷', '-': '−', '+': '+', '^': '^', '(': '(', ')': ')', '!': '!', '%': 'pct', '.': '.', ',': '.' };
      if (/^[0-9]$/.test(k)) press(k);
      else if (map[k] !== undefined) press(map[k]);
      else if (k === 'Enter' || k === '=') press('eq');
      else if (k === 'Backspace') press('back');
      else if (k === 'Escape' || k === 'Delete') press('clear');
      else if (k === 'p' && S.sci) press('π');
      else return;
      e.preventDefault();
      if (document.activeElement && document.activeElement.blur && /BUTTON/.test(document.activeElement.tagName)) document.activeElement.blur();
    }
    document.addEventListener('keydown', onKey);
    win.onClose(function () { document.removeEventListener('keydown', onKey); });

    buildPad();
    if (S.sci && win.w < 520 && !win.max) setSci(true); else refresh();
    win.calc = { press: press, state: S };
  }

  PD.apps.calculator = { id: 'calculator', name: 'Calculator', icon: 'calculator', size: [360, 540], min: [320, 440], multi: false, mount: mount };
  PD.calcEvaluate = evaluate;

  if (PD.i18nAdd) PD.i18nAdd({
    'Scientific': 'Ilmiah', 'Copy result': 'Salin hasil', 'Copied': 'Tersalin', 'Could not copy': 'Tidak dapat menyalin',
    'Invalid input': 'Input tidak valid', 'Cannot divide by zero': 'Tidak bisa dibagi nol', 'Undefined': 'Tidak terdefinisi', 'Math error': 'Kesalahan matematika',
    'Enter a valid number first': 'Masukkan angka yang valid dulu', 'No history yet': 'Belum ada riwayat', 'Your calculations appear here.': 'Perhitungan Anda muncul di sini.',
    'Clear': 'Bersihkan', 'Use this result': 'Gunakan hasil ini'
  });
})();
