/* 聖火令 · Service Worker（PWA + 背景播放支援） */
// 🔴 2026-12-15：程式 cache（跟版本換）同 音頻 cache（跨版本保留）分開！
//    舊做法每次改版都 caches.delete 清走全部音頻 → 每次更新要重新下載 150MB，
//    背景播放期間仲喺度狂 download，又食電又食數據。音頻改用獨立 cache 唔再被清。
const CACHE = 'sheng-huoling-v30';
const AUDIO_CACHE = 'sheng-huoling-audio-v1';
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
    caches.keys().then(keys=>Promise.all(
      keys.filter(k=>{
        if(k===CACHE || k===AUDIO_CACHE) return false;
        // 只清舊嘅「程式 cache」（sheng-huoling-v*）；音頻 cache（sheng-huoling-audio-*）永久保留
        return /^sheng-huoling-v\d+$/.test(k);
      }).map(k=>caches.delete(k))
    )).then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch', (e)=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  // 音頻：cache-first（大檔、不常變），存獨立 AUDIO_CACHE，跨版本保留
  if(/\/audio\//.test(url.pathname)){
    e.respondWith(
      caches.open(AUDIO_CACHE).then(async cache=>{
        const hit = await cache.match(req);
        if(hit) return hit;
        try{
          const res = await fetch(req);
          if(res && res.ok && (res.headers.get('content-type')||'').includes('audio')){
            cache.put(req, res.clone()).catch(()=>{});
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
