/* PrismaDroid dex - helpers to open installed Android apps. Shared by Start and
   desktop shortcuts. Android apps use their real package IDs; Shizuku freeform is optional, with a normal Android
   launch as the safe fallback whenever floating-window support is unavailable or disabled. */
(function () {
  'use strict';
  var PD = window.Prisma;
  var GENERIC = 'icons/packs/prisma/apps/app-generic.svg';

  /* icon loader: real icon from PackageManager, small queue so the bridge is never flooded */
  var iconCache = {}, queue = [], running = 0;
  function pump() {
    while (running < 2 && queue.length) {
      (function (job) {
        running++;
        PD.acall('getAppIcon', job.pkg).then(function (r) {
          running--;
          iconCache[job.pkg] = r && r.ok ? r.icon : '';
          job.cbs.forEach(function (cb) { cb(iconCache[job.pkg]); });
          pump();
        });
      })(queue.shift());
    }
  }
  function loadIcon(pkg, img) {
    var apply = function (src) { img.src = src || GENERIC; };
    if (iconCache[pkg] !== undefined) return apply(iconCache[pkg]);
    img.src = GENERIC;
    var job = queue.filter(function (j) { return j.pkg === pkg; })[0];
    if (job) job.cbs.push(apply); else { queue.push({ pkg: pkg, cbs: [apply] }); pump(); }
  }

  /* Opens an installed app by its real package ID. */
  PD.launchPkgPlain = function (pkg, quiet) {
    if (PD.cursor) PD.cursor.busy(true);
    return PD.native.async('launchAppAsync', pkg).then(function (r) {
      if (PD.cursor) PD.cursor.busy(false);
      if (!r.ok) { PD.fail(r); return r; }
      if (!quiet) PD.ui.toast('Opened.');
      return r;
    });
  };

  /* Floating windows (Shizuku) when the user turned them on; otherwise (or if Shizuku is not ready) a normal launch. */
  PD.launchPkg = function (pkg, quiet) {
    if (PD.freeform && PD.freeform.enabled()) return PD.freeform.open(pkg, { quiet: quiet });
    return PD.launchPkgPlain(pkg, quiet);
  };

  PD.pkgIcon = loadIcon;
  PD.genericAppIcon = GENERIC;
})();
