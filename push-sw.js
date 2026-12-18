/* Runde 12 (Teil C): Mitteilungen im Service Worker. Wird von der erzeugten sw.js per importScripts geladen
   (vite.config.ts, workbox.importScripts). Inhalt kommt von der Edge Function push-erinnerung als JSON:
   { titel, text, ziel, tag }. Ohne Gesundheitswerte. Ein Tippen öffnet den Check-in (bzw. holt die offene App nach vorn). */
self.addEventListener('push', (ereignis) => {
  let daten = {};
  try {
    daten = ereignis.data ? ereignis.data.json() : {};
  } catch (e) {
    daten = { text: ereignis.data ? ereignis.data.text() : '' };
  }
  const titel = typeof daten.titel === 'string' && daten.titel ? daten.titel : 'Glute Pop';
  const text = typeof daten.text === 'string' && daten.text ? daten.text : 'Heute ist dein Weekly Check-in.';
  const ziel = typeof daten.ziel === 'string' && /^\/[a-z0-9/-]*$/.test(daten.ziel) ? daten.ziel : '/fortschritt/checkin';
  ereignis.waitUntil(
    self.registration.showNotification(titel, {
      body: text,
      tag: typeof daten.tag === 'string' ? daten.tag : 'glutepop',
      icon: new URL('icons/icon-192.png', self.registration.scope).href,
      badge: new URL('icons/icon-192.png', self.registration.scope).href,
      data: { ziel },
    }),
  );
});

self.addEventListener('notificationclick', (ereignis) => {
  ereignis.notification.close();
  const pfad = (ereignis.notification.data && ereignis.notification.data.ziel) || '/fortschritt/checkin';
  const adresse = new URL(pfad.replace(/^\//, ''), self.registration.scope).href;
  ereignis.waitUntil(
    (async () => {
      const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const f of fenster) {
        if (f.url.startsWith(self.registration.scope) && 'focus' in f) {
          await f.focus();
          if ('navigate' in f) {
            try {
              await f.navigate(adresse);
            } catch (e) {
              /* Manche Browser erlauben navigate nicht: dann bleibt die App auf ihrer Seite */
            }
          }
          return;
        }
      }
      await self.clients.openWindow(adresse);
    })(),
  );
});
