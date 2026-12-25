/* PrismaDroid dex - window manager: real multi-window engine (drag, resize, snap, minimize, maximize, focus, Alt+Tab). */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var wm = PD.wm = { list: [], z: 20, seq: 0, active: null, hidden: [] };
  var MINW = 300, MINH = 200, TITLE_H = 32;

  function layer() { return document.getElementById('windows-layer'); }
  function area() {
    var S = PD.stageSize();
    return { w: S.w, h: S.h - (PD.tbHeight ? PD.tbHeight() : 40) };
  }
  wm.area = area;
  wm.byApp = function (id) { return wm.list.filter(function (w) { return w.appId === id && !w.closing; }); };
  wm.visible = function () { return wm.list.filter(function (w) { return !w.min && !w.closing && (!PD.desk || PD.desk.here(w)); }); };
  wm.byAppHere = function (id) { return wm.list.filter(function (w) { return w.appId === id && !w.closing && (!PD.desk || PD.desk.here(w)); }); };

  /* ---- open ------------------------------------------------------------------------------ */
  wm.open = function (appId, args) {
    var app = PD.apps[appId];
    if (!app) return null;
    if (!app.multi) {
      var ex = wm.byApp(appId)[0];
      if (ex) {
        ex.args = Object.assign(ex.args || {}, args || {});
        if (app.onArgs) app.onArgs(ex, args || {});
        wm.focus(ex);
        return ex;
      }
    }
    var A = area();
    var sz = app.size || [760, 480];
    var saved = PD.winState[appId];
    /* A size saved while the soft keyboard squeezed the screen (or a bad resize) must not make the next window
       open short and cropped: fall back to the app's normal size when the saved one is much smaller. */
    if (saved && ((saved.h || 0) < sz[1] * 0.75 || (saved.w || 0) < sz[0] * 0.75)) {
      saved = { x: saved.x, y: saved.y, w: sz[0], h: sz[1] };
    }
    var w = PD.clamp((saved && saved.w) || sz[0], (app.min || [MINW, MINH])[0], Math.max(MINW, A.w - 8));
    var hh = PD.clamp((saved && saved.h) || sz[1], (app.min || [MINW, MINH])[1], Math.max(MINH, A.h - 8));
    var n = wm.list.length % 6;
    var x = Math.round((A.w - w) / 2 + (n - 2) * 26), y = Math.round((A.h - hh) / 2 + (n - 2) * 22 - 6);
    if (saved && saved.x !== undefined && !wm.byApp(appId).length) { x = saved.x; y = saved.y; }
    x = PD.clamp(x, -w + 140, A.w - 140); y = PD.clamp(y, 0, Math.max(0, A.h - TITLE_H));

    var win = {
      id: 'w' + (++wm.seq), appId: appId, app: app, args: args || {}, x: x, y: y, w: w, h: hh,
      openedAt: Date.now(), max: false, snap: null, min: false, closing: false, z: ++wm.z, _cleanups: [], restoreRect: null
    };
    var titleText = h('span', { class: 'w-title', text: t(app.name) });
    var btnMin = h('button', { class: 'wbtn', title: t('Minimize'), 'aria-label': 'Minimize', html: PD.ic('min'), onclick: function (e) { e.stopPropagation(); wm.minimize(win); } });
    var btnMax = h('button', { class: 'wbtn', title: t('Maximize'), 'aria-label': 'Maximize', html: PD.ic('max'), onclick: function (e) { e.stopPropagation(); wm.toggleMax(win); } });
    var btnClose = h('button', { class: 'wbtn close', title: t('Close'), 'aria-label': 'Close', html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); wm.close(win); } });
    var bar = h('div', { class: 'w-bar' }, PD.ai(app.icon || appId, 'w-ic'), titleText, h('div', { class: 'w-spacer' }), btnMin, btnMax, btnClose);
    var body = h('div', { class: 'w-body' });
    var el = h('div', { class: 'win opening', 'data-win': win.id, role: 'dialog' }, bar, body);
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(function (d) { el.appendChild(h('i', { class: 'rz rz-' + d, 'data-d': d })); });
    win.el = el; win.bar = bar; win.body = body; win.titleEl = titleText; win.btnMax = btnMax;
    win.setTitle = function (s) { titleText.textContent = s; wm.emit(); };
    win.close = function () { wm.close(win); };
    win.onClose = function (fn) { win._cleanups.push(fn); };
    win.on = function (ev, fn) { win._cleanups.push(PD.on(ev, fn)); };

    layer().appendChild(el);
    apply(win);
    wm.list.push(win);
    PD.emit('win:created', win);
    bindDrag(win); bindResize(win);
    el.addEventListener('pointerdown', function () { if (wm.active !== win) wm.focus(win); }, true);
    PD.ctx(bar, function (mx, my) { windowMenu(win, mx, my); });
    PD.dbl(bar, function (e) { if (!e.target.closest('.wbtn')) wm.toggleMax(win); });

    try { app.mount(win); } catch (err) { console.error('mount ' + appId, err); body.textContent = 'This app could not start.'; }
    if (saved && saved.max && !PD.winState._skipMax) { wm.toggleMax(win, true); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('opening'); }); });
    wm.focus(win);
    PD.recent.add({ type: 'app', id: appId, name: app.name });
    if (PD.sound) PD.sound.appOpen(appId);
    return win;
  };

  function apply(win) {
    var s = win.el.style;
    s.left = Math.round(win.x) + 'px'; s.top = Math.round(win.y) + 'px';
    s.width = Math.round(win.w) + 'px'; s.height = Math.round(win.h) + 'px';
    s.zIndex = win.z;
    win.el.classList.toggle('max', win.max);
    win.el.classList.toggle('snapped', !!win.snap);
    var mx = win.btnMax;
    if (mx) {
      var isMax = !!(win.max || win.snap);
      if (win._mxState !== isMax) {
        win._mxState = isMax;
        mx.innerHTML = PD.ic(isMax ? 'restore' : 'max');
        mx.title = isMax ? t('Restore') : t('Maximize');
      }
    }
    PD.emit('win:geom', win);
  }
  wm.apply = apply;

  /* ---- focus / z-order ------------------------------------------------------------------- */
  wm.focus = function (win) {
    if (!win || win.closing) return;
    if (PD.desk && win.desk && !PD.desk.here(win)) PD.desk.switchTo(win.desk);
    if (win.min) wm.restoreMin(win);
    win.z = ++wm.z; win.el.style.zIndex = win.z;
    wm.list.forEach(function (w) { w.el.classList.toggle('active', w === win); });
    wm.active = win;
    PD.emit('win:focus', win);
    wm.emit();
  };
  wm.top = function () {
    var v = wm.visible().sort(function (a, b) { return b.z - a.z; });
    return v[0] || null;
  };
  wm.emit = function () { PD.emit('wm'); };

  wm.minimize = function (win) {
    if (win.min || win.closing) return;
    win.min = true; win.el.classList.add('min');
    if (wm.active === win) { wm.active = null; var nx = wm.top(); if (nx) wm.focus(nx); else wm.list.forEach(function (w) { w.el.classList.remove('active'); }); }
    wm.emit();
  };
  wm.restoreMin = function (win) {
    if (!win.min) return;
    win.min = false; win.el.classList.remove('min'); wm.emit();
  };
  wm.minimizeAll = function () {
    var vis = wm.visible();
    if (vis.length) { wm.hidden = vis.slice(); vis.forEach(function (w) { wm.minimize(w); }); }
    else { var hh = wm.hidden.filter(function (w) { return wm.list.indexOf(w) >= 0; }); hh.forEach(function (w) { wm.restoreMin(w); }); wm.hidden = []; if (hh.length) wm.focus(hh[hh.length - 1]); }
  };
  wm.toggleMax = function (win, force) {
    if (win.closing) return;
    var A = area();
    if (win.max || win.snap) {
      var r = win.restoreRect || { x: 60, y: 30, w: 720, h: 460 };
      win.max = false; win.snap = null; win.x = r.x; win.y = r.y; win.w = r.w; win.h = r.h;
    } else {
      win.restoreRect = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.max = true; win.x = 0; win.y = 0; win.w = A.w; win.h = A.h;
    }
    apply(win); save(win); wm.emit();
  };
  wm.snapTo = function (win, side) {
    var A = area();
    if (!win.max && !win.snap) win.restoreRect = { x: win.x, y: win.y, w: win.w, h: win.h };
    win.max = side === 'max'; win.snap = side === 'max' ? null : side;
    if (side === 'max') { win.x = 0; win.y = 0; win.w = A.w; win.h = A.h; }
    else { win.w = Math.round(A.w / 2); win.h = A.h; win.y = 0; win.x = side === 'left' ? 0 : A.w - win.w; }
    apply(win); save(win); wm.emit();
  };
  wm.close = function (win) {
    if (win.closing) return;
    if (win.app.beforeClose && win.app.beforeClose(win) === false) return;
    win.closing = true;
    save(win, true);
    win._cleanups.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    win._cleanups = [];
    win.el.classList.add('closing');
    var idx = wm.list.indexOf(win); if (idx >= 0) wm.list.splice(idx, 1);
    if (wm.active === win) { wm.active = null; var nx = wm.top(); if (nx) wm.focus(nx); }
    setTimeout(function () { win.el.remove(); }, 170);
    PD.emit('win:closed', win);
    wm.emit();
  };
  wm.closeAll = function () { wm.list.slice().forEach(function (w) { wm.close(w); }); };
  wm.cycle = function (dir) {
    var order = wm.list.filter(function (w) { return !w.closing; }).sort(function (a, b) { return a.z - b.z; });
    if (order.length < 2) return;
    var next = dir < 0 ? order[0] : order[order.length - 2]; /* forward: the one below the top; backward: the oldest */
    wm.focus(next);
  };

  /* ---- context menu on the title bar ---------------------------------------------------- */
  function windowMenu(win, x, y) {
    PD.ui.menu(x, y, [
      { label: t('Minimize'), icon: 'min', action: function () { wm.minimize(win); } },
      { label: win.max || win.snap ? t('Restore') : t('Maximize'), icon: win.max || win.snap ? 'restore' : 'max', action: function () { wm.toggleMax(win); } },
      { label: 'Snap left', icon: 'arrow-left', action: function () { wm.snapTo(win, 'left'); } },
      { label: 'Snap right', icon: 'arrow-right', action: function () { wm.snapTo(win, 'right'); } },
      { sep: true },
      { label: t('Close'), icon: 'close', danger: true, action: function () { wm.close(win); } }
    ]);
  }

  /* ---- persistence (WINDOWS table) ------------------------------------------------------- */
  var saveTimers = {};
  function save(win, now) {
    if (win.min && !now) return;
    var go = function () {
      var r = (win.max || win.snap) && win.restoreRect ? win.restoreRect : { x: win.x, y: win.y, w: win.w, h: win.h };
      PD.winState[win.appId] = { x: r.x, y: r.y, w: r.w, h: r.h, max: !!win.max };
      PD.call('saveWindowState', win.appId, win.max ? 'maximized' : 'normal', Math.round(r.x) + ',' + Math.round(r.y), Math.round(r.w) + ',' + Math.round(r.h));
    };
    clearTimeout(saveTimers[win.appId]);
    if (now) go(); else saveTimers[win.appId] = setTimeout(go, 400);
  }
  wm.loadStates = function () {
    var r = PD.call('getWindowStates');
    PD.winState = {};
    if (r.ok && r.windows) {
      Object.keys(r.windows).forEach(function (id) {
        var o = r.windows[id], p = String(o.position || '').split(','), s = String(o.size || '').split(',');
        var x = parseInt(p[0], 10), y = parseInt(p[1], 10), w = parseInt(s[0], 10), hh = parseInt(s[1], 10);
        if (!isNaN(w) && !isNaN(hh)) PD.winState[id] = { x: isNaN(x) ? undefined : x, y: isNaN(y) ? undefined : y, w: w, h: hh, max: o.state === 'maximized' };
      });
    }
  };

  /* ---- drag & snap ----------------------------------------------------------------------- */
  function bindDrag(win) {
    var bar = win.bar;
    bar.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.wbtn, .st-hsearch, .br-tab, .br-tab-add') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var startX = e.clientX, startY = e.clientY, moved = false, zone = null;
      var sx = win.x, sy = win.y;
      var wasMax = win.max || win.snap;
      try { bar.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      var prev = document.getElementById('snap-preview'), geomRaf = 0, dragRaf = 0, bx = win.x, by = win.y;
      function paintDrag() {
        dragRaf = 0;
        win.el.style.transform = 'translate3d(' + Math.round(win.x - bx) + 'px,' + Math.round(win.y - by) + 'px,0)';
        PD.emit('win:geom', win);
      }
      function mv(ev) {
        var dx = (ev.clientX - startX) / PD.s, dy = (ev.clientY - startY) / PD.s;
        var A = area();
        if (!moved) {
          if (Math.abs(dx) + Math.abs(dy) < 5) return;
          moved = true; win.el.classList.add('dragging'); if (PD.perf) PD.perf.busy(true);
          if (wasMax) {
            var r = win.restoreRect || { w: 720, h: 460, x: 60, y: 30 };
            var ratio = PD.clamp((startX / PD.s - win.x) / Math.max(1, win.w), 0.1, 0.9);
            win.max = false; win.snap = null; win.w = r.w; win.h = r.h;
            sx = startX / PD.s - win.w * ratio; sy = 0;
            startX = ev.clientX; startY = ev.clientY; dx = 0; dy = 0;
            apply(win); bx = win.x; by = win.y;
          }
        }
        win.x = PD.clamp(sx + dx, -win.w + 140, A.w - 140);
        win.y = PD.clamp(sy + dy, 0, Math.max(0, A.h - TITLE_H));
        if (!dragRaf) dragRaf = requestAnimationFrame(paintDrag);
        var px = ev.clientX / PD.s, py = ev.clientY / PD.s;
        var nz = py < 5 ? 'max' : px < 6 ? 'left' : px > A.w - 6 ? 'right' : null;
        if (nz !== zone) {
          zone = nz;
          if (!zone) prev.classList.remove('show');
          else {
            prev.style.cssText = zone === 'max' ? 'left:4px;top:4px;width:' + (A.w - 8) + 'px;height:' + (A.h - 8) + 'px'
              : 'top:4px;height:' + (A.h - 8) + 'px;width:' + (A.w / 2 - 8) + 'px;' + (zone === 'left' ? 'left:4px' : 'left:' + (A.w / 2 + 4) + 'px');
            prev.classList.add('show');
          }
        }
      }
      function up() {
        bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up);
        if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
        win.el.style.transform = ''; win.el.style.left = Math.round(win.x) + 'px'; win.el.style.top = Math.round(win.y) + 'px';
        win.el.classList.remove('dragging'); prev.classList.remove('show');
        if (moved && PD.perf) PD.perf.busy(false);
        if (moved) { if (zone) wm.snapTo(win, zone); else { save(win); wm.emit(); } }
      }
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
    });
  }

  /* ---- resize ---------------------------------------------------------------------------- */
  /* 6.2.3: by default an outline follows the finger and the window is resized once on release. Resizing the real
     window (a big WebView subtree under a fractional scale transform, with blur layers behind it) on every frame
     made low-end GPUs drop layers (flicker, vanishing taskbar). Settings > Power > "Live window resize" restores
     the old behaviour. */
  var rzGhost = null;
  function ghostEl() {
    if (rzGhost && rzGhost.parentNode) return rzGhost;
    rzGhost = document.createElement('div'); rzGhost.id = 'rz-ghost';
    (PD.$('#windows-layer') || document.body).appendChild(rzGhost);
    return rzGhost;
  }
  function bindResize(win) {
    PD.$$('.rz', win.el).forEach(function (hd) {
      hd.addEventListener('pointerdown', function (e) {
        if (win.max || (e.pointerType === 'mouse' && e.button !== 0)) return;
        e.preventDefault(); e.stopPropagation();
        wm.focus(win);
        var d = hd.getAttribute('data-d'), sx = e.clientX, sy = e.clientY;
        var o = { x: win.x, y: win.y, w: win.w, h: win.h };
        var cur = { x: o.x, y: o.y, w: o.w, h: o.h };
        var live = PD.getBool('live_resize', false);
        var min = win.app.min || [MINW, MINH], A = area();
        hd.setPointerCapture(e.pointerId);
        win.el.classList.add('resizing'); if (live && PD.perf) PD.perf.busy(true);
        var rzRaf = 0, gh = null;
        function paint() {
          rzRaf = 0;
          if (live) { win.x = cur.x; win.y = cur.y; win.w = cur.w; win.h = cur.h; win.snap = null; apply(win); return; }
          if (!gh) { gh = ghostEl(); gh.style.display = 'block'; }
          gh.style.transform = 'translate(' + Math.round(cur.x) + 'px,' + Math.round(cur.y) + 'px)';
          gh.style.width = Math.round(cur.w) + 'px'; gh.style.height = Math.round(cur.h) + 'px';
        }
        if (!live) paint();
        function mv(ev) {
          var dx = (ev.clientX - sx) / PD.s, dy = (ev.clientY - sy) / PD.s;
          var x = o.x, y = o.y, w = o.w, hh = o.h;
          if (d.indexOf('e') >= 0) w = Math.max(min[0], o.w + dx);
          if (d.indexOf('s') >= 0) hh = Math.max(min[1], o.h + dy);
          if (d.indexOf('w') >= 0) { w = Math.max(min[0], o.w - dx); x = o.x + (o.w - w); }
          if (d.indexOf('n') >= 0) { hh = Math.max(min[1], o.h - dy); y = o.y + (o.h - hh); if (y < 0) { hh += y; y = 0; } }
          hh = Math.min(hh, A.h - y + 40);
          if (d.indexOf('e') >= 0 && x + w > A.w + 40) w = Math.max(min[0], A.w + 40 - x);
          if (d.indexOf('w') >= 0 && x > A.w - 140) { x = A.w - 140; w = Math.max(min[0], o.x + o.w - x); }
          cur.x = x; cur.y = y; cur.w = w; cur.h = hh;
          if (!rzRaf) rzRaf = requestAnimationFrame(paint);
        }
        function up() {
          hd.removeEventListener('pointermove', mv); hd.removeEventListener('pointerup', up); hd.removeEventListener('pointercancel', up);
          if (rzRaf) { cancelAnimationFrame(rzRaf); rzRaf = 0; }
          if (gh) gh.style.display = 'none';
          win.x = cur.x; win.y = cur.y; win.w = cur.w; win.h = cur.h; win.snap = null;
          apply(win); if (live && PD.perf) PD.perf.busy(false);
          win.el.classList.remove('resizing'); save(win); PD.emit('win:resized', win);
        }
        hd.addEventListener('pointermove', mv); hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
      });
    });
  }


  /* ---- layout snapshot --------------------------------------------------------------------------
     Remembers which internal windows are open and where, so the desktop can put them back after the WebView
     crashed or Android killed the process while another app was in front. Layout only: what is typed inside an
     app is not stored. Cleared automatically when the session ends (closeAll empties it). */
  var SNAP_KEY = 'pd.wm.snapshot.v1', snapTimer = 0;
  function snapWrite() {
    if (!PD.session || !PD.session.active) return;
    var items = wm.list.filter(function (w) { return !w.closing; }).sort(function (a, b) { return a.z - b.z; }).map(function (w) {
      var r = (w.max || w.snap) && w.restoreRect ? w.restoreRect : { x: w.x, y: w.y, w: w.w, h: w.h };
      return { app: w.appId, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h), max: !!w.max, snap: w.snap || null, min: !!w.min };
    });
    try { localStorage.setItem(SNAP_KEY, JSON.stringify({ t: Date.now(), items: items })); } catch (e) { /* storage may be unavailable */ }
  }
  PD.on('wm', function () { clearTimeout(snapTimer); snapTimer = setTimeout(snapWrite, 500); });
  /* returns how many windows were reopened; `force` skips the freshness check (used right after a crash recovery) */
  wm.restoreSnapshot = function (force) {
    if (wm.list.length) return 0;
    var raw, snap;
    try { raw = localStorage.getItem(SNAP_KEY); snap = raw ? JSON.parse(raw) : null; } catch (e) { return 0; }
    if (!snap || !snap.items || !snap.items.length) return 0;
    if (!force && Date.now() - snap.t > 10 * 60000) return 0;
    var A = area(), n = 0;
    snap.items.slice(0, 12).forEach(function (it, idx) { setTimeout(function () { if (!PD.session || !PD.session.active) return; restoreOne(it, A); if (idx === Math.min(snap.items.length, 12) - 1) { var top = wm.top(); if (top) wm.focus(top); } }, idx * 150); });
    return snap.items.length;
  };
  function restoreOne(it, A) {
    var n = 0;
    (function () {
      var win = null;
      try { win = PD.apps[it.app] ? wm.open(it.app) : null; } catch (e) { console.error('restore ' + it.app, e); }
      if (!win) return;
      n++;
      var w = PD.clamp(Number(it.w) || win.w, (win.app.min || [MINW, MINH])[0], Math.max(MINW, A.w - 4));
      var hh = PD.clamp(Number(it.h) || win.h, (win.app.min || [MINW, MINH])[1], Math.max(MINH, A.h));
      win.w = w; win.h = hh;
      win.x = PD.clamp(Number(it.x) || 0, -w + 140, A.w - 140); win.y = PD.clamp(Number(it.y) || 0, 0, Math.max(0, A.h - TITLE_H));
      apply(win);
      if (it.snap === 'left' || it.snap === 'right') wm.snapTo(win, it.snap);
      else if (it.max) wm.toggleMax(win);
      if (it.min) wm.minimize(win);
    })();
    return n;
  }

  /* keep windows inside the work area when the screen changes (rotation, scaling, taskbar mode) */
  PD.on('resize', function () { wm.fit(); });
  PD.on('tbchange', function () { wm.fit(); });
  wm.fit = function () {
    var A = area();
    wm.list.forEach(function (w) {
      if (w.max) { w.x = 0; w.y = 0; w.w = A.w; w.h = A.h; }
      else if (w.snap) { w.w = Math.round(A.w / 2); w.h = A.h; w.y = 0; w.x = w.snap === 'left' ? 0 : A.w - w.w; }
      else {
        w.w = Math.min(w.w, Math.max(MINW, A.w - 4)); w.h = Math.min(w.h, Math.max(MINH, A.h));
        w.x = PD.clamp(w.x, -w.w + 140, A.w - 140); w.y = PD.clamp(w.y, 0, Math.max(0, A.h - TITLE_H));
      }
      apply(w);
    });
  };

  /* Alt+Tab and Esc for physical keyboards */
  document.addEventListener('keydown', function (e) {
    if (e.altKey && e.key === 'Tab') { e.preventDefault(); wm.cycle(e.shiftKey ? -1 : 1); }
    else if (e.altKey && e.key === 'F4' && wm.active) { e.preventDefault(); wm.close(wm.active); }
  });
})();
