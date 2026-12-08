// Service worker v2 : ouverture instantanée (cache d'abord, mise à jour en arrière-plan).
// Les données Supabase ne sont jamais mises en cache ni rejouées hors ligne.
const CACHE = "allo-v2";
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.js";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    try { await c.put(LIB, await fetch(new Request(LIB, { mode: "no-cors" }))); } catch (_) {}
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  const isLib = r.url === LIB, same = u.origin === location.origin;
  if (!isLib && !same) return; // API Supabase et autres : réseau uniquement
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
      .catch(() => hit || caches.match("index.html"));
    return hit || net;
  }));
});
