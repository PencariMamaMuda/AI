/* PrismaDroid dex - taskbar, system tray, flyout manager and Task View. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, $ = PD.$, t = function (s) { return PD.t(s); };
  var TB_H = 40;
  var peek = false, peekTimer = null;

  PD.tbHeight = function () { return PD.pers.tb().autohide ? 0 : TB_H; };
  PD.status = { battery: { percent: -1, charging: false }, network: { connected: false, type: 'none' }, volume: { percent: 0 } };

  /* ---- flyout manager -------------------------------------------------------------------- */
  var IDS = { start: 'start-menu', search: 'search-panel', qs: 'quick-settings', nc: 'notif-center' };
  var fly = PD.fly = { cur: null, builders: {} };
  fly.open = function (name) {
    if (fly.cur === name) return;
    if (fly.cur) closeNow(fly.cur);
    var el = document.getElementById(IDS[name]);
    if (!el) return;
    PD.clear(el);
    if (fly.builders[name]) fly.builders[name](el);
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('open');
    fly.cur = name;
    if (name === 'nc') { PD.unread = 0; PD.emit('notifs'); }
    PD.emit('fly', name);
    showBar(true);
  };
  function closeNow(name) {
    var el = document.getElementById(IDS[name]);
    if (!el) return;
    el.classList.remove('open');
    setTimeout(function () { if (fly.cur !== name) el.hidden = true; }, 170);
  }
  fly.close = function () {
    if (!fly.cur) return;
    var n = fly.cur; fly.cur = null; closeNow(n);
    PD.emit('fly', null);
    schedulePeekHide();
  };
  fly.toggle = function (name) { if (fly.cur === name) fly.close(); else fly.open(name); };
  PD.on('fly', function (n) { var sb = document.querySelector('.tb-searchbox'); if (sb) sb.classList.toggle('act', n === 'search'); });
  document.addEventListener('pointerdown', function (e) {
    if (!fly.cur) return;
    var el = document.getElementById(IDS[fly.cur]);
    if (el && el.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-fly]')) return;
    if (e.target.closest && e.target.closest('.menu,.scrim')) return;
    fly.close();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fly.cur) fly.close(); });

  /* ---- auto-hide ------------------------------------------------------------------------- */
  function showBar(on) {
    var tb = document.getElementById('taskbar');
    if (!tb) return;
    var ah = PD.pers.tb().autohide;
    tb.classList.toggle('hide', ah && !on && !fly.cur && !peek);
  }
  function schedulePeekHide() {
    clearTimeout(peekTimer);
    peekTimer = setTimeout(function () { peek = false; showBar(false); }, 2600);
  }
  function applyMode() {
    var ah = PD.pers.tb().autohide;
    document.documentElement.classList.toggle('tb-autohide', !!ah);
    showBar(false);
    PD.emit('tbchange');
  }

  /* ---- taskbar build --------------------------------------------------------------------- */
  var parts = {};
  function appOrder() {
    var pins = PD.pers.tb().pins.filter(function (id) { return PD.apps[id]; });
    var run = [];
    PD.wm.list.forEach(function (w) { if (!w.closing && PD.desk.here(w) && pins.indexOf(w.appId) < 0 && run.indexOf(w.appId) < 0) run.push(w.appId); });
    return pins.concat(run);
  }

  PD.pinTaskbar = function (id, on) {
    var pins = PD.pers.tb().pins.filter(function (x) { return x !== id; });
    if (on) pins.push(id);
    PD.pers.setTb({ pins: pins });
  };

  function build() {
    var tb = document.getElementById('taskbar');
    PD.clear(tb);
    var prefs = PD.pers.tb();
    var start = h('button', { class: 'tb-btn start', 'data-fly': 'start', title: t('Start'), 'aria-label': 'Start', onclick: function () { fly.toggle('start'); } }, PD.startLogo('tb-logo'));
    var boxMode = prefs.search && prefs.searchMode !== 'icon';
    var search = prefs.search && !boxMode ? h('button', { class: 'tb-btn', 'data-fly': 'search', title: t('Search'), 'aria-label': 'Search', html: PD.ic('search'), onclick: function () { fly.toggle('search'); } }) : null;
    /* Windows 11 style search box: a compact rounded field right beside the Start button */
    var sbox = boxMode ? h('button', { class: 'tb-searchbox', 'data-fly': 'search', title: t('Search'), 'aria-label': 'Search', onclick: function () { fly.toggle('search'); } },
      h('span', { class: 'sb-ic', html: PD.ic('search') }), h('span', { class: 'sb-txt', text: t('Search') })) : null;
    var tv = prefs.taskview ? h('button', { class: 'tb-btn', title: t('Task View'), 'aria-label': 'Task View', html: PD.ic('task-view'), onclick: function () { PD.taskView.toggle(); } }) : null;
    parts.apps = h('div', { class: 'tb-apps' });
    var center = h('div', { class: 'tb-center' }, start, sbox, search, tv, h('i', { class: 'tb-sep' }), parts.apps);

    parts.lang = h('button', { class: 'tb-lang', onclick: langMenu, title: 'Language' });
    parts.wifi = h('span', { class: 'tb-ico' }); parts.vol = h('span', { class: 'tb-ico' }); parts.batt = h('span', { class: 'tb-ico batt-wrap' });
    var sys = h('button', { class: 'tb-sys', 'data-fly': 'qs', title: t('Quick Settings'), 'aria-label': 'Quick Settings', onclick: function () { fly.toggle('qs'); } }, parts.wifi, parts.vol, parts.batt);
    parts.time = h('div', { class: 'tb-time' }); parts.date = h('div', { class: 'tb-date' });
    parts.dot = h('i', { class: 'tb-dot', hidden: true });
    var clock = h('button', { class: 'tb-clock', 'data-fly': 'nc', title: t('Notifications'), 'aria-label': 'Notifications', onclick: function () { fly.toggle('nc'); } }, parts.time, parts.date, parts.dot);
    var showDesk = h('button', { class: 'tb-showdesk', title: t('Show desktop'), 'aria-label': 'Show desktop', onclick: function () { fly.close(); PD.wm.minimizeAll(); } });
    var tray = h('div', { class: 'tb-tray' }, parts.lang, sys, clock, showDesk);
    tb.appendChild(h('div', { class: 'tb-inner' }, h('div', { class: 'tb-pad' }), center, tray));
    PD.ctx(tb, function (x, y, e) {
      if (e.target.closest('.tb-btn.app')) return;
      PD.ui.menu(x, y, [
        { label: t('Task Manager'), icon: 'activity', action: function () { PD.wm.open('taskmgr'); } },
        { label: t('Show desktop'), icon: 'desktop', action: function () { PD.wm.minimizeAll(); } },
        { sep: true },
        { label: t('Taskbar') + ' ' + t('Settings').toLowerCase(), icon: 'settings', action: function () { PD.wm.open('settings', { page: 'taskbar' }); } }
      ]);
    });
    renderApps(); renderStatus(); tick();
  }

  function renderApps() {
    if (!parts.apps) return;
    PD.clear(parts.apps);
    appOrder().forEach(function (id) {
      var app = PD.apps[id];
      var wins = PD.wm.byAppHere(id);
      var act = wins.some(function (w) { return PD.wm.active === w && !w.min; });
      var b = h('button', { class: 'tb-btn app' + (wins.length ? ' run' : '') + (act ? ' act' : '') + (wins.length > 1 ? ' multi' : ''), title: t(app.name), 'aria-label': t(app.name) },
        PD.ai(app.icon || id), h('i', { class: 'tb-ind' }));
      b.addEventListener('click', function () { appClick(id, b); });
      PD.ctx(b, function (x, y) { appMenu(id, x, y); });
      parts.apps.appendChild(b);
    });
    if (PD.freeform) PD.freeform.renderTaskbar(parts.apps);
  }
  function appClick(id, btn) {
    fly.close();
    var wins = PD.wm.byAppHere(id);
    if (!wins.length) { PD.wm.open(id); return; }
    if (wins.length === 1) {
      var w = wins[0];
      if (w.min) PD.wm.focus(w); else if (PD.wm.active === w) PD.wm.minimize(w); else PD.wm.focus(w);
      return;
    }
    var r = btn.getBoundingClientRect();
    var items = wins.map(function (w) { return { label: w.titleEl.textContent, icon: w.min ? 'min' : 'windows', action: function () { PD.wm.focus(w); } }; });
    items.push({ sep: true }, { label: t('New'), icon: 'plus', action: function () { PD.wm.open(id); } });
    var m = PD.ui.menu(r.left / PD.s, r.top / PD.s - 12 - items.length * 34, items);
    void m;
  }
  function appMenu(id, x, y) {
    var app = PD.apps[id], wins = PD.wm.byAppHere(id), pinned = PD.pers.tb().pins.indexOf(id) >= 0;
    var items = [{ label: wins.length ? (app.multi ? t('New') + ' ' + t(app.name) : t('Open')) : t('Open'), icon: 'external', action: function () { PD.wm.open(id); } }];
    items.push({ label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar', icon: 'star', action: function () { PD.pinTaskbar(id, !pinned); } });
    if (wins.length) items.push({ sep: true }, { label: t('Close'), icon: 'close', danger: true, action: function () { wins.forEach(function (w) { PD.wm.close(w); }); } });
    PD.ui.menu(x, y - items.length * 34, items);
  }
  function langMenu() {
    var r = parts.lang.getBoundingClientRect();
    var items = PD.LANGS.map(function (l) { return { label: l.native, checked: PD.lang === l.id, action: function () { PD.put('lang', l.id); } }; });
    items.push({ sep: true }, { label: t('Settings'), icon: 'settings', action: function () { PD.wm.open('settings', { page: 'language' }); } });
    PD.ui.menu(r.left / PD.s - 60, r.top / PD.s - items.length * 34 - 14, items);
  }

  /* ---- tray status ----------------------------------------------------------------------- */
  function battSvg(p, charging) {
    var w = PD.clamp(Math.round(Math.max(p, 0) / 100 * 12), 1, 12), low = p >= 0 && p <= 15 && !charging;
    return '<svg class="gi batt' + (low ? ' low' : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="2.5" y="7" width="16" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><rect x="5" y="9.4" width="' + w + '" height="5.2" rx="1" fill="currentColor" stroke="none"/>' +
      (charging ? '<path d="M11.2 8.4L8.6 12.2h4.6L10.6 15.8" stroke="var(--tb-bg-solid)" stroke-width="1.6"/>' : '') + '</svg>';
  }
  PD.wifiIcon = function () {
    var n = PD.status.network;
    if (PD.airplane) return 'airplane';
    if (!n.connected) return 'wifi-off';
    return n.type === 'wifi' ? 'wifi' : (n.type === 'ethernet' ? 'network' : 'network');
  };
  function renderStatus() {
    if (!parts.wifi) return;
    var s = PD.status;
    parts.wifi.innerHTML = PD.ic(PD.wifiIcon());
    parts.vol.innerHTML = PD.ic(s.volume.percent === 0 ? 'volume-mute' : 'volume');
    var p = s.battery.percent;
    parts.batt.innerHTML = battSvg(p, s.battery.charging) + (p >= 0 ? '<span class="batt-pct">' + p + '%</span>' : '');
    parts.lang.textContent = PD.lang === 'id' ? 'IND' : 'ENG';
    PD.emit('status', s);
  }
  PD.refreshStatus = function () {
    var r = PD.call('getStatus');
    if (r.ok) {
      PD.status = { battery: r.battery || PD.status.battery, network: r.network || PD.status.network, volume: r.volume || PD.status.volume };
      if (PD.status.battery && PD.status.battery.percent >= 0 && PD.status.battery.percent <= 15 && !PD.status.battery.charging && !PD._lowWarned) {
        PD._lowWarned = true; PD.notify({ title: t('Battery'), text: 'Battery is low (' + PD.status.battery.percent + '%). Connect a charger.', app: 'settings' });
      } else if (PD.status.battery.percent > 20) PD._lowWarned = false;
    }
    renderStatus();
  };
  function tick() {
    if (!parts.time) return;
    var d = new Date();
    parts.time.textContent = PD.fmt.time(d);
    parts.date.textContent = PD.fmt.date(d, { day: 'numeric', month: 'numeric', year: 'numeric' });
  }

  /* ---- Task View ------------------------------------------------------------------------- */
  PD.i18nAdd && PD.i18nAdd({ 'Desktop': 'Desktop', 'New desktop': 'Desktop baru', 'Close desktop': 'Tutup desktop', 'Move to': 'Pindahkan ke', 'Close window': 'Tutup jendela', 'Switch to': 'Beralih ke' });
  /* Windows 11 Task View: the windows of this desktop on top, the virtual desktops in a strip at the bottom */
  PD.taskView = {
    open: false,
    toggle: function () { if (PD.taskView.open) PD.taskView.close(); else PD.taskView.show(); },
    close: function () { var el = $('#task-view'); el.classList.remove('open'); PD.taskView.open = false; setTimeout(function () { if (!PD.taskView.open) el.hidden = true; }, 170); },
    refresh: function () { if (PD.taskView.open) PD.taskView.show(true); },
    /* a scaled live copy of the window, so the card looks like the real window */
    thumb: function (w, cw, chh) {
      var box = h('div', { class: 'tv-shot', style: 'width:' + cw + 'px;height:' + chh + 'px' });
      try {
        var k = Math.min(cw / Math.max(1, w.w), chh / Math.max(1, w.h)), c = w.el.cloneNode(true);
        c.classList.remove('min', 'closing', 'opening', 'dragging', 'resizing', 'active', 'snapped', 'max', 'vd-off');
        c.removeAttribute('data-win'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
        PD.$$('canvas', c).forEach(function (x) { x.remove(); });
        c.style.cssText = 'position:absolute;left:0;top:0;width:' + Math.round(w.w) + 'px;height:' + Math.round(w.h) + 'px;transform:scale(' + k.toFixed(4) + ');transform-origin:0 0;pointer-events:none;opacity:1;visibility:visible;z-index:0;';
        box.appendChild(c);
      } catch (e) { box.appendChild(PD.ai(w.app.icon || w.appId, 'tv-fallback')); }
      return box;
    },
    show: function (keep) {
      if (!keep) fly.close();
      var el = $('#task-view'), D = PD.desk; PD.clear(el);
      var wins = PD.wm.list.filter(function (w) { return !w.closing && D.here(w); }).sort(function (a, b) { return a.openedAt - b.openedAt; });
      var n = wins.length, ch = n <= 3 ? 230 : n <= 6 ? 180 : 140, row = h('div', { class: 'tv-row' });
      if (!n) row.appendChild(PD.ui.empty('windows', 'No open windows', 'Open an app from the Start menu or desktop.'));
      wins.forEach(function (w) {
        var asp = Math.max(.6, Math.min(2.1, w.w / Math.max(1, w.h))), cw = Math.round(ch * asp);
        var card = h('div', { class: 'tv-card' + (w.min ? ' min' : '') + (PD.wm.active === w ? ' cur' : ''), style: 'width:' + cw + 'px' },
          h('div', { class: 'tv-head' }, PD.ai(w.app.icon || w.appId), h('span', { text: w.titleEl.textContent }),
            h('button', { class: 'tv-x', title: t('Close window'), 'aria-label': t('Close window'), html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); PD.wm.close(w); setTimeout(PD.taskView.refresh, 220); } })),
          PD.taskView.thumb(w, cw, ch));
        card.addEventListener('click', function () { PD.taskView.close(); PD.wm.focus(w); });
        PD.ctx(card, function (x, y) {
          var mv = D.list.filter(function (d) { return d.id !== (w.desk || D.cur); }).map(function (d) { return { label: D.name(d.id), action: function () { D.move(w, d.id); PD.taskView.refresh(); } }; });
          mv.push({ label: t('New desktop'), icon: 'plus', action: function () { D.move(w, D.add()); PD.taskView.refresh(); } });
          PD.ui.menu(x, y, [{ label: t('Switch to'), icon: 'external', action: function () { PD.taskView.close(); PD.wm.focus(w); } }, { label: t('Move to'), icon: 'desktop', children: mv },
            { sep: true }, { label: t('Close window'), icon: 'close', action: function () { PD.wm.close(w); setTimeout(PD.taskView.refresh, 220); } }]);
        });
        row.appendChild(card);
      });
      /* bottom strip: the virtual desktops, with a live miniature of each */
      var S = PD.stageSize(), tw = 168, th = Math.round(tw * (S.h - (PD.tbHeight ? PD.tbHeight() : 40)) / S.w), strip = h('div', { class: 'tv-desks' });
      D.list.forEach(function (d) {
        var shot = h('div', { class: 'tv-dshot', style: 'width:' + tw + 'px;height:' + th + 'px' }, h('div', { class: 'wp-bg' }));
        var k = tw / S.w;
        D.windows(d.id).filter(function (w) { return !w.min; }).sort(function (a, b) { return a.z - b.z; }).forEach(function (w) {
          shot.appendChild(h('i', { class: 'tv-dwin', style: 'left:' + Math.round(w.x * k) + 'px;top:' + Math.round(w.y * k) + 'px;width:' + Math.max(6, Math.round(w.w * k)) + 'px;height:' + Math.max(5, Math.round(w.h * k)) + 'px' }));
        });
        var close = D.list.length > 1 ? h('button', { class: 'tv-dx', title: t('Close desktop'), 'aria-label': t('Close desktop'), html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); D.remove(d.id); PD.taskView.show(true); } }) : null;
        var tile = h('div', { class: 'tv-desk' + (d.id === D.cur ? ' cur' : ''), role: 'button', tabindex: '0' }, h('div', { class: 'tv-dn', text: D.name(d.id) }), shot, close);
        tile.addEventListener('click', function () { PD.taskView.close(); D.switchTo(d.id); });
        tile.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tile.click(); } });
        strip.appendChild(tile);
      });
      if (D.list.length < 8) {
        var add = h('button', { class: 'tv-desk tv-new', onclick: function () { var id = D.add(); PD.taskView.show(true); D.switchTo(id); } }, h('div', { class: 'tv-dn', text: t('New desktop') }),
          h('div', { class: 'tv-dshot tv-plus', style: 'width:' + tw + 'px;height:' + th + 'px', html: PD.ic('plus') }));
        strip.appendChild(add);
      }
      el.appendChild(row); el.appendChild(strip);
      el.onclick = function (e) { if (e.target === el || e.target === row) PD.taskView.close(); };
      PD.pers.applyWallpaper();
      el.hidden = false; void el.offsetWidth; el.classList.add('open'); PD.taskView.open = true;
    }
  };
  PD.on('desk', function () { PD.taskView.refresh(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && PD.taskView.open) PD.taskView.close(); });

  /* ---- init ------------------------------------------------------------------------------ */
  var timers = [];
  PD.taskbar = {
    init: function () {
      build(); applyMode();
      PD.refreshStatus();
      timers.forEach(clearInterval);
      timers = [setInterval(tick, 5000), setInterval(PD.refreshStatus, 20000)];
      var reveal = $('#taskbar-reveal');
      reveal.onpointerdown = reveal.onpointerenter = function () { peek = true; showBar(true); schedulePeekHide(); };
      $('#taskbar').addEventListener('pointerdown', function () { if (PD.pers.tb().autohide) { peek = true; schedulePeekHide(); } });
    },
    destroy: function () { timers.forEach(clearInterval); timers = []; }
  };
  PD.on('wm', renderApps);
  PD.on('freeform:wins', renderApps);
  PD.on('cfg', function (e) {
    if (e.key === 'taskbar') { build(); applyMode(); }
    else if (e.key === 'lang' || e.key === 'clock24') { renderStatus(); tick(); }
  });
  PD.on('notifs', function () { if (parts.dot) parts.dot.hidden = !(PD.unread > 0); });
  PD.on('status', function () { /* hook for other modules */ });
  PD.native.on('host', function (d) { if (d.state === 'resume') { PD.hostPaused = false; PD.refreshStatus(); PD.emit('resume'); } else PD.hostPaused = true; });
})();
