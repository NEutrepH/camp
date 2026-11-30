// Service worker de Camp d'hiver (repris de Top Chrono).
// But : l'appli s'ouvre même sans réseau (salle en sous-sol, train, avion).
// La page est demandée au réseau d'abord (les mises en ligne arrivent tout de suite),
// avec la copie locale en secours ; app.js et app.css sont versionnés, donc gardés tels quels.

const VERSION = "__CACHE_VERSION__";
const SHELL = `camp-shell-${VERSION}`;
const FONTS = "camp-fonts-v1";
const FILES = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png"];

const isFontHost = (url) => url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("camp-shell-") && n !== SHELL).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Une réponse issue d'une redirection ne peut pas servir à ouvrir une page : on la recopie sans cette marque.
function plain(response) {
  if (!response.redirected) return response;
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

async function page(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("lent")), 4000)),
    ]);
    if (response.ok) cache.put("./", plain(response.clone()));
    return response;
  } catch {
    return (await cache.match("./")) || fetch(request);
  }
}

async function asset(request) {
  const cache = await caches.open(SHELL);
  const local = await cache.match(request);
  if (local) return local;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function font(request) {
  const cache = await caches.open(FONTS);
  const local = await cache.match(request.url, { ignoreVary: true });
  if (local) return local;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") cache.put(request.url, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (isFontHost(url)) {
    event.respondWith(font(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(page(request));
    return;
  }
  event.respondWith(asset(request));
});
