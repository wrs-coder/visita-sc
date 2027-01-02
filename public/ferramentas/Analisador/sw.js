// Analisador — modo sem internet próprio (escopo só /ferramentas/Analisador/).
// Independente do public/sw.js do app VisitaSC. Página: rede primeiro; arquivos: versão exata guardada, senão rede.
const BUILD = 63;
const CACHE = "analisador-v" + BUILD;
const PAGE = "/ferramentas/Analisador/";
// Endereços exatamente como a página os pede. Arquivo com "?v=" muda de endereço a cada versão.
const FILES = [
  PAGE,
  "/ferramentas/S21_Export/style.css?v=63",
  "/ferramentas/Analisador/style.css?v=63",
  "/ferramentas/S21_Export/document-review.css?v=7",
  "/ferramentas/S21_Export/pdf-lib.min.js",
  "/ferramentas/S21_Export/converter.js?v=63",
  "/ferramentas/Analisador/qrcode.min.js?v=63",
  "/ferramentas/Analisador/analyzer.js?v=63",
  "/ferramentas/S21_Export/document-reader.js?v=9",
  "/ferramentas/S21_Export/document-review.js?v=8",
  "/ferramentas/Analisador/excel-special-reader.js?v=63",
  "/ferramentas/Analisador/s1-reader.js?v=63",
  "/ferramentas/Analisador/a2-reader.js?v=63",
  "/ferramentas/Analisador/s303-reader.js?v=63",
  "/ferramentas/Analisador/jwhub-list.js?v=63",
  "/ferramentas/Analisador/pdf-export.js?v=63",
  "/ferramentas/Analisador/pauta-export.js?v=63",
  "/ferramentas/Analisador/drop.js?v=63",
  "/ferramentas/Analisador/progress.js?v=63",
  "/ferramentas/Analisador/docs.js?v=63",
  "/ferramentas/Analisador/import.js?v=63",
  "/ferramentas/Analisador/app.js?v=63",
  "/ferramentas/S21_Export/vendor/pdf.min.mjs",
  "/ferramentas/S21_Export/vendor/pdf.worker.min.mjs",
  "/ferramentas/S21_Export/vendor/jszip.min.js",
  "/ferramentas/S21_Export/xlsx.full.min.js",
  "/ferramentas/S21_Export/vendor/tesseract.min.js",
  "/ferramentas/S21_Export/vendor/ocr-worker.min.js",
  "/ferramentas/Analisador/manifest.webmanifest",
  "/ferramentas/Analisador/icon-192.png",
  "/ferramentas/Analisador/icon-512.png",
];
const PATHS = FILES.map((f) => f.split("?")[0]);
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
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
  if (!PATHS.includes(url.pathname)) return;
  // "Buscar atualização" pede direto ao site: nunca responder com a cópia guardada.
  if (req.cache === "no-store" || req.cache === "reload" || url.searchParams.has("probe")) return;
  // Só a versão exata serve. Cópia de outro número é reserva: usada apenas sem rede ou após 4 s de sinal fraco.
  const key = url.pathname + url.search;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    // A atualização guarda a versão nova antes de este programa ser trocado: por isso procura também nas outras cópias.
    const hit = (await c.match(key)) || (await caches.match(key));
    if (hit) return hit;
    const net = fetch(req).then((r) => { if (r.ok) c.put(key, r.clone()).catch(() => {}); return r; });
    const spare = await c.match(url.pathname, { ignoreSearch: true });
    if (!spare) return net;
    e.waitUntil(net.catch(() => {}));
    return Promise.race([net.catch(() => spare), new Promise((res) => setTimeout(() => res(spare), 4000))]);
  }));
});
