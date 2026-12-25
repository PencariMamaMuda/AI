/* PrismaDroid dex - desktop surface: icons (system shortcuts + files in Prisma Drive/Desktop), selection, drag, context menu. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var DESK_ID = 'L:Desktop';
  var SIZES = { s: [64, 72], m: [76, 84], l: [92, 100] };
  var D = PD.desktop = { sel: {}, nodes: {}, items: [], binCount: 0 };
  var area, box, rect, drag = null;
  var cachedFiles = [], cachedTrashCount = 0, storageRequest = 0;

  /* shared file clipboard (Explorer and Desktop) */
  PD.clip = PD.clip || { ids: [], move: false };

  D.visibleSystemIcons = function () {
    var def = PD.pers.DEFAULT_ICONS;
    var blocked = PD.pers.BLOCKED_DESKTOP_ICONS || [];
    var list = PD.getJSON('desktop_icons', def);
    /* Remove the old automatic VS Code/GitHub/Discord desktop pins once. Users can
       still add them again manually from Desktop icons settings afterwards. */
    if (!PD.get('desktop_brand_pin_migrated_6216', '')) {
      list = (Array.isArray(list) ? list : def).filter(function (id) {
        return ['vscode', 'github', 'discord'].indexOf(id) < 0;
      });
      PD.put('desktop_icons', list);
      PD.put('desktop_brand_pin_migrated_6216', '1');
    }
    return (Array.isArray(list) ? list : def).filter(function (id) { return PD.apps[id] && blocked.indexOf(id) < 0; });
  };
  D.setSystemIcons = function (list) { PD.put('desktop_icons', list); D.render(); };

  function cell() { var c = SIZES[PD.get('icon_size', 'm')] || SIZES.m; return { w: c[0] + 6, h: c[1] + 6 }; }
  function rows() { return Math.max(1, Math.floor((area.clientHeight - 8) / cell().h)); }
  function posOf(item, idx) {
    var p = PD.getJSON('icon_positions', {})[item.key];
    var c = cell();
    if (p && typeof p.x === 'number') return { x: p.x, y: p.y };
    var r = rows();
    return { x: 6 + Math.floor(idx / r) * c.w, y: 6 + (idx % r) * c.h };
  }

  /* ---- data ------------------------------------------------------------------------------ */
  function sortFiles(entries) {
    return (Array.isArray(entries) ? entries : []).slice().sort(function (a, b) {
      return (b.isDir - a.isDir) || a.name.localeCompare(b.name, undefined, { numeric: true });
    });
  }
  /* Storage Access Framework and trash queries can be slow on large/remote folders. Load them off-thread. */
  D.reloadStorage = function () {
    var request = ++storageRequest;
    return Promise.all([PD.acall('fsListAsync', DESK_ID), PD.acall('trashListAsync')]).then(function (rows) {
      if (request !== storageRequest) return;
      var filesResult = rows[0] || {}, trashResult = rows[1] || {};
      if (filesResult.ok) cachedFiles = sortFiles(filesResult.entries || []);
      if (trashResult.ok) cachedTrashCount = (trashResult.items || []).length;
      D.binCount = cachedTrashCount;
      if (box && PD.stage === 'desktop') D.render();
    }).catch(function (e) { console.warn('Desktop storage refresh failed', e); });
  };

  D.collect = function () {
    var items = D.visibleSystemIcons().map(function (id) {
      var app = PD.apps[id];
      return { key: id, kind: 'sys', app: id, name: app.name, icon: id === 'recyclebin' && cachedTrashCount > 0 ? 'recycle-bin-full' : (app.icon || id) };
    });
    var pinned = PD.getJSON('desktop_app_shortcuts', []), seenPinned = {};
    if (Array.isArray(pinned)) pinned.forEach(function (pkg) {
      if (!pkg || seenPinned[pkg]) return;
      seenPinned[pkg] = true;
      var metadata = PD.getJSON('installed_app_meta', {}), meta = metadata && metadata[pkg] ? metadata[pkg] : {};
      // Use saved shortcut metadata here; PackageManager enumeration is deferred until the app picker opens.
      items.push({ key: 'pkg:' + pkg, kind: 'pkg', pkg: pkg, name: meta.name || pkg.split('.').pop(), icon: 'app-generic' });
    });
    cachedFiles.forEach(function (f) {
      items.push({ key: 'f:' + f.id, kind: 'file', entry: f, name: f.name, icon: f.isDir ? 'folder' : 'file' });
    });
    return items;
  };

  /* ---- rendering ------------------------------------------------------------------------- */
  D.render = function () {
    if (!box) return;
    D.binCount = cachedTrashCount;
    D.items = D.collect();
    PD.clear(box); D.nodes = {};
    var keep = {};
    D.items.forEach(function (it, i) {
      var p = posOf(it, i);
      var iconNode = it.kind === 'pkg' ? h('img', { class: 'dicon-img', alt: '', draggable: 'false', src: PD.genericAppIcon }) : PD.ai(it.icon);
      var el = h('div', { class: 'dicon' + (it.kind !== 'file' ? ' shortcut' : '') + (D.sel[it.key] ? ' sel' : ''), 'data-key': it.key, style: 'left:' + p.x + 'px;top:' + p.y + 'px' },
        iconNode, h('div', { class: 'dicon-label', text: it.kind === 'sys' ? t(it.name) : it.name }));
      if (it.kind === 'pkg') PD.acall('getAppIcon', it.pkg).then(function (r) { if (r && r.ok && el.isConnected) iconNode.src = r.icon; });
      it.pos = p; it.el = el; D.nodes[it.key] = it;
      bindIcon(el, it);
      box.appendChild(el);
      keep[it.key] = true;
    });
    Object.keys(D.sel).forEach(function (k) { if (!keep[k]) delete D.sel[k]; });
  };

  D.refresh = function () {
    if (!box) return;
    box.style.opacity = '.0';
    D.render();
    D.reloadStorage();
    requestAnimationFrame(function () { box.style.transition = 'opacity .18s'; box.style.opacity = '1'; setTimeout(function () { box.style.transition = ''; }, 220); });
  };

  function select(keys, add) {
    if (!add) D.sel = {};
    keys.forEach(function (k) { D.sel[k] = true; });
    Object.keys(D.nodes).forEach(function (k) { D.nodes[k].el.classList.toggle('sel', !!D.sel[k]); });
  }
  D.clearSel = function () { select([], false); };

  function openItem(it) {
    if (it.kind === 'sys') PD.wm.open(it.app);
    else if (it.kind === 'pkg') PD.droid.open(it.pkg);
    else if (it.entry.isDir) PD.wm.open('explorer', { id: it.entry.id, name: it.entry.name });
    else PD.openFile(it.entry);
  }

  /* ---- icon interaction ------------------------------------------------------------------ */
  function bindIcon(el, it) {
    var justDragged = false;
    el.addEventListener('click', function (e) { if (justDragged) { justDragged = false; e.stopImmediatePropagation(); e.stopPropagation(); } }, true);
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation();
      PD.fly.close(); PD.ui.closeMenu();
      if (!D.sel[it.key]) select([it.key], e.ctrlKey || e.metaKey);
      var start = { x: e.clientX, y: e.clientY }, moved = false;
      var group = Object.keys(D.sel).map(function (k) { return D.nodes[k]; }).filter(Boolean);
      var origin = group.map(function (g) { return { x: g.pos.x, y: g.pos.y }; });
      function mv(ev) {
        var dx = (ev.clientX - start.x) / PD.s, dy = (ev.clientY - start.y) / PD.s;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 7) return;
        moved = true;
        group.forEach(function (g, i) {
          g.el.classList.add('dragging');
          g.el.style.left = (origin[i].x + dx) + 'px'; g.el.style.top = (origin[i].y + dy) + 'px';
        });
      }
      function up(ev) {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (!moved) return;
        justDragged = true; setTimeout(function () { justDragged = false; }, 60);
        var dx = (ev.clientX - start.x) / PD.s, dy = (ev.clientY - start.y) / PD.s;
        dropGroup(group, origin, dx, dy);
      }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    PD.dbl(el, function () { openItem(it); });
    PD.ctx(el, function (x, y) {
      if (!D.sel[it.key]) select([it.key], false);
      iconMenu(it, x, y);
    });
  }

  /* snap dragged icons to the grid and avoid overlapping other icons */
  function dropGroup(group, origin, dx, dy) {
    var c = cell(), pos = PD.getJSON('icon_positions', {});
    var moving = {}; group.forEach(function (g) { moving[g.key] = true; });
    var taken = {};
    D.items.forEach(function (it) { if (!moving[it.key]) taken[Math.round((it.pos.x - 6) / c.w) + ',' + Math.round((it.pos.y - 6) / c.h)] = true; });
    var maxCol = Math.max(0, Math.floor((area.clientWidth - 6) / c.w) - 1), maxRow = rows() - 1;
    group.forEach(function (g, i) {
      var col = PD.clamp(Math.round((origin[i].x + dx - 6) / c.w), 0, maxCol);
      var row = PD.clamp(Math.round((origin[i].y + dy - 6) / c.h), 0, maxRow);
      var guard = 0;
      while (taken[col + ',' + row] && guard++ < 400) { row++; if (row > maxRow) { row = 0; col = Math.min(col + 1, maxCol); } }
      taken[col + ',' + row] = true;
      g.pos = { x: 6 + col * c.w, y: 6 + row * c.h };
      pos[g.key] = g.pos;
      g.el.classList.remove('dragging');
      g.el.style.left = g.pos.x + 'px'; g.el.style.top = g.pos.y + 'px';
    });
    PD.put('icon_positions', pos);
  }

  D.resetLayout = function () { PD.put('icon_positions', {}); D.render(); };
  D.sortBy = function (how) {
    var items = D.collect();
    items.sort(function (a, b) {
      if (how === 'type') return (a.kind === b.kind ? 0 : (a.kind === 'sys' ? -1 : 1)) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
    var r = rows(), c = cell(), pos = {};
    items.forEach(function (it, i) { pos[it.key] = { x: 6 + Math.floor(i / r) * c.w, y: 6 + (i % r) * c.h }; });
    PD.put('icon_positions', pos); D.render();
  };

  /* ---- rubber-band selection ------------------------------------------------------------- */
  function bindArea() {
    area.addEventListener('pointerdown', function (e) {
      if (e.target !== area && e.target !== box) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      PD.fly.close(); PD.ui.closeMenu();
      if (PD.taskView.open) PD.taskView.close();
      var ar = area.getBoundingClientRect();
      var sx = (e.clientX - ar.left) / PD.s, sy = (e.clientY - ar.top) / PD.s, active = false;
      var base = e.ctrlKey ? Object.assign({}, D.sel) : {};
      if (!e.ctrlKey) select([], false);
      function mv(ev) {
        var cx = (ev.clientX - ar.left) / PD.s, cy = (ev.clientY - ar.top) / PD.s;
        if (!active && Math.abs(cx - sx) + Math.abs(cy - sy) < 6) return;
        active = true;
        var l = Math.min(sx, cx), tp = Math.min(sy, cy), w = Math.abs(cx - sx), hh = Math.abs(cy - sy);
        rect.hidden = false; rect.style.cssText = 'left:' + l + 'px;top:' + tp + 'px;width:' + w + 'px;height:' + hh + 'px';
        var c = cell(), keys = Object.keys(base);
        D.items.forEach(function (it) {
          var ix = it.pos.x, iy = it.pos.y;
          if (ix < l + w && ix + c.w - 6 > l && iy < tp + hh && iy + c.h - 6 > tp) keys.push(it.key);
        });
        select(keys, false);
      }
      function up() { rect.hidden = true; document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); }
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    PD.ctx(area, function (x, y, e) {
      if (e.target !== area && e.target !== box) return;
      desktopMenu(x, y);
    });
  }

  /* ---- menus ------------------------------------------------------------------------------ */
  function selectedFiles() {
    return Object.keys(D.sel).map(function (k) { return D.nodes[k]; }).filter(function (n) { return n && n.kind === 'file'; });
  }
  function iconMenu(it, x, y) {
    var items = [{ label: t('Open'), icon: 'external', action: function () { openItem(it); } }];
    if (it.kind === 'pkg') {
      items.push.apply(items, [{ sep: true }].concat(PD.droid.shortcutMenuItems(it.pkg)));
      items.push({ sep: true }, { label: t('Remove from desktop'), icon: 'eye-off', action: function () { PD.droid.remove(it.pkg); } });
    } else if (it.kind === 'sys') {
      if (it.app === 'recyclebin') items.push({ label: t('Empty Recycle Bin'), icon: 'empty-bin', disabled: D.binCount === 0, action: function () { PD.recycle && PD.recycle.empty(); } });
      items.push({ sep: true }, { label: t('Remove from desktop'), icon: 'eye-off', action: function () {
        D.setSystemIcons(D.visibleSystemIcons().filter(function (id) { return id !== it.app; }));
      } });
    } else {
      var files = selectedFiles();
      items.push({ sep: true },
        { label: t('Cut'), icon: 'cut', action: function () { PD.clip = { ids: files.map(function (f) { return f.entry.id; }), move: true }; } },
        { label: t('Copy'), icon: 'copy', action: function () { PD.clip = { ids: files.map(function (f) { return f.entry.id; }), move: false }; } },
        { sep: true },
        { label: t('Rename'), icon: 'edit', disabled: files.length !== 1, action: function () { renameFile(it); } },
        { label: t('Delete'), icon: 'trash', danger: true, action: function () { deleteFiles(files); } },
        { sep: true },
        { label: t('Properties'), icon: 'info', disabled: files.length !== 1, action: function () { PD.fileProps(it.entry.id); } });
    }
    PD.ui.menu(x, y, items);
  }
  function desktopMenu(x, y) {
    var sz = PD.get('icon_size', 'm');
    var canPaste = PD.clip && PD.clip.ids && PD.clip.ids.length > 0;
    PD.ui.menu(x, y, [
      { label: t('Add app to desktop'), icon: 'plus', action: function () { PD.droid.picker(); } },
      { label: t('Widgets'), icon: 'layers', children: PD.widgets ? PD.widgets.menuItems() : [] },
      { label: t('View'), icon: 'grid-view', children: [
        { label: t('Large'), checked: sz === 'l', action: function () { PD.put('icon_size', 'l'); D.render(); } },
        { label: t('Medium'), checked: sz === 'm', action: function () { PD.put('icon_size', 'm'); D.render(); } },
        { label: t('Small'), checked: sz === 's', action: function () { PD.put('icon_size', 's'); D.render(); } },
        { sep: true },
        { label: t('Show desktop icons'), checked: PD.getBool('icons_visible', true), action: function () { PD.put('icons_visible', !PD.getBool('icons_visible', true)); } }
      ] },
      { label: t('Sort by'), icon: 'sort', children: [
        { label: t('Name'), action: function () { D.sortBy('name'); } },
        { label: t('Type'), action: function () { D.sortBy('type'); } },
        { label: 'Reset layout', action: D.resetLayout }
      ] },
      { label: t('Refresh'), icon: 'refresh', action: D.refresh },
      { sep: true },
      { label: t('Paste'), icon: 'paste', disabled: !canPaste, action: pasteHere },
      { label: t('New'), icon: 'plus', children: [
        { label: t('New folder'), icon: 'folder', action: newFolder },
        { label: 'Text document', icon: 'notepad', action: newText }
      ] },
      { sep: true },
      { label: t('Display settings'), icon: 'desktop', action: function () { PD.wm.open('settings', { page: 'display' }); } },
      { label: t('Personalize'), icon: 'brush', action: function () { PD.wm.open('settings', { page: 'background' }); } }
    ]);
  }

  /* ---- file actions on the desktop ------------------------------------------------------- */
  function afterChange(selectKey) { D.render(); PD.emit('bin'); if (selectKey) select([selectKey], false); }
  function newFolder() {
    PD.ui.prompt(t('Name'), { title: t('New folder'), value: t('New folder'), ok: t('Create') }).then(function (v) {
      if (v === null) return;
      var r = PD.call('fsMkdir', DESK_ID, v);
      if (!r.ok) return PD.fail(r);
      afterChange('f:' + r.id);
    });
  }
  function newText() {
    var r = PD.call('fsCreateFile', DESK_ID, 'New Text Document.txt', 'text/plain', '');
    if (!r.ok) return PD.fail(r);
    afterChange('f:' + r.id);
  }
  function renameFile(it) {
    PD.ui.prompt(t('Name'), { title: t('Rename'), value: it.entry.name }).then(function (v) {
      if (v === null || v === it.entry.name) return;
      var r = PD.call('fsRename', it.entry.id, v);
      if (!r.ok) return PD.fail(r);
      afterChange('f:' + r.id);
    });
  }
  function deleteFiles(files) {
    if (!files.length) return;
    var msg = files.length === 1 ? 'Move "' + files[0].name + '" to the Recycle Bin?' : 'Move ' + files.length + ' items to the Recycle Bin?';
    PD.ui.confirm(msg, { title: t('Delete'), ok: t('Delete'), danger: true }).then(function (yes) {
      if (!yes) return;
      var chain = Promise.resolve();
      files.forEach(function (f) { chain = chain.then(function () { return PD.acall('fsTrash', f.entry.id, DESK_ID); }).then(function (r) { if (r && !r.ok) PD.fail(r); }); });
      chain.then(function () { afterChange(); });
    });
  }
  function pasteHere() {
    var c = PD.clip;
    if (!c.ids.length) return;
    PD.acall('fsPaste', JSON.stringify(c.ids), DESK_ID, !!c.move).then(function (r) {
      if (!r.ok) return PD.fail(r);
      if (r.failed && r.failed.length) PD.ui.toast(r.failed.length + ' item(s) could not be pasted: ' + r.failed[0].error, 'error');
      if (c.move) PD.clip = { ids: [], move: false };
      afterChange();
      PD.emit('fs:changed');
    });
  }

  /* ---- keyboard --------------------------------------------------------------------------- */
  document.addEventListener('keydown', function (e) {
    if (!area || PD.stage !== 'desktop') return;
    var tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    if (PD.wm.visible().length || document.querySelector('.scrim')) return;
    var keys = Object.keys(D.sel);
    if (e.key === 'Enter' && keys.length) { keys.forEach(function (k) { if (D.nodes[k]) openItem(D.nodes[k]); }); }
    else if (e.key === 'Delete') deleteFiles(selectedFiles());
    else if (e.key === 'F2' && keys.length === 1 && D.nodes[keys[0]].kind === 'file') renameFile(D.nodes[keys[0]]);
    else if (e.key === 'F5') D.refresh();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); select(Object.keys(D.nodes), false); }
  });

  /* ---- lifecycle -------------------------------------------------------------------------- */
  D.init = function () {
    area = document.getElementById('desktop-area'); box = document.getElementById('desktop-icons'); rect = document.getElementById('select-rect');
    if (!area.dataset.bound) { area.dataset.bound = '1'; bindArea(); }
    D.sel = {};
    D.render();
    D.reloadStorage();
  };
  PD.on('bin', function () { if (box && PD.stage === 'desktop') D.reloadStorage(); });
  PD.on('fs:changed', function () { if (box && PD.stage === 'desktop') D.reloadStorage(); });
  PD.on('resize', function () { if (box && PD.stage === 'desktop') D.render(); });
  PD.on('cfg', function (e) { if (box && (e.key === 'icon_size' || e.key === 'desktop_icons' || e.key === 'lang')) D.render(); });
})();
