/* PrismaDroid dex - Media Player: plays video and music from any folder the File Explorer can open.
 * Files are streamed from Android storage through a range-aware URL (see NativeBridge.fsMediaUrl), so large videos
 * start at once and seeking works. Queue, repeat, speed, volume and keyboard shortcuts like the Windows 11 app. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Media Player': 'Media Player', 'Queue': 'Antrean', 'Repeat': 'Ulangi', 'Speed': 'Kecepatan', 'Mute': 'Bisukan', 'Play': 'Putar', 'Pause': 'Jeda',
    'This file could not be played here.': 'File ini tidak bisa diputar di sini.', 'Nothing is playing': 'Tidak ada yang diputar', 'Shuffle': 'Acak' });

  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    s = Math.floor(s); var m = Math.floor(s / 60), x = s % 60, hh = Math.floor(m / 60);
    return hh ? hh + ':' + ('0' + (m % 60)).slice(-2) + ':' + ('0' + x).slice(-2) : m + ':' + ('0' + x).slice(-2);
  }
  function ico(path, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="currentColor" aria-hidden="true">' + path + '</svg>';
  }
  var I = {
    play: ico('<path d="M8 5v14l11-7z"/>'), pause: ico('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'),
    prev: ico('<path d="M6 6h2v12H6zM9.5 12l8.5 6V6z"/>'), next: ico('<path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/>'),
    vol: ico('<path d="M3 9v6h4l5 4V5L7 9zM16.5 12A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/>'), mute: ico('<path d="M3 9v6h4l5 4V5L7 9zM16 9.4L17.4 8 20 10.6 22.6 8 24 9.4 21.4 12 24 14.6 22.6 16 20 13.4 17.4 16 16 14.6 18.6 12z"/>'),
    list: ico('<path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z"/>'), max: ico('<path d="M4 4h7v2H6v5H4zM20 4v7h-2V6h-5V4zM4 20v-7h2v5h5v2zM20 20h-7v-2h5v-5h2z"/>'),
    repeat: ico('<path d="M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z"/>'), shuffle: ico('<path d="M16 3h5v5l-2-2-4.6 4.6-1.4-1.4L17.6 4.6zM3 5h4.6l9 9H21v5h-5v-2l2 0-8-8H3zM3 17h3.6l2.4-2.4 1.4 1.4L7.4 19H3z"/>')
  };

  function mount(win) {
    var st = { list: [], idx: -1, repeat: 'off', shuffle: false, rate: 1, showQ: false, seeking: false };
    var v = h('video', { class: 'mp-video', playsinline: '', preload: 'metadata' });
    var art = h('div', { class: 'mp-art' }, PD.ai('file-music', 'mp-art-ic'));
    var title = h('div', { class: 'mp-title' }), sub = h('div', { class: 'mp-sub' });
    var audioBox = h('div', { class: 'mp-audio' }, art, title, sub);
    var msg = h('div', { class: 'mp-msg' }), stage = h('div', { class: 'mp-stage' }, v, audioBox, msg);
    var seek = h('input', { type: 'range', class: 'mp-seek', min: '0', max: '1000', value: '0', 'aria-label': 'Seek' });
    var tCur = h('span', { class: 'mp-time', text: '0:00' }), tDur = h('span', { class: 'mp-time', text: '0:00' });
    function cb(html, label, fn, cls) { return h('button', { class: 'mp-b' + (cls ? ' ' + cls : ''), title: label, 'aria-label': label, html: html, onclick: fn }); }
    var bPlay = cb(I.play, t('Play'), toggle, 'big'), bPrev = cb(I.prev, t('Previous'), function () { step(-1); }), bNext = cb(I.next, t('Next'), function () { step(1); });
    var bShuf = cb(I.shuffle, t('Shuffle'), function () { st.shuffle = !st.shuffle; bShuf.classList.toggle('on', st.shuffle); });
    var bRep = cb(I.repeat, t('Repeat'), function () { st.repeat = st.repeat === 'off' ? 'all' : st.repeat === 'all' ? 'one' : 'off'; bRep.classList.toggle('on', st.repeat !== 'off'); bRep.setAttribute('data-r', st.repeat === 'one' ? '1' : ''); });
    var bMute = cb(I.vol, t('Mute'), function () { v.muted = !v.muted; syncVol(); });
    var vol = h('input', { type: 'range', class: 'mp-vol', min: '0', max: '100', value: String(PD.get('mp_vol', 80)), 'aria-label': 'Volume' });
    var bRate = h('button', { class: 'mp-b txt', title: t('Speed'), text: '1x', onclick: function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      PD.ui.menu(r.left / PD.s, r.top / PD.s - 170, [0.5, 0.75, 1, 1.25, 1.5, 2].map(function (x) { return { label: x + 'x', checked: st.rate === x, action: function () { st.rate = x; v.playbackRate = x; bRate.textContent = x + 'x'; } }; }));
    } });
    var bQ = cb(I.list, t('Queue'), function () { st.showQ = !st.showQ; main.classList.toggle('q', st.showQ); bQ.classList.toggle('on', st.showQ); }), bMax = cb(I.max, t('Maximize'), function () { PD.wm.toggleMax(win); });
    var bar = h('div', { class: 'mp-bar' },
      h('div', { class: 'mp-seekrow' }, tCur, seek, tDur),
      h('div', { class: 'mp-btns' }, bShuf, bPrev, bPlay, bNext, bRep, h('span', { class: 'mp-sp' }), bMute, vol, bRate, bQ, bMax));
    var queue = h('div', { class: 'mp-queue' });
    var main = h('div', { class: 'mp-main' }, stage, queue);
    win.body.classList.add('mp'); win.body.appendChild(main); win.body.appendChild(bar);

    function cur() { return st.list[st.idx]; }
    function syncVol() {
      v.volume = PD.clamp(vol.value / 100, 0, 1);
      bMute.innerHTML = v.muted || v.volume === 0 ? I.mute : I.vol;
    }
    function syncPlay() { bPlay.innerHTML = v.paused ? I.play : I.pause; bPlay.title = v.paused ? t('Play') : t('Pause'); }
    function toggle() { if (!cur()) return; if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
    function step(d) {
      if (!st.list.length) return;
      var n = st.shuffle && st.list.length > 1 ? (function () { var r; do { r = Math.floor(Math.random() * st.list.length); } while (r === st.idx); return r; })() : st.idx + d;
      if (n < 0) n = st.list.length - 1; if (n >= st.list.length) n = 0;
      play(n);
    }
    function renderQueue() {
      PD.clear(queue);
      queue.appendChild(h('div', { class: 'mp-qh', text: t('Queue') + ' (' + st.list.length + ')' }));
      st.list.forEach(function (it, i) {
        queue.appendChild(h('button', { class: 'mp-qi' + (i === st.idx ? ' on' : ''), onclick: function () { play(i); } },
          PD.ai(it.video ? 'file-video' : 'file-music', 'mp-qic'), h('span', { class: 'ellipsis', text: it.name })));
      });
    }
    function play(i) {
      var it = st.list[i]; if (!it) return;
      st.idx = i; msg.hidden = true; msg.textContent = '';
      var r = PD.call('fsMediaUrl', it.id);
      if (!r.ok) { fail(r.error); return; }
      var isV = !!it.video;
      v.classList.toggle('hide', !isV); audioBox.classList.toggle('show', !isV);
      title.textContent = it.name.replace(/\.[^.]+$/, ''); sub.textContent = isV ? '' : (it.name.split('.').pop() || '').toUpperCase();
      win.setTitle(it.name + ' - ' + t('Media Player'));
      v.src = r.url; v.playbackRate = st.rate;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      /* album cover for music */
      PD.clear(art); art.appendChild(PD.ai(isV ? 'file-video' : 'file-music', 'mp-art-ic'));
      if (!isV) PD.acall('fsThumb', it.id, 320).then(function (x) {
        if (x.ok && cur() === it) { PD.clear(art); art.appendChild(h('img', { class: 'mp-cover', src: x.data, alt: '', draggable: 'false' })); }
      });
      renderQueue();
    }
    function fail(text) {
      msg.hidden = false; PD.clear(msg);
      msg.appendChild(h('div', { text: text || t('This file could not be played here.') }));
      var c = cur();
      if (c) msg.appendChild(h('button', { class: 'btn sm', text: t('Open with another app'), onclick: function () { var r = PD.call('fsOpenExternal', c.id); if (!r.ok) PD.fail(r); } }));
    }
    v.addEventListener('error', function () { fail(); });
    v.addEventListener('play', syncPlay); v.addEventListener('pause', syncPlay);
    v.addEventListener('loadedmetadata', function () { tDur.textContent = fmtTime(v.duration); });
    v.addEventListener('timeupdate', function () {
      tCur.textContent = fmtTime(v.currentTime);
      if (!st.seeking && v.duration) seek.value = String(Math.round(v.currentTime / v.duration * 1000));
    });
    v.addEventListener('ended', function () {
      if (st.repeat === 'one') { v.currentTime = 0; v.play(); return; }
      if (st.idx < st.list.length - 1 || st.repeat === 'all' || st.shuffle) step(1);
    });
    seek.addEventListener('input', function () { st.seeking = true; if (v.duration) tCur.textContent = fmtTime(v.duration * seek.value / 1000); });
    seek.addEventListener('change', function () { if (v.duration) v.currentTime = v.duration * seek.value / 1000; st.seeking = false; });
    vol.addEventListener('input', function () { v.muted = false; syncVol(); PD.put('mp_vol', vol.value); });
    PD.dbl(stage, toggle);
    stage.addEventListener('click', function (e) { if (e.target === v) toggle(); });
    win.body.tabIndex = 0;
    win.body.addEventListener('keydown', function (e) {
      if (/INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
      var k = e.key;
      if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
      else if (k === 'ArrowRight') v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
      else if (k === 'ArrowLeft') v.currentTime = Math.max(0, v.currentTime - 5);
      else if (k === 'ArrowUp') { vol.value = Math.min(100, +vol.value + 5); syncVol(); e.preventDefault(); }
      else if (k === 'ArrowDown') { vol.value = Math.max(0, +vol.value - 5); syncVol(); e.preventDefault(); }
      else if (k === 'n' || k === 'N') step(1); else if (k === 'p' || k === 'P') step(-1);
      else if (k === 'm' || k === 'M') { v.muted = !v.muted; syncVol(); } else if (k === 'f' || k === 'F') PD.wm.toggleMax(win);
    });
    function open(a) {
      a = a || {};
      var list = a.list && a.list.length ? a.list : (a.id ? [{ id: a.id, name: a.name || '', video: !!a.video }] : []);
      st.list = list; var i = Math.max(0, list.map(function (x) { return x.id; }).indexOf(a.id));
      if (!list.length) { msg.hidden = false; msg.textContent = t('Nothing is playing'); return; }
      play(i);
    }
    win.onClose(function () { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* closing */ } });
    win.openMedia = open; syncVol(); syncPlay(); renderQueue(); open(win.args);
  }

  PD.apps.mediaplayer = {
    id: 'mediaplayer', name: 'Media Player', icon: 'media-player', size: [760, 470], min: [420, 300], multi: false,
    mount: mount,
    onArgs: function (win, a) { if (win.openMedia && (a.id || (a.list && a.list.length))) win.openMedia(a); }
  };
})();
