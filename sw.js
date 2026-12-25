// Network first, so a new deploy shows up at once. The saved copy is only used offline.
const CACHE = 'farmhammer-v15';
const SHELL = [
  './',
  'src/battle/ai.js',
  'src/battle/bell.js',
  'src/battle/company.js',
  'src/battle/grafts.js',
  'src/battle/hex.js',
  'src/battle/machine-ai.js',
  'src/battle/machine.js',
  'src/battle/missions.js',
  'src/battle/plan.js',
  'src/battle/random.js',
  'src/battle/roster.js',
  'src/battle/rules.js',
  'src/battle/toolyard.js',
  'src/campaign/missions.js',
  'src/campaign/progress.js',
  'src/install.js',
  'src/main.js',
  'src/render/iron.js',
  'src/render/lit.js',
  'src/render/pace.js',
  'src/render/passes.js',
  'src/scene/actors.js',
  'src/scene/boxer.js',
  'src/scene/effects.js',
  'src/scene/models.js',
  'src/scene/signs.js',
  'src/scene/places/barn.js',
  'src/scene/places/field.js',
  'src/scene/places/gate.js',
  'src/scene/places/garden.js',
  'src/scene/places/lane.js',
  'src/scene/places/pieces.js',
  'src/scene/places/threshing.js',
  'src/scene/places/winter.js',
  'src/scene/pasture.js',
  'src/scene/plough.js',
  'src/scene/stage.js',
  'src/scene/textures.js',
  'src/scene/yard.js',
  'src/style.css',
  'src/ui/campaign.css',
  'src/ui/campaign.js',
  'src/ui/audio-list.js',
  'src/ui/hud.js',
  'src/ui/machine.css',
  'src/ui/sound.css',
  'src/ui/sound.js',
  'src/ui/squad.js',
  'src/ui/story.css',
  'src/ui/story.js', 'src/ui/walk.js',
  'src/battle/units.js',
  'src/missions/black-smoke.js',
  'src/missions/chatter.js',
  'src/missions/chalk-quarry.js',
  'src/missions/stakes-in-the-hill.js',
  'src/missions/the-cap.js',
  'src/missions/timber-road.js',
  'src/scene/places/camp.js',
  'src/scene/places/cap.js',
  'src/scene/places/hill.js',
  'src/scene/places/gateroad.js',
  'src/scene/places/millhill.js',
  'src/scene/places/quarry.js',
  'src/scene/places/road.js',
  'src/scene/props.js',
  'src/ui/choice.css',
  'src/ui/choice.js',
  'src/missions/company-camp.js',
  'src/missions/falling-iron.js',
  'src/missions/gatehouse.js',
  'src/missions/long-barn.js',
  'src/missions/market-wagon.js',
  'src/missions/the-deed.js',
  'src/missions/threshing-floor.js',
  'src/missions/ring-it-yourself.js',
  'src/missions/the-bill.js',
  'src/missions/tool-yard.js',
  'vendor/three.js',
  'assets/fonts/grenze-400.woff2',
  'assets/fonts/grenze-600.woff2',
  'assets/fonts/grenze-gotisch.woff2',
  'assets/map/windmill-held.webp',
  'assets/map/windmill-mill-1.webp',
  'assets/map/windmill-mill-2.webp',
  'assets/map/windmill-mill-3.webp',
  'assets/map/windmill-won.webp',
  'assets/models/boxer.glb',
  'assets/models/engine.glb',
  'assets/models/shed.glb',
  'assets/models/skull.glb',
  'assets/models/props.glb',
  'assets/models/livestock.glb',
  'assets/models/house.glb',
  'assets/models/cast/tallow.glb',
  'assets/models/cast/nettle.glb',
  'assets/models/cast/quill.glb',
  'assets/models/cast/pockets.glb',
  'assets/models/cast/clarion.glb',
  'assets/models/cast/marrow.glb',
  'assets/models/cast/thrale.glb',
  'assets/models/cast/gilt.glb',
  'assets/models/cast/hasp.glb',
  'assets/models/cast/hand.glb',
  'assets/models/cast/gateman.glb',
  'assets/models/cast/fowler.glb',
  'assets/models/cast/foreman.glb',
  'assets/models/cast/straw.glb',
  'assets/models/cast/tallstraw.glb',
  'assets/models/cast/navvy.glb',
  'assets/models/cast/surveyor.glb',
  'assets/models/cast/chainman.glb',
  'assets/models/cast/blaster.glb',
  'assets/models/cast/clerk.glb',
  'assets/models/cast/tractor.glb',
  'assets/models/cast/slate.glb',
  'assets/models/mill.glb',
  'assets/map/held.webp',
  'assets/map/won.webp',
  'assets/audio/effects.mp3',
  'assets/audio/title.mp3',
  'assets/audio/battle.mp3',
  'assets/audio/arrival.mp3',
  'assets/audio/thunderplough.mp3',
  'assets/audio/victory.mp3',
  'assets/audio/defeat.mp3',
  'assets/audio/walk.mp3',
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
