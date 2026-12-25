/* PrismaDroid dex - personalization engine: theme, accent colour, wallpaper, taskbar, icons, scaling. */
(function () {
  'use strict';
  var PD = window.Prisma;
  var pers = PD.pers = {};

  pers.DEFAULT_WALLPAPER = 'bloom-light';
  pers.WALLPAPERS = [
    { id: 'bloom-light', name: 'Bloom (light)', file: 'bloom-light.jpg' }, { id: 'bloom-dark', name: 'Bloom (dark)', file: 'bloom-dark.jpg' },
    { id: 'sea-cave', name: 'Sea cave', file: 'sea-cave.jpg' }, { id: 'milky-way', name: 'Milky Way', file: 'milky-way.jpg' }
  ];
  pers.wallpaperFile = function (id) {
    var w = pers.WALLPAPERS.filter(function (x) { return x.id === id; })[0] || pers.WALLPAPERS[0];
    return 'wallpapers/' + w.file;
  };
  pers.ACCENTS = ['#0755F5', '#0078D4', '#0063B1', '#2F7BFF', '#0099BC', '#00B7C3', '#038387', '#00B294', '#10893E', '#498205', '#FFB900', '#FF8C00', '#F7630C', '#CA5010', '#DA3B01', '#D13438', '#E81123', '#EA005E', '#E3008C', '#C239B3', '#B146C2', '#881798', '#8764B8', '#6B69D6', '#5B5BD6', '#7A4FE0', '#68768A', '#515C6B', '#767676', '#4C4A48'];
  pers.THEMES = [
    { id: 'light', name: 'Windows (light)' }, { id: 'dark', name: 'Windows (dark)' }, { id: 'prisma', name: 'Prisma Blue' }
  ];
  /* Theme packs like the Windows 11 Themes page: a colour mode plus a matching background. */
  pers.THEME_PACKS = [
    { id: 'win-light', name: 'Windows (light)', mode: 'light', wall: 'bloom-light' },
    { id: 'win-dark', name: 'Windows (dark)', mode: 'dark', wall: 'bloom-dark' },
    { id: 'sea-cave', name: 'Sea cave', mode: 'light', wall: 'sea-cave' },
    { id: 'night-sky', name: 'Night sky', mode: 'dark', wall: 'milky-way' },
    { id: 'prisma-blue', name: 'Prisma Blue', mode: 'prisma', wall: 'bloom-dark' }
  ];
  pers.currentPack = function () {
    var th = PD.get('theme', 'light'), w = pers.wallpaperMode();
    return pers.THEME_PACKS.filter(function (x) { return x.mode === th && x.wall === w; })[0] || null;
  };
  pers.applyPack = function (pk) { PD.put('theme', pk.mode); PD.put('wallpaper', pk.wall); };
  pers.DEFAULT_PINS = ['explorer', 'browser', 'notepad', 'settings'];
  pers.DEFAULT_ICONS = ['engine', 'thispc', 'recyclebin', 'explorer', 'browser', 'settings', 'notepad', 'gta6', 'steam'];
  /* Keep the desktop focused: only GTA 6 and Steam are auto-pinned among branded web apps.
     Other official web apps remain available from the app catalog. Core system icons remain available. */
  pers.BLOCKED_DESKTOP_ICONS = ['clock', 'controlpanel', 'calendar', 'calculator', 'store', 'playstore', 'outlook', 'onedrive', 'msforms', 'wordweb', 'powerpointweb', 'excelweb', 'onenoteweb', 'teamsweb', 'gmail', 'gdrive', 'gforms', 'gdocs', 'gslides', 'gsheets', 'gkeep', 'gchat'];

  function hexToRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [7, 85, 245];
    var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(rgb, f) { return 'rgb(' + rgb.map(function (c) { return Math.round(c * f); }).join(',') + ')'; }

  pers.tb = function () {
    var d = { align: 'center', autohide: false, search: true, taskview: true, pins: pers.DEFAULT_PINS.slice() };
    var o = PD.getJSON('taskbar', {});
    return Object.assign(d, o && typeof o === 'object' ? o : {});
  };
  pers.setTb = function (patch) {
    var cur = pers.tb(); Object.assign(cur, patch);
    PD.put('taskbar', cur);
  };

  pers.applyTheme = function () {
    var theme = PD.get('theme', 'light');
    document.documentElement.setAttribute('data-theme', theme);
    var accent = PD.get('accent', '#0755F5');
    var rgb = hexToRgb(accent);
    var st = document.documentElement.style;
    st.setProperty('--accent', accent);
    st.setProperty('--accent-deep', shade(rgb, 0.7));
    st.setProperty('--accent-soft', 'rgba(' + rgb.join(',') + ',0.14)');
    st.setProperty('--accent-ring', 'rgba(' + rgb.join(',') + ',0.45)');
    var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    st.setProperty('--on-accent', lum > 0.75 ? '#101B32' : '#FFFFFF');
    document.documentElement.classList.toggle('no-transparency', !PD.getBool('transparency', true));
    document.documentElement.setAttribute('data-icon-pack', PD.get('icon_pack', 'win11real'));
  };

  /* ---- wallpaper: built-in picture, own picture ('user') or own MP4 video ('video') ----------------- */
  pers.videoReady = function () { return !!(PD.wallpaperVideo && PD.wallpaperVideo.exists && PD.wallpaperVideo.url); };
  pers.wallpaperMode = function () {
    var w = PD.get('wallpaper', pers.DEFAULT_WALLPAPER);
    if (w === 'video') return pers.videoReady() ? 'video' : pers.DEFAULT_WALLPAPER;
    if (w === 'user') return PD.wallpaperData ? 'user' : pers.DEFAULT_WALLPAPER;
    return pers.WALLPAPERS.some(function (x) { return x.id === w; }) ? w : pers.DEFAULT_WALLPAPER;
  };
  pers.wallpaperCss = function () {
    var w = pers.wallpaperMode();
    if (w === 'user') return 'url("' + PD.wallpaperData + '")';
    if (w === 'video') return PD.wallpaperVideo.poster ? 'url("' + PD.wallpaperVideo.poster + '")' : 'url("' + pers.wallpaperFile(pers.DEFAULT_WALLPAPER) + '")';
    return 'url("' + pers.wallpaperFile(w) + '")';
  };
  var VIDEO_FIT = { cover: 'cover', contain: 'contain', center: 'none', tile: 'cover' };
  pers.applyWallpaper = function () {
    var css = pers.wallpaperCss();
    var fit = PD.get('wallpaper_fit', 'cover');
    var isVideo = pers.wallpaperMode() === 'video';
    PD.$$('.wp-bg').forEach(function (el) {
      el.style.backgroundImage = css;
      el.style.backgroundSize = fit === 'center' ? 'auto' : (isVideo && fit === 'tile' ? 'cover' : fit);
      el.style.backgroundRepeat = fit === 'tile' && !isVideo ? 'repeat' : 'no-repeat';
      el.style.backgroundPosition = 'center';
      var v = el.querySelector(':scope > video.wp-video');
      if (!isVideo) { if (v) { v.removeAttribute('src'); v.load(); el.removeChild(v); } return; }
      if (!v) {
        v = document.createElement('video');
        v.className = 'wp-video';
        v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = false; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
        v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.preload = 'auto';
        v.addEventListener('error', function () { v.classList.remove('on'); });
        v.addEventListener('playing', function () { v.classList.add('on'); });
        el.insertBefore(v, el.firstChild);
      }
      v.style.objectFit = VIDEO_FIT[fit] || 'cover';
      var url = PD.wallpaperVideo.url;
      if (v.getAttribute('data-src') !== url) { v.setAttribute('data-src', url); v.removeAttribute('src'); v.classList.remove('on'); }
    });
    pers.syncVideos();
  };
  /* play the wallpaper video only where it can be seen; pause it everywhere else to save battery */
  pers.syncVideos = function () {
    PD.$$('video.wp-video').forEach(function (v) {
      var stage = v.closest('.stage');
      var visible = !document.hidden && (!stage || !stage.hidden) && !(PD.locked && stage && stage.id === 'stage-desktop');
      if (visible) {
        var want = v.getAttribute('data-src');
        if (want && v.getAttribute('src') !== want) v.src = want;   // load it only once it can be seen
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) v.pause();
    });
  };
  pers.loadImages = function () {
    var w = PD.call('getWallpaper'); PD.wallpaperData = w.ok && w.data ? w.data : '';
    var a = PD.call('getAvatar'); PD.avatarData = a.ok && a.data ? a.data : '';
    var v = PD.call('getWallpaperVideo');
    PD.wallpaperVideo = v.ok && v.exists ? { exists: true, url: v.url, name: v.name || '', size: v.size || 0, poster: v.poster || '' } : { exists: false, url: '', name: '', size: 0, poster: '' };
    imagesLoaded = true;
  };
  var imagesLoaded = false, imageLoadPromise = null;
  /* Startup must never synchronously copy large Base64 wallpaper/avatar files through the JS bridge.
     The first load happens on native worker threads; subsequent stages reuse the in-memory result. */
  pers.loadImagesAsync = function (force) {
    if (imagesLoaded && !force) return Promise.resolve(true);
    if (imageLoadPromise) return imageLoadPromise;
    imageLoadPromise = Promise.all([
      PD.acall('getWallpaperAsync'),
      PD.acall('getAvatarAsync'),
      PD.acall('getWallpaperVideoAsync')
    ]).then(function (rows) {
      var w = rows[0] || {}, a = rows[1] || {}, v = rows[2] || {};
      PD.wallpaperData = w.ok && w.data ? w.data : '';
      PD.avatarData = a.ok && a.data ? a.data : '';
      PD.wallpaperVideo = v.ok && v.exists ? { exists: true, url: v.url, name: v.name || '', size: v.size || 0, poster: v.poster || '' } : { exists: false, url: '', name: '', size: 0, poster: '' };
      imagesLoaded = true;
      imageLoadPromise = null;
      return true;
    }, function (error) {
      imageLoadPromise = null;
      throw error;
    });
    return imageLoadPromise;
  };
  /* Does this device really play the chosen file? (Android can read some codecs the WebView cannot.) */
  pers.testVideo = function () {
    return new Promise(function (resolve) {
      if (!pers.videoReady()) { resolve(false); return; }
      var v = document.createElement('video'), done = false, timer;
      function fin(ok) { if (done) return; done = true; clearTimeout(timer); v.removeAttribute('src'); v.load(); resolve(ok); }
      v.muted = true; v.preload = 'auto';
      v.addEventListener('loadeddata', function () { fin(true); });
      v.addEventListener('error', function () { fin(false); });
      timer = setTimeout(function () { fin(false); }, 9000);
      v.src = PD.wallpaperVideo.url;
    });
  };
  /* Shared by Settings and the first-run setup. Resolves {ok:true} or {ok:false,error,cancelled?}. */
  pers.pickVideo = function () {
    return PD.acall('pickWallpaperVideo').then(function (r) {
      if (!r.ok) return { ok: false, error: r.error, cancelled: /cancel/i.test(r.error || '') };
      return pers.loadImagesAsync(true).then(function () {
        return pers.testVideo();
      }).then(function (playable) {
        if (playable) return { ok: true };
        PD.call('removeWallpaperVideo');
        return pers.loadImagesAsync(true).then(function () {
          return { ok: false, error: 'This device cannot play that video. Try an MP4 encoded with H.264.' };
        });
      });
    });
  };
  pers.removeVideo = function () {
    PD.call('removeWallpaperVideo');
    if (PD.get('wallpaper') === 'video') PD.put('wallpaper', pers.DEFAULT_WALLPAPER);
    return pers.loadImagesAsync(true);
  };

  pers.applyMisc = function () {
    var de = document.documentElement;
    de.style.fontSize = (14 * PD.clamp(PD.getNum('text_scale', 1), 0.8, 1.6)) + 'px';
    de.classList.toggle('reduce-motion', PD.getBool('reduce_anim', false));
    de.classList.toggle('icons-hidden', !PD.getBool('icons_visible', true));
    de.setAttribute('data-icon-size', PD.get('icon_size', 'm'));
    de.classList.toggle('tb-left', pers.tb().align === 'left');
    de.classList.toggle('tb-autohide', !!pers.tb().autohide);
    PD.setLang(PD.get('lang', 'en'));
  };

  pers.apply = function () {
    pers.applyTheme(); pers.applyMisc(); pers.applyWallpaper();
    if (PD.applyScale) PD.applyScale();
  };

  PD.on('cfg', function (e) {
    var k = e.key;
    if (k === 'theme' || k === 'accent' || k === 'transparency') pers.applyTheme();
    else if (k === 'wallpaper' || k === 'wallpaper_fit' || k === 'wallpaper_ts' || k === 'wallpaper_video_ts') pers.applyWallpaper();
    else if (k === 'ui_scale') PD.applyScale();
    else pers.applyMisc();
  });
  PD.on('stage', function () { pers.syncVideos(); });
  PD.on('lock', function () { setTimeout(pers.syncVideos, 0); });
  document.addEventListener('visibilitychange', function () { pers.syncVideos(); });
  window.addEventListener('resize', PD.debounce(function () { PD.applyScale(); }, 60));
})();

/* Desktop DPI. 96 DPI = the default desktop size (100%, like Windows display scaling). Stored as the existing
   `ui_scale` setting so older saved values keep working; the default 0.88 maps to 96 DPI. */
(function () {
  'use strict';
  var PD = window.Prisma, BASE = 0.88;
  PD.dpi = {
    presets: [96, 120, 144, 168, 192],
    min: 72, max: 216,
    get: function () { return Math.round(96 * PD.getNum('ui_scale', BASE) / BASE); },
    set: function (d) {
      d = PD.clamp(Math.round(d), PD.dpi.min, PD.dpi.max);
      PD.put('ui_scale', Math.round(d / 96 * BASE * 1000) / 1000);
    },
    label: function (d) { return d + ' DPI (' + Math.round(d / 96 * 100) + '%)'; }
  };
})();
