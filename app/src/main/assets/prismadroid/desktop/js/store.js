/* PrismaDroid Store: offline signed Premium activation. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h;
  PD.apps.store = {
    id: 'store', name: 'Premium Access', icon: 'premium-access', hidden: true, size: [760, 540], min: [520, 400], multi: false,
    mount: function (win) {
      win.body.classList.add('pd-store');
      var status = h('div', { class: 'pd-store-status', text: 'Memeriksa lisensi…' });
      var device = h('code', { class: 'pd-store-device', text: '…' });
      var key = h('textarea', { class: 'input pd-store-key', placeholder: 'Tempel kunci aktivasi Premium di sini', rows: 3 });
      var msg = h('div', { class: 'pd-store-msg', text: '' });
      var activate = h('button', { class: 'btn primary', text: 'Aktifkan Premium', onclick: function () {
        msg.textContent = 'Memverifikasi kunci…';
        var r = PD.call('premiumActivate', key.value.trim());
        msg.textContent = r.ok ? 'Premium berhasil diaktifkan pada perangkat ini.' : (r.error || 'Aktivasi gagal.');
        if (r.ok) { status.textContent = 'PREMIUM AKTIF'; status.classList.add('premium'); key.value = ''; }
      }});
      var copy = h('button', { class: 'btn', text: 'Salin Device ID', onclick: function () {
        var v = device.textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { msg.textContent = 'Device ID disalin.'; }).catch(function () { msg.textContent = 'Salin Device ID secara manual.'; });
        else { key.value = v; msg.textContent = 'Pilih dan salin Device ID di atas.'; }
      }});
      var free = h('div', { class: 'pd-store-card' }, h('h3', { text: 'FREE' }), h('p', { text: 'Floating windows, personalisasi warna wallpaper, File Explorer, dukungan keyboard dan mouse, terminal dasar, pemutar musik, dan dukungan umum.' }));
      var premium = h('div', { class: 'pd-store-card featured' }, h('h3', { text: 'PREMIUM' }), h('div', { class: 'pd-store-price', text: 'Rp15.000 · sekali bayar' }), h('p', { text: 'Semua fitur Free, ekstraksi ZIP. Dukungan RAR dan unggah drag-and-drop ke situs web masih dalam tahap integrasi dan belum aktif pada build ini. Termasuk pembaruan Premium mendatang untuk versi produk ini.' }));
      var soon = h('div', { class: 'pd-store-soon' }, h('b', { text: 'Coming Soon' }), h('p', { text: 'VS Code Access · GitHub Access · Terminal Access lanjutan · Study Creator Access' }));
      win.body.appendChild(h('div', { class: 'pd-store-wrap app-scroll' }, h('div', { class: 'pd-store-hero' }, h('div', { class: 'pd-store-kicker', text: 'PRISMADROID PREMIUM' }), h('h2', { text: 'Premium Access' }), status), h('div', { class: 'pd-store-grid' }, free, premium), h('section', { class: 'pd-store-activation' }, h('h3', { text: 'Aktivasi Premium' }), h('p', { text: 'Kunci offline diterbitkan oleh Key Generator developer dan hanya berlaku untuk satu perangkat.' }), h('div', { class: 'pd-store-label', text: 'Device ID perangkat ini' }), device, copy, h('div', { class: 'pd-store-label', text: 'Kunci aktivasi' }), key, activate, msg), soon));
      var r = PD.call('premiumStatus');
      if (r.ok) { device.textContent = r.deviceId || 'Tidak tersedia'; status.textContent = r.premium ? 'PREMIUM AKTIF' : 'FREE · belum diaktifkan'; if (r.premium) status.classList.add('premium'); }
      else { status.textContent = 'Status lisensi tidak tersedia'; device.textContent = 'Tidak tersedia'; }
    }
  };
  PD.settingsPremiumMount = function (host) { PD.apps.store.mount({ body: host }); };
})();
