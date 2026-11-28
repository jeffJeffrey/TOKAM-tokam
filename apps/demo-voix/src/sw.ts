/// <reference lib="webworker" />
/**
 * Service worker: after one visit, TOKAM Voix runs with no network at all.
 *
 * - The shell, the index and every human recording are precached at install.
 * - The on-device models (`vendor/`, ~180 MB) are cached the first time they
 *   load, in a cache that survives new deployments.
 * - Fonts are kept too; everything else goes to the network untouched.
 */
declare const __PRECACHE__: string[];
declare const __VERSION__: string;

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE_APP = `tokam-voix-app-${__VERSION__}`;
const CACHE_VENDOR = 'tokam-voix-vendor-v1';

sw.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE_APP)
      .then((cache) => cache.addAll(__PRECACHE__))
      .then(() => sw.skipWaiting()),
  );
});

sw.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((n) => (n.startsWith('tokam-voix-app-') && n !== CACHE_APP) || n === 'tokam-voix-polices-v1').map((n) => caches.delete(n))))
      .then(() => sw.clients.claim()),
  );
});

/** Media elements ask for byte ranges; answer them from the cached full file. */
async function avecPlage(requete: Request, reponse: Response): Promise<Response> {
  const plage = requete.headers.get('range');
  if (plage === null || reponse.status !== 200) return reponse;
  const m = /bytes=(\d+)-(\d*)/.exec(plage);
  if (m === null) return reponse;
  const corps = await reponse.blob();
  const debut = Number(m[1]);
  const fin = m[2] ? Math.min(Number(m[2]), corps.size - 1) : corps.size - 1;
  return new Response(corps.slice(debut, fin + 1), {
    status: 206,
    headers: {
      'Content-Type': reponse.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Range': `bytes ${debut}-${fin}/${corps.size}`,
      'Content-Length': String(fin - debut + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function cacheDabord(requete: Request, nomCache: string): Promise<Response> {
  const cache = await caches.open(nomCache);
  const cle = new Request(requete.url);
  const trouve = (await cache.match(cle)) ?? (await caches.match(cle));
  if (trouve !== undefined) return avecPlage(requete, trouve);
  const reponse = await fetch(cle);
  if (reponse.ok) await cache.put(cle, reponse.clone());
  return avecPlage(requete, reponse);
}

async function perimeEnRevalidant(requete: Request, nomCache: string): Promise<Response> {
  const cache = await caches.open(nomCache);
  const trouve = await cache.match(requete, { ignoreSearch: requete.mode === 'navigate' });
  const reseau = fetch(requete)
    .then((reponse) => {
      if (reponse.ok) void cache.put(requete.mode === 'navigate' ? new Request(new URL('./', sw.location.href).href) : requete, reponse.clone());
      return reponse;
    })
    .catch(() => undefined);
  if (trouve !== undefined) return trouve;
  const r = await reseau;
  if (r !== undefined) return r;
  const repli = await cache.match(new URL('./', sw.location.href).href);
  return repli ?? new Response('Hors ligne', { status: 503 });
}

/** Pages: always the latest version when online, the cached one offline. */
async function reseauDabord(requete: Request): Promise<Response> {
  const cache = await caches.open(CACHE_APP);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok && new URL(requete.url).pathname.endsWith('/')) void cache.put(new URL('./', sw.location.href).href, reponse.clone());
    return reponse;
  } catch {
    const trouve = (await cache.match(requete, { ignoreSearch: true })) ?? (await cache.match(new URL('./', sw.location.href).href));
    return trouve ?? new Response('Hors ligne', { status: 503 });
  }
}

sw.addEventListener('fetch', (e) => {
  const requete = e.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);

  if (url.origin === sw.location.origin) {
    if (url.pathname.endsWith('/config.json')) return; // always fresh, failure is handled by the page
    if (url.pathname.includes('/vendor/')) {
      e.respondWith(cacheDabord(requete, CACHE_VENDOR));
      return;
    }
    if (/\.(opus|mp3)$/.test(url.pathname)) {
      e.respondWith(cacheDabord(requete, CACHE_APP));
      return;
    }
    e.respondWith(requete.mode === 'navigate' ? reseauDabord(requete) : perimeEnRevalidant(requete, CACHE_APP));
    return;
  }
  // Fallback CDN for the model library, if the deployment ever lacks vendor/.
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'huggingface.co' || url.hostname.endsWith('.hf.co')) {
    e.respondWith(cacheDabord(requete, CACHE_VENDOR));
  }
});
