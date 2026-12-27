// Keeps the app opening without internet. Bump CACHE when fonts or icons change.
const CACHE = 'dutch-lessons-v6';
const FILES = ['./', './style.css', './lessons.js', './words.js', './audio.js', './cats.js', './play.js', './app.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './fonts/atkinson.woff2', './fonts/bricolage.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
// Only clear this app's old caches. The other apps on github.io share the same storage.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dutch-lessons-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return; // GitHub calls are never cached
  const path = new URL(q.url).pathname;
  if (path.endsWith('.mp4') || q.headers.has('range')) return; // Safari needs to fetch these itself
  if (path.endsWith('.mp3')) return e.respondWith(caches.open(CACHE).then(async c => (await c.match(q)) || fetch(q).then(async r => { if (r.ok) await c.put(q, r.clone()); return r; })));
  const saved = () => caches.open(CACHE).then(c => c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true }));
  if (/\.(woff2|png)$/.test(new URL(q.url).pathname)) return e.respondWith(saved().then(r => r || fetch(q)));
  // Newest version first, saved copy if the connection is slow or gone
  const net = fetch(q.mode === "navigate" ? q.url : q, { cache: 'no-cache' }).then(async r => { if (r.ok && !r.redirected) (await caches.open(CACHE)).put(q.mode === 'navigate' ? './' : q, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net.catch(() => null), new Promise(r => setTimeout(r, 3000, null))]).then(async r => r || await saved() || net));
});
