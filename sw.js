const CACHE_NAME = 'mindbridge-v4';

const urlsToCache = [
  './',
  './index.html',
  './team.html',
  './kontakt.html',
  './impressum.html',
  './datenschutz.html',
  './agb.html',
  './style.css',
  './manifest.json',
  './images/logo.png',
  './images/hero-bg.jpg',
  './images/hero-linse.jpg',
  './images/aeroboard.jpg',
  './images/stirnband.png',
  './images/pencil.png',
  './images/image-1.jpg',
  './images/jewerly.jpg',
  './images/1783389019882.png',
  './images/1783389007314.png',
  './images/labor.jpg',
  './images/wohnung.jpg',
  './images/stadt-2050.jpg',
  './images/file_00000000155071f4bbc480fa11246023.png',
  './images/file_0000000025dc71f481a929ac4635975c.png',
  './images/file_00000000acf071f4b8fc88b37d07632d.png',
  './images/file_00000000ced471f4a46873d7e5141d09.png',
  './images/A_macro_close-up_of_a_futuristic_high-tech_contact_lens_rest.jpg',
  './images/A_macro_close-up_of_a_futuristic_high-tech_contact_lens_rest%20%281%29.jpg',
  './images/A_macro_close-up_of_a_futuristic_high-tech_contact_lens_rest%20%282%29.jpg',
  './images/team-gruender.png',
  './images/team-lara.png',
  './images/team-katharina.png',
  './images/team-david.png',
  './images/team-mi-jun.png',
  './audio/podcast.mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return Promise.allSettled(
          urlsToCache.map(url =>
            cache.add(url).catch(err => {
              console.warn('Cache fehlgeschlagen für:', url, err);
            })
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName.startsWith('mindbridge-') && cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

/*
  Netzwerk-zuerst für HTML/CSS/JS/JSON: Code-Änderungen sind dadurch sofort
  sichtbar, statt für immer im Cache "einzufrieren". Bilder/Audio bleiben
  Cache-First fürs schnelle Laden und Offline-Verfügbarkeit.
*/
const NETWORK_FIRST_EXTENSIONS = ['.html', '.css', '.js', '.json'];

function isNetworkFirst(requestUrl) {
  const path = new URL(requestUrl).pathname;
  return path.endsWith('/') || NETWORK_FIRST_EXTENSIONS.some(ext => path.endsWith(ext));
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (isNetworkFirst(event.request.url)) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200 && response.type !== 'opaque') {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
          }
          return response;
        })
        .catch(() => caches.open(CACHE_NAME).then(cache => cache.match(event.request)).then(cached => cached || (event.request.mode === 'navigate' ? caches.open(CACHE_NAME).then(cache => cache.match('./index.html')).then(fallback => fallback || Response.error()) : Response.error())))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(event.request))
      .then(cached => {
        if (cached) return cached;

        return fetch(event.request)
          .then(response => {
            if (!response || response.status !== 200 || response.type === 'opaque') {
              return response;
            }

            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone);
            });

            return response;
          })
          .catch(() => Response.error());
      })
  );
});
