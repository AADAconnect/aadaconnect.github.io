/*
 * AADAconnect service worker
 * ---------------------------------------------------------------------------
 * Purpose: make the app shell (HTML/CSS/JS) installable and available
 * offline. It intentionally does NOT touch MQTT/network traffic — device
 * control still requires a live connection, this only avoids a blank screen
 * / broken layout when the shell itself can't be fetched (flaky network,
 * airplane mode toggling, etc).
 *
 * Strategy:
 *  - App shell (same-origin HTML/CSS/JS, listed explicitly below): cache-first,
 *    with a background network update ("stale-while-revalidate") so pages stay
 *    fresh after a deploy without ever blocking on the network.
 *  - Navigation requests: network-first with a cache fallback, so a signed-in
 *    user reloading with no connection still lands on a page instead of the
 *    browser's offline error screen.
 *  - Images under /assets/ (device photos, room backgrounds, logos) are
 *    intentionally NOT in the install-time precache list below — those are
 *    added by you outside this repo, and `cache.addAll()` fails atomically if
 *    even one listed URL 404s, which would break the whole install. They're
 *    still cached opportunistically the first time each one is requested,
 *    via the same stale-while-revalidate handler as everything else.
 *  - Everything else (MQTT over WSS, third-party CDN scripts/fonts): left
 *    alone and passed straight through to the network.
 */

const CACHE_VERSION = 'v4.0.5';
const CACHE_NAME = `aadaconnect-shell-${CACHE_VERSION}`;

const APP_SHELL = [
  'index.html',
  'login.html',
  'dashboard.html',
  'control.html',
  'wifi_setup.html',
  'manifest.json',

  'css/base/reset.css',
  'css/control/device-panel.css',
  'css/control/layout.css',
  'css/control/overlays.css',
  'css/control/scheduling.css',
  'css/control/sheets.css',
  'css/control/timer.css',
  'css/control/tokens.css',
  'css/dashboard/detail.css',
  'css/dashboard/device-grid.css',
  'css/dashboard/layouts.css',
  'css/dashboard/nav-overlay.css',
  'css/dashboard/rooms.css',
  'css/dashboard/shell.css',
  'css/dashboard/states.css',
  'css/dashboard/tokens.css',
  'css/index/index.css',
  'css/login/feedback.css',
  'css/login/login-card.css',
  'css/login/modals.css',
  'css/login/tokens.css',
  'css/wifi_setup/cards.css',
  'css/wifi_setup/controls.css',
  'css/wifi_setup/dialog.css',
  'css/wifi_setup/shell.css',
  'css/wifi_setup/tokens.css',

  'js/common/pwa-register.js',
  'js/control/haptics.js',
  'js/control/init.js',
  'js/control/media-protection.js',
  'js/control/mqtt.js',
  'js/control/rooms.js',
  'js/control/scheduling.js',
  'js/control/state.js',
  'js/control/theme.js',
  'js/control/timer-capsule.js',
  'js/control/timer.js',
  'js/control/ui.js',
  'js/dashboard/device-detail.js',
  'js/dashboard/device-grid.js',
  'js/dashboard/device-menu.js',
  'js/dashboard/device-removal.js',
  'js/dashboard/haptics.js',
  'js/dashboard/init.js',
  'js/dashboard/mqtt.js',
  'js/dashboard/network.js',
  'js/dashboard/room-device-assignment.js',
  'js/dashboard/rooms.js',
  'js/dashboard/settings.js',
  'js/dashboard/sheets.js',
  'js/dashboard/state.js',
  'js/index/index-router.js',
  'js/index/index.js',
  'js/login/auth.js',
  'js/login/init.js',
  'js/login/ui-feedback.js',
  'js/wifi_setup/init.js',
  'js/wifi_setup/provisioning.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('aadaconnect-shell-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle same-origin GET requests; let MQTT/WSS and third-party
  // CDN requests (fonts, icons, mqtt.js, etc.) go straight to the network.
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) {
    return;
  }

  // Network-first for everything same-origin: always try the live network
  // response first, cache a copy of it for offline use, and only fall back
  // to whatever's cached if the network fetch actually fails. Navigations
  // additionally fall back to the cached index.html if nothing else is
  // cached for that exact URL, so a signed-in user reloading with no
  // connection still lands on a page instead of the browser's offline
  // error screen.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('index.html');
          return undefined;
        })
      )
  );
});
