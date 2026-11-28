/**
 * Builds `apps/demo-voix/index-voix.json`, the retrieval index of TOKAM Voix.
 *
 * The index carries *texts to match against* and *pointers to human recordings*:
 *   - the reference wording of each answer clip (corpus/SEANCE-PITCH-ENREGISTREMENT.md);
 *   - the guide passages each answer is faithful to (packages/contenu, module 8);
 *   - the parent sheets (`fichesParent`) of every module, when the content team
 *     has extracted them — answers without a voice yet are marked as such;
 *   - the native-speaker transcriptions captured at recording time;
 *   - a few parent phrasings (French, English, Pidgin) as query anchors.
 *
 * Embeddings (multilingual-e5-small) are computed in headless Chrome with the
 * very library the page uses, so query and passages live in the same space.
 * They are cached by text: re-running after new recordings costs nothing, and
 * the index still builds offline (new texts are then matched lexically only).
 *
 *   pnpm --filter @tokam/demo-voix voix:index               # reuse cached vectors
 *   pnpm --filter @tokam/demo-voix voix:index --embeddings  # (re)compute missing vectors
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIPS_REPONSE, FORMULATIONS, decomposer, type Langue } from '../apps/demo-voix/src/catalogue.js';
import type { DocumentVoix, FichierAudio, IndexVoix, SourceDocument } from '../apps/demo-voix/src/index-voix.js';
import { MODELE_EMBEDDINGS } from '../apps/demo-voix/src/modeles/config.js';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dossierDemo = resolve(racine, 'apps/demo-voix');
const dossierAudio = resolve(dossierDemo, 'corpus-audio');
const dossierModules = resolve(racine, 'packages/contenu/src/modules');
const fichierIndex = resolve(dossierDemo, 'index-voix.json');
const fichierCache = resolve(dossierDemo, 'outils/cache-embeddings.json');

interface SequenceBrute {
  ordre: number;
  titre: string;
  scriptAnimation?: string;
  pages?: string | number | number[];
}
interface ModuleBrut {
  numero: number;
  titre: string;
  sequences?: SequenceBrute[];
  messagesCles?: string[];
  devoirMaison?: string;
  fichesParent?: unknown[];
}

function lireJson<T>(chemin: string, defaut: T): T {
  if (!existsSync(chemin)) return defaut;
  try {
    return JSON.parse(readFileSync(chemin, 'utf8')) as T;
  } catch (erreur) {
    console.warn(`! ${chemin} illisible (${String(erreur)}), ignore.`);
    return defaut;
  }
}

/** Splits a long guide script into passages of a few sentences. */
function decouper(texte: string, longueurMax = 650): string[] {
  const paragraphes = texte.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 0);
  const morceaux: string[] = [];
  for (const paragraphe of paragraphes) {
    if (paragraphe.length <= longueurMax) {
      morceaux.push(paragraphe);
      continue;
    }
    let courant = '';
    for (const phrase of paragraphe.split(/(?<=[.!?»])\s+/)) {
      if (courant.length + phrase.length > longueurMax && courant.length > 0) {
        morceaux.push(courant.trim());
        courant = '';
      }
      courant += `${phrase} `;
    }
    if (courant.trim().length > 0) morceaux.push(courant.trim());
  }
  return morceaux.filter((m) => m.length >= 40 && !m.includes('TODO_CONTENU'));
}

/** Every string inside a parent sheet, whatever shape the content team chose. */
function textesDe(valeur: unknown, cle = ''): string[] {
  if (typeof valeur === 'string') {
    if (/^(id|pages?|langue|type|statut|segmentsAudio|image|icone)$/i.test(cle)) return [];
    return valeur.includes('TODO_CONTENU') ? [] : [valeur];
  }
  if (Array.isArray(valeur)) return valeur.flatMap((v) => textesDe(v, cle));
  if (valeur !== null && typeof valeur === 'object') {
    return Object.entries(valeur).flatMap(([k, v]) => textesDe(v, k));
  }
  return [];
}

function pagesDe(valeur: unknown): string | null {
  if (typeof valeur === 'string' || typeof valeur === 'number') return String(valeur);
  if (Array.isArray(valeur) && valeur.length > 0) return valeur.join('-');
  return null;
}

