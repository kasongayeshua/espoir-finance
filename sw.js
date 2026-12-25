// ESPOIR Finance - Service Worker v2.0
const CACHE = 'espoir-finance-v2.0';
const FICHIERS = [
  './',
  './index.html'
];

// Installation : mise en cache de la nouvelle version
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(FICHIERS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

// Activation : suppression de tous les anciens caches
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(
        noms.map(function (nom) {
          if (nom !== CACHE) {
            return caches.delete(nom);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Requêtes : réseau d'abord pour avoir toujours la dernière version,
// cache en secours quand il n'y a pas de connexion
self.addEventListener('fetch', function (event) {
  const requete = event.request;

  // On ne touche qu'aux requêtes GET de notre propre site
  if (requete.method !== 'GET') return;

  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;

  // Pages (index.html) : réseau d'abord, cache si hors ligne
  if (requete.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(requete).then(function (reponse) {
        const copie = reponse.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put('./index.html', copie);
        });
        return reponse;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  // Autres fichiers : cache d'abord, réseau ensuite
  event.respondWith(
    caches.match(requete).then(function (enCache) {
      if (enCache) return enCache;
      return fetch(requete).then(function (reponse) {
        const copie = reponse.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(requete, copie);
        });
        return reponse;
      });
    })
  );
});
