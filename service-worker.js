/**
 * service-worker.js
 * Offline-first cache strategy:
 *  - App shell (HTML/CSS/JS/icons/manifest) is precached on install and
 *    served cache-first, so the app works fully offline after first visit.
 *  - Google Fonts (Inter) are runtime-cached with a stale-while-revalidate
 *    strategy so the chosen typeface keeps working offline after the
 *    first successful online load.
 */
'use strict';

var CACHE_VERSION = 'ladv-v1';
var SHELL_CACHE = CACHE_VERSION + '-shell';
var FONT_CACHE = CACHE_VERSION + '-fonts';

var SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/styles.css',
  './js/lunar.js',
  './js/i18n.js',
  './js/app.js',
  './icons/favicon.svg',
  './icons/favicon-32.png',
  './icons/favicon-16.png',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return cache.addAll(SHELL_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf(CACHE_VERSION) !== 0; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

function isFontRequest(url) {
  return url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  // Runtime cache: Google Fonts (stale-while-revalidate)
  if (isFontRequest(url)) {
    event.respondWith(
      caches.open(FONT_CACHE).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var networkFetch = fetch(req).then(function (resp) {
            if (resp && resp.status === 200) cache.put(req, resp.clone());
            return resp;
          }).catch(function () { return cached; });
          return cached || networkFetch;
        });
      })
    );
    return;
  }

  // App shell: cache-first, falling back to network, then to cached index.html for navigations
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (resp) {
          if (resp && resp.status === 200 && (resp.type === 'basic' || resp.type === 'default')) {
            var copy = resp.clone();
            caches.open(SHELL_CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return resp;
        }).catch(function () {
          if (req.mode === 'navigate') return caches.match('./index.html');
          return undefined;
        });
      })
    );
  }
});
