/* PrismaDroid dex - Quick Settings and Notification centre (with calendar). Android-backed controls are labelled. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var fly = PD.fly;
  var openAndroid = function (panel, label) {
    var r = PD.call('openAndroidSettings', panel);
    if (!r.ok) PD.fail(r); else PD.ui.toast('Opening Android ' + label + '…');
  };

  /* ---- Quick Settings -------------------------------------------------------------------- */
  fly.builders.qs = function (el) {
    PD.clear(el); el.classList.add('qs');
    var st = PD.status, bt = PD.call('getBluetooth'), br = PD.call('getBrightness'), vol = PD.call('getVolume');
    if (vol.ok) { PD.status.volume = { percent: vol.percent }; }
    var tiles = [];

    function tile(o) {
      var b = h('button', { class: 'qs-tile' + (o.on ? ' on' : ''), title: o.tip || '' },
        h('span', { class: 'qs-ti', html: PD.ic(o.icon) }),
        h('span', { class: 'qs-tt' }, h('span', { class: 'qs-tl', text: o.label }), h('span', { class: 'qs-ts', text: o.sub })));
      b.addEventListener('click', o.click);
      tiles.push(b);
      return b;
    }

    var net = st.network || {};
    var grid = h('div', { class: 'qs-grid' },
      tile({ icon: PD.wifiIcon(), label: t('Wi-Fi'), on: net.connected && net.type === 'wifi', sub: net.connected ? (net.type === 'wifi' ? 'Connected' : (net.type === 'cellular' ? 'Mobile data' : 'Connected')) : 'Not connected', tip: 'Android: opens the Wi-Fi panel',
        click: function () { fly.close(); openAndroid('wifi', 'Wi-Fi panel'); } }),
      tile({ icon: 'bluetooth', label: t('Bluetooth'), on: bt.ok && bt.enabled === true, sub: !bt.ok || !bt.supported ? 'Not available' : (bt.enabled === true ? 'On' : bt.enabled === false ? 'Off' : 'Open settings'), tip: 'Android: opens Bluetooth settings',
        click: function () { fly.close(); openAndroid('bluetooth', 'Bluetooth settings'); } }),
      tile({ icon: 'airplane', label: t('Airplane mode'), on: false, sub: 'Android settings', tip: 'Android does not let apps switch airplane mode, so this opens Android settings',
        click: function () { fly.close(); openAndroid('airplane', 'airplane mode settings'); } }),
      tile({ icon: 'windows', label: t('Floating windows'), on: !!(PD.freeform && PD.freeform.enabled() && PD.freeform.ready()), sub: PD.freeform && PD.freeform.ready() ? (PD.freeform.enabled() ? 'On' : 'Off') : 'Set up', tip: 'Open Android apps in floating windows (needs Shizuku)',
        click: function () { var F = PD.freeform; fly.close(); if (F && F.ready()) { PD.put('freeform_enabled', !F.enabled()); fly.open('qs'); } else if (F) F.activate(); } }),
      tile({ icon: 'mouse', label: t('Touchpad'), on: !!(PD.touchpad && PD.touchpad.enabled()), sub: PD.touchpad && PD.touchpad.enabled() ? 'On' : 'Off', tip: 'A pointer and touchpad for phones without a mouse',
        click: function () { PD.touchpad.toggle(); fly.close(); fly.open('qs'); } }),
      tile({ icon: 'moon', label: t('Dark mode'), on: PD.get('theme', 'light') !== 'light', sub: 'Desktop only', tip: 'Changes the PrismaDroid dex theme only',
        click: function () { PD.put('theme', PD.get('theme', 'light') === 'light' ? 'dark' : 'light'); fly.close(); fly.open('qs'); } }),
      tile({ icon: 'bell', label: t('Notifications'), on: PD.getBool('notifications_on', true), sub: PD.getBool('notifications_on', true) ? 'Desktop on' : 'Desktop off', tip: 'Turns desktop notification banners on or off',
        click: function () { PD.put('notifications_on', !PD.getBool('notifications_on', true)); fly.close(); fly.open('qs'); } }),
      tile({ icon: st.battery && st.battery.charging ? 'battery-charging' : 'battery', label: t('Battery'), on: st.battery && st.battery.charging,
        sub: (st.battery && st.battery.percent >= 0 ? st.battery.percent + '%' : '—') + (st.battery && st.battery.charging ? ' · Charging' : ''), tip: 'Android: opens battery usage',
        click: function () { fly.close(); openAndroid('battery', 'battery settings'); } })
    );

    var brightVal = br.ok ? br.percent : 60;
    var bSlider = PD.ui.slider(5, 100, brightVal, function (v) { PD.call('setBrightness', v); });
    var vSlider = PD.ui.slider(0, 100, vol.ok ? vol.percent : 50, function (v) {
      PD.call('setVolume', v); PD.status.volume = { percent: v };
      vIcon.innerHTML = PD.ic(v === 0 ? 'volume-mute' : 'volume');
      PD.emit('status', PD.status);
    });
    var vIcon = h('button', { class: 'ibtn', 'aria-label': 'Mute', html: PD.ic(vol.ok && vol.percent === 0 ? 'volume-mute' : 'volume'), onclick: function () {
      var nv = +vSlider.value === 0 ? 40 : 0; vSlider.value = nv; vSlider.paint(); PD.call('setVolume', nv); vIcon.innerHTML = PD.ic(nv === 0 ? 'volume-mute' : 'volume');
      PD.status.volume = { percent: nv }; PD.emit('status', PD.status);
    } });
    var sliders = h('div', { class: 'qs-sliders' },
      h('div', { class: 'qs-srow' }, h('span', { class: 'qs-sic', html: PD.ic('sun') }), bSlider, h('span', { class: 'qs-sl', text: 'App', title: 'Brightness applies while PrismaDroid dex is open' })),
      h('div', { class: 'qs-srow' }, vIcon, vSlider, h('span', { class: 'qs-sl', text: 'Android', title: 'Android media volume' })));

    var foot = h('div', { class: 'qs-foot' },
      h('span', { class: 'qs-fb', html: PD.ic(st.battery && st.battery.charging ? 'battery-charging' : 'battery') }),
      h('span', { text: (st.battery && st.battery.percent >= 0 ? st.battery.percent + '%' : '—') + (st.battery && st.battery.charging ? ' charging' : '') }),
      h('div', { class: 'grow' }),
      h('button', { class: 'ibtn', title: t('Settings'), 'aria-label': 'Settings', html: PD.ic('settings'), onclick: function () { fly.close(); PD.wm.open('settings'); } }));

    el.appendChild(h('div', { class: 'qs-head' }, h('span', { text: t('Quick Settings') })));
    el.appendChild(grid); el.appendChild(sliders);
    el.appendChild(h('div', { class: 'qs-note', text: 'Tiles marked Android open Android’s own screens. Desktop tiles only change PrismaDroid dex.' }));
    el.appendChild(foot);
  };

  /* ---- Notification centre --------------------------------------------------------------- */
  var calState = { y: 0, m: 0 };
  function miniCal(host) {
    PD.clear(host);
    var now = new Date(), y = calState.y, m = calState.m;
    var first = new Date(y, m, 1), ws = PD.getNum('week_start', 0);
    var lead = (first.getDay() - ws + 7) % 7, days = new Date(y, m + 1, 0).getDate();
    var title = first.toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, { month: 'long', year: 'numeric' });
    var head = h('div', { class: 'mc-head' }, h('span', { class: 'mc-title', text: title }), h('div', { class: 'grow' }),
      h('button', { class: 'ibtn', 'aria-label': 'Previous month', html: PD.ic('chevron-up'), onclick: function () { shift(-1); } }),
      h('button', { class: 'ibtn', 'aria-label': 'Next month', html: PD.ic('chevron-down'), onclick: function () { shift(1); } }));
    var grid = h('div', { class: 'mc-grid' });
    for (var i = 0; i < 7; i++) {
      var dn = new Date(2023, 0, 1 + ((i + ws) % 7));
      grid.appendChild(h('span', { class: 'mc-dow', text: dn.toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, { weekday: 'narrow' }) }));
    }
    for (var c = 0; c < lead; c++) grid.appendChild(h('span'));
    for (var d = 1; d <= days; d++) {
      (function (day) {
        var today = day === now.getDate() && m === now.getMonth() && y === now.getFullYear();
        grid.appendChild(h('button', { class: 'mc-day' + (today ? ' today' : ''), text: day, onclick: function () {
          fly.close(); PD.wm.open('calendar', { date: y + '-' + PD.pad(m + 1) + '-' + PD.pad(day) });
        } }));
      })(d);
    }
    host.appendChild(head); host.appendChild(grid);
    function shift(n) { var d0 = new Date(y, m + n, 1); calState.y = d0.getFullYear(); calState.m = d0.getMonth(); miniCal(host); }
  }

  fly.builders.nc = function (el) {
    PD.clear(el); el.classList.add('nc');
    var n = new Date(); calState.y = n.getFullYear(); calState.m = n.getMonth();
    var list = h('div', { class: 'nc-list' });
    function renderList() {
      PD.clear(list);
      if (!PD.notifs.length) list.appendChild(h('div', { class: 'nc-empty', text: t('No new notifications') }));
      PD.notifs.forEach(function (x) {
        var card = h('div', { class: 'nc-card' }, PD.ai(x.app === 'timer' || x.app === 'alarm' ? 'clock' : (PD.apps[x.app] ? (PD.apps[x.app].icon || x.app) : 'settings')),
          h('div', { class: 'nc-text' }, h('div', { class: 'nc-t', text: x.title }), h('div', { class: 'nc-b', text: x.text }), h('div', { class: 'nc-time', text: PD.fmt.time(new Date(x.ts)) })),
          h('button', { class: 'ibtn', 'aria-label': 'Dismiss', html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); PD.notifs = PD.notifs.filter(function (z) { return z !== x; }); renderList(); } }));
        if (x.action) card.addEventListener('click', function () { fly.close(); x.action(); });
        list.appendChild(card);
      });
    }
    renderList();
    var clear = h('button', { class: 'btn sm ghost', text: t('Clear all'), onclick: function () { PD.notifs = []; renderList(); PD.emit('notifs'); } });
    var cal = h('div', { class: 'nc-cal' });
    var d = new Date();
    var big = h('div', { class: 'nc-date' }, h('div', { class: 'nc-day', text: d.toLocaleDateString(PD.lang === 'id' ? 'id-ID' : undefined, { weekday: 'long', day: 'numeric', month: 'long' }) }));
    el.appendChild(h('div', { class: 'nc-top' }, h('span', { class: 'nc-h', text: t('Notifications') }), h('div', { class: 'grow' }), clear));
    el.appendChild(list); el.appendChild(big); el.appendChild(cal);
    miniCal(cal);
  };
})();
