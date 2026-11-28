/**
 * Copies the structured modules into the Flutter asset bundle.
 *
 * Flutter cannot declare an asset outside its own package directory, so the JSON
 * is copied rather than referenced. `packages/contenu` stays the single source of
 * truth: this script only ever writes, never reads back. Every `module-*.json`
 * is copied (0 = introductory session, 04b = module 4 part 2, 11 = end session);
 * the app reads the `numero` inside each file, not its name.
 *
 *   pnpm terrain:contenu
 */
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sources = resolve(racine, 'packages/contenu/src/modules');
const destination = resolve(racine, 'apps/terrain/assets/contenu');

mkdirSync(destination, { recursive: true });
const fichiers = readdirSync(sources)
  .filter((nom) => /^module-[0-9a-z]+\.json$/.test(nom))
  .sort();
for (const nom of fichiers) {
  copyFileSync(resolve(sources, nom), resolve(destination, nom));
}
console.log(`Contenu synchronise : ${fichiers.length} modules -> ${destination}`);
