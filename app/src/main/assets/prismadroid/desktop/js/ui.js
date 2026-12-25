/* PrismaDroid dex - shared UI: dialogs, context menus, toasts, notifications, form controls. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h, t = function (s) { return PD.t(s); };
  var ui = PD.ui = {};

  function root() { return document.getElementById('overlay-root'); }

  /* ---- dialogs --------------------------------------------------------------------------- */
  ui.dialog = function (o) {
    return new Promise(function (resolve) {
      var done = false;
      var bodyEl = typeof o.body === 'string' ? h('div', { class: 'dlg-text', text: o.body }) : o.body;
      var btns = (o.buttons || [{ label: t('OK'), value: true, primary: true }]).map(function (b) {
        return h('button', {
          class: 'btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : ''), text: b.label,
          onclick: function () { var v = typeof b.value === 'function' ? b.value() : b.value; if (v !== undefined) finish(v); }
        });
      });
      var box = h('div', { class: 'dlg', role: 'dialog', style: o.width ? 'width:' + o.width + 'px' : '' },
        h('div', { class: 'dlg-title', text: o.title || 'PrismaDroid dex' }),
        h('div', { class: 'dlg-body' }, bodyEl),
        h('div', { class: 'dlg-actions' }, btns));
      var scrim = h('div', { class: 'scrim' }, box);
      function finish(v) {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', key, true);
        scrim.classList.remove('open');
        setTimeout(function () { scrim.remove(); }, 140);
        resolve(v);
      }
      function key(e) {
        if (e.key === 'Escape') { e.stopPropagation(); finish(null); }
        else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && o.enter !== false) {
          var p = (o.buttons || [{ value: true, primary: true }]).filter(function (b) { return b.primary; })[0];
          if (p) { e.preventDefault(); var pv = typeof p.value === 'function' ? p.value() : p.value; if (pv !== undefined) finish(pv); }
        }
      }
      document.addEventListener('keydown', key, true);
      scrim.addEventListener('pointerdown', function (e) { if (e.target === scrim && o.dismiss !== false) finish(null); });
      root().appendChild(scrim);
      requestAnimationFrame(function () {
        scrim.classList.add('open');
        var f = box.querySelector('input,textarea,select'); if (f) { f.focus(); if (f.select) f.select(); }
      });
      if (o.onMount) o.onMount(box, finish);
    });
  };
  ui.alert = function (msg, title) { return ui.dialog({ title: title, body: msg }); };
  ui.confirm = function (msg, o) {
    o = o || {};
    if (PD.sound && (o.danger || o.uac)) PD.sound.play('uac');
    return ui.dialog({
      title: o.title, body: msg,
      buttons: [{ label: t('Cancel'), value: false }, { label: o.ok || t('OK'), value: true, primary: true, danger: o.danger }]
    }).then(function (v) { return v === true; });
  };
  ui.prompt = function (label, o) {
    o = o || {};
    var input = h('input', { class: 'input', type: o.type || 'text', value: o.value || '', placeholder: o.placeholder || '', maxlength: o.max || 120 });
    var err = h('div', { class: 'dlg-err' });
    var body = h('div', null, h('div', { class: 'dlg-label', text: label }), input, err);
    return ui.dialog({
      title: o.title, body: body, enter: false,
      buttons: [{ label: t('Cancel'), value: null }, {
        label: o.ok || t('OK'), primary: true,
        value: function () {
          var v = input.value;
          if (o.validate) { var m = o.validate(v); if (m) { err.textContent = m; return undefined; } }
          return v;
        }
      }],
      onMount: function (box, finish) {
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            if (o.validate) { var m = o.validate(input.value); if (m) { err.textContent = m; return; } }
            finish(input.value);
          }
        });
      }
    }).then(function (v) { return v === undefined ? null : v; });
  };

  /* ---- context menu ---------------------------------------------------------------------- */
  var openMenus = [];
  ui.closeMenu = function () {
    openMenus.forEach(function (m) { m.remove(); });
    openMenus = [];
    document.removeEventListener('pointerdown', outside, true);
  };
  function outside(e) {
    if (!openMenus.some(function (m) { return m.contains(e.target); })) ui.closeMenu();
  }
  ui.menu = function (x, y, items) {
    ui.closeMenu();
    var el = build(items, 0);
    root().appendChild(el);
    openMenus.push(el);
    place(el, x, y);
    setTimeout(function () { document.addEventListener('pointerdown', outside, true); }, 0);
    return el;
  };
  function place(el, x, y, sideX) {
    var S = PD.stageSize();
    el.style.left = '0px'; el.style.top = '0px';
    var w = el.offsetWidth, hh = el.offsetHeight;
    var nx = x + w > S.w - 4 ? (sideX !== undefined ? sideX - w : x - w) : x;
    var ny = y + hh > S.h - 4 ? Math.max(4, S.h - hh - 4) : y;
    el.style.left = Math.max(4, nx) + 'px'; el.style.top = ny + 'px';
  }
  function build(items, depth) {
    var el = h('div', { class: 'menu', role: 'menu' });
    items.forEach(function (it) {
      if (!it) return;
      if (it.sep) { el.appendChild(h('div', { class: 'menu-sep' })); return; }
      var row = h('div', { class: 'menu-item' + (it.disabled ? ' disabled' : '') + (it.danger ? ' danger' : ''), role: 'menuitem' },
        h('span', { class: 'mi-ic', html: it.icon ? PD.ic(it.icon) : (it.checked ? PD.ic('check') : '') }),
        h('span', { class: 'mi-label', text: it.label }),
        it.hint ? h('span', { class: 'mi-hint', text: it.hint }) : null,
        it.children ? h('span', { class: 'mi-arrow', html: PD.ic('chevron-right') }) : null);
      if (it.children) {
        var sub = null;
        var openSub = function () {
          if (sub) return;
          sub = build(it.children, depth + 1);
          root().appendChild(sub); openMenus.push(sub);
          var r = row.getBoundingClientRect();
          place(sub, (r.right) / PD.s - 2, r.top / PD.s - 6, r.left / PD.s + 2);
        };
        row.addEventListener('click', function (e) { e.stopPropagation(); openSub(); });
        row.addEventListener('pointerenter', function () { if (depth === 0 || true) openSub(); });
        row.addEventListener('pointerleave', function (e) {
          setTimeout(function () {
            if (sub && !sub.matches(':hover') && !row.matches(':hover')) {
              sub.remove(); openMenus = openMenus.filter(function (m) { return m !== sub; }); sub = null;
            }
          }, 220);
        });
      } else if (!it.disabled) {
        row.addEventListener('click', function (e) {
          e.stopPropagation(); ui.closeMenu();
          if (it.action) it.action();
        });
      }
      el.appendChild(row);
    });
    return el;
  }

  /* ---- toasts & notifications ------------------------------------------------------------ */
  ui.toast = function (msg, kind) {
    var host = document.getElementById('banner-host') || root();
    var el = h('div', { class: 'toast ' + (kind || ''), text: msg });
    host.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 220); }, 3200);
  };

  PD.notifs = [];
  PD.unread = 0;
  PD.notify = function (o) {
    if (!PD.getBool('notifications_on', true)) return;
    if (PD.sound) PD.sound.play('notify');
    var n = { id: PD.uid('n'), title: o.title || 'PrismaDroid dex', text: o.text || '', app: o.app || 'settings', ts: Date.now(), action: o.action };
    PD.notifs.unshift(n);
    if (PD.notifs.length > 40) PD.notifs.pop();
    PD.unread++;
    PD.emit('notifs');
    var host = document.getElementById('banner-host');
    if (host && !document.hidden) {
      var el = h('div', { class: 'banner', onclick: function () { el.remove(); if (n.action) n.action(); } },
        PD.ai(n.app === 'timer' || n.app === 'alarm' ? 'clock' : n.app),
        h('div', { class: 'banner-text' }, h('div', { class: 'banner-title', text: n.title }), h('div', { class: 'banner-body', text: n.text })));
      host.appendChild(el);
      requestAnimationFrame(function () { el.classList.add('in'); });
      setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 260); }, 5200);
    }
    if (o.system || document.hidden || PD.hostPaused) PD.call('notifyUser', n.title, n.text);
  };

  /* ---- form controls --------------------------------------------------------------------- */
  ui.toggle = function (checked, onchange) {
    var inp = h('input', { type: 'checkbox', class: 'sw-input' });
    inp.checked = !!checked;
    inp.addEventListener('change', function () { onchange(inp.checked); });
    var el = h('label', { class: 'sw' }, inp, h('span', { class: 'sw-track' }, h('span', { class: 'sw-thumb' })));
    el.input = inp;
    return el;
  };
  ui.slider = function (min, max, val, oninput, onchange, step) {
    var inp = h('input', { type: 'range', class: 'slider', min: min, max: max, step: step || 1, value: val });
    var paint = function () { inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
    paint();
    inp.addEventListener('input', function () { paint(); if (oninput) oninput(+inp.value); });
    if (onchange) inp.addEventListener('change', function () { onchange(+inp.value); });
    inp.paint = paint;
    return inp;
  };
  ui.seg = function (opts, val, onchange) {
    var el = h('div', { class: 'seg' });
    opts.forEach(function (o) {
      var b = h('button', { class: 'seg-b' + (o.value === val ? ' on' : ''), text: o.label, onclick: function () {
        Array.prototype.forEach.call(el.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on'); onchange(o.value);
      } });
      el.appendChild(b);
    });
    return el;
  };
  ui.select = function (opts, val, onchange) {
    var s = h('select', { class: 'input select' }, opts.map(function (o) {
      var op = h('option', { value: o.value, text: o.label }); if (o.value === val) op.selected = true; return op;
    }));
    s.addEventListener('change', function () { onchange(s.value); });
    return s;
  };
  ui.avatar = function (size) {
    var d = h('div', { class: 'avatar', style: 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.42) + 'px' });
    var name = (PD.user && PD.user.displayName) || '?';
    d.textContent = name.trim().charAt(0).toUpperCase();
    if (PD.avatarData) { d.style.backgroundImage = 'url(' + PD.avatarData + ')'; d.textContent = ''; d.classList.add('photo'); }
    return d;
  };
  ui.empty = function (icon, title, text) {
    return h('div', { class: 'empty' }, h('div', { class: 'empty-ic', html: PD.ic(icon) }), h('div', { class: 'empty-t', text: title }), text ? h('div', { class: 'empty-s', text: text }) : null);
  };
  /* Recently used items for the Start menu "Recommended" section (respects the privacy switch). */
  PD.recent = {
    add: function (item) {
      if (!PD.getBool('privacy_recents', true)) return;
      var list = PD.getJSON('recents', []).filter(function (r) { return !(r.type === item.type && r.id === item.id); });
      item.ts = Date.now(); list.unshift(item);
      PD.put('recents', list.slice(0, 12), true);
      PD.emit('recents');
    },
    list: function () { return PD.getBool('privacy_recents', true) ? PD.getJSON('recents', []) : []; },
    clear: function () { PD.put('recents', []); PD.emit('recents'); }
  };
})();
