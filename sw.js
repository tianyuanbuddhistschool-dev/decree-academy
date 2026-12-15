/* 聖火令 · Service Worker（PWA + 背景播放支援） */
const CACHE = 'sheng-huoling-v29';
// 🔴 2026-12-14：加 decrees.json 入 CORE，確保離線首次開啟都有數據（原本只 network-first）
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/voice.js',
  './data/lessons.js',
  './data/decrees.json',
  './manifest.webmanifest',
  './assets/logo-512.png',
  './assets/icon-192.png',
  './assets/icon-maskable-192.png',
  './assets/icon-maskable-512.png',
  './assets/favicon-32.png'
];

self.addEventListener('install', (e)=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE).catch(()=>{})));
});

self.addEventListener('activate', (e)=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch', (e)=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  // 音頻：cache-first（大檔、不常變），避免重複下載
  if(/\/audio\//.test(url.pathname)){
    e.respondWith(
      caches.open(CACHE).then(async cache=>{
        const hit = await cache.match(req);
        if(hit) return hit;
        try{
          const res = await fetch(req);
          if(res && res.ok && (res.headers.get('content-type')||'').includes('audio')){
            cache.put(req, res.clone());
          }
          return res;
        }catch(err){
          return new Response('', {status:503});
        }
      })
    );
    return;
  }
  // 🔴 數據檔（data/）：stale-while-revalidate —— 離線秒開，在線背景更新
  if(/\/(data)\//.test(url.pathname)){
    e.respondWith(
      caches.match(req).then(hit=>{
        const net = fetch(req).then(res=>{
          if(res && res.ok){
            const copy=res.clone();
            caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});
          }
          return res;
        }).catch(()=>hit);
        return hit || net;
      })
    );
    return;
  }
  // 其他：network-first，失敗時回 cache
  e.respondWith(
    fetch(req).then(res=>{
      if(res && res.ok){
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put(req, copy)).catch(()=>{});
      }
      return res;
    }).catch(()=>caches.match(req).then(h=>h || caches.match('./index.html')))
  );
});
