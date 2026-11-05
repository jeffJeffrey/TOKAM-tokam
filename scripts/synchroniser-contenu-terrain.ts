/**
 * Copies the structured modules into the Flutter asset bundle.
 *
 * Flutter cannot declare an asset outside its own package directory, so the JSON
 * is copied rather than referenced. `packages/contenu` stays the single source of
 * truth: this script only ever writes, never reads back.
 *
 *   pnpm terrain:contenu
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(racine, 'packages/contenu/src/modules/module-08.json');
const destination = resolve(racine, 'apps/terrain/assets/contenu/module-08.json');

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log(`Contenu synchronise : ${destination}`);
