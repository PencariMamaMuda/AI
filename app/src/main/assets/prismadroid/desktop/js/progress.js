/* PrismaDroid dex - Windows 11 style progress window for Extract / Copy / Move.
 * It appears in the middle of the desktop, shows "NN% complete", a speed graph, the current file, time and
 * items remaining, and has a Cancel button. Progress comes from the native 'fsprogress' events.
 *
 *   var p = PD.progress.start({ verb: 'Extracting', from: 'archive.zip', to: 'Downloads', op: opId });
 *   ...await native call...  p.finish();
 */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({
    'Extracting': 'Mengekstrak', 'Copying': 'Menyalin', 'Moving': 'Memindahkan', 'complete': 'selesai', 'Fewer details': 'Detail lebih sedikit',
    'More details': 'Detail lebih banyak', 'Name': 'Nama', 'Time remaining': 'Sisa waktu', 'Items remaining': 'Item tersisa', 'Speed': 'Kecepatan',
    'Calculating...': 'Menghitung...', 'About': 'Sekitar', 'seconds': 'detik', 'minutes': 'menit', 'Cancel': 'Batal'
  });
  var seq = 0;
  PD.newOp = function () { return 'op' + Date.now().toString(36) + (++seq); };

  function eta(sec) {
    if (!isFinite(sec) || sec < 0) return t('Calculating...');
    if (sec < 2) return t('About') + ' 1 ' + t('seconds');
    if (sec < 90) return t('About') + ' ' + Math.round(sec) + ' ' + t('seconds');
    return t('About') + ' ' + Math.round(sec / 60) + ' ' + t('minutes');
  }

  var P = PD.progress = {
    start: function (o) {
      o = o || {};
      var op = o.op || PD.newOp(), verb = o.verb || 'Extracting', finished = false, shown = false, details = PD.get('prog_details', '1') !== '0';
      var st = { done: 0, total: 0, items: 0, itemsTotal: 0, label: '', t0: Date.now(), samples: [], speed: 0, lastT: Date.now(), lastDone: 0, pct: 0 };
      var title = h('div', { class: 'pg-title' });
      var pct = h('div', { class: 'pg-pct' });
      var graph = h('div', { class: 'pg-graph' });
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 300 60'); svg.setAttribute('preserveAspectRatio', 'none');
      var area = document.createElementNS('http://www.w3.org/2000/svg', 'path'), line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      area.setAttribute('class', 'pg-area'); line.setAttribute('class', 'pg-line');
      svg.appendChild(area); svg.appendChild(line);
      var fill = h('div', { class: 'pg-fill' });
      graph.appendChild(svg); graph.appendChild(fill);
      var route = h('div', { class: 'pg-route' });
      var dName = h('span'), dTime = h('span'), dItems = h('span'), dSpeed = h('span');
      var rows = h('div', { class: 'pg-rows' },
        h('div', null, h('b', { text: t('Name') + ': ' }), dName), h('div', null, h('b', { text: t('Time remaining') + ': ' }), dTime),
        h('div', null, h('b', { text: t('Items remaining') + ': ' }), dItems), h('div', null, h('b', { text: t('Speed') + ': ' }), dSpeed));
      var tog = h('button', { class: 'pg-toggle', onclick: function () { details = !details; PD.put('prog_details', details ? '1' : '0'); layout(); } });
      var cancel = h('button', { class: 'pg-x', title: t('Cancel'), 'aria-label': t('Cancel'), html: PD.ic('close'), onclick: doCancel });
      var box = h('div', { class: 'pg-box', role: 'dialog' },
        h('div', { class: 'pg-bar' }, PD.ai(o.icon || 'file-explorer', 'pg-ic'), h('span', { class: 'pg-bt', text: '' }), h('span', { class: 'pg-sp' }), cancel),
        h('div', { class: 'pg-body' }, title, pct, graph, route, tog, rows));
      var wrap = h('div', { class: 'pg-wrap' }, box);
      var barTitle = box.querySelector('.pg-bt');
      function layout() {
        rows.hidden = !details; graph.hidden = !details;
        tog.innerHTML = '<span class="pg-chev' + (details ? ' up' : '') + '">' + PD.ic('chevron-down') + '</span><span>' + PD.esc(details ? t('Fewer details') : t('More details')) + '</span>';
      }
      function render() {
        var p = st.total > 0 ? PD.clamp(st.done / st.total, 0, 1) : 0; st.pct = p;
        var n = st.itemsTotal || 0, what = n ? n + ' ' + (n === 1 ? 'item' : 'items') : '';
        title.textContent = t(verb) + (what ? ' ' + what : '...');
        barTitle.textContent = Math.round(p * 100) + '% ' + t('complete') + ' - ' + t(verb);
        pct.textContent = Math.round(p * 100) + '% ' + t('complete');
        route.textContent = t(verb) + (o.from ? ' ' + o.from : '') + (o.to ? ' -> ' + o.to : '');
        fill.style.width = (p * 100).toFixed(1) + '%';
        dName.textContent = st.label || '...';
        var el = (Date.now() - st.t0) / 1000, avg = el > 0.8 && st.done > 0 ? st.done / el : 0, rem = avg ? (st.total - st.done) / avg : NaN;
        dTime.textContent = eta(rem);
        dItems.textContent = st.total ? (st.itemsTotal ? Math.max(0, st.itemsTotal - st.items) + ' (' + PD.fmt.bytes(Math.max(0, st.total - st.done)) + ')' : PD.fmt.bytes(Math.max(0, st.total - st.done))) : '...';
        dSpeed.textContent = st.speed ? PD.fmt.bytes(st.speed) + '/s' : '...';
        /* speed graph */
        var s = st.samples, max = 1; s.forEach(function (v) { if (v > max) max = v; });
        var d = '', n2 = Math.max(2, s.length);
        s.forEach(function (v, i) { var x = (i / (n2 - 1)) * 300, y = 56 - (v / max) * 50; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' '; });
        line.setAttribute('d', d || 'M0 56 L300 56');
        area.setAttribute('d', d ? d + 'L' + (((s.length - 1) / (n2 - 1)) * 300).toFixed(1) + ' 60 L0 60 Z' : '');
      }
      function onProg(e) {
        if (e.op !== op || finished) return;
        var now = Date.now(), dt = (now - st.lastT) / 1000;
        st.done = e.done || 0; st.total = e.total || 0; st.items = e.items || 0; st.itemsTotal = e.itemsTotal || 0; st.label = e.label || st.label;
        if (dt >= 0.5) {
          var inst = Math.max(0, (st.done - st.lastDone) / dt); st.speed = st.speed ? st.speed * 0.6 + inst * 0.4 : inst;
          st.samples.push(st.speed); if (st.samples.length > 40) st.samples.shift(); st.lastT = now; st.lastDone = st.done;
        }
        if (shown) render();
      }
      var off = window.PrismaNative && window.PrismaNative.on('fsprogress', onProg);
      function doCancel() { if (finished) return; PD.call('fsCancel', op); st.label = t('Cancel') + '...'; if (shown) render(); }
      var showTimer = setTimeout(function () {
        if (finished) return; shown = true; layout(); render();
        (document.getElementById('overlay-root') || document.body).appendChild(wrap);
        requestAnimationFrame(function () { wrap.classList.add('open'); });
      }, o.delay === undefined ? 350 : o.delay);
      var ctrl = {
        op: op,
        cancel: doCancel,
        finish: function () {
          if (finished) return; finished = true; clearTimeout(showTimer); if (off) off();
          if (shown) { st.done = st.total; render(); wrap.classList.remove('open'); setTimeout(function () { wrap.remove(); }, 160); }
        }
      };
      return ctrl;
    }
  };
})();
