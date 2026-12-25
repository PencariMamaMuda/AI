/* PrismaDroid dex - virtual desktops (Windows 11 Task View). Every window belongs to one desktop; only the windows of the
   current desktop are shown, in the taskbar and on screen. Windows are session-only, so the desktops are too. */
(function () {
  'use strict';
  var PD = window.Prisma, wm = PD.wm;
  var D = PD.desk = { list: [{ id: 1 }], cur: 1, seq: 1 };

  D.index = function (id) { for (var i = 0; i < D.list.length; i++) if (D.list[i].id === id) return i; return -1; };
  D.name = function (id) { return PD.t('Desktop') + ' ' + (D.index(id) + 1); };
  D.windows = function (id) { return wm.list.filter(function (w) { return !w.closing && (w.desk || 1) === id; }); };
  D.here = function (w) { return (w.desk || D.cur) === D.cur; };

  D.apply = function () {
    wm.list.forEach(function (w) {
      var off = !D.here(w);
      w.vdOff = off; w.el.classList.toggle('vd-off', off);
    });
    if (!wm.active || !D.here(wm.active) || wm.active.closing) {
      wm.active = null;
      var nx = wm.top(); if (nx) wm.focus(nx);
    }
    PD.emit('desk', D); wm.emit();
  };
  D.switchTo = function (id) {
    if (D.index(id) < 0 || id === D.cur) return;
    D.cur = id; D.apply();
  };
  D.add = function () {
    if (D.list.length >= 8) return D.cur;
    D.list.push({ id: ++D.seq }); PD.emit('desk', D);
    return D.seq;
  };
  /* closing a desktop moves its windows to the one on its left (Windows does the same) */
  D.remove = function (id) {
    var i = D.index(id); if (i < 0 || D.list.length < 2) return;
    var to = D.list[i ? i - 1 : 1].id;
    D.windows(id).forEach(function (w) { w.desk = to; });
    D.list.splice(i, 1);
    if (D.cur === id) D.cur = to;
    D.apply();
  };
  D.move = function (w, id) {
    if (!w || D.index(id) < 0 || w.desk === id) return;
    w.desk = id; D.apply();
  };
  D.reset = function () { D.list = [{ id: 1 }]; D.cur = 1; D.seq = 1; };

  PD.on('win:created', function (w) { w.desk = D.cur; w.vdOff = false; });
  PD.on('session:start', D.reset);
})();
