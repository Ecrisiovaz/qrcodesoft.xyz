/*
 * QRcodesoft service worker
 *
 * - HTML, CSS, JS and the manifest are fetched from the network first, so a new
 *   deploy shows up on the next visit. The cache is only the offline fallback.
 * - Fonts and icons rarely change, so they are served from the cache first.
 *   If you replace one of them, change VERSION below.
 * - Every version has its own cache. Old caches are deleted when a new
 *   service worker activates.
 * - Third-party requests (for example Google AdSense) are never touched.
 */
var VERSION = 'qrcodesoft-v7';

var PRECACHE = [
  './',
  'index.html',
  'privacy.html',
  'terms.html',
  'barcode.html',
  'legal.css',
  'qrcode.js',
  'jsbarcode.min.js',
  'register-sw.js',
  'manifest.webmanifest',
  'fonts/bricolage.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (cache) {
      // cache: 'reload' skips the browser's HTTP cache, so a stale copy from the host is never precached.
      return Promise.all(PRECACHE.map(function (url) {
        return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
          if (!res.ok) throw new Error(url + ' ' + res.status);
          return cache.put(url, res);
        });
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function isStatic(url) {
  return /\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(url.pathname);
}

function networkFirst(request) {
  // 'no-cache' revalidates with the server, so the browser and host caches cannot serve an old copy.
  return fetch(request, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put(request, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (request.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(function (hit) {
    return hit || fetch(request).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(request, copy); });
      }
      return res;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(isStatic(url) ? cacheFirst(req) : networkFirst(req));
});
