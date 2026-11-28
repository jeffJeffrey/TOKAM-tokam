/**
 * Folds TOKAM Voix into ONE self-contained HTML file (~7 MB): page, styles,
 * bundle, retrieval index and every human recording (MP3, as data URIs).
 *
 * The emergency copy for the pitch: opens from a USB stick or as an e-mail
 * attachment, with no server and no network. The on-device models are not
 * inside (190 MB): understanding falls back to keywords, which the page states.
 *
 *   pnpm --filter @tokam/demo-voix build && tsx scripts/generer-page-autonome.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IndexVoix } from '../apps/demo-voix/src/index-voix.js';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(racine, 'apps/demo-voix/dist');
const lire = (f: string) => readFileSync(resolve(dist, f), 'utf8');

const index = JSON.parse(lire('index-voix.json')) as IndexVoix;
for (const fichier of Object.values(index.audio)) {
  if (fichier.mp3 !== null) {
    fichier.mp3 = `data:audio/mpeg;base64,${readFileSync(resolve(dist, fichier.mp3)).toString('base64')}`;
  }
  fichier.opus = null;
}

// The bundle fetches index-voix.json and config.json: answer both from memory.
const amorce = `<script>
  window.__INDEX_TOKAM__ = ${JSON.stringify(index)};
  const fetchReseau = window.fetch.bind(window);
  window.fetch = (entree, options) => {
    const url = String(entree instanceof Request ? entree.url : entree);
    if (url.endsWith('index-voix.json')) return Promise.resolve(new Response(JSON.stringify(window.__INDEX_TOKAM__)));
    if (url.endsWith('config.json')) return Promise.resolve(new Response('{"evenementsUrl":null}'));
    return fetchReseau(entree, options);
  };
</script>`;

let page = lire('index.html');
// Fonts travel inside the file too (data URIs), so it renders the same from a USB stick.
const avecPolices = (css: string) =>
  css.replace(/url\('(polices\/[^']+\.woff2)'\)/g, (_, f: string) => `url('data:font/woff2;base64,${readFileSync(resolve(dist, f)).toString('base64')}')`);
for (const css of ['styles.css', 'telephone.css', 'scenes.css']) {
  page = page.replace(`<link rel="stylesheet" href="${css}" />`, () => `<style>${avecPolices(lire(css))}</style>`);
}
page = page.replace(/\s*<link rel="preload" href="polices\/[^"]+" as="font"[^>]*>/g, '');
page = page
  .replace('<link rel="manifest" href="manifest.webmanifest" />', '')
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
  .replace('<link rel="icon" href="icone.svg" type="image/svg+xml" />', () => `<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(lire('icone.svg')).toString('base64')}" />`)
  .replace('<script type="module" src="demo-voix.js"></script>', () => `${amorce}\n<script type="module">${lire('demo-voix.js')}</script>`);

if (!page.includes('__INDEX_TOKAM__')) throw new Error('Insertion du script impossible : index.html a change.');

const destination = resolve(racine, 'apps/demo-voix/tokam-voix-autonome.html');
writeFileSync(destination, page, 'utf8');
console.log(`Page autonome : ${destination} (${(page.length / 1e6).toFixed(1)} Mo)`);
