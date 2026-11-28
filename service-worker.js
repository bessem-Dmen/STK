const CACHE = "stk-v11";
const ASSETS = ["./", "./index.html", "./excel.html", "./currency-da.js", "./style.css", "./app.js", "./manifest.json"];

async function withDinarCurrency(request, response) {
  const url = new URL(request.url);
  const isMainHtml = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if (!isMainHtml || !response || !response.ok) return response;
  const html = await response.text();
  if (html.includes("currency-da.js")) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
  const scriptUrl = new URL("currency-da.js", url).toString();
  const injected = html.replace(/<\/body\s*>/i, `<script src="${scriptUrl}" defer></script></body>`);
  return new Response(injected, { status: response.status, statusText: response.statusText, headers: response.headers });
}

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("stk-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!(url.pathname.endsWith("/") || /\.(html|js|css|json)$/.test(url.pathname))) return;
  event.respondWith(fetch(event.request).then(async response => {
    if (!response.ok) return response;
    const finalResponse = await withDinarCurrency(event.request, response);
    caches.open(CACHE).then(cache => cache.put(event.request, finalResponse.clone()));
    return finalResponse;
  }).catch(async () => {
    const cached = await caches.match(event.request);
    return cached || caches.match("./index.html");
  }));
});
