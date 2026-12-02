// Registers the service worker and keeps the site up to date.
(function () {
  if (!('serviceWorker' in navigator)) return;

  var hadController = !!navigator.serviceWorker.controller;
  var typed = false;
  var reloading = false;

  // Remember if the visitor has started typing, so an update never wipes their input.
  document.addEventListener('input', function () { typed = true; }, true);

  // A new service worker took over: reload once to show the new version.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!hadController) { hadController = true; return; } // first install, nothing to refresh
    if (reloading || typed) return; // the new version loads on the next visit instead
    reloading = true;
    location.reload();
  });

  window.addEventListener('load', function () {
    // updateViaCache: 'none' makes the browser always fetch sw.js from the network.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      reg.update();
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reg.update();
      });
      setInterval(function () { reg.update(); }, 60 * 60 * 1000);
    }).catch(function () {});
  });
})();
