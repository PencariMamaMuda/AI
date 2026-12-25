/* PrismaDroid dex - Activation Center: the one screen that gets System Floating Window (Shizuku) working.

   How it works
     - It never asks the user to "figure out" the state. Every 0.6 s it reads PD.freeform.status (which the Java side keeps
       current through binder / permission / service callbacks) and maps it to ONE current stage with ONE primary button.
     - Stages:  1 Shizuku app  >  2 Shizuku running  >  3 PrismaDroid allowed  >  4 service connected  >  5 freeform setting.
     - What an app is NOT allowed to do (Android rule, not a limitation of this code): start Shizuku itself. Shizuku must be
       started by the user once per boot (Wireless debugging, ADB from a PC, or root). Everything around that is automatic:
       the permission prompt is shown on its own, the service is bound on its own, a stale or stuck service is repaired with
       one button, and a copyable report says exactly where it stopped.
     - Resolves true when floating windows are ready AND switched on (callers: settings, quick settings, Android apps). */
(function () {
  'use strict';
  var PD = window.Prisma, N = PD.native, h = PD.h, t = function (s) { return PD.t(s); };
  var F = PD.freeform;
  if (!F) return;

  var ADB_CMD = 'adb shell sh /sdcard/Android/data/moe.shizuku.privileged.api/start.sh';
  var LABELS = ['Shizuku app', 'Running', 'Allowed', 'Connected', 'Freeform'];

  PD.i18nAdd && PD.i18nAdd({
    'Activate floating windows': 'Aktifkan jendela mengambang', 'Shizuku app': 'Aplikasi Shizuku', 'Running': 'Berjalan', 'Allowed': 'Diizinkan', 'Connected': 'Terhubung', 'Freeform': 'Freeform',
    'Checking...': 'Memeriksa...', 'Checking your phone': 'Memeriksa ponsel Anda', 'This takes a moment.': 'Ini hanya sebentar.',
    'Android 10 or newer is required': 'Diperlukan Android 10 atau lebih baru', 'This phone runs an older Android, so system floating windows cannot be activated.': 'Ponsel ini memakai Android lama, sehingga jendela mengambang sistem tidak dapat diaktifkan.',
    'Install Shizuku': 'Pasang Shizuku', 'Update Shizuku': 'Perbarui Shizuku',
    'Shizuku lets PrismaDroid open real Android apps in floating windows. It is a free app.': 'Shizuku memungkinkan PrismaDroid membuka aplikasi Android asli di jendela mengambang. Aplikasinya gratis.',
    'Your Shizuku is too old. Version 11 or newer is needed.': 'Shizuku Anda terlalu lama. Diperlukan versi 11 atau lebih baru.',
    'Get Shizuku': 'Dapatkan Shizuku', 'I installed it - check again': 'Sudah terpasang - periksa lagi',
    'Install or update Shizuku, then come back. This screen continues by itself.': 'Pasang atau perbarui Shizuku, lalu kembali. Layar ini berlanjut sendiri.',
    'Start Shizuku': 'Jalankan Shizuku', 'Shizuku is installed but not running. Android stops it after every reboot, so it must be started again.': 'Shizuku sudah terpasang tetapi belum berjalan. Android menghentikannya setiap restart, jadi harus dijalankan lagi.',
    'Turn on Wireless debugging (Developer options). Wi-Fi must be connected.': 'Nyalakan Wireless debugging (Opsi pengembang). Wi-Fi harus tersambung.',
    'Open Shizuku, tap "Start via Wireless debugging" and pair when asked.': 'Buka Shizuku, ketuk "Start via Wireless debugging" lalu pasangkan saat diminta.',
    'Wait for "Shizuku is running", then come back here. This screen continues by itself.': 'Tunggu hingga "Shizuku is running", lalu kembali ke sini. Layar ini berlanjut sendiri.',
    'Open Shizuku': 'Buka Shizuku', 'Developer options': 'Opsi pengembang', 'Copy ADB command (PC)': 'Salin perintah ADB (PC)', 'Copied': 'Tersalin',
    'Shizuku already says "running"? Restart PrismaDroid': 'Shizuku sudah "running"? Mulai ulang PrismaDroid',
    'PrismaDroid will close and reopen so Shizuku can connect to it. Continue?': 'PrismaDroid akan menutup dan terbuka lagi agar Shizuku dapat terhubung. Lanjutkan?',
    'Shizuku cannot reach PrismaDroid': 'Shizuku tidak dapat menjangkau PrismaDroid',
    'This build has no Shizuku connector (provider), so Shizuku can never find the app. Install the latest PrismaDroid build and open it again.': 'Build ini tidak memiliki konektor Shizuku (provider), sehingga Shizuku tidak pernah menemukan aplikasi. Pasang build PrismaDroid terbaru dan buka lagi.',
    'Check again': 'Periksa lagi',
    'Allow PrismaDroid': 'Izinkan PrismaDroid', 'Shizuku is running. A prompt from Shizuku appears now.': 'Shizuku berjalan. Sebuah permintaan dari Shizuku muncul sekarang.',
    'Tap "Allow all the time" in the Shizuku prompt.': 'Ketuk "Allow all the time" pada permintaan Shizuku.', 'No prompt? Press the button below to show it again.': 'Tidak ada permintaan? Tekan tombol di bawah untuk memunculkannya lagi.',
    'Show the permission prompt': 'Tampilkan permintaan izin',
    'Switch PrismaDroid on in Shizuku': 'Nyalakan PrismaDroid di Shizuku', 'Access was blocked with "Deny and don\'t ask again", so the prompt cannot appear again. Switch it on by hand:': 'Akses diblokir dengan "Deny and don\'t ask again", sehingga permintaan tidak dapat muncul lagi. Nyalakan secara manual:',
    'Open Shizuku and tap "Authorized apps".': 'Buka Shizuku lalu ketuk "Authorized apps".', 'Switch PrismaDroid on.': 'Nyalakan PrismaDroid.', 'Come back here. This screen continues by itself.': 'Kembali ke sini. Layar ini berlanjut sendiri.',
    'Connecting to Shizuku': 'Menghubungkan ke Shizuku', 'Connecting through Shizuku. This normally takes a few seconds.': 'Menghubungkan lewat Shizuku. Biasanya hanya beberapa detik.',
    'Connection problem': 'Masalah koneksi', 'The service did not start yet. Reset the connection; this also replaces an old service left by a previous version.': 'Layanan belum berjalan. Setel ulang koneksi; ini juga mengganti layanan lama sisa versi sebelumnya.',
    'Reset connection': 'Setel ulang koneksi', 'Battery settings': 'Pengaturan baterai',
    'If it keeps failing: set Shizuku and PrismaDroid to "Unrestricted" battery use, then reset the connection.': 'Jika terus gagal: atur baterai Shizuku dan PrismaDroid ke "Tanpa batasan", lalu setel ulang koneksi.',
    'Turn on Android freeform windows': 'Nyalakan jendela freeform Android', 'One last setting. PrismaDroid sets enable_freeform_support and force_resizable_activities for you.': 'Satu pengaturan terakhir. PrismaDroid mengatur enable_freeform_support dan force_resizable_activities untuk Anda.',
    'Turn on freeform windows': 'Nyalakan jendela freeform', 'Everything is ready': 'Semuanya siap', 'Floating windows are active.': 'Jendela mengambang aktif.',
    'Connected in direct mode: PrismaDroid runs its commands through Shizuku directly, without a separate service. Floating windows work the same.': 'Terhubung dalam mode langsung: PrismaDroid menjalankan perintahnya langsung lewat Shizuku, tanpa layanan terpisah. Jendela mengambang berfungsi sama.',
    'Restart the phone once so Android applies the setting. If apps still open full screen, that is the reason.': 'Mulai ulang ponsel sekali agar Android menerapkan pengaturan. Jika aplikasi masih terbuka layar penuh, itulah sebabnya.',
    'Finish': 'Selesai', 'Details and tools': 'Detail dan alat', 'Re-check': 'Periksa ulang', 'Copy report': 'Salin laporan', 'App info': 'Info aplikasi',
    'Report copied. Send it to get exact help.': 'Laporan tersalin. Kirim untuk mendapat bantuan tepat.', 'Select the text and copy it.': 'Pilih teks lalu salin.', 'Close': 'Tutup',
    'Done': 'Selesai', 'Next': 'Berikutnya', 'Fix this': 'Perbaiki', 'Waiting': 'Menunggu', 'Last error': 'Kesalahan terakhir'
  });

  function copy(text, okMsg) {
    function done() { PD.ui.toast(t(okMsg || 'Copied')); }
    function legacy() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done(); else PD.ui.toast(t('Select the text and copy it.'));
      return ok;
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, legacy); return; } } catch (e) { /* fall back */ }
    legacy();
  }

  F.activate = function () {
    var diag = null, diagBusy = false, restart = false, busy = '', poll = null, sig = '', lastKey = '', keySince = Date.now(), prompted = false, closeFn = null, lastIdx = -1;

    var dyn = h('div', { class: 'act-dyn' });
    var chk = h('div', { class: 'act-chk' });
    var info = h('div', { class: 'act-info' });
    var log = h('pre', { class: 'act-log', hidden: true });
    var more = h('details', { class: 'act-more' },
      h('summary', { text: t('Details and tools') }), chk, info,
      h('div', { class: 'act-alt' },
        h('button', { class: 'btn sm', text: t('Re-check'), onclick: function () { F.refresh(); diag = null; getDiag(); tick(true); } }),
        h('button', { class: 'btn sm', text: t('Reset connection'), onclick: function () { return run('reset', function () { return N.async('freeformResetAsync'); }); } }),
        h('button', { class: 'btn sm', text: t('Copy report'), onclick: function () { return report(); } }),
        h('button', { class: 'btn sm', text: t('App info'), onclick: function () { N.call('freeformOpenSettings', 'app'); } })),
      log);
    var root = h('div', { class: 'act' }, dyn, more);

    function sysOk() {
      /* both settings are needed: freeform itself, and permission to resize apps that do not declare themselves resizable */
      return !!diag && (String(diag.freeformFeature) === 'true' || String(diag.enable_freeform_support) === '1') && String(diag.force_resizable_activities) === '1';
    }
    function getDiag() {
      if (diagBusy) return; diagBusy = true;
      N.async('freeformDiagnoseAsync').then(function (r) { diagBusy = false; diag = r && r.ok ? r : {}; tick(true); });
    }

    /* ---- actions ------------------------------------------------------------------------------------ */
    function run(key, fn) {
      if (busy) return Promise.resolve();
      busy = key; tick(true);
      return Promise.resolve().then(fn).then(function (r) { busy = ''; F.refresh(); tick(true); return r; }, function () { busy = ''; tick(true); });
    }
    function toastFail(r) { if (r && r.ok === false) PD.fail(r); return r; }
    function report() {
      return run('report', function () {
        return N.async('freeformReportAsync').then(function (r) {
          var txt = r && r.ok ? r.text : 'Report failed: ' + ((r && r.error) || 'unknown');
          txt += '\nUI: stage=' + (lastKey || '?') + ' diag=' + (diag ? JSON.stringify(diag) : 'none') + '\n';
          log.textContent = txt; log.hidden = false; more.open = true;
          copy(txt, 'Report copied. Send it to get exact help.');
        });
      });
    }

    /* ---- stage model: current status -> ONE stage, ONE primary button ------------------------------- */
    function plan() {
      var ps = F.status || {}, st = ps.state || 'unknown', p;
      var err = ps.bindError || '';
      if (st === 'unsupported_android') {
        p = { key: 'old', idx: 0, tone: 'fail', title: 'Android 10 or newer is required', lead: 'This phone runs an older Android, so system floating windows cannot be activated.' };
      } else if (st === 'shizuku_not_installed' || st === 'shizuku_too_old') {
        var old = st === 'shizuku_too_old';
        p = { key: st, idx: 0, tone: 'todo', title: old ? 'Update Shizuku' : 'Install Shizuku', lead: old ? 'Your Shizuku is too old. Version 11 or newer is needed.' : 'Shizuku lets PrismaDroid open real Android apps in floating windows. It is a free app.',
          steps: ['Install or update Shizuku, then come back. This screen continues by itself.'],
          primary: { label: 'Get Shizuku', fn: function () { PD.wm.open('browser', { url: 'https://shizuku.rikka.app/download/' }); } },
          alts: [{ label: 'I installed it - check again', fn: function () { F.refresh(); } }] };
      } else if (st === 'shizuku_not_running' && ps.providerOk === false) {
        p = { key: 'provider', idx: 1, tone: 'fail', title: 'Shizuku cannot reach PrismaDroid', lead: 'This build has no Shizuku connector (provider), so Shizuku can never find the app. Install the latest PrismaDroid build and open it again.',
          primary: { label: 'Check again', fn: function () { F.refresh(); } } };
      } else if (st === 'shizuku_not_running') {
        p = { key: 'run', idx: 1, tone: 'todo', title: 'Start Shizuku', lead: 'Shizuku is installed but not running. Android stops it after every reboot, so it must be started again.',
          steps: ['Turn on Wireless debugging (Developer options). Wi-Fi must be connected.', 'Open Shizuku, tap "Start via Wireless debugging" and pair when asked.', 'Wait for "Shizuku is running", then come back here. This screen continues by itself.'],
          primary: { label: 'Open Shizuku', fn: function () { return toastFail(N.call('freeformOpenManager')); } },
          alts: [
            { label: 'Developer options', fn: function () { var r = N.call('freeformOpenSettings', 'developer'); toastFail(r); } },
            { label: 'Copy ADB command (PC)', fn: function () { copy(ADB_CMD, 'Copied'); } },
            { label: 'Shizuku already says "running"? Restart PrismaDroid', wide: true, fn: function () { return PD.ui.confirm(t('PrismaDroid will close and reopen so Shizuku can connect to it. Continue?')).then(function (ok) { if (ok) N.call('freeformRestartApp'); }); } }] };
      } else if (st === 'permission_needed') {
        p = { key: 'allow', idx: 2, tone: 'todo', title: 'Allow PrismaDroid', lead: 'Shizuku is running. A prompt from Shizuku appears now.',
          steps: ['Tap "Allow all the time" in the Shizuku prompt.', 'No prompt? Press the button below to show it again.'],
          primary: { label: 'Show the permission prompt', fn: function () { return N.async('freeformRequestPermissionAsync').then(toastFail); } } };
      } else if (st === 'permission_denied') {
        p = { key: 'denied', idx: 2, tone: 'fail', title: 'Switch PrismaDroid on in Shizuku', lead: 'Access was blocked with "Deny and don\'t ask again", so the prompt cannot appear again. Switch it on by hand:',
          steps: ['Open Shizuku and tap "Authorized apps".', 'Switch PrismaDroid on.', 'Come back here. This screen continues by itself.'],
          primary: { label: 'Open Shizuku', fn: function () { return toastFail(N.call('freeformOpenManager')); } } };
      } else if (st === 'granted_unbound' || st === 'connecting') {
        var secs = Math.round((ps.bindMs || 0) / 1000), stuck = !!err || secs > 15;
        p = { key: 'connect', idx: 3, tone: err ? 'fail' : 'wait', title: err ? 'Connection problem' : 'Connecting to Shizuku',
          lead: err ? 'The service did not start yet. Reset the connection; this also replaces an old service left by a previous version.' : 'Connecting through Shizuku. This normally takes a few seconds.',
          detail: err, counter: secs > 0 ? secs + ' s' : '',
          steps: stuck ? ['If it keeps failing: set Shizuku and PrismaDroid to "Unrestricted" battery use, then reset the connection.'] : null,
          primary: { label: 'Reset connection', soft: !stuck, fn: function () { return N.async('freeformResetAsync').then(toastFail); } },
          alts: stuck ? [{ label: 'Battery settings', fn: function () { toastFail(N.call('freeformOpenSettings', 'battery')); } }] : null };
      } else if (st === 'ready') {
        if (diag === null) p = { key: 'diag', idx: 4, tone: 'wait', title: 'Checking your phone', lead: 'This takes a moment.' };
        else if (!sysOk()) {
          p = { key: 'system', idx: 4, tone: 'todo', title: 'Turn on Android freeform windows', lead: 'One last setting. PrismaDroid sets enable_freeform_support and force_resizable_activities for you.',
            primary: { label: 'Turn on freeform windows', fn: function () { return F.systemSetup(true).then(function (res) { if (res && res.ok) restart = true; diag = null; getDiag(); }); } } };
        } else {
          var needRestart = restart || String(diag.freeformFeature) !== 'true';
          p = { key: 'done', idx: 5, tone: 'done', title: 'Everything is ready', lead: 'Floating windows are active.', steps: (needRestart ? ['Restart the phone once so Android applies the setting. If apps still open full screen, that is the reason.'] : []).concat((F.status || {}).mode === 'direct' ? ['Connected in direct mode: PrismaDroid runs its commands through Shizuku directly, without a separate service. Floating windows work the same.'] : []), plain: true,
            primary: { label: 'Finish', fn: function () { PD.put('freeform_enabled', true); if (closeFn) closeFn(true); } } };
        }
      } else {
        p = { key: 'unknown', idx: 0, tone: 'wait', title: 'Checking your phone', lead: 'This takes a moment.' };
      }
      return p;
    }

    /* ---- painting -------------------------------------------------------------------------------------- */
    function paintChecklist(p) {
      PD.clear(chk);
      LABELS.forEach(function (l, i) {
        var s = i < p.idx ? 'done' : i === p.idx ? (p.tone === 'done' ? 'done' : p.tone) : 'blocked';
        chk.appendChild(h('div', { class: 'act-chip ' + s }, h('span', { text: t(l) }), h('em', { text: s === 'done' ? t('Done') : s === 'blocked' ? t('Waiting') : s === 'fail' ? t('Fix this') : t('Next') })));
      });
      var ps = F.status || {};
      var bits = [];
      if (ps.shizukuVersion) bits.push('Shizuku API ' + ps.shizukuVersion);
      if (ps.serverUid !== undefined) bits.push(ps.serverUid === 0 ? 'root' : ps.serverUid === 2000 ? 'ADB' : 'uid ' + ps.serverUid);
      if (ps.mode) bits.push(ps.mode === 'direct' ? 'direct mode' : 'service mode');
      bits.push('Android SDK ' + (ps.sdk || '?'));
      PD.clear(info);
      info.appendChild(h('small', { text: bits.join(' · ') }));
      if (ps.bindError) info.appendChild(h('small', { class: 'act-bad', text: t('Last error') + ': ' + ps.bindError }));
    }

    function paint(p) {
      PD.clear(dyn);
      var badge = h('div', { class: 'act-badge ' + p.tone + (p.idx !== lastIdx && lastIdx >= 0 && p.idx > lastIdx ? ' pop' : ''), 'aria-hidden': 'true', text: p.tone === 'done' ? '✓' : p.tone === 'fail' ? '!' : p.tone === 'wait' ? '' : String(Math.min(p.idx + 1, 5)) });
      lastIdx = p.idx;
      var hero = h('div', { class: 'act-hero' }, badge,
        h('div', { class: 'act-h' }, h('b', { text: t(p.title) }), h('small', { text: t(p.lead) }), p.counter ? h('small', { class: 'act-cnt', text: p.counter }) : null));
      var bar = h('div', { class: 'act-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '5', 'aria-valuenow': String(Math.min(p.idx, 5)) });
      var lbl = h('div', { class: 'act-lbls' });
      LABELS.forEach(function (l, i) {
        var s = i < p.idx ? 'done' : i === p.idx ? (p.tone === 'done' ? 'done' : p.tone === 'fail' ? 'fail' : 'cur') : '';
        bar.appendChild(h('i', { class: 'act-seg ' + s }));
        lbl.appendChild(h('span', { class: s, text: t(l) }));
      });
      var card = null;
      if (p.steps || p.primary || p.detail) {
        var kids = [];
        if (p.detail) kids.push(h('div', { class: 'act-err', text: p.detail }));
        if (p.steps) kids.push(h('ol', { class: 'act-steps' + (p.plain ? ' plain' : '') }, p.steps.map(function (s) { return h('li', { text: t(s) }); })));
        if (p.primary) {
          var pb = h('button', { class: 'btn big' + (p.primary.soft ? '' : ' primary') + (busy === 'main' ? ' busy' : ''), disabled: !!busy, text: t(p.primary.label),
            onclick: function () { run('main', p.primary.fn); } });
          kids.push(pb);
        }
        if (p.alts) kids.push(h('div', { class: 'act-alt' }, p.alts.map(function (a) {
          return h('button', { class: 'btn sm' + (a.wide ? ' wide' : ''), disabled: !!busy, text: t(a.label), onclick: function () { run('alt', a.fn); } });
        })));
        card = h('div', { class: 'act-card' }, kids);
      }
      dyn.appendChild(hero); dyn.appendChild(bar); dyn.appendChild(lbl); if (card) dyn.appendChild(card);
      paintChecklist(p);
    }

    function tick(force) {
      if (!root.isConnected && closeFn) { return; }
      F.refresh();
      if (F.status.state === 'ready' && diag === null && !diagBusy) getDiag();
      var p = plan();
      if (p.key !== lastKey) { lastKey = p.key; keySince = Date.now(); }
      /* the permission prompt appears on its own, once per visit to this stage */
      if (p.key === 'allow' && !prompted && !busy) { prompted = true; N.async('freeformRequestPermissionAsync'); }
      if (p.key !== 'allow') prompted = false;
      var ps = F.status || {};
      var s = [p.key, p.tone, ps.bindError || '', Math.round((ps.bindMs || 0) / 1000), busy, restart, ps.shizukuVersion || '', ps.mode || '', ps.serverUid === undefined ? '' : ps.serverUid, diagBusy].join('|');
      if (force || s !== sig) { sig = s; paint(p); }
    }

    tick(true);
    poll = setInterval(function () { if (!root.isConnected) { clearInterval(poll); return; } tick(false); }, 600);
    var offHost = N.on('host', function (d) { if (d && d.state === 'resume') tick(true); });
    var offFf = N.on('freeform', function () { tick(false); });

    return PD.ui.dialog({
      title: t('Activate floating windows'), body: root, width: 520, enter: false,
      buttons: [{ label: t('Close'), value: 'close' }],
      onMount: function (box, finish) { closeFn = finish; box.classList.add('act-dlg'); }
    }).then(function () { clearInterval(poll); if (offHost) offHost(); if (offFf) offFf(); return F.ready() && F.enabled(); });
  };
})();
