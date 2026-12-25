// Network first, so a new deploy shows up at once. The saved copy is only used offline.
const CACHE = 'farmhammer-v2';
const SHELL = [
  './',
  'src/style.css',
  'src/install.js',
  'src/main.js',
  'src/render/passes.js',
  'src/scene/boxer.js',
  'src/scene/hex.js',
  'src/scene/models.js',
  'src/scene/textures.js',
  'src/scene/yard.js',
  'src/styles/glass.js',
  'src/styles/ink.js',
  'src/styles/iron.js',
  'src/styles/lit.js',
  'src/styles/pixel.js',
  'vendor/three.js',
  'assets/fonts/grenze-400.woff2',
  'assets/fonts/grenze-600.woff2',
  'assets/fonts/grenze-gotisch.woff2',
  'assets/models/boxer-panes.glb',
  'assets/models/boxer.glb',
  'assets/models/engine-panes.glb',
  'assets/models/engine.glb',
  'assets/models/shed-panes.glb',
  'assets/models/shed.glb',
  'assets/models/skull-panes.glb',
  'assets/models/skull.glb',
  'manifest-glass.webmanifest',
  'manifest-ink.webmanifest',
  'manifest-iron.webmanifest',
  'manifest-pixel.webmanifest',
  'assets/icons/iron-180.png',
  'assets/icons/iron-192.png',
  'assets/icons/iron-512.png',
  'assets/icons/pixel-180.png',
  'assets/icons/pixel-192.png',
  'assets/icons/pixel-512.png',
  'assets/icons/ink-180.png',
  'assets/icons/ink-192.png',
  'assets/icons/ink-512.png',
  'assets/icons/glass-180.png',
  'assets/icons/glass-192.png',
  'assets/icons/glass-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('farmhammer-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request);
      if (fresh.ok) event.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (err) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
