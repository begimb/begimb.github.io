// Simit Fırını service worker: oyunu internetsiz de açar. SURUM ve DOSYALAR scripts/web.mjs tarafından doldurulur.
// Aynı adreste (begimb.github.io) başka oyunlar da var: yalnız "simit-" ile başlayan önbelleklere dokunulur.
const SURUM = 'simit-8eaf8aaf97', DOSYALAR = ["./","./cizim.js?v=8eaf8aaf97","./destek.html","./download.html","./fonts/OFL.txt","./fonts/baloo-2-latin-600-normal.woff2","./fonts/baloo-2-latin-800-normal.woff2","./fonts/baloo-2-latin-ext-600-normal.woff2","./fonts/baloo-2-latin-ext-800-normal.woff2","./fonts/baloo.css?v=8eaf8aaf97","./gizlilik.html","./icons/apple-touch-icon.png","./icons/favicon-32.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-192.png","./icons/maskable-512.png","./index.html","./indir.html","./manifest.webmanifest","./meydan.js?v=8eaf8aaf97","./motor.js?v=8eaf8aaf97","./olcum.js?v=8eaf8aaf97","./oyun.js?v=8eaf8aaf97","./privacy.html","./sayfa.css?v=8eaf8aaf97","./sayfa.js?v=8eaf8aaf97","./support.html"];
self.addEventListener('install', e => e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('simit-') && k !== SURUM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  const u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/ayar.json')) return; // uzaktan ayar önbelleğe girmez: hep ağdan
  if (/\.(mp4|vtt)$/.test(u.pathname)) return; // videoyu tarayıcı kendi parça parça (Range) ister
  // Sayfa: önce ağ (güncel sürüm), internet yoksa önbellek. Diğer dosyalar sürüm numaralı adresle geldiği için önce önbellek.
  if (q.mode === 'navigate') e.respondWith(fetch(q).catch(async () => (await caches.match(q, { ignoreSearch: true })) || caches.match('./index.html')));
  else e.respondWith(caches.match(q).then(v => v || fetch(q)));
});
