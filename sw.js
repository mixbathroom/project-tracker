/* Beger Project Tracker – Service Worker
   - หน้าแอป (index.html): ดึงจากเน็ตก่อนเสมอ → ได้เวอร์ชันล่าสุดทุกครั้งที่ออนไลน์, ออฟไลน์ใช้ตัวที่เก็บไว้
   - ไอคอน / ฟอนต์ / ไลบรารี: เก็บไว้ในเครื่อง โหลดเร็ว
   - ข้อมูล Firebase (Firestore): ไม่แตะต้อง ปล่อยให้วิ่งตรง */
const CACHE = "beger-pt-v1.1.0";
const SHELL = ["./", "./index.html", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png", "./icons/favicon-32.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // ข้อมูลออนไลน์ของ Firebase → ไม่ cache
  if (/firestore\.googleapis\.com|firebaseio\.com|googleapis\.com\/identitytoolkit/.test(url.host + url.pathname)) return;

  // หน้าแอป: network-first
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith(".html"))) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); return r; })
      .catch(() => caches.match("./index.html").then(r => r || caches.match("./"))));
    return;
  }
  // ไฟล์ในแอป + ฟอนต์ + ไลบรารีจาก CDN: cache-first
  const okHost = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|www\.gstatic\.com/.test(url.host);
  if (!okHost) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
