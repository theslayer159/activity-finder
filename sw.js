// Service worker: the small helper that lets Chrome install Sniff & Go as an app.
//
// Rule: NETWORK FIRST. Always ask the internet for the newest app files (index.html,
// the .json data files, drawings…), so a new publish shows up right away. A saved copy is
// only used when there is no internet at all, so the app can still open offline.
// Only the app's own files (this website) are saved. Google search results, Google photos,
// fonts and anything else from other websites are never saved and never touched.
//
// VERSION is filled in by publish.sh on every publish ("dev" on this computer). A new version
// means a new sw.js, so phones install it, and the saved copies of older versions are thrown away.

const VERSION = "57b0a49c84ba"; // set by publish.sh
const SAVED = "sniff-and-go-" + VERSION;

self.addEventListener("install", () => self.skipWaiting());          // a new version takes over right away
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Throw away saved copies from older versions
    for (const name of await caches.keys()) if (name !== SAVED) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  // Other websites (Google, fonts…) and anything that isn't a plain download: leave alone
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // The version check must always reach the website (never a saved copy)
  if (url.pathname.endsWith("/version.json")) return;

  event.respondWith((async () => {
    try {
      // A fresh request by address with "no-cache" = check with the website every time.
      // (Page loads can't be copied with extra options, so the request is made from its address.)
      const fresh = await fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" }));
      if (fresh.ok) {
        const copy = fresh.clone();
        caches.open(SAVED).then(c => c.put(req.url, copy)).catch(() => {});
      }
      return fresh;
    } catch (err) {
      // No internet: use the saved copy if there is one
      const saved = await caches.match(req.url, { ignoreSearch: req.mode === "navigate" });
      if (saved) return saved;
      throw err;
    }
  })());
});
