/**
 * PAPER CHIPS — Offline service worker (adapted from Classic Arcade)
 *
 * Network first, with a full offline copy saved at install time. Online, files always
 * come from the server together; offline, or when the server takes over 4 seconds, a page
 * and everything it loads come from the offline copy, so versions never mix.
 *
 * Bump the number in CACHE_NAME in every change to the site: that is what tells installed
 * copies there is an update. tests/site.test.mjs checks that FILES lists everything.
 */

// Other apps can share this web address, so only ever touch caches with our prefix
// (the app's first name, kept so old copies still get cleaned up).
const CACHE_PREFIX = 'tambayan-casino-';
const CACHE_NAME = `${CACHE_PREFIX}v6`;
const NETWORK_TIMEOUT_MS = 4000;

const FILES = [
  './',
  './games/baccarat/app.js',
  './games/baccarat/engine.js',
  './games/baccarat/index.html',
  './games/baccarat/strings.js',
  './games/baccarat/style.css',
  './games/bingo/app.js',
  './games/bingo/engine.js',
  './games/bingo/index.html',
  './games/bingo/strings.js',
  './games/bingo/style.css',
  './games/blackjack/app.js',
  './games/blackjack/engine.js',
  './games/blackjack/index.html',
  './games/blackjack/strings.js',
  './games/blackjack/style.css',
  './games/classic-slot/app.js',
  './games/classic-slot/art/bar-blur.webp',
  './games/classic-slot/art/bar.webp',
  './games/classic-slot/art/bell-blur.webp',
  './games/classic-slot/art/bell.webp',
  './games/classic-slot/art/frame.webp',
  './games/classic-slot/art/kalamansi-blur.webp',
  './games/classic-slot/art/kalamansi.webp',
  './games/classic-slot/art/lights-0.webp',
  './games/classic-slot/art/lights-1.webp',
  './games/classic-slot/art/mango-blur.webp',
  './games/classic-slot/art/mango.webp',
  './games/classic-slot/art/parol-blur.webp',
  './games/classic-slot/art/parol.webp',
  './games/classic-slot/art/seven-blur.webp',
  './games/classic-slot/art/seven.webp',
  './games/classic-slot/engine.js',
  './games/classic-slot/index.html',
  './games/classic-slot/strings.js',
  './games/classic-slot/style.css',
  './games/classic-slot/symbols.js',
  './games/color-game/app.js',
  './games/color-game/art/dice-last.webp',
  './games/color-game/art/dice-loop.webp',
  './games/color-game/art/dice-rest.webp',
  './games/color-game/art/lounge-tall.webp',
  './games/color-game/art/lounge-wide.webp',
  './games/color-game/engine.js',
  './games/color-game/index.html',
  './games/color-game/strings.js',
  './games/color-game/style.css',
  './games/fruit-falls/app.js',
  './games/fruit-falls/engine.js',
  './games/fruit-falls/index.html',
  './games/fruit-falls/strings.js',
  './games/fruit-falls/style.css',
  './games/keno/app.js',
  './games/keno/engine.js',
  './games/keno/index.html',
  './games/keno/strings.js',
  './games/keno/style.css',
  './games/lucky-9/app.js',
  './games/lucky-9/engine.js',
  './games/lucky-9/index.html',
  './games/lucky-9/strings.js',
  './games/lucky-9/style.css',
  './games/parol-nights/app.js',
  './games/parol-nights/engine.js',
  './games/parol-nights/index.html',
  './games/parol-nights/strings.js',
  './games/parol-nights/style.css',
  './games/roulette/app.js',
  './games/roulette/engine.js',
  './games/roulette/index.html',
  './games/roulette/strings.js',
  './games/roulette/style.css',
  './games/video-poker/app.js',
  './games/video-poker/engine.js',
  './games/video-poker/index.html',
  './games/video-poker/strings.js',
  './games/video-poker/style.css',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './index.html',
  './manifest.webmanifest',
  './shared/art/card-back.webp',
  './shared/art/chip-10.webp',
  './shared/art/chip-100.webp',
  './shared/art/chip-1000.webp',
  './shared/art/chip-10000.webp',
  './shared/art/chip-50.webp',
  './shared/art/chip-500.webp',
  './shared/art/chip-5000.webp',
  './shared/art/coins.webp',
  './shared/art/felt-blue.webp',
  './shared/art/felt-green.webp',
  './shared/art/hall-tall.webp',
  './shared/art/hall-wide.webp',
  './shared/art/jack-0.webp',
  './shared/art/jack-1.webp',
  './shared/art/jack-2.webp',
  './shared/art/jack-3.webp',
  './shared/art/king-0.webp',
  './shared/art/king-1.webp',
  './shared/art/king-2.webp',
  './shared/art/king-3.webp',
  './shared/art/marquees.webp',
  './shared/art/materials.webp',
  './shared/art/menu-blackjack.webp',
  './shared/art/menu-classic-slot.webp',
  './shared/art/menu-color-game.webp',
  './shared/art/queen-0.webp',
  './shared/art/queen-1.webp',
  './shared/art/queen-2.webp',
  './shared/art/queen-3.webp',
  './shared/art/reel-symbols.webp',
  './shared/audio.js',
  './shared/backup.js',
  './shared/bets.js',
  './shared/cabinet.css',
  './shared/cards.js',
  './shared/casino.css',
  './shared/device.js',
  './shared/dialog.js',
  './shared/fx.js',
  './shared/games.js',
  './shared/i18n.js',
  './shared/menu.js',
  './shared/nine-table.js',
  './shared/nine.css',
  './shared/nine.js',
  './shared/pages.css',
  './shared/reel-art.js',
  './shared/reels.css',
  './shared/reels.js',
  './shared/rng.js',
  './shared/round.js',
  './shared/settings.js',
  './shared/shell.js',
  './shared/stats.js',
  './shared/storage.js',
  './shared/strings.js',
  './shared/toast.js',
  './shared/update.js',
  './shared/wallet.js',
  './shared/wheel.css',
  './shared/wheel.js',
  './stats.html',
];

