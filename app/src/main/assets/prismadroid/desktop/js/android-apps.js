/* PrismaDroid dex - Android apps on the desktop.
   Apps that are really installed on the phone (PackageManager) can be added to the desktop as shortcuts and opened
   in a floating window (System Floating Window = Android freeform windows, through Shizuku - see js/freeform.js)
   or as a normal Android app. Per shortcut you can choose: Automatic (follow the global switch), Floating window, Normal.
   Stored locally: desktop_app_shortcuts (package IDs), installed_app_meta (names), desktop_app_modes (per shortcut mode). */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var D = PD.droid = {};
  var SELF = 'com.prismadroid.dex';
  var MODES = ['auto', 'float', 'normal'];

  PD.i18nAdd && PD.i18nAdd({
    'Add apps to desktop': 'Tambahkan aplikasi ke desktop', 'Add app to desktop': 'Tambahkan aplikasi ke desktop', 'Add to desktop': 'Tambahkan ke desktop', 'Remove from desktop': 'Hapus dari desktop',
    'Added': 'Ditambahkan', 'Add': 'Tambah', 'On desktop': 'Di desktop', 'Search apps': 'Cari aplikasi', 'Show system apps': 'Tampilkan aplikasi sistem', 'Android apps': 'Aplikasi Android',
    'Open in floating window': 'Buka di jendela mengambang', 'Open normally': 'Buka biasa (layar penuh)', 'Open with': 'Buka dengan', 'Automatic': 'Otomatis', 'Floating window': 'Jendela mengambang', 'Normal (full screen)': 'Normal (layar penuh)',
    'App info': 'Info aplikasi', 'Done': 'Selesai', 'Show more': 'Tampilkan lebih banyak', 'No apps found': 'Tidak ada aplikasi', 'Try a different word.': 'Coba kata lain.', 'Added to the desktop.': 'Ditambahkan ke desktop.', 'Removed from the desktop.': 'Dihapus dari desktop.',
    'Floating windows': 'Jendela mengambang', 'Floating windows: On': 'Jendela mengambang: Aktif', 'Floating windows: Off': 'Jendela mengambang: Mati', 'Set up floating windows': 'Siapkan jendela mengambang',
    'Floating windows are not ready': 'Jendela mengambang belum siap', 'Floating windows need a one-time set-up (Shizuku). You can set them up now or open this app normally.': 'Jendela mengambang perlu penyiapan satu kali (Shizuku). Siapkan sekarang atau buka aplikasi ini secara biasa.',
    'Set up': 'Siapkan', 'On the desktop': 'Di desktop', 'No Android apps on the desktop yet.': 'Belum ada aplikasi Android di desktop.', 'Choose apps': 'Pilih aplikasi', 'Remove': 'Hapus', 'System floating window': 'System Floating Window',
    'Launch mode': 'Mode buka', 'Not installed any more': 'Sudah tidak terpasang'
  });

  /* ---- the list of installed apps and the desktop shortcuts ------------------------------------------ */
  D.apps = function (force) {
    var r = PD.installedApps ? PD.installedApps(force) : null;
    var list = r && r.ok ? (r.apps || []).filter(function (a) { return a && a.package && a.package !== SELF; }) : [];
    return list.slice().sort(function (a, b) { return String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase()); });
  };
  D.find = function (pkg) { var l = D.apps(); for (var i = 0; i < l.length; i++) if (l[i].package === pkg) return l[i]; return null; };
  D.shortcuts = function () { var a = PD.getJSON('desktop_app_shortcuts', []); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }) : []; };
  D.onDesktop = function (pkg) { return D.shortcuts().indexOf(pkg) >= 0; };
  D.nameOf = function (pkg) { var a = D.find(pkg), m = PD.getJSON('installed_app_meta', {}); return a ? a.name : (m && m[pkg] && m[pkg].name) || pkg.split('.').pop(); };
  D.add = function (pkg) {
    if (!pkg) return false;
    var list = D.shortcuts(); if (list.indexOf(pkg) < 0) list.push(pkg);
    var meta = PD.getJSON('installed_app_meta', {}); meta = meta && typeof meta === 'object' ? meta : {};
    meta[pkg] = { name: D.nameOf(pkg) };
    PD.put('installed_app_meta', meta); PD.put('desktop_app_shortcuts', list); PD.emit('desktop:shortcuts');
    return true;
  };
  D.remove = function (pkg) {
    PD.put('desktop_app_shortcuts', D.shortcuts().filter(function (p) { return p !== pkg; })); PD.emit('desktop:shortcuts');
  };
  D.toggle = function (pkg) { if (D.onDesktop(pkg)) { D.remove(pkg); return false; } D.add(pkg); return true; };
  D.mode = function (pkg) { var m = PD.getJSON('desktop_app_modes', {}); var v = m && m[pkg]; return MODES.indexOf(v) >= 0 ? v : 'auto'; };
  D.setMode = function (pkg, mode) {
    var m = PD.getJSON('desktop_app_modes', {}); m = m && typeof m === 'object' ? m : {};
    if (mode === 'auto') delete m[pkg]; else m[pkg] = mode;
    PD.put('desktop_app_modes', m); PD.emit('desktop:shortcuts');
  };

  /* ---- opening: automatic / floating window / normal ------------------------------------------------- */
  D.open = function (pkg, mode) {
    mode = mode || D.mode(pkg);
    var F = PD.freeform;
    if (mode === 'normal' || !F) return PD.launchPkgPlain(pkg);
    if (mode === 'auto') return PD.launchPkg(pkg);
    /* explicit floating window: try when Shizuku is (nearly) ready, otherwise offer the Activation Center */
    var st = F.refresh().state;
    if (st === 'ready' || st === 'permission_needed' || st === 'granted_unbound' || st === 'connecting') return F.open(pkg);
    return PD.ui.dialog({ title: t('Floating windows are not ready'), body: t('Floating windows need a one-time set-up (Shizuku). You can set them up now or open this app normally.'),
      buttons: [{ label: t('Cancel'), value: 'cancel' }, { label: t('Open normally'), value: 'normal' }, { label: t('Set up'), value: 'setup', primary: true }] }).then(function (v) {
      if (v === 'normal') return PD.launchPkgPlain(pkg);
      if (v === 'setup') return F.activate().then(function (ready) { return ready ? F.open(pkg) : null; });
      return null;
    });
  };

  /* ---- menus ------------------------------------------------------------------------------------------ */
  D.appMenu = function (pkg, x, y, closeFn) {
    var on = D.onDesktop(pkg), after = function (fn) { return function () { if (closeFn) closeFn(); fn(); }; };
    PD.ui.menu(x, y, [
      { label: t('Open'), icon: 'external', action: after(function () { D.open(pkg); }) },
      { label: t('Open in floating window'), icon: 'windows', action: after(function () { D.open(pkg, 'float'); }) },
      { label: t('Open normally'), icon: 'external', action: after(function () { D.open(pkg, 'normal'); }) },
      { sep: true },
      on ? { label: t('Remove from desktop'), icon: 'eye-off', action: function () { D.remove(pkg); PD.ui.toast(t('Removed from the desktop.')); } }
         : { label: t('Add to desktop'), icon: 'plus', action: function () { D.add(pkg); PD.ui.toast(t('Added to the desktop.')); } },
      { sep: true },
      { label: t('App info'), icon: 'info', action: function () { var r = PD.call('openAppInfo', pkg); if (r && !r.ok) PD.fail(r); } }
    ]);
  };
  /* the extra entries on a desktop shortcut's own menu */
  D.shortcutMenuItems = function (pkg) {
    var cur = D.mode(pkg);
    return [
      { label: t('Open in floating window'), icon: 'windows', action: function () { D.open(pkg, 'float'); } },
      { label: t('Open normally'), icon: 'external', action: function () { D.open(pkg, 'normal'); } },
      { label: t('Open with'), icon: 'settings', children: [
        { label: t('Automatic'), checked: cur === 'auto', action: function () { D.setMode(pkg, 'auto'); } },
        { label: t('Floating window'), checked: cur === 'float', action: function () { D.setMode(pkg, 'float'); } },
        { label: t('Normal (full screen)'), checked: cur === 'normal', action: function () { D.setMode(pkg, 'normal'); } }
      ] },
      { label: t('App info'), icon: 'info', action: function () { var r = PD.call('openAppInfo', pkg); if (r && !r.ok) PD.fail(r); } }
    ];
  };

  /* ---- picker: Add apps to desktop ------------------------------------------------------------------- */
  function ffChip(onChange) {
    var F = PD.freeform, b = h('button', { class: 'dp-ff' });
    function paint() {
      var st = F ? F.refresh().state : 'unsupported_android', ready = st === 'ready', on = F && F.enabled() && ready;
      b.className = 'dp-ff ' + (on ? 'on' : ready ? 'ready' : 'todo');
      b.textContent = on ? t('Floating windows: On') : ready ? t('Floating windows: Off') : t('Set up floating windows');
    }
    b.addEventListener('click', function () { if (F) F.activate().then(function () { paint(); if (onChange) onChange(); }); });
    paint(); b.paint = paint;
    return b;
  }
  D.appIcon = function (pkg, cls) { var img = h('img', { class: cls || 'dp-ic', alt: '', draggable: 'false' }); PD.pkgIcon(pkg, img); return img; };

  D.picker = function () {
    var q = '', tab = 'all', showSys = false, limit = 60;
    var inp = h('input', { class: 'dp-input', type: 'search', placeholder: t('Search apps'), autocomplete: 'off', spellcheck: 'false' });
    var list = h('div', { class: 'dp-list' }), count = h('span', { class: 'dp-count' });
    var tabs = PD.ui.seg([{ value: 'all', label: t('All') }, { value: 'added', label: t('On desktop') }], 'all', function (v) { tab = v; limit = 60; paint(); });
    var sysSw = PD.ui.toggle(false, function (v) { showSys = v; limit = 60; paint(); });
    var chip = ffChip();
    function paint() {
      PD.clear(list);
      var apps = D.apps(), added = D.shortcuts(), ql = q.toLowerCase();
      var vis = apps.filter(function (a) {
        if (tab === 'added' && added.indexOf(a.package) < 0) return false;
        if (!showSys && a.system && !ql && added.indexOf(a.package) < 0) return false;
        return !ql || String(a.name).toLowerCase().indexOf(ql) >= 0 || a.package.toLowerCase().indexOf(ql) >= 0;
      });
      /* shortcuts of apps that are no longer installed stay visible so they can be removed */
      if (tab === 'added') added.forEach(function (p) { if (!apps.some(function (a) { return a.package === p; }) && (!ql || p.toLowerCase().indexOf(ql) >= 0)) vis.push({ package: p, name: D.nameOf(p), gone: true }); });
      count.textContent = added.length + ' ' + t('On desktop').toLowerCase();
      vis.slice(0, limit).forEach(function (a) {
        var on = added.indexOf(a.package) >= 0;
        var row = h('button', { class: 'dp-row' + (on ? ' on' : ''), onclick: function () { D.toggle(a.package); paint(); } },
          D.appIcon(a.package), h('span', { class: 'dp-t' }, h('b', { class: 'ellipsis', text: a.name }), h('small', { class: 'ellipsis', text: a.gone ? t('Not installed any more') : a.package })),
          h('span', { class: 'dp-add', html: (on ? PD.ic('check') : PD.ic('plus')) + '<i>' + PD.esc(on ? t('Added') : t('Add')) + '</i>' }));
        PD.ctx(row, function (x, y) { D.appMenu(a.package, x, y); });
        list.appendChild(row);
      });
      if (vis.length > limit) list.appendChild(h('button', { class: 'btn sm dp-more', text: t('Show more') + ' (' + (vis.length - limit) + ')', onclick: function () { limit += 60; paint(); } }));
      if (!vis.length) list.appendChild(PD.ui.empty('search', t('No apps found'), t('Try a different word.')));
    }
    var tm; inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { q = inp.value.trim(); limit = 60; paint(); }, 120); });
    var body = h('div', { class: 'dp' }, h('div', { class: 'dp-top' }, h('span', { class: 'dp-si', html: PD.ic('search') }), inp), h('div', { class: 'dp-bar' }, tabs, h('label', { class: 'dp-sys' }, sysSw, h('span', { text: t('Show system apps') }))),
      list, h('div', { class: 'dp-foot' }, chip, count));
    paint();
    return PD.ui.dialog({ title: t('Add apps to desktop'), body: body, width: 500, buttons: [{ label: t('Done'), value: true, primary: true }] });
  };

  PD.on('desktop:shortcuts', function () { if (PD.desktop && PD.desktop.render && PD.stage === 'desktop') PD.desktop.render(); });
})();
