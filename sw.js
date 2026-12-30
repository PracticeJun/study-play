// 한 번 연 뒤에는 인터넷이 없어도 열리게 앱 파일을 폰에 담아 둔다.
const APP = {"version":"f840560f36","files":["./","style.css","icon.svg","icon-192.png","icon-512.png","manifest.webmanifest","src/app.js","src/cheer.js","src/coloring.js","src/dom.js","src/dots.js","src/games.js","src/kids.js","src/ladder.js","src/levels.js","src/lists.js","src/logic.js","src/offline.js","src/pad.js","src/play.js","src/puzzle.js","src/speech.js","src/spell.js","src/stickers.js"]}; // npm run stamp
const CACHE = `app-${APP.version}`;
const FONTS = 'fonts';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 주소 뒤에 도장을 붙여서, 중간 서버에 남은 옛 파일이 섞이지 않게 한다
    await Promise.all(APP.files.map(async (f) => {
      const res = await fetch(`${f}?v=${APP.version}`, { cache: 'reload' });
      if (!res.ok) throw new Error(`${f} ${res.status}`);
      await cache.put(f, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('app-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) e.respondWith(fromApp(e.request));
  else if (url.host === 'fonts.gstatic.com') e.respondWith(fromFonts(e.request));
  else if (url.host === 'fonts.googleapis.com') e.respondWith(fontList(e.request));
});

async function fromApp(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request, { ignoreSearch: request.mode === 'navigate' })) ?? fetch(request);
}

// 글꼴 파일은 주소가 같으면 내용도 같아서 담아 둔 것을 먼저 쓴다
async function fromFonts(request) {
  const cache = await caches.open(FONTS);
  const kept = await cache.match(request.url);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok) await cache.put(request.url, res.clone());
  return res;
}

// 글꼴 목록은 담아 둔 것을 바로 쓰고, 뒤에서 새것으로 바꿔 둔다
async function fontList(request) {
  const cache = await caches.open(FONTS);
  const kept = await cache.match(request.url);
  const fresh = fetch(request).then(async (res) => {
    if (res.ok) await cache.put(request.url, res.clone());
    return res;
  });
  if (!kept) return fresh;
  fresh.catch(() => {});
  return kept;
}
