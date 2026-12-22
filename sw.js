/*
  Помощник установленного приложения: хранит копию сайта в телефоне,
  чтобы он открывался без интернета и не ждал, пока проснётся сервер.

  Страница: сначала из интернета, а если ответа нет 4 секунды — сохранённая копия.
  Файлы с номером версии (app.js?v=75): из копии, ведь при обновлении номер меняется.
  Остальное (картинки, шрифты): из интернета, без него — из копии.
  /api и звук не трогаем: аккаунты, прогресс и ответы ИИ никогда здесь не сохраняются.
*/
const CACHE = "bilim-buddy-1";
const HOME = new URL("./", self.location).href;

/** Сохраняет страницу вместе с её скриптами и стилями. Сначала файлы, потом страница — чтобы копия всегда была целой. */
async function saveSite(res) {
  const html = await res.clone().text();
  const files = [...html.matchAll(/(?:src|href)="((?:js|css|img)\/[^"]+)"/g)].map((m) => new URL(m[1], HOME).href);
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(async (u) => { if (!(await cache.match(u))) await cache.add(u); }));
  await cache.put(HOME, res);
  // старые версии тех же файлов больше не нужны
  const keep = new Set(files);
  for (const r of await cache.keys()) {
    const u = new URL(r.url);
    if (u.searchParams.has("v") && /\/(js|css)\//.test(u.pathname) && !keep.has(r.url)) await cache.delete(r);
  }
}

/** Пока сервер просыпается, хостинг может показать свою страницу ожидания — её не сохраняем. */
async function isOurs(res) {
  return res.ok && (await res.clone().text()).includes('id="mtop"');
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(fetch(HOME, { cache: "no-cache" }).then(async (r) => { if (await isOurs(r)) await saveSite(r); }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("bilim-buddy-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function page(e) {
  const saved = await caches.match(HOME);
  const net = fetch(e.request).then(async (r) => {
    if (!(await isOurs(r))) return saved || r;
    e.waitUntil(saveSite(r.clone()).catch(() => {}));
    return r;
  });
  if (!saved) return net;
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise((ok) => setTimeout(() => ok(saved.clone()), 4000));
  return Promise.race([net.catch(() => saved.clone()), slow]);
}

async function file(e, versioned) {
  if (versioned) {
    const hit = await caches.match(e.request);
    if (hit) return hit;
  }
  try {
    const r = await fetch(e.request);
    if (r.status === 200) {
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}));
    }
    return r;
  } catch (err) {
    const hit = await caches.match(e.request);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") {
    if (u.origin + u.pathname === HOME || u.pathname.endsWith("/index.html")) e.respondWith(page(e));
    return;
  }
  if (!/\/(js|css|img|fonts)\//.test(u.pathname)) return;
  e.respondWith(file(e, u.searchParams.has("v")));
});
