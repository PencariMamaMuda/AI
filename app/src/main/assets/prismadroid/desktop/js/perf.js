/* PrismaDroid dex - adaptive performance governor (6.2.2).
   Samples real frame times in short bursts. When the desktop is slow it switches on `html.pd-lite`
   (no backdrop blur, lighter shadows, shorter transitions) and switches it off again once frames recover.
   Settings > Power > Performance mode: auto | on | off.  No feature is removed - only expensive effects. */
(function () {
  'use strict';
  var PD = window.Prisma, root = document.documentElement;
  var perf = PD.perf = { lite: false, avg: 0 }, slow = 0, fast = 0, running = false;

  function setLite(v) { if (perf.lite === v) return; perf.lite = v; root.classList.toggle('pd-lite', v); }
  perf.apply = function () {
    var m = PD.get('perf_mode', 'auto');
    if (m === 'on') setLite(true); else if (m === 'off') setLite(false);
    else if (!perf.lite) { slow = 0; }
  };
  /* run a callback when the browser is idle (falls back to a short timeout) */
  PD.idle = function (fn, timeout) {
    if (window.requestIdleCallback) return window.requestIdleCallback(fn, { timeout: timeout || 800 });
    return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 40);
  };
  /* flag heavy interaction (drag/resize) so CSS can drop blur while it lasts */
  var busy = 0;
  perf.busy = function (on) {
    busy = Math.max(0, busy + (on ? 1 : -1));
    root.classList.toggle('pd-drag', busy > 0);
  };

  function sample() {
    if (running || document.hidden || PD.stage !== 'desktop' || PD.get('perf_mode', 'auto') !== 'auto') return;
    running = true;
    var n = 0, last = 0, sum = 0;
    (function f(t) {
      if (last) { var d = t - last; if (d < 250) { sum += d; n++; } }
      last = t;
      if (n < 40 && !document.hidden) { requestAnimationFrame(f); return; }
      running = false;
      if (n < 20) return;
      perf.avg = sum / n;
      if (perf.avg > 30) { fast = 0; if (++slow >= 2) setLite(true); }
      else if (perf.avg < 20) { slow = 0; if (++fast >= 3) setLite(false); }
    })(0);
    /* the first rAF argument is a timestamp; kick the loop */
  }
  function kick() { requestAnimationFrame(function (t) { /* warm-up frame */ requestAnimationFrame(function () { sample(); }); }); }
  setInterval(function () { if (!document.hidden) kick(); }, 20000);
  PD.on('session:start', function () { setTimeout(kick, 4000); });
  PD.on('win:created', function () { setTimeout(kick, 1500); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(kick, 1200); });
  perf.apply();
})();
