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

  let title = '💜 KIKO Reminder';
  let body = 'Your companion is ready to stay connected.';
  let icon = '/icon-192.png';
  let payloadData = {};

  if (event.data) {
    try {
      const payload = event.data.json();
      console.log('[TRACE SW 1 - PARSED JSON PAYLOAD]', payload);

      // Support FCM notification object, data object, or root object
      title = payload.notification?.title || payload.data?.title || payload.title || title;
      body = payload.notification?.body || payload.data?.body || payload.body || body;
      icon = payload.notification?.icon || payload.data?.icon || icon;
      payloadData = payload.data || {};
    } catch (e) {
      console.log('[TRACE SW 1 - PARSED TEXT PAYLOAD]', event.data.text());
      body = event.data.text();
    }
  }

  const options = {
    body: body,
    icon: icon,
    badge: icon,
    data: payloadData,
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
