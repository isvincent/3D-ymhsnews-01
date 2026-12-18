/* 梅高新聞檔案館 Service Worker
 * - 網站本體（HTML、JS、CSS、圖示、程式庫）先存在手機／電腦上，離線也能進入 3D 展間。
 * - 剪報清單 data/news.json 與首頁採「網路優先」，有網路時永遠拿最新版。
 * - 雲端硬碟 PDF、Apps Script 等外部網址不攔截，直接連線。
 * 修改網站檔案後，把 VERSION 加 1，使用者下次開啟就會更新。
 */
const VERSION = 'v1';
const CACHE = `ymhs-news-${VERSION}`;
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/news.json',
  './assets/emblem.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './vendor/three/three.module.js',
  './vendor/three/three.core.js',
  './vendor/three/addons/controls/OrbitControls.js',
  './vendor/three/addons/geometries/RoundedBoxGeometry.js',
  './vendor/gsap.min.js',
  './vendor/Tone.js',
  './src/main.js',
  './src/config.js',
  './src/data.js',
  './src/kit.js',
  './src/textures.js',
  './src/world.js',
  './src/cabinet.js',
  './src/papers.js',
  './src/people.js',
  './src/machines.js',
  './src/audio.js',
  './src/pwa.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ymhs-news-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.ok) cache.put(req.url.split('?')[0], res.clone());
    return res;
  } catch {
    return (await cache.match(req.url.split('?')[0])) || (await cache.match('./index.html')) || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const update = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || update;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 雲端硬碟、Apps Script 直接走網路
  if (req.mode === 'navigate' || url.pathname.endsWith('/data/news.json')) {
    e.respondWith(networkFirst(req));
    return;
  }
  e.respondWith(staleWhileRevalidate(req));
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
