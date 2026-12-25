/* PrismaDroid dex - Calendar: monthly grid, date navigation and events stored in SQLite. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };

  PD.i18nAdd && PD.i18nAdd({
    'Add event': 'Tambah acara', 'Edit event': 'Ubah acara', 'Title': 'Judul', 'Date': 'Tanggal', 'Time': 'Waktu', 'Notes': 'Catatan',
    'No events this day': 'Tidak ada acara hari ini', 'Event saved': 'Acara disimpan', 'Event deleted': 'Acara dihapus', 'Give the event a title.': 'Beri judul acara.',
    'All day': 'Sepanjang hari', 'Next month': 'Bulan berikutnya', 'Previous month': 'Bulan sebelumnya'
  });

  function ymd(d) { return PD.fmt.ymd(d); }
  function parse(s) { var p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : new Date(); }
  function loc() { return PD.lang === 'id' ? 'id-ID' : undefined; }

  function mount(win) {
    var today = new Date(), sel = parse((win.args && win.args.date) || ymd(today)), view = new Date(sel.getFullYear(), sel.getMonth(), 1), events = [];
    var grid = h('div', { class: 'cal-grid' }), title = h('div', { class: 'cal-title' }), side = h('div', { class: 'cal-side' });
    var prev = h('button', { class: 'ibtn', title: t('Previous month'), 'aria-label': 'Previous month', html: PD.ic('chevron-left'), onclick: function () { move(-1); } });
    var next = h('button', { class: 'ibtn', title: t('Next month'), 'aria-label': 'Next month', html: PD.ic('chevron-right'), onclick: function () { move(1); } });
    var tbtn = h('button', { class: 'btn sm', text: t('Today'), onclick: function () { sel = new Date(); view = new Date(sel.getFullYear(), sel.getMonth(), 1); draw(); } });
    var head = h('div', { class: 'cal-head app-toolbar' }, title, h('span', { class: 'cal-sp' }), tbtn, prev, next);
    var left = h('div', { class: 'cal-left' }, head, grid);
    win.body.classList.add('cal'); win.body.appendChild(left); win.body.appendChild(side);

    function reload() { var r = PD.call('listEvents'); events = r.ok ? r.events || [] : []; if (!r.ok) PD.fail(r); }
    function byDay(d) { return events.filter(function (e) { return e.date === d; }).sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); }); }
    function move(n) { view = new Date(view.getFullYear(), view.getMonth() + n, 1); draw(); }

    title.addEventListener('click', function () {
      var m = h('select', { class: 'input' }), y = h('input', { class: 'input', type: 'number', value: view.getFullYear(), min: 1900, max: 2200 });
      for (var i = 0; i < 12; i++) { var o = h('option', { value: i, text: new Date(2000, i, 1).toLocaleDateString(loc(), { month: 'long' }) }); if (i === view.getMonth()) o.selected = true; m.appendChild(o); }
      PD.ui.dialog({ title: t('Date'), width: 320, body: h('div', { class: 'row2 dlg' }, h('div', { class: 'field' }, m), h('div', { class: 'field' }, y)),
        buttons: [{ label: t('Cancel'), value: null }, { label: t('OK'), primary: true, value: function () { return { m: +m.value, y: Math.min(2200, Math.max(1900, +y.value || view.getFullYear())) }; } }] })
        .then(function (v) { if (v) { view = new Date(v.y, v.m, 1); draw(); } });
    });

    function draw() {
      reload(); PD.clear(grid);
      title.textContent = view.toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
      var ws = PD.getNum('week_start', 0), first = new Date(view.getFullYear(), view.getMonth(), 1), off = (first.getDay() - ws + 7) % 7;
      for (var i = 0; i < 7; i++) grid.appendChild(h('div', { class: 'cal-dow', text: new Date(2023, 0, 1 + ((i + ws) % 7)).toLocaleDateString(loc(), { weekday: 'short' }) }));
      var start = new Date(first); start.setDate(1 - off);
      for (var c = 0; c < 42; c++) {
        (function (d) {
          var key = ymd(d), evs = byDay(key);
          var cls = 'cal-day' + (d.getMonth() !== view.getMonth() ? ' out' : '') + (key === ymd(today) ? ' today' : '') + (key === ymd(sel) ? ' sel' : '');
          var el = h('button', { class: cls, onclick: function () { sel = d; if (d.getMonth() !== view.getMonth()) view = new Date(d.getFullYear(), d.getMonth(), 1); draw(); } },
            h('span', { class: 'cal-n', text: d.getDate() }), evs.length ? h('span', { class: 'cal-dots' }, evs.slice(0, 3).map(function () { return h('i'); })) : null);
          PD.dbl(el, function () { editor(null); });
          grid.appendChild(el);
        })(new Date(start.getFullYear(), start.getMonth(), start.getDate() + c));
      }
      drawSide();
    }
    function drawSide() {
      PD.clear(side);
      var key = ymd(sel), evs = byDay(key);
      side.appendChild(h('div', { class: 'cal-sh' }, h('div', null, h('div', { class: 'cal-sd', text: sel.toLocaleDateString(loc(), { weekday: 'long' }) }), h('div', { class: 'cal-ss', text: PD.fmt.date(sel, { year: 'numeric', month: 'long', day: 'numeric' }) })),
        h('button', { class: 'btn primary sm', html: PD.ic('plus') + '<span>' + PD.esc(t('Add event')) + '</span>', onclick: function () { editor(null); } })));
      var list = h('div', { class: 'cal-list app-scroll' });
      if (!evs.length) list.appendChild(PD.ui.empty('calendar', t('No events this day'), ''));
      evs.forEach(function (e) {
        list.appendChild(h('div', { class: 'cal-ev', onclick: function () { editor(e); } }, h('div', { class: 'cal-et', text: e.time || t('All day') }),
          h('div', { class: 'cal-eb' }, h('div', { class: 'cal-en', text: e.title }), e.description ? h('div', { class: 'cal-ed', text: e.description }) : null),
          h('button', { class: 'ibtn', title: t('Delete'), 'aria-label': 'Delete', html: PD.ic('trash'), onclick: function (ev) { ev.stopPropagation(); remove(e); } })));
      });
      side.appendChild(list);
    }
    function remove(e) {
      PD.ui.confirm('Delete "' + e.title + '"?', { title: t('Delete'), ok: t('Delete'), danger: true }).then(function (y) {
        if (!y) return; var r = PD.call('deleteEvent', e.id); if (!r.ok) return PD.fail(r); PD.ui.toast(t('Event deleted')); draw();
      });
    }
    function editor(e) {
      var ti = h('input', { class: 'input', value: e ? e.title : '', maxlength: 100, placeholder: t('Title') }), da = h('input', { class: 'input', type: 'date', value: e ? e.date : ymd(sel) }),
        tm = h('input', { class: 'input', type: 'time', value: e ? e.time : '' }), de = h('textarea', { class: 'input', rows: 3, maxlength: 500, placeholder: t('Notes') }, e ? e.description : ''), err = h('div', { class: 'dlg-err' });
      var body = h('div', null, h('div', { class: 'field' }, h('label', { text: t('Title') }), ti), h('div', { class: 'row2' }, h('div', { class: 'field' }, h('label', { text: t('Date') }), da), h('div', { class: 'field' }, h('label', { text: t('Time') }), tm)),
        h('div', { class: 'field' }, h('label', { text: t('Notes') }), de), err);
      body.className = 'dlg';
      PD.ui.dialog({ title: e ? t('Edit event') : t('Add event'), body: body, width: 420, enter: false, buttons: [{ label: t('Cancel'), value: null }, { label: t('Save'), primary: true, value: function () {
        if (!ti.value.trim()) { err.textContent = t('Give the event a title.'); return undefined; }
        if (!da.value) { err.textContent = 'Choose a date.'; return undefined; }
        var r = PD.call('saveEvent', JSON.stringify({ id: e ? e.id : undefined, title: ti.value.trim(), description: de.value, date: da.value, time: tm.value }));
        if (!r.ok) { err.textContent = r.error || 'Could not save.'; return undefined; }
        return true;
      } }] }).then(function (ok) { if (ok) { var d = parse(da.value); sel = d; view = new Date(d.getFullYear(), d.getMonth(), 1); PD.ui.toast(t('Event saved')); draw(); } });
    }
    win.setDate = function (d) { sel = parse(d); view = new Date(sel.getFullYear(), sel.getMonth(), 1); draw(); };
    win.on('lang', draw);
    win.on('session:start', draw);
    draw();
  }

  PD.apps.calendar = {
    id: 'calendar', name: 'Calendar', icon: 'calendar', size: [760, 470], min: [520, 360], multi: false,
    mount: mount, onArgs: function (win, a) { if (a && a.date && win.setDate) win.setDate(a.date); }
  };
})();
