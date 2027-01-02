// Conversor: cópia local própria, nunca inclui arquivos do Visita SC.
const CACHE = 's21-conversor-v10';
const PAGE = '/ferramentas/S21_Export/';
const FILES = ['style.css','pdf-lib.min.js','xlsx.full.min.js','converter.js?v=7','app.js?v=9','document-reader.js?v=9','excel-compact-reader.js?v=9','document-review.js?v=8','document-review.css?v=7','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/jszip.min.js','vendor/tesseract.min.js','vendor/ocr-worker.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGE].concat(FILES.map(f => PAGE + f)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('s21-conversor-') && k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})()));
self.addEventListener('fetch', e => {
 const req=e.request,url=new URL(req.url); if(req.method!=='GET'||url.origin!==location.origin)return;
 if(url.pathname.startsWith('/__l5e/assets-v1/066d19f9-0827-4c12-b46d-95fb223e8a76/')||url.pathname.startsWith('/__l5e/assets-v1/5aebf18c-ccb6-4559-8a3f-169e1ff9cf8b/')) { e.respondWith(caches.open('s21-ocr-resources-v1').then(async c=>{const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r;}));return; }
 if(!url.pathname.startsWith(PAGE))return;
 if(req.mode==='navigate'){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(PAGE);const net=fetch(req).then(async r=>{if(r.ok)await c.put(PAGE,r.clone());return r;}).catch(err=>{if(hit)return hit;throw err;});if(!hit)return net;return Promise.race([net,new Promise(resolve=>setTimeout(()=>resolve(hit),3000))]);}));return;}
 if(!FILES.some(f=>PAGE+f.split('?')[0]===url.pathname))return;
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;const r=await fetch(req);if(r.ok)await c.put(req,r.clone());return r;}));
});
