// ইন্টারনেট ছাড়াও মূল পাতাগুলো খোলার জন্য। শুধু নিচের পাতাগুলোই রাখা হয়;
// কে কোন ধারার পাতা দেখেছে, কী লিখেছে, তার কিছুই রাখা হয় না।
const CACHE = "ain-jani-4";
const PAGES = ["/", "/police", "/police/mohora", "/ain", "/kagoj", "/gd", "/somoy", "/jano", "/jano/saja"];

async function keep(cache, page) {
  const response = await fetch(page, { cache: "no-store" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(page, response);
  const files = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? [])];
  await Promise.allSettled(files.map(async (file) => (await cache.match(file)) || cache.add(file)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(PAGES.map((page) => keep(cache, page)))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("ain-jani-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const saved = await cache.match(request);
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) event.waitUntil(cache.put(request, response.clone()));
        return response;
      }),
    );
    return;
  }

  if (request.mode === "navigate" && !/^\/(api|login|review)(\/|$)/.test(url.pathname)) event.respondWith(open(event, url));
});

// আগে ইন্টারনেট, যাতে লেখা নতুন থাকে। দুর্বল নেটে ৪ সেকেন্ডের বেশি লাগলে রাখা কপি।
// তখন অনুরোধটা কেটেও দেওয়া হয়: ঝুলে থাকা সংযোগ পরের পাতাকেও আটকে দেয়।
async function open(event, url) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(url.pathname);
  const stop = new AbortController();
  const timer = saved && setTimeout(() => stop.abort(), 4000);
  try {
    const response = await fetch(event.request, { signal: stop.signal });
    clearTimeout(timer);
    if (response.ok && PAGES.includes(url.pathname) && !url.search) {
      event.waitUntil(cache.put(url.pathname, response.clone()));
    }
    return response;
  } catch {
    return saved ?? (await cache.match("/police")) ?? Response.error();
  }
}
