// Makes the landing page and the published games work offline. index.html registers it and fills the same cache.
// Online, the newest file always wins. The copy is used without a connection, or when the network takes too long.
const CACHE = 'games-offline'; // Also in index.html.
const PATIENCE = 4000;
const root = new URL('./', location).pathname;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(root)) return;
  const path = url.pathname.slice(root.length).replace(/(^|\/)index\.html$/, '$1');
  // Everything else is left alone, TimeClicker above all: it has its own offline copy.
  if (path !== '' && path !== 'manifest.json' && path !== 'shared/pad.js' && !/^(dist|icons|app)\//.test(path)) return;
  const key = url.origin + root + path;
  const fresh = (async () => {
    const answer = await fetch(e.request);
    // A redirected answer may not be used for a page later on.
    if (answer.status === 200 && !answer.redirected) {
      const copy = answer.clone();
      await caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); // A full disk must not stop a game.
    }
    return answer;
  })();
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const late = new Promise(done => setTimeout(done, PATIENCE));
    const answer = await Promise.race([fresh.catch(() => null), late]);
    if (answer && answer.status < 500) return answer;
    return (await caches.match(key, { cacheName: CACHE })) ?? answer ?? fresh;
  })());
});
