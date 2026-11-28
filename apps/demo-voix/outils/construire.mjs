/**
 * Builds the deployable TOKAM Voix site into apps/demo-voix/dist/.
 *
 *   pnpm --filter @tokam/demo-voix build
 *
 * Static only: page, bundles, index, human recordings, on-device models.
 * No server, no secret. Public URLs come from the environment, never hard-coded
 * in the sources (defaults: the current *.vercel.app deployments):
 *   TOKAM_VOIX_URL        this site (canonical, OpenGraph)   e.g. https://voix.tokam.app
 *   TOKAM_PLATEFORME_URL  relay platform                     e.g. https://plateforme.tokam.app
 *   TOKAM_VITRINE_URL     project site (link hidden if empty) e.g. https://tokam.app
 *   TOKAM_SOURCE_URL      source code (link hidden if empty)
 *   TOKAM_EVENEMENTS_URL  anonymous events endpoint (default: platform /api/voix/evenements; empty = off)
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ici = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const racine = resolve(ici, '../..');
const dist = join(ici, 'dist');
const sansModeleLourd = process.argv.includes('--sans-modele-lourd');

// 1. Index (reuses cached embeddings; never needs the network).
const tsx = join(racine, 'node_modules/.bin/tsx');
const r = spawnSync(tsx, [join(racine, 'scripts/generer-index-voix.ts')], { stdio: 'inherit', cwd: ici });
if (r.status !== 0) process.exit(r.status ?? 1);

// 2. Clean dist, keeping the Vercel link.
mkdirSync(dist, { recursive: true });
for (const nom of readdirSync(dist)) {
  if (nom === '.vercel' || nom === 'vendor') continue;
  if (nom.startsWith('.env')) { rmSync(join(dist, nom), { force: true }); continue; }
  rmSync(join(dist, nom), { recursive: true, force: true });
}

// 3. Static files.
const env = (nom, defaut) => (process.env[nom] ?? defaut).trim().replace(/\/$/, '');
const URLS = {
  voix: env('TOKAM_VOIX_URL', 'https://tokam-voix.vercel.app'),
  plateforme: env('TOKAM_PLATEFORME_URL', 'https://tokam-plateforme.vercel.app'),
  vitrine: env('TOKAM_VITRINE_URL', ''),
  source: env('TOKAM_SOURCE_URL', 'https://github.com/jeffJeffrey/TOKAM-tokam'),
};
const STATIQUES = ['index.html', '404.html', 'styles.css', 'telephone.css', 'scenes.css', 'index-voix.json', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'og.png'];
for (const f of STATIQUES) cpSync(join(ici, f), join(dist, f));
cpSync(join(ici, 'polices'), join(dist, 'polices'), { recursive: true });
const POLICES = readdirSync(join(ici, 'polices')).map((n) => `polices/${n}`);
writeFileSync(
  join(dist, 'index.html'),
  readFileSync(join(ici, 'index.html'), 'utf8')
    .replaceAll('%URL_VOIX%', URLS.voix)
    .replaceAll('%URL_PLATEFORME%', URLS.plateforme)
    .replaceAll('%URL_VITRINE%', URLS.vitrine)
    .replaceAll('%URL_SOURCE%', URLS.source),
);
mkdirSync(join(dist, 'corpus-audio'), { recursive: true });
const audios = readdirSync(join(ici, 'corpus-audio')).filter((n) => /\.(opus|mp3)$/.test(n));
for (const a of audios) cpSync(join(ici, 'corpus-audio', a), join(dist, 'corpus-audio', a));

// vendor/: copy only what changed (it weighs ~190 MB).
function copierSiChange(source, cible) {
  for (const nom of readdirSync(source)) {
    const s = join(source, nom);
    const c = join(cible, nom);
    if (statSync(s).isDirectory()) {
      mkdirSync(c, { recursive: true });
      copierSiChange(s, c);
    } else if (!existsSync(c) || statSync(c).size !== statSync(s).size) {
      cpSync(s, c);
    }
  }
}
if (existsSync(join(ici, 'vendor'))) {
  mkdirSync(join(dist, 'vendor'), { recursive: true });
  copierSiChange(join(ici, 'vendor'), join(dist, 'vendor'));
  if (sansModeleLourd) rmSync(join(dist, 'vendor/modeles/Xenova/multilingual-e5-small/onnx/model_quantized.onnx'), { force: true });
}

// Published by the monitoring platform (scratchpad URLS.md). Set TOKAM_EVENEMENTS_URL= (empty) to disable.
const url = (process.env.TOKAM_EVENEMENTS_URL ?? (URLS.plateforme === '' ? '' : `${URLS.plateforme}/api/voix/evenements`)) || null;
writeFileSync(join(dist, 'config.json'), `${JSON.stringify({ evenementsUrl: url }, null, 2)}\n`);

// 4. Bundles. @tokam/core is bundled from source (no prior build needed).
const commun = {
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  sourcemap: false,
  alias: { '@tokam/core': join(racine, 'packages/core/src/index.ts') },
  logLevel: 'warning',
};
await esbuild.build({ ...commun, entryPoints: [join(ici, 'src/main.ts')], outfile: join(dist, 'demo-voix.js') });
await esbuild.build({ ...commun, entryPoints: [join(ici, 'src/modeles/travailleur.ts')], outfile: join(dist, 'modeles.js') });

// 5. Service worker with its precache list and a content version.
const precache = ['./', 'index.html', 'styles.css', 'telephone.css', 'scenes.css', 'demo-voix.js', 'modeles.js', 'index-voix.json', 'manifest.webmanifest', 'icone.svg', 'icone-192.png', ...POLICES, ...audios.map((a) => `corpus-audio/${a}`)];
const empreinte = createHash('sha256');
for (const f of precache.slice(1)) empreinte.update(readFileSync(join(dist, f)));
const version = empreinte.digest('hex').slice(0, 12);
await esbuild.build({
  ...commun,
  format: 'iife',
  entryPoints: [join(ici, 'src/sw.ts')],
  outfile: join(dist, 'sw.js'),
  define: { __PRECACHE__: JSON.stringify(precache), __VERSION__: JSON.stringify(version) },
});

// Never upload local secrets (the Vercel CLI drops an .env.local when linking).
writeFileSync(join(dist, '.vercelignore'), '.env*\n');

// 6. Hosting headers: cross-origin isolation (multi-threaded WebAssembly), caching.
writeFileSync(
  join(dist, 'vercel.json'),
  `${JSON.stringify(
    {
      cleanUrls: false,
      headers: [
        { source: '/(.*)', headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=()' },
        ] },
        { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
        { source: '/polices/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
        { source: '/vendor/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
        { source: '/corpus-audio/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] },
        { source: '/(.*)\\.opus', headers: [{ key: 'Content-Type', value: 'audio/ogg; codecs=opus' }] },
      ],
    },
    null,
    2,
  )}\n`,
);

const taille = (d) => readdirSync(d).reduce((s, n) => s + (statSync(join(d, n)).isDirectory() ? taille(join(d, n)) : statSync(join(d, n)).size), 0);
console.log(`URL publiques : ${JSON.stringify(URLS)}`);
console.log(`Site construit : ${relative(racine, dist)} (${Math.round(taille(dist) / 1e6)} Mo, ${audios.length} fichiers audio, version ${version})`);
