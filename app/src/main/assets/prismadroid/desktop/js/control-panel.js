/* PrismaDroid dex - Control Panel: one place to reach desktop settings and Android settings shortcuts. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Search Control Panel': 'Cari Panel Kontrol', 'Appearance and personalization': 'Tampilan dan personalisasi', 'System and security': 'Sistem dan keamanan', 'Network and devices': 'Jaringan dan perangkat', 'User accounts': 'Akun pengguna', 'Tools': 'Alat', 'Android shortcuts': 'Pintasan Android' });

  function S(page) { return function () { PD.wm.open('settings', { page: page }); }; }
  function A(panel) { return function () { var r = PD.call('openAndroidSettings', panel); if (!r.ok) PD.fail(r); }; }
  function W(app, args) { return function () { PD.wm.open(app, args); }; }
  var GROUPS = [
    ['Appearance and personalization', [['Background', 'image', S('background')], ['Themes', 'brush', S('themes')], ['Colors', 'sliders', S('colors')], ['Taskbar', 'windows', S('taskbar')], ['Desktop icons', 'grid-view', S('desktopicons')], ['Start menu', 'start', S('startmenu')], ['Display', 'desktop', S('display')]]],
    ['System and security', [['Storage', 'drive', S('storage')], ['Power', 'battery', S('power')], ['Sound', 'volume', S('sound')], ['Notifications', 'bell', S('notifications')], ['Privacy', 'shield', S('privacy')], ['App permissions', 'key', S('permissions')], ['Accessibility', 'accessibility', S('accessibility')], ['About', 'info', S('about')]]],
    ['User accounts', [['Local user', 'user', S('account')], ['Profile picture', 'image', S('picture')], ['Change password', 'key', S('password')], ['Change PIN', 'lock', S('pin')], ['Time & language', 'globe', S('language')]]],
    ['Network and devices', [['Network', 'wifi', S('network')], ['Bluetooth', 'bluetooth', S('bluetooth')]]],
    ['Tools', [['File Explorer', 'folder', W('explorer')], ['Task Manager', 'activity', W('taskmgr')], ['Recycle Bin', 'trash', W('recyclebin')], ['Calendar', 'calendar', W('calendar')], ['Clock', 'clock', W('clock')]]],
    ['Android shortcuts', [['Wi-Fi', 'wifi', A('wifi'), 1], ['Bluetooth', 'bluetooth', A('bluetooth'), 1], ['Airplane mode', 'airplane', A('airplane'), 1], ['Display', 'desktop', A('display'), 1], ['Sound', 'volume', A('sound'), 1], ['Notifications', 'bell', A('notifications'), 1], ['Battery', 'battery', A('battery'), 1], ['Storage', 'drive', A('storage'), 1], ['App info', 'info', A('app'), 1]]]
  ];

  PD.apps.controlpanel = {
    id: 'controlpanel', name: 'Control Panel', icon: 'control-panel', size: [760, 500], min: [480, 340], multi: false,
    mount: function (win) {
      var q = h('input', { class: 'input', type: 'search', placeholder: t('Search Control Panel') }), box = h('div', { class: 'cp-box app-scroll' });
      win.body.classList.add('cp'); win.body.appendChild(h('div', { class: 'app-toolbar' }, q)); win.body.appendChild(box);
      function draw() {
        PD.clear(box); var f = q.value.trim().toLowerCase(), any = false;
        GROUPS.forEach(function (g) {
          var items = g[1].filter(function (i) { return !f || t(i[0]).toLowerCase().indexOf(f) >= 0 || t(g[0]).toLowerCase().indexOf(f) >= 0; });
          if (!items.length) return; any = true;
          var grid = h('div', { class: 'cp-grid' });
          items.forEach(function (i) { grid.appendChild(h('button', { class: 'cp-tile', onclick: i[2] }, h('span', { class: 'cp-ic', html: PD.ic(i[1]) }), h('span', { class: 'cp-n' }, h('span', { class: 'ellipsis', text: t(i[0]) }), h('em', { text: i[3] ? 'Android' : t('Desktop only') })))); });
          box.appendChild(h('div', { class: 'cp-g' }, h('div', { class: 'cp-gh', text: t(g[0]) }), grid));
        });
        if (!any) box.appendChild(PD.ui.empty('search', 'No matching items', ''));
      }
      q.addEventListener('input', draw); win.on('lang', draw); draw();
    }
  };
})();
