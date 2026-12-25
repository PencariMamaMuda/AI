/* PrismaDroid dex - Recycle Bin for items deleted through this desktop's own file operations. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Restore all': 'Pulihkan semua', 'Deleted': 'Dihapus', 'The Recycle Bin is empty': 'Tempat Sampah kosong', 'Original location': 'Lokasi asal' });

  function items() { var r = PD.call('trashList'); return r.ok ? r.items || [] : []; }
  function changed() { PD.emit('bin'); PD.emit('fs:changed'); }

  var rec = PD.recycle = {
    refresh: function () { PD.emit('recycle:refresh'); },
    empty: function () {
      var n = items().length;
      if (!n) { PD.ui.toast('The Recycle Bin is already empty'); return Promise.resolve(false); }
      return PD.ui.confirm('Permanently delete ' + n + ' item(s)? This cannot be undone.', { title: t('Empty Recycle Bin'), ok: t('Empty Recycle Bin'), danger: true }).then(function (y) {
        if (!y) return false;
        return PD.acall('trashEmpty').then(function (r) { if (!r.ok) { PD.fail(r); return false; } changed(); rec.refresh(); PD.ui.toast('Recycle Bin emptied'); return true; });
      });
    },
    restore: function (it, dest) {
      return PD.acall('trashRestore', it.id, dest || '').then(function (r) {
        if (r.ok) return true;
        if (!dest && /original|choose/i.test(r.error || '')) {
          return PD.ui.confirm((r.error || 'The original folder is gone.') + '\n\nRestore "' + it.name + '" to Documents instead?', { ok: t('Restore') }).then(function (y) { return y ? rec.restore(it, 'L:Documents') : false; });
        }
        PD.fail(r); return false;
      });
    }
  };

  function mount(win) {
    var sel = {}, key = 'deleted', dir = 'desc', list = [];
    var tool = h('div', { class: 'app-toolbar' }), body = h('div', { class: 'rb-body app-scroll' }), status = h('div', { class: 'app-status' });
    var bRes = h('button', { class: 'btn sm', html: PD.ic('restore-item') + '<span>' + PD.esc(t('Restore')) + '</span>', onclick: function () { run(selected(), restoreOne); } });
    var bAll = h('button', { class: 'btn sm ghost', text: t('Restore all'), onclick: function () { run(list, restoreOne); } });
    var bDel = h('button', { class: 'btn sm', html: PD.ic('trash') + '<span>' + PD.esc(t('Delete permanently')) + '</span>', onclick: purge });
    var bEmp = h('button', { class: 'btn sm danger', html: PD.ic('empty-bin') + '<span>' + PD.esc(t('Empty Recycle Bin')) + '</span>', onclick: function () { rec.empty(); } });
    tool.appendChild(bRes); tool.appendChild(bAll); tool.appendChild(h('span', { class: 'vsep' })); tool.appendChild(bDel); tool.appendChild(bEmp);
    win.body.classList.add('rb');
    win.body.appendChild(tool);
    win.body.appendChild(h('div', { class: 'rb-note', text: 'Only items deleted inside PrismaDroid dex are kept here. Items deleted elsewhere in Android cannot be recovered.' }));
    win.body.appendChild(body); win.body.appendChild(status);

    function selected() { return list.filter(function (i) { return sel[i.id]; }); }
    function run(arr, fn) { if (!arr.length) return; arr.reduce(function (p, it) { return p.then(function () { return fn(it); }); }, Promise.resolve()).then(function () { sel = {}; changed(); draw(); }); }
    function restoreOne(it) { return rec.restore(it); }
    function purge() {
      var s = selected(); if (!s.length) return;
      PD.ui.confirm('Permanently delete ' + s.length + ' item(s)? This cannot be undone.', { title: t('Delete permanently'), ok: t('Delete'), danger: true }).then(function (y) {
        if (!y) return; s.forEach(function (it) { var r = PD.call('trashPurge', it.id); if (!r.ok) PD.fail(r); }); sel = {}; changed(); draw();
      });
    }
    function draw() {
      list = items().sort(function (a, b) {
        var r = key === 'name' ? a.name.localeCompare(b.name) : key === 'size' ? a.size - b.size : a.deletedAt - b.deletedAt; return dir === 'asc' ? r : -r;
      });
      PD.clear(body);
      if (!list.length) body.appendChild(PD.ui.empty('empty-bin', t('The Recycle Bin is empty'), 'Deleted files will wait here until you restore or remove them.'));
      else {
        var head = h('div', { class: 'rb-row rb-head' }, [['name', t('Name')], ['loc', t('Original location')], ['deleted', t('Deleted')], ['size', t('Size')]].map(function (c) {
          return h('button', { class: 'rb-c rb-' + c[0], text: c[1] + (key === c[0] ? (dir === 'asc' ? ' ^' : ' v') : ''), onclick: function () { if (c[0] === 'loc') return; if (key === c[0]) dir = dir === 'asc' ? 'desc' : 'asc'; else { key = c[0]; dir = 'asc'; } draw(); } });
        }));
        body.appendChild(head);
        list.forEach(function (it, i) {
          var row = h('div', { class: 'rb-row rb-item' + (sel[it.id] ? ' sel' : '') }, h('div', { class: 'rb-c rb-name' }, PD.ai(it.isDir ? 'folder' : (PD.isImage && PD.isImage(it) ? 'file-image' : 'file'), 'rb-ic'), h('span', { class: 'ellipsis', text: it.name })),
            h('div', { class: 'rb-c rb-loc ellipsis', text: (it.parentId || '').replace(/^L:/, 'Prisma Drive/').replace(/^S:.*$/, 'Android folder') }), h('div', { class: 'rb-c rb-deleted', text: PD.fmt.dateTime(it.deletedAt) }), h('div', { class: 'rb-c rb-size', text: it.isDir ? '' : PD.fmt.bytes(it.size) }));
          row.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) { if (sel[it.id]) delete sel[it.id]; else sel[it.id] = true; } else { sel = {}; sel[it.id] = true; } draw(); });
          PD.ctx(row, function (x, y) { if (!sel[it.id]) { sel = {}; sel[it.id] = true; draw(); } PD.ui.menu(x, y, [{ label: t('Restore'), icon: 'restore-item', action: function () { run(selected(), restoreOne); } }, { label: t('Delete permanently'), icon: 'trash', danger: true, action: purge }]); });
          body.appendChild(row);
        });
      }
      var s = selected(), total = list.reduce(function (a, i) { return a + (i.size || 0); }, 0);
      PD.clear(status); status.appendChild(h('span', { text: list.length + ' ' + t('items') + ' - ' + PD.fmt.bytes(total) })); if (s.length) status.appendChild(h('span', { text: s.length + ' ' + t('selected') }));
      bRes.classList.toggle('disabled', !s.length); bDel.classList.toggle('disabled', !s.length); bAll.classList.toggle('disabled', !list.length); bEmp.classList.toggle('disabled', !list.length);
    }
    win.on('recycle:refresh', draw); win.on('bin', draw); win.on('lang', draw);
    draw();
  }
  PD.apps.recyclebin = { id: 'recyclebin', name: 'Recycle Bin', icon: 'recycle-bin', size: [640, 420], min: [460, 300], multi: false, mount: mount };
})();
