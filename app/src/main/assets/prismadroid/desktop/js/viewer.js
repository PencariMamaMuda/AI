/* PrismaDroid dex - Photos: image viewer with zoom, pan, rotate and previous/next. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Zoom in': 'Perbesar', 'Zoom out': 'Perkecil', 'Fit': 'Pas', 'Rotate': 'Putar', 'Previous': 'Sebelumnya', 'Next': 'Berikutnya' });

  function mount(win) {
    var st = { z: 1, fit: true, x: 0, y: 0, rot: 0, list: [], idx: 0, nat: null }, pts = {};
    var stage = h('div', { class: 'vw-stage' }), img = h('img', { class: 'vw-img', draggable: 'false', alt: '' }), msg = h('div', { class: 'vw-msg' }), status = h('div', { class: 'app-status' });
    stage.appendChild(img); stage.appendChild(msg);
    function b(ic, title, fn) { return h('button', { class: 'ibtn', title: title, 'aria-label': title, html: PD.ic(ic), onclick: fn }); }
    var tool = h('div', { class: 'app-toolbar' }, b('arrow-left', t('Previous'), function () { step(-1); }), b('arrow-right', t('Next'), function () { step(1); }), h('span', { class: 'vsep' }),
      b('minus', t('Zoom out'), function () { zoom(1 / 1.25); }), b('plus', t('Zoom in'), function () { zoom(1.25); }), b('select', t('Fit'), function () { st.fit = true; st.x = st.y = 0; layout(); }),
      b('restart', t('Rotate'), function () { st.rot = (st.rot + 90) % 360; st.fit = true; layout(); }), h('span', { class: 'vsep' }), b('external', t('Open with another app'), function () { var c = st.list[st.idx]; if (c) { var r = PD.call('fsOpenExternal', c.id); if (!r.ok) PD.fail(r); } }));
    win.body.classList.add('vw'); win.body.appendChild(tool); win.body.appendChild(stage); win.body.appendChild(status);

    function fitScale() {
      if (!st.nat) return 1; var w = st.rot % 180 ? st.nat.h : st.nat.w, hh = st.rot % 180 ? st.nat.w : st.nat.h;
      return Math.min(1, (stage.clientWidth - 16) / w, (stage.clientHeight - 16) / hh);
    }
    function layout() {
      if (!st.nat) return; if (st.fit) st.z = fitScale();
      img.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) rotate(' + st.rot + 'deg) scale(' + st.z + ')';
      PD.clear(status); var c = st.list[st.idx];
      status.appendChild(h('span', { text: c ? c.name : '' })); status.appendChild(h('span', { text: st.nat.w + ' x ' + st.nat.h })); status.appendChild(h('span', { class: 'sp' }));
      status.appendChild(h('span', { text: Math.round(st.z * 100) + '%' })); if (st.list.length > 1) status.appendChild(h('span', { text: (st.idx + 1) + ' / ' + st.list.length }));
    }
    function zoom(f) { st.fit = false; st.z = PD.clamp(st.z * f, 0.05, 16); layout(); }
    function step(d) { if (st.list.length < 2) return; st.idx = (st.idx + d + st.list.length) % st.list.length; load(); }
    function load() {
      var c = st.list[st.idx]; if (!c) return;
      win.setTitle(c.name + ' - ' + t('Photos')); msg.textContent = 'Loading...'; msg.hidden = false; img.style.visibility = 'hidden';
      var r = PD.call('fsReadDataUrl', c.id);
      /* large pictures are streamed from native storage instead of being copied into the page as a data URL */
      if (!r.ok && /too large/i.test(r.error || '')) { var mu = PD.call('fsMediaUrl', c.id); if (mu.ok) r = { ok: true, data: mu.url }; }
      if (!r.ok) { msg.textContent = r.error || 'This image cannot be shown.'; st.nat = null; PD.clear(status); return; }
      img.onload = function () { st.nat = { w: img.naturalWidth, h: img.naturalHeight }; st.fit = true; st.x = st.y = 0; st.rot = 0; msg.hidden = true; img.style.visibility = 'visible'; layout(); };
      img.onerror = function () { msg.textContent = 'This file is not an image the viewer can display.'; st.nat = null; };
      img.src = r.data;
    }
    function open(a) {
      a = a || {}; st.list = (a.siblings && a.siblings.length ? a.siblings : [{ id: a.id, name: a.name || '' }]); st.idx = Math.max(0, st.list.map(function (x) { return x.id; }).indexOf(a.id));
      if (!st.list[st.idx]) st.list = [{ id: a.id, name: a.name || '' }], st.idx = 0; load();
    }
    stage.addEventListener('wheel', function (e) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
    stage.addEventListener('pointerdown', function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); st.d0 = null; });
    stage.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId]; if (!p || !st.nat) return; var ids = Object.keys(pts);
      if (ids.length === 2) {
        var o = pts[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], d = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        if (st.d0) { st.fit = false; st.z = PD.clamp(st.z * d / st.d0, 0.05, 16); layout(); } st.d0 = d; p.x = e.clientX; p.y = e.clientY; return;
      }
      st.fit = false; st.x += (e.clientX - p.x) / PD.s; st.y += (e.clientY - p.y) / PD.s; p.x = e.clientX; p.y = e.clientY; layout();
    });
    function up(e) { delete pts[e.pointerId]; st.d0 = null; }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    PD.dbl(stage, function () { if (st.fit) { st.fit = false; st.z = 1; } else st.fit = true; st.x = st.y = 0; layout(); });
    win.body.tabIndex = 0;
    win.body.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key === '+') zoom(1.25); else if (e.key === '-') zoom(0.8); });
    win.on('win:resized', function (w) { if (w === win && st.fit) layout(); }); win.on('win:geom', function (w) { if (w === win && st.fit) layout(); });
    win.openImage = open; open(win.args);
  }
  PD.apps.viewer = { id: 'viewer', name: 'Photos', icon: 'photos', size: [760, 520], min: [380, 280], multi: true, hidden: true, mount: mount, onArgs: function (win, a) { if (win.openImage) win.openImage(a); } };
})();
