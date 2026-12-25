/* PrismaDroid - local UI sound engine.
   Plays the Windows sound files bundled in assets/desktop/sounds/ (one file per function, see EVENTS below).
   If a file cannot be played the old synthesized tones are used as a fallback. No network, no permission. */
(function () {
  'use strict';
  var PD = window.Prisma, S = PD.sound = {};
  var ctx = null;

  /* one entry per system sound: id, label shown in Settings, when it plays, bundled file and the original Windows file name */
  var EVENTS = S.events = [
    { id: 'startup',    name: 'Desktop startup',   desc: 'Plays when the desktop starts after sign-in.',               file: 'startup.m4a',    orig: 'Windows Startup Sound.m4a' },
    { id: 'appstart',   name: 'App start',         desc: 'Plays when an app window opens.',                            file: 'app-start.wav',  orig: 'Windows Startup.wav' },
    { id: 'unlock',     name: 'Unlock',            desc: 'Plays when you unlock the screen.',                          file: 'unlock.wav',     orig: 'Windows Unlock.wav' },
    { id: 'shutdown',   name: 'Shut down',         desc: 'Plays when you shut down, restart or sign out.',             file: 'shutdown.wav',   orig: 'Windows Shutdown.wav' },
    { id: 'notify',     name: 'Notification',      desc: 'Plays when a notification arrives.',                         file: 'balloon.wav',    orig: 'Windows Balloon.wav' },
    { id: 'uac',        name: 'Confirmation',      desc: 'Plays for delete and sign-out confirmations.',               file: 'uac.wav',        orig: 'Windows User Account Control.wav' },
    { id: 'background', name: 'Change background', desc: 'Plays when you change the desktop background.',              file: 'background.wav', orig: 'Windows Background.wav' }
  ];
  var BY = {}; EVENTS.forEach(function (e) { BY[e.id] = e; });
  var ALIAS = { open: 'appstart' };
  var cache = {}, lastAt = {};

  function enabled() { return PD.getBool('ui_sounds', true); }
  function volume() { return Math.max(0, Math.min(1, PD.getNum('ui_sound_volume', 100) / 100)); }

  /* ---- fallback: the original synthesized tones ---------------------------------------------- */
  function ensure(force) {
    if (!force && !enabled()) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function tone(freq, start, dur, gain, force) {
    var c = ensure(force); if (!c) return;
    try {
      var o = c.createOscillator(), g = c.createGain(), v = volume();
      o.type = 'sine'; o.frequency.setValueAtTime(freq, c.currentTime + start);
      g.gain.setValueAtTime(0.0001, c.currentTime + start);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * v), c.currentTime + start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.03);
    } catch (e) { /* audio is optional */ }
  }
  function synth(kind, force) {
    if (kind === 'startup') { tone(523.25, 0, .16, .055, force); tone(659.25, .08, .20, .045, force); tone(783.99, .16, .28, .035, force); }
    else if (kind === 'appstart') { tone(659.25, 0, .07, .035, force); tone(783.99, .035, .11, .028, force); }
    else if (kind === 'notify') { tone(880, 0, .08, .035, force); tone(1174.66, .06, .15, .025, force); }
    else if (kind === 'close' || kind === 'shutdown') { tone(783.99, 0, .07, .025, force); tone(659.25, .04, .10, .02, force); }
  }

  /* ---- bundled sound files -------------------------------------------------------------------- */
  function base(ev) {
    var a = cache[ev.id];
    if (!a) { a = cache[ev.id] = new Audio(); a.preload = 'auto'; a.src = 'sounds/' + ev.file; }
    return a;
  }
  S.enableFromGesture = function () { ensure(); };
  S.preload = function () { EVENTS.forEach(function (ev) { try { base(ev).load(); } catch (e) { /* ignore */ } }); };

  /* kind: an event id; force = Settings preview (ignores the on/off switches, still follows the volume) */
  S.play = function (kind, force) {
    kind = ALIAS[kind] || kind;
    var ev = BY[kind];
    if (!force && (!enabled() || (ev && !PD.getBool('snd_' + ev.id, true)))) return;
    if (!ev) { synth(kind, force); return; }
    var v = volume(); if (v <= 0) return;
    var now = Date.now(); if (!force && lastAt[kind] && now - lastAt[kind] < 120) return; lastAt[kind] = now;
    try {
      var a = base(ev).cloneNode(true); a.volume = v;
      var p = a.play();
      if (p && p.catch) p.catch(function () { synth(kind, force); });
    } catch (e) { synth(kind, force); }
  };
  S.appOpen = function () { S.play('appstart'); };

  document.addEventListener('pointerdown', S.enableFromGesture, { capture: true, once: false, passive: true });
  document.addEventListener('keydown', S.enableFromGesture, { capture: true, once: false });
  setTimeout(S.preload, 400);

  /* changing the desktop background (wallpaper, picture or video) while the desktop is running */
  var lastBg = 0;
  ['wallpaper', 'wallpaper_ts', 'wallpaper_video_ts'].forEach(function (k) {
    PD.on('cfg:' + k, function () {
      if (PD.stage !== 'desktop' || !(PD.session && PD.session.active)) return;
      var n = Date.now(); if (n - lastBg < 900) return; lastBg = n;
      S.play('background');
    });
  });
  PD.on('cfg:ui_sounds', function () {});
})();
