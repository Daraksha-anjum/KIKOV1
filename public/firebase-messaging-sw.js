/* eslint-disable no-undef */
// Service Worker for KIKO background notifications and PWA offline shell support

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// PWA Installability Fetch Listener
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});

// Push Event Listener
self.addEventListener('push', (event) => {
  console.log('[TRACE SW 1 - PUSH RECEIVED] Web Push event payload received by Service Worker:', event);

  let data = { title: '💜 KIKO', body: "Hi Daraksha! I'm finally able to stay connected with you. 😊" };

  if (event.data) {
    try {
      data = event.data.json();
      console.log('[TRACE SW 1 - PARSED JSON PAYLOAD]', data);
    } catch (e) {
      data.body = event.data.text();
      console.log('[TRACE SW 1 - PARSED TEXT PAYLOAD]', data.body);
    }
  }

  const title = data.title || '💜 KIKO';
  const options = {
    body: data.body || "Your companion is ready to stay connected.",
    icon: '/icon-192.png',
    badge: '/icon-192.png',
  };

  console.log('[TRACE SW 2 - SHOW NOTIFICATION] Executing self.registration.showNotification():', title, options);
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
