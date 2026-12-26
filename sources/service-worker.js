/* Generated precache manifest. Bump CACHE_VERSION whenever app assets change. */
const CACHE_VERSION = 'dnd5e-offline-v73';
const PRECACHE = [
  "./css/app.css",
  "./data/backgrounds.json",
  "./data/cc.json",
  "./data/class.json",
  "./data/condition.json",
  "./data/feat.json",
  "./data/item.json",
  "./data/lvl.json",
  "./data/magicitem.json",
  "./data/manifest.json",
  "./data/monster.json",
  "./data/races.json",
  "./data/rules.json",
  "./data/spells.json",
  "./data/spells24.json",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./js/creator.js",
  "./js/importer.js",
  "./js/lib/parsers.js",
  "./js/lib/pdfCharacterImporter.js",
  "./js/lib/resourceDetector.js",
  "./js/lib/sheetPdf.js",
  "./js/sheet/attacks.js",
  "./js/sheet/backup.js",
  "./js/sheet/boot.js",
  "./js/sheet/classes.js",
  "./js/sheet/compendium.js",
  "./js/sheet/core.js",
  "./js/sheet/data.js",
  "./js/sheet/events.js",
  "./js/sheet/fields.js",
  "./js/sheet/homebrew.js",
  "./js/sheet/items.js",
  "./js/sheet/layout.js",
  "./js/sheet/level.js",
  "./js/sheet/library.js",
  "./js/sheet/order.js",
  "./js/sheet/pdfexport.js",
  "./js/sheet/racebg.js",
  "./js/sheet/render.js",
  "./js/sheet/rtip.js",
  "./js/sheet/rules.js",
  "./js/sheet/settings.js",
  "./js/sheet/spells.js",
  "./js/sheet/storage.js",
  "./js/sheet/tips.js",
  "./js/sheet/traits.js",
  "./manifest.webmanifest",
  "./vendor/ocr/eng-traineddata.wasm",
  "./vendor/ocr/tesseract-core-lstm.wasm.js",
  "./vendor/ocr/tesseract-core-relaxedsimd-lstm.wasm.js",
  "./vendor/ocr/tesseract-core-simd-lstm.wasm.js",
  "./vendor/ocr/tesseract.min.js",
  "./vendor/ocr/w.js",
  "./vendor/ocr/words-en.wasm",
  "./vendor/ocr/worker.min.js",
  "./vendor/pdflib/pdf-lib.min.js",
  "./vendor/pdfjs/pdf.min.js",
  "./vendor/pdfjs/pdf.worker.min.js"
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
