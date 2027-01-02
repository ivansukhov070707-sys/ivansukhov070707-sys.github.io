/* Generated app shell only: server data, media and map tiles stay on the network. */
'use strict';
const CACHE_PREFIX = 'nearby-shell-';
const CACHE_NAME = CACHE_PREFIX + "1066b92d4bc34cf031df";
const APP_SHELL = ["/_expo/static/js/web/%5Bid%5D-054f3ac08f05d8468f6f181860961518.js","/_expo/static/js/web/__common-ac2346115c58a9af705e70161a901245.js","/_expo/static/js/web/__expo-metro-runtime-97703ae02682710149335928b974f18d.js","/_expo/static/js/web/_layout-72f6c8dcd50249194f479fe683117241.js","/_expo/static/js/web/_layout-97df2d66d4e66f2a03c1e62fcde42c5b.js","/_expo/static/js/web/index-999d0bffc0900009a0a9208de1e6d4fd.js","/_expo/static/js/web/index-f272a0f10f68a7e8ec4c6b68705b12d3.js","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/AntDesign.3f78af31cca60105799838a1a7a59fbd.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Entypo.31b5ffea3daddc69dd01a1f3d6cf63c5.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/EvilIcons.140c53a7643ea949007aa9a282153849.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Feather.ca4b48e04dc1ce10bfbddb262c8b835f.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome.b06871f281fee6b241d60582ae9369b9.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome5_Brands.3b89dd103490708d19a95adcae52210e.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome5_Regular.1f77739ca9ff2188b539c36f30ffa2be.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome5_Solid.605ed7926cf39a2ad5ec2d1f9d391d3d.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome6_Brands.56c8d80832e37783f12c05db7c8849e2.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome6_Regular.370dd5af19f8364907b6e2c41f45dbbf.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome6_Solid.adec7d6f310bc577f05e8fe06a5daccf.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Fontisto.b49ae8ab2dbccb02c4d11caaacf09eab.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Foundation.e20945d7c929279ef7a6f1db184a4470.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.b4eb097d35f44ed943676fd56f6bdc51.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.6e435534bd35da5fef04168860a9b8fa.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialIcons.4e85bc9ebe07e0340c9c4fc2f6c38908.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Octicons.871378c6eab492a3e689a9385dc45a12.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/SimpleLineIcons.d2285965fe34b05465047401b8595dd0.ttf","/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Zocial.1681f34aaca71b8dfb70756bca331eb2.ttf","/favicon.ico","/icons/apple-touch-icon.png","/icons/icon-192.png","/icons/icon-512.png","/index.html","/licenses/leaflet.txt","/manifest.webmanifest","/nearby-web.css","/pwa-register.js"];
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
