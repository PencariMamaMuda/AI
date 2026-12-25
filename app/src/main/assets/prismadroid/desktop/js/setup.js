/* PrismaDroid dex - first-time setup (15 screens incl. Desktop size, Windows 11 OOBE card layout). Runs only until setup.complete is stored. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, $ = PD.$, t = function (s) { return PD.t(s); };
  var setup = PD.setup = { _cleanups: [] };

  PD.i18nAdd && PD.i18nAdd({
    "Let's get started": 'Ayo mulai',
    'License agreement': 'Perjanjian lisensi', 'Please review the terms before you continue.': 'Tinjau ketentuan berikut sebelum melanjutkan.',
    'I accept the license terms': 'Saya menerima ketentuan lisensi', 'Accept the license terms to continue.': 'Terima ketentuan lisensi untuk melanjutkan.',
    'PrismaDroid dex is a desktop-style environment that runs inside an Android app. It is provided as is, without warranty of any kind.': 'PrismaDroid dex adalah lingkungan bergaya desktop yang berjalan di dalam aplikasi Android. Aplikasi ini disediakan apa adanya, tanpa jaminan apa pun.',
    'Your account, settings and files stay on this device. PrismaDroid dex does not send them anywhere.': 'Akun, pengaturan, dan file Anda tetap berada di perangkat ini. PrismaDroid dex tidak mengirimnya ke mana pun.',
    'PrismaDroid dex is an independent project. Windows is a trademark of Microsoft Corporation, and PrismaDroid dex is not affiliated with or endorsed by Microsoft.': 'PrismaDroid dex adalah proyek independen. Windows adalah merek dagang Microsoft Corporation, dan PrismaDroid dex tidak berafiliasi atau didukung oleh Microsoft.',
    'Android apps you open from here are governed by their own terms.': 'Aplikasi Android yang Anda buka dari sini tunduk pada ketentuannya masing-masing.',
    "You can remove all data at any time by clearing the app's storage in Android settings.": 'Anda dapat menghapus semua data kapan saja dengan mengosongkan penyimpanan aplikasi di pengaturan Android.',
    "Let's connect you to a network": 'Mari hubungkan Anda ke jaringan', 'PrismaDroid dex works offline. Only the browser needs a connection.': 'PrismaDroid dex bisa dipakai offline. Hanya peramban yang butuh koneksi.',
    'Connected': 'Terhubung', 'Not connected': 'Tidak terhubung', 'Wi-Fi': 'Wi-Fi', 'Mobile data': 'Data seluler', 'Ethernet': 'Ethernet', 'Open Wi-Fi settings': 'Buka pengaturan Wi-Fi',
    'Network status comes from Android and updates by itself.': 'Status jaringan berasal dari Android dan diperbarui otomatis.',
    'Just a moment': 'Sebentar ya', "We're setting things up for you": 'Kami sedang menyiapkan semuanya untuk Anda', 'Almost there': 'Hampir selesai', 'Welcome': 'Selamat datang'
  });
  PD.i18nAdd && PD.i18nAdd({
    'You can change all of this later in Settings.': 'Anda dapat mengubah semua ini nanti di Pengaturan.', 'Yes': 'Ya', 'No': 'Tidak', 'Accept': 'Terima', 'Default': 'Bawaan', 'Comfortable': 'Nyaman', 'Large': 'Besar', 'Larger': 'Lebih besar', 'Largest': 'Terbesar',
    'Choose your desktop size': 'Pilih ukuran desktop Anda', 'Fine tune': 'Atur halus', 'Desktop size': 'Ukuran desktop',
    'Like display scaling in Windows: a higher DPI makes everything on the desktop larger, a lower DPI fits more on screen. You can change it later in Settings > Display.': 'Seperti penskalaan layar di Windows: DPI lebih tinggi membuat semua di desktop lebih besar, DPI lebih rendah memuat lebih banyak di layar. Anda dapat mengubahnya nanti di Pengaturan > Tampilan.',
    'This screen resizes right away so you can see the result.': 'Layar ini langsung berubah ukuran agar Anda bisa melihat hasilnya.',
    'This might take a few minutes.': 'Ini mungkin memakan waktu beberapa menit.', "Don't close the app": 'Jangan tutup aplikasi',
    'Is this the right country or region?': 'Apakah ini negara atau wilayah yang benar?', 'Is this the right keyboard layout?': 'Apakah ini tata letak keyboard yang benar?',
    "Let's name your PC": 'Mari beri nama PC Anda', 'Set up a PIN': 'Siapkan PIN', 'Choose privacy settings for your device': 'Pilih pengaturan privasi untuk perangkat Anda',
    'Let\'s customize your experience': 'Mari sesuaikan pengalaman Anda', 'New PIN': 'PIN baru', 'Confirm PIN': 'Konfirmasi PIN'
  });
  var REGION = {
    'Indonesia': [true, 1], 'United States': [false, 0], 'United Kingdom': [true, 1], 'Australia': [false, 1], 'Canada': [false, 0],
    'Singapore': [false, 1], 'Malaysia': [false, 1], 'Philippines': [false, 0], 'India': [false, 0], 'Japan': [true, 0], 'South Korea': [true, 0],
    'Germany': [true, 1], 'France': [true, 1], 'Spain': [true, 1], 'Italy': [true, 1], 'Netherlands': [true, 1], 'Brazil': [true, 0], 'Mexico': [false, 0],
    'Saudi Arabia': [false, 0], 'Türkiye': [true, 1], 'United Arab Emirates': [true, 1], 'South Africa': [true, 1], 'Nigeria': [false, 1], 'Egypt': [false, 0]
  };
  /* ---- Windows 11 OOBE artwork: flat vector illustrations drawn for each screen (original artwork, no Microsoft assets) ---- */
  var FF = 'Segoe UI,Roboto,Arial,sans-serif';
  function ill(k, inner) {
    return ('<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
      '<linearGradient id="%ka" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3aa0ff"/><stop offset="1" stop-color="#2b4fd8"/></linearGradient>' +
      '<linearGradient id="%kb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ff0d8"/><stop offset="1" stop-color="#14b8a6"/></linearGradient>' +
      '<linearGradient id="%kc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a8cff"/><stop offset="1" stop-color="#4f46e5"/></linearGradient>' +
      '<filter id="%ks" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#1b2a55" flood-opacity=".2"/></filter></defs>' + inner + '</svg>').replace(/%k/g, k);
  }
  var ILL = {
    language: ill('il1', '<circle cx="108" cy="104" r="56" fill="url(#il1a)"/><g fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"><ellipse cx="108" cy="104" rx="24" ry="56"/><path d="M52 104h112M62 74h92M62 134h92"/></g>' +
      '<g filter="url(#il1s)"><rect x="136" y="26" width="80" height="48" rx="13" fill="#fff"/><path d="M150 74l-5 15 19-15z" fill="#fff"/></g><text x="176" y="60" font-size="25" font-weight="700" text-anchor="middle" fill="#2b4fd8" font-family="' + FF + '">A\u3042</text>' +
      '<g filter="url(#il1s)"><rect x="20" y="126" width="72" height="44" rx="13" fill="url(#il1b)"/><path d="M70 170l7 13-22-13z" fill="#14b8a6"/></g><text x="56" y="157" font-size="24" font-weight="700" text-anchor="middle" fill="#fff" font-family="' + FF + '">\u6587</text>'),
    dpi: ill('il2', '<g filter="url(#il2s)"><rect x="36" y="38" width="150" height="102" rx="9" fill="#1f2a44"/><rect x="43" y="45" width="136" height="88" rx="5" fill="url(#il2a)"/><path d="M96 140h30l6 22H90z" fill="#c9d3e6"/><rect x="78" y="160" width="66" height="7" rx="3.500" fill="#b3bfd6"/></g>' +
      '<rect x="56" y="58" width="58" height="40" rx="5" fill="#fff" fill-opacity=".93"/><rect x="62" y="65" width="30" height="5" rx="2.500" fill="#2b4fd8"/><rect x="62" y="75" width="44" height="4" rx="2" fill="#c3cde2"/><rect x="62" y="83" width="38" height="4" rx="2" fill="#c3cde2"/><rect x="48" y="119" width="130" height="9" rx="4" fill="#fff" fill-opacity=".6"/>' +
      '<g fill="none" stroke="url(#il2b)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M200 78V52h-26M200 52l-30 30"/><path d="M22 112v26h26M22 138l30-30"/></g>' +
      '<g filter="url(#il2s)"><rect x="150" y="150" width="74" height="30" rx="15" fill="#fff"/></g><text x="187" y="171" font-size="15" font-weight="700" text-anchor="middle" fill="#2b4fd8" font-family="' + FF + '">Aa</text>'),
    region: ill('il3', '<circle cx="104" cy="104" r="58" fill="url(#il3c)"/><path d="M62 82c14-14 34-10 42 2 6 10-4 20-14 20-14 0-8 16-20 14s-18-22-8-36zM116 112c12-6 26 0 30 12 3 10-8 22-20 20s-12-26-10-32z" fill="#3aa0ff"/><path d="M70 62c14-8 36-8 52 4" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none"/>' +
      '<g filter="url(#il3s)"><path d="M146 52l70-30-26 76-18-26z" fill="#fff"/><path d="M172 72l18-36-44 16z" fill="#dfe8ff"/></g>'),
    keyboard: ill('il4', '<g filter="url(#il4s)"><rect x="14" y="52" width="128" height="62" rx="9" fill="#fff"/></g><g fill="#dde4f2">' +
      '<rect x="22" y="60" width="16" height="11" rx="2.500"/><rect x="42" y="60" width="16" height="11" rx="2.500"/><rect x="62" y="60" width="16" height="11" rx="2.500"/><rect x="82" y="60" width="16" height="11" rx="2.500"/><rect x="102" y="60" width="16" height="11" rx="2.500"/>' +
      '<rect x="22" y="76" width="16" height="11" rx="2.500"/><rect x="42" y="76" width="16" height="11" rx="2.500"/><rect x="62" y="76" width="16" height="11" rx="2.500"/><rect x="82" y="76" width="16" height="11" rx="2.500"/><rect x="102" y="76" width="16" height="11" rx="2.500"/>' +
      '<rect x="30" y="92" width="80" height="11" rx="2.500"/></g>' +
      '<g filter="url(#il4s)"><rect x="104" y="96" width="82" height="86" rx="9" fill="#2b3040"/></g><g fill="#4a5168"><rect x="112" y="118" width="20" height="16" rx="3"/><rect x="136" y="118" width="20" height="16" rx="3"/><rect x="160" y="118" width="20" height="16" rx="3"/><rect x="112" y="140" width="20" height="16" rx="3"/><rect x="136" y="140" width="20" height="16" rx="3"/><rect x="160" y="140" width="20" height="16" rx="3"/></g><rect x="112" y="102" width="68" height="11" rx="3" fill="#1b1f2c"/>' +
      '<g filter="url(#il4s)"><rect x="178" y="56" width="46" height="66" rx="9" fill="url(#il4a)"/></g><rect x="186" y="66" width="30" height="8" rx="3" fill="#fff" fill-opacity=".6"/>'),
    license: ill('il5', '<g filter="url(#il5s)"><path d="M62 24h86l32 32v110a8 8 0 0 1-8 8H62a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#fff"/></g><path d="M148 24v24a8 8 0 0 0 8 8h24z" fill="#dbe4f6"/>' +
      '<g fill="#cfd8ea"><rect x="72" y="70" width="78" height="7" rx="3.500"/><rect x="72" y="88" width="96" height="7" rx="3.500"/><rect x="72" y="106" width="86" height="7" rx="3.500"/><rect x="72" y="124" width="60" height="7" rx="3.500"/></g><rect x="72" y="42" width="44" height="9" rx="4.500" fill="url(#il5a)"/>' +
      '<g filter="url(#il5s)"><path d="M168 104l32 12v28c0 18-14 30-32 36-18-6-32-18-32-36v-28z" fill="url(#il5b)"/></g><path d="M154 150l11 11 20-22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
    network: ill('il6', '<g filter="url(#il6s)"><rect x="52" y="30" width="136" height="136" rx="30" fill="url(#il6a)"/></g><g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"><path d="M82 90a54 54 0 0 1 76 0"/><path d="M96 108a34 34 0 0 1 48 0"/></g><circle cx="120" cy="130" r="8" fill="#fff"/>' +
      '<g filter="url(#il6s)"><circle cx="182" cy="154" r="22" fill="url(#il6b)"/></g><path d="M172 154l7 7 13-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
    device: ill('il7', '<g filter="url(#il7s)"><rect x="40" y="66" width="120" height="80" rx="8" fill="#e8edf7"/><rect x="47" y="73" width="106" height="66" rx="4" fill="#fff"/></g><path d="M26 146h148l-8 14a6 6 0 0 1-5 3H39a6 6 0 0 1-5-3z" fill="#c5cee0"/>' +
      '<rect x="56" y="84" width="56" height="8" rx="4" fill="#c9d4ea"/><rect x="56" y="100" width="84" height="6" rx="3" fill="#dde4f2"/><rect x="56" y="112" width="70" height="6" rx="3" fill="#dde4f2"/>' +
      '<g filter="url(#il7s)"><rect x="118" y="30" width="100" height="42" rx="21" fill="url(#il7c)"/></g><g fill="#fff"><circle cx="146" cy="51" r="6"/><circle cx="168" cy="51" r="6" fill-opacity=".8"/><circle cx="190" cy="51" r="6" fill-opacity=".6"/></g>' +
      '<g filter="url(#il7s)"><circle cx="44" cy="112" r="24" fill="url(#il7b)"/></g><circle cx="36" cy="106" r="3" fill="#0b4f46"/><circle cx="52" cy="106" r="3" fill="#0b4f46"/><path d="M33 118c6 8 16 8 22 0" fill="none" stroke="#0b4f46" stroke-width="3.500" stroke-linecap="round"/>'),
    account: ill('il8', '<circle cx="120" cy="100" r="66" fill="none" stroke="url(#il8c)" stroke-width="16"/><g filter="url(#il8s)"><circle cx="120" cy="100" r="52" fill="#fff"/></g><circle cx="120" cy="100" r="46" fill="#e3e6ee"/><circle cx="120" cy="88" r="17" fill="#fff" fill-opacity=".9"/><path d="M84 138c4-18 18-26 36-26s32 8 36 26a46 46 0 0 1-72 0z" fill="#fff" fill-opacity=".9"/>'),
    security: ill('il9', '<g filter="url(#il9s)"><rect x="74" y="44" width="110" height="130" rx="10" fill="#fff"/></g><g fill="#e4e9f4"><rect x="86" y="56" width="26" height="22" rx="3"/><rect x="118" y="56" width="26" height="22" rx="3"/><rect x="150" y="56" width="26" height="22" rx="3"/><rect x="86" y="84" width="26" height="22" rx="3"/><rect x="118" y="84" width="26" height="22" rx="3"/><rect x="150" y="84" width="26" height="22" rx="3"/></g>' +
      '<g fill="url(#il9a)"><circle cx="96" cy="140" r="6"/><circle cx="118" cy="140" r="6"/><circle cx="140" cy="140" r="6"/><circle cx="162" cy="140" r="6"/></g>' +
      '<g filter="url(#il9s)"><path d="M62 58l38 14v34c0 20-16 34-38 42-22-8-38-22-38-42V72z" fill="url(#il9c)"/></g><circle cx="56" cy="88" r="9" fill="#fff"/><path d="M62 94l16 16m-6-6l5-5" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' +
      '<g filter="url(#il9s)"><rect x="170" y="130" width="36" height="34" rx="9" fill="url(#il9b)"/></g><path d="M180 130v-8a8 8 0 0 1 16 0v8" fill="none" stroke="#14b8a6" stroke-width="5"/><circle cx="188" cy="147" r="4" fill="#fff"/>'),
    personalize: ill('il10', '<g filter="url(#il10s)"><rect x="18" y="52" width="86" height="64" rx="9" fill="#fff"/><rect x="28" y="62" width="40" height="30" rx="4" fill="#eaf0fb"/><rect x="28" y="98" width="60" height="6" rx="3" fill="#d3dcef"/></g>' +
      '<g filter="url(#il10s)"><rect x="76" y="86" width="86" height="64" rx="9" fill="#1f2433"/><rect x="86" y="96" width="40" height="30" rx="4" fill="#3b4258"/><rect x="86" y="132" width="60" height="6" rx="3" fill="#4d5570"/></g>' +
      '<g filter="url(#il10s)"><rect x="134" y="42" width="86" height="64" rx="9" fill="url(#il10a)"/><rect x="144" y="52" width="40" height="30" rx="4" fill="#fff" fill-opacity=".85"/><rect x="144" y="88" width="60" height="6" rx="3" fill="#fff" fill-opacity=".5"/></g>' +
      '<g filter="url(#il10s)"><circle cx="56" cy="152" r="9" fill="url(#il10b)"/><circle cx="176" cy="140" r="9" fill="url(#il10c)"/><circle cx="196" cy="162" r="9" fill="#ffb84d"/></g>'),
    background: ill('il11', '<g filter="url(#il11s)"><rect x="22" y="40" width="120" height="86" rx="10" fill="#fff"/><rect x="30" y="48" width="104" height="70" rx="6" fill="#cfe3ff"/><circle cx="106" cy="68" r="9" fill="#ffd36a"/><path d="M30 118l36-38 26 24 14-12 28 26z" fill="url(#il11a)"/></g>' +
      '<g filter="url(#il11s)"><rect x="108" y="86" width="110" height="80" rx="10" fill="#fff"/><rect x="116" y="94" width="94" height="64" rx="6" fill="#d8f6ef"/><circle cx="130" cy="110" r="7" fill="#fff"/><path d="M116 158l30-34 22 22 12-10 30 22z" fill="url(#il11b)"/></g>'),
    privacy: ill('il12', '<g filter="url(#il12s)"><rect x="74" y="34" width="132" height="92" rx="10" fill="#fff"/></g><g fill="#d6f5ee"><rect x="86" y="46" width="30" height="30" rx="6"/><rect x="122" y="46" width="30" height="30" rx="6"/><rect x="158" y="46" width="30" height="30" rx="6"/></g><g fill="#14b8a6"><circle cx="101" cy="61" r="7"/><circle cx="137" cy="61" r="7" fill-opacity=".7"/><circle cx="173" cy="61" r="7" fill-opacity=".5"/></g><g fill="#dfe5f2"><rect x="86" y="88" width="102" height="6" rx="3"/><rect x="86" y="102" width="70" height="6" rx="3"/></g>' +
      '<g filter="url(#il12s)"><path d="M62 90l38 14v38c0 22-16 36-38 44-22-8-38-22-38-44v-38z" fill="url(#il12a)"/></g><path d="M44 142l13 13 24-26" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g filter="url(#il12s)"><path d="M134 140h72a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10h-50l-14 12v-12h-8a10 10 0 0 1-10-10v-10a10 10 0 0 1 10-10z" fill="url(#il12b)"/></g>')
  };
  var S, idx = 0, root, body, btnNext, nav, screens, busy = false, bgEl, stageEl, progEl;

  function reset() {
    S = { lang: PD.get('lang', 'en'), region: '', keyboard: PD.KEYBOARDS[0], device: 'PRISMA-PC', fullName: '', username: '', password: '', password2: '',
      pin: '', pin2: '', theme: 'light', accent: '#0755F5', wallpaper: PD.pers.DEFAULT_WALLPAPER, recents: true, notifications: true, remember: true, touched: false, accepted: false, dpi: PD.dpi.get() };
    S.region = S.lang === 'id' ? 'Indonesia' : 'United States';
    var d = PD.call('getDeviceInfo');
    if (d.ok && d.model) S.device = ('PRISMA-' + String(d.model).replace(/[^A-Za-z0-9]/g, '').toUpperCase()).slice(0, 15);
    S.wallpaper = PD.pers.wallpaperMode();
  }
  function at(id) { for (var i = 0; i < screens.length; i++) if (screens[i].id === id) return i; return 0; }

  /* ---- small builders ------------------------------------------------------------------ */
  function optionList(items, current, onPick, extra) {
    var list = h('div', { class: 'oobe-list' + (extra ? ' ' + extra : '') });
    items.forEach(function (it) {
      var row = h('button', { class: 'oobe-opt' + (it.value === current ? ' on' : ''), 'data-v': it.value },
        h('span', { class: 'oobe-opt-t' }, h('b', { text: it.label }), it.sub ? h('small', { text: it.sub }) : null),
        h('span', { class: 'oobe-radio' }));
      row.addEventListener('click', function () {
        Array.prototype.forEach.call(list.children, function (c) { c.classList.remove('on'); });
        row.classList.add('on'); onPick(it.value);
      });
      list.appendChild(row);
    });
    return list;
  }
  function field(label, input, hint) {
    return h('div', { class: 'oobe-field' }, h('label', { text: label }), input, hint ? h('small', { class: 'hint', text: hint }) : null);
  }
  function secret(id, ph, get, set) {
    var inp = h('input', { class: 'input', type: 'password', id: id, placeholder: ph || '', autocomplete: 'new-password', value: get() });
    inp.addEventListener('input', function () { set(inp.value); clearErr(); });
    var eye = h('button', { class: 'ibtn eye', type: 'button', 'aria-label': 'Show or hide', html: PD.ic('eye') });
    eye.addEventListener('click', function () { var on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; eye.innerHTML = PD.ic(on ? 'eye-off' : 'eye'); });
    var w = h('div', { class: 'oobe-secret' }, inp, eye); w.inp = inp;
    return w;
  }
  var errEl;
  function clearErr() { if (errEl) errEl.textContent = ''; }
  function showErr(msg) { if (errEl) { errEl.textContent = msg; } }
  function strength(p) {
    var s = 0; if (p.length >= 6) s++; if (p.length >= 10) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
    return Math.min(s, 4);
  }

  /* ---- screens ------------------------------------------------------------------------- */
  screens = [
    { id: 'welcome', bare: true, render: function (b) {
      var greets = ['Hello', 'Halo', 'Hola', 'Bonjour', 'Hallo', 'Ciao', 'Olá', 'こんにちは', '안녕하세요', 'Merhaba', 'مرحبا'];
      var gi = 0, hello = h('div', { class: 'oobe-hello', text: greets[0], 'aria-hidden': 'true' });
      var timer = setInterval(function () {
        gi = (gi + 1) % greets.length;
        hello.classList.add('swap');
        setTimeout(function () { hello.textContent = greets[gi]; hello.classList.remove('swap'); }, 260);
      }, 2000);
      setup._cleanups.push(function () { clearInterval(timer); });
      b.appendChild(h('div', { class: 'oobe-welcome' }, PD.logo('oobe-logo'), hello,
        h('h1', { text: t('Welcome to PrismaDroid dex') }), h('p', { text: t('Your desktop experience starts here.') }),
        h('button', { class: 'btn primary xl', onclick: function () { go(1); } }, t("Let's get started"), h('span', { html: PD.ic('arrow-right') }))));
    } },
    { id: 'language', icon: 'globe', title: 'Choose your language', sub: 'This changes the language of the desktop.', render: function (b) {
      b.appendChild(optionList(PD.LANGS.map(function (l) { return { value: l.id, label: l.native, sub: l.name }; }), S.lang, function (v) {
        S.lang = v; PD.put('lang', v, true); PD.cfg.lang = v; PD.setLang(v);
        if (!S.touched) { S.region = v === 'id' ? 'Indonesia' : 'United States'; }
        renderFrame();
      }));
    } },
    { id: 'dpi', icon: 'desktop', title: 'Choose your desktop size', sub: 'Like display scaling in Windows: a higher DPI makes everything on the desktop larger, a lower DPI fits more on screen. You can change it later in Settings > Display.', render: function (b) {
      var subs = { 96: 'Default', 120: 'Comfortable', 144: 'Large', 168: 'Larger', 192: 'Largest' };
      var out = h('span', { class: 'ob-dpi-val', text: PD.dpi.label(S.dpi) }), list, sl;
      function syncList(v) { Array.prototype.forEach.call(list.children, function (c) { c.classList.toggle('on', +c.getAttribute('data-v') === v); }); }
      list = optionList(PD.dpi.presets.map(function (d) { return { value: d, label: PD.dpi.label(d), sub: t(subs[d] || '') }; }), S.dpi, function (v) {
        S.dpi = v; PD.dpi.set(v); sl.value = v; sl.paint(); out.textContent = PD.dpi.label(v);
      }, 'compact ob-dpi');
      sl = PD.ui.slider(PD.dpi.min, PD.dpi.max, S.dpi, function (v) { out.textContent = PD.dpi.label(v); }, function (v) {
        PD.dpi.set(v); S.dpi = PD.dpi.get(); out.textContent = PD.dpi.label(S.dpi); sl.value = S.dpi; sl.paint(); syncList(S.dpi);
      }, 4);
      b.appendChild(list);
      b.appendChild(h('div', { class: 'ob-dpi-fine' }, h('b', { text: t('Fine tune') }), h('div', { class: 'ob-dpi-row' }, sl, out)));
      b.appendChild(h('p', { class: 'oobe-note', text: t('This screen resizes right away so you can see the result.') }));
    } },
    { id: 'region', icon: 'flag', next: 'Yes', title: 'Select your region', sub: 'Sets the calendar week and the clock format.', render: function (b) {
      var search = h('input', { class: 'input', placeholder: t('Search'), 'aria-label': 'Search regions' });
      var holder = h('div', { class: 'oobe-scroll' });
      function draw() {
        var q = search.value.trim().toLowerCase(); PD.clear(holder);
        var items = PD.REGIONS.filter(function (r) { return !q || r.toLowerCase().indexOf(q) >= 0; }).map(function (r) { return { value: r, label: r }; });
        holder.appendChild(optionList(items, S.region, function (v) { S.region = v; S.touched = true; }, 'compact'));
        var on = holder.querySelector('.on'); if (on && !q) setTimeout(function () { on.scrollIntoView({ block: 'center' }); }, 0);
      }
      search.addEventListener('input', draw); b.appendChild(search); b.appendChild(holder); draw();
    } },
    { id: 'keyboard', icon: 'keyboard', next: 'Yes', title: 'Choose a keyboard layout', sub: 'Saved as a preference for hardware keyboards.', render: function (b) {
      b.appendChild(h('div', { class: 'oobe-scroll' }, optionList(PD.KEYBOARDS.map(function (k) { return { value: k, label: k }; }), S.keyboard, function (v) { S.keyboard = v; }, 'compact')));
      b.appendChild(h('p', { class: 'oobe-note', text: 'The on-screen keyboard is provided by Android. You can change it in Android settings at any time.' }));
    } },
    { id: 'license', icon: 'file', title: 'License agreement', sub: 'Please review the terms before you continue.', render: function (b) {
      var paras = ['PrismaDroid dex is a desktop-style environment that runs inside an Android app. It is provided as is, without warranty of any kind.',
        'Your account, settings and files stay on this device. PrismaDroid dex does not send them anywhere.',
        'PrismaDroid dex is an independent project. Windows is a trademark of Microsoft Corporation, and PrismaDroid dex is not affiliated with or endorsed by Microsoft.',
        'Android apps you open from here are governed by their own terms.',
        "You can remove all data at any time by clearing the app's storage in Android settings."];
      var box = h('div', { class: 'oobe-license', tabindex: '0' }, h('h3', { text: 'PrismaDroid dex' }));
      paras.forEach(function (p, i) { box.appendChild(h('p', null, h('b', { text: (i + 1) + '. ' }), t(p))); });
      b.appendChild(box);
      b.appendChild(h('div', { class: 'oobe-card oobe-accept' }, h('div', { class: 'oobe-toggle' }, h('div', { class: 'grow' }, h('b', { text: t('I accept the license terms') })),
        PD.ui.toggle(S.accepted, function (v) { S.accepted = v; clearErr(); }))));
    }, validate: function () { if (!S.accepted) return 'Accept the license terms to continue.'; } },
    { id: 'network', icon: 'wifi', title: "Let's connect you to a network", sub: 'PrismaDroid dex works offline. Only the browser needs a connection.', skip: true, render: function (b) {
      var ic = h('span', { class: 'net-ic' }), name = h('b'), sub = h('small');
      function paint() {
        var r = PD.call('getStatus'), n = r && r.ok && r.network ? r.network : { connected: false, type: 'none' };
        var kind = n.type === 'wifi' ? t('Wi-Fi') : n.type === 'cellular' ? t('Mobile data') : n.type === 'ethernet' ? t('Ethernet') : '';
        ic.innerHTML = PD.ic(n.connected ? (n.type === 'wifi' ? 'wifi' : 'network') : 'wifi-off');
        ic.className = 'net-ic' + (n.connected ? ' ok' : '');
        name.textContent = n.connected ? t('Connected') : t('Not connected');
        sub.textContent = n.connected ? kind : '';
      }
      paint();
      var timer = setInterval(paint, 2000);
      setup._cleanups.push(function () { clearInterval(timer); });
      b.appendChild(h('div', { class: 'oobe-card net-card' }, h('div', { class: 'oobe-toggle' }, ic, h('div', { class: 'grow' }, name, sub),
        h('button', { class: 'btn', onclick: function () { var r = PD.call('openAndroidSettings', 'wifi'); if (!r.ok) showErr(r.error || 'Could not open Android settings.'); } }, t('Open Wi-Fi settings')))));
      b.appendChild(h('p', { class: 'oobe-note', text: t('Network status comes from Android and updates by itself.') }));
    } },
    { id: 'device', icon: 'desktop', title: 'Name your device', sub: 'This is how your desktop appears in About and Properties.', render: function (b) {
      var inp = h('input', { class: 'input', value: S.device, maxlength: 15, 'aria-label': 'Device name', autocapitalize: 'characters' });
      inp.addEventListener('input', function () { S.device = inp.value; clearErr(); });
      b.appendChild(field(t('Name your device'), inp, 'Up to 15 letters, numbers or dashes.'));
    }, validate: function () {
      if (!/^[A-Za-z0-9-]{1,15}$/.test(S.device)) return 'Use 1 to 15 letters, numbers or dashes.';
    } },
    { id: 'account', icon: 'user', title: 'Create your local account', sub: 'Your account stays on this device. Passwords are never stored in plain text.', render: function (b) {
      var name = h('input', { class: 'input', value: S.fullName, maxlength: 60, placeholder: t('Full name'), autocomplete: 'name', 'aria-label': t('Full name') });
      var user = h('input', { class: 'input', value: S.username, maxlength: 24, placeholder: t('Username'), autocapitalize: 'none', autocomplete: 'username', 'aria-label': t('Username') });
      name.addEventListener('input', function () {
        S.fullName = name.value; clearErr();
        if (!S.userEdited) { S.username = name.value.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24); user.value = S.username; }
      });
      user.addEventListener('input', function () { S.userEdited = true; S.username = user.value; clearErr(); });
      var p1 = secret('p1', '', function () { return S.password; }, function (v) { S.password = v; meter(); });
      var p2 = secret('p2', '', function () { return S.password2; }, function (v) { S.password2 = v; });
      var bar = h('div', { class: 'meter' }, h('i'), h('i'), h('i'), h('i')), mt = h('small', { class: 'hint' });
      function meter() {
        var s = strength(S.password); Array.prototype.forEach.call(bar.children, function (c, i) { c.className = i < s ? 'on s' + s : ''; });
        mt.textContent = S.password ? ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][s] : '';
      }
      b.appendChild(h('div', { class: 'oobe-grid2' }, field(t('Full name'), name), field(t('Username'), user)));
      b.appendChild(h('div', { class: 'oobe-grid2' }, field(t('Password'), p1, null), field(t('Confirm password'), p2)));
      b.appendChild(h('div', { class: 'meter-row' }, bar, mt));
      meter();
    }, validate: function () {
      if (!S.fullName.trim()) return 'Enter your full name.';
      if (!/^[A-Za-z0-9_.\-]{2,24}$/.test(S.username)) return 'Username must be 2-24 characters: letters, numbers, dot, dash or underscore.';
      if (S.password.length < 4) return 'Password must be at least 4 characters.';
      if (S.password !== S.password2) return 'The passwords do not match.';
    } },
    { id: 'security', icon: 'lock', next: 'OK', title: 'Secure your desktop', sub: 'A PIN lets you unlock quickly. It is optional.', skip: true, render: function (b) {
      var p1 = secret('pin1', '', function () { return S.pin; }, function (v) { S.pin = v.replace(/\D/g, '').slice(0, 8); });
      var p2 = secret('pin2', '', function () { return S.pin2; }, function (v) { S.pin2 = v.replace(/\D/g, '').slice(0, 8); });
      [p1.inp, p2.inp].forEach(function (i) { i.setAttribute('inputmode', 'numeric'); i.setAttribute('maxlength', '8'); i.setAttribute('autocomplete', 'off'); });
      b.appendChild(h('div', { class: 'ob-stack' }, field(t('New PIN'), p1, '4 to 8 digits'), field(t('Confirm PIN'), p2)));
      b.appendChild(h('p', { class: 'oobe-note', text: 'After five wrong attempts the desktop makes you wait before trying again.' }));
    }, validate: function () {
      if (!S.pin && !S.pin2) return;
      if (!/^\d{4,8}$/.test(S.pin)) return 'PIN must be 4 to 8 digits.';
      if (S.pin !== S.pin2) return 'The PINs do not match.';
    }, onSkip: function () { S.pin = ''; S.pin2 = ''; } },
    { id: 'personalize', icon: 'sliders', title: 'Make it yours', sub: 'You can change all of this later in Settings.', render: function (b) {
      var themes = [{ id: 'light', n: t('Light') }, { id: 'dark', n: t('Dark') }, { id: 'prisma', n: t('Prisma Blue') }];
      var row = h('div', { class: 'theme-row' });
      themes.forEach(function (th) {
        var c = h('button', { class: 'theme-card' + (S.theme === th.id ? ' on' : ''), 'data-theme-prev': th.id },
          h('span', { class: 'theme-prev' }, h('i', { class: 'tp-win' }), h('i', { class: 'tp-bar' })), h('span', { class: 'theme-name', text: th.n }));
        c.addEventListener('click', function () {
          S.theme = th.id; PD.cfg.theme = th.id; PD.pers.applyTheme();
          Array.prototype.forEach.call(row.children, function (x) { x.classList.remove('on'); }); c.classList.add('on');
        });
        row.appendChild(c);
      });
      var sw = h('div', { class: 'swatches' });
      PD.pers.ACCENTS.forEach(function (a) {
        var s = h('button', { class: 'swatch' + (S.accent === a ? ' on' : ''), style: 'background:' + a, 'aria-label': 'Accent ' + a });
        s.addEventListener('click', function () {
          S.accent = a; PD.cfg.accent = a; PD.pers.applyTheme();
          Array.prototype.forEach.call(sw.children, function (x) { x.classList.remove('on'); }); s.classList.add('on');
        });
        sw.appendChild(s);
      });
      b.appendChild(row); b.appendChild(h('div', { class: 'oobe-sub', text: t('Accent colour') })); b.appendChild(sw);
    } },
    { id: 'background', icon: 'image', title: 'Choose your background', sub: 'Pick a wallpaper, one of your own pictures or an MP4 video. You can change it later in Settings.', render: function (b) {
      var preview = h('div', { class: 'wp-bg oobe-preview' }, h('div', { class: 'op-win' }, h('i'), h('b')), h('div', { class: 'op-task' }, h('i'), h('i'), h('i'), h('i')));
      var grid = h('div', { class: 'oobe-walls' });
      var note = h('div', { class: 'oobe-wnote' });
      function choose(v) {
        S.wallpaper = v; PD.cfg.wallpaper = v; PD.pers.applyWallpaper(); paint(); clearErr();
      }
      function tile(id, label, css, cls, extra) {
        var t1 = h('button', { class: 'oobe-wall' + (cls ? ' ' + cls : '') + (S.wallpaper === id ? ' on' : ''), title: label, 'aria-label': label, style: css, onclick: function () { choose(id); } }, extra || null);
        return t1;
      }
      function paint() {
        PD.clear(grid);
        PD.pers.WALLPAPERS.forEach(function (w) { grid.appendChild(tile(w.id, w.name, 'background-image:url("' + PD.pers.wallpaperFile(w.id) + '")')); });
        if (PD.wallpaperData) grid.appendChild(tile('user', t('My picture'), 'background-image:url("' + PD.wallpaperData + '")', 'own'));
        if (PD.pers.videoReady()) {
          var vp = PD.wallpaperVideo.poster;
          grid.appendChild(tile('video', t('My video'), vp ? 'background-image:url("' + vp + '")' : 'background-color:#101B32', 'own', h('i', { class: 'ow-play', html: PD.ic('play') })));
        }
        note.textContent = S.wallpaper === 'video' && PD.pers.videoReady() ? PD.wallpaperVideo.name + ' - ' + PD.fmt.bytes(PD.wallpaperVideo.size) : '';
      }
      function setBusy(on, msg) { picBtn.disabled = vidBtn.disabled = on; if (on) { clearErr(); note.textContent = msg || ''; } }
      var picBtn = h('button', { class: 'btn', onclick: function () {
        setBusy(true, t('Opening the picture picker...'));
        PD.acall('pickWallpaper').then(function (r) {
          if (!r.ok) { setBusy(false); paint(); if (!/cancel/i.test(r.error || '')) showErr(r.error); return; }
          return PD.pers.loadImagesAsync(true).then(function () {
            PD.cfg.wallpaper_ts = String(Date.now()); choose('user'); setBusy(false);
          });
        }).catch(function (e) { setBusy(false); showErr(e && e.message || 'Could not load that picture.'); });
      } }, h('span', { html: PD.ic('image') }), t('Custom picture...'));
      var vidBtn = h('button', { class: 'btn', onclick: function () {
        setBusy(true, t('Checking your video...'));
        PD.pers.pickVideo().then(function (r) {
          setBusy(false);
          if (!r.ok) { paint(); if (!r.cancelled) showErr(t(r.error || 'Could not use that video.')); return; }
          PD.cfg.wallpaper_video_ts = String(Date.now()); choose('video');
        });
      } }, h('span', { html: PD.ic('video') }), t('Custom MP4 video...'));
      b.appendChild(h('div', { class: 'oobe-bggrid' },
        h('div', { class: 'oobe-bgprev' }, preview, note),
        h('div', { class: 'oobe-bgopts' }, grid, h('div', { class: 'oobe-bgbtns' }, picBtn, vidBtn))));
      paint();
    } },
    { id: 'privacy', icon: 'shield', next: 'Accept', title: 'Your privacy', sub: 'Everything stays on this device. Nothing is sent anywhere.', render: function (b) {
      function row(title, desc, key) {
        var lab = h('span', { class: 'ob-yn', text: t(S[key] ? 'Yes' : 'No') });
        return h('div', { class: 'ob-priv-row' }, h('b', { text: t(title) }), h('small', { text: t(desc) }),
          h('div', { class: 'ob-priv-sw' }, PD.ui.toggle(S[key], function (v) { S[key] = v; lab.textContent = t(v ? 'Yes' : 'No'); }), lab));
      }
      b.appendChild(h('div', { class: 'ob-priv' },
        row('Recent apps and files', 'Show what you opened recently in the Start menu.', 'recents'),
        row('Desktop notifications', 'Show banners for timers, alarms and system messages.', 'notifications'),
        row('Remember window positions', 'Reopen apps where you left them.', 'remember')));
      b.appendChild(h('p', { class: 'oobe-note', text: 'PrismaDroid dex has no accounts in the cloud, no advertising and no analytics.' }));
    } },
    { id: 'preparing', bare: true, render: function (b) { prepare(b); } },
    { id: 'done', bare: true, render: function (b) {
      b.appendChild(h('div', { class: 'oobe-welcome done' }, PD.logo('oobe-logo'),
        h('h1', { text: t('Everything is ready.') }), h('p', { text: t('Hi') + ' ' + (S.fullName.trim().split(/\s+/)[0] || '') + ', ' + t('your desktop is set up.') }),
        h('button', { class: 'btn primary xl', onclick: function () { enter(); } }, t('Enter Desktop'), h('span', { html: PD.ic('arrow-right') }))));
    } }
  ];

  /* ---- preparing: persist preferences, create the account (PBKDF2 happens natively) ------------ */
  function prepare(b) {
    var steps = [
      { label: 'Saving your preferences', run: savePrefs },
      { label: 'Creating your local account', run: createAccount },
      { label: 'Applying your theme', run: function () { PD.loadConfig(); PD.pers.apply(); return true; } },
      { label: 'Finishing up', run: function () { var r = PD.call('completeSetup'); return r.ok ? true : r.error; } }
    ];
    var list = h('ul', { class: 'prep-list' });
    steps.forEach(function (s) { s.el = h('li', null, h('span', { class: 'prep-ic' }), h('span', { text: t(s.label) })); list.appendChild(s.el); });
    var hl = h('h1', { text: t('Just a moment') });
    var heads = ['Just a moment', "We're setting things up for you", "We're setting things up for you", 'Almost there'];
    b.appendChild(h('div', { class: 'oobe-prep' }, h('div', { class: 'boot-spin' }, h('i'), h('i'), h('i'), h('i'), h('i')), hl, h('p', { class: 'prep-sub', text: t("Don't close the app") }), list));
    var chain = Promise.resolve();
    steps.forEach(function (s) {
      chain = chain.then(function () {
        s.el.className = 'doing';
        hl.textContent = t(heads[steps.indexOf(s)] || heads[0]);
        return new Promise(function (res) { setTimeout(res, 260); }).then(function () {
          return s.run();
        }).then(function (out) {
          if (out !== true) throw new Error(out || 'Setup failed.');
          s.el.className = 'done';
        });
      });
    });
    chain.then(function () { setTimeout(function () { go(at('done')); }, 500); }).catch(function (e) {
      if (/already exists/i.test(e.message) && PD.call('getUser').ok) {
        // account from an interrupted earlier attempt: finish setup and sign in with it
        PD.call('completeSetup'); PD.loadConfig();
        PD.ui.alert('An account already exists on this device. Sign in with it to continue.').then(function () { PD.login.show(); });
        return;
      }
      PD.ui.alert(e.message, 'Setup could not finish').then(function () { go(at('account')); setTimeout(function () { showErr(e.message); }, 80); });
    });
  }
  function savePrefs() {
    var r = REGION[S.region] || [false, 0];
    var vals = { lang: S.lang, region: S.region, keyboard: S.keyboard, device_name: S.device, clock24: r[0] ? '1' : '0', week_start: String(r[1]),
      theme: S.theme, accent: S.accent, privacy_recents: S.recents ? '1' : '0', notifications_on: S.notifications ? '1' : '0', remember_windows: S.remember ? '1' : '0' };
    var res = PD.call('setSettings', JSON.stringify(Object.keys(vals).reduce(function (o, k) {
      if (k === 'theme' || k === 'accent') return o; o[k] = vals[k]; return o;
    }, {})));
    if (!res.ok) return res.error;
    PD.dpi.set(S.dpi);
    PD.put('theme', S.theme); PD.put('accent', S.accent);
    PD.put('wallpaper', S.wallpaper === 'video' && !PD.pers.videoReady() ? PD.pers.DEFAULT_WALLPAPER : S.wallpaper === 'user' && !PD.wallpaperData ? PD.pers.DEFAULT_WALLPAPER : S.wallpaper);
    if (!PD.cfg.wallpaper_fit) PD.put('wallpaper_fit', 'cover');
    Object.keys(vals).forEach(function (k) { PD.cfg[k] = vals[k]; });
    return true;
  }
  function createAccount() {
    // Account creation hashes the password and optional PIN; keep the OOBE animation responsive.
    return PD.acall('createUserAsync', JSON.stringify({ fullName: S.fullName.trim(), username: S.username, password: S.password, pin: S.pin }))
      .then(function (r) {
        if (!r || !r.ok) return (r && r.error) || 'Could not create the local account.';
        S.password = ''; S.password2 = ''; S.pin = ''; S.pin2 = '';
        return true;
      });
  }
  function enter() {
    root.classList.add('leaving');
    PD.bootScreen(null, 1300).then(function () { PD.session.start(); root.classList.remove('leaving'); });
  }

  /* ---- frame / navigation (Windows 11 OOBE layout: title on the left, content and Next on the right) ------------------ */
  function buildShell() {
    PD.clear(root);
    root.className = 'stage oobe';
    bgEl = h('div', { class: 'wp-bg oobe-bg' });
    stageEl = h('div', { class: 'oobe-stage' });
    root.appendChild(bgEl); root.appendChild(h('div', { class: 'oobe-veil' })); root.appendChild(stageEl);
    PD.pers.applyWallpaper();      // the background (and a video wallpaper) stays alive between screens
  }
  function stepInfo() {
    var n = 0, cur = 0;
    screens.forEach(function (sc, i) { if (!sc.bare) { n++; if (i <= idx) cur = n; } });
    return { n: n, cur: cur };
  }
  /* the stage is scaled by the Desktop size (DPI), so narrowness is judged on the stage, not on the screen */
  function fit() { if (root) root.classList.toggle('ob-narrow', PD.stageSize().w < 760); }
  PD.on('resize', fit);
  function renderFrame() {
    var sc = screens[idx];
    root.className = 'stage oobe' + (sc.bare ? ' bare' : '') + ' s-' + sc.id;
    PD.clear(stageEl);
    errEl = h('div', { class: 'oobe-err', role: 'alert' });
    body = h('div', { class: 'oobe-body' });
    if (sc.bare) {
      stageEl.appendChild(h('div', { class: 'oobe-bare enter' }, body));
      sc.render(body);
      PD.pers.applyWallpaper();
      return;
    }
    var info = stepInfo();
    progEl = h('div', { class: 'oobe-progress' }, h('i', { style: 'width:' + Math.round(info.cur / info.n * 100) + '%' }));
    var back = idx > 1 ? h('button', { class: 'ob-back', 'aria-label': t('Back'), title: t('Back'), onclick: function () { go(idx - 1); }, html: PD.ic('arrow-left') }) : null;
    var skip = sc.skip ? h('button', { class: 'btn', onclick: function () { if (sc.onSkip) sc.onSkip(); go(idx + 1); } }, t('Skip for now')) : null;
    btnNext = h('button', { class: 'btn primary', onclick: next }, t(sc.next || 'Next'));
    nav = h('div', { class: 'oobe-nav' }, errEl, skip, btnNext);
    var inner = h('div', { class: 'oobe-inner' });
    body.appendChild(inner);
    var pane = h('div', { class: 'ob-pane' }, h('div', { class: 'ob-head' }, h('h2', { class: 'ob-title', text: t(sc.title) }), h('p', { class: 'ob-desc', text: t(sc.sub) })), body, nav);
    var card = h('div', { class: 'ob-card enter' }, back, h('div', { class: 'ob-art', html: ILL[sc.id] || ILL.language }), pane);
    var tray = h('div', { class: 'ob-tray' }, h('span', null, h('i', { html: PD.ic('globe') }), (S.lang || 'en').toUpperCase()),
      h('span', null, h('i', { html: PD.ic('keyboard') }), S.keyboard), h('em', { text: info.cur + ' / ' + info.n }));
    stageEl.appendChild(progEl); stageEl.appendChild(card); stageEl.appendChild(tray);
    sc.render(inner);
    PD.pers.applyWallpaper();
    fit();
    var first = inner.querySelector('input:not([type=range])'); if (first && !PD.isTouch) first.focus();
  }
  function go(i) {
    if (busy) return;
    setup._cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) { /* ignore */ } });
    idx = PD.clamp(i, 0, screens.length - 1);
    renderFrame();
  }
  function next() {
    var sc = screens[idx], msg = sc.validate && sc.validate();
    if (msg) { showErr(t(msg)); return; }
    go(idx + 1);
  }
  setup.back = function () {
    var sc = screens[idx];
    if (idx > 1 && idx < at('preparing') && !sc.bare) { go(idx - 1); return true; }
    return true;
  };
  document.addEventListener('keydown', function (e) {
    if (PD.stage !== 'setup' || e.key !== 'Enter') return;
    var sc = screens[idx];
    if (!sc.bare && e.target.tagName !== 'BUTTON') { e.preventDefault(); next(); }
  });

  setup.start = function () {
    root = $('#stage-setup'); reset(); idx = 0;
    PD.setLang(S.lang);
    PD.showStage('setup');
    buildShell();
    renderFrame();
  };
})();
