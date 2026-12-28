/* 멘탈자산가 부동산 PWA 서비스 워커
   - 프로그램 파일은 network-first: 새 버전이 올라오면 바로 갱신, 오프라인이면 캐시 사용
   - 실거래 데이터(IndexedDB)·Drive·공공데이터 API 요청은 건드리지 않음 */
const CACHE = 'mal-pwa-v42';
const FILES = ['program.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(FILES.map((f) => c.add(f))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const name = url.pathname.split('/').pop();
  const isAppFile = FILES.includes(name) || e.request.mode === 'navigate';
  if (!isAppFile) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match('program.html')))
  );
});