const isCacheable = (res) => res && res.ok && res.type === 'basic' && !res.redirected;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // All or nothing: a failed download keeps the old version and is retried later
    await Promise.all(FILES.map(async (url) => {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!isCacheable(res)) throw new Error(`Could not save ${url}`);
      await cache.put(url, res);
    }));
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function fromCache(request) {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  // Directory URLs (…/games/hangman/) fall back to their index.html
  if (request.mode === 'navigate') {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/')) {
      return cache.match(new URL('index.html', url).href);
    }
  }
  return undefined;
}

async function fromNetwork(request) {
  const isNavigation = request.mode === 'navigate';
  // 'no-cache' revalidates with the server (cheap 304s) instead of trusting a stale
  // HTTP-cached copy. Navigation requests can't be re-initialised, so use their URL.
  let response = await fetch(
    isNavigation
      ? new Request(request.url, { cache: 'no-cache', credentials: 'same-origin' })
      : new Request(request, { cache: 'no-cache' })
  );
  // GitHub Pages redirects folder URLs without a trailing slash; a redirected response
  // can't answer a navigation, so let the browser follow the redirect itself.
  if (isNavigation && response.redirected) {
    response = await fetch(request);
  }
  return response;
}

function offlineResponse() {
  return new Response('Offline and not saved for offline play yet.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

// Pages whose HTML came from the offline copy (no connection, or the server was too
// slow). Everything such a page loads also comes from the offline copy, so a page
// never mixes files from two versions.
const pagesOnOfflineCopy = new Set();

async function handleNavigation(event) {
  const { request } = event;
  const network = fromNetwork(request);
  network.catch(() => {}); // a late failure after the offline copy answered is fine
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => resolve('slow'), NETWORK_TIMEOUT_MS);
  });
  const useOfflineCopy = async () => {
    const cached = await fromCache(request);
    if (cached && event.resultingClientId) pagesOnOfflineCopy.add(event.resultingClientId);
    return cached;
  };
  try {
    const first = await Promise.race([network, slow]);
    if (first !== 'slow') return first;
    return (await useOfflineCopy()) || (await network);
  } catch {
    return (await useOfflineCopy()) || offlineResponse();
  } finally {
    clearTimeout(timer);
  }
}

async function handleFile(event) {
  const { request } = event;
  if (pagesOnOfflineCopy.has(event.clientId)) {
    const cached = await fromCache(request);
    if (cached) return cached;
  }
  try {
    return await fromNetwork(request);
  } catch {
    return (await fromCache(request)) || offlineResponse();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? handleNavigation(event) : handleFile(event));
});
