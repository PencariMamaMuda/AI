/* PrismaDroid dex - floating windows for installed Android apps (via Shizuku).

   Layers (nothing here controls other apps directly - the WebView cannot):
     1. this file ........ UI + state in HTML/JS (taskbar buttons, menus, window records)
     2. NativeBridge ..... Java methods freeform*()  (whitelisted JavascriptInterface)
     3. FreeformManager .. Shizuku lifecycle: binder, permission, bindUserService
     4. FreeformService .. runs in the Shizuku process (shell UID 2000): `am start --windowingMode 5`,
                           `am task resize`, `dumpsys activity activities`.
   Real Android windows are drawn by the system ABOVE the launcher, so HTML cannot draw their title bar.
   Move/resize/snap are therefore exposed as taskbar menu actions and as PD.freeform.setRect(). */
(function () {
  'use strict';
  var PD = window.Prisma, N = PD.native, h = PD.h, t = function (s) { return PD.t(s); };
  var F = PD.freeform = { status: { state: 'unknown' }, wins: {} };

  var MSG = {
    unknown: 'Checking...',
    unsupported_android: 'Floating windows need Android 10 or newer.',
    shizuku_not_installed: 'Install the Shizuku app first.',
    shizuku_not_running: 'PrismaDroid cannot reach Shizuku. Make sure Shizuku says "is running", then close and reopen PrismaDroid; PrismaDroid must appear in Shizuku > Authorized apps.',
    shizuku_too_old: 'Update Shizuku to version 11 or newer.',
    permission_needed: 'Allow PrismaDroid in the Shizuku prompt. If no prompt appears, open Shizuku > Authorized apps and allow it.',
    permission_denied: 'Access was denied with "don\'t ask again", so Shizuku will not show the prompt. Open Shizuku > Authorized apps, switch PrismaDroid on, then come back here.',
    granted_unbound: 'Connecting to the Shizuku service...',
    connecting: 'Connecting to the Shizuku service...',
    ready: 'Ready: floating windows are available.'
  };
  MSG.provider_missing = 'PrismaDroid\'s Shizuku connector is not registered in this build, so Shizuku cannot reach the app. Install the latest PrismaDroid build, open it again, then press Refresh.';
  F.message = function (state) {
    if (state === 'shizuku_not_running' && F.status && F.status.providerOk === false) return MSG.provider_missing;
    return MSG[state] || String(state);
  };
  F.enabled = function () { return PD.getBool('freeform_enabled', false); };
  F.ready = function () { return F.status.state === 'ready'; };

  /* ---- state --------------------------------------------------------------------------------------- */
  F.refresh = function () {
    var r = N.call('freeformStatus');
    if (r && r.ok) { F.status = r; PD.emit('freeform:status', F.status); }
    return F.status;
  };
  N.on('freeform', function (d) {
    if (!d || !d.state) return;
    F.status = d; PD.emit('freeform:status', d);
    if (d.state === 'ready') F.sync();
  });
  N.on('host', function (d) { if (d && d.state === 'resume') { F.refresh(); F.sync(); } });

  function waitReady(ms) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function poll() {
        var s = F.refresh();
        if (s.state === 'ready') return resolve(true);
        var dead = s.state === 'permission_denied' || s.state === 'shizuku_not_running' || s.state === 'shizuku_not_installed' ||
          s.state === 'shizuku_too_old' || s.state === 'unsupported_android' ||
          (s.state === 'granted_unbound' && !!s.bindError);
        if (dead || Date.now() - t0 > ms) { PD.ui.toast(F.message(s.state) + (s.bindError ? ' (' + s.bindError + ')' : '')); return resolve(false); }
        setTimeout(poll, 300);
      })();
    });
  }
  /* resolves true once the Shizuku service is connected; asks for permission when needed */
  F.ensure = function () {
    var s = F.refresh();
    if (s.state === 'ready') return Promise.resolve(true);
    if (s.state === 'permission_needed') {
      /* the user needs time to read and tap Shizuku's prompt, then the service itself needs up to 45 s to start */
      return N.async('freeformRequestPermissionAsync').then(function (r) { if (!r.ok) { PD.fail(r); return false; } return waitReady(90000); });
    }
    if (s.state === 'permission_denied') {
      /* "Deny and don't ask again": Shizuku will never show the prompt again, so send the user to the real switch */
      PD.ui.toast(F.message(s.state));
      F.openManager();
      return Promise.resolve(false);
    }
    if (s.state === 'granted_unbound' || s.state === 'connecting') {
      return N.async('freeformRequestPermissionAsync').then(function () { return waitReady(50000); });
    }
    PD.ui.toast(F.message(s.state));
    return Promise.resolve(false);
  };
  F.openManager = function () { var r = N.call('freeformOpenManager'); if (!r.ok) PD.fail(r); return r; };
  F.systemSetup = function (enable) {
    return F.ensure().then(function (ok) {
      if (!ok) return null;
      return N.async('freeformSystemSetupAsync', !!enable).then(function (r) {
        if (!r.ok) { PD.fail(r); return r; }
        PD.ui.toast('Applied. Restart the phone for freeform windows to take effect.');
        return r;
      });
    });
  };
  F.diagnose = function () {
    return F.ensure().then(function (ok) {
      var lines = ['Shizuku state: ' + F.status.state];
      if (!ok) return lines.join('\n');
      return N.async('freeformDiagnoseAsync').then(function (r) {
        if (!r.ok) return lines.concat(['Error: ' + (r.error || 'unknown')]).join('\n');
        Object.keys(r).forEach(function (k) { if (k !== 'ok') lines.push(k + ': ' + r[k]); });
        if (r.sdk < 29) lines.push('-> Android 10+ is required.');
        if (String(r.freeformFeature) !== 'true' && String(r.enable_freeform_support) !== '1') lines.push('-> Freeform is off: use "Enable system freeform", then restart.');
        if (r.amSupportsWindowingMode === false) lines.push('-> This build has no "am start --windowingMode".');
        if (r.amSupportsTaskResize === false) lines.push('-> This build has no "am task resize": windows open but cannot be resized by command.');
        return lines.join('\n');
      });
    });
  };


  /* The set-up flow lives in js/activation.js (PD.freeform.activate), the single place that guides the user. */

  /* ---- geometry (all values in the page's CSS pixels) ---------------------------------------------- */
  F.area = function () {
    var W = window.innerWidth, H = window.innerHeight, a = { x: 0, y: 0, w: W, h: H };
    var tb = document.getElementById('taskbar');
    if (!tb || tb.hidden || (PD.tbHeight && PD.tbHeight() === 0)) return a;
    var r = tb.getBoundingClientRect();
    if (r.width >= r.height) { if (r.top > H / 2) a.h = Math.max(160, r.top); else { a.y = r.bottom; a.h = H - r.bottom; } }
    else if (r.left < W / 2) { a.x = r.right; a.w = W - r.right; }
    else { a.w = r.left; }
    return a;
  };
  F.defaultRect = function () {
    var a = F.area(), n = Object.keys(F.wins).length;
    var w = Math.round(a.w * 0.62), hh = Math.round(a.h * 0.78);
    return { x: a.x + 30 + (n * 32) % 160, y: a.y + 16 + (n * 28) % 110, w: w, h: hh };
  };
  function snapRect(where) {
    var a = F.area();
    if (where === 'left') return { x: a.x, y: a.y, w: Math.floor(a.w / 2), h: a.h };
    if (where === 'right') return { x: a.x + Math.floor(a.w / 2), y: a.y, w: Math.floor(a.w / 2), h: a.h };
    if (where === 'max') return { x: a.x, y: a.y, w: a.w, h: a.h };
    var w = Math.round(a.w * 0.6), hh = Math.round(a.h * 0.7);
    return { x: a.x + Math.round((a.w - w) / 2), y: a.y + Math.round((a.h - hh) / 2), w: w, h: hh };
  }

  /* ---- window records ------------------------------------------------------------------------------ */
  function nameOf(pkg) {
    try {
      var r = PD.installedApps ? PD.installedApps() : null;
      var a = r && r.ok ? (r.apps || []).filter(function (x) { return x.package === pkg; })[0] : null;
      if (a) return a.name;
    } catch (e) { /* ignore */ }
    return pkg;
  }

  function safeRect(rect, percent) {
    var a = F.area();
    var p = PD.clamp(Number(percent) || 100, 75, 140) / 100;
    var baseW = Math.max(320, Number(rect && rect.w) || Math.round(a.w * 0.62));
    var baseH = Math.max(240, Number(rect && rect.h) || Math.round(a.h * 0.78));
    var ratio = baseW / Math.max(1, baseH);
    var w = Math.round(baseW * p), h = Math.round(baseH * p);
    var maxW = Math.max(320, a.w - 8), maxH = Math.max(240, a.h - 8);
    w = Math.min(w, maxW); h = Math.min(h, maxH);
    // Preserve the window's current aspect ratio while clamping to the desktop work area.
    if (w / Math.max(1, h) > ratio) w = Math.max(320, Math.round(h * ratio));
    else if (w / Math.max(1, h) < ratio) h = Math.max(240, Math.round(w / ratio));
    var cx = (Number(rect && rect.x) || a.x) + baseW / 2;
    var cy = (Number(rect && rect.y) || a.y) + baseH / 2;
    return {
      x: PD.clamp(Math.round(cx - w / 2), a.x, Math.max(a.x, a.x + a.w - w)),
      y: PD.clamp(Math.round(cy - h / 2), a.y, Math.max(a.y, a.y + a.h - h)),
      w: w, h: h
    };
  }
  function scaledRect(rect, percent) { return safeRect(rect, percent); }

  F.open = function (pkg, opts) {
    opts = opts || {};
    return F.ensure().then(function (ok) {
      if (!ok) return PD.launchPkgPlain(pkg, opts.quiet);          // safe fallback: ordinary full-screen launch
      var known = F.wins[pkg];
      var rect = fit(safeRect((known && known.rect) || F.defaultRect(), F.scaleOf(pkg)));
      if (PD.cursor) PD.cursor.busy(true);
      return N.async('freeformLaunchAsync', pkg, rect.x, rect.y, rect.w, rect.h, window.innerWidth, window.innerHeight).then(function (r) {
        if (PD.cursor) PD.cursor.busy(false);
        if (!r.ok) { PD.fail(r); return r; }
        if (r.freeform === false) {
          var why;
          if (String(r.enable_freeform_support) !== '1') why = 'Android freeform is off. Turn on \"Enable freeform windows\" in Developer options, then restart the phone.';
          else if (String(r.force_resizable_activities) !== '1') why = 'Turn on \"Enable non-resizable in multi-window\" in Developer options (or run Activation > Turn on freeform windows), then restart the phone.';
          else why = 'Restart the phone once so Android applies freeform. If it still opens full screen, this phone blocks freeform for that app.';
          PD.ui.toast('Opened full screen. ' + why);
          return r;
        }
        F.wins[pkg] = { pkg: pkg, name: nameOf(pkg), taskId: r.taskId, rect: rect, min: false };
        PD.emit('freeform:wins');
        if (F.chromeEnabled() && !F.chromeStatus().granted && !PD.getBool('winchrome_asked', false)) {
          PD.put('winchrome_asked', true);
          PD.ui.toast('Tip: allow "Display over other apps" to get Windows 11 title bars on app windows.');
          N.call('chromeRequestPermission');
        }
        setTimeout(F.sync, 700);
        return r;
      });
    });
  };
  F.focus = function (pkg) {
    var w = F.wins[pkg];
    return N.async('freeformFocusAsync', pkg).then(function (r) {
      if (w) w.min = false;
      F.pushChrome();
      PD.emit('freeform:wins');
      if (!r.ok) PD.fail(r);
      return r;
    });
  };
  /* Android has no per-window minimize for shell clients: this puts the desktop in front of every floating window */
  F.showDesktop = function () {
    var r = N.call('freeformShowDesktop');
    Object.keys(F.wins).forEach(function (p) { F.wins[p].min = true; });
    F.pushChrome();
    PD.emit('freeform:wins');
    return r;
  };
  F.close = function (pkg) {
    var w = F.wins[pkg];
    if (!w) return Promise.resolve({ ok: false });
    return N.async('freeformCloseAsync', w.taskId | 0, pkg).then(function (r) {
      if (r.ok) { delete F.wins[pkg]; delete lastLive[pkg]; F.pushChrome(); PD.emit('freeform:wins'); } else PD.fail(r);
      return r;
    });
  };
  F.setRect = function (pkg, rect) {
    var w = F.wins[pkg];
    if (!w || !(w.taskId > 0)) return Promise.resolve({ ok: false });
    rect = fit(rect);
    return N.async('freeformResizeAsync', w.taskId, rect.x, rect.y, rect.w, rect.h, window.innerWidth, window.innerHeight).then(function (r) {
      if (r.ok) { w.rect = rect; PD.emit('freeform:wins'); setTimeout(F.sync, 350); } else PD.fail(r);
      return r;
    });
  };
  F.snap = function (pkg, where) { return F.setRect(pkg, snapRect(where)); };

  /* ---- Windows 11 title bars (native overlay, see WindowChrome.java) ----------------------------------
     The system draws floating app windows above the desktop, so their title bars are small native overlays
     that sit above each window. They are drawn only while "Display over other apps" is allowed. */
  F.chromeEnabled = function () { return PD.getBool('winchrome', true); };
  var cst = null;
  F.chromeStatus = function () { if (!cst || !cst.granted) { var r = N.call('chromeStatus'); cst = r && r.ok ? r : { granted: false }; } return cst; };
  F.chromeActive = function () { return F.chromeEnabled() && F.chromeStatus().granted; };
  F.setChrome = function (on) {
    PD.put('winchrome', !!on);
    cst = null;
    if (on && !F.chromeStatus().granted) { PD.ui.toast('Allow "Display over other apps" for PrismaDroid to show Windows 11 title bars.'); N.call('chromeRequestPermission'); }
    F.pushChrome();
  };
  /* CSS pixels per screen pixel, and the size of the title bar / status bar in CSS pixels */
  function kpx() { return window.innerWidth / Math.max(1, F.chromeStatus().screenW || window.innerWidth); }

  /* ---- hide the status bar (clock, battery, signal) while floating windows are open ---------------- */
  F.barsOn = function () { return PD.getBool('hide_bars', true); };
  var barsHidden = false, barsBusy = false;
  F.applyBars = function () {
    var want = F.barsOn() && F.ready() && Object.keys(F.wins).length > 0;
    if (want === barsHidden || barsBusy) return;
    barsBusy = true;
    N.async('systemBarsAsync', want).then(function (r) {
      barsBusy = false;
      if (r && r.ok) { barsHidden = want; F.pushChrome(); }
      else if (want) { PD.put('hide_bars', false); }       // this phone refuses it: stop trying
      F.applyBars();
    });
  };
  PD.on('freeform:wins', function () { F.applyBars(); });

  /* a window must leave room for its title bar (and the status bar when that is visible) */
  function fit(rect) {
    if (!F.chromeActive() || !rect) return rect;
    var k = kpx(), a = F.area(), st = F.chromeStatus();
    var minY = a.y + (barsHidden ? 0 : (st.statusPx || 0) * k) + (st.barPx || 0) * k;
    var maxW = Math.max(280, a.w), maxH = Math.max(180, a.y + a.h - minY);
    var w = Math.max(280, Number(rect.w) || maxW * .7);
    var h = Math.max(180, Number(rect.h) || maxH * .8);
    // Keep the game surface aspect ratio intact when reserving space for the native caption bar.
    var ratio = w / Math.max(1, h), scale = Math.min(1, maxW / w, maxH / h);
    w = Math.round(w * scale); h = Math.round(h * scale);
    var x = Number(rect.x) || a.x, y = Math.max(Number(rect.y) || minY, minY);
    x = PD.clamp(Math.round(x), a.x, Math.max(a.x, a.x + a.w - w));
    y = PD.clamp(Math.round(y), minY, Math.max(minY, a.y + a.h - h));
    // Rounding/clamping can only change the last pixel; correct it without stretching.
    if (Math.abs(w / Math.max(1, h) - ratio) > .015) {
      if (w / Math.max(1, h) > ratio) w = Math.max(280, Math.round(h * ratio));
      else h = Math.max(180, Math.round(w / ratio));
    }
    return { x: x, y: y, w: w, h: h };
  }

  var lastLive = {};
  F.pushChrome = function () {
    var wins = [], k = kpx(), a = F.area(), st = F.chromeStatus();
    Object.keys(lastLive).forEach(function (p) {
      var t = lastLive[p], w = F.wins[p];
      if (!w || !t.bounds || t.bounds.length < 4) return;
      wins.push({ taskId: t.taskId, pkg: p, name: w.name, l: t.bounds[0], t: t.bounds[1], r: t.bounds[2], b: t.bounds[3],
        max: !!w.max, visible: t.visible !== false && !w.min });
    });
    N.call('chromeUpdate', JSON.stringify({
      enabled: F.chromeEnabled(), dark: PD.get('theme', 'light') !== 'light', wins: wins,
      area: [Math.round(a.x / k), Math.round(a.y / k), Math.round((a.x + a.w) / k), Math.round((a.y + a.h) / k)],
      topInset: barsHidden ? 0 : (st.statusPx || 0)
    }));
  };
  N.on('chrome', function (d) {
    if (!d || !d.pkg) return;
    var w = F.wins[d.pkg];
    if (!w) return;
    var k = kpx();
    if (d.act === 'moved') {                       /* the native title bar moved / resized the window: keep our record in step */
      w.rect = { x: d.l * k, y: d.t * k, w: (d.r - d.l) * k, h: (d.b - d.t) * k };
      var t = lastLive[d.pkg];
      if (t) t.bounds = [d.l, d.t, d.r, d.b];
      w.max = false; w.restore = null;
    } else if (d.act === 'close') F.close(d.pkg);
    else if (d.act === 'min') F.showDesktop();
    else if (d.act === 'max') {
      if (w.max && w.restore) { var rr = w.restore; w.max = false; w.restore = null; F.setRect(d.pkg, rr).then(function () { setTimeout(F.sync, 500); }); }
      else {
        var tk = lastLive[d.pkg];
        w.restore = w.rect || (tk && tk.bounds ? { x: tk.bounds[0] * k, y: tk.bounds[1] * k, w: (tk.bounds[2] - tk.bounds[0]) * k, h: (tk.bounds[3] - tk.bounds[1]) * k } : F.defaultRect());
        w.max = true;
        F.snap(d.pkg, 'max').then(function () { w.max = true; setTimeout(F.sync, 500); });
      }
      F.pushChrome();
      PD.emit('freeform:wins');
    }
  });
  PD.on('cfg', function (e) { if (e && (e.key === 'theme' || e.key === 'winchrome')) F.pushChrome(); });

  /* ---- sync with the system (what is really open) --------------------------------------------------- */
  var syncing = false;
  F.sync = function () {
    if (syncing || F.status.state !== 'ready') return Promise.resolve();
    syncing = true;
    return N.async('freeformTasksAsync').then(function (r) {
      syncing = false;
      if (!r.ok) return;
      var live = {}, changed = false;
      (r.tasks || []).forEach(function (k) { if (k.mode === 'freeform' && k.pkg !== F.status.self) live[k.pkg] = k; });
      Object.keys(F.wins).forEach(function (p) {
        var w = F.wins[p], k = live[p];
        if (!k) { delete F.wins[p]; changed = true; return; }
        if (w.taskId !== k.taskId) { w.taskId = k.taskId; changed = true; }
        if (typeof k.visible === 'boolean' && w.min === k.visible) { w.min = !k.visible; changed = true; }
      });
      Object.keys(live).forEach(function (p) {
        if (!F.wins[p]) { F.wins[p] = { pkg: p, name: nameOf(p), taskId: live[p].taskId, rect: null, min: false }; changed = true; }
      });
      lastLive = live;
      F.pushChrome();
      if (changed) PD.emit('freeform:wins');
    });
  };
  setInterval(function () { if (!document.hidden && F.ready() && Object.keys(F.wins).length) F.sync(); }, 3000);
  PD.on('session:start', function () { F.refresh(); });
  PD.on('session:stop', function () { F.wins = {}; lastLive = {}; if (barsHidden) { barsHidden = false; N.async('systemBarsAsync', false); } N.call('chromeUpdate', JSON.stringify({ enabled: false, wins: [] })); });


  /* ---- desktop scale ----------------------------------------------------------------------
     Android does not expose a safe per-app density override through the freeform API. PrismaDroid
     therefore implements this as a per-app desktop window scale: lower values make more of the app
     visible, while higher values give the app a larger desktop footprint. The value is persisted per package. */
  F.SCALE_PRESETS = [75, 85, 100, 115, 125, 140];
  F.scaleOf = function (pkg) { return PD.clamp(PD.getNum('freeform_scale_' + pkg, 100), 75, 140); };
  F.setScale = function (pkg, percent) {
    var w = F.wins[pkg];
    if (!w || !(w.taskId > 0)) return Promise.resolve({ ok: false });
    var r = w.rect || F.defaultRect();
    var nr = safeRect(r, percent);
    PD.put('freeform_scale_' + pkg, Math.round(Number(percent) || 100));
    return F.setRect(pkg, nr);
  };
  function scaleMenu(pkg, x, y) {
    var current = F.scaleOf(pkg);
    var items = F.SCALE_PRESETS.map(function (v) {
      return { label: v + '%', checked: current === v, action: function () { F.setScale(pkg, v); } };
    });
    items.push({ sep: true }, { label: 'Desktop scale is window-based', disabled: true });
    PD.ui.menu(x, y, items);
  }

  /* ---- taskbar ---------------------------------------------------------------------------------------- */
  F.renderTaskbar = function (host) {
    Object.keys(F.wins).forEach(function (pkg) {
      var w = F.wins[pkg];
      var img = h('img', { class: 'appic', alt: '' }); PD.pkgIcon(pkg, img);
      var b = h('button', { class: 'tb-btn app run' + (w.min ? '' : ' act'), title: w.name, 'aria-label': w.name }, img, h('i', { class: 'tb-ind' }));
      b.addEventListener('click', function () { if (w.min) F.focus(pkg); else F.showDesktop(); });
      PD.ctx(b, function (x, y) {
        var items = [
          { label: t('Open'), icon: 'external', action: function () { F.focus(pkg); } },
          { sep: true },
          { label: 'Snap left', icon: 'windows', action: function () { F.snap(pkg, 'left'); } },
          { label: 'Snap right', icon: 'windows', action: function () { F.snap(pkg, 'right'); } },
          { label: 'Fill work area', icon: 'windows', action: function () { F.snap(pkg, 'max'); } },
          { label: 'Center', icon: 'windows', action: function () { F.snap(pkg, 'center'); } },
          { sep: true },
          { label: 'DPI / Scale', icon: 'settings', children: F.SCALE_PRESETS.map(function (v) {
              return { label: v + '%', checked: F.scaleOf(pkg) === v, action: function () { F.setScale(pkg, v); } };
            }).concat([{ sep: true }, { label: 'Window-based desktop scale', disabled: true }]) },
          { label: 'Show desktop', icon: 'desktop', action: function () { F.showDesktop(); } },
          { label: 'Windows 11 title bar', icon: 'windows', checked: F.chromeEnabled(), action: function () { F.setChrome(!F.chromeEnabled()); } },
          { label: 'Hide status bar', icon: 'desktop', checked: F.barsOn(), action: function () { PD.put('hide_bars', !F.barsOn()); F.applyBars(); } },
          { sep: true },
          { label: t('Close'), icon: 'close', danger: true, action: function () { F.close(pkg); } }
        ];
        PD.ui.menu(x, y - items.length * 34, items);
      });
      host.appendChild(b);
    });
  };
})();
