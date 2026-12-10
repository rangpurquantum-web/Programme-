// Minimal service worker: no caching (live data must never be stale).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(
    fetch(e.request).catch(
      () =>
        new Response(
          '<meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#0b1020;color:#fff;font-family:sans-serif;padding:24px">Offline. Connect to the internet and reopen.</body>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
    )
  );
});
