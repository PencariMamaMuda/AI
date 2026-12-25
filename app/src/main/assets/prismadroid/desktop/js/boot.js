/* PrismaDroid dex - startup router, desktop session lifecycle, auto-lock and the Android back button. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, $ = PD.$, t = function (s) { return PD.t(s); };
  var STAGES = ['setup', 'boot', 'login', 'desktop', 'power'];
  var session = PD.session = { active: false };
  var pausedAt = 0;
  PD.stage = '';
  PD.locked = false;

  PD.showStage = function (name) {
    STAGES.forEach(function (s) { var el = document.getElementById('stage-' + s); if (el) el.hidden = s !== name; });
    PD.stage = name;
    // Startup screens use a lighter visual profile before the desktop FPS governor is active.
    document.documentElement.classList.toggle('pd-startup-lite', name !== 'desktop');
    PD.emit('stage', name);
  };

  /* ---- boot screen (restart / first desktop start) ------------------------------------------ */
  PD.renderBootScreen = function (label) {
    var el = $('#stage-boot'); PD.clear(el);
    el.className = 'stage boot-screen';
    el.appendChild(h('div', { class: 'boot-center' }, PD.logo('boot-logo'), h('div', { class: 'boot-spin' }, h('i'), h('i'), h('i'), h('i'), h('i')),
      label ? h('div', { class: 'boot-label', text: label }) : null));
    PD.showStage('boot');
  };
  PD.bootScreen = function (label, ms) {
    return new Promise(function (resolve) {
      PD.renderBootScreen(label);
      setTimeout(resolve, ms || 2200);
    });
  };

  /* ---- desktop session -------------------------------------------------------------------- */
  session.start = function () {
    var u = PD.call('getUser');
    if (!u.ok) { PD.login.show(); return; }
    PD.user = u;
    // Settings are small; user wallpaper/avatar/video bytes were loaded once in init on worker threads.
    PD.loadConfig(); PD.pers.apply();
    PD.call('setVirtualCursorEnabled', PD.getBool('virtual_cursor', true));
    PD.locked = false;
    PD.showStage('desktop');
    document.getElementById('stage-desktop').classList.add('entering');
    PD.wm.loadStates();
    PD.desktop.init();
    PD.taskbar.init();
    PD.call('keepScreenOn', PD.getBool('keep_awake', false));
    session.active = true;
    setTimeout(function () { document.getElementById('stage-desktop').classList.remove('entering'); }, 600);
    PD.emit('session:start');
    if (PD.sound) setTimeout(function () { PD.sound.play('startup'); }, 120);
    PD.refreshStatus();
    /* after a WebView crash (resumed) or a recent process kill, put the internal windows back where they were */
    /* restore after the desktop has been painted, so a slow window can never leave a blank screen */
    try {
      var bs = PD.call('getBootState'), forced = !!(bs.ok && bs.resumed);
      requestAnimationFrame(function () { setTimeout(function () {
        if (!session.active) return;
        try { PD.wm.restoreSnapshot(forced); } catch (e) { console.error(e); }
      }, 400); });
    } catch (e) { console.error(e); }
    if (!PD.getBool('welcomed', false)) {
      PD.put('welcomed', true);
      setTimeout(function () { PD.notify({ title: 'Welcome, ' + (u.displayName || '').split(' ')[0], text: 'Your PrismaDroid dex desktop is ready. Press the Prisma button to start.', app: 'settings' }); }, 900);
    }
  };
  session.stop = function () {
    session.active = false;
    PD.ui.closeMenu(); PD.fly.close(); PD.taskView.close();
    PD.wm.closeAll();
    PD.taskbar.destroy();
    PD.call('keepScreenOn', false);
    PD.notifs = []; PD.unread = 0;
    PD.emit('session:stop');
  };

  /* ---- automatic lock ----------------------------------------------------------------------- */
  PD.native.on('host', function (d) {
    if (d.state === 'pause') { pausedAt = Date.now(); return; }
    if (d.state === 'resume' && pausedAt && session.active && !PD.locked) {
      var mins = PD.getNum('autolock', 5), away = Date.now() - pausedAt;
      if (mins > 0 && away >= mins * 60000) PD.power.lock();
    }
    pausedAt = 0;
  });

  /* ---- Android back button ------------------------------------------------------------------ */
  function esc() { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
  PD.onBack = function () {
    if (PD.stage === 'setup') return PD.setup && PD.setup.back ? PD.setup.back() : true;
    if (PD.stage === 'login' || PD.stage === 'boot' || PD.stage === 'power' || PD.locked) return true;
    if (PD.stage !== 'desktop') return false;
    if (document.querySelector('.scrim')) { esc(); return true; }
    if (document.querySelector('.menu')) { PD.ui.closeMenu(); return true; }
    if (PD.fly.cur) { PD.fly.close(); return true; }
    if (PD.taskView.open) { PD.taskView.close(); return true; }
    var w = PD.wm.active;
    if (w && !w.min) {
      if (w.app.onBack && w.app.onBack(w) === true) return true;
      PD.wm.minimize(w); return true;
    }
    return false;
  };

  /* ---- keyboard shortcuts (hardware keyboards) ---------------------------------------------- */
  document.addEventListener('keydown', function (e) {
    if (PD.stage !== 'desktop' || PD.locked) return;
    var k = e.key.toLowerCase();
    if (e.ctrlKey && e.shiftKey && k === 'escape') { e.preventDefault(); PD.wm.open('taskmgr'); }
    else if (e.metaKey && k === 'd') { e.preventDefault(); PD.wm.minimizeAll(); }
    else if (e.metaKey && k === 'e') { e.preventDefault(); PD.wm.open('explorer'); }
    else if (e.metaKey && k === 'l') { e.preventDefault(); PD.power.lock(); }
    else if (e.metaKey && k === 'i') { e.preventDefault(); PD.wm.open('settings'); }
    else if (e.metaKey && k === 'tab') { e.preventDefault(); PD.taskView.toggle(); }
    else if (e.metaKey && k === 'm') { e.preventDefault(); PD.wm.minimizeAll(); }
    else if (e.metaKey && k === 'r') { e.preventDefault(); PD.wm.open('explorer'); }
    else if (e.metaKey && k === 's') { e.preventDefault(); if (PD.fly) PD.fly.toggle('search'); }
    else if (e.metaKey && (k === 'arrowleft' || k === 'arrowright') && PD.wm.active) { e.preventDefault(); PD.wm.snapTo(PD.wm.active, k === 'arrowleft' ? 'left' : 'right'); }
    else if (e.metaKey && k === 'arrowup' && PD.wm.active) { e.preventDefault(); if (!PD.wm.active.max) PD.wm.toggleMax(PD.wm.active); }
    else if (e.metaKey && k === 'arrowdown' && PD.wm.active) { e.preventDefault(); if (PD.wm.active.max || PD.wm.active.snap) PD.wm.toggleMax(PD.wm.active); else PD.wm.minimize(PD.wm.active); }
    else if (k === 'f11' && PD.wm.active) { e.preventDefault(); PD.wm.toggleMax(PD.wm.active); }
    else if (e.key === 'Meta' && !e.repeat) { metaAlone = true; return; }
    if (e.key !== 'Meta') metaAlone = false;
  });
  /* tapping the Windows key alone opens Start, like a real PC */
  var metaAlone = false;
  document.addEventListener('keyup', function (e) {
    if (e.key === 'Meta' && metaAlone && PD.stage === 'desktop' && !PD.locked && PD.fly) { metaAlone = false; PD.fly.toggle('start'); }
  });

  /* ---- start ------------------------------------------------------------------------------- */
  PD.init = function () {
    if (!PD.native.available) {
      var u = $('#unsupported');
      u.hidden = false; u.className = 'stage unsupported';
      u.appendChild(h('div', { class: 'unsup-card' }, PD.logo('unsup-logo'), h('h2', { text: 'PrismaDroid dex' }),
        h('p', { text: 'This desktop runs inside the PrismaDroid dex Android app. Install and open the app on your device.' })));
      return;
    }
    // Paint the loading frame before synchronous metadata reads so slower devices never show a blank page.
    PD.renderBootScreen('Loading your profile…');
    PD.loadConfig();
    var st = PD.call('getBootState'), hash = (location.hash || '').replace('#', '');
    PD.pers.loadImagesAsync().then(function () {
      PD.pers.apply();
      if (!st.ok || !st.setupComplete || !st.hasUser) { PD.bootScreen(null, 900).then(function () { PD.setup.start(); }); }
      else if (st.session === 'active' && hash !== 'login') { session.start(); }
      else { PD.login.show({ intro: true, imagesReady: true }); }
    }).catch(function (e) {
      console.error('Startup image load failed', e);
      PD.pers.wallpaperData = PD.pers.wallpaperData || '';
      PD.pers.avatarData = PD.pers.avatarData || '';
      PD.pers.wallpaperVideo = PD.pers.wallpaperVideo || { exists: false, url: '', name: '', size: 0, poster: '' };
      PD.pers.apply();
      if (!st.ok || !st.setupComplete || !st.hasUser) PD.setup.start();
      else if (st.session === 'active' && hash !== 'login') session.start();
      else PD.login.show({ intro: true, imagesReady: true });
    });
  };

  window.addEventListener('DOMContentLoaded', function () { PD.applyScale(); PD.init(); });
})();
