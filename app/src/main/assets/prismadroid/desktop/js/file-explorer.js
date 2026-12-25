/* PrismaDroid dex - File Explorer, file helpers (open / properties / picker) and the This PC app.
 * Locations: "L:<path>" = Prisma Drive (app storage), "D:<path>" = the phone's real Internal Storage (needs the
 * Android "All files access" switch), "S:<tree>|<doc>" = Android folder shared through the Storage Access
 * Framework. Virtual places: home, thispc, internal. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var TEXT_EXT = ['txt', 'md', 'log', 'json', 'csv', 'xml', 'ini', 'cfg', 'html', 'css', 'js'];
  var IMG_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif'];
  var VID_EXT = ['mp4', 'm4v', 'mov', 'mkv', 'webm', '3gp', 'avi', 'ts'];
  var AUD_EXT = ['mp3', 'm4a', 'aac', 'flac', 'wav', 'ogg', 'oga', 'opus', 'amr', 'mid'];
  var ZIP_EXT = ['zip'];
  var QUICK = [['Downloads', 'L:Downloads', 'download'], ['Documents', 'L:Documents', 'file'], ['Pictures', 'L:Pictures', 'image'],
    ['Music', 'L:Music', 'music'], ['Videos', 'L:Videos', 'video']];
  /* The same shortcuts on the phone's real storage; used instead of the Prisma Drive ones once access is allowed. */
  var DEVQ = [['Downloads', 'D:Download', 'download'], ['Documents', 'D:Documents', 'file'], ['Pictures', 'D:Pictures', 'image'],
    ['Music', 'D:Music', 'music'], ['Videos', 'D:Movies', 'video']];

  PD.i18nAdd && PD.i18nAdd({
    'Prisma Drive': 'Prisma Drive', 'Date modified': 'Tanggal diubah', 'Folder': 'Folder', 'File': 'File', 'items': 'item', 'selected': 'dipilih',
    'Grant access to an Android folder': 'Beri akses ke folder Android', 'Empty folder': 'Folder kosong', 'Details': 'Detail', 'Grid': 'Kotak',
    'Search results': 'Hasil pencarian', 'Quick access': 'Akses cepat', 'Devices and drives': 'Perangkat dan drive', 'Location': 'Lokasi',
    'Contains': 'Berisi', 'Created': 'Dibuat', 'Open with another app': 'Buka dengan aplikasi lain', 'Text document': 'Dokumen teks',
    'Remove access': 'Cabut akses', 'Allow access to device storage': 'Izinkan akses penyimpanan perangkat',
    'Desktop size (DPI)': 'Ukuran desktop (DPI)', 'View': 'Tampilan', 'Icons': 'Ikon', 'Access not allowed yet': 'Akses belum diizinkan',
    'Tap to allow': 'Ketuk untuk mengizinkan', 'Extract all': 'Ekstrak semua', 'Extract here': 'Ekstrak di sini', 'Large icons': 'Ikon besar',
    'Compressed (zipped) Folder': 'Folder terkompresi (zip)', 'Video File': 'File Video', 'Audio File': 'File Audio', 'Extract': 'Ekstrak',
    'Browse...': 'Telusuri...', 'Show extracted files when complete': 'Tampilkan file hasil ekstrak setelah selesai', 'Play': 'Putar', 'Device storage is now available': 'Penyimpanan perangkat sekarang tersedia', 'Up': 'Naik', 'Back': 'Kembali', 'Forward': 'Maju', 'Select': 'Pilih', 'Choose': 'Pilih', 'Create': 'Buat'
  });

  function ext(n) { var i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; }
  PD.isText = function (e) { return TEXT_EXT.indexOf(ext(e.name)) >= 0 || /^text\//.test(e.mime || ''); };
  PD.isImage = function (e) { return IMG_EXT.indexOf(ext(e.name)) >= 0 || /^image\//.test(e.mime || ''); };
  PD.isVideo = function (e) { return VID_EXT.indexOf(ext(e.name)) >= 0 || /^video\//.test(e.mime || ''); };
  PD.isAudio = function (e) { return AUD_EXT.indexOf(ext(e.name)) >= 0 || /^audio\//.test(e.mime || ''); };
  PD.isZip = function (e) { return !e.isDir && (ZIP_EXT.indexOf(ext(e.name)) >= 0 || /zip/.test(e.mime || '') && ext(e.name) === 'zip'); };
  function iconFor(e) {
    return e.isDir ? 'folder' : PD.isZip(e) ? 'file-zip' : PD.isVideo(e) ? 'file-video' : PD.isAudio(e) ? 'file-music' : PD.isImage(e) ? 'file-image' : PD.isText(e) ? 'file-text' : 'file';
  }
  function kind(e) {
    if (e.isDir) return t('Folder');
    if (PD.isZip(e)) return t('Compressed (zipped) Folder');
    var x = ext(e.name), X = x.toUpperCase();
    if (PD.isVideo(e)) return (X || 'Video') + ' ' + t('Video File');
    if (PD.isAudio(e)) return (X || 'Audio') + ' ' + t('Audio File');
    return x ? X + ' ' + t('File').toLowerCase() : t('File');
  }
  function parentIdOf(id) {
    if (/^(L|D):/.test(id)) { var p = id.slice(2), i = p.lastIndexOf('/'); return id.slice(0, 2) + (i < 0 ? '' : p.slice(0, i)); }
    return 'L:Downloads';
  }
  function placeLabel(id) {
    if (/^L:/.test(id)) return t('Prisma Drive') + (id.length > 2 ? ' > ' + id.slice(2).split('/').join(' > ') : '');
    if (/^D:/.test(id)) return t('Internal Storage') + (id.length > 2 ? ' > ' + id.slice(2).split('/').join(' > ') : '');
    return t('Shared Android folder');
  }

  /* ---- thumbnails: pictures, video frames and album covers, loaded lazily and cached ------------- */
  var thumbs = { map: {}, queue: [], busy: 0 };
  function hasThumb(e) { return !e.isDir && ((PD.isImage(e) && ext(e.name) !== 'svg') || PD.isVideo(e) || PD.isAudio(e)); }
  function thumbKey(e, px) { return e.id + '|' + (e.modified || 0) + '|' + px; }
  function pumpThumbs() {
    while (thumbs.busy < 3 && thumbs.queue.length) {
      var j = thumbs.queue.shift();
      if (j.cancelled) continue;
      thumbs.busy++;
      (function (job) {
        PD.acall('fsThumb', job.e.id, job.px).then(function (r) {
          thumbs.busy--;
          thumbs.map[job.key] = r && r.ok ? r.data : null;
          if (!job.cancelled) job.cb(thumbs.map[job.key]);
          pumpThumbs();
        });
      })(j);
    }
  }
  function loadThumb(e, px, cb) {
    var key = thumbKey(e, px);
    if (Object.prototype.hasOwnProperty.call(thumbs.map, key)) { cb(thumbs.map[key]); return { cancelled: true }; }
    var job = { e: e, px: px, key: key, cb: cb, cancelled: false };
    thumbs.queue.push(job); pumpThumbs();
    return job;
  }

  /* ---- open a file from anywhere ---------------------------------------------------------- */
  PD.openFile = function (e, siblings, where) {
    if (!e) return;
    PD.recent.add({ type: 'file', id: e.id, name: e.name, isDir: !!e.isDir });
    if (e.isDir) { PD.wm.open('explorer', { id: e.id, name: e.name }); return; }
    if (PD.isZip(e)) { PD.extractZipDialog(e, where && where.parentId); return; }
    if ((PD.isVideo(e) || PD.isAudio(e)) && PD.apps.mediaplayer) {
      var ml = (siblings || []).filter(function (x) { return !x.isDir && (PD.isVideo(x) || PD.isAudio(x)); }).map(function (x) { return { id: x.id, name: x.name, video: PD.isVideo(x) }; });
      if (!ml.some(function (x) { return x.id === e.id; })) ml = [{ id: e.id, name: e.name, video: PD.isVideo(e) }];
      PD.wm.open('mediaplayer', { id: e.id, name: e.name, list: ml });
      return;
    }
    if (PD.isImage(e) && ext(e.name) !== 'svg') {
      var sib = (siblings || []).filter(function (x) { return !x.isDir && PD.isImage(x); }).map(function (x) { return { id: x.id, name: x.name }; });
      PD.wm.open('viewer', { id: e.id, name: e.name, siblings: sib });
    } else if (PD.isText(e)) PD.wm.open('notepad', { fileId: e.id, name: e.name });
    else {
      var r = PD.call('fsOpenExternal', e.id);
      if (!r.ok) PD.fail(r, 'No app on this device can open this file.');
    }
  };

  /* ---- extract a .zip (Windows 11 "Extract Compressed (Zipped) Folders") ------------------------- */
  PD.extractZip = function (zip, parentId, folderName, showAfter) {
    var op = PD.newOp(), prog = PD.progress.start({ verb: 'Extracting', from: zip.name, to: placeLabel(parentId), op: op, icon: 'file-zip' });
    return PD.acall('fsExtractZip', zip.id, parentId, folderName || '', op).then(function (r) {
      prog.finish();
      PD.emit('fs:changed');
      if (!r.ok) { PD.fail(r); return r; }
      if (r.cancelled) PD.ui.toast(t('Cancel') + ': ' + (r.files || 0) + ' file(s)');
      else PD.ui.toast('Extracted ' + (r.files || 0) + ' file(s)' + (r.folders ? ' and ' + r.folders + ' folder(s)' : ''));
      if (showAfter && r.id && !r.cancelled) PD.wm.open('explorer', { id: r.id, name: r.name || folderName || '' });
      return r;
    });
  };
  PD.extractZipDialog = function (zip, parentId) {
    var dest = { id: parentId || parentIdOf(zip.id) };
    var base = zip.name.replace(/\.zip$/i, '') || 'Extracted';
    var pathEl = h('div', { class: 'xz-path ellipsis', text: placeLabel(dest.id) });
    var nameIn = h('input', { class: 'input', value: base, 'aria-label': t('Name') });
    var show = h('input', { type: 'checkbox', checked: 'checked' });
    var list = h('div', { class: 'xz-list' }, h('div', { class: 'muted', text: 'Reading...' }));
    var browse = h('button', { class: 'btn sm', text: t('Browse...'), onclick: function () {
      PD.filePicker({ mode: 'folder', title: t('Browse...'), start: { id: dest.id, name: '' } }).then(function (v) {
        if (v && v.parentId) { dest.id = v.parentId; pathEl.textContent = placeLabel(dest.id); }
      });
    } });
    var body = h('div', { class: 'xz' },
      h('div', { class: 'xz-head' }, PD.ai('file-zip', 'xz-ic'), h('div', { class: 'xz-hn' }, h('div', { class: 'ellipsis', text: zip.name }), h('div', { class: 'muted xz-hs', text: PD.fmt.bytes(zip.size || 0) }))),
      h('div', { class: 'dlg-label', text: 'Files will be extracted to this folder:' }),
      h('div', { class: 'xz-row' }, pathEl, browse),
      h('div', { class: 'dlg-label', text: t('Name') }), nameIn,
      h('label', { class: 'xz-chk' }, show, h('span', { text: t('Show extracted files when complete') })),
      list);
    PD.acall('fsZipList', zip.id).then(function (r) {
      PD.clear(list);
      if (!r.ok) { list.appendChild(h('div', { class: 'dlg-err', text: r.error || 'Cannot read this zip file' })); return; }
      list.appendChild(h('div', { class: 'xz-sum', text: r.count + ' ' + t('items') + (r.bytes ? ' - ' + PD.fmt.bytes(r.bytes) : '') }));
      (r.entries || []).slice(0, 200).forEach(function (en) {
        list.appendChild(h('div', { class: 'xz-it' }, PD.ai(en.isDir ? 'folder' : iconFor({ name: en.name.split('/').pop(), isDir: false }), 'xz-fi'),
          h('span', { class: 'ellipsis', text: en.name }), h('span', { class: 'xz-sz', text: en.isDir || en.size < 0 ? '' : PD.fmt.bytes(en.size) })));
      });
    });
    return PD.ui.dialog({
      title: 'Extract Compressed (Zipped) Folders', body: body, width: 480, enter: false,
      buttons: [{ label: t('Cancel'), value: null }, { label: t('Extract'), primary: true, value: function () { return { name: nameIn.value.trim(), show: show.checked }; } }]
    }).then(function (v) {
      if (!v) return null;
      return PD.extractZip(zip, dest.id, v.name, v.show);
    });
  };

  /* ---- properties dialog -------------------------------------------------------------------- */
  PD.fileProps = function (id) {
    PD.acall('fsProperties', id).then(function (r) {
      if (!r.ok) return PD.fail(r);
      var rows = [[t('Name'), r.name], [t('Type'), kind(r)], [t('Location'), r.location || '']];
      if (r.isDir) rows.push([t('Contains'), (r.files || 0) + ' files, ' + (r.folders || 0) + ' folders' + (r.partial ? ' (partial count)' : '')]);
      rows.push([t('Size'), PD.fmt.bytes(r.size) + (r.size >= 1024 ? ' (' + r.size.toLocaleString() + ' bytes)' : '')]);
      if (r.modified) rows.push([t('Date modified'), PD.fmt.dateTime(r.modified)]);
      var dl = h('dl', { class: 'kv' });
      rows.forEach(function (x) { dl.appendChild(h('dt', { text: x[0] })); dl.appendChild(h('dd', { text: String(x[1]) })); });
      PD.ui.dialog({ title: t('Properties'), body: dl, width: 440 });
    });
  };

  /* ---- shared listing helpers -------------------------------------------------------------- */
  function parentOfLocal(id) { var p = id.slice(2); var i = p.lastIndexOf('/'); return i < 0 ? 'L:' : 'L:' + p.slice(0, i); }
  function trailForLocal(id, name) {
    var out = [{ id: 'L:', name: t('Prisma Drive') }];
    if (id === 'L:') return out;
    var parts = id.slice(2).split('/'), acc = '';
    parts.forEach(function (p) { acc += (acc ? '/' : '') + p; out.push({ id: 'L:' + acc, name: p }); });
    return out;
  }
  function sortEntries(list, key, dir) {
    var m = dir === 'desc' ? -1 : 1;
    return list.slice().sort(function (a, b) {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      var r = key === 'size' ? a.size - b.size : key === 'modified' ? a.modified - b.modified : key === 'type' ? kind(a).localeCompare(kind(b)) : a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      return (r || a.name.localeCompare(b.name)) * m;
    });
  }
  function devInfo() { var r = PD.call('fsDeviceInfo'); return r.ok ? r : { granted: false, total: 0, free: 0 }; }
  function quick() { return devInfo().granted ? DEVQ : QUICK; }
  function parentOfDev(id) { var p = id.slice(2); var i = p.lastIndexOf('/'); return i < 0 ? 'D:' : 'D:' + p.slice(0, i); }
  function trailForDev(id) {
    var out = [{ id: 'D:', name: t('Internal Storage') }];
    if (id === 'D:') return out;
    var parts = id.slice(2).split('/'), acc = '';
    parts.forEach(function (p) { acc += (acc ? '/' : '') + p; out.push({ id: 'D:' + acc, name: p }); });
    return out;
  }
  /* Opens Android's own "All files access" screen, then watches for the switch to be turned on. */
  var grantTimer = 0;
  function requestDeviceAccess(done) {
    PD.ui.dialog({
      title: t('Allow access to device storage'),
      body: 'Android will open a screen where you switch on "Allow access to manage all files" for PrismaDroid dex. After you turn it on, come back here and Internal Storage opens by itself. You can switch it off again in Android settings at any time.',
      buttons: [{ label: t('Cancel'), value: false }, { label: 'Open Android settings', value: true, primary: true }]
    }).then(function (yes) {
      if (!yes) return;
      var r = PD.call('fsRequestDeviceAccess');
      if (!r.ok) return PD.fail(r);
      if (devInfo().granted) { if (done) done(); return; }
      clearInterval(grantTimer);
      var tries = 0;
      grantTimer = setInterval(function () {
        tries++;
        if (devInfo().granted) { clearInterval(grantTimer); PD.ui.toast(t('Device storage is now available')); PD.emit('fs:changed'); if (done) done(); }
        else if (tries > 240) clearInterval(grantTimer);
      }, 1500);
    });
  }
  function roots() { var r = PD.call('fsRoots'); return r.ok ? r.roots || [] : [{ id: 'L:', name: 'Prisma Drive', kind: 'local' }]; }
  function grantAccess(done) {
    PD.ui.dialog({
      title: t('Grant access to an Android folder'),
      body: 'Android only lets apps read shared storage through folders you choose. Pick a folder (for example Internal storage, Download or DCIM) and PrismaDroid dex will only be able to see that folder and what is inside it. You can remove access at any time.',
      buttons: [{ label: t('Cancel'), value: false }, { label: t('Choose'), value: true, primary: true }]
    }).then(function (yes) {
      if (!yes) return;
      PD.acall('fsAddRoot', '').then(function (r) {
        if (!r.ok) { if (!/cancel/i.test(r.error || '')) PD.fail(r); return; }
        PD.ui.toast('Access granted to ' + (r.root && r.root.name || 'folder'));
        if (done) done(r.root);
      });
    });
  }

  /* ---- Explorer ------------------------------------------------------------------------------ */
  PD.i18nAdd && PD.i18nAdd({ 'Recent files': 'File terbaru', 'Recent locations': 'Lokasi terbaru', 'Select all': 'Pilih semua', 'Select none': 'Batal pilih', 'Invert selection': 'Balik pilihan', 'See more': 'Lihat selengkapnya', 'Large icons': 'Ikon besar', 'Prisma Drive': 'Prisma Drive' });
  function mountExplorer(win, startLoc) {
    var S = {
      loc: null, trail: [], entries: [], shown: [], sel: {}, last: null, back: [], fwd: [], filter: '', searching: false,
      view: PD.get('fx_view', 'details'), sortKey: PD.get('fx_sort', 'name'), sortDir: PD.get('fx_dir', 'asc'), search: null
    };
    var side = h('div', { class: 'fx-side' }), main = h('div', { class: 'fx-main' }), crumbs = h('div', { class: 'fx-crumbs' });
    var searchIn = h('input', { class: 'input fx-search', placeholder: t('Search'), type: 'search' });
    var body = h('div', { class: 'fx-body' }), status = h('div', { class: 'app-status' });
    var bBack = btn('arrow-left', t('Back'), function () { go(-1); }), bFwd = btn('arrow-right', t('Forward'), function () { go(1); }),
      bUp = btn('arrow-up', t('Up'), up), bRef = btn('refresh', t('Refresh'), function () { load(S.loc, true); });
    var tool = h('div', { class: 'app-toolbar fx-tools' });
    var addrIc = h('span', { class: 'fx-aic' }), sbox = h('label', { class: 'fx-sbox' }, h('span', { class: 'fx-sbi', html: PD.ic('search') }), searchIn);
    var bHist = btn('chevron-down', t('Recent locations'), function (e) { histMenu(e.currentTarget); });
    var addr = h('div', { class: 'fx-addr' }, addrIc, crumbs, bRef);
    var nav = h('div', { class: 'app-toolbar fx-nav' }, bBack, bFwd, bHist, bUp, addr, sbox);
    function btn(ic, title, fn, label) {
      return h('button', { class: label ? 'btn ghost sm' : 'ibtn', title: title, 'aria-label': title, onclick: fn, html: PD.ic(ic) + (label ? '<span>' + PD.esc(label) + '</span>' : '') });
    }
    var tExtract = h('button', { class: 'btn ghost sm', hidden: true, title: t('Extract all'), onclick: function () { extractSel(false); },
      html: '<img class="gi gi-img" src="icons/extra/file-zip.svg" alt="" draggable="false"><span>' + PD.esc(t('Extract all')) + '</span>' });
    var tNew = btn('new-folder', t('New'), function (e) { var r = e.currentTarget.getBoundingClientRect(); PD.ui.menu(r.left / PD.s, r.bottom / PD.s, [{ label: t('New folder'), icon: 'new-folder', action: newFolder }, { label: t('Text document'), icon: 'notepad', action: newText }]); }, t('New')), tCut = btn('cut', t('Cut'), function () { clip(true); }),
      tCopy = btn('copy', t('Copy'), function () { clip(false); }), tPaste = btn('paste', t('Paste'), paste),
      tRen = btn('edit', t('Rename'), rename), tDel = btn('trash', t('Delete'), del),
      tSort = btn('sort', t('Sort'), function (e) { sortMenu(e.currentTarget); }, t('Sort')),
      tView = btn(S.view === 'details' ? 'details' : 'grid-view', t('View'), function (e) { viewMenu(e.currentTarget); }, t('View'));
    win.onClose(function () { clearInterval(grantTimer); });
    tool.appendChild(tNew); tool.appendChild(h('span', { class: 'vsep' }));
    [tCut, tCopy, tPaste, tRen, tDel].forEach(function (b) { tool.appendChild(b); });
    tool.appendChild(tExtract);
    tool.appendChild(h('span', { class: 'vsep' })); tool.appendChild(tSort); tool.appendChild(tView);
    var tMore = btn('more', t('See more'), function (e) { moreMenu(e.currentTarget); }); tool.appendChild(tMore);
    [tNew, tSort, tView].forEach(function (b) { b.insertAdjacentHTML('beforeend', '<span class="fx-chv">' + PD.ic('chevron-down') + '</span>'); });
    main.appendChild(tool); main.appendChild(nav); main.appendChild(body); main.appendChild(status);
    win.body.classList.add('fx'); win.body.appendChild(side); win.body.appendChild(main);

    /* -- sidebar: a tree like Windows 11 (Quick access, This PC with its folders) -- */
    var EXP = { qa: PD.getBool('fx_exp_qa', false), pc: PD.getBool('fx_exp_pc', true) };
    function sideItem(icon, label, loc, isApp, o) {
      o = o || {};
      var tg = o.toggle ? h('span', { class: 'fx-tg' + (EXP[o.toggle] ? ' open' : ''), role: 'button', 'aria-label': label, onclick: function (e) { e.stopPropagation(); EXP[o.toggle] = !EXP[o.toggle]; PD.put('fx_exp_' + o.toggle, EXP[o.toggle]); renderSide(); }, html: PD.ic('chevron-right') }) : h('span', { class: 'fx-tg none' });
      return h('button', { class: 'fx-si lv' + (o.level || 0), 'data-loc': loc.id, onclick: function () { navigate(loc); } }, tg, isApp ? PD.ai(icon, 'fx-sic') : h('span', { class: 'fx-sic', html: PD.ic(icon) }), h('span', { class: 'ellipsis', text: label }));
    }
    function renderSide() {
      PD.clear(side);
      side.appendChild(sideItem('star', t('Quick access'), { id: 'home', name: t('Quick access') }, false, { toggle: 'qa' }));
      if (EXP.qa) { side.appendChild(sideItem('desktop', 'Desktop', { id: 'L:Desktop', name: 'Desktop' }, false, { level: 1 })); quick().forEach(function (q) { side.appendChild(sideItem(q[2], t(q[0]), { id: q[1], name: t(q[0]) }, false, { level: 1 })); }); }
      side.appendChild(sideItem('this-pc', t('This PC'), { id: 'thispc', name: t('This PC') }, true, { toggle: 'pc' }));
      if (EXP.pc) {
        side.appendChild(sideItem('desktop', 'Desktop', { id: 'L:Desktop', name: 'Desktop' }, false, { level: 1 }));
        quick().forEach(function (q) { side.appendChild(sideItem(q[2], t(q[0]), { id: q[1], name: t(q[0]) }, false, { level: 1 })); });
        side.appendChild(sideItem('drive', t('Internal Storage'), { id: 'internal', name: t('Internal Storage') }, true, { level: 1 }));
        side.appendChild(sideItem('drive', t('Prisma Drive'), { id: 'L:', name: t('Prisma Drive') }, true, { level: 1 }));
        roots().filter(function (r) { return r.kind === 'saf'; }).forEach(function (r) { side.appendChild(sideItem('folder', r.name, { id: r.id, name: r.name }, true, { level: 1 })); });
      }
      side.appendChild(h('div', { class: 'fx-grow' }));
      side.appendChild(sideItem('recycle-bin', t('Recycle Bin'), { id: 'bin', name: t('Recycle Bin') }, true));
      markSide();
    }
    function markSide() {
      var cur = S.loc && S.loc.id, items = PD.$$('.fx-si', side);
      /* a folder on device storage that has no shortcut of its own highlights "Internal Storage" */
      if (cur && cur.indexOf('D:') === 0 && !items.some(function (b) { return b.getAttribute('data-loc') === cur; })) cur = 'internal';
      items.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-loc') === cur); });
    }

    /* -- navigation -- */
    function navigate(loc, noHist) {
      if (loc.id === 'bin') { PD.wm.open('recyclebin'); return; }
      if (!noHist && S.loc) { S.back.push({ loc: S.loc, trail: S.trail }); S.fwd = []; }
      S.trail = loc.trail || null;
      load(loc);
    }
    function go(d) {
      var from = d < 0 ? S.back : S.fwd, to = d < 0 ? S.fwd : S.back;
      if (!from.length) return;
      to.push({ loc: S.loc, trail: S.trail });
      var n = from.pop(); S.trail = n.trail; load(n.loc);
    }
    function up() {
      if (!S.loc) return;
      var id = S.loc.id;
      if (id === 'thispc' || id === 'home' || id === 'internal') return;
      if (S.trail && S.trail.length > 1) { var p = S.trail[S.trail.length - 2]; navigate({ id: p.id, name: p.name, trail: S.trail.slice(0, -1) }); }
      else if (id.indexOf('L:') === 0 && id !== 'L:') navigate({ id: parentOfLocal(id), name: '' });
      else if (id.indexOf('D:') === 0 && id !== 'D:') navigate({ id: parentOfDev(id), name: '' });
      else navigate(id.indexOf('S:') === 0 ? { id: 'internal', name: t('Internal Storage') } : { id: 'thispc', name: t('This PC') });
    }
    function open(e) {
      if (e.isDir) {
        var base = S.trail && S.trail.length ? S.trail : [{ id: S.loc.id, name: S.loc.name }];
        navigate({ id: e.id, name: e.name, trail: base.concat([{ id: e.id, name: e.name }]) });
      } else PD.openFile(e, S.searching ? S.search : S.entries, { parentId: S.searching ? undefined : S.loc.id });
    }

    function setCrumbs() {
      PD.clear(crumbs);
      var l = S.loc, parts;
      addrIc.innerHTML = PD.ic(l.id === 'home' ? 'star' : l.id === 'thispc' ? 'this-pc' : 'folder'); searchIn.placeholder = t('Search') + ' ' + (l.name || '');
      if (l.id === 'home' || l.id === 'thispc' || l.id === 'internal') parts = [{ id: l.id, name: l.name }];
      else {
        if (!S.trail || !S.trail.length) S.trail = l.id.indexOf('L:') === 0 ? trailForLocal(l.id) : l.id.indexOf('D:') === 0 ? trailForDev(l.id) : [{ id: l.id, name: l.name }];
        parts = [{ id: 'thispc', name: t('This PC') }].concat(S.trail);
      }
      if (S.searching) parts = parts.concat([{ id: '', name: t('Search results') }]);
      parts.forEach(function (p, i) {
        if (i) crumbs.appendChild(h('span', { class: 'fx-sep', html: PD.ic('chevron-right') }));
        crumbs.appendChild(h('button', { class: 'fx-crumb', text: p.name || '…', onclick: function () {
          if (!p.id || (S.loc.id === p.id && !S.searching)) return;
          var ti = (S.trail || []).map(function (x) { return x.id; }).indexOf(p.id);
          navigate({ id: p.id, name: p.name, trail: ti >= 0 ? S.trail.slice(0, ti + 1) : null });
        } }));
      });
      crumbs.scrollLeft = crumbs.scrollWidth;
      win.setTitle((S.loc.name || t('File Explorer')) + ' - ' + t('File Explorer'));
    }

    /* -- loading -- */
    function load(loc, keepSel) {
      if (loc.id === 'internal' && devInfo().granted) { loc = { id: 'D:', name: t('Internal Storage') }; S.trail = null; }
      S.loc = loc; S.searching = false; S.search = null; searchIn.value = ''; S.filter = '';
      /* the shortcuts point at device storage once access is allowed (or back at Prisma Drive when it is revoked) */
      var dg = !!devInfo().granted;
      if (S.devGranted !== dg) { S.devGranted = dg; renderSide(); }
      if (!keepSel) { S.sel = {}; S.last = null; }
      markSide();
      bUp.classList.toggle('disabled', loc.id === 'thispc' || loc.id === 'home');
      bBack.classList.toggle('disabled', !S.back.length); bFwd.classList.toggle('disabled', !S.fwd.length);
      PD.clear(body);
      if (loc.id === 'home') { setCrumbs(); return renderHome(); }
      if (loc.id === 'thispc') { setCrumbs(); return renderThisPc(); }
      if (loc.id === 'internal') { setCrumbs(); return renderInternal(); }
      var r = PD.call('fsList', loc.id);
      if (!r.ok) { S.entries = []; setCrumbs(); PD.fail(r); body.appendChild(PD.ui.empty('folder', t('This folder cannot be opened'), r.error)); updateBar(); return; }
      S.loc.name = loc.name || r.name; S.entries = r.entries || []; setCrumbs(); render();
    }

    function tile(icon, name, sub, fn, isApp) {
      return h('button', { class: 'fx-tile', onclick: fn }, isApp === false ? h('span', { class: 'fx-tic', html: PD.ic(icon) }) : PD.ai(icon, 'fx-tic'),
        h('div', { class: 'fx-tt' }, h('div', { class: 'fx-tn ellipsis', text: name }), sub ? h('div', { class: 'fx-ts ellipsis', text: sub }) : null));
    }
    var PIN = '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>';
    function ftile(name, sub, fn) {
      return h('button', { class: 'fx-tile', onclick: fn }, PD.ai('folder', 'fx-tic'), h('div', { class: 'fx-tt' }, h('div', { class: 'fx-tn ellipsis', text: name }), h('div', { class: 'fx-ts ellipsis', text: sub }), h('span', { class: 'fx-pin', html: PIN })));
    }
    function recentPlace(id) {
      var p = String(id || ''), base = p.indexOf('L:') === 0 ? t('Prisma Drive') : p.indexOf('D:') === 0 ? t('Internal Storage') : '';
      if (!base) return '';
      var path = p.slice(2).replace(/^[\/]+/, ''), cut = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
      return base + (cut > 0 ? '\\' + path.slice(0, cut).replace(/\//g, '\\') : '');
    }
    function section(key, label, count, open) {
      return h('button', { class: 'fx-sec' + (open ? ' open' : ''), onclick: function () { S.sec[key] = !S.sec[key]; PD.clear(body); renderHome(); } },
        h('span', { class: 'fx-sc', html: PD.ic('chevron-down') }), h('span', { text: label + ' (' + count + ')' }));
    }
    function renderHome() {
      S.sec = S.sec || { f: true, r: true };
      var wrap = h('div', { class: 'fx-page' }), qd = devInfo().granted, qs = quick();
      wrap.appendChild(section('f', t('Folders'), qs.length + 1, S.sec.f));
      if (S.sec.f) {
        var g = h('div', { class: 'fx-tiles' });
        g.appendChild(ftile('Desktop', t('This PC'), function () { navigate({ id: 'L:Desktop', name: 'Desktop' }); }));
        qs.forEach(function (q) { g.appendChild(ftile(t(q[0]), t('This PC') + (qd ? '' : '\\Prisma Drive'), function () { navigate({ id: q[1], name: t(q[0]) }); })); });
        wrap.appendChild(g);
      }
      var rec = PD.recent.list().filter(function (r) { return r.type === 'file'; }).slice(0, 12);
      wrap.appendChild(section('r', t('Recent files'), rec.length, S.sec.r));
      if (S.sec.r) {
        if (!rec.length) wrap.appendChild(h('div', { class: 'muted fx-pn', text: PD.getBool('privacy_recents', true) ? 'Files you open will show up here.' : 'Recent items are turned off in Privacy settings.' }));
        var rl = h('div', { class: 'fx-recent' });
        rec.forEach(function (r) { rl.appendChild(h('button', { class: 'fx-rr', onclick: function () { PD.openFile(r); } }, PD.ai(iconFor(r), 'fx-ric'), h('span', { class: 'fx-rn ellipsis', text: r.name }), h('span', { class: 'fx-rp ellipsis', text: recentPlace(r.id) }))); });
        wrap.appendChild(rl);
      }
      body.appendChild(wrap); updateBar(true);
    }
    function driveCard(icon, name, sub, pct, fn) {
      return h('button', { class: 'fx-drive', onclick: fn }, PD.ai(icon, 'fx-dic'),
        h('div', { class: 'fx-dt' }, h('div', { class: 'fx-tn', text: name }),
          pct === null ? null : h('div', { class: 'fx-bar' + (pct >= 90 ? ' full' : '') }, h('i', { style: 'width:' + pct + '%' })),
          h('div', { class: 'fx-ts', text: sub })));
    }
    function renderThisPc() {
      var wrap = h('div', { class: 'fx-page' }), si = PD.call('fsStorageInfo'), di = devInfo();
      wrap.appendChild(h('div', { class: 'fx-ph', text: t('Devices and drives') }));
      var g = h('div', { class: 'fx-drives' });
      if (di.granted) {
        var du = di.total - di.free, dp = di.total ? Math.round(du / di.total * 100) : 0;
        g.appendChild(driveCard('drive', t('Internal Storage'), PD.fmt.bytes(di.free) + ' free of ' + PD.fmt.bytes(di.total), dp,
          function () { navigate({ id: 'D:', name: t('Internal Storage'), trail: trailForDev('D:') }); }));
      } else {
        g.appendChild(driveCard('drive', t('Internal Storage'), t('Access not allowed yet') + ' - ' + t('Tap to allow'), null,
          function () { requestDeviceAccess(function () { renderSide(); load(S.loc); }); }));
      }
      var used = si.ok ? si.total - si.free : 0, pct = si.ok && si.total ? Math.round(used / si.total * 100) : 0;
      g.appendChild(driveCard('drive', t('Prisma Drive'), si.ok ? PD.fmt.bytes(si.driveUsed) + ' used by Prisma Drive (app storage)' : 'App storage', null,
        function () { navigate({ id: 'L:', name: t('Prisma Drive') }); }));
      roots().filter(function (r) { return r.kind === 'saf'; }).forEach(function (r) {
        g.appendChild(h('button', { class: 'fx-drive', onclick: function () { navigate({ id: r.id, name: r.name }); } }, PD.ai('folder', 'fx-dic'),
          h('div', { class: 'fx-dt' }, h('div', { class: 'fx-tn', text: r.name }), h('div', { class: 'fx-ts', text: 'Shared Android folder' }))));
      });
      wrap.appendChild(g);
      wrap.appendChild(h('div', { class: 'fx-ph', text: t('Folders') }));
      var f = h('div', { class: 'fx-tiles' });
      quick().forEach(function (q) { f.appendChild(tile('folder', t(q[0]), '', function () { navigate({ id: q[1], name: t(q[0]) }); })); });
      wrap.appendChild(f);
      body.appendChild(wrap); updateBar(true);
    }
    function renderInternal() {
      var wrap = h('div', { class: 'fx-page' }), list = roots().filter(function (r) { return r.kind === 'saf'; });
      wrap.appendChild(h('div', { class: 'fx-note' }, h('b', { text: t('Internal Storage') }),
        h('p', { text: 'To browse the phone\'s own storage (Downloads, DCIM, Pictures, ...) like a PC drive, allow "All files access" once. Android shows its own switch for it and you can turn it off any time.' }),
        h('button', { class: 'btn primary', text: t('Allow access to device storage'), onclick: function () { requestDeviceAccess(function () { renderSide(); load({ id: 'internal', name: t('Internal Storage') }); }); } })));
      wrap.appendChild(h('div', { class: 'fx-note' }, h('b', { text: 'Or share a single folder' }),
        h('p', { text: 'Prefer not to give full access? Pick one Android folder instead - PrismaDroid dex will only see that folder.' }),
        h('button', { class: 'btn', text: t('Grant access to an Android folder'), onclick: function () { grantAccess(function () { renderSide(); load(S.loc); }); } })));
      var g = h('div', { class: 'fx-drives' });
      list.forEach(function (r) {
        g.appendChild(h('div', { class: 'fx-drive static' }, PD.ai('folder', 'fx-dic'),
          h('button', { class: 'fx-dt link', onclick: function () { navigate({ id: r.id, name: r.name }); } }, h('div', { class: 'fx-tn', text: r.name }), h('div', { class: 'fx-ts', text: 'Shared Android folder' })),
          h('button', { class: 'btn sm', text: t('Remove access'), onclick: function () {
            var x = PD.call('fsRemoveRoot', r.treeUri); if (!x.ok) return PD.fail(x); renderSide(); load(S.loc);
          } })));
      });
      wrap.appendChild(g); body.appendChild(wrap); updateBar(true);
    }

    /* -- file list -- */
    function visible() {
      var l = S.searching ? S.search : S.entries, f = S.filter.toLowerCase();
      if (f && !S.searching) l = l.filter(function (e) { return e.name.toLowerCase().indexOf(f) >= 0; });
      return sortEntries(l, S.sortKey, S.sortDir);
    }
    var thumbObs = null;
    function isGridView() { return S.view === 'grid' || S.view === 'large'; }
    function thumbPx() { return S.view === 'large' ? 256 : S.view === 'grid' ? 160 : 64; }
    /* Starts loading a preview for an icon element once it scrolls into view; the icon stays until the preview is ready. */
    function lazyThumb(img, e) {
      if (!hasThumb(e)) return;
      img._fe = e;
      if (thumbObs) thumbObs.observe(img); else applyThumb(img);
    }
    function applyThumb(img) {
      var e = img._fe; if (!e) return; img._fe = null;
      loadThumb(e, thumbPx(), function (data) {
        if (!data || !img.isConnected) return;
        img.removeAttribute('data-icon-id'); img.classList.add('thumb'); img.src = data;
      });
    }
    function render() {
      PD.clear(body); S.shown = visible();
      if (thumbObs) { thumbObs.disconnect(); thumbObs = null; }
      if ('IntersectionObserver' in window) {
        thumbObs = new IntersectionObserver(function (list) {
          list.forEach(function (en) { if (en.isIntersecting) { thumbObs.unobserve(en.target); applyThumb(en.target); } });
        }, { root: body, rootMargin: '200px' });
      }
      body.classList.toggle('grid', isGridView());
      if (!S.shown.length) { body.appendChild(PD.ui.empty(S.searching ? 'search' : 'folder', S.searching ? 'No matches' : t('Empty folder'), S.searching ? 'Nothing found with that name.' : 'Use New to create a folder, or paste files here.')); updateBar(); return; }
      var wrap = h('div', { class: isGridView() ? 'fx-grid' + (S.view === 'large' ? ' large' : '') : 'fx-table' });
      if (!isGridView()) {
        var head = h('div', { class: 'fx-row fx-head' });
        [['name', t('Name')], ['modified', t('Date modified')], ['type', t('Type')], ['size', t('Size')]].forEach(function (c) {
          head.appendChild(h('button', { class: 'fx-c fx-' + c[0], onclick: function () {
            if (S.sortKey === c[0]) S.sortDir = S.sortDir === 'asc' ? 'desc' : 'asc'; else { S.sortKey = c[0]; S.sortDir = 'asc'; }
            PD.put('fx_sort', S.sortKey); PD.put('fx_dir', S.sortDir); render();
          } }, c[1] + (S.sortKey === c[0] ? (S.sortDir === 'asc' ? ' ^' : ' v') : '')));
        });
        wrap.appendChild(head);
      }
      S.shown.forEach(function (e, i) {
        var el, ic;
        if (isGridView()) { ic = PD.ai(iconFor(e), 'fx-gi'); el = h('div', { class: 'fx-item' }, ic, h('div', { class: 'fx-gn', text: e.name })); }
        else {
          ic = PD.ai(iconFor(e), 'fx-ri');
          el = h('div', { class: 'fx-row fx-item' }, h('div', { class: 'fx-c fx-name' }, ic, h('span', { class: 'ellipsis', text: e.name })),
            h('div', { class: 'fx-c fx-modified', text: e.modified ? PD.fmt.dateTime(e.modified) : '' }), h('div', { class: 'fx-c fx-type', text: kind(e) }),
            h('div', { class: 'fx-c fx-size', text: e.isDir ? '' : PD.fmt.bytes(e.size) }));
        }
        lazyThumb(ic, e);
        el.setAttribute('data-id', e.id); el.classList.toggle('sel', !!S.sel[e.id]);
        el.addEventListener('click', function (ev) { pick(e, i, ev); });
        PD.dbl(el, function () { open(e); });
        PD.ctx(el, function (x, y) { if (!S.sel[e.id]) { S.sel = {}; S.sel[e.id] = true; S.last = i; mark(); } itemMenu(x, y); });
        wrap.appendChild(el);
      });
      body.appendChild(wrap); updateBar();
    }
    function pick(e, i, ev) {
      if (ev.shiftKey && S.last !== null) { var a = Math.min(S.last, i), b = Math.max(S.last, i); S.sel = {}; for (var k = a; k <= b; k++) S.sel[S.shown[k].id] = true; }
      else if (ev.ctrlKey || ev.metaKey) { if (S.sel[e.id]) delete S.sel[e.id]; else S.sel[e.id] = true; S.last = i; }
      else { S.sel = {}; S.sel[e.id] = true; S.last = i; }
      mark();
    }
    function mark() {
      PD.$$('.fx-item', body).forEach(function (el) { el.classList.toggle('sel', !!S.sel[el.getAttribute('data-id')]); });
      updateBar();
    }
    function selected() { return S.shown.filter(function (e) { return S.sel[e.id]; }); }
    function isFolderView() { return S.loc && /^(L|S):/.test(S.loc.id) && !S.searching; }
    function updateBar(virtual) {
      var sel = virtual ? [] : selected(), n = virtual ? 0 : S.shown.length;
      var sz = sel.filter(function (e) { return !e.isDir; }).reduce(function (a, e) { return a + e.size; }, 0);
      PD.clear(status);
      status.appendChild(h('span', { text: virtual ? '' : n + ' ' + t('items') }));
      if (sel.length) status.appendChild(h('span', { text: sel.length + ' ' + t('selected') + (sz ? ' - ' + PD.fmt.bytes(sz) : '') }));
      status.appendChild(h('span', { class: 'sp' }));
      if (S.loc && S.loc.id.indexOf('S:') === 0) status.appendChild(h('span', { text: 'Shared Android folder' }));
      var vt = h('span', { class: 'fx-vt' });
      [['details', 'details', t('Details')], ['large', 'grid-view', t('Large icons')]].forEach(function (x) {
        vt.appendChild(h('button', { class: 'fx-vtb' + ((S.view === x[0] || (x[0] === 'large' && S.view === 'grid')) ? ' on' : ''), title: x[2], 'aria-label': x[2], html: PD.ic(x[1]), onclick: function () { setView(x[0]); updateBar(!isFolderView() && !S.searching); } }));
      });
      status.appendChild(vt);
      var fv = isFolderView(), has = sel.length > 0;
      tNew.classList.toggle('disabled', !fv); tPaste.classList.toggle('disabled', !fv || !PD.clip || !PD.clip.ids || !PD.clip.ids.length);
      [tCut, tCopy, tDel].forEach(function (b) { b.classList.toggle('disabled', !has); }); tRen.classList.toggle('disabled', sel.length !== 1);
      tSort.classList.toggle('disabled', !fv && !S.searching);
      tExtract.hidden = !(sel.length === 1 && PD.isZip(sel[0]));
    }

    /* -- operations -- */
    function changed(selectId) {
      PD.emit('fs:changed'); PD.emit('bin');
      load(S.loc, false);
      if (selectId) { S.sel = {}; S.sel[selectId] = true; mark(); }
    }
    function newFolder() {
      if (!isFolderView()) return;
      PD.ui.prompt(t('Name'), { title: t('New folder'), value: t('New folder'), ok: t('Create') }).then(function (v) {
        if (v === null) return; var r = PD.call('fsMkdir', S.loc.id, v); if (!r.ok) return PD.fail(r); changed(r.id);
      });
    }
    function newText() {
      var r = PD.call('fsCreateFile', S.loc.id, 'New Text Document.txt', 'text/plain', ''); if (!r.ok) return PD.fail(r); changed(r.id);
    }
    function clip(move) {
      var s = selected(); if (!s.length) return;
      PD.clip = { ids: s.map(function (e) { return e.id; }), move: move }; PD.ui.toast((move ? 'Cut ' : 'Copied ') + s.length + ' item(s)'); updateBar();
    }
    function paste() {
      var c = PD.clip; if (!isFolderView() || !c || !c.ids.length) return;
      var names = c.ids.length === 1 ? c.ids[0].split(/[\/:|]/).pop() : c.ids.length + ' ' + t('items');
      var dest = S.loc.id, op = PD.newOp(), prog = PD.progress.start({ verb: c.move ? 'Moving' : 'Copying', from: names, to: S.loc.name || placeLabel(dest), op: op });
      var run = PD.acall('fsPasteP', JSON.stringify(c.ids), dest, !!c.move, op);
      run = run.then(function (r) {
        if (!r.ok && /not available/i.test(r.error || '')) return PD.acall('fsPaste', JSON.stringify(c.ids), dest, !!c.move);
        return r;
      });
      run.then(function (r) {
        prog.finish();
        if (!r.ok) return PD.fail(r);
        if (r.failed && r.failed.length) PD.ui.toast(r.failed.length + ' item(s) could not be pasted: ' + r.failed[0].error, 'error');
        if (r.cancelled) PD.ui.toast(t('Cancel'));
        if (c.move && !r.cancelled) PD.clip = { ids: [], move: false };
        changed(r.ids && r.ids[0]);
      });
    }
    function extractSel(here) {
      var s = selected(); if (s.length !== 1 || !PD.isZip(s[0])) return;
      var parent = S.searching ? parentIdOf(s[0].id) : S.loc.id;
      if (here) PD.extractZip(s[0], parent, '', false); else PD.extractZipDialog(s[0], parent);
    }
    function rename() {
      var s = selected(); if (s.length !== 1) return;
      PD.ui.prompt(t('Name'), { title: t('Rename'), value: s[0].name }).then(function (v) {
        if (v === null || v === s[0].name) return; var r = PD.call('fsRename', s[0].id, v); if (!r.ok) return PD.fail(r); changed(r.id);
      });
    }
    function del() {
      var s = selected(); if (!s.length) return;
      var msg = s.length === 1 ? 'Move "' + s[0].name + '" to the Recycle Bin?' : 'Move ' + s.length + ' items to the Recycle Bin?';
      PD.ui.confirm(msg, { title: t('Delete'), ok: t('Delete'), danger: true }).then(function (yes) {
        if (!yes) return;
        var chain = Promise.resolve(), parent = S.loc.id;
        s.forEach(function (e) { chain = chain.then(function () { return PD.acall('fsTrash', e.id, S.searching ? '' : parent); }).then(function (r) { if (r && !r.ok) PD.fail(r); }); });
        chain.then(function () { if (S.searching) { S.search = S.search.filter(function (e) { return !S.sel[e.id]; }); S.sel = {}; render(); PD.emit('bin'); PD.emit('fs:changed'); } else changed(); });
      });
    }
    function sortMenu(anchor) {
      var r = anchor.getBoundingClientRect();
      var mk = function (k, label) { return { label: label, checked: S.sortKey === k, action: function () { S.sortKey = k; PD.put('fx_sort', k); render(); } }; };
      PD.ui.menu(r.left / PD.s, r.bottom / PD.s, [mk('name', t('Name')), mk('modified', t('Date modified')), mk('type', t('Type')), mk('size', t('Size')), { sep: true },
        { label: 'Ascending', checked: S.sortDir === 'asc', action: function () { S.sortDir = 'asc'; PD.put('fx_dir', 'asc'); render(); } },
        { label: 'Descending', checked: S.sortDir === 'desc', action: function () { S.sortDir = 'desc'; PD.put('fx_dir', 'desc'); render(); } }]);
    }
    function setView(v) {
      S.view = v; PD.put('fx_view', v); tView.innerHTML = PD.ic(v === 'details' ? 'details' : 'grid-view') + '<span>' + PD.esc(t('View')) + '</span><span class="fx-chv">' + PD.ic('chevron-down') + '</span>';
      if (isFolderView() || S.searching) render();
    }
    /* View menu: layout plus the desktop size (DPI), so the whole desktop can be made larger or smaller from here. */
    function moreMenu(anchor) {
      var r = anchor.getBoundingClientRect(), has = !!S.shown.length;
      PD.ui.menu(r.left / PD.s, r.bottom / PD.s, [
        { label: t('Select all'), disabled: !has, action: function () { S.shown.forEach(function (x) { S.sel[x.id] = true; }); mark(); } },
        { label: t('Select none'), disabled: !has, action: function () { S.sel = {}; mark(); } },
        { label: t('Invert selection'), disabled: !has, action: function () { var n = {}; S.shown.forEach(function (x) { if (!S.sel[x.id]) n[x.id] = true; }); S.sel = n; mark(); } }
      ]);
    }
    function histMenu(anchor) {
      var r = anchor.getBoundingClientRect(), items = S.back.slice(-8).reverse().map(function (e) { return { label: e.loc.name, icon: 'folder', action: function () { navigate(e.loc); } }; });
      if (!items.length) items = [{ label: t('Recent locations'), disabled: true }];
      PD.ui.menu(r.left / PD.s, r.bottom / PD.s, items);
    }
    function viewMenu(anchor) {
      var r = anchor.getBoundingClientRect(), cur = PD.dpi.get();
      var dpi = PD.dpi.presets.map(function (d) { return { label: PD.dpi.label(d), checked: cur === d, action: function () { PD.dpi.set(d); } }; });
      if (PD.dpi.presets.indexOf(cur) < 0) dpi.unshift({ label: PD.dpi.label(cur), checked: true, disabled: true });
      PD.ui.menu(r.left / PD.s, r.bottom / PD.s, [
        { label: t('Details'), icon: 'details', checked: S.view === 'details', action: function () { setView('details'); } },
        { label: t('Icons'), icon: 'grid-view', checked: S.view === 'grid', action: function () { setView('grid'); } },
        { label: t('Large icons'), icon: 'image', checked: S.view === 'large', action: function () { setView('large'); } },
        { sep: true },
        { label: t('Desktop size (DPI)'), icon: 'desktop', children: dpi }
      ]);
    }
    function itemMenu(x, y) {
      var s = selected(), one = s.length === 1 ? s[0] : null;
      PD.ui.menu(x, y, [
        { label: PD.isZip(one || {}) ? t('Extract all') + '...' : (one && (PD.isVideo(one) || PD.isAudio(one))) ? t('Play') : t('Open'), icon: one && PD.isZip(one) ? 'download' : 'external', disabled: !one, action: function () { if (one && PD.isZip(one)) extractSel(false); else open(one); } },
        one && PD.isZip(one) ? { label: t('Extract here'), icon: 'download', action: function () { extractSel(true); } } : null,
        { label: t('Open with another app'), icon: 'external', disabled: !one || one.isDir, action: function () { var r = PD.call('fsOpenExternal', one.id); if (!r.ok) PD.fail(r); } },
        { sep: true },
        { label: t('Cut'), icon: 'cut', action: function () { clip(true); } }, { label: t('Copy'), icon: 'copy', action: function () { clip(false); } },
        { sep: true },
        { label: t('Rename'), icon: 'edit', disabled: !one, action: rename }, { label: t('Delete'), icon: 'trash', danger: true, action: del },
        { sep: true }, { label: t('Properties'), icon: 'info', disabled: !one, action: function () { PD.fileProps(one.id); } }]);
    }
    function bgMenu(x, y) {
      if (!isFolderView()) return;
      var canPaste = PD.clip && PD.clip.ids && PD.clip.ids.length;
      PD.ui.menu(x, y, [
        { label: t('View'), icon: 'grid-view', children: [{ label: t('Details'), checked: S.view === 'details', action: function () { setView('details'); } }, { label: t('Icons'), checked: S.view === 'grid', action: function () { setView('grid'); } }, { label: t('Large icons'), checked: S.view === 'large', action: function () { setView('large'); } }] },
        { label: t('Sort by'), icon: 'sort', children: [['name', t('Name')], ['modified', t('Date modified')], ['type', t('Type')], ['size', t('Size')]].map(function (k) { return { label: k[1], checked: S.sortKey === k[0], action: function () { S.sortKey = k[0]; PD.put('fx_sort', k[0]); render(); } }; }) },
        { label: t('Refresh'), icon: 'refresh', action: function () { load(S.loc, true); } }, { sep: true },
        { label: t('Paste'), icon: 'paste', disabled: !canPaste, action: paste },
        { label: t('New'), icon: 'plus', children: [{ label: t('New folder'), icon: 'folder', action: newFolder }, { label: t('Text document'), icon: 'notepad', action: newText }] },
        { sep: true }, { label: t('Properties'), icon: 'info', action: function () { PD.fileProps(S.loc.id); } }]);
    }
    PD.ctx(body, function (x, y, e) { if (!e.target.closest('.fx-item')) { S.sel = {}; mark(); bgMenu(x, y); } });
    body.addEventListener('pointerdown', function (e) { if (!e.target.closest('.fx-item') && !e.target.closest('.fx-head') && Object.keys(S.sel).length) { S.sel = {}; mark(); } });

    /* -- search -- */
    searchIn.addEventListener('input', function () { S.filter = searchIn.value; if (S.searching) { S.searching = false; setCrumbs(); } if (isFolderView()) render(); });
    searchIn.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var q = searchIn.value.trim(); if (!q || !S.loc) return;
      var root = /^(L|S|D):/.test(S.loc.id) ? S.loc.id : 'L:';
      PD.clear(body); body.appendChild(PD.ui.empty('search', 'Searching...', ''));
      PD.acall('fsSearch', root, q).then(function (r) {
        if (!r.ok) { PD.fail(r); return load(S.loc, true); }
        S.searching = true; S.search = r.entries || []; S.sel = {}; setCrumbs(); render();
      });
    });

    /* -- keyboard -- */
    win.body.tabIndex = 0;
    win.body.addEventListener('keydown', function (e) {
      if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
      var k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
      if (k === 'enter') { var s = selected(); if (s.length === 1) open(s[0]); }
      else if (k === 'delete') del(); else if (k === 'f2') rename(); else if (k === 'f5') load(S.loc, true);
      else if (k === 'backspace' || (e.altKey && k === 'arrowup')) up();
      else if (c && k === 'c') clip(false); else if (c && k === 'x') clip(true); else if (c && k === 'v') paste();
      else if (c && k === 'a') { e.preventDefault(); S.shown.forEach(function (x) { S.sel[x.id] = true; }); mark(); }
      else if (c && k === 'f') { e.preventDefault(); searchIn.focus(); }
    });

    win.explorer = { navigate: function (a) { S.back.push({ loc: S.loc, trail: S.trail }); S.trail = null; navigate0(a); } };
    function navigate0(a) {
      if (a.id) { var loc = { id: a.id, name: a.name || '' }; if (a.id.indexOf('L:') === 0) loc.trail = trailForLocal(a.id); else if (a.id.indexOf('D:') === 0) loc.trail = trailForDev(a.id); load(loc); }
      else load({ id: a.location || 'home', name: a.location === 'thispc' ? t('This PC') : a.location === 'internal' ? t('Internal Storage') : t('Quick access') });
    }
    win.onBack = function () { if (S.back.length) { go(-1); return true; } return false; };
    win.on('fs:changed', function () { if (S.loc && /^(L|S):/.test(S.loc.id) && !S.searching) load(S.loc, true); });
    win.on('cfg', function (e) { if (e.key === 'lang') { renderSide(); load(S.loc, true); } });
    renderSide();
    navigate0(startLoc || {});
    S.back = [];
  }

  PD.apps.explorer = {
    id: 'explorer', name: 'File Explorer', icon: 'file-explorer', size: [820, 500], min: [520, 320], multi: true,
    mount: function (win) { mountExplorer(win, win.args); },
    onArgs: function (win, a) { if (win.explorer && (a.id || a.location)) win.explorer.navigate(a); },
    onBack: function (win) { return !!(win.onBack && win.onBack()); }
  };
  PD.apps.thispc = {
    id: 'thispc', name: 'This PC', icon: 'this-pc', size: [820, 500], min: [520, 320], multi: false,
    mount: function (win) { mountExplorer(win, { location: 'thispc' }); },
    onBack: function (win) { return !!(win.onBack && win.onBack()); }
  };

  /* ---- file picker dialog (Notepad open / save as) ---------------------------------------------------- */
  /* PD.filePicker({mode:'open'|'save', title, filter:['txt'], name}) -> Promise<{id,name}|{parentId,name}|null> */
  PD.filePicker = function (o) {
    o = o || {};
    var cur = { id: 'L:Documents', name: 'Documents' }, trail = [{ id: 'L:Documents', name: 'Documents' }], entries = [], chosen = null;
    if (o.start && o.start.id) { cur = { id: o.start.id, name: o.start.name || o.start.id.split(/[\/:]/).pop() || 'Folder' }; trail = [cur]; }
    var list = h('div', { class: 'fp-list' }), path = h('div', { class: 'fp-path' });
    var nameIn = h('input', { class: 'input', value: o.name || '', placeholder: t('Name') });
    var rootSel = h('select', { class: 'input select fp-root' });
    function fill() {
      PD.clear(rootSel);
      roots().forEach(function (r) { rootSel.appendChild(h('option', { value: r.id, text: r.kind === 'saf' ? r.name + ' (Android)' : r.kind === 'device' ? t('Internal Storage') : t('Prisma Drive') })); });
      rootSel.addEventListener('change', function () { var v = rootSel.value; var nm = rootSel.options[rootSel.selectedIndex].text; cur = { id: v, name: nm }; trail = [cur]; chosen = null; show(); });
    }
    function show() {
      PD.clear(list); var r = PD.call('fsList', cur.id);
      path.textContent = trail.map(function (x) { return x.name; }).join(' > ');
      if (!r.ok) { list.appendChild(h('div', { class: 'muted fp-empty', text: r.error || 'Cannot open this folder' })); return; }
      entries = sortEntries(r.entries || [], 'name', 'asc');
      if (trail.length > 1) list.appendChild(h('button', { class: 'fp-it', onclick: function () { trail.pop(); cur = trail[trail.length - 1]; chosen = null; show(); } }, h('span', { html: PD.ic('arrow-up') }), '..'));
      var shown = 0;
      entries.forEach(function (e) {
        if (!e.isDir && o.filter && o.filter.indexOf(ext(e.name)) < 0 && o.mode === 'open') return;
        if (!e.isDir && (o.mode === 'save' || o.mode === 'folder')) return;
        shown++;
        var b = h('button', { class: 'fp-it' }, PD.ai(iconFor(e), 'fp-ic'), h('span', { class: 'ellipsis', text: e.name }));
        b.addEventListener('click', function () {
          if (e.isDir) { cur = { id: e.id, name: e.name }; trail.push(cur); chosen = null; show(); }
          else { chosen = e; PD.$$('.fp-it', list).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); nameIn.value = e.name; }
        });
        list.appendChild(b);
      });
      if (!shown) list.appendChild(h('div', { class: 'muted fp-empty', text: t('Empty folder') }));
    }
    fill(); show();
    var err = h('div', { class: 'dlg-err' });
    var body = h('div', { class: 'fp' }, rootSel, path, list, o.mode === 'save' ? nameIn : null, err);
    return PD.ui.dialog({
      title: o.title || (o.mode === 'save' ? 'Save as' : o.mode === 'folder' ? 'Select folder' : 'Open'), body: body, width: 460, enter: false,
      buttons: [{ label: t('Cancel'), value: null }, { label: o.mode === 'save' ? t('Save') : o.mode === 'folder' ? t('Select') : t('Open'), primary: true, value: function () {
        if (o.mode === 'folder') return { parentId: cur.id, name: cur.name };
        if (o.mode === 'save') { var n = nameIn.value.trim(); if (!n) { err.textContent = 'Enter a file name.'; return undefined; } return { parentId: cur.id, name: n }; }
        if (!chosen) { err.textContent = 'Choose a file first.'; return undefined; }
        return { id: chosen.id, name: chosen.name };
      } }]
    }).then(function (v) { return v || null; });
  };
})();
