/* PrismaDroid dex - search across apps, settings pages, notes, events and files. */
(function () {
  'use strict';
  var PD = window.Prisma, t = function (s) { return PD.t(s); };
  var search = PD.search = {};
  var seq = 0;

  /* Registry filled by settings.js (page id -> label) so search can jump straight to a page. */
  PD.settingsIndex = PD.settingsIndex || [];

  function match(name, q) { return name.toLowerCase().indexOf(q) >= 0; }

  search.apps = function (q) {
    q = (q || '').trim().toLowerCase();
    return Object.keys(PD.apps).map(function (id) { return PD.apps[id]; })
      .filter(function (a) { return !a.hidden && (!q || match(t(a.name), q) || match(a.name, q)); })
      .sort(function (a, b) { return t(a.name).localeCompare(t(b.name)); });
  };

  /* run(q, cb): cb(results) is called immediately with local results and again when file results arrive. */
  search.run = function (q, cb) {
    q = (q || '').trim();
    var ql = q.toLowerCase(), my = ++seq;
    if (!q) { cb({ apps: search.apps(''), settings: [], notes: [], events: [], files: [] }); return; }
    var res = { apps: search.apps(q), settings: [], notes: [], events: [], files: [] };
    res.settings = PD.settingsIndex.filter(function (s) { return match(s.label, ql); }).slice(0, 5);
    var n = PD.call('listNotes');
    if (n.ok) res.notes = (n.notes || []).filter(function (x) { return match(x.title || '', ql) || match(x.preview || '', ql); }).slice(0, 5);
    var e = PD.call('listEvents');
    if (e.ok) res.events = (e.events || []).filter(function (x) { return match(x.title || '', ql) || match(x.description || '', ql); }).slice(0, 5);
    cb(res);
    if (q.length >= 2) {
      PD.acall('fsSearch', 'L:', q).then(function (r) {
        if (my !== seq) return;
        if (r.ok) { res.files = (r.entries || []).slice(0, 8); cb(res); }
      });
    }
  };

  /* Opens a result object produced by the rows built in start-menu.js */
  search.open = function (kind, item) {
    PD.fly.close();
    if (kind === 'app') PD.wm.open(item.id);
    else if (kind === 'setting') PD.wm.open('settings', { page: item.id });
    else if (kind === 'note') PD.wm.open('notepad', { noteId: item.id });
    else if (kind === 'event') PD.wm.open('calendar', { date: item.date });
    else if (kind === 'file') {
      if (item.isDir) PD.wm.open('explorer', { id: item.id, name: item.name });
      else PD.openFile(item);
    }
  };
})();
