// 앱 껍데기(HTML, 빌드 파일)만 캐시한다. Supabase 등 외부 요청은 건드리지 않아 데이터는 항상 최신이다.
const CACHE = 'study-board-v1';
const SHELL = '/index.html';
const MAX_ENTRIES = 60;

const isHtml = (res) => (res.headers.get('content-type') || '').includes('text/html');

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('/', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`shell ${res.status}`);
    const html = await res.clone().text();
    await cache.put(SHELL, res);
    // 첫 방문만으로도 다음부터 오프라인에서 열리도록 HTML이 참조하는 빌드 파일을 함께 받는다
    const assets = [...new Set(html.match(/\/assets\/[^"'\s>]+/g) || [])];
    await cache.addAll(assets);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // transformers.js 등 다른 캐시는 지우지 않는다
    await Promise.all(keys.filter((k) => k.startsWith('study-board-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// 페이지: 네트워크 우선이라 새로 배포하면 바로 반영되고, 오프라인일 때만 캐시를 쓴다
async function handleNavigate(event) {
  try {
    const res = await fetch(event.request);
    if (res.ok && isHtml(res)) {
      const copy = res.clone();
      event.waitUntil(caches.open(CACHE).then((c) => c.put(SHELL, copy)));
    }
    return res;
  } catch (err) {
    const cached = await caches.match(SHELL, { ignoreVary: true });
    if (cached) return cached;
    throw err;
  }
}

// 빌드 파일: 이름에 해시가 있어 내용이 바뀌지 않으므로 캐시 우선
async function handleAsset(event) {
  const cache = await caches.open(CACHE);
  // 설치 때 받은 요청과 Origin 헤더가 달라도 같은 파일이므로 Vary는 무시한다
  const cached = await cache.match(event.request, { ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(event.request);
  // 없는 파일에 index.html을 돌려주는 호스팅이 있어 HTML은 저장하지 않는다
  if (res.status === 200 && !isHtml(res)) {
    const copy = res.clone();
    event.waitUntil((async () => {
      await cache.put(event.request, copy);
      const old = (await cache.keys()).filter((r) => new URL(r.url).pathname !== SHELL);
      await Promise.all(old.slice(0, Math.max(0, old.length - MAX_ENTRIES)).map((r) => cache.delete(r)));
    })());
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') event.respondWith(handleNavigate(event));
  // wasm은 수십 MB라 제외한다
  else if (url.pathname.startsWith('/assets/') && !url.pathname.endsWith('.wasm')) event.respondWith(handleAsset(event));
});
