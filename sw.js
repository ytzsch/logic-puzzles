// Offline support: the app and puzzle pack are kept on the phone.
// Files are served from the phone and refreshed in the background (new versions show on the next launch).
const CACHE = 'lp-__VERSION__';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'engine.js', 'tents.js', 'stars.js', 'binary.js', 'lightup.js', 'sky.js', 'islands.js', 'bridges.js', 'galaxies.js', 'loop.js', 'latin.js', 'ineq.js', 'cage.js', 'flow.js', 'rect.js', 'cross.js', 'lightsout.js', 'codebreak.js', 'words.js', 'wordfit.js', 'worker.js', 'qrcode.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png',
  'pack/nonogram-1.json', 'pack/nonogram-2.json', 'pack/nonogram-3.json', 'pack/nonogram-4.json', 'pack/nonogram-5.json',
  'pack/tents-1.json', 'pack/tents-2.json', 'pack/tents-3.json', 'pack/tents-4.json', 'pack/tents-5.json',
  'pack/stars-1.json', 'pack/stars-2.json', 'pack/stars-3.json', 'pack/stars-4.json', 'pack/stars-5.json',
  'pack/binary-1.json', 'pack/binary-2.json', 'pack/binary-3.json', 'pack/binary-4.json', 'pack/binary-5.json',
  'pack/lightup-1.json', 'pack/lightup-2.json', 'pack/lightup-3.json', 'pack/lightup-4.json', 'pack/lightup-5.json',
  'pack/sky-1.json', 'pack/sky-2.json', 'pack/sky-3.json', 'pack/sky-4.json', 'pack/sky-5.json',
  'pack/islands-1.json', 'pack/islands-2.json', 'pack/islands-3.json', 'pack/islands-4.json', 'pack/islands-5.json',
  'pack/bridges-1.json', 'pack/bridges-2.json', 'pack/bridges-3.json', 'pack/bridges-4.json', 'pack/bridges-5.json',
  'pack/galaxies-1.json', 'pack/galaxies-2.json', 'pack/galaxies-3.json', 'pack/galaxies-4.json', 'pack/galaxies-5.json',
  'pack/loop-1.json', 'pack/loop-2.json', 'pack/loop-3.json', 'pack/loop-4.json', 'pack/loop-5.json',
  'pack/ineq-1.json', 'pack/ineq-2.json', 'pack/ineq-3.json', 'pack/ineq-4.json', 'pack/ineq-5.json',
  'pack/cage-1.json', 'pack/cage-2.json', 'pack/cage-3.json', 'pack/cage-4.json', 'pack/cage-5.json',
  'pack/flow-1.json', 'pack/flow-2.json', 'pack/flow-3.json', 'pack/flow-4.json', 'pack/flow-5.json',
  'pack/rect-1.json', 'pack/rect-2.json', 'pack/rect-3.json', 'pack/rect-4.json', 'pack/rect-5.json',
  'pack/cross-1.json', 'pack/cross-2.json', 'pack/cross-3.json', 'pack/cross-4.json', 'pack/cross-5.json',
  'pack/lights-1.json', 'pack/lights-2.json', 'pack/lights-3.json', 'pack/lights-4.json', 'pack/lights-5.json',
  'pack/code-1.json', 'pack/code-2.json', 'pack/code-3.json', 'pack/code-4.json', 'pack/code-5.json',
  'pack/words-1.json', 'pack/words-2.json', 'pack/words-3.json', 'pack/words-4.json', 'pack/words-5.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const nav = req.mode === 'navigate', key = nav ? new Request(new URL('index.html', self.registration.scope)) : req;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key, {ignoreSearch: true});
    const net = fetch(nav ? key : req).then(res => { if (res.ok) c.put(key, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
