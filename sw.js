const CACHE = 'jubal-v33';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pitch.js',
  './synth.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache primeiro (abre rápido e funciona offline), mas atualiza o cache em segundo plano:
// quem abre o app com internet recebe a versão nova na visita seguinte.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network.then((res) => {
        if (res) return res;
        // sem rede e sem cache: só páginas voltam para a tela inicial; scripts/imagens falham de verdade
        if (req.mode === 'navigate') return caches.match('./');
        return Response.error();
      });
    })
  );
});
