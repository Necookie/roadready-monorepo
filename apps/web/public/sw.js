// Offline support. Bump VERSION when files in /public change.
const VERSION = "rr-2026-12-17e";
const CORE = [
  "/",
  "/review/",
  "/review/karatula/",
  "/review/batas/",
  "/review/ligtas/",
  "/review/multa/",
  "/flashcards/",
  "/exam/",
  "/exam/run/",
  "/exam/result/",
  "/mistakes/",
  "/signs/",
  "/study/",
  "/review/quick/",
  "/review/saved/",
  "/progress/",
  "/bank.json",
  "/media/jeep-loop.webm",
  "/media/jeep-loop.mp4",
  "/media/jeep-loop-poster.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // Pages and the question bank: network first so updates arrive, cache when offline.
  if (req.mode === "navigate" || url.pathname === "/bank.json") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("/"))),
    );
    return;
  }

  // Video: let the browser handle range requests, fall back to cache offline.
  if (url.pathname.startsWith("/media/")) {
    e.respondWith(fetch(req).catch(() => caches.match(url.pathname)));
    return;
  }

  // Everything else (hashed JS/CSS, signs, illustrations, icons): cache first.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
