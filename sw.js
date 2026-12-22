// Rumo à Matias — service worker
// Cache versionado: ao publicar uma versão nova do app, troque o número da
// versão abaixo. O index usa network-first para nunca prender versão antiga;
// os demais arquivos do pacote usam cache-first.
const VERSAO = 'rumo-a-matias-v16-fichas-matias-todas-disciplinas';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './avatar.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSAO)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const ehPagina = req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');
  if (ehPagina) {
    // Network-first: busca a versão mais nova; offline, usa a cópia guardada.
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(VERSAO).then((cache) => cache.put('./index.html', copia));
          return resp;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Cache-first para ícones e manifest.
  event.respondWith(
    caches.match(req).then((guardado) => guardado || fetch(req).then((resp) => {
      const copia = resp.clone();
      caches.open(VERSAO).then((cache) => cache.put(req, copia));
      return resp;
    }))
  );
});
