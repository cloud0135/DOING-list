/// <reference lib="webworker" />

import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision?: string | null }>
}

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetUrl = typeof event.notification.data?.url === 'string'
    ? new URL(event.notification.data.url, self.location.origin).href
    : new URL('/', self.location.origin).href

  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const current = clients.find((client) => 'focus' in client)
    if (current && 'navigate' in current) {
      await current.navigate(targetUrl)
      await current.focus()
      return
    }
    await self.clients.openWindow(targetUrl)
  })())
})
