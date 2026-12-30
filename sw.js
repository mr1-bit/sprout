// Offline support: serve from cache, refresh in the background. Bump VERSION when you change files.
const VERSION = 'sprout-ru-9';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'srs.js', 'common.js', 'game.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)
  // push-config.js is optional: it only exists if you set up reminders.
  .then(() => c.add('push-config.js').catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('sprout-') && k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});

// Reminders arrive with no content, so the text is chosen here.
const REMINDERS = [
  'Привет! A few minutes of Russian?',
  'Your words miss you. Time for a quick review.',
  'Как дела? Keep your Russian fresh with one lesson.',
];
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('Sprout', {
  body: REMINDERS[Math.floor(Math.random() * REMINDERS.length)], icon: 'icons/icon-192.png', tag: 'reminder' })));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => all.length ? all[0].focus() : self.clients.openWindow('./')));
});
