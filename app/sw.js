// Opens the site without a connection. It keeps the files of the site on the device, and
// only those: what the user opens or creates never passes through here.
//
// files.js (generated) lists every file with its hash. A version is stored whole or not at
// all, so a visit never mixes two versions, and a file changed on the way is refused.
importScripts('./files.js'); // BUILD, FILES (stored at once) and LATER (stored on first use)
const CACHE = 'site-' + self.BUILD;
const { FILES, LATER } = self;
const pathOf = (url) => new URL(url).pathname.slice(new URL(self.registration.scope).pathname.length).replace(/index\.html$/, '');

const matches = async (response, hash) => {
  const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('') === hash;
};
/** The right copy of a file: the one already stored by another version, or a new one.
 *  Pages are always new: they carry the security headers, which may have changed. */
async function copyOf(path, hash, canDownload) {
  const url = new URL(path, self.registration.scope).href, stored = /(^|\/)$/.test(path) ? null : await caches.match(url);
  if (stored && await matches(stored, hash)) return stored;
  if (!canDownload) return null;
  const fresh = await fetch(url, { cache: 'no-cache' });
  if (!fresh.ok || fresh.redirected || !await matches(fresh, hash)) throw new Error('Not the expected file: ' + path);
  return fresh;
}

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const keep = async ([path, hash], canDownload) => {
    const response = await copyOf(path, hash, canDownload);
    if (response) await cache.put(new URL(path, self.registration.scope).href, response);
  };
  await Promise.all(Object.entries(FILES).map((f) => keep(f, true)));
  await Promise.all(Object.entries(LATER).map((f) => keep(f, false)));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('site-') && name !== CACHE) await caches.delete(name);
})()));

// The page asks for the new version when nobody would lose work (js/install.js). With
// another tab open it waits: that tab may still need files of the old version.
self.addEventListener('message', (e) => {
  if (e.data !== 'use-new-version') return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => { if (tabs.length <= 1) return self.skipWaiting(); }));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const path = pathOf(request.url);
  if (path in FILES) e.respondWith(answer(request, path));
  else if (path in LATER) e.respondWith(answer(request, path, LATER[path]));
});
async function answer(request, path, hash) {
  const cache = await caches.open(CACHE), url = new URL(path, self.registration.scope).href;
  const stored = await cache.match(url);
  if (stored) return stored;
  const response = await fetch(request);
  if (hash && response.ok && await matches(response, hash)) await cache.put(url, response.clone()).catch(() => {}); // no room: works online
  return response;
}
