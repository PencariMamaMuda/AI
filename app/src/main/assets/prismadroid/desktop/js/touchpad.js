/* PrismaDroid dex - on-screen touchpad pointer: a real pointer for phones and tablets without a mouse.
   A floating touchpad moves a pointer drawn in the chosen cursor style and size (css/cursors, js/cursor.js).
     one finger drag  move the pointer          tap  left click          tap twice  double click
     tap, then drag   drag (window, selection)  hold  right click        two fingers drag  scroll
   The left / right buttons under the pad work like mouse buttons (hold the left one and slide a finger on the pad to drag).
   It sends the same pointer / mouse events a real mouse would, so every desktop app works unchanged, and a real mouse keeps working
   at the same time (the on-screen pointer hides while the real mouse moves). Nothing here touches the network or Android permissions. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var TP = PD.touchpad = {};
  var VPID = 97, SIZES = { s: [214, 92], m: [262, 132], l: [320, 184] };
  var on = false, built = false, px = 0, py = 0, down = false, downBtn = 0, downEl = null, downX = 0, downY = 0, cap = null, hoverEl = null;
  var lastClickAt = 0, lastClickX = 0, lastClickY = 0, clickCount = 0, lastMouseAt = 0, kind = '', hot = { x: 0, y: 0 };
  var cur, pad, surface, hint, bBar;

  PD.i18nAdd && PD.i18nAdd({ 'Touchpad': 'Touchpad', 'Drag to move, tap to click': 'Geser untuk menggerakkan, ketuk untuk klik', 'Two fingers to scroll, hold for right click': 'Dua jari untuk scroll, tahan untuk klik kanan', 'Pad size': 'Ukuran pad', 'Hide touchpad': 'Sembunyikan touchpad', 'Left click': 'Klik kiri', 'Right click': 'Klik kanan' });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function speed() { return clamp(PD.getNum('vp_speed', 160), 50, 400) / 100; }
  TP.enabled = function () { return on; };
  TP.pos = function () { return { x: px, y: py }; };
  /* put the pointer somewhere directly (tests, accessibility shortcuts) */
  TP.moveTo = function (x, y) { if (!on) return; px = clamp(x, 0, window.innerWidth - 1); py = clamp(y, 0, window.innerHeight - 1); lastMouseAt = 0; updateVisibility(); place(); moveEvents(); refreshKind(); };

  /* ---- synthetic input: the same events a real mouse produces ---------------------------------- */
  function fire(type, el, o) {
    if (!el) return true;
    var base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, screenX: px, screenY: py, button: 0, buttons: 0, detail: 0 }, ev;
    for (var k in o) base[k] = o[k];
    try {
      if (type.indexOf('pointer') === 0) { base.pointerId = VPID; base.pointerType = 'mouse'; base.isPrimary = true; base.width = 1; base.height = 1; ev = new PointerEvent(type, base); }
      else ev = new MouseEvent(type, base);
      return el.dispatchEvent(ev);
    } catch (e) { return true; }
  }
  function target() { return document.elementFromPoint(px, py) || document.body; }
  function chain(el) { var a = []; while (el) { a.push(el); el = el.parentElement; } return a; }
  function hoverTo(el) {
    if (el === hoverEl) return;
    var o = chain(hoverEl), n = chain(el);
    if (hoverEl) { fire('pointerout', hoverEl, { relatedTarget: el }); fire('mouseout', hoverEl, { relatedTarget: el }); }
    if (el) { fire('pointerover', el, { relatedTarget: hoverEl }); fire('mouseover', el, { relatedTarget: hoverEl }); }
    o.filter(function (x) { return n.indexOf(x) < 0; }).forEach(function (x) { fire('pointerleave', x, { bubbles: false, relatedTarget: el }); fire('mouseleave', x, { bubbles: false, relatedTarget: el }); });
    n.filter(function (x) { return o.indexOf(x) < 0; }).reverse().forEach(function (x) { fire('pointerenter', x, { bubbles: false, relatedTarget: hoverEl }); fire('mouseenter', x, { bubbles: false, relatedTarget: hoverEl }); });
    hoverEl = el;
  }
  function focusFor(el, prevented) {
    if (prevented) return;
    var f = el.closest && el.closest('input,textarea,select,button,summary,[contenteditable]:not([contenteditable="false"]),[tabindex],a[href]');
    if (f && !f.disabled) { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    else if (document.activeElement && document.activeElement !== document.body) { try { document.activeElement.blur(); } catch (e) { /* ignore */ } }
  }
  function moveEvents() {
    var el = cap || target();
    if (!down) hoverTo(el);
    var b = down ? (downBtn === 2 ? 2 : 1) : 0;
    fire('pointermove', el, { buttons: b, pressure: down ? .5 : 0 }); fire('mousemove', el, { buttons: b });
  }
  function press(btn) {
    if (down) return;
    var el = target(); hoverTo(el);
    down = true; downBtn = btn; downEl = el; downX = px; downY = py;
    var now = Date.now(); clickCount = (btn === 0 && now - lastClickAt < 380 && Math.hypot(px - lastClickX, py - lastClickY) < 14) ? clickCount + 1 : 1;
    fire('pointerdown', el, { button: btn, buttons: btn === 2 ? 2 : 1, pressure: .5, detail: clickCount });
    var ok = fire('mousedown', el, { button: btn, buttons: btn === 2 ? 2 : 1, detail: clickCount });
    focusFor(el, !ok);
    cur.classList.add('down'); refreshKind();
  }
  function release() {
    if (!down) return;
    var el = cap || target(), btn = downBtn;
    fire('pointerup', el, { button: btn, buttons: 0, detail: clickCount }); fire('mouseup', el, { button: btn, buttons: 0, detail: clickCount });
    var end = target(), near = Math.hypot(px - downX, py - downY) < 12 || end === downEl;
    if (near) {
      var host = btn === 0 ? (end.contains(downEl) ? end : downEl.contains(end) ? downEl : end) : downEl;
      if (btn === 0) { fire('click', host, { button: 0, detail: clickCount }); if (clickCount === 2) fire('dblclick', host, { button: 0, detail: 2 }); lastClickAt = Date.now(); lastClickX = px; lastClickY = py; }
      else if (btn === 2) fire('contextmenu', downEl, { button: 2, buttons: 0 });
    }
    down = false; cap = null; downEl = null; cur.classList.remove('down'); refreshKind();
  }
  function click() { press(0); release(); }
  function rightClick() { press(2); release(); }
  function scroller(el, dx, dy) {
    while (el && el !== document.documentElement && el !== document.body) {
      var cs = getComputedStyle(el), oy = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1, ox = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
      if ((dy && oy) || (dx && ox)) return el;
      el = el.parentElement;
    }
    return null;
  }
  function scrollBy(dx, dy) {
    var el = target(), ok = true;
    try { ok = el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, composed: true, view: window, clientX: px, clientY: py, deltaX: -dx, deltaY: -dy, deltaMode: 0 })); } catch (e) { /* ignore */ }
    if (!ok) return;
    var sc = scroller(el, dx, dy), s = PD.s || 1; if (sc) { sc.scrollTop -= dy / s; sc.scrollLeft -= dx / s; }
  }
  /* a synthetic pointer id has no real capture: apps asking for it get the element remembered instead of an exception */
  (function () {
    var set = Element.prototype.setPointerCapture, rel = Element.prototype.releasePointerCapture, has = Element.prototype.hasPointerCapture;
    Element.prototype.setPointerCapture = function (id) { if (id === VPID) { cap = this; return; } return set.apply(this, arguments); };
    Element.prototype.releasePointerCapture = function (id) { if (id === VPID) { if (cap === this) cap = null; return; } return rel.apply(this, arguments); };
    Element.prototype.hasPointerCapture = function (id) { if (id === VPID) return cap === this; return has.apply(this, arguments); };
  })();

  /* ---- the pointer on screen ------------------------------------------------------------------- */
  function skin(k) {
    var size = PD.cursor ? PD.cursor.size() : 32, sh = PD.cursor && (PD.cursor.shape(k, size) || PD.cursor.shape(k, size, 'win'));
    kind = k;
    if (!sh) { cur.style.backgroundImage = 'none'; return; }
    cur.style.width = cur.style.height = size + 'px';
    cur.style.backgroundImage = 'url("' + sh.src + '")'; hot = { x: sh.x, y: sh.y }; place();
  }
  function place() { cur.style.transform = 'translate3d(' + Math.round(px - hot.x) + 'px,' + Math.round(py - hot.y) + 'px,0)'; }
  function refreshKind() {
    if (!on) return;
    var el = cap || target(), k = 'default';
    try { k = PD.cursor.kindOf(getComputedStyle(el).cursor); } catch (e) { /* ignore */ }
    if (down && k === 'pointer') k = 'pointer';
    if (k !== kind) skin(k);
  }
  function updateVisibility() { if (cur) cur.classList.toggle('hide', Date.now() - lastMouseAt < 2500); }
  function moveBy(dx, dy) {
    px = clamp(px + dx, 0, window.innerWidth - 1); py = clamp(py + dy, 0, window.innerHeight - 1);
    lastMouseAt = 0; updateVisibility(); place(); moveEvents(); refreshKind();
  }

  /* ---- the touchpad panel ---------------------------------------------------------------------- */
  function padDims() { return SIZES[PD.get('vp_pad', 'm')] || SIZES.m; }
  function layoutPad(keepPos) {
    var d = padDims(); pad.style.width = d[0] + 'px'; surface.style.height = d[1] + 'px';
    var r = pad.getBoundingClientRect(), pos = String(PD.get('vp_pad_pos', '')).split(',').map(Number), x, y;
    if (keepPos && pos.length === 2 && isFinite(pos[0]) && isFinite(pos[1])) { x = pos[0]; y = pos[1]; } else { x = window.innerWidth - r.width - 14; y = window.innerHeight - r.height - 62; }
    pad.style.left = clamp(x, 4, Math.max(4, window.innerWidth - r.width - 4)) + 'px'; pad.style.top = clamp(y, 4, Math.max(4, window.innerHeight - r.height - 4)) + 'px';
  }
  function build() {
    if (built) return; built = true;
    cur = h('div', { class: 'vp-cursor hide', 'aria-hidden': 'true' });
    var g = { t0: 0, moved: 0, max: 0, two: false, long: null, drag: false, lastTap: 0 }, ptrs = {};
    surface = h('div', { class: 'vp-surface' }, hint = h('div', { class: 'vp-hint' }, h('b', { text: t('Drag to move, tap to click') }), h('span', { text: t('Two fingers to scroll, hold for right click') })));
    function count() { return Object.keys(ptrs).length; }
    function cancelLong() { if (g.long) { clearTimeout(g.long); g.long = null; } }
    surface.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { surface.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; hint.classList.add('gone'); lastMouseAt = 0; updateVisibility();
      var n = count();
      if (n === 1) {
        g.t0 = Date.now(); g.moved = 0; g.max = 1; g.two = false; g.drag = false; g.dragPend = (g.t0 - g.lastTap < 300);
        cancelLong(); g.long = setTimeout(function () { g.long = null; if (count() === 1 && g.moved < 8 && !down) { g.moved = 99; rightClick(); } }, 600);
      } else { g.max = Math.max(g.max, n); cancelLong(); }
    });
    surface.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId]; if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      var n = count();
      if (n === 1) {
        g.moved += Math.abs(dx) + Math.abs(dy);
        if (g.dragPend && g.moved > 6 && !down) { press(0); g.drag = true; }
        if (g.moved > 8) cancelLong();
        var v = Math.hypot(dx, dy), k = speed() * (1 + Math.min(2, v / 26) * .55);
        moveBy(dx * k, dy * k);
      } else if (n === 2) { g.two = g.two || Math.abs(dx) + Math.abs(dy) > 1.5; cancelLong(); scrollBy(dx / 2 * speed(), dy / 2 * speed()); }
    });
    function end(e) {
      var p = ptrs[e.pointerId]; if (!p) return; delete ptrs[e.pointerId]; cancelLong();
      if (count() > 0) return;
      var dur = Date.now() - g.t0;
      if (g.drag) { release(); g.drag = false; g.lastTap = 0; }
      else if (g.max >= 2) { if (!g.two && dur < 350) rightClick(); }
      else if (g.moved < 8 && dur < 280) { click(); g.lastTap = Date.now(); }
      else g.lastTap = 0;
      g.max = 0;
    }
    surface.addEventListener('pointerup', end); surface.addEventListener('pointercancel', end);

    var bl = h('button', { class: 'vp-btn', 'aria-label': t('Left click'), title: t('Left click') }), br = h('button', { class: 'vp-btn', 'aria-label': t('Right click'), title: t('Right click') });
    bl.addEventListener('pointerdown', function (e) { e.preventDefault(); try { bl.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } bl.classList.add('on'); lastMouseAt = 0; updateVisibility(); press(0); });
    function relL() { bl.classList.remove('on'); release(); } bl.addEventListener('pointerup', relL); bl.addEventListener('pointercancel', relL);
    br.addEventListener('pointerdown', function (e) { e.preventDefault(); br.classList.add('on'); lastMouseAt = 0; updateVisibility(); rightClick(); });
    function relR() { br.classList.remove('on'); } br.addEventListener('pointerup', relR); br.addEventListener('pointercancel', relR); br.addEventListener('pointerleave', relR);

    var bSize = h('button', { class: 'vp-ib', title: t('Pad size'), 'aria-label': t('Pad size'), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/></svg>',
      onclick: function () { var o = ['s', 'm', 'l'], i = o.indexOf(PD.get('vp_pad', 'm')); PD.put('vp_pad', o[(i + 1) % 3]); layoutPad(true); } });
    var bClose = h('button', { class: 'vp-ib', title: t('Hide touchpad'), 'aria-label': t('Hide touchpad'), html: PD.ic('close'), onclick: function () { TP.set(false); } });
    bBar = h('div', { class: 'vp-bar' }, h('span', { class: 'vp-grip', html: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="7" r="1.6"/><circle cx="15" cy="7" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="17" r="1.6"/><circle cx="15" cy="17" r="1.6"/></svg>' }), h('b', { text: t('Touchpad') }), h('span', { class: 'sp' }), bSize, bClose);
    pad = h('div', { class: 'vp-pad', role: 'group', 'aria-label': t('Touchpad') }, bBar, surface, h('div', { class: 'vp-btns' }, bl, br));
    /* drag the pad around by its title strip */
    var mv = null;
    bBar.addEventListener('pointerdown', function (e) { if (e.target.closest('.vp-ib')) return; var r = pad.getBoundingClientRect(); mv = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top }; try { bBar.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    bBar.addEventListener('pointermove', function (e) { if (!mv || mv.id !== e.pointerId) return; var r = pad.getBoundingClientRect(); pad.style.left = clamp(e.clientX - mv.ox, 4, window.innerWidth - r.width - 4) + 'px'; pad.style.top = clamp(e.clientY - mv.oy, 4, window.innerHeight - r.height - 4) + 'px'; });
    function endMv(e) { if (!mv || mv.id !== e.pointerId) return; mv = null; var r = pad.getBoundingClientRect(); PD.put('vp_pad_pos', Math.round(r.left) + ',' + Math.round(r.top)); }
    bBar.addEventListener('pointerup', endMv); bBar.addEventListener('pointercancel', endMv);
    document.body.appendChild(cur); document.body.appendChild(pad);

    /* a real mouse hides the on-screen pointer while it is moving, and it comes back when the pad is touched */
    document.addEventListener('pointermove', function (e) { if (e.isTrusted && e.pointerType === 'mouse' && on) { lastMouseAt = Date.now(); updateVisibility(); setTimeout(updateVisibility, 2600); } }, true);
    window.addEventListener('resize', function () { if (on) { px = clamp(px, 0, window.innerWidth - 1); py = clamp(py, 0, window.innerHeight - 1); place(); layoutPad(true); } });
    PD.on('cursor', function () { if (on) { var k = kind; kind = ''; skin(k || 'default'); } });
  }

  TP.set = function (v) {
    v = !!v; PD.put('vp_on', v ? '1' : '0');
    if (v === on) { if (v) layoutPad(true); return; }
    on = v;
    if (v) {
      build(); px = px || Math.round(window.innerWidth / 2); py = py || Math.round(window.innerHeight / 2);
      document.documentElement.classList.add('vp-on'); pad.hidden = false; cur.hidden = false; kind = ''; layoutPad(true); skin('default'); lastMouseAt = 0; updateVisibility(); hint.classList.remove('gone');
      setTimeout(function () { if (hint) hint.classList.add('gone'); }, 5000);
      PD.call('setVirtualCursorEnabled', false);                    /* the Android overlay would draw a second arrow under the finger */
    } else {
      if (built) { pad.hidden = true; cur.hidden = true; } document.documentElement.classList.remove('vp-on');
      if (down) release(); hoverTo(null);
      PD.call('setVirtualCursorEnabled', PD.getBool('virtual_cursor', true));
    }
    PD.emit('touchpad', on);
  };
  TP.toggle = function () { TP.set(!on); };
  /* start on its own when it was left on */
  function init() { if (PD.getBool('vp_on', false)) TP.set(true); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  PD.on('session:start', function () { if (PD.getBool('vp_on', false) && !on) TP.set(true); else if (on) PD.call('setVirtualCursorEnabled', false); });
})();
