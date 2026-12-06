// Service worker: the small helper that lets Chrome install Activity Finder as an app.
//
// Rule: ALWAYS ask the internet for the newest app files first, so a new publish shows up
// right away. A saved copy is only used when there is no internet at all, so the app
// can still open offline.
// Only the app's own files (this website) are saved. Google search results, Google photos,
// fonts and anything else from other websites are never saved and never touched.

const SAVED = "activity-finder-v1";

self.addEventListener("install", () => self.skipWaiting());          // a new version takes over right away
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Throw away saved copies from older versions of this helper
    for (const name of await caches.keys()) if (name !== SAVED) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  // Other websites (Google, fonts…) and anything that isn't a plain download: leave alone
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      // "no-cache" = check with the website every time, never use a stale copy
      const fresh = await fetch(req, { cache: "no-cache" });
      if (fresh.ok) {
        const copy = fresh.clone();
        caches.open(SAVED).then(c => c.put(req, copy)).catch(() => {});
      }
      return fresh;
    } catch (err) {
      // No internet: use the saved copy if there is one
      const saved = await caches.match(req, { ignoreSearch: req.mode === "navigate" });
      if (saved) return saved;
      throw err;
    }
  })());
});
