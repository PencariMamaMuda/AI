/* PrismaDroid dex - Browser. Each window owns one native WebView (BrowserHost.java) laid over the page area.
 * The WebView has no JavaScript bridge. JS keeps its bounds in sync with the window and hides it whenever
 * something is drawn above it (other windows, flyouts, menus, dialogs, Task View, lock screen). */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var DEFAULT_HOME = 'https://www.google.com';
  var BLOCKED = /^(javascript|file|content|intent|data|blob|vbscript|about|market|ftp|view-source):/i;
  var seq = 0;

  if (PD.i18nAdd) PD.i18nAdd({
    'Back': 'Kembali', 'Forward': 'Maju', 'Reload': 'Muat ulang', 'Stop': 'Berhenti', 'Home page': 'Beranda',
    'Search or enter address': 'Cari atau masukkan alamat', 'Bookmarks': 'Markah', 'Add bookmark': 'Tambah markah',
    'Remove bookmark': 'Hapus markah', 'No bookmarks yet': 'Belum ada markah', 'History': 'Riwayat', 'Clear history': 'Hapus riwayat',
    'Clear browsing data': 'Hapus data penjelajahan', 'Desktop site': 'Situs desktop', 'Use this page as home': 'Jadikan halaman beranda',
    'No history yet': 'Belum ada riwayat', 'That address is not allowed.': 'Alamat itu tidak diizinkan.',
    'This page could not be loaded': 'Halaman ini tidak dapat dimuat', 'Try again': 'Coba lagi', 'More': 'Lainnya',
    'Paused while something is on top of this window': 'Dijeda saat ada sesuatu di atas jendela ini',
    'Page size': 'Ukuran halaman', 'Page size (DPI)': 'Ukuran halaman (DPI)', 'Desktop site size': 'Ukuran situs desktop',
    'Smaller pages fit more on screen. Applies to the desktop site.': 'Halaman lebih kecil = lebih banyak muat di layar. Berlaku untuk situs desktop.'
  });
  PD.i18nAdd && PD.i18nAdd({
    'New tab': 'Tab baru', 'Close tab': 'Tutup tab', 'Search the web': 'Cari di web', 'Quick links': 'Tautan cepat', 'Speed Dial': 'Speed Dial', 'Add a site': 'Tambah situs', 'Edit site': 'Ubah situs', 'Site name': 'Nama situs', 'Address': 'Alamat',
    'Open in new tab': 'Buka di tab baru', 'Favorites': 'Favorit', 'Other favorites': 'Favorit lainnya', 'Show favorites bar': 'Tampilkan bilah favorit', 'Show sidebar': 'Tampilkan sidebar', 'New tab page': 'Halaman tab baru',
    'Use new tab page as home': 'Jadikan halaman tab baru sebagai beranda', 'Favorites appear here. Tap the star in the address bar to add this page.': 'Favorit muncul di sini. Ketuk bintang di bilah alamat untuk menambahkan halaman ini.',
    'Customize page': 'Sesuaikan halaman', 'Layout': 'Tata letak', 'Background': 'Latar belakang', 'Desktop wallpaper': 'Wallpaper desktop', 'Plain': 'Polos', 'Enter a name and a web address.': 'Isi nama dan alamat web.',
    'Remove': 'Hapus', 'Edit': 'Ubah', 'Cancel': 'Batal', 'Save': 'Simpan', 'Profile': 'Profil', 'Secure connection': 'Koneksi aman', 'Reset quick links': 'Atur ulang tautan cepat', 'More favorites': 'Favorit lainnya'
  });
  /* monochrome line icons for the browser chrome (the shared icon set has coloured pictures for some of these names) */
  var GI = {
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    list: '<path d="M6 4h12a1 1 0 0 1 1 1v15l-7-3.800L5 20V5a1 1 0 0 1 1-1z"/>',
    history: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 5v4h4"/><path d="M12 8v4.500l3 1.800"/>',
    desktop: '<rect x="3" y="4.500" width="18" height="12" rx="1.600"/><path d="M8 20h8M12 16.500V20"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'grid-view': '<rect x="4" y="4" width="6.500" height="6.500" rx="1.200"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.200"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.200"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.200"/>',
    'list-lines': '<path d="M8 6.500h12M8 12h12M8 17.500h12M4 6.500h.01M4 12h.01M4 17.500h.01"/>'
  };
  function ic(n) { return GI[n] ? '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + GI[n] + '</svg>' : PD.ic(n); }

  /* Page size = how large a desktop site is drawn (like Windows display scaling, but per Browser). Percent of 1:1. */
  var ZOOMS = [50, 67, 80, 90, 100, 110, 125, 150];
  function zoomLabel(z) { return z + '% (' + Math.round(96 * z / 100) + ' DPI)'; }

  /* Only http(s) addresses may be opened. Plain words become a search. */
  function normalize(raw) {
    raw = String(raw === null || raw === undefined ? '' : raw).trim();
    if (!raw || raw.length > 2000) return null;
    if (BLOCKED.test(raw)) return null;
    if (/^https?:\/\//i.test(raw)) {
      try { var u = new URL(raw); return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null; } catch (e) { return null; }
    }
    var schemeLike = /^[a-z][a-z0-9+.\-]*:/i.test(raw) && !/^[^\s:\/]+:\d+(\/|$)/.test(raw);
    if (schemeLike && !/\s/.test(raw)) return null;
    if (!/\s/.test(raw) && (/^[^\s\/?#]+\.[a-z]{2,}(:\d+)?([\/?#].*)?$/i.test(raw) || /^localhost(:\d+)?([\/?#].*)?$/i.test(raw))) {
      try { return new URL('https://' + raw).href; } catch (e2) { return null; }
    }
    return DEFAULT_HOME + '/?q=' + encodeURIComponent(raw);
  }
  PD.browserUrl = normalize;

  /* the home page is the New tab page unless a web address was chosen in Settings (br_home) */
  function homeUrl() { var raw = PD.get('br_home', ''); if (!raw || raw === 'newtab') return ''; return normalize(raw) || ''; }
  function historyOn() { return PD.getBool('privacy_browser_history', true); }
  function host(u) { try { return new URL(u).hostname; } catch (e) { return u; } }
  function rectsHit(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '\u2026' : s; }

  /* site colours for the letter "favicons" and Speed Dial tiles (no network is used for icons) */
  var BRAND = { 'google': '#4285F4', 'youtube': '#E52D27', 'wikipedia': '#6B6B6B', 'github': '#24292F', 'reddit': '#FF4500', 'bing': '#008373', 'facebook': '#1877F2', 'twitter': '#1D9BF0', 'x.com': '#111111',
    'amazon': '#FF9900', 'netflix': '#E50914', 'instagram': '#D6249F', 'linkedin': '#0A66C2', 'whatsapp': '#25D366', 'spotify': '#1DB954', 'microsoft': '#0067B8', 'outlook': '#0078D4', 'yahoo': '#6001D2', 'duckduckgo': '#DE5833', 'openai': '#10A37F', 'stackoverflow': '#F48024' };
  function siteColor(url, title) {
    var s = (host(url) + ' ' + (title || '')).toLowerCase();
    for (var k in BRAND) if (s.indexOf(k) >= 0) return BRAND[k];
    var hsh = 0, x = host(url) || title || '?'; for (var i = 0; i < x.length; i++) hsh = (hsh * 31 + x.charCodeAt(i)) >>> 0;
    return 'hsl(' + (hsh % 360) + ',55%,45%)';
  }
  function fav(url, title, cls) {
    if (!url) return h('span', { class: 'br-fav globe ' + (cls || ''), html: PD.ic('globe') });
    var letter = String(title || host(url) || '?').replace(/^(www\.)/i, '').charAt(0).toUpperCase() || '?';
    return h('span', { class: 'br-fav ' + (cls || ''), style: 'background:' + siteColor(url, title), text: letter });
  }
  var DEFAULT_QUICK = [['Google', 'https://www.google.com'], ['YouTube', 'https://www.youtube.com'], ['Wikipedia', 'https://www.wikipedia.org'], ['GitHub', 'https://github.com'], ['Reddit', 'https://www.reddit.com'],
    ['Bing', 'https://www.bing.com'], ['Stack Overflow', 'https://stackoverflow.com'], ['Android Developers', 'https://developer.android.com']].map(function (x) { return { title: x[0], url: x[1] }; });
  function quickLinks() { var q = PD.getJSON('br_quick', null); return Array.isArray(q) ? q.filter(function (x) { return x && normalize(x.url); }).slice(0, 24) : DEFAULT_QUICK.slice(); }

  function mount(win) {
    var id = 'br' + (++seq) + 'x' + win.id;
    var S = { url: '', title: '', loading: false, canBack: false, canForward: false, error: null, desktop: PD.getBool('br_desktop_default', true), zoom: PD.clamp(PD.getNum('br_zoom', 80), 40, 200), moving: false, progress: 0, opened: false, nativeShown: null, pending: false };
    var btn = function (icon, label, fn) { return h('button', { class: 'ibtn', title: label, 'aria-label': label, html: ic(icon), onclick: fn }); };
    var ntpActive = function () { return !S.url && !S.pending && !S.loading && !S.error && !(!S.opened && S.startUrl); };

    var bBack = btn('arrow-left', t('Back'), function () { PD.send('browserBack', id); });
    var bFwd = btn('arrow-right', t('Forward'), function () { PD.send('browserForward', id); });
    var bReload = btn('refresh', t('Reload'), function () { if (S.loading) PD.send('browserStop', id); else PD.send('browserReload', id); });
    var bHome = btn('home', t('Home page'), function () { goHome(); });
    var addr = h('input', { class: 'br-addr', type: 'text', placeholder: t('Search or enter address'), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', inputmode: 'url', maxlength: 2000 });
    var addrIc = h('span', { class: 'br-aic', html: PD.ic('search') });
    var bStar = btn('star', t('Add bookmark'), toggleBookmark); bStar.classList.add('br-star');
    var addrBox = h('div', { class: 'br-addrbox' }, addrIc, addr, bStar);
    var bFavs = btn('list', t('Bookmarks'), function () { favMenu(bFavs); });
    var bHist = btn('history', t('History'), function () { histMenu(bHist); });
    var bDesk = btn('desktop', t('Desktop site'), function () {
      S.desktop = !S.desktop; bDesk.classList.toggle('on', S.desktop);
      if (S.opened) PD.send('browserDesktopMode', id, S.desktop);
    });
    var bZoom = btn('sliders', t('Page size (DPI)'), function () { zoomMenu(bZoom); });
    var bProf = h('button', { class: 'ibtn br-prof', title: t('Profile'), 'aria-label': t('Profile'), onclick: function () { PD.wm.open('settings', { page: 'account' }); } }, PD.ui.avatar(22));
    var bMore = btn('more', t('More'), function () { moreMenu(bMore); });
    [bHist, bDesk, bZoom].forEach(function (b) { b.classList.add('opt1'); }); [bHome, bFavs, bProf].forEach(function (b) { b.classList.add('opt2'); });
    var bar = h('div', { class: 'br-bar' }, bBack, bFwd, bReload, bHome, addrBox, bFavs, bHist, bDesk, bZoom, bProf, bMore);
    var favbar = h('div', { class: 'br-favbar' });

    var savedTabs = PD.getBool('br_restore_tabs', true) ? PD.getJSON('br_tabs_session', []) : [];
    var tabs = Array.isArray(savedTabs) && savedTabs.length ? savedTabs.slice(0, 12).map(function (x, i) { return { id: 'tab' + (i + 1), title: x.title || 'New tab', url: normalize(x.url || '') || '' }; }) : [{ id: 'tab1', title: 'New tab', url: '' }];
    var activeTab = 0;
    if (tabs[activeTab] && tabs[activeTab].url) S.startUrl = tabs[activeTab].url;
    /* tabs live in the title bar, like Edge */
    var tabbar = h('div', { class: 'br-tabs' });
    win.bar.classList.add('br-merged');
    var wsp = win.bar.querySelector('.w-spacer'); win.bar.insertBefore(tabbar, wsp);
    function syncTabMeta() {
      tabs[activeTab].url = S.url || (!S.opened ? S.startUrl : '') || '';
      tabs[activeTab].title = S.title || (tabs[activeTab].url ? host(tabs[activeTab].url) : 'New tab');
      PD.put('br_tabs_session', tabs.map(function (x) { return { title: x.title, url: x.url }; }), true);
    }
    function loadTab(index) {
      syncTabMeta(); activeTab = index; S.error = null;
      S.url = tabs[index].url || ''; S.title = tabs[index].title || 'New tab';
      var target = tabs[index].url || homeUrl() || 'home';
      S.pending = !!tabs[index].url;
      if (S.opened) PD.send('browserLoad', id, target); else { S.startUrl = tabs[index].url || homeUrl(); sync(); }
      drawTabs(); render();
    }
    function drawTabs() {
      PD.clear(tabbar);
      tabs.forEach(function (tab, index) {
        var title = tab.title && tab.title !== 'New tab' ? tab.title : t('New tab');
        var b = h('div', { class: 'br-tab' + (index === activeTab ? ' on' : ''), role: 'tab', 'aria-selected': index === activeTab ? 'true' : 'false', title: tab.url || t('New tab'), tabindex: '0',
          onclick: function () { if (index !== activeTab) loadTab(index); } }, fav(tab.url, tab.title), h('span', { class: 'br-tab-t', text: short(title, 28) }));
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
        if (tabs.length > 1) b.appendChild(h('button', { class: 'br-tab-close', title: t('Close tab'), 'aria-label': t('Close tab'), html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); closeTab(index); } }));
        PD.ctx(b, function (x, y) { PD.ui.menu(x, y, [{ label: t('New tab'), icon: 'plus', action: newTab }, { label: t('Close tab'), icon: 'close', disabled: tabs.length < 2, action: function () { closeTab(index); } }]); });
        tabbar.appendChild(b);
      });
      tabbar.appendChild(h('button', { class: 'br-tab-add', title: t('New tab'), 'aria-label': t('New tab'), html: PD.ic('plus'), onclick: newTab }));
    }
    function newTab() {
      if (tabs.length >= 12) { PD.ui.toast('Close a tab first.'); return; }
      syncTabMeta();
      tabs.push({ id: 'tab' + (tabs.length + 1), title: 'New tab', url: '' });
      activeTab = tabs.length - 1; S.url = ''; S.title = ''; S.error = null; S.pending = false;
      var u = homeUrl();
      if (S.opened) PD.send('browserLoad', id, u || 'home'); else S.startUrl = u;
      drawTabs(); render();
    }
    function closeTab(index) {
      if (tabs.length === 1) { tabs[0] = { id: 'tab1', title: 'New tab', url: '' }; activeTab = 0; showNewTab(); drawTabs(); return; }
      var wasActive = index === activeTab; tabs.splice(index, 1);
      if (index < activeTab) activeTab--;
      else if (wasActive) activeTab = Math.min(index, tabs.length - 1);
      if (wasActive) {
        S.error = null; S.url = tabs[activeTab].url || ''; S.title = tabs[activeTab].title || 'New tab'; S.pending = !!S.url;
        PD.send('browserLoad', id, tabs[activeTab].url || homeUrl() || 'home');
      }
      drawTabs(); render();
    }

    /* ---------- the page area: sidebar + (native page | New tab page) ---------- */
    var prog = h('div', { class: 'br-prog' }, h('i'));
    var phIcon = h('div', { class: 'br-ph-ic', html: PD.ic('globe') });
    var phTitle = h('div', { class: 'br-ph-t' }), phUrl = h('div', { class: 'br-ph-u' }), phNote = h('div', { class: 'br-ph-n' });
    var phBtn = h('button', { class: 'btn primary', text: t('Try again'), onclick: function () { S.error = null; render(); PD.send('browserReload', id); } });
    var ph = h('div', { class: 'br-ph' }, phIcon, phTitle, phUrl, phNote, phBtn);
    var ntp = buildNtp();
    var view = h('div', { class: 'br-view' }, ph, ntp.el);
    var sbtn = function (icon, label, fn) { return h('button', { class: 'br-sb', title: label, 'aria-label': label, html: ic(icon), onclick: fn }); };
    var side = h('div', { class: 'br-side' }, sbtn('home', t('New tab page'), function () { showNewTab(); }), sbtn('star', t('Favorites'), function (e) { favMenu(e.currentTarget, true); }),
      sbtn('history', t('History'), function (e) { histMenu(e.currentTarget, true); }), sbtn('sliders', t('Page size (DPI)'), function (e) { zoomMenu(e.currentTarget, true); }), h('span', { class: 'sp' }),
      sbtn('settings', t('Settings'), function () { PD.wm.open('settings', { page: 'browser' }); }));
    var root = h('div', { class: 'br' }, bar, favbar, h('div', { class: 'br-body' }, side, h('div', { class: 'br-main' }, prog, view)));
    win.body.appendChild(root);
    drawTabs();
    try { if (window.ResizeObserver) new ResizeObserver(function () { var w = root.clientWidth; root.classList.toggle('br-narrow', w < 720); root.classList.toggle('br-tight', w < 540); drawFav(); }).observe(root); } catch (e) { /* optional */ }

    /* ---------- New tab page: search, quick links / Speed Dial, desktop wallpaper ---------- */
    function siteDialog(site) {
      var n = h('input', { class: 'input', type: 'text', value: site ? site.title : '', placeholder: t('Site name'), maxlength: 60 }), u = h('input', { class: 'input', type: 'url', value: site ? site.url : '', placeholder: 'https://example.com', inputmode: 'url' });
      return PD.ui.dialog({ title: t(site ? 'Edit site' : 'Add a site'), width: 420, body: h('div', { class: 'br-sd' }, h('label', null, h('span', { text: t('Site name') }), n), h('label', null, h('span', { text: t('Address') }), u)),
        buttons: [{ label: t('Cancel'), value: null }, { label: t('Save'), primary: true, value: function () {
          var url = /^https?:\/\//i.test(u.value.trim()) ? normalize(u.value) : normalize('https://' + u.value.trim().replace(/^\/+/, ''));
          if (!url || !n.value.trim() && !host(url)) { PD.ui.toast(t('Enter a name and a web address.'), 'error'); return undefined; }
          return { title: (n.value.trim() || host(url).replace(/^www\./, '')).slice(0, 60), url: url };
        } }] });
    }
    function buildNtp() {
      var el = h('div', { class: 'br-ntp' }), clock = h('div', { class: 'br-clock' }), date = h('div', { class: 'br-date' }), q = h('input', { class: 'br-nq', type: 'text', placeholder: t('Search the web'), spellcheck: 'false', autocomplete: 'off', enterkeyhint: 'search' });
      var tiles = h('div', { class: 'br-tiles' }), tick = null;
      var layout = function () { return PD.get('br_ntp_layout', 'list') === 'grid' ? 'grid' : 'list'; };
      function setLayout(v) { PD.put('br_ntp_layout', v); paint(); }
      function save(list) { PD.put('br_quick', list); paint(); }
      function tile(s, i) {
        var a = h('button', { class: 'br-tile', title: s.url, onclick: function () { go(s.url); } }, fav(s.url, s.title, 'big'), h('span', { class: 'br-tile-t', text: s.title }));
        a.style.setProperty('--tile', siteColor(s.url, s.title));
        PD.ctx(a, function (x, y) { PD.ui.menu(x, y, [{ label: t('Open'), icon: 'external', action: function () { go(s.url); } }, { label: t('Open in new tab'), icon: 'plus', action: function () { newTab(); go(s.url); } }, { sep: true },
          { label: t('Edit'), icon: 'edit', action: function () { siteDialog(s).then(function (v) { if (v) { var l = quickLinks(); l[i] = v; save(l); } }); } },
          { label: t('Remove'), icon: 'trash', action: function () { var l = quickLinks(); l.splice(i, 1); save(l); } }]); });
        return a;
      }
      function paint() {
        el.className = 'br-ntp ' + layout() + (PD.get('br_ntp_bg', 'wallpaper') === 'plain' ? ' plain' : '');
        PD.clear(tiles);
        quickLinks().forEach(function (s, i) { tiles.appendChild(tile(s, i)); });
        tiles.appendChild(h('button', { class: 'br-tile add', title: t('Add a site'), onclick: function () { siteDialog().then(function (v) { if (v) { var l = quickLinks(); l.push(v); save(l); } }); } }, h('span', { class: 'br-fav big plus', html: PD.ic('plus') }), h('span', { class: 'br-tile-t', text: t('Add a site') })));
        var now = new Date(); clock.textContent = PD.fmt.time(now); date.textContent = PD.fmt.date(now, { weekday: 'long', month: 'long', day: 'numeric' });
      }
      function submit() { var v = q.value.trim(); if (v) { q.value = ''; go(v); } }
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      var gear = h('button', { class: 'br-ngear', title: t('Customize page'), 'aria-label': t('Customize page'), html: ic('settings'), onclick: function (e) {
        var r = e.currentTarget.getBoundingClientRect();
        PD.ui.menu(r.right / PD.s - 220, r.bottom / PD.s + 4, [{ label: t('Layout'), disabled: true }, { label: t('Quick links'), checked: layout() === 'list', action: function () { setLayout('list'); } }, { label: t('Speed Dial'), checked: layout() === 'grid', action: function () { setLayout('grid'); } }, { sep: true },
          { label: t('Background'), disabled: true }, { label: t('Desktop wallpaper'), checked: PD.get('br_ntp_bg', 'wallpaper') !== 'plain', action: function () { PD.put('br_ntp_bg', 'wallpaper'); paint(); } }, { label: t('Plain'), checked: PD.get('br_ntp_bg', 'wallpaper') === 'plain', action: function () { PD.put('br_ntp_bg', 'plain'); paint(); } }, { sep: true },
          { label: t('Reset quick links'), icon: 'refresh', action: function () { PD.put('br_quick', null); paint(); } }]);
      } });
      var toggles = h('div', { class: 'br-ntog' }, h('button', { class: 'ibtn', title: t('Quick links'), 'aria-label': t('Quick links'), html: ic('list-lines'), onclick: function () { setLayout('list'); } }),
        h('button', { class: 'ibtn', title: t('Speed Dial'), 'aria-label': t('Speed Dial'), html: ic('grid-view'), onclick: function () { setLayout('grid'); } }));
      el.appendChild(h('div', { class: 'wp-bg br-nbg' }));
      el.appendChild(h('div', { class: 'br-nhead' }, h('div', null, clock, date), gear));
      el.appendChild(h('div', { class: 'br-nmid' }, h('div', { class: 'br-nsearch' }, h('span', { class: 'br-nsi', html: PD.ic('search') }), q, h('button', { class: 'br-ngo', title: t('Search'), 'aria-label': t('Search'), html: PD.ic('search'), onclick: submit })), tiles));
      el.appendChild(toggles);
      paint(); tick = setInterval(function () { if (!el.isConnected) { clearInterval(tick); return; } var n = new Date(); clock.textContent = PD.fmt.time(n); date.textContent = PD.fmt.date(n, { weekday: 'long', month: 'long', day: 'numeric' }); }, 15000);
      return { el: el, paint: paint, focus: function () { try { q.focus(); } catch (e) { /* ignore */ } } };
    }

    /* ---------- navigation ---------- */
    function go(raw) {
      var u = normalize(raw);
      if (!u) { PD.ui.toast(t('That address is not allowed.'), 'error'); return; }
      S.error = null;
      if (!S.opened) { S.startUrl = u; render(); sync(); return; }
      S.pending = true; setTimeout(function () { if (S.pending) { S.pending = false; render(); sync(); } }, 8000);
      PD.send('browserLoad', id, u);
      addr.blur(); render(); sync();
    }
    function showNewTab() {
      S.error = null; S.pending = false;
      if (S.opened) PD.send('browserLoad', id, 'home'); else { S.startUrl = ''; S.url = ''; S.title = ''; }
      S.url = ''; S.title = ''; render(); sync(); if (!PD.isTouch) ntp.focus();
    }
    function goHome() { var u = homeUrl(); if (u) go(u); else showNewTab(); }
    addr.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(addr.value); });
    addr.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') { e.preventDefault(); addr.focus(); }
    });
    document.addEventListener('keydown', function browserTabKeys(e) {
      if (!win.el.isConnected || !(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 't') { e.preventDefault(); newTab(); }
      else if (e.key.toLowerCase() === 'w') { e.preventDefault(); closeTab(activeTab); }
      else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); loadTab((activeTab - 1 + tabs.length) % tabs.length); }
      else if (e.key === 'Tab') { e.preventDefault(); loadTab((activeTab + 1) % tabs.length); }
    });
    win.onClose(function () { document.removeEventListener('keydown', browserTabKeys); });
    addr.addEventListener('focus', function () { setTimeout(function () { try { addr.select(); } catch (e) { /* ignore */ } }, 0); });

    /* ---------- bookmarks, favorites bar & history ---------- */
    function bookmarks() { var b = PD.getJSON('br_bookmarks', []); return Array.isArray(b) ? b : []; }
    function isBookmarked() { return !!S.url && bookmarks().some(function (b) { return b.url === S.url; }); }
    function toggleBookmark() {
      if (!S.url) return;
      var list = bookmarks();
      if (isBookmarked()) list = list.filter(function (b) { return b.url !== S.url; });
      else list.unshift({ url: S.url, title: S.title || host(S.url) });
      PD.put('br_bookmarks', list.slice(0, 100));
      render();
    }
    function removeBookmark(url) { PD.put('br_bookmarks', bookmarks().filter(function (b) { return b.url !== url; })); render(); }
    function favItems(list) { return list.map(function (b) { return { label: short(b.title || b.url, 40), icon: 'star', action: function () { go(b.url); } }; }); }
    function drawFav() {
      PD.clear(favbar);
      var on = PD.getBool('br_favbar', true); favbar.style.display = on ? '' : 'none'; if (!on) return;
      var list = bookmarks(), chips = h('div', { class: 'br-chips' }), nodes = [];
      var right = h('button', { class: 'br-other', title: t('Other favorites'), onclick: function (e) { favMenu(e.currentTarget, false, true); } }, h('span', { html: ic('folder') }), h('span', { text: t('Other favorites') }));
      favbar.appendChild(chips); favbar.appendChild(right);
      if (!list.length) { chips.appendChild(h('span', { class: 'br-favhint', text: t('Favorites appear here. Tap the star in the address bar to add this page.') })); return; }
      list.forEach(function (b) {
        var c = h('button', { class: 'br-chip', title: b.url, onclick: function () { go(b.url); } }, fav(b.url, b.title), h('span', { text: short(b.title || host(b.url), 22) }));
        PD.ctx(c, function (x, y) { PD.ui.menu(x, y, [{ label: t('Open'), icon: 'external', action: function () { go(b.url); } }, { label: t('Open in new tab'), icon: 'plus', action: function () { newTab(); go(b.url); } }, { sep: true }, { label: t('Remove'), icon: 'trash', action: function () { removeBookmark(b.url); } }]); });
        chips.appendChild(c); nodes.push(c);
      });
      var room = favbar.clientWidth - right.offsetWidth - 56, used = 0, vis = 0;
      if (favbar.clientWidth > 0) nodes.forEach(function (n) { used += n.offsetWidth + 4; if (used <= room) vis++; else n.style.display = 'none'; });
      else vis = nodes.length;
      var rest = list.slice(vis);
      if (rest.length) chips.appendChild(h('button', { class: 'br-chip br-more', title: t('More favorites'), 'aria-label': t('More favorites'), html: PD.ic('chevron-right'), onclick: function (e) { var r = e.currentTarget.getBoundingClientRect(); PD.ui.menu(r.left / PD.s, r.bottom / PD.s + 2, favItems(rest)); setTimeout(sync, 0); } }));
    }
    function favMenu(anchor, side, all) {
      var r = anchor.getBoundingClientRect(), bm = favItems(bookmarks().slice(0, all ? 100 : 15));
      if (!bm.length) bm = [{ label: t('No bookmarks yet'), disabled: true }];
      PD.ui.menu(side ? (r.right / PD.s + 4) : Math.max(4, r.right / PD.s - 230), side ? (r.top / PD.s) : (r.bottom / PD.s + 2), bm); setTimeout(sync, 0);
    }
    function histItems() {
      var hist = (historyOn() ? PD.getJSON('br_history', []) : []);
      hist = (Array.isArray(hist) ? hist : []).slice(0, 12).map(function (x) { return { label: short(x.title || x.url, 40), icon: 'history', action: function () { go(x.url); } }; });
      if (!hist.length) hist = [{ label: t('No history yet'), disabled: true }];
      return hist.concat([{ sep: true }, { label: t('Clear history'), icon: 'trash', action: function () { PD.put('br_history', []); } }]);
    }
    function histMenu(anchor, side) {
      var r = anchor.getBoundingClientRect();
      PD.ui.menu(side ? (r.right / PD.s + 4) : Math.max(4, r.right / PD.s - 230), side ? (r.top / PD.s) : (r.bottom / PD.s + 2), histItems()); setTimeout(sync, 0);
    }
    function addHistory() {
      if (!historyOn() || !S.url || S.loading) return;
      var list = PD.getJSON('br_history', []);
      if (!Array.isArray(list)) list = [];
      if (list[0] && list[0].url === S.url) { list[0].title = S.title || list[0].title; }
      else list.unshift({ url: S.url, title: S.title || host(S.url), ts: Date.now() });
      PD.put('br_history', list.slice(0, 100), true);
    }
    function setZoom(z) {
      S.zoom = z; PD.put('br_zoom', z);
      if (S.opened) PD.send('browserZoom', id, z);
      if (!S.desktop) { S.desktop = true; bDesk.classList.add('on'); if (S.opened) PD.send('browserDesktopMode', id, true); }
      PD.ui.toast(t('Page size') + ': ' + zoomLabel(z), '');
    }
    function zoomItems() {
      return ZOOMS.map(function (z) { return { label: zoomLabel(z), checked: S.zoom === z, action: function () { setZoom(z); } }; });
    }
    function zoomMenu(anchor, side) {
      var r = anchor.getBoundingClientRect();
      PD.ui.menu(side ? (r.right / PD.s + 4) : (r.right / PD.s - 190), side ? (r.top / PD.s) : (r.bottom / PD.s + 2), [{ label: t('Desktop site size'), disabled: true }, { sep: true }].concat(zoomItems()));
      setTimeout(sync, 0);
    }
    function moreMenu(anchor) {
      var r = anchor.getBoundingClientRect();
      PD.ui.menu(r.right / PD.s - 230, r.bottom / PD.s + 2, [
        { label: t('New tab'), icon: 'plus', action: newTab },
        { label: isBookmarked() ? t('Remove bookmark') : t('Add bookmark'), icon: 'star', disabled: !S.url, action: toggleBookmark },
        { label: t('Bookmarks'), icon: 'list', children: favItems(bookmarks().slice(0, 15)).concat(bookmarks().length ? [] : [{ label: t('No bookmarks yet'), disabled: true }]) },
        { label: t('History'), icon: 'history', children: histItems() },
        { sep: true },
        { label: t('Show favorites bar'), checked: PD.getBool('br_favbar', true), action: function () { PD.put('br_favbar', !PD.getBool('br_favbar', true)); render(); } },
        { label: t('Show sidebar'), checked: PD.getBool('br_sidebar', false), action: function () { PD.put('br_sidebar', !PD.getBool('br_sidebar', false)); render(); } },
        { sep: true },
        { label: t('Desktop site'), checked: S.desktop, action: function () { bDesk.click(); } },
        { label: t('Page size (DPI)'), icon: 'sliders', children: zoomItems() },
        { label: t('Use this page as home'), icon: 'home', disabled: !S.url, action: function () { PD.put('br_home', S.url); PD.ui.toast(t('Saved'), ''); } },
        { label: t('Use new tab page as home'), icon: 'home', action: function () { PD.put('br_home', ''); PD.ui.toast(t('Saved'), ''); } },
        { sep: true },
        { label: t('Clear browsing data') + '\u2026', icon: 'trash', danger: true, action: function () {
          PD.ui.confirm('Cookies, cache, site data and history will be removed.', { title: t('Clear browsing data'), ok: t('Delete'), danger: true }).then(function (yes) {
            if (!yes) return;
            PD.send('browserClearData'); PD.put('br_history', []); PD.ui.toast(t('Clear browsing data') + ' \u2713', '');
          });
        } }
      ]);
      setTimeout(sync, 0);
    }

    /* ---------- rendering ---------- */
    var lastNtp = null;
    function render() {
      syncTabMeta(); drawTabs(); drawFav();
      bBack.classList.toggle('disabled', !S.canBack);
      bFwd.classList.toggle('disabled', !S.canForward);
      bReload.innerHTML = PD.ic(S.loading ? 'x' : 'refresh');
      bReload.title = S.loading ? t('Stop') : t('Reload');
      bStar.classList.toggle('on', isBookmarked());
      bStar.classList.toggle('disabled', !S.url);
      bStar.title = isBookmarked() ? t('Remove bookmark') : t('Add bookmark');
      bStar.innerHTML = ic('star');
      addrIc.innerHTML = PD.ic(/^https:/i.test(S.url) ? 'lock' : 'search'); addrIc.title = /^https:/i.test(S.url) ? t('Secure connection') : '';
      if (document.activeElement !== addr) addr.value = S.url;
      prog.classList.toggle('on', S.loading);
      prog.firstChild.style.width = (S.loading ? Math.max(6, S.progress) : 100) + '%';
      win.setTitle(S.title ? S.title + ' - ' + t('Browser') : t('Browser'));
      phTitle.textContent = S.error ? t('This page could not be loaded') : (S.title || t('Browser'));
      phUrl.textContent = S.error ? S.error : (S.url || (S.startUrl || ''));
      phNote.textContent = S.error ? '' : (S.nativeShown === false && !S.moving && !ntpActive() ? t('Paused while something is on top of this window') : '');
      phBtn.style.display = S.error ? '' : 'none';
      phIcon.innerHTML = PD.ic(S.error ? 'wifi-off' : 'globe');
      ph.classList.toggle('err', !!S.error);
      var on = ntpActive(); ntp.el.style.display = on ? '' : 'none'; ph.style.display = on ? 'none' : '';
      root.classList.toggle('br-has-side', PD.getBool('br_sidebar', false));
      if (on && lastNtp !== true) { ntp.paint(); PD.pers.applyWallpaper(); }
      if (lastNtp !== on) { lastNtp = on; queueSync(); }
    }

    /* ---------- native overlay: bounds + visibility ---------- */
    function occluded(r) {
      if (win.min || win.vdOff || win.closing) return true;
      if (PD.stage !== 'desktop' || PD.locked) return true;
      if (PD.fly && PD.fly.cur) return true;
      if (PD.taskView && PD.taskView.open) return true;
      if (document.querySelector('#overlay-root .menu, #overlay-root .scrim')) return true;
      var sp = document.getElementById('snap-preview'); if (sp && sp.classList.contains('show')) return true;
      var list = PD.wm.list;
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (o === win || o.min || o.closing || o.z <= win.z) continue;
        if (rectsHit(r, o.el.getBoundingClientRect())) return true;
      }
      return false;
    }
    function sync() {
      if (win.closing || !view.isConnected) return;
      var r = view.getBoundingClientRect(), L = document.getElementById('windows-layer').getBoundingClientRect();
      var c = { left: Math.max(r.left, L.left), top: Math.max(r.top, L.top), right: Math.min(r.right, L.right), bottom: Math.min(r.bottom, L.bottom) };
      var w = c.right - c.left, hh = c.bottom - c.top;
      var settled = !win.el.classList.contains('opening') && !win.min;
      /* While the window is being dragged or resized the native page cannot keep up with the HTML frame (Android
         lays it out one step behind), which left white strips and a page floating outside the window. The page is
         hidden for the gesture and put back at the exact final position as soon as the finger lifts. */
      S.moving = win.el.classList.contains('dragging') || win.el.classList.contains('resizing');
      var show = settled && !S.moving && w >= 8 && hh >= 8 && !occluded(c) && !S.error && !ntpActive();
      if (!S.opened) {
        if (!settled || w < 8 || hh < 8) return;
        var u = S.startUrl || (win.args && normalize(win.args.url)) || (tabs[activeTab] && tabs[activeTab].url) || homeUrl() || 'home';
        var res = PD.call('browserOpen', id, u, c.left, c.top, w, hh, S.desktop, S.zoom);
        if (!res.ok) { S.error = res.error || 'The browser is not available.'; render(); return; }
        S.opened = true; S.bounds = [c.left, c.top, w, hh].map(Math.round).join(','); S.nativeShown = true;
        if (!show) { PD.send('browserVisible', id, false); S.nativeShown = false; }
        render(); return;
      }
      var key = [c.left, c.top, w, hh].map(Math.round).join(',');
      if (key !== S.bounds && w >= 8 && hh >= 8 && !S.moving) { S.bounds = key; PD.send('browserBounds', id, c.left, c.top, w, hh); }
      if (show !== S.nativeShown) { S.nativeShown = show; PD.send('browserVisible', id, show); render(); }
    }
    var poll = setInterval(function () { if (!document.hidden) sync(); }, 400);
    var syncRaf = 0, syncT = 0;
    function queueSync() {
      if (!syncRaf) syncRaf = requestAnimationFrame(function () { syncRaf = 0; sync(); });
      clearTimeout(syncT); syncT = setTimeout(sync, 90);
    }
    ['wm', 'fly', 'win:geom', 'win:focus', 'win:resized', 'resize', 'tbchange', 'stage'].forEach(function (ev) { win.on(ev, queueSync); });
    requestAnimationFrame(function () { requestAnimationFrame(sync); });
    setTimeout(sync, 220);

    /* ---------- events from Android ---------- */
    var off = PD.native.on('browser', function (d) {
      if (!d || d.id !== id) return;
      if (d.type === 'progress') { S.progress = d.progress || 0; S.loading = S.progress < 100 ? S.loading || true : false; render(); return; }
      if (d.type === 'download') { PD.ui.toast((d.name || 'File') + ' → Downloads'); PD.emit('fs:changed'); return; }
      if (d.type === 'nav' || d.type === 'url') {
        S.pending = false;
        if (d.loading === true) { S.error = null; S.progress = Math.max(S.progress, 8); }
        if (d.url !== undefined) S.url = d.home ? '' : String(d.url || '');
        if (d.title !== undefined) S.title = d.home ? '' : (d.title || '');
        if (d.loading !== undefined) S.loading = !!d.loading;
        S.canBack = !!d.canBack; S.canForward = !!d.canForward;
        if (d.error) S.error = d.error;
        if (!S.loading) { S.progress = 100; addHistory(); }
        render(); sync();
      }
    });
    win.onClose(function () { clearInterval(poll); off(); PD.send('browserClose', id); });
    win.browser = { id: id, state: S, go: go, sync: sync, newTab: newTab };
    render();
  }

  PD.apps.browser = {
    id: 'browser', name: 'Browser', icon: 'browser', size: [900, 560], min: [420, 300], multi: true, mount: mount,
    onArgs: function (win, args) { if (args && args.url && win.browser) win.browser.go(args.url); },
    onBack: function (win) {
      var s = win.browser && win.browser.state;
      if (s && s.opened && s.canBack) { PD.send('browserBack', win.browser.id); return true; }
      return false;
    }
  };
})();
