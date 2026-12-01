const CACHE_PREFIX = "stk-";
const CACHE_NAME = "stk-v12";
const REQUIRED_ASSETS = ["./", "./index.html", "./manifest.json"];
const OPTIONAL_ASSETS = ["./excel.html", "./currency-da.js", "./style.css", "./app.js"];

async function withDinarCurrency(request, response) {
  const url = new URL(request.url);
  const isMainHtml = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if (!isMainHtml || !response || !response.ok || response.type === "opaque") return response;

  const html = await response.text();
  if (html.includes("currency-da.js")) return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });

  const scriptUrl = new URL("currency-da.js", url).toString();
  const injected = html.replace(/<\/body\s*>/i, `<script src="${scriptUrl}" defer></script></body>`);
  const headers = new Headers(response.headers);
  // The body length changes when the currency helper is injected.
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(injected, { status: response.status, statusText: response.statusText, headers });
}

async function cacheResponse(request, response) {
  if (!response || !response.ok || response.type === "opaque") return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  } catch (error) {
    // A quota or private-browsing cache failure must not break the online app.
    console.warn("STK: impossible de mettre la réponse en cache", error);
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(REQUIRED_ASSETS);
    await Promise.allSettled(OPTIONAL_ASSETS.map(asset => cache.add(asset)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!(request.mode === "navigate" || /\.(html|js|css|json)$/i.test(url.pathname))) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (!response.ok || response.type === "opaque") return response;
      const finalResponse = await withDinarCurrency(request, response);
      await cacheResponse(request, finalResponse);
      return finalResponse;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;

      // Only navigations may fall back to the application shell. Returning HTML
      // for a missing JS/CSS/JSON file causes confusing parse errors.
      if (request.mode === "navigate") {
        return (await cache.match("./index.html")) || Response.error();
      }
      return Response.error();
    }
  })());
});