const documents: DocumentVoix[] = [];
const ajouter = (document: DocumentVoix) => documents.push(document);

// 1. Modules of the guide, read raw so an in-progress extraction never breaks the index.
const modules: ModuleBrut[] = existsSync(dossierModules)
  ? readdirSync(dossierModules)
      .filter((nom) => /^module-\d+.*\.json$/.test(nom))
      .sort()
      .map((nom) => lireJson<ModuleBrut | null>(resolve(dossierModules, nom), null))
      .filter((m): m is ModuleBrut => m !== null && typeof m.numero === 'number')
  : [];

const module08 = modules.find((m) => m.numero === 8);
const sourceDuClip = new Map(CLIPS_REPONSE.map((clip) => [clip.id, clip.source]));

// 2. Answer clips: reference wording, linked guide passage, parent phrasings.
for (const clip of CLIPS_REPONSE) {
  const source: SourceDocument | null = clip.source
    ? { ...clip.source, sequenceOrdre: clip.source.sequenceOrdre }
    : null;
  ajouter({ id: `${clip.id}:clip`, clip: clip.id, type: 'clip', langue: 'fr', texte: clip.reference, source });

  const sequence = module08?.sequences?.find((s) => s.ordre === clip.source?.sequenceOrdre);
  if (sequence?.scriptAnimation !== undefined) {
    decouper(sequence.scriptAnimation).forEach((texte, i) =>
      ajouter({ id: `${clip.id}:guide:${i}`, clip: clip.id, type: 'guide', langue: 'fr', texte, source }),
    );
  }
  for (const [langue, phrases] of Object.entries(FORMULATIONS[clip.id] ?? {})) {
    (phrases ?? []).forEach((texte, i) =>
      ajouter({
        id: `${clip.id}:formulation:${langue}:${i}`,
        clip: clip.id,
        type: 'formulation',
        langue: langue as Langue,
        texte,
        source,
      }),
    );
  }
}

// Key messages and homework of module 8 belong to the "do not hit" and "this week" answers.
if (module08 !== undefined) {
  (module08.messagesCles ?? []).forEach((texte, i) =>
    ajouter({
      id: `m08-r01-frapper:message-cle:${i}`,
      clip: 'm08-r01-frapper',
      type: 'guide',
      langue: 'fr',
      texte,
      source: sourceDuClip.get('m08-r01-frapper') ?? null,
    }),
  );
  if (module08.devoirMaison !== undefined) {
    ajouter({
      id: 'm08-r05-conseil-semaine:devoir',
      clip: 'm08-r05-conseil-semaine',
      type: 'guide',
      langue: 'fr',
      texte: module08.devoirMaison,
      source: sourceDuClip.get('m08-r05-conseil-semaine') ?? null,
    });
  }
}

// 3. Parent sheets of every module (added by the content team). A sheet of module 8
// whose sequence matches an answer clip leads to that voice; any other sheet is
// "covered by the guide, voice not recorded yet".
let nombreFiches = 0;
const fiches: IndexVoix['fiches'] = {};
for (const module of modules) {
  for (const [i, fiche] of (module.fichesParent ?? []).entries()) {
    if (fiche === null || typeof fiche !== 'object') continue;
    const f = fiche as Record<string, unknown>;
    const texte = textesDe(f).join(' ').replace(/\s+/g, ' ').trim();
    if (texte.length < 40) continue;
    const sequenceOrdre = typeof f['sequenceOrdre'] === 'number' ? f['sequenceOrdre'] : null;
    // The sheet id (`m03-r01-amour-cerveau`) is also the id of its future recording.
    const idFiche = typeof f['id'] === 'string' ? f['id'] : null;
    const clipModule08 =
      module.numero === 8
        ? (CLIPS_REPONSE.find((c) => c.source?.sequenceOrdre === sequenceOrdre || c.id === f['clip'])?.id ?? null)
        : null;
    const clip = clipModule08 ?? idFiche;
    const sequence = module.sequences?.find((s) => s.ordre === sequenceOrdre);
    const source: SourceDocument = {
      module: module.numero,
      moduleTitre: module.titre,
      sequenceOrdre,
      sequenceTitre: sequence?.titre ?? null,
      pages: pagesDe(f['sourcePages'] ?? f['pages'] ?? f['page'] ?? sequence?.pages),
    };
    ajouter({
      id: `fiche:${idFiche ?? `m${module.numero}-${i}`}`,
      clip,
      type: 'fiche',
      langue: 'fr',
      texte: texte.slice(0, 1200),
      source,
    });
    if (clip !== null && clipModule08 === null) {
      fiches[clip] = {
        question: typeof f['question'] === 'string' ? f['question'] : (sequence?.titre ?? clip),
        reponse: typeof f['reponse'] === 'string' ? f['reponse'] : texte,
        source,
      };
    }
    nombreFiches += 1;
  }
}

