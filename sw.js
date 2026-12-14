"use strict";

// Pour publier une nouvelle version de l'application : changez ce numéro (v1 → v2 → v3…).
const VERSION = "v7";
const PREFIX = "chantier-planner-";
const CACHE = PREFIX + VERSION;

// Fichiers enregistrés à l'installation (chemins relatifs au dossier du service worker).
const PRECACHE = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      // cache: "reload" force la lecture sur le serveur, pas dans le cache HTTP du navigateur
      .then(cache => Promise.all(PRECACHE.map(u => cache.add(new Request(u, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      // Ne supprime que les anciens caches de cette application (le domaine github.io est partagé avec d'autres projets)
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(cacheFirst(req)); // les requêtes vers Supabase (autre domaine) sont ignorées plus haut
});

// Autres fichiers : cache d'abord, réseau en secours
async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    return await fetch(req);
  } catch (e) {
    if (req.mode === "navigate") { const home = await caches.match("./"); if (home) return home; }
    return Response.error();
  }
}
