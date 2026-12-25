// Network first, so a new deploy shows up at once. The saved copy is only used offline.
const CACHE = 'farmhammer-v3';
const SHELL = [
  './',
  'src/battle/ai.js',
  'src/battle/hex.js',
  'src/battle/random.js',
  'src/battle/roster.js',
  'src/battle/rules.js',
  'src/battle/toolyard.js',
  'src/install.js',
  'src/main.js',
  'src/render/iron.js',
  'src/render/lit.js',
  'src/render/passes.js',
  'src/scene/actors.js',
  'src/scene/boxer.js',
  'src/scene/effects.js',
  'src/scene/models.js',
  'src/scene/stage.js',
  'src/scene/textures.js',
  'src/scene/yard.js',
  'src/style.css',
  'src/ui/hud.js',
  'src/ui/sound.js',
  'vendor/three.js',
  'assets/fonts/grenze-400.woff2',
  'assets/fonts/grenze-600.woff2',
  'assets/fonts/grenze-gotisch.woff2',
  'assets/models/boxer.glb',
  'assets/models/shed.glb',
  'assets/models/skull.glb',
  'assets/models/figures.glb',
  'manifest.webmanifest',
  'assets/icons/iron-180.png',
  'assets/icons/iron-192.png',
  'assets/icons/iron-512.png',
];

// 'no-cache' asks the server whether each file changed. Without it the browser may reuse files for
// ten minutes on GitHub Pages, and mix old and new ones.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((file) => new Request(file, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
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
      const fresh = await fetch(request, { cache: 'no-cache' });
      if (fresh.ok) event.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (err) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
