/* Generated precache manifest. Bump CACHE_VERSION whenever app assets change. */
const CACHE_VERSION = 'dnd5e-offline-v10';
const PRECACHE = [
  "./backgrounds.json",
  "./creator.js",
  "./data/cc.json",
  "./data/class.json",
  "./data/condition.json",
  "./data/feat.json",
  "./data/item.json",
  "./data/magicitem.json",
  "./data/manifest.json",
  "./data/monster.json",
  "./icons/icon.svg",
  "./importer.js",
  "./index.html",
  "./lvl.json",
  "./manifest.webmanifest",
  "./ocr/eng-traineddata.wasm",
  "./ocr/tesseract-core-lstm.wasm.js",
  "./ocr/tesseract-core-relaxedsimd-lstm.wasm.js",
  "./ocr/tesseract-core-simd-lstm.wasm.js",
  "./ocr/tesseract.min.js",
  "./ocr/w.js",
  "./ocr/words-en.wasm",
  "./ocr/worker.min.js",
  "./parsers.js",
  "./pdfCharacterImporter.js",
  "./resourceDetector.js",
  "./pdf.min.js",
  "./pdf.worker.min.js",
  "./races.json",
  "./spells.json",
  "./spells24.json"
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(PRECACHE);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE_VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(req, {ignoreSearch: true});
    if (cached) return cached;
    try {
      const response = await fetch(req);
      if (response && response.ok) cache.put(req, response.clone());
      return response;
    } catch (err) {
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
