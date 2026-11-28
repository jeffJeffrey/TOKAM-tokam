// Prepare les ressources statiques de la plateforme avant `next dev` / `next build`.
//
// 1. Copie les enregistrements humains du corpus (apps/demo-voix/corpus-audio) dans
//    public/audio, pour que l'espace cours puisse les faire ecouter.
// 2. Ecrit src/generated/audio.json : identifiant de segment -> URLs publiques
//    (opus d'abord, plus leger ; mp3 en repli pour les navigateurs anciens).
//
// Aucun fichier audio n'est jamais genere ici : on ne fait que copier des voix
// enregistrees par des locuteurs natifs (principe non negociable de TOKAM).
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(ici, '..');
const racine = path.join(app, '../..');
const sourceAudio = path.join(racine, 'apps/demo-voix/corpus-audio');
const indexCorpus = path.join(racine, 'apps/demo-voix/index-corpus.json');
const cibleAudio = path.join(app, 'public/audio');
const manifeste = path.join(app, 'src/generated/audio.json');

const EXTENSIONS = new Set(['.opus', '.ogg', '.mp3', '.m4a', '.aac', '.wav', '.webm']);
const ID_SEGMENT = /^m\d{2}b?-[sr]\d{2}-[a-z0-9-]+-(fr|en|pcm|ybb)$/;

mkdirSync(cibleAudio, { recursive: true });
mkdirSync(path.dirname(manifeste), { recursive: true });

/** @type {Record<string, string[]>} */
const urls = {};

function parcourir(dossier) {
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = path.join(dossier, nom);
    return statSync(chemin).isDirectory() ? parcourir(chemin) : [chemin];
  });
}

const fichiers = parcourir(sourceAudio).filter((f) => EXTENSIONS.has(path.extname(f).toLowerCase()));
const parNom = new Map(fichiers.map((f) => [path.basename(f), f]));

function publier(id, fichier) {
  const nom = path.basename(fichier);
  copyFileSync(fichier, path.join(cibleAudio, nom));
  const url = `/audio/${encodeURIComponent(nom)}`;
  const liste = (urls[id] ??= []);
  if (!liste.includes(url)) liste.push(url);
  liste.sort((a, b) => Number(b.endsWith('.opus')) - Number(a.endsWith('.opus')));
}

// a) Fichiers nommes d'apres l'identifiant de segment (m08-s02-science-ybb.opus).
for (const fichier of fichiers) {
  const id = path.basename(fichier, path.extname(fichier));
  if (ID_SEGMENT.test(id)) publier(id, fichier);
}

// b) Chemins declares dans l'index du corpus (cheminAudio), quel que soit le nom du fichier.
if (existsSync(indexCorpus)) {
  try {
    const index = JSON.parse(readFileSync(indexCorpus, 'utf8'));
    for (const entree of Array.isArray(index) ? index : []) {
      if (!entree?.id || !entree?.cheminAudio || urls[entree.id]) continue;
      const candidat = [path.join(path.dirname(indexCorpus), entree.cheminAudio), path.join(sourceAudio, entree.cheminAudio)]
        .find((c) => existsSync(c) && statSync(c).isFile()) ?? parNom.get(path.basename(entree.cheminAudio));
      if (candidat) publier(entree.id, candidat);
    }
  } catch (erreur) {
    console.warn('[preparer] index-corpus.json illisible :', erreur.message);
  }
}

writeFileSync(manifeste, JSON.stringify(urls, null, 2) + '\n');
console.log(`[preparer] ${Object.keys(urls).length} enregistrement(s) humain(s) publie(s) dans public/audio.`);
