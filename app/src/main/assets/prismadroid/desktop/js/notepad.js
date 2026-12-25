/* PrismaDroid dex - Notepad: notes in SQLite (auto-save) plus text files opened from Prisma Drive / shared Android folders. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var TEXT_EXT = ['txt', 'md', 'log', 'json', 'csv'];

  function derive(content) {
    var lines = String(content || '').split('\n');
    for (var i = 0; i < lines.length; i++) { var l = lines[i].trim(); if (l) return l.length > 40 ? l.slice(0, 40) : l; }
    return t('Untitled');
  }

  function mount(win) {
    var S = {
      notes: [], filter: '', cur: { kind: 'note', id: null, title: t('Untitled'), auto: true },
      dirty: false, saveTimer: null, status: 'saved', sideOpen: false, readonly: false, font: PD.getNum('np_font', 14), wrap: PD.getBool('np_wrap', true)
    };
    var ta = h('textarea', { class: 'np-text', spellcheck: 'false', 'aria-label': t('Note text'), placeholder: t('Start typing…') });
    var banner = h('div', { class: 'np-banner', hidden: true });
    var search = h('input', { class: 'input', type: 'search', placeholder: t('Search notes'), 'aria-label': t('Search notes') });
    var listEl = h('div', { class: 'np-list app-scroll' });
    var side = h('aside', { class: 'np-side' }, h('div', { class: 'np-search' }, search), listEl);
    var stMode = h('span'), stPos = h('span'), stWords = h('span'), stChars = h('span'), stSave = h('span', { class: 'np-save' });
    var status = h('div', { class: 'app-status' }, stMode, h('span', { class: 'sp' }), stPos, stWords, stChars, stSave);
    var editor = h('section', { class: 'np-edit' }, banner, ta);

    function tb(icon, label, fn, cls) {
      return h('button', { class: 'ibtn' + (cls ? ' ' + cls : ''), title: label, 'aria-label': label, html: PD.ic(icon), onclick: fn });
    }
    var bSide = tb('list', t('Notes list'), function () { S.sideOpen = !S.sideOpen; layout(); });
    var bWrap = tb('text', t('Word wrap'), function () { S.wrap = !S.wrap; PD.put('np_wrap', S.wrap); applyView(); });
    var bRename = tb('edit', t('Rename'), function () { rename(); });
    var bDel = tb('trash', t('Delete note'), function () { del(); });
    var bSave = tb('save', t('Save') + ' (Ctrl+S)', function () { saveExplicit(); });
    var tbar = h('div', { class: 'app-toolbar np-tools' },
      bSide,
      tb('plus', t('New note') + ' (Ctrl+N)', function () { newNote(true); }),
      tb('folder', t('Open file…') + ' (Ctrl+O)', function () { openPicker(); }),
      bSave,
      tb('download', t('Save as file…'), function () { saveAs(); }),
      h('span', { class: 'vsep' }),
      bRename, bDel,
      h('span', { class: 'vsep' }),
      bWrap,
      h('button', { class: 'ibtn np-font', title: t('Smaller text'), 'aria-label': t('Smaller text'), text: 'A−', onclick: function () { fontStep(-1); } }),
      h('button', { class: 'ibtn np-font', title: t('Larger text'), 'aria-label': t('Larger text'), text: 'A+', onclick: function () { fontStep(1); } }));
    var root = h('div', { class: 'np' }, tbar, h('div', { class: 'np-main' }, side, editor), status);
    win.body.appendChild(root);

    /* ---- view ------------------------------------------------------------------------------ */
    function applyView() {
      ta.style.fontSize = S.font + 'px';
      ta.style.whiteSpace = S.wrap ? 'pre-wrap' : 'pre';
      ta.setAttribute('wrap', S.wrap ? 'soft' : 'off');
      ta.style.overflowX = S.wrap ? 'hidden' : 'auto';
      bWrap.classList.toggle('on', S.wrap);
    }
    function fontStep(d) { S.font = PD.clamp(S.font + d * 1, 10, 32); PD.put('np_font', S.font); applyView(); }
    function layout() {
      var narrow = win.body.clientWidth < 560;
      root.classList.toggle('narrow', narrow);
      root.classList.toggle('side-open', !narrow || S.sideOpen);
      bSide.style.display = narrow ? '' : 'none';
    }
    function updateStats() {
      var v = ta.value, pos = ta.selectionStart || 0, before = v.slice(0, pos).split('\n');
      stPos.textContent = t('Ln') + ' ' + before.length + ', ' + t('Col') + ' ' + (before[before.length - 1].length + 1);
      var words = v.trim() ? v.trim().split(/\s+/).length : 0;
      stWords.textContent = words + ' ' + t('words');
      stChars.textContent = v.length + ' ' + t('characters');
    }
    function setStatus(s) {
      S.status = s;
      stSave.textContent = s === 'saving' ? t('Saving…') : s === 'dirty' ? t('Unsaved changes') : s === 'readonly' ? t('Read-only') : t('Saved');
      stSave.className = 'np-save ' + s;
    }
    function refreshMode() {
      var f = S.cur.kind === 'file';
      stMode.textContent = f ? t('Editing file') + ': ' + S.cur.name : t('Note');
      win.setTitle((f ? S.cur.name : S.cur.title) + ' - ' + t('Notepad'));
      bDel.classList.toggle('disabled', f);
      bDel.disabled = f;
      bSave.title = (f ? t('Save file') : t('Save')) + ' (Ctrl+S)';
      banner.hidden = !(f || S.readonly);
      if (f) {
        banner.textContent = S.readonly ? t('This file is larger than the editor limit, so only part of it was loaded. It is open read-only to protect the original.')
          : t('You are editing a file on your storage. Use Save (Ctrl+S) to write your changes back.');
        banner.className = 'np-banner' + (S.readonly ? ' warn' : '');
      }
      ta.readOnly = S.readonly;
    }

    /* ---- notes list -------------------------------------------------------------------------- */
    function loadList() {
      var r = PD.call('listNotes');
      S.notes = r.ok ? (r.notes || []) : [];
      renderList();
    }
    function renderList() {
      PD.clear(listEl);
      var q = S.filter.toLowerCase();
      var items = S.notes.filter(function (n) { return !q || (n.title || '').toLowerCase().indexOf(q) >= 0 || (n.preview || '').toLowerCase().indexOf(q) >= 0; });
      if (!items.length) { listEl.appendChild(PD.ui.empty('notepad', q ? t('No matching notes') : t('No notes yet'), q ? '' : t('Press + to write your first note.'))); return; }
      items.forEach(function (n) {
        var el = h('div', { class: 'np-item' + (S.cur.kind === 'note' && S.cur.id === n.id ? ' on' : ''), tabindex: '0', role: 'button' },
          h('div', { class: 'np-it' + ' ellipsis', text: n.title || t('Untitled') }),
          h('div', { class: 'np-ip ellipsis', text: (PD.fmt.date(new Date(n.updatedAt), { month: 'short', day: 'numeric' })) + '  ' + (n.preview || '').replace(/\s+/g, ' ').slice(0, 60) }));
        el.addEventListener('click', function () { flush(); openNote(n.id); if (S.sideOpen) { S.sideOpen = false; layout(); } });
        PD.ctx(el, function (x, y) {
          PD.ui.menu(x, y, [
            { label: t('Open'), icon: 'external', action: function () { flush(); openNote(n.id); } },
            { label: t('Rename'), icon: 'edit', action: function () { renameNote(n.id, n.title); } },
            { sep: true },
            { label: t('Delete'), icon: 'trash', danger: true, action: function () { deleteNote(n.id, n.title); } }
          ]);
        });
        listEl.appendChild(el);
      });
    }
    search.addEventListener('input', function () { S.filter = search.value; renderList(); });

    /* ---- open / new ----------------------------------------------------------------------- */
    function setText(v) { ta.value = v; S.dirty = false; ta.scrollTop = 0; updateStats(); }
    function newNote(focus) {
      flush();
      S.cur = { kind: 'note', id: null, title: t('Untitled'), auto: true }; S.readonly = false;
      setText(''); setStatus('saved'); refreshMode(); renderList();
      if (focus) ta.focus();
    }
    function openNote(id) {
      var r = PD.call('getNote', String(id));
      if (!r.ok) { PD.fail(r, t('That note could not be opened.')); loadList(); return false; }
      S.cur = { kind: 'note', id: r.id, title: r.title || t('Untitled'), auto: !r.title || r.title === derive(r.content) || r.title === t('Untitled') };
      S.readonly = false;
      setText(r.content || ''); setStatus('saved'); refreshMode(); renderList();
      return true;
    }
    function openFile(fileId, name) {
      flush();
      var r = PD.call('fsReadText', fileId);
      if (!r.ok) { PD.fail(r, t('That file could not be opened.')); return; }
      S.cur = { kind: 'file', fileId: fileId, name: r.name || name || fileId };
      S.readonly = !!r.truncated;
      setText(r.text || ''); setStatus(S.readonly ? 'readonly' : 'saved'); refreshMode(); renderList();
      PD.recent.add({ type: 'file', id: fileId, name: S.cur.name });
    }
    function openPicker() {
      if (!PD.filePicker) { PD.ui.toast(t('The file picker is not available yet.'), 'error'); return; }
      PD.filePicker({ mode: 'open', title: t('Open text file'), filter: TEXT_EXT }).then(function (f) { if (f && f.id) openFile(f.id, f.name); });
    }

    /* ---- saving ----------------------------------------------------------------------------- */
    function scheduleSave() {
      S.dirty = true;
      if (S.readonly) return;
      if (S.cur.kind === 'file') { setStatus('dirty'); return; }
      setStatus('saving');
      clearTimeout(S.saveTimer);
      S.saveTimer = setTimeout(saveNote, 700);
    }
    function saveNote() {
      clearTimeout(S.saveTimer); S.saveTimer = null;
      if (S.cur.kind !== 'note' || !S.dirty) return true;
      var content = ta.value;
      if (S.cur.id === null && !content.trim()) { S.dirty = false; setStatus('saved'); return true; }
      if (S.cur.auto) S.cur.title = derive(content);
      var o = { title: S.cur.title, content: content };
      if (S.cur.id !== null) o.id = S.cur.id;
      var r = PD.call('saveNote', JSON.stringify(o));
      if (!r.ok) { setStatus('dirty'); PD.fail(r, t('The note could not be saved.')); return false; }
      S.cur.id = r.id; S.dirty = false; setStatus('saved'); refreshMode();
      PD.emit('notes:changed', { from: win.id });
      loadList();
      return true;
    }
    function saveFile() {
      if (S.readonly) { PD.ui.toast(t('This file is read-only.'), 'error'); return false; }
      var r = PD.call('fsWriteText', S.cur.fileId, ta.value);
      if (!r.ok) { PD.fail(r, t('The file could not be saved.')); return false; }
      S.dirty = false; setStatus('saved'); PD.emit('fs:changed');
      PD.ui.toast(t('File saved'));
      return true;
    }
    function saveExplicit() {
      if (S.cur.kind === 'file') return saveFile();
      if (!ta.value.trim() && S.cur.id === null) { PD.ui.toast(t('Nothing to save yet.')); return true; }
      S.dirty = true; var ok = saveNote(); if (ok) PD.ui.toast(t('Note saved')); return ok;
    }
    function flush() { if (S.cur.kind === 'note' && S.dirty) saveNote(); }
    function saveAs() {
      if (!PD.filePicker) { PD.ui.toast(t('The file picker is not available yet.'), 'error'); return; }
      var base = (S.cur.kind === 'file' ? S.cur.name : (S.cur.title || 'note').replace(/[\\\/:*?"<>|]+/g, '_')) || 'note';
      if (!/\.[a-z0-9]{1,5}$/i.test(base)) base += '.txt';
      PD.filePicker({ mode: 'save', title: t('Save as file'), name: base }).then(function (d) {
        if (!d || !d.name) return;
        var name = d.name; if (!/\.[a-z0-9]{1,5}$/i.test(name)) name += '.txt';
        var r = PD.call('fsCreateFile', d.parentId, name, 'text/plain', ta.value);
        if (!r.ok) { PD.fail(r, t('The file could not be saved.')); return; }
        PD.emit('fs:changed');
        PD.ui.toast(t('Saved as') + ' ' + (r.name || name));
        if (r.id) { flush(); S.cur = { kind: 'file', fileId: r.id, name: r.name || name }; S.readonly = false; S.dirty = false; setStatus('saved'); refreshMode(); renderList(); }
      });
    }

    /* ---- rename / delete ---------------------------------------------------------------------- */
    function renameNote(id, cur) {
      PD.ui.prompt(t('Note title'), { title: t('Rename'), value: cur || '', max: 120, ok: t('Rename'), validate: function (v) { return v.trim() ? '' : t('Enter a title.'); } }).then(function (v) {
        if (v === null) return;
        if (S.cur.kind === 'note' && S.cur.id === id) { S.cur.title = v.trim(); S.cur.auto = false; S.dirty = true; saveNote(); refreshMode(); return; }
        var r = PD.call('saveNote', JSON.stringify({ id: id, title: v.trim() }));
        if (!r.ok) PD.fail(r); else { PD.emit('notes:changed', { from: win.id }); loadList(); }
      });
    }
    function rename() {
      if (S.cur.kind === 'file') {
        PD.ui.prompt(t('File name'), { title: t('Rename'), value: S.cur.name, max: 120 }).then(function (v) {
          if (v === null || !v.trim() || v === S.cur.name) return;
          var r = PD.call('fsRename', S.cur.fileId, v.trim());
          if (!r.ok) return PD.fail(r);
          S.cur.fileId = r.id || S.cur.fileId; S.cur.name = r.name || v.trim(); refreshMode(); PD.emit('fs:changed');
        });
        return;
      }
      if (S.cur.id === null) { if (!ta.value.trim()) { PD.ui.toast(t('Write something first, then rename the note.')); return; } S.dirty = true; saveNote(); }
      renameNote(S.cur.id, S.cur.title);
    }
    function deleteNote(id, title) {
      PD.ui.confirm(t('Delete this note?') + '\n"' + (title || t('Untitled')) + '"', { title: t('Delete note'), ok: t('Delete'), danger: true }).then(function (yes) {
        if (!yes) return;
        var r = PD.call('deleteNote', String(id));
        if (!r.ok) return PD.fail(r);
        PD.emit('notes:changed', { from: win.id });
        if (S.cur.kind === 'note' && S.cur.id === id) { S.cur = { kind: 'note', id: null, title: t('Untitled'), auto: true }; setText(''); S.dirty = false; setStatus('saved'); }
        loadList();
        if (S.cur.id === null && S.notes.length && S.cur.kind === 'note' && !ta.value) openNote(S.notes[0].id); else refreshMode();
      });
    }
    function del() { if (S.cur.kind === 'note' && S.cur.id !== null) deleteNote(S.cur.id, S.cur.title); else if (S.cur.kind === 'note') newNote(true); }

    /* ---- editor events ------------------------------------------------------------------------ */
    ta.addEventListener('input', function () { scheduleSave(); updateStats(); });
    ['keyup', 'click', 'select', 'focus'].forEach(function (ev) { ta.addEventListener(ev, updateStats); });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' && !e.ctrlKey && !S.readonly) {
        e.preventDefault();
        var s = ta.selectionStart, en = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '\t' + ta.value.slice(en);
        ta.selectionStart = ta.selectionEnd = s + 1;
        scheduleSave(); updateStats();
      }
    });
    function onKey(e) {
      if (!win.el.classList.contains('active') || win.min || !(e.ctrlKey || e.metaKey)) return;
      var k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); saveExplicit(); }
      else if (k === 'n') { e.preventDefault(); newNote(true); }
      else if (k === 'o') { e.preventDefault(); openPicker(); }
    }
    document.addEventListener('keydown', onKey);

    /* ---- lifecycle -------------------------------------------------------------------------- */
    win.on('notes:changed', function (d) { if (d && d.from !== win.id) loadList(); });
    win.on('session:stop', flush);
    win.on('win:resized', function (w) { if (w === win) layout(); });
    win.on('win:geom', function (w) { if (w === win) layout(); });
    win.on('host:pause', flush);
    var offHost = PD.native.on('host', function (d) { if (d && d.state === 'pause') flush(); });
    win.onClose(function () { document.removeEventListener('keydown', onKey); offHost(); flush(); clearTimeout(S.saveTimer); });
    win.np = { state: S, flush: flush, openFile: openFile, openNote: openNote };
    win.npOpen = function (args) {
      args = args || {};
      if (args.fileId) openFile(args.fileId, args.name);
      else if (args.noteId !== undefined && args.noteId !== null) { flush(); openNote(args.noteId); }
    };

    applyView(); loadList(); layout();
    var a = win.args || {};
    if (a.fileId) openFile(a.fileId, a.name);
    else if (a.noteId !== undefined && a.noteId !== null) { if (!openNote(a.noteId)) newNote(false); }
    else if (S.notes.length) openNote(S.notes[0].id);
    else { refreshMode(); setStatus('saved'); updateStats(); }
    if (!PD.isTouch) ta.focus();
  }

  PD.apps.notepad = {
    id: 'notepad', name: 'Notepad', icon: 'notepad', size: [760, 500], min: [340, 260], multi: true, mount: mount,
    onArgs: function (win, args) { if (win.npOpen) win.npOpen(args); },
    onBack: function (win) {
      if (win.np && win.np.state.sideOpen) { win.np.state.sideOpen = false; win.el.querySelector('.np').classList.remove('side-open'); return true; }
      return false;
    },
    beforeClose: function (win) {
      var np = win.np;
      if (!np) return true;
      np.flush();
      var S = np.state;
      if (S.cur.kind === 'file' && S.dirty && !S.readonly && !win._npConfirmed) {
        PD.ui.dialog({
          title: t('Unsaved changes'), body: t('Save changes to') + ' "' + S.cur.name + '"?',
          buttons: [{ label: t('Cancel'), value: 'cancel' }, { label: t('Discard'), value: 'discard', danger: true }, { label: t('Save'), value: 'save', primary: true }]
        }).then(function (v) {
          if (v === 'save') { var r = PD.call('fsWriteText', S.cur.fileId, win.body.querySelector('.np-text').value); if (!r.ok) { PD.fail(r); return; } }
          if (v === 'save' || v === 'discard') { win._npConfirmed = true; PD.wm.close(win); }
        });
        return false;
      }
      return true;
    }
  };

  if (PD.i18nAdd) PD.i18nAdd({
    'Note text': 'Teks catatan', 'Start typing…': 'Mulai mengetik…', 'Search notes': 'Cari catatan', 'Notes list': 'Daftar catatan', 'Word wrap': 'Bungkus kata',
    'Delete note': 'Hapus catatan', 'New note': 'Catatan baru', 'Open file…': 'Buka file…', 'Save as file…': 'Simpan sebagai file…', 'Smaller text': 'Teks lebih kecil',
    'Larger text': 'Teks lebih besar', 'Ln': 'Brs', 'Col': 'Kol', 'words': 'kata', 'characters': 'karakter', 'Saving…': 'Menyimpan…', 'Unsaved changes': 'Perubahan belum disimpan',
    'Read-only': 'Hanya-baca', 'Editing file': 'Mengedit file', 'Note': 'Catatan', 'No matching notes': 'Tidak ada catatan yang cocok', 'No notes yet': 'Belum ada catatan',
    'Press + to write your first note.': 'Tekan + untuk menulis catatan pertama.', 'Open text file': 'Buka file teks', 'Save as file': 'Simpan sebagai file',
    'File saved': 'File tersimpan', 'Note saved': 'Catatan tersimpan', 'Nothing to save yet.': 'Belum ada yang disimpan.', 'Saved as': 'Disimpan sebagai',
    'Note title': 'Judul catatan', 'Enter a title.': 'Masukkan judul.', 'File name': 'Nama file', 'Delete this note?': 'Hapus catatan ini?', 'Save file': 'Simpan file',
    'Discard': 'Buang', 'Save changes to': 'Simpan perubahan ke', 'This file is read-only.': 'File ini hanya-baca.', 'The note could not be saved.': 'Catatan tidak dapat disimpan.',
    'The file could not be saved.': 'File tidak dapat disimpan.', 'That note could not be opened.': 'Catatan tidak dapat dibuka.', 'That file could not be opened.': 'File tidak dapat dibuka.',
    'The file picker is not available yet.': 'Pemilih file belum tersedia.', 'Write something first, then rename the note.': 'Tulis sesuatu dulu, lalu ganti nama catatan.',
    'You are editing a file on your storage. Use Save (Ctrl+S) to write your changes back.': 'Anda mengedit file di penyimpanan. Gunakan Simpan (Ctrl+S) untuk menulis perubahan.',
    'This file is larger than the editor limit, so only part of it was loaded. It is open read-only to protect the original.': 'File ini lebih besar dari batas editor sehingga hanya sebagian dimuat. File dibuka hanya-baca untuk melindungi aslinya.'
  });
})();
