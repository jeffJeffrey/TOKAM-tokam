/**
 * Inlines the demo into a single self-contained HTML file.
 *
 * The deployed version fetches `demo-voix.js` and `index-corpus.json` as
 * separate files, which needs a web server. This variant folds both into the
 * page so it can be opened from a USB stick, sent as an attachment, or hosted
 * anywhere that serves one file — useful the day the venue has no network and
 * the VPS is unreachable.
 *
 *   pnpm voix:autonome
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dossier = resolve(racine, 'apps/demo-voix');

// The download block points at APK files that only exist on the deployed site;
// the standalone page is a single file, so it must not offer dead links.
const html = readFileSync(resolve(dossier, 'index.html'), 'utf8').replace(
  /<!-- DEBUT TELECHARGEMENT -->[\s\S]*?<!-- FIN TELECHARGEMENT -->/,
  () => '',
);
const script = readFileSync(resolve(dossier, 'demo-voix.js'), 'utf8');
const corpus = readFileSync(resolve(dossier, 'index-corpus.json'), 'utf8');

// The bundle fetches the index; here it is already in the page. Swapping the
// fetch for a resolved promise keeps a single code path in main.ts.
// Replacements go through a function on purpose: a bundle is full of `$`, and
// `String.replace` would read `$&` or `` $` `` in a replacement *string* as
// substitution patterns and quietly corrupt the output.
const scriptEmbarque = script.replace(
  /fetch\("index-corpus\.json"\)/,
  () => 'Promise.resolve({json:()=>Promise.resolve(window.__CORPUS_TOKAM__)})',
);

if (scriptEmbarque === script) {
  throw new Error(
    "L'appel a fetch('index-corpus.json') n'a pas ete trouve dans le bundle : " +
      'la page autonome ne chargerait aucun corpus. Verifier main.ts.',
  );
}

const page = html.replace(
  '<script type="module" src="demo-voix.js"></script>',
  () =>
    `<script>window.__CORPUS_TOKAM__ = ${corpus};</script>\n    <script type="module">${scriptEmbarque}</script>`,
);

const destination = resolve(dossier, 'tokam-demo-voix-autonome.html');
writeFileSync(destination, page, 'utf8');

// Same page, stripped of the document skeleton, for publishing as an artifact.
const corps = page
  .replace(/^[\s\S]*?<head>/, '')
  .replace('</head>', '')
  .replace(/<body>|<\/body>|<\/html>/g, '')
  .replace(/<meta[^>]*>/g, '')
  .trim();
writeFileSync(resolve(dossier, 'artefact.html'), corps, 'utf8');

console.log(`Page autonome : ${destination}`);
console.log(`Taille : ${Math.round(page.length / 1024)} Ko`);
