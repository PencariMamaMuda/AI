/* PrismaDroid dex - pointer appearance. Windows-style cursors (white, black, inverted), the new "Vector" pack (black glyphs with a
   white outline: arrow, hand, grab, I-beam, zoom, move, resize) and Android's own pointer icons. Shapes live in js/cursor-data.js
   (32 px grid) and are rendered at ANY size from 12 to 96 px, so the pointer can be made smaller than before.
   The same shapes are used by the on-screen touchpad pointer (js/touchpad.js) and by the touch pointer drawn by the Android app.
   Honest limit: whether the WebView draws a custom cursor image for a real mouse depends on the installed Android System WebView;
   where it does not, the CSS falls back to the matching system pointer shape automatically. */
(function () {
  'use strict';
  var PD = window.Prisma, C = PD.cursor = {};
  var STYLES = { win: 'Windows 11 (white)', black: 'Windows (black)', inverted: 'Windows (inverted)', vector: 'Vector pack', system: 'Android system pointer', breeze: 'KDE Breeze (system shape)' };
  var KINDS = ['default', 'pointer', 'text', 'ew', 'ns', 'nwse', 'nesw', 'move', 'wait', 'progress', 'not-allowed', 'help', 'crosshair', 'grab', 'grabbing', 'zoom-in', 'zoom-out'];
  C.STYLES = STYLES; C.KINDS = KINDS; C.MIN = 12; C.MAX = 96; C.sizes = [12, 16, 20, 24, 32, 40, 48, 64, 96];
  C.style = function () { var v = PD.get('cursor_style', 'win'); return STYLES[v] ? v : 'win'; };
  C.size = function () { var n = parseInt(PD.get('cursor_size', '32'), 10); return isNaN(n) ? 32 : Math.max(C.MIN, Math.min(C.MAX, n)); };
  function dataStyle(s) { s = s || C.style(); return s === 'breeze' || s === 'system' ? 'system' : s; }

  /* one shape at a pixel size: { svg, src (data URI), url (css url()), x, y, kw } - null for the Android system style */
  C.shape = function (kind, size, style) {
    var D = PD.cursorData, st = dataStyle(style); size = Math.round(size || C.size());
    if (st === 'system') st = 'win';
    var sh = D && D[st] && D[st][kind]; if (!sh) return null;
    var svg = sh.s.replace(/@/g, String(size)), src = 'data:image/svg+xml,' + encodeURIComponent(svg);
    var x = Math.max(0, Math.min(size - 1, Math.round(sh.x * size / 32))), y = Math.max(0, Math.min(size - 1, Math.round(sh.y * size / 32)));
    return { svg: svg, src: src, url: 'url("' + src + '")', x: x, y: y, kw: sh.k };
  };
  /* the CSS keyword a pointer shape stands for -> our shape name (used by the touchpad pointer to follow the element under it) */
  C.kindOf = function (css) {
    var kw = String(css || 'default').split(',').pop().trim().toLowerCase();
    if (kw === 'auto' || kw === 'default' || kw === 'inherit') return 'default';
    var map = { pointer: 'pointer', text: 'text', 'vertical-text': 'text', grab: 'grab', grabbing: 'grabbing', move: 'move', 'all-scroll': 'move', 'ew-resize': 'ew', 'col-resize': 'ew', 'e-resize': 'ew', 'w-resize': 'ew',
      'ns-resize': 'ns', 'row-resize': 'ns', 'n-resize': 'ns', 's-resize': 'ns', 'nwse-resize': 'nwse', 'nw-resize': 'nwse', 'se-resize': 'nwse', 'nesw-resize': 'nesw', 'ne-resize': 'nesw', 'sw-resize': 'nesw',
      'not-allowed': 'not-allowed', 'no-drop': 'not-allowed', wait: 'wait', progress: 'progress', help: 'help', crosshair: 'crosshair', cell: 'crosshair', 'zoom-in': 'zoom-in', 'zoom-out': 'zoom-out' };
    return map[kw] || 'default';
  };

  var dyn = null;
  function build() {
    if (!dyn) { dyn = document.createElement('style'); dyn.id = 'pd-cursor-dyn'; document.head.appendChild(dyn); }
    var st = dataStyle(), size = C.size(), css = '';
    if (st !== 'system') {
      css = 'html[data-cursor="' + st + '"][data-cursor-dyn][data-cursor-size]{';
      KINDS.forEach(function (k) { var s = C.shape(k, size, st); if (s) css += '--cur-' + k + ':' + s.url + ' ' + s.x + ' ' + s.y + ',' + s.kw + ';'; });
      css += '}';
    }
    dyn.textContent = css;
  }
  C.apply = function () {
    var d = document.documentElement;
    d.setAttribute('data-cursor', dataStyle()); d.setAttribute('data-cursor-size', String(C.size())); d.setAttribute('data-cursor-dyn', '1');
    build();
    /* the touch pointer that the Android app draws follows the same size (scale 1.0 = 32 px) */
    try { PD.call('setCursorScale', C.size() / 32); } catch (e) { /* older shell without the bridge */ }
    PD.emit('cursor');
  };
  C.set = function (style, size) {
    if (style) PD.put('cursor_style', STYLES[style] ? style : 'win');
    if (size) { var n = parseInt(size, 10); PD.put('cursor_size', String(isNaN(n) ? 32 : Math.max(C.MIN, Math.min(C.MAX, n)))); }
    C.apply();
  };
  /* busy pointer while something slow runs (used when launching apps) */
  C.busy = function (on) { document.documentElement.classList.toggle('cur-busy', !!on); };
  C.apply();
  PD.on('session:start', C.apply);
  PD.on('cfg:cursor_style', C.apply); PD.on('cfg:cursor_size', C.apply);
})();
