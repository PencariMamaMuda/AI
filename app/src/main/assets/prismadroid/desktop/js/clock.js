/* PrismaDroid dex - Clock: digital clock, stopwatch, timer and alarms. A module-level service keeps timers and alarms
 * running when the window is closed. Android alarms are created through the real Android alarm app (setAlarm). */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  PD.i18nAdd && PD.i18nAdd({
    'Start': 'Mulai', 'Stop': 'Berhenti', 'Reset': 'Atur ulang', 'Lap': 'Putaran', 'Pause': 'Jeda', 'Resume': 'Lanjut', 'Time is up': 'Waktu habis',
    'New alarm': 'Alarm baru', 'Label': 'Label', 'Repeat': 'Ulangi', 'Add to Android alarms': 'Tambah ke alarm Android', 'No alarms yet': 'Belum ada alarm',
    'Hours': 'Jam', 'Minutes': 'Menit', 'Seconds': 'Detik', 'Clock': 'Jam'
  });

  /* ---- service (runs while a desktop session is active) ----------------------------------------- */
  var svc = PD.clockSvc = {
    sw: { running: false, base: 0, start: 0, laps: [] },
    timer: { total: 0, left: 0, end: 0, state: 'idle' },
    firedKey: ''
  };
  var tick = null;
  function swElapsed() { return svc.sw.base + (svc.sw.running ? performance.now() - svc.sw.start : 0); }
  function timerLeft() { return svc.timer.state === 'running' ? Math.max(0, svc.timer.end - Date.now()) : svc.timer.left; }
  function beep() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var c = new C(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.2);
      o.start(); o.stop(c.currentTime + 1.3); setTimeout(function () { try { c.close(); } catch (e) { /* ignore */ } }, 1600);
    } catch (e) { /* audio is optional */ }
  }
  function alarms() { return PD.getJSON('clock_alarms', []); }
  function check() {
    var now = new Date();
    if (svc.timer.state === 'running' && Date.now() >= svc.timer.end) {
      svc.timer.state = 'done'; svc.timer.left = 0; beep(); PD.notify({ title: t('Timer'), text: t('Time is up'), app: 'clock', system: true, action: function () { PD.wm.open('clock', { tab: 'timer' }); } });
    }
    var hm = PD.pad(now.getHours()) + ':' + PD.pad(now.getMinutes()), key = PD.fmt.ymd(now) + hm;
    if (now.getSeconds() < 2 && key !== svc.firedKey) {
      alarms().forEach(function (a) {
        if (!a.on || a.time !== hm || (a.days && a.days.length && a.days.indexOf(now.getDay()) < 0)) return;
        svc.firedKey = key; beep();
        PD.notify({ title: t('Alarm'), text: (a.label || hm), app: 'clock', system: true, action: function () { PD.wm.open('clock', { tab: 'alarm' }); } });
        if (!a.days || !a.days.length) { var all = alarms(); all.forEach(function (x) { if (x.id === a.id) x.on = false; }); PD.put('clock_alarms', all); }
      });
    }
    PD.emit('clock:tick');
  }
  function startSvc() { if (!tick) tick = setInterval(check, 500); }
  function stopSvc() { clearInterval(tick); tick = null; svc.timer = { total: 0, left: 0, end: 0, state: 'idle' }; svc.sw = { running: false, base: 0, start: 0, laps: [] }; }
  PD.on('session:start', startSvc); PD.on('session:stop', stopSvc);
  if (PD.stage === 'desktop') startSvc();

  /* ---- window ---------------------------------------------------------------------------------- */
  function mount(win) {
    var tabs = ['clock', 'stopwatch', 'timer', 'alarm'], labels = { clock: t('Clock'), stopwatch: t('Stopwatch'), timer: t('Timer'), alarm: t('Alarm') }, cur = (win.args && win.args.tab) || 'clock';
    var nav = h('div', { class: 'clk-tabs' }), pane = h('div', { class: 'clk-pane' }), off = null;
    win.body.classList.add('clk'); win.body.appendChild(nav); win.body.appendChild(pane);
    var upd = null;
    function show(tab) {
      cur = tab; upd = null; PD.clear(pane);
      PD.$$('.clk-tab', nav).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === tab); });
      ({ clock: pClock, stopwatch: pStop, timer: pTimer, alarm: pAlarm })[tab]();
    }
    tabs.forEach(function (k) { nav.appendChild(h('button', { class: 'clk-tab', 'data-t': k, text: labels[k], onclick: function () { show(k); } })); });
    off = PD.on('clock:tick', function () { if (upd) upd(); });
    win.onClose(function () { if (off) off(); });
    win.showTab = show;

    function pClock() {
      var big = h('div', { class: 'clk-big' }), date = h('div', { class: 'clk-date' }), zone = h('div', { class: 'clk-zone' });
      pane.appendChild(h('div', { class: 'clk-center' }, big, date, zone));
      upd = function () {
        var d = new Date(); big.textContent = PD.fmt.time(d, true);
        date.textContent = d.toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        zone.textContent = [Intl.DateTimeFormat().resolvedOptions().timeZone || '', PD.get('region', '')].filter(Boolean).join('  -  ');
      };
      upd();
    }
    function fmtSw(ms) { var c = Math.floor(ms / 10) % 100, s = Math.floor(ms / 1000) % 60, m = Math.floor(ms / 60000); return PD.pad(m) + ':' + PD.pad(s) + '.' + PD.pad(c); }
    function pStop() {
      var big = h('div', { class: 'clk-big mono' }), laps = h('div', { class: 'clk-laps app-scroll' }), main = h('button', { class: 'btn primary clk-b' }), lap = h('button', { class: 'btn clk-b' }), rs = h('button', { class: 'btn clk-b', text: t('Reset') });
      function paint() {
        main.textContent = svc.sw.running ? t('Stop') : t('Start'); lap.textContent = t('Lap'); lap.classList.toggle('disabled', !svc.sw.running); rs.classList.toggle('disabled', svc.sw.running || (!svc.sw.base && !svc.sw.laps.length));
        PD.clear(laps);
        svc.sw.laps.slice().reverse().forEach(function (l, i) { laps.appendChild(h('div', { class: 'clk-lap' }, h('span', { text: t('Lap') + ' ' + (svc.sw.laps.length - i) }), h('span', { class: 'mono', text: '+' + fmtSw(l.split) }), h('span', { class: 'mono', text: fmtSw(l.total) }))); });
        big.textContent = fmtSw(swElapsed());
      }
      main.onclick = function () { var s = svc.sw; if (s.running) { s.base += performance.now() - s.start; s.running = false; } else { s.start = performance.now(); s.running = true; } paint(); };
      lap.onclick = function () { var tot = swElapsed(), last = svc.sw.laps.length ? svc.sw.laps[svc.sw.laps.length - 1].total : 0; svc.sw.laps.push({ total: tot, split: tot - last }); paint(); };
      rs.onclick = function () { svc.sw = { running: false, base: 0, start: 0, laps: [] }; paint(); };
      pane.appendChild(h('div', { class: 'clk-center' }, big, h('div', { class: 'clk-btns' }, lap, main, rs), laps));
      upd = function () { big.textContent = fmtSw(swElapsed()); };
      paint();
    }
    function fmtT(ms) { var s = Math.ceil(ms / 1000), hh = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (hh ? hh + ':' : '') + PD.pad(m) + ':' + PD.pad(s % 60); }
    function pTimer() {
      var R = 70, C = 2 * Math.PI * R;
      var ring = h('div', { class: 'clk-ring', html: '<svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="' + R + '" class="rb"/><circle cx="80" cy="80" r="' + R + '" class="rf" stroke-dasharray="' + C + '" stroke-dashoffset="0" transform="rotate(-90 80 80)"/></svg>' });
      var lbl = h('div', { class: 'clk-ringt mono' }), fill = ring.querySelector('.rf'); ring.appendChild(lbl);
      var hh = num(0, 23, 0), mm = num(0, 59, 5), ss = num(0, 59, 0), set = h('div', { class: 'clk-set' }, field(t('Hours'), hh), field(t('Minutes'), mm), field(t('Seconds'), ss));
      var chips = h('div', { class: 'clk-chips' }, [1, 5, 10, 15, 30].map(function (m) { return h('button', { class: 'btn sm', text: m + ' min', onclick: function () { hh.value = Math.floor(m / 60); mm.value = m % 60; ss.value = 0; } }); }));
      var go = h('button', { class: 'btn primary clk-b' }), rs = h('button', { class: 'btn clk-b', text: t('Reset') });
      function num(a, b, v) { return h('input', { class: 'input', type: 'number', min: a, max: b, value: v, inputmode: 'numeric' }); }
      function field(l, i) { return h('label', { class: 'clk-f' }, h('span', { text: l }), i); }
      function paint() {
        var T = svc.timer, idle = T.state === 'idle' || T.state === 'done';
        set.hidden = chips.hidden = !idle; go.textContent = T.state === 'running' ? t('Pause') : T.state === 'paused' ? t('Resume') : t('Start'); rs.classList.toggle('disabled', idle && T.state !== 'done');
        var left = timerLeft(); lbl.textContent = idle && T.state !== 'done' ? fmtT(((+hh.value || 0) * 3600 + (+mm.value || 0) * 60 + (+ss.value || 0)) * 1000) : fmtT(left);
        fill.style.strokeDashoffset = T.total ? C * (1 - left / T.total) : 0;
      }
      go.onclick = function () {
        var T = svc.timer;
        if (T.state === 'running') { T.left = Math.max(0, T.end - Date.now()); T.state = 'paused'; }
        else if (T.state === 'paused') { T.end = Date.now() + T.left; T.state = 'running'; }
        else { var ms = ((+hh.value || 0) * 3600 + (+mm.value || 0) * 60 + (+ss.value || 0)) * 1000; if (ms <= 0) return PD.ui.toast('Set a time first', 'error'); T.total = ms; T.left = ms; T.end = Date.now() + ms; T.state = 'running'; startSvc(); }
        paint();
      };
      rs.onclick = function () { svc.timer = { total: 0, left: 0, end: 0, state: 'idle' }; paint(); };
      [hh, mm, ss].forEach(function (i) { i.addEventListener('input', paint); });
      pane.appendChild(h('div', { class: 'clk-center' }, ring, set, chips, h('div', { class: 'clk-btns' }, go, rs)));
      upd = function () { if (svc.timer.state === 'done' && !rs.dataset.done) { rs.dataset.done = 1; } paint(); };
      paint();
    }
    function pAlarm() {
      var list = h('div', { class: 'clk-alarms app-scroll' });
      function save(a) { PD.put('clock_alarms', a); paintList(); }
      function paintList() {
        PD.clear(list); var a = alarms();
        if (!a.length) list.appendChild(PD.ui.empty('clock', t('No alarms yet'), 'Alarms ring while PrismaDroid dex is open. Use "' + t('Add to Android alarms') + '" for alarms that must ring when the app is closed.'));
        a.sort(function (x, y) { return x.time.localeCompare(y.time); }).forEach(function (al) {
          list.appendChild(h('div', { class: 'clk-al' }, h('div', { class: 'clk-at' }, h('div', { class: 'clk-ah', text: al.time }), h('div', { class: 'clk-ad', text: (al.label || '') + ((al.days && al.days.length) ? '  ' + al.days.map(function (d) { return t(DAYS[d]); }).join(' ') : '') })),
            h('button', { class: 'btn sm', text: t('Add to Android alarms'), onclick: function () { var p = al.time.split(':'); var r = PD.call('setAlarm', +p[0], +p[1], al.label || ''); if (!r.ok) PD.fail(r); else PD.ui.toast('Sent to the Android alarm app'); } }),
            PD.ui.toggle(al.on, function (v) { var all = alarms(); all.forEach(function (x) { if (x.id === al.id) x.on = v; }); PD.put('clock_alarms', all); }),
            h('button', { class: 'ibtn', title: t('Delete'), 'aria-label': 'Delete', html: PD.ic('trash'), onclick: function () { save(alarms().filter(function (x) { return x.id !== al.id; })); } })));
        });
      }
      function add() {
        var tm = h('input', { class: 'input', type: 'time', value: '07:00' }), lb = h('input', { class: 'input', maxlength: 40, placeholder: t('Label') }), picked = {};
        var days = h('div', { class: 'clk-days' }, DAYS.map(function (d, i) { var b = h('button', { class: 'clk-day', text: t(d), onclick: function () { picked[i] = !picked[i]; b.classList.toggle('on', !!picked[i]); } }); return b; }));
        var body = h('div', { class: 'dlg' }, h('div', { class: 'field' }, h('label', { text: t('Time') }), tm), h('div', { class: 'field' }, h('label', { text: t('Label') }), lb), h('div', { class: 'field' }, h('label', { text: t('Repeat') }), days), h('div', { class: 'dlg-err' }));
        PD.ui.dialog({ title: t('New alarm'), body: body, width: 380, enter: false, buttons: [{ label: t('Cancel'), value: null }, { label: t('Save'), primary: true, value: function () {
          if (!/^\d\d:\d\d$/.test(tm.value)) { body.lastChild.textContent = 'Choose a time.'; return undefined; }
          return { id: PD.uid('al'), time: tm.value, label: lb.value.trim(), on: true, days: Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number) };
        } }] }).then(function (v) { if (v) { var a = alarms(); a.push(v); save(a); startSvc(); } });
      }
      pane.appendChild(h('div', { class: 'clk-ah-bar' }, h('button', { class: 'btn primary sm', html: PD.ic('plus') + '<span>' + PD.esc(t('New alarm')) + '</span>', onclick: add })));
      pane.appendChild(list); paintList();
    }
    show(tabs.indexOf(cur) >= 0 ? cur : 'clock');
  }

  PD.apps.clock = {
    id: 'clock', name: 'Clock', icon: 'clock', size: [520, 470], min: [420, 380], multi: false, mount: mount,
    onArgs: function (win, a) { if (a && a.tab && win.showTab) win.showTab(a.tab); }
  };
})();
