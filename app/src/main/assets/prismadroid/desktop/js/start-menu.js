/* PrismaDroid dex - Start menu (pinned, recommended, all apps, search, user, power) and the Search flyout. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var fly = PD.fly;
  var DEFAULT_PINS = ['engine', 'explorer', 'browser', 'settings', 'notepad', 'taskmgr', 'recyclebin', 'thispc', 'terminal'];

  PD.startPins = function () {
    var l = PD.getJSON('start_pins', DEFAULT_PINS);
    return (Array.isArray(l) ? l : DEFAULT_PINS).filter(function (id) { return PD.apps[id] && !PD.apps[id].hidden; });
  };
  PD.pinStart = function (id, on) {
    var l = PD.startPins().filter(function (x) { return x !== id; });
    if (on) l.push(id);
    PD.put('start_pins', l);
  };

  function ago(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return m + ' min ago';
    var hh = Math.round(m / 60);
    if (hh < 24) return hh + ' h ago';
    return PD.fmt.date(new Date(ts));
  }

  function appMenu(id, x, y) {
    var pinned = PD.startPins().indexOf(id) >= 0, tbPinned = PD.pers.tb().pins.indexOf(id) >= 0;
    PD.ui.menu(x, y, [
      { label: t('Open'), icon: 'external', action: function () { fly.close(); PD.wm.open(id); } },
      { sep: true },
      { label: pinned ? 'Unpin from Start' : 'Pin to Start', icon: 'star', action: function () { PD.pinStart(id, !pinned); refreshStart(); } },
      { label: tbPinned ? 'Unpin from taskbar' : 'Pin to taskbar', icon: 'task-view', action: function () { PD.pinTaskbar(id, !tbPinned); } }
    ]);
  }

  function tile(id) {
    var app = PD.apps[id];
    var b = h('button', { class: 'sm-tile', title: t(app.name) }, PD.ai(app.icon || id), h('span', { text: t(app.name) }));
    b.addEventListener('click', function () { fly.close(); PD.wm.open(id); });
    PD.ctx(b, function (x, y) { appMenu(id, x, y); });
    return b;
  }

  /* ---- search results (shared between Start and Search) ---------------------------------- */
  function row(icon, title, sub, onclick, isApp) {
    var b = h('button', { class: 'sm-row' }, isApp ? PD.ai(icon) : h('span', { class: 'sm-ric', html: PD.ic(icon) }),
      h('span', { class: 'sm-rtext' }, h('span', { class: 'sm-rt', text: title }), sub ? h('span', { class: 'sm-rs', text: sub }) : null));
    b.addEventListener('click', onclick);
    return b;
  }
  function group(title, rows) {
    if (!rows.length) return null;
    return h('div', { class: 'sm-group' }, h('div', { class: 'sm-gh', text: title }), rows);
  }
  function renderResults(host, q) {
    PD.search.run(q, function (res) {
      PD.clear(host);
      var out = [];
      out.push(group(t('Apps'), res.apps.slice(0, 6).map(function (a) {
        return row(a.icon || a.id, t(a.name), t('Settings') === t(a.name) ? 'System' : 'App', function () { PD.search.open('app', a); }, true);
      })));
      /* Android apps that are really installed (package IDs from PackageManager); opened as normal Android apps. */
      var ql = q.toLowerCase(), droid = [];
      if (ql.length >= 2 && PD.launchPkg) {
        var ia = PD.installedApps();
        droid = (ia.ok ? ia.apps : []).filter(function (a) { return a.name.toLowerCase().indexOf(ql) >= 0; }).slice(0, 6).map(function (a) {
          var img = h('img', { class: 'sm-pkgic', alt: '', draggable: 'false' }); PD.pkgIcon(a.package, img);
          var b = h('button', { class: 'sm-row' }, img, h('span', { class: 'sm-rtext' }, h('span', { class: 'sm-rt', text: a.name }), h('span', { class: 'sm-rs', text: 'Android app - ' + a.package })));
          b.addEventListener('click', function () { fly.close(); PD.droid.open(a.package); });
          PD.ctx(b, function (x, y) { PD.droid.appMenu(a.package, x, y, fly.close); });
          return b;
        });
      }
      out.push(group('Android apps', droid));
      out.push(group(t('Settings'), res.settings.map(function (s) { return row('settings', s.label, 'Settings', function () { PD.search.open('setting', s); }); })));
      out.push(group(t('Notepad'), res.notes.map(function (n) { return row('notepad', n.title || t('Untitled'), 'Note', function () { PD.search.open('note', n); }); })));
      out.push(group(t('Calendar'), res.events.map(function (e) { return row('calendar', e.title, e.date + (e.time ? ' ' + e.time : ''), function () { PD.search.open('event', e); }); })));
      out.push(group('Files', res.files.map(function (f) { return row(f.isDir ? 'folder' : 'file', f.name, f.parentName || '', function () { PD.search.open('file', f); }); })));
      out = out.filter(Boolean);
      if (!out.length) host.appendChild(PD.ui.empty('search', 'No results for "' + q + '"', 'Try a different word.'));
      else out.forEach(function (g) { host.appendChild(g); });
    });
  }

  function searchBox(onInput, placeholder) {
    var inp = h('input', { class: 'sm-input', type: 'text', placeholder: placeholder || t('Type here to search'), autocomplete: 'off', spellcheck: 'false' });
    var box = h('div', { class: 'sm-search' }, h('span', { class: 'sm-sic', html: PD.ic('search') }), inp);
    var tm; inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { onInput(inp.value.trim()); }, 120); });
    box.input = inp;
    return box;
  }

  /* ---- user + power ---------------------------------------------------------------------- */
  function powerMenu(btn) {
    var r = btn.getBoundingClientRect();
    var P = PD.power;
    PD.ui.menu(r.right / PD.s - 210, r.top / PD.s - 6 * 34 - 24, [
      { label: 'Sleep desktop session', icon: 'moon', action: function () { fly.close(); P.sleep(); } },
      { label: t('Lock'), icon: 'lock', action: function () { fly.close(); P.lock(); } },
      { label: 'Restart desktop session', icon: 'restart', action: function () { fly.close(); P.restart(); } },
      { label: t('Sign out'), icon: 'signout', action: function () { fly.close(); P.signOut(); } },
      { sep: true },
      { label: t('Shut down'), icon: 'power', action: function () { fly.close(); P.shutdown(); } },
      { label: t('Exit application'), icon: 'close', danger: true, action: function () { fly.close(); P.exit(); } }
    ]);
  }
  function userMenu(btn) {
    var r = btn.getBoundingClientRect();
    PD.ui.menu(r.left / PD.s, r.top / PD.s - 3 * 34 - 22, [
      { label: 'Account settings', icon: 'user', action: function () { fly.close(); PD.wm.open('settings', { page: 'account' }); } },
      { label: t('Lock'), icon: 'lock', action: function () { fly.close(); PD.power.lock(); } },
      { label: t('Sign out'), icon: 'signout', action: function () { fly.close(); PD.power.signOut(); } }
    ]);
  }
  function footer() {
    var name = (PD.user && PD.user.displayName) || '';
    var u = h('button', { class: 'sm-user' }, PD.ui.avatar(30), h('span', { text: name }));
    u.addEventListener('click', function () { userMenu(u); });
    var p = h('button', { class: 'ibtn sm-power', title: t('Power'), 'aria-label': 'Power', html: PD.ic('power') });
    p.addEventListener('click', function () { powerMenu(p); });
    return h('div', { class: 'sm-foot' }, u, h('div', { class: 'grow' }), p);
  }

  /* ---- Start ----------------------------------------------------------------------------- */
  var startEl = null, startState = {};
  function refreshStart() { if (fly.cur === 'start' && startEl) buildStart(startEl, startState.view); }

  function buildStart(el, view) {
    startEl = el; startState.view = view || 'home';
    PD.clear(el); el.classList.add('sm');
    var main = h('div', { class: 'sm-main' });
    var search = searchBox(function (q) {
      if (!q) { show(startState.view === 'all' ? 'all' : 'home'); return; }
      main.classList.add('searching'); PD.clear(main); renderResults(main, q);
    });
    el.appendChild(search);
    el.appendChild(main);
    el.appendChild(footer());

    function show(v) {
      startState.view = v; main.classList.remove('searching'); PD.clear(main);
      if (v === 'all') allApps(main); else home(main);
    }
    function home(m) {
      var head = h('div', { class: 'sm-sh' }, h('span', { text: t('Pinned') }),
        h('button', { class: 'btn sm ghost', onclick: function () { show('all'); } }, t('All apps'), h('span', { html: PD.ic('chevron-right') })));
      var grid = h('div', { class: 'sm-grid' }, PD.startPins().map(tile));
      m.appendChild(head); m.appendChild(grid);
      if (PD.getBool('start_recommended', true)) {
        var rec = PD.recent.list().slice(0, 6);
        m.appendChild(h('div', { class: 'sm-sh' }, h('span', { text: t('Recommended') })));
        var list = h('div', { class: 'sm-rec' });
        if (!rec.length) list.appendChild(h('div', { class: 'sm-norec', text: 'Apps and files you open will show up here.' }));
        rec.forEach(function (r) {
          var app = r.type === 'app' ? PD.apps[r.id] : null;
          if (r.type === 'app' && !app) return;
          var b = h('button', { class: 'sm-row' }, app ? PD.ai(app.icon || r.id) : h('span', { class: 'sm-ric', html: PD.ic(r.type === 'note' ? 'notepad' : (r.isDir ? 'folder' : 'file')) }),
            h('span', { class: 'sm-rtext' }, h('span', { class: 'sm-rt', text: app ? t(app.name) : r.name }), h('span', { class: 'sm-rs', text: ago(r.ts) })));
          b.addEventListener('click', function () {
            fly.close();
            if (r.type === 'app') PD.wm.open(r.id);
            else if (r.type === 'note') PD.search.open('note', { id: r.id });
            else PD.search.open('file', r);
          });
          list.appendChild(b);
        });
        m.appendChild(list);
      }
    }
    function allApps(m) {
      m.appendChild(h('div', { class: 'sm-sh' }, h('button', { class: 'btn sm ghost', onclick: function () { show('home'); } }, h('span', { html: PD.ic('chevron-left') }), t('Back')), h('span', { text: t('All apps') })));
      var apps = PD.search.apps(''), letter = '';
      var list = h('div', { class: 'sm-all' });
      apps.forEach(function (a) {
        var L = t(a.name).charAt(0).toUpperCase();
        if (L !== letter) { letter = L; list.appendChild(h('div', { class: 'sm-letter', text: L })); }
        var b = h('button', { class: 'sm-row' }, PD.ai(a.icon || a.id), h('span', { class: 'sm-rtext' }, h('span', { class: 'sm-rt', text: t(a.name) })));
        b.addEventListener('click', function () { fly.close(); PD.wm.open(a.id); });
        PD.ctx(b, function (x, y) { appMenu(a.id, x, y); });
        list.appendChild(b);
      });
      m.appendChild(list);
      /* Android apps installed on this phone: tap to open, right-click / long-press to add to the desktop or open in a floating window */
      var droid = PD.droid ? PD.droid.apps().filter(function (a) { return !a.system; }) : [], shown = 40;
      if (droid.length) {
        var dl = h('div', { class: 'sm-all' }); m.appendChild(h('div', { class: 'sm-sh sm-sh2' }, h('span', { text: t('Android apps') })));
        function paintDroid() {
          PD.clear(dl);
          droid.slice(0, shown).forEach(function (a) {
            var b = h('button', { class: 'sm-row' }, PD.droid.appIcon(a.package, 'sm-pkgic'), h('span', { class: 'sm-rtext' }, h('span', { class: 'sm-rt', text: a.name }), PD.droid.onDesktop(a.package) ? h('span', { class: 'sm-rs', text: t('On desktop') }) : null));
            b.addEventListener('click', function () { fly.close(); PD.droid.open(a.package); });
            PD.ctx(b, function (x, y) { PD.droid.appMenu(a.package, x, y, fly.close); });
            dl.appendChild(b);
          });
          if (droid.length > shown) dl.appendChild(h('button', { class: 'btn sm', text: t('Show more') + ' (' + (droid.length - shown) + ')', onclick: function () { shown += 40; paintDroid(); } }));
        }
        paintDroid(); m.appendChild(dl);
      }
    }
    show(startState.view);
    return search;
  }

  fly.builders.start = function (el) {
    var s = buildStart(el, 'home');
    el.__search = s;
    setTimeout(function () { /* typing on a hardware keyboard goes straight to search */ }, 0);
  };

  /* ---- Search flyout --------------------------------------------------------------------- */
  fly.builders.search = function (el) {
    PD.clear(el); el.classList.add('sm', 'sm-search-panel');
    var main = h('div', { class: 'sm-main' });
    function top() {
      PD.clear(main); main.classList.remove('searching');
      main.appendChild(h('div', { class: 'sm-sh' }, h('span', { text: 'Top apps' })));
      main.appendChild(h('div', { class: 'sm-grid' }, PD.startPins().slice(0, 6).map(tile)));
      var rec = PD.recent.list().slice(0, 4);
      if (rec.length) {
        main.appendChild(h('div', { class: 'sm-sh' }, h('span', { text: 'Recent' })));
        rec.forEach(function (r) {
          var app = r.type === 'app' ? PD.apps[r.id] : null;
          if (r.type === 'app' && !app) return;
          main.appendChild(row(app ? (app.icon || r.id) : (r.type === 'note' ? 'notepad' : 'file'), app ? t(app.name) : r.name, ago(r.ts), function () {
            fly.close();
            if (r.type === 'app') PD.wm.open(r.id); else if (r.type === 'note') PD.search.open('note', { id: r.id }); else PD.search.open('file', r);
          }, !!app));
        });
      }
    }
    var box = searchBox(function (q) { if (!q) top(); else { main.classList.add('searching'); PD.clear(main); renderResults(main, q); } }, 'Search apps, settings, notes and files');
    el.appendChild(box); el.appendChild(main); top();
  };

  /* focus the search field when a flyout opens, and forward typing from a hardware keyboard */
  PD.on('fly', function (name) {
    if (name !== 'start' && name !== 'search') return;
    setTimeout(function () {
      var el = document.getElementById(name === 'start' ? 'start-menu' : 'search-panel');
      var i = el && el.querySelector('.sm-input');
      if (i && !PD.isTouch) i.focus();
    }, 60);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Meta' || e.key === 'OS') { e.preventDefault(); if (PD.stage === 'desktop') fly.toggle('start'); return; }
    if (PD.stage !== 'desktop' || fly.cur !== 'start' || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    var i = document.querySelector('#start-menu .sm-input');
    if (i && document.activeElement !== i) i.focus();
  });
  PD.on('cfg', function (e) { if (e.key === 'start_pins' || e.key === 'start_recommended') refreshStart(); });
  PD.on('recents', refreshStart);
  PD.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
})();
