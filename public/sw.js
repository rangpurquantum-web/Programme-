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

// Chat notifications (Web Push). Skipped while the app is open on screen.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some((w) => w.visibilityState === 'visible')) return;
    await self.registration.showNotification(d.title || 'নতুন মেসেজ', {
      body: d.body || '',
      icon: '/api/pwa-icon?s=192',
      badge: '/api/pwa-icon?s=192',
      tag: 'chat',
      renotify: true,
      data: { url: d.url || '/control' },
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/control';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) if ('focus' in w) { await w.focus(); return; }
    await self.clients.openWindow(url);
  })());
});
