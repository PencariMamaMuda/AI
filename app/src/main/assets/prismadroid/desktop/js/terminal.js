/* PrismaDroid dex - Terminal. A shell for Prisma Drive (~) and the phone's storage (/sdcard).
 * Command execution is delegated exclusively to an authenticated Termux Bash PTY. The legacy local
 * file-command implementation remains in source for compatibility but is not used by this terminal path.
 * Window layout follows the macOS style of the supplied picture: traffic lights, dark sidebar, centred
 * segmented switch (Terminal | History) and a search field on the right. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  PD.i18nAdd && PD.i18nAdd({ 'Terminal': 'Terminal', 'Sessions': 'Sesi', 'Places': 'Lokasi', 'Commands': 'Perintah', 'History': 'Riwayat', 'New Session': 'Sesi Baru' });

  /* ---- pure helpers (also used by tests) ------------------------------------------------------ */
  function tokenize(line) {
    var out = [], cur = '', q = null, has = false, i, c;
    for (i = 0; i < line.length; i++) {
      c = line.charAt(i);
      if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < line.length) cur += line.charAt(++i); else cur += c; continue; }
      if (c === '"' || c === "'") { q = c; has = true; continue; }
      if (c === '\\' && i + 1 < line.length) { cur += line.charAt(++i); has = true; continue; }
      if (c === ' ' || c === '\t') { if (cur || has) { out.push(cur); cur = ''; has = false; } continue; }
      if (c === '>' && !q) {
        if (cur || has) { out.push(cur); cur = ''; has = false; }
        if (line.charAt(i + 1) === '>') { out.push('>>'); i++; } else out.push('>');
        continue;
      }
      cur += c;
    }
    if (cur || has) out.push(cur);
    return out;
  }
  function split(id) { return { pre: id.slice(0, 2), parts: id.slice(2).split('/').filter(Boolean) }; }
  function joinId(pre, parts) { return pre + parts.join('/'); }
  function parentOf(id) { var s = split(id); s.parts.pop(); return joinId(s.pre, s.parts); }
  function childId(id, name) { var s = split(id); s.parts.push(name); return joinId(s.pre, s.parts); }
  function baseName(id) { var s = split(id); return s.parts.length ? s.parts[s.parts.length - 1] : (s.pre === 'D:' ? 'sdcard' : '~'); }
  function label(id) {
    var s = split(id), rel = s.parts.join('/');
    if (s.pre === 'D:') return '/sdcard' + (rel ? '/' + rel : '');
    return '~' + (rel ? '/' + rel : '');
  }
  /* Resolves a path typed by the person into a location id. Returns null for places the terminal cannot reach. */
  function resolve(path, cwd) {
    var pre, parts;
    if (!path || path === '~') return 'L:';
    if (path === '~' || path.indexOf('~/') === 0) { pre = 'L:'; parts = path.slice(2).split('/'); }
    else if (/^\/sdcard(\/|$)/.test(path)) { pre = 'D:'; parts = path.slice(7).split('/'); }
    else if (/^\/storage\/emulated\/0(\/|$)/.test(path)) { pre = 'D:'; parts = path.slice(19).split('/'); }
    else if (path.charAt(0) === '/') return null;
    else { var c = split(cwd); pre = c.pre; parts = c.parts.concat(path.split('/')); }
    var out = [];
    parts.forEach(function (p) { if (!p || p === '.') return; if (p === '..') out.pop(); else out.push(p); });
    return joinId(pre, out);
  }
  function globToRe(g) {
    return new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  }
  PD.termUtil = { tokenize: tokenize, resolve: resolve, label: label, parentOf: parentOf, childId: childId, globToRe: globToRe };

  var CMDS = ['help', 'clear', 'cls', 'pwd', 'ls', 'dir', 'cd', 'cat', 'type', 'head', 'tail', 'echo', 'mkdir', 'touch', 'rm', 'del', 'rmdir', 'cp', 'mv', 'ren', 'tree', 'find', 'grep', 'wc', 'stat',
    'du', 'df', 'free', 'unzip', 'open', 'start', 'edit', 'nano', 'date', 'whoami', 'hostname', 'uname', 'ver', 'neofetch', 'history', 'theme', 'font', 'sh', 'exit'];
  var GROUPS = [
    ['Files', ['ls -l', 'cd ~/Documents', 'pwd', 'mkdir new-folder', 'touch note.txt', 'cat note.txt', 'cp a.txt b.txt', 'mv a.txt folder', 'rm old.txt', 'tree', 'find *.jpg']],
    ['Archive', ['unzip file.zip', 'unzip -l file.zip', 'unzip file.zip -d ~/Downloads/out']],
    ['System', ['neofetch', 'df', 'free', 'uname -a', 'date', 'theme green', 'sh pm list packages']]
  ];
  var THEMES = ['dark', 'green', 'blue', 'light'];
  var HIST_KEY = 'term_hist';

  function stripAnsi(value) {
    return String(value || '').replace(/\x1b\][^\x07]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '');
  }

  function mount(win) {
    var S = { sessions: [], cur: null, view: 'term', theme: PD.get('term_theme', 'green'), font: +PD.get('term_font', 13) || 13, groupOpen: { Files: true, Archive: false, System: false } };
    var hist = PD.getJSON(HIST_KEY, []); if (!Array.isArray(hist)) hist = [];
    var seq = 0;
    var root = h('div', { class: 'mt mt-' + S.theme });
    var side = h('div', { class: 'mt-side' }), main = h('div', { class: 'mt-main' }), histView = h('div', { class: 'mt-hist', hidden: true });
    var screenHost = h('div', { class: 'mt-hostscreens' });
    main.appendChild(screenHost); main.appendChild(histView);
    root.appendChild(side); root.appendChild(main);
    win.body.classList.add('mt-body'); win.body.appendChild(root);

    /* ---- macOS style title bar ---- */
    var bar = win.bar; bar.classList.add('mac');
    function dot(cls, title, fn) { return h('button', { class: 'mt-dot ' + cls, title: title, 'aria-label': title, onclick: function (e) { e.stopPropagation(); fn(); } }); }
    var lights = h('div', { class: 'wbtn mt-nodrag mt-lights' }, dot('r', t('Close'), function () { win.close(); }), dot('y', t('Minimize'), function () { PD.wm.minimize(win); }), dot('g', t('Maximize'), function () { PD.wm.toggleMax(win); }));
    var segTerm = h('button', { class: 'mt-seg on', text: t('Terminal'), onclick: function () { setView('term'); } });
    var segHist = h('button', { class: 'mt-seg', text: t('History'), onclick: function () { setView('hist'); } });
    var seg = h('div', { class: 'wbtn mt-nodrag mt-segs' }, segTerm, segHist);
    var termuxBtn = h('button', { class: 'mt-seg', text: 'Connect Termux', title: 'Connect to a real Termux Bash PTY', onclick: connectTermux });
    var settingsBtn = h('button', { class: 'mt-seg mt-settings-toggle', text: 'Settings', title: 'Terminal settings', onclick: toggleSettings });
    var search = h('input', { class: 'mt-search', type: 'search', placeholder: t('Search'), 'aria-label': t('Search') });
    var searchBox = h('div', { class: 'wbtn mt-nodrag mt-sbox' }, h('span', { class: 'mt-sic', html: PD.ic('search') }), search);
    bar.insertBefore(lights, bar.firstChild);
    bar.appendChild(seg); bar.appendChild(termuxBtn); bar.appendChild(settingsBtn); bar.appendChild(searchBox);
    var settingsPanel = h('div', { class: 'mt-settings', hidden: true });
    main.insertBefore(settingsPanel, screenHost);
    win.onClose(function () { S.sessions.forEach(function(x){ if(x.termuxId) PD.call('termuxPtyClose',x.termuxId); }); bar.classList.remove('mac'); [lights, seg, termuxBtn, settingsBtn, searchBox].forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); });
    win.setTitle(t('Terminal'));
    search.addEventListener('input', function () { if (S.view !== 'hist') setView('hist'); else renderHist(); });
    function setView(v) {
      S.view = v; segTerm.classList.toggle('on', v === 'term'); segHist.classList.toggle('on', v === 'hist');
      screenHost.hidden = v !== 'term'; histView.hidden = v !== 'hist';
      if (v === 'hist') renderHist(); else focusInput();
    }

    function toggleSettings() { settingsPanel.hidden = !settingsPanel.hidden; settingsBtn.classList.toggle('on', !settingsPanel.hidden); }
    function settingRow(label, control) { return h('label', { class: 'mt-setting-row' }, h('span', { text: label }), control); }
    function buildSettings() {
      var theme = h('select', { class: 'mt-setting-control' });
      ['green','dark','blue','light'].forEach(function (v) { theme.appendChild(h('option', { value: v, text: v.charAt(0).toUpperCase() + v.slice(1) })); });
      theme.value = S.theme;
      theme.addEventListener('change', function () { setTheme(theme.value); });
      var font = h('input', { class: 'mt-setting-control', type: 'range', min: '9', max: '26', step: '1', value: String(S.font) });
      font.addEventListener('input', function () { setFont(+font.value); });
      var family = h('input', { class: 'mt-setting-control mt-family', type: 'text', value: PD.get('term_font_family', 'Consolas, monospace'), placeholder: 'Consolas, monospace' });
      family.addEventListener('change', function () { var v = family.value.trim() || 'monospace'; PD.put('term_font_family', v); S.sessions.forEach(function (x) { if (x.xterm) x.xterm.options.fontFamily = v; }); });
      var cursor = h('select', { class: 'mt-setting-control' });
      ['block','underline','bar'].forEach(function (v) { cursor.appendChild(h('option', { value: v, text: v })); });
      cursor.value = PD.get('term_cursor_style', 'block');
      cursor.addEventListener('change', function () { PD.put('term_cursor_style', cursor.value); S.sessions.forEach(function (x) { if (x.xterm) x.xterm.options.cursorStyle = cursor.value; }); });
      var blink = h('input', { type: 'checkbox', checked: PD.get('term_cursor_blink', true) !== false });
      blink.addEventListener('change', function () { PD.put('term_cursor_blink', !!blink.checked); S.sessions.forEach(function (x) { if (x.xterm) x.xterm.options.cursorBlink = !!blink.checked; }); });
      var scrollback = h('input', { class: 'mt-setting-control', type: 'number', min: '500', max: '20000', step: '500', value: String(PD.get('term_scrollback', 5000)) });
      scrollback.addEventListener('change', function () { var n = PD.clamp(parseInt(scrollback.value, 10) || 5000, 500, 20000); scrollback.value = String(n); PD.put('term_scrollback', n); S.sessions.forEach(function (x) { if (x.xterm) x.xterm.options.scrollback = n; }); });
      settingsPanel.appendChild(h('div', { class: 'mt-settings-title', text: 'Terminal Settings' }));
      settingsPanel.appendChild(settingRow('Theme', theme));
      settingsPanel.appendChild(settingRow('Font size', font));
      settingsPanel.appendChild(settingRow('Font family', family));
      settingsPanel.appendChild(settingRow('Cursor style', cursor));
      settingsPanel.appendChild(settingRow('Cursor blink', blink));
      settingsPanel.appendChild(settingRow('Scrollback lines', scrollback));
    }
    buildSettings();

    /* ---- sessions ---- */
    function newSession() {
      var s = { id: ++seq, name: 'Shell ' + seq, cwd: 'L:', hist: [], hi: -1, busy: null, el: null, out: null, input: null, promptEl: null, draft: '', termuxId: null, termuxReady: false, xterm: null, fitAddon: null, xtermHost: null, xtermWrap: null, keybar: null, resizeObserver: null };
      s.el = h('div', { class: 'mt-screen', onclick: function (e) { if (!window.getSelection || !String(window.getSelection())) focusInput(); } });
      s.out = h('div', { class: 'mt-out' });
      s.input = h('input', { class: 'mt-in', type: 'text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': 'Command' });
      s.promptEl = h('span', { class: 'mt-prompt' });
      s.row = h('div', { class: 'mt-row' }, s.promptEl, s.input);
      s.el.appendChild(s.out); s.el.appendChild(s.row);
      s.xtermWrap = h('div', { class: 'mt-xterm-wrap', hidden: true });
      s.xtermHost = h('div', { class: 'mt-xterm-host' });
      s.keybar = buildKeybar(s);
      s.xtermWrap.appendChild(s.xtermHost); s.xtermWrap.appendChild(s.keybar); s.el.appendChild(s.xtermWrap);
      s.input.addEventListener('keydown', function (e) { onKey(s, e); });
      screenHost.appendChild(s.el);
      S.sessions.push(s);
      banner(s); switchTo(s);
      return s;
    }
    function closeSession(s) {
      if (S.sessions.length === 1) { win.close(); return; }
      if (s.busy) PD.call('fsCancel', s.busy);
      if (s.termuxId) PD.call('termuxPtyClose', s.termuxId);
      if (s.resizeObserver) s.resizeObserver.disconnect();
      if (s.xterm) { try { s.xterm.dispose(); } catch (ignore) {} }
      var i = S.sessions.indexOf(s); S.sessions.splice(i, 1); s.el.remove();
      if (S.cur === s) switchTo(S.sessions[Math.max(0, i - 1)]); else renderSide();
    }
    function switchTo(s) {
      S.cur = s; S.sessions.forEach(function (x) { x.el.hidden = x !== s; });
      termuxBtn.textContent = s.termuxReady ? 'Termux Connected' : 'Connect Termux';
      win.setTitle(s.termuxReady && s.xterm ? 'PRISMADROID — bash — ' + s.xterm.cols + '×' + s.xterm.rows : 'PRISMADROID — Terminal');
      setPrompt(s); renderSide(); if (S.view !== 'term') setView('term'); else focusInput(); if (s.xterm && s.fitAddon) { try { s.fitAddon.fit(); } catch (ignore) {} } scroll(s);
    }
    function focusInput() { var s = S.cur; if (!s || s.el.hidden) return; if (s.xterm && s.termuxReady) { try { s.xterm.focus(); return; } catch (ignore) {} } if (s.input) { try { s.input.focus({ preventScroll: true }); } catch (e) { s.input.focus(); } } }
    function scroll(s) { s.el.scrollTop = s.el.scrollHeight; }
    function setPrompt(s) { s.promptEl.textContent = 'prisma@dex ' + label(s.cwd) + ' % '; }

    /* ---- output ---- */
    function print(s, text, cls) {
      var line = h('div', { class: 'mt-line' + (cls ? ' ' + cls : '') }); line.textContent = text;
      s.out.appendChild(line);
      while (s.out.childNodes.length > 2000) s.out.removeChild(s.out.firstChild);
      scroll(s); return line;
    }
    function printHtml(s, node) { s.out.appendChild(node); scroll(s); }
    function banner(s) {
      print(s, 'PrismaDroid Terminal ' + PD.version + ' (build ' + PD.build + ')', 'mt-acc');
      print(s, 'Connect Termux before entering commands. Commands are sent to the real Termux Bash PTY; no simulated shell is used.', 'mt-dim');
    }

    function buildKeybar(s) {
      var keys = [
        ['ESC','\u001b'], ['TAB','\t'], ['CTRL+C','\u0003'], ['CTRL+D','\u0004'], ['CTRL+Z','\u001a'],
        ['CTRL+A','\u0001'], ['CTRL+E','\u0005'], ['CTRL+R','\u0012'], ['CTRL+U','\u0015'], ['CTRL+W','\u0017'],
        ['CTRL+K','\u000b'], ['CTRL+P','\u0010'], ['CTRL+N','\u000e'],
        ['↑','\u001b[A'], ['↓','\u001b[B'], ['←','\u001b[D'], ['→','\u001b[C'],
        ['HOME','\u001b[H'], ['END','\u001b[F'], ['PGUP','\u001b[5~'], ['PGDN','\u001b[6~'],
        ['INS','\u001b[2~'], ['DEL','\u001b[3~'], ['F1','\u001bOP'], ['F2','\u001bOQ'], ['F3','\u001bOR'], ['F4','\u001bOS'],
        ['F5','\u001b[15~'], ['F6','\u001b[17~'], ['F7','\u001b[18~'], ['F8','\u001b[19~'], ['F9','\u001b[20~'], ['F10','\u001b[21~'], ['F11','\u001b[23~'], ['F12','\u001b[24~']
      ];
      var bar = h('div', { class: 'mt-keybar', 'aria-label': 'Terminal key toolbar' });
      keys.forEach(function (item) {
        bar.appendChild(h('button', { type: 'button', class: 'mt-key', text: item[0], onclick: function (e) {
          e.preventDefault(); if (s.termuxReady && s.termuxId) PD.call('termuxPtyWrite', s.termuxId, item[1]);
          if (s.xterm) s.xterm.focus();
        }}));
      });
      return bar;
    }

    function mountXterm(s) {
      if (s.xterm) return s.xterm;
      if (typeof window.Terminal !== 'function') throw new Error('Terminal renderer is not installed. On a computer with npm access, run tools/fetch_xterm_assets.sh, then rebuild and reinstall PrismaDroid.');
      var term = new window.Terminal({
        cols: 80, rows: 24, scrollback: PD.clamp(+PD.get('term_scrollback', 5000), 500, 20000), convertEol: false,
        cursorBlink: PD.get('term_cursor_blink', true) !== false, cursorStyle: PD.get('term_cursor_style', 'block'), fontSize: S.font, rightClickSelectsWord: true, allowProposedApi: false,
        fontFamily: PD.get('term_font_family', 'Consolas, \"Cascadia Mono\", \"Liberation Mono\", monospace'),
        theme: { background: '#000000', foreground: '#42e66c', cursor: '#42e66c', selectionBackground: '#315b3b', black: '#000000', brightBlack: '#555555', green: '#42e66c', brightGreen: '#8cff9e' }
      });
      if (window.FitAddon && window.FitAddon.FitAddon) {
        s.fitAddon = new window.FitAddon.FitAddon(); term.loadAddon(s.fitAddon);
      }
      term.open(s.xtermHost);
      s.xterm = term;
      s.out.hidden = true; s.row.hidden = true; s.xtermWrap.hidden = false;
      term.onData(function (data) {
        if (s.termuxReady && s.termuxId) {
          var r = PD.call('termuxPtyWrite', s.termuxId, data);
          if (!r || !r.ok) term.write('\r\n\x1b[31m[Input transport error]\x1b[0m\r\n');
        }
      });
      term.onResize(function (size) {
        if (s.termuxReady && s.termuxId) PD.call('termuxPtyResize', s.termuxId, size.cols, size.rows);
      });
      if (window.ResizeObserver) {
        s.resizeObserver = new ResizeObserver(function () {
          if (!s.xterm || s.el.hidden || S.view !== 'term') return;
          try { if (s.fitAddon) s.fitAddon.fit(); } catch (ignore) {}
        });
        s.resizeObserver.observe(s.xtermHost);
      }
      setTimeout(function () { try { if (s.fitAddon) s.fitAddon.fit(); } catch (ignore) {} }, 40);
      return term;
    }

    function connectTermux() {
      var s = S.cur; if (!s) return;
      termuxBtn.disabled = true; termuxBtn.textContent = 'Connecting…';
      var term = null;
      try { term = mountXterm(s); s.plainFallback = false; }
      catch (e) {
        /* xterm.js is an optional local vendor bundle. Do not block the real PTY shell if it is missing. */
        s.plainFallback = true; s.xtermWrap.hidden = true; s.out.hidden = false; s.row.hidden = false;
        print(s, 'Advanced terminal renderer unavailable; using basic line mode. Full-screen TUI apps and terminal cursor control require the local xterm.js bundle.', 'mt-dim');
      }
      PD.acall('termuxStatusAsync').then(function(st) {
        if (!st.ok || !st.installed) throw new Error('Termux is not installed. Install Termux first.');
        if (!st.runCommandPermission) {
          var req = PD.call('termuxRequestPermission');
          throw new Error((req && req.message) || 'Grant PrismaDroid the Android permission “Run commands in Termux environment”, then tap Connect again.');
        }
        return st;
      }).then(function() {
        try { if (s.fitAddon) s.fitAddon.fit(); } catch (ignore) {}
        var id = 'pd_' + s.id + '_' + Date.now().toString(36);
        return PD.acall('termuxPtyOpenAsync', id, term ? term.cols : 80, term ? term.rows : 24).then(function(opened) {
          if (!opened.ok) throw new Error(opened.error || 'PTY connection failed');
          s.termuxId = id; s.termuxReady = true; s.name = 'Bash ' + s.id; s.promptEl.textContent = ''; renderSide();
          termuxBtn.textContent = 'Termux Connected';
          win.setTitle('PRISMADROID — bash — ' + term.cols + '×' + term.rows);
          if (term) { term.write('\x1b[32mConnected to Termux Bash PTY (PID ' + opened.pid + ').\x1b[0m\r\n'); term.focus(); }
          else { s.promptEl.textContent = 'termux $ '; print(s, 'Connected to Termux Bash PTY (PID ' + opened.pid + ').', 'mt-acc'); focusInput(); }
        });
      }).catch(function(e) {
        print(s, e.message, 'mt-err'); termuxBtn.textContent = 'Connect Termux';
        if (s.xterm && !s.termuxReady) { try { s.xterm.dispose(); } catch (ignore) {} s.xterm = null; s.xtermWrap.hidden = true; s.out.hidden = false; s.row.hidden = false; }
      }).then(function(){ termuxBtn.disabled = false; });
    }

    window.PrismaNative.on('termux-output', function(ev) {
      var s = S.sessions.filter(function(x){ return x.termuxId === ev.sessionId; })[0]; if (!s) return;
      if (s.xterm) { s.xterm.write(String(ev.data || '')); return; }
      /* Offline fallback: keep a usable line-oriented Termux shell when the optional xterm bundle is absent. */
      var chunks = stripAnsi(ev.data).replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n');
      chunks.forEach(function(part,i){ if (i === chunks.length-1 && !part) return; print(s, part); });
    });
    window.PrismaNative.on('termux-exit', function(ev) { var s=S.sessions.filter(function(x){return x.termuxId===ev.sessionId;})[0]; if(s){s.termuxReady=false;if(s.xterm)s.xterm.write('\r\n\x1b[90m[Bash exited: '+ev.code+']\x1b[0m\r\n');else print(s,'[Bash exited: '+ev.code+']','mt-dim');if(S.cur===s){termuxBtn.textContent='Connect Termux';win.setTitle('PRISMADROID — Terminal');}renderSide();} });
    window.PrismaNative.on('termux-error', function(ev) { var s=S.sessions.filter(function(x){return x.termuxId===ev.sessionId;})[0]; if(s){s.termuxReady=false;if(s.xterm)s.xterm.write('\r\n\x1b[31m[PTY] '+String(ev.message||'Connection error')+'\x1b[0m\r\n');else print(s,'[PTY] '+ev.message,'mt-err');if(S.cur===s){termuxBtn.textContent='Connect Termux';win.setTitle('PRISMADROID — Terminal');}renderSide();} });

    /* ---- sidebar (macOS Photos style) ---- */
    function sideItem(icon, text, fn, extra) {
      return h('button', { class: 'mt-si' + (extra && extra.on ? ' on' : ''), onclick: fn }, h('span', { class: 'mt-sic2', html: icon }), h('span', { class: 'ellipsis', text: text }), extra && extra.x ? extra.x : null);
    }
    function renderSide() {
      PD.clear(side);
      side.appendChild(h('div', { class: 'mt-sh', text: t('Sessions') }));
      S.sessions.forEach(function (s) {
        var item = sideItem(PD.ic('desktop'), s.name + (s.termuxReady ? '  •' : ''), function () { switchTo(s); }, { on: s === S.cur,
          x: h('span', { class: 'mt-sx', title: t('Close'), html: PD.ic('close'), onclick: function (e) { e.stopPropagation(); closeSession(s); } }) });
        item.addEventListener('dblclick', function (e) { e.stopPropagation(); var name = window.prompt('Rename terminal session', s.name); if (name && name.trim()) { s.name = name.trim().slice(0, 32); renderSide(); } });
        side.appendChild(item);
      });
      side.appendChild(sideItem(PD.ic('plus'), t('New Session'), function () { newSession(); }));
      side.appendChild(h('div', { class: 'mt-sh', text: t('Places') }));
      var places = [['home', '~', 'cd ~'], ['file', 'Documents', 'cd ~/Documents'], ['download', 'Downloads', 'cd ~/Downloads'], ['image', 'Pictures', 'cd ~/Pictures'], ['music', 'Music', 'cd ~/Music'], ['video', 'Videos', 'cd ~/Videos']];
      var dg = PD.call('fsDeviceInfo'); if (dg.ok && dg.granted) places.push(['drive', '/sdcard', 'cd /sdcard']);
      places.forEach(function (p) { side.appendChild(sideItem(PD.ic(p[0]), p[1] === '~' ? t('Home') : p[1], function () { runLine(p[2], true); })); });
      side.appendChild(h('div', { class: 'mt-sh', text: t('Commands') }));
      GROUPS.forEach(function (g) {
        var open = !!S.groupOpen[g[0]];
        side.appendChild(h('button', { class: 'mt-si mt-grp', onclick: function () { S.groupOpen[g[0]] = !open; renderSide(); } },
          h('span', { class: 'mt-chev' + (open ? ' open' : ''), html: PD.ic('chevron-right') }), h('span', { class: 'ellipsis', text: g[0] })));
        if (open) g[1].forEach(function (c) {
          side.appendChild(h('button', { class: 'mt-si mt-cmd', title: c, onclick: function () { insert(c); } }, h('span', { class: 'ellipsis', text: c })));
        });
      });
    }
    function insert(text) { var s = S.cur; if (!s) return; if (S.view !== 'term') setView('term'); if (s.termuxReady && s.termuxId) { PD.call('termuxPtyWrite', s.termuxId, text); if (s.xterm) s.xterm.focus(); } else { s.input.value = text; focusInput(); } }

    /* ---- history view ---- */
    function renderHist() {
      PD.clear(histView);
      var q = search.value.trim().toLowerCase(), items = hist.slice().reverse().filter(function (c) { return !q || c.toLowerCase().indexOf(q) >= 0; });
      histView.appendChild(h('div', { class: 'mt-hh' }, h('span', { text: t('History') + ' (' + items.length + ')' }),
        h('button', { class: 'mt-clr', text: 'Clear', onclick: function () { hist = []; PD.put(HIST_KEY, JSON.stringify(hist)); renderHist(); } })));
      if (!items.length) histView.appendChild(h('div', { class: 'mt-empty', text: q ? 'No matches' : 'No commands yet' }));
      items.slice(0, 300).forEach(function (c) {
        histView.appendChild(h('div', { class: 'mt-hi' }, h('button', { class: 'mt-hc ellipsis', text: c, onclick: function () { search.value = ''; insert(c); } }),
          h('button', { class: 'mt-hr', text: 'Run', onclick: function () { search.value = ''; setView('term'); runLine(c, true); } })));
      });
    }
    function remember(line) {
      if (!line.trim()) return;
      if (hist[hist.length - 1] !== line) hist.push(line);
      if (hist.length > 200) hist = hist.slice(-200);
      PD.put(HIST_KEY, JSON.stringify(hist), true);
    }

    /* ---- keyboard ---- */
    function onKey(s, e) {
      var k = e.key, c = e.ctrlKey || e.metaKey;
      if (k === 'Enter') { e.preventDefault(); var line = s.input.value; s.input.value = ''; runLine(line, false); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (!s.hist.length) return; if (s.hi < 0) { s.draft = s.input.value; s.hi = s.hist.length; } s.hi = Math.max(0, s.hi - 1); s.input.value = s.hist[s.hi]; }
      else if (k === 'ArrowDown') { e.preventDefault(); if (s.hi < 0) return; s.hi++; if (s.hi >= s.hist.length) { s.hi = -1; s.input.value = s.draft || ''; } else s.input.value = s.hist[s.hi]; }
      else if (k === 'Tab') { e.preventDefault(); if (s.termuxReady) PD.call('termuxPtyWrite', s.termuxId, '\t'); else complete(s); }
      else if (c && (k === 'c' || k === 'C')) {
        if (s.termuxReady) { e.preventDefault(); PD.call('termuxPtyWrite', s.termuxId, '\u0003'); print(s, '^C', 'mt-dim'); }
        else if (s.busy) { e.preventDefault(); PD.call('fsCancel', s.busy); print(s, '^C', 'mt-dim'); }
        else if (s.input.selectionStart === s.input.selectionEnd) { e.preventDefault(); print(s, s.promptEl.textContent + s.input.value + '^C', 'mt-dim'); s.input.value = ''; }
      }
      else if (c && (k === 'l' || k === 'L')) { e.preventDefault(); if (s.termuxReady) PD.call('termuxPtyWrite', s.termuxId, '\u000c'); else PD.clear(s.out); }
      else if (c && (k === 'd' || k === 'D') && s.termuxReady) { e.preventDefault(); PD.call('termuxPtyWrite', s.termuxId, '\u0004'); }
      else if (c && (k === 'u' || k === 'U')) { e.preventDefault(); s.input.value = ''; }
      else if (c && (k === '+' || k === '=')) { e.preventDefault(); setFont(S.font + 1); }
      else if (c && k === '-') { e.preventDefault(); setFont(S.font - 1); }
    }
    function setFont(n) { S.font = PD.clamp(n, 9, 26); root.style.setProperty('--mt-font', S.font + 'px'); S.sessions.forEach(function(x){ if(x.xterm) x.xterm.options.fontSize = S.font; }); PD.put('term_font', S.font); }
    function setTheme(n) { root.className = root.className.replace(/\bmt-(dark|green|blue|light)\b/g, '').trim() + ' mt-' + n; S.theme = n; S.sessions.forEach(function(x){ if(x.xterm) x.xterm.options.theme = n === 'light' ? {background:'#ffffff',foreground:'#202020',cursor:'#202020'} : {background:'#000000',foreground:n==='blue'?'#b9d5ff':'#42e66c',cursor:n==='blue'?'#b9d5ff':'#42e66c'}; }); PD.put('term_theme', n); }

    function complete(s) {
      var v = s.input.value, caret = s.input.selectionStart || v.length, head = v.slice(0, caret), tail = v.slice(caret);
      var m = /(^|\s)([^\s]*)$/.exec(head), word = m ? m[2] : '', start = head.length - word.length;
      var first = head.slice(0, start).trim() === '';
      var cands = [];
      if (first) cands = CMDS.filter(function (c) { return c.indexOf(word) === 0; });
      else {
        var slash = word.lastIndexOf('/'), dirPart = slash >= 0 ? word.slice(0, slash + 1) : '', namePart = slash >= 0 ? word.slice(slash + 1) : word;
        var dirId = resolve(dirPart || '.', s.cwd);
        var r = dirId ? PD.call('fsList', dirId) : null;
        if (r && r.ok) cands = (r.entries || []).filter(function (e) { return e.name.toLowerCase().indexOf(namePart.toLowerCase()) === 0; })
          .map(function (e) { return dirPart + e.name + (e.isDir ? '/' : ''); });
      }
      if (!cands.length) return;
      var common = cands[0];
      cands.forEach(function (c) { while (c.toLowerCase().indexOf(common.toLowerCase()) !== 0) common = common.slice(0, -1); });
      var esc = function (x) { return x.replace(/ /g, '\\ '); };
      if (cands.length === 1) { s.input.value = head.slice(0, start) + esc(cands[0]) + (/\/$/.test(cands[0]) ? '' : ' ') + tail; }
      else {
        if (common.length > word.length) s.input.value = head.slice(0, start) + esc(common) + tail;
        print(s, s.promptEl.textContent + v, 'mt-dim');
        print(s, cands.map(function (c) { return c.split('/').filter(Boolean).pop() + (/\/$/.test(c) ? '/' : ''); }).join('   '));
      }
    }

    /* ---- running a line ---- */
    function runLine(line, echoIt) {
      var s = S.cur; if (!s) return Promise.resolve();
      if (S.view !== 'term') setView('term');
      if (s.busy) { print(s, 'A command is still running. Press Ctrl+C to stop it.', 'mt-err'); return Promise.resolve(); }
      line = line.replace(/^\s+/, '');
      if (!s.termuxReady || !s.termuxId) { print(s, 'Not connected: connect Termux before executing commands.', 'mt-err'); return Promise.resolve(); }
      if (!line.trim()) return Promise.resolve();
      s.hi = -1;
      s.hist.push(line); remember(line);
      if (s.termuxReady && s.termuxId) {
        if (!s.xterm) print(s, (s.promptEl.textContent || 'termux $ ') + line, 'mt-cmdline');
        var sent = PD.call('termuxPtyWrite', s.termuxId, line + '\n');
        if (!sent || !sent.ok) { if (s.xterm) s.xterm.write('\r\n\x1b[31m[PTY write failed]\x1b[0m\r\n'); else print(s, 'PTY write failed', 'mt-err'); }
        return Promise.resolve();
      }
      print(s, s.promptEl.textContent + line, 'mt-cmdline');
      var p;
      try { p = s.termuxReady ? shell(s, line) : exec(s, line); } catch (e) { print(s, String((e && e.message) || e), 'mt-err'); p = Promise.resolve(); }
      return Promise.resolve(p).catch(function (e) { print(s, String((e && e.message) || e), 'mt-err'); }).then(function () { setPrompt(s); scroll(s); focusInput(); });
    }

    function exec(s, line) {
      if (line.charAt(0) === '!') return shell(s, line.slice(1).trim());
      var args = tokenize(line), cmd = args.shift(), redir = null, ri = args.indexOf('>'), rj = args.indexOf('>>');
      if (ri < 0 && rj >= 0) ri = rj;
      if (ri >= 0) { redir = { append: args[ri] === '>>', file: args[ri + 1] }; args = args.slice(0, ri); if (!redir.file) { print(s, 'Missing file name after >', 'mt-err'); return; } }
      var low = (cmd || '').toLowerCase(), fn = BUILT[low];
      if (!fn) return shell(s, line);
      var buf = [];
      var ctx = { s: s, args: args, flags: {}, out: function (x, c) { if (redir) buf.push(x); else print(s, x, c); }, err: function (x) { print(s, x, 'mt-err'); } };
      var rest = [];
      args.forEach(function (a) { if (/^-[A-Za-z]+$/.test(a) && a.length > 1 && !/^-\d/.test(a)) { a.slice(1).split('').forEach(function (f) { ctx.flags[f] = true; }); } else rest.push(a); });
      ctx.args = rest; ctx.raw = args;
      return Promise.resolve(fn(ctx)).then(function () {
        if (!redir) return;
        var dst = resolve(redir.file, s.cwd); if (!dst) return ctx.err('Cannot write there.');
        var text = buf.join('\n') + (buf.length ? '\n' : '');
        var st = PD.call('fsStat', dst), r;
        if (st.ok && !st.isDir) { var old = ''; if (redir.append) { var rd = PD.call('fsReadText', dst); old = rd.ok ? rd.text : ''; } r = PD.call('fsWriteText', dst, old + text); }
        else r = PD.call('fsCreateFile', parentOf(dst), baseName(dst), 'text/plain', text);
        if (!r.ok) ctx.err(r.error || 'Could not write the file.');
        else PD.emit('fs:changed');
      });
    }

    /* ---- Android shell passthrough ---- */
    function shell(s, cmd) {
      if (!cmd) return Promise.resolve();
      if (!s.termuxReady || !s.termuxId) {
        print(s, 'Not connected to Termux. No command was executed.', 'mt-err');
        return Promise.resolve();
      }
      var r = PD.call('termuxPtyWrite', s.termuxId, cmd + '\n');
      if (!r || !r.ok) print(s, r && r.error ? r.error : 'PTY write failed', 'mt-err');
      return Promise.resolve();
    }

    /* ---- built-in commands ---- */
    function entry(s, path) { var id = resolve(path, s.cwd); if (!id) return { err: 'Path not available in the terminal: ' + path }; var r = PD.call('fsStat', id); return r.ok ? { id: id, e: r } : { err: path + ': No such file or directory' }; }
    function listDir(s, id) { var r = PD.call('fsList', id); return r.ok ? r.entries || [] : null; }
    function sortE(a) { return a.slice().sort(function (x, y) { if (x.isDir !== y.isDir) return x.isDir ? -1 : 1; return x.name.localeCompare(y.name, undefined, { numeric: true, sensitivity: 'base' }); }); }
    function pad(x, n) { x = String(x); while (x.length < n) x = ' ' + x; return x; }
    function expand(s, pat) {
      /* simple * and ? expansion inside the current (or given) folder */
      if (!/[*?]/.test(pat)) return [pat];
      var slash = pat.lastIndexOf('/'), dirP = slash >= 0 ? pat.slice(0, slash + 1) : '', np = slash >= 0 ? pat.slice(slash + 1) : pat;
      var id = resolve(dirP || '.', s.cwd), list = id ? listDir(s, id) : null; if (!list) return [pat];
      var re = globToRe(np), m = list.filter(function (e) { return re.test(e.name); }).map(function (e) { return dirP + e.name; });
      return m.length ? m : [pat];
    }
    function expandAll(s, arr) { var o = []; arr.forEach(function (a) { o = o.concat(expand(s, a)); }); return o; }
    function walk(s, id, fn, depth, max) {
      var list = sortE(listDir(s, id) || []);
      list.forEach(function (e) { if (max.n-- <= 0) return; fn(e, depth); if (e.isDir && depth < 12) walk(s, e.id, fn, depth + 1, max); });
    }

    var BUILT = {
      help: function (c) {
        [['Files', 'ls [-la] [path]   cd [path]   pwd   cat f   head/tail [-n N] f   mkdir [-p] d   touch f   rm [-r] x   cp a b   mv a b   tree [path]   find pattern   grep text file   wc f   stat f   du [path]'],
          ['Archive', 'unzip file.zip [-d folder]   unzip -l file.zip   (shows a progress window while extracting)'],
          ['System', 'neofetch   df   free   uname [-a]   date   whoami   hostname   ver   history   clear'],
          ['Apps', 'open <file>   edit <file>   theme dark|green|blue|light   font <9-26>   exit'],
          ['Android', 'sh <command>  or  !<command>  runs the command in Android\'s shell. Any other word is also sent there.'],
          ['Keys', 'Up/Down history   Tab complete   Ctrl+C stop   Ctrl+L clear   Ctrl +/- font size']].forEach(function (r) { c.out(r[0] + ':', 'mt-acc'); c.out('  ' + r[1]); });
      },
      clear: function (c) { PD.clear(c.s.out); }, pwd: function (c) { c.out(label(c.s.cwd)); },
      cd: function (c) {
        var p = c.args[0] || '~', id = resolve(p, c.s.cwd);
        if (!id) return c.err('Path not available in the terminal: ' + p);
        var r = PD.call('fsStat', id); if (!r.ok) return c.err('cd: no such file or directory: ' + p);
        if (!r.isDir) return c.err('cd: not a directory: ' + p);
        c.s.cwd = id;
      },
      ls: function (c) {
        var targets = c.args.length ? expandAll(c.s, c.args) : ['.'];
        targets.forEach(function (p, i) {
          var en = entry(c.s, p); if (en.err) return c.err('ls: ' + en.err);
          var list = en.e.isDir ? listDir(c.s, en.id) : [en.e]; if (!list) return c.err('ls: cannot open ' + p);
          if (targets.length > 1 && en.e.isDir) c.out(p + ':');
          list = sortE(list); if (!c.flags.a) list = list.filter(function (e) { return e.name.charAt(0) !== '.'; });
          if (c.flags.l) list.forEach(function (e) { c.out((e.isDir ? 'd' : '-') + 'rw-  ' + pad(e.isDir ? '-' : PD.fmt.bytes(e.size), 9) + '  ' + (e.modified ? PD.fmt.dateTime(e.modified) : '').padEnd(18) + ' ' + e.name + (e.isDir ? '/' : ''), e.isDir ? 'mt-dir' : ''); });
          else if (list.length) {
            var grid = h('div', { class: 'mt-grid' }); list.forEach(function (e) { grid.appendChild(h('span', { class: e.isDir ? 'mt-dir' : '', text: e.name + (e.isDir ? '/' : '') })); });
            printHtml(c.s, grid);
          }
        });
      },
      cat: function (c) {
        if (!c.args.length) return c.err('usage: cat <file>');
        expandAll(c.s, c.args).forEach(function (p) {
          var en = entry(c.s, p); if (en.err) return c.err('cat: ' + en.err);
          if (en.e.isDir) return c.err('cat: ' + p + ': Is a directory');
          var r = PD.call('fsReadText', en.id); if (!r.ok) return c.err('cat: ' + (r.error || p));
          String(r.text).replace(/\n$/, '').split('\n').forEach(function (l) { c.out(l); });
          if (r.truncated) c.out('... (file is larger than 1 MB, showing the beginning)', 'mt-dim');
        });
      },
      head: function (c) { headTail(c, true); }, tail: function (c) { headTail(c, false); },
      echo: function (c) { c.out(c.raw.join(' ')); },
      mkdir: function (c) {
        if (!c.args.length) return c.err('usage: mkdir [-p] <folder>');
        c.args.forEach(function (p) {
          var id = resolve(p, c.s.cwd); if (!id) return c.err('mkdir: path not available');
          var chain = split(id), cur = chain.pre, made = false;
          for (var i = 0; i < chain.parts.length; i++) {
            var next = cur + (cur.length > 2 ? '/' : '') + chain.parts[i], st = PD.call('fsStat', next);
            if (!st.ok) {
              if (i < chain.parts.length - 1 && !c.flags.p) return c.err('mkdir: ' + p + ': parent folder does not exist (use -p)');
              var r = PD.call('fsMkdir', cur, chain.parts[i]); if (!r.ok) return c.err('mkdir: ' + (r.error || p)); made = true;
            } else if (i === chain.parts.length - 1 && !c.flags.p) return c.err('mkdir: ' + p + ': already exists');
            cur = next;
          }
          if (made) PD.emit('fs:changed');
        });
      },
      touch: function (c) {
        if (!c.args.length) return c.err('usage: touch <file>');
        c.args.forEach(function (p) {
          var id = resolve(p, c.s.cwd); if (!id) return c.err('touch: path not available');
          if (PD.call('fsStat', id).ok) return;
          var r = PD.call('fsCreateFile', parentOf(id), baseName(id), 'text/plain', ''); if (!r.ok) c.err('touch: ' + (r.error || p));
        });
        PD.emit('fs:changed');
      },
      rm: function (c) {
        if (!c.args.length) return c.err('usage: rm [-r] <file>');
        var chain = Promise.resolve();
        expandAll(c.s, c.args).forEach(function (p) {
          chain = chain.then(function () {
            var en = entry(c.s, p); if (en.err) return c.err('rm: ' + en.err);
            if (en.e.isDir && !c.flags.r) return c.err('rm: ' + p + ': is a folder (use -r)');
            return PD.acall('fsTrash', en.id, parentOf(en.id)).then(function (r) { if (!r.ok) c.err('rm: ' + (r.error || p)); else c.out('moved to Recycle Bin: ' + p, 'mt-dim'); });
          });
        });
        return chain.then(function () { PD.emit('fs:changed'); PD.emit('bin'); });
      },
      cp: function (c) { return copyMove(c, false); }, mv: function (c) { return copyMove(c, true); },
      tree: function (c) {
        var en = entry(c.s, c.args[0] || '.'); if (en.err) return c.err('tree: ' + en.err);
        c.out(label(en.id)); var max = { n: 500 }, d = 0, f = 0;
        walk(c.s, en.id, function (e, depth) { c.out(new Array(depth + 1).join('│   ') + '├── ' + e.name + (e.isDir ? '/' : ''), e.isDir ? 'mt-dir' : ''); if (e.isDir) d++; else f++; }, 0, max);
        c.out(d + ' folders, ' + f + ' files' + (max.n <= 0 ? ' (stopped at 500 items)' : ''), 'mt-dim');
      },
      find: function (c) {
        var pat = c.args[0]; if (!pat) return c.err('usage: find <name pattern> [folder]');
        var en = entry(c.s, c.args[1] || '.'); if (en.err) return c.err('find: ' + en.err);
        var re = globToRe(/[*?]/.test(pat) ? pat : '*' + pat + '*'), max = { n: 5000 }, hits = 0;
        walk(c.s, en.id, function (e) { if (re.test(e.name) && hits < 300) { hits++; c.out(label(e.id)); } }, 0, max);
        if (!hits) c.out('no matches', 'mt-dim');
      },
      grep: function (c) {
        if (c.args.length < 2) return c.err('usage: grep <text> <file>');
        var q = c.args[0].toLowerCase(), n = 0;
        expandAll(c.s, c.args.slice(1)).forEach(function (p) {
          var en = entry(c.s, p); if (en.err) return c.err('grep: ' + en.err); if (en.e.isDir) return;
          var r = PD.call('fsReadText', en.id); if (!r.ok) return;
          String(r.text).split('\n').forEach(function (l, i) { if (l.toLowerCase().indexOf(q) >= 0 && n < 500) { n++; c.out((c.args.length > 2 ? p + ':' : '') + (i + 1) + ': ' + l); } });
        });
        if (!n) c.out('no matches', 'mt-dim');
      },
      wc: function (c) {
        c.args.forEach(function (p) {
          var en = entry(c.s, p); if (en.err) return c.err('wc: ' + en.err);
          var r = PD.call('fsReadText', en.id); if (!r.ok) return c.err('wc: ' + (r.error || p));
          var tx = String(r.text); c.out(pad(tx.split('\n').length - (/\n$/.test(tx) ? 1 : 0), 7) + pad(tx.split(/\s+/).filter(Boolean).length, 8) + pad(tx.length, 9) + ' ' + p);
        });
      },
      stat: function (c) {
        var en = entry(c.s, c.args[0] || '.'); if (en.err) return c.err('stat: ' + en.err);
        c.out('  Name: ' + en.e.name); c.out('  Path: ' + label(en.id)); c.out('  Type: ' + (en.e.isDir ? 'folder' : (en.e.mime || 'file')));
        c.out('  Size: ' + PD.fmt.bytes(en.e.size || 0) + (en.e.size >= 1024 ? ' (' + en.e.size + ' bytes)' : '')); if (en.e.modified) c.out('  Modified: ' + PD.fmt.dateTime(en.e.modified));
      },
      du: function (c) {
        var en = entry(c.s, c.args[0] || '.'); if (en.err) return c.err('du: ' + en.err);
        return PD.acall('fsProperties', en.id).then(function (r) { if (!r.ok) return c.err('du: ' + (r.error || '')); c.out(PD.fmt.bytes(r.size) + '\t' + label(en.id) + (r.isDir ? '   (' + (r.files || 0) + ' files, ' + (r.folders || 0) + ' folders)' : '')); });
      },
      df: function (c) {
        var si = PD.call('fsStorageInfo'), di = PD.call('fsDeviceInfo');
        c.out('Filesystem           Size      Used     Free   Use%', 'mt-acc');
        if (di.ok && di.granted) c.out('/sdcard        ' + pad(PD.fmt.bytes(di.total), 10) + pad(PD.fmt.bytes(di.total - di.free), 10) + pad(PD.fmt.bytes(di.free), 9) + pad(Math.round((di.total - di.free) / di.total * 100) + '%', 6));
        if (si.ok) c.out('~ (data)       ' + pad(PD.fmt.bytes(si.total), 10) + pad(PD.fmt.bytes(si.total - si.free), 10) + pad(PD.fmt.bytes(si.free), 9) + pad(Math.round((si.total - si.free) / si.total * 100) + '%', 6));
      },
      free: function (c) {
        var m = PD.call('getMemory'); if (!m.ok) return c.err('free: not available');
        c.out('           total       used       free', 'mt-acc');
        c.out('Mem:  ' + pad(PD.fmt.bytes(m.total), 10) + pad(PD.fmt.bytes(m.total - m.available), 11) + pad(PD.fmt.bytes(m.available), 11));
      },
      unzip: function (c) {
        var a = c.raw.slice(), listOnly = false, dest = null, file = null;
        for (var i = 0; i < a.length; i++) { if (a[i] === '-l') listOnly = true; else if (a[i] === '-d') dest = a[++i]; else if (!file) file = a[i]; }
        if (!file) return c.err('usage: unzip [-l] <file.zip> [-d folder]');
        var en = entry(c.s, file); if (en.err) return c.err('unzip: ' + en.err);
        if (listOnly) return PD.acall('fsZipList', en.id).then(function (r) {
          if (!r.ok) return c.err('unzip: ' + (r.error || 'cannot read'));
          c.out('  Length      Name', 'mt-acc'); (r.entries || []).forEach(function (x) { c.out(pad(x.isDir || x.size < 0 ? '-' : x.size, 8) + '   ' + x.name); });
          c.out(r.count + ' items, ' + PD.fmt.bytes(r.bytes || 0), 'mt-dim');
        });
        var parent, folder = '';
        if (dest) { var did = resolve(dest, c.s.cwd); if (!did) return c.err('unzip: destination not available'); var ds = PD.call('fsStat', did); if (ds.ok && ds.isDir) parent = did; else { parent = parentOf(did); folder = baseName(did); } }
        else { parent = c.s.cwd; folder = en.e.name.replace(/\.zip$/i, '') || 'extracted'; }
        c.out('Extracting ' + en.e.name + ' -> ' + label(parent) + (folder ? '/' + folder : ''), 'mt-dim');
        return PD.extractZip(en.e, parent, folder, false).then(function (r) { if (r && r.ok && !r.cancelled) c.out('done: ' + (r.files || 0) + ' files, ' + (r.folders || 0) + ' folders', 'mt-acc'); });
      },
      open: function (c) {
        if (!c.args.length) return c.err('usage: open <file or folder>');
        var en = entry(c.s, c.args[0]); if (en.err) return c.err('open: ' + en.err);
        var sib = en.e.isDir ? [] : (listDir(c.s, parentOf(en.id)) || []); PD.openFile(en.e, sib, { parentId: parentOf(en.id) });
      },
      edit: function (c) {
        if (!c.args.length) return c.err('usage: edit <file>');
        var id = resolve(c.args[0], c.s.cwd); if (!id) return c.err('edit: path not available');
        var st = PD.call('fsStat', id);
        if (!st.ok) { var r = PD.call('fsCreateFile', parentOf(id), baseName(id), 'text/plain', ''); if (!r.ok) return c.err('edit: ' + (r.error || '')); id = r.id; PD.emit('fs:changed'); }
        PD.wm.open('notepad', { fileId: id, name: baseName(id) });
      },
      date: function (c) { c.out(new Date().toString()); },
      whoami: function (c) { var u = PD.call('getUser'); c.out(u.ok && (u.name || u.username || (u.user && u.user.name)) || 'prisma'); },
      hostname: function (c) { c.out('prisma-dex'); },
      uname: function (c) { var d = PD.call('getDeviceInfo'); c.out(c.flags.a && d.ok ? 'PrismaDroid dex ' + PD.version + ' Android ' + d.androidVersion + ' (SDK ' + d.sdk + ') ' + d.abi + ' ' + (d.model || '') : 'PrismaDroid'); },
      ver: function (c) { c.out('PrismaDroid dex [Version ' + PD.version + '.' + PD.build + ']'); },
      neofetch: function (c) {
        var d = PD.call('getDeviceInfo'), m = PD.call('getMemory'), st = PD.call('fsStorageInfo');
        var info = ['prisma@dex', '-----------', 'OS: PrismaDroid dex ' + PD.version + ' (build ' + PD.build + ')'];
        if (d.ok) info.push('Host: ' + ((d.manufacturer || '') + ' ' + (d.model || '')).trim(), 'Android: ' + d.androidVersion + ' (SDK ' + d.sdk + ', ' + d.abi + ')', 'Screen: ' + d.screenWidthPx + 'x' + d.screenHeightPx);
        if (m.ok) info.push('Memory: ' + PD.fmt.bytes(m.total - m.available) + ' / ' + PD.fmt.bytes(m.total));
        if (st.ok) info.push('Disk: ' + PD.fmt.bytes(st.total - st.free) + ' / ' + PD.fmt.bytes(st.total));
        info.push('Terminal: PrismaDroid Terminal');
        var art = ['  ████████  ████████', '  ████████  ████████', '  ████████  ████████', '                    ', '  ████████  ████████', '  ████████  ████████', '  ████████  ████████'];
        for (var i = 0; i < Math.max(art.length, info.length); i++) c.out((art[i] || '                    ') + '   ' + (info[i] || ''), i === 0 ? 'mt-acc' : '');
      },
      history: function (c) { c.s.hist.forEach(function (x, i) { c.out(pad(i + 1, 4) + '  ' + x); }); },
      theme: function (c) {
        var n = (c.args[0] || '').toLowerCase();
        if (THEMES.indexOf(n) < 0) return c.out('themes: ' + THEMES.join(', ') + '   (current: ' + S.theme + ')');
        setTheme(n);
      },
      font: function (c) { var n = parseInt(c.args[0], 10); if (!n) return c.out('font size: ' + S.font + ' (use: font 9-26)'); setFont(n); },
      sh: function (c) { return shell(c.s, c.raw.join(' ')); },
      exit: function () { win.close(); }
    };
    BUILT.cls = BUILT.clear; BUILT.dir = BUILT.ls; BUILT.type = BUILT.cat; BUILT.del = BUILT.rm; BUILT.rmdir = BUILT.rm; BUILT.ren = BUILT.mv; BUILT.start = BUILT.open; BUILT.nano = BUILT.edit;

    function headTail(c, head) {
      var n = 10, files = [], a = c.raw;
      for (var i = 0; i < a.length; i++) { if (a[i] === '-n') n = parseInt(a[++i], 10) || 10; else if (/^-\d+$/.test(a[i])) n = parseInt(a[i].slice(1), 10); else files.push(a[i]); }
      if (!files.length) return c.err('usage: ' + (head ? 'head' : 'tail') + ' [-n N] <file>');
      files.forEach(function (p) {
        var en = entry(c.s, p); if (en.err) return c.err((head ? 'head: ' : 'tail: ') + en.err);
        var r = PD.call('fsReadText', en.id); if (!r.ok) return c.err(r.error || p);
        var ls = String(r.text).replace(/\n$/, '').split('\n'); (head ? ls.slice(0, n) : ls.slice(-n)).forEach(function (l) { c.out(l); });
      });
    }
    function copyMove(c, move) {
      var verb = move ? 'mv' : 'cp';
      if (c.args.length < 2) return c.err('usage: ' + verb + ' <source...> <destination>');
      var srcs = expandAll(c.s, c.args.slice(0, -1)), dstArg = c.args[c.args.length - 1], dstId = resolve(dstArg, c.s.cwd);
      if (!dstId) return c.err(verb + ': destination not available');
      var ds = PD.call('fsStat', dstId), toFolder = ds.ok && ds.isDir, items = [];
      for (var i = 0; i < srcs.length; i++) { var en = entry(c.s, srcs[i]); if (en.err) return c.err(verb + ': ' + en.err); if (en.e.isDir && !move && !c.flags.r && !c.flags.R) return c.err('cp: ' + srcs[i] + ': is a folder (use -r)'); items.push(en); }
      if (!toFolder && items.length > 1) return c.err(verb + ': destination must be a folder when copying several items');
      var target = toFolder ? dstId : parentOf(dstId);
      if (!toFolder && !PD.call('fsStat', target).ok) return c.err(verb + ': ' + label(target) + ': no such folder');
      if (!toFolder && move && items.length === 1 && parentOf(items[0].id) === target) {
        var rr = PD.call('fsRename', items[0].id, baseName(dstId)); if (!rr.ok) return c.err('mv: ' + (rr.error || '')); PD.emit('fs:changed'); return;
      }
      var op = PD.newOp(), prog = PD.progress.start({ verb: move ? 'Moving' : 'Copying', from: items.length === 1 ? items[0].e.name : items.length + ' items', to: label(target), op: op });
      return PD.acall('fsPasteP', JSON.stringify(items.map(function (x) { return x.id; })), target, !!move, op).then(function (r) {
        prog.finish();
        if (!r.ok) return c.err(verb + ': ' + (r.error || ''));
        (r.failed || []).forEach(function (f) { c.err(verb + ': ' + f.name + ': ' + f.error); });
        if (!toFolder && r.ids && r.ids[0] && baseName(r.ids[0]) !== baseName(dstId)) { var rn = PD.call('fsRename', r.ids[0], baseName(dstId)); if (!rn.ok) c.err(verb + ': copied, but could not rename: ' + (rn.error || '')); }
        PD.emit('fs:changed');
      });
    }

    win.on('fs:changed', function () { if (S.cur) setPrompt(S.cur); });
    if (window.ResizeObserver) { new ResizeObserver(function () { root.classList.toggle('narrow', root.clientWidth < 560); }).observe(root); }
    root.style.setProperty('--mt-font', S.font + 'px');
    win.body.addEventListener('pointerup', function (e) { if (S.view === 'term' && !e.target.closest('.mt-side') && !e.target.closest('.mt-keybar') && !(window.getSelection && String(window.getSelection()))) setTimeout(focusInput, 0); });
    newSession();
    var a = win.args || {};
    if (a.cwd) { var cw = a.cwd; if (PD.call('fsStat', cw).ok) { S.cur.cwd = cw; setPrompt(S.cur); } }
    win.terminal = { run: function (line) { return runLine(line, true); } };
  }

  PD.apps.terminal = {
    id: 'terminal', name: 'Terminal', icon: 'terminal', size: [780, 460], min: [380, 260], multi: true,
    mount: mount
  };
})();
