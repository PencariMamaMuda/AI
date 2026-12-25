/* PrismaDroid dex - desktop widgets: clock, calendar, CPU, RAM, network, battery, quick notes.
   Movable, resizable, removable; layout is saved. Monitor widgets show real values from PD.monitor. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Widgets': 'Widget', 'Clock': 'Jam', 'Calendar': 'Kalender', 'CPU': 'CPU', 'RAM': 'RAM', 'Network': 'Jaringan', 'Battery': 'Baterai', 'Quick Notes': 'Catatan Cepat', 'Remove widget': 'Hapus widget', 'Remove all widgets': 'Hapus semua widget', 'Small': 'Kecil', 'Medium': 'Sedang', 'Large': 'Besar', 'Write a note...': 'Tulis catatan...' });
  var TYPES = {
    clock:    { name: 'Clock', size: [200, 110], min: [140, 80] },
    calendar: { name: 'Calendar', size: [230, 220], min: [190, 190] },
    cpu:      { name: 'CPU', size: [220, 110], min: [160, 90], mon: true },
    ram:      { name: 'RAM', size: [220, 110], min: [160, 90], mon: true },
    network:  { name: 'Network', size: [220, 120], min: [160, 100], mon: true },
    battery:  { name: 'Battery', size: [200, 100], min: [150, 80], mon: true },
    notes:    { name: 'Quick Notes', size: [230, 170], min: [160, 110] }
  };
  var W = PD.widgets = { list: [], els: {} }, release = null, ticker = null;

  function layer() { return document.getElementById('widgets-layer'); }
  function area() { var S = PD.stageSize(); return { w: S.w, h: S.h - (PD.tbHeight ? PD.tbHeight() : 40) }; }
  function save() { PD.put('widgets', W.list.map(function (w) { return { id: w.id, type: w.type, x: Math.round(w.x), y: Math.round(w.y), w: Math.round(w.w), h: Math.round(w.h), text: w.text }; }), true); }
  var saveSoon = PD.debounce(save, 400);

  function spark(vals, max) {
    var Wd = 160, H = 30, pts = vals.map(function (v, i) { return (i / 59 * Wd).toFixed(1) + ',' + (H - Math.min(1, v / Math.max(1, max)) * (H - 3) - 1).toFixed(1); });
    return '<svg viewBox="0 0 ' + Wd + ' ' + H + '" preserveAspectRatio="none"><polyline points="' + pts.join(' ') + '"/></svg>';
  }
  function stat(label, value, sub, vals, max) {
    return '<div class="pw-l">' + PD.esc(label) + '</div><div class="pw-v">' + PD.esc(value) + '</div>' + (sub ? '<div class="pw-s">' + PD.esc(sub) + '</div>' : '') + (vals && vals.length ? '<div class="pw-g">' + spark(vals, max) + '</div>' : '');
  }
  var render = {
    clock: function (w, b) { var d = new Date(); b.innerHTML = '<div class="pw-time">' + PD.fmt.time(d, true) + '</div><div class="pw-s">' + PD.esc(PD.fmt.date(d, { weekday: 'long', month: 'long', day: 'numeric' })) + '</div>'; },
    calendar: function (w, b) {
      var d = new Date(), y = d.getFullYear(), m = d.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      var head = PD.fmt.date(d, { month: 'long', year: 'numeric' }), cells = '';
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (x) { cells += '<i class="pw-dn">' + x + '</i>'; });
      for (var i = 0; i < first; i++) cells += '<i></i>';
      for (var k = 1; k <= days; k++) cells += '<i class="' + (k === d.getDate() ? 'pw-today' : '') + '">' + k + '</i>';
      b.innerHTML = '<div class="pw-l">' + PD.esc(head) + '</div><div class="pw-cal">' + cells + '</div>';
    },
    cpu: function (w, b) {
      var M = PD.monitor, n = M.now.cpu;
      var v = M.systemCpuAvailable && M.now.cpuSystem !== null ? M.now.cpuSystem : n;
      b.innerHTML = stat(M.systemCpuAvailable ? 'CPU' : 'CPU (this app)', v === null || v === undefined ? '...' : v.toFixed(1) + '%', M.now.cores ? M.now.cores + ' cores' : '', M.cpu, 100);
    },
    ram: function (w, b) {
      var M = PD.monitor, m = M.now.mem;
      b.innerHTML = m ? stat('RAM', Math.round((m.total - m.available) / m.total * 100) + '%', PD.fmt.bytes(m.total - m.available) + ' of ' + PD.fmt.bytes(m.total), M.mem, 100) : stat('RAM', '...', '');
    },
    network: function (w, b) {
      var M = PD.monitor, n = M.now.network || {}, dn = M.now.down;
      var sub = (n.connected ? String(n.type || '').toUpperCase() : 'Offline') + (M.now.ping !== null ? ' - ' + M.now.ping + ' ms' : '');
      b.innerHTML = stat('Network', dn === null ? '...' : PD.fmt.bytes(dn) + '/s', sub, M.down, Math.max.apply(null, M.down.concat([1024])) * 1.2);
    },
    battery: function (w, b) {
      var bt = PD.monitor.now.battery;
      if (!bt || bt.percent < 0) { b.innerHTML = stat('Battery', 'Unknown', ''); return; }
      b.innerHTML = stat('Battery', bt.percent + '%', (bt.charging ? 'Charging' : 'On battery') + (bt.temperatureC ? ' - ' + bt.temperatureC.toFixed(1) + ' \u00B0C' : ''));
    },
    notes: function (w, b) {
      if (b.firstChild && b.firstChild.tagName === 'TEXTAREA') return;
      var ta = h('textarea', { class: 'pw-ta', placeholder: t('Write a note...'), spellcheck: 'false' });
      ta.value = w.text || '';
      ta.addEventListener('input', function () { w.text = ta.value.slice(0, 4000); saveSoon(); });
      ta.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.appendChild(ta);
    }
  };

  function draw(w) { var el = W.els[w.id]; if (el) try { render[w.type](w, el.querySelector('.pw-body')); } catch (e) { console.error(e); } }
  function sync() {
    var needMon = W.list.some(function (w) { return TYPES[w.type].mon; });
    if (needMon && !release && PD.monitor) release = PD.monitor.use();
    if (!needMon && release) { release(); release = null; }
    if (W.list.length && !ticker) ticker = setInterval(function () { if (!document.hidden && PD.stage === 'desktop') W.list.forEach(draw); }, 1000);
    if (!W.list.length && ticker) { clearInterval(ticker); ticker = null; }
  }

  function geom(w) { var s = W.els[w.id].style; s.left = w.x + 'px'; s.top = w.y + 'px'; s.width = w.w + 'px'; s.height = w.h + 'px'; }
  function build(w) {
    var T = TYPES[w.type];
    var el = h('div', { class: 'pw pw-' + w.type, 'data-id': w.id }, h('div', { class: 'pw-bar' }, h('span', { text: t(T.name) }), h('button', { class: 'pw-x', title: t('Remove widget'), 'aria-label': t('Remove widget'), html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); W.remove(w.id); } })), h('div', { class: 'pw-body' }), h('i', { class: 'pw-rz' }));
    W.els[w.id] = el; layer().appendChild(el); geom(w); draw(w);
    el.querySelector('.pw-bar').addEventListener('pointerdown', function (e) {
      if (e.target.closest('.pw-x') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y, A = area(), bar = e.currentTarget;
      try { bar.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      el.classList.add('drag');
      function mv(ev) { w.x = PD.clamp(ox + (ev.clientX - sx) / PD.s, 0, Math.max(0, A.w - 60)); w.y = PD.clamp(oy + (ev.clientY - sy) / PD.s, 0, Math.max(0, A.h - 30)); geom(w); }
      function up() { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); el.classList.remove('drag'); save(); }
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
    });
    el.querySelector('.pw-rz').addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      var sx = e.clientX, sy = e.clientY, ow = w.w, oh = w.h, rz = e.currentTarget;
      try { rz.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      function mv(ev) { w.w = Math.max(T.min[0], Math.round(ow + (ev.clientX - sx) / PD.s)); w.h = Math.max(T.min[1], Math.round(oh + (ev.clientY - sy) / PD.s)); geom(w); }
      function up() { rz.removeEventListener('pointermove', mv); rz.removeEventListener('pointerup', up); rz.removeEventListener('pointercancel', up); save(); }
      rz.addEventListener('pointermove', mv); rz.addEventListener('pointerup', up); rz.addEventListener('pointercancel', up);
    });
    PD.ctx(el, function (x, y) {
      PD.ui.menu(x, y, [
        { label: t('Small'), action: function () { setScale(w, 0.85); } }, { label: t('Medium'), action: function () { setScale(w, 1); } }, { label: t('Large'), action: function () { setScale(w, 1.3); } },
        { sep: true }, { label: t('Remove widget'), icon: 'trash', danger: true, action: function () { W.remove(w.id); } }]);
    });
  }
  function setScale(w, k) { var T = TYPES[w.type]; w.w = Math.round(T.size[0] * k); w.h = Math.round(T.size[1] * k); geom(w); save(); }

  W.add = function (type) {
    if (!TYPES[type]) return;
    var T = TYPES[type], A = area(), n = W.list.length;
    var w = { id: 'pw' + Date.now().toString(36) + n, type: type, x: PD.clamp(A.w - T.size[0] - 24 - (n % 4) * 18, 0, A.w), y: PD.clamp(24 + (n % 6) * 26, 0, A.h), w: T.size[0], h: T.size[1], text: '' };
    W.list.push(w); build(w); sync(); save();
  };
  W.remove = function (id) {
    var i = W.list.findIndex(function (w) { return w.id === id; }); if (i < 0) return;
    W.list.splice(i, 1); var el = W.els[id]; if (el) el.remove(); delete W.els[id]; sync(); save();
  };
  W.clearAll = function () { W.list.slice().forEach(function (w) { W.remove(w.id); }); };
  W.menuItems = function () {
    var items = Object.keys(TYPES).map(function (k) { return { label: t(TYPES[k].name), icon: 'plus', action: function () { W.add(k); } }; });
    if (W.list.length) items.push({ sep: true }, { label: t('Remove all widgets'), icon: 'trash', danger: true, action: W.clearAll });
    return items;
  };
  function load() {
    W.clearAll(); W.list = [];
    PD.getJSON('widgets', []).forEach(function (w) {
      if (!w || !TYPES[w.type]) return;
      var T = TYPES[w.type];
      w = { id: String(w.id || PD.uid('pw')), type: w.type, x: +w.x || 0, y: +w.y || 0, w: Math.max(T.min[0], +w.w || T.size[0]), h: Math.max(T.min[1], +w.h || T.size[1]), text: String(w.text || '') };
      W.list.push(w); build(w);
    });
    sync();
  }
  PD.on('session:start', load);
  PD.on('session:stop', function () { W.list.forEach(function (w) { var el = W.els[w.id]; if (el) el.remove(); }); W.els = {}; W.list = []; sync(); });
  PD.on('resize', function () { var A = area(); W.list.forEach(function (w) { w.x = PD.clamp(w.x, 0, Math.max(0, A.w - 60)); w.y = PD.clamp(w.y, 0, Math.max(0, A.h - 30)); if (W.els[w.id]) geom(w); }); });
})();
