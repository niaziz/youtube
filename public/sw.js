const VERSION = "v1";
const PAGE_CACHE = `channelhub-pages-${VERSION}`;
const ASSET_CACHE = `channelhub-assets-${VERSION}`;
const IMAGE_CACHE = `channelhub-images-${VERSION}`;
const DATA_CACHE = `channelhub-data-${VERSION}`;
const PREFIX = "channelhub-";
const PAGE_LIMIT = 40;
const IMAGE_LIMIT = 120;
const DATA_LIMIT = 80;
const OFFLINE_URL = new URL("/offline.html", self.location.origin).href;

async function store(cacheName, request, response, limit) {
  if (!response.ok && response.type !== "opaque") return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    const excess = keys.slice(0, Math.max(0, keys.length - limit));
    await Promise.all(excess.map((key) => cache.delete(key)));
  } catch (error) {
    console.warn("Could not cache offline resource", error);
  }
}

async function networkFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) await store(cacheName, request, response, limit);
    else {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (cacheName === PAGE_CACHE) {
      return (await caches.match(OFFLINE_URL)) || new Response("Offline", { status: 503 });
    }
    return new Response(JSON.stringify({ error: "offline" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    await store(cacheName, request, response, limit);
    return response;
  } catch {
    return new Response("", { status: 504 });
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PAGE_CACHE);
    for (const path of ["/", "/offline.html"]) {
      const request = new Request(new URL(path, self.location.origin), { cache: "reload" });
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response);
      } catch (error) {
        console.warn("Could not pre-cache offline page", error);
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(PREFIX) && ![PAGE_CACHE, ASSET_CACHE, IMAGE_CACHE, DATA_CACHE].includes(name))
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (request.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(networkFirst(request, PAGE_CACHE, PAGE_LIMIT));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, ASSET_CACHE, 200));
    return;
  }

  if (url.origin === self.location.origin &&
      (url.searchParams.has("_rsc") || url.pathname.startsWith("/_next/data/"))) {
    event.respondWith(networkFirst(request, DATA_CACHE, DATA_LIMIT));
    return;
  }

  if (url.origin === self.location.origin &&
      (url.pathname === "/_next/image" || request.destination === "image")) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE, IMAGE_LIMIT));
    return;
  }

  if (url.origin === self.location.origin &&
      (url.pathname.startsWith("/api/yt") ||
       url.pathname.startsWith("/api/oembed") ||
       url.pathname.startsWith("/api/video"))) {
    event.respondWith(networkFirst(request, DATA_CACHE, DATA_LIMIT));
    return;
  }

  if (request.destination === "image" &&
      (url.hostname.endsWith("ytimg.com") ||
       url.hostname.endsWith("ggpht.com") ||
       url.hostname.endsWith("googleusercontent.com"))) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE, IMAGE_LIMIT));
  }
});
