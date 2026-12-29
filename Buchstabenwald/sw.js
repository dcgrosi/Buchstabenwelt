// sw.js — Offline-Cache. Alles Nötige beim ersten Öffnen vorladen.
const CACHE = 'buchstabenwald-v6';

const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/db.js', './js/data.js', './js/logik.js', './js/ui.js',
  './js/audio.js', './js/striche.js', './js/schreiben.js', './js/kind.js',
  './js/eltern.js', './js/fragen.js', './js/aufnahme.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // einzeln laden, damit eine fehlende Datei nicht die ganze Installation kippt
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'sofort-aktualisieren') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const anfrage = e.request;
  if (anfrage.method !== 'GET') return;

  const url = new URL(anfrage.url);

  // Eigene Dateien: erst Netz, dann Cache — so kommen Updates an,
  // ohne dass Offline-Betrieb leidet.
  const eigen = url.origin === self.location.origin;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (eigen) {
      try {
        const antwort = await fetch(anfrage);
        if (antwort && antwort.ok) cache.put(anfrage, antwort.clone());
        return antwort;
      } catch {
        const treffer = await cache.match(anfrage);
        if (treffer) return treffer;
        if (anfrage.mode === 'navigate') {
          const seite = await cache.match('./index.html');
          if (seite) return seite;
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      }
    }

    // Fremde Dateien (Schriften, Audio): erst Cache, dann Netz
    const treffer = await cache.match(anfrage);
    if (treffer) return treffer;
    try {
      const antwort = await fetch(anfrage);
      if (antwort && antwort.ok) cache.put(anfrage, antwort.clone());
      return antwort;
    } catch {
      return new Response('', { status: 504 });
    }
  })());
});
