/* VOID service worker. One release = one versioned cache.
   - A new release is downloaded and verified in the background into its own cache. It never replaces the running one.
   - The "active release" pointer decides which cache serves the app. It only moves when the user taps Update Now.
   - No skipWaiting (except the one-time migration from an older build) and no clients.claim on their own. Notes live in localStorage/IndexedDB and are never touched here. */
const VERSION = '1.9.0';
const PREFIX = 'void-shell-', META = 'void-meta', FONTS = 'void-fonts';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const u = p => new URL(p, self.registration.scope).href;
const cname = v => PREFIX + v;
const MARK = () => u('__complete');
let ACTIVE;

async function getActive() {
  if (ACTIVE !== undefined) return ACTIVE;
  try { const r = await (await caches.open(META)).match(u('__active')); ACTIVE = r ? await r.text() : null; } catch { ACTIVE = null; }
  return ACTIVE;
}
async function setActive(v) { await (await caches.open(META)).put(u('__active'), new Response(v)); ACTIVE = v; }
async function complete(v) {
  try { if (!v || !(await caches.has(cname(v)))) return false; return !!(await (await caches.open(cname(v))).match(MARK())); } catch { return false; }
}
async function tell(m) {
  try { (await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })).forEach(c => c.postMessage(Object.assign({ type: 'VOID_UPDATE', version: VERSION }, m))); } catch {}
}
/* obsolete releases are removed only after a complete release is active */
async function cleanup(keep) {
  if (!(await complete(keep))) return;
  const ks = await caches.keys();
  await Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== cname(keep) && k !== cname(VERSION)).map(k => caches.delete(k)));
  if (keep === VERSION) await Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== cname(VERSION)).map(k => caches.delete(k)));
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function getVerified(f) {
  if (!f || typeof f.path !== 'string' || !f.path || f.path.startsWith('/') || f.path.split('/').includes('..')) throw new Error('Invalid release file path');
  if (typeof f.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(f.sha256)) throw new Error('Missing or invalid SHA-256 for ' + f.path);
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const x = new URL(u(f.path)); x.searchParams.set('__void_update', VERSION);
      const r = await fetch(new Request(x.href, { cache: 'no-store' }));
      if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + f.path);
      const buf = await r.arrayBuffer();
      if (!buf.byteLength) throw new Error('Empty file ' + f.path);
      const actual = hex(await crypto.subtle.digest('SHA-256', buf));
      if (actual !== f.sha256.toLowerCase()) throw new Error('SHA-256 mismatch: ' + f.path + ' (expected ' + f.sha256.slice(0, 12) + ', received ' + actual.slice(0, 12) + ')');
      return new Response(buf, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
    } catch (e) { last = e; }
  }
  throw last;
}
/* download + verify every file, then seal the cache with a completion marker. Anything less is thrown away. */
async function stage() {
  if (await complete(VERSION)) return;
  /* Bypass the currently active worker's old release cache while staging a new one.
     A plain fetch here is intercepted by the old worker and can return its cached
     version.json/assets, making every SHA-256 check fail during an upgrade. */
  const freshUrl = path => { const x = new URL(u(path)); x.searchParams.set('__void_update', VERSION); return x.href; };
  const res = await fetch(new Request(freshUrl('version.json'), { cache: 'no-store' }));
  if (!res.ok) throw new Error('Could not read the version manifest');
  const man = await res.json();
  if (man.version !== VERSION) throw new Error('The published files are from a different release');
  const files = Array.isArray(man.files) ? man.files : [];
  if (!files.some(f => f.path === 'index.html')) throw new Error('Manifest has no index.html');
  if (!files.some(f => f.path === 'manifest.webmanifest')) throw new Error('Manifest has no manifest.webmanifest');
  const paths = files.map(f => f && f.path);
  if (new Set(paths).size !== paths.length) throw new Error('Manifest contains duplicate file paths');
  if (files.some(f => !f || typeof f.path !== 'string' || typeof f.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(f.sha256))) throw new Error('Manifest contains a file without a valid SHA-256 hash');
  const name = cname(VERSION);
  await caches.delete(name);
  const c = await caches.open(name);
  let done = 0; const total = files.length;
  tell({ phase: 'progress', done, total });
  try {
    for (const f of files) {
      try { await c.put(u(f.path), await getVerified(f)); }
      catch (e) { if (!f.optional) throw e; }
      done++; tell({ phase: 'progress', done, total });
    }
    for (const f of files) if (!f.optional && !(await c.match(u(f.path)))) throw new Error('Incomplete download');
    await c.put(u('version.json'), new Response(JSON.stringify(man), { headers: { 'Content-Type': 'application/json' } }));
    await c.put(MARK(), new Response(VERSION));
  } catch (e) { await caches.delete(name); throw e; }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try { await (await caches.open(FONTS)).add(new Request('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap', { mode: 'no-cors' })); } catch {}
    try {
      await stage(); tell({ phase: 'ready' });
      /* MIGRATION: no active-release pointer means this device is on an older build (or is brand new) that has no
         Update Now button to hand over to. Take over right away so the new files are what loads next, instead of
         waiting forever behind the old worker. Once a pointer exists, only the user's Update Now moves it. */
      if (!(await getActive())) await self.skipWaiting();
    }
    catch (err) { tell({ phase: 'failed', reason: String((err && err.message) || err) }); throw err; }   /* a failed install leaves the working version untouched */
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    let act = await getActive(), first = false;
    if (!(await complete(act))) { if (await complete(VERSION)) { await setActive(VERSION); act = VERSION; first = true; } else act = null; }
    if (act) await cleanup(act);
    if (first) { try { await self.clients.claim(); } catch {} }   /* migration only: take over open windows once a verified release is active */
  })());
});
self.addEventListener('message', e => {
  const d = e.data || {}, port = e.ports && e.ports[0], reply = m => { try { port && port.postMessage(m); } catch {} };
  if (d.type === 'GET_STATE') e.waitUntil((async () => reply({ version: VERSION, active: await getActive(), complete: await complete(VERSION) }))());
  else if (d.type === 'ACTIVATE_RELEASE') e.waitUntil((async () => {
    if (!(await complete(VERSION))) return reply({ ok: false });
    await setActive(VERSION); reply({ ok: true });
    try { await cleanup(VERSION); } catch {}
    try { await self.skipWaiting(); } catch {}           /* only ever reached through the user's Update Now */
  })());
});

const fonts = (e, req) => e.respondWith(caches.open(FONTS).then(async c => {
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}));
async function serve(req) {
  const act = await getActive();
  if (act) {
    try {
      const c = await caches.open(cname(act));
      const hit = await c.match(req.mode === 'navigate' ? u('index.html') : req.url, { ignoreSearch: true });
      if (hit) return hit;
    } catch {}
  }
  try { return await fetch(req); }
  catch { return req.mode === 'navigate' ? new Response('VOID is not available offline yet. Open it once while online.', { status: 503, headers: { 'Content-Type': 'text/plain' } }) : Response.error(); }
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (FONT_HOSTS.includes(url.hostname)) return fonts(e, req);
  if (url.origin !== location.origin) return;
  /* Update checks and staging downloads must bypass this worker's active-release
     cache. Otherwise an old worker can feed old cached files to the new worker,
     causing SHA-256 verification to fail even when the server has the right files. */
  if (url.searchParams.has('cb') || url.searchParams.has('__void_update'))
    return e.respondWith(fetch(new Request(req, { cache: 'no-store' })).catch(() => Response.error()));
  e.respondWith(serve(req));
});
