// 앱 화면(껍데기)만 저장해 두는 서비스 워커. 영상/API는 항상 인터넷에서 가져와요.
2
const CACHE = "nature-docs-v2";
3
const FILES = ["./", "index.html", "style.css", "app.js", "channels.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
4

5
self.addEventListener("install", (e) => {
6
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
7
  self.skipWaiting();
8
});
9
self.addEventListener("activate", (e) => {
10
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
11
});
12
self.addEventListener("fetch", (e) => {
13
  const u = new URL(e.request.url);
14
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
15
  // 인터넷이 되면 최신 파일, 안 되면 저장본
16
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
17
});
18
