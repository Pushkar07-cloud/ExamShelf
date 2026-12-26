const APP_CACHE = 'ymca-pyq-app-a4515f4f';
const PDF_CACHE = 'ymca-pyq-pdfs-v2';
const MAX_CACHED_PDFS = 25;

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/data/papers.json',
  '/assets/examshelf-favicon.svg',
  '/assets/icon-192.png',
  '/rb-assets/SpecularButton-C7KRKwUF.js',
  '/rb-assets/SpecularButton-CQYUZBaD.css',
  '/rb-assets/geist-latin-wght-normal-BgDaEnEv.woff2',
  '/rb-assets/index-B0WBrV-X.js',
  '/rb-assets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2',
  '/rb-assets/nugget-almairatype-GXQpihc2.ttf',
  '/rb-assets/react-vendor-DOy1PWUh.js',
];

function isAppRoutePath(p) {
  return (
    p === '/' ||
    p === '/search' ||
    p === '/search/' ||
    p === '/about' ||
    p === '/about/' ||
    p === '/dept' ||
    p.startsWith('/dept/') ||
    p === '/branch' ||
    p.startsWith('/branch/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([APP_CACHE, PDF_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ymca-pyq-') && !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimPdfCache(cache) {
  const keys = (await cache.keys()).filter((req) => new URL(req.url).pathname.toLowerCase().endsWith('.pdf'));
  const excess = keys.length - MAX_CACHED_PDFS;
  if (excess > 0) {
    await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
  }
}

function isPdfViewerAsset(p) {
  return (
    p.startsWith('/assets/pdfjs-wasm/') ||
    (p.startsWith('/rb-assets/') && (p.includes('pdfpreview-') || p.includes('pdf.worker.min-')))
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname.toLowerCase();
  if (path.startsWith('/admin') || path.startsWith('/api/')) return;

  // Never intercept byte-range PDF streaming requests (keep native seeking fast)
  if (req.headers.has('range')) return;

  // PDFs: network-first, cache full 200 responses (up to 25 recent papers) without failing on quota errors
  if (path.startsWith('/papers/') && path.endsWith('.pdf')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.status === 200) {
            const copy = res.clone();
            event.waitUntil(
              caches.open(PDF_CACHE)
                .then((cache) => cache.put(req, copy).then(() => trimPdfCache(cache)))
                .catch(() => {})
            );
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Immutable hashed bundles & static brand icons: cache-first
  // Keep PDF.js viewer runtime assets in PDF_CACHE so saved offline PDFs still open after deploys
  if (path.startsWith('/rb-assets/') || path.startsWith('/assets/')) {
    const targetCache = isPdfViewerAsset(path) ? PDF_CACHE : APP_CACHE;
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.status === 200) {
            const copy = res.clone();
            event.waitUntil(
              caches.open(targetCache).then((cache) => cache.put(req, copy)).catch(() => {})
            );
          }
          return res;
        });
      })
    );
    return;
  }

  // App shell HTML navigations & papers.json catalog: network-first with offline cache fallback
  const isAppNav = req.mode === 'navigate' && isAppRoutePath(path);
  if (isAppNav || path === '/data/papers.json' || path === '/manifest.webmanifest') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.status === 200) {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (!isAppNav || ct.includes('text/html')) {
              const copy = res.clone();
              const cacheKey = isAppNav ? '/' : req;
              caches.open(APP_CACHE).then((cache) => cache.put(cacheKey, copy)).catch(() => {});
            }
          }
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(isAppNav ? '/' : req);
          return hit || Response.error();
        })
    );
  }
});
