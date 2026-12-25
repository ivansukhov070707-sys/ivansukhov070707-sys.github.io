/* Generated app shell only: server data, media and map tiles stay on the network. */
'use strict';
const CACHE_PREFIX = 'nearby-shell-';
const CACHE_NAME = CACHE_PREFIX + "95cbbaf3af951d6575c7";
const APP_SHELL = ["/_expo/static/js/web/%5Bid%5D-895d1be80e6dea9c4000f4a969768f3e.js","/_expo/static/js/web/__common-429957539f9bf491e8d759007b32922c.js","/_expo/static/js/web/__expo-metro-runtime-97703ae02682710149335928b974f18d.js","/_expo/static/js/web/_layout-72f6c8dcd50249194f479fe683117241.js","/_expo/static/js/web/_layout-97df2d66d4e66f2a03c1e62fcde42c5b.js","/_expo/static/js/web/index-2f4a5d476c852bcbd05ca8f708345e62.js","/_expo/static/js/web/index-6ccc6b442882ac9374a45c15b8443c79.js","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","/favicon.ico","/icons/apple-touch-icon.png","/icons/icon-192.png","/icons/icon-512.png","/index.html","/licenses/leaflet.txt","/manifest.webmanifest","/nearby-web.css","/pwa-register.js"];
const SHELL_PATHS = new Set(APP_SHELL);
const NETWORK_ONLY_ROOTS = new Set(['api', 'media', 'uploads', 'storage', 'admin']);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(pathname => new Request(new URL(pathname, self.location.origin), {
      cache: 'default', credentials: 'omit', redirect: 'error'
    })));
    // Activate after old tabs close; do not replace their running JavaScript.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  let authenticated = false;
  request.headers.forEach((_value, name) => {
    if (/authorization|(?:^|[-_])(?:auth|token|api[-_]?key)(?:$|[-_])|^cookie$/i.test(name)) authenticated = true;
  });
  const navigation = request.mode === 'navigate' &&
    (/^\/(?:index\.html|map)?$/.test(url.pathname) || /^\/details\/(?:place|osm|event)\/[1-9][0-9]*$/.test(url.pathname)) &&
    [...url.searchParams.keys()].every(key => ['tab','section','q','cats','price','y','view','returnTo','focus','session'].includes(key));
  if (request.method !== 'GET' || url.origin !== self.location.origin || authenticated ||
      NETWORK_ONLY_ROOTS.has(url.pathname.split('/')[1].toLowerCase())) return;
  if (navigation) {
    event.respondWith((async () => {
      // The versioned shell contains no server data. Returning it immediately
      // lets a returning visitor see loading/saved-public-data state during wake.
      return (await (await caches.open(CACHE_NAME)).match('/index.html')) || fetch(request);
    })());
  } else if (!url.search && SHELL_PATHS.has(url.pathname)) {
    event.respondWith((async () => (await (await caches.open(CACHE_NAME)).match(url.pathname)) || fetch(request))());
  }
  // Never write responses from runtime requests to Cache Storage.
});
