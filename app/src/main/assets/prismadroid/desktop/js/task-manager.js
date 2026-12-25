/* PrismaDroid dex - Task Manager (Windows 11 layout): icon rail, Performance tiles with live graphs, Processes, Details, Users.
   Every number is a real measurement from the device or from the desktop windows; nothing is invented. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({
    'Processes': 'Proses', 'Performance': 'Kinerja', 'Details': 'Detail', 'Users': 'Pengguna', 'Switch to': 'Beralih ke', 'Status': 'Status', 'Focused': 'Fokus', 'Maximized': 'Dimaksimalkan', 'Opened': 'Dibuka', 'Memory': 'Memori',
    'Run new task': 'Jalankan tugas baru', 'Create new task': 'Buat tugas baru', 'Type the name of an app to open': 'Ketik nama aplikasi yang akan dibuka', 'No app with that name': 'Tidak ada aplikasi dengan nama itu',
    'Utilization': 'Pemakaian', 'Up time': 'Waktu aktif', 'Cores': 'Inti', 'Scope': 'Cakupan', 'Whole device': 'Seluruh perangkat', 'This app only': 'Hanya aplikasi ini', 'Windows': 'Jendela', 'In use': 'Terpakai', 'Available': 'Tersedia',
    'Total': 'Total', 'This app': 'Aplikasi ini', 'Desktop JS heap': 'Heap JS desktop', 'Used': 'Terpakai', 'Free': 'Kosong', 'Download': 'Unduh', 'Upload': 'Unggah', 'Connection': 'Koneksi', 'Level': 'Level', 'Charging': 'Mengisi daya',
    'Temperature': 'Suhu', 'Network': 'Jaringan', 'Disk': 'Penyimpanan', 'Battery': 'Baterai', 'Desktop (FPS)': 'Desktop (FPS)', 'Current': 'Saat ini', 'Average': 'Rata-rata', 'Lowest': 'Terendah', '% Utilization': '% Pemakaian', '60 seconds': '60 detik',
    'Apps': 'Aplikasi', 'Desktop': 'Desktop', 'Name': 'Nama', 'Window': 'Jendela', 'Size': 'Ukuran', 'Position': 'Posisi', 'Offline': 'Offline', 'Yes': 'Ya', 'No': 'Tidak', 'Local account': 'Akun lokal', 'Signed in for': 'Masuk selama', 'Refresh now': 'Segarkan sekarang',
    'Expand menu': 'Buka menu', 'Settings': 'Pengaturan', 'Prisma Drive': 'Prisma Drive', 'Unknown': 'Tidak diketahui', 'Low memory': 'Memori rendah'
  });
  var SAMPLES = 60;
  var COL = { cpu: '#17a2d9', mem: '#8b5cf6', disk: '#4bb36a', net: '#e8892f', fps: '#d6458d', batt: '#3aa55d' };

  function clock(ms) { var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); function z(n) { return (n < 10 ? '0' : '') + n; } return d + ':' + z(hh) + ':' + z(m) + ':' + z(s % 60); }
  function dur(ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60), hh = Math.floor(m / 60); return hh ? hh + 'h ' + (m % 60) + 'm' : m ? m + 'm ' + (s % 60) + 's' : s + 's'; }
  var G = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', proc: '<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><rect x="13" y="13" width="7" height="7" rx="1.2"/>',
    perf: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>', details: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.6-3.4 3-5 6-5s5.400 1.600 6 5M16 5.500a3 3 0 0 1 0 6M18.500 14.500c1.500.6 2.500 2 2.800 4.500"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
    run: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 9h17M8 14l2 1.500L8 17"/>', more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>'
  };
  function gl(n) { return '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + G[n] + '</svg>'; }

  /* area graph: newest sample at the right edge, like Windows; second series is drawn as a line only */
  function graph(vals, max, W, H, color, vals2, grid) {
    function pts(v) { var n = v.length; return v.map(function (x, i) { return ((SAMPLES - n + i) / (SAMPLES - 1) * W).toFixed(1) + ',' + (H - Math.min(1, x / Math.max(1e-9, max)) * (H - 2) - 1).toFixed(1); }); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    if (grid) { for (var i = 1; i < 10; i++) s += '<line x1="' + (W / 10 * i) + '" y1="0" x2="' + (W / 10 * i) + '" y2="' + H + '" class="tmx-gl"/><line x1="0" y1="' + (H / 10 * i) + '" x2="' + W + '" y2="' + (H / 10 * i) + '" class="tmx-gl"/>'; }
    if (vals.length > 1) { var p = pts(vals); s += '<polygon points="' + p[0].split(',')[0] + ',' + H + ' ' + p.join(' ') + ' ' + W + ',' + H + '" fill="' + color + '" fill-opacity=".22"/><polyline points="' + p.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="' + (grid ? 1.8 : 1.3) + '" vector-effect="non-scaling-stroke"/>'; }
    if (vals2 && vals2.length > 1) s += '<polyline points="' + pts(vals2).join(' ') + '" fill="none" stroke="' + color + '" stroke-width="1.4" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>';
    return s + '</svg>';
  }
  function bar(frac, color) { return '<div class="tmx-fill"><i style="width:' + Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%;background:' + color + '"></i></div>'; }
  function devName() { var r = PD.call('getDeviceInfo'); return r.ok ? ((r.manufacturer || '') + ' ' + (r.model || '')).trim() : ''; }

  function mount(win) {
    var release = PD.monitor ? PD.monitor.use() : null;
    var page = 'perf', res = 'cpu', wide = false, sel = null, timer, memInfo = null, hist = { mem: [], heap: [], batt: [] };
    var rail = h('div', { class: 'tmx-rail' }), main = h('div', { class: 'tmx-main' }), content = h('div', { class: 'tmx-content app-scroll' });
    var title = h('h2', { class: 'tmx-title' }), acts = h('div', { class: 'tmx-acts' });
    main.appendChild(h('div', { class: 'tmx-head' }, title, acts)); main.appendChild(content);
    win.body.classList.add('tmx'); win.body.appendChild(rail); win.body.appendChild(main);

    function status(w) { return w.min ? t('Minimized') : PD.wm.active === w ? t('Focused') : w.max ? t('Maximized') : t('Running'); }
    function sample() {
      var r = PD.call('getMemory'); if (r.ok) { memInfo = r; hist.mem.push((r.total - r.available) / r.total * 100); if (hist.mem.length > SAMPLES) hist.mem.shift(); }
      if (window.performance && performance.memory) { hist.heap.push(performance.memory.usedJSHeapSize / 1048576); if (hist.heap.length > SAMPLES) hist.heap.shift(); }
    }
    function runTask() {
      PD.ui.prompt(t('Type the name of an app to open'), { title: t('Create new task'), value: '' }).then(function (v) {
        if (!v) return; var q = String(v).trim().toLowerCase(), hit = null;
        Object.keys(PD.apps).forEach(function (id) { var a = PD.apps[id]; if (!hit && a && a.name && (id.toLowerCase() === q || t(a.name).toLowerCase() === q || a.name.toLowerCase() === q)) hit = id; });
        if (!hit) Object.keys(PD.apps).forEach(function (id) { var a = PD.apps[id]; if (!hit && a && a.name && (t(a.name).toLowerCase().indexOf(q) >= 0)) hit = id; });
        if (hit) PD.wm.open(hit); else PD.ui.toast(t('No app with that name'));
      });
    }
    function buildRail() {
      PD.clear(rail); rail.classList.toggle('wide', wide);
      rail.appendChild(h('button', { class: 'tmx-ri', title: t('Expand menu'), 'aria-label': t('Expand menu'), onclick: function () { wide = !wide; buildRail(); }, html: gl('menu') }));
      [['proc', 'Processes', 'proc'], ['perf', 'Performance', 'perf'], ['details', 'Details', 'details'], ['users', 'Users', 'users']].forEach(function (x) {
        rail.appendChild(h('button', { class: 'tmx-ri' + (page === x[0] ? ' on' : ''), title: t(x[1]), 'aria-label': t(x[1]), onclick: function () { page = x[0]; draw(); } }, h('span', { class: 'tmx-ric', html: gl(x[2]) }), h('span', { class: 'tmx-rl', text: t(x[1]) })));
      });
      rail.appendChild(h('span', { class: 'tmx-sp' }));
      rail.appendChild(h('button', { class: 'tmx-ri', title: t('Settings'), 'aria-label': t('Settings'), onclick: function () { PD.wm.open('settings', { page: 'power' }); } }, h('span', { class: 'tmx-ric', html: gl('gear') }), h('span', { class: 'tmx-rl', text: t('Settings') })));
    }
    function buildActs() {
      PD.clear(acts);
      acts.appendChild(h('button', { class: 'btn sm tmx-run', onclick: runTask }, h('span', { html: gl('run') }), t('Run new task')));
      var more = h('button', { class: 'btn sm icon tmx-more', 'aria-label': t('More'), html: gl('more'), onclick: function () { var r = more.getBoundingClientRect(); PD.ui.menu(r.left, r.bottom + 4, [{ label: t('Refresh now'), icon: 'refresh', action: function () { sample(); update(); } }, { label: t('Settings'), icon: 'settings', action: function () { PD.wm.open('settings', { page: 'power' }); } }]); } });
      acts.appendChild(more);
    }

    /* ---- Performance ---------------------------------------------------------------------------- */
    function resources() {
      var M = PD.monitor, n = M ? M.now : {}, si = PD.call('fsStorageInfo'), b = n.battery || PD.status.battery || {}, net = n.network || PD.status.network || {}, out = [];
      var cpuNow = n.cpuSystem !== null && n.cpuSystem !== undefined ? n.cpuSystem : n.cpu, cpuSeries = M ? M.cpu : [];
      out.push({ id: 'cpu', name: 'CPU', sub: cpuNow === null || cpuNow === undefined ? '-' : cpuNow.toFixed(0) + '%', vals: cpuSeries, max: 100, unit: '% ' + t('Utilization').toLowerCase(),
        head: devName(), top: '100%', color: COL.cpu,
        big: [[t('Utilization'), cpuNow === null || cpuNow === undefined ? '-' : cpuNow.toFixed(0) + '%'], [t('Windows'), PD.wm.list.filter(function (w) { return !w.closing; }).length], [t('Up time'), clock(Date.now() - (PD.sessionStart || Date.now()))]],
        kv: [[t('Cores'), n.cores || navigator.hardwareConcurrency || t('Unknown')], [t('Scope'), M && M.systemCpuAvailable ? t('Whole device') : t('This app only')]] });
      if (memInfo) out.push({ id: 'mem', name: t('Memory'), sub: PD.fmt.bytes(memInfo.total - memInfo.available) + ' / ' + PD.fmt.bytes(memInfo.total) + ' (' + Math.round((memInfo.total - memInfo.available) / memInfo.total * 100) + '%)', vals: hist.mem, max: 100, unit: '% ' + t('Memory').toLowerCase(),
        head: PD.fmt.bytes(memInfo.total), top: '100%', color: COL.mem,
        big: [[t('In use'), PD.fmt.bytes(memInfo.total - memInfo.available)], [t('Available'), PD.fmt.bytes(memInfo.available)], [t('Total'), PD.fmt.bytes(memInfo.total)]],
        kv: [[t('Low memory'), memInfo.low ? t('Yes') : t('No')]].concat(memInfo.appUsed ? [[t('This app'), PD.fmt.bytes(memInfo.appUsed) + (memInfo.appMax ? ' / ' + PD.fmt.bytes(memInfo.appMax) : '')]] : [], hist.heap.length ? [[t('Desktop JS heap'), hist.heap[hist.heap.length - 1].toFixed(0) + ' MB']] : []) });
      if (si && si.ok) out.push({ id: 'disk', name: t('Disk'), sub: PD.fmt.bytes(si.total - si.free) + ' / ' + PD.fmt.bytes(si.total), frac: (si.total - si.free) / si.total, head: PD.fmt.bytes(si.total), color: COL.disk,
        big: [[t('Used'), PD.fmt.bytes(si.total - si.free)], [t('Free'), PD.fmt.bytes(si.free)], [t('Total'), PD.fmt.bytes(si.total)]], kv: [[t('Prisma Drive'), PD.fmt.bytes(si.driveUsed || 0)]] });
      var dn = n.down, up = n.up, dmax = Math.max.apply(null, (M ? M.down.concat(M.up) : []).concat([1024])) * 1.2;
      out.push({ id: 'net', name: t('Network'), sub: net.connected ? 'S: ' + PD.fmt.bytes(up || 0) + '/s  R: ' + PD.fmt.bytes(dn || 0) + '/s' : t('Offline'), vals: M ? M.down : [], vals2: M ? M.up : [], max: dmax, unit: 'B/s', head: net.connected ? net.type || '' : t('Offline'), top: PD.fmt.bytes(dmax) + '/s', color: COL.net,
        big: [[t('Download'), PD.fmt.bytes(dn || 0) + '/s'], [t('Upload'), PD.fmt.bytes(up || 0) + '/s'], ['Ping', n.ping === null || n.ping === undefined ? '-' : Math.round(n.ping) + ' ms']], kv: [[t('Connection'), net.connected ? net.type : t('Offline')]] });
      var fp = M ? M.fps : [], favg = fp.length ? fp.reduce(function (a, c) { return a + c; }, 0) / fp.length : null;
      if (fp.length) out.push({ id: 'fps', name: t('Desktop (FPS)'), sub: Math.round(fp[fp.length - 1]) + ' fps', vals: fp, max: 120, unit: 'fps', head: 'Desktop', top: '120', color: COL.fps,
        big: [[t('Current'), Math.round(fp[fp.length - 1]) + ' fps'], [t('Average'), Math.round(favg) + ' fps'], [t('Lowest'), Math.round(Math.min.apply(null, fp)) + ' fps']], kv: [] });
      if (b && b.percent >= 0) out.push({ id: 'batt', name: t('Battery'), sub: b.percent + '%' + (b.charging ? ' \u26A1' : ''), frac: b.percent / 100, head: b.percent + '%', color: COL.batt,
        big: [[t('Level'), b.percent + '%'], [t('Charging'), b.charging ? t('Yes') : t('No')], [t('Temperature'), b.temperatureC ? b.temperatureC.toFixed(1) + ' \u00B0C' : '-']], kv: [] });
      return out;
    }
    function perf() {
      var list = resources(); if (!list.some(function (r) { return r.id === res; })) res = list[0].id;
      var cur = list.filter(function (r) { return r.id === res; })[0];
      var left = h('div', { class: 'tmx-tiles' }), right = h('div', { class: 'tmx-detail' });
      list.forEach(function (r) {
        var thumb = h('div', { class: 'tmx-mini', style: 'border-color:' + r.color }); thumb.innerHTML = r.frac !== undefined ? bar(r.frac, r.color) : graph(r.vals, r.max, 90, 48, r.color, r.vals2, false);
        left.appendChild(h('button', { class: 'tmx-tile' + (r.id === res ? ' on' : ''), onclick: function () { res = r.id; perf(); } }, thumb, h('span', { class: 'tmx-tt' }, h('b', { text: r.name }), h('small', { class: 'ellipsis', text: r.sub }))));
      });
      right.appendChild(h('div', { class: 'tmx-dh' }, h('span', { class: 'tmx-dn', text: cur.name }), h('span', { class: 'tmx-dm ellipsis', text: cur.head || '' })));
      var chart = h('div', { class: 'tmx-chart' });
      if (cur.frac !== undefined) { chart.classList.add('cap'); chart.innerHTML = '<div class="tmx-cap"><b>' + Math.round(cur.frac * 100) + '%</b>' + bar(cur.frac, cur.color) + '</div>'; }
      else chart.innerHTML = '<div class="tmx-cl"><span>' + t(cur.unit.charAt(0) === '%' ? '% Utilization' : cur.unit) + '</span><span>' + (cur.top || '') + '</span></div>' + graph(cur.vals, cur.max, 600, 220, cur.color, cur.vals2, true) + '<div class="tmx-cl b"><span>' + t('60 seconds') + '</span><span>0</span></div>';
      right.appendChild(chart);
      var big = h('div', { class: 'tmx-big' }); cur.big.forEach(function (x) { big.appendChild(h('div', null, h('small', { text: x[0] }), h('b', { text: String(x[1]) }))); });
      var kv = h('dl', { class: 'tmx-kv' }); cur.kv.forEach(function (x) { kv.appendChild(h('dt', { text: x[0] })); kv.appendChild(h('dd', { text: String(x[1]) })); });
      right.appendChild(h('div', { class: 'tmx-stats' }, big, kv));
      PD.clear(content); content.classList.add('perf'); content.appendChild(h('div', { class: 'tmx-perf' }, left, right));
    }

    /* ---- Processes / Details / Users ------------------------------------------------------------ */
    function table(cols, rows, mk) {
      var wrap = h('div', { class: 'tmx-table' });
      wrap.appendChild(h('div', { class: 'tmx-tr tmx-th' }, cols.map(function (c, i) { return h('div', { class: 'c' + i, text: c }); })));
      var body = h('div', { class: 'tmx-tb' }); rows.forEach(function (w) { body.appendChild(mk(w)); }); wrap.appendChild(body); return wrap;
    }
    function ctxFor(row, w) { PD.ctx(row, function (x, y) { sel = w.id; PD.ui.menu(x, y, [{ label: t('Switch to'), icon: 'external', action: function () { PD.wm.focus(w); } }, { label: t('End task'), icon: 'close', danger: true, action: function () { PD.wm.close(w); } }]); }); }
    function actionsBar(count, cur, redraw) {
      return h('div', { class: 'tmx-bar' }, h('span', { text: count + ' ' + t('Windows').toLowerCase() }), h('span', { class: 'sp' }),
        h('button', { class: 'btn sm', text: t('Switch to'), onclick: function () { if (cur) PD.wm.focus(cur); }, disabled: cur ? null : true }),
        h('button', { class: 'btn sm primary danger', text: t('End task'), onclick: function () { if (cur) { PD.wm.close(cur); sel = null; setTimeout(redraw, 220); } }, disabled: cur ? null : true }));
    }
    function procs() {
      var list = PD.wm.list.filter(function (w) { return !w.closing; }), cur = list.filter(function (w) { return w.id === sel; })[0];
      PD.clear(content); content.classList.remove('perf');
      var tb = table([t('Name'), t('Status'), t('Desktop'), t('Size'), t('Opened')], list, function (w) {
        var row = h('div', { class: 'tmx-tr' + (sel === w.id ? ' sel' : ''), onclick: function () { sel = w.id; procs(); } },
          h('div', { class: 'c0' }, PD.ai(w.app.icon || w.appId, 'tm-ic'), h('span', { class: 'ellipsis', text: t(w.app.name) + (w.titleEl && w.titleEl.textContent && w.titleEl.textContent !== t(w.app.name) ? ' - ' + w.titleEl.textContent : '') })),
          h('div', { class: 'c1', text: status(w) }), h('div', { class: 'c2', text: PD.desk ? PD.desk.name(w.desk || 1) : '' }), h('div', { class: 'c3', text: Math.round(w.w) + ' x ' + Math.round(w.h) }), h('div', { class: 'c4', text: dur(Date.now() - w.openedAt) }));
        ctxFor(row, w); return row;
      });
      if (!list.length) tb.querySelector('.tmx-tb').appendChild(PD.ui.empty('activity', 'No desktop apps are running', 'Open an app from Start and it will appear here.'));
      else tb.querySelector('.tmx-tb').insertBefore(h('div', { class: 'tmx-grp', text: t('Apps') + ' (' + list.length + ')' }), tb.querySelector('.tmx-tb').firstChild);
      content.appendChild(tb); content.appendChild(actionsBar(list.length, cur, procs));
    }
    function details() {
      var list = PD.wm.list.filter(function (w) { return !w.closing; }), cur = list.filter(function (w) { return w.id === sel; })[0];
      PD.clear(content); content.classList.remove('perf');
      var tb = table(['ID', t('Name'), t('Window'), t('Status'), t('Position'), t('Size')], list, function (w) {
        var row = h('div', { class: 'tmx-tr d' + (sel === w.id ? ' sel' : ''), onclick: function () { sel = w.id; details(); } },
          h('div', { class: 'c0', text: String(w.id) }), h('div', { class: 'c1 ellipsis', text: t(w.app.name) }), h('div', { class: 'c2 ellipsis', text: w.titleEl ? w.titleEl.textContent : '' }), h('div', { class: 'c3', text: status(w) }),
          h('div', { class: 'c4', text: Math.round(w.x) + ', ' + Math.round(w.y) }), h('div', { class: 'c5', text: Math.round(w.w) + ' x ' + Math.round(w.h) }));
        ctxFor(row, w); return row;
      });
      content.appendChild(tb); content.appendChild(actionsBar(list.length, cur, details));
    }
    function users() {
      var u = PD.user || {}; PD.clear(content); content.classList.remove('perf');
      var n = PD.wm.list.filter(function (w) { return !w.closing; }).length;
      content.appendChild(h('div', { class: 'tmx-user' }, PD.ui.avatar(64), h('div', null, h('b', { text: u.displayName || u.username || 'PrismaDroid' }), h('small', { text: t('Local account') }),
        h('small', { text: t('Signed in for') + ' ' + dur(Date.now() - (PD.sessionStart || Date.now())) + ' - ' + n + ' ' + t('Windows').toLowerCase() })),
        h('button', { class: 'btn sm', text: t('Sign out'), onclick: function () { PD.ui.confirm('Sign out and close all windows?', { ok: t('Sign out'), uac: true }).then(function (y) { if (y) PD.power.signOut(); }); } })));
    }

    var TITLES = { proc: 'Processes', perf: 'Performance', details: 'Details', users: 'Users' };
    function update() { ({ proc: procs, perf: perf, details: details, users: users })[page](); }
    function draw() { title.textContent = t(TITLES[page]); buildRail(); sample(); update(); }
    win.on('wm', function () { if (page === 'proc' || page === 'details') update(); });
    win.on('lang', function () { buildActs(); draw(); });
    timer = setInterval(function () { if (win.min || document.hidden || win.vdOff) return; sample(); if (page !== 'users') update(); }, 1000);
    win.onClose(function () { clearInterval(timer); if (release) release(); });
    buildActs(); draw();
  }
  PD.apps.taskmgr = { id: 'taskmgr', name: 'Task Manager', icon: 'task-manager', size: [760, 500], min: [480, 340], multi: false, mount: mount };
  PD.on('session:start', function () { PD.sessionStart = Date.now(); });
})();
