// Service worker: приложение открывается без интернета и обновляется только по согласию пользователя.
// Версию и список файлов подставляет scripts/build.mjs; версия — хеш содержимого этих файлов.
const VERSION = '7638dd747634';
const FILES = ["./","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"];

// На этом же адресе (github.io) живут другие приложения: чужие кеши не трогаем.
const PREFIX = 'erd-studio-';
const APP_CACHE = PREFIX + VERSION;
const FONT_CACHE = PREFIX + 'fonts';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const ROOT = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  // cache: 'reload' — мимо HTTP-кеша, иначе новая версия может сохранить старую страницу
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith(PREFIX) && name !== APP_CACHE && name !== FONT_CACHE).map((name) => caches.delete(name)))));
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(font(event));
    return;
  }
  if (url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;
  const path = './' + url.pathname.slice(ROOT.length).replace(/^index\.html$/, '');
  if (!FILES.includes(path)) return; // legacy/ и всё остальное — обычным путём
  event.respondWith(caches.open(APP_CACHE).then((cache) => cache.match(path)).then((hit) => hit || fetch(request)));
});

// Шрифты: сразу из кеша, в фоне обновляем
async function font(event) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(event.request, { ignoreVary: true });
  const fresh = fetch(event.request.url, { mode: 'cors', credentials: 'omit' }).then(async (response) => {
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  });
  if (!hit) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return hit;
}
