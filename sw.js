// Service worker: maakt de app installeerbaar en laat hem zonder bereik werken.
const SHELL = 'shell-v1', OFFLINE = 'tiles-offline', SEEN = 'tiles-seen';
const ASSETS = ['./', 'manifest.webmanifest', 'icon-192.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/(^|\.)tile\.(openstreetmap|waymarkedtrails|opentopomap)\.org$/.test(u.hostname)) e.respondWith(tile(req));
  else if (u.origin === location.origin || u.hostname === 'cdnjs.cloudflare.com') e.respondWith(shell(req));
  // routes, landmarks en zoeken gaan gewoon naar het net
});

// Kaarttegels: eerst wat bewust offline is gezet, dan wat eerder is bekeken, dan het net.
async function tile(req) {
  const hit = await (await caches.open(OFFLINE)).match(req.url, {ignoreVary: true}) || await (await caches.open(SEEN)).match(req.url, {ignoreVary: true});
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { const c = await caches.open(SEEN); c.put(req.url, res.clone()); trim(c); }
  return res;
}
// De bekeken tegels groeien niet eindeloos door: af en toe de oudste eruit.
async function trim(c) {
  if (Math.random() > .02) return;
  const keys = await c.keys();
  if (keys.length > 4000) for (const k of keys.slice(0, 800)) c.delete(k);
}
// De app zelf: eerst het net, zodat een nieuwe versie meteen binnenkomt; zonder bereik de bewaarde kopie.
async function shell(req) {
  const c = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) return hit;
    throw e;
  }
}
