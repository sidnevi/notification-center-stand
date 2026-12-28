const scope = self.registration.scope;
const cachePrefix = `notification-center:${scope}:`;
const cacheName = `${cachePrefix}navigation-v50`;
const assets = [
  "./snot.html",
  "./assets/account-sort.svg",
  "./assets/action-doc.svg",
  "./assets/action-more.svg",
  "./assets/action-upload.svg",
  "./assets/action-wallet.svg",
  "./assets/balance-chevron.svg",
  "./assets/balance-close.svg",
  "./assets/balance-tail.svg",
  "./assets/battery.svg",
  "./assets/box.svg",
  "./assets/demo-brand-shield.svg",
  "./assets/demo-brand-wordmark.svg",
  "./assets/demo-menu-home.svg",
  "./assets/digest-chart.svg",
  "./assets/digest-cup.svg",
  "./assets/empty-bell-awake.svg",
  "./assets/empty-bell-sleep.svg",
  "./assets/empty-bell-sparkles.svg",
  "./assets/empty-bell-strike.svg",
  "./assets/empty-bell-vibration.svg",
  "./assets/empty-bell-zzz.svg",
  "./assets/hint-arrow-left.svg",
  "./assets/hint-arrow-right.svg",
  "./assets/hint-arrow-up.svg",
  "./assets/hint-hand-tap.svg",
  "./assets/home-bottom.png",
  "./assets/inbox-back.svg",
  "./assets/inbox-battery.svg",
  "./assets/inbox-box.svg",
  "./assets/inbox-cellular.svg",
  "./assets/inbox-diamond.svg",
  "./assets/inbox-settings.svg",
  "./assets/inbox-wallet.svg",
  "./assets/inbox-wifi.svg",
  "./assets/intro-bell.svg",
  "./assets/intro-close.svg",
  "./assets/main-bell.svg",
  "./assets/main-briefcase.svg",
  "./assets/main-gift.svg",
  "./assets/main-installments.png",
  "./assets/main-search.svg",
  "./assets/nav-back.svg",
  "./assets/promo-close.svg",
  "./assets/ruble.svg",
  "./assets/settings-accounting.svg",
  "./assets/settings-card.svg",
  "./assets/settings-critical.svg",
  "./assets/settings-currency.svg",
  "./assets/settings-debit.svg",
  "./assets/settings-fines.svg",
  "./assets/settings-fuel.svg",
  "./assets/settings-important.svg",
  "./assets/settings-income.svg",
  "./assets/settings-invoice.svg",
  "./assets/settings-lock.svg",
  "./assets/signals.svg",
  "./assets/tab-chat.svg",
  "./assets/tab-company.svg",
  "./assets/tab-main.svg",
  "./assets/tab-payments.svg",
  "./assets/tab-services.svg",
  "./assets/time.svg",
  "./assets/toast-success.svg",
  "./assets/transactions-arrows.svg",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./",
  "./manifest.webmanifest"
];
const assetUrls = new Set(assets.map(path => new URL(path, scope).href));
const appShell = scope;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(path => new Request(new URL(path, scope), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;

  if (request.mode === 'navigate' && request.url !== new URL('snot.html', scope).href) {
    event.respondWith((async () => {
      const cached = caches.match(appShell, {cacheName}).catch(() => undefined);
      const controller = new AbortController();
      // Only bound the network wait when we have a working offline copy.
      const timer = setTimeout(async () => {
        if (await cached) controller.abort();
      }, 2500);
      try {
        const response = await fetch(request, { redirect: 'follow', signal: controller.signal });
        if (response.status >= 500) return await cached ?? response;
        // WebKit rejects redirected responses returned by a navigation handler.
        if (!response.redirected) return response;
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        });
      } catch {
        return await cached ?? Response.error();
      } finally {
        clearTimeout(timer);
      }
    })());
  } else if (assetUrls.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(request) ?? fetch(request);
    })());
  }
});