// 4. Recordings and native transcriptions produced by `pnpm voix:audio`.
const audio: Record<string, FichierAudio> = {};
const manifeste = lireJson<Record<string, { dureeSecondes?: number }>>(resolve(dossierAudio, 'manifeste.json'), {});
if (existsSync(dossierAudio)) {
  for (const nom of readdirSync(dossierAudio)) {
    const m = /^(.+)\.(opus|mp3)$/.exec(nom);
    if (m === null) continue;
    const [, cle, format] = m as unknown as [string, string, 'opus' | 'mp3'];
    audio[cle] ??= { opus: null, mp3: null, dureeSecondes: manifeste[cle]?.dureeSecondes ?? null };
    audio[cle][format] = `corpus-audio/${nom}`;
  }
}
const transcriptions = lireJson<Record<string, string>>(resolve(dossierAudio, 'transcriptions.json'), {});
for (const [cle, texte] of Object.entries(transcriptions)) {
  const { clip, langue } = decomposer(cle);
  const reponse = CLIPS_REPONSE.find((c) => c.id === clip);
  if (reponse === undefined || langue === null || texte.trim().length === 0) continue;
  ajouter({
    id: `${clip}:transcription:${langue}`,
    clip,
    type: 'transcription',
    langue,
    texte: texte.trim(),
    source: sourceDuClip.get(clip) ?? null,
  });
}

// 5. Embeddings: cached by text, computed in headless Chrome on demand.
const empreinte = (texte: string) => createHash('sha256').update(`${MODELE_EMBEDDINGS}\n${texte}`).digest('hex').slice(0, 24);
const cache = lireJson<Record<string, number[]>>(fichierCache, {});
const manquants = documents.filter((d) => cache[empreinte(d.texte)] === undefined);

if (process.argv.includes('--embeddings') && manquants.length > 0) {
  const { calculerEmbeddings } = await import('../apps/demo-voix/outils/navigateur.js');
  console.log(`Calcul de ${manquants.length} vecteurs (${MODELE_EMBEDDINGS}) dans Chrome sans tete…`);
  const vecteurs = await calculerEmbeddings(manquants.map((d) => d.texte));
  manquants.forEach((d, i) => {
    const v = vecteurs[i];
    if (v !== undefined) cache[empreinte(d.texte)] = v.map((x) => Math.round(x * 1e4) / 1e4);
  });
  writeFileSync(fichierCache, `${JSON.stringify(cache)}\n`, 'utf8');
}

let avecVecteur = 0;
for (const document of documents) {
  const vecteur = cache[empreinte(document.texte)];
  if (vecteur !== undefined) {
    document.vecteur = vecteur;
    avecVecteur += 1;
  }
}

const index: IndexVoix = {
  version: 2,
  genereLe: new Date().toISOString(),
  modeleEmbeddings: avecVecteur > 0 ? MODELE_EMBEDDINGS : null,
  documents,
  audio,
  transcriptions,
  fiches,
};
writeFileSync(fichierIndex, `${JSON.stringify(index)}\n`, 'utf8');

console.log(`Index ecrit : ${fichierIndex}`);
console.log(
  `${documents.length} textes (${nombreFiches} fiches parent), ${avecVecteur} avec vecteur, ` +
    `${Object.keys(audio).length} enregistrements, ${Object.keys(transcriptions).length} transcriptions.`,
);
if (avecVecteur < documents.length) {
  console.log(
    `${documents.length - avecVecteur} textes sans vecteur : recherche lexicale seule pour eux. ` +
      'Relancer avec --embeddings quand le reseau le permet.',
  );
}
