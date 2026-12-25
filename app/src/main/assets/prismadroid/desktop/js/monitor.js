/* PrismaDroid dex - real-time monitor. Every number comes from Android (CPU of this app, memory, battery,
   byte counters, measured TCP ping) or is measured in the page (FPS from requestAnimationFrame).
   Nothing is simulated. The sampler only runs while something (Task Manager, a widget) is using it. */
(function () {
  'use strict';
  var PD = window.Prisma;
  var MAX = 60, POLL_MS = 1000, PING_MS = 6000;
  var mon = PD.monitor = {
    cpu: [], mem: [], fps: [], ping: [], down: [], up: [],
    now: { cpu: null, cpuSystem: null, cores: null, mem: null, fps: null, ping: null, down: null, up: null, battery: null, network: null },
    systemCpuAvailable: false
  };
  var users = 0, pollTimer = null, pingTimer = null, raf = 0, frames = 0, lastFpsT = 0, prevTraffic = null, pinging = false;

  function push(arr, v) { if (v === null || v === undefined || isNaN(v)) return; arr.push(v); if (arr.length > MAX) arr.shift(); }

  function poll() {
    var r = PD.call('getMonitor');
    if (!r || !r.ok) return;
    var n = mon.now;
    n.cores = r.cpu.cores;
    n.cpu = r.cpu.app; n.cpuSystem = r.cpu.system;
    mon.systemCpuAvailable = r.cpu.system !== null && r.cpu.system !== undefined;
    push(mon.cpu, mon.systemCpuAvailable ? r.cpu.system : r.cpu.app);
    var m = r.memory;
    if (m && m.total) { n.mem = { total: m.total, available: m.available, low: m.low, appUsed: m.appUsed, appMax: m.appMax }; push(mon.mem, (m.total - m.available) / m.total * 100); }
    n.battery = r.battery; n.network = r.network;
    var t = r.traffic;
    if (t && prevTraffic && t.t > prevTraffic.t && t.totalRx >= 0 && prevTraffic.totalRx >= 0) {
      var sec = (t.t - prevTraffic.t) / 1000;
      n.down = Math.max(0, (t.totalRx - prevTraffic.totalRx) / sec);
      n.up = Math.max(0, (t.totalTx - prevTraffic.totalTx) / sec);
      push(mon.down, n.down); push(mon.up, n.up);
    }
    prevTraffic = t || null;
    PD.emit('monitor', mon);
  }

  function doPing() {
    if (pinging || document.hidden) return;
    var net = mon.now.network;
    if (net && !net.connected) { mon.now.ping = null; return; }
    pinging = true;
    PD.acall('pingNetwork').then(function (r) {
      if (r && r.ok) { mon.now.ping = r.ms >= 0 ? r.ms : null; if (r.ms >= 0) push(mon.ping, r.ms); }
    }, function () {
      // A rejected native bridge call must not permanently lock the ping sampler.
      mon.now.ping = null;
    }).then(function () {
      pinging = false;
    }, function () {
      pinging = false;
    });
  }

  function tick(ts) {
    raf = requestAnimationFrame(tick);
    frames++;
    if (!lastFpsT) { lastFpsT = ts; return; }
    if (ts - lastFpsT >= 1000) {
      mon.now.fps = Math.round(frames * 1000 / (ts - lastFpsT));
      push(mon.fps, mon.now.fps);
      frames = 0; lastFpsT = ts;
    }
  }

  function start() {
    if (pollTimer) return;
    prevTraffic = null; frames = 0; lastFpsT = 0;
    poll(); pollTimer = setInterval(function () { if (!document.hidden) poll(); }, POLL_MS);
    doPing(); pingTimer = setInterval(doPing, PING_MS);
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    clearInterval(pollTimer); clearInterval(pingTimer); cancelAnimationFrame(raf);
    pollTimer = pingTimer = null; raf = 0;
  }

  /* Returns a release function. The sampler starts with the first user and stops after the last one. */
  mon.use = function () {
    users++; if (users === 1) start();
    var done = false;
    return function () { if (done) return; done = true; users = Math.max(0, users - 1); if (!users) stop(); };
  };

  /* Pause sampling while Android has the app in the background (PrismaNative 'host' events). */
  PD.native.on('host', function (e) {
    if (!users) return;
    if (e.state === 'pause') stop(); else if (e.state === 'resume') start();
  });
})();
