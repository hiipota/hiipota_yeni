self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through for now. In a real PWA you'd cache assets.
});

// Push Notification Handling
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try { data = event.data.json(); } catch(e) {}
  }
  
  const title = data.title || 'Hiipota Bildirimi';
  const options = {
    body: data.body || 'Sistemden yeni bir mesajınız var.',
    icon: '/icon-192.png',
    badge: '/icon-192.png'
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      if (windowClients.length > 0) {
        let client = windowClients[0];
        client.focus();
        if ('navigate' in client) client.navigate('/panel');
      } else {
        clients.openWindow('/panel');
      }
    })
  );
});