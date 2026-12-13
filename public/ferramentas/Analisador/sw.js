// Analisador — modo sem internet próprio (escopo só /ferramentas/Analisador/).
// Independente do public/sw.js do app VisitaSC. Página: rede primeiro; arquivos: cópia + atualização.
const CACHE = "analisador-v30";
const PAGE = "/ferramentas/Analisador/";
const FILES = [
  PAGE,
  "/ferramentas/Analisador/style.css",
  "/ferramentas/Analisador/analyzer.js",
  "/ferramentas/Analisador/app.js",
  "/ferramentas/Analisador/qrcode.min.js",
  "/ferramentas/Analisador/manifest.webmanifest",
  "/ferramentas/Analisador/icon-192.png",
  "/ferramentas/Analisador/icon-512.png",
  "/ferramentas/S21_Export/style.css",
  "/ferramentas/S21_Export/pdf-lib.min.js",
  "/ferramentas/S21_Export/converter.js",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => (f === PAGE || /\.(png|webmanifest)$/.test(f) || f.endsWith("pdf-lib.min.js") ? f : f + "?v=30")))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("analisador-") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // Rede primeiro, mas sem esperar para sempre: com sinal fraco, abre a cópia guardada depois de 3 s.
    const net = fetch(req).then((r) => {
      if (r.ok) { const cp = r.clone(); return caches.open(CACHE).then((c) => c.put(PAGE, cp)).then(() => r, () => r); }
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(PAGE).then((hit) => {
      if (!hit) return net;
      const slow = new Promise((res) => setTimeout(() => res(hit), 3000));
      return Promise.race([net.catch(() => hit), slow]);
    }));
    return;
  }
  if (!FILES.includes(url.pathname)) return;
  e.respondWith(caches.match(url.pathname + url.search).then((hit) => {
    const net = fetch(req).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(url.pathname + url.search, cp)); }
      return r;
    });
    return hit ? (net.catch(() => hit), hit) : net;
  }));
});
