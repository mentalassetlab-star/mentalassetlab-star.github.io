/* 멘탈자산가 부동산 PWA 서비스 워커
   - 프로그램 파일은 network-first + cache:'reload'로 HTTP 캐시까지 우회해
     새 버전이 올라오면 바로 갱신, 오프라인이면 캐시 사용
   - 탐색(navigate) 요청 객체를 fetch에 그대로 넘기면 실패할 수 있어
     URL 문자열로 새로 요청한다 (옛 파일이 캐시에서 나오던 문제 수정)
   - 실거래 데이터(IndexedDB)·Drive·공공데이터 API 요청은 건드리지 않음 */
const CACHE = 'mal-pwa-v52-20270102';
const FILES = ['program.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(FILES.map((f) =>
        fetch(f, { cache: 'reload' })
          .then((res) => { if (res && res.ok) return c.put(f, res); })
      )))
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

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const name = url.pathname.split('/').pop();
  const isAppFile = FILES.includes(name) || e.request.mode === 'navigate';
  if (!isAppFile) return;
  e.respondWith(
    fetch(url.href, { cache: 'reload', credentials: 'same-origin' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE)
            .then((c) => c.put(name || 'program.html', copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(name || 'program.html', { ignoreSearch: true })
        .then((hit) => hit || caches.match('program.html')))
  );
});
