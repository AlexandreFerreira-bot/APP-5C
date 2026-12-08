// Service worker de Quinto Dato: permite instalar la app en el móvil.
// Siempre pide la versión nueva a internet; solo usa la copia guardada si no hay conexión.
// Los datos (Supabase) nunca se guardan aquí.
const CACHE = "quinto-dato-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request))
  );
});
