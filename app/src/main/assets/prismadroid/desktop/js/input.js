/* PrismaDroid dex - input: touch pointer state and the mouse "back" button. */
(function () {
  'use strict';
  var PD = window.Prisma;

  /* Touch is also a real desktop pointing surface in PrismaDroid. The native Activity draws the
     cursor above both the shell WebView and native browser WebViews; these listeners only keep the
     desktop cursor state coherent and let long-press context menus continue to work. */
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') document.documentElement.classList.add('touch-pointer-active');
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (e.pointerType === 'touch') setTimeout(function () { document.documentElement.classList.remove('touch-pointer-active'); }, 80);
  }, true);
  /* mouse "back" button */
  document.addEventListener('mouseup', function (e) { if (e.isTrusted && e.button === 3 && PD.onBack) { e.preventDefault(); PD.onBack(); } });
})();
