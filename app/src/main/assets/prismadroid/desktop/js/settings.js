/* PrismaDroid dex - Settings app. Every page says whether a switch changes the desktop only or Android itself. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var TAG_D = 'Desktop only', TAG_A = 'Android';

  PD.i18nAdd && PD.i18nAdd({
    'Time & language': 'Waktu & bahasa', 'Language': 'Bahasa', 'Region': 'Wilayah', 'Keyboard': 'Keyboard', 'Local user': 'Pengguna lokal',
    'Profile picture': 'Foto profil', 'Change password': 'Ubah kata sandi', 'Change PIN': 'Ubah PIN', 'Wi-Fi status': 'Status Wi-Fi',
    'Text scaling': 'Skala teks', 'Interface scaling': 'Skala antarmuka', 'Reduce animations': 'Kurangi animasi',
    'App permissions': 'Izin aplikasi', 'Privacy preferences': 'Preferensi privasi', 'Local data information': 'Informasi data lokal',
    'Desktop only': 'Hanya desktop', 'Open Android settings': 'Buka pengaturan Android', 'Light': 'Terang', 'Dark': 'Gelap',
    'Settings': 'Pengaturan', 'Find a setting': 'Cari pengaturan', 'Device name': 'Nama perangkat', 'Version': 'Versi', 'Build number': 'Nomor build',
    'Pinned apps': 'Aplikasi disematkan', 'My picture': 'Gambar saya', 'My video': 'Video saya', 'Custom picture': 'Gambar kustom', 'Custom video (MP4)': 'Video kustom (MP4)',
    'Choose video...': 'Pilih video...', 'Change video...': 'Ganti video...', 'Browse...': 'Telusuri...', 'Remove': 'Hapus',
    'This device cannot play that video. Try an MP4 encoded with H.264.': 'Perangkat ini tidak bisa memutar video itu. Coba MP4 dengan encoding H.264.',
    'Could not use that video.': 'Video itu tidak bisa dipakai.', 'Keep screen on': 'Biarkan layar menyala', 'Transparency effects': 'Efek transparansi'
  });

  PD.i18nAdd && PD.i18nAdd({
    'Home': 'Beranda', 'System': 'Sistem', 'Bluetooth & devices': 'Bluetooth & perangkat', 'Network & internet': 'Jaringan & internet', 'Personalization': 'Personalisasi',
    'Apps': 'Aplikasi', 'Accounts': 'Akun', 'Accessibility': 'Aksesibilitas', 'Privacy & security': 'Privasi & keamanan', 'No results found': 'Tidak ada hasil',
    'Quick settings': 'Pengaturan cepat', 'Display': 'Tampilan', 'Sound': 'Suara', 'Notifications': 'Notifikasi', 'Power & battery': 'Daya & baterai', 'Storage': 'Penyimpanan', 'About': 'Tentang',
    'Bluetooth': 'Bluetooth', 'Mouse pointer': 'Penunjuk mouse', 'Touch & controller': 'Sentuh & kontroler', 'Network': 'Jaringan', 'Airplane mode': 'Mode pesawat',
    'Background': 'Latar belakang', 'Colors': 'Warna', 'Themes': 'Tema', 'Start menu': 'Menu Start', 'Taskbar': 'Taskbar', 'Desktop icons': 'Ikon desktop',
    'Browser': 'Browser', 'Android apps in windows': 'Aplikasi Android dalam jendela', 'Your info': 'Info Anda', 'Profile picture': 'Foto profil', 'Change password': 'Ubah kata sandi', 'Change PIN': 'Ubah PIN', 'Sign out': 'Keluar',
    'Date & time': 'Tanggal & waktu', 'Language & region': 'Bahasa & wilayah', 'Typing': 'Pengetikan', 'Text size': 'Ukuran teks', 'Visual effects': 'Efek visual', 'General': 'Umum',
    'Display, sound, notifications, power and storage': 'Tampilan, suara, notifikasi, daya, dan penyimpanan', 'Bluetooth, pointer, touch and gamepad': 'Bluetooth, penunjuk, sentuh, dan gamepad',
    'Wi-Fi status and airplane mode': 'Status Wi-Fi dan mode pesawat', 'Background, colors, themes, Start and taskbar': 'Latar belakang, warna, tema, Start, dan taskbar',
    'Browser and Android apps in windows': 'Browser dan aplikasi Android dalam jendela', 'Your local account and sign-in': 'Akun lokal dan masuk Anda', 'Language, region, clock and keyboard': 'Bahasa, wilayah, jam, dan keyboard',
    'Text size and visual effects': 'Ukuran teks dan efek visual', 'What is remembered and what apps may do': 'Apa yang diingat dan apa yang boleh dilakukan aplikasi',
    'Desktop size (DPI), brightness and screen': 'Ukuran desktop (DPI), kecerahan, dan layar', 'Media volume and desktop sounds': 'Volume media dan suara desktop', 'Banners and Android alerts': 'Banner dan peringatan Android',
    'Battery, screen on, auto-lock and performance': 'Baterai, layar menyala, kunci otomatis, dan performa', 'Prisma Drive, Recycle Bin and shared folders': 'Prisma Drive, Recycle Bin, dan folder bersama',
    'Device name, version and Android details': 'Nama perangkat, versi, dan detail Android', 'Bluetooth status': 'Status Bluetooth', 'Pointer style and size': 'Gaya dan ukuran penunjuk', 'Touch cursor and gamepad pointer': 'Kursor sentuh dan penunjuk gamepad',
    'Wi-Fi status and connection details': 'Status Wi-Fi dan detail koneksi', 'Turn off all wireless radios': 'Matikan semua radio nirkabel', 'Picture, video or your own photo': 'Gambar, video, atau foto Anda sendiri',
    'Light or dark mode and accent colour': 'Mode terang atau gelap dan warna aksen', 'Install-free looks: mode and background together': 'Tampilan siap pakai: mode dan latar belakang sekaligus',
    'Pinned apps and recommended items': 'Aplikasi disematkan dan item rekomendasi', 'Alignment, search, task view and pins': 'Perataan, pencarian, task view, dan sematan', 'Which icons to show, size and style': 'Ikon yang ditampilkan, ukuran, dan gaya',
    'Home page, tabs, desktop sites and data': 'Beranda, tab, situs desktop, dan data', 'Floating windows with Shizuku': 'Jendela mengambang dengan Shizuku', 'Name, lock and sign out': 'Nama, kunci, dan keluar',
    'Choose or remove your picture': 'Pilih atau hapus foto Anda', 'Update your account password': 'Perbarui kata sandi akun Anda', 'Set, change or remove your PIN': 'Atur, ubah, atau hapus PIN Anda', 'Close all windows and sign out': 'Tutup semua jendela dan keluar',
    '24-hour clock and first day of the week': 'Jam 24 jam dan hari pertama dalam seminggu', 'Desktop language and region': 'Bahasa desktop dan wilayah', 'Keyboard layout hint': 'Petunjuk tata letak keyboard',
    'Make text larger or smaller': 'Perbesar atau perkecil teks', 'Transparency and animations': 'Transparansi dan animasi', 'Recent items, history and window positions': 'Item terbaru, riwayat, dan posisi jendela',
    'What PrismaDroid may access on Android': 'Yang boleh diakses PrismaDroid di Android', 'Where your data is stored': 'Tempat data Anda disimpan',
    'Current theme': 'Tema saat ini', 'Select a theme': 'Pilih tema', 'Custom': 'Kustom', 'Choose a background': 'Pilih latar belakang', 'Windows (light)': 'Windows (terang)', 'Windows (dark)': 'Windows (gelap)', 'Prisma Blue': 'Biru Prisma',
    'Sea cave': 'Gua pantai', 'Night sky': 'Langit malam', 'Bloom (light)': 'Bloom (terang)', 'Bloom (dark)': 'Bloom (gelap)', 'Milky Way': 'Bima Sakti', 'Rename': 'Ganti nama'
  });

  /* ---- small builders ------------------------------------------------------------------------ */
  function tag(kind) { return h('span', { class: 'st-tag ' + (kind === TAG_A ? 'android' : ''), text: t(kind) }); }
  function row(title, desc, ctrl, kind) {
    return h('div', { class: 'st-row' }, h('div', { class: 'st-rt' }, h('div', { class: 'st-rn' }, title, kind ? tag(kind) : null), desc ? h('div', { class: 'st-rd', text: desc }) : null),
      ctrl ? h('div', { class: 'st-rc' }, ctrl) : null);
  }
  var curId = '', go = function () {};
  function head(txt, sub) {
    var h2 = h('h2', { text: txt }), c = CATOF[curId];
    if (c && t(c.name) !== txt) {
      h2.insertBefore(h('span', { class: 'st-crumb-sep', html: PD.ic('chevron-right') }), h2.firstChild);
      h2.insertBefore(h('span', { class: 'st-crumb', text: t(c.name) }), h2.firstChild);
    }
    return h('div', { class: 'st-h' }, h2, sub ? h('p', { text: sub }) : null);
  }
  function card() { return h('div', { class: 'st-card' }, Array.prototype.slice.call(arguments)); }
  function sw(key, def, after) { return PD.ui.toggle(PD.getBool(key, def), function (v) { PD.put(key, v); if (after) after(v); }); }
  function btn(label, fn, primary) { return h('button', { class: 'btn sm' + (primary ? ' primary' : ''), text: label, onclick: fn }); }
  function androidBtn(label, panel) { return btn(label || t('Open Android settings'), function () { var r = PD.call('openAndroidSettings', panel); if (!r.ok) PD.fail(r); }); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function sliderRow(title, desc, min, max, val, apply, fmtv, kind, step) {
    var out = h('span', { class: 'st-val', text: fmtv(val) });
    var s = PD.ui.slider(min, max, val, function (v) { out.textContent = fmtv(v); }, apply, step);
    return row(title, desc, h('div', { class: 'st-slider' }, s, out), kind);
  }
  /* Desktop size in DPI: presets plus a fine slider, both kept in step. 96 DPI is the default (100%). */
  function dpiRow() {
    var cur = PD.dpi.get(), out = h('span', { class: 'st-val st-dpi', text: PD.dpi.label(cur) });
    var seg, sl = PD.ui.slider(PD.dpi.min, PD.dpi.max, cur, function (v) { out.textContent = PD.dpi.label(v); }, function (v) { PD.dpi.set(v); syncSeg(PD.dpi.get()); }, 4);
    function syncSeg(v) {
      Array.prototype.forEach.call(seg.children, function (b, i) { b.classList.toggle('on', PD.dpi.presets[i] === v); });
    }
    seg = PD.ui.seg(PD.dpi.presets.map(function (d) { return { label: String(d), value: d }; }), cur, function (d) {
      PD.dpi.set(d); sl.value = d; sl.paint(); out.textContent = PD.dpi.label(d);
    });
    return row(t('Desktop size (DPI)'), 'Like Windows display scaling: a higher DPI makes everything on the desktop larger, a lower DPI fits more on screen. 96 is the default.',
      h('div', { class: 'st-dpi-ctl' }, seg, h('div', { class: 'st-slider' }, sl, out)), TAG_D);
  }
  function infoGrid(rows) {
    var dl = h('dl', { class: 'st-kv' });
    rows.forEach(function (r) { dl.appendChild(h('dt', { text: r[0] })); dl.appendChild(h('dd', { text: String(r[1]) })); });
    return dl;
  }
  function win_cleanup(off) { if (typeof off !== 'function') return; var n = document.querySelector('.st-content'); if (!n) return; var mo = new MutationObserver(function () { if (!document.body.contains(n) || !n.querySelector('.st-curprev')) { off(); mo.disconnect(); } }); mo.observe(n, { childList: true }); }
  function dev() { var r = PD.call('getDeviceInfo'); return r.ok ? r : {}; }

  /* ---- pages --------------------------------------------------------------------------------- */
  var P = {};
  P.premiumaccess = function (b) {
    b.appendChild(head('Premium Access', 'Unlock the complete PrismaDroid experience on this device.'));
    if (PD.settingsPremiumMount) PD.settingsPremiumMount(b);
    else b.appendChild(PD.ui.empty('shield', 'Premium Access unavailable', 'The license module could not be loaded.'));
  };

  P.display = function (b) {
    b.appendChild(head(t('Display'), 'How the desktop is laid out on this screen.'));
    var br = PD.call('getBrightness'), d = dev();
    b.appendChild(card(
      dpiRow(),
      br.ok ? sliderRow(t('Brightness'), 'Dims or brightens this app window. Android system brightness is not changed.', 5, 100, br.percent, function (v) { PD.call('setBrightness', v); }, function (v) { return v + '%'; }, TAG_A, 1) : null,
      row(t('Transparency effects'), 'Frosted-glass look for the taskbar and menus.', sw('transparency', true), TAG_D),
      row('Orientation', 'The desktop is locked to landscape, like a PC screen.', null)));
    b.appendChild(card(row('Screen', (d.screenWidthPx || '?') + ' x ' + (d.screenHeightPx || '?') + ' px, density ' + (d.density || '?'), androidBtn(null, 'display'), TAG_A)));
  };

  P.sound = function (b) {
    b.appendChild(head(t('Sound')));
    var v = PD.call('getVolume');
    b.appendChild(card(v.ok ? sliderRow('Media volume', 'Controls the Android media volume.', 0, 100, v.percent, function (x) { PD.call('setVolume', x); PD.status.volume = { percent: x }; PD.emit('status', PD.status); }, function (x) { return x + '%'; }, TAG_A, 1) : null,
      row('PrismaDroid UI sounds', 'Play Windows-style startup, app-open and notification sounds.', sw('ui_sounds', true), TAG_D),
      sliderRow('System sound volume', 'Loudness of the Windows sounds, relative to the media volume.', 0, 100, Math.round(PD.getNum('ui_sound_volume', 100)), function (x) { PD.put('ui_sound_volume', x); }, function (x) { return x + '%'; }, TAG_D, 5),
      row('Sound settings', null, androidBtn(null, 'sound'), TAG_A)));
    /* one row per sound: what it is for, a Play button to hear it, and its own on/off switch */
    b.appendChild(h('div', { class: 'st-sub', text: t('System sounds') }));
    var list = card();
    PD.sound.events.forEach(function (ev) {
      list.appendChild(row(t(ev.name), t(ev.desc), h('span', { class: 'st-snd' },
        btn(t('Play'), function () { PD.sound.play(ev.id, true); }), sw('snd_' + ev.id, true)), TAG_D));
    });
    b.appendChild(list);
  };

  P.notifications = function (b) {
    b.appendChild(head(t('Notifications')));
    var perm = (PD.call('getPermissions').permissions || []).filter(function (p) { return p.id === 'notifications'; })[0];
    var state = h('span', { class: 'st-val', text: perm ? (perm.granted ? 'Allowed' : 'Not allowed') : 'Unknown' });
    b.appendChild(card(
      row('Desktop notifications', 'Show banners and keep a list in the notification centre.', sw('notifications_on', true), TAG_D),
      row('Android notifications', 'Lets timers and alarms alert you when the app is in the background.', h('div', { class: 'st-inline' }, state, btn('Allow', function () {
        PD.acall('requestNotifications').then(function (r) { state.textContent = r.ok && r.granted ? 'Allowed' : 'Not allowed'; if (r.ok && !r.granted) PD.ui.toast('Allow notifications in Android settings.'); });
      })), TAG_A),
      row('Android notification settings', null, androidBtn(null, 'notifications'), TAG_A)));
  };

  P.power = function (b) {
    b.appendChild(head('Power & battery', 'Battery, screen and performance.'));
    var bat = PD.status.battery || {};
    b.appendChild(card(
      row('Battery', bat.percent >= 0 ? bat.percent + '%' + (bat.charging ? ', charging' : '') : 'Not available', androidBtn('Battery settings', 'battery'), TAG_A),
      row('Lock after being away', 'Locks the desktop when you return after this long.', PD.ui.select([[0, 'Never'], [1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes']].map(function (o) { return { value: String(o[0]), label: o[1] }; }), String(PD.getNum('autolock', 5)), function (v) { PD.put('autolock', v); }), TAG_D),
      row(t('Keep screen on'), 'Stops the screen turning off while the desktop is open.', sw('keep_awake', false, function (v) { PD.call('keepScreenOn', v); }), TAG_A),
      row(t('Live window resize'), 'Off (recommended): an outline follows your finger and the window resizes when you let go. Smoothest on phones. On: the window redraws while you drag.', sw('live_resize', false), TAG_D),
      row(t('Performance mode'), 'Auto turns off blur and heavy effects only while the desktop is slow.', PD.ui.select([['auto', 'Auto'], ['on', 'Always light'], ['off', 'Full effects']].map(function (o) { return { value: o[0], label: o[1] }; }), PD.get('perf_mode', 'auto'), function (v) { PD.put('perf_mode', v); if (PD.perf) PD.perf.apply(); }), TAG_D)));
  };

  P.freeform = function (b) {
    b.appendChild(head('Android apps in windows', 'Open Android apps in floating, resizable windows on the desktop.'));
    var fo = h('pre', { style: 'white-space:pre-wrap;font-size:.78rem;margin:0;padding:12px 18px' });
    var F = PD.freeform;
    b.appendChild(card(
      row('Activation Center', 'One guided screen that detects what is missing and fixes it: Shizuku, permission, connection and freeform setting.', btn(t('Set up'), function () { if (F) F.activate(); }, true), TAG_A),
      row('Open Android apps in floating windows', 'Needs Shizuku (ADB), Android 10+ and freeform support. Falls back to full screen when unavailable.', sw('freeform_enabled', false, function (v) { if (v && F) F.ensure(); }), TAG_D),
      row('Shizuku status', F ? F.message(F.refresh().state) : 'Not available', btn('Refresh', function () { if (F) PD.ui.toast(F.message(F.refresh().state)); }), TAG_A),
      row('Allow access', 'Shows the Shizuku permission prompt.', btn('Allow', function () { if (F) F.ensure(); }), TAG_A),
      row('Open Shizuku', 'Start the Shizuku service from its own app.', btn('Open', function () { if (F) F.openManager(); }), TAG_A),
      row('Enable system freeform', 'Sets enable_freeform_support and force_resizable_activities. Restart the phone afterwards.', btn('Apply', function () { if (F) F.systemSetup(true); }), TAG_A),
      row('Run diagnostics', 'Checks Shizuku, freeform support and the resize commands on this phone.', btn('Run', function () { if (F) F.diagnose().then(function (txt) { fo.textContent = txt; }); }), TAG_A),
      fo));
  };

  P.storage = function (b) {
    b.appendChild(head(t('Storage')));
    var si = PD.call('fsStorageInfo');
    if (si.ok) {
      var used = si.total - si.free;
      b.appendChild(card(h('div', { class: 'st-store' }, h('div', { class: 'st-sn', text: PD.fmt.bytes(used) + ' used of ' + PD.fmt.bytes(si.total) }), h('div', { class: 'fx-bar' }, h('i', { style: 'width:' + Math.round(used / Math.max(1, si.total) * 100) + '%' })), h('div', { class: 'st-rd', text: PD.fmt.bytes(si.free) + ' free on the device' })),
        row('Prisma Drive', 'Files stored by this app: ' + PD.fmt.bytes(si.driveUsed), btn('Open', function () { PD.wm.open('explorer', { id: 'L:', name: 'Prisma Drive' }); })),
        row('Recycle Bin', PD.fmt.bytes(si.recycleUsed) + ' held', btn('Open', function () { PD.wm.open('recyclebin'); })),
        row('Shared Android folders', si.folders + ' folder(s) shared with this app', btn('Manage', function () { PD.wm.open('explorer', { location: 'internal' }); })),
        row('Android storage settings', null, androidBtn(null, 'storage'), TAG_A)));
    } else b.appendChild(card(row('Storage', 'Storage information is not available.')));
  };

  /* Live desktop preview. It carries the wp-bg class, so the wallpaper engine paints it like the real desktop. */
  function preview(small) {
    return h('div', { class: 'st-prev wp-bg' + (small ? ' sm' : '') }, h('div', { class: 'st-prev-win' }, h('i'), h('b')), h('div', { class: 'st-prev-tb' }, h('i'), h('i'), h('i'), h('i')));
  }

  P.background = function (b) {
    b.appendChild(head(t('Background'), 'Pick a built-in picture, one of your own pictures or an MP4 video.'));
    b.appendChild(h('div', { class: 'st-hero' }, preview()));
    var grid = h('div', { class: 'st-walls' }), cur = PD.pers.wallpaperMode();
    var vInfo = h('div', { class: 'st-rd' }), vBtns = h('div', { class: 'st-inline' });
    function paint() {
      PD.clear(grid); cur = PD.pers.wallpaperMode();
      PD.pers.WALLPAPERS.forEach(function (w) {
        grid.appendChild(h('button', { class: 'st-wall' + (cur === w.id ? ' on' : ''), title: w.name, style: 'background-image:url("' + PD.pers.wallpaperFile(w.id) + '")', onclick: function () { PD.put('wallpaper', w.id); paint(); } }, h('span', { text: t(w.name) })));
      });
      if (PD.wallpaperData) grid.appendChild(h('button', { class: 'st-wall' + (cur === 'user' ? ' on' : ''), style: 'background-image:url("' + PD.wallpaperData + '")', onclick: function () { PD.put('wallpaper', 'user'); paint(); } }, h('span', { text: t('My picture') })));
      if (PD.pers.videoReady()) {
        var vp = PD.wallpaperVideo.poster;
        grid.appendChild(h('button', { class: 'st-wall video' + (cur === 'video' ? ' on' : ''), style: vp ? 'background-image:url("' + vp + '")' : 'background-color:#101B32', onclick: function () { PD.put('wallpaper', 'video'); paint(); } },
          h('i', { class: 'st-wall-play', html: PD.ic('play') }), h('span', { text: t('My video') })));
      }
      paintVideo();
    }
    function paintVideo() {
      PD.clear(vBtns);
      var has = PD.pers.videoReady();
      vInfo.textContent = has ? PD.wallpaperVideo.name + ' - ' + PD.fmt.bytes(PD.wallpaperVideo.size) + '. Plays on a loop, muted.' : 'Choose an MP4 file. It plays on a loop, muted, behind your icons and windows. Shorter clips with lower resolution save battery.';
      vBtns.appendChild(btn(t(has ? 'Change video...' : 'Choose video...'), function () {
        PD.pers.pickVideo().then(function (r) {
          if (!r.ok) { if (!r.cancelled) PD.ui.alert(t(r.error || 'Could not use that video.')); return; }
          PD.put('wallpaper', 'video'); PD.put('wallpaper_video_ts', Date.now()); paint();
        });
      }, true));
      if (has) vBtns.appendChild(btn(t('Remove'), function () { PD.pers.removeVideo().then(paint).catch(PD.fail); }));
    }
    paint();
    b.appendChild(card(h('div', { class: 'st-sub', text: t('Choose a background') }), grid));
    b.appendChild(card(
      row(t('Custom picture'), 'Opens the Android picker. The image is copied into this app, so the original is never changed.', h('div', { class: 'st-inline' }, btn(t('Browse...'), function () {
        PD.acall('pickWallpaper').then(function (r) {
          if (!r.ok) { if (!/cancel/i.test(r.error || '')) PD.fail(r); return; }
          return PD.pers.loadImagesAsync(true).then(function () { PD.put('wallpaper', 'user'); PD.put('wallpaper_ts', Date.now()); paint(); });
        }).catch(PD.fail);
      }, true), PD.wallpaperData ? btn(t('Remove'), function () { PD.call('removeWallpaper'); PD.wallpaperData = ''; if (PD.get('wallpaper') === 'user') PD.put('wallpaper', PD.pers.DEFAULT_WALLPAPER); paint(); }) : null)),
      h('div', { class: 'st-row' }, h('div', { class: 'st-rt' }, h('div', { class: 'st-rn', text: t('Custom video (MP4)') }), vInfo), h('div', { class: 'st-rc' }, vBtns)),
      row('Choose a fit for your desktop image', null, PD.ui.select([['cover', 'Fill'], ['contain', 'Fit'], ['center', 'Center'], ['tile', 'Tile']].map(function (o) { return { value: o[0], label: o[1] }; }), PD.get('wallpaper_fit', 'cover'), function (v) { PD.put('wallpaper_fit', v); }))));
    PD.pers.applyWallpaper();
  };

  P.themes = function (b) {
    b.appendChild(head(t('Themes'), 'A theme sets the colour mode and the background together.'));
    var pk = PD.pers.currentPack();
    var curName = h('div', { class: 'st-sn', text: t('Current theme') + ': ' + t(pk ? pk.name : 'Custom') });
    b.appendChild(h('div', { class: 'st-hero' }, preview(), h('div', { class: 'st-hero-t' }, curName, h('div', { class: 'st-rd', text: 'Change the background, colours or pointer to customise it.' }))));
    b.appendChild(card(
      linkRow('background', 'Background', 'image', 'Picture, video or your own photo'),
      linkRow('colors', 'Colors', 'brush', 'Light or dark mode and the accent colour'),
      linkRow('cursor', 'Mouse pointer', 'desktop', 'Pointer style and size'),
      linkRow('desktopicons', 'Desktop icons', 'grid-view', 'Which icons to show, and their style')));
    var g = h('div', { class: 'st-themes' });
    function paint() {
      PD.clear(g); var cp = PD.pers.currentPack();
      curName.textContent = t('Current theme') + ': ' + t(cp ? cp.name : 'Custom');
      PD.pers.THEME_PACKS.forEach(function (th) {
        g.appendChild(h('button', { class: 'st-theme' + (cp && cp.id === th.id ? ' on' : ''), title: t(th.name), onclick: function () { PD.pers.applyPack(th); paint(); } },
          h('div', { class: 'st-tp', 'data-mode': th.mode, style: 'background-image:url("' + PD.pers.wallpaperFile(th.wall) + '")' }, h('i'), h('i'), h('i')), h('span', { text: t(th.name) })));
      });
    }
    paint();
    b.appendChild(card(h('div', { class: 'st-sub', text: t('Select a theme') }), g));
    PD.pers.applyWallpaper();
  };

  P.colors = function (b) {
    b.appendChild(head(t('Colors'), 'Choose light or dark mode and the accent colour for buttons, selections and highlights.'));
    b.appendChild(card(
      row('Choose your mode', 'Changes the colours of the desktop and the apps.', PD.ui.select(PD.pers.THEMES.map(function (th) { return { value: th.id, label: t(th.name) }; }), PD.get('theme', 'light'), function (v) { PD.put('theme', v); }), TAG_D),
      row(t('Transparency effects'), 'Frosted-glass look for the taskbar and menus.', sw('transparency', true), TAG_D)));
    var g = h('div', { class: 'st-sw' }), curName = h('span', { class: 'st-val', text: PD.get('accent', '#0755F5').toUpperCase() });
    function paint() {
      PD.clear(g); var cur = PD.get('accent', '#0755F5').toLowerCase(); curName.textContent = cur.toUpperCase();
      PD.pers.ACCENTS.forEach(function (c) { g.appendChild(h('button', { class: 'st-swatch' + (cur === c.toLowerCase() ? ' on' : ''), title: c, style: 'background:' + c, onclick: function () { PD.put('accent', c); paint(); } })); });
    }
    paint();
    var pick = h('input', { type: 'color', class: 'st-color', value: PD.get('accent', '#0755F5').toLowerCase() });
    pick.addEventListener('change', function () { PD.put('accent', pick.value); paint(); });
    b.appendChild(card(row('Accent color', 'Shown on buttons, switches and selected items.', curName, TAG_D), g, row('Custom colour', null, pick)));
  };

  P.taskbar = function (b) {
    b.appendChild(head(t('Taskbar')));
    var tb = PD.pers.tb();
    b.appendChild(card(
      row('Taskbar alignment', null, PD.ui.seg([{ value: 'center', label: 'Center' }, { value: 'left', label: 'Left' }], tb.align, function (v) { PD.pers.setTb({ align: v }); PD.pers.applyMisc(); PD.emit('tbchange'); }), TAG_D),
      row('Automatically hide the taskbar', 'Move the pointer or swipe up from the bottom edge to show it.', PD.ui.toggle(!!tb.autohide, function (v) { PD.pers.setTb({ autohide: v }); PD.pers.applyMisc(); PD.emit('tbchange'); }), TAG_D),
      row('Search in taskbar', 'Show a search box like Windows 11, or only the search icon.', PD.ui.seg([{ value: 'box', label: 'Box' }, { value: 'icon', label: 'Icon' }], tb.searchMode === 'icon' ? 'icon' : 'box', function (v) { PD.pers.setTb({ searchMode: v }); PD.emit('tbchange'); }), TAG_D),
      row('Show Search', null, PD.ui.toggle(tb.search !== false, function (v) { PD.pers.setTb({ search: v }); PD.emit('tbchange'); }), TAG_D),
      row('Show Task View', null, PD.ui.toggle(tb.taskview !== false, function (v) { PD.pers.setTb({ taskview: v }); PD.emit('tbchange'); }), TAG_D),
      row('Pinned apps', 'Restore the default pinned apps.', btn('Reset', function () { PD.pers.setTb({ pins: PD.pers.DEFAULT_PINS.slice() }); PD.emit('tbchange'); PD.ui.toast('Taskbar pins reset'); }))));
  };

  P.desktopicons = function (b) {
    b.appendChild(head(t('Desktop icons')));
    var list = PD.desktop.visibleSystemIcons(), grid = h('div', { class: 'st-checks' });
    PD.pers.DEFAULT_ICONS.concat(['taskmgr']).filter(function (id) { return !(PD.pers.BLOCKED_DESKTOP_ICONS || []).includes(id); }).forEach(function (id) {
      var a = PD.apps[id]; if (!a) return;
      var cb = h('input', { type: 'checkbox' }); cb.checked = list.indexOf(id) >= 0;
      cb.addEventListener('change', function () {
        var cur = PD.desktop.visibleSystemIcons().filter(function (x) { return x !== id; }); if (cb.checked) cur.push(id); PD.desktop.setSystemIcons(cur);
      });
      grid.appendChild(h('label', { class: 'st-check' }, cb, PD.ai(a.icon || id, 'st-ci'), h('span', { text: t(a.name) })));
    });
    b.appendChild(card(
      row(t('Show desktop icons'), null, sw('icons_visible', true), TAG_D),
      row(t('Icon size'), null, PD.ui.seg([{ value: 's', label: t('Small') }, { value: 'm', label: t('Medium') }, { value: 'l', label: t('Large') }], PD.get('icon_size', 'm'), function (v) { PD.put('icon_size', v); PD.desktop.render(); }), TAG_D),
      row('App icon style', 'Switch between PrismaDroid, Windows 11-style and classic icon sets.', PD.ui.seg([
        { value: 'win11real', label: 'Windows 11' }, { value: 'win11', label: 'Fluent' }, { value: 'prisma', label: 'Prisma' }, { value: 'classic', label: 'Classic' }
      ], PD.iconPack ? PD.iconPack() : 'win11real', function (v) { PD.put('icon_pack', v); PD.refreshIconPack(); }), TAG_D),
      row('Reset icon layout', 'Puts the icons back in their default grid.', btn('Reset', function () { PD.desktop.resetLayout(); }))));
    b.appendChild(card(h('div', { class: 'st-sub', text: 'Icons to show' }), grid));
  };

  P.cursor = function (b) {
    b.appendChild(head('Mouse pointer', 'Pointer style and size, and a touchpad pointer for phones without a mouse.'));
    /* preview of every shape at the real size, like a cursor pack sheet */
    var prev = h('div', { class: 'st-curprev' });
    function paint() {
      PD.clear(prev); if (!PD.cursor) return; var size = PD.cursor.size();
      ['default', 'pointer', 'grab', 'grabbing', 'text', 'zoom-in', 'zoom-out', 'move', 'nwse', 'nesw', 'ew', 'ns'].forEach(function (k) {
        var sh = PD.cursor.shape(k, size) || PD.cursor.shape(k, size, 'win');
        prev.appendChild(h('span', { class: 'st-cp' }, sh ? h('img', { src: sh.src, width: size, height: size, alt: '', draggable: 'false' }) : null));
      });
    }
    paint(); var off = PD.on('cursor', paint); win_cleanup(off);
    b.appendChild(h('div', { class: 'st-card' }, h('div', { class: 'st-pad' }, prev, h('div', { class: 'st-rd st-cpn', text: t('Preview at the real pointer size') }))));
    b.appendChild(card(
      row('Cursor style', 'Choose the pointer appearance used by PrismaDroid.', PD.ui.select(Object.keys(PD.cursor.STYLES).map(function (k) { return { value: k, label: PD.cursor.STYLES[k] }; }),
        PD.cursor.style(), function (v) { PD.cursor.set(v, null); }), TAG_D),
      sliderRow('Cursor size', 'From very small (12 px) to very large (96 px). Also resizes the touch pointer.', PD.cursor.MIN, PD.cursor.MAX, PD.cursor.size(), function (v) { PD.cursor.set(null, v); }, function (v) { return Math.round(v) + ' px'; }, TAG_D, 2),
      row('Size presets', null, h('div', { class: 'st-presets' }, [[12, 'Tiny'], [20, 'Small'], [32, 'Default'], [48, 'Large']].map(function (x) { return btn(t(x[1]), function () { PD.cursor.set(null, x[0]); go('cursor'); }); })), TAG_D)
    ));
    b.appendChild(h('div', { class: 'st-sub', text: t('Touchpad pointer (no mouse needed)') }));
    var tpOn = PD.touchpad && PD.touchpad.enabled();
    b.appendChild(card(
      row('Touchpad pointer', 'Shows a pointer and a floating touchpad. Drag to move, tap to click, tap twice for double click, tap then drag to drag, hold for right click, two fingers to scroll. A real mouse keeps working too.',
        PD.ui.toggle(!!tpOn, function (v) { PD.touchpad.set(v); }), TAG_D),
      sliderRow('Pointer speed', 'How far the pointer moves for each finger movement.', 50, 400, PD.getNum('vp_speed', 160), function (v) { PD.put('vp_speed', Math.round(v)); }, function (v) { return Math.round(v) + '%'; }, TAG_D, 10),
      row('Touchpad size', 'Tap the resize icon on the touchpad to change it quickly.', PD.ui.seg([{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }], PD.get('vp_pad', 'm'),
        function (v) { PD.put('vp_pad', v); if (PD.touchpad.enabled()) PD.touchpad.set(true); }), TAG_D)
    ));
  };

  P.touch = function (b) {
    b.appendChild(head('Touch & controller', 'How the on-screen pointer behaves with a touchscreen or a gamepad.'));
    b.appendChild(card(
      row('Touch virtual cursor', 'Shows a Windows-style pointer while using the touchscreen. Tap acts as left click and normal touch/drag remains active.', sw('virtual_cursor', true, function (v) { PD.call('setVirtualCursorEnabled', v); }), TAG_D)
    ));
  };

  P.startmenu = function (b) {
    b.appendChild(head(t('Start menu')));
    var pins = PD.startPins(), wrap = h('div', { class: 'st-checks' });
    pins.forEach(function (id) {
      var a = PD.apps[id]; if (!a) return;
      wrap.appendChild(h('div', { class: 'st-check' }, PD.ai(a.icon || id, 'st-ci'), h('span', { text: t(a.name) }), h('button', { class: 'ibtn', title: 'Unpin', html: PD.ic('x'), onclick: function () { PD.pinStart(id, false); P.startmenu(reset(b)); } })));
    });
    b.appendChild(card(
      row('Show recommended items', 'Recently opened apps and files in the Start menu.', sw('start_recommended', true), TAG_D),
      row('Clear recent items', null, btn('Clear', function () { PD.recent.clear(); PD.ui.toast('Recent items cleared'); })),
      row('Pinned apps', 'Restore the default Start menu layout.', btn('Reset', function () { PD.put('start_pins', []); P.startmenu(reset(b)); }))));
    b.appendChild(card(h('div', { class: 'st-sub', text: t('Pinned') }), wrap));
  };
  function reset(b) { PD.clear(b); return b; }

  P.account = function (b) {
    b.appendChild(head('Your info'));
    var u = PD.user || {};
    var name = h('div', { class: 'st-rn', text: u.displayName || '' });
    b.appendChild(card(h('div', { class: 'st-profile' }, PD.ui.avatar(64), h('div', null, name, h('div', { class: 'st-rd', text: '@' + (u.username || '') + ' - Local account' })))));
    b.appendChild(card(
      row('Display name', null, btn('Change', function () {
        PD.ui.prompt('Name', { title: 'Display name', value: u.displayName, max: 60 }).then(function (v) {
          if (v === null) return; var r = PD.call('changeDisplayName', v); if (!r.ok) return PD.fail(r);
          var x = PD.call('getUser'); if (x.ok) { PD.user = x; name.textContent = x.displayName; PD.emit('user'); }
        });
      })),
      row('Account created', u.createdAt ? PD.fmt.dateTime(u.createdAt) : '', null),
      row('Lock now', null, btn(t('Lock'), function () { PD.power.lock(); })),
      row(t('Sign out'), 'Closes all windows and returns to the sign-in screen.', btn(t('Sign out'), function () { PD.ui.confirm('Sign out and close all windows?', { ok: t('Sign out'), uac: true }).then(function (y) { if (y) PD.power.signOut(); }); }, true))));
  };

  P.picture = function (b) {
    b.appendChild(head(t('Profile picture')));
    var av = h('div', { class: 'st-av' });
    function paint() { PD.clear(av); av.appendChild(PD.ui.avatar(96)); }
    paint();
    b.appendChild(card(h('div', { class: 'st-profile' }, av, h('div', { class: 'st-inline' }, btn('Choose a picture', function () {
      PD.acall('pickAvatar').then(function (r) {
        if (!r.ok) { if (!/cancel/i.test(r.error || '')) PD.fail(r); return; }
        return PD.pers.loadImagesAsync(true).then(function () { paint(); PD.emit('user'); });
      }).catch(PD.fail);
    }, true), btn('Remove', function () { PD.call('removeAvatar'); PD.avatarData = ''; paint(); PD.emit('user'); })))));
  };

  function pwForm(b, title, fields, submitLabel, onSubmit, note) {
    b.appendChild(head(title, note));
    var err = h('div', { class: 'dlg-err' }), inputs = {};
    var f = h('div', { class: 'st-form' });
    fields.forEach(function (fl) {
      inputs[fl.key] = h('input', { class: 'input', type: 'password', autocomplete: 'off', placeholder: fl.label, inputmode: fl.num ? 'numeric' : null, maxlength: fl.num ? 8 : 128 });
      f.appendChild(h('div', { class: 'field' }, h('label', { text: fl.label }), inputs[fl.key]));
    });
    f.appendChild(err);
    f.appendChild(h('div', { class: 'st-inline' }, btn(submitLabel, function () {
      err.textContent = ''; var vals = {}; Object.keys(inputs).forEach(function (k) { vals[k] = inputs[k].value; });
      var m = onSubmit(vals); if (m) { err.textContent = m; return; }
      Object.keys(inputs).forEach(function (k) { inputs[k].value = ''; });
    }, true)));
    b.appendChild(card(f));
  }
  P.password = function (b) {
    pwForm(b, t('Change password'), [{ key: 'o', label: 'Current password' }, { key: 'n', label: 'New password' }, { key: 'c', label: 'Confirm new password' }], 'Change password', function (v) {
      if (v.n.length < 4) return 'The new password must be at least 4 characters.';
      if (v.n !== v.c) return 'The new passwords do not match.';
      var r = PD.call('changePassword', v.o, v.n); if (!r.ok) return r.error || 'Could not change the password.';
      PD.ui.toast('Password changed');
    }, 'Passwords are stored as a salted PBKDF2 hash - never as plain text.');
  };
  P.pin = function (b) {
    var has = PD.call('getUser').hasPin;
    pwForm(b, t('Change PIN'), [{ key: 'p', label: 'Account password' }, { key: 'n', label: 'New PIN (4-8 digits, empty removes it)', num: true }], 'Save PIN', function (v) {
      if (v.n && !/^\d{4,8}$/.test(v.n)) return 'A PIN must be 4 to 8 digits.';
      var r = PD.call('changePin', v.p, v.n); if (!r.ok) return r.error || 'Could not change the PIN.';
      PD.ui.toast(v.n ? 'PIN saved' : 'PIN removed');
    }, has ? 'A PIN is currently set.' : 'No PIN is set yet.');
  };


  P.browser = function (b) {
    b.appendChild(head('Browser', 'Manage the desktop browser experience.'));
    var home = h('input', { class: 'input', type: 'url', value: PD.get('br_home', '') === 'newtab' ? '' : PD.get('br_home', ''), placeholder: t('New tab page') });
    var saveHome = btn('Save', function () {
      var v = String(home.value || '').trim();
      if (!v) { PD.put('br_home', ''); PD.ui.toast('Browser home page saved.'); return; }
      if (!/^https?:\/\//i.test(v)) { PD.ui.toast('Enter a valid HTTP or HTTPS address.', 'error'); return; }
      PD.put('br_home', v); PD.ui.toast('Browser home page saved.');
    });
    b.appendChild(card(
      row('Open desktop websites by default', 'Use a desktop-style user agent when supported by websites.', sw('br_desktop_default', true), TAG_D),
      row('Restore browser tabs', 'Restore the last open tab addresses when the Browser is reopened.', sw('br_restore_tabs', true), TAG_D),
      row('Remember browsing history', 'Store visited page addresses on this device.', sw('privacy_browser_history', true), TAG_D),
      row('Default home page', 'Leave empty to open the New tab page (search, quick links and your wallpaper).', h('div', { class: 'st-inline' }, home, saveHome), TAG_D),
      row('Show favorites bar', 'Your favorites under the address bar, like Edge.', sw('br_favbar', true), TAG_D),
      row('Show sidebar', 'A slim bar on the left with the New tab page, favorites, history and page size, like Opera.', sw('br_sidebar', false), TAG_D),
      row('New tab page layout', 'Quick links (a row of small tiles) or Speed Dial (a grid of large tiles).', PD.ui.seg([{ value: 'list', label: t('Quick links') }, { value: 'grid', label: t('Speed Dial') }], PD.get('br_ntp_layout', 'list'), function (v) { PD.put('br_ntp_layout', v); }), TAG_D),
      row('New tab page background', 'Use your desktop wallpaper or a plain background.', PD.ui.seg([{ value: 'wallpaper', label: t('Desktop wallpaper') }, { value: 'plain', label: t('Plain') }], PD.get('br_ntp_bg', 'wallpaper'), function (v) { PD.put('br_ntp_bg', v); }), TAG_D),
      row('Default desktop page size', 'Used for desktop websites.', PD.ui.seg([
        { value: '67', label: '67%' }, { value: '80', label: '80%' }, { value: '100', label: '100%' }, { value: '125', label: '125%' }
      ], String(PD.getNum('br_zoom', 80)), function (v) { PD.put('br_zoom', Number(v)); }), TAG_D),
      row('Clear browsing data', 'Clear cookies, cached files, website data and history.', btn('Clear data', function () {
        PD.ui.confirm('Cookies, cache, website data and history will be removed.', { title: 'Clear browsing data', ok: 'Delete', danger: true }).then(function (yes) {
          if (yes) { PD.send('browserClearData'); PD.put('br_history', []); PD.ui.toast('Browsing data cleared.'); }
        });
      }), TAG_D)
    ));
  };

  P.network = function (b) {
    b.appendChild(head(t('Network')));
    var r = PD.call('getStatus'), n = r.ok ? r.network : PD.status.network, d = dev();
    var type = { wifi: 'Wi-Fi', cellular: 'Mobile data', ethernet: 'Ethernet', none: 'Not connected' }[n.type] || n.type;
    b.appendChild(card(row(t('Wi-Fi status'), n.connected ? 'Connected via ' + type + (n.validated === false ? ' (no internet)' : '') : 'Not connected', androidBtn('Wi-Fi settings', 'wifi'), TAG_A),
      row('Network information', null, null), h('div', { class: 'st-pad' }, infoGrid([['Connection', type], ['Internet', n.validated === false ? 'Not verified' : n.connected ? 'Available' : 'No'], ['Download', n.downKbps ? (n.downKbps / 1000).toFixed(1) + ' Mbps (estimate)' : 'Unknown'], ['Upload', n.upKbps ? (n.upKbps / 1000).toFixed(1) + ' Mbps (estimate)' : 'Unknown'], ['Device', (d.manufacturer || '') + ' ' + (d.model || '')]]))));
  };

  P.airplane = function (b) {
    b.appendChild(head('Airplane mode', 'Turns off wireless radios on the whole phone.'));
    b.appendChild(card(row('Airplane mode', 'Android does not let apps toggle it. Use the Android panel.', androidBtn('Open', 'airplane'), TAG_A)));
  };

  P.bluetooth = function (b) {
    b.appendChild(head(t('Bluetooth')));
    var r = PD.call('getBluetooth');
    var s = !r.ok || !r.supported ? 'This device has no Bluetooth.' : r.enabled === null ? 'Status is hidden by Android until Bluetooth permission is granted.' : r.enabled ? 'On' : 'Off';
    b.appendChild(card(row('Bluetooth status', s, androidBtn('Bluetooth settings', 'bluetooth'), TAG_A)));
  };

  P.textsize = function (b) {
    b.appendChild(head('Text size', 'Make text on the desktop easier to read.'));
    b.appendChild(card(
      sliderRow(t('Text scaling'), 'Makes text larger or smaller everywhere.', 80, 160, Math.round(PD.getNum('text_scale', 1) * 100), function (v) { PD.put('text_scale', v / 100); }, function (v) { return v + '%'; }, TAG_D, 5),
      row('Display size', 'Make everything on the desktop larger or smaller (DPI).', btn('Open', function () { go('display'); }), TAG_D)));
  };

  P.visual = function (b) {
    b.appendChild(head('Visual effects', 'Animations and transparency.'));
    b.appendChild(card(
      row(t('Transparency effects'), 'Frosted-glass look for the taskbar and menus.', sw('transparency', true), TAG_D),
      row(t('Reduce animations'), 'Turns off window and menu animations.', sw('reduce_anim', false), TAG_D),
      row('Desktop animation profile', 'Choose the window motion profile. Reduce animations overrides this setting.', PD.ui.seg([
        { value: 'fast', label: 'Fast' }, { value: 'balanced', label: 'Balanced' }, { value: 'smooth', label: 'Smooth' }, { value: 'ultra', label: 'Ultra' }
      ], PD.get('motion_profile', 'balanced'), function (v) { PD.put('motion_profile', v); document.documentElement.setAttribute('data-motion', PD.getBool('reduce_anim', false) ? 'none' : v); }), TAG_D)));
    b.appendChild(card(row('Android accessibility', 'Screen readers, magnification and other Android services.', androidBtn(null, 'accessibility'), TAG_A)));
  };

  P.privacy = function (b) {
    b.appendChild(head('General', 'Choose what this desktop remembers.'));
    b.appendChild(card(
      row('Remember recent items', 'Shows recently used apps and files in Start.', sw('privacy_recents', true, function (v) { if (!v) PD.recent.clear(); }), TAG_D),
      row('Remember browsing history', 'Keeps the pages you visit in the Browser history list.', sw('privacy_browser_history', true), TAG_D),
      row('Remember window positions', 'Reopens apps where you left them.', sw('remember_windows', true), TAG_D),
      row('Clear browsing data', 'Removes cookies, cache and history from the Browser.', btn('Clear', function () { PD.ui.confirm('Clear cookies, cache and history?', { ok: 'Clear' }).then(function (y) { if (y) { PD.send('browserClearData'); PD.put('br_history', []); PD.ui.toast('Browsing data cleared'); } }); }))));
  };

  P.datainfo = function (b) {
    b.appendChild(head(t('Local data information'), 'Where your information lives.'));
    b.appendChild(card(h('p', { class: 'st-p', text: 'Everything - your account, notes, events, settings and Recycle Bin - is stored only on this device inside the app. Passwords are hashed with PBKDF2 and a unique salt. Nothing is uploaded. Removing the app deletes this data.' })));
  };

  P.permissions = function (b) {
    b.appendChild(head(t('App permissions'), 'PrismaDroid dex asks for as little as possible.'));
    var r = PD.call('getPermissions'), c = card();
    (r.permissions || []).forEach(function (p) {
      c.appendChild(row(p.label, p.description, h('span', { class: 'st-badge ' + (p.granted ? 'ok' : '') , text: p.granted ? 'Allowed' : 'Not allowed' })));
    });
    if (!(r.permissions || []).length) c.appendChild(row('Permissions', 'Could not be read.'));
    c.appendChild(row('Android app permissions', 'Change anything from the Android app page.', androidBtn(null, 'app'), TAG_A));
    b.appendChild(c);
  };

  P.language = function (b) {
    b.appendChild(head('Language & region', 'Desktop language and your region.'));
    b.appendChild(card(
      row(t('Language'), 'Changes the desktop language.', PD.ui.select(PD.LANGS.map(function (l) { return { value: l.id, label: l.native }; }), PD.get('lang', 'en'), function (v) { PD.put('lang', v); PD.setLang(v); PD.emit('lang'); PD.ui.toast('Language changed'); PD.refreshStatus && PD.refreshStatus(); }), TAG_D),
      row(t('Region'), null, PD.ui.select(PD.REGIONS.map(function (r) { return { value: r, label: r }; }), PD.get('region', PD.REGIONS[0]), function (v) { PD.put('region', v); }), TAG_D)));
  };

  P.datetime = function (b) {
    b.appendChild(head('Date & time', 'Clock and calendar format.'));
    b.appendChild(card(
      row('24-hour clock', null, sw('clock24', false), TAG_D),
      row('First day of the week', null, PD.ui.select([{ value: '0', label: 'Sunday' }, { value: '1', label: 'Monday' }, { value: '6', label: 'Saturday' }], String(PD.getNum('week_start', 0)), function (v) { PD.put('week_start', v); }), TAG_D)));
  };

  P.typing = function (b) {
    b.appendChild(head('Typing', 'Keyboard layout hint.'));
    b.appendChild(card(
      row(t('Keyboard'), 'Saved as a hint for hardware keyboards. The on-screen keyboard is chosen in Android.', PD.ui.select(PD.KEYBOARDS.map(function (k) { return { value: k, label: k }; }), PD.get('keyboard', PD.KEYBOARDS[0]), function (v) { PD.put('keyboard', v); }), TAG_D)));
  };

  P.about = function (b) {
    b.appendChild(head(t('About')));
    var d = dev(), name = PD.get('device_name', 'PRISMA-PC');
    b.appendChild(card(h('div', { class: 'st-profile' }, PD.logo('st-logo'), h('div', null, h('div', { class: 'st-rn', text: 'PrismaDroid dex' }), h('div', { class: 'st-rd', text: 'A desktop-style environment running inside an Android app.' })))));
    b.appendChild(card(row(t('Device name'), null, btn('Rename', function () {
      PD.ui.prompt(t('Device name'), { title: t('Device name'), value: name, max: 24, validate: function (v) { return /^[A-Za-z0-9 _-]{1,24}$/.test(v) ? '' : 'Use letters, numbers, spaces, dash or underscore.'; } }).then(function (v) { if (v !== null) { PD.put('device_name', v); P.about(reset(b)); } });
    })), h('div', { class: 'st-pad' }, infoGrid([[t('Device name'), name], ['Application', 'PRISMADROID'], [t('Version'), d.appVersion || PD.version], [t('Build number'), d.buildNumber || PD.build], ['Package', 'com.prismadroid.dex'],
      ['Device', ((d.manufacturer || '') + ' ' + (d.model || '')).trim() || 'Unknown'], ['Android', (d.androidVersion || '?') + ' (API ' + (d.sdk || '?') + ')'], ['Architecture', d.abi || '?'], ['Screen', (d.screenWidthPx || '?') + ' x ' + (d.screenHeightPx || '?')]]))));
    b.appendChild(card(h('p', { class: 'st-p', text: 'PrismaDroid dex is not Windows and does not replace Android. It is an ordinary Android app that draws a desktop-style interface and uses supported Android APIs for files, network and device status.' })));
  };

  /* ==== Windows 11 Settings layout (UI upgrade; version number unchanged) ===========================
     Title bar with search -> left list of 8 categories with colour icons -> category page -> sub-pages. */
  PD.i18nAdd && PD.i18nAdd({
    'Add device': 'Tambahkan perangkat', 'Printers & scanners': 'Pencetak', 'Wireless display': 'Tampilan nirkabel',
    'Default launcher': 'Peluncur default', 'Choose the home screen app': 'Pilih aplikasi layar beranda',
    'Add Bluetooth or other devices': 'Tambahkan Bluetooth atau perangkat lain', 'Configure, view or add printers': 'Konfigurasi, lihat, atau tambahkan pencetak',
    'Project this device to a wireless display': 'Proyeksikan perangkat ke tampilan nirkabel', 'Pointer style and size': 'Gaya dan ukuran penunjuk',
    'Choose a theme': 'Pilih tema', 'Installed apps': 'Aplikasi terpasang', 'See the apps built into this desktop': 'Lihat aplikasi bawaan desktop ini',
    'Icon pack': 'Paket ikon', 'Choose the look of app icons': 'Pilih tampilan ikon aplikasi', 'Update': 'Pembaruan PC', 'PC update': 'Pembaruan PC',
    'Local account': 'Akun lokal', 'Administrator': 'Administrator', 'Choose picture': 'Pilih gambar', 'Browse file': 'Telusuri file',
    'Rename': 'Ubah nama', 'Time zone': 'Zona waktu', 'Date & time': 'Tanggal & waktu', 'Privacy': 'Privasi', 'Policy': 'Kebijakan',
    'Update center': 'Pusat pembaruan', 'Check for updates': 'Periksa pembaruan', 'More options': 'Pilihan lainnya', 'App info': 'Info aplikasi',
    'Open the Android page for this app': 'Buka halaman Android untuk aplikasi ini',
    'Updates for PrismaDroid arrive as a new app install. This build has no update service.': 'Pembaruan PrismaDroid datang sebagai pemasangan aplikasi baru. Build ini tidak punya layanan pembaruan.',
    'This product is not affiliated with Microsoft and must not be confused with Microsoft products.': 'Produk ini tidak berafiliasi dengan Microsoft dan tidak boleh dikacaukan dengan Produk Microsoft.',
    'Built in': 'Bawaan', 'Settings': 'Pengaturan', 'Type to search': 'Cari pengaturan', 'Bluetooth is off or hidden by Android': 'Bluetooth mati atau disembunyikan Android',
    'Opens the Android Bluetooth panel': 'Membuka panel Bluetooth Android', 'Region': 'Wilayah', 'Version': 'Versi', 'Open': 'Buka', 'Opens in Android': 'Dibuka di Android',
    'Window snapping, desktops and switching': 'Jepret jendela, desktop, beralih tugas', 'Android apps can be opened from Start.': 'Aplikasi Android dapat dibuka dari Start.'
  });

  /* line glyphs for rows (follow the text colour); colour PNGs from the supplied icon pack are used for categories */
  PD.i18nAdd && PD.i18nAdd({
    'Leave empty to open the New tab page (search, quick links and your wallpaper).': 'Kosongkan untuk membuka halaman tab baru (pencarian, tautan cepat, dan wallpaper Anda).', 'Show favorites bar': 'Tampilkan bilah favorit', 'Your favorites under the address bar, like Edge.': 'Favorit Anda di bawah bilah alamat, seperti Edge.',
    'Show sidebar': 'Tampilkan sidebar', 'A slim bar on the left with the New tab page, favorites, history and page size, like Opera.': 'Bilah tipis di kiri berisi halaman tab baru, favorit, riwayat, dan ukuran halaman, seperti Opera.',
    'New tab page layout': 'Tata letak halaman tab baru', 'Quick links (a row of small tiles) or Speed Dial (a grid of large tiles).': 'Tautan cepat (satu baris ubin kecil) atau Speed Dial (kisi ubin besar).', 'New tab page background': 'Latar halaman tab baru', 'Use your desktop wallpaper or a plain background.': 'Pakai wallpaper desktop atau latar polos.',
    'Add phone apps to the desktop and open them in floating windows': 'Tambahkan aplikasi ponsel ke desktop dan buka di jendela mengambang', 'Add apps installed on this phone to the desktop and open them in floating windows.': 'Tambahkan aplikasi yang terpasang di ponsel ke desktop dan buka di jendela mengambang.',
    'Pick apps installed on this phone and put them on the desktop. Tap a shortcut to open it.': 'Pilih aplikasi yang terpasang di ponsel dan taruh di desktop. Ketuk shortcut untuk membukanya.', 'Check': 'Periksa', 'Set up floating windows': 'Siapkan jendela mengambang',
    'Checks every requirement and turns on System Floating Window step by step.': 'Memeriksa semua syarat dan mengaktifkan System Floating Window langkah demi langkah.',
    'Preview at the real pointer size': 'Pratinjau pada ukuran pointer sebenarnya', 'Touchpad pointer (no mouse needed)': 'Pointer touchpad (tanpa mouse)', 'Touchpad pointer': 'Pointer touchpad', 'Pointer speed': 'Kecepatan pointer', 'Touchpad size': 'Ukuran touchpad',
    'Size presets': 'Ukuran cepat', 'Tiny': 'Mungil', 'Small': 'Kecil', 'Medium': 'Sedang', 'Large': 'Besar', 'Vector pack': 'Paket vektor',
    'System sounds': 'Suara sistem', 'System sound volume': 'Volume suara sistem', 'Loudness of the Windows sounds, relative to the media volume.': 'Keras suara Windows, relatif terhadap volume media.',
    'Play': 'Putar', 'Desktop startup': 'Mulai desktop', 'App start': 'Aplikasi dibuka', 'Unlock': 'Buka kunci', 'Notification': 'Notifikasi', 'Confirmation': 'Konfirmasi', 'Change background': 'Ganti latar belakang',
    'Plays when the desktop starts after sign-in.': 'Diputar saat desktop mulai setelah masuk.', 'Plays when an app window opens.': 'Diputar saat jendela aplikasi dibuka.',
    'Plays when you unlock the screen.': 'Diputar saat Anda membuka kunci layar.', 'Plays when you shut down, restart or sign out.': 'Diputar saat Anda mematikan, memulai ulang, atau keluar.',
    'Plays when a notification arrives.': 'Diputar saat notifikasi masuk.', 'Plays for delete and sign-out confirmations.': 'Diputar untuk konfirmasi hapus dan keluar.',
    'Plays when you change the desktop background.': 'Diputar saat Anda mengganti latar belakang desktop.'
  });
  var GL = {
    display: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2.5 19h19"/>',
    sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    storage: '<rect x="3" y="9" width="18" height="6.5" rx="2"/><path d="M7 12.2h.01M10 12.2h.01"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h4.5v-6h3v6H18V10"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
    battery: '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3M7 11.5v2"/>',
    wifi: '<path d="M3 9.5a14 14 0 0 1 18 0M6 13a9.5 9.5 0 0 1 12 0M9 16.4a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/>',
    plane: '<path d="M21 15.5v-2l-8-5V4a1.5 1.5 0 0 0-3 0v4.5l-8 5v2l8-2.2V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-4.7z"/>',
    mouse: '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 7v4"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    cast: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8M12 16v4"/>',
    background: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 16l5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9" r="1.2"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.4-2.2-.7-1.4.2-2.8 1.8-2.8H18a2.5 2.5 0 0 0 2.5-2.5C20.5 7.2 16.8 3.5 12 3.5z"/><path d="M8 11h.01M11 8h.01M15 8.5h.01"/>',
    start: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><rect x="7" y="8" width="4" height="4"/><path d="M13.5 9h3M13.5 12h3M7 15.5h9.5"/>',
    taskbar: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15h18M8 17.2h8"/>',
    brush: '<path d="M14 4l6 6-8 8H7v-5z"/><path d="M5 20h6"/>',
    text: '<path d="M4 19l5.5-14L15 19M6.2 14h6.6M17 11v8M14.5 14.5h5"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><rect x="3.5" y="5" width="3" height="3" rx=".5"/><rect x="3.5" y="10.5" width="3" height="3" rx=".5"/><rect x="3.5" y="16" width="3" height="3" rx=".5"/>',
    iconpack: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    userinfo: '<circle cx="8.5" cy="9" r="3"/><path d="M3 18.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M16 8h5M16 12h5M16 16h4"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    rename: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.5-3 2.7-4.7 5.5-4.7 1 0 1.9.2 2.7.6M14 20l1-3.5 5-5 2.5 2.5-5 5z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.7 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.7-3.8-9S9.4 5.8 12 3z"/>',
    langs: '<path d="M4 6h9M8.5 4v2M6 6c.6 3.5 3 6 6 7M12 6c-.6 3.5-3 6-6.5 7.5"/><path d="M13.5 20l3.5-9 3.5 9M14.8 17h4.4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.1 8.1-7.5 9.5-4.4-1.4-7.5-5-7.5-9.5V6z"/>',
    key: '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5L20 3M16 7l3 3M13 10l2 2"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    signout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
    external: '<path d="M13 4h7v7M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    cursor: '<path d="M5 3l14 7-6 2-2 6z"/>',
    touch: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11M12 10.5a1.5 1.5 0 0 1 3 0V12M15 11.5a1.5 1.5 0 0 1 3 0V16c0 3-2 5-5 5h-1.5c-2 0-3.5-1-4.5-2.5L5 14.5a1.5 1.5 0 0 1 2.5-1.5L9 15"/>',
    bluetooth: '<path d="M7 7.5l10 9-5 4.5v-17l5 4.5-10 9"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  var GLALIAS = { desktop: 'display', volume: 'sound', drive: 'storage', 'wifi-off': 'wifi', airplane: 'plane', image: 'background', sliders: 'sparkle', windows: 'taskbar', 'grid-view': 'grid', user: 'userinfo', accessibility: 'text' };
  function gl(name, cls) {
    name = GLALIAS[name] || name;
    if (!GL[name]) return PD.icx(name, cls);
    return '<svg class="gi st-gl' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + GL[name] + '</svg>';
  }
  function navImg(key) { return '<img class="st-nimg" src="icons/settings-win/' + key + '.png" alt="" draggable="false">'; }
  function openPanel(panel) { var r = PD.call('openAndroidSettings', panel); if (!r.ok) PD.fail(r); }

  /* page table: [id, label, glyph, description, optional Android panel that opens instead of a page] */
  var CATS = [
    { id: 'system', name: 'System', icon: 'system', desc: 'Display, sound, notifications, power and storage', pages: [
      ['display', 'Display', 'display', 'Desktop size (DPI), brightness and screen'],
      ['sound', 'Sound', 'sound', 'Media volume and desktop sounds'],
      ['notifications', 'Notifications', 'bell', 'Banners and Android alerts'],
      ['power', 'Power & battery', 'battery', 'Battery, screen on, auto-lock and performance'],
      ['storage', 'Storage', 'storage', 'Prisma Drive, Recycle Bin and shared folders'],
      ['network', 'Network', 'wifi', 'Wi-Fi status and connection details'],
      ['airplane', 'Airplane mode', 'plane', 'Turn off all wireless radios'],
      ['launcher', 'Default launcher', 'home', 'Choose the home screen app', 'home'],
      ['about', 'About', 'info', 'Device name, version and Android details']] },
    { id: 'devices', name: 'Bluetooth & devices', icon: 'bluetooth', desc: 'Bluetooth, pointer, touch and gamepad', pages: [
      ['cursor', 'Mouse pointer', 'mouse', 'Style, size and touchpad pointer'],
      ['touch', 'Touch & controller', 'touch', 'Touch cursor and gamepad pointer'],
      ['printers', 'Printers & scanners', 'printer', 'Configure, view or add printers', 'print'],
      ['cast', 'Wireless display', 'cast', 'Project this device to a wireless display', 'cast'],
      ['bluetooth', 'Bluetooth', 'wifi', 'Bluetooth status', null, true]] },
    { id: 'personalization', name: 'Personalization', icon: 'personalization', desc: 'Background, colors, themes, Start and taskbar', pages: [
      ['background', 'Background', 'background', 'Picture, video or your own photo'],
      ['colors', 'Colors', 'palette', 'Light or dark mode and accent colour'],
      ['themes', 'Themes', 'brush', 'Install-free looks: mode and background together'],
      ['startmenu', 'Start menu', 'start', 'Pinned apps and recommended items'],
      ['taskbar', 'Taskbar', 'taskbar', 'Alignment, search, task view and pins'],
      ['desktopicons', 'Desktop icons', 'grid', 'Which icons to show, size and style'],
      ['textsize', 'Text size', 'text', 'Make text larger or smaller'],
      ['visual', 'Visual effects', 'sparkle', 'Transparency and animations']] },
    { id: 'apps', name: 'Apps', icon: 'apps', desc: 'Browser and Android apps in windows', pages: [
      ['droidapps', 'Android apps', 'grid', 'Add phone apps to the desktop and open them in floating windows'],
      ['installed', 'Installed apps', 'list', 'See the apps built into this desktop'],
      ['iconpack', 'Icon pack', 'iconpack', 'Choose the look of app icons', null, true],
      ['browser', 'Browser', 'globe', 'Home page, tabs, desktop sites and data'],
      ['freeform', 'Android apps in windows', 'layers', 'Floating windows with Shizuku']] },
    { id: 'accounts', name: 'Accounts', icon: 'accounts', desc: 'Your local account and sign-in', pages: [
      ['account', 'Your info', 'userinfo', 'Name, lock and sign out'],
      ['picture', 'Profile picture', 'camera', 'Choose or remove your picture'],
      ['password', 'Change password', 'key', 'Update your account password'],
      ['pin', 'Change PIN', 'lock', 'Set, change or remove your PIN'],
      ['signout', 'Sign out', 'signout', 'Close all windows and sign out']] },
    { id: 'time', name: 'Time & language', icon: 'time', desc: 'Language, region, clock and keyboard', pages: [
      ['datetime', 'Date & time', 'clock', '24-hour clock and first day of the week'],
      ['language', 'Language & region', 'langs', 'Desktop language and region'],
      ['typing', 'Typing', 'keyboard', 'Keyboard layout hint']] },
    { id: 'privacy', name: 'Privacy & security', icon: 'privacy', desc: 'What is remembered and what apps may do', pages: [
      ['privacy', 'General', 'shield', 'Recent items, history and window positions'],
      ['permissions', 'App permissions', 'key', 'What PrismaDroid may access on Android'],
      ['datainfo', 'Local data information', 'info', 'Where your data is stored']] },
    { id: 'premium', name: 'Premium Access', icon: 'system', desc: 'License, activation and exclusive features', pages: [
      ['premiumaccess', 'Premium Access', 'premium-access', 'Activate Premium and manage this device license'] ] },
    { id: 'update', name: 'PC update', icon: 'update', desc: 'Version and updates', pages: [] }
  ];
  var CATOF = {}, CATBYID = {}, PAGEMETA = {}, EXT = {};
  CATS.forEach(function (c) { CATBYID[c.id] = c; c.pages.forEach(function (p) { CATOF[p[0]] = c; PAGEMETA[p[0]] = p; if (p[4]) EXT[p[0]] = p[4]; }); });
  PD.settingsIndex = [];
  CATS.forEach(function (c) { c.pages.forEach(function (p) { PD.settingsIndex.push({ id: p[0], label: p[1], desc: p[3] || '', cat: c.name }); }); });
  var ALIAS = { wifi: 'network', user: 'account', sign: 'account', accessibility: 'c:personalization', hub: 'c:system', home: 'c:system', netcat: 'c:system', updates: 'c:update' };

  /* ---- extra sub-pages ------------------------------------------------------------------------ */
  P.installed = function (b) {
    b.appendChild(head(t('Installed apps'), 'Apps built into this desktop. Android apps open from Start.'));
    var c = card();
    Object.keys(PD.apps).forEach(function (id) {
      var a = PD.apps[id]; if (!a || !a.name) return;
      c.appendChild(h('div', { class: 'st-row' }, PD.ai(a.icon || id, 'st-ci'), h('div', { class: 'st-rt' }, h('div', { class: 'st-rn', text: t(a.name) }), h('div', { class: 'st-rd', text: t('Built in') }))));
    });
    b.appendChild(c);
  };
  P.droidapps = function (b) {
    b.appendChild(head(t('Android apps'), 'Add apps installed on this phone to the desktop and open them in floating windows.'));
    var F = PD.freeform, st = F ? F.refresh().state : 'unsupported_android', ready = st === 'ready', swEl;
    swEl = PD.ui.toggle(!!(F && F.enabled() && ready), function (v) {
      if (!F) return;
      if (v && !F.ready()) { PD.put('freeform_enabled', false); swEl.input.checked = false; F.activate().then(function () { go('droidapps'); }); return; }
      PD.put('freeform_enabled', v);
    });
    b.appendChild(card(
      row('System floating window', F ? F.message(st) : 'Not available', h('span', { class: 'st-snd' }, btn(t(ready ? 'Check' : 'Set up'), function () { if (F) F.activate().then(function () { go('droidapps'); }); }), swEl), TAG_A),
      row('Add apps to desktop', 'Pick apps installed on this phone and put them on the desktop. Tap a shortcut to open it.', btn(t('Choose apps'), function () { PD.droid.picker().then(function () { go('droidapps'); }); }), TAG_D)));
    b.appendChild(h('div', { class: 'st-sub', text: t('On the desktop') }));
    var pins = PD.droid.shortcuts(), c = card();
    if (!pins.length) c.appendChild(h('div', { class: 'st-row' }, h('div', { class: 'st-rt' }, h('div', { class: 'st-rd', text: t('No Android apps on the desktop yet.') }))));
    pins.forEach(function (pkg) {
      var sel = PD.ui.select([{ value: 'auto', label: t('Automatic') }, { value: 'float', label: t('Floating window') }, { value: 'normal', label: t('Normal (full screen)') }], PD.droid.mode(pkg), function (v) { PD.droid.setMode(pkg, v); });
      c.appendChild(h('div', { class: 'st-row' }, PD.droid.appIcon(pkg, 'st-ci'), h('div', { class: 'st-rt' }, h('div', { class: 'st-rn', text: PD.droid.nameOf(pkg) }), h('div', { class: 'st-rd ellipsis', text: pkg })),
        h('span', { class: 'st-snd' }, sel, btn(t('Remove'), function () { PD.droid.remove(pkg); go('droidapps'); }))));
    });
    b.appendChild(c);
  };
  P.iconpack = function (b) {
    b.appendChild(head(t('Icon pack'), 'Choose the look of app icons.'));
    b.appendChild(card(iconPackRow()));
  };
  P.update = function (b) { renderUpdate(b); };

  function iconPackRow() {
    return row(t('Icon pack'), t('Choose the look of app icons'), PD.ui.seg([
      { value: 'win11real', label: 'Windows 11' }, { value: 'win11', label: 'Fluent' }, { value: 'prisma', label: 'Prisma' }, { value: 'classic', label: 'Classic' }
    ], PD.iconPack ? PD.iconPack() : 'win11real', function (v) { PD.put('icon_pack', v); PD.refreshIconPack(); }), TAG_D);
  }
  function renameUser(nameEl) {
    var u = PD.user || {};
    PD.ui.prompt('Name', { title: 'Display name', value: u.displayName, max: 60 }).then(function (v) {
      if (v === null) return; var r = PD.call('changeDisplayName', v); if (!r.ok) return PD.fail(r);
      var x = PD.call('getUser'); if (x.ok) { PD.user = x; if (nameEl) nameEl.textContent = x.displayName; PD.emit('user'); }
    });
  }

  /* ---- building blocks of the new layout ------------------------------------------------------- */
  function linkRow(id, title, glyph, desc) {
    var ext = EXT[id];
    return h('button', { class: 'st-row st-link', onclick: function () { go(id); } },
      h('span', { class: 'st-lic', html: gl(glyph) }),
      h('span', { class: 'st-rt' }, h('span', { class: 'st-rn', text: t(title) }), desc ? h('span', { class: 'st-rd', text: t(desc) }) : null),
      h('span', { class: 'st-chev', html: ext ? gl('external') : PD.ic('chevron-right') }));
  }
  function pageRows(c, only) {
    var list = h('div', { class: 'st-card' });
    c.pages.forEach(function (p) { if (only && only.indexOf(p[0]) < 0) return; if (p[5]) return; list.appendChild(linkRow(p[0], p[1], p[2], p[3])); });
    return list;
  }
  function bigTitle(c) { return head(t(c.name)); }
  function infoBanner(text, glyph) { return h('div', { class: 'st-banner' }, h('span', { class: 'st-lic', html: gl(glyph || 'info') }), h('span', { text: t(text) })); }
  function devLine() { var d = dev(); return ((d.manufacturer || '') + ' ' + (d.model || '')).trim() || 'Android device'; }

  function tzLabel() {
    var o = -new Date().getTimezoneOffset(), s = o < 0 ? '-' : '+', a = Math.abs(o);
    var name = ''; try { name = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* optional */ }
    return '(UTC' + s + ('0' + Math.floor(a / 60)).slice(-2) + ':' + ('0' + (a % 60)).slice(-2) + ') ' + name.replace(/_/g, ' ');
  }

  function renderUpdate(b) {
    var d = dev(), ver = d.appVersion || PD.version;
    b.appendChild(head(t('PC update')));
    var ico = h('div', { class: 'st-upd-ic' }, h('img', { src: 'icons/settings-win/update.png', alt: '', draggable: 'false' }), h('span', { class: 'st-upd-ok', html: gl('check') }));
    b.appendChild(h('div', { class: 'st-upd' }, ico, h('div', { class: 'st-hero-t' }, h('div', { class: 'st-sn', text: t('Update center') }), h('div', { class: 'st-rd', text: t('Version') + ' ' + ver })),
      btn(t('Check for updates'), function () { PD.ui.toast(t('Updates for PrismaDroid arrive as a new app install. This build has no update service.')); }, true)));
    b.appendChild(h('div', { class: 'st-sub', text: t('More options') }));
    b.appendChild(h('div', { class: 'st-card' },
      linkRow('about', 'About', 'info', 'Device name, version and Android details'),
      h('button', { class: 'st-row st-link', onclick: function () { openPanel('app'); } }, h('span', { class: 'st-lic', html: gl('shield') }),
        h('span', { class: 'st-rt' }, h('span', { class: 'st-rn', text: t('App info') }), h('span', { class: 'st-rd', text: t('Open the Android page for this app') })), h('span', { class: 'st-chev', html: gl('external') }))));
  }

  /* category pages: each one mirrors the Windows 11 Settings screens */
  function renderCat(b, c) {
    b.appendChild(bigTitle(c));
    var d = dev(), u = PD.user || {};
    if (c.id === 'system') {
      var nm = PD.get('device_name', 'PRISMA-PC');
      b.appendChild(h('div', { class: 'st-sys' }, h('div', { class: 'st-frame' }, preview(true)), h('div', { class: 'st-sys-t' }, h('div', { class: 'st-sys-n', text: nm }),
        h('div', { class: 'st-rd', text: devLine() }), h('button', { class: 'st-lnk', text: t('Rename'), onclick: function () { go('about'); } }))));
      PD.pers.applyWallpaper();
      b.appendChild(pageRows(c));
      b.appendChild(infoBanner('This product is not affiliated with Microsoft and must not be confused with Microsoft products.'));
    } else if (c.id === 'devices') {
      b.appendChild(h('button', { class: 'st-add', onclick: function () { openPanel('bluetooth'); } }, h('span', { class: 'st-add-ic', html: gl('plus') }), h('span', { text: t('Add device') })));
      var bt = PD.call('getBluetooth'), on = !!(bt.ok && bt.supported && bt.enabled === true), swt;
      swt = PD.ui.toggle(on, function () { swt.input.checked = on; openPanel('bluetooth'); });
      var btRow = h('div', { class: 'st-row st-link', onclick: function () { go('bluetooth'); } }, h('span', { class: 'st-lic', html: gl('bluetooth') }),
        h('span', { class: 'st-rt' }, h('span', { class: 'st-rn', text: t('Bluetooth') }), h('span', { class: 'st-rd', text: !bt.ok || !bt.supported ? t('This device has no Bluetooth.') : bt.enabled === null ? t('Bluetooth is off or hidden by Android') : t('Opens the Android Bluetooth panel') })),
        h('span', { class: 'st-rc', onclick: function (e) { e.stopPropagation(); } }, swt));
      var list = pageRows(c); list.insertBefore(btRow, list.firstChild); b.appendChild(list);
    } else if (c.id === 'personalization') {
      var pk = PD.pers.currentPack(), thumbs = h('div', { class: 'st-hthemes' });
      function paintThumbs() {
        PD.clear(thumbs); var cp = PD.pers.currentPack();
        PD.pers.THEME_PACKS.slice(0, 4).forEach(function (th) {
          thumbs.appendChild(h('button', { class: 'st-hth' + (cp && cp.id === th.id ? ' on' : ''), title: t(th.name), onclick: function () { PD.pers.applyPack(th); paintThumbs(); } },
            h('div', { class: 'st-tp', 'data-mode': th.mode, style: 'background-image:url("' + PD.pers.wallpaperFile(th.wall) + '")' }, h('i'), h('i'), h('i'))));
        });
      }
      paintThumbs();
      b.appendChild(h('div', { class: 'st-phero' }, h('div', { class: 'st-frame big' }, preview()), h('div', { class: 'st-hero-t' }, h('div', { class: 'st-sn', text: t('Choose a theme') }), thumbs)));
      PD.pers.applyWallpaper();
      b.appendChild(pageRows(c));
    } else if (c.id === 'apps') {
      var packRow = h('div', { class: 'st-exp' }), body = h('div', { class: 'st-exp-b' }), opened = false, chev = h('span', { class: 'st-chev', html: PD.ic('chevron-down') });
      var head1 = h('button', { class: 'st-row st-link', onclick: function () { opened = !opened; body.style.display = opened ? '' : 'none'; chev.classList.toggle('open', opened); } },
        h('span', { class: 'st-lic', html: gl('iconpack') }), h('span', { class: 'st-rt' }, h('span', { class: 'st-rn', text: t('Icon pack') }), h('span', { class: 'st-rd', text: t('Choose the look of app icons') })), chev);
      body.style.display = 'none'; body.appendChild(iconPackRow());
      packRow.appendChild(head1); packRow.appendChild(body);
      var lst = h('div', { class: 'st-card' }); lst.appendChild(linkRow('installed', 'Installed apps', 'list', 'See the apps built into this desktop')); lst.appendChild(packRow);
      c.pages.forEach(function (p) { if (p[0] === 'installed' || p[0] === 'iconpack') return; lst.appendChild(linkRow(p[0], p[1], p[2], p[3])); });
      b.appendChild(lst);
    } else if (c.id === 'accounts') {
      var nameEl = h('div', { class: 'st-pf-n', text: u.displayName || u.username || 'PrismaDroid' });
      b.appendChild(h('div', { class: 'st-pf' }, PD.ui.avatar(120), h('div', { class: 'st-pf-t' }, nameEl, h('div', { class: 'st-pf-s', text: t('Local account') }), h('div', { class: 'st-pf-s', text: t('Administrator') }))));
      b.appendChild(h('div', { class: 'st-card' },
        linkRow('account', 'Your info', 'userinfo', 'Profile picture and username'),
        row(t('Choose picture'), null, btn(t('Browse file'), function () { go('picture'); }), null),
        row(u.displayName || u.username || 'PrismaDroid', null, btn(t('Rename'), function () { renameUser(nameEl); }), null)));
      var rest = h('div', { class: 'st-card' });
      ['password', 'pin', 'signout'].forEach(function (id) { var p = PAGEMETA[id]; rest.appendChild(linkRow(p[0], p[1], p[2], p[3])); });
      b.appendChild(rest);
      var icons = b.querySelectorAll('.st-card > .st-row:not(.st-link) '); /* plain rows get the matching glyph */
      if (icons[0]) icons[0].insertBefore(h('span', { class: 'st-lic', html: gl('camera') }), icons[0].firstChild);
      if (icons[1]) icons[1].insertBefore(h('span', { class: 'st-lic', html: gl('rename') }), icons[1].firstChild);
    } else if (c.id === 'time') {
      var now = new Date(), big = h('div', { class: 'st-clock', text: PD.fmt.time(now) }), dt = h('div', { class: 'st-rd', text: PD.fmt.date(now, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) });
      var tick = setInterval(function () { if (!big.isConnected) return clearInterval(tick); var n = new Date(); big.textContent = PD.fmt.time(n); dt.textContent = PD.fmt.date(n, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); }, 15000);
      b.appendChild(h('div', { class: 'st-thero' }, h('div', null, big, dt),
        h('div', { class: 'st-tinfo' }, h('span', { class: 'st-lic', html: gl('clock') }), h('div', null, h('div', { class: 'st-sn', text: t('Time zone') }), h('div', { class: 'st-rd', text: tzLabel() }))),
        h('div', { class: 'st-tinfo' }, h('span', { class: 'st-lic', html: gl('globe') }), h('div', null, h('div', { class: 'st-sn', text: t('Region') }), h('div', { class: 'st-rd', text: PD.get('region', PD.REGIONS[0]) })))));
      b.appendChild(pageRows(c));
    } else if (c.id === 'privacy') {
      b.appendChild(h('div', { class: 'st-sub', text: t('Privacy') }));
      b.appendChild(pageRows(c, ['privacy', 'permissions']));
      b.appendChild(h('div', { class: 'st-sub', text: t('Policy') }));
      b.appendChild(pageRows(c, ['datainfo']));
    } else if (c.id === 'update') {
      b.removeChild(b.lastChild); renderUpdate(b);
    } else b.appendChild(pageRows(c));
  }

  PD.apps.settings = {
    id: 'settings', name: 'Settings', icon: 'settings', size: [960, 580], min: [560, 360], multi: false,
    mount: function (win) {
      var nav = h('div', { class: 'st-nav' }), page = h('div', { class: 'st-page' }), box = h('div', { class: 'st-content' });
      page.appendChild(box);
      var cur = '';
      function catIdOf(id) { return id.indexOf('c:') === 0 ? id.slice(2) : (CATOF[id] ? CATOF[id].id : 'system'); }
      function show(id) {
        id = ALIAS[id] || id;
        if (id === 'signout') { PD.ui.confirm('Sign out and close all windows?', { ok: t('Sign out'), uac: true }).then(function (y) { if (y) PD.power.signOut(); }); return; }
        if (EXT[id]) { openPanel(EXT[id]); return; }
        if (id.indexOf('c:') === 0 ? !CATBYID[id.slice(2)] : !P[id]) id = 'c:system';
        cur = id; curId = id; PD.clear(box); page.scrollTop = 0;
        try {
          if (id.indexOf('c:') === 0) renderCat(box, CATBYID[id.slice(2)]);
          else P[id](box);
        } catch (e) { console.error(e); box.appendChild(PD.ui.empty('info', 'This page could not be shown', String(e.message || e))); }
        var cid = catIdOf(id);
        PD.$$('.st-ni', nav).forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-c') === cid); });
      }
      go = show;
      function build() {
        PD.clear(nav);
        var u = PD.user || {};
        nav.appendChild(h('button', { class: 'st-prof', onclick: function () { show('c:accounts'); } }, PD.ui.avatar(44),
          h('span', { class: 'st-prof-t' }, h('span', { class: 'st-prof-n ellipsis', text: u.displayName || u.username || 'PrismaDroid' }), h('span', { class: 'st-prof-s ellipsis', text: t('Local account') }))));
        CATS.forEach(function (c) {
          nav.appendChild(h('button', { class: 'st-ni' + (catIdOf(cur) === c.id ? ' on' : ''), 'data-c': c.id, onclick: function () { show('c:' + c.id); } },
            h('span', { class: 'st-nic', html: navImg(c.icon) }), h('span', { class: 'st-nl' }, h('span', { class: 'ellipsis', text: t(c.name) }))));
        });
      }

      /* title bar: gear icon from the supplied pack, app name, centred search box */
      win.bar.classList.add('st-bar');
      var wic = win.bar.querySelector('.w-ic'); if (wic) { wic.removeAttribute('data-icon-id'); wic.src = 'icons/settings-win/app-settings.png'; }
      win.setTitle(t('Settings'));
      var find = h('input', { class: 'st-hs-in', type: 'search', placeholder: t('Find a setting'), autocomplete: 'off', spellcheck: 'false' });
      var drop = h('div', { class: 'st-hs-drop' });
      var box2 = h('div', { class: 'st-hsearch' }, h('span', { class: 'st-hs-ic', html: PD.ic('search') }), find, drop);
      var sp = win.bar.querySelector('.w-spacer');
      win.bar.insertBefore(box2, sp.nextSibling); win.bar.insertBefore(h('div', { class: 'w-spacer' }), box2.nextSibling);
      function runSearch() {
        var q = find.value.toLowerCase().trim(); PD.clear(drop);
        if (!q) { drop.classList.remove('open'); return; }
        var found = 0;
        CATS.forEach(function (c) { c.pages.forEach(function (p) {
          if (p[5] && p[0] !== 'iconpack') { /* hidden helper entries still searchable */ }
          if (t(p[1]).toLowerCase().indexOf(q) < 0 && p[1].toLowerCase().indexOf(q) < 0 && String(p[3] || '').toLowerCase().indexOf(q) < 0 && t(p[3] || '').toLowerCase().indexOf(q) < 0) return;
          found++;
          drop.appendChild(h('button', { class: 'st-hs-item', onclick: function () { find.value = ''; runSearch(); show(p[0]); } },
            h('span', { class: 'st-lic', html: gl(p[2]) }), h('span', { class: 'st-rt' }, h('span', { class: 'st-rn', text: t(p[1]) }), h('span', { class: 'st-rd', text: t(c.name) }))));
        }); });
        if (!found) drop.appendChild(h('div', { class: 'st-none', text: t('No results found') }));
        drop.classList.add('open');
      }
      find.addEventListener('input', runSearch);
      find.addEventListener('keydown', function (e) { if (e.key === 'Escape') { find.value = ''; runSearch(); } else if (e.key === 'Enter') { var f = drop.querySelector('.st-hs-item'); if (f) f.click(); } });
      find.addEventListener('blur', function () { setTimeout(function () { drop.classList.remove('open'); }, 180); });
      find.addEventListener('focus', function () { if (find.value) runSearch(); });

      win.body.classList.add('st'); win.body.appendChild(nav); win.body.appendChild(page);
      win.showPage = show;
      win.on('lang', function () { build(); find.placeholder = t('Find a setting'); win.setTitle(t('Settings')); show(cur); });
      win.on('user', function () { build(); if (/^(account|picture|c:accounts|c:system)$/.test(cur)) show(cur); });
      /* narrow window: the list collapses to icons, like the Windows 11 Settings app */
      try {
        /* 6.2.3: hysteresis (compact below 640, full again above 700). Applied synchronously inside the observer
           callback, which runs before paint, so no frame is ever drawn with the wrong layout. */
        if (window.ResizeObserver) {
          var stCompact = false;
          new ResizeObserver(function () {
            var w = win.body.clientWidth;
            var next = stCompact ? (w < 700) : (w < 640);
            if (next !== stCompact) { stCompact = next; win.body.classList.toggle('st-compact', stCompact); }
          }).observe(win.body);
        }
      } catch (e) { /* optional */ }
      build(); show((win.args && win.args.page) || 'c:system');
    },
    onArgs: function (win, a) { if (a && a.page && win.showPage) win.showPage(a.page); }
  };
  try {
    var motion = PD.getBool('reduce_anim', false) ? 'none' : PD.get('motion_profile', 'balanced');
    document.documentElement.setAttribute('data-motion', /^(fast|balanced|smooth|ultra|none)$/.test(motion) ? motion : 'balanced');
    PD.on('cfg:reduce_anim', function () { document.documentElement.setAttribute('data-motion', PD.getBool('reduce_anim', false) ? 'none' : PD.get('motion_profile', 'balanced')); });
  } catch (e) { /* settings may initialize before desktop stage */ }
})();
