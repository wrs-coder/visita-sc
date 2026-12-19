// Analisador — modo sem internet próprio (escopo só /ferramentas/Analisador/).
// Independente do public/sw.js do app VisitaSC. Página: rede primeiro; arquivos: cópia + atualização.
const CACHE = "analisador-v37";
const PAGE = "/ferramentas/Analisador/";
const FILES = [
  PAGE,
  "/ferramentas/S21_Export/document-reader.js",
  "/ferramentas/S21_Export/document-review.js",
  "/ferramentas/S21_Export/document-review.css",
  "/ferramentas/S21_Export/vendor/pdf.min.mjs",
  "/ferramentas/S21_Export/vendor/pdf.worker.min.mjs",
  "/ferramentas/S21_Export/vendor/jszip.min.js",
  "/ferramentas/S21_Export/xlsx.full.min.js",
  "/ferramentas/S21_Export/vendor/tesseract.min.js",
  "/ferramentas/S21_Export/vendor/ocr-worker.min.js",
  "/ferramentas/Analisador/excel-special-reader.js",
  "/ferramentas/Analisador/s1-reader.js",
  "/ferramentas/Analisador/a2-reader.js",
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
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => (f === PAGE || /\.(png|webmanifest)$/.test(f) || f.endsWith("pdf-lib.min.js") ? f : f + (/\/document-(reader|review)\.(js|css)$/.test(f) ? "?v=6" : "?v=37"))))).then(() => self.skipWaiting()));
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
  if (url.pathname.startsWith("/__l5e/assets-v1/066d19f9-0827-4c12-b46d-95fb223e8a76/") || url.pathname.startsWith("/__l5e/assets-v1/5aebf18c-ccb6-4559-8a3f-169e1ff9cf8b/")) {
    e.respondWith(caches.open("s21-ocr-resources-v1").then(async (c) => { const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; const r = await fetch(req); if (r.ok) await c.put(req, r.clone()); return r; })); return;
  }
  if (!FILES.includes(url.pathname)) return;
  e.respondWith(caches.match(url.pathname + url.search, { ignoreSearch: true }).then((hit) => {
    const net = fetch(req).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(url.pathname + url.search, cp)); }
      return r;
    });
    return hit ? (net.catch(() => hit), hit) : net;
  }));
});
