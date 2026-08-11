// sw.js - Service Worker

const CACHE_VERSION = 'v2';
const CACHE_NAME = `hisabnikash-${CACHE_VERSION}`;

// Assets to cache on install
const STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './src/app.js',
  './src/data/store.js',
  './src/data/seed.js',
  './src/ui/navigation.js',
  './src/ui/home.js',
  './src/ui/ledger.js',
  './src/ui/reports.js',
  './src/ui/assets.js',
  './src/ui/goals.js',
  './src/ui/islamic.js',
  './src/ui/notifications.js',
  './src/ui/settings.js',
  './src/ui/modals.js',
  './src/modules/debt.js',
  './src/components/tx-card.js',
  './src/components/goal-card.js',
  './src/components/notification-item.js',
  './src/helpers/formatters.js',
  './src/helpers/charts.js',
  './src/helpers/insights.js',
  './src/helpers/zakat.js',
  './src/utils/storage.js',
  './src/utils/helpers.js',
  './src/utils/toast.js',
  './src/utils/effects.js',
  './src/constants/config.js',
  './src/constants/categories.js'
];

// Assets to cache on demand
const DYNAMIC_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700;800&display=swap'
];

// ─── Install ──────────────────────────────────────────────

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('🔵 Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        // Cache dynamic assets in background
        caches.open(CACHE_NAME).then(cache => {
          cache.addAll(DYNAMIC_ASSETS).catch(() => {});
        });
      })
  );
  self.skipWaiting();
});

// ─── Activate ─────────────────────────────────────────────

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            console.log('🧹 Removing old cache:', key);
            return caches.delete(key);
          }
          return null;
        }).filter(p => p !== null)
      );
    })
  );
  self.clients.claim();
});

// ─── Fetch ────────────────────────────────────────────────

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== 'GET') {
    event.respondWith(fetch(request));
    return;
  }

  // For external resources (fonts, CDN)
  if (!request.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).catch(() => {
          // Return a fallback for failed network requests
          return new Response('Resource not available offline', {
            status: 503,
            statusText: 'Service Unavailable'
          });
        });
      })
    );
    return;
  }

  // For same-origin requests: Network first, with cache fallback
  event.respondWith(
    fetch(request)
      .then(networkResponse => {
        // Cache successful responses
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, clone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(request).then(cached => {
          if (cached) return cached;
          // Return offline fallback for HTML pages
          if (request.headers.get('Accept')?.includes('text/html')) {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503 });
        });
      })
  );
});

// ─── Background Sync ──────────────────────────────────────

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-transactions') {
    event.waitUntil(syncPendingTransactions());
  }
});

async function syncPendingTransactions() {
  console.log('🔄 Syncing pending transactions...');
  try {
    const cache = await caches.open('pending-tx');
    const requests = await cache.keys();

    for (const request of requests) {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.delete(request);
          console.log('✅ Synced transaction:', request.url);
        }
      } catch (error) {
        console.warn('Failed to sync transaction:', error);
      }
    }
  } catch (error) {
    console.warn('Sync failed:', error);
  }
}

// ─── Push Notifications ──────────────────────────────────

self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const title = data.title || 'হিসাবনিকাশ';
  const options = {
    body: data.body || 'আপনার একটি নতুন বিজ্ঞপ্তি আছে',
    icon: '/icons/icon-192.svg',
    badge: '/icons/icon-192.svg',
    data: data.url || '/',
    actions: [
      { action: 'open', title: 'দেখুন' },
      { action: 'dismiss', title: 'বাদ দিন' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        const url = event.notification.data || '/';
        for (const client of clientList) {
          if (client.url === url && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});