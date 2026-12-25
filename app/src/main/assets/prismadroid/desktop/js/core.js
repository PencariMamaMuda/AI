/* PrismaDroid dex - core: namespace, helpers, settings cache, scaling, small event bus. */
(function () {
  'use strict';
  var N = window.PrismaNative;
  var PD = window.Prisma = window.Prisma || {};
  PD.version = '6.2.16';
  PD.build = 79;
  PD.apps = {};
  PD.cfg = {};
  PD.user = null;
  PD.s = 1;
  PD.lang = 'en';
  PD._ev = {};
  PD.winState = {};

  /* ---- native call shortcuts ------------------------------------------------------------- */
  PD.call = function () { return N.call.apply(N, arguments); };
  /* Listing every installed app is slow on phones with many apps and the native call blocks the UI thread,
     so share one result for 30 s instead of asking again from the Start menu. */
  var appsCache = null, appsAt = 0;
  PD.installedApps = function (force) {
    var now = Date.now();
    if (!force && appsCache && now - appsAt < 30000) return appsCache;
    var r = PD.call('getInstalledApps');
    if (r && r.ok) { appsCache = r; appsAt = now; }
    return r;
  };
  PD.acall = function () { return N.async.apply(N, arguments); };
  PD.send = function () { return N.send.apply(N, arguments); };
  PD.native = N;

  /* ---- DOM helpers ----------------------------------------------------------------------- */
  PD.$ = function (s, r) { return (r || document).querySelector(s); };
  PD.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  PD.h = function (tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  };
  function append(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    el.appendChild(c && c.nodeType ? c : document.createTextNode(String(c)));
  }
  PD.esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  PD.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  PD.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  PD.uid = function (p) { return (p || 'id') + Math.random().toString(36).slice(2, 9); };
  PD.debounce = function (fn, ms) {
    var t;
    return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  };

  /* ---- icons ----------------------------------------------------------------------------- */
  /* Windows 11 colour icons (from the supplied icon pack) replace matching vector glyphs.
     Glyphs with no counterpart (arrows, chevrons, close, plus, tray status...) stay vector so they follow the theme. */
  var IMG_SAFE = {}, IMG_EXTRA = {};
  'accessibility,activity,brush,calculator,calendar,clock,copy,cut,desktop,download,drive,empty-bin,file,folder,globe,network,history,image,info,key,keyboard,lock,memory,music,new-folder,notepad,paste,save,select,settings,shield,sliders,star,start,task-view,trash,user,video,windows'.split(',').forEach(function (n) { IMG_SAFE[n] = 1; });
  'volume,battery,bell,wifi,bluetooth,grid-view'.split(',').forEach(function (n) { IMG_EXTRA[n] = 1; });
  function imgIc(name, cls) {
    return '<img class="gi gi-img' + (cls ? ' ' + cls : '') + '" src="icons/ui-win11/' + name + '.png" alt="" draggable="false">';
  }
  /* PD.icx: like PD.ic but also uses the colour icon for status-type names (settings navigation) */
  PD.icx = function (name, cls) {
    return (IMG_SAFE[name] || IMG_EXTRA[name]) ? imgIc(name, cls) : PD.ic(name, cls);
  };
  PD.ic = function (name, cls) {
    if (IMG_SAFE[name]) return imgIc(name, cls);
    var b = (PD.iconBodies || {})[name] || '<circle cx="12" cy="12" r="8"/>';
    return '<svg class="gi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + b + '</svg>';
  };
  PD.icn = function (name, cls) {
    var t = document.createElement('span');
    t.className = 'gi-wrap';
    t.innerHTML = PD.ic(name, cls);
    return t.firstChild;
  };
  /* App icon packs: all packs ship locally so switching never needs network access. */
  PD.iconPack = function () {
    var p = PD.get('icon_pack', 'win11real');
    return /^(prisma|win11|win11real|classic)$/.test(p) ? p : 'win11real';
  };
  /* File-type and newer app icons ship once, as vectors, and are shared by every pack. */
  var EXTRA_ICONS = { 'file-zip': 1, 'file-video': 1, 'file-music': 1, 'terminal': 1, 'media-player': 1, 'google-play': 1, 'discord': 1, 'vscode': 1, 'steam': 1, 'github': 1, 'outlook': 1, 'onedrive': 1, 'msforms': 1, 'wordweb': 1, 'powerpointweb': 1, 'excelweb': 1, 'onenoteweb': 1, 'teamsweb': 1, 'gmail': 1, 'gdrive': 1, 'gforms': 1, 'gdocs': 1, 'gslides': 1, 'gsheets': 1, 'gkeep': 1, 'gchat': 1, 'gtav': 1 };
  PD.iconPathFor = function (pack, id) {
    if (id === 'premium-access' || id === 'discord' || id === 'vscode' || id === 'github' || id === 'steam' || id === 'gtav') {
      var brandId = id === 'gtav' ? 'gta6' : id;
      return 'icons/brand/' + brandId + '.webp';
    }
    if (EXTRA_ICONS[id]) return 'icons/extra/' + id + '.svg';
    return 'icons/packs/' + pack + '/apps/' + id + (pack === 'win11real' ? '.png' : '.svg');
  };
  PD.iconPath = function (id) {
    return PD.iconPathFor(PD.iconPack(), id);
  };
  PD.ai = function (id, cls) {
    var c = 'appic' + (cls ? ' ' + cls : '');
    return PD.h('img', { class: c, 'data-icon-id': id, src: PD.iconPath(id), alt: '', draggable: 'false' });
  };
  PD.aiH = function (id, cls) {
    return '<img class="appic' + (cls ? ' ' + cls : '') + '" data-icon-id="' + id + '" src="' + PD.iconPath(id) + '" alt="" draggable="false">';
  };
  PD.refreshIconPack = function () {
    var p = PD.iconPack();
    PD.$$('[data-icon-id].appic').forEach(function (img) {
      var id = img.getAttribute('data-icon-id');
      if (id) img.src = PD.iconPathFor(p, id);
    });
    document.documentElement.setAttribute('data-icon-pack', p);
    PD.emit('icon-pack', p);
  };
  /* The Start button uses the Windows 11 mark supplied by the user instead of the PrismaDroid logo. */
  PD.startLogo = function (cls) {
    return PD.h('img', { class: 'logo' + (cls ? ' ' + cls : ''), src: 'icons/start-win11.png', alt: 'Start', draggable: 'false' });
  };
  PD.logo = function (cls) {
    return PD.h('img', { class: 'logo' + (cls ? ' ' + cls : ''), src: 'icons/logo.png', alt: 'PrismaDroid', draggable: 'false' });
  };

  /* ---- events ---------------------------------------------------------------------------- */
  PD.on = function (e, f) { (PD._ev[e] = PD._ev[e] || []).push(f); return function () { PD.off(e, f); }; };
  PD.off = function (e, f) { var a = PD._ev[e]; if (a) { var i = a.indexOf(f); if (i >= 0) a.splice(i, 1); } };
  PD.emit = function (e, d) {
    (PD._ev[e] || []).slice().forEach(function (f) { try { f(d); } catch (x) { console.error(e, x); } });
  };

  /* ---- settings cache (SQLite via the bridge) -------------------------------------------- */
  var DESK = { wallpaper: 'wallpaper', theme: 'theme', accent: 'accent_color', icon_positions: 'icon_positions', taskbar: 'taskbar_preferences' };
  PD.loadConfig = function () {
    var r = PD.call('getSettings');
    PD.cfg = (r.ok && r.settings) || {};
    var d = PD.call('getDesktop');
    if (d.ok && d.desktop) {
      Object.keys(DESK).forEach(function (k) {
        var v = d.desktop[DESK[k]];
        if (v !== undefined && v !== null && v !== '') PD.cfg[k] = v;
      });
    }
    PD.lang = PD.cfg.lang === 'id' ? 'id' : 'en';
  };
  PD.get = function (k, def) { var v = PD.cfg[k]; return v === undefined || v === null || v === '' ? def : v; };
  PD.getBool = function (k, def) { var v = PD.cfg[k]; return v === undefined ? !!def : v === '1' || v === 'true'; };
  PD.getNum = function (k, def) { var v = parseFloat(PD.cfg[k]); return isNaN(v) ? def : v; };
  PD.getJSON = function (k, def) {
    try { var v = JSON.parse(PD.cfg[k]); return v === null || v === undefined ? def : v; } catch (e) { return def; }
  };
  PD.put = function (k, v, silent) {
    if (typeof v === 'boolean') v = v ? '1' : '0';
    else if (typeof v === 'object') v = JSON.stringify(v);
    else v = String(v);
    PD.cfg[k] = v;
    if (DESK[k]) { var o = {}; o[DESK[k]] = v; PD.call('saveDesktop', JSON.stringify(o)); }
    else PD.call('setSetting', k, v);
    if (!silent) { PD.emit('cfg', { key: k }); PD.emit('cfg:' + k, v); }
  };

  /* ---- formatting ------------------------------------------------------------------------ */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  PD.pad = pad;
  PD.fmt = {
    bytes: function (n) {
      if (n === null || n === undefined || isNaN(n)) return '-';
      var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
      while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
      return (i === 0 || n >= 100 ? Math.round(n) : n.toFixed(1)) + ' ' + u[i];
    },
    time: function (d, secs) {
      d = d || new Date();
      var h = d.getHours(), m = pad(d.getMinutes()), s = secs ? ':' + pad(d.getSeconds()) : '';
      if (PD.getBool('clock24', false)) return pad(h) + ':' + m + s;
      return ((h % 12) || 12) + ':' + m + s + ' ' + (h < 12 ? 'AM' : 'PM');
    },
    date: function (d, opts) {
      return (d || new Date()).toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, opts || { year: 'numeric', month: 'short', day: 'numeric' });
    },
    dateTime: function (ts) { var d = new Date(ts); return PD.fmt.date(d) + ' ' + PD.fmt.time(d); },
    ymd: function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  };

  /* ---- interaction helpers --------------------------------------------------------------- */
  /* context menu: right-click for mouse, long-press for touch. fn(x, y, event) with logical coordinates */
  PD.ctx = function (el, fn) {
    var timer = null, sx = 0, sy = 0, fired = false;
    el.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      if (fired) { fired = false; return; }
      fn(e.clientX / PD.s, e.clientY / PD.s, e);
    });
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      sx = e.clientX; sy = e.clientY; fired = false;
      clearTimeout(timer);
      timer = setTimeout(function () { fired = true; fn(sx / PD.s, sy / PD.s, e); }, 520);
    });
    var cancel = function () { clearTimeout(timer); };
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('pointermove', function (e) {
      if (timer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) cancel();
    });
    el.addEventListener('click', function (e) { if (fired) { fired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  };
  /* double click / double tap */
  PD.dbl = function (el, fn) {
    var last = 0, lx = 0, ly = 0;
    el.addEventListener('click', function (e) {
      var now = Date.now();
      if (now - last < 380 && Math.abs(e.clientX - lx) < 24 && Math.abs(e.clientY - ly) < 24) { last = 0; fn(e); }
      else { last = now; lx = e.clientX; ly = e.clientY; }
    });
  };

  /* ---- scaling system ------------------------------------------------------------------- */
  /* The desktop is laid out like a 1280x720 PC screen and scaled uniformly, so proportions stay
     the same on every Android resolution. More logical space is added on wide/tall displays
     instead of enlarging controls. */
  var stableVp = { w: 0, h: 0 }, imeOpen = false;
  PD.applyScale = function () {
    var app = document.getElementById('app');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* Soft keyboard: Android shrinks the viewport height only. Do not rescale the desktop or clamp
       windows to the shorter area; keep the stable layout and restore it when the keyboard closes. */
    if (Math.abs(vw - stableVp.w) > 1 || !stableVp.h) { stableVp.w = vw; stableVp.h = vh; imeOpen = false; }
    else if (vh < stableVp.h * 0.8) { imeOpen = true; }
    else { stableVp.h = vh; imeOpen = false; }
    document.documentElement.classList.toggle('ime-open', imeOpen);
    if (!imeOpen) { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; }
    if (imeOpen) { return; }
    var base = PD.clamp(Math.min(vw / 1280, vh / 720), 0.64, 1.15);
    var s = PD.clamp(base * PD.getNum('ui_scale', 0.88), 0.5, 2.2);
    app.style.width = (vw / s) + 'px';
    app.style.height = (vh / s) + 'px';
    app.style.transform = 'scale(' + s + ')';
    PD.s = s;
    document.documentElement.style.setProperty('--ui-scale', s);
    PD.emit('resize');
  };
  PD.stageSize = function () { var a = document.getElementById('app'); return { w: a.offsetWidth, h: a.offsetHeight }; };

  PD.fail = function (r, fallback) {
    var msg = (r && r.error) || fallback || 'Something went wrong.';
    if (PD.ui) PD.ui.toast(msg, 'error');
    return msg;
  };
})();
